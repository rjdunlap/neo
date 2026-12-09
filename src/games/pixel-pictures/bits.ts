import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood, type ColorName } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { checkIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { PixelPictureCreation } from '../../content/creations';
import type { Game, GameContext, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import {
  BIT_COUNT,
  beadsOf,
  beadTable,
  bitCheck,
  bitCountFor,
  bitRowsOf,
  bitsLayout,
  bitTouch,
  decodeWith,
  keyHalves,
  LETTERS,
  makeBitRows,
  makeKeyRound,
  makeWeightRound,
  tableLine,
  WEIGHTS,
  makePictures,
  pixelsOf,
  planFor,
  toGrid,
  type BitBox,
  type BitKey,
  type BitRow,
  type KeyRound,
  type BitsLayout,
  type Picture,
  type PixelPlan,
} from './logic';

/** Seconds between one card and the next while the arrow reads the cards. */
const STEP = 0.24;
const EMPTY = 0xf4f4f8;
const LINE = 0xd8d8e2;

const colorOf = (letter: string): ColorName => LETTERS[letter] ?? 'blue';

/** The arrow button's picture: a card, an arrow, a square. */
function decodeIcon(): Graphics {
  return new Graphics()
    .roundRect(-40, -17, 24, 34, 5)
    .stroke({ width: 5, color: ink })
    .moveTo(-9, 0)
    .lineTo(9, 0)
    .moveTo(3, -8)
    .lineTo(11, 0)
    .lineTo(3, 8)
    .stroke({ width: 5, color: ink, cap: 'round', join: 'round' })
    .roundRect(17, -14, 28, 28, 5)
    .fill(ink);
}

/**
 * Pixel Pictures levels 11 and 12, ones and zeros: four cards say 1 or 0, the arrow turns them into a row of squares (a
 * 1 fills a square, a 0 leaves it empty, left to right) and the check compares that row with the one to make. Flipping
 * and looking are free; only a check that does not match is a miss. Level 11 makes three single rows; level 12 writes
 * two little pictures a row at a time, top to bottom, on a preview board that is never touched, and each finished row
 * stays there with its four digits beside it. The rules are in `logic.ts`.
 */
export class BitsRound implements Game {
  readonly plan: PixelPlan;
  /** Level 12: the pictures to write; empty on level 11. */
  readonly pictures: Picture[];
  /** Level 14: the two keys, always on screen; null on levels 11 and 12. */
  readonly keys: KeyRound | null;
  /**
   * Level 14: after a right row, the same cards are read again through the other key into her strip. A demonstration,
   * never a tap target: a card flip ends it and moves straight to the next row.
   */
  demo: { token: number } | null = null;
  /** Level 14: her strip and the key pointer show the other key while the demonstration runs. */
  private other = false;
  /** Level 15: the bead key is lit while the cards are read into the jar. */
  beadKey = false;
  private demoToken = 0;
  /** Every row of the round in order (level 12: four for each picture, top row first). */
  readonly rows: BitRow[];
  /** Level 12: rows of the picture in hand that are finished and stay on the board. */
  kept = 0;
  /** What the four cards say, left to right. */
  bits: boolean[];
  /** How many squares of her strip the arrow has shown; `n` once the strip says what the cards say. */
  shown = 0;
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** The card glowing as help, until she flips it. */
  glowing: number | null = null;
  readonly cards: Container[] = [];
  readonly arrow: RoundButton;
  readonly check: RoundButton;

  private readonly strips = new Graphics();
  private readonly aside = new Container();
  private readonly glow = new Graphics();
  private readonly flash = new Graphics();
  private readonly faces: Graphics[] = [];
  private readonly digits: ReturnType<typeof label>[] = [];
  private readonly finishedRows: BitRow[] = [];
  private layout: BitsLayout;
  /** The arrow's (or the check's) reading of the cards, one card a step. */
  private run: { i: number; t: number; check: boolean } | null = null;
  /** Failed checks on this row. */
  private fails = 0;
  private wobble: { card: number; t: number } | null = null;
  private readonly pulse: number[];
  private clock = 0;
  /** Bumped by every flip and check, so a spoken hint does not follow a line she has already moved past. */
  private said = 0;
  private lastCreation: PixelPictureCreation | null = null;

  /** Cards in a row: three on level 15, four otherwise. */
  readonly n: number;
  /** Level 15: whether a right row is then read with the bead key. */
  readonly weights: boolean;
  /** Level 15: the beads in the jar now (the game counts them; she is never asked). */
  jarBeads = 0;
  /** Level 15: the end run's table lines shown so far, or null before it starts. */
  tableShown: number | null = null;
  /** Level 15: whether `100` or `001` has had its bead run this round (the place line follows the second). */
  private placeSeen = 0;
  /** Level 15: each finished row's jar, by row index. */
  private readonly jarOf: number[] = [];
  private readonly cups: Container[] = [];
  private readonly jar = new Graphics();
  private readonly jarLabel = label('', 40, ink);
  private readonly table = new Container();

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.n = bitCountFor(ctx.level);
    this.weights = this.plan.mode === 'bitsWeights';
    this.bits = Array(this.n).fill(false);
    this.pulse = Array(this.n).fill(0);
    this.pictures = this.plan.mode === 'bitsPicture' ? makePictures(this.plan, ctx.rng) : [];
    this.keys = this.plan.mode === 'bitsKeys' ? makeKeyRound(ctx.rng) : null;
    this.rows = this.keys
      ? this.keys.rows
      : this.weights
        ? makeWeightRound(ctx.rng)
        : this.pictures.length
          ? this.pictures.flatMap(bitRowsOf)
          : makeBitRows(ctx.rng, this.plan.pictures);
    this.layout = this.layoutFor(ctx.view);
    for (const g of [this.strips, this.aside, this.glow, this.flash]) g.eventMode = 'none';
    ctx.stage.addChild(this.strips, this.aside);
    if (this.weights) {
      for (let i = 0; i < this.n; i++) {
        const cup = cupArt(WEIGHTS[i]);
        cup.eventMode = 'none';
        this.cups.push(cup);
        ctx.stage.addChild(cup);
      }
      for (const g of [this.jar, this.jarLabel, this.table]) g.eventMode = 'none';
      ctx.stage.addChild(this.jar, this.jarLabel, this.table);
    }
    for (let i = 0; i < this.n; i++) {
      const card = new Container();
      const face = new Graphics();
      const digit = label('0', 84, ink);
      card.addChild(face, digit);
      onTap(card, () => this.flip(i), { cooldown: 90 });
      this.cards.push(card);
      this.faces.push(face);
      this.digits.push(digit);
      ctx.stage.addChild(card);
    }
    this.arrow = new RoundButton(decodeIcon(), swatch.yellow, 60, () => this.read(false));
    this.check = new RoundButton(checkIcon(), swatch.green, 60, () => this.read(true));
    ctx.stage.addChild(this.arrow, this.check, this.glow, this.flash);
  }

  get target(): boolean[] {
    return this.rows[Math.min(Math.max(this.index, 0), this.rows.length - 1)].bits;
  }

  private get color() {
    return this.row.color;
  }

  private get row(): BitRow {
    return this.rows[Math.min(Math.max(this.index, 0), this.rows.length - 1)];
  }

  /** The key a row is made through: level 14's lit key, otherwise level 11's one key in the row's color. */
  private keyOf(row: BitRow): BitKey {
    if (this.keys && row.lit) return row.lit === 'A' ? this.keys.keyA : this.keys.keyB;
    return { kind: 'fill', color: row.color };
  }

  /** Level 14: which key is lit now (the other one while the demonstration runs). */
  get litKey(): 'A' | 'B' | null {
    const lit = this.row.lit;
    if (!lit) return null;
    return this.other ? (lit === 'A' ? 'B' : 'A') : lit;
  }

  /** The key her strip reads the cards through now. */
  private get stripKey(): BitKey {
    const lit = this.litKey;
    return this.keys && lit ? (lit === 'A' ? this.keys.keyA : this.keys.keyB) : this.keyOf(this.row);
  }

  /** Level 12: whether the round writes whole pictures. */
  get whole() {
    return this.pictures.length > 0;
  }

  /** Level 12: the picture in hand and the row of it the cards are writing. */
  get picture(): Picture | undefined {
    return this.pictures[Math.floor(Math.min(Math.max(this.index, 0), this.rows.length - 1) / BIT_COUNT)];
  }

  /** Level 12: the index in `rows` of the top row of the picture in hand. */
  private get firstRow() {
    const i = Math.min(Math.max(this.index, 0), this.rows.length - 1);
    return i - (i % BIT_COUNT);
  }

  get rowInHand() {
    return Math.max(this.index, 0) % BIT_COUNT;
  }

  /** Whether her strip shows what the cards say now. */
  get decoded() {
    return !this.run && this.shown === this.n;
  }

  /** Level 14's lines carry her name, which keeps them on device speech (no rendered clip); older lines ignore it. */
  private get vars() {
    return { name: this.ctx.childName };
  }

  start() {
    this.next();
  }

  private layoutFor(v: View): BitsLayout {
    return bitsLayout(this.ctx.level, v) ?? bitsLayout(this.ctx.level, { w: 1024, h: 768 })!;
  }

  resize(v: View) {
    this.layout = this.layoutFor(v);
    const l = this.layout;
    this.cards.forEach((card, i) => {
      const b = l.cards[i];
      card.position.set(b.x, b.y);
      card.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    });
    this.arrow.position.set(l.arrow.x, l.arrow.y);
    this.check.position.set(l.check.x, l.check.y);
    this.cups.forEach((cup, i) => cup.position.set(l.cups![i].x, l.cups![i].y));
    this.buildAside();
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    if (this.run) {
      this.run.t += dt;
      while (this.run && this.run.t >= STEP) {
        this.run.t -= STEP;
        const i = this.run.i++;
        this.shown = i + 1;
        this.pulse[i] = 1;
        sfx.pop(this.bits[i] ? 6 : 1);
        this.draw();
        if (this.run.i >= this.n) {
          const judge = this.run.check;
          this.run = null;
          if (judge) this.judge();
        }
      }
    }
    this.cards.forEach((card, i) => {
      this.pulse[i] = Math.max(0, this.pulse[i] - dt * 4);
      card.scale.set(1 + 0.08 * this.pulse[i]);
      card.rotation = 0;
    });
    const f = this.flash.clear();
    if (this.wobble) {
      const w = this.wobble;
      w.t += dt;
      if (w.t > 0.7) this.wobble = null;
      else {
        // The first card that differs and its square in the row to make wobble once.
        this.cards[w.card].rotation = Math.sin(w.t * 26) * 0.1 * (1 - w.t / 0.7);
        const s = this.whole
          ? this.modelSquare(w.card, this.rowInHand)
          : this.squareAt(this.layout.ref, w.card);
        f.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 14).stroke({
          width: 8,
          color: swatch.orange.line,
          alpha: 1 - w.t / 0.7,
        });
      }
    }
    const g = this.glow.clear();
    if (this.glowing !== null && !this.busy) {
      const b = this.layout.cards[this.glowing];
      g.roundRect(b.x - b.w / 2 - 6, b.y - b.h / 2 - 6, b.w + 12, b.h + 12, 24).stroke({
        width: 8 + 2 * Math.sin(this.clock * 6),
        color: swatch.yellow.fill,
      });
    }
  }

  /** The ghost finger: the cards the row needs, left to right, then the arrow, then the check. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.run || this.demo) return null;
    const move = bitTouch(this.bits, this.target, this.decoded);
    if (move === 'arrow') return { tap: { on: this.arrow } };
    if (move === 'check') return { tap: { on: this.check } };
    return { tap: { on: this.cards[move.card] }, pause: 0.3 };
  }

  destroy() {}

  private next() {
    this.index++;
    if (this.index >= this.rows.length) return void this.finale();
    this.bits = Array(this.n).fill(false);
    this.jarBeads = 0;
    for (const cup of this.cups) {
      const inCup = cup.getChildByLabel('beads');
      if (inCup) inCup.visible = true;
    }
    this.shown = 0;
    this.run = null;
    this.fails = 0;
    this.glowing = null;
    this.demo = null;
    this.other = false;
    if (this.rowInHand === 0) this.kept = 0;
    this.buildAside();
    this.draw();
    this.busy = false;
    if (this.index === 0)
      void this.ctx.instruct(
        this.keys
          ? 'pixel.keys.row'
          : this.weights
            ? 'pixel.weights.row'
            : this.whole
              ? 'pixel.bits.picture'
              : 'pixel.bits.row',
        this.vars,
      );
    else if (this.keys && this.rows[this.index].lit !== this.rows[this.index - 1].lit)
      void this.ctx.say('pixel.keys.switch', this.vars);
  }

  /** A tap on a card: it flips, and her strip clears, so the screen never shows a row the cards no longer say. */
  private flip(i: number) {
    if (this.demo) return void this.endDemo(i);
    if (this.busy || this.finished) return;
    this.said++;
    this.setCard(i, !this.bits[i]);
  }

  private setCard(i: number, value: boolean) {
    this.bits[i] = value;
    this.run = null;
    this.shown = 0;
    if (this.glowing === i) this.glowing = null;
    this.pulse[i] = 1;
    sfx.pop(value ? 6 : 1);
    this.draw();
  }

  /** The arrow, and the check before it compares: read the cards left to right into her strip. */
  private read(check: boolean) {
    if (this.busy || this.finished || this.demo) return;
    this.said++;
    this.shown = 0;
    this.run = { i: 0, t: STEP, check };
    this.draw();
  }

  /** The check, once her strip shows the cards' row. */
  private judge() {
    const result = bitCheck(this.bits, this.target, this.fails, this.glowing);
    if (result.ok) return void this.rowDone();
    this.misses++;
    this.fails++;
    sfx.boing();
    this.wobble = { card: result.card, t: 0 };
    const token = ++this.said;
    const differ =
      this.keyOf(this.row).kind === 'two'
        ? result.wants
          ? 'pixel.keys.differ.one'
          : 'pixel.keys.differ.zero'
        : result.wants
          ? 'pixel.bits.differ.fill'
          : 'pixel.bits.differ.empty';
    if (result.hint === 'set') {
      // The glowing card was left alone: flip it for her. The check is still hers to press.
      this.hints++;
      this.setCard(result.card, result.wants);
      void this.ctx.say('pixel.bits.set');
      return;
    }
    if (result.hint === 'glow') {
      this.hints++;
      this.glowing = result.card;
    }
    void this.ctx.say(differ, this.vars).then(() => {
      if (result.hint === 'glow' && token === this.said && !this.finished)
        void this.ctx.say('pixel.bits.hint');
    });
  }

  /** A right row slides up to the shelf, and the next row waits with the cards back at 0000. */
  private async rowDone() {
    this.busy = true;
    this.glowing = null;
    this.said++;
    const row = this.rows[this.index];
    if (this.whole) return void this.rowKept(row);
    sfx.bell(3 + this.index * 2, 0.25);
    this.ctx.pet.cheer();
    if (this.keys) return void this.otherKey(row);
    if (this.weights) return void this.beadRun(row);
    await this.shelve(row);
  }

  /**
   * Level 14: the right row stays a moment, then the pointer moves to the other key and the same cards are read again,
   * card by card, into her strip, which now shows a different row. Then the row (as she made it) goes to the shelf.
   */
  private async otherKey(row: BitRow) {
    this.sparkle(row);
    const token = ++this.demoToken;
    this.demo = { token };
    this.busy = false;
    await this.ctx.tw.wait(0.7);
    if (this.demo?.token !== token) return;
    this.other = true;
    this.shown = 0;
    this.run = { i: 0, t: 0, check: false };
    this.buildAside();
    this.draw();
    void this.ctx.say('pixel.keys.same', this.vars);
    await this.ctx.tw.wait(STEP * this.n + 1.2);
    if (this.demo?.token !== token) return;
    this.demo = null;
    this.busy = true;
    this.other = false;
    this.buildAside();
    await this.shelve(row, false);
  }

  /**
   * Level 15: the right row stays, the pointer moves to the bead key and the cards are read left to right: a 1 card
   * pulses and its cup tips its beads into the jar, a 0 card's cup shakes and nothing falls. The jar shows its numeral and
   * the pet says the amount; after the second of 100 and 001 it says the place line. Nothing waits on her: a card flip
   * ends the run at once and moves to the next row.
   */
  private async beadRun(row: BitRow) {
    this.sparkle(row);
    const token = ++this.demoToken;
    this.demo = { token };
    this.busy = false;
    const live = () => this.demo?.token === token;
    await this.ctx.tw.wait(0.6);
    if (!live()) return;
    this.beadKey = true;
    this.buildAside();
    for (let i = 0; i < this.n; i++) {
      await this.ctx.tw.wait(0.35);
      if (!live()) return;
      this.pulse[i] = 1;
      const cup = this.cups[i];
      if (row.bits[i]) {
        sfx.pop(6);
        await this.ctx.tw.to(cup, { rotation: TIP }, { duration: 0.22 });
        if (!live()) return;
        this.jarBeads += WEIGHTS[i];
        // The beads leave the cup for the jar.
        const inCup = cup.getChildByLabel('beads');
        if (inCup) inCup.visible = false;
        this.drawJar();
        const j = this.layout.jar!;
        this.ctx.particles.burst(j.x, j.y - 20, {
          kind: 'star',
          colors: [0xffffff, swatch.yellow.light],
          count: 6,
          speed: [60, 140],
          gravity: 0,
          life: [0.3, 0.5],
        });
        sfx.bell(2 + i, 0.18);
        await this.ctx.tw.to(cup, { rotation: 0 }, { duration: 0.22 });
      } else {
        // A zero does something too: its cup gives a little shake and nothing falls.
        sfx.pop(1);
        for (const a of [0.12, -0.12, 0.08, 0]) {
          await this.ctx.tw.to(cup, { rotation: a }, { duration: 0.07 });
          if (!live()) return;
        }
      }
      if (!live()) return;
    }
    const beads = beadsOf(row.bits);
    // Counted before speaking, so a flip during the jar line still counts this row toward the place line.
    const place = beads === 4 || beads === 1 ? ++this.placeSeen : 0;
    await this.ctx.say(`pixel.weights.jar.${beads}` as LineId);
    if (!live()) return;
    {
      if (place === 2) {
        await this.ctx.say('pixel.weights.place');
        if (!live()) return;
      }
    }
    await this.ctx.tw.wait(0.4);
    if (!live()) return;
    this.demo = null;
    this.busy = true;
    this.beadKey = false;
    this.jarOf.push(beads);
    this.buildAside();
    await this.shelve(row, false);
  }

  /** Level 15: the cups stand upright again (a flip can cut a tip short). */
  private settleCups() {
    for (const cup of this.cups) {
      this.ctx.tw.kill(cup);
      cup.rotation = 0;
    }
  }

  /** Level 14: a card flip during the other-key run ends it at once: the row goes to the shelf and the flip counts on the next row. */
  private endDemo(card: number) {
    const row = this.rows[this.index];
    this.demo = null;
    this.demoToken++;
    this.run = null;
    this.other = false;
    this.beadKey = false;
    this.settleCups();
    if (this.weights) this.jarOf.push(beadsOf(row.bits));
    this.finishedRows.push(row);
    this.next();
    if (!this.finished && !this.busy) {
      this.said++;
      this.setCard(card, true);
    }
  }

  private sparkle(row: BitRow) {
    const from = this.layout.own;
    this.ctx.particles.burst(from.x, from.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch[colorOf(row.color)].light],
      count: 14,
      speed: [120, 300],
      gravity: 0,
      life: [0.5, 0.9],
    });
  }

  /**
   * The finished row slides to the shelf, and the next row waits with the cards back at 0000. Level 14 (`burst` false)
   * has already sparkled and spoken over the other-key run.
   */
  private async shelve(row: BitRow, burst = true) {
    const from = this.layout.own;
    if (burst) this.sparkle(row);
    const fly = this.miniStrip(row, this.layout.pitch, this.layout.cell);
    fly.position.set(from.x, from.y);
    fly.eventMode = 'none';
    this.ctx.stage.addChild(fly);
    this.shown = 0;
    this.draw();
    const slot = this.shelfSlot(this.finishedRows.length);
    const k = SHELF_PITCH / this.layout.pitch;
    // The last row's line is the finale's.
    if (burst && this.index < this.rows.length - 1) void this.ctx.say('pixel.bits.rowdone');
    await Promise.all([
      this.ctx.tw.to(fly, { x: slot.x, y: slot.y }, { duration: 0.45 }),
      this.ctx.tw.to(fly.scale, { x: k, y: k }, { duration: 0.45 }),
    ]);
    fly.destroy();
    this.finishedRows.push(row);
    this.next();
  }

  /**
   * Level 12: a right row stays on the board in its color with its four digits beside it, and the marker moves down a
   * row. After the fourth row the picture is named, with all sixteen digits still beside it.
   */
  private async rowKept(row: BitRow) {
    const picture = this.picture!;
    const r = this.rowInHand;
    const at = this.boardSquare(1.5, r);
    sfx.bell(3 + r, 0.25);
    this.ctx.particles.burst(at.x, at.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch[colorOf(row.color)].light],
      count: 12,
      speed: [120, 280],
      gravity: 0,
      life: [0.5, 0.9],
    });
    this.kept = r + 1;
    this.shown = 0;
    this.buildAside();
    this.draw();
    // An empty row is a real row: four zeros wrote it.
    const line = row.bits.some(Boolean) ? 'pixel.bits.rowdone' : 'pixel.bits.emptyrow';
    if (this.kept < BIT_COUNT) {
      void this.ctx.say(line);
      await this.ctx.tw.wait(0.5);
      return this.next();
    }
    this.ctx.pet.cheer();
    if (line === 'pixel.bits.emptyrow') await this.ctx.say(line);
    await this.ctx.say('pixel.reveal', { name: picture.name });
    this.lastCreation = { kind: 'picture', size: 4, pixels: pixelsOf(toGrid(picture)) };
    await this.ctx.say('pixel.bits.same');
    await this.ctx.tw.wait(0.6);
    this.next();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.buildAside();
    this.draw();
    if (this.weights) return void this.tableRun();
    sfx.tada();
    await this.ctx.say(
      this.keys ? 'pixel.keys.done' : this.whole ? 'pixel.done' : 'pixel.bits.done',
      this.vars,
    );
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints, creation: this.lastCreation ?? undefined });
  }

  /**
   * Level 15's end run: the strips, cups and jar make way for a table of all eight patterns, 000 to 111 in counting
   * order, each with its digits and a small jar of beads, one line after another; her three rows are outlined in their
   * colors. A table to look at, not a test: nothing waits on her.
   */
  private async tableRun() {
    this.tableShown = 0;
    for (const cup of this.cups) cup.visible = false;
    this.draw();
    for (let k = 1; k <= 8; k++) {
      await this.ctx.tw.wait(k === 1 ? 0.3 : 0.45);
      this.tableShown = k;
      sfx.pop(1 + k);
      this.draw();
      if (k === 1) await this.ctx.say('pixel.weights.none');
    }
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say('pixel.weights.table');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** Level 15: the end run's table, its first `tableShown` lines. */
  private drawTable() {
    this.table.removeChildren().forEach((c) => c.destroy({ children: true }));
    const box = this.layout.table!;
    const g = new Graphics()
      .roundRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h, 20)
      .fill(cream)
      .stroke({ width: 6, color: wood.line });
    this.table.addChild(g);
    const mine = new Map(this.rows.map((r) => [r.bits.map(Number).join(''), r.color]));
    beadTable()
      .slice(0, this.tableShown ?? 0)
      .forEach((line, k) => {
        const at = tableLine(box, k);
        const s = at.square;
        const digits = line.bits.map(Number).join('');
        const color = mine.get(digits);
        const sw = swatch[colorOf(color ?? 'b')];
        const left = at.x - at.w / 2 + 10;
        if (color)
          g.roundRect(at.x - at.w / 2 + 4, at.y - at.h / 2 + 3, at.w - 8, at.h - 6, 12).stroke({
            width: 5,
            color: sw.line,
          });
        line.bits.forEach((b, i) => {
          g.roundRect(left + i * (s + 4), at.y - s / 2, s, s, 6)
            .fill(b ? sw.fill : EMPTY)
            .stroke({ width: 2, color: b ? sw.line : LINE });
        });
        // Squares, then the digits, then the jar and its numeral, each placed after the one before.
        const dx = left + 3 * (s + 4) + 24;
        const d = label(digits, Math.min(26, s * 0.75), ink);
        d.position.set(dx, at.y);
        this.table.addChild(d);
        const jar = new Graphics();
        const jw = Math.min(46, at.h * 0.85);
        drawJarShape(jar, 0, 0, jw, jw * 1.1, line.beads, jw / 11);
        const jx = dx + 28 + jw / 2;
        jar.position.set(jx, at.y);
        const n = label(String(line.beads), Math.min(26, s * 0.75), ink);
        n.position.set(jx + jw / 2 + 12, at.y);
        this.table.addChild(jar, n);
      });
  }

  /** Level 15: the jar beside her strip, with its beads and (once any fell) its numeral. */
  private drawJar() {
    const j = this.layout.jar;
    const g = this.jar.clear();
    if (!j || this.tableShown !== null) {
      this.jarLabel.visible = false;
      return;
    }
    drawJarShape(g, j.x, j.y - 18, j.w, j.h - 36, this.jarBeads, 13);
    this.jarLabel.visible = true;
    this.jarLabel.text = String(this.jarBeads);
    this.jarLabel.alpha = this.jarBeads ? 1 : 0.35;
    this.jarLabel.position.set(j.x, j.y + j.h / 2 - 16);
  }

  /** Level 12: square (`col`, `row`) of the preview board, by its center. */
  private boardSquare(col: number, row: number): BitBox {
    const b = this.layout.board!;
    const cell = this.layout.boardCell!;
    return {
      x: b.x - b.w / 2 + (col + 0.5) * cell,
      y: b.y - b.h / 2 + (row + 0.5) * cell,
      w: cell,
      h: cell,
    };
  }

  /** Level 12: the size of a square of the little picture to write, which sits in the shelf's box. */
  private get modelCell() {
    const s = this.layout.shelf;
    return Math.max(18, Math.min(36, Math.floor((s.h - 28) / BIT_COUNT)));
  }

  private modelSquare(col: number, row: number): BitBox {
    const s = this.layout.shelf;
    const m = this.modelCell;
    return {
      x: s.x + 14 + (col - (BIT_COUNT - 1) / 2) * m,
      y: s.y + (row - (BIT_COUNT - 1) / 2) * m,
      w: m,
      h: m,
    };
  }

  /** Square `i` of a strip: straight above card `i`. */
  private squareAt(strip: BitBox, i: number): BitBox {
    const l = this.layout;
    return { x: l.cards[i].x, y: strip.y, w: l.cell, h: l.cell };
  }

  /** Where the `n`th finished row sits on the shelf: the center of its little strip. */
  private shelfSlot(n: number) {
    const s = this.layout.shelf;
    return { x: s.x - 38, y: s.y + (n - 1) * (SHELF_CELL + 14) };
  }

  /** Four squares in a row, centered on the origin. */
  private miniStrip(row: BitRow, pitch: number, cell: number): Graphics {
    const g = new Graphics();
    const letters = decodeWith(row.bits, this.keyOf(row));
    row.bits.forEach((_, i) => {
      const x = (i - (row.bits.length - 1) / 2) * pitch;
      const c = letters[i];
      const sw = c === '.' ? null : swatch[colorOf(c)];
      g.roundRect(x - cell / 2, -cell / 2, cell, cell, cell * 0.13)
        .fill(sw ? sw.fill : EMPTY)
        .stroke({ width: Math.max(2, cell * 0.03), color: sw ? sw.line : LINE });
    });
    return g;
  }

  /** The key card (1 is a filled square, 0 an empty one) and the shelf of finished rows with their ones and zeros. */
  private buildAside() {
    this.aside.removeChildren().forEach((c) => c.destroy({ children: true }));
    const { key, shelf } = this.layout;
    const sw = swatch[colorOf(this.color)];
    const panel = (b: BitBox) =>
      new Graphics()
        .roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 20)
        .fill(0xffffff)
        .stroke({ width: 5, color: wood.line });
    const k = panel(key);
    this.aside.addChild(k);
    if (this.keys) this.drawKeys(key);
    else if (this.weights) this.drawWeightKeys(key);
    else
      [true, false].forEach((one, n) => {
        const y = key.y + (n ? 1 : -1) * Math.min(42, key.h / 4);
        const size = Math.min(60, key.h / 2 - 24);
        // A little card, an arrow, the square it makes.
        k.roundRect(key.x - 96, y - size / 2, size * 0.8, size, 8)
          .fill(one ? sw.light : EMPTY)
          .stroke({ width: 3, color: one ? sw.line : LINE });
        k.moveTo(key.x - 22, y)
          .lineTo(key.x + 22, y)
          .moveTo(key.x + 12, y - 10)
          .lineTo(key.x + 22, y)
          .lineTo(key.x + 12, y + 10)
          .stroke({ width: 5, color: ink, cap: 'round', join: 'round' });
        k.roundRect(key.x + 96 - size, y - size / 2, size, size, 8)
          .fill(one ? sw.fill : EMPTY)
          .stroke({ width: 3, color: one ? sw.line : LINE });
        const digit = label(one ? '1' : '0', size * 0.7, ink);
        digit.position.set(key.x - 96 + size * 0.4, y);
        this.aside.addChild(digit);
      });
    const side = panel(shelf);
    this.aside.addChild(side);
    if (this.whole) return void this.buildModel(side);
    this.finishedRows.forEach((row, n) => {
      const slot = this.shelfSlot(n);
      const strip = this.miniStrip(row, SHELF_PITCH, SHELF_CELL);
      strip.position.set(slot.x, slot.y);
      const digits = label(row.bits.map((b) => (b ? '1' : '0')).join(''), 28, ink);
      digits.position.set(shelf.x + (this.weights ? 52 : 86), slot.y);
      this.aside.addChild(strip, digits);
      // Level 15: the row's jar, as a little bead and its numeral.
      if (this.weights && this.jarOf[n] !== undefined) {
        const bead = new Graphics()
          .circle(shelf.x + 96, slot.y, 7)
          .fill(BEAD)
          .stroke({ width: 2, color: BEAD_LINE });
        const count = label(String(this.jarOf[n]), 28, ink);
        count.position.set(shelf.x + 114, slot.y);
        this.aside.addChild(bead, count);
      }
    });
  }

  /**
   * Level 14: the two keys, one above the other, each `1 → square` and `0 → square`. The lit key is at full strength with
   * a thick outline and a pointer at its left; the other is paler with a thin outline.
   */
  private drawKeys(box: BitBox) {
    const keys = this.keys!;
    const halves = keyHalves(box);
    const s = halves.square;
    const lit = this.litKey;
    (['A', 'B'] as const).forEach((name) => {
      const half = halves[name];
      const key = name === 'A' ? keys.keyA : keys.keyB;
      const on = lit === name;
      const g = new Graphics();
      const c = new Container();
      c.addChild(g);
      c.alpha = on ? 1 : 0.55;
      g.roundRect(half.x - half.w / 2 + 8, half.y - half.h / 2 + 5, half.w - 16, half.h - 10, 14).stroke({
        width: on ? 6 : 2,
        color: on ? ink : LINE,
      });
      if (on)
        g.moveTo(half.x - half.w / 2 + 18, half.y - 14)
          .lineTo(half.x - half.w / 2 + 38, half.y)
          .lineTo(half.x - half.w / 2 + 18, half.y + 14)
          .closePath()
          .fill(ink);
      [true, false].forEach((one, n) => {
        // A little card, an arrow, the square it makes; the 1 on the left, the 0 on the right.
        const gx = half.x - 36 + n * 106;
        const letter = decodeWith([one], key);
        const sw = letter === '.' ? null : swatch[colorOf(letter)];
        const cw = s * 0.8;
        g.roundRect(gx - 50, half.y - s / 2, cw, s, 6)
          .fill(one ? 0xffffff : EMPTY)
          .stroke({ width: 2, color: 0xb9bcc8 });
        g.moveTo(gx - 50 + cw + 4, half.y)
          .lineTo(gx - 50 + cw + 20, half.y)
          .moveTo(gx - 50 + cw + 13, half.y - 7)
          .lineTo(gx - 50 + cw + 20, half.y)
          .lineTo(gx - 50 + cw + 13, half.y + 7)
          .stroke({ width: 4, color: ink, cap: 'round', join: 'round' });
        const sx = gx - 50 + cw + 24;
        g.roundRect(sx, half.y - s / 2, s, s, 6)
          .fill(sw ? sw.fill : EMPTY)
          .stroke({ width: 2, color: sw ? sw.line : LINE });
        const digit = label(one ? '1' : '0', s * 0.7, ink);
        digit.position.set(gx - 50 + cw / 2, half.y);
        c.addChild(digit);
      });
      this.aside.addChild(c);
    });
  }

  /**
   * Level 15: two keys, one above the other: the fill key (1 a square in the row's color, 0 an empty square), lit while
   * she writes, and the bead key (1 a cup tipping its beads, 0 nothing), lit while the cards are read into the jar.
   */
  private drawWeightKeys(box: BitBox) {
    const halves = keyHalves(box);
    const s = halves.square;
    const sw = swatch[colorOf(this.color)];
    (['A', 'B'] as const).forEach((name) => {
      const half = halves[name];
      const on = this.beadKey ? name === 'B' : name === 'A';
      const g = new Graphics();
      const c = new Container();
      c.addChild(g);
      c.alpha = on ? 1 : 0.55;
      g.roundRect(half.x - half.w / 2 + 8, half.y - half.h / 2 + 5, half.w - 16, half.h - 10, 14).stroke({
        width: on ? 6 : 2,
        color: on ? ink : LINE,
      });
      if (on)
        g.moveTo(half.x - half.w / 2 + 18, half.y - 14)
          .lineTo(half.x - half.w / 2 + 38, half.y)
          .lineTo(half.x - half.w / 2 + 18, half.y + 14)
          .closePath()
          .fill(ink);
      [true, false].forEach((one, n) => {
        const gx = half.x - 36 + n * 106;
        const cw = s * 0.8;
        g.roundRect(gx - 50, half.y - s / 2, cw, s, 6)
          .fill(one ? 0xffffff : EMPTY)
          .stroke({ width: 2, color: 0xb9bcc8 });
        g.moveTo(gx - 50 + cw + 4, half.y)
          .lineTo(gx - 50 + cw + 20, half.y)
          .moveTo(gx - 50 + cw + 13, half.y - 7)
          .lineTo(gx - 50 + cw + 20, half.y)
          .lineTo(gx - 50 + cw + 13, half.y + 7)
          .stroke({ width: 4, color: ink, cap: 'round', join: 'round' });
        const sx = gx - 50 + cw + 24;
        if (name === 'A')
          g.roundRect(sx, half.y - s / 2, s, s, 6)
            .fill(one ? sw.fill : EMPTY)
            .stroke({ width: 2, color: one ? sw.line : LINE });
        else if (one)
          // Beads pouring: three beads in a little heap.
          for (const [dx, dy] of [
            [0.3, 0.7],
            [0.7, 0.7],
            [0.5, 0.35],
          ])
            g.circle(sx + dx * s, half.y - s / 2 + dy * s, s * 0.2)
              .fill(BEAD)
              .stroke({ width: 2, color: BEAD_LINE });
        else g.circle(sx + s / 2, half.y, s * 0.36).stroke({ width: 3, color: LINE });
        const digit = label(one ? '1' : '0', s * 0.7, ink);
        digit.position.set(gx - 50 + cw / 2, half.y);
        c.addChild(digit);
      });
      this.aside.addChild(c);
    });
  }

  /**
   * Level 12: the little picture to write, with an outline and an arrow on the row in hand, and beside the board the
   * four digits of each row she has finished.
   */
  private buildModel(side: Graphics) {
    const picture = this.picture;
    if (!picture) return;
    const m = this.modelCell;
    toGrid(picture).forEach((row, y) =>
      row.forEach((c, x) => {
        const s = this.modelSquare(x, y);
        side
          .roundRect(s.x - m / 2 + 1, s.y - m / 2 + 1, m - 2, m - 2, 4)
          .fill(c ? swatch[colorOf(c)].fill : EMPTY)
          .stroke({ width: 1.5, color: c ? swatch[colorOf(c)].line : LINE });
      }),
    );
    if (!this.finished && this.kept < BIT_COUNT) {
      const first = this.modelSquare(0, this.rowInHand);
      const left = first.x - m / 2;
      side
        .roundRect(left - 4, first.y - m / 2 - 3, BIT_COUNT * m + 8, m + 6, 6)
        .stroke({ width: 4, color: ink })
        .moveTo(left - 40, first.y)
        .lineTo(left - 12, first.y)
        .moveTo(left - 22, first.y - 9)
        .lineTo(left - 12, first.y)
        .lineTo(left - 22, first.y + 9)
        .stroke({ width: 5, color: ink, cap: 'round', join: 'round' });
    }
    const d = this.layout.digits!;
    const cell = this.layout.boardCell!;
    const from = this.firstRow;
    for (let r = 0; r < this.kept; r++) {
      const digits = label(this.rows[from + r].bits.map((b) => (b ? '1' : '0')).join(''), cell * 0.42, ink);
      digits.position.set(d.x, this.boardSquare(0, r).y);
      this.aside.addChild(digits);
    }
  }

  /** Level 12: the preview board. Finished rows in their color, the row in hand as the arrow has shown it. */
  private drawBoard(g: Graphics) {
    const l = this.layout;
    const b = l.board!;
    const sw = swatch[colorOf(this.color)];
    g.roundRect(b.x - b.w / 2 - 12, b.y - b.h / 2 - 12, b.w + 24, b.h + 24, 20)
      .fill(cream)
      .stroke({ width: 6, color: wood.line });
    const from = this.firstRow;
    const inHand = this.kept < BIT_COUNT && !this.finished;
    for (let r = 0; r < BIT_COUNT; r++)
      for (let i = 0; i < BIT_COUNT; i++) {
        const o = this.boardSquare(i, r);
        const done = r < this.kept;
        const seen = inHand && r === this.rowInHand && i < this.shown;
        const on = done ? this.rows[from + r].bits[i] : seen && this.bits[i];
        g.roundRect(o.x - o.w / 2 + 3, o.y - o.h / 2 + 3, o.w - 6, o.h - 6, 10)
          .fill(on ? sw.fill : done ? EMPTY : 0xffffff)
          .stroke({ width: 2, color: on ? sw.line : LINE });
        // A zero does something too: its square gets a hollow outline.
        if (seen && !on)
          g.roundRect(o.x - o.w / 2 + 14, o.y - o.h / 2 + 14, o.w - 28, o.h - 28, 8).stroke({
            width: 5,
            color: 0xb9bcc8,
          });
      }
    if (inHand) {
      const y = this.boardSquare(0, this.rowInHand).y;
      g.roundRect(b.x - b.w / 2 - 4, y - l.boardCell! / 2 - 2, b.w + 8, l.boardCell! + 4, 12).stroke({
        width: 5,
        color: ink,
      });
    }
  }

  private draw() {
    const g = this.strips.clear();
    if (this.whole) this.drawBoard(g);
    else if (this.tableShown !== null) this.drawTable();
    else this.drawStrips(g);
    if (this.weights) this.drawJar();
    this.drawCards();
  }

  /** Level 11: the row to make and her own row. */
  private drawStrips(g: Graphics) {
    const l = this.layout;
    const half = (this.n * l.pitch - (l.pitch - l.cell)) / 2 + 12;
    const want = decodeWith(this.target, this.keyOf(this.row));
    const mine = decodeWith(this.bits, this.stripKey);
    const look = (c: string) => (c === '.' ? null : swatch[colorOf(c)]);
    for (const strip of [l.ref, l.own])
      g.roundRect(strip.x - half, strip.y - l.cell / 2 - 12, half * 2, l.cell + 24, 20)
        .fill(cream)
        .stroke({ width: 6, color: wood.line });
    for (let i = 0; i < this.n; i++) {
      const r = this.squareAt(l.ref, i);
      const ws = this.finished ? null : look(want[i]);
      g.roundRect(r.x - r.w / 2 + 4, r.y - r.h / 2 + 4, r.w - 8, r.h - 8, 12)
        .fill(ws ? ws.fill : EMPTY)
        .stroke({ width: 2, color: ws ? ws.line : LINE });
      const o = this.squareAt(l.own, i);
      const seen = i < this.shown;
      const os = seen ? look(mine[i]) : null;
      const on = !!os;
      g.roundRect(o.x - o.w / 2 + 4, o.y - o.h / 2 + 4, o.w - 8, o.h - 8, 12)
        .fill(os ? os.fill : 0xffffff)
        .stroke({ width: 2, color: os ? os.line : LINE });
      // A zero does something too: its square gets a hollow outline.
      if (seen && !on)
        g.roundRect(o.x - o.w / 2 + 16, o.y - o.h / 2 + 16, o.w - 32, o.h - 32, 8).stroke({
          width: 5,
          color: 0xb9bcc8,
        });
    }
  }

  private drawCards() {
    const l = this.layout;
    const sw = swatch[colorOf(this.color)];
    this.cards.forEach((_, i) => {
      const b = l.cards[i];
      const one = this.bits[i];
      const face = this.faces[i].clear();
      // A 1 is tinted and raised, a 0 pale and flat, so the state never rests on the digit alone.
      if (one)
        face
          .roundRect(-b.w / 2, -b.h / 2 + 8, b.w, b.h - 8, 18)
          .fill(sw.line)
          .roundRect(-b.w / 2, -b.h / 2, b.w, b.h - 10, 18)
          .fill(sw.light)
          .stroke({ width: 5, color: sw.line });
      else
        face
          .roundRect(-b.w / 2, -b.h / 2 + 6, b.w, b.h - 6, 18)
          .fill(EMPTY)
          .stroke({ width: 4, color: 0xb9bcc8 });
      this.digits[i].text = one ? '1' : '0';
      this.digits[i].y = one ? -4 : 4;
    });
  }
}

