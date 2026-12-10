import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  LEVELS,
  OPS,
  PAIRS,
  PROPS,
  TUPLES,
  Tally,
  UNARY_OPS,
  briefFor,
  candidateGraphs,
  check,
  choicesFor,
  complete,
  corners,
  evaluate,
  has,
  helpFor,
  machineLayout,
  nextMove,
  overlaps,
  PICK,
  pairKey,
  planFor,
  repairSlot,
  wanted,
  setSlot,
  slots,
  solutions,
  traceRow,
  isFlat,
  type Bit,
  type Brief,
  type Fixture,
  type Node,
  type Prop,
} from './logic';

const SEEDS = Array.from({ length: 200 }, (_, i) => i);
const fx = (p: Bit, q: Bit): Fixture => ({ p, q, species: 'pip', color: 'teal' });
const sensor = (prop: Prop | null, fixed = false): Node =>
  fixed ? { kind: 'sensor', prop, fixed: true } : { kind: 'sensor', prop };
const brief2 = (target: Prop = 'hat'): Brief => ({
  level: 2,
  props: ['hat', 'whiskers'],
  fixtures: TUPLES.map(([p, q]) => fx(p, q)),
  target: sensor(target, true),
  graph: sensor(null),
  candidates: ['hat', 'whiskers'],
});
const level2 = SEEDS.map((s) => briefFor(2, new Rng(s)));

describe('evaluate', () => {
  it('reads sensor P and Q for every tuple', () => {
    const b = brief2();
    for (const [p, q] of TUPLES) {
      expect(evaluate(sensor('hat'), fx(p, q), b)).toBe(p === 1);
      expect(evaluate(sensor('whiskers'), fx(p, q), b)).toBe(q === 1);
    }
  });
  it('gives incomplete, never false, for empty sensors and gates', () => {
    const b = brief2();
    expect(evaluate(sensor(null), fx(0, 0), b)).toBe('incomplete');
    const g = (op: 'AND' | 'OR' | null, a: Node, c: Node): Node => ({ kind: 'gate', op, a, b: c });
    expect(evaluate(g(null, sensor('hat', true), sensor('whiskers', true)), fx(1, 1), b)).toBe('incomplete');
    expect(evaluate(g('AND', sensor(null), sensor('whiskers', true)), fx(0, 0), b)).toBe('incomplete');
    expect(evaluate(g('OR', sensor('hat', true), sensor(null)), fx(1, 1), b)).toBe('incomplete');
  });
  it('gives the truth tables for AND and OR over fixed sensors', () => {
    const b = brief2();
    for (const [p, q] of TUPLES) {
      const and: Node = { kind: 'gate', op: 'AND', a: sensor('hat', true), b: sensor('whiskers', true) };
      const or: Node = { kind: 'gate', op: 'OR', a: sensor('hat', true), b: sensor('whiskers', true) };
      expect(evaluate(and, fx(p, q), b)).toBe(p === 1 && q === 1);
      expect(evaluate(or, fx(p, q), b)).toBe(p === 1 || q === 1);
    }
  });
  it('has() ignores a property outside the brief', () => {
    const b = brief2();
    expect(has(fx(1, 1), b, 'boots')).toBe(false);
    expect(has(fx(1, 0), b, 'hat')).toBe(true);
    expect(has(fx(1, 0), b, 'whiskers')).toBe(false);
  });
});

describe('coverage', () => {
  it('level 2 has one fixture per tuple with distinct species and colors', () => {
    for (const b of level2) {
      expect(b.fixtures).toHaveLength(4);
      expect(b.fixtures.map((f) => `${f.p}${f.q}`).sort()).toEqual(['00', '01', '10', '11']);
      expect(new Set(b.fixtures.map((f) => f.species)).size).toBe(4);
      expect(new Set(b.fixtures.map((f) => f.color)).size).toBe(4);
    }
  });
  it('level 1 has two fixtures with P=1 and P=0, distinct casts', () => {
    for (const s of SEEDS) {
      const b = briefFor(1, new Rng(s));
      expect(b.fixtures).toHaveLength(2);
      expect(b.fixtures.map((f) => f.p).sort()).toEqual([0, 1]);
      expect(b.fixtures[0].species).not.toBe(b.fixtures[1].species);
      expect(b.fixtures[0].color).not.toBe(b.fixtures[1].color);
      expect(b.props[0]).not.toBe(b.props[1]);
    }
  });
});

describe('solvability', () => {
  it('level 2 always has a solution and the other sensor fails exactly the mixed tuples', () => {
    for (const b of level2) {
      const sols = solutions(b);
      expect(sols.length).toBeGreaterThan(0);
      const target = (b.target as { prop: Prop }).prop;
      const other = b.candidates.find((c) => c !== target)!;
      const v = check(setSlot(b.graph, 0, other), b);
      expect(v.status).toBe('fail');
      if (v.status === 'fail') {
        const mixed = b.fixtures.map((f, i) => (f.p !== f.q ? i : -1)).filter((i) => i >= 0);
        expect([...v.rows].sort()).toEqual(mixed.sort());
        expect(mixed).toHaveLength(2);
      }
      expect(check(setSlot(b.graph, 0, target), b).status).toBe('pass');
    }
  });
  it('check accepts exactly the solutions among all candidate graphs', () => {
    for (const b of level2) {
      const all = candidateGraphs(b);
      const sols = solutions(b);
      expect(all).toHaveLength(2);
      for (const g of all)
        expect(check(g, b).status === 'pass').toBe(sols.some((s) => JSON.stringify(s) === JSON.stringify(g)));
    }
  });
  it('level 1 starting graph passes check', () => {
    for (const s of SEEDS) {
      const b = briefFor(1, new Rng(s));
      expect(check(b.graph, b).status).toBe('pass');
    }
  });
});

