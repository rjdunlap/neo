import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, toward, type ColorName } from '../../art/palette';
import {
  BIRD_R,
  BOX,
  CRANK,
  E,
  FLOOR,
  FLOWER,
  FOOT_H,
  FOOT_W,
  HANDWHEEL_R,
  LID_BOTTOM,
  LID_TOP,
  COLLAR_HALF,
  R,
  ROD,
  SPROCKET_R,
  TEETH,
  type FlowerKind,
  type Pt,
} from './logic';
import { A2, contour2, R0 } from './second-cam';

/** Puppet Workshop's drawings, all in the model's units (origin at the cam shaft, y down, the flower on the right). */

const WOOD = {
  ...swatch.brown,
  dark: toward(swatch.brown.fill, ink, 0.2),
  inside: toward(swatch.brown.line, ink, 0.3),
};
const STEEL = { fill: toward(swatch.white.line, 0xffffff, 0.45), line: swatch.white.line };
const CHAIN = { run: toward(ink, 0xffffff, 0.25), link: swatch.white.light };

/**
 * The box: back wall seen through the cut-away front, floor, sides and the lid with its collars and chain slot (level 3
 * passes the wider box and a second collar).
 */
export function boxArt(slotX: number, box: typeof BOX = BOX, collars: number[] = [0]): Graphics {
  const g = new Graphics();
  const b = box;
  const w = b.x1 - b.x0;
  g.roundRect(b.x0, b.y0, w, b.y1 - b.y0, 14)
    .fill(WOOD.dark)
    .stroke({ color: WOOD.line, width: 5 });
  // The darker inside of the box, seen through the cut-away.
  g.rect(b.x0 + 14, LID_BOTTOM, w - 28, FLOOR - LID_BOTTOM).fill(WOOD.inside);
  g.rect(b.x0 + 14, FLOOR, w - 28, b.y1 - FLOOR - 4).fill(WOOD.fill);
  // The lid, with the collar's hole and the chain slot.
  g.roundRect(b.x0 - 8, LID_TOP, w + 16, LID_BOTTOM - LID_TOP, 6)
    .fill(WOOD.fill)
    .stroke({ color: WOOD.line, width: 4 });
  for (const x of collars)
    g.rect(x - COLLAR_HALF - 6, LID_TOP - 10, 2 * COLLAR_HALF + 12, LID_BOTTOM - LID_TOP + 14)
      .fill(STEEL.fill)
      .stroke({ color: STEEL.line, width: 3 });
  g.roundRect(slotX - 14, LID_TOP + 2, 28, LID_BOTTOM - LID_TOP - 4, 4).fill(toward(WOOD.inside, ink, 0.3));
  return g;
}

/** A sprocket: a toothed disc, drawn so its turning shows. */
export function sprocketArt(): Graphics {
  const g = new Graphics();
  const pts: number[] = [];
  for (let i = 0; i < TEETH * 2; i++) {
    const a = (i / (TEETH * 2)) * Math.PI * 2;
    const r = i % 2 ? SPROCKET_R + 5 : SPROCKET_R - 1;
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.poly(pts).fill(STEEL.fill).stroke({ color: STEEL.line, width: 2 });
  g.circle(0, 0, 6).fill(STEEL.line);
  g.rect(-2, -SPROCKET_R + 4, 4, 10).fill(STEEL.line);
  return g;
}

/** The crank's handwheel: a big spoked disc with a knob, on top of its sprocket. */
export function handwheelArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, HANDWHEEL_R).fill(swatch.red.fill).stroke({ color: swatch.red.line, width: 6 });
  g.circle(0, 0, HANDWHEEL_R - 18).fill(swatch.red.light);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.moveTo(0, 0)
      .lineTo(Math.cos(a) * (HANDWHEEL_R - 14), Math.sin(a) * (HANDWHEEL_R - 14))
      .stroke({ color: swatch.red.line, width: 10, cap: 'round' });
  }
  g.circle(0, 0, 16).fill(swatch.red.line);
  c.addChild(g);
  const knob = new Graphics();
  knob.circle(0, 0, 18).fill(swatch.yellow.fill).stroke({ color: swatch.yellow.line, width: 4 });
  knob.circle(-5, -5, 5).fill(swatch.yellow.light);
  knob.position.set(0, -(HANDWHEEL_R - 26));
  knob.label = 'knob';
  c.addChild(knob);
  return c;
}

