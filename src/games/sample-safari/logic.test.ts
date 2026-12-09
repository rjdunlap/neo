import { describe, expect, it } from 'vitest';
import { goalsFor } from '../../content/stamps';
import { Rng } from '../../engine/random';
import {
  CARDS,
  CLAIMS,
  CLAIM_IDS,
  LEVELS,
  SafariRound,
  WINDOWS,
  allLayouts,
  branchCases,
  branchPositions,
  doubledOf,
  judge,
  marksOf,
  onPath,
  pathCases,
  pathMiss,
  pipClaim,
  pipTally,
  planRound,
  seenBy,
  sidePositions,
  sideOf,
  twiceCases,
  windowPositions,
  type ClaimId,
  type HintTarget,
  type Layout,
  type Mark,
  type RoundPlan,
  type Stamp,
  type WindowId,
} from './logic';

const MIRRORS = [true, false];
const ALL = MIRRORS.flatMap((m) => allLayouts(m));
const SUBSETS: WindowId[][] = Array.from({ length: 8 }, (_, m) => WINDOWS.filter((_, i) => m & (1 << i)));
const key = (s: WindowId[]) => [...s].sort().join('+') || 'none';
const has = (s: WindowId[], w: WindowId) => s.includes(w);
const sideOfClaim = (id: ClaimId) => CLAIMS[id].scope;
const tally = (xs: Stamp[]) => ({
  yes: xs.filter((x) => x === 'yes').length,
  no: xs.filter((x) => x === 'no').length,
  cant: xs.filter((x) => x === 'cant').length,
});
const answers = (id: ClaimId, looks: WindowId[], sunLeft = true) =>
  allLayouts(sunLeft).map((l) => judge(id, marksOf(l), seenBy(sunLeft, looks), sunLeft));

const plan2 = (layout: Layout, claim: ClaimId): RoundPlan => ({
  level: 2,
  layout,
  claims: [claim],
  windows: [...WINDOWS],
  pip: null,
  chips: [],
  twice: null,
  covered: [],
});
const plan3 = (layout: Layout, side: 'sun' | 'shade', truth: ClaimId): RoundPlan => ({
  level: 3,
  layout,
  claims: [pipClaim(side)],
  windows: [...WINDOWS],
  pip: side,
  chips: [pipClaim(side), side === 'sun' ? 'sun-every-leaf' : 'shade-every-star', truth],
  twice: null,
  covered: [],
});
const plan4 = (layout: Layout, side: 'sun' | 'shade'): RoundPlan => ({
  level: 4,
  layout,
  claims: [pipClaim(side)],
  windows: [...WINDOWS],
  pip: side,
  chips: ['meadow-most-leaf', 'meadow-most-star', 'meadow-half-leaf'],
  twice: doubledOf(layout, side === 'sun' ? 'leaf' : 'star'),
  covered: [],
});
/** Every level 4 case: both mirrors, both marks, eight layouts each. */
const CASES4 = MIRRORS.flatMap((m) =>
  (['sun', 'shade'] as const).flatMap((side) =>
    twiceCases(m, side === 'sun' ? 'leaf' : 'star').map((lay) => ({ lay, side })),
  ),
);

/** Apply a hint target (no accounting) and return whether it was accepted as progress. */
function apply(r: SafariRound, t: HintTarget) {
  if ('window' in t) return r.look(t.window).kind === 'looked';
  if ('stamp' in t) return r.stamp(t.stamp).kind === 'right';
  if ('card' in t) return r.pickCard(t.card).kind === 'found';
  return r.chip(t.chip).kind === 'finished';
}
/** Follow takeHint until done; return hints used. */
function follow(r: SafariRound, limit = 30) {
  for (let n = 0; n < limit && r.phase !== 'done'; n++) {
    const t = r.takeHint();
    expect(t).not.toBeNull();
    expect(apply(r, t!)).toBe(true);
  }
  expect(r.phase).toBe('done');
  expect(r.misses).toBe(0);
  return r.hints;
}

describe('layouts', () => {
  it('has 36 per mirror with the authored mark counts', () => {
    for (const m of MIRRORS) {
      const ls = allLayouts(m);
      expect(ls).toHaveLength(36);
      expect(new Set(ls.map((l) => `${l.sunStar}/${l.shadeLeaf}`)).size).toBe(36);
      for (const l of ls) {
        const marks = marksOf(l);
        const count = (ps: number[]) => ({
          leaf: ps.filter((p) => marks[p] === 'leaf').length,
          star: ps.filter((p) => marks[p] === 'star').length,
        });
        expect(count(sidePositions(m, 'sun'))).toEqual({ leaf: 5, star: 1 });
        expect(count(sidePositions(m, 'shade'))).toEqual({ leaf: 1, star: 5 });
        // The path is two sunny and two shady cells; it reads 2/2 only when the odd cards are both on it or both off it.
        const path = windowPositions(m, 'path');
        const oddOn =
          path.filter((p) => sidePositions(m, 'sun')[l.sunStar] === p).length +
          path.filter((p) => sidePositions(m, 'shade')[l.shadeLeaf] === p).length;
        expect(path.filter((p) => sidePositions(m, 'sun').includes(p))).toHaveLength(2);
        const pc = count(path);
        expect(pc.leaf + pc.star).toBe(4);
        if (oddOn !== 1) expect(pc).toEqual({ leaf: 2, star: 2 });
        expect(marks.filter((x) => x === 'leaf')).toHaveLength(6);
      }
    }
  });
});

