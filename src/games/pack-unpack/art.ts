import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import type { Card, Goods, Stamp, Stop } from './logic';

const CARD = 0xfffaf0,
  CARD_LINE = 0xe0cfb4,
  ROAD = 0xe9d3ad,
  ROAD_LINE = 0xc9a876;

/** Each word part's colour, so UN and RE read as parts added to PACK. */
export const PART_COLOR: Record<Stamp, number> = {
  PACK: swatch.brown.line,
  UN: swatch.blue.line,
  RE: swatch.purple.line,
};

/** One kind of goods, about `s` units across, drawn round its centre. */
export function goodsArt(g0: Goods, s: number): Graphics {
  const g = new Graphics();
  const r = s / 2;
  switch (g0) {
    case 'APPLES':
      for (const [x, y] of [
        [-0.35, 0.15],
        [0.35, 0.15],
        [0, -0.3],
      ]) {
        g.circle(x * r, y * r, r * 0.38)
          .fill(swatch.red.fill)
          .stroke({ width: 3, color: swatch.red.line });
        g.rect(x * r - 2, y * r - r * 0.5, 4, r * 0.16).fill(0x7a4c24);
        g.ellipse(x * r - r * 0.12, y * r - r * 0.1, r * 0.08, r * 0.05).fill({
          color: 0xffffff,
          alpha: 0.5,
        });
      }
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
      ])
        g.ellipse(x * r, y * r, r * 0.06, r * 0.035).fill(cream);
      break;
    case 'CARROTS':
      for (const dx of [-0.3, 0.3]) {
        g.poly([dx * r - r * 0.18, -r * 0.35, dx * r + r * 0.18, -r * 0.35, dx * r, r * 0.8])
          .fill(swatch.orange.fill)
          .stroke({ width: 3, color: swatch.orange.line, join: 'round' });
        g.poly([dx * r, -r * 0.35, dx * r - r * 0.2, -r * 0.8, dx * r + r * 0.05, -r * 0.45]).fill(
          swatch.green.fill,
        );
        g.poly([dx * r, -r * 0.35, dx * r + r * 0.2, -r * 0.8, dx * r - r * 0.05, -r * 0.45]).fill(
          swatch.green.line,
        );
      }
      break;
    case 'FISH':
      g.ellipse(-r * 0.1, 0, r * 0.65, r * 0.38)
        .fill(swatch.blue.fill)
        .stroke({ width: 3, color: swatch.blue.line });
      g.poly([r * 0.45, 0, r * 0.9, -r * 0.35, r * 0.9, r * 0.35])
        .fill(swatch.blue.fill)
        .stroke({ width: 3, color: swatch.blue.line, join: 'round' });
      g.circle(-r * 0.45, -r * 0.08, r * 0.08).fill(ink);
      break;
  }
  return g;
}

/** A row of goods pictures, centred on (0, 0). */
export function goodsRow(goods: readonly Goods[], s: number) {
  const c = new Container();
  goods.forEach((g, k) => {
    const a = goodsArt(g, s);
    a.position.set((k - (goods.length - 1) / 2) * s * 1.05, 0);
    c.addChild(a);
  });
  return c;
}

/** The crate on the cart, with what is packed in it peeking out. */
export function crateArt(s: number, packed: readonly Goods[]) {
  const c = new Container();
  if (packed.length) {
    const top = goodsRow(packed, s * 0.5);
    top.position.set(0, -s * 0.35);
    c.addChild(top);
  }
  const g = new Graphics();
  g.roundRect(-s / 2, -s * 0.35, s, s * 0.6, 8)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  g.moveTo(-s / 2 + 6, -s * 0.05)
    .lineTo(s / 2 - 6, -s * 0.05)
    .stroke({ width: 3, color: wood.line });
  c.addChild(g);
  return c;
}

/** The cart: a flat bed on two wheels, drawn with its bed at y = 0. */
export function cartArt(w: number) {
  const g = new Graphics();
  g.roundRect(-w / 2, -6, w, 20, 6)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
  for (const x of [-w * 0.3, w * 0.3])
    g.circle(x, 22, w * 0.13)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line })
      .circle(x, 22, 4)
      .fill(wood.line);
  g.moveTo(w / 2, 4)
    .lineTo(w / 2 + w * 0.25, -10)
    .stroke({ width: 5, color: wood.line, cap: 'round' });
  return g;
}

