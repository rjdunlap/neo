import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, specFor, type BannerTheme, type StampPicture } from './logic';
import { lazyCreate } from '../lazy';

class WorkshopIcon extends WigglyIcon {
  constructor() {
    super(iconArt());
  }
}

/** A seeded sticker: a banner with stamped pictures. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  return stickerArt(
    rng.pick(['sun', 'sea', 'leaf'] as BannerTheme[]),
    rng.pick(['star', 'flower', 'fish'] as StampPicture[]),
  );
}

export const playdateWorkshop: GameModule = {
  id: 'playdate-workshop',
  name: 'Playdate Workshop',
  titleLine: 'game.playdate-workshop',
  region: 'story-grove',
  challenge: 'logic',
  skills: ['taking turns', 'listening', 'planning', 'shared goals', 'repair'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel: (level) => specFor(level).describe,
  music: STYLES.stickers,
  coplayHint:
    'One of you is the planner and points to a card and says why; the other is the maker and gives, stamps and passes. Swap next round.',
  offScreen:
    'With two toys and one crayon, act out taking turns to make two pictures with {name}. Either of you can say no thanks.',
  hubIcon: () => new WorkshopIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('playdate-workshop', () => import('./game')),
};
