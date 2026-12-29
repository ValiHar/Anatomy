// Independently positioned studies. No registration onto the BodyParts3D mesh.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import type { Study, Piece } from '../src/studies/model.ts';

const inputs: {
  revision: string;
  bones: Record<string, string>;
  pelvis: { name: string; file: string; version: string; sha256: string; doi: string }[];
} = JSON.parse(read('scripts/female.json', 'utf8'));
function load(url: string, path: string, sha: string) {
  const cached = existsSync(path);
  const data = cached
    ? read(path)
    : execFileSync('curl', ['-fsSL', '--retry', '3', url], { maxBuffer: 180_000_000 });
  if (createHash('sha256').update(data).digest('hex') !== sha) throw Error('Source changed: ' + path);
  if (!cached) write(path, data);
  return data;
}
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
for (const dir of ['.cache/hra', '.cache/visible', 'dist/studies/skeleton/detail', 'dist/studies/pelvis'])
  mkdirSync(dir, { recursive: true });

// Tiny faces on the fimbriae and some high-resolution bones collapse when
// snapped to the 1/32 mm grid. Test the integer cross product before reorder.
function dropCollapsed(indices: Uint32Array, pos: Int32Array) {
  let end = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const x = pos[b] - pos[a],
      y = pos[b + 1] - pos[a + 1],
      z = pos[b + 2] - pos[a + 2];
    const u = pos[c] - pos[a],
      v = pos[c + 1] - pos[a + 1],
      w = pos[c + 2] - pos[a + 2];
    if (y * w === z * v && z * u === x * w && x * v === y * u) continue;
    indices[end++] = indices[i];
    indices[end++] = indices[i + 1];
    indices[end++] = indices[i + 2];
  }
  if (!end) throw Error('Empty surface');
  return indices.subarray(0, end);
}

function packed(xyz: Float32Array, indices: Uint32Array, cap: number) {
  const remap = MeshoptSimplifier.generatePositionRemap(xyz, 3);
  const local = new Uint32Array(remap.length);
  const unique: number[] = [];
  for (let i = 0; i < remap.length; i++) {
    const original = remap[i];
    if (!local[original]) {
      unique.push(xyz[original * 3], xyz[original * 3 + 1], xyz[original * 3 + 2]);
      local[original] = unique.length / 3;
    }
    local[i] = local[original];
  }
  const pos = new Float32Array(unique);
  const source = indices.map((k) => local[k] - 1);
  const [simplified] = MeshoptSimplifier.simplify(source, pos, 3, Math.min(cap * 3, source.length), 0.05, [
    'RegularizeLight',
  ]);
  const grid = Int32Array.from(pos, (v) => Math.round(v * 32));
  const out = dropCollapsed(simplified, grid);
  const [map, vertices] = MeshoptEncoder.reorderMesh(out, true, true);
  const bytes = Buffer.alloc(vertices * 6 + out.length * 4);
  for (let i = 0; i < map.length; i++) {
    if (map[i] === 0xffffffff) continue;
    for (let d = 0; d < 3; d++) bytes.writeInt16LE(grid[3 * i + d], 6 * map[i] + 2 * d);
  }
  for (let i = 0; i < out.length; i++) bytes.writeInt32LE(out[i] - (out[i - 1] ?? 0), vertices * 6 + i * 4);
  return { bytes, vertices, triangles: out.length / 3 };
}

