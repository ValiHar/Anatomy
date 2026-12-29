import { organs, linkedOrgans, organOf } from '../model/organs.ts';
import { lookup as catalog, interiors } from '../model/components.ts';
import { views, nameOf, type Layer, type Route, type View, type Group } from '../model/catalog.ts';
import { findParts } from '../model/search.ts';
import { syncTeaching } from './teaching.ts';
import { bindCamera } from './camera.ts';
import { mountStudy } from '../studies/app.ts';
import { parseStudy, type StudyTarget } from '../studies/catalog.ts';
import { el, tooltip } from '../studies/ui.ts';
import { introduction, relatedReference, referenceResults } from './references.ts';
import { initDocument } from './document.ts';
import { frameModel, type Frame } from './frame.ts';
import { labels, labelControls, hint } from './labels.ts';
import { Navigation, fragment, parse, parent, tab, title, isGroup, type Panel } from './navigation.ts';
import { makeView } from './renderer.ts';
import { about, details, menu, searchResults, organGallery } from './panels.ts';
import { $, clamp, setButton } from './ui.ts';

initDocument();
async function begin() {
  const view = $('view'),
    slider = $('slider'),
    panel = $('panel'),
    app = $('app');
  const shared = await makeView(view);
  const { parts, camera, pick, render, activate, thumbnail } = shared;
  const nav = new Navigation(),
    pose = nav.pose;
  let region: ReturnType<typeof mountStudy> | undefined;
  let bodyPose = { ...pose },
    previousPart = '';
  function isBreathing() {
    return !region && nav.breathing;
  }
  function single() {
    return region ? region.single : nav.single;
  }
  let mode: Panel = '',
    selected = '',
    hot = '';
  let lastFocus: HTMLElement | null = null;
  let query = '',
    expanded: string[] = [],
    scroll = 0,
    listContext = '',
    fromList = false;
  let animation: { start: number; from: number; to: number; ms: number } | null = null;
  let raf = 0,
    moving = false,
    dirty = false,
    repaint = false,
    timer: number | undefined;
  let hoverPoint: [number, number] | null = null;
  let nearby: Frame['nearby'];
  function setHot(id: string) {
    if (!id) $('hint').hidden = true;
    if (hot === id) return;
    hot = id;
    view.classList.toggle('hit', !!hot);
    repaint = true;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  const { arrange, highlight } = labels(selectPart, setHot);
  const labelMenu = labelControls(pose, update);
  function pointed(x: number, y: number) {
    const levels = nav.spine && pose.levels;
    const id = pick(x, y, precise() || levels, levels);
    // Exact group markers and their individual components refer to the same surface.
    const parent = catalog[id]?.parentId;
    if (parent && pose.labels && !mode) {
      const dot = document.querySelector<SVGCircleElement>('#leaders circle[data-id="' + parent + '"]');
      if (
        dot &&
        dot.style.display === 'block' &&
        Math.hypot(
          dot.cx.baseVal.value - x * view.clientWidth,
          dot.cy.baseVal.value - y * view.clientHeight,
        ) < 4
      )
        return parent;
    }
    return id;
  }
  const precise = () => pose.labels && pose.labelMode !== 'compact' && !mode && !nav.single;
  function selectPart(id: string) {
    const parentId = catalog[id].parentId;
    if (nav.spine && catalog[id].group === 'rumpf') {
      go('rumpf', parentId);
      detail(id);
      return;
    }
    if (parentId && nav.alone !== parentId && nav.alone !== id && !nav.visible.some((p) => p.id === id)) {
      go(nav.route, parentId);
      nav.removed.delete(id);
      controls.fit();
    }
    detail(id);
  }
  const controls = bindCamera(pose, {
    schedule,
    pick(x, y) {
      if (region) {
        if (mode) return close();
        region.pick(x, y);
        return;
      }
      if (mode && mode !== 'detail') return close();
      const id = pointed(x, y) || nearby?.(x, y, matchMedia('(pointer:coarse)').matches ? 7 : 3);
      if (!id || selected === id) close();
      else selectPart(id);
    },
    hover(point) {
      hoverPoint = !mode && !single() && !animation ? point : null;
      if (region && !hoverPoint) tooltip();
      if (!hoverPoint) setHot('');
      else if (!raf) raf = requestAnimationFrame(frame);
    },
  });
  function schedule(fast = false) {
    nearby = undefined;
    dirty = true;
    if (fast) {
      hoverPoint = null;
      setHot('');
      moving = true;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        moving = false;
        schedule();
      }, 180);
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }
  $('textures').onchange = () => schedule();
  function paint(viewport?: Frame) {
    shared.texturesOn.value = $('textures').checked;
    highlight(hot);
    render(
      app.clientWidth,
      app.clientHeight,
      moving || controls.dragging(),
      nav.single ? '' : selected,
      hot,
      () => {
        if (viewport && !nav.alone)
          shared.refinement.update(
            pose.zoom,
            moving || controls.dragging(),
            selected,
            schedule,
            viewport.coords,
          );
      },
    );
    repaint = false;
  }
  function frame(now: number) {
    raf = 0;
    if (animation) {
      const { start, ms, from, to } = animation;
      const elapsed = Math.max(0, now - start) / ms;
      if (isBreathing()) pose.progress = (from + elapsed) % 1;
      else {
        const t = clamp(elapsed, 0, 1);
        pose.progress = from + (to - from) * t * t * (3 - 2 * t);
        if (t === 1) stop();
      }
      schedule(true);
    }
    if (hoverPoint) {
      const [x, y] = hoverPoint;
      hoverPoint = null;
      if (region) {
        const item = region.hover(x, y);
        tooltip({ clientX: x, clientY: y }, item);
        view.classList.toggle('hit', !!item);
      } else {
        const id = pointed(x / view.clientWidth, y / view.clientHeight);
        setHot(id);
        if (id && pose.labels) hint(catalog[id], x, y);
      }
    }
    if (!app.clientWidth || !app.clientHeight) return;
    // Hover never changes the projection. Reuse all label positions.
    if (!dirty) {
      if (repaint && !region) paint();
      return;
    }
    dirty = false;
    const pct = Math.round(pose.progress * 100);
    slider.value = String(pct);
    $('pct').value = pct + ' %';
    slider.setAttribute('aria-valuetext', $('pct').value);
    slider.style.setProperty('--pct', pct + '%');
    controls.update();
    $('loading').hidden = true;
    if (region) {
      region.draw(moving, !!mode);
      repaint = false;
      return;
    }
    $('previews').classList.toggle(
      'obscured',
      pose.progress > 0.08 || pose.zoom > 1.3 || Math.abs(pose.panX) > 60,
    );
    const viewport = frameModel(nav, parts, camera, mode, selected, moving);
    nearby = viewport.nearby;
    const breathing = nav.breathing;
    if (breathing) {
      $('travel').textContent =
        pct === 0 || pct === 100
          ? 'Ausgeatmet'
          : pct === 50
            ? 'Eingeatmet'
            : pct < 50
              ? 'Einatmen · Zwerchfell sinkt'
              : 'Ausatmen · Zwerchfell steigt';
    }
    arrange(viewport, nav, !mode && !nav.single && (!animation || breathing));
    paint(viewport);
  }
  function stop() {
    animation = null;
    setButton('play', 'play', 'Animation abspielen');
    schedule();
  }
  let direction = 1;
  function animate() {
    if (animation) return stop();
    if (mode) close();
    setHot('');
    const from = pose.progress;
    if (from >= 1) direction = -1;
    else if (from <= 0) direction = 1;
    const to = direction > 0 ? 1 : 0;
    const ms = isBreathing() ? 5200 : Math.max(500, Math.abs(to - from) * 5400);
    animation = { start: performance.now(), from, to, ms };
    setButton('play', 'pause', 'Animation anhalten');
    schedule();
  }
  function seek(t: number) {
    direction = t > pose.progress ? 1 : -1;
    pose.progress = t;
    stop();
    schedule(true);
  }
  function setLayer(layer: Layer) {
    if (pose.layer === layer) return;
    stop();
    pose.progress = 0;
    pose.layer = layer;
    controls.fit();
    update();
  }
  function update() {
    const { route, alone } = nav,
      current = tab(route),
      breathing = nav.breathing;
    app.dataset.section = region ? 'region' : current;
    if (region) {
      for (const key of Object.keys(views) as View[]) {
        $(key).removeAttribute('aria-current');
        $(key).setAttribute('aria-pressed', 'false');
      }
      for (const b of [
        'focusBar',
        'previews',
        'restore',
        'return',
        'cutaway',
        'network',
        'studyNote',
        'organSolo',
        'travel',
      ] as const)
        $(b).hidden = true;
      $('start').hidden = $('end').hidden = false;
      $('dock').hidden = region.single;
      $('dock').setAttribute('aria-label', 'Explosionsansicht');
      $('quantity').textContent = 'Explosionsgrad';
      $('tag').hidden = region.single;
      labelMenu.sync();
      if (mode || region.single) labelMenu.close();
      $('tools').hidden = $('cameraWrap').hidden = !!mode;
      syncPanel();
      return;
    }
    const related = alone ? relatedReference(alone, '', true, catalog[alone]?.parentId) : '';
    el('linkedView').innerHTML = related;
    el('linkedView').hidden = !related;
    for (const key of Object.keys(views) as View[]) {
      $(key).setAttribute('aria-pressed', String(key === current));
      if (key === current) $(key).setAttribute('aria-current', 'page');
      else $(key).removeAttribute('aria-current');
    }
    document.title = (alone ? nameOf(catalog[alone]) : title(route)) + ' · Anatomie 3D';
    const item = catalog[alone];
    const linked = linkedOrgans[item?.parentId ?? alone];
    $('chooseOrgan').hidden = !nav.organView;
    $('openOrgan').hidden = !linked;
    if (linked)
      $('organSoloTitle').textContent =
        linked.length === 1 ? nameOf(catalog[linked[0]]) + ' erkunden' : 'Organaufbau';
    $('organSolo').hidden = !nav.single || !linked || !!mode;
    syncTeaching(nav, mode);
    $('previews').hidden = route !== 'uebersicht' || !!alone || !!mode;
    $('focusBar').hidden = (!isGroup(route) && !alone) || !!mode;
    $('familyName').textContent = alone ? nameOf(catalog[alone]) : title(route);
    const back = nav.backTo ? nameOf(catalog[nav.backTo]) : title(route);
    $('backLabel').textContent = alone ? back : title(parent(route));
    $('returnLabel').textContent = 'Zurück zu ' + back;
    $('return').hidden = !nav.single;
    $('dock').hidden = nav.single;
    $('detailTools').hidden = !nav.assembly;
    $('resolution').hidden = !alone || !$('resolution').textContent;
    const n = nav.assembly?.length ?? 0;
    $('pieceCount').textContent =
      (nav.organView && nav.visible.length !== n ? nav.visible.length + ' / ' : '') + n + ' Teile';
    $('inside').hidden = !interiors[alone];
    $('inside').setAttribute('aria-pressed', String(nav.interior));
    $('inside').textContent = nav.interior ? 'Alle Teile' : 'Innenansicht';
    $('colors').setAttribute('aria-pressed', String(pose.colors));
    $('dock').setAttribute('aria-label', breathing ? 'Atmung' : 'Explosionsansicht');
    $('quantity').textContent = breathing ? 'Zyklusfortschritt' : 'Explosionsgrad';
    $('travel').hidden = !breathing;
    $('start').hidden = $('end').hidden = breathing;
    $('cutaway').hidden = route !== 'uebersicht' || !!alone;
    $('cutaway').setAttribute('aria-pressed', String(pose.cutaway));
    $('cutaway').title = pose.cutaway ? 'Ganzen Körper zeigen' : 'Schnittansicht öffnen';
    $('tag').hidden = nav.single;
    labelMenu.sync();
    if (!pose.labels || mode || nav.single) {
      setHot('');
      labelMenu.close();
    }
    $('restore').hidden = !nav.removed.size || !!mode || nav.single || nav.interior;
    $('restore').textContent = nav.removed.size + ' einblenden';
    $('tools').hidden = $('cameraWrap').hidden = !!mode;
    syncPanel();
  }
  function syncPanel() {
    panel.hidden = !mode;
    panel.classList.toggle('detail', mode === 'detail');
    app.classList.toggle('withPanel', !!mode);
    $('list').setAttribute('aria-expanded', String(mode === 'list'));
    $('about').setAttribute('aria-expanded', String(mode === 'about'));
    schedule();
  }
  function close() {
    mode = '';
    selected = '';
    hoverPoint = null;
    setHot('');
    update();
    if (lastFocus?.isConnected && !lastFocus.hidden) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }
  function open(type: Panel, heading: string, html: string) {
    stop();
    controls.hide();
    if (!mode && document.activeElement instanceof HTMLElement) lastFocus = document.activeElement;
    mode = type;
    hoverPoint = null;
    setHot('');
    $('heading').textContent = heading;
    $('body').innerHTML = html;
    $('backList').hidden = mode !== 'detail' || !fromList;
    panel.scrollTop = 0;
    update();
    $('heading').focus({ preventScroll: true });
  }
  function syncLink(replace = false) {
    const hash = fragment(nav.route, nav.alone, nav.organView ? nav.pose.organView : undefined);
    if (location.hash === hash) return;
    if (location.protocol === 'file:') location.hash = hash;
    else if (/^https?:$/.test(location.protocol)) {
      const path = location.pathname + location.search + hash;
      if (replace) history.replaceState(null, '', path);
      else history.pushState(null, '', path);
    }
  }
  function go(route: Route, alone = '', reset = false, external = false, layer?: number) {
    stop();
    controls.hide();
    controls.cancel();
    leaveRegion();
    nav.visit(route, alone, reset);
    if (external && nav.organView) nav.showOrganView(layer ?? 0);
    activate(alone, (state) => {
      const badge = $('resolution');
      badge.textContent = state === 'ready' ? 'HD' : state === 'loading' ? 'HD …' : '';
      badge.title = state === 'ready' ? 'Hohe Auflösung' : 'Detailmodell wird geladen';
      badge.hidden = state === 'base';
      schedule();
    });
    direction = pose.progress >= 1 ? -1 : 1;
    fromList = false;
    if (!external) syncLink();
    close();
  }
  function leaveRegion() {
    if (!region) return;
    region.dispose();
    view.classList.remove('hit');
    region = undefined;
    Object.assign(pose, bodyPose, { labels: pose.labels, labelMode: pose.labelMode });
  }
  function returnToBody() {
    stop();
    controls.hide();
    controls.cancel();
    leaveRegion();
    syncLink();
    close();
    if (previousPart) detail(previousPart);
  }
  function enter(target: StudyTarget) {
    stop();
    controls.hide();
    controls.cancel();
    if (region?.key === target.key && region.ready) {
      close();
      region.show(target);
      return;
    }
    if (!region) {
      bodyPose = { ...pose };
      previousPart = selected;
    }
    region?.dispose();
    hoverPoint = null;
    setHot('');
    $('leaders').style.display = 'none';
    shared.refinement.clear();
    shared.renderer?.clear();
    region = mountStudy(target, shared, pose, {
      schedule,
      changed: update,
      stop,
      back: returnToBody,
      list: () => showMenu(),
    });
    direction = 1;
    close();
  }
  function detail(id: string, fromSearch = false) {
    const p = catalog[id];
    if (!p) return;
    fromList = fromSearch;
    selected = id;
    const canHide = !nav.single && nav.visible.length > 1;
    open(
      'detail',
      nameOf(p),
      details(p, nav.single, canHide, nav.backTo ? nameOf(catalog[nav.backTo]) : title(nav.route)),
    );
    $('solo').onclick = () => go(nav.route, nav.single ? nav.backTo : id);
    if (interiors[id])
      $('openInside').onclick = () => {
        go(nav.route, id);
        nav.showInterior(true);
        update();
      };
    $('body').onclick = (e) => {
      const link =
        e.target instanceof Element
          ? e.target.closest<HTMLButtonElement>('[data-visit]')?.dataset.visit
          : undefined;
      if (link) {
        const target = parse(link);
        go(target.route, target.alone);
        return;
      }
      const part =
        e.target instanceof Element ? e.target.closest<HTMLButtonElement>('[data-part]')?.dataset.part : null;
      if (!part || mode !== 'detail') return;
      go(nav.route, id);
      nav.reveal(part);
      controls.fit();
      detail(part);
    };
    $('all').onclick = () => showMenu();
    $('region').onclick = () => go(p.group);
    if (canHide)
      $('hidePart').onclick = () => {
        nav.removed.add(p.id);
        close();
      };
    if (p.group === 'atemwege')
      $('motion').onclick = () => {
        go('atmung');
        nav.removed.clear();
        controls.fit();
        animate();
      };
  }
  function showMenu(restore = false, focus = false, tab = 'active', priority: string[] = []) {
    selected = '';
    if (!restore) listContext = region ? '' : nav.alone;
    open('list', 'Strukturen', menu(listContext, region?.title));
    const input = $('partSearch'),
      results = $('results');
    const sections = Array.from(panel.querySelectorAll('details'));
    const tabs = el('catalogTabs'),
      content = el('catalogContent');
    function choose(name: string) {
      tab = name === 'active' && !region ? 'body' : name;
      for (const b of tabs.querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b.dataset.catalog === tab));
      $('groups').hidden = tab !== 'body';
      content.hidden = tab === 'body';
      if (tab === 'active' && region) content.replaceChildren(region.partsList());
      else if (tab === 'scans')
        content.innerHTML =
          '<p class="small">Wähle eine Region. Das Schnittbild erscheint neben dem zugehörigen 3D-Modell.</p>' +
          introduction(true);
      else if (tab === 'organs') {
        content.innerHTML = organGallery(priority);
        for (const c of content.querySelectorAll<HTMLCanvasElement>('canvas[data-preview]')) {
          const id = c.dataset.preview!;
          thumbnail(id, c, organs[id].views[0].yaw);
        }
      }
      panel.scrollTop = 0;
    }
    choose(tab);
    tabs.onclick = (e) => {
      const target = e.target instanceof HTMLElement ? e.target.dataset.catalog : undefined;
      if (target) choose(target);
    };
    function filter() {
      const term = input.value.trim();
      tabs.hidden = !!term;
      $('groups').hidden = !!term || tab !== 'body';
      content.hidden = !!term || tab === 'body';
      results.hidden = !term;
      const found = findParts(term);
      const refs = referenceResults(
        term,
        found.matches.map((p) => p.id),
      );
      results.innerHTML = term ? refs.featured + searchResults(found, refs.related, !!refs.featured) : '';
      panel.scrollTop = 0;
    }
    input.oninput = filter;
    input.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        const first = results.querySelector<HTMLElement>('button,a');
        if (e.key === 'Enter') first?.click();
        else first?.focus();
      }
    };
    results.onkeydown = (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const list = Array.from(results.querySelectorAll<HTMLElement>('button,a'));
      const i = list.findIndex((b) => b === document.activeElement);
      if (i === 0 && e.key === 'ArrowUp') input.focus();
      else list[i + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
    };
    $('body').onclick = (e) => {
      const b = e.target instanceof Element ? e.target.closest('button') : null;
      if (!b || mode !== 'list') return;
      if (b.dataset.piece && region) {
        const { key } = region;
        close();
        region.show({ key, part: Number(b.dataset.piece), solo: false });
        return;
      }
      if (b.hasAttribute('data-gallery')) return gallery();
      if (b.dataset.study) return go('organe', b.dataset.study);
      if (b.dataset.topic) {
        const target = parse(b.dataset.route ?? '');
        go(target.route, target.alone);
        return;
      }
      if (b.dataset.zoom) return go(catalog[b.dataset.zoom].group, b.dataset.zoom);
      if (b.dataset.show) return go(b.dataset.show as Group);
      const id = b.dataset.part;
      if (!id) return;
      if (organs[id]) return go('organe', id);
      query = input.value;
      scroll = panel.scrollTop;
      expanded = sections.filter((s) => s.open).map((s) => s.id);
      if (region || !nav.visible.some((p) => p.id === id)) {
        const part = catalog[id];
        go(organOf(part) ? 'organe' : part.group, part.parentId ?? '');
        if (nav.network && !nav.visible.some((p) => p.id === id)) setLayer('all');
        nav.reveal(id, !!query);
        if (nav.organView) syncLink(true);
      }
      controls.fit();
      detail(id, true);
    };
    if (restore) {
      input.value = query;
      sections.forEach((s) => (s.open = expanded.includes(s.id)));
      filter();
      panel.scrollTop = scroll;
    }
    if (focus || matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true });
  }

  function gallery(priority: string[] = []) {
    showMenu(false, false, 'organs', priority);
  }
  $('organViews').onclick = (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null;
    if (!b) return;
    if (b.hasAttribute('data-gallery')) return gallery();
    if (b.dataset.study) return go('organe', b.dataset.study);
    stop();
    controls.cancel();
    setHot('');
    nav.showOrganView(Number(b.dataset.sectionIndex));
    syncLink();
    update();
  };
  $('openOrgan').onclick = $('organSolo').onclick = () => {
    const targets = linkedOrgans[catalog[nav.alone]?.parentId ?? nav.alone];
    if (targets?.length === 1) go('organe', targets[0]);
    else if (targets) gallery(targets);
  };
  for (const [id, yaw] of [
    ['schaedel', -0.58],
    ['grosshirn', 1.04],
    ['herz', 0.32],
  ] as const) {
    const b = document.createElement('button'),
      thumb = document.createElement('canvas');
    const p = catalog[id];
    const count = id === 'schaedel' ? '21 Knochen ohne Unterkiefer' : p.sources.length + ' Teile';
    b.innerHTML = '<span>' + p.title + '</span><small>' + count + '</small>';
    b.setAttribute('aria-label', p.title + ' im Detail, ' + count);
    b.onclick = () => go(p.group, id);
    thumb.height = thumb.width = 164;
    thumb.setAttribute('aria-hidden', 'true');
    b.prepend(thumb);
    $('previews').append(b);
    thumbnail(id, thumb, yaw);
  }
  const browse = document.createElement('button');
  browse.id = 'previewOrgans';
  browse.textContent = 'Organaufbau ›';
  browse.onclick = $('chooseOrgan').onclick = () => gallery();
  $('previews').append(browse);
  const imaging = document.createElement('button');
  imaging.id = 'previewScans';
  imaging.textContent = 'MRT & CT ›';
  imaging.onclick = () => showMenu(false, false, 'scans');
  $('previews').append(imaging);
  for (const key of Object.keys(views) as View[]) $(key).onclick = () => go(key);
  $('layerAll').onclick = () => setLayer('all');
  $('layerA').onclick = () => setLayer(nav.route === 'nerven' ? 'central' : 'arteries');
  $('layerB').onclick = () => setLayer(nav.route === 'nerven' ? 'peripheral' : 'veins');
  $('reference').onclick = () => {
    stop();
    pose.progress = 0;
    pose.reference = !pose.reference;
    if (!pose.reference) pose.levels = false;
    update();
  };
  $('levels').onclick = () => {
    stop();
    pose.progress = 0;
    pose.levels = !pose.levels;
    if (pose.levels) {
      pose.reference = true;
      pose.labels = true;
    }
    update();
  };
  $('deep').onclick = () => {
    stop();
    pose.progress = 0;
    pose.deep = !pose.deep;
    update();
  };
  $('family').onclick = () => (nav.alone ? go(nav.route, nav.backTo) : go(parent(nav.route)));
  $('return').onclick = () => go(nav.route, nav.backTo);
  $('pieces').onclick = () => showMenu();
  $('colors').onclick = () => {
    pose.colors = !pose.colors;
    update();
  };
  $('inside').onclick = () => {
    stop();
    nav.showInterior(!nav.interior);
    update();
  };
  $('home').onclick = () => go('uebersicht', '', true);
  $('reset').onclick = () => (region ? region.reset() : go('uebersicht', '', true));
  $('restore').onclick = () => {
    nav.removed.clear();
    update();
  };
  $('close').onclick = close;
  $('list').onclick = () => (mode === 'list' ? close() : showMenu());
  $('backList').onclick = () => showMenu(true);
  $('about').onclick = () => {
    if (mode === 'about') return close();
    selected = '';
    open('about', 'Über das Modell', (region?.about ?? '') + about);
  };
  $('cutaway').onclick = () => {
    pose.cutaway = !pose.cutaway;
    update();
  };
  $('play').onclick = animate;
  $('start').onclick = () => seek(0);
  $('end').onclick = () => seek(1);
  slider.oninput = () => seek(slider.valueAsNumber / 100);
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.target instanceof HTMLSelectElement)
      return;
    const input = e.target instanceof HTMLInputElement ? e.target : null;
    if (input?.type === 'search' && (e.key !== 'Escape' || input.value)) return;
    if (input?.type === 'range' && e.key.startsWith('Arrow')) return;
    if (!mode && labelMenu.keydown(e.key, single())) {
      /* label controls handled it */
    } else if (e.key === '/') showMenu(false, true);
    else if (!mode && controls.keydown(e.key)) {
      /* camera handled it */
    } else if (e.key === 'Escape') {
      if (mode) close();
      else if (region?.selected) region.clear();
      else if (region) returnToBody();
      else if (nav.alone) go(nav.route, nav.backTo);
      else if (animation) stop();
      else if (nav.route !== 'uebersicht') go(parent(nav.route));
    } else if (e.key.toLowerCase() === 'r') $('reset').click();
    else if (e.key === ' ' && !mode && !single() && !(e.target instanceof HTMLButtonElement) && !input)
      animate();
    else return;
    e.preventDefault();
  });
  function openHash(event?: Event) {
    const target = parseStudy(location.hash);
    if (target && location.protocol !== 'file:') return enter(target);
    if (
      region &&
      location.hash === fragment(nav.route, nav.alone, nav.organView ? bodyPose.organView : undefined)
    )
      return returnToBody();
    const { route, alone, layer } = parse(location.hash);
    // A file: navigation already changed the UI synchronously. Do not close
    // a result panel again when the browser later dispatches hashchange.
    if (event && !region && route === nav.route && alone === nav.alone && (layer ?? 0) === pose.organView)
      return;
    go(route, alone, false, true, layer);
  }
  document.addEventListener('click', (event) => {
    const a =
      event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-reference]') : null;
    if (
      !a ||
      location.protocol === 'file:' ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const target = parseStudy(a.hash);
    if (!target) return;
    event.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    enter(target);
  });
  window.addEventListener('hashchange', openHash);
  new ResizeObserver(() => schedule()).observe(app);
  new ResizeObserver(() => schedule()).observe(panel);
  new ResizeObserver(() => schedule()).observe($('focusBar'));
  document.fonts.ready.then(() => schedule());
  openHash();
}
begin().catch((e) => {
  console.error(e);
  $('loading').textContent =
    'Das Modell konnte nicht geladen werden. Bitte öffne es in einem aktuellen Browser.';
});
