import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import type { Ingredient } from './logic';

const ICE = 0xd8f1fb,
  ICE_LINE = 0x8cc6dd,
  CARD = 0xfffaf0,
  CARD_LINE = 0xe0cfb4;

/**
 * One ingredient's picture, about `s` units across, drawn round its centre. Each is a plain, familiar shape a child can
 * name aloud before spelling it.
 */
export function foodArt(word: Ingredient, s: number): Graphics {
  const g = new Graphics();
  const r = s / 2;
  switch (word) {
    case 'TEA':
      g.roundRect(-r * 0.6, -r * 0.45, r * 1.1, r * 1.05, r * 0.2)
        .fill(swatch.white.fill)
        .stroke({ width: 4, color: swatch.white.line });
      g.ellipse(-r * 0.05, -r * 0.4, r * 0.52, r * 0.12).fill(0xb4733c);
      g.arc(r * 0.55, r * 0.05, r * 0.24, -Math.PI / 2, Math.PI / 2).stroke({
        width: 5,
        color: swatch.white.line,
      });
      g.moveTo(-r * 0.2, -r * 0.65)
        .quadraticCurveTo(-r * 0.35, -r * 0.85, -r * 0.15, -r)
        .moveTo(r * 0.15, -r * 0.62)
        .quadraticCurveTo(0, -r * 0.82, r * 0.2, -r * 0.98)
        .stroke({ width: 3, color: 0xbfb8c8, cap: 'round' });
      break;
    case 'BUN':
      g.ellipse(0, r * 0.2, r * 0.85, r * 0.3).fill(0xc9813f);
      g.ellipse(0, 0, r * 0.85, r * 0.55)
        .fill(0xe0a05a)
        .stroke({ width: 4, color: 0xa86a2c });
      for (const [x, y] of [
        [-0.35, -0.2],
        [0.1, -0.32],
        [0.4, -0.12],
        [-0.05, -0.05],
      ])
        g.ellipse(x * r, y * r, r * 0.06, r * 0.035).fill(cream);
      break;
    case 'NUT':
      g.ellipse(0, r * 0.15, r * 0.55, r * 0.6)
        .fill(0xb47a45)
        .stroke({ width: 4, color: 0x7a4c24 });
      g.ellipse(0, -r * 0.4, r * 0.62, r * 0.25)
        .fill(0x8a5a2f)
        .stroke({ width: 4, color: 0x5e3a1a });
      g.rect(-r * 0.05, -r * 0.82, r * 0.1, r * 0.22).fill(0x5e3a1a);
      break;
    case 'BEAN':
      g.ellipse(0, 0, r * 0.75, r * 0.45)
        .fill(0xb6403c)
        .stroke({ width: 4, color: 0x7e2523 });
      g.ellipse(0, r * 0.1, r * 0.2, r * 0.12).fill(0x7e2523);
      g.ellipse(-r * 0.35, -r * 0.15, r * 0.15, r * 0.07).fill({ color: 0xffffff, alpha: 0.4 });
      break;
    case 'LIME':
      g.circle(0, 0, r * 0.7)
        .fill(0x86c94a)
        .stroke({ width: 4, color: 0x4f8a24 });
      g.circle(0, 0, r * 0.5).fill(0xd6f0a8);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        g.moveTo(0, 0)
          .lineTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48)
          .stroke({ width: 3, color: 0x9fd062 });
      }
      break;
    case 'ICE':
      g.roundRect(-r * 0.62, -r * 0.5, r * 0.9, r * 0.9, r * 0.15)
        .fill(ICE)
        .stroke({ width: 4, color: ICE_LINE });
      g.roundRect(-r * 0.12, -r * 0.2, r * 0.75, r * 0.75, r * 0.15)
        .fill(ICE)
        .stroke({ width: 4, color: ICE_LINE });
      g.moveTo(-r * 0.45, -r * 0.3)
        .lineTo(-r * 0.2, -r * 0.3)
        .moveTo(r * 0.05, 0)
        .lineTo(r * 0.3, 0)
        .stroke({ width: 4, color: 0xffffff, cap: 'round' });
      break;
    case 'PIE':
      g.poly([-r * 0.8, r * 0.4, r * 0.8, r * 0.4, r * 0.1, -r * 0.6])
        .fill(0xf2c26b)
        .stroke({ width: 4, color: 0xb9852f, join: 'round' });
      g.poly([-r * 0.8, r * 0.4, r * 0.8, r * 0.4, r * 0.72, r * 0.15, -r * 0.65, r * 0.15]).fill(0xc63b55);
      g.moveTo(-r * 0.8, r * 0.4)
        .lineTo(r * 0.8, r * 0.4)
        .stroke({ width: 8, color: 0xd99a45, cap: 'round' });
      break;
    case 'PEA':
      g.ellipse(0, 0, r * 0.9, r * 0.38)
        .fill(0x6fb33c)
        .stroke({ width: 4, color: 0x3f7a1c });
      for (const x of [-0.45, 0, 0.45]) g.circle(x * r, 0, r * 0.2).fill(0xa6de6a);
      break;
    case 'RICE':
      g.arc(0, -r * 0.05, r * 0.8, 0, Math.PI)
        .fill(swatch.blue.fill)
        .stroke({ width: 4, color: swatch.blue.line });
      g.ellipse(0, -r * 0.1, r * 0.74, r * 0.36).fill(0xffffff);
      for (const [x, y] of [
        [-0.4, -0.15],
        [-0.1, -0.3],
        [0.25, -0.2],
        [0.45, -0.05],
        [0, 0],
      ])
        g.ellipse(x * r, y * r, r * 0.08, r * 0.04).fill(0xe6e2d6);
      break;
    case 'CORN':
      g.ellipse(0, -r * 0.1, r * 0.32, r * 0.75)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line });
      for (let y = -0.6; y <= 0.5; y += 0.22)
        g.moveTo(-r * 0.25, y * r)
          .lineTo(r * 0.25, y * r)
          .stroke({ width: 2, color: swatch.yellow.line });
      g.poly([-r * 0.1, r * 0.75, -r * 0.6, r * 0.1, -r * 0.3, r * 0.75]).fill(swatch.green.fill);
      g.poly([r * 0.1, r * 0.75, r * 0.6, r * 0.1, r * 0.3, r * 0.75]).fill(swatch.green.line);
      break;
    case 'MELON':
      g.arc(0, -r * 0.3, r * 0.85, 0, Math.PI)
        .fill(0x5aa63a)
        .stroke({ width: 4, color: 0x3a7a24 });
      g.arc(0, -r * 0.3, r * 0.72, 0, Math.PI).fill(0xf48b9a);
      for (const x of [-0.4, -0.1, 0.2, 0.45])
        g.ellipse(x * r, -r * 0.05 + Math.abs(x) * r * 0.1, r * 0.04, r * 0.07).fill(ink);
      break;
    case 'PEAR':
      g.circle(0, r * 0.25, r * 0.5)
        .fill(0xc8d94a)
        .stroke({ width: 4, color: 0x8a9a24 });
      g.circle(0, -r * 0.2, r * 0.32)
        .fill(0xc8d94a)
        .stroke({ width: 4, color: 0x8a9a24 });
      g.circle(0, r * 0.05, r * 0.38).fill(0xc8d94a);
      g.rect(-r * 0.04, -r * 0.75, r * 0.08, r * 0.25).fill(0x7a4c24);
      g.ellipse(r * 0.18, -r * 0.62, r * 0.16, r * 0.07).fill(swatch.green.fill);
      break;
    case 'PLUM':
      g.circle(0, r * 0.1, r * 0.62)
        .fill(swatch.purple.fill)
        .stroke({ width: 4, color: swatch.purple.line });
      g.moveTo(0, -r * 0.45)
        .quadraticCurveTo(r * 0.12, r * 0.1, 0, r * 0.65)
        .stroke({ width: 3, color: swatch.purple.line });
      g.rect(-r * 0.04, -r * 0.72, r * 0.08, r * 0.25).fill(0x7a4c24);
      g.ellipse(-r * 0.25, -r * 0.1, r * 0.12, r * 0.07).fill({ color: 0xffffff, alpha: 0.4 });
      break;
  }
  return g;
}

