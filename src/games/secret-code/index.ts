import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { stoneArt } from './common';
import { placePicture } from '../../art/place-objects';

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-80, -100, 160, 200, 30).fill(0xfff3a0).stroke({ width: 8, color: wood.line }),
  );
  for (let i = 0; i < 3; i++) {
    const s = stoneArt(rng.int(0, 4), 26);
    s.position.set(-50 + i * 50, 0);
    c.addChild(s);
  }
  return c;
}

export const secretCode: GameModule = {
  id: 'secret-code',
  liveController: true,
  name: 'Secret Code',
  titleLine: 'game.secret-code',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['deduction', 'using-evidence', 'colors', 'reasoning'],
  bands: ['preschool', 'prek', 'school'],
  entryLevels: [10],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'After each try, say what the marks tell you: "Red is right! Blue is in the code, but somewhere else."',
  offScreen:
    'Hide three toys in a row behind your back and let her guess the order, saying which ones are in the right spot.',
  hubIcon: () => placePicture('secret-code'),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('secret-code', () => import('./game')),
};
