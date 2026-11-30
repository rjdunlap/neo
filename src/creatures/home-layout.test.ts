import { describe, expect, it } from 'vitest';
import { computeView } from '../engine/view';
import { UPRIGHT_SCREENS } from '../games/upright-check';
import { BOARD, PLAQUE } from '../ui/creation-art';
import { HOME_NAMES, NAME_MAX, nameBelow, nameWidth, PILL, playName } from '../content/button-names';
import { BACK } from './friends-layout';
import { SPECIES } from './species';
import {
  ACTION_RADIUS,
  BALL_RADIUS,
  BASKET,
  LAMP_W,
  BED,
  CREATION_BUTTON,
  CORNER_RADIUS,
  ENDING_PICTURE,
  ENDING_PLATES,
  endingLayout,
  NAME_BUTTON,
  EXPLORE_CARD,
  EXPLORE_MAX,
  EXPLORE_POSTCARD,
  exploreGridLayout,
  exploreLayout,
  PAGE_ARROW_RADIUS,
  GEAR_CORNER,
  GUIDE_CORNER,
  HOME_BUTTON,
  HOME_NAME_W,
  homeLayout,
  LINK_CORNER,
  NEWCOMER_REACH,
  playLayout,
  PROJECT_CARD,
  PROJECT_PLAY_RADIUS,
  projectLayout,
  TUNE_COMPARE,
  tuneCompareLayout,
  type Floor,
  YARD_SIZE,
  yardLayout,
  type YardSpot,
} from './home-layout';

/** An iPad sideways and upright, a phone sideways, one with a notch, and a wide laptop. */
const VIEWS = [
  computeView(1024, 768),
  computeView(768, 1024),
  computeView(844, 390),
  computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  computeView(1366, 768),
];
/** Those, and a phone held upright on the 768 × 1024 upright area, for the scenes that lay out on it (chunk 31). */
const WITH_UPRIGHT = [...VIEWS, ...Object.values(UPRIGHT_SCREENS)];

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  what: string;
}
const disc = (p: { x: number; y: number }, r: number, what: string): Box => ({
  x0: p.x - r,
  y0: p.y - r,
  x1: p.x + r,
  y1: p.y + r,
  what,
});
const rect = (p: { x: number; y: number }, w: number, h: number, what: string): Box => ({
  x0: p.x - w / 2,
  y0: p.y - h / 2,
  x1: p.x + w / 2,
  y1: p.y + h / 2,
  what,
});
/** The companion at its stage scale, wearing a sun hat or holding an umbrella (as the dressing test measures it). */
const body = (s: { x: number; y: number; scale: number }): Box => ({
  x0: s.x - 150 * s.scale,
  y0: s.y - 280 * s.scale,
  x1: s.x + 150 * s.scale,
  y1: s.y + 10,
  what: 'companion',
});
/** Every spot the ball can rest on, as a box. */
const floorBox = (f: Floor): Box => ({
  x0: f.x0 - BALL_RADIUS,
  y0: f.y0 - BALL_RADIUS,
  x1: f.x1 + BALL_RADIUS,
  y1: f.y1 + BALL_RADIUS,
  what: 'floor',
});
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function check(v: { w: number; h: number }, targets: Box[], extra: Box[], where: string) {
  const corner: Box = { x0: 0, y0: v.h - GUIDE_CORNER.h, x1: GUIDE_CORNER.w, y1: v.h, what: 'guide corner' };
  for (const b of [...targets, ...extra]) {
    expect(b.x0, `${b.what} ${where}`).toBeGreaterThanOrEqual(0);
    expect(b.y0, `${b.what} ${where}`).toBeGreaterThanOrEqual(0);
    expect(b.x1, `${b.what} ${where}`).toBeLessThanOrEqual(v.w);
    expect(b.y1, `${b.what} ${where}`).toBeLessThanOrEqual(v.h);
    expect(overlap(b, corner), `${b.what} in the guide corner, ${where}`).toBe(false);
  }
  for (let i = 0; i < targets.length; i++) {
    for (let j = i + 1; j < targets.length; j++)
      expect(overlap(targets[i], targets[j]), `${targets[i].what} and ${targets[j].what}, ${where}`).toBe(
        false,
      );
  }
}

