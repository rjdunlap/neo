import { Circle, Container, Graphics, Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { FONT } from '../../ui/text';
import {
  BRANCH_Y,
  CARD,
  HOOK_HIT,
  REPLAY_HIT,
  WHEEL_R,
  type LiftLayout,
  type Look,
  type Pt,
  type Rig,
} from './logic';
import { BRASS, ROPE } from './common';

// Lift It's drawing, imported only by `game.ts` so it stays in the game's lazy chunk. What the listing (`index.ts`)
// also draws stays in `common.ts`. Each helper draws into a `Graphics` the game owns or returns a fresh node; the game
// keeps the state, layout and rules.

export const KNOT_COLOR = 0xf3e2c0;
/** Each round's sky, hills and leaves; the meadow is the game's first look. */
export const SCENES: Record<Look, { sky: [number, number]; hills: number[]; sun: boolean; leaf: number[] }> =
  {
    meadow: {
      sky: [0xbfe6ff, 0xf3fbe8],
      hills: [0xbfe3a0, 0x9fd38a, 0x86c96e],
      sun: true,
      leaf: [0x6cc070, 0x5bb062, 0x7fd07c],
    },
    spring: {
      sky: [swatch.blue.light, swatch.pink.light],
      hills: [swatch.green.light, 0xbfe3a0, 0x9fd38a],
      sun: true,
      leaf: [0x7fd07c, 0x6cc070, 0x8fdc86],
    },
    autumn: {
      sky: [swatch.yellow.light, swatch.orange.light],
      hills: [swatch.orange.light, swatch.yellow.light, swatch.brown.light],
      sun: true,
      leaf: [swatch.orange.fill, swatch.red.fill, swatch.yellow.fill],
    },
    evening: {
      sky: [swatch.purple.light, swatch.orange.light],
      hills: [0x9fb8d8, 0x86a8c8, 0x7096b8],
      sun: false,
      leaf: [0x4f9a68, 0x45895c, 0x5aa874],
    },
  };

export function pawArt(): Graphics {
  return new Graphics()
    .ellipse(0, 4, 9, 8)
    .fill(ink)
    .circle(-9, -7, 4)
    .circle(-3, -11, 4)
    .circle(3, -11, 4)
    .circle(9, -7, 4)
    .fill(ink);
}

/** The replay button: a round button with a curled arrow, 120 across. */
export function replayArt(): Container {
  const c = new Container();
  const g = new Graphics()
    .circle(0, 0, REPLAY_HIT - 4)
    .fill({ color: 0xffffff, alpha: 0.9 })
    .stroke({ width: 6, color: wood.line });
  // Three quarters of a circle, and its arrowhead.
  g.arc(0, 0, 28, -Math.PI * 0.35, Math.PI * 1.25).stroke({
    width: 10,
    color: swatch.green.fill,
    cap: 'round',
  });
  const a = -Math.PI * 0.35;
  const tip = { x: 28 * Math.cos(a), y: 28 * Math.sin(a) };
  g.poly([tip.x - 16, tip.y - 6, tip.x + 14, tip.y - 14, tip.x + 4, tip.y + 16]).fill(swatch.green.fill);
  c.addChild(g);
  return c;
}

export function cardArt(n: number): Container {
  const c = new Container();
  const bg = new Graphics();
  c.addChild(bg);
  const t = new Text({
    text: String(n),
    style: { fontFamily: FONT, fontSize: 52, fontWeight: '700', fill: ink },
  });
  t.anchor.set(0.5);
  t.y = -14;
  c.addChild(t);
  // That many knot dots under the numeral, so the card can be counted without reading.
  const dots = new Graphics();
  const per = Math.min(n, 5),
    rows = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5),
      col = i % 5,
      inRow = row < rows - 1 ? per : n - row * 5;
    dots.circle((col - (inRow - 1) / 2) * 18, 30 + row * 16 - (rows - 1) * 8, 6).fill(ROPE);
  }
  c.addChild(dots);
  c.hitArea = new Circle(0, 0, CARD / 2 + 4);
  return c;
}

/** Visual spacing of the knots along the rope. */
const KNOT_GAP = 46;

/** One autumn leaf drifting down past the ledge. */
export function leafArt(color: number): Graphics {
  return new Graphics()
    .ellipse(0, 0, 14, 8)
    .fill(color)
    .moveTo(-14, 0)
    .lineTo(14, 0)
    .stroke({ width: 2, color: wood.line, alpha: 0.5 });
}

/** The board behind the pull counter. */
export function counterBoard(): Graphics {
  return new Graphics()
    .roundRect(-70, -50, 140, 100, 22)
    .fill({ color: 0xffffff, alpha: 0.9 })
    .stroke({ width: 5, color: wood.line });
}

