import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { cardArt } from './common';
import { lakePicture } from '../../art/place-objects/lantern-lake';

function icon(seed = 0): Container {
  const c = new Container();
  [6, 7, 13].forEach((rank, i) => {
    const card = cardArt(rank, seed % 2 ? 'purple' : 'teal');
    card.position.set(i === 0 ? 0 : i === 1 ? -56 : 56, i === 0 ? -165 : -55);
    c.addChild(card);
  });
  return c;
}
export const pyramidSolitaire: GameModule = {
  id: 'pyramid-solitaire',
  upright: true,
  name: 'Pyramid Solitaire',
  titleLine: 'game.pyramid-solitaire',
  region: 'puzzle-peaks',
  challenge: 'numbers',
  skills: ['number-complements', 'planning', 'revision'],
  bands: ['grownup'],
  touchDemo: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint:
    'Before lifting a pair, predict which card it will uncover. Can you save a match for that card?',
  offScreen:
    'Draw a small pyramid of numbered paper cards. Lift exposed pairs that make thirteen, or a thirteen by itself.',
  hubIcon: () => lakePicture('pyramid-solitaire'),
  sticker: (seed) => {
    const c = icon(seed);
    c.pivot.set(0, -110);
    c.scale.set(0.65);
    return c;
  },
  create: lazyCreate('pyramid-solitaire', () => import('./game')),
};