describe('the root Home layout', () => {
  it('fits every exit for each band layout, clear of the guide corner and the gear and link corner, the ball landing clear of them', () => {
    expect(ACTION_RADIUS * 2).toBeGreaterThanOrEqual(120);
    expect(CORNER_RADIUS * 2).toBeGreaterThanOrEqual(100);
    for (const v of WITH_UPRIGHT) {
      for (const [young, project] of [
        [true, false],
        [true, true],
        [false, false],
        [false, true],
      ]) {
        const l = homeLayout(v, young, project);
        const where = `${v.w}×${v.h}, ${young ? 'lap/toddler' : 'preschool+'}${project ? ', welcome open' : ''}`;
        expect(l.play === null, where).toBe(young);
        expect(l.continue !== null, where).toBe(!young && project);
        expect(l.ball === null, where).toBe(!young);
        const buttons = [
          disc(l.who, CORNER_RADIUS, 'who'),
          disc(l.explore, ACTION_RADIUS, 'explore'),
          disc(l.daily, ACTION_RADIUS, 'daily'),
          ...(l.play ? [disc(l.play, ACTION_RADIUS, 'play')] : []),
          ...(l.continue ? [disc(l.continue, ACTION_RADIUS, 'continue')] : []),
        ];
        const targets = [...buttons, body(l.stage), ...(l.ball ? [disc(l.ball, BALL_RADIUS, 'ball')] : [])];
        check(v, targets, [floorBox(l.floor)], where);
        // The grown-ups' gear, with the island-games link below it.
        const gear: Box = { x0: v.w - GEAR_CORNER.w, y0: 0, x1: v.w, y1: GEAR_CORNER.h, what: 'gear corner' };
        for (const t of targets)
          expect(overlap(t, gear), `${t.what} under the gear or the link, ${where}`).toBe(false);
        for (const b of buttons)
          expect(overlap(b, floorBox(l.floor)), `the ball can land on ${b.what}, ${where}`).toBe(false);
        expect(l.floor.x1, where).toBeGreaterThan(l.floor.x0 + 200);
        expect(l.floor.y1, where).toBeGreaterThanOrEqual(l.floor.y0);
        // The companion and the ball stand on the grass.
        expect(l.stage.y, where).toBeGreaterThan(l.backdrop.floorTop);
        expect(l.floor.y0, where).toBeGreaterThan(l.backdrop.floorTop);
      }
    }
  });

  it("puts each button's name (U1) inside the view, clear of the other buttons, names, the companion and the ball", () => {
    for (const pet of Object.values(SPECIES).flatMap((s) => s.names)) {
      expect(nameWidth(playName(pet)), pet).toBeLessThanOrEqual(HOME_NAME_W.alone);
      expect(playName(pet).length).toBeLessThanOrEqual(NAME_MAX);
    }
    expect(playName('Bartholomew the Brave')).toBe('Play');
    expect(nameWidth(HOME_NAMES.who)).toBeLessThanOrEqual(HOME_NAME_W.who);
    for (const k of ['explore', 'daily'] as const)
      expect(nameWidth(HOME_NAMES[k])).toBeLessThanOrEqual(HOME_NAME_W.pair);
    expect(nameWidth(HOME_NAMES.continue)).toBeLessThanOrEqual(HOME_NAME_W.alone);
    for (const v of WITH_UPRIGHT) {
      for (const [young, project] of [
        [true, false],
        [false, false],
        [false, true],
      ]) {
        const l = homeLayout(v, young, project);
        const where = `${v.w}×${v.h}, ${young ? 'lap/toddler' : 'preschool+'}${project ? ', welcome open' : ''}`;
        const named = [
          { what: 'who', at: l.who, r: CORNER_RADIUS, w: HOME_NAME_W.who },
          { what: 'explore', at: l.explore, r: ACTION_RADIUS, w: HOME_NAME_W.pair },
          { what: 'daily', at: l.daily, r: ACTION_RADIUS, w: HOME_NAME_W.pair },
          ...(l.play ? [{ what: 'play', at: l.play, r: ACTION_RADIUS, w: HOME_NAME_W.alone }] : []),
          ...(l.continue
            ? [{ what: 'continue', at: l.continue, r: ACTION_RADIUS, w: HOME_NAME_W.alone }]
            : []),
        ];
        const names = named.map((n) =>
          rect({ x: n.at.x, y: n.at.y + nameBelow(n.r) - PILL.h / 2 }, n.w, PILL.h, `${n.what}'s name`),
        );
        const others = [
          body(l.stage),
          floorBox(l.floor),
          ...(l.ball ? [disc(l.ball, BALL_RADIUS, 'ball')] : []),
        ];
        for (let i = 0; i < names.length; i++) {
          const b = names[i];
          expect(b.x0, `${b.what} ${where}`).toBeGreaterThanOrEqual(0);
          expect(b.x1, `${b.what} ${where}`).toBeLessThanOrEqual(v.w);
          expect(b.y1, `${b.what} ${where}`).toBeLessThanOrEqual(v.h);
          for (const o of others) expect(overlap(b, o), `${b.what} and ${o.what}, ${where}`).toBe(false);
          for (let j = 0; j < named.length; j++) {
            if (j === i) continue;
            const o = named[j];
            expect(overlap(b, disc(o.at, o.r, o.what)), `${b.what} and ${o.what}, ${where}`).toBe(false);
            if (j > i) expect(overlap(b, names[j]), `${b.what} and ${names[j].what}, ${where}`).toBe(false);
          }
        }
      }
    }
  });

  it('covers the view with the backdrop', () => {
    for (const v of WITH_UPRIGHT) {
      const { backdrop: b } = homeLayout(v, false);
      expect(1536 * b.scale).toBeGreaterThanOrEqual(v.w - 0.01);
      expect(1024 * b.scale).toBeGreaterThanOrEqual(v.h - 0.01);
    }
  });
});

