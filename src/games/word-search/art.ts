// Word Search's drawing: the paper, stones, found-word bands, the marking glow, the word list's marks, level 8's picture
// tiles, the slide edges and the touch buttons. Imported only by `game.ts`, so it stays in the lazy chunk; what the listing
// also draws stays in `common.ts`.

import { Container, Graphics, type Text } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { typingPicture } from '../../art/word-pictures';
import { label } from '../../ui/text';
import { PAPER } from './common';
import { SCHOOL_TOUCH, type Slot, type Viewport } from './layout';

/** Each found word's band and list dot take the next of these, in list order. */
const BAND_COLORS: ColorName[] = ['pink', 'blue', 'green', 'orange', 'purple', 'teal', 'yellow', 'red'];
/** An unfound picture tile's paper: pale green, since some pictures (the hen, the rain cloud) are white. */
const TILE_FILL = 0xe6f3d8;
/** A found word's strike-through, the message's blanks and the tile's speaker. */
export const GREY = 0x7a746a;
/** An unfound list dot's and tile's outline, and the stones. */
const PALE = 0xb9b0a0;
/** A found word's grey in the written list. */
export const FOUND_GREY = 0x9a948a;

const band = (i: number) => swatch[BAND_COLORS[i % BAND_COLORS.length]];

type Pt = { x: number; y: number };

/** The grid's paper with its wooden edge: the touch window's frame, or the couch grid's sheet. */
export function drawPaper(g: Graphics, x: number, y: number, w: number, h: number) {
  return g.roundRect(x, y, w, h, 18).fill(PAPER).stroke({ width: 5, color: 0x9c6b3c });
}

/** Level 6: one blank of the message, a short line at `base` centred on `cx`. */
export function drawBlank(g: Graphics, cx: number, base: number, slot: number) {
  g.moveTo(cx - slot * 0.36, base)
    .lineTo(cx + slot * 0.36, base)
    .stroke({ width: 3, color: GREY, cap: 'round' });
}

/** Level 6: a stone filling a square no word or message letter uses. */
export function drawStone(g: Graphics, c: Pt, cell: number) {
  const rx = cell * 0.3,
    ry = cell * 0.22;
  g.ellipse(c.x, c.y + 2, rx, ry)
    .fill(PALE)
    .stroke({ width: 2, color: 0x8f8676 });
  g.ellipse(c.x - rx * 0.3, c.y - ry * 0.25, rx * 0.35, ry * 0.25).fill({ color: 0xffffff, alpha: 0.45 });
}

/** The band over found word `i`, from its first letter's centre to its last, `r` its half width. */
export function drawBand(g: Graphics, a: Pt, b: Pt, r: number, i: number) {
  g.moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ width: r * 2, color: band(i).fill, alpha: 0.5, cap: 'round' });
}

/** The line being marked: a yellow band from its first letter to the cursor, or a dot when the two do not make a line. */
export function drawMark(g: Graphics, a: Pt, b: Pt | null, r: number) {
  if (b)
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .stroke({ width: r * 2, color: swatch.yellow.fill, alpha: 0.55, cap: 'round' });
  else g.circle(a.x, a.y, r).fill({ color: swatch.yellow.fill, alpha: 0.55 });
}

/** A square lit yellow as level 6's message is read out. */
export function drawLit(g: Graphics, c: Pt, r: number) {
  g.circle(c.x, c.y, r).fill({ color: swatch.yellow.fill, alpha: 0.6 });
}

/** The hint's ring on a word's first letter, breathing with `clock`. */
export function drawHintRing(g: Graphics, c: Pt, cell: number, clock: number) {
  g.circle(c.x, c.y, cell * 0.5 + 2 * Math.sin(clock * 6)).stroke({ width: 5, color: swatch.orange.fill });
}

/** The square under a finger, lit at once. */
export function drawPressed(g: Graphics, c: Pt, r: number) {
  g.circle(c.x, c.y, r).fill({ color: swatch.orange.fill, alpha: 0.45 });
}

/** The controller's cursor: a dark square outline. */
export function drawCursor(g: Graphics, c: Pt, cell: number) {
  g.roundRect(c.x - cell / 2 + 2, c.y - cell / 2 + 2, cell - 4, cell - 4, 10).stroke({
    width: 4,
    color: ink,
  });
}

/** The marker under the hinted word in the written list, `step` tall and at most `colW` wide. */
export function drawListMarker(g: Graphics, x: number, y: number, step: number, colW: number) {
  g.roundRect(x - 42, y - step / 2 + 2, Math.min(220, colW - 16), step - 4, 10)
    .fill({ color: swatch.yellow.light, alpha: 0.95 })
    .stroke({ width: 2, color: swatch.yellow.line });
}

/** Word `i`'s dot before its entry, in its band colour once found, with the entry (`textW` wide) struck through. */
export function drawListDot(g: Graphics, x: number, y: number, i: number, done: boolean, textW: number) {
  const col = band(i);
  g.circle(x - 24, y, 7)
    .fill(done ? col.fill : swatch.white.light)
    .stroke({ width: 2, color: done ? col.line : PALE });
  if (done)
    g.moveTo(x - 8, y)
      .lineTo(x + textW + 6, y)
      .stroke({ width: 3, color: GREY, cap: 'round' });
}

