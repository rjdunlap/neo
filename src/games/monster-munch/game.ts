import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import { symbol } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  drawPlace,
  FOOD_TINT,
  foodArt,
  Monster,
  monsterLooks,
  MOUTH_Y,
  MUNCH_PLACES,
  type MunchPlace,
} from './art';
import { BASKET_COOKIE, BOX_H, BOX_W, munchLayout, STACK_H, STACK_W } from './layout';
import {
  BOX_SIZE,
  canPack,
  lunchAnswer,
  lunchPads,
  lessonPasses,
  shareTurn,
  canCallFriend,
  friendsReady,
  munchAnswer,
  shareReturns,
  complete,
  extras,
  isEven,
  foodWord,
  FOODS,
  isTapMode,
  missing,
  munchHint,
  munchPlan,
  munchRounds,
  munchTouch,
  noFood,
  numberChoices,
  orderWords,
  overfed,
  total,
  wantsMore,
  type Food,
  type MunchQuestion,
  type MunchPlan,
  type MunchRound,
  type MunchTable,
  type Order,
} from './logic';

interface Snack {
  food: Food;
  node: Container;
  drag: DragHandle | null;
  eatenBy: Monster | null;
}

/** Seconds of a quiet table in the sharing lesson before the next monster glows and the pet asks for it. */
const LESSON_NUDGE = 6;

/** Lunch boxes: where the four cookies sit in a box (a 2 × 2 grid of places), and how big they are there. */
const BOX_SPOTS = [
  { x: -27, y: -10 },
  { x: 27, y: -10 },
  { x: -27, y: 28 },
  { x: 27, y: 28 },
];
const BOXED_COOKIE = 0.4;

/** An open lunch box with four cookie places; its lid (child `lid`) shuts across the top edge once it is packed. */
function boxArt(): Container {
  const box = new Container();
  const body = new Graphics()
    .roundRect(-BOX_W / 2, -BOX_H / 2, BOX_W, BOX_H, 14)
    .fill(wood.light)
    .stroke({ width: 5, color: wood.line });
  for (const p of BOX_SPOTS) body.circle(p.x, p.y, 19).fill({ color: wood.fill, alpha: 0.35 });
  const lid = new Graphics()
    .roundRect(-BOX_W / 2 - 4, -BOX_H / 2 - 12, BOX_W + 8, 22, 8)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
  lid.label = 'lid';
  lid.visible = false;
  box.addChild(body, lid);
  return box;
}

/** The stack of empty lunch boxes, three high. */
function stackArt(): Container {
  const c = new Container();
  for (let i = 0; i < 3; i++) {
    const b = boxArt();
    b.scale.set(1.1, 0.42);
    b.position.set((i % 2) * 6 - 3, 40 - i * 40);
    b.getChildByLabel('lid')!.visible = true;
    c.addChild(b);
  }
  c.hitArea = new Rectangle(-STACK_W / 2, -STACK_H / 2, STACK_W, STACK_H);
  return c;
}

class MonsterMunch implements Game {
  readonly plan: MunchPlan;
  readonly rounds: MunchRound[];
  readonly monsters: Monster[] = [];
  readonly snacks: Snack[] = [];
  readonly pads: { value: number; node: Container }[] = [];
  round = 0;
  wrong = 0;
  misses = 0;
  hints = 0;
  busy = false;
  /** The pads' ask, waiting behind `munch.fair` (U7 R4): said when the line ends, at her first pad tap, or by the guide. */
  private unasked: (() => void) | null = null;
  done = false;
  /**
   * Levels 3 and 7's lessons (docs/definitions/pet-lessons.md): `on` while one plays (no move is shown, nothing is counted),
   * `queued` by "Show me how", `wait` while she deals the last pass of the sharing lesson (a quiet table glows the next monster).
   */
  private readonly lesson = {
    on: false,
    queued: false,
    wait: null as { done: () => void; idle: number; glow: boolean } | null,
  };

