// Writes src/games/bubble-cannon/par.ts: Bubble Cannon level 6's frozen bank of twelve boards
// (docs/definitions/bubble-cannon-fewest-shots.md). Seeded boards of three shapes (a wall pocket only a bounce reaches,
// two necks each holding a bunch, and a mixed board with holes), four of each, each with a twelve-colour queue (every
// colour three times, shuffled). A board is kept only when it meets the bank's filter (`meetsPar`: well formed, the
// first load a colour, the 6° reference player finishing in 4–9 shots) and differs from those kept. Among the kept, boards
// where a player held to the same 6° floor and looking two shots ahead beats par are preferred, up to two per shape.
// Reproducible:
//   node scripts/bubble-cannon-par.mjs && npx prettier --write src/games/bubble-cannon/par.ts
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// logic.ts imports './par' without an extension (as Vite does); let Node find the .ts file.
registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith('.')) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});
const { Rng } = await import('../src/engine/random.ts');
const L = await import('../src/games/bubble-cannon/logic.ts');

const LETTER = { red: 'R', blue: 'B', yellow: 'Y', green: 'G' };
const INITIAL = { duck: 'd', bunny: 'b', cat: 'c', mouse: 'm', hen: 'h' };
const COLOURS = ['red', 'blue', 'yellow', 'green'];

const toRows = (b, rows) =>
  b.cells
    .slice(0, rows)
    .map((row) =>
      row.map((x) => (x ? LETTER[x.colour] + (x.friend ? INITIAL[x.friend] : '') : '.')).join(' '),
    );

/** A colour that often repeats a neighbour above or to the left, so groups form. */
function clumped(rng, b, r, c) {
  const near = L.neighbours(r, c)
    .filter((n) => n.r < r || (n.r === r && n.c < c))
    .map((n) => L.at(b, n))
    .filter(Boolean);
  if (near.length && rng.next() < 0.45) return rng.pick(near).colour;
  return rng.pick(COLOURS);
}

function placeFriends(rng, b, spots) {
  const kinds = rng.shuffle([...L.FRIENDS]).slice(0, 4);
  const picked = rng.shuffle([...spots]).slice(0, 4);
  if (picked.length < 4) return false;
  picked.forEach((x, i) => (b.cells[x.r][x.c] = { colour: L.at(b, x).colour, friend: kinds[i] }));
  return true;
}

function pocket(rng) {
  const b = L.emptyBoard();
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < L.rowLength(r); c++) b.cells[r][c] = { colour: clumped(rng, b, r, c) };
  const left = rng.next() < 0.5;
  const wall = (r) => (left ? 0 : L.rowLength(r) - 1);
  const inward = left ? 1 : -1;
  b.cells[3][wall(3)] = null;
  b.cells[2][wall(2)] = null;
  b.cells[2][wall(2) + inward] = null;
  // A short tail in row 4 under the middle.
  for (let c = 2; c < 5; c++)
    if (rng.next() < 0.6 && b.cells[3][c]) b.cells[4][c] = { colour: clumped(rng, b, 4, c) };
  const p = { r: 1, c: wall(1) };
  const spots = L.bubbles(b).filter((x) => x.r >= 2 && !(x.r === p.r && x.c === p.c));
  const kinds = rng.shuffle([...L.FRIENDS]).slice(0, 4);
  b.cells[1][p.c] = { colour: L.at(b, p).colour, friend: kinds[0] };
  const rest = rng.shuffle(spots).slice(0, 3);
  rest.forEach((x, i) => (b.cells[x.r][x.c] = { colour: L.at(b, x).colour, friend: kinds[i + 1] }));
  return b;
}

function bunch(rng) {
  const b = L.emptyBoard();
  for (let c = 0; c < L.rowLength(0); c++) b.cells[0][c] = { colour: clumped(rng, b, 0, c) };
  const u = rng.int(0, 2),
    v = rng.int(u + 3, 5);
  const necks = [u, v].map((c) => ({ r: 1, c }));
  const taken = [];
  const touches = (cell, cells) =>
    L.neighbours(cell.r, cell.c, L.ROWS).some((n) => cells.some((x) => x.r === n.r && x.c === n.c));
  for (const [i, neck] of necks.entries()) {
    const parents = L.neighbours(neck.r, neck.c).filter((n) => n.r === 0);
    b.cells[neck.r][neck.c] = { colour: L.at(b, rng.pick(parents)).colour };
    const mine = [];
    const ok = (cell) =>
      cell.r >= 2 &&
      cell.r <= 4 &&
      !L.at(b, cell) &&
      !touches(cell, [necks[1 - i], ...taken]) &&
      !mine.some((x) => x.r === cell.r && x.c === cell.c);
    let frontier = L.neighbours(neck.r, neck.c).filter(ok);
    const size = rng.int(4, 6);
    while (mine.length < size && frontier.length) {
      const next = rng.pick(frontier);
      mine.push(next);
      b.cells[next.r][next.c] = { colour: clumped(rng, b, next.r, next.c) };
      frontier = mine.flatMap((x) => L.neighbours(x.r, x.c, 4).filter(ok));
    }
    taken.push(neck, ...mine);
  }
  // A third, ordinary row-1 bubble or two between the necks.
  for (let c = u + 1; c < v; c++) if (rng.next() < 0.4) b.cells[1][c] = { colour: clumped(rng, b, 1, c) };
  const deep = L.bubbles(b).filter((x) => x.r >= 2);
  return placeFriends(rng, b, deep) ? b : null;
}

