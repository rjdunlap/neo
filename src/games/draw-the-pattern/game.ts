import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, type ColorName } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { offTrail, startArrow, tuneStep } from '../../learning/tracing/feedback';
import type { Point } from '../../learning/tracing/strokes';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  DOT_HIT,
  REVEAL,
  RING_R,
  SCRATCH_EVERY,
  STRIP_W,
  botRoute,
  chooseOrder,
  continuationStroke,
  hintStretch,
  isChoice,
  spokenCore,
  layoutFor,
  lengthTo,
  levelOf,
  markCount,
  nextDot,
  toPaper,
  pathOf,
  planFor,
  stones,
  stripsFor,
  tolerance,
  wrongReached,
  type Layout,
  type PieceId,
  type Rect,
  type Strip,
  type Stroke,
  type UnitKind,
} from './logic';
import { BEHIND, PAPERS, SKY, drawPiece, drawScene, sprout } from './art';
import { CRAYONS, Crayon } from './common';

/** One stroke's drawing state: which way round (or which candidate), and how far the crayon has come. */
interface Track {
  stroke: Stroke;
  order: number | null;
  progress: number;
  tried: boolean;
}

interface Drag {
  id: number;
  prev: Point;
  missed: boolean;
  stopped: boolean;
  travel: number;
  outside: boolean;
  mark: Point[] | null;
}

/** Where a strip's piece goes in the host's picture, in the picture's 0–1 units. */
type Slot = Rect;

/** Each level's picture: one slot per strip, in round order. */
function slotsFor(level: number, strips: readonly Strip[]): Slot[] {
  const l = levelOf(level);
  if (l === 1) return strips.map((_, i) => ({ x: 0.04, y: 0.56 + i * 0.13, w: 0.92, h: 0.12 }));
  const top = { x: 0.04, y: 0.3, w: 0.92, h: 0.34 },
    low = { x: 0.04, y: 0.66, w: 0.92, h: 0.28 };
  // Level 2 puts a sky piece (washing, rain) above a ground one; level 3 a zigzag above a wave (the kite's tail flies
  // above both); level 4 a circle top-right or a wheel on the right, clear of the loops.
  const at: Partial<Record<PieceId, Slot>> = {
    ground: { x: 0.04, y: 0.74, w: 0.92, h: 0.1 },
    washing: { x: 0.04, y: 0.1, w: 0.92, h: 0.1 },
    road: { x: 0.04, y: 0.76, w: 0.92, h: 0.1 },
    fence: { x: 0.12, y: 0.44, w: 0.76, h: 0.3 },
    rain: { x: 0.12, y: 0.46, w: 0.76, h: 0.26 },
    candles: { x: 0.3, y: 0.44, w: 0.4, h: 0.16 },
    crown: { x: 0.2, y: 0.32, w: 0.6, h: 0.28 },
    snake: { x: 0.04, y: 0.68, w: 0.92, h: 0.22 },
    tail: { x: 0.3, y: 0.08, w: 0.62, h: 0.18 },
    sun: { x: 0.62, y: 0.06, w: 0.3, h: 0.3 },
    balloon: { x: 0.64, y: 0.06, w: 0.24, h: 0.26 },
    wheel: { x: 0.64, y: 0.32, w: 0.24, h: 0.24 },
    sheep: { x: 0.04, y: 0.58, w: 0.92, h: 0.3 },
    clouds: { x: 0.04, y: 0.08, w: 0.54, h: 0.2 },
    smoke: { x: 0.14, y: 0.08, w: 0.42, h: 0.24 },
    window: { x: 0.27, y: 0.6, w: 0.2, h: 0.2 },
    house: { x: 0.14, y: 0.48, w: 0.46, h: 0.44 },
    roof: { x: 0.08, y: 0.12, w: 0.58, h: 0.36 },
    ribbon: { x: 0.14, y: 0.44, w: 0.5, h: 0.44 },
    present: { x: 0.14, y: 0.44, w: 0.5, h: 0.44 },
    bow: { x: 0.29, y: 0.24, w: 0.2, h: 0.2 },
    mast: { x: 0.3, y: 0.12, w: 0.26, h: 0.5 },
    cabin: { x: 0.14, y: 0.62, w: 0.56, h: 0.16 },
    sail: { x: 0.45, y: 0.18, w: 0.2, h: 0.4 },
    bridge: { x: 0.04, y: 0.5, w: 0.92, h: 0.3 },
    bunting: { x: 0.04, y: 0.08, w: 0.92, h: 0.2 },
    // Level 9: the kite flies top-right, clear of the rain cloud; the treasure mark lies on the grass below the rain.
    kite: { x: 0.7, y: 0.03, w: 0.2, h: 0.18 },
    treasure: { x: 0.34, y: 0.76, w: 0.32, h: 0.14 },
    // Level 11: the snail on the grass at the left; the glasses up in the sky, or the racetrack on the grass at the right.
    snail: { x: 0.06, y: 0.5, w: 0.34, h: 0.24 },
    glasses: { x: 0.24, y: 0.1, w: 0.52, h: 0.2 },
    racetrack: { x: 0.56, y: 0.6, w: 0.4, h: 0.3 },
  };
  // Level 5's two strips, whatever they are, stack one above the other, a sky piece on top when only the second is one.
  if (l === 5) return SKY.has(strips[1].piece) && !SKY.has(strips[0].piece) ? [low, top] : [top, low];
  // Level 10's zigzag stands above its line, whichever ground, road or washing line that is.
  if (l === 10) return strips.map((s) => at[s.piece] ?? top);
  return strips.map((s, i) => at[s.piece] ?? (i === 0 ? top : low));
}

