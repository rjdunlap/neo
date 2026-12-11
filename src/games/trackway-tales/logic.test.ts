import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  accepted,
  answer,
  caseById,
  CASES,
  check,
  CHECK_H,
  CHECK_W,
  colX,
  contacts,
  CARD_H,
  CARD_W,
  COLS,
  firstMismatch,
  fits,
  glowing,
  help,
  informativeSpot,
  LANE_PAD,
  LANE_ROW_OFF,
  lanesFor,
  markY,
  pathEnd,
  pathK,
  pathPoint,
  inPuddle,
  LENS_R,
  makeRound,
  MARK,
  MOVE_IDS,
  MOVEMENTS,
  nearestCol,
  observed,
  petCorner,
  PLAY_R,
  remaining,
  roundState,
  rowY,
  shellButtons,
  SLOT_H,
  SLOT_W,
  stamp,
  trackLayout,
  type CardId,
  type Case,
  type Rect,
  type Round,
} from './logic';

const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};

const sig = (marks: { col: number; row: number; heading: number }[]) =>
  marks.map((m) => `${m.col}${m.row ? 'b' : 't'}${m.heading > 0 ? '>' : '<'}`).join(' ');
const roundOf = (
  c: Case,
  cards: CardId[] = [...c.cards, ...(c.level >= 3 ? ['cant-tell' as const] : [])],
): Round => ({ c, cards, magnified: null });

describe('the toy model', () => {
  it('stamps deterministically on 4, 6 and 8 columns', () => {
    for (const id of MOVE_IDS)
      for (const cols of [4, 6, 8]) expect(stamp(MOVEMENTS[id], cols)).toEqual(stamp(MOVEMENTS[id], cols));
  });

  it('walks one foot then the other, never two in a row on one half', () => {
    for (const cols of [4, 6, 8]) {
      const m = stamp(MOVEMENTS.walk, cols);
      expect(m).toHaveLength(cols);
      for (let i = 1; i < m.length; i++) expect(m[i].row).not.toBe(m[i - 1].row);
    }
    expect(sig(stamp(MOVEMENTS.walk, 4))).toBe('0t> 1b> 2t> 3b>');
  });

  it('hops with both feet in one column, then skips one', () => {
    for (const cols of [4, 6, 8]) {
      const m = stamp(MOVEMENTS.hop, cols);
      for (let c = 0; c < cols; c++) {
        const here = m
          .filter((x) => x.col === c)
          .map((x) => x.row)
          .sort();
        expect(here).toEqual(c % 2 === 0 ? [0, 1] : []);
      }
    }
  });

  it('leaves the same number of marks walking or hopping, over the same span', () => {
    for (const cols of [4, 6, 8]) {
      const w = stamp(MOVEMENTS.walk, cols),
        h = stamp(MOVEMENTS.hop, cols);
      expect(w.length).toBe(h.length);
      expect(Math.min(...w.map((x) => x.col))).toBe(Math.min(...h.map((x) => x.col)));
    }
  });

  it('standing still adds no mark and moves no column', () => {
    expect(sig(stamp(MOVEMENTS['walk-stand-walk'], 8))).toBe(sig(stamp(MOVEMENTS.walk, 8)));
    const stand = contacts(MOVEMENTS['walk-stand-walk'], 8).find((c) => c.gait === 'stand')!;
    expect(stand.marks).toEqual([]);
    expect(stand.col).toBe(3);
  });

  it('walking the other way presses the same pads in reverse order, every toe flipped', () => {
    for (const cols of [4, 6, 8]) {
      const fw = stamp(MOVEMENTS.walk, cols),
        bk = stamp(MOVEMENTS['walk-back'], cols);
      expect(bk.map((m) => m.col)).toEqual(fw.map((m) => m.col).reverse());
      for (const m of bk) {
        expect(m.heading).toBe(-1);
        expect(fw.find((f) => f.col === m.col)!.row).toBe(m.row);
      }
      expect(stamp(MOVEMENTS['hop-back'], cols).every((m) => m.heading === -1)).toBe(true);
    }
  });

  it('walks then hops as the table says', () => {
    expect(sig(stamp(MOVEMENTS['walk-then-hop'], 8))).toBe('0t> 1b> 2t> 3t> 3b> 5t> 5b> 7t> 7b>');
  });
});

