import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { tile, WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { cardCritter, claimSign, crateArt } from './art';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { FRIENDS } from './common';

/** The friend on its crate holding up a flipped card with a ring round its creature. */
function friendPicture(seed: number, withCard: boolean): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const crate = crateArt(130, 40);
  const k = new Critter(CRITTERS[rng.pick(FRIENDS)]);
  k.alive = false;
  k.scale.set(0.5);
  c.addChild(crate, k);
  if (withCard) {
    const card = new Container();
    const sub = cardCritter(
      {
        color: rng.pick(['red', 'blue', 'yellow'] as const),
        hat: false,
        wings: rng.chance(0.5),
        spots: rng.chance(0.5),
      },
      0.3,
    );
    sub.y = 40;
    card.addChild(
      tile(90, 110, 'white'),
      sub,
      new Graphics().circle(0, 0, 48).stroke({ width: 6, color: swatch.red.fill }),
    );
    card.position.set(70, -110);
    card.rotation = 0.12;
    c.addChild(card);
  }
  c.y = 30;
  const out = new Container();
  out.addChild(c);
  return out;
}

function hubPicture(): Container {
  const c = new Container();
  const crate = crateArt(120, 40);
  crate.y = 30;
  const sign = claimSign({ q: 'every', attr: 'hat' }, 150, 80);
  sign.y = -40;
  c.addChild(
    new Graphics().rect(-5, -10, 10, 42).fill(wood.fill).stroke({ width: 3, color: wood.line }),
    crate,
    sign,
  );
  return c;
}

export const notAlways: GameModule = {
  id: 'not-always',
  name: 'Not Always',
  titleLine: 'game.not-always',
  region: 'story-grove',
  challenge: 'logic',
  upright: true,
  skills: ['reasoning', 'claims', 'counterexamples', 'listening'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    "Take turns being the friend: one of you says something about all the cards, like 'all of these have hats', and the other finds the one that isn't.",
  offScreen:
    "Line up some toys and say something about all of them, like 'all of these are soft'. Can she find one that isn't?",
  hubIcon: () => new WigglyIcon(hubPicture()),
  sticker: (seed) => friendPicture(seed, true),
  create: lazyCreate('not-always', () => import('./game')),
};
