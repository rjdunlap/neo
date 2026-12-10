import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { BALL_R, GOAL_R, SEG_R, type Point } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function marbleArt(color: ColorName = 'red'): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, BALL_R)
      .fill(swatch[color].fill)
      .stroke({ width: 4, color: swatch[color].line })
      .circle(-6, -7, 6)
      .fill({ color: 0xffffff, alpha: 0.7 }),
  );
  return c;
}

/** The star balloon; level 4 rings each one in its own marble's colour. */
export function balloonArt(ring?: ColorName): Container {
  const c = new Container();
  const ribbon = new Graphics().moveTo(0, GOAL_R - 8).quadraticCurveTo(14, GOAL_R + 24, -4, GOAL_R + 50);
  ribbon.stroke({ width: 4, color: swatch.purple.line });
  const body = new Graphics()
    .circle(0, 0, GOAL_R)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.yellow.line })
    .poly(starPoints(26, 11))
    .fill(swatch.orange.fill)
    .stroke({ width: 3, color: swatch.orange.line });
  c.addChild(ribbon, body);
  if (ring)
    c.addChild(
      new Graphics()
        .circle(0, 0, GOAL_R + 7)
        .stroke({ width: 10, color: swatch[ring].fill })
        .circle(0, 0, GOAL_R + 12)
        .stroke({ width: 3, color: swatch[ring].line }),
    );
  return c;
}

export function rampLine(g: Graphics, pts: Point[], color: ColorName, alpha = 1) {
  if (pts.length < 2) return;
  g.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
  g.stroke({ width: SEG_R * 2 + 4, color: swatch[color].line, cap: 'round', join: 'round', alpha });
  g.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
  g.stroke({ width: SEG_R * 2 - 2, color: swatch[color].fill, cap: 'round', join: 'round', alpha });
}
