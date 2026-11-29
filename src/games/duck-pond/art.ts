// Duck Pond's drawing: the ducks and frogs, the answer pads, the pond, bridge and sign, level 17's hiding places and the
// icons on level 18–19's buttons. Imported only by the gameplay (`game.ts`), so it stays in the lazy chunk.
import { Container, Graphics, Circle } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { IllustratedDuck } from '../../art/friends/duck';
import { swatch, wood } from '../../art/palette';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import {
  dotRows,
  PAD_DOT_GAP,
  PAD_DOT_R,
  PAD_DOT_Y,
  PAD_R,
  POND_RX,
  SPLIT_BRIDGE_HALF,
  type Kind,
  type PeekCover,
} from './logic';
import { WATER, WATER_EDGE, LILY } from './common';

/**
 * Where level 20's ribbon sits on the duck art (its own units, before the duck's scale): a bow on the head, beside the
 * tuft, since the water ripple covers a swimming duck's neck.
 */
const RIBBON_AT: [number, number] = [40, -218];
/** A duck that waits on the bank, hops along an arc, and bobs on the water up to its middle. */
export class Duck extends Container {
  readonly critter = new IllustratedDuck();
  /** Mixed ponds (levels 6–7): a frog on a lily pad takes this seat; the duck's own art stays hidden. */
  readonly frog?: Container;
  private frogLift = 0;
  swimming = false;
  pondOffset: [number, number] | null = null;
  /** Sitting this one out (for example once enough ducks are in). */
  resting = false;
  /** Its place in the bank's row, kept while it swims, so a duck sent back (levels 4–5) returns to where it stood. */
  home = 0;
  private readonly glowRing = new Graphics();
  private glowing = false;
  /** Level 17: the ring that marks a duck already counted, drawn around its head over the reeds. */
  private readonly ringMark = new Graphics();
  private readonly ripple = new Graphics()
    .ellipse(0, -6, 66, 26)
    .fill(WATER)
    .stroke({ width: 4, color: 0xbfe6ff });
  private clock = Math.random() * 6;
  private arc: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    t: number;
    dur: number;
    h: number;
    done: () => void;
  } | null = null;

  constructor(readonly kind: Kind = 'duck') {
    super();
    this.critter.scale.set(0.36);
    this.ripple.visible = false;
    this.ringMark.visible = false;
    this.addChild(this.glowRing, this.critter, this.ripple, this.ringMark);
    this.hitArea = new Circle(0, -46, 72);
    if (kind === 'frog') {
      this.critter.visible = false;
      const pad = new Graphics()
        .ellipse(0, -2, 62, 22)
        .fill(LILY.fill)
        .stroke({ width: 4, color: LILY.line });
      const frog = frogArt();
      frog.scale.set(0.9);
      frog.y = -4;
      this.frog = frog;
      this.addChild(pad, frog);
    }
  }

  /** The bob while she counts: a duck's hop, or a frog's lift off its lily pad. */
  bob(h = 0.5) {
    if (this.frog) this.frogLift = 1;
    else this.critter.hop(h);
  }

  /** The happy wiggle when a round is won. */
  cheer() {
    if (this.frog) this.frogLift = 1;
    else this.critter.cheer();
  }

  /** Still on its way along an arc (a tap then waits: a second hop would drop the first one's landing). */
  get hopping() {
    return this.arc !== null;
  }

  /** The hint at levels 4–5: a soft ring behind the duck to move next. */
  glow(on: boolean) {
    this.glowing = on;
    if (!on) this.glowRing.clear();
  }

  /** Level 17: ring this duck as counted (a crayon ring around its head), or take the ring off. */
  markCounted(on: boolean) {
    this.ringMark.visible = on;
    if (on)
      this.ringMark
        .clear()
        .ellipse(0, -74, 50, 44)
        .stroke({ width: 8, color: swatch.orange.fill })
        .ellipse(0, -74, 50, 44)
        .stroke({ width: 3, color: swatch.orange.line });
  }

  hopTo(x: number, y: number, duration = 0.65, height = 130): Promise<void> {
    return new Promise((done) => {
      this.arc = { x0: this.x, y0: this.y, x1: x, y1: y, t: 0, dur: duration, h: height, done };
      this.critter.hop(0.4);
    });
  }

  setSwimming(on: boolean) {
    this.swimming = on;
    this.ripple.visible = on;
  }

  hideUnderBridge() {
    this.critter.visible = false;
    this.ripple.visible = false;
  }

  /** Level 20: a red bow on the head marks a duck that came after the story began. */
  wearRibbon() {
    const bow = new Graphics()
      .poly([0, 0, -18, -10, -18, 10])
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line, join: 'round' })
      .poly([0, 0, 18, -10, 18, 10])
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line, join: 'round' })
      .circle(0, 0, 6)
      .fill(swatch.red.line);
    bow.position.set(RIBBON_AT[0], RIBBON_AT[1]);
    bow.scale.set(1.6);
    bow.rotation = 0.3;
    this.critter.wear(bow);
  }

  rest() {
    this.resting = true;
    this.critter.setMood('sleepy');
  }

  update(dt: number) {
    this.clock += dt;
    this.critter.update(dt);
    if (this.frog) {
      this.frogLift = Math.max(0, this.frogLift - dt * 2.5);
      this.frog.y = -4 - 30 * Math.sin(this.frogLift * Math.PI);
    }
    if (this.arc) {
      const a = this.arc;
      a.t = Math.min(1, a.t + dt / a.dur);
      this.x = a.x0 + (a.x1 - a.x0) * a.t;
      this.y = a.y0 + (a.y1 - a.y0) * a.t - Math.sin(Math.PI * a.t) * a.h;
      if (a.t >= 1) {
        this.arc = null;
        a.done();
      }
    }
    this.critter.y = this.swimming ? 6 + 3 * Math.sin(this.clock * 2.6) : 0;
    if (this.glowing)
      this.glowRing
        .clear()
        .circle(0, -46, 62 + 5 * Math.sin(this.clock * 8))
        .fill({ color: 0xfff3a0, alpha: 0.7 });
  }
}