/** The road under the stops. */
export function roadArt(x0: number, x1: number, y: number) {
  return new Graphics()
    .roundRect(x0, y - 4, x1 - x0, 40, 20)
    .fill(ROAD)
    .stroke({ width: 3, color: ROAD_LINE });
}

/**
 * A give stop's picture: a stall with an awning and its goods on the counter (until they are packed), and the place's
 * name colour. `taken` leaves the counter empty.
 */
export function stallArt(w: number, h: number, stop: Extract<Stop, { kind: 'give' }>, taken: boolean) {
  const c = new Container();
  const col =
    stop.place === 'orchard' || stop.place === 'garden'
      ? swatch.green
      : stop.place === 'pond'
        ? swatch.blue
        : stop.place === 'bakery'
          ? swatch.orange
          : swatch.red;
  const sw = Math.min(w - 10, 170);
  const g = new Graphics();
  g.rect(-sw / 2 + 8, -h * 0.25, 10, h * 0.6).fill(wood.line);
  g.rect(sw / 2 - 18, -h * 0.25, 10, h * 0.6).fill(wood.line);
  // The awning: stripes.
  const n = 5;
  for (let k = 0; k < n; k++)
    g.rect(-sw / 2 + (k * sw) / n, -h * 0.42, sw / n, h * 0.18).fill(k % 2 ? cream : col.fill);
  g.rect(-sw / 2, -h * 0.42, sw, h * 0.18).stroke({ width: 3, color: col.line });
  g.roundRect(-sw / 2, h * 0.08, sw, h * 0.16, 6)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  c.addChild(g);
  if (!taken) {
    const goods = goodsRow(stop.goods, Math.min(h * 0.32, (sw - 20) / (stop.goods.length * 1.05)));
    goods.position.set(0, -h * 0.02);
    c.addChild(goods);
  }
  return c;
}

/** A thought bubble with what a friend wants; `got` ticks it. */
export function wantArt(goods: readonly Goods[], got: boolean, s = 48) {
  const c = new Container();
  const bw = goods.length * s * 1.05 + 26;
  const g = new Graphics();
  g.roundRect(-bw / 2, -s * 0.8, bw, s * 1.6, s * 0.6)
    .fill(got ? swatch.green.light : swatch.white.fill)
    .stroke({ width: 3, color: got ? swatch.green.line : CARD_LINE });
  g.circle(-bw / 2 + 14, s * 0.95, 8)
    .fill(swatch.white.fill)
    .stroke({ width: 3, color: CARD_LINE });
  c.addChild(g);
  c.addChild(goodsRow(goods, s));
  return c;
}

/** The bumpy bridge: an arch of planks over water. */
export function bridgeArt(w: number, h: number) {
  const g = new Graphics();
  const bw = Math.min(w - 10, 180);
  g.ellipse(0, h * 0.3, bw / 2 + 6, h * 0.12).fill(swatch.blue.light);
  g.moveTo(-bw / 2, h * 0.28)
    .quadraticCurveTo(0, -h * 0.15, bw / 2, h * 0.28)
    .stroke({ width: 16, color: wood.fill, cap: 'round' });
  for (let k = -3; k <= 3; k++) {
    const x = (k / 3.5) * (bw / 2);
    const y = h * 0.28 - (1 - (x / (bw / 2)) ** 2) * h * 0.21;
    g.moveTo(x, y - 9)
      .lineTo(x, y + 9)
      .stroke({ width: 3, color: wood.line });
  }
  // Bumps: a stone or two.
  g.circle(-bw * 0.15, h * 0.03, 6).fill(0x9a958c);
  g.circle(bw * 0.2, h * 0.06, 5).fill(0x9a958c);
  return g;
}

