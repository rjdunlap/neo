import { Circle, Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, partSpot, PATIENTS, planFor, type Part } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { line, bandage } from './common';

/** A teddy with a bandage on its head, for the hub and stickers. */
function teddyArt(seed = 1): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const patient = rng.pick(PATIENTS);
  const t = new Critter(CRITTERS[patient]);
  t.alive = false;
  t.scale.set(0.55);
  const b = bandage();
  const at = partSpot(patient, rng.pick(['head', 'tummy'] as Part[]));
  b.position.set(at.x, at.y);
  b.rotation = -0.3;
  t.attach(b);
  const kit = new Graphics().roundRect(52, -66, 76, 60, 12).fill(0xffffff).stroke(line(swatch.red.line, 5));
  kit
    .moveTo(90, -50)
    .bezierCurveTo(76, -60, 70, -44, 90, -24)
    .bezierCurveTo(110, -44, 104, -60, 90, -50)
    .fill(swatch.red.fill);
  c.addChild(t, kit);
  c.hitArea = new Circle(0, -70, 90);
  return c;
}

export const teddyDoctor: GameModule = {
  id: 'teddy-doctor',
  name: 'Teddy Doctor',
  titleLine: 'game.teddy-doctor',
  region: 'cozy-village',
  challenge: 'words',
  skills: ['body-parts', 'empathy', 'listening', 'sequencing'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  upright: true,
  entryLevels: [7],
  coplayHint: 'Be the patient! Tell {name} where it hurts, and say thank you when you feel better.',
  offScreen: {
    all: 'Play doctor with a teddy and a box of plasters: where does it hurt, and what will help?',
    // School: a build or test with a result, predicting first.
    school:
      'Give a teddy a check-up: measure how tall it is with blocks or a ruler, and write it on a chart with what will help.',
  },
  hubIcon: () => new WigglyIcon(teddyArt(1)),
  sticker: (seed) => teddyArt(seed),
  create: lazyCreate('teddy-doctor', () => import('./game')),
};
