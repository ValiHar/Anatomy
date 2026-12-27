import {
  catalog,
  groups,
  views,
  parts,
  type Group,
  type Route,
  type View,
  type Part,
} from '../model/catalog.ts';

export const angles = [
  { name: 'Vorderansicht', yaw: 0, pitch: 0 },
  { name: 'Schrägansicht', yaw: 0.58, pitch: 0.16 },
  { name: 'Rückansicht', yaw: Math.PI, pitch: 0 },
  { name: 'Von rechts', yaw: -Math.PI / 2, pitch: 0 },
  { name: 'Von links', yaw: Math.PI / 2, pitch: 0 },
  { name: 'Von oben', yaw: 0, pitch: Math.PI / 2 - 0.0001 },
  { name: 'Von unten', yaw: 0, pitch: -Math.PI / 2 + 0.0001 },
];
export function initialPose() {
  return { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0, labels: true, progress: 0 };
}
export type Pose = ReturnType<typeof initialPose>;
export type Panel = 'list' | 'detail' | 'about' | '';
export const isGroup = (id: string): id is Group => Object.hasOwn(groups, id);
export const tab = (route: Route): View => (isGroup(route) ? groups[route][1] : route);
export const title = (route: Route) => (isGroup(route) ? groups[route][0] : views[route]);
export const parent = (route: Route): Route => (isGroup(route) ? tab(route) : 'uebersicht');

export function includesPart(route: Route, part: Part) {
  const system = groups[part.group][1];
  if (route === 'muskeln' && system === 'skelett') return true;
  if (route === 'atmung') return part.group === 'atemwege';
  if (route !== 'uebersicht') return route === system || route === part.group;
  // Cutaway at rest: the model's right limbs show musculature, its left
  // limbs reveal the skeleton. The open chest exposes the heart and lungs.
  if (system === 'muskeln')
    return (
      part.side === -1 && !['brust-r', 'kleinbrust-r', 'bauch-r', 'seitlich-r', 'saege-r'].includes(part.id)
    );
  return !['rippen-l', 'knorpel-l', 'knorpel-r', 'brustbein'].includes(part.id);
}

export function parse(hash: string): { route: Route; alone: string } {
  const [route, id] = hash.replace(/^#/, '').split('/');
  if (Object.hasOwn(views, route) || isGroup(route)) {
    const r = route as Route;
    return { route: r, alone: Object.hasOwn(catalog, id) && includesPart(r, catalog[id]) ? id : '' };
  }
  if (Object.hasOwn(catalog, route)) return { route: catalog[route].group, alone: route };
  return { route: 'uebersicht', alone: '' };
}

export function fragment(route: Route, alone = '') {
  return alone ? '#' + route + '/' + alone : route === 'uebersicht' ? '' : '#' + route;
}
export class Navigation {
  route: Route = 'uebersicht';
  alone = '';
  pose = initialPose();
  states = new Map<Route, Pose>();
  hidden = new Map<Route, Set<string>>();
  get removed() {
    if (!this.hidden.has(this.route)) this.hidden.set(this.route, new Set());
    return this.hidden.get(this.route)!;
  }
  get visible() {
    return parts.filter((p) =>
      this.alone ? p.id === this.alone : includesPart(this.route, p) && !this.removed.has(p.id),
    );
  }
  visit(route: Route, alone = '', reset = false) {
    if (reset) {
      this.states.clear();
      this.hidden.clear();
    } else if (!this.alone) this.states.set(this.route, { ...this.pose });
    this.route = route;
    this.alone = alone;
    const saved = alone ? undefined : this.states.get(route);
    Object.assign(this.pose, saved ?? initialPose());
  }
}
