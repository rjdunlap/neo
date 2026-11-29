import { Container, Graphics } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { weatherArt } from './art';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, COUNT_LEVEL, planFor, SKIES_LEVEL } from './logic';
import { lazyCreate } from '../lazy';
import { flower } from './common';

function weekArt(seed: number): Container {
  const art = new Container();
  const rng = new Rng(seed);
  art.addChild(
    new Graphics()
      .roundRect(-90, -105, 180, 165, 18)
      .fill(cream)
      .stroke({ width: 5, color: wood.line })
      .roundRect(-90, -105, 180, 35, 12)
      .fill(swatch.teal.fill),
  );
  const sky = weatherArt(rng.int(0, 2));
  sky.y = -28;
  art.addChild(sky);
  const bloom = flower(rng.pick([swatch.pink.fill, swatch.purple.fill]), true);
  bloom.position.set(45, 48);
  bloom.scale.set(0.8);
  art.addChild(bloom);
  return art;
}

export const dayByDay: GameModule = {
  id: 'day-by-day',
  name: 'Day by Day',
  titleLine: 'game.day-by-day',
  region: 'cozy-village',
  challenge: 'noticing',
  upright: true,
  skills: [
    'weekday order',
    'yesterday and tomorrow',
    'weather records',
    'counting observations',
    'comparing evidence',
    'comparing bar records',
  ],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  entryLevels: [COUNT_LEVEL, SKIES_LEVEL],
  coplayHint:
    'Take turns: one person names and places the day, the other records its pictured weather. Ask what comes before and after. With a little one, say each sky picture together: sunny, cloudy or rainy.',
  offScreen:
    'Make seven day cards for a pretend week. Lay them out, turn Sunday back toward Monday, and talk about yesterday and tomorrow.',
  hubIcon: () => {
    const art = weekArt(1);
    art.y = -65;
    return new WigglyIcon(art);
  },
  sticker: weekArt,
  create: lazyCreate('day-by-day', () => import('./game')),
};
