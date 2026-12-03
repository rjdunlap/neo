import { Container, Graphics, RenderTexture, Sprite, type Renderer } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { Coverage, isThing, type CopyModelId, type CopyPart, type Shape, type Thing } from './logic';

/**
 * Rainbow Fingers' coloring-page drawing: each picture's outline and the stems, rays and veins on top, and Copy the picture's
 * outline-only model pieces. Imported only by `game.ts`, so it stays in the game's lazy chunk (`art.ts` is the journal's, which
 * loads eagerly).
 */

/** The outline color of every picture. */
export const LINE = 0x5a4a3c;

/** A coloring-page picture: an outline that stays on top of the paint, plus its painting progress. */
export class Picture {
  readonly node = new Container();
  readonly coverage: Coverage;
  done = false;

  constructor(
    readonly thing: Shape,
    readonly x: number,
    readonly y: number,
    readonly scale: number,
    renderer: Renderer,
  ) {
    this.coverage = new Coverage(thing.circles);
    // The outline is a ring around the union of circles: draw it fat, then erase the inside.
    const pad = 12;
    const x0 = Math.min(...thing.circles.map(([cx, , r]) => cx - r)) - pad;
    const x1 = Math.max(...thing.circles.map(([cx, , r]) => cx + r)) + pad;
    const y0 = Math.min(...thing.circles.map(([, cy, r]) => cy - r)) - pad;
    const y1 = Math.max(...thing.circles.map(([, cy, r]) => cy + r)) + pad;
    const rt = RenderTexture.create({ width: Math.ceil(x1 - x0), height: Math.ceil(y1 - y0), resolution: 2 });
    const ring = new Graphics();
    for (const [cx, cy, r] of thing.circles) ring.circle(cx - x0, cy - y0, r + 3);
    ring.fill(LINE);
    const hole = new Graphics();
    for (const [cx, cy, r] of thing.circles) hole.circle(cx - x0, cy - y0, r - 3);
    hole.fill(0xffffff);
    hole.blendMode = 'erase';
    // The erase has to happen inside the same render as the ring for the blend to apply.
    const both = new Container();
    both.addChild(ring, hole);
    renderer.render({ container: both, target: rt, clear: true, clearColor: [0, 0, 0, 0] });
    both.destroy({ children: true });
    const outline = new Sprite(rt);
    outline.position.set(x0, y0);
    this.node.addChild(outline);
    if (isThing(thing)) this.node.addChild(decor(thing));
    this.node.position.set(x, y);
    this.node.scale.set(scale);
    if (thing.id === 'part') {
      // A copy page's part swells in place when it is asked for, not away from the middle of the whole picture.
      const [cx, cy] = partCentre(thing);
      this.node.pivot.set(cx, cy);
      this.node.position.set(x + cx * scale, y + cy * scale);
    }
  }

  /** Paper coordinates to picture coordinates. */
  local(px: number, py: number) {
    return { x: (px - this.x) / this.scale, y: (py - this.y) / this.scale };
  }

  contains(px: number, py: number, reach = 0): boolean {
    const p = this.local(px, py);
    return this.thing.circles.some(([cx, cy, r]) => Math.hypot(p.x - cx, p.y - cy) <= r + reach / this.scale);
  }

  /** The neat solid fill in the color she finished it with, for baking into the painting when it's done. */
  fill(color: ColorName): Graphics {
    const sw = swatch[color];
    const g = new Graphics();
    for (const [cx, cy, r] of this.thing.circles) g.circle(cx, cy, r);
    g.fill(sw.fill);
    g.position.set(this.x, this.y);
    g.scale.set(this.scale);
    return g;
  }
}

/** The middle of a copy-page part's circles, which it swells around. */
export function partCentre(part: CopyPart): [number, number] {
  const n = part.circles.length;
  return [part.circles.reduce((a, [x]) => a + x, 0) / n, part.circles.reduce((a, [, y]) => a + y, 0) / n];
}

/** The outline-only pieces of a Copy the picture model (walls, mast, waves, stem), drawn on the model and on her copy alike. */
export function modelDecor(model: CopyModelId): Graphics {
  const g = new Graphics();
  const line = { width: 8, color: LINE, cap: 'round' as const, join: 'round' as const };
  if (model === 'house') g.roundRect(-150, 25, 300, 196, 8).stroke(line);
  else if (model === 'boat') {
    g.moveTo(0, -215)
      .lineTo(0, 40)
      .stroke({ ...line, color: wood.line, width: 10 });
    g.moveTo(-210, 196);
    for (let x = -210; x < 210; x += 60)
      g.quadraticCurveTo(x + 15, 180, x + 30, 196).quadraticCurveTo(x + 45, 212, x + 60, 196);
    g.stroke({ ...line, color: swatch.blue.line, width: 6 });
  } else
    g.moveTo(0, 141)
      .quadraticCurveTo(-14, 186, 0, 228)
      .stroke({ ...line, color: swatch.green.line, width: 10 });
  return g;
}

