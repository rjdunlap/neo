import { Container, Graphics, Rectangle, type FederatedPointerEvent, type Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap, palmOnGlass } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  JAR_OUTER,
  drawCard,
  drawCross,
  drawFlag,
  drawJar,
  drawJarIcon,
  tenBadgeScale,
  tenLabelAt,
} from './art';
import {
  boardBox,
  cardBoxes,
  cellBox,
  gridFor,
  layout,
  numberAt,
  pageOf,
  type Box,
  type Layout,
} from './layout';
import {
  Misses,
  botGuess,
  clueLines,
  printed,
  fault,
  faultLine,
  fresh,
  hint,
  hintLine,
  holds,
  lastStanding,
  makeBoard,
  marksKey,
  nearestByEye,
  numbersOf,
  pile,
  planFor,
  rowOf,
  sweepRun,
  toggled,
  wrongNumbers,
  type Board,
  type Clue,
  type Hint,
  type Marks,
  type Pebble,
} from './logic';

const line = (id: string) => id as LineId;

/** `guess`: plant the first guess; `clues`: cross off; `last`: choose a card; `reveal`: the jar pours and is counted. */
type Phase = 'guess' | 'clues' | 'last' | 'reveal' | 'done';

/** The smallest the list of earlier clues is drawn, as a share of the note's size (about 11 CSS px on an upright phone). */
const NOTE_MIN_SCALE = 0.9;
const NOTE_GUESS = 'About how many? Tap your first guess on the board, then press First clue.';
const NOTE_CLUE =
  'Cross off every number the clue rules out (tap, or sweep along a row), then press Next clue.';

/** Seconds between rows of ten in the count, and between the ones after them. */
const TEN_PACE = 0.45;
const ONE_PACE = 0.22;

/** A box drawn as a button: a rounded card with a wood edge. */
function card(g: Graphics, b: Box, fill: number, edge: number = wood.line, width = 4) {
  g.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 20)
    .fill(fill)
    .stroke({ width, color: edge });
}

/** A finger on the board: the state its stroke gives every number it passes, and where it last was. */
interface Stroke {
  id: number;
  crossed: boolean;
  last: { x: number; y: number };
}

class JarClues implements Game {
  readonly level: number;
  readonly board: Board;
  /** The level's plan: the board's top and row width, the jar's brim and ten line. */
  private readonly plan: ReturnType<typeof planFor>;
  readonly pebbles: Pebble[];
  phase: Phase = 'guess';
  finished = false;
  /** Clues shown so far. */
  shown = 0;
  marks: Marks;
  guess: number | null = null;
  chosen: number | null = null;
  /** The number a fault lit, and the hint showing with the board it was given on. */
  faultN: number | null = null;
  hintNow: (Hint & { at: string }) | null = null;
  /** The pebbles poured into the tray so far, in the reveal. */
  poured = 0;
  /** Level 7 on a paged board: the half showing, 0 for 1–50 and 1 for 51–100. */
  page = 0;
  private readonly score = newTally();
  private readonly counted = new Misses();
  /** The boards a hint has been counted on: a hint on the same board again is free, however it was asked for. */
  private readonly hintedOn = new Set<string>();
  private gen = 0;
  /** Bumped by every line said, so a clue's later lines give way. */
  private voice = 0;
  private L: Layout;
  private clock = 0;
  /** The note's words; null shows the default for the phase (what to do, or the earlier clues). */
  private noteText: string | null = null;
  private stroke: Stroke | null = null;
  /** The finger on the board and the number under it: the lens lifts that number clear of the thumb. */
  private touch: { id: number; n: number } | null = null;
  private readonly backdrop: Backdrop;
  private readonly chrome = new Graphics();
  private readonly jarArt = new Graphics();
  private readonly boardArt = new Graphics();
  private readonly marksArt = new Graphics();
  private readonly glow = new Graphics();
  private readonly lens = new Container();
  private readonly lensArt = new Graphics();
  private readonly lensNum: Text = label('', 40);
  private readonly texts = new Container();
  private readonly numbers: Text[] = [];
  private readonly note: Text = label('', 24);
  private readonly clueText: Text = label('', 30);
  /** The touch layer over the board: taps and sweeps. */
  readonly pad = new Container();
  readonly clueCard = new Container();
  readonly help = new Container();
  readonly next = new Container();
  readonly cards: Container[] = [0, 1, 2].map(() => new Container());
  /** A paged board's two tabs: "1–50" and "51–100". */
  readonly tabs: Container[] = [0, 1].map(() => new Container());

