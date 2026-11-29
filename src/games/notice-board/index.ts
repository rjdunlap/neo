import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { boardArt, iconArt, photoArt, pinArt, posterArt, stillCritter } from './art';
import { LEVELS, makeRound, planFor } from './logic';
import { lazyCreate } from '../lazy';

/** The sticker: the board with a poster, the maker's face-pin and a photo beside it. */
function stickerPicture(seed: number): Container {
  const rng = new Rng(seed);
  const item = makeRound(2, rng).items[0];
  const c = new Container();
  const board = boardArt(220, 170);
  board.position.set(-150, -90);
  const poster = posterArt(item, 180, 140);
  poster.position.set(-40, -5);
  const pin = pinArt(item.maker, 44);
  pin.position.set(-110, -55);
  const photo = photoArt({ ...item, truth: rng.chance(0.5) ? 'true' : 'stretched' }, 110, 94);
  photo.position.set(95, 20);
  photo.rotation = 0.1;
  c.addChild(board, poster, pin, photo);
  const k = stillCritter(item.maker, 0.25);
  k.position.set(110, 120);
  c.addChild(k);
  return c;
}

export const noticeBoard: GameModule = {
  id: 'notice-board',
  name: 'Notice Board',
  titleLine: 'game.notice-board',
  region: 'cozy-village',
  challenge: 'words',
  skills: ['media', 'authorship', 'evidence', 'purpose'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  touchDemo: true,
  upright: true,
  coplayHint:
    "Cover most of a picture-book page with your hand and say something about it, like 'this bear is all alone!' Let her guess, lift your hand, then swap.",
  offScreen: 'When you pass a sign or poster together, ask: who made this, and why?',
  hubIcon: () => new WigglyIcon(iconArt()),
  sticker: (seed) => stickerPicture(seed),
  create: lazyCreate('notice-board', () => import('./game')),
};
