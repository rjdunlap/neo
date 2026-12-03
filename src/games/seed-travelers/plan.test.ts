import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { ALL_UNITS, planFor, roundFor, travels, UNITS, type MeadowUnit, type Unit } from './logic';
import {
  completeRoutes,
  MAPS,
  PLACES,
  PlanState,
  workingRoutes,
  type Board,
  type MapNode,
  type PlanTarget,
} from './plan';

/** Seed Travelers level 6 rules (docs/definitions/seed-travelers-6.md, "Rule tests"). */

const BOARDS: Board[] = ['A', 'B'];
const show = (r: readonly MapNode[]) => r.join(' > ');

describe('level 6: the maps', () => {
  it('hold the definition table exactly', () => {
    const table = (b: Board) => MAPS[b].map((p) => `${p.from}>${p.to}: ${p.helpers.join(',')}`);
    expect(table('A')).toEqual([
      'hill>stump: breeze,fur',
      'hill>bank: fur,stream',
      'stump>bank: breeze',
      'stump>garden: breeze,fur',
      'bank>garden: breeze,fur',
      'bank>island: stream',
    ]);
    expect(table('B')).toEqual([
      'hill>stump: fur',
      'hill>bank: breeze,stream',
      'stump>bank: fur',
      'stump>garden: fur',
      'bank>garden: breeze,fur',
      'bank>island: stream',
    ]);
  });
  it("level 5's table is unchanged: each seed travels with exactly its own helper", () => {
    const yes = ALL_UNITS.flatMap((u) => (['breeze', 'fur', 'stream'] as const).filter((c) => travels(u, c)));
    expect(yes).toEqual(['breeze', 'fur', 'stream']);
  });
});

describe('level 6: enumeration', () => {
  it('each board has five complete routes', () => {
    for (const b of BOARDS) expect(completeRoutes(b).map(show)).toHaveLength(5);
  });
  it('the working routes match the plan table', () => {
    const w = (b: Board, u: Unit, p: 'garden' | 'island') => workingRoutes(b, u, p).map(show);
    expect(w('A', 'plume', 'garden')).toEqual(['stump > garden', 'stump > bank > garden']);
    expect(w('A', 'burr', 'garden')).toEqual(['stump > garden', 'bank > garden']);
    expect(w('A', 'corky', 'island')).toEqual(['bank > island']);
    expect(w('B', 'plume', 'garden')).toEqual(['bank > garden']);
    expect(w('B', 'burr', 'garden')).toEqual(['stump > garden', 'stump > bank > garden']);
    expect(w('B', 'corky', 'island')).toEqual(['bank > island']);
  });
  it('no route takes a land seed to the island or the corky seed to the garden', () => {
    for (const b of BOARDS) {
      for (const u of UNITS) expect(workingRoutes(b, u, 'island')).toEqual([]);
      expect(workingRoutes(b, 'corky', 'garden')).toEqual([]);
    }
  });
});

/** Every distinct plan reachable by selecting seeds and editing trails (no runs), keyed by the trails. */
function reachablePlans(b: Board, garden: MeadowUnit): PlanState[] {
  const key = (s: PlanState) => ALL_UNITS.map((u) => show(s.route[u])).join('|') + `#${s.selected}`;
  const seen = new Map<string, PlanState>();
  const fresh = () => new PlanState(b, garden);
  const clone = (s: PlanState) => {
    const c = fresh();
    for (const u of ALL_UNITS) c.route[u] = [...s.route[u]];
    c.selected = s.selected;
    return c;
  };
  const queue = [fresh()];
  while (queue.length) {
    const s = queue.shift()!;
    const k = key(s);
    if (seen.has(k)) continue;
    seen.set(k, s);
    for (const u of ALL_UNITS) {
      const c = clone(s);
      c.tapSeed(u);
      queue.push(c);
    }
    for (const p of PLACES) {
      const c = clone(s);
      c.tapPlace(p);
      queue.push(c);
    }
  }
  return [...seen.values()];
}

const cloneFull = (s: PlanState) => {
  const c = new PlanState(s.board, s.garden, s.order);
  for (const u of ALL_UNITS) c.route[u] = [...s.route[u]];
  c.selected = s.selected;
  return c;
};

