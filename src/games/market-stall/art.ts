import { Container, Graphics, Rectangle } from 'pixi.js';
import type { CRITTERS } from '../../art/critter';
import { ink, swatch, wood, type ColorName, type Swatch } from '../../art/palette';
import { prop } from '../../art/props';
import { label } from '../../ui/text';
import { tile } from '../shared';
import { coinArt, GOODS } from './common';
import {
  CARD_HIT,
  COIN_R,
  compareDots,
  GOOD_HIT,
  type goodPlacement,
  hasPips,
  MORE_BUTTON,
  PIP_NUMERAL,
  pips,
  type stripLayout,
  type StallId,
  TAG,
  tagMarks,
  type tenStrip,
  TOTAL_SLATE,
} from './logic';

// The stall's drawing, imported only by `game.ts` (and the shelf round it starts), so it stays in the lazy chunk. Each
// helper builds a node or draws into a given `Graphics`; the game decides what is drawn and where.

/** Round-only scenery and stock; GOODS above remains the six-fruit sticker recipe. */
export const STALLS = {
  fruit: { awning: 'red', keeper: 'pig', goods: GOODS },
  flower: {
    awning: 'purple',
    keeper: 'cat',
    goods: [
      { kind: 'flower', color: 'pink', name: 'pink flower' },
      { kind: 'flower', color: 'yellow', name: 'yellow flower' },
      { kind: 'flower', color: 'purple', name: 'purple flower' },
      { kind: 'flower', color: 'blue', name: 'blue flower' },
    ],
  },
  balloon: {
    awning: 'teal',
    keeper: 'bear',
    goods: [
      { kind: 'balloon', color: 'red', name: 'red balloon' },
      { kind: 'balloon', color: 'yellow', name: 'yellow balloon' },
      { kind: 'balloon', color: 'blue', name: 'blue balloon' },
      { kind: 'balloon', color: 'pink', name: 'pink balloon' },
    ],
  },
  bakery: {
    awning: 'orange',
    keeper: 'dog',
    goods: [
      { kind: 'loaf', color: 'orange', name: 'loaf of bread' },
      { kind: 'bun', color: 'yellow', name: 'bun' },
      { kind: 'cupcake', color: 'pink', name: 'cupcake' },
      { kind: 'cookie', color: 'orange', name: 'cookie' },
    ],
  },
} satisfies Record<StallId, { awning: ColorName; keeper: keyof typeof CRITTERS; goods: typeof GOODS }>;

/** A coin for the stall: at the first levels it also shows its value as pips, on a layer of its own (fresh 2). */
export function shopCoin(value: number, level: number): Container {
  const c = coinArt(value);
  if (!hasPips(level)) return c;
  const r = COIN_R[value];
  // Shrink and lift the numeral so the pips sit clear of it.
  c.children[1].scale.set(PIP_NUMERAL.scale);
  c.children[1].y = r * PIP_NUMERAL.y;
  const g = new Graphics();
  for (const d of pips(value, r)) g.circle(d.x, d.y, d.r).fill(ink);
  c.addChild(g);
  return c;
}

/** A price tag: the numeral and counting dots; from 11, a ten bar for the first ten and dots for the ones (`tagMarks`). */
export function tagArt(price: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-TAG.w / 2, -TAG.h / 2, TAG.w, TAG.h, 16)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line })
      .circle(0, TAG.hole.y, TAG.hole.r)
      .fill(wood.line),
  );
  const marks = tagMarks(price);
  const n = label(String(price), marks.numeral.size, ink);
  n.y = marks.numeral.y;
  c.addChild(n);
  const g = new Graphics();
  if (marks.bar) {
    const { x, y, cell, h } = marks.bar;
    for (let i = 0; i < 10; i++)
      g.rect(x + i * cell, y, cell, h)
        .fill(swatch.green.fill)
        .stroke({ width: 1.5, color: swatch.green.line });
    g.rect(x, y, cell * 10, h).stroke({ width: 3, color: swatch.green.line });
  }
  for (const d of marks.dots) g.circle(d.x, d.y, d.r).fill(swatch.green.fill);
  c.addChild(g);
  return c;
}