/**
 * An order card: two ingredient pictures with a plus between them, each with its word once made. `chosen` outlines the
 * card;
 */
export function cardArt(
  w: number,
  h: number,
  order: readonly Ingredient[],
  made: readonly Ingredient[],
  chosen: boolean,
) {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 6, w, h - 6, 24).fill(chosen ? swatch.orange.line : CARD_LINE);
  g.roundRect(-w / 2, -h / 2, w, h - 6, 24)
    .fill(chosen ? 0xfff0d6 : CARD)
    .stroke({ width: chosen ? 6 : 4, color: chosen ? swatch.orange.fill : CARD_LINE });
  c.addChild(g);
  const pic = Math.min(w * 0.36, h * 0.55);
  const left = [...made];
  order.forEach((word, k) => {
    const x = (k === 0 ? -1 : 1) * w * 0.25;
    const f = foodArt(word, pic);
    f.position.set(x, -h * 0.1);
    c.addChild(f);
    const done = left.indexOf(word);
    if (done >= 0) {
      left.splice(done, 1);
      const l = label(word, 30, swatch.green.line);
      l.position.set(x, h * 0.3);
      c.addChild(l);
    } else {
      // A dash per letter, so the word's length shows before it is spelled.
      const d = new Graphics();
      const step = 20;
      for (let i = 0; i < word.length; i++) {
        const dx = x + (i - (word.length - 1) / 2) * step;
        d.moveTo(dx - 6, h * 0.32).lineTo(dx + 6, h * 0.32);
      }
      d.stroke({ width: 4, color: chosen ? swatch.orange.line : CARD_LINE, cap: 'round' });
      c.addChild(d);
    }
  });
  const plus = label('+', 34, CARD_LINE);
  plus.position.set(0, -h * 0.1);
  c.addChild(plus);
  return c;
}