/** The pet's big helping paw, in its fur colours. */
export function helperPawArt(g: Graphics, fur: { fill: number; light: number }) {
  g.ellipse(0, 10, 30, 26)
    .circle(-30, -20, 13)
    .circle(-11, -34, 13)
    .circle(11, -34, 13)
    .circle(30, -20, 13)
    .fill(fur.fill)
    .stroke({ width: 5, color: ink })
    .ellipse(0, 12, 17, 14)
    .fill(fur.light);
}

/** A number card's face, lit yellow while it glows. */
export function cardFace(g: Graphics, glowing: boolean) {
  g.clear()
    .roundRect(-CARD / 2, -CARD / 2, CARD, CARD, 20)
    .fill(glowing ? swatch.yellow.light : 0xffffff)
    .stroke({ width: glowing ? 9 : 5, color: glowing ? swatch.yellow.fill : wood.line });
}

/** The tree: trunk, the bough with the rope's ring, the ledge at her height, leaves, and the look's blossom or lantern. */
export function treeArt(
  g: Graphics,
  L: LiftLayout,
  ledge: { from: number },
  y: number,
  look: Look,
  viewW: number,
) {
  g.clear();
  g.roundRect(L.trunkX - 40, BRANCH_Y - 30, 80, L.groundY - BRANCH_Y + 50, 30)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  // The branch over the crate, with the ring the rope's standing end ties to.
  g.roundRect(L.ring.x - 70, BRANCH_Y - 14, L.trunkX - L.ring.x + 70, 28, 14)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  g.circle(L.ring.x, L.ring.y + 8, 9).stroke({ width: 5, color: 0x8c8c9c });
  if (L.movableKnot) g.circle(L.cx + WHEEL_R, L.ring.y + 8, 9).stroke({ width: 5, color: 0x8c8c9c });
  // The ledge: a plank on the bough at her height.
  g.roundRect(ledge.from, y, L.trunkX - ledge.from, 24, 10)
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line });
  g.moveTo(ledge.from + 30, y + 24)
    .lineTo(L.trunkX - 30, y + 110)
    .stroke({ width: 10, color: wood.line });
  // Leaves along the top.
  const leaf = SCENES[look].leaf;
  for (let x = L.ring.x - 120; x <= viewW + 60; x += 95)
    g.circle(x, BRANCH_Y - 40 + Math.sin(x * 0.05) * 14, 70).fill(leaf[Math.abs(Math.round(x / 95)) % 3]);
  g.circle(L.trunkX, BRANCH_Y + 10, 95).fill(leaf[1]);
  if (look === 'spring')
    // Blossom on the bough.
    for (let x = L.ring.x - 100; x <= viewW + 40; x += 95)
      for (const [dx, dy] of [
        [-30, 10],
        [18, -4],
        [-4, 34],
      ])
        g.circle(x + dx, BRANCH_Y - 40 + Math.sin(x * 0.05) * 14 + dy, 9)
          .fill(swatch.pink.light)
          .circle(x + dx, BRANCH_Y - 40 + Math.sin(x * 0.05) * 14 + dy, 3.5)
          .fill(swatch.yellow.fill);
  if (look === 'evening') {
    // A lantern hangs from the bough, left of the ring.
    const lx = L.ring.x - 60;
    g.moveTo(lx, BRANCH_Y + 10)
      .lineTo(lx, BRANCH_Y + 50)
      .stroke({ width: 3, color: ink });
    g.circle(lx, BRANCH_Y + 76, 34).fill({ color: swatch.yellow.light, alpha: 0.35 });
    g.roundRect(lx - 14, BRANCH_Y + 54, 28, 40, 8)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: wood.line });
    g.rect(lx - 10, BRANCH_Y + 48, 20, 7).fill(wood.line);
  }
}

/** Where the rope runs: the crate's top, its wheel (`crate`), the branch's wheel (`branch`), the free end (`end`) and the crate's tie ring. */
export interface RopeEnds {
  top: number;
  crate: Pt;
  branch: Pt;
  end: Pt;
  tie: Pt;
}

