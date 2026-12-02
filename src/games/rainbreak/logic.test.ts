import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  LEVELS,
  RainRound,
  clears,
  describeLevel,
  LAYOUTS,
  planRound,
  reaching,
  solutions,
  spellable,
  type Helper,
  type Move,
  type Plan,
} from './logic';

const plan = (level: number, seed: number) => {
  const rng = new Rng(seed);
  return planRound(level, () => rng.next());
};
const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);
const LEVEL_IDS = [1, 2, 3];
const waterLane = (p: Plan) => p.lanes.indexOf('water');

function apply(r: RainRound, m: Move) {
  if ('tile' in m) r.tapTile(m.tile);
  else if ('word' in m) r.tapWord(m.word);
  else if ('held' in m) r.unspell();
  else if ('spot' in m) r.tapSpot(m.spot);
  else if ('placed' in m) r.takeBack(m.placed);
  else r.rain();
}

/** Spell a helper by tapping free tiles that match its word. */
function spell(r: RainRound, word: string) {
  for (const ch of word) {
    const t = r.plan.rack.findIndex((l, i) => l === ch && r.free(i));
    expect(t).toBeGreaterThanOrEqual(0);
    r.tapTile(t);
  }
}
function put(r: RainRound, h: Helper, spot: number) {
  spell(r, h.toUpperCase());
  expect(r.held?.helper).toBe(h);
  expect(r.tapSpot(spot)).toBe('placed');
}

function runHints(r: RainRound, limit = 20) {
  let n = 0;
  while (!r.done && n < limit) {
    const m = r.nextMove();
    expect(m).not.toBeNull();
    apply(r, m!);
    n++;
  }
  return n;
}

describe('Rainbreak levels', () => {
  it('school covers levels 1 to 3 and each layout is named', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 3 });
    const names = LEVEL_IDS.map(describeLevel);
    expect(new Set(names).size).toBe(3);
    for (const n of names) expect(n.length).toBeGreaterThan(0);
  });
});

describe('Rainbreak puzzles', () => {
  it('same seed gives the same plan; rack keeps its letters; spots sorted', () => {
    for (const level of LEVEL_IDS)
      for (const seed of SEEDS) {
        const a = plan(level, seed);
        expect(plan(level, seed)).toEqual(a);
        expect([...a.rack].sort()).toEqual([...LAYOUTS[level].rack].sort());
        expect([...a.spots].sort((x, y) => x - y)).toEqual(a.spots);
        expect(a.level).toBe(level);
      }
  });

  it('both mirrors occur, and mirroring flips lanes and fan together', () => {
    for (const level of LEVEL_IDS) {
      const base = LAYOUTS[level];
      const dirs = new Set<number>();
      for (const seed of SEEDS) {
        const p = plan(level, seed);
        dirs.add(p.fanDir);
        const n = base.lanes.length;
        const lanes = p.fanDir === 1 ? base.lanes : [...base.lanes].reverse();
        expect(p.lanes).toEqual(lanes);
        const spots = p.fanDir === 1 ? base.spots : base.spots.map((s) => n - 1 - s).sort((x, y) => x - y);
        expect(p.spots).toEqual(spots);
      }
      expect(dirs.size).toBe(2);
    }
  });

  it('a fan covers its own lane and the neighbour it blows toward', () => {
    for (const seed of SEEDS) {
      const p = plan(2, seed);
      const fanSpot = p.spots.findIndex((l) => p.lanes[l] === 'leaves');
      const placed: (Helper | null)[] = p.spots.map(() => null);
      placed[fanSpot] = 'fan';
      const r = reaching(p, placed);
      expect(r.leaves).toEqual([false, false, false]);
      expect(r.water).toEqual(p.lanes.map((t) => t === 'water'));
    }
  });

  it('every level has a solution over many seeds, and the solution set is exact', () => {
    for (const level of LEVEL_IDS)
      for (const seed of SEEDS) {
        const p = plan(level, seed);
        const sols = solutions(p);
        expect(sols.length).toBeGreaterThan(0);
        for (const s of sols) {
          expect(clears(p, s)).toBe(true);
          expect(
            spellable(
              p.rack,
              s.map((h) => h.toUpperCase()),
            ),
          ).toBe(true);
        }
        const w = waterLane(p);
        const wSpot = p.spots.indexOf(w);
        if (level === 1) {
          const expected: Helper[] = p.spots.map((l) => (l === w ? 'dam' : 'net'));
          expect(sols).toEqual([expected]);
        }
        if (level === 2) {
          expect(sols).toEqual([p.spots.map((l) => (l === w ? 'dam' : 'fan'))]);
          expect(sols.some((s) => s.includes('net'))).toBe(false);
        }
        if (level === 3) {
          expect(sols).toHaveLength(1);
          expect(sols[0][wSpot]).toBe('dam');
          expect(sols[0][1 - wSpot]).toBe('net');
          expect(spellable(p.rack, ['FAN', 'DAM'])).toBe(false);
          expect(spellable(p.rack, ['FAN'])).toBe(true);
        }
      }
  });

  it('a single helper never clears alone, and each layout has a tempting wrong setup', () => {
    for (const level of LEVEL_IDS)
      for (const seed of SEEDS.slice(0, 40)) {
        const p = plan(level, seed);
        for (const h of ['dam', 'net', 'fan'] as Helper[])
          for (let i = 0; i < p.spots.length; i++) {
            const placed: (Helper | null)[] = p.spots.map(() => null);
            placed[i] = h;
            expect(clears(p, placed)).toBe(false);
          }
        const w = waterLane(p);
        const at = (h0: Helper, h1: Helper): (Helper | null)[] => p.spots.map((l) => (l === w ? h0 : h1));
        if (level === 1) expect(clears(p, at('net', 'dam'))).toBe(false);
        if (level === 2) {
          expect(clears(p, at('dam', 'net'))).toBe(false);
          const r = reaching(p, at('dam', 'net'));
          const middle = 1;
          expect(r.leaves[middle]).toBe(true);
        }
        if (level === 3) {
          expect(clears(p, at('dam', 'fan'))).toBe(true);
          expect(solutions(p).some((s) => s.includes('fan'))).toBe(false);
        }
      }
  });
});

