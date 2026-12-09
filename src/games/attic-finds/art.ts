/**
 * Attic Finds drawing: the attic room and its legged shelf (shared by every level's class), and the
 * levels 1–4 pictures, buttons, peek door and magnifier. Imported only by `game.ts` and the classes it
 * picks, so it stays in the lazy chunk; what the listing also draws stays in `common.ts`.
 */
import { Container, Graphics, Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { View } from '../../engine/view';
import { FONT } from '../../ui/text';
import { CARD, CHECK_R, CHIP_R, CLAIM_H, CLAIM_W, FINISH_R, SLOT, TURN_R, WINDOW_R } from './logic';
import type { Clue, Effect, ObjectId } from './logic';
import { BRASS, GLASS, RISE, REST, birdArt, buildObject, crankArm, fishArt, starPath } from './common';

export const WALL = 0xecd9b8;
export const BEAM = 0x9c6b3c;

/**
 * The attic room every level plays in: plaster wall, a wooden floor `floor` tall (with boards where
 * asked), the two roof beams and, where asked, the round window at the top.
 */
export function atticRoom(g: Graphics, v: View, o: { floor: number; boards?: boolean; window?: boolean }) {
  g.clear().rect(0, 0, v.w, v.h).fill(WALL);
  g.rect(0, v.h - o.floor, v.w, o.floor).fill(wood.light);
  if (o.boards)
    for (let x = 0; x < v.w; x += 120)
      g.moveTo(x, v.h - o.floor)
        .lineTo(x - 40, v.h)
        .stroke({ width: 3, color: wood.line, alpha: 0.35 });
  g.poly([0, 0, v.w * 0.32, 0, 0, v.h * 0.42]).fill({ color: BEAM, alpha: 0.35 });
  g.poly([v.w, 0, v.w * 0.68, 0, v.w, v.h * 0.42]).fill({ color: BEAM, alpha: 0.35 });
  g.moveTo(v.w * 0.32, 0)
    .lineTo(0, v.h * 0.42)
    .moveTo(v.w * 0.68, 0)
    .lineTo(v.w, v.h * 0.42)
    .stroke({ width: 14, color: BEAM });
  if (!o.window) return;
  const wx = v.w / 2,
    wy = 52;
  g.circle(wx, wy, 34)
    .fill(0xcfeeff)
    .stroke({ width: 7, color: BEAM })
    .moveTo(wx - 34, wy)
    .lineTo(wx + 34, wy)
    .moveTo(wx, wy - 34)
    .lineTo(wx, wy + 34)
    .stroke({ width: 4, color: BEAM });
}

/** The shelf the finished things ride onto, from `x0` to `x1`, with its two brackets. */
export function leggedShelf(g: Graphics, x0: number, x1: number, shelfY: number) {
  g.clear()
    .roundRect(x0, shelfY + 38, x1 - x0, 18, 6)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .poly([x0 + 20, shelfY + 56, x0 + 44, shelfY + 56, x0 + 20, shelfY + 84])
    .poly([x1 - 20, shelfY + 56, x1 - 44, shelfY + 56, x1 - 20, shelfY + 84])
    .fill(wood.line);
}

/* Levels 1–2: the pictures ----------------------------------------------------------------------- */

/** A part seen large, for the magnifier (about 110 units across) and, shrunk, the chips. */
export function clueArt(clue: Clue): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  if (clue.kind === 'star') {
    g.circle(0, 0, 105).fill(wood.fill);
    starPath(g, 0, 0, 80)
      .fill(swatch.yellow.fill)
      .stroke({ width: 6, color: swatch.yellow.line, join: 'round' });
    g.moveTo(-40, -10).lineTo(-10, -20).stroke({ width: 5, color: 0xffffff, alpha: 0.6, cap: 'round' });
  } else if (clue.kind === 'handle') {
    g.circle(0, 0, 105).fill(wood.light);
    g.moveTo(-90, 70).lineTo(-10, 0).stroke({ width: 28, color: wood.line, cap: 'round' });
    g.circle(15, -15, 55).fill(swatch.red.fill).stroke({ width: 6, color: swatch.red.line });
    g.ellipse(0, -35, 24, 12)
      .fill({ color: 0xffffff, alpha: 0.9 })
      .ellipse(36, -2, 10, 6)
      .fill({ color: 0xffffff, alpha: 0.7 });
  } else if (clue.kind === 'door') {
    g.circle(0, 0, 105).fill(GLASS.fill);
    g.roundRect(-55, -50, 110, 100, 10)
      .fill(swatch.green.light)
      .stroke({ width: 6, color: swatch.green.line });
    g.circle(35, 0, 10).fill(BRASS.fill).stroke({ width: 4, color: BRASS.line });
    g.moveTo(55, -2)
      .arc(55, 16, 18, -Math.PI / 2, Math.PI / 2)
      .stroke({ width: 5, color: BRASS.line });
  } else {
    g.circle(0, 0, 105).fill(clue.id.startsWith('bird') ? 0x7a5434 : GLASS.fill);
    g.moveTo(-95, 30)
      .lineTo(-10, 30)
      .lineTo(10, 0)
      .lineTo(25, -80)
      .stroke({ width: 18, color: BRASS.line, cap: 'round', join: 'round' });
    g.moveTo(-95, 30)
      .lineTo(-10, 30)
      .lineTo(10, 0)
      .lineTo(25, -80)
      .stroke({ width: 9, color: BRASS.fill, cap: 'round', join: 'round' });
    g.circle(10, 0, 20).fill(BRASS.fill).stroke({ width: 5, color: BRASS.line });
    const m = clue.id.startsWith('bird') ? birdArt() : fishArt();
    m.scale.set(0.55);
    m.position.set(clue.id.startsWith('bird') ? 25 : 40, clue.id.startsWith('bird') ? -78 : -85);
    c.addChild(m);
  }
  return c;
}

