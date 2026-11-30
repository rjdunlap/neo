import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, ink, swatch, wood } from '../../art/palette';
import { CELL } from './layout';
import { FOOTPRINT, inside, type Frame, type SceneObject } from './frame';

/**
 * Levels 6–7's two scenes, drawn on the coarse grid in 100-unit cells. Every object stays inside its own cell, because a
 * shot's facts come from the cells it holds: a sliver of Duck showing in a frame that does not hold Duck's cell would
 * contradict the friend's reaction. Pure functions of the scene, the frame and `t`; nothing is masked or rendered to a
 * texture, so there is nothing to release.
 */
const line = { color: ink, width: 3 };

function critter(kind: 'bunny' | 'duck', x: number, y: number, height: number) {
  const c = new Critter(CRITTERS[kind]);
  c.alive = false;
  c.eventMode = 'none';
  const b = c.getLocalBounds();
  const s = height / b.height;
  c.scale.set(s);
  // Feet on y, centred on x, whatever the critter's own origin.
  c.position.set(x - (b.x + b.width / 2) * s, y - (b.y + b.height) * s);
  return c;
}

/** One object, drawn into its cell whose top-left is (0, 0); `t` animates it, the event peaking at 0.8 s. */
function objectArt(o: SceneObject, t: number): Container {
  const c = new Container();
  c.eventMode = 'none';
  const g = new Graphics();
  c.addChild(g);
  const beat = Math.max(0, t - 0.8);
  switch (o.id) {
    case 'shed':
      g.poly([8, 42, 50, 10, 92, 42])
        .fill(swatch.red.fill)
        .stroke({ ...line, join: 'round' });
      g.rect(14, 42, 72, 50).fill(wood.fill).stroke(line);
      g.roundRect(38, 56, 24, 36, 4).fill(ink);
      g.rect(20, 50, 12, 12).fill(swatch.blue.light).stroke({ color: ink, width: 2 });
      break;
    case 'hook': {
      g.roundRect(14, 22, 72, 22, 4).fill(wood.fill).stroke(line);
      g.moveTo(50, 44).lineTo(50, 54).arc(44, 54, 6, 0, Math.PI).stroke({ color: ink, width: 4 });
      // The tiny brass key: a ring and a bit, hanging from the hook, glinting at the cue.
      g.circle(44, 66, 5).stroke({ color: swatch.yellow.line, width: 3 });
      g.rect(42, 70, 4, 14).fill(swatch.yellow.fill);
      g.rect(46, 78, 5, 3).fill(swatch.yellow.fill);
      if (t >= 0.8) {
        const r = 3 + 5 * Math.abs(Math.sin(beat * 6));
        g.moveTo(58 - r, 64)
          .lineTo(58 + r, 64)
          .moveTo(58, 64 - r)
          .lineTo(58, 64 + r)
          .stroke({ color: cream, width: 3 });
      }
      break;
    }
    case 'can':
      g.roundRect(26, 52, 40, 32, 6).fill(swatch.blue.fill).stroke(line);
      g.moveTo(66, 60).lineTo(84, 48).stroke({ color: ink, width: 4 });
      g.moveTo(34, 52).arc(46, 52, 12, Math.PI, 0).stroke({ color: ink, width: 3 });
      break;
    case 'rose':
      g.circle(50, 62, 26).fill(swatch.green.fill).stroke(line);
      for (const [x, y] of [
        [38, 52],
        [60, 56],
        [48, 70],
      ])
        g.circle(x, y, 7).fill(swatch.pink.fill).stroke({ color: ink, width: 2 });
      break;
    case 'tree':
      g.rect(44, 56, 12, 36).fill(wood.line);
      g.circle(50, 40, 30).fill(swatch.green.fill).stroke(line);
      break;
    case 'flowers':
      for (const [x, y, col] of [
        [30, 70, swatch.yellow.fill],
        [52, 62, swatch.purple.fill],
        [72, 74, swatch.red.fill],
      ] as const) {
        g.moveTo(x, y + 4)
          .lineTo(x, y + 20)
          .stroke({ color: swatch.green.line, width: 3 });
        g.circle(x, y, 7).fill(col).stroke({ color: ink, width: 2 });
      }
      break;
    case 'log':
      g.roundRect(10, 56, 80, 30, 14).fill(wood.fill).stroke(line);
      g.ellipse(84, 71, 9, 14).fill(wood.line).stroke(line);
      g.ellipse(84, 71, 4, 7).fill(ink);
      break;
    case 'bunny': {
      // Bunny looks one way, then the other: seeking.
      const b = critter('bunny', 50, 92, 78);
      if (t >= 0.8 && Math.floor(beat * 2) % 2 === 0) {
        b.scale.x *= -1;
        b.x = 100 - b.x;
      }
      c.addChild(b);
      break;
    }
    case 'duck': {
      // Duck ducks down behind the berry bush at the cue: hiding.
      const peek = t < 0.8 ? 0 : Math.min(1, beat / 0.4) * 16;
      c.addChildAt(critter('duck', 52, 70 + peek, 52), 0);
      g.circle(34, 74, 22).circle(66, 74, 22).circle(50, 64, 22).fill(swatch.green.fill).stroke(line);
      for (const [x, y] of [
        [32, 70],
        [56, 60],
        [68, 80],
        [44, 84],
      ])
        g.circle(x, y, 5).fill(swatch.purple.fill);
      break;
    }
  }
  return c;
}

