import { Graphics } from 'pixi.js';
import { ink, swatch } from './palette';
import { isGalaxyRule, isMatterRule, isPlantRule, type Rule } from '../learning/sorting/rules';
import { plantRuleIcon } from './sort-plants';
import { matterRuleIcon } from './sort-things';
import { galaxyRuleIcon } from './galaxies';

/** A little picture of a rule, for the sign above a hoop. */
export function ruleIcon(rule: Rule): Graphics {
  if (isPlantRule(rule)) return plantRuleIcon(rule);
  if (isMatterRule(rule)) return matterRuleIcon(rule);
  if (isGalaxyRule(rule)) return galaxyRuleIcon(rule);
  const g = new Graphics();
  // A pale head with a little face, so the ears or whiskers read as an animal's and not as a blank disc.
  const head = (color: number) => {
    g.circle(0, 6, 26).fill(color).stroke({ width: 4, color: ink, alpha: 0.5 });
    g.circle(-9, 2, 3.5).circle(9, 2, 3.5).fill(ink);
    g.moveTo(-6, 14).quadraticCurveTo(0, 19, 6, 14).stroke({ width: 2.5, color: ink, cap: 'round' });
  };
  switch (rule) {
    case 'hat':
      g.ellipse(0, 22, 40, 9)
        .fill(ink)
        .roundRect(-24, -28, 48, 50, 6)
        .fill(ink)
        .rect(-24, 6, 48, 8)
        .fill(swatch.red.fill);
      break;
    case 'scarf':
      g.ellipse(0, 4, 38, 14)
        .fill(swatch.blue.fill)
        .stroke({ width: 4, color: swatch.blue.line })
        .roundRect(8, 8, 22, 36, 6)
        .fill(swatch.blue.fill)
        .stroke({ width: 4, color: swatch.blue.line });
      break;
    case 'brown':
    case 'white':
    case 'pink':
    case 'orange':
    case 'yellow': {
      const sw = swatch[rule];
      g.moveTo(-30, 0)
        .bezierCurveTo(-34, -30, 20, -34, 30, -10)
        .bezierCurveTo(40, 20, -10, 34, -24, 22)
        .closePath()
        .fill(sw.fill)
        .stroke({ width: 4, color: sw.line });
      break;
    }
    case 'floppy':
      head(swatch.white.light);
      g.ellipse(-28, 10, 10, 24)
        .ellipse(28, 10, 10, 24)
        .fill(swatch.brown.fill)
        .stroke({ width: 3, color: swatch.brown.line });
      break;
    case 'pointy':
      g.poly([-26, -6, -18, -34, -4, -14])
        .poly([26, -6, 18, -34, 4, -14])
        .fill(swatch.orange.fill)
        .stroke({ width: 3, color: swatch.orange.line, join: 'round' });
      head(swatch.white.light);
      break;
    case 'whiskers':
      head(swatch.white.light);
      for (const s of [-1, 1])
        for (const dy of [-4, 6])
          g.moveTo(s * 12, 10)
            .lineTo(s * 42, 10 + dy * 1.5)
            .stroke({ width: 3, color: ink, cap: 'round' });
      break;
  }
  return g;
}
