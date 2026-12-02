import { rangeFor } from '../../progress/difficulty';
import { Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { STYLES, silenced } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, songPlan } from './logic';
import { lazyCreate } from '../lazy';
import { rowColor } from './common';
import { placePicture } from '../../art/place-objects';

/** A little song board: a few jelly beads and a note. */
function boardArt(seed = 3): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics()
    .roundRect(-90, -150, 180, 140, 20)
    .fill(cream)
    .stroke({ width: 6, color: swatch.purple.line });
  for (let col = 0; col < 4; col++) {
    const row = rng.int(0, 2);
    const sw = swatch[rowColor(row, 3)];
    g.circle(-60 + col * 40, -118 + row * 38, 15)
      .fill(sw.fill)
      .stroke({ width: 3, color: sw.line });
  }
  g.roundRect(-8, -12, 16, 12, 4).fill(swatch.purple.line);
  const note = musicNote(new Graphics(), 46, swatch.purple.fill);
  note.position.set(90, -160);
  c.addChild(g, note);
  return c;
}

export const songMaker: GameModule = {
  id: 'song-maker',
  name: 'Song Maker',
  titleLine: 'game.song-maker',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['music', 'patterns', 'listening'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8, 11, 12],
  describeLevel: (l) => songPlan(l).name,
  music: silenced(STYLES.jelly),
  coplayHint:
    'Sing along with {name} when the jellies play: up high for the top row, down low for the bottom.',
  offScreen: 'Make a song with pots and spoons, then play it again the same way together.',
  hubIcon: () => placePicture('song-maker'),
  touchDemo: true,
  upright: true,
  sticker: (seed) => boardArt(seed),
  create: lazyCreate('song-maker', () => import('./game')),
};