describe('check', () => {
  it('is order independent', () => {
    for (const s of SEEDS) {
      const b = level2[s];
      const shuffled: Brief = { ...b, fixtures: new Rng(s + 1000).shuffle([...b.fixtures]) };
      for (const g of candidateGraphs(b)) expect(check(g, shuffled).status).toBe(check(g, b).status);
    }
  });
  it('judges every row, sent or not (check takes no sent state)', () => {
    const b = brief2('hat');
    const v = check(setSlot(b.graph, 0, 'whiskers'), b);
    expect(v).toEqual({ status: 'fail', rows: [1, 2] });
  });
  it('is incomplete with slot 0 before fail when the slot is empty', () => {
    expect(check(brief2().graph, brief2())).toEqual({ status: 'incomplete', slot: 0 });
  });
});

describe('Tally', () => {
  it('counts misses and the glow hint', () => {
    const t = new Tally();
    expect(t.miss()).toBe(false);
    expect([t.misses, t.hints, t.glowing]).toEqual([1, 0, false]);
    expect(t.miss()).toBe(true);
    expect([t.misses, t.hints, t.glowing]).toEqual([2, 1, true]);
    t.miss();
    t.miss();
    expect([t.misses, t.hints]).toEqual([4, 1]);
  });
  it('counts one hint per help press', () => {
    const t = new Tally();
    expect(t.help()).toBe(1);
    expect(t.help()).toBe(2);
    expect(t.hints).toBe(2);
  });
});

describe('helpFor', () => {
  it('press 1 on an empty machine runs a mixed fixture', () => {
    for (const b of level2) {
      const h = helpFor(b.graph, b, 1);
      expect(h.kind).toBe('run');
      if (h.kind === 'run') expect(b.fixtures[h.fixture].p).not.toBe(b.fixtures[h.fixture].q);
    }
  });
  it('press 1 on a complete wrong machine runs a fixture it gets wrong', () => {
    for (const b of level2) {
      const wrong = candidateGraphs(b).find((g) => check(g, b).status === 'fail')!;
      const h = helpFor(wrong, b, 1);
      expect(h.kind).toBe('run');
      if (h.kind === 'run') {
        const v = check(wrong, b);
        expect(v.status === 'fail' && v.rows.includes(h.fixture)).toBe(true);
      }
    }
  });
  it('press 2 installs a passing machine from every partial state', () => {
    for (const b of level2) {
      for (const g of [b.graph, ...candidateGraphs(b)]) {
        const h = helpFor(g, b, 2);
        expect(h.kind).toBe('install');
        if (h.kind === 'install') expect(check(h.graph, b).status).toBe('pass');
      }
    }
  });
});

describe('seeds', () => {
  it('the same seed gives the same brief', () => {
    for (const level of [1, 2])
      for (const s of SEEDS) expect(briefFor(level, new Rng(s))).toEqual(briefFor(level, new Rng(s)));
  });
  it('covers every prop at level 1 and all six pair/target briefs at level 2', () => {
    const firsts = new Set(SEEDS.map((s) => briefFor(1, new Rng(s)).props[0]));
    expect([...firsts].sort()).toEqual([...PROPS].sort());
    const combos = new Set(level2.map((b) => `${b.props.join('+')}>${(b.target as { prop: Prop }).prop}`));
    expect(combos.size).toBe(PAIRS.length * 2);
  });
});

describe('nextMove', () => {
  it('level 1 sends unsent fixtures then is done', () => {
    const b = briefFor(1, new Rng(3));
    expect(nextMove(b, b.graph, [false, false])).toEqual({ send: 0 });
    expect(nextMove(b, b.graph, [true, false])).toEqual({ send: 1 });
    expect(nextMove(b, b.graph, [true, true])).toEqual({ done: true });
  });
  it('level 2 sends a mixed friend, picks the accepted prop, then checks', () => {
    for (const b of level2) {
      const m = nextMove(b, b.graph, [false, false, false, false]);
      expect('send' in m).toBe(true);
      if ('send' in m) expect(b.fixtures[m.send].p).not.toBe(b.fixtures[m.send].q);
      const sent = [true, false, false, false];
      const pick = nextMove(b, b.graph, sent);
      expect(pick).toEqual({ pick: (b.target as { prop: Prop }).prop, slot: 0 });
      const filled = setSlot(b.graph, 0, (pick as { pick: Prop }).pick);
      expect(nextMove(b, filled, sent)).toEqual({ check: true });
    }
  });
});

describe('slots', () => {
  it('a fixed sensor is not a slot; setSlot leaves fixed sensors alone', () => {
    const g: Node = { kind: 'gate', op: null, a: sensor('hat', true), b: sensor(null) };
    expect(slots(g).map((s) => s.kind)).toEqual(['gate', 'sensor']);
    expect(slots(sensor('hat', true))).toEqual([]);
    expect(setSlot(sensor('hat', true), 0, 'whiskers')).toEqual(sensor('hat', true));
    const filled = setSlot(setSlot(g, 0, 'OR'), 1, 'boots');
    expect(filled).toEqual({ kind: 'gate', op: 'OR', a: sensor('hat', true), b: sensor('boots') });
    expect(complete(g)).toBe(false);
    expect(complete(filled)).toBe(true);
    expect(complete(sensor('hat', true))).toBe(true);
    expect(g).toEqual({ kind: 'gate', op: null, a: sensor('hat', true), b: sensor(null) });
  });
});

