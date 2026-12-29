import { organs } from '../src/model/organs.ts';
import { nameOf } from '../src/model/catalog.ts';
import { components } from '../src/model/components.ts';
import { fragment } from '../src/viewer/navigation.ts';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const before = process.argv.includes('--before');
const root = process.env.ATLAS_REPORT || 'docs/accuracy/' + (before ? 'before' : 'after');
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1370, height: 860 }, reducedMotion: 'reduce' });
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error' && message.text().includes('Shader Error')) errors.push(message.text());
});
page.on('pageerror', (e) => errors.push(String(e)));
const url = process.env.ATLAS_URL || 'http://127.0.0.1:' + (before ? 4183 : 4182) + '/';
const wait = async (p = page) =>
  p.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
const shots = [
  ['cn2', 'hirnnerven', 1],
  ['c8', 'spinal', 1, 'c8'],
  ['conus', 'spinal', 3, 'conus'],
  ['jugular', 'kopfgefaesse', 4],
  ['vertebral', 'kopfgefaesse', 5],
  ['intercostal', 'rumpfgefaesse/rippenvenen', 4],
  ['portal', 'rumpfgefaesse', 1, 'portal'],
  ['arm', 'armnerven', 1],
  ['leg', 'beinnerven', 3],
  ['arm-vessels', 'armgefaesse', 1],
  ['leg-vessels', 'beingefaesse', 1],
  ['left-cortex', 'gehirn/grosshirn', 5],
  ['right-cortex', 'gehirn/grosshirn', 4],
  ['abdomen', 'muskeln', 1, 'zoom'],
  ['right-wall', 'muskeln', 4, 'zoom'],
  ['vena-cava', 'organe', 1],
  ['valves', 'kreislauf/herz', 6, 'inside'],
  ['ventricle', 'zwischenhirn', 1, 'search'],
  ['skull', 'kopf/schaedel', 1],
  ['exhale', 'atmung', 1, '0'],
  ['inhale', 'atmung', 1, '50'],
  ['return', 'atmung', 1, '100'],
  ['willis', 'kopfgefaesse', 7, 'willis'],
];
async function queries(p, mode) {
  const res = {};
  await p.keyboard.press('/');
  const input = p.locator('#partSearch');
  for (const { query } of JSON.parse(readFileSync('tests/accuracy.json', 'utf8')).cases) {
    await input.fill('');
    await input.fill(query);
    res[query] = await p.evaluate(() => {
      const box = document.querySelector('#results');
      return {
        parts: [
          ...box.querySelectorAll(
            box.querySelector('[data-primary],.related') ? '[data-primary] [data-part]' : '[data-part]',
          ),
        ].map((e) => e.dataset.part),
        info: box.querySelector('[data-topic]')?.dataset.topic,
      };
    });
    if (!before) {
      const expected = JSON.parse(readFileSync('docs/accuracy/search.json', 'utf8')).find(
        (row) => row.query === query,
      );
      assert.deepEqual(res[query].parts, expected.matches, query);
      assert.equal(res[query].info, expected.info, query);
    }
  }
  writeFileSync(root + '/search-' + mode + '.json', JSON.stringify(res, null, 2) + '\n');
  await input.fill('');
  await p.locator('#close').click();
  await wait(p);
}
async function capture() {
  for (const [name, route, camera, action] of shots) {
    await page.evaluate(
      ({ route, before, action }) => {
        document.getElementById('home').click();
        location.hash = !before && ['portal', 'willis'].includes(action) ? action : route;
      },
      { route, before, action },
    );
    await wait();
    if (route.includes('/'))
      await page.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
    await page.keyboard.press(String(camera));
    await wait();
    await page.evaluate((action) => {
      const click = (id) => document.getElementById(id)?.click();
      if (action === 'inside') click('inside');
      if (action === 'zoom') for (let i = 0; i < 3; i++) click('zoomin');
      if (action === 'c8' || action === 'conus') {
        click('levels');
        document.querySelector('[data-level="parts"]').click();
      }
      if (action === 'search') {
        click('list');
        const input = document.getElementById('partSearch');
        input.value = 'Dritter Ventrikel';
        input.dispatchEvent(new Event('input'));
        document.querySelector('#results [data-part="FMA78454"]')?.click();
      }
      if (['0', '50', '100'].includes(action)) {
        const slider = document.getElementById('slider');
        slider.value = action;
        slider.dispatchEvent(new Event('input'));
      }
      document.activeElement?.blur();
    }, action);
    await page.waitForTimeout(360);
    await wait();
    if (!before && action === 'zoom') {
      // HD replacements can change which surfaces are visible. Sample the
      // finished frame before testing every marker against its 3D hit.
      await page.waitForFunction(() => document.getElementById('view').getAttribute('aria-busy') === 'false');
      await wait();
    }
    await page.screenshot({ path: root + '/' + name + '.jpg', quality: 86 });
    if (!before) {
      await markers(page, name);
      if (name === 'ventricle') assert.match(await page.locator('#body').textContent(), /Liquor/);
      if (name === 'intercostal') assert.match(await page.title(), /Zwischenrippenvenen/);
    }
    console.log(name, await page.title());
  }
  writeFileSync(
    root + '/views.json',
    JSON.stringify(
      shots.map(([name, route, camera, action]) => [
        name,
        !before && ['portal', 'willis'].includes(action) ? action : route,
        camera,
        ...(action ? [action] : []),
      ]),
      null,
      2,
    ) + '\n',
  );
}
const checks = [];
async function markers(p, view, all = true) {
  const outcome = await p.evaluate(async (all) => {
    const el = (id) => document.getElementById(id);
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const dots = [...document.querySelectorAll('#leaders circle')].filter(
      (e) => e.style.display === 'block' && e.getClientRects().length,
    );
    const labels = [...document.querySelectorAll('.callout')].filter((e) => e.getClientRects().length);
    const failures = [];
    function overlaps(a, b) {
      return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    }
    const rects = labels.map((e) => e.getBoundingClientRect());
    for (const [i, r] of rects.entries()) {
      if (r.left < -1 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
        failures.push([labels[i].dataset.id, 'clipped']);
      if (rects.slice(i + 1).some((b) => overlaps(r, b))) failures.push([labels[i].dataset.id, 'overlap']);
      for (const id of ['network', 'header', 'focusBar', 'dock', 'studyNote', 'tools'])
        if (!el(id).hidden && overlaps(r, el(id).getBoundingClientRect()))
          failures.push([labels[i].dataset.id, 'control', id]);
    }
    if (dots.length !== labels.length) failures.push('label count');
    const targets = all ? dots : dots.slice(0, 1);
    for (const dot of targets) {
      const id = dot.dataset.id;
      const tag = labels.find((e) => e.dataset.id === id);
      const x = dot.cx.baseVal.value,
        y = dot.cy.baseVal.value;
      el('view').dispatchEvent(
        new PointerEvent('pointermove', { pointerType: 'mouse', clientX: x, clientY: y }),
      );
      await frame();
      if (
        el('hint').hidden ||
        el('hint').dataset.id !== id ||
        el('hintName').textContent !== tag?.getAttribute('aria-label') ||
        !tag?.classList.contains('hot')
      )
        failures.push([id, el('hint').hidden ? 'miss' : el('hint').dataset.id, x, y]);
    }
    el('view').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    await frame();
    return { ids: dots.map((dot) => dot.dataset.id), hovers: targets.length, failures };
  }, all);
  checks.push({ view, ...outcome });
  if (outcome.failures.length)
    console.log('marker issues', view, JSON.stringify(outcome.failures).slice(0, 400));
}
async function navigate(p, hash) {
  await p.evaluate((hash) => {
    document.getElementById('home').click();
    location.hash = hash;
  }, hash);
  await wait(p);
}
async function matrix(p, mobile) {
  const views = [
    'organe',
    'hirnnerven',
    'spinal',
    'kopfgefaesse',
    'gehirn/grosshirn',
    'kreislauf/herz',
    'willis',
  ];
  for (let i = 0; i < 7; i++) {
    const index = mobile ? (i + 2) % 7 : i;
    const route = views[index];
    await navigate(p, route);
    if (!mobile && route.includes('/'))
      await p.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
    await p.keyboard.press(String(i + 1));
    const step = {
      mode: ['auto', 'parts', 'compact'][index % 3],
      latin: i % 2 === Number(mobile),
      zoom: i % 3,
      percent: [0, 0, 0, 32, 100, 0, 0][index],
      route,
    };
    await p.evaluate(({ mode, latin, percent, zoom, route }) => {
      const el = (id) => document.getElementById(id);
      if (route === 'kreislauf/herz') el('inside').click();
      if (route === 'spinal') el('levels').click();
      document.querySelector('[data-level="' + mode + '"]').click();
      if (el('latin').checked !== latin) el('latin').click();
      for (let j = 0; j < zoom; j++) el('zoomin').click();
      el('slider').value = percent;
      el('slider').dispatchEvent(new Event('input'));
      document.activeElement?.blur();
    }, step);
    await p.waitForTimeout(360);
    await wait(p);
    const view = (mobile ? 'mobile' : 'desktop') + '-' + (i + 1);
    if (step.percent) assert((await p.locator('#studyNote').textContent()).includes('Abstände schematisch'));
    assert.equal(await p.locator('#latin').isChecked(), step.latin);
    if (mobile && [0, 3, 4, 5].includes(i))
      await p.screenshot({ path: root + '/' + view + '.jpg', quality: 86 });
    await markers(p, view);
    Object.assign(checks.at(-1), step, { camera: i + 1 });
  }
}
async function inspectCard(p, mobile) {
  await navigate(p, 'hirnnerven');
  const tag = p.locator('.callout[data-id="FMA50875"]:visible, .callout[data-id="FMA50878"]:visible').first();
  const name = await tag.getAttribute('aria-label');
  if (mobile) await tag.tap();
  else await tag.click();
  await wait(p);
  assert.equal(await p.locator('#heading').textContent(), name);
  assert.match(await p.locator('#body').textContent(), /zentralen Nervensystem/);
  await p.locator('#close').click();
  await p.keyboard.press('/');
  await p.locator('#partSearch').fill('V. brachiocephalica sinistra');
  await p.locator('#partSearch').press('Enter');
  await wait(p);
  assert.match(await p.locator('#heading').textContent(), /Arm-Kopf-Vene · links/);
  assert.match(await p.locator('#body').textContent(), /Schlüsselbeinvene/);
  assert.match(await p.locator('#body').textContent(), /FMA4761/);
  await p.locator('#close').click();
  await p.keyboard.press('/');
  await p.locator('#partSearch').fill('Aortenklappe');
  await p.locator('[data-part="HRA-aortenklappe"]').click();
  await wait(p);
  assert.equal(new URL(p.url()).hash, '#organe/herzaufbau/klappen');
  assert.match(await p.locator('#heading').textContent(), /Aortenklappe/);
  assert.match(await p.locator('#body').textContent(), /VH_M_aortic_valve/);
  await p.locator('#solo').click();
  await wait(p);
  assert.equal(new URL(p.url()).hash, '#organe/HRA-aortenklappe');
  await p.locator('#return').click();
  await wait(p);
  assert.equal(new URL(p.url()).hash, '#organe/herzaufbau/klappen');
  await navigate(p, 'kreislauf/herz');
  if (!mobile) await p.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
  else assert(await p.locator('#resolution').isHidden());
  await p.locator('#inside').click();
  await wait(p);
  assert.match(await p.locator('#studyNote').textContent(), /Aortenklappe/);
  await p.locator('#pieces').click();
  assert.match(await p.locator('#groups').textContent(), /Aortenklappe/);
  await p.locator('#close').click();
  await navigate(p, 'kopfgefaesse');
  await p.locator('#layerB').click();
  await wait(p);
  assert.match(await p.locator('#studyNote').textContent(), /Hirnvenen/);
  await navigate(p, 'organe');
  const dot = await p.evaluate(() => {
    const d = [...document.querySelectorAll('#leaders circle')].find(
      (e) =>
        e.style.display === 'block' && ['FMA4761', 'FMA4720', 'FMA10951', 'FMA4751'].includes(e.dataset.id),
    );
    if (!d) return;
    return {
      x: d.cx.baseVal.value,
      y: d.cy.baseVal.value,
      id: d.dataset.id,
      name: document.querySelector('.callout[data-id="' + d.dataset.id + '"]').getAttribute('aria-label'),
    };
  });
  if (!mobile) assert(dot, 'visible caval or tributary surface');
  if (dot && !mobile) {
    await p.mouse.click(dot.x, dot.y);
    await wait(p);
    assert.equal(await p.locator('#heading').textContent(), dot.name);
    assert((await p.locator('#body').textContent()).includes(dot.id));
    await p.locator('#close').click();
  }
}
async function transitions() {
  // Hold one network request so the assembled surface is checked on both sides of the HD replacement.
  await navigate(page, 'spinal');
  const filter = '**/detail/herz.bin*';
  let release, seen;
  const gate = new Promise((r) => (release = r));
  const pending = new Promise((r) => (seen = r));
  await page.route(filter, async (route) => {
    seen();
    await gate;
    await route.continue();
  });
  await navigate(page, 'kreislauf/herz');
  const timeout = AbortSignal.timeout(30000);
  await Promise.race([
    pending,
    new Promise((_, reject) => timeout.addEventListener('abort', () => reject(Error('Missing HD request')))),
  ]);
  try {
    await page.locator('#inside').click();
    await page.keyboard.press('6');
    await page.waitForTimeout(300);
    await wait();
    assert.match(await page.locator('#resolution').innerText(), /…/);
    await markers(page, 'valves-base');
  } finally {
    release();
  }
  await page.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
  await wait();
  await markers(page, 'valves-hd');
  await page.unroute(filter);
  for (const [route, action, name] of [
    ['gehirn/grosshirn', 'inside', 'insula'],
    ['thoraxnerven', '', 'thorax'],
    ['muskeln', 'deep', 'deep'],
    ['portal', '', 'portal-oblique'],
    ['uebersicht', 'cutaway', 'cutaway'],
    ['uebersicht', '', 'body'],
    ['blut', 'layerA', 'arteries'],
    ['blut', 'layerB', 'veins'],
    ['hirnnerven', 'reference', 'cranial-no-context'],
  ]) {
    await navigate(page, route);
    if (route.includes('/'))
      await page.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
    if (action) await page.evaluate((action) => document.getElementById(action).click(), action);
    if (name === 'insula') await page.keyboard.press('5');
    await page.waitForTimeout(300);
    await wait();
    if (name === 'cutaway') assert.match(await page.locator('#studyNote').textContent(), /selektiv/);
    await page.evaluate(() => document.activeElement?.blur());
    await page.screenshot({ path: root + '/' + name + '.jpg', quality: 86 });
    await markers(page, name);
  }
  await navigate(page, 'organe');
  await page.locator('.callout[data-id=leber]').click();
  await page.locator('#hidePart').click();
  await wait();
  assert.match(await page.locator('#studyNote').textContent(), /Präparation/);
  await markers(page, 'dissection');
  await page.locator('#restore').click();
  await wait();
  assert(await page.locator('#studyNote').isHidden());
  await markers(page, 'restored');
  for (const pct of ['25', '75']) {
    await navigate(page, 'atmung');
    await page.evaluate((n) => {
      const el = document.getElementById('slider');
      el.value = n;
      el.dispatchEvent(new Event('input'));
    }, pct);
    await page.waitForTimeout(310);
    await wait();
    await markers(page, 'cycle-' + pct);
  }
}

async function cardChecks(p, mode) {
  const records = JSON.parse(readFileSync('docs/accuracy/inventory.json', 'utf8')).records;
  const results = [];
  for (const test of JSON.parse(readFileSync('docs/accuracy/search.json', 'utf8'))) {
    if (test.info) continue;
    for (const id of test.matches) {
      const record = records.find((row) => row.id === id);
      const name =
        record.de + (record.side === 'rechts' || record.side === 'links' ? ' · ' + record.side : '');
      await p.evaluate(
        ({ id, query }) => {
          const el = (id) => document.getElementById(id);
          el('list').click();
          const box = el('partSearch');
          box.value = query;
          box.dispatchEvent(new Event('input'));
          document.querySelector('#results [data-primary] [data-part="' + id + '"]').click();
        },
        { id, query: test.query },
      );
      await wait(p);
      assert.equal(await p.locator('#heading').textContent(), name, test.query);
      assert.equal(await p.locator('#body .latin').textContent(), record.latin, test.query);
      assert((await p.locator('#body .ids').textContent()).includes(record.sources[0]), test.query);
      results.push({ query: test.query, id, name });
      await p.evaluate(() => document.getElementById('close').click());
    }
  }
  writeFileSync(root + '/cards-' + mode + '.json', JSON.stringify(results, null, 2) + '\n');
}

async function organChecks(p, mobile) {
  const prefix = mobile ? 'mobile' : 'desktop';
  await navigate(p, 'organe');
  await p.locator('#organViews [data-gallery]').click();
  assert.equal(await p.locator('.organ-grid button').count(), Object.keys(organs).length);
  await p.locator('.organ-grid [data-study=herzaufbau]').click();
  await wait(p);
  await p.locator('#organViews [data-section-index="1"]').click();
  assert.equal(new URL(p.url()).hash, '#organe/herzaufbau/schnitt');
  await p.locator('#chooseOrgan').click();
  await p.locator('.organ-grid [data-study=nierenbau-r]').click();
  await wait(p);
  await p.locator('#pieces').click();
  await p.locator('[data-part="HRA-hilum-r"]').click();
  await wait(p);
  assert.match(await p.locator('#heading').textContent(), /Nierenpforte/);
  await p.locator('#solo').click();
  await wait(p);
  assert.equal(new URL(p.url()).hash, '#organe/HRA-hilum-r');
  await p.locator('#return').click();
  await wait(p);
  assert.equal(new URL(p.url()).hash, '#organe/nierenbau-r/rinde');
  await navigate(p, 'organe');
  await p.locator('.callout[data-id=leber]').click();
  await p.locator('[data-visit="organe/leberaufbau"]').click();
  await wait(p);
  assert.match(await p.title(), /Leberaufbau/);
  const viaList = [];
  for (const [id, study] of Object.entries(organs)) {
    if (process.argv.includes('--quick') && !['herzaufbau', 'auge-r', 'nierenbau-r'].includes(id)) continue;
    await navigate(p, 'organe/' + id);
    if (!mobile) await p.waitForFunction(() => document.getElementById('resolution').innerText === 'HD');
    const labelled = new Set();
    for (const [index, view] of study.views.entries()) {
      await p.evaluate((index) => {
        document.querySelector('[data-section-index="' + index + '"]').click();
        document.activeElement?.blur();
      }, index);
      await wait(p);
      const link = fragment('organe', id, index);
      assert.equal(new URL(p.url()).hash, link);
      const name = prefix + '-' + link.slice(8).replace('/', '-');
      assert.equal(await p.locator('#organViews [aria-pressed=true]').textContent(), view.title);
      await markers(p, name);
      const ids = checks.at(-1).ids;
      assert(ids.length > 0 && ids.every((k) => view.members.includes(k)), name);
      for (const key of ids) labelled.add(key);
      if (id === 'herzaufbau' && view.title === 'Klappen') assert.equal(ids.length, 4, name);
      if (
        !process.argv.includes('--quick') &&
        [
          'herzaufbau/schnitt',
          'nierenbau-r/schnitt',
          'auge-r/schnitt',
          'auge-r/netzhaut',
          'lungensegmente-r/bronchien',
          'pankreasaufbau/gesamt',
        ].includes(link.slice(8))
      )
        await p.screenshot({ path: root + '/' + name + '.jpg', quality: 90 });
    }
    // A slim ring or a deep branch may lack room for a reliable marker in
    // every preset. Check the user can still find it and open its full mesh.
    for (const part of components[id]) {
      if (labelled.has(part.id)) continue;
      await p.locator('#pieces').click();
      await p.locator('[data-part="' + part.id + '"]').click();
      await wait(p);
      assert.equal(await p.locator('#heading').textContent(), nameOf(part));
      await p.locator('#solo').click();
      await wait(p);
      assert.equal(new URL(p.url()).hash, '#organe/' + part.id);
      assert.equal(await p.locator('#familyName').textContent(), nameOf(part));
      await p.locator('#return').click();
      await wait(p);
      assert.equal(await p.locator('#familyName').textContent(), nameOf(study.model));
      viaList.push(part.id);
    }
  }
  if (!process.argv.includes('--quick'))
    writeFileSync(root + '/organ-list-' + prefix + '.json', JSON.stringify(viaList, null, 2) + '\n');
  await navigate(p, 'organe/auge-l/netzhaut');
  assert.equal(await p.locator('#organViews [aria-pressed=true]').textContent(), 'Netzhaut');
  await p.locator('#pieces').click();
  await p.locator('[data-part="HRA-makula-l"]').click();
  await wait(p);
  await p.locator('#hidePart').click();
  await wait(p);
  await p.locator('#restore').click();
  await wait(p);
  await p.evaluate(() => {
    document.getElementById('slider').value = 100;
    document.getElementById('slider').dispatchEvent(new Event('input'));
  });
  await p.waitForTimeout(330);
  await wait(p);
  await markers(p, prefix + '-retina-separated');
}
async function verify() {
  if (!process.argv.includes('--quick')) await transitions();
  await inspectCard(page, false);
  await cardChecks(page, 'online');
  await matrix(page, false);
  await organChecks(page, false);
  const download = page.waitForEvent('download');
  await page.evaluate(() => document.getElementById('save').click());
  const file = '.cache/atlas-offline.html';
  await (await download).saveAs(file);
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  mobile.on('pageerror', (e) => errors.push(String(e)));
  await mobile.context().setOffline(true);
  await mobile.goto(pathToFileURL(file).href);
  await mobile.waitForSelector('#loading', { state: 'hidden', timeout: 60000 });
  await queries(mobile, 'offline');
  await inspectCard(mobile, true);
  await cardChecks(mobile, 'offline');
  for (const route of ['uebersicht', 'blut']) {
    await navigate(mobile, route);
    if (route === 'uebersicht') await mobile.evaluate(() => document.getElementById('cutaway').click());
    await wait(mobile);
    const name = 'mobile-' + route;
    await mobile.screenshot({ path: root + '/' + name + '.jpg', quality: 86 });
    await markers(mobile, name);
  }
  await matrix(mobile, true);
  await organChecks(mobile, true);
  await mobile.close();
  for (const check of checks) {
    // An isolated mesh and the open selection drawer intentionally have no callouts.
    assert.equal(check.ids.length === 0, ['intercostal', 'ventricle'].includes(check.view), check.view);
    assert.deepEqual(check.failures, [], check.view);
  }
  console.log(
    checks.length +
      ' views, ' +
      checks.reduce((n, c) => n + c.hovers, 0) +
      ' dot / label / hover comparisons passed',
  );
}

try {
  await page.goto(url);
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60000 });
  await wait();
  await queries(page, 'online');
  if (!process.argv.includes('--quick')) await capture();
  if (!before) {
    await verify();
    if (!process.argv.includes('--quick')) {
      const required = {
        c8: ['N-C8-r', 'FMA12525', 'FMA9165'],
        cn2: ['FMA50875'],
        'vena-cava': ['FMA4761'],
        insula: ['FMA72978'],
        valves: ['FMA7235'],
        'desktop-herzaufbau-schnitt': ['HRA-aortenklappe', 'HRA-septum', 'HRA-kammer-l', 'HRA-kammer-r'],
        'desktop-nierenbau-r-schnitt': ['HRA-rinde-r', 'HRA-mark-r', 'HRA-becken-r'],
        'desktop-auge-r-schnitt': ['HRA-linse-r', 'HRA-netzhaut-r'],
        'desktop-kolon-verlauf': ['HRA-flexur-l', 'HRA-flexur-r', 'HRA-transversum'],
        'left-cortex': ['FMA72702'],
        'right-cortex': ['FMA72701'],
      };
      for (const [view, ids] of Object.entries(required))
        for (const id of ids)
          assert(checks.find((row) => row.view === view)?.ids.includes(id), view + ' ' + id);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  if (!before)
    writeFileSync(
      root + '/browser' + (process.argv.includes('--quick') ? '-quick' : '') + '.json',
      JSON.stringify({ checks, errors }, null, 2) + '\n',
    );
  await browser.close();
}
