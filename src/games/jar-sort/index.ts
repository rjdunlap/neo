import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, ENTRY_LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { fruitArt, JAM, jarArt, slotY } from './common';

class JarIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const jar = jarArt(3);
    jar.position.set(0, -6);
    c.addChild(jar);
    [0, 0, 1].forEach((k, i) => {
      const f = fruitArt(k);
      f.position.set(0, -6 + slotY(i));
      c.addChild(f);
    });
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kind = rng.int(0, 4);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 80).fill(swatch.yellow.light).stroke({ width: 6, color: swatch.yellow.line }),
  );
  const jar = new Graphics()
    .roundRect(-36, -34, 72, 86, 18)
    .fill(JAM[kind])
    .stroke({ width: 5, color: ink })
    .roundRect(-42, -48, 84, 20, 8)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line })
    .roundRect(-26, -6, 52, 30, 8)
    .fill(0xffffff)
    .stroke({ width: 3, color: ink });
  c.addChild(jar);
  const f = fruitArt(kind, 0.55);
  f.position.set(0, 9);
  c.addChild(f);
  return c;
}

export const jarSort: GameModule = {
  id: 'jar-sort',
  name: 'Jar Sort',
  titleLine: 'game.jar-sort',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['planning', 'sorting', 'spatial-reasoning'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'One of you says which fruit to move, and the other moves it.',
  offScreen:
    'Stack two colors of blocks or pom-poms in cups or a cardboard tube and sort them so only the top one can move.',
  hubIcon: () => new JarIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('jar-sort', () => import('./game')),
};
