import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { CONCEPTS, type Card, type Concept, type Gradable, type TwoWord } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Level 7's middle pictures: the same cup, mug, sky and balloon as the two sides, with the in-between amount. */
export function middle(concept: Gradable): Container {
  const c = new Container();
  const g = new Graphics();
  switch (concept) {
    case 'cup':
      // The same glass, filled to half way.
      g.moveTo(-36, -50)
        .lineTo(36, -50)
        .lineTo(28, 56)
        .lineTo(-28, 56)
        .closePath()
        .fill({ color: 0xdff3ff, alpha: 0.6 })
        .stroke({ width: 5, color: swatch.blue.line });
      g.moveTo(-31, 12).lineTo(31, 12).lineTo(28, 54).lineTo(-28, 54).closePath().fill(swatch.orange.fill);
      break;
    case 'temp':
      // Warm: the hot mug's shape in a softer orange, with one small curl of steam instead of three tall ones.
      g.roundRect(-36, -14, 64, 64, 12)
        .fill(swatch.orange.fill)
        .stroke({ width: 4, color: swatch.orange.line });
      g.moveTo(28, 0).bezierCurveTo(56, 0, 56, 34, 28, 34).stroke({ width: 8, color: swatch.orange.line });
      g.moveTo(-4, -22).quadraticCurveTo(4, -32, -4, -42).stroke({ width: 5, color: 0xb9c6d1, cap: 'round' });
      break;
    case 'sky':
      // Evening: a peach sky and the sun half down behind the hill.
      g.roundRect(-64, -64, 128, 128, 18).fill(0xf6b38a);
      g.circle(0, 30, 28).fill(swatch.orange.fill).stroke({ width: 4, color: swatch.orange.line });
      g.roundRect(-64, 30, 128, 34, 18).fill(0x7a5a8c).rect(-64, 30, 128, 14).fill(0x7a5a8c);
      break;
    case 'height':
      // The same balloon and ground, held half way, with a level mark beside it instead of an arrow.
      g.moveTo(0, 27).quadraticCurveTo(10, 44, 0, 60).stroke({ width: 3, color: ink, alpha: 0.6 });
      g.ellipse(0, -3, 26, 32)
        .fill(swatch.red.fill)
        .stroke({ width: 4, color: swatch.red.line })
        .ellipse(-8, -15, 6, 9)
        .fill({ color: 0xffffff, alpha: 0.6 });
      g.rect(-60, 60, 120, 6).fill(swatch.green.fill);
      g.moveTo(38, -3).lineTo(58, -3).stroke({ width: 8, color: swatch.blue.fill, cap: 'round' });
      break;
  }
  c.addChild(g);
  return c;
}

/**
 * Level 10's un- pictures: the same thing in both, done (side 0: zipped, tied, locked, wrapped, buttoned, folded) or
 * undone (side 1, the un- word). About 140 units square, centered on (0, 0), like every other picture.
 */
