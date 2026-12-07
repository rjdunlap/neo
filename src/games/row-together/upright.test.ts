import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { ARROW_HIT, LEAF_RADIUS, LILY_TRIPS, PAD_SIZE, riverLayout, SCENE_H, SCENE_W } from './logic';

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
});

it('keeps a 101.6 CSS pixel target on the 390 × 844 phone', () => {
  expect(thumbPx(PAD_SIZE)).toBe(101.6);
});
