import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../art/critter';
import { cream, ink, swatch, type ColorName } from '../art/palette';
import { musicNote, shapePath, type ShapeKind } from '../art/shapes';
import type { HubIcon } from './types';

export class WigglyIcon extends Container implements HubIcon {
  private clock = 0;
  constructor(art: Container) {
    super();
    this.addChild(art);
  }
  update(dt: number) {
    this.clock += dt;
    this.rotation = Math.sin(this.clock * 1.6) * 0.025;
  }
}

export function tile(w: number, h = w, color: ColorName = 'white'): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2 + 5, w, h, 18)
    .fill(swatch[color].line)
    .roundRect(-w / 2, -h / 2, w, h, 18)
    .fill(swatch[color].fill)
    .stroke({ width: 4, color: swatch[color].line });
}

export function symbol(kind: 'shape' | 'animal' | 'bell', index: number, size: number): Container {
  if (kind === 'animal') {
    const names = ['cat', 'cow', 'duck'] as const;
    const c = new Critter(CRITTERS[names[index % 3]]);
    c.alive = false;
    c.scale.set(size / 150);
    c.y = size * 0.8;
    return c;
  }
  if (kind === 'bell') {
    const g = new Graphics()
      .poly([
        -size * 0.65,
        size * 0.35,
        -size * 0.5,
        -size * 0.4,
        0,
        -size * 0.7,
        size * 0.5,
        -size * 0.4,
        size * 0.65,
        size * 0.35,
      ])
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
    g.circle(0, size * 0.55, size * 0.16).fill(swatch.orange.fill);
    return g;
  }
  const colors: ColorName[] = ['red', 'blue', 'yellow'];
  const shapes: ShapeKind[] = ['circle', 'triangle', 'square'];
  const sw = swatch[colors[index % 3]];
  return shapePath(new Graphics(), shapes[index % 3], size)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line });
}

export function trainArt(): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-100, -90, 100, 65, 12)
    .fill(swatch.teal.fill)
    .stroke({ width: 5, color: swatch.teal.line })
    .roundRect(-60, -140, 60, 55, 10)
    .fill(swatch.teal.fill)
    .stroke({ width: 5, color: swatch.teal.line })
    .rect(-48, -130, 35, 28)
    .fill(cream)
    .rect(-88, -118, 18, 30)
    .fill(swatch.orange.fill);
  for (let i = 0; i < 3; i++)
    g.roundRect(10 + i * 67, -84, 58, 58, 9)
      .fill([swatch.red.fill, swatch.blue.fill, swatch.yellow.fill][i])
      .stroke({ width: 4, color: ink });
  for (const x of [-78, -22, 25, 55, 92, 122, 159, 189])
    g.circle(x, -20, 13).fill(ink).circle(x, -20, 5).fill(cream);
  c.addChild(g);
  c.pivot.x = 45;
  return c;
}

/**
 * Robot Path's wind-up toy robot, cut from paper: a boxy head with a dark face screen, bolt ears and a spring antenna, a
 * body with a chest panel and two buttons, little arms with mitten hands, and a tread on three wheels. Drawn around its
 * feet (the tread's bottom sits on y = 0) in a 100-unit box, so `size` is its width; it stands about 1.45 sizes tall.
 */
export function robotArt(size = 100): Container {
  const c = new Container();
  const t = swatch.teal;
  const screen = 0x2c4a54;
  const g = new Graphics()
    // Tread and wheels.
    .roundRect(-44, -24, 88, 22, 11)
    .fill(swatch.purple.fill)
    .stroke({ width: 4, color: swatch.purple.line });
  for (const x of [-26, 0, 26]) g.circle(x, -13, 7).fill(swatch.purple.line).circle(x, -13, 2.5).fill(cream);
  // Arms (behind the body) with mitten hands.
  for (const side of [-1, 1])
    g.poly([side * 34, -62, side * 52, -50, side * 50, -34, side * 40, -36, side * 41, -46, side * 30, -52])
      .fill(t.line)
      .circle(side * 46, -30, 9)
      .fill(swatch.yellow.fill);
  g
    // Neck, then body with its chest panel and buttons.
    .rect(-10, -70, 20, 10)
    .fill(t.line)
    .roundRect(-36, -64, 72, 42, 12)
    .fill(t.fill)
    .stroke({ width: 4, color: t.line })
    .roundRect(-22, -57, 44, 26, 6)
    .fill(cream)
    .circle(-9, -44, 5)
    .fill(swatch.red.fill)
    .circle(9, -44, 5)
    .fill(swatch.yellow.fill)
    // Bolt ears, then the head and its face screen.
    .roundRect(-55, -104, 12, 22, 5)
    .roundRect(43, -104, 12, 22, 5)
    .fill(swatch.yellow.fill)
    .roundRect(-46, -118, 92, 52, 16)
    .fill(t.fill)
    .stroke({ width: 4, color: t.line })
    .roundRect(-34, -110, 68, 36, 11)
    .fill(screen)
    .ellipse(-14, -94, 6, 8)
    .ellipse(14, -94, 6, 8)
    .fill(cream)
    .moveTo(-8, -83)
    .quadraticCurveTo(0, -77, 8, -83)
    .stroke({ width: 3, color: cream, cap: 'round' })
    // Spring antenna with its bead.
    .moveTo(0, -118)
    .lineTo(-5, -122)
    .lineTo(5, -127)
    .lineTo(-5, -132)
    .lineTo(0, -135)
    .stroke({ width: 4, color: t.line, cap: 'round', join: 'round' })
    .circle(0, -140, 8)
    .fill(swatch.yellow.fill);
  c.addChild(g);
  c.scale.set(size / 100);
  return c;
}

export function replayArt(): Graphics {
  return musicNote(new Graphics(), 42, ink);
}
