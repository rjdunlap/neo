import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { UPRIGHT_VIEWS } from '../upright-check';
import {
  AUTHORED_1,
  AUTHORED_2,
  AUTHORED_3,
  AUTHORED_4,
  AUTHORED_5,
  AUTHORED_6,
  AUTHORED_7,
  BAND_LEVELS,
  ISLAND,
  besideIsland,
  islandBoat,
  islandSea,
  isLand,
  parseSea,
  sideOf,
  BOAT,
  CHECK,
  COAST,
  PATCH_CARD,
  PatchTurn,
  blind,
  confusedBy,
  contradictedBy,
  decides,
  decidingPair,
  filled,
  fits,
  fitsReturn,
  inPatch,
  landings,
  patchCase,
  patchCells,
  patchRound,
  planCase,
  planReturns,
  shownSea,
  traceShown,
  validCase,
  MAX_PATH,
  MIN_CELL,
  PLANS,
  Turn,
  beachesFor,
  boatsFor,
  cellAt,
  cellCentre,
  cornerButtons,
  drift,
  driftFrom,
  driftLayout,
  nextStep,
  overlaps,
  petCorner,
  predict,
  predictRound,
  predictSea,
  randomSea,
  sendRound,
  sideways,
  tally,
  targetsOf,
  traceAhead,
  turnWind,
  validSea,
  windSea,
  type Beach,
  type Box,
  type Cell,
  type Sea,
} from './logic';

const seeds = Array.from({ length: 300 }, (_, i) => i + 1);
const views = [
  computeView(1024, 768),
  computeView(768, 1024),
  computeView(844, 390),
  computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
];
const [P1, P2] = PLANS;
const cellsOf = (sea: Sea): Cell[] => sea.cells.flatMap((row, r) => row.map((_, c) => ({ r, c })));
const pathStr = (p: Cell[]) => p.map((x) => `(${x.r},${x.c})`).join(' ');
const facing = (sea: Sea) => sea.cells.some((row) => row.some((d, c) => d === 'e' && row[c + 1] === 'w'));
const sameSea = (a: Sea, b: Sea) => JSON.stringify(a) === JSON.stringify(b);

function expectSound(sea: Sea) {
  expect(validSea(sea)).toBe(true);
  expect(facing(sea)).toBe(false);
  for (const cell of cellsOf(sea)) expect(driftFrom(sea, cell).path.length).toBeLessThanOrEqual(MAX_PATH);
}

function expectNoCrossing(sea: Sea, boats: readonly number[]) {
  // Island landings are not on the coast, so they are left out of the coast order.
  const ranks = boats.flatMap((b) => {
    const beach = drift(sea, b).beach;
    return beach === 'I' ? [] : [COAST[beach]];
  });
  for (let i = 1; i < ranks.length; i++) expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]);
}

const nonOverlap = (L: ReturnType<typeof driftLayout>, view: ReturnType<typeof computeView>) => {
  const all = targetsOf(L!);
  const keep: Box[] = [...cornerButtons(view), petCorner(view)];
  for (let i = 0; i < all.length; i++) {
    const b = all[i];
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.w).toBeLessThanOrEqual(view.w);
    expect(b.y + b.h).toBeLessThanOrEqual(view.h);
    for (const k of keep) expect(overlaps(b, k)).toBe(false);
    for (let j = i + 1; j < all.length; j++) expect(overlaps(b, all[j])).toBe(false);
  }
};

describe('finite drifts', () => {
  it('authored seas are valid', () => {
    expectSound(AUTHORED_1);
    expectSound(AUTHORED_2);
  });
  it('generated seas are valid over 300 seeds', () => {
    for (const seed of seeds) {
      expectSound(predictSea(new Rng(seed)));
      for (const q of sendRound(new Rng(seed), false)) expectSound(q.sea);
    }
  });
});

describe('authored seas', () => {
  it('level 1 paths and beaches', () => {
    const want: [number, string, Beach][] = [
      [0, '(0,0) (1,0) (1,1) (2,1) (3,1) (3,0)', 'W'],
      [2, '(0,2) (1,2) (2,2) (2,3) (2,4) (3,4)', 'S'],
      [4, '(0,4) (0,3) (1,3) (1,4)', 'E'],
    ];
    for (const [col, path, beach] of want) {
      const d = drift(AUTHORED_1, col);
      expect(pathStr(d.path)).toBe(path);
      expect(d.beach).toBe(beach);
    }
  });
  it('level 2 paths and beaches', () => {
    const want: [number, string, Beach][] = [
      [1, '(0,1) (1,1) (2,1) (2,2) (3,2) (3,1)', 'SW'],
      [3, '(0,3) (0,2) (0,1) (1,1) (2,1) (2,2) (3,2) (3,1)', 'SW'],
      [5, '(0,5) (1,5) (2,5)', 'E'],
    ];
    for (const [col, path, beach] of want) {
      const d = drift(AUTHORED_2, col);
      expect(pathStr(d.path)).toBe(path);
      expect(d.beach).toBe(beach);
    }
    expect(boatsFor(AUTHORED_2, [1, 3, 5], 'SW')).toEqual([1, 3]);
  });
});