describe('layout', () => {
  const views = [computeView(1024, 768), computeView(768, 1024)];
  for (const level of [1, 2, 3, 4, 6]) {
    for (const v of views) {
      it(`level ${level} at ${v.w}x${v.h} has full-size, non-overlapping, in-view parts`, () => {
        const l = machineLayout(level, v);
        expect(l).not.toBeNull();
        if (!l) return;
        for (const f of l.fixtures) {
          expect(f.w).toBeGreaterThanOrEqual(120);
          expect(f.h).toBeGreaterThanOrEqual(140);
        }
        expect(l.fixtures).toHaveLength(level === 1 ? 2 : 4);
        expect(l.sensors).toHaveLength(level >= 3 ? 2 : 0);
        for (const r of l.sensors) {
          // Inside the cabinet, above the gate slot and clear of each other.
          expect(r.x).toBeGreaterThanOrEqual(l.machine.x);
          expect(r.x + r.w).toBeLessThanOrEqual(l.machine.x + l.machine.w);
          expect(r.y + r.h).toBeLessThan(l.slot!.y);
        }
        if (level >= 3) expect(overlaps(l.sensors[0], l.sensors[1])).toBe(false);
        expect(l.door.y + l.door.h).toBeLessThanOrEqual(l.machine.y + l.machine.h);
        if (l.slot) expect(l.door.y).toBeGreaterThanOrEqual(l.slot.y + l.slot.h);
        if (level >= 2) {
          expect(l.slot!.w).toBeGreaterThanOrEqual(110);
          expect(l.slot!.h).toBeGreaterThanOrEqual(110);
          expect(l.picks).toHaveLength(2);
        }
        for (const p of l.picks) {
          expect(p.w).toBeGreaterThanOrEqual(110);
          expect(p.h).toBeGreaterThanOrEqual(110);
        }
        expect(l.send.w).toBeGreaterThanOrEqual(120);
        expect(l.send.h).toBeGreaterThanOrEqual(100);
        expect(l.slow.w).toBeGreaterThanOrEqual(100);
        expect(l.slow.h).toBeGreaterThanOrEqual(100);
        for (const b of [l.check, l.done, l.undo])
          if (b) {
            expect(b.w).toBeGreaterThanOrEqual(100);
            expect(b.h).toBeGreaterThanOrEqual(100);
          }
        expect(level === 1 ? l.done : l.check).not.toBeNull();
        const parts = [
          ...l.fixtures,
          l.machine,
          l.send,
          l.slow,
          ...[l.sign, l.check, l.done, l.undo].filter((r) => r !== null),
        ];
        for (const p of parts) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.x + p.w).toBeLessThanOrEqual(v.w);
          expect(p.y + p.h).toBeLessThanOrEqual(v.h);
          for (const c of corners(v)) expect(overlaps(p, c)).toBe(false);
        }
        parts.forEach((a, i) =>
          parts.forEach((b, j) => {
            if (i < j) expect(overlaps(a, b)).toBe(false);
          }),
        );
      });
    }
    it(`level ${level} on a short phone view is null or valid`, () => {
      const v = computeView(844, 390);
      const l = machineLayout(level, v);
      if (l) {
        for (const f of l.fixtures) {
          expect(f.w).toBeGreaterThanOrEqual(120);
          expect(f.h).toBeGreaterThanOrEqual(140);
        }
        expect(l.machine.y + l.machine.h).toBeLessThanOrEqual(v.h);
      } else expect(l).toBeNull();
    });
  }
});

