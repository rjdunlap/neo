import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { gardenPatch, pieceArt } from './art';
import { LEVELS, planFor, type PieceId, type Visitor } from './logic';
import { lazyCreate } from '../lazy';
import { smallVisitor } from './common';

function habitatIcon(): Container {
  const c = new Container();
  const patch = gardenPatch();
  patch.scale.set(0.32);
  patch.y = -28;
  const hedge = pieceArt('berry-hedge');
  hedge.scale.set(0.75);
  hedge.position.set(-48, -45);
  const pond = pieceArt('pond-reeds');
  pond.scale.set(0.65);
  pond.position.set(52, -36);
  const bunny = smallVisitor('bunny', 0.25);
  bunny.position.set(0, 10);
  c.addChild(patch, hedge, pond, bunny);
  return c;
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const feature = pieceArt(rng.pick(['berry-hedge', 'pond-reeds'] as PieceId[]));
  feature.scale.set(0.85);
  feature.y = 25;
  const friend = smallVisitor(rng.pick(['bunny', 'duck'] as Visitor[]), 0.3);
  friend.position.set(0, 60);
  c.addChild(feature, friend);
  return c;
}

export const habitatHelpers: GameModule = {
  id: 'habitat-helpers',
  name: 'Habitat Helpers',
  titleLine: 'game.habitat-helpers',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['habitats', 'living-things', 'prediction', 'systems-thinking'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  coplayHint: 'Ask what the visitor still needs: food, water or somewhere safe to shelter.',
  offScreen:
    'Look outdoors for food, water and shelter an animal could use. Watch from a distance and leave wild animals where they are.',
  hubIcon: () => new WigglyIcon(habitatIcon()),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('habitat-helpers', () => import('./game')),
};
