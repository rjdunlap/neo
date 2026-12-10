import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { block, spinner as spinnerArt } from './art';
import { LEVELS, kindsOf, planFor, stickerSet } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const s = spinnerArt(['duck', 'duck', 'pig', 'pig', 'bunny', 'bunny'], 110);
  s.wheel.rotation = -0.5;
  s.node.position.set(0, -170);
  c.addChild(s.node);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const { wheel, counts } = stickerSet(seed);
  const s = spinnerArt(wheel, 62);
  s.node.position.set(-50, -40);
  c.addChild(s.node);
  kindsOf(wheel).forEach((kind, i) => {
    for (let k = 0; k < counts[i]; k++) {
      const b = block(kind, 30, 22);
      b.position.set(50 + i * 34, 60 - k * 22);
      c.addChild(b);
    }
  });
  return c;
}

export const spinnerFair: GameModule = {
  id: 'spinner-fair',
  name: 'Spinner Fair',
  titleLine: 'game.spinner-fair',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'data', 'graphs', 'comparing'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  // Level 2 brings reading the tallest bar, 3 chance (more of the wheel is a better chance) and 4 sure, maybe and no way
  // (docs/definitions/pet-lessons.md).
  lessons: [2, 3, 4],
  describeLevel: (l) => planFor(l).name,
  music: STYLES.hub,
  coplayHint:
    'Spinner and counter: one of you taps the spins, the other says each critter and points at its bar before the block lands. Before a pick, ask: which would you choose for your favourite? Before a race, ask: is this fair, and how could we make it fair? Before levelling the towers, ask: how tall do you think they will end up? After a run of five, before the next spin, ask: does the spinner know what it did last time? At the hidden wheel, each guess its share after eight spins, then again after forty.',
  offScreen:
    'Flip a coin twenty times and make a mark for each side. Was it fair? How could you tell? For older children: roll two dice twenty times and tally the sums on a paper line from 2 to 12. Which sum came up most, and why? Or roll one die six times, build a tower of bricks for each roll, then share the bricks out until the towers are as level as you can make them: how tall are they? Or flip a coin until it lands the same way four times running and count the flips; then ask what the next flip will be.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('spinner-fair', () => import('./game')),
  touchDemo: true,
  upright: true,
};