/** Stems, rays and veins drawn on top of a picture. */
function decor(thing: Thing): Graphics {
  const g = new Graphics();
  const line = { width: 6, color: LINE, cap: 'round' as const, join: 'round' as const };
  switch (thing.id) {
    case 'sun':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.moveTo(Math.cos(a) * 100, Math.sin(a) * 100).lineTo(Math.cos(a) * 128, Math.sin(a) * 128);
      }
      g.stroke({ ...line, color: swatch.yellow.line, width: 9 });
      break;
    case 'apple':
      g.moveTo(0, -46)
        .quadraticCurveTo(4, -76, 14, -90)
        .stroke({ ...line, color: wood.line, width: 9 });
      g.moveTo(10, -74)
        .quadraticCurveTo(44, -104, 66, -78)
        .quadraticCurveTo(40, -58, 10, -74)
        .fill(swatch.green.fill)
        .stroke(line);
      break;
    case 'leaf':
      g.moveTo(-132, 66).lineTo(96, -48).stroke(line);
      for (const t of [-0.45, 0, 0.45]) {
        const [x, y] = [t * 170, -t * 85];
        g.moveTo(x, y)
          .lineTo(x + 12, y + 30)
          .moveTo(x, y)
          .lineTo(x - 16, y - 28);
      }
      g.stroke({ ...line, width: 4 });
      break;
    case 'pumpkin':
      g.moveTo(-20, -40)
        .quadraticCurveTo(-30, 10, -20, 70)
        .moveTo(20, -40)
        .quadraticCurveTo(30, 10, 20, 70)
        .stroke({ ...line, width: 4 });
      g.roundRect(-10, -88, 20, 34, 6).fill(swatch.green.fill).stroke(line);
      break;
    case 'grapes':
      g.moveTo(0, -72)
        .quadraticCurveTo(4, -96, 20, -108)
        .stroke({ ...line, color: wood.line, width: 9 });
      g.moveTo(8, -88)
        .quadraticCurveTo(-40, -120, -60, -84)
        .quadraticCurveTo(-24, -70, 8, -88)
        .fill(swatch.green.fill)
        .stroke(line);
      break;
    case 'blueberry':
      g.poly(starPoints(26, 11, 5).map((v, i) => v + (i % 2 ? -52 : 0)))
        .fill(swatch.blue.line)
        .stroke({ ...line, width: 4 });
      g.ellipse(-34, -28, 16, 10).fill({ color: 0xffffff, alpha: 0.5 });
      break;
    case 'banana':
      g.moveTo(-82, -14)
        .quadraticCurveTo(0, 50, 82, -14)
        .stroke({ ...line, width: 4 });
      g.roundRect(98, -78, 14, 30, 5)
        .fill(wood.fill)
        .stroke({ ...line, width: 4 });
      g.circle(-110, -46, 7).fill(wood.line);
      break;
    case 'chick':
      g.circle(52, -62, 7).fill(ink);
      g.poly([82, -60, 114, -48, 82, -36])
        .fill(swatch.orange.fill)
        .stroke({ ...line, width: 4 });
      g.moveTo(-44, 18)
        .quadraticCurveTo(-8, 66, 34, 22)
        .stroke({ ...line, width: 4 });
      g.moveTo(-28, 102)
        .lineTo(-28, 124)
        .moveTo(14, 102)
        .lineTo(14, 124)
        .stroke({ ...line, color: swatch.orange.line, width: 7 });
      break;
    case 'lemon':
      g.moveTo(40, -60)
        .quadraticCurveTo(70, -96, 104, -78)
        .quadraticCurveTo(76, -54, 40, -60)
        .fill(swatch.green.fill)
        .stroke(line);
      g.ellipse(-26, -28, 20, 9).fill({ color: 0xffffff, alpha: 0.5 });
      break;
    case 'strawberry':
      for (const [x, y] of [
        [-52, -12],
        [-18, -24],
        [18, -24],
        [52, -12],
        [-34, 20],
        [0, 10],
        [34, 20],
        [-16, 52],
        [16, 52],
        [0, 82],
      ])
        g.ellipse(x, y, 4, 6).fill(swatch.yellow.line);
      g.poly(starPoints(46, 18, 6).map((v, i) => v + (i % 2 ? -78 : 0)))
        .fill(swatch.green.fill)
        .stroke({ ...line, width: 4 });
      break;
    case 'ladybug':
      g.moveTo(0, -60)
        .lineTo(0, 100)
        .stroke({ ...line, color: ink, width: 5 });
      for (const [x, y] of [
        [-42, -12],
        [42, -12],
        [-52, 40],
        [52, 40],
        [-24, 74],
        [24, 74],
      ])
        g.circle(x, y, 13).fill(ink);
      g.moveTo(-12, -84)
        .lineTo(-30, -112)
        .moveTo(12, -84)
        .lineTo(30, -112)
        .stroke({ ...line, color: ink, width: 5 });
      g.circle(-30, -112, 6).fill(ink);
      g.circle(30, -112, 6).fill(ink);
      g.circle(0, -62, 30).fill(ink);
      g.circle(-11, -68, 6).fill(0xffffff);
      g.circle(11, -68, 6).fill(0xffffff);
      break;
    case 'cherries':
      g.moveTo(-50, 6)
        .quadraticCurveTo(-30, -56, 10, -98)
        .moveTo(50, 14)
        .quadraticCurveTo(40, -48, 10, -98)
        .stroke({ ...line, color: wood.line, width: 7 });
      g.moveTo(10, -98)
        .quadraticCurveTo(50, -126, 82, -100)
        .quadraticCurveTo(46, -82, 10, -98)
        .fill(swatch.green.fill)
        .stroke(line);
      g.ellipse(-66, 34, 12, 7).fill({ color: 0xffffff, alpha: 0.5 });
      g.ellipse(34, 42, 12, 7).fill({ color: 0xffffff, alpha: 0.5 });
      break;
    case 'frog':
      for (const x of [-46, 46]) {
        g.circle(x, -42, 18)
          .fill(0xffffff)
          .stroke({ ...line, width: 4 });
        g.circle(x + 3, -40, 9).fill(ink);
      }
      g.moveTo(-40, 30)
        .quadraticCurveTo(0, 62, 40, 30)
        .stroke({ ...line, width: 5 });
      g.circle(-14, 8, 4).fill(ink);
      g.circle(14, 8, 4).fill(ink);
      break;
    case 'turtle':
      g.moveTo(-80, 24)
        .lineTo(64, 24)
        .stroke({ ...line, width: 4 });
      g.poly([-8, -40, 22, -22, 22, 10, -8, 24, -38, 10, -38, -22]).stroke({ ...line, width: 4 });
      g.moveTo(-8, -40)
        .lineTo(-8, -70)
        .moveTo(22, -22)
        .lineTo(50, -40)
        .moveTo(-38, -22)
        .lineTo(-66, -40)
        .stroke({ ...line, width: 4 });
      g.circle(102, -12, 6).fill(ink);
      g.moveTo(96, 8)
        .quadraticCurveTo(106, 14, 114, 6)
        .stroke({ ...line, width: 4 });
      break;
    case 'broccoli':
      g.moveTo(-60, -44)
        .quadraticCurveTo(-48, -58, -34, -48)
        .moveTo(-12, -70)
        .quadraticCurveTo(0, -84, 14, -72)
        .moveTo(42, -46)
        .quadraticCurveTo(56, -58, 68, -42)
        .moveTo(-18, -16)
        .quadraticCurveTo(0, -30, 18, -18)
        .stroke({ ...line, width: 4 });
      g.moveTo(-10, 40)
        .lineTo(-8, 94)
        .moveTo(10, 40)
        .lineTo(8, 94)
        .stroke({ ...line, width: 4 });
      break;
    case 'whale':
      g.circle(70, 8, 8).fill(ink);
      g.moveTo(28, 46)
        .quadraticCurveTo(68, 72, 108, 44)
        .stroke({ ...line, width: 4 });
      g.moveTo(18, -54)
        .lineTo(18, -84)
        .moveTo(18, -76)
        .quadraticCurveTo(0, -100, -18, -96)
        .moveTo(18, -76)
        .quadraticCurveTo(36, -100, 54, -96)
        .stroke({ ...line, color: swatch.blue.line, width: 6 });
      g.ellipse(-32, -16, 18, 9).fill({ color: 0xffffff, alpha: 0.5 });
      // Two flukes, lightly tinted like the puddle's drops.
      for (const [tx, ty] of [
        [-136, -86],
        [-80, -100],
      ])
        g.moveTo(-108, -58)
          .quadraticCurveTo(tx - 8, ty + 26, tx, ty)
          .quadraticCurveTo(tx + 24, ty + 10, -108, -58)
          .fill(swatch.blue.light)
          .stroke({ ...line, width: 5 });
      break;
    case 'puddle':
      g.ellipse(0, 32, 44, 12).stroke({ ...line, width: 4 });
      g.ellipse(0, 32, 18, 5).stroke({ ...line, width: 4 });
      g.ellipse(-60, 22, 16, 6).fill({ color: 0xffffff, alpha: 0.5 });
      // Two drops jumping out of the splash, outward from the middle.
      for (const [x, y, lean] of [
        [-40, -24, -1],
        [44, -26, 1],
      ])
        g.moveTo(x + lean * 8, y - 18)
          .quadraticCurveTo(x + 11, y + 2, x, y + 8)
          .quadraticCurveTo(x - 11, y + 2, x + lean * 8, y - 18)
          .fill(swatch.blue.light)
          .stroke({ ...line, width: 4 });
      break;
    case 'plum':
      g.moveTo(-6, -58)
        .quadraticCurveTo(-30, 10, -4, 86)
        .stroke({ ...line, width: 4 });
      g.moveTo(0, -60)
        .quadraticCurveTo(2, -86, 14, -98)
        .stroke({ ...line, color: wood.line, width: 9 });
      g.moveTo(8, -82)
        .quadraticCurveTo(46, -110, 70, -84)
        .quadraticCurveTo(42, -66, 8, -82)
        .fill(swatch.green.fill)
        .stroke(line);
      g.ellipse(32, -16, 18, 10).fill({ color: 0xffffff, alpha: 0.5 });
      break;
    case 'eggplant':
      // A leafy cap with points hanging down over the top, and its stem.
      g.roundRect(-72, -110, 16, 34, 6)
        .fill(swatch.green.fill)
        .stroke({ ...line, width: 4 });
      g.poly([-100, -76, -24, -76, -34, -44, -50, -62, -62, -34, -74, -62, -90, -44])
        .fill(swatch.green.fill)
        .stroke({ ...line, width: 4 });
      g.ellipse(-12, 0, 10, 26).fill({ color: 0xffffff, alpha: 0.45 });
      break;
    case 'carrot':
      // Little ridges across the root, and three leafy fronds out of the top.
      for (const [y, half] of [
        [-40, 22],
        [-2, 20],
        [34, 16],
        [66, 11],
      ])
        g.moveTo(-half, y).quadraticCurveTo(0, y + 6, half, y);
      g.stroke({ ...line, width: 4 });
      for (const [tx, ty] of [
        [-44, -146],
        [0, -156],
        [44, -146],
      ])
        g.moveTo(0, -100)
          .quadraticCurveTo(tx / 2 - 20, (ty - 100) / 2, tx, ty)
          .quadraticCurveTo(tx / 2 + 20, (ty - 100) / 2, 0, -100)
          .fill(swatch.green.fill)
          .stroke({ ...line, width: 4 });
      break;
    case 'pig':
      // Two short ears flopped forward, an eye, nostrils, four stubby legs and a curly tail.
      g.moveTo(30, -48)
        .quadraticCurveTo(30, -76, 58, -62)
        .closePath()
        .moveTo(66, -54)
        .quadraticCurveTo(76, -82, 94, -54)
        .closePath()
        .fill(swatch.pink.line)
        .stroke({ ...line, width: 4 });
      g.circle(66, -18, 7).fill(ink);
      g.circle(94, 4, 5).circle(108, 4, 5).fill(swatch.pink.line);
      for (const lx of [-68, -40, 4, 28]) g.roundRect(lx - 9, 82, 18, 26, 6);
      g.fill(swatch.pink.light).stroke({ ...line, width: 4 });
      g.moveTo(-92, 10)
        .quadraticCurveTo(-118, -6, -106, -22)
        .quadraticCurveTo(-96, -32, -104, -40)
        .stroke({ ...line, width: 4 });
      break;
    case 'flamingo':
      // A dark hooked beak, an eye, a wing line and two thin legs, one bent.
      g.moveTo(10, -96)
        .lineTo(34, -86)
        .quadraticCurveTo(38, -74, 26, -70)
        .lineTo(10, -82)
        .closePath()
        .fill(ink);
      g.circle(-10, -94, 5).fill(ink);
      g.moveTo(20, 18)
        .quadraticCurveTo(50, 8, 70, 30)
        .stroke({ ...line, width: 4 });
      g.moveTo(20, 82)
        .lineTo(20, 122)
        .moveTo(40, 82)
        .lineTo(54, 102)
        .lineTo(34, 110)
        .stroke({ ...line, width: 5 });
      break;
    case 'cupcake':
      // A ridged paper wrapper under the frosting and a cherry on top.
      g.poly([-76, 30, 76, 30, 56, 104, -56, 104]).fill(wood.light).stroke(line);
      for (const t of [-0.5, -0.17, 0.17, 0.5]) g.moveTo(t * 152, 34).lineTo(t * 112, 100);
      g.stroke({ ...line, width: 3 });
      g.circle(0, -104, 14)
        .fill(swatch.red.fill)
        .stroke({ ...line, width: 4 });
      g.moveTo(0, -116)
        .quadraticCurveTo(6, -128, 16, -130)
        .stroke({ ...line, width: 3 });
      break;
    case 'tulip':
      // A green stem and one leaf below the petals, and the lines between the three front petals.
      g.moveTo(0, 42)
        .lineTo(0, 124)
        .stroke({ ...line, color: swatch.green.line, width: 9 });
      g.moveTo(0, 116)
        .quadraticCurveTo(-44, 104, -58, 66)
        .quadraticCurveTo(-18, 76, 0, 108)
        .fill(swatch.green.fill)
        .stroke({ ...line, width: 4 });
      g.moveTo(0, -40)
        .quadraticCurveTo(-8, 0, 0, 36)
        .moveTo(-24, -54)
        .quadraticCurveTo(-30, 0, -4, 36)
        .moveTo(24, -54)
        .quadraticCurveTo(30, 0, 4, 36)
        .stroke({ ...line, width: 4 });
      break;
    case 'bear':
      // Two inner ears, eyes, a light muzzle with a nose and a smile, and two round paws on the tummy.
      for (const x of [-40, 40]) g.circle(x, -86, 9).fill(swatch.brown.line);
      g.circle(-18, -56, 6).circle(18, -56, 6).fill(ink);
      g.ellipse(0, -30, 22, 16)
        .fill(swatch.brown.light)
        .stroke({ ...line, width: 4 });
      g.ellipse(0, -38, 8, 6).fill(ink);
      g.moveTo(-8, -24)
        .quadraticCurveTo(0, -18, 8, -24)
        .stroke({ ...line, width: 3 });
      for (const x of [-34, 34])
        g.circle(x, 96, 20)
          .fill(swatch.brown.light)
          .stroke({ ...line, width: 4 });
      break;
    case 'acorn':
      // A bumpy cap over the top of the nut, and a short stem.
      g.moveTo(-72, -22)
        .quadraticCurveTo(-74, -86, 0, -90)
        .quadraticCurveTo(74, -86, 72, -22)
        .closePath()
        .fill(wood.line)
        .stroke(line);
      for (const x of [-44, -16, 16, 44]) g.circle(x, -44, 7).circle(x / 2, -66, 6);
      g.fill(wood.fill);
      g.moveTo(0, -90)
        .quadraticCurveTo(4, -110, 18, -116)
        .stroke({ ...line, color: wood.line, width: 9 });
      break;
    case 'owl':
      // Two big eyes, a little beak, feather marks on the tummy and two feet.
      for (const x of [-22, 22]) {
        g.circle(x, -48, 20)
          .fill(0xffffff)
          .stroke({ ...line, width: 4 });
        g.circle(x, -46, 10).fill(ink);
      }
      g.poly([-8, -24, 8, -24, 0, -8])
        .fill(swatch.orange.fill)
        .stroke({ ...line, width: 3 });
      for (const [x, y] of [
        [-24, 30],
        [24, 30],
        [0, 52],
      ])
        g.moveTo(x - 12, y).quadraticCurveTo(x, y + 12, x + 12, y);
      g.stroke({ ...line, width: 4 });
      for (const x of [-22, 22])
        g.moveTo(x - 10, 102)
          .lineTo(x - 10, 110)
          .moveTo(x, 102)
          .lineTo(x, 112)
          .moveTo(x + 10, 102)
          .lineTo(x + 10, 110);
      g.stroke({ ...line, color: swatch.orange.line, width: 5 });
      break;
    case 'basketball':
      // The seams: one line across, one down, and two curves either side.
      g.moveTo(-84, 0)
        .lineTo(84, 0)
        .moveTo(0, -84)
        .lineTo(0, 84)
        .moveTo(-56, -62)
        .quadraticCurveTo(-24, 0, -56, 62)
        .moveTo(56, -62)
        .quadraticCurveTo(24, 0, 56, 62)
        .stroke({ ...line, width: 5 });
      g.ellipse(-36, -40, 14, 8).fill({ color: 0xffffff, alpha: 0.4 });
      break;
  }
  return g;
}
