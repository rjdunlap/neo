import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CASES,
  LEVELS,
  WORDS,
  allSkeletons,
  caseFor,
  describeLevel,
  hintTarget,
  makeRound,
  readingHint,
  readings,
  readsAsChain,
  seededSkeletons,
  skeletonCases,
  type CaseDef,
  type Skeleton,
} from './logic';

/** Level 5, *A fresh tablet* (docs/definitions/two-tablets-seeded.md): seeded three-step chain cases. */

const name = (sk: Skeleton) => `${sk.crib.join(' ')} | ${sk.answers.join(' ')}`;
const TABLE: [number, string][] = [
  [240, 'sunset sunfish | cupcake starlight pancake'],
  [240, 'sunset sunlight | cupcake starfish pancake'],
  [230, 'cupcake pancake | sunset starfish starlight'],
  [250, 'cupcake pancake | sunset starfish sunlight'],
  [250, 'cupcake pancake | sunset sunfish starlight'],
  [240, 'starfish starlight | sunset cupcake pancake'],
  [810, 'snowman snowflake | snowball footprint handbag'],
  [390, 'snowman snowflake | football footprint handbag'],
  [390, 'snowman snowflake | football handprint handbag'],
  [250, 'snowman handbag | snowflake football footprint'],
  [375, 'snowman handbag | snowflake football handprint'],
  [250, 'snowflake handbag | snowman snowball footprint'],
  [250, 'snowflake handbag | snowman football footprint'],
  [375, 'snowflake handbag | snowman football handprint'],
  [240, 'football footprint | snowman snowflake handbag'],
  [720, 'footprint handbag | snowman snowball snowflake'],
  [600, 'footprint handbag | snowman snowflake football'],
  [570, 'handprint handbag | snowman snowflake football'],
];
const BANK: CaseDef[] = seededSkeletons().flatMap(skeletonCases);
const cribSigns = (def: CaseDef) => new Set(def.crib.flatMap((e) => e.signs));
const unknown = (def: CaseDef) => 8 - cribSigns(def).size;
/** Wrong cards that fit the first tablet alone. */
const traps = (def: CaseDef) =>
  def.groups.reduce((n, g) => n + readings(def, g).filter((c) => c !== g.answer).length, 0);

/** Follow Show me presses the way the scene does, no group lagging; a glowed answer is read at once. */
function walk(def: CaseDef): number {
  const right = new Set<number>();
  const steps = def.groups.map(() => 0);
  const dimmed = def.groups.map(() => new Set<number>());
  let pointed = -1;
  let presses = 0;
  for (; presses < 40 && right.size < def.groups.length; presses++) {
    const g = hintTarget(def, right, -1, pointed);
    const h = readingHint(def, g, steps[g]++, right, dimmed[g]);
    const grp = def.groups[g];
    if (h.kind === 'dim' || h.kind === 'used') {
      expect(grp.candidates[h.candidate]).not.toBe(grp.answer);
      dimmed[g].add(h.candidate);
    } else if (h.kind === 'other') {
      expect(h.first).not.toBe(h.group);
      expect(right.has(h.first)).toBe(false);
      pointed = h.first;
    } else {
      expect(grp.candidates[h.candidate]).toBe(grp.answer);
      right.add(g);
    }
  }
  expect(right.size).toBe(def.groups.length);
  return presses;
}