/** The welcome bed's two taps: her picture above (whose bed it is) and the newcomer curled in the basket below. */
const bedParts = (b: { x: number; y: number }): Box[] => [
  {
    x0: b.x - BED.w / 2,
    y0: b.y - BED.h / 2,
    x1: b.x + BED.w / 2,
    y1: b.y - BED.h / 2 + BED.picture,
    what: 'bed picture',
  },
  {
    x0: b.x - BED.w / 2,
    y0: b.y - BED.h / 2 + BED.picture,
    x1: b.x + BED.w / 2,
    y1: b.y + BED.h / 2,
    what: 'bed newcomer',
  },
];

describe('the creature play layout', () => {
  it('fits two playable tune cards and a close button inside the comparison panel', () => {
    const { width, height, cardWidth, cardHeight, closeRadius } = TUNE_COMPARE;
    expect(Math.min(cardWidth, cardHeight, 2 * closeRadius)).toBeGreaterThanOrEqual(100);
    for (const v of [...WITH_UPRIGHT, { w: 768, h: 1024 }]) {
      const l = tuneCompareLayout(v);
      const targets = [
        rect(l.onDisplay, cardWidth, cardHeight, 'on display'),
        rect(l.otherTune, cardWidth, cardHeight, 'other tune'),
        disc(l.close, closeRadius + 14, 'close hit area'),
      ];
      const panel = rect(l.panel, width, height, 'panel');
      check(v, targets, [], `${v.w}×${v.h}`);
      expect(panel.x0).toBeGreaterThanOrEqual(0);
      expect(panel.x1).toBeLessThanOrEqual(v.w);
      expect(panel.y0).toBeGreaterThanOrEqual(0);
      expect(panel.y1).toBeLessThanOrEqual(v.h);
      for (const b of targets) {
        expect(b.x0).toBeGreaterThan(panel.x0);
        expect(b.x1).toBeLessThan(panel.x1);
        expect(b.y0).toBeGreaterThanOrEqual(panel.y0);
        expect(b.y1).toBeLessThan(panel.y1);
      }
    }
  });

  it("gives each of the welcome bed's two taps at least 100 units, against the real plaque height", () => {
    expect(BED.w).toBeGreaterThanOrEqual(100);
    expect(BED.picture).toBeGreaterThanOrEqual(100);
    expect(BED.h - BED.picture).toBeGreaterThanOrEqual(100);
    // The layout mirrors the plaque's height without importing Pixi; this pins the two together.
    const l = playLayout(VIEWS[0]);
    expect(l.bed.y).toBe(Math.round((l.plaque.y + PLAQUE.h / 2 + l.basket.y - BASKET.h / 2) / 2));
  });

  it("gives each kept creation's bring-back and take-down buttons 100 units, side by side, against the real board height", () => {
    expect(CREATION_BUTTON.r * 2).toBeGreaterThanOrEqual(100);
    expect(CREATION_BUTTON.apart * 2).toBeGreaterThanOrEqual(CREATION_BUTTON.r * 2);
    const l = playLayout(VIEWS[0]);
    expect(l.pictureButtons.y).toBe(l.board.y - BOARD.h / 2 - CREATION_BUTTON.gap - CREATION_BUTTON.r);
  });

  it('fits Back, Home, the ball, the picture, the tune and their buttons, the basket and the books apart, with Back and Home at least 120 apart', () => {
    expect(HOME_BUTTON.x - BACK.x).toBeGreaterThanOrEqual(120);
    for (const v of WITH_UPRIGHT) {
      const l = playLayout(v);
      const where = `${v.w}×${v.h}`;
      const buttons = [
        disc(l.back, CORNER_RADIUS, 'back'),
        disc(l.home, CORNER_RADIUS, 'home'),
        rect(l.board, BOARD.w, BOARD.h, 'board'),
        rect(l.plaque, PLAQUE.w, PLAQUE.h, 'plaque'),
        // Both of each creation's buttons, as when an earlier one waits and this one can come down.
        ...[-1, 1].flatMap((side) => [
          disc(
            { x: l.pictureButtons.x + side * CREATION_BUTTON.apart, y: l.pictureButtons.y },
            CREATION_BUTTON.r,
            'picture button',
          ),
          disc(
            { x: l.tuneButtons.x + side * CREATION_BUTTON.apart, y: l.tuneButtons.y },
            CREATION_BUTTON.r,
            'tune button',
          ),
        ]),
        rect(l.basket, BASKET.w, BASKET.h, 'basket'),
        rect(l.books, BASKET.w, BASKET.h, 'books'),
        rect(l.lamp, LAMP_W, LAMP_W, 'lamp'),
        ...bedParts(l.bed),
      ];
      check(v, [...buttons, body(l.stage), disc(l.ball, BALL_RADIUS, 'ball')], [floorBox(l.floor)], where);
      for (const b of buttons)
        expect(overlap(b, floorBox(l.floor)), `the ball can land on ${b.what}, ${where}`).toBe(false);
      expect(l.floor.x1, where).toBeGreaterThan(l.floor.x0 + 200);
      expect(l.stage.y, where).toBeGreaterThan(l.backdrop.floorTop);
      expect(l.floor.y0, where).toBeGreaterThan(l.backdrop.floorTop);
    }
  });
});

