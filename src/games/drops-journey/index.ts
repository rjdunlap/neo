import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { badgeArt, dropArt, placeIcon } from './art';
import { LEVELS, MOVES, STATE, planFor, stickerPlace, type Place } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const cloud = placeIcon('cloud', 150);
  cloud.y = -90;
  const sea = placeIcon('sea', 160);
  sea.y = 70;
  const arc = new Graphics();
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    arc.circle(-60 + t * 40 - Math.sin(t * Math.PI) * 20, 40 - t * 110, 6).fill(swatch.blue.line);
  }
  const d = dropArt('liquid', 80);
  d.position.set(40, -10);
  c.addChild(sea, cloud, arc, d);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const place = stickerPlace(seed);
  c.addChild(tile(260, 260, 'white'));
  const pic = placeIcon(place, 200);
  pic.y = 30;
  const d = dropArt(STATE[place], 90);
  d.y = -50;
  const into = (Object.keys(MOVES) as Place[]).flatMap((p) => MOVES[p].filter((m) => m.to === place))[0];
  const b = badgeArt(into ? into.driver : 'stay', 56);
  b.position.set(84, -84);
  c.addChild(pic, d, b);
  return c;
}

export const dropsJourney: GameModule = {
  id: 'drops-journey',
  name: "Drop's Journey",
  titleLine: 'game.drops-journey',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['water', 'states-of-matter', 'cause-and-effect', 'sequencing'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) =>
    l === 5 ? 'Where it waits: sort pictured drops by what happens before sunset' : planFor(l).name,
  music: STYLES.bubbles,
  coplayHint:
    'One of you chooses the card; the other tells what made the drop move: the sun, the cold, or downhill. Then swap.',
  offScreen:
    'After rain, look for where the water went: puddles, a wet path drying in the sun, water running downhill.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('drops-journey', () => import('./game')),
  touchDemo: true,
  upright: true,
};
