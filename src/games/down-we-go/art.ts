import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { COLOURS, shows, type Colour } from './colour';
import type { Kind } from './glow';
import { PETALS } from './logic';

const BUNCH_STEP = (16 * Math.PI) / 180;

/** Logical width of one sun-dial petal at radius `r`. Sixteen-petal dials use narrower petals (at least 7 units at level 6). */
export const dialPetalWidth = (r: number, petals = PETALS): number => (petals === 16 ? r * 0.15 : r * 0.4);

function petalAngle(i: number, petals: number): number {
  if (petals === 16) {
    const q = Math.floor(i / 4);
    const j = i % 4;
    return q * (Math.PI / 2) - Math.PI / 2 + (j - 1.5) * BUNCH_STEP;
  }
  return (i / petals) * Math.PI * 2 - Math.PI / 2;
}

/**
 * A sun dial: eight petals round a centre, or sixteen in four bunches of four (`petals = 16`).
 * Open petals are raised and filled, shut ones flat outlines, so the count reads by shape.
 */
export function dialArt(
  open: number,
  r: number,
  faded = false,
  petals = PETALS,
  brightCount?: number,
): Graphics {
  const g = new Graphics();
  g.circle(0, 0, r).fill({ color: 0xffffff, alpha: faded ? 0.15 : 0.35 });
  const sixteen = petals === 16;
  const w = dialPetalWidth(r, petals) / 2;
  for (let i = 0; i < petals; i++) {
    const a = petalAngle(i, petals);
    const raised = i < open;
    const len = sixteen ? (raised ? r * 0.68 : r * 0.44) : raised ? r * 0.78 : r * 0.5;
    const dist = r * (sixteen ? 0.58 : 0.5) * (raised ? (sixteen ? 1.06 : 1.1) : 1);
    const p = new Graphics().ellipse(0, 0, w, len / 2);
    if (raised) {
      const dim = brightCount !== undefined && i >= brightCount;
      p.fill({
        color: brightCount !== undefined && !dim ? 0xffe966 : swatch.yellow.fill,
        alpha: dim ? 0.25 : 1,
      }).stroke({
        width: sixteen ? 2 : 3,
        color: brightCount !== undefined && !dim ? swatch.orange.line : swatch.yellow.line,
        alpha: dim ? 0.3 : 1,
      });
    } else {
      p.stroke({ width: sixteen ? 2 : 3, color: 0xffffff, alpha: brightCount !== undefined ? 0.4 : 0.7 });
    }
    p.rotation = a + Math.PI / 2;
    p.position.set(Math.cos(a) * dist, Math.sin(a) * dist);
    g.addChild(p);
  }
  g.circle(0, 0, r * 0.16).fill(open > 0 ? swatch.orange.fill : 0xffffff);
  return g;
}

/** Hint split picture for level 6: brightens the staying share (`open / parts`) and splits the dial into halves or quarters. */
export function dialHintArt(open: number, r: number, parts: 2 | 4): Graphics {
  const g = dialArt(open, r, false, 16, Math.floor(open / parts));
  const lines = new Graphics();
  const d = r * 0.72;
  if (parts === 2) {
    if (open === 16) lines.moveTo(-d, -d).lineTo(d, d);
    else if (open === 8) lines.moveTo(d, -d).lineTo(-d, d);
    else lines.moveTo(0, -r).lineTo(0, r);
  } else if (open >= 16) {
    lines.moveTo(-d, -d).lineTo(d, d).moveTo(d, -d).lineTo(-d, d);
  } else {
    for (let k = 0; k <= 4; k++) {
      const a = -Math.PI / 2 + (k - 2) * BUNCH_STEP;
      lines.moveTo(0, 0).lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
    }
  }
  lines.stroke({ width: 4, color: swatch.blue.line, cap: 'round' });
  g.addChild(lines);
  return g;
}

/** The lantern with its warm circle of light (a 110-unit piece). */
export function lanternArt(): Container {
  const c = new Container();
  const glow = new Graphics()
    .circle(0, 0, 70)
    .fill({ color: 0xffe28a, alpha: 0.28 })
    .circle(0, 0, 48)
    .fill({ color: 0xffe28a, alpha: 0.35 });
  const body = new Graphics()
    .roundRect(-20, -26, 40, 52, 10)
    .fill(swatch.yellow.fill)
    .stroke({ width: 5, color: swatch.orange.line })
    .roundRect(-12, -14, 24, 28, 8)
    .fill(0xfff6c8)
    .moveTo(-10, -26)
    .lineTo(0, -40)
    .lineTo(10, -26)
    .stroke({ width: 5, color: swatch.orange.line, cap: 'round', join: 'round' });
  c.addChild(glow, body);
  return c;
}

