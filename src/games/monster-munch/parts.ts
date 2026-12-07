/**
 * Monster Munch's round-only drawing: the lunch boxes and their stack, the order and box signs, the cave door, the number
 * pads and the tray. Imported only by `game.ts`, so it loads with the playable round; `art.ts` keeps what the map icon and
 * sticker also draw.
 */
import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { foodArt } from './art';
import { BOX_H, BOX_W, STACK_H, STACK_W } from './layout';
import { BOX_SIZE, FOODS, type Food, type Order } from './logic';

/** Lunch boxes: where the four cookies sit in a box (a 2 × 2 grid of places), and how big they are there. */
export const BOX_SPOTS = [
  { x: -27, y: -10 },
  { x: 27, y: -10 },
  { x: -27, y: 28 },
  { x: 27, y: 28 },
];
export const BOXED_COOKIE = 0.4;

/** An open lunch box with four cookie places; its lid (child `lid`) shuts across the top edge once it is packed. */
export function boxArt(): Container {
  const box = new Container();
  const body = new Graphics()
    .roundRect(-BOX_W / 2, -BOX_H / 2, BOX_W, BOX_H, 14)
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line });
  for (const p of BOX_SPOTS) body.circle(p.x, p.y, 19).fill({ color: wood.fill, alpha: 0.35 });
  const lid = new Graphics()
    .roundRect(-BOX_W / 2 - 4, -BOX_H / 2 - 12, BOX_W + 8, 22, 8)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
  lid.label = 'lid';
  lid.visible = false;
  box.addChild(body, lid);
  return box;
}

/** The stack of empty lunch boxes, three high. */
export function stackArt(): Container {
  const c = new Container();
  for (let i = 0; i < 3; i++) {
    const b = boxArt();
    b.scale.set(1.1, 0.42);
    b.position.set((i % 2) * 6 - 3, 40 - i * 40);
    b.getChildByLabel('lid')!.visible = true;
    c.addChild(b);
  }
  c.hitArea = new Rectangle(-STACK_W / 2, -STACK_H / 2, STACK_W, STACK_H);
  return c;
}

/** The cave's door on the call-a-friend button: a dark arch with a green friend peeking out. */
export function caveDoorArt(): Graphics {
  return new Graphics()
    .roundRect(-40, -45, 80, 95, 38)
    .fill(wood.line)
    .circle(0, -10, 18)
    .fill(swatch.green.fill)
    .circle(-6, -14, 3)
    .fill(wood.line)
    .circle(6, -14, 3)
    .fill(wood.line);
}

/**
 * The order sign on its post: each wanted food as a number beside its picture (in FOODS order, as orderWords says them),
 * "each" above it when friends share, and `dots` counting dots under it when the level shows them.
 */
export function drawOrderSign(sign: Container, want: Order, each: boolean, dots: number | null) {
  const board = new Graphics()
    .roundRect(-12, 60, 24, 90, 6)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line })
    .roundRect(-140, -80, 280, 160, 22)
    .fill(wood.light)
    .stroke({ width: 7, color: wood.line });
  sign.addChild(board);
  const items: [number, Food][] = FOODS.filter((f) => want[f] > 0).map((f) => [want[f], f]);
  items.forEach(([n, food], i) => {
    const one = items.length === 1;
    const x = one ? 0 : -68 + i * 136;
    const y = dots !== null ? -22 : 0;
    const text = label(String(n), 68, wood.line);
    text.position.set(one ? -45 : x - 28, y);
    const art = foodArt(food);
    art.scale.set(one ? 0.75 : 0.5);
    art.position.set(one ? 50 : x + 30, y);
    sign.addChild(text, art);
  });
  if (each) {
    const word = label('each', 30, wood.line);
    word.position.set(0, -108);
    sign.addChild(word);
  }
  if (dots !== null) {
    const g = new Graphics();
    for (let i = 0; i < dots; i++)
      g.circle((i - (dots - 1) / 2) * 34, 46, 12)
        .fill(wood.fill)
        .stroke({ width: 3, color: wood.line });
    sign.addChild(g);
  }
}

/** Lunch boxes' sign: a box with its four cookie places filled, beside a 4. */
export function drawBoxSign(sign: Container) {
  const board = new Graphics()
    .roundRect(-130, -72, 260, 144, 22)
    .fill(wood.light)
    .stroke({ width: 7, color: wood.line });
  const four = label(String(BOX_SIZE), 68, wood.line);
  four.position.set(-62, 0);
  const box = boxArt();
  box.position.set(50, 4);
  box.scale.set(0.9);
  for (const p of BOX_SPOTS) {
    const c = foodArt('cookie');
    c.scale.set(BOXED_COOKIE);
    c.position.set(p.x, p.y);
    box.addChild(c);
  }
  sign.addChild(board, four, box);
}

/** A round number pad showing `value`, with a soft shadow under it. */
export function padArt(value: number): Container {
  const node = new Container();
  node.addChild(
    new Graphics()
      .circle(0, 6, 62)
      .fill({ color: swatch.blue.line, alpha: 0.25 })
      .circle(0, 0, 62)
      .fill(swatch.white.fill)
      .stroke({ width: 7, color: swatch.blue.fill }),
    label(String(value), 64, swatch.blue.line),
  );
  return node;
}

/** The wooden tray the snacks wait on. */
export function drawTray(g: Graphics, r: { x: number; y: number; w: number; h: number }) {
  g.clear()
    .roundRect(r.x, r.y, r.w, r.h, 32)
    .fill({ color: wood.light, alpha: 0.85 })
    .stroke({ width: 5, color: wood.fill });
}
