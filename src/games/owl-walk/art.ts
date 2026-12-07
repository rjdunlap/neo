// Owl Walk Home's drawing: the twilight backdrop, cards, tree nest, trail, owls' rings, fireflies, seat and
// preview bubbles. Imported only by `game.ts`, so it stays in the game's lazy chunk; what the listing (`index.ts`)
// also draws lives in `common.ts`.

import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood, type ColorName } from '../../art/palette';
import { oneArt, twoArt } from '../../art/seats';
import { puffs, shapePath } from '../../art/shapes';
import { label } from '../../ui/text';
import { OWL_COLORS, line } from './common';
import { MARK, isShapeCard, type Card, type OwlPlan } from './logic';

export const OWL_SCALE = 0.3;

export const OWL_BACKDROP = {
  sky: [swatch.purple.line, swatch.blue.line] as [number, number],
  hills: [swatch.teal.line, 0x3f7f2e, 0x4a9a35] as [number, number, number],
  horizon: 0.42,
  clouds: 0,
  sun: false,
  seed: 77,
};

/**
 * The turned card. On the color levels it shows the color with its shape; on Color or shape it shows only one: a plain
 * panel of the color, or a white panel with an ink-edged white shape, so neither card carries the other attribute.
 */
export function cardFace(card: Card, plan: OwlPlan): Container {
  const c = new Container();
  if (plan.mode === 'either' && isShapeCard(card)) {
    c.addChild(
      new Graphics()
        .roundRect(-56, -76, 112, 152, 14)
        .fill(0xffffff)
        .stroke(line(ink, 6))
        .roundRect(-44, -64, 88, 128, 10)
        .fill(cream),
      shapePath(new Graphics(), card, 34).fill(0xffffff).stroke(line(ink, 6)),
    );
    return c;
  }
  const sw = swatch[card as ColorName];
  c.addChild(
    new Graphics()
      .roundRect(-56, -76, 112, 152, 14)
      .fill(0xffffff)
      .stroke(line(sw.line, 6))
      .roundRect(-44, -64, 88, 128, 10)
      .fill(sw.fill),
  );
  const mark = plan.mode === 'either' ? undefined : MARK[card as ColorName];
  if (mark) c.addChild(shapePath(new Graphics(), mark, 30).fill(sw.light).stroke(line(sw.line, 4)));
  return c;
}

export function cardBack(): Graphics {
  return new Graphics()
    .roundRect(-56, -76, 112, 152, 14)
    .fill(swatch.purple.fill)
    .stroke(line(swatch.purple.line, 6))
    .circle(0, 0, 26)
    .fill(swatch.yellow.light)
    .circle(12, -8, 22)
    .fill(swatch.purple.fill);
}

export function buildDeckArt(deck: Container) {
  const back2 = cardBack();
  back2.position.set(6, 6);
  deck.addChild(back2, cardBack());
}

export function moonArt(): Graphics {
  return new Graphics()
    .circle(0, 0, 40)
    .fill(swatch.yellow.light)
    .circle(16, -10, 34)
    .fill(swatch.purple.line);
}

export function drawDawn(dawn: Graphics, w: number, h: number) {
  dawn
    .clear()
    .rect(0, 0, w, h * 0.45)
    .fill(swatch.orange.light);
}

export function buildNestArt(container: Container) {
  const tree = new Graphics().roundRect(-24, -150, 48, 160, 12).fill(wood.fill).stroke(line(wood.line, 5));
  puffs(
    tree,
    [
      [-60, -170, 54],
      [55, -165, 52],
      [0, -215, 62],
    ],
    swatch.green.line,
    0x3f7f2e,
    5,
  );
  const nest = new Graphics().ellipse(0, -120, 92, 34).fill(wood.light).stroke(line(wood.line, 6));
  for (let k = -3; k <= 3; k++)
    nest
      .moveTo(k * 24 - 14, -132)
      .lineTo(k * 24 + 14, -108)
      .stroke(line(wood.line, 3));
  container.addChild(tree, nest);
}

export function drawTrail(
  trail: Graphics,
  pts: readonly { x: number; y: number }[],
  nest: { x: number; y: number },
) {
  const t = trail.clear();
  t.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) t.lineTo(p.x, p.y);
  t.lineTo(nest.x - 40, nest.y - 20);
  t.stroke({ width: 18, color: wood.line, alpha: 0.35, cap: 'round', join: 'round' });
}

export function owlHalo(color: ColorName) {
  const glow = new Graphics().circle(0, -130, 170).fill({ color: 0xfff3a0, alpha: 0.85 });
  glow.visible = false;
  const ring = new Graphics()
    .circle(0, -130, 185)
    .stroke({ width: 22, color: swatch[color].light, alpha: 0.95 });
  ring.visible = false;
  return { glow, ring };
}

export function hintGlowArt(): Graphics {
  const g = new Graphics().circle(0, 0, 66).fill({ color: 0xfff3a0, alpha: 0.85 });
  g.visible = false;
  return g;
}

export function drawGoLily(g: Graphics): Graphics {
  return g
    .circle(0, 0, 72)
    .fill(swatch.green.fill)
    .stroke(line(swatch.green.line, 6))
    .moveTo(-30, 2)
    .lineTo(-8, 26)
    .lineTo(32, -24)
    .stroke({ width: 14, color: 0xffffff, cap: 'round', join: 'round' });
}

export function drawSeatArt(seat: Container, partner: boolean) {
  seat.removeChildren().forEach((c) => c.destroy({ children: true }));
  const back = new Graphics()
    .circle(0, 0, 58)
    .fill(partner ? swatch.green.light : cream)
    .stroke(line(partner ? swatch.green.line : swatch.blue.line, 6));
  const art = partner ? twoArt() : oneArt();
  art.scale.set(1.1);
  art.y = -4;
  seat.addChild(back, art);
}

export function drawProposalBubble(bubble: Container, card: Card, plan: OwlPlan) {
  const face = cardFace(card, plan);
  face.scale.set(0.42);
  bubble.removeChildren().forEach((c) => c.destroy({ children: true }));
  const back = new Graphics()
    .roundRect(-48, -62, 96, 124, 20)
    .fill({ color: 0xffffff, alpha: 0.95 })
    .stroke(line(ink, 4))
    .poly([-12, 60, 12, 60, 0, 84])
    .fill({ color: 0xffffff, alpha: 0.95 });
  face.y = -4;
  bubble.addChild(back, face);
}

export function fireflyArt(card: Card): Graphics {
  const light = isShapeCard(card) ? swatch.yellow.light : swatch[card].light;
  return new Graphics()
    .circle(0, 0, 15)
    .fill({ color: light, alpha: 0.35 })
    .circle(0, 0, 8)
    .fill(light)
    .circle(0, 0, 4)
    .fill(0xffffff);
}

export function rippleRingArt(): Graphics {
  return new Graphics().circle(0, 0, 30).stroke({ width: 8, color: 0xffffff, alpha: 0.9 });
}

export function previewRing(owl: number, count: number): Container {
  const ring = new Container();
  ring.addChild(
    new Graphics()
      .circle(0, -28, 30)
      .fill({ color: swatch[OWL_COLORS[owl]].light, alpha: 0.85 })
      .stroke(line(swatch[OWL_COLORS[owl]].line, 4)),
  );
  const n = label(String(count), 26, ink);
  n.y = -28;
  ring.addChild(n);
  return ring;
}
