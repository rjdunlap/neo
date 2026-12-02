import { Container } from 'pixi.js';
import { Critter } from '../../art/critter';
import { swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { GameModule } from '../types';
import { BARN, LEVELS, planFor, type FriendId } from './logic';
import { lazyCreate } from '../lazy';
import { friendArt } from './common';
import { placePicture } from '../../art/place-objects';

function cardIcon(friend: FriendId, mark: boolean): Container {
  const c = new Container();
  const back = tile(150, 180, 'purple');
  back.circle(0, 0, 44).fill(swatch.purple.light);
  const peeker = friendArt(friend);
  peeker.scale.set(0.7);
  peeker.y = -40;
  for (const k of peeker.children) if (k instanceof Critter) k.alive = false;
  c.addChild(peeker, back);
  if (mark) c.addChild(label('?', 64, swatch.purple.line));
  c.y = -100;
  const out = new Container();
  out.addChild(c);
  return out;
}

export const whoAmI: GameModule = {
  id: 'who-am-i',
  name: 'Who Am I?',
  titleLine: 'game.who-am-i',
  region: 'barnyard',
  challenge: 'logic',
  skills: ['animals', 'attributes', 'classification', 'logic'],
  bands: ['prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  coplayHint:
    'Say the clue in your own words before the pet does, or act it out: flap for wings, waddle for two legs.',
  offScreen: 'In the car, think of an animal and let her ask what it has.',
  hubIcon: () => placePicture('who-am-i'),
  sticker: (seed) => cardIcon(new Rng(seed).pick(BARN), false),
  create: lazyCreate('who-am-i', () => import('./game')),
};
