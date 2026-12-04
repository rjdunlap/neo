import { Container, Graphics } from 'pixi.js';
import { cream, ink, shadow, swatch, wood } from '../../art/palette';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { CARD_PICTURES, cardBody, SCENE_EXTRAS, SCENES, type CardMove, type Scene } from './logic';

// Pet Says' drawing, imported only by `game.ts` so it stays in the lazy chunk: the hand glow, Your turn!'s move cards,
// Opposite day's sign and the scene extras. None of it reads game state.

/** This hand's glow: a ring round a mitten, shown on the one hand the turn asks for. */
export const glowRing = () => {
  const g = new Graphics().circle(0, 0, 44).stroke({ width: 9, color: swatch.yellow.light, alpha: 0.95 });
  g.circle(0, 0, 54).stroke({ width: 5, color: 0xffffff, alpha: 0.6 });
  g.visible = false;
  return g;
};

/** The size a move card is drawn at; the scene scales it to the layout's size. */
export const CARD_ART = 150;

/**
 * Your turn!'s move card: a tiny round friend in the pet's color with its two mittens in the move's pose, and a mark for
 * a move the pose alone does not show (a clap's burst, a hop's arc, a spin's loop, a wiggle's lines, a stomp's ground).
 */
export function moveCard(move: CardMove, sw: { fill: number; line: number }): Container {
  const size = CARD_ART;
  const c = new Container();
  const g = new Graphics();
  const r = size / 2;
  g.roundRect(-r + 4, -r + 8, size, size, 26).fill({ color: shadow, alpha: 0.18 });
  g.roundRect(-r, -r, size, size, 26).fill(cream).stroke({ width: 6, color: sw.line });
  c.addChild(g);
  const pic = new Graphics();
  const p = CARD_PICTURES[move];
  const box = cardBody();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const line = { width: 6, color: ink, alpha: 0.75, cap: 'round' as const };
  // An arc on its own stroke, from its start (`arc` would otherwise join the previous point).
  const arc = (x: number, y: number, r: number, a0: number, a1: number) =>
    pic
      .moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0))
      .arc(x, y, r, a0, a1)
      .stroke(line);
  // The mark behind the body.
  switch (p.mark) {
    case 'stomp':
      pic.moveTo(-72, 12).lineTo(72, 12).stroke(line);
      for (const x of [-58, 58])
        pic
          .moveTo(x, 4)
          .lineTo(x + Math.sign(x) * 14, -10)
          .stroke(line);
      break;
    case 'hop':
      pic.moveTo(-40, 22).lineTo(40, 22).stroke(line);
      pic.moveTo(-22, 34).lineTo(22, 34).stroke(line);
      break;
    case 'spin': {
      // A loop round the body with an arrowhead at its end.
      const r = 76;
      const end = { x: cx + r * Math.cos(1.9), y: cy + r * Math.sin(1.9) };
      arc(cx, cy, r, -2.6, 1.9);
      pic
        .poly([end.x - 12, end.y - 2, end.x + 8, end.y - 14, end.x + 6, end.y + 10])
        .fill({ color: ink, alpha: 0.75 });
      break;
    }
    case 'wiggle':
      for (const k of [-1, 1]) {
        const x = cx + k * 72;
        pic
          .moveTo(x, cy - 30)
          .lineTo(x + 10 * k, cy - 15)
          .lineTo(x, cy)
          .lineTo(x + 10 * k, cy + 15)
          .lineTo(x, cy + 30)
          .stroke(line);
      }
      break;
  }
  pic
    .ellipse(cx, cy, box.width / 2, box.height / 2)
    .fill(sw.fill)
    .stroke({ width: 5, color: sw.line });
  // Eyes, open unless the mittens cover them, and a nose.
  if (move !== 'peekaboo') for (const x of [-17, 17]) pic.circle(x, -84, 6).fill(ink);
  pic.circle(0, -74, 5).fill({ color: ink, alpha: 0.6 });
  for (const m of [p.left, p.right])
    pic.circle(m.x, m.y, 18).fill(sw.fill).stroke({ width: 5, color: sw.line });
  // The mark over the mittens.
  const clapAt = { x: (p.left.x + p.right.x) / 2, y: (p.left.y + p.right.y) / 2 };
  if (p.mark === 'clap' || p.mark === 'pat') {
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + ((k - 2) * Math.PI) / 7;
      const r0 = 28;
      const r1 = p.mark === 'clap' ? 46 : 38;
      pic
        .moveTo(clapAt.x + r0 * Math.cos(a), clapAt.y + r0 * Math.sin(a))
        .lineTo(clapAt.x + r1 * Math.cos(a), clapAt.y + r1 * Math.sin(a))
        .stroke(line);
    }
    // Pat-a-cake adds a little cake under the hands.
    if (p.mark === 'pat')
      pic
        .roundRect(clapAt.x - 20, cy + 30, 40, 20, 6)
        .fill(swatch.pink.fill)
        .stroke({ width: 4, color: swatch.pink.line });
  }
  if (move === 'wave') arc(p.right.x, p.right.y, 32, -2.2, -0.9);
  // Fit the picture (about 200 units across and 225 tall) into the card.
  const k = (size * 0.86) / 225;
  pic.scale.set(k);
  // The picture runs from about 190 above the feet (hands up) to 35 below (a stomp's ground): centre that span.
  pic.position.set(0, 78 * k);
  c.addChild(pic);
  return c;
}

