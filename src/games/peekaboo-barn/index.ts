import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, STICKER_ANIMALS, planFor, ENTRY_LEVELS, type CoverKind } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { GRASS, CRITTER_SCALE, POSE, line, drawCover } from './common';

/** The hub's barn, with someone popping up from behind the haystack now and then. */
class BarnIcon extends Container {
  private readonly peeker = new Container();
  private critter: Critter;
  private clock = 0;
  private next = 1.5;
  private turn = 0;

  constructor() {
    super();
    const red = 0xd9534f;
    const barn = new Graphics()
      .poly([-130, -150, -40, -230, 50, -150])
      .fill(0x9e2f2c)
      .stroke(line(0x7a2422))
      .rect(-118, -155, 156, 155)
      .fill(red)
      .stroke(line(0x9e2f2c))
      .roundRect(-78, -100, 76, 100, 6)
      .fill(0x6b2b2a)
      .stroke(line(0xffffff, 5));
    this.critter = new Critter(CRITTERS.cow);
    this.critter.scale.set(0.34);
    this.peeker.addChild(this.critter);
    this.peeker.position.set(78, 60);
    const hay = new Graphics()
      .moveTo(10, 0)
      .bezierCurveTo(10, -70, 40, -92, 78, -92)
      .bezierCurveTo(116, -92, 146, -70, 146, 0)
      .closePath()
      .fill(0xf2c94c)
      .stroke(line(0xc99a2e, 5))
      .roundRect(0, -4, 160, 76, 10)
      .fill(GRASS);
    this.addChild(barn, this.peeker, hay);
  }

  update(dt: number) {
    this.clock += dt;
    this.critter.update(dt);
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 3;
      this.turn++;
      const who = STICKER_ANIMALS[this.turn % STICKER_ANIMALS.length];
      this.critter.destroy({ children: true });
      this.critter = new Critter(CRITTERS[who]);
      this.critter.scale.set(0.34);
      this.peeker.addChild(this.critter);
      this.critter.cheer();
    }
    // Up for a second and a half, then down again.
    const t = 3 - this.next;
    const up = t < 0.3 ? t / 0.3 : t < 1.8 ? 1 : t < 2.1 ? 1 - (t - 1.8) / 0.3 : 0;
    this.peeker.y = 60 - up * 140;
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const who = new Critter(CRITTERS[rng.pick(STICKER_ANIMALS)]);
  who.alive = false;
  who.scale.set(CRITTER_SCALE);
  who.y = POSE.peek;
  c.addChild(who, drawCover(rng.pick(['hay', 'bush', 'door'] as CoverKind[]), false));
  return c;
}

export const peekabooBarn: GameModule = {
  id: 'peekaboo-barn',
  name: 'Peekaboo Barn',
  titleLine: 'game.peekaboo-barn',
  region: 'barnyard',
  challenge: 'noticing',
  skills: ['object-permanence', 'animal-words', 'memory'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.door) return 'One big house: touch anywhere to see who pops out';
    if (p.mode === 'free') return `Tap to find who's hiding, ${p.spots} hiding places`;
    if (p.mode === 'went')
      return '"Where did it go?" Watch an animal hop behind one of two hiding places, then tap where it went';
    if (p.mode === 'sound')
      return '"Who says moo?" Hear a sound, then find the animal that makes it, two animals peeking';
    if (p.mode === 'hide')
      return 'Hide it yourself: drag an animal to any of three hiding places, then watch it get found. Nothing is wrong';
    if (p.mode === 'find') return `"Where's the cow?" with ${p.spots} animals peeking`;
    if (p.mode === 'top')
      return `"Whose ears?" Find the one asked for from the top of its head, ${p.spots} animals`;
    if (p.mode === 'swap')
      return `"Switcheroo!" Follow a house as ${p.swaps === 1 ? 'two trade' : `houses trade ${p.swaps} times`} places, ${p.spots} houses`;
    if (p.mode === 'pair') return '"Guess who!" Find the animal that fits both clues, four animals';
    if (p.mode === 'clue')
      return `"Who is sleepy?" "Who has spots?" Find the one a clue describes, ${p.spots} animals`;
    return `Remember who hid where, ${p.spots} hiding places`;
  },
  music: STYLES.hub,
  coplayHint:
    'Make the animal sounds together: "Moo!" Then say its name. When a friend is sleepy or singing, make that face together.',
  offScreen: 'Play peekaboo with stuffed animals under a blanket. Ask "Where did the cow go?"',
  entryLevels: ENTRY_LEVELS,
  touchDemo: true,
  hubIcon: () => new BarnIcon(),
  sticker,
  create: lazyCreate('peekaboo-barn', () => import('./game')),
};