describe('judge', () => {
  it('matches the enumeration table count for count, in both mirrors', () => {
    for (const m of MIRRORS)
      for (const id of CLAIM_IDS) {
        const scope = sideOfClaim(id);
        const c = CLAIMS[id];
        for (const s of SUBSETS) {
          const t = tally(answers(id, s, m));
          const label = `${id} ${key(s)}`;
          const settled = (answer: 'yes' | 'no', n: number) =>
            expect({ label, ...t }).toEqual({ label, yes: 0, no: 0, [answer]: n, cant: 36 - n });
          if (scope !== 'meadow') {
            const ans = c.word === 'every' ? 'no' : 'yes';
            if (has(s, scope)) settled(ans, 36);
            else if (has(s, 'path') && c.word !== 'most') settled(ans, 12);
            else settled(ans, 0);
          } else if (id === 'meadow-half-leaf') {
            if (has(s, 'sun') && has(s, 'shade')) settled('yes', 36);
            else settled('yes', 0);
          } else {
            const mine = id === 'meadow-most-leaf' ? 'shade' : 'sun';
            const theirs = mine === 'sun' ? 'shade' : 'sun';
            if (has(s, 'sun') && has(s, 'shade')) settled('no', 36);
            else if (has(s, mine) && has(s, 'path') && !has(s, theirs)) settled('no', 12);
            else settled('no', 0);
          }
        }
      }
  });

  it('meadow-most-star: sunny + path settles No in 12, shady + path never', () => {
    expect(tally(answers('meadow-most-star', ['sun', 'path'])).no).toBe(12);
    expect(tally(answers('meadow-most-star', ['shade', 'path'])).cant).toBe(36);
    expect(tally(answers('meadow-most-leaf', ['shade', 'path'])).no).toBe(12);
    expect(tally(answers('meadow-most-leaf', ['sun', 'path'])).cant).toBe(36);
    expect(tally(answers('meadow-half-leaf', ['sun', 'shade'])).yes).toBe(36);
    expect(tally(answers('meadow-half-leaf', ['sun', 'path'])).cant).toBe(36);
  });

  it('agrees with brute force over every filling of the hidden cards', () => {
    const holds = (id: ClaimId, marks: Mark[], ps: number[]) => {
      const c = CLAIMS[id];
      const k = ps.filter((p) => marks[p] === c.mark).length;
      return c.word === 'most'
        ? k * 2 > ps.length
        : c.word === 'every'
          ? k === ps.length
          : c.word === 'some'
            ? k >= 1
            : k * 2 === ps.length;
    };
    for (const m of MIRRORS)
      for (const l of allLayouts(m).filter((_, i) => i % 7 === 0)) {
        const marks = marksOf(l);
        for (const s of SUBSETS) {
          const seen = seenBy(m, s);
          const hidden = [...Array(CARDS).keys()].filter((p) => !seen.has(p));
          const results = new Map<ClaimId, Set<boolean>>(CLAIM_IDS.map((id) => [id, new Set()]));
          for (let bits = 0; bits < 1 << hidden.length; bits++) {
            const filled = [...marks];
            hidden.forEach((p, i) => (filled[p] = bits & (1 << i) ? 'star' : 'leaf'));
            for (const id of CLAIM_IDS) {
              const ps = [...Array(CARDS).keys()].filter(
                (p) =>
                  CLAIMS[id].scope === 'meadow' ||
                  sidePositions(m, CLAIMS[id].scope as 'sun' | 'shade').includes(p),
              );
              results.get(id)!.add(holds(id, filled, ps));
            }
          }
          for (const id of CLAIM_IDS) {
            const r = results.get(id)!;
            const want: Stamp = r.size === 2 ? 'cant' : r.has(true) ? 'yes' : 'no';
            expect(judge(id, marks, seen, m), `${id} ${key(s)}`).toBe(want);
          }
        }
      }
  });

  it('says cant for everything with nothing seen, and settles everything with all windows', () => {
    for (const l of ALL) {
      const marks = marksOf(l);
      for (const id of CLAIM_IDS) {
        expect(judge(id, marks, new Set(), l.sunLeft)).toBe('cant');
        expect(judge(id, marks, seenBy(l.sunLeft, [...WINDOWS]), l.sunLeft)).not.toBe('cant');
      }
    }
  });

  it('answers every claim as the table says once its place is fully seen', () => {
    const want: Record<ClaimId, Stamp> = {
      'sun-most-leaf': 'yes',
      'sun-every-leaf': 'no',
      'sun-some-star': 'yes',
      'shade-most-star': 'yes',
      'shade-every-star': 'no',
      'shade-some-leaf': 'yes',
      'meadow-most-leaf': 'no',
      'meadow-most-star': 'no',
      'meadow-half-leaf': 'yes',
    };
    for (const id of CLAIM_IDS) for (const a of answers(id, ['sun', 'shade'])) expect(a).toBe(want[id]);
  });

  it('treats hidden cards as either mark, not the authored split', () => {
    for (const l of allLayouts(true))
      expect(judge('meadow-most-leaf', marksOf(l), seenBy(true, ['sun']), true)).toBe('cant');
  });

  it('most is more than half and half is exactly half', () => {
    // sunny side seen: 5 leaves of 6 is most; shady 1 leaf of 6 (3 of 6 impossible here, so check the meadow's 6 of 12).
    const l: Layout = { sunLeft: true, sunStar: 0, shadeLeaf: 0 };
    const marks = marksOf(l);
    const all = seenBy(true, [...WINDOWS]);
    expect(judge('meadow-most-leaf', marks, all, true)).toBe('no');
    expect(judge('meadow-most-star', marks, all, true)).toBe('no');
    expect(judge('meadow-half-leaf', marks, all, true)).toBe('yes');
    // Three leaves of six seen on a side is not most: fake marks with exactly 3 leaves in the sunny side.
    const fake: Mark[] = marks.map(() => 'star');
    sidePositions(true, 'sun')
      .slice(0, 3)
      .forEach((p) => (fake[p] = 'leaf'));
    expect(judge('sun-most-leaf', fake, seenBy(true, ['sun']), true)).toBe('no');
    sidePositions(true, 'sun')
      .slice(0, 4)
      .forEach((p) => (fake[p] = 'leaf'));
    expect(judge('sun-most-leaf', fake, seenBy(true, ['sun']), true)).toBe('yes');
  });
});

