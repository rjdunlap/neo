import { Container, Graphics, Rectangle } from 'pixi.js';
import type { PathStop } from '../content/paths';
import { stopName } from '../content/paths';
import { PATH_SIGN, pathExtent } from '../content/path-layout';
import { landmarkFor } from './lands';
import { cream, grass, ink, swatch, wood } from './palette';
import { label } from '../ui/text';

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

const ARM = PATH_SIGN.arm;
const POST_TOP = PATH_SIGN.postTop;
const BADGE = PATH_SIGN.badge;

/** A little cottage for Home's badge (the yard's treehouse is too busy at this size). */
function cottage(): Graphics {
  return new Graphics()
    .ellipse(0, 34, 70, 14)
    .fill(grass)
    .rect(-38, -16, 76, 50)
    .fill(swatch.yellow.light)
    .stroke(line(wood.line, 4))
    .poly([-50, -12, 0, -56, 50, -12])
    .fill(swatch.red.fill)
    .stroke(line(swatch.red.line, 4))
    .roundRect(-11, 6, 22, 28, 6)
    .fill(wood.fill)
    .stroke(line(wood.line, 3))
    .circle(24, 4, 8)
    .fill(swatch.blue.light)
    .stroke(line(wood.line, 3));
}

/**
 * A path out of a place ("Next door", 2026-11-29): a wooden post at the edge of the ground, an arrow-shaped board
 * pointing off the screen with the next place's name on it, and a round picture of that place on top, so a child who
 * cannot read still knows where it goes. It stands with its foot at (0, 0); `dir` -1 points left, 1 right. The board,
 * badge and post all take the tap.
 */
export class PathSign extends Container {
  readonly arm = new Container();
  readonly badge = new Container();

  constructor(
    readonly to: PathStop,
    readonly dir: -1 | 1,
  ) {
    super();
    const d = dir;
    // A tuft of grass round the post's foot.
    const ground = new Graphics()
      .poly([-34, 6, -26, -18, -16, 2, -6, -26, 4, 2, 14, -20, 22, 2, 32, -14, 38, 6])
      .fill(swatch.green.fill);
    const post = new Graphics()
      .roundRect(-13, POST_TOP, 26, -POST_TOP + 6, 7)
      .fill(wood.fill)
      .stroke(line(wood.line, 5))
      .moveTo(-5, POST_TOP + 40)
      .lineTo(-5, -20)
      .stroke(line(wood.line, 2));
    // The arm: a plank with a pointed end, nailed to the post.
    const x0 = -d * 22;
    const x1 = d * ARM.len;
    const tip = d * 34;
    const top = ARM.y - ARM.h / 2;
    const bot = ARM.y + ARM.h / 2;
    const plank = new Graphics()
      .poly([x0, top, x1 - tip, top, x1, ARM.y, x1 - tip, bot, x0, bot])
      .fill(wood.light)
      .stroke(line(wood.line, 5))
      .moveTo(x0 + d * 16, top + 16)
      .lineTo(x1 - tip - d * 10, top + 16)
      .stroke({ ...line(wood.fill, 2), alpha: 0.7 })
      .circle(0, ARM.y - 22, 5)
      .circle(0, ARM.y + 22, 5)
      .fill(wood.line);
    // Two words stand on two lines, so the name stays large.
    const text = stopName(to).replace(' ', '\n');
    const name = label(text, 34, ink);
    // Fitted from the longest line's letters (about 0.6 of the size each), so it needs no text measuring.
    const longest = Math.max(...text.split('\n').map((l) => l.length));
    const lines = text.split('\n').length;
    name.scale.set(Math.min(1, (ARM.len - 60) / (longest * 34 * 0.6), (ARM.h - 18) / (lines * 40)));
    name.position.set((x0 + x1 - tip) / 2 + d * 8, ARM.y);
    this.arm.addChild(plank, name);
    // The badge: a cream disc in a wooden ring, with the place's picture.
    const disc = new Graphics().circle(0, 0, BADGE.r).fill(cream).stroke(line(wood.line, 7));
    const pic = to === 'home' ? cottage() : landmarkFor(to);
    const b = pic.getLocalBounds();
    const fit = Math.min((BADGE.r * 1.55) / b.width, (BADGE.r * 1.4) / b.height);
    pic.scale.set(fit);
    pic.position.set(-(b.x + b.width / 2) * fit, -(b.y + b.height / 2) * fit);
    this.badge.addChild(disc, pic);
    this.badge.position.set(0, BADGE.y);
    this.addChild(ground, post, this.arm, this.badge);
    const e = pathExtent(dir);
    this.hitArea = new Rectangle(e.x, e.y, e.w, e.h - 10);
  }

  /** The box the sign covers, standing at its foot, in its own units. */
  static extent(dir: -1 | 1) {
    return pathExtent(dir);
  }
}
