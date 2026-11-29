import { Graphics } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../art/palette';
import { shapePath, starPoints } from '../art/shapes';
import { keepFlat } from '../art/paperize';

export function islandIcon(): Graphics {
  return new Graphics()
    .ellipse(0, 18, 30, 12)
    .fill(swatch.blue.fill)
    .ellipse(0, 12, 24, 10)
    .fill(swatch.yellow.light)
    .moveTo(0, 10)
    .quadraticCurveTo(9, -8, 0, -22)
    .stroke({ width: 6, color: wood.line })
    .poly([0, -22, -28, -12, -14, -30, 0, -22, 27, -18, 12, -34])
    .fill(swatch.green.fill);
}

/** Simple pictograms for pre-readers, drawn about 60 units across, centered on (0, 0). */
const line = (width = 7, color = ink) => ({ width, color, join: 'round' as const, cap: 'round' as const });

export function houseIcon(color = ink): Graphics {
  return new Graphics()
    .poly([-28, -2, 0, -26, 28, -2])
    .stroke(line(7, color))
    .roundRect(-19, -6, 38, 32, 4)
    .stroke(line(7, color))
    .roundRect(-6, 8, 12, 18, 3)
    .fill(color);
}

export function againIcon(color = ink): Graphics {
  const r = 21;
  const [a0, a1] = [-Math.PI / 2 + 0.55, Math.PI * 1.5 - 0.35];
  const g = new Graphics()
    .moveTo(Math.cos(a0) * r, Math.sin(a0) * r)
    .arc(0, 0, r, a0, a1)
    .stroke(line(8, color));
  // Arrowhead at the end of the arc, pointing along it.
  const [px, py] = [Math.cos(a1) * r, Math.sin(a1) * r];
  const [tx, ty] = [-Math.sin(a1), Math.cos(a1)];
  const [nx, ny] = [Math.cos(a1), Math.sin(a1)];
  return g
    .poly([px + tx * 14, py + ty * 14, px + nx * 12, py + ny * 12, px - nx * 12, py - ny * 12])
    .fill(color)
    .stroke(line(3, color));
}

/** Undo: a hooked arrow coming back on itself. Not the Back arrow, which leaves the screen (U2). */
export function undoIcon(color = ink): Graphics {
  return new Graphics()
    .moveTo(20, 20)
    .lineTo(20, -2)
    .arc(0, -2, 20, 0, Math.PI, true)
    .lineTo(-20, 6)
    .stroke({ width: 8, color, cap: 'round', join: 'round' })
    .poly([-33, 2, -20, 20, -7, 2])
    .fill(color);
}

/** Turn a thing a quarter round: a tilted square under a short curved arrow. Not the Again circle (U2). */
export function turnIcon(color = ink): Graphics {
  const r = 28;
  const [a0, a1] = [Math.PI * 1.05, Math.PI * 1.75];
  const g = new Graphics()
    .poly([0, -2, 16, 10, 4, 26, -12, 14])
    .fill(swatch.purple.fill)
    .stroke(line(4, swatch.purple.line))
    .moveTo(Math.cos(a0) * r, 6 + Math.sin(a0) * r)
    .arc(0, 6, r, a0, a1)
    .stroke(line(7, color));
  const [px, py] = [Math.cos(a1) * r, 6 + Math.sin(a1) * r];
  const [tx, ty] = [-Math.sin(a1), Math.cos(a1)];
  const [nx, ny] = [Math.cos(a1), Math.sin(a1)];
  return g
    .poly([px + tx * 14, py + ty * 14, px + nx * 11, py + ny * 11, px - nx * 11, py - ny * 11])
    .fill(color)
    .stroke(line(3, color));
}

/** "Next": a triangle running into a bar, the skip-forward mark (the again arrow is a circle, so the two are not alike). */
export function nextIcon(color = ink): Graphics {
  return new Graphics()
    .poly([-18, -22, 12, 0, -18, 22])
    .fill(color)
    .stroke(line(5, color))
    .roundRect(15, -22, 8, 44, 3)
    .fill(color);
}

export function frameIcon(): Graphics {
  return new Graphics()
    .roundRect(-28, -24, 56, 48, 6)
    .fill(0xffffff)
    .stroke(line(7, 0x9c6b3c))
    .poly([-20, 16, -6, -2, 4, 8, 12, 0, 20, 16])
    .fill(0x8bd86a)
    .circle(10, -10, 6)
    .fill(0xffd54a);
}