describe('the cases', () => {
  const intended: Record<string, string[]> = {
    'L1-walk': ['walk'],
    'L1-hop': ['hop'],
    'L2-left': ['walk-back'],
    'L2-right': ['walk'],
    'L3-pause': ['walk', 'walk-stand-walk'],
    'L3-switch': ['walk-then-hop'],
    'L4-near': ['turn-stick'],
    'L4-far': ['turn-fern', 'turn-rock'],
    'L5-cross': ['walk+walk-back'],
    'L5-hidden': ['hop+walk-then-hop', 'hop+walk'],
  };

  it('accepts exactly the intended cards', () => {
    for (const c of CASES) expect(accepted(c).sort(), c.id).toEqual([...intended[c.id]].sort());
  });

  it("the maker always fits its own marks, and every case has the level's column count", () => {
    for (const c of CASES) {
      expect(fits(MOVEMENTS[c.observedFrom], observed(c))).toBe(true);
      expect(c.cols).toBe(COLS[c.level]);
    }
  });

  it('names a first mismatch inside the visible span for every card that does not fit', () => {
    for (const c of CASES) {
      const o = observed(c);
      const lo = Math.min(...o.marks.map((m) => m.col)),
        hi = Math.max(...o.marks.map((m) => m.col));
      for (const id of c.cards) {
        const mm = firstMismatch(MOVEMENTS[id], o);
        if (accepted(c).includes(id)) expect(mm).toBeNull();
        else {
          expect(mm, `${c.id} ${id}`).not.toBeNull();
          // Levels 1–3 only: at level 4 walking straight on is caught by an extra print past the last mark.
          if (c.level <= 3) {
            expect(mm!.col).toBeGreaterThanOrEqual(lo);
            expect(mm!.col).toBeLessThanOrEqual(hi);
          }
          expect(inPuddle(mm!.col, c.puddle)).toBe(false);
        }
      }
    }
  });

  it('gives the clue the walkthrough names', () => {
    const at = (cid: string, id: keyof typeof MOVEMENTS) =>
      firstMismatch(MOVEMENTS[id], observed(caseById(cid as Case['id'])));
    expect(at('L1-walk', 'hop')).toEqual({ lane: 0, col: 0, kind: 'extra' });
    expect(at('L1-hop', 'walk')).toEqual({ lane: 0, col: 0, kind: 'missing' });
    expect(at('L2-left', 'walk')).toEqual({ lane: 0, col: 0, kind: 'toe' });
    expect(at('L2-left', 'hop-back')!.kind).toBe('extra');
    expect(at('L2-right', 'walk-back')!.kind).toBe('toe');
    expect(at('L3-pause', 'hop')).toEqual({ lane: 0, col: 0, kind: 'extra' });
    expect(at('L3-switch', 'walk')).toEqual({ lane: 0, col: 5, kind: 'missing' });
    expect(at('L3-switch', 'hop')).toEqual({ lane: 0, col: 0, kind: 'extra' });
  });

  it('a puddle never removes a card the whole trackway accepted, and L3-pause is ambiguous because standing leaves nothing', () => {
    for (const c of CASES) {
      const whole: Case = { ...c, puddle: undefined };
      for (const id of accepted(whole)) expect(accepted(c)).toContain(id);
    }
    const noPuddle: Case = { ...caseById('L3-pause'), puddle: undefined };
    expect(accepted(noPuddle).sort()).toEqual(['walk', 'walk-stand-walk']);
  });

  it("Can't tell is right in exactly one case and wrong in exactly one, at level 3 and at level 4", () => {
    const l4 = CASES.filter((c) => c.level === 4);
    expect(l4.filter((c) => answer(c) === 'cant-tell').map((c) => c.id)).toEqual(['L4-far']);
    expect(l4.filter((c) => answer(c) !== 'cant-tell').map((c) => c.id)).toEqual(['L4-near']);
    const l3 = CASES.filter((c) => c.level === 3);
    expect(l3.filter((c) => answer(c) === 'cant-tell').map((c) => c.id)).toEqual(['L3-pause']);
    expect(l3.filter((c) => answer(c) !== 'cant-tell').map((c) => c.id)).toEqual(['L3-switch']);
    for (const c of CASES) expect(answer(c) === 'cant-tell').toBe(accepted(c).length >= 2);
  });
});

