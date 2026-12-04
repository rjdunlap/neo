import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, type ColorName } from '../../art/palette';
import { paperRect } from '../../art/paper';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { offTrail, tuneStep } from '../../learning/tracing/feedback';
import type { Point } from '../../learning/tracing/strokes';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  EDGE,
  OUTLINES,
  PAPER_W,
  RING_R,
  SNIP_EVERY,
  STRIP,
  boardsFor,
  botRoute,
  chooseOrder,
  countsStrays,
  cutsFor,
  differsLine,
  fringeMarks,
  hintStretch,
  judgeOutline,
  layoutFor,
  lengthTo,
  levelOf,
  markAt,
  markBox,
  pathOf,
  planFor,
  pieceLine,
  slotsFor,
  themeFor,
  tolerance,
  wrongReached,
  type Board,
  type Cut,
  type Layout,
  type Mark,
  type PieceId,
  type Slot,
  type Theme,
  PAIR_PIECE,
  judgeLine,
  lineOfCut,
  makesLine,
  splitBoardsFor,
  splitSheet,
  twinOf,
  type SplitBoard,
  OWN_R,
  OWN_SIZE,
  OWN_XS,
  OWN_Y,
  botSpots,
  choiceAt,
  ownChoicesFor,
  pictureCut,
  placeIn,
  type PictureShape,
} from './logic';
import { drawBee, dashes, drawPiece, drawScene } from './art';
import { PAPERS, Scissors } from './common';

/** One outline's cutting state: which way round, and how far the scissors have come. */
interface Track {
  cut: Cut;
  order: number | null;
  progress: number;
  tried: boolean;
}

interface Drag {
  id: number;
  prev: Point;
  track: Track | null;
  missed: boolean;
  stopped: boolean;
  travel: number;
  outside: boolean;
}

class CutAlong implements Game {
  private readonly level: number;
  private readonly plan: ReturnType<typeof planFor>;
  private readonly tol: number;
  private layout: Layout;
  private readonly back = new Graphics();
  private readonly paper = new Container();
  private readonly sheetG = new Graphics();
  private readonly lineG = new Graphics();
  private readonly slitG = new Graphics();
  private readonly cueG = new Graphics();
  private readonly scissors = new Scissors();
  private readonly bee = new Graphics();
  private readonly picture = new Container();
  private readonly sceneG = new Graphics();
  private readonly piecesG = new Graphics();
  private readonly layer = new Container();
  private readonly flyers = new Container();
  /** Level 11's cut piece, waiting above everything for her to carry it into the picture. */
  private readonly hand = new Container();

  // Level 1
  private marks: Mark[] = [];
  private snipped = new Set<number>();
  // Levels 2–7
  private cuts: Cut[] = [];
  // Level 8
  private boards: Board[] = [];
  // Level 10
  private splits: SplitBoard[] = [];
  // Level 11: the shapes each sheet offers, whether she is still choosing, the piece she carries, and where pieces went.
  private choices: PictureShape[][] = [];
  private choosing = false;
  private held: { holder: Container; inner: Graphics; piece: PieceId; handle: DragHandle } | null = null;
  private owned: { piece: PieceId; x: number; y: number }[] = [];
  private spots: { x: number; y: number }[] = [];
  private index = 0;
  private tracks: Track[] = [];
  private active: Track | null = null;
  private slots: Slot[] = [];
  private placed = new Set<number>();

  private drag: Drag | null = null;
  private busy = true;
  /** The next sheet is open but its instruction waits behind the last piece's line (U7 R4), or is said at her first touch. */
  private unasked = false;
  private finished = false;
  private misses = 0;
  private hints = 0;
  private wrong = 0;
  private glow = false;
  private beeShown = false;
  private clock = 0;
  private lastEvent = 0;
  private wiggle = 0;
  private snipAt = 0;
  private note = -1;
  private paperColor: ColorName = 'yellow';
  private theme: Theme = 'meadow';