class DrawThePattern implements Game {
  private readonly level: number;
  private readonly plan: ReturnType<typeof planFor>;
  private readonly tol: number;
  private layout: Layout;
  private readonly back = new Graphics();
  private readonly paper = new Container();
  private readonly sheetG = new Graphics();
  private readonly guideG = new Graphics();
  private readonly inkG = new Graphics();
  private readonly flowersG = new Graphics();
  private readonly cueG = new Graphics();
  private crayon: Crayon;
  private readonly spark = new Graphics();
  private readonly picture = new Container();
  private readonly sceneG = new Graphics();
  private readonly piecesG = new Graphics();
  private readonly layer = new Container();

  private strips: Strip[];
  private slots: Slot[];
  private index = 0;
  private tracks: Track[] = [];
  /** Her strokes, in the order she draws them (the pet's own strokes are drawn already). */
  private cur = 0;
  private placed = new Set<number>();
  /** What she drew on each finished strip, for its piece in the picture. */
  private drawn: Point[][][] = [];

  // Level 1
  private marks: Point[][] = [];
  private lifts = 0;

  // The pet's part, as it draws it: how far (0–1), and whether it is a faint demonstration of a whole shape.
  private show: { k: number; faint: boolean } | null = null;
  private memoryAlpha = 1;
  private reveal = -1;

  private drag: Drag | null = null;
  /** Level 10: the crayon is drawing itself to a tapped dot. */
  private tapping = false;
  private busy = true;
  private finished = false;
  private misses = 0;
  private hints = 0;
  private wrong = 0;
  private glow = false;
  private sparkShown = false;
  private clock = 0;
  private lastEvent = 0;
  private wiggle = 0;
  private scratchAt = 0;
  private note = -1;
  private paperColor: ColorName = 'yellow';
  private crayonColor: ColorName = 'purple';

  constructor(private readonly ctx: GameContext) {
    this.level = levelOf(ctx.level);
    this.plan = planFor(this.level);
    this.tol = tolerance(this.level);
    this.layout = layoutFor(ctx.view);
    this.strips = stripsFor(this.level, ctx.rng);
    // The how-to card's demonstration plays one strip.
    if (ctx.demo) this.strips = this.strips.slice(0, 1);
    this.slots = slotsFor(this.level, this.strips);
    this.crayon = new Crayon(this.crayonColor);

    this.paper.addChild(
      this.sheetG,
      this.guideG,
      this.flowersG,
      this.inkG,
      this.cueG,
      this.crayon,
      this.spark,
    );
    this.picture.addChild(this.sceneG, this.piecesG);
    for (const g of [
      this.back,
      this.sheetG,
      this.guideG,
      this.inkG,
      this.flowersG,
      this.cueG,
      this.spark,
      this.sceneG,
      this.piecesG,
    ])
      g.eventMode = 'none';
    this.paper.eventMode = 'none';
    this.layer.eventMode = 'static';
    this.layer.on('pointerdown', (e) => this.down(e));
    this.layer.on('globalpointermove', (e) => this.move(e));
    this.layer.on('pointerup', (e) => this.up(e));
    this.layer.on('pointerupoutside', (e) => this.up(e));
    // Pixi does not pass a cancelled touch on, so the window is watched for it.
    this.ctx.listen(window, 'pointercancel', this.cancel, { capture: true });
    // A tap on the picture: the pet draws its part again and says what to do. Not a hint.
    onTap(
      this.picture,
      () => {
        if (!this.busy && !this.drag && !this.tapping && !this.finished) void this.petDraws();
        // Level 1: a tap there while the pet is drawing still rings.
        else if (this.busy && this.plan.mode === 'mark' && !this.finished) sfx.bell(5, 0.1);
      },
      { cooldown: 600 },
    );
    ctx.stage.addChild(this.back, this.paper, this.picture, this.layer);
    this.nextStrip();
    this.resize(ctx.view);
  }

  private get strip(): Strip {
    return this.strips[this.index];
  }
  private get s() {
    return this.layout.strip.s;
  }
  /** The stroke she is on, or null at level 1 and between strips. */
  private get track(): Track | null {
    return this.plan.mode === 'mark' ? null : (this.tracks[this.cur] ?? null);
  }

  private instructLine(): LineId {
    if (this.plan.mode === 'mark') return 'draw.instruct.mark';
    if (this.plan.mode === 'own') return 'draw.instruct.own';
    if (this.plan.mode === 'choose') return 'draw.instruct.next';
    if (this.plan.mode === 'dots') return 'draw.instruct.dots';
    if (this.strip.memory) return 'draw.instruct.memory';
    if (this.level === 6) return 'draw.instruct.shape';
    if (this.strip.strokes[0].kind === 'post') return 'draw.instruct.down';
    if (this.strip.strokes[0].kind === 'slant') return 'draw.instruct.slant';
    if (this.strip.strokes[0].kind === 'x-back') return 'draw.instruct.shape';
    if (this.strip.strokes[0].kind === 'spiral') return 'draw.instruct.spiral';
    if (this.strip.strokes[0].kind === 'eight') return 'draw.instruct.eight';
    return 'draw.instruct.ring';
  }