describe.each(BOARDS.flatMap((b) => UNITS.map((g) => [b, g] as const)))(
  'level 6 on board %s, garden %s',
  (b, g) => {
    const plans = reachablePlans(b, g);

    it('reaches every trail of every seed', () => {
      expect(plans.length).toBeGreaterThan(100);
    });

    it('route edits only append a joined place or take off the last one; a not-joined tap changes nothing', () => {
      for (const s of plans) {
        const u = s.selected;
        for (const p of PLACES) {
          const c = cloneFull(s);
          const before = u ? [...c.route[u]] : [];
          const o = c.tapPlace(p);
          if (!u) {
            expect(o.kind).toBe('none');
            continue;
          }
          const after = c.route[u];
          if (o.kind === 'add') {
            expect(after).toEqual([...before, p]);
            expect(before.length === 0 || !['garden', 'island'].includes(before[before.length - 1])).toBe(
              true,
            );
            expect(MAPS[b].some((x) => x.from === (before[before.length - 1] ?? 'hill') && x.to === p)).toBe(
              true,
            );
          } else if (o.kind === 'undo') expect(after).toEqual(before.slice(0, -1));
          else {
            expect(o.kind).toBe('not-joined');
            expect(after).toEqual(before);
          }
          for (const v of ALL_UNITS) if (v !== u) expect(c.route[v]).toEqual(s.route[v]);
        }
      }
    });

    it('runs: each seed stops at the first path without its helper, asked-for seeds stay, the rest come home', () => {
      for (const s0 of plans) {
        const s = cloneFull(s0);
        const runs = s.go();
        if (!runs) {
          expect(ALL_UNITS.every((u) => s.route[u].length === 0)).toBe(true);
          continue;
        }
        expect(runs.map((r) => r.unit)).toEqual(ALL_UNITS.filter((u) => s.route[u].length));
        for (const r of runs) {
          const firstStop = r.legs.findIndex((l) => !l.crossed);
          if (firstStop >= 0) expect(firstStop).toBe(r.legs.length - 1);
          expect(r.end).toBe(
            firstStop >= 0 ? r.legs[firstStop].from : s.route[r.unit][s.route[r.unit].length - 1],
          );
          if (r.end === 'island') expect(r.unit).toBe('corky');
        }
        s.land();
        for (const u of ALL_UNITS) {
          const want = s.patchFor(u);
          const r = runs.find((x) => x.unit === u);
          if (r && want && r.end === want) {
            expect(s.place[u]).toBe(want);
            expect(s.delivered.has(u)).toBe(true);
          } else expect(s.place[u]).toBe('hill');
        }
        // Done exactly when both asked-for seeds are delivered, whatever the third seed did.
        expect(s.done).toBe(s.delivered.has(g) && s.delivered.has('corky'));
      }
    });

    it('following the hint from every plan finishes within two seed picks, five place taps per seed and one Go', () => {
      for (const s0 of plans) {
        const s = cloneFull(s0);
        let picks = 0;
        let gos = 0;
        const taps: Record<string, number> = {};
        for (let step = 0; step < 30 && !s.done; step++) {
          const t = s.hintAction() as PlanTarget;
          expect(t).not.toBeNull();
          if ('unit' in t) {
            picks++;
            s.tapSeed(t.unit);
          } else if ('place' in t) {
            const u = s.selected!;
            taps[u] = (taps[u] ?? 0) + 1;
            const o = s.tapPlace(t.place);
            expect(o.kind).toBe(t.undo ? 'undo' : 'add');
          } else {
            gos++;
            expect(s.go()).not.toBeNull();
            s.land();
          }
        }
        expect(s.done).toBe(true);
        expect(picks).toBeLessThanOrEqual(2);
        expect(gos).toBe(1);
        for (const n of Object.values(taps)) expect(n).toBeLessThanOrEqual(5);
      }
    });
  },
);

