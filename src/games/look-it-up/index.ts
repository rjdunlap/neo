import { Container, Graphics } from 'pixi.js';
import { wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { animalArt, bookArt, pictureArt } from './art';
import { LEVELS, ANIMALS, planFor, type AnimalId } from './logic';
import { lazyCreate } from '../lazy';

class LookIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const book = bookArt(190, 140);
    book.position.set(-95, -70);
    const tab = new Graphics()
      .roundRect(0, 0, 54, 54, 12)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line });
    tab.position.set(92, -52);
    const cow = animalArt('cow', 66);
    cow.position.set(120, 4);
    cow.scale.set(0.9);
    const lines = new Graphics();
    for (const y of [-28, -4, 20])
      lines.moveTo(-70, y).lineTo(50, y).stroke({ width: 7, color: wood.light, cap: 'round' });
    c.addChild(book, lines, tab, cow);
    super(c);
  }
}

/** An animal beside its baby: the sticker for a finished round. */
function sticker(seed: number): Container {
  const id = new Rng(seed).pick(['cow', 'pig', 'duck', 'rabbit', 'bear', 'frog', 'penguin'] as AnimalId[]);
  const c = new Container();
  const adult = animalArt(id, 150);
  adult.x = -40;
  adult.y = 70;
  const baby = pictureArt(ANIMALS[id].rows.baby.picture);
  baby.position.set(60, 40);
  c.addChild(adult, baby);
  return c;
}

export const lookItUp: GameModule = {
  id: 'look-it-up',
  name: 'Look It Up',
  titleLine: 'game.look-it-up',
  region: 'story-grove',
  challenge: 'words',
  skills: ['text-features', 'informational-reading', 'animal-facts'],
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    "Ask me, I'll look it up: you ask about an animal, she finds its page with her finger on the tabs, then swap.",
  offScreen: 'Find an animal book at home and look for what one animal eats.',
  hubIcon: () => new LookIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('look-it-up', () => import('./game')),
};