/** The cam: a round disc mounted off-centre (local origin at the shaft); a dot marks its bump. */
export function camArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, E, R).fill(swatch.orange.fill).stroke({ color: swatch.orange.line, width: 5 });
  g.circle(0, E, R - 14).stroke({ color: swatch.orange.light, width: 4 });
  // The bump's dot, on the far side from the shaft.
  g.circle(0, E + R - 18, 9).fill(ink);
  // The shaft's hub.
  g.circle(0, 0, 11).fill(STEEL.fill).stroke({ color: STEEL.line, width: 3 });
  c.addChild(g);
  return c;
}

/** The follower: the flat foot, the rod and the bird on top (local origin at the foot's lower face). */
export function followerArt(bird: Container): Container {
  const c = new Container();
  const g = new Graphics();
  g.rect(-5, -FOOT_H - ROD, 10, ROD)
    .fill(cream)
    .stroke({ color: ink, width: 2 });
  // The rod's stripes.
  for (let y = -FOOT_H - ROD + 12; y < -FOOT_H - 10; y += 26) g.rect(-5, y, 10, 10).fill(swatch.blue.light);
  g.roundRect(-FOOT_W / 2, -FOOT_H, FOOT_W, FOOT_H, 4)
    .fill(STEEL.fill)
    .stroke({ color: STEEL.line, width: 3 });
  c.addChild(g);
  bird.position.set(0, -FOOT_H - ROD - BIRD_R + 10);
  c.addChild(bird);
  return c;
}

/** The round songbird with a fanned paper tail, facing the flower (+x). Its pivot is its feet. */
export function birdArt(color: ColorName): Container {
  const c = new Container();
  const s = swatch[color];
  const g = new Graphics();
  // The fanned paper tail.
  for (let i = -1; i <= 1; i++) {
    const a = Math.PI + i * 0.38;
    g.poly([
      -BIRD_R * 0.6,
      0,
      Math.cos(a - 0.16) * BIRD_R * 1.7,
      Math.sin(a - 0.16) * BIRD_R * 1.7 - 6,
      Math.cos(a + 0.16) * BIRD_R * 1.7,
      Math.sin(a + 0.16) * BIRD_R * 1.7 - 6,
    ])
      .fill(i === 0 ? s.light : cream)
      .stroke({ color: s.line, width: 2 });
  }
  g.circle(0, 0, BIRD_R).fill(s.fill).stroke({ color: s.line, width: 4 });
  g.ellipse(6, 10, BIRD_R * 0.55, BIRD_R * 0.45).fill(s.light);
  g.ellipse(-8, 2, 16, 11).fill(s.line);
  g.poly([BIRD_R - 4, -6, BIRD_R + 16, 0, BIRD_R - 4, 6])
    .fill(swatch.orange.fill)
    .stroke({ color: swatch.orange.line, width: 2 });
  g.circle(14, -10, 6).fill(ink);
  g.circle(16, -12, 2).fill(0xffffff);
  g.position.set(0, -BIRD_R + 10);
  c.addChild(g);
  c.pivot.set(0, 0);
  return c;
}

/** A flower's head, turning with its sprocket. One petal is a heart; at rotation 0 it points away from the bird (+x). */
export function flowerHead(kind: FlowerKind, color: ColorName): Container {
  const c = new Container();
  const s = swatch[color];
  const g = new Graphics();
  const n = kind === 'daisy' ? 8 : kind === 'sunflower' ? 12 : 6;
  const petalR = kind === 'tulip' ? 26 : kind === 'daisy' ? 20 : 16;
  const dist = kind === 'sunflower' ? 38 : 32;
  const petal = kind === 'daisy' ? swatch.white : kind === 'sunflower' ? swatch.yellow : s;
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.ellipse(Math.cos(a) * dist, Math.sin(a) * dist, petalR, petalR * 0.8)
      .fill(petal.fill)
      .stroke({ color: petal.line, width: 2 });
  }
  // The heart petal, pointing along +x.
  const h = new Graphics();
  h.moveTo(0, 6)
    .bezierCurveTo(-14, -6, -6, -20, 0, -10)
    .bezierCurveTo(6, -20, 14, -6, 0, 6)
    .fill(swatch.red.fill)
    .stroke({ color: swatch.red.line, width: 2 });
  h.scale.set(2.4);
  h.rotation = Math.PI / 2;
  h.position.set(dist + 10, 0);
  g.circle(0, 0, kind === 'sunflower' ? 26 : 20)
    .fill(kind === 'sunflower' ? swatch.brown.fill : swatch.yellow.fill)
    .stroke({ color: kind === 'sunflower' ? swatch.brown.line : swatch.yellow.line, width: 3 });
  c.addChild(g, h);
  return c;
}

