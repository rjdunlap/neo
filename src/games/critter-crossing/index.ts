import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import { hatArt } from '../../art/props';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';

class CrossingIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .roundRect(-110, -150, 220, 60, 8)
        .fill(wood.fill)
        .stroke({ width: 6, color: wood.line })
        .rect(-26, -190, 52, 170)
        .fill(swatch.blue.fill)
        .roundRect(-60, -148, 120, 40, 6)
        .fill(wood.fill)
        .stroke({ width: 5, color: wood.line }),
    );
    const bear = new Critter(CRITTERS.bear);
    bear.alive = false;
    bear.scale.set(0.3);
    bear.position.set(-70, -50);
    bear.attach(hatArt());
    const cat = new Critter(CRITTERS.cat);
    cat.alive = false;
    cat.scale.set(0.3);
    cat.position.set(70, -50);
    c.addChild(bear, cat);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-90, 10, 180, 40, 8)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line })
      .roundRect(-8, -60, 16, 70, 4)
      .fill(wood.line)
      .moveTo(8, -48)
      .lineTo(70, -48)
      .stroke({ width: 12, color: swatch.red.fill, cap: 'round' }),
  );
  const k = new Critter(CRITTERS[rng.pick(['cow', 'cat', 'dog', 'bunny'] as const)]);
  k.alive = false;
  k.scale.set(0.3);
  k.position.set(-50, 8);
  if (rng.chance(0.5)) k.attach(hatArt());
  c.addChild(k);
  return c;
}

export const critterCrossing: GameModule = {
  id: 'critter-crossing',
  name: 'Critter Crossing',
  titleLine: 'game.critter-crossing',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['deduction', 'using-evidence', 'attributes', 'reasoning'],
  bands: ['preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Ask: who crossed, and who had to wait? What do the ones who crossed have in common? On Be the gate, take turns picking the secret rule.',
  offScreen:
    'Make up a secret rule ("only toys with wheels") and let her try toys at a "bridge"; say yes or no, then let her guess.',
  hubIcon: () => new CrossingIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('critter-crossing', () => import('./game')),
};
