import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { LINE_COLORS, dominoArt, endArt } from './common';

class DominoIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const end = endArt('bell');
    end.scale.set(0.55);
    end.position.set(58, 0);
    c.addChild(end);
    [
      [-62, 0.15],
      [-30, 0.45],
      [2, 0.8],
    ].forEach(([x, r], i) => {
      const d = dominoArt(i === 2 ? 2 : 1, i === 0 ? swatch.green : swatch.blue, i === 0);
      d.position.set(x, 0);
      d.rotation = r;
      c.addChild(d);
    });
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const color = rng.pick(LINE_COLORS);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.yellow.light).stroke({ width: 6, color: swatch.yellow.line }),
  );
  c.addChild(new Graphics().roundRect(-62, 34, 124, 10, 5).fill(wood.fill));
  const n = rng.int(3, 4);
  for (let i = 0; i < n; i++) {
    const d = dominoArt(i === 0 ? 1 : rng.int(1, 2), i === 0 ? swatch.green : color, i === 0);
    d.scale.set(0.55);
    d.position.set(-52 + i * 22, 36);
    d.rotation = 0.25 + i * 0.12;
    c.addChild(d);
  }
  const bell = endArt('bell');
  bell.scale.set(0.42);
  bell.position.set(46, 38);
  c.addChild(bell);
  return c;
}

export const dominoRun: GameModule = {
  id: 'domino-run',
  name: 'Domino Run',
  titleLine: 'game.domino-run',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['cause-and-effect', 'spacing', 'planning', 'revision'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'One of you stands the dominoes; the other says where the chain will stop before the tap.',
  offScreen:
    'Stand books or wooden blocks in a row. Try a wide gap and a narrow one, then a small block pushing a big one.',
  hubIcon: () => new DominoIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('domino-run', () => import('./game')),
  upright: true,
};
