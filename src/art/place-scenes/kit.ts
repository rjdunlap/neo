import { Container, Graphics } from 'pixi.js';
import type { Updatable } from '../../app/Scene';
import { Rng } from '../../engine/random';
import { toward } from '../palette';

/**
 * What a scene draws ("Next door", the scene pass of 2026-12-02): its ground and set pieces under the games, given the
 * view, its ground line and `u`, the size of one scene unit on screen (`sceneUnit`); and the things in it to poke.
 */
export interface SceneArt {
  draw(g: Graphics, v: { w: number; h: number }, ground: number, u: number, tall: boolean): void;
  /** Made once each, placed at the scene's `pokes` spots, in order. */
  pokes?: readonly (() => Poke)[];
  /** A night scene: the sky darkens and stars come out over the land's own evening sky. */
  night?: boolean;
}

/** How a poked thing moves: a hop, a rock on its foot, or a bob on the water. */
export type PokeMove = 'hop' | 'rock' | 'bob';

/**
 * A thing in a scene that is not a game but answers a poke, like a point-and-click game's hotspots: it moves and makes
 * its sound. A thing on the water bobs gently all the time.
 */
export class Poke extends Container implements Updatable {
  private t = 0;
  private left = 0;
  constructor(
    art: Container,
    readonly sound: () => void,
    private readonly move: PokeMove,
    private readonly idle = move === 'bob',
  ) {
    super();
    this.addChild(art);
    this.eventMode = 'static';
    this.cursor = 'pointer';
  }
  poke() {
    this.left = 0.7;
    this.sound();
  }
  update(dt: number) {
    this.t += dt;
    const art = this.children[0];
    if (!art) return;
    this.left = Math.max(0, this.left - dt);
    const k = this.left / 0.7;
    const still = this.idle ? Math.sin(this.t * 1.6) * 2 : 0;
    if (this.move === 'hop') art.y = -Math.abs(Math.sin(k * Math.PI * 2)) * 26 * k;
    else if (this.move === 'rock') art.rotation = Math.sin(k * Math.PI * 4) * 0.18 * k;
    else {
      art.y = still - Math.sin(k * Math.PI * 3) * 8 * k;
      art.rotation = Math.sin(k * Math.PI * 3) * 0.08 * k;
    }
  }
}

/** A wavy band filled from `y` to the foot of the view: a hill, a shore or a field's edge. */
export function band(
  g: Graphics,
  v: { w: number; h: number },
  y: number,
  amp: number,
  waves: number,
  phase: number,
  color: number,
  to = v.h + 10,
) {
  const pts: number[] = [-10, to];
  for (let x = -10; x <= v.w + 10; x += 12) {
    pts.push(x, y + Math.sin((x / v.w) * Math.PI * waves + phase) * amp);
  }
  pts.push(v.w + 10, to);
  g.poly(pts).fill(color);
}

/** Soft round hills on the skyline, from `y` down to `to`. */
export function farHills(
  g: Graphics,
  v: { w: number; h: number },
  y: number,
  to: number,
  colors: number[],
  u: number,
) {
  colors.forEach((c, i) => band(g, v, y + i * 22 * u, 14 * u, 3 + i, i * 1.7, c, to));
}

/** A round tree, its foot at (x, y), `s` its size. */
export function roundTree(g: Graphics, x: number, y: number, s: number, leaf = 0x6fbf5a) {
  g.rect(x - 7 * s, y - 50 * s, 14 * s, 50 * s).fill(0x9c6b3c);
  g.circle(x, y - 78 * s, 40 * s).fill(leaf);
  g.circle(x - 26 * s, y - 60 * s, 26 * s).fill(toward(leaf, 0x000000, 0.08));
  g.circle(x + 26 * s, y - 62 * s, 28 * s).fill(toward(leaf, 0xffffff, 0.08));
}

/** Tufts and flowers sprinkled over a stretch of ground, seeded so a view always draws the same. */
export function sprinkle(
  g: Graphics,
  seed: number,
  area: { x: number; y: number; w: number; h: number },
  n: number,
  draw: (g: Graphics, x: number, y: number, rng: Rng) => void,
) {
  const rng = new Rng(seed);
  for (let i = 0; i < n; i++) draw(g, area.x + rng.range(0, area.w), area.y + rng.range(0, area.h), rng);
}

/** Stars over a night sky, seeded. */
export function stars(g: Graphics, v: { w: number; h: number }, to: number, seed: number) {
  const rng = new Rng(seed);
  for (let i = 0; i < 46; i++) {
    const x = rng.range(10, v.w - 10);
    const y = rng.range(130, to);
    const r = rng.range(1.5, 3.5);
    g.circle(x, y, r).fill({ color: 0xfff6c8, alpha: rng.range(0.6, 1) });
  }
}

/** A Graphics wrapped in a Container with its foot at (0, 0), for a poke or a game's thing. */
export function piece(draw: (g: Graphics) => void): Container {
  const g = new Graphics();
  draw(g);
  const c = new Container();
  c.addChild(g);
  return c;
}
