import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch, wood } from '../../art/palette';
import type { Cast, VisitFarewell, VisitResponse, VisitScenarioId, VisitVisitor } from './theater-logic';

/** The activity a response card shows: joining the wish, the other porch activity, or the quiet rain check. */
export type VisitPicture = 'tea' | 'water' | 'kite' | 'book' | 'chalk' | 'clouds' | 'rest' | VisitFarewell;
export function visitPicture(scenario: VisitScenarioId, response: VisitResponse): VisitPicture {
  if (response === 'decline') return 'rest';
  const join = { tea: 'tea', garden: 'water', kite: 'kite' } as const;
  const other = { tea: 'book', garden: 'chalk', kite: 'clouds' } as const;
  return response === 'join' ? join[scenario] : other[scenario];
}

function cup(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 14 * s, y - 12 * s, 28 * s, 26 * s, 6 * s)
    .fill(cream)
    .stroke({ width: 3, color: swatch.pink.line })
    .circle(x + 17 * s, y, 7 * s)
    .stroke({ width: 3, color: swatch.pink.line });
  g.moveTo(x - 4 * s, y - 18 * s)
    .quadraticCurveTo(x + 2 * s, y - 26 * s, x - 2 * s, y - 34 * s)
    .stroke({ width: 3, color: swatch.white.line, cap: 'round' });
}
function can(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 18 * s, y - 14 * s, 36 * s, 30 * s, 6 * s)
    .fill(swatch.teal.fill)
    .stroke({ width: 3, color: swatch.teal.line })
    .moveTo(x + 16 * s, y - 4 * s)
    .lineTo(x + 36 * s, y - 20 * s)
    .stroke({ width: 5, color: swatch.teal.line, cap: 'round' });
  for (const d of [0, 1, 2])
    g.circle(x + (40 + d * 6) * s, y + (-12 + d * 10) * s, 3 * s).fill(swatch.blue.fill);
}
function kite(g: Graphics, x: number, y: number, s: number) {
  g.moveTo(x, y - 26 * s)
    .lineTo(x + 20 * s, y)
    .lineTo(x, y + 26 * s)
    .lineTo(x - 20 * s, y)
    .closePath()
    .fill(swatch.red.fill)
    .stroke({ width: 3, color: swatch.red.line });
  g.moveTo(x, y + 26 * s)
    .quadraticCurveTo(x + 14 * s, y + 38 * s, x - 4 * s, y + 50 * s)
    .stroke({ width: 3, color: swatch.yellow.line, cap: 'round' });
}
function book(g: Graphics, x: number, y: number, s: number) {
  g.moveTo(x, y - 14 * s)
    .lineTo(x - 30 * s, y - 20 * s)
    .lineTo(x - 30 * s, y + 18 * s)
    .lineTo(x, y + 24 * s)
    .lineTo(x + 30 * s, y + 18 * s)
    .lineTo(x + 30 * s, y - 20 * s)
    .closePath()
    .fill(cream)
    .stroke({ width: 3, color: swatch.blue.line })
    .moveTo(x, y - 14 * s)
    .lineTo(x, y + 24 * s)
    .stroke({ width: 3, color: swatch.blue.line });
}
function star(g: Graphics, x: number, y: number, r: number, color = swatch.yellow) {
  g.star(x, y, 5, r, r * 0.45)
    .fill(color.fill)
    .stroke({ width: 3, color: color.line, join: 'round' });
}
function cloud(g: Graphics, x: number, y: number, s: number) {
  g.circle(x - 16 * s, y, 13 * s)
    .circle(x, y - 8 * s, 17 * s)
    .circle(x + 17 * s, y, 13 * s)
    .roundRect(x - 28 * s, y - 2 * s, 56 * s, 16 * s, 8 * s)
    .fill(swatch.white.fill)
    .stroke({ width: 2, color: swatch.blue.line });
}
function note(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 26 * s, y - 20 * s, 52 * s, 40 * s, 6 * s)
    .fill(cream)
    .stroke({ width: 3, color: swatch.pink.line });
  star(g, x, y, 13 * s);
}
function hand(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 11 * s, y - 8 * s, 22 * s, 24 * s, 8 * s).fill(swatch.orange.light);
  for (const dx of [-8, -3, 2, 7]) g.roundRect(x + (dx - 2) * s, y - 22 * s, 5 * s, 18 * s, 3 * s);
  g.fill(swatch.orange.light).stroke({ width: 2, color: swatch.orange.line });
  for (const side of [-1, 1])
    g.arc(x, y - 4 * s, 24 * s, side < 0 ? Math.PI * 1.1 : -0.55, side < 0 ? Math.PI * 1.45 : -0.2).stroke({
      width: 3,
      color: swatch.orange.line,
      cap: 'round',
    });
}
/** A door with a little sun over it: a quiet day at home, maybe another sunny day. */
function rest(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 22 * s, y - 24 * s, 44 * s, 58 * s, 8 * s)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line })
    .circle(x + 12 * s, y + 6 * s, 3 * s)
    .fill(wood.line);
  g.circle(x + 26 * s, y - 28 * s, 10 * s)
    .fill(swatch.yellow.fill)
    .stroke({ width: 2, color: swatch.yellow.line });
}

