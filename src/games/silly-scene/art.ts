import { Container, Graphics } from 'pixi.js';
import { fishArt, owlArt, turtleArt } from '../../art/animals';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { grass, ink, swatch, wood } from '../../art/palette';
import { cookieArt, hatArt, prop } from '../../art/props';
import { Cloud, drawFarBarn, Sun } from '../../art/scenery';
import { flower } from '../../art/shapes';
import { crab, gull, pail, shell } from '../../art/shore';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { layout } from './layout';
import type { Art, Backdrop, PlaceZone } from './logic';

function animal(name: CritterName, extras: { wings?: true; hat?: true } = {}) {
  const c = new Critter({ ...CRITTERS[name], ...(extras.wings && { wings: true }) });
  if (extras.hat) c.addChild(hatArt());
  return c;
}

function legs(g: Graphics, y: number, xs: number[], color: number) {
  for (const x of xs) {
    g.moveTo(x, y)
      .lineTo(x, y + 25)
      .lineTo(x + 9, y + 25)
      .stroke({ width: 6, color, cap: 'round' });
  }
}

function direction(g: Graphics, x: number, y: number, down: boolean) {
  const d = down ? 1 : -1;
  g.moveTo(x, y - 9 * d)
    .lineTo(x, y + 10 * d)
    .moveTo(x - 5, y + 5 * d)
    .lineTo(x, y + 10 * d)
    .lineTo(x + 5, y + 5 * d)
    .stroke({ width: 2.5, color: swatch.blue.line, cap: 'round', join: 'round' });
}

const stroke = (color: number, width = 4) => ({
  color,
  width,
  join: 'round' as const,
  cap: 'round' as const,
});

/** A small cut-paper cloud for something that has floated up where it cannot be. */
function underCloud(rng: Rng, scale = 0.42, y = 34) {
  const cloud = new Cloud(rng);
  cloud.scale.set(scale);
  cloud.y = y;
  return cloud;
}

function sinkBasin(g: Graphics, y: number) {
  g.roundRect(-58, y - 12, 116, 14, 5)
    .fill(swatch.white.light)
    .stroke(stroke(swatch.white.line, 3));
  g.moveTo(-46, y + 2)
    .lineTo(46, y + 2)
    .lineTo(34, y + 34)
    .lineTo(-34, y + 34)
    .closePath()
    .fill(swatch.blue.light)
    .stroke(stroke(swatch.blue.line, 3));
  g.moveTo(30, y - 12)
    .lineTo(30, y - 40)
    .lineTo(12, y - 40)
    .lineTo(12, y - 30)
    .stroke(stroke(swatch.white.line, 7));
}

function milkCarton(g: Graphics) {
  g.poly([-20, -22, 0, -44, 20, -22, 20, 34, -20, 34])
    .fill(swatch.white.fill)
    .stroke(stroke(swatch.blue.line, 3));
  g.rect(-20, -2, 40, 16).fill(swatch.blue.fill);
  g.moveTo(-20, -22).lineTo(20, -22).stroke(stroke(swatch.blue.line, 3));
}

function sponge(g: Graphics) {
  g.roundRect(-30, -8, 60, 26, 6).fill(swatch.yellow.fill).stroke(stroke(swatch.yellow.line, 3));
  g.roundRect(-30, -18, 60, 12, 5).fill(swatch.green.fill).stroke(stroke(swatch.green.line, 3));
  for (const [x, y] of [
    [-16, 6],
    [2, 2],
    [17, 9],
  ])
    g.circle(x, y, 3).fill(swatch.yellow.line);
  for (const [x, y, r] of [
    [-22, -26, 7],
    [-8, -32, 9],
    [12, -27, 6],
  ])
    g.circle(x, y, r).fill(swatch.white.light).stroke(stroke(swatch.blue.light, 2));
}

function kite(g: Graphics) {
  g.poly([0, -46, 30, -6, 0, 34, -30, -6]).fill(swatch.red.fill).stroke(stroke(swatch.red.line, 3));
  g.moveTo(0, -46).lineTo(0, 34).moveTo(-30, -6).lineTo(30, -6).stroke(stroke(swatch.red.line, 2));
  g.moveTo(0, 34)
    .quadraticCurveTo(-16, 50, 4, 62)
    .quadraticCurveTo(22, 74, 6, 88)
    .stroke(stroke(swatch.blue.line, 3));
  for (const [x, y] of [
    [-6, 54],
    [12, 72],
  ])
    g.poly([x - 7, y - 5, x + 7, y + 5, x + 7, y - 5, x - 7, y + 5]).fill(swatch.yellow.fill);
}

