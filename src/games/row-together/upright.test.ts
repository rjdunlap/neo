import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { PAD_SIZE, riverLayout, SCENE_H, SCENE_W } from './logic';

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
    expect(layout.pads.right.x).toBeGreaterThan(view.w / 2);
  });
});

it('keeps a 101.6 CSS pixel target on the 390 × 844 phone', () => {
  expect(thumbPx(PAD_SIZE)).toBe(101.6);
});
