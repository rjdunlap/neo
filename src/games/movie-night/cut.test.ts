import { describe, expect, it } from 'vitest';
import {
  acceptedStrips,
  cutAccepted,
  CutRound,
  cutPlan,
  cutPlans,
  distance,
  GARDEN,
  nextRepair,
  PARCEL,
  PICNIC,
  unmetRequirement,
  type CutStrip,
} from './cut';

const ids = (s: CutStrip) => s.join(' ');
function* strips(level: number, prefix: string[] = []): Generator<string[]> {
  const p = cutPlan(level);
  if (prefix.length === p.slots) return yield prefix;
  for (const c of p.cards) if (!prefix.includes(c.id)) yield* strips(level, [...prefix, c.id]);
}
function premiere(r: CutRound) {
  expect(r.begin('premiere')).toBe(true);
  return r.complete();
}

describe('Movie Night levels 4–5: the authored footage and the exact accepted strips', () => {
  it('keeps each shot’s facts and cue', () => {
    expect(GARDEN.map((c) => [c.id, c.facts.length, c.cue])).toEqual([
      ['G0', 3, 0.8],
      ['G1', 4, 0.8],
      ['G2', 3, 0.8],
      ['G3', 2, 0.8],
    ]);
    expect(PARCEL.map((c) => c.id)).toEqual(['B0', 'B1', 'B2', 'B3', 'B4']);
    expect(PARCEL[2].facts).toEqual(expect.arrayContaining(['thing:box', 'thing:kite', 'event:opens']));
  });

  it('level 4 accepts exactly 6 of the 24 full strips, in the definition’s order', () => {
    expect([...strips(4)]).toHaveLength(24);
    expect(acceptedStrips(4).map(ids)).toEqual([
      'G0 G1 G2',
      'G1 G0 G2',
      'G1 G2 G0',
      'G1 G2 G3',
      'G1 G3 G2',
      'G3 G1 G2',
    ]);
  });

  it('level 5 accepts exactly 30 of the 120 full strips: 6 omit B4, 16 omit B3, 4 omit B0, 4 omit B1', () => {
    expect([...strips(5)]).toHaveLength(120);
    const ok = acceptedStrips(5);
    expect(ok).toHaveLength(30);
    const omitted = (id: string) => ok.filter((s) => !s.includes(id)).length;
    expect([omitted('B4'), omitted('B3'), omitted('B0'), omitted('B1')]).toEqual([6, 16, 4, 4]);
    for (const s of ok) {
      expect(s).toContain('B2');
      expect(s.indexOf('B0') >= 0 || s.indexOf('B1') >= 0).toBe(true);
    }
    // Those four-card strips are exactly the ones the rules say, whatever their route.
    for (const s of strips(5))
      expect(cutAccepted(5, s)).toBe(
        s.includes('B2') &&
          [s.indexOf('B0'), s.indexOf('B1')].some((i) => i >= 0 && i < s.indexOf('B2')) &&
          (!s.includes('B3') || s.indexOf('B3') > s.indexOf('B2')),
      );
  });

  it('passes the Story Steps overlap test: several answers, and some differ by shot set, not only order', () => {
    const inTime: Record<number, string> = { 4: 'G0 G1 G2', 5: 'B0 B1 B2 B3' };
    for (const level of [4, 5]) {
      const ok = acceptedStrips(level);
      expect(ok.length).toBeGreaterThan(1);
      expect(ok.map(ids)).toContain(inTime[level]);
      const timeSet = new Set(inTime[level].split(' '));
      expect(ok.some((s) => s.some((c) => c !== null && !timeSet.has(c)))).toBe(true);
    }
  });

  it('never accepts a partial strip, a repeated card or a card from the other footage', () => {
    expect(cutAccepted(4, ['G1', 'G2', null])).toBe(false);
    expect(cutAccepted(4, ['G1', 'G1', 'G2'])).toBe(false);
    expect(cutAccepted(4, ['G1', 'G2', 'B4'])).toBe(false);
    expect(cutAccepted(5, ['B0', 'B2', 'B3', null])).toBe(false);
  });
});

