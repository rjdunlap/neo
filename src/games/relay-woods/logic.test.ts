import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { cleanCreation, emptyCreations, keepCreation } from '../../content/creations';
import {
  eligible,
  fixture,
  layout,
  LEVELS,
  neighbors,
  ORDERS,
  PICTURES,
  QUARTERED,
  picture,
  pieces,
  Relay,
  roundFor,
  TOP,
  ROUTE_TOP,
  BOARDS,
  BOARD_IDS,
  Joiner,
  accepted,
  bridges,
  isJoined,
  joinFixture,
  joinRoundFor,
  reach,
  samePair,
  type Pair,
  valid,
  type Plan,
  ASK_CASES,
  ASK_CASE_IDS,
  Asker,
  askFixture,
  askPar,
  askRoundFor,
  askable,
  answer,
  bestAsks,
  candidates,
  certain,
  routes,
  type AskCaseId,
  PATHS_CASES,
  PATHS_CASE_IDS,
  Builder,
  acceptedSets,
  joinLayout,
  pathsFixture,
  pathsPar,
  pathsRoundFor,
  type PathsCaseId,
  LOCK_CASES,
  LOCK_CASE_IDS,
  Lockbox,
  hopsLeft,
  hopsPar,
  lockFixture,
  lockLayout,
  lockMoves,
  lockRoundFor,
  lockStart,
  nextMove,
  type LockCaseId,
  type LockState,
} from './logic';
// Independent edge-walk search: accepted simple walks, not the generator's path labels.
function walks(p: Plan, from = 'S', seen = [from]): string[][] {
  if (from === 'R') return [seen];
  return p.edges
    .filter((e) => !e.blocked && (e.a === from || e.b === from))
    .flatMap((e) => {
      const n = e.a === from ? e.b : e.a;
      return seen.includes(n) ? [] : walks(p, n, [...seen, n]);
    });
}
function hop(r: Relay, n: string) {
  expect(r.tap(n)).toBe('hop');
  return r.settle();
}
describe('Relay Woods finite graph and walking rules', () => {
  it('is deterministic, finite, reachable and has the promised whole topology pool', () => {
    for (let l = 1; l <= 4; l++)
      for (let seed = 1; seed <= 100; seed++) {
        const p = roundFor(l, new Rng(seed), 'teal');
        expect(p).toEqual(roundFor(l, new Rng(seed), 'teal'));
        expect(valid(p)).toBe(true);
        expect(p.nodes.length).toBeLessThanOrEqual(6);
        const w = walks(p),
          lengths = w.map((a) => a.length - 1).sort((a, b) => a - b);
        expect(lengths).toEqual(
          l === 1
            ? [2]
            : l === 2
              ? p.nodes.length === 4
                ? [2, 2]
                : [3, 3]
              : l === 3
                ? [p.nodes.length === 4 ? 2 : 3]
                : [2, p.nodes.length === 5 ? 3 : 4],
        );
        for (const node of p.nodes) expect(walks({ ...p, receiver: 'R' }, node)).not.toHaveLength(0);
        for (const path of w) {
          const r = new Relay(p);
          for (const n of path.slice(1)) hop(r, n);
          if (l < 4 || path.length === 3) {
            expect(r.complete()).not.toBeNull();
            expect(r.complete()).toBeNull();
          } else {
            expect(r.phase).toBe('retry');
            expect(r.misses).toBe(1);
            expect(r.complete()).toBeNull();
            r.feedbackDone();
            expect(r.holder).toBe('S');
            expect(r.hops).toBe(0);
          }
        }
      }
  });
  it('allows every open adjacency, including both equal routes and retracing at the blocked endpoint', () => {
    for (let l = 1; l <= 4; l++)
      for (let v = 0; v < 2; v++) {
        const p = fixture(l, v);
        for (const node of p.nodes.filter((n) => n !== 'R'))
          for (const next of neighbors(p, node)) {
            const r = new Relay(p);
            r.holder = node;
            r.route = ['S', node];
            expect(r.tap(next)).toBe('hop');
            r.settle();
            expect(r.holder).toBe(next);
          }
      }
    const r = new Relay(fixture(3));
    hop(r, 'A');
    expect(r.misses).toBe(0);
    expect(r.tap('R')).toBe('blocked');
    r.feedbackDone();
    expect(r.next).toBe('S');
    hop(r, 'S');
    hop(r, 'B');
    hop(r, 'R');
    expect(r.complete()?.misses).toBe(1);
  });
  it('counts loops only on long arrival and preserves cumulative help/errors across every reset', () => {
    const r = new Relay(fixture(4));
    hop(r, 'A');
    hop(r, 'S');
    hop(r, 'A');
    expect(r.misses).toBe(0);
    hop(r, 'R');
    expect([r.misses, r.lastArrival, r.phase]).toEqual([1, 4, 'retry']);
    r.feedbackDone();
    r.help();
    for (let i = 0; i < 4; i++) {
      r.reset();
      r.help();
    }
    expect([r.misses, r.hints]).toEqual([1, 1]);
    hop(r, 'B');
    expect(r.next).toBe('reset');
    r.reset();
    hop(r, 'A');
    hop(r, 'R');
    expect(r.complete()).toMatchObject({ misses: 1, hints: 1 });
  });
  it('ignores holder, malformed, stale and busy taps; only deliberate errors count; level1 exploration is free', () => {
    const r = new Relay(fixture(1));
    expect(r.tap('S')).toBe('ignored');
    expect(r.tap('fake')).toBe('ignored');
    for (let i = 0; i < 2; i++) {
      expect(r.tap('R')).toBe('not-next');
      expect(r.tap('R')).toBe('ignored');
      r.feedbackDone();
    }
    expect([r.misses, r.hints]).toEqual([0, 1]);
    expect(r.tap('A')).toBe('hop');
    expect(r.tap('R')).toBe('ignored');
    r.settle();
    hop(r, 'S');
    expect(r.misses).toBe(0);
    const e = new Relay(fixture(4));
    for (let i = 0; i < 2; i++) {
      expect(e.tap('R')).toBe('unjoined');
      e.feedbackDone();
    }
    expect([e.misses, e.hints]).toEqual([2, 1]);
    e.destroy();
    expect(e.tap('A')).toBe('ignored');
    expect(e.reset()).toBe(false);
    expect(e.complete()).toBeNull();
  });
  it('hints lead from every reachable state through real public rule transitions to one completion', () => {
    for (let l = 1; l <= 4; l++)
      for (let v = 0; v < 2; v++)
        for (const start of fixture(l, v).nodes.filter((n) => n !== 'R')) {
          const r = new Relay(fixture(l, v));
          r.holder = start;
          r.route = start === 'S' ? ['S'] : ['S', start];
          r.help();
          for (let i = 0; i < 8 && r.phase !== 'done'; i++) {
            const next = r.next;
            if (next === 'reset') r.reset();
            else {
              expect(neighbors(r.plan, r.holder)).toContain(next);
              hop(r, next);
            }
          }
          expect(r.complete()?.hints).toBe(1);
        }
  });
  it('rejects malformed or misleading graph fixtures', () => {
    const change = (f: (p: Plan) => void, l = 4) => {
      const p = fixture(l);
      f(p);
      expect(valid(p)).toBe(false);
      expect(() => new Relay(p)).toThrow();
    };
    change((p) => p.edges.push({ ...p.edges[0] }));
    change((p) => (p.edges[0].b = 'S'));
    change((p) => (p.edges = p.edges.filter((e) => e.a !== 'R' && e.b !== 'R')));
    change((p) => (p.edges[0].blocked = true));
    change((p) => (p.edges[0].blocked = true), 3);
    change((p) => p.nodes.push('invisible'));
    change((p) => (p.edges = p.edges.map((e) => ({ ...e, blocked: false }))), 3);
    const tied = fixture(2);
    tied.level = 4;
    expect(valid(tied)).toBe(false);
  });
});
describe('five arrived mosaics and full-size graph layout', () => {
  it('freezes all five distinct bounded payloads, survives Keep/repair and snapshots portrait contrast', () => {
    const all = PICTURES.map((id) => picture(id, 'brown'));
    expect(new Set(all.map((p) => JSON.stringify(p.pixels.map((c) => [c.x, c.y])))).size).toBe(5);
    for (const p of all) {
      expect(p.pixels.length).toBeLessThanOrEqual(36);
      expect(new Set(p.pixels.map((c) => `${c.x},${c.y}`)).size).toBe(p.pixels.length);
      expect(cleanCreation(p)).toEqual(p);
      const kept = keepCreation(emptyCreations(), p);
      expect(kept.picture.current).toEqual(p);
    }
    expect(picture('portrait', 'brown').pixels.some((c) => c.color === 'white')).toBe(true);
    const r = new Relay(fixture(1, 0, 'teal', 'portrait'));
    hop(r, 'A');
    hop(r, 'R');
    const made = r.complete()!;
    expect(made.creation).toEqual(r.plan.creation);
    if ('pixels' in made.creation) made.creation.pixels[0].x = 999;
    expect(r.plan.creation.pixels[0].x).not.toBe(999);
  });
  it('keeps every template/reflection full-size, separated, with clear edge segments and controls in both safe layouts', () => {
    for (const v of [
      computeView(1024, 768),
      computeView(768, 1024),
      computeView(844, 390, { left: 47, right: 47, top: 0, bottom: 21 }),
    ])
      for (let l = 1; l <= 4; l++)
        for (let variant = 0; variant < 2; variant++)
          for (const reflect of [false, true]) {
            const p = fixture(l, variant);
            p.reflect = reflect;
            const b = layout(v, p),
              nodes = Object.values(b.nodes);
            for (const a of nodes) {
              expect(a.x - 60 >= 0 && a.x + 60 <= v.w && a.y - 60 >= 230 && a.y + 60 <= v.h - 120).toBe(true);
              for (const c of nodes)
                if (a !== c) expect(Math.abs(a.x - c.x) >= 120 || Math.abs(a.y - c.y) >= 120).toBe(true);
            }
            for (const e of p.edges) {
              const a = b.nodes[e.a],
                z = b.nodes[e.b];
              for (const id of p.nodes.filter((n) => n !== e.a && n !== e.b)) {
                const c = b.nodes[id],
                  dx = z.x - a.x,
                  dy = z.y - a.y,
                  t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy)));
                expect(Math.hypot(c.x - (a.x + t * dx), c.y - (a.y + t * dy))).toBeGreaterThan(60);
              }
            }
          }
  });
});

