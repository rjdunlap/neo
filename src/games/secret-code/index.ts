import { Container, Graphics } from 'pixi.js';
import { ink, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { markArt } from './marks';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Mark } from './logic';
import { lazyCreate } from '../lazy';
import { stoneArt } from './common';

class CodeIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .roundRect(-90, -200, 180, 200, 30)
        .fill(wood.fill)
        .stroke({ width: 6, color: wood.line }),
    );
    [0, 1, 2].forEach((color, i) => {
      const s = stoneArt(color, 22);
      s.position.set(-55 + i * 55, -100);
      c.addChild(s);
      const m = markArt((['green', 'yellow', 'gray'] as Mark[])[i], 10);
      m.position.set(-40 + i * 55, -80);
      c.addChild(m);
    });
    c.addChild(new Graphics().circle(60, -150, 9).fill(ink));
    super(c);
  }
}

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
  hubIcon: () => new CodeIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('secret-code', () => import('./game')),
};
