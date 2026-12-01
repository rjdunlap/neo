import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CELLS,
  CLAIMS,
  CLAIM_IDS,
  PLACES,
  Round,
  cellsOf,
  claimOf,
  holds,
  judge,
  layouts,
  makeCase,
  scopeCells,
  seenBy,
  sideOf,
  type ClaimId,
  type Glow,
  type Meadow,
  type Place,
  type Verdict,
} from './logic';
import { VOICE } from './voice';
import { HOW_TO } from './howto';

const ALL = new Set([...Array(CELLS).keys()]);
const LOOK_SETS: Place[][] = [
  [],
  ['sunny'],
  ['shady'],
  ['path'],
  ['sunny', 'shady'],
  ['sunny', 'path'],
  ['shady', 'path'],
  ['sunny', 'shady', 'path'],
];

/** The definition's evaluator, the slow way: every fill of the hidden cards in the claim's place. */
function brute(id: ClaimId, m: Meadow, seen: ReadonlySet<number>): Verdict {
  const c = claimOf(id);
  const cells = scopeCells(c.scope, m.sunnyLeft);
  const hidden = cells.filter((i) => !seen.has(i));
  let yes = 0,
    no = 0;
  for (let mask = 0; mask < 1 << hidden.length; mask++) {
    const count = cells.filter((i) => {
      const h = hidden.indexOf(i);
      const mark = h < 0 ? m.marks[i] : mask & (1 << h) ? 'leaf' : 'star';
      return mark === c.mark;
    }).length;
    if (holds(c.word, count, cells.length)) yes++;
    else no++;
  }
  return no === 0 ? 'yes' : yes === 0 ? 'no' : 'cant';
}

const both = [...layouts(true), ...layouts(false)];
const tally = (id: ClaimId, looks: Place[], sunnyLeft = true) => {
  const out = { yes: 0, no: 0, cant: 0 };
  for (const m of layouts(sunnyLeft)) out[judge(id, m, seenBy(looks, sunnyLeft))]++;
  return out;
};

describe('the meadow', () => {
  it('has 36 layouts per mirror, five and one on the sunny side, one and five on the shady', () => {
    for (const left of [true, false]) {
      const ls = layouts(left);
      expect(ls.length).toBe(36);
      expect(new Set(ls.map((m) => m.marks.join())).size).toBe(36);
      for (const m of ls) {
        const count = (p: Place, mark: string) => cellsOf(p, left).filter((i) => m.marks[i] === mark).length;
        expect([count('sunny', 'leaf'), count('sunny', 'star')]).toEqual([5, 1]);
        expect([count('shady', 'leaf'), count('shady', 'star')]).toEqual([1, 5]);
        // The path shows two and two only when neither odd card is on it, or both are (the definition said always).
        const odd = cellsOf('path', left).filter(
          (i) => m.marks[i] !== (sideOf(i, left) === 'sunny' ? 'leaf' : 'star'),
        );
        expect(count('path', 'leaf')).toBe(
          2 +
            odd.filter((i) => sideOf(i, left) === 'shady').length -
            odd.filter((i) => sideOf(i, left) === 'sunny').length,
        );
      }
    }
  });
  it('splits the sides by columns, the path is two sunny and two shady', () => {
    for (const left of [true, false]) {
      expect(cellsOf('sunny', left).length).toBe(6);
      expect(cellsOf('path', left).map((i) => sideOf(i, left))).toEqual(
        left ? ['sunny', 'sunny', 'shady', 'shady'] : ['shady', 'shady', 'sunny', 'sunny'],
      );
    }
  });
});