/** Hops a loaded piece along the hint path to the receiver; returns the last settle result. */
function fly(r: Relay) {
  let last = '';
  for (let i = 0; i < 8 && r.phase === 'ready' && r.holder !== 'R'; i++) last = hop(r, r.next);
  return last;
}
describe('level 5, in pieces', () => {
  const arrived = (variant = 0) => {
    const r = new Relay(fixture(5, variant));
    expect(fly(r)).toBe('piece');
    return r;
  };
  it('cuts eligible pieces that cover the mosaic exactly', () => {
    for (const id of PICTURES) expect(eligible(picture(id), 3)).toBe(true);
    expect(PICTURES.filter((id) => eligible(picture(id), 4))).toEqual(['cake', 'kite', 'portrait']);
    for (const id of PICTURES)
      for (const n of [3, 4] as const) {
        const c = picture(id),
          cut = pieces(c, n),
          back = cut.flatMap((q, i) => {
            const [x0, y0] = n === 3 ? [0, i * 2] : [(i % 2) * 3, Math.floor(i / 2) * 3];
            expect(q.n).toBe(i + 1);
            return q.cells.map((k) => {
              expect(k.x >= 0 && k.x < q.w && k.y >= 0 && k.y < q.h).toBe(true);
              return { x: k.x + x0, y: k.y + y0, color: k.color };
            });
          }),
          sort = (a: typeof back) => a.map((k) => `${k.x},${k.y},${k.color}`).sort();
        expect(back).toHaveLength(c.pixels.length);
        expect(sort(back)).toEqual(sort(c.pixels));
      }
  });
  it('never sends in order 1, 2, 3 and builds valid rounds across seeds', () => {
    expect(ORDERS.map((o) => o.join())).not.toContain('1,2,3');
    for (let seed = 1; seed <= 200; seed++) {
      const p = roundFor(5, new Rng(seed), 'teal');
      expect(p).toEqual(roundFor(5, new Rng(seed), 'teal'));
      expect(p.order.join()).not.toBe('1,2,3');
      expect([...p.order].sort().join()).toBe('1,2,3');
      expect(p.pieces).toHaveLength(3);
      expect(valid(p)).toBe(true);
      expect(new Relay(p).piece).toBe(p.order[0]);
    }
  });
  it('admits both fixtures and rejects malformed level 5 plans', () => {
    for (const v of [0, 1]) expect(valid(fixture(5, v))).toBe(true);
    const bad = (f: (p: Plan) => void) => {
      const p = fixture(5);
      f(p);
      expect(valid(p)).toBe(false);
      expect(() => new Relay(p)).toThrow();
    };
    bad((p) => (p.edges[0].blocked = true));
    bad((p) => (p.order = [1, 2, 3]));
    bad((p) => (p.order = [1, 1, 3]));
    bad((p) => (p.pieces = []));
    bad((p) => (p.order = []));
    const l4 = fixture(4);
    l4.level = 5;
    l4.pieces = pieces(l4.creation, 3);
    l4.order = [2, 3, 1];
    expect(valid(l4)).toBe(false);
    const low = fixture(2);
    low.order = [2, 3, 1];
    expect(valid(low)).toBe(false);
  });
  it('routes a piece by the hop rule and arrives placing', () => {
    for (const v of [0, 1]) {
      const r = new Relay(fixture(5, v));
      expect(r.tap('R')).toBe('unjoined');
      expect([r.misses, r.hints]).toEqual([1, 0]);
      r.feedbackDone();
      expect(r.tap('S')).toBe('ignored');
      expect(r.tap('A')).toBe('hop');
      expect(r.tap('R')).toBe('ignored');
      expect(r.settle()).toBe('hop');
      expect(r.phase).toBe('ready');
      expect(fly(r)).toBe('piece');
      expect(r.phase).toBe('placing');
      expect(r.complete()).toBeNull();
    }
  });
  it('accepts only the matching space and counts one miss per wrong drop', () => {
    const r = arrived(),
      [a, b, c] = r.plan.order;
    expect(r.piece).toBe(a);
    for (const slot of [b, c]) expect(r.place(a, slot)).toBe('wrong');
    expect([r.misses, r.hints, r.phase, r.piece]).toEqual([2, 1, 'placing', a]);
    expect(r.place(a, a)).toBe('placed');
    expect([r.phase, r.holder, r.sent, r.piece]).toEqual(['ready', 'S', 1, b]);
    expect(fly(r)).toBe('piece');
    expect(r.place(b, a)).toBe('wrong');
    expect(r.misses).toBe(3);
    expect(r.placed.has(a)).toBe(true);
    expect(r.place(b, b)).toBe('placed');
    fly(r);
    expect(r.place(c, c)).toBe('whole');
    expect(r.phase).toBe('done');
    expect(r.hints).toBe(1);
    const made = r.complete()!;
    expect(made.misses).toBe(3);
    expect(made.creation).toEqual(r.plan.creation);
    if ('pixels' in made.creation) made.creation.pixels[0].x = 999;
    expect(r.plan.creation.pixels[0].x).not.toBe(999);
    expect(r.complete()).toBeNull();
  });
  it('keeps hints at most one and ignores input in the wrong phase', () => {
    const r = new Relay(fixture(5));
    const [a, b] = r.plan.order;
    expect(r.place(a, a)).toBe('ignored');
    expect(r.place(a, b)).toBe('ignored');
    expect([r.misses, r.errors, r.phase]).toEqual([0, 0, 'ready']);
    expect(r.tap('A')).toBe('hop');
    expect(r.place(a, a)).toBe('ignored');
    r.settle();
    hop(r, 'R');
    expect(r.tap('A')).toBe('ignored');
    expect(r.place(b, b)).toBe('ignored');
    expect(r.place(a, 9)).toBe('ignored');
    expect(r.reset()).toBe(false);
    expect([r.holder, r.route, r.misses, r.errors, r.phase]).toEqual(['R', ['S', 'A', 'R'], 0, 0, 'placing']);
    for (let i = 0; i < 5; i++) {
      r.place(a, b);
      r.help();
      expect(r.hints).toBeLessThanOrEqual(1);
    }
    expect(r.misses).toBe(5);
    r.destroy();
    expect(r.place(a, a)).toBe('ignored');
  });
  it('hints from every ready state of every round point to a valid neighbour toward the receiver', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const p = roundFor(5, new Rng(seed), 'teal');
      for (const start of p.nodes.filter((n) => n !== 'R')) {
        const r = new Relay(p);
        r.holder = start;
        r.route = start === 'S' ? ['S'] : ['S', start];
        const next = r.next;
        expect(neighbors(p, start)).toContain(next);
        expect(r.distance[next]).toBe(r.distance[start] - 1);
      }
      const r = new Relay(p);
      for (let i = 0; i < 3; i++) {
        r.help();
        fly(r);
        expect(r.place(r.piece!, r.piece!)).toBe(i === 2 ? 'whole' : 'placed');
      }
      expect(r.complete()).toMatchObject({ misses: 0, hints: 1 });
    }
  });
  it('sets the level ranges', () => {
    expect(LEVELS).toEqual({
      toddler: { min: 1, max: 2 },
      preschool: { min: 1, max: 4 },
      prek: { min: 2, max: 6 },
      school: { min: 4, max: 10 },
      grownup: { min: 10, max: 13 },
    });
  });
});

