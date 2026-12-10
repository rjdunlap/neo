import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import { HeldDirection, idle, type CouchControls } from '../../engine/controller';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { FONT, label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { courseBeds, courseMinimum, isBedCourse } from './course';
import {
  conflicts,
  deadEnds,
  fillMarksRow,
  geo,
  hintFor,
  shapeOf,
  offersFillMarks,
  houseName,
  isSolved,
  makeBeds,
  placements,
  planFor,
  remaining,
  shortBed,
  wrongSums,
  type Hint,
  type Puzzle,
  type SudokuPlan,
} from './logic';
import { COLS, touchLayout, type Slot } from './layout';
import {
  bloomPoint,
  CAGE_NOTE_POSITIONS,
  CLASH,
  cursorRing,
  digitColor,
  ENTERED,
  flashRings,
  hintRings,
  NOTE_POSITIONS,
  paintBed,
  paintCages,
  paintPadTray,
  paintTouchTray,
  squareCenter,
} from './art';

type Mode = 'board' | 'tray';

/** Seconds between rows of the Fill marks sweep. */
const SWEEP_ROW = 0.07;

class SudokuGarden implements Game {
  readonly plan: SudokuPlan;
  puzzle!: Puzzle;
  index = -1;
  misses = 0;
  hints = 0;
  /** Entries on every bed so far beyond each bed's empty squares: the couch face-off score (lower is better). */
  excess = 0;
  busy = true;
  finished = false;
  /** What is in the bed now (0 is empty), which squares came with a number, and the pencil marks. */
  grid: number[] = [];
  given: boolean[] = [];
  notes: number[] = [];
  cursor = 0;
  mode: Mode = 'board';
  /** The tray's highlight: a number's tile, or `n` for the pencil. */
  trayAt = 0;
  noting = false;
  /** Numbers placed on this bed, taken back or not: every placement counts, erasing and pencil marks do not. */
  entries = 0;

  /** Touch play (every play outside the couch): tap a square, then a number. Couch play drives the same board with a controller. */
  touch: boolean;
  readonly tapLayer = new Graphics();
  readonly touchLayer = new Container();
  /** The finger on the bed and the square under it: on a bed whose squares are under a comfortable thumb, a lens lifts that square above the finger. */
  private lensAt: { id: number; i: number } | null = null;
  private readonly lens = new Container();
  private readonly lensArt = new Graphics();
  private readonly lensNum: Text = label('', 40);
  /** The touch tray's targets, in stage units, and the hit area standing over each. */
  slots: Slot[] = [];
  slotNodes: Container[] = [];
  private pressed: { slot: number; until: number } | null = null;

  private beds: Puzzle[];
  private readonly board = new Container();
  private readonly cellsG = new Graphics();
  private readonly digits = new Container();
  private readonly notesLayer = new Container();
  private readonly glow = new Graphics();
  private readonly tray = new Container();
  private readonly trayG = new Graphics();
  private readonly trayText = new Container();
  private readonly trayRing = new Graphics();
  private readonly banner: Text;
  private readonly bannerBox = new Container();
  private readonly bannerBg = new Graphics();
  private readonly tally: Text;
  private texts: Text[] = [];
  /** A cage bed's sum labels, one for each cage, in the cage's first square. */
  private sumTexts: Text[] = [];
  private readonly sumsLayer = new Container();
  private noteTexts: (Text | null)[][] = [];
  private cell = 80;
  private trayTile = 66;
  private clock = 0;
  private view: View;
  private hinted: Hint | null = null;
  private flash: { cells: number[]; color: number; until: number } | null = null;
  private lastDigit = 1;
  private readonly held = new HeldDirection();
  private dirty = true;
  private told = { clash: false, stuck: false, sum: false };
  /** When the wrong-number hint may speak again, so quick entries boing without stacking lines. */
  private wrongQuietUntil = 0;
  private botWait = 0.8;
  private botPick: { cell: number; digit: number } | null = null;
  /** Couch challenge course: fixed beds in a row. Null in ordinary play, where beds are generated. */
  private readonly course: { minimum: number } | null;
  private done: number[] = [];
  /** Entries already spent on the bed we are resuming, so leaving and coming back cannot erase them. */
  private carry = 0;
  private assisted = false;
  private spoken = false;
  private settled = false;
  /** Fill marks pencilling the bed in, one row at a time: the next row and when it goes in. */
  private sweep: { row: number; at: number } | null = null;
  private toldFill = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    const run = ctx.couch?.course;
    if (run && isBedCourse(run.id)) {
      this.beds = courseBeds(run.id);
      this.course = { minimum: courseMinimum(run.id) };
      this.index = run.resume.board - 1;
      this.done = run.resume.done.slice();
      this.carry = run.resume.attempts;
      this.assisted = run.resume.assisted;
    } else {
      this.beds = makeBeds(this.plan, ctx.rng);
      if (ctx.demo) this.beds = this.beds.map((b) => shortBed(b));
      this.course = null;
    }
    for (const part of [
      this.board,
      this.cellsG,
      this.sumsLayer,
      this.digits,
      this.notesLayer,
      this.glow,
      this.tray,
      this.trayG,
      this.trayText,
      this.trayRing,
    ])
      part.eventMode = 'none';
    this.board.addChild(this.cellsG, this.sumsLayer, this.notesLayer, this.digits, this.glow);
    this.tray.addChild(this.trayG, this.trayText, this.trayRing);
    this.banner = new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: 22,
        fill: ink,
        fontWeight: '500',
        align: 'left',
        wordWrap: true,
        wordWrapWidth: 260,
        lineHeight: 28,
      },
    });
    this.banner.position.set(12, 8);
    this.bannerBox.eventMode = 'none';
    this.bannerBox.visible = false;
    this.bannerBox.addChild(this.bannerBg, this.banner);
    this.banner.eventMode = 'none';
    this.bannerBg.eventMode = 'none';
    this.tally = label('', 26, ink, '500');
    this.tally.eventMode = 'none';
    ctx.stage.addChild(this.board, this.tray, this.bannerBox, this.tally);
    this.touch = !ctx.couch;
    if (this.touch) {
      // A layer over the bed works out which square a finger touched, so a tap never depends on a drawing's own hit area.
      onTap(this.tapLayer, (e) => this.tapBed(e.global.x, e.global.y), { cooldown: 60 });
      this.tapLayer.cursor = 'pointer';
      this.lens.eventMode = 'none';
      this.lens.visible = false;
      this.lensNum.eventMode = 'none';
      this.lens.addChild(this.lensArt, this.lensNum);
      this.tapLayer.on('pointerdown', this.lensDown);
      this.tapLayer.on('pointermove', this.lensMove);
      this.tapLayer.on('pointerup', this.lensUp);
      this.tapLayer.on('pointerupoutside', this.lensUp);
      // Pixi does not pass the DOM's pointercancel on: a touch a system gesture swallows ends here.
      ctx.listen(window, 'pointercancel', () => this.lift(null), { capture: true });
      ctx.stage.addChild(this.tapLayer, this.touchLayer, this.lens);
    }
  }

  get n() {
    return this.puzzle.size;
  }
  /** What the rules read the bed with: a patchwork bed's own geometry, or its size. */
  get shape() {
    return shapeOf(this.puzzle);
  }
  get geo() {
    return geo(this.shape);
  }

  start() {
    void this.next();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Layout and drawing                                                                            */
  /* -------------------------------------------------------------------------------------------- */

  resize(v: View) {
    this.view = v;
    if (!this.puzzle) return;
    const n = this.n;
    if (this.touch) return this.resizeTouch(v);
    // The controller reminder covers the bottom of the screen for the first ten seconds, so the bed stays above it.
    this.cell = Math.max(52, Math.min(96, Math.floor((v.h - 262) / n)));
    this.trayTile = Math.min(76, Math.max(54, Math.floor(this.cell * 0.78)));
    const w = n * this.cell,
      trayW = COLS * this.trayTile + (COLS - 1) * 10;
    const total = w + 44 + trayW;
    // Clear of the pet in the bottom-left corner.
    const x = Math.max(172, (v.w - total) / 2);
    const y = 104;
    this.board.position.set(x, y);
    this.tray.position.set(x + w + 44, y + 6);
    // The hint is written under the tray, in the free column beside the bed.
    const trayH = Math.ceil(n / COLS) * (this.trayTile + 10) + this.trayTile * 0.8;
    this.bannerBox.position.set(this.tray.x, this.tray.y + trayH + 18);
    (this.banner.style as { wordWrapWidth: number }).wordWrapWidth = Math.max(230, v.w - this.tray.x - 44);
    this.showBanner(this.banner.text);
    this.tally.position.set(this.tray.x + trayW / 2, y + w - 4);
    this.dirty = true;
    this.paintTray();
  }

  /**
   * Touch layout. Beside the bed when it fits (the tray in a column), else under it (a row of numbers, then a row of buttons),
   * so every square and every button is at least 64 across at 6 by 6 and 9 by 9, upright or sideways.
   */
  private resizeTouch(v: View) {
    const n = this.n,
      fit = touchLayout(n, v.w, v.h, offersFillMarks(this.puzzle.size));
    this.tray.position.set(0, 0);
    this.tray.alpha = 1;
    this.cell = fit.cell;
    this.trayTile = fit.tile;
    this.slots = fit.slots;
    this.board.position.set(fit.x, fit.y);
    this.bannerBox.position.set(fit.banner.x, fit.banner.y);
    (this.banner.style as { wordWrapWidth: number }).wordWrapWidth = fit.banner.wrap;
    this.showBanner(this.banner.text);
    this.tally.visible = false;
    const w = n * this.cell;
    this.tapLayer.clear().rect(0, 0, w, w).fill({ color: 0xffffff, alpha: 0.001 });
    this.tapLayer.hitArea = new Rectangle(0, 0, w, w);
    this.tapLayer.position.copyFrom(this.board.position);
    this.lift(null);
    for (const node of this.touchLayer.removeChildren()) node.destroy();
    this.slotNodes = this.slots.map((slot, k) => {
      const node = new Container();
      node.position.set(slot.x, slot.y);
      node.hitArea = new Rectangle(0, 0, slot.w, slot.h);
      onTap(node, () => this.tapSlot(k), { cooldown: 60 });
      this.touchLayer.addChild(node);
      return node;
    });
    this.dirty = true;
    this.paintTray();
  }

  /** The hint's words, in a small panel (or nothing). */
  private showBanner(text: string) {
    this.banner.text = text;
    this.bannerBox.visible = text !== '';
    const g = this.bannerBg.clear();
    if (text)
      g.roundRect(0, 0, this.banner.width + 24, this.banner.height + 16, 14)
        .fill({ color: swatch.yellow.light, alpha: 0.95 })
        .stroke({ width: 3, color: swatch.yellow.line });
  }

  private center(i: number) {
    return squareCenter(this.geo, this.cell, i);
  }

  /** Where a square's number and blossom sit: its middle, or a little lower on a cage bed. */
  private bloomAt(i: number) {
    return bloomPoint(this.geo, this.cell, i);
  }

  /** The bed: soil, the numbers' blossoms and the box lines. Drawn again whenever something in it changes. */
  private paint() {
    this.dirty = false;
    const g = this.cellsG.clear(),
      geo = this.geo;
    const bad = new Set(conflicts(this.grid, this.shape));
    // The frame narrows where the bed runs nearly edge to edge (an upright phone), so the view never cuts it.
    const pad = Math.max(2, Math.min(16, this.board.x - 4));
    paintBed(g, {
      geo,
      n: this.n,
      cell: this.cell,
      grid: this.grid,
      given: this.given,
      cursor: this.cursor,
      pad,
      bad,
      stuck: new Set(deadEnds(this.grid, this.shape)),
    });
    if (geo.cages.length) {
      const off = new Set(wrongSums(this.grid, this.shape).map((c) => c.index));
      paintCages(g, geo, this.n, this.cell, off, this.sumTexts);
    }
    this.syncTexts(bad);
    const left = this.grid.filter((d) => !d).length;
    this.tally.text = `${left} to fill · ${this.entries} entered`;
  }

  /** Numbers and pencil marks, laid over the blossoms. */
  private syncTexts(bad: Set<number>) {
    const cell = this.cell,
      caged = this.geo.cages.length > 0;
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i],
        d = this.grid[i],
        mid = this.bloomAt(i);
      t.text = d ? String(d) : '';
      t.style.fill = bad.has(i) ? CLASH : this.given[i] ? ink : ENTERED;
      t.style.fontSize = Math.round(cell * (caged ? 0.46 : 0.5));
      t.position.set(mid.x, mid.y + 1);
      const marks = this.noteTexts[i];
      for (let k = 1; k <= this.n; k++) {
        const on = !d && (this.notes[i] & (1 << (k - 1))) !== 0;
        let note = marks[k - 1];
        if (!on) {
          if (note) note.visible = false;
          continue;
        }
        if (!note) {
          note = label(String(k), 14, ink, '500');
          note.eventMode = 'none';
          this.notesLayer.addChild(note);
          marks[k - 1] = note;
        }
        const at = (caged ? CAGE_NOTE_POSITIONS : NOTE_POSITIONS)(k),
          geo = this.geo;
        note.visible = true;
        note.style.fontSize = Math.max(13, Math.round(cell * 0.22));
        note.position.set(geo.colOf[i] * cell + at.x * cell, geo.rowOf[i] * cell + at.y * cell);
      }
    }
  }

  /** The tray at the right of the bed: one tile for each number, and a pencil for marks. */
  private paintTray() {
    if (!this.puzzle) return;
    const g = this.trayG.clear(),
      left = remaining(this.grid, this.n);
    this.trayText.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.touch) {
      // A tile sinks while it is pressed.
      const pressed = this.pressed && this.clock < this.pressed.until ? this.pressed.slot : null;
      paintTouchTray(g, this.trayText, this.slots, left, {
        noting: this.noting,
        sweeping: !!this.sweep,
        pressed,
      });
      this.tray.alpha = 1;
      return;
    }
    paintPadTray(g, this.trayText, this.n, this.trayTile, left, this.noting);
    this.tray.alpha = this.mode === 'tray' ? 1 : 0.8;
  }

  private trayCell(at: number) {
    const tile = this.trayTile,
      n = this.n;
    if (at >= n)
      return { x: 0, y: Math.ceil(n / COLS) * (tile + 10), w: COLS * tile + (COLS - 1) * 10, h: tile * 0.8 };
    return { x: (at % COLS) * (tile + 10), y: Math.floor(at / COLS) * (tile + 10), w: tile, h: tile };
  }

  update(dt: number) {
    this.clock += dt;
    if (!this.puzzle) return;
    if (this.dirty) this.paint();
    if (this.pressed && this.clock >= this.pressed.until) {
      this.pressed = null;
      this.paintTray();
    }
    if (this.sweep && this.clock >= this.sweep.at) this.sweepRow();
    const g = this.glow.clear(),
      ring = this.trayRing.clear();
    if (this.finished || this.busy) return;
    const geo = this.geo,
      cell = this.cell;
    if (this.flash && this.clock < this.flash.until)
      flashRings(g, geo, cell, this.flash.cells, this.flash.color);
    else this.flash = null;
    if (this.hinted) hintRings(g, geo, cell, this.hinted, 6 + 2 * Math.sin(this.clock * 6));
    cursorRing(g, geo, cell, this.cursor, this.mode === 'board');
    // The tray's highlight.
    if (this.mode === 'tray') {
      const t = this.trayCell(this.trayAt);
      ring
        .roundRect(t.x - 5, t.y - 5, t.w + 10, t.h + 10, 18)
        .stroke({ width: 7 + Math.sin(this.clock * 8), color: ink });
    }
  }

  destroy() {
    this.lensAt = null;
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Rounds and beds                                                                               */
  /* -------------------------------------------------------------------------------------------- */

  private async next() {
    this.busy = true;
    this.index++;
    if (this.index >= this.beds.length) return void this.finale();
    this.puzzle = this.beds[this.index];
    this.grid = this.puzzle.start.slice();
    this.given = this.puzzle.start.map((d) => d > 0);
    this.notes = this.grid.map(() => 0);
    this.entries = this.carry;
    this.carry = 0;
    this.hinted = null;
    this.flash = null;
    this.mode = 'board';
    this.noting = false;
    this.botPick = null;
    this.sweep = null;
    this.told = { clash: false, stuck: false, sum: false };
    this.wrongQuietUntil = 0;
    this.cursor = Math.max(
      0,
      this.grid.findIndex((d) => !d),
    );
    this.showBanner('');
    this.digits.removeChildren().forEach((c) => c.destroy());
    this.notesLayer.removeChildren().forEach((c) => c.destroy());
    this.sumsLayer.removeChildren().forEach((c) => c.destroy());
    this.sumTexts = this.geo.cages.map((c) => {
      const t = label(String(c.sum), 18, ink, '600');
      t.eventMode = 'none';
      t.anchor.set(0, 0);
      this.sumsLayer.addChild(t);
      return t;
    });
    this.texts = this.grid.map(() => {
      const t = label('', 40, ink);
      t.eventMode = 'none';
      this.digits.addChild(t);
      return t;
    });
    this.noteTexts = this.grid.map(() => Array<Text | null>(this.n).fill(null));
    this.resize(this.view);
    this.paint();
    this.board.alpha = 0;
    this.tray.alpha = 0;
    await this.ctx.tw.to(this.board, { alpha: 1 }, { duration: 0.3 });
    this.paintTray();
    this.busy = false;
    this.report();
    if (this.spoken) return;
    this.spoken = true;
    const patch = this.geo.patches !== null,
      caged = this.geo.cages.length > 0;
    if (caged) return this.ctx.instruct(this.touch ? 'sudoku.go-cages-touch' : 'sudoku.go-cages');
    return this.ctx.instruct(
      this.touch
        ? patch
          ? 'sudoku.go-patch-touch'
          : 'sudoku.go-touch'
        : patch
          ? 'sudoku.go-patch'
          : 'sudoku.go',
    );
  }

  /** Hand a course's numbers to the shell. `finished` means the bed just ended, so none of its entries are "in progress". */
  private report(finished = false) {
    const run = this.ctx.couch?.course;
    if (!run || !this.course) return;
    run.progress({
      board: this.index,
      boards: this.beds.length,
      done: this.done.slice(),
      attempts: finished ? 0 : this.entries,
      par: this.puzzle.blanks,
      minimum: this.course.minimum,
      assisted: this.assisted,
    });
  }

  /** The score for the bed just finished, over the board for a moment. */
  private async bedScore() {
    const best = this.puzzle.blanks,
      total = this.beds.length;
    const text =
      this.entries === best
        ? `Bed ${this.index + 1} of ${total}: ${this.entries} entries, a perfect bed!`
        : `Bed ${this.index + 1} of ${total}: ${this.entries} entries (fewest ${best})`;
    const note = label(text, 34, ink);
    note.position.set(this.board.x + (this.n * this.cell) / 2, Math.max(48, this.board.y - 56));
    note.alpha = 0;
    this.ctx.stage.addChild(note);
    await this.ctx.tw.to(note, { alpha: 1 }, { duration: 0.2 });
    await this.ctx.tw.wait(1.2);
    await this.ctx.tw.to(note, { alpha: 0 }, { duration: 0.25 });
    note.destroy();
  }

  private async bloom() {
    this.busy = true;
    this.sweep = null;
    this.hinted = null;
    this.flash = null;
    this.mode = 'board';
    this.showBanner('');
    this.excess += Math.max(0, this.entries - this.puzzle.blanks);
    if (this.course) {
      this.done.push(this.entries);
      this.report(true);
    }
    const n = this.n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const t = this.texts[r * n + c];
        void this.ctx.tw
          .to(t.scale, { x: 1.35, y: 1.35 }, { duration: 0.12 })
          .then(() => this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.14 }));
      }
      sfx.bell(3 + (r % 7), 0.25);
      await this.ctx.tw.wait(0.11);
    }
    const mid = this.ctx.stage.toLocal(
      this.board.toGlobal({ x: (n * this.cell) / 2, y: (n * this.cell) / 2 }),
    );
    this.ctx.particles.burst(mid.x, mid.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch.pink.light],
      count: 28,
      speed: [160, 400],
      gravity: 0,
      life: [0.6, 1.1],
    });
    this.ctx.pet.cheer();
    sfx.sparkle();
    // A course moves straight on after a short score; ordinary play praises.
    if (this.course) await this.bedScore();
    else await this.ctx.say('sudoku.bloom');
    await this.ctx.tw.to(this.board, { alpha: 0 }, { duration: 0.3 });
    await this.next();
  }

  private async finale() {
    if (this.settled) return;
    this.settled = true;
    this.finished = true;
    this.tray.visible = false;
    this.tally.visible = false;
    this.touchLayer.visible = false;
    this.tapLayer.visible = false;
    sfx.tada();
    await this.ctx.say('sudoku.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints, score: this.excess });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Controls                                                                                      */
  /* -------------------------------------------------------------------------------------------- */

  /** A finger on the bed: the square under it is chosen (a number given at the start can be chosen too, to look at its row, column and box). */
  private tapBed(gx: number, gy: number) {
    if (this.busy || this.finished || !this.puzzle) return;
    const p = this.board.toLocal({ x: gx, y: gy });
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const c = Math.floor(p.x / this.cell),
      r = Math.floor(p.y / this.cell);
    if (c < 0 || r < 0 || c >= this.n || r >= this.n) return;
    const to = r * this.n + c;
    if (to !== this.cursor) {
      this.cursor = to;
      this.dirty = true;
    }
    sfx.tick();
  }

  /** The square under a stage point, or null off the bed. */
  private squareAt(gx: number, gy: number): number | null {
    const p = this.board.toLocal({ x: gx, y: gy });
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
    const c = Math.floor(p.x / this.cell),
      r = Math.floor(p.y / this.cell);
    return c < 0 || r < 0 || c >= this.n || r >= this.n ? null : r * this.n + c;
  }

  private lensDown = (e: FederatedPointerEvent) => {
    const i = this.squareAt(e.global.x, e.global.y);
    if (i === null || this.busy || this.finished) return;
    this.lift({ id: e.pointerId, i });
  };

  private lensMove = (e: FederatedPointerEvent) => {
    if (!this.lensAt || e.pointerId !== this.lensAt.id) return;
    const i = this.squareAt(e.global.x, e.global.y);
    if (i !== null) this.lift({ id: e.pointerId, i });
  };

  /** Lifting the finger chooses the square it ended on, so a press can slide to a neighbour before it lands. */
  private lensUp = (e: FederatedPointerEvent) => {
    const t = this.lensAt;
    if (!t || e.pointerId !== t.id) return;
    this.lift(null);
    const i = this.squareAt(e.global.x, e.global.y);
    if (i !== null && i !== this.cursor && !this.busy && !this.finished) {
      this.cursor = i;
      this.dirty = true;
    }
  };

  /**
   * The lens: a 9 by 9 square is 42.7 CSS px on an upright phone, so while a finger is down the square it is on shows large above
   * the thumb, ringed in the flower's colour and holding its number (or its pencil marks), and it follows the finger.
   */
  private lift(t: { id: number; i: number } | null) {
    this.lensAt = t;
    const small = this.cell * this.view.scale < 44 - 0.5;
    this.lens.visible = !!t && small && this.touch && !this.finished;
    if (!t || !this.lens.visible) return;
    const mid = this.center(t.i);
    const r = Math.round(this.cell * 0.95);
    const x = Math.min(this.view.w - r - 8, Math.max(r + 8, this.board.x + mid.x));
    const y = Math.max(r + 8, this.board.y + mid.y - this.cell * 2.1);
    const d = this.grid[t.i];
    const g = this.lensArt.clear();
    g.circle(x, y, r)
      .fill({ color: cream })
      .stroke({ width: 6, color: d ? digitColor(d).line : this.given[t.i] ? wood.line : wood.light });
    const num = this.lensNum;
    if (d) {
      num.text = String(d);
      num.style.fontSize = Math.round(r * 1.1);
      num.style.fill = this.given[t.i] ? ink : ENTERED;
    } else {
      const marks: number[] = [];
      for (let k = 1; k <= this.n; k++) if (this.notes[t.i] & (1 << (k - 1))) marks.push(k);
      num.text = marks.join(' ');
      num.style.fontSize = Math.round(r * 0.5);
      num.style.fill = ink;
    }
    num.position.set(x, y);
  }

  /** A finger on a tile of the tray. The tile sinks at once; the number goes into the chosen square, or is pencilled in while Marks is on. */
  private tapSlot(k: number) {
    if (this.busy || this.finished || !this.puzzle) return;
    const s = this.slots[k];
    this.pressed = { slot: k, until: this.clock + 0.15 };
    if (s.kind === 'marks') {
      this.noting = !this.noting;
      sfx.pop(this.noting ? 8 : 4);
    } else if (s.kind === 'erase') this.back();
    else if (s.kind === 'hint') this.askForHint();
    else if (s.kind === 'again') this.restart();
    else if (s.kind === 'fill') this.fillMarks();
    else if (this.given[this.cursor]) sfx.squeak();
    else {
      this.lastDigit = s.d;
      if (this.noting) this.mark(s.d);
      else this.enter(s.d);
    }
    this.paintTray();
  }

  /** Only a controller (the couch, or the couch's own demonstration) calls `control`: from then on the bed is laid out for it. */
  private useController() {
    this.touch = false;
    this.touchLayer.visible = false;
    this.tapLayer.visible = false;
    this.tally.visible = true;
    this.resize(this.view);
  }

  /** A finger came back after keys: the bed goes back to its touch layout. */
  touchReturned() {
    if (this.touch || this.finished || !this.puzzle) return;
    this.touch = true;
    this.touchLayer.visible = true;
    this.tapLayer.visible = true;
    this.resize(this.view);
  }

  control(input: CouchControls, dt: number) {
    if (this.touch) this.useController();
    if (this.busy || this.finished || !this.puzzle) return;
    for (const dir of this.held.poll(input, dt)) this.move(dir);
    if (input.players.some((p) => p.action)) this.press();
    else if (input.players.some((p) => p.undo)) this.back();
  }

  private move(dir: number) {
    const n = this.n;
    if (this.mode === 'board') {
      const r = Math.floor(this.cursor / n),
        c = this.cursor % n;
      const nr = Math.min(n - 1, Math.max(0, r + [0, 1, 0, -1][dir])),
        nc = Math.min(n - 1, Math.max(0, c + [1, 0, -1, 0][dir]));
      const to = nr * n + nc;
      if (to === this.cursor) return;
      this.cursor = to;
      this.dirty = true;
      sfx.tick();
      return;
    }
    const at = this.trayAt;
    let to = at;
    if (at === n) {
      if (dir === 3) to = n - COLS;
    } else if (dir === 0 && at % COLS < COLS - 1) to = at + 1;
    else if (dir === 2 && at % COLS > 0) to = at - 1;
    else if (dir === 1) to = at + COLS < n ? at + COLS : n;
    else if (dir === 3 && at - COLS >= 0) to = at - COLS;
    if (to === at) return;
    this.trayAt = to;
    this.paintTray();
    sfx.tick();
  }

  /** The bottom button: open the tray on a square, choose from it, or flip the pencil. */
  private press() {
    const n = this.n;
    if (this.mode === 'board') {
      if (this.given[this.cursor]) return void sfx.squeak();
      this.mode = 'tray';
      this.trayAt = Math.min(n - 1, Math.max(0, (this.grid[this.cursor] || this.lastDigit) - 1));
      this.paintTray();
      sfx.pop(5);
      return;
    }
    if (this.trayAt === n) {
      this.noting = !this.noting;
      this.paintTray();
      sfx.pop(this.noting ? 8 : 4);
      return;
    }
    const digit = this.trayAt + 1;
    if (this.noting) return this.mark(digit);
    this.mode = 'board';
    this.lastDigit = digit;
    this.paintTray();
    this.enter(digit);
  }

  /** The left button: close the tray; on a square, take its number (or marks) back out. Nothing it does is counted. */
  private back() {
    if (this.mode === 'tray') {
      this.mode = 'board';
      this.paintTray();
      return;
    }
    const i = this.cursor;
    if (this.given[i]) return;
    if (this.grid[i]) this.clear(i);
    else if (this.notes[i]) {
      this.notes[i] = 0;
      this.dirty = true;
      sfx.pop(2);
    }
  }

  /**
   * Fill marks: pencil every number that still fits into each empty square without marks of her own, a row at a time.
   * It reads only the rules on the board, never the answer, so it is free: not a hint, not a miss, not an entry.
   */
  private fillMarks() {
    if (this.sweep) return;
    if (!this.grid.some((d, i) => !d && !this.notes[i])) return void sfx.tick();
    this.sweep = { row: 0, at: this.clock };
    if (!this.toldFill) {
      this.toldFill = true;
      void this.ctx.say('sudoku.fill-marks');
    }
  }

  private sweepRow() {
    const sweep = this.sweep!;
    if (fillMarksRow(this.grid, this.shape, this.notes, sweep.row).length) {
      sfx.pop(3 + (sweep.row % 6));
      this.dirty = true;
    }
    sweep.row++;
    sweep.at = this.clock + SWEEP_ROW;
    if (sweep.row >= this.n) {
      this.sweep = null;
      this.paintTray();
    }
  }

  private mark(digit: number) {
    const i = this.cursor;
    if (this.grid[i]) return void sfx.squeak();
    this.notes[i] ^= 1 << (digit - 1);
    this.dirty = true;
    sfx.pop(6);
  }

  private clear(i: number) {
    this.grid[i] = 0;
    if (this.hinted?.cell === i && this.hinted.kind === 'fix') this.dismissHint();
    this.dirty = true;
    this.paintTray();
    sfx.pop(2);
  }

  /** Put a number in the cursor's square. Placing counts one entry; what it clashes with is shown, and never forbidden. */
  private enter(digit: number) {
    const i = this.cursor,
      geo = this.geo;
    if (this.given[i] || this.grid[i] === digit) return void sfx.tick();
    this.grid[i] = digit;
    this.notes[i] = 0;
    for (const p of geo.peers[i]) this.notes[p] &= ~(1 << (digit - 1));
    this.entries++;
    this.dirty = true;
    this.paintTray();
    if (this.hinted?.cell === i) this.dismissHint();
    this.report();
    // A number the answer does not have is a miss, and the game says so: a boing, a red ring and a spoken hint.
    const wrong = digit !== this.puzzle.solution[i];
    if (wrong) this.misses++;
    const cage = geo.cageOf[i] >= 0 ? [geo.cages[geo.cageOf[i]]] : [];
    const mine = [...geo.housesOf[i], ...cage].find((h) =>
      h.cells.some((c) => c !== i && this.grid[c] === digit),
    );
    if (mine) {
      const twin = mine.cells.filter((c) => this.grid[c] === digit);
      this.flash = { cells: twin, color: swatch.red.fill, until: this.clock + 1.4 };
      sfx.boing();
      if (!this.told.clash) {
        this.told.clash = true;
        void this.ctx.say('sudoku.clash', { house: houseName(mine) });
      } else if (wrong) this.sayWrong(digit);
      return;
    }
    // A cage whose numbers do not add up rings red until fixed; it is never a miss of its own (a number in it is already wrong).
    const off = cage.length
      ? wrongSums(this.grid, this.shape).find((c) => c.index === cage[0].index)
      : undefined;
    if (off && !this.told.sum && this.clock >= this.wrongQuietUntil) {
      this.told.sum = true;
      this.wrongQuietUntil = this.clock + 4;
      void this.ctx.say('sudoku.cage-sum', {
        have: off.cells.reduce((t, c) => t + this.grid[c], 0),
        sum: off.sum,
      });
      // A right number in a cage some other number has put off its sum still pops below; only a wrong one boings.
      if (wrong) {
        sfx.boing();
        this.flash = { cells: [i], color: swatch.red.fill, until: this.clock + 1.4 };
        return;
      }
    }
    if (wrong) {
      this.flash = { cells: [i], color: swatch.red.fill, until: this.clock + 1.4 };
      sfx.boing();
      this.sayWrong(digit);
      return;
    }
    sfx.pop(4 + (i % 6));
    this.ctx.particles.burst(...this.stagePoint(i), {
      kind: 'dot',
      colors: [digitColor(digit).fill, 0xffffff],
      count: 5,
      speed: [40, 110],
      gravity: 0,
      life: [0.25, 0.45],
    });
    if (isSolved(this.grid, this.shape)) return void this.bloom();
    if (deadEnds(this.grid, this.shape).length && !this.told.stuck) {
      this.told.stuck = true;
      this.flash = {
        cells: deadEnds(this.grid, this.shape),
        color: swatch.orange.fill,
        until: this.clock + 2.2,
      };
      void this.ctx.say('sudoku.stuck');
    }
  }

  private sayWrong(digit: number) {
    if (this.clock < this.wrongQuietUntil) return;
    this.wrongQuietUntil = this.clock + 4;
    void this.ctx.say('sudoku.wrong', { n: digit });
  }

  private stagePoint(i: number): [number, number] {
    const mid = this.center(i),
      at = this.ctx.stage.toLocal(this.board.toGlobal(mid));
    return [at.x, at.y];
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Help                                                                                          */
  /* -------------------------------------------------------------------------------------------- */

  /** Couch pause menu's "Show a hint". Marks the run as helped for good. */
  askForHint() {
    if (this.busy || this.finished || !this.puzzle) return;
    const h = hintFor(this.grid, this.puzzle.start, this.puzzle.solution, this.shape);
    if (!h) return;
    this.hinted = h;
    this.hints++;
    this.assisted = true;
    this.cursor = h.cell;
    this.mode = 'board';
    this.paintTray();
    this.dirty = true;
    this.report();
    const [line, vars] = this.hintLine(h);
    this.showBanner(voice.line(line, vars));
    void this.ctx.say(line, vars);
  }

  private hintLine(h: Hint): [LineId, Record<string, string | number>] {
    switch (h.kind) {
      case 'fix':
        return ['sudoku.hint-fix', {}];
      case 'lone':
        return ['sudoku.hint-lone', { n: h.digit }];
      case 'place':
        return ['sudoku.hint-place', { n: h.digit, house: houseName(h.house) }];
      case 'few':
        return ['sudoku.hint-few', {}];
      case 'cage-last':
        return ['sudoku.hint-cage-last', { sum: h.cage.sum, have: h.have, n: h.digit }];
      default: {
        const via = h.via;
        if (via.tech === 'cage-sets') {
          const sets = via.sets!.map(spokenSet),
            vars = { k: via.cage!.cells.length, sum: via.cage!.sum, m: h.digit };
          return sets.length === 1
            ? ['sudoku.hint-cage-sets', { ...vars, set: sets[0] }]
            : ['sudoku.hint-cage-sets-or', { ...vars, sets: sets.join(', or ') }];
        }
        const house = houseName(via.house!);
        if (via.tech === 'xwing')
          return [
            'sudoku.hint-xwing',
            {
              lines: `${house}s`,
              n: via.digits![0],
              across: house === 'row' ? 'columns' : 'rows',
              m: h.digit,
            },
          ];
        return via.tech === 'pair'
          ? ['sudoku.hint-pair', { a: via.digits![0], b: via.digits![1], house, n: h.digit }]
          : ['sudoku.hint-locked', { n: via.digits![0], house, m: h.digit }];
      }
    }
  }

  private dismissHint() {
    this.hinted = null;
    this.showBanner('');
  }

  /**
   * Couch pause menu: start this bed over from its first position. Entries already made keep counting, so a restart is never
   * a way to improve a score.
   */
  restart() {
    if (this.finished || !this.puzzle || this.busy) return;
    this.grid = this.puzzle.start.slice();
    this.notes = this.grid.map(() => 0);
    this.cursor = Math.max(
      0,
      this.grid.findIndex((d) => !d),
    );
    this.mode = 'board';
    this.noting = false;
    this.botPick = null;
    this.sweep = null;
    this.dismissHint();
    this.flash = null;
    this.dirty = true;
    this.paintTray();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* The "watch me" demo                                                                           */
  /* -------------------------------------------------------------------------------------------- */

  /** The ghost finger on the how-to card: tap the square the easy steps can fill, then its number in the tray. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.puzzle || !this.touch) return null;
    if (!this.botPick || this.grid[this.botPick.cell]) this.botPick = this.pickNext();
    const pick = this.botPick;
    if (!pick) return null;
    if (this.cursor !== pick.cell) {
      const at = this.center(pick.cell);
      return { tap: { on: this.board, x: at.x, y: at.y }, receiver: this.tapLayer, pause: 0.3 };
    }
    const k = this.slots.findIndex((s) => s.kind === 'digit' && s.d === pick.digit);
    if (k < 0) return null;
    const s = this.slots[k];
    return {
      tap: { on: this.touchLayer, x: s.x + s.w / 2, y: s.y + s.h / 2 },
      receiver: this.slotNodes[k],
      pause: 0.3,
    };
  }

  /** A bot that solves the way the techniques do: the nearest number the easy steps can place, walked to and chosen from the tray. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    this.botWait -= dt;
    if (this.busy || this.finished || !this.puzzle || this.botWait > 0) return out;
    const p = out.players[0];
    p.active = true;
    if (!this.botPick || this.grid[this.botPick.cell]) this.botPick = this.pickNext();
    const pick = this.botPick;
    if (!pick) return out;
    if (this.mode === 'board') {
      if (this.cursor !== pick.cell) {
        p.direction = this.towards(this.cursor, pick.cell);
        this.botWait = 0.12;
      } else {
        p.action = true;
        this.botWait = 0.18;
      }
      return out;
    }
    const want = pick.digit - 1;
    if (this.trayAt === want) {
      p.action = true;
      this.botWait = 0.3;
      return out;
    }
    const r = Math.floor(this.trayAt / COLS),
      c = this.trayAt % COLS,
      wr = Math.floor(want / COLS),
      wc = want % COLS;
    p.direction = r !== wr ? (wr > r ? 1 : 3) : wc > c ? 0 : 2;
    this.botWait = 0.12;
    return out;
  }

  private pickNext() {
    const n = this.n,
      from = this.cursor;
    const dist = (c: number) =>
      Math.abs(Math.floor(c / n) - Math.floor(from / n)) + Math.abs((c % n) - (from % n));
    const options = placements(this.grid, this.shape);
    if (options.length) return options.sort((a, b) => dist(a.cell) - dist(b.cell))[0];
    const cell = this.grid
      .map((d, i) => (d ? -1 : i))
      .filter((i) => i >= 0)
      .sort((a, b) => dist(a) - dist(b))[0];
    return cell === undefined ? null : { cell, digit: this.puzzle.solution[cell] };
  }

  private towards(from: number, to: number) {
    const n = this.n,
      fr = Math.floor(from / n),
      fc = from % n,
      tr = Math.floor(to / n),
      tc = to % n;
    return fc !== tc ? (tc > fc ? 0 : 2) : tr > fr ? 1 : 3;
  }
}

/* ---------------------------------------------------------------------------------------------- */
/* The game's picture                                                                              */
/* ---------------------------------------------------------------------------------------------- */

/** A set of numbers as the pet says it: "1 and 2", or "1, 2 and 3". */
const spokenSet = (set: readonly number[]) =>
  set.length < 2 ? String(set[0]) : `${set.slice(0, -1).join(', ')} and ${set[set.length - 1]}`;

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SudokuGarden(ctx);
