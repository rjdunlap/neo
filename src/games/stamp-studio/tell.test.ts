import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  STAMP_COLORS,
  STAMP_KINDS,
  STAMP_SIZES,
  PLANS,
  roundPlan,
  type Stamp,
  type StampKind,
} from './logic';
import { biggest, noun, plural, tellBack, tellGroups, TELL_KINDS, TELL_NUMBERS } from './tell';
import { VOICE } from './voice';

const say = (stamps: Pick<Stamp, 'kind' | 'color' | 'size'>[]) => {
  const t = tellBack(stamps)!;
  return VOICE[t.line][0].replace(/\{(\w+)\}/g, (_, k: 'things' | 'one') => t.vars[k] ?? '');
};
const kinds = STAMP_KINDS as readonly StampKind[];

function randomPicture(rng: Rng): Pick<Stamp, 'kind' | 'color' | 'size'>[] {
  const pool = Array.from({ length: rng.int(1, 6) }, () => rng.pick(kinds));
  const sizes = Object.values(STAMP_SIZES);
  return Array.from({ length: rng.int(1, 24) }, () => ({
    kind: rng.pick(pool),
    color: rng.chance(0.15) ? 'teal' : rng.pick(STAMP_COLORS),
    size: rng.pick(sizes),
  }));
}

/** Reads the spoken list back into kind counts and colors, so the test checks the words, not the helper. */
function parse(things: string) {
  const parts = things.split(/, | and /);
  const more = parts.at(-1) === 'more';
  if (more) parts.pop();
  return {
    more,
    groups: parts.map((p) => {
      const words = p.split(' ');
      const n = words[0] === 'a' || words[0] === 'an' ? 1 : TELL_NUMBERS.indexOf(words[0] as 'two') + 1;
      expect(n, p).toBeGreaterThan(0);
      const rest = words.slice(1).join(' ');
      const color = STAMP_COLORS.find((c) => rest.startsWith(c + ' ')) ?? null;
      const name = color ? rest.slice(color.length + 1) : rest;
      const kind = kinds.find((k) => (n === 1 ? noun(k) : plural(k)) === name);
      expect(kind, p).toBeDefined();
      return { n, color, kind: kind! };
    }),
  };
}

describe('Stamp Studio: the pet tells it back', () => {
  it('is on at levels 5, 6, 12 and 13 only, and those rounds keep it', () => {
    const on = PLANS.flatMap((p, i) => ('tell' in p && p.tell ? [i + 1] : []));
    expect(on).toEqual([5, 6, 12, 13]);
    for (const level of on) expect(roundPlan(level, new Rng(level)).plan.tell).toBe(true);
  });

  it('every plural is a word, and the irregular ones are right', () => {
    for (const k of kinds) expect(plural(k)).toMatch(/^[A-Za-z]+$/);
    expect(['fish', 'starfish', 'butterfly', 'bus', 'ufo'].map((k) => plural(k as StampKind))).toEqual([
      'fish',
      'starfish',
      'butterflies',
      'buses',
      'UFOs',
    ]);
  });

  it('for random pictures every spoken fact is true of the stamps', () => {
    const rng = new Rng(9);
    for (let round = 0; round < 2000; round++) {
      const stamps = randomPicture(rng);
      const t = tellBack(stamps)!;
      const { groups, more } = parse(t.vars.things);
      const distinct = new Set(stamps.map((s) => s.kind));
      expect(groups.length).toBe(Math.min(distinct.size, TELL_KINDS));
      expect(more).toBe(distinct.size > TELL_KINDS);
      for (const g of groups) {
        const of = stamps.filter((s) => s.kind === g.kind);
        expect(g.n).toBe(of.length);
        if (g.color) expect(of.every((s) => s.color === g.color)).toBe(true);
      }
      // The kinds named are the most numerous ones: none left out has more stamps than one named.
      const least = Math.min(...groups.map((g) => g.n));
      for (const k of distinct)
        if (!groups.some((g) => g.kind === k))
          expect(stamps.filter((s) => s.kind === k).length).toBeLessThanOrEqual(least);
      const top = Math.max(...stamps.map((s) => s.size));
      const atTop = stamps.filter((s) => s.size === top);
      if (t.line === 'stamp.tellbig') {
        expect(atTop).toHaveLength(1);
        const {
          groups: [big],
        } = parse(t.vars.one!);
        expect(big.n).toBe(1);
        expect(big.kind).toBe(atTop[0].kind);
        if (big.color) expect(atTop[0].color).toBe(big.color);
      } else expect(stamps.length < 2 || atTop.length > 1).toBe(true);
    }
  });

  it('a picture of one stamp says one sentence', () => {
    for (const kind of kinds) {
      const text = say([{ kind, color: 'pink', size: 1.5 }]);
      expect(text).toBe(`I see a pink ${noun(kind)}!`);
      expect(text.match(/[!.?]/g)).toHaveLength(1);
    }
  });

  it('reads like the dive example, with articles and plurals right', () => {
    expect(
      say([
        { kind: 'cow', color: 'pink', size: 1.5 },
        { kind: 'star', color: 'blue', size: 1 },
        { kind: 'star', color: 'yellow', size: 0.7 },
      ]),
    ).toBe('I see two stars and a pink cow! The biggest is a pink cow!');
    expect(say([{ kind: 'apple', color: 'orange', size: 1 }])).toBe('I see an orange apple!');
    expect(say([{ kind: 'apple', color: 'teal', size: 1 }])).toBe('I see an apple!');
    expect(say([{ kind: 'ufo', color: 'teal', size: 1 }])).toBe('I see a UFO!');
    expect(
      say([
        { kind: 'fish', color: 'red', size: 1 },
        { kind: 'fish', color: 'red', size: 1 },
        { kind: 'butterfly', color: 'red', size: 1 },
        { kind: 'butterfly', color: 'green', size: 1 },
        { kind: 'cat', color: 'green', size: 1 },
        { kind: 'bus', color: 'green', size: 1 },
      ]),
    ).toBe('I see two red fish, two butterflies, a green cat and more!');
  });

  it('a tie for biggest names no biggest', () => {
    expect(biggest([{ size: 1.5 }, { size: 1.5 }, { size: 1 }])).toBeNull();
    expect(biggest([{ size: 1 }])).toBeNull();
    expect(tellGroups([])).toEqual([]);
    expect(tellBack([])).toBeNull();
  });
});
