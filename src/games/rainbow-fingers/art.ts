import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { bowlLook, RECIPES, type JournalMix } from './logic';

/**
 * A journal card's picture for a mix the bowl showed: a blob of each paint in the recipe above the mixing bowl, which holds the
 * color they made (the same look as the bowl in the game, from `bowlLook`).
 */
export function mixJournalPicture(color: JournalMix): Container {
  const c = new Container();
  const recipe = RECIPES[color]!;
  const blobs = new Graphics();
  recipe.forEach((pot, i) => {
    const x = (i - (recipe.length - 1) / 2) * 78;
    blobs.circle(x, -70, 28).fill(swatch[pot].fill).stroke({ width: 4, color: swatch[pot].line });
  });
  const look = bowlLook(recipe)!;
  const bowl = new Graphics()
    .moveTo(-110, 10)
    .quadraticCurveTo(-98, 84, 0, 84)
    .quadraticCurveTo(98, 84, 110, 10)
    .closePath()
    .fill(swatch.white.light)
    .stroke({ width: 5, color: swatch.white.line })
    .ellipse(0, 12, 92, 22)
    .fill(look.fill)
    .stroke({ width: 4, color: look.rim })
    .circle(-36, 8, 7)
    .circle(28, 14, 5)
    .fill({ color: 0xffffff, alpha: 0.6 });
  c.addChild(blobs, bowl);
  return c;
}
