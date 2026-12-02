import { Circle, Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, GROW_LEVEL, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { FLOWER_COLORS, line, ladybug } from './common';
import { placePicture } from '../../art/place-objects';

/** A small table for the hub: two flowers, a flipper and the ladybug. */
function tableArt(seed = 1): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics()
    .roundRect(-90, -200, 180, 200, 26)
    .fill(swatch.green.line)
    .roundRect(-80, -190, 160, 180, 22)
    .fill(0xb9e3a0);
  c.addChild(g);
  const colors = rng.shuffle([...FLOWER_COLORS]);
  for (const [x, y, k] of [
    [-36, -140, 0],
    [36, -110, 1],
  ] as const) {
    const sw = swatch[colors[k]];
    const f = new Graphics();
    for (let i = 0; i < 6; i++)
      f.circle(x + Math.cos((i * Math.PI) / 3) * 16, y + Math.sin((i * Math.PI) / 3) * 16, 12)
        .fill(sw.fill)
        .stroke(line(sw.line, 3));
    f.circle(x, y, 12).fill(swatch.orange.fill);
    c.addChild(f);
  }
  const bug = ladybug();
  bug.position.set(rng.range(-30, 30), -62);
  bug.scale.set(1.1);
  c.addChild(bug);
  c.hitArea = new Circle(0, -100, 100);
  return c;
}

export const bumperGarden: GameModule = {
  id: 'bumper-garden',
  liveController: true,
  name: 'Bumper Garden',
  titleLine: 'game.bumper-garden',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['cause-effect', 'tracking', 'colors', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [GROW_LEVEL],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  coplayHint: 'Say "flip!" together, and count each flower as it blooms.',
  coplayHintLap: 'Say "flip!" as {name} taps, and count each flower out loud as it blooms.',
  offScreen: 'Roll a ball down a tilted tray with a few cups as bumpers. Which cup does it hit first?',
  hubIcon: () => placePicture('bumper-garden'),
  touchDemo: true,
  sticker: (seed) => tableArt(seed),
  create: lazyCreate('bumper-garden', () => import('./game')),
};