/** The flower's post from the box's corner up to its sprocket, with two leaves. */
export function postArt(): Graphics {
  const g = new Graphics();
  g.rect(FLOWER.x - 6, FLOWER.y, 12, LID_TOP - FLOWER.y + 4)
    .fill(swatch.green.fill)
    .stroke({ color: swatch.green.line, width: 2 });
  g.ellipse(FLOWER.x - 26, FLOWER.y + 70, 22, 9).fill(swatch.green.fill);
  return g;
}

/** The chain: links along each straight run, moved along by `phase` units so they visibly travel. */
export function drawChain(g: Graphics, runs: [Pt, Pt][], phase: number) {
  g.clear();
  const LINK = 14;
  for (const [a, b] of runs) {
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: CHAIN.run, width: 7 });
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const off = ((phase % LINK) + LINK) % LINK;
    for (let d = off; d < len; d += LINK) {
      const t = d / len;
      g.circle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 3).fill(CHAIN.link);
    }
  }
}

/** A request picture: the bird bowing to the flower, or stretched up tall. */
export function requestArt(ask: 'bow' | 'stretch', birdColor: ColorName, size: number): Container {
  const c = new Container();
  const bg = new Graphics();
  bg.roundRect(-size / 2, -size / 2, size, size, 18)
    .fill(cream)
    .stroke({ color: WOOD.line, width: 4 });
  c.addChild(bg);
  const bird = birdArt(birdColor);
  bird.scale.set(0.62);
  const rodH = ask === 'stretch' ? 52 : 18;
  const rod = new Graphics().rect(-3, 0, 6, rodH).fill(cream).stroke({ color: ink, width: 1 });
  rod.position.set(-14, size / 2 - 14 - rodH);
  bird.position.set(-14, size / 2 - 14 - rodH);
  if (ask === 'bow') bird.rotation = 0.55;
  else bird.scale.y = 0.7;
  const head = flowerHead('tulip', 'pink');
  head.scale.set(0.42);
  head.rotation = Math.PI;
  head.position.set(size / 2 - 30, -size / 2 + 40);
  c.addChild(rod, bird, head);
  return c;
}

/** The Take a bow button: two curtains parting over a little star. */
export function bowArt(size: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, size / 2)
    .fill(swatch.yellow.light)
    .stroke({ color: swatch.yellow.line, width: 5 });
  const r = size / 2 - 14;
  g.poly([-r, -r * 0.7, -6, -r * 0.7, -r * 0.55, r * 0.75, -r, r * 0.75]).fill(swatch.red.fill);
  g.poly([r, -r * 0.7, 6, -r * 0.7, r * 0.55, r * 0.75, r, r * 0.75]).fill(swatch.red.fill);
  g.rect(-r, -r * 0.8, 2 * r, 10).fill(swatch.red.line);
  const star: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? 7 : 16;
    star.push(Math.cos(a) * rr, Math.sin(a) * rr + 6);
  }
  g.poly(star).fill(swatch.yellow.fill).stroke({ color: swatch.yellow.line, width: 2 });
  c.addChild(g);
  return c;
}

/** The whole show box, still, for the hub icon (a box with a handwheel and a bird on a rod) and the sticker. */
export function miniShow(
  birdColor: ColorName,
  flower: FlowerKind,
  flowerColor: ColorName,
  bowing: boolean,
): Container {
  const c = new Container();
  c.addChild(postArt());
  const head = flowerHead(flower, flowerColor);
  head.position.set(FLOWER.x, FLOWER.y);
  head.rotation = Math.PI;
  c.addChild(head);
  c.addChild(boxArt(84));
  const cam = camArt();
  // Bowing, the bump points down and the foot rests at its lowest; stretched, the bump lifts it by 2E.
  cam.rotation = bowing ? 0 : Math.PI;
  c.addChild(cam);
  const bird = birdArt(birdColor);
  if (bowing) bird.rotation = 0.35;
  const f = followerArt(bird);
  f.y = bowing ? E - R : -E - R;
  c.addChild(f);
  const wheel = handwheelArt();
  wheel.position.set(CRANK.x, CRANK.y);
  c.addChild(wheel);
  return c;
}

