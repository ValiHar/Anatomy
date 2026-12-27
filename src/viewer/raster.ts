import * as T from 'three';
import type { Part } from '../model/catalog.ts';
import { components } from '../model/components.ts';
import type { Range } from './decode.ts';
import type { Parts } from './renderer.ts';
import { side } from './lighting.ts';
// Fallback for environments where WebGL2 is disabled. The same Three.js meshes,
// camera and transforms are rasterized with a depth buffer in orthographic view.
let depth: Float32Array, frame: ImageData;
const buffers = new WeakMap<T.Object3D, Float32Array>();
export function raster(
  ctx: CanvasRenderingContext2D,
  scene: T.Scene,
  cam: T.OrthographicCamera,
  atlas: Uint8Array,
  W: number,
  H: number,
) {
  if (!frame || frame.width !== W || frame.height !== H) {
    frame = ctx.createImageData(W, H);
    depth = new Float32Array(W * H);
  }
  frame.data.fill(0);
  project(scene.children as Parts[string][], cam, W, H, depth, { out: frame.data, atlas });
  ctx.putImageData(frame, 0, 0);
}

// A small object-ID pass uses exactly the same projection and depth test
// as the fallback renderer. No readback from WebGL or DOM hit testing.
function project(
  objects: Parts[string][],
  cam: T.OrthographicCamera,
  W: number,
  H: number,
  depth: Float32Array,
  target:
    | { out: Uint8ClampedArray; atlas: Uint8Array }
    | { owner: Uint16Array; offsets: number[]; individual: boolean },
) {
  depth.fill(-1e8);
  let vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  for (const [objectIndex, o] of objects.entries()) {
    if (!o.visible) continue;
    const g = o.geometry,
      a = g.attributes,
      p = a.position.array,
      n = a.normal.array,
      oc = a.ao.array,
      mt = a.finish.array,
      ix = g.index!.array;
    const q = new T.Matrix4().multiplyMatrices(vp, o.matrixWorld).elements,
      r = new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld).elements;
    let v = buffers.get(o);
    if (!v || v.length !== p.length * 2) {
      v = new Float32Array(p.length * 2);
      buffers.set(o, v);
    }
    for (let i = 0, j = 0; i < p.length; i += 3, j += 6) {
      let x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      v[j] = (q[0] * x + q[4] * y + q[8] * z + q[12] + 1) * W * 0.5;
      v[j + 1] = (1 - q[1] * x - q[5] * y - q[9] * z - q[13]) * H * 0.5;
      v[j + 2] = -(q[2] * x + q[6] * y + q[10] * z + q[14]) * 4096;
      if ('owner' in target) continue;
      x = n[i];
      y = n[i + 1];
      z = n[i + 2];
      v[j + 3] = r[0] * x + r[4] * y + r[8] * z;
      v[j + 4] = r[1] * x + r[5] * y + r[9] * z;
      v[j + 5] = r[2] * x + r[6] * y + r[10] * z;
    }
    const emphasis = 'out' in target ? o.material.uniforms.emph.value : 0,
      reference = 'out' in target ? o.material.uniforms.reference.value : 0,
      highlight: T.Vector2 = 'out' in target ? o.material.uniforms.highlight.value : null,
      tint: T.Vector3 = 'out' in target ? o.material.uniforms.tint.value : null;
    // Components are contiguous in the packed index buffer. Advance at
    // range boundaries, without splitting meshes or making extra passes.
    const ranges: Range[] | undefined =
      'owner' in target && target.individual ? g.userData.ranges : undefined;
    let owner = 'owner' in target ? target.offsets[objectIndex] : 0;
    let next = 1,
      boundary = ranges?.[next]?.first ?? Infinity;
    for (let f = 0; f < ix.length; f += 3) {
      if (f === boundary) {
        owner++;
        boundary = ranges?.[++next]?.first ?? Infinity;
      }
      let ia = ix[f],
        ib = ix[f + 1],
        ic = ix[f + 2],
        i = ia * 6,
        j = ib * 6,
        k = ic * 6;
      let x = v[i],
        y = v[i + 1],
        dx = v[j] - x,
        dy = v[j + 1] - y,
        tx = v[k] - x,
        ty = v[k + 1] - y;
      let det = dx * ty - dy * tx;
      if (det >= -0.00001) continue;
      const minx = Math.max(0, Math.ceil(Math.min(x, v[j], v[k]))),
        maxx = Math.min(W - 1, Math.floor(Math.max(x, v[j], v[k]))),
        miny = Math.max(0, Math.ceil(Math.min(y, v[j + 1], v[k + 1]))),
        maxy = Math.min(H - 1, Math.floor(Math.max(y, v[j + 1], v[k + 1])));
      const bm = mt[ia] * side * side;
      for (let py = miny; py <= maxy; py++) {
        for (let px = minx; px <= maxx; px++) {
          const b = ((px - x) * ty - (py - y) * tx) / det;
          if (b < -0.00001 || b > 1.00001) continue;
          const c = ((py - y) * dx - (px - x) * dy) / det,
            aa = 1 - b - c;
          if (c < -0.00001 || aa < -0.00001) continue;
          const z = aa * v[i + 2] + b * v[j + 2] + c * v[k + 2],
            l = py * W + px;
          if (z <= depth[l]) continue;
          depth[l] = z;
          if ('owner' in target) {
            target.owner[l] = owner;
            continue;
          }
          const { atlas, out } = target;
          const nx = v[i + 3] * aa + v[j + 3] * b + v[k + 3] * c,
            ny = v[i + 4] * aa + v[j + 4] * b + v[k + 4] * c,
            nz = v[i + 5] * aa + v[j + 5] * b + v[k + 5] * c;
          const sc = (side * 0.496) / Math.sqrt(nx * nx + ny * ny + nz * nz + 1e-8);
          let idx = 4 * (bm + ((nx * sc + side * 0.5) | 0) + side * ((ny * sc + side * 0.5) | 0)),
            s = ((aa * oc[ia] + b * oc[ib] + c * oc[ic]) * 0.91) / 255 + 0.09;
          let cr = atlas[idx] * s * tint.x,
            cg = atlas[idx + 1] * s * tint.y,
            cb = atlas[idx + 2] * s * tint.z;
          const emp = emphasis > 0 && (ia < highlight.x || ia >= highlight.y) ? 0 : emphasis;
          if (emp < 0) {
            cr += (cr - 18) * emp;
            cg += (cg - 34) * emp;
            cb += (cb - 35) * emp;
          }
          if (emp > 0) {
            const hot = 135 + cr * 0.69;
            cr += (hot * 0.52 - cr) * emp;
            cg += (hot - cg) * emp;
            cb += (hot * 0.87 - cb) * emp;
          }
          if (reference) {
            cb = 48 + cr * 0.27;
            cg = 46 + cr * 0.26;
            cr = 27 + cr * 0.21;
          }
          out[4 * l] = cr;
          out[4 * l + 1] = cg;
          out[4 * l + 2] = cb;
          out[4 * l + 3] = reference ? 255 * reference : 255;
        }
      }
    }
  }
}

