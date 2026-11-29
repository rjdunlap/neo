import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, VEHICLES, type Light } from './logic';
import { CAR_COLORS, TrafficLight, carArt } from './art';
import { lazyCreate } from '../lazy';

class GoIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const l = new TrafficLight(false);
    l.set('green');
    l.scale.set(0.8);
    l.position.set(60, 0);
    const car = carArt('blue');
    car.scale.set(0.8);
    car.position.set(-50, -20);
    c.addChild(car, l);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const color = rng.pick(CAR_COLORS);
  const car = carArt(color, rng.pick(VEHICLES));
  car.y = 40;
  const l = new TrafficLight(false);
  l.set(rng.pick(['red', 'green'] as Light[]));
  l.scale.set(0.5);
  l.position.set(80, 0);
  c.addChild(car, l);
  return c;
}

export const stopAndGo: GameModule = {
  id: 'stop-and-go',
  name: 'Stop and Go',
  titleLine: 'game.stop-and-go',
  region: 'cozy-village',
  challenge: 'hands',
  skills: ['self-control', 'colors', 'safety', 'turn-taking'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9, 10],
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.stickers,
  touchDemo: true,
  coplayHint: 'Say it together: "Red means stop! Green means go!" and freeze like statues on red.',
  coplayHintLap: 'Say "Red means stop! Green means go!" and freeze like statues with {name} on red.',
  offScreen: 'Play red light, green light in the hallway: walk on green, freeze on red.',
  hubIcon: () => new GoIcon(),
  sticker,
  create: lazyCreate('stop-and-go', () => import('./game')),
};