function mixed(rng) {
  const b = L.emptyBoard();
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < L.rowLength(r); c++)
      if (r < 2 || rng.next() > 0.12 * r) b.cells[r][c] = { colour: clumped(rng, b, r, c) };
  const held = L.anchored(b);
  for (const x of L.bubbles(b)) if (!held.has(x.r * 10 + x.c)) b.cells[x.r][x.c] = null;
  const spots = L.bubbles(b).filter((x) => x.r >= 2);
  return placeFriends(rng, b, spots) ? b : null;
}

/** Two shots ahead: each wide outcome, then the reference's next shot; the best pair's first aim. Held to the 6° floor. */
function lookaheadShots(e) {
  const queue = L.parQueue(e);
  let b = L.parseBoard(e.rows);
  let s = L.parStart(b, queue);
  const value = (shot) => shot.friendsDown.length * 1e6 + (shot.popped.length + shot.dropped.length) * 100;
  for (let n = 1; n <= L.PAR_CAP; n++) {
    let best = null;
    for (const o of L.wideOutcomes(b, s.load)) {
      let v = value(o.shot);
      if (L.friendsOn(o.shot.board).length) {
        const t = L.parStep(o.shot.board, queue, s);
        const a = L.parAim(o.shot.board, t.load);
        if (a !== null) v += value(L.shoot(o.shot.board, t.load, a));
      } else v += 1e9;
      if (!best || v > best.v) best = { v, o };
    }
    if (!best) return null;
    b = best.o.shot.board;
    if (!L.friendsOn(b).length) return n;
    s = L.parStep(b, queue, s);
  }
  return null;
}

const SHAPES = { pocket, bunch, mixed };
const kept = [];
const seen = new Set();
for (const [name, make] of Object.entries(SHAPES)) {
  const found = [];
  const rng = new Rng(name === 'pocket' ? 601 : name === 'bunch' ? 602 : 603);
  for (let tries = 0; tries < 20000 && found.length < 80; tries++) {
    const b = make(rng);
    if (!b) continue;
    const rows = toRows(b, 5);
    while (rows.length && rows[rows.length - 1].split(' ').every((t) => t === '.')) rows.pop();
    const queue = rng
      .shuffle(COLOURS.flatMap((k) => [k, k, k]))
      .map((k) => LETTER[k])
      .join('');
    const e = { rows, queue };
    const id = rows.join('/');
    if (seen.has(id) || !L.meetsPar(e)) continue;
    seen.add(id);
    const par = L.parShots(e);
    const ahead = lookaheadShots(e);
    found.push({ e, par, beat: ahead !== null && ahead < par, shape: name });
  }
  // Prefer the richer boards: highest par first, beatable ones up to two.
  found.sort((u, v) => v.par - u.par);
  const hist = {};
  for (const f of found) hist[f.par] = (hist[f.par] ?? 0) + 1;
  console.log(name, JSON.stringify(hist));
  const beaten = found.filter((f) => f.beat).slice(0, 2);
  const rest = found.filter((f) => !beaten.includes(f));
  // The others from the richest two fifths, spread so the bank is not all one number.
  const need = 4 - beaten.length;
  const pick = [
    ...beaten,
    ...Array.from({ length: need }, (_, i) => rest[Math.floor(((i + 0.5) * rest.length * 0.4) / need)]),
  ];
  console.log(
    `${name}: ${found.length} passed, ${found.filter((f) => f.beat).length} beatable; kept pars ${pick.map((f) => f.par + (f.beat ? '*' : '')).join(' ')}`,
  );
  kept.push(...pick);
}

const body = kept
  .map(
    (f) =>
      `    {\n      // ${f.shape}, par ${f.par}${f.beat ? ', beatable looking two shots ahead' : ''}\n      rows: [\n${f.e.rows.map((r) => `        '${r}',`).join('\n')}\n      ],\n      queue: '${f.e.queue}',\n    },`,
  )
  .join('\n');
writeFileSync(
  new URL('../src/games/bubble-cannon/par.ts', import.meta.url),
  `import type { ParEntry } from './logic';

/**
 * Bubble Cannon level 6's frozen bank (docs/definitions/bubble-cannon-fewest-shots.md): twelve boards in \`parseBoard\`'s
 * text form, each with the twelve-colour queue the cannon loads from. Written by scripts/bubble-cannon-par.mjs; par is
 * worked out from these by \`parShots\`, never typed in. Bump \`version\` when a change to the model moves a par.
 */
export const PAR_BANK: { version: number; boards: ParEntry[] } = {
  version: 1,
  boards: [
${body}
  ],
};
`,
);
console.log(`wrote ${kept.length} boards`);