describe('Relay Woods level 6, Lost piece', () => {
  const auto = (r: Relay) => {
    const out: string[] = [];
    while (r.autoPiece !== null) out.push(r.autoArrive());
    return out;
  };
  it('loses exactly the second piece sent, fixed at round start, and admits only that plan', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const p = roundFor(6, new Rng(seed), 'teal');
      expect(p).toEqual(roundFor(6, new Rng(seed), 'teal'));
      expect(valid(p)).toBe(true);
      expect(p.lost).toBe(p.order[1]);
      expect(p.lost).not.toBe(p.order[0]);
      const r = new Relay(p);
      expect([r.phase, r.piece]).toEqual(['auto', null]);
      expect(auto(r)).toEqual(['placed', 'lost', 'placed']);
      expect([...r.placed].sort()).toEqual([p.order[0], p.order[2]].sort());
      expect([r.phase, r.misses, r.hints, r.splashed]).toEqual(['choosing', 0, 0, true]);
    }
    for (const v of [0, 1]) expect(valid(fixture(6, v))).toBe(true);
    const bad = fixture(6);
    bad.lost = bad.order[0];
    expect(valid(bad)).toBe(false);
    const none = fixture(6);
    none.lost = null;
    expect(valid(none)).toBe(false);
    const five = fixture(5);
    five.lost = 1;
    expect(valid(five)).toBe(false);
    expect(fixture(5).lost).toBeNull();
    expect(fixture(4).lost).toBeNull();
  });
  it('alternates the arms for the pieces that travel by themselves', () => {
    const r = new Relay(fixture(6, 1));
    expect([0, 1, 2].map((k) => r.autoRoute(k))).toEqual([r.plan.paths[0], r.plan.paths[1], r.plan.paths[0]]);
    for (const path of r.plan.paths) expect(path.length - 1).toBe(r.optimum);
  });
  it('ignores every tap, drop and choice while the pieces travel by themselves', () => {
    const r = new Relay(fixture(6));
    expect(r.tap('A')).toBe('ignored');
    expect(r.place(2, 2)).toBe('ignored');
    expect(r.choose(3)).toBe('ignored');
    expect(r.reset()).toBe(false);
    r.autoArrive();
    expect(r.choose(2)).toBe('ignored');
    expect([r.misses, r.errors, r.hints]).toEqual([0, 0, 0]);
  });
  it('counts one miss for a copy the receiver has, then sends and places the missing one', () => {
    const r = new Relay(fixture(6)),
      [a, lost, c] = r.plan.order;
    auto(r);
    expect(r.choose(a)).toBe('have');
    expect(r.choose(c)).toBe('have');
    expect([r.misses, r.hints, r.phase]).toEqual([2, 1, 'choosing']);
    expect(r.choose(9)).toBe('ignored');
    expect(r.choose(lost)).toBe('load');
    expect([r.phase, r.piece, r.holder]).toEqual(['ready', lost, 'S']);
    expect(r.choose(lost)).toBe('ignored');
    expect(fly(r)).toBe('piece');
    expect(r.place(lost, a)).toBe('wrong');
    expect(r.place(lost, lost)).toBe('whole');
    expect(r.phase).toBe('done');
    const made = r.complete()!;
    expect([made.misses, made.hints]).toEqual([3, 1]);
    expect(made.creation).toEqual(r.plan.creation);
    expect(r.complete()).toBeNull();
  });
  it('a helped round over many seeds finishes with one hint, and the hint always leads toward the receiver', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = new Relay(roundFor(6, new Rng(seed), 'teal'));
      auto(r);
      r.help();
      r.choose(r.plan.lost!);
      for (let i = 0; i < 2; i++) {
        r.help();
        if (r.holder !== 'R') expect(r.distance[r.next]).toBe(r.distance[r.holder] - 1);
      }
      fly(r);
      expect(r.place(r.piece!, r.piece!)).toBe('whole');
      expect(r.complete()).toMatchObject({ misses: 0, hints: 1 });
    }
  });
});

describe('Relay Woods level 7, Did it get there?', () => {
  const auto = (r: Relay) => {
    const out: string[] = [];
    while (r.autoPiece !== null) out.push(r.autoArrive());
    return out;
  };
  it('sends four quarters of an eligible picture over the diamond, with the third sent fixed as the missing tick', () => {
    expect(QUARTERED).toEqual(['cake', 'kite', 'portrait']);
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const p = roundFor(7, new Rng(seed), 'teal');
      expect(p).toEqual(roundFor(7, new Rng(seed), 'teal'));
      expect(valid(p)).toBe(true);
      expect(QUARTERED).toContain(p.pictureId);
      expect(eligible(p.creation, 4)).toBe(true);
      expect(p.nodes).toHaveLength(4);
      expect(p.pieces.map((q) => q.n)).toEqual([1, 2, 3, 4]);
      expect([...p.order].sort().join()).toBe('1,2,3,4');
      expect(p.lost).toBe(p.order[2]);
      expect(p.lost).not.toBe(p.order[0]);
      seen.add(p.order.join());
      const r = new Relay(p);
      expect([r.phase, r.piece]).toEqual(['auto', null]);
      expect(auto(r)).toEqual(['placed', 'placed', 'lost', 'placed']);
      expect([...r.placed].sort()).toEqual(p.order.filter((n) => n !== p.lost).sort());
      expect([r.phase, r.misses, r.hints, r.splashed]).toEqual(['waiting', 0, 0, false]);
    }
    expect(seen.size).toBeGreaterThan(12);
  });
  it('admits only the diamond, four eligible pieces and the third-sent loss', () => {
    expect(valid(fixture(7))).toBe(true);
    expect(fixture(7, 1).nodes).toHaveLength(4);
    const ring = fixture(7);
    Object.assign(ring, {
      ...fixture(6, 1),
      level: 7,
      pieces: ring.pieces,
      order: ring.order,
      lost: ring.lost,
    });
    expect(valid(ring)).toBe(false);
    const three = fixture(7);
    three.pieces = pieces(three.creation, 3);
    three.order = [1, 3, 2];
    three.lost = 2;
    expect(valid(three)).toBe(false);
    const flower = fixture(7, 0, 'teal', 'flower');
    expect(valid(flower)).toBe(false);
    const early = fixture(7);
    early.lost = early.order[1];
    expect(valid(early)).toBe(false);
    const six = fixture(6);
    six.lost = six.order[2];
    expect(valid(six)).toBe(false);
  });
  it('counts nothing while pieces travel, ticks fly or the quiet wait runs', () => {
    const r = new Relay(fixture(7));
    expect(r.tap('A')).toBe('ignored');
    expect(r.choose(1)).toBe('ignored');
    expect(r.reset()).toBe(false);
    r.open();
    expect(r.phase).toBe('auto');
    auto(r);
    expect(r.phase).toBe('waiting');
    expect(r.choose(r.plan.lost!)).toBe('ignored');
    expect(r.tap('A')).toBe('ignored');
    expect(r.reset()).toBe(false);
    r.help();
    expect([r.misses, r.errors]).toEqual([0, 0]);
    r.open();
    expect(r.phase).toBe('choosing');
  });
  it('counts one miss for a ticked copy, then resends the unticked one and its tick finishes the round', () => {
    const r = new Relay(fixture(7)),
      lost = r.plan.lost!,
      ticked = r.plan.order.filter((n) => n !== lost);
    auto(r);
    r.open();
    expect(r.choose(ticked[0])).toBe('have');
    expect([r.misses, r.hints, r.phase]).toEqual([1, 0, 'choosing']);
    expect(r.choose(lost)).toBe('load');
    expect([r.phase, r.piece, r.holder]).toEqual(['ready', lost, 'S']);
    expect(fly(r)).toBe('ticked');
    expect(r.phase).toBe('done');
    expect([...r.placed].sort()).toEqual([1, 2, 3, 4]);
    expect(r.place(lost, lost)).toBe('ignored');
    const made = r.complete()!;
    expect([made.misses, made.hints]).toEqual([1, 0]);
    expect(made.creation).toEqual(r.plan.creation);
    expect(made.creation).not.toBe(r.plan.creation);
    expect(r.complete()).toBeNull();
  });
  it('a helped round over many seeds keeps one hint, and the hint leads to the receiver', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = new Relay(roundFor(7, new Rng(seed), 'teal'));
      auto(r);
      r.open();
      r.choose(r.plan.order.find((n) => n !== r.plan.lost)!);
      r.choose(r.plan.order.find((n) => n !== r.plan.lost)!);
      expect(r.hints).toBe(1);
      r.choose(r.plan.lost!);
      for (let i = 0; i < 2; i++) {
        r.help();
        if (r.holder !== 'R') expect(r.distance[r.next]).toBe(r.distance[r.holder] - 1);
        hop(r, r.next);
      }
      expect(r.phase).toBe('done');
      expect(r.complete()).toMatchObject({ misses: 2, hints: 1 });
    }
  });
});

