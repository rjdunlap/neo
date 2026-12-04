import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { paperCircle } from '../../art/paper';
import { label } from '../../ui/text';
import { hourOf, visitFit, type Visit } from './logic';
import { R, START_CARD, STRIP } from './layout';

// Clock Tower's drawing, imported only by `game.ts` so it stays in the lazy chunk; what the listing also draws
// (`miniClock`) stays in `common.ts`.

/** A cream card with a wooden edge, centred on the origin: the request sign, the comparison, the model, the cards. */
export function signCard(w: number, h: number, radius: number, edge: number): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, radius)
    .fill(cream)
    .stroke({ width: edge, color: wood.line });
}

/** Little pictures of the day, for reading the clock. */
export function eventArt(id: string): Graphics {
  const g = new Graphics();
  if (id === 'breakfast') {
    g.moveTo(-36, -4)
      .quadraticCurveTo(0, 44, 36, -4)
      .closePath()
      .fill(swatch.blue.fill)
      .stroke({ width: 4, color: swatch.blue.line });
    g.ellipse(0, -6, 34, 8).fill(swatch.yellow.light);
    g.moveTo(20, -10).lineTo(40, -36).stroke({ width: 6, color: swatch.white.line, cap: 'round' });
  } else if (id === 'school') {
    g.rect(-34, -10, 68, 44).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
    g.poly([-42, -10, 0, -40, 42, -10]).fill(swatch.red.line);
    g.rect(-8, 12, 16, 22).fill(wood.fill).circle(0, -18, 7).fill(0xffffff).stroke({ width: 2, color: ink });
  } else if (id === 'lunch') {
    g.poly([-38, 20, 0, -30, 38, 20])
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line, join: 'round' });
    g.moveTo(-28, 8)
      .lineTo(28, 8)
      .stroke({ width: 6, color: swatch.green.fill })
      .moveTo(-22, 0)
      .lineTo(22, 0)
      .stroke({ width: 5, color: swatch.red.fill });
  } else if (id === 'park') {
    g.moveTo(-30, 34)
      .lineTo(-30, -26)
      .lineTo(30, 34)
      .stroke({ width: 6, color: swatch.orange.line, cap: 'round', join: 'round' });
    g.moveTo(-30, -26).lineTo(-12, -26).lineTo(-12, 34).stroke({ width: 5, color: swatch.orange.fill });
    g.circle(26, -16, 12).fill(swatch.pink.fill).stroke({ width: 3, color: swatch.pink.line });
  } else if (id === 'bath') {
    g.roundRect(-40, -4, 80, 34, 14).fill(0xffffff).stroke({ width: 4, color: swatch.blue.line });
    for (const [x, y, r] of [
      [-20, -10, 10],
      [0, -18, 12],
      [20, -8, 9],
      [12, -30, 6],
    ])
      g.circle(x, y, r)
        .fill({ color: swatch.blue.light, alpha: 0.9 })
        .stroke({ width: 2, color: swatch.blue.fill });
  } else {
    g.roundRect(-40, 4, 80, 24, 8).fill(swatch.purple.fill).stroke({ width: 4, color: swatch.purple.line });
    g.roundRect(-40, -8, 26, 16, 6).fill(0xffffff);
    g.circle(22, -26, 14).fill(swatch.yellow.fill).circle(28, -30, 12).fill(swatch.purple.light);
  }
  return g;
}

/** The bell she rings to check the time. */
export function bellArt(): Graphics {
  const g = new Graphics();
  g.poly([-26, 14, -20, -14, 0, -26, 20, -14, 26, 14])
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
  g.roundRect(-32, 12, 64, 10, 5).fill(swatch.yellow.line).circle(0, 28, 7).fill(swatch.yellow.line);
  return g;
}

/** The picker's two stepper faces: a bar, with a second bar across it for plus. */
export function stepArt(plus: boolean): Graphics {
  const g = new Graphics().roundRect(-24, -5, 48, 10, 5).fill(swatch.blue.line);
  if (plus) g.roundRect(-5, -24, 10, 48, 5).fill(swatch.blue.line);
  return g;
}

