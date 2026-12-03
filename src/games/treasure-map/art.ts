import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import { flower, puffs, shapePath, starPoints } from '../../art/shapes';
import { finish } from '../../ui/buttons';
import { label } from '../../ui/text';
import {
  CELL,
  clueDirection,
  directions,
  name,
  OUTLINE,
  riverWords,
  slideWords,
  type Doodle,
  type Find,
  type Headers,
  type MapPlan,
  type Mirror,
  type Outline,
  type RowPicture,
  type Square,
} from './logic';
import { PARCHMENT, chestArt } from './common';

// The map's drawing, imported only by `game.ts` so it stays in the lazy chunk: each helper builds a node or draws
// into one it is given; the game decides what is drawn and where.

/** The three parchment tints a round's map is drawn on. */
export const TINT_COLORS = [PARCHMENT, 0xf0d6a4, 0xf6e9cc];

export function rowPicture(kind: RowPicture): Container {
  const c = new Container();
  const g = new Graphics();
  switch (kind) {
    case 'apple':
      c.addChild(prop('apple', 'red'));
      c.scale.set(0.6);
      return c;
    case 'balloon':
      c.addChild(prop('balloon', 'orange'));
      c.scale.set(0.45);
      return c;
    case 'heart':
      shapePath(g, 'heart', 22).fill(swatch.red.fill).stroke({ width: 3, color: swatch.red.line });
      break;
    case 'fish':
      g.poly([14, 0, 28, -10, 28, 10])
        .fill(swatch.blue.fill)
        .ellipse(0, 0, 20, 12)
        .fill(swatch.blue.fill)
        .circle(-8, -3, 3)
        .fill(ink);
      break;
    case 'star':
      g.poly(starPoints(22, 9)).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
      break;
    case 'flower':
      flower(g, 20, swatch.pink.fill, swatch.pink.line);
      break;
    case 'shell':
      g.moveTo(0, 18)
        .lineTo(-22, -4)
        .quadraticCurveTo(0, -30, 22, -4)
        .closePath()
        .fill(swatch.pink.light)
        .stroke({ width: 3, color: swatch.pink.line });
      break;
  }
  c.addChild(g);
  return c;
}

/** A faint drawing in the map's free top-left corner, centered on (0, 0). Decoration only. */
export function doodleArt(kind: Doodle): Graphics {
  const g = new Graphics();
  const pen = { width: 3, color: wood.line, alpha: 0.55, cap: 'round' as const };
  if (kind === 'compass') {
    g.circle(0, 0, 24)
      .stroke(pen)
      .poly([0, -30, 6, 0, 0, 30, -6, 0])
      .fill({ color: wood.line, alpha: 0.45 })
      .poly([-30, 0, 0, -6, 30, 0, 0, 6])
      .stroke(pen);
  } else if (kind === 'sun') {
    g.circle(0, 0, 13).stroke(pen);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.moveTo(Math.cos(a) * 19, Math.sin(a) * 19).lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
    }
    g.stroke(pen);
  } else {
    g.moveTo(-26, 4).lineTo(26, 4).lineTo(16, 18).lineTo(-16, 18).closePath().stroke(pen);
    g.moveTo(0, 4).lineTo(0, -26).lineTo(18, 0).lineTo(0, 0).stroke(pen);
    g.moveTo(-30, 26)
      .quadraticCurveTo(-22, 20, -14, 26)
      .quadraticCurveTo(-6, 32, 2, 26)
      .quadraticCurveTo(10, 20, 18, 26)
      .stroke(pen);
  }
  return g;
}

