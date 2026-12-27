import { createHash } from 'node:crypto';
import { parts } from '../src/model/catalog.ts';
import { materials, tissue } from '../src/model/materials.ts';
import { vesselFiles } from './vessel-files.ts';

export const signature = createHash('sha256')
  .update(
    JSON.stringify([
      'ranges-v1',
      vesselFiles,
      'atlas-paths-v1',
      parts.map(({ id, sources, finish }) => [id, sources, sources.map((s) => tissue(s, finish))]),
      Object.keys(materials),
    ]),
  )
  .digest('hex');
