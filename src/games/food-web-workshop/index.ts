import type { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { webIcon } from './art';
import { LEVELS, MEADOW_LEVEL, MEADOW_NAME, caseRecords, makeRound, planFor, type Organism } from './logic';
import { lazyCreate } from '../lazy';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const round = makeRound(rng.int(1, 3), rng);
  const [a, b] = caseRecords(round.webCase);
  const orgs: [Organism, Organism, Organism] = a.to === b.from ? [a.from, a.to, b.to] : [a.to, a.from, b.to];
  const c = webIcon(orgs);
  c.y = 60;
  return c;
}

export const foodWebWorkshop: GameModule = {
  id: 'food-web-workshop',
  name: 'Food Web Workshop',
  titleLine: 'game.food-web-workshop',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['science', 'models', 'reasoning'],
  bands: ['school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => (level === MEADOW_LEVEL ? MEADOW_NAME : planFor(level).name),
  music: STYLES.paint,
  coplayHint:
    'One of you taps a card and tells what you saw; the other makes the arrow. Swap for the next card.',
  offScreen:
    'Draw three pictures on paper (a plant, something that eats it, and something that eats that) and join them with arrows from the food to the eater.',
  hubIcon: () => new WigglyIcon(webIcon()),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('food-web-workshop', () => import('./game')),
};
