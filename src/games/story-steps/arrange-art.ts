import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch, wood } from '../../art/palette';
import { theaterSymbol } from './theater-art';
import type { ArrangeCard, ArrangeOrder, ArrangePairId, Cast } from './theater-logic';

function gust(g: Graphics, x: number, y: number, s: number) {
  for (const [dy, len] of [
    [-18, 62],
    [0, 76],
    [18, 50],
  ])
    g.moveTo(x - 38 * s, y + dy * s)
      .quadraticCurveTo(x + (len / 2 - 38) * s, y + (dy - 14) * s, x + (len - 38) * s, y + dy * s)
      .quadraticCurveTo(x + (len - 26) * s, y + (dy + 8) * s, x + (len - 34) * s, y + (dy + 12) * s);
  g.stroke({ width: 5 * s, color: swatch.blue.line, cap: 'round' });
}
function napkin(g: Graphics, x: number, y: number, s: number, tilt = 0) {
  g.moveTo(x - 12 * s, y - 10 * s + tilt)
    .lineTo(x + 12 * s, y - 12 * s - tilt)
    .lineTo(x + 10 * s, y + 10 * s)
    .lineTo(x - 10 * s, y + 12 * s)
    .closePath()
    .fill(cream)
    .stroke({ width: 3, color: swatch.red.line });
}
function basket(g: Graphics, x: number, y: number, s: number, shut: boolean) {
  g.roundRect(x - 34 * s, y - 14 * s, 68 * s, 36 * s, 8 * s)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  for (const dx of [-17, 0, 17]) g.moveTo(x + dx * s, y - 12 * s).lineTo(x + dx * s, y + 20 * s);
  g.stroke({ width: 2, color: wood.line });
  if (shut)
    g.roundRect(x - 37 * s, y - 24 * s, 74 * s, 12 * s, 5 * s)
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line });
  else
    g.moveTo(x - 36 * s, y - 14 * s)
      .lineTo(x - 52 * s, y - 50 * s)
      .lineTo(x - 40 * s, y - 54 * s)
      .lineTo(x - 26 * s, y - 16 * s)
      .closePath()
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line });
}
function hat(g: Graphics, x: number, y: number, s: number) {
  g.ellipse(x, y, 40 * s, 11 * s)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line })
    .moveTo(x - 20 * s, y - 2 * s)
    .quadraticCurveTo(x, y - 40 * s, x + 20 * s, y - 2 * s)
    .closePath()
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line })
    .rect(x - 19 * s, y - 9 * s, 38 * s, 6 * s)
    .fill(swatch.pink.fill);
}
function shimmer(g: Graphics, x: number, y: number) {
  for (const dx of [-14, 0, 14])
    g.moveTo(x + dx, y)
      .quadraticCurveTo(x + dx + 6, y - 8, x + dx, y - 16)
      .quadraticCurveTo(x + dx - 6, y - 24, x + dx, y - 32);
  g.stroke({ width: 3, color: swatch.orange.line, cap: 'round' });
}

/** The picture on a card, fitting an 88-unit square about the origin. */
export function arrangeSymbol(pair: ArrangePairId, card: ArrangeCard): Container {
  if (pair === 'rain') return theaterSymbol(card === 'event' ? 'rain' : 'umbrella');
  const c = new Container(),
    g = new Graphics();
  c.eventMode = 'none';
  c.addChild(g);
  if (pair === 'wind' && card === 'event') {
    gust(g, -8, -4, 1);
    napkin(g, 30, 22, 0.9, 6);
  } else if (pair === 'wind') basket(g, 0, 10, 1.1, true);
  else if (card === 'event') {
    c.addChild(theaterSymbol('sun')).y = -10;
    shimmer(g, 0, 44);
  } else hat(g, 0, 16, 1.05);
  return c;
}

/** One numbered space: one dot or two. */
export function slotDots(n: 1 | 2): Graphics {
  const g = new Graphics();
  for (let i = 0; i < n; i++) g.circle((i - (n - 1) / 2) * 26, 0, 9).fill(swatch.teal.line);
  g.eventMode = 'none';
  return g;
}

export interface ArrangeView {
  cast: Cast;
  pair: ArrangePairId;
  order: ArrangeOrder;
  /** 0: the cast sets off, 1: the first card, 2: the next card, 3: the ending. */
  cue: number;
}

