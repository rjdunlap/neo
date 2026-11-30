import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { letterPicture } from '../../art/letter-pictures';
import { rangeFor } from '../../progress/difficulty';
import { LEVELS, PLANS, SHAPE_LEVEL, stickerLetter, trailLevel } from './logic';
import { lazyCreate } from '../lazy';

function trailArt(): Container {
  const c = new Container();
  const a = label('A', 180, swatch.purple.fill);
  a.y = -95;
  c.addChild(
    a,
    new Graphics()
      .circle(60, -160, 20)
      .fill(swatch.yellow.fill)
      .ellipse(40, -175, 16, 10)
      .ellipse(80, -175, 16, 10)
      .fill(swatch.teal.light),
  );
  return c;
}
export const letterTrails: GameModule = {
  id: 'letter-trails',
  name: 'Letter Trails',
  titleLine: 'game.letter-trails',
  region: 'story-grove',
  challenge: 'words',
  skills: ['letters', 'fine-motor', 'writing'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  entryLevels: [SHAPE_LEVEL],
  upright: true,
  describeLevel: (l) => PLANS[trailLevel(l) - 1].name,
  music: STYLES.paint,
  offScreen: 'Draw large letters with a finger in sand or on a foggy window, saying the letter together.',
  hubIcon: () => new WigglyIcon(trailArt()),
  sticker: (seed) => letterPicture(stickerLetter(seed)),
  create: lazyCreate('letter-trails', () => import('./game')),
  touchDemo: true,
};
