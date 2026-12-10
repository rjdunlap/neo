import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { turtleArt } from '../../art/animals';
import { ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { NEEDS, missing, type Feature, type Site, type Turtle } from './logic';
import { SHELLS } from './common';
import { MIN_TOUCH, type Rect } from './layout';

// The cards Species Comeback draws (turtles on the wall, level 4's signs and choices, the release sites) and the need
// icons, imported only by `game.ts` so they stay in the game's lazy chunk.

const CARD = 0xfff8ea;
/** The gold of a lit card, nest, path or glow. */
export const LIT = 0xf5b400;
export const SITE_W = 260;
export const SITE_H = 210;

/** A turtle on the wall: a small turtle over its name tag. Its origin is its middle. */
export class TurtleCard extends Container {
  readonly bg = new Graphics();
  private art: Graphics;
  private readonly tag;
  private readonly mark;
  size = 96;
  state: 'normal' | 'lifted' | 'faded' | 'lit' = 'normal';
  constructor(readonly turtle: Turtle) {
    super();
    this.art = turtleArt(50, SHELLS[turtle.tint % SHELLS.length]);
    this.tag = label(turtle.name, 18, ink);
    this.mark = label(
      turtle.sex === 'f' ? '♀' : '♂',
      18,
      turtle.sex === 'f' ? swatch.pink.line : swatch.blue.line,
    );
    for (const part of [this.bg, this.art, this.tag, this.mark]) part.eventMode = 'none';
    this.addChild(this.bg, this.art, this.tag, this.mark);
    this.draw();
  }
  setSize(s: number) {
    this.size = s;
    this.draw();
  }
  set(state: TurtleCard['state']) {
    this.state = state;
    this.draw();
  }
  draw() {
    const s = this.size,
      u = s / 96;
    this.bg
      .clear()
      .roundRect(-s / 2, -s / 2, s, s, 14 * u)
      .fill(CARD)
      .stroke({
        width: this.state === 'lifted' || this.state === 'lit' ? 6 : 3,
        color: this.state === 'lit' ? LIT : this.state === 'lifted' ? swatch.green.line : wood.line,
      });
    this.art.scale.set(u);
    this.art.position.set(0, -12 * u);
    this.tag.style.fontSize = Math.round(17 * u);
    this.tag.text = this.turtle.name;
    this.tag.position.set(-8 * u, s / 2 - 16 * u);
    this.mark.style.fontSize = Math.round(19 * u);
    this.mark.position.set(this.tag.x + this.tag.width / 2 + 10 * u, this.tag.y);
    this.alpha = this.state === 'faded' ? 0.6 : 1;
    this.hitArea = new Rectangle(
      -Math.max(s, MIN_TOUCH) / 2,
      -Math.max(s, MIN_TOUCH) / 2,
      Math.max(s, MIN_TOUCH),
      Math.max(s, MIN_TOUCH),
    );
  }
}

export function featureIcon(f: Feature, r: number, ghost = false): Graphics {
  const g = new Graphics();
  if (ghost) {
    g.circle(0, 0, r).stroke({ width: 3, color: 0xb9a98e, alpha: 0.8 });
    g.moveTo(-r * 0.5, -r * 0.5)
      .lineTo(r * 0.5, r * 0.5)
      .stroke({ width: 3, color: 0xb9a98e });
  } else {
    g.circle(0, 0, r).fill(0xffffff).stroke({ width: 3, color: wood.line });
  }
  const a = ghost ? 0.35 : 1;
  if (f === 'water') {
    g.moveTo(-r * 0.6, 0)
      .quadraticCurveTo(-r * 0.3, -r * 0.3, 0, 0)
      .quadraticCurveTo(r * 0.3, r * 0.3, r * 0.6, 0)
      .stroke({ width: r * 0.16, color: swatch.blue.line, alpha: a, cap: 'round' });
    g.moveTo(-r * 0.6, r * 0.35)
      .quadraticCurveTo(-r * 0.3, r * 0.05, 0, r * 0.35)
      .quadraticCurveTo(r * 0.3, r * 0.65, r * 0.6, r * 0.35)
      .stroke({ width: r * 0.12, color: swatch.blue.fill, alpha: a, cap: 'round' });
  } else if (f === 'logs') {
    g.roundRect(-r * 0.65, -r * 0.22, r * 1.3, r * 0.44, r * 0.2)
      .fill({ color: wood.fill, alpha: a })
      .stroke({ width: 2, color: wood.line, alpha: a });
    g.ellipse(r * 0.6, 0, r * 0.12, r * 0.22).fill({ color: wood.light, alpha: a });
  } else if (f === 'sand') {
    g.moveTo(-r * 0.7, r * 0.35)
      .quadraticCurveTo(0, -r * 0.6, r * 0.7, r * 0.35)
      .closePath()
      .fill({ color: swatch.yellow.fill, alpha: a })
      .stroke({ width: 2, color: swatch.yellow.line, alpha: a });
  } else if (f === 'plants') {
    for (const x of [-0.3, 0, 0.3])
      g.moveTo(r * x, r * 0.5)
        .quadraticCurveTo(r * (x - 0.2), 0, r * x, -r * 0.55)
        .stroke({ width: r * 0.12, color: swatch.green.line, alpha: a, cap: 'round' });
    g.ellipse(r * 0.25, -r * 0.1, r * 0.2, r * 0.1).fill({ color: swatch.green.fill, alpha: a });
  }
  g.eventMode = 'none';
  return g;
}

/** A sign or a choice at level 4: lines of text on a card, shrunk to fit the box it is given. Its origin is its middle. */
export class ChoiceCard extends Container {
  private readonly bg = new Graphics();
  private readonly texts: Text[];
  private w = 0;
  private h = 0;
  private glowing = false;
  private readonly sizes: number[];
  /** Where layout put its middle, so a shake always comes back to it. */
  homeX = 0;
  constructor(lines: readonly { text: string; size: number; color?: number }[]) {
    super();
    this.sizes = lines.map((l) => l.size);
    this.bg.eventMode = 'none';
    this.addChild(this.bg);
    this.texts = lines.map((l) => {
      const t = label(l.text, l.size, l.color ?? ink);
      t.eventMode = 'none';
      this.addChild(t);
      return t;
    });
  }
  setText(i: number, text: string) {
    this.texts[i].text = text;
    this.place({ x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h });
  }
  place(r: Rect) {
    this.position.set(r.x + r.w / 2, r.y + r.h / 2);
    this.homeX = this.x;
    this.w = r.w;
    this.h = r.h;
    const shown = this.texts.filter((t) => t.text !== '');
    for (const t of this.texts) {
      t.visible = t.text !== '';
      t.style.wordWrap = true;
      t.style.wordWrapWidth = r.w - 28;
    }
    // The largest type that fits the box, from twice its size (an upright phone has the room) down to whatever fits. The
    // font size changes, never the scale, so large type stays sharp.
    const gap = 4;
    let total = 0;
    for (let k = 2; ; k -= 0.1) {
      this.texts.forEach((t, i) => (t.style.fontSize = Math.round(this.sizes[i] * k)));
      total = shown.reduce((a, t) => a + t.height, 0) + gap * Math.max(0, shown.length - 1);
      if (total <= r.h - 18 || k <= 0.5) break;
    }
    let y = -total / 2;
    for (const t of shown) {
      t.position.set(0, y + t.height / 2);
      y += t.height + gap;
    }
    this.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
    this.draw();
  }
  lit(on: boolean) {
    this.glowing = on;
    this.draw();
  }
  private draw() {
    this.bg
      .clear()
      .roundRect(-this.w / 2, -this.h / 2, this.w, this.h, 16)
      .fill(0xffffff)
      .stroke({ width: this.glowing ? 7 : 4, color: this.glowing ? LIT : wood.line });
  }
}

/** A release site: a little painted scene with its needs' icons along the bottom (a missing one ghosted). */
export class SiteCard extends Container {
  readonly icons = new Map<Feature, Graphics>();
  readonly frame = new Graphics();
  constructor(
    readonly site: Site,
    readonly w = SITE_W,
    readonly h = SITE_H,
  ) {
    super();
    const g = new Graphics();
    g.roundRect(-w / 2, -h / 2, w, h, 18).fill(0xdff0d6);
    g.rect(-w / 2 + 8, -h / 2 + 8, w - 16, 70).fill(0xd8ecfb);
    const has = (f: Feature) => site.features.includes(f);
    if (has('water'))
      g.ellipse(-10, 10, 90, 34).fill(swatch.blue.light).stroke({ width: 3, color: swatch.blue.fill });
    else
      g.moveTo(-w / 2 + 10, 0)
        .quadraticCurveTo(0, 30, w / 2 - 10, 0)
        .stroke({ width: 18, color: swatch.blue.fill })
        .moveTo(-60, 6)
        .lineTo(-30, 10)
        .moveTo(10, 12)
        .lineTo(40, 8)
        .stroke({ width: 3, color: 0xffffff });
    if (has('logs')) g.roundRect(30, -30, 80, 18, 8).fill(wood.fill).stroke({ width: 2, color: wood.line });
    if (has('sand'))
      g.moveTo(-130, 50).quadraticCurveTo(-90, 20, -50, 50).closePath().fill(swatch.yellow.fill);
    else g.roundRect(-128, 26, 70, 26, 6).fill(0xb7b2a8);
    if (has('plants'))
      for (const x of [-60, -40, 20, 46])
        g.moveTo(x, 30)
          .quadraticCurveTo(x - 6, 14, x, 0)
          .stroke({ width: 4, color: swatch.green.line, cap: 'round' });
    if (!has('quiet'))
      g.rect(-w / 2 + 8, -h / 2 + 60, w - 16, 14)
        .fill(0x9a9a9a)
        .rect(-20, -h / 2 + 66, 26, 3)
        .fill(0xffffff);
    g.eventMode = 'none';
    const name = label(site.name, 22, ink);
    name.position.set(0, -h / 2 + 30);
    name.eventMode = 'none';
    this.addChild(g, name, this.frame);
    const lack = new Set(missing(site));
    NEEDS.forEach((f, i) => {
      const icon = featureIcon(f, 20, lack.has(f));
      icon.position.set(-w / 2 + 50 + i * ((w - 100) / 3), h / 2 - 30);
      this.icons.set(f, icon);
      this.addChild(icon);
    });
    this.lit(false);
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
  }
  lit(on: boolean) {
    this.frame
      .clear()
      .roundRect(-this.w / 2, -this.h / 2, this.w, this.h, 18)
      .stroke({ width: on ? 7 : 4, color: on ? LIT : swatch.green.line });
  }
}

/** Level 5: the two sites' flag colours, on the signs, the residents' cards, the nests and the site cards. */
export const SITE_FLAGS = [swatch.blue.fill, swatch.orange.fill] as const;

/** A small flag in a site's colour, its pole's foot at (x, y). */
export function drawFlag(g: Graphics, x: number, y: number, color: number, size = 24) {
  g.moveTo(x, y)
    .lineTo(x, y - size)
    .stroke({ width: 3, color: wood.line, cap: 'round' })
    .poly([x, y - size, x + size * 0.75, y - size * 0.78, x, y - size * 0.56])
    .fill(color)
    .stroke({ width: 2, color: wood.line });
}

/** Level 5: one nest's brood of two hatchlings after Spring, with its parents' names. Its origin is its middle. */
export class BroodCard extends Container {
  private readonly bg = new Graphics();
  private readonly names: Text;
  private w = 0;
  private h = 0;
  state: 'normal' | 'lifted' | 'lit' | 'placed' = 'normal';
  constructor(
    readonly pair: readonly [number, number],
    hatchlings: readonly Turtle[],
    parents: string,
  ) {
    super();
    this.bg.eventMode = 'none';
    this.addChild(this.bg);
    hatchlings.forEach((t, k) => {
      const art = turtleArt(40, SHELLS[t.tint % SHELLS.length]);
      art.eventMode = 'none';
      art.position.set((k - 0.5) * 48, -14);
      this.addChild(art);
    });
    this.names = label(parents, 17, ink);
    this.names.eventMode = 'none';
    this.addChild(this.names);
  }
  place(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.names.style.fontSize = 17;
    while (this.names.width > w - 14 && Number(this.names.style.fontSize) > 11)
      this.names.style.fontSize = Number(this.names.style.fontSize) - 1;
    this.names.position.set(0, h / 2 - 18);
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    this.draw();
  }
  set(state: BroodCard['state']) {
    this.state = state;
    this.draw();
  }
  private draw() {
    const on = this.state === 'lifted' || this.state === 'lit';
    this.bg
      .clear()
      .roundRect(-this.w / 2, -this.h / 2, this.w, this.h, 16)
      .fill(CARD)
      .stroke({
        width: on ? 7 : 4,
        color: this.state === 'lit' ? LIT : this.state === 'lifted' ? swatch.green.line : wood.line,
      });
    this.alpha = this.state === 'placed' ? 0.35 : 1;
  }
}