export function thingArt(thing: Find['thing']): Graphics {
  const g = new Graphics();
  if (thing === 'tree') {
    g.rect(-6, 0, 12, 26).fill(wood.fill);
    puffs(
      g,
      [
        [-14, -8, 16],
        [14, -8, 16],
        [0, -22, 18],
      ],
      swatch.green.fill,
      swatch.green.line,
      4,
    );
  } else if (thing === 'house') {
    g.rect(-22, -8, 44, 34)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: wood.line })
      .poly([-28, -8, 0, -32, 28, -8])
      .fill(swatch.red.fill)
      .rect(-6, 10, 12, 16)
      .fill(wood.fill);
  } else if (thing === 'boat') {
    g.poly([-30, 6, 30, 6, 20, 22, -20, 22])
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line })
      .moveTo(0, 6)
      .lineTo(0, -30)
      .stroke({ width: 3, color: wood.line })
      .poly([2, -28, 24, 2, 2, 2])
      .fill(0xffffff);
  } else {
    g.rect(-3, -30, 6, 56).fill(wood.line).poly([3, -30, 30, -20, 3, -10]).fill(swatch.red.fill);
  }
  return g;
}

/** An arrow pointing right (`dx` 1), left (-1), up (`dy` -1 in screen units) or down, centered on (0, 0). */
export function arrowArt(dx: number, dy: number): Graphics {
  const g = new Graphics();
  const a = Math.atan2(dy, dx);
  const pt = (x: number, y: number) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const shaft = [
    [-30, -8],
    [6, -8],
    [6, -22],
    [34, 0],
    [6, 22],
    [6, 8],
    [-30, 8],
  ].flatMap(([x, y]) => pt(x, y));
  return g.poly(shaft).fill(ink);
}

/** One footprint, toes towards `angle`, on the left or right foot. */
export function footprint(g: Graphics, x: number, y: number, angle: number, side: number) {
  const px = x + Math.cos(angle + Math.PI / 2) * 10 * side;
  const py = y + Math.sin(angle + Math.PI / 2) * 10 * side;
  g.ellipse(px, py, 9, 6).fill({ color: wood.line, alpha: 0.5 });
  g.circle(px + Math.cos(angle) * 11, py + Math.sin(angle) * 11, 3.5).fill({ color: wood.line, alpha: 0.5 });
}

/** An outline card on level 8 is a mini map, its squares this many units wide. */
const MINI = 24;

/** A raft square: a wooden deck the size of a map square, centered on (0, 0). */
export function plankArt(): Graphics {
  const g = new Graphics()
    .roundRect(-CELL / 2 + 6, -CELL / 2 + 6, CELL - 12, CELL - 12, 14)
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line });
  for (const y of [-16, 16])
    g.moveTo(-CELL / 2 + 14, y)
      .lineTo(CELL / 2 - 14, y)
      .stroke({ width: 3, color: wood.line, alpha: 0.5 });
  return g;
}

/** Levels 10 and 11: the river and road cross on the map's own sign as little strips. */
export function riverStrip(w: number): Graphics {
  const g = new Graphics().roundRect(-w / 2, -12, w, 24, 10).fill(swatch.blue.light);
  g.moveTo(-w / 2 + 6, 0);
  for (let x = -w / 2 + 6; x < w / 2 - 6; x += 16)
    g.quadraticCurveTo(x + 4, -6, x + 8, 0).quadraticCurveTo(x + 12, 6, x + 16, 0);
  return g.stroke({ width: 3, color: swatch.blue.line, alpha: 0.8 });
}

export function roadStrip(h: number): Graphics {
  const g = new Graphics().rect(-12, -h / 2, 24, h).fill(SAND);
  for (let y = -h / 2 + 6; y < h / 2 - 10; y += 22) g.moveTo(0, y).lineTo(0, y + 10);
  return g.stroke({ width: 3, color: wood.line, alpha: 0.5 });
}

const SAND = 0xe8c98a;

/** A small number tile as on level 6's card. */
function countTile(n: number): Container {
  const c = new Container();
  c.addChild(finish({ w: 56, h: 56, corner: 14 }, swatch.white, 0xfffaf0), label(String(n), 38, ink));
  return c;
}

