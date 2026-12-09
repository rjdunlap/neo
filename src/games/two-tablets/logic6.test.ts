import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { nextLevel, nextLevelOffer, stepLevel } from '../../progress/difficulty';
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
  readsInTwoSteps,
  seededTwoStepSkeletons,
  skeletonTwoStepCases,
  type CaseDef,
  type Skeleton,
} from './logic';

/** Level 6, *Another fresh tablet* (docs/definitions/two-tablets-seeded-two-step.md): seeded two-step cases. */

const name = (sk: Skeleton) => `${sk.crib.join(' ')} | ${sk.answers.join(' ')}`;
const TABLE: [number, string][] = [
  [54, 'ladder table | baby rider river'],
  [54, 'ladder baby | table rider river'],
  [78, 'table baby | ladder rider river'],
  [54, 'table river | ladder baby rider'],
  [54, 'baby river | ladder table rider'],
  [1176, 'sunset sunfish | cupcake starlight pancake'],
  [1176, 'sunset sunlight | cupcake starfish pancake'],
  [351, 'cupcake pancake | sunset starfish starlight'],
  [306, 'cupcake pancake | sunset starfish sunlight'],
  [306, 'cupcake pancake | sunset sunfish starlight'],
  [1176, 'starfish starlight | sunset cupcake pancake'],
  [180, 'snowman snowball | snowflake footprint handbag'],
  [405, 'snowman snowflake | snowball footprint handbag'],
  [912, 'snowman snowflake | football footprint handbag'],
  [912, 'snowman snowflake | football handprint handbag'],
  [250, 'snowman handbag | snowflake football footprint'],
  [180, 'snowball snowflake | snowman footprint handbag'],
  [250, 'snowflake handbag | snowman snowball footprint'],
  [250, 'snowflake handbag | snowman football footprint'],
  [1176, 'football footprint | snowman snowflake handbag'],
  [396, 'footprint handbag | snowman snowball snowflake'],
  [420, 'footprint handbag | snowman snowflake football'],
  [732, 'handprint handbag | snowman snowflake football'],
];
const BANK: CaseDef[] = seededTwoStepSkeletons().flatMap(skeletonTwoStepCases);
const cribSigns = (def: CaseDef) => new Set(def.crib.flatMap((e) => e.signs));
const unknown = (def: CaseDef) => 8 - cribSigns(def).size;
/** Wrong cards that fit the first tablet alone. */
const traps = (def: CaseDef) =>
  def.groups.reduce((n, g) => n + readings(def, g).filter((c) => c !== g.answer).length, 0);
const firstCount = (def: CaseDef) => def.groups.filter((g) => readings(def, g).length === 1).length;

