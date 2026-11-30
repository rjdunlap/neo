import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { LEVELS, BIG_LEVEL, moonPlan } from './logic';
import { lazyCreate } from '../lazy';

export const moonWindow: GameModule = {
  id: 'moon-window',
  name: 'Moon Window',
  titleLine: 'game.moon-window',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['observing', 'moon-appearance', 'matching', 'comparing', 'sequencing', 'models'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [BIG_LEVEL],
  describeLevel: (l) => moonPlan(l).description,
  music: STYLES.lullaby,
  coplayHint: 'Before {name} presses, ask what the Moon will look like later. Then look together.',
  coplayHintLap:
    'Before {name} looks again, say what you think the Moon will look like later. Then look together.',
  offScreen: "Next time you see the Moon, say how much of it is lit. If you can't see it, that counts too.",
  hubIcon: () => new WigglyIcon(iconArt()),
  touchDemo: true,
  sticker: (seed) => stickerArt(seed),
  create: lazyCreate('moon-window', () => import('./game')),
};
