import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import { puffs } from '../../art/shapes';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { chipPhrase, type Chip, type Spot } from './logic';

/** Photo Safari's drawing for the meadow game (levels 1–15 and Is it true?/Frame), imported only by `game.ts`. */

const PAPER = 0xffffff;
const PAPER_EDGE = 0xd6dde4;
const PHOTO_SKY = 0xbfe6fb;
const POND = 0x7cc4f2;
const POND_EDGE = 0x5aa9e0;
const ROCK = 0xb9b2a6;
const ROCK_EDGE = 0x8c857a;
const BUTTON_FILL = 0xe6f5ff;
const BUTTON_EDGE = 0x527da0;
const INK = 0x34475a;
const GLOW = { color: 0xfff3a0, alpha: 0.85 };

/** Small pictures shared by the word cards and the Tell bubble. */
export function chipIcon(chip: Chip): Container {
  const c = new Container();
  const g = new Graphics();
  const blue = swatch.blue.line;
  if (chip.kind === 'spot') {
    if (chip.value === 'tree') {
      g.roundRect(-5, -22, 10, 48, 3).fill(wood.fill);
      puffs(
        g,
        [
          [-16, -24, 18],
          [2, -35, 22],
          [21, -23, 17],
        ],
        swatch.green.fill,
        swatch.green.line,
        3,
      );
    } else if (chip.value === 'bush')
      puffs(
        g,
        [
          [-22, 4, 18],
          [0, -5, 24],
          [22, 4, 18],
        ],
        swatch.green.fill,
        swatch.green.line,
        3,
      );
    else if (chip.value === 'rock')
      g.poly([-34, 22, -22, -14, 12, -23, 34, 22]).fill(ROCK).stroke({ width: 3, color: ROCK_EDGE });
    else g.ellipse(0, 0, 36, 21).fill(swatch.blue.fill).stroke({ width: 3, color: blue });
  } else if (chip.value === 'eating') {
    const apple = prop('apple', 'red');
    apple.scale.set(0.5);
    apple.y = 20;
    c.addChild(apple);
  } else if (chip.value === 'jumping') {
    g.moveTo(-32, 18).quadraticCurveTo(0, -48, 32, 18).stroke({ width: 6, color: blue });
    g.moveTo(0, 10)
      .lineTo(0, -34)
      .stroke({ width: 6, color: blue })
      .poly([-12, -20, 0, -40, 12, -20])
      .fill(blue);
  } else if (chip.value === 'waving') {
    g.moveTo(0, 25).lineTo(0, -8).stroke({ width: 16, color: swatch.orange.fill, cap: 'round' });
    for (let i = -2; i <= 2; i++)
      g.moveTo(i * 7, -6)
        .lineTo(i * 10, -28 + Math.abs(i) * 5)
        .stroke({ width: 6, color: swatch.orange.line, cap: 'round' });
    g.circle(0, -4, 16).fill(swatch.orange.fill);
  } else if (chip.value === 'sleeping') {
    g.circle(-8, -7, 25).fill(0xffd866).circle(3, -16, 22).fill(0xffffff);
    const z = label('z', 27, blue);
    z.position.set(23, 10);
    c.addChild(z);
  } else {
    const note = label('♪', 62, swatch.purple.line);
    note.y = -4;
    c.addChild(note);
  }
  c.addChild(g);
  c.eventMode = 'none';
  return c;
}

/** A thumbs-up hand (rotate it for thumbs-down). */
export function thumbIcon(sw: { fill: number; line: number }): Graphics {
  const g = new Graphics()
    .roundRect(-24, -44, 22, 46, 11)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line })
    .roundRect(-28, -8, 56, 48, 14)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line });
  // Curled fingers: three creases across the fist.
  for (const y of [4, 16, 28])
    g.moveTo(6, y).lineTo(26, y).stroke({ width: 3, color: sw.line, cap: 'round' });
  return g;
}

export function cameraIcon(): Graphics {
  return new Graphics()
    .roundRect(-34, -22, 68, 44, 8)
    .fill(0x5a5a6e)
    .roundRect(-20, -30, 22, 12, 3)
    .fill(0x5a5a6e)
    .circle(2, 0, 15)
    .fill(0x7cc4f2)
    .stroke({ width: 4, color: 0x2b2b3a });
}