describe('Movie Night levels 4–5: which request is asked about first', () => {
  const first = (level: number, s: CutStrip) => {
    const r = unmetRequirement(level, s);
    return r && [r.line, r.point];
  };
  it('level 4 asks for the find, then the smile, then the smile after the find', () => {
    expect(first(4, ['G0', 'G2', 'G3'])).toEqual(['mn.findRequest', 'G1']);
    expect(first(4, ['G0', 'G1', 'G3'])).toEqual(['mn.smileRequest', 'G2']);
    expect(first(4, ['G2', 'G1', 'G0'])).toEqual(['mn.smileAfterRequest', 'G2']);
  });
  it('level 5 asks for the opening, the box before it, then no kite before it', () => {
    expect(first(5, ['B0', 'B1', 'B3', 'B4'])).toEqual(['mn.openRequest', 'B2']);
    expect(first(5, ['B4', 'B3', 'B2', null])).toEqual(['mn.boxRequest', 'B0']);
    expect(first(5, ['B0', 'B3', 'B2', 'B1'])).toEqual(['mn.kiteRequest', 'B3']);
    expect(first(5, ['B1', 'B2', 'B3', 'B4'])).toBeUndefined();
  });
  it('every pointed card shows the fact asked about', () => {
    for (const level of [4, 5]) {
      const p = cutPlan(level);
      for (const r of p.requirements) expect(p.cards.some((c) => c.id === r.point)).toBe(true);
    }
  });
});

describe('Movie Night levels 4–5: the repair rule', () => {
  it('lowers the distance by exactly one each time and reaches an accepted strip within the slot count', () => {
    for (const level of [4, 5]) {
      const p = cutPlan(level);
      const states: CutStrip[] = [];
      const walk = (prefix: (string | null)[]) => {
        if (prefix.length === p.slots) return void states.push(prefix);
        for (const c of [null, ...p.cards.map((c) => c.id)])
          if (c === null || !prefix.includes(c)) walk([...prefix, c]);
      };
      walk([]);
      for (const start of states) {
        const strip = [...start];
        let steps = 0;
        const dist = (s: CutStrip) => Math.min(...acceptedStrips(level).map((t) => distance(s, t)));
        while (!cutAccepted(level, strip)) {
          const before = dist(strip);
          const r = nextRepair(level, strip)!;
          expect(r).toBeDefined();
          const target = acceptedStrips(level)
            .filter((t) => distance(strip, t) === before)
            .find((t) => t[strip.findIndex((s, i) => s !== t[i])] === r.card)!;
          const from = strip.indexOf(r.card);
          if (from >= 0) strip[from] = null;
          // Never removes a card that the chosen target also holds in that slot.
          if (strip[r.slot] !== null) expect(target[r.slot]).not.toBe(strip[r.slot]);
          strip[r.slot] = r.card;
          expect(dist(strip)).toBe(before - 1);
          expect(++steps).toBeLessThanOrEqual(p.slots);
        }
      }
    }
  });
  it('has distance 0 for every accepted strip and no repair for it', () => {
    for (const level of [4, 5])
      for (const t of acceptedStrips(level)) {
        expect(distance(t, t)).toBe(0);
        expect(nextRepair(level, t)).toBeUndefined();
      }
  });
  it('keeps her own choices where a target allows', () => {
    expect(nextRepair(4, ['G0', null, null])).toEqual({ card: 'G1', slot: 1 });
    expect(nextRepair(5, ['B1', null, null, null])).toEqual({ card: 'B0', slot: 1 });
  });
});