describe('level 5, a fresh tablet: the bank', () => {
  it('has 69 skeletons that use every sign and give each answer a new sign (9, 30, 30)', () => {
    const all = allSkeletons();
    expect(all).toHaveLength(69);
    const by = (id: string) => all.filter((s) => s.family.id === id).length;
    expect([by('quay'), by('picnic'), by('snow')]).toEqual([9, 30, 30]);
  });

  it('deals from the 18 skeletons of the table, in order, with their case counts (6,670 in all)', () => {
    expect(seededSkeletons().map(name)).toEqual(TABLE.map(([, n]) => n));
    seededSkeletons().forEach((sk, i) => expect(skeletonCases(sk), name(sk)).toHaveLength(TABLE[i][0]));
    expect(BANK).toHaveLength(6670);
    expect(BANK.filter((d) => d.sounds[0] === 'sun')).toHaveLength(1450);
    expect(BANK.filter((d) => d.sounds[0] === 'snow')).toHaveLength(5220);
  });

  it('the listed skeletons are exactly those the search finds with a case, and level 4 is never one', () => {
    const found = allSkeletons().filter((sk) => skeletonCases(sk).length > 0);
    expect(found.map(name)).toEqual(seededSkeletons().map(name));
    expect(found.map(name)).not.toContain('snowman handbag | snowball snowflake footprint');
  });

  it('pins unknown-sign and trap counts', () => {
    expect(BANK.filter((d) => unknown(d) === 4)).toHaveLength(2820);
    expect(BANK.filter((d) => unknown(d) === 5)).toHaveLength(3850);
    const t = [2, 3, 4].map((n) => BANK.filter((d) => traps(d) === n).length);
    expect(t).toEqual([4696, 1704, 270]);
  });

  it('every case meets the rules: three cards a group, all signs used, a new sign each, aligned, not level 4', () => {
    for (const def of BANK) {
      expect(def.crib).toHaveLength(2);
      expect(def.groups).toHaveLength(3);
      const crib = cribSigns(def);
      for (const e of def.crib) expect(e.signs).toEqual([...WORDS[e.word]]);
      for (const g of def.groups) {
        expect(new Set(g.candidates).size).toBe(3);
        expect(g.candidates).toContain(g.answer);
        expect(g.signs).toEqual([...WORDS[g.answer]]);
        expect(g.signs.some((s) => !crib.has(s))).toBe(true);
      }
      expect(new Set([...crib, ...def.groups.flatMap((g) => g.signs)]).size).toBe(8);
      expect(def.crib.map((e) => e.word).join() + def.groups.map((g) => g.answer).join()).not.toBe(
        'snowman,handbagsnowflake,snowball,footprint',
      );
    }
  });

  it('every case reads only as a chain of three, checked with readings (one case in five; the fast path is the same rule)', () => {
    BANK.forEach((def, i) => {
      if (i % 5 === 0) expect(readsAsChain(def)).toBe(true);
    });
  }, 60000);
});

describe('level 5, a fresh tablet: hints and the deal', () => {
  it('Show me finishes every tenth case in 7 to 11 presses, never touching an answer with dim or used', () => {
    BANK.forEach((def, i) => {
      if (i % 10) return;
      const n = walk(def);
      expect(n).toBeGreaterThanOrEqual(7);
      expect(n).toBeLessThanOrEqual(11);
    });
  }, 60000);

  it('seeds 0–999 deal bank cases over every skeleton, snow about two rounds in three, and each finishes', () => {
    const bankKeys = new Set(
      BANK.map(
        (d) =>
          JSON.stringify(d.crib.map((e) => e.word)) +
          JSON.stringify(d.groups.map((g) => [...g.candidates].sort())),
      ),
    );
    const seen = new Set<string>();
    let snow = 0;
    for (let seed = 0; seed < 1000; seed++) {
      const r = makeRound(5, new Rng(seed));
      expect(r.level).toBe(5);
      const canon = [...r.def.groups].sort((a, b) => a.answer.localeCompare(b.answer));
      const sk = seededSkeletons().find(
        (s) =>
          s.crib.join() === r.def.crib.map((e) => e.word).join() &&
          [...s.answers].sort().join() === canon.map((g) => g.answer).join(),
      );
      expect(sk).toBeDefined();
      seen.add(name(sk as Skeleton));
      if (r.def.sounds[0] === 'snow') snow++;
      const ordered = (sk as Skeleton).answers.map((a) => r.def.groups.find((g) => g.answer === a)!);
      expect(
        bankKeys.has(
          JSON.stringify(r.def.crib.map((e) => e.word)) +
            JSON.stringify(ordered.map((g) => [...g.candidates].sort())),
        ),
      ).toBe(true);
      if (seed % 20 === 0) walk(r.def);
    }
    expect(seen.size).toBe(18);
    expect(snow).toBeGreaterThanOrEqual(560);
    expect(snow).toBeLessThanOrEqual(760);
  }, 60000);

  it('level 5 has its own text, and caseFor(5) stays level 4 (the ladder is in logic6.test.ts)', () => {
    expect(LEVELS.grownup?.max).toBe(6);
    expect(describeLevel(5)).not.toBe(describeLevel(4));
    expect(describeLevel(5)).toMatch(/fresh tablet/i);
    expect(caseFor(5)).toBe(CASES[4]);
    expect(makeRound(4, new Rng(3)).level).toBe(4);
  });
});
