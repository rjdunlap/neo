import { silenced, STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { iconArt, stickerArt } from './art';
import { describeLevel, LEVELS, stickerPuppet } from './logic';
import { lazyCreate } from '../lazy';

export const puppetStage: GameModule = {
  id: 'puppet-stage',
  name: 'Puppet Stage',
  titleLine: 'game.puppet-stage',
  region: 'music-mountain',
  upright: true,
  challenge: 'words',
  skills: ['pretend-play', 'listening', 'character-voices', 'acting-a-story'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel,
  music: silenced(STYLES.hub),
  coplayHint: "Say hello back in a silly voice when a puppet pops up; {name}'s puppet will answer.",
  offScreen: {
    all: 'A spoon with a paper face is a puppet; give it a voice at dinner.',
    prek: 'Act a picture book with two spoons: you read the page, {name} gives the spoons their voices.',
    school: 'Act a picture book with two spoons: you read the page, {name} gives the spoons their voices.',
  },
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => stickerArt(stickerPuppet(seed)),
  create: lazyCreate('puppet-stage', () => import('./game')),
  touchDemo: true,
};