describe('SafariRound flow', () => {
  const l: Layout = { sunLeft: true, sunStar: 2, shadeLeaf: 3 };

  it('refuses stamps before a look and a second look while a stamp is due', () => {
    const r = new SafariRound(plan2(l, 'sun-most-leaf'));
    for (const s of ['yes', 'no', 'cant'] as const) expect(r.stamp(s).kind).toBe('refused');
    expect(r.misses).toBe(0);
    expect(r.look('sun').kind).toBe('looked');
    expect(r.openWindows).toEqual([]);
    expect(r.look('shade').kind).toBe('refused');
    expect(r.look('sun').kind).toBe('refused');
    expect(r.looks).toEqual(['sun']);
  });

  it('returns windows only after a correct cant, and never counts it', () => {
    const r = new SafariRound(plan2(l, 'meadow-half-leaf'));
    r.look('sun');
    expect(r.stamp('yes').kind).toBe('miss');
    expect(r.openWindows).toEqual([]);
    expect(r.stamp('cant')).toEqual({ kind: 'right', stamp: 'cant', next: 'look' });
    expect(r.openWindows).toEqual(['shade', 'path']);
    expect(r.misses).toBe(1);
    r.look('shade');
    expect(r.stamp('yes').kind).toBe('right');
    expect(r.phase).toBe('done');
  });

  it('level 1 claims are settled by the one look', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = planRound(1, new Rng(seed));
      const r = new SafariRound(p);
      expect(p.windows).toHaveLength(1);
      expect(p.claims).toHaveLength(2);
      expect(new Set(p.claims.map(sideOfClaim))).toEqual(new Set([p.windows[0]]));
      r.look(p.windows[0]);
      for (let i = 0; i < 2; i++) {
        expect(r.answer).not.toBe('cant');
        expect(r.stamp(r.answer).kind).toBe('right');
      }
      expect(r.phase).toBe('done');
    }
  });

  it("level 3 Pip's claim is cant from Pip's look, No after the other side, cant after Pip's side + path", () => {
    for (const side of ['sun', 'shade'] as const)
      for (const lay of ALL) {
        const other = side === 'sun' ? 'shade' : 'sun';
        const a = new SafariRound(plan3(lay, side, 'meadow-half-leaf'));
        expect(a.phase).toBe('stamp');
        expect(a.looks).toEqual([side]);
        expect(a.answer).toBe('cant');
        expect(a.stamp('yes').kind).toBe('miss');
        expect(a.stamp('cant').kind).toBe('right');
        a.look(other);
        expect(a.answer).toBe('no');
        const b = new SafariRound(plan3(lay, side, 'meadow-half-leaf'));
        b.stamp('cant');
        b.look('path');
        expect(b.answer).toBe('cant');
      }
  });
});

describe('hints', () => {
  const sideClaims = CLAIM_IDS.filter((c) => sideOfClaim(c) !== 'meadow');

  it('settles a side claim within two hints and a meadow claim within four, from every layout', () => {
    for (const lay of ALL)
      for (const id of CLAIM_IDS) {
        const r = new SafariRound(plan2(lay, id));
        const first = r.hintTarget();
        const scope = sideOfClaim(id);
        expect(first).toEqual({ window: scope === 'meadow' ? 'sun' : scope });
        const n = follow(r);
        expect(n, `${id} ${JSON.stringify(lay)}`).toBeLessThanOrEqual(sideClaims.includes(id) ? 2 : 4);
      }
  });

  it('level 3 finishes within four hints for every layout and either true chip', () => {
    for (const side of ['sun', 'shade'] as const)
      for (const truth of [
        side === 'sun' ? 'sun-most-leaf' : 'shade-most-star',
        'meadow-half-leaf',
      ] as ClaimId[])
        for (const lay of ALL) {
          const r = new SafariRound(plan3(lay, side, truth));
          expect(follow(r), `${side} ${truth}`).toBe(4);
        }
  });

  it('counts only takeHint, once each, and has no target when done', () => {
    const r = new SafariRound(plan2(ALL[0], 'sun-some-star'));
    r.hintTarget();
    expect(r.hints).toBe(0);
    r.takeHint();
    expect(r.hints).toBe(1);
    follow(r);
    expect(r.hintTarget()).toBeNull();
    expect(r.takeHint()).toBeNull();
  });

  it('demo policy (apply the hint target, uncounted) finishes every level from every seed', () => {
    for (const level of [1, 2, 3, 4, 5])
      for (let seed = 0; seed < 200; seed++) {
        const r = new SafariRound(planRound(level, new Rng(seed)));
        for (let n = 0; n < 30 && r.phase !== 'done'; n++) {
          const t = r.hintTarget();
          expect(t).not.toBeNull();
          expect(apply(r, t!)).toBe(true);
        }
        expect(r.phase, `level ${level} seed ${seed}`).toBe('done');
        expect(r.misses).toBe(0);
        expect(r.hints).toBe(0);
      }
  });
});

