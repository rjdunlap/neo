import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import { thingArt } from './art';
import type { GameModule } from '../types';
import { LEVELS, planFor, type Kind } from './logic';
import { lazyCreate } from '../lazy';
import { drawPuddle } from './common';

/* Icon and sticker ------------------------------------------------------------------------------ */

class PuddleIcon extends WigglyIcon {
  private readonly body = new Graphics();
  private readonly shell = thingArt('shell', 44);
  private t = 0;

  constructor() {
    const c = new Container();
    super(c);
    c.addChild(this.body, this.shell);
    drawPuddle(this.body, 150, 0);
  }

  update(dt: number) {
    super.update(dt);
    this.t += dt;
    drawPuddle(this.body, 150, this.t);
    const k = (this.t * 0.5) % 1;
    this.shell.position.set(90 - k * 70, -20 + k * 30);
    this.shell.scale.set(1 - k * 0.5);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics();
  drawPuddle(g, 130, 0);
  g.position.set(-70, 0);
  c.addChild(g);
  const kinds: Kind[] = rng
    .shuffle(['shell', 'pebble', 'starfish', 'leaf', 'boat', 'ball'] as Kind[])
    .slice(0, 3);
  kinds.forEach((kind, i) => {
    const t = thingArt(kind, 30 + i * 16);
    t.position.set(20 + i * 50, 40 - i * 6);
    c.addChild(t);
  });
  return c;
}

export const puddleGobble: GameModule = {
  id: 'puddle-gobble',
  name: 'Puddle Gobble',
  titleLine: 'game.puddle-gobble',
  region: 'puzzle-peaks',
  challenge: 'numbers',
  skills: ['comparison', 'measurement', 'ordering', 'addition', 'planning'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [13],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Name a thing ("Can it soak the ball yet?") before the other one steers there.',
  offScreen: 'Nest cups or bowls: which ones fit inside which? Then line them up smallest to biggest.',
  touchDemo: true,
  hubIcon: () => new PuddleIcon(),
  sticker,
  create: lazyCreate('puddle-gobble', () => import('./game')),
};
