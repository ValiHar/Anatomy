import type { Part, Route, Vector } from '../model/catalog.ts';
import { groups } from '../model/catalog.ts';
import type { Mesh, Vector3 } from 'three';

// Pull the visible muscles to one side and the viscera to the other,
// leaving the central skeleton as a landmark.
const organOffsets: Record<string, Vector> = {
  sehbahn: [565, -60, 120],
  zwischenhirn: [685, 95, 10],
  grosshirn: [572, 43, 24],
  kleinhirn: [750, 66, -10],
  hirnstamm: [717, -8, 63],
  'lunge-r': [661, 15, 12],
  'lunge-l': [725, 15, 12],
  herz: [678, -15, 142],
  bronchien: [693, 15, -42],
  luftroehre: [693, 15, -42],
  zwerchfell: [693, 10, -10],
  lungenarterie: [693, 15, -42],
  lungenvene: [693, 15, -42],
  leber: [570, -225, 60],
  galle: [614, -351, 60],
  magen: [729, -210, 55],
  milz: [823, -221, -58],
  pankreas: [773, -277, 21],
  duenndarm: [597, -766, 70],
  dickdarm: [856, -754, 0],
  'niere-r': [656, -421, -50],
  'niere-l': [776, -421, -50],
  'harnleiter-r': [656, -421, -50],
  'harnleiter-l': [776, -421, -50],
  blase: [711, -441, -50],
  aorta: [56, -26, 69],
  vene: [-65, -34, 78],
  speiseroehre: [0, 0, -40],
};
export function travel(route: Route, p: Part): Vector {
  const [x, y, z] = p.travel;
  if (route === 'uebersicht') {
    const system = groups[p.group][1];
    if (system === 'nerven') return [-1530, 0, 20];
    if (system === 'blut' || p.id === 'aorta' || p.id === 'vene') return [1470, 0, 20];
    if (organOffsets[p.id]) return organOffsets[p.id];
    // Leave room for both arms between the muscular and skeletal figures.
    if (groups[p.group][1] === 'muskeln') return [-760, 0, 25];
    if (p.group === 'kopf') return [0, 98, 0];
    if (p.group === 'arm') return [x * 0.29, y * 0.28, z * 0.5];
    if (p.group === 'bein') return [x * 0.4, y * 0.3, z * 0.55];
    if (p.id.startsWith('rippen-')) return [70 * p.side, 0, 0];
    return [0, 0, 0];
  }
  if (route === 'muskeln') {
    if (p.id === 'lineaalba') return [300, 410, 25];
    // Each group fans out from an intact skeleton. Related structures
    // use the same relative spacing in their regional views.
    if (groups[p.group][1] === 'skelett') return [0, 0, 0];
    if (p.id === 'zwischenrippen') return [1350, 970, 100];
    if (p.id.startsWith('strecksystem-')) return [1610 * p.side, 200, z];
    if (p.group === 'stamm') return [x + 340 * p.side, y + 235, z];
    if (p.group === 'armmuskeln') return [x + 1000 * p.side, y + 360, z];
    return [x + 320 * p.side, y - 523, z];
  }
  if (route === 'atemwege' && p.id.startsWith('lunge-')) return [p.side * 205, 0, z];
  if (route === 'verdauung' && p.id === 'speiseroehre') return [-320, 0, z];
  if (route === 'atemwege' && p.id === 'zwerchfell') return [0, -133, 0];
  if (route === 'harnwege') {
    if (p.id === 'blase') return [0, -104, 0];
    return [p.side * (p.id.startsWith('niere') ? 120 : 49), 0, z];
  }
  if (route === 'kopf') return [x, y - 140, z];
  return p.travel;
}

// A schematic tidal breath. Pin the lung apices and the upper trachea.
// The diaphragm descends and flattens during inspiration. Keep the
// anatomical source geometry untouched for selection and other views.
export function inhale(progress: number) {
  return (1 - Math.cos(2 * Math.PI * progress)) / 2;
}
export function move(mesh: Mesh, p: Part, route: Route, t: number, offset?: Vector3) {
  mesh.scale.setScalar(1);
  if (offset) {
    mesh.position.copy(offset).multiplyScalar(t);
    return;
  }
  if (route !== 'atmung') {
    mesh.position.fromArray(travel(route, p)).multiplyScalar(t);
    return;
  }
  const b = inhale(t);
  mesh.position.set(0, 0, 0);
  if (p.id === 'zwerchfell') {
    mesh.scale.set(1 + 0.024 * b, 1 - 0.115 * b, 1 + 0.03 * b);
    mesh.position.y = 1000 * (1 - mesh.scale.y);
  } else if (p.id.startsWith('lunge') || p.id === 'bronchien') {
    mesh.scale.set(1 + 0.04 * b, 1 + 0.09 * b, 1 + 0.055 * b);
    mesh.position.y = 1372 * (1 - mesh.scale.y);
  } else if (p.id === 'luftroehre') {
    mesh.scale.y = 1 + 0.055 * b;
    mesh.position.y = 1417 * (1 - mesh.scale.y);
  }
}