/** A floating answer button. */
export class Pad extends Container {
  readonly value: number;
  private readonly glowRing = new Graphics();
  private glowing = false;
  private shake = 0;
  private clock = 0;

  /** `dots`: the pad also carries its number as dots in fives under a smaller numeral (levels 6–7), so she can match dots to ducks before she reads. */
  constructor(value: number, dots = false) {
    super();
    this.value = value;
    const pad = new Graphics()
      .circle(0, 0, PAD_R)
      .fill(LILY.fill)
      .stroke({ width: 6, color: LILY.line })
      .poly([22, -30, 42, -58, 60, -26])
      .fill(WATER);
    const n = label(String(value), dots ? 48 : 64, 0xffffff);
    n.style.stroke = { color: LILY.line, width: dots ? 7 : 8, join: 'round' };
    // Dots are drawn up to ten (two rows of five); a level whose pads pass ten shows numerals only.
    if (dots && value <= 10) {
      n.y = value === 0 ? 0 : value > 5 ? -24 : -18;
      for (const [x, y] of dotRows(value, PAD_DOT_GAP))
        pad
          .circle(x, PAD_DOT_Y + y, PAD_DOT_R)
          .fill(swatch.yellow.fill)
          .stroke({ width: 2, color: swatch.yellow.line });
    }
    this.addChild(this.glowRing, pad, n);
    this.hitArea = new Circle(0, 0, 74);
  }

  glow(on: boolean) {
    this.glowing = on;
  }

  wobble() {
    this.shake = 1;
  }

  update(dt: number) {
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 2);
    this.rotation = 0.03 * Math.sin(this.clock * 1.5) + 0.25 * this.shake * Math.sin(this.shake * 20);
    this.glowRing.clear();
    if (this.glowing)
      this.glowRing.circle(0, 0, 80 + 5 * Math.sin(this.clock * 8)).fill({ color: 0xfff3a0, alpha: 0.7 });
  }
}

/**
 * The pond at its centre (`x`, `y`) and half-sizes (`rx`, `ry`): water, a shine, lily pads and reeds. A round seating
 * twenty widens the pond; its lily pads and reeds keep their places relative to the rim.
 */
export function drawPond(g: Graphics, v: View, x: number, y: number, rx: number, ry: number): Graphics {
  const k = rx / POND_RX;
  g.ellipse(x, y, rx, ry).fill(WATER).stroke({ width: 10, color: WATER_EDGE });
  g.ellipse(x - 40 * k, y - 20, 300 * k, 80).fill({ color: 0xffffff, alpha: 0.12 });
  for (const [dx, dy, r] of [
    [-330, 50, 28],
    [310, 70, 24],
    [-280, -70, 20],
  ]) {
    g.circle(x + dx * k, y + dy, r)
      .fill(LILY.fill)
      .stroke({ width: 4, color: LILY.line });
  }
  for (const [dx, h] of [
    [-410, 120],
    [-395, 90],
    [405, 110],
    [420, 80],
  ]) {
    // Reeds stand just outside the rim, however wide the pond.
    const rx0 = x + Math.sign(dx) * Math.min(rx + Math.abs(dx) - POND_RX, v.w / 2 - 12);
    g.moveTo(rx0, y + 60)
      .quadraticCurveTo(rx0 + 6, y + 60 - h / 2, rx0 - 4, y + 60 - h)
      .stroke({ width: 7, color: 0x4a9a35, cap: 'round' });
    g.ellipse(rx0 - 4, y + 60 - h, 7, 20).fill(0x8f6142);
  }
  return g;
}

