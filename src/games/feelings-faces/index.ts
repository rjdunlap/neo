import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { makeStar } from '../../creatures/companion';
import { STYLES } from '../../audio/music';
import { WigglyIcon } from '../shared';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { feelingBubble, feelingsSticker } from './art';
import { LEVELS, feelingPlan } from './logic';
import { lazyCreate } from '../lazy';

export const feelingsFaces: GameModule = {
  id: 'feelings-faces',
  name: 'Feelings Faces',
  titleLine: 'game.feelings-faces',
  region: 'cozy-village',
  challenge: 'noticing',
  skills: ['emotions', 'empathy', 'vocabulary'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9],
  describeLevel: (l) => feelingPlan(l).name,
  music: STYLES.paint,
  coplayHint: 'Make the same face as the pet with {name}, and name the feeling together.',
  coplayHintLap: 'Make the same face as the pet with {name}, and name the feeling: "Happy!"',
  offScreen:
    'Make happy, sad, sleepy and surprised faces in a mirror together, and talk about what makes each one happen.',
  hubIcon: () => {
    // Two feeling balloons tied to a little post: happy and sad.
    const c = new Container();
    const stand = new Graphics()
      .roundRect(-8, -50, 16, 50, 5)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .ellipse(0, 0, 50, 10)
      .fill(wood.line);
    const strings = new Graphics();
    c.addChild(strings, stand);
    for (const [feeling, x, y] of [
      ['happy', -46, -128],
      ['sad', 48, -112],
    ] as const) {
      strings
        .moveTo(0, -48)
        .quadraticCurveTo(x * 0.3, (y - 48) / 2, x, y + 46)
        .stroke({ width: 3, color: swatch.white.line });
      const { node, critter } = feelingBubble(makeStar(), feeling);
      critter.update(0);
      critter.alive = false;
      node.scale.set(0.62);
      node.position.set(x, y);
      c.addChild(node);
    }
    return new WigglyIcon(c);
  },
  touchDemo: true,
  upright: true,
  sticker: (seed) => feelingsSticker(seed),
  create: lazyCreate('feelings-faces', () => import('./game')),
};
