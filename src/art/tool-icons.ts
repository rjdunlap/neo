import { Container, Graphics } from 'pixi.js';
import { label } from '../ui/text';
import { ink, swatch } from './palette';

/** The in-game helper buttons that get a cut-paper picture: Undo, Hint, Shuffle, Peek and Start over. */
export type ToolIcon = 'undo' | 'hint' | 'shuffle' | 'peek' | 'again';

const CREAM = { fill: 0xfff6e2, line: 0xb89a74 };
const outline = (color: number, width = 4) => ({
  width,
  color,
  cap: 'round' as const,
  join: 'round' as const,
});

/**
 * A cut-paper picture for a helper button, drawn about `size` units across and centred on (0, 0), on a round cream paper
 * badge so it reads on any button colour: a curled orange arrow (Undo), a yellow light bulb (Hint), two crossing arrows
 * (Shuffle), an eye (Peek) and a green arrow coming round (Start over). Pictures only; the button keeps its tap area.
 */
export function toolIcon(kind: ToolIcon, size = 56): Container {
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 28).fill(CREAM.fill).stroke(outline(CREAM.line, 3)));
  const g = new Graphics();
  if (kind === 'hint') {
    // A bulb with a grey screw base and three short rays.
    g.moveTo(-6, 10)
      .lineTo(6, 10)
      .lineTo(7, 2)
      .bezierCurveTo(17, -3, 17, -21, 0, -21)
      .bezierCurveTo(-17, -21, -17, -3, -7, 2)
      .closePath()
      .fill(swatch.yellow.fill)
      .stroke(outline(swatch.yellow.line))
      .roundRect(-7, 10, 14, 10, 3)
      .fill(0xb9b4c2)
      .stroke(outline(0x7d7889, 3))
      .moveTo(-6, 15)
      .lineTo(6, 15)
      .stroke(outline(0x7d7889, 2))
      .moveTo(-3, 2)
      .lineTo(-3, -7)
      .lineTo(3, -7)
      .lineTo(3, 2)
      .stroke(outline(swatch.orange.line, 2))
      .moveTo(-20, -18)
      .lineTo(-24, -21)
      .moveTo(20, -18)
      .lineTo(24, -21)
      .moveTo(0, -24)
      .lineTo(0, -27)
      .stroke(outline(swatch.orange.fill, 3));
  } else if (kind === 'undo' || kind === 'again') {
    const col = kind === 'undo' ? swatch.orange : swatch.green;
    if (kind === 'undo') {
      // A thick paper ribbon curling back to the left, with its arrowhead.
      g.moveTo(-6, -15)
        .bezierCurveTo(14, -15, 20, -6, 20, 3)
        .bezierCurveTo(20, 14, 10, 19, -2, 19)
        .lineTo(-8, 19)
        .lineTo(-8, 10)
        .lineTo(-2, 10)
        .bezierCurveTo(6, 10, 11, 7, 11, 2)
        .bezierCurveTo(11, -3, 6, -6, -6, -6)
        .lineTo(-6, 2)
        .lineTo(-22, -10)
        .lineTo(-6, -22)
        .closePath()
        .fill(col.fill)
        .stroke(outline(col.line));
    } else {
      // A band of paper going most of the way round, clockwise from the top, and a big head at its end pointing on.
      const r1 = 18,
        r0 = 10,
        a0 = -Math.PI / 2 + 0.25,
        a1 = -Math.PI / 2 + 2 * Math.PI - 0.95;
      const at = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const;
      g.moveTo(...at(a0, r1))
        .arc(0, 0, r1, a0, a1)
        .lineTo(...at(a1, r0))
        .arc(0, 0, r0, a1, a0, true)
        .closePath()
        .fill(col.fill)
        .stroke(outline(col.line));
      // The head: a triangle across the band at a1, its tip one step on along the circle.
      const [ox, oy] = at(a1 - 0.08, 25),
        [ix, iy] = at(a1 - 0.08, 3),
        [tx, ty] = at(a1 + 0.75, 14);
      g.poly([ox, oy, tx, ty, ix, iy]).fill(col.fill).stroke(outline(col.line));
    }
  } else if (kind === 'shuffle') {
    // Two paper arrows crossing: a blue one rising, a red one falling.
    const arrow = (dir: 1 | -1, col: { fill: number; line: number }) =>
      g
        .moveTo(-20, 10 * dir)
        .bezierCurveTo(-4, 10 * dir, 0, -10 * dir, 10, -10 * dir)
        .stroke(outline(col.line, 9))
        .moveTo(-20, 10 * dir)
        .bezierCurveTo(-4, 10 * dir, 0, -10 * dir, 10, -10 * dir)
        .stroke(outline(col.fill, 5))
        .poly([5, -21 * dir, 26, -10 * dir, 5, 1 * dir])
        .fill(col.fill)
        .stroke(outline(col.line, 3));
    arrow(-1, swatch.red);
    arrow(1, swatch.blue);
  } else {
    // An eye: a white almond, a blue iris, a dark pupil with a glint, and three lashes.
    g.moveTo(-23, 2)
      .quadraticCurveTo(0, -22, 23, 2)
      .quadraticCurveTo(0, 22, -23, 2)
      .closePath()
      .fill(0xffffff)
      .stroke(outline(0x6d6a80))
      .circle(0, 2, 10)
      .fill(swatch.blue.fill)
      .stroke(outline(swatch.blue.line, 3))
      .circle(0, 2, 4.5)
      .fill(0x2a2633)
      .circle(3, -1, 2)
      .fill(0xffffff)
      .moveTo(-12, -9)
      .lineTo(-15, -15)
      .moveTo(0, -12)
      .lineTo(0, -18)
      .moveTo(12, -9)
      .lineTo(15, -15)
      .stroke(outline(0x6d6a80, 3));
  }
  c.addChild(g);
  c.scale.set(size / 56);
  return c;
}

/**
 * The face of a `w` × `h` helper button centred on (0, 0): its `toolIcon` picture with the word under it (or beside it on
 * a wide, short button), each shrunk to fit. Replaces the old word-plus-font-glyph labels (`Hint ◇`, `Undo ↶`,
 * `Start over ↺`) so the button reads without reading. Pictures and words only; the caller keeps the tile and tap area.
 */
export function toolFace(
  kind: ToolIcon,
  word: string,
  w: number,
  h: number,
  fontSize = 22,
  color = ink,
): Container {
  const face = new Container();
  const t = label(word, fontSize, color);
  if (w >= h * 2.2) {
    const icon = toolIcon(kind, Math.min(54, h * 0.62));
    const room = w - icon.width - 30;
    if (t.width > room) t.scale.set(room / t.width);
    const span = icon.width + 10 + t.width;
    icon.x = -span / 2 + icon.width / 2;
    t.x = -span / 2 + icon.width + 10 + t.width / 2;
    face.addChild(icon, t);
  } else {
    const icon = toolIcon(kind, Math.min(50, h * 0.5));
    if (t.width > w - 16) t.scale.set((w - 16) / t.width);
    icon.y = -h * 0.15;
    t.y = h * 0.31;
    face.addChild(icon, t);
  }
  face.eventMode = 'none';
  return face;
}