function save(key: string, s: Study, data: Buffer[], refs: string) {
  const dir = 'dist/studies/' + key;
  const model = gzipSync(Buffer.concat(data), { level: 9 });
  write(dir + '/model.bin', model);
  write(dir + '/index.json', JSON.stringify(s, null, 2) + '\n');
  write(
    dir + '/LICENSE.txt',
    [
      s.title,
      s.credit,
      s.url,
      refs,
      'Bearbeitung für Anatomie 3D · Auswahl, Umrechnung in Millimeter, deutsche Beschriftungen, Farben, Vereinfachung und Komprimierung.',
      'CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/',
      '',
    ].join('\n\n'),
  );
  console.log(
    key,
    s.parts.length,
    s.parts.reduce((n, p) => n + p.triangles, 0),
    'triangles',
    model.length,
    'bytes',
  );
}
const atlas: Study = {
  title: 'Weibliches Becken',
  source: 'Human Reference Atlas',
  credit: 'Kristen Browne und Heidi Schlehlein · HuBMAP, Visible Human Female, National Library of Medicine.',
  url: 'https://humanatlas.io/3d-reference-library',
  license: 'CC BY 4.0',
  description:
    'Beckenring, Gebärmutter, Eileiter, Eierstöcke und Harnblase aus sieben HRA-Modellen in ihrer gemeinsamen Ausgangslage. Die Übergänge zwischen Eileitern und Gebärmutter sind nach ihrer Lage im Modell benannt.',
  parts: [],
};
const pelvic: Record<string, [string, string, string]> = {
  sacrum: ['Kreuzbein', 'Knochen', '#edd6af'],
  coccyx: ['Steißbein', 'Knochen', '#e8bf9c'],
  left_ovary: ['Eierstock · links', 'Eierstöcke', '#ffcc7b'],
  right_ovary: ['Eierstock · rechts', 'Eierstöcke', '#ffcc7b'],
  fundus_of_uterus: ['Gebärmuttergrund', 'Gebärmutter', '#ef9293'],
  body_of_uterus: ['Gebärmutterkörper', 'Gebärmutter', '#d65d65'],
  lower_uterine_segment: ['Unterer Gebärmutterabschnitt', 'Gebärmutter', '#b24d59'],
  cervix: ['Gebärmutterhals', 'Gebärmutter', '#ec8b70'],
  internal_cervical_os: ['Innerer Muttermund', 'Gebärmutter', '#9bcdb5'],
  external_cervical_os: ['Äußerer Muttermund', 'Gebärmutter', '#5ec1bc'],
  cervicovaginal_junction: ['Übergang zur Scheide', 'Gebärmutter', '#c47892'],
  fundus_of_urinary_bladder_dome: ['Blasendach', 'Harnblase', '#87c9ce'],
  fundus_of_urinary_bladder_base: ['Blasenbasis', 'Harnblase', '#628ebd'],
  trigone_of_urinary_bladder: ['Blasendreieck', 'Harnblase', '#e0b07e'],
  urinary_bladder_neck_smooth_muscle: ['Blasenhals · Muskulatur', 'Harnblase', '#d5695d'],
};
for (const side of ['L', 'R']) {
  const suffix = side === 'L' ? ' · links' : ' · rechts';
  for (const [key, name, tint] of [
    ['isthmus_of_fallopian_tube', 'Eileiterenge', '#fb8b6d'],
    ['ampulla_of_uterine_tube', 'Eileiterampulle', '#dc6874'],
    ['uterine_tube_infundibulum', 'Eileitertrichter', '#ffa595'],
    ['fibria_of_uterine_tube', 'Fimbrien', '#c75078'],
  ]) {
    pelvic[key + '_' + side] = [name + suffix, 'Eileiter', tint];
  }
  pelvic['ureteral_orifice_' + side] = ['Harnleitermündung' + suffix, 'Harnblase', '#f5cd80'];
  pelvic['cornua_' + side] = ['Gebärmutterhorn' + suffix, 'Gebärmutter', '#ef848a'];
  pelvic['abdominal_ostium_of_uterine_tube_' + side] = [
    'Übergang zur Gebärmutter' + suffix,
    'Eileiter',
    '#f3ac80',
  ];
  for (const [key, name] of [
    ['ilium', 'Darmbein'],
    ['ischium', 'Sitzbein'],
    ['pubis', 'Schambein'],
  ]) {
    pelvic[key + '_compact_bone_' + side] = [name + ' · Kompakta' + suffix, 'Knochen', '#ead8b8'];
    pelvic[key + '_spongy_bone_' + side] = [name + ' · Spongiosa' + suffix, 'Spongiosa', '#cb9673'];
  }
}
// The seven SHA-pinned HRA scenes store all positions in a single metre frame.
// Read the embedded indexed triangles directly in scene order. Reject a future
// export with node transforms instead of silently shifting organs relative to bone.
type Glb = {
  scene?: number;
  scenes: { nodes: number[] }[];
  nodes: {
    name: string;
    mesh?: number;
    children?: number[];
    matrix?: number[];
    translation?: number[];
    rotation?: number[];
    scale?: number[];
  }[];
  meshes: { primitives: { attributes: { POSITION: number }; indices: number; mode?: number }[] }[];
  bufferViews: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[];
  accessors: {
    bufferView: number;
    byteOffset?: number;
    componentType: number;
    type: string;
    count: number;
    sparse?: unknown;
  }[];
};
function surfaces(data: Buffer<ArrayBuffer>) {
  const end = 20 + data.readUInt32LE(12);
  if (
    data.readUInt32LE(0) !== 0x46546c67 ||
    data.readUInt32LE(4) !== 2 ||
    data.readUInt32LE(8) !== data.length ||
    data.readUInt32LE(16) !== 0x4e4f534a ||
    data.readUInt32LE(end + 4) !== 0x004e4942 ||
    end + 8 + data.readUInt32LE(end) !== data.length
  )
    throw Error('Invalid HRA GLB');
  const doc: Glb = JSON.parse(data.toString('utf8', 20, end));
  function array(id: number, position: boolean) {
    const a = doc.accessors[id],
      v = doc.bufferViews[a.bufferView];
    const ArrayType = position ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array;
    const start = a.byteOffset ?? 0,
      dim = position ? 3 : 1,
      size = dim * ArrayType.BYTES_PER_ELEMENT;
    if (
      v.buffer !== 0 ||
      a.sparse ||
      (v.byteStride ?? size) !== size ||
      start + size * a.count > v.byteLength ||
      end + 8 + (v.byteOffset ?? 0) + v.byteLength > data.length ||
      (position
        ? a.type !== 'VEC3' || a.componentType !== 5126
        : a.type !== 'SCALAR' || ![5123, 5125].includes(a.componentType))
    )
      throw Error('Unsupported HRA accessor');
    return new ArrayType(data.buffer, data.byteOffset + end + 8 + (v.byteOffset ?? 0) + start, a.count * dim);
  }
  const result: { name: string; xyz: Float32Array; indices: Uint32Array }[] = [];
  function visit(id: number) {
    const node = doc.nodes[id];
    if (node.matrix || node.rotation || node.scale || node.translation)
      throw Error('Unexpected HRA transform ' + node.name);
    if (node.mesh !== undefined) {
      const list = doc.meshes[node.mesh].primitives,
        p = list[0];
      if (list.length !== 1 || (p.mode ?? 4) !== 4) throw Error('Expected HRA triangles ' + node.name);
      const xyz = Float32Array.from(array(p.attributes.POSITION, true), (v) => v * 1000);
      const indices = new Uint32Array(array(p.indices, false));
      if (
        !xyz.length ||
        !xyz.every(Number.isFinite) ||
        !indices.length ||
        indices.length % 3 ||
        indices.some((i) => i * 3 >= xyz.length)
      )
        throw Error('Invalid HRA geometry ' + node.name);
      result.push({ name: node.name, xyz, indices });
    }
    node.children?.forEach(visit);
  }
  doc.scenes[doc.scene ?? 0].nodes.forEach(visit);
  return result;
}