/**
 * Level 4's order card: the first food, a plus, then the second food and its swap with an "or" between, each with its word
 * written small (grown-ups plan by counting letters). A made food's word turns green and the slot's other choice fades; a
 * plated order is pale green with a tick.
 */
export function swapCardArt(
  w: number,
  h: number,
  order: readonly Ingredient[],
  swap: Ingredient,
  made: readonly Ingredient[],
  chosen: boolean,
  plated: boolean,
) {
  const c = new Container();
  const g = new Graphics();
  const rim = plated ? swatch.green.line : chosen ? swatch.orange.line : CARD_LINE;
  g.roundRect(-w / 2, -h / 2 + 6, w, h - 6, 24).fill(rim);
  g.roundRect(-w / 2, -h / 2, w, h - 6, 24)
    .fill(plated ? 0xe8f6dc : chosen ? 0xfff0d6 : CARD)
    .stroke({
      width: chosen || plated ? 6 : 4,
      color: plated ? swatch.green.fill : chosen ? swatch.orange.fill : CARD_LINE,
    });
  c.addChild(g);
  const pic = Math.min(w * 0.27, h * 0.42);
  const col = w * 0.33;
  const second = made.find((m) => m === order[1] || m === swap);
  const foods: [Ingredient, number, boolean][] = [
    [order[0], -col, made.includes(order[0])],
    [order[1], 0, second === order[1]],
    [swap, col, second === swap],
  ];
  for (const [word, x, done] of foods) {
    const faded = (x !== -col && second !== undefined && !done) || (plated && !done);
    const f = foodArt(word, pic);
    f.position.set(x, -h * 0.14);
    f.alpha = faded ? 0.3 : 1;
    c.addChild(f);
    const l = label(word, done ? 28 : 24, done ? swatch.green.line : chosen ? swatch.orange.line : 0xa8957a);
    l.position.set(x, h * 0.28);
    l.alpha = faded ? 0.35 : 1;
    c.addChild(l);
  }
  const plus = label('+', 30, CARD_LINE);
  plus.position.set(-col / 2, -h * 0.14);
  const or = label('or', 22, CARD_LINE);
  or.position.set(col / 2, -h * 0.14);
  c.addChild(plus, or);
  if (plated) {
    const t = new Graphics();
    t.circle(w / 2 - 26, -h / 2 + 26, 18).fill(swatch.green.fill);
    t.moveTo(w / 2 - 35, -h / 2 + 26)
      .lineTo(w / 2 - 28, -h / 2 + 33)
      .lineTo(w / 2 - 16, -h / 2 + 18)
      .stroke({ width: 5, color: 0xffffff, cap: 'round', join: 'round' });
    c.addChild(t);
  }
  return c;
}

