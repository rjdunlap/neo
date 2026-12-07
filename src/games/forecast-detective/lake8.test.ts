import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  TURN_AUTHORED,
  TURN_CLUES,
  TURN_WORLDS,
  checkTurn,
  day1Of,
  day2Of,
  decidingTurnFives,
  forecast2,
  forecastTurn,
  hasTurnFourFlaps,
  makeTurnCase,
  possibleTurn,
  ruledOutTurn,
  turnClue,
  turnOrder,
  turned,
  type TurnClue,
  type TurnWorld,
  type WeatherPair,
} from './lake';
import { WEATHERS, budgetFor, freshHistory, planFor, subsets, type History, type Weather } from './logic';

const upTo = (n: number) => Array.from({ length: n + 1 }, (_, k) => subsets(k, TURN_CLUES)).flat();
const OPEN5 = upTo(5);
const PAIRS: WeatherPair[] = WEATHERS.flatMap((a) => WEATHERS.map((b): WeatherPair => [a, b]));
const key = (p: readonly Weather[]) => p.join('/');
const decides = (c: TurnWorld, open: readonly TurnClue[]) => possibleTurn(c, open).size === 1;

// Independent forecast straight from the definition's rule card.
function expected(c: TurnWorld): WeatherPair {
  const wet = c.temp === 'warm' ? 'rainy' : 'snowy';
  const near = c.wind === 'west' ? c.nearWest : c.nearEast;
  const far = c.turn === 'west' ? c.farWest : c.farEast;
  return [near === 'sun' ? 'sunny' : near === 'cloud' ? 'cloudy' : wet, far === 'sun' ? 'cloudy' : wet];
}
const left = (c: TurnWorld, open: readonly TurnClue[]) =>
  new Set(TURN_WORLDS.filter((w) => open.every((k) => w[k] === c[k])).map((w) => key(expected(w))));

/** Every ninth world: still both winds, both turns, every sky and both temperatures. */
const SAMPLE = [TURN_AUTHORED, ...TURN_WORLDS.filter((_, i) => i % 9 === 4)];
/** Every 29th world, for the slow all-pairs Check sweep. */
const FEW = [TURN_AUTHORED, ...TURN_WORLDS.filter((_, i) => i % 29 === 3)];

describe('The wind turns overnight: worlds', () => {
  it('has 648 worlds, half of them turned, and the level plan', () => {
    expect(TURN_WORLDS).toHaveLength(648);
    expect(new Set(TURN_WORLDS.map((w) => TURN_CLUES.map((k) => w[k]).join())).size).toBe(648);
    expect(TURN_WORLDS.filter(turned)).toHaveLength(324);
    expect(planFor(8).level).toBe(8);
    expect(budgetFor(8)).toBe(5);
    expect(turnOrder(TURN_AUTHORED)).toEqual([
      'wind',
      'turn',
      'nearWest',
      'farEast',
      'temp',
      'farWest',
      'nearEast',
    ]);
  });

  it('forecasts by the rule card and matches level 6 whenever the wind holds', () => {
    for (const w of TURN_WORLDS) {
      expect(forecastTurn(w)).toEqual(expected(w));
      if (!turned(w)) expect(forecastTurn(w)).toEqual(forecast2(w));
    }
  });

  it('gives the same ten pairs as level 6: the day after never sunny, never rain and snow', () => {
    const pairs = new Set(TURN_WORLDS.map((w) => key(forecastTurn(w))));
    expect(pairs.size).toBe(10);
    for (const p of pairs) {
      const [a, b] = p.split('/');
      expect(b).not.toBe('sunny');
      expect(new Set([a, b]).has('rainy') && new Set([a, b]).has('snowy')).toBe(false);
    }
  });

  it('needs four flaps at least; the four-flap worlds are as defined; the route always decides', () => {
    const small = upTo(3);
    const fours = subsets(4, TURN_CLUES);
    const fiveCounts: Record<number, number> = {};
    let four = 0;
    for (const w of TURN_WORLDS) {
      expect(small.some((s) => decides(w, s))).toBe(false);
      const anyFour = fours.some((s) => decides(w, s));
      expect(anyFour).toBe(hasTurnFourFlaps(w));
      if (anyFour) {
        four++;
        expect(decides(w, turnOrder(w).slice(0, 4))).toBe(true);
      }
      expect(decides(w, turnOrder(w).slice(0, 5))).toBe(true);
      const n = decidingTurnFives(w).length;
      fiveCounts[n] = (fiveCounts[n] ?? 0) + 1;
    }
    expect(four).toBe(144);
    expect(TURN_WORLDS.filter((w) => hasTurnFourFlaps(w) && turned(w))).toHaveLength(72);
    expect(fiveCounts).toEqual({ 1: 128, 2: 272, 3: 64, 4: 104, 5: 64, 8: 16 });
  });

  it('possibleTurn agrees with an independent oracle', () => {
    for (const c of SAMPLE.slice(0, 20)) {
      for (const open of OPEN5) expect(new Set(possibleTurn(c, open))).toEqual(left(c, open));
    }
  });
});