/** The mirror mark: two arrows meeting at a line, across (the road) or up and down (the river). */
function mirrorMark(line: Mirror): Container {
  const c = new Container();
  const bar = new Graphics();
  if (line === 'road') bar.rect(-3, -26, 6, 52).fill(ink);
  else bar.rect(-26, -3, 52, 6).fill(ink);
  const a = arrowArt(line === 'road' ? 1 : 0, line === 'road' ? 0 : 1);
  const b = arrowArt(line === 'road' ? -1 : 0, line === 'road' ? 0 : -1);
  for (const [arrow, k] of [
    [a, -1],
    [b, 1],
  ] as const) {
    arrow.scale.set(0.42);
    arrow.position.set(line === 'road' ? k * 22 : 0, line === 'road' ? 0 : k * 22);
    c.addChild(arrow);
  }
  c.addChild(bar);
  return c;
}

/** The request in pictures and letters, so nothing depends on reading alone. */
export function drawSign(sign: Container, f: Find, mode: MapPlan['mode'], headers: Headers) {
  const bg = new Graphics()
    .roundRect(-130, -42, 260, 84, 22)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line });
  sign.addChild(bg);
  if (mode === 'river' || mode === 'mirror') return drawRiverSign(sign, f, mode, bg);
  if (mode === 'pictures') {
    const pic = rowPicture(headers.rows[f.square.row]);
    pic.x = -40;
    const color = swatch[headers.cols[f.square.col]];
    const dot = new Graphics().circle(40, 0, 24).fill(color.fill).stroke({ width: 3, color: color.line });
    sign.addChild(pic, dot);
  } else if (mode === 'line') {
    // Just the one header, with an arrow along its line: down the column, or across the row.
    const line = f.line!;
    const color = swatch[headers.cols[line.at]];
    const head =
      line.axis === 'col'
        ? new Graphics().circle(0, 0, 26).fill(color.fill).stroke({ width: 3, color: color.line })
        : rowPicture(headers.rows[line.at]);
    head.x = -40;
    const arrow = line.axis === 'col' ? arrowArt(0, 1) : arrowArt(1, 0);
    arrow.x = 45;
    sign.addChild(head, arrow);
  } else if (mode === 'far') {
    // A hidden chest and a question mark: nothing on the sign points to a square.
    const chest = chestArt();
    chest.position.set(-45, 4);
    chest.scale.set(0.9);
    sign.addChild(chest, Object.assign(label('?', 56, ink), { x: 45 }));
  } else if (mode === 'steps') {
    sign.addChild(label(directions(f).replace(', then ', '  ·  '), 28, ink));
  } else if (mode === 'slide') {
    bg.clear().roundRect(-160, -42, 320, 84, 22).fill(0xffffff).stroke({ width: 5, color: wood.line });
    const flag = thingArt('flag');
    flag.position.set(-125, 4);
    flag.scale.set(0.8);
    const words = label(slideWords(f.right!, f.up!).replace(' and ', '  ·  '), 28, ink);
    words.x = 20;
    sign.addChild(flag, words);
  } else if (mode === 'clues') {
    bg.clear().roundRect(-165, -60, 330, 120, 22).fill(0xffffff).stroke({ width: 5, color: wood.line });
    f.clues!.forEach((clue, i) => {
      const y = i === 0 ? -30 : 30;
      const art = thingArt(clue.thing);
      art.position.set(-118, y);
      art.scale.set(0.58);
      const words = label(clueDirection(clue), 30, ink);
      words.position.set(-65, y);
      sign.addChild(art, words);
    });
  } else {
    const t = label(name(f.square), 44, ink);
    if (mode === 'place') {
      t.x = 40;
      const art = thingArt(f.thing);
      art.x = -50;
      sign.addChild(art);
    }
    sign.addChild(t);
  }
}