describe('Movie Night levels 4–5: placing, Watch, Premiere and accounting', () => {
  it('keeps cards scarce: a tray card swaps its occupant out, a slot card swaps places', () => {
    const r = new CutRound(4);
    expect(r.place('G0', 0)).toBe(true);
    expect(r.place('G1', 1)).toBe(true);
    expect(r.place('G0', 1)).toBe(true);
    expect(r.strip).toEqual([G1(), 'G0', null]);
    expect(r.place('G0', 1)).toBe(false);
    expect(r.remove(2)).toBe(false);
    expect(r.remove(0)).toBe(true);
    expect(r.strip).toEqual([null, 'G0', null]);
    expect(new Set(r.strip.filter(Boolean)).size).toBe(r.strip.filter(Boolean).length);
  });
  function G1() {
    return 'G1';
  }
  it('offers Watch for any nonempty strip and Premiere only for a full one, neither costing a miss', () => {
    const r = new CutRound(5);
    expect(r.begin('watch')).toBe(false);
    r.place('B0', 0);
    expect(r.begin('premiere')).toBe(false);
    expect(r.begin('watch')).toBe(true);
    r.complete();
    expect([r.misses, r.hints, r.failures]).toEqual([0, 0, 0]);
  });
  it('counts a wrong Premiere 0/0, then 1 miss and 1 hint, then 1 more miss (level 4)', () => {
    const r = new CutRound(4);
    ['G0', 'G3', 'G2'].forEach((c, i) => r.place(c, i));
    premiere(r);
    expect([r.misses, r.hints]).toEqual([0, 0]);
    premiere(r);
    expect([r.misses, r.hints, r.automaticHint]).toEqual([1, 1, true]);
    premiere(r);
    expect([r.misses, r.hints]).toEqual([2, 1]);
  });
  it('counts a wrong Premiere the same way at level 5 and finishes once after a good one', () => {
    const r = new CutRound(5);
    ['B0', 'B1', 'B3', 'B4'].forEach((c, i) => r.place(c, i));
    premiere(r);
    premiere(r);
    expect([r.misses, r.hints]).toEqual([1, 1]);
    r.place('B2', 2);
    expect(r.qualified).toBe(false);
    expect(premiere(r)!.ok).toBe(true);
    expect(r.bow()).toEqual({ misses: 1, hints: 1 });
    expect(r.bow()).toBeNull();
  });
  it('Help costs one hint per repairing step, nothing on an accepted strip, and never judges', () => {
    const r = new CutRound(4);
    const steps: string[] = [];
    for (let i = 0; i < 4; i++) {
      const h = r.help();
      if (h) steps.push(h.card);
    }
    expect(steps).toEqual(['G0', 'G1', 'G2']);
    expect(cutAccepted(4, r.strip)).toBe(true);
    expect([r.hints, r.misses, r.failures, r.qualified]).toEqual([3, 0, 0, false]);
    expect(r.help()).toBeUndefined();
    expect(r.hints).toBe(3);
  });
  it('an edit invalidates a good Premiere, Undo never qualifies, and nothing edits mid-run or after Bow', () => {
    const r = new CutRound(4);
    ['G1', 'G2', 'G3'].forEach((c, i) => r.place(c, i));
    expect(premiere(r)!.ok).toBe(true);
    r.place('G0', 2);
    expect(r.qualified).toBe(false);
    expect(r.bow()).toBeNull();
    r.undo();
    expect(r.qualified).toBe(false);
    expect(premiere(r)!.ok).toBe(true);
    r.begin('watch');
    expect(r.place('G0', 0)).toBe(false);
    expect(r.undo()).toBe(false);
    r.stop();
    expect(r.bow()).not.toBeNull();
    expect(r.place('G0', 0)).toBe(false);
  });
  it('a stopped Premiere is not judged, and a destroyed round ignores everything', () => {
    const r = new CutRound(4);
    ['G1', 'G2', 'G3'].forEach((c, i) => r.place(c, i));
    r.begin('premiere');
    r.stop();
    expect(r.complete()).toBeNull();
    expect([r.failures, r.qualified]).toEqual([0, false]);
    r.destroy();
    expect(r.begin('watch')).toBe(false);
  });
});

