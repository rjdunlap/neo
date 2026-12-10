import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  TURN3_AUTHORED,
  TURN3_BUDGET,
  TURN3_CLUES,
  TURN3_WORLDS,
  checkTurn3,
  dayOf3,
  decidingTurn3Sevens,
  forecast3,
  forecastTurn3,
  hasTurn3SixFlaps,
  makeTurn3Case,
  possibleTurn3,
  ruledOutTurn3,
  thirdTurned,
  tripleKey,
  turn3Clue,
  turn3Order,
  type Turn3Clue,
  type Turn3World,
  type WeatherTriple,
} from './lake';
import { WEATHERS, budgetFor, freshHistory, planFor, subsets, type History, type Weather } from './logic';

const upTo = (n: number) => Array.from({ length: n + 1 }, (_, k) => subsets(k, TURN3_CLUES)).flat();
const TRIPLES: WeatherTriple[] = WEATHERS.flatMap((a) =>
  WEATHERS.flatMap((b) => WEATHERS.map((c): WeatherTriple => [a, b, c])),
);
const decides = (c: Turn3World, open: readonly Turn3Clue[]) => possibleTurn3(c, open).size === 1;
const sorted = (s: Iterable<string>) => [...s].sort();

// Independent forecast straight from the definition's rule card.
function expected(c: Turn3World): WeatherTriple {
  const wet = c.temp === 'warm' ? 'rainy' : 'snowy';
  const near = c.wind === 'west' ? c.nearWest : c.nearEast;
  const far = c.turn === 'west' ? c.farWest : c.farEast;
  const outer = c.third === 'west' ? c.outerWest : c.outerEast;
  const crossed = (sky: string): Weather => (sky === 'sun' ? 'cloudy' : wet);
  return [near === 'sun' ? 'sunny' : near === 'cloud' ? 'cloudy' : wet, crossed(far), crossed(outer)];
}
/** A brute-force oracle over all 11,664 worlds. */
const left = (c: Turn3World, open: readonly Turn3Clue[]) =>
  new Set(TURN3_WORLDS.filter((w) => open.every((k) => w[k] === c[k])).map((w) => tripleKey(expected(w))));

/** Every 97th world: still all winds, every sky and both temperatures. */
const SAMPLE = [TURN3_AUTHORED, ...TURN3_WORLDS.filter((_, i) => i % 97 === 5)];
/** Every 389th world, for the hint sweep. */
const FEW = [TURN3_AUTHORED, ...TURN3_WORLDS.filter((_, i) => i % 389 === 11)];
/** Every 1,499th world, for the all-triples Check sweep. */
const FEWER = [TURN3_AUTHORED, ...TURN3_WORLDS.filter((_, i) => i % 1499 === 11)];