describe('level 3 chips', () => {
  it('accepts exactly the chips judged yes on the full meadow', () => {
    for (const lay of ALL.filter((_, i) => i % 5 === 0))
      for (let i = 0; i < CLAIM_IDS.length; i++) {
        const plan = { ...plan3(lay, 'sun', 'meadow-half-leaf'), chips: [...CLAIM_IDS] };
        const r = new SafariRound(plan);
        r.stamp('cant');
        r.look('shade');
        r.stamp('no');
        expect(r.phase).toBe('fix');
        const full =
          judge(CLAIM_IDS[i], marksOf(lay), new Set([...Array(CARDS).keys()]), lay.sunLeft) === 'yes';
        expect(r.chipTrue(i)).toBe(full);
        expect(r.chip(i).kind).toBe(full ? 'finished' : 'miss');
        expect(r.phase).toBe(full ? 'done' : 'fix');
      }
  });

  it('shows at least one true chip, Pip claim and too-strong chip false, in every planned round', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = planRound(3, new Rng(seed));
      const r = new SafariRound(p);
      expect(p.chips).toHaveLength(3);
      expect(p.chips).toContain(p.claims[0]);
      const truths = p.chips.map((_, i) => r.chipTrue(i));
      expect(truths.filter(Boolean)).toHaveLength(1);
      expect(truths[p.chips.indexOf(p.claims[0])]).toBe(false);
    }
  });
});

describe('accounting', () => {
  it('counts a wrong stamp or false chip as one miss, and looks, right cant and extra taps as free', () => {
    const r = new SafariRound(
      plan3({ sunLeft: false, sunStar: 1, shadeLeaf: 4 }, 'shade', 'meadow-half-leaf'),
    );
    expect(r.chip(0).kind).toBe('refused');
    expect(r.stamp('yes')).toMatchObject({ kind: 'miss', answer: 'cant', glow: false });
    expect(r.stamp('no')).toMatchObject({ kind: 'miss', glow: true });
    expect(r.glowing).toBe(true);
    expect(r.misses).toBe(2);
    r.stamp('cant');
    expect(r.misses).toBe(2);
    expect(r.look('sun').kind).toBe('looked');
    expect(r.stamp('no').kind).toBe('right');
    expect(r.glowing).toBe(false);
    expect(r.phase).toBe('fix');
    expect(r.stamp('no').kind).toBe('refused');
    const bad = r.plan.chips.findIndex((_, i) => !r.chipTrue(i));
    expect(r.chip(bad)).toMatchObject({ kind: 'miss', answer: 'chip' });
    expect(r.misses).toBe(3);
    expect(r.chip(-1).kind).toBe('refused');
    const good = r.plan.chips.findIndex((_, i) => r.chipTrue(i));
    expect(r.chip(good).kind).toBe('finished');
    expect(r.misses).toBe(3);
    expect(r.hints).toBe(0);
  });

  it('refuses a finishing tap after done', () => {
    const r = new SafariRound(plan2(ALL[3], 'sun-every-leaf'));
    r.look('sun');
    expect(r.stamp('no').kind).toBe('right');
    expect(r.phase).toBe('done');
    expect(r.stamp('no').kind).toBe('refused');
    expect(r.chip(0).kind).toBe('refused');
    expect(r.look('shade').kind).toBe('refused');
    const r3 = new SafariRound(planRound(3, new Rng(1)));
    follow(r3);
    expect(r3.chip(0).kind).toBe('refused');
    expect(r3.chip(1).kind).toBe('refused');
  });
});

describe('planRound', () => {
  it('gives valid, deterministic rounds for seeds 0-199 at every level', () => {
    for (const level of [1, 2, 3, 4, 5])
      for (let seed = 0; seed < 200; seed++) {
        const p = planRound(level, new Rng(seed));
        expect(planRound(level, new Rng(seed))).toEqual(p);
        expect(p.level).toBe(level);
        expect(p.layout.sunStar).toBeGreaterThanOrEqual(0);
        expect(p.layout.sunStar).toBeLessThan(6);
        expect(p.layout.shadeLeaf).toBeGreaterThanOrEqual(0);
        expect(p.layout.shadeLeaf).toBeLessThan(6);
        for (const c of p.claims) expect(CLAIM_IDS).toContain(c);
        expect(p.claims).toHaveLength(level === 1 ? 2 : 1);
        if (level === 1) expect(new Set(p.claims).size).toBe(2);
        expect(p.windows).toHaveLength(level === 1 ? 1 : 3);
        expect(p.pip === null).toBe(level < 3);
        expect(p.chips).toHaveLength(level === 3 || level === 4 ? 3 : 0);
        expect(p.twice === null).toBe(level !== 4);
        if (level === 3 || level === 4) expect(p.claims[0]).toBe(pipClaim(p.pip as 'sun' | 'shade'));
        if (level === 5) expect([p.pip, p.claims[0]]).toEqual(['path', 'meadow-half-leaf']);
      }
  });

  it('level 2 mixes side and meadow claims, and levels are clamped', () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 200; seed++)
      kinds.add(sideOfClaim(planRound(2, new Rng(seed)).claims[0]) === 'meadow' ? 'meadow' : 'side');
    expect(kinds.size).toBe(2);
    expect(planRound(0, new Rng(5)).level).toBe(1);
    expect(planRound(9, new Rng(5)).level).toBe(6);
  });
});