function waves(g: Graphics, y: number, w: number) {
  g.moveTo(-w, y)
    .quadraticCurveTo(-w / 2, y - 10, 0, y)
    .quadraticCurveTo(w / 2, y + 10, w, y)
    .lineTo(w, y + 26)
    .lineTo(-w, y + 26)
    .closePath()
    .fill(swatch.teal.fill)
    .stroke(stroke(swatch.teal.line, 3));
}

function makeArt(art: Art, rng: Rng): Container {
  const g = new Graphics();
  const compose = (...parts: Container[]) => {
    const c = new Container();
    c.addChild(...parts);
    return c;
  };
  switch (art) {
    case 'cloud':
      return new Cloud(rng);
    case 'sun':
      return new Sun();
    case 'gull':
      gull(g, 0, 0);
      return g;
    case 'owl':
      return owlArt('brown');
    case 'duck':
      return animal('duck');
    case 'pig':
      return animal('pig');
    case 'wingedPig':
      return animal('pig', { wings: true });
    case 'hen':
      return animal('hen');
    case 'sheep':
      return animal('sheep');
    case 'cow':
      return animal('cow');
    case 'dogHat':
      return animal('dog', { hat: true });
    case 'roofCat': {
      const cat = animal('cat');
      cat.setMood('sleepy');
      return cat;
    }
    case 'bunnyPail': {
      const bunny = animal('bunny');
      bunny.scale.set(0.35);
      bunny.y = -38;
      pail(g, 0, 30, swatch.purple);
      return compose(bunny, g);
    }
    case 'fourLegHen': {
      const hen = animal('hen');
      hen.scale.set(0.45);
      legs(g, -13, [-28, 20], swatch.orange.line);
      return compose(g, hen);
    }
    case 'fish':
    case 'fishTree':
      return fishArt(swatch.orange);
    case 'walkingFish':
      legs(g, 14, [-19, 16], swatch.orange.line);
      return compose(g, fishArt(swatch.orange));
    case 'turtle':
      return turtleArt(110);
    case 'flyingTurtle':
      g.ellipse(-36, 1, 32, 14)
        .ellipse(36, 1, 32, 14)
        .fill(swatch.white.light)
        .stroke({ color: swatch.blue.line, width: 3 });
      return compose(g, turtleArt(106));
    case 'crab':
    case 'cloudCrab': {
      crab(g, 0, 0, 1);
      if (art === 'crab') return g;
      const cloud = new Cloud(rng);
      cloud.scale.set(0.32);
      cloud.y = 10;
      return compose(cloud, g);
    }
    case 'shell':
      shell(g, 0, 0, 2);
      return g;
    case 'pail':
      pail(g, 0, 0);
      return g;
    case 'flower': {
      const bloom = flower(new Graphics(), 24, swatch.pink.fill, swatch.pink.line);
      return compose(g.moveTo(0, 0).lineTo(0, 38).stroke({ width: 5, color: swatch.green.line }), bloom);
    }
    case 'lily':
      return g
        .poly([-42, 0, -29, -21, 12, -24, 40, -8, 37, 15, -16, 22, -40, 12, -9, 1])
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line, join: 'round' });
    case 'frog':
      return g
        .ellipse(0, 9, 32, 22)
        .circle(-15, -11, 12)
        .circle(15, -11, 12)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line })
        .circle(-15, -12, 4)
        .circle(15, -12, 4)
        .fill(ink)
        .moveTo(-12, 9)
        .quadraticCurveTo(0, 20, 12, 9)
        .stroke({ width: 3, color: ink });
    case 'sandcastle':
      return g
        .poly([
          -42, 28, -42, -25, -28, -25, -28, -11, -13, -11, -13, -29, 13, -29, 13, -11, 28, -11, 28, -25, 42,
          -25, 42, 28,
        ])
        .fill(wood.light)
        .stroke({ width: 4, color: wood.line, join: 'round' })
        .roundRect(-9, 8, 18, 20, 7)
        .fill(wood.line);
    case 'loaf':
    case 'bun':
    case 'cupcake':
      return prop(art, 'brown');
    case 'cookie':
      return cookieArt();
    case 'pear':
      return prop('pear', 'green');
    case 'fruit': {
      const apple = prop('apple', 'red');
      apple.scale.set(0.7);
      apple.y = -16;
      g.moveTo(-46, 4)
        .quadraticCurveTo(0, 54, 46, 4)
        .closePath()
        .fill(swatch.blue.light)
        .stroke(stroke(swatch.blue.line, 3));
      return compose(apple, g);
    }
    case 'clock':
      g.circle(0, 0, 40).fill(swatch.white.fill).stroke(stroke(swatch.red.line, 6));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.circle(Math.cos(a) * 31, Math.sin(a) * 31, 2.5).fill(ink);
      }
      return g.moveTo(0, 0).lineTo(0, -24).moveTo(0, 0).lineTo(16, 6).stroke(stroke(ink, 4));
    case 'milk':
      milkCarton(g);
      return g;
    case 'sponge':
      sponge(g);
      return g;
    case 'kite':
      kite(g);
      return g;
    case 'loafInSink': {
      sinkBasin(g, 10);
      const loaf = prop('loaf', 'brown');
      loaf.scale.set(0.62);
      loaf.y = -2;
      const front = new Graphics();
      waves(front, 26, 36);
      front.alpha = 0.75;
      return compose(g, loaf, front);
    }
    case 'milkOnStove': {
      g.roundRect(-52, 18, 104, 30, 6).fill(swatch.white.line).stroke(stroke(ink, 3));
      g.ellipse(0, 18, 36, 8).fill(swatch.red.fill).stroke(stroke(swatch.red.line, 3));
      for (const x of [-24, 0, 24])
        g.moveTo(x, 6)
          .quadraticCurveTo(x - 6, -2, x, -10)
          .stroke(stroke(swatch.orange.fill, 3));
      const carton = new Graphics();
      milkCarton(carton);
      carton.scale.set(0.7);
      carton.y = -12;
      return compose(g, carton);
    }
    case 'spongeOnTable': {
      g.ellipse(0, 20, 54, 16).fill(swatch.white.fill).stroke(stroke(swatch.white.line, 3));
      g.ellipse(0, 18, 36, 9).stroke(stroke(swatch.white.line, 2));
      const top = new Graphics();
      sponge(top);
      top.scale.set(0.8);
      return compose(g, top);
    }
    case 'kitchenCat': {
      g.roundRect(-60, 18, 120, 22, 10).fill(swatch.purple.light).stroke(stroke(swatch.purple.line, 3));
      const cat = animal('cat');
      cat.setMood('sleepy');
      cat.scale.set(0.42);
      cat.y = -18;
      return compose(g, cat);
    }
    case 'owlInPond': {
      waves(g, 26, 58);
      const owl = owlArt('brown');
      owl.scale.set(0.5);
      owl.y = -16;
      const front = new Graphics();
      waves(front, 34, 58);
      return compose(g, owl, front);
    }
    case 'turtleOnCloud': {
      const turtle = turtleArt(96);
      turtle.y = -14;
      return compose(underCloud(rng), turtle);
    }
    case 'fishOnSand': {
      g.ellipse(0, 26, 60, 18).fill(wood.light).stroke(stroke(wood.line, 3));
      const fish = fishArt(swatch.orange);
      fish.scale.set(0.8);
      fish.y = -4;
      return compose(g, fish);
    }
    case 'kiteInSea': {
      const k = new Graphics();
      kite(k);
      k.scale.set(0.75);
      k.y = -30;
      k.rotation = 0.5;
      waves(g, 18, 60);
      const front = new Graphics();
      waves(front, 30, 60);
      return compose(g, k, front);
    }
    case 'pigInTree': {
      g.moveTo(-50, 30).lineTo(50, 22).stroke(stroke(wood.line, 12));
      for (const [x, y, r] of [
        [-44, 4, 26],
        [44, 0, 24],
        [0, 40, 20],
      ])
        g.circle(x, y, r).fill(swatch.green.light).stroke(stroke(swatch.green.line, 3));
      const pig = animal('pig');
      pig.scale.set(0.42);
      pig.y = -8;
      return compose(g, pig);
    }
    case 'henOnCloud':
    case 'sheepOnCloud': {
      const animalArt = animal(art === 'henOnCloud' ? 'hen' : 'sheep');
      animalArt.scale.set(0.42);
      animalArt.y = -16;
      return compose(underCloud(rng), animalArt);
    }
    case 'risingRain':
    case 'rain': {
      const up = art === 'risingRain';
      const cloud = new Cloud(rng);
      cloud.scale.set(0.48);
      cloud.y = 0;
      for (const x of [-23, 0, 23]) {
        const y = 33 + Math.abs(x) / 4;
        g.ellipse(x, y, 4, 7).fill(swatch.blue.fill).stroke({ width: 1.5, color: swatch.blue.line });
        direction(g, x, y + (up ? -14 : 14), !up);
      }
      return compose(cloud, g);
    }
    case 'risingApple':
    case 'apple': {
      g.circle(-9, 7, 17)
        .circle(9, 7, 17)
        .fill(swatch.red.fill)
        .stroke({ color: swatch.red.line, width: 2.5 })
        .moveTo(0, -8)
        .quadraticCurveTo(-2, -16, 4, -25)
        .stroke({ color: wood.line, width: 4 })
        .ellipse(12, -19, 10, 5)
        .fill(swatch.green.line);
      direction(g, 37, 6, art === 'apple');
      return g;
    }
  }
}

