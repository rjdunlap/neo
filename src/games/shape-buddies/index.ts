import { Container } from 'pixi.js';
import type { ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS } from './logic';
import { lazyCreate } from '../lazy';
import { paper, seedArt } from './common';

const DESCRIPTIONS: Record<number, string> = {
  1: 'Reshape a bridge and cup; test and plant one seed',
  2: 'A step down: only a slope bridge reaches the low bank; test and plant one seed',
  3: 'Two make one: a flat friend and a cup friend make a spoon; test and plant one seed',
  4: 'Down and catch: a slope friend and a cup friend make a spoon down to a low bank; test and plant one seed',
  5: 'A cup on the ledge: a bridge and a cup, or one cup on the ledge, catches the seed',
  6: 'Which way round? Turn a slope friend to run down to the low bank; a cup catches',
  7: 'One friend, one job: a plank already crosses; make the one friend a cup at the catch',
  8: 'Your friend, my friend: two people take one friend each, in turns, to build level 3’s spoon (or one plays both)',
};
function sticker(seed: number) {
  const rng = new Rng(seed),
    c = new Container();
  const bridge = paper('flatten', rng.pick(['teal', 'blue'] as ColorName[]));
  bridge.position.set(-35, 20);
  bridge.scale.set(0.7);
  const cup = paper('scoop', 'purple');
  cup.position.set(70, -10);
  cup.scale.set(0.8);
  const s = seedArt();
  s.position.set(70, -15);
  c.addChild(bridge, cup, s);
  return c;
}
export const shapeBuddies: GameModule = {
  id: 'shape-buddies',
  name: 'Shape Buddies',
  titleLine: 'game.shape-buddies',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['shape and function', 'spatial planning', 'testing and revision'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [7],
  describeLevel: (level) => DESCRIPTIONS[level] ?? DESCRIPTIONS[1],
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'On Your friend, my friend, take one friend each. Ask which shape can hold the seed. When the plank is already there, ask what the seed needs at the end. Take turns choosing a friend and testing what its shape does. When the far bank is lower, ask why the flat one did not work this time. Across the wide gap, ask what the two friends made together. At the rocky crack, ask whether one cup could do the job alone. When the stream runs the other way, ask which way the slope has to lean.',
  offScreen:
    'Slide a large soft toy over a cardboard bridge into a bowl. Change the bridge or bowl and try again. For a step down, slide it down a cardboard ramp from a cushion to the floor and into the bowl. For two make one, lay a flat book across two cushions with a bowl at the far end, and roll a large soft ball along it into the bowl. For which way round, turn the ramp to face the other way and see which way the toy slides.',
  hubIcon: () => new WigglyIcon(sticker(1)),
  sticker,
  create: lazyCreate('shape-buddies', () => import('./game')),
};