/** A seaweed sprout: three swaying strands, rooted at (0, 0) growing up. `droop` lays them over. */
export function sproutArt(droop = false): Graphics {
  const g = new Graphics();
  [-14, 0, 14].forEach((x, i) => {
    const h = 54 + i * (i === 1 ? 14 : -4);
    const bend = droop ? 40 : x * 0.5;
    const top = droop ? -h * 0.45 : -h;
    g.moveTo(x, 0)
      .quadraticCurveTo(x + bend, top * 0.5, x + (droop ? bend * 1.6 : -bend), top)
      .stroke({ width: 9, color: swatch.green.line, cap: 'round' });
    g.moveTo(x, 0)
      .quadraticCurveTo(x + bend, top * 0.5, x + (droop ? bend * 1.6 : -bend), top)
      .stroke({ width: 5, color: swatch.green.fill, cap: 'round' });
  });
  return g;
}

/** A small fish that glows by itself. */
export function glowFishArt(): Container {
  const c = new Container();
  const g = new Graphics()
    .circle(0, 0, 42)
    .fill({ color: 0xbff0ec, alpha: 0.3 })
    .poly([-16, 0, -34, -12, -34, 12])
    .fill(swatch.teal.line)
    .ellipse(0, 0, 22, 14)
    .fill(swatch.teal.light)
    .stroke({ width: 3, color: swatch.teal.line })
    .circle(9, -3, 3.5)
    .fill(ink)
    .circle(-2, -16, 4)
    .fill(0xfffbd0);
  c.addChild(g);
  return c;
}

/** A rock ledge, `w` × `h`, centered on (0, 0); a wall of rock behind it reaches to the right edge. */
export function ledgeArt(w: number, h: number, lit: boolean): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2 + 18, w, h - 36, 18)
    .fill(lit ? swatch.brown.light : 0x9a8a9e)
    .stroke({ width: 5, color: lit ? swatch.brown.line : 0x6d5f78 });
}

/** The hub icon and sticker: a lantern on a knotted rope against deepening blue, with a seaweed sprout on a ledge. */
export function iconArt(): Container {
  const c = new Container();
  const bg = new Graphics();
  bg.roundRect(-56, -56, 112, 112, 22).fill(0x6cc4ee);
  bg.roundRect(-56, -8, 112, 64, 22).fill(0x3f6fc2);
  bg.roundRect(-56, 22, 112, 34, 22).fill(0x2e3f8f);
  bg.moveTo(-14, -56).lineTo(-14, 6).stroke({ width: 4, color: 0xffffff });
  [-30, -8].forEach((y) => bg.circle(-14, y, 5).fill(0xffffff));
  c.addChild(bg);
  const lantern = lanternArt();
  lantern.scale.set(0.5);
  lantern.position.set(-14, 14);
  const ledge = new Graphics()
    .roundRect(14, 24, 36, 12, 5)
    .fill(swatch.brown.light)
    .stroke({ width: 2, color: swatch.brown.line });
  const sprout = sproutArt();
  sprout.scale.set(0.36);
  sprout.position.set(32, 25);
  c.addChild(ledge, sprout, lantern);
  return c;
}

/** A shell cover for a covered knot's dial (level 4), `r` across. */
export function shellArt(r: number): Graphics {
  const g = new Graphics()
    .circle(0, 0, r)
    .fill(swatch.pink.fill)
    .stroke({ width: 5, color: swatch.pink.line });
  for (let i = -2; i <= 2; i++)
    g.moveTo(0, r * 0.8)
      .lineTo(i * r * 0.36, -r * 0.7)
      .stroke({ width: 3, color: swatch.pink.line });
  return g;
}

/** Level 3's answer plate: the sprout on a lower ("deeper") or higher ("not as deep") ledge, with an arrow, `w` × `h`.
 * Level 7 passes `fish`: the red fish on one ledge and the blue fish lower (deeper) or higher (not as deep). */
