import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { grass, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { DOT_R, dotLayout, PAD_HIT, type HopScene } from './logic';

// The lily pad and its dots, shared by the main line, Hop along (level 16) and Hop to the dots (level 17).

/** The first row of dots under a pad's numeral, clear of the numeral (y 44) and inside the pad's step. */
export const DOTS_Y = 82;
/** Hops of a hundred's offset marker under a pad's numeral: its size and its centre's height (`Pad.sub`). */
export const SUB_SIZE = 24;
export const SUB_Y = 82;

/** Dots for a numeral, fives grouped (`dotLayout`), centred on (x, y), `scale` times the main line's size. */
export function drawDots(g: Graphics, n: number, x: number, y: number, scale = 1) {
  for (const d of dotLayout(n))
    g.circle(x + d.x * scale, y + d.y * scale, DOT_R * scale).fill(swatch.blue.fill);
}

/** The frog's home bank on the entry ponds (levels 16 and 17): earth with a grassy top and tufts, so it reads as land, not a pad. */
export function drawBank(g: Graphics, b: { x: number; y: number }) {
  g.ellipse(b.x, b.y + 18, 72, 44)
    .fill(swatch.brown.fill)
    .stroke({ width: 5, color: swatch.brown.line })
    .ellipse(b.x, b.y + 4, 62, 26)
    .fill(grass)
    .stroke({ width: 4, color: swatch.green.line });
  for (const dx of [-34, -4, 26])
    g.moveTo(b.x + dx - 8, b.y + 4)
      .lineTo(b.x + dx, b.y - 18)
      .lineTo(b.x + dx + 8, b.y + 4)
      .stroke({ width: 4, color: swatch.green.line, join: 'round' });
}

/** What the frog lands on in each scene, inside the lily pad's 96 × 56 oval. */
export function drawPad(g: Graphics, scene: HopScene) {
  if (scene === 'brook') {
    // A flat stepping stone with a lighter top and the brook lapping at its front.
    g.ellipse(0, 0, 48, 28)
      .fill(swatch.brown.light)
      .stroke({ width: 5, color: swatch.brown.line })
      .ellipse(-6, -6, 30, 14)
      .fill(swatch.white.light)
      .moveTo(-40, 22)
      .quadraticCurveTo(-20, 30, 0, 24)
      .quadraticCurveTo(20, 18, 40, 24)
      .stroke({ width: 3, color: swatch.teal.line });
  } else if (scene === 'flowers') {
    // A white daisy, unlike the small pink landmark bloom on 5, 10, 15 and 20.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.ellipse(Math.cos(a) * 30, Math.sin(a) * 15, 16, 11)
        .fill(swatch.white.fill)
        .stroke({ width: 3, color: swatch.white.line });
    }
    g.ellipse(0, 0, 18, 11).fill(swatch.orange.fill).stroke({ width: 3, color: swatch.orange.line });
  } else {
    g.ellipse(0, 0, 48, 28)
      .fill(swatch.green.light)
      .stroke({ width: 5, color: swatch.green.line })
      .moveTo(0, 0)
      .lineTo(30, -16)
      .stroke({ width: 4, color: swatch.green.line });
  }
}

export class Pad extends Container {
  readonly num: Text;
  n = 0;
  constructor(scene: HopScene = 'pond') {
    super();
    const art = new Graphics();
    drawPad(art, scene);
    this.addChild(art);
    this.num = label('0', 34, ink);
    this.num.y = 44;
    this.addChild(this.num);
    this.hitArea = new Rectangle(-PAD_HIT.w / 2, -PAD_HIT.h / 2, PAD_HIT.w, PAD_HIT.h);
  }
  /** `n` is the pad's place on the line; `shown` is what it reads (on the tens line, ten times its place). */
  set(n: number, shown = n) {
    this.n = n;
    this.num.text = String(shown);
  }
  private marker?: Text;
  /**
   * Hops of a hundred: a small marker under the numeral naming what this pad's column answers this question (340 under
   * the 300 pad), or nothing. Below the numeral and inside the pad's step, so it never overlaps the numerals.
   */
  sub(text: string) {
    if (!this.marker) {
      this.marker = label('', SUB_SIZE, ink);
      this.marker.y = SUB_Y;
      this.addChild(this.marker);
    }
    this.marker.text = text;
  }
  /** Fraction levels: show a name (or nothing) under the pad without changing which tick it is. */
  mark(text: string) {
    this.num.text = text;
  }
}