export function unPicture(concept: Concept, side: 0 | 1): Graphics {
  const g = new Graphics();
  const done = side === 0;
  switch (concept) {
    case 'zip': {
      // A pencil bag: zipped, the track runs shut with its pull at the right; unzipped, the top gapes open.
      g.roundRect(-60, -24, 120, 76, 22).fill(swatch.blue.fill).stroke({ width: 5, color: swatch.blue.line });
      if (done) {
        g.moveTo(-50, -12).lineTo(50, -12).stroke({ width: 6, color: ink, alpha: 0.7 });
        for (let x = -46; x <= 46; x += 8)
          g.moveTo(x, -17).lineTo(x, -7).stroke({ width: 3, color: 0xdddddd });
        g.roundRect(44, -10, 12, 26, 4)
          .fill(swatch.yellow.fill)
          .stroke({ width: 3, color: swatch.yellow.line });
      } else {
        g.ellipse(0, -14, 52, 20).fill(ink).stroke({ width: 4, color: swatch.blue.line });
        for (let x = -42; x <= 42; x += 8) {
          const dy = 18 * Math.sqrt(1 - (x / 52) ** 2);
          g.moveTo(x, -14 - dy - 4)
            .lineTo(x, -14 - dy + 4)
            .stroke({ width: 3, color: 0xdddddd });
          g.moveTo(x, -14 + dy - 4)
            .lineTo(x, -14 + dy + 4)
            .stroke({ width: 3, color: 0xdddddd });
        }
        g.roundRect(-62, -12, 12, 26, 4)
          .fill(swatch.yellow.fill)
          .stroke({ width: 3, color: swatch.yellow.line });
      }
      break;
    }
    case 'tie': {
      // A shoe: tied, a bow on top; untied, the two laces trail down to the ground.
      g.rect(-66, 54, 132, 6).fill(swatch.green.fill);
      g.moveTo(-58, 50)
        .lineTo(-58, 8)
        .quadraticCurveTo(-56, -14, -30, -16)
        .lineTo(-6, -16)
        .quadraticCurveTo(10, 10, 40, 14)
        .quadraticCurveTo(62, 18, 62, 40)
        .lineTo(62, 50)
        .closePath()
        .fill(swatch.red.fill)
        .stroke({ width: 5, color: swatch.red.line, join: 'round' });
      g.roundRect(-62, 42, 128, 12, 6).fill(0xffffff).stroke({ width: 3, color: swatch.red.line });
      for (const [x, y] of [
        [-18, -6],
        [-4, 4],
        [10, 12],
      ])
        g.moveTo(x - 8, y - 4)
          .lineTo(x + 8, y + 4)
          .stroke({ width: 4, color: 0xffffff, cap: 'round' });
      if (done) {
        const lace = { width: 5, color: swatch.blue.line, cap: 'round' } as const;
        g.ellipse(-20, -30, 16, 10).stroke(lace);
        g.ellipse(14, -30, 16, 10).stroke(lace);
        g.moveTo(-6, -22).quadraticCurveTo(-14, -6, -22, -2).stroke(lace);
        g.moveTo(0, -22).quadraticCurveTo(10, -8, 18, -4).stroke(lace);
        g.circle(-3, -26, 6).fill(0xffffff).stroke({ width: 2, color: ink, alpha: 0.4 });
      } else {
        const lace = { width: 5, color: swatch.blue.line, cap: 'round' } as const;
        g.moveTo(-6, -10).quadraticCurveTo(-40, 10, -48, 36).quadraticCurveTo(-52, 50, -68, 52).stroke(lace);
        g.moveTo(6, 8).quadraticCurveTo(30, 40, 50, 56).quadraticCurveTo(60, 62, 68, 58).stroke(lace);
      }
      break;
    }
    case 'lock': {
      // A padlock: locked, the loop goes down into the body; unlocked, it springs up and swings open.
      if (done)
        g.moveTo(-26, -6)
          .lineTo(-26, -30)
          .arc(0, -30, 26, Math.PI, 0)
          .lineTo(26, -6)
          .stroke({ width: 12, color: 0x9aa4ad, cap: 'round' });
      else
        g.moveTo(-26, -6)
          .lineTo(-26, -50)
          .arc(0, -50, 26, Math.PI, 0)
          .lineTo(26, -36)
          .stroke({ width: 12, color: 0x9aa4ad, cap: 'round' });
      g.roundRect(-46, -8, 92, 70, 14)
        .fill(swatch.yellow.fill)
        .stroke({ width: 5, color: swatch.yellow.line });
      if (!done) g.circle(26, -6, 8).fill(ink);
      g.circle(0, 18, 9).fill(ink).rect(-4, 20, 8, 20).fill(ink);
      break;
    }
    case 'wrap': {
      // A present: wrapped, paper, ribbon and bow; unwrapped, a plain box with the torn paper beside it.
      if (done) {
        g.roundRect(-50, -26, 100, 84, 8)
          .fill(swatch.purple.fill)
          .stroke({ width: 5, color: swatch.purple.line });
        g.rect(-8, -26, 16, 84).fill(swatch.yellow.fill).rect(-50, 8, 100, 14).fill(swatch.yellow.fill);
        g.ellipse(-16, -36, 16, 11).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line });
        g.ellipse(16, -36, 16, 11).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line });
        g.circle(0, -32, 8).fill(swatch.yellow.line);
      } else {
        g.poly([-66, 58, -54, 30, -30, 40, -18, 26, -2, 46, 8, 58])
          .fill(swatch.purple.fill)
          .stroke({ width: 4, color: swatch.purple.line, join: 'round' });
        g.moveTo(-56, 44).quadraticCurveTo(-40, 30, -26, 50).stroke({ width: 5, color: swatch.yellow.fill });
        g.roundRect(-14, -20, 76, 70, 6).fill(wood.light).stroke({ width: 5, color: wood.line });
        g.moveTo(-14, 0).lineTo(62, 0).stroke({ width: 3, color: wood.line, alpha: 0.6 });
        g.poly([-14, -20, -28, -42, 50, -42, 62, -20]).fill(wood.fill).stroke({ width: 4, color: wood.line });
      }
      break;
    }
    case 'button': {
      // A coat: buttoned, its two sides meet down the middle; unbuttoned, they part, the buttons on one side only.
      const gap = done ? 0 : 18;
      g.poly([-56, -40, -20, -54, 0, -36, 20, -54, 56, -40, 60, 60, -60, 60])
        .fill(done ? swatch.green.fill : swatch.yellow.light)
        .stroke({ width: 5, color: swatch.green.line, join: 'round' });
      g.poly([-56, -40, -20, -54, -gap, -36, -gap, 60, -60, 60]).fill(swatch.green.fill);
      g.poly([56, -40, 20, -54, gap, -36, gap, 60, 60, 60]).fill(swatch.green.fill);
      g.poly([-56, -40, -20, -54, 0, -36, 20, -54, 56, -40, 60, 60, -60, 60]).stroke({
        width: 5,
        color: swatch.green.line,
        join: 'round',
      });
      if (!done)
        g.moveTo(-gap, -36)
          .lineTo(-gap, 60)
          .moveTo(gap, -36)
          .lineTo(gap, 60)
          .stroke({ width: 4, color: swatch.green.line });
      else g.moveTo(0, -36).lineTo(0, 60).stroke({ width: 3, color: swatch.green.line });
      for (const y of [-14, 12, 38]) {
        g.circle(done ? 0 : -gap - 10, y, 7)
          .fill(wood.fill)
          .stroke({ width: 3, color: wood.line });
        if (!done)
          g.moveTo(gap + 4, y)
            .lineTo(gap + 16, y)
            .stroke({ width: 3, color: swatch.green.line });
      }
      break;
    }
    case 'fold': {
      // A striped towel: folded, a small neat stack; unfolded, spread out flat on the floor with its fringed ends.
      g.rect(-66, 54, 132, 6).fill(wood.line);
      if (done) {
        for (let k = 0; k < 3; k++)
          g.roundRect(-38, 32 - k * 18, 76, 22, 8)
            .fill(swatch.orange.light)
            .stroke({ width: 4, color: swatch.orange.line });
        for (const x of [-26, 16]) g.rect(x, -4, 10, 58).fill({ color: swatch.orange.fill, alpha: 0.9 });
      } else {
        g.poly([-62, 50, 62, 50, 46, -10, -46, -10])
          .fill(swatch.orange.light)
          .stroke({ width: 4, color: swatch.orange.line, join: 'round' });
        // Two stripes near each end, narrowing toward the far edge like the towel.
        const k = 46 / 62;
        for (const a of [-46, -32, 22, 36])
          g.poly([a, 50, a + 10, 50, (a + 10) * k, -10, a * k, -10]).fill(swatch.orange.fill);
        for (let x = -56; x <= 56; x += 10)
          g.moveTo(x, 50)
            .lineTo(x, 58)
            .moveTo(x * 0.82, -10)
            .lineTo(x * 0.82, -18)
            .stroke({ width: 3, color: swatch.orange.line, cap: 'round' });
      }
      break;
    }
  }
  return g;
}

