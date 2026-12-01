import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { BUTTON, planDropTarget, planLayout, PLAN_UNDO_R, SPACE, TRAY } from './plans';
import {
  BADGE,
  CARD,
  caseRecords,
  dropTarget,
  layout,
  LEVELS,
  makeRound,
  MEADOW_LEVEL,
  WEB_LEVELS,
  SHOW,
  STATION_DOWN,
  STATION_R,
  UNDO_R,
  type Pt,
} from './logic';

/**
 * Food Web Workshop held upright (chunk 31, docs/definitions/phone-portrait.md): every level of the band it lists, on the
 * three upright phone views, the captioned one and a short one. The boxes are the scene's own hit areas around the points
 * `layout` gives it: the picture cards, each station's picture (its hit box stops just above its badge), the badges she
 * drags, Show our web and Undo (the scene pads those two by 6 and 14 units, not counted here). A round has one screen: the
 * same targets from the first arrow to the finish.
 */
const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  tabletSideways: computeView(1024, 768),
  phoneSideways: computeView(844, 390, { top: 0, right: 34, bottom: 21, left: 36 }),
};
const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);

/** A box by its centre, trimmed by a hair so boxes that only touch are not read as overlapping. */
const box = (what: string, p: Pt, w: number, h: number): Target => ({
  what,
  x: p.x,
  y: p.y,
  w: w - 1e-7,
  h: h - 1e-7,
});

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band))
    .filter((level) => WEB_LEVELS.includes(level))
    .map((level) => [band, level] as const),
);

describe.each(Object.entries(views))('Food Web Workshop on %s', (_, v) => {
  it('covers levels 1 to 4', () => {
    expect([...new Set(cases.map(([, level]) => level))].sort()).toEqual([1, 2, 3, 4]);
  });

  it.each(cases)(
    '%s level %i: every target is big enough, apart, in view and clear of Home and the guide',
    (_band, level) => {
      for (const seed of SEEDS) {
        const round = makeRound(level, new Rng(seed));
        const cards = caseRecords(round.webCase).length;
        const L = layout(v, cards, round.stations.length);
        expect(L.cards).toHaveLength(cards);
        expect(L.stations).toHaveLength(round.stations.length);
        expect(L.badges).toHaveLength(round.stations.length);
        const targets = [
          ...L.cards.map((p) => box('card', p, CARD.w, CARD.h)),
          ...L.stations.map((p) =>
            box(
              'station',
              { x: p.x, y: p.y + (STATION_DOWN - STATION_R) / 2 },
              STATION_R * 2,
              STATION_R + STATION_DOWN,
            ),
          ),
          ...L.badges.map((p) => box('badge', p, BADGE, BADGE)),
          box('Show our web', L.show, SHOW.w, SHOW.h),
          box('Undo', L.undo, UNDO_R * 2, UNDO_R * 2),
        ];
        expect(targets).toHaveLength(cards + 2 * round.stations.length + 2);
        expect(uprightProblems(v, targets), `seed ${seed}, ${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual(
          [],
        );
        if (level === 4) {
          for (const [i, station] of L.stations.entries()) {
            expect(dropTarget(L.stations, (i + 1) % L.stations.length, station.x, station.y)).toBe(i);
          }
          const lastCard = L.cards.at(-1)!;
          if (lastCard.x + CARD.w / 2 > L.undo.x - UNDO_R - 14) {
            expect(lastCard.y - CARD.h / 2).toBeGreaterThanOrEqual(L.undo.y + UNDO_R + 14 + 12);
          }
        }
        if (v === UPRIGHT_VIEWS.phone)
          expect(Math.min(...targets.map((t) => Math.min(t.w, t.h))) * v.scale).toBeGreaterThanOrEqual(44);
      }
    },
  );
});

describe('Food Web Workshop sideways', () => {
  it('keeps the tablet layout: cards along the top, the triangle of stations, the buttons on the right', () => {
    const v = computeView(1024, 768);
    const L = layout(v, 2, 3);
    expect(L.cards).toEqual([
      { x: 387, y: 100 },
      { x: 637, y: 100 },
    ]);
    expect(L.stations).toEqual([
      { x: 512, y: 768 * 0.4 },
      { x: 272, y: 768 * 0.62 },
      { x: 752, y: 768 * 0.62 },
    ]);
    expect(L.badges.map((b, i) => b.y - L.stations[i].y)).toEqual([68, 68, 68]);
    expect(L.show).toEqual({ x: 884, y: 668 });
    expect(L.undo).toEqual({ x: 944, y: 80 });
  });
});

describe('Meadow Plans (level 6)', () => {
  it('is the only other level the school window lists', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([...WEB_LEVELS, MEADOW_LEVEL]);
  });

  it.each(Object.entries(views))(
    '%s: every space, tray card and button is big enough, apart, in view and clear of Home, Undo and the guide',
    (_, v) => {
      const L = planLayout(v);
      const targets = [
        ...L.spaces.map((p) => box('space', p, SPACE.w, SPACE.h)),
        ...L.tray.map((p) => box('tray card', p, TRAY.w, TRAY.h)),
        box('Try dry week', L.tryDry, BUTTON.w, BUTTON.h),
        box('Try mowing week', L.tryMowing, BUTTON.w, BUTTON.h),
        box('Show our plan', L.show, BUTTON.w, BUTTON.h),
        box('Undo', L.undo, PLAN_UNDO_R * 2, PLAN_UNDO_R * 2),
      ];
      expect(uprightProblems(v, targets)).toEqual([]);
      // The bird and bunny stand in view and clear of every target.
      for (const p of L.visitors) {
        expect(uprightProblems(v, [...targets, box('visitor', p, 124, 124)].slice(-1))).toEqual([]);
        for (const t of targets)
          expect(Math.abs(t.x - p.x) >= t.w / 2 + 62 || Math.abs(t.y - p.y) >= t.h / 2 + 62).toBe(true);
      }
      // A card let go on any slot's centre lands there.
      L.spaces.forEach((p, i) => expect(planDropTarget(L, p.x, p.y)).toEqual({ space: i }));
      L.tray.forEach((p, i) => expect(planDropTarget(L, p.x, p.y)).toEqual({ tray: i }));
      if (v === UPRIGHT_VIEWS.phone)
        expect(Math.min(...targets.map((t) => Math.min(t.w, t.h))) * v.scale).toBeGreaterThanOrEqual(44);
    },
  );
});