/** Levels 10 and 11's two-row sign: road and river with a count and an arrow, or the thing above its mirror line. */
function drawRiverSign(sign: Container, f: Find, mode: MapPlan['mode'], bg: Graphics) {
  bg.clear().roundRect(-90, -110, 180, 220, 22).fill(0xffffff).stroke({ width: 5, color: wood.line });
  if (mode === 'river') {
    const w = riverWords(f.square);
    const road = roadStrip(70);
    road.position.set(-58, -52);
    const river = riverStrip(44);
    river.position.set(-58, 52);
    const n1 = countTile(w.across.n);
    n1.position.set(2, -52);
    const n2 = countTile(w.upDown.n);
    n2.position.set(2, 52);
    const a1 = arrowArt(w.across.side === 'right' ? 1 : -1, 0);
    a1.scale.set(0.6);
    a1.position.set(58, -52);
    const a2 = arrowArt(0, w.upDown.side === 'above' ? -1 : 1);
    a2.scale.set(0.6);
    a2.position.set(58, 52);
    sign.addChild(road, river, n1, n2, a1, a2);
    return;
  }
  const thing = thingArt(f.thing);
  thing.position.set(0, -50);
  thing.scale.set(0.9);
  const line = f.across === 'river' ? riverStrip(44) : roadStrip(60);
  line.position.set(-40, 55);
  const mark = mirrorMark(f.across!);
  mark.position.set(38, 55);
  sign.addChild(thing, line, mark);
}

/** A far dig's answer: `n` footprints on a square centered at `at`, with the count beside them. */
export function footStack(at: { x: number; y: number }, n: number): Container {
  const g = new Graphics().ellipse(at.x, at.y + 4, 42, 40).fill({ color: wood.fill, alpha: 0.22 });
  for (let i = 0; i < n; i++) {
    // Two columns, filled from the bottom, every print with its toes up.
    const x = at.x - 32 + (i % 2) * 20;
    const y = at.y + 30 - Math.floor(i / 2) * 25;
    g.ellipse(x, y, 6, 8)
      .fill({ color: wood.line, alpha: 0.6 })
      .circle(x, y - 12, 3.5)
      .fill({ color: wood.line, alpha: 0.6 });
  }
  const words = label(String(n), 46, ink);
  words.position.set(at.x + 22, at.y);
  const stack = new Container();
  stack.addChild(g, words);
  return stack;
}

/** Level 8's outline card: a mini map with the raft where it starts, faint, and one outline drawn solid; a tried card is crossed out. */
export function drawOutlineCard(card: Container, f: Find, o: Outline, n: number, tried: boolean) {
  const half = (n * MINI) / 2;
  const at = (s: Square) => ({
    x: -half + s.col * MINI + MINI / 2,
    y: -half + (n - 1 - s.row) * MINI + MINI / 2,
  });
  card.addChild(finish({ w: OUTLINE, h: OUTLINE, corner: 22 }, swatch.white, 0xfffaf0));
  const g = new Graphics();
  for (let k = 0; k <= n; k++)
    g.moveTo(-half + k * MINI, -half)
      .lineTo(-half + k * MINI, half)
      .moveTo(-half, -half + k * MINI)
      .lineTo(half, -half + k * MINI);
  g.stroke({ width: 2, color: wood.line, alpha: 0.35 });
  for (const sq of f.raft!) {
    const c = at(sq);
    g.rect(c.x - MINI / 2 + 2, c.y - MINI / 2 + 2, MINI - 4, MINI - 4).fill({
      color: wood.line,
      alpha: 0.18,
    });
  }
  for (const sq of o.cells) {
    const c = at(sq);
    g.roundRect(c.x - MINI / 2 + 1, c.y - MINI / 2 + 1, MINI - 2, MINI - 2, 4)
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line });
  }
  // Where she put the flag, so every card is read from the same square.
  const flag = at(f.square);
  g.circle(flag.x, flag.y, 5).fill(swatch.red.fill);
  card.addChild(g);
  if (tried) {
    card.alpha = 0.5;
    card.addChild(
      new Graphics()
        .moveTo(-40, -40)
        .lineTo(40, 40)
        .moveTo(40, -40)
        .lineTo(-40, 40)
        .stroke({ width: 8, color: wood.line, alpha: 0.7, cap: 'round' }),
    );
  } else card.alpha = 1;
}