describe('level 3, Both badges', () => {
  const briefs = SEEDS.map((seed) => briefFor(3, new Rng(seed)));
  const mixed = (f: Fixture) => f.p !== f.q;

  it('is the school rung before Either badge, named Both badges', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 6 });
    expect(planFor(3).name).toBe('Both badges');
    expect(planFor(2).name).toBe('Choose the sensor');
  });

  it('has two fixed sensors and one empty gate slot offering AND and OR', () => {
    for (const b of briefs) {
      expect(b.level).toBe(3);
      const list = slots(b.graph);
      expect(list).toEqual([{ index: 0, kind: 'gate', value: null }]);
      expect(choicesFor(b, list[0])).toEqual([...OPS]);
      expect(b.graph.kind).toBe('gate');
      if (b.graph.kind !== 'gate') continue;
      expect(b.graph.a).toEqual({ kind: 'sensor', prop: b.props[0], fixed: true });
      expect(b.graph.b).toEqual({ kind: 'sensor', prop: b.props[1], fixed: true });
      expect(b.props[0]).not.toBe(b.props[1]);
    }
  });

  it('has one fixture per tuple with a distinct cast, and an empty gate reads incomplete for all of them', () => {
    for (const b of briefs) {
      expect(b.fixtures.map((f) => `${f.p}${f.q}`).sort()).toEqual(['00', '01', '10', '11']);
      expect(new Set(b.fixtures.map((f) => f.species)).size).toBe(4);
      expect(new Set(b.fixtures.map((f) => f.color)).size).toBe(4);
      for (const f of b.fixtures) expect(evaluate(b.graph, f, b)).toBe('incomplete');
      expect(check(b.graph, b)).toEqual({ status: 'incomplete', slot: 0 });
    }
  });

  it('the sign wants only the friend with both; AND is the one solution and OR fails exactly the mixed friends', () => {
    for (const b of briefs) {
      expect(b.fixtures.filter((f) => wanted(f, b)).map((f) => [f.p, f.q])).toEqual([[1, 1]]);
      const sols = solutions(b);
      expect(sols).toHaveLength(1);
      expect(slots(sols[0])[0].value).toBe('AND');
      expect(check(setSlot(b.graph, 0, 'AND'), b)).toEqual({ status: 'pass' });
      const v = check(setSlot(b.graph, 0, 'OR'), b);
      expect(v.status).toBe('fail');
      if (v.status !== 'fail') continue;
      expect(v.rows).toHaveLength(2);
      expect(v.rows.every((i) => mixed(b.fixtures[i]))).toBe(true);
      expect(v.rows).toEqual([...v.rows].sort((x, y) => x - y));
    }
  });

  it('covers all three pairs, both sensor orders and many fixture orders across seeds; a seed repeats', () => {
    expect(new Set(briefs.map(pairKey))).toEqual(new Set(PAIRS.map((p) => p.join('-'))));
    expect(new Set(briefs.map((b) => b.props.join('-'))).size).toBe(6);
    expect(new Set(briefs.map((b) => b.fixtures.map((f) => `${f.p}${f.q}`).join(' '))).size).toBeGreaterThan(
      12,
    );
    expect(briefFor(3, new Rng(77))).toEqual(briefFor(3, new Rng(77)));
  });

  it('levels 1 and 2 draw the same briefs as before level 3 existed (first seeds pinned by shape)', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const two = briefFor(2, new Rng(seed));
      expect(two.level).toBe(2);
      expect(slots(two.graph)).toEqual([{ index: 0, kind: 'sensor', value: null }]);
      expect(two.candidates).toEqual(two.props);
      expect(briefFor(1, new Rng(seed)).fixtures).toHaveLength(2);
    }
  });

  it('help runs a mixed friend from the empty, the wrong and the right gate, then installs AND, which passes', () => {
    for (const b of briefs.slice(0, 60)) {
      for (const g of [b.graph, setSlot(b.graph, 0, 'OR'), setSlot(b.graph, 0, 'AND')]) {
        const first = helpFor(g, b, 1);
        expect(first.kind).toBe('run');
        if (first.kind === 'run') expect(mixed(b.fixtures[first.fixture])).toBe(true);
        const second = helpFor(g, b, 2);
        expect(second.kind).toBe('install');
        if (second.kind === 'install') {
          expect(slots(second.graph)[0].value).toBe('AND');
          expect(check(second.graph, b).status).toBe('pass');
        }
      }
    }
  });

  it('the ghost finger sends the friend help would pick, chooses AND, then checks', () => {
    for (const b of briefs.slice(0, 60)) {
      const none = b.fixtures.map(() => false);
      const m1 = nextMove(b, b.graph, none);
      const h = helpFor(b.graph, b, 1);
      expect(m1).toEqual({ send: h.kind === 'run' ? h.fixture : -1 });
      const sent = none.map((_, i) => 'send' in m1 && i === m1.send);
      expect(nextMove(b, b.graph, sent)).toEqual({ pick: 'AND', slot: 0 });
      expect(nextMove(b, setSlot(b.graph, 0, 'AND'), sent)).toEqual({ check: true });
    }
  });

  it('a failed Check of a complete gate is one miss whatever the failing rows; the second lights the glow once', () => {
    const t = new Tally();
    expect(t.miss()).toBe(false);
    expect([t.misses, t.hints]).toEqual([1, 0]);
    expect(t.miss()).toBe(true);
    expect([t.misses, t.hints, t.glowing]).toEqual([2, 1, true]);
  });
});

