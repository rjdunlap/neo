import type { Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { strandPoints, type Anchor, type Strand } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function drawHair(g: Graphics, an: Anchor[], strands: Strand[], glow: number[] = [], glowAlpha = 1) {
  g.clear();
  strands.forEach((s, i) => {
    const pts = strandPoints(an[i], s);
    const sw = swatch[s.color];
    // A glowing strand's halo sits just under it, over the strands drawn before it, so it shows in a full head.
    const layers = glow.includes(i)
      ? ([
          [32, 0xffd23f, glowAlpha],
          [17, sw.line, 1],
          [11, sw.fill, 1],
        ] as const)
      : ([
          [17, sw.line, 1],
          [11, sw.fill, 1],
        ] as const);
    for (const [width, color, alpha] of layers) {
      g.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
    }
  });
}