/**
 * The scene, or one frame of it, in scene units (the full scene 600 × 400 from (0, 0); a frame's region from its own
 * top-left). Only the objects whose cells the frame holds are drawn.
 */
export function frameArt(scene: readonly SceneObject[], frame: Frame | null, t = 1): Container {
  const c = new Container();
  c.eventMode = 'none';
  const x0 = frame ? frame.x : 0,
    y0 = frame ? frame.y : 0;
  const cols = frame ? FOOTPRINT[frame.size].w : 6,
    rows = frame ? FOOTPRINT[frame.size].h : 4;
  const g = new Graphics();
  // Sky above row 1, grass from row 2 down, drawn for the region only.
  for (let r = 0; r < rows; r++) {
    const row = y0 + r;
    g.rect(0, r * CELL, cols * CELL, CELL).fill(row < 2 ? swatch.blue.light : swatch.green.light);
  }
  c.addChild(g);
  for (const o of scene) {
    if (frame && !inside(frame, o.at)) continue;
    const art = objectArt(o, t);
    art.position.set((o.at[0] - x0) * CELL, (o.at[1] - y0) * CELL);
    c.addChild(art);
  }
  return c;
}

/** The faint coarse grid over the editing scene, so the cells a frame snaps to can be seen. */
export function gridLines(g: Graphics) {
  for (let i = 1; i < 6; i++) g.moveTo(i * CELL, 0).lineTo(i * CELL, 4 * CELL);
  for (let j = 1; j < 4; j++) g.moveTo(0, j * CELL).lineTo(6 * CELL, j * CELL);
  return g.stroke({ color: ink, width: 1, alpha: 0.12 });
}

/** The live viewfinder over the scene: the outside dimmed with four rectangles, and bright corner brackets. */
export function viewfinder(g: Graphics, f: Frame, alpha = 0.45) {
  const x = f.x * CELL,
    y = f.y * CELL,
    w = FOOTPRINT[f.size].w * CELL,
    h = FOOTPRINT[f.size].h * CELL;
  g.clear();
  if (y > 0) g.rect(0, 0, 6 * CELL, y);
  if (y + h < 4 * CELL) g.rect(0, y + h, 6 * CELL, 4 * CELL - y - h);
  if (x > 0) g.rect(0, y, x, h);
  if (x + w < 6 * CELL) g.rect(x + w, y, 6 * CELL - x - w, h);
  g.fill({ color: ink, alpha });
  const k = 26;
  const stroke = { color: swatch.yellow.fill, width: 8, cap: 'round' as const, join: 'round' as const };
  g.moveTo(x + 4, y + 4 + k)
    .lineTo(x + 4, y + 4)
    .lineTo(x + 4 + k, y + 4)
    .stroke(stroke);
  g.moveTo(x + w - 4 - k, y + 4)
    .lineTo(x + w - 4, y + 4)
    .lineTo(x + w - 4, y + 4 + k)
    .stroke(stroke);
  g.moveTo(x + 4, y + h - 4 - k)
    .lineTo(x + 4, y + h - 4)
    .lineTo(x + 4 + k, y + h - 4)
    .stroke(stroke);
  g.moveTo(x + w - 4 - k, y + h - 4)
    .lineTo(x + w - 4, y + h - 4)
    .lineTo(x + w - 4, y + h - 4 - k)
    .stroke(stroke);
  return g;
}

/** The Wide/Close button's picture: a big frame with a tree in it, or a small frame with a key. */
export function sizeIcon(size: 'wide' | 'close') {
  const g = new Graphics();
  if (size === 'wide') {
    g.roundRect(-34, -40, 68, 44, 6).stroke({ color: ink, width: 4 });
    g.poly([-22, -8, -10, -30, 2, -8]).fill(swatch.green.fill);
    g.poly([0, -8, 14, -26, 28, -8]).fill(swatch.green.line);
  } else {
    g.roundRect(-20, -38, 40, 40, 6).stroke({ color: ink, width: 4 });
    g.circle(-3, -24, 6).stroke({ color: swatch.yellow.line, width: 3 });
    g.rect(-5, -19, 4, 14).fill(swatch.yellow.line);
  }
  g.eventMode = 'none';
  return g;
}

/** The Take shot button's picture: a little camera. */
export function cameraIcon() {
  const g = new Graphics()
    .roundRect(-30, -34, 60, 38, 8)
    .fill(ink)
    .rect(-12, -40, 20, 8)
    .fill(ink)
    .circle(0, -15, 12)
    .fill(cream)
    .circle(0, -15, 6)
    .fill(ink);
  g.eventMode = 'none';
  return g;
}
