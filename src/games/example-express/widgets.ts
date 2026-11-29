import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { onTap } from '../../engine/input';
import { finish } from '../../ui/buttons';

/* The drawn controls Example Express's two boards share: captioned buttons, their pictures and plain text. */
export function text(value: string, size = 23) {
  const t = new Text({
    text: value,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: ink,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}
export function clear(c: Container) {
  for (const n of c.removeChildren()) n.destroy({ children: true });
}
export class Button extends Container {
  readonly face = new Container();
  readonly pic = new Container();
  readonly caption: Text;
  readonly ring = new Graphics();
  constructor(label: string, fn: () => void, w = 140, h = 100) {
    super();
    this.addChild(finish({ w, h, corner: 18 }, swatch.blue, cream), this.face, this.ring);
    this.caption = text(label, 21);
    this.caption.y = h / 2 - 22;
    this.face.addChild(this.pic, this.caption);
    this.pic.y = -15;
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(this, () => {
      this.face.y = 4;
      fn();
    });
    this.ring.eventMode = 'none';
    this.face.eventMode = 'none';
  }
  outline(on: boolean) {
    this.ring.clear();
    if (on) {
      const r = this.hitArea as Rectangle;
      this.ring
        .roundRect(r.x + 3, r.y + 3, r.width - 6, r.height - 6, 16)
        .stroke({ color: swatch.orange.line, width: 6 });
    }
  }
}
/** A control's drawn picture, by kind. */
export function icon(b: Button, kind: string) {
  clear(b.pic);
  const g = new Graphics();
  const stroke = { color: ink, width: 4 };
  if (kind === 'test' || kind === 'send') g.poly([-20, -19, 22, 0, -20, 19]).fill(ink);
  else if (kind === 'stop') g.rect(-18, -18, 36, 36).fill(ink);
  else if (kind === 'check')
    g.rect(-27, -25, 54, 48).stroke(stroke).moveTo(-14, 0).lineTo(-3, 12).lineTo(20, -13).stroke(stroke);
  else if (kind === 'finish')
    g.moveTo(-26, 0).lineTo(-5, 20).lineTo(28, -20).stroke({ color: swatch.green.line, width: 7 });
  else if (kind === 'back' || kind === 'prev')
    g.moveTo(22, 0).lineTo(-22, 0).lineTo(-5, -18).moveTo(-22, 0).lineTo(-5, 18).stroke(stroke);
  else if (kind === 'next')
    g.moveTo(-22, 0).lineTo(22, 0).lineTo(5, -18).moveTo(22, 0).lineTo(5, 18).stroke(stroke);
  else if (kind === 'undo' || kind === 'reset')
    g.arc(0, 0, 25, 0.4, 5.1).lineTo(0, -24).moveTo(10, -23).lineTo(12, -7).stroke(stroke);
  else if (kind === 'remove')
    g.rect(-24, -6, 48, 24)
      .stroke(stroke)
      .moveTo(0, 5)
      .lineTo(0, -26)
      .lineTo(-10, -16)
      .moveTo(0, -26)
      .lineTo(10, -16)
      .stroke(stroke);
  else if (kind === 'help')
    g.circle(0, -14, 8)
      .fill(ink)
      .moveTo(0, -5)
      .lineTo(0, 20)
      .moveTo(-14, 5)
      .lineTo(0, 14)
      .lineTo(16, -2)
      .stroke(stroke);
  else if (kind === 'sound')
    g.poly([-25, -9, -12, -9, 0, -22, 0, 22, -12, 9, -25, 9])
      .fill(ink)
      .moveTo(10, -16)
      .quadraticCurveTo(30, 0, 10, 16)
      .stroke(stroke);
  else for (const x of [-23, 0, 23]) g.roundRect(x - 7, -17, 14, 34, 4).stroke(stroke);
  b.pic.addChild(g);
}