const SHELF_CELL = 34;
const SHELF_PITCH = 40;

/** Level 15's beads: a warm wooden bead with a darker crayon outline. */
const BEAD = 0xe8a24a;
const BEAD_LINE = 0x9a5a1c;
/** How far a cup tips toward the jar. */
const TIP = 0.75;
const CUP_PAPER = 0xfdf6e3;
const CUP_LINE = 0xb08a5a;

/**
 * Level 15: a paper cup holding `beads` beads (4 as a square of four, 2 side by side, 1 alone) with its numeral on the
 * cup. Drawn, never touched; it tips about its center.
 */
function cupArt(beads: number): Container {
  const c = new Container();
  const g = new Graphics();
  // Cup body: a trapezoid, wider at the top, crayon-outlined in a darker shade.
  g.poly([-36, -18, 36, -18, 27, 38, -27, 38])
    .fill(CUP_PAPER)
    .stroke({ width: 4, color: CUP_LINE, join: 'round' });
  g.roundRect(-39, -24, 78, 10, 5).fill(0xf3e3c3).stroke({ width: 3, color: CUP_LINE });
  const r = 8;
  const spots: [number, number][] =
    beads === 4
      ? [
          [-9, -33],
          [9, -33],
          [-9, -21],
          [9, -21],
        ]
      : beads === 2
        ? [
            [-9, -27],
            [9, -27],
          ]
        : [[0, -27]];
  const inCup = new Graphics();
  inCup.label = 'beads';
  for (const [x, y] of spots) inCup.circle(x, y, r).fill(BEAD).stroke({ width: 2.5, color: BEAD_LINE });
  // The rim in front of the beads.
  const rim = new Graphics()
    .roundRect(-39, -24, 78, 10, 5)
    .fill(0xf3e3c3)
    .stroke({ width: 3, color: CUP_LINE });
  const n = label(String(beads), 34, ink);
  n.position.set(0, 12);
  c.addChild(g, inCup, rim, n);
  return c;
}

