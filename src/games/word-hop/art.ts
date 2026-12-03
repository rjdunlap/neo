import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';

const LEAF = 0x9fd27f,
  LEAF_LINE = 0x6aa34f,
  BARK = 0xb98a5a,
  BARK_LINE = 0x8a5f37,
  START = 0xf6e3a8,
  PREVIEW = 0xe6f7d6;

export type PlatformKind = 'plain' | 'start' | 'ledge' | 'goal';

export interface PlatformLook {
  kind: PlatformKind;
  /** In the plan (or under the frog): a sunny face. */
  planned: boolean;
  /** One letter from the plan's end, on the first level: a pale green face. */
  preview: boolean;
  /** The letter that changed from the word before in the plan (-1 for none). */
  changed: number;
}

/**
 * A word platform: a leafy floating log with a tile per letter. The start and the rest ledge are wider planks; the
 * friend's has a pink edge; the letter that changed on the way here is yellow.
 */
export function platformArt(word: string, w: number, h: number, look: PlatformLook) {
  const c = new Container();
  const g = new Graphics();
  const edge = look.kind === 'goal' ? swatch.pink.line : look.kind === 'ledge' ? swatch.blue.line : BARK_LINE;
  // Leaves and roots hanging under the log.
  for (const dx of [-0.32, 0, 0.32]) {
    g.moveTo(w * dx, h / 2 - 4)
      .quadraticCurveTo(w * dx + 8, h / 2 + 18, w * dx - 2, h / 2 + 28)
      .stroke({ width: 4, color: LEAF_LINE, cap: 'round' });
    g.ellipse(w * dx - 2, h / 2 + 30, 9, 6).fill(LEAF);
  }
  g.roundRect(-w / 2, -h / 2 + 6, w, h - 6, h / 3).fill(edge);
  const face = look.planned ? START : look.preview ? PREVIEW : look.kind === 'plain' ? BARK : cream;
  g.roundRect(-w / 2, -h / 2, w, h - 6, h / 3)
    .fill(face)
    .stroke({ width: 5, color: edge });
  // Grass along the top.
  g.roundRect(-w / 2 + 8, -h / 2 - 6, w - 16, 14, 7)
    .fill(LEAF)
    .stroke({ width: 3, color: LEAF_LINE });
  c.addChild(g);
  const n = word.length;
  const tile = Math.min((w - 24) / n - 6, h - 26);
  [...word].forEach((ch, i) => {
    const x = (i - (n - 1) / 2) * (tile + 6);
    const t = new Graphics()
      .roundRect(x - tile / 2, -tile / 2 + 2, tile, tile, 12)
      .fill(i === look.changed ? swatch.yellow.fill : cream)
      .stroke({ width: 3, color: i === look.changed ? swatch.yellow.line : swatch.brown.light });
    c.addChild(t);
    const l = label(ch, tile * 0.62, ink);
    l.position.set(x, 1);
    c.addChild(l);
  });
  if (look.kind === 'ledge') c.addChild(flagArt(w / 2 - 18, -h / 2 - 4));
  return c;
}

/** The rest ledge's little flag. */
function flagArt(x: number, y: number) {
  const g = new Graphics();
  g.moveTo(x, y)
    .lineTo(x, y - 54)
    .stroke({ width: 5, color: BARK_LINE, cap: 'round' });
  g.poly([x, y - 54, x - 30, y - 44, x, y - 34]).fill(swatch.blue.fill);
  return g;
}

/** The planned hops: a dotted arc from each platform to the next. */
export function routeArt(points: { x: number; y: number }[]) {
  const g = new Graphics();
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const mx = (a.x + b.x) / 2,
      my = Math.min(a.y, b.y) - 50;
    for (let k = 1; k < 10; k++) {
      const t = k / 10;
      const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
      const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
      g.circle(x, y, 5).fill({ color: swatch.orange.fill, alpha: 0.85 });
    }
  }
  return g;
}

/** The round Jump button: a green disc with an arrow hopping up. */
export function jumpArt(s: number, live: boolean) {
  const g = new Graphics();
  const col = live ? swatch.green : { fill: 0xe6ddd0, line: 0xbcae9a };
  g.circle(0, 4, s / 2 - 2).fill(col.line);
  g.circle(0, 0, s / 2 - 2)
    .fill(col.fill)
    .stroke({ width: 5, color: col.line });
  g.moveTo(-30, 26).quadraticCurveTo(-18, -26, 14, -14).stroke({ width: 9, color: cream, cap: 'round' });
  g.poly([4, -30, 30, -10, 4, 2]).fill(cream);
  return g;
}

/** The back arrow: takes the last planned hop off, or hops the frog back. */
export function backArt(s: number, live: boolean) {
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

/** The island and sticker picture: three little platforms climbing, one letter changing each time. */
export function iconArt(ladder: readonly string[] = ['CAT', 'COT', 'DOT']) {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-60, -60, 120, 120, 26).fill(0xcfe6f2).stroke({ width: 4, color: LEAF_LINE }),
  );
  ladder.forEach((word, i) => {
    const prev = ladder[i - 1];
    const changed = prev ? [...word].findIndex((ch, k) => ch !== prev[k]) : -1;
    const p = platformArt(word, 86, 34, {
      kind: i === 0 ? 'start' : 'plain',
      planned: true,
      preview: false,
      changed,
    });
    p.position.set((i - 1) * -10, 34 - i * 34);
    c.addChild(p);
  });
  return c;
}