describe('level 4, Counted twice', () => {
  it("has eight cases per mirror and mark, 32 in all, each with exactly one path critter of Pip's mark", () => {
    expect(CASES4).toHaveLength(32);
    for (const m of MIRRORS)
      for (const mark of ['leaf', 'star'] as Mark[]) {
        const cases = twiceCases(m, mark);
        expect(cases).toHaveLength(8);
        // They are exactly the layouts whose path holds one critter of that mark.
        const one = allLayouts(m).filter((l) => doubledOf(l, mark) !== null);
        expect(cases.map((l) => JSON.stringify(l)).sort()).toEqual(one.map((l) => JSON.stringify(l)).sort());
      }
  });

  it('re-derives the enumeration: path leaves are one in 16, two in 40, three in 16 over all 72 layouts', () => {
    for (const mark of ['leaf', 'star'] as Mark[]) {
      const counts = new Map<number, number>();
      for (const l of ALL) {
        const marks = marksOf(l);
        const n = windowPositions(l.sunLeft, 'path').filter((p) => marks[p] === mark).length;
        counts.set(n, (counts.get(n) ?? 0) + 1);
      }
      expect(Object.fromEntries(counts)).toEqual({ 1: 16, 2: 40, 3: 16 });
    }
  });

  it('planRound(4) draws only from the case set, deterministically, and reaches every case', () => {
    const keys = new Set(CASES4.map(({ lay, side }) => JSON.stringify([lay, side])));
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const p = planRound(4, new Rng(seed));
      expect(planRound(4, new Rng(seed))).toEqual(p);
      const k = JSON.stringify([p.layout, p.pip]);
      expect(keys.has(k), k).toBe(true);
      seen.add(k);
      expect(p.twice).toBe(doubledOf(p.layout, p.pip === 'sun' ? 'leaf' : 'star'));
      expect([...p.chips].sort()).toEqual(['meadow-half-leaf', 'meadow-most-leaf', 'meadow-most-star']);
    }
    expect(seen.size).toBe(32);
  });

  it("Pip's tally is 13 sightings with 7 of Pip's mark; the doubled critter is on the path and on Pip's side", () => {
    for (const { lay, side } of CASES4) {
      const plan = plan4(lay, side);
      const mark: Mark = side === 'sun' ? 'leaf' : 'star';
      const t = pipTally(plan);
      expect(t.leaf + t.star).toBe(13);
      expect(t[mark]).toBe(7);
      const cards = { leaf: 0, star: 0 };
      for (const m of marksOf(lay)) cards[m]++;
      expect({ ...t, [mark]: t[mark] - 1 }).toEqual(cards);
      expect(cards).toEqual({ leaf: 6, star: 6 });
      const d = plan.twice!;
      expect(onPath(d)).toBe(true);
      expect(marksOf(lay)[d]).toBe(mark);
      expect(sideOf(lay.sunLeft, d)).toBe(side);
    }
  });

  it("step 1: every card is seen, Pip's claim is No, and Yes or Can't tell yet is one miss each", () => {
    for (const { lay, side } of CASES4) {
      const r = new SafariRound(plan4(lay, side));
      expect(r.seen.size).toBe(CARDS);
      expect(r.phase).toBe('stamp');
      expect(r.openWindows).toEqual([]);
      expect(r.answer).toBe('no');
      expect(r.pickCard(r.plan.twice!).kind).toBe('refused');
      expect(r.stamp('yes')).toMatchObject({ kind: 'miss', glow: false });
      expect(r.stamp('cant')).toMatchObject({ kind: 'miss', glow: true });
      expect(r.misses).toBe(2);
      expect(r.stamp('no')).toMatchObject({ kind: 'right', next: 'twice' });
      expect(r.phase).toBe('twice');
      expect(r.glowing).toBe(false);
    }
  });

  it('step 2: only the doubled card is accepted; others are one miss with the right reason', () => {
    for (const { lay, side } of CASES4) {
      const plan = plan4(lay, side);
      const marks = marksOf(lay);
      const mark: Mark = side === 'sun' ? 'leaf' : 'star';
      for (let p = 0; p < CARDS; p++) {
        const r = new SafariRound(plan);
        r.stamp('no');
        const out = r.pickCard(p);
        if (p === plan.twice) {
          expect(out).toEqual({ kind: 'found', card: p });
          expect(r.phase).toBe('fix');
          expect(r.misses).toBe(0);
        } else {
          expect(out).toMatchObject({
            kind: 'wrongCard',
            why: onPath(p) ? 'othermark' : 'offpath',
          });
          if (onPath(p)) expect(marks[p]).not.toBe(mark);
          expect(r.misses).toBe(1);
          expect(r.phase).toBe('twice');
        }
      }
    }
  });

  it('step 3: exactly the half chip is true; a false chip is one miss; it cannot finish twice', () => {
    for (const { lay, side } of CASES4) {
      const r = new SafariRound(plan4(lay, side));
      r.stamp('no');
      expect(r.chip(2).kind).toBe('refused');
      r.pickCard(r.plan.twice!);
      const truths = r.plan.chips.map((_, i) => r.chipTrue(i));
      expect(truths).toEqual([false, false, true]);
      expect(r.chip(0)).toMatchObject({ kind: 'miss', answer: 'chip' });
      expect(r.misses).toBe(1);
      expect(r.chip(2).kind).toBe('finished');
      expect(r.chip(2).kind).toBe('refused');
      expect(r.pickCard(r.plan.twice!).kind).toBe('refused');
    }
  });

  it('two misses at step 2 light the doubled card, and hints finish within three from every case', () => {
    for (const { lay, side } of CASES4) {
      const r = new SafariRound(plan4(lay, side));
      expect(follow(r)).toBe(3);
      const g = new SafariRound(plan4(lay, side));
      g.stamp('no');
      const wrong = [...Array(CARDS).keys()].filter((p) => p !== g.plan.twice);
      g.pickCard(wrong[0]);
      expect(g.glowing).toBe(false);
      expect(g.pickCard(wrong[1])).toMatchObject({ glow: true });
      expect(g.hintTarget()).toEqual({ card: g.plan.twice });
    }
  });
});

