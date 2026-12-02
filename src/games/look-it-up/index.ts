import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { animalArt, pictureArt } from './art';
import { LEVELS, ANIMALS, planFor, type AnimalId } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

/** An animal beside its baby: the sticker for a finished round. */
function sticker(seed: number): Container {
  const id = new Rng(seed).pick(['cow', 'pig', 'duck', 'rabbit', 'bear', 'frog', 'penguin'] as AnimalId[]);
  const c = new Container();
  const adult = animalArt(id, 150);
  adult.x = -40;
  adult.y = 70;
  const baby = pictureArt(ANIMALS[id].rows.baby.picture);
  baby.position.set(60, 40);
  c.addChild(adult, baby);
  return c;
}

export const lookItUp: GameModule = {
  id: 'look-it-up',
  name: 'Look It Up',
  titleLine: 'game.look-it-up',
  region: 'story-grove',
  challenge: 'words',
  skills: ['text-features', 'informational-reading', 'animal-facts'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    "Ask me, I'll look it up: you ask about an animal, she finds its page with her finger on the tabs, then swap.",
  offScreen: 'Find an animal book at home and look for what one animal eats.',
  hubIcon: () => placePicture('look-it-up'),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('look-it-up', () => import('./game')),
};