  constructor(private readonly ctx: GameContext) {
    this.level = levelOf(ctx.level);
    this.plan = planFor(this.level);
    this.tol = tolerance(this.level);
    this.layout = layoutFor(ctx.view, this.level);
    if (this.plan.mode === 'own') {
      this.choices = ownChoicesFor(ctx.rng);
      this.spots = botSpots(ctx.rng);
    }
    if (this.plan.mode === 'fits') this.boards = boardsFor(ctx.rng);
    else if (this.plan.mode === 'two') this.splits = splitBoardsFor(ctx.rng);
    else if (this.plan.mode === 'cut') this.cuts = cutsFor(this.level, ctx.rng);
    // The how-to card's demonstration plays one piece.
    if (ctx.demo) {
      this.cuts = this.cuts.slice(-1);
      this.boards = this.boards.slice(0, 1);
      this.splits = this.splits.slice(0, 1);
      this.choices = this.choices.slice(0, 1);
    }
    const pieces: PieceId[] =
      this.plan.mode === 'snip' ? Array(ctx.demo ? 1 : 3).fill('grass') : this.cuts.map((c) => c.piece);
    this.theme = themeFor(this.level, ctx.rng);
    this.slots = slotsFor(this.level, this.theme, pieces);
    if (this.plan.mode === 'fits') this.fillUnusedGaps();

    this.paper.addChild(this.sheetG, this.lineG, this.slitG, this.cueG, this.scissors, this.bee);
    this.picture.addChild(this.sceneG, this.piecesG);
    for (const g of [
      this.back,
      this.sheetG,
      this.lineG,
      this.slitG,
      this.cueG,
      this.bee,
      this.sceneG,
      this.piecesG,
    ])
      g.eventMode = 'none';
    this.paper.eventMode = 'none';
    this.flyers.eventMode = 'none';
    this.hand.eventMode = 'passive';
    this.layer.eventMode = 'static';
    this.layer.on('pointerdown', (e) => this.down(e));
    this.layer.on('globalpointermove', (e) => this.move(e));
    this.layer.on('pointerup', (e) => this.up(e));
    this.layer.on('pointerupoutside', (e) => this.up(e));
    // Pixi does not pass a cancelled touch on, so the window is watched for it.
    this.ctx.listen(window, 'pointercancel', this.cancel, { capture: true });
    onTap(
      this.picture,
      () => {
        this.unasked = false;
        void this.ctx.instruct(this.instructLine());
      },
      { cooldown: 600 },
    );
    ctx.stage.addChild(this.back, this.paper, this.picture, this.flyers, this.layer, this.hand);
    this.nextSheet();
    this.resize(ctx.view);
  }

  /** At level 8 the gaps this round does not use are already filled. */
  private fillUnusedGaps() {
    const used = new Set<string>(this.boards.map((b) => b.gap));
    this.slots.forEach((s, i) => {
      if (!used.has(s.piece)) this.placed.add(i);
    });
  }

  private instructLine(): LineId {
    if (this.level === 9) return 'cut.instruct.round';
    if (this.plan.mode === 'own')
      return this.held ? 'cut.place' : this.choosing ? 'cut.instruct.own' : 'cut.instruct.ring';
    if (this.plan.mode === 'two')
      return `cut.instruct.two.${this.splits[Math.min(this.index, this.splits.length - 1)].need}`;
    return this.plan.mode === 'snip'
      ? 'cut.instruct.snip'
      : this.plan.mode === 'fits'
        ? 'cut.instruct.fits'
        : 'cut.instruct.ring';
  }

  private get pieceCount() {
    if (this.plan.mode === 'own') return this.choices.length;
    return this.plan.mode === 'snip'
      ? this.slots.length
      : this.plan.mode === 'fits'
        ? this.boards.length
        : this.plan.mode === 'two'
          ? this.splits.length
          : this.cuts.length;
  }

  /** Lay out the next sheet (or the next strip, or the next board). */
  private nextSheet() {
    this.paperColor = PAPERS[(this.index * 3 + this.level) % PAPERS.length];
    this.wrong = 0;
    this.glow = false;
    this.beeShown = false;
    this.active = null;
    if (this.plan.mode === 'snip') {
      this.marks = fringeMarks(this.ctx.rng);
      this.snipped = new Set();
      this.tracks = [];
    } else if (this.plan.mode === 'fits') {
      this.tracks = this.boards[this.index].cuts.map((cut) => ({
        cut,
        order: null,
        progress: 0,
        tried: false,
      }));
    } else if (this.plan.mode === 'two') {
      this.tracks = this.splits[this.index].cuts.map((cut) => ({
        cut,
        order: null,
        progress: 0,
        tried: false,
      }));
    } else if (this.plan.mode === 'own') {
      this.tracks = [];
      this.choosing = true;
    } else {
      this.tracks = [{ cut: this.cuts[this.index], order: null, progress: 0, tried: false }];
      this.active = this.tracks[0];
    }
    this.note = -1;
    this.snipAt = 0;
    this.drawPaper();
  }

  private get s() {
    return this.layout.paper.s;
  }
  private toPaper(p: Point): { x: number; y: number } {
    return { x: p[0] * this.s, y: p[1] * this.s };
  }

  /* ------------------------------------------------------------ drawing */