  private nextStrip() {
    this.paperColor = PAPERS[(this.index * 3 + this.level) % PAPERS.length];
    const crayon = CRAYONS[(this.index * 3 + this.level) % CRAYONS.length];
    if (crayon !== this.crayonColor) {
      this.crayonColor = crayon;
      const next = new Crayon(crayon);
      this.paper.addChildAt(next, this.paper.getChildIndex(this.crayon));
      this.crayon.destroy({ children: true });
      this.crayon = next;
    }
    this.wrong = 0;
    this.glow = false;
    this.sparkShown = false;
    this.reveal = -1;
    this.memoryAlpha = 1;
    this.marks = [];
    this.lifts = 0;
    this.tracks = this.strip.strokes
      .filter((s) => s.lead < s.orders[0].length - 1)
      .map((stroke) => ({ stroke, order: null, progress: stroke.lead, tried: false }));
    this.cur = 0;
    this.note = -1;
    this.scratchAt = 0;
    this.flowersG.clear();
    this.drawPaper();
  }

  /* ------------------------------------------------------------ drawing */

  private pts(p: Point): [number, number] {
    return [p[0] * this.s, p[1] * this.s];
  }

  private drawPaper() {
    // A finished round can still be resized (the device turns while the picture shows).
    if (!this.strip) return;
    const s = this.s,
      g = this.sheetG.clear(),
      c = swatch[this.paperColor];
    g.roundRect(0, 0, STRIP_W * s, s, 14)
      .fill(c.light)
      .stroke({ width: 4, color: c.line });
    // A curl at each end: the strip is a paper banner.
    g.ellipse(0, s / 2, 10, s / 2)
      .fill(c.fill)
      .ellipse(STRIP_W * s, s / 2, 10, s / 2)
      .fill(c.fill);
    this.drawGuide();
    this.drawInk();
  }

  /** The dashes she follows, faint candidates at levels 7–8, and level 5's stepping stones. */
  private drawGuide() {
    const g = this.guideG.clear();
    if (this.plan.mode === 'mark') return;
    const width = this.level <= 3 ? 9 : 7;
    this.tracks.forEach((t, i) => {
      if (i < this.cur) return;
      const st = t.stroke;
      if (isChoice(st)) {
        st.orders.forEach((o, k) => {
          if (this.glow && i === this.cur && k === st.right) this.line(g, o, 22, swatch.yellow.fill, 0.55);
          // Level 12's hint lights the next stretch of both paths while she has not chosen, then of hers.
          if (this.glow && i === this.cur && st.right === undefined && (t.order === null || t.order === k))
            this.line(g, hintStretch(o, t.progress), 22, swatch.yellow.fill, 0.55);
          if (t.order === null || t.order === k)
            this.dashes(g, o.slice(t.order === k ? t.progress : 0), 6, 0.38);
        });
        return;
      }
      const pts = pathOf(st, t.order);
      if (this.strip.memory && i === this.cur) {
        if (this.memoryAlpha > 0) this.dashes(g, pts.slice(t.progress), width, 0.7 * this.memoryAlpha);
        if (this.reveal > t.progress) this.dashes(g, pts.slice(t.progress, this.reveal + 1), width, 0.7);
        for (const p of stones(pts, st.lead)) {
          if (pts.indexOf(p) <= t.progress) continue;
          g.circle(...this.pts(p), 9).fill({ color: ink, alpha: 0.55 });
        }
        return;
      }
      this.dashes(g, pts.slice(t.progress), width, 0.7);
      // Level 10: the dots still to reach (the shining one is drawn by the cue).
      for (const d of st.dots ?? []) if (d > t.progress) g.circle(...this.pts(pts[d]), 16).fill(ink);
    });
    // Level 12: the whole strip lights from the left while the pet says her pattern back.
    if (this.light > 0) {
      const all = this.strip.strokes.flatMap((st) =>
        pathOf(st, this.tracks.find((x) => x.stroke === st)?.order ?? null),
      );
      this.line(
        g,
        all.slice(0, Math.max(2, Math.floor(this.light * all.length))),
        30,
        swatch.yellow.fill,
        0.6,
      );
    }
  }
  /** Level 12: how far along the strip the light has come as the pet says her pattern back (0 for none). */
  private light = 0;

  /** The pet's part and hers, in the crayon's color. */
  private drawInk() {
    const g = this.inkG.clear(),
      mine = swatch[this.crayonColor].fill;
    const show = this.show;
    for (const st of this.strip.strokes) {
      const t = this.tracks.find((x) => x.stroke === st);
      const pts = pathOf(st, t?.order ?? null);
      // Level 12: the pet's repeats are in its own colour, so the picture shows where her unit ends.
      const color = this.strip.own && st.lead > 0 ? swatch[this.petColor()].fill : mine;
      // The pet's part: drawn as it goes, or all of it once it has.
      let upto = st.lead;
      if (show && !show.faint)
        upto = Math.min(st.lead, Math.floor(show.k * this.petLength()) - this.petBefore(st));
      if (upto > 0) this.line(g, pts.slice(0, upto + 1), 11, color);
      if (t && t.progress > st.lead) this.line(g, pts.slice(st.lead, t.progress + 1), 11, color);
    }
    if (show?.faint) {
      const at = this.faintAt(show.k);
      if (at && at.i > 0) this.line(g, at.pts.slice(0, at.i + 1), 11, mine, 0.45);
    }
    for (const m of this.marks) {
      if (m.length === 1) g.circle(...this.pts(m[0]), 9).fill(mine);
      else this.line(g, m, 14, mine);
    }
    this.placeCrayon();
  }

  /** The pet's colour at level 12: one that is neither the paper's nor her crayon's. */
  private petColor(): ColorName {
    return (['purple', 'orange', 'green'] as const).find(
      (c) => c !== this.paperColor && c !== this.crayonColor,
    )!;
  }

