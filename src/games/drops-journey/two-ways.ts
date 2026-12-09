/**
 * Level 4, *Many routes*: the first way's strip, kept above (upright) or below (sideways) the strip of the trip in
 * progress, with a one-dot flag (a picture, not a word), and the gold outline that marks where the second way parts
 * from the first. The rules (`offer4`, `hint4`, `partsAt`) are in logic.ts; the scene drives this from game.ts.
 */
import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { stripCard } from './art';
import type { Box } from './layout';
import { STRIP_STEP } from './layout';
import { moveTo, type Driver, type Journey, type Place } from './logic';

/** A little pennant with one dot: "the first one". */
function flagArt(): Graphics {
  const g = new Graphics();
  g.rect(-2, -22, 4, 44).fill(swatch.brown.line);
  g.poly([2, -22, 30, -12, 2, -2]).fill(swatch.red.fill).stroke({ width: 2, color: swatch.red.line });
  g.circle(11, -12, 4).fill(0xffffff);
  return g;
}

/** The strip cards of a whole trip: the start without a badge, then each stop with its mover's badge. */
export function tripCards(j: Journey): Container[] {
  let at: Place = j.start;
  return [
    stripCard(j.start, null),
    ...j.stops.map((s) => {
      const badge: Driver | 'stay' = s.via === 'stay' ? 'stay' : moveTo(at, s.place)!.driver;
      at = s.place;
      return stripCard(s.place, badge);
    }),
  ];
}

export class FirstWay extends Container {
  private readonly cards = new Container();
  private readonly flag = flagArt();

  constructor() {
    super();
    this.eventMode = 'none';
    this.flag.visible = false;
    this.addChild(this.cards, this.flag);
  }

  /** Keep a finished trip here for the rest of the round. */
  show(trip: Journey, at: Box) {
    this.clear();
    for (const c of tripCards(trip)) this.cards.addChild(c);
    this.flag.visible = true;
    this.place(at);
  }

  clear() {
    this.cards.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.flag.visible = false;
  }

  /** Lined up at the start with the strip below or above it, so the place where the trips part sits in one column. */
  place(at: Box) {
    this.cards.children.forEach((k, i) =>
      k.position.set(at.x - at.w / 2 + STRIP_STEP / 2 + i * STRIP_STEP, at.y),
    );
    this.flag.position.set(at.x - at.w / 2 + 8, at.y - at.h / 2 + 18);
  }
}

/** Ring every strip card from `from` on in thin gold: where this way went differently. */
export function outlineFrom(strip: Container, from: number) {
  strip.children.forEach((k, i) => {
    if (i < from || k.getChildByLabel('parted')) return;
    const g = new Graphics().roundRect(-40, -38, 80, 76, 14).stroke({ width: 4, color: swatch.yellow.line });
    g.label = 'parted';
    k.addChild(g);
  });
}