/** Follow Show me presses the way the scene does, with `lag` as the lagging group; a glowed answer is read at once. */
function walk(def: CaseDef, lag = -1): number {
  const right = new Set<number>();
  const steps = def.groups.map(() => 0);
  const dimmed = def.groups.map(() => new Set<number>());
  let pointed = -1;
  let presses = 0;
  for (; presses < 40 && right.size < def.groups.length; presses++) {
    const g = hintTarget(def, right, lag, pointed);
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

describe('level 6, another fresh tablet: the bank', () => {
  it('deals from the 23 skeletons of the table, in order, with their case counts (10,848 in all)', () => {
    expect(seededTwoStepSkeletons().map(name)).toEqual(TABLE.map(([, n]) => n));
    seededTwoStepSkeletons().forEach((sk, i) =>
      expect(skeletonTwoStepCases(sk), name(sk)).toHaveLength(TABLE[i][0]),
    );
    expect(BANK).toHaveLength(10848);
    const by = (first: string) => BANK.filter((d) => d.sounds[0] === first).length;
    expect([by('lad'), by('sun'), by('snow')]).toEqual([294, 4491, 6063]);
  });

  it('the listed skeletons are exactly those the search finds with a case, and level 4 is never one', () => {
    const found = allSkeletons().filter((sk) => skeletonTwoStepCases(sk).length > 0);
    expect(found.map(name)).toEqual(seededTwoStepSkeletons().map(name));
    expect(found.map(name)).not.toContain('snowman handbag | snowball snowflake footprint');
  });

  it('pins unknown-sign, trap and structure counts', () => {
    expect([4, 5].map((n) => BANK.filter((d) => unknown(d) === n).length)).toEqual([1860, 8988]);
    expect([2, 3, 4].map((n) => BANK.filter((d) => traps(d) === n).length)).toEqual([8613, 1968, 267]);
    expect([1, 2].map((n) => BANK.filter((d) => firstCount(d) === n).length)).toEqual([9198, 1650]);
  }, 60000);

  it('every case meets the rules: three cards a group, all signs used, a new sign each, aligned, not level 3 or 4', () => {
    const authored = [3, 4].map(
      (l) =>
        CASES[l].crib.map((e) => e.word).join() + [...CASES[l].groups.map((g) => g.answer)].sort().join(),
    );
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
      expect(authored).not.toContain(
        def.crib.map((e) => e.word).join() + [...def.groups.map((g) => g.answer)].sort().join(),
      );
    }
  });

  it('every case reads in two steps with at least two traps, checked with readings (one case in five)', () => {
    BANK.forEach((def, i) => {
      if (i % 5 === 0) expect(readsInTwoSteps(def)).toBe(true);
    });
  }, 60000);

  it('the authored levels 3 and 4 do not read in two steps with two traps', () => {
    expect(readsInTwoSteps(CASES[3])).toBe(false);
    expect(readsInTwoSteps(CASES[4])).toBe(false);
  });
});

describe('level 6, another fresh tablet: hints and the deal', () => {
  it('the loop case (table, baby | ladder, rider, river) finishes in every group order and lag', () => {
    const def = BANK.find(
      (d) =>
        d.crib.map((e) => e.word).join() === 'table,baby' &&
        d.groups.map((g) => g.candidates.join()).join('|') ===
          'ladder,table,baby|rider,table,baby|river,ladder,rider',
    ) as CaseDef;
    expect(def).toBeDefined();
    // The two groups that read at the start share sign 1 and hold no first-tablet sign: neither points at the other.
    expect(readingHint(def, 0, 1, new Set())).not.toEqual({ kind: 'other', group: 0, first: 1 });
    for (const order of [
      [0, 1, 2],
      [1, 0, 2],
      [2, 1, 0],
    ]) {
      const d = { ...def, groups: order.map((i) => def.groups[i]) };
      for (let lag = -1; lag < 3; lag++) walk(d, lag);
    }
  });

  it('Show me finishes every case in 7 to 11 presses, never touching an answer with dim or used', () => {
    BANK.forEach((def) => {
      const n = walk(def);
      expect(n).toBeGreaterThanOrEqual(7);
      expect(n).toBeLessThanOrEqual(11);
    });
  }, 120000);

  it('every seventh case also finishes with each group lagging', () => {
    BANK.forEach((def, i) => {
      if (i % 7 === 0) for (let lag = 0; lag < 3; lag++) walk(def, lag);
    });
  }, 120000);

  it('seeds 0–999 deal bank cases over every skeleton, snow about one round in two, and each finishes', () => {
    const key = (d: CaseDef, groups: CaseDef['groups']) =>
      JSON.stringify(d.crib.map((e) => e.word)) + JSON.stringify(groups.map((g) => [...g.candidates].sort()));
    const bankKeys = new Set(BANK.map((d) => key(d, d.groups)));
    const seen = new Set<string>();
    let snow = 0;
    for (let seed = 0; seed < 1000; seed++) {
      const r = makeRound(6, new Rng(seed));
      expect(r.level).toBe(6);
      const sorted = (xs: readonly string[]) => [...xs].sort().join();
      const sk = seededTwoStepSkeletons().find(
        (s) =>
          s.crib.join() === r.def.crib.map((e) => e.word).join() &&
          sorted(s.answers) === sorted(r.def.groups.map((g) => g.answer)),
      );
      expect(sk).toBeDefined();
      seen.add(name(sk as Skeleton));
      if (r.def.sounds[0] === 'snow') snow++;
      const ordered = (sk as Skeleton).answers.map((a) => r.def.groups.find((g) => g.answer === a)!);
      expect(bankKeys.has(key(r.def, ordered))).toBe(true);
      if (seed % 20 === 0) walk(r.def);
    }
    expect(seen.size).toBe(23);
    expect(snow).toBeGreaterThanOrEqual(440);
    expect(snow).toBeLessThanOrEqual(600);
  }, 60000);

  it('the ladder: grown-up 1–6 with 6 between 3 and 4, its own text, and caseFor(6) stays level 4', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 6, order: [1, 2, 3, 6, 4, 5] } });
    const r = LEVELS.grownup!;
    expect(stepLevel(3, 1, r)).toBe(6);
    expect(stepLevel(6, 1, r)).toBe(4);
    expect(stepLevel(4, 1, r)).toBe(5);
    expect(stepLevel(4, -1, r)).toBe(6);
    const smooth = (level: number) => ({ level, misses: 0, hints: 0, seconds: 60, at: 0 });
    expect(nextLevel(3, [smooth(3), smooth(3)], r)).toBe(6);
    expect(nextLevel(6, [smooth(6), smooth(6)], r)).toBe(4);
    expect(nextLevelOffer(6, r)).toBe(4);
    expect(nextLevelOffer(5, r)).toBeNull();
    expect(describeLevel(6)).toMatch(/another fresh tablet/i);
    expect(new Set([1, 2, 3, 4, 5, 6].map(describeLevel)).size).toBe(6);
    expect(caseFor(6)).toBe(CASES[4]);
    expect(makeRound(9, new Rng(1)).level).toBe(6);
  });
});