  /**
   * The faint demonstration at `k` (0–1): the path it runs and how far along. A shape runs its one way; a level-12 place
   * runs its up path, then its down path, so it shows the choice and chooses nothing.
   */
  private faintAt(k: number): { pts: Point[]; i: number } | null {
    const t = this.track;
    if (!t) return null;
    const both = this.plan.mode === 'own' && t.stroke.orders.length === 2;
    const o = both && k >= 0.5 ? 1 : 0,
      u = both ? (k >= 0.5 ? 2 * k - 1 : 2 * k) : k;
    const pts = t.stroke.orders[o];
    return { pts, i: Math.floor(u * (pts.length - 1)) };
  }

  /** Checkpoints the pet draws on this strip, in all, and before a stroke. */
  private petLength() {
    return this.strip.strokes.reduce((n, st) => n + st.lead, 0);
  }
  private petBefore(stroke: Stroke) {
    let n = 0;
    for (const st of this.strip.strokes) {
      if (st === stroke) break;
      n += st.lead;
    }
    return n;
  }

  private line(g: Graphics, pts: readonly Point[], width: number, color: number, alpha = 1) {
    if (pts.length < 2) return;
    g.moveTo(...this.pts(pts[0]));
    for (const p of pts.slice(1)) g.lineTo(...this.pts(p));
    g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
  }