/** Walks the message by the BFS next friend until it reaches the receiver; returns the last settle result. */
function deliver(r: Relay) {
  let out: ReturnType<Relay['settle']> = 'ignored';
  for (let i = 0; i < 8 && out !== 'delivered' && out !== 'seen' && out !== 'wrong-lock'; i++) {
    expect(r.tap(r.next)).toBe('hop');
    out = r.settle();
  }
  return out;
}
describe('Relay Woods level 8, Postcard or envelope', () => {
  it('admits 8 on both level 2 shapes and 9 on the diamond only, never with a log or pieces', () => {
    expect(TOP).toBe(13);
    expect(ROUTE_TOP).toBe(9);
    expect(valid(fixture(8, 0))).toBe(true);
    expect(valid(fixture(8, 1))).toBe(true);
    expect(fixture(9, 1).nodes).toHaveLength(4);
    for (let seed = 0; seed < 60; seed++) {
      expect(valid(roundFor(8, new Rng(seed), 'brown'))).toBe(true);
      const nine = roundFor(9, new Rng(seed), 'brown');
      expect(valid(nine)).toBe(true);
      expect(nine.nodes).toHaveLength(4);
    }
    const log = fixture(8);
    log.edges[0].blocked = true;
    expect(valid(log)).toBe(false);
    const cut = fixture(8);
    cut.pieces = pieces(cut.creation, 3);
    cut.order = [2, 3, 1];
    expect(valid(cut)).toBe(false);
    const four = fixture(8);
    four.paths = fixture(4).paths;
    four.edges = fixture(4).edges;
    four.nodes = fixture(4).nodes;
    expect(valid(four)).toBe(false);
  });
  it('sends a hello and a surprise with different pictures, in both orders over seeds', () => {
    const firsts = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const p = roundFor(8, new Rng(seed), 'brown');
      expect(p.messages.map((m) => m.kind).sort()).toEqual(['hello', 'surprise']);
      expect(p.messages[0].pictureId).not.toBe(p.messages[1].pictureId);
      expect(p.messages.find((m) => m.kind === 'surprise')!.creation).toEqual(p.creation);
      expect(p.locks).toEqual([]);
      firsts.add(p.messages[0].kind);
    }
    expect(firsts).toEqual(new Set(['hello', 'surprise']));
    const two = fixture(8);
    two.messages = [two.messages[1], two.messages[1]];
    expect(valid(two)).toBe(false);
    for (let l = 1; l <= 7; l++) expect(fixture(l).messages).toEqual([]);
  });
  it('ignores stump taps while wrapping, and counts nothing at the tap', () => {
    const r = new Relay(fixture(8));
    expect(r.phase).toBe('wrapping');
    expect(r.tap('A')).toBe('ignored');
    expect(r.message?.kind).toBe('hello');
    expect(r.rightWrap).toBe('postcard');
    expect(r.wrap('envelope')).toBe('wrapped');
    expect(r.wrap('postcard')).toBe('ignored');
    expect(r.phase).toBe('ready');
    expect(r.misses).toBe(0);
  });
  it('lets the hello go either way and the surprise in an envelope, with no miss', () => {
    for (const hello of ['postcard', 'envelope'] as const) {
      const r = new Relay(fixture(8));
      r.wrap(hello);
      expect(deliver(r)).toBe('delivered');
      expect(r.phase).toBe('wrapping');
      expect(r.message?.kind).toBe('surprise');
      expect(r.rightWrap).toBe('envelope');
      r.wrap('envelope');
      expect(deliver(r)).toBe('delivered');
      expect(r.phase).toBe('done');
      expect(r.complete()).toMatchObject({ misses: 0, hints: 0 });
    }
  });
  it('counts one miss when a surprise postcard arrives, and waits for it to be wrapped again', () => {
    const r = new Relay(fixture(8));
    r.wrap('postcard');
    deliver(r);
    r.wrap('postcard');
    expect(r.tap(r.next)).toBe('hop');
    expect(r.misses).toBe(0);
    r.settle();
    expect(r.carried()).toEqual(['A']);
    expect(r.tap(r.next)).toBe('hop');
    expect(r.settle()).toBe('seen');
    expect(r.seenBy).toEqual(['A']);
    expect(r.misses).toBe(1);
    expect(r.phase).toBe('wrapping');
    expect(r.message?.kind).toBe('surprise');
    expect(r.holder).toBe('S');
    r.wrap('postcard');
    expect(deliver(r)).toBe('seen');
    expect(r.misses).toBe(2);
    expect(r.hints).toBe(1);
    r.wrap('envelope');
    expect(deliver(r)).toBe('delivered');
    const done = r.complete()!;
    expect(done).toMatchObject({ misses: 2, hints: 1 });
    expect(done.creation).toEqual(r.plan.creation);
    expect(done.creation).not.toBe(r.plan.creation);
    expect(r.complete()).toBeNull();
  });
  it('lists the carriers once each, revisits included, never the pet or the receiver', () => {
    const r = new Relay(fixture(8, 1));
    r.wrap('envelope');
    for (const id of ['A', 'B', 'A', 'S', 'C']) {
      expect(r.tap(id)).toBe('hop');
      r.settle();
    }
    expect(r.carried()).toEqual(['A', 'B', 'C']);
    expect(r.reset()).toBe(true);
    expect(r.wrapped).toBe('envelope');
    expect(r.carried()).toEqual([]);
  });
});
describe('Relay Woods level 9, Whose lock?', () => {
  it('sends the surprise alone, with both padlocks in both orders over seeds', () => {
    const orders = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const p = roundFor(9, new Rng(seed), 'brown');
      expect(p.messages.map((m) => m.kind)).toEqual(['surprise']);
      expect([...p.locks].sort()).toEqual(['pet', 'receiver']);
      orders.add(p.locks.join());
    }
    expect(orders.size).toBe(2);
    const one = fixture(9);
    one.locks = ['receiver'];
    expect(valid(one)).toBe(false);
  });
  it("finishes with the receiver's padlock", () => {
    const r = new Relay(fixture(9));
    expect(r.phase).toBe('locking');
    expect(r.tap('A')).toBe('ignored');
    expect(r.lock('receiver')).toBe('locked');
    expect(deliver(r)).toBe('delivered');
    expect(r.phase).toBe('done');
    expect(r.complete()).toMatchObject({ misses: 0, hints: 0 });
  });
  it("counts one miss for the pet's padlock, ignores input while it returns, then locks again", () => {
    const r = new Relay(fixture(9));
    r.lock('pet');
    expect(deliver(r)).toBe('wrong-lock');
    expect(r.misses).toBe(1);
    expect(r.phase).toBe('returning');
    expect(r.tap('A')).toBe('ignored');
    expect(r.lock('receiver')).toBe('ignored');
    expect(r.reset()).toBe(false);
    expect(r.misses).toBe(1);
    r.returned();
    expect(r.phase).toBe('locking');
    expect(r.holder).toBe('S');
    expect(r.locked).toBeNull();
    r.lock('pet');
    expect(deliver(r)).toBe('wrong-lock');
    expect(r.hints).toBe(1);
    r.returned();
    r.help();
    expect(r.hints).toBe(1);
    r.lock('receiver');
    expect(deliver(r)).toBe('delivered');
    expect(r.complete()).toMatchObject({ misses: 2, hints: 1 });
  });
});

describe('Relay Woods level 10, Keep everyone joined', () => {
  const key = (p: Pair) => [...p].sort((a, b) => a - b).join('-');
  const keys = (ps: Pair[]) => ps.map(key).sort();
  const expected: Record<string, string[]> = {
    tail: ['0-5', '1-5', '2-5'],
    'two-tails': ['3-4'],
    line: ['0-4'],
  };
  const allNew = (id: (typeof BOARD_IDS)[number]): Pair[] => {
    const b = BOARDS[id],
      out: Pair[] = [];
    for (let a = 0; a < b.n; a++)
      for (let c = a + 1; c < b.n; c++) if (!b.paths.some((e) => samePair(e, [a, c]))) out.push([a, c]);
    return out;
  };
  // Independent connectivity check (union-find) rather than the module's reach().
  const connected = (n: number, ps: Pair[]) => {
    const p = [...Array(n).keys()];
    const f = (x: number): number => (p[x] === x ? x : (p[x] = f(p[x])));
    for (const [a, b] of ps) p[f(a)] = f(b);
    return new Set(p.map((_, i) => f(i))).size === 1;
  };
  const tapPair = (j: Joiner, a: number, b: number) => {
    j.tap(a);
    return j.tap(b);
  };
  const wrongPair = (id: (typeof BOARD_IDS)[number]): Pair =>
    allNew(id).find((p) => !expected[id].includes(key(p)))!;

  it('has three frozen boards that are joined, have bridges, and re-derive their answers', () => {
    expect([...BOARD_IDS].sort()).toEqual(['line', 'tail', 'two-tails']);
    for (const id of BOARD_IDS) {
      const b = BOARDS[id];
      expect(isJoined(b.n, b.paths)).toBe(true);
      expect(connected(b.n, b.paths)).toBe(true);
      expect(reach(b.n, b.paths).size).toBe(b.n);
      const br = bridges(b.n, b.paths);
      expect(br.length).toBeGreaterThan(0);
      const indep = b.paths.filter(
        (_, i) =>
          !connected(
            b.n,
            b.paths.filter((__, j) => j !== i),
          ),
      );
      expect(keys(br)).toEqual(keys(indep));
      for (const p of b.paths) expect(p[0] < b.n && p[1] < b.n && p[0] !== p[1]).toBe(true);
      const acc = allNew(id).filter((q) => {
        const ps = [...b.paths, q];
        return ps.every((_, i) =>
          connected(
            b.n,
            ps.filter((__, j) => j !== i),
          ),
        );
      });
      expect(keys(accepted(b))).toEqual(keys(acc));
      expect(keys(accepted(b))).toEqual(expected[id]);
    }
    expect(keys(bridges(5, BOARDS.line.paths))).toEqual(keys(BOARDS.line.paths));
  });

  it('leaves a bridge after every other new pair, and cutOff names it and the far friends', () => {
    for (const id of BOARD_IDS) {
      const b = BOARDS[id];
      for (const q of allNew(id)) {
        if (expected[id].includes(key(q))) continue;
        expect(bridges(b.n, [...b.paths, q]).length).toBeGreaterThan(0);
        const j = new Joiner(joinFixture(id));
        expect(tapPair(j, q[0], q[1])).toBe('bridge');
        const cut = j.cutOff()!;
        expect(cut).not.toBeNull();
        expect(bridges(b.n, j.paths).some((e) => samePair(e, cut.bridge))).toBe(true);
        expect(cut.group.length).toBeGreaterThan(0);
        expect(cut.group).not.toContain(0);
        const near = reach(
          b.n,
          j.paths.filter((e) => !samePair(e, cut.bridge)),
        );
        expect(cut.group.every((s) => !near.has(s))).toBe(true);
        expect(cut.group.length + near.size).toBe(b.n);
      }
    }
  });

  it('starts the cloud over a bridge, and the end stump is an endpoint of every accepted pair', () => {
    for (const id of BOARD_IDS) {
      const b = BOARDS[id];
      expect(bridges(b.n, b.paths).some((e) => samePair(e, b.cloud))).toBe(true);
      expect(b.end).not.toBe(0);
      for (const p of accepted(b)) expect(p).toContain(b.end);
      expect(new Joiner(joinFixture(id)).before).toEqual(bridges(b.n, b.paths));
    }
  });

  it('counts nothing for select, unselect and an already-joined pair', () => {
    for (const id of BOARD_IDS)
      for (const mirror of [false, true]) {
        const b = BOARDS[id];
        const j = new Joiner(joinFixture(id, mirror));
        expect(j.tap(1)).toBe('select');
        expect(j.tap(1)).toBe('unselect');
        expect(j.selected).toBeNull();
        const [a, c] = b.paths[0];
        expect(j.tap(a)).toBe('select');
        expect(j.tap(c)).toBe('joined');
        expect(j.selected).toBeNull();
        expect(j.phase).toBe('choosing');
        expect(j.added).toBeNull();
        expect(j.reset()).toBe(true);
        expect([j.misses, j.hints, j.errors]).toEqual([0, 0, 0]);
        expect(j.tap(-1)).toBe('ignored');
        expect(j.tap(b.n)).toBe('ignored');
        expect(j.tap(1.5)).toBe('ignored');
      }
  });

  it('counts exactly one miss per wrong pair and ignores taps while cut or raining', () => {
    for (const id of BOARD_IDS) {
      const w = wrongPair(id);
      const j = new Joiner(joinFixture(id));
      expect(tapPair(j, w[0], w[1])).toBe('bridge');
      expect(j.phase).toBe('cut');
      expect(j.misses).toBe(1);
      for (let s = 0; s < j.board.n; s++) expect(j.tap(s)).toBe('ignored');
      expect(j.reset()).toBe(false);
      expect(j.misses).toBe(1);
      expect(j.phase).toBe('cut');
      j.rained();
      expect(j.phase).toBe('choosing');
      expect(j.added).toBeNull();
      expect(j.selected).toBeNull();
      expect(j.paths).toEqual(j.board.paths);
      expect(j.cutOff()).toBeNull();
      // A second wrong pair: errors reach 2, hints 1.
      expect(tapPair(j, w[0], w[1])).toBe('bridge');
      expect(j.misses).toBe(2);
      expect(j.hints).toBe(1);
      j.rained();
      expect(tapPair(j, w[0], w[1])).toBe('bridge');
      expect(j.misses).toBe(3);
      expect(j.hints).toBe(1);
      j.rained();
      j.help();
      expect(j.hints).toBe(1);
      // Now an accepted pair.
      const [a, c] = accepted(j.board)[0];
      expect(tapPair(j, a, c)).toBe('safe');
      expect(j.phase).toBe('raining');
      expect(j.misses).toBe(3);
      for (let s = 0; s < j.board.n; s++) expect(j.tap(s)).toBe('ignored');
      expect(j.misses).toBe(3);
      expect(j.complete()).toBeNull();
      j.rained();
      expect(j.phase).toBe('done');
      expect(j.complete()).toEqual({ misses: 3, hints: 1 });
      expect(j.complete()).toBeNull();
      expect(j.tap(0)).toBe('ignored');
    }
  });

  it('accepts every accepted pair in either tap order, finishing with no hints and no creation', () => {
    for (const id of BOARD_IDS)
      for (const p of accepted(BOARDS[id]))
        for (const q of [p, [p[1], p[0]] as Pair]) {
          const j = new Joiner(joinFixture(id));
          expect(tapPair(j, q[0], q[1])).toBe('safe');
          expect(j.cutOff()).toBeNull();
          j.rained();
          const done = j.complete()!;
          expect(done).toEqual({ misses: 0, hints: 0 });
          expect(Object.keys(done)).not.toContain('creation');
        }
  });

  it('help drops a selection with no accepted partner and the glow is always useful', () => {
    for (const id of BOARD_IDS) {
      const b = BOARDS[id],
        acc = accepted(b),
        ends = new Set(acc.flat());
      for (let s = -1; s < b.n; s++)
        for (const helped of [false, true]) {
          const j = new Joiner(joinFixture(id));
          if (s >= 0) j.tap(s);
          if (helped) j.help();
          const g = j.glow;
          if (j.selected === null) expect(ends.has(g)).toBe(true);
          else if (j.partner(j.selected) === null) expect(g).toBe(j.selected);
          else expect(acc.some((p) => samePair(p, [j.selected!, g]))).toBe(true);
          if (helped && s >= 0 && !ends.has(s)) expect(j.selected).toBeNull();
        }
    }
  });

  it('a bot that follows the glow finishes in two taps, plus at most one extra', () => {
    for (const id of BOARD_IDS)
      for (let s = -1; s < BOARDS[id].n; s++)
        for (const helped of [false, true]) {
          const j = new Joiner(joinFixture(id));
          if (s >= 0) j.tap(s);
          if (helped) j.help();
          let taps = 0;
          while (j.phase === 'choosing' && taps < 6) {
            j.tap(j.glow);
            taps++;
          }
          expect(j.phase).toBe('raining');
          expect(taps).toBeLessThanOrEqual(3);
          if (j.selected === null && s < 0) expect(taps).toBe(2);
          expect(j.misses).toBe(0);
          j.rained();
          expect(j.complete()).toMatchObject({ misses: 0 });
        }
  });

  it('gives all three boards, both mirrors, the pet at 0 and distinct names over many seeds', () => {
    const boards = new Set<string>(),
      mirrors = new Set<boolean>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = joinRoundFor(new Rng(seed));
      boards.add(r.board.id);
      mirrors.add(r.mirror);
      expect(r.names).toHaveLength(r.board.n);
      expect(r.names[0]).toBe('Your pet');
      expect(new Set(r.names).size).toBe(r.names.length);
      expect(new Joiner(r).answers.length).toBeGreaterThan(0);
      expect(joinRoundFor(new Rng(seed))).toEqual(r);
    }
    expect([...boards].sort()).toEqual(['line', 'tail', 'two-tails']);
    expect(mirrors.size).toBe(2);
  });
});