// Two uterine nodes carry disconnected surfaces on opposite sides. Preserve
// every original triangle and verify that none crosses the separating plane.
function partition(name: string, xyz: Float32Array, indices: Uint32Array) {
  if (name !== 'cornua' && name !== 'abdominal_ostium_of_uterine_tube') return [{ name, indices }];
  const left: number[] = [],
    right: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    const sign = Math.sign(xyz[a * 3]);
    if (!sign || sign !== Math.sign(xyz[b * 3]) || sign !== Math.sign(xyz[c * 3]))
      throw Error('Unexpected midline crossing ' + name);
    (sign > 0 ? left : right).push(a, b, c);
  }
  if (!left.length || !right.length) throw Error('Missing uterine junction ' + name);
  return [
    { name: name + '_L', indices: new Uint32Array(left) },
    { name: name + '_R', indices: new Uint32Array(right) },
  ];
}
const pelvicLatin: Record<string, string> = {
  sacrum: 'Os sacrum',
  coccyx: 'Os coccygis',
  left_ovary: 'Ovarium sinistrum',
  right_ovary: 'Ovarium dextrum',
  fundus_of_uterus: 'Fundus uteri',
  body_of_uterus: 'Corpus uteri',
  cervix: 'Cervix uteri',
  internal_cervical_os: 'Ostium uteri internum',
  external_cervical_os: 'Ostium uteri externum',
  cornua: 'Cornu uteri',
  trigone_of_urinary_bladder: 'Trigonum vesicae',
  ureteral_orifice: 'Ostium ureteris',
  isthmus_of_fallopian_tube: 'Isthmus tubae uterinae',
  ampulla_of_uterine_tube: 'Ampulla tubae uterinae',
  uterine_tube_infundibulum: 'Infundibulum tubae uterinae',
  fibria_of_uterine_tube: 'Fimbriae tubae uterinae',
};