describe('Rainbreak round state', () => {
  const fresh = (level = 1, seed = 5) => new RainRound(plan(level, seed));

  it('spelling builds a word, a helper is held, and a non-word returns letters', () => {
    const r = fresh(1);
    const rack = r.plan.rack;
    const t = (c: string) => rack.findIndex((l, i) => l === c && r.free(i));
    expect(r.tapTile(t('D'))).toEqual({ kind: 'letter', letter: 'D' });
    expect(r.tapTile(t('A'))).toMatchObject({ kind: 'letter' });
    expect(r.tapTile(t('N'))).toEqual({ kind: 'notword', word: 'DAN' });
    expect(r.word).toEqual([]);
    expect(r.held).toBeNull();
    rack.forEach((_, i) => expect(r.free(i)).toBe(true));
    spell(r, 'DAM');
    expect(r.held?.helper).toBe('dam');
    expect(r.word).toEqual([]);
    for (const i of r.held!.tiles) expect(r.free(i)).toBe(false);
    // Nothing more can be spelled while holding.
    expect(r.tapTile(t('N'))).toEqual({ kind: 'none' });
  });

  it('tapWord trims, unspell returns letters', () => {
    const r = fresh(1);
    r.tapTile(0);
    r.tapTile(1);
    expect(r.tapTile(0)).toEqual({ kind: 'none' }); // already used
    expect(r.tapWord(1)).toBe(true);
    expect(r.word).toEqual([0]);
    expect(r.free(1)).toBe(true);
    expect(r.tapWord(5)).toBe(false);
    r.tapWord(0);
    expect(r.word).toEqual([]);
    spell(r, 'NET');
    expect(r.unspell()).toBe(true);
    expect(r.held).toBeNull();
    r.plan.rack.forEach((_, i) => expect(r.free(i)).toBe(true));
    expect(r.unspell()).toBe(false);
  });

  it('placing, replacing and taking back keep tiles consistent', () => {
    const r = fresh(2);
    expect(r.tapSpot(0)).toBe('empty');
    expect(r.tapSpot(9)).toBe('none');
    put(r, 'net', 0);
    expect(r.helpers).toEqual(['net', null]);
    expect(r.tapSpot(0)).toBe('none');
    const netTiles = [...r.placed[0]!.tiles];
    netTiles.forEach((i) => expect(r.free(i)).toBe(false));
    put(r, 'dam', 0); // replaces the net
    expect(r.helpers).toEqual(['dam', null]);
    netTiles.forEach((i) => {
      if (!r.placed[0]!.tiles.includes(i)) expect(r.free(i)).toBe(true);
    });
    spell(r, 'NET');
    expect(r.takeBack(0)).toBe(false); // holding
    r.unspell();
    expect(r.takeBack(0)).toBe(true);
    expect(r.helpers).toEqual([null, null]);
    expect(r.takeBack(0)).toBe(false);
    r.plan.rack.forEach((_, i) => expect(r.free(i)).toBe(true));
    // free() count matches tiles in use
    put(r, 'fan', 0);
    put(r, 'dam', 1);
    const used = r.plan.rack.filter((_, i) => !r.free(i)).length;
    expect(used).toBe(6);
  });

  it('rain with an empty circle is a free preview', () => {
    const r = fresh(1);
    expect(r.rain().counted).toBe(false);
    put(r, 'dam', r.plan.spots.indexOf(waterLane(r.plan)));
    const res = r.rain();
    expect(res.counted).toBe(false);
    expect(res.clear).toBe(false);
    expect(r.misses).toBe(0);
    expect(r.streak).toBe(0);
    expect(r.done).toBe(false);
  });

  it('failing full rains count misses and glow after two; a clear finishes', () => {
    const r = fresh(1);
    const w = r.plan.spots.indexOf(waterLane(r.plan));
    put(r, 'net', w);
    put(r, 'dam', 1 - w); // wrong way round
    expect(r.rain()).toMatchObject({ counted: true, clear: false });
    expect(r.misses).toBe(1);
    expect(r.glowing).toBe(false);
    r.rain();
    expect(r.misses).toBe(2);
    expect(r.glowing).toBe(true);
    r.takeBack(0);
    r.takeBack(1);
    put(r, 'dam', w);
    put(r, 'net', 1 - w);
    expect(r.rain()).toMatchObject({ counted: false, clear: true });
    expect(r.done).toBe(true);
    expect(r.misses).toBe(2);
    expect(r.tapTile(0)).toEqual({ kind: 'none' });
    expect(r.nextMove()).toBeNull();
  });
});

