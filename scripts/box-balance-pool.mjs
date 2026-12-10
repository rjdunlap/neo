// Writes src/games/box-balance/pool.ts: Box Balance's prebuilt pools, level 4 (48 three-seesaw cases) and level 5
// (48 two-seesaw cases that need Double; docs/definitions/box-balance-double.md) and level 6 (48 four-seesaw cases;
// docs/definitions/box-balance-6.md).
// Reproducible: node scripts/box-balance-pool.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
});
try {
  const { Rng } = await server.ssrLoadModule('/src/engine/random.ts');
  const {
    drawCase,
    fewest,
    LEVEL_6_GRAPH,
    maxReachablePiles,
    needsDouble,
    optionsFor,
    positionKey,
    ROWS,
    searchStops,
    shapeProblems,
    start,
  } = await server.ssrLoadModule('/src/games/box-balance/logic.ts');

  const TARGET = 48;
  const SEED = 20261203;
  const rng = new Rng(SEED);
  const row = ROWS[4];
  const seen = new Set();
  const cases = [];
  let draws = 0;

  while (cases.length < TARGET) {
    draws++;
    const c = drawCase(4, rng);
    if (shapeProblems(4, c).length) continue;
    const f = fewest(c, row.max);
    if (f === null || f < row.min) continue;
    const most = maxReachablePiles(c);
    if (most === null || most > 3) continue;
    const key = `${c.weights.join(',')}:${positionKey(start(c))}`;
    if (seen.has(key)) continue;
    seen.add(key);
    cases.push(c);
  }

  const stops4 = searchStops.count;

  const SEED_5 = 20261206;
  const rng5 = new Rng(SEED_5);
  const seen5 = new Set();
  const cases5 = [];
  let draws5 = 0;
  while (cases5.length < TARGET) {
    draws5++;
    const c = drawCase(3, rng5);
    if (needsDouble(c) === null) continue;
    const most = maxReachablePiles(c, undefined, optionsFor(5));
    if (most === null || most > 3) continue;
    const key = `${c.weights.join(',')}:${positionKey(start(c))}`;
    if (seen5.has(key)) continue;
    seen5.add(key);
    cases5.push(c);
  }

  const SEED_6 = 20261210;
  const rng6 = new Rng(SEED_6);
  const row6 = ROWS[6];
  const seen6 = new Set();
  const cases6 = [];
  let draws6 = 0;
  const stops6Before = searchStops.count;
  while (cases6.length < TARGET) {
    draws6++;
    const c = drawCase(6, rng6);
    if (shapeProblems(6, c).length) continue;
    const f = fewest(c, row6.max, optionsFor(6));
    if (f === null || f < row6.min) continue;
    const most = maxReachablePiles(c, LEVEL_6_GRAPH, optionsFor(6));
    if (most === null || most > 3) continue;
    const key = `${c.weights.join(',')}:${positionKey(start(c))}`;
    if (seen6.has(key)) continue;
    seen6.add(key);
    cases6.push(c);
  }
  const stops6 = searchStops.count - stops6Before;

  const list = (cs) => cs.map((c) => `  ${JSON.stringify(c)},`).join('\n');
  writeFileSync(
    new URL('../src/games/box-balance/pool.ts', import.meta.url),
    `import type { Case } from './logic';

// Written by scripts/box-balance-pool.mjs (seed ${SEED}, ${draws} draws, ${stops4} search stops); do not edit by hand.
// Every case passes shapeProblems(4), has fewest in 6–8, and never puts more than three piles on a tray in any reachable position.
export const LEVEL_4_POOL: readonly Case[] = [
${list(cases)}
];

// Written by scripts/box-balance-pool.mjs (seed ${SEED_5}, ${draws5} draws); do not edit by hand.
// Every case passes shapeProblems(3), has no finish without Double (limits lifted, depth 14), has fewest with Double in
// 6–9, and never puts more than three piles on a tray in any reachable position with Double.
export const LEVEL_5_POOL: readonly Case[] = [
${list(cases5)}
];

// Written by scripts/box-balance-pool.mjs (seed ${SEED_6}, ${draws6} draws, ${stops6} search stops while drawing); do not
// edit by hand. Every case passes shapeProblems(6), has fewest in 8–10 with Double off, and has a reachable graph of at
// most ${LEVEL_6_GRAPH} positions that never puts more than three piles on a tray.
export const LEVEL_6_POOL: readonly Case[] = [
${list(cases6)}
];
`,
  );
  console.log(
    `Wrote ${cases.length} level 4 cases from ${draws} draws, ${cases5.length} level 5 cases from ${draws5} draws and ${cases6.length} level 6 cases from ${draws6} draws.`,
  );
} finally {
  await server.close();
}
