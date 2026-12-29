import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { keys } from '../src/studies/catalog.ts';

const root = process.env.ATLAS_URL || 'http://127.0.0.1:4182/';
const report = process.env.ATLAS_REPORT || '.cache/studies-browser';
mkdirSync(report, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
async function open(phone = false) {
  const page = await browser.newPage(
    phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1366, height: 840 } },
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  return page;
}
async function painted(p) {
  await p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function shot(p, name) {
  await painted(p);
  await p.mouse.move(0, 0);
  await p.screenshot({ path: report + '/' + name + '.jpg', quality: 92 });
}

const manifest = (key) => JSON.parse(readFileSync('dist/studies/' + key + '/index.json', 'utf8'));
const hash = (p) => new URL(p.url()).hash;
const route = (key, id = 0) => '#atlas/' + key + (id ? '/' + id : '');
const resources = (p) =>
  p.evaluate(() =>
    performance.getEntriesByType('resource').map((f) => [new URL(f.name).pathname, f.encodedBodySize]),
  );
const restartLog = (p) => p.evaluate(() => performance.clearResourceTimings());
async function rememberView(p) {
  await p.evaluate(() => {
    window.originalView = document.getElementById('view');
  });
}
async function sameView(p) {
  assert(
    await p.evaluate(() => window.originalView === document.getElementById('view')),
    'Document or WebGL canvas replaced on navigation',
  );
  assert.equal(await p.locator('#view').count(), 1);
  assert.equal(await p.locator('#slider').count(), 1);
}
async function loaded(p, key, legacy = false) {
  const study = manifest(key);
  await p.locator('#app.inStudy #regionBar').waitFor();
  await p.locator('#status').waitFor({ state: 'hidden' });
  assert.equal(await p.textContent('#regionName'), study.title);
  if (study.scan) await p.locator('#slice').waitFor();
  assert.equal(await p.locator('input[type="range"]:visible').count(), study.scan ? 2 : 1, key);
  await p.waitForLoadState('networkidle');
  await painted(p);
  if (legacy) await rememberView(p);
  await sameView(p);
  assert(await p.isHidden('#leaders'), 'no body markers over regional anatomy');
  const files = await resources(p);
  const images = files.filter(([path]) => path.includes('/slices/'));
  assert.equal(images.length, study.scan ? 3 : 0, key + ' only active image and neighbours');
  if (study.scan) {
    const active = Number(await p.inputValue('#scanSlider')) - 1;
    for (const n of [active - 1, active, active + 1])
      assert(
        images.some(([path]) => path.endsWith('/slices/' + n + '.png')),
        key + ' adjacent scan slice ' + n,
      );
  }
  assert.equal(files.filter(([path]) => path.endsWith('/model.bin')).length, 1, key);
  assert(!files.some(([path]) => path.includes('/detail/')), key);
  if (!legacy) assert(!files.some(([path]) => path.endsWith('/base.bin')), key);
  assert(
    files
      .filter(([path]) => path.includes('/studies/'))
      .every(([path]) => path.includes('/studies/' + key + '/')),
    key,
  );
  assert(
    await p.evaluate(
      () => innerWidth >= document.body.scrollWidth && innerHeight >= document.body.scrollHeight,
    ),
    key,
  );
  console.log(
    key,
    files.reduce((n, [, size]) => n + size, 0),
    'bytes,',
    images.length,
    'initial slices',
  );
  return study;
}
async function openList(p, button = '#list') {
  await p.click(button);
  await p.locator('#partSearch').waitFor();
  assert.equal(await p.locator('input[type=search]').count(), 1);
}
async function visit(p, key) {
  const scan = manifest(key).scan;
  await openList(p);
  await p.click('[data-catalog="' + (scan ? 'scans' : 'body') + '"]');
  await restartLog(p);
  await p.click('#panel a[href="' + route(key) + '"]:visible');
  const study = await loaded(p, key);
  assert.equal(hash(p), route(key));
  return study;
}
async function range(p, selector, n) {
  await p.locator(selector).evaluate((input, n) => {
    input.value = String(n);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, n);
  await painted(p);
  assert.equal(await p.inputValue(selector), String(n));
}
async function seek(p, n) {
  await range(p, '#scanSlider', n);
  await p.locator('#slice').waitFor();
}
async function selected(p, key, study, id) {
  const part = study.parts.find((t) => t.id === id);
  assert(part, key + ' selected id ' + id);
  await p.waitForURL((url) => url.hash === route(key, id));
  assert.equal(await p.textContent('#name'), part.name);
  if (study.scan) {
    await p.locator('#slice').waitFor();
    assert.equal(await p.inputValue('#scanSlider'), String(part.slice + 1));
  }
  await p.locator('#pin').waitFor();
  assert.equal(await p.textContent('#pin'), part.name);
  return part;
}
async function fromParts(p, key, study, id) {
  await openList(p, '#regionParts');
  assert.equal(await p.locator('#activeParts [data-piece]').count(), study.parts.length);
  await p.click('#activeParts [data-piece="' + id + '"]');
  return selected(p, key, study, id);
}
async function scanTest(p, key, study, id) {
  const part = await fromParts(p, key, study, id);
  // Locate the interior of the highlighted mask, clear the selection, and
  // select the same structure on a greyscale image through a real pointer.
  const pixel = await p.locator('#slice').evaluate((c) => {
    const { width: w, height: h } = c;
    const rgba = c.getContext('2d').getImageData(0, 0, w, h).data;
    const inside = (i) => rgba[4 * i + 1] > rgba[4 * i] + 40;
    const r = c.getBoundingClientRect();
    for (let i = 0; i < w * h; i++)
      if ([i, i + 2, i - 2, i + 2 * w, i - 2 * w].every(inside))
        return [r.left + (((i % w) + 0.5) * r.width) / w, r.top + ((Math.floor(i / w) + 0.5) * r.height) / h];
  });
  assert(pixel, key + ' highlighted mask');
  await p.click('#clear');
  await p.click('#mask');
  assert(
    await p.locator('#slice').evaluate((c) => {
      const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < data.length; i += 4)
        if (data[i] !== data[i + 1] || data[i] !== data[i + 2]) return false;
      return true;
    }),
  );
  await p.mouse.click(...pixel);
  await selected(p, key, study, id);
  await p.click('#mask');
  await p.click('#clip');
  await shot(p, key + '-selection');
  await p.click('#clip');
  await p.click('#isolate');
  await painted(p);
  assert(await p.isDisabled('#plane'));
  assert(await p.isHidden('#dock'));
  await p.click('#isolate');
  await seek(p, study.scan.count);
  if (await p.isHidden('#locate')) await seek(p, 1);
  await p.click('#locate');
  await p.locator('#slice').waitFor();
  assert.equal(await p.inputValue('#scanSlider'), String(part.slice + 1));
  await p.locator('#slice').press('ArrowRight');
  assert.equal(await p.inputValue('#scanSlider'), String(part.slice + 2));
  await p.click('#magnify');
  assert.equal(await p.textContent('#magnify'), '2×');
  await p.click('#magnify');
  await p.click('#magnify');
  await p.click('#clear');
  await p.click('#plane');
  assert.equal(await p.getAttribute('#plane', 'aria-pressed'), 'false');
  await p.click('#plane');
  await p.click('#scanToggle');
  assert(await p.isHidden('#scan'));
  await p.click('#scanToggle');
  await p.locator('#slice').waitFor();
  assert.equal(await p.inputValue('#slider'), '0');
}
async function anchor(p) {
  const point = await p.locator('#leader circle').evaluate((c) => [c.cx.baseVal.value, c.cy.baseVal.value]);
  assert(point.every(Number.isFinite));
  return point;
}
function moved(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1;
}
async function exploded(p, key, study) {
  const label = p.locator('#studyLabels button[data-piece]').first();
  await label.waitFor();
  const id = Number(await label.getAttribute('data-piece'));
  await label.click();
  await selected(p, key, study, id);
  const start = await anchor(p);
  await range(p, '#slider', 78);
  assert.equal(await p.textContent('#pct'), '78 %');
  assert(moved(start, await anchor(p)), key + ' pin follows the displaced structure');
  if (study.scan) {
    assert.equal(
      await p.inputValue('#scanSlider'),
      String(study.parts.find((part) => part.id === id).slice + 1),
    );
    assert(await p.isDisabled('#plane'));
    assert(await p.isDisabled('#clip'));
    assert(await p.isVisible('#align'));
  }
  // Reassembling must return the pin to the same point on the same mesh.
  await range(p, '#slider', 0);
  assert(!moved(start, await anchor(p)), key + ' returns to its initial assembly');
  if (study.scan) assert(await p.isEnabled('#plane'));
  await range(p, '#slider', 78);
  const before = await anchor(p);
  await p.click('#camera');
  await p.click('#cameraList button:has-text("Rückansicht")');
  await painted(p);
  assert.equal(await p.textContent('#cameraName'), 'Rückansicht');
  assert(moved(before, await anchor(p)), key + ' pin follows the changed viewpoint');
  assert.equal(await p.inputValue('#slider'), '78');
  await p.click('#fit');
  await p.click('#clear');
  await label.waitFor();
  await shot(p, key + '-exploded');
  // Each leader originates at a visible surface hit. Click the mesh itself,
  // away from all UI overlays, and verify identity after rotation and spread.
  const hit = await p.locator('#studyLabels').evaluate((layer) => {
    const view = document.querySelector('#view');
    const r = view.getBoundingClientRect();
    const buttons = layer.querySelectorAll('button[data-piece]');
    for (const [i, dot] of [...layer.querySelectorAll('circle')].entries()) {
      const x = r.left + dot.cx.baseVal.value,
        y = r.top + dot.cy.baseVal.value;
      if (document.elementFromPoint(x, y) === view) return { x, y, id: Number(buttons[i].dataset.piece) };
    }
  });
  assert(hit, key + ' pickable mesh label');
  await p.mouse.click(hit.x, hit.y);
  await selected(p, key, study, hit.id);
  if (study.scan) {
    await p.click('#align');
    await painted(p);
    assert(await p.isEnabled('#plane'));
    assert.equal(await p.getAttribute('#plane', 'aria-pressed'), 'true');
    assert(await p.isEnabled('#clip'));
    assert(await p.isHidden('#align'));
  } else await p.click('#start');
  await painted(p);
  assert.equal(await p.inputValue('#slider'), '0');
  await p.click('#clear');
  await p.click('#reset');
  await painted(p);
}

async function textureChange(p) {
  // Compare only the model canvas, with menus closed and a settled camera.
  const snapshot = () => p.locator('#view').screenshot();
  const before = await snapshot();
  await p.click('#labelSettings');
  assert(await p.isChecked('#textures'));
  await p.uncheck('#textures');
  await p.click('#labelSettings');
  await painted(p);
  assert(!before.equals(await snapshot()), 'switch should change rendered surface');
  await p.click('#labelSettings');
  await p.check('#textures');
  await p.click('#labelSettings');
  await painted(p);
}
async function textures(p, key) {
  await p.selectOption('#preset', {
    label: key === 'hand' ? 'Handwurzel' : key === 'leg' ? 'Fuß' : 'Gelenke',
  });
  await p.waitForLoadState('networkidle');
  await shot(p, key + '-detail');
  await textureChange(p);
  await openList(p, '#regionParts');
  const before = await p.textContent('#regionParts');
  await p.locator('#activeParts .tissue').first().click();
  assert.notEqual(await p.textContent('#regionParts'), before);
  await p.click('#close');
  await p.click('#about');
  assert(await p.isVisible('#panel a[href$="/' + key + '/LICENSE.txt"]'));
  await p.keyboard.press('Escape');
}
async function specimen(p) {
  await openList(p);
  await p.fill('#partSearch', 'scapula');
  await restartLog(p);
  await p.click('#results a[href="#atlas/skeleton/142"]');
  await p.click('#isolate');
  await p.waitForFunction(() => document.querySelector('#quality').innerText.includes('Dreiecke'));
  await shot(p, 'scapula');
  const detail = (await resources(p)).filter(([url]) => url.includes('/detail/'));
  assert.equal(detail.length, 1);
  assert(detail[0][0].endsWith('/142.bin'));
  await p.click('#clear');
  assert(await p.isHidden('#quality'));
  await fromParts(p, 'skeleton', manifest('skeleton'), 142);
  await p.click('#compare');
  await p.locator('#status').waitFor({ state: 'hidden' });
  await selected(p, 'shoulder', manifest('shoulder'), 1);
  await p.click('#compare');
  await p.waitForFunction(() => document.querySelector('#quality')?.innerText.includes('Dreiecke'));
  assert.equal(await p.textContent('#name'), 'Schulterblatt · rechts');
  assert.equal(hash(p), '#atlas/skeleton/142/solo');
}
async function home(p) {
  await p.click('#fromRegion');
  await p.locator('#app.inStudy').waitFor({ state: 'detached' });
  assert(!hash(p).startsWith('#atlas/'));
  await sameView(p);
  assert(await p.isVisible('#slider'));
}
async function desktop(p) {
  await p.goto(root);
  await p.locator('#loading').waitFor({ state: 'hidden' });
  await rememberView(p);
  const initial = await resources(p);
  assert(!initial.some(([url]) => url.includes('/studies/')));
  assert(initial.some(([url]) => url.endsWith('/base.bin')));
  const bytes = initial.reduce(
    (n, [, size]) => n + size,
    await p.evaluate(() => performance.getEntriesByType('navigation')[0].encodedBodySize),
  );
  assert(bytes < 20000000);
  console.log('Body', bytes, 'bytes');
  await shot(p, 'overview');
  await p.evaluate(() => {
    for (let i = 0; i < 4; i++) document.querySelector('#zoomin').click();
  });
  await p.waitForFunction(
    () =>
      document.querySelector('#view').getAttribute('aria-busy') === 'false' &&
      performance.getEntriesByType('resource').some((r) => r.name.includes('/detail/')),
  );
  await painted(p);
  await shot(p, 'body-detail');
  await textureChange(p);
  await p.click('#fit');
  await range(p, '#slider', 26);
  await openList(p);
  await p.fill('#partSearch', 'Innenmeniskus');
  await restartLog(p);
  await p.click('#results a[href="#atlas/knee/82"]');
  const knee = await loaded(p, 'knee');
  await selected(p, 'knee', knee, 82);
  assert.equal(await p.inputValue('#scanSlider'), '39');
  await p.click('#clear');
  await seek(p, 47);
  const ids = { knee: 81, abdomen: 3, brain: 71, thorax: 26, pelvic: 3 };
  // Start with the study reached through search, then test every catalogue
  // entry. The final specimen comparison visits the shoulder a second time.
  const others = keys.filter((key) => key !== 'knee' && key !== 'skeleton');
  for (const key of ['knee', ...others, 'skeleton']) {
    const s = key === 'knee' ? knee : await visit(p, key);
    await shot(p, key);
    if (s.scan) await scanTest(p, key, s, ids[key]);
    else {
      await openList(p, '#regionParts');
      assert.equal(await p.locator('#activeParts [data-piece]').count(), s.parts.length);
      await p.click('#close');
    }
    await exploded(p, key, s);
    if (key === 'hand' || key === 'shoulder' || key === 'leg') await textures(p, key);
    if (key === 'skeleton') await specimen(p);
  }
  await home(p);
  await painted(p);
  assert.equal(await p.inputValue('#slider'), '26');
  await openList(p);
  await p.fill('#partSearch', 'Fuß');
  const first = p.locator('#results a, #results button').first();
  assert.equal(await first.getAttribute('href'), '#atlas/leg/view/fuss');
  await first.click();
  await p.locator('#regionName').waitFor();
  await p.locator('#status').waitFor({ state: 'hidden' });
  assert.equal(await p.inputValue('#preset'), 'Fuß');
  await fromParts(p, 'leg', manifest('leg'), 289);
  await home(p);
  await visit(p, 'knee');
  await p.goBack();
  await p.locator('#app.inStudy').waitFor({ state: 'detached' });
  await sameView(p);
}
async function phone(p) {
  await p.goto(root + 'studies/?view=knee&part=81');
  await loaded(p, 'knee', true);
  assert.equal(hash(p), '#atlas/knee/81');
  await p.tap('#clear');
  await shot(p, 'mobile-knee');
  await p.tap('#list');
  await p.fill('#partSearch', 'meniscus');
  await p.tap('#results a[href="#atlas/knee/82"]');
  assert.equal(await p.inputValue('#scanSlider'), '39');
  await p.tap('#next');
  assert.equal(await p.inputValue('#scanSlider'), '40');
  await p.tap('#isolate');
  await p.tap('#clear');
  await visit(p, 'hand');
  await p.selectOption('#preset', { label: 'Karpaltunnel' });
  await p.tap('#regionParts');
  await p.tap('#activeParts [data-piece="145"]');
  await shot(p, 'mobile-hand');
  assert.equal(await p.textContent('#name'), 'Mittelnerv');
  await p.setViewportSize({ width: 844, height: 390 });
  await visit(p, 'abdomen');
  await shot(p, 'landscape');
  const dock = await p.locator('#dock').boundingBox();
  const tools = await p.locator('#tools').boundingBox();
  assert(dock.x + dock.width <= tools.x, 'landscape camera and explosion controls must not overlap');
  // Rapidly leave the prefetched window. Late images must not win.
  await p.locator('#scanSlider').evaluate((input) => {
    for (const i of [1, 105, 24, 76, 45, 19]) {
      input.value = String(i);
      input.dispatchEvent(new Event('input'));
    }
  });
  await p.locator('#slice').waitFor();
  assert.equal(await p.inputValue('#scanSlider'), '19');
  await home(p);
}
try {
  const results = await Promise.allSettled(
    [
      [desktop, false],
      [phone, true],
    ].map(async ([test, mobile]) => {
      const p = await open(mobile);
      try {
        await test(p);
      } catch (error) {
        console.error(p.url());
        console.error(String(error).slice(0, 350));
        await shot(p, mobile ? 'phone-error' : 'desktop-error');
        throw error;
      } finally {
        await p.close();
      }
    }),
  );
  for (const result of results) if (result.status === 'rejected') throw result.reason;
  assert.deepEqual(errors, []);
  console.log('Integrated navigation, scan synchronization, explosion and mobile interactions passed.');
} finally {
  if (errors.length) console.error(errors.slice(0, 3));
  await browser.close();
}