/** A sheet with its right half folding over to the left along a dashed crease: Rainbow Fingers' fold button. */
export function foldIcon(): Graphics {
  return new Graphics()
    .roundRect(-28, -24, 28, 48, 5)
    .fill(0xffffff)
    .stroke(line(5, 0x9c6b3c))
    .poly([0, -24, 16, -18, 16, 30, 0, 24])
    .fill(0xf3e6d0)
    .stroke(line(5, 0x9c6b3c))
    .circle(-14, -6, 6)
    .fill(0xff7aa8)
    .circle(-12, 10, 5)
    .fill(0x6ab0ff)
    .moveTo(22, -14)
    .quadraticCurveTo(34, -32, 6, -34)
    .stroke(line(5, ink))
    .poly([10, -42, -2, -34, 10, -26])
    .fill(ink);
}

export function bookIcon(): Graphics {
  return new Graphics()
    .roundRect(-26, -30, 52, 60, 6)
    .fill(0xff9ac1)
    .stroke(line(5, 0xd96a96))
    .rect(-26, -30, 10, 60)
    .fill(0xd96a96)
    .poly([4, -14, 8, -4, 18, -3, 10, 4, 13, 14, 4, 8, -5, 14, -2, 4, -10, -3, 0, -4])
    .fill(0xffd54a)
    .stroke(line(3, 0xd9a520));
}

/** The collection book's paw-print cover, distinct from the sticker book and journal. */
export function collectionBookIcon(): Graphics {
  return new Graphics()
    .roundRect(-30, -34, 60, 68, 7)
    .fill(swatch.teal.fill)
    .stroke(line(5, swatch.teal.line))
    .rect(-28, -32, 9, 64)
    .fill(swatch.teal.line)
    .ellipse(5, 9, 12, 10)
    .circle(-9, -5, 5)
    .circle(0, -12, 5)
    .circle(11, -12, 5)
    .circle(20, -5, 5)
    .fill(swatch.white.fill);
}

/**
 * A solid arrowhead (Back, page turns, Robot Path's directions). Kept flat: the paper pass rounds a small three-point shape
 * into a dot and drops its thick outline, so on a phone the arrows no longer showed which way they point.
 */
export function arrowIcon(dir: 1 | -1, color = ink): Graphics {
  return keepFlat(
    new Graphics()
      .poly([-12 * dir, -22, 16 * dir, 0, -12 * dir, 22])
      .fill(color)
      .stroke(line(6, color)),
  );
}

export function playIcon(color = 0xffffff): Graphics {
  return new Graphics().poly([-16, -26, 28, 0, -16, 26]).fill(color).stroke(line(8, color));
}

/** A picnic basket: the way back to the Windy Picnic. */
export function basketIcon(): Graphics {
  return new Graphics()
    .moveTo(-20, -4)
    .bezierCurveTo(-20, -34, 20, -34, 20, -4)
    .stroke(line(6, wood.line))
    .poly([-30, -6, 30, -6, 23, 26, -23, 26])
    .fill(wood.fill)
    .stroke(line(5, wood.line))
    .moveTo(-27, 8)
    .lineTo(27, 8)
    .stroke(line(4, wood.line))
    .rect(-31, -10, 62, 9)
    .fill(swatch.red.fill)
    .rect(-19, -10, 9, 9)
    .rect(1, -10, 9, 9)
    .fill(0xffffff)
    .rect(-31, -10, 62, 9)
    .stroke(line(3, swatch.red.line));
}

/** Three books standing on a little shelf, one leaning: the library at the root (RW08 slice 2). */
export function libraryIcon(): Graphics {
  return new Graphics()
    .roundRect(-30, -28, 16, 52, 3)
    .fill(swatch.blue.fill)
    .stroke(line(4, swatch.blue.line))
    .roundRect(-12, -34, 18, 58, 3)
    .fill(swatch.orange.fill)
    .stroke(line(4, swatch.orange.line))
    .rect(-12, -22, 18, 6)
    .fill(swatch.orange.line)
    .moveTo(10, 24)
    .lineTo(22, -26)
    .lineTo(36, -22)
    .lineTo(25, 26)
    .closePath()
    .fill(swatch.green.fill)
    .stroke(line(4, swatch.green.line))
    .roundRect(-38, 24, 78, 10, 4)
    .fill(0xc9925a)
    .stroke(line(4, 0x8f5f32));
}