  private drawPaper() {
    const s = this.s,
      sheet = this.sheetG.clear(),
      lines = this.lineG.clear();
    if (this.plan.mode === 'snip') {
      this.sheetPiece(STRIP.x * s, STRIP.y * s, STRIP.w * s, STRIP.h * s);
      this.marks.forEach((m, i) => {
        if (this.snipped.has(i)) return;
        lines
          .moveTo(m.x * s, s)
          .lineTo(m.x * s, (1 - m.length) * s)
          .stroke({ width: 14, color: ink, alpha: 0.75, cap: 'round' });
      });
    } else if (this.choosing) {
      // Level 11 offers three shapes, drawn small with a soft tile behind each; she taps the one she wants.
      this.sheetPiece(0, 0, PAPER_W * s, s);
      this.choices[this.index].forEach((k, i) => {
        const cx = OWN_XS[i] * s,
          cy = OWN_Y * s;
        sheet
          .roundRect(cx - 0.19 * s, cy - 0.19 * s, 0.38 * s, 0.38 * s, 18)
          .fill({ color: 0xffffff, alpha: 0.4 });
        // Drawn whole, not dashed: this is a picture to choose from, and the cut itself is dashed once she has chosen.
        lines
          .poly(OUTLINES[k].loop.flatMap(([x, y]) => [(OWN_XS[i] + x * OWN_R) * s, (OWN_Y + y * OWN_R) * s]))
          .fill({ color: 0xffffff, alpha: 0.85 })
          .stroke({ width: 5, color: ink, alpha: 0.7, join: 'round' });
      });
    } else {
      const sh = this.tracks[0].cut.sheet;
      this.sheetPiece(sh.x * s, sh.y * s, sh.w * s, sh.h * s);
      const thick = this.level <= 2 ? 12 : 7;
      // At level 10 each line has a cut from either end; its dashes are drawn once.
      this.tracks.forEach((t, i) => {
        if (this.plan.mode !== 'two' || i % 2 === 0) dashes(lines, t.cut.orders[0], thick, s);
      });
      const fit = this.fitTrack();
      if (this.glow && fit) {
        const pts = fit.cut.orders[0];
        lines.moveTo(pts[0][0] * s, pts[0][1] * s);
        pts.forEach((p) => lines.lineTo(p[0] * s, p[1] * s));
        lines.stroke({ width: 20, color: swatch.yellow.fill, alpha: 0.55, cap: 'round', join: 'round' });
        dashes(lines, pts, thick, s);
      }
    }
    this.drawSlit();
  }

  /**
   * The sheet as a paper piece, drawn on purpose: a plain rectangle this wide counts as a backdrop to the paper pass and
   * would stay flat. A gentle wobble keeps the edges the cuts start from tidy.
   */
  private sheetPiece(x: number, y: number, w: number, h: number) {
    paperRect(this.sheetG, x, y, w, h, 6, swatch[this.paperColor], { amp: 2.4, seed: 'cut-sheet' });
  }

  /**
   * The outline (level 8) or line (level 10) that works: at level 10 the cut from whichever end she has started. None once
   * the last sheet is done, while its piece's line plays out before the round ends (a resize then still redraws the paper).
   */
  private fitTrack(): Track | null {
    if (this.plan.mode === 'fits') {
      const board = this.boards[this.index];
      return board ? this.tracks[board.fits] : null;
    }
    const split = this.plan.mode === 'two' ? this.splits[this.index] : undefined;
    if (!split) return null;
    const i = 2 * split.fits;
    return this.tracks[i + 1].progress > 0 ? this.tracks[i + 1] : this.tracks[i];
  }

  /** At level 10, the cut from the other end of the same line; a line cut from one end hides the other end's ring. */
  private twin(t: Track): Track | null {
    return this.plan.mode === 'two' ? this.tracks[twinOf(this.tracks.indexOf(t))] : null;
  }
  private startable(t: Track): boolean {
    return t.progress > 0 || !this.twin(t)?.progress;
  }

  private drawSlit() {
    const g = this.slitG.clear(),
      s = this.s;
    for (const t of this.tracks) {
      if (t.progress <= 0) continue;
      const pts = pathOf(t.cut, t.order).slice(0, t.progress + 1);
      g.moveTo(pts[0][0] * s, pts[0][1] * s);
      pts.forEach((p) => g.lineTo(p[0] * s, p[1] * s));
      g.stroke({ width: 5, color: cream, cap: 'round', join: 'round' }).stroke({
        width: 1.5,
        color: ink,
        alpha: 0.6,
      });
    }
    this.placeScissors();
  }