/** The purse the coins were tipped out of, open on the counter (purse levels). */
export function pouchArt(): Graphics {
  const sw = swatch.brown;
  const g = new Graphics();
  g.moveTo(-50, -30)
    .bezierCurveTo(-80, 10, -60, 50, 0, 50)
    .bezierCurveTo(60, 50, 80, 10, 50, -30)
    .closePath()
    .fill(sw.fill)
    .stroke({ width: 5, color: sw.line, join: 'round' });
  g.ellipse(0, -32, 54, 14).fill(sw.line);
  g.roundRect(-58, -16, 116, 12, 6).fill(swatch.red.fill);
  g.position.set(0, -48);
  return g;
}

/** The More, please button's drawing: an open shell purse with a plus beside it. */
export function morePurseArt(): Container {
  const c = new Container();
  const purse = pouchArt();
  purse.scale.set(0.8);
  purse.position.set(-14, 22);
  const plus = new Graphics()
    .circle(0, 0, 24)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line })
    .rect(-12, -4, 24, 8)
    .rect(-4, -12, 8, 24)
    .fill(0xffffff);
  plus.position.set(38, -34);
  c.addChild(purse, plus);
  return c;
}

/** The bell she rings to pay. */
export function bellArt(): Graphics {
  const g = new Graphics();
  g.poly([-26, 14, -20, -14, 0, -26, 20, -14, 26, 14])
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
  g.roundRect(-32, 12, 64, 10, 5).fill(swatch.yellow.line).circle(0, -30, 6).fill(swatch.yellow.line);
  return g;
}

/** The stall: an awning with stripes and a scalloped edge, two posts and a counter, its top at `cy`. */
export function drawStall(s: Graphics, cx: number, cy: number, awningTop: number, awning: Swatch) {
  s.rect(cx - 330, awningTop + 10, 20, cy - awningTop - 10)
    .rect(cx + 310, awningTop + 10, 20, cy - awningTop - 10)
    .fill(wood.fill);
  for (let i = 0; i < 8; i++)
    s.rect(cx - 340 + i * 85, awningTop, 85, 56).fill(i % 2 ? 0xffffff : awning.fill);
  s.rect(cx - 340, awningTop, 680, 56).stroke({ width: 5, color: awning.line });
  // Scalloped edge hanging below the stripes.
  for (let i = 0; i < 8; i++)
    s.moveTo(cx - 340 + i * 85, awningTop + 56).arc(
      cx - 297.5 + i * 85,
      awningTop + 56,
      42.5,
      Math.PI,
      0,
      true,
    );
  s.fill(awning.fill);
  s.roundRect(cx - 360, cy, 720, 50, 14)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line });
  s.rect(cx - 340, cy + 50, 680, 200)
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line });
}

/** The green mat on the front of the stall where coins go. */
export function drawCounterMat(g: Graphics, w: number, h: number) {
  g.roundRect(-w / 2, -h / 2, w, h, 26)
    .fill(swatch.green.light)
    .stroke({ width: 5, color: swatch.green.line });
}

/** The slate's white board, behind the running total. */
export function slateArt(): Graphics {
  return new Graphics()
    .roundRect(-TOTAL_SLATE.w / 2, -TOTAL_SLATE.h / 2, TOTAL_SLATE.w, TOTAL_SLATE.h, 12)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line });
}

const GLOW = { color: swatch.yellow.fill, alpha: 0.85 };

/** The hint's glow behind a number card (purse levels). */
export function drawCardGlow(g: Graphics) {
  g.roundRect(-CARD_HIT.w / 2 - 14, -CARD_HIT.h / 2 - 14, CARD_HIT.w + 28, CARD_HIT.h + 28, 26).fill(GLOW);
}

