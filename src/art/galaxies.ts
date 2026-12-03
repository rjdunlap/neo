import { Container, Graphics } from 'pixi.js';
import { ink, swatch, toward } from './palette';
import type { GalaxyKind, GalaxyRule, SortGalaxy } from '../learning/sorting/rules';

/**
 * The invented galaxies of Critter Sort level 15 (docs/definitions/galaxy-shapes.md): each one sits on a small dark
 * paper card, like a picture taken through a telescope, while the hoops stay on Barnyard's grass. Turn, size and tint
 * never carry meaning; only the shape does.
 */
export const GALAXY_LIFT = 50;
/** The card's half-width: the card is 100 units across. */
const CARD = 50;
const NIGHT = toward(ink, swatch.blue.line, 0.25);
/** Pale blue-white and pale gold. */
const TINTS = [toward(swatch.blue.light, 0xffffff, 0.4), swatch.yellow.light] as const;

/** A spiral arm as a trail of dots, shrinking and fading outward from `r0` to `r1` over `sweep` radians. */
function arm(g: Graphics, color: number, start: number, r0: number, r1: number, sweep: number) {
  const steps = 11;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + t * sweep;
    const r = r0 + (r1 - r0) * t;
    g.circle(Math.cos(a) * r, Math.sin(a) * r, 5.5 - t * 3).fill({ color, alpha: 0.95 - t * 0.45 });
  }
}

/** The galaxy itself, centred on 0,0 and about 90 units across at size 1. */
export function drawGalaxyShape(g: Graphics, kind: GalaxyKind, color: number) {
  switch (kind) {
    case 'spiral':
      g.circle(0, 0, 20).fill({ color, alpha: 0.35 });
      arm(g, color, 0, 12, 42, 3.4);
      arm(g, color, Math.PI, 12, 42, 3.4);
      g.circle(0, 0, 11).fill(color);
      break;
    case 'barred':
      g.circle(0, 0, 16).fill({ color, alpha: 0.3 });
      arm(g, color, 0, 22, 44, 2.6);
      arm(g, color, Math.PI, 22, 44, 2.6);
      g.roundRect(-24, -5, 48, 10, 5).fill(color);
      g.circle(0, 0, 9).fill(color);
      break;
    case 'oval':
      for (const [rx, ry, alpha] of [
        [42, 28, 0.25],
        [32, 21, 0.4],
        [22, 14, 0.6],
        [11, 7, 1],
      ])
        g.ellipse(0, 0, rx, ry).fill({ color, alpha });
      break;
    case 'patchy':
      for (const [x, y, r] of [
        [-22, -14, 11],
        [14, -22, 8],
        [20, 12, 12],
        [-12, 20, 7],
        [-30, 10, 5],
      ]) {
        g.circle(x, y, r + 5).fill({ color, alpha: 0.3 });
        g.circle(x, y, r).fill({ color, alpha: 0.85 });
      }
      break;
    case 'edge':
      // A plate held sideways: a thin bright streak, a small bulge, and a dark dust line along it.
      g.ellipse(0, 0, 46, 8).fill({ color, alpha: 0.9 });
      g.ellipse(0, 0, 13, 11).fill(color);
      g.moveTo(-40, 1).lineTo(40, 1).stroke({ width: 3, color: NIGHT, cap: 'round' });
      break;
  }
}

/** A few pinprick stars at fixed spots, so every card reads as a night picture. */
const PINPRICKS = [
  [-42, -40],
  [38, -44],
  [44, 30],
  [-40, 38],
  [8, -46],
  [-46, 4],
];

function drawCard(g: Graphics, half: number) {
  g.roundRect(-half, -half, half * 2, half * 2, half * 0.33)
    .fill(NIGHT)
    .stroke({ width: 4, color: ink });
  const k = half / CARD;
  for (const [x, y] of PINPRICKS) g.circle(x * k, y * k, 1.6).fill({ color: 0xffffff, alpha: 0.75 });
}

/** A galaxy picture to sort: it hops and shakes like the other casts, and has no moods. */
export class GalaxyNode extends Container {
  private readonly body = new Container();
  private hopY = 0;
  private hopV = 0;
  private shake = 0;

  constructor(readonly galaxy: SortGalaxy) {
    super();
    this.body.y = -GALAXY_LIFT;
    const card = new Graphics();
    drawCard(card, CARD);
    const shape = new Graphics();
    drawGalaxyShape(shape, galaxy.kind, TINTS[galaxy.tint]);
    shape.rotation = galaxy.turn;
    shape.scale.set(galaxy.size);
    this.body.addChild(card, shape);
    this.addChild(this.body);
  }

  hop(power = 1) {
    if (this.hopY < 0) return;
    this.hopV = -520 * power;
  }

  cheer() {
    this.hop(1.1);
  }

  /** Pictures have no moods; this keeps the sorting code's miss reaction shared. */
  setMood(_mood?: string, _seconds?: number) {
    this.shake = Math.max(this.shake, 0.15);
  }

  update(dt: number) {
    this.shake = Math.max(0, this.shake - dt);
    this.body.x = this.shake > 0 ? (Math.floor(this.shake * 50) % 2 ? 2 : -2) : 0;
    if (this.hopY < 0 || this.hopV < 0) {
      this.hopV += 1900 * dt;
      this.hopY = Math.min(0, this.hopY + this.hopV * dt);
      if (this.hopY >= 0) this.hopV = 0;
    }
    this.body.y = -GALAXY_LIFT + this.hopY;
  }
}

/** The sign of a galaxy rule: a small night card with the shape on it, never a word. */
export function galaxyRuleIcon(rule: GalaxyRule): Graphics {
  const g = new Graphics();
  drawCard(g, 38);
  g.save().scaleTransform(0.72, 0.72);
  drawGalaxyShape(g, rule === 'arms' ? 'spiral' : rule === 'bar' ? 'barred' : rule, TINTS[0]);
  g.restore();
  return g;
}
