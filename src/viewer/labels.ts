import { lookup, interiors } from '../model/components.ts';
import { nameOf, sideName, type Part, type Route } from '../model/catalog.ts';
import { $, clamp } from './ui.ts';
import { placeColumn } from './placement.ts';
import type { Frame } from './frame.ts';
import type { LabelMode, Navigation, Pose } from './navigation.ts';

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
    'FMA4761',
    'vene',
    'aorta',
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
  nerven: [
    'grosshirn',
    'rueckenmark',
    'armplexus-r',
    'ischias-r',
    'femoralis-l',
    'medianus-r',
    'ulnaris-l',
    'phrenicus-r',
    'tibialis-r',
    'fibularisnerv-l',
    'grenzstrang-l',
    'radialis-l',
    'vagus-l',
    'spinal-th-r',
    'suralis-l',
    'trigeminus-r',
  ],
  blut: [
    'herz',
    'aorta',
    'vene',
    'halsschlagader-l',
    'brachialis-r',
    'femoralarterie-l',
    'rosenvene-r',
    'radialarterie-l',
    'cephalica-r',
    'tibialisvorn-r',
    'knievene-l',
    'jugularis-r',
    'pfortader',
    'achselvene-l',
    'handarterien-r',
    'fussarterien-l',
    'femoralvene-r',
    'lungenarterie',
    'lungenvene',
  ],
  willis: ['communicans', 'hirnvorn-r', 'hirnhinten-l', 'carotis-r', 'basilaris', 'hirnmitte-l'],
  portal: [
    'pfortader',
    'milzvene',
    'gekroesevene',
    'gekroeseunten',
    'lebervene-r',
    'lebervene-l',
    'lebervenemitte',
    'vene',
  ],
  thoraxnerven: ['phrenicus-r', 'vagus-l', 'bronchien', 'lungenarterie', 'lungenvene'],
  hirnnerven: [
    'FMA50875',
    'FMA50878',
    'sehbahn',
    'olfactorius-l',
    'trigeminus-r',
    'facialis-l',
    'vagus-r',
    'accessorius-l',
    'hypoglossus-r',
  ],
  spinal: ['rueckenmark', 'spinal-c-r', 'spinal-th-l', 'spinal-l-r', 'spinal-s-l', 'spinal-co-r'],
  rumpfnerven: ['halsplexus-r', 'grenzstrang-l', 'phrenicus-r', 'splanchnicus-l'],
  armnerven: ['armplexus-r', 'axillaris-l', 'radialis-l', 'medianus-r', 'ulnaris-l'],
  beinnerven: [
    'lumbalplexus-r',
    'sakralplexus-l',
    'femoralis-r',
    'ischias-l',
    'tibialis-r',
    'fibularisnerv-l',
  ],
  kopfgefaesse: ['basilaris', 'hirnmitte-r', 'carotis-l', 'jugularis-r', 'wirbelarterie-l'],
  rumpfgefaesse: ['pfortader', 'milzvene', 'azygos', 'rippenarterien', 'rippenvenen'],
  armgefaesse: [
    'achselarterie-r',
    'brachialis-l',
    'radialarterie-r',
    'ulnararterie-l',
    'cephalica-r',
    'basilica-l',
  ],
  beingefaesse: [
    'femoralarterie-r',
    'femoralvene-l',
    'rosenvene-r',
    'kniearterie-l',
    'tibialisvorn-r',
    'fussarterien-l',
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
  trigeminus: 'Trigeminus',
  medianus: 'Medianus',
  ulnaris: 'Ulnaris',
  radialis: 'Radialis',
  musculocutaneus: 'Muskel-Haut-Nerv',
  grenzstrang: 'Grenzstrang',
  femoralis: 'N. femoralis',
  phrenicus: 'Phrenicus',
  ischias: 'Ischias',
  tibialis: 'N. tibialis',
  fibularisnerv: 'N. fibularis',
  fibularishaut: 'N. fibularis superficialis',
  saphenus: 'N. saphenus',
  halsschlagader: 'Halsschlagader · oben',
  jugularis: 'Innere Halsvene · oben',
  brachialis: 'Armarterie',
  aorta: 'Aorta',
  radialarterie: 'A. radialis',
  ulnararterie: 'A. ulnaris',
  cephalica: 'V. cephalica',
  basilica: 'V. basilica',
  handarterien: 'Handbögen',
  femoralarterie: 'A. femoralis',
  femoralvene: 'V. femoralis',
  kniearterie: 'A. poplitea',
  knievene: 'V. poplitea',
  tibialisvorn: 'A. tibialis ant.',
  tibialishinten: 'A. tibialis post.',
  knienetz: 'Knienetz',
};
export function labelControls(pose: Pose, update: () => void) {
  const panel = $('labelOptions'),
    trigger = $('labelSettings'),
    toggle = $('tag');
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-level]'));
  function sync() {
    toggle.setAttribute('aria-pressed', String(pose.labels));
    for (const b of buttons) b.setAttribute('aria-pressed', String(pose.labelMode === b.dataset.level));
  }
  function close(focus = false) {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (focus) trigger.focus({ preventScroll: true });
  }
  toggle.onclick = () => {
    pose.labels = !pose.labels;
    update();
  };
  trigger.onclick = () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    buttons.find((b) => b.dataset.level === pose.labelMode)?.focus({ preventScroll: true });
  };
  for (const b of buttons) {
    b.onclick = () => {
      pose.labelMode = b.dataset.level as LabelMode;
      pose.labels = true;
      close(true);
      update();
    };
  }
  const latin = $('latin');
  const room = matchMedia('(min-width: 931px) and (min-height: 581px)');
  latin.checked = room.matches;
  room.onchange = () => {
    latin.checked = room.matches;
    update();
  };
  latin.onchange = () => {
    room.onchange = null;
    pose.labels = true;
    update();
  };
  for (const event of ['pointerdown', 'focusin']) {
    document.addEventListener(event, (e) => {
      if (!panel.hidden && e.target instanceof Node && e.target !== trigger && !panel.contains(e.target))
        close();
    });
  }
  function keydown(key: string, single: boolean) {
    if (key.toLowerCase() === 'l' && !single) {
      close();
      toggle.click();
    } else if (!panel.hidden && key === 'Escape') close(true);
    else if (!panel.hidden && (key === 'ArrowUp' || key === 'ArrowDown')) {
      const current = buttons.findIndex((b) => b === document.activeElement);
      buttons[(current + (key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
    } else return false;
    return true;
  }
  return { sync, close, keydown };
}

export function hint(p: Part, x: number, y: number) {
  const el = $('hint');
  if (el.dataset.id !== p.id) {
    el.dataset.id = p.id;
    $('hintName').textContent = nameOf(p);
    $('hintLatin').textContent = p.latin;
    $('hintGroup').textContent = p.parentId ? lookup[p.parentId].title : '';
  }
  el.hidden = false;
  const w = el.offsetWidth,
    h = el.offsetHeight;
  const left = x + w + 26 > innerWidth ? x - w - 16 : x + 16;
  const top = y - h - 16 < $('header').offsetHeight ? y + 18 : y - h - 16;
  el.style.transform =
    'translate(' + clamp(left, 6, innerWidth - w - 6) + 'px,' + clamp(top, 6, innerHeight - h - 6) + 'px)';
}

const ns = 'http://www.w3.org/2000/svg';
function tag(p: Part, select: (id: string) => void, hover: (id: string) => void) {
  const line = document.createElementNS(ns, 'path'),
    dot = document.createElementNS(ns, 'circle'),
    b = document.createElement('button');
  dot.setAttribute('r', '3.8');
  dot.dataset.id = p.id;
  $('leaders').append(line, dot);
  $('labels').append(b);
  b.className = 'callout';
  b.dataset.id = p.id;
  b.setAttribute('aria-label', nameOf(p));
  b.setAttribute('aria-description', (p.parentId ? lookup[p.parentId].title + ' · ' : '') + p.latin);
  const title = document.createElement('span');
  title.className = 'term';
  const name = document.createElement('span');
  title.append(name);
  if (p.side) {
    const badge = document.createElement('b');
    badge.textContent = p.side < 0 ? 'R' : 'L';
    badge.title = sideName(p);
    badge.setAttribute('aria-hidden', 'true');
    title.append(badge);
  }
  const latin = document.createElement('small');
  latin.lang = 'la';
  latin.textContent = p.latin;
  b.append(title, latin);
  b.onclick = () => select(p.id);
  b.onpointerenter = () => hover(p.id);
  b.onfocus = () => {
    if (b.matches(':focus-visible')) hover(p.id);
  };
  b.onpointerleave = b.onblur = () => hover('');
  return { line, dot, b, name };
}

// Qualify terms like "Langer Kopf" when the group is not already in the heading.
const qualify = new Set([
  'bizeps',
  'trizeps',
  'brust',
  'delta',
  'kauen',
  'trapez',
  'zwilling',
  'zwischenrippen',
  'lunge',
]);
function caption(p: Part, short: boolean, assembly: boolean) {
  const id = (p.parentId ?? p.id).split('-')[0];
  if (!p.parentId) return short ? (concise[id] ?? p.title) : p.title;
  if (!assembly && qualify.has(id)) {
    const parent = lookup[p.parentId].title;
    return (short ? (concise[id] ?? parent) : parent) + ' · ' + p.title;
  }
  return short && (id === 'oben' || id === 'unten') ? p.title.split(' · ')[0] : p.title;
}

type Label = { p: Part; x: number; y: number };
function candidates(frame: Frame, route: Route, pose: Pose) {
  const { W, top, bottom, coords } = frame;
  const spread = pose.progress > 0.55 && route !== 'atmung';
  const featuredIds =
    route === 'uebersicht' && spread
      ? exploded
      : Math.cos(pose.yaw) < -0.4 && !spread
        ? (back[route] ?? featured[route])
        : pose.cutaway
          ? cutaway
          : featured[route];
  // The surface pass returns the largest visible patches first. Start with
  // one per landmark, then use other distinct names before mirrored pairs.
  const first = new Map<string, Label>();
  const rest: Label[] = [];
  for (const [p, [x, y]] of coords) {
    if (x < 7 || x > W - 7 || y < top || y > bottom) continue;
    if (
      p.parentId === 'herz' &&
      pose.progress === 0 &&
      coords.has(lookup.FMA7274) &&
      interiors.herz.includes(p.id)
    )
      continue;
    if (pose.progress === 0 && p.id === 'FMA52735' && Math.cos(pose.yaw) > 0.6 && !pose.levels) continue;
    const id = featuredIds.includes(p.id) ? p.id : (p.parentId ?? p.id);
    const item = { p, x, y };
    if (featuredIds.includes(id) && !first.has(id)) first.set(id, item);
    else rest.push(item);
  }
  const ranked = featuredIds.flatMap((id) => first.get(id) ?? []);
  const seen = new Set(ranked.map(({ p }) => p.title));
  const duplicates: Label[] = [];
  for (const item of rest) {
    (seen.has(item.p.title) ? duplicates : ranked).push(item);
    seen.add(item.p.title);
  }
  const ordered = ranked.concat(duplicates);
  if (route === 'spinal' && pose.levels) {
    const keys = [
      'N-C8-r',
      'FMA12525',
      'FMA9165',
      'FMA13072',
      'N-L2-l',
      'FMA13073',
      'rueckenmark',
      'N-Th5-r',
      'N-S1-r',
      'N-C2-r',
      'N-Th12-l',
    ];
    const rank = (p: Part) => {
      const i = keys.indexOf(p.id);
      return i < 0 ? 100 : i;
    };
    ordered.sort((a, b) => rank(a.p) - rank(b.p));
  }
  return ordered;
}

function choose(frame: Frame, nav: Navigation) {
  const { top, bottom, W, width, midY, mobile, landscape, stacked } = frame;
  const compact = nav.pose.labelMode === 'compact';
  const height = bottom - top;
  const limit = stacked
    ? 3
    : Math.max(
        1,
        Math.min(
          landscape ? 4 : mobile ? 6 : 14,
          Math.floor((height / (landscape ? 58 : mobile ? 82 : 58)) * (compact ? 0.62 : 1)),
        ),
      );
  const sides: [Label[], Label[]] = [[], []];
  const queue = candidates(frame, nav.route, nav.pose);
  const count = queue.length;
  for (const [rank, item] of queue.entries()) {
    const { p, x, y } = item;
    const center = W / 2;
    const central = !p.side && Math.abs(x - center) < Math.min(width * 0.075, W * 0.07);
    const side =
      nav.spine && nav.pose.levels && p.group === 'rumpf'
        ? 1
        : stacked
          ? y < midY
            ? -1
            : 1
          : !central
            ? Math.sign(x - center)
            : preferred[p.parentId ?? p.id] || (sides[0].length <= sides[1].length ? -1 : 1);
    const group = sides[side < 0 ? 0 : 1];
    if (group.length >= limit) continue;
    if (stacked && group.some((v) => Math.abs(v.x - x) < W * (nav.organView ? 0.035 : 0.14))) continue;
    const separation =
      nav.spine && nav.pose.levels ? 7 : mobile ? (nav.organView ? 11 : 19) : landscape ? 16 : 13;
    if (sides.some((a) => a.some((v) => Math.hypot(v.x - x, v.y - y) < separation))) continue;
    // Spread leaders along the whole silhouette before filling smaller gaps.
    if (!stacked && rank < count && group.some((v) => Math.abs(v.y - y) < separation)) {
      queue.push(item);
      continue;
    }
    group.push(item);
  }
  return sides;
}

export function labels(select: (id: string) => void, hover: (id: string) => void) {
  const tags = new Map<string, ReturnType<typeof tag>>();
  let active = new Set<string>();
  function highlight(hot: string) {
    const parent = lookup[hot]?.parentId;
    for (const id of active) {
      const { b, line, dot } = tags.get(id)!;
      const on = id === hot || id === parent;
      b.classList.toggle('hot', on);
      line.classList.toggle('hot', on);
      dot.classList.toggle('hot', on);
    }
  }
  function arrange(frame: Frame, nav: Navigation, show: boolean) {
    const { W, width, top, bottom, midX, mobile, landscape, stacked } = frame;
    show = show && nav.pose.labels && frame.coords.size > 0;
    $('labels').hidden = !show;
    $('leaders').style.display = show ? 'block' : 'none';
    if (!show) return;
    const visible = new Set<string>();
    const sides = choose(frame, nav);
    const short = mobile || landscape || W < 850;
    const pad = mobile ? 4 : landscape ? 12 : 22;
    const left = Math.max(pad, $('previews').getBoundingClientRect().right + 10);
    const right = mobile || landscape ? W - pad : $('tools').getBoundingClientRect().left - 12;
    const maxWidth = mobile ? W * (stacked ? 0.317 : 0.29) : Math.min(290, W * 0.225);
    $('labels').classList.toggle('bilingual', $('latin').checked);
    sides.forEach((group, i) => {
      const s = i === 0 ? -1 : 1;
      const edge = i === 0 ? (landscape ? 54 : short ? pad : left) : right;
      const center = W / 2;
      const dist = short ? width * 0.5 + 20 : Math.max(width * 0.5 + 46, Math.min(W * 0.206, 355));
      const labels = group
        .filter(({ x }) => stacked || (edge - x) * s > 0)
        .map(({ x, y, p }) => {
          if (!tags.has(p.id)) tags.set(p.id, tag(p, select, hover));
          const { b, name } = tags.get(p.id)!;
          const label = caption(p, short && !$('latin').checked, !!nav.assembly);
          const bone = nav.spine && p.group === 'rumpf';
          b.classList.toggle('vertebra', bone);
          tags.get(p.id)!.dot.classList.toggle('vertebra', bone);
          b.classList.toggle('component', !!p.parentId);
          if (name.textContent !== label) name.textContent = label;
          b.hidden = false;
          b.dataset.side = stacked ? '0' : String(s);
          b.style.maxWidth = Math.floor(maxWidth) + 'px';
          return { x, y, p, b, tx: 0, ty: 0, w: 0, h: 0 };
        });
      // Measure wrapped names in one batch before placing the column.
      for (const item of labels) {
        item.w = item.b.offsetWidth;
        item.h = item.b.offsetHeight;
        const end = center + s * Math.min(dist, (edge - center) * s - item.w);
        item.tx = s < 0 ? end - item.w : end;
      }
      if (stacked) {
        labels.sort((a, b) => a.x - b.x);
        labels.forEach((item, index) => {
          item.tx = ((index + 0.5) * W) / labels.length - item.w / 2;
          item.ty = s < 0 ? top : bottom - item.h;
        });
      } else {
        const first =
          s > 0 && !$('restore').hidden
            ? Math.max(top, $('restore').getBoundingClientRect().bottom + 6)
            : top;
        while (!placeColumn(labels, first, bottom, short ? 6 : 10)) {
          labels.pop()!.b.hidden = true;
        }
      }
      labels.forEach(({ x, y, p, b, w, h, tx, ty }) => {
        visible.add(p.id);
        const { line, dot } = tags.get(p.id)!;
        line.style.display = dot.style.display = 'block';
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
        if (stacked) {
          const cx = tx + w / 2;
          const end = s < 0 ? ty + h : ty;
          line.setAttribute('d', 'M' + x + ' ' + y + ' L' + cx + ' ' + (end - s * 10) + ' V' + end);
        } else {
          const end = s < 0 ? tx + w : tx;
          const cy = ty + h / 2;
          if ((end - x) * s < 9) {
            line.setAttribute(
              'd',
              'M' + x + ' ' + y + ' L' + clamp(x, tx + 6, tx + w - 6) + ' ' + (y < ty ? ty : ty + h),
            );
          } else {
            const knee = x + s * Math.min(Math.abs(cy - y) * 1.12, (end - x) * s - 9);
            line.setAttribute('d', 'M' + x + ' ' + y + ' L' + knee + ' ' + cy + ' H' + end);
          }
        }
        b.classList.toggle(
          'overlay',
          Math.abs(midX - (tx + w / 2)) < (width + w) / 2 + 4 && (!stacked || nav.pose.zoom > 1.05),
        );
        b.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)';
      });
    });
    for (const id of active) {
      if (visible.has(id)) continue;
      const { b, line, dot } = tags.get(id)!;
      b.hidden = true;
      line.style.display = dot.style.display = 'none';
    }
    active = visible;
  }
  return { arrange, highlight };
}
