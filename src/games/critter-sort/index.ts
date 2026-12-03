import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { hatArt } from '../../art/props';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, CRITTER_LESSONS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(-36, 0, 80)
      .stroke({ width: 10, color: swatch.orange.fill })
      .circle(36, 0, 80)
      .stroke({ width: 10, color: swatch.teal.fill }),
  );
  const k = new Critter(CRITTERS[rng.pick(['cow', 'cat', 'dog', 'bunny'] as const)]);
  k.alive = false;
  k.scale.set(0.34);
  k.y = 40;
  if (rng.chance(0.5)) k.attach(hatArt());
  c.addChild(k);
  return c;
}

export const critterSort: GameModule = {
  id: 'critter-sort',
  name: 'Critter Sort',
  titleLine: 'game.critter-sort',
  region: 'barnyard',
  challenge: 'noticing',
  skills: ['sorting', 'logic', 'attributes', 'data'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [6],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  lessons: [...CRITTER_LESSONS],
  upright: true,
  coplayHint:
    'Ask why each critter goes where it does: "Why is the dog in the middle?" For the things, find something soft and something hard nearby and press them: which one squishes? For the galaxies, hold a plate flat, then turn it to its edge: can you still see the pattern on it? For Which Example, ask why the sorted critters fit both signs, and pick one waiting critter that splits them.',
  offScreen:
    'Sort toys or socks with two hula hoops or loops of string: "red" and "soft". What goes in the middle?',
  hubIcon: () => placePicture('critter-sort'),
  sticker,
  create: lazyCreate('critter-sort', () => import('./game')),
};
