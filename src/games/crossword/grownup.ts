import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { HeldDirection, idle, type CouchControls } from '../../engine/controller';
import { onTap } from '../../engine/input';
import { safeArea, type View } from '../../engine/view';
import { isParentPanelOpen } from '../../parent/panel';
import { FONT, label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  activeWord,
  allFilled,
  backspace,
  check,
  clueName,
  cursorFor,
  grownHelp,
  grownSolved,
  makeGrown,
  numbers,
  readyToCheck,
  stepClue,
  stillCircled,
  tapSquare,
  typeLetter,
  wrongKeys,
  type Cursor,
  type GrownPuzzle,
  type SquareMove,
} from './grown';
import { couchPlan, couchStep, type CouchAction, type CouchEvent, type CouchState } from './couch';
import { lettersOf, planFor, squaresOf, type Plan } from './logic';
import { ALPHABET, VOWELS } from './wheel';
import { PHONE_CONTROL, TARGET, clueBarLayout, phoneCrosswordLayout } from './upright';

/** Desktop keys stay in a compact block beside the grid. */
const SQ = TARGET;
const KEY = TARGET;
const KEY_PITCH = 72;
const KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '⌫', '?'];
/** The couch letter wheel (docs/definitions/crossword-couch.md#screen): 64-unit discs on a ring of this radius. */
const WHEEL_R = 273;
const DISC = 32;
const STRIP = 48;
/** The sampler's direction numbers (right, down, left, up) as square moves. */
const MOVES: readonly SquareMove[] = ['right', 'down', 'left', 'up'];

/**
 * Crossword levels 5–6 for grown-ups: tap a square to select it in the current direction (again to switch), type on the
 * A–Z keys or a hardware keyboard, and the grid is checked when every square is full. A wrong check is one miss and circles
 * the wrong squares, which stay editable; Help reveals one letter of the selected word for one hint.
 *
 * On the couch (`ctx.couch`, or the first `control()` call in the "watch me" demo) there are no on-screen keys, speaker or clue
 * arrows: a shared cursor moves over the letter squares, the bottom button opens a letter wheel, and a laptop just types.
 * The rules are the pure reducer in `couch.ts`.
 */
