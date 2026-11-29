import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { treeArt } from './common';

class PeekIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .ellipse(0, -30, 120, 44)
        .fill(wood.fill)
        .stroke({ width: 5, color: wood.line })
        .ellipse(0, -44, 120, 44)
        .fill(swatch.green.light)
        .stroke({ width: 5, color: swatch.green.line }),
    );
    const bunny = new Critter(CRITTERS.bunny);
    bunny.alive = false;
    bunny.scale.set(0.34);
    bunny.position.set(-52, -40);
    c.addChild(bunny);
    const tree = treeArt();
    tree.scale.set(0.62);
    tree.position.set(10, -40);
    c.addChild(tree);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const friend = new Critter(
    CRITTERS[rng.pick(['duck', 'pig', 'cat', 'bunny', 'cow', 'dog', 'bear'] as CritterName[])],
  );
  friend.alive = false;
  friend.scale.set(0.42);
  friend.position.set(rng.pick([-1, 1]) * 70, 90);
  const tree = treeArt();
  tree.scale.set(0.7);
  tree.position.set(0, 100);
  c.addChild(tree, friend);
  const g = new Graphics().ellipse(0, 100, 130, 22).fill({ color: ink, alpha: 0.08 });
  c.addChildAt(g, 0);
  return c;
}

export const peekaroundIsland: GameModule = {
  id: 'peekaround-island',
  name: 'Peekaround Island',
  titleLine: 'game.peekaround-island',
  region: 'puzzle-peaks',
  challenge: 'space',
  skills: ['object-permanence', 'perspective', 'spatial-words', 'reasoning'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint: 'Hide a toy behind a cup, then turn the cup around together: "Where did it go? Behind!"',
  offScreen: 'Play hide-and-seek around a chair: "Am I in front of it, behind it, or next to it?"',
  hubIcon: () => new PeekIcon(),
  sticker,
  create: lazyCreate('peekaround-island', () => import('./game')),
};