/** A word card in the Tell and Mystery Friend trays: a picture over its word. */
export class WordCard extends Container {
  readonly plate = new Graphics();
  readonly glow = new Graphics().roundRect(-76, -66, 152, 132, 18).fill(GLOW);
  selected = false;
  /** Mystery Friend: the friend's answer once asked; the card greys and wears a thumb. */
  answered: boolean | null = null;
  private thumb: Graphics | null = null;
  constructor(
    readonly chip: Chip,
    tap: () => void,
  ) {
    super();
    this.glow.visible = false;
    this.glow.eventMode = 'none';
    const icon = chipIcon(chip);
    icon.y = -16;
    const word = label(chipPhrase([chip]), 22, INK);
    word.y = 37;
    this.addChild(this.glow, this.plate, icon, word);
    this.hitArea = new Rectangle(-75, -65, 150, 130);
    onTap(this, tap);
    this.draw();
  }
  draw() {
    const asked = this.answered !== null;
    this.plate
      .clear()
      .roundRect(-70, -60, 140, 120, 16)
      .fill(asked ? 0xe3e6ea : this.selected ? 0xd5efff : 0xffffff)
      .stroke({ width: this.selected ? 6 : 3, color: this.selected ? 0xffffff : 0x7d9db4 });
    if (asked && !this.thumb) {
      const up = this.answered === true;
      this.thumb = thumbIcon(up ? swatch.green : swatch.orange);
      this.thumb.scale.set(0.42);
      if (!up) this.thumb.rotation = Math.PI;
      this.thumb.position.set(48, -38);
      this.thumb.eventMode = 'none';
      this.addChild(this.thumb);
    }
  }
}

/** The star over the friend a Tell round asks about. */
export function wantedStar(): Graphics {
  return new Graphics()
    .poly([0, -22, 6, -6, 22, 0, 6, 6, 0, 22, -6, 6, -22, 0, -6, -6])
    .fill(0xffce45)
    .stroke({ width: 2, color: 0xb77b10 });
}

/** What changed?'s camera button: a blue plate with a big camera. */
export function cameraButtonArt(): Container[] {
  const plate = new Graphics()
    .roundRect(-75, -58, 150, 116, 22)
    .fill(BUTTON_FILL)
    .stroke({ width: 5, color: BUTTON_EDGE });
  const cam = cameraIcon();
  cam.scale.set(1.3);
  return [plate, cam];
}

/** A thumbs-up or thumbs-down button's glow (hidden until a hint) and face. */
export function thumbButtonArt(up: boolean): { glow: Graphics; face: Container[] } {
  const glow = new Graphics().roundRect(-80, -66, 160, 132, 22).fill(GLOW);
  glow.visible = false;
  glow.eventMode = 'none';
  const plate = new Graphics()
    .roundRect(-72, -58, 144, 116, 20)
    .fill(0xffffff)
    .stroke({ width: 5, color: up ? swatch.green.line : swatch.orange.line });
  const hand = thumbIcon(up ? swatch.green : swatch.orange);
  if (!up) hand.rotation = Math.PI;
  return { glow, face: [plate, hand] };
}

/** The Tell round's viewfinder: four white corners around the friend being described. */
export function drawViewfinder(g: Graphics) {
  for (const x of [-110, 110])
    for (const y of [-125, 125]) {
      g.moveTo(x, y - Math.sign(y) * 30)
        .lineTo(x, y)
        .lineTo(x - Math.sign(x) * 30, y)
        .stroke({ width: 6, color: 0xffffff });
    }
}

/** The Tell button's speech bubble, camera and word; the chosen pictures go in below them. */
export function tellButtonArt(): Container[] {
  const bubble = new Graphics()
    .roundRect(-85, -65, 170, 130, 26)
    .fill(BUTTON_FILL)
    .stroke({ width: 5, color: BUTTON_EDGE });
  const cam = cameraIcon();
  cam.position.set(-40, -22);
  cam.scale.set(0.7);
  const text = label('Tell', 27, INK);
  text.position.set(22, -22);
  return [bubble, cam, text];
}

/** The visiting friend's thought bubble, its two trailing dots ending by the friend's head. */
export function thoughtBubble(top: number, height: number): Graphics {
  return new Graphics()
    .roundRect(-190, top, 150, height, 24)
    .fill(0xffffff)
    .circle(-46, -51, 10)
    .fill(0xffffff)
    .circle(-27, -33, 6)
    .fill(0xffffff);
}