/** The big face's dial: paper rings, minute ticks, the hours, and on the fives level the minutes just outside the rim. */
export function drawDial(face: Container, fives: boolean) {
  // Paper rings with a barely-there wobble, so the rim stays round around the ticks and numbers.
  const g = new Graphics();
  paperCircle(g, 0, 0, R + 18, wood.line, { amp: 0.6, seed: 1 });
  paperCircle(g, 0, 0, R + 8, wood.fill, { amp: 0.5, seed: 2, noShadow: true });
  paperCircle(g, 0, 0, R, cream, { amp: 0.4, seed: 3, noShadow: true });
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2;
    const inner = m % 5 ? R - 12 : R - 24;
    g.moveTo(Math.sin(a) * inner, -Math.cos(a) * inner)
      .lineTo(Math.sin(a) * (R - 4), -Math.cos(a) * (R - 4))
      .stroke({ width: m % 5 ? 2 : 5, color: ink, alpha: m % 5 ? 0.4 : 0.8 });
  }
  face.addChild(g);
  if (fives) {
    // Counting by fives: small helper numbers just outside the rim.
    for (let m = 5; m <= 60; m += 5) {
      const a = (m / 60) * Math.PI * 2;
      const n = label(String(m % 60), 24, ink);
      n.alpha = 0.6;
      n.position.set(Math.sin(a) * (R + 40), -Math.cos(a) * (R + 40));
      face.addChild(n);
    }
  }
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const n = label(String(h), 38, ink);
    n.position.set(Math.sin(a) * (R - 56), -Math.cos(a) * (R - 56));
    face.addChild(n);
  }
}

/** The little tower around the face (centre `cx`, `cy` at scale `s`), running off the bottom of a view `viewH` tall. */
export function drawTower(g: Graphics, cx: number, cy: number, s: number, viewH: number) {
  g.clear()
    .roundRect(cx - (R + 50) * s, cy - (R + 60) * s, (2 * R + 100) * s, viewH - (cy - (R + 60) * s) + 40, 30)
    .fill(0xe8dcc8)
    .stroke({ width: 6, color: wood.line });
  g.poly([cx - (R + 70) * s, cy - (R + 56) * s, cx, cy - (R + 150) * s, cx + (R + 70) * s, cy - (R + 56) * s])
    .fill(swatch.red.fill)
    .stroke({ width: 6, color: swatch.red.line, join: 'round' });
}

/** A length and shape key, so color is never the only cue for choosing a hand. */
export function drawHandKey(into: Container) {
  const key = new Graphics()
    .moveTo(-90, 0)
    .lineTo(-35, 0)
    .stroke({ width: 10, color: swatch.blue.line, cap: 'round' })
    .circle(-35, 0, 10)
    .fill(swatch.blue.line);
  key
    .moveTo(-90, 44)
    .lineTo(0, 44)
    .stroke({ width: 7, color: swatch.red.line, cap: 'round' })
    .poly([-10, 44, 0, 34, 10, 44, 0, 54])
    .fill(swatch.red.line);
  const short = label('Short: middle', 26, ink);
  short.position.set(62, 0);
  const long = label('Long: edge', 26, ink);
  long.position.set(78, 44);
  into.addChild(key, short, long);
}

/** The "+30 min" badge on the half-hour-later request sign. */
export function drawDurationBadge(into: Container) {
  into.addChild(
    new Graphics()
      .roundRect(-48, -20, 96, 40, 12)
      .fill(swatch.yellow.light)
      .stroke({ width: 3, color: swatch.yellow.line }),
    label('+30 min', 20, ink),
  );
}

/** The arrow from the interval level's start clock to its end clock. */
export function intervalArrow(): Graphics {
  return new Graphics()
    .moveTo(-14, -120)
    .lineTo(14, -120)
    .stroke({ width: 6, color: wood.line, cap: 'round' })
    .poly([14, -132, 28, -120, 14, -108])
    .fill(wood.line);
}

/** The half-hour toggle's back: yellow and thicker when on. */
export function paintHalfToggle(g: Graphics, on: boolean) {
  g.clear()
    .roundRect(-170, -50, 340, 100, 24)
    .fill(on ? swatch.yellow.light : cream)
    .stroke({ width: on ? 6 : 4, color: on ? swatch.yellow.line : wood.line });
}

/** A start card's back: outlined in yellow once chosen. */
export function paintStartCard(g: Graphics, picked: boolean) {
  const { w, h } = START_CARD;
  g.clear()
    .roundRect(-w / 2, -h / 2, w, h, 20)
    .fill(picked ? swatch.yellow.light : cream)
    .stroke({ width: picked ? 7 : 4, color: picked ? swatch.yellow.line : wood.line });
}

/**
 * Level 11's time strip: an hour ruler from an hour before the free time to an hour after it, the free time as a green
 * band, and (once she chooses) the visit as a block above it, green where it fits inside and orange where it hangs outside.
 * `art` stays in `strip`; the hour numbers are rebuilt.
 */