/** The counter the friend stands behind. */
export function counterArt(w: number) {
  const g = new Graphics();
  g.roundRect(-w / 2, -14, w, 28, 10)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  g.rect(-w / 2 + 16, 14, w - 32, 22).fill(wood.light);
  return g;
}

/** A letter tile on the rack; a used one is pale. */
export function tileArt(letter: string, size: number, used: boolean) {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-size / 2, -size / 2 + 5, size, size - 5, 16).fill(used ? 0xd9cdb8 : swatch.brown.light);
  g.roundRect(-size / 2, -size / 2, size, size - 6, 16)
    .fill(used ? 0xefe7da : cream)
    .stroke({ width: 4, color: used ? 0xd9cdb8 : swatch.brown.light });
  c.addChild(g);
  if (!used) {
    const l = label(letter, size * 0.55, ink);
    l.position.set(0, -2);
    c.addChild(l);
  }
  return c;
}

/**
 * A tray slot, empty or holding a letter. `state` colours it: `lifted` is the letter waiting to swap, `whole` means the
 * tray holds a whole ingredient's letters out of order.
 */
export function slotArt(size: number, letter: string | undefined, state: 'plain' | 'lifted' | 'whole') {
  const c = new Container();
  const fill = !letter
    ? 0xf3ecdf
    : state === 'lifted'
      ? swatch.yellow.light
      : state === 'whole'
        ? 0xffe6c4
        : cream;
  const line = !letter
    ? 0xd9cdb8
    : state === 'lifted'
      ? swatch.yellow.line
      : state === 'whole'
        ? swatch.orange.fill
        : swatch.brown.light;
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 14)
      .fill(fill)
      .stroke({ width: state === 'plain' ? 3 : 6, color: line }),
  );
  if (letter) {
    const l = label(letter, size * 0.55, ink);
    l.position.set(0, state === 'lifted' ? -8 : -2);
    c.addChild(l);
  }
  return c;
}

/** The back arrow: a letter off the tray, an ingredient apart, or the choice undone. */
export function backArt(s: number, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.orange : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 4, color: col.line });
  g.arc(4, 4, 22, Math.PI * 1.05, Math.PI * 2.35).stroke({ width: 8, color: cream, cap: 'round' });
  g.moveTo(-26, -8).lineTo(-16, 10).lineTo(-4, -6).closePath().fill(cream);
  return g;
}

/** The island and sticker picture: a plate with an ingredient and a lettered tile. */
export function iconArt(food: Ingredient = 'LIME') {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-60, -60, 120, 120, 26)
      .fill(swatch.orange.light)
      .stroke({ width: 4, color: swatch.orange.line }),
  );
  c.addChild(
    new Graphics()
      .ellipse(-8, 12, 46, 22)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: swatch.white.line }),
  );
  const f = foodArt(food, 64);
  f.position.set(-8, 0);
  c.addChild(f);
  const t = tileArt(food[0], 40, false);
  t.position.set(34, -32);
  c.addChild(t);
  return c;
}