/** Mystery Friend's secret photo, face down: a polaroid back with a question mark. */
export function secretBackArt(): Container[] {
  const back = new Graphics().roundRect(-38, -46, 76, 92, 6).fill(0xf3efe6).stroke({ width: 3, color: ROCK });
  return [back, label('?', 52, BUTTON_EDGE)];
}

/** The secret photo turned over: a small polaroid frame around a 64-unit picture. */
export function secretFrontFrame(): Graphics {
  return new Graphics()
    .roundRect(-38, -46, 76, 92, 6)
    .fill(PAPER)
    .stroke({ width: 3, color: PAPER_EDGE })
    .rect(-32, -40, 64, 64)
    .fill(PHOTO_SKY);
}

/** An album photo's paper and sky, around a 120-unit picture placed 10 units above centre. */
export function photoCardArt(): Graphics[] {
  const frame = new Graphics()
    .roundRect(-80, -90, 160, 190, 8)
    .fill(PAPER)
    .stroke({ width: 4, color: PAPER_EDGE });
  const bg = new Graphics().rect(-66, -76, 132, 132).fill(PHOTO_SKY);
  return [frame, bg];
}

/** The paper around the pinned-up meadow photo. */
export function pinnedFrame(w: number, h: number): Graphics {
  return new Graphics()
    .roundRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 10)
    .fill(PAPER)
    .stroke({ width: 4, color: PAPER_EDGE });
}

/** The puff a friend hides in while What changed? changes one of them. */
export function hidingPuff(): Graphics {
  return puffs(
    new Graphics(),
    [
      [-45, -50, 48],
      [10, -80, 58],
      [52, -45, 46],
    ],
    PAPER,
    PAPER_EDGE,
    4,
  );
}

/** The pale panel the album opens onto at the end: three photos a row. */
export function albumPanel(v: View, photos: number): Graphics {
  return new Graphics()
    .roundRect(v.w / 2 - 320, v.h * 0.32 - 130, 640, Math.ceil(photos / 3) * 220 + 60, 30)
    .fill({ color: 0xffffff, alpha: 0.75 });
}

/**
 * The four places: a tree to stand under, a rock and the back of the pond behind the animals,
 * and a bush and the pond's near edge in front of them. `at` gives a place's x, `show` whether it is drawn,
 * `extent` the rock's half-width and `pondExtent` the pond's.
 */
export function drawPlaces(
  back: Graphics,
  front: Graphics,
  y: number,
  at: (s: Spot) => number,
  show: (s: Spot) => boolean | undefined,
  extent: number,
  pondExtent: number,
) {
  // Tree: trunk and canopy, high enough to stand under.
  if (show('tree')) {
    back
      .roundRect(at('tree') - 70, y - 250, 36, 250, 10)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line });
    puffs(
      back,
      [
        [at('tree') - 90, y - 270, 70],
        [at('tree') - 20, y - 300, 80],
        [at('tree') + 60, y - 265, 66],
      ],
      swatch.green.fill,
      swatch.green.line,
      6,
    );
  }
  if (show('rock'))
    back
      .moveTo(at('rock') - extent, y + 4)
      .bezierCurveTo(at('rock') - extent, y - 90, at('rock') + extent, y - 90, at('rock') + extent, y + 4)
      .closePath()
      .fill(ROCK)
      .stroke({ width: 5, color: ROCK_EDGE });
  // Pond, back half.
  if (show('pond'))
    back
      .ellipse(at('pond'), y + 20, pondExtent, 34)
      .fill(POND)
      .stroke({ width: 5, color: POND_EDGE });
  // Low enough that a face still peeks over the top.
  if (show('bush'))
    puffs(
      front,
      [
        [at('bush') - 62, y + 2, 38],
        [at('bush'), y - 12, 43],
        [at('bush') + 62, y + 2, 38],
      ],
      0x7cc463,
      0x4a9a35,
      6,
    );
  // The pond's near edge covers a swimmer's legs.
  if (show('pond'))
    front
      .moveTo(at('pond') - pondExtent, y + 20)
      .bezierCurveTo(
        at('pond') - pondExtent,
        y + 70,
        at('pond') + pondExtent,
        y + 70,
        at('pond') + pondExtent,
        y + 20,
      )
      .closePath()
      .fill(POND)
      .stroke({ width: 5, color: POND_EDGE });
}