export function drawTimeStrip(strip: Container, art: Graphics, visit: Visit, start?: number) {
  for (const n of strip.removeChildren()) if (n !== art) n.destroy();
  strip.addChild(art);
  const from = Math.floor((visit.open - 45) / 60) * 60;
  const to = Math.ceil((visit.close + 45) / 60) * 60;
  const { w, h } = STRIP;
  const span = w - 40;
  const x = (t: number) => -span / 2 + ((t - from) / (to - from)) * span;
  const g = art.clear();
  g.roundRect(-w / 2, -h / 2, w, h, 16)
    .fill({ color: cream, alpha: 0.92 })
    .stroke({ width: 3, color: wood.line });
  // The free time.
  g.roundRect(x(visit.open), 4, x(visit.close) - x(visit.open), 22, 8)
    .fill(swatch.green.light)
    .stroke({ width: 3, color: swatch.green.line });
  for (let t = from; t <= to; t += 15) {
    const major = t % 60 === 0;
    g.moveTo(x(t), major ? 26 : 30)
      .lineTo(x(t), 38)
      .stroke({ width: major ? 3 : 2, color: ink, alpha: major ? 0.8 : 0.35 });
    if (major) {
      const n = label(String(hourOf(t % 720)), 18, ink);
      n.position.set(x(t), -24);
      strip.addChild(n);
    }
  }
  if (start === undefined) return;
  // The visit she chose, above the band.
  const fits = visitFit(visit, start) === 'fits';
  const color = fits ? swatch.yellow : swatch.orange;
  g.roundRect(x(start), -14, x(start + visit.length) - x(start), 16, 6)
    .fill(fits ? color.fill : color.light)
    .stroke({ width: 3, color: color.line });
}

/** One clock hand from the centre at `angle`: the long hand ends in a diamond, the short one in a dot; thicker while lifted. */
export function drawHand(
  g: Graphics,
  angle: number,
  len: number,
  width: number,
  color: number,
  lifted: boolean,
  tip: 'diamond' | 'dot',
) {
  const x = Math.sin(angle) * len,
    y = -Math.cos(angle) * len;
  g.clear()
    .moveTo(0, 0)
    .lineTo(x, y)
    .stroke({ width: lifted ? width + 6 : width, color, cap: 'round' });
  if (tip === 'diamond') g.poly([x - 12, y, x, y - 12, x + 12, y, x, y + 12]).fill(color);
  else g.circle(x, y, width * 0.9).fill(color);
}

/** A see-through yellow hand showing where a hand should go. */
export function ghostHand(g: Graphics, angle: number, len: number, width: number) {
  g.moveTo(0, 0)
    .lineTo(Math.sin(angle) * len, -Math.cos(angle) * len)
    .stroke({ width, color: swatch.yellow.fill, alpha: 0.55, cap: 'round' });
}

/** The fives hint: a yellow arc around the rim from 12 to `minutes`, ending in a dot. */
export function fivesArc(g: Graphics, minutes: number) {
  const end = (minutes / 60) * Math.PI * 2;
  g.arc(0, 0, R + 13, -Math.PI / 2, end - Math.PI / 2).stroke({
    width: 7,
    color: swatch.yellow.line,
    cap: 'round',
  });
  g.circle(Math.sin(end) * (R + 13), -Math.cos(end) * (R + 13), 9)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line });
}

/** The half-hour example: a yellow arc from minute `from` around `minutes` more, a blue dot at its start. */
export function spanArc(g: Graphics, from: number, minutes: number) {
  const start = (from / 60) * Math.PI * 2 - Math.PI / 2;
  const end = start + (minutes / 60) * Math.PI * 2;
  g.arc(0, 0, R + 13, start, end).stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
  g.circle(Math.cos(start) * (R + 13), Math.sin(start) * (R + 13), 6)
    .fill(swatch.blue.light)
    .stroke({ width: 3, color: swatch.blue.line });
  g.circle(Math.cos(end) * (R + 13), Math.sin(end) * (R + 13), 9)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line });
}

/** A pulsing yellow outline around a control or card to choose, `w` by `h` centred on `x`, `y`. */
export function glowAround(g: Graphics, x: number, y: number, w: number, h: number, width: number) {
  g.roundRect(x - w / 2, y - h / 2, w, h, 26).stroke({ width, color: swatch.yellow.fill });
}

/** The comparison's small hour hand, `hour` in sixtieths of a turn. */
export function drawExampleHand(g: Graphics, hour: number) {
  const a = (hour / 60) * Math.PI * 2;
  g.clear()
    .moveTo(0, 0)
    .lineTo(Math.sin(a) * 22, -Math.cos(a) * 22)
    .stroke({ width: 5, color: swatch.blue.line, cap: 'round' });
}

/** The comparison's "after" dial with only its long hand; the moving hour hand goes on top of it. */
export function exampleDial(minute: number): Graphics {
  // A separate dial avoids changing the icon/sticker's stable drawing helper.
  const face = new Graphics().circle(0, 0, 50).fill(wood.line).circle(0, 0, 42).fill(cream);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    face.circle(Math.sin(a) * 34, -Math.cos(a) * 34, 2).fill(ink);
  }
  const ma = (minute / 60) * Math.PI * 2;
  face
    .moveTo(0, 0)
    .lineTo(Math.sin(ma) * 34, -Math.cos(ma) * 34)
    .stroke({ width: 3, color: swatch.red.line, cap: 'round' });
  return face;
}