export function thingArt(art: Art, rng: Rng, size = 108): Container {
  const picture = new Container();
  picture.addChild(makeArt(art, rng));
  const bounds = picture.getLocalBounds();
  const scale = size / Math.max(bounds.width, bounds.height);
  picture.scale.set(scale);
  picture.position.set(-(bounds.x + bounds.width / 2) * scale, -(bounds.y + bounds.height / 2) * scale);
  const centered = new Container();
  centered.addChild(picture);
  centered.eventMode = 'none';
  return centered;
}

function tree(g: Graphics, x: number, y: number, ground: number) {
  g.moveTo(x, ground)
    .lineTo(x, y + 12)
    .moveTo(x, y + 50)
    .lineTo(x - 64, y + 11)
    .moveTo(x, y + 35)
    .lineTo(x + 61, y + 8)
    .stroke({ width: 25, color: wood.line, cap: 'round' });
  for (const [dx, dy, r] of [
    [-64, -30, 52],
    [0, -47, 69],
    [66, -30, 50],
    [8, 5, 62],
  ]) {
    g.circle(x + dx, y + dy, r).fill(swatch.green.light);
  }
  g.moveTo(x - 48, y + 43)
    .quadraticCurveTo(x, y + 56, x + 49, y + 36)
    .stroke({ width: 11, color: wood.fill, cap: 'round' });
}