/**
 * A glass jar centered at (`x`, `y`), `w` by `h`, holding `beads` beads (up to 7) in the fixed arrangement: a square of
 * four, then two, then one, from the bottom left. Bead radius `r`.
 */
function drawJarShape(g: Graphics, x: number, y: number, w: number, h: number, beads: number, r: number) {
  const left = x - w / 2;
  const top = y - h / 2;
  g.roundRect(left + w * 0.18, top, w * 0.64, h * 0.12, 4)
    .fill(0xdfe8ee)
    .stroke({ width: 3, color: 0x8aa2b0 });
  g.roundRect(left, top + h * 0.1, w, h * 0.9, w * 0.18)
    .fill({ color: 0xeef6fa, alpha: 0.9 })
    .stroke({ width: 4, color: 0x8aa2b0 });
  const d = r * 2 + 2;
  const floor = top + h - r - 6;
  // 4 as a square of four at the left, 2 stacked in the middle, 1 at the right.
  const spots: [number, number][] = [];
  let rest = beads;
  if (rest >= 4) {
    spots.push([-d, 0], [-d * 2, 0], [-d, -d], [-d * 2, -d]);
    rest -= 4;
  }
  if (rest >= 2) {
    spots.push([0, 0], [0, -d]);
    rest -= 2;
  }
  if (rest >= 1) spots.push([d, 0]);
  const cx = x + d / 2;
  for (const [dx, dy] of spots)
    g.circle(cx + dx, floor + dy, r)
      .fill(BEAD)
      .stroke({ width: 2, color: BEAD_LINE });
}
