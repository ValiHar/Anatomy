import { lookup, interiors } from '../model/components.ts';
import { nameOf, type Part, type Route } from '../model/catalog.ts';
import { $, clamp } from './ui.ts';
import type { Frame } from './frame.ts';
import type { Pose } from './navigation.ts';

const cutaway = [
  'schaedel',
  'delta-r',
  'herz',
  'leber',
  'femur-l',
  'quadrizeps-r',
  'lunge-l',
  'duenndarm',
  'schienbein-l',
  'fussheber-r',
  'becken-l',
  'handbeuger-r',
];
const featured: Record<Route, string[]> = {
  uebersicht: [
    'gesicht',
    'delta-r',
    'brust-l',
    'quadrizeps-r',
    'schneider-l',
    'fibularis-l',
    'bizeps-r',
    'bauch-l',
    'seitlich-l',
    'fussheber-r',
    'handbeuger-r',
    'handmuskel-l',
    'knie-l',
  ],
  skelett: [
    'schaedel',
    'rippen-r',
    'oberarm-l',
    'becken-r',
    'femur-l',
    'schienbein-r',
    'schluesselbein-l',
    'elle-r',
    'speiche-l',
    'knie-r',
    'fusswurzel-l',
    'lenden',
  ],
  muskeln: [
    'schlaefe-r',
    'brust-l',
    'bizeps-r',
    'bauch-l',
    'quadrizeps-r',
    'fussheber-r',
    'delta-l',
    'handbeuger-r',
    'schneider-l',
    'fibularis-l',
    'seitlich-r',
    'handmuskel-l',
  ],
  organe: [
    'grosshirn',
    'luftroehre',
    'lunge-l',
    'herz',
    'leber',
    'magen',
    'duenndarm',
    'dickdarm',
    'blase',
    'lunge-r',
  ],
  atmung: ['lunge-r', 'lunge-l', 'luftroehre', 'zwerchfell', 'bronchien'],
  kopf: ['schaedel', 'kiefer', 'oben', 'unten'],
  rumpf: ['hals', 'rippen-l', 'brustbein', 'lenden', 'knorpel-r', 'brustwirbel', 'scheiben'],
  arm: [
    'schluesselbein-r',
    'schulterblatt-l',
    'oberarm-r',
    'speiche-l',
    'elle-r',
    'handwurzel-l',
    'mittelhand-r',
    'finger-l',
  ],
  bein: [
    'becken-r',
    'kreuzbein',
    'femur-l',
    'knie-r',
    'schienbein-l',
    'wade-r',
    'fusswurzel-l',
    'mittelfuss-r',
    'zehen-l',
  ],
  stamm: [
    'gesicht',
    'zwischenrippen',
    'schlaefe-r',
    'kauen-l',
    'kopfwender-r',
    'trapez-l',
    'brust-r',
    'saege-l',
    'seitlich-r',
    'bauch-l',
    'ruecken-r',
  ],
  armmuskeln: [
    'delta-r',
    'bizeps-l',
    'trizeps-r',
    'manschette-l',
    'beuger-r',
    'handbeuger-l',
    'speichenmuskel-r',
    'handstrecker-r',
    'handmuskel-l',
  ],
  beinmuskeln: [
    'gesaess-l',
    'abduktoren-r',
    'hueftbeuger-l',
    'quadrizeps-r',
    'schneider-l',
    'band-r',
    'fussheber-l',
    'zwilling-r',
    'strecker-r',
    'fibularis-l',
  ],
  gehirn: ['grosshirn', 'kleinhirn', 'hirnstamm', 'zwischenhirn', 'sehbahn'],
  kreislauf: ['herz', 'aorta', 'vene', 'lungenarterie', 'lungenvene'],
  atemwege: ['lunge-r', 'lunge-l', 'luftroehre', 'zwerchfell', 'bronchien'],
  verdauung: ['leber', 'magen', 'duenndarm', 'dickdarm', 'speiseroehre', 'milz', 'pankreas', 'galle'],
  harnwege: ['niere-r', 'niere-l', 'harnleiter-r', 'harnleiter-l', 'blase'],
};
const exploded = [
  'grosshirn',
  'schaedel',
  'delta-r',
  'rippen-r',
  'lunge-l',
  'leber',
  'quadrizeps-r',
  'femur-l',
  'dickdarm',
  'zwilling-r',
  'schienbein-l',
  'handmuskel-r',
];
const back: Partial<Record<Route, string[]>> = {
  uebersicht: [
    'schaedel',
    'trapez-r',
    'delta-l',
    'trizeps-r',
    'handstrecker-l',
    'beinbeuger-l',
    'zwilling-l',
    'achilles-l',
    'schulterblatt-l',
    'ruecken-r',
    'lenden',
    'gesaess-r',
    'femur-l',
    'zwilling-r',
    'wade-l',
    'achilles-r',
  ],
  skelett: [
    'schaedel',
    'hals',
    'schulterblatt-r',
    'rippen-l',
    'brustwirbel',
    'oberarm-l',
    'lenden',
    'kreuzbein',
    'femur-r',
    'schienbein-l',
    'wade-r',
    'fusswurzel-l',
  ],
  muskeln: [
    'trapez-r',
    'delta-l',
    'trizeps-r',
    'ruecken-l',
    'handstrecker-r',
    'gesaess-l',
    'beinbeuger-r',
    'zwilling-l',
    'scholle-r',
    'achilles-l',
  ],
  organe: [
    'kleinhirn',
    'speiseroehre',
    'lunge-r',
    'lunge-l',
    'aorta',
    'milz',
    'niere-r',
    'niere-l',
    'harnleiter-r',
    'blase',
  ],
};
const preferred: Record<string, number> = {
  schaedel: 1,
  herz: 1,
  duenndarm: -1,
  leber: -1,
  magen: 1,
  luftroehre: -1,
  bronchien: 1,
  zwerchfell: -1,
  hals: -1,
  brustbein: -1,
  scheiben: 1,
  grosshirn: 1,
  kleinhirn: -1,
  blase: 1,
};
// Use concise anatomical terms on narrow phones. The accessible name
// and the detail panel always retain the full name and side.
const concise: Record<string, string> = {
  gesicht: 'Mimik',
  femur: 'Femur',
  oberarm: 'Humerus',
  schluesselbein: 'Clavicula',
  bauch: 'Bauchmuskel',
  fussheber: 'Fußheber',
  zwilling: 'Wadenmuskel',
  schneider: 'Sartorius',
  seitlich: 'Bauchwand',
  handbeuger: 'Beuger',
  handstrecker: 'Strecker',
  lunge: 'Lunge',
  schlaefe: 'Temporalis',
  gesaess: 'Gluteus',
  hals: 'Halswirbel',
  brust: 'Brustmuskel',
  ruecken: 'Latissimus',
  oben: 'Zähne oben',
  unten: 'Zähne unten',
  knorpel: 'Knorpel',
  speiseroehre: 'Ösophagus',
  brustwirbel: 'Brustwirbel',
  lenden: 'Lendenwirbel',
  trapez: 'Trapezius',
};
const ns = 'http://www.w3.org/2000/svg';
function tag(p: Part, select: (id: string) => void, hover: (id: string) => void) {
  const line = document.createElementNS(ns, 'path'),
    dot = document.createElementNS(ns, 'circle'),
    b = document.createElement('button');
  dot.setAttribute('r', '3.8');
  $('leaders').append(line, dot);
  $('labels').append(b);
  b.className = 'callout';
  b.setAttribute('aria-label', nameOf(p));
  const name = document.createElement('span');
  name.textContent = p.title;
  b.append(name);
  const latin = document.createElement('small');
  latin.textContent = p.latin;
  b.append(latin);
  b.onclick = () => select(p.id);
  b.onpointerenter = () => hover(p.id);
  b.onpointerleave = () => hover('');
  return { line, dot, b, name };
}
type Label = { p: Part; x: number; y: number };
export function labels(select: (id: string) => void, hover: (id: string) => void) {
  const tags = new Map<string, ReturnType<typeof tag>>();
  return function arrange(frame: Frame, route: Route, pose: Pose, show: boolean, hot: string) {
    const { W, H, width, top, bottom, midX, coords, mobile, landscape, stacked } = frame;
    show = show && pose.labels && pose.zoom < 1.85;
    $('labels').hidden = !show;
    $('leaders').style.display = show ? 'block' : 'none';
    if (!show) return;
    const spread = pose.progress > 0.55 && route !== 'atmung';
    const children = Array.from(coords.keys()).filter((p) => p.parentId);
    const list = children.length
      ? children.map((p) => p.id)
      : route === 'uebersicht' && spread
        ? exploded
        : Math.cos(pose.yaw) < -0.4 && !spread
          ? (back[route] ?? featured[route])
          : pose.cutaway
            ? cutaway
            : featured[route];
    const compact = mobile || landscape || W < 850;
    const sides: [Label[], Label[]] = [[], []];
    const visible = new Set<string>();
    const limit = landscape
      ? 2
      : mobile
        ? 3
        : Math.max(3, Math.min(children.length ? 5 : 7, Math.floor((bottom - top) / 67)));
    for (const id of list) {
      const p = lookup[id],
        xy = coords.get(p);
      if (!xy) continue;
      // A sliver of an enclosed mesh can peek through the wall where the
      // source scans meet. Label it only after the wall has been moved.
      if (
        p.parentId === 'herz' &&
        pose.progress === 0 &&
        coords.has(lookup.FMA7274) &&
        interiors.herz.includes(id)
      )
        continue;
      const [x, y] = xy;
      if (x < 8 || x > W - 8 || y < top - 4 || y > bottom + 4) continue;
      const side = stacked
        ? y < frame.midY
          ? -1
          : 1
        : Math.abs(x - midX) > width * 0.075
          ? Math.sign(x - midX)
          : preferred[id] || p.side || (sides[0].length <= sides[1].length ? -1 : 1);
      const group = sides[side < 0 ? 0 : 1];
      if (group.length >= limit) continue;
      if (compact && !p.parentId && (concise[p.id.split('-')[0]] ?? p.title).length > 15) continue;
      if (sides.some((a) => a.some((v) => Math.hypot(v.x - x, v.y - y) < (compact ? 23 : 14)))) continue;
      group.push({ p, x, y });
      visible.add(id);
    }
    for (const [id, t] of tags) {
      if (visible.has(id)) continue;
      t.b.hidden = true;
      t.line.style.display = t.dot.style.display = 'none';
    }
    sides.forEach((group, i) => {
      const s = i === 0 ? -1 : 1;
      group.sort((a, b) => (stacked ? a.x - b.x : a.y - b.y));
      const margin = compact ? 16 : 25;
      const min = top + margin,
        max = bottom - margin;
      const gap = Math.min(
        (max - min) / Math.max(1, group.length - 1),
        compact ? 45 : Math.max(63, (bottom - top) * 0.12),
      );
      let last = min - gap;
      group.forEach(({ x, y, p }, index) => {
        if (!tags.has(p.id)) tags.set(p.id, tag(p, select, hover));
        const { line, dot, b, name } = tags.get(p.id)!;
        const label = compact ? (concise[p.id.split('-')[0]] ?? p.title) : p.title;
        b.classList.toggle('component', !!p.parentId);
        if (name.textContent !== label) name.textContent = label;
        b.hidden = false;
        b.dataset.side = stacked ? '0' : String(s);
        b.classList.toggle('hot', p.id === hot);
        line.style.display = dot.style.display = 'block';
        b.style.maxWidth = mobile
          ? Math.floor(W * (stacked ? 0.31 : 0.265)) + 'px'
          : p.parentId
            ? Math.min(232, W * 0.215) + 'px'
            : '';
        const w = b.offsetWidth,
          h = b.offsetHeight;
        if (stacked) {
          const tx = ((index + 0.5) * W) / group.length;
          const ty = s < 0 ? top : bottom - h;
          const end = s < 0 ? ty + h : ty;
          b.style.transform = 'translate(' + Math.round(tx - w / 2) + 'px,' + Math.round(ty) + 'px)';
          line.setAttribute('d', 'M' + x + ' ' + y + ' L' + tx + ' ' + (end - s * 10) + ' V' + end);
          dot.setAttribute('cx', String(x));
          dot.setAttribute('cy', String(y));
          return;
        }
        let ty = clamp(
          y + (y - (top + bottom) / 2) * 0.15,
          last + gap,
          max - gap * (group.length - index - 1),
        );
        last = ty;
        const gutter = mobile ? 3 : landscape ? 14 : 28;
        const edge = i === 1 && !compact && Math.abs(ty - H / 2) < 130 ? W - 100 : W - gutter;
        const dist = compact ? width * 0.5 + 23 : Math.max(width * 0.5 + 52, Math.min(W * 0.206, 355));
        const end = s < 0 ? Math.max(w + gutter, midX - dist) : Math.min(edge - w, midX + dist);
        if ((end - x) * s < 14) ty = clamp(ty + (y < (bottom + top) / 2 ? -28 : 28), min, max);
        const knee = x + s * Math.max(0, Math.min(Math.abs(ty - y) * 1.12, (end - x) * s - 9));
        b.style.transform =
          'translate(' + Math.round(s < 0 ? end - w : end) + 'px,' + Math.round(ty - h / 2) + 'px)';
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
        line.setAttribute('d', 'M' + x + ' ' + y + ' L' + knee + ' ' + ty + ' H' + end);
      });
    });
  };
}
