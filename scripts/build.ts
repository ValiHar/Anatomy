import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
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
const bundle = (
  await build({
    entryPoints: ['src/viewer/app.ts'],
    define: { DETAIL_FILES: detailFiles },
    bundle: true,
    format: 'iife',
    platform: 'browser',
    minify: true,
    target: 'es2020',
    write: false,
    legalComments: 'none',
  })
).outputFiles[0].text;
const licenses = [three, montserrat]
  .map((d) => read(join(d, 'LICENSE'), 'utf8'))
  .join('\n')
  .replaceAll('--', '- -');
const page = read('src/viewer/page.html', 'utf8')
  .replace('STYLE_DATA', () =>
    ['style', 'catalog', 'responsive'].map((name) => read(`src/viewer/${name}.css`, 'utf8')).join('\n'),
  )
  .replace('FONT_DATA', () =>
    read(join(montserrat, 'files/montserrat-latin-wght-normal.woff2')).toString('base64'),
  )
  .replace('GEOMETRY_DATA', () => geometry.toString('base64'))
  .replace('SCRIPT_DATA', () => bundle.replaceAll('</script', '<\\/script'))
  .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>');

const dest = preview ? '.cache/preview' : 'dist';
mkdirSync(dest, { recursive: true });
write(join(dest, 'index.html'), page);
console.log(dest + '/index.html', Buffer.byteLength(page), 'bytes');
