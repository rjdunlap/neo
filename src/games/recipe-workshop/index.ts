import { Container, Graphics } from 'pixi.js';
import { STYLES } from '../../audio/music';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { drawBowl, spoonArt } from './art';
import { LEVELS, planFor, type Bowl } from './logic';
import { lazyCreate } from '../lazy';

function bowlIcon(seed: number): Container {
  const c = new Container(),
    g = new Graphics();
  const bowl: Bowl = {
    mixed: { [(['berries', 'apple', 'orange'] as const)[Math.abs(seed) % 3]]: 1, base: 1 },
    loose: [],
    top: Math.abs(seed >> 2) % 2 ? 'leaf' : 'star',
    folded: [],
  };
  drawBowl(g, bowl, 180, 130);
  c.addChild(g);
  return c;
}

function hubArt(): Container {
  const c = new Container(),
    g = new Graphics();
  drawBowl(g, { mixed: { berries: 1, base: 1 }, loose: [], top: null, folded: [] }, 150, 110);
  g.y = -60;
  const sp = spoonArt();
  sp.scale.set(0.7);
  sp.position.set(56, -96);
  c.addChild(g, sp);
  return c;
}

function sticker(seed: number): Container {
  const c = bowlIcon(seed);
  c.y = -70;
  const wrap = new Container();
  wrap.addChild(c);
  return wrap;
}

export const recipeWorkshop: GameModule = {
  id: 'recipe-workshop',
  name: 'Recipe Workshop',
  titleLine: 'game.recipe-workshop',
  region: 'cozy-village',
  challenge: 'logic',
  skills: ['sequencing', 'following-directions', 'cause-and-effect', 'everyday-life'],
  upright: true,
  bands: ['toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Card and cook: point to two pots on a pretend card and {name} makes that bowl, then swap.',
  offScreen: 'With pretend kitchen toys, make a bowl from a picture, then tell someone what you did first.',
  touchDemo: true,
  hubIcon: () => new WigglyIcon(hubArt()),
  sticker,
  create: lazyCreate('recipe-workshop', () => import('./game')),
};