/** A little notebook with a leaf: the picnic journal. */
export function journalIcon(): Graphics {
  return new Graphics()
    .roundRect(-26, -30, 52, 60, 6)
    .fill(swatch.green.light)
    .stroke(line(5, swatch.green.line))
    .rect(-26, -30, 10, 60)
    .fill(swatch.green.line)
    .ellipse(6, 0, 13, 7)
    .fill(swatch.green.fill)
    .stroke(line(3, swatch.green.line))
    .moveTo(-6, 6)
    .lineTo(18, -6)
    .stroke(line(3, swatch.green.line));
}

/** A tree with a little cabin in its branches: the way to the pet's treehouse. */
export function treehouseIcon(): Graphics {
  return new Graphics()
    .rect(-6, 4, 12, 26)
    .fill(wood.line)
    .circle(0, -8, 26)
    .fill(swatch.green.fill)
    .stroke(line(4, swatch.green.line))
    .roundRect(-15, -10, 30, 22, 3)
    .fill(wood.fill)
    .stroke(line(3, wood.line))
    .poly([-19, -10, 0, -26, 19, -10])
    .fill(swatch.red.fill)
    .stroke(line(3, swatch.red.line))
    .roundRect(-4, -2, 8, 14, 2)
    .fill(wood.line);
}

/** A clothes hanger: dress a friend (RW06). */
export function hangerIcon(color = ink): Graphics {
  return new Graphics()
    .moveTo(-6, -22)
    .bezierCurveTo(-6, -34, 10, -34, 10, -24)
    .bezierCurveTo(10, -16, 0, -16, 0, -8)
    .stroke(line(6, color))
    .poly([0, -8, 30, 16, -30, 16])
    .stroke(line(7, color));
}

/** Two arrows facing each other: turn a thing round. */
export function flipIcon(color = ink): Graphics {
  return new Graphics()
    .moveTo(-6, 0)
    .lineTo(-26, 0)
    .moveTo(-14, -12)
    .lineTo(-26, 0)
    .lineTo(-14, 12)
    .moveTo(6, 0)
    .lineTo(26, 0)
    .moveTo(14, -12)
    .lineTo(26, 0)
    .lineTo(14, 12)
    .stroke(line(6, color))
    .moveTo(0, -24)
    .lineTo(0, 24)
    .stroke({ width: 4, color, cap: 'round' });
}

/** Two crossing arrows: shuffle (a mix of games in a new order). */
export function shuffleIcon(color = 0xffffff): Graphics {
  return new Graphics()
    .moveTo(-26, -14)
    .lineTo(-8, -14)
    .lineTo(8, 14)
    .lineTo(26, 14)
    .moveTo(-26, 14)
    .lineTo(-8, 14)
    .lineTo(8, -14)
    .lineTo(26, -14)
    .stroke(line(6, color))
    .poly([26, -24, 38, -14, 26, -4])
    .poly([26, 4, 38, 14, 26, 24])
    .fill(color);
}

/** A tick for "done" and "yes". */
export function checkIcon(color = 0xffffff): Graphics {
  return new Graphics()
    .moveTo(-20, 2)
    .lineTo(-6, 16)
    .lineTo(22, -16)
    .stroke({ width: 10, color, cap: 'round', join: 'round' });
}

/** A cross for "none" and "take away". */
export function crossIcon(color = ink): Graphics {
  return new Graphics()
    .moveTo(-16, -16)
    .lineTo(16, 16)
    .moveTo(16, -16)
    .lineTo(-16, 16)
    .stroke({ width: 9, color, cap: 'round' });
}

/** A plus about 40 across: Add me on a guest's result (play-first slice 2). */
export function plusIcon(color = ink): Graphics {
  return new Graphics()
    .moveTo(0, -20)
    .lineTo(0, 20)
    .moveTo(-20, 0)
    .lineTo(20, 0)
    .stroke({ width: 10, color, cap: 'round' });
}

/** A heart about 56 across: solid when it is kept, just an outline when it is not. */
export function heartIcon(color = 0xffffff, filled = true): Graphics {
  const g = shapePath(new Graphics(), 'heart', 26);
  return filled ? g.fill(color).stroke(line(4, color)) : g.stroke(line(6, color));
}

/** A magnifying glass with a star in its lens: the discovery journal. */
export function magnifierIcon(color = ink): Graphics {
  const g = new Graphics()
    .moveTo(10, 10)
    .lineTo(26, 26)
    .stroke(line(10, wood.line))
    .circle(-6, -6, 22)
    .fill(swatch.blue.light)
    .stroke(line(7, color))
    .poly(starPoints(10, 4.4, 5).map((v, i) => (i % 2 === 0 ? v - 6 : v - 5)))
    .fill(swatch.yellow.fill);
  return g;
}

