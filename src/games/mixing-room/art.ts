import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { jar, mark } from '../paint-mixer/art';
import { mix, POT_COLOR, POTS, type Counts, type Pot } from '../paint-mixer/logic';

// Mixing Room's drawings: Paint Mixer's glass jar, pot marks and drop-weighted swatch, a vat, a counts row and the icon.

const TIN = 0xbfc6d2;
const TIN_LINE = 0x6f7a8c;

/** The swatch for counts in the case's paint order, by Paint Mixer's drop-weighted mix; undefined when empty. */
export function swatchFor(pots: readonly Pot[], counts: readonly number[]): number | undefined {
  const c = Object.fromEntries(POTS.map((p) => [p, 0])) as Counts;
  pots.forEach((p, i) => (c[p] += counts[i]));
  return mix(c);
}

/** One row of exact counts, each a number beside its paint's coloured mark, centred on (0, 0) and `size` tall. */
export function countsRow(pots: readonly Pot[], counts: readonly number[], size: number): Container {
  const node = new Container();
  const step = size * 2.1;
  pots.forEach((p, i) => {
    const x = (i - (pots.length - 1) / 2) * step;
    const n = label(String(counts[i]), size, ink);
    n.position.set(x - size * 0.45, 0);
    const chip = new Graphics()
      .circle(0, 0, size * 0.46)
      .fill(POT_COLOR[p])
      .stroke({ width: 3, color: swatch[p].line });
    mark(chip, p, size * 0.5);
    chip.position.set(x + size * 0.5, 0);
    node.addChild(n, chip);
  });
  return node;
}

/** A glass jar `h` tall holding `color`, centred on (0, 0). Paint Mixer's jar is 190 tall. */
export function glass(color: number, h: number): Container {
  const j = jar(color);
  j.scale.set(h / 190);
  return j;
}

/** The labelled place a poured jar leaves on the shelf: a dashed outline with its letter. */
export function silhouette(h: number): Graphics {
  const w = h * 0.66;
  const g = new Graphics();
  const dash = 12;
  const x0 = -w / 2;
  const y0 = -h / 2;
  for (let x = x0; x < x0 + w; x += dash * 2) {
    g.moveTo(x, y0).lineTo(Math.min(x + dash, x0 + w), y0);
    g.moveTo(x, y0 + h).lineTo(Math.min(x + dash, x0 + w), y0 + h);
  }
  for (let y = y0; y < y0 + h; y += dash * 2) {
    g.moveTo(x0, y).lineTo(x0, Math.min(y + dash, y0 + h));
    g.moveTo(x0 + w, y).lineTo(x0 + w, Math.min(y + dash, y0 + h));
  }
  return g.stroke({ width: 3, color: ink, alpha: 0.3 });
}

/** A tin vat `size` across, centred on (0, 0), filled to `fill` (0 to 1) with `color`. */
export function vatArt(color: number | undefined, fill: number, size: number): Graphics {
  const w = size;
  const h = size * 0.8;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 18)
    .fill(TIN)
    .stroke({ width: 4, color: TIN_LINE });
  if (color !== undefined && fill > 0) {
    const ph = (h - 16) * Math.min(1, fill);
    g.roundRect(-w / 2 + 8, h / 2 - 8 - ph, w - 16, ph, 12).fill(color);
  }
  return g
    .ellipse(0, -h / 2, w / 2, 10)
    .fill({ color: 0xffffff, alpha: 0.4 })
    .stroke({ width: 4, color: TIN_LINE });
}

/**
 * A short drop meter `w` wide: `used` of `capacity` cells filled, with `empty` centred on the unfilled part so it can
 * pulse when a matching mix is still short of an order.
 */
export function meterArt(used: number, capacity: number, w: number): { node: Container; empty: Graphics } {
  const node = new Container();
  const filled = new Graphics();
  const empty = new Graphics();
  const cell = w / capacity;
  const midX = (used * cell) / 2;
  empty.position.set(midX, 0);
  for (let i = 0; i < capacity; i++) {
    const x = -w / 2 + i * cell + 2;
    if (i < used) {
      filled
        .roundRect(x, -10, cell - 4, 20, 5)
        .fill(swatch.teal.fill)
        .stroke({ width: 2, color: swatch.teal.line });
    } else {
      empty
        .roundRect(x - midX, -10, cell - 4, 20, 5)
        .fill(cream)
        .stroke({ width: 2, color: swatch.teal.line });
    }
  }
  node.addChild(filled, empty);
  return { node, empty };
}

/** The counter the room stands on: a cut-paper wall and a wooden worktop. */
export function roomArt(w: number, h: number): Graphics {
  const g = new Graphics().rect(0, 0, w, h).fill(swatch.purple.light);
  for (let x = 40; x < w; x += 90) g.rect(x, 0, 30, h).fill({ color: 0xffffff, alpha: 0.18 });
  return g.rect(0, h * 0.62, w, h * 0.38).fill({ color: wood.light, alpha: 0.6 });
}

/** The hub icon and sticker: two lettered jars beside a vat. */
export function iconArt(): Container {
  const node = new Container();
  const orange = swatchFor(['red', 'yellow'], [1, 2])!;
  const a = glass(POT_COLOR.red, 50);
  a.position.set(-30, -12);
  const b = glass(POT_COLOR.yellow, 50);
  b.position.set(-4, -18);
  const v = vatArt(orange, 0.6, 46);
  v.position.set(22, 18);
  const la = label('A', 18, ink);
  la.position.set(-30, 22);
  const lb = label('B', 18, ink);
  lb.position.set(-4, 16);
  node.addChild(new Graphics().circle(0, 0, 48).fill(cream), a, b, v, la, lb);
  return node;
}