export function plateArt(deeper: boolean, w: number, h: number, fish = false): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 22)
      .fill(0xffffff)
      .stroke({ width: 4, color: swatch.teal.line }),
  );
  const ys = [-h * 0.28, h * 0.28];
  for (const y of ys)
    c.addChild(
      new Graphics()
        .roundRect(-w * 0.42, y + 12, w * 0.5, 12, 5)
        .fill(swatch.brown.light)
        .stroke({ width: 2, color: swatch.brown.line }),
    );
  if (fish) {
    const [red, blue] = [paperFishArt('red'), paperFishArt('blue')];
    for (const f of [red, blue]) f.scale.set(0.55);
    red.position.set(-w * 0.17, ys[deeper ? 0 : 1] - 4);
    blue.position.set(-w * 0.17, ys[deeper ? 1 : 0] - 4);
    c.addChild(red, blue);
  } else {
    const sp = sproutArt();
    sp.scale.set(0.42);
    sp.position.set(-w * 0.17, ys[deeper ? 1 : 0] + 12);
    c.addChild(sp);
  }
  const dir = deeper ? 1 : -1;
  const arrow = new Graphics()
    .moveTo(w * 0.3, -dir * h * 0.25)
    .lineTo(w * 0.3, dir * h * 0.25)
    .stroke({ width: 8, color: swatch.blue.line, cap: 'round' })
    .moveTo(w * 0.3 - 16, dir * h * 0.25 - dir * 16)
    .lineTo(w * 0.3, dir * h * 0.25)
    .lineTo(w * 0.3 + 16, dir * h * 0.25 - dir * 16)
    .stroke({ width: 8, color: swatch.blue.line, cap: 'round', join: 'round' });
  c.addChild(arrow);
  return c;
}

/** Level 7's colour dial petal width at radius `r`: five wide petals, at least 12 units at the dial's radius. */
export const colourPetalWidth = (r: number): number => r * 0.5;

/**
 * Level 7's colour dial: five petals, red at the top and then clockwise orange, yellow, green and blue, always in those places.
 * A colour that still reaches (`left` colours counted from the blue end) is a raised petal in its colour; a colour that is gone
 * is a flat grey outline. `ring` circles one colour's petal (the fish card); `faded` draws an unmeasured dial.
 */
export function colourDialArt(left: number, r: number, ring?: Colour, faded = false): Graphics {
  const g = new Graphics();
  g.circle(0, 0, r).fill({ color: 0xffffff, alpha: faded ? 0.15 : 0.35 });
  const w = colourPetalWidth(r) / 2;
  COLOURS.forEach((c, i) => {
    const a = (i / COLOURS.length) * Math.PI * 2 - Math.PI / 2;
    const raised = !faded && shows(left, c);
    const len = raised ? r * 0.8 : r * 0.56;
    const dist = r * 0.52 * (raised ? 1.08 : 1);
    const p = new Graphics().ellipse(0, 0, w, len / 2);
    if (raised) p.fill(swatch[c].fill).stroke({ width: 3, color: swatch[c].line });
    else p.fill({ color: 0x9a9aa8, alpha: 0.35 }).stroke({ width: 3, color: 0xd4d4dc, alpha: 0.9 });
    p.rotation = a + Math.PI / 2;
    p.position.set(Math.cos(a) * dist, Math.sin(a) * dist);
    g.addChild(p);
    if (ring === c) {
      const ringG = new Graphics().ellipse(0, 0, w + 6, len / 2 + 6).stroke({ width: 4, color: ink });
      ringG.rotation = p.rotation;
      ringG.position.copyFrom(p.position);
      g.addChild(ringG);
    }
  });
  g.circle(0, 0, r * 0.16).fill(left > 0 && !faded ? 0xffffff : 0xb8b8c4);
  return g;
}

/** Level 7's paper fish: a round-eyed, toothless cut-out in its colour, or grey (still outlined, never black) where it is gone. */
export function paperFishArt(colour: Colour, grey = false): Container {
  const c = new Container();
  const fill = grey ? 0xb4b4bc : swatch[colour].fill;
  const line = grey ? 0x7c7c88 : swatch[colour].line;
  const g = new Graphics()
    .poly([-26, 0, -48, -18, -48, 18])
    .fill(fill)
    .stroke({ width: 4, color: line, join: 'round' })
    .ellipse(0, 0, 32, 21)
    .fill(fill)
    .stroke({ width: 4, color: line })
    .moveTo(-4, -18)
    .lineTo(4, -4)
    .lineTo(-4, 12)
    .stroke({ width: 3, color: line, alpha: 0.6, cap: 'round', join: 'round' })
    .circle(14, -5, 7)
    .fill(0xffffff)
    .stroke({ width: 2, color: line })
    .circle(15, -5, 3.5)
    .fill(ink);
  c.addChild(g);
  return c;
}

/** How a level-5 friend looks: warm in the lantern's light, blue-green by its own light, or a pale outline in the dark. */
export type FriendLook = 'lit' | 'glow' | 'outline';

const GLOW = 0x7ff5e0;
const GLOW_LINE = 0x2fbfae;

/**
 * A friend of the deep (level 5), drawn about 90 across in a 110 box, centred on (0, 0): a round fish, a squid or a jelly,
 * friendly, no teeth. Its own light is drawn in spots (fish), along the arms (squid) or round the bell (jelly).
 */
