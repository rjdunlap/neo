import { Container, Graphics } from 'pixi.js';
import { owlArt } from '../../art/animals';
import { wood, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { ENTRY_LEVELS, LEVELS, MARK, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { OWL_COLORS, line, stoneArt } from './common';

class OwlIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    ['red', 'blue', 'yellow'].forEach((color, i) => {
      const cName = color as ColorName;
      const s = stoneArt({ color: cName, shape: MARK[cName]! });
      s.position.set(-90 + i * 90, -10 - i * 18);
      c.addChild(s);
    });
    OWL_COLORS.slice(0, 2).forEach((color, i) => {
      const o = owlArt(color);
      o.alive = false;
      o.scale.set(0.4);
      o.position.set(-90 + i * 180, -14 - i * 36);
      c.addChild(o);
    });
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const nest = new Graphics().ellipse(0, 60, 110, 38).fill(wood.light).stroke(line(wood.line, 6));
  c.addChild(nest);
  const n = rng.int(2, 3);
  for (let i = 0; i < n; i++) {
    const o = owlArt(OWL_COLORS[(i + seed) % OWL_COLORS.length]);
    o.alive = false;
    o.scale.set(0.34);
    o.position.set((i - (n - 1) / 2) * 70, 62);
    c.addChild(o);
  }
  return c;
}

export const owlWalk: GameModule = {
  id: 'owl-walk',
  name: 'Owl Walk Home',
  titleLine: 'game.owl-walk',
  region: 'rainbow-meadow',
  challenge: 'logic',
  skills: ['colors', 'shapes', 'taking turns', 'shared goals', 'comparing distances', 'adding'],
  upright: true,
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => planFor(level).name,
  music: STYLES.lullaby,
  coplayHint:
    'Take turns with {name}: you flip a card, then {name} does. Say the color together, and cheer each owl home.',
  // Lap plays the stepping stones (no cards): the tip and the off-screen idea are about hopping along, not turns.
  coplayHintLap:
    'Tap a stone together with {name} and watch the owl hop. Hum each note, and cheer when it reaches the nest.',
  offScreen: {
    all: 'Play a cooperative board game together, like Hoot Owl Hoot! or First Orchard, where everyone wins together.',
    lap: 'Lay cushions in a row on the floor and help {name} step or crawl from one to the next, all the way to a blanket nest.',
  },
  hubIcon: () => new OwlIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('owl-walk', () => import('./game')),
};