/**
 * Level 11's pictures, each about 140 units square and centered on (0, 0): the two opposites and the picture of the word
 * itself for light (a rock, a dark room; a feather, a lamp), short (a tall flower, a long rope; a pencil, a short flower)
 * and old (a new boot, a sprout; a worn boot, an old tree). The lamp, flowers and boots reuse nothing else's drawing.
 */
export function twoPicture(w: TwoWord, kind: 'right' | 'same', i: 0 | 1): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  const boot = (fill: typeof swatch.red, worn: boolean) => {
    g.poly([-30, -44, 10, -44, 10, 6, 52, 22, 52, 52, -30, 52])
      .fill(fill.fill)
      .stroke({ width: 5, color: fill.line, join: 'round' });
    g.rect(-30, 40, 82, 12).fill(ink);
    if (worn) {
      g.rect(-14, -16, 18, 18).fill(swatch.yellow.light).stroke({ width: 3, color: swatch.brown.line });
      g.moveTo(14, 30).lineTo(40, 32).stroke({ width: 3, color: swatch.brown.line });
    } else {
      g.moveTo(-18, -34).lineTo(2, -34).stroke({ width: 5, color: 0xffffff, alpha: 0.8 });
      for (const [x, y] of [
        [-46, -20],
        [-52, 0],
        [60, -30],
      ]) {
        g.moveTo(x - 7, y)
          .lineTo(x + 7, y)
          .stroke({ width: 3, color: swatch.yellow.fill });
        g.moveTo(x, y - 7)
          .lineTo(x, y + 7)
          .stroke({ width: 3, color: swatch.yellow.fill });
      }
    }
  };
  const key = `${w}${kind}${i}`;
  switch (key) {
    case 'lightright0':
      // A heavy rock: a big grey boulder pressing a dent into the ground.
      g.ellipse(0, 56, 60, 8).fill({ color: ink, alpha: 0.25 });
      g.poly([-62, 50, -48, -14, -10, -50, 36, -40, 62, 6, 56, 50])
        .fill(0x9a9aa8)
        .stroke({ width: 6, color: 0x6b6b7a, join: 'round' });
      g.moveTo(-20, -20).lineTo(-6, 4).lineTo(-24, 24).stroke({ width: 4, color: 0x6b6b7a });
      break;
    case 'lightright1':
      // A dark room: a night window with a small moon and a dim, shut lamp.
      g.roundRect(-60, -60, 120, 120, 14).fill(0x2b2b4a).stroke({ width: 6, color: 0x15152a });
      g.rect(-4, -60, 8, 120).fill(0x15152a);
      g.rect(-60, -6, 120, 8).fill(0x15152a);
      g.circle(-32, -34, 14).fill(0xfff3b0);
      g.circle(-26, -38, 12).fill(0x2b2b4a);
      for (const [x, y] of [
        [28, -34],
        [38, 28],
        [-34, 30],
      ])
        g.circle(x, y, 3).fill(0xffffff);
      break;
    case 'lightsame0':
      // A feather: soft and curved, with its quill.
      g.ellipse(0, -6, 26, 58).fill(swatch.blue.light).stroke({ width: 5, color: swatch.blue.line });
      g.moveTo(0, 56).lineTo(0, -52).stroke({ width: 5, color: swatch.blue.line });
      for (let y = -36; y <= 30; y += 16) {
        g.moveTo(0, y)
          .lineTo(-18, y - 10)
          .stroke({ width: 3, color: swatch.blue.line });
        g.moveTo(0, y)
          .lineTo(18, y - 10)
          .stroke({ width: 3, color: swatch.blue.line });
      }
      c.rotation = 0.5;
      break;
    case 'shortright0':
      return picture({ concept: 'stature', side: 0 });
    case 'shortright1':
      // A long rope, coiled in a wide wave from edge to edge.
      g.moveTo(-64, 18);
      g.bezierCurveTo(-40, -50, -14, 60, 8, 0).bezierCurveTo(26, -40, 46, 30, 64, -14);
      g.stroke({ width: 12, color: swatch.brown.line, cap: 'round' });
      g.moveTo(-64, 18);
      g.bezierCurveTo(-40, -50, -14, 60, 8, 0).bezierCurveTo(26, -40, 46, 30, 64, -14);
      g.stroke({ width: 7, color: swatch.brown.fill, cap: 'round' });
      break;
    case 'shortsame0':
      // A pencil worn down to a stub.
      g.roundRect(-26, -4, 52, 30, 6)
        .fill(swatch.yellow.fill)
        .stroke({ width: 5, color: swatch.yellow.line });
      g.poly([-26, 26, -26, -4, -52, 11])
        .fill(swatch.brown.light)
        .stroke({ width: 4, color: swatch.brown.line, join: 'round' });
      g.poly([-45, 14, -45, 8, -52, 11]).fill(ink);
      g.roundRect(26, -4, 18, 30, 4).fill(swatch.pink.fill).stroke({ width: 4, color: swatch.pink.line });
      break;
    case 'shortsame1':
      return picture({ concept: 'stature', side: 1 });
    case 'oldright0':
      // A new boot: shiny, with little sparkles.
      boot(swatch.red, false);
      break;
    case 'oldright1':
      // A sprout: two small leaves on a thin stem, in a mound of soil.
      g.ellipse(0, 52, 52, 14).fill(swatch.brown.fill).stroke({ width: 4, color: swatch.brown.line });
      g.moveTo(0, 46).lineTo(0, -6).stroke({ width: 7, color: swatch.green.line });
      g.ellipse(-22, -14, 22, 11).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line });
      g.ellipse(22, -22, 22, 11).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line });
      break;
    case 'oldsame0':
      // An old boot: dull, patched and scuffed.
      boot(swatch.brown, true);
      break;
    case 'oldsame1':
      // An old tree: a thick, knotted trunk and a few bare branches.
      g.poly([
        -22, 60, -12, -8, -40, -44, -28, -48, -8, -26, -4, -60, 8, -60, 10, -30, 36, -52, 46, -42, 14, -2, 24,
        60,
      ])
        .fill(swatch.brown.fill)
        .stroke({ width: 5, color: swatch.brown.line, join: 'round' });
      g.ellipse(-4, 20, 6, 10).fill(swatch.brown.line);
      break;
    default:
      // Light's lamp is the lit lamp of level 2's pair.
      return picture({ concept: 'lamp', side: 0 });
  }
  return c;
}