/** Every level 5 case: both mirrors, twenty two-and-two layouts each. */
const CASES5 = MIRRORS.flatMap((m) => pathCases(m));
const plan5 = (layout: Layout): RoundPlan => ({
  level: 5,
  layout,
  claims: ['meadow-half-leaf'],
  windows: [...WINDOWS],
  pip: 'path',
  chips: [],
  twice: null,
  covered: [],
});

describe('level 5, A path report that turns out right', () => {
  it('has twenty cases per mirror, 40 in all, two leaves and two stars on each path (4 on, 16 off)', () => {
    expect(CASES5).toHaveLength(40);
    for (const m of MIRRORS) {
      const cases = pathCases(m);
      expect(cases).toHaveLength(20);
      const onRow = (i: number) => i === 2 || i === 3;
      expect(cases.filter((l) => onRow(l.sunStar) && onRow(l.shadeLeaf))).toHaveLength(4);
      expect(cases.filter((l) => !onRow(l.sunStar) && !onRow(l.shadeLeaf))).toHaveLength(16);
      for (const l of cases) {
        const marks = marksOf(l);
        const path = windowPositions(m, 'path').map((p) => marks[p]);
        expect(path.filter((x) => x === 'leaf')).toHaveLength(2);
        expect(path.filter((x) => x === 'star')).toHaveLength(2);
      }
    }
  });

  it('planRound(5) draws only from the case set, deterministically, and reaches every case', () => {
    const keys = new Set(CASES5.map((l) => JSON.stringify(l)));
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const p = planRound(5, new Rng(seed));
      expect(planRound(5, new Rng(seed))).toEqual(p);
      const k = JSON.stringify(p.layout);
      expect(keys.has(k), k).toBe(true);
      seen.add(k);
    }
    expect(seen.size).toBe(40);
  });

  it("judge says Can't tell yet from the path, path and one side, and Yes with every card seen", () => {
    for (const l of CASES5) {
      const marks = marksOf(l);
      const j = (looks: WindowId[]) => judge('meadow-half-leaf', marks, seenBy(l.sunLeft, looks), l.sunLeft);
      expect(j(['path'])).toBe('cant');
      expect(j(['path', 'sun'])).toBe('cant');
      expect(j(['path', 'shade'])).toBe('cant');
      expect(j(['path', 'sun', 'shade'])).toBe('yes');
    }
  });

  it("step 1: only Pip's path is seen; Can't tell yet is free and opens the sides; Yes and No name Pip's look", () => {
    for (const l of CASES5) {
      const r = new SafariRound(plan5(l));
      expect(r.looks).toEqual(['path']);
      expect([...r.seen].sort((a, b) => a - b)).toEqual(windowPositions(l.sunLeft, 'path'));
      expect(r.phase).toBe('stamp');
      expect(r.openWindows).toEqual([]);
      expect(pathMiss(r.looks, 'yes')).toEqual({ line: 'sample.miss.path' });
      expect(pathMiss(r.looks, 'no')).toEqual({ line: 'sample.miss.path' });
      expect(r.stamp('yes')).toMatchObject({ kind: 'miss', answer: 'cant' });
      expect(r.stamp('no')).toMatchObject({ kind: 'miss', answer: 'cant' });
      expect(r.misses).toBe(2);
      expect(r.stamp('cant')).toEqual({ kind: 'right', stamp: 'cant', next: 'look' });
      expect(r.misses).toBe(2);
      expect(r.openWindows).toEqual(['sun', 'shade']);
    }
  });

  it("step 2: after either side Can't tell yet is free; Yes and No name the side still hidden", () => {
    for (const l of CASES5)
      for (const first of ['sun', 'shade'] as const) {
        const r = new SafariRound(plan5(l));
        r.stamp('cant');
        r.look(first);
        const other = first === 'sun' ? 'shade' : 'sun';
        expect(pathMiss(r.looks, 'yes')).toEqual({ line: 'sample.miss.notyet', side: other });
        expect(pathMiss(r.looks, 'no')).toEqual({ line: 'sample.miss.notyet', side: other });
        expect(r.stamp('yes')).toMatchObject({ kind: 'miss' });
        expect(r.stamp('no')).toMatchObject({ kind: 'miss' });
        expect(r.misses).toBe(2);
        expect(r.stamp('cant')).toMatchObject({ kind: 'right', next: 'look' });
        expect(r.misses).toBe(2);
        expect(r.openWindows).toEqual([other]);
      }
  });

  it("step 3: Yes finishes once; No and Can't tell yet are one miss each with their reasons", () => {
    for (const l of CASES5) {
      const r = new SafariRound(plan5(l));
      r.stamp('cant');
      r.look('shade');
      r.stamp('cant');
      r.look('sun');
      expect(r.seen.size).toBe(CARDS);
      expect(pathMiss(r.looks, 'no')).toEqual({ line: 'sample.miss.half' });
      expect(pathMiss(r.looks, 'cant')).toEqual({ line: 'sample.miss.seenall' });
      expect(r.stamp('no')).toMatchObject({ kind: 'miss', answer: 'yes' });
      expect(r.stamp('cant')).toMatchObject({ kind: 'miss', answer: 'yes' });
      expect(r.misses).toBe(2);
      expect(r.stamp('yes')).toEqual({ kind: 'right', stamp: 'yes', next: 'done' });
      expect(r.phase).toBe('done');
      expect(r.stamp('yes').kind).toBe('refused');
      expect(r.misses).toBe(2);
    }
  });

  it("hints finish within five from every case: Can't tell yet, sunny, Can't tell yet, shady, Yes", () => {
    for (const l of CASES5) {
      const r = new SafariRound(plan5(l));
      const seq: HintTarget[] = [];
      while (r.phase !== 'done') {
        const t = r.takeHint()!;
        seq.push(t);
        expect(apply(r, t)).toBe(true);
      }
      expect(seq).toEqual([
        { stamp: 'cant' },
        { window: 'sun' },
        { stamp: 'cant' },
        { window: 'shade' },
        { stamp: 'yes' },
      ]);
      expect([r.hints, r.misses]).toEqual([5, 0]);
    }
  });
});