describe('level 4, Either badge', () => {
  const briefs = SEEDS.map((seed) => briefFor(4, new Rng(seed)));
  const oneBadge = (f: Fixture) => f.p !== f.q;
  const gateOf = (b: Brief, op: 'AND' | 'OR' | null) => setSlot(b.graph, 0, op);

  it('is named Either badge, the school rung before No hat needed', () => {
    expect(planFor(4).name).toBe('Either badge');
    expect(LEVELS.school?.max).toBe(6);
  });

  it('has level 4, two fixed sensors and one empty gate slot offering AND and OR', () => {
    for (const b of briefs) {
      expect(b.level).toBe(4);
      const list = slots(b.graph);
      expect(list).toEqual([{ index: 0, kind: 'gate', value: null }]);
      expect(choicesFor(b, list[0])).toEqual([...OPS]);
      expect(b.props[0]).not.toBe(b.props[1]);
      expect(b.graph.kind).toBe('gate');
      if (b.graph.kind !== 'gate') continue;
      expect(b.graph.a).toEqual({ kind: 'sensor', prop: b.props[0], fixed: true });
      expect(b.graph.b).toEqual({ kind: 'sensor', prop: b.props[1], fixed: true });
    }
  });

  it('has four fixtures, one per tuple, with distinct species and colors', () => {
    for (const b of briefs) {
      expect(b.fixtures).toHaveLength(4);
      expect(b.fixtures.map((f) => `${f.p}${f.q}`).sort()).toEqual(['00', '01', '10', '11']);
      expect(new Set(b.fixtures.map((f) => f.species)).size).toBe(4);
      expect(new Set(b.fixtures.map((f) => f.color)).size).toBe(4);
    }
  });

  it('the same seed gives the same brief, and seeds cover all three pairs', () => {
    for (const seed of [0, 5, 77, 199])
      expect(briefFor(4, new Rng(seed))).toEqual(briefFor(4, new Rng(seed)));
    expect(new Set(briefs.map(pairKey))).toEqual(new Set(PAIRS.map((p) => p.join('-'))));
  });

  it('the sign follows the OR truth table row by row', () => {
    for (const b of briefs) {
      const row = (p: Bit, q: Bit) =>
        wanted(
          b.fixtures.find((f) => f.p === p && f.q === q)!,
          b,
        );
      expect(row(0, 0)).toBe(false);
      expect(row(0, 1)).toBe(true);
      expect(row(1, 0)).toBe(true);
    }
  });

  it('the sign wants a friend with both badges (11 is true)', () => {
    for (const b of briefs) {
      expect(
        wanted(
          b.fixtures.find((f) => f.p === 1 && f.q === 1)!,
          b,
        ),
      ).toBe(true);
    }
  });

  it('solutions is exactly the OR filling', () => {
    for (const b of briefs) {
      const sols = solutions(b);
      expect(sols).toHaveLength(1);
      expect(slots(sols[0])[0].value).toBe('OR');
      expect(check(gateOf(b, 'OR'), b)).toEqual({ status: 'pass' });
    }
  });

  it('AND fails exactly the two one-badge rows', () => {
    for (const b of briefs) {
      const v = check(gateOf(b, 'AND'), b);
      expect(v.status).toBe('fail');
      if (v.status !== 'fail') continue;
      expect(v.rows).toHaveLength(2);
      expect(v.rows.every((i) => oneBadge(b.fixtures[i]))).toBe(true);
    }
  });

  it('check returns incomplete before fail and does not depend on fixture order', () => {
    for (const b of briefs) {
      expect(check(b.graph, b)).toEqual({ status: 'incomplete', slot: 0 });
      const flipped: Brief = { ...b, fixtures: [...b.fixtures].reverse() };
      expect(check(b.graph, flipped)).toEqual({ status: 'incomplete', slot: 0 });
      expect(check(gateOf(flipped, 'OR'), flipped)).toEqual({ status: 'pass' });
      const andRows = (br: Brief) => {
        const v = check(gateOf(br, 'AND'), br);
        return v.status === 'fail' ? v.rows.map((i) => `${br.fixtures[i].p}${br.fixtures[i].q}`).sort() : [];
      };
      expect(andRows(flipped)).toEqual(andRows(b));
      expect(andRows(b)).toEqual(['01', '10']);
    }
  });

  it('help press 1 runs a one-badge friend from empty, AND and OR; press 2 installs a passing OR', () => {
    for (const b of briefs.slice(0, 80)) {
      for (const g of [b.graph, gateOf(b, 'AND'), gateOf(b, 'OR')]) {
        const first = helpFor(g, b, 1);
        expect(first.kind).toBe('run');
        if (first.kind === 'run') expect(oneBadge(b.fixtures[first.fixture])).toBe(true);
        const second = helpFor(g, b, 2);
        expect(second.kind).toBe('install');
        if (second.kind === 'install') {
          expect(slots(second.graph)[0].value).toBe('OR');
          expect(check(second.graph, b).status).toBe('pass');
        }
      }
    }
  });

  it('the ghost finger from the start sends, picks OR and reaches a passing Check', () => {
    for (const b of briefs.slice(0, 80)) {
      const none = b.fixtures.map(() => false);
      const m1 = nextMove(b, b.graph, none);
      expect(m1).toHaveProperty('send');
      const sent = none.map((_, i) => 'send' in m1 && i === m1.send);
      const m2 = nextMove(b, b.graph, sent);
      expect(m2).toEqual({ pick: 'OR', slot: 0 });
      const filled = setSlot(b.graph, 0, 'OR');
      expect(nextMove(b, filled, sent)).toEqual({ check: true });
      expect(check(filled, b).status).toBe('pass');
    }
  });

  it('level 3 briefs are unchanged: the sign still asks for AND, and only 11 is wanted', () => {
    for (const seed of [0, 1, 2, 3, 42, 150]) {
      const b = briefFor(3, new Rng(seed));
      expect(b.level).toBe(3);
      expect(b.target).toMatchObject({ kind: 'gate', op: 'AND' });
      expect(b.fixtures.filter((f) => wanted(f, b)).map((f) => [f.p, f.q])).toEqual([[1, 1]]);
      const four = briefFor(4, new Rng(seed));
      expect(four.target).toMatchObject({ kind: 'gate', op: 'OR' });
      expect(four.props).toEqual(b.props);
      expect(four.fixtures).toEqual(b.fixtures);
    }
  });
});

