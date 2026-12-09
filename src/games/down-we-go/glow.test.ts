import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import {
  AUTHORED_GLOW,
  allFound,
  countsAsMiss,
  dialReading,
  fairGlow,
  findsFriend,
  glowHint,
  glowRound,
  glowTap,
  kindNoCue,
  targets,
  testable,
  type GlowBand,
} from './glow';
import { LEVELS, LEVEL_NAMES } from './logic';

const BANDS: GlowBand[] = ['prek', 'school'];

describe('Down We Go level 5, Who glows', () => {
  it('has the authored dives friend for friend, with their targets', () => {
    const p = AUTHORED_GLOW.prek;
    expect(p.light).toEqual([8, 4, 0, 0]);
    expect(p.friends.map((x) => [x.knot, x.kind, x.glows])).toEqual([
      [2, 'fish', true],
      [2, 'jelly', false],
      [3, 'squid', true],
    ]);
    expect(targets(p)).toEqual([0, 2]);
    const s = AUTHORED_GLOW.school;
    expect(s.light).toEqual([8, 4, 1, 0, 0]);
    expect(s.friends.map((x) => [x.knot, x.kind, x.glows])).toEqual([
      [0, 'fish', null],
      [2, 'jelly', null],
      [3, 'squid', true],
      [3, 'fish', false],
      [4, 'jelly', true],
    ]);
    expect(targets(s)).toEqual([2, 4]);
    // One petal of daylight is not dark: the dial, not the water colour, tells dim from dark.
    expect(testable(s, 2)).toBe(false);
    for (const b of BANDS) expect(fairGlow(AUTHORED_GLOW[b], b)).toBe(true);
  });

  it.each(BANDS)('%s: every seeded dive is fair over 300 seeds, and kind is no cue', (band) => {
    for (let seed = 1; seed <= 300; seed++) {
      const round = glowRound(band, new Rng(seed));
      expect(round).toHaveLength(3);
      expect(round[0]).toEqual(AUTHORED_GLOW[band]);
      for (const d of round) {
        expect(fairGlow(d, band)).toBe(true);
        expect(d.light.length).toBe(band === 'prek' ? 4 : 5);
        expect(d.friends.length).toBe(band === 'prek' ? 3 : 5);
        for (const x of d.friends) expect(x.glows === null).toBe(d.light[x.knot] > 0);
        const dark = d.friends.filter((x) => testable(d, x.knot));
        expect(dark.filter((x) => x.glows).length).toBe(2);
        expect(dark.length).toBe(3);
      }
      expect(kindNoCue(round)).toBe(true);
    }
  });

  it('refuses unfair dives', () => {
    const p = AUTHORED_GLOW.prek;
    const allGlow = { ...p, friends: p.friends.map((x) => ({ ...x, glows: true })) };
    expect(fairGlow(allGlow, 'prek')).toBe(false);
    const crowded = { ...p, friends: p.friends.map((x) => ({ ...x, knot: 3 })) };
    expect(fairGlow(crowded, 'prek')).toBe(false);
    const decidedInDaylight = {
      ...p,
      friends: [...p.friends, { knot: 1, kind: 'fish' as const, glows: false }],
    };
    expect(fairGlow(decidedInDaylight, 'prek')).toBe(false);
  });

  it('reads the dial from daylight only, whatever friends glow there', () => {
    for (const b of BANDS)
      for (let seed = 1; seed <= 50; seed++)
        for (const d of glowRound(b, new Rng(seed))) {
          const flipped = {
            ...d,
            friends: d.friends.map((x) => ({ ...x, glows: x.glows === null ? null : !x.glows })),
          };
          d.light.forEach((v, k) => {
            expect(dialReading(d, k)).toBe(v);
            expect(dialReading(flipped, k)).toBe(v);
          });
        }
  });

  it('counts only a claim her own hooded look already decided', () => {
    const d = AUTHORED_GLOW.school;
    const none = [false, false, false, false, false];
    const seen3 = [true, false, false, true, false];
    // Untested dark friends never count: a glowing one is found by the prediction, a dull one is shown, free.
    expect(glowTap(d, 2, none, none)).toBe('predict-own');
    expect(glowTap(d, 3, none, none)).toBe('predict-lit');
    // Daylight friends never count.
    expect(glowTap(d, 0, seen3, none)).toBe('daylit');
    expect(glowTap(d, 1, seen3, none)).toBe('daylit');
    // A ring-marked friend counts one; a glowing seen friend is found.
    expect(glowTap(d, 3, seen3, none)).toBe('wrong');
    expect(glowTap(d, 2, seen3, none)).toBe('own');
    // A found target counts nothing.
    expect(glowTap(d, 2, seen3, [false, false, true, false, false])).toBe('found');
    const taps = ['found', 'daylit', 'predict-own', 'predict-lit', 'own', 'wrong'] as const;
    expect(taps.filter(countsAsMiss)).toEqual(['wrong']);
    expect(taps.filter(findsFriend)).toEqual(['predict-own', 'own']);
  });

  it('never lets misses block a target: each target is still found by its tap after any number of wrong taps', () => {
    const d = AUTHORED_GLOW.school;
    const seen = [true, true, true, true, true];
    const found = d.friends.map(() => false);
    for (let i = 0; i < 5; i++) expect(glowTap(d, 3, seen, found)).toBe('wrong');
    for (const i of targets(d)) {
      expect(findsFriend(glowTap(d, i, seen, found))).toBe(true);
      found[i] = true;
    }
    expect(allFound(d, found)).toBe(true);
  });

  it('sends the hint to a testable knot holding an unfound target', () => {
    for (const b of BANDS)
      for (let seed = 1; seed <= 100; seed++)
        for (const d of glowRound(b, new Rng(seed))) {
          const found = d.friends.map(() => false);
          for (let at = 0; at < d.light.length; at++) {
            const i = glowHint(d, found, at)!;
            expect(testable(d, d.friends[i].knot)).toBe(true);
            expect(d.friends[i].glows).toBe(true);
          }
          const first = glowHint(d, found, 0)!;
          found[first] = true;
          const second = glowHint(d, found, 0)!;
          expect(second).not.toBe(first);
          found[second] = true;
          expect(glowHint(d, found, 0)).toBeNull();
          expect(allFound(d, found)).toBe(true);
        }
  });

  it('puts level 5 after level 2 in both bands and keeps levels 1–4', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).toEqual([1, 2, 5]);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([2, 5, 3, 7, 4, 6]);
    expect(LEVEL_NAMES[5]).toBe(
      'Who glows: hood the lantern where daylight is gone and find the friends who make their own light',
    );
    expect(Object.keys(LEVEL_NAMES)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
  });
});
