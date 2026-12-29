import { sectionGeometry, setSection } from './section.ts';
import { organs } from '../model/organs.ts';
import { separateVessels } from '../model/identity.ts';
import { contextAssemblies } from '../model/study.ts';
import * as T from 'three';
import { side, nmat, studio } from './lighting.ts';
import { components, lookup } from '../model/components.ts';
import { decodeGeometry, hitPart, splitGeometry, type Range } from './decode.ts';
import { surfaceGLSL, tissueFrame } from './surface.ts';
import { bodyRefinement } from './refine.ts';
import { raster } from './raster.ts';
declare const DETAIL_FILES: Record<string, string>;
export type Parts = Record<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>;
export async function makeView(canvas: HTMLCanvasElement) {
  const source = document.getElementById('geometry')!;
  const url = source.dataset.src;
  async function compressed() {
    if (url) {
      const response = await fetch(url);
      if (!response.ok || !response.body) throw Error('Modell nicht verfügbar');
      return response.body;
    }
    const raw = atob(source.textContent.trim());
    const zip = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) zip[i] = raw.charCodeAt(i);
    return new Blob([zip]).stream();
  }
  const bytes = new DataView(
    await new Response((await compressed()).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  );
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12000),
    scene = new T.Scene(),
    atlas = studio(),
    parts: Parts = {},
    ray = new T.Raycaster();
  const tex = new T.DataTexture(atlas, side, side * nmat, T.RGBAFormat);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;

  const base = decodeGeometry(bytes);
  const texturesOn = { value: true };
  function attach(id: string, g: T.BufferGeometry) {
    let mat = new T.ShaderMaterial({
      uniforms: {
        texturesOn,
        fibers: { value: tissueFrame(g) },
        reference: { value: 0 },
        ring: { value: 0 },
        atlas: { value: tex },
        emph: { value: 0 },
        highlight: { value: new T.Vector2() },
        tint: { value: new T.Vector3(1, 1, 1) },
      },
      vertexShader: `
    attribute float finish,ao; varying vec3 localPoint;
    uniform vec2 highlight;
    uniform float emph;
    varying vec3 vN;varying float vF,vA,vEmph,vHeight;
    void main(){
      float i=float(gl_VertexID);
      vEmph = emph > 0. && (i < highlight.x || i >= highlight.y) ? 0. : emph;
      localPoint=position;vHeight=position.y;vF=finish;vA=ao;vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
   `,
      fragmentShader: `
    ${surfaceGLSL}
    varying vec3 vN;varying float vF,vA,vEmph,vHeight; uniform sampler2D atlas;uniform vec3 tint;uniform float reference,ring;
    void main(){
      vec3 N=normalize(vN);
      float detail=finishDetail(vF,N);
      vec2 uv=N.xy*.496+.5;uv.y=(uv.y+vF)/${nmat}.;
      vec3 c=texture2D(atlas,uv).rgb*tint*(vA*.91+.09)*detail;
      if(ring!=0.)c=ring==1.||(ring==2.&&vHeight>1535.)?vec3(1.,.75,.28)*(.32+.82*c.r):vec3(.39,.55,.64)*(.25+.74*c.r);
      if(vEmph>0.)c=mix(c,vec3(.52,1.,.87)*(.53+c.r*.69),vEmph);
      if(vEmph<0.)c=mix(c,vec3(.07,.135,.137),-vEmph);
      if(reference>0.)c=vec3(.105,.18,.19)+vec3(.21,.26,.27)*c.r;
      gl_FragColor=reference>0.?vec4(c*reference,reference):vec4(c,1.);
    }`,
    });
    let mesh = new T.Mesh(g, mat);
    mesh.name = id;
    scene.add(mesh);
    parts[id] = mesh;
  }
  for (const [id, g] of Object.entries(base)) attach(id, g);

  // The offline model has every component. Online, replace just the current
  // assembly with its fine surfaces. Keep at most one resolution upgrade alive.
  let active = '',
    pending: AbortController | undefined;
  function detach() {
    if (!active) return;
    for (const child of components[active] ?? []) {
      const mesh = parts[child.id];
      scene.remove(mesh);
      setSection(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      delete parts[child.id];
    }
    const mesh = parts[active];
    if (mesh.geometry !== base[active]) {
      mesh.geometry.dispose();
      mesh.geometry = base[active];
    }
  }
  function mount(geo: T.BufferGeometry) {
    const children = components[active];
    if (!children) {
      parts[active].geometry = geo;
      return;
    }
    const pieces = splitGeometry(lookup[active], geo);
    for (const [id, g] of Object.entries(pieces)) attach(id, g);
    children.forEach((p, i) => {
      // Keep corresponding skull bones the same colour on both sides.
      parts[p.id].userData.order =
        active === 'schaedel' ? [0, 1, 2, 3, 3, 4, 0, 1, 1, 2, 2, 0, 0, 3, 3, 4, 4, 1, 1, 2, 2][i] : i;
    });
  }
  // Linked regions use attribute views of the original packed geometry.
  // Never draw the whole parent and its linked children together.
  function restoreLinked(id: string) {
    if (!contextAssemblies.has(id)) return;
    for (const [key, g] of Object.entries(splitGeometry(lookup[id], base[id]))) attach(key, g);
  }
  for (const id of contextAssemblies) restoreLinked(id);
  const refinement = bodyRefinement(parts, base, camera, DETAIL_FILES, (loading) =>
    canvas.setAttribute('aria-busy', String(loading)),
  );
  function activate(id: string, changed: (state: 'base' | 'loading' | 'ready') => void) {
    const next = lookup[id]?.parentId ?? id;
    if (next === active) return;
    pending?.abort();
    refinement.clear();
    detach();
    restoreLinked(active);
    active = next;
    if (contextAssemblies.has(active)) detach();
    if (!active) return;
    mount(base[active]);
    const version = DETAIL_FILES[next];
    const online = version && /^https?:$/.test(location.protocol);
    changed(online ? 'loading' : 'base');
    if (!online) return;
    pending = new AbortController();
    const { signal } = pending;
    async function refine() {
      const res = await fetch('./detail/' + next + '.bin?v=' + version, { signal });
      if (!res.ok || !res.body) throw Error('Detail ' + res.status);
      const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      if (signal.aborted) return;
      const geo = decodeGeometry(new DataView(data), [next])[next];
      detach();
      mount(geo);
      changed('ready');
    }
    refine().catch(() => {
      if (!signal.aborted) changed('base');
    });
  }
  let renderer: T.WebGLRenderer | undefined,
    ctx: CanvasRenderingContext2D | null = null;
  const options: WebGLContextAttributes = {
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  };
  const gl = canvas.getContext('webgl2', options);
  if (gl) renderer = new T.WebGLRenderer({ canvas, context: gl, ...options });
  else ctx = canvas.getContext('2d', { alpha: true });
  let w = 1,
    h = 1;
  function resize(width: number, height: number) {
    if (w === width && h === height) return;
    w = width;
    h = height;
    if (renderer) renderer.setSize(w, h, false);
    else {
      canvas.width = w;
      canvas.height = h;
    }
  }
  function render(
    width: number,
    height: number,
    moving: boolean,
    selected: string,
    hot: string,
    refine?: () => void,
  ) {
    // Both renderers highlight just the picked vertices, including in an
    // overview where a whole assembly is drawn as a single mesh.
    for (const mesh of Object.values(parts)) {
      if (!mesh.visible) continue;
      const { name, geometry, material } = mesh;
      const ranges: Range[] | undefined = geometry.userData.ranges;
      const range = lookup[hot]?.parentId === name ? ranges?.find((r) => r.id === hot) : undefined;
      const start = range?.start ?? 0;
      material.uniforms.highlight.value.set(
        start,
        start + (range?.vertices ?? geometry.attributes.position.count),
      );
      material.uniforms.emph.value = selected
        ? selected === name
          ? 0.6
          : -0.57
        : name === hot || range
          ? 0.58
          : 0;
    }
    let ratio = renderer
      ? Math.min(2.2, Math.max(1.35, window.devicePixelRatio || 1))
      : Math.min(moving ? 0.8 : 2, Math.sqrt((moving ? 650000 : 3100000) / (width * height)));
    let pw = Math.floor(width * ratio),
      ph = Math.floor(height * ratio);
    resize(pw, ph);
    scene.updateMatrixWorld(true);
    if (renderer) {
      refine?.();
      renderer.render(scene, camera);
    } else if (ctx) raster(ctx, scene, camera, atlas, w, h);
    else throw Error('Rendering unavailable');
  }
  const pointer = new T.Vector2();
  function pick(x: number, y: number, individual: boolean, levels = false) {
    ray.setFromCamera(pointer.set(x * 2 - 1, 1 - y * 2), camera);
    const hit = ray.intersectObjects(
      scene.children.filter(
        (o) =>
          o.visible &&
          (!parts[o.name].material.uniforms.reference.value ||
            (levels && lookup[o.name].group === 'rumpf' && !!lookup[o.name].parentId)),
      ),
      false,
    )[0];
    if (!hit) return '';
    const id = hit.object.name;
    return (individual || separateVessels(id)) && hit.faceIndex != null
      ? hitPart(id, parts[id].geometry, hit.faceIndex)
      : id;
  }
  // Render the shortcut thumbnails from the same embedded model, even
  // offline. No additional downloads or extra WebGL contexts are needed.
  function thumbnail(id: string, canvas: HTMLCanvasElement, yaw: number) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const g = base[id],
      center = g.boundingBox!.getCenter(new T.Vector3());
    const size = g.boundingBox!.getSize(new T.Vector3());
    const extent = Math.max(size.x, size.y, size.z) * 0.55;
    const cam = new T.OrthographicCamera(-extent, extent, extent, -extent, 1, 2000);
    cam.position.set(Math.sin(yaw) * 650, 98, Math.cos(yaw) * 650).add(center);
    cam.lookAt(center);
    cam.updateMatrixWorld(true);
    const preview = new T.Scene();
    const layer = organs[id]?.views[0];
    if (layer) {
      const pieces = splitGeometry(lookup[id], g);
      for (const key of layer.members) {
        const surface = layer.cut?.shells.includes(key)
          ? sectionGeometry(pieces[key], layer.cut)
          : pieces[key];
        preview.add(new T.Mesh(surface, parts[id].material));
      }
    } else preview.add(new T.Mesh(g, parts[id].material));
    raster(ctx, preview, cam, atlas, canvas.width, canvas.height);
  }
  return { parts, camera, pick, render, activate, thumbnail, renderer, resize, refinement, texturesOn };
}