export function paintBackdrop(g: Graphics, backdrop: Backdrop, view: View, scene: ReturnType<typeof layout>) {
  if (backdrop === 'kitchen') return paintKitchen(g, view, scene);
  const { w, h } = view;
  const { horizon, slots, rock, water } = scene;
  const sea = backdrop === 'beach';
  g.clear().rect(0, 0, w, h).fill(swatch.blue.light);
  g.moveTo(0, horizon + 13)
    .quadraticCurveTo(w * 0.53, horizon - 43, w, horizon + 12)
    .lineTo(w, h)
    .lineTo(0, h)
    .closePath()
    .fill(sea ? wood.light : grass);
  if (sea) {
    g.moveTo(0, horizon - 30)
      .quadraticCurveTo(w * 0.72, horizon - 48, w, horizon - 20)
      .lineTo(w, water.y + 31)
      .quadraticCurveTo(w * 0.83, water.y + 78, w * 0.68, horizon + 27)
      .quadraticCurveTo(w * 0.44, horizon - 24, 0, horizon + 4)
      .closePath()
      .fill(swatch.teal.fill);
  } else {
    tree(g, slots.canopy.x, slots.canopy.y, slots.leftGround.y + 50);
    if (backdrop === 'pond') {
      const left = Math.min(slots.bank.x, slots.middleGround.x) - 70;
      const top = Math.min(slots.bank.y, slots.middleGround.y) - 49;
      const right = water.x;
      g.moveTo(left, slots.bank.y + 19)
        .quadraticCurveTo(left - 42, top, slots.middleGround.x + 22, top)
        .quadraticCurveTo(right - 54, top - 18, right + 67, water.y - 31)
        .quadraticCurveTo(right + 80, water.y + 52, right - 80, water.y + 60)
        .quadraticCurveTo(left + 60, slots.middleGround.y + 100, left, slots.bank.y + 19)
        .fill(swatch.teal.fill)
        .stroke({ color: swatch.teal.line, width: 4 });
      g.ellipse(slots.leftGround.x, slots.leftGround.y + 35, 84, 35).fill(grass);
      g.ellipse(rock.x, rock.y + 35, 51, 26).fill(swatch.white.line);
    } else {
      drawFarBarn(g, slots.rightSky.x, slots.rightSky.y + 145, 124);
      g.ellipse(slots.middleGround.x, slots.middleGround.y + 46, 103, 29).fill(wood.fill);
      for (let i = 0; i < 4; i++) {
        const x = slots.rightGround.x - 80 + i * 48;
        g.roundRect(x, slots.rightGround.y - 27, 15, 97, 5).fill(wood.fill);
      }
      g.roundRect(slots.rightGround.x - 84, slots.rightGround.y + 7, 172, 11, 5).fill(wood.line);
    }
  }
  for (const f of [0.24, 0.43, 0.68, 0.84]) {
    const x = w * f;
    const y = h - 85 - 25 * Math.sin(f * 12);
    g.ellipse(x, y, 44, 6).fill({ color: sea ? wood.fill : swatch.green.fill, alpha: 0.42 });
  }
}