describe('The wind turns overnight: authored case and fixture', () => {
  const c = TURN_AUTHORED;
  const pairs = (open: TurnClue[]) => [...possibleTurn(c, open)].sort();

  it('is cloudy then rainy, with the wind turned', () => {
    expect(forecastTurn(c)).toEqual(['cloudy', 'rainy']);
    expect(turned(c)).toBe(true);
    expect(hasTurnFourFlaps(c)).toBe(false);
  });

  it('matches the authored table row for row', () => {
    expect(pairs(['wind'])).toHaveLength(10);
    expect(pairs(['turn'])).toHaveLength(10);
    expect(pairs(['temp'])).toHaveLength(6);
    expect(pairs(['wind', 'nearWest'])).toEqual(['cloudy/cloudy', 'cloudy/rainy', 'cloudy/snowy']);
    // The level 6 route is left undecided, and a fifth flap cannot finish it.
    const habit: TurnClue[] = ['wind', 'nearWest', 'farWest', 'temp'];
    expect(pairs(habit)).toEqual(['cloudy/cloudy', 'cloudy/rainy']);
    for (const k of TURN_CLUES.filter((k) => !habit.includes(k)))
      expect(decides(c, [...habit, k])).toBe(false);
    expect(pairs([...habit, 'turn'])).toEqual(['cloudy/cloudy', 'cloudy/rainy']);
    expect(pairs(['wind', 'turn', 'nearWest', 'farEast'])).toEqual(['cloudy/rainy', 'cloudy/snowy']);
    expect(pairs(['wind', 'turn', 'nearWest', 'temp'])).toEqual(['cloudy/cloudy', 'cloudy/rainy']);
    const owl = possibleTurn(c, ['wind', 'turn', 'farEast', 'temp']);
    expect([...day1Of(owl)].sort()).toEqual(['cloudy', 'rainy', 'sunny']);
    expect([...day2Of(owl)]).toEqual(['rainy']);
    expect(decidingTurnFives(c)).toEqual([['wind', 'turn', 'nearWest', 'farEast', 'temp']]);
    for (const s of subsets(5, TURN_CLUES)) {
      if (s.includes('farWest') || s.includes('nearEast')) expect(decides(c, s)).toBe(false);
    }
  });

  it('matches the four-flap fixture', () => {
    const f: TurnWorld = {
      wind: 'east',
      turn: 'west',
      farWest: 'sun',
      nearWest: 'rain',
      nearEast: 'sun',
      farEast: 'rain',
      temp: 'freezing',
    };
    expect(forecastTurn(f)).toEqual(['sunny', 'cloudy']);
    const fours = subsets(4, TURN_CLUES).filter((s) => decides(f, s));
    expect(fours.map((s) => [...s].sort())).toEqual([['farWest', 'nearEast', 'turn', 'wind']]);
    const fives = decidingTurnFives(f)
      .map((s) => s.filter((k) => !fours[0].includes(k))[0])
      .sort();
    expect(fives).toEqual(['farEast', 'nearWest', 'temp']);
  });
});