describe('the Explore picker layout', () => {
  it('fits one to eleven 150-unit cards and Back apart, clear of the guide and link corners', () => {
    expect(EXPLORE_CARD).toBeGreaterThanOrEqual(150);
    // A card's name sits under it, inside this much.
    const NAME = 50;
    for (const v of WITH_UPRIGHT) {
      for (let n = 1; n <= EXPLORE_MAX; n++) {
        const l = exploreLayout(v, n);
        const where = `${v.w}×${v.h}, ${n} cards`;
        const cards = l.cards.map((c, i) => ({
          ...rect(c, EXPLORE_CARD, EXPLORE_CARD, `card ${i}`),
          y1: c.y + EXPLORE_CARD / 2 + NAME,
        }));
        check(v, [disc(l.back, CORNER_RADIUS, 'back'), ...cards], [], where);
        const link: Box = { x0: v.w - LINK_CORNER.w, y0: 0, x1: v.w, y1: LINK_CORNER.h, what: 'link corner' };
        for (const c of cards) expect(overlap(c, link), `${c.what} under the link, ${where}`).toBe(false);
      }
    }
    expect(() => exploreLayout(VIEWS[0], EXPLORE_MAX + 1)).toThrow();
  });
});

describe('the Explore entries and pages layout (RW08)', () => {
  it('fits one to five 150-unit cards with their names, Back, Home and both page arrows apart, clear of the corners', () => {
    expect(PAGE_ARROW_RADIUS * 2).toBeGreaterThanOrEqual(120);
    const NAME = 50;
    for (const v of WITH_UPRIGHT) {
      for (let n = 1; n <= 5; n++) {
        const l = exploreGridLayout(v, n);
        const where = `${v.w}×${v.h}, ${n} cards`;
        const cards = l.cards.map((c, i) => ({
          ...rect(c, EXPLORE_CARD, EXPLORE_CARD, `card ${i}`),
          y1: c.y + EXPLORE_CARD / 2 + NAME,
        }));
        check(
          v,
          [
            disc(l.back, CORNER_RADIUS, 'back'),
            disc(l.home, CORNER_RADIUS, 'home'),
            ...cards,
            disc(l.prev, PAGE_ARROW_RADIUS, 'prev'),
            disc(l.next, PAGE_ARROW_RADIUS, 'next'),
          ],
          [],
          where,
        );
        const link: Box = { x0: v.w - LINK_CORNER.w, y0: 0, x1: v.w, y1: LINK_CORNER.h, what: 'link corner' };
        for (const c of cards) expect(overlap(c, link), `${c.what} under the link, ${where}`).toBe(false);
        if (n === 4) expect(new Set(l.cards.map((c) => c.y)).size, where).toBe(v.h > v.w ? 2 : 1);
        if (n === 5) expect(new Set(l.cards.map((c) => c.y)).size, where).toBe(v.h > v.w ? 3 : 2);
      }
    }
    expect(() => exploreGridLayout(VIEWS[0], 6)).toThrow();
  });

  it("fits the last place's postcard above the cards without shrinking a target (RW14 slice 8)", () => {
    expect(EXPLORE_POSTCARD.w).toBeGreaterThan(EXPLORE_CARD);
    expect(EXPLORE_POSTCARD.h).toBeGreaterThan(EXPLORE_CARD);
    const NAME = 50;
    for (const v of WITH_UPRIGHT) {
      expect(exploreGridLayout(v, 4).postcard, `${v.w}×${v.h}`).toBeNull();
      for (let n = 1; n <= 5; n++) {
        const l = exploreGridLayout(v, n, true);
        const where = `${v.w}×${v.h}, ${n} cards and the postcard`;
        const cards = l.cards.map((c, i) => ({
          ...rect(c, EXPLORE_CARD, EXPLORE_CARD, `card ${i}`),
          y1: c.y + EXPLORE_CARD / 2 + NAME,
        }));
        const post = {
          ...rect(l.postcard!, EXPLORE_POSTCARD.w, EXPLORE_POSTCARD.h, 'postcard'),
          y1: l.postcard!.y + EXPLORE_POSTCARD.h / 2 + NAME,
        };
        // Five cards are Explore's own entries, the one page the postcard shows on; it has no page arrows.
        const arrows =
          n <= 4 ? [disc(l.prev, PAGE_ARROW_RADIUS, 'prev'), disc(l.next, PAGE_ARROW_RADIUS, 'next')] : [];
        check(
          v,
          [
            disc(l.back, CORNER_RADIUS, 'back'),
            disc(l.home, CORNER_RADIUS, 'home'),
            post,
            ...cards,
            ...arrows,
          ],
          [],
          where,
        );
        const link: Box = { x0: v.w - LINK_CORNER.w, y0: 0, x1: v.w, y1: LINK_CORNER.h, what: 'link corner' };
        for (const c of [post, ...cards])
          expect(overlap(c, link), `${c.what} under the link, ${where}`).toBe(false);
        // The cards keep their own layout's rows: the postcard only moves them down.
        expect(new Set(l.cards.map((c) => c.y)).size, where).toBe(
          new Set(exploreGridLayout(v, n).cards.map((c) => c.y)).size,
        );
      }
    }
  });
});

