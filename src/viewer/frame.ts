import { Vector3 as V, type OrthographicCamera } from 'three';
import { parts, type Part, type Vector } from '../model/catalog.ts';
import { move } from './motion.ts';
import type { Parts } from './renderer.ts';
import type { Navigation, Panel } from './navigation.ts';
import { $ } from './ui.ts';

// Choose representative surface vertices. Long vessels, curved ribs and
// hollow organs need specific landmarks instead of the bounding box centre.
const points: Record<string, Vector> = {
  schaedel: [40, 1595, 68],
  'schlaefe-r': [-65, 1550, 20],
  'kopfwender-r': [-38, 1415, 34],
  'rippen-r': [-90, 1222, 81],
  'rippen-l': [96, 1222, 80],
  'lunge-r': [-80, 1285, 87],
  'lunge-l': [84, 1298, 83],
  herz: [36, 1227, 76],
  leber: [-64, 1100, 90],
  magen: [45, 1086, 90],
  duenndarm: [-30, 940, 83],
  dickdarm: [90, 975, 65],
  'becken-l': [103, 925, 12],
  'becken-r': [-103, 925, 12],
  'delta-r': [-197, 1300, 16],
  'delta-l': [196, 1300, 15],
  'bizeps-r': [-202, 1158, 0],
  'bizeps-l': [202, 1158, 0],
  'quadrizeps-r': [-100, 598, 49],
  'quadrizeps-l': [95, 598, 49],
  'zwilling-l': [60, 295, -87],
  'fussheber-r': [-94, 257, 2],
  'handbeuger-r': [-239, 961, 0],
  'speichenmuskel-r': [-243, 996, -5],
  aorta: [10, 1313, 39],
  vene: [-20, 1277, 30],
  zwerchfell: [-62, 1137, 93],
  bronchien: [6, 1297, 0],
  grosshirn: [0, 1587, 65],
  blase: [0, 805, 39],
  'bauch-l': [19, 1005, 108],
};
export function landmarks(meshes: Parts) {
  const anchors: Record<string, V> = {};
  for (const p of parts) {
    const g = meshes[p.id].geometry;
    const target = points[p.id] ? new V(...points[p.id]) : g.boundingBox!.getCenter(new V());
    const temp = new V(),
      best = new V();
    let min = Infinity;
    for (let i = 0; i < g.attributes.position.count; i++) {
      temp.fromBufferAttribute(g.attributes.position, i);
      const d = temp.distanceToSquared(target);
      if (d < min) {
        min = d;
        best.copy(temp);
      }
    }
    anchors[p.id] = best;
  }
  return anchors;
}

export interface Frame {
  W: number;
  H: number;
  top: number;
  bottom: number;
  midX: number;
  midY: number;
  width: number;
  mobile: boolean;
  landscape: boolean;
  coords: Map<Part, [number, number]>;
}
export function frameModel(
  nav: Navigation,
  meshes: Parts,
  anchors: Record<string, V>,
  camera: OrthographicCamera,
  mode: Panel,
  selected: string,
  hot: string,
): Frame {
  const { yaw, pitch, panX, panY, zoom, progress, labels } = nav.pose;
  const { cos, sin } = Math;
  const dir = new V(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  const right = new V(cos(yaw), 0, -sin(yaw)),
    up = dir.clone().cross(right);
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const visible = nav.visible;
  for (const p of parts) meshes[p.id].visible = false;
  const corner = new V();
  for (const p of visible) {
    const mesh = meshes[p.id];
    mesh.visible = true;
    move(mesh, p, nav.route, nav.alone ? 0 : progress);
    const b = mesh.geometry.boundingBox!;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z);
      if (nav.route !== 'atmung') corner.add(mesh.position);
      const x = corner.dot(right),
        y = corner.dot(up);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const focus = p.id === selected;
    mesh.material.uniforms.emph.value = nav.alone
      ? 0
      : selected
        ? focus
          ? 0.6
          : -0.57
        : p.id === hot
          ? 0.58
          : 0;
    // In orthographic projection a shift along the view ray leaves every
    // pixel in place. Bring an occluded search hit in front of its context.
    if (focus && !nav.alone) mesh.position.addScaledVector(dir, 3000);
  }
  const W = $('app').clientWidth,
    H = $('app').clientHeight;
  const landscape = H <= 520 && W > H,
    mobile = W <= 720 && !landscape;
  const pad = mobile ? 10 : landscape ? 9 : Math.max(14, 0.022 * W);
  const drawer = !!mode && !mobile;
  const left = pad,
    rightEdge = drawer ? $('panel').offsetLeft - pad : W - pad;
  const top =
    $('header').offsetHeight +
    (!$('family').hidden ? (landscape ? 35 : mobile ? 42 : 52) : mobile ? 16 : landscape ? 8 : 18);
  let bottom = H - pad;
  if (mode === 'detail' && mobile) bottom = $('panel').offsetTop - 14;
  else if (!mode || (W >= 1000 && !landscape))
    bottom =
      (mobile ? $('tools') : nav.alone ? $('return') : $('dock')).offsetTop -
      (landscape ? 9 : mobile ? 12 : 17);
  bottom = Math.max(top + 72, bottom);
  let availableWidth = Math.max(100, rightEdge - left);
  const showLabels = labels && !mode && !nav.alone;
  if (showLabels && !mobile && !landscape) availableWidth -= Math.min(450, availableWidth * 0.39);
  if (showLabels && mobile) availableWidth -= Math.min(140, availableWidth * 0.37);
  const factor = nav.alone ? 0.86 : nav.route === 'atmung' ? 0.93 : 1;
  const scale = zoom * factor * Math.min(availableWidth / (maxX - minX), (bottom - top) / (maxY - minY));
  const midX = (rightEdge + left) * 0.5 + panX,
    midY = (top + bottom) * 0.5 + panY;
  const cx = (maxX + minX) * 0.5 - (midX - W * 0.5) / scale,
    cy = (maxY + minY) * 0.5 + (midY - H * 0.5) / scale;
  const target = right.clone().multiplyScalar(cx).addScaledVector(up, cy);
  camera.position.copy(target).addScaledVector(dir, 5400);
  camera.up.set(0, 1, 0);
  camera.lookAt(target);
  camera.left = (-W * 0.5) / scale;
  camera.right = -camera.left;
  camera.top = (H * 0.5) / scale;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const coords: Frame['coords'] = new Map();
  for (const p of visible) {
    const mesh = meshes[p.id];
    const a = anchors[p.id].clone().multiply(mesh.scale).add(mesh.position).project(camera);
    coords.set(p, [((a.x + 1) * W) / 2, ((1 - a.y) * H) / 2]);
  }
  const width = (maxX - minX) * scale;
  Object.assign($('shade').style, {
    left: midX + 'px',
    top: midY + (maxY - minY) * scale * 0.499 + 'px',
    width: Math.min(W, width * (nav.alone ? 0.86 : 0.72)) + 'px',
    height: (nav.alone ? 49 : 41) + 'px',
  });
  return { W, H, top, bottom, midX, midY, width, mobile, landscape, coords };
}