describe('judge', () => {
  it('matches every fill of the hidden cards, over both mirrors, every claim and every set of looks', () => {
    for (const m of both)
      for (const id of CLAIM_IDS)
        for (const looks of LOOK_SETS) {
          const seen = seenBy(looks, m.sunnyLeft);
          expect(judge(id, m, seen), `${id} ${looks.join('+')}`).toBe(brute(id, m, seen));
        }
  });
  it('says Can’t tell yet to everything with nothing seen and settles everything with every window open', () => {
    for (const m of both)
      for (const id of CLAIM_IDS) {
        expect(judge(id, m, new Set())).toBe('cant');
        expect(judge(id, m, ALL)).not.toBe('cant');
      }
  });
  it('gives the claim table’s answers once the place is fully seen', () => {
    const want: Record<ClaimId, Verdict> = {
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
    for (const m of both) for (const id of CLAIM_IDS) expect(judge(id, m, ALL)).toBe(want[id]);
  });
  it('re-derives the enumeration table count for count', () => {
    for (const id of ['sun-most-leaf', 'sun-every-leaf', 'sun-some-star'] as ClaimId[]) {
      expect(tally(id, ['sunny']).cant).toBe(0);
      expect(tally(id, ['sunny', 'path']).cant).toBe(0);
      expect(tally(id, ['shady']).cant).toBe(36);
    }
    expect(tally('sun-most-leaf', ['path']).cant).toBe(36);
    expect(tally('sun-most-leaf', ['shady', 'path']).cant).toBe(36);
    for (const id of ['sun-every-leaf', 'sun-some-star'] as ClaimId[])
      for (const looks of [['path'], ['shady', 'path']] as Place[][]) expect(tally(id, looks).cant).toBe(24);
    for (const id of ['shade-every-star', 'shade-some-leaf'] as ClaimId[])
      for (const looks of [['path'], ['sunny', 'path']] as Place[][]) expect(tally(id, looks).cant).toBe(24);
    expect(tally('shade-most-star', ['sunny', 'path']).cant).toBe(36);
    for (const id of ['meadow-most-leaf', 'meadow-most-star', 'meadow-half-leaf'] as ClaimId[])
      for (const p of PLACES) expect(tally(id, [p]).cant).toBe(36);
    expect(tally('meadow-most-leaf', ['sunny', 'shady'])).toEqual({ yes: 0, no: 36, cant: 0 });
    expect(tally('meadow-most-star', ['sunny', 'shady'])).toEqual({ yes: 0, no: 36, cant: 0 });
    expect(tally('meadow-half-leaf', ['sunny', 'shady'])).toEqual({ yes: 36, no: 0, cant: 0 });
    expect(tally('meadow-most-leaf', ['shady', 'path'])).toEqual({ yes: 0, no: 12, cant: 24 });
    expect(tally('meadow-most-leaf', ['sunny', 'path']).cant).toBe(36);
    expect(tally('meadow-most-star', ['sunny', 'path'])).toEqual({ yes: 0, no: 12, cant: 24 });
    expect(tally('meadow-most-star', ['shady', 'path']).cant).toBe(36);
    for (const looks of [
      ['sunny', 'path'],
      ['shady', 'path'],
    ] as Place[][])
      expect(tally('meadow-half-leaf', looks).cant).toBe(36);
  });
  it('treats hidden cards as either mark: a sunny look alone cannot settle the meadow, though the split would', () => {
    for (const m of layouts(true)) expect(judge('meadow-most-leaf', m, seenBy(['sunny'], true))).toBe('cant');
  });
  it('reads most as more than half and half as exactly half', () => {
    expect(holds('most', 3, 6)).toBe(false);
    expect(holds('most', 4, 6)).toBe(true);
    expect(holds('most', 6, 12)).toBe(false);
    expect(holds('half', 6, 12)).toBe(true);
    expect(holds('half', 7, 12)).toBe(false);
    expect(holds('every', 5, 6)).toBe(false);
    expect(holds('some', 1, 6)).toBe(true);
  });
});

/** Play a round by following `next()` (or hints), returning the round. */
function follow(r: Round, useHints = false, limit = 20): Round {
  for (let n = 0; n < limit && r.phase !== 'done'; n++) {
    const g = useHints ? r.hint() : r.next();
    act(r, g!);
  }
  return r;
}
function act(r: Round, g: Glow) {
  if (g.kind === 'window') expect(r.look(g.place)).toBe(true);
  else if (g.kind === 'stamp') {
    const res = r.stamp(g.verdict);
    expect(res.kind === 'right' || res.kind === 'cant-ok').toBe(true);
    if (r.phase === 'fix') r.enterFix();
  } else expect(r.choose(g.index).kind).toBe('right');
}

describe('the round', () => {
  it('refuses stamps before a look, and a second look while a stamp is due', () => {
    for (let s = 0; s < 50; s++) {
      const c = makeCase(2, new Rng(s));
      const r = new Round(c);
      expect(r.stamp('cant')).toEqual({ kind: 'refused' });
      expect(r.stamp('yes')).toEqual({ kind: 'refused' });
      expect(r.look('sunny')).toBe(true);
      expect(r.look('shady')).toBe(false);
      expect(r.look('path')).toBe(false);
      expect(r.open).toEqual([]);
    }
  });
  it('brings the windows back only after a correct Can’t tell yet', () => {
    const c = makeCase(2, new Rng(1));
    c.claims = ['meadow-half-leaf'];
    const r = new Round(c);
    r.look('path');
    expect(r.stamp('yes').kind).toBe('miss');
    expect(r.open).toEqual([]);
    expect(r.stamp('cant')).toEqual({ kind: 'cant-ok' });
    expect(r.open.sort()).toEqual(['shady', 'sunny']);
    expect(r.misses).toBe(1);
  });
  it('level 1 offers one side, and both its claims are settled by that look', () => {
    for (let s = 0; s < 200; s++) {
      const c = makeCase(1, new Rng(s));
      expect(c.offered.length).toBe(1);
      expect(c.claims.length).toBe(2);
      const seen = seenBy(c.offered, c.meadow.sunnyLeft);
      for (const id of c.claims) {
        expect(claimOf(id).scope).toBe(c.offered[0]);
        expect(judge(id, c.meadow, seen)).not.toBe('cant');
      }
    }
  });
  it('level 1 counts Can’t tell yet as a miss once the side is seen', () => {
    const r = new Round(makeCase(1, new Rng(3)));
    r.look(r.c.offered[0]);
    const res = r.stamp('cant');
    expect(res).toMatchObject({ kind: 'miss', reason: { kind: 'settled', all: true } });
  });
  it('level 3: Pip’s claim is Can’t tell yet from Pip’s look, still after the path, and No after the other side', () => {
    for (const m of both)
      for (const pip of ['sunny', 'shady'] as const) {
        const id: ClaimId = pip === 'sunny' ? 'meadow-most-leaf' : 'meadow-most-star';
        expect(judge(id, m, seenBy([pip], m.sunnyLeft))).toBe('cant');
        expect(judge(id, m, seenBy([pip, 'path'], m.sunnyLeft))).toBe('cant');
        expect(judge(id, m, seenBy([pip, pip === 'sunny' ? 'shady' : 'sunny'], m.sunnyLeft))).toBe('no');
      }
    for (let s = 0; s < 100; s++) {
      const r = new Round(makeCase(3, new Rng(s)));
      expect(r.phase).toBe('stamp');
      expect(r.stamp('yes')).toMatchObject({ kind: 'miss', reason: { kind: 'only', pip: true } });
    }
  });
  it('level 3 chips: exactly the true ones are accepted, at least one shows, and a false one says why', () => {
    for (let s = 0; s < 200; s++) {
      const c = makeCase(3, new Rng(s));
      expect(c.chips.length).toBe(3);
      const truth = c.chips.map((id) => judge(id, c.meadow, ALL) === 'yes');
      expect(truth.filter(Boolean).length).toBe(1);
    }
    for (let s = 0; s < 50; s++) {
      const c = makeCase(3, new Rng(s));
      const r = new Round(c);
      while (r.phase !== 'fix') act(r, r.next()!);
      r.enterFix();
      c.chips.forEach((id, i) => {
        if (judge(id, c.meadow, ALL) === 'yes') return;
        const res = r.choose(i);
        expect(res.kind).toBe('miss');
      });
      expect(r.choose(r.trueChips[0]).kind).toBe('right');
      expect(r.phase).toBe('done');
      expect(r.choose(r.trueChips[0])).toEqual({ kind: 'refused' });
    }
  });
  it('the path after Pip’s side is a correct Can’t tell yet, then one more look', () => {
    const r = new Round(makeCase(3, new Rng(7)));
    expect(r.stamp('cant').kind).toBe('cant-ok');
    r.look('path');
    expect(r.stamp('cant').kind).toBe('cant-ok');
    expect(r.open.length).toBe(1);
    r.look(r.open[0]);
    expect(r.stamp('no')).toMatchObject({ kind: 'right', next: 'fix' });
    expect(r.misses).toBe(0);
  });
  it('a correct Can’t tell yet, looks and card taps never count; two misses light the answer', () => {
    const c = makeCase(2, new Rng(9));
    c.claims = ['sun-most-leaf'];
    const r = new Round(c);
    r.look('shady');
    expect(r.stamp('cant').kind).toBe('cant-ok');
    r.look('sunny');
    expect(r.stamp('no')).toMatchObject({ kind: 'miss', glow: false });
    expect(r.stamp('cant')).toMatchObject({ kind: 'miss', glow: true });
    expect(r.glow).toEqual({ kind: 'stamp', verdict: 'yes' });
    expect([r.misses, r.hints]).toEqual([2, 0]);
    expect(r.stamp('yes')).toMatchObject({ kind: 'right', next: 'done' });
    expect(r.stamp('yes')).toEqual({ kind: 'refused' });
  });
  it('hints lead to a finished round within the stated bounds, and the deciding window is the claim’s side', () => {
    for (let s = 0; s < 200; s++)
      for (const lv of [1, 2, 3]) {
        const c = makeCase(lv, new Rng(s));
        const r = new Round(c);
        const first = r.c.claims[0];
        if (lv === 2) {
          const g = r.hint();
          const scope = claimOf(first).scope;
          expect(g).toEqual({ kind: 'window', place: scope === 'meadow' ? 'sunny' : scope });
          r.hints = 0;
          r.glow = null;
        }
        follow(r, true);
        expect(r.phase).toBe('done');
        expect(r.misses).toBe(0);
        const bound = lv === 1 ? 4 : lv === 3 ? 4 : claimOf(first).scope === 'meadow' ? 4 : 2;
        expect(r.hints, `level ${lv} seed ${s}`).toBeLessThanOrEqual(bound);
      }
  });
  it('asking for the same hint again counts nothing', () => {
    const r = new Round(makeCase(2, new Rng(4)));
    r.hint();
    r.hint();
    expect(r.hints).toBe(1);
  });
  it('the ghost finger finishes every level from every seed without a miss', () => {
    for (let s = 0; s < 200; s++)
      for (const lv of [1, 2, 3]) {
        const r = follow(new Round(makeCase(lv, new Rng(s))));
        expect(r.phase).toBe('done');
        expect([r.misses, r.hints]).toEqual([0, 0]);
      }
  });
  it('seeds give deterministic rounds; level 2 draws side claims more often than meadow ones', () => {
    for (let s = 0; s < 50; s++) expect(makeCase(2, new Rng(s))).toEqual(makeCase(2, new Rng(s)));
    let meadow = 0;
    for (let s = 0; s < 600; s++) if (claimOf(makeCase(2, new Rng(s)).claims[0]).scope === 'meadow') meadow++;
    expect(meadow).toBeGreaterThan(120);
    expect(meadow).toBeLessThan(280);
  });
});

describe('voice and how-to', () => {
  it('has a line for every claim and none says probably, likely, chance or random', () => {
    for (const c of CLAIMS) expect(VOICE[`sample.claim.${c.id}` as keyof typeof VOICE]).toBeDefined();
    const text = JSON.stringify(VOICE) + JSON.stringify(HOW_TO);
    expect(text).not.toMatch(/probabl|likely|chance|random/i);
  });
  it('has how-to steps inside the school window', () => {
    for (const st of HOW_TO.steps) if (typeof st !== 'string') expect(st.to).toBeLessThanOrEqual(3);
  });
});