/** Every level 6 case: both mirrors, 48 each (Pip's side, branch row, covered odd card, the other side's odd card). */
const CASES6 = MIRRORS.flatMap((m) => branchCases(m));
const plan6 = (c: (typeof CASES6)[number]): RoundPlan => ({
  level: 6,
  layout: c.layout,
  claims: [c.side === 'sun' ? 'sun-every-leaf' : 'shade-every-star'],
  windows: [...WINDOWS],
  pip: c.side,
  chips: [],
  twice: null,
  covered: branchPositions(c.layout.sunLeft, c.side, c.row),
});
const otherSide = (side: 'sun' | 'shade') => (side === 'sun' ? 'shade' : 'sun');
const claimsOf = (side: 'sun' | 'shade') =>
  side === 'sun'
    ? { every: 'sun-every-leaf', most: 'sun-most-leaf', some: 'sun-some-star' }
    : { every: 'shade-every-star', most: 'shade-most-star', some: 'shade-some-leaf' };

describe('level 6, A window that changes', () => {
  it("has 96 cases, the branch on a non-path row of Pip's side with the side's odd card under it", () => {
    expect(CASES6).toHaveLength(96);
    expect(new Set(CASES6.map((c) => JSON.stringify(c))).size).toBe(96);
    for (const c of CASES6) {
      const covered = branchPositions(c.layout.sunLeft, c.side, c.row);
      expect(covered).toHaveLength(2);
      for (const p of covered) {
        expect(onPath(p)).toBe(false);
        expect(sideOf(c.layout.sunLeft, p)).toBe(c.side);
      }
      const marks = marksOf(c.layout);
      const mark: Mark = c.side === 'sun' ? 'leaf' : 'star';
      const four = sidePositions(c.layout.sunLeft, c.side).filter((p) => !covered.includes(p));
      expect(
        four.every((p) => marks[p] === mark),
        "Pip's four all carry Pip's mark",
      ).toBe(true);
      expect(covered.filter((p) => marks[p] !== mark)).toHaveLength(1);
    }
  });

  it('planRound(6) draws only from the case set, deterministically, and reaches every case', () => {
    const keys = new Set(CASES6.map((c) => JSON.stringify([c.layout, c.side, plan6(c).covered])));
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed++) {
      const p = planRound(6, new Rng(seed));
      expect(planRound(6, new Rng(seed))).toEqual(p);
      expect(p.claims).toEqual([p.pip === 'sun' ? 'sun-every-leaf' : 'shade-every-star']);
      const k = JSON.stringify([p.layout, p.pip, p.covered]);
      expect(keys.has(k), k).toBe(true);
      seen.add(k);
    }
    expect(seen.size).toBeGreaterThan(80);
    for (let seed = 0; seed < 200; seed++) expect(planRound(6, new Rng(seed)).covered).toHaveLength(2);
  });

  it("judge matches the definition's table in all 96 cases", () => {
    for (const c of CASES6) {
      const { sunLeft } = c.layout;
      const marks = marksOf(c.layout);
      const covered = branchPositions(sunLeft, c.side, c.row);
      const four = sidePositions(sunLeft, c.side).filter((p) => !covered.includes(p));
      const ids = claimsOf(c.side);
      const j = (id: string, extra: WindowId[]) => {
        const seen = new Set([...four, ...seenBy(sunLeft, extra)].filter((p) => !covered.includes(p)));
        return judge(id as ClaimId, marks, seen, sunLeft);
      };
      for (const extra of [[], ['path'], [otherSide(c.side)], ['path', otherSide(c.side)]] as WindowId[][]) {
        expect(j(ids.every, extra)).toBe('cant');
        expect(j(ids.most, extra)).toBe('yes');
        expect(j(ids.some, extra)).toBe('cant');
      }
      for (const id of [...CLAIM_IDS].filter((i) => CLAIMS[i].scope !== c.side))
        expect(j(id, []), id).toBe('cant');
      const whole = new Set(sidePositions(sunLeft, c.side));
      expect(judge(ids.every as ClaimId, marks, whole, sunLeft)).toBe('no');
      expect(judge(ids.most as ClaimId, marks, whole, sunLeft)).toBe('yes');
      expect(judge(ids.some as ClaimId, marks, whole, sunLeft)).toBe('yes');
    }
  });

  it("Pip's look counts only four cards; Pip's window is offered again only after the branch moves", () => {
    for (const c of CASES6) {
      const r = new SafariRound(plan6(c));
      const covered = r.plan.covered;
      expect(r.seen.size).toBe(4);
      for (const p of covered) expect(r.seen.has(p)).toBe(false);
      expect(r.branchDown).toBe(true);
      expect(r.phase).toBe('stamp');
      expect(r.openWindows).toEqual([]);
      r.stamp('cant');
      expect(r.branchDown).toBe(false);
      expect(r.seen.size).toBe(4);
      for (const p of covered) expect(r.seen.has(p)).toBe(false);
      expect(r.openWindows).toEqual([...WINDOWS]);
    }
  });

  it("step 1: Can't tell yet is free and moves the branch; Yes and No are one miss each naming the branch", () => {
    for (const c of CASES6) {
      const r = new SafariRound(plan6(c));
      expect(r.branchMiss('yes')).toEqual({ line: 'sample.miss.branch' });
      expect(r.branchMiss('no')).toEqual({ line: 'sample.miss.branch' });
      expect(r.stamp('yes')).toMatchObject({ kind: 'miss', answer: 'cant' });
      expect(r.stamp('no')).toMatchObject({ kind: 'miss', answer: 'cant', glow: true });
      expect(r.branchDown).toBe(true);
      expect(r.stamp('cant')).toEqual({ kind: 'right', stamp: 'cant', next: 'look' });
      expect(r.misses).toBe(2);
    }
  });

  it("step 2: after the path or the other side Can't tell yet is free; Yes and No name the two the branch hid", () => {
    for (const c of CASES6)
      for (const w of ['path', otherSide(c.side)] as WindowId[]) {
        const r = new SafariRound(plan6(c));
        r.stamp('cant');
        expect(r.look(w).kind).toBe('looked');
        expect(r.answer).toBe('cant');
        expect(r.branchMiss('yes')).toEqual({ line: 'sample.miss.hidtwo' });
        expect(r.branchMiss('no')).toEqual({ line: 'sample.miss.hidtwo' });
        expect(r.stamp('no')).toMatchObject({ kind: 'miss' });
        expect(r.stamp('yes')).toMatchObject({ kind: 'miss' });
        expect(r.stamp('cant')).toMatchObject({ kind: 'right', next: 'look' });
        expect(r.misses).toBe(2);
        expect(r.openWindows).toEqual(WINDOWS.filter((x) => x !== w));
      }
  });

  it("step 3: through Pip's window No finishes once; Yes and Can't tell yet are one miss each with their reasons", () => {
    for (const c of CASES6) {
      const r = new SafariRound(plan6(c));
      r.stamp('cant');
      r.look('path');
      r.stamp('cant');
      r.look(c.side);
      for (const p of sidePositions(c.layout.sunLeft, c.side)) expect(r.seen.has(p)).toBe(true);
      expect(r.answer).toBe('no');
      expect(r.branchMiss('yes')).toEqual({ line: 'sample.miss.seen' });
      expect(r.branchMiss('cant')).toEqual({ line: 'sample.miss.all' });
      const n = r.seenCounts(c.side);
      expect(c.side === 'sun' ? [n.leaf, n.star] : [n.star, n.leaf]).toEqual([5, 1]);
      expect(r.stamp('yes')).toMatchObject({ kind: 'miss', answer: 'no' });
      expect(r.stamp('cant')).toMatchObject({ kind: 'miss', answer: 'no' });
      expect(r.stamp('no')).toEqual({ kind: 'right', stamp: 'no', next: 'done' });
      expect(r.stamp('no').kind).toBe('refused');
      expect(r.misses).toBe(2);
    }
  });

  it("hints (and the ghost finger, which follows them) finish within three: Can't tell yet, Pip's window, No", () => {
    for (const c of CASES6) {
      const r = new SafariRound(plan6(c));
      const seq: HintTarget[] = [];
      while (r.phase !== 'done') {
        const t = r.takeHint()!;
        seq.push(t);
        expect(apply(r, t)).toBe(true);
      }
      expect(seq).toEqual([{ stamp: 'cant' }, { window: c.side }, { stamp: 'no' }]);
      expect([r.hints, r.misses]).toEqual([3, 0]);
    }
  });
});

describe('grown-up window stamps', () => {
  it('places first, middle at 4, top at 6 and clean at 6 on the 3–6 ladder', () => {
    expect(goalsFor(LEVELS.grownup!)).toEqual([
      { kind: 'first', level: null },
      { kind: 'middle', level: 4 },
      { kind: 'top', level: 6 },
      { kind: 'clean', level: 6 },
    ]);
  });
});
