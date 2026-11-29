import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import {
  LEVELS,
  FRIEND_FOR,
  friendScale,
  planFor,
  type FriendWeight,
  type BalanceObservation,
  LESSON_LEVELS,
} from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { line } from './common';

/** A little seesaw for the hub, rocking a duck and a bear. */
function seesawArt(left: FriendWeight, right: FriendWeight, lean = 0): { art: Container; plank: Container } {
  const art = new Container();
  const stand = new Graphics()
    .moveTo(0, -70)
    .lineTo(40, 0)
    .lineTo(-40, 0)
    .closePath()
    .fill(wood.line)
    .stroke(line(0x7a5230, 5));
  const plank = new Container();
  plank.position.set(0, -70);
  plank.addChild(new Graphics().roundRect(-140, -9, 280, 18, 9).fill(wood.fill).stroke(line(wood.line, 5)));
  for (const [x, w] of [
    [-112, left],
    [112, right],
  ] as const) {
    const c = new Critter(CRITTERS[FRIEND_FOR[w]]);
    c.alive = false;
    c.scale.set(friendScale(w) * 0.55);
    c.position.set(x, -8);
    plank.addChild(c);
  }
  plank.rotation = lean;
  art.addChild(stand, plank);
  return { art, plank };
}

/** The two balance observations as still pictures for the discovery journal. */
export function seesawJournalPicture(observation: BalanceObservation): Container {
  const { art } = observation === 'heavy-down' ? seesawArt(1, 4, 0.16) : seesawArt(2, 2, 0);
  art.y = 60;
  return art;
}

class SeesawIcon extends Container {
  private readonly plank: Container;
  private clock = 0;

  constructor() {
    super();
    const { art, plank } = seesawArt(1, 4);
    this.plank = plank;
    this.addChild(art);
  }

  update(dt: number) {
    this.clock += dt;
    this.plank.rotation = 0.12 + 0.06 * Math.sin(this.clock * 1.8);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const light = rng.int(1, 2) as FriendWeight;
  const heavy = rng.int(3, 4) as FriendWeight;
  const flip = rng.chance(0.5);
  const c = new Container();
  const { art } = seesawArt(flip ? heavy : light, flip ? light : heavy, flip ? -0.16 : 0.16);
  art.y = 70;
  c.addChild(art);
  return c;
}

export const seesawBalance: GameModule = {
  id: 'seesaw-balance',
  name: 'Seesaw Balance',
  titleLine: 'game.seesaw-balance',
  region: 'tinker-lab',
  challenge: 'numbers',
  skills: ['comparison', 'measurement', 'equality', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  entryLevels: [12, 13],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.stickers,
  touchDemo: true,
  coplayHint: 'Hold two things with {name}, one in each hand: which is heavier? Then try them on the seesaw.',
  coplayHintLap:
    'Hold two things with {name}, one in each hand, and say which feels heavier. Then try them on the seesaw.',
  offScreen: {
    all: 'Hang two cups from a coat hanger and add spoons or coins until it hangs level.',
    // Under 3: no coins (small parts).
    lap: 'Hang two cups from a coat hanger and add spoons until it hangs level.',
    toddler: 'Hang two cups from a coat hanger and add spoons until it hangs level.',
  },
  hubIcon: () => new SeesawIcon(),
  sticker,
  // Wheee! (12), level with blocks (3) and the mystery box (6) open with the pet's lesson (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  create: lazyCreate('seesaw-balance', () => import('./game')),
};
