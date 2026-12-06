import { Container, Graphics } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { drawFlag, drawJar } from './art';
import { LEVELS, describeLevel, pile } from './logic';
import { lazyCreate } from '../lazy';

/** The hub icon: a jar of pebbles beside three number cards, one of them ringed. */
function icon(): Container {
  const c = new Container();
  const g = new Graphics();
  const rng = new Rng(17);
  drawJar(g, -60, -120, 0.48, pile(34, rng), false);
  for (const [i, n] of [22, 34, 46].entries()) {
    const y = -175 + i * 50;
    g.roundRect(20, y - 20, 70, 40, 10)
      .fill(cream)
      .stroke({ width: 4, color: wood.line });
    if (n === 34) g.roundRect(14, y - 26, 82, 52, 14).stroke({ width: 5, color: swatch.yellow.line });
  }
  c.addChild(g);
  for (const [i, n] of [22, 34, 46].entries()) {
    const t = label(String(n), 26);
    t.position.set(55, -175 + i * 50);
    c.addChild(t);
  }
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const g = new Graphics();
  drawJar(g, -20, 6, 0.72, pile(12 + (seed % 45), new Rng(seed + 5)), true);
  drawFlag(g, 84, -70, 90);
  c.addChild(g);
  return c;
}

export const game: GameModule = {
  id: 'jar-clues',
  name: 'Jar Clues',
  titleLine: 'game.jar-clues',
  region: 'counting-cove',
  challenge: 'logic',
  skills: ['estimating an amount by eye', 'applying a number clue to a whole board', 'odd, even and digits'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.quiet,
  coplayHint:
    'Before the first clue, each of you says a number that is surely too low and one that is surely too high; then one reads the clues aloud and the other crosses off.',
  offScreen:
    'Guess how many spoons are in the drawer or books on a shelf, write three clues about the real count for someone else ("an odd number", "more than 20", "the digits add to 9"), then count together. Use large household things, never small pieces near a young child.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  upright: true,
  touchDemo: true,
  create: lazyCreate('jar-clues', () => import('./game')),
};
