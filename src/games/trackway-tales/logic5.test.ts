import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  accepted,
  answer,
  BIG_ROW_OFF,
  caseById,
  check,
  columnDiff,
  fits,
  firstMismatch,
  help,
  informativeSpot,
  isPair,
  LITTLE_PAD,
  LITTLE_ROW_OFF,
  makeRound,
  makersFor,
  markY,
  MOVEMENTS,
  observed,
  orderedSpots,
  roundState,
  stamp,
  trackLayout,
  type Mark,
  type Maker,
  type MoveId,
  type PairId,
  type Round,
} from './logic';
import { UPRIGHT_VIEWS } from '../upright-check';

const PAIRS: PairId[] = [
  'walk+walk-back',
  'walk-back+walk',
  'walk+hop-back',
  'hop+walk-then-hop',
  'hop+walk',
  'walk+walk-then-hop',
];
const mk = (m: Mark) => `${m.maker ?? 0}:${m.lane}:${m.col}:${m.row}:${m.heading}`;
const roundOf = (id: 'L5-cross' | 'L5-hidden'): Round => {
  const c = caseById(id);
  return { c, cards: [...c.cards, 'cant-tell'], magnified: null };
};

describe('level 5: two creatures', () => {
  it('stampPair is the big stamp (maker 0) then the little stamp (maker 1), with no key collision', () => {
    for (const p of PAIRS) {
      const [big, little] = p.split('+') as MoveId[];
      expect(isPair(p)).toBe(true);
      expect(MOVEMENTS[p].little).toBe(little);
      const want = [
        ...stamp(MOVEMENTS[big], 8).map((m) => ({ ...m, maker: 0 as Maker })),
        ...stamp(MOVEMENTS[little], 8).map((m) => ({ ...m, maker: 1 as Maker })),
      ];
      expect(stamp(MOVEMENTS[p], 8).map(mk)).toEqual(want.map(mk));
      const keys = stamp(MOVEMENTS[p], 8).map(mk);
      expect(new Set(keys).size).toBe(keys.length);
      expect(stamp(MOVEMENTS[p], 8).every((m) => m.lane === 0)).toBe(true);
    }
  });

  it('accepted and answer match the table', () => {
    expect(accepted(caseById('L5-cross'))).toEqual(['walk+walk-back']);
    expect(answer(caseById('L5-cross'))).toBe('walk+walk-back');
    expect(accepted(caseById('L5-hidden')).sort()).toEqual(['hop+walk', 'hop+walk-then-hop']);
    expect(answer(caseById('L5-hidden'))).toBe('cant-tell');
    expect(observed(caseById('L5-cross')).marks).toHaveLength(16);
  });

  it('each wrong card first differs where the table says, never in the puddle', () => {
    const cross = observed(caseById('L5-cross'));
    const a = firstMismatch(MOVEMENTS['walk-back+walk'], cross)!;
    expect([a.maker, a.col, a.kind]).toEqual([0, 7, 'toe']);
    const b = firstMismatch(MOVEMENTS['walk+hop-back'], cross)!;
    expect([b.maker, b.col, b.kind]).toEqual([1, 7, 'extra']);
    const hid = caseById('L5-hidden');
    const c = firstMismatch(MOVEMENTS['walk+walk-then-hop'], observed(hid))!;
    expect([c.maker, c.col, c.kind]).toEqual([0, 0, 'missing']);
    for (const id of ['L5-cross', 'L5-hidden'] as const)
      for (const card of caseById(id).cards) {
        const o = observed(caseById(id));
        const m = firstMismatch(MOVEMENTS[card], o);
        if (m && o.puddle) expect(m.col < o.puddle.from || m.col > o.puddle.to).toBe(true);
        expect(m === null).toBe(fits(MOVEMENTS[card], o));
      }
  });

  it('orderedSpots visits the big walker then the little, in each walker heading, skipping the puddle', () => {
    const o = observed(caseById('L5-cross'));
    const s = orderedSpots(MOVEMENTS['walk-back+walk'], o);
    expect(s.map((x) => `${x.maker}:${x.col}`)).toEqual([
      ...[7, 6, 5, 4, 3, 2, 1, 0].map((c) => `0:${c}`),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((c) => `1:${c}`),
    ]);
    const h = orderedSpots(MOVEMENTS['hop+walk'], observed(caseById('L5-hidden')));
    expect(h.every((x) => x.col < 3)).toBe(true);
    expect(h).toHaveLength(6);
  });

  it('L5-cross is not decidable by position alone: ignoring makers the two cards leave the same rows', () => {
    const rows = (id: MoveId) =>
      stamp(MOVEMENTS[id], 8)
        .map((m) => `${m.col}:${m.row}`)
        .sort();
    expect(rows('walk-back+walk')).toEqual(rows('walk+walk-back'));
    // ... but the toes (with makers) differ.
    expect(fits(MOVEMENTS['walk-back+walk'], observed(caseById('L5-cross')))).toBe(false);
  });

  it('L5-hidden is ambiguous because of the puddle', () => {
    const c = caseById('L5-hidden');
    const o = observed(c);
    expect(o.marks.filter((m) => m.maker === 1).map((m) => `${m.col}${m.row}`)).toEqual(['00', '11', '20']);
    expect(o.marks).toHaveLength(7);
    const noPuddle = { ...o, puddle: undefined, marks: stamp(MOVEMENTS[c.observedFrom], 8) };
    expect(fits(MOVEMENTS['hop+walk-then-hop'], noPuddle)).toBe(true);
    expect(fits(MOVEMENTS['hop+walk'], noPuddle)).toBe(false);
    const mm = firstMismatch(MOVEMENTS['hop+walk'], noPuddle)!;
    expect([mm.maker, mm.col]).toEqual([1, 3]);
    expect(columnDiff(MOVEMENTS['hop+walk'], noPuddle, { lane: 0, col: 3, maker: 1 })).not.toBeNull();
  });

  it("rounds over 500 seeds: both cases, permutation, Can't tell last, magnified is a visible maker 1 mark", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const r = makeRound(5, new Rng(i));
      seen.add(r.c.id);
      expect(r.c.level).toBe(5);
      expect(r.cards[r.cards.length - 1]).toBe('cant-tell');
      expect(r.cards.slice(0, -1).sort()).toEqual([...r.c.cards].sort());
      const o = observed(r.c);
      expect(r.magnified).not.toBeNull();
      expect(r.magnified!.maker).toBe(1);
      expect(o.marks.map(mk)).toContain(mk(r.magnified!));
      expect(makeRound(5, new Rng(i))).toEqual(r);
    }
    expect([...seen].sort()).toEqual(['L5-cross', 'L5-hidden']);
  });

  it('the authored first round is L5-cross with the table cards and the little column 0 mark', () => {
    const r = makeRound(5, new Rng(1), true);
    expect(r.c.id).toBe('L5-cross');
    expect(r.cards).toEqual(['walk-back+walk', 'walk+hop-back', 'walk+walk-back', 'cant-tell']);
    expect(r.magnified).toMatchObject({ col: 0, maker: 1, lane: 0 });
    expect(observed(r.c).marks.map(mk)).toContain(mk(r.magnified!));
  });

  it("accounting: hidden fit then Can't tell has no miss; cross Can't tell is a miss; three wrong then glow is one hint", () => {
    const s = roundState(roundOf('L5-hidden'));
    expect(check(s, 'hop+walk')).toMatchObject({ kind: 'both-fit', other: 'hop+walk-then-hop' });
    expect(check(s, 'cant-tell')).toEqual({ kind: 'right', card: 'cant-tell' });
    expect(s.misses).toBe(0);

    const t = roundState(roundOf('L5-cross'));
    expect(check(t, 'cant-tell')).toMatchObject({
      kind: 'cant-tell-wrong',
      fit: 'walk+walk-back',
      glow: false,
    });
    expect(t.misses).toBe(1);

    const u = roundState(roundOf('L5-cross'));
    expect(check(u, 'walk-back+walk')).toMatchObject({
      kind: 'wrong',
      maker: 0,
      col: 7,
      mismatch: 'toe',
      glow: false,
    });
    expect(check(u, 'walk+hop-back')).toMatchObject({
      kind: 'wrong',
      maker: 1,
      col: 7,
      mismatch: 'extra',
      glow: true,
    });
    expect(check(u, 'cant-tell')).toMatchObject({ kind: 'cant-tell-wrong', glow: false });
    expect(u.hints).toBe(1);
    expect(help(u)).toBe(false);
    expect(u.hints).toBe(1);
    expect(check(u, 'walk+walk-back')).toEqual({ kind: 'right', card: 'walk+walk-back' });
  });

  it('a hint points at a spot where some wrong card differs, in the fixed order', () => {
    for (const id of ['L5-cross', 'L5-hidden'] as const) {
      const c = caseById(id);
      const o = observed(c);
      const wrong = c.cards.filter((x) => !fits(MOVEMENTS[x], o));
      const sp = informativeSpot(c, c.cards)!;
      expect(sp).not.toBeNull();
      expect(wrong.some((x) => columnDiff(MOVEMENTS[x], o, sp))).toBe(true);
    }
    expect(informativeSpot(caseById('L5-cross'), ['walk+hop-back', 'walk-back+walk'])).toMatchObject({
      maker: 0,
      col: 0,
    });
  });

  it('level 5 has two makers and the pad rows leave a gap of at least 4 units between sizes', () => {
    expect(makersFor(5)).toBe(2);
    expect(makersFor(4)).toBe(1);
    expect(LITTLE_PAD).toBeGreaterThanOrEqual(0.6);
    expect(BIG_ROW_OFF).toBe(52);
    expect(LITTLE_ROW_OFF).toBe(16);
    // drawPad: ellipse half-height 18*s, toe dots at +-13*s radius 6.5*s, so half-height 19.5*s.
    const half = (s: number) => 19.5 * s;
    const views = { ...UPRIGHT_VIEWS, landscape: computeView(1024, 768), phone: computeView(844, 390) };
    for (const v of Object.values(views)) {
      const L = trackLayout(v, 5);
      const y = (maker: Maker, row: 0 | 1) => markY(L.mud, { lane: 0, row, maker }, 1, 2);
      const bigTop = y(0, 0),
        bigBot = y(0, 1),
        litTop = y(1, 0),
        litBot = y(1, 1);
      expect(litTop - half(LITTLE_PAD) - (bigTop + half(1))).toBeGreaterThanOrEqual(4);
      expect(bigBot - half(1) - (litBot + half(LITTLE_PAD))).toBeGreaterThanOrEqual(4);
      expect(litBot - half(LITTLE_PAD) - (litTop + half(LITTLE_PAD))).toBeGreaterThanOrEqual(4);
      // Everything stays inside the strip.
      expect(bigTop - half(1)).toBeGreaterThanOrEqual(L.mud.y);
      expect(bigBot + half(1)).toBeLessThanOrEqual(L.mud.y + L.mud.h);
    }
  });
});
