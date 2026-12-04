import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood, type Swatch } from '../../art/palette';
import { onTap } from '../../engine/input';
import { finish as finishArt, spring, squash } from '../../ui/buttons';
import { fanIcon } from './art';
import { CUE_COLOR, cueIcon } from './common';
import { BOX, STRIP_W } from './layout';
import type { Cue, Move } from './logic';

// The pads, request strips and small pictures the studio builds, imported only by `game.ts` so they stay in the lazy chunk.

/** A level-5 or level-6 request strip's size. */
export const STRIP = { w: STRIP_W, h: BOX };

/** A level-4 signal, told apart by shape: a bell (row 0) or a five-petal flower (row 1). */
export function signalIcon(row: number, color = 0xffffff): Graphics {
  const g = new Graphics();
  if (row === 0)
    return g
      .circle(0, -27, 5)
      .fill(color)
      .moveTo(-24, 12)
      .bezierCurveTo(-20, -34, 20, -34, 24, 12)
      .closePath()
      .fill(color)
      .roundRect(-29, 10, 58, 9, 4.5)
      .fill(color)
      .circle(0, 26, 6)
      .fill(color);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    g.circle(Math.cos(a) * 17, Math.sin(a) * 17, 11).fill(color);
  }
  return g
    .circle(0, 0, 9)
    .fill(color)
    .circle(0, 0, 5)
    .fill({ color: 0xffffff, alpha: color === 0xffffff ? 0 : 0.85 });
}

/** A request picture for a signal row: the signal over the move it should start. */
export function whenIcon(row: number, cue: Cue): Container {
  const c = new Container();
  const signal = signalIcon(row, ink);
  signal.scale.set(0.62);
  signal.position.set(0, -27);
  const move = cueIcon(cue, swatch[CUE_COLOR[cue]].line);
  move.scale.set(move.scale.x * 0.55);
  move.position.set(0, 27);
  const arrow = new Graphics().poly([-9, -5, 9, -5, 0, 5]).fill(ink);
  c.addChild(signal, arrow, move);
  return c;
}

/** Level 5's Repeat: a loop arrow around two dots, so "twice" needs neither colour nor a digit. */
export function loopIcon(color = ink): Graphics {
  return new Graphics()
    .arc(0, 0, 26, -Math.PI / 4, Math.PI * 1.4)
    .stroke({ width: 8, color, cap: 'round' })
    .poly([5, -29, -11, -35, -4, -14])
    .fill(color)
    .circle(-9, 2, 6)
    .fill(color)
    .circle(9, 2, 6)
    .fill(color);
}

/** Show me: a little lit bulb. */
export function bulbIcon(color = ink): Graphics {
  return new Graphics()
    .circle(0, -8, 20)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color })
    .roundRect(-10, 12, 20, 14, 4)
    .fill(color);
}

/** A wide request strip: a cream card that squashes on touch-down and says its request. */
class RequestStrip extends Container {
  constructor(onPress: () => void) {
    super();
    this.addChild(finishArt({ w: STRIP.w, h: STRIP.h, corner: 24 }, swatch.white, cream));
    this.hitArea = new Rectangle(-STRIP.w / 2, -STRIP.h / 2, STRIP.w, STRIP.h);
    onTap(
      this,
      () => {
        squash(this);
        spring(this, 90);
        onPress();
      },
      { cooldown: 250 },
    );
  }

  /** A small command card at `x`, in the move's colour. */
  protected addCue(cue: Move, x: number) {
    const tile = finishArt({ w: 64, h: 64, corner: 14 }, swatch[CUE_COLOR[cue]]);
    tile.position.set(x, 0);
    const icon = cueIcon(cue);
    icon.scale.set(icon.scale.x * 0.52);
    icon.position.set(x, cue === 'W' ? 4 : 0);
    this.addChild(tile, icon);
  }
}

/** Level 5's request strip: one wide target showing the four-move trace as two bracketed pairs. */
export class PhraseStrip extends RequestStrip {
  constructor(phrase: readonly Cue[], onPress: () => void) {
    super(onPress);
    for (const side of [-1, 1]) {
      this.addChild(
        new Graphics().roundRect(side * 92 - 80, -44, 160, 88, 20).stroke({ width: 5, color: wood.line }),
      );
      phrase.forEach((cue, i) => this.addCue(cue, side * 92 + (i ? 36 : -36)));
    }
  }
}

/**
 * Level 6's request strip: three pictured steps across two actors. The pet's two commands stand in one bracket (wave,
 * then send a leaf) and the bird's answer, its open fan, stands in a second bracket in the bird's colour.
 */
export class PassStrip extends RequestStrip {
  constructor(onPress: () => void) {
    super(onPress);
    this.addChild(
      new Graphics()
        .roundRect(-172, -44, 160, 88, 20)
        .stroke({ width: 5, color: wood.line })
        .roundRect(40, -44, 104, 88, 20)
        .stroke({ width: 5, color: swatch.teal.line })
        // The leaf's way from the pet's show to the bird.
        .moveTo(-4, 0)
        .lineTo(18, 0)
        .stroke({ width: 6, color: ink, cap: 'round' })
        .poly([16, -11, 32, 0, 16, 11])
        .fill(ink),
    );
    (['W', 'S'] as const).forEach((cue, i) => this.addCue(cue, -92 + (i ? 36 : -36)));
    const fan = fanIcon(34);
    fan.position.set(92, 20);
    this.addChild(fan);
  }
}

/** A square that answers on touch-down, squashing at once and springing back. */
export class Pad extends Container {
  readonly face = new Container();
  private art: Graphics;

  constructor(
    private sw: Swatch,
    icon: Container | null,
    private readonly onPress: () => void,
    faceColor?: number,
  ) {
    super();
    this.art = finishArt({ w: BOX, h: BOX, corner: 24 }, sw, faceColor);
    this.addChild(this.art, this.face);
    if (icon) this.face.addChild(icon);
    this.hitArea = new Rectangle(-BOX / 2, -BOX / 2, BOX, BOX);
    onTap(this, () => this.press(), { cooldown: 250 });
  }

  press() {
    squash(this);
    spring(this, 90);
    this.onPress();
  }

  /** A new swatch, keeping the picture. */
  paint(sw: Swatch, faceColor?: number) {
    if (this.sw === sw && faceColor === undefined) return;
    this.sw = sw;
    this.art.destroy();
    this.art = finishArt({ w: BOX, h: BOX, corner: 24 }, sw, faceColor);
    this.addChildAt(this.art, 0);
  }

  setIcon(icon: Container | null) {
    for (const c of this.face.removeChildren()) c.destroy();
    if (icon) this.face.addChild(icon);
  }
}