/** A card's word, PACK in brown with its word part in its own colour. */
export function cardWord(card: Card, size: number) {
  const c = new Container();
  const part = card === 'UNPACK' ? 'UN' : card === 'REPACK' ? 'RE' : '';
  const a = label(part, size, part === 'UN' ? PART_COLOR.UN : PART_COLOR.RE);
  const b = label('PACK', size, PART_COLOR.PACK);
  const aw = part ? a.width : 0;
  const total = aw + b.width;
  if (part) {
    a.position.set(-total / 2 + aw / 2, 0);
    c.addChild(a);
  } else a.destroy();
  b.position.set(-total / 2 + aw + b.width / 2, 0);
  c.addChild(b);
  return c;
}

/**
 * A stop's card slot: dashed when empty, else the card's word with a small preview of what it will do (into the crate,
 * out of the crate, back into the crate). `glow` outlines it in yellow while a hint points here.
 */
export function slotArt(w: number, h: number, card: Card | null, state: 'plain' | 'done' | 'trouble') {
  const c = new Container();
  const g = new Graphics();
  if (!card) {
    g.roundRect(-w / 2, -h / 2, w, h, 18)
      .fill(0xf6f0e4)
      .stroke({ width: 4, color: CARD_LINE });
    g.moveTo(-14, 0)
      .lineTo(14, 0)
      .moveTo(0, -14)
      .lineTo(0, 14)
      .stroke({ width: 6, color: CARD_LINE, cap: 'round' });
    c.addChild(g);
    return c;
  }
  const line = state === 'trouble' ? swatch.red.line : state === 'done' ? swatch.green.line : CARD_LINE;
  g.roundRect(-w / 2, -h / 2 + 5, w, h - 5, 18).fill(line);
  g.roundRect(-w / 2, -h / 2, w, h - 6, 18)
    .fill(state === 'trouble' ? 0xffe4e0 : state === 'done' ? 0xe8f6dc : CARD)
    .stroke({ width: 4, color: line });
  c.addChild(g);
  const word = cardWord(card, Math.min(34, w / 5.2));
  word.position.set(0, -h * 0.18);
  c.addChild(word);
  const p = previewArt(card, Math.min(46, h * 0.4));
  p.position.set(0, h * 0.2);
  c.addChild(p);
  return c;
}

/** The preview on a card: a little crate with an arrow in (PACK), out (UNPACK) or curling back in (REPACK). */
export function previewArt(card: Card, s: number) {
  const g = new Graphics();
  g.roundRect(-s * 0.45, -s * 0.05, s * 0.9, s * 0.45, 4)
    .fill(wood.light)
    .stroke({ width: 3, color: wood.line });
  const col = card === 'UNPACK' ? PART_COLOR.UN : card === 'REPACK' ? PART_COLOR.RE : PART_COLOR.PACK;
  const x = card === 'UNPACK' ? s * 0.75 : -s * 0.75;
  if (card === 'UNPACK') {
    g.moveTo(0, 0)
      .quadraticCurveTo(s * 0.3, -s * 0.55, x, -s * 0.1)
      .stroke({ width: 5, color: col, cap: 'round' });
    g.poly([x, -s * 0.1, x - s * 0.22, -s * 0.12, x - s * 0.06, -s * 0.3]).fill(col);
  } else {
    if (card === 'REPACK') g.circle(x, -s * 0.05, s * 0.18).stroke({ width: 4, color: col });
    g.moveTo(x, -s * 0.1)
      .quadraticCurveTo(-s * 0.3, -s * 0.55, 0, -s * 0.05)
      .stroke({ width: 5, color: col, cap: 'round' });
    g.poly([0, 0, -s * 0.2, -s * 0.12, s * 0.05, -s * 0.22]).fill(col);
  }
  return g;
}

/** A stamp button: PACK, UN or RE in its colour; `picked` lifts it. */
export function stampArt(stamp: Stamp, w: number, h: number, picked: boolean) {
  const c = new Container();
  const col = PART_COLOR[stamp];
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 6, w, h - 6, 22).fill(col);
  g.roundRect(-w / 2, -h / 2 - (picked ? 6 : 0), w, h - 6, 22)
    .fill(picked ? swatch.yellow.light : cream)
    .stroke({ width: picked ? 7 : 4, color: picked ? swatch.yellow.line : col });
  c.addChild(g);
  const l = label(stamp === 'PACK' ? 'PACK' : `${stamp}-`, Math.min(44, w / 3.4), col);
  l.position.set(0, -4 - (picked ? 6 : 0));
  c.addChild(l);
  return c;
}

