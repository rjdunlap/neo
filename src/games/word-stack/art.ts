import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';

const ROCK = 0xc9b79c,
  ROCK_LINE = 0x8f7b5f,
  GRASS = 0x9fd27f,
  GRASS_LINE = 0x6aa34f,
  OFF = { fill: 0xe6ddd0, line: 0xbcae9a };

/** The block colours, one per place on the bridge, so neighbouring words read apart. */
const BLOCKS = [swatch.orange, swatch.blue, swatch.purple, swatch.green];
export const blockColor = (i: number) => BLOCKS[i % BLOCKS.length];

/**
 * A cliff of `cells` letters' width with its top at y 0 running down `depth`: rock with grass along the top. `side` is
 * which way its edge faces the gap (1 right, -1 left), where a support mark shows.
 */
export function cliffArt(width: number, depth: number, side: 1 | -1) {
  const g = new Graphics();
  const x0 = side === 1 ? -width : 0;
  g.rect(x0, 0, width, depth).fill(ROCK).stroke({ width: 4, color: ROCK_LINE });
  for (let i = 1; i < 4; i++)
    g.moveTo(x0 + width * 0.15, (depth * i) / 4)
      .lineTo(x0 + width * 0.85, (depth * i) / 4 + 6)
      .stroke({ width: 3, color: ROCK_LINE, alpha: 0.5 });
  g.rect(x0, -8, width, 14).fill(GRASS).stroke({ width: 3, color: GRASS_LINE });
  return g;
}

/** A post rising from below the view to the deck, its top a support mark. */
export function postArt(cell: number, depth: number) {
  const g = new Graphics();
  const w = Math.max(14, cell * 0.28);
  g.rect(-w / 2, 0, w, depth)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  return g;
}

/** A support mark: a small yellow wedge under the deck, where a block can rest. */
export function supportArt(cell: number) {
  const s = Math.max(10, cell * 0.2);
  return new Graphics()
    .poly([-s, s * 1.4, s, s * 1.4, 0, 0])
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line, join: 'round' });
}

/** A word block: one segment per letter, `cell` wide each, its left end at x 0 and its top at y 0. */
export function blockArt(
  word: string,
  cell: number,
  color: { fill: number; line: number },
  settled: boolean,
) {
  const c = new Container();
  const w = word.length * cell;
  const g = new Graphics();
  g.roundRect(0, 4, w, cell, 12).fill(color.line);
  g.roundRect(0, 0, w, cell - 4, 12)
    .fill(color.fill)
    .stroke({ width: 4, color: color.line });
  for (let i = 1; i < word.length; i++)
    g.moveTo(i * cell, 6)
      .lineTo(i * cell, cell - 10)
      .stroke({ width: 3, color: color.line, alpha: 0.6 });
  if (settled) g.roundRect(6, 4, w - 12, 6, 3).fill({ color: cream, alpha: 0.6 });
  c.addChild(g);
  [...word].forEach((ch, i) => {
    const l = label(ch, cell * 0.56, cream);
    l.position.set((i + 0.5) * cell, (cell - 4) / 2);
    c.addChild(l);
  });
  return c;
}

/** Where the tray's word would land: a dashed outline along the deck. */
export function ghostArt(length: number, cell: number) {
  const g = new Graphics();
  const w = length * cell;
  for (let x = 0; x < w; x += 22) g.moveTo(x, 0).lineTo(Math.min(x + 12, w), 0);
  for (let x = 0; x < w; x += 22) g.moveTo(x, cell - 4).lineTo(Math.min(x + 12, w), cell - 4);
  g.moveTo(0, 0)
    .lineTo(0, cell - 4)
    .moveTo(w, 0)
    .lineTo(w, cell - 4);
  g.stroke({ width: 4, color: ink, alpha: 0.45 });
  return g;
}

/** A rack tile: a cream letter square, greyed when a block or the tray holds it. */
export function tileArt(ch: string, s: number, used: boolean) {
  const c = new Container();
  const col = used ? OFF : wood;
  c.addChild(
    new Graphics()
      .roundRect(-s / 2, -s / 2 + 5, s, s, 18)
      .fill(col.line)
      .roundRect(-s / 2, -s / 2, s, s, 18)
      .fill(used ? 0xf1ece4 : cream)
      .stroke({ width: 5, color: col.line }),
  );
  const l = label(ch, s * 0.56, used ? OFF.line : ink);
  c.addChild(l);
  return c;
}

/** A small tray letter: the word being spelled. */
export function trayLetterArt(ch: string, s: number) {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-s / 2, -s / 2, s, s, 12)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: swatch.yellow.line }),
  );
  c.addChild(label(ch, s * 0.58, ink));
  return c;
}

/** The tray: a pale shelf the spelled letters sit on. */
export function trayArt(w: number, h: number) {
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 22)
    .fill({ color: cream, alpha: 0.75 })
    .stroke({ width: 4, color: wood.line, alpha: 0.6 });
}

function disc(s: number, col: { fill: number; line: number }) {
  return new Graphics()
    .roundRect(-s / 2, -s / 2 + 5, s, s, s / 3)
    .fill(col.line)
    .roundRect(-s / 2, -s / 2, s, s, s / 3)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
}

/** The block button: a little block with a plus, green when the tray holds letters. */
export function makeArt(w: number, h: number, live: boolean) {
  const col = live ? swatch.green : OFF;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2 + 5, w, h, 30)
    .fill(col.line)
    .roundRect(-w / 2, -h / 2, w, h, 30)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  g.roundRect(-40, -6, 54, 30, 6).fill(cream);
  g.moveTo(-26, -6).lineTo(-26, 24).moveTo(-12, -6).lineTo(-12, 24).moveTo(2, -6).lineTo(2, 24);
  g.stroke({ width: 3, color: col.line });
  g.moveTo(32, -26)
    .lineTo(32, 2)
    .moveTo(18, -12)
    .lineTo(46, -12)
    .stroke({ width: 8, color: cream, cap: 'round' });
  return g;
}

/** The back arrow: takes the last letter, or the last block, back. */
export function backArt(s: number, live: boolean) {
  const col = live ? swatch.orange : OFF;
  const g = disc(s, col);
  g.arc(4, 4, 22, Math.PI * 1.05, Math.PI * 2.35).stroke({ width: 8, color: cream, cap: 'round' });
  g.moveTo(-26, -8).lineTo(-16, 10).lineTo(-4, -6).closePath().fill(cream);
  return g;
}

/** Go: a round blue button with footprints crossing a little bridge. */
export function goArt(s: number, live: boolean) {
  const col = live ? swatch.blue : OFF;
  const g = new Graphics();
  g.circle(0, 5, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  g.roundRect(-40, 14, 80, 14, 5).fill(cream);
  for (const [x, y] of [
    [-22, -2],
    [-6, -16],
    [10, -2],
    [26, -16],
  ])
    g.ellipse(x, y, 7, 9).fill(cream);
  return g;
}

/** The island and sticker picture: a word block bridging a little gap, a frog on top. */
export function iconArt(word = 'BOAT') {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-60, -60, 120, 120, 26).fill(0xcfe6f2).stroke({ width: 4, color: ROCK_LINE }),
  );
  const left = cliffArt(30, 40, 1);
  left.position.set(-30, 18);
  const right = cliffArt(30, 40, -1);
  right.position.set(30, 18);
  c.addChild(left, right);
  const cell = 22;
  const b = blockArt(word, cell, swatch.orange, true);
  b.position.set((-word.length * cell) / 2, 18 - cell);
  c.addChild(b);
  return c;
}
