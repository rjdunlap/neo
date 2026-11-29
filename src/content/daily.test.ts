import { describe, expect, it } from 'vitest';
import { GAMES, gameById, playsByTouch } from '../games/registry';
import { BANDS } from '../progress/bands';
import { levelsInOrder } from '../progress/difficulty';
import type { RoundRecord } from '../progress/save';
import {
  DAILY_COUNT,
  GROWNUP_FIRST,
  dailyPool,
  dailySix,
  dayKey,
  hardLevels,
  levelDots,
  levelLine,
  nextOfSix,
  presetLevels,
  playedOn,
  newToday,
} from './daily';

/** How many times each value appears. */
const countBy = (xs: readonly string[]) =>
  xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());

const days = Array.from({ length: 30 }, (_, i) => dayKey(new Date(2026, 9, 1 + i)));

describe("today's six", () => {
  it('uses the local calendar day', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31');
  });

  for (const { id: band } of BANDS) {
    it(`gives six different touch games a ${band} can play, the same all day`, () => {
      for (const day of days) {
        const six = dailySix(day, band, GAMES);
        expect(six).toHaveLength(DAILY_COUNT);
        expect(new Set(six.map((p) => p.mod.id)).size).toBe(DAILY_COUNT);
        for (const p of six) {
          expect(playsByTouch(p.mod)).toBe(true);
          expect(p.mod.bands).toContain(p.band);
        }
        expect(dailySix(day, band, GAMES).map((p) => p.mod.id)).toEqual(six.map((p) => p.mod.id));
      }
    });
  }

  it('changes from one day to the next', () => {
    for (const { id: band } of BANDS) {
      for (let i = 1; i < days.length; i++) {
        const a = dailySix(days[i - 1], band, GAMES)
          .map((p) => p.mod.id)
          .sort();
        const b = dailySix(days[i], band, GAMES)
          .map((p) => p.mod.id)
          .sort();
        expect(b).not.toEqual(a);
      }
    }
  });

  it('gives every band six or more games in at least five kinds of challenge', () => {
    for (const { id: band } of BANDS) {
      const pool = dailyPool(band, GAMES);
      expect(pool.length, band).toBeGreaterThanOrEqual(DAILY_COUNT);
      expect(new Set(pool.map((m) => m.challenge)).size, band).toBeGreaterThanOrEqual(5);
    }
  });

  it('mixes kinds of challenge first: six different kinds where the band has six, then lands', () => {
    for (const { id: band } of BANDS) {
      const pool = dailyPool(band, GAMES);
      const kinds = new Set(pool.map((m) => m.challenge)).size;
      const lands = new Set(pool.map((m) => m.region)).size;
      for (const day of days) {
        const six = dailySix(day, band, GAMES);
        const perKind = countBy(six.map((p) => p.mod.challenge ?? ''));
        if (kinds >= DAILY_COUNT) expect(perKind.size, `${band} ${day}`).toBe(DAILY_COUNT);
        else expect(Math.max(...perKind.values())).toBeLessThanOrEqual(2);
        // Lands come second: kept apart while the kinds allow, never one land three times.
        expect(new Set(six.map((p) => p.mod.region)).size, `${band} ${day}`).toBeGreaterThanOrEqual(
          Math.min(5, lands),
        );
        expect(Math.max(...countBy(six.map((p) => p.mod.region)).values())).toBeLessThanOrEqual(2);
      }
    }
  });

  it('starts the kinds again only once each kind has had a turn, so a band with fewer kinds has at most two of one', () => {
    // A pool of three kinds: two rounds of kinds fill the six, two of each.
    const three = dailyPool('prek', GAMES).filter(
      (m) => m.challenge === 'numbers' || m.challenge === 'words' || m.challenge === 'music',
    );
    for (const day of days) {
      const six = dailySix(day, 'prek', three);
      expect([...countBy(six.map((p) => p.mod.challenge ?? '')).values()]).toEqual([2, 2, 2]);
      expect(new Set(six.slice(0, 3).map((p) => p.mod.challenge)).size).toBe(3);
    }
  });

  it("plays a grown-up's games at the harder end of the ladder, inside the range", () => {
    for (const day of days) {
      for (const p of dailySix(day, 'grownup', GAMES)) {
        expect(p.level).toBeDefined();
        const order = levelsInOrder(p.mod.levels(p.band));
        expect(order).toContain(p.level);
        expect(hardLevels(p.mod, p.band)).toContain(p.level);
        expect(p.mod.entryLevels ?? []).not.toContain(p.level);
      }
    }
  });

  it("leads a grown-up's six with games made for grown-ups", () => {
    for (const day of days) {
      const six = dailySix(day, 'grownup', GAMES);
      expect(six.slice(0, 2).every((p) => p.mod.bands.includes('grownup'))).toBe(true);
    }
  });

  it("keeps lap toys out of a grown-up's six on the island and the phone, with kinds and lands still mixed, for a month", () => {
    const lapToy = (m: { bands: readonly string[] }) =>
      m.bands.includes('lap') && !m.bands.includes('grownup');
    expect(GAMES.some((m) => lapToy(m) && m.bands.includes('school'))).toBe(true);
    expect(dailyPool('grownup', GAMES).filter(lapToy)).toEqual([]);
    for (const day of days) {
      for (const phone of [false, true]) {
        const six = dailySix(day, 'grownup', GAMES, undefined, phone, undefined, phone);
        expect(
          six.filter((p) => lapToy(p.mod)).map((p) => p.mod.id),
          `${day} phone ${phone}`,
        ).toEqual([]);
        expect(new Set(six.map((p) => p.mod.id)).size).toBe(DAILY_COUNT);
        expect(new Set(six.map((p) => p.mod.challenge)).size, `${day} phone ${phone}`).toBeGreaterThanOrEqual(
          5,
        );
        expect(new Set(six.map((p) => p.mod.region)).size, `${day} phone ${phone}`).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('gives every band a preset level from its own ladder, an entry level only where the ladder has nothing else', () => {
    for (const { id: band } of BANDS) {
      for (const day of days) {
        for (const p of dailySix(day, band, GAMES)) {
          expect(levelsInOrder(p.mod.levels(p.band)), `${p.mod.id} at ${band}`).toContain(p.level);
          expect(presetLevels(p.mod, p.band)).toContain(p.level);
          // An entry level only where the band's whole ladder is entry levels.
          if (presetLevels(p.mod, p.band).some((l) => !(p.mod.entryLevels ?? []).includes(l)))
            expect(p.mod.entryLevels ?? []).not.toContain(p.level);
          const dots = levelDots(p);
          expect(dots.at).toBeGreaterThanOrEqual(1);
          expect(dots.at).toBeLessThanOrEqual(dots.of);
        }
      }
    }
  });

  it('varies the preset level across days', () => {
    const levels = new Set<string>();
    for (const day of days)
      for (const p of dailySix(day, 'prek', GAMES)) levels.add(`${p.mod.id}:${p.level}`);
    const ids = new Set([...levels].map((k) => k.split(':')[0]));
    expect(levels.size).toBeGreaterThan(ids.size);
  });

  it("plays a grown-up's pin instead of the preset when the pin is on the ladder, and leaves the other cards alone", () => {
    for (const { id: band } of BANDS) {
      const plain = dailySix(days[0], band, GAMES);
      const target = plain[0];
      const order = levelsInOrder(target.mod.levels(target.band));
      const pin = order[order.length - 1] === target.level ? order[0] : order[order.length - 1];
      const pinned = dailySix(days[0], band, GAMES, (id) => (id === target.mod.id ? pin : null));
      expect(pinned.map((p) => p.mod.id)).toEqual(plain.map((p) => p.mod.id));
      expect(pinned[0].level).toBe(pin);
      expect(pinned.slice(1).map((p) => p.level)).toEqual(plain.slice(1).map((p) => p.level));
      // A pin off this band's ladder (another band's level) is ignored.
      const off = dailySix(days[0], band, GAMES, (id) => (id === target.mod.id ? 9999 : null));
      expect(off[0].level).toBe(target.level);
    }
  });

  it('takes only games that list the band (grown-ups: grown-up or early school past lap), never an opted-out one', () => {
    for (const { id: band } of BANDS) {
      for (const m of dailyPool(band, GAMES)) {
        expect(m.daily, m.id).not.toBe(false);
        expect(playsByTouch(m)).toBe(true);
        expect(
          band === 'grownup'
            ? m.bands.includes('grownup') || (m.bands.includes('school') && !m.bands.includes('lap'))
            : m.bands.includes(band),
          `${m.id} at ${band}`,
        ).toBe(true);
      }
    }
    expect(dailyPool('prek', GAMES).map((m) => m.id)).not.toContain('goodnight-room');
  });

  it('ticks a game played earlier the same day, not the day before', () => {
    const at = (d: Date) => ({ level: 1, misses: 0, hints: 0, seconds: 30, at: d.getTime() });
    expect(playedOn([at(new Date(2026, 9, 31, 8))], '2026-10-31')).toBe(true);
    expect(playedOn([at(new Date(2026, 9, 30, 23))], '2026-10-31')).toBe(false);
    expect(playedOn(undefined, '2026-10-31')).toBe(false);
  });
});

describe("today's six on a phone held upright (chunk 31)", () => {
  /** The catalog with exactly `ids` marked upright-ready, so the test does not depend on how many games are converted yet. */
  const withReady = (ids: readonly string[]) =>
    GAMES.map((m) => ({ ...m, upright: ids.includes(m.id) ? (true as const) : undefined }));
  const ids = (picks: ReturnType<typeof dailySix>) => picks.map((p) => p.mod.id);

  it('is exactly the usual six when the phone is not upright', () => {
    for (const { id: band } of BANDS)
      for (const day of days.slice(0, 5))
        expect(ids(dailySix(day, band, GAMES, undefined, false)), `${band} ${day}`).toEqual(
          ids(dailySix(day, band, GAMES)),
        );
  });

  it('draws upright-ready games first, then fills from the rest of the band', () => {
    const ready = [
      'word-search',
      'sudoku-garden',
      'island-bridges',
      'pond-conga',
      'brain-break',
      'number-nook',
    ];
    const games = withReady(ready);
    for (const day of days) {
      const six = ids(dailySix(day, 'grownup', games, undefined, true));
      expect(six, day).toHaveLength(DAILY_COUNT);
      expect([...six].sort(), day).toEqual([...ready].sort());
    }
    // Two ready games: both are in the six, which is still six.
    for (const day of days) {
      const six = ids(dailySix(day, 'grownup', withReady(['word-search', 'number-nook']), undefined, true));
      expect(six.slice(0, 2).sort(), day).toEqual(['number-nook', 'word-search']);
      expect(new Set(six).size, day).toBe(DAILY_COUNT);
    }
  });

  it('still leads the classic upright six with grown-up games when none is ready', () => {
    for (const day of days) {
      const six = dailySix(day, 'grownup', withReady([]), undefined, true);
      expect(
        six.slice(0, 2).every((p) => p.mod.bands.includes('grownup')),
        day,
      ).toBe(true);
      expect(six, day).toHaveLength(DAILY_COUNT);
    }
  });
});

describe("the phone's weekly deal", () => {
  // Monday through Sunday across both a month boundary and the fall clock change in the US.
  const week = Array.from({ length: 7 }, (_, i) => dayKey(new Date(2026, 9, 26 + i)));
  const phoneSix = (day: string, upright = true) =>
    dailySix(day, 'grownup', GAMES, undefined, upright, undefined, true);

  it('deals four grown-up games and two early-school games, keeping all six on a turn', () => {
    for (const day of days) {
      const six = phoneSix(day);
      expect(six).toHaveLength(DAILY_COUNT);
      expect(new Set(six.map((p) => p.mod.id)).size).toBe(DAILY_COUNT);
      expect(six.map((p) => p.band)).toEqual([
        'grownup',
        'grownup',
        'grownup',
        'grownup',
        'school',
        'school',
      ]);
      expect(GROWNUP_FIRST).toBe(4);
      for (const p of six) {
        expect(p.mod.upright).toBe(true);
        expect(hardLevels(p.mod, p.band)).toContain(p.level);
      }
      expect(phoneSix(day, false)).toEqual(six);
      expect(phoneSix(day)).toEqual(six);
    }
  });

  it('gives each upright game in each pool a day before dealing it again', () => {
    const ready = dailyPool('grownup', GAMES).filter((m) => m.upright);
    for (const band of ['grownup', 'school'] as const) {
      const undealt = new Set(ready.filter((m) => m.bands.includes('grownup') === (band === 'grownup')));
      const seen = new Set();
      for (const day of week) {
        const cards = phoneSix(day).filter((p) => p.band === band);
        // All unseen cards for this day come before the repeats. Every card sees a turn if the week has room.
        for (const card of cards) {
          if (seen.has(card.mod)) expect(undealt.size, `${band} on ${day}`).toBe(0);
          undealt.delete(card.mod);
          seen.add(card.mod);
        }
      }
      const slots = band === 'grownup' ? GROWNUP_FIRST : DAILY_COUNT - GROWNUP_FIRST;
      expect(seen.size).toBe(Math.min(seen.size + undealt.size, week.length * slots));
    }
  });

  it('deals without repeats for school when its upright pool can cover the week', () => {
    const games = GAMES.filter((m) => m.bands.includes('school')).map((m) => ({
      ...m,
      upright: true as const,
    }));
    const cards = week.flatMap((day) => dailySix(day, 'school', games, undefined, true, undefined, true));
    expect(cards).toHaveLength(week.length * DAILY_COUNT);
    expect(new Set(cards.map((p) => p.mod.id)).size).toBe(cards.length);
  });

  it('uses sideways games from the needed band when its upright pool cannot fill a day', () => {
    const games = GAMES.map((m) => ({ ...m, upright: m.id === 'brain-break' ? (true as const) : undefined }));
    const six = dailySix(week[0], 'grownup', games, undefined, true, undefined, true);
    expect(six[0].mod.id).toBe('brain-break');
    expect(six.map((p) => p.band)).toEqual(['grownup', 'grownup', 'grownup', 'grownup', 'school', 'school']);
  });

  it('fills from available games when one part of the phone mix is too small', () => {
    const games = GAMES.filter((m) => m.id === 'brain-break' || !m.bands.includes('grownup'));
    const six = dailySix(week[0], 'grownup', games, undefined, true, undefined, true);
    expect(six[0].mod.id).toBe('brain-break');
    expect(new Set(six.map((p) => p.mod.id)).size).toBe(DAILY_COUNT);
  });
});

describe('the next of the six', () => {
  const six = dailySix('2026-11-09', 'grownup', GAMES);
  const ids = six.map((p) => p.mod.id);

  it('starts with the first card from the page, and goes on in card order', () => {
    expect(nextOfSix(six, null, () => false)?.mod.id).toBe(ids[0]);
    expect(nextOfSix(six, ids[0], () => false)?.mod.id).toBe(ids[1]);
  });

  it('skips played cards, wraps, and never offers the round just played', () => {
    const played = new Set([ids[0], ids[1], ids[3], ids[4], ids[5]]);
    expect(nextOfSix(six, ids[5], (id) => played.has(id))?.mod.id).toBe(ids[2]);
    expect(nextOfSix(six, ids[2], (id) => played.has(id))).toBeNull();
    expect(nextOfSix(six, ids[2], () => false)?.mod.id).toBe(ids[3]);
  });
});

describe('a first six she can start (U5a)', () => {
  const children = BANDS.map((b) => b.id).filter((b) => b !== 'grownup');
  const first = (p: { mod: (typeof GAMES)[number]; band: Parameters<(typeof GAMES)[number]['levels']>[0] }) =>
    levelsInOrder(p.mod.levels(p.band))[0];
  const all = () => true;

  it("plays every new game at its band's first level in play order", () => {
    for (const band of children) {
      for (const day of days) {
        for (const p of dailySix(day, band, GAMES, undefined, false, all))
          expect(p.level, `${band} ${p.mod.id}`).toBe(first(p));
      }
    }
  });

  it('starts Day by Day at its first pre-K level, not a preset deep in the ladder', () => {
    const games = [
      gameById('day-by-day')!,
      ...dailyPool('prek', GAMES)
        .filter((m) => m.id !== 'day-by-day')
        .slice(0, 5),
    ];
    const levels = new Set<number>();
    for (const day of days) {
      const p = dailySix(day, 'prek', games, undefined, false, all).find((q) => q.mod.id === 'day-by-day')!;
      expect(p.level).toBe(levelsInOrder(p.mod.levels('prek'))[0]);
      levels.add(dailySix(day, 'prek', games).find((q) => q.mod.id === 'day-by-day')!.level);
    }
    // Without freshness the preset reaches past the first level on some day.
    expect([...levels].some((l) => l !== levelsInOrder(gameById('day-by-day')!.levels('prek'))[0])).toBe(
      true,
    );
  });

  it('keeps the six and their levels exactly when nothing is new', () => {
    for (const band of BANDS.map((b) => b.id)) {
      for (const day of days.slice(0, 10)) {
        expect(dailySix(day, band, GAMES, undefined, true, () => false)).toEqual(
          dailySix(day, band, GAMES, undefined, true),
        );
      }
    }
  });

  it('changes only the new games’ levels, never the games or their order', () => {
    for (const band of children) {
      for (const day of days) {
        const plain = dailySix(day, band, GAMES);
        const isNew = (id: string) => id === plain[1].mod.id || id === plain[4].mod.id;
        const mixed = dailySix(day, band, GAMES, undefined, false, isNew);
        expect(mixed.map((p) => p.mod.id)).toEqual(plain.map((p) => p.mod.id));
        mixed.forEach((p, i) => expect(p.level).toBe(isNew(p.mod.id) ? first(p) : plain[i].level));
      }
    }
  });

  it('lets a pin win over a first level', () => {
    for (const band of children) {
      const target = dailySix(days[0], band, GAMES)[2];
      const order = levelsInOrder(target.mod.levels(target.band));
      const pin = order[order.length - 1];
      const six = dailySix(days[0], band, GAMES, (id) => (id === target.mod.id ? pin : null), false, all);
      expect(six[2].level).toBe(pin);
    }
  });

  it("keeps a grown-up's six at their hardest, new or not", () => {
    for (const day of days)
      expect(dailySix(day, 'grownup', GAMES, undefined, false, all)).toEqual(dailySix(day, 'grownup', GAMES));
  });

  it('counts a game new to her today until a round from an earlier day', () => {
    const today = '2026-11-10';
    const at = (d: Date) => ({ at: d.getTime(), level: 1, misses: 0, hints: 0, seconds: 30 }) as RoundRecord;
    const noon = at(new Date(2026, 10, 10, 12));
    const yesterday = at(new Date(2026, 10, 9, 18));
    expect(newToday(undefined, today)).toBe(true);
    expect(newToday({ plays: 0, history: [] }, today)).toBe(true);
    expect(newToday({ plays: 2, history: [noon, noon] }, today)).toBe(true);
    expect(newToday({ plays: 2, history: [yesterday, noon] }, today)).toBe(false);
    // History holds only the last ten: ten today out of ten counted is new; ten today out of twelve is not.
    expect(newToday({ plays: 10, history: Array(10).fill(noon) }, today)).toBe(true);
    expect(newToday({ plays: 12, history: Array(10).fill(noon) }, today)).toBe(false);
  });
});

describe("a card's level line", () => {
  const upTo = (n: number) => (line: string) => line.length <= n;
  const hatBand =
    'Build a song: three friends (drum, tune and a low part) and a three-part song; start with the tune alone, end with everybody, the middle is hers; Check plays it through';

  it('keeps a line that fits', () => {
    expect(levelLine('Twin terraces · 24 tiles', upTo(40))).toBe('Twin terraces · 24 tiles');
    expect(levelLine('', () => false)).toBe('');
  });

  it('cuts a long line at a clause before it cuts words', () => {
    expect(levelLine(hatBand, upTo(150))).toBe(
      'Build a song: three friends (drum, tune and a low part) and a three-part song; start with the tune alone, end with everybody, the middle is hers',
    );
    expect(levelLine(hatBand, upTo(90))).toBe(
      'Build a song: three friends (drum, tune and a low part) and a three-part song',
    );
  });

  it('cuts the first clause at a word, with an ellipsis and no loose punctuation', () => {
    expect(levelLine(hatBand, upTo(40))).toBe('Build a song: three friends (drum, tune…');
    expect(levelLine(hatBand, upTo(27))).toBe('Build a song: three…');
    expect(levelLine(hatBand, upTo(14))).toBe('Build a song…');
    expect(levelLine(hatBand, () => false)).toBe('Build…');
  });

  it("gives every daily game's every level a line that fits whatever fits", () => {
    for (const mod of GAMES.filter(playsByTouch))
      for (const band of mod.bands)
        for (const level of levelsInOrder(mod.levels(band))) {
          const full = mod.describeLevel(level);
          const line = levelLine(full, upTo(60));
          expect(line.length, `${mod.id} ${level}`).toBeGreaterThan(0);
          if (full.split(/\s+/)[0].length < 60)
            expect(line.length, `${mod.id} ${level}: ${line}`).toBeLessThanOrEqual(60);
          expect(full.startsWith(line.replace(/…$/, '')), `${mod.id} ${level}: ${line}`).toBe(true);
        }
  });
});