describe('the welcome project page layout', () => {
  it('fits Back, Home, the newcomer and every step card with its Play arrow apart, clear of the corners', () => {
    expect(PROJECT_CARD).toBeGreaterThanOrEqual(150);
    expect(PROJECT_PLAY_RADIUS * 2).toBeGreaterThanOrEqual(120);
    for (const v of WITH_UPRIGHT) {
      for (const n of [2, 3]) {
        const l = projectLayout(v, n);
        const where = `${v.w}×${v.h}, ${n} cards`;
        const targets = [
          disc(l.back, CORNER_RADIUS, 'back'),
          disc(l.home, CORNER_RADIUS, 'home'),
          disc(l.basket, NEWCOMER_REACH, 'newcomer'),
          ...l.cards.map((c, i) => rect(c, PROJECT_CARD, PROJECT_CARD, `card ${i}`)),
          ...l.plays.map((p, i) => disc(p, PROJECT_PLAY_RADIUS, `play ${i}`)),
        ];
        check(v, targets, [], where);
        const link: Box = { x0: v.w - LINK_CORNER.w, y0: 0, x1: v.w, y1: LINK_CORNER.h, what: 'link corner' };
        for (const t of targets.slice(2))
          expect(overlap(t, link), `${t.what} under the link, ${where}`).toBe(false);
      }
    }
  });
});