const chunks: Buffer[] = [];
for (const src of inputs.pelvis) {
  const raw = load(
    'https://cdn.humanatlas.io/digital-objects/ref-organ/' +
      src.name +
      '/' +
      src.version +
      '/assets/' +
      src.file,
    '.cache/hra/' + src.name + '.glb',
    src.sha256,
  );
  for (const o of surfaces(raw))
    for (const cut of partition(o.name.replace('VH_F_', ''), o.xyz, o.indices)) {
      const row = pelvic[cut.name];
      if (!row) continue;
      const [name, group, color] = row;
      const { vertices, triangles, bytes } = packed(o.xyz, cut.indices, 100000);
      const latin = pelvicLatin[cut.name.replace(/_[LR]$/, '')];
      atlas.parts.push({
        id: atlas.parts.length + 1,
        ...(latin ? { latin } : {}),
        source: src.name + '/' + o.name,
        vertices,
        triangles,
        name,
        group,
        color,
      });
      chunks.push(bytes);
    }
}
if (atlas.parts.length !== Object.keys(pelvic).length) throw Error('Unexpected HRA contents');
const pick = (groups: string[]) => atlas.parts.filter((p) => groups.includes(p.group)).map((p) => p.id);
atlas.presets = [
  { name: 'Organe', ids: pick(['Gebärmutter', 'Eileiter', 'Eierstöcke', 'Harnblase']) },
  { name: 'Gebärmutter und Adnexe', ids: pick(['Gebärmutter', 'Eileiter', 'Eierstöcke']) },
  { name: 'Harnblase', ids: pick(['Harnblase']) },
  { name: 'Beckenring', ids: pick(['Knochen']) },
  { name: 'Spongiosa', ids: pick(['Spongiosa']) },
];
save(
  'pelvis',
  atlas,
  chunks,
  inputs.pelvis.map((s) => s.name + ' ' + s.version + ' · ' + s.doi).join('\n') +
    '\n\nDie Oberflächen „cornua“ und „abdominal_ostium_of_uterine_tube“ wurden jeweils in eine rechte und eine linke Seite aufgeteilt. Die zweite liegt im Modell am Übergang zur Gebärmutter. Die Bezeichnung der Quelldatei ist anatomisch uneindeutig. Kleine Spalten zwischen den unabhängigen Netzen sind möglich.',
);

