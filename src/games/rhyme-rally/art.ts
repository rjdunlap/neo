import { Container, Graphics, Text } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, ink, swatch } from '../../art/palette';
import { FONT, label } from '../../ui/text';
import { picture } from '../rhyme-time/pictures';
import type { Box } from './logic';

const PAPER = 0xfff8e8;
const PAPER_LINE = 0xd9c9a8;

/** A picture scaled to fit a box `size` units across. */
function pic(word: string, size: number) {
  const p = picture(word);
  p.scale.set(size / 130);
  return p;
}

/** Left-aligned, wrapped text in the house font. */
function words(text: string, size: number, width: number) {
  const t = new Text({
    text,
    style: {
      fontFamily: FONT,
      fontSize: size,
      fill: ink,
      fontWeight: '600',
      wordWrap: true,
      wordWrapWidth: width,
    },
  });
  t.anchor.set(0, 0.5);
  return t;
}

/** An ending slot on the song sheet: the picture and its word, or a question mark while it is empty. */
function slot(word: string | null, w: number, h: number, sung: boolean) {
  const c = new Container();
  const col = sung ? swatch.green : word ? swatch.yellow : { fill: 0xf1e7d2, line: PAPER_LINE };
  c.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 18)
      .fill(col.fill)
      .stroke({ width: 4, color: col.line }),
  );
  if (word) {
    const p = pic(word, h * 0.62);
    p.y = -h * 0.1;
    const l = label(word, Math.round(h * 0.2), ink);
    l.y = h / 2 - h * 0.16;
    c.addChild(p, l);
  } else c.addChild(label('?', Math.round(h * 0.5), PAPER_LINE));
  return c;
}

/** The sheet's paper, its band of three critters along the top and its verse dots. */
function paper(b: Box, sung: boolean, verse: number, verses: number, bandShare: number) {
  const c = new Container();
  c.position.set(b.x, b.y);
  const g = new Graphics();
  g.roundRect(-b.w / 2, -b.h / 2 + 6, b.w, b.h, 28).fill(PAPER_LINE);
  g.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 28)
    .fill(PAPER)
    .stroke({ width: 4, color: PAPER_LINE });
  c.addChild(g);

  // The band: three critters that hop on the beat while it plays (the round moves them).
  const band: Container[] = [];
  const bandH = Math.min(170, b.h * bandShare);
  const top = -b.h / 2;
  (['bear', 'cat', 'bunny'] as const).forEach((name, i) => {
    const cr = new Critter(CRITTERS[name]);
    cr.alive = false;
    const s = bandH / 330;
    cr.scale.set(s);
    cr.position.set((i - 1) * Math.min(170, b.w * 0.24), top + bandH * 0.92);
    c.addChild(cr);
    band.push(cr);
  });
  // Verse dots.
  for (let v = 0; v < verses; v++)
    c.addChild(
      new Graphics()
        .circle(b.w / 2 - 34 - (verses - 1 - v) * 30, top + 30, 10)
        .fill(
          v < verse || (v === verse && sung)
            ? swatch.green.fill
            : v === verse
              ? swatch.yellow.fill
              : PAPER_LINE,
        ),
    );
  return { c, band, top, bandH };
}

/**
 * The song sheet: the band along the top, then the verse's two lines, each ending in its slot. `bounce` (0 to 1)
 * hops the band while it plays.
 */
export function sheetArt(
  b: Box,
  lines: readonly { text: string; end: string | null }[],
  sung: boolean,
  verse: number,
  verses: number,
  leadRow: number,
) {
  const { c, band, top, bandH } = paper(b, sung, verse, verses, 0.28);

  // The two lines, under the band and above the lead choices (when there are any).
  const slotH = Math.min(150, (b.h - bandH - leadRow - 60) / 2.3);
  const slotW = slotH * 1.05;
  const textW = b.w - slotW - 70;
  const size = Math.max(28, Math.min(40, Math.round(slotH * 0.3)));
  const y0 = top + bandH + 20;
  const room = b.h / 2 - leadRow - y0;
  lines.forEach((ln, i) => {
    // Centred in the room, a little more than a slot apart, so the two lines read as one couplet.
    const gap = Math.min(room / lines.length, slotH * 1.35);
    const y = y0 + room / 2 + (i - (lines.length - 1) / 2) * gap;
    const t = words(ln.text, size, textW);
    t.position.set(-b.w / 2 + 28, y);
    const s = slot(ln.end, slotW, slotH, sung);
    s.position.set(b.w / 2 - 24 - slotW / 2, y);
    c.addChild(t, s);
  });
  return { node: c, band };
}

/** A picture card for the blank (or a first-line ending): lifted and yellow when chosen. */
export function cardArt(word: string, w: number, h: number, chosen: boolean, sung: boolean) {
  const c = new Container();
  const col = chosen ? (sung ? swatch.green : swatch.yellow) : { fill: cream, line: PAPER_LINE };
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 7, w, h, 24).fill(col.line);
  g.roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  c.addChild(g);
  const p = pic(word, Math.min(w, h) * 0.62);
  p.y = -h * 0.1;
  const l = label(word, Math.round(Math.min(34, h * 0.16)), ink);
  l.y = h / 2 - h * 0.15;
  c.addChild(p, l);
  return c;
}

