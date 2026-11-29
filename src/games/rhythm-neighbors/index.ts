import { Container } from 'pixi.js';
import { STYLES, silenced } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { frog, bird } from './common';

/** The journal picture: the woodpecker and the frog that answers it. */
export function neighborsJournalPicture() {
  const c = new Container(),
    b = bird();
  b.scale.set(0.8);
  b.position.set(-100, 0);
  const f = frog(0, 80);
  f.position.set(90, 60);
  c.addChild(b, f);
  return c;
}
export const rhythmNeighbors: GameModule = {
  id: 'rhythm-neighbors',
  liveController: true,
  name: 'Rhythm Neighbors',
  titleLine: 'game.rhythm-neighbors',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['turn-taking', 'rhythm', 'musical-expression'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: silenced(STYLES.jelly),
  coplayHint: 'Let {name} answer the woodpecker with a frog. Any timing is welcome in the first turns.',
  offScreen: 'Take turns knocking on a table. Try a short question and a different answering rhythm.',
  entryLevels: [7, 9],
  hubIcon: () => {
    const c = new Container();
    const f = frog(0);
    f.y = -35;
    c.addChild(f);
    return new WigglyIcon(c);
  },
  touchDemo: true,
  upright: true,
  sticker: (seed) => frog(new Rng(seed).int(0, 1), 80),
  create: lazyCreate('rhythm-neighbors', () => import('./game')),
};