describe('the welcome ending layout (RW07 slice 3)', () => {
  it('fits Back, Home, the newcomer, three 120-unit names and the arrow apart, with the picture, plates and companion clear of them', () => {
    expect(NAME_BUTTON.h).toBeGreaterThanOrEqual(120);
    for (const v of WITH_UPRIGHT) {
      const l = endingLayout(v);
      const where = `${v.w}×${v.h}`;
      const targets = [
        disc(l.back, CORNER_RADIUS, 'back'),
        disc(l.home, CORNER_RADIUS, 'home'),
        // The basket's touch, as the page sets it: centred 40 above the basket.
        disc({ x: l.basket.x, y: l.basket.y - 40 }, NEWCOMER_REACH, 'newcomer'),
        ...l.names.map((n, i) => rect(n, NAME_BUTTON.w, NAME_BUTTON.h, `name ${i}`)),
        disc(l.arrow, PROJECT_PLAY_RADIUS, 'arrow'),
      ];
      const art = [
        rect(l.picture, BOARD.w * ENDING_PICTURE, BOARD.h * ENDING_PICTURE, 'picture'),
        rect(l.plates, ENDING_PLATES.w, ENDING_PLATES.h, 'plates'),
        body(l.companion),
      ];
      check(v, targets, art, where);
      for (const a of art)
        for (const t of targets) {
          // The picture hangs over the basket, inside the newcomer's touch: it takes no touches of its own.
          if (a.what === 'picture' && t.what === 'newcomer') continue;
          expect(overlap(a, t), `${a.what} over ${t.what}, ${where}`).toBe(false);
        }
      expect(overlap(art[1], art[2]), `plates and companion, ${where}`).toBe(false);
      const link: Box = { x0: v.w - LINK_CORNER.w, y0: 0, x1: v.w, y1: LINK_CORNER.h, what: 'link corner' };
      for (const t of targets.slice(3))
        expect(overlap(t, link), `${t.what} under the link, ${where}`).toBe(false);
    }
  });
});