  private readonly background = new Graphics();
  private readonly tray = new Graphics();
  private readonly sign = new Container();
  private readonly glow = new Graphics();
  /**
   * Lunch boxes (level 14): the stack of empty boxes; the cookies still in the basket, by their spot (packing takes the last
   * four); and the packed boxes, which hold their cookies as children.
   */
  private readonly stack = stackArt();
  private readonly lunch = { basket: [] as Container[], boxes: [] as Container[], gone: [] as Container[] };
  readonly bell: RoundButton;
  readonly cave: RoundButton;
  private view: View;
  private clock = 0;
  private looks: ReturnType<typeof monsterLooks> = [];
  /** Where this visit's feast happens. */
  private readonly place: MunchPlace;
  /** Big bites show cookies at this scale. */
  private get foodScale() {
    return this.plan.mode === 'big' ? 1.4 : 1;
  }
  /**
   * Big bites (level 9, lap only): a touch anywhere feeds the monster, and the cookies come to the tray one at a time,
   * each after the one before it is eaten.
   */
  get lapFeed() {
    return this.plan.mode === 'big';
  }

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = munchPlan(ctx.level);
    this.rounds = munchRounds(this.plan, ctx.rng);
    this.place = ctx.rng.pick(MUNCH_PLACES);
    this.bell = new RoundButton(symbol('bell', 0, 34), swatch.yellow, 56, () => this.ring());
    this.bell.visible =
      this.plan.mode === 'exact' ||
      this.plan.mode === 'two' ||
      this.plan.mode === 'leftover' ||
      this.plan.mode === 'friends' ||
      this.plan.mode === 'even';
    const door = new Graphics()
      .roundRect(-40, -45, 80, 95, 38)
      .fill(wood.line)
      .circle(0, -10, 18)
      .fill(swatch.green.fill)
      .circle(-6, -14, 3)
      .fill(wood.line)
      .circle(6, -14, 3)
      .fill(wood.line);
    this.cave = new RoundButton(door, swatch.purple, 60, () => this.callFriend());
    this.cave.visible = this.plan.mode === 'friends';
    ctx.stage.addChild(this.background, this.tray, this.sign, this.bell, this.cave, this.stack, this.glow);
    this.stack.visible = this.plan.mode === 'boxes';
    // Lunch boxes: the stack and the basket both pack.
    if (this.stack.visible) {
      onTap(this.stack, () => this.pack());
      onTap(this.tray, () => this.pack());
    }
    // Big bites: the whole room is the move. The tray and sign take no touches, so they fall through to it.
    if (this.lapFeed) onTap(this.background, () => this.touchFeed(), { cooldown: 300 });
  }

  get current() {
    return this.rounds[this.round];
  }

  /** The food counted or shared this round. */
  get kind(): Food {
    return this.current.kinds[0];
  }

  /** Speech slot values for this round's food: "cookies", "berries". */
  private get kindVars(): LineVars {
    return { kind: foodWord(this.kind, 2) };
  }

  start() {
    if (this.ctx.lesson && !this.ctx.demo && this.hasLesson) void this.teach();
    else this.deal();
  }

  private get hasLesson() {
    return this.plan.mode === 'each' || this.plan.mode === 'share';
  }

  private instruct(id: LineId, vars?: LineVars) {
    return this.ctx.instruct(id, vars);
  }

  /** The ask waits for `line`, unless a pad tap or the guide said it first, or the pads are gone. */
  private async askAfter(line: Promise<unknown>, ask: () => void) {
    this.unasked = ask;
    await line;
    if (this.unasked === ask) this.askNow();
  }

  /** Says the waiting ask, if any; true when it did. */
  private askNow() {
    const ask = this.unasked;
    if (!ask || this.done) return false;
    this.unasked = null;
    ask();
    return true;
  }

  /** The guide was tapped while the pads' ask waits: say that ask, not the instruction before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  // Setting up a round ------------------------------------------------------

  /** Sets up the round's table; `quiet` leaves out its instruction (a lesson is about to play on it). */
  private deal(quiet = false) {
    const r = this.current;
    const { ctx } = this;
    this.wrong = 0;
    this.asking = 'each';
    this.clear();
    if (this.plan.mode === 'boxes') return this.dealBoxes(quiet);
    const looks = (this.looks = monsterLooks(r.monsters, ctx.rng));
    for (let i = 0; i < (this.plan.mode === 'friends' ? 1 : r.monsters); i++)
      this.addMonster(looks[i], i * 0.15);
    const foods: Food[] = ctx.rng.shuffle(r.kinds.flatMap((f) => Array<Food>(r.tray[f]).fill(f)));
    const big = this.plan.mode === 'big';
    foods.forEach((food, i) => {
      const node = foodArt(food);
      node.hitArea = new Circle(0, 0, big ? 80 : 55);
      const snack: Snack = { food, node, drag: null, eatenBy: null };
      if (isTapMode(this.plan.mode)) {
        onTap(node, () => !snack.eatenBy && !this.done && this.feed(this.monsters[0], snack));
      } else {
        snack.drag = draggable(node, ctx.tw, {
          onPick: () => sfx.tick(),
          onDrop: (x, y) => this.drop(snack, x, y),
        });
      }
      node.scale.set(0);
      if (this.lapFeed && i > 0) {
        // Big bites: only the first cookie waits on the tray; each other comes after the one before it is eaten.
        node.visible = false;
        node.eventMode = 'none';
      } else
        void ctx.tw.to(
          node.scale,
          { x: this.foodScale, y: this.foodScale },
          { duration: 0.35, delay: 0.3 + i * 0.06, ease: ease.outBack },
        );
      this.snacks.push(snack);
      ctx.stage.addChild(node);
    });
    if (r.start) this.prefeed(r.start);
    this.drawSign(r.want);
    this.resize(this.view);
    this.busy = false;
    if (quiet) return;
    switch (this.plan.mode) {
      case 'tap':
        void this.instruct('munch.tap');
        break;
      case 'big':
        void this.instruct('munch.big');
        break;
      case 'eachkind':
        void this.instruct('munch.each-kind');
        break;
      case 'count':
        void this.instruct('munch.count');
        break;
      case 'each':
        void this.instruct('munch.each');
        break;
      case 'friends':
        void this.instruct('munch.friends', { n: r.want[this.kind] });
        break;
      case 'even':
        void this.instruct('munch.even', this.kindVars);
        break;
      case 'sharekind':
        void this.instruct('munch.share-kinds');
        break;
      case 'share':
        void this.instruct('munch.share', this.kindVars);
        break;
      case 'leftover':
        void this.instruct('munch.leftover', this.kindVars);
        break;
      default:
        void this.instruct('munch.want', { food: orderWords(r.want) });
    }
    this.busy = false;
  }

  /** Even it out: the round opens with each monster already holding its uneven share, nothing left on the tray. */
  private prefeed(start: number[]) {
    const waiting = this.snacks.filter((s) => !s.eatenBy);
    start.forEach((n, i) => {
      for (let k = 0; k < n; k++) {
        const snack = waiting.pop()!;
        snack.eatenBy = this.monsters[i];
        this.monsters[i].eat(snack.food);
        if (snack.drag) snack.drag.enabled = false;
        this.ctx.tw.kill(snack.node.scale);
        snack.node.visible = false;
      }
    });
  }

  private addMonster(look = monsterLooks(1, this.ctx.rng)[0], delay = 0) {
    const m = new Monster(look);
    m.showTummy = !isTapMode(this.plan.mode);
    m.grows = this.plan.mode === 'big';
    m.refresh();
    m.gape(true);
    m.alpha = 0;
    void this.ctx.tw.to(m, { alpha: 1 }, { duration: 0.4, delay });
    // At the tapping levels the big friendly monster is the easiest thing to reach, so tapping it feeds it too.
    onTap(m, () => this.touchFeed(m));
    m.hitArea = new Circle(0, -150, 140);
    this.monsters.push(m);
    this.ctx.stage.addChildAt(m, this.ctx.stage.getChildIndex(this.tray) + 1);
  }

  /** A call reserves a whole share. An insufficient call is a free, reversible experiment. */
  private callFriend() {
    if (this.busy || this.done || this.pads.length || !this.cave.visible) return;
    // The cave's lines never hold the table (U7 R4): the friend sits down, or the visitor peeks out, and input reopens
    // at once while the line plays; the visitor fades back inside when its line ends.
    if (canCallFriend(this.table())) {
      this.addMonster(this.looks[this.monsters.length]);
      this.resize(this.view);
      void this.ctx.say('munch.friend-hi');
    } else {
      const visitor = new Monster(monsterLooks(1, this.ctx.rng)[0]);
      visitor.showTummy = false;
      visitor.refresh();
      visitor.gape(true);
      visitor.scale.set(0.38);
      visitor.position.set(this.cave.x, this.cave.y - 65);
      this.ctx.stage.addChild(visitor);
      void this.ctx
        .say('munch.not-enough')
        .then(() => this.ctx.tw.to(visitor, { alpha: 0 }, { duration: 0.35 }))
        .then(() => visitor.destroy({ children: true }));
    }
    this.drawGlow();
  }

  private clear() {
    for (const s of this.snacks) {
      s.drag?.destroy();
      this.ctx.tw.kill(s.node);
      this.ctx.tw.kill(s.node.scale);
      s.node.destroy({ children: true });
    }
    this.snacks.length = 0;
    for (const m of this.monsters) {
      this.ctx.tw.kill(m);
      m.destroy({ children: true });
    }
    this.monsters.length = 0;
    this.clearPads();
    this.glow.clear();
    for (const c of [...this.lunch.basket, ...this.lunch.boxes, ...this.lunch.gone]) {
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.lunch.basket.length = this.lunch.boxes.length = this.lunch.gone.length = 0;
  }

  private drawSign(want: Order) {
    this.sign.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.sign.visible =
      !this.pads.length &&
      (this.plan.mode === 'exact' ||
        this.plan.mode === 'two' ||
        this.plan.mode === 'friends' ||
        this.plan.mode === 'boxes');
    if (!this.sign.visible) return;
    if (this.plan.mode === 'boxes') return this.drawBoxSign();
    const board = new Graphics()
      .roundRect(-12, 60, 24, 90, 6)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line })
      .roundRect(-140, -80, 280, 160, 22)
      .fill(wood.light)
      .stroke({ width: 7, color: wood.line });
    this.sign.addChild(board);
    // In FOODS order, as orderWords says them.
    const items: [number, Food][] = FOODS.filter((f) => want[f] > 0).map((f) => [want[f], f]);
    items.forEach(([n, food], i) => {
      const one = items.length === 1;
      const x = one ? 0 : -68 + i * 136;
      const y = this.plan.dots ? -22 : 0;
      const text = label(String(n), 68, wood.line);
      text.position.set(one ? -45 : x - 28, y);
      const art = foodArt(food);
      art.scale.set(one ? 0.75 : 0.5);
      art.position.set(one ? 50 : x + 30, y);
      this.sign.addChild(text, art);
    });
    if (this.plan.mode === 'friends') {
      const each = label('each', 30, wood.line);
      each.position.set(0, -108);
      this.sign.addChild(each);
    }
    if (this.plan.dots) {
      const g = new Graphics();
      const n = want[this.kind];
      for (let i = 0; i < n; i++)
        g.circle((i - (n - 1) / 2) * 34, 46, 12)
          .fill(wood.fill)
          .stroke({ width: 3, color: wood.line });
      this.sign.addChild(g);
    }
  }

  /** Lunch boxes' sign: a box with its four cookie places filled, beside a 4. */
  private drawBoxSign() {
    const board = new Graphics()
      .roundRect(-130, -72, 260, 144, 22)
      .fill(wood.light)
      .stroke({ width: 7, color: wood.line });
    const four = label(String(BOX_SIZE), 68, wood.line);
    four.position.set(-62, 0);
    const box = boxArt();
    box.position.set(50, 4);
    box.scale.set(0.9);
    for (const p of BOX_SPOTS) {
      const c = foodArt('cookie');
      c.scale.set(BOXED_COOKIE);
      c.position.set(p.x, p.y);
      box.addChild(c);
    }
    this.sign.addChild(board, four, box);
  }

  // Lunch boxes (level 14) ------------------------------------------------------

  /** The basket fills with the round's cookies; the stack waits, and the pet says four fit in a box. */
  private dealBoxes(quiet: boolean) {
    const r = this.current;
    const { ctx } = this;
    this.looks = monsterLooks(Math.max(1, r.monsters), ctx.rng);
    for (let i = 0; i < r.cookies!; i++) {
      const node = foodArt('cookie');
      node.eventMode = 'none';
      node.scale.set(0);
      void ctx.tw.to(
        node.scale,
        { x: BASKET_COOKIE, y: BASKET_COOKIE },
        { duration: 0.3, delay: 0.2 + i * 0.04, ease: ease.outBack },
      );
      this.lunch.basket.push(node);
      ctx.stage.addChild(node);
    }
    this.stack.alpha = 1;
    this.drawSign(r.want);
    this.resize(this.view);
    this.busy = false;
    if (!quiet) void this.instruct('munchbox.lunch');
  }

  /** "1 cookie", "3 cookies": what is left in the basket. */
  private get leftWords() {
    return orderWords({ ...noFood(), cookie: this.lunch.basket.length });
  }

  /** A tap on the stack or the basket: the stack lifts at once; a box is packed if four cookies wait. Never a miss. */
  private pack() {
    if (this.plan.mode !== 'boxes' || this.done || this.lesson.on) return;
    this.ctx.tw.kill(this.stack.scale);
    this.stack.scale.set(1.08);
    void this.ctx.tw.to(this.stack.scale, { x: 1, y: 1 }, { duration: 0.2 });
    // Taps while a box is packing (or an answer plays) are ignored, never missed.
    if (this.busy) return;
    if (!canPack(this.table())) {
      void this.ctx.say('munchbox.short', { left: this.leftWords });
      return;
    }
    void this.packBox();
  }

  /**
   * An open box slides out to the next place in the row, the last four cookies hop in one after another, and the lid shuts.
   * Timing runs on `tw.wait`, so a resize that settles the box never strands the round.
   */
  private async packBox() {
    const { ctx } = this;
    this.busy = true;
    const box = this.slideBox();
    await ctx.tw.wait(0.35);
    await this.fillBox(box, BOX_SIZE);
    const n = this.lunch.boxes.length;
    if (canPack(this.table())) {
      void ctx.say('munchbox.box', { n });
      this.busy = false;
      return;
    }
    // Packing ends by itself: the stack dims, the leftover stays in the basket, and the pads come at once (U7 R4); the
    // question waits for the box count and the short line.
    this.stack.alpha = 0.45;
    const left = { left: this.leftWords };
    const line = ctx.say('munchbox.box', { n }).then(() => ctx.say('munchbox.short', left));
    const r = this.current;
    this.asking = r.question!;
    this.showPads(lunchAnswer(r.cookies!, r.question!), lunchPads(r.cookies!, ctx.rng));
    this.busy = false;
    const ask =
      r.question === 'pet' ? 'munchbox.pet' : r.question === 'need' ? 'munchbox.need' : 'munchbox.full';
    void this.askAfter(line, () => void this.instruct(ask));
  }

  /** A new open box slides from the stack to the next place in the packed row. */
  private slideBox(): Container {
    const box = boxArt();
    const slot = this.munchLayout().boxes!.row[this.lunch.boxes.length];
    box.position.copyFrom(this.stack.position);
    box.scale.set(0.6);
    this.lunch.boxes.push(box);
    this.ctx.stage.addChild(box);
    sfx.pop(5);
    void this.ctx.tw.to(box, { x: slot.x, y: slot.y }, { duration: 0.35, ease: ease.outQuad });
    void this.ctx.tw.to(box.scale, { x: 1, y: 1 }, { duration: 0.35 });
    return box;
  }

  /** The last `n` cookies in the basket hop into `box` one after another, then its lid shuts. */
  private async fillBox(box: Container, n: number) {
    const { ctx } = this;
    for (let k = 0; k < n; k++) {
      const c = this.lunch.basket.pop();
      if (!c) break;
      ctx.tw.kill(c.scale);
      c.position.set(c.x - box.x, c.y - box.y);
      box.addChild(c);
      sfx.pop(6 + k);
      void ctx.tw.to(c, BOX_SPOTS[k], { duration: 0.22, ease: ease.outQuad });
      void ctx.tw.to(c.scale, { x: BOXED_COOKIE, y: BOXED_COOKIE }, { duration: 0.22 });
      await ctx.tw.wait(0.26);
    }
    const lid = box.getChildByLabel('lid')!;
    lid.visible = true;
    lid.scale.set(1, 0);
    sfx.tick();
    void ctx.tw.to(lid.scale, { y: 1 }, { duration: 0.18, ease: ease.outBack });
    await ctx.tw.wait(0.2);
  }

  /** A quick swell and back: the leftover cookies wobble, or the packed boxes pulse. */
  private pulse(nodes: Container[], rest: number) {
    nodes.forEach((n, i) => {
      this.ctx.tw.kill(n.scale);
      void this.ctx.tw
        .to(n.scale, { x: rest * 1.25, y: rest * 1.25 }, { duration: 0.15, delay: i * 0.05 })
        .then(() => this.ctx.tw.to(n.scale, { x: rest, y: rest }, { duration: 0.2 }));
    });
  }

  /** A pad at Lunch boxes: a wrong one names the reading she picked and shows what it would mean; the question stays open. */
  private pickLunch(value: number, answer: number) {
    const r = this.current;
    const q = r.question!;
    const left = { left: this.leftWords };
    if (value !== answer) {
      if (q === 'pet') {
        this.pulse(this.lunch.basket, BASKET_COOKIE);
        void this.mistake(null, 'munchbox.count-left');
      } else if (value === r.left) {
        this.pulse(this.lunch.boxes, 1);
        void this.mistake(null, 'munchbox.count-boxes', { n: value });
      } else {
        this.pulse(this.lunch.basket, BASKET_COOKIE);
        void this.mistake(
          null,
          q === 'need' ? 'munchbox.left-out' : 'munchbox.not-full',
          q === 'need' ? { n: value, ...left } : left,
        );
      }
      return;
    }
    sfx.bell(5 + answer, 0.3);
    void this.answerLunch(q, answer);
  }

  /** The right reading, shown: the leftover goes to the pet, into one more box, or stays while friends take the full boxes. */
  private async answerLunch(q: 'pet' | 'need' | 'full', n: number) {
    const { ctx } = this;
    this.busy = true;
    if (q === 'pet') {
      const to = { x: 90, y: this.view.h - 100 };
      const leftovers = this.lunch.basket.splice(0);
      this.lunch.gone.push(...leftovers);
      leftovers.forEach((c, i) => {
        void ctx.tw.to(c, to, { duration: 0.35, delay: i * 0.12, ease: ease.inQuad });
        void ctx.tw.to(c.scale, { x: 0.2, y: 0.2 }, { duration: 0.35, delay: i * 0.12 });
      });
      sfx.munch();
      await ctx.tw.wait(0.4 + leftovers.length * 0.12);
      leftovers.forEach((c) => (c.visible = false));
      return this.roundWon('munch.left-yes', { n }, 0.2);
    }
    if (q === 'need') {
      const box = this.slideBox();
      await ctx.tw.wait(0.35);
      await this.fillBox(box, this.lunch.basket.length);
      return this.roundWon('munchbox.need-yes', { n }, 0.3);
    }
    // One friend to each full box; the leftover cookies roll back into the basket.
    for (let i = 0; i < n; i++) this.addMonster(this.looks[i], i * 0.15);
    this.resize(this.view);
    this.pulse(this.lunch.basket, BASKET_COOKIE);
    void ctx.say('munch.friend-hi');
    await ctx.tw.wait(0.6 + n * 0.15);
    return this.roundWon('munchbox.full-yes', { n }, 0.2);
  }

  private munchLayout() {
    return munchLayout(this.view, {
      mode: this.plan.mode,
      monsters: this.monsters.length,
      // After the last round `round` runs past the end; the last basket keeps its shape.
      snacks:
        this.plan.mode === 'boxes'
          ? (this.rounds[Math.min(this.round, this.rounds.length - 1)].cookies ?? 0)
          : this.snacks.length,
      pads: this.pads.length,
      lapFeed: this.lapFeed,
    });
  }

  // Feeding -------------------------------------------------------------------

  private drop(snack: Snack, x: number, y: number): boolean {
    if (this.busy || this.done) return false;
    const targets = this.monsters.filter((m) => m.covers(x, y));
    if (this.plan.mode === 'friends')
      targets.sort(
        (a, b) =>
          Math.hypot(a.mouthPoint().x - x, a.mouthPoint().y - y) -
          Math.hypot(b.mouthPoint().x - x, b.mouthPoint().y - y),
      );
    let monster = targets[0];
    // A plain tap on a cookie feeds it too while counting along.
    const home = snack.drag!.home;
    if (!monster && this.plan.mode === 'count' && Math.hypot(x - home.x, y - home.y) < 60)
      monster = this.monsters[0];
    if (!monster) {
      // Dropped short: not a miss, but the nearest monster leans towards it, wondering.
      const near = this.monsters.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      near.lean(x);
      void this.ctx.say('munch.hm');
      return false;
    }
    if (this.lesson.wait) return this.lessonDrop(monster, snack);
    const r = this.current;
    if (this.plan.mode === 'each' && monster.count(this.kind) >= r.want[this.kind]) {
      void this.mistake(monster, 'munch.had');
      return false;
    }
    if (this.plan.mode === 'eachkind' && !wantsMore(r.want, this.have(monster), snack.food)) {
      void this.mistake(monster, 'munch.had-food');
      return false;
    }
    if (this.plan.mode === 'friends' && !wantsMore(r.want, this.have(monster), snack.food)) {
      void this.mistake(monster, 'munch.enough', { kind: foodWord(snack.food, 2) });
      return false;
    }
    if (
      (this.plan.mode === 'exact' || this.plan.mode === 'two') &&
      !this.plan.overfeed &&
      !wantsMore(r.want, this.have(monster), snack.food)
    ) {
      void this.mistake(monster, 'munch.enough', { kind: foodWord(snack.food, 2) });
      return false;
    }
    this.feed(monster, snack);
    return true;
  }

  private have(m: Monster): Order {
    const o = noFood();
    for (const f of FOODS) o[f] = m.count(f);
    return o;
  }

  /** A tap on the monster (or, at big bites, anywhere) feeds it the next food; with nothing to feed it beams and giggles. */
  private touchFeed(m: Monster | undefined = this.monsters[0]) {
    if (!m) return;
    if (this.plan.mode === 'even') return this.takeOut(m);
    const next =
      isTapMode(this.plan.mode) && !this.busy && !this.done ? this.snacks.find((s) => !s.eatenBy) : undefined;
    if (next) this.feed(m, next);
    else {
      m.beam(0.6);
      sfx.giggle();
    }
  }

  /** Even it out: a tap on a monster takes one food out of its tummy onto the tray, to give to another. Free, never a miss. */
  private takeOut(m: Monster) {
    if (this.busy || this.done || this.pads.length) return;
    const n = m.count(this.kind);
    if (n === 0) {
      m.beam(0.6);
      sfx.giggle();
      return;
    }
    this.returnFood(m, this.kind, 1);
    sfx.pop(5);
    void this.ctx.say('count', { n: n - 1 });
    this.drawGlow();
  }

  /** Big bites: the next cookie pops onto the tray. */
  private bringNext() {
    const next = this.snacks.find((s) => !s.eatenBy);
    if (!next || next.node.visible) return;
    next.node.visible = true;
    next.node.eventMode = 'static';
    sfx.pop(9);
    void this.ctx.tw.to(
      next.node.scale,
      { x: this.foodScale, y: this.foodScale },
      { duration: 0.25, ease: ease.outBack },
    );
  }

  private feed(monster: Monster, snack: Snack) {
    const { ctx } = this;
    snack.eatenBy = monster;
    if (snack.drag) snack.drag.enabled = false;
    monster.eat(snack.food);
    const mouth = monster.mouthPoint();
    ctx.tw.kill(snack.node);
    void ctx.tw.to(snack.node, { x: mouth.x, y: mouth.y }, { duration: 0.22, ease: ease.inQuad });
    void ctx.tw.to(snack.node.scale, { x: 0.3, y: 0.3 }, { duration: 0.22 }).then(() => {
      snack.node.visible = false;
    });
    sfx.munch();
    void ctx.tw.wait(0.22).then(() => sfx.munch());
    ctx.particles.burst(mouth.x, mouth.y, {
      colors: [FOOD_TINT[snack.food]],
      count: 6,
      speed: [80, 180],
      gravity: 500,
      size: [0.25, 0.4],
    });
    const left = this.snacks.filter((s) => !s.eatenBy).length;
    if (this.lapFeed) this.bringNext();
    // A lesson's bite is only a bite: the round's rules are not asked.
    if (this.lesson.on) return;
    switch (this.plan.mode) {
      case 'tap':
      case 'big':
      case 'count':
        void ctx.say('count', { n: monster.eaten.length });
        if (left === 0) void this.roundWon('munch.burp', {}, 1);
        break;
      case 'each':
      case 'eachkind':
        monster.gape(false);
        monster.beam();
        if (this.monsters.every((m) => complete(this.current.want, this.have(m))))
          void this.roundWon('munch.everyone');
        else void ctx.say('munch.thanks');
        break;
      case 'sharekind':
      case 'share':
        if (left === 0) void this.checkShare();
        break;
      case 'friends':
      case 'leftover':
        monster.beam();
        break;
      case 'even':
        monster.beam();
        void ctx.say('count', { n: monster.count(snack.food) });
        break;
      default: {
        // Exact and two: count each food of its kind, so the last number said is how many.
        const n = monster.count(snack.food);
        void ctx.say('munch.bite', { food: orderWords({ ...noFood(), [snack.food]: n }) });
        break;
      }
    }
    this.drawGlow();
  }

  /** A boing and a line; the second in a round adds the glow and a line naming what glows. Resolves when the speech ends. */
  private mistake(monster: Monster | null, id: LineId, vars?: LineVars): Promise<void> {
    this.misses++;
    this.wrong++;
    monster?.refuse();
    sfx.boing();
    let said = this.ctx.say(id, vars);
    if (this.wrong === 2) {
      this.hints++;
      const hint = munchHint(this.plan, this.table());
      // Lunch boxes' packing glow is never reached by a miss (a pack is never wrong), so it has no line.
      if (hint && hint !== 'pack') said = said.then(() => this.ctx.say(`munch.hint.${hint}`));
    }
    this.drawGlow();
    return said;
  }

  /** The bell: "I think that's what you asked for." */
  private ring() {
    if (this.busy || this.done || !this.bell.visible) return;
    if (this.pads.length) return;
    if (this.plan.mode === 'friends') return void this.checkFriends();
    if (this.plan.mode === 'leftover') return void this.checkLeftover();
    if (this.plan.mode === 'even') return void this.checkEven();
    const r = this.current;
    const have = this.have(this.monsters[0]);
    const extra = overfed(r.want, have);
    if (this.plan.overfeed && total(extra) > 0) return void this.handBack(extra);
    if (complete(r.want, have)) void this.roundWon('munch.right', { food: orderWords(r.want) });
    else
      void this.mistake(null, 'munch.need', {
        have: orderWords(have),
        food: orderWords(missing(r.want, have), true),
      });
  }

  /** Level 5: more than the order is not a miss; the monster hands the extras back and she rings again. */
  private handBack(extra: Order) {
    const m = this.monsters[0];
    void this.ctx.say('munch.hand-back', { food: orderWords(extra) });
    for (const f of FOODS) this.returnFood(m, f, extra[f]);
    sfx.pop(5);
    this.drawGlow();
  }

  // Sharing -------------------------------------------------------------------

  private async checkShare() {
    // Let the last bite go down before judging.
    this.busy = true;
    await this.ctx.tw.wait(0.7);
    const r = this.current;
    const back = shareReturns(
      r.want,
      this.monsters.map((m) => this.have(m)),
    );
    if (back.every((o) => FOODS.every((f) => o[f] === 0))) {
      this.monsters.forEach((m) => m.beam(2));
      sfx.sparkle();
      // Her fair share's confirmation never holds the pads (U7 R4): they appear with it, and their ask waits for it.
      const line = this.ctx.say('munch.fair');
      this.asking = 'each';
      this.showPads(r.want[this.kind]);
      this.busy = false;
      void this.askAfter(line, () => void this.instruct('munch.each-how', this.kindVars));
      return;
    }
    void this.mistake(
      null,
      this.plan.mode === 'sharekind' ? 'munch.unfair-kinds' : 'munch.unfair',
      this.kindVars,
    );
    for (const [i, m] of this.monsters.entries()) {
      for (const f of FOODS) this.returnFood(m, f, back[i][f]);
    }
    this.busy = false;
    this.drawGlow();
  }

  private returnFood(m: Monster, food: Food, n: number) {
    for (let k = 0; k < n; k++) {
      m.giveBack(food);
      const snack = this.snacks.filter((s) => s.eatenBy === m && s.food === food).at(-1)!;
      snack.eatenBy = null;
      snack.drag!.enabled = true;
      snack.node.visible = true;
      snack.node.scale.set(1);
      const mouth = m.mouthPoint();
      snack.node.position.set(mouth.x, mouth.y);
      void this.ctx.tw.wait(0.3 + k * 0.15).then(() => snack.drag!.floatHome());
    }
  }

  private async checkFriends() {
    this.busy = true;
    if (!friendsReady(this.table())) {
      await this.mistake(null, 'munch.friends-more', { n: this.current.want[this.kind] });
      this.busy = false;
      return;
    }
    this.monsters.forEach((m) => m.beam(2));
    sfx.sparkle();
    this.asking = 'friends';
    this.showPads(this.monsters.length);
    void this.instruct('munch.friends-how');
    this.busy = false;
  }

  /** What the pads are asking on leftover levels: first how many each, then how many are left. */
  asking: MunchQuestion = 'each';

  /**
   * The bell on leftover levels: fair is everyone the same with fewer foods left than monsters.
   * Uneven shares give the extras back; an even share with enough left for another round is a nudge to keep going.
   */
  private async checkLeftover() {
    this.busy = true;
    const r = this.current;
    const counts = this.monsters.map((m) => m.count(this.kind));
    const left = this.snacks.filter((s) => !s.eatenBy).length;
    const even = counts.every((c) => c === counts[0]);
    if (even && left < this.monsters.length) {
      this.monsters.forEach((m) => m.beam(2));
      sfx.sparkle();
      // Her fair share's confirmation never holds the pads (U7 R4): they appear with it, and their ask waits for it.
      const line = this.ctx.say('munch.fair');
      this.asking = 'each';
      this.showPads(r.want[this.kind]);
      this.busy = false;
      void this.askAfter(line, () => void this.instruct('munch.each-how', this.kindVars));
      return;
    }
    if (even) {
      void this.mistake(null, 'munch.more', this.kindVars);
      this.busy = false;
      return;
    }
    void this.mistake(null, 'munch.unfair', this.kindVars);
    const back = extras(counts, Math.min(...counts));
    this.monsters.forEach((m, i) => {
      for (let k = 0; k < back[i]; k++) {
        m.giveBack(this.kind);
        const snack = this.snacks.filter((s) => s.eatenBy === m).at(-1)!;
        snack.eatenBy = null;
        snack.drag!.enabled = true;
        snack.node.visible = true;
        snack.node.scale.set(1);
        const mouth = m.mouthPoint();
        snack.node.position.set(mouth.x, mouth.y);
        void this.ctx.tw.wait(0.3 + k * 0.15).then(() => snack.drag!.floatHome());
      }
    });
    this.busy = false;
    this.drawGlow();
  }

  /** The bell at Even it out: every monster holds the same, and nothing waits on the tray. */
  private checkEven() {
    const r = this.current;
    const counts = this.monsters.map((m) => m.count(this.kind));
    if (isEven(counts) && counts[0] === r.want[this.kind]) {
      this.monsters.forEach((m) => m.beam(2));
      sfx.sparkle();
      const line = this.ctx.say('munch.fair');
      this.asking = 'each';
      this.showPads(r.want[this.kind]);
      void this.askAfter(line, () => void this.instruct('munch.each-how', this.kindVars));
      return;
    }
    void this.mistake(null, 'munch.even-no');
  }

  private showPads(answer: number, values = numberChoices(answer, this.ctx.rng)) {
    this.clearPads();
    this.sign.visible = false;
    for (const value of values) {
      const node = new Container();
      node.addChild(
        new Graphics()
          .circle(0, 6, 62)
          .fill({ color: swatch.blue.line, alpha: 0.25 })
          .circle(0, 0, 62)
          .fill(swatch.white.fill)
          .stroke({ width: 7, color: swatch.blue.fill }),
        label(String(value), 64, swatch.blue.line),
      );
      onTap(node, () => this.pick(value, answer), { radius: 70 });
      node.scale.set(0);
      void this.ctx.tw.to(
        node.scale,
        { x: 1, y: 1 },
        { duration: 0.35, delay: this.pads.length * 0.08, ease: ease.outBack },
      );
      this.pads.push({ value, node });
      this.ctx.stage.addChild(node);
    }
    this.wrong = 0;
    this.resize(this.view);
  }

  private clearPads() {
    for (const p of this.pads) {
      this.ctx.tw.kill(p.node.scale);
      p.node.destroy({ children: true });
    }
    this.pads.length = 0;
  }

  private pick(value: number, answer: number) {
    if (this.busy || this.done) return;
    this.askNow();
    if (this.plan.mode === 'boxes') return this.pickLunch(value, answer);
    if (value !== answer) {
      const left = this.asking === 'left';
      const id = this.asking === 'friends' ? 'munch.friends-no' : left ? 'munch.left-no' : 'munch.each-no';
      void this.countAlong(this.mistake(null, id, this.questionVars), left);
      return;
    }
    sfx.bell(5 + answer, 0.3);
    if (this.plan.mode === 'sharekind' && this.asking === 'each') {
      this.asking = 'second';
      this.showPads(this.current.want[this.current.kinds[1]]);
      void this.instruct('munch.each-how', this.questionVars);
      return;
    }
    if ((this.plan.mode === 'leftover' || this.plan.mode === 'friends') && this.asking !== 'left') {
      // Then count the food still visible on the tray.
      this.asking = 'left';
      void this.ctx.say(this.plan.mode === 'friends' ? 'munch.friends-yes' : 'munch.each-yes', { n: answer });
      const left = this.current.left!;
      this.showPads(left);
      void this.instruct('munch.left-how', this.kindVars);
      return;
    }
    if (this.plan.mode === 'friends') {
      void this.roundWon('munch.friends-left-yes', { n: answer });
      return;
    }
    if (this.plan.mode === 'leftover') {
      this.ctx.pet.cheer();
      void this.roundWon('munch.left-yes', { n: answer });
      return;
    }
    void this.roundWon('munch.each-yes', { n: answer });
  }

  /**
   * After a wrong number: count one monster's tummy together, each icon ringed as it is said (or, for the leftovers, the
   * foods still on the tray), then she tries again.
   */
  private async countAlong(said: Promise<void>, leftovers: boolean) {
    this.busy = true;
    await said;
    if (leftovers) {
      const waiting = this.snacks.filter((s) => !s.eatenBy);
      if (!waiting.length) await this.ctx.say('count', { n: 0 });
      for (let i = 0; i < waiting.length; i++) {
        const node = waiting[i].node;
        void this.ctx.tw
          .to(node.scale, { x: 1.25, y: 1.25 }, { duration: 0.15 })
          .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2 }));
        await this.ctx.say('count', { n: i + 1 });
      }
    } else if (this.asking === 'friends') {
      for (const [i, m] of this.monsters.entries()) {
        m.beam(1);
        await this.ctx.say('count', { n: i + 1 });
      }
    } else {
      const m = this.monsters[0];
      const food = this.current.kinds[this.asking === 'second' ? 1 : 0];
      const indices = m.eaten.flatMap((f, i) => (f === food ? [i] : []));
      for (const [i, index] of indices.entries()) {
        m.light(index);
        await this.ctx.say('count', { n: i + 1 });
      }
      m.light(-1);
    }
    this.busy = false;
  }

  private get questionVars(): LineVars {
    return { kind: foodWord(this.current.kinds[this.asking === 'second' ? 1 : 0], 2) };
  }

  // Lessons (levels 3 and 7) -----------------------------------------------------

  /** The pause sheet's "Show me how": as soon as the table is waiting for her; the round's table is dealt again after it. */
  showLesson() {
    if (this.done || this.lesson.on || this.lesson.queued || !this.hasLesson) return;
    this.lesson.queued = true;
    void this.whenFree().then(() => {
      if (!this.done && this.lesson.queued) void this.teach();
    });
  }

  private async whenFree() {
    while (this.busy) await this.ctx.tw.wait(0.2);
  }

  /**
   * The pet steps forward and plays on the round's own table, then the table is dealt again for her. Level 3 (toddler, show):
   * it gives each monster one cookie ("One for you, one for you!"), and they beam. Level 7 (share): pre-K (guided) watches the
   * pet deal round and round, one for each monster, then deals the last round herself; school (explain) first hears why
   * dealing round and round is fair, deals the last round after the pet, and hears it as a sum (six shared by two is three
   * each). Nothing in it is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    this.clearPads();
    this.unasked = null;
    this.deal(true);
    this.busy = true;
    await this.ctx.tw.wait(0.8);
    await this.ctx.teach?.(true);
    if (this.plan.mode === 'each') await this.teachEach();
    else await this.teachShare(lessonStyle(this.ctx.band) === 'explain');
    await this.ctx.teach?.(false);
    lesson.on = false;
    this.deal();
  }

  /** One cookie for each monster: the pet feeds them in turn while it says so. */
  private async teachEach() {
    const said = this.ctx.say('munchlesson.each');
    for (const m of this.monsters) {
      this.petFeed(m);
      m.beam();
      await this.ctx.tw.wait(0.7);
    }
    await said;
    sfx.sparkle();
    await this.ctx.say('munchlesson.everyone');
  }

  private async teachShare(explain: boolean) {
    const r = this.current;
    const each = r.want[this.kind];
    const vars = {
      n: each,
      total: each * this.monsters.length,
      m: this.monsters.length,
      kind: foodWord(this.kind, 2),
    };
    await this.ctx.say(explain ? 'munchlesson.think' : 'munchlesson.watch');
    for (let pass = 0; pass < lessonPasses(each); pass++) {
      if (pass > 0) await this.ctx.say('munchlesson.again');
      for (let k = 0; k < this.monsters.length; k++) {
        this.petFeed(this.monsters[shareTurn(this.fedCounts())]);
        await this.ctx.tw.wait(0.6);
      }
    }
    await new Promise<void>((done) => {
      this.lesson.wait = { done, idle: 0, glow: false };
      this.busy = false;
      void this.instruct(explain ? 'munchlesson.faded' : 'munchlesson.together');
    });
    this.lesson.wait = null;
    this.busy = true;
    this.glow.clear();
    await this.ctx.tw.wait(0.6);
    this.monsters.forEach((m) => m.beam(2));
    sfx.sparkle();
    this.ctx.pet.cheer();
    await this.ctx.say('munchlesson.fair', vars);
    if (explain) await this.ctx.say('munchlesson.why', vars);
    await this.ctx.say('munchlesson.you');
  }

  private fedCounts() {
    return this.monsters.map((m) => m.count(this.kind));
  }

  /** The pet gives the next food on the tray to a monster. */
  private petFeed(m: Monster) {
    const snack = this.snacks.find((s) => !s.eatenBy);
    if (snack) this.feed(m, snack);
  }

  /** Her food in the sharing lesson: a monster with the fewest takes it; one with more says to give it to another. Never a miss. */
  private lessonDrop(monster: Monster, snack: Snack): boolean {
    const w = this.lesson.wait!;
    w.idle = 0;
    w.glow = false;
    this.glow.clear();
    const fed = this.fedCounts();
    if (monster.count(this.kind) > Math.min(...fed)) {
      monster.lean(this.monsters[shareTurn(fed)].x);
      void this.ctx.say('munchlesson.fewer');
      return false;
    }
    this.feed(monster, snack);
    monster.beam();
    if (!this.snacks.some((s) => !s.eatenBy)) {
      this.busy = true;
      w.done();
    }
    return true;
  }

  /** A quiet table while she shares: the monster whose turn it is glows and the pet asks for it. Never counted. */
  private nudgeLesson(dt: number) {
    const w = this.lesson.wait;
    if (!w || this.busy) return;
    if (w.glow) {
      const m = this.monsters[shareTurn(this.fedCounts())];
      const p = m.mouthPoint();
      this.glow
        .clear()
        .circle(p.x, p.y + 30 * m.scale.y, 150 * m.scale.x)
        .stroke({ width: 8, color: swatch.yellow.line });
    }
    w.idle += dt;
    if (w.idle < LESSON_NUDGE) return;
    w.idle = 0;
    w.glow = true;
    void this.ctx.say('munchlesson.nudge');
  }

  // Rounds --------------------------------------------------------------------

  private async roundWon(id: LineId, vars: LineVars = {}, delay = 0.5) {
    this.busy = true;
    this.wrong = 0;
    this.glow.clear();
    await this.ctx.tw.wait(delay);
    this.monsters.forEach((m, i) => void this.ctx.tw.wait(i * 0.25).then(() => m.burp()));
    sfx.burp();
    this.ctx.pet.cheer();
    await this.ctx.say(id, vars);
    await this.ctx.tw.wait(0.6);
    this.round++;
    if (this.round < this.rounds.length) {
      this.deal();
      return;
    }
    this.done = true;
    void this.ctx.say('munch.done');
    await this.ctx.tw.wait(1);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // Layout --------------------------------------------------------------------

  resize(v: View) {
    this.view = v;
    const lay = this.munchLayout();
    drawPlace(this.background, this.place, v.w, v.h);
    this.tray
      .clear()
      .roundRect(lay.tray.x, lay.tray.y, lay.tray.w, lay.tray.h, 32)
      .fill({ color: wood.light, alpha: 0.85 })
      .stroke({ width: 5, color: wood.fill });

    this.monsters.forEach((m, i) => {
      m.scale.set(lay.scale);
      m.position.set(lay.monsterX[i], lay.baseline);
    });

    this.snacks.forEach((s, i) => {
      const { x, y } = lay.snacks[i];
      if (s.drag) s.drag.home = { x, y };
      if (!s.eatenBy && !s.drag?.dragging) {
        this.ctx.tw.kill(s.node);
        s.node.position.set(x, y);
      }
    });

    this.sign.position.set(lay.sign.x, lay.sign.y);
    this.bell.position.set(lay.bell.x, lay.bell.y);
    this.cave.position.set(lay.cave.x, lay.cave.y);
    this.pads.forEach((p, i) => p.node.position.set(lay.pads[i].x, lay.pads[i].y));
    if (lay.boxes) {
      this.stack.position.set(lay.boxes.stack.x, lay.boxes.stack.y);
      this.lunch.basket.forEach((c, i) => c.position.set(lay.boxes!.cookies[i].x, lay.boxes!.cookies[i].y));
      this.lunch.boxes.forEach((b, i) => {
        this.ctx.tw.kill(b);
        b.position.set(lay.boxes!.row[i].x, lay.boxes!.row[i].y);
      });
    }
    this.drawGlow();
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (this.wrong < 2 || this.done) return;
    const ring = (x: number, y: number, r: number) =>
      g.circle(x, y, r).stroke({ width: 8, color: swatch.yellow.line });
    const r = this.current;
    switch (munchHint(this.plan, this.table())) {
      case 'pad': {
        const want = munchAnswer(this.table());
        const p = this.pads.find((p) => p.value === want);
        if (p) ring(p.node.x, p.node.y, 76);
        return;
      }
      case 'call':
        ring(this.cave.x, this.cave.y, 76);
        return;
      case 'pack':
        ring(this.stack.x, this.stack.y, 90);
        return;
      case 'bell':
        ring(this.bell.x, this.bell.y, 74);
        return;
      case 'food': {
        const need = missing(r.want, this.have(this.monsters[0]));
        const s = this.snacks.find((s) => !s.eatenBy && need[s.food] > 0);
        if (s?.drag) ring(s.drag.home.x, s.drag.home.y, 62);
        return;
      }
      case 'monster':
        // The monsters who still need some.
        for (const m of this.monsters.filter((m) => !complete(r.want, this.have(m)))) {
          const p = m.mouthPoint();
          ring(p.x, p.y + 30 * m.scale.y, 150 * m.scale.x);
        }
        return;
    }
  }

  /** The table as the rules see it, for the ghost finger and the glow. */
  private table(): MunchTable {
    const r = this.current;
    return {
      want: r.want,
      kinds: r.kinds,
      left: r.left,
      snacks: this.snacks.map((s) => ({ food: s.food, eaten: !!s.eatenBy })),
      fed: this.monsters.map((m) => this.have(m)),
      pads: this.pads.map((p) => p.value),
      asking: this.asking,
      packed: this.lunch.boxes.length,
      basket: this.lunch.basket.length,
    };
  }

  update(dt: number) {
    this.clock += dt;
    this.monsters.forEach((m) => m.update(dt));
    this.glow.alpha = 0.65 + 0.35 * Math.sin(this.clock * 4);
    this.nudgeLesson(dt);
  }

  /** The ghost finger: tap or carry the foods the sign asks for, ring the bell, and tap the number that is right. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.done || this.lesson.on) return null;
    if (!this.monsters.length && this.plan.mode !== 'boxes') return null;
    // Wait for the foods and the answer pads to finish popping in.
    if (
      this.snacks.some((s) => !s.eatenBy && s.node.visible && s.node.scale.x < 0.95) ||
      this.lunch.basket.some((c) => c.scale.x < BASKET_COOKIE * 0.95) ||
      this.pads.some((p) => p.node.scale.x < 0.95)
    )
      return null;
    const move = munchTouch(this.plan, this.table());
    if (!move) return null;
    if (move === 'call') return { tap: { on: this.cave } };
    if (move === 'pack') return { tap: { on: this.stack }, pause: 0.3 };
    if (typeof move === 'object' && 'take' in move)
      return { tap: { on: this.monsters[move.take], x: 0, y: MOUTH_Y }, pause: 0.5 };
    if (move === 'bell') return { tap: { on: this.bell } };
    if ('pad' in move) return { tap: { on: this.pads.find((p) => p.value === move.pad)!.node } };
    if ('tap' in move) return { tap: { on: this.snacks[move.tap].node }, pause: 0.25 };
    // Dropped on the monster's mouth, which is well inside the area that counts.
    return {
      drag: { on: this.snacks[move.give].node },
      to: { on: this.monsters[move.to], x: 0, y: MOUTH_Y },
      pause: 0.2,
    };
  }

  destroy() {
    this.snacks.forEach((s) => s.drag?.destroy());
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new MonsterMunch(ctx);
