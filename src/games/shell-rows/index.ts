import { Container } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon, tile } from '../shared';
import type { GameModule } from '../types';
import { miniBoard } from './art';
import { LEVELS, SHELL_COLORS, planFor, stickerBoard, type Board } from './logic';
import { lazyCreate } from '../lazy';

function icon(): Container {
  const c = new Container();
  const b: Board = ['shell', null, 'pebble', null, 'shell', null, null, null, null];
  const m = miniBoard(b, 62, 'pink');
  m.position.set(0, -110);
  c.addChild(m);
  return c;
}

function sticker(seed: number): Container {
  const c = new Container();
  c.addChild(tile(260, 260, 'white'));
  const { board, line } = stickerBoard(seed);
  c.addChild(miniBoard(board, 62, SHELL_COLORS[seed % SHELL_COLORS.length], line));
  return c;
}

export const shellRows: GameModule = {
  id: 'shell-rows',
  name: 'Shell Rows',
  titleLine: 'game.shell-rows',
  region: 'puzzle-peaks',
  challenge: 'logic',
  upright: true,
  skills: ['planning', 'prediction', 'logic'],
  bands: ['prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => planFor(l).name,
  music: STYLES.hub,
  coplayHint: 'Before she taps, ask "What will the pet do if you go there?" and let the replay answer.',
  offScreen:
    'Noughts and crosses on paper or a steamy window; each of you says out loud which square you are watching, and tries to make two rows at once.',
  hubIcon: () => new WigglyIcon(icon()),
  sticker,
  create: lazyCreate('shell-rows', () => import('./game')),
  touchDemo: true,
};
