import { Container, Graphics } from 'pixi.js';
import { Critter } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import type { View } from '../../engine/view';
import {
  BASKET_HALF,
  FRIEND_SCALE,
  MARK_R,
  period,
  WEIGHT,
  type Column,
  type Friend,
  type Hook,
  type SwingLayout,
} from './logic';
import { SPECS, BRASS, ROPE } from './common';

// What the three modes draw and ring: the friends' bell notes and names, the goals, the swing rig, the tree and the sky. Imported only by gameplay files, so it stays in the lazy chunk.

/** Each friend's bell note (pentatonic steps), so a round plays a little tune; the heaviest sing lowest. */
export const NOTES: Record<Friend, number> = {
  cow: 1,
  pig: 2,
  bear: 3,
  dog: 4,
  bunny: 5,
  frog: 6,
  duck: 7,
  cat: 8,
  mouse: 9,
};
export const NAMES: Record<Friend, string> = {
  bunny: 'Bunny',
  duck: 'Duck',
  mouse: 'Mouse',
  bear: 'Bear',
  frog: 'Frog',
  cat: 'Cat',
  dog: 'Dog',
  pig: 'Pig',
  cow: 'Cow',
};
export const LEAF = [0x6cc070, 0x5bb062, 0x7fd07c];

export const NEST_BIRD = { hid: 16, up: -14 };

/** Wind chimes: a little bar on a string with four brass tubes. */
export function chimesArt(): Graphics {
  const g = new Graphics().moveTo(0, -80).lineTo(0, -34).stroke({ width: 3, color: wood.line });
  g.roundRect(-34, -38, 68, 10, 5).fill(wood.fill).stroke({ width: 3, color: wood.line });
  for (const [i, len] of [44, 54, 62, 50].entries()) {
    const x = -24 + i * 16;
    g.moveTo(x, -28).lineTo(x, -20).stroke({ width: 2, color: wood.line });
    g.roundRect(x - 5, -20, 10, len, 5)
      .fill(BRASS.fill)
      .stroke({ width: 3, color: BRASS.line });
  }
  return g.circle(0, 10, 7).fill(BRASS.line);
}

/** An apple on a twig: `apple` is the part that drops. */
export function appleArt(): { art: Container; apple: Container } {
  const art = new Container();
  art.addChild(
    new Graphics()
      .moveTo(0, -80)
      .lineTo(0, -12)
      .stroke({ width: 4, color: wood.line })
      .ellipse(12, -16, 13, 7)
      .fill(LEAF[0])
      .stroke({ width: 3, color: 0x3f8a46 }),
  );
  const apple = new Container();
  apple.addChild(
    new Graphics()
      .moveTo(0, 0)
      .bezierCurveTo(-30, -10, -34, 40, -6, 38)
      .quadraticCurveTo(0, 36, 6, 38)
      .bezierCurveTo(34, 40, 30, -10, 0, 0)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line, join: 'round' })
      .moveTo(0, -2)
      .lineTo(1, -10)
      .stroke({ width: 4, color: wood.line, cap: 'round' })
      .ellipse(-10, 6, 5, 8)
      .fill({ color: 0xffffff, alpha: 0.4 }),
  );
  art.addChild(apple);
  return { art, apple };
}

/** A bird's nest on a twig: `bird` hides behind the rim and peeks out. */
export function nestArt(): { art: Container; bird: Container } {
  const art = new Container();
  art.addChild(new Graphics().moveTo(0, -80).lineTo(0, -2).stroke({ width: 4, color: wood.line }));
  const bird = new Container();
  bird.addChild(
    new Graphics()
      .circle(0, 0, 16)
      .fill(swatch.blue.fill)
      .stroke({ width: 4, color: swatch.blue.line })
      .poly([14, -2, 28, 3, 14, 8])
      .fill(swatch.yellow.fill)
      .stroke({ width: 2, color: swatch.yellow.line })
      .circle(6, -4, 3.5)
      .fill(0x2b2b3a),
  );
  bird.y = NEST_BIRD.hid;
  art.addChild(
    bird,
    new Graphics()
      .ellipse(0, 22, 36, 16)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .moveTo(-28, 18)
      .lineTo(26, 26)
      .moveTo(-24, 28)
      .lineTo(30, 18)
      .stroke({ width: 2, color: wood.line }),
  );
  return { art, bird };
}

/** The apple's basket on the grass. */
export function basketArt(): Graphics {
  const { w, h } = BASKET_HALF;
  return new Graphics()
    .poly([-w, -h + 8, w, -h + 8, w - 8, h, -w + 8, h])
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line, join: 'round' })
    .moveTo(-w + 4, 0)
    .lineTo(w - 4, 0)
    .moveTo(-w + 6, h - 10)
    .lineTo(w - 6, h - 10)
    .stroke({ width: 3, color: wood.line })
    .roundRect(-w - 4, -h + 2, 2 * w + 8, 12, 6)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
}

/** Level 7's guess marker: a small paw over the friend she picked. */
export function pawArt(g: Graphics, color: { fill: number; line: number } = swatch.red): Graphics {
  g.circle(0, 0, MARK_R).fill({ color: 0xffffff, alpha: 0.9 }).stroke({ width: 4, color: color.line });
  g.ellipse(0, 6, 12, 10).fill(color.fill);
  for (const [x, y] of [
    [-13, -8],
    [-4, -14],
    [5, -14],
    [14, -8],
  ])
    g.circle(x, y, 5).fill(color.fill);
  return g;
}

