import { Container, Graphics, Text } from 'pixi.js';
import { cream, ink, shadow, swatch, wood } from '../../art/palette';
import { flapArt, weatherArt } from './art';
import { LAKE_FLAP, type LakeLayout } from './lake-layout';
import { LAKE_ISLAND, LAKE_ISLANDS, type Day, type LakeIsland } from './lake';
import type { Sky } from './logic';

const ISLE_COLOURS = {
  farWest: swatch.green,
  nearWest: swatch.teal,
  nearEast: swatch.orange,
  farEast: swatch.purple,
};

function label(text: string, size: number, y: number) {
  const name = new Text({ text, style: { fontFamily: 'Fredoka, sans-serif', fontSize: size, fill: ink } });
  name.anchor.set(0.5);
  name.y = y;
  return name;
}

function island(g: Graphics, id: LakeIsland, x: number, y: number, s: number) {
  const color = ISLE_COLOURS[id];
  g.ellipse(x, y + 6 * s, 46 * s, 13 * s).fill({ color: shadow, alpha: 0.15 });
  g.ellipse(x, y, 42 * s, 15 * s)
    .fill(color.light)
    .stroke({ width: 3 * s, color: color.line });
  const from = (dx: number, dy: number) => g.moveTo(x + dx * s, y + dy * s);
  const to = (dx: number, dy: number) => g.lineTo(x + dx * s, y + dy * s);
  if (id === 'farWest') {
    from(-15, 1);
    to(0, -40);
    to(15, 1).closePath().fill(color.fill);
  } else if (id === 'nearWest') {
    for (const dx of [-11, 0, 11]) {
      from(dx, 1);
      to(dx - 5, -25).stroke({ width: 5 * s, color: color.line, cap: 'round' });
    }
  } else if (id === 'nearEast') {
    g.roundRect(x - 13 * s, y - 26 * s, 26 * s, 24 * s, 9 * s).fill(color.fill);
    g.circle(x, y - 2 * s, 5 * s).fill(color.line);
  } else {
    g.ellipse(x, y - 15 * s, 17 * s, 18 * s).fill(color.fill);
    for (const dx of [-7, 7]) g.circle(x + dx * s, y - 18 * s, 3 * s).fill(ink);
  }
}

export function lakePostcard(id: LakeIsland) {
  const flap = flapArt('west', LAKE_FLAP);
  flap.picture.removeChildren().forEach((child) => child.destroy({ children: true }));
  const mark = new Graphics();
  island(mark, id, 0, 0, 0.76);
  flap.picture.addChild(mark, label(LAKE_ISLAND[id], 21, 31));
  return flap;
}

export function postcardSky(id: LakeIsland, sky: Sky) {
  const c = new Container();
  const picture = weatherArt(sky, 70);
  picture.y = -8;
  c.addChild(picture, label(LAKE_ISLAND[id], 21, 35));
  return c;
}

export function dayMarker(day: Day) {
  const c = new Container();
  const g = new Graphics();
  for (let i = 0; i <= day; i++) {
    const x = (i - day / 2) * 22;
    g.circle(x, -12, 11).fill(swatch.purple.line);
    g.circle(x + 4, -15, 8).cut();
  }
  c.addChild(g, label(day === 0 ? 'Tomorrow' : 'Day after', 18, 19));
  return c;
}

export function lakeScene(l: LakeLayout) {
  const g = new Graphics();
  const { w, h, y } = l.scene;
  const { x, y: ty } = l.town;
  g.rect(0, y - h * 0.24, w, h * 0.58).fill(swatch.blue.light);
  g.rect(0, y - h * 0.1, w, h * 0.44).fill({ color: swatch.teal.fill, alpha: 0.52 });
  for (const id of ['nearWest', 'nearEast'] as const) {
    const site = l.islands[id];
    g.moveTo(site.x, site.y)
      .quadraticCurveTo((x + site.x) / 2, ty + 12, x, ty)
      .stroke({ width: 12, color: swatch.green.light, cap: 'round' });
    for (const t of [0.28, 0.48, 0.68]) {
      const rx = site.x + (x - site.x) * t;
      g.moveTo(rx, ty)
        .lineTo(rx - 6, ty - 12)
        .stroke({ width: 3, color: swatch.green.line });
    }
  }
  for (const id of LAKE_ISLANDS) island(g, id, l.islands[id].x, l.islands[id].y, 1);
  g.roundRect(x - 59, ty - 7, 118, 22, 7)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line });
  for (const dx of [-43, 0, 43]) {
    g.moveTo(x + dx, ty + 8)
      .lineTo(x + dx, ty - 29)
      .stroke({ width: 5, color: wood.line });
    g.roundRect(x + dx - 7, ty - 39, 14, 18, 4)
      .fill(swatch.yellow.light)
      .stroke({ width: 3, color: swatch.orange.line });
  }
  g.roundRect(x - 64, ty + 19, 128, 26, 11).fill(cream);
  const c = new Container();
  const title = label('Lantern Lake', 21, ty + 32);
  title.x = x;
  c.addChild(g, title);
  return c;
}