const skeleton: Study = {
  title: 'Weibliches Skelett',
  source: 'BoneHub · Visible Human Female',
  credit:
    'Seyed Hamidreza Alavi und Malte Asseln · Visible Human 3D Models. CT-Daten von T. E. Andreassen et al. (2023), University of Denver und NLM Visible Human Project.',
  url: 'https://huggingface.co/datasets/BoneHub/visible-human-3d-models',
  license: 'CC BY 4.0',
  description:
    'CT-Rekonstruktion einer einzelnen Person mit sechs Lendenwirbeln. Die Ellenbogen sind unvollständig erfasst. Finger- und Zehenglieder sind pro Strahl zusammengefasst, Kreuz- und Steißbein bilden ein Teil. Die Körperhaltung entspricht der Aufnahme.',
  parts: [],
};
const bones: Record<string, string> = {
  CALCANEUS: 'Fersenbein',
  CUBOID: 'Würfelbein',
  INTERMEDIATE_CUNEIFORM: 'Mittleres Keilbein',
  LATERAL_CUNEIFORM: 'Äußeres Keilbein',
  MEDIAL_CUNEIFORM: 'Inneres Keilbein',
  METATARSAL: 'Mittelfußknochen',
  NAVICULAR: 'Kahnbein des Fußes',
  PHALANGE_FOOT: 'Zehenglieder',
  TALUS: 'Sprungbein',
  CAPITATE: 'Kopfbein',
  HAMATE: 'Hakenbein',
  LUNATE: 'Mondbein',
  METACARPAL: 'Mittelhandknochen',
  PHALANGE_HAND: 'Fingerglieder',
  PISIFORM: 'Erbsenbein',
  SCAPHOID: 'Kahnbein der Hand',
  TRAPEZIUM: 'Großes Vieleckbein',
  TRAPEZOID: 'Kleines Vieleckbein',
  TRIQUETRUM: 'Dreiecksbein',
  FEMUR: 'Oberschenkelknochen',
  FIBULA: 'Wadenbein',
  HIP: 'Hüftbein',
  PATELLA: 'Kniescheibe',
  TIBIA: 'Schienbein',
  SKULL_CRANIAL_MAXILLA: 'Schädel mit Oberkiefer',
  SKULL_MANDIBLE: 'Unterkiefer',
  SACRUM: 'Kreuzbein und Steißbein',
  VERTEBRA_C: 'Halswirbel C',
  VERTEBRA_T: 'Brustwirbel Th',
  VERTEBRA_L: 'Lendenwirbel L',
  RIB: 'Rippe',
  STERNUM: 'Brustbein',
  CLAVICLE: 'Schlüsselbein',
  HUMERUS: 'Oberarmknochen',
  RADIUS: 'Speiche',
  SCAPULA: 'Schulterblatt',
  ULNA: 'Elle',
};
const boneLatin: Record<string, string> = {
  CALCANEUS: 'Calcaneus',
  CUBOID: 'Os cuboideum',
  INTERMEDIATE_CUNEIFORM: 'Os cuneiforme intermedium',
  LATERAL_CUNEIFORM: 'Os cuneiforme laterale',
  MEDIAL_CUNEIFORM: 'Os cuneiforme mediale',
  METATARSAL: 'Os metatarsale',
  NAVICULAR: 'Os naviculare',
  PHALANGE_FOOT: 'Phalanges digiti pedis',
  TALUS: 'Talus',
  CAPITATE: 'Os capitatum',
  HAMATE: 'Os hamatum',
  LUNATE: 'Os lunatum',
  METACARPAL: 'Os metacarpale',
  PHALANGE_HAND: 'Phalanges digiti manus',
  PISIFORM: 'Os pisiforme',
  SCAPHOID: 'Os scaphoideum',
  TRAPEZIUM: 'Os trapezium',
  TRAPEZOID: 'Os trapezoideum',
  TRIQUETRUM: 'Os triquetrum',
  FEMUR: 'Femur',
  FIBULA: 'Fibula',
  HIP: 'Os coxae',
  PATELLA: 'Patella',
  TIBIA: 'Tibia',
  SKULL_CRANIAL_MAXILLA: 'Cranium · Maxilla',
  SKULL_MANDIBLE: 'Mandibula',
  SACRUM: 'Os sacrum · Os coccygis',
  VERTEBRA_C: 'Vertebra cervicalis',
  VERTEBRA_T: 'Vertebra thoracica',
  VERTEBRA_L: 'Vertebra lumbalis',
  RIB: 'Costa',
  STERNUM: 'Sternum',
  CLAVICLE: 'Clavicula',
  HUMERUS: 'Humerus',
  RADIUS: 'Radius',
  SCAPULA: 'Scapula',
  ULNA: 'Ulna',
};
const numbers = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const fingers = ['Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleinfinger'];
const toes = ['Großzehe', 'Zweite Zehe', 'Dritte Zehe', 'Vierte Zehe', 'Kleinzehe'];
function boneLabel(tag: string) {
  const key = tag.replace(/_?\d+$/, '');
  const num = Number(tag.match(/\d+$/)?.[0] ?? 0);
  if (!bones[key] || !boneLatin[key] || numbers[num] === undefined) throw Error('Missing bone label ' + tag);
  if (key === 'PHALANGE_HAND' || key === 'PHALANGE_FOOT') {
    const hand = key === 'PHALANGE_HAND';
    return {
      name: (hand ? fingers : toes)[num - 1] + ' · ' + bones[key],
      latin: 'Phalanges digiti ' + numbers[num] + (hand ? ' manus' : ' pedis'),
    };
  }
  return {
    name: bones[key] + (num ? (key.startsWith('VERTEBRA') ? '' : ' ') + num : ''),
    latin:
      tag === 'VERTEBRA_C1'
        ? 'Atlas'
        : tag === 'VERTEBRA_C2'
          ? 'Axis'
          : boneLatin[key] + (num ? ' ' + numbers[num] : ''),
  };
}

