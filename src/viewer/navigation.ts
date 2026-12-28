import { organs, organOf } from '../model/organs.ts';
import { study, contextParts } from '../model/study.ts';
import { lookup, components, interiors } from '../model/components.ts';
import {
  groups,
  views,
  bodyParts,
  layerOf,
  type Layer,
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
export type LabelMode = 'auto' | 'parts' | 'compact';
export function initialPose() {
  return {
    yaw: 0,
    pitch: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
    labels: true,
    labelMode: 'auto' as LabelMode,
    layer: 'all' as Layer,
    reference: true,
    levels: false,
    deep: false,
    progress: 0,
    colors: false,
    cutaway: false,
    organView: 0,
  };
}
export type Pose = ReturnType<typeof initialPose>;
export type Panel = 'list' | 'detail' | 'about' | 'organs' | '';
export const isGroup = (id: string): id is Group => Object.hasOwn(groups, id);
export const tab = (route: Route): View => (isGroup(route) ? groups[route][1] : route);
export const title = (route: Route) => (isGroup(route) ? groups[route][0] : views[route]);
export const parent = (route: Route): Route => (isGroup(route) ? tab(route) : 'uebersicht');

export function includesPart(route: Route, part: Part): boolean {
  if (organOf(part)) return route === 'organe' || route === part.group;
  if (route === 'uebersicht') return true;
  const custom = study(route);
  if (custom) return custom.some((p) => p.id === part.id || p.id === part.parentId);
  if (part.parentId) return includesPart(route, lookup[part.parentId]);
  const system = groups[part.group][1];
  if (route === 'nerven' && part.group === 'gehirn') return true;
  if (route === 'blut' && part.group === 'kreislauf') return true;
  if (route === 'muskeln' && system === 'skelett') return true;
  if (route === 'atmung') return part.group === 'atemwege';
  return route === system || route === part.group;
}
export function isNetwork(route: Route) {
  const view = tab(route);
  return view === 'nerven' || view === 'blut';
}

// The optional cutaway opens the chest and exposes the left skeleton.
// It never changes the set of structures available in the overview.
function inCutaway(part: Part) {
  if (groups[part.group][1] === 'muskeln')
    return (
      part.side === -1 &&
      !['bauchtief-r', 'brust-r', 'kleinbrust-r', 'bauch-r', 'seitlich-r', 'saege-r'].includes(part.id)
    );
  return !['sehbahn', 'rippen-l', 'knorpel-l', 'knorpel-r', 'brustbein'].includes(part.id);
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .replaceAll('ä', 'ae')
    .replaceAll('ü', 'ue')
    .replaceAll('ö', 'oe')
    .replaceAll(' ', '-');
export function parse(hash: string): { route: Route; alone: string; layer?: number } {
  const [route, id, key] = hash.replace(/^#/, '').split('/');
  if (Object.hasOwn(views, route) || isGroup(route)) {
    const r = route as Route;
    const alone = Object.hasOwn(lookup, id) && includesPart(r, lookup[id]) ? id : '';
    const layer = organs[alone]?.views.findIndex((v) => slug(v.title) === key) ?? -1;
    return layer < 0 ? { route: r, alone } : { route: r, alone, layer };
  }
  if (Object.hasOwn(lookup, route)) return { route: lookup[route].group, alone: route };
  return { route: 'uebersicht', alone: '' };
}

export function fragment(route: Route, alone = '', layer?: number) {
  const section = layer === undefined ? undefined : organs[alone]?.views[layer];
  if (section) return '#' + route + '/' + alone + '/' + slug(section.title);
  return alone ? '#' + route + '/' + alone : route === 'uebersicht' ? '' : '#' + route;
}
export class Navigation {
  route: Route = 'uebersicht';
  alone = '';
  pose = initialPose();

  states = new Map<string, Pose>();
  hidden = new Map<string, Set<string>>();
  get assembly() {
    return components[this.alone];
  }
  get single() {
    return !!this.alone && !this.assembly;
  }
  get individualLabels() {
    const { labelMode, zoom } = this.pose;
    return labelMode === 'parts' || (labelMode === 'auto' && zoom >= 1.45);
  }
  get breathing() {
    return this.route === 'atmung' && !this.alone;
  }
  get network() {
    return (
      !this.alone &&
      (this.route === 'nerven' ||
        (tab(this.route) === 'blut' && this.route !== 'willis' && this.route !== 'portal'))
    );
  }
  get organView() {
    return organs[this.alone]?.views[this.pose.organView];
  }
  showOrganView(index: number) {
    const view = organs[this.alone]?.views[index];
    if (!view) return;
    Object.assign(this.pose, {
      organView: index,
      yaw: view.yaw,
      pitch: view.pitch,
      zoom: 1,
      panX: 0,
      panY: 0,
      progress: 0,
    });
    this.removed.clear();
  }
  reveal(id: string, focus = false) {
    const organ = organs[this.alone];
    if (organ && (focus || !this.organView?.members.includes(id))) {
      const best = organ.views.reduce((v, o) =>
        o.members.includes(id) && (!v.members.includes(id) || v.members.length > o.members.length) ? o : v,
      );
      this.showOrganView(organ.views.indexOf(best));
    }
    this.removed.delete(id);
  }
  get landmarks() {
    if (this.organView) return this.organView.outline.map((id) => lookup[id]);
    return contextParts(this.route, this.alone, this.interior);
  }
  get musclePreset() {
    return !this.alone && this.route === 'muskeln';
  }
  get spine() {
    return this.route === 'spinal' && !this.alone;
  }
  get teaching() {
    return (
      !!this.organView ||
      (!this.alone && this.route === 'organe') ||
      this.network ||
      !!this.landmarks.length ||
      this.musclePreset
    );
  }
  get scope() {
    return this.alone || this.route;
  }
  get backTo() {
    const id = lookup[this.alone]?.parentId;
    return id && includesPart(this.route, lookup[id]) ? id : '';
  }
  get removed() {
    const key = this.organView
      ? this.scope + '/' + this.pose.organView
      : this.pose.cutaway
        ? 'schnitt'
        : this.musclePreset
          ? this.scope + '/' + String(this.pose.deep)
          : this.network
            ? this.scope + '/' + this.pose.layer
            : this.scope;
    if (!this.hidden.has(key)) this.hidden.set(key, new Set());
    return this.hidden.get(key)!;
  }
  get interior() {
    const ids = interiors[this.alone];
    return !!ids && this.visible.every((p) => ids.includes(p.id));
  }
  showInterior(on: boolean) {
    const keep = interiors[this.alone];
    if (!keep) return;
    this.removed.clear();
    if (on) for (const p of this.assembly) if (!keep.includes(p.id)) this.removed.add(p.id);
    this.pose.progress = 0;
    this.pose.panX = this.pose.panY = 0;
    this.pose.zoom = 1;
  }
  get visible() {
    if (this.single) return [lookup[this.alone]];
    const choices =
      this.assembly ?? study(this.route) ?? bodyParts.filter((p) => includesPart(this.route, p));
    const removed = this.removed;
    const layer = this.organView;
    return choices.filter(
      (p) =>
        !removed.has(p.id) &&
        (!layer || layer.members.includes(p.id)) &&
        (!this.musclePreset || this.pose.deep || groups[p.group][1] !== 'skelett') &&
        (!this.pose.cutaway || inCutaway(p)) &&
        (!this.network || this.pose.layer === 'all' || this.pose.layer === layerOf(p)),
    );
  }
  visit(route: Route, alone = '', reset = false) {
    if (reset) {
      this.states.clear();
      this.hidden.clear();
    } else if (!this.single) this.states.set(this.scope, { ...this.pose });
    this.route = route;
    this.alone = alone;
    const init = initialPose();
    const first = organs[alone]?.views[0];
    if (first) {
      init.yaw = first.yaw;
      init.pitch = first.pitch;
    }
    if (route === 'portal' && !alone) init.yaw = -0.97;
    if (route === 'willis' && !alone) init.pitch = angles[6].pitch;
    if (alone === 'grosshirn' || alone === 'sehbahn') init.reference = false;
    init.colors = [
      'schaedel',
      'grosshirn',
      'handwurzel-r',
      'handwurzel-l',
      'fusswurzel-r',
      'fusswurzel-l',
    ].includes(alone);
    Object.assign(this.pose, this.states.get(this.scope) ?? init);
  }
}