/** A picture of the object doing a trial: bobbing (raised, with an up-down arrow) or rolling on wheels it does not have. */
export function trialArt(id: ObjectId, effect: Effect): Container {
  const c = new Container();
  const p = buildObject(id, 'front', { wheels: effect === 'roll' });
  if (effect === 'bob') p.mover.y = REST[id] - RISE[id];
  p.root.scale.set(0.28);
  p.root.y = effect === 'roll' ? -4 : 6;
  c.addChild(p.root);
  const a = new Graphics();
  if (effect === 'bob') {
    const x = 46,
      y0 = -38,
      y1 = 18;
    a.moveTo(x, y0)
      .lineTo(x, y1)
      .stroke({ width: 5, color: ink, cap: 'round' })
      .poly([x - 9, y0 + 8, x, y0 - 4, x + 9, y0 + 8])
      .poly([x - 9, y1 - 8, x, y1 + 4, x + 9, y1 - 8])
      .fill(ink);
  } else {
    a.moveTo(-40, 52)
      .lineTo(36, 52)
      .stroke({ width: 5, color: ink, cap: 'round' })
      .poly([30, 43, 46, 52, 30, 61])
      .fill(ink);
  }
  c.addChild(a);
  return c;
}

/** Level 2's claim: turning the crank makes the bird or fish go up and down. */
export function claimArt(mover: 'bird' | 'fish'): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-CLAIM_W / 2, -CLAIM_H / 2, CLAIM_W, CLAIM_H, 18)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line }),
  );
  const crank = crankArm({ x: 0, y: 34 }, { x: 0, y: 0 });
  crank.position.set(-100, -16);
  crank.scale.set(1.1);
  const arrow = new Graphics()
    .moveTo(-50, 0)
    .lineTo(-6, 0)
    .stroke({ width: 6, color: ink, cap: 'round' })
    .poly([-14, -11, 4, 0, -14, 11])
    .fill(ink);
  const m = mover === 'bird' ? birdArt() : fishArt();
  m.scale.set(0.8);
  m.position.set(55, mover === 'bird' ? 30 : 0);
  const ud = new Graphics()
    .moveTo(115, -34)
    .lineTo(115, 34)
    .stroke({ width: 5, color: ink, cap: 'round' })
    .poly([106, -26, 115, -40, 124, -26])
    .poly([106, 26, 115, 40, 124, 26])
    .fill(ink);
  c.addChild(crank, arrow, m, ud);
  return c;
}

/** Level 1's trial card: the trial picture on a white card, with a green tick badge (hidden until a trial). */
export function trialCard(id: ObjectId, effect: Effect): { node: Container; badge: Graphics } {
  const node = new Container();
  const badge = new Graphics()
    .circle(CARD / 2 - 14, -CARD / 2 + 14, 16)
    .fill(swatch.green.fill)
    .stroke({ width: 3, color: 0xffffff })
    .moveTo(CARD / 2 - 22, -CARD / 2 + 14)
    .lineTo(CARD / 2 - 16, -CARD / 2 + 20)
    .lineTo(CARD / 2 - 6, -CARD / 2 + 7)
    .stroke({ width: 4, color: 0xffffff, cap: 'round' });
  badge.visible = false;
  node.addChild(
    new Graphics()
      .roundRect(-CARD / 2, -CARD / 2, CARD, CARD, 18)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line }),
    trialArt(id, effect),
    badge,
  );
  return { node, badge };
}

/** Level 2's part chip: a question mark until the part is looked at, then the part's picture (both returned, art hidden). */
export function clueChip(clue: Clue): { node: Container; art: Container; mark: Text } {
  const node = new Container();
  node.addChild(new Graphics().circle(0, 0, CHIP_R).fill(0xffffff).stroke({ width: 5, color: wood.line }));
  const art = clueArt(clue);
  art.scale.set(0.42);
  art.visible = false;
  const mark = new Text({
    text: '?',
    style: { fontFamily: FONT, fontSize: 56, fontWeight: '700', fill: wood.line },
  });
  mark.anchor.set(0.5);
  node.addChild(art, mark);
  return { node, art, mark };
}

