import { Container, Graphics } from 'pixi.js';
import type { InvitationsStep } from '../content/world';
import { label } from '../ui/text';
import { Critter, CRITTERS } from './critter';
import { makeHazel } from './lands';
import { cream, grass, ink, swatch, wood, type ColorName } from './palette';
import { blanketArt } from './picnic';
import { stumpArt } from './woodland';

/** Art for the Mixed-Up Invitations, Hazel's concert errand. Everything is drawn centered on (0, 0) unless it says feet. */

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

/** The three carrier birds' colors, in job order (route, pieces, envelope). */
export const BIRD_COLORS: ColorName[] = ['red', 'yellow', 'purple'];

/** A small carrier bird, feet at (0, 0), about 90 tall. */
export function birdCritter(color: ColorName): Critter {
  const b = new Critter({ ...CRITTERS.duck, color, snout: 'beak', feet: 'orange', tuft: true, wings: true });
  b.scale.set(0.34);
  return b;
}

/** Three music notes on a short staff: the picture of the surprise song, 120 wide at scale 1. */
function notes(g: Graphics, color = swatch.blue.line) {
  for (let i = 0; i < 3; i++)
    g.moveTo(-50, -24 + i * 16)
      .lineTo(50, -24 + i * 16)
      .stroke(line(0xc9d4e0, 2));
  for (const [x, y] of [
    [-30, 4],
    [0, -10],
    [30, -2],
  ]) {
    g.ellipse(x, y, 10, 7).fill(color);
    g.moveTo(x + 9, y)
      .lineTo(x + 9, y - 34)
      .stroke(line(color, 4));
  }
  g.moveTo(-21, -30).lineTo(9, -44).lineTo(39, -36).stroke(line(color, 5));
}

/** The surprise song's picture card, `w` wide. */
export function songPicture(w = 120): Container {
  const c = new Container();
  const g = new Graphics().roundRect(-60, -44, 120, 88, 10).fill(0xffffff).stroke(line(swatch.blue.line, 4));
  notes(g);
  g.circle(-44, 30, 5).fill(swatch.pink.fill).circle(44, 30, 5).fill(swatch.yellow.fill);
  c.addChild(g);
  c.scale.set(w / 120);
  return c;
}

/** The meeting-place picture: a stump under a tree with a red flag, `w` wide. */
export function meetingPicture(w = 120): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-60, -44, 120, 88, 10)
    .fill(swatch.green.light)
    .stroke(line(swatch.red.line, 4));
  g.rect(-52, 10, 104, 26).fill(grass);
  g.circle(-26, -14, 22).fill(swatch.teal.fill).rect(-30, 2, 8, 14).fill(wood.line);
  g.moveTo(30, 20)
    .lineTo(30, -26)
    .stroke(line(wood.line, 3))
    .poly([30, -26, 50, -18, 30, -10])
    .fill(swatch.red.fill);
  c.addChild(g);
  const s = stumpArt();
  s.scale.set(0.3);
  s.position.set(4, 30);
  c.addChild(s);
  c.scale.set(w / 120);
  return c;
}

/** The repaired invitation: three numbered strips joined into one picture, `w` wide. */
export function piecesPicture(w = 120, joined = true): Container {
  const c = new Container();
  const colors = [swatch.orange, swatch.green, swatch.blue];
  colors.forEach((sw, i) => {
    const strip = new Container();
    strip.addChild(new Graphics().roundRect(-18, -44, 36, 88, 6).fill(sw.light).stroke(line(sw.line, 4)));
    const n = label(String(i + 1), 30, ink);
    strip.addChild(n);
    strip.position.set((i - 1) * (joined ? 38 : 46), joined ? 0 : (i - 1) * 10);
    strip.rotation = joined ? 0 : (i - 1) * 0.15;
    c.addChild(strip);
  });
  c.scale.set(w / 120);
  return c;
}

/** A closed envelope, `w` wide, with a music-note seal. */
export function closedEnvelope(w = 120): Container {
  const c = new Container();
  const g = new Graphics().roundRect(-60, -40, 120, 80, 8).fill(0xffffff).stroke(line(0xb9c6d1, 4));
  g.moveTo(-60, -40).lineTo(0, 6).lineTo(60, -40).stroke(line(0xd6dde4, 4));
  g.circle(0, 6, 13).fill(swatch.red.fill);
  g.moveTo(4, 12).lineTo(4, -2).stroke(line(0xffffff, 3)).circle(0, 12, 4).fill(0xffffff);
  c.addChild(g);
  c.scale.set(w / 120);
  return c;
}

/** The envelope choice: an open, wide envelope with the song picture peeking out of its top, `w` wide. */
export function envelopeChoice(w = 160): Container {
  const c = new Container();
  const pic = songPicture(100);
  pic.y = -40;
  const back = new Graphics().roundRect(-70, -30, 140, 90, 8).fill(0xeef2f6).stroke(line(0xb9c6d1, 4));
  // The open flap, folded up behind.
  back.poly([-70, -30, 0, -76, 70, -30]).fill(0xe2e8ee).stroke(line(0xb9c6d1, 4));
  const front = new Graphics()
    .poly([-70, -20, 0, 26, 70, -20, 70, 60, -70, 60])
    .fill(0xffffff)
    .stroke(line(0xb9c6d1, 4));
  c.addChild(back, pic, front);
  c.scale.set(w / 160);
  return c;
}