describe('rounds', () => {
  it("draws the level's cases with every card order, a seeded magnifier and Can't tell last at level 3", () => {
    for (const level of [1, 2, 3]) {
      const ids = new Set<string>(),
        orders = new Set<string>();
      for (let i = 1; i <= 500; i++) {
        const r = makeRound(level, new Rng(i));
        expect(r.c.level).toBe(level);
        ids.add(r.c.id);
        const moves = r.cards.filter((x) => x !== 'cant-tell');
        expect([...moves].sort()).toEqual([...r.c.cards].sort());
        orders.add(`${r.c.id}:${moves.join(',')}`);
        expect(r.cards.includes('cant-tell')).toBe(level === 3);
        if (level === 3) expect(r.cards[r.cards.length - 1]).toBe('cant-tell');
        if (level >= 2) expect(observed(r.c).marks).toContainEqual(r.magnified);
        else expect(r.magnified).toBeNull();
        expect(makeRound(level, new Rng(i))).toEqual(r);
      }
      expect(ids.size).toBe(2);
      const perms = level === 1 ? 2 : 6;
      expect(orders.size).toBe(2 * perms);
    }
  });

  it('opens each level with its authored first round', () => {
    expect(makeRound(1, new Rng(1), true).cards).toEqual(['hop', 'walk']);
    const two = makeRound(2, new Rng(1), true);
    expect([two.c.id, two.magnified?.col]).toEqual(['L2-left', 5]);
    const three = makeRound(3, new Rng(1), true);
    expect([three.c.id, three.cards.join(',')]).toEqual(['L3-pause', 'walk-stand-walk,hop,walk,cant-tell']);
  });
});

describe('accounting', () => {
  it('level 1: hop then walk is one miss and no hint', () => {
    const s = roundState(roundOf(caseById('L1-walk')));
    expect(check(s, 'hop')).toMatchObject({ kind: 'wrong', mismatch: 'extra', glow: false });
    expect(check(s, 'walk')).toMatchObject({ kind: 'right' });
    expect([s.misses, s.hints, s.done]).toEqual([1, 0, true]);
  });

  it('an empty slot changes nothing, and a finished round ignores Check', () => {
    const s = roundState(roundOf(caseById('L1-hop')));
    expect(check(s, null).kind).toBe('empty');
    expect([s.misses, s.hints]).toEqual([0, 0]);
    check(s, 'hop');
    expect(check(s, 'walk').kind).toBe('ignored');
  });

  it('three wrong Checks glow the right card with one hint, and asking again keeps it at one', () => {
    const s = roundState(roundOf(caseById('L1-walk')));
    expect(check(s, 'hop')).toMatchObject({ glow: false });
    expect(glowing(s)).toBeNull();
    expect(check(s, 'hop')).toMatchObject({ glow: true });
    expect(glowing(s)).toBe('walk');
    check(s, 'hop');
    expect(help(s)).toBe(false);
    expect(check(s, glowing(s))).toMatchObject({ kind: 'right' });
    expect([s.misses, s.hints]).toEqual([3, 1]);
  });

  it('Show a hint counts once and lights the glow', () => {
    const s = roundState(roundOf(caseById('L3-pause')));
    expect(help(s)).toBe(true);
    expect(help(s)).toBe(false);
    expect(glowing(s)).toBe('cant-tell');
    expect(s.hints).toBe(1);
  });

  it("L3-pause: a fitting card shows the other fit for free, then Can't tell is right", () => {
    const s = roundState(roundOf(caseById('L3-pause')));
    expect(check(s, 'walk')).toEqual({ kind: 'both-fit', other: 'walk-stand-walk' });
    expect(check(s, 'cant-tell')).toMatchObject({ kind: 'right' });
    expect([s.misses, s.hints]).toEqual([0, 0]);
  });

  it("L3-switch: Can't tell is a miss, and the one fit is named", () => {
    const s = roundState(roundOf(caseById('L3-switch')));
    expect(check(s, 'cant-tell')).toEqual({ kind: 'cant-tell-wrong', fit: 'walk-then-hop', glow: false });
    expect(s.misses).toBe(1);
  });
});

