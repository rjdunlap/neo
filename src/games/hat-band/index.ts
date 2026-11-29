import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS, FIRST_CAST } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { musicNote } from '../../art/shapes';
import { silenced, STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { drumArt, hatArt, line } from './art';
import { LEVELS, HATS, planFor, HAT_IDS } from './logic';
import { lazyCreate } from '../lazy';

class HatBandIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .rect(-110, -200, 14, 130)
        .fill(wood.fill)
        .stroke(line(wood.line, 4))
        .rect(96, -200, 14, 130)
        .fill(wood.fill)
        .stroke(line(wood.line, 4))
        .roundRect(-125, -215, 250, 30, 10)
        .fill(swatch.purple.fill)
        .stroke(line(swatch.purple.line, 5))
        .roundRect(-120, -80, 240, 30, 10)
        .fill(wood.light)
        .stroke(line(wood.line, 5)),
    );
    const drum = hatArt('steady');
    drum.position.set(-48, -130);
    const tune = hatArt('cuckoo');
    tune.position.set(52, -126);
    c.addChild(drum, tune);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const names = FIRST_CAST.filter((n) => n !== 'bear' && n !== 'pip');
  const friend = new Critter(CRITTERS[rng.pick(names)]);
  friend.alive = false;
  friend.scale.set(0.5);
  friend.position.set(-20, 80);
  const id = rng.pick(HAT_IDS);
  const hat = hatArt(id);
  hat.scale.set(0.7);
  hat.position.set(-20, 80 - 145);
  const badge = HATS[id].role === 'drum' ? drumArt(0.9) : musicNote(new Graphics(), 40, ink);
  badge.position.set(70, 40);
  c.addChild(friend, hat, badge);
  return c;
}

export const hatBand: GameModule = {
  id: 'hat-band',
  upright: true,
  name: 'Hat Band',
  titleLine: 'game.hat-band',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['listening', 'musical roles', 'texture', 'cause and effect'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  // The band is the music; the island's loop stays silent so it never competes.
  music: silenced(STYLES.jelly),
  coplayHint:
    'One of you puts a hat on the first friend and the other dresses the second; then swap hats. A grown-up can ask "which friend plays the beat?"',
  offScreen:
    'With a willing grown-up, one hums a steady "boom, boom" and the other hums a little tune over it; then swap. Just listening is fine too.',
  hubIcon: () => new HatBandIcon(),
  touchDemo: true,
  sticker,
  create: lazyCreate('hat-band', () => import('./game')),
};