export function friendArt(kind: Kind, look: FriendLook): Container {
  const c = new Container();
  const g = new Graphics();
  const outline = look === 'outline';
  const glow = look === 'glow';
  const body = glow ? 0x2c6f8f : swatch.yellow.light;
  const line = outline ? 0xd8dcf2 : glow ? GLOW_LINE : swatch.orange.line;
  const fill = (shape: Graphics) =>
    outline
      ? shape.stroke({ width: 4, color: line, alpha: 0.85 })
      : shape.fill(body).stroke({ width: 4, color: line });
  if (glow)
    g.circle(0, 0, 52).fill({ color: GLOW, alpha: 0.18 }).circle(0, 0, 40).fill({ color: GLOW, alpha: 0.18 });
  const spots: [number, number, number][] = [];
  if (kind === 'fish') {
    fill(g.poly([-22, 0, -44, -18, -44, 18]));
    fill(g.ellipse(0, 0, 30, 22));
    g.circle(12, -5, 4.5).fill(outline ? line : ink);
    spots.push([-8, 8, 5], [4, 12, 4], [16, 8, 4], [-14, -4, 4]);
  } else if (kind === 'squid') {
    for (let i = -2; i <= 2; i++)
      g.moveTo(i * 8, 10)
        .quadraticCurveTo(i * 12, 30, i * 9, 42)
        .stroke({ width: 6, color: outline ? line : glow ? body : swatch.yellow.light, cap: 'round' });
    fill(g.poly([0, -44, 20, -6, 16, 14, -16, 14, -20, -6]));
    g.circle(-7, 0, 4)
      .fill(outline ? line : ink)
      .circle(7, 0, 4)
      .fill(outline ? line : ink);
    spots.push([-18, 42, 4], [-9, 42, 4], [0, 42, 4], [9, 42, 4], [18, 42, 4], [0, -26, 5]);
  } else {
    for (let i = -2; i <= 2; i++)
      g.moveTo(i * 9, 4)
        .quadraticCurveTo(i * 9 + 8, 24, i * 9, 44)
        .stroke({ width: 4, color: outline ? line : glow ? GLOW_LINE : swatch.pink.line, cap: 'round' });
    fill(g.moveTo(-30, 6).arc(0, 6, 30, Math.PI, 0).lineTo(-30, 6));
    g.circle(-9, -6, 3.5)
      .fill(outline ? line : ink)
      .circle(9, -6, 3.5)
      .fill(outline ? line : ink);
    spots.push([-24, 4, 4], [-12, 6, 4], [0, 6, 4], [12, 6, 4], [24, 4, 4]);
  }
  if (glow)
    for (const [x, y, r] of spots)
      g.circle(x, y, r + 4)
        .fill({ color: GLOW, alpha: 0.35 })
        .circle(x, y, r)
        .fill(GLOW);
  // A soft smile on every look, so no friend reads as fierce.
  if (kind === 'fish') g.arc(18, 6, 6, 0.2, Math.PI - 0.2).stroke({ width: 3, color: outline ? line : ink });
  else
    g.arc(0, kind === 'squid' ? 6 : 0, 6, 0.2, Math.PI - 0.2).stroke({
      width: 3,
      color: outline ? line : ink,
    });
  c.addChild(g);
  return c;
}

/** Kept evidence on a friend: a blue spark ("glows") or a plain ring ("does not"), drawn small at the friend's corner. */
export function markArt(glows: boolean): Graphics {
  const g = new Graphics();
  if (!glows) return g.circle(0, 0, 13).stroke({ width: 5, color: 0xffffff, alpha: 0.9 });
  const pts: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 6 : 16;
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return g.poly(pts).fill(GLOW).stroke({ width: 3, color: swatch.blue.line });
}

/** The hood button (level 5), `size` square: the lantern with its little cap, up (lit) or down (hooded). */
export function hoodArt(size: number, hooded: boolean): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 26)
      .fill(hooded ? 0x35508f : 0xffffff)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const lamp = lanternArt();
  lamp.children[0].visible = !hooded;
  lamp.scale.set(0.95);
  lamp.position.set(0, 12);
  const cap = new Graphics()
    .moveTo(-30, 0)
    .quadraticCurveTo(0, -34, 30, 0)
    .closePath()
    .fill(swatch.purple.fill)
    .stroke({ width: 4, color: swatch.purple.line })
    .circle(0, -20, 6)
    .fill(swatch.purple.line);
  cap.position.set(0, hooded ? 4 : -36);
  cap.scale.set(hooded ? 1.25 : 0.9);
  c.addChild(lamp, cap);
  return c;
}
