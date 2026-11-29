import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { itemIcon } from './art';
import { LEVELS, ITEMS, STICKER_ITEMS, STICKER_WEATHERS, wardrobePlan } from './logic';
import { lazyCreate } from '../lazy';
import { weatherIcon } from './common';

function wardrobeArt(seed = 1): Container {
  const rng = new Rng(seed);
  // Pinned to the original three weathers and eight items: a seed's sticker looks as it did before wind.
  const w = rng.pick(STICKER_WEATHERS);
  const c = new Container();
  const item = itemIcon(rng.pick(STICKER_ITEMS.filter((i) => ITEMS[i] === w)), 120);
  item.y = -70;
  const icon = weatherIcon(w, 60);
  icon.position.set(70, -150);
  c.addChild(item, icon);
  return c;
}

export const weatherWardrobe: GameModule = {
  id: 'weather-wardrobe',
  name: 'Weather Wardrobe',
  titleLine: 'game.weather-wardrobe',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['reasoning', 'vocabulary', 'everyday-life'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [8, 9],
  describeLevel: (l) => wardrobePlan(l).name,
  touchDemo: true,
  music: STYLES.hub,
  coplayHint: 'Look out the real window with {name}: what is the weather today, and what would we wear?',
  coplayHintLap:
    'Look out the real window with {name} and say what you see: "It\'s sunny! Let\'s wear a hat."',
  offScreen: 'Before going out, let {name} pick one thing to wear for the weather, like a hat or boots.',
  hubIcon: () => {
    const c = new Container();
    const umbrella = itemIcon('umbrella', 150);
    umbrella.y = -95;
    const boots = itemIcon('boots', 70);
    boots.position.set(-10, -20);
    c.addChild(umbrella, boots);
    return new WigglyIcon(c);
  },
  sticker: (seed) => wardrobeArt(seed),
  create: lazyCreate('weather-wardrobe', () => import('./game')),
};