describe('Three days of turning wind: worlds', () => {
  it('has 11,664 worlds, the turn counts and the level plan', () => {
    expect(TURN3_WORLDS).toHaveLength(11664);
    expect(new Set(TURN3_WORLDS.map((w) => TURN3_CLUES.map((k) => w[k]).join())).size).toBe(11664);
    expect(TURN3_WORLDS.filter((w) => w.turn !== w.wind || w.third !== w.turn)).toHaveLength(8748);
    expect(TURN3_WORLDS.filter(thirdTurned)).toHaveLength(5832);
    expect(planFor(9).level).toBe(9);
    expect(budgetFor(9)).toBe(7);
    expect(TURN3_BUDGET).toBe(7);
    expect(turn3Order(TURN3_AUTHORED)).toEqual([
      'wind',
      'turn',
      'third',
      'nearEast',
      'farWest',
      'outerEast',
      'temp',
      'outerWest',
      'nearWest',
      'farEast',
    ]);
  });

  it('forecasts by the rule card and matches level 7 whenever all three winds match', () => {
    for (const w of TURN3_WORLDS) {
      expect(forecastTurn3(w)).toEqual(expected(w));
      if (w.turn === w.wind && w.third === w.wind) expect(forecastTurn3(w)).toEqual(forecast3(w));
    }
  });

  it("gives level 7's 22 triples: later days never sunny, never rain and snow", () => {
    const triples = new Set(TURN3_WORLDS.map((w) => tripleKey(forecastTurn3(w))));
    expect(triples.size).toBe(22);
    for (const t of triples) {
      const days = t.split('/');
      expect(days[1]).not.toBe('sunny');
      expect(days[2]).not.toBe('sunny');
      expect(days.includes('rainy') && days.includes('snowy')).toBe(false);
    }
  });

  it('possibleTurn3 agrees with a brute-force oracle', () => {
    const opens = upTo(TURN3_BUDGET).filter((_, i) => i % 7 === 0);
    for (const c of FEW) for (const open of opens) expect(possibleTurn3(c, open)).toEqual(left(c, open));
  });

  it('needs six flaps at least; the six-flap worlds are as defined; the route always decides', () => {
    const sevenCounts: Record<number, number> = {};
    const sixCounts: Record<number, number> = {};
    for (const w of TURN3_WORLDS) {
      expect(decides(w, turn3Order(w).slice(0, 7))).toBe(true);
      const sevens = decidingTurn3Sevens(w);
      sevenCounts[sevens.length] = (sevenCounts[sevens.length] ?? 0) + 1;
      // Opening more flaps never leaves more triples, so every deciding six sits inside a deciding seven, and every
      // deciding five inside a deciding six: searching those subsets is exact.
      const sixes = new Map<string, Turn3Clue[]>();
      for (const s of sevens)
        for (const k of s)
          sixes.set(
            s.filter((x) => x !== k).join(),
            s.filter((x) => x !== k),
          );
      const deciding6 = [...sixes.values()].filter((s) => decides(w, s));
      expect(deciding6.length > 0).toBe(hasTurn3SixFlaps(w));
      if (deciding6.length === 0) continue;
      sixCounts[deciding6.length] = (sixCounts[deciding6.length] ?? 0) + 1;
      expect(decides(w, turn3Order(w).slice(0, 6))).toBe(true);
      for (const s of deciding6)
        for (const k of s)
          expect(
            decides(
              w,
              s.filter((x) => x !== k),
            ),
          ).toBe(false);
    }
    expect(TURN3_WORLDS.filter(hasTurn3SixFlaps)).toHaveLength(864);
    expect(
      TURN3_WORLDS.filter((w) => hasTurn3SixFlaps(w) && (w.turn !== w.wind || w.third !== w.turn)),
    ).toHaveLength(648);
    expect(TURN3_WORLDS.filter((w) => hasTurn3SixFlaps(w) && thirdTurned(w))).toHaveLength(432);
    expect(sevenCounts).toEqual({ 1: 1280, 2: 4224, 4: 4384, 7: 384, 8: 1168, 12: 192, 20: 32 });
    expect(sixCounts).toEqual({ 1: 256, 2: 384, 4: 192, 8: 32 });
  }, 60_000);
});