/** Level 4's home zones, each a paper picture about 120 across, centred on (0, 0). */
export function zoneArt(zone: PlaceZone, rng: Rng): Container {
  const g = new Graphics();
  const c = new Container();
  c.addChild(g);
  switch (zone) {
    case 'table':
      g.roundRect(-58, -6, 116, 16, 6).fill(wood.fill).stroke(stroke(wood.line, 4));
      g.rect(-48, 10, 12, 44).rect(36, 10, 12, 44).fill(wood.fill).stroke(stroke(wood.line, 3));
      g.ellipse(0, -10, 40, 10).fill(swatch.white.fill).stroke(stroke(swatch.white.line, 3));
      break;
    case 'sink':
      g.roundRect(-60, -10, 120, 64, 8).fill(swatch.white.light).stroke(stroke(swatch.white.line, 3));
      sinkBasin(g, -10);
      break;
    case 'fridge':
      g.roundRect(-38, -58, 76, 116, 12).fill(swatch.blue.light).stroke(stroke(swatch.blue.line, 4));
      g.moveTo(-38, -16).lineTo(38, -16).stroke(stroke(swatch.blue.line, 3));
      g.roundRect(22, -44, 7, 20, 3).roundRect(22, -4, 7, 32, 3).fill(swatch.white.line);
      for (const [x, y] of [
        [-14, -40],
        [-6, 14],
      ])
        g.circle(x, y, 4).fill(swatch.white.fill).stroke(stroke(swatch.blue.line, 2));
      break;
    case 'water':
      g.ellipse(0, 8, 60, 38).fill(swatch.teal.fill).stroke(stroke(swatch.teal.line, 4));
      for (const y of [-4, 16])
        g.moveTo(-30, y)
          .quadraticCurveTo(-15, y - 8, 0, y)
          .quadraticCurveTo(15, y + 8, 30, y);
      g.stroke(stroke(swatch.teal.light, 3));
      break;
    case 'tree':
      g.moveTo(0, 58).lineTo(0, -4).moveTo(0, 14).lineTo(-30, -6).stroke(stroke(wood.line, 14));
      for (const [x, y, r] of [
        [-30, -26, 30],
        [24, -24, 32],
        [0, -44, 32],
      ])
        g.circle(x, y, r).fill(swatch.green.fill).stroke(stroke(swatch.green.line, 3));
      g.moveTo(-36, -4).lineTo(26, -10).stroke(stroke(wood.line, 9));
      break;
    case 'rock':
      g.poly([-56, 40, -46, -6, -14, -28, 24, -24, 52, 4, 58, 40])
        .fill(swatch.white.line)
        .stroke(stroke(ink, 3));
      g.moveTo(-20, -8).lineTo(0, 6).stroke(stroke(swatch.white.light, 3));
      break;
    case 'sand':
      g.moveTo(-60, 40)
        .quadraticCurveTo(-30, -30, 0, -20)
        .quadraticCurveTo(36, -26, 60, 40)
        .closePath()
        .fill(wood.light)
        .stroke(stroke(wood.line, 4));
      shell(g, -14, 18, 1);
      break;
    case 'sky': {
      g.roundRect(-60, -50, 120, 100, 30).fill(swatch.blue.light).stroke(stroke(swatch.blue.line, 3));
      const cloud = new Cloud(rng);
      cloud.scale.set(0.36);
      cloud.position.set(-12, 10);
      const sun = new Graphics()
        .circle(30, -22, 14)
        .fill(swatch.yellow.fill)
        .stroke(stroke(swatch.yellow.line, 3));
      c.addChild(sun, cloud);
      break;
    }
    case 'mud':
      g.ellipse(0, 14, 62, 30).fill(swatch.brown.fill).stroke(stroke(swatch.brown.line, 4));
      for (const [x, y, r] of [
        [-24, 8, 8],
        [16, 20, 10],
        [30, 4, 5],
      ])
        g.circle(x, y, r).fill(swatch.brown.line);
      break;
    case 'coop':
      g.rect(-46, -14, 92, 66).fill(swatch.red.fill).stroke(stroke(swatch.red.line, 4));
      g.poly([-58, -12, 0, -56, 58, -12]).fill(wood.fill).stroke(stroke(wood.line, 4));
      g.roundRect(-16, 10, 32, 42, 14).fill(wood.line);
      g.moveTo(-16, 52).lineTo(-30, 62).lineTo(30, 62).lineTo(16, 52).stroke(stroke(wood.line, 3));
      break;
    case 'meadow':
      g.ellipse(0, 20, 62, 30).fill(swatch.green.fill).stroke(stroke(swatch.green.line, 4));
      for (const x of [-40, -20, 0, 22, 42])
        g.moveTo(x - 5, 10)
          .lineTo(x, -6)
          .lineTo(x + 5, 10)
          .stroke(stroke(swatch.green.line, 3));
      for (const x of [-24, 26]) {
        const bloom = flower(new Graphics(), 10, swatch.pink.fill, swatch.pink.line);
        bloom.position.set(x, 22);
        c.addChild(bloom);
      }
      break;
  }
  return c;
}

