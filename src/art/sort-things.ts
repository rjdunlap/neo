import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from './palette';
import { starPoints } from './shapes';
import { MATTER_THINGS, type MatterRule, type ThingName, type ThingProps } from '../learning/sorting/rules';

/**
 * Everyday things for Critter Sort's Material Match (level 14), each about 90 units across and centred on (0, 0). The
 * stone, spoon, feather and marble are shared with Sink or Float, which draws them through here.
 */

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

/** The stripes behind the loose things and inside the hoop: two palette colours, 24 units each. */
export const STRIPE_W = 24;
export const STRIPE_COLORS = [swatch.blue.fill, swatch.yellow.fill] as const;

/** A clear thing's tint: pale enough that the stripes behind it stay plain. */
const CLEAR = { color: 0xffffff, alpha: 0.28 };

export function drawStone(g: Graphics): Graphics {
  g.moveTo(-42, 16)
    .quadraticCurveTo(-46, -20, -10, -28)
    .quadraticCurveTo(30, -36, 42, -6)
    .quadraticCurveTo(52, 26, 10, 30)
    .quadraticCurveTo(-30, 34, -42, 16)
    .closePath()
    .fill(swatch.white.line)
    .stroke(line(ink, 4));
  return g.ellipse(-12, -12, 12, 6).fill({ color: swatch.white.fill, alpha: 0.35 });
}

export function drawSpoon(g: Graphics): Graphics {
  g.roundRect(-4, -6, 52, 12, 6).fill(swatch.white.line).stroke(line(ink, 3));
  return g.ellipse(-24, 0, 26, 18).fill(swatch.white.light).stroke(line(swatch.white.line, 5));
}

/** A curved vane on a quill, with a few notches in its edge. */
export function drawFeather(g: Graphics): Graphics {
  const f = swatch.teal;
  g.moveTo(-40, 32)
    .quadraticCurveTo(-34, -6, 38, -36)
    .quadraticCurveTo(26, 8, -40, 32)
    .closePath()
    .fill(f.fill)
    .stroke(line(f.line, 4));
  g.moveTo(-48, 40).quadraticCurveTo(-8, 4, 38, -36).stroke(line(f.line, 4));
  for (const [x, y] of [
    [-14, -2],
    [6, -18],
    [10, 10],
  ])
    g.moveTo(x, y)
      .lineTo(x + (y < 0 ? -10 : 8), y + (y < 0 ? -4 : 8))
      .stroke(line(f.light, 3));
  return g;
}

/** A glass marble with a purple swirl: filled white in the water tank, or `clear` over Material Match's stripes. */
export function drawMarble(g: Graphics, clear = false): Graphics {
  const m = swatch.purple;
  g.circle(0, 0, 28)
    .fill(clear ? CLEAR : swatch.white.fill)
    .stroke(line(m.line));
  g.moveTo(-18, 12)
    .quadraticCurveTo(-4, -22, 20, -8)
    .quadraticCurveTo(4, 2, 12, 20)
    .stroke(line(m.fill, clear ? 5 : 7));
  return g.ellipse(-12, -14, 7, 4).fill(m.light);
}

/** A bendy thing's centre line: the ends drop by `left` and `right` (0 is straight), in `n` + 1 points. */
function spine(half: number, left: number, right: number, n = 12): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1;
    pts.push([t * half, (t < 0 ? left : right) * t * t]);
  }
  return pts;
}

function strokeAlong(g: Graphics, pts: [number, number][], style: Parameters<Graphics['stroke']>[0]) {
  g.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
  g.stroke(style);
}

/**
 * Draw a thing into `g`. Bendy things follow a centre line whose ends hang `droop` units lower (shifted by `sway`, one
 * end down as the other comes up); stiff things ignore both.
 */
