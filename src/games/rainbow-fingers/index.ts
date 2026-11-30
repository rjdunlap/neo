import { Container, Graphics } from 'pixi.js';
import { RAINBOW, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import type { GameModule } from '../types';
import { LEVELS, PAPER, planFor } from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lazyCreate } from '../lazy';

/** The hub's easel, with a rainbow already started. */
class Easel extends Container {
  private clock = 0;
  private readonly board = new Container();

  constructor() {
    super();
    const legs = new Graphics()
      .moveTo(-70, 0)
      .lineTo(-30, -230)
      .moveTo(70, 0)
      .lineTo(30, -230)
      .moveTo(0, -40)
      .lineTo(0, -230)
      .stroke({ width: 12, color: wood.line, cap: 'round' })
      .roundRect(-92, -78, 184, 14, 6)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    const art = new Graphics()
      .roundRect(-80, -150, 160, 124, 10)
      .fill(PAPER)
      .stroke({ width: 6, color: wood.line });
    RAINBOW.forEach((c, i) => {
      const r = 58 - i * 8;
      art
        .moveTo(-r, -46)
        .arc(0, -46, r, Math.PI, 0)
        .stroke({ width: 8, color: swatch[c].fill, cap: 'round' });
    });
    art.circle(-52, -126, 12).fill(swatch.yellow.fill);
    const blobs = new Graphics()
      .circle(-60, -66, 9)
      .fill(swatch.red.fill)
      .circle(-36, -68, 9)
      .fill(swatch.blue.fill)
      .circle(56, -66, 9)
      .fill(swatch.green.fill);
    this.board.addChild(art);
    this.board.y = 0;
    this.addChild(legs, this.board, blobs);
  }

  update(dt: number) {
    this.clock += dt;
    this.board.rotation = 0.015 * Math.sin(this.clock * 1.4);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const palette = new Graphics()
    .moveTo(-90, 10)
    .bezierCurveTo(-100, -80, 60, -100, 92, -30)
    .bezierCurveTo(110, 10, 60, 20, 40, 10)
    .bezierCurveTo(20, 0, 10, 40, 30, 60)
    .bezierCurveTo(-20, 90, -84, 70, -90, 10)
    .closePath()
    .fill(wood.light)
    .stroke({ width: 8, color: wood.line, join: 'round' });
  rng
    .shuffle([...RAINBOW])
    .slice(0, 4)
    .forEach((col, i) =>
      palette.circle([-52, -12, 30, -58][i], [-30, -60, -50, 30][i], 18).fill(swatch[col].fill),
    );
  c.addChild(palette);
  return c;
}

export const rainbowFingers: GameModule = {
  id: 'rainbow-fingers',
  name: 'Rainbow Fingers',
  titleLine: 'game.rainbow-fingers',
  region: 'treehouse',
  challenge: 'hands',
  skills: ['fine-motor', 'creativity'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.mode === 'free') return 'Rainbow painting';
    if (p.mode === 'pots' && p.pots) return 'Two pots: the rainbow and two big colors, each saying its name';
    if (p.mode === 'pots') return 'Paint pots: pick a color and hear its name';
    if (p.mode === 'named') return `Coloring page: "paint the sun yellow", ${p.count} pictures`;
    if (p.mode === 'recall')
      return `Coloring page: "paint the apple" (remember its color), ${p.count} pictures`;
    if (p.memory)
      return `Mix it from memory: ${p.count} pictures, at least one pink or brown, the recipe not told`;
    if (p.mode === 'mix' && p.three)
      return `Brown from all three: pour red, yellow and blue, ${p.count} pictures`;
    if (p.mode === 'mix' && p.white) return `Make it pink: mix red and white, ${p.count} pictures`;
    if (p.mode === 'mix') return 'Mixing colors: red and yellow make orange';
    if (p.mode === 'copy') return 'Copy the picture: paint each part to match a small model, no color words';
    if (p.mode === 'match') return 'Match a paint card by how many drops of each';
    if (p.mode === 'wheel') return 'Color wheel: mix each empty petal from the two colors beside it';
    return 'Paint the pumpkin: remember orange, then mix red and yellow';
  },
  music: STYLES.paint,
  upright: true,
  touchDemo: true,
  coplayHint: 'Say each color as {name} paints it, then find something that color in the room.',
  coplayHintLap: "Guide {name}'s finger in big swoops, then let go and watch.",
  offScreen: {
    all: 'Finger-paint with yogurt and a drop of food coloring on the high-chair tray.',
    preschool: 'Go on a color hunt: find three red things in the house before you paint.',
    prek: 'Squish two colors of play dough together and see what new color comes out.',
    school: 'Put a spoonful of paint on one half of a sheet, fold it, press and open: a butterfly print.',
  },
  hubIcon: () => new Easel(),
  sticker,
  create: lazyCreate('rainbow-fingers', () => import('./game')),
};
