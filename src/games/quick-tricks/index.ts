import { Circle, Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { encoreFor } from './second-logic';
import { showFor, THIRD_NAME } from './third-logic';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { line, leafArt, sockArt, plankArt } from './common';
import { placePicture } from '../../art/place-objects';

/** A curtain with a sock, a leaf and a little bridge peeking out, for the hub and stickers. */
function showArt(seed = 1): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics()
    .roundRect(-110, -200, 220, 200, 20)
    .fill(swatch.red.fill)
    .stroke(line(swatch.red.line));
  g.roundRect(-96, -186, 192, 176, 14).fill(0xfff1d6);
  c.addChild(g);
  const leaf = leafArt(110);
  leaf.position.set(-40, -140);
  const sock = sockArt(
    {
      color: rng.pick(['blue', 'yellow', 'purple'] as const),
      pattern: rng.pick(['stripes', 'dots'] as const),
    },
    1,
  );
  sock.position.set(44, -110);
  const plank = plankArt(130);
  plank.position.set(-65, -40);
  c.addChild(leaf, sock, plank);
  c.hitArea = new Circle(0, -100, 110);
  return c;
}

export const quickTricks: GameModule = {
  id: 'quick-tricks',
  name: 'Quick Tricks',
  titleLine: 'game.quick-tricks',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-words', 'matching', 'length', 'problem-solving'],
  // The second and third shows (chunk 31): the first show's rain, sock line and river are drawn for a wide stage.
  upright: true,
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) =>
    showFor(level) === 'second'
      ? encoreFor(level).name
      : showFor(level) === 'third'
        ? THIRD_NAME
        : planFor(level).name,
  music: STYLES.stickers,
  touchDemo: true,
  coplayHint: 'Be the audience! Clap after each trick and ask {name} what happened.',
  offScreen:
    'Put on a tiny show: keep a toy dry under a leaf, match a pair of socks, make a bridge from a book.',
  hubIcon: () => placePicture('quick-tricks'),
  sticker: (seed) => showArt(seed),
  create: lazyCreate('quick-tricks', () => import('./game')),
};