export function drawThing(g: Graphics, kind: ThingName, droop = 0, sway = 0): Graphics {
  g.clear();
  const left = droop + sway;
  const right = droop - sway;
  switch (kind) {
    case 'pillow': {
      const p = swatch.pink;
      g.roundRect(-44, -28, 88, 56, 24).fill(p.fill).stroke(line(p.line));
      g.moveTo(-30, 0).quadraticCurveTo(0, 10, 30, 0).stroke(line(p.light, 4));
      for (const [x, y] of [
        [-44, -28],
        [44, -28],
        [-44, 28],
        [44, 28],
      ])
        g.circle(x * 0.92, y * 0.9, 6).fill(p.line);
      break;
    }
    case 'sponge': {
      const y = swatch.yellow;
      g.roundRect(-40, -26, 80, 52, 12).fill(y.fill).stroke(line(y.line));
      g.roundRect(-40, -26, 80, 16, 8).fill(swatch.green.fill).stroke(line(swatch.green.line, 4));
      for (const [x, yy, r] of [
        [-22, 6, 6],
        [0, 14, 4],
        [18, 2, 7],
        [26, 16, 4],
        [-8, -2, 3],
      ])
        g.circle(x, yy, r).fill(y.line);
      break;
    }
    case 'block': {
      g.roundRect(-34, -34, 68, 68, 6).fill(wood.light).stroke(line(wood.line));
      g.moveTo(-22, -14).lineTo(22, -14).moveTo(-22, 4).lineTo(14, 4).moveTo(-22, 20).lineTo(22, 20);
      g.stroke(line(swatch.brown.fill, 3));
      break;
    }
    case 'jar': {
      // An empty lidded glass jar: outline and a pale tint, so the stripes behind show through.
      const b = swatch.blue;
      g.roundRect(-30, -24, 60, 64, 14).fill(CLEAR).stroke(line(b.line));
      g.roundRect(-26, -38, 52, 16, 5).fill(swatch.red.fill).stroke(line(swatch.red.line, 4));
      g.moveTo(-18, -12).lineTo(-18, 24).stroke(line(0xffffff, 5));
      break;
    }
    case 'stone':
      drawStone(g);
      break;
    case 'spoon':
      drawSpoon(g);
      break;
    case 'feather':
      drawFeather(g);
      break;
    case 'marble':
      drawMarble(g, true);
      break;
    case 'ribbon': {
      const pts = spine(44, left, right);
      strokeAlong(g, pts, line(swatch.red.line, 18));
      strokeAlong(g, pts, line(swatch.red.fill, 12));
      for (const end of [pts[0], pts[pts.length - 1]])
        g.poly([end[0] - 8, end[1] + 6, end[0] + 8, end[1] + 6, end[0], end[1] - 4]).fill(swatch.red.line);
      break;
    }
    case 'straw': {
      // A clear bendy straw: an outlined tube with ridges near one end.
      const pts = spine(44, left, right);
      // Two thin walls and a pale tint between them, so the stripes behind show through the tube.
      strokeAlong(g, pts, { ...line(CLEAR.color, 16), alpha: CLEAR.alpha });
      for (const dy of [-8, 8])
        strokeAlong(
          g,
          pts.map(([x, y]) => [x, y + dy]),
          line(swatch.blue.line, 3),
        );
      for (const i of [8, 9]) {
        const [x, y] = pts[i];
        g.moveTo(x - 5, y - 8)
          .lineTo(x - 5, y + 8)
          .stroke(line(swatch.blue.line, 3));
      }
      break;
    }
    case 'sock': {
      const p = swatch.purple;
      const pts = spine(36, left, right);
      strokeAlong(g, pts, line(p.line, 34));
      strokeAlong(g, pts, line(p.fill, 26));
      const [fx, fy] = pts[pts.length - 1];
      g.ellipse(fx + 6, fy + 12, 18, 14)
        .fill(p.fill)
        .stroke(line(p.line, 4));
      const [cx, cy] = pts[1];
      g.moveTo(cx, cy - 12)
        .lineTo(cx, cy + 12)
        .stroke(line(p.light, 5));
      break;
    }
  }
  return g;
}

/** Sizes of the drawn things on the grass: a thing's feet sit 50 units below the middle of its picture. */
export const THING_LIFT = 50;

/**
 * A thing to sort. Picking it up is the test: a soft thing squashes and springs back, a hard thing gives a tiny knock
 * wobble, a bendy thing droops and sways while `carried`, and a see-through thing shows the stripes behind it.
 */
export class ThingNode extends Container {
  /** Set by the game each frame while a finger carries it. */
  carried = false;
  readonly props: ThingProps;
  private readonly body = new Container();
  private readonly g = new Graphics();
  private hopY = 0;
  private hopV = 0;
  private knock = 0;
  private droop = 0;
  private clock = 0;
  private drawn = { droop: -1, sway: 0 };

  constructor(readonly kind: ThingName) {
    super();
    this.props = MATTER_THINGS[kind];
    this.body.y = -THING_LIFT;
    this.body.addChild(this.g);
    this.addChild(this.body);
    drawThing(this.g, kind);
  }

  /** The touch-down test: a soft thing squashes a third flatter, a hard one knocks; the game plays the matching sound. */
  press() {
    if (this.props.firm === 'soft') this.body.scale.set(1.18, 0.66);
    else if (this.props.firm === 'hard') this.knock = 0.12;
  }

