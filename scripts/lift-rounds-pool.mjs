// Rebuild Lift Rounds' pool of six-rider cases with node scripts/lift-rounds-pool.mjs.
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
  const seed = 20261203;
  const rng = new Rng(seed);
  const target = 48;
  const cases = new Map();

  for (let draw = 0; cases.size < target && draw < 10_000; draw++) {
    const entry = drawCase(3, rng);
    if (!valid(3, entry)) continue;
    const key = entry.riders
      .map(({ from, to }) => `${from}>${to}`)
      .sort()
      .join(',');
    if (!cases.has(key)) cases.set(key, entry);
  }
  if (cases.size < target) throw new Error(`Only found ${cases.size} of ${target} level 3 cases`);

  const lines = [...cases.values()].map((entry) => `  ${JSON.stringify(entry)},`).join('\n');
  const filepath = fileURLToPath(new URL('../src/games/lift-rounds/pool.ts', import.meta.url));
  const source = `import type { Case } from './logic';

// Written by scripts/lift-rounds-pool.mjs with seed ${seed}.
export const LEVEL_3_POOL: readonly Case[] = [
${lines}
];
`;
  writeFileSync(filepath, await format(source, { ...(await resolveConfig(filepath)), filepath }));
  console.log(`Wrote ${cases.size} level 3 cases.`);
} finally {
  await server.close();
}
