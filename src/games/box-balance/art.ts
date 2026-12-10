import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { drawBoxLook, drawPlank, line, type BoxLook } from '../seesaw-balance/common';
import { LETTERS } from './logic';

// Box Balance's drawings: Seesaw Balance's box looks and plank, a block, a found tag, the jetty and the icon.

/** Each letter its own box shape and colour: A a paper parcel, B a slatted crate, C an orange hatbox, D a blue tin. */
const LOOKS: readonly (BoxLook | 'tin')[] = ['parcel', 'crate', 'hatbox', 'tin'];

/** D's round, lidded blue tin standing on y = 0 (96 × 96): a body with two rolled rims under a wider lid and its knob. */
function drawTin(g: Graphics): Graphics {
  const sw = swatch.blue;
  return g
    .roundRect(-44, -82, 88, 82, 14)
    .fill(sw.fill)
    .stroke(line(sw.line, 6))
    .moveTo(-44, -20)
    .lineTo(44, -20)
    .stroke(line(sw.line, 4))
    .roundRect(-50, -96, 100, 22, 11)
    .fill(sw.light)
    .stroke(line(sw.line, 6))
    .roundRect(-12, -106, 24, 12, 6)
    .fill(sw.light)
    .stroke(line(sw.line, 4));
}

/** A lettered box standing on y = 0, about 100 units wide. */
export function boxArt(letter: number): Container {
  const node = new Container();
  const mark = label(LETTERS[letter], 54, ink);
  mark.style.stroke = { color: 0xffffff, width: 8, join: 'round' };
  mark.y = -44;
  const look = LOOKS[letter];
  node.addChild(look === 'tin' ? drawTin(new Graphics()) : drawBoxLook(new Graphics(), look), mark);
  return node;
}

/** One wooden block standing on y = 0, 60 units square. */
export function blockArt(): Graphics {
  return new Graphics()
    .roundRect(-30, -60, 60, 60, 9)
    .fill(wood.fill)
    .stroke(line(wood.line, 5))
    .circle(0, -30, 9)
    .fill(wood.line);
}

/** A found letter's paper tag with its weight, or a blank tag; hung from its top at (0, 0). */
export function tagArt(weight: number | null): Container {
  const node = new Container();
  const sw = weight === null ? swatch.white : swatch.yellow;
  const g = new Graphics()
    .moveTo(0, -6)
    .lineTo(0, 6)
    .stroke(line(ink, 3))
    .roundRect(-22, 6, 44, 36, 8)
    .fill(sw.light)
    .stroke(line(sw.line, 3))
    .circle(0, 13, 3)
    .fill(sw.line);
  const n = label(weight === null ? '?' : String(weight), 24, ink);
  n.y = 27;
  node.addChild(g, n);
  return node;
}

/** The tray a seesaw's piles stand on, `w` wide and `h` tall, centred. */
export function trayArt(w: number, h: number, armed: boolean): Graphics {
  const sw = armed ? swatch.teal : swatch.brown;
  return new Graphics()
    .roundRect(-w / 2, -h / 2 + 8, w, h - 16, 14)
    .fill(sw.fill)
    .stroke(line(sw.line, 5))
    .moveTo(-w / 2 + 24, h / 2 - 20)
    .lineTo(w / 2 - 24, h / 2 - 20)
    .stroke(line(sw.light, 4));
}

/** A level seesaw: the plank across both trays' posts and a stand beneath its middle. */
export function seesawArt(arm: number, postTop: number): Graphics {
  const g = new Graphics();
  for (const x of [-arm, arm]) g.roundRect(x - 10, postTop, 20, -postTop, 6).fill(wood.line);
  g.moveTo(-30, 24)
    .lineTo(0, 8)
    .lineTo(30, 24)
    .closePath()
    .fill(swatch.brown.fill)
    .stroke(line(swatch.brown.line, 5));
  return drawPlank(g, arm);
}

/** The jetty the seesaws stand on: planks across the view's width at `y`. */
export function jettyArt(w: number, h: number): Graphics {
  const g = new Graphics().rect(0, 0, w, h).fill(swatch.blue.light);
  for (let y = 0; y < h; y += 46)
    g.moveTo(0, y).lineTo(w, y).stroke({ width: 2, color: swatch.blue.fill, alpha: 0.5 });
  return g;
}

/** The hub icon and sticker: a level seesaw with a lettered box on each tray and a found tag. */
export function iconArt(): Container {
  const node = new Container();
  const plank = new Graphics();
  plank
    .moveTo(-16, 30)
    .lineTo(0, 8)
    .lineTo(16, 30)
    .closePath()
    .fill(swatch.brown.fill)
    .stroke(line(swatch.brown.line, 3))
    .roundRect(-46, 0, 92, 10, 5)
    .fill(wood.fill)
    .stroke(line(wood.line, 3));
  const a = boxArt(0);
  a.scale.set(0.32);
  a.position.set(-26, 0);
  const b = boxArt(1);
  b.scale.set(0.32);
  b.position.set(26, 0);
  const tag = tagArt(3);
  tag.scale.set(0.5);
  tag.position.set(-12, -30);
  node.addChild(new Graphics().circle(0, 0, 48).fill(cream), plank, a, b, tag);
  return node;
}
