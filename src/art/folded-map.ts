import { Container, Graphics } from 'pixi.js';
import { mapLayout } from '../content/lands';
import { RING, STOP_COLOR, type PathStop } from '../content/paths';
import { grass, swatch, toward } from './palette';
import { arrowIcon } from '../ui/icons';
import { fitArt } from '../ui/origin-art';

const PAPER = 0xf6e6c4;
const PAPER_LINE = 0xb9824f;
const line = (color: number, width: number) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

/**
 * The island map in a pocket ("Next door", 2026-11-30): a folded sheet with the island drawn small, every place a dot
 * where the island map (`MapScene`, upright) puts it, in the colour of the sign that points to it (`STOP_COLOR`), and
 * a red pin in `here`. Three panels with two creases, the middle one a shade darker, tilted a little as if just pulled
 * out. About 100 × 120 units, centred on (0, 0). It takes no touches; the button it sits on does.
 */
export function foldedMap(here: PathStop | null = null): Container {
  const node = new Container();
  const w = 100;
  const h = 120;
  const third = w / 3;
  const paper = new Graphics();
  for (let i = 0; i < 3; i++) {
    const x0 = -w / 2 + i * third;
    // The outer panels tip one way and the middle the other, so the folds show.
    const lift = i === 1 ? 0 : i === 0 ? 4 : -4;
    paper
      .poly([x0, -h / 2 + lift, x0 + third, -h / 2 - lift, x0 + third, h / 2 - lift, x0, h / 2 + lift])
      .fill(i === 1 ? toward(PAPER, PAPER_LINE, 0.2) : PAPER)
      .stroke(line(PAPER_LINE, 3));
  }
  // The island: a cream shore round a green middle, as on the big map.
  const island = new Graphics()
    .ellipse(0, 2, 42, 52)
    .fill(0xfff4e3)
    .stroke(line(PAPER_LINE, 2))
    .ellipse(0, 1, 37, 47)
    .fill(grass);
  // Where the upright map stands each place, squeezed onto the sheet.
  const spots = mapLayout({ w: 390, h: 844 }, true);
  const stops = RING.map((stop) => ({ stop, at: spots[stop] }));
  const xs = stops.map((s) => s.at.x);
  const ys = stops.map((s) => s.at.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const place = (p: { x: number; y: number }) => ({
    x: -26 + ((p.x - minX) / (maxX - minX)) * 52,
    y: -34 + ((p.y - minY) / (maxY - minY)) * 64,
  });
  const dots = new Graphics();
  for (const { stop, at } of stops) {
    const p = place(at);
    const c = swatch[STOP_COLOR[stop]];
    dots.circle(p.x, p.y, 7).fill(c.fill).stroke(line(c.line, 2.5));
  }
  node.addChild(paper, island, dots);
  if (here) {
    // A pin stuck in the place she is: a red head on a short needle.
    const p = place(spots[here]);
    const pin = new Graphics()
      .moveTo(p.x, p.y)
      .lineTo(p.x + 5, p.y - 18)
      .stroke(line(0x55556a, 3))
      .circle(p.x + 6, p.y - 23, 10)
      .fill(swatch.red.fill)
      .stroke(line(swatch.red.line, 3))
      .circle(p.x + 3, p.y - 26, 3)
      .fill(0xffffff);
    node.addChild(pin);
  }
  node.rotation = -0.08;
  node.eventMode = 'none';
  return node;
}

/**
 * A location's Back at the root, as a `radius` button's picture: a small back arrow tucked left of the folded map, the
 * map as large as the button allows so its pin reads on a phone.
 */
export function mapBackArt(here: PathStop, radius: number, color: number): Container {
  const art = new Container();
  const arrow = arrowIcon(-1, color);
  arrow.scale.set(0.6);
  arrow.position.set(-42, 0);
  const map = fitArt(foldedMap(here), 88);
  map.x += 14;
  art.addChild(arrow, map);
  art.scale.set(radius / 66);
  art.eventMode = 'none';
  return art;
}
