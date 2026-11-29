import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { arrowArt, cloudArt, dropArt, friendArt, patchArt } from './art';
import { LEVELS, planFor, stickerPick } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const cl = cloudArt(200, 100);
  cl.y = -110;
  const pockets = [
    { x: -40, y: 10, w: 56, h: 40 },
    { x: 40, y: 10, w: 56, h: 40 },
  ];
  const p = patchArt('soil', 210, 110, pockets, 1);
  p.position.set(-30, 20);
  const a = arrowArt({ x1: 70, y1: 60, x2: 110, y2: 110 });
  const pond = new Graphics()
    .roundRect(40, 105, 120, 44, 22)
    .fill(0xbfe3ff)
    .stroke({ width: 4, color: swatch.blue.line });
  c.addChild(cl, a, pond, p);
  for (const q of pockets) {
    const d = dropArt(36);
    d.position.set(p.x + q.x, p.y + q.y);
    c.addChild(d);
  }
  const d = dropArt(36);
  d.position.set(100, 126);
  c.addChild(d);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  const { friend, drops } = stickerPick(seed);
  c.addChild(tile(260, 260, 'white'));
  const pond = new Graphics()
    .ellipse(0, 80, 100, 34)
    .fill(0xbfe3ff)
    .stroke({ width: 4, color: swatch.blue.line });
  const cl = cloudArt(170, 90);
  cl.y = -80;
  const f = friendArt(friend);
  f.position.set(0, 70);
  c.addChild(pond, cl, f);
  for (let i = 0; i < drops; i++) {
    const d = dropArt(34);
    d.position.set(drops === 1 ? 0 : -30 + i * 60, -10 + i * 14);
    c.addChild(d);
  }
  return c;
}

export const rainGarden: GameModule = {
  id: 'rain-garden',
  name: 'Rain Garden',
  titleLine: 'game.rain-garden',
  region: 'tinker-lab',
  upright: true,
  challenge: 'noticing',
  skills: ['observation', 'comparing', 'fair-test', 'water'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: STYLES.bubbles,
  coplayHint: 'One of you chooses the ground; the other taps the cloud and says what happened. Then swap.',
  offScreen:
    'Next time it rains, look out the window together: where does the water go on the path, and where on the grass?',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('rain-garden', () => import('./game')),
  touchDemo: true,
};
