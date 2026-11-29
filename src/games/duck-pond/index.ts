import { Container, Graphics } from 'pixi.js';
import { IllustratedDuck } from '../../art/friends/duck';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, stickerDucks, planFor, LESSON_LEVELS } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { WATER, WATER_EDGE, LILY } from './common';

/** The hub's little pond with two ducks bobbing about. */
class PondIcon extends Container {
  private readonly ducks: IllustratedDuck[] = [];
  private clock = 0;
  private next = 2;

  constructor() {
    super();
    const water = new Graphics()
      .ellipse(0, -30, 150, 52)
      .fill(WATER)
      .stroke({ width: 7, color: WATER_EDGE })
      .circle(-100, -16, 18)
      .fill(LILY.fill)
      .stroke({ width: 3, color: LILY.line });
    this.addChild(water);
    for (const x of [-40, 50]) {
      const d = new IllustratedDuck();
      d.scale.set(0.3);
      d.position.set(x, -28);
      this.ducks.push(d);
      const ripple = new Graphics().ellipse(x, -38, 52, 14).fill(WATER).stroke({ width: 3, color: 0xbfe6ff });
      this.addChild(d, ripple);
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.ducks.forEach((d, i) => {
      d.update(dt);
      d.y = -28 + 3 * Math.sin(this.clock * 2.4 + i * 2);
    });
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 1.8 + Math.random() * 2;
      this.ducks[Math.floor(Math.random() * this.ducks.length)].hop(0.5);
    }
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const n = stickerDucks(rng);
  for (let i = 0; i < n; i++) {
    const d = new IllustratedDuck();
    d.alive = false;
    d.scale.set(0.5);
    d.position.set((i - (n - 1) / 2) * 110, i % 2 ? 14 : 0);
    c.addChild(d);
  }
  c.addChild(
    new Graphics()
      .ellipse(0, -6, 80 + n * 50, 26)
      .fill(WATER)
      .stroke({ width: 5, color: 0xbfe6ff }),
  );
  return c;
}

export const duckPond: GameModule = {
  id: 'duck-pond',
  name: 'Duck Pond',
  titleLine: 'game.duck-pond',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'number-sense', 'adding'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.mode === 'along') return `Count along as ${p.max} ducks hop in`;
    if (p.mode === 'bye') return 'Wave bye-bye as each of five ducks swims off, then count them back';
    if (p.mode === 'friends') return 'One big duck: a touch anywhere brings a friend, up to five';
    if (p.mode === 'make')
      return `Put ${p.min} to ${p.max} ducks in the pond${p.dots ? ' (number and dots)' : ' (number only)'}${p.stop ? ', then tap the check' : ''}`;
    if (p.mode === 'howmany')
      return p.zero
        ? `How many ducks? 0 to ${p.max}, ${p.layouts?.includes('scatter') ? 'dice, rows or scattered' : 'dice or rows'}, dotted pads; some ponds share the water with frogs and ask for just one kind`
        : `How many ducks? ${p.min} to ${p.max}`;
    if (p.mode === 'ten') return 'Make ten: how many more ducks fill the pond to 10?';
    if (p.mode === 'hide') return 'Part and whole: how many ducks hide under the bridge?';
    if (p.mode === 'double')
      return `Doubles: ${p.min} + ${p.min} to ${p.max} + ${p.max} across the bridge, then one more on a side; how many in all?`;
    if (p.mode === 'teen')
      return 'Ten and some more: a full pond of ten and 1 to 9 more; how many in all (11 to 19), or how many past ten?';
    if (p.mode === 'first')
      return 'Who was here first? Some ducks came or swam away; how many were swimming at the start?';
    if (p.mode === 'pairs')
      return 'Pairs: line the ducks up two by two; does every duck have a partner? (even and odd, 2 to 10)';
    if (p.mode === 'compare')
      return `Which side has more? ${p.min} to ${p.max} ducks either side of the bridge pair up one to one; tap the side with more, or "the same"`;
    if (p.mode === 'peek')
      return `Count the peekers: ${p.min} to ${p.max} ducks peek from reeds and leaves; tap each one to ring and count it, then pick the dotted pad. "A few, or lots?" first, never wrong`;
    if (p.mode === 'every')
      return `Every way: send ducks across the bridge and find every way to share ${p.min} to ${p.max} ducks`;
    if (p.mode === 'add')
      return p.subtract
        ? 'Adding and taking away, up to 10, dice, rows or scattered; once, all the ducks swim away'
        : 'Adding, up to 5, the ducks in dice or rows';
    const exhaustive: never = p.mode;
    return exhaustive;
  },
  music: STYLES.hub,
  coplayHint: 'Count out loud with {name}, and touch each duck as you count.',
  coplayHintLap: 'Count out loud as {name} touches each duck: "one, two, three!"',
  offScreen: 'Line up toy ducks or spoons and count them together, touching each one.',
  hubIcon: () => new PondIcon(),
  // 17 (Count the peekers) is played between 6 and 7 by preschool and pre-K; a school save of it starts at school's first level.
  // 18 (Which side has more?) is pre-K's, played between 7 and 8.
  entryLevels: [12, 13, 17, 18],
  touchDemo: true,
  // Count along (1) is where lap and toddler first count ducks, and level 8 is where counting turns into adding: the pet
  // shows each (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  upright: true,
  sticker,
  create: lazyCreate('duck-pond', () => import('./game')),
};