/** Opposite day's sign: a sun on a sky disk (copy me), or a moon on a night disk (do the opposite). */
export function drawSign(g: Graphics, sign: 'sun' | 'moon') {
  g.clear();
  if (sign === 'sun') {
    g.circle(0, 0, 58).fill(swatch.blue.light).stroke({ width: 6, color: swatch.yellow.line });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30)
        .lineTo(Math.cos(a) * 46, Math.sin(a) * 46)
        .stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
    }
    g.circle(0, 0, 24).fill(swatch.yellow.fill);
  } else {
    g.circle(0, 0, 58).fill(swatch.purple.line).stroke({ width: 6, color: swatch.yellow.light });
    g.circle(-4, 0, 32).fill(swatch.yellow.light);
    g.circle(12, -10, 28).fill(swatch.purple.line);
    g.star(26, 22, 5, 8, 3.5).fill(swatch.yellow.light);
  }
  return g;
}

/** The scene's extras over its sky and hills: a moon and stars, a window and a rug, snowflakes, or waves. `feet` is where the pet stands. */
export function drawSceneExtras(g: Graphics, v: View, scene: Scene, feet: number) {
  g.clear();
  const ground = v.h * SCENES[scene].horizon;
  const rng = new Rng(SCENES[scene].seed ?? 1);
  for (const extra of SCENE_EXTRAS[scene]) {
    switch (extra) {
      case 'stars':
        for (let i = 0; i < 18; i++)
          g.star(
            rng.range(20, v.w - 20),
            rng.range(20, ground * 0.5),
            5,
            rng.range(4, 8),
            rng.range(2, 3),
          ).fill(swatch.yellow.light);
        break;
      case 'moon':
        g.circle(Math.max(200, v.w * 0.8), 130, 52).fill(swatch.yellow.light);
        g.circle(Math.max(200, v.w * 0.8) + 24, 116, 46).fill({ color: swatch.purple.line, alpha: 0.9 });
        break;
      case 'window': {
        // Top right, clear of the home and help buttons on the left.
        const w = Math.min(260, v.w * 0.3);
        const h = Math.min(200, ground * 0.45);
        const x = Math.min(v.w - w - 36, v.w * 0.78 - w / 2);
        const y = Math.max(30, ground * 0.18);
        g.roundRect(x - 12, y - 12, w + 24, h + 24, 10).fill(wood.fill);
        g.rect(x, y, w, h).fill(swatch.blue.light);
        g.rect(x + w / 2 - 5, y, 10, h).fill(wood.fill);
        g.rect(x, y + h / 2 - 5, w, 10).fill(wood.fill);
        break;
      }
      case 'rug':
        g.ellipse(v.w / 2, feet + 6, Math.min(360, v.w * 0.42), 34).fill(swatch.red.light);
        g.ellipse(v.w / 2, feet + 6, Math.min(300, v.w * 0.34), 22).fill(swatch.pink.light);
        break;
      case 'flakes':
        for (let i = 0; i < 26; i++)
          g.circle(rng.range(10, v.w - 10), rng.range(10, v.h - 10), rng.range(3, 7)).fill({
            color: 0xffffff,
            alpha: 0.85,
          });
        break;
      case 'waves':
        for (let i = 0; i < 7; i++) {
          const y = ground - 70 + (i % 3) * 18;
          const x = rng.range(0, v.w);
          g.moveTo(x - 28, y)
            .quadraticCurveTo(x - 14, y - 10, x, y)
            .quadraticCurveTo(x + 14, y - 10, x + 28, y)
            .stroke({ width: 4, color: 0xffffff, alpha: 0.8 });
        }
        break;
    }
  }
}
