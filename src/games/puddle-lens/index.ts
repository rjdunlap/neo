import { Circle, Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { handLensArt, leafArt, lensFrame, swimmerArt, viewLayer } from './art';
import { LEVELS, ART_R, looksFor, planFor } from './logic';
import { lazyCreate } from '../lazy';

class LensIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const leaf = leafArt('round', 110, true);
    leaf.y = -80;
    const lens = handLensArt(62);
    lens.position.set(-6, -96);
    c.addChild(leaf, lens);
    super(c);
    this.hitArea = new Circle(0, -90, 110);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const looks = looksFor(rng, false);
  const sample = rng.pick(['leaf', 'drop'] as const);
  const view = viewLayer(sample, sample === 'leaf' ? 4 : 3, looks);
  if (sample === 'drop') {
    const s = swimmerArt(rng.pick(['round', 'long', 'bean'] as const), 150, false);
    s.rotation = rng.range(-0.6, 0.6);
    view.addChild(s);
  }
  view.scale.set(0.42);
  const mask = new Graphics().circle(0, 0, ART_R * 0.42).fill(0xffffff);
  view.mask = mask;
  c.addChild(view, mask, lensFrame(ART_R * 0.42, true));
  return c;
}

export const puddleLens: GameModule = {
  id: 'puddle-lens',
  name: 'Puddle Lens',
  titleLine: 'game.puddle-lens',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['observation', 'magnification', 'scale', 'science'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.bubbles,
  // Every level lays out upright through lensLayout's tall branch (src/games/upright-catch-up.test.ts).
  upright: true,
  touchDemo: true,
  coplayHint:
    'Slide and lens: ask {name} for a view ("show me the little boxes!"), then check it together. At the plant-or-animal slides, guess first: before each turn of the dial, both of you say plant, animal or can\'t tell yet.',
  coplayHintLap:
    'Say what you see each time {name} touches and the lens swells: "Look, little boxes!" Point at it together.',
  offScreen: {
    all: 'Look at a leaf with just your eyes. What would a lens show? Then look at a leaf and a piece of lettuce: which bends, and which stays stiff? Plants are stiff because of their walls.',
    grownup:
      'Find a scale bar or a ruler in a photo, on a map or on a packet, and work out how big one thing in the picture really is.',
  },
  hubIcon: () => new LensIcon(),
  sticker,
  create: lazyCreate('puddle-lens', () => import('./game')),
};
