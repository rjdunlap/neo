import { Container, Graphics } from 'pixi.js';
import { turtleArt } from '../../art/animals';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { LEVELS, planFor } from './logic';
import { lazyCreate } from '../lazy';
import { SHELLS } from './common';

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A nest with two small turtles and a sprig. */
class ComebackIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    g.ellipse(0, -40, 90, 34).fill(wood.fill).stroke({ width: 5, color: wood.line });
    g.ellipse(0, -50, 72, 18).fill(wood.light);
    g.moveTo(70, -60)
      .quadraticCurveTo(90, -110, 80, -150)
      .stroke({ width: 6, color: swatch.green.line, cap: 'round' });
    g.ellipse(92, -118, 16, 8).ellipse(70, -96, 16, 8).fill(swatch.green.fill);
    c.addChild(g);
    const a = turtleArt(70),
      b = turtleArt(60, swatch.brown);
    a.position.set(-30, -78);
    b.position.set(30, -74);
    b.rotation = 0.3;
    c.addChild(a, b);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(
    new Graphics().circle(0, 0, 78).fill(swatch.blue.light).stroke({ width: 6, color: swatch.teal.line }),
  );
  const g = new Graphics();
  g.roundRect(-58, 18, 116, 28, 12).fill(wood.fill).stroke({ width: 4, color: wood.line });
  g.ellipse(52, 32, 6, 12).fill(wood.light);
  c.addChild(g);
  const t = turtleArt(70, SHELLS[rng.int(0, SHELLS.length - 1)]);
  t.position.set(rng.int(-20, 20), -8);
  t.rotation = rng.range(-0.4, 0.4);
  c.addChild(t);
  return c;
}

export const speciesComeback: GameModule = {
  id: 'species-comeback',
  upright: true,
  name: 'Species Comeback',
  titleLine: 'game.species-comeback',
  region: 'barnyard',
  challenge: 'logic',
  skills: ['animals', 'logic', 'planning', 'reasoning'],
  bands: ['grownup'],
  inputs: ['touch'],
  touchDemo: true,
  coplayHint:
    'One of you reads the family tree aloud ("who are Lichen\'s grandparents?") while the other pairs the turtles; then swap.',
  offScreen: "Draw your own family's tree and find your cousins on it.",
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.paint,
  hubIcon: () => new ComebackIcon(),
  sticker,
  create: lazyCreate('species-comeback', () => import('./game')),
};
