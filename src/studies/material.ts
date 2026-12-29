import type { BufferGeometry, MeshStandardMaterial } from 'three';
import { materials, type Finish } from '../model/materials.ts';
import { surfaceGLSL, tissueFrame } from '../viewer/surface.ts';
import type { Key } from './catalog.ts';
import type { Piece } from './model.ts';

// The references have independent nomenclatures, colours and coordinate
// systems. Only share the illustrative surface finish with the body.
export function studyFinish(key: Key, { group, name }: Piece): Finish {
  if (key === 'skeleton' || group === 'Knochen' || group === 'Spongiosa') return 'bone';
  if (/Knorpel|Menisk|Bandscheiben|Schleimbeutel/.test(group)) return 'cartilage';
  if (/Sehnen|Bänder|Kapseln|Faszien/.test(group)) return 'tendon';
  if (group === 'Muskeln') return 'muscle';
  if (group === 'Nerven' || group === 'Faserverbindungen' || group === 'Sehbahn') return 'nerve';
  if (key === 'brain') return group === 'Augenhöhle' || group === 'Ventrikelsystem' ? 'lagoon' : 'brain';
  if (group === 'Venen' || /vene|venensinus/i.test(name)) return 'vein';
  if (group === 'Arterien' || group === 'Gefäße' || /arterie|ast$/i.test(name)) return 'artery';
  if (name === 'Herz') return 'heart';
  if (group === 'Lungenlappen') return 'lung';
  if (group === 'Atemwege') return 'airway';
  if (name === 'Bauchspeicheldrüse' || group === 'Fettkörper') return 'pancreas';
  if (/niere/i.test(name)) return 'kidney';
  if (name === 'Leber') return 'liver';
  if (name === 'Milz') return 'spleen';
  if (/Magen|darm/i.test(name) || group === 'Verdauung') return 'intestine';
  return 'urinary';
}

const finishes = Object.keys(materials);

export function finishMaterial(
  key: Key,
  p: Piece,
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  enabled: { value: boolean },
) {
  // Native UV maps include fine colour and/or normal detail. Never project
  // these across unrelated specimens, or apply a second layer over them.
  if (p.diffuse || p.normal) return;
  const finish = studyFinish(key, p);
  const index = finishes.indexOf(finish);
  const frame = tissueFrame(geometry);
  material.roughness = finish === 'bone' ? 0.74 : finish === 'cartilage' ? 0.34 : 0.49;
  material.customProgramCacheKey = () => 'tissue';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.texturesOn = enabled;
    shader.uniforms.tissue = { value: index };
    shader.uniforms.fibers = { value: frame };
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPoint=position;');
    // The body uses an sRGB lighting atlas. StandardMaterial lights in linear
    // colour space, so convert the modulation before multiplying diffuse.
    shader.fragmentShader =
      surfaceGLSL +
      '\nuniform float tissue;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nfloat detailFactor=finishDetail(tissue,normal);\ndiffuseColor.rgb*=detailFactor*detailFactor;',
      );
  };
}
