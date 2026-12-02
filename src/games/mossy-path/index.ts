import { Container, Graphics } from 'pixi.js';
import { turtleArt } from '../../art/animals';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, levelName } from './logic';
import { lazyCreate } from '../lazy';
import { flower } from './common';
import { placePicture } from '../../art/place-objects';

function iconArt(seed = 0): Container {
  const c = new Container(),
    g = new Graphics();
  g.eventMode = 'none';
  g.roundRect(-90, -170, 180, 170, 24)
    .fill(swatch.green.light)
    .stroke({ width: 5, color: swatch.green.line });
  flower(g, -58, -42, 16, seed % 2 ? swatch.purple.fill : swatch.pink.fill);
  flower(g, 60, -132, 14, swatch.white.fill);
  c.addChild(g);
  const t = turtleArt(140);
  t.position.set(0, -80);
  c.addChild(t);
  return c;
}
export const mossyPath: GameModule = {
  id: 'mossy-path',
  name: 'Mossy Path',
  titleLine: 'game.mossy-path',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['spatial-reasoning', 'planning', 'path-coverage', 'maze-planning'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  touchDemo: true,
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  // School opens on the one-step maze (6); a saved 4 or 5 from a younger band starts school there, not at the hardest patch.
  entryLevels: [4, 5, 6, 12],
  describeLevel: levelName,
  music: STYLES.lullaby,
  coplayHint:
    'One person points out a tile that might be cut off; the other chooses the next step. Swap jobs after Undo. In a maze, point at each fork and guess together which way keeps going.',
  coplayHintLap:
    'Any touch makes the turtle take a step. Say "step" for each one as it plods along the moss, then cheer at the pond.',
  offScreen:
    'Draw a small grid on paper. Walk a toy turtle through every square once, ending at a blue pond. Cross out two squares as rocks. Draw a maze with one wrong turn for each other; trace it with a finger first.',
  hubIcon: () => placePicture('mossy-path'),
  sticker: (seed) => {
    const c = iconArt(seed);
    c.pivot.set(0, -85);
    c.scale.set(0.7);
    return c;
  },
  create: lazyCreate('mossy-path', () => import('./game')),
};
