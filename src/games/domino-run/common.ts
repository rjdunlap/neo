import { Container, Graphics } from 'pixi.js';
import { swatch, wood, type Swatch } from '../../art/palette';
import { DOMINO_H, DOMINO_W, type EndLook } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const ink2 = 0x5e3d28;
export const LINE_COLORS: Swatch[] = [
  swatch.blue,
  swatch.red,
  swatch.purple,
  swatch.orange,
  swatch.teal,
  swatch.pink,
];

/** A domino standing on (0, 0), its bottom middle: dots show its size (1, 2 or 3), so height is never the only cue. */
export function dominoArt(size: number, color: Swatch, paw = false): Graphics {
  const h = DOMINO_H[size],
    w = DOMINO_W + (size - 1) * 6;
  const g = new Graphics()
    .roundRect(-w / 2, -h, w, h, 9)
    .fill(color.fill)
    .stroke({ width: 4, color: color.line });
  g.roundRect(-w / 2 + 6, -h + 6, 6, h - 12, 3).fill({ color: 0xffffff, alpha: 0.3 });
  if (paw) {
    g.circle(0, -h / 2 + 6, 8).fill(0xffffff);
    for (const [x, y] of [
      [-8, -10],
      [0, -14],
      [8, -10],
    ])
      g.circle(x, -h / 2 + y, 3.5).fill(0xffffff);
  } else {
    for (let k = 0; k < size; k++)
      g.circle(0, -h + (h * (k + 1)) / (size + 1), 5.5)
        .fill(0xffffff)
        .stroke({ width: 2, color: color.line });
  }
  return g;
}

/**
 * An end standing on (0, 0): the bell on its post, a shell wind chime, a toy boat with its horn, the big gong in its
 * frame or a big beach drum. The part that swings or rocks when it rings is always the second child.
 */
export function endArt(look: EndLook): Container {
  const c = new Container();
  const swing = new Container();
  if (look === 'bell' || look === 'chime') {
    const post = new Graphics()
      .rect(-5, -150, 10, 150)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line })
      .roundRect(-30, -156, 60, 12, 5)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line });
    const hang = new Graphics();
    if (look === 'bell') {
      hang
        .moveTo(-28, 0)
        .bezierCurveTo(-26, -14, -22, -44, 0, -46)
        .bezierCurveTo(22, -44, 26, -14, 28, 0)
        .closePath()
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line, join: 'round' })
        .circle(0, 4, 7)
        .fill(swatch.yellow.line);
      hang.position.set(0, 46);
    } else {
      // A scallop shell with three tubes hanging under it.
      for (const [x, len] of [
        [-16, 44],
        [0, 56],
        [16, 40],
      ]) {
        hang
          .moveTo(x, 10)
          .lineTo(x, 22)
          .stroke({ width: 2, color: swatch.white.line })
          .roundRect(x - 5, 22, 10, len, 4)
          .fill(swatch.teal.light)
          .stroke({ width: 3, color: swatch.teal.line });
      }
      hang
        .moveTo(-26, 12)
        .bezierCurveTo(-26, -8, -12, -18, 0, -18)
        .bezierCurveTo(12, -18, 26, -8, 26, 12)
        .closePath()
        .fill(swatch.pink.light)
        .stroke({ width: 3, color: swatch.pink.line, join: 'round' });
      for (const x of [-12, 0, 12])
        hang.moveTo(0, 10).lineTo(x, -14).stroke({ width: 2, color: swatch.pink.line });
      hang.position.set(0, 24);
    }
    swing.addChild(hang);
    swing.position.set(0, -144);
    c.addChild(post, swing);
  } else if (look === 'horn') {
    // A toy boat on the sand; it rocks when the horn sounds. Its funnel is the horn.
    const shadow = new Graphics().ellipse(0, 0, 50, 7).fill({ color: wood.line, alpha: 0.25 });
    const boat = new Graphics()
      .moveTo(-52, -40)
      .lineTo(52, -40)
      .lineTo(38, 0)
      .lineTo(-38, 0)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line, join: 'round' })
      .rect(-46, -30, 92, 8)
      .fill(swatch.white.fill)
      .roundRect(-30, -78, 46, 38, 6)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: swatch.white.line })
      .circle(-16, -60, 6)
      .fill(swatch.blue.light)
      .stroke({ width: 2, color: swatch.blue.line })
      .circle(2, -60, 6)
      .fill(swatch.blue.light)
      .stroke({ width: 2, color: swatch.blue.line })
      .moveTo(8, -76)
      .lineTo(22, -108)
      .lineTo(36, -112)
      .lineTo(32, -96)
      .lineTo(18, -76)
      .closePath()
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line, join: 'round' });
    c.addChild(shadow, swing);
    swing.addChild(boat);
  } else if (look === 'gong') {
    const frame = new Graphics()
      .rect(-62, -168, 10, 168)
      .rect(52, -168, 10, 168)
      .fill(wood.fill)
      .roundRect(-66, -176, 132, 14, 6)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line });
    const gong = new Graphics()
      .moveTo(-20, 0)
      .lineTo(-10, 22)
      .moveTo(20, 0)
      .lineTo(10, 22)
      .stroke({ width: 3, color: ink2 })
      .circle(0, 72, 50)
      .fill(swatch.orange.fill)
      .stroke({ width: 5, color: swatch.orange.line })
      .circle(0, 72, 18)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.orange.line });
    for (const [x, y] of [
      [-30, 50],
      [30, 50],
      [-30, 94],
      [30, 94],
    ])
      gong.circle(x, y, 5).fill(0xffffff);
    swing.addChild(gong);
    swing.position.set(0, -164);
    c.addChild(frame, swing);
  } else {
    // A big beach drum on short legs; it jumps when the giant hits it.
    const legs = new Graphics()
      .moveTo(-44, 0)
      .lineTo(-34, -40)
      .moveTo(44, 0)
      .lineTo(34, -40)
      .stroke({ width: 8, color: wood.line, cap: 'round' });
    const drum = new Graphics()
      .rect(-56, -110, 112, 100)
      .fill(swatch.teal.fill)
      .stroke({ width: 4, color: swatch.teal.line })
      .ellipse(0, -10, 56, 12)
      .fill(swatch.teal.fill)
      .stroke({ width: 4, color: swatch.teal.line })
      .ellipse(0, -110, 56, 14)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line });
    for (const x of [-56, -18, 18, 56])
      drum
        .moveTo(x, -104)
        .lineTo(x + (x < 0 ? 18 : -18), -16)
        .stroke({ width: 3, color: swatch.white.fill });
    drum.position.set(0, -30);
    swing.addChild(drum);
    c.addChild(legs, swing);
  }
  return c;
}
