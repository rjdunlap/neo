import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { cardArt } from './art';

function sun(g: Graphics, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
    g.lineTo(x + Math.cos(a) * r * 1.65, y + Math.sin(a) * r * 1.65);
  }
  g.stroke({ color: swatch.yellow.line, width: 2, cap: 'round' });
  g.circle(x, y, r).fill(swatch.yellow.fill).stroke({ color: swatch.yellow.line, width: 2 });
}

export function windFlagArt() {
  const base = new Graphics()
    .roundRect(-47, -47, 94, 94, 22)
    .fill(swatch.blue.light)
    .stroke({ color: swatch.blue.line, width: 3 })
    .moveTo(0, 32)
    .lineTo(0, -22)
    .stroke({ color: swatch.purple.line, width: 5, cap: 'round' });
  const pennant = new Graphics()
    .poly([1, -18, 22, -16, 38, -22, 27, -4, 38, 8, 18, 12, 1, 6])
    .fill(swatch.red.fill)
    .stroke({ color: swatch.red.line, width: 3, join: 'round' });
  const summer = new Graphics();
  sun(summer, 0, -31, 8);
  const winter = new Graphics()
    .moveTo(-12, -27)
    .quadraticCurveTo(-18, -34, -7, -36)
    .quadraticCurveTo(0, -50, 9, -36)
    .quadraticCurveTo(22, -34, 13, -27)
    .closePath()
    .fill(0xffffff)
    .stroke({ color: swatch.blue.line, width: 2 });
  winter.visible = false;
  const art = new Container();
  art.addChild(base, pennant, summer, winter);
  return { art, pennant, summer, winter };
}

export function summerMark(n: number) {
  const mark = new Container();
  const badge = new Graphics();
  sun(badge, 17, -10, 5);
  mark.addChild(cardArt(n, 0.6), badge);
  mark.alpha = 0.68;
  return mark;
}