/**
 * Level 3's request pictures: two birds on rods beside a looking flower, both stretched (move together) or one stretched
 * and one bowing (take turns).
 */
export function pairRequestArt(
  pair: 'together' | 'turns',
  colors: [ColorName, ColorName],
  size: number,
): Container {
  const c = new Container();
  const bg = new Graphics();
  bg.roundRect(-size / 2, -size / 2, size, size, 18)
    .fill(cream)
    .stroke({ color: WOOD.line, width: 4 });
  c.addChild(bg);
  const poses: ('bow' | 'stretch')[] = pair === 'together' ? ['stretch', 'stretch'] : ['bow', 'stretch'];
  // Rider 2 stands on the side away from the flower, as in the box.
  [-44, -6].forEach((x, i) => {
    const pose = poses[i];
    const rodH = pose === 'stretch' ? 52 : 18;
    const rod = new Graphics().rect(-3, 0, 6, rodH).fill(cream).stroke({ color: ink, width: 1 });
    rod.position.set(x, size / 2 - 14 - rodH);
    const bird = birdArt(colors[1 - i]);
    bird.scale.set(0.46);
    bird.position.set(x, size / 2 - 14 - rodH);
    if (pose === 'bow') bird.rotation = 0.55;
    else bird.scale.y = 0.52;
    c.addChild(rod, bird);
  });
  const head = flowerHead('tulip', 'pink');
  head.scale.set(0.36);
  head.rotation = Math.PI;
  head.position.set(size / 2 - 26, -size / 2 + 36);
  c.addChild(head);
  return c;
}

/**
 * Level 5's two-bump cam (local origin at the shaft): the convex outline from `contour2`, teal, with a dot on each bump.
 * At rotation 0 its bumps point across, so a flat foot rests on its waist.
 */
export function twoBumpCamArt(): Container {
  const c = new Container();
  const g = new Graphics();
  const pts: number[] = [];
  for (let i = 0; i < 72; i++) {
    const p = contour2((i / 72) * 2 * Math.PI);
    pts.push(p.x, p.y);
  }
  g.poly(pts).fill(swatch.teal.fill).stroke({ color: swatch.teal.line, width: 5 });
  g.poly(pts.map((v) => v * 0.8)).stroke({ color: swatch.teal.light, width: 4 });
  const tip = R0 + 2 * A2 - 18;
  g.circle(-tip, 0, 8).fill(ink);
  g.circle(tip, 0, 8).fill(ink);
  g.circle(0, 0, 11).fill(STEEL.fill).stroke({ color: STEEL.line, width: 3 });
  c.addChild(g);
  return c;
}

/** Level 5's wooden peg on the back wall at SHAFT2, where the spare cam waits. */
export function pegArt(at: Pt): Graphics {
  return new Graphics().circle(at.x, at.y, 13).fill(WOOD.fill).stroke({ color: WOOD.line, width: 3 });
}

/**
 * Level 5's first request picture: the path of one full turn with one or two crests and a little bird at each, and one
 * or two dots, like the dots on the cam that makes them.
 */
export function bobRequestArt(bobs: 1 | 2, birdColor: ColorName, size: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-size / 2, -size / 2, size, size, 18)
    .fill(cream)
    .stroke({ color: WOOD.line, width: 4 });
  const x0 = -size / 2 + 16;
  const w = size - 32;
  const base = size / 2 - 30;
  const amp = 26;
  const pts: number[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(x0 + t * w, base - (amp * (1 - Math.cos(2 * Math.PI * bobs * t))) / 2 - 2);
  }
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke({ color: swatch[birdColor].line, width: 5, cap: 'round' });
  // The dots, as on the cam.
  const dots = bobs === 1 ? [0] : [-14, 14];
  for (const dx of dots) g.circle(dx, -size / 2 + 26, 8).fill(ink);
  c.addChild(g);
  for (let b = 0; b < bobs; b++) {
    const bird = birdArt(birdColor);
    bird.scale.set(0.34);
    bird.position.set(x0 + ((b + 0.5) / bobs) * w, base - amp - 2);
    c.addChild(bird);
  }
  return c;
}
