import { Container, Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import { label } from '../../ui/text';
import { BOARD, type PegSpot } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const PETALS: ColorName[] = ['pink', 'purple', 'blue', 'yellow', 'teal', 'red'];
export const SPECIAL: ColorName = 'orange';

/** A sea-garden bud that opens into a flower when the pearl touches it. */
export class Bud extends Container {
  readonly art = new Graphics();
  bloomed = false;
  /** How hard the bud is wiggling: a numbered bud that was not asked for shakes instead of opening. */
  private wiggle = 0;
  private age = 0;
  private readonly color: ColorName;

  constructor(
    readonly spot: PegSpot,
    rng: Rng,
  ) {
    super();
    this.color =
      spot.kind === 'special'
        ? SPECIAL
        : spot.kind === 'golden'
          ? 'yellow'
          : rng.pick(PETALS.filter((c) => c !== SPECIAL));
    this.position.set(spot.x, spot.y);
    this.addChild(this.art);
    if (typeof spot.kind === 'number') {
      const n = label(String(spot.kind), 30, ink);
      n.y = 1;
      this.addChild(n);
    }
    this.draw();
  }

  bloom() {
    if (this.bloomed) return false;
    this.bloomed = true;
    this.draw();
    this.scale.set(1.35);
    return true;
  }

  shake() {
    this.wiggle = 1;
  }

  /** A planted seed picked up again is a closed bud once more. */
  close() {
    this.bloomed = false;
    this.draw();
  }

  draw() {
    const g = this.art.clear();
    const sw = swatch[this.color];
    const r = this.spot.r ?? BOARD.peg;
    const numbered = typeof this.spot.kind === 'number';
    if (!this.bloomed) {
      // A closed bud: the special ones already show their color.
      const showy = this.spot.kind === 'special' || this.spot.kind === 'golden';
      const fill = showy ? sw.light : numbered ? 0xffffff : 0xc8ecb0;
      const line = showy ? sw.line : numbered ? swatch.blue.line : 0x7cc463;
      g.circle(0, 0, r).fill(fill).stroke({ width: 5, color: line });
      // The golden bud wears a second ring and a star, so it is the one to aim at.
      if (this.spot.kind === 'golden') {
        g.circle(0, 0, r * 0.62).stroke({ width: 4, color: sw.fill });
        g.star(0, 0, 5, r * 0.4, r * 0.18).fill(sw.fill);
      } else if (!numbered)
        g.moveTo(0, -r * 0.6)
          .lineTo(0, r * 0.6)
          .stroke({ width: 3, color: line, alpha: 0.6 });
      return;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.circle(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.55);
    }
    g.fill(sw.fill).stroke({ width: 3, color: sw.line });
    g.circle(0, 0, r * 0.55).fill(numbered ? 0xffffff : 0xffe066);
  }

  update(dt: number) {
    const k = Math.min(1, dt * 8);
    this.scale.x += (1 - this.scale.x) * k;
    this.scale.y += (1 - this.scale.y) * k;
    this.age += dt;
    this.wiggle = Math.max(0, this.wiggle - dt * 1.6);
    this.rotation = Math.sin(this.age * 28) * 0.3 * this.wiggle;
  }
}
