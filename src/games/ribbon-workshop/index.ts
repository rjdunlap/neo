import { rangeFor } from '../../progress/difficulty';
import { Container, Graphics } from 'pixi.js';
import { RAINBOW, swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { Rng } from '../../engine/random';
import { WigglyIcon } from '../shared';
import type { GameModule } from '../types';
import { giftBox } from './art';
import { LEVELS, CASES_LEVEL, FIT_LEVEL, LONG_LEVEL, SIXTHS_LEVEL, SWITCH_LEVEL, planFor } from './logic';
import { lazyCreate } from '../lazy';

export const ribbonWorkshop: GameModule = {
  id: 'ribbon-workshop',
  name: 'Ribbon Workshop',
  titleLine: 'game.ribbon-workshop',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['fractions', 'equivalent-fractions', 'measurement'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (l) => {
    if (l === FIT_LEVEL)
      return 'How Many Pieces Fit?: measure a three-quarter ribbon with half-spool pieces, then count one and a half pieces';
    if (l === CASES_LEVEL)
      return 'Ribbon Cases: two gifts share one tray; make three quarters twice, then repair it when the order changes to a whole and a half';
    if (l === SWITCH_LEVEL)
      return 'Whole Switch: one ribbon is a half of the short spool and a quarter of the long one; choose the whole, then name the part';
    if (l === SIXTHS_LEVEL)
      return 'Five sixths: fit two gifts to ⅚ from halves, thirds and sixths, splitting pieces into sixths when needed';
    const p = planFor(l);
    if (l === LONG_LEVEL) return `${p.name}: a ribbon past one whole, then the same length as one and a half`;
    return l === 1
      ? `${p.name}: a whole from halves and quarters`
      : l === 2
        ? `${p.name}: a half, then a quarter that needs the scissors`
        : `${p.name}: ¾ as ½ + ¼, then from two halves with a snip`;
  },
  music: STYLES.paint,
  touchDemo: true,
  // All scenes lay out upright through frame.ts's scaled world (src/games/upright-catch-up.test.ts).
  upright: true,
  coplayHint: 'Ask {name} for a length, like "make me three quarters", and watch which pieces make it.',
  offScreen:
    'Fold a paper strip in half and in half again, cut the pieces, and lay them against a whole strip. For Three halves, fold two strips in half, cut one, and lay one whole and one half end to end, then count the halves. For Five sixths, line up a half strip and three equal sixth strips and ask what happens if one sixth is left on the table. For Whole Switch, lay one strip on a strip twice as long, then on one four times as long, and say its name each time. For Ribbon Cases, cut a strip into a half and four quarters, make two three-quarter ribbons, then turn them into a whole and a half without adding any paper. For How Many Pieces Fit?, cut a three-quarter paper strip and measure it with half-strips to see one and a half half-strips fit.',
  hubIcon: () => {
    const c = new Container(),
      g = new Graphics();
    g.circle(0, -70, 46).fill(swatch.pink.fill).stroke({ width: 5, color: swatch.pink.line });
    g.circle(0, -70, 16).fill(wood.fill).stroke({ width: 4, color: wood.line });
    g.moveTo(40, -50).quadraticCurveTo(70, -20, 52, 0).stroke({ width: 14, color: swatch.pink.fill });
    c.addChild(g);
    return new WigglyIcon(c);
  },
  sticker: (seed) => {
    const c = new Container(),
      box = giftBox(RAINBOW[new Rng(seed).int(0, RAINBOW.length - 1)], true);
    box.scale.set(1.4);
    c.addChild(box);
    return c;
  },
  create: lazyCreate('ribbon-workshop', () => import('./game')),
};
