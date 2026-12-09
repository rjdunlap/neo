import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import type { GameModule } from '../types';
import { placePicture } from '../../art/place-objects';
import { stickerArt, WING } from './art';
import { describeLevel, LEVELS } from './logic';

/** Monarch-ish wing shades for the sticker, picked by its seed. */
const WINGS = [WING, 0xf5b041, 0xe9822a, 0xf7a64a];

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(new Graphics().circle(0, 0, 80).fill(0xcfeaf7));
  const art = stickerArt(new Rng(seed).pick(WINGS));
  art.scale.set(0.95);
  c.addChild(art);
  return c;
}

export const lifeStoryLab: GameModule = {
  id: 'life-story-lab',
  name: 'Life Story Lab',
  titleLine: 'life.title',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'observation', 'living things', 'change over time'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  upright: true,
  describeLevel,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'One of you slides the ribbon while the other says "stop!" at a new picture, then swap.',
  offScreen: {
    all: 'Draw the egg, the caterpillar, the chrysalis and the butterfly together, and talk about which was the biggest change. Older children can add the grasshopper’s three stages beside it.',
  },
  hubIcon: () => placePicture('life-story-lab'),
  sticker,
  create: lazyCreate('life-story-lab', () => import('./game')),
};
