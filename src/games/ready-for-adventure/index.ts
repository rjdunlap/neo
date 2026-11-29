import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { bellPic, drawBag, flagPic, readySticker } from './art';
import { LEVELS, describeReady } from './logic';
import { lazyCreate } from '../lazy';

class ReadyIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bag = new Graphics();
    drawBag(bag, false);
    bag.scale.set(0.9);
    bag.position.set(0, 30);
    const flag = flagPic(0, 0, true);
    flag.scale.set(0.8);
    flag.position.set(-10, -30);
    const bell = bellPic();
    bell.scale.set(0.35);
    bell.position.set(70, -10);
    c.addChild(flag, bag, bell);
    super(c);
  }
}

export const readyForAdventure: GameModule = {
  id: 'ready-for-adventure',
  name: 'Ready for Adventure',
  titleLine: 'game.ready-for-adventure',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['planning', 'sequencing', 'prerequisites', 'everyday-life', 'revision'],
  upright: true,
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: describeReady,
  music: STYLES.paint,
  coplayHint:
    'Point at the card and ask "What does it need first?" Let the child do it, then swap who points. At the top level, ask "What if the parade wanted the bell instead of the drum?" and which one thing to change.',
  offScreen:
    'Which toy would you bring to a pretend parade? What would it need first? Plan three things for a pretend parade; now one changes. What is the smallest fix?',
  hubIcon: () => new ReadyIcon(),
  touchDemo: true,
  sticker: readySticker,
  create: lazyCreate('ready-for-adventure', () => import('./game')),
};