export class GrownCrossword implements Game {
  readonly plan: Plan;
  readonly puzzle: GrownPuzzle;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  fills = new Map<string, string>();
  /** Squares Help filled: right, and locked. */
  readonly revealed = new Set<string>();
  /** The last wrong check's squares and the letters they held. */
  circled = new Map<string, string>();
  cursor: Cursor;
  /** The couch letter wheel's letter while it is open, else null. */
  wheel: string | null = null;
  /** The last letter written this round, where an empty square's wheel opens. */
  private lastWritten?: string;
  /** The couch layout is on: no keys, speaker or clue arrows; a focus ring and the wheel. */
  private couchOn: boolean;
  private readonly held = new HeldDirection();
  private readonly focus = new Graphics();
  private readonly wheelLayer = new Container();
  private readonly wheelBg = new Graphics();
  private readonly wheelDiscs: Text[] = [];
  private readonly wheelBig: Text;
  private readonly wheelClue: Text;
  private readonly wheelStrip = new Graphics();
  private readonly stripLetters: Text[] = [];
  /** The word whose clue was last read aloud on the couch. */
  private spokenWord = -1;
  private botWait = 0;
  /** The square the demo bot fills wrongly once, to show a circled check and its fix. */
  private planted?: string;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly squares = new Map<string, { box: Container; bg: Graphics; letter: Text }>();
  private readonly marks = new Graphics();
  private readonly keys = new Container();
  private readonly keyMap = new Map<string, Container>();
  private readonly clueBar = new Container();
  private readonly clueBg = new Graphics();
  private readonly clueText: Text;
  private readonly speaker = new Container();
  private readonly previousClue: Container;
  private readonly nextClue: Container;
  private readonly title: Text;
  private readonly letters: Map<string, string>;
  private view: View;
  private readonly onKey = (e: KeyboardEvent) => this.hardwareKey(e);
  /** When the shell last ran a frame of the game: it stops while paused or while the how-to card covers it. */
  private lastFrame = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.puzzle = makeGrown(this.plan, ctx.rng);
    this.letters = lettersOf(this.puzzle.words);
    this.cursor = cursorFor(this.puzzle, this.fills, 0);
    this.backdrop = new Backdrop(
      { sky: [0xd6efc8, 0xfff6e0], hills: [0x9fd3a8, 0x8fcf73], horizon: 0.7, clouds: 2, seed: 211 },
      ctx.view,
    );
    this.title = label(this.puzzle.title, 30, ink);
    this.clueText = new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: 26,
        fill: ink,
        fontWeight: '500',
        wordWrap: true,
        wordWrapWidth: 600,
        lineHeight: 30,
      },
    });
    this.clueText.anchor.set(0, 0.5);
    this.clueText.eventMode = 'none';
    const sp = new Graphics()
      .roundRect(-32, -32, 64, 64, 16)
      .fill(swatch.green.light)
      .stroke({ width: 4, color: swatch.green.line })
      .poly([-18, -7, -9, -7, 2, -17, 2, 17, -9, 7, -18, 7])
      .fill(ink)
      .moveTo(8, -11)
      .quadraticCurveTo(19, 0, 8, 11)
      .stroke({ width: 4, color: ink, cap: 'round' });
    this.speaker.addChild(sp);
    this.speaker.hitArea = new Rectangle(-32, -32, 64, 64);
    onTap(this.speaker, () => this.readClue(), { cooldown: 400 });
    this.previousClue = this.clueArrow(-1);
    this.nextClue = this.clueArrow(1);
    this.clueBar.addChild(this.clueBg, this.clueText, this.previousClue, this.nextClue, this.speaker);
    this.buildGrid();
    this.buildKeys();
    this.marks.eventMode = 'none';
    this.focus.eventMode = 'none';
    this.board.addChild(this.marks, this.focus);
    this.wheelBig = label('', 96, ink);
    this.wheelClue = new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: 26,
        fill: ink,
        fontWeight: '500',
        wordWrap: true,
        align: 'center',
        lineHeight: 30,
      },
    });
    this.wheelClue.anchor.set(0.5, 0.5);
    this.buildWheel();
    this.couchOn = false;
    ctx.stage.addChild(this.backdrop, this.title, this.clueBar, this.board, this.keys, this.wheelLayer);
    if (ctx.couch) this.useController();
  }

  start() {
    this.resize(this.view);
    this.draw();
    // The how-to card's demonstration copy never takes the grown-up's keys.
    // On the couch the letters arrive through `control()`, so no key is read twice.
    if (!this.ctx.demo && !this.ctx.couch) this.ctx.listen(window, 'keydown', this.onKey);
    this.board.alpha = 0;
    void this.ctx.tw.to(this.board, { alpha: 1 }, { duration: 0.35 }).then(() => (this.busy = false));
    void this.intro();
  }

  private async intro() {
    if (this.plan.grown === 'free') await this.ctx.say('cw.theme', { theme: this.puzzle.title });
    await this.ctx.instruct(this.plan.grown === 'mini' ? 'cw.six' : 'cw.five');
    // With no speaker to tap on a couch, the first clue is read once the instruction is done.
    if (this.couchOn && this.spokenWord < 0) this.speakWord();
  }

  update() {
    this.lastFrame = performance.now();
  }

  destroy() {}

  // Building -----------------------------------------------------------------------------

  private clueArrow(step: -1 | 1) {
    const button = new Container();
    const icon = new Graphics()
      .roundRect(-32, -32, 64, 64, 16)
      .fill(cream)
      .stroke({ width: 4, color: swatch.purple.line })
      .moveTo(-8 * step, 14)
      .lineTo(8 * step, 0)
      .lineTo(-8 * step, -14)
      .stroke({ width: 5, color: ink, cap: 'round', join: 'round' });
    button.addChild(icon);
    button.hitArea = new Rectangle(-32, -32, 64, 64);
    onTap(button, () => {
      if (this.busy || this.finished) return;
      this.press(button);
      this.cursor = stepClue(this.puzzle, this.fills, this.cursor, step);
      this.draw();
    });
    return button;
  }

  private buildGrid() {
    const nums = numbers(this.puzzle);
    // A mini's blocks are dark squares, so it reads as the 5 by 5 it is.
    if (this.plan.grown === 'mini') {
      const blocks = new Graphics();
      for (let r = 0; r < this.puzzle.h; r++)
        for (let c = 0; c < this.puzzle.w; c++)
          if (!this.letters.has(`${r},${c}`))
            blocks
              .rect(c * SQ, r * SQ, SQ, SQ)
              .fill(swatch.purple.line)
              .stroke({ width: 2, color: swatch.purple.line });
      blocks.eventMode = 'none';
      this.board.addChild(blocks);
    }
    for (const k of this.letters.keys()) {
      const [r, c] = k.split(',').map(Number);
      const sq = new Container();
      const bg = new Graphics();
      const letter = label('', 40, ink);
      letter.position.set(SQ / 2, SQ / 2 + 4);
      sq.addChild(bg, letter);
      const n = nums.get(k);
      if (n) {
        const t = label(String(n), 16, swatch.purple.line, '500');
        t.anchor.set(0, 0);
        t.position.set(5, 3);
        sq.addChild(t);
      }
      sq.position.set(c * SQ, r * SQ);
      sq.hitArea = new Rectangle(0, 0, SQ, SQ);
      onTap(sq, () => this.tapSquare(k), { cooldown: 200 });
      this.board.addChild(sq);
      this.squares.set(k, { box: sq, bg, letter });
    }
  }

  private buildKeys() {
    for (const k of KEYS) {
      const c = new Container();
      const help = k === '?';
      const g = new Graphics()
        .roundRect(-KEY / 2, -KEY / 2, KEY, KEY, 14)
        .fill(help ? swatch.yellow.fill : k === '⌫' ? swatch.orange.light : cream)
        .stroke({ width: 4, color: help ? swatch.yellow.line : swatch.purple.line });
      const t = label(k, k === '⌫' ? 32 : 34, ink);
      t.eventMode = 'none';
      c.addChild(g, t);
      c.hitArea = new Rectangle(-KEY / 2, -KEY / 2, KEY, KEY);
      onTap(
        c,
        () => {
          this.press(c);
          if (help) this.useHelp();
          else if (k === '⌫') this.erase();
          else this.type(k.toLowerCase());
        },
        { cooldown: 60 },
      );
      this.keys.addChild(c);
      this.keyMap.set(k, c);
    }
  }

  /** Touch-down feedback without shrinking the hit area. */
  private press(c: Container) {
    sfx.pop(5);
    c.alpha = 0.72;
    void this.ctx.tw.to(c, { alpha: 1 }, { duration: 0.15 });
  }

  // Layout -------------------------------------------------------------------------------

  private get upright() {
    return this.view.h > this.view.w * 1.1;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const p = this.puzzle;
    const gw = p.w * SQ,
      gh = p.h * SQ;
    const safe = safeArea(v);
    this.layoutWheel(v);
    if (this.couchOn) return this.resizeCouch(v);
    const phone = v.upright ? phoneCrosswordLayout(v, p.w, p.h) : null;
    this.board.scale.set(phone ? phone.tile / SQ : 1);
    this.keys.scale.set(phone ? phone.keySize / KEY : 1);
    if (phone) {
      const f = phone;
      this.layoutBar(f.clue.x, f.clue.y, f.clue.w, f.clue.h, PHONE_CONTROL);
      this.board.position.copyFrom(f.board);
      this.title.position.set(v.w / 2, f.clue.y - 30);
      for (const { key, x, y } of f.keys)
        this.keyMap.get(key)!.position.set(x / this.keys.scale.x, y / this.keys.scale.y);
    } else if (this.upright) {
      // Clue bar under the top buttons, keys along the bottom right, the grid centred between them.
      // An upright iPad view is taller than the design area; the corner buttons stay at its top, so the bar follows them.
      const top = 170;
      // The bar starts right of the corner buttons (Home and the how-to "?").
      this.layoutBar(150, top, v.w - 174);
      const cols = 7,
        rows = 4;
      const kx = v.w - 24 - (cols * KEY_PITCH - (KEY_PITCH - KEY)),
        ky = v.h - 16 - (rows * KEY_PITCH - (KEY_PITCH - KEY));
      this.layoutKeys(kx, ky, cols);
      const gy0 = top + 96,
        gy1 = ky - 16;
      this.board.position.set((v.w - gw) / 2, gy0 + Math.max(0, (gy1 - gy0 - gh) / 2));
      this.title.position.set(v.w / 2, top - 30);
    } else {
      const top = safe.y + 100;
      const left = safe.x + 176;
      const kx = v.w - 16 - (4 * KEY_PITCH - (KEY_PITCH - KEY));
      this.layoutBar(left, top, v.w - 130 - left);
      const ky = top + 96;
      this.layoutKeys(kx, ky, 4);
      const right = kx - 20;
      this.board.position.set(
        left + Math.max(0, (right - left - gw) / 2),
        ky + Math.max(0, (7 * KEY_PITCH - 8 - gh) / 2),
      );
      this.title.position.set((left + right) / 2, top - 26);
    }
  }

  /** The couch layout: the grid as large as fits under the clue bar, clear of the pet's corner (x0–160). */
  private resizeCouch(v: View) {
    const p = this.puzzle;
    const safe = safeArea(v);
    const top = this.upright ? 170 : safe.y + 100;
    const left = this.upright ? 24 : safe.x + 176;
    const right = v.w - 24;
    this.board.scale.set(1);
    this.keys.scale.set(1);
    this.layoutBar(left, top, right - left);
    this.clueText.style.wordWrapWidth = right - left - 36;
    // The controller reminder covers the bottom of the screen for the first ten seconds, so the grid stays above it.
    const y0 = top + 100,
      y1 = v.h - 130;
    const tile = Math.max(SQ, Math.min(130, (right - left) / p.w, (y1 - y0) / p.h));
    this.board.scale.set(tile / SQ);
    this.board.position.set(
      left + Math.max(0, (right - left - p.w * tile) / 2),
      y0 + Math.max(0, (y1 - y0 - p.h * tile) / 2),
    );
    this.title.position.set((left + right) / 2, top - 26);
  }

  private layoutBar(x: number, y: number, w: number, h = 84, controlSize = KEY) {
    this.clueBar.position.set(x, y);
    this.clueBg
      .clear()
      .roundRect(0, 0, w, h, 18)
      .fill({ color: 0xffffff, alpha: 0.95 })
      .stroke({ width: 4, color: swatch.blue.line });
    const bar = clueBarLayout(w, h, controlSize);
    this.speaker.scale.set(controlSize / KEY);
    this.previousClue.scale.set(controlSize / KEY);
    this.nextClue.scale.set(controlSize / KEY);
    this.speaker.position.set(bar.speaker, bar.y);
    this.nextClue.position.set(bar.next, bar.y);
    this.previousClue.position.set(bar.previous, bar.y);
    this.clueText.position.set(bar.textX, bar.y);
    this.clueText.style.wordWrapWidth = bar.textW;
  }

  /** Keys from the top-left corner (x, y), `cols` to a row. */
  private layoutKeys(x: number, y: number, cols: number) {
    KEYS.forEach((k, i) =>
      this.keyMap
        .get(k)!
        .position.set(x + KEY / 2 + (i % cols) * KEY_PITCH, y + KEY / 2 + Math.floor(i / cols) * KEY_PITCH),
    );
  }

  // Drawing ------------------------------------------------------------------------------

  private draw() {
    const p = this.puzzle;
    const word = activeWord(p, this.cursor);
    const inWord = new Set(word >= 0 ? squaresOf(p.words[word]).map((s) => s.key) : []);
    const circled = new Set(stillCircled(this.fills, this.circled));
    for (const [k, sq] of this.squares) {
      const fill = this.finished
        ? 0xe4f6d8
        : k === this.cursor.key
          ? 0xfff0a0
          : inWord.has(k)
            ? 0xd8ecff
            : 0xffffff;
      sq.bg.clear().rect(0, 0, SQ, SQ).fill(fill).stroke({ width: 2, color: swatch.purple.line });
      sq.letter.text = (this.fills.get(k) ?? '').toUpperCase();
      sq.letter.style.fill = this.revealed.has(k) ? swatch.blue.line : ink;
    }
    const m = this.marks.clear();
    // Soft circles on the squares the last check found wrong, until each changes.
    for (const k of circled) {
      const [r, c] = k.split(',').map(Number);
      m.circle(c * SQ + SQ / 2, r * SQ + SQ / 2, SQ / 2 - 5).stroke({
        width: 3,
        color: swatch.orange.line,
        alpha: 0.85,
      });
    }
    this.clueText.text = word >= 0 ? `${clueName(p, word)}:  ${p.clues[word]}` : '';
    // The couch focus ring around the selected square while the grid has focus.
    this.focus.clear();
    if (this.couchOn && !this.finished && this.wheel === null) {
      const [r, c] = this.cursor.key.split(',').map(Number);
      this.focus
        .roundRect(c * SQ - 7, r * SQ - 7, SQ + 14, SQ + 14, 12)
        .stroke({ width: 7, color: swatch.teal.line });
    }
    this.drawWheel();
  }

  // The couch letter wheel ----------------------------------------------------------------------

  private buildWheel() {
    this.wheelLayer.eventMode = 'none';
    this.wheelLayer.visible = false;
    this.wheelLayer.addChild(this.wheelBg, this.wheelStrip, this.wheelBig, this.wheelClue);
    for (const l of ALPHABET) {
      const t = label(l.toUpperCase(), 34, ink);
      this.wheelDiscs.push(t);
      this.wheelLayer.addChild(t);
    }
    for (let i = 0; i < 8; i++) {
      const t = label('', 28, ink);
      this.stripLetters.push(t);
      this.wheelLayer.addChild(t);
    }
  }

  /** Centred about y450 on the usual area and y560 upright, shrunk only on an area too small for it. */
  private wheelCentre(v: View) {
    const scale = Math.min(1, (v.w - 32) / (2 * (WHEEL_R + DISC)), (v.h - 32) / (2 * (WHEEL_R + DISC)));
    const reach = (WHEEL_R + DISC) * scale;
    const want = this.upright ? 560 : 450;
    return { x: v.w / 2, y: Math.max(reach + 16, Math.min(v.h - reach - 16, want)), scale };
  }

  private layoutWheel(v: View) {
    const c = this.wheelCentre(v);
    this.wheelLayer.position.set(c.x, c.y);
    this.wheelLayer.scale.set(c.scale);
    ALPHABET.split('').forEach((_, i) => {
      const a = (i / 26) * Math.PI * 2;
      this.wheelDiscs[i].position.set(Math.sin(a) * WHEEL_R, -Math.cos(a) * WHEEL_R + 2);
    });
    this.wheelBig.position.set(0, -150);
    this.wheelClue.position.set(0, -20);
    this.wheelClue.style.wordWrapWidth = 400;
  }

  private drawWheel() {
    const open = this.couchOn && this.wheel !== null && !this.finished;
    this.wheelLayer.visible = open;
    if (!open) return;
    const v = this.view;
    const c = this.wheelCentre(v);
    const g = this.wheelBg.clear();
    // A dimmed grid behind the wheel, then the ring's discs: vowels in a second colour as landmarks.
    g.rect(-c.x / c.scale, -c.y / c.scale, v.w / c.scale, v.h / c.scale).fill({ color: ink, alpha: 0.35 });
    g.circle(0, 0, WHEEL_R + DISC + 18)
      .fill({ color: cream, alpha: 0.97 })
      .stroke({ width: 5, color: swatch.purple.line });
    ALPHABET.split('').forEach((l, i) => {
      const { x, y } = this.wheelDiscs[i].position;
      const fill = l === this.wheel ? swatch.teal.light : VOWELS.includes(l) ? swatch.yellow.fill : 0xffffff;
      g.circle(x, y - 2, DISC)
        .fill(fill)
        .stroke({ width: 3, color: swatch.purple.line });
    });
    // The chosen letter's ring is its own stroke, so the drawn style keeps its colour.
    const chosen = this.wheelDiscs[ALPHABET.indexOf(this.wheel!)].position;
    g.circle(chosen.x, chosen.y - 2, DISC + 7).stroke({ width: 8, color: swatch.teal.line });
    this.wheelBig.text = this.wheel!.toUpperCase();
    const p = this.puzzle;
    const word = activeWord(p, this.cursor);
    this.wheelClue.text = word >= 0 ? `${clueName(p, word)}:  ${p.clues[word]}` : '';
    // The active word's squares, with the crossing letters already in them and the square being written outlined.
    const sq = word >= 0 ? squaresOf(p.words[word]) : [];
    const s = this.wheelStrip.clear();
    const x0 = -(sq.length * STRIP) / 2;
    this.stripLetters.forEach((t, i) => {
      const q = sq[i];
      t.visible = !!q;
      if (!q) return;
      const x = x0 + i * STRIP;
      s.rect(x, 100, STRIP, STRIP)
        .fill(q.key === this.cursor.key ? 0xfff0a0 : 0xffffff)
        .stroke({
          width: 2,
          color: swatch.purple.line,
        });
      t.text = (this.fills.get(q.key) ?? '').toUpperCase();
      t.style.fill = this.revealed.has(q.key) ? swatch.blue.line : ink;
      t.position.set(x + STRIP / 2, 100 + STRIP / 2 + 2);
    });
    const at = sq.findIndex((q) => q.key === this.cursor.key);
    if (at >= 0) s.rect(x0 + at * STRIP, 100, STRIP, STRIP).stroke({ width: 6, color: swatch.teal.line });
  }

  // Playing ------------------------------------------------------------------------------

  private tapSquare(k: string) {
    if (this.busy || this.finished) return;
    sfx.pop(4);
    this.cursor = tapSquare(this.puzzle, this.cursor, k);
    this.draw();
  }

  /** Reads the selected clue aloud; free, and never needed. */
  readClue() {
    const i = activeWord(this.puzzle, this.cursor);
    if (i < 0 || this.finished) return;
    void this.ctx.say('cw.clue', { clue: `${clueName(this.puzzle, i)}. ${this.puzzle.clues[i]}` });
  }

  type(letter: string) {
    if (this.busy || this.finished) return;
    const r = typeLetter(this.puzzle, this.fills, this.revealed, this.cursor, letter);
    this.fills = r.fills;
    this.cursor = r.cursor;
    this.afterEdit();
  }

  erase() {
    if (this.busy || this.finished) return;
    const r = backspace(this.puzzle, this.fills, this.revealed, this.cursor);
    this.fills = r.fills;
    this.cursor = r.cursor;
    this.draw();
  }

  /** A full grid is checked, and after a wrong check again only once every circled square has changed. */
  private afterEdit() {
    const p = this.puzzle;
    if (readyToCheck(p, this.fills, this.circled)) {
      const r = check(p, this.fills);
      if (r.right) return void this.solve();
      this.misses++;
      this.circled = r.circled;
      sfx.boing();
      void this.ctx.say('cw.circled');
    }
    this.draw();
  }

  /** Help reveals one right letter of the selected word, preferring a crossing. One hint each time. */
  useHelp() {
    const p = this.puzzle;
    if (this.busy || this.finished) return;
    const h = grownHelp(p, this.fills, activeWord(p, this.cursor));
    if (!h) return;
    this.hints++;
    this.fills = new Map(this.fills).set(h.key, h.letter);
    this.revealed.add(h.key);
    this.cursor = cursorFor(p, this.fills, h.word);
    const sq = this.squares.get(h.key);
    if (sq) {
      sq.letter.scale.set(1.4);
      void this.ctx.tw.to(sq.letter.scale, { x: 1, y: 1 }, { duration: 0.3 });
    }
    void this.ctx.say('cw.letter', { letter: h.letter.toUpperCase() });
    this.afterEdit();
  }

  private hardwareKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    // Keys belong to something else while the game is paused, under the how-to card, or behind the grown-ups' page.
    if (performance.now() - this.lastFrame > 250 || isParentPanelOpen()) return;
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]'))
      return;
    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      this.type(e.key.toLowerCase());
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      this.erase();
    }
  }

  private async solve() {
    this.finished = true;
    this.busy = true;
    this.circled.clear();
    this.draw();
    sfx.tada();
    const p = this.puzzle;
    const mid = {
      x: this.board.x + (p.w * SQ * this.board.scale.x) / 2,
      y: this.board.y + (p.h * SQ * this.board.scale.y) / 2,
    };
    this.ctx.particles.burst(mid.x, mid.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch.orange.light],
      count: 24,
      speed: [120, 320],
      gravity: 0,
      life: [0.6, 1.1],
    });
    this.ctx.pet.cheer();
    await this.ctx.say('cw.solved');
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // Couch play ------------------------------------------------------------------------------

  /** The couch layout: no pointer, so no keys, speaker or clue arrows; the grid takes their space. */
  private useController() {
    if (this.couchOn) return;
    this.couchOn = true;
    this.keys.visible = false;
    this.speaker.visible = false;
    this.previousClue.visible = false;
    this.nextClue.visible = false;
    this.resize(this.view);
    this.draw();
  }

  private couchState(): CouchState {
    return {
      cursor: this.cursor,
      fills: this.fills,
      revealed: this.revealed,
      circled: this.circled,
      wheel: this.wheel,
      last: this.lastWritten,
      misses: this.misses,
      hints: this.hints,
      solved: this.finished,
    };
  }

  /** One couch action through the shared rules, then its sound, speech and drawing. */
  private act(a: CouchAction) {
    const { state, event } = couchStep(this.puzzle, this.couchState(), a);
    this.cursor = state.cursor;
    this.fills = new Map(state.fills);
    this.circled = new Map(state.circled);
    this.wheel = state.wheel;
    this.lastWritten = state.last;
    this.misses = state.misses;
    this.react(event);
  }

  private react(event: CouchEvent) {
    if (event === 'solved') return void this.solve();
    if (event === 'tick' || event === 'move' || event === 'turn') sfx.tick();
    else if (event === 'erase') sfx.pop(3);
    else sfx.pop(5);
    if (event === 'circled') {
      sfx.boing();
      void this.ctx.say('cw.circled');
    }
    this.draw();
    if (event !== 'circled' && activeWord(this.puzzle, this.cursor) !== this.spokenWord) this.speakWord();
  }

  /** On the couch the clue is read whenever the active word changes. */
  private speakWord() {
    this.spokenWord = activeWord(this.puzzle, this.cursor);
    this.readClue();
  }

  control(input: CouchControls, dt: number) {
    if (!this.couchOn) this.useController();
    if (this.busy || this.finished) return;
    for (const l of input.typed ?? []) if (!this.finished) this.act({ type: 'letter', letter: l });
    for (const dir of this.held.poll(input, dt))
      if (!this.finished) this.act({ type: 'move', move: MOVES[dir] });
    if (this.finished) return;
    if (input.players.some((p) => p.action)) this.act({ type: 'bottom' });
    else if (input.players.some((p) => p.top)) this.act({ type: 'top' });
    else if (input.players.some((p) => p.undo)) this.act({ type: 'erase' });
  }

  /** The couch pause menu's "Reveal a letter": the island's Help, with the wheel closed. */
  askForHint() {
    if (this.busy || this.finished) return;
    this.wheel = null;
    this.useHelp();
    this.spokenWord = activeWord(this.puzzle, this.cursor);
  }

  /** The "watch me" bot: the couch plan's next press, one frame each, about 0.25 s apart, with one planted wrong letter. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    this.botWait -= dt;
    if (this.busy || this.finished || this.botWait > 0) return out;
    if (this.planted === undefined) {
      const keys = [...this.letters.keys()];
      this.planted = keys[Math.floor(keys.length / 2)];
    }
    const a = couchPlan(this.puzzle, this.couchState(), this.planted);
    if (!a) return out;
    const p = out.players[0];
    p.active = true;
    if (a.type === 'move') p.direction = MOVES.indexOf(a.move);
    else if (a.type === 'bottom') p.action = true;
    else if (a.type === 'top') p.top = true;
    else if (a.type === 'erase') p.undo = true;
    this.botWait = a.type === 'move' && this.wheel !== null ? 0.18 : 0.25;
    return out;
  }

  // Ghost finger ---------------------------------------------------------------------------

  /** The first square not holding its right letter, for the ghost finger and scripted checks. */
  nextWrong(): { key: string; letter: string } | null {
    const k = wrongKeys(this.puzzle, this.fills)[0];
    return k ? { key: k, letter: this.letters.get(k)! } : null;
  }

  /** Taps the first wrong square (when the cursor is not on it), then the key for its letter, through the real controls. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const next = this.nextWrong();
    if (!next) return null;
    if (this.cursor.key !== next.key) {
      // The ghost touches the square itself (it emits on its target, without a hit test).
      return { tap: { on: this.squares.get(next.key)!.box, x: SQ / 2, y: SQ / 2 }, pause: 0.25 };
    }
    // Keys typed along a word belong together, so the finger hardly rests between them.
    return { tap: { on: this.keyMap.get(next.letter.toUpperCase())! }, pause: 0.1 };
  }

  /** Whether every square is filled (for scripted checks). */
  get full() {
    return allFilled(this.puzzle, this.fills);
  }

  get solved() {
    return grownSolved(this.puzzle, this.fills);
  }
}