describe("Home's yard (2026-11-28)", () => {
  type Rect = { x0: number; x1: number; y0: number; y1: number };
  const boxOf = (at: YardSpot, size: { w: number; h: number }): Rect => ({
    x0: at.x - (size.w * at.scale) / 2,
    x1: at.x + (size.w * at.scale) / 2,
    y0: at.y - size.h * at.scale,
    y1: at.y + 44,
  });
  const overlap = (a: Rect, b: Rect) =>
    Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) *
    Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const area = (a: Rect) => (a.x1 - a.x0) * (a.y1 - a.y0);

  it('keeps every name pill on an upright phone clear of her friend, the basket and the flowers (the yard phone pass)', () => {
    // Her friend at scale 1 is about 280 × 270 units, feet at the stage; a pill is at least 140 × 44 under its thing's foot.
    const friend = (st: { x: number; y: number; scale: number }): Rect => ({
      x0: st.x - 140 * st.scale,
      x1: st.x + 140 * st.scale,
      y0: st.y - 270 * st.scale,
      y1: st.y,
    });
    const pill = (at: YardSpot): Rect => ({
      x0: at.x - 70,
      x1: at.x + 70,
      y0: at.y + 26 * at.scale,
      y1: at.y + 26 * at.scale + 44,
    });
    const art = (at: YardSpot, size: { w: number; h: number }): Rect => ({
      x0: at.x - (size.w * at.scale) / 2,
      x1: at.x + (size.w * at.scale) / 2,
      y0: at.y - size.h * at.scale,
      y1: at.y,
    });
    for (const [name, v] of Object.entries(UPRIGHT_SCREENS))
      for (const [young, project] of [
        [true, false],
        [false, false],
        [false, true],
      ]) {
        const l = yardLayout(v, young, project);
        const named = [l.treehouse, l.blanket, l.basket].filter((s): s is YardSpot => !!s);
        const covers: [YardSpot | null, Rect][] = [
          [null, friend(l.stage)],
          [l.flowers, art(l.flowers, YARD_SIZE.flowers)],
        ];
        if (l.basket) covers.push([l.basket, art(l.basket, YARD_SIZE.basket)]);
        for (const at of named)
          for (const [of, box] of covers) {
            if (of === at) continue;
            const p = pill(at);
            expect(
              overlap(p, box) / area(p),
              `${name} young=${young} project=${project}: pill at ${at.x},${at.y}`,
            ).toBeLessThan(0.1);
          }
      }
  });

  it("stands the folded map beside Players, its name clear of Players' name and both below the kite", () => {
    expect(nameWidth(HOME_NAMES.map)).toBeLessThanOrEqual(HOME_NAME_W.who);
    for (const v of WITH_UPRIGHT)
      for (const young of [true, false]) {
        const l = yardLayout(v, young, false);
        const pill = (x: number) => ({ x0: x - HOME_NAME_W.who / 2, x1: x + HOME_NAME_W.who / 2 });
        expect(pill(l.map.x).x0, `${v.w}x${v.h}`).toBeGreaterThan(pill(l.who.x).x1);
        expect(l.map.x - l.who.x, `${v.w}x${v.h}`).toBeGreaterThanOrEqual(2 * CORNER_RADIUS);
        // The kite's box (its string and name hang under it) starts below the corner buttons' names.
        const kiteTop = l.kite.y - YARD_SIZE.kite.h * l.kite.scale;
        const kiteLeft = l.kite.x - (YARD_SIZE.kite.w * l.kite.scale) / 2;
        expect(
          kiteTop > l.map.y + nameBelow(CORNER_RADIUS) + PILL.h / 2 ||
            kiteLeft > l.map.x + HOME_NAME_W.who / 2,
          `${v.w}x${v.h}`,
        ).toBe(true);
      }
  });

  it('stands every way out on screen, at least 100 units to touch, clear of the corners and mostly clear of each other', () => {
    for (const v of [
      ...WITH_UPRIGHT,
      computeView(768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }, true),
    ]) {
      for (const [young, project] of [
        [true, false],
        [false, false],
        [false, true],
      ]) {
        const l = yardLayout(v, young, project);
        const ways = (
          [
            ['board', l.board],
            ['arcade', l.arcade],
            ['pathLeft', l.pathLeft],
            ['pathRight', l.pathRight],
            ['blanket', l.blanket],
            ['basket', l.basket],
            ['lodge', l.lodge],
            ['kite', l.kite],
          ] as const
        )
          .filter((w): w is [(typeof w)[0], YardSpot] => !!w[1])
          .map(([k, at]) => ({
            k,
            box: boxOf(at, YARD_SIZE[k === 'pathLeft' || k === 'pathRight' ? 'path' : k]),
          }));
        const tree = boxOf(l.treehouse, YARD_SIZE.treehouse);
        expect(tree.x0 + (tree.x1 - tree.x0) / 2, 'treehouse centre').toBeGreaterThan(0);
        if (young) expect(l.blanket).toBeNull();
        for (const { k, box } of ways) {
          const at = `${k} at ${v.w}x${v.h}`;
          expect(Math.min(box.x1 - box.x0, box.y1 - box.y0), at).toBeGreaterThanOrEqual(100);
          expect(box.x0, at).toBeGreaterThanOrEqual(-1);
          expect(box.x1, at).toBeLessThanOrEqual(v.w + 1);
          expect(box.y1, at).toBeLessThanOrEqual(v.h + 1);
          // Who's playing (top left) and the gear (top right) keep their corners.
          expect(overlap(box, { x0: 0, y0: 0, x1: 2 * BACK.x + 20, y1: 2 * BACK.y + 40 }), at).toBe(0);
          expect(overlap(box, { x0: v.w - GEAR_CORNER.w, y0: 0, x1: v.w, y1: GEAR_CORNER.h }), at).toBe(0);
          for (const other of ways)
            if (other.k !== k)
              expect(
                overlap(box, other.box) / Math.min(area(box), area(other.box)),
                `${at} vs ${other.k}`,
              ).toBeLessThan(0.25);
        }
      }
    }
  });
});