  constructor(private readonly ctx: GameContext) {
    this.level = planFor(ctx.level).level;
    this.board = makeBoard(this.level, ctx.rng);
    this.plan = planFor(this.level);
    this.marks = fresh(this.plan.top);
    this.pebbles = pile(this.board.count, new Rng(ctx.rng.int(1, 2 ** 30)), this.plan.top);
    this.backdrop = new Backdrop(
      {
        sky: [0xd9c8f2, 0xffe9c4],
        hills: [0xb9c8f2, 0x9ed6d8, 0xa8dc8f],
        horizon: 0.3,
        clouds: 1,
        sun: false,
        seed: 223,
      },
      ctx.view,
    );
    this.L = layout(ctx.view, gridFor(this.level));
    for (const g of [this.chrome, this.jarArt, this.boardArt, this.marksArt, this.glow]) g.eventMode = 'none';
    this.texts.eventMode = 'none';
    this.lens.eventMode = 'none';
    this.lens.visible = false;
    this.lensNum.eventMode = 'none';
    this.lens.addChild(this.lensArt, this.lensNum);
    for (const t of [this.note, this.clueText]) {
      t.eventMode = 'none';
      t.style.wordWrap = true;
    }
    this.note.style.fontWeight = '500';
    for (const n of numbersOf(this.board)) {
      const t = label(String(n), 30);
      t.eventMode = 'none';
      this.numbers.push(t);
    }
    this.pad.eventMode = 'static';
    this.pad.on('pointerdown', this.onDown);
    this.pad.on('globalpointermove', this.onMove);
    this.pad.on('pointerup', this.onUp);
    this.pad.on('pointerupoutside', this.onUp);
    // Pixi does not pass the DOM's pointercancel on: a stroke a system gesture swallows ends here.
    ctx.listen(
      window,
      'pointercancel',
      () => {
        this.stroke = null;
        this.lift(null);
      },
      { capture: true },
    );
    onTap(this.clueCard, () => this.rehear());
    onTap(this.help, () => this.askForHint());
    onTap(this.next, () => this.pressNext());
    this.cards.forEach((c, i) => onTap(c, () => this.choose(i)));
    this.tabs.forEach((c, i) => onTap(c, () => this.showPage(i)));
    ctx.stage.addChild(
      this.backdrop,
      this.chrome,
      this.jarArt,
      this.boardArt,
      ...this.numbers,
      this.marksArt,
      this.glow,
      this.texts,
      this.note,
      this.clueText,
      this.pad,
      this.lens,
      this.clueCard,
      this.help,
      this.next,
      ...this.tabs,
      ...this.cards,
    );
    this.resize(ctx.view);
  }

  /** What a scripted play reads. */
  get state() {
    return {
      level: this.level,
      phase: this.phase,
      count: this.board.count,
      clues: this.board.clues.map((c) => c.words),
      shown: this.shown,
      guess: this.guess,
      chosen: this.chosen,
      crossed: numbersOf(this.board).filter((n) => this.marks[n - 1]),
      wrong: this.phase === 'clues' ? wrongNumbers(this.board, this.shown, this.marks) : [],
      last: lastStanding(this.board),
      misses: this.score.misses,
      hints: this.score.hints,
      hint: this.hintNow ? { row: this.hintNow.row, lit: this.hintNow.lit.slice() } : null,
      fault: this.faultN,
      note: this.noteNow(),
      paged: this.L.paged,
      page: this.page,
      finished: this.finished,
    };
  }

  start() {
    void this.ctx.instruct(line('jarclues.start'));
  }

  destroy() {
    this.finished = true;
    this.stroke = null;
    this.lift(null);
    this.gen++;
  }

  // ---- the board: the guess, crossing off and sweeping ----

