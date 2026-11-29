import { Container, Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { puffs } from '../../art/shapes';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A big round tree on a short trunk: the crown hides whoever stands behind it. */
export function treeArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-22, -70, 44, 80, 12).fill(wood.fill).stroke({ width: 5, color: wood.line });
  c.addChild(g);
  c.addChild(
    puffs(
      new Graphics(),
      [
        [-80, -130, 70],
        [80, -130, 70],
        [0, -100, 75],
        [-55, -215, 75],
        [55, -215, 75],
        [0, -265, 70],
        [0, -180, 90],
      ],
      swatch.green.fill,
      swatch.green.line,
    ),
  );
  const apples = new Graphics();
  for (const [x, y] of [
    [-70, -170],
    [40, -240],
    [75, -120],
    [-20, -130],
  ])
    apples.circle(x, y, 11).fill(swatch.red.fill).stroke({ width: 3, color: swatch.red.line });
  c.addChild(apples);
  return c;
}
