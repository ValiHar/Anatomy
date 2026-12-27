import { Vector3 as V, type OrthographicCamera } from 'three';
import { type Part, type Vector } from '../model/catalog.ts';
import { surfaceLabels } from './raster.ts';
import { spread } from './explode.ts';
import { move } from './motion.ts';
import type { Parts } from './renderer.ts';
import type { Navigation, Panel } from './navigation.ts';
import { $ } from './ui.ts';

// Alternate display colours make adjacent bones and convolutions legible.
const palette: Vector[] = [
  [1.01, 0.82, 0.7],
  [0.68, 0.9, 1.15],
  [1.02, 1.06, 0.8],
  [0.69, 1.03, 1.04],
  [0.94, 0.83, 1.16],
  [1, 0.95, 0.99],
  [0.85, 1.05, 0.84],
];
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
  stacked: boolean;
  coords: Map<Part, [number, number]>;
}
export function frameModel(
  nav: Navigation,
  meshes: Parts,
  camera: OrthographicCamera,
  mode: Panel,
  selected: string,
  moving: boolean,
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
  const offsets = nav.assembly && progress ? spread(visible, meshes) : null;
  for (const mesh of Object.values(meshes)) mesh.visible = false;
  const corner = new V();
  for (const p of visible) {
    const mesh = meshes[p.id];
    mesh.visible = true;
    if (nav.alone) {
      mesh.scale.setScalar(1);
      mesh.position.set(0, 0, 0);
      if (offsets) mesh.position.copy(offsets[p.id]).multiplyScalar(progress);
    } else move(mesh, p, nav.route, progress);
    const tint: V = mesh.material.uniforms.tint.value;
    if (nav.assembly && nav.pose.colors) tint.fromArray(palette[mesh.userData.order % palette.length]);
    else tint.setScalar(1);
    const b = mesh.geometry.boundingBox!;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z);
      if (!nav.breathing) corner.add(mesh.position);
      const x = corner.dot(right),
        y = corner.dot(up);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const focus = p.id === selected;
    // In orthographic projection a shift along the view ray leaves every
    // pixel in place. Bring an occluded search hit in front of its context.
    if (focus && !nav.single) mesh.position.addScaledVector(dir, 3000);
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
    (mobile && !$('previews').hidden ? $('previews').offsetHeight : 0) +
    (!$('focusBar').hidden
      ? $('focusBar').offsetHeight + (landscape ? 9 : mobile ? 14 : 23)
      : mobile
        ? 16
        : landscape
          ? 8
          : 18);
  let bottom = H - pad;
  if (mode === 'detail' && mobile) bottom = $('panel').offsetTop - 14;
  else if (!mode || (W >= 1000 && !landscape))
    bottom =
      (mobile ? $('tools') : nav.single ? $('return') : $('dock')).offsetTop -
      (landscape ? 9 : mobile ? 12 : 17);
  bottom = Math.max(top + 72, bottom);
  let availableWidth = Math.max(100, rightEdge - left);
  const showLabels = labels && !mode && !nav.single;
  if (showLabels && !mobile && !landscape) availableWidth -= Math.min(450, availableWidth * 0.39);
  const stacked =
    !!nav.assembly && mobile && showLabels && bottom - top > 270 && (maxX - minX) / (maxY - minY) > 0.68;
  if (showLabels && mobile && !stacked) availableWidth -= Math.min(140, availableWidth * 0.37);
  const factor = nav.single ? 0.9 : nav.assembly ? 0.98 : nav.breathing ? 0.93 : 1;
  const scale =
    zoom *
    factor *
    Math.min(availableWidth / (maxX - minX), (bottom - top - (stacked ? 100 : 0)) / (maxY - minY));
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
  const coords: Frame['coords'] =
    showLabels && (!moving || nav.breathing)
      ? surfaceLabels(visible, meshes, camera, W, H, {
          individual: nav.individualLabels,
          top: top + (stacked ? 54 : 4),
          bottom: bottom - (stacked ? 54 : 4),
        })
      : new Map();
  const width = (maxX - minX) * scale;
  Object.assign($('shade').style, {
    left: midX + 'px',
    top: midY + (maxY - minY) * scale * 0.499 + 'px',
    width: Math.min(W, width * (nav.alone ? 0.86 : 0.72)) + 'px',
    height: (nav.alone ? 49 : 41) + 'px',
  });
  return { W, H, top, bottom, midX, midY, width, mobile, landscape, coords, stacked };
}