describe('hints', () => {
  it('ring a column where a remaining card differs from the mud, ruling it out', () => {
    for (const c of CASES) {
      const o = observed(c);
      const spot = informativeSpot(c, c.cards);
      expect(spot, c.id).not.toBeNull();
      expect(inPuddle(spot!.col, c.puddle)).toBe(false);
      const at = (m: { lane: number; col: number }) => m.lane === spot!.lane && m.col === spot!.col;
      const ruled = c.cards.filter((id) => {
        const s = stamp(MOVEMENTS[id], c.cols)
          .filter(at)
          .map((m) => `${m.row}${m.heading}`)
          .sort()
          .join();
        const ob = o.marks
          .filter(at)
          .map((m) => `${m.row}${m.heading}`)
          .sort()
          .join();
        return s !== ob;
      });
      expect(ruled.length).toBeGreaterThanOrEqual(1);
      for (const id of ruled) expect(accepted(c)).not.toContain(id);
    }
  });

  it('following the glow finishes every case', () => {
    for (const c of CASES) {
      const s = roundState(roundOf(c));
      help(s);
      expect(check(s, glowing(s))).toMatchObject({ kind: 'right' });
    }
  });

  it('a card shown wrong leaves the remaining list', () => {
    const s = roundState(roundOf(caseById('L2-left')));
    check(s, 'walk');
    expect(remaining(s).sort()).toEqual(['hop-back', 'walk-back']);
  });
});

describe('layout', () => {
  const box = (p: { x: number; y: number }, w: number, h: number): Rect => ({
    x: p.x - w / 2,
    y: p.y - h / 2,
    w,
    h,
  });
  const overlap = (a: Rect, b: Rect) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const inside = (a: Rect, v: { w: number; h: number }) =>
    a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;
  for (const [name, v] of Object.entries(VIEWS)) {
    for (const level of [1, 2, 3, 4, 5]) {
      it(`fits ${name} at level ${level}`, () => {
        const L = trackLayout(v, level);
        const cols = COLS[level];
        const targets: [string, Rect][] = [
          ['practice', L.practice],
          ['mud', L.mud],
          ...L.cards.map((c, i): [string, Rect] => [`card${i}`, box(c, CARD_W, CARD_H)]),
          ['slot', box(L.slot, SLOT_W, SLOT_H)],
          ['check', box(L.check, CHECK_W, CHECK_H)],
        ];
        expect(L.cards).toHaveLength(level >= 3 ? 4 : level === 2 ? 3 : 2);
        const fixed = [petCorner(v), ...shellButtons(v)];
        for (const [n, r] of targets) {
          expect(inside(r, v), `${n} inside`).toBe(true);
          for (const f of fixed) expect(overlap(r, f), `${n} vs shell`).toBe(false);
          expect(Math.min(r.w, r.h), n).toBeGreaterThanOrEqual(100);
        }
        for (let i = 0; i < targets.length; i++)
          for (let j = i + 1; j < targets.length; j++) {
            expect(overlap(targets[i][1], targets[j][1]), `${targets[i][0]} vs ${targets[j][0]}`).toBe(false);
          }
        // The card above its Play button is a target of its own, and the Play button is round and full size.
        expect(CARD_H - 2 * PLAY_R - 10).toBeGreaterThanOrEqual(100);
        expect(2 * PLAY_R).toBeGreaterThanOrEqual(100);
        L.plays.forEach((p, i) => {
          expect(p.x).toBe(L.cards[i].x);
          expect(p.y + PLAY_R).toBeLessThanOrEqual(L.cards[i].y + CARD_H / 2);
          expect(p.y - PLAY_R - (L.cards[i].y - CARD_H / 2)).toBeGreaterThanOrEqual(100);
        });
        // Eight 70-unit pads fit their columns, and both rows fit the strip.
        expect(L.colW).toBeGreaterThanOrEqual(MARK + 10);
        expect(L.mud.w).toBeCloseTo(L.colW * cols);
        expect(rowY(L.mud, 0) - MARK / 2).toBeGreaterThanOrEqual(L.mud.y - 1);
        expect(rowY(L.mud, 1) + MARK / 2).toBeLessThanOrEqual(L.mud.y + L.mud.h + 1);
        // At level 4 the strip holds two lanes of two rows: 40-unit prints, none touching, all inside.
        if (lanesFor(level) === 2) {
          const ys = [0, 1].flatMap((lane) =>
            [0, 1].map((row) => markY(L.mud, { lane: lane as 0 | 1, row: row as 0 | 1 }, 2)),
          );
          const half = 19.5 * LANE_PAD;
          for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(2 * half + 2);
          expect(ys[0] - half).toBeGreaterThanOrEqual(L.mud.y);
          expect(ys[3] + half).toBeLessThanOrEqual(L.mud.y + L.mud.h);
          expect(2 * LANE_ROW_OFF).toBe(40);
        }
        for (let c = 0; c < cols; c++) expect(nearestCol(L, colX(L, c) + 20, cols)).toBe(c);
        expect(inside(box(L.lens, 2 * LENS_R, 2 * LENS_R), v)).toBe(true);
      });
    }
  }
});