/** Go: a green button with a wheel and an arrow. */
export function goArt(w: number, h: number, live: boolean) {
  const c = new Container();
  const col = live ? swatch.green : { fill: 0xe6ddd0, line: 0xbcae9a, light: 0xf3ecdf };
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 6, w, h - 6, 26).fill(col.line);
  g.roundRect(-w / 2, -h / 2, w, h - 6, 26)
    .fill(col.fill)
    .stroke({ width: 4, color: col.line });
  g.poly([w * 0.12, -h * 0.2, w * 0.32, -4, w * 0.12, h * 0.15]).fill(cream);
  c.addChild(g);
  const l = label('Go', Math.min(42, h * 0.38), cream);
  l.position.set(-w * 0.1, -4);
  c.addChild(l);
  return c;
}

/** The island and sticker picture: the crate on its cart with goods, and an UN tile. */
export function iconArt(goods: Goods = 'APPLES') {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-60, -60, 120, 120, 26)
      .fill(swatch.blue.light)
      .stroke({ width: 4, color: swatch.blue.line }),
  );
  const cart = cartArt(80);
  cart.position.set(-6, 22);
  c.addChild(cart);
  const crate = crateArt(60, [goods]);
  crate.position.set(-6, 14);
  c.addChild(crate);
  const tag = new Graphics()
    .roundRect(-22, -16, 44, 32, 8)
    .fill(cream)
    .stroke({ width: 3, color: PART_COLOR.UN });
  tag.position.set(30, -38);
  c.addChild(tag);
  const t = label('UN', 22, PART_COLOR.UN);
  t.position.set(30, -39);
  c.addChild(t);
  return c;
}

// ---- level 4, Which way round ----

/**
 * Goods one above another, bottom first, the bottom one centred on (0, 0) and each next one `s * 0.9` higher; `topRing`
 * puts the top one on a darker-outlined tile so what comes out next is plain. The crate's stack and the market's sign.
 */
export function goodsStack(goods: readonly Goods[], s: number, topRing = false) {
  const c = new Container();
  goods.forEach((g, k) => {
    const y = -k * s * 0.9;
    if (topRing && k === goods.length - 1)
      c.addChild(
        new Graphics()
          .roundRect(-s * 0.6, y - s * 0.48, s * 1.2, s * 0.96, s * 0.24)
          .fill(cream)
          .stroke({ width: 4, color: ink }),
      );
    const a = goodsArt(g, s);
    a.position.set(0, y);
    c.addChild(a);
  });
  return c;
}

/** The bench where loose goods are repacked: a slatted seat on two legs, about `w` wide. */
export function benchArt(w: number) {
  const g = new Graphics();
  const bw = Math.min(w, 150);
  for (const x of [-bw * 0.36, bw * 0.36])
    g.rect(x - 6, -bw * 0.04, 12, bw * 0.26).fill(wood.line);
  g.roundRect(-bw / 2, -bw * 0.32, bw, bw * 0.12, 6)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  g.roundRect(-bw / 2, -bw * 0.12, bw, bw * 0.12, 6)
    .fill(wood.light)
    .stroke({ width: 3, color: wood.line });
  return g;
}

/** A tile's visiting-order number: a yellow disc with the number. */
export function badgeArt(n: number, r: number) {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, r)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: swatch.yellow.line }),
  );
  const t = label(String(n), r * 1.15, ink);
  t.position.set(0, -1);
  c.addChild(t);
  return c;
}

/** A stop's tile on the map: paper with a rim, green once the cart has done its stop, red where a trip stopped. */
export function tileArt(w: number, h: number, state: 'plain' | 'done' | 'trouble') {
  const line = state === 'trouble' ? swatch.red.line : state === 'done' ? swatch.green.line : CARD_LINE;
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 18)
    .fill(state === 'trouble' ? 0xffe4e0 : state === 'done' ? 0xe8f6dc : 0xfffdf7)
    .stroke({ width: 4, color: line });
}