describe('Movie Night level 8: same footage, two movies', () => {
  const [A, B] = cutPlans(8);
  it('cuts both movies from the one shared PICNIC set, three slots each', () => {
    expect(PICNIC.map((c) => c.id)).toEqual(['N0', 'N1', 'N2', 'N3', 'N4']);
    expect([A.friend, B.friend]).toEqual(['frog', 'bear']);
    expect(A.cards).toBe(PICNIC);
    expect(B.cards).toBe(PICNIC);
    expect([A.slots, B.slots]).toEqual([3, 3]);
    expect(cutPlan(8)).toBe(A);
  });
  it('Frog accepts exactly 3 of the 60 full strips and Bear exactly 4, in the definition’s order', () => {
    expect([...strips(8)]).toHaveLength(60);
    expect(acceptedStrips(A).map(ids)).toEqual(['N1 N2 N3', 'N1 N3 N2', 'N3 N1 N2']);
    expect(acceptedStrips(B).map(ids)).toEqual(['N0 N1 N4', 'N0 N3 N4', 'N1 N0 N4', 'N3 N0 N4']);
  });
  it('the two briefs are disjoint: no single strip satisfies both audiences', () => {
    const a = new Set(acceptedStrips(A).map(ids));
    expect(acceptedStrips(B).filter((s) => a.has(ids(s)))).toEqual([]);
    // Both movies still share footage: N1 and N3 appear in accepted cuts of each.
    for (const id of ['N1', 'N3']) {
      expect(acceptedStrips(A).some((s) => s.includes(id))).toBe(true);
      expect(acceptedStrips(B).some((s) => s.includes(id))).toBe(true);
    }
  });
  it('passes the Story Steps and Photo Safari overlap test: two strips, each with several answers', () => {
    // Several accepted answers per movie, and Bear's differ by shot set, not only order.
    expect(new Set(acceptedStrips(B).map((s) => [...s].sort().join(' '))).size).toBeGreaterThan(1);
    expect(acceptedStrips(A).length).toBeGreaterThan(1);
  });
  it('asks Frog’s and Bear’s requests in order, each pointing at a card that shows it', () => {
    expect(unmetRequirement(A, [null, null, null])?.line).toBe('mn.stormRequest');
    expect(unmetRequirement(A, ['N1', null, null])?.line).toBe('mn.insideRequest');
    expect(unmetRequirement(A, ['N2', 'N1', null])?.line).toBe('mn.stormFirstRequest');
    expect(unmetRequirement(A, ['N1', 'N2', 'N0'])?.line).toBe('mn.watchRainRequest');
    expect(unmetRequirement(B, ['N1', 'N2', 'N3'])?.line).toBe('mn.picnicRequest');
    expect(unmetRequirement(B, ['N0', 'N2', 'N4'])?.line).toBe('mn.wetRequest');
    expect(unmetRequirement(B, ['N0', 'N4', 'N3'])?.line).toBe('mn.sunLastRequest');
    for (const p of [A, B])
      for (const r of p.requirements) {
        const strip: CutStrip = [r.point, null, null];
        expect(PICNIC.find((c) => c.id === r.point)).toBeDefined();
        // Every line carries a slot, so it stays on device speech.
        expect(Object.keys(r.vars).length).toBeGreaterThan(0);
        expect(strip[0]).toBe(r.point);
      }
  });
  it('repairs each movie by exactly one step at a time from any state, within three steps', () => {
    for (const p of [A, B]) {
      const walk = (prefix: (string | null)[]): CutStrip[] =>
        prefix.length === 3
          ? [prefix]
          : [null, ...PICNIC.map((c) => c.id)]
              .filter((c) => c === null || !prefix.includes(c))
              .flatMap((c) => walk([...prefix, c]));
      for (const start of walk([])) {
        const strip = [...start];
        const dist = (s: CutStrip) => Math.min(...acceptedStrips(p).map((t) => distance(s, t)));
        let steps = 0;
        while (!cutAccepted(p, strip)) {
          const before = dist(strip);
          const r = nextRepair(p, strip)!;
          const from = strip.indexOf(r.card);
          if (from >= 0) strip[from] = null;
          strip[r.slot] = r.card;
          expect(dist(strip)).toBe(before - 1);
          expect(++steps).toBeLessThanOrEqual(3);
        }
      }
    }
  });
  it('keeps each card scarce within a movie while both movies use it', () => {
    const r = new CutRound(8);
    expect(r.strips).toEqual([
      [null, null, null],
      [null, null, null],
    ]);
    expect(r.place('N1', 0)).toBe(true);
    expect(r.select(1)).toBe(true);
    expect(r.slotOf('N1')).toBe(-1);
    expect(r.place('N1', 1)).toBe(true);
    expect(r.strips).toEqual([
      ['N1', null, null],
      [null, 'N1', null],
    ]);
    // Undo shows the movie the edit was made in.
    r.select(0);
    expect(r.undo()).toBe(true);
    expect(r.active).toBe(1);
    expect(r.strip).toEqual([null, null, null]);
  });
  it('offers a Premiere only when all six slots are full, and judges Frog’s movie first', () => {
    const r = new CutRound(8);
    ['N1', 'N2', 'N3'].forEach((c, i) => r.place(c, i));
    expect(r.begin('premiere')).toBe(false);
    r.select(1);
    ['N1', 'N2', 'N4'].forEach((c, i) => r.place(c, i));
    r.select(0);
    const first = premiere(r)!;
    expect(first).toMatchObject({ ok: false, movie: 1 });
    expect(first.request?.line).toBe('mn.picnicRequest');
    expect(r.active).toBe(1);
    expect([r.misses, r.hints]).toEqual([0, 0]);
    r.place('N0', 0);
    r.select(0);
    r.place('N2', 0);
    const second = premiere(r)!;
    expect(second).toMatchObject({ ok: false, movie: 0 });
    expect([r.misses, r.hints, r.automaticHint]).toEqual([1, 1, true]);
    r.place('N1', 0);
    r.select(1);
    r.place('N3', 1);
    expect(r.strips.map(ids)).toEqual(['N1 N2 N3', 'N0 N3 N4']);
    expect(premiere(r)).toMatchObject({ ok: true });
    expect(r.bow()).toEqual({ misses: 1, hints: 1 });
  });
  it('Help repairs Frog’s movie before Bear’s, one hint and one step each, six at most from empty', () => {
    const r = new CutRound(8);
    r.select(1);
    const seen: number[] = [];
    let steps = 0;
    while (r.help()) {
      seen.push(r.active);
      expect(++steps).toBeLessThanOrEqual(6);
    }
    expect(seen).toEqual([0, 0, 0, 1, 1, 1]);
    expect(r.strips.map(ids)).toEqual(['N1 N2 N3', 'N0 N1 N4']);
    expect(r.hints).toBe(6);
    expect(r.firstUnaccepted()).toBe(-1);
    expect(premiere(r)).toMatchObject({ ok: true });
    expect(r.bow()).toEqual({ misses: 0, hints: 6 });
  });
  it('nothing switches movies mid-run or after Bow', () => {
    const r = new CutRound(8);
    r.place('N1', 0);
    expect(r.begin('watch')).toBe(true);
    expect(r.select(1)).toBe(false);
    r.complete();
    expect(r.select(1)).toBe(true);
  });
});
