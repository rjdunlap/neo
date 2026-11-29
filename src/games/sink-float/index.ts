import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { drawTank, thingArt } from './art';
import { rangeFor } from '../../progress/difficulty';
import { HOLD_LEVEL, SINK_LESSONS, SINK_LEVELS, sinkPlan, UPRIGHT_LEVELS, type Thing } from './logic';
import { lazyCreate } from '../lazy';

function tankArt(seed = 1): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics();
  drawTank(g, g, { l: -90, r: 90, top: -150, surface: -100, bottom: 0 });
  c.addChild(g);
  const floater = thingArt(rng.pick(['duck', 'boat', 'ball'] as Thing[]));
  floater.scale.set(0.6);
  floater.position.set(-34, -108);
  const sinker = thingArt(rng.pick(['rock', 'key', 'coin'] as Thing[]));
  sinker.scale.set(0.5);
  sinker.position.set(36, -24);
  c.addChild(floater, sinker);
  return c;
}

export const sinkFloat: GameModule = {
  id: 'sink-float',
  liveController: true,
  name: 'Sink or Float',
  titleLine: 'game.sink-float',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'prediction', 'sorting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  uprightLevels: UPRIGHT_LEVELS,
  levels: (b) => rangeFor(SINK_LEVELS, b),
  entryLevels: [HOLD_LEVEL],
  describeLevel: (l) => sinkPlan(l).name,
  music: STYLES.bubbles,
  coplayHint: 'Before each splash, ask {name}: will it float or sink? Every guess is a good guess.',
  coplayHintLap:
    'Before each splash, say what you think: "I think it will float!" Then watch it with {name}. Every guess is a good guess.',
  offScreen: 'At bath time, test a spoon, a cup, a toy and a sponge: which float and which sink?',
  hubIcon: () => new WigglyIcon(tankArt()),
  touchDemo: true,
  // Level 3 is where she first guesses before a test, level 9 where size stops deciding: the pet runs the experiment first.
  lessons: [...SINK_LESSONS],
  sticker: (seed) => tankArt(seed),
  create: lazyCreate('sink-float', () => import('./game')),
};
