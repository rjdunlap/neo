import { Container, Graphics } from 'pixi.js';
import { swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, BIG_LEVEL, BUDDY_LEVEL, DOT_COLORS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';

class DotsIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    const colors: ColorName[] = ['red', 'red', 'blue', 'yellow', 'red', 'blue', 'yellow', 'yellow', 'green'];
    g.moveTo(-60, -170)
      .lineTo(0, -170)
      .lineTo(-60, -110)
      .stroke({ width: 10, color: swatch.red.line, cap: 'round', join: 'round' });
    colors.forEach((k, i) =>
      g
        .circle(-60 + (i % 3) * 60, -170 + Math.floor(i / 3) * 60, 22)
        .fill(swatch[k].fill)
        .stroke({ width: 4, color: swatch[k].line }),
    );
    c.addChild(g);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics();
  for (let i = 0; i < 5; i++) {
    const k = rng.pick(DOT_COLORS);
    g.circle((i - 2) * 46, (i % 2) * 30 - 15, 22)
      .fill(swatch[k].fill)
      .stroke({ width: 4, color: swatch[k].line });
  }
  c.addChild(g);
  return c;
}

export const dotLink: GameModule = {
  id: 'dot-link',
  name: 'Dot Link',
  titleLine: 'game.dot-link',
  region: 'rainbow-meadow',
  challenge: 'hands',
  skills: ['colors', 'fine-motor', 'counting', 'planning'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'Trace the line together and count the dots as you go: "one, two, three, four!"',
  offScreen: {
    all: 'Line up colored blocks or buttons, then count how many of each color.',
    // Under 3: no buttons (small parts).
    lap: 'Line up colored blocks, then count how many of each color.',
    toddler: 'Line up colored blocks, then count how many of each color.',
  },
  hubIcon: () => new DotsIcon(),
  sticker,
  touchDemo: true,
  entryLevels: [BUDDY_LEVEL, BIG_LEVEL],
  create: lazyCreate('dot-link', () => import('./game')),
};