/** The postcard choice: the song picture mounted on an open card with a stamp, `w` wide. */
export function postcardChoice(w = 160): Container {
  const c = new Container();
  const card = new Graphics().roundRect(-80, -52, 160, 104, 8).fill(cream).stroke(line(wood.line, 4));
  card.rect(48, -42, 22, 26).fill(swatch.red.light).stroke(line(swatch.red.line, 2));
  const pic = songPicture(104);
  pic.position.set(-14, 4);
  c.addChild(card, pic);
  c.scale.set(w / 160);
  return c;
}

/** A thought bubble, `r` round, holding whatever the carrier can see. */
export function thoughtBubble(inside: Container, r = 70): Container {
  const c = new Container();
  const g = new Graphics()
    .circle(-r * 0.7, r * 1.1, r * 0.12)
    .circle(-r * 0.45, r * 0.85, r * 0.2)
    .fill(0xffffff)
    .stroke(line(0xb9c6d1, 3))
    .ellipse(0, 0, r * 1.25, r)
    .fill(0xffffff)
    .stroke(line(0xb9c6d1, 4));
  inside.scale.set(((r * 1.6) / 120) * inside.scale.x);
  c.addChild(g, inside);
  return c;
}

/** Pictures for Hazel's three job cards, about 80 units across. */
export function invitationsRequestArt(step: InvitationsStep): Container {
  if (step === 'route') {
    const c = new Container();
    const g = new Graphics()
      .moveTo(-30, 16)
      .lineTo(0, -12)
      .lineTo(30, 16)
      .stroke(line(swatch.yellow.line, 6));
    c.addChild(g);
    for (const [x, y] of [
      [-30, 16],
      [0, -12],
      [30, 16],
    ]) {
      const s = stumpArt();
      s.scale.set(0.22);
      s.position.set(x, y + 10);
      c.addChild(s);
    }
    const pic = meetingPicture(34);
    pic.position.set(30, -18);
    c.addChild(pic);
    return c;
  }
  if (step === 'pieces') return piecesPicture(72, false);
  const env = closedEnvelope(70);
  const note = new Graphics().ellipse(26, -30, 8, 6).fill(swatch.blue.line);
  note.moveTo(33, -30).lineTo(33, -54).stroke(line(swatch.blue.line, 4));
  const c = new Container();
  c.addChild(env, note);
  return c;
}

/** The keepsake: a concert invitation with the song picture, a blanket and Hazel, `w` wide. */
export function concertInvitation(w = 240): Container {
  const c = new Container();
  const frame = new Graphics()
    .roundRect(-120, -100, 240, 200, 12)
    .fill(0xffffff)
    .stroke(line(swatch.purple.line, 5))
    .roundRect(-108, -88, 216, 176, 8)
    .stroke(line(swatch.purple.light, 3));
  frame.rect(-100, 20, 200, 60).fill(grass);
  c.addChild(frame);
  const song = songPicture(110);
  song.position.set(-20, -36);
  c.addChild(song);
  const blanket = blanketArt('checks', 130, 60);
  blanket.scale.y = 0.42;
  blanket.position.set(-20, 54);
  c.addChild(blanket);
  BIRD_COLORS.forEach((color, i) => {
    const b = new Critter({
      ...CRITTERS.duck,
      color,
      snout: 'beak',
      feet: 'orange',
      tuft: true,
      wings: true,
    });
    b.alive = false;
    b.scale.set(0.12);
    b.position.set(-62 + i * 40, 50);
    c.addChild(b);
  });
  const hazel = makeHazel();
  hazel.critter.alive = false;
  hazel.node.scale.set(0.16);
  hazel.node.position.set(76, 72);
  c.addChild(hazel.node);
  const g = new Graphics();
  for (const [x, y] of [
    [70, -60],
    [92, -30],
  ]) {
    g.ellipse(x, y, 7, 5).fill(swatch.pink.fill);
    g.moveTo(x + 6, y)
      .lineTo(x + 6, y - 20)
      .stroke(line(swatch.pink.fill, 3));
  }
  c.addChild(g);
  c.scale.set(w / 240);
  return c;
}

/** The Library card's picture: the concert blanket with an envelope and a music note. */
export function invitationsLandmark(): Container {
  const c = new Container();
  c.addChild(new Graphics().ellipse(0, 26, 92, 26).fill(grass));
  const b = blanketArt('checks', 130, 70);
  b.scale.y = 0.45;
  b.position.set(-6, 18);
  c.addChild(b);
  const env = closedEnvelope(84);
  env.position.set(-20, -26);
  env.rotation = -0.12;
  c.addChild(env);
  const note = new Graphics().ellipse(46, -12, 12, 9).fill(swatch.purple.fill);
  note
    .moveTo(57, -12)
    .lineTo(57, -54)
    .stroke(line(swatch.purple.fill, 5))
    .moveTo(57, -54)
    .lineTo(74, -44)
    .stroke(line(swatch.purple.fill, 5));
  c.addChild(note);
  return c;
}