describe('Relay Woods level 11, Who saw it?', () => {
  const ids: AskCaseId[] = ['11a', '11b'];
  const sorted = (g: number[][]) => g.map((x) => x.join(',')).sort();
  const expectedRoutes: Record<AskCaseId, string[]> = {
    '11a': ['0-1-2-3', '0-1-4-3', '0-4-1-2-3', '0-4-3'],
    '11b': ['0-1-2-3', '0-1-4-3', '0-4-1-2-3', '0-4-3', '0-5-4-3', '0-5-4-1-2-3'],
  };
  const expectedGroups: Record<AskCaseId, number[][]> = {
    '11a': [[1, 2], [1, 4], [1, 2, 4], [4]],
    '11b': [[1, 2], [1, 4], [1, 2, 4], [4], [4, 5], [1, 2, 4, 5]],
  };
  /** Every ordered sequence of distinct friends (every prefix), for exhaustive play. */
  const sequences = (friends: number[], seq: number[] = []): number[][] => [
    seq,
    ...friends.filter((f) => !seq.includes(f)).flatMap((f) => sequences(friends, [...seq, f])),
  ];
  const play = (id: AskCaseId, seq: number[]) => {
    const a = new Asker(askFixture(id));
    for (const f of seq) a.ask(f);
    return a;
  };

  it('matches the definition table: routes, candidates, par and best first asks', () => {
    expect(ASK_CASE_IDS.sort()).toEqual(ids);
    for (const id of ids) {
      const c = ASK_CASES[id];
      expect(c.receiver).toBe(3);
      expect(c.n).toBe(6);
      expect(
        routes(c)
          .map((r) => r.join('-'))
          .sort(),
      ).toEqual([...expectedRoutes[id]].sort());
      expect(sorted(candidates(c))).toEqual(sorted(expectedGroups[id]));
      expect(candidates(c).every((g) => g.every((x, i) => i === 0 || g[i - 1] < x))).toBe(true);
    }
    expect(askPar(ASK_CASES['11a'], candidates(ASK_CASES['11a']))).toBe(2);
    expect(askPar(ASK_CASES['11b'], candidates(ASK_CASES['11b']))).toBe(3);
    expect(bestAsks(ASK_CASES['11a'], candidates(ASK_CASES['11a']))).toEqual([2]);
    expect(bestAsks(ASK_CASES['11b'], candidates(ASK_CASES['11b']))).toEqual([2, 5]);
    expect(new Asker(askFixture('11a')).par).toBe(2);
    expect(new Asker(askFixture('11b')).par).toBe(3);
  });

  it('never has a path from the pet straight to the receiver', () => {
    for (const id of ids) {
      const c = ASK_CASES[id];
      expect(c.paths.some(([a, b]) => (a === 0 && b === c.receiver) || (b === 0 && a === c.receiver))).toBe(
        false,
      );
      for (const [a, b] of c.paths) {
        expect(a).not.toBe(b);
        expect(Math.max(a, b)).toBeLessThan(c.n);
      }
    }
  });

  it('over every sequence of asks, candidates never empty and the final group agrees with every answer', () => {
    for (const id of ids) {
      const friends = askable(ASK_CASES[id]);
      expect(friends).toEqual([1, 2, 4, 5]);
      const all = candidates(ASK_CASES[id]);
      for (const seq of sequences(friends)) {
        const a = new Asker(askFixture(id));
        for (const f of seq) {
          const before = a.candidates;
          const wasDone = a.done;
          const r = a.ask(f);
          expect(a.candidates.length).toBeGreaterThan(0);
          if (wasDone) {
            expect(r.result).toBe('ignored');
            expect(a.candidates).toEqual(before);
          }
        }
        // Every answer given is true of every remaining candidate (and so of the final group).
        for (const [f, yes] of a.asked) for (const g of a.candidates) expect(g.includes(f)).toBe(yes);
        expect(a.candidates.every((g) => all.some((x) => x.join() === g.join()))).toBe(true);
        if (a.done) {
          expect(a.carriers).toEqual(a.candidates[0]);
          for (const [f, yes] of a.asked) expect(a.carriers!.includes(f)).toBe(yes);
        } else expect(a.carriers).toBeNull();
        // Asking everyone always settles it.
        expect(play(id, [...seq, ...friends]).done).toBe(true);
      }
    }
  });

  it('following any best ask always finishes in exactly par asks, and the glow is a best ask', () => {
    for (const id of ids) {
      const walk = (seq: number[]) => {
        const a = play(id, seq);
        if (a.done) {
          expect(a.asks).toBe(a.par);
          expect(a.wasted).toBe(0);
          expect(a.fewest).toBe(true);
          expect(a.glow).toBeNull();
          return;
        }
        const best = bestAsks(a.round.case, a.candidates);
        expect(best.length).toBeGreaterThan(0);
        expect(a.glow).toBe(best[0]);
        expect(best).toContain(a.glow);
        for (const f of best) {
          expect(askable(a.round.case)).toContain(f);
          expect(certain(a.candidates, f)).toBe(false);
          walk([...seq, f]);
        }
      };
      walk([]);
    }
  });

  it('the glow is always a best ask, on every reachable position', () => {
    for (const id of ids)
      for (const seq of sequences(askable(ASK_CASES[id]))) {
        const a = play(id, seq);
        if (a.done) expect(a.glow).toBeNull();
        else expect(bestAsks(a.round.case, a.candidates)).toContain(a.glow);
      }
  });

  it('no sequence beats par, and clockwise asking costs 3 at 11a and 4 at 11b', () => {
    for (const id of ids) {
      const par = new Asker(askFixture(id)).par;
      for (const seq of sequences(askable(ASK_CASES[id]))) {
        const a = play(id, seq);
        if (a.done) expect(a.asks).toBeGreaterThanOrEqual(par);
      }
      const clockwise = askable(ASK_CASES[id]); // 1, 2, 4, 5 skipping pet and receiver
      const a = new Asker(askFixture(id));
      for (const f of clockwise) a.ask(f);
      expect(a.done).toBe(true);
    }
    const cw = (id: AskCaseId) => {
      const a = new Asker(askFixture(id));
      for (const f of [1, 2, 4, 5]) if (!a.done) a.ask(f);
      return a;
    };
    expect(cw('11a').asks).toBe(3);
    expect(cw('11b').asks).toBe(4);
    expect(cw('11a').fewest).toBe(false);
  });

  it('asking 5 at 11a is always certain (and wasted)', () => {
    const c = ASK_CASES['11a'];
    for (const seq of sequences([1, 2, 4])) {
      const a = play('11a', seq);
      if (a.done) continue;
      expect(certain(a.candidates, 5)).toBe(true);
      expect(answer(a.candidates, 5)).toBe(false);
    }
    expect(certain(candidates(c), 5)).toBe(true);
    const a = new Asker(askFixture('11a'));
    expect(a.ask(5)).toEqual({ result: 'no', certain: true });
    expect(a.asks).toBe(1);
    expect(a.wasted).toBe(1);
  });

  it('answers keep the larger group and a tie says not me', () => {
    const c = ASK_CASES['11a'];
    const cands = candidates(c);
    // 2 is in 2 of 4: a tie says no.
    expect(answer(cands, 2)).toBe(false);
    // 1 is in 3 of 4 and 4 is in 3 of 4: yes.
    expect(answer(cands, 1)).toBe(true);
    expect(answer(cands, 4)).toBe(true);
  });

  it('a repeat ask returns repeat, counts nothing and keeps the stored answer', () => {
    for (const id of ids)
      for (const f of askable(ASK_CASES[id])) {
        const a = new Asker(askFixture(id));
        const first = a.ask(f);
        const snapshot = {
          asks: a.asks,
          wasted: a.wasted,
          hints: a.hints,
          cands: a.candidates,
          said: a.asked.get(f),
        };
        const again = a.ask(f);
        if (a.done) {
          // Once finished everything is ignored.
          expect(['repeat', 'ignored']).toContain(again.result);
        } else expect(again.result).toBe('repeat');
        expect(a.asks).toBe(snapshot.asks);
        expect(a.wasted).toBe(snapshot.wasted);
        expect(a.hints).toBe(snapshot.hints);
        expect(a.candidates).toEqual(snapshot.cands);
        expect(a.asked.get(f)).toBe(snapshot.said);
        expect(snapshot.said).toBe(first.result === 'yes');
      }
  });

  it('a repeat of an asked friend mid-round is free and unchanged', () => {
    const a = new Asker(askFixture('11b'));
    a.ask(1);
    const said = a.asked.get(1);
    expect(a.ask(1).result).toBe('repeat');
    expect(a.asks).toBe(1);
    expect(a.asked.get(1)).toBe(said);
    expect(a.asked.size).toBe(1);
  });

  it('asking the pet or the receiver is ignored', () => {
    for (const id of ids) {
      const a = new Asker(askFixture(id));
      for (const f of [0, 3, -1, 6, 9]) expect(a.ask(f).result).toBe('ignored');
      expect(a.asks).toBe(0);
      expect(a.asked.size).toBe(0);
      expect(a.candidates).toEqual(candidates(ASK_CASES[id]));
    }
  });

  it('two certain asks set the hint to 1, and it never goes above 1', () => {
    for (const id of ids)
      for (const seq of sequences(askable(ASK_CASES[id]))) {
        const a = new Asker(askFixture(id));
        let wasted = 0;
        for (const f of seq) {
          const sure =
            !a.done && !a.asked.has(f) && askable(a.round.case).includes(f) && certain(a.candidates, f);
          const r = a.ask(f);
          if (sure) {
            wasted++;
            expect(r.certain).toBe(true);
          }
          expect(a.wasted).toBe(wasted);
          expect(a.hints).toBe(wasted >= 2 ? 1 : 0);
          expect(a.hints).toBeLessThanOrEqual(1);
        }
      }
    const a = new Asker(askFixture('11b'));
    a.help();
    a.help();
    expect(a.hints).toBe(1);
  });

  it('complete() returns once, only when done, with no misses', () => {
    for (const id of ids)
      for (const seq of sequences(askable(ASK_CASES[id]))) {
        const a = play(id, seq);
        if (!a.done) {
          expect(a.complete()).toBeNull();
          expect(a.claimed).toBe(false);
          continue;
        }
        const first = a.complete();
        expect(first).toEqual({ misses: 0, hints: a.hints });
        expect(a.misses).toBe(0);
        expect(a.complete()).toBeNull();
      }
  });

  it('fewest is true exactly when asks equal par', () => {
    for (const id of ids)
      for (const seq of sequences(askable(ASK_CASES[id]))) {
        const a = play(id, seq);
        expect(a.fewest).toBe(a.asks === a.par);
      }
  });

  it('askRoundFor gives six names, the pet at 0, both cases and both mirrors, and is seeded', () => {
    const seen = new Set<string>(),
      mirrors = new Set<boolean>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = askRoundFor(new Rng(seed));
      seen.add(r.case.id);
      mirrors.add(r.mirror);
      expect(r.names).toHaveLength(6);
      expect(r.names[0]).toBe('Your pet');
      expect(new Set(r.names).size).toBe(6);
      expect(r.board.n).toBe(6);
      expect(askRoundFor(new Rng(seed))).toEqual(r);
      const a = new Asker(r);
      expect(a.par).toBeGreaterThan(0);
    }
    expect([...seen].sort()).toEqual(ids);
    expect(mirrors.size).toBe(2);
  });
});

