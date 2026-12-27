import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parts } from '../src/model/catalog.ts';
import { signature } from './layout.ts';
import { encodeDetail, prepare } from './geometry.ts';

await prepare(true);
const dir = 'dist/detail';
mkdirSync(dir, { recursive: true });
const manifest: Record<string, string> = {};
let total = 0,
  size = 0;
for (const part of parts) {
  const { geometry, triangles } = encodeDetail(part);
  writeFileSync(dir + '/' + part.id + '.bin', geometry);
  manifest[part.id] = createHash('sha256').update(geometry).digest('hex').slice(0, 12);
  console.log(part.id, triangles, geometry.length);
  total += triangles;
  size += geometry.length;
}
writeFileSync(dir + '/index.json', JSON.stringify({ layout: signature, files: manifest }, null, 2) + '\n');
console.log('Total', total, 'triangles,', size, 'bytes');