  hop(power = 1) {
    if (this.hopY < 0) return;
    this.hopV = -520 * power;
  }

  cheer() {
    this.hop(1.1);
  }

  /** Things have no moods; this keeps the sorting code's miss reaction shared. */
  setMood(_mood?: string, _seconds?: number) {
    this.knock = Math.max(this.knock, 0.12);
  }

  update(dt: number) {
    this.clock += dt;
    // Springs back to its shape over about a third of a second.
    const k = Math.min(1, dt * 7);
    this.body.scale.x += (1 - this.body.scale.x) * k;
    this.body.scale.y += (1 - this.body.scale.y) * k;
    this.knock = Math.max(0, this.knock - dt);
    this.body.x = this.knock > 0 ? (Math.floor(this.knock * 50) % 2 ? 2 : -2) : 0;
    if (this.hopY < 0 || this.hopV < 0) {
      this.hopV += 1900 * dt;
      this.hopY = Math.min(0, this.hopY + this.hopV * dt);
      if (this.hopY >= 0) this.hopV = 0;
    }
    this.body.y = -THING_LIFT + this.hopY;
    if (!this.props.bendy) return;
    this.droop += ((this.carried ? 1 : 0) - this.droop) * Math.min(1, dt * 6);
    if (this.droop < 0.01) this.droop = 0;
    const sway = this.carried ? Math.sin(this.clock * 6) * 8 * this.droop : 0;
    if (this.kind === 'feather') {
      // The feather's quill end hangs and its tip sways.
      this.g.rotation = this.droop * 0.5 + sway * 0.02;
      return;
    }
    if (Math.abs(this.droop - this.drawn.droop) < 0.005 && Math.abs(sway - this.drawn.sway) < 0.2) return;
    this.drawn = { droop: this.droop, sway };
    drawThing(this.g, this.kind, this.droop * 34, sway);
  }
}

/** The sign of a matter rule: a picture of its test, never a word. */
export function matterRuleIcon(rule: MatterRule): Graphics {
  const g = new Graphics();
  switch (rule) {
    case 'soft': {
      // A cushion with a finger pressing a dent into its top.
      const p = swatch.pink;
      g.moveTo(-36, -8)
        .quadraticCurveTo(-18, -10, -8, -2)
        .quadraticCurveTo(0, 6, 8, -2)
        .quadraticCurveTo(18, -10, 36, -8)
        .quadraticCurveTo(42, 14, 36, 30)
        .lineTo(-36, 30)
        .quadraticCurveTo(-42, 14, -36, -8)
        .closePath()
        .fill(p.fill)
        .stroke(line(p.line, 4));
      g.roundRect(-7, -40, 14, 38, 7).fill(swatch.peach.fill).stroke(line(swatch.peach.line, 3));
      break;
    }
    case 'hard': {
      g.moveTo(-34, 20)
        .quadraticCurveTo(-38, -10, -8, -18)
        .quadraticCurveTo(24, -26, 32, 0)
        .quadraticCurveTo(40, 26, 6, 28)
        .quadraticCurveTo(-24, 30, -34, 20)
        .closePath()
        .fill(swatch.white.line)
        .stroke(line(ink, 4));
      g.poly(starPoints(14, 6).map((v, i) => v + (i % 2 ? -26 : 26))).fill(swatch.yellow.fill);
      break;
    }
    case 'bendy': {
      // A ribbon bent into an arch, with a curved arrow showing the bend.
      g.moveTo(-34, 28).quadraticCurveTo(0, -50, 34, 28).stroke(line(swatch.red.line, 14));
      g.moveTo(-34, 28).quadraticCurveTo(0, -50, 34, 28).stroke(line(swatch.red.fill, 8));
      g.moveTo(-14, 30).quadraticCurveTo(0, 6, 14, 30).stroke(line(ink, 4));
      g.poly([14, 30, 4, 26, 16, 20]).fill(ink);
      break;
    }
    case 'seethrough': {
      // A clear jar with the stripes showing through it.
      for (let i = 0; i < 4; i++) g.rect(-28 + i * 14, -18, 14, 50).fill(STRIPE_COLORS[i % 2]);
      g.roundRect(-30, -20, 60, 54, 12).stroke(line(swatch.blue.line, 4));
      g.roundRect(-26, -34, 52, 14, 5).fill(swatch.red.fill).stroke(line(swatch.red.line, 3));
      break;
    }
  }
  return g;
}