/** A 620 × 240 miniature stage for one order of the pair, as far as `cue`. */
export function arrangeScene({ cast, pair, order, cue }: ArrangeView): Container {
  const c = new Container(),
    g = new Graphics();
  c.eventMode = 'none';
  c.addChild(g);
  const eventAt = order === 'event-first' ? 1 : 2;
  const actionAt = order === 'action-first' ? 1 : 2;
  const happened = cue >= eventAt;
  const done = cue >= actionAt;
  // The problem shows when the event came before the action: from the event until the end of the show.
  const problem = order === 'event-first' && happened;
  g.roundRect(-310, -120, 620, 240, 18).fill(swatch.blue.light);
  g.rect(-305, 50, 610, 65).fill(swatch.green.light);
  if (pair === 'wind') {
    // A bush on the right, where loose napkins land.
    g.circle(220, 52, 34).circle(255, 60, 28).circle(190, 64, 24).fill(swatch.green.fill);
  }
  if (happened) {
    if (pair === 'rain') {
      const cloud = theaterSymbol('rain');
      cloud.position.set(165, -65);
      c.addChild(cloud);
      for (let i = -4; i < 5; i++) g.moveTo(i * 56 + 15, -60).lineTo(i * 56, -32);
      g.stroke({ width: 3, color: swatch.blue.fill });
    } else if (pair === 'wind') gust(g, 150, -60, 1.3);
    else {
      const sun = theaterSymbol('sun');
      sun.scale.set(1.25);
      sun.position.set(165, -62);
      c.addChild(sun);
    }
  }
  const actor = new Critter(CRITTERS[cast]);
  actor.alive = false;
  actor.scale.set(0.53);
  actor.position.set(-60, 78);
  c.addChild(actor);
  const front = new Graphics();
  front.eventMode = 'none';
  c.addChild(front);
  // The picnic basket and its napkins sit beside the cast.
  basket(front, 70, 84, 1, pair === 'wind' && done);
  // Napkins wait on the basket until the lid shuts over them, or blow into the bush until they are fetched.
  if (pair === 'wind' && !done && !problem) napkin(front, 62, 62, 0.8);
  if (pair === 'wind' && problem && cue < 3) {
    napkin(front, 215, 30, 0.9, 5);
    napkin(front, 246, 44, 0.9, -5);
  }
  if (pair === 'rain' && problem) {
    // Drips on the ears and the sandwiches.
    front.circle(-92, -20, 6).circle(-28, -26, 6).circle(52, 58, 5).circle(84, 56, 5).fill(swatch.blue.fill);
  }
  if (pair === 'sun' && problem && cue < 3) {
    front.ellipse(-14, -4, 6, 9).fill(swatch.blue.light).stroke({ width: 2, color: swatch.blue.line });
    shimmer(front, -60, -48);
  }
  if (done) {
    if (pair === 'rain') {
      const umbrella = theaterSymbol('umbrella');
      umbrella.scale.set(1.6);
      umbrella.position.set(-52, -68);
      c.addChild(umbrella);
    } else if (pair === 'sun') hat(front, -60, -40, 1.05);
  }
  // The curtains go over everything.
  const curtains = new Graphics()
    .roundRect(-310, -120, 30, 240, 8)
    .roundRect(280, -120, 30, 240, 8)
    .fill(swatch.pink.fill)
    .roundRect(-310, -120, 620, 20, 6)
    .fill(swatch.pink.line);
  curtains.eventMode = 'none';
  c.addChild(curtains);
  return c;
}

/** Two curved arrows chasing each other: swap the two pictures. */
export function swapSymbol(): Container {
  const c = new Container(),
    g = new Graphics();
  c.eventMode = 'none';
  c.addChild(g);
  g.moveTo(-30, -6)
    .quadraticCurveTo(0, -38, 30, -10)
    .moveTo(30, 6)
    .quadraticCurveTo(0, 38, -30, 10)
    .stroke({ width: 6, color: swatch.teal.line, cap: 'round' })
    .moveTo(36, -26)
    .lineTo(32, -6)
    .lineTo(14, -12)
    .moveTo(-36, 26)
    .lineTo(-32, 6)
    .lineTo(-14, 12)
    .stroke({ width: 6, color: swatch.teal.line, cap: 'round', join: 'round' });
  return c;
}