describe('Three days of turning wind: authored case and fixture', () => {
  const c = TURN3_AUTHORED;
  const triples = (open: Turn3Clue[]) => sorted(possibleTurn3(c, open));

  it('is cloudy, cloudy, snowy, turning twice', () => {
    expect(forecastTurn3(c)).toEqual(['cloudy', 'cloudy', 'snowy']);
    expect(thirdTurned(c)).toBe(true);
    expect(c.turn).not.toBe(c.wind);
    expect(hasTurn3SixFlaps(c)).toBe(false);
  });

  it('matches the authored table row for row', () => {
    expect(triples(['wind'])).toHaveLength(22);
    expect(triples(['temp'])).toHaveLength(12);
    for (const t of triples(['temp'])) expect(t).not.toContain('rainy');
    expect(triples(['wind', 'nearEast'])).toHaveLength(7);
    for (const t of triples(['wind', 'nearEast'])) expect(t.startsWith('cloudy/')).toBe(true);
    // Level 7's route is left undecided.
    const level7: Turn3Clue[] = ['wind', 'nearEast', 'farEast', 'outerEast', 'temp'];
    expect(triples(level7)).toEqual(
      sorted(['cloudy/cloudy/cloudy', 'cloudy/cloudy/snowy', 'cloudy/snowy/cloudy', 'cloudy/snowy/snowy']),
    );
    // ... and both later vanes make it a dead end: Pine Isle is shut.
    expect(triples([...level7, 'turn', 'third'])).toEqual(
      sorted(['cloudy/cloudy/snowy', 'cloudy/snowy/snowy']),
    );
    // Level 8's habit: the third night keeps tomorrow night's west wind.
    const level8: Turn3Clue[] = ['wind', 'turn', 'nearEast', 'farWest', 'outerWest', 'temp'];
    expect(triples(level8)).toEqual(sorted(['cloudy/cloudy/cloudy', 'cloudy/cloudy/snowy']));
    expect(decides(c, [...level8, 'third'])).toBe(false);
    const vanes: Turn3Clue[] = ['wind', 'turn', 'third'];
    expect(triples([...vanes, 'nearEast', 'farWest', 'outerEast'])).toEqual(
      sorted(['cloudy/cloudy/rainy', 'cloudy/cloudy/snowy']),
    );
    expect(triples([...vanes, 'nearEast', 'farWest', 'temp'])).toEqual(
      sorted(['cloudy/cloudy/cloudy', 'cloudy/cloudy/snowy']),
    );
    expect(triples([...vanes, 'nearEast', 'outerEast', 'temp'])).toEqual(
      sorted(['cloudy/cloudy/snowy', 'cloudy/snowy/snowy']),
    );
    const noBell = possibleTurn3(c, [...vanes, 'farWest', 'outerEast', 'temp']);
    expect(sorted(dayOf3(noBell, 0))).toEqual(['cloudy', 'snowy', 'sunny']);
    expect(sorted(dayOf3(noBell, 1))).toEqual(['cloudy']);
    expect(sorted(dayOf3(noBell, 2))).toEqual(['snowy']);
    for (const s of subsets(7, TURN3_CLUES)) {
      if (s.includes('outerWest') || s.includes('nearWest') || s.includes('farEast')) {
        expect(decides(c, s)).toBe(false);
      }
    }
    expect(decidingTurn3Sevens(c)).toEqual([[...vanes, 'farWest', 'nearEast', 'outerEast', 'temp']]);
  });

  it('matches the six-flap fixture', () => {
    const f: Turn3World = {
      wind: 'west',
      turn: 'west',
      third: 'east',
      outerWest: 'rain',
      farWest: 'sun',
      nearWest: 'cloud',
      nearEast: 'sun',
      farEast: 'cloud',
      outerEast: 'sun',
      temp: 'warm',
    };
    expect(forecastTurn3(f)).toEqual(['cloudy', 'cloudy', 'cloudy']);
    const sixes = subsets(6, TURN3_CLUES).filter((s) => decides(f, s));
    expect(sixes.map((s) => sorted(s))).toEqual([
      sorted(['wind', 'turn', 'third', 'farWest', 'nearWest', 'outerEast']),
    ]);
    const sevens = decidingTurn3Sevens(f)
      .map((s) => s.filter((k) => !sixes[0].includes(k))[0])
      .sort();
    expect(sevens).toEqual(['farEast', 'nearEast', 'outerWest', 'temp']);
  });
});

