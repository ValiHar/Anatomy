import {
  compare,
  studies,
  studyPath,
  studyPresets,
  presetPath,
  presetId,
  type StudyTarget,
} from './catalog.ts';
import type { Piece, Preset, Study } from './model.ts';
import { createScene, type SharedView } from './scene.ts';
import { slices } from './scan.ts';
import { button, el, status, tooltip } from './ui.ts';
import { initialPose, type Pose } from '../viewer/navigation.ts';
import { $ } from '../viewer/ui.ts';

interface Hooks {
  schedule: () => void;
  changed: () => void;
  stop: () => void;
  back: () => void;
  list: () => void;
}

export function mountStudy(target: StudyTarget, view: SharedView, pose: Pose, hooks: Hooks) {
  const { key } = target;
  const controller = new AbortController();
  const signal = controller.signal;
  const workspace = el('workspace');
  const app = $('app');
  workspace.replaceChildren(el<HTMLTemplateElement>('regionTemplate').content.cloneNode(true));
  app.classList.add('inStudy');
  const preset = el<HTMLSelectElement>('preset');
  let data: Study | undefined,
    scene: ReturnType<typeof createScene> | undefined,
    scanView: ReturnType<typeof slices> | undefined;
  let visible = new Set<number>(),
    selected: Piece | undefined,
    isolated = false;
  let choices: Preset[] = [];
  const groups = new Map<string, Piece[]>();
  Object.assign(pose, initialPose(), { labels: pose.labels, labelMode: pose.labelMode });
  const initial =
    key === 'hand'
      ? [0.05, 0.05]
      : key === 'shoulder'
        ? [-0.37, 0.14]
        : key === 'skeleton' || key === 'pelvis' || key === 'leg'
          ? [0.12, 0.08]
          : [0.37, 0.34];
  function fit() {
    hooks.stop();
    Object.assign(pose, { panX: 0, panY: 0, zoom: 1, progress: 0 });
  }
  function reset() {
    fit();
    pose.yaw = initial[0];
    pose.pitch = initial[1];
  }
  reset();
  const region = el('regionName');
  region.textContent = studies[key][0];
  button('fromRegion').onclick = hooks.back;
  button('regionParts').onclick = hooks.list;
  button('align').onclick = () => {
    hooks.stop();
    pose.progress = 0;
    hooks.schedule();
  };
  function sync() {
    const p = selected;
    const twin = p && compare(key, p.id);
    const link = el<HTMLAnchorElement>('compare');
    link.hidden = !twin;
    if (twin) {
      link.href = twin.href;
      link.textContent = twin.label + ' ›';
    }
    document.title = (p?.name ?? region.textContent) + ' · Anatomie 3D';
    const choice = choices[preset.selectedIndex];
    const path =
      !p && choice && preset.selectedIndex > 0
        ? presetPath(key, choice.name)
        : studyPath(key, p?.id, isolated);
    if (location.hash !== path) history.replaceState(null, '', path);
    el('name').textContent = p?.name ?? data?.title ?? '';
    el('meta').textContent = p
      ? [p.group, $('latin').checked ? p.latin : ''].filter(Boolean).join(' · ')
      : '';
    el('selection').hidden = !p;
    button('clear').hidden = button('isolate').hidden = !p;
    button('isolate').textContent = isolated ? 'Umgebung' : p?.detail ? 'Einzeln in HD' : 'Einzeln';
    button('regionParts').textContent =
      (isolated ? 1 : visible.size) + ' / ' + (data?.parts.length ?? 0) + ' Teile';
    scene?.display(visible, p, isolated);
    hooks.changed();
  }
  function select(item?: Piece, jump = false) {
    tooltip();
    if (isolated) fit();
    if (!item) isolated = false;
    else if (!visible.has(item.id)) {
      visible = new Set(visible).add(item.id);
      preset.selectedIndex = choices.length;
      fit();
    }
    selected = item;
    sync();
    scanView?.(item, jump);
  }
  function change(ids: number[]) {
    visible = new Set(ids);
    reset();
    select();
  }
  function partsList() {
    const root = document.createElement('div');
    root.id = 'activeParts';
    for (const [group, entries] of groups) {
      const header = document.createElement('button');
      const shown = (p: Piece) => (isolated ? selected === p : visible.has(p.id));
      const active = entries.filter(shown).length;
      const hide = active === entries.length && !isolated;
      const all = hide && active === visible.size;
      header.className = 'tissue';
      header.textContent = group;
      const small = document.createElement('small');
      small.textContent = all ? 'Alle anzeigen' : active + ' / ' + entries.length + (hide ? ' −' : ' +');
      header.title = all ? 'Alle Strukturen anzeigen' : 'Gruppe ' + (hide ? 'ausblenden' : 'einblenden');
      header.append(small);
      header.onclick = () => {
        const next = new Set(isolated ? [] : visible);
        for (const p of entries)
          if (hide) next.delete(p.id);
          else next.add(p.id);
        preset.selectedIndex = choices.length;
        change(all ? data!.parts.map((p) => p.id) : [...next]);
        const offset = $('panel').scrollTop;
        root.replaceWith(partsList());
        $('panel').scrollTop = offset;
      };
      root.append(header);
      for (const p of entries) {
        const row = document.createElement('button'),
          dot = document.createElement('i'),
          text = document.createElement('span');
        dot.style.background = p.color;
        dot.className = 'swatch';
        text.textContent = p.name;
        if (p.latin) {
          const latin = document.createElement('small');
          latin.lang = 'la';
          latin.textContent = p.latin;
          text.append(latin);
        }
        row.append(dot, text);
        row.dataset.piece = String(p.id);
        row.dataset.shown = String(shown(p));
        if (p === selected) row.setAttribute('aria-current', 'true');
        root.append(row);
      }
    }
    return root;
  }
  function show(target: StudyTarget) {
    const part = data?.parts.find((p) => p.id === target.part);
    if (!part) {
      const index = target.preset ? choices.findIndex((c) => presetId(c.name) === target.preset) : 0;
      preset.selectedIndex = Math.max(index, 0);
      change(choices[preset.selectedIndex].ids);
      return;
    }
    // A direct arm or leg search should open an appropriate anatomical
    // context, even when the structure lies outside the initial preset.
    if (data && !data.scan && preset.selectedIndex === 0) {
      const index =
        data.presets?.findIndex(
          (c) => c.ids.includes(part.id) && (!visible.has(part.id) || c.name === part.name),
        ) ?? -1;
      if (index >= 0) {
        const context = data.presets![index];
        preset.value = context.name;
        visible = new Set(context.ids);
        fit();
      }
    }
    if (isolated) fit();
    isolated = target.solo;
    select(part, true);
  }
  async function start() {
    const response = await fetch('studies/' + key + '/index.json', { signal });
    if (!response.ok) throw Error(key);
    const study: Study = await response.json();
    if (signal.aborted) return;
    data = study;
    region.textContent = study.title;
    for (const p of data.parts) {
      if (!groups.has(p.group)) groups.set(p.group, []);
      groups.get(p.group)!.push(p);
    }
    choices = studyPresets(key, data);
    for (const p of choices) preset.add(new Option(p.name, p.name));
    const custom = new Option('Eigene Auswahl');
    custom.disabled = true;
    preset.add(custom);
    visible = new Set(choices[0].ids);
    preset.onchange = () => change(choices[preset.selectedIndex].ids);
    scene = createScene(key, data, view, pose, signal, hooks.schedule, (p) => select(p, true));
    if (data.scan) {
      app.classList.add('withScan');
      const toggle = button('scanToggle');
      toggle.hidden = false;
      toggle.textContent = data.scan.modality;
      toggle.onclick = () => {
        const active = app.classList.toggle('withScan');
        toggle.setAttribute('aria-pressed', String(active));
        el('scan').hidden = !active;
        hooks.schedule();
      };
      scanView = slices(
        key,
        signal,
        data.scan,
        data.parts,
        (p) => select(p),
        (canvas, i, pixel) => scene?.setSlice(canvas, i, pixel),
      );
    }
    button('clear').onclick = () => select();
    button('isolate').onclick = () => {
      isolated = !isolated;
      fit();
      sync();
    };
    show(target);
    await scene.load();
  }
  start().catch((error) => {
    if (signal.aborted) return;
    console.error(error);
    status('Diese Ansicht konnte nicht geladen werden. Bitte erneut öffnen.');
  });
  return {
    key,
    show,
    reset,
    partsList,
    get title() {
      return region.textContent!;
    },
    get ready() {
      return !!data;
    },
    get single() {
      return isolated || visible.size < 2;
    },
    get selected() {
      return selected;
    },
    get about() {
      if (!data) return '';
      return (
        '<h3>' +
        data.title +
        '</h3><p>' +
        data.description +
        '</p><p>' +
        data.credit +
        '</p><p class="small">Bearbeitete, eigenständige Referenz. Nur zu Lernzwecken.</p><p><a target="_blank" rel="noopener" href="' +
        data.url +
        '">' +
        data.source +
        ' ↗</a> · <a href="./studies/' +
        key +
        '/LICENSE.txt" target="_blank" rel="noopener">' +
        data.license +
        ' ↗</a></p>'
      );
    },
    clear: () => select(),
    pick(x: number, y: number) {
      const p = scene?.hit(x, y);
      select(p === selected ? undefined : p, true);
    },
    hover(x: number, y: number) {
      const rect = $('view').getBoundingClientRect();
      return scene?.hit((x - rect.left) / rect.width, (y - rect.top) / rect.height);
    },
    draw(moving: boolean, panel: boolean) {
      const apart = pose.progress > 0;
      button('plane').disabled = button('clip').disabled = apart || isolated;
      button('align').hidden = !apart;
      if (selected)
        el('meta').textContent = [selected.group, $('latin').checked ? selected.latin : '']
          .filter(Boolean)
          .join(' · ');
      scene?.draw($('view').clientWidth, $('view').clientHeight, moving, panel);
    },
    dispose() {
      controller.abort();
      workspace.replaceChildren();
      app.classList.remove('inStudy', 'withScan');
      view.renderer?.clear();
    },
  };
}