  private placeScissors() {
    const sc = this.scissors;
    if (this.plan.mode === 'snip') {
      // The scissors wait beside the next mark.
      const next = this.marks.findIndex((_, i) => !this.snipped.has(i));
      sc.visible = next >= 0 && !this.busy;
      if (next >= 0) {
        sc.position.set(this.marks[next].x * this.s, (STRIP.y + 0.08) * this.s);
        sc.rotation = Math.PI / 2;
      }
      return;
    }
    const t = this.active;
    sc.visible = !!t && !this.finished;
    if (!t) return;
    const pts = pathOf(t.cut, t.order),
      here = pts[t.progress],
      ahead = pts[Math.min(pts.length - 1, t.progress + 3)];
    sc.position.set(here[0] * this.s, here[1] * this.s);
    if (ahead !== here) sc.rotation = Math.atan2(ahead[1] - here[1], ahead[0] - here[0]);
  }

  private drawPicture() {
    const { w, h } = this.layout.picture;
    this.sceneG.clear();
    drawScene(this.sceneG, this.theme, w, h, this.slots);
    const g = this.piecesG.clear();
    this.slots.forEach((slot, i) =>
      drawPiece(
        g,
        slot.piece,
        { x: slot.x * w, y: slot.y * h, w: slot.w * w, h: slot.h * h },
        !this.placed.has(i),
        this.theme,
      ),
    );
    const side = OWN_SIZE * w;
    for (const o of this.owned)
      drawPiece(
        g,
        o.piece,
        { x: o.x * w - side / 2, y: o.y * h - side / 2, w: side, h: side },
        false,
        this.theme,
      );
  }

  /* ------------------------------------------------------------ input */

  private local(e: FederatedPointerEvent): Point {
    const p = this.paper.toLocal(e.global);
    return [p.x / this.s, p.y / this.s];
  }

