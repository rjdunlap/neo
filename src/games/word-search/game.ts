import { Container, Graphics, Rectangle, type Text, type FederatedPointerEvent } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { HeldDirection, idle, type CouchControls } from '../../engine/controller';
import { onTap, palmOnGlass } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { courseGrids, courseMinimum, isWordCourse } from './course';
import { clampSlide, slideCentering } from '../../engine/slide';
import {
  blankFor,
  cellsOfWord,
  hiddenHint,
  hintFor,
  judgeLine,
  lineBetween,
  makeGrids,
  planFor,
  SMALL_GRID,
  STONE,
  type WordGrid,
  type WordPlan,
} from './logic';
import { MSG_H, PAD, SCHOOL_TOUCH, touchFrame, touchSquare, type Slot, type Viewport } from './layout';
import { themeById } from '../../learning/words/themes';
import {
  drawBand,
  drawBlank,
  drawButton,
  drawCursor,
  drawHintRing,
  drawListDot,
  drawListMarker,
  drawLit,
  drawMark,
  drawPaper,
  drawPressed,
  drawSlideEdges,
  drawStone,
  FOUND_GREY,
  GREY,
  paintTile,
  tileArt,
  type TileArt,
} from './art';

/** The gap between two picture tiles. */
const TILE_GAP = 10;
/** The paper around a grid, and half of it: the margin kept at each edge of the window when the grid slides. */
const EDGE = PAD / 2;
/** A finger that travels this far (logical units) between touching and lifting is sliding the grid, not tapping a letter. */
const SLIDE = 14;
/** The narrowest a message blank may be before the row wraps (level 6). */
const MSG_MIN_SLOT = 24;

/** A picture word's tile: the tile itself (the target) and its art. */
interface Tile extends TileArt {
  node: Container;
}

/** "FROG" read aloud and shown in the list as "frog". */
const spoken = (w: string) => w.charAt(0) + w.slice(1).toLowerCase();

/** A message's words in lines of at most `per` characters (spaces counted), as few lines as it takes. */
function wrapWords(message: string, per: number): string[] {
  const lines: string[] = [];
  for (const w of message.split(' ')) {
    const last = lines.length - 1;
    if (last >= 0 && lines[last].length + 1 + w.length <= per) lines[last] += ` ${w}`;
    else lines.push(w);
  }
  return lines;
}

class WordSearch implements Game {
  readonly plan: WordPlan;
  index = -1;
  misses = 0;
  hints = 0;
  /** Guesses beyond each grid's words, added up: the couch face-off score (lower is better). */
  excess = 0;
  busy = true;
  finished = false;
  grid!: WordGrid;
  cursor = 0;
  /** The first letter of the line being marked, if one is. */
  anchor: number | null = null;
  found = new Set<number>();
  /** Lines marked and checked on this grid, right or wrong: every one counts, a cancelled mark does not. */
  guesses = 0;
  hinted: { word: number; cell: number } | null = null;
  /** Level 7: how much the hint has shown of each hidden word (1: its first letter, 2: its start ringed too), and the word it last showed. */
  clues = new Map<number, 1 | 2>();
  clueWord: number | null = null;
  /** Level 8: misses on this grid; from the second, each one rings the start of a word without counting as help. */
  gridMisses = 0;
  /** Level 8: the word the last ring after a miss named, so a run of misses does not repeat the same line. */
  private ringSaid = -1;
  /** Level 8: the picture tiles, in their own layer so a tap reaches them (the list takes no touches). */
  readonly tileLayer = new Container();
  tiles: Tile[] = [];

  /** Touch play (every play outside the couch): tap a word's first letter, then its last. Couch play drives the same grid with a controller. */
  touch: boolean;
  /** Touch: the window on the grid and how far it is slid (0 when the whole grid is in view), in logical units. */
  vp: Viewport = { x: 0, y: 0, w: 0, h: 0 };
  scrollX = 0;
  scrollY = 0;
  maxX = 0;
  maxY = 0;
  slots: Slot[] = [];
  slotNodes: Container[] = [];
  /** A finger on the grid: where it began, how far the grid had slid, and whether it has become a slide. */
  drag: {
    id: number;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    cell: number;
    moved: boolean;
    marking: boolean;
  } | null = null;
  readonly touchLayer = new Graphics();
  readonly buttonLayer = new Container();
  private readonly frame = new Graphics();
  private readonly clip = new Container();
  private readonly clipMask = new Graphics();
  private readonly edges = new Graphics();
  private readonly buttonsG = new Graphics();
  private readonly buttonText = new Container();
  private readonly slideNote = label('', 20, GREY, '500');
  private pressed: { slot: number; until: number } | null = null;
  private edgesDirty = true;
  /** The geometry of the word list, so the list's marks and words agree: columns, rows' step, the first row, a column's width. */
  private listBox = { cols: 1, step: 38, top: 96, colW: 260 };

