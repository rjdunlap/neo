import { Container } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, FAVORITE, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { foodArt } from './common';

class SnackIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bunny = new Critter(CRITTERS.bunny);
    bunny.alive = false;
    bunny.scale.set(0.62);
    c.addChild(bunny);
    const grass = foodArt('grass');
    grass.position.set(70, -50);
    c.addChild(grass);
    super(c);
  }
}

/** An animal beside the food it loves (also the picture for its journal entry). */
export function snackPicture(name: CritterName): Container {
  const c = new Container();
  const critter = new Critter(CRITTERS[name]);
  critter.alive = false;
  critter.scale.set(0.55);
  critter.y = 90;
  const food = foodArt(FAVORITE[name]!);
  food.position.set(70, 50);
  c.addChild(critter, food);
  return c;
}

function sticker(seed: number): Container {
  return snackPicture(
    new Rng(seed).pick(['cow', 'bunny', 'dog', 'cat', 'duck', 'pig', 'bear'] as CritterName[]),
  );
}

export const animalSnack: GameModule = {
  id: 'animal-snack',
  name: 'Animal Snack',
  titleLine: 'game.animal-snack',
  region: 'barnyard',
  challenge: 'words',
  skills: ['animals', 'words', 'matching', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Make the animal sounds together, and say what each one eats: "The bunny eats grass. Nibble, nibble!"',
  offScreen: 'At snack time, offer a stuffed animal a pretend snack: "What does teddy like to eat?"',
  hubIcon: () => new SnackIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('animal-snack', () => import('./game')),
};