/** The footbridge: lengthwise across a split pond (levels 16, 18), or seen from the front over hiding ducks. */
export function drawBridge(bridge: Graphics, x: number, y: number, ry: number, split: boolean): Graphics {
  if (split) {
    // A footbridge from the far bank to the near one, splitting the pond into a left and a right side.
    const half = SPLIT_BRIDGE_HALF;
    bridge
      .roundRect(x - half, y - ry - 14, half * 2, ry * 2 + 28, 10)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    for (let py = y - ry + 20; py < y + ry; py += 36)
      bridge
        .moveTo(x - half + 6, py)
        .lineTo(x + half - 6, py)
        .stroke({ width: 4, color: wood.line });
  } else {
    // Hiding ducks: the bridge spans the middle, seen from the front.
    bridge.rect(x - 190, y - 58, 28, 138).fill(wood.line);
    bridge.rect(x + 162, y - 58, 28, 138).fill(wood.line);
    bridge
      .roundRect(x - 220, y - 58, 440, 34, 8)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    bridge
      .roundRect(x - 220, y - 8, 440, 46, 8)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
  }
  return bridge;
}

/** The wooden sign board on its post, behind the sign's number and dots. */
export function signBoard(): Graphics {
  return new Graphics()
    .rect(-8, 40, 16, 110)
    .fill(wood.line)
    .roundRect(-110, -66, 220, 132, 18)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line });
}

/** Level 17's hiding places: reeds a duck's face shows over and between, or lily leaves at the waterline with a flower. */
export function peekCover(cover: PeekCover): Graphics {
  const g = new Graphics();
  if (cover === 'reeds') {
    // Thin blades with gaps between them, low enough that the duck's eyes and beak show over and between them.
    for (const [dx, h, lean] of [
      [-42, 52, -10],
      [-18, 62, -4],
      [18, 64, 6],
      [42, 50, 12],
    ])
      g.poly([dx - 7, 12, dx + lean, 12 - h, dx + 7, 12])
        .fill(LILY.fill)
        .stroke({ width: 3, color: LILY.line });
    for (const dx of [-30, 32]) g.roundRect(dx - 6, -74, 12, 28, 6).fill(0x8f6142);
    g.moveTo(-30, -46).lineTo(-30, 12).stroke({ width: 4, color: LILY.line });
    g.moveTo(32, -46).lineTo(32, 12).stroke({ width: 4, color: LILY.line });
  } else {
    // Two lily leaves standing at the waterline, below the duck's face, and a flower.
    g.ellipse(-30, -8, 32, 24).fill(LILY.fill).stroke({ width: 4, color: LILY.line });
    g.ellipse(28, -4, 32, 22).fill(0x8fd16f).stroke({ width: 4, color: LILY.line });
    g.ellipse(0, 10, 62, 14).fill(LILY.fill).stroke({ width: 4, color: LILY.line });
    g.circle(40, -26, 10).fill(swatch.pink.fill).stroke({ width: 3, color: swatch.pink.line });
  }
  g.eventMode = 'none';
  return g;
}

/** One or two duck pictures answer the question without printed words. */
export function pairsIcon(count: number): Container {
  const icon = new Container();
  for (let i = 0; i < count; i++) {
    const duck = new IllustratedDuck();
    duck.alive = false;
    duck.scale.set(0.19);
    duck.position.set((i - (count - 1) / 2) * 50, 24);
    icon.addChild(duck);
  }
  return icon;
}

/** Level 18's "the same" button: two matching triangles of dots either side of a little bridge. */
export function sameIcon(): Graphics {
  const g = new Graphics();
  g.roundRect(-5, -22, 10, 44, 4).fill(wood.fill).stroke({ width: 3, color: wood.line });
  for (const sign of [-1, 1])
    for (const [dx, dy] of [
      [22, -12],
      [22, 12],
      [38, 0],
    ])
      g.circle(sign * dx, dy, 8)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
  return g;
}