/**
 * A name card with a magnifying glass over its writing: Find, the Arcade's name search (D9b). Unlike the journal's
 * magnifier it has no star and looks at lines of writing, the thing being searched.
 */
export function findIcon(): Graphics {
  return new Graphics()
    .roundRect(-30, -26, 46, 40, 8)
    .fill(0xffffff)
    .stroke(line(4, swatch.purple.line))
    .moveTo(-22, -14)
    .lineTo(8, -14)
    .moveTo(-22, -3)
    .lineTo(2, -3)
    .moveTo(-22, 8)
    .lineTo(-4, 8)
    .stroke(line(4, ink))
    .moveTo(16, 16)
    .lineTo(30, 30)
    .stroke(line(10, swatch.red.line))
    .circle(6, 6, 16)
    .fill({ color: swatch.blue.light, alpha: 0.75 })
    .stroke(line(6, ink));
}

/** Two friends side by side: "who's playing?". */
export function peopleIcon(): Graphics {
  return new Graphics()
    .circle(-13, -12, 11)
    .fill(swatch.teal.fill)
    .stroke(line(4, swatch.teal.line))
    .roundRect(-27, 2, 28, 24, 12)
    .fill(swatch.teal.fill)
    .stroke(line(4, swatch.teal.line))
    .circle(14, -8, 12)
    .fill(swatch.yellow.fill)
    .stroke(line(4, swatch.yellow.line))
    .roundRect(-1, 8, 30, 22, 12)
    .fill(swatch.yellow.fill)
    .stroke(line(4, swatch.yellow.line));
}

/** Three meadow flowers: Explore, and the preview's way to Rainbow Meadow. */
export function meadowIcon(): Graphics {
  const g = new Graphics();
  for (const [x, color] of [
    [-20, swatch.red],
    [0, swatch.yellow],
    [20, swatch.pink],
  ] as const) {
    g.moveTo(x, 26).lineTo(x, -2).stroke({ color: swatch.green.line, width: 4, cap: 'round' });
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      g.circle(x + Math.cos(a) * 8, -10 + Math.sin(a) * 8, 6.5).fill(color.fill);
    }
    g.circle(x, -10, 5).fill(swatch.yellow.light).stroke({ color: color.line, width: 2 });
  }
  return g;
}

/** Her friend's ball, `r` units in radius: a red and yellow beach ball. */
export function ballIcon(r = 24): Graphics {
  return new Graphics()
    .circle(0, 0, r)
    .fill(swatch.red.fill)
    .moveTo(-r, 0)
    .arc(0, 0, r, Math.PI, 0)
    .lineTo(0, 0)
    .closePath()
    .fill(swatch.yellow.fill)
    .moveTo(-r * 0.35, -r * 0.94)
    .quadraticCurveTo(r * 0.15, 0, -r * 0.35, r * 0.94)
    .stroke({ width: Math.max(3, r * 0.1), color: 0xffffff })
    .circle(0, 0, r)
    .stroke({ width: Math.max(4, r * 0.12), color: swatch.red.line })
    .circle(-r * 0.4, -r * 0.45, r * 0.16)
    .fill({ color: 0xffffff, alpha: 0.7 });
}

/** The ball beside the basket: "play with your friend". */
export function playWithIcon(): Graphics {
  const g = ballIcon(17);
  g.position.set(-14, 8);
  const all = new Graphics();
  all
    .roundRect(4, -2, 34, 26, 6)
    .fill(wood.light)
    .stroke(line(4, wood.line))
    .moveTo(8, -2)
    .quadraticCurveTo(21, -26, 34, -2)
    .stroke(line(4, wood.line));
  all.addChild(g);
  all.x = -8;
  return all;
}

/** Four bright tiles: Explore's All games (RW08). */
export function tilesIcon(): Graphics {
  const g = new Graphics();
  for (const [x, y, c] of [
    [-15, -15, swatch.red],
    [15, -15, swatch.yellow],
    [-15, 15, swatch.teal],
    [15, 15, swatch.pink],
  ] as const) {
    g.roundRect(x - 12, y - 12, 24, 24, 7)
      .fill(c.fill)
      .stroke(line(3, c.line));
  }
  return g;
}

