// Writes src/games/box-balance/pool.ts: Box Balance's level 4 prebuilt pool (at least 40 three-seesaw cases).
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
  const { drawCase, fewest, maxReachablePiles, positionKey, ROWS, searchStops, shapeProblems, start } =
    await server.ssrLoadModule('/src/games/box-balance/logic.ts');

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

  const lines = cases.map((c) => `  ${JSON.stringify(c)},`).join('\n');
  writeFileSync(
    new URL('../src/games/box-balance/pool.ts', import.meta.url),
    `import type { Case } from './logic';

// Written by scripts/box-balance-pool.mjs (seed ${SEED}, ${draws} draws, ${searchStops.count} search stops); do not edit by hand.
// Every case passes shapeProblems(4), has fewest in 6–8, and never puts more than three piles on a tray in any reachable position.
export const LEVEL_4_POOL: readonly Case[] = [
${lines}
];
`,
  );
  console.log(`Wrote ${cases.length} level 4 cases from ${draws} draws (${searchStops.count} search stops).`);
} finally {
  await server.close();
}