/** A picture of one side of a concept, about 140 units square, centered on (0, 0). */
export function picture(card: Card): Container {
  if (card.mid) return middle(card.concept as Gradable);
  if (card.two && card.two.kind !== 'ask') return twoPicture(card.two.w, card.two.kind, card.two.i);
  const c = new Container();
  if (CONCEPTS[card.concept].family === 'un') return (c.addChild(unPicture(card.concept, card.side)), c);
  const g = new Graphics();
  const side = card.side;
  switch (card.concept) {
    case 'size': {
      const bear = new Critter(CRITTERS[card.who ?? 'bear']);
      bear.alive = false;
      // Long bunny ears still fit inside the card at both sizes.
      bear.scale.set(card.who === 'bunny' ? (side === 0 ? 0.38 : 0.17) : side === 0 ? 0.48 : 0.22);
      bear.y = 60;
      c.addChild(bear);
      return c;
    }
    case 'mood': {
      const cat = new Critter(CRITTERS[card.who ?? 'cat']);
      cat.alive = false;
      cat.scale.set(0.4);
      cat.y = 58;
      cat.setMood(side === 0 ? 'happy' : 'sad');
      c.addChild(cat);
      return c;
    }
    case 'height': {
      const y = side === 0 ? -40 : 34;
      g.moveTo(0, y + 30)
        .quadraticCurveTo(10, y + 55, 0, side === 0 ? 60 : y + 40)
        .stroke({ width: 3, color: ink, alpha: 0.6 });
      g.ellipse(0, y, 26, 32)
        .fill(swatch.red.fill)
        .stroke({ width: 4, color: swatch.red.line })
        .ellipse(-8, y - 12, 6, 9)
        .fill({ color: 0xffffff, alpha: 0.6 });
      g.rect(-60, 60, 120, 6).fill(swatch.green.fill);
      const a = side === 0 ? -1 : 1;
      g.poly([46, 0 + a * 20, 58, a * -4, 34, a * -4]).fill(swatch.blue.fill);
      g.rect(42, a * -4 - (a > 0 ? 24 : 0), 8, 24).fill(swatch.blue.fill);
      break;
    }
    case 'lid':
      g.roundRect(-50, -10, 100, 64, 8).fill(wood.fill).stroke({ width: 4, color: wood.line });
      if (side === 0)
        g.poly([-50, -10, -60, -64, 40, -74, 50, -20])
          .fill(wood.light)
          .stroke({ width: 4, color: wood.line, join: 'round' })
          .ellipse(0, -10, 44, 8)
          .fill(0x6b4a2b);
      else g.roundRect(-56, -26, 112, 22, 8).fill(wood.light).stroke({ width: 4, color: wood.line });
      break;
    case 'cup':
      g.moveTo(-36, -50)
        .lineTo(36, -50)
        .lineTo(28, 56)
        .lineTo(-28, 56)
        .closePath()
        .fill({ color: 0xdff3ff, alpha: 0.6 })
        .stroke({ width: 5, color: swatch.blue.line });
      if (side === 0)
        g.moveTo(-33, -30)
          .lineTo(33, -30)
          .lineTo(28, 54)
          .lineTo(-28, 54)
          .closePath()
          .fill(swatch.orange.fill);
      break;
    case 'temp':
      if (side === 0) {
        g.roundRect(-36, -14, 64, 64, 12).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
        g.moveTo(28, 0).bezierCurveTo(56, 0, 56, 34, 28, 34).stroke({ width: 8, color: swatch.red.line });
        for (const x of [-20, -4, 12])
          g.moveTo(x, -22)
            .quadraticCurveTo(x + 10, -40, x, -58)
            .stroke({ width: 5, color: 0xb9c6d1, cap: 'round' });
      } else {
        g.roundRect(-40, -30, 80, 80, 14)
          .fill({ color: swatch.blue.light, alpha: 0.9 })
          .stroke({ width: 5, color: swatch.blue.fill });
        g.moveTo(-24, -16).lineTo(-6, -16).stroke({ width: 5, color: 0xffffff, cap: 'round' });
        for (const [x, y] of [
          [-50, -40],
          [48, -46],
          [52, 30],
        ])
          g.poly(starPoints(9, 3).map((n, i) => n + (i % 2 ? y : x)))
            .fill(0xffffff)
            .stroke({ width: 2, color: swatch.blue.fill });
      }
      break;
    case 'sky':
      g.roundRect(-64, -64, 128, 128, 18).fill(side === 0 ? 0x8fd3f7 : 0x2b2f63);
      if (side === 0)
        g.circle(20, -14, 26).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line });
      else {
        g.circle(18, -16, 24).fill(swatch.yellow.light).circle(30, -24, 20).fill(0x2b2f63);
        for (const [x, y] of [
          [-36, -30],
          [-20, 24],
          [30, 34],
        ])
          g.poly(starPoints(8, 3).map((n, i) => n + (i % 2 ? y : x))).fill(swatch.yellow.fill);
      }
      break;
    case 'stature': {
      const top = side === 0 ? -52 : 14;
      g.rect(-64, 58, 128, 6).fill(swatch.green.fill);
      g.moveTo(0, 58).lineTo(0, top).stroke({ width: 7, color: swatch.green.line });
      g.ellipse(-14, (top + 58) / 2, 16, 7).fill(swatch.green.fill);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        g.circle(Math.cos(angle) * 15, top + Math.sin(angle) * 15, 12).fill(swatch.purple.fill);
      }
      g.circle(0, top, 10).fill(swatch.yellow.fill);
      break;
    }
    case 'lamp':
      g.moveTo(0, 0).lineTo(0, 52).stroke({ width: 8, color: wood.line });
      g.roundRect(-34, 48, 68, 12, 6).fill(wood.fill).stroke({ width: 3, color: wood.line });
      g.poly([-28, -46, 28, -46, 46, 4, -46, 4])
        .fill(side === 0 ? swatch.yellow.light : swatch.blue.light)
        .stroke({ width: 4, color: swatch.blue.line, join: 'round' });
      if (side === 0) {
        for (const [x, y] of [
          [-58, -34],
          [58, -34],
          [0, -66],
        ])
          g.moveTo(x, y)
            .lineTo(x * 1.2, y - 10)
            .stroke({ width: 5, color: swatch.yellow.line, cap: 'round' });
        g.circle(0, 9, 8).fill(swatch.yellow.fill);
      }
      break;
    case 'wake': {
      const cat = new Critter(CRITTERS.cat);
      cat.alive = false;
      cat.scale.set(0.4);
      cat.y = 58;
      cat.setMood(side === 0 ? 'calm' : 'sleepy');
      c.addChild(cat);
      if (side === 1) {
        // Code-drawn sleep marks; the closed eyes carry the answer without reading.
        for (const [x, y, r] of [
          [30, -48, 9],
          [48, -66, 7],
        ])
          g.moveTo(x - r, y - r)
            .lineTo(x + r, y - r)
            .lineTo(x - r, y + r)
            .lineTo(x + r, y + r)
            .stroke({ width: 3, color: swatch.blue.line, cap: 'round', join: 'round' });
      }
      break;
    }
    case 'basket':
      // The same basket and ball in each picture: only the ball's position changes.
      g.ellipse(-20, 0, 32, 12).fill(wood.line);
      g.circle(side === 0 ? -20 : 52, side === 0 ? 0 : 39, 18)
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line });
      g.poly([-54, 0, 14, 0, 6, 60, -46, 60])
        .fill(wood.fill)
        .stroke({ width: 4, color: wood.line, join: 'round' });
      for (const y of [16, 32, 48]) g.moveTo(-48, y).lineTo(8, y).stroke({ width: 3, color: wood.line });
      for (const x of [-34, -18, -2]) g.moveTo(x, 5).lineTo(x, 57).stroke({ width: 3, color: wood.line });
      g.moveTo(-52, 0).quadraticCurveTo(-20, 13, 12, 0).stroke({ width: 4, color: wood.light });
      break;
    case 'sponge': {
      // The same sponge: wet is blue and dripping, dry is pale and crumbly.
      g.roundRect(-52, -30, 104, 62, 14)
        .fill(side === 0 ? swatch.blue.light : swatch.yellow.light)
        .stroke({ width: 5, color: side === 0 ? swatch.blue.fill : swatch.yellow.line });
      for (const [x, y] of [
        [-30, -10],
        [-6, 8],
        [20, -12],
        [32, 14],
        [-24, 16],
      ])
        g.circle(x, y, 6).fill({ color: side === 0 ? swatch.blue.fill : swatch.yellow.line, alpha: 0.5 });
      if (side === 0)
        for (const [x, y] of [
          [-28, 50],
          [4, 58],
          [34, 48],
        ])
          g.moveTo(x, y - 14)
            .quadraticCurveTo(x - 9, y + 4, x, y + 8)
            .quadraticCurveTo(x + 9, y + 4, x, y - 14)
            .fill(swatch.blue.fill);
      else
        for (const x of [-30, 0, 30])
          g.moveTo(x - 6, 52)
            .lineTo(x + 6, 52)
            .stroke({ width: 3, color: swatch.yellow.line, alpha: 0.5, cap: 'round' });
      break;
    }
    case 'plate':
      g.circle(0, 4, 56)
        .fill(0xffffff)
        .stroke({ width: 5, color: swatch.blue.line })
        .circle(0, 4, 36)
        .stroke({ width: 3, color: swatch.blue.light });
      if (side === 0)
        for (const [x, y, r] of [
          [-30, -34, 5],
          [34, -26, 7],
          [38, 26, 5],
        ])
          g.poly(starPoints(r * 2, r * 0.8).map((n, i) => n + (i % 2 ? y : x))).fill(swatch.yellow.fill);
      else
        for (const [x, y, r] of [
          [-18, -8, 14],
          [14, 14, 18],
          [20, -20, 9],
          [-10, 28, 8],
        ])
          g.circle(x, y, r)
            .fill(wood.line)
            .circle(x + r * 0.3, y - r * 0.3, r * 0.3)
            .fill(wood.fill);
      break;
    case 'book': {
      // The same book on its side: only the thickness of its pages changes.
      const h = side === 0 ? 78 : 22;
      g.roundRect(-58, 30 - h, 116, h, 6)
        .fill(swatch.purple.fill)
        .stroke({ width: 4, color: swatch.purple.line });
      g.rect(-52, 34 - h, 104, Math.max(6, h - 10))
        .fill(0xffffff)
        .stroke({ width: 2, color: swatch.purple.line });
      g.rect(-64, 30, 128, 6).fill(swatch.green.fill);
      break;
    }
    case 'ball': {
      // The house stays put; the ball sits close to its door or far along the path.
      g.rect(-60, 60, 120, 6).fill(swatch.green.fill);
      g.rect(-60, -12, 40, 50).fill(swatch.orange.light).stroke({ width: 4, color: swatch.orange.line });
      g.poly([-66, -12, -40, -40, -14, -12])
        .fill(swatch.red.fill)
        .stroke({ width: 4, color: swatch.red.line, join: 'round' });
      g.rect(-46, 12, 12, 26).fill(wood.fill);
      const x = side === 0 ? -4 : 50;
      g.circle(x, 42, 14).fill(swatch.blue.fill).stroke({ width: 3, color: swatch.blue.line });
      if (side === 1) for (const dx of [-8, 12, 32]) g.circle(dx, 50, 3).fill(swatch.green.line);
      break;
    }
    case 'speed':
      if (side === 0) {
        const bunny = new Critter(CRITTERS.bunny);
        bunny.alive = false;
        bunny.scale.set(0.34);
        bunny.position.set(10, 56);
        c.addChild(bunny);
        for (const y of [-10, 10, 30])
          g.moveTo(-70, y).lineTo(-36, y).stroke({ width: 5, color: swatch.blue.fill, cap: 'round' });
      } else {
        g.ellipse(0, 36, 46, 12).fill(swatch.green.light).stroke({ width: 4, color: swatch.green.line });
        g.circle(4, 8, 30).fill(swatch.orange.light).stroke({ width: 4, color: swatch.orange.line });
        g.moveTo(4, 8)
          .arc(4, 8, 14, 0, Math.PI * 1.5)
          .stroke({ width: 4, color: swatch.orange.line });
        g.moveTo(-40, 30)
          .lineTo(-52, 0)
          .moveTo(-42, 30)
          .lineTo(-36, 0)
          .stroke({ width: 3, color: swatch.green.line })
          .circle(-52, 0, 4)
          .circle(-36, 0, 4)
          .fill(ink);
      }
      break;
  }
  c.addChild(g);
  return c;
}
