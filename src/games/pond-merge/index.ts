import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, describeLevel } from './logic';
import { lazyCreate } from '../lazy';
import { friendArt } from './common';

// ---- The hub icon and the sticker ----

function pondPicture(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .ellipse(0, 20, 130, 40)
      .fill(swatch.blue.light)
      .stroke({ width: 5, color: swatch.blue.line })
      .ellipse(-70, 24, 20, 6)
      .fill({ color: swatch.green.fill, alpha: 0.8 }),
  );
  const swan = friendArt(5);
  swan.scale.set(0.6);
  swan.position.set(20, -22);
  const duckling = friendArt(rng.int(1, 2));
  duckling.scale.set(0.8);
  duckling.position.set(-70, -50);
  c.addChild(swan, duckling);
  return c;
}

class PondMergeIcon extends WigglyIcon {
  constructor() {
    const art = pondPicture(3);
    art.position.set(0, -40);
    super(art);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .ellipse(0, 40, 110, 34)
      .fill(swatch.blue.light)
      .stroke({ width: 5, color: swatch.blue.line })
      .ellipse(rng.range(-60, 60), 48, 16, 5)
      .fill({ color: swatch.green.fill, alpha: 0.8 }),
  );
  const swan = friendArt(5);
  swan.scale.set(0.95);
  swan.position.set(rng.range(-20, 20), -10);
  c.addChild(swan);
  return c;
}

export const game: GameModule = {
  id: 'pond-merge',
  name: 'Pond Merge',
  titleLine: 'game.pond-merge',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['ordering', 'planning', 'revision'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel,
  music: STYLES.bubbles,
  upright: true,
  touchDemo: true,
  coplayHint: 'Guess which two will touch before you let go.',
  offScreen:
    'Sort a handful of coins, buttons or blocks from smallest to biggest, then line up what two of each would make.',
  hubIcon: () => new PondMergeIcon(),
  sticker,
  create: lazyCreate('pond-merge', () => import('./game')),
};