describe('level 6: accounting', () => {
  it('a requested hint counts once per asked-for seed, never while a glow is up, and survives Restart', () => {
    const s = new PlanState('B', 'plume');
    s.askHint();
    expect(s.hints).toBe(1);
    s.askHint();
    expect(s.hints).toBe(1);
    // Delivering the garden seed clears the glow; the corky seed's hint then counts once more.
    s.tapSeed('plume');
    s.tapPlace('bank');
    s.tapPlace('garden');
    s.go();
    s.land();
    expect(s.delivered.has('plume')).toBe(true);
    expect(s.glow).toBe(false);
    s.askHint();
    s.askHint();
    expect(s.hints).toBe(2);
    s.restart();
    expect(s.hints).toBe(2);
    s.glow = false;
    s.askHint();
    s.askHint();
    expect(s.hints).toBe(2);
  });
  it('two runs in a row with no new delivery start the free glow, which counts nothing', () => {
    const s = new PlanState('A', 'burr');
    s.tapSeed('burr');
    s.tapPlace('stump');
    s.tapPlace('bank');
    s.tapPlace('garden');
    s.go();
    s.land();
    expect(s.glow).toBe(false);
    s.go();
    s.land();
    expect(s.glow).toBe(true);
    expect(s.hints).toBe(0);
    s.askHint();
    expect(s.hints).toBe(0);
  });
  it('a delivered seed does not lift and its trail is locked; Restart sends everything home', () => {
    const s = new PlanState('A', 'plume');
    s.tapSeed('corky');
    s.tapPlace('bank');
    s.tapPlace('island');
    s.go();
    s.land();
    expect(s.place.corky).toBe('island');
    expect(s.tapSeed('corky')).toBe(false);
    expect(s.canGo).toBe(false);
    s.restart();
    expect(ALL_UNITS.every((u) => s.place[u] === 'hill' && s.route[u].length === 0)).toBe(true);
    expect(s.delivered.size).toBe(0);
  });
  it('a land seed sent to the garden it was not asked for comes home', () => {
    const s = new PlanState('A', 'plume');
    s.tapSeed('burr');
    s.tapPlace('stump');
    s.tapPlace('garden');
    const [r] = s.go()!;
    expect(r.result).toBe('other');
    s.land();
    expect(s.place.burr).toBe('hill');
  });
});

describe('level 6: seeded rounds', () => {
  it('seeds 0-199 reach both boards, both garden seeds and every hill order; the same seed gives the same round', () => {
    const boards = new Set<string>();
    const gardens = new Set<string>();
    const orders = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const r = roundFor(new Rng(seed), 6);
      boards.add(r.board!);
      gardens.add(r.meadow!);
      orders.add(r.order.join(','));
      expect([...r.order].sort()).toEqual([...ALL_UNITS].sort());
      expect(roundFor(new Rng(seed), 6)).toEqual(r);
    }
    expect(boards.size).toBe(2);
    expect(gardens.size).toBe(2);
    expect(orders.size).toBe(6);
  });
  it('level 6 is Two patches, several plans; levels 1-5 keep their rounds', () => {
    expect(planFor(6)).toMatchObject({ level: 6, name: 'Two patches, several plans', finish: 'all' });
    for (const l of [1, 2, 3, 4, 5]) expect(roundFor(new Rng(3), l).board).toBeUndefined();
  });
});

const RAW = import.meta.glob<string>('./{voice,plan-scene}.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('level 6: voice lines', () => {
  it('every seedplan line the definition lists exists, and the scene uses only defined lines', () => {
    const defined = new Set([...RAW['./voice.ts'].matchAll(/'(seedplan\.[\w.]+)'/g)].map((m) => m[1]));
    const want = [
      'ask.plume',
      'ask.burr',
      'route',
      'joined',
      'go',
      'stayed',
      'arrived.plume',
      'arrived.burr',
      'other',
      'undo',
      'done',
    ].map((id) => `seedplan.${id}`);
    expect(want.filter((id) => !defined.has(id))).toEqual([]);
    const used = new Set([...RAW['./plan-scene.ts'].matchAll(/'(seedplan\.[\w.]+)'/g)].map((m) => m[1]));
    expect([...used].filter((id) => !defined.has(id))).toEqual([]);
    expect(want.filter((id) => !used.has(id))).toEqual([]);
  });
});