const groups: Record<string, string> = {
  SKULL: 'Schädel',
  SPINAL_COLUMN: 'Wirbelsäule',
  THORAX: 'Brustkorb',
  UPPER_EXTREMITY: 'Schulter und Arm',
  LOWER_EXTREMITY: 'Becken und Bein',
  HAND: 'Hand',
  FOOT: 'Fuß',
};
const cluster: Buffer[] = [];
for (const [source, hash] of Object.entries(inputs.bones)) {
  const [region, file] = source.split('/');
  const key = file.split('.')[0],
    side = key.endsWith('_LEFT') ? ' · links' : key.endsWith('_RIGHT') ? ' · rechts' : '';
  const tag = key.replace(/_(LEFT|RIGHT)$/, '');
  const { name, latin } = boneLabel(tag);
  const group = groups[region.replace(/_(LEFT|RIGHT)$/, '')];
  if (!name || !group) throw Error(source);
  const raw = load(
    'https://huggingface.co/datasets/BoneHub/visible-human-3d-models/resolve/' +
      inputs.revision +
      '/visible_human_3d_models/CT/Mesh/02_Female/' +
      source,
    '.cache/visible/' + file,
    hash,
  );
  const faces = raw.readUInt32LE(80);
  if (raw.length !== 84 + faces * 50) throw Error(file);
  const xyz = new Float32Array(faces * 9);
  // All STL coordinates share the same LPS grid. One translation for the entire skeleton.
  for (let i = 0; i < faces; i++)
    for (let d = 0; d < 3; d++) {
      const k = i * 9 + d * 3,
        b = 96 + i * 50 + d * 12;
      xyz[k] = raw.readFloatLE(b) - 235;
      xyz[k + 1] = raw.readFloatLE(b + 8) - 860;
      xyz[k + 2] = 240 - raw.readFloatLE(b + 4);
    }
  const indices = Uint32Array.from({ length: faces * 3 }, (_, i) => i);
  const { vertices, triangles, bytes } = packed(
    xyz,
    indices,
    Math.min(45000, Math.round(780 + faces * 0.095)),
  );
  const entry: Piece = {
    id: skeleton.parts.length + 1,
    source,
    group,
    vertices,
    triangles,
    name: name + side,
    latin,
    color: '#ebd6b8',
  };
  if (faces > triangles * 1.25) {
    const hi = packed(xyz, indices, 500000);
    entry.detail = { vertices: hi.vertices, triangles: hi.triangles };
    write('dist/studies/skeleton/detail/' + entry.id + '.bin', gzipSync(hi.bytes, { level: 9 }));
  }
  cluster.push(bytes);
  skeleton.parts.push(entry);
}
skeleton.presets = [
  { name: 'Ganzkörper', ids: skeleton.parts.map((p) => p.id) },
  {
    name: 'Schultergürtel',
    ids: skeleton.parts.filter((p) => /SCAPULA|CLAVICLE|HUMERUS/.test(p.source!)).map((p) => p.id),
  },
];
save(
  'skeleton',
  skeleton,
  cluster,
  'S. H. Alavi & M. Asseln (2026), Visible-Human-3d-Models, https://doi.org/10.57967/hf/10464\nT. E. Andreassen et al., Three Dimensional Lower Extremity Musculoskeletal Geometry of the Visible Human Female and Male, https://doi.org/10.1038/s41597-022-01905-2',
);