describe('Relay Woods level 12, Fewest new paths', () => {
  const ids: PathsCaseId[] = ['12a', '12b'];
  const key = (set: Pair[]) =>
    set
      .map((e) => [...e].sort((a, b) => a - b).join('-'))
      .sort()
      .join(' ');
  const expected: Record<PathsCaseId, { par: number; sets: string[] }> = {
    '12a': { par: 2, sets: ['2-3 4-5', '2-3 3-5 4-5'] },
    '12b': { par: 3, sets: ['1-2 3-4 4-5', '0-4 1-2 3-4 4-5'] },
  };
  /** Builds each pair by tapping its two ends. */
  const build = (b: Builder, pairs: Pair[]) => {
    for (const [x, y] of pairs) {
      expect(b.tap(x)).toBe('select');
      expect(b.tap(y)).toBe('built');
    }
  };
  /** Plays the glow's next move until the Rain test passes; returns the moves made. */
  const playNext = (b: Builder) => {
    let moves = 0;
    while (b.phase === 'choosing' && moves < 40) {
      const m = b.next;
      if (m === 'rain') expect(b.rain()).toBe('safe');
      else b.tap(m.stump);
      moves++;
    }
    b.rained();
    return moves;
  };

  it('matches the definition table: every path a bridge, the accepted sets and the one fewest set', () => {
    expect([...PATHS_CASE_IDS].sort()).toEqual(ids);
    for (const id of ids) {
      const c = PATHS_CASES[id];
      expect(c.n).toBe(6);
      expect(isJoined(c.n, c.paths)).toBe(true);
      expect(bridges(c.n, c.paths)).toEqual(c.paths);
      // No dotted line doubles a path.
      expect(c.dotted.every((d) => !c.paths.some((e) => samePair(e, d)))).toBe(true);
      expect(acceptedSets(c).map(key).sort()).toEqual([...expected[id].sets].sort());
      const { par, sets } = pathsPar(c);
      expect(par).toBe(expected[id].par);
      expect(sets).toHaveLength(1);
      expect(new Builder(pathsFixture(id)).par).toBe(par);
    }
  });

  it('agrees with removing each path in turn, and no two dotted lines save 12b', () => {
    for (const id of ids) {
      const c = PATHS_CASES[id];
      for (const e of c.paths)
        expect(
          reach(
            c.n,
            c.paths.filter((x) => x !== e),
          ).size < c.n,
        ).toBe(true);
    }
    const c = PATHS_CASES['12b'];
    for (let i = 0; i < c.dotted.length; i++)
      for (let k = i + 1; k < c.dotted.length; k++)
        expect(bridges(c.n, [...c.paths, c.dotted[i], c.dotted[k]]).length).toBeGreaterThan(0);
    // The costlier plans: at 12a the big loop 3–5 still needs 2–3 and 4–5; at 12b 0–4 cannot be taken away.
    expect(bridges(6, [...PATHS_CASES['12a'].paths, [3, 5]]).length).toBeGreaterThan(0);
    expect(
      acceptedSets(PATHS_CASES['12a']).filter((s) => s.some((e) => samePair(e, [3, 5])))[0],
    ).toHaveLength(3);
    expect(acceptedSets(c).filter((s) => s.some((e) => samePair(e, [0, 4])))).toHaveLength(1);
    expect(acceptedSets(c).filter((s) => s.some((e) => samePair(e, [0, 4])))[0]).toHaveLength(4);
  });

  it('draws every path and dotted line clear of every other stump centre on every view and mirror', () => {
    const views = [
      computeView(390, 844),
      computeView(844, 390),
      computeView(1024, 768),
      computeView(768, 1024),
    ];
    const gap = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    };
    for (const v of views)
      for (const id of ids)
        for (const mirror of [false, true]) {
          const c = PATHS_CASES[id],
            at = joinLayout(v, pathsFixture(id, mirror)).stumps;
          for (const [a, b] of [...c.paths, ...c.dotted])
            for (let s = 0; s < c.n; s++)
              if (s !== a && s !== b) expect(gap(at[s], at[a], at[b])).toBeGreaterThan(40);
        }
  });

  it('builds only on dotted lines; taking away, a pair already joined and a pair with no dotted line count nothing', () => {
    const b = new Builder(pathsFixture('12a'));
    expect(b.tap(0)).toBe('select');
    expect(b.tap(1)).toBe('joined');
    expect(b.tap(0)).toBe('select');
    expect(b.tap(3)).toBe('no-path');
    expect(b.tap(2)).toBe('select');
    expect(b.tap(2)).toBe('unselect');
    build(b, [[3, 2]]);
    expect(b.built).toEqual([[2, 3]]);
    expect(b.tap(2)).toBe('select');
    expect(b.tap(3)).toBe('removed');
    expect(b.built).toEqual([]);
    expect(b.misses + b.hints + b.errors).toBe(0);
    expect(b.tap(-1)).toBe('ignored');
    expect(b.tap(6)).toBe('ignored');
  });

  it('a Rain test that leaves a bridge is one miss, keeps her paths and names who is cut off; two set the hint', () => {
    const b = new Builder(pathsFixture('12a'));
    build(b, [[3, 5]]);
    expect(b.rain()).toBe('cut');
    expect(b.misses).toBe(1);
    expect(b.hints).toBe(0);
    // The first bridge left in board order is 1–2, which cuts off stump 2.
    expect(b.cutOff()).toEqual({ bridge: [1, 2], group: [2] });
    expect(b.tap(2)).toBe('ignored');
    expect(b.rain()).toBe('ignored');
    b.rained();
    expect(b.phase).toBe('choosing');
    expect(b.built).toEqual([[3, 5]]);
    expect(b.rain()).toBe('cut');
    b.rained();
    expect(b.misses).toBe(2);
    expect(b.hints).toBe(1);
    build(b, [
      [2, 3],
      [4, 5],
    ]);
    expect(b.rain()).toBe('safe');
    expect(b.cutOff()).toBeNull();
    b.rained();
    expect(b.fewest).toBe(false);
    expect(b.complete()).toEqual({ misses: 2, hints: 1 });
    expect(b.complete()).toBeNull();
  });

  it('a selection is dropped by Rain, and help is capped at one', () => {
    const b = new Builder(pathsFixture('12b'));
    b.tap(1);
    b.help();
    b.help();
    expect(b.hints).toBe(1);
    expect(b.rain()).toBe('cut');
    expect(b.selected).toBeNull();
  });

  it('the glow takes away an unneeded path, builds the fewest set, then lights Rain, finishing at the par', () => {
    for (const id of ids) {
      const b = new Builder(pathsFixture(id));
      expect(b.next).toEqual({ stump: b.target[0][0] });
      playNext(b);
      expect(b.phase).toBe('done');
      expect(b.fewest).toBe(true);
      expect(key(b.built)).toBe(expected[id].sets[0]);
      expect(b.complete()).toEqual({ misses: 0, hints: 0 });
    }
    // From a messy start (an unneeded path and a stray selection), the glow still leads to the fewest set.
    const b = new Builder(pathsFixture('12b'));
    build(b, [[0, 4]]);
    b.tap(5);
    expect(b.aim).toEqual([0, 4]);
    expect(b.next).toEqual({ stump: 5 });
    playNext(b);
    expect(b.fewest).toBe(true);
    expect(key(b.built)).toBe(expected['12b'].sets[0]);
  });

  it('the closing line is fewest exactly when the count equals the par', () => {
    const b = new Builder(pathsFixture('12b'));
    build(b, [
      [0, 4],
      [1, 2],
      [3, 4],
      [4, 5],
    ]);
    expect(b.rain()).toBe('safe');
    expect(b.fewest).toBe(false);
  });

  it('a seeded round is one of the two cases, with the pet at 0 and five different names', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 40; s++) {
      const r = pathsRoundFor(new Rng(s));
      seen.add(`${r.case.id}${r.mirror}`);
      expect(r.names[0]).toBe('Your pet');
      expect(new Set(r.names).size).toBe(6);
      expect(r.board.n).toBe(6);
    }
    expect(seen.size).toBe(4);
  });

  it('grown-ups play 10–13 and school stays 4–10', () => {
    expect(LEVELS.grownup).toEqual({ min: 10, max: 13 });
    expect(LEVELS.school).toEqual({ min: 4, max: 10 });
  });
});

