import { readFileSync as read } from 'node:fs';
import { createHash } from 'node:crypto';
import { organPieces } from '../src/model/organs.ts';
import { hraSources } from '../src/model/hraSources.ts';
import { parts } from '../src/model/catalog.ts';
import { materials, tissue } from '../src/model/materials.ts';
import { vesselFiles } from './vessel-files.ts';

export const signature = createHash('sha256')
  .update(
    JSON.stringify([
      'ranges-v1',
      vesselFiles,
      createHash('sha256').update(read('scripts/hra.ts')).digest('hex'),
      Object.values(hraSources).map((s) => s.sha256),
      Object.values(organPieces).map(({ source, nodes, finish }) => [source, nodes, finish]),
      createHash('sha256').update(read('scripts/paths.ts')).update(read('src/model/levels.ts')).digest('hex'),
      parts.map(({ id, sources, finish }) => [id, sources, sources.map((s) => tissue(s, finish))]),
      Object.keys(materials),
    ]),
  )
  .digest('hex');