/** Every card picture fits an 88-unit square about the origin. */
export function visitSymbol(kind: VisitPicture): Container {
  const c = new Container(),
    g = new Graphics();
  c.eventMode = 'none';
  c.addChild(g);
  if (kind === 'tea') {
    cup(g, -16, 4, 1);
    cup(g, 22, 10, 0.85);
  } else if (kind === 'water') can(g, -14, 6, 1);
  else if (kind === 'kite') kite(g, 0, -10, 1);
  else if (kind === 'book') book(g, 0, 0, 1.1);
  else if (kind === 'chalk') {
    star(g, -14, -6, 20, swatch.pink);
    star(g, 22, 16, 13, swatch.blue);
  } else if (kind === 'clouds') {
    cloud(g, -6, -8, 1.1);
    cloud(g, 18, 22, 0.7);
  } else if (kind === 'rest') rest(g, -6, 6, 1);
  else if (kind === 'wave') hand(g, 0, 6, 1.3);
  else note(g, 0, 0, 1.2);
  return c;
}

/** A visitor's card portrait, about 88 units tall. */
export function visitorPortrait(who: VisitVisitor): Container {
  const c = new Container();
  c.eventMode = 'none';
  const actor = new Critter(CRITTERS[who]);
  actor.alive = false;
  actor.scale.set(0.26);
  actor.y = 35;
  c.addChild(actor);
  return c;
}

export interface VisitView {
  host: Cast;
  visitor: VisitVisitor;
  scenario: VisitScenarioId;
  /** `null` before a visit is chosen: the porch and the visitor at the gate. */
  show: { response: VisitResponse; farewell: VisitFarewell } | null;
  cue: number;
}

/**
 * A 620 × 240 miniature stage of the host's porch. Cue 0: the visitor knocks, 1: the response (an activity together or
 * a kind rain check), 2: the farewell, 3: the visitor heads calmly down the garden path.
 */
export function visitScene({ host, visitor, scenario, show, cue }: VisitView): Container {
  const c = new Container(),
    g = new Graphics();
  c.eventMode = 'none';
  c.addChild(g);
  g.roundRect(-310, -120, 620, 240, 18).fill(swatch.blue.light);
  g.rect(-305, 50, 610, 65).fill(swatch.green.light);
  // The porch: a little house wall, its door, and two steps.
  g.rect(-300, -90, 150, 160).fill(swatch.yellow.light).stroke({ width: 3, color: wood.line });
  g.moveTo(-310, -86).lineTo(-225, -126).lineTo(-140, -86).closePath().fill(swatch.red.fill);
  g.roundRect(-262, -24, 52, 94, 8).fill(wood.fill).stroke({ width: 3, color: wood.line });
  g.rect(-150, 52, 70, 14).rect(-150, 66, 90, 14).fill(wood.light).stroke({ width: 2, color: wood.line });
  // The garden path to the gate.
  g.moveTo(-60, 100).quadraticCurveTo(120, 60, 280, 90).stroke({ width: 18, color: cream, cap: 'round' });
  g.rect(232, 30, 8, 52).rect(272, 30, 8, 52).fill(wood.fill);
  const actor = (who: Cast | VisitVisitor, x: number, y: number, scale: number) => {
    const a = new Critter(CRITTERS[who]);
    a.alive = false;
    a.scale.set(scale);
    a.position.set(x, y);
    c.addChild(a);
    return a;
  };
  const step = show ? cue : 0;
  const declined = show?.response === 'decline';
  if (step === 0) {
    actor(host, -236, 70, 0.42);
    actor(visitor, 160, 80, 0.42);
    // The knock.
    for (const dy of [-12, 6]) g.moveTo(118, dy).lineTo(104, dy - 6);
    g.stroke({ width: 4, color: wood.line, cap: 'round' });
    const wish = visitPicture(scenario, 'join');
    g.roundRect(170, -96, 86, 62, 14).fill(cream).stroke({ width: 3, color: swatch.blue.line });
    const bubble = visitSymbol(wish);
    bubble.scale.set(0.55);
    bubble.position.set(213, -66);
    c.addChild(bubble);
  } else if (step === 1 && show) {
    if (declined) {
      actor(host, -236, 70, 0.42);
      actor(visitor, 60, 80, 0.42);
      g.circle(150, -70, 22).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
    } else {
      actor(host, -60, 80, 0.42);
      actor(visitor, 110, 80, 0.42);
      const art = visitSymbol(visitPicture(scenario, show.response));
      art.scale.set(0.9);
      art.position.set(25, -40);
      c.addChild(art);
    }
  } else if (step === 2 && show) {
    actor(host, declined ? -236 : -110, 70, 0.42);
    actor(visitor, 60, 80, 0.42);
    const art = visitSymbol(show.farewell);
    art.scale.set(0.75);
    art.position.set(declined ? -80 : -20, -50);
    c.addChild(art);
  } else {
    actor(host, -236, 70, 0.42);
    actor(visitor, 225, 70, 0.3);
    g.circle(-20, -80, 24).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
    if (show?.farewell === 'note') {
      const art = visitSymbol('note');
      art.scale.set(0.4);
      art.position.set(196, 24);
      c.addChild(art);
    }
  }
  g.roundRect(-310, -120, 30, 240, 8)
    .roundRect(280, -120, 30, 240, 8)
    .fill(swatch.pink.fill)
    .roundRect(-310, -120, 620, 20, 6)
    .fill(swatch.pink.line);
  return c;
}