/** The rope for a rig, round its wheels to the free end, with pale knots moving along the free end as `knots` of rope come. */
export function ropeArt(g: Graphics, rig: Rig, L: LiftLayout, ends: RopeEnds, knots: number) {
  g.clear();
  const { top, crate: C, branch: B, end: H } = ends;
  const r = WHEEL_R;
  const stroke = { width: 7, color: ROPE, cap: 'round' as const, join: 'round' as const };
  let free: [Pt, Pt] | null = null;
  if (rig === 'three') {
    const tie = ends.tie;
    g.moveTo(tie.x, tie.y)
      .lineTo(B.x - r, B.y)
      .arc(B.x, B.y, r, Math.PI, 2 * Math.PI)
      .lineTo(C.x - r, C.y)
      .arc(C.x, C.y, r, Math.PI, 0, true)
      .lineTo(H.x, H.y)
      .stroke(stroke);
    free = [{ x: C.x + r, y: C.y }, H];
  } else if (L.movableKnot && (rig === 'fixed' || rig === 'both')) {
    const anchor = { x: C.x + r, y: rig === 'both' ? L.ring.y + 14 : top };
    g.moveTo(anchor.x, anchor.y);
    if (rig === 'both') g.lineTo(C.x + r, C.y).arc(C.x, C.y, r, 0, Math.PI);
    g.lineTo(B.x + r, B.y)
      .arc(B.x, B.y, r, 0, Math.PI, true)
      .lineTo(H.x, H.y)
      .stroke(stroke);
    g.circle(anchor.x, anchor.y, 8).fill(ROPE);
    free = [{ x: B.x - r, y: B.y }, H];
  } else if (rig === 'fixed') {
    g.moveTo(L.cx + r, top)
      .lineTo(B.x - r, B.y)
      .arc(B.x, B.y, r, Math.PI, 2 * Math.PI)
      .lineTo(H.x, H.y)
      .stroke(stroke);
    g.circle(L.cx + r, top - 4, 7).fill(ROPE);
    free = [{ x: B.x + r, y: B.y }, H];
  } else if (rig === 'movable' || rig === 'both') {
    g.moveTo(L.ring.x, L.ring.y + 14)
      .lineTo(C.x - r, C.y)
      .arc(C.x, C.y, r, Math.PI, 0, true);
    if (rig === 'movable') {
      g.lineTo(H.x, H.y);
      free = [{ x: C.x + r, y: C.y }, H];
    } else {
      g.lineTo(B.x - r, B.y)
        .arc(B.x, B.y, r, Math.PI, 2 * Math.PI)
        .lineTo(H.x, H.y);
      free = [{ x: B.x + r, y: B.y }, H];
    }
    g.stroke(stroke);
    g.circle(L.ring.x, L.ring.y + 14, 8).fill(ROPE);
  }
  // Pale knots along the free end, moving as the rope comes.
  if (free) {
    const [a, b] = free;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const phase = (((knots * KNOT_GAP) % KNOT_GAP) + KNOT_GAP) % KNOT_GAP;
    for (let s = phase + 20; s < len - 30; s += KNOT_GAP) {
      const k = s / len;
      g.circle(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 6).fill(KNOT_COLOR);
    }
  }
}

/** The rope's handle: a pale ring for a bare crate, a grey knot when nobody can pull, else a rope knot; and an arrow the way to pull. */
export function handleArt(k: Graphics, rig: Rig, nobody: boolean, up: boolean) {
  k.clear();
  if (rig === 'direct') {
    k.circle(0, 0, 44)
      .fill({ color: 0xffffff, alpha: 0.35 })
      .stroke({ width: 5, color: 0xffffff, alpha: 0.9 });
  } else {
    k.circle(0, 0, 40)
      .fill(nobody ? 0xc8c8c8 : ROPE)
      .stroke({ width: 6, color: nobody ? 0x9a9a9a : wood.line });
    k.circle(-10, -10, 9).fill({ color: KNOT_COLOR, alpha: 0.7 });
  }
  const ay = up ? -62 : 62;
  k.moveTo(-18, ay + (up ? 14 : -14))
    .lineTo(0, ay)
    .lineTo(18, ay + (up ? 14 : -14))
    .stroke({ width: 7, color: nobody ? 0x9a9a9a : 0xffffff, cap: 'round', join: 'round' });
}

/** An empty hook a wheel can hang on, brighter while a wheel hovers over it. */
export function emptyHookArt(g: Graphics, p: Pt, hover: boolean) {
  g.circle(p.x, p.y, HOOK_HIT - 6)
    .fill({ color: 0xffffff, alpha: hover ? 0.4 : 0.18 })
    .stroke({ width: hover ? 8 : 5, color: hover ? swatch.yellow.fill : 0xffffff, alpha: 0.9 });
  g.moveTo(p.x, p.y - WHEEL_R - 10)
    .lineTo(p.x, p.y - 14)
    .stroke({ width: 5, color: 0x8c8c9c });
  g.circle(p.x, p.y - 6, 9).stroke({ width: 5, color: 0x8c8c9c });
}

/** The crate's tie ring: cream while the rope's end is on the branch, rope-coloured with a knot once tied to the crate. */
export function tieArt(g: Graphics, tied: boolean) {
  g.clear()
    .circle(0, 0, 27)
    .fill(tied ? ROPE : cream)
    .stroke({ color: wood.line, width: 5 })
    .circle(0, 0, 12)
    .stroke({ color: tied ? KNOT_COLOR : BRASS.line, width: 6 });
  if (tied) g.circle(0, 0, 7).fill(KNOT_COLOR);
}
