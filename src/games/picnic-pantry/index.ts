import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { CASES, describeLevel, LEVELS, menusThatFit } from './logic';
import { lazyCreate } from '../lazy';

const exampleCase = CASES[0];

export const game: GameModule = {
  id: 'picnic-pantry',
  name: 'Picnic Pantry',
  titleLine: 'game.picnic-pantry',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['planning', 'comparing', 'adding', 'everyday-life'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.stickers,
  upright: true,
  touchDemo: true,
  coplayHint:
    'One of you picks the first dish; the other finds a second that still fits. Then say why the third pair would not.',
  offScreen:
    'With buttons or blocks as pretend ingredients, write two dish cards and see if one pile can make both.',
  hubIcon: () => new WigglyIcon(iconArt(exampleCase)),
  sticker: (seed) => {
    const rng = new Rng(seed);
    const c = rng.pick(CASES);
    return stickerArt(c, rng.pick(menusThatFit(c)));
  },
  create: lazyCreate('picnic-pantry', () => import('./game')),
};