/** The magnifier with a part inside it: handle, brass ring, the part's picture and a shine. */
export function magnifierArt(clue: Clue): Container {
  const c = new Container();
  const ring = new Graphics()
    .moveTo(WINDOW_R * 0.7, WINDOW_R * 0.7)
    .lineTo(WINDOW_R * 1.0, WINDOW_R * 1.0)
    .stroke({ width: 22, color: wood.line, cap: 'round' })
    .circle(0, 0, WINDOW_R)
    .fill(cream)
    .stroke({ width: 12, color: BRASS.line });
  const art = clueArt(clue);
  art.scale.set((WINDOW_R - 18) / 105);
  const shine = new Graphics().ellipse(-60, -80, 40, 18).fill({ color: 0xffffff, alpha: 0.35 });
  c.addChild(ring, art, shine);
  return c;
}

/* Buttons ---------------------------------------------------------------------------------------- */

/** The turn-it-over button's face: a purple disc with the object and a curling arrow. */
export function turnButtonArt(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, TURN_R)
      .fill(swatch.purple.fill)
      .stroke({ width: 5, color: swatch.purple.line }),
    new Graphics()
      .roundRect(-16, -12, 32, 30, 5)
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line })
      .moveTo(-28, -4)
      .arc(0, -4, 28, Math.PI, Math.PI * 1.9)
      .stroke({ width: 6, color: 0xffffff, cap: 'round' })
      .poly([22, -26, 32, -8, 14, -10])
      .fill(0xffffff),
  );
  return c;
}

/** Level 2's empty slot for the proving part. */
export function slotArt(): Graphics {
  return new Graphics()
    .roundRect(-SLOT / 2, -SLOT / 2, SLOT, SLOT, 20)
    .fill(cream)
    .stroke({ width: 5, color: wood.line });
}

/** Level 2's green check button. */
export function checkButtonArt(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, CHECK_R)
      .fill(swatch.green.fill)
      .stroke({ width: 5, color: swatch.green.line }),
    new Graphics()
      .moveTo(-20, 0)
      .lineTo(-6, 16)
      .lineTo(22, -16)
      .stroke({ width: 9, color: 0xffffff, cap: 'round', join: 'round' }),
  );
  return c;
}

/** Level 4's Finish button: the toy on a little shelf, with a green tick. */
export function finishButtonArt(id: ObjectId): Container {
  const btn = new Container();
  btn.addChild(
    new Graphics().circle(0, 0, FINISH_R).fill(0xffffff).stroke({ width: 6, color: swatch.green.line }),
    new Graphics().roundRect(-46, 18, 92, 10, 4).fill(wood.fill).stroke({ width: 3, color: wood.line }),
  );
  const mini = buildObject(id, 'front');
  mini.root.scale.set(0.2);
  mini.root.y = 18 - 0.2 * 140;
  mini.mover.y = REST[id] - RISE[id];
  btn.addChild(mini.root);
  btn.addChild(
    new Graphics()
      .circle(34, -34, 20)
      .fill(swatch.green.fill)
      .stroke({ width: 3, color: 0xffffff })
      .moveTo(25, -34)
      .lineTo(32, -26)
      .lineTo(44, -42)
      .stroke({ width: 5, color: 0xffffff, cap: 'round', join: 'round' }),
  );
  return btn;
}

/* Level 4: the peek door ------------------------------------------------------------------------- */

/** The recess behind the door (`w` by `h`, holding the sliding rod) and the hinged flap over it. */
export function peekDoor(w: number, h: number): { recess: Container; rod: Graphics; flap: Container } {
  const recess = new Container();
  recess.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 12)
      .fill(0x4a321d)
      .stroke({ width: 5, color: wood.line }),
  );
  const rod = new Graphics();
  recess.addChild(rod);
  const flap = new Container();
  flap.position.set(-w / 2, 0);
  flap.addChild(
    new Graphics()
      .roundRect(0, -h / 2, w, h, 12)
      .fill(wood.light)
      .stroke({ width: 5, color: wood.line })
      .circle(w - 28, 0, 13)
      .fill(BRASS.fill)
      .stroke({ width: 4, color: BRASS.line }),
  );
  recess.addChild(flap);
  drawPeekRod(rod, w, h, 0);
  return { recess, rod, flap };
}

/** The rod seen through the door, `k` of the way up (0 down, 1 up). */
export function drawPeekRod(g: Graphics, w: number, h: number, k: number) {
  const bottom = h / 2 - 14,
    top = bottom - 36 - (h - 90) * k;
  g.clear()
    .moveTo(0, bottom)
    .lineTo(0, top)
    .stroke({ width: 16, color: BRASS.line, cap: 'round' })
    .moveTo(0, bottom)
    .lineTo(0, top)
    .stroke({ width: 8, color: BRASS.fill, cap: 'round' })
    .circle(0, top, 14)
    .fill(BRASS.fill)
    .stroke({ width: 4, color: BRASS.line })
    .moveTo(-w / 2 + 14, bottom)
    .lineTo(0, bottom)
    .stroke({ width: 8, color: BRASS.line, cap: 'round' });
}
