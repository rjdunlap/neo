import { silenced, STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS } from './logic';
import { emblem } from './art';
import { lazyCreate } from '../lazy';
import { placePicture } from '../../art/place-objects';

function planIndex(l: number) {
  return Math.max(0, Math.min(7, Math.floor(l) - 1));
}
export const movieNight: GameModule = {
  id: 'movie-night',
  name: 'Movie Night',
  titleLine: 'mn.title',
  region: 'treehouse',
  challenge: 'music',
  skills: [
    'combining pictures and sound',
    'matching sound to a pictured event',
    'choosing what a show includes and puts first',
    'framing what an audience sees',
    'cutting one set of pictures for two audiences',
    'revision',
  ],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) =>
    [
      'Sound for the show: any sound on any picture',
      'Right on time: splash on Duck’s landing',
      'Two moments: knock on the door tap, hello on the wave',
      'Pick the shots: show the find, then the smile',
      'Keep the surprise: the box before it opens',
      'Point the camera: the shed wide, the key close',
      'What they don’t see: Duck out of frame until the last shot',
      'Same footage, two movies: a rainy show for Frog, a sunny ending for Bear',
    ][planIndex(l)],
  music: silenced(STYLES.quiet),
  touchDemo: true,
  upright: true,
  coplayHint:
    'One person places sounds; the other watches, then swap. A grown-up can look away until the premiere and say what they heard.',
  hubIcon: () => placePicture('movie-night'),
  sticker: () => emblem(),
  create: lazyCreate('movie-night', () => import('./game')),
};