describe('level 5, No hat needed', () => {
  const briefs = SEEDS.map((seed) => briefFor(5, new Rng(seed)));
  const partOf = (b: Brief, op: 'NOT' | 'SAME' | null) => setSlot(b.graph, 0, op);
  const noP = (b: Brief, i: number) => b.fixtures[i].p === 0;

  it('is named No hat needed, the school rung before Hat, without whiskers, and warms grown-ups up', () => {
    expect(planFor(5).name).toBe('No hat needed');
    expect(LEVELS.school).toEqual({ min: 1, max: 6 });
    expect(LEVELS.grownup).toEqual({ min: 3, max: 9, order: [3, 4, 5, 6, 9, 8] });
    expect(isFlat(5)).toBe(false);
    // The reserved 7 reads as level 6 now; no range offers it.
    expect(planFor(7).level).toBe(6);
    expect(isFlat(8)).toBe(true);
  });

  it('has one fixed sensor reading P under one empty one-input slot offering same, then not', () => {
    for (const b of briefs) {
      expect(b.level).toBe(5);
      const list = slots(b.graph);
      expect(list).toEqual([{ index: 0, kind: 'unary', value: null }]);
      expect(choicesFor(b, list[0])).toEqual(['SAME', 'NOT']);
      expect(UNARY_OPS).toEqual(['SAME', 'NOT']);
      expect(b.graph).toEqual({
        kind: 'unary',
        op: null,
        a: { kind: 'sensor', prop: b.props[0], fixed: true },
      });
      expect(b.target).toEqual({
        kind: 'unary',
        op: 'NOT',
        a: { kind: 'sensor', prop: b.props[0], fixed: true },
      });
      // Exactly one input: a unary node never carries a second arm.
      expect(Object.keys(b.graph).sort()).toEqual(['a', 'kind', 'op']);
      expect(Object.keys(partOf(b, 'NOT')).sort()).toEqual(['a', 'kind', 'op']);
    }
  });

  it('has four fixtures, one per tuple, with distinct species and colors', () => {
    for (const b of briefs) {
      expect(b.fixtures.map((f) => `${f.p}${f.q}`).sort()).toEqual(['00', '01', '10', '11']);
      expect(new Set(b.fixtures.map((f) => f.species)).size).toBe(4);
      expect(new Set(b.fixtures.map((f) => f.color)).size).toBe(4);
    }
  });

  it('the same seed gives the same brief, and seeds cover all three sensors and six briefs', () => {
    expect(briefFor(5, new Rng(7))).toEqual(briefFor(5, new Rng(7)));
    expect(new Set(briefs.map((b) => b.props[0]))).toEqual(new Set(PROPS));
    expect(new Set(briefs.map((b) => b.props.join('-'))).size).toBe(6);
  });

  it('wants friends without P whatever Q is: 00 and 01 open, 10 and 11 shut', () => {
    for (const b of briefs) {
      for (const f of b.fixtures) expect(wanted(f, b)).toBe(f.p === 0);
      // The two Q-only rows on their own: Q never changes the door.
      const q01 = b.fixtures.find((f) => f.p === 0 && f.q === 1)!;
      const q11 = b.fixtures.find((f) => f.p === 1 && f.q === 1)!;
      expect(wanted(q01, b)).toBe(true);
      expect(wanted(q11, b)).toBe(false);
    }
  });

  it('NOT and SAME over a fixed sensor give not-p and p; over an empty sensor slot they stay incomplete', () => {
    const b = briefs[0];
    for (const f of b.fixtures) {
      expect(evaluate(partOf(b, 'NOT'), f, b)).toBe(f.p === 0);
      expect(evaluate(partOf(b, 'SAME'), f, b)).toBe(f.p === 1);
      expect(evaluate(b.graph, f, b)).toBe('incomplete');
    }
    // Rung 6 will put the part over a choosable sensor: NOT must never turn an empty socket into a yes.
    for (const op of ['NOT', 'SAME'] as const) {
      const overEmpty: Node = { kind: 'unary', op, a: sensor(null) };
      for (const f of [fx(0, 0), fx(0, 1), fx(1, 0), fx(1, 1)])
        expect(evaluate(overEmpty, f, b)).toBe('incomplete');
      expect(slots(overEmpty)).toEqual([
        { index: 0, kind: 'unary', value: op },
        { index: 1, kind: 'sensor', value: null },
      ]);
      expect(check(overEmpty, b)).toEqual({ status: 'incomplete', slot: 1 });
    }
  });

  it('accepts exactly the NOT filling; SAME fails all four rows; incomplete comes before fail', () => {
    for (const b of briefs) {
      expect(candidateGraphs(b)).toHaveLength(2);
      expect(solutions(b)).toEqual([partOf(b, 'NOT')]);
      expect(check(partOf(b, 'SAME'), b)).toEqual({ status: 'fail', rows: [0, 1, 2, 3] });
      expect(check(b.graph, b)).toEqual({ status: 'incomplete', slot: 0 });
      expect(complete(partOf(b, 'NOT'))).toBe(true);
    }
  });

  it('a failed Check traces a friend whose sensor reads no, in every seeded order', () => {
    for (const b of briefs) {
      const v = check(partOf(b, 'SAME'), b);
      if (v.status !== 'fail') throw new Error('SAME should fail');
      const i = traceRow(b, v);
      expect(noP(b, i)).toBe(true);
      expect(i).toBe(b.fixtures.findIndex((f) => f.p === 0));
    }
  });

  it('traceRow at levels 2–4 is the first failing row', () => {
    for (const level of [2, 3, 4]) {
      for (const seed of SEEDS.slice(0, 40)) {
        const b = briefFor(level, new Rng(seed));
        for (const g of candidateGraphs(b)) {
          const v = check(g, b);
          if (v.status === 'fail') expect(traceRow(b, v)).toBe(v.rows[0]);
        }
      }
    }
  });

  it('Help press 1 runs the first no-P friend from every state; press 2 installs a passing machine', () => {
    for (const b of briefs) {
      const first = b.fixtures.findIndex((f) => f.p === 0);
      for (const g of [b.graph, partOf(b, 'SAME'), partOf(b, 'NOT')]) {
        expect(helpFor(g, b, 1)).toEqual({ kind: 'run', fixture: first });
        const h = helpFor(g, b, 2);
        expect(h.kind).toBe('install');
        if (h.kind === 'install') expect(check(h.graph, b).status).toBe('pass');
      }
    }
  });

  it('the ghost finger sends a no-P friend, picks NOT and reaches a passing Check', () => {
    for (const b of briefs.slice(0, 80)) {
      const none = b.fixtures.map(() => false);
      const m1 = nextMove(b, b.graph, none);
      expect(m1).toHaveProperty('send');
      if (!('send' in m1)) continue;
      expect(noP(b, m1.send)).toBe(true);
      const sent = none.map((_, i) => i === m1.send);
      expect(nextMove(b, b.graph, sent)).toEqual({ pick: 'NOT', slot: 0 });
      const filled = partOf(b, 'NOT');
      expect(nextMove(b, filled, sent)).toEqual({ check: true });
      expect(check(filled, b).status).toBe('pass');
    }
  });

  it('lays out one fixed sensor, centred over the slot, in the level 3 box', () => {
    for (const [w, h] of [
      [1366, 1024],
      [1024, 1366],
      [1920, 1080],
    ]) {
      const v = computeView(w, h);
      const five = machineLayout(5, v);
      const three = machineLayout(3, v);
      expect(five).not.toBeNull();
      if (!five || !three) continue;
      expect(five.sensors).toHaveLength(1);
      const s = five.sensors[0];
      expect(s.x + s.w / 2).toBeCloseTo(five.slot!.x + five.slot!.w / 2);
      expect(five.slot).toEqual(three.slot);
      expect(five.machine).toEqual(three.machine);
      expect(five.picks).toEqual(three.picks);
    }
  });
});

