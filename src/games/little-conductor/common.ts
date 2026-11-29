import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import type { PaceId } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const line = (color: number, width = 6) => ({
  width,
  color,
  cap: 'round' as const,
  join: 'round' as const,
});

/** The pace pictures: the same turtle and bunny Sound Garden uses for slow and fast. */
export function paceArt(pace: PaceId): Container {
  const c = new Container();
  if (pace === 'rabbit') {
    const b = new Critter(CRITTERS.bunny);
    b.scale.set(0.42);
    b.y = 50;
    c.addChild(b);
    return c;
  }
  const g = new Graphics();
  for (const x of [-46, 46])
    g.ellipse(x, 40, 16, 12).fill(swatch.green.light).stroke(line(swatch.green.line, 4));
  g.ellipse(70, 10, 24, 20)
    .fill(swatch.green.light)
    .stroke(line(swatch.green.line, 4))
    .circle(78, 4, 5)
    .fill(ink);
  g.moveTo(-70, 34)
    .bezierCurveTo(-70, -60, 70, -60, 70, 34)
    .closePath()
    .fill(swatch.brown.fill)
    .stroke(line(swatch.brown.line));
  for (const [x, y] of [
    [-30, 0],
    [0, -24],
    [30, 0],
    [0, 18],
  ])
    g.circle(x, y, 14).fill(swatch.brown.light);
  g.scale.set(0.8);
  g.y = -6;
  c.addChild(g);
  return c;
}

export type Voice = 'marimba' | 'pluck' | 'drum';
export const VOICES: Voice[] = ['marimba', 'pluck', 'drum'];

/** A friend's instrument, held in front of them: it flashes on the beats it plays. */
export function prop(voice: Voice): Graphics {
  const g = new Graphics();
  if (voice === 'marimba') {
    g.roundRect(-70, 10, 140, 18, 6).fill(wood.fill).stroke(line(wood.line, 4));
    const bars = [swatch.red, swatch.orange, swatch.yellow, swatch.green, swatch.blue];
    bars.forEach((b, i) =>
      g
        .roundRect(-64 + i * 26, -26 + i * 4, 22, 40 - i * 4, 5)
        .fill(b.fill)
        .stroke(line(b.line, 3)),
    );
  } else if (voice === 'pluck') {
    g.ellipse(-14, 8, 34, 28)
      .fill(swatch.orange.fill)
      .stroke(line(swatch.orange.line, 4))
      .circle(-14, 8, 9)
      .fill(swatch.orange.line);
    g.roundRect(16, -6, 64, 12, 4).fill(wood.fill).stroke(line(wood.line, 3));
    g.moveTo(-40, 8).lineTo(78, 0).stroke({ width: 2, color: ink });
  } else {
    g.roundRect(-40, -10, 80, 50, 12).fill(swatch.red.fill).stroke(line(swatch.red.line, 4));
    g.ellipse(0, -10, 40, 12).fill(0xfff4e3).stroke(line(swatch.red.line, 4));
  }
  return g;
}