export function mittenArt(): Graphics {
  return new Graphics()
    .roundRect(-34, -30, 56, 60, 26)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line })
    .ellipse(22, -6, 14, 11)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line })
    .roundRect(-44, -26, 18, 52, 8)
    .fill(0xffffff)
    .stroke({ width: 3, color: swatch.white.line });
}

/** One swing: a container at the pivot, turned by the swing's angle, with two ropes, a seat and the friend standing on it. */
export class Rig {
  readonly arm = new Container();
  readonly rope = new Graphics();
  readonly seat = new Graphics()
    .roundRect(-62, -6, 124, 20, 8)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  critter: Critter;
  /** Drawn rope length, eased when the rope moves hooks. */
  L = 0;
  /** Drawn height (degrees) and the height it eases toward. */
  A = 0;
  target = 0;
  t0: number | null = null;
  /** Set while the swing is held at a fixed angle (drawing back before a release). */
  held: number | null = null;
  private lastPhase = 0;

  constructor(
    public hook: Hook,
    public friend: Friend,
    readonly col: Column,
  ) {
    this.critter = this.makeCritter(friend);
    this.arm.eventMode = 'none';
    this.arm.addChild(this.rope, this.seat, this.critter);
  }

  makeCritter(f: Friend): Critter {
    const c = new Critter(SPECS[f]);
    c.scale.set(FRIEND_SCALE[WEIGHT[f]]);
    return c;
  }

  setFriend(f: Friend) {
    this.friend = f;
    this.critter.destroy({ children: true });
    this.critter = this.makeCritter(f);
    this.arm.addChild(this.critter);
  }

  angle(t: number): number {
    if (this.held !== null) return this.held;
    if (this.t0 === null) return 0;
    return -this.A * Math.cos((2 * Math.PI * (t - this.t0)) / period(this.hook));
  }

  /** Draws the swing at time t; returns true when the friend has just swooped forward through the middle. */
  draw(t: number, pivotX: number, pivotY: number): boolean {
    const a = this.angle(t);
    this.arm.position.set(pivotX, pivotY);
    this.arm.rotation = (-a * Math.PI) / 180;
    const heavy = WEIGHT[this.friend] === 'heavy' ? 6 : 0;
    this.rope
      .clear()
      .moveTo(-52, 0)
      .lineTo(-52, this.L + heavy)
      .moveTo(52, 0)
      .lineTo(52, this.L + heavy)
      .stroke({ width: 5, color: ROPE, cap: 'round' });
    this.seat.y = this.L + heavy;
    this.critter.position.set(0, this.L + heavy - 4);
    const phase = this.A > 0.5 ? a / this.A : 0;
    const swoop = this.lastPhase < 0 && phase >= 0 && a > this.lastPhase * this.A && this.A > 4;
    this.lastPhase = phase;
    return swoop;
  }

  destroy() {
    this.arm.destroy({ children: true });
  }
}

export function swingBackdrop(view: View) {
  return new Backdrop(
    {
      sky: [0xbfe6ff, 0xf3fbe8],
      hills: [0xbfe3a0, 0x9fd38a, 0x86c96e],
      horizon: 0.72,
      clouds: 2,
      sun: true,
      seed: 317,
    },
    view,
  );
}

export function drawSwingTree(g: Graphics, L: SwingLayout, view: View, boughs: readonly (readonly Hook[])[]) {
  g.clear();
  const cols = L.columns;
  const top = Math.min(...cols.map((c) => c.pivot.long.y));
  const trunkX =
    cols.length === 1
      ? Math.min(view.w - 60, cols[0].pivot.middle.x + 300)
      : cols.length === 3
        ? (cols[1].pivot.middle.x + cols[2].pivot.middle.x) / 2
        : (cols[0].pivot.middle.x + cols[1].pivot.middle.x) / 2 + 30;
  g.roundRect(trunkX - 34, top - 40, 68, L.seatY - top + 140, 26)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  for (const [i, c] of cols.entries()) {
    // Only the boughs in use: her three hooks at levels 4–6, otherwise the hook each swing hangs from.
    const used = boughs[i];
    for (const h of used) {
      const p = c.pivot[h];
      const from = Math.min(p.x - 70, trunkX),
        to = Math.max(p.x + 70, trunkX);
      g.roundRect(from, p.y - 14, to - from, 22, 11)
        .fill(wood.fill)
        .stroke({ width: 4, color: wood.line });
      g.circle(p.x, p.y + 6, 7).stroke({ width: 4, color: 0x8c8c9c });
    }
  }
  // Leaves along the top, and over the trunk.
  // A crown in rows, each narrower than the one below, so a tall view shows a tree rather than a hedge.
  for (let k = 3; k >= 0; k--) {
    const y0 = top - 70 - k * 120;
    if (y0 < -90) continue;
    const half = view.w / 2 + 40 - k * 150;
    for (let x = view.w / 2 - half; x <= view.w / 2 + half; x += 90) {
      g.circle(x, y0 + Math.sin(x * 0.05 + k) * 18, 78).fill(LEAF[(Math.abs(Math.round(x / 90)) + k) % 3]);
    }
  }
  g.circle(trunkX, top - 30, 90).fill(LEAF[1]);
}