/** Level 8's picture tile, without its touch target: what sinks on a tap, its paper, its picture and the picture's own scale. */
export interface TileArt {
  inner: Container;
  bg: Graphics;
  pic: Container;
  scale: number;
  word: Text;
}

/** A small speaker in a tile's top right corner: a tap says the word. */
function speaker() {
  return new Graphics()
    .rect(78, 10, 5, 8)
    .fill(GREY)
    .poly([83, 10, 90, 5, 90, 23, 83, 18])
    .fill(GREY)
    .moveTo(91 + 6 * Math.cos(-0.9), 14 + 6 * Math.sin(-0.9))
    .arc(91, 14, 6, -0.9, 0.9)
    .stroke({ width: 2, color: GREY });
}

/** Level 8: a word's tile, its picture above the word in capitals and a speaker in the corner; nothing in it takes a touch. */
export function tileArt(text: string): TileArt {
  const inner = new Container(),
    bg = new Graphics(),
    pic = new Container();
  pic.addChild(typingPicture(text.toLowerCase()));
  // Fit the drawing, whatever its own size and origin, into the tile's top 64 units.
  const b = pic.getLocalBounds(),
    scale = Math.min(82 / Math.max(1, b.width), 58 / Math.max(1, b.height));
  pic.pivot.set(b.x + b.width / 2, b.y + b.height / 2);
  pic.scale.set(scale);
  pic.position.set(SCHOOL_TOUCH / 2, 36);
  const word = label(text, 28, ink);
  word.position.set(SCHOOL_TOUCH / 2, 82);
  const icon = speaker();
  for (const part of [inner, bg, pic, word, icon]) part.eventMode = 'none';
  inner.addChild(bg, pic, word, icon);
  return { inner, bg, pic, scale, word };
}

/** Unfound: a pale meadow green, so a white hen or cloud still shows. Hinted (or ringed after two misses): the yellow marker. Found: word `i`'s band colour, the word struck through. */
export function paintTile(t: TileArt, i: number, done: boolean, hinted: boolean) {
  const col = band(i);
  const fill = done ? col.light : hinted ? swatch.yellow.light : TILE_FILL,
    line = done ? col.line : hinted ? swatch.yellow.line : PALE;
  const g = t.bg
    .clear()
    .roundRect(0, 0, SCHOOL_TOUCH, SCHOOL_TOUCH, 14)
    .fill(fill)
    .stroke({ width: 3, color: line });
  if (done)
    g.moveTo(SCHOOL_TOUCH / 2 - t.word.width / 2 - 4, 82)
      .lineTo(SCHOOL_TOUCH / 2 + t.word.width / 2 + 4, 82)
      .stroke({ width: 3, color: GREY, cap: 'round' });
  t.word.style.fill = done ? GREY : ink;
}

/** A soft strip with an arrow along each edge of the window `vp` that has more of the grid beyond it. */
export function drawSlideEdges(
  g: Graphics,
  vp: Viewport,
  more: { left: boolean; right: boolean; up: boolean; down: boolean },
) {
  const { x, y, w, h } = vp,
    t = 12,
    col = swatch.orange.fill;
  const tri = (cx: number, cy: number, dx: number, dy: number) =>
    g
      .poly([
        cx + dx * 9 - dy * 12,
        cy + dy * 9 + dx * 12,
        cx + dx * 9 + dy * 12,
        cy + dy * 9 - dx * 12,
        cx - dx * 9,
        cy - dy * 9,
      ])
      .fill({ color: swatch.orange.line, alpha: 0.9 });
  if (more.left) {
    g.rect(x, y, t, h).fill({ color: col, alpha: 0.3 });
    tri(x + t / 2, y + h / 2, -1, 0);
  }
  if (more.right) {
    g.rect(x + w - t, y, t, h).fill({ color: col, alpha: 0.3 });
    tri(x + w - t / 2, y + h / 2, 1, 0);
  }
  if (more.up) {
    g.rect(x, y, w, t).fill({ color: col, alpha: 0.3 });
    tri(x + w / 2, y + t / 2, 0, -1);
  }
  if (more.down) {
    g.rect(x, y + h - t, w, t).fill({ color: col, alpha: 0.3 });
    tri(x + w / 2, y + h - t / 2, 0, 1);
  }
}

/** A touch button (Hint, or Start over), sunk by `down` while pressed, drawn into `g`; returns its caption to add. */
export function drawButton(g: Graphics, s: Slot, down: number): Text {
  const sw = s.kind === 'hint' ? swatch.blue : swatch.teal,
    text = s.kind === 'hint' ? 'Hint ◇' : s.w < 150 ? 'Start\nover ↺' : 'Start over ↺';
  g.roundRect(s.x, s.y + 4, s.w, s.h, 14).fill(sw.line);
  g.roundRect(s.x, s.y + down, s.w, s.h, 14)
    .fill(sw.light)
    .stroke({ width: 3, color: sw.line });
  const t = label(text, 22, ink);
  t.style.align = 'center';
  if (t.width > s.w - 14) t.scale.set((s.w - 14) / t.width);
  t.position.set(s.x + s.w / 2, s.y + s.h / 2 + down);
  return t;
}