  private readonly grids: WordGrid[];
  private readonly board = new Container();
  private readonly paper = new Graphics();
  private readonly bands = new Graphics();
  private readonly letters = new Container();
  private readonly glow = new Graphics();
  /** Level 6: the stones, the leftover letters lit as the message is read out, and the message's row of blanks under the grid. */
  private readonly stones = new Graphics();
  private readonly reveal = new Graphics();
  private readonly messageRow = new Container();
  private readonly messageLines = new Graphics();
  private messageSlots: Text[] = [];
  private readonly list = new Container();
  private readonly listMarks = new Graphics();
  private readonly title = label('', 28, ink);
  private readonly tally = label('', 24, ink, '500');
  private texts: Text[] = [];
  private entries: Text[] = [];
  private cell = 56;
  private clock = 0;
  private view: View;
  private dirty = true;
  private readonly held = new HeldDirection();
  private botWait = 0.8;
  private told = { miss: false, root: false, free: false };
  /** Couch challenge course: fixed grids in a row. Null in ordinary play, where grids are drawn from the seed. */
  private readonly course: { minimum: number } | null;
  private done: number[] = [];
  /** Guesses already spent on the grid we are resuming, so leaving and coming back cannot erase them. */
  private carry = 0;
  private assisted = false;
  private spokenGo = false;
  private settled = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    const run = ctx.couch?.course;
    if (run && isWordCourse(run.id)) {
      this.grids = courseGrids(run.id);
      this.course = { minimum: courseMinimum(run.id) };
      this.index = run.resume.board - 1;
      this.done = run.resume.done.slice();
      this.carry = run.resume.attempts;
      this.assisted = run.resume.assisted;
    } else {
      // The how-to card's demonstration shows the taps, not a whole list of words.
      // Three words leave too many squares open for a message, so the demonstration's grid has none.
      this.grids = makeGrids(
        ctx.demo ? { ...this.plan, words: Math.min(this.plan.words, 3), message: false } : this.plan,
        ctx.rng,
      );
      this.course = null;
    }
    for (const part of [
      this.board,
      this.paper,
      this.bands,
      this.letters,
      this.glow,
      this.list,
      this.listMarks,
      this.title,
      this.tally,
      this.stones,
      this.reveal,
      this.messageRow,
      this.messageLines,
    ])
      part.eventMode = 'none';
    this.board.addChild(this.paper, this.stones, this.reveal, this.bands, this.letters, this.glow);
    this.messageRow.addChild(this.messageLines);
    this.list.addChild(this.listMarks);
    for (const part of [
      this.frame,
      this.clip,
      this.clipMask,
      this.edges,
      this.buttonsG,
      this.buttonText,
      this.slideNote,
    ])
      part.eventMode = 'none';
    this.clip.addChild(this.board, this.clipMask);
    ctx.stage.addChild(
      this.frame,
      this.clip,
      this.edges,
      this.list,
      this.title,
      this.tally,
      this.slideNote,
      this.messageRow,
    );
    this.touch = !ctx.couch;
    if (this.touch) {
      // One layer over the grid decides what a finger meant: a short touch is a tap on a letter, a longer one slides the grid.
      const L = this.touchLayer;
      L.eventMode = 'static';
      L.cursor = 'pointer';
      L.on('pointerdown', this.onDown);
      L.on('globalpointermove', this.onMove);
      L.on('pointerup', this.onUp);
      L.on('pointerupoutside', this.onUp);
      L.on('pointercancel', this.onCancel);
      this.tileLayer.eventMode = 'passive';
      ctx.stage.addChild(this.touchLayer, this.buttonsG, this.buttonText, this.buttonLayer, this.tileLayer);
    }
  }

  get n() {
    return this.grid.size;
  }

  start() {
    void this.next();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Layout and drawing                                                                            */
  /* -------------------------------------------------------------------------------------------- */

  resize(v: View) {
    this.view = v;
    if (!this.grid) return;
    if (this.touch) return this.resizeTouch(v);
    const n = this.n;
    // The controller reminder covers the bottom of the screen for the first ten seconds, so the grid stays above it.
    this.cell = Math.max(
      34,
      Math.min(66, Math.floor((v.h - 100 - 200 - (this.grid.message ? MSG_H : 0)) / n)),
    );
    const w = n * this.cell,
      left = Math.max(160, (v.w - w - 320) / 2);
    this.board.position.set(left, 104);
    this.list.position.set(left + w + 44, 104);
    this.title.anchor.set(0, 0.5);
    this.tally.anchor.set(0, 0.5);
    this.title.position.set(this.list.x, this.list.y);
    this.tally.position.set(this.list.x, this.list.y + 38);
    this.listBox = {
      cols: 1,
      step: Math.min(38, Math.floor((n * this.cell - 96) / this.grid.words.length)),
      top: 96,
      colW: 260,
    };
    this.layoutLetters();
    this.layoutList();
    this.layoutMessage(left, 104 + w + 24, w + 300);
    this.dirty = true;
  }

  /**
   * Touch layout. A letter's square is at least 64 across, so a grid that does not fit beside (or above) the word list
   * slides: the window shows part of it and a drag moves it. The list sits to the right, or under the grid on a tall view.
   * On an upright phone a grid that would fit only at squares smaller than a thumb slides at 86 instead (`touchSquare`).
   */
  private resizeTouch(v: View) {
    const n = this.n,
      words = this.grid.words.length,
      small = n <= planFor(SMALL_GRID).size,
      school = this.pictureTiles;
    const f = touchFrame(v.w, v.h, { n, words, school, small, message: !!this.grid.message });
    const { listX, listY, vp, btn } = f;
    this.listBox = f.listBox;
    this.title.position.set(f.title.x, f.title.y);
    this.tally.position.set(f.tally.x, f.tally.y);
    this.slideNote.position.set(f.slideNote.x, f.slideNote.y);
    this.list.position.set(listX, listY);
    this.title.anchor.set(0, 0.5);
    this.tally.anchor.set(0, 0.5);
    this.slideNote.anchor.set(0, 0.5);
    this.title.style.fontSize = 26;
    this.tally.style.fontSize = 20;
    const pad = PAD;
    this.cell = touchSquare(vp, { n, school, small, phone: f.phone });
    const size = n * this.cell;
    this.maxX = Math.max(0, size + pad - vp.w);
    this.maxY = Math.max(0, size + pad - vp.h);
    this.vp = vp;
    this.scrollX = Math.min(this.maxX, Math.max(0, this.scrollX));
    this.scrollY = Math.min(this.maxY, Math.max(0, this.scrollY));
    // The paper hugs a grid that is all in view, and fills the window when the grid slides.
    const fw = this.maxX > 0 ? vp.w : size + pad,
      fh = this.maxY > 0 ? vp.h : size + pad;
    drawPaper(this.frame.clear(), vp.x + (vp.w - fw) / 2 - 6, vp.y + (vp.h - fh) / 2 - 6, fw + 12, fh + 12);
    this.clipMask.clear().roundRect(vp.x, vp.y, vp.w, vp.h, 12).fill(0xffffff);
    this.clip.mask = this.clipMask;
    this.frame.visible = true;
    this.touchLayer.visible = true;
    this.touchLayer.clear().rect(vp.x, vp.y, vp.w, vp.h).fill({ color: 0xffffff, alpha: 0.001 });
    this.touchLayer.hitArea = new Rectangle(vp.x, vp.y, vp.w, vp.h);
    this.layoutBoard();
    this.slots = btn;
    for (const node of this.buttonLayer.removeChildren()) node.destroy();
    this.slotNodes = btn.map((slot, k) => {
      const node = new Container();
      node.position.set(slot.x, slot.y);
      node.hitArea = new Rectangle(0, 0, slot.w, slot.h);
      onTap(node, () => this.tapSlot(k), { cooldown: 60 });
      this.buttonLayer.addChild(node);
      return node;
    });
    this.slideNote.text = this.maxX > 0 || this.maxY > 0 ? 'Drag the grid to slide it' : '';
    this.slideNote.style.fontSize = 18;
    this.layoutLetters();
    this.layoutList();
    this.layoutMessage(vp.x, vp.y + vp.h + 14, vp.w);
    this.paintButtons();
    this.edgesDirty = true;
    this.dirty = true;
  }

  /** The grid sits at the window's top left, slid by the scroll; a grid smaller than the window is centred in it. */
  private layoutBoard() {
    const size = this.n * this.cell,
      { x, y, w, h } = this.vp;
    const offX = this.maxX > 0 ? EDGE : (w - size) / 2,
      offY = this.maxY > 0 ? EDGE : (h - size) / 2;
    this.board.position.set(x + offX - this.scrollX, y + offY - this.scrollY);
  }

  /** Slide the grid to `x`, `y` (kept inside what there is to see). */
  setScroll(x: number, y: number) {
    ({ x: this.scrollX, y: this.scrollY } = clampSlide(x, y, this.maxX, this.maxY));
    this.layoutBoard();
    this.edgesDirty = true;
  }

  /** Slide so that a square is in the middle of the window (or as near as the edges allow). */
  private showCell(i: number) {
    if (!this.touch || (this.maxX <= 0 && this.maxY <= 0)) return;
    const c = this.center(i);
    const to = slideCentering({ ...this.vp, maxX: this.maxX, maxY: this.maxY }, c.x, c.y, EDGE);
    this.setScroll(to.x, to.y);
  }

  /** Is this square wholly inside the window? */
  private inView(i: number, margin = 4) {
    const c = this.center(i),
      r = this.cell / 2,
      x = this.board.x + c.x,
      y = this.board.y + c.y;
    return (
      x - r >= this.vp.x + margin &&
      x + r <= this.vp.x + this.vp.w - margin &&
      y - r >= this.vp.y + margin &&
      y + r <= this.vp.y + this.vp.h - margin
    );
  }

  private center(i: number) {
    return {
      x: (i % this.n) * this.cell + this.cell / 2,
      y: Math.floor(i / this.n) * this.cell + this.cell / 2,
    };
  }

  private buildLetters() {
    this.letters.removeChildren().forEach((c) => c.destroy());
    // A stone keeps its square's place in `texts`, with no letter on it.
    this.texts = this.grid.letters.map((ch) => {
      const t = label(ch === STONE ? '' : ch, 36, ink);
      t.eventMode = 'none';
      this.letters.addChild(t);
      return t;
    });
  }

  /** Level 6: a blank for each of the message's letters, its words apart; empty on the other levels. */
  private buildMessage() {
    for (const c of this.messageRow.removeChildren()) if (c !== this.messageLines) c.destroy();
    this.messageRow.addChild(this.messageLines);
    this.messageLines.clear();
    const message = this.grid.message ?? '';
    this.messageSlots = [...message.replace(/ /g, '')].map(() => {
      const t = label('', 24, ink);
      t.eventMode = 'none';
      this.messageRow.addChild(t);
      return t;
    });
  }

  /** The blanks in a row (two when the row would be too narrow) across `w`, from `x`, `y` (the top of the first row). */
  private layoutMessage(x: number, y: number, w: number) {
    const message = this.grid.message,
      g = this.messageLines.clear();
    if (!message) return;
    this.messageRow.position.set(x, y);
    // Two lines at most, so the row stays inside its strip: on a narrow view the blanks shrink instead.
    let per = Math.floor(w / MSG_MIN_SLOT),
      lines = message.length <= per ? [message] : wrapWords(message, per);
    while (lines.length > 2) lines = wrapWords(message, ++per);
    const slot = Math.min(36, Math.floor(w / Math.max(...lines.map((l) => l.length)))),
      rowH = lines.length > 1 ? 32 : 44;
    let k = 0;
    lines.forEach((line, row) => {
      const left = (w - line.length * slot) / 2,
        base = row * rowH + rowH - 6;
      [...line].forEach((ch, i) => {
        if (ch === ' ') return;
        const cx = left + i * slot + slot / 2;
        drawBlank(g, cx, base, slot);
        const t = this.messageSlots[k++];
        t.style.fontSize = Math.round(Math.min(28, slot * 0.8));
        t.position.set(cx, base - t.style.fontSize * 0.6);
      });
    });
  }

  private layoutLetters() {
    const size = Math.round(this.cell * 0.6);
    this.texts.forEach((t, i) => {
      t.style.fontSize = size;
      const c = this.center(i);
      t.position.set(c.x, c.y + 1);
    });
  }

  private buildList() {
    for (const c of this.list.removeChildren()) if (c !== this.listMarks) c.destroy();
    this.list.addChild(this.listMarks);
    this.entries = this.grid.words.map((p) => {
      const t = label(this.entryText(p.word, false, 0), 26, ink);
      t.anchor.set(0, 0.5);
      t.eventMode = 'none';
      this.list.addChild(t);
      return t;
    });
    this.buildTiles();
  }

  /** Level 8 by touch: the list is pictures, not words. A controller (never at school) keeps the written list. */
  get pictureTiles() {
    return !!this.plan.pictures && this.touch;
  }

  /** Level 8: a tile a word, its picture above the word in capitals, a small speaker in the corner; a tap says the word. */
  private buildTiles() {
    for (const c of this.tileLayer.removeChildren()) c.destroy({ children: true });
    this.tiles = [];
    if (!this.plan.pictures) return;
    this.tiles = this.grid.words.map((p) => {
      const node = new Container(),
        art = tileArt(p.word);
      node.addChild(art.inner);
      node.hitArea = new Rectangle(0, 0, SCHOOL_TOUCH, SCHOOL_TOUCH);
      onTap(node, () => this.tapTile(p.word, art.inner), { cooldown: 250 });
      this.tileLayer.addChild(node);
      return { node, ...art };
    });
  }

  /** A tap on a picture: it sinks at once and the word is said. Free, any time, as often as she likes. */
  private tapTile(word: string, inner: Container) {
    if (this.finished) return;
    inner.y = 4;
    void this.ctx.tw.to(inner, { y: 0 }, { duration: 0.15 });
    sfx.pop(4);
    void this.ctx.say('wordsearch.word', { word: spoken(word) });
  }

  /** Level 8: the tiles beside the grid in two columns, or under it in one row. */
  private layoutTiles() {
    const side = this.view.w >= this.view.h,
      step = SCHOOL_TOUCH + TILE_GAP;
    this.tiles.forEach((t, i) => {
      if (side)
        t.node.position.set(this.list.x + (i % 2) * step, this.list.y + 66 + Math.floor(i / 2) * step);
      else t.node.position.set(this.list.x + i * (SCHOOL_TOUCH + 12), this.list.y + 48);
    });
  }

  /** Each tile as found, hinted (or ringed after two misses) or still to find. */
  private paintTiles() {
    this.tiles.forEach((t, i) => {
      const done = this.found.has(i);
      paintTile(t, i, done, this.hinted?.word === i && !done);
    });
  }

  /** A found picture hops once. */
  private hopTile(i: number) {
    const t = this.tiles[i];
    if (!t) return;
    void this.ctx.tw
      .to(t.pic.scale, { x: t.scale * 1.3, y: t.scale * 1.3 }, { duration: 0.12 })
      .then(() => this.ctx.tw.to(t.pic.scale, { x: t.scale, y: t.scale }, { duration: 0.16 }));
  }

  /** A list entry: the word itself, or on a hidden grid its blanks and length until it is found. */
  private entryText(word: string, found: boolean, stage: number) {
    return this.plan.hidden && !this.course
      ? found
        ? spoken(word)
        : blankFor(word, false, stage)
      : spoken(word);
  }

  /** Where word `i` sits in the list: down a column, then across to the next. */
  private entryAt(i: number) {
    const { cols, step, top, colW } = this.listBox,
      rows = Math.ceil(this.grid.words.length / cols);
    return { x: 34 + Math.floor(i / rows) * colW, y: top + (i % rows) * step };
  }

  private layoutList() {
    const { step } = this.listBox;
    this.entries.forEach((t, i) => {
      const at = this.entryAt(i);
      t.style.fontSize = Math.round(Math.min(28, step * 0.72));
      t.position.set(at.x, at.y);
      t.visible = !this.pictureTiles;
    });
    this.tileLayer.visible = this.pictureTiles && !this.finished;
    if (this.pictureTiles) this.layoutTiles();
    this.paintList();
  }

  /** The word list: a dot before each, the found ones struck through and grey, the hinted one on a marker. */
  private paintList() {
    const g = this.listMarks.clear(),
      { step, colW } = this.listBox;
    if (this.pictureTiles) {
      this.paintTiles();
      this.tally.text = `${this.found.size} of ${this.grid.words.length} found`;
      return;
    }
    this.grid.words.forEach((_, i) => {
      const { x, y } = this.entryAt(i),
        t = this.entries[i],
        done = this.found.has(i);
      t.style.fill = done ? FOUND_GREY : ink;
      if (this.plan.hidden) {
        // Blanks stand apart, so a word's length can be counted at a glance; a found word reads as a word.
        t.text = this.entryText(this.grid.words[i].word, done, this.clues.get(i) ?? 0);
        t.style.letterSpacing = done ? 0 : 4;
        // A long word's blanks pull closer, then shrink, so they stay inside their column.
        const room = colW - 50;
        if (t.width > room) t.style.letterSpacing = 1;
        if (t.width > room)
          t.style.fontSize = Math.max(18, Math.floor((Number(t.style.fontSize) * room) / t.width));
      }
      if ((this.hinted?.word === i || this.clueWord === i) && !done) drawListMarker(g, x, y, step, colW);
      drawListDot(g, x, y, i, done, t.width);
    });
    this.tally.text = this.touch
      ? `${this.found.size} of ${this.grid.words.length} found`
      : `${this.found.size} of ${this.grid.words.length} found · ${this.guesses} ${this.guesses === 1 ? 'guess' : 'guesses'}`;
  }

  /** The grid's paper and the bands over found words, redrawn when something changes. */
  private paint() {
    this.dirty = false;
    const w = this.n * this.cell,
      r = this.cell * 0.42;
    // Touch play has the window's own paper; the grid slides over it.
    this.paper.clear();
    if (!this.touch) drawPaper(this.paper, -14, -14, w + 28, w + 28);
    const s = this.stones.clear();
    this.grid.letters.forEach((ch, i) => {
      if (ch === STONE) drawStone(s, this.center(i), this.cell);
    });
    const g = this.bands.clear();
    this.found.forEach((idx) => {
      const cells = cellsOfWord(this.n, this.grid.words[idx]);
      drawBand(g, this.center(cells[0]), this.center(cells[cells.length - 1]), r, idx);
    });
  }

  update(dt: number) {
    this.clock += dt;
    if (!this.grid) return;
    if (this.dirty) this.paint();
    if (this.touch) {
      if (this.pressed && this.clock >= this.pressed.until) {
        this.pressed = null;
        this.paintButtons();
      }
      if (this.edgesDirty) this.paintEdges();
    }
    const g = this.glow.clear();
    if (this.finished || this.busy) return;
    const cell = this.cell,
      r = cell * 0.42;
    if (this.anchor !== null) {
      const line = lineBetween(this.n, this.anchor, this.cursor);
      drawMark(g, this.center(this.anchor), line ? this.center(this.cursor) : null, r);
    }
    if (this.hinted && !this.found.has(this.hinted.word))
      drawHintRing(g, this.center(this.hinted.cell), cell, this.clock);
    if (this.touch) {
      // The square under a finger lights at once.
      const d = this.drag;
      if (d && !d.moved && d.cell >= 0) drawPressed(g, this.center(d.cell), r);
      return;
    }
    drawCursor(g, this.center(this.cursor), cell);
  }

  destroy() {
    this.drag = null;
    const L = this.touchLayer;
    L.off('pointerdown', this.onDown);
    L.off('globalpointermove', this.onMove);
    L.off('pointerup', this.onUp);
    L.off('pointerupoutside', this.onUp);
    L.off('pointercancel', this.onCancel);
  }

  /** A soft strip along each edge that has more of the grid beyond it. */
  private paintEdges() {
    this.edgesDirty = false;
    const g = this.edges.clear();
    if (!this.touch || (this.maxX <= 0 && this.maxY <= 0)) return;
    drawSlideEdges(g, this.vp, {
      left: this.scrollX > 1,
      right: this.scrollX < this.maxX - 1,
      up: this.scrollY > 1,
      down: this.scrollY < this.maxY - 1,
    });
  }

  /** Touch play's two buttons: Hint and Start over. A button sinks while it is pressed. */
  private paintButtons() {
    const g = this.buttonsG.clear();
    this.buttonText.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.slots.forEach((s, k) => {
      const down = this.pressed?.slot === k && this.clock < this.pressed.until ? 3 : 0;
      this.buttonText.addChild(drawButton(g, s, down));
    });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Rounds and grids                                                                              */
  /* -------------------------------------------------------------------------------------------- */

  private async next() {
    this.busy = true;
    this.index++;
    if (this.index >= this.grids.length) return void this.finale();
    this.grid = this.grids[this.index];
    this.found = new Set();
    this.guesses = this.carry;
    this.carry = 0;
    this.anchor = null;
    this.hinted = null;
    this.told = { miss: false, root: false, free: false };
    this.clues = new Map();
    this.clueWord = null;
    this.gridMisses = 0;
    this.ringSaid = -1;
    this.cursor = Math.floor(this.n / 2) * this.n + Math.floor(this.n / 2);
    this.scrollX = 0;
    this.scrollY = 0;
    this.drag = null;
    this.title.text = themeById(this.grid.theme).name;
    this.reveal.clear();
    this.buildLetters();
    this.buildList();
    this.buildMessage();
    this.resize(this.view);
    this.board.alpha = 0;
    this.list.alpha = 0;
    this.messageRow.alpha = 0;
    this.tileLayer.alpha = 0;
    await Promise.all([
      this.ctx.tw.to(this.board, { alpha: 1 }, { duration: 0.3 }),
      this.ctx.tw.to(this.list, { alpha: 1 }, { duration: 0.3 }),
      this.ctx.tw.to(this.messageRow, { alpha: 1 }, { duration: 0.3 }),
      this.ctx.tw.to(this.tileLayer, { alpha: 1 }, { duration: 0.3 }),
    ]);
    this.busy = false;
    this.report();
    if (this.spokenGo) return;
    this.spokenGo = true;
    if (this.grid.message)
      return this.ctx.instruct(this.touch ? 'wordsearch.go-message' : 'wordsearch.go-message-keys');
    if (this.plan.hidden && !this.course)
      return this.ctx.instruct(this.touch ? 'wordsearch.go-hidden' : 'wordsearch.go-hidden-keys');
    if (this.pictureTiles) return this.ctx.instruct('wordsearch.go-school');
    return this.ctx.instruct(
      !this.touch
        ? 'wordsearch.go'
        : this.maxX > 0 || this.maxY > 0
          ? 'wordsearch.go-slide'
          : 'wordsearch.go-touch',
    );
  }

  /** Hand a course's numbers to the shell. `finished` means the grid just ended, so none of its guesses are "in progress". */
  private report(finished = false) {
    const run = this.ctx.couch?.course;
    if (!run || !this.course) return;
    run.progress({
      board: this.index,
      boards: this.grids.length,
      done: this.done.slice(),
      attempts: finished ? 0 : this.guesses,
      par: this.grid.words.length,
      minimum: this.course.minimum,
      assisted: this.assisted,
    });
  }

  /** The score for the grid just finished, over the board for a moment. */
  private async gridScore() {
    const best = this.grid.words.length,
      total = this.grids.length;
    const text =
      this.guesses === best
        ? `Grid ${this.index + 1} of ${total}: ${this.guesses} guesses, every one right!`
        : `Grid ${this.index + 1} of ${total}: ${this.guesses} guesses (fewest ${best})`;
    const note = label(text, 32, ink);
    note.position.set(this.view.w / 2, 52);
    note.alpha = 0;
    this.ctx.stage.addChild(note);
    await this.ctx.tw.to(note, { alpha: 1 }, { duration: 0.2 });
    await this.ctx.tw.wait(1.3);
    await this.ctx.tw.to(note, { alpha: 0 }, { duration: 0.25 });
    note.destroy();
  }

  private async cleared() {
    this.busy = true;
    this.hinted = null;
    this.anchor = null;
    this.excess += Math.max(0, this.guesses - this.grid.words.length);
    if (this.course) {
      this.done.push(this.guesses);
      this.report(true);
    }
    if (this.grid.message) await this.readMessage();
    const n = this.n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const t = this.texts[r * n + c];
        void this.ctx.tw
          .to(t.scale, { x: 1.3, y: 1.3 }, { duration: 0.1 })
          .then(() => this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.12 }));
      }
      sfx.bell(3 + (r % 7), 0.2);
      await this.ctx.tw.wait(0.07);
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
    if (this.course) await this.gridScore();
    else if (!this.grid.message) await this.ctx.say('wordsearch.cleared');
    await Promise.all([
      this.ctx.tw.to(this.board, { alpha: 0 }, { duration: 0.3 }),
      this.ctx.tw.to(this.list, { alpha: 0 }, { duration: 0.3 }),
      this.ctx.tw.to(this.messageRow, { alpha: 0 }, { duration: 0.3 }),
      this.ctx.tw.to(this.tileLayer, { alpha: 0 }, { duration: 0.3 }),
    ]);
    await this.next();
  }

  /**
   * Level 6's ending: the squares no word uses light one by one, top row first, left to right, each letter dropping into its
   * blank, then the pet reads the message out and it stays a moment to be read. Reading it is never checked.
   */
  private async readMessage() {
    const message = this.grid.message!,
      used = new Set(this.grid.words.flatMap((p) => cellsOfWord(this.n, p)));
    const cells = this.grid.letters.flatMap((ch, i) => (used.has(i) || ch === STONE ? [] : [i]));
    const g = this.reveal.clear(),
      r = this.cell * 0.42;
    for (const [k, i] of cells.entries()) {
      const c = this.center(i),
        slot = this.messageSlots[k];
      drawLit(g, c, r);
      if (slot) {
        slot.text = this.grid.letters[i];
        slot.scale.set(1.4);
        void this.ctx.tw.to(slot.scale, { x: 1, y: 1 }, { duration: 0.15 });
      }
      sfx.bell(3 + (k % 7), 0.12);
      await this.ctx.tw.wait(0.09);
    }
    await this.ctx.say('wordsearch.message', { message: spoken(message) });
    await this.ctx.tw.wait(2.5);
  }

  private async finale() {
    if (this.settled) return;
    this.settled = true;
    this.finished = true;
    this.title.visible = false;
    this.tally.visible = false;
    this.slideNote.visible = false;
    this.touchLayer.visible = false;
    this.buttonLayer.visible = false;
    this.buttonsG.visible = false;
    this.buttonText.visible = false;
    this.edges.visible = false;
    this.tileLayer.visible = false;
    this.drag = null;
    sfx.tada();
    await this.ctx.say('wordsearch.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints, score: this.excess });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Controls                                                                                      */
  /* -------------------------------------------------------------------------------------------- */

  /** A finger went down on the grid: the square lights at once, and what it does waits for the finger to move or lift. */
  private onDown = (e: FederatedPointerEvent) => {
    if (this.drag || this.busy || this.finished || !this.grid || palmOnGlass()) return;
    const p = this.touchLayer.toLocal(e.global);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const cell = this.cellAt(e.global.x, e.global.y);
    this.drag = {
      id: e.pointerId,
      sx: p.x,
      sy: p.y,
      ox: this.scrollX,
      oy: this.scrollY,
      cell,
      moved: false,
      marking: false,
    };
    if (cell >= 0) this.cursor = cell;
  };

  private onMove = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id || this.busy || this.finished) return;
    const p = this.touchLayer.toLocal(e.global);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const dx = p.x - d.sx,
      dy = p.y - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < SLIDE) return;
    d.moved = true;
    if (this.maxX > 0 || this.maxY > 0) {
      // A grid bigger than its window slides under the finger.
      this.setScroll(d.ox - dx, d.oy - dy);
      return;
    }
    // A grid that is all in view: drag from a first letter to a last one, as on paper.
    if (d.cell >= 0 && !d.marking) {
      d.marking = true;
      this.anchor = d.cell;
      this.hinted = null;
      this.paintList();
      sfx.pop(5);
    }
    const at = this.cellAt(e.global.x, e.global.y);
    if (at >= 0) this.cursor = at;
  };

  private onUp = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (this.busy || this.finished || !this.grid) return;
    if (!d.moved) {
      if (d.cell >= 0) this.tapCell(d.cell);
      return;
    }
    if (!d.marking) return;
    const end = this.cellAt(e.global.x, e.global.y);
    if (end < 0 || end === d.cell) return void this.cancel();
    this.cursor = end;
    // A drag that does not run straight is let go: neither right nor wrong, and it costs nothing.
    if (!lineBetween(this.n, d.cell, end)) {
      this.anchor = null;
      sfx.squeak();
      return;
    }
    this.press();
  };

  private onCancel = () => {
    const d = this.drag;
    this.drag = null;
    if (d?.marking) this.cancel();
  };

  /** The square under a point on the screen, or -1. */
  private cellAt(gx: number, gy: number) {
    const p = this.board.toLocal({ x: gx, y: gy });
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return -1;
    const c = Math.floor(p.x / this.cell),
      r = Math.floor(p.y / this.cell);
    return c < 0 || r < 0 || c >= this.n || r >= this.n ? -1 : r * this.n + c;
  }

  /**
   * A tap on a square. The first marks a word's first letter; a second on the same square lets go; a second on a square the
   * mark does not run straight to moves the first letter there (free); a second on a straight line checks it.
   */
  private tapCell(i: number) {
    this.cursor = i;
    if (this.anchor !== null && i !== this.anchor && !lineBetween(this.n, this.anchor, i)) {
      this.anchor = i;
      this.hinted = null;
      this.paintList();
      sfx.pop(5);
      return;
    }
    this.press();
  }

  /** A finger on a button: it sinks at once, then does its work. */
  private tapSlot(k: number) {
    if (this.busy || this.finished || !this.grid) return;
    this.pressed = { slot: k, until: this.clock + 0.15 };
    if (this.slots[k].kind === 'hint') this.askForHint();
    else this.restart();
    this.paintButtons();
  }

  /** Only a controller (the couch, or the couch's own demonstration) calls `control`: from then on the grid is laid out for it. */
  private useController() {
    this.touch = false;
    this.drag = null;
    this.touchLayer.visible = false;
    this.buttonLayer.visible = false;
    this.buttonsG.visible = false;
    this.buttonText.visible = false;
    this.frame.visible = false;
    this.edges.visible = false;
    this.slideNote.visible = false;
    this.tileLayer.visible = false;
    // Without its mask the window's shape would draw as a white sheet over the grid; the touch layout redraws it on return.
    this.clip.mask = null;
    this.clipMask.clear();
    this.scrollX = 0;
    this.scrollY = 0;
    this.board.position.set(0, 0);
    this.title.style.fontSize = 28;
    this.tally.style.fontSize = 24;
    this.resize(this.view);
  }

  /** A finger came back after keys: the grid goes back to its touch layout, sliding again when it is bigger than the window. */
  touchReturned() {
    if (this.touch || this.finished || !this.grid) return;
    this.touch = true;
    this.drag = null;
    for (const part of [
      this.touchLayer,
      this.buttonLayer,
      this.buttonsG,
      this.buttonText,
      this.edges,
      this.frame,
      this.slideNote,
    ])
      part.visible = true;
    this.resize(this.view);
  }

  control(input: CouchControls, dt: number) {
    if (this.touch) this.useController();
    if (this.busy || this.finished || !this.grid) return;
    for (const dir of this.held.poll(input, dt)) this.move(dir);
    if (input.players.some((p) => p.action)) this.press();
    else if (input.players.some((p) => p.undo)) this.cancel();
  }

  private move(dir: number) {
    const n = this.n,
      r = Math.floor(this.cursor / n),
      c = this.cursor % n;
    const nr = Math.min(n - 1, Math.max(0, r + [0, 1, 0, -1][dir])),
      nc = Math.min(n - 1, Math.max(0, c + [1, 0, -1, 0][dir]));
    const to = nr * n + nc;
    if (to === this.cursor) return;
    this.cursor = to;
    sfx.tick();
  }

  /** The bottom button: mark the first letter of a line, then (with the cursor on its last letter) check the line. */
  private press() {
    if (this.anchor === null) {
      this.anchor = this.cursor;
      this.hinted = null;
      this.paintList();
      sfx.pop(5);
      return;
    }
    if (this.cursor === this.anchor) return this.cancel();
    const line = lineBetween(this.n, this.anchor, this.cursor);
    // A crooked mark cannot be checked: it is neither right nor wrong, and costs nothing.
    if (!line) return void sfx.squeak();
    this.anchor = null;
    const result = judgeLine(this.grid, line, this.found, !!this.plan.hidden && !this.course);
    // Free lines and repeats on a hidden grid cost nothing, so they are not guesses either.
    if (result.kind === 'found' || result.kind === 'miss') this.guesses++;
    const hit = result.kind === 'found' ? result.word : -1;
    if (result.kind === 'again') {
      // A word already found, marked again: nothing to learn and nothing counted.
      sfx.pop(3);
    } else if (result.kind === 'free') {
      // On a hidden grid, trying a word that might be there is an experiment, never a miss.
      sfx.pop(2);
      if (!this.told.free) {
        this.told.free = true;
        void this.ctx.say('wordsearch.free');
      }
    } else if (hit < 0 && this.pictureTiles) {
      // School: every wrong line says so, and from the second miss on a grid the start of the nearest word is ringed, as help
      // that does not count as a hint (the glow after two misses).
      this.misses++;
      this.gridMisses++;
      sfx.boing();
      const said = this.ctx.say('wordsearch.miss-school');
      const ring = this.gridMisses >= 2 ? hintFor(this.grid, this.found, this.cursor) : null;
      if (ring) {
        this.hinted = ring;
        const fresh = ring.word !== this.ringSaid;
        this.ringSaid = ring.word;
        const word = spoken(this.grid.words[ring.word].word);
        // Only while that ring still stands: a word found (or a new mark) meanwhile makes the line stale.
        if (fresh)
          void said.then(() => {
            if (this.hinted === ring && !this.found.has(ring.word))
              void this.ctx.say('wordsearch.hint', { word });
          });
      }
    } else if (hit < 0) {
      this.misses++;
      sfx.boing();
      if (!this.told.miss) {
        this.told.miss = true;
        void this.ctx.say('wordsearch.miss');
      }
    } else {
      this.found.add(hit);
      this.dirty = true;
      if (this.hinted?.word === hit) this.hinted = null;
      if (this.clueWord === hit) this.clueWord = null;
      line.forEach((_, k) => sfx.bell(3 + (k % 7), 0.12));
      this.hopTile(hit);
      const said = this.ctx.say('wordsearch.found', { word: spoken(this.grid.words[hit].word) });
      // A root family: on its first word found, the pet says what the root means, once a grid.
      const root = themeById(this.grid.theme).root;
      if (root && !this.told.root) {
        this.told.root = true;
        void said.then(() => this.ctx.say(`wordsearch.root-${root}`));
      }
    }
    this.paintList();
    this.report();
    if (this.found.size === this.grid.words.length) void this.cleared();
  }

  /** The left button: let go of the line being marked. Nothing is counted. */
  private cancel() {
    if (this.anchor === null) return;
    this.anchor = null;
    sfx.pop(2);
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Help                                                                                          */
  /* -------------------------------------------------------------------------------------------- */

  /** Couch pause menu's "Show a hint": the first letter of a word not found yet, with the word named. Marks the run helped. */
  askForHint() {
    if (this.busy || this.finished || !this.grid) return;
    if (this.plan.hidden && !this.course) return this.hiddenHint();
    const h = hintFor(this.grid, this.found, this.cursor);
    if (!h) return;
    this.hinted = h;
    this.hints++;
    this.assisted = true;
    this.anchor = null;
    this.cursor = h.cell;
    // A ring off the window would be no hint at all: slide the grid so the letter is in view.
    this.showCell(h.cell);
    this.report();
    this.paintList();
    void this.ctx.say('wordsearch.hint', { word: spoken(this.grid.words[h.word].word) });
  }

  /**
   * Level 7's hint, which never names the word: first the first letter of the shortest word not found yet, in its blank, then its
   * start ringed in the grid. Each step counts as help.
   */
  private hiddenHint() {
    const h = hiddenHint(this.grid, this.found, this.clues);
    if (!h) return;
    this.hints++;
    this.assisted = true;
    this.anchor = null;
    this.clueWord = h.word;
    this.clues.set(h.word, h.stage);
    if (h.stage === 2) {
      this.hinted = { word: h.word, cell: h.cell };
      this.cursor = h.cell;
      this.showCell(h.cell);
    }
    this.report();
    this.paintList();
    void this.ctx.say(h.stage === 1 ? 'wordsearch.hidden-letter' : 'wordsearch.hidden-ring');
  }

  /** Couch pause menu: forget what was found and look again. Guesses already made keep counting, so a restart never improves a score. */
  restart() {
    if (this.finished || !this.grid || this.busy) return;
    this.found = new Set();
    this.anchor = null;
    this.hinted = null;
    this.dirty = true;
    this.paintList();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* The "watch me" demo                                                                           */
  /* -------------------------------------------------------------------------------------------- */

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger on the how-to card: tap a word's first letter and its last, sliding the grid first when a letter is out of view. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.grid || !this.touch) return null;
    const i = this.grid.words.findIndex((_, k) => !this.found.has(k));
    if (i < 0) return null;
    const cells = cellsOfWord(this.n, this.grid.words[i]);
    const first = cells[0],
      last = cells[cells.length - 1];
    // A mark begun at the wrong letter is let go by tapping it again.
    const target =
      this.anchor !== null && this.anchor !== first ? this.anchor : this.anchor === null ? first : last;
    if (!this.inView(target)) {
      const c = this.center(target),
        L = this.touchLayer,
        { x, y, w, h } = this.vp;
      const nx = Math.min(this.maxX, Math.max(0, c.x + EDGE - w / 2)),
        ny = Math.min(this.maxY, Math.max(0, c.y + EDGE - h / 2));
      const dx = nx - this.scrollX,
        dy = ny - this.scrollY;
      // The finger drags the grid the other way: it ends where the grid has moved by the same distance.
      const cx = x + w / 2,
        cy = y + h / 2;
      return {
        trace: { on: L, x: cx + dx / 2, y: cy + dy / 2 },
        via: [{ on: L, x: cx - dx / 2, y: cy - dy / 2 }],
        receiver: L,
        pause: 0.4,
      };
    }
    const at = this.center(target);
    return {
      tap: { on: this.board, x: at.x, y: at.y },
      receiver: this.touchLayer,
      pause: this.anchor === null ? 0.35 : 0.7,
    };
  }

  /** A bot that finds the words in list order: walk to a word's first letter, mark it, walk to its last letter, check. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    this.botWait -= dt;
    if (this.busy || this.finished || !this.grid || this.botWait > 0) return out;
    const i = this.grid.words.findIndex((_, k) => !this.found.has(k));
    if (i < 0) return out;
    const cells = cellsOfWord(this.n, this.grid.words[i]);
    const p = out.players[0];
    p.active = true;
    const first = cells[0],
      last = cells[cells.length - 1],
      n = this.n;
    // A mark begun in the wrong place is let go first.
    if (this.anchor !== null && this.anchor !== first) {
      p.undo = true;
      this.botWait = 0.2;
      return out;
    }
    const target = this.anchor === null ? first : last;
    if (this.cursor !== target) {
      const fr = Math.floor(this.cursor / n),
        fc = this.cursor % n,
        tr = Math.floor(target / n),
        tc = target % n;
      p.direction =
        Math.abs(tc - fc) >= Math.abs(tr - fr) && fc !== tc
          ? tc > fc
            ? 0
            : 2
          : tr > fr
            ? 1
            : tr < fr
              ? 3
              : tc > fc
                ? 0
                : 2;
      this.botWait = 0.07;
      return out;
    }
    p.action = true;
    this.botWait = this.anchor === null ? 0.25 : 0.7;
    return out;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordSearch(ctx);
