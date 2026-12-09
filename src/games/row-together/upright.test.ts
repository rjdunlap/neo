import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import {
  ARROW_HIT,
  BERTH_X,
  BOARD,
  CARD_RATIO,
  CRATE,
  LEAF_RADIUS,
  LILY_TRIPS,
  PAD_SIZE,
  riverLayout,
  SCENE_H,
  SCENE_W,
  SIGN,
} from './logic';

const views = {
  ...UPRIGHT_VIEWS,
  shortCaptioned: captionPlace(computeView(390, 625, NO_INSETS, true), true).game,
  landscape: computeView(1024, 768),
  rotatedCaptioned: captionPlace(computeView(844, 390), true).game,
};

describe.each(Object.entries(views))('Row Together layout on %s', (_, view) => {
  it('fits the unscaled oars, the whole river and the shell controls', () => {
    const layout = riverLayout(view);
    const sceneW = SCENE_W * layout.scale;
    const sceneH = SCENE_H * layout.scale;
    expect(layout.scale).toBeGreaterThanOrEqual(0.7);
    expect(PAD_SIZE).toBe(200);
    expect(
      uprightProblems(
        view,
        [
          square('left oar', layout.pads.left, PAD_SIZE),
          square('right oar', layout.pads.right, PAD_SIZE),
          { what: 'river scene', x: layout.x + sceneW / 2, y: layout.y + sceneH / 2, w: sceneW, h: sceneH },
        ],
        PAD_SIZE,
      ),
    ).toEqual([]);
    expect(layout.pads.left.x).toBeLessThan(view.w / 2);
  });

  it('keeps level 4’s dock arrow and every lily pad in the river, clear of the oars and the shell', () => {
    const layout = riverLayout(view);
    const arrow = square('dock arrow', layout.arrow, ARROW_HIT * layout.scale);
    expect(uprightProblems(view, [arrow], 100)).toEqual([]);
    expect(
      uprightProblems(
        view,
        [
          arrow,
          square('left oar', layout.pads.left, PAD_SIZE),
          square('right oar', layout.pads.right, PAD_SIZE),
        ],
        100,
      ),
    ).toEqual([]);
    // The arrow's drawn circle (124 units) stays inside the river, above the start dock.
    const sceneY = (layout.arrow.y - layout.y) / layout.scale;
    expect(sceneY + 62).toBeLessThan(610);
    for (const { pad } of LILY_TRIPS) {
      const x = SCENE_W / 2 + pad!.x;
      expect(x - LEAF_RADIUS).toBeGreaterThan(42);
      expect(x + LEAF_RADIUS).toBeLessThan(SCENE_W - 42);
    }
    expect(layout.pads.right.x).toBeGreaterThan(view.w / 2);
  });

  it('keeps level 5’s picture board and both jetty signs inside the river scene, readable and clear of each other', () => {
    const layout = riverLayout(view);
    const card = (what: string, x: number, y: number, size: number) => ({
      what,
      x: layout.x + x * layout.scale,
      y: layout.y + y * layout.scale,
      w: size * layout.scale,
      h: size * CARD_RATIO * layout.scale,
    });
    const cards = [
      card('picture board', BOARD.x, BOARD.y, BOARD.size),
      card('left sign', SCENE_W / 2 - BERTH_X - SIGN.dx, SIGN.y, SIGN.size),
      card('right sign', SCENE_W / 2 + BERTH_X + SIGN.dx, SIGN.y, SIGN.size),
    ];
    for (const c of cards) {
      expect(c.y - c.h / 2, c.what).toBeGreaterThanOrEqual(layout.y);
      expect(c.x - c.w / 2, c.what).toBeGreaterThanOrEqual(layout.x);
      expect(c.x + c.w / 2, c.what).toBeLessThanOrEqual(layout.x + SCENE_W * layout.scale);
      // Pictures, not tap targets: at least 70 view units across at the smallest scale.
      expect(c.w, c.what).toBeGreaterThanOrEqual(70);
    }
    expect(
      uprightProblems(
        view,
        [
          ...cards,
          square('left oar', layout.pads.left, PAD_SIZE),
          square('right oar', layout.pads.right, PAD_SIZE),
        ],
        70,
      ),
    ).toEqual([]);
  });

  it('keeps level 6’s order card, slot row, load tag, crates and dock arrow in the river, apart and readable', () => {
    const layout = riverLayout(view);
    const box = (what: string, x: number, y: number, w: number, h: number) => ({
      what,
      x: layout.x + x * layout.scale,
      y: layout.y + y * layout.scale,
      w: w * layout.scale,
      h: h * layout.scale,
    });
    // Scene positions from game.ts: order card (188, 74), slot row from (364, 34) at 18 slots plus two extras,
    // the load tag on the raft at the start dock, and the crates at river (±180, 360).
    const items = [
      box('order card', SCENE_W / 2 - 112, 74, 110, 116),
      box('slot row', SCENE_W / 2 + 64 + 45, 34 + 48, 112, 120),
      box('load tag', SCENE_W / 2 - 50, 600 - 6 - 10, 100, 104),
      box('left crate', SCENE_W / 2 - CRATE.x, 600 - CRATE.y, CRATE.size, CRATE.size * 1.18),
      box('right crate', SCENE_W / 2 + CRATE.x, 600 - CRATE.y, CRATE.size, CRATE.size * 1.18),
    ];
    for (const c of items) {
      expect(c.y - c.h / 2, c.what).toBeGreaterThanOrEqual(layout.y);
      expect(c.y + c.h / 2, c.what).toBeLessThanOrEqual(layout.y + SCENE_H * layout.scale);
      expect(c.x - c.w / 2, c.what).toBeGreaterThanOrEqual(layout.x);
      expect(c.x + c.w / 2, c.what).toBeLessThanOrEqual(layout.x + SCENE_W * layout.scale);
    }
    // Numerals are 84 units in the font: at least 40 view units of digit (0.7 of the size) at this scale.
    expect(84 * 0.7 * layout.scale).toBeGreaterThanOrEqual(40);
    // Apple dots and slots (16–18 units) stay at least 10 view units across.
    expect(16 * layout.scale).toBeGreaterThanOrEqual(10);
    expect(
      uprightProblems(
        view,
        [
          ...items,
          square('dock arrow', layout.arrow, 124 * layout.scale),
          square('left oar', layout.pads.left, PAD_SIZE),
          square('right oar', layout.pads.right, PAD_SIZE),
        ],
        40,
      ),
    ).toEqual([]);
  });
});

it('keeps a 101.6 CSS pixel target on the 390 × 844 phone', () => {
  expect(thumbPx(PAD_SIZE)).toBe(101.6);
});
