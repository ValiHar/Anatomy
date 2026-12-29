import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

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
async function loaded(p, key) {
  await p.locator('#status').waitFor({ state: 'hidden' });
  if (['knee', 'abdomen'].includes(key)) await p.locator('#slice').waitFor({ state: 'visible' });
  await p.waitForLoadState('networkidle');
  await painted(p);
  const files = await p.evaluate(() =>
    performance.getEntriesByType('resource').map((f) => [f.name, f.encodedBodySize]),
  );
  const total = files.reduce(
    (n, [, size]) => n + size,
    await p.evaluate(() => performance.getEntriesByType('navigation')[0].encodedBodySize),
  );
  const resourceNames = files.map(([url]) => new URL(url).pathname);
  const slices = resourceNames.filter((s) => s.includes('/slices/'));
  assert.equal(slices.length, ['knee', 'abdomen'].includes(key) ? 3 : 0);
  assert(!resourceNames.some((s) => s.includes('/detail/')));
  assert(!resourceNames.some((s) => s.includes('/base.bin')));
  assert.equal(resourceNames.filter((s) => s.endsWith('/model.bin')).length, 1);
  assert(resourceNames.every((s) => s.includes('/studies/' + key + '/')));
  const manifest = JSON.parse(readFileSync('dist/studies/' + key + '/index.json', 'utf8'));
  assert.equal(await p.locator('#parts [data-id]').count(), manifest.parts.length);
  assert.equal(await p.locator('#terms').getAttribute('href'), key + '/LICENSE.txt');
  assert(
    await p.evaluate(
      () => innerWidth >= document.body.scrollWidth && innerHeight >= document.body.scrollHeight,
    ),
  );
  console.log(key, total, 'bytes including viewer and', slices.length, 'slices');
  return manifest;
}
async function seek(p, n) {
  await p.locator('#slider').evaluate((input, n) => {
    input.value = String(n);
    input.dispatchEvent(new Event('input'));
  }, n);
  await p.locator('#slice').waitFor({ state: 'visible' });
  assert.equal(await p.inputValue('#slider'), String(n));
}
async function scanTest(p, study, id) {
  const part = study.parts.find((s) => s.id === id);
  await p.locator('#parts [data-id="' + id + '"]').click();
  await p.locator('#slice').waitFor({ state: 'visible' });
  assert.equal(await p.textContent('#name'), part.name);
  assert.equal(await p.inputValue('#slider'), String(part.slice + 1));
  await p.locator('#pin').waitFor({ state: 'visible' });
  assert.equal(await p.textContent('#pin'), part.name);
  // Find the interior of a selected region, clear it, and select it through
  // an actual click in the original image, with the colour overlay disabled.
  const pixel = await p.locator('#slice').evaluate((c) => {
    const w = c.width,
      h = c.height;
    const data = c.getContext('2d').getImageData(0, 0, w, h).data;
    const inside = (i) => data[4 * i + 1] > data[4 * i] + 40;
    const r = c.getBoundingClientRect();
    for (let i = 0; i < w * h; i++)
      if ([i, i + 2, i - 2, i + 2 * w, i - 2 * w].every(inside))
        return [r.left + (((i % w) + 0.5) * r.width) / w, r.top + ((Math.floor(i / w) + 0.5) * r.height) / h];
  });
  assert(pixel);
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
  assert.equal(await p.textContent('#name'), part.name);
  assert.equal(await p.inputValue('#slider'), String(part.slice + 1));
  await p.click('#mask');
  await p.click('#clip');
  await shot(p, study.scan.modality + '-selection');
  await p.click('#clip');
  await p.click('#isolate');
  assert(await p.isDisabled('#plane'));
  await p.click('#isolate');
  await seek(p, study.scan.count);
  await p.click('#locate');
  await p.locator('#slice').waitFor({ state: 'visible' });
  assert.equal(await p.inputValue('#slider'), String(part.slice + 1));
  await p.locator('#slice').press('ArrowRight');
  assert.equal(await p.inputValue('#slider'), String(part.slice + 2));
  await p.click('#magnify');
  assert.equal(await p.textContent('#magnify'), '2×');
  await p.click('#magnify');
  await p.click('#magnify');
  await p.click('#clear');
  await p.click('#plane');
  const box = await p.locator('#body').boundingBox();
  await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.46);
  await painted(p);
  console.log('3D selection', await p.textContent('#name'), p.url());
  const picked = Number(new URL(p.url()).searchParams.get('part'));
  assert(picked);
  const item = study.parts.find((s) => s.id === picked);
  assert.equal(await p.inputValue('#slider'), String(item.slice + 1));
  assert.equal(await p.textContent('#name'), item.name);
}
try {
  const p = await open();
  await p.goto(root);
  await p.locator('#loading').waitFor({ state: 'hidden' });
  const initial = await p.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .concat(performance.getEntriesByType('navigation'))
      .map((e) => [e.name, e.encodedBodySize]),
  );
  assert(!initial.some(([url]) => url.includes('/studies/')));
  assert(initial.some(([url]) => url.includes('/base.bin')));
  const bytes = initial.reduce((n, [, size]) => n + size, 0);
  assert(bytes < 20000000);
  console.log('Body', bytes, 'bytes');
  await shot(p, 'overview');
  await p.click('#list');
  await p.fill('#partSearch', 'Innenmeniskus');
  await p.click('#results a[href*="view=knee&part=82"]');
  const knee = await loaded(p, 'knee');
  assert.equal(await p.textContent('#name'), 'Innenmeniskus');
  assert.equal(await p.inputValue('#slider'), '39');
  await p.click('#clear');
  await seek(p, 47);
  await shot(p, 'knee');
  await scanTest(p, knee, 81);
  for (const key of ['abdomen', 'hand', 'shoulder', 'pelvis', 'skeleton']) {
    console.log('Opening', key);
    await p.click('nav a[href="?view=' + key + '"]');
    const s = await loaded(p, key);
    await shot(p, key);
    if (s.scan) await scanTest(p, s, 3);
    if (key === 'hand' || key === 'shoulder') {
      await p.selectOption('#preset', { label: key === 'hand' ? 'Handwurzel' : 'Gelenke' });
      await p.waitForLoadState('networkidle');
      await shot(p, key + '-detail');
      await p.click('#maps');
      assert.equal(await p.getAttribute('#maps', 'aria-pressed'), 'false');
      await p.click('#maps');
      await p.selectOption('#angle', { label: 'Von hinten' });
      await p.click('#fit');
      await p.click('#parts .group');
      await p.click('#sources');
      assert(await p.isVisible('#info'));
      await p.keyboard.press('Escape');
    }
    if (key === 'skeleton') {
      await p.fill('#query', 'scapula');
      await p.click('[data-id="142"]');
      await p.click('#isolate');
      await p.waitForFunction(() => document.querySelector('#quality').innerText.includes('Dreiecke'));
      await shot(p, 'scapula');
      const detail = await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((e) => e.name.includes('/detail/'))
          .map((e) => e.name),
      );
      assert.equal(detail.length, 1);
      assert(detail[0].endsWith('/142.bin'));
      await p.click('#clear');
      assert(!(await p.isVisible('#quality')));
      await p.click('[data-id="142"]');
      await p.click('#compare');
      await p.locator('#status').waitFor({ state: 'hidden' });
      assert.equal(await p.textContent('#name'), 'Schulterblatt');
      await p.click('#compare');
      await p.waitForFunction(() => document.querySelector('#quality').innerText.includes('Dreiecke'));
      assert.equal(await p.textContent('#name'), 'Schulterblatt · rechts');
    }
  }
  await p.close();
  const mobile = await open(true);
  await mobile.goto(root + 'studies/?view=knee');
  await loaded(mobile, 'knee');
  await shot(mobile, 'mobile-knee');
  await mobile.tap('#browse');
  await mobile.fill('#query', 'meniscus');
  await mobile.tap('[data-id="82"]');
  assert.equal(await mobile.inputValue('#slider'), '39');
  await mobile.tap('#next');
  assert.equal(await mobile.inputValue('#slider'), '40');
  await mobile.tap('#isolate');
  await mobile.tap('#clear');
  await mobile.tap('nav a[href="?view=hand"]');
  await loaded(mobile, 'hand');
  await mobile.selectOption('#preset', { label: 'Karpaltunnel' });
  await mobile.tap('#browse');
  await mobile.fill('#query', 'Mittelnerv');
  await mobile.tap('[data-id="145"]');
  await shot(mobile, 'mobile-hand');
  assert.equal(await mobile.textContent('#name'), 'Mittelnerv');
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.tap('nav a[href="?view=abdomen"]');
  await loaded(mobile, 'abdomen');
  await shot(mobile, 'landscape');
  // Rapidly leave the prefetched window. Late images must not win.
  await mobile.locator('#slider').evaluate((input) => {
    for (const i of [1, 105, 24, 76, 45, 19]) {
      input.value = String(i);
      input.dispatchEvent(new Event('input'));
    }
  });
  await mobile.locator('#slice').waitFor({ state: 'visible' });
  assert.equal(await mobile.inputValue('#slider'), '19');
  await mobile.tap('#back');
  await mobile.locator('#loading').waitFor({ state: 'hidden' });
  assert(await mobile.isVisible('#studies'));
  assert.deepEqual(errors, []);
  console.log('Study rendering, lazy loading, scan synchronization and mobile interactions passed.');
} finally {
  if (errors.length) console.error(errors.slice(0, 3));
  await browser.close();
}
