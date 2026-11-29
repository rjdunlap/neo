import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { starPoints } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, TAP_TO_TURN, WHICH_BELL } from './logic';
import { lazyCreate } from '../lazy';
import { rampArt, springArt, bellArt } from './common';

/** The journal's spring card: a marble hopping off the spring over a ramp. */
export function chainJournalPicture(): Container {
  const c = new Container();
  const spring = springArt();
  const ramp = rampArt('left', false);
  ramp.position.set(0, 100);
  const arc = new Graphics()
    .moveTo(0, -40)
    .quadraticCurveTo(80, -60, 70, 100)
    .stroke({ width: 7, color: swatch.red.fill, alpha: 0.45, cap: 'round' });
  const marble = new Graphics()
    .circle(56, -50, 19)
    .fill(swatch.red.fill)
    .stroke({ width: 5, color: swatch.red.line });
  c.addChild(ramp, spring, arc, marble);
  return c;
}

class ChainIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const a = rampArt('right', true);
    const b = rampArt('left', false);
    a.scale.set(0.78);
    b.scale.set(0.78);
    a.position.set(-45, -145);
    b.position.set(45, -70);
    const marble = new Graphics()
      .circle(-38, -205, 22)
      .fill(swatch.red.fill)
      .stroke({ width: 5, color: swatch.red.line });
    const bell = bellArt();
    bell.scale.set(0.65);
    bell.position.set(70, -12);
    c.addChild(a, b, marble, bell);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics()
      .poly(starPoints(84, 70, 12))
      .fill(rng.chance(0.5) ? swatch.yellow.light : swatch.teal.light)
      .stroke({ width: 6, color: swatch.yellow.line, join: 'round' }),
  );
  const ramp = rampArt(rng.chance(0.5) ? 'left' : 'right', true);
  ramp.scale.set(0.72);
  ramp.position.set(-10, -5);
  c.addChild(ramp);
  c.addChild(
    new Graphics().circle(34, -55, 17).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line }),
  );
  return c;
}

export const chainReaction: GameModule = {
  id: 'chain-reaction',
  name: 'Chain Reaction',
  titleLine: 'game.chain-reaction',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['prediction', 'cause-and-effect', 'planning', 'revision'],
  bands: ['prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [TAP_TO_TURN, WHICH_BELL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  touchDemo: true,
  coplayHint: 'Before running it, trace the marble with a finger and predict where each ramp will send it.',
  offScreen:
    'Prop up a book as a ramp for a toy ball. Change one part of the setup, predict where the ball will go, then try it.',
  hubIcon: () => new ChainIcon(),
  sticker,
  create: lazyCreate('chain-reaction', () => import('./game')),
};
