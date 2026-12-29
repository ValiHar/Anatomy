import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { keys, studyPresets } from '../src/studies/catalog.ts';
import type { Study } from '../src/studies/model.ts';
import { signature } from './layout.ts';

const require = createRequire(import.meta.url);
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const fast = !process.argv.includes('--model') && !process.argv.includes('--preview');
const preview = process.argv.includes('--preview');
const cache = 'assets/geometry.gz';
let geometry;
if (fast) {
  if (read('assets/layout.txt', 'utf8').trim() !== signature)
    throw Error('Mesh or material order changed. Run npm run build:model first.');
  geometry = read(cache);
} else {
  const { encode, prepare } = await import('./geometry.ts');
  await prepare(false);
  geometry = encode(preview);
  if (!preview) {
    mkdirSync('assets', { recursive: true });
    write(cache, geometry);
    write('assets/layout.txt', signature + '\n');
  }
}

const detailIndex = 'dist/detail/index.json';
const manifest = !preview && existsSync(detailIndex) ? JSON.parse(read(detailIndex, 'utf8')) : null;
// Never pair newer base selections or material order with older HD ranges.
const detailFiles = manifest?.layout === signature ? JSON.stringify(manifest.files) : '{}';
if (manifest && detailFiles === '{}') console.warn('HD data out of date. Run npm run build:detail.');

const three = dirname(dirname(require.resolve('three')));
const montserrat = dirname(require.resolve('@fontsource-variable/montserrat'));
const searchIndex = Object.fromEntries(
  keys.map((key) => {
    const data: Study = JSON.parse(read('dist/studies/' + key + '/index.json', 'utf8'));
    return [
      key,
      {
        parts: data.parts.map((p) => [p.id, p.name, p.latin ?? '']),
        views: studyPresets(key, data, false).map((p) => p.name),
      },
    ];
  }),
);
async function bundle(entry: string) {
  return (
    await build({
      entryPoints: [entry],
      define: { DETAIL_FILES: detailFiles, STUDY_TERMS: JSON.stringify(searchIndex) },
      bundle: true,
      format: 'iife',
      platform: 'browser',
      minify: true,
      target: 'es2020',
      write: false,
      legalComments: 'none',
    })
  ).outputFiles[0].text.replaceAll('</script', '<\\/script');
}
const licenses = [
  ...[three, montserrat].map((d) => read(join(d, 'LICENSE'), 'utf8')),
  ...['hand', 'shoulder', 'leg', 'skeleton', 'pelvis', 'pelvic'].map((dir) =>
    read('dist/studies/' + dir + '/LICENSE.txt', 'utf8'),
  ),
  'SPL Knee Atlas, SPL Abdominal Atlas and SPL/NAC Brain Atlas · Brigham and Women’s Hospital. Mauritanian Thoracic Atlas · Open Anatomy Project. Derived models, translated labels, resampled images and masks for educational use.',
  read('scripts/scans/SPL-LICENSE.txt', 'utf8'),
]
  .join('\n')
  .replaceAll('--', '- -');
const font = read(join(montserrat, 'files/montserrat-latin-wght-normal.woff2')).toString('base64');
async function sheet() {
  const script = await bundle('src/viewer/app.ts');
  return read('src/viewer/page.html', 'utf8')
    .replace('SCRIPT_DATA', () => script)
    .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>');
}
const page = (await sheet())
  .replace(
    'STYLE_DATA',
    () =>
      ['style', 'catalog', 'responsive'].map((name) => read(`src/viewer/${name}.css`, 'utf8')).join('\n') +
      '\n' +
      read('src/studies/style.css', 'utf8'),
  )
  .replace('FONT_DATA', () => font);

const dest = preview ? '.cache/preview' : 'dist';
mkdirSync(dest, { recursive: true });
const offline = page.replace('GEOMETRY_DATA', () => geometry.toString('base64'));
if (preview) write(join(dest, 'index.html'), offline);
else {
  const revision = createHash('sha256').update(geometry).digest('hex').slice(0, 16);
  const online = page
    .replace(/\s*GEOMETRY_DATA\s*/, '')
    .replace('id="geometry"', 'id="geometry" data-src="./base.bin?v=' + revision + '"')
    .replace(
      '<head>',
      `<head><script>if(location.protocol==='file:')location.replace('./Anatomie-3D.html'+location.hash)</script>`,
    );
  write(join(dest, 'base.bin'), geometry);
  write(join(dest, 'index.html'), online);
  write(join(dest, 'Anatomie-3D.html'), offline);
  mkdirSync('dist/studies', { recursive: true });
  write('dist/studies/index.html', read('src/studies/index.html'));
  console.log('Initial HTML + geometry', Buffer.byteLength(online) + geometry.length, 'bytes');
}
console.log('Standalone', Buffer.byteLength(offline), 'bytes');