  private onDown = (e: FederatedPointerEvent) => {
    if (this.finished || palmOnGlass()) return;
    // A release that never arrived must not freeze the board: a new first finger starts afresh.
    if (this.stroke) {
      if (!e.isPrimary) return;
      this.stroke = null;
    }
    const p = this.pad.toLocal(e.global);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const n = numberAt(this.L, p.x, p.y, this.page);
    if (n === null) return;
    this.touch = { id: e.pointerId, n };
    if (this.phase === 'guess') this.plant(n);
    else if (this.phase === 'clues') {
      const crossed = !this.marks[n - 1];
      this.stroke = { id: e.pointerId, crossed, last: { x: p.x, y: p.y } };
      this.mark(n, crossed);
    }
    this.lift(this.touch);
  };

  private onMove = (e: FederatedPointerEvent) => {
    if (this.touch && e.pointerId === this.touch.id) {
      const q = this.pad.toLocal(e.global);
      const m = Number.isFinite(q.x) && Number.isFinite(q.y) ? numberAt(this.L, q.x, q.y, this.page) : null;
      if (m !== null) this.touch.n = m;
    }
    const s = this.stroke;
    if (!s || e.pointerId !== s.id || this.phase !== 'clues') return this.lift(this.touch);
    const p = this.pad.toLocal(e.global);
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    // Every number the finger passes takes the stroke's state, even when a quick sweep skips a frame.
    const step = this.L.board.cell / 4;
    const dx = p.x - s.last.x,
      dy = p.y - s.last.y;
    const k = Math.max(1, Math.ceil(Math.hypot(dx, dy) / step));
    for (let i = 1; i <= k; i++) {
      const n = numberAt(this.L, s.last.x + (dx * i) / k, s.last.y + (dy * i) / k, this.page);
      if (n !== null) this.mark(n, s.crossed);
    }
    s.last = { x: p.x, y: p.y };
    this.lift(this.touch);
  };

  private onUp = (e: FederatedPointerEvent) => {
    if (this.stroke && e.pointerId === this.stroke.id) this.stroke = null;
    if (this.touch && e.pointerId === this.touch.id) this.lift(null);
  };

  /**
   * The lens: a number is 37 CSS px wide on an upright phone, so while a finger is down its number shows large above the thumb, ringed red
   * and struck through when it is crossed off. It follows the finger and goes when the finger lifts.
   */
  private lift(t: { n: number } | null) {
    if (!t) this.touch = null;
    const n = t?.n;
    this.lens.visible = n !== undefined && !this.finished;
    if (n === undefined || !this.lens.visible) return;
    const cell = this.L.board.cell;
    const b = cellBox(this.L, n);
    const r = Math.round(cell * 0.95);
    const x = Math.min(this.ctx.view.w - r - 8, Math.max(r + 8, b.x));
    const y = Math.max(r + 8, b.y - cell * 2.1);
    const crossed = this.phase === 'clues' && this.marks[n - 1];
    const g = this.lensArt.clear();
    g.circle(x, y, r)
      .fill({ color: cream })
      .stroke({ width: 6, color: crossed ? swatch.red.line : wood.light });
    const num = this.lensNum;
    num.text = String(n);
    num.style.fontSize = Math.round(r * 1.1);
    num.style.fill = crossed ? swatch.red.line : ink;
    num.position.set(x, y);
    if (crossed)
      g.moveTo(x - r * 0.55, y + r * 0.55)
        .lineTo(x + r * 0.55, y - r * 0.55)
        .stroke({ width: 8, color: swatch.red.line, cap: 'round' });
  }

  /** A tab tapped: that half of the board shows. A stroke in progress ends, so a sweep stays on its own half. */
  showPage(p: number) {
    if (this.finished || this.phase === 'reveal' || !this.L.paged || p === this.page) return;
    sfx.pop(5);
    this.page = p;
    this.stroke = null;
    this.lift(null);
    this.draw();
  }