describe('level 6, Hat, without whiskers', () => {
  const briefs = SEEDS.map((seed) => briefFor(6, new Rng(seed)));
  type G = 'AND' | 'OR' | null;
  type U = 'NOT' | 'SAME' | null;
  const fill = (b: Brief, gate: G, part: U) => setSlot(setSlot(b.graph, 0, gate), 1, part);
  const key = (f: Fixture) => `${f.p}${f.q}`;
  const fails = (b: Brief, g: Node) => {
    const v = check(g, b);
    return v.status === 'fail' ? v.rows.map((i) => key(b.fixtures[i])).sort() : [];
  };
  const states: [G, U][] = [];
  for (const gate of [null, 'AND', 'OR'] as G[])
    for (const part of [null, 'SAME', 'NOT'] as U[]) states.push([gate, part]);

  it('is named Hat, without whiskers, tops the school range and sits between 5 and the festival for grown-ups', () => {
    expect(planFor(6)).toEqual({ level: 6, name: 'Hat, without whiskers' });
    expect(LEVELS.school).toEqual({ min: 1, max: 6 });
    expect(LEVELS.grownup?.order).toEqual([3, 4, 5, 6, 9, 8]);
    expect(isFlat(6)).toBe(false);
  });

  it('has a gate under fixed P and a part over fixed Q: slots are [gate, unary], offering OPS then UNARY_OPS', () => {
    for (const b of briefs) {
      expect(b.level).toBe(6);
      const list = slots(b.graph);
      expect(list).toEqual([
        { index: 0, kind: 'gate', value: null },
        { index: 1, kind: 'unary', value: null },
      ]);
      expect(choicesFor(b, list[0])).toEqual([...OPS]);
      expect(choicesFor(b, list[1])).toEqual([...UNARY_OPS]);
      expect(b.graph).toEqual({
        kind: 'gate',
        op: null,
        a: { kind: 'sensor', prop: b.props[0], fixed: true },
        b: { kind: 'unary', op: null, a: { kind: 'sensor', prop: b.props[1], fixed: true } },
      });
      expect(b.target).toEqual(fill(b, 'AND', 'NOT'));
    }
  });

  it('has four fixtures, one per tuple, with distinct casts; seeds cover all six ordered pairs; same seed, same brief', () => {
    for (const b of briefs) {
      expect(b.fixtures.map(key).sort()).toEqual(['00', '01', '10', '11']);
      expect(new Set(b.fixtures.map((f) => f.species)).size).toBe(4);
      expect(new Set(b.fixtures.map((f) => f.color)).size).toBe(4);
      expect(b.props[0]).not.toBe(b.props[1]);
    }
    expect(new Set(briefs.map((b) => b.props.join('-'))).size).toBe(6);
    expect(briefFor(6, new Rng(11))).toEqual(briefFor(6, new Rng(11)));
  });

  it('wants only 10: rows 10 and 11 differ only in Q', () => {
    for (const b of briefs) {
      for (const f of b.fixtures) expect(wanted(f, b)).toBe(key(f) === '10');
      for (const f of b.fixtures) expect(has(f, b, b.props[1])).toBe(f.q === 1);
    }
  });

  it('accepts exactly AND with NOT; the other three fail the rows in the definition', () => {
    for (const b of briefs) {
      expect(candidateGraphs(b)).toHaveLength(4);
      expect(solutions(b)).toEqual([fill(b, 'AND', 'NOT')]);
      expect(fails(b, fill(b, 'AND', 'SAME'))).toEqual(['10', '11']);
      expect(fails(b, fill(b, 'OR', 'NOT'))).toEqual(['00', '11']);
      expect(fails(b, fill(b, 'OR', 'SAME'))).toEqual(['01', '11']);
      expect(check(b.graph, b)).toEqual({ status: 'incomplete', slot: 0 });
      expect(check(fill(b, 'OR', null), b)).toEqual({ status: 'incomplete', slot: 1 });
      expect(check(fill(b, null, 'SAME'), b)).toEqual({ status: 'incomplete', slot: 0 });
    }
  });

  it('a failed Check traces the first failing friend in screen order', () => {
    for (const b of briefs) {
      for (const [gate, part] of [
        ['AND', 'SAME'],
        ['OR', 'NOT'],
        ['OR', 'SAME'],
      ] as [G, U][]) {
        const v = check(fill(b, gate, part), b);
        if (v.status !== 'fail') throw new Error('should fail');
        expect(traceRow(b, v)).toBe(v.rows[0]);
      }
    }
  });

  it('repairSlot over all nine states: null only when right, an empty slot first, a single change never worse', () => {
    for (const b of briefs.slice(0, 60)) {
      const right = slots(fill(b, 'AND', 'NOT'));
      for (const [gate, part] of states) {
        const g = fill(b, gate, part);
        const r = repairSlot(g, b);
        if (gate === 'AND' && part === 'NOT') {
          expect(r).toBeNull();
          continue;
        }
        expect(r).not.toBeNull();
        const empty = slots(g).find((s) => s.value === null);
        if (empty) {
          expect(r).toBe(empty.index);
          continue;
        }
        const fixed = setSlot(g, r!, right[r!].value);
        expect(fails(b, fixed).length).toBeLessThanOrEqual(fails(b, g).length);
        const wrong = slots(g).filter((s) => s.value !== right[s.index].value).length;
        if (wrong === 1) expect(check(fixed, b).status).toBe('pass');
      }
      expect(repairSlot(fill(b, 'AND', 'SAME'), b)).toBe(1);
      expect(repairSlot(fill(b, 'OR', 'NOT'), b)).toBe(0);
      expect(repairSlot(fill(b, 'OR', 'SAME'), b)).toBe(0);
    }
  });

  it('Help press 1 runs the first failing friend for a complete wrong machine, else the welcome friend, and lights the repair slot', () => {
    for (const b of briefs) {
      const welcome = b.fixtures.findIndex((f) => key(f) === '10');
      for (const [gate, part] of states) {
        const g = fill(b, gate, part);
        const v = check(g, b);
        const h = helpFor(g, b, 1);
        expect(h).toEqual({
          kind: 'run',
          fixture: v.status === 'fail' ? v.rows[0] : welcome,
          glow: repairSlot(g, b),
        });
      }
    }
  });

  it('Help press 2 changes only the repair slot; press 3 installs the whole machine; a right machine is never changed', () => {
    for (const b of briefs.slice(0, 60)) {
      const right = fill(b, 'AND', 'NOT');
      const want = slots(right);
      for (const [gate, part] of states) {
        const g = fill(b, gate, part);
        const two = helpFor(g, b, 2);
        const three = helpFor(g, b, 3);
        if (gate === 'AND' && part === 'NOT') {
          expect(two.kind).toBe('run');
          expect(three.kind).toBe('run');
          continue;
        }
        if (two.kind !== 'install' || three.kind !== 'install') throw new Error('should install');
        const r = repairSlot(g, b)!;
        slots(g).forEach((s) => {
          if (s.index !== r) expect(slots(two.graph)[s.index].value).toBe(s.value);
          if (s.value === want[s.index].value) expect(slots(two.graph)[s.index].value).toBe(s.value);
        });
        expect(slots(two.graph)[r].value).toBe(want[r].value);
        expect(three.graph).toEqual(right);
        expect(check(three.graph, b).status).toBe('pass');
      }
    }
  });

  it('the ghost finger sends the welcome friend, fills the gate then the part, and reaches a passing Check', () => {
    for (const b of briefs.slice(0, 80)) {
      const none = b.fixtures.map(() => false);
      const m1 = nextMove(b, b.graph, none);
      expect(m1).toEqual({ send: b.fixtures.findIndex((f) => key(f) === '10') });
      const sent = none.map((_, i) => 'send' in m1 && i === m1.send);
      expect(nextMove(b, b.graph, sent)).toEqual({ pick: 'AND', slot: 0 });
      const half = fill(b, 'AND', null);
      expect(nextMove(b, half, sent)).toEqual({ pick: 'NOT', slot: 1 });
      const full = fill(b, 'AND', 'NOT');
      expect(nextMove(b, full, sent)).toEqual({ check: true });
    }
  });

  it('lays out two sensors over two slots, both pickers inside the box and the view; levels 3–5 unchanged', () => {
    for (const [w, h] of [
      [1024, 768],
      [844, 390],
      [1366, 1024],
      [1024, 1366],
      [1920, 1080],
    ]) {
      const v = computeView(w, h);
      const six = machineLayout(6, v);
      const three = machineLayout(3, v);
      if (!three) {
        expect(six).toBeNull();
        continue;
      }
      expect(six).not.toBeNull();
      if (!six) continue;
      expect(six.machine).toEqual(three.machine);
      expect(six.door).toEqual(three.door);
      const gate = six.slot!;
      const part = six.part!;
      expect(gate.w).toBeGreaterThanOrEqual(110);
      expect(part.w).toBeGreaterThanOrEqual(110);
      expect(overlaps(gate, part)).toBe(false);
      six.sensors.forEach((s, i) => {
        const under = i ? part : gate;
        expect(s.x + s.w / 2).toBeCloseTo(under.x + under.w / 2);
        expect(s.y + s.h).toBeLessThan(under.y);
      });
      const m = six.machine;
      for (const r of [gate, part, ...six.picks, ...six.partPicks, ...six.sensors]) {
        expect(r.x).toBeGreaterThanOrEqual(m.x);
        expect(r.x + r.w).toBeLessThanOrEqual(m.x + m.w);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
      }
      expect(six.picks).toHaveLength(2);
      expect(six.partPicks).toHaveLength(2);
      for (const lv of [3, 4, 5]) {
        const l = machineLayout(lv, v)!;
        expect(l.part).toBeNull();
        expect(l.partPicks).toEqual([]);
        expect(l.picks.map((p) => p.x)).toEqual([
          l.slot!.x + l.slot!.w / 2 - PICK - 10,
          l.slot!.x + l.slot!.w / 2 + 10,
        ]);
      }
    }
  });
});
