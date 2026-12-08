import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import {
  AUTHORED_COLOUR,
  COLOURS,
  COLOUR_ROPES,
  FAIR_PAIRS,
  MIDDLES,
  answers,
  colourDive,
  colourHint,
  colourRound,
  fishOf,
  need,
  showsAt,
  tally,
  type Middle,
} from './colour';
import { glowRound } from './glow';
import { LEVELS, deepest, plantResult, questionsFor, roundFor, sixteenQuestions } from './logic';

const ROPES =
  '55420 55320 55310 54420 54320 54310 54220 54210 54200 53320 53310 53220 53210 53200 53110 53100';
const ORANGE = '55420 54420 54320 54310 54220 54210 54200';
const GREEN = '55310 54310 54210 53310 53210 53110 53100';
const str = (r: number[]) => r.join('');

describe('Down We Go level 7, Colours fade too', () => {
  it('has exactly the 16 pretend ropes, each from 5 to 0 dropping 0, 1 or 2 a knot', () => {
    expect(COLOUR_ROPES.map(str).join(' ')).toBe(ROPES);
    for (const r of COLOUR_ROPES) {
      expect(r).toHaveLength(5);
      expect(r[0]).toBe(5);
      expect(r[4]).toBe(0);
      for (let k = 1; k < 5; k++) expect([0, 1, 2]).toContain(r[k - 1] - r[k]);
    }
  });

  it('turns a colour into a need, and a colour that shows means every bluer colour shows too', () => {
    expect(COLOURS.map(need)).toEqual([5, 4, 3, 2, 1]);
    for (const r of COLOUR_ROPES)
      for (let k = 0; k < r.length; k++)
        COLOURS.forEach((c, i) => {
          if (showsAt(r, k, c))
            for (const later of COLOURS.slice(i + 1)) expect(showsAt(r, k, later)).toBe(true);
        });
  });

  it('has 30 fair pairs: yellow on every rope, orange and green on seven each', () => {
    expect(FAIR_PAIRS).toHaveLength(30);
    const on = (m: Middle) =>
      FAIR_PAIRS.filter((p) => p.middle === m)
        .map((p) => str(p.rope))
        .join(' ');
    expect(on('yellow')).toBe(ROPES);
    expect(on('orange')).toBe(ORANGE);
    expect(on('green')).toBe(GREEN);
    for (const p of FAIR_PAIRS) {
      const [r, m, b] = answers(p.rope, p.middle);
      expect(r).toBeLessThan(m);
      expect(m).toBeLessThan(b);
      // The bottom knot is shut, so blue's answer is never simply the bottom.
      expect(b).toBeLessThan(4);
    }
  });

  it('opens with the authored round: rope 5 3 2 1 0, yellow, answers 0, 1 and 3', () => {
    expect(AUTHORED_COLOUR.rope).toEqual([5, 3, 2, 1, 0]);
    expect(AUTHORED_COLOUR.middle).toBe('yellow');
    expect(answers(AUTHORED_COLOUR.rope, 'yellow')).toEqual([0, 1, 3]);
    expect(colourRound(new Rng(3), null, true)).toEqual(AUTHORED_COLOUR);
  });

  it('deals fair rounds, red first and blue last, seeded, never repeating the middle colour', () => {
    expect(colourRound(new Rng(42), null)).toEqual(colourRound(new Rng(42), null));
    const rng = new Rng(7);
    let prev: Middle | null = null;
    for (let i = 0; i < 300; i++) {
      const p = colourRound(rng, prev);
      expect(MIDDLES).toContain(p.middle);
      expect(p.middle).not.toBe(prev);
      expect(FAIR_PAIRS.some((f) => f.middle === p.middle && str(f.rope) === str(p.rope))).toBe(true);
      const fish = fishOf(p);
      expect(fish.map((f) => f.fish)).toEqual(['red', p.middle, 'blue']);
      expect(new Set(fish.map((f) => f.light)).size).toBe(1);
      prev = p.middle;
    }
  });

  it('counts only a measured grey ledge, and two misses on a fish give one hint', () => {
    const red = colourDive([5, 3, 2, 1, 0], 'red');
    expect(plantResult(red, 0, true)).toBe('deepest');
    expect(plantResult(red, 1, false)).toBe('unmeasured-dark');
    expect(plantResult(red, 1, true)).toBe('dark');
    const blue = colourDive([5, 3, 2, 1, 0], 'blue');
    expect(plantResult(blue, 1, true)).toBe('shallower');
    expect(tally(['shallower', 'unmeasured-dark', 'unmeasured-grows'])).toEqual({ misses: 0, hints: 0 });
    expect(tally(['dark'])).toEqual({ misses: 1, hints: 0 });
    expect(tally(['dark', 'unmeasured-dark', 'dark'])).toEqual({ misses: 2, hints: 1 });
    expect(tally(['dark', 'dark', 'dark', 'dark'])).toEqual({ misses: 4, hints: 1 });
  });

  it('sends a hint to the fish’s deepest knot, with its colour gone just below', () => {
    for (const p of FAIR_PAIRS)
      for (const d of fishOf(p)) {
        const h = colourHint(d);
        expect(h.knot).toBe(deepest(d));
        expect(showsAt(d.light, h.knot, d.fish)).toBe(true);
        if (h.below !== null) expect(showsAt(d.light, h.below, d.fish)).toBe(false);
      }
  });

  it('leaves levels 1–6 as they were and puts level 7 after level 3 for school', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([2, 5, 3, 7, 4, 6]);
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).toEqual([1, 2, 5]);
    const out: unknown[] = [];
    for (let s = 1; s <= 40; s++)
      out.push(
        roundFor(1, new Rng(s)),
        roundFor(2, new Rng(s)),
        roundFor(3, new Rng(s)),
        questionsFor(new Rng(s)),
        sixteenQuestions(new Rng(s)),
        glowRound('school', new Rng(s)),
        glowRound('prek', new Rng(s)),
      );
    // FNV-1a of the 40-seed output, taken before level 7 was added.
    let h = 0x811c9dc5;
    const s = JSON.stringify(out);
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    expect(h).toBe(1817764497);
  });
});
