import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { friendArt } from '../sea-lift/common';
import { LAND_FRIENDS, numeral, SEA_FRIENDS, type Friend } from '../sea-lift/logic';
import { line } from '../seesaw-balance/common';

// Lift Rounds' drawings: riders (Sea Lift's friends) with their tags, the car and its seats, and the icon.

/** A rider's look: a land friend if they wait above the water, a sea friend below. */
export function riderKind(from: number, index: number): Friend {
  return from > 0 ? LAND_FRIENDS[index % LAND_FRIENDS.length] : SEA_FRIENDS[index % SEA_FRIENDS.length];
}

/** A stop's paper tag hung from its string at (0, 0): the numeral, and below the water also a bubble mark. */
export function tagArt(stop: number, scale = 1, done = false): Container {
  const node = new Container();
  const sw = done ? swatch.green : stop < 0 ? swatch.blue : swatch.yellow;
  const g = new Graphics()
    .moveTo(0, 0)
    .lineTo(0, 8)
    .stroke(line(ink, 3))
    .roundRect(-26, 8, 52, 38, 9)
    .fill(sw.light)
    .stroke(line(sw.line, 4));
  if (stop < 0) g.circle(19, 15, 4).circle(13, 9, 3).stroke({ width: 2, color: sw.line });
  const n = label(numeral(stop), 26, ink);
  n.y = 28;
  node.addChild(g, n);
  node.scale.set(scale);
  node.eventMode = 'none';
  return node;
}

/** A rider standing on y = 0, about 64 units tall, holding the tag of the stop they are going to. */
export function riderArt(kind: Friend, to: number, tint: number, inThreeSeatCar = false): Container {
  const node = new Container();
  const friend = friendArt(kind, tint);
  const tag = tagArt(to, 0.8);
  if (inThreeSeatCar) tag.position.set(0, -88);
  else tag.position.set(24, -78);
  node.addChild(friend, tag);
  node.eventMode = 'none';
  return node;
}

/** The car: a glass box with paper rails, its seats along the floor; drawn centred on its floor at y = 0. */
export function carArt(w: number, h: number, seats: number, filled: number, skin = swatch.teal): Graphics {
  const g = new Graphics()
    .roundRect(-w / 2, -h, w, h, 14)
    .fill({ color: skin.light, alpha: 0.85 })
    .stroke(line(skin.line, 5))
    .roundRect(-w / 2 + 4, -10, w - 8, 10, 4)
    .fill(wood.fill)
    .stroke(line(wood.line, 3));
  const step = (w - 20) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -w / 2 + 10 + step * (i + 0.5);
    g.roundRect(x - step / 2 + 3, -22, step - 6, 12, 5).fill(i < filled ? swatch.orange.fill : cream);
  }
  return g;
}

/** The seats on the top bar: one round seat each, filled or empty. */
export function seatsArt(seats: number, filled: number): Graphics {
  const g = new Graphics();
  for (let i = 0; i < seats; i++)
    g.circle(i * 40, 0, 15)
      .fill(i < filled ? swatch.orange.fill : cream)
      .stroke(line(i < filled ? swatch.orange.line : swatch.white.line, 4));
  return g;
}

/** The hub icon and sticker: the glass lift over the water with two riders and a tag. */
export function iconArt(): Container {
  const node = new Container();
  const g = new Graphics().circle(0, 0, 48).fill(cream).rect(-6, -40, 12, 80).fill(swatch.teal.fill);
  g.moveTo(-44, 14)
    .bezierCurveTo(-24, 6, -12, 22, 0, 14)
    .bezierCurveTo(12, 6, 24, 22, 44, 14)
    .lineTo(36, 30)
    .bezierCurveTo(10, 44, -10, 44, -36, 30)
    .closePath()
    .fill(swatch.blue.fill);
  const car = carArt(60, 44, 2, 2);
  car.y = 10;
  const a = friendArt('duck');
  a.scale.set(0.42);
  a.position.set(-12, 4);
  const b = friendArt('fish', 1);
  b.scale.set(0.42);
  b.position.set(14, 4);
  const tag = tagArt(-2, 0.5);
  tag.position.set(26, -38);
  node.addChild(g, car, a, b, tag);
  return node;
}