export function surfaceLabels(
  list: Part[],
  meshes: Parts,
  cam: T.OrthographicCamera,
  width: number,
  height: number,
  { individual = false, fine = false, top = 0, bottom = height } = {},
) {
  const scale = fine
    ? Math.min(1, 900 / Math.max(width, height))
    : Math.min(0.55, 480 / Math.max(width, height));
  const w = Math.ceil(width * scale),
    h = Math.ceil(height * scale);
  const owner = new Uint16Array(w * h);
  const targets: Part[] = [];
  const offsets = list.map((p) => {
    const offset = targets.length + 1;
    targets.push(...(individual ? (components[p.id] ?? [p]) : [p]));
    return offset;
  });
  const objects = list.map((p) => meshes[p.id]);
  objects.forEach((o) => o.updateMatrixWorld(true));
  project(objects, cam, w, h, new Float32Array(owner.length), { owner, offsets, individual });
  // Only rank the portion still visible between the controls when zoomed.
  owner.fill(0, 0, Math.ceil((top * h) / height) * w);
  owner.fill(0, Math.ceil((bottom * h) / height) * w);
  const stats = targets.map((p) => ({ p, x: 0, y: 0, n: 0, score: -Infinity, px: 0, py: 0 }));
  // Estimate distance to the component's silhouette in two passes.
  // Prefer broad visible patches near the centroid over isolated tips.
  const margin = new Uint16Array(owner.length);
  for (let i = 0; i < owner.length; i++) {
    const id = owner[i];
    if (!id) continue;
    const s = stats[id - 1];
    s.n++;
    s.x += i % w;
    s.y += Math.floor(i / w);
    if (i % w && id === owner[i - 1] && id === owner[i - w])
      margin[i] = 1 + Math.min(margin[i - 1], margin[i - w]);
  }
  for (let i = owner.length - 1; i >= 0; i--) {
    const id = owner[i];
    if (!id) continue;
    const s = stats[id - 1];
    margin[i] =
      (i + 1) % w && id === owner[i + 1] && id === owner[i + w]
        ? Math.min(margin[i], 1 + Math.min(margin[i + 1], margin[i + w]))
        : 0;
    const x = i % w,
      y = Math.floor(i / w);
    const score = Math.min(margin[i], 8) - 0.07 * Math.hypot(x - s.x / s.n, y - s.y / s.n);
    if (score > s.score) {
      s.px = x;
      s.py = y;
      s.score = score;
    }
  }
  const coords = new Map<Part, [number, number]>();
  for (const s of stats.sort((a, b) => b.n - a.n)) {
    if (s.n >= (fine ? 5 : 12)) coords.set(s.p, [(s.px * width) / w, (s.py * height) / h]);
  }
  // A vessel can be narrower than a CSS pixel. Reuse the visible surface
  // buffer for near misses, so a tap cannot select an obscured structure.
  function nearby(x: number, y: number, radius: number) {
    const u = x * w,
      v = y * h;
    const dx = Math.ceil((radius * w) / width),
      dy = Math.ceil((radius * h) / height);
    let best = radius * radius,
      id = 0;
    for (let j = Math.max(0, Math.floor(v) - dy); j <= Math.min(h - 1, Math.floor(v) + dy); j++) {
      for (let i = Math.max(0, Math.floor(u) - dx); i <= Math.min(w - 1, Math.floor(u) + dx); i++) {
        const hit = owner[j * w + i];
        if (!hit) continue;
        const d = (((i + 0.5 - u) * width) / w) ** 2 + (((j + 0.5 - v) * height) / h) ** 2;
        if (d < best) {
          best = d;
          id = hit;
        }
      }
    }
    return targets[id - 1]?.id ?? '';
  }
  return { coords, nearby: fine ? nearby : undefined };
}