  /**
   * Before an explanation or a hint about `n`: on a paged board, the half holding `n` shows. Returns the caption's lead
   * ("On 51 to 100: ", only when the page turned) and the lines to say first when the page turned by itself.
   */
  private turnTo(n: number): { lead: string; lines: string[] } {
    const p = pageOf(n);
    if (!this.L.paged || p === this.page) return { lead: '', lines: [] };
    const lead = p ? 'On 51 to 100: ' : 'On 1 to 50: ';
    this.page = p;
    this.stroke = null;
    this.lift(null);
    return { lead, lines: ['jarclues7.page'] };
  }

  private plant(n: number) {
    sfx.pop(4);
    this.guess = n;
    this.draw();
  }

  private mark(n: number, crossed: boolean) {
    if (this.marks[n - 1] === crossed) return;
    this.marks = toggled(this.marks, n, crossed);
    this.faultN = null;
    if (crossed) sfx.tick();
    else sfx.pop(6);
    this.draw();
  }

  // ---- the clues and the check ----

  private get current() {
    return this.board.clues[this.shown - 1];
  }

  /** One line. Anything said stops a clue's lines still to come. */
  private say(id: string) {
    this.voice++;
    return this.ctx.say(line(id));
  }

  /** Several lines in turn, as one: anything said after stops the rest. */
  private async sayLines(ids: readonly string[]) {
    const v = ++this.voice;
    const g = this.gen;
    for (const id of ids) {
      if (v !== this.voice || g !== this.gen) return;
      await this.ctx.say(line(id));
    }
  }

  /** A clue's lines in turn: a one-of-two clue says its lead line and then its two clues, unless something else is said. */
  private async sayClue(c: Clue) {
    const v = ++this.voice;
    const g = this.gen;
    for (const id of clueLines(c)) {
      if (v !== this.voice || g !== this.gen) return;
      await this.ctx.say(line(id));
    }
  }

  /** The clue card: the clue again, and the note back to the earlier clues. */
  private rehear() {
    if (this.phase === 'clues' && this.noteText !== null) {
      this.noteText = null;
      this.draw();
    }
    if (this.phase === 'clues' && this.current) void this.sayClue(this.current);
    else if (this.phase === 'guess') void this.say('jarclues.guess');
    else if (this.phase === 'last') void this.say('jarclues.last');
  }

  /** First clue, Next clue or Last look. */
  pressNext() {
    if (this.finished) return;
    if (this.phase === 'guess') {
      if (this.guess === null) {
        sfx.tick();
        void this.say('jarclues.guess');
        return;
      }
      return this.nextClue();
    }
    if (this.phase !== 'clues') return;
    if (!holds(this.board, this.shown, this.marks)) return this.wrongBoard();
    if (this.shown < this.board.clues.length) this.nextClue();
    else this.lastLook();
  }

  private nextClue() {
    sfx.pluck(3 + this.shown, 0.3);
    this.phase = 'clues';
    this.shown++;
    this.faultN = null;
    this.hintNow = null;
    this.noteText = null;
    this.draw();
    void this.sayClue(this.current);
  }

  /** A board that does not hold: a boing and the lowest wrong number with a true reason. One miss per distinct board at a clue. */
  private wrongBoard() {
    const f = fault(this.board, this.shown, this.marks)!;
    const due = this.counted.count(this.shown, this.marks) && missEvery(this.score);
    sfx.boing();
    const turn = this.turnTo(f.n);
    this.faultN = f.n;
    this.hintNow = null;
    this.noteText = turn.lead + f.words;
    this.draw();
    const g = this.gen;
    const at = this.boardKey();
    const said = this.sayLines([...turn.lines, faultLine(f)]);
    // The clue follows only if nothing else has been said since; the earned hint still comes for this board.
    const v = this.voice;
    void said
      .then(() => (g === this.gen && v === this.voice ? this.sayClue(f.clue ?? this.current) : undefined))
      .then(() => {
        // The second counted miss brings one assisted hint, for the board it was earned on.
        if (due && g === this.gen && this.phase === 'clues' && this.boardKey() === at) this.showHint();
      });
  }

  private boardKey() {
    return `${this.shown}:${marksKey(this.marks)}`;
  }

  // ---- hints ----

  readonly hintLabel = 'Help';

