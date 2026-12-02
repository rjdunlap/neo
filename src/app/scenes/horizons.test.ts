import { Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { computeView } from '../../engine/view';
import { LANDS } from '../../content/lands';
import { UPRIGHT_SCREENS } from '../../games/upright-check';
import { drawHorizon } from './horizons';

describe("a place's far view", () => {
  it('stays in the sky between the corner buttons and the ground, and is left out where the sky is short', () => {
    const views = [
      ...Object.values(UPRIGHT_SCREENS),
      computeView(768, 1024),
      computeView(1024, 768),
      computeView(844, 390),
    ];
    for (const view of views)
      for (const land of LANDS) {
        const g = new Graphics();
        const ground = view.h * land.backdrop.horizon;
        if (!drawHorizon(g, land.id, view, ground)) continue;
        const b = g.getLocalBounds();
        const where = `${land.id} ${view.w}x${view.h}`;
        expect(b.y, where).toBeGreaterThanOrEqual(110);
        expect(b.y + b.height, where).toBeLessThanOrEqual(ground - 30);
      }
  });
});
