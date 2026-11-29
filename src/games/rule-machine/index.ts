import { Container, Graphics } from 'pixi.js';
import { ink } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { badge, car, machine } from './art';
import { LEVELS, planFor, stickerPair } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const m = machine();
  m.node.scale.set(0.3);
  m.node.position.set(0, -120);
  const out = car(3, 70);
  out.position.set(95, -60);
  c.addChild(m.node, out);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const { input, b } = stickerPair(seed);
  const m = machine();
  m.badge.addChild(badge({ kind: 'num', b }));
  m.node.scale.set(0.38);
  m.node.position.set(0, -30);
  const inCar = car(input, 64),
    outCar = car(input + b, 64);
  inCar.position.set(-80, 100);
  outCar.position.set(80, 100);
  const a = new Graphics()
    .moveTo(-36, 74)
    .lineTo(36, 74)
    .stroke({ width: 6, color: ink })
    .poly([30, 64, 46, 74, 30, 84])
    .fill(ink);
  c.addChild(m.node, inCar, a, outCar);
  return c;
}

export const ruleMachine: GameModule = {
  id: 'rule-machine',
  name: 'Rule Machine',
  titleLine: 'game.rule-machine',
  region: 'puzzle-peaks',
  challenge: 'logic',
  upright: true,
  skills: ['patterns', 'prediction', 'deduction', 'adding'],
  bands: ['prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: STYLES.hub,
  coplayHint:
    'One of you sends things into the machine, the other says out loud what will come out before it runs. With two machines, each of you hangs one card.',
  offScreen:
    'Guess my rule: one of you thinks of a rule ("I add two"), the other says numbers and hears what comes out, then guesses the rule. Then play it backwards: say what came out and ask what went in.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('rule-machine', () => import('./game')),
  touchDemo: true,
};
