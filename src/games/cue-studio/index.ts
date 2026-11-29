import { Container } from 'pixi.js';
import { RAINBOW, swatch } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { finish as finishArt } from '../../ui/buttons';
import { playIcon } from '../../ui/icons';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor, stickerRecipe, type Cue } from './logic';
import { lazyCreate } from '../lazy';
import { CUE_COLOR, cueIcon } from './common';

class CueIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const tileAt = (cue: Cue, x: number) => {
      const t = finishArt({ w: 96, h: 96, corner: 20 }, swatch[CUE_COLOR[cue]]);
      t.position.set(x, -70);
      const i = cueIcon(cue);
      i.position.set(x, -70);
      c.addChild(t, i);
    };
    tileAt('W', -56);
    tileAt('T', 56);
    const play = finishArt({ radius: 34 }, swatch.green);
    play.position.set(0, -150);
    const p = playIcon();
    p.scale.set(0.6);
    p.position.set(3, -150);
    c.addChild(play, p);
    super(c);
  }
}

function sticker(seed: number): Container {
  const { cue, color } = stickerRecipe(new Rng(seed));
  const c = new Container();
  const sw = swatch[RAINBOW[color]];
  c.addChild(finishArt({ w: 150, h: 150, corner: 30 }, sw));
  const icon = cueIcon(cue);
  icon.scale.set(icon.scale.x * 1.5);
  c.addChild(icon);
  return c;
}

export const cueStudio: GameModule = {
  id: 'cue-studio',
  name: 'Cue Studio',
  titleLine: 'game.cue-studio',
  region: 'tinker-lab',
  challenge: 'logic',
  skills: ['following a sequence of instructions', 'choosing a command', 'order', 'changing a plan'],
  bands: ['prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.quiet,
  coplayHint:
    'Ask {name} what the pet will do before pressing Play, then watch together. Take turns choosing a move.',
  offScreen:
    'Take turns giving each other a two-move show to act out: "wave, then turn around". Then swap the order.',
  hubIcon: () => new CueIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: lazyCreate('cue-studio', () => import('./game')),
};