describe('no crossing', () => {
  it('generated seas land boats left to right in coast order', () => {
    for (const seed of seeds) {
      expectNoCrossing(predictSea(new Rng(seed)), P1.boats);
      for (const q of sendRound(new Rng(seed), false)) expectNoCrossing(q.sea, P2.boats);
    }
    expectNoCrossing(AUTHORED_1, P1.boats);
    expectNoCrossing(AUTHORED_2, P2.boats);
  });
  it('holds for every valid random sea, filtered or not', () => {
    let checked = 0;
    for (const seed of seeds) {
      for (const plan of PLANS) {
        for (let k = 0; k < 20; k++) {
          const sea = randomSea(new Rng(seed * 100 + k), plan.cols, plan.rows, plan.split);
          if (!validSea(sea, plan.maxPath)) continue;
          expectNoCrossing(sea, plan.boats);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});

describe('level 1 rounds', () => {
  it('the first round is the authored sea', () => {
    expect(predictRound(new Rng(1), true)).toBe(AUTHORED_1);
  });
  it('seeded seas meet the round conditions', () => {
    for (const seed of seeds) {
      const sea = predictSea(new Rng(seed));
      expect(sea.cols).toBe(5);
      expect(sea.rows).toBe(4);
      const ds = P1.boats.map((b) => drift(sea, b));
      expect(new Set(ds.map((d) => d.beach)).size).toBeGreaterThanOrEqual(2);
      for (const d of ds) expect(d.path.length).toBeGreaterThanOrEqual(3);
      expect(ds.some((d) => sideways(sea, d) >= 2)).toBe(true);
      expect(sameSea(sea, predictSea(new Rng(seed)))).toBe(true);
      expect(sameSea(predictRound(new Rng(seed), false), sea)).toBe(true);
    }
  });
  it('predict accepts only the real beach', () => {
    for (const col of P1.boats) {
      const real = drift(AUTHORED_1, col).beach;
      for (const b of beachesFor(false)) expect(predict(AUTHORED_1, col, b)).toBe(b === real);
    }
  });
});

describe('level 2 requests', () => {
  it('every request has a right and a wrong boat; the first is authored', () => {
    for (const seed of seeds) {
      const round = sendRound(new Rng(seed), true);
      expect(round).toHaveLength(3);
      expect(round[0].sea).toBe(AUTHORED_2);
      expect(round[0].ask).toBe('SW');
      for (const q of [...round, ...sendRound(new Rng(seed), false)]) {
        const right = boatsFor(q.sea, P2.boats, q.ask);
        expect(right.length).toBeGreaterThanOrEqual(1);
        expect(right.length).toBeLessThan(P2.boats.length);
        for (const b of right) expect(drift(q.sea, b).beach).toBe(q.ask);
      }
    }
  });
  it('every round has a request with two right boats', () => {
    for (const seed of seeds) {
      for (const authored of [true, false]) {
        const round = sendRound(new Rng(seed), authored);
        expect(round.some((q) => boatsFor(q.sea, P2.boats, q.ask).length >= 2)).toBe(true);
      }
    }
  });
  it('the same seed gives the same round', () => {
    for (const seed of seeds) {
      for (const authored of [true, false]) {
        expect(JSON.stringify(sendRound(new Rng(seed), authored))).toBe(
          JSON.stringify(sendRound(new Rng(seed), authored)),
        );
      }
    }
  });
});

describe('accounting', () => {
  it('a free choice never counts', () => {
    const t = new Turn();
    for (let i = 0; i < 5; i++) expect(t.choose(false, true).counted).toBe(false);
    expect(tally([t])).toEqual({ misses: 0, hints: 0 });
    expect(t.glow).toBe(false);
  });
  it('counted wrongs count one each; two misses give one hint; a third adds none', () => {
    const t = new Turn();
    expect(t.choose(false)).toEqual({ counted: true, glow: false });
    expect(tally([t])).toEqual({ misses: 1, hints: 0 });
    expect(t.choose(false)).toEqual({ counted: true, glow: true });
    expect(tally([t])).toEqual({ misses: 2, hints: 1 });
    t.choose(false);
    expect(tally([t])).toEqual({ misses: 3, hints: 1 });
  });
  it('asking after the glow, or before it, is still one hint', () => {
    const a = new Turn();
    a.choose(false);
    a.choose(false);
    a.ask();
    expect(tally([a]).hints).toBe(1);
    const b = new Turn();
    b.ask();
    b.choose(false);
    b.choose(false);
    expect(tally([b])).toEqual({ misses: 2, hints: 1 });
  });
  it('misses never block the right answer; later choices count nothing', () => {
    const t = new Turn();
    t.choose(false);
    t.choose(false);
    t.choose(false);
    expect(t.choose(true).counted).toBe(false);
    expect(t.done).toBe(true);
    expect(t.choose(false).counted).toBe(false);
    t.ask();
    expect(tally([t])).toEqual({ misses: 3, hints: 1 });
  });
  it('tally sums across turns', () => {
    const a = new Turn();
    const b = new Turn();
    a.choose(false);
    b.ask();
    expect(tally([a, b, new Turn()])).toEqual({ misses: 1, hints: 1 });
  });
});

describe('hints lead somewhere', () => {
  it('a drift ends where nextStep leaves the sea, on the predicted beach', () => {
    const seas: [Sea, readonly number[]][] = [
      [AUTHORED_1, P1.boats],
      [AUTHORED_2, P2.boats],
    ];
    for (const seed of seeds) {
      seas.push([predictSea(new Rng(seed)), P1.boats]);
      for (const q of sendRound(new Rng(seed), false)) seas.push([q.sea, P2.boats]);
    }
    for (const [sea, boats] of seas) {
      for (const col of boats) {
        const d = drift(sea, col);
        const last = d.path[d.path.length - 1];
        expect(nextStep(sea, last).next).toBeNull();
        expect(predict(sea, col, d.beach)).toBe(true);
        for (let i = 0; i + 1 < d.path.length; i++)
          expect(nextStep(sea, d.path[i]).next).toEqual(d.path[i + 1]);
      }
    }
  });
  it('traceAhead follows nextStep for at most three cells', () => {
    for (const seed of seeds) {
      const sea = predictSea(new Rng(seed));
      for (const cell of cellsOf(sea)) {
        for (const ahead of [2, 3]) {
          const t = traceAhead(sea, cell, ahead);
          expect(t.length).toBeLessThanOrEqual(ahead + 1);
          expect(t[0]).toEqual(cell);
          for (let i = 0; i + 1 < t.length; i++) expect(nextStep(sea, t[i]).next).toEqual(t[i + 1]);
        }
        expect(traceAhead(sea, cell).length).toBeLessThanOrEqual(3);
      }
    }
  });
  it('the first of boatsFor is a right boat for each level 2 request', () => {
    for (const seed of seeds) {
      for (const q of sendRound(new Rng(seed), true)) {
        const first = boatsFor(q.sea, P2.boats, q.ask)[0];
        expect(first).toBeDefined();
        expect(drift(q.sea, first).beach).toBe(q.ask);
      }
    }
  });
});

describe('layout', () => {
  for (const level of [1, 2]) {
    it(`level ${level} fits all four views with big targets`, () => {
      for (const view of views) {
        const L = driftLayout(view, level);
        expect(L).not.toBeNull();
        expect(L!.cell).toBeGreaterThanOrEqual(MIN_CELL);
        for (const b of L!.boats) {
          expect(b.w).toBeGreaterThanOrEqual(110);
          expect(b.h).toBeGreaterThanOrEqual(110);
        }
        for (const b of Object.values(L!.beaches)) {
          expect(b.w).toBeGreaterThanOrEqual(110);
          expect(b.h).toBeGreaterThanOrEqual(110);
        }
        expect(L!.boats).toHaveLength(3);
        expect(Object.keys(L!.beaches).sort()).toEqual([...beachesFor(level === 2)].sort());
        nonOverlap(L, view);
      }
    });
    it(`level ${level} cellAt round-trips cellCentre`, () => {
      const plan = PLANS[level - 1];
      for (const view of views) {
        const L = driftLayout(view, level)!;
        for (let r = 0; r < plan.rows; r++) {
          for (let c = 0; c < plan.cols; c++) {
            const p = cellCentre(L, { r, c });
            expect(cellAt(L, plan, p.x, p.y)).toEqual({ r, c });
          }
        }
      }
    });
  }
});

describe('level 3: the fogged patch', () => {
  const A = AUTHORED_3;
  const caseSeeds = seeds;
  const cases = caseSeeds.map((seed) => patchCase(new Rng(seed)));
  const isAuthored = (pc: typeof A) => pc.sea === A.sea;

  it('the authored case: A fits, B and C are ruled out by the right cards', () => {
    expect(A.options).toEqual([
      ['e', 's', 's', 'e'],
      ['e', 's', 'e', 'e'],
      ['e', 's', 's', 'w'],
    ]);
    expect(A.answer).toBe(0);
    expect(fits(A, 0)).toBe(true);
    const b = contradictedBy(A, 1)!;
    expect(b.card).toBe(1);
    expect(b.beach).toBe('SE');
    expect(pathStr(b.path)).toContain('(2,2) (2,3) (2,4) (3,4)');
    const c = contradictedBy(A, 2)!;
    expect(c.card).toBe(2);
    expect(c.beach).toBe('SW');
    expect(validCase(A)).toBe(true);
  });
  it('patchRound(authored) shuffles the options but keeps the answer on A', () => {
    const orders = new Set<string>();
    for (const seed of seeds) {
      const pc = patchRound(new Rng(seed), true);
      expect(pc.options).toHaveLength(3);
      expect(pc.options[pc.answer]).toEqual(A.options[0]);
      expect(validCase(pc)).toBe(true);
      expect(fits(pc, pc.answer)).toBe(true);
      orders.add(pc.options.map((o) => o.join('')).join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('generated cases keep every guarantee over 300 seeds', () => {
    const plan = PLANS[2];
    cases.forEach((pc, k) => {
      expect(validCase(pc), `seed ${caseSeeds[k]}`).toBe(true);
      expect(pc.options.filter((_, i) => fits(pc, i))).toHaveLength(1);
      pc.options.forEach((_, i) => {
        if (i !== pc.answer) expect(contradictedBy(pc, i)).not.toBeNull();
        expect(validSea(filled(pc.sea, pc.at, pc.options[i]))).toBe(true);
      });
      expect(pc.at.r).toBe(1);
      for (const ret of pc.returns) {
        expect(drift(pc.sea, ret.col).path.some((p) => inPatch(pc.at, p))).toBe(true);
        expect(pc.options.filter((_, i) => fitsReturn(pc, i, ret)).length).toBeGreaterThanOrEqual(2);
      }
      for (let i = 1; i < pc.returns.length; i++)
        expect(pc.returns[i].col - pc.returns[i - 1].col).toBeGreaterThanOrEqual(2);
      expect(pc.sea.cols).toBe(plan.cols);
    });
  });
  it('falls back to the authored case rarely, and both 2 and 3 returns occur', () => {
    const fallbacks = cases.filter(isAuthored).length;
    console.log(`level 3 fallbacks to AUTHORED_3 over ${cases.length} seeds: ${fallbacks}`);
    expect(fallbacks).toBeLessThanOrEqual(3);
    const counts = new Set(cases.map((pc) => pc.returns.length));
    expect(counts.has(2)).toBe(true);
    expect(counts.has(3)).toBe(true);
  });
  it('the same seed gives the same case', () => {
    for (const seed of seeds.slice(0, 60)) expect(patchCase(new Rng(seed))).toEqual(patchCase(new Rng(seed)));
  });

  it('the fog leaks nothing', () => {
    for (const pc of [A, ...cases]) {
      const shown = shownSea(pc, null);
      expect(shown.fog).toEqual(patchCells(pc.at));
      expect(shown.fog).toHaveLength(4);
      for (const f of shown.fog) expect(shown.sea.cells[f.r][f.c]).toBe('s');
      for (const cell of cellsOf(pc.sea)) {
        if (!inPatch(pc.at, cell)) expect(shown.sea.cells[cell.r][cell.c]).toBe(pc.sea.cells[cell.r][cell.c]);
        const t = traceShown(shown, cell);
        if (inPatch(pc.at, cell)) expect(t).toEqual([]);
        for (const p of t) expect(inPatch(pc.at, p)).toBe(false);
      }
      pc.options.forEach((o, i) => {
        const s = shownSea(pc, i);
        expect(s.fog).toEqual([]);
        expect(s.sea).toEqual(filled(pc.sea, pc.at, o));
      });
    }
  });
  it('the fogged shown sea does not vary with the true patch', () => {
    for (const pc of cases.slice(0, 50)) {
      const other = {
        ...pc,
        sea: filled(
          pc.sea,
          pc.at,
          pc.options.find((_, i) => i !== pc.answer)!,
        ),
      };
      expect(shownSea(other, null)).toEqual(shownSea(pc, null));
    }
  });

  it('PatchTurn: a contradicted patch is one miss, rechecking counts nothing', () => {
    const t = new PatchTurn();
    expect(t.check(1, false).counted).toBe(true);
    expect(t.check(1, false).counted).toBe(false);
    expect(t.check(1, false).counted).toBe(false);
    expect(t.misses).toBe(1);
    expect(t.glow).toBe(false);
    expect(t.hinted).toBe(false);
  });
  it('PatchTurn: two different wrong patches glow with exactly one hint', () => {
    const t = new PatchTurn();
    t.check(1, false);
    const r = t.check(2, false);
    expect(r.glow).toBe(true);
    expect(t.misses).toBe(2);
    expect(tally([t])).toEqual({ misses: 2, hints: 1 });
    t.ask();
    t.check(1, false);
    expect(tally([t])).toEqual({ misses: 2, hints: 1 });
    t.check(0, true);
    expect(t.done).toBe(true);
  });
  it('PatchTurn: B, B, B never glows; a right check after misses finishes', () => {
    const t = new PatchTurn();
    for (let i = 0; i < 3; i++) t.check(1, false);
    expect(t.glow).toBe(false);
    expect(t.hinted).toBe(false);
    t.check(0, true);
    expect(t.done).toBe(true);
    expect(tally([t])).toEqual({ misses: 1, hints: 0 });
  });

  it('every wrong option names a card whose return really lands elsewhere', () => {
    for (const pc of [A, ...cases]) {
      pc.options.forEach((o, i) => {
        if (i === pc.answer) return void expect(contradictedBy(pc, i)).toBeNull();
        const c = contradictedBy(pc, i)!;
        expect(c).not.toBeNull();
        const ret = pc.returns[c.card - 1];
        expect(ret).toBeDefined();
        const d = drift(filled(pc.sea, pc.at, o), ret.col);
        expect(d.beach).not.toBe(ret.beach);
        expect(c.beach).toBe(d.beach);
        expect(c.path).toEqual(d.path);
        // Cards before it fit.
        for (let k = 0; k < c.card - 1; k++)
          expect(drift(filled(pc.sea, pc.at, o), pc.returns[k].col).beach).toBe(pc.returns[k].beach);
      });
    }
  });

  it('layout: three big patch cards and Check fit every view for every boat set', () => {
    const sets = [
      [1, 4],
      [0, 2, 4],
      [1, 3, 5],
      [0, 5],
      [0, 2, 5],
      [0, 3, 5],
      [0, 3],
    ];
    for (const view of views) {
      for (const boats of sets) {
        const L = driftLayout(view, 3, boats);
        expect(L, `${view.w}x${view.h} ${boats}`).not.toBeNull();
        expect(L!.cell).toBeGreaterThanOrEqual(MIN_CELL);
        expect(L!.boats).toHaveLength(boats.length);
        expect(L!.cards).toHaveLength(3);
        for (const b of L!.cards) {
          expect(b.w).toBeGreaterThanOrEqual(PATCH_CARD);
          expect(b.h).toBeGreaterThanOrEqual(PATCH_CARD);
        }
        expect(L!.check!.w).toBeGreaterThanOrEqual(CHECK);
        expect(L!.check!.h).toBeGreaterThanOrEqual(CHECK);
        expect(Object.keys(L!.beaches).sort()).toEqual([...beachesFor(true)].sort());
        nonOverlap(L, view);
      }
    }
  });
});

describe('level 4: fewest cards', () => {
  const pairs: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  const cases = seeds.map((seed) => planCase(new Rng(seed)));

  it('puts level 4 on the grown-up ladder and keeps it out of school', () => {
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'school'))).not.toContain(4);
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'grownup'))).toEqual([3, 4, 7]);
  });

  it('the authored puzzle separates A, B and C only with boats 1 and 2', () => {
    const A = AUTHORED_4;
    expect(A.at).toEqual({ r: 1, c: 1 });
    expect(A.boats).toEqual([0, 2, 4]);
    expect(A.options).toEqual([
      ['s', 'w', 's', 'w'],
      ['s', 'e', 's', 's'],
      ['e', 'e', 's', 'w'],
    ]);
    expect(A.answer).toBe(0);
    expect(A.options.map((_, i) => landings(A, i))).toEqual([
      ['SW', 'SW', 'SE'],
      ['SW', 'SE', 'SE'],
      ['SE', 'SE', 'SE'],
    ]);
    expect(decidingPair(A)).toEqual([0, 2]);
    expect(decides(A, [0, 2])).toBe(true);
    expect(decides(A, [2, 0])).toBe(true);
    expect(decides(A, [0, 4])).toBe(false);
    expect(decides(A, [2, 4])).toBe(false);
    for (const pair of [[], [0], [0, 0], [0, 3], [0, 2, 4]]) expect(decides(A, pair)).toBe(false);
    expect(confusedBy(A, [0, 2])).toBeUndefined();
    expect(confusedBy(A, [0, 4])).toEqual([0, 1]);
    expect(confusedBy(A, [2, 4])).toEqual([1, 2]);
    expect(A.boats.map((boat) => blind(A, boat))).toEqual([false, false, true]);

    const returns = planReturns(A, [0, 2]);
    expect(returns).toEqual([
      { col: 0, beach: 'SW' },
      { col: 2, beach: 'SW' },
    ]);
    expect(planReturns(A, [2, 0])).toEqual(returns);
    const read = { ...A, returns };
    expect(fits(read, 0)).toBe(true);
    expect(contradictedBy(read, 1)?.card).toBe(2);
    expect(contradictedBy(read, 2)?.card).toBe(1);
  });

  it('the first round shuffles the authored options without moving the fog, boats or solution', () => {
    const orders = new Set<string>();
    for (const seed of seeds.slice(0, 30)) {
      const pc = planCase(new Rng(seed), true);
      expect(pc.sea).toEqual(AUTHORED_4.sea);
      expect(pc.at).toEqual(AUTHORED_4.at);
      expect(pc.boats).toEqual(AUTHORED_4.boats);
      expect(pc.options).toHaveLength(3);
      expect(pc.options).toEqual(expect.arrayContaining(AUTHORED_4.options));
      expect(pc.options[pc.answer]).toEqual(AUTHORED_4.options[AUTHORED_4.answer]);
      expect(decidingPair(pc)).toEqual(decidingPair(AUTHORED_4));
      orders.add(pc.options.map((p) => p.join('')).join('|'));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('300 seeded rounds give three valid patches and one informative pair per round', () => {
    const seenPairs = new Map<string, Set<string>>();
    for (const [k, pc] of cases.entries()) {
      const seed = `seed ${seeds[k]}`;
      expect(pc.options, seed).toHaveLength(3);
      expect(new Set(pc.options.map((patch) => patch.join(''))).size, seed).toBe(3);
      expect(pc.sea, seed).toMatchObject({ rows: 4, cols: 6, split: true });
      expect(pc.at.r, seed).toBe(1);
      expect(pc.at.c, seed).toBeGreaterThanOrEqual(0);
      expect(pc.at.c, seed).toBeLessThanOrEqual(4);
      const answer = patchCells(pc.at).map(({ r, c }) => pc.sea.cells[r][c]);
      expect(pc.options[pc.answer], seed).toEqual(answer);
      const boatSet = pc.boats.join(',');
      expect(['0,2,4', '1,3,5'], seed).toContain(boatSet);

      const paths = pc.options.map((patch, index) => {
        const sea = filled(pc.sea, pc.at, patch);
        expect(validSea(sea), seed).toBe(true);
        const changed = patch.filter((dir, cell) => dir !== answer[cell]).length;
        if (index !== pc.answer) expect(changed, seed).toBeLessThanOrEqual(2);
        return pc.boats.map((col) => drift(sea, col));
      });
      const outcomes = paths.map((drifts) => drifts.map((d) => d.beach));
      outcomes.forEach((outcome, index) => expect(landings(pc, index), seed).toEqual(outcome));

      pc.boats.forEach((boat, index) => {
        expect(new Set(outcomes.map((outcome) => outcome[index])).size, seed).toBeLessThan(3);
        const entersFog = paths.some((drifts) => drifts[index].path.some((cell) => inPatch(pc.at, cell)));
        expect(blind(pc, boat), seed).toBe(!entersFog);
      });

      const separating = pairs.filter(([a, b]) => {
        const pair: [number, number] = [pc.boats[a], pc.boats[b]];
        const evidence = outcomes.map((outcome) => outcome[a] + ',' + outcome[b]);
        const unique = new Set(evidence).size === 3;
        expect(decides(pc, pair), seed).toBe(unique);
        const ambiguity = confusedBy(pc, pair);
        if (unique) {
          expect(ambiguity, seed).toBeUndefined();
        } else {
          expect(ambiguity, seed).toBeDefined();
          const [x, y] = ambiguity!;
          expect(x, seed).toBeLessThan(y);
          expect(evidence[x], seed).toBeDefined();
          expect(evidence[x], seed).toBe(evidence[y]);
        }
        return unique;
      });
      expect(separating, seed).toHaveLength(1);
      const [a, b] = separating[0];
      const chosen: [number, number] = [pc.boats[a], pc.boats[b]];
      expect(decidingPair(pc), seed).toEqual(chosen);

      const returns = planReturns(pc, chosen);
      expect(returns, seed).toEqual(chosen.map((col) => ({ col, beach: drift(pc.sea, col).beach })));
      for (const ret of returns) {
        expect(
          drift(pc.sea, ret.col).path.some((cell) => inPatch(pc.at, cell)),
          seed,
        ).toBe(true);
      }
      const read = { ...pc, returns };
      expect(
        pc.options.map((_, i) => fits(read, i)),
        seed,
      ).toEqual(pc.options.map((_, i) => i === pc.answer));

      const seen = seenPairs.get(boatSet) ?? new Set<string>();
      seen.add(`${a},${b}`);
      seenPairs.set(boatSet, seen);
    }
    expect(seenPairs.size).toBe(2);
    for (const seen of seenPairs.values()) {
      expect(seen.has('0,1')).toBe(true);
      expect(seen.has('1,2')).toBe(true);
    }
  });

  it('the same seed gives the same puzzle', () => {
    for (const [k, pc] of cases.entries())
      expect(planCase(new Rng(seeds[k])), `seed ${seeds[k]}`).toEqual(pc);
  });

  it('both three-boat sets and all patch controls fit in five views', () => {
    for (const view of [...views, computeView(390, 844, NO_INSETS, true)]) {
      for (const boats of [
        [0, 2, 4],
        [1, 3, 5],
      ]) {
        const L = driftLayout(view, 4, boats);
        expect(L, `${view.w}x${view.h} boats ${boats.join(',')}`).not.toBeNull();
        expect(L!.cell).toBeGreaterThanOrEqual(MIN_CELL);
        expect(L!.boats).toHaveLength(3);
        expect(L!.cards).toHaveLength(3);
        for (const boat of L!.boats) {
          expect(boat.w).toBeGreaterThanOrEqual(BOAT);
          expect(boat.h).toBeGreaterThanOrEqual(BOAT);
        }
        for (const card of L!.cards) {
          expect(card.w).toBeGreaterThanOrEqual(PATCH_CARD);
          expect(card.h).toBeGreaterThanOrEqual(PATCH_CARD);
        }
        expect(L!.check!.w).toBeGreaterThanOrEqual(CHECK);
        expect(L!.check!.h).toBeGreaterThanOrEqual(CHECK);
        nonOverlap(L, view);
      }
    }
  });
});

describe('level 5: an island in the sea', () => {
  const P5 = PLANS[4];
  const seas = seeds.map((seed) => islandSea(new Rng(seed)));

  it('uses a split coast with an island', () => {
    expect(P5).toMatchObject({ level: 5, mode: 'predict', cols: 6, rows: 4, boats: [1, 3, 5], split: true });
    expect(P5.island).toBe(true);
  });

  it('the authored sea: West round the west side, the island, South-east round the east side', () => {
    expect(AUTHORED_5.land).toEqual({ r: 2, c: 2 });
    expectSound(AUTHORED_5);
    const rows = P5.boats.map((b) => drift(AUTHORED_5, b));
    expect(rows.map((d) => pathStr(d.path))).toEqual([
      '(0,1) (1,1) (2,1) (2,0)',
      '(0,3) (1,3) (1,2)',
      '(0,5) (0,4) (1,4) (2,4) (2,3) (3,3)',
    ]);
    expect(rows.map((d) => d.beach)).toEqual(['W', 'I', 'SE']);
    expect(rows.map((d) => besideIsland(AUTHORED_5, d))).toEqual([true, true, true]);
    expect(islandBoat(AUTHORED_5, P5.boats)).toBe(1);
    expect(sideOf('W')).toBe('left');
    expect(sideOf('SE')).toBe('right');
  });

  it('a drift into the island ends on its shore, without the land cell', () => {
    const sea = parseSea(['↓ ↓ ↓', '↓ X ←', '↓ ↓ ↓'], false);
    expect(driftFrom(sea, { r: 0, c: 1 })).toEqual({ path: [{ r: 0, c: 1 }], beach: 'I' });
    expect(driftFrom(sea, { r: 1, c: 2 })).toEqual({ path: [{ r: 1, c: 2 }], beach: 'I' });
    expect(driftFrom(sea, { r: 0, c: 0 }).beach).toBe('S');
    for (const cell of cellsOf(AUTHORED_5).filter((c) => !isLand(AUTHORED_5, c)))
      expect(driftFrom(AUTHORED_5, cell).path.some((p) => isLand(AUTHORED_5, p))).toBe(false);
  });

  it('nextStep and traceAhead stop at the island, which traces nothing itself', () => {
    expect(nextStep(AUTHORED_5, { r: 1, c: 2 }).next).toBeNull();
    expect(traceAhead(AUTHORED_5, { r: 0, c: 3 })).toEqual([
      { r: 0, c: 3 },
      { r: 1, c: 3 },
      { r: 1, c: 2 },
    ]);
    expect(traceAhead(AUTHORED_5, { r: 1, c: 3 })).toEqual([
      { r: 1, c: 3 },
      { r: 1, c: 2 },
    ]);
    expect(traceAhead(AUTHORED_5, { r: 2, c: 2 })).toEqual([]);
  });

  it('validSea skips the island when checking facing currents', () => {
    // East just left of the island, and west just right of it: no water pair faces.
    const ok = parseSea(['↓ ↓ ↓ ↓', '→ X ← ↓', '↓ ↓ ↓ ↓'], false);
    expect(validSea(ok)).toBe(true);
    const bad = parseSea(['↓ → ← ↓', '↓ X ↓ ↓', '↓ ↓ ↓ ↓'], false);
    expect(validSea(bad)).toBe(false);
    expect(() => parseSea(['X X'], false)).toThrow();
  });

  it('seeded seas keep every guarantee over 300 seeds', () => {
    let fallbacks = 0;
    for (const sea of seas) {
      if (sea === AUTHORED_5) fallbacks++;
      expectSound(sea);
      const land = sea.land!;
      expect(land.r === 1 || land.r === 2).toBe(true);
      expect(land.c).toBeGreaterThanOrEqual(1);
      expect(land.c).toBeLessThanOrEqual(4);
      const drifts = P5.boats.map((b) => drift(sea, b));
      const beaches = drifts.map((d) => d.beach);
      expect(new Set(beaches).size).toBe(3);
      expect(beaches.filter((b) => b === 'I')).toHaveLength(1);
      expect(beaches.filter((b) => b === 'W' || b === 'SW')).toHaveLength(1);
      expect(beaches.filter((b) => b === 'SE' || b === 'E')).toHaveLength(1);
      for (const d of drifts) expect(d.path.length).toBeGreaterThanOrEqual(3);
      expect(drifts.some((d) => d.beach !== 'I' && besideIsland(sea, d))).toBe(true);
      expectNoCrossing(sea, P5.boats);
    }
    expect(fallbacks).toBeLessThanOrEqual(3);
  });

  it('every boat sometimes reaches the island, so no one boat is the rule', () => {
    const counts = [0, 0, 0];
    for (const sea of seas) counts[islandBoat(sea, P5.boats)]++;
    for (const n of counts) expect(n).toBeGreaterThan(50);
  });

  it('the first round is the authored sea, and the same seed gives the same sea', () => {
    expect(predictRound(new Rng(1), true, 5)).toBe(AUTHORED_5);
    expect(sameSea(predictRound(new Rng(9), false, 5), islandSea(new Rng(9)))).toBe(true);
    expect(sameSea(islandSea(new Rng(42)), islandSea(new Rng(42)))).toBe(true);
    expect(predictRound(new Rng(1), true)).toBe(AUTHORED_1);
  });

  it('the island box is big and clear of every other target in five views, for every island cell', () => {
    for (const view of [...views, computeView(390, 844)]) {
      for (const r of [1, 2]) {
        for (let c = 1; c <= 4; c++) {
          const L = driftLayout(view, 5, P5.boats, { r, c });
          expect(L).not.toBeNull();
          expect(L!.cell).toBeGreaterThanOrEqual(MIN_CELL);
          const isl = L!.island!;
          expect(isl.w).toBeGreaterThanOrEqual(ISLAND);
          expect(isl.h).toBeGreaterThanOrEqual(ISLAND);
          const centre = cellCentre(L!, { r, c });
          expect(isl.x + isl.w / 2).toBeCloseTo(centre.x);
          expect(isl.y + isl.h / 2).toBeCloseTo(centre.y);
          expect(Object.keys(L!.beaches).sort()).toEqual([...beachesFor(true)].sort());
          for (const b of [...L!.boats, ...Object.values(L!.beaches)]) {
            expect(b.w).toBeGreaterThanOrEqual(110);
            expect(overlaps(isl, b)).toBe(false);
          }
          for (const k of [...cornerButtons(view), petCorner(view)]) expect(overlaps(isl, k)).toBe(false);
          nonOverlap(L, view);
        }
      }
    }
  });
});

describe('level 6: the wind changes', () => {
  const P6 = PLANS[5];

  it('adds school prediction after the island and before the fog', () => {
    expect(P6).toMatchObject({ level: 6, mode: 'predict', cols: 6, rows: 4, boats: [1, 3, 5], split: true });
    expect(P6.wind).toBe(true);
    expect(P6.island).toBeFalsy();
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'school'))).toEqual([1, 2, 5, 6, 3]);
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'grownup'))).toEqual([3, 4, 7]);
  });

  it('plays the authored paths in both seasons', () => {
    expect(predictRound(new Rng(1), true, 6)).toBe(AUTHORED_6);
    const cases = [
      {
        sea: AUTHORED_6,
        paths: [
          '(0,1) (1,1) (2,1) (2,2) (3,2)',
          '(0,3) (1,3) (2,3) (2,4) (2,5) (3,5)',
          '(0,5) (1,5) (2,5) (3,5)',
        ],
        beaches: ['SW', 'SE', 'SE'],
      },
      {
        sea: turnWind(AUTHORED_6),
        paths: ['(0,1) (1,1) (2,1) (2,0) (3,0)', '(0,3) (1,3) (2,3) (2,2) (3,2)', '(0,5) (1,5) (2,5) (3,5)'],
        beaches: ['W', 'SW', 'SE'],
      },
    ];
    for (const { sea, paths, beaches } of cases) {
      expectSound(sea);
      const drifts = P6.boats.map((boat) => drift(sea, boat));
      expect(drifts.map((d) => pathStr(d.path))).toEqual(paths);
      expect(drifts.map((d) => d.beach)).toEqual(beaches);
    }
  });

  it('reverses only sideways currents without mutating summer', () => {
    const summer = parseSea(['→ ↓ ←', '↓ ↓ ↓'], true);
    const winter = parseSea(['← ↓ →', '↓ ↓ ↓'], true);
    expect(turnWind(summer)).toEqual(winter);
    expect(turnWind(winter)).toEqual(summer);
    expect(summer.cells).toEqual([
      ['e', 's', 'w'],
      ['s', 's', 's'],
    ]);
  });

  it('a diverging pair is invalid for a sea with two seasons', () => {
    const diverging = parseSea(['← →', '↓ ↓'], true);
    expect(validSea(diverging)).toBe(true);
    expect(validSea(turnWind(diverging))).toBe(false);
  });

  it('keeps both seasons playable and makes players read the current over 300 seeds', () => {
    const mirror: Record<Beach, Beach> = { W: 'E', SW: 'SE', S: 'S', SE: 'SW', E: 'W', I: 'I' };
    const stays = new Set<number>();
    const layouts = new Set<string>();
    for (const seed of seeds) {
      const summer = windSea(new Rng(seed));
      const winter = turnWind(summer);
      expect(predictRound(new Rng(seed), false, 6), `seed ${seed}`).toEqual(summer);
      expect(summer).toMatchObject({ cols: 6, rows: 4, split: true });
      expect(summer.land).toBeUndefined();
      expectSound(summer);
      expectSound(winter);
      const sidewaysCurrents = summer.cells.flat().filter((dir) => dir !== 's');
      expect(sidewaysCurrents.filter((dir) => dir === 'e').length * 3).toBeGreaterThanOrEqual(
        sidewaysCurrents.length * 2,
      );

      const summerDrifts = P6.boats.map((boat) => drift(summer, boat));
      const winterDrifts = P6.boats.map((boat) => drift(winter, boat));
      for (const drifts of [summerDrifts, winterDrifts]) {
        expect(new Set(drifts.map((d) => d.beach)).size).toBeGreaterThanOrEqual(2);
        for (const d of drifts) expect(d.path.length).toBeGreaterThanOrEqual(3);
      }

      const moved = winterDrifts.filter((d, i) => d.beach !== summerDrifts[i].beach);
      expect(moved).toHaveLength(2);
      expect(
        winterDrifts.some(
          (d, i) => d.beach !== summerDrifts[i].beach && d.beach !== mirror[summerDrifts[i].beach],
        ),
      ).toBe(true);
      stays.add(winterDrifts.findIndex((d, i) => d.beach === summerDrifts[i].beach));
      layouts.add(JSON.stringify(summer.cells));

      P6.boats.forEach((boat, i) => {
        const d = winterDrifts[i];
        for (const beach of beachesFor(true)) expect(predict(winter, boat, beach)).toBe(beach === d.beach);
        expect(traceAhead(winter, { r: 0, c: boat }, 1)).toEqual(d.path.slice(0, 2));
      });
    }
    expect(stays).toEqual(new Set([0, 1, 2]));
    expect(layouts.size).toBeGreaterThan(1);
  });

  it('fits a large flag above a coast, clear of every board target and the shell', () => {
    for (const view of [...views, ...Object.values(UPRIGHT_VIEWS)]) {
      const layout = driftLayout(view, 6);
      expect(layout, `${view.w}x${view.h}`).not.toBeNull();
      const L = layout!;
      expect(L.cell).toBeGreaterThanOrEqual(MIN_CELL);
      expect(L.island).toBeNull();
      expect(L.boats).toHaveLength(3);
      expect(Object.keys(L.beaches).sort()).toEqual([...beachesFor(true)].sort());
      for (const b of [...L.boats, ...Object.values(L.beaches)]) {
        expect(b.w).toBeGreaterThanOrEqual(100);
        expect(b.h).toBeGreaterThanOrEqual(100);
      }
      nonOverlap(L, view);
      expect(L.windFlag).not.toBeNull();
      const flag = L.windFlag!;
      expect(targetsOf(L)).toContain(flag);
      expect(flag.w).toBeGreaterThanOrEqual(100);
      expect(flag.h).toBeGreaterThanOrEqual(100);
      const coast = flag.x < L.grid.x ? L.beaches.W! : L.beaches.E!;
      expect(flag.x).toBeGreaterThanOrEqual(coast.x);
      expect(flag.x + flag.w).toBeLessThanOrEqual(coast.x + coast.w);
      expect(flag.y + flag.h).toBeLessThanOrEqual(coast.y);
    }
  });
});

