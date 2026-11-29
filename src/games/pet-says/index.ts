import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, type CritterSpec } from '../../art/critter';
import { swatch } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, stickerRecipe, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { Mover } from './common';

/** The pip's mittens at rest, for the hub icon and the stickers, which keep the original drawing. */
const PIP_REST = { left: { x: -128, y: -95 }, right: { x: 128, y: -95 } };

const pipMover = (spec: CritterSpec) => {
  const pet = new Critter(spec);
  return new Mover(pet, pet.sw, PIP_REST);
};

class SaysIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const m = pipMover(CRITTERS.pip);
    m.pet.alive = false;
    m.left.position.set(-70, -300);
    m.right.position.set(150, -210);
    m.scale.set(0.7);
    c.addChild(m);
    const n = musicNote(new Graphics(), 30, swatch.purple.fill);
    n.position.set(120, -230);
    c.addChild(n);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const { color, pose } = stickerRecipe(rng);
  const m = pipMover({ ...CRITTERS.pip, color });
  m.pet.alive = false;

  if (pose === 0) {
    m.left.position.set(-70, -300);
    m.right.position.set(70, -300);
  } else if (pose === 1) {
    m.left.position.set(-20, -112);
    m.right.position.set(20, -112);
  } else m.right.position.set(150, -210);
  m.scale.set(0.62);
  m.y = 90;
  c.addChild(m);
  return c;
}

export const petSays: GameModule = {
  id: 'pet-says',
  name: 'Pet Says',
  titleLine: 'game.pet-says',
  region: 'cozy-village',
  challenge: 'words',
  skills: ['copying actions', 'body words', 'following directions', 'self-control'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [13, 14],
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.quiet,
  // Every level but Pat the pet and Your turn! has the arrow, so the tip names it only for when it shows.
  coplayHint:
    'Stand up and copy the pet with {name}. When a green arrow shows, you tap it for the next move.',
  // Lap opens on level 13, where her touch anywhere is the pat and there is no arrow; levels 1 and 2 keep the grown-up's arrow.
  coplayHintLap: "Copy the pet's moves with {name}. When a green arrow shows, you tap it for the next move.",
  offScreen:
    'Put a sticker or ribbon on one of her hands to match a mitten. Play Simon Says with family names: "Mama says touch your toes!" Freeze dance to any song.',
  hubIcon: () => new SaysIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('pet-says', () => import('./game')),
};