/**
 * A day's page with the sun on it: Home's Today's six (D10), a ready-made set for the day. No tiles, so it is not
 * mistaken for All games' four squares (U2, docs/reviews/UX-REVIEW-2026-11-09.md finding 2).
 */
export function sixIcon(): Graphics {
  const g = new Graphics()
    .roundRect(-28, -24, 56, 54, 8)
    .fill(0xffffff)
    .stroke(line(4, swatch.white.line))
    .roundRect(-28, -24, 56, 14, 6)
    .fill(swatch.red.fill)
    .stroke(line(4, swatch.red.line));
  for (const x of [-14, 14]) g.roundRect(x - 3, -32, 6, 14, 3).fill(ink);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.moveTo(Math.cos(a) * 13, 10 + Math.sin(a) * 13).lineTo(Math.cos(a) * 18, 10 + Math.sin(a) * 18);
  }
  return g
    .stroke(line(4, swatch.yellow.line))
    .circle(0, 10, 9)
    .fill(swatch.yellow.fill)
    .stroke(line(3, swatch.yellow.line));
}

/**
 * A round nest with three little friends peeking over its rim: where her friends live in the room (RW06). Not the
 * basket, which means the project (U2).
 */
export function nestIcon(): Graphics {
  const g = new Graphics();
  for (const [x, y, c] of [
    [-17, -10, swatch.teal],
    [17, -10, swatch.pink],
    [0, -18, swatch.yellow],
  ] as const) {
    g.poly([x - 11, y - 4, x - 9, y - 17, x - 2, y - 9])
      .poly([x + 11, y - 4, x + 9, y - 17, x + 2, y - 9])
      .fill(c.fill)
      .stroke(line(3, c.line))
      .circle(x, y, 11)
      .fill(c.fill)
      .stroke(line(3, c.line))
      .circle(x - 4, y - 1, 2.2)
      .circle(x + 4, y - 1, 2.2)
      .fill(ink);
  }
  g.moveTo(-32, -2)
    .bezierCurveTo(-30, 30, 30, 30, 32, -2)
    .closePath()
    .fill(wood.fill)
    .stroke(line(5, wood.line));
  for (const y of [6, 15]) {
    const half = y === 6 ? 28 : 22;
    g.moveTo(-half, y).quadraticCurveTo(0, y + 6, half, y);
  }
  return g.stroke(line(3, wood.line)).ellipse(0, -2, 32, 5).fill(wood.line);
}

/** A game controller: Explore's Family play, which needs one (or a keyboard). */
export function padIcon(): Graphics {
  return new Graphics()
    .roundRect(-30, -16, 60, 32, 16)
    .fill(swatch.blue.fill)
    .stroke(line(4, swatch.blue.line))
    .rect(-21, -3, 14, 6)
    .fill(0xffffff)
    .rect(-17, -7, 6, 14)
    .fill(0xffffff)
    .circle(13, -4, 4)
    .fill(swatch.yellow.fill)
    .circle(21, 4, 4)
    .fill(swatch.red.fill);
}

/** A little arcade cabinet with a star on its screen: Explore's Arcade (docs/rework/ARCADE.md). */
export function arcadeIcon(): Graphics {
  return new Graphics()
    .roundRect(-24, -34, 48, 68, 10)
    .fill(swatch.purple.fill)
    .stroke(line(4, swatch.purple.line))
    .roundRect(-16, -26, 32, 24, 5)
    .fill(swatch.teal.light)
    .stroke(line(3, swatch.purple.line))
    .star(0, -14, 5, 8, 3.5)
    .fill(swatch.yellow.fill)
    .roundRect(-18, 6, 36, 10, 4)
    .fill(swatch.purple.light)
    .moveTo(-8, 11)
    .lineTo(-8, 2)
    .stroke(line(3, ink))
    .circle(-8, 1, 4)
    .fill(swatch.red.fill)
    .circle(6, 11, 3.5)
    .fill(swatch.yellow.fill)
    .circle(14, 11, 3.5)
    .fill(swatch.teal.fill);
}

/** A round colour swatch, a 100-unit target with a highlight: the hatch's colour step and Dress's colour row. */
export function colourSwatch(color: ColorName): Graphics {
  return new Graphics()
    .circle(0, 0, 49)
    .fill(swatch[color].fill)
    .stroke({ width: 5, color: swatch[color].line })
    .circle(-15, -15, 10)
    .fill(swatch[color].light);
}