describe('level 4: a turn', () => {
  const turns = ['turn-shell', 'turn-stick', 'turn-fern', 'turn-rock'] as const;

  it('every turn stamps lane 0 out to its column and lane 1 back, feet alternating across the turn', () => {
    for (const id of turns) {
      const t = MOVEMENTS[id].turnAt!;
      const m = stamp(MOVEMENTS[id], 8);
      expect(m.filter((x) => x.lane === 0).map((x) => x.col)).toEqual(
        Array.from({ length: t + 1 }, (_, i) => i),
      );
      expect(m.filter((x) => x.lane === 1).map((x) => x.col)).toEqual(
        Array.from({ length: t + 1 }, (_, i) => t - i),
      );
      for (const x of m) expect(x.heading).toBe(x.lane === 0 ? 1 : -1);
      // One foot then the other all the way: the left foot is row 0 walking right and row 1 walking left.
      m.forEach((x, i) => expect(x.row === (x.heading === 1 ? 0 : 1)).toBe(i % 2 === 0));
    }
    expect(stamp(MOVEMENTS.walk, 8).every((x) => x.lane === 0)).toBe(true);
  });

  it('accepts and answers as the definition table says, with the named first mismatches', () => {
    const near = caseById('L4-near'),
      far = caseById('L4-far');
    expect(accepted(near)).toEqual(['turn-stick']);
    expect(answer(near)).toBe('turn-stick');
    expect(accepted(far).sort()).toEqual(['turn-fern', 'turn-rock']);
    expect(answer(far)).toBe('cant-tell');
    expect(fits(MOVEMENTS[near.observedFrom], observed(near))).toBe(true);
    expect(fits(MOVEMENTS[far.observedFrom], observed(far))).toBe(true);
    expect(firstMismatch(MOVEMENTS['turn-shell'], observed(near))).toEqual({
      lane: 0,
      col: 5,
      kind: 'missing',
    });
    expect(firstMismatch(MOVEMENTS.walk, observed(near))).toEqual({ lane: 0, col: 6, kind: 'extra' });
    expect(firstMismatch(MOVEMENTS['turn-shell'], observed(far))).toEqual({
      lane: 0,
      col: 4,
      kind: 'missing',
    });
    expect(observed(far).marks).toHaveLength(10);
  });

  it('L4-far is ambiguous because of the puddle: without it the fern and the rock differ', () => {
    const dry: Case = { ...caseById('L4-far'), puddle: undefined };
    expect(accepted(dry)).toEqual(['turn-fern']);
    expect(fits(MOVEMENTS['turn-rock'], observed(dry))).toBe(false);
  });

  it("draws both cases with Can't tell last and a visible way-back mark in the magnifier", () => {
    const ids = new Set<string>(),
      orders = new Set<string>();
    for (let i = 1; i <= 500; i++) {
      const r = makeRound(4, new Rng(i));
      expect(r.c.level).toBe(4);
      ids.add(r.c.id);
      const moves = r.cards.filter((x) => x !== 'cant-tell');
      expect([...moves].sort()).toEqual([...r.c.cards].sort());
      orders.add(`${r.c.id}:${moves.join(',')}`);
      expect(r.cards[r.cards.length - 1]).toBe('cant-tell');
      expect(r.magnified!.lane).toBe(1);
      expect(observed(r.c).marks).toContainEqual(r.magnified);
    }
    expect(ids).toEqual(new Set(['L4-near', 'L4-far']));
    expect(orders.size).toBe(12);
    const first = makeRound(4, new Rng(1), true);
    expect([first.c.id, first.cards.join(',')]).toEqual(['L4-near', 'walk,turn-shell,turn-stick,cant-tell']);
    expect(first.magnified).toMatchObject({ lane: 1, col: 0, heading: -1 });
  });

  it("accounts as level 3: a fitting card then Can't tell is free, a wrong Can't tell is a miss, three wrong Checks one hint", () => {
    const far = roundState(roundOf(caseById('L4-far')));
    expect(check(far, 'turn-fern')).toEqual({ kind: 'both-fit', other: 'turn-rock' });
    expect(check(far, 'cant-tell')).toMatchObject({ kind: 'right' });
    expect([far.misses, far.hints]).toEqual([0, 0]);
    const near = roundState(roundOf(caseById('L4-near')));
    expect(check(near, 'cant-tell')).toEqual({ kind: 'cant-tell-wrong', fit: 'turn-stick', glow: false });
    expect(near.misses).toBe(1);
    const s = roundState(roundOf(caseById('L4-near')));
    expect(check(s, 'turn-shell')).toMatchObject({ kind: 'wrong', lane: 0, col: 5, mismatch: 'missing' });
    expect(check(s, 'walk')).toMatchObject({ kind: 'wrong', glow: true });
    check(s, 'cant-tell');
    expect(check(s, glowing(s))).toMatchObject({ kind: 'right', card: 'turn-stick' });
    expect([s.misses, s.hints]).toEqual([3, 1]);
  });

  it('the hint rings a spot outside the puddle that rules a remaining card out', () => {
    expect(informativeSpot(caseById('L4-near'), ['turn-shell', 'walk'])).toEqual({ lane: 0, col: 5 });
    expect(informativeSpot(caseById('L4-near'), ['walk'])).toEqual({ lane: 0, col: 6 });
    expect(informativeSpot(caseById('L4-far'), caseById('L4-far').cards)).toEqual({ lane: 0, col: 4 });
  });

  it("the walker's path goes out, swings round at the turn and comes back; every mark's place is on it", () => {
    for (const id of turns) {
      const m = MOVEMENTS[id],
        t = m.turnAt!;
      expect(pathEnd(m, 8)).toBe(2 * t + 1);
      expect(pathPoint(m, 8, 0)).toEqual({ col: 0, lane: 0, heading: 1 });
      expect(pathPoint(m, 8, t + 0.5)).toMatchObject({ col: t, lane: 0.5 });
      expect(pathPoint(m, 8, 2 * t + 1)).toEqual({ col: 0, lane: 1, heading: -1 });
      contacts(m, 8).forEach((c, i) => {
        const mk = c.marks[0];
        expect(pathK(m, 8, mk)).toBe(i);
        expect(pathPoint(m, 8, i)).toMatchObject({ col: mk.col, lane: mk.lane });
      });
    }
    expect(pathEnd(MOVEMENTS.walk, 8)).toBe(7);
    expect(pathPoint(MOVEMENTS['walk-back'], 8, 0).col).toBe(7);
  });
});
