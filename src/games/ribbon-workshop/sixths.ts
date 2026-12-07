import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { arrowIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { bowIcon, dashed, giftBox, ribbon, scissorsIcon, spoolBar } from './art';
import { frameFor, toReal, type Frame } from './frame';
import {
  GiftTally,
  SIXTHS_CONTROL_X,
  SIXTHS_HALF,
  SIXTHS_RAIL_X,
  SIXTHS_SIXTH,
  SIXTHS_STOCKS,
  SIXTHS_TARGET,
  SIXTHS_THIRD,
  SIXTHS_TICK,
  SIXTHS_TILE_SIZE,
  SIXTHS_WHOLE,
  SIXTHS_WHOLE_W,
  SixthsBench,
  sixthsBenchPieces,
  sixthsBenchTotal,
  sixthsCanSnip,
  sixthsCompositionKey,
  sixthsGridPos,
  sixthsHint,
  sixthsJudge,
  type SixthsSlot,
} from './logic';
import type { Hint } from './logic';

const TAG_Y = 76;
const SPOOL_Y = 200;
const BENCH_Y = 368;
const CTRL_RADIUS = 62;
const CTRL_CENTER_X = SIXTHS_CONTROL_X + CTRL_RADIUS;
const UNDO_Y = 76;
const MARKS_Y = 228;
const BOW_Y = 380;
const SCISSORS_Y = 560;

/** Six-stroke icon for the Show sixth marks toggle button. */
function sixthMarksIcon(): Graphics {
  const g = new Graphics();
  g.roundRect(-34, -18, 68, 36, 7).fill(swatch.purple.light).stroke({ width: 3, color: swatch.purple.line });
  for (let i = 1; i < 6; i++) {
    const x = -34 + (68 * i) / 6;
    g.moveTo(x, -16).lineTo(x, 16);
  }
  g.stroke({ width: 3, color: ink });
  return g;
}

const sizeText = (size: number) => (size === SIXTHS_HALF ? '½' : size === SIXTHS_THIRD ? '⅓' : '⅙');

/**
 * Level 5, Five sixths: fit two gifts to ⅚ on a 6-tick scale (600 units per whole) using a unified 4×2 tile grid,
 * optional sixth marks on the spool and below the bench, and scissors that split a half into three sixths or a third
 * into two sixths. See docs/definitions/ribbon-workshop-five-sixths.md.
 */
export class FiveSixths implements Game {
  private real: View;
  private frame: Frame;
  private readonly world = new Container();
  readonly gifts = SIXTHS_STOCKS;
  gift = 0;
  bench!: SixthsBench;
  readonly tally = new GiftTally();
  misses = 0;
  hints = 0;
  done = false;
  busy = false;
  snipping = false;
  showMarks = false;
  private clock = 0;
  private readonly colors = new Map<number, ColorName>();
  private readonly colorRng: Rng;
  private giftColor: ColorName = 'red';
  private tallyMisses = 0;
  private tallyHints = 0;

  private readonly catcher = new Graphics();
  private readonly decor = new Graphics();
  private readonly marksLayer = new Graphics();
  private readonly flash = new Graphics();
  private readonly glow = new Graphics();
  readonly tag = new Container();
  private readonly giftLayer = new Container();
  private readonly benchLayer = new Container();
  private readonly trayLayer = new Container();
  private readonly splitLayer = new Container();

  readonly trayCards = new Map<number, Container>();
  readonly benchPieces = new Map<number, Container>();
  readonly bow: RoundButton;
  readonly scissors: RoundButton;
  readonly undo: RoundButton;
  readonly marksToggle: RoundButton;
  private readonly marksRing = new Graphics();
  private spoolLabel: ReturnType<typeof label> | null = null;
  private readonly cancel = () => this.snipOff();

  constructor(private readonly ctx: GameContext) {
    this.real = ctx.view;
    this.frame = frameFor(ctx.view);
    this.colorRng = new Rng(ctx.rng.int(0, 2 ** 30));

    this.catcher.eventMode = 'static';
    this.catcher.on('pointerdown', () => {
      if (this.snipOff()) sfx.tick();
    });
    for (const c of [
      this.decor,
      this.marksLayer,
      this.flash,
      this.glow,
      this.giftLayer,
      this.benchLayer,
      this.splitLayer,
    ])
      c.eventMode = 'none';

    onTap(
      this.tag,
      () => {
        if (this.busy || this.done) return;
        if (this.snipping) {
          this.snipOff(true);
          return;
        }
        this.ask();
      },
      { cooldown: 600 },
    );

    this.undo = new RoundButton(arrowIcon(-1), swatch.white, CTRL_RADIUS, () => {
      if (this.busy || this.done) return;
      if (this.snipping) {
        this.snipOff(true);
        return;
      }
      if (this.bench.undo()) {
        sfx.tick();
        void this.ctx.say('ribbonsixths.undo');
        this.draw();
      }
    });

    this.marksToggle = new RoundButton(sixthMarksIcon(), swatch.purple, CTRL_RADIUS, () =>
      this.toggleMarks(),
    );
    this.marksRing.eventMode = 'none';
    this.marksToggle.addChild(this.marksRing);

    this.bow = new RoundButton(bowIcon(), swatch.green, CTRL_RADIUS, () => this.check());
    this.scissors = new RoundButton(scissorsIcon(), swatch.yellow, CTRL_RADIUS, () => this.toggleSnip());

    ctx.stage.addChild(this.catcher, this.world);
    this.world.addChild(
      this.decor,
      this.marksLayer,
      this.giftLayer,
      this.tag,
      this.flash,
      this.benchLayer,
      this.trayLayer,
      this.splitLayer,
      this.glow,
      this.undo,
      this.marksToggle,
      this.bow,
      this.scissors,
    );
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
    this.setGift(0);
  }

  get state() {
    return this.bench.state;
  }

  private setGift(i: number) {
    this.gift = i;
    this.bench = new SixthsBench(this.gifts[i]);
    this.tally.nextGift();
    this.snipping = false;
    this.showMarks = false;
    this.giftColor = RAINBOW[this.colorRng.int(0, RAINBOW.length - 1)];
    for (const p of this.state.slots)
      this.colors.set(p.id + i * 100, RAINBOW[this.colorRng.int(0, RAINBOW.length - 1)]);
    this.layout();
  }

  private colorOf(p: SixthsSlot): ColorName {
    const key = p.id + this.gift * 100;
    if (!this.colors.has(key)) this.colors.set(key, 'pink');
    return this.colors.get(key)!;
  }

  private ask() {
    void this.ctx.instruct(this.gift === 0 ? 'ribbonsixths.ask1' : 'ribbonsixths.ask2');
  }

  private snipOff(withVoice = false): boolean {
    if (!this.snipping) return false;
    this.snipping = false;
    if (withVoice) void this.ctx.say('ribbonsixths.snip.off');
    this.draw();
    return true;
  }

  private toggleMarks() {
    if (this.busy || this.done) return;
    if (this.snipping) this.snipping = false;
    this.showMarks = !this.showMarks;
    sfx.tick();
    void this.ctx.say(this.showMarks ? 'ribbonsixths.marks.on' : 'ribbonsixths.marks.off');
    this.drawMarks();
    this.draw();
  }

  private toggleSnip() {
    if (this.busy || this.done) return;
    if (this.snipOff(true)) return;
    if (!sixthsCanSnip(this.state)) {
      void this.ctx.say('ribbonsixths.snip.none');
      return;
    }
    this.snipping = true;
    void this.ctx.say('ribbonsixths.snip.on');
    this.draw();
  }

  private tapTile(p: SixthsSlot) {
    if (this.busy || this.done) return;
    if (this.snipping) {
      this.snipping = false;
      if (p.onBench) {
        sfx.tick();
        void this.ctx.say('ribbonsixths.snip.off');
        this.draw();
        return;
      }
      if (p.size === SIXTHS_SIXTH) {
        sfx.boing();
        void this.ctx.say('ribbonsixths.snip.sixth');
        this.draw();
        return;
      }
      const oldIdx = this.state.slots.findIndex((q) => q.id === p.id);
      const oldPos = sixthsGridPos(oldIdx);
      const parentColor = this.colorOf(p);
      const nextIdStart = this.state.nextId;
      this.bench.act({ kind: 'snip', id: p.id });
      for (let k = 0; k < p.size; k++) this.colors.set(nextIdStart + k + this.gift * 100, parentColor);
      sfx.snip();
      void this.ctx.say(p.size === SIXTHS_HALF ? 'ribbonsixths.snip.half' : 'ribbonsixths.snip.third');
      this.draw();
      this.playSplitPreview(oldPos.x, oldPos.y, p.size, parentColor, nextIdStart);
      return;
    }

    if (p.onBench) {
      if (this.bench.act({ kind: 'return', id: p.id })) {
        sfx.tick();
        void this.ctx.say('ribbonsixths.piece.back');
        this.draw(p.id);
      }
      return;
    }

    if (!this.bench.act({ kind: 'place', id: p.id })) {
      sfx.boing();
      void this.ctx.say('ribbon.full');
      const card = this.trayCards.get(p.id);
      if (card)
        void this.ctx.tw
          .to(card, { rotation: 0.08 }, { duration: 0.06 })
          .then(() => this.ctx.tw.to(card, { rotation: -0.08 }, { duration: 0.1 }))
          .then(() => this.ctx.tw.to(card, { rotation: 0 }, { duration: 0.06 }));
      return;
    }
    sfx.pop(sixthsBenchTotal(this.state) + 2);
    void this.ctx.say(
      p.size === SIXTHS_HALF
        ? 'ribbon.piece.half'
        : p.size === SIXTHS_THIRD
          ? 'ribbonsixths.piece.third'
          : 'ribbonsixths.piece.sixth',
    );
    this.draw(p.id);
  }

  /** Shows the cut sixths edge-to-edge inside the original tile outline before settling into their slots. */
  private playSplitPreview(x: number, y: number, count: number, color: ColorName, firstNewId: number) {
    this.clearSplit();
    const outline = new Container();
    outline.position.set(x, y);
    const half = SIXTHS_TILE_SIZE / 2;
    outline.addChild(
      new Graphics()
        .roundRect(-half, -half, SIXTHS_TILE_SIZE, SIXTHS_TILE_SIZE, 16)
        .fill({ color: swatch.yellow.light, alpha: 0.92 })
        .stroke({ width: 4, color: swatch.yellow.line }),
    );
    const totalW = count * 16;
    const stripX = -totalW / 2;
    const sw = swatch[color];
    for (let k = 0; k < count; k++) {
      const seg = new Graphics()
        .roundRect(stripX + k * 16 + 1, -14, 14, 28, 4)
        .fill(sw.fill)
        .stroke({ width: 3, color: sw.line });
      outline.addChild(seg);
    }
    this.splitLayer.addChild(outline);
    for (let k = 0; k < count; k++) {
      const card = this.trayCards.get(firstNewId + k);
      if (card) {
        card.scale.set(0.75);
        void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.28 });
      }
    }
    void this.ctx.tw
      .wait(0.28)
      .then(() => this.ctx.tw.to(outline, { alpha: 0 }, { duration: 0.14 }))
      .then(() => {
        if (!outline.destroyed) outline.destroy({ children: true });
      });
  }

  private clearSplit() {
    for (const c of this.splitLayer.removeChildren()) {
      this.ctx.tw.kill(c);
      c.destroy({ children: true });
    }
  }

  private check() {
    if (this.busy || this.done) return;
    if (this.snipping) {
      this.snipOff(true);
      return;
    }
    const glowing = this.tally.glow;
    const v = this.tally.check(sixthsJudge(this.state));
    this.misses = this.tallyMisses + this.tally.misses;
    this.hints = this.tallyHints + this.tally.hints;
    if (v === 'empty') {
      void this.ctx.say('ribbon.empty');
      return;
    }
    if (v === 'right') {
      this.succeed();
      return;
    }
    sfx.boing();
    this.flashMiss(v);
    void this.ctx.say(
      this.tally.glow && !glowing ? 'ribbon.hint' : v === 'short' ? 'ribbon.short' : 'ribbonsixths.long',
    );
    this.draw();
  }

  askForHint() {
    if (this.busy || this.done) return;
    if (this.tally.ask()) {
      this.hints = this.tallyHints + this.tally.hints;
      void this.ctx.say('ribbon.hint');
    }
    this.draw();
  }
  readonly hintLabel = 'Show a hint';

  restart() {
    if (this.busy || this.done) return;
    this.snipping = false;
    this.bench.restart();
    this.draw();
  }

  private flashMiss(v: 'short' | 'long') {
    const end = SIXTHS_RAIL_X + sixthsBenchTotal(this.state) * SIXTHS_TICK;
    const goal = SIXTHS_RAIL_X + SIXTHS_TARGET * SIXTHS_TICK;
    const [a, b] = v === 'short' ? [end, goal] : [goal, end];
    this.ctx.tw.kill(this.flash);
    this.flash
      .clear()
      .roundRect(a, BENCH_Y - 46, b - a, 92, 12)
      .fill({ color: v === 'short' ? swatch.yellow.fill : swatch.red.fill, alpha: 0.55 });
    this.flash.alpha = 1;
    void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 1.6 });
  }

  private succeed() {
    this.busy = true;
    this.snipping = false;
    this.clearSplit();
    const pieces = sixthsBenchPieces(this.state);
    const key = sixthsCompositionKey(pieces);
    const len = SIXTHS_TARGET * SIXTHS_TICK;
    this.draw();
    const fused = ribbon(len, this.giftColor);
    fused.position.set(SIXTHS_RAIL_X + len / 2, BENCH_Y);
    fused.alpha = 0;
    this.benchLayer.addChild(fused);
    void this.ctx.tw.to(fused, { alpha: 1 }, { duration: 0.35 });
    this.drawGift(true);
    const at = toReal(this.frame, SIXTHS_RAIL_X + len, BENCH_Y - 100);
    this.ctx.particles.burst(at.x, at.y, {
      colors: [swatch[this.giftColor].fill, swatch.yellow.fill],
      count: 18,
    });
    [0, 2, 4, 5, 7].forEach((step, i) => void this.ctx.tw.wait(i * 0.12).then(() => sfx.bell(step, 0.25)));
    this.tallyMisses += this.tally.misses;
    this.tallyHints += this.tally.hints;
    this.tally.misses = this.tally.hints = 0;
    void this.ctx
      .say(`ribbonsixths.made.${key}` as LineId)
      .then(() => this.ctx.tw.wait(0.4))
      .then(() => {
        if (this.gift + 1 < this.gifts.length) {
          return this.ctx.say('ribbon.next').then(() => {
            this.busy = false;
            this.setGift(this.gift + 1);
            this.ask();
          });
        }
        return this.ctx.say('ribbonsixths.both').then(() => {
          this.done = true;
          this.ctx.finish({ misses: this.misses, hints: this.hints });
        });
      });
  }

  private targetOf(h: Hint): Container | null {
    if (this.snipping && h.kind !== 'snip') return this.scissors;
    if (h.kind === 'check') return this.bow;
    if (h.kind === 'snip') return this.snipping ? (this.trayCards.get(h.id) ?? null) : this.scissors;
    return this.trayCards.get(h.id) ?? null;
  }

  private drawGlow() {
    this.glow.clear();
    if (!this.tally.glow || this.busy || this.done) return;
    const h = sixthsHint(this.state);
    const t = h && this.targetOf(h);
    if (!t) return;
    const b = t.getLocalBounds();
    if (t instanceof RoundButton) this.glow.circle(t.x, t.y, t.radius + 12);
    else this.glow.roundRect(t.x + b.x - 10, t.y + b.y - 10, b.width + 20, b.height + 20, 20);
    this.glow.stroke({ width: 8, color: swatch.yellow.line });
  }

  private drawGift(tied: boolean) {
    for (const c of this.giftLayer.removeChildren()) {
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    const box = giftBox(this.giftColor, tied);
    box.position.set(SIXTHS_RAIL_X + SIXTHS_TARGET * SIXTHS_TICK, BENCH_Y - 82);
    this.giftLayer.addChild(box);
    if (tied) {
      box.scale.set(0.7);
      void this.ctx.tw
        .to(box.scale, { x: 1.1, y: 1.1 }, { duration: 0.2 })
        .then(() => this.ctx.tw.to(box.scale, { x: 1, y: 1 }, { duration: 0.2 }));
    }
  }

  private drawTag() {
    for (const c of this.tag.removeChildren()) c.destroy({ children: true });
    const g = new Graphics();
    g.roundRect(-150, -52, 300, 104, 18).fill(cream).stroke({ width: 5, color: swatch.brown.line });
    g.circle(-132, 0, 7).fill(swatch.brown.line);
    const wholeW = 160;
    g.roundRect(-110, -14, wholeW, 28, 6)
      .fill(swatch.white.light)
      .stroke({ width: 3, color: swatch.white.line });
    g.roundRect(-110, -14, (wholeW * SIXTHS_TARGET) / SIXTHS_WHOLE, 28, 6)
      .fill(swatch[this.giftColor].fill)
      .stroke({ width: 3, color: swatch[this.giftColor].line });
    this.tag.addChild(g);
    const t = label('⅚', 54);
    t.anchor?.set(0.5);
    t.position.set(105, 0);
    this.tag.addChild(t);
    this.tag.hitArea = new Rectangle(-150, -52, 300, 104);
  }

  private drawMarks() {
    const g = this.marksLayer.clear();
    this.marksRing.clear();
    if (this.showMarks) {
      this.marksRing.circle(0, 0, CTRL_RADIUS + 4).stroke({ width: 6, color: swatch.purple.line });
      for (let k = 1; k < SIXTHS_WHOLE; k++) {
        const x = SIXTHS_RAIL_X + k * SIXTHS_TICK;
        g.moveTo(x, SPOOL_Y - 19).lineTo(x, SPOOL_Y + 19);
      }
      g.stroke({ width: 4, color: ink });
      for (let k = 1; k < SIXTHS_WHOLE; k++) {
        const x = SIXTHS_RAIL_X + k * SIXTHS_TICK;
        g.moveTo(x, BENCH_Y + 38).lineTo(x, BENCH_Y + 78);
      }
      g.stroke({ width: 3, color: swatch.purple.line, alpha: 0.45 });
    }
    this.marksToggle.alpha = this.showMarks ? 1 : 0.88;
  }

  private draw(moved?: number) {
    this.clearSplit();
    for (const c of [...this.trayLayer.removeChildren(), ...this.benchLayer.removeChildren()]) {
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.trayCards.clear();
    this.benchPieces.clear();

    const benchOrder = new Map<number, number>();
    this.state.bench.forEach((id, idx) => benchOrder.set(id, idx + 1));

    const half = SIXTHS_TILE_SIZE / 2;
    this.state.slots.forEach((p, idx) => {
      const pos = sixthsGridPos(idx);
      const card = new Container();
      const color = this.colorOf(p);
      const sw = swatch[color];
      const canSplit = !p.onBench && p.size > SIXTHS_SIXTH;
      const wiggle = this.snipping && canSplit;
      const dim = this.snipping && !canSplit;
      card.addChild(
        new Graphics()
          .roundRect(-half, -half, SIXTHS_TILE_SIZE, SIXTHS_TILE_SIZE, 16)
          .fill(p.onBench ? sw.light : wiggle ? swatch.yellow.light : dim ? swatch.white.light : cream)
          .stroke({
            width: p.onBench ? 5 : 4,
            color: p.onBench
              ? sw.line
              : wiggle
                ? swatch.yellow.line
                : dim
                  ? swatch.white.line
                  : swatch.brown.line,
          }),
      );

      // Miniature proportional strip inside a 1-whole (96-unit) reference track.
      const trackW = 96;
      const stripW = (trackW * p.size) / SIXTHS_WHOLE;
      const stripY = p.onBench ? -3 : 20;
      const stripG = new Graphics()
        .roundRect(-trackW / 2, stripY - 12, trackW, 24, 6)
        .fill(swatch.white.light)
        .stroke({ width: 2, color: swatch.white.line });
      stripG
        .roundRect(-trackW / 2, stripY - 12, stripW, 24, 6)
        .fill(sw.fill)
        .stroke({ width: 3, color: sw.line });
      card.addChild(stripG);

      if (p.onBench) {
        const orderNo = benchOrder.get(p.id)!;
        const badge = new Graphics().circle(-32, -36, 14).fill(cream).stroke({ width: 3, color: sw.line });
        const num = label(String(orderNo), 18);
        num.anchor?.set(0.5);
        num.position.set(-32, -36);
        const frac = label(sizeText(p.size), 28);
        frac.anchor?.set(0.5);
        frac.position.set(16, -36);
        const pill = new Graphics()
          .roundRect(-48, 22, 96, 28, 10)
          .fill(cream)
          .stroke({ width: 2, color: sw.line });
        const onText = label('On ribbon', 17);
        onText.anchor?.set(0.5);
        onText.position.set(0, 36);
        card.addChild(badge, num, frac, pill, onText);
      } else {
        const frac = label(sizeText(p.size), 34);
        frac.anchor?.set(0.5);
        frac.position.set(0, -24);
        card.addChild(frac);
      }

      card.position.set(pos.x, pos.y);
      onTap(card, () => this.tapTile(p), { cooldown: 250 });
      card.hitArea = new Rectangle(-half, -half, SIXTHS_TILE_SIZE, SIXTHS_TILE_SIZE);
      this.trayLayer.addChild(card);
      this.trayCards.set(p.id, card);
      if (p.id === moved) {
        card.scale.set(0.84);
        void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.18 });
      }
    });

    // Bench segments are display-only; colour, fraction name and position marker match the placed tile.
    let at = 0;
    sixthsBenchPieces(this.state).forEach((p, idx) => {
      const len = p.size * SIXTHS_TICK;
      const color = this.colorOf(p);
      const sw = swatch[color];
      const seg = new Container();
      seg.addChild(ribbon(len - 4, color));
      const badgeX = -len / 2 + 22;
      const badge = new Graphics().circle(badgeX, 0, 13).fill(cream).stroke({ width: 3, color: sw.line });
      const num = label(String(idx + 1), 18);
      num.anchor?.set(0.5);
      num.position.set(badgeX, 0);
      const frac = label(sizeText(p.size), 26);
      frac.anchor?.set(0.5);
      frac.position.set(p.size === SIXTHS_SIXTH ? 16 : 8, 0);
      seg.addChild(badge, num, frac);
      seg.position.set(SIXTHS_RAIL_X + (at + p.size / 2) * SIXTHS_TICK, BENCH_Y);
      at += p.size;
      this.benchLayer.addChild(seg);
      this.benchPieces.set(p.id, seg);
      if (p.id === moved) {
        seg.scale.set(1, 1.25);
        void this.ctx.tw.to(seg.scale, { x: 1, y: 1 }, { duration: 0.18 });
      }
    });

    this.scissors.alpha = this.snipping ? 1 : 0.92;
    this.undo.alpha = this.bench.canUndo ? 1 : 0.5;
    this.drawMarks();
    this.drawGlow();
  }

  private layout() {
    this.world.scale.set(this.frame.s);
    this.world.position.set(0, this.frame.y);
    this.catcher.clear().rect(0, 0, this.real.w, this.real.h).fill(swatch.pink.light);

    const g = this.decor.clear();
    spoolBar(g, SIXTHS_RAIL_X, SPOOL_Y, SIXTHS_WHOLE_W, 34);
    g.roundRect(SIXTHS_RAIL_X - 14, BENCH_Y + 44, SIXTHS_WHOLE_W + 28, 22, 8)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });

    const end = SIXTHS_RAIL_X + SIXTHS_TARGET * SIXTHS_TICK;
    dashed(g, SIXTHS_RAIL_X, BENCH_Y - 36, end, BENCH_Y - 36, swatch.brown.line);
    dashed(g, SIXTHS_RAIL_X, BENCH_Y + 36, end, BENCH_Y + 36, swatch.brown.line);
    dashed(g, SIXTHS_RAIL_X, BENCH_Y - 36, SIXTHS_RAIL_X, BENCH_Y + 36, swatch.brown.line);
    g.moveTo(end, BENCH_Y - 46)
      .lineTo(end, BENCH_Y + 46)
      .stroke({ width: 6, color: swatch.brown.line });

    if (!this.spoolLabel) {
      this.spoolLabel = label('1 whole', 30);
      this.spoolLabel.anchor?.set(0.5);
      this.world.addChildAt(this.spoolLabel, 1);
    }
    this.spoolLabel.position.set(SIXTHS_RAIL_X + SIXTHS_WHOLE_W / 2, SPOOL_Y - 46);
    this.tag.position.set(SIXTHS_RAIL_X + SIXTHS_WHOLE_W / 2, TAG_Y);

    this.undo.position.set(CTRL_CENTER_X, UNDO_Y);
    this.marksToggle.position.set(CTRL_CENTER_X, MARKS_Y);
    this.bow.position.set(CTRL_CENTER_X, BOW_Y);
    this.scissors.position.set(CTRL_CENTER_X, SCISSORS_Y);

    this.drawTag();
    this.drawMarks();
    if (this.busy) return;
    this.drawGift(false);
    this.draw();
  }

  start() {
    this.ask();
  }

  resize(v: View) {
    this.real = v;
    this.frame = frameFor(v);
    this.layout();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.65 + 0.35 * Math.sin(this.clock * 3);
    if (this.snipping)
      for (const [id, card] of this.trayCards) {
        const slot = this.state.slots.find((q) => q.id === id);
        if (slot && !slot.onBench && slot.size > SIXTHS_SIXTH)
          card.rotation = Math.sin(this.clock * 14) * 0.03;
      }
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.done) return null;
    const h = sixthsHint(this.state);
    const t = h && this.targetOf(h);
    return t ? { tap: { on: t } } : null;
  }

  destroy() {
    this.ctx.tw.kill(this.flash);
    this.clearSplit();
    for (const c of [...this.trayLayer.children, ...this.benchLayer.children, ...this.giftLayer.children]) {
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
    }
  }
}