  /** A dashed line along the points, about 16 units on and 12 off. */
  private dashes(g: Graphics, pts: readonly Point[], width: number, alpha: number) {
    if (pts.length < 2) return;
    const s = this.s;
    let run = 0,
      on = true;
    g.moveTo(pts[0][0] * s, pts[0][1] * s);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      run += Math.hypot(b[0] - a[0], b[1] - a[1]) * s;
      if (on) g.lineTo(b[0] * s, b[1] * s);
      else g.moveTo(b[0] * s, b[1] * s);
      if (run >= (on ? 16 : 12)) {
        run = 0;
        on = !on;
      }
    }
    g.stroke({ width, color: ink, alpha, cap: 'round' });
  }

  private placeCrayon() {
    const c = this.crayon,
      show = this.show;
    if (show) {
      // While the pet draws, the crayon rides along its line.
      const at = this.petPoint(show);
      if (at) {
        c.visible = true;
        c.position.set(...this.pts(at.here));
        c.rotation = Math.atan2(at.ahead[1] - at.here[1], at.ahead[0] - at.here[0]);
      }
      return;
    }
    if (this.plan.mode === 'mark') {
      c.visible = !this.busy && !this.finished;
      c.position.set(STRIP_W * this.s * 0.5, this.s * 0.5);
      c.rotation = -0.5;
      return;
    }
    const t = this.track;
    c.visible = !!t && !this.finished && !this.busy;
    if (!t) return;
    const pts = pathOf(t.stroke, t.order),
      here = pts[t.progress],
      ahead = pts[Math.min(pts.length - 1, t.progress + 3)];
    c.position.set(...this.pts(here));
    if (ahead !== here) c.rotation = Math.atan2(ahead[1] - here[1], ahead[0] - here[0]);
  }

  /** Where the crayon is along the pet's part. */
  private petPoint(show: { k: number; faint: boolean }): { here: Point; ahead: Point } | null {
    if (show.faint) {
      const at = this.faintAt(show.k);
      if (!at) return null;
      return { here: at.pts[at.i], ahead: at.pts[Math.min(at.pts.length - 1, at.i + 3)] };
    }
    let n = Math.floor(show.k * this.petLength());
    for (const st of this.strip.strokes) {
      if (n <= st.lead && st.lead > 0) {
        const p = st.orders[0];
        return { here: p[n], ahead: p[Math.min(p.length - 1, n + 3)] };
      }
      n -= st.lead;
    }
    return null;
  }

  private drawPicture() {
    const { w, h } = this.layout.picture;
    this.sceneG.clear();
    drawScene(this.sceneG, w, h);
    const g = this.piecesG.clear();
    const order = this.strips
      .map((_, i) => i)
      .sort((a, b) => +BEHIND.has(this.strips[b].piece) - +BEHIND.has(this.strips[a].piece));
    for (const i of order) {
      const strip = this.strips[i];
      const r = this.slots[i],
        slot = { x: r.x * w, y: r.y * h, w: r.w * w, h: r.h * h };
      if (this.placed.has(i)) drawPiece(g, strip, this.drawn[i], slot, false);
      // Level 1's marks, and level 12's pattern (an outline would show her an answer), wait as a blank slot.
      else if (this.plan.mode === 'mark' || strip.own)
        g.rect(slot.x, slot.y + slot.h * 0.5, slot.w, slot.h * 0.5).fill({ color: 0xffffff, alpha: 0.5 });
      else drawPiece(g, strip, this.ghostPaths(strip), slot, true);
    }
  }

  /** The soft outline of a strip's piece before it is drawn. */
  private ghostPaths(strip: Strip): Point[][] {
    return strip.strokes.map((st) => st.orders[st.right ?? 0]);
  }

  /* ------------------------------------------------------------ the pet's part */

  /** The pet draws its part of the strip (or shows a whole shape faintly), then holds the crayon out. */
  private async petDraws() {
    this.busy = true;
    const t = this.track;
    // A shape with no part of the pet's (the circle, the cross, square and triangle, level 12's places) is shown faintly first.
    const faint = !!t && t.progress === 0 && this.petLength() === 0;
    if (this.plan.mode === 'mark' || this.petLength() > 0 || faint) await this.petAnimates(faint);
    if (this.strip.memory) {
      // Level 5: after the pet's part the dashes fade out over a second; the stepping stones stay.
      const fade = { a: 1 };
      this.ticker = () => {
        this.memoryAlpha = fade.a;
        this.drawGuide();
      };
      await this.ctx.tw.to(fade, { a: 0 }, { duration: 1 });
      this.ticker = null;
      this.memoryAlpha = 0;
      this.drawGuide();
    }
    this.busy = false;
    this.placeCrayon();
    void this.ctx.instruct(this.instructLine());
  }
  private ticker: (() => void) | null = null;

  /**
   * The pet's crayon runs its part (or a faint demonstration). At levels 7–8 it says each unit as it draws it, and at 12
   * each unit of the repeats it draws after her places.
   */
  private async petAnimates(faint: boolean) {
    const anim = { k: 0 };
    this.show = { k: 0, faint };
    let said = -1;
    const units =
      this.plan.mode === 'choose'
        ? this.strip.strokes[0].units
        : this.plan.mode === 'own' && !faint
          ? this.strip.strokes.at(-1)!.units
          : undefined;
    const ticker = () => {
      if (!this.show) return;
      this.show.k = anim.k;
      const step = Math.min(4, Math.floor(anim.k * 5));
      if (step !== this.note) {
        this.note = step;
        sfx.bell(5 + step, 0.1);
      }
      if (units) {
        const u = Math.min(units.length - 1, Math.floor(anim.k * units.length));
        if (u !== said) {
          said = u;
          void this.ctx.say(`draw.unit.${units[u]}` as LineId);
        }
      }
      this.drawInk();
    };
    this.ticker = ticker;
    const seconds = units ? 0.8 * units.length : faint && this.plan.mode === 'own' ? 2.4 : 1.6;
    await this.ctx.tw.to(anim, { k: 1 }, { duration: seconds, ease: ease.inOutSine });
    this.ticker = null;
    this.show = null;
    this.note = -1;
    this.drawInk();
  }

  /* ------------------------------------------------------------ input */

  private local(e: FederatedPointerEvent): Point {
    const p = this.paper.toLocal(e.global);
    return [p.x / this.s, p.y / this.s];
  }

  private down(e: FederatedPointerEvent) {
    // Level 1: a touch while the pet takes its turn or a strip flies to the picture is answered, never dropped.
    if (this.busy && this.plan.mode === 'mark' && !this.finished && !palmOnGlass()) return this.heldTouch(e);
    if (this.busy || this.finished || this.drag || palmOnGlass()) return;
    this.lastEvent = this.clock;
    if (this.plan.mode === 'mark') {
      // A touch anywhere draws at once, at the nearest place on the paper: a pat is a dot.
      const p = toPaper(this.local(e));
      this.drag = {
        id: e.pointerId,
        prev: p,
        missed: false,
        stopped: false,
        travel: 0,
        outside: false,
        mark: [p],
      };
      this.marks.push(this.drag.mark!);
      sfx.brush();
      this.drawInk();
      return;
    }
    // A touch on the crayon (or its ring) carries on; anywhere else the crayon wiggles to show where it is.
    const p = this.local(e);
    const t = this.track;
    if (!t || this.tapping) return;
    const at = pathOf(t.stroke, t.order)[t.progress];
    // Level 10: a tap on the shining dot draws the crayon to it.
    const dot = nextDot(t.stroke, t.progress);
    if (dot !== null) {
      const d = pathOf(t.stroke, t.order)[dot];
      if (Math.hypot(p[0] - d[0], p[1] - d[1]) <= DOT_HIT / this.s) return void this.drawToDot(t, dot);
    }
    if (Math.hypot(p[0] - at[0], p[1] - at[1]) > (RING_R + 12) / this.s) {
      this.wiggle = 0.5;
      sfx.tick();
      return;
    }
    this.drag = {
      id: e.pointerId,
      prev: at,
      missed: false,
      stopped: false,
      travel: 0,
      outside: false,
      mark: null,
    };
    // The tip dents the paper.
    this.crayon.scale.set(0.92);
    this.inkG.circle(...this.pts(at), 7).fill(swatch[this.crayonColor].fill);
  }

  private move(e: FederatedPointerEvent) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id || this.busy || this.finished) return;
    this.lastEvent = this.clock;
    const to = this.local(e);
    if (d.mark) {
      // Level 1's layer covers the screen, so the lift always arrives; off the paper the line runs along its edge.
      const at = toPaper(to),
        last = d.mark.at(-1)!,
        step = Math.hypot(at[0] - last[0], at[1] - last[1]);
      if (step < 0.02) return;
      d.mark.push(at);
      this.scratch(step);
      this.drawInk();
      return;
    }
    d.outside = to[0] < -0.3 || to[0] > STRIP_W + 0.3 || to[1] < -0.4 || to[1] > 1.4;
    const t = this.track;
    if (!t || d.stopped) return;
    const before = t.progress,
      pts = pathOf(t.stroke, t.order);
    const next = chooseOrder(t.stroke, t.order, t.progress, d.prev, to, this.tol);
    t.order = next.order;
    t.progress = next.progress;
    d.prev = to;
    if (t.progress === before) {
      if (!d.missed && offTrail(to, pts[t.progress], this.tol)) {
        d.missed = true;
        this.stray();
      }
      return;
    }
    this.advanced(t, before);
  }

  private scratch(step: number) {
    this.scratchAt += step * this.s;
    if (this.scratchAt >= SCRATCH_EVERY) {
      this.scratchAt = 0;
      sfx.brush();
    }
  }

  private advanced(t: Track, before: number) {
    const pts = pathOf(t.stroke, t.order);
    this.scratch(lengthTo(pts, t.progress) - lengthTo(pts, before));
    const step = tuneStep(t.progress - t.stroke.lead, pts.length - t.stroke.lead);
    if (step !== this.note) {
      this.note = step;
      sfx.bell(5 + step, 0.12);
    }
    if (this.reveal >= 0 && t.progress >= this.reveal) {
      this.reveal = -1;
    }
    if (t.order !== null && wrongReached(t.stroke, t.order, t.progress, this.tol)) {
      void this.wrongStroke(t);
      return;
    }
    this.drawGuide();
    this.drawInk();
    if (t.progress === pts.length - 1) this.strokeDone();
  }

  private up(e: FederatedPointerEvent) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.release();
  }

  /** Level 1, while the strip is not hers yet: a bell and a puff of stars where she touched. Nothing is counted. */
  private heldTouch(e: FederatedPointerEvent) {
    const now = this.clock;
    if (now - this.heldAt < 0.15) return;
    this.heldAt = now;
    this.heldNote = (this.heldNote + 1) % 5;
    sfx.bell(5 + this.heldNote, 0.1);
    const at = this.ctx.stage.toLocal(e.global);
    this.ctx.particles.burst(at.x, at.y, {
      kind: 'star',
      colors: [swatch[this.crayonColor].fill, swatch.yellow.fill],
      count: 5,
      speed: [40, 120],
      gravity: -40,
      size: [0.3, 0.45],
    });
  }
  private heldAt = -1;
  private heldNote = 0;

  private readonly cancel = (e: PointerEvent) => {
    if (this.drag && e.pointerId === this.drag.id) this.release();
  };

  private release() {
    const d = this.drag;
    this.drag = null;
    this.crayon.scale.set(1);
    if (d?.mark) return void this.markLifted(d.mark);
    // After the hint lights the next stretch, the crayon's tip sparkle flies it once she lifts.
    if (this.glow && !this.sparkShown && this.track && !isChoice(this.track.stroke)) {
      this.sparkShown = true;
      void this.flySpark(this.track);
    }
  }

  /* ------------------------------------------------------------ rules */

  /** Level 1: each lifted touch sprouts flowers along what she drew; four finish the strip. */
  private markLifted(mark: Point[]) {
    if (this.busy || this.finished) return;
    this.lifts++;
    const g = this.flowersG,
      colors = ['pink', 'yellow', 'red', 'purple', 'orange'] as const,
      piece = this.strip.piece;
    const n = Math.min(4, Math.max(1, Math.ceil(lengthTo(mark, mark.length - 1) / 0.5)));
    for (let i = 0; i < n; i++) {
      const p = mark[Math.floor((i / Math.max(1, n - 1 || 1)) * (mark.length - 1))];
      const [x, y] = this.pts(p);
      sprout(g, piece, x, y, colors[(this.lifts + i) % colors.length]);
    }
    sfx.bell(5 + this.lifts, 0.14);
    if (this.lifts >= markCount(this.plan)) void this.stripDone();
  }

  /** A drag that wanders off: one miss, the crayon stays, and at level 5 the dashes come back for the next stretch. */
  private stray() {
    // Level 10 counts nothing as wrong: the crayon just waits.
    if (this.plan.mode === 'dots') return void sfx.tick();
    // Level 12 is her own pattern: a slip of the hand counts nothing either, and the pet calls her back to the crayon.
    if (this.plan.mode === 'own') {
      sfx.tick();
      return void this.ctx.say('draw.back-to-crayon');
    }
    this.misses++;
    this.wrong++;
    sfx.boing();
    void this.ctx.say('draw.back-to-crayon');
    const t = this.track;
    if (this.strip.memory && t)
      this.reveal = Math.min(pathOf(t.stroke, t.order).length - 1, t.progress + REVEAL);
    if (this.wrong % 2 === 0) {
      this.hints++;
      this.glow = true;
      this.sparkShown = false;
    }
    this.drawGuide();
  }

  /** Levels 7–8: drawing the candidate that breaks the pattern. One miss per unit, the rule, and her stroke fades. */
  private async wrongStroke(t: Track) {
    if (this.drag) this.drag.stopped = true;
    this.busy = true;
    if (!t.tried) {
      t.tried = true;
      this.misses++;
      this.wrong++;
      if (this.wrong % 2 === 0) {
        this.hints++;
        this.glow = true;
      }
    }
    sfx.boing();
    this.drawInk();
    await this.ctx.say(`draw.rule.${t.stroke.kinds![t.stroke.right!]}` as LineId);
    t.progress = 0;
    t.order = null;
    this.busy = false;
    this.drawGuide();
    this.drawInk();
  }

  /** Level 10: the crayon draws itself from where it waits to the tapped dot, then the next dot shines. */
  private async drawToDot(t: Track, dot: number) {
    this.tapping = true;
    const before = t.progress,
      anim = { k: 0 };
    sfx.pop(5);
    this.ticker = () => {
      t.progress = before + Math.floor(anim.k * (dot - before));
      this.drawGuide();
      this.drawInk();
    };
    await this.ctx.tw.to(anim, { k: 1 }, { duration: 0.4, ease: ease.inOutSine });
    this.ticker = null;
    this.tapping = false;
    t.progress = dot;
    this.advanced(t, before);
  }

  /** A stroke is finished: on to the next one, carrying a drag on when it starts where this one ended. */
  private strokeDone() {
    const t = this.track!;
    const end = pathOf(t.stroke, t.order).at(-1)!;
    this.cur++;
    this.wrong = 0;
    this.glow = false;
    this.sparkShown = false;
    this.reveal = -1;
    this.note = -1;
    // Level 12: the pet names the unit she just drew, so she hears her pattern build up.
    const word = this.strip.own ? this.ctx.say(`draw.unit.${t.stroke.kinds![t.order ?? 0]}` as LineId) : null;
    const next = this.track;
    if (!next) {
      if (this.drag) this.drag.stopped = true;
      void (word ? this.ownDone(word) : this.stripDone());
      return;
    }
    const start = next.stroke.orders[0][next.progress];
    if (this.drag && Math.hypot(start[0] - end[0], start[1] - end[1]) > 1e-6) this.drag.stopped = true;
    this.drawGuide();
    this.drawInk();
  }

  /**
   * Level 12, after her last place: the pet takes the crayon and carries her unit on to the end of the strip, naming each
   * unit, then says her pattern back over the whole strip as it lights up, and the strip goes to the picture.
   */
  private async ownDone(word: Promise<void>) {
    this.busy = true;
    this.placeCrayon();
    const own = this.strip.own!;
    const chosen: UnitKind[] = this.tracks.map((t) => t.stroke.kinds![t.order ?? 0]);
    await word;
    await this.ctx.say('draw.own.keep');
    this.strip.strokes.push(continuationStroke(own, chosen));
    await this.petAnimates(false);
    const glow = { k: 0 };
    this.ticker = () => {
      this.light = glow.k;
      this.drawGuide();
    };
    const sweep = this.ctx.tw.to(glow, { k: 1 }, { duration: 0.3 * own.total, ease: ease.inOutSine });
    for (const k of spokenCore(chosen)) await this.ctx.say(`draw.unit.${k}` as LineId);
    await this.ctx.say('draw.own.again');
    await sweep;
    this.ticker = null;
    this.light = 0;
    this.drawGuide();
    await this.stripDone();
  }

  /** The strip rolls up into the picture and becomes its piece. */
  private async stripDone() {
    this.busy = true;
    this.placeCrayon();
    sfx.sparkle();
    const i = this.index;
    this.drawn[i] =
      this.plan.mode === 'mark'
        ? [
            [
              [0, 0.5],
              [STRIP_W, 0.5],
            ],
          ]
        : this.strip.strokes.map((st) => {
            const t = this.tracks.find((x) => x.stroke === st);
            return pathOf(st, t?.order ?? null);
          });
    for (let k = 0; k < 4; k++) sfx.bell(6 + k * 2, 0.1);
    await this.ctx.tw.to(this.paper.scale, { y: 0.05 }, { duration: 0.35, ease: ease.inQuad });
    this.placed.add(i);
    this.drawPicture();
    sfx.pop(7);
    void this.ctx.tw
      .to(this.picture.scale, { x: 1.06, y: 1.06 }, { duration: 0.2, ease: ease.outBack })
      .then(() => this.ctx.tw.to(this.picture.scale, { x: 1, y: 1 }, { duration: 0.2 }));
    // The strip's name never holds the next strip (U7 R4): the next strip unrolls and the pet's silent demonstration
    // plays over the line (at levels 7–8 its spoken units cut it, as a next ask does). The last strip's is heard out.
    const line = this.ctx.say(`draw.picture.${this.strip.piece}` as LineId);
    this.index++;
    if (this.index >= this.strips.length) {
      await line;
      return void this.finish();
    }
    this.nextStrip();
    await this.ctx.tw.to(this.paper.scale, { y: 1 }, { duration: 0.35, ease: ease.outQuad });
    await this.petDraws();
  }

  private async finish() {
    this.finished = true;
    this.paper.visible = false;
    sfx.tada();
    void this.ctx.tw
      .to(this.picture.scale, { x: 1.1, y: 1.1 }, { duration: 0.3, ease: ease.outBack })
      .then(() => this.ctx.tw.to(this.picture.scale, { x: 1, y: 1 }, { duration: 0.3 }));
    await this.ctx.say('draw.done');
    await this.ctx.tw.wait(0.6);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** The crayon's tip sparkle flies the lit stretch and back: a drawing, not the ghost finger. */
  private async flySpark(t: Track) {
    const pts = hintStretch(pathOf(t.stroke, t.order), t.progress);
    const g = this.spark.clear();
    for (let k = 0; k < 4; k++)
      g.moveTo(0, 0).lineTo(Math.cos((k * Math.PI) / 2) * 16, Math.sin((k * Math.PI) / 2) * 16);
    g.stroke({ width: 5, color: swatch.yellow.line, cap: 'round' }).circle(0, 0, 7).fill(swatch.yellow.fill);
    g.visible = true;
    for (const p of [...pts, ...[...pts].reverse()]) {
      if (this.finished || this.drag) break;
      await this.ctx.tw.to(g, { x: p[0] * this.s, y: p[1] * this.s }, { duration: 0.07 });
    }
    g.visible = false;
  }

  /* ------------------------------------------------------------ shell */

  start() {
    void this.petDraws();
  }

  resize(v: View) {
    this.layout = layoutFor(v);
    const { strip, picture } = this.layout;
    this.back.clear().rect(0, 0, v.w, v.h).fill(cream);
    this.paper.position.set(strip.x, strip.y + strip.h / 2);
    this.paper.pivot.set(0, strip.h / 2);
    this.picture.position.set(picture.x + picture.w / 2, picture.y + picture.h / 2);
    this.picture.pivot.set(picture.w / 2, picture.h / 2);
    this.picture.hitArea = new Rectangle(0, 0, picture.w, picture.h);
    // Level 1: the whole screen draws except the picture, whose tap has the pet take its turn again.
    this.layer.hitArea =
      this.plan.mode === 'mark'
        ? {
            contains: (x: number, y: number) =>
              !(x >= picture.x && x <= picture.x + picture.w && y >= picture.y && y <= picture.y + picture.h),
          }
        : new Rectangle(strip.x - 40, strip.y - RING_R, strip.w + 80, strip.h + 2 * RING_R);
    this.drawPaper();
    this.drawPicture();
  }

  update(dt: number) {
    this.clock += dt;
    this.ticker?.();
    // A finger that left the screen without a release: after half a second of silence outside the strip, it has lifted.
    if (this.drag?.outside && this.clock - this.lastEvent > 0.5) this.release();
    const c = this.crayon;
    if (this.wiggle > 0) {
      this.wiggle = Math.max(0, this.wiggle - dt);
      c.rotation += 0.12 * Math.sin(this.wiggle * 30);
      if (this.wiggle === 0) this.placeCrayon();
    }
    this.drawCue();
  }

  /** The green start ring with its arrow, and after two misses the next stretch lit in yellow dots. */
  private drawCue() {
    const g = this.cueG.clear(),
      s = this.s;
    const t = this.track;
    if (this.busy || this.finished || !t) return;
    const pulse = 1 + 0.05 * Math.sin(this.clock * 4);
    const dot = nextDot(t.stroke, t.progress);
    if (dot !== null) {
      // Level 10: the next dot shines, as big as a tap that reaches it.
      if (this.tapping) return;
      const [x, y] = this.pts(pathOf(t.stroke, t.order)[dot]);
      g.circle(x, y, (DOT_HIT - 6) * pulse)
        .fill({ color: swatch.yellow.light, alpha: 0.7 })
        .stroke({ width: 6, color: swatch.yellow.fill })
        .circle(x, y, 20 * pulse)
        .fill(swatch.yellow.line);
      return;
    }
    if (t.progress === t.stroke.lead && !this.drag) {
      const pts = t.stroke.orders[0].slice(t.stroke.lead);
      const [x, y] = this.pts(pts[0]);
      g.circle(x, y, RING_R * pulse)
        .fill({ color: swatch.green.light, alpha: 0.4 })
        .stroke({ width: 7, color: swatch.green.fill });
      if (!isChoice(t.stroke)) {
        const a = startArrow(pts),
          ax = x + Math.cos(a.angle) * (RING_R + 8),
          ay = y + Math.sin(a.angle) * (RING_R + 8);
        const ux = Math.cos(a.angle),
          uy = Math.sin(a.angle);
        g.poly([ax + ux * 20, ay + uy * 20, ax - uy * 13, ay + ux * 13, ax + uy * 13, ay - ux * 13]).fill(
          swatch.green.line,
        );
      }
    }
    if (this.glow && !isChoice(t.stroke)) {
      for (const p of hintStretch(pathOf(t.stroke, t.order), t.progress))
        g.circle(p[0] * s, p[1] * s, 7).fill(swatch.yellow.fill);
    }
  }

  askForHint() {
    // Level 12: asking while the pet draws her pattern on only repeats what to do.
    if (this.busy && this.plan.mode === 'own' && !this.finished)
      return void this.ctx.say(this.instructLine());
    if (this.busy || this.finished) return;
    if (this.plan.mode === 'mark' || this.plan.mode === 'dots') return void this.ctx.say(this.instructLine());
    if (!this.glow) {
      this.glow = true;
      this.hints++;
      this.sparkShown = false;
      this.drawGuide();
    }
  }

  /** The ghost finger: a short wave at level 1, a tap on the shining dot at 10; otherwise the stroke from where the crayon waits (circles counterclockwise, the continuing candidate). */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.drag) return null;
    const spot = (p: Point) => ({ on: this.paper, x: p[0] * this.s, y: p[1] * this.s });
    if (this.plan.mode === 'mark') {
      const x0 = 0.4 + (this.lifts % 4) * 0.7;
      const wave = Array.from(
        { length: 7 },
        (_, i) => [x0 + i * 0.08, 0.5 + 0.18 * Math.sin(i * 1.1)] as Point,
      );
      return { trace: spot(wave[0]), via: wave.slice(1).map(spot), receiver: this.layer, pause: 0.35 };
    }
    const t = this.track;
    if (!t || this.tapping) return null;
    const dot = nextDot(t.stroke, t.progress);
    if (dot !== null) return { tap: spot(pathOf(t.stroke, t.order)[dot]), receiver: this.layer, pause: 0.5 };
    // Level 12: up in the first place, down in every later one, so it shows a pattern of two kinds.
    const o = t.stroke.right ?? t.order ?? (this.plan.mode === 'own' && this.cur > 0 ? 1 : 0);
    // A wrong start on a candidate is drawn again from the unit's start.
    const pts = t.stroke.orders[o];
    const route = botRoute(t.stroke, pts, t.order === o || t.order === null ? t.progress : 0).map(spot);
    if (route.length < 2) return null;
    return { trace: route[0], via: route.slice(1), receiver: this.layer, pause: 0.3 };
  }

  destroy() {
    this.drag = null;
    this.ticker = null;
    this.layer.removeAllListeners();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new DrawThePattern(ctx);