/** The round drum pad: lit while the band plays. */
export function drumArt(s: number, lit: boolean) {
  const g = new Graphics();
  const r = s / 2 - 4;
  g.ellipse(0, 10, r, r * 0.8).fill(swatch.red.line);
  g.roundRect(-r, -6, 2 * r, 16, 4).fill(swatch.red.fill);
  g.ellipse(0, -6, r, r * 0.78)
    .fill(lit ? 0xfff1c9 : 0xf4ead8)
    .stroke({ width: 5, color: lit ? swatch.yellow.line : swatch.red.line });
  g.moveTo(-r * 0.5, -r * 0.9)
    .lineTo(r * 0.1, -r * 0.1)
    .stroke({ width: 9, color: 0x9c6b3e, cap: 'round' });
  g.circle(r * 0.1, -r * 0.1, 9).fill(0x9c6b3e);
  return g;
}

/** The round Play button: a green disc with a play triangle, grey until both blanks are filled. */
export function playArt(s: number, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.green : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  g.poly([-16, -30, 34, 0, -16, 30]).fill(cream);
  return g;
}

/** The Next arrow: blue once the verse is sung, a star on the last verse. */
export function nextArt(s: number, live: boolean, last: boolean) {
  const g = new Graphics();
  const col = live ? swatch.blue : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  if (last) {
    const pts: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 16 : 36;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.poly(pts).fill(cream);
  } else {
    g.moveTo(-28, 0).lineTo(16, 0).stroke({ width: 12, color: cream, cap: 'round' });
    g.poly([10, -24, 38, 0, 10, 24]).fill(cream);
  }
  return g;
}

/** The island and sticker picture: a song sheet with a picture and music notes. */
export function iconArt(word: string = 'star') {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-60, -60, 120, 120, 24).fill(PAPER).stroke({ width: 4, color: PAPER_LINE });
  for (let i = 0; i < 3; i++)
    g.moveTo(-46, -34 + i * 18)
      .lineTo(10, -34 + i * 18)
      .stroke({ width: 4, color: PAPER_LINE });
  // Two notes.
  g.circle(30, -14, 9).fill(swatch.purple.fill);
  g.moveTo(38, -14).lineTo(38, -46).lineTo(50, -40).stroke({ width: 4, color: swatch.purple.fill });
  c.addChild(g);
  const p = pic(word, 68);
  p.position.set(0, 26);
  c.addChild(p);
  return c;
}

/** A row of beat dots, one per syllable, left-aligned at x: filled for a line's beats, hollow where `want` has more. */
function beatDots(
  beats: number,
  want: number,
  x: number,
  y: number,
  r: number,
  col: { fill: number; line: number },
) {
  const g = new Graphics();
  for (let i = 0; i < Math.max(beats, want); i++) {
    const cx = x + r + i * r * 2.7;
    if (i < beats)
      g.circle(cx, y, r)
        .fill(i < want ? col.fill : swatch.red.fill)
        .stroke({ width: 3, color: i < want ? col.line : swatch.red.line });
    else g.circle(cx, y, r).stroke({ width: 3, color: PAPER_LINE });
  }
  return g;
}

/**
 * The grown-up song sheet: the band, the first line with its beats as dots, and the second line (the chosen card, or a
 * gap) over hollow dots for the beats it should have; a line's extra beats show red past the end of the pattern.
 */
export function lineSheetArt(
  b: Box,
  lead: string,
  leadBeats: number,
  line: string | null,
  lineBeats: number,
  sung: boolean,
  verse: number,
  verses: number,
) {
  const { c, band, top, bandH } = paper(b, sung, verse, verses, 0.22);
  const x = -b.w / 2 + 28;
  const textW = b.w - 56;
  const room = b.h / 2 - (top + bandH + 16);
  const size = Math.max(24, Math.min(46, Math.round(room / 6)));
  // Dots small enough that the longest line's beats fit across the sheet.
  const r = Math.max(4, Math.min(12, textW / (Math.max(leadBeats, lineBeats) * 2.7 + 1)));
  const parts: Container[] = [];
  const add = (text: string, beats: number, col: { fill: number; line: number }, faint: boolean) => {
    const block = new Container();
    const t = words(text, size, textW);
    t.anchor.set(0, 0);
    if (faint) t.alpha = 0.45;
    block.addChild(t, beatDots(beats, leadBeats, 0, t.height + r + 8, r, col));
    parts.push(block);
  };
  add(lead, leadBeats, swatch.purple, false);
  add(line ?? '…', line ? lineBeats : 0, sung ? swatch.green : swatch.yellow, !line);
  const total = parts.reduce((n, p) => n + p.height, 0);
  const gap = Math.max(12, Math.min(40, (room - total) / 3));
  // Just under the band, so the lines read first; a short sheet squeezes them below.
  let y = top + bandH + 16 + Math.min(30, Math.max(0, room - total - gap));
  for (const p of parts) {
    // Squeeze a block that is taller than its share (a very short sheet).
    const share = (room - gap) / parts.length;
    if (p.height > share && total + gap > room) p.scale.set(share / p.height);
    p.position.set(x, y);
    y += p.height + gap;
    c.addChild(p);
  }
  return { node: c, band };
}

/** A whole-line card for the blank (the grown-up rung): the line's words, lifted and yellow when chosen. */
export function lineCardArt(text: string, w: number, h: number, chosen: boolean, sung: boolean) {
  const c = new Container();
  const col = chosen ? (sung ? swatch.green : swatch.yellow) : { fill: cream, line: PAPER_LINE };
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 7, w, h, 22).fill(col.line);
  g.roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  c.addChild(g);
  const t = words(text, Math.round(Math.min(44, h * 0.3)), w - 44);
  const fit = Math.min(1, (h - 24) / t.height, (w - 44) / t.width);
  t.scale.set(fit);
  t.position.set(-w / 2 + 22, 0);
  c.addChild(t);
  return c;
}
