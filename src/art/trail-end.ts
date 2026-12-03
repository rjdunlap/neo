import { Container, Graphics, Rectangle } from 'pixi.js';
import type { PathStop } from '../content/paths';
import { STOP_COLOR, stopName } from '../content/paths';
import { PEEK, peekBox } from '../content/path-layout';
import { landFor, type Rect } from '../content/lands';
import { landmarkFor } from './lands';
import { yardTreehouse } from './home/yard';
import { cream, ink, swatch } from './palette';
import { label } from '../ui/text';

/** The far hill and the near ground of where a trail goes, for the corner of it that peeks in. */
function lookOf(to: PathStop): { far: number; near: number } {
  if (to === 'home') return { far: 0xcde8a4, near: 0x9bd47e };
  const { hills } = landFor(to).backdrop;
  return { far: hills[Math.max(0, hills.length - 2)], near: hills[hills.length - 1] };
}

/**
 * Where a place's trail leaves the screen ("Next door", the scenery pass of 2026-12-02, replacing the signposts): a
 * corner of the place next door peeks in at the edge (its own hill and ground, and its landmark, or Home's treehouse,
 * cut off by the edge), and the trail runs off through it under a cream pill with the place's name and a round arrow in
 * that place's colour (`STOP_COLOR`), so a child who cannot read still sees where it goes. Its origin is where the trail
 * meets the screen's edge; `dir` -1 is the left edge, 1 the right. The whole corner takes the tap, and `tick` nudges
 * the arrow outward now and then, so the way on is the thing that moves.
 */
export class TrailEnd extends Container {
  readonly pill = new Container();
  /** An empty mark at the middle of the corner, where a tap (or a test's tap) lands well inside it. */
  readonly door = new Container();
  private readonly arrow = new Container();
  private t: number;

  static box(dir: -1 | 1): Rect {
    return peekBox(dir);
  }

  /**
   * `scene` makes it the way to another scene of the same place (a place made of scenes, 2026-12-02): that scene's name,
   * and a picture of something in it, in place of the place next door's.
   */
  constructor(
    readonly to: PathStop,
    readonly dir: -1 | 1,
    readonly scene?: { name: string; picture: Container; page: number },
  ) {
    super();
    const d = dir;
    // x for a distance `u` in from the edge.
    const X = (u: number) => -d * u;
    this.t = d > 0 ? 1.3 : 0;
    const look = lookOf(to);
    const ground = new Graphics()
      .ellipse(X(50), -96, 160, 74)
      .fill(look.far)
      .ellipse(X(30), -22, 196, 66)
      .fill(look.near);
    const pic = scene ? scene.picture : to === 'home' ? yardTreehouse() : landmarkFor(to);
    const b = pic.getLocalBounds();
    const fit = Math.min(240 / b.width, 196 / b.height);
    pic.scale.set(fit);
    // Its middle a little in from the edge, so the edge cuts it like a window onto the place.
    pic.position.set(X(52) - (b.x + b.width / 2) * fit, -40 - (b.y + b.height) * fit);

    const paint = swatch[STOP_COLOR[to]];
    const words = (scene ? scene.name : stopName(to)).split(' ');
    const lines = words.length > 1 ? [words[0], words.slice(1).join(' ')] : [words[0]];
    const name = label(lines.join('\n'), 30, ink);
    // Sized from its letters (about 0.6 of the size each), so it needs no text measuring.
    const room = PEEK.w - 16 - 58;
    const natural = Math.max(...lines.map((l) => l.length)) * 30 * 0.6;
    const k = Math.min(1, room / natural);
    name.scale.set(k);
    const w = natural * k + 30 + 50;
    const h = Math.max(54, lines.length * 36 * k + 18);
    // The arrow sits at the pill's outer end, toward the edge; the name fills the rest.
    const outer = 10;
    const x0 = d < 0 ? outer : -outer - w;
    const back = new Graphics().roundRect(x0, -h / 2, w, h, Math.min(26, h / 2)).fill(cream);
    const dot = new Graphics()
      .circle(0, 0, 21)
      .fill(paint.fill)
      .moveTo(-d * 5, -9)
      .lineTo(d * 5, 0)
      .lineTo(-d * 5, 9)
      .stroke({ width: 5, color: cream, cap: 'round', join: 'round' });
    this.arrow.addChild(dot);
    this.arrow.position.set(d < 0 ? x0 + 28 : x0 + w - 28, 0);
    name.position.set(d < 0 ? x0 + 50 + (w - 50) / 2 - 6 : x0 + (w - 50) / 2 + 6, 1);
    this.pill.addChild(back, this.arrow, name);

    this.addChild(ground, pic, this.pill);
    const e = peekBox(dir);
    this.hitArea = new Rectangle(e.x, e.y, e.w, e.h);
    this.door.position.set(e.x + e.w / 2, e.y + e.h / 2);
    this.addChild(this.door);
    this.eventMode = 'static';
    this.cursor = 'pointer';
  }

  /** Now and then the arrow nudges toward the edge, twice, then rests. */
  tick(dt: number) {
    this.t += dt;
    const k = this.t % 3;
    this.arrow.pivot.x = k < 0.8 ? -this.dir * Math.abs(Math.sin(k * Math.PI * 2.5)) * 5 : 0;
  }
}
