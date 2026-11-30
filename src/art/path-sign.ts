import { Container, Graphics, Rectangle } from 'pixi.js';
import type { PathStop } from '../content/paths';
import { STOP_COLOR, stopName } from '../content/paths';
import { PATH_SIGN, pathExtent } from '../content/path-layout';
import { landFor } from '../content/lands';
import { landmarkFor } from './lands';
import { cream, grass, ink, swatch, toward, wood } from './palette';
import { label } from '../ui/text';
import { picture } from '../ui/discovery';
import type { GameModule } from '../games/types';

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

const ARM = PATH_SIGN.arm;
const POST_TOP = PATH_SIGN.postTop;
const BADGE = PATH_SIGN.badge;

/** A little cottage for Home's badge (the yard's treehouse is too busy at this size). */
function cottage(): Graphics {
  return new Graphics()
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

/** The sky and near hill of where a path goes, for the window in its badge. */
function lookOf(to: PathStop): { sky: number; far: number; near: number } {
  if (to === 'home') return { sky: 0xbfe6fb, far: 0xcde8a4, near: grass };
  const { sky, hills } = landFor(to).backdrop;
  return { sky: sky[0], far: hills[0], near: hills[hills.length - 1] };
}

/**
 * A path out of a place ("Next door", 2026-11-29): a wooden post in a tuft of grass,
 * an arrow-shaped board in the next place's own colour (`STOP_COLOR`) with its name, and on top a round window looking
 * into that place (its sky, its hills and its landmark), so a child who cannot read still knows where it goes. It
 * stands with its foot at (0, 0); `dir` -1 points left, 1 right. The board, window and post all take the tap. `tick`
 * sways the board and bobs the window a little, so the way on is the thing that moves.
 */
export class PathSign extends Container {
  readonly arm = new Container();
  readonly badge = new Container();
  private t: number;

  constructor(
    readonly to: PathStop,
    readonly dir: -1 | 1,
  ) {
    super();
    const d = dir;
    // Two signs on one screen start their sway out of step.
    this.t = d > 0 ? 1.7 : 0;
    const paint = swatch[STOP_COLOR[to]];

    // Grass tufts round the post's foot.
    const tuft = (x: number, y: number, s: number) => [
      x - 18 * s,
      y,
      x - 12 * s,
      y - 20 * s,
      x - 6 * s,
      y - 2 * s,
      x,
      y - 26 * s,
      x + 6 * s,
      y - 2 * s,
      x + 12 * s,
      y - 18 * s,
      x + 18 * s,
      y,
    ];
    const grassy = new Graphics()
      .poly(tuft(-d * 14, 8, 1))
      .poly(tuft(d * 16, 10, 0.75))
      .fill(swatch.green.fill)
      .stroke(line(swatch.green.line, 2.5));

    const post = new Graphics()
      .roundRect(-13, POST_TOP, 26, -POST_TOP + 6, 7)
      .fill(wood.fill)
      .stroke(line(wood.line, 5))
      .moveTo(-4, POST_TOP + 40)
      .lineTo(-4, -20)
      .stroke(line(wood.line, 2));

    // The board: painted in the place's colour, a pointed end, a pale chevron at the point.
    const x0 = -d * 22;
    const x1 = d * ARM.len;
    const tip = d * 40;
    const top = ARM.y - ARM.h / 2;
    const bot = ARM.y + ARM.h / 2;
    const board = toward(paint.light, paint.fill, 0.35);
    const plank = new Graphics()
      // a darker paper edge under the board, like a second sheet
      .poly([x0, top + 8, x1 - tip, top + 8, x1 + d * 2, ARM.y + 8, x1 - tip, bot + 8, x0, bot + 8])
      .fill(paint.line)
      .poly([x0, top, x1 - tip, top, x1, ARM.y, x1 - tip, bot, x0, bot])
      .fill(board)
      .stroke(line(paint.line, 5))
      .moveTo(x1 - tip - d * 8, ARM.y - 22)
      .lineTo(x1 - d * 22, ARM.y)
      .lineTo(x1 - tip - d * 8, ARM.y + 22)
      .stroke(line(toward(paint.light, 0xffffff, 0.5), 7));
    // Two words stand on two lines, so the name stays large. Fitted from the longest line's letters (about 0.6 of the
    // size each), so it needs no text measuring.
    const text = stopName(to).replace(' ', '\n');
    const name = label(text, 34, ink);
    const room = ARM.len - 22 - Math.abs(tip) - 26;
    const longest = Math.max(...text.split('\n').map((l) => l.length));
    const lines = text.split('\n').length;
    name.scale.set(Math.min(1, room / (longest * 34 * 0.6), (ARM.h - 20) / (lines * 40)));
    name.position.set(x0 + d * (16 + room / 2), ARM.y);
    this.arm.addChild(plank, name);
    // It sways on its nails.
    this.arm.pivot.set(0, ARM.y);
    this.arm.position.set(0, ARM.y);

    // The window: a ring of wood round a circle of the place itself.
    const r = BADGE.r;
    const look = lookOf(to);
    const view = new Container();
    const scene = new Graphics()
      .rect(-r, -r, 2 * r, 2 * r)
      .fill(look.sky)
      .ellipse(-r * 0.5, r * 0.45, r * 0.9, r * 0.4)
      .fill(look.far)
      .ellipse(r * 0.2, r * 0.75, r * 1.3, r * 0.45)
      .fill(look.near);
    const pic = to === 'home' ? cottage() : landmarkFor(to);
    const b = pic.getLocalBounds();
    const fit = Math.min((r * 1.7) / b.width, (r * 1.3) / b.height);
    pic.scale.set(fit);
    // Standing on the near hill.
    pic.position.set(-(b.x + b.width / 2) * fit, r * 0.62 - (b.y + b.height) * fit);
    const mask = new Graphics().circle(0, 0, r - 2).fill(0xffffff);
    view.addChild(scene, pic, mask);
    view.mask = mask;
    const ring = new Graphics()
      .circle(0, 0, r + 4)
      .stroke(line(wood.fill, 14))
      .circle(0, 0, r + 11)
      .stroke(line(wood.line, 4))
      .circle(0, 0, r - 3)
      .stroke(line(paint.line, 4));
    const nails = new Graphics();
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      nails.circle(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), 3.5);
    }
    nails.fill(wood.line);
    // A small peaked cap over the window, like a birdhouse roof, in the place's colour.
    const cap = new Graphics()
      .poly([-r * 0.8, -r + 2, 0, -r - 46, r * 0.8, -r + 2])
      .fill(paint.fill)
      .stroke(line(paint.line, 4));
    const shine = new Graphics()
      .arc(0, 0, r + 4, Math.PI * 1.1, Math.PI * 1.4)
      .stroke({ ...line(cream, 3), alpha: 0.8 });
    this.badge.addChild(cap, view, ring, nails, shine);
    this.badge.position.set(d * BADGE.x, BADGE.y);

    this.addChild(grassy, post, this.arm, this.badge);
    const e = pathExtent(dir);
    this.hitArea = new Rectangle(e.x, e.y, e.w, e.h - 10);
  }

  /** The tag hanging under the board when the next of today's six is this way (`markToday`), or null. */
  today: Container | null = null;

  /**
   * Hangs a card under the board with the game's picture when the next of today's six waits this way, like a card off
   * the yard's notice board: a red top and the game, on two strings. `null` takes it down.
   */
  markToday(mod: Pick<GameModule, 'hubIcon'> | null) {
    this.today?.destroy({ children: true });
    this.today = null;
    if (!mod) return;
    const d = this.dir;
    const tag = new Container();
    const top = ARM.y + ARM.h / 2;
    const card = { w: 108, h: 112, y: top + 22 };
    const strings = new Graphics()
      .moveTo(-22, top - 4)
      .lineTo(-16, card.y)
      .moveTo(22, top - 4)
      .lineTo(16, card.y)
      .stroke(line(wood.line, 3));
    const paper = new Graphics()
      .roundRect(-card.w / 2, card.y, card.w, card.h, 10)
      .fill(0xffffff)
      .stroke(line(swatch.white.line, 4))
      .roundRect(-card.w / 2, card.y, card.w, 22, 8)
      .fill(swatch.red.fill)
      .stroke(line(swatch.red.line, 4))
      .circle(0, card.y + 11, 5)
      .fill(0xffffff);
    const pic = picture(mod as GameModule, 0, card.y + 22 + (card.h - 22) / 2, 78);
    tag.addChild(strings, paper, pic);
    // Under the board, toward its point, swinging from the top of its strings.
    tag.pivot.set(0, top);
    tag.position.set(d * ARM.len * 0.55, top);
    this.today = tag;
    this.addChildAt(tag, this.getChildIndex(this.arm));
  }

  /** A breeze: the board sways a degree or two on its nails and the window bobs. */
  tick(dt: number) {
    this.t += dt;
    if (this.today) this.today.rotation = Math.sin(this.t * 2.1) * 0.06;
    this.arm.rotation = Math.sin(this.t * 1.6) * 0.018 * this.dir;
    this.badge.y = BADGE.y + Math.sin(this.t * 1.1) * 3;
  }

  /** The box the sign covers, standing at its foot, in its own units. */
  static extent(dir: -1 | 1) {
    return pathExtent(dir);
  }
}