  private down(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.drag || palmOnGlass()) return;
    this.askNow();
    const p = this.local(e);
    this.lastEvent = this.clock;
    if (this.plan.mode === 'snip') {
      this.drag = {
        id: e.pointerId,
        prev: p,
        track: null,
        missed: false,
        stopped: false,
        travel: 0,
        outside: false,
      };
      if (!this.snipMark(p)) this.wiggle = 0.5;
      return;
    }
    if (this.choosing) {
      // Any offered shape is a fine choice; a touch between them chooses nothing.
      const i = choiceAt(p);
      if (i === null) {
        sfx.tick();
        return;
      }
      this.choose(i);
      return;
    }
    // A touch on the scissors (or a start ring) carries on; anywhere else the scissors wiggle to show where they are.
    const reach = (RING_R + 12) / this.s;
    let best: Track | null = null,
      bestD = Infinity;
    for (const t of this.tracks) {
      if (!this.startable(t)) continue;
      const at = pathOf(t.cut, t.order)[t.progress];
      const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
      if (d <= reach && d < bestD) {
        best = t;
        bestD = d;
      }
    }
    if (!best) {
      this.wiggle = 0.5;
      sfx.tick();
      return;
    }
    this.active = best;
    this.drag = {
      id: e.pointerId,
      prev: pathOf(best.cut, best.order)[best.progress],
      track: best,
      missed: false,
      stopped: false,
      travel: 0,
      outside: false,
    };
    this.scissors.opening = 1;
    this.placeScissors();
  }

  private move(e: FederatedPointerEvent) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id || this.busy || this.finished) return;
    this.lastEvent = this.clock;
    const to = this.local(e);
    d.outside =
      to[0] < -EDGE / this.s || to[0] > PAPER_W + EDGE / this.s || to[1] < 0 || to[1] > 1 + EDGE / this.s;
    if (this.plan.mode === 'snip') {
      this.snipMark(to);
      d.prev = to;
      return;
    }
    const t = d.track;
    if (!t || d.stopped) return;
    const before = t.progress,
      pts = pathOf(t.cut, t.order);
    const next = chooseOrder(t.cut, t.order, t.progress, d.prev, to, this.tol);
    t.order = next.order;
    t.progress = next.progress;
    d.prev = to;
    if (t.progress === before) {
      const checkpoint = pts[t.progress];
      if (countsStrays(this.level) && !d.missed && offTrail(to, checkpoint, this.tol)) {
        d.missed = true;
        this.miss('cut.back-to-scissors');
      }
      return;
    }
    this.advanced(t, before);
  }

  private advanced(t: Track, before: number) {
    const pts = pathOf(t.cut, t.order),
      s = this.s;
    const gone = (lengthTo(pts, t.progress) - lengthTo(pts, before)) * s;
    this.snipAt += gone;
    while (this.snipAt >= SNIP_EVERY) {
      this.snipAt -= SNIP_EVERY;
      sfx.snip();
      this.scissors.opening = this.scissors.open > 0.5 ? 0.1 : 1;
    }
    const step = tuneStep(t.progress, pts.length);
    if (step !== this.note) {
      this.note = step;
      sfx.bell(5 + step, 0.12);
    }
    this.drawSlit();
    if (
      this.plan.mode === 'fits' &&
      !judgeOutline(this.boards[this.index], this.tracks.indexOf(t)) &&
      wrongReached(t.progress, pts.length)
    ) {
      void this.wrongOutline(t);
      return;
    }
    if (
      this.plan.mode === 'two' &&
      !judgeLine(this.splits[this.index], lineOfCut(this.tracks.indexOf(t))) &&
      wrongReached(t.progress, pts.length)
    ) {
      void this.wrongOutline(t);
      return;
    }
    if (t.progress === pts.length - 1) void this.cutDone(t);
  }

  private up(e: FederatedPointerEvent) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.release();
  }

  private readonly cancel = (e: PointerEvent) => {
    if (this.drag && e.pointerId === this.drag.id) this.release();
  };

  private release() {
    this.drag = null;
    this.scissors.opening = 0.3;
    // After the hint lights the next stretch, a paper bee flies it once she lifts.
    if (this.glow && !this.beeShown && this.active && this.lightsStretch) {
      this.beeShown = true;
      void this.flyBee(this.active);
    }
  }

  /* ------------------------------------------------------------ rules */

  /** Levels that light the next stretch for a hint (levels 8 and 10 glow the piece or line that works instead). */
  private get lightsStretch() {
    return this.plan.mode === 'cut' || this.plan.mode === 'own';
  }

  /** Level 11: the chosen shape grows to full size with its lead-in and ring, and she cuts it as at level 7. */
  private choose(i: number) {
    const kind = this.choices[this.index][i];
    this.choosing = false;
    this.tracks = [{ cut: pictureCut(kind), order: null, progress: 0, tried: false }];
    this.active = this.tracks[0];
    sfx.pop(5 + i);
    this.drawPaper();
    void this.ctx.instruct('cut.instruct.ring');
  }

  /** Level 11: the cut piece lifts off the paper and waits for her to carry it anywhere into the picture. */
  private holdPiece(t: Track) {
    const s = this.s,
      color = swatch[this.paperColor],
      p = this.layout.paper;
    const inner = new Graphics()
      .poly(t.cut.outline!.flatMap((q) => [q[0] * s, q[1] * s]))
      .fill(color.fill)
      .stroke({ width: 4, color: color.line });
    const b = inner.getLocalBounds();
    inner.pivot.set(b.x + b.width / 2, b.y + b.height / 2);
    const holder = new Container();
    holder.addChild(inner);
    holder.position.set(p.x + b.x + b.width / 2, p.y + b.y + b.height / 2);
    this.hand.addChild(holder);
    const fit = (OWN_SIZE * this.layout.picture.w) / Math.max(b.width, b.height);
    const handle = draggable(holder, this.ctx.tw, {
      onPick: () =>
        void this.ctx.tw.to(inner.scale, { x: fit, y: fit }, { duration: 0.2, ease: ease.outQuad }),
      onDrop: (x, y) => {
        void this.placePiece(x, y);
        return true;
      },
    });
    this.held = { holder, inner, piece: t.cut.piece, handle };
    void this.ctx.tw.to(holder, { y: holder.y - 20 }, { duration: 0.25, ease: ease.outQuad });
    void this.ctx.instruct('cut.place');
  }

  /** Let go at (x, y) on the stage: inside the picture it stays where she put it; anywhere else it floats to the middle. */
  private async placePiece(x: number, y: number) {
    const h = this.held;
    if (!h || this.finished) return;
    h.handle.enabled = false;
    const pic = this.layout.picture,
      q = this.picture.toLocal({ x, y }, this.hand);
    const at = placeIn(q.x / pic.w, q.y / pic.h);
    const to = this.hand.toLocal(this.picture.toGlobal({ x: at.x * pic.w, y: at.y * pic.h }));
    const fit =
      (OWN_SIZE * pic.w) / Math.max(h.inner.width / h.inner.scale.x, h.inner.height / h.inner.scale.y);
    await Promise.all([
      this.ctx.tw.to(h.holder, { x: to.x, y: to.y }, { duration: 0.35, ease: ease.inOutSine }),
      this.ctx.tw.to(h.inner.scale, { x: fit, y: fit }, { duration: 0.35, ease: ease.inOutSine }),
    ]);
    if (this.held !== h) return;
    h.handle.destroy();
    h.holder.destroy({ children: true });
    this.held = null;
    this.owned.push({ piece: h.piece, ...at });
    this.drawPicture();
    sfx.pop(7);
    void this.nextPiece(this.ctx.say(pieceLine(this.theme, h.piece) as LineId));
  }

  /**
   * On to the next sheet, or the end of the round. The piece's line never holds the next sheet (U7 R4): the sheet opens as
   * the line starts, and its instruction is said when the line ends, or at her first touch if she is quicker. The last
   * piece's line is heard out, because the closing line would cut it.
   */
  private async nextPiece(line: Promise<unknown>) {
    this.index++;
    if (this.index >= this.pieceCount) {
      await line;
      return void this.finish();
    }
    this.nextSheet();
    this.busy = false;
    this.placeScissors();
    const at = this.index;
    this.unasked = true;
    await line;
    if (this.index === at) this.askNow();
  }

  /** Says the sheet's instruction if it is still waiting behind the piece's line. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    void this.ctx.instruct(this.instructLine());
    return true;
  }

  /** The guide was tapped while the ask waits: say this sheet's instruction, not the last one's. */
  sayWaitingAsk() {
    return this.askNow();
  }

  private snipMark(p: Point): boolean {
    const i = markAt(this.marks, this.snipped, p, this.s);
    if (i === null) return false;
    this.snipped.add(i);
    sfx.snip();
    sfx.bell(5 + this.snipped.size, 0.12);
    this.scissors.opening = 1;
    this.curl(i);
    this.drawPaper();
    this.placeScissors();
    if (this.snipped.size === this.marks.length) void this.pieceDone(null);
    return true;
  }

  /** A snipped fringe curls up a little. */
  private curl(i: number) {
    const m = this.marks[i],
      s = this.s;
    const g = new Graphics()
      .moveTo(0, 0)
      .quadraticCurveTo(10, -m.length * s * 0.5, 0, -m.length * s)
      .stroke({ width: 4, color: swatch[this.paperColor].line });
    g.position.set(m.x * s, s);
    this.sheetG.parent?.addChildAt(g, 1);
    this.curls.push(g);
  }
  private curls: Graphics[] = [];

  private miss(line: LineId) {
    this.misses++;
    this.wrong++;
    sfx.boing();
    void this.ctx.say(line);
    if (this.wrong % 2 === 0) {
      this.hints++;
      this.glow = true;
      this.beeShown = false;
      this.drawPaper();
    }
  }

  /** A fifth into an outline that does not fit (level 8) or a line that makes the wrong pair (level 10): once each, a miss. */
  private async wrongOutline(t: Track) {
    const i = this.tracks.indexOf(t),
      twin = this.twin(t);
    if (this.drag) this.drag.stopped = true;
    this.busy = true;
    if (!t.tried) {
      t.tried = true;
      if (twin) twin.tried = true;
      this.misses++;
      this.wrong++;
      if (this.wrong % 2 === 0) {
        this.hints++;
        this.glow = true;
      }
    }
    sfx.boing();
    await this.ctx.say(
      this.plan.mode === 'two'
        ? makesLine(this.splits[this.index], lineOfCut(i))
        : differsLine(this.boards[this.index], i),
    );
    // Its slit closes back up; the outline (or line) that works is still uncut.
    t.progress = 0;
    t.order = null;
    if (twin) {
      twin.progress = 0;
      twin.order = null;
    }
    this.active = null;
    this.busy = false;
    this.drawPaper();
  }

  private async cutDone(t: Track) {
    if (this.drag) this.drag.stopped = true;
    await this.pieceDone(t);
  }

  /** The piece drops free and floats into its place in the picture (at level 10, both halves, each into one of a pair). */
  private async pieceDone(t: Track | null) {
    this.busy = true;
    this.placeScissors();
    sfx.sparkle();
    if (this.plan.mode === 'own' && t) {
      this.sheetG.clear();
      this.lineG.clear();
      this.slitG.clear();
      this.cueG.clear();
      this.scissors.visible = false;
      this.holdPiece(t);
      return;
    }
    const s = this.s,
      color = swatch[this.paperColor];
    const parts: { poly: readonly Point[]; slot: number }[] = [];
    if (!t) {
      parts.push({
        poly: [
          [STRIP.x, STRIP.y],
          [STRIP.x + STRIP.w, STRIP.y],
          [STRIP.x + STRIP.w, STRIP.y + STRIP.h],
          [STRIP.x, STRIP.y + STRIP.h],
        ],
        slot: this.index,
      });
    } else if (this.plan.mode === 'two') {
      const board = this.splits[this.index],
        piece = PAIR_PIECE[board.need];
      const pair = this.slots.flatMap((sl, i) => (sl.piece === piece ? [i] : []));
      splitSheet(board.sheet, board.lines[board.fits]).forEach((poly, k) =>
        parts.push({ poly, slot: pair[k] }),
      );
    } else {
      const cut = t.cut,
        sh = cut.sheet;
      const poly = cut.outline ?? [
        ...[...cut.orders[0]].sort((a, b) => a[0] - b[0]),
        [sh.x + sh.w, sh.y + sh.h] as Point,
        [sh.x, sh.y + sh.h] as Point,
      ];
      const slot =
        this.plan.mode === 'fits'
          ? this.slots.findIndex(
              (sl) =>
                sl.piece === (this.boards[this.index].gap === 'roof' ? 'roof' : this.boards[this.index].gap),
            )
          : this.index;
      parts.push({ poly, slot });
    }
    const p = this.layout.paper,
      pic = this.layout.picture;
    const flying = parts.map(({ poly, slot }) => {
      const piece = new Graphics()
        .poly(poly.flatMap((q) => [q[0] * s, q[1] * s]))
        .fill(color.fill)
        .stroke({ width: 4, color: color.line });
      const holder = new Container();
      holder.addChild(piece);
      const b = piece.getLocalBounds();
      piece.position.set(-b.x - b.width / 2, -b.y - b.height / 2);
      holder.position.set(p.x + b.x + b.width / 2, p.y + b.y + b.height / 2);
      this.flyers.addChild(holder);
      const sl = this.slots[slot],
        sw = sl.w * pic.w,
        sh = sl.h * pic.h;
      // At level 10 a long piece turns to lie the way its gap does (a fence board stands up).
      const turn = this.plan.mode === 'two' && b.width > b.height * 1.2 !== sw > sh * 1.2;
      const k = turn ? Math.min(sw / b.height, sh / b.width) : Math.min(sw / b.width, sh / b.height);
      return {
        holder,
        slot,
        turn,
        k,
        tx: pic.x + (sl.x + sl.w / 2) * pic.w,
        ty: pic.y + (sl.y + sl.h / 2) * pic.h,
      };
    });
    // The rest of the sheet clears while the piece floats.
    this.sheetG.clear();
    this.lineG.clear();
    this.slitG.clear();
    this.cueG.clear();
    this.curls.forEach((c) => c.destroy());
    this.curls = [];
    this.scissors.visible = false;
    await Promise.all(
      flying.map((f) =>
        this.ctx.tw.to(f.holder, { y: f.holder.y + 30 }, { duration: 0.25, ease: ease.outQuad }),
      ),
    );
    await Promise.all(
      flying.flatMap((f) => [
        this.ctx.tw.to(
          f.holder,
          { x: f.tx, y: f.ty, rotation: f.turn ? Math.PI / 2 : 0 },
          { duration: 0.7, ease: ease.inOutSine },
        ),
        this.ctx.tw.to(f.holder.scale, { x: f.k, y: f.k }, { duration: 0.7, ease: ease.inOutSine }),
      ]),
    );
    for (const f of flying) {
      f.holder.destroy({ children: true });
      this.placed.add(f.slot);
    }
    this.drawPicture();
    sfx.pop(7);
    void this.nextPiece(this.ctx.say(pieceLine(this.theme, this.slots[flying[0].slot].piece) as LineId));
  }

  private async finish() {
    this.finished = true;
    sfx.tada();
    void this.ctx.tw
      .to(this.picture.scale, { x: 1.08, y: 1.08 }, { duration: 0.3, ease: ease.outBack })
      .then(() => this.ctx.tw.to(this.picture.scale, { x: 1, y: 1 }, { duration: 0.3 }));
    await this.ctx.say('cut.done');
    await this.ctx.tw.wait(0.6);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** A small paper bee flies the lit stretch and back: a drawing, not the ghost finger. */
  private async flyBee(t: Track) {
    const pts = hintStretch(pathOf(t.cut, t.order), t.progress),
      s = this.s;
    const bee = drawBee(this.bee.clear());
    bee.visible = true;
    const route = [...pts, ...[...pts].reverse()];
    for (const p of route) {
      if (this.finished || this.drag) break;
      await this.ctx.tw.to(bee, { x: p[0] * s, y: p[1] * s - 26 }, { duration: 0.07 });
    }
    bee.visible = false;
  }

  /* ------------------------------------------------------------ shell */

  start() {
    this.busy = false;
    this.placeScissors();
    void this.ctx.instruct(this.instructLine());
  }

  resize(v: View) {
    this.layout = layoutFor(v, this.level);
    const { paper, picture } = this.layout;
    this.back.clear().rect(0, 0, v.w, v.h).fill(cream);
    this.paper.position.set(paper.x, paper.y);
    this.picture.position.set(picture.x + picture.w / 2, picture.y + picture.h / 2);
    this.picture.pivot.set(picture.w / 2, picture.h / 2);
    this.picture.hitArea = new Rectangle(0, 0, picture.w, picture.h);
    this.layer.hitArea = new Rectangle(paper.x - EDGE, paper.y, paper.w + 2 * EDGE, paper.h + EDGE);
    this.drawPaper();
    this.drawPicture();
    this.curls.forEach((c) => c.destroy());
    this.curls = [];
    this.marks.forEach((_, i) => {
      if (this.snipped.has(i)) this.curl(i);
    });
    // A piece waiting to be carried moves with the paper.
    if (this.held && !this.held.handle.dragging && this.held.handle.enabled) {
      this.held.holder.position.set(paper.x + paper.w / 2, paper.y + paper.h * 0.4);
      this.held.handle.home = { x: this.held.holder.x, y: this.held.holder.y };
    }
  }

  update(dt: number) {
    this.clock += dt;
    // A finger that left the screen without a release: after half a second of silence outside the paper, it has lifted.
    if (this.drag?.outside && this.clock - this.lastEvent > 0.5) this.release();
    const sc = this.scissors;
    if (this.wiggle > 0) {
      this.wiggle = Math.max(0, this.wiggle - dt);
      sc.scale.set(1 + 0.15 * Math.sin(this.wiggle * 30));
    } else sc.scale.set(1);
    if (!this.drag && sc.open > 0.3) sc.opening = Math.max(0.3, sc.open - dt * 2);
    this.drawCue();
  }

  /** The green start rings, and after two misses the next stretch lit in yellow dots. */
  private drawCue() {
    const g = this.cueG.clear(),
      s = this.s;
    if (this.busy || this.finished || this.plan.mode === 'snip') return;
    const pulse = 1 + 0.05 * Math.sin(this.clock * 4);
    for (const t of this.tracks) {
      if (t.progress > 0 || !this.startable(t)) continue;
      const at = t.cut.orders[0][0];
      g.circle(at[0] * s, at[1] * s, RING_R * pulse)
        .fill({ color: swatch.green.light, alpha: 0.45 })
        .stroke({ width: 7, color: swatch.green.fill });
    }
    if (this.glow && this.active && this.lightsStretch) {
      for (const p of hintStretch(pathOf(this.active.cut, this.active.order), this.active.progress))
        g.circle(p[0] * s, p[1] * s, 7).fill(swatch.yellow.fill);
    }
  }

  askForHint() {
    if (this.held && !this.finished) return void this.ctx.say('cut.place');
    if (this.busy || this.finished) return;
    const asked = this.askNow();
    if (this.plan.mode === 'snip' || !countsStrays(this.level) || this.choosing)
      return void (asked || this.ctx.say(this.instructLine()));
    if (!this.glow) {
      this.glow = true;
      this.hints++;
      this.beeShown = false;
      this.drawPaper();
    }
  }

  /** The ghost finger: the next mark at level 1, otherwise the cut from where the scissors wait (circles counterclockwise). */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished) return null;
    if (this.held) {
      // Level 11: carry the piece to this piece's seeded spot in the picture.
      if (this.held.handle.dragging || !this.held.handle.enabled) return null;
      const pic = this.layout.picture,
        spot = this.spots[Math.min(this.index, this.spots.length - 1)];
      return {
        drag: { on: this.held.holder, x: 0, y: 0 },
        to: { on: this.picture, x: spot.x * pic.w, y: spot.y * pic.h },
        pause: 0.4,
      };
    }
    if (this.busy || this.drag) return null;
    if (this.choosing)
      return {
        tap: { on: this.paper, x: OWN_XS[0] * this.s, y: OWN_Y * this.s },
        receiver: this.layer,
        pause: 0.4,
      };
    if (this.plan.mode === 'snip') {
      const m = this.marks.findIndex((_, i) => !this.snipped.has(i));
      if (m < 0) return null;
      const box = markBox(this.marks[m], this.s);
      return {
        tap: { on: this.paper, x: this.marks[m].x * this.s, y: (box.y + box.h * 0.6) * this.s },
        receiver: this.layer,
        pause: 0.25,
      };
    }
    const t = this.fitTrack() ?? this.active;
    if (!t) return null;
    const route = botRoute(t.cut, pathOf(t.cut, t.order), t.progress).map((p) => ({
      on: this.paper,
      ...this.toPaper(p),
    }));
    if (route.length < 2) return null;
    return { trace: route[0], via: route.slice(1), receiver: this.layer, pause: 0.3 };
  }

  destroy() {
    this.drag = null;
    this.layer.removeAllListeners();
    this.held?.handle.destroy();
    this.held = null;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new CutAlong(ctx);