describe('Three days of turning wind: the Check', () => {
  it('is total, with the first applicable reason, over sampled worlds and open sets of up to seven', () => {
    const reasons = new Set<string>();
    const settled = new Set<string>();
    const opens = upTo(TURN3_BUDGET).filter((_, i) => i % 11 === 0);
    for (const c of FEWER) {
      const order = turn3Order(c);
      for (const open of opens) {
        const l = possibleTurn3(c, open);
        const days = [0, 1, 2].map((d) => dayOf3(l, d as 0 | 1 | 2));
        for (const triple of TRIPLES) {
          const v = checkTurn3(c, open, triple);
          if (!l.has(tripleKey(triple))) {
            expect(v.kind).toBe('ruled-out');
            if (v.kind !== 'ruled-out') continue;
            const r = v.reason;
            expect(ruledOutTurn3(c, open, triple)).toEqual(r);
            reasons.add(r.kind === 'shared' ? 'shared' : `${r.kind}${r.day}`);
            if (r.kind === 'shared') {
              // Jointly ruled out only by the one thermometer.
              expect(triple.every((w, d) => days[d].has(w))).toBe(true);
              expect(triple).toContain('rainy');
              expect(triple).toContain('snowy');
            } else {
              // The first day (in order) whose card is not possible.
              const first = triple.findIndex((w, d) => !days[d].has(w));
              expect(r.day).toBe(first);
              if (r.kind === 'lake') {
                expect(triple[r.day]).toBe('sunny');
              } else {
                expect(open).toContain(r.by);
                // A vane alone never removes a card.
                expect(['wind', 'turn', 'third']).not.toContain(r.by);
                const before = order.filter((k) => open.includes(k));
                const seen = before.slice(0, before.indexOf(r.by) + 1);
                expect(dayOf3(possibleTurn3(c, seen), r.day).has(triple[r.day])).toBe(false);
                expect(dayOf3(possibleTurn3(c, seen.slice(0, -1)), r.day).has(triple[r.day])).toBe(true);
              }
            }
          } else if (l.size === 1) {
            expect(v.kind).toBe('right');
          } else {
            expect(v.kind).toBe('not-yet');
            if (v.kind !== 'not-yet') continue;
            expect(v.settled).toEqual([0, 1, 2].filter((d) => days[d].size === 1));
            expect(v.settled).not.toHaveLength(3);
            settled.add(v.settled.join());
          }
        }
      }
    }
    expect(reasons).toEqual(new Set(['clue0', 'clue1', 'clue2', 'lake1', 'lake2', 'shared']));
    expect(settled).toEqual(new Set(['', '0', '1', '2', '0,1', '0,2', '1,2']));
  }, 60_000);

  it('rules out a triple jointly only when it mixes rainy and snowy, in every sampled world', () => {
    for (const c of SAMPLE) {
      const route = turn3Order(c).slice(0, 6);
      for (const triple of TRIPLES) {
        const r = ruledOutTurn3(c, route, triple);
        if (r?.kind === 'shared') expect(triple.includes('rainy') && triple.includes('snowy')).toBe(true);
      }
    }
  });

  it('names the authored dead end, the lake rule and the right answer', () => {
    const c = TURN3_AUTHORED;
    expect(
      checkTurn3(c, ['wind', 'nearEast', 'farEast', 'outerEast', 'temp'], ['cloudy', 'cloudy', 'cloudy']),
    ).toEqual({ kind: 'not-yet', settled: [0] });
    const six: Turn3Clue[] = ['wind', 'turn', 'third', 'nearEast', 'farWest', 'outerEast'];
    expect(checkTurn3(c, six, ['cloudy', 'sunny', 'snowy'])).toEqual({
      kind: 'ruled-out',
      reason: { kind: 'lake', day: 1 },
    });
    expect(checkTurn3(c, [...six, 'temp'], ['cloudy', 'cloudy', 'snowy'])).toEqual({ kind: 'right' });
  });
});

describe('Three days of turning wind: hints', () => {
  it('decides within seven hints, never opens an eighth flap, and restarts close only off-route postcards', () => {
    const OPEN6 = upTo(6);
    for (const c of FEW) {
      const route = turn3Order(c).slice(0, TURN3_BUDGET);
      for (const start of OPEN6) {
        let open = [...start];
        let steps = 0;
        for (let h = turn3Clue(c, open); h; h = turn3Clue(c, open)) {
          for (const k of h.close) {
            expect(route).not.toContain(k);
            expect(['wind', 'turn', 'third', 'temp']).not.toContain(k);
          }
          open = open.filter((k) => !h.close.includes(k));
          expect(open).not.toContain(h.next);
          open.push(h.next);
          expect(open.length).toBeLessThanOrEqual(TURN3_BUDGET);
          steps++;
          expect(steps).toBeLessThanOrEqual(TURN3_BUDGET);
        }
        expect(decides(c, open)).toBe(true);
      }
    }
  }, 60_000);
});

describe('Three days of turning wind: rounds', () => {
  it('opens on the authored case, replays a seed, keeps a six-flap world in three and a third-night turn in two', () => {
    expect(makeTurn3Case(new Rng(1), true, freshHistory()).c).toEqual(TURN3_AUTHORED);
    const play = (seed: number) => {
      const rng = new Rng(seed);
      let h: History = freshHistory();
      const out: Turn3World[] = [];
      for (let i = 0; i < 12; i++) {
        const made = makeTurn3Case(rng, i === 0, h);
        out.push(made.c);
        h = made.next;
      }
      return out;
    };
    for (let seed = 1; seed <= 300; seed++) {
      const rounds = play(seed);
      expect(play(seed)).toEqual(rounds);
      for (let i = 2; i < rounds.length; i++) {
        expect(rounds.slice(i - 2, i + 1).some(hasTurn3SixFlaps)).toBe(true);
      }
      for (let i = 1; i < rounds.length; i++) expect(rounds.slice(i - 1, i + 1).some(thirdTurned)).toBe(true);
    }
  });
});
