import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { music, STYLES, silenced } from '../../audio/music';
import { pitchColor } from '../../audio/notes';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { Jelly } from './jelly';
import { LEVELS, LONG_FROM, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';
import { COLORS } from './common';

/** The hub's little stage: three jellies bobbing to the music, one singing now and then. */
class JellyStand extends Container {
  private readonly jellies: Jelly[];
  private next = 1;

  constructor() {
    super();
    const riser = new Graphics()
      .roundRect(-160, -20, 320, 34, 14)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line })
      .rect(-146, 12, 292, 20)
      .fill(wood.line);
    this.jellies = [0, 1, 2].map((i) => {
      const c = pitchColor(i, 3);
      const hw = 54 - i * 7;
      const j = new Jelly(c, hw, hw * 1.55);
      j.position.set(-98 + i * 98, -10);
      return j;
    });
    this.addChild(riser, ...this.jellies);
  }

  update(dt: number) {
    const beat = music.beat();
    for (const j of this.jellies) j.update(dt, beat);
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 0.9 + Math.random() * 1.4;
      this.jellies[Math.floor(Math.random() * this.jellies.length)].hit(0.6);
    }
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const color = rng.pick(COLORS);
  const c = new Container();
  const j = new Jelly(color, 70, 108);
  j.update(0, 0.5);
  const note = musicNote(new Graphics(), 64, swatch[rng.pick(COLORS.filter((x) => x !== color))].line);
  note.position.set(78, -130);
  c.addChild(j, note);
  return c;
}

export const jellyDrums: GameModule = {
  id: 'jelly-drums',
  name: 'Jelly Drums',
  titleLine: 'game.jelly-drums',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['cause-effect', 'rhythm', 'sequence-memory'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [17, 10, 14, 15, 16],
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.reverse)
      return `Copy a ${p.length}-note tune backwards, ${p.goal} tunes (the last is ${p.lastLength} notes)`;
    if (p.mode === 'compare') return `Are two ${p.length}-note songs the same or different? ${p.goal} pairs`;
    if (p.mode === 'order' && p.sized)
      return `Line up ${p.length} jellies of different sizes from lowest to highest, ${p.goal} line-ups`;
    if (p.mode === 'order') return `Line up ${p.length} jellies from lowest to highest, ${p.goal} line-ups`;
    if (p.mode === 'finish')
      return `Hear a known song, then tap its last one or two notes to finish it, ${p.goal} songs`;
    if (p.mode === 'answer') return `Every touch gets an echo, ${p.goal} touches`;
    if (p.mode === 'follow') return `Tap each jelly as it glows to play ${p.goal} short songs`;
    if (p.mode === 'which') return `Listen to one note and tap which jelly sang, ${p.goal} sounds`;
    if (p.mode === 'echo' && p.length >= LONG_FROM)
      return `Copy a long ${p.length}-note tune, ${p.goal} tune${p.goal === 1 ? '' : 's'}`;
    if (p.mode === 'wake') return `One big jelly, then friends wake, any touch sings, ${p.goal} notes`;
    return p.mode === 'free' ? `Free play, ${p.goal} notes` : `Copy a ${p.length}-note tune, ${p.goal} tunes`;
  },
  music: silenced(STYLES.jelly),
  coplayHint:
    'Sing along! Big jellies sing low, little jellies sing high. Hum the low one, then the high one, and see if {name} plays it.',
  offScreen: {
    all: 'Make a pots-and-pans band: big pot, low sound; small pot, high sound.',
    // School: a build or test with a result, predicting first.
    school:
      'Line up pots by size and guess which one will sound lowest before you tap it. Then play a tune from low to high.',
  },
  hubIcon: () => new JellyStand(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('jelly-drums', () => import('./game')),
};
