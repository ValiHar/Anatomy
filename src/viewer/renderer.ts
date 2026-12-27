import * as T from 'three';
import { side, nmat, studio } from './lighting.ts';
import { decodeGeometry } from './decode.ts';
import { raster } from './raster.ts';
export type Parts = Record<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>;
export async function makeView(canvas: HTMLCanvasElement) {
  const raw = atob(document.getElementById('geometry')!.textContent.trim());
  const zip = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) zip[i] = raw.charCodeAt(i);
  const bytes = new DataView(
    await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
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

  for (const [id, g] of Object.entries(decodeGeometry(bytes))) {
    let mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: tex }, emph: { value: 0 } },
      vertexShader: `
    attribute float finish,ao;
    varying vec3 vN;varying float vF,vA;
    void main(){vF=finish;vA=ao;vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
      fragmentShader: `
    varying vec3 vN;varying float vF,vA; uniform sampler2D atlas;uniform float emph;
    void main(){
      vec2 uv=normalize(vN).xy*.496+.5;uv.y=(uv.y+vF)/${nmat}.;
      vec3 c=texture2D(atlas,uv).rgb*(vA*.91+.09);
      if(emph>0.)c=mix(c,vec3(.52,1.,.87)*(.53+c.r*.69),emph);
      if(emph<0.)c=mix(c,vec3(.07,.135,.137),-emph);
      gl_FragColor=vec4(c,1.);
    }`,
    });
    let mesh = new T.Mesh(g, mat);
    mesh.name = id;
    scene.add(mesh);
    parts[id] = mesh;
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
  function render(width: number, height: number, moving = false) {
    let ratio = renderer
      ? Math.min(2.2, Math.max(1.35, window.devicePixelRatio || 1))
      : Math.min(moving ? 0.8 : 2, Math.sqrt((moving ? 650000 : 3100000) / (width * height)));
    let pw = Math.floor(width * ratio),
      ph = Math.floor(height * ratio);
    if (w !== pw || h !== ph) {
      w = pw;
      h = ph;
      if (renderer) renderer.setSize(w, h, false);
      else {
        canvas.width = w;
        canvas.height = h;
      }
    }
    scene.updateMatrixWorld(true);
    if (renderer) renderer.render(scene, camera);
    else if (ctx) raster(ctx, scene, camera, atlas, w, h);
    else throw Error('Rendering unavailable');
  }
  const pointer = new T.Vector2();
  function pick(x: number, y: number) {
    ray.setFromCamera(pointer.set(x * 2 - 1, 1 - y * 2), camera);
    return ray.intersectObjects(
      scene.children.filter((o) => o.visible),
      false,
    )[0]?.object.name;
  }
  return { parts, camera, pick, render };
}