describe('level 7: a wider fog', () => {
  const A = AUTHORED_7;
  const P7 = PLANS[6];
  const pairs = [
    [0, 2],
    [0, 4],
    [0, 6],
    [2, 4],
    [2, 6],
    [4, 6],
  ];

  it('adds the new planning case to grown-ups and leaves the earlier cap at ten', () => {
    expect(P7).toMatchObject({
      level: 7,
      mode: 'patch',
      cols: 7,
      rows: 4,
      boats: [0, 2, 4, 6],
      split: true,
      maxPath: 12,
    });
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'grownup'))).toEqual([3, 4, 7]);
    expect(levelsInOrder(rangeFor(BAND_LEVELS, 'school'))).toEqual([1, 2, 5, 6, 3]);

    const sea = parseSea(['→ → → → → → ↓', '↓ ↓ ↓ ↓ ↓ ← ←', '↓ ↓ ↓ ↓ ↓ ↓ ↓', '↓ ↓ ↓ ↓ ↓ ↓ ↓'], true);
    expect(drift(sea, 0).path).toHaveLength(12);
    expect(validSea(sea, P7.maxPath)).toBe(true);
    for (const plan of PLANS.slice(0, 6)) {
      expect(plan.maxPath ?? MAX_PATH).toBe(10);
      expect(validSea(sea, plan.maxPath)).toBe(false);
    }
  });

  it('the authored case reveals only A after dropping boats 2 and 3', () => {
    expect(A.at).toEqual({ r: 1, c: 2 });
    expect(A.boats).toEqual([0, 2, 4, 6]);
    expect(A.answer).toBe(0);
    expect(A.options).toEqual([
      ['s', 's', 'e', 's', 'e', 'e'],
      ['s', 's', 'e', 'w', 's', 'e'],
      ['s', 's', 'w', 's', 'e', 's'],
      ['s', 's', 'e', 'w', 'e', 's'],
    ]);
    expect(A.options.map((_, i) => landings(A, i))).toEqual([
      ['SW', 'E', 'E', 'E'],
      ['SW', 'SW', 'E', 'E'],
      ['SW', 'SE', 'SE', 'E'],
      ['SW', 'SE', 'E', 'E'],
    ]);
    expect(A.boats.map((col) => pathStr(drift(A.sea, col).path))).toEqual([
      '(0,0) (0,1) (1,1) (1,2) (2,2) (3,2)',
      '(0,2) (0,3) (1,3) (2,3) (2,4) (2,5) (2,6)',
      '(0,4) (1,4) (1,5) (2,5) (2,6)',
      '(0,6) (1,6) (1,5) (2,5) (2,6)',
    ]);
    expect(A.boats.map((col) => blind(A, col))).toEqual([false, false, false, true]);
    expect(decidingPair(A)).toEqual([2, 4]);
    expect(decides(A, [4, 2])).toBe(true);
    expect(pairs.map((pair) => confusedBy(A, pair))).toEqual([
      [2, 3],
      [0, 1],
      [0, 1],
      undefined,
      [2, 3],
      [0, 1],
    ]);
    const returns = planReturns(A, [4, 2]);
    expect(returns).toEqual([
      { col: 2, beach: 'E' },
      { col: 4, beach: 'E' },
    ]);
    const read = { ...A, returns };
    expect(A.options.map((_, i) => fits(read, i))).toEqual([true, false, false, false]);
    expect(A.options.slice(1).map((_, i) => contradictedBy(read, i + 1)?.card)).toEqual([1, 1, 1]);
    expect(fitsReturn(read, 2, returns[1])).toBe(false);
  });

  it('the first round shuffles the four authored patches and keeps the same solution', () => {
    const orders = new Set<string>();
    for (const seed of seeds.slice(0, 30)) {
      const pc = planCase(new Rng(seed), true, P7);
      expect(pc.sea).toEqual(A.sea);
      expect(pc.at).toEqual(A.at);
      expect(pc.boats).toEqual(A.boats);
      expect(pc.options).toHaveLength(4);
      expect(pc.options).toEqual(expect.arrayContaining(A.options));
      expect(pc.options[pc.answer]).toEqual(A.options[A.answer]);
      expect(decidingPair(pc)).toEqual([2, 4]);
      orders.add(JSON.stringify(pc.options));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it('300 seeded cases hide four valid patches, with one informative pair and a useful replay for any other pair', () => {
    const deciding = new Set<string>();
    const fogColumns = new Set<number>();
    let fallbacks = 0;
    for (const seed of seeds) {
      const pc = planCase(new Rng(seed), false, P7);
      const label = `seed ${seed}`;
      if (pc.sea === A.sea) fallbacks++;
      expect(pc.sea, label).toMatchObject({ rows: 4, cols: 7, split: true });
      expect(pc.boats, label).toEqual([0, 2, 4, 6]);
      expect(pc.at.r, label).toBe(1);
      expect(pc.at.c, label).toBeGreaterThanOrEqual(0);
      expect(pc.at.c, label).toBeLessThanOrEqual(4);
      expect(pc.options, label).toHaveLength(4);
      expect(new Set(pc.options.map((patch) => patch.join(''))).size, label).toBe(4);

      const fog = patchCells(pc.at, 3);
      const answer = fog.map(({ r, c }) => pc.sea.cells[r][c]);
      expect(pc.options[pc.answer], label).toEqual(answer);
      const shown = shownSea(pc, null);
      expect(shown.fog, label).toEqual(fog);
      expect(shown.fog, label).toHaveLength(6);
      for (const cell of cellsOf(pc.sea)) {
        if (inPatch(pc.at, cell, 3)) {
          expect(shown.sea.cells[cell.r][cell.c], label).toBe('s');
          expect(traceShown(shown, cell), label).toEqual([]);
        } else {
          expect(shown.sea.cells[cell.r][cell.c], label).toBe(pc.sea.cells[cell.r][cell.c]);
          expect(
            traceShown(shown, cell).some((p) => inPatch(pc.at, p, 3)),
            label,
          ).toBe(false);
        }
      }

      const paths = pc.options.map((patch, i) => {
        expect(patch, label).toHaveLength(6);
        const trial = filled(pc.sea, pc.at, patch);
        expect(validSea(trial, 12), label).toBe(true);
        expect(facing(trial), label).toBe(false);
        expect(
          Math.max(...cellsOf(trial).map((cell) => driftFrom(trial, cell).path.length)),
          label,
        ).toBeLessThanOrEqual(12);
        const changes = patch.filter((dir, j) => dir !== answer[j]).length;
        if (i !== pc.answer) {
          expect(changes, label).toBeGreaterThan(0);
          expect(changes, label).toBeLessThanOrEqual(2);
        }
        expect(shownSea(pc, i), label).toEqual({ sea: trial, fog: [] });
        return pc.boats.map((col) => drift(trial, col));
      });

      const land = paths.map((row) => row.map((d) => d.beach));
      land.forEach((row, i) => expect(landings(pc, i), label).toEqual(row));
      const blindBoats = pc.boats.filter((col, i) => {
        expect(new Set(land.map((row) => row[i])).size, label).toBeLessThan(4);
        const entersFog = paths.some((row) => row[i].path.some((cell) => inPatch(pc.at, cell, 3)));
        expect(blind(pc, col), label).toBe(!entersFog);
        return !entersFog;
      });
      expect(blindBoats.length, label).toBeLessThanOrEqual(1);
      expect(new Set(land.map((row) => [row[0], row[3]].join())).size, label).toBeLessThanOrEqual(2);
      const separating = pairs.filter((pair) => {
        const indices = pair.map((col) => pc.boats.indexOf(col));
        const evidence = land.map((row) => indices.map((i) => row[i]).join());
        const unique = new Set(evidence).size === 4;
        expect(decides(pc, pair), label).toBe(unique);
        expect(decides(pc, [...pair].reverse()), label).toBe(unique);
        const firstRepeat = evidence.flatMap((key, i) =>
          evidence.flatMap((other, j) => (i < j && key === other ? [[i, j]] : [])),
        )[0];
        expect(confusedBy(pc, pair), label).toEqual(firstRepeat);
        return unique;
      });
      expect(separating, label).toHaveLength(1);
      const [chosen] = separating;
      expect(decidingPair(pc), label).toEqual(chosen);
      for (const col of chosen) {
        const actual = paths[pc.answer][pc.boats.indexOf(col)];
        expect(
          actual.path.some((cell) => inPatch(pc.at, cell, 3)),
          label,
        ).toBe(true);
      }
      const read = { ...pc, returns: planReturns(pc, chosen) };
      expect(
        pc.options.map((_, i) => fits(read, i)),
        label,
      ).toEqual(pc.options.map((_, i) => i === pc.answer));
      deciding.add(chosen.join());
      fogColumns.add(pc.at.c);
      if (seed % 10 === 0) expect(planCase(new Rng(seed), false, P7), label).toEqual(pc);
    }
    expect(fallbacks).toBeLessThanOrEqual(6);
    expect(deciding.size).toBeGreaterThanOrEqual(4);
    expect(fogColumns.size).toBeGreaterThan(1);
  }, 60_000);

  it('fits four boats, four patch cards and Drop or Check clear of the shell', () => {
    for (const view of [...views, ...Object.values(UPRIGHT_VIEWS)]) {
      const layout = driftLayout(view, 7);
      expect(layout, `${view.w}x${view.h}`).not.toBeNull();
      const L = layout!;
      expect(L.cell).toBeGreaterThanOrEqual(MIN_CELL);
      expect(L.boats).toHaveLength(4);
      expect(L.cards).toHaveLength(4);
      for (const boat of L.boats) {
        expect(boat.w).toBeGreaterThanOrEqual(BOAT);
        expect(boat.h).toBeGreaterThanOrEqual(BOAT);
      }
      for (const card of L.cards) {
        expect(card.w).toBeGreaterThanOrEqual(140);
        expect(card.h).toBeGreaterThanOrEqual(140);
      }
      expect(L.check!.w).toBeGreaterThanOrEqual(CHECK);
      expect(L.check!.h).toBeGreaterThanOrEqual(CHECK);
      nonOverlap(L, view);
    }
  });
});
