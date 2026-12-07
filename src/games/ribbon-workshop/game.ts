import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { arrowIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import { frameFor, toReal, type Frame } from './frame';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import { bowIcon, dashed, giftBox, ribbon, scissorsIcon, spoolBar } from './art';
import { RibbonCases } from './cases';
import { HowManyFit } from './fit';
import { FiveSixths } from './sixths';
import { WholeSwitch } from './switch';
import {
  CASES_LEVEL,
  FIT_LEVEL,
  SIXTHS_LEVEL,
  SWITCH_LEVEL,
  askLine,
  CAPACITY,
  GiftTally,
  HALF,
  madeLine,
  tagWritten,
  WHOLE,
  hintAction,
  judge,
  planFor,
  roundFor,
  total,
  trayLayout,
  UNIT,
  Workbench,
  type GiftCase,
  type Hint,
  type Piece,
} from './logic';

const SPOOL_Y = 205;
const BENCH_Y = 370;
class RibbonWorkshop implements Game {
  /** The real view, and the frame the scene lays out in: the same view sideways, a scaled world upright. */
  private real: View;
  private frame: Frame;
  private view: View;
  private readonly world = new Container();
  /** Where the spool and the benches start, so a whole on one is a whole on the others. */
  private get x0() {
    return this.frame.x0;
  }
  readonly plan;
  readonly gifts: GiftCase[];
  /** Each gift's place in the full round (0 or 1), which names its tag at level 4 even in the one-gift demonstration. */
  private readonly giftNo: number[];
  gift = 0;
  bench!: Workbench;
  readonly tally = new GiftTally();
  misses = 0;
  hints = 0;
  /** The round is over. */
  done = false;
  /** A finished gift is tying its bow; touches wait. */
  busy = false;
  /** The scissors are on: the next tap on a tray half snips it, anything else turns them off. */
  snipping = false;
  private clock = 0;
  private readonly colors = new Map<number, ColorName>();
  private readonly colorRng: Rng;
  private giftColor: ColorName = 'red';
  private readonly catcher = new Graphics();
  private readonly decor = new Graphics();
  private readonly flash = new Graphics();
  private readonly glow = new Graphics();
  readonly tag = new Container();
  private readonly giftLayer = new Container();
  private readonly benchLayer = new Container();
  private readonly trayLayer = new Container();
  /** The pieces' drawings, by id, rebuilt after every action. */
  readonly trayCards = new Map<number, Container>();
  readonly benchPieces = new Map<number, Container>();
  readonly bow: RoundButton;
  readonly scissors: RoundButton;
  readonly undo: RoundButton;
  private readonly cancel = () => this.snipOff();

  constructor(private readonly ctx: GameContext) {
    this.real = ctx.view;
    this.frame = frameFor(ctx.view);
    this.view = this.frame.view;
    this.plan = planFor(ctx.level);
    const gifts = roundFor(ctx.level, ctx.rng);
    // The how-to card's demonstration plays one gift: the snip gift where there is one.
    this.gifts = ctx.demo ? gifts.slice(-1) : gifts;
    this.giftNo = ctx.demo ? [gifts.length - 1] : gifts.map((_, i) => i);
    this.colorRng = new Rng(ctx.rng.int(0, 2 ** 30));
    this.catcher.eventMode = 'static';
    this.catcher.on('pointerdown', () => this.snipOff());
    this.flash.eventMode = 'none';
    this.glow.eventMode = 'none';
    this.decor.eventMode = 'none';
    this.giftLayer.eventMode = 'none';
    onTap(
      this.tag,
      () => {
        // While a finished gift ties its bow, the tag would cut the line being said.
        if (this.snipOff() || this.busy || this.done) return;
        this.ask();
      },
      { cooldown: 600 },
    );
    this.bow = new RoundButton(bowIcon(), swatch.green, 60, () => this.check());
    this.scissors = new RoundButton(scissorsIcon(), swatch.yellow, 60, () => this.toggleSnip());
    this.undo = new RoundButton(arrowIcon(-1), swatch.white, 60, () => {
      if (this.snipOff() || this.busy || this.done) return;
      if (this.bench.undo()) {
        sfx.tick();
        this.draw();
      }
    });
    this.scissors.visible = this.plan.snip;
    ctx.stage.addChild(this.catcher, this.world);
    this.brackets.eventMode = 'none';
    this.world.addChild(
      this.decor,
      this.brackets,
      this.giftLayer,
      this.tag,
      this.flash,
      this.benchLayer,
      this.trayLayer,
      this.glow,
      this.bow,
      this.scissors,
      this.undo,
    );
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
    this.setGift(0);
  }

  get state() {
    return this.bench.state;
  }
  get target() {
    return this.bench.gift.target;
  }

  private setGift(i: number) {
    this.gift = i;
    this.bench = new Workbench(this.gifts[i]);
    this.tally.nextGift();
    this.snipping = false;
    for (const c of this.brackets.removeChildren()) c.destroy({ children: true });
    this.giftColor = RAINBOW[this.colorRng.int(0, RAINBOW.length - 1)];
    for (const p of this.state.tray)
      this.colors.set(p.id + i * 100, RAINBOW[this.colorRng.int(0, RAINBOW.length - 1)]);
    this.layout();
  }

  /** A piece's ribbon colour: decoration only. A snipped half's quarters keep its colour. */
  private colorOf(p: Piece): ColorName {
    const key = p.id + this.gift * 100;
    if (!this.colors.has(key)) this.colors.set(key, this.lastSnipColor ?? 'pink');
    return this.colors.get(key)!;
  }
  private lastSnipColor: ColorName | null = null;

  private ask() {
    void this.ctx.instruct(askLine(this.plan, this.giftNo[this.gift], this.target) as LineId);
  }

  /** Turn the scissors off; true when they were on, so the touch that did it does nothing else. */
  private snipOff(): boolean {
    if (!this.snipping) return false;
    this.snipping = false;
    this.draw();
    return true;
  }

  private toggleSnip() {
    if (this.busy || this.done) return;
    if (this.snipOff()) return;
    if (!this.state.tray.some((p) => p.size === HALF)) {
      void this.ctx.say('ribbon.snip.none');
      return;
    }
    this.snipping = true;
    void this.ctx.say('ribbon.snip.on');
    this.draw();
  }

  private tapTray(p: Piece) {
    if (this.busy || this.done) return;
    if (this.snipping) {
      this.snipping = false;
      if (p.size !== HALF) {
        void this.ctx.say('ribbon.snip.quarter');
        this.draw();
        return;
      }
      this.lastSnipColor = this.colorOf(p);
      this.bench.act({ kind: 'snip', id: p.id });
      for (const q of this.state.tray) this.colorOf(q);
      this.lastSnipColor = null;
      sfx.snip();
      void this.ctx.say('ribbon.snip.done');
      this.draw();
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
    sfx.pop(total(this.state.bench) + 2);
    void this.ctx.say(
      p.size === WHOLE
        ? 'ribbonlong.piece.whole'
        : p.size === HALF
          ? 'ribbon.piece.half'
          : 'ribbon.piece.quarter',
    );
    this.draw(p.id);
  }

  private tapBench(p: Piece) {
    if (this.snipOff() || this.busy || this.done) return;
    this.bench.act({ kind: 'return', id: p.id });
    sfx.tick();
    this.draw(p.id);
  }

  private check() {
    if (this.snipOff() || this.busy || this.done) return;
    const glowing = this.tally.glow;
    const v = this.tally.check(judge(this.state, this.target));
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
    // The glow that comes with the second miss says its own line; one line at a time.
    void this.ctx.say(
      this.tally.glow && !glowing ? 'ribbon.hint' : v === 'short' ? 'ribbon.short' : 'ribbon.long',
    );
    this.draw();
  }
  /** Totals from finished gifts; the tally holds the gift in play. */
  private tallyMisses = 0;
  private tallyHints = 0;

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
    const end = this.x0 + total(this.state.bench) * UNIT,
      goal = this.x0 + this.target * UNIT;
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
    const line = madeLine(this.plan, this.state.bench) as LineId,
      len = total(this.state.bench) * UNIT;
    this.draw();
    this.drawBrackets(len);
    // The pieces join into one ribbon and tie round the gift.
    const fused = ribbon(len, this.giftColor);
    fused.position.set(this.x0 + len / 2, BENCH_Y);
    fused.alpha = 0;
    this.benchLayer.addChild(fused);
    void this.ctx.tw.to(fused, { alpha: 1 }, { duration: 0.35 });
    this.drawGift(true);
    const at = toReal(this.frame, this.x0 + len, BENCH_Y - 100);
    this.ctx.particles.burst(at.x, at.y, {
      colors: [swatch[this.giftColor].fill, swatch.yellow.fill],
      count: 18,
    });
    [0, 2, 4, 5, 7].forEach((step, i) => void this.ctx.tw.wait(i * 0.12).then(() => sfx.bell(step, 0.25)));
    this.tallyMisses += this.tally.misses;
    this.tallyHints += this.tally.hints;
    this.tally.misses = this.tally.hints = 0;
    void this.ctx
      .say(line)
      .then(() => this.ctx.tw.wait(0.4))
      .then(() => {
        if (this.gift + 1 < this.gifts.length) {
          return this.ctx.say('ribbon.next').then(() => {
            this.busy = false;
            this.setGift(this.gift + 1);
            this.ask();
          });
        }
        // Past one whole, both names are said together once both gifts are made.
        const both =
          this.plan.tags && this.gifts.length > 1 ? this.ctx.say('ribbonlong.both') : Promise.resolve();
        return both.then(() => {
          this.done = true;
          this.ctx.finish({ misses: this.misses, hints: this.hints });
        });
      });
  }

  /** Level 4: a made ribbon past one whole gets a `1 whole` bracket over the spool's length and a `½` over the rest. */
  private drawBrackets(len: number) {
    for (const c of this.brackets.removeChildren()) c.destroy({ children: true });
    const whole = 4 * UNIT;
    if (!this.plan.tags || len <= whole) return;
    const y = BENCH_Y - 70;
    const part = (a: number, b: number, text: string) => {
      const g = new Graphics();
      g.moveTo(a + 6, y + 14)
        .lineTo(a + 6, y)
        .lineTo(b - 6, y)
        .lineTo(b - 6, y + 14)
        .stroke({ width: 5, color: swatch.brown.line, cap: 'round', join: 'round' });
      const t = label(text, 34);
      t.anchor?.set(0.5, 1);
      t.position.set((a + b) / 2, y - 6);
      const tw = Math.max(70, t.width + 24);
      g.roundRect((a + b) / 2 - tw / 2, y - 50, tw, 44, 12)
        .fill(cream)
        .stroke({ width: 3, color: swatch.brown.line });
      this.brackets.addChild(g, t);
    };
    part(this.x0, this.x0 + whole, '1 whole');
    part(this.x0 + whole, this.x0 + len, '½');
  }
  private readonly brackets = new Container();

  /** The hint glow's target for an action (or the bow). */
  private targetOf(h: Hint): Container | null {
    // With the scissors on, anything but a snip starts by turning them off.
    if (this.snipping && h.kind !== 'snip') return this.scissors;
    if (h.kind === 'check') return this.bow;
    if (h.kind === 'return') return this.benchPieces.get(h.id) ?? null;
    if (h.kind === 'snip') return this.snipping ? (this.trayCards.get(h.id) ?? null) : this.scissors;
    return this.trayCards.get(h.id) ?? null;
  }

  private drawGlow() {
    this.glow.clear();
    if (!this.tally.glow || this.busy || this.done) return;
    const h = hintAction(this.state, this.target, this.plan.snip);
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
    box.position.set(this.x0 + this.target * UNIT, BENCH_Y - 82);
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
    // A mini spool: the whole, with the asked-for part in the gift's colour.
    // Past one whole the mini spool is shorter, so a whole and a half fits on the tag beside its name.
    const wholeW = this.plan.tags ? 100 : 160;
    g.roundRect(-110, -14, wholeW, 28, 6)
      .fill(swatch.white.light)
      .stroke({ width: 3, color: swatch.white.line });
    g.roundRect(-110, -14, (wholeW * this.target) / 4, 28, 6)
      .fill(swatch[this.giftColor].fill)
      .stroke({ width: 3, color: swatch[this.giftColor].line });
    if (this.plan.tags)
      g.moveTo(-110 + wholeW, -22)
        .lineTo(-110 + wholeW, 22)
        .stroke({ width: 3, color: swatch.brown.line });
    this.tag.addChild(g);
    const t = label(tagWritten(this.plan, this.giftNo[this.gift], this.target), this.plan.tags ? 46 : 54);
    t.anchor?.set(0.5);
    t.position.set(105, 0);
    this.tag.addChild(t);
    this.tag.hitArea = new Rectangle(-150, -52, 300, 104);
  }

  /** Rebuild the tray and bench from the state; `moved` pops as it lands. */
  private draw(moved?: number) {
    const v = this.view,
      s = this.state;
    for (const c of [...this.trayLayer.removeChildren(), ...this.benchLayer.removeChildren()]) {
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.trayCards.clear();
    this.benchPieces.clear();
    for (const spot of trayLayout(s.tray, this.frame.trayLeft)) {
      const p = s.tray.find((q) => q.id === spot.id)!,
        len = p.size * UNIT,
        card = new Container();
      const wiggle = this.snipping && p.size === HALF,
        whole = p.size === WHOLE;
      card.addChild(
        new Graphics()
          .roundRect(-len / 2, -55, len, 110, 16)
          .fill(wiggle ? swatch.yellow.light : whole ? swatch.blue.light : cream)
          .stroke({
            width: 4,
            color: wiggle ? swatch.yellow.line : whole ? swatch.blue.line : swatch.brown.line,
          }),
      );
      const bar = ribbon(len - 20, this.colorOf(p), 38);
      bar.y = 22;
      card.addChild(bar);
      const t = label(whole ? '1' : p.size === HALF ? '½' : '¼', 34);
      t.anchor?.set(0.5);
      t.y = -22;
      card.addChild(t);
      card.position.set(spot.x, v.h - 90 - spot.row * 125);
      onTap(card, () => this.tapTray(p), { cooldown: 250 });
      card.hitArea = new Rectangle(-len / 2, -55, len, 110);
      this.trayLayer.addChild(card);
      this.trayCards.set(p.id, card);
      if (p.id === moved) {
        card.scale.set(0.8);
        void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.18 });
      }
    }
    let at = 0;
    for (const p of s.bench) {
      const len = p.size * UNIT,
        piece = new Container();
      piece.addChild(ribbon(len - 4, this.colorOf(p)));
      piece.position.set(this.x0 + (at + p.size / 2) * UNIT, BENCH_Y);
      at += p.size;
      onTap(piece, () => this.tapBench(p), { cooldown: 250 });
      piece.hitArea = new Rectangle(-len / 2, -60, len, 120);
      this.benchLayer.addChild(piece);
      this.benchPieces.set(p.id, piece);
      if (p.id === moved) {
        piece.scale.set(1, 1.25);
        void this.ctx.tw.to(piece.scale, { x: 1, y: 1 }, { duration: 0.18 });
      }
    }
    this.scissors.alpha = this.snipping ? 1 : 0.92;
    this.undo.alpha = this.bench.canUndo ? 1 : 0.5;
    this.drawGlow();
  }

  private layout() {
    const v = this.view;
    this.world.scale.set(this.frame.s);
    this.world.position.set(0, this.frame.y);
    this.catcher.clear().rect(0, 0, this.real.w, this.real.h).fill(swatch.pink.light);
    const g = this.decor.clear();
    // The spool: one whole, the same length as a whole on the bench.
    spoolBar(g, this.x0, SPOOL_Y, 4 * UNIT, 34);
    // The bench: a plank as long as it holds, and the dashed outline of the gift's length.
    g.roundRect(this.x0 - 14, BENCH_Y + 44, CAPACITY * UNIT + 28, 22, 8)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    const end = this.x0 + this.target * UNIT;
    dashed(g, this.x0, BENCH_Y - 36, end, BENCH_Y - 36, swatch.brown.line);
    dashed(g, this.x0, BENCH_Y + 36, end, BENCH_Y + 36, swatch.brown.line);
    dashed(g, this.x0, BENCH_Y - 36, this.x0, BENCH_Y + 36, swatch.brown.line);
    g.moveTo(end, BENCH_Y - 46)
      .lineTo(end, BENCH_Y + 46)
      .stroke({ width: 6, color: swatch.brown.line });
    // Past one whole: a small `1` under the bench rail where the spool ends.
    if (this.plan.tags) {
      const one = this.x0 + 4 * UNIT;
      g.moveTo(one, BENCH_Y + 38)
        .lineTo(one, BENCH_Y + 72)
        .stroke({ width: 5, color: swatch.brown.line, cap: 'round' });
      if (!this.oneMark) {
        this.oneMark = label('1', 28);
        this.oneMark.anchor?.set(0.5, 0);
        this.world.addChildAt(this.oneMark, 1);
      }
      this.oneMark.position.set(one, BENCH_Y + 72);
    }
    if (!this.spoolLabel) {
      this.spoolLabel = label('1 whole', 30);
      this.spoolLabel.anchor?.set(0.5);
      this.world.addChildAt(this.spoolLabel, 1);
    }
    // Above the spool's middle, clear of the gift that sits at a whole's end.
    this.spoolLabel.position.set(this.x0 + 2 * UNIT, SPOOL_Y - 44);
    this.tag.position.set(Math.max(300, v.w / 2 - 120), 82);
    this.undo.position.set(v.w - 80, 82);
    this.scissors.position.set(v.w - 80, v.h - 215);
    this.bow.position.set(v.w - 80, v.h - 90);
    this.drawTag();
    // A resize while the bow ties keeps the joined ribbon and the tied gift.
    if (this.busy) return;
    this.drawGift(false);
    this.draw();
  }
  private spoolLabel: ReturnType<typeof label> | null = null;
  private oneMark: ReturnType<typeof label> | null = null;

  start() {
    this.ask();
  }

  resize(v: View) {
    this.real = v;
    this.frame = frameFor(v);
    this.view = this.frame.view;
    this.layout();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.65 + 0.35 * Math.sin(this.clock * 3);
    if (this.snipping)
      for (const [id, card] of this.trayCards)
        if (this.state.tray.find((p) => p.id === id)?.size === HALF)
          card.rotation = Math.sin(this.clock * 14) * 0.03;
  }

  /** The ghost finger: follow the hint path, pressing the scissors before a snip, and the bow when the ribbon is right. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.done) return null;
    const h = hintAction(this.state, this.target, this.plan.snip);
    const t = h && this.targetOf(h);
    return t ? { tap: { on: t } } : null;
  }

  destroy() {}
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  ctx.level === FIT_LEVEL
    ? new HowManyFit(ctx)
    : ctx.level === CASES_LEVEL
      ? new RibbonCases(ctx)
      : ctx.level === SWITCH_LEVEL
        ? new WholeSwitch(ctx)
        : ctx.level === SIXTHS_LEVEL
          ? new FiveSixths(ctx)
          : new RibbonWorkshop(ctx);
