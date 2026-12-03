import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, type Swatch } from '../../art/palette';
import { label } from '../../ui/text';

const WATER = 0xa9d8ea,
  WATER_LINE = 0x6fb3cf,
  GRASS = 0xcbe7a4,
  GRASS_LINE = 0x9cc777,
  STONE = 0xe9dcc0,
  STONE_LINE = 0xa8946f,
  START = 0xf6e3a8;

/** The pocket map: a pond with a grassy square for each place a letter can go. */
export function mapArt(w: number, h: number, cell: number) {
  const g = new Graphics();
  g.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 30)
    .fill(WATER)
    .stroke({ width: 5, color: WATER_LINE });
  const cols = Math.round(w / cell),
    rows = Math.round(h / cell);
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const x = -w / 2 + c * cell,
        y = -h / 2 + r * cell;
      g.roundRect(x + 6, y + 6, cell - 12, cell - 12, 20)
        .fill({ color: GRASS, alpha: 0.9 })
        .stroke({ width: 3, color: GRASS_LINE });
    }
  // A few ripples between the squares.
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + ((i * 2 + 1) * w) / 10,
      y = (i % 2 ? -1 : 1) * (h / 2 + 2);
    g.moveTo(x - 12, y)
      .quadraticCurveTo(x, y - 5, x + 12, y)
      .stroke({ width: 3, color: WATER_LINE, cap: 'round' });
  }
  return g;
}

/** A stepping stone with its letter: the starting word's are sunny planks, laid words' are pale stones. */
export function stoneArt(letter: string, s: number, start: boolean, glow = false) {
  const c = new Container();
  const g = new Graphics();
  const fill = glow ? swatch.yellow.light : start ? START : STONE;
  g.roundRect(-s / 2 + 6, -s / 2 + 10, s - 12, s - 14, 18).fill(STONE_LINE);
  g.roundRect(-s / 2 + 6, -s / 2 + 6, s - 12, s - 14, 18)
    .fill(fill)
    .stroke({ width: 4, color: STONE_LINE });
  c.addChild(g);
  const t = label(letter, s * 0.44, ink);
  t.y = -2;
  c.addChild(t);
  return c;
}

/** A rack tile, or an empty space of the word line. */
export function tileArt(letter: string | null, s: number, fromMap = false) {
  const c = new Container();
  const g = new Graphics();
  if (letter === null) {
    g.roundRect(-s / 2 + 4, -s / 2 + 4, s - 8, s - 8, 16)
      .fill({ color: cream, alpha: 0.55 })
      .stroke({ width: 4, color: swatch.brown.light });
    c.addChild(g);
    return c;
  }
  g.roundRect(-s / 2, -s / 2 + 5, s, s - 5, 18).fill(swatch.brown.line);
  g.roundRect(-s / 2, -s / 2, s, s - 5, 18)
    .fill(fromMap ? START : cream)
    .stroke({ width: 4, color: swatch.brown.line });
  c.addChild(g);
  const t = label(letter, s * 0.5, ink);
  t.y = -3;
  c.addChild(t);
  return c;
}

/** The round Go button: a green disc with footprints. */
export function goArt(s: number) {
  const g = new Graphics();
  g.circle(0, 4, s / 2 - 2).fill(swatch.green.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line });
  const foot = (x: number, y: number) => {
    g.ellipse(x, y, 9, 12).fill(cream);
    for (const dx of [-8, 0, 8]) g.circle(x + dx, y - 16, 4).fill(cream);
  };
  foot(-12, 14);
  foot(14, -6);
  return g;
}

/** The back arrow: takes the last word off the map. */
export function undoArt(s: number, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.orange : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 4, color: col.line });
  g.arc(4, 4, 22, Math.PI * 1.05, Math.PI * 2.35).stroke({ width: 8, color: cream, cap: 'round' });
  g.moveTo(-26, -8).lineTo(-16, 10).lineTo(-4, -6).closePath().fill(cream);
  return g;
}

/** A soft ring on a friend's square in that friend's colour, so the goal reads before the friend is spotted. */
export function goalArt(s: number, col: Swatch = swatch.pink) {
  return new Graphics()
    .circle(0, 0, s / 2 - 12)
    .fill({ color: col.light, alpha: 0.5 })
    .stroke({ width: 4, color: col.line, alpha: 0.7 });
}

/** The island and sticker picture: a little map with a word crossing another. */
export function iconArt(word = 'MAP') {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-58, -58, 116, 116, 24).fill(WATER).stroke({ width: 4, color: WATER_LINE });
  c.addChild(g);
  const s = 34;
  // The across word on the middle row, the crossing word down through its middle letter.
  const across = ({ MAP: 'TAN', SUN: 'PUP', POT: 'DOG' } as Record<string, string>)[word] ?? 'TAN';
  [...across].forEach((ch, i) => {
    const t = stoneArt(ch, s, true);
    t.position.set((i - 1) * s, 0);
    c.addChild(t);
  });
  const mid = Math.max(0, word.indexOf(across[1]));
  [...word].forEach((ch, i) => {
    if (i === mid) return;
    const t = stoneArt(ch, s, false);
    t.position.set(0, (i - mid) * s);
    c.addChild(t);
  });
  return c;
}