  /** The lowest row with a wrong number: its wrong numbers lit and the working. A new hint counts once; a repeat is free. */
  private showHint() {
    const at = this.boardKey();
    const h = hint(this.board, this.shown, this.marks);
    if (!h) {
      this.hintNow = null;
      this.noteText = 'This board fits the clue. Ask for the next one.';
      this.draw();
      void this.say(hintLine(null));
      return;
    }
    if (!this.hintedOn.has(at)) {
      hinted(this.score);
      this.hintedOn.add(at);
    }
    const turn = this.turnTo(h.lit[0]);
    this.hintNow = { ...h, at };
    this.faultN = null;
    this.noteText = turn.lead + this.hintNow.words;
    this.draw();
    // The hint's line, then the clue's own while the numbers are lit.
    const g = this.gen;
    const said = this.sayLines([...turn.lines, hintLine(this.hintNow)]);
    const v = this.voice;
    void said.then(() =>
      g === this.gen && v === this.voice && this.phase === 'clues' ? this.sayClue(this.current) : undefined,
    );
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.finished) return;
    sfx.tick();
    if (this.phase === 'guess') return void this.say('jarclues.guess');
    if (this.phase === 'clues') this.showHint();
  }

  // ---- the last look and the reveal ----

  private lastLook() {
    sfx.sparkle();
    this.phase = 'last';
    this.faultN = null;
    this.hintNow = null;
    this.noteText = 'The clues have run out. Look at the jar: which one does it hold?';
    this.draw();
    void this.say('jarclues.last');
  }

  /** A card is chosen: a judgement, never a miss. */
  choose(i: number) {
    const ns = lastStanding(this.board);
    if (this.phase !== 'last' || i >= ns.length) return;
    sfx.pop(8);
    this.chosen = ns[i];
    void this.reveal(++this.gen);
  }

  private async reveal(g: number) {
    this.phase = 'reveal';
    // The pour fills 1–50 first, then turns to 51–100 and goes on.
    this.page = 0;
    this.draw();
    await this.ctx.tw.wait(0.5);
    const count = this.board.count;
    // Rows of ten first, one note each, then the ones.
    while (this.poured + 10 <= count) {
      if (g !== this.gen) return;
      this.poured += 10;
      if (this.poured > 50 && this.L.paged) this.page = 1;
      sfx.bell(1 + this.poured / 10, 0.3);
      this.noteText = `${this.poured}`;
      this.draw();
      await this.ctx.tw.wait(TEN_PACE);
    }
    while (this.poured < count) {
      if (g !== this.gen) return;
      this.poured++;
      if (this.poured > 50 && this.L.paged) this.page = 1;
      sfx.pop(4 + (this.poured % 5));
      this.noteText = `${this.poured}`;
      this.draw();
      await this.ctx.tw.wait(ONE_PACE);
    }
    if (g !== this.gen) return;
    const close = this.guess !== null && Math.abs(this.guess - count) <= this.plan.close;
    this.noteText = `Your first guess was ${this.guess}. You chose ${this.chosen}. The jar holds ${count}.${
      close ? ' Close from the start.' : ''
    }`;
    this.phase = 'done';
    this.finished = true;
    this.draw();
    this.ctx.pet.cheer();
    sfx.tada();
    await this.say('jarclues.holds');
    if (g !== this.gen) return;
    if (close) await this.say('jarclues.close');
    if (g !== this.gen) return;
    await this.ctx.tw.wait(0.6);
    if (g !== this.gen) return;
    this.ctx.finish(tally(this.score));
  }

  // ---- drawing ----

  /**
   * What the note says: its words, or the phase's default (the earlier clues, one per line, once there are any). `drop`
   * leaves out that many of the oldest earlier clues behind a "…" line, when the whole list would not fit at a readable size.
   */
  private noteNow(drop = 0) {
    if (this.noteText !== null) return this.noteText;
    if (this.phase === 'guess') return NOTE_GUESS;
    const earlier = this.board.clues.slice(0, this.shown - 1);
    if (!earlier.length) return NOTE_CLUE;
    const lines = earlier.map((c, i) => `${i + 1}. ${printed(c)}`);
    return drop > 0 ? ['…', ...lines.slice(drop)].join('\n') : lines.join('\n');
  }

  /** How many earlier clues the note lists, when it lists them (0 when it says something else). */
  private earlierListed() {
    return this.noteText === null && this.phase !== 'guess' ? Math.max(0, this.shown - 1) : 0;
  }

  private nextLabel() {
    if (this.phase === 'guess') return 'First clue';
    return this.shown < this.board.clues.length ? 'Next clue' : 'Last look';
  }

  private draw() {
    const L = this.L;
    const c = this.chrome.clear();
    for (const t of this.texts.removeChildren()) t.destroy();
    const text = (s: string, size: number, x: number, y: number, color = ink, maxW = Infinity) => {
      const t = label(s, size, color);
      if (t.width > maxW) t.scale.set(maxW / t.width);
      t.position.set(x, y);
      this.texts.addChild(t);
      return t;
    };
    const wrap = (t: Text, b: Box, pad = 14) => {
      t.style.wordWrapWidth = b.w - 2 * pad;
      t.scale.set(1);
      if (t.height > b.h - 10) t.scale.set((b.h - 10) / t.height);
      t.position.set(b.x, b.y);
    };

    // The jar.
    const jb = L.jar;
    c.roundRect(jb.x - jb.w / 2, jb.y - jb.h / 2, jb.w, jb.h, 24)
      .fill({ color: cream, alpha: 0.9 })
      .stroke({ width: 3, color: wood.light });
    const k = Math.min((jb.w - 16) / JAR_OUTER.w, (jb.h - 16) / JAR_OUTER.h);
    const { tenLine, top, halfMark } = this.plan;
    this.jarArt.clear();
    drawJar(this.jarArt, jb.x, jb.y, k, this.pebbles, tenLine, this.poured > 0, top, halfMark);
    if (tenLine) {
      const p = tenLabelAt(jb.x, jb.y, k, top);
      text('10', Math.round(20 * tenBadgeScale(k)), p.x, p.y, swatch.red.line);
    }

    // The clue card, the earlier clues and the note.
    const last = this.phase === 'last' || this.phase === 'reveal' || this.phase === 'done';
    const cb = L.clue;
    const showClueCard = !(last && !L.cardsOverBoard);
    this.clueCard.visible = showClueCard;
    if (showClueCard) {
      card(c, cb, this.phase === 'clues' ? 0xffffff : 0xf6f1e6, swatch.purple.line, 4);
      if (this.phase === 'clues')
        text(`Clue ${this.shown} of ${this.board.clues.length}`, 18, cb.x, cb.y - cb.h / 2 + 16, 0x6b6b78);
      this.clueText.text =
        this.phase === 'guess'
          ? 'About how many?'
          : this.phase === 'clues'
            ? printed(this.current)
            : 'Which one?';
      const textBox = { ...cb, y: cb.y + 8, h: cb.h - 26 };
      if (this.phase === 'clues' && this.current?.kind === 'picture') {
        // The picture clue: a small jar with its half mark where the text would start, the sentence beside it.
        const ih = Math.min(textBox.h - 4, 84);
        const iw = (ih * JAR_OUTER.w) / JAR_OUTER.h;
        drawJarIcon(c, cb.x - cb.w / 2 + 16 + iw / 2, textBox.y, ih);
        textBox.x += (iw + 16) / 2;
        textBox.w -= iw + 16;
      }
      wrap(this.clueText, textBox);
      this.clueText.visible = true;
    } else this.clueText.visible = false;
    const nb = L.note;
    c.roundRect(nb.x - nb.w / 2, nb.y - nb.h / 2, nb.w, nb.h, 18)
      .fill({ color: 0xfffbea, alpha: 0.96 })
      .stroke({ width: 3, color: wood.light });
    this.note.text = this.noteNow();
    wrap(this.note, nb);
    // The earlier clues never shrink below easy reading: the oldest give way to "…" instead (the board still shows what
    // they crossed off, and the clue card's own clue is never dropped).
    const listed = this.earlierListed();
    for (let drop = 1; this.note.scale.x < NOTE_MIN_SCALE && drop < listed; drop++) {
      this.note.text = this.noteNow(drop);
      wrap(this.note, nb);
    }

    // The board: its cells and numbers; crossed numbers carry a cross and fade.
    const b = this.boardArt.clear();
    const m = this.marksArt.clear();
    const bb = boardBox(L);
    const cell = L.board.cell;
    b.roundRect(bb.x - bb.w / 2 - 6, bb.y - bb.h / 2 - 6, bb.w + 12, bb.h + 12, 16)
      .fill({ color: cream, alpha: 0.95 })
      .stroke({ width: 4, color: wood.line });
    const standing = new Set(lastStanding(this.board));
    const lit = new Set(
      this.hintNow && this.phase === 'clues'
        ? this.hintNow.lit.filter((n) => wrongNumbers(this.board, this.shown, this.marks).includes(n))
        : [],
    );
    for (const n of numbersOf(this.board)) {
      const t = this.numbers[n - 1];
      t.visible = !L.paged || pageOf(n) === this.page;
      if (!t.visible) continue;
      const x = cellBox(L, n);
      const crossed = this.marks[n - 1];
      const inTray = this.poured >= n;
      const faded = crossed || (last && !standing.has(n));
      b.roundRect(x.x - cell / 2 + 2, x.y - cell / 2 + 2, cell - 4, cell - 4, 8).fill(
        inTray ? 0xf3e9d6 : faded ? 0xeee9e0 : rowOf(n, this.plan.across) % 2 ? 0xffffff : 0xfbf8f1,
      );
      t.position.set(x.x, x.y);
      t.alpha = inTray ? 0.25 : faded ? 0.35 : 1;
      if (inTray) {
        // The pour: a pebble in each cell up to the count, so the tray reads as rows of ten.
        const tone = [swatch.white.line, swatch.brown.fill, swatch.teal.line][n % 3];
        m.ellipse(x.x, x.y, cell * 0.3, cell * 0.25)
          .fill(tone)
          .stroke({ width: 2, color: 0x5b5b6b });
      } else if (crossed && !last) drawCross(m, x.x, x.y, cell);
      if (lit.has(n) || this.faultN === n)
        m.circle(x.x, x.y, cell * 0.44).stroke({ width: 5, color: swatch.yellow.line });
      if (this.guess === n) drawFlag(m, x.x, x.y, cell);
    }

    // A paged board's tabs in its sixth row: the half showing is raised and outlined, and each says how many stand on it.
    this.tabs.forEach((node, i) => {
      const tb = L.tabs?.[i];
      node.visible = !!tb;
      if (!tb) return;
      node.hitArea = new Rectangle(tb.x - tb.w / 2, tb.y - tb.h / 2, tb.w, tb.h);
      const on = i === this.page;
      const lift = on ? 3 : 0;
      b.roundRect(tb.x - tb.w / 2 + 4, tb.y - tb.h / 2 + 4 - lift, tb.w - 8, tb.h - 8, 14)
        .fill(on ? 0xffffff : 0xeee9e0)
        .stroke({ width: on ? 5 : 2, color: on ? swatch.purple.line : wood.light });
      const left = numbersOf(this.board).filter((n) => pageOf(n) === i && !this.marks[n - 1]).length;
      const size = Math.round(tb.h * 0.3);
      text(i ? '51–100' : '1–50', size, tb.x, tb.y - tb.h * 0.17 - lift, on ? ink : 0x6b6b78, tb.w - 24);
      text(`${left} left`, Math.round(size * 0.8), tb.x, tb.y + tb.h * 0.2 - lift, 0x6b6b78, tb.w - 24);
    });

    // The last look's cards, beside the jar.
    const ns = lastStanding(this.board);
    const boxes = cardBoxes(L, ns.length);
    this.cards.forEach((node, i) => {
      const on = last && i < ns.length;
      node.visible = on;
      if (!on) return;
      const cbx = boxes[i];
      node.hitArea = new Rectangle(cbx.x - cbx.w / 2, cbx.y - cbx.h / 2, cbx.w, cbx.h);
      // Over the board the cards draw above its faded cells; beside the jar they sit on the chrome.
      drawCard(L.cardsOverBoard ? m : c, cbx.x, cbx.y, cbx.w, cbx.h, this.chosen === ns[i]);
      text(String(ns[i]), Math.min(64, cbx.h * 0.45), cbx.x, cbx.y, ink);
    });
    if (last && L.cardsOverBoard) {
      // Sideways the cards stand over the faded board.
      b.roundRect(bb.x - bb.w / 2, bb.y - bb.h / 2, bb.w, bb.h, 12).fill({
        color: cream,
        alpha: this.poured > 0 ? 0 : 0.7,
      });
      this.cards.forEach((node) => (node.visible &&= this.poured === 0 && this.phase === 'last'));
    }

    // Help and the next button.
    const nextOn = this.phase === 'guess' ? this.guess !== null : this.phase === 'clues';
    card(
      c,
      L.help,
      this.phase === 'clues' || this.phase === 'guess' ? swatch.yellow.fill : 0xf2efe8,
      wood.line,
      4,
    );
    text('Help', 30, L.help.x, L.help.y, ink, L.help.w - 20);
    card(
      c,
      L.next,
      nextOn ? swatch.teal.light : 0xf2efe8,
      nextOn ? swatch.teal.line : wood.light,
      nextOn ? 6 : 3,
    );
    text(this.nextLabel(), 32, L.next.x, L.next.y, nextOn ? ink : 0x9c98a6, L.next.w - 20);
  }

  resize(view: View) {
    this.L = layout(view, gridFor(this.level));
    const L = this.L;
    this.backdrop.resize(view);
    const hit = (node: Container, b: Box) =>
      (node.hitArea = new Rectangle(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h));
    hit(this.pad, boardBox(L));
    hit(this.clueCard, L.clue);
    hit(this.help, L.help);
    hit(this.next, L.next);
    for (const t of this.numbers) t.style.fontSize = Math.round(L.board.cell * 0.42);
    this.stroke = null;
    this.lift(null);
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    if (this.phase === 'guess' && this.guess !== null) {
      // First clue breathes once a guess is planted.
      const b = this.L.next;
      const t = 5 + 3 * Math.sin(this.clock * 4);
      this.glow
        .roundRect(b.x - b.w / 2 - t, b.y - b.h / 2 - t, b.w + 2 * t, b.h + 2 * t, 24)
        .stroke({ width: 5, color: swatch.teal.fill, alpha: 0.7 });
    }
  }

  // ---- the ghost finger ----

  /** Where a number's cell is, in the touch layer's (the stage's) coordinates. */
  spotOf(n: number) {
    const b = cellBox(this.L, n);
    return { on: this.pad, x: b.x, y: b.y };
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.stroke) return null;
    const at = (b: Box) => ({ x: b.x, y: b.y });
    // On a paged board the finger turns to the half its next number is on first.
    const tab = (n: number) =>
      this.L.paged && pageOf(n) !== this.page && this.L.tabs
        ? { tap: { on: this.tabs[pageOf(n)], ...at(this.L.tabs[pageOf(n)]) } }
        : null;
    if (this.phase === 'guess') {
      if (this.guess === null) return tab(botGuess(this.level)) ?? { tap: this.spotOf(botGuess(this.level)) };
      return { tap: { on: this.next, ...at(this.L.next) } };
    }
    if (this.phase === 'last') {
      const i = lastStanding(this.board).indexOf(nearestByEye(this.board));
      return { tap: { on: this.cards[i], ...at(cardBoxes(this.L, lastStanding(this.board).length)[i]) } };
    }
    if (this.phase !== 'clues') return null;
    const run = sweepRun(this.board, this.shown, this.marks);
    if (!run) return { tap: { on: this.next, ...at(this.L.next) } };
    const turn = tab(run[0]);
    if (turn) return { ...turn, pause: 0.3 };
    if (run.length === 1) return { tap: this.spotOf(run[0]), pause: 0.3 };
    // Only the corners of a winding stroke: the finger takes each straight leg in one movement and the board marks every
    // cell it passes, so a long stroke on the board to 100 is not paced cell by cell.
    const corners = run.filter((n, i) => {
      if (i === 0 || i === run.length - 1) return i > 0;
      return n - run[i - 1] !== run[i + 1] - n;
    });
    return { trace: this.spotOf(run[0]), via: corners.map((n) => this.spotOf(n)), pause: 0.3 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new JarClues(ctx);