describe('Relay Woods level 13, Two locks', () => {
  const ids: LockCaseId[] = ['13a', '13b'];
  const pars: Record<LockCaseId, number> = { '13a': 6, '13b': 10 };
  /** Taps each stump in turn. */
  const play = (b: Lockbox, taps: number[]) => taps.map((t) => b.tap(t));
  const best: Record<LockCaseId, number[]> = {
    // Pet locks; 0>1>3; 3 locks; 3>1>0; pet opens; 0>1>3; 3 opens.
    '13a': [0, 1, 3, 3, 1, 0, 0, 1, 3, 3],
    // 5 opens it; 5 locks; 5>4>2>3; 3 locks; 3>2>4>5; 5 opens; 5>4>2>3; 3 opens.
    '13b': [5, 5, 4, 2, 3, 3, 2, 4, 5, 5, 4, 2, 3, 3],
  };
  const costly: Record<LockCaseId, { taps: number[]; hops: number }> = {
    // The first trip round the ring.
    '13a': { taps: [0, 1, 2, 3, 3, 1, 0, 0, 1, 3, 3], hops: 7 },
    // Pet does three trips to 3, then 3 does three trips with 5.
    '13b': {
      taps: [...[0, 1, 2, 3, 3, 2, 1, 0, 0, 1, 2, 3, 3], ...[3, 2, 4, 5, 5, 4, 2, 3, 3, 2, 4, 5, 5]],
      hops: 18,
    },
  };
  /** Every state reachable with the box's two hasps. */
  const reachable = (id: LockCaseId) => {
    const c = LOCK_CASES[id],
      key = (s: LockState) => JSON.stringify(s),
      seen = new Map<string, LockState>([[key(lockStart()), lockStart()]]),
      todo = [lockStart()];
    while (todo.length) {
      const s = todo.pop()!;
      for (const { to } of lockMoves(c, s))
        if (!seen.has(key(to))) {
          seen.set(key(to), to);
          todo.push(to);
        }
    }
    return [...seen.values()];
  };
  /** Plays the glow until done; returns the box. */
  const bot = (b: Lockbox) => {
    for (let i = 0; i < 80 && !b.done; i++) {
      const m = b.next!;
      expect(m).not.toBeNull();
      const r = b.tap('hop' in m ? m.hop : m.own);
      expect(r).not.toBe('seen');
      expect(r).not.toBe('full');
      expect(r).not.toBe('far');
      expect(r).not.toBe('ignored');
    }
    return b;
  };

  it('the boards have six stumps, are joined, and 13a has no path from the pet to the receiver', () => {
    expect([...LOCK_CASE_IDS].sort()).toEqual(ids);
    for (const id of ids) {
      const c = LOCK_CASES[id];
      expect(c.n).toBe(6);
      expect(isJoined(c.n, c.paths)).toBe(true);
      expect(c.owners).toEqual([0, ...c.receivers]);
    }
    expect(LOCK_CASES['13a'].paths.some((e) => samePair(e, [0, 3]))).toBe(false);
    expect(LOCK_CASES['13b'].receivers).toEqual([3, 5]);
  });

  it('draws every path clear of every other stump centre on every view and mirror', () => {
    const gap = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    };
    for (const v of [
      computeView(390, 844),
      computeView(844, 390),
      computeView(1024, 768),
      computeView(768, 1024),
    ])
      for (const id of ids)
        for (const mirror of [false, true]) {
          const c = LOCK_CASES[id],
            at = joinLayout(v, lockFixture(id, mirror)).stumps;
          for (const [a, b] of c.paths)
            for (let s = 0; s < c.n; s++)
              if (s !== a && s !== b) expect(gap(at[s], at[a], at[b])).toBeGreaterThan(40);
        }
  });

  it('the par is 6 and 10 with two hasps, and one hasp has no plan for either case', () => {
    for (const id of ids) {
      expect(hopsPar(LOCK_CASES[id])).toBe(pars[id]);
      expect(hopsPar(LOCK_CASES[id], 1)).toBeNull();
      expect(new Lockbox(lockFixture(id)).par).toBe(pars[id]);
    }
  });

  it('each listed best plan reaches the par through the box and is the fewest', () => {
    for (const id of ids)
      for (const mirror of [false, true]) {
        const b = new Lockbox(lockFixture(id, mirror));
        const r = play(b, best[id]);
        expect(r).not.toContain('seen');
        expect(r).not.toContain('full');
        expect(r).not.toContain('far');
        expect(r).not.toContain('ignored');
        expect(b.done).toBe(true);
        expect(b.hops).toBe(pars[id]);
        expect(b.fewest).toBe(true);
        expect(b.misses).toBe(0);
        expect(b.complete()).toEqual({ misses: 0, hints: 0 });
      }
  });

  it('the costlier plans cost 7 and 18 hops and are not the fewest', () => {
    for (const id of ids) {
      const b = new Lockbox(lockFixture(id));
      const r = play(b, costly[id].taps);
      expect(r).not.toContain('seen');
      expect(r).not.toContain('full');
      expect(r).not.toContain('far');
      expect(r).not.toContain('ignored');
      expect(b.done).toBe(true);
      expect(b.hops).toBe(costly[id].hops);
      expect(b.fewest).toBe(false);
      expect(b.misses).toBe(0);
    }
  });

  it('an open box handed to a carrier is seen: one miss, nothing else changes', () => {
    const b = new Lockbox(lockFixture('13b'));
    const before = structuredClone(b.state);
    expect(b.tap(1)).toBe('seen');
    expect(b.tap(5)).toBe('opened');
    expect(b.tap(4)).toBe('seen');
    expect(b.misses).toBe(2);
    expect(b.hops).toBe(1);
    expect(b.state).toEqual({ at: 5, locks: [], opened: [5] });
    expect(before).toEqual(lockStart());
    const a = new Lockbox(lockFixture('13a'));
    expect(a.tap(1)).toBe('seen');
    expect(a.misses).toBe(1);
    expect(a.hops).toBe(0);
    expect(a.state).toEqual(lockStart());
  });

  it('an open box to a receiver or back to the pet is not a miss', () => {
    const b = new Lockbox(lockFixture('13b'));
    expect(b.tap(5)).toBe('opened');
    expect(b.tap(0)).toBe('hop');
    expect(b.tap(5)).toBe('hop');
    expect(b.misses).toBe(0);
    expect(b.hops).toBe(3);
    // Handing an open box to the pet at 13a, and a receiver already opened.
    const a = new Lockbox(lockFixture('13a'));
    expect(a.tap(0)).toBe('locked');
    expect(a.tap(1)).toBe('hop');
    expect(a.tap(3)).toBe('hop');
    expect(a.misses).toBe(0);
  });

  it('lock and open taps never change the hop count', () => {
    for (const id of ids) {
      const b = new Lockbox(lockFixture(id));
      expect(b.tap(0)).toBe('locked');
      expect(b.tap(0)).toBe('opened-own');
      expect(b.tap(0)).toBe('locked');
      expect(b.hops).toBe(0);
      expect(b.state).toEqual({ at: 0, locks: [0], opened: [] });
    }
    const b = new Lockbox(lockFixture('13a'));
    play(b, [0, 1, 3]);
    const h = b.hops;
    expect(b.tap(3)).toBe('locked');
    expect(b.state.locks).toEqual([0, 3]);
    expect(b.tap(3)).toBe('opened-own');
    expect(b.hops).toBe(h);
  });

  it("a carrier's tap on the holder is ignored and changes nothing", () => {
    const b = new Lockbox(lockFixture('13a'));
    play(b, [0, 1]);
    const state = structuredClone(b.state),
      hops = b.hops;
    expect(b.tap(1)).toBe('ignored');
    expect(b.state).toEqual(state);
    expect(b.hops).toBe(hops);
    expect(b.misses).toBe(0);
    for (const bad of [-1, 6, 1.5, NaN]) expect(b.tap(bad)).toBe('ignored');
    expect(b.state).toEqual(state);
  });

  it('a third padlock is refused and changes nothing', () => {
    const b = new Lockbox(lockFixture('13b'));
    // 5 locks, carries it to 3, 3 locks, then both padlocks come home to the pet.
    const r = play(b, [5, 5, 4, 2, 3, 3, 2, 1, 0]);
    expect(r.at(-1)).toBe('hop');
    expect(b.state).toEqual({ at: 0, locks: [3, 5], opened: [5] });
    const hops = b.hops,
      state = structuredClone(b.state);
    expect(b.tap(0)).toBe('full');
    expect(b.state).toEqual(state);
    expect(b.hops).toBe(hops);
    expect(b.misses).toBe(0);
  });

  it('a tap on a stump with no path from the holder is far and counts nothing', () => {
    const b = new Lockbox(lockFixture('13a'));
    expect(b.tap(3)).toBe('far');
    expect(b.tap(2)).toBe('far');
    expect(b.misses + b.hops).toBe(0);
    expect(b.state).toEqual(lockStart());
  });

  it('two misses set the hint, and hints never exceed one', () => {
    const b = new Lockbox(lockFixture('13a'));
    b.tap(1);
    expect(b.hints).toBe(0);
    b.tap(5);
    expect(b.hints).toBe(1);
    b.tap(1);
    b.help();
    b.help();
    expect(b.misses).toBe(3);
    expect(b.hints).toBe(1);
  });

  it('Start over puts the box at the pet, open, hops 0, and keeps the misses', () => {
    for (const id of ids) {
      const b = new Lockbox(lockFixture(id));
      b.tap(1);
      play(b, [0, 1]);
      expect(b.hops).toBe(1);
      expect(b.reset()).toBe(true);
      expect(b.state).toEqual(lockStart());
      expect(b.hops).toBe(0);
      expect(b.misses).toBe(1);
    }
    const b = bot(new Lockbox(lockFixture('13a')));
    expect(b.reset()).toBe(false);
  });

  it('from every reachable state the next move is a best move, and following it finishes in hopsLeft hops', () => {
    for (const id of ids) {
      const c = LOCK_CASES[id],
        all = reachable(id);
      expect(all.length).toBeGreaterThan(20);
      for (const s of all) {
        const left = hopsLeft(c, s);
        expect(left).not.toBeNull();
        const m = nextMove(c, s);
        if (s.opened.length === c.receivers.length) {
          expect(m).toBeNull();
          expect(left).toBe(0);
          continue;
        }
        expect(m).not.toBeNull();
        const step = lockMoves(c, s).find((x) => JSON.stringify(x.move) === JSON.stringify(m));
        expect(step).toBeDefined();
        expect(hopsLeft(c, step!.to)).toBe('hop' in m! ? left! - 1 : left);
        // Follow it to the end.
        let cur = s,
          hops = 0;
        for (let i = 0; i < 80; i++) {
          const n = nextMove(c, cur);
          if (!n) break;
          if ('hop' in n) hops++;
          cur = lockMoves(c, cur).find((x) => JSON.stringify(x.move) === JSON.stringify(n))!.to;
        }
        expect(cur.opened).toEqual(c.receivers);
        expect(hops).toBe(left);
      }
    }
  });

  it('the bot finishes at the par from the start, both cases and both mirrors, with no misses', () => {
    for (const id of ids)
      for (const mirror of [false, true]) {
        const b = bot(new Lockbox(lockFixture(id, mirror)));
        expect(b.done).toBe(true);
        expect(b.hops).toBe(pars[id]);
        expect(b.fewest).toBe(true);
        expect(b.misses).toBe(0);
      }
  });

  it('the bot also recovers after a miss and a mid-round state', () => {
    const b = new Lockbox(lockFixture('13b'));
    play(b, [1, 5, 5, 4]);
    bot(b);
    expect(b.done).toBe(true);
    expect(b.misses).toBe(1);
    expect(b.hops).toBe(pars['13b'] - 0);
  });

  it('complete() returns once, and only when done', () => {
    const b = new Lockbox(lockFixture('13a'));
    expect(b.complete()).toBeNull();
    play(b, best['13a'].slice(0, -1));
    expect(b.done).toBe(false);
    expect(b.complete()).toBeNull();
    b.tap(3);
    expect(b.done).toBe(true);
    expect(b.complete()).toEqual({ misses: 0, hints: 0 });
    expect(b.complete()).toBeNull();
    // Once done, taps are ignored.
    expect(b.tap(1)).toBe('ignored');
  });

  it('a seeded round gives both cases and mirrors with the pet at 0 and five different names, and repeats per seed', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 60; s++) {
      const r = lockRoundFor(new Rng(s));
      seen.add(`${r.case.id}${r.mirror}`);
      expect(r.names[0]).toBe('Your pet');
      expect([...r.names.slice(1)].sort()).toEqual(['Dot', 'Fern', 'Moss', 'Pip', 'Sunny']);
      expect(r.board.n).toBe(6);
      const again = lockRoundFor(new Rng(s));
      expect(again.case.id).toBe(r.case.id);
      expect(again.mirror).toBe(r.mirror);
      expect(again.names).toEqual(r.names);
      expect(bot(new Lockbox(r)).hops).toBe(pars[r.case.id]);
    }
    expect(seen.size).toBe(4);
  });

  it('the layout has a bubble beside every carrier only, and no bubble touches a stump, Help or Start over', () => {
    const hits = (a: { x0: number; y0: number; x1: number; y1: number }, b: typeof a) =>
      a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const box = (p: { x: number; y: number }, w: number, h: number) => ({
      x0: p.x - w / 2,
      y0: p.y - h / 2,
      x1: p.x + w / 2,
      y1: p.y + h / 2,
    });
    for (const v of [
      computeView(1024, 768),
      computeView(768, 1024),
      computeView(390, 844),
      computeView(844, 390),
    ])
      for (const id of ids)
        for (const mirror of [false, true]) {
          const r = lockFixture(id, mirror),
            c = r.case,
            l = lockLayout(v, r);
          expect(l.bubbles).toHaveLength(c.n);
          expect(l.stumps).toHaveLength(c.n);
          for (let i = 0; i < c.n; i++) {
            const carrier = i !== 0 && !c.receivers.includes(i);
            if (!carrier) {
              expect(l.bubbles[i]).toEqual(l.stumps[i]);
              continue;
            }
            expect(l.bubbles[i]).not.toEqual(l.stumps[i]);
            const bb = box(l.bubbles[i], 90, 70);
            expect(bb.x0).toBeGreaterThanOrEqual(0);
            expect(bb.y0).toBeGreaterThanOrEqual(0);
            expect(bb.x1).toBeLessThanOrEqual(v.w);
            expect(bb.y1).toBeLessThanOrEqual(v.h);
            for (const p of l.stumps) expect(hits(bb, box(p, 120, 120))).toBe(false);
            expect(hits(bb, box(l.reset, 130, 100))).toBe(false);
            expect(hits(bb, box(l.help, 130, 100))).toBe(false);
            expect(hits(bb, box(l.request, 400, 66))).toBe(false);
          }
        }
  });
});
