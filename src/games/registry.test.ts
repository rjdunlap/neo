import { describe, expect, it } from 'vitest';
import { landing, levelsInOrder } from '../progress/difficulty';
import { nextLevel, stepLevel } from '../progress/difficulty';
import { BANDS, playBand } from '../progress/bands';
import { SCRIPT } from '../content/voice-script';
import { courseInfo } from '../couch/courses';
import { couchGameById, GAMES, gameById, playsByTouch } from './registry';
import { CHALLENGE_KINDS, tipFor } from './types';
import { FIRST_COURSE } from '../couch/courses';
import { isSilent, silenced, STYLES } from '../audio/music';
import { PLACES } from '../content/places';
import { REGION_IDS } from '../content/world';
import { LANDS } from '../content/lands';

describe('game registry', () => {
  it('finds every game folder, one game each, named by its id, in island order', () => {
    // Every game folder has rules in logic.ts; the lazy glob reads only paths.
    const folders = Object.keys(import.meta.glob('./*/logic.ts'))
      .map((p) => p.split('/')[1])
      .sort();
    expect(GAMES.map((g) => g.id).sort()).toEqual(folders);
    expect(GAMES.map((g) => g.id)).toEqual(
      LANDS.flatMap((l) => l.games).filter((id) => folders.includes(id)),
    );
  });

  it('places Penguin Slide 11 after 2 for preschool and pre-K only, and lands school at its easiest', () => {
    const g = gameById('penguin-slide')!;
    expect(g.levels('preschool')).toEqual({ min: 1, max: 11, order: [1, 2, 11] });
    expect(g.levels('prek')).toEqual({ min: 1, max: 11, order: [1, 2, 11, 3, 4] });
    expect(g.levels('school')).toEqual({ min: 2, max: 13, order: [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13] });
    expect(stepLevel(10, 1, g.levels('school'))).toBe(12);
    expect(landing(12, g.levels('school'), g.entryLevels)).toBe(12);
    expect(g.entryLevels).toEqual([11]);
    expect(stepLevel(2, 1, g.levels('prek'))).toBe(11);
    expect(stepLevel(11, 1, g.levels('prek'))).toBe(3);
    expect(landing(11, g.levels('school'), g.entryLevels)).toBe(2);
    expect(landing(11, g.levels('prek'), g.entryLevels)).toBe(11);
  });

  it('extends Roundup only to pre-K 12 and preserves existing levels and pins', () => {
    const g = gameById('roundup')!;
    expect(g.levels('prek')).toEqual({ min: 3, max: 12, order: [3, 4, 5, 6, 7, 8, 9, 12] });
    expect(stepLevel(6, 1, g.levels('prek'))).toBe(7);
    expect(stepLevel(7, 1, g.levels('prek'))).toBe(8);
    expect(stepLevel(8, 1, g.levels('prek'))).toBe(9);
    expect(stepLevel(9, 1, g.levels('prek'))).toBe(12);
    for (const level of [3, 4, 5, 6, 7, 8, 9, 12])
      expect(landing(level, g.levels('prek'), g.entryLevels)).toBe(level);
    expect(g.levels('preschool')).toEqual({ min: 2, max: 5 });
    expect(levelsInOrder(g.levels('lap'))).toEqual([1, 11]);
    expect(levelsInOrder(g.levels('toddler'))).toEqual([1, 11, 10, 2, 3]);
  });

  it('opens Garden Rows at preschool with One row (10) before the 3 by 3 rows bed, an entry the older bands never reach', () => {
    const g = gameById('garden-rows')!;
    expect(g.bands).toEqual(['preschool', 'prek', 'school']);
    expect(g.levels('preschool')).toEqual({ min: 1, max: 10, order: [10, 1] });
    expect(g.levels('prek')).toEqual({ min: 1, max: 3 });
    expect(g.levels('school')).toEqual({ min: 3, max: 13, order: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13] });
    expect(stepLevel(9, 1, g.levels('school'))).toBe(11);
    expect(stepLevel(11, 1, g.levels('school'))).toBe(12);
    expect(g.entryLevels).toEqual([10]);
    expect(stepLevel(10, 1, g.levels('preschool'))).toBe(1);
    expect(stepLevel(1, -1, g.levels('preschool'))).toBe(10);
    expect(landing(10, g.levels('prek'), g.entryLevels)).toBe(1);
    expect(landing(10, g.levels('school'), g.entryLevels)).toBe(3);
  });

  it('opens Shape Buddies at preschool with One friend, one job (7), which pre-K plays first and school never reaches', () => {
    const g = gameById('shape-buddies')!;
    expect(g.bands).toEqual(['preschool', 'prek', 'school']);
    expect(g.levels('preschool')).toEqual({ min: 7, max: 7 });
    expect(g.levels('prek')).toEqual({ min: 1, max: 8, order: [7, 1, 2, 3, 8, 4, 5] });
    expect(g.levels('school')).toEqual({ min: 1, max: 8, order: [1, 2, 3, 8, 4, 5, 6] });
    expect(g.entryLevels).toEqual([7]);
    expect(stepLevel(7, 1, g.levels('prek'))).toBe(1);
    expect(stepLevel(1, -1, g.levels('prek'))).toBe(7);
    expect(landing(7, g.levels('prek'), g.entryLevels)).toBe(7);
    expect(landing(7, g.levels('school'), g.entryLevels)).toBe(1);
    for (const level of [1, 2, 3, 4, 5]) expect(landing(level, g.levels('prek'), g.entryLevels)).toBe(level);
    // Your friend, my friend (8) plays level 3's spoon, so both bands reach it right after 3; it is not an entry.
    for (const band of ['prek', 'school'] as const) {
      expect(stepLevel(3, 1, g.levels(band))).toBe(8);
      expect(stepLevel(8, 1, g.levels(band))).toBe(4);
      expect(landing(8, g.levels(band), g.entryLevels)).toBe(8);
    }
  });

  it('opens Picture Graph at pre-K with Line them up (8), an entry school plays after level 2, then A key of five (9), Two pictures, one meadow (10) and What the graph can say (11) at the top of school, without moving levels 1–7', () => {
    const g = gameById('picture-graph')!;
    expect(g.levels('prek')).toEqual({ min: 1, max: 8, order: [8, 1, 2] });
    expect(g.levels('school')).toEqual({ min: 1, max: 11, order: [1, 2, 8, 3, 4, 5, 6, 7, 9, 10, 11] });
    expect(g.entryLevels).toEqual([8]);
    expect(stepLevel(8, 1, g.levels('prek'))).toBe(1);
    expect(stepLevel(1, -1, g.levels('prek'))).toBe(8);
    expect(stepLevel(2, 1, g.levels('school'))).toBe(8);
    expect(stepLevel(8, 1, g.levels('school'))).toBe(3);
    expect(stepLevel(7, 1, g.levels('school'))).toBe(9);
    expect(stepLevel(10, 1, g.levels('school'))).toBe(11);
    for (const band of g.bands)
      for (const level of levelsInOrder(g.levels(band)))
        expect(landing(level, g.levels(band), g.entryLevels)).toBe(level);
  });

  it('keeps Photo Safari 8–11, 14–17, 19 and 20 school only and the toddler entry 12 in the toddler order only', () => {
    const g = gameById('photo-safari')!;
    expect(g.levels('school')).toEqual({
      min: 4,
      max: 20,
      order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 19, 20],
    });
    // Mystery Friend (14–15), Field notes (16–17), Outside the frame (19) and Pasted in (20) are in no band but school.
    for (const band of g.bands)
      for (const level of [14, 15, 16, 17, 19, 20])
        expect(levelsInOrder(g.levels(band)).includes(level)).toBe(band === 'school');
    // Night Safari (18) is in the four younger orders; Night Garden (21) follows it in toddler, preschool and pre-K.
    expect(g.levels('prek')).toEqual({ min: 3, max: 21, order: [3, 4, 5, 18, 21] });
    expect(g.levels('preschool')).toEqual({ min: 2, max: 21, order: [2, 3, 4, 18, 21] });
    // Lap opens with level 13's one big friend, then levels 1 and 2; no saved level or pin moves.
    expect(g.levels('lap')).toEqual({ min: 1, max: 18, order: [13, 1, 2, 18] });
    expect(g.levels('toddler')).toEqual({ min: 1, max: 21, order: [1, 2, 12, 18, 21] });
    for (const band of g.bands) expect(levelsInOrder(g.levels(band)).includes(18)).toBe(band !== 'school');
    expect(g.entryLevels).toEqual([12, 13]);
    expect(stepLevel(13, 1, g.levels('lap'))).toBe(1);
    expect(stepLevel(1, -1, g.levels('lap'))).toBe(13);
    // A saved 13 carried into toddler (a birthday) starts toddler at its own first level.
    expect(landing(13, g.levels('toddler'), g.entryLevels)).toBe(1);
    for (const level of [13, 1, 2]) expect(landing(level, g.levels('lap'), g.entryLevels)).toBe(level);
    // Younger players never hear a false claim: Is it true? (9) is in no band but school.
    for (const band of g.bands) expect(levelsInOrder(g.levels(band)).includes(9)).toBe(band === 'school');
    expect(stepLevel(2, 1, g.levels('toddler'))).toBe(12);
    expect(landing(12, g.levels('preschool'), g.entryLevels)).toBe(2);
    expect(landing(12, g.levels('school'), g.entryLevels)).toBe(4);
    for (const band of g.bands)
      for (const level of levelsInOrder(g.levels(band)).filter((l) => l <= 6))
        expect(landing(level, g.levels(band))).toBe(level);
    expect(stepLevel(7, 1, g.levels('school'))).toBe(8);
    expect(stepLevel(9, 1, g.levels('school'))).toBe(10);
    expect(stepLevel(10, -1, g.levels('school'))).toBe(9);
    expect(stepLevel(10, 1, g.levels('school'))).toBe(11);
  });

  it('adds Planet Hop after Where on the line? and Pick a spring at the end of school, without moving existing Launch pins', () => {
    const g = gameById('bouncy-launch')!;
    expect(g.bands).toEqual(['lap', 'toddler', 'preschool', 'prek', 'school']);
    expect(g.levels('school')).toEqual({ min: 4, max: 12, order: [4, 5, 7, 6, 9, 10, 12, 11] });
    expect(g.levels('prek')).toEqual({ min: 3, max: 7, order: [3, 4, 7, 5] });
    expect(g.levels('lap')).toEqual({ min: 1, max: 13, order: [13, 1, 2] });
    expect(g.levels('toddler')).toEqual({ min: 1, max: 8, order: [1, 2, 8, 3] });
    expect(g.levels('preschool')).toEqual({ min: 2, max: 8, order: [2, 8, 3, 4] });
    for (const level of [4, 5, 7, 6, 9, 10, 12, 11])
      expect(landing(level, g.levels('school'), g.entryLevels)).toBe(level);
    expect(stepLevel(6, 1, g.levels('school'))).toBe(9);
    expect(stepLevel(9, 1, g.levels('school'))).toBe(10);
    expect(stepLevel(10, 1, g.levels('school'))).toBe(12);
    expect(stepLevel(12, 1, g.levels('school'))).toBe(11);
    expect(stepLevel(11, 1, g.levels('school'))).toBe(11);
  });

  it('places Bouncy Launch Near or far (8) before the star level for toddler and preschool as an entry', () => {
    const g = gameById('bouncy-launch')!;
    expect(g.entryLevels).toEqual([8, 13]);
    expect(stepLevel(2, 1, g.levels('toddler'))).toBe(8);
    expect(stepLevel(8, 1, g.levels('toddler'))).toBe(3);
    expect(stepLevel(2, 1, g.levels('preschool'))).toBe(8);
    expect(stepLevel(8, 1, g.levels('preschool'))).toBe(3);
    expect(stepLevel(8, -1, g.levels('preschool'))).toBe(2);
    // A toddler or preschooler saved at 8 who has a birthday starts the older band at its easiest level, not its hardest.
    expect(landing(8, g.levels('prek'), g.entryLevels)).toBe(3);
    expect(landing(8, g.levels('school'), g.entryLevels)).toBe(4);
    expect(landing(8, g.levels('lap'), g.entryLevels)).toBe(13);
    for (const level of [1, 2, 3]) expect(landing(level, g.levels('toddler'), g.entryLevels)).toBe(level);
    for (const level of [2, 3, 4]) expect(landing(level, g.levels('preschool'), g.entryLevels)).toBe(level);
  });

  it('Chain Reaction adds tap-to-turn before prediction without changing existing IDs or school pins', () => {
    const g = GAMES.find((g) => g.id === 'chain-reaction')!;
    expect(g.bands).toEqual(['prek', 'school']);
    expect(g.entryLevels).toEqual([7, 8]);
    const prek = g.levels('prek'),
      school = g.levels('school');
    expect(prek.order).toEqual([7, 8, 1, 2, 3]);
    // Levels 9 Two marbles, 10 Springboard and 11 The chime opens the gate top the school ladder through `order`, so
    // school never steps into the pre-K entries 7 and 8.
    expect(school).toEqual({ min: 3, max: 11, order: [3, 4, 5, 6, 9, 10, 11] });
    expect(
      nextLevel(
        6,
        [
          { level: 6, misses: 0, hints: 0 },
          { level: 6, misses: 0, hints: 0 },
        ] as never,
        school,
      ),
    ).toBe(9);
    expect(
      nextLevel(
        9,
        [
          { level: 9, misses: 0, hints: 0 },
          { level: 9, misses: 0, hints: 0 },
        ] as never,
        school,
      ),
    ).toBe(10);
    expect(
      nextLevel(
        10,
        [
          { level: 10, misses: 0, hints: 0 },
          { level: 10, misses: 0, hints: 0 },
        ] as never,
        school,
      ),
    ).toBe(11);
    expect(nextLevel(0, [], prek)).toBe(7);
    expect(landing(7, school, g.entryLevels)).toBe(3);
    expect(landing(8, school, g.entryLevels)).toBe(3);
    for (const level of [1, 2, 3, 4, 5, 6, 8]) {
      const range = level <= 3 || level === 8 ? prek : school;
      expect(landing(level, range, g.entryLevels)).toBe(level);
    }
  });

  it('opens Bolt Boards at the lap entry and starts the next band at level 1', () => {
    const g = GAMES.find((g) => g.id === 'bolt-boards')!;
    expect(levelsInOrder(g.levels('lap'))).toEqual([10]);
    expect(landing(10, g.levels('toddler'), g.entryLevels)).toBe(1);
    expect(landing(2, g.levels('toddler'), g.entryLevels)).toBe(2);
  });

  it('places Color Garden tap entries first without renumbering existing levels or pins', () => {
    const g = GAMES.find((g) => g.id === 'color-garden')!;
    expect(g.bands).toContain('lap');
    expect(g.entryLevels).toEqual([9, 10]);
    // Lap opens with level 10's one big fruit, then level 9's four.
    const lap = g.levels('lap');
    expect(levelsInOrder(lap)).toEqual([10, 9]);
    expect(
      nextLevel(
        10,
        [0, 1].map(() => ({ at: 0, level: 10, misses: 0, hints: 0, seconds: 1 })),
        lap,
      ),
    ).toBe(9);
    const toddler = g.levels('toddler');
    expect(toddler.order).toEqual([9, 1, 2, 3, 4, 5]);
    expect(
      nextLevel(
        9,
        [0, 1].map(() => ({ at: 0, level: 9, misses: 0, hints: 0, seconds: 1 })),
        toddler,
      ),
    ).toBe(1);
    for (const level of [1, 2, 3, 4, 5])
      expect(nextLevel(landing(level, toddler, g.entryLevels), [], toddler)).toBe(level);
    expect(landing(9, g.levels('preschool'), g.entryLevels)).toBe(3);
    // A saved 10 carried into toddler (a birthday) starts toddler at its own first level.
    expect(landing(10, toddler, g.entryLevels)).toBe(9);
    expect(g.levels('preschool')).toEqual({ min: 3, max: 8 });
    // Pre-K climbs from 8 to 11, Light, middle, dark; a saved tap entry carried in starts at pre-K's own first level.
    expect(levelsInOrder(g.levels('prek'))).toEqual([4, 5, 6, 7, 8, 11, 12]);
    expect(landing(10, g.levels('prek'), g.entryLevels)).toBe(4);
  });

  it('places Critter Crossing visible not between 1 and 2 while preserving school and saved IDs', () => {
    const g = gameById('critter-crossing')!;
    const prek = g.levels('prek'),
      school = g.levels('school');
    expect(g.bands).toEqual(['preschool', 'prek', 'school']);
    // Preschool plays only the shown one-rule sign; a saved slashed-sign level lands back on it.
    expect(levelsInOrder(g.levels('preschool'))).toEqual([1]);
    expect(landing(8, g.levels('preschool'), g.entryLevels)).toBe(1);
    expect(levelsInOrder(prek)).toEqual([1, 8, 2, 3]);
    expect(levelsInOrder(school)).toEqual([2, 3, 4, 5, 6, 7, 9]);
    expect(stepLevel(7, 1, school)).toBe(9);
    expect(g.entryLevels).toEqual([8]);
    expect(stepLevel(1, 1, prek)).toBe(8);
    expect(stepLevel(8, 1, prek)).toBe(2);
    expect(stepLevel(2, -1, prek)).toBe(8);
    expect(landing(8, school, g.entryLevels)).toBe(2);
    for (const l of [1, 2, 3]) expect(nextLevel(l, [], prek)).toBe(l);
    for (const l of [2, 3, 4, 5, 6, 7]) expect(nextLevel(l, [], school)).toBe(l);
  });

  it('places Weather Wardrobe Try it on between levels 1 and 2 for lap only', () => {
    const g = gameById('weather-wardrobe')!;
    const lap = g.levels('lap'),
      toddler = g.levels('toddler');
    expect(levelsInOrder(lap)).toEqual([1, 8, 2]);
    expect(g.entryLevels).toEqual([8, 9]);
    expect(stepLevel(1, 1, lap)).toBe(8);
    expect(stepLevel(8, 1, lap)).toBe(2);
    expect(levelsInOrder(toddler)).toEqual([2, 9, 3, 4]);
    expect(levelsInOrder(g.levels('preschool'))).toEqual([3, 9, 4, 5]);
    expect(levelsInOrder(g.levels('prek'))).toEqual([4, 5, 10, 6, 7, 11]);
    expect(stepLevel(5, 1, g.levels('prek'))).toBe(10);
    expect(stepLevel(10, 1, g.levels('prek'))).toBe(6);
    for (const level of [4, 5, 6, 7, 10]) expect(nextLevel(level, [], g.levels('prek'))).toBe(level);
    expect(g.entryLevels).toContain(9);
    expect(landing(8, toddler, g.entryLevels)).toBe(2);
    for (const l of [1, 8, 2]) expect(nextLevel(l, [], lap)).toBe(l);
  });

  it('opens Sample Safari to grownup at levels 3–6 while keeping school at 1–6', () => {
    const g = gameById('sample-safari')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 1, max: 6 });
    expect(g.levels('grownup')).toEqual({ min: 3, max: 6 });
    expect(nextLevel(1, [], g.levels('grownup'))).toBe(3);
  });

  it('has unique ids and a spoken title for every game', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    for (const g of GAMES) expect(SCRIPT[g.titleLine]).toBeDefined();
  });

  it('gives every band a sensible level range, and describes every level in it', () => {
    for (const g of GAMES) {
      for (const band of g.bands) {
        const { min, max } = g.levels(band);
        expect(min, `${g.id} ${band}`).toBeGreaterThanOrEqual(1);
        expect(max, `${g.id} ${band}`).toBeGreaterThanOrEqual(min);
        const order = g.levels(band).order;
        if (order) {
          expect(new Set(order).size, `${g.id} ${band} order has no repeats`).toBe(order.length);
          expect(Math.min(...order), `${g.id} ${band} order starts at min`).toBe(min);
          expect(Math.max(...order), `${g.id} ${band} order ends at max`).toBe(max);
        }
        for (const l of levelsInOrder(g.levels(band)))
          expect(g.describeLevel(l).length, `${g.id} level ${l}`).toBeGreaterThan(3);
      }
    }
  });

  it('names every entry level (an easy level a band places before its level IDs) so a band without it starts at its own easiest', () => {
    for (const g of GAMES) {
      const entries = g.entryLevels ?? [];
      for (const band of g.bands) {
        const range = g.levels(band);
        const first = levelsInOrder(range)[0];
        if (first !== range.min)
          expect(entries, `${g.id} ${band}: ${first} is placed first but is not an entry level`).toContain(
            first,
          );
      }
      for (const entry of entries) {
        expect(
          g.bands.some((band) => levelsInOrder(g.levels(band)).includes(entry)),
          `${g.id}: some band includes entry ${entry}`,
        ).toBe(true);
        for (const band of g.bands) {
          const range = g.levels(band);
          const lands = landing(entry, range, entries);
          expect(levelsInOrder(range), `${g.id} ${band}`).toContain(lands);
          if (!levelsInOrder(range).includes(entry))
            expect(lands, `${g.id} ${band} starts at its easiest`).toBe(levelsInOrder(range)[0]);
        }
      }
    }
  });

  it('places Day by Day’s supplied-record bridge before 3 and its preschool skies apart, preserving IDs and birthday/pin landing', () => {
    const g = gameById('day-by-day')!;
    const school = g.levels('school'),
      prek = g.levels('prek');
    expect(levelsInOrder(school)).toEqual([2, 4, 10, 3, 5, 6, 7, 8]);
    expect(levelsInOrder(prek)).toEqual([1, 2, 4]);
    expect(g.entryLevels).toEqual([10, 9]);
    expect(stepLevel(4, 1, school)).toBe(10);
    expect(stepLevel(10, 1, school)).toBe(3);
    expect(stepLevel(3, -1, school)).toBe(10);
    expect(stepLevel(3, 1, school)).toBe(5);
    expect(stepLevel(5, -1, school)).toBe(3);
    expect(stepLevel(5, 1, school)).toBe(6);
    expect(stepLevel(6, -1, school)).toBe(5);
    for (const level of [2, 3, 4, 5, 6, 10])
      expect(nextLevel(landing(level, school, g.entryLevels), [], school)).toBe(level);
    expect(landing(10, prek, g.entryLevels)).toBe(1);
    expect(landing(4, school, g.entryLevels)).toBe(4); // birthday from pre-K
    // Three little skies (9) is preschool's only level; leaving it, pre-K starts at 1 and school at 2.
    const preschool = g.levels('preschool');
    expect(levelsInOrder(preschool)).toEqual([9]);
    expect(nextLevel(landing(9, preschool, g.entryLevels), [], preschool)).toBe(9);
    expect(landing(9, prek, g.entryLevels)).toBe(1);
    expect(landing(9, school, g.entryLevels)).toBe(2);
    expect(landing(10, preschool, g.entryLevels)).toBe(9);
  });

  it('places Rhythm Neighbors 7 first for lap, 8 and 9 between 2 and 3 for toddlers and 9 first for preschool without moving saved levels', () => {
    const g = gameById('rhythm-neighbors')!;
    expect(g.entryLevels).toEqual([7, 9]);
    expect(levelsInOrder(g.levels('toddler'))).toEqual([2, 8, 9, 3]);
    expect(stepLevel(2, 1, g.levels('toddler'))).toBe(8);
    expect(stepLevel(8, 1, g.levels('toddler'))).toBe(9);
    expect(stepLevel(9, 1, g.levels('toddler'))).toBe(3);
    expect(levelsInOrder(g.levels('preschool'))).toEqual([9, 3, 4]);
    expect(landing(3, g.levels('preschool'), g.entryLevels)).toBe(3);
    expect(landing(7, g.levels('toddler'), g.entryLevels)).toBe(2);
    expect(landing(3, g.levels('toddler'), g.entryLevels)).toBe(3);
  });

  it('keeps two unjudged creative modes available for lap co-play', () => {
    for (const id of ['rainbow-fingers', 'fluffy-salon', 'stamp-studio', 'rhythm-neighbors']) {
      const lap = GAMES.find((g) => g.id === id)!.levels('lap');
      expect(levelsInOrder(lap)).toEqual(
        id === 'stamp-studio'
          ? [7, 8, 1, 10, 2]
          : id === 'rhythm-neighbors'
            ? [7, 1, 2]
            : id === 'fluffy-salon'
              ? [6, 1, 7, 2]
              : [1, 13, 2],
      );
    }
  });

  it('opens Goodnight Room category, light-last, counting, color, exception and tour play without renumbering younger levels', () => {
    const game = gameById('goodnight-room')!;
    // Lap opens with level 11's one big sleepy friend, then levels 1 and 2; no saved level or pin moves.
    const lap = game.levels('lap');
    expect(levelsInOrder(lap)).toEqual([11, 1, 2]);
    expect(game.entryLevels).toEqual([11]);
    expect(stepLevel(11, 1, lap)).toBe(1);
    expect(stepLevel(1, -1, lap)).toBe(11);
    for (const level of [1, 2, 11])
      expect(nextLevel(landing(level, lap, game.entryLevels), [], lap)).toBe(level);
    // A saved 11 carried into toddler (a birthday) starts toddler at its own first level.
    expect(landing(11, game.levels('toddler'), game.entryLevels)).toBe(2);
    expect(game.levels('toddler')).toEqual({ min: 2, max: 4 });
    expect(game.levels('preschool')).toEqual({ min: 3, max: 5 });
    expect(game.levels('prek')).toEqual({ min: 5, max: 10 });
  });

  it('opens only Robot Path’s Drive the robot and One step entries and small step boards to preschool and preserves older ranges', () => {
    const game = gameById('robot-path')!;
    expect(game.bands).toEqual(['preschool', 'prek', 'school']);
    const range = game.levels('preschool');
    expect(range).toEqual({ min: 1, max: 17, order: [16, 17, 1, 2] });
    expect(game.entryLevels).toEqual([16, 17]);
    expect(stepLevel(16, 1, range)).toBe(17);
    expect(stepLevel(17, 1, range)).toBe(1);
    expect(game.levels('prek')).toEqual({ min: 1, max: 6 });
    expect(game.levels('school')).toEqual({ min: 4, max: 15 });
    expect(playBand(game.bands, 'preschool')).toBe('preschool');
    expect(stepLevel(2, 1, range)).toBe(2);
    expect(
      nextLevel(
        2,
        [
          { level: 2, misses: 0, hints: 0, seconds: 10, at: 1 },
          { level: 2, misses: 0, hints: 0, seconds: 10, at: 2 },
        ],
        range,
      ),
    ).toBe(2);
  });

  it("names every touch game's kind of challenge, for Today's six's mix", () => {
    // docs/definitions/todays-six.md#r4-the-six-and-the-mix: the kind a round mostly asks for, one of seven.
    for (const m of GAMES.filter(playsByTouch)) expect(CHALLENGE_KINDS, m.id).toContain(m.challenge);
  });

  it("keeps Today's six opt-outs (`daily: false`) to the listed touch games", () => {
    // A calm wind-down is not a challenge for the day; every other touch game may be one of the six (docs/definitions/todays-six.md#r3-the-pool-games-that-make-sense-for-the-band).
    expect(GAMES.filter((m) => m.daily === false).map((m) => m.id)).toEqual(['goodnight-room']);
  });

  it('has something for every age band', () => {
    for (const b of BANDS)
      expect(GAMES.filter((g) => g.bands.includes(b.id)).length, b.id).toBeGreaterThanOrEqual(3);
  });

  it("gives every age place (each band's home spot on the map) a spoken name", () => {
    expect(PLACES.map((p) => p.band)).toEqual(BANDS.map((b) => b.id));
    for (const place of PLACES) expect(SCRIPT[place.line], place.band).toBeDefined();
  });

  it('files every game under a known subject, and every subject has a game by pre-K', () => {
    for (const game of GAMES) expect(REGION_IDS).toContain(game.region);
    for (const id of REGION_IDS)
      expect(
        GAMES.some((g) => g.region === id && g.bands.includes('prek')),
        id,
      ).toBe(true);
  });

  it('lists the grown-up games as island games for the grown-up band only, and opens any controller-only one through the couch', () => {
    const ids = [
      'marble-jump',
      'log-roll',
      'snowball-merge',
      'brain-break',
      'pyramid-solitaire',
      'snowball-merge',
      'snowball-merge',
      'number-nook',
      'tile-pairs',
      'sudoku-garden',
      'picture-logic',
    ];
    for (const id of ids) {
      const g = gameById(id)!;
      expect(g, id).toBeDefined();
      expect(g.bands, id).toEqual(['grownup']);
      expect(SCRIPT[g.titleLine], id).toBeDefined();
      expect(REGION_IDS).toContain(g.region);
      const { min, max } = g.levels('grownup');
      for (let l = min; l <= max; l++)
        expect(g.describeLevel(l).length, `${id} level ${l}`).toBeGreaterThan(3);
      // Couch play finds them in the same list.
      expect(couchGameById(id), id).toBe(g);
      // A game that takes only a controller has a couch course for the island to open; one that takes touch plays in the island's scene.
      if (!playsByTouch(g)) expect(courseInfo(FIRST_COURSE[id]).game, id).toBe(id);
    }
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    expect(couchGameById('penguin-slide')).toBe(gameById('penguin-slide'));
    expect(couchGameById('nope')).toBeUndefined();
    // Every island game takes touch except Pond Typing, played on a keyboard: the island opens its couch course.
    expect(GAMES.filter((g) => !playsByTouch(g)).map((g) => g.id)).toEqual(['pond-typing']);
    for (const g of GAMES) if (!playsByTouch(g)) expect(courseInfo(FIRST_COURSE[g.id]).game, g.id).toBe(g.id);
  });

  it("opens Island Bridges' two small seas to the top of school, 5 by 5 then 7 by 7, and every sea to grown-ups", () => {
    const g = gameById('island-bridges')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 1, max: 5, order: [5, 1] });
    expect(couchGameById('island-bridges')).toBe(g);
  });

  it("opens Lantern Lights' two 3 by 3 ponds to school and every pond to grown-ups", () => {
    const g = gameById('lantern-lights')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 1, max: 2 });
    expect(g.levels('grownup')).toEqual({ min: 1, max: 10 });
    expect(couchGameById('lantern-lights')).toBe(g);
  });

  it("opens Gem Swap's two 4 by 4 trays to school and every tray to grown-ups", () => {
    const g = gameById('gem-swap')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 1, max: 2 });
    expect(g.levels('grownup')).toEqual({ min: 1, max: 8 });
    expect(couchGameById('gem-swap')).toBe(g);
  });

  it("opens Pond Conga's two small step-by-step ponds to school and every pond to grown-ups", () => {
    const g = gameById('pond-conga')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 10, max: 11 });
    expect(g.levels('grownup')).toMatchObject({ min: 1, max: 9 });
    expect(couchGameById('pond-conga')).toBe(g);
  });

  it("opens Word Search's one picture-word grid to school and every grid to grown-ups", () => {
    const g = gameById('word-search')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 8, max: 8 });
    expect(g.levels('grownup')).toMatchObject({ min: 1, max: 7 });
    expect(g.entryLevels).toContain(8);
    expect(g.describeLevel(8).length).toBeGreaterThan(3);
    expect(couchGameById('word-search')).toBe(g);
  });

  it("opens Truth Bridge's two direct-deduction levels to school (about 10 and up) and all five levels to grown-ups", () => {
    const g = gameById('truth-bridge')!;
    expect(g.bands).toEqual(['school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 1, max: 2 });
    expect(g.levels('grownup')).toEqual({ min: 1, max: 5 });
    expect(couchGameById('truth-bridge')).toBe(g);
  });

  it('opens Welcome Ways to grown-ups at the rail-and-perch levels and the Plaza Cases (6–9)', () => {
    const g = gameById('welcome-ways')!;
    expect(g.bands).toEqual(['toddler', 'preschool', 'prek', 'school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 3, max: 8 });
    expect(g.levels('grownup')).toEqual({ min: 6, max: 9 });
    for (const level of [6, 7, 8, 9]) expect(g.describeLevel(level).length).toBeGreaterThan(3);
    expect(g.describeLevel(9)).toBe('Plaza Cases: a guest list and a plank pile');
  });

  it('opens Relay Woods to grown-ups at Keep everyone joined and the Relay Cases (10–13)', () => {
    const g = gameById('relay-woods')!;
    expect(g.bands).toEqual(['toddler', 'preschool', 'prek', 'school', 'grownup']);
    expect(g.levels('school')).toEqual({ min: 4, max: 10 });
    expect(g.levels('grownup')).toEqual({ min: 10, max: 13 });
    for (const level of [10, 11, 12, 13]) expect(g.describeLevel(level).length).toBeGreaterThan(3);
    expect(g.describeLevel(11)).toBe(
      'Who saw it? — ask friends one at a time until you know exactly who carried a postcard',
    );
    expect(g.describeLevel(12)).toBe(
      'Fewest new paths — build on dotted lines until no washed-out path cuts a friend off, with as few as you can',
    );
    expect(g.describeLevel(13)).toBe(
      'Two locks — get a surprise to a friend in a box, when no open padlock waits at the post',
    );
  });

  it('plays no background music in a game where she makes the music', () => {
    // Her own sounds are the music; the island's loop would compete with them.
    const makingMusic = [
      'movie-night',
      'beat-builder',
      'clap-syllables',
      'hat-band',
      'jelly-drums',
      'little-conductor',
      'pet-says',
      'puppet-stage',
      'rhythm-neighbors',
      'sense-detective',
      'sing-along-barn',
      'song-maker',
      'sound-garden',
    ];
    for (const id of makingMusic) {
      const game = gameById(id)!;
      expect(game, id).toBeDefined();
      expect(isSilent(game.music), id).toBe(true);
    }
    // Not stopped: Song Maker's playhead and Jelly Drums' jellies keep time from the playing style.
    for (const id of ['jelly-drums', 'song-maker'])
      expect(gameById(id)!.music.bpm, id).toBe(STYLES.jelly.bpm);
  });

  it('lists the upright-ready games (chunk 31), so the converted set is inspectable', () => {
    // Add a batch here as it lands (docs/definitions/phone-portrait.md).
    const upright = [
      'adventure-walk',
      'animal-charades',
      'animal-snack',
      'attic-finds',
      'beat-builder',
      'block-garden',
      'block-topple',
      'block-tower',
      'bolt-boards',
      'bond-beads',
      'bounce-back',
      'bouncy-launch',
      'box-balance',
      'brain-break',
      'bubble-cannon',
      'bubble-pop',
      'bug-builder',
      'bumper-garden',
      'bunny-patches',
      'campsite',
      'caravan-days',
      'chain-reaction',
      'circuit-garden',
      'clap-syllables',
      'clock-tower',
      'color-garden',
      'common-ground',
      'count-the-ballots',
      'critter-crossing',
      'critter-sort',
      'crossword',
      'cue-studio',
      'cut-along',
      'day-by-day',
      'domino-pond',
      'domino-run',
      'dot-link',
      'down-we-go',
      'draw-a-ramp',
      'draw-the-pattern',
      'dream-cards',
      'drift-cards',
      'drops-journey',
      'duck-pond',
      'duckling-parade',
      'egg-catch',
      'example-express',
      'far-lights',
      'feelings-faces',
      'fence-the-field',
      'ferry-jam',
      'fill-dump',
      'fluffy-salon',
      'food-web-workshop',
      'forecast-detective',
      'fossil-dig',
      'frog-hop',
      'fruit-slice',
      'fruit-sums',
      'gadget-bench',
      'garden-grow',
      'garden-rows',
      'gear-garden',
      'gem-swap',
      'goodnight-room',
      'habitat-helpers',
      'harbor-orders',
      'hat-band',
      'helper-house',
      'inchworm',
      'island-bridges',
      'jar-clues',
      'jar-sort',
      'jelly-drums',
      'keep-house',
      'key-it-out',
      'lantern-lights',
      'lasso-loops',
      'last-pebble',
      'lemonade-stand',
      'letter-bumpers',
      'letter-trails',
      'life-story-lab',
      'lift-it',
      'lift-rounds',
      'light-lab',
      'little-conductor',
      'little-helpers',
      'little-loom',
      'log-roll',
      'logic-grid',
      'look-it-up',
      'lost-layers',
      'mail-carrier',
      'maker-lane',
      'marble-jump',
      'market-days',
      'market-stall',
      'meadow-pens',
      'measuring-post',
      'melt-freeze',
      'memory-desk',
      'memory-match',
      'mixing-room',
      'monster-munch',
      'moon-window',
      'mossy-path',
      'movie-night',
      'not-always',
      'notice-board',
      'number-nook',
      'number-trails',
      'observatory-files',
      'opposites',
      'orbit-garden',
      'orchard-rows',
      'outcrop-detective',
      'owl-walk',
      'pack-unpack',
      'paint-mixer',
      'pattern-train',
      'peekaboo-barn',
      'peekaround-island',
      'peg-garden',
      'penguin-slide',
      'pet-kitchen',
      'pet-says',
      'photo-safari',
      'picnic-pantry',
      'picture-graph',
      'picture-logic',
      'pile-match',
      'pixel-pictures',
      'playdate-workshop',
      'pollinator-post',
      'pond-conga',
      'pond-merge',
      'pond-typing',
      'puddle-gobble',
      'puddle-lens',
      'puppet-stage',
      'puppet-workshop',
      'puzzle-pals',
      'pyramid-solitaire',
      'quick-tricks',
      'rain-garden',
      'rainbow-fingers',
      'rainbreak',
      'ramp-race',
      'read-do',
      'ready-for-adventure',
      'recipe-workshop',
      'relay-woods',
      'rhyme-rally',
      'rhyme-time',
      'rhythm-neighbors',
      'ribbon-workshop',
      'river-tablets',
      'robot-path',
      'roll-table',
      'roundup',
      'row-together',
      'rule-machine',
      'sample-safari',
      'sand-table',
      'scoop-shop',
      'sea-lift',
      'second-chance-shed',
      'secret-code',
      'seed-travelers',
      'seesaw-balance',
      'sense-detective',
      'shadow-play',
      'shape-buddies',
      'shape-sorter',
      'shell-rows',
      'silly-scene',
      'sing-along-barn',
      'sink-float',
      'size-parade',
      'snowball-merge',
      'song-maker',
      'sorting-machine',
      'sound-garden',
      'species-comeback',
      'spinner-fair',
      'splish-splash',
      'sprout-shuffle',
      'stamp-studio',
      'stir-see',
      'stop-and-go',
      'story-steps',
      'story-weaver',
      'sudoku-garden',
      'sum-crates',
      'swap-meet',
      'swing-pals',
      'tangram-town',
      'teddy-doctor',
      'thought-bubbles',
      'tide-line',
      'tide-tables',
      'tile-pairs',
      'time-zoom',
      'timeline-trail',
      'toy-drawer',
      'trackway-tales',
      'treasure-map',
      'truth-bridge',
      'two-tablets',
      'village-planner',
      'village-vote',
      'vine-snip',
      'water-commissioner',
      'water-road',
      'wave-ribbon',
      'weather-wardrobe',
      'welcome-ways',
      'who-am-i',
      'word-code',
      'word-glue',
      'word-herd',
      'word-hop',
      'word-kitchen',
      'word-monsters',
      'word-search',
      'word-stack',
      'word-trails',
      'workshop-cases',
      'workshop-detective',
      'zoom-walk',
    ];
    expect(
      GAMES.filter((g) => g.upright)
        .map((g) => g.id)
        .sort(),
    ).toEqual(upright);
    // Every kind of challenge (Pond Typing, a keyboard game, lists none).
    expect(new Set(upright.map((id) => gameById(id)!.challenge).filter(Boolean)).size).toBe(7);
  });

  it("keeps the island's music for the games where the music is only a setting", () => {
    expect(GAMES.filter((g) => !isSilent(g.music)).length).toBeGreaterThan(GAMES.length / 2);
    expect(isSilent(STYLES.hub)).toBe(false);
  });

  it('silences a style but keeps its tempo and seed', () => {
    const quiet = silenced(STYLES.lullaby);
    expect(isSilent(quiet)).toBe(true);
    expect(quiet.bpm).toBe(STYLES.lullaby.bpm);
    expect(quiet.seed).toBe(STYLES.lullaby.seed);
    expect([quiet.lead, quiet.bass, quiet.pad, quiet.shaker]).toEqual(['none', false, false, false]);
    expect(STYLES.lullaby.volume).toBeGreaterThan(0.1);
  });
});

describe('grown-up tips held to her band (U5a)', () => {
  /** A lap tip never asks a one-year-old to name, say, count, tell, answer or take a speaking turn. */
  const ASKS = [
    'ask her',
    'let her name',
    'let her say',
    'let her tell',
    'have her',
    'she names',
    'she says',
    'she counts',
    'she tells',
    'she answers',
    'her turn to',
    // Added by the U5b read: a lap tip has the grown-up count, guess and chant while she taps.
    'out loud with her',
    'guess together',
    'say it together',
  ];

  it('asks nothing of her at lap', () => {
    for (const mod of GAMES.filter((m) => m.bands.includes('lap'))) {
      const tip = tipFor(mod, 'lap') ?? '';
      // `{name}` stands for her, so test it both ways.
      const read = [tip.replace(/\{name\}/g, 'her'), tip.replace(/\{name\}/g, 'she')].map((t) =>
        t.toLowerCase(),
      );
      const asks = ASKS.filter((a) => read.some((t) => t.includes(a)));
      expect(asks, `${mod.id}: ${tip}`).toEqual([]);
    }
  });

  it('gives a lap tip only to games that list lap, and toddler always the shared tip', () => {
    for (const mod of GAMES) {
      if (mod.coplayHintLap !== undefined) expect(mod.bands, mod.id).toContain('lap');
      expect(tipFor(mod, 'toddler')).toBe(mod.coplayHint);
    }
    const glue = gameById('word-glue')!;
    expect(tipFor(glue, 'lap')).toBe(glue.coplayHintLap);
    expect(tipFor({ coplayHint: 'a', coplayHintLap: false }, 'lap')).toBeUndefined();
    expect(tipFor({ coplayHint: 'a' }, 'lap')).toBe('a');
  });
});

describe('pet lessons (src/app/lesson.ts)', () => {
  it('names only levels a band plays, and every game with lessons can play them again from the pause sheet', () => {
    for (const mod of GAMES.filter((m) => m.lessons?.length)) {
      const played = new Set(mod.bands.flatMap((b) => levelsInOrder(mod.levels(b))));
      for (const level of mod.lessons!) expect(played.has(level), `${mod.id} lesson at ${level}`).toBe(true);
    }
  });
});