/** Level 4's kitchen: a warm wall, a window behind the sun, a shelf, and a tiled floor. */
function paintKitchen(g: Graphics, view: View, scene: ReturnType<typeof layout>) {
  const { w, h } = view;
  const { slots } = scene;
  const floor = slots.leftGround.y - 60;
  g.clear().rect(0, 0, w, h).fill(swatch.yellow.light);
  g.roundRect(slots.leftSky.x - 82, slots.leftSky.y - 78, 164, 156, 10)
    .fill(swatch.blue.light)
    .stroke(stroke(wood.line, 8));
  g.moveTo(slots.leftSky.x, slots.leftSky.y - 78)
    .lineTo(slots.leftSky.x, slots.leftSky.y + 78)
    .stroke(stroke(wood.line, 5));
  g.roundRect(slots.leftSky.x - 92, slots.leftSky.y + 74, 184, 14, 5)
    .fill(wood.fill)
    .stroke(stroke(wood.line, 3));
  g.roundRect(slots.canopy.x - 90, slots.canopy.y + 50, 180, 14, 5)
    .fill(wood.fill)
    .stroke(stroke(wood.line, 3));
  g.rect(0, floor, w, h - floor).fill(swatch.peach.fill);
  for (let x = -20; x < w; x += 64)
    g.moveTo(x, floor)
      .lineTo(x + 40, h)
      .stroke({ color: swatch.peach.line, width: 2, alpha: 0.6 });
  g.rect(0, floor - 8, w, 12).fill(wood.line);
}
