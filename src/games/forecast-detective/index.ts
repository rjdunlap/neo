import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, planFor, stickerWeather } from './logic';
import { lazyCreate } from '../lazy';

export const forecastDetective: GameModule = {
  id: 'forecast-detective',
  name: 'Forecast Detective',
  titleLine: 'game.forecast-detective',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['weather', 'evidence', 'deduction', 'uncertainty'],
  bands: ['school', 'grownup'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: STYLES.quiet,
  coplayHint:
    'One of you is the reporter: open the flaps and say each clue. The other is the forecaster: say which weathers are left, then pick. Swap next round.',
  offScreen:
    'Look out of the window together: which way are the trees bending, and what are the clouds doing? Guess tomorrow’s sky, and see tomorrow.',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => stickerArt(stickerWeather(seed)),
  create: lazyCreate('forecast-detective', () => import('./game')),
  touchDemo: true,
};
