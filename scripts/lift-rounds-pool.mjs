// Rebuild Lift Rounds' pools (levels 3, 5 and 6) with node scripts/lift-rounds-pool.mjs.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { createServer } from 'vite';

const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});
try {
  const { Rng } = await server.ssrLoadModule('/src/engine/random.ts');
  const { drawCase, valid } = await server.ssrLoadModule('/src/games/lift-rounds/logic.ts');
  const key = (entry) =>
    `${entry.starts ?? ''}:` +
    entry.riders
      .map(({ from, to }) => `${from}>${to}`)
      .sort()
      .join(',');
  /** Up to `target` distinct valid cases for a level, drawn from its own seed. */
  const pool = (level, seed, target, draws) => {
    const rng = new Rng(seed);
    const cases = new Map();
    for (let draw = 0; cases.size < target && draw < draws; draw++) {
      const entry = drawCase(level, rng);
      if (valid(level, entry) && !cases.has(key(entry))) cases.set(key(entry), entry);
    }
    if (cases.size < target) throw new Error(`Only found ${cases.size} of ${target} level ${level} cases`);
    return [...cases.values()].map((entry) => `  ${JSON.stringify(entry)},`).join('\n');
  };
  const seed3 = 20261203;
  const seed5 = 20261210;
  const seed6 = 202612106;
  const target = 48;
  const lines3 = pool(3, seed3, target, 10_000);
  const lines5 = pool(5, seed5, target, 200_000);

  const lines6 = pool(6, seed6, target, 80_000);

  const filepath = fileURLToPath(new URL('../src/games/lift-rounds/pool.ts', import.meta.url));
  const source = `import type { Case } from './logic';

// Written by scripts/lift-rounds-pool.mjs with seed ${seed3}.
export const LEVEL_3_POOL: readonly Case[] = [
${lines3}
];

// Level 5, Step off to wait: written by the same script with seed ${seed5}.
export const LEVEL_5_POOL: readonly Case[] = [
${lines5}
];

// Level 6, Two lifts: written by the same script with seed ${seed6}.
export const LEVEL_6_POOL: readonly Case[] = [
${lines6}
];
`;
  writeFileSync(filepath, await format(source, { ...(await resolveConfig(filepath)), filepath }));
  console.log(`Wrote ${target} level 3 cases, ${target} level 5 cases and ${target} level 6 cases.`);
} finally {
  await server.close();
}
