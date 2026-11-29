import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, NEAR_FAR_LEVEL, MEADOW_LEVEL, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { SPRING, padArt, starArt } from './common';

class LaunchIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    g.roundRect(-70, -20, 140, 26, 10).fill(wood.fill).stroke({ width: 5, color: wood.line });
    g.moveTo(0, -18);
    for (let i = 1; i <= 6; i++) g.lineTo(i % 2 ? -26 : 26, -18 - i * 18);
    g.lineTo(0, -130).stroke({ width: 9, color: SPRING.line, join: 'round' });
    g.roundRect(-50, -140, 100, 20, 9).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
    const s = starArt(26);
    s.position.set(70, -190);
    const cloud = padArt(90);
    cloud.position.set(-60, -200);
    c.addChild(g, cloud, s);
    super(c);
  }
}

/** A spring, flight and far cloud for the discovery journal's pull-distance card. */
export function launchJournalPicture(): Container {
  const picture = new LaunchIcon();
  picture.rotation = -0.03;
  return picture;
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const cloud = padArt(160);
  cloud.y = 30;
  c.addChild(cloud);
  for (let i = 0; i < 3; i++) {
    const s = starArt(rng.range(14, 24));
    s.position.set(rng.range(-80, 80), rng.range(-120, -50));
    c.addChild(s);
  }
  return c;
}

export const bouncyLaunch: GameModule = {
  id: 'bouncy-launch',
  liveController: true,
  name: 'Bouncy Launch',
  titleLine: 'game.bouncy-launch',
  region: 'tinker-lab',
  challenge: 'hands',
  skills: ['cause-and-effect', 'measurement', 'numbers'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  // Level 13, the flower meadow, is lap's easy opening: carried into an older band it starts that band's first level.
  entryLevels: [NEAR_FAR_LEVEL, MEADOW_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Say "pull... and let go!" together, then guess where {name}\'s pet will land.',
  coplayHintLap:
    'Say "pull... and let go!" as {name} pulls, then point to where you think the pet will land.',
  offScreen: {
    all: 'Roll a ball down a ramp: tilt it more or less and see how far it goes.',
    // School: a build or test with a result, predicting first.
    school:
      'Make a ramp from a book and roll a ball off it. Mark where it lands with a sock, tilt the book and guess the new spot first.',
  },
  hubIcon: () => new LaunchIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('bouncy-launch', () => import('./game')),
};