describe('The wind turns overnight: the Check', () => {
  it('is total, with the first applicable reason, over sampled worlds and every open set of up to five', () => {
    const reasons = new Set<string>();
    const settled = new Set<string>();
    for (const c of FEW) {
      for (const open of OPEN5) {
        const l = possibleTurn(c, open);
        const [first, second] = [day1Of(l), day2Of(l)];
        for (const pair of PAIRS) {
          const v = checkTurn(c, open, pair);
          if (!l.has(key(pair) as never)) {
            expect(v.kind).toBe('ruled-out');
            if (v.kind !== 'ruled-out') continue;
            const r = v.reason;
            expect(ruledOutTurn(c, open, pair)).toEqual(r);
            reasons.add(r.kind === 'clue' ? `clue${r.day}` : r.kind);
            if (r.kind === 'shared') {
              // Jointly ruled out only by the one thermometer.
              expect(first.has(pair[0]) && second.has(pair[1])).toBe(true);
              expect(new Set(pair)).toEqual(new Set(['rainy', 'snowy']));
            } else if (r.kind === 'lake') {
              expect(pair[1]).toBe('sunny');
            } else {
              expect(open).toContain(r.by);
              const day = r.day;
              expect([first, second][day].has(pair[day])).toBe(false);
              const before = turnOrder(c).filter((k) => open.includes(k));
              const upTo = before.slice(0, before.indexOf(r.by) + 1);
              expect([day1Of, day2Of][day](possibleTurn(c, upTo)).has(pair[day])).toBe(false);
              expect([day1Of, day2Of][day](possibleTurn(c, upTo.slice(0, -1))).has(pair[day])).toBe(true);
            }
          } else if (l.size === 1) {
            expect(v.kind).toBe('right');
          } else {
            expect(v.kind).toBe('not-yet');
            if (v.kind !== 'not-yet') continue;
            const s = first.size === 1 ? 0 : second.size === 1 ? 1 : null;
            expect(v.settled).toBe(s);
            expect(first.size === 1 && second.size === 1).toBe(false);
            settled.add(String(s));
          }
        }
      }
    }
    expect(reasons).toEqual(new Set(['clue0', 'clue1', 'lake', 'shared']));
    expect(settled).toEqual(new Set(['0', '1', 'null']));
  });

  it('rules out a pair jointly only when it is rainy and snowy, in every world', () => {
    for (const c of TURN_WORLDS) {
      for (const open of [
        ['wind', 'turn', 'nearWest', 'farEast'],
        ['wind', 'turn', 'nearEast', 'farWest'],
      ] as TurnClue[][]) {
        for (const pair of PAIRS) {
          const r = ruledOutTurn(c, open, pair);
          if (r?.kind === 'shared') expect(new Set(pair)).toEqual(new Set(['rainy', 'snowy']));
        }
      }
    }
  });

  it('names the authored dead end and the right answer', () => {
    const c = TURN_AUTHORED;
    expect(checkTurn(c, ['wind', 'nearWest', 'farWest', 'temp'], ['cloudy', 'cloudy'])).toEqual({
      kind: 'not-yet',
      settled: 0,
    });
    expect(checkTurn(c, ['wind', 'turn', 'nearWest', 'farEast'], ['cloudy', 'sunny'])).toEqual({
      kind: 'ruled-out',
      reason: { kind: 'lake' },
    });
    expect(checkTurn(c, ['wind', 'turn', 'nearWest', 'farEast', 'temp'], ['cloudy', 'rainy'])).toEqual({
      kind: 'right',
    });
  });
});

describe('The wind turns overnight: hints', () => {
  it('decides within five hints, never opens a sixth flap, and restarts close only off-route postcards', () => {
    const OPEN4 = upTo(4);
    for (const c of SAMPLE) {
      const route = turnOrder(c).slice(0, 5);
      for (const start of OPEN4) {
        let open = [...start];
        let steps = 0;
        for (let h = turnClue(c, open); h; h = turnClue(c, open)) {
          for (const k of h.close) {
            expect(route).not.toContain(k);
            expect(['wind', 'turn', 'temp']).not.toContain(k);
          }
          open = open.filter((k) => !h.close.includes(k));
          expect(open).not.toContain(h.next);
          open.push(h.next);
          expect(open.length).toBeLessThanOrEqual(5);
          steps++;
          expect(steps).toBeLessThanOrEqual(5);
        }
        expect(decides(c, open)).toBe(true);
      }
    }
  });
});

describe('The wind turns overnight: rounds', () => {
  it('opens on the authored case, replays a seed, keeps a four-flap world in three and a turned wind in two', () => {
    expect(makeTurnCase(new Rng(1), true, freshHistory()).c).toEqual(TURN_AUTHORED);
    const play = (seed: number) => {
      const rng = new Rng(seed);
      let h: History = freshHistory();
      const out: TurnWorld[] = [];
      for (let i = 0; i < 12; i++) {
        const made = makeTurnCase(rng, i === 0, h);
        out.push(made.c);
        h = made.next;
      }
      return out;
    };
    for (let seed = 1; seed <= 300; seed++) {
      const rounds = play(seed);
      expect(play(seed)).toEqual(rounds);
      for (let i = 2; i < rounds.length; i++) {
        expect(rounds.slice(i - 2, i + 1).some(hasTurnFourFlaps)).toBe(true);
      }
      for (let i = 1; i < rounds.length; i++) expect(rounds.slice(i - 1, i + 1).some(turned)).toBe(true);
    }
  });
});