/** The glow behind a purse coin (Which coin?, and the lesson's coin that fits). */
export function drawCoinGlow(g: Graphics) {
  g.circle(0, 0, 66).fill(GLOW);
}

/** The glow behind the More, please button (sell level). */
export function drawMoreGlow(g: Graphics) {
  g.roundRect(-MORE_BUTTON / 2 - 14, -MORE_BUTTON / 2 - 14, MORE_BUTTON + 28, MORE_BUTTON + 28, 32).fill(
    GLOW,
  );
}

/** A number card for the purse levels: the number on a white tile. */
export function cardArt(n: number): Container {
  const node = new Container();
  node.addChild(tile(104, 110, 'white'), label(String(n), 52, ink));
  return node;
}

/** The green ring a picked good wears (afford level), hidden until picked. */
export function pickRingArt(): Graphics {
  const ring = new Graphics()
    .roundRect(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h, 24)
    .stroke({ width: 8, color: swatch.green.line });
  ring.visible = false;
  return ring;
}

/** A good on the shelf with its tag above it, the whole good one tap target; `ring` goes behind it. */
export function goodArt(
  good: (typeof GOODS)[number],
  place: ReturnType<typeof goodPlacement>,
  price: number,
  ring: Graphics,
): Container {
  const node = new Container();
  const art = prop(good.kind, good.color);
  art.scale.set(place.scale);
  art.y = place.y;
  const tag = tagArt(price);
  tag.y = -150;
  node.addChild(ring, art, tag);
  node.hitArea = new Rectangle(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h);
  return node;
}

/** A good with its tag above it, laid straight on the stall at its placement (the counting orders and a lesson's example). */
export function addGood(
  into: Container,
  good: (typeof GOODS)[number],
  place: ReturnType<typeof goodPlacement>,
  price: number,
) {
  const art = prop(good.kind, good.color);
  art.scale.set(place.scale);
  art.position.set(place.x, place.y);
  const tag = tagArt(price);
  tag.position.set(art.x, -150);
  into.addChild(art, tag);
}

/** The hint's glow behind the goods at these shelf positions. */
export function drawShelfGlow(g: Graphics, xs: readonly number[]) {
  for (const x of xs)
    g.roundRect(
      x - GOOD_HIT.w / 2 - 12,
      GOOD_HIT.y - GOOD_HIT.h / 2 - 12,
      GOOD_HIT.w + 24,
      GOOD_HIT.h + 24,
      30,
    ).fill(GLOW);
}

/** Which costs more?'s miss: both prices as rows of dots on the counter, each with its numeral. */
export function compareArt(prices: readonly number[]): Container {
  const c = new Container();
  c.eventMode = 'none';
  const g = new Graphics();
  for (const row of compareDots(prices)) {
    for (const d of row.dots)
      g.circle(d.x, d.y, 14).fill(swatch.green.fill).stroke({ width: 3, color: swatch.green.line });
    const n = label(String(row.dots.length), 34, ink);
    n.position.set(row.numeral.x, row.numeral.y);
    c.addChild(n);
  }
  c.addChildAt(g, 0);
  return c;
}

/** The change levels' ten strip: price cells green, change yellow, the rest white; too much turns the edge red. */
export function drawTenStrip(
  g: Graphics,
  { cells, over }: ReturnType<typeof tenStrip>,
  at: ReturnType<typeof stripLayout>,
) {
  cells.forEach((cell, i) => {
    const fill = cell === 'price' ? swatch.green.fill : cell === 'change' ? swatch.yellow.fill : 0xffffff;
    const r = at.cells[i];
    g.rect(r.x, r.y, r.w, r.h).fill(fill).stroke({ width: 2, color: ink });
  });
  g.roundRect(at.frame.x, at.frame.y, at.frame.w, at.frame.h, 6).stroke({
    width: 4,
    color: over ? swatch.red.line : wood.line,
  });
}