describe('Rainbreak hints', () => {
  const mk = (level: number, seed: number) => new RainRound(plan(level, seed));
  const hintSeeds = SEEDS.slice(0, 60);

  it('from a fresh round the hints reach done without a miss, in every level and mirror', () => {
    for (const level of LEVEL_IDS)
      for (const seed of hintSeeds) {
        const r = mk(level, seed);
        expect(runHints(r)).toBeLessThanOrEqual(20);
        expect(r.done).toBe(true);
        expect(r.misses).toBe(0);
      }
  });

  it('hints recover from awkward states', () => {
    for (const level of LEVEL_IDS)
      for (const seed of hintSeeds) {
        const p = plan(level, seed);
        const w = p.spots.indexOf(waterLane(p));
        const starts: Record<string, (r: RainRound) => void> = {
          'wrong net on water': (r) => put(r, 'net', w),
          'wrong dam on leaves': (r) => put(r, 'dam', 1 - w),
          'dam, net swapped': (r) => {
            put(r, 'net', w);
            put(r, 'dam', 1 - w);
          },
          'fan held': (r) => spell(r, 'FAN'),
          'half-spelled wrong word': (r) => spell(r, 'NA'),
          'half-spelled F': (r) => spell(r, 'F'),
          'non-word spelled': (r) => spell(r, 'TEN'),
          'dam held': (r) => spell(r, 'DAM'),
        };
        for (const [name, setup] of Object.entries(starts)) {
          if (name.includes('fan') && !p.rack.includes('F')) continue;
          if (name.includes('F') && !p.rack.includes('F')) continue;
          const r = new RainRound(p);
          setup(r);
          const n = runHints(r);
          expect(r.done, `${name} L${level} seed ${seed}`).toBe(true);
          expect(n).toBeLessThanOrEqual(20);
          expect(r.misses, `${name} L${level} seed ${seed}`).toBe(0);
        }
      }
  });

  it('level 3 with FAN placed first is recovered', () => {
    for (const seed of hintSeeds) {
      const p = plan(3, seed);
      const r = new RainRound(p);
      put(r, 'fan', 0);
      runHints(r);
      expect(r.done).toBe(true);
      expect(r.misses).toBe(0);
    }
  });

  it('takeHint counts one hint per move and none when done', () => {
    const r = mk(1, 3);
    const m = r.takeHint();
    expect(m).not.toBeNull();
    expect(r.hints).toBe(1);
    r.takeHint();
    expect(r.hints).toBe(2);
    const d = mk(1, 3);
    while (!d.done) apply(d, d.nextMove()!);
    const before = d.hints;
    expect(d.takeHint()).toBeNull();
    expect(d.hints).toBe(before);
  });
});
