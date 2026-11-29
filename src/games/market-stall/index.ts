import { Circle, Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { prop, type PropKind } from '../../art/props';
import { Backdrop } from '../../art/scenery';
import { lessonStyle } from '../../app/lesson';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import { tile, WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  LEVELS,
  CARD_HIT,
  COIN_R,
  matCoinScale,
  matSlot,
  TAG,
  tagMarks,
  countOn,
  purseCards,
  purseMiss,
  stallFor,
  stallLayout,
  MAT_BOX,
  purseFor,
  goodPlacement,
  type StallId,
  PLANS,
  hasPips,
  coinWord,
  pipCount,
  ENTRY_LEVELS,
  PIP_NUMERAL,
  pips,
  teachLine,
  coinToName,
  countsUp,
  showsTotal,
  totalShown,
  TOTAL_SLATE,
  countUpSaid,
  tenStrip,
  stripLayout,
  paidCoins,
  paidFor,
  countUpHint,
  hintCountsUp,
  missKind,
  hintCharge,
  stickerGood,
  anotherWay,
  fewest,
  makeOrders,
  paymentFor,
  oddPayTouch,
  payTouch,
  planFor,
  sameWay,
  sum,
  target,
  usesFewestCoins,
  affordHint,
  affordSlot,
  chooseTap,
  GOOD_HIT,
  shelfX,
  spendBell,
  spendHint,
  compareDots,
  dearer,
  moreShelfX,
  moreTap,
  pairArticles,
  type AffordOrder,
  type Order,
  type ShopPlan,
  coinSentence,
  coinThatFits,
  LESSON_LEVELS,
  MONEY_LESSONS,
  countUpText,
  countUpWords,
  MORE_BUTTON,
  moreButtonAt,
  sellJudge,
  type SellOrder,
} from './logic';
import { ShelfRound } from './shelf';
import { TradeCounter } from './trade-counter';
import { tradeButtons, tradeLayout, TRADE_MAT } from './trade-logic';

const GOODS: { kind: PropKind; color: ColorName; name: string }[] = [
  { kind: 'apple', color: 'red', name: 'apple' },
  { kind: 'orange', color: 'orange', name: 'orange' },
  { kind: 'lemon', color: 'yellow', name: 'lemon' },
  { kind: 'pear', color: 'green', name: 'pear' },
  { kind: 'grapes', color: 'purple', name: 'bunch of grapes' },
  { kind: 'blueberries', color: 'blue', name: 'box of blueberries' },
];

/** Round-only scenery and stock; GOODS above remains the six-fruit sticker recipe. */
export const STALLS = {
  fruit: { awning: 'red', keeper: 'pig', goods: GOODS },
  flower: {
    awning: 'purple',
    keeper: 'cat',
    goods: [
      { kind: 'flower', color: 'pink', name: 'pink flower' },
      { kind: 'flower', color: 'yellow', name: 'yellow flower' },
      { kind: 'flower', color: 'purple', name: 'purple flower' },
      { kind: 'flower', color: 'blue', name: 'blue flower' },
    ],
  },
  balloon: {
    awning: 'teal',
    keeper: 'bear',
    goods: [
      { kind: 'balloon', color: 'red', name: 'red balloon' },
      { kind: 'balloon', color: 'yellow', name: 'yellow balloon' },
      { kind: 'balloon', color: 'blue', name: 'blue balloon' },
      { kind: 'balloon', color: 'pink', name: 'pink balloon' },
    ],
  },
  bakery: {
    awning: 'orange',
    keeper: 'dog',
    goods: [
      { kind: 'loaf', color: 'orange', name: 'loaf of bread' },
      { kind: 'bun', color: 'yellow', name: 'bun' },
      { kind: 'cupcake', color: 'pink', name: 'cupcake' },
      { kind: 'cookie', color: 'orange', name: 'cookie' },
    ],
  },
} satisfies Record<StallId, { awning: ColorName; keeper: keyof typeof CRITTERS; goods: typeof GOODS }>;

const COIN_COLOR: Record<number, ColorName> = {
  1: 'yellow',
  2: 'teal',
  3: 'green',
  4: 'orange',
  5: 'pink',
  10: 'purple',
};
const COIN_LOOK = (value: number) => ({ color: COIN_COLOR[value], r: COIN_R[value] });

/** A shell coin: bigger coins are worth more, and each shows its number. */
export function coinArt(value: number): Container {
  const { color, r } = COIN_LOOK(value);
  const sw = swatch[color];
  const c = new Container();
  const g = new Graphics()
    .circle(0, 3, r)
    .fill(sw.line)
    .circle(0, 0, r)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.circle(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.08).fill({ color: 0xffffff, alpha: 0.6 });
  }
  c.addChild(g, label(String(value), r * 0.95, ink));
  return c;
}

/** A coin for the stall: at the first levels it also shows its value as pips, on a layer of its own (fresh 2). */
function shopCoin(value: number, level: number): Container {
  const c = coinArt(value);
  if (!hasPips(level)) return c;
  const r = COIN_R[value];
  // Shrink and lift the numeral so the pips sit clear of it.
  c.children[1].scale.set(PIP_NUMERAL.scale);
  c.children[1].y = r * PIP_NUMERAL.y;
  const g = new Graphics();
  for (const d of pips(value, r)) g.circle(d.x, d.y, d.r).fill(ink);
  c.addChild(g);
  return c;
}

/** A price tag: the numeral and counting dots; from 11, a ten bar for the first ten and dots for the ones (`tagMarks`). */
export function tagArt(price: number): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-TAG.w / 2, -TAG.h / 2, TAG.w, TAG.h, 16)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line })
      .circle(0, TAG.hole.y, TAG.hole.r)
      .fill(wood.line),
  );
  const marks = tagMarks(price);
  const n = label(String(price), marks.numeral.size, ink);
  n.y = marks.numeral.y;
  c.addChild(n);
  const g = new Graphics();
  if (marks.bar) {
    const { x, y, cell, h } = marks.bar;
    for (let i = 0; i < 10; i++)
      g.rect(x + i * cell, y, cell, h)
        .fill(swatch.green.fill)
        .stroke({ width: 1.5, color: swatch.green.line });
    g.rect(x, y, cell * 10, h).stroke({ width: 3, color: swatch.green.line });
  }
  for (const d of marks.dots) g.circle(d.x, d.y, d.r).fill(swatch.green.fill);
  c.addChild(g);
  return c;
}

/** The purse the coins were tipped out of, open on the counter (purse levels). */
function pouchArt(): Graphics {
  const sw = swatch.brown;
  const g = new Graphics();
  g.moveTo(-50, -30)
    .bezierCurveTo(-80, 10, -60, 50, 0, 50)
    .bezierCurveTo(60, 50, 80, 10, 50, -30)
    .closePath()
    .fill(sw.fill)
    .stroke({ width: 5, color: sw.line, join: 'round' });
  g.ellipse(0, -32, 54, 14).fill(sw.line);
  g.roundRect(-58, -16, 116, 12, 6).fill(swatch.red.fill);
  g.position.set(0, -48);
  return g;
}

/** The More, please button's drawing: an open shell purse with a plus beside it. */
function morePurseArt(): Container {
  const c = new Container();
  const purse = pouchArt();
  purse.scale.set(0.8);
  purse.position.set(-14, 22);
  const plus = new Graphics()
    .circle(0, 0, 24)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line })
    .rect(-12, -4, 24, 8)
    .rect(-4, -12, 8, 24)
    .fill(0xffffff);
  plus.position.set(38, -34);
  c.addChild(purse, plus);
  return c;
}

/** Seconds of quiet in her step of a lesson before the coin that fits glows and the pet asks for it. */
const LESSON_NUDGE = 5;
/** How far the purse rises while the pet teaches, clear of the larger teaching pet. */
const LESSON_PURSE_LIFT = 170;

class MarketStall implements Game {
  readonly stallId: StallId;
  readonly plan: ShopPlan;
  readonly orders: Order[];
  /** Coins on the counter, in the order they were put down. */
  readonly onMat: { value: number; node: Container }[] = [];
  readonly purse: { value: number; node: Container }[] = [];
  readonly bell: RoundButton;
  readonly mat = new Container();
  readonly tradeCounter: TradeCounter | null;
  index = -1;
  /** On 'ways' levels: the first way paid for this order, or null before it. */
  firstWay: number[] | null = null;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;

  private readonly backdrop: Backdrop;
  private readonly stall = new Graphics();
  private readonly keeper: Critter;
  private readonly goods = new Container();
  private readonly ghost = new Container();
  /** On purse levels: the three number cards along the foot, and the glow the hint puts behind the right one. */
  readonly cards: { n: number; node: Container }[] = [];
  readonly glow = new Graphics();
  /** On the Which coin? level: the glow two misses put behind the asked coin in the purse. */
  readonly coinGlow = new Graphics();
  /** On change levels: the ten strip under the tag, redrawn as change lands (fresh 4). */
  private strip: Graphics | null = null;
  /** The running total on the counter, where the game also says it; null when nothing is shown. */
  shownTotal: number | null = null;
  private readonly slate = new Container();
  private readonly slateNumber = label('', 34, ink);
  private view: View;
  private wrongs = 0;
  /** Exact but inefficient payments heard at the bell this order. The second is a supported miss. */
  private fewestOffers = 0;
  private hinted = false;
  private hintCharged = false;
  private names: string[] = [];
  /** On the afford level: the three goods on the shelf (each with its tag, one tap target) and their pick rings. */
  readonly shelf: { price: number; node: Container; ring: Graphics }[] = [];
  /** On a spend order: the goods picked, by shelf index, in the order they were picked. */
  readonly picked: number[] = [];
  /** On a choose order: too-dear taps so far (the first is a miss, later ones the nudge). */
  private dear = 0;
  /** On the afford level: the glow behind the goods a hint lights. */
  shelfGlow: Graphics | null = null;
  /**
   * The pet's lesson (docs/definitions/pet-lessons.md): `played` once it has opened the level, `queued` when "Show me how"
   * asked for it during a move, `on` while it plays, and in her step the price she pays (`target`) and the quiet time
   * before the coin that fits glows.
   */
  readonly lesson = {
    played: false,
    queued: false,
    on: false,
    target: null as number | null,
    idle: 0,
    done: null as (() => void) | null,
  };
  /** Coin values already named this game start (fresh 1). */
  private readonly named = new Set<number>();
  /** On the sell level: the More, please button at the foot, its hint glow, and whether this order's customer has added more. */
  readonly moreButton: Container | null = null;
  readonly moreGlow = new Graphics();
  toppedUp = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.orders = makeOrders(this.plan, ctx.rng);
    this.stallId = stallFor(ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.55,
        clouds: 2,
        sun: true,
        seed: 29,
      },
      ctx.view,
    );
    this.keeper = new Critter(CRITTERS[STALLS[this.stallId].keeper]);
    this.keeper.scale.set(0.5);
    ctx.track(this.keeper);
    this.bell = new RoundButton(this.bellArt(), swatch.white, 56, () => void this.pay());
    this.ghost.eventMode = 'none';
    this.slate.eventMode = 'none';
    this.slate.position.set(TOTAL_SLATE.x, TOTAL_SLATE.y);
    this.slate.addChild(
      new Graphics()
        .roundRect(-TOTAL_SLATE.w / 2, -TOTAL_SLATE.h / 2, TOTAL_SLATE.w, TOTAL_SLATE.h, 12)
        .fill(0xffffff)
        .stroke({ width: 5, color: wood.line }),
      this.slateNumber,
    );
    this.slate.visible = false;
    this.mat.addChild(this.slate);
    ctx.stage.addChild(this.backdrop, this.keeper, this.stall, this.goods, this.mat, this.ghost, this.bell);
    this.tradeCounter =
      this.plan.mode === 'trade' ? new TradeCounter(ctx, (value) => shopCoin(value, ctx.level), this) : null;
    if (this.tradeCounter) {
      ctx.stage.setChildIndex(this.keeper, ctx.stage.getChildIndex(this.stall) + 1);
      this.mat.addChild(this.tradeCounter);
      ctx.stage.addChild(this.tradeCounter.undo, this.tradeCounter.exchange);
    } else {
      onTap(this.mat, (e) => this.takeBack(e), { cooldown: 120 });
    }
    this.glow
      .roundRect(-CARD_HIT.w / 2 - 14, -CARD_HIT.h / 2 - 14, CARD_HIT.w + 28, CARD_HIT.h + 28, 26)
      .fill({ color: swatch.yellow.fill, alpha: 0.85 });
    this.glow.visible = false;
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.glow);
    this.coinGlow.circle(0, 0, 66).fill({ color: swatch.yellow.fill, alpha: 0.85 });
    this.coinGlow.visible = false;
    this.coinGlow.eventMode = 'none';
    ctx.stage.addChild(this.coinGlow);
    // A purse level asks how much is already on the counter, so there is no purse to pay from and no bell; Which coin?
    // hands over one coin with one tap, so it has no bell either.
    const counting = this.plan.mode === 'purse';
    const selling = this.plan.mode === 'sell';
    const bell = !counting && !selling && this.plan.mode !== 'which' && this.plan.mode !== 'more';
    this.bell.visible = bell;
    if (!bell) this.bell.eventMode = 'none';
    // Afford and trade orders also begin with their own coins on the counter.
    for (const value of counting || selling || this.plan.mode === 'afford' || this.tradeCounter
      ? []
      : this.plan.coins) {
      const node = shopCoin(value, ctx.level);
      node.scale.set(1.25);
      node.hitArea = new Circle(0, 0, 46);
      onTap(node, () => (this.plan.mode === 'which' ? void this.give(value) : this.add(value)), {
        cooldown: 140,
      });
      this.purse.push({ value, node });
      ctx.stage.addChild(node);
    }
    // The sell level has one button at the foot instead of a purse: an open purse with a plus, to ask for more.
    if (selling) {
      const b = new Container();
      this.moreGlow
        .roundRect(-MORE_BUTTON / 2 - 14, -MORE_BUTTON / 2 - 14, MORE_BUTTON + 28, MORE_BUTTON + 28, 32)
        .fill({ color: swatch.yellow.fill, alpha: 0.85 });
      this.moreGlow.visible = false;
      b.addChild(this.moreGlow, tile(MORE_BUTTON - 8, MORE_BUTTON - 8, 'white'), morePurseArt());
      b.hitArea = new Rectangle(-MORE_BUTTON / 2, -MORE_BUTTON / 2, MORE_BUTTON, MORE_BUTTON);
      onTap(b, () => void this.sellTap('more'), { cooldown: 300 });
      this.moreButton = b;
      ctx.stage.addChild(b);
    }
  }

  private bellArt() {
    const g = new Graphics();
    g.poly([-26, 14, -20, -14, 0, -26, 20, -14, 26, 14])
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
    g.roundRect(-32, 12, 64, 10, 5).fill(swatch.yellow.line).circle(0, -30, 6).fill(swatch.yellow.line);
    return g;
  }

  get order() {
    return this.orders[this.index];
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const { cx, cy, stockX, awningTop } = this.tradeCounter ? tradeLayout(v) : stallLayout(v);
    const s = this.stall.clear();
    const awning = swatch[STALLS[this.stallId].awning];
    // An awning with stripes, two posts and a counter.
    s.rect(cx - 330, awningTop + 10, 20, cy - awningTop - 10)
      .rect(cx + 310, awningTop + 10, 20, cy - awningTop - 10)
      .fill(wood.fill);
    for (let i = 0; i < 8; i++)
      s.rect(cx - 340 + i * 85, awningTop, 85, 56).fill(i % 2 ? 0xffffff : awning.fill);
    s.rect(cx - 340, awningTop, 680, 56).stroke({ width: 5, color: awning.line });
    // Scalloped edge hanging below the stripes.
    for (let i = 0; i < 8; i++)
      s.moveTo(cx - 340 + i * 85, awningTop + 56).arc(
        cx - 297.5 + i * 85,
        awningTop + 56,
        42.5,
        Math.PI,
        0,
        true,
      );
    s.fill(awning.fill);
    s.roundRect(cx - 360, cy, 720, 50, 14)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    s.rect(cx - 340, cy + 50, 680, 200)
      .fill(wood.light)
      .stroke({ width: 5, color: wood.line });
    this.keeper.position.set(cx + 200, cy + (this.tradeCounter ? 45 : 20));
    this.goods.position.set(stockX, cy);
    // The mat where coins go, on the front of the stall.
    if (this.tradeCounter) {
      this.mat.position.set(cx, cy + 150);
      this.slate.position.set(0, -127);
      this.drawMat(TRADE_MAT.w, TRADE_MAT.h);
      const [undo, exchange, bell] = tradeButtons(v);
      this.tradeCounter.undo.position.set(undo.x, undo.y);
      this.tradeCounter.exchange.position.set(exchange.x, exchange.y);
      this.bell.position.set(bell.x, bell.y);
    } else {
      const mw = MAT_BOX.w;
      this.mat.position.set(cx - 50, cy + 140);
      this.mat.hitArea = new Rectangle(-mw / 2, -80, mw, MAT_BOX.h);
      this.drawMat(mw, 140);
      this.layoutMat();
      this.bell.position.set(cx + mw / 2 + 30, cy + 140);
    }
    const homes = purseFor(v, this.purse.length);
    // Held upright the teaching pet stands over the purse's first coin, so in a lesson the purse rises clear of it.
    const lift = this.lesson.on && v.upright ? LESSON_PURSE_LIFT : 0;
    this.purse.forEach((p, i) => p.node.position.set(homes[i].x, homes[i].y - lift));
    if (this.moreButton) {
      const at = moreButtonAt(v);
      this.moreButton.position.set(at.x, at.y);
    }
    this.placeCoinGlow();
    this.ghost.position.set(this.mat.x, this.mat.y);
    this.placeCards();
  }

  /** The number cards stand where the purse's coins would, clear of the guide. */
  private placeCards() {
    const homes = purseFor(this.view, this.cards.length);
    this.cards.forEach((c, i) => c.node.position.set(homes[i].x, homes[i].y));
    const lit = this.cards.find((c) => c.n === (this.order ? target(this.plan, this.order) : -1));
    if (lit) this.glow.position.set(lit.node.x, lit.node.y);
  }

  private matArt = new Graphics();

  private drawMat(w: number, h: number) {
    if (!this.matArt.parent) this.mat.addChildAt(this.matArt, 0);
    this.matArt
      .clear()
      .roundRect(-w / 2, -h / 2, w, h, 26)
      .fill(swatch.green.light)
      .stroke({ width: 5, color: swatch.green.line });
  }

  /** Coins sit on the mat in rows of six; at the afford level the purse lies in one row, 160 apart. */
  private layoutMat() {
    this.onMat.forEach((c, i) => {
      const at = this.plan.mode === 'afford' ? affordSlot(i, this.onMat.length) : matSlot(i);
      c.node.position.set(at.x, at.y);
    });
  }

  update(dt: number) {
    const lesson = this.lesson;
    if (lesson.target !== null && (lesson.idle += dt) >= LESSON_NUDGE) {
      lesson.idle = 0;
      this.glowCoin(lesson.target - sum(this.onMat.map((c) => c.value)));
      void this.ctx.say('shoplesson.nudge');
    }
  }

  /** The ghost finger: put the coins of the payment on the counter one at a time, then ring the bell. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.order) return null;
    if (this.tradeCounter) return this.tradeCounter.touch(this.bell);
    if (this.order.ask !== undefined) {
      const coin = this.purse.find((p) => p.value === this.order.ask);
      return coin ? { tap: { on: coin.node } } : null;
    }
    if (this.plan.mode === 'more') return { tap: { on: this.shelf[dearer(this.order)].node } };
    if (this.order.sell) {
      const ask = sellJudge(this.order as SellOrder, this.toppedUp, 'more') === 'count-on';
      return { tap: { on: ask && this.moreButton ? this.moreButton : this.shelf[0].node } };
    }
    if (this.order.afford) {
      const o = this.order as AffordOrder;
      if (o.afford.kind === 'choose') return { tap: { on: this.shelf[affordHint(o)].node } };
      const pair = spendHint(o);
      const stray = this.picked.find((i) => !pair.includes(i));
      if (stray !== undefined) return { tap: { on: this.shelf[stray].node } };
      const next = pair.find((i) => !this.picked.includes(i));
      return { tap: { on: next === undefined ? this.bell : this.shelf[next].node } };
    }
    if (this.order.purse) {
      const want = target(this.plan, this.order);
      const card = this.cards.find((c) => c.n === want);
      return card ? { tap: { on: card.node } } : null;
    }
    const payment = paymentFor(this.plan, this.order, this.firstWay);
    const onMat = this.onMat.map((c) => c.value);
    const touch = this.plan.mode === 'odd' ? oddPayTouch(payment, onMat) : payTouch(payment, onMat);
    if (touch === 'bell') return { tap: { on: this.bell } };
    if ('remove' in touch) return { tap: { on: this.onMat[touch.remove].node } };
    const coin = this.purse.find((p) => p.value === touch.coin);
    return coin ? { tap: { on: coin.node } } : null;
  }

  destroy() {}

  private async next() {
    this.busy = true;
    if (this.lessonDue()) await this.teach();
    this.index++;
    this.wrongs = 0;
    this.hinted = false;
    this.hintCharged = false;
    this.fewestOffers = 0;
    this.firstWay = null;
    this.toppedUp = false;
    this.moreGlow.visible = false;
    this.clearGhost();
    this.glow.visible = false;
    this.coinGlow.visible = false;
    this.cards.splice(0).forEach((c) => c.node.destroy({ children: true }));
    if (this.index >= this.orders.length) return void this.finale();
    const o = this.order;
    if (this.tradeCounter && o.tradeAmount !== undefined) {
      this.shownTotal = o.tradeAmount;
      this.slate.visible = true;
      this.slateNumber.text = String(o.tradeAmount);
      this.busy = false;
      return this.tradeCounter.start(o.tradeAmount);
    }
    if (o.purse) this.layPurse(o.purse);
    this.goods.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.names = [];
    this.shelf.length = 0;
    this.picked.length = 0;
    this.dear = 0;
    this.shelfGlow = null;
    this.clearCompare();
    if (o.afford) return this.startAfford(o as AffordOrder);
    if (this.plan.mode === 'more') return this.startMore(o);
    if (o.sell) return this.startSell(o as SellOrder);
    o.prices.forEach((price, i) => {
      const good = this.ctx.rng.pick(STALLS[this.stallId].goods.filter((g) => !this.names.includes(g.name)));
      this.names.push(good.name);
      const art = prop(good.kind, good.color);
      const place = goodPlacement(good.kind, o.prices.length, i);
      art.scale.set(place.scale);
      art.position.set(place.x, place.y);
      const tag = tagArt(price);
      tag.position.set(art.x, -150);
      this.goods.addChild(art, tag);
    });
    if (o.purse) this.goods.addChild(pouchArt());
    if (this.plan.mode === 'change') {
      // The customer's payment on the counter beside the fruit: a 10, or two 10s for a 20.
      for (const c of paidCoins(paidFor(this.plan))) {
        const coin = coinArt(c.value);
        coin.position.set(c.x, c.y);
        this.goods.addChild(coin);
      }
    }
    this.strip = null;
    if (countsUp(this.plan)) {
      this.strip = new Graphics();
      this.strip.position.set(0, stripLayout(paidFor(this.plan)).y);
      this.goods.addChild(this.strip);
      this.drawStrip();
    }
    this.goods.alpha = 0;
    await this.ctx.tw.to(this.goods, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    const n = o.prices[0];
    if (this.plan.mode === 'pair')
      return this.ctx.instruct('shop.pair', {
        ...pairArticles(this.names[0], this.names[1]),
        a: this.names[0],
        n,
        b: this.names[1],
        m: o.prices[1],
      });
    if (this.plan.mode === 'change')
      return this.ctx.instruct(paidFor(this.plan) > 10 ? 'shop.change20' : 'shop.change', {
        fruit: this.names[0],
        n,
      });
    if (this.plan.mode === 'fewest' || this.plan.mode === 'odd')
      return this.ctx.instruct('shop.fewest', { fruit: this.names[0], n });
    if (o.ask !== undefined)
      return this.ctx.instruct('shop.which', { fruit: this.names[0], n, word: coinWord(o.ask) });
    if (o.purse) return this.ctx.instruct('shop.purse');
    return this.ctx.instruct('shop.pay', { fruit: this.names[0], n });
  }

  private add(value: number) {
    if (this.lesson.on) return this.lessonCoin(value);
    if (this.busy || this.finished) return;
    this.put(value);
  }

  /** A coin from the purse onto the counter, said aloud unless `speak` is off (the pet's lesson says its own count). */
  private put(value: number, speak = true) {
    if (this.onMat.length >= 12) {
      sfx.boing();
      void this.ctx.say('shop.full');
      return;
    }
    const node = shopCoin(value, this.ctx.level);
    node.eventMode = 'none';
    node.scale.set(matCoinScale(this.plan));
    this.mat.addChild(node);
    this.onMat.push({ value, node });
    this.layoutMat();
    const end = { x: node.x, y: node.y };
    const from = this.mat.toLocal(this.purse.find((p) => p.value === value)!.node.getGlobalPosition());
    node.position.set(from.x, from.y);
    void this.ctx.tw.to(node, end, { duration: 0.22, ease: ease.outQuad });
    sfx.pop(4 + value);
    // A coin that is new at this level is named the first time it lands; otherwise count on aloud,
    // except where adding up is the puzzle.
    const total = sum(this.onMat.map((c) => c.value));
    const word = speak ? coinToName(this.ctx.level, value, this.named) : null;
    if (!speak) {
      // The pet's coin: its own lines count it.
    } else if (word) {
      this.named.add(value);
      const purse = this.purse.find((p) => p.value === value)!.node;
      const big = purse.scale.x;
      void this.ctx.tw
        .to(purse.scale, { x: big * 1.25, y: big * 1.25 }, { duration: 0.18, ease: ease.outQuad })
        .then(() => this.ctx.tw.to(purse.scale, { x: big, y: big }, { duration: 0.2, ease: ease.outQuad }));
      void this.ctx.say('shop.name', { word });
    } else if (countsUp(this.plan)) {
      // The coin's value, then a count up from the price as the change lands: "2. 7… 8, 9".
      const price = this.order.prices[0];
      this.drawStrip();
      void this.ctx.say('shop.countup', { n: countUpSaid(price, total - value, value) });
    } else if (showsTotal(this.plan)) void this.ctx.say('count', { n: total });
    else void this.ctx.say('count', { n: value });
    this.drawTotal();
  }

  /** The Which coin? hint glow sits behind the asked coin, wherever the purse is laid out. */
  private placeCoinGlow() {
    const right = this.purse.find((p) => p.value === this.order?.ask);
    if (right) this.coinGlow.position.set(right.node.x, right.node.y);
  }

  /**
   * Which coin? (level 14): the asked coin goes onto the counter and the shopkeeper counts its pips, then takes it. Another
   * coin is a miss that says what that coin is worth and stays in the purse; the second miss on an order glows the asked coin
   * (one hint per order).
   */
  private async give(value: number) {
    const ask = this.order?.ask;
    if (this.busy || this.finished || ask === undefined) return;
    this.busy = true;
    const purse = this.purse.find((p) => p.value === value)!.node;
    if (value !== ask) {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      this.hop(purse, 1.25);
      await this.ctx.say('shop.which.wrong', { word: coinWord(value), n: value });
      if (this.wrongs >= 2 && !this.hinted) {
        this.hints += hintCharge(this.wrongs, this.hinted, this.hintCharged);
        this.hintCharged = true;
        this.hinted = true;
        this.coinGlow.visible = true;
        this.placeCoinGlow();
        await this.ctx.say('shop.which.hint', { word: coinWord(ask) });
      }
      this.busy = false;
      return;
    }
    this.coinGlow.visible = false;
    sfx.pop(4 + value);
    const node = shopCoin(value, this.ctx.level);
    node.eventMode = 'none';
    node.scale.set(1.25);
    this.mat.addChild(node);
    this.onMat.push({ value, node });
    this.layoutMat();
    const end = { x: node.x, y: node.y };
    const from = this.mat.toLocal(purse.getGlobalPosition());
    node.position.set(from.x, from.y);
    await this.ctx.tw.to(node, end, { duration: 0.25, ease: ease.outQuad });
    this.hop(node, 1.25);
    await this.ctx.say('shop.which.count', { n: pipCount(value), word: coinWord(value) });
    await this.slideOver();
    await this.ctx.say('shop.thanks');
    await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
    await this.next();
  }

  /**
   * A purse level: its coins lie on the counter at once, largest first, and three number cards come up along the foot. The
   * coins stay put; a tap on one only says what it is worth.
   */
  private layPurse(purse: number[]) {
    this.onMat.splice(0).forEach((c) => c.node.destroy({ children: true }));
    for (const value of purse) {
      const node = shopCoin(value, this.ctx.level);
      node.eventMode = 'none';
      node.alpha = 0;
      this.mat.addChild(node);
      this.onMat.push({ value, node });
      void this.ctx.tw.to(node, { alpha: 1 }, { duration: 0.3 });
    }
    this.layoutMat();
    for (const n of purseCards(purse, this.ctx.rng)) {
      const node = new Container();
      node.addChild(tile(104, 110, 'white'), label(String(n), 52, ink));
      node.hitArea = new Rectangle(-CARD_HIT.w / 2, -CARD_HIT.h / 2, CARD_HIT.w, CARD_HIT.h);
      onTap(node, () => void this.tapCard(n), { cooldown: 300 });
      this.cards.push({ n, node });
      this.ctx.stage.addChild(node);
    }
    this.placeCards();
  }

  /**
   * An afford-level order (level 12): the purse's fewest coins lie on the counter, three goods stand on the shelf, each with
   * its tag as one tap target, and the bell shows only on a spend order.
   */
  private async startAfford(o: AffordOrder) {
    this.onMat.splice(0).forEach((c) => c.node.destroy({ children: true }));
    for (const value of fewest(o.afford.purse, this.plan.coins)) {
      const node = shopCoin(value, this.ctx.level);
      node.eventMode = 'none';
      node.scale.set(1.25);
      this.mat.addChild(node);
      this.onMat.push({ value, node });
    }
    this.layoutMat();
    this.drawTotal();
    const spend = o.afford.kind === 'spend';
    this.bell.visible = spend;
    this.bell.eventMode = spend ? 'static' : 'none';
    this.shelfGlow = new Graphics();
    this.shelfGlow.eventMode = 'none';
    this.goods.addChild(this.shelfGlow);
    o.prices.forEach((price, i) => {
      const good = this.ctx.rng.pick(STALLS[this.stallId].goods.filter((g) => !this.names.includes(g.name)));
      this.names.push(good.name);
      const node = new Container();
      node.x = shelfX(i);
      const place = goodPlacement(good.kind, 3, i);
      const ring = new Graphics()
        .roundRect(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h, 24)
        .stroke({ width: 8, color: swatch.green.line });
      ring.visible = false;
      const art = prop(good.kind, good.color);
      art.scale.set(place.scale);
      art.y = place.y;
      const tag = tagArt(price);
      tag.y = -150;
      node.addChild(ring, art, tag);
      node.hitArea = new Rectangle(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h);
      onTap(node, () => void this.tapGood(i), { cooldown: 250 });
      this.shelf.push({ price, node, ring });
      this.goods.addChild(node);
    });
    this.goods.alpha = 0;
    await this.ctx.tw.to(this.goods, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    return this.ctx.instruct(spend ? 'shop.spend.ask' : 'shop.afford.ask', { n: o.afford.purse });
  }

  /**
   * A Which costs more? order (level 15): two fruits stand on the shelf, each with its tag (numeral and one dot per shell)
   * as one tap target. Nothing is bought and there are no coins or bell: she taps the fruit that costs more.
   */
  private async startMore(o: Order) {
    this.shelfGlow = new Graphics();
    this.shelfGlow.eventMode = 'none';
    this.goods.addChild(this.shelfGlow);
    o.prices.forEach((price, i) => {
      const good = this.ctx.rng.pick(STALLS[this.stallId].goods.filter((g) => !this.names.includes(g.name)));
      this.names.push(good.name);
      const node = new Container();
      node.x = moreShelfX(i);
      const place = goodPlacement(good.kind, 2, i);
      const ring = new Graphics();
      const art = prop(good.kind, good.color);
      art.scale.set(place.scale);
      art.y = place.y;
      const tag = tagArt(price);
      tag.y = -150;
      node.addChild(ring, art, tag);
      node.hitArea = new Rectangle(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h);
      onTap(node, () => void this.tapMore(i), { cooldown: 250 });
      this.shelf.push({ price, node, ring });
      this.goods.addChild(node);
    });
    this.goods.alpha = 0;
    await this.ctx.tw.to(this.goods, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    return this.ctx.instruct('shop.more', { a: this.names[0], b: this.names[1] });
  }

  /**
   * A tap on a fruit at Which costs more?: the dearer one cheers and the next pair comes. The cheaper one is a miss that
   * lays both prices' dots side by side on the counter, one row each, so the dearer row's extra dots stand out; the second
   * miss of an order also glows the dearer fruit (one hint per order).
   */
  private async tapMore(i: number) {
    const o = this.order;
    if (this.busy || this.finished || !o || this.plan.mode !== 'more') return;
    this.busy = true;
    const { price, node } = this.shelf[i];
    const other = o.prices[1 - i];
    const result = moreTap(o, i, this.wrongs);
    if (result === 'yes') {
      this.lightShelf([]);
      sfx.bell(7, 0.3);
      this.hop(node);
      this.keeper.cheer();
      this.ctx.pet.cheer();
      await this.ctx.say('shop.more.yes', { a: this.names[i], p: price, q: other });
      await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
      await this.next();
      return;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const tag = node.children[2];
    void this.ctx.tw
      .to(tag, { rotation: 0.15 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(tag, { rotation: -0.12 }, { duration: 0.1 }))
      .then(() => this.ctx.tw.to(tag, { rotation: 0 }, { duration: 0.08 }));
    this.showCompare(o.prices);
    await this.ctx.say('shop.more.less', { p: price, q: other });
    if (result === 'hint' && !this.hinted) {
      this.hints += hintCharge(this.wrongs, this.hinted, this.hintCharged);
      this.hintCharged = true;
      this.hinted = true;
      this.lightShelf([dearer(o)], moreShelfX);
      await this.ctx.say('shop.more.hint', { p: o.prices[dearer(o)] });
    }
    this.busy = false;
  }

  /**
   * An Is it enough? order (level 16): the customer's payment lies on the mat at once, largest first, and one good stands
   * with its tag as one tap target. There is no total: counting the coins is the puzzle. A coin tap only says its worth.
   */
  private async startSell(o: SellOrder) {
    this.onMat.splice(0).forEach((c) => c.node.destroy({ children: true }));
    for (const value of o.sell.paid) {
      const node = shopCoin(value, this.ctx.level);
      node.eventMode = 'none';
      this.mat.addChild(node);
      this.onMat.push({ value, node });
    }
    this.layoutMat();
    this.drawTotal();
    this.shelfGlow = new Graphics();
    this.shelfGlow.eventMode = 'none';
    this.goods.addChild(this.shelfGlow);
    const good = this.ctx.rng.pick(STALLS[this.stallId].goods);
    this.names.push(good.name);
    const node = new Container();
    const place = goodPlacement(good.kind, 1, 0);
    const art = prop(good.kind, good.color);
    art.scale.set(place.scale);
    art.y = place.y;
    const tag = tagArt(o.prices[0]);
    tag.y = -150;
    node.addChild(new Graphics(), art, tag);
    node.hitArea = new Rectangle(-GOOD_HIT.w / 2, GOOD_HIT.y - GOOD_HIT.h / 2, GOOD_HIT.w, GOOD_HIT.h);
    onTap(node, () => void this.sellTap('sell'), { cooldown: 300 });
    this.shelf.push({ price: o.prices[0], node, ring: node.children[0] as Graphics });
    this.goods.addChild(node);
    this.goods.alpha = 0;
    await this.ctx.tw.to(this.goods, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    return this.ctx.instruct('shop.sell.ask', { fruit: good.name });
  }

  /**
   * A tap at Is it enough?: the good sells it, More, please asks the customer for more. Selling an enough payment drops the
   * coins in the till; asking on a short one has the customer add the missing coins, counting on aloud to the price. Selling
   * short and asking when it is enough are misses; the second miss of an order counts the coins aloud, shows their total on
   * the slate and lights the right target (one hint per order).
   */
  private async sellTap(action: 'sell' | 'more') {
    const o = this.order as SellOrder | undefined;
    if (this.busy || this.finished || !o?.sell) return;
    this.busy = true;
    const price = o.prices[0];
    const fruit = this.names[0];
    const good = this.shelf[0].node;
    if (action === 'more' && this.moreButton) {
      this.hop(this.moreButton);
      sfx.pop(5);
      await this.ctx.say('shop.sell.more', { fruit });
    }
    const result = sellJudge(o, this.toppedUp, action);
    if (result === 'sold') {
      this.lightShelf([]);
      this.moreGlow.visible = false;
      this.slate.visible = false;
      const to = this.goods.toLocal(this.keeper.getGlobalPosition());
      await Promise.all([
        this.ctx.tw.to(good, { x: to.x, y: to.y + 60, alpha: 0 }, { duration: 0.45, ease: ease.inQuad }),
        this.slideOver(true),
      ]);
      await this.ctx.say('shop.thanks');
      await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
      await this.next();
      return;
    }
    if (result === 'count-on') {
      // The customer adds the fewest coins for the gap, one at a time, counting on from the payment to the price.
      this.moreGlow.visible = false;
      const from = sum(o.sell.paid);
      const start = this.mat.toLocal(this.keeper.getGlobalPosition());
      let before = 0;
      for (const value of o.sell.more) {
        const node = shopCoin(value, this.ctx.level);
        node.eventMode = 'none';
        this.mat.addChild(node);
        this.onMat.push({ value, node });
        this.layoutMat();
        const end = { x: node.x, y: node.y };
        node.position.set(start.x, start.y);
        sfx.pop(4 + value);
        await this.ctx.tw.to(node, end, { duration: 0.3, ease: ease.outQuad });
        await this.ctx.say('shop.countup', { n: countUpText(countUpWords(from, before, value), from) });
        before += value;
      }
      this.toppedUp = true;
      if (this.hinted) this.slateNumber.text = String(price);
      await this.ctx.say('shop.sell.again', { fruit });
      this.busy = false;
      return;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (result === 'short') {
      const tag = good.children[2];
      void this.ctx.tw
        .to(tag, { rotation: 0.15 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(tag, { rotation: -0.12 }, { duration: 0.1 }))
        .then(() => this.ctx.tw.to(tag, { rotation: 0 }, { duration: 0.08 }));
      await this.ctx.say('shop.sell.short', { t: sum(this.onMat.map((c) => c.value)), fruit, n: price });
    } else await this.ctx.say('shop.purse.other');
    if (this.wrongs >= 2 && !this.hinted) {
      this.hints += hintCharge(this.wrongs, this.hinted, this.hintCharged);
      this.hintCharged = true;
      this.hinted = true;
      const coins = this.onMat.map((c) => c.value);
      this.slateNumber.text = String(sum(coins));
      this.slate.visible = true;
      if (sellJudge(o, this.toppedUp, 'more') === 'count-on') this.moreGlow.visible = true;
      else this.lightShelf([0], () => 0);
      const order = [...this.onMat].sort((a, b) => b.value - a.value);
      order.forEach((c, i) => void this.ctx.tw.wait(0.6 * i).then(() => this.hop(c.node)));
      await this.ctx.say('shop.purse.hint', { n: countOn(coins).join(', ') });
    }
    this.busy = false;
  }

  /** The two prices' dots side by side on the counter mat, drawn after a wrong tap at Which costs more?. */
  private compare: Container | null = null;

  private showCompare(prices: readonly number[]) {
    if (this.compare) return;
    const c = new Container();
    c.eventMode = 'none';
    const g = new Graphics();
    for (const row of compareDots(prices)) {
      for (const d of row.dots)
        g.circle(d.x, d.y, 14).fill(swatch.green.fill).stroke({ width: 3, color: swatch.green.line });
      const n = label(String(row.dots.length), 34, ink);
      n.position.set(row.numeral.x, row.numeral.y);
      c.addChild(n);
    }
    c.addChildAt(g, 0);
    c.alpha = 0;
    this.mat.addChild(c);
    this.compare = c;
    void this.ctx.tw.to(c, { alpha: 1 }, { duration: 0.25 });
  }

  private clearCompare() {
    this.compare?.destroy({ children: true });
    this.compare = null;
  }

  /** The hint's glow behind the given goods (none clears it). */
  private lightShelf(indices: readonly number[], xFor: (i: number) => number = shelfX) {
    const g = this.shelfGlow?.clear();
    if (!g) return;
    for (const i of indices)
      g.roundRect(
        xFor(i) - GOOD_HIT.w / 2 - 12,
        GOOD_HIT.y - GOOD_HIT.h / 2 - 12,
        GOOD_HIT.w + 24,
        GOOD_HIT.h + 24,
        30,
      ).fill({ color: swatch.yellow.fill, alpha: 0.85 });
  }

  /** A picked good lifts and wears a green ring. */
  private drawPicks() {
    this.shelf.forEach((s, i) => {
      const on = this.picked.includes(i);
      s.ring.visible = on;
      s.node.y = on ? -16 : 0;
    });
  }

  /**
   * A tap on a good at the afford level. A choose order buys anything the purse covers (nothing is spent); the first
   * too-dear tap is a miss, a later one the nudge that lights an affordable good (one hint). A spend order picks or puts back.
   */
  private async tapGood(i: number) {
    const o = this.order as AffordOrder | undefined;
    if (this.busy || this.finished || !o?.afford) return;
    const n = o.afford.purse;
    const { price, node } = this.shelf[i];
    if (o.afford.kind === 'spend') {
      const at = this.picked.indexOf(i);
      if (at >= 0) (this.picked.splice(at, 1), sfx.pop(3));
      else if (this.picked.length >= 2) {
        // A third pick replaces nothing; it is not a miss.
        sfx.boing();
        void this.ctx.say('shop.spend.full');
        return;
      } else (this.picked.push(i), sfx.pop(6));
      this.drawPicks();
      return;
    }
    this.busy = true;
    const result = chooseTap(o, price, this.dear);
    if (result === 'yes' || result === 'just') {
      this.lightShelf([]);
      sfx.bell(7, 0.3);
      this.hop(node);
      this.keeper.cheer();
      this.ctx.pet.cheer();
      await this.ctx.say(result === 'just' ? 'shop.afford.just' : 'shop.afford.yes', { p: price, n });
      await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
      await this.next();
      return;
    }
    this.dear++;
    sfx.boing();
    const tag = node.children[2];
    void this.ctx.tw
      .to(tag, { rotation: 0.15 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(tag, { rotation: -0.12 }, { duration: 0.1 }))
      .then(() => this.ctx.tw.to(tag, { rotation: 0 }, { duration: 0.08 }));
    if (result === 'miss') {
      this.misses++;
      await this.ctx.say('shop.afford.dear', { p: price, n });
    } else {
      if (!this.hinted) {
        this.hinted = true;
        this.hints++;
      }
      this.lightShelf([affordHint(o)]);
      await this.ctx.say('shop.afford.dearAgain');
    }
    this.busy = false;
  }

  /**
   * The bell on a spend order: fewer than two picked asks for two (free); the right pair spends the purse; a wrong pair is a
   * miss and stays picked so she can swap one, and after two misses the right pair glows (one hint per order).
   */
  private async spendPay(o: AffordOrder) {
    const result = spendBell(o, this.picked);
    if (result === 'two') {
      sfx.boing();
      void this.ctx.say('shop.spend.two');
      return;
    }
    this.busy = true;
    const n = o.afford.purse;
    const [a, b] = this.picked.map((i) => o.prices[i]);
    if (result === 'yes') {
      this.lightShelf([]);
      for (const i of this.picked) this.hop(this.shelf[i].node);
      await this.slideOver();
      await this.ctx.say('shop.spend.yes', { a, b, n });
      await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
      await this.next();
      return;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    await this.ctx.say('shop.spend.wrong', { a, b, s: a + b, n });
    if (this.wrongs >= 2 && !this.hinted) {
      this.hinted = true;
      this.hints++;
      this.lightShelf(spendHint(o));
      await this.ctx.say('shop.spend.hint', { n });
    }
    this.busy = false;
  }

  /** The coin nearest a tap on the mat. */
  private nearest(e: FederatedPointerEvent) {
    const p = this.mat.toLocal(e.global);
    let best = 0;
    this.onMat.forEach((c, i) => {
      if (
        Math.hypot(c.node.x - p.x, c.node.y - p.y) <
        Math.hypot(this.onMat[best].node.x - p.x, this.onMat[best].node.y - p.y)
      )
        best = i;
    });
    return best;
  }

  /** A little hop for a coin that is being counted or named. */
  private hop(node: Container, base = 1) {
    void this.ctx.tw
      .to(node.scale, { x: base * 1.2, y: base * 1.2 }, { duration: 0.15, ease: ease.outQuad })
      .then(() => this.ctx.tw.to(node.scale, { x: base, y: base }, { duration: 0.18, ease: ease.outQuad }));
  }

  /** Tap the mat: the coin nearest the finger goes back to the purse, or on a purse level says its own value (never scored). */
  private takeBack(e: FederatedPointerEvent) {
    if (this.busy || this.finished || !this.onMat.length) return;
    const best = this.nearest(e);
    if (this.order?.purse || this.order?.afford || this.order?.sell) {
      const coin = this.onMat[best];
      sfx.pop(4 + coin.value);
      this.hop(coin.node, this.order.afford ? 1.25 : 1);
      void this.ctx.say('count', { n: coin.value });
      return;
    }
    const [c] = this.onMat.splice(best, 1);
    c.node.destroy({ children: true });
    this.layoutMat();
    this.drawStrip();
    this.drawTotal();
    sfx.pop(3);
  }

  private async pay() {
    if (this.busy || this.finished) return;
    if (this.tradeCounter && this.order?.tradeAmount !== undefined) {
      this.busy = true;
      if (await this.tradeCounter.check(this.order.tradeAmount)) {
        await this.next();
      } else {
        this.busy = false;
      }
      return;
    }
    if (this.order?.afford) {
      if (this.order.afford.kind === 'spend') await this.spendPay(this.order as AffordOrder);
      return;
    }
    const coins = this.onMat.map((c) => c.value);
    if (!coins.length) {
      sfx.boing();
      return;
    }
    this.busy = true;
    const want = target(this.plan, this.order);
    const got = sum(coins);
    const n = this.order.prices.reduce((a, b) => a + b, 0);
    const twenty = this.plan.mode === 'change' && paidFor(this.plan) > 10;
    if (got === want && this.firstWay && sameWay(coins, this.firstWay)) {
      await this.wrong('shop.sameway', {});
      return;
    }
    if (got !== want) {
      const kind = missKind(this.plan, this.order, coins)!;
      const lines = {
        price: twenty ? 'shop.price20' : 'shop.price',
        'one-price': 'shop.oneprice',
        'counted-coins':
          this.plan.mode === 'odd'
            ? 'shop.odd.values'
            : this.plan.coins.includes(10)
              ? 'shop.values.ten'
              : 'shop.values',
        'one-more': 'shop.one.more',
        'one-less': 'shop.one.less',
        'big-coin': 'shop.big',
        short: twenty
          ? 'shop.change20.short'
          : this.plan.mode === 'change'
            ? 'shop.change.short'
            : 'shop.short',
        over: twenty ? 'shop.change20.over' : this.plan.mode === 'change' ? 'shop.change.over' : 'shop.over',
      } as const;
      await this.wrong(lines[kind], { n });
      return;
    }
    if (this.plan.mode === 'fewest' && !usesFewestCoins(want, this.plan.coins, coins)) {
      this.fewestOffers++;
      if (this.fewestOffers >= 2) await this.wrong('shop.fewer', { n: want });
      else {
        await this.ctx.say('shop.fewer', { n: want });
        this.busy = false;
      }
      return;
    }
    if (this.plan.mode === 'odd' && !usesFewestCoins(want, this.plan.coins, coins)) {
      const best = fewest(want, this.plan.coins);
      await this.ctx.say('shop.odd.fewer', { n: want, coins: best.join(' plus ') });
    }
    await this.slideOver();
    if (this.plan.mode === 'ways' && !this.firstWay) {
      this.firstWay = coins;
      this.wrongs = 0;
      this.hinted = false;
      // The second purchase must be paid another way (the same coins are a miss), so this is the instruction now.
      await this.ctx.instruct('shop.again');
      this.busy = false;
      return;
    }
    await this.ctx.say('shop.thanks');
    await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
    await this.next();
  }

  /** Paid, or the purse counted: the coins slide over the counter to the shopkeeper, who cheers. */
  private async slideOver(till = false) {
    sfx.bell(7, 0.3);
    sfx.bell(9, 0.3);
    this.clearGhost();
    // A sale drops the customer's coins into the till under the counter; otherwise they go to the shopkeeper.
    const to = till ? { x: 0, y: 150 } : this.mat.toLocal(this.keeper.getGlobalPosition());
    await Promise.all(
      this.onMat.map((c) =>
        this.ctx.tw.to(c.node, { x: to.x, y: to.y - 60, alpha: 0 }, { duration: 0.4, ease: ease.inQuad }),
      ),
    );
    this.onMat.splice(0).forEach((c) => c.node.destroy({ children: true }));
    this.drawTotal();
    this.keeper.cheer();
    this.ctx.pet.cheer();
  }

  /**
   * A purse level's answer. The right total sends the purse to the shopkeeper. A wrong card names its kind (the number of
   * coins, or one off); the second miss counts the purse aloud largest first, each coin hopping, and lights the right card.
   */
  private async tapCard(n: number) {
    const purse = this.order?.purse;
    if (this.busy || this.finished || !purse) return;
    this.busy = true;
    const card = this.cards.find((c) => c.n === n)!.node;
    const kind = purseMiss(purse, n);
    if (kind === null) {
      this.glow.visible = false;
      this.hop(card);
      await this.slideOver();
      await this.ctx.say('shop.purse.right', { n });
      await Promise.all([
        this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 }),
        ...this.cards.map((c) => this.ctx.tw.to(c.node, { alpha: 0 }, { duration: 0.3 })),
      ]);
      await this.next();
      return;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    await this.ctx.say(
      kind === 'coins' ? 'shop.purse.coins' : kind === 'near' ? 'shop.purse.near' : 'shop.purse.other',
    );
    if (this.wrongs >= 2 && !this.hinted) {
      this.hints += hintCharge(this.wrongs, this.hinted, this.hintCharged);
      this.hintCharged = true;
      this.hinted = true;
      this.placeCards();
      this.glow.visible = true;
      // The coins are already largest first, so each hops as its running total is said.
      this.onMat.forEach((c, i) => void this.ctx.tw.wait(0.6 * i).then(() => this.hop(c.node)));
      await this.ctx.say('shop.purse.hint', { n: countOn(purse).join(', ') });
    }
    this.busy = false;
  }

  private async wrong(
    line:
      | 'shop.short'
      | 'shop.over'
      | 'shop.change.short'
      | 'shop.change.over'
      | 'shop.change20.short'
      | 'shop.change20.over'
      | 'shop.price20'
      | 'shop.sameway'
      | 'shop.fewer'
      | 'shop.price'
      | 'shop.oneprice'
      | 'shop.values'
      | 'shop.values.ten'
      | 'shop.odd.values'
      | 'shop.one.more'
      | 'shop.one.less'
      | 'shop.big',
    vars: { n?: number },
  ) {
    this.misses++;
    this.wrongs++;
    sfx.boing();
    await this.ctx.say(line, vars);
    if (this.wrongs >= 2 && !this.hinted) {
      this.hints += hintCharge(this.wrongs, this.hinted, this.hintCharged);
      this.hintCharged = true;
      this.hinted = true;
      // A strategy first, then one payment that follows it (fresh 7).
      const teach = teachLine(this.plan, this.firstWay);
      if (teach) await this.ctx.say(teach === 'swap' ? 'shop.hint.swap' : 'shop.hint.biggest');
      const want = target(this.plan, this.order);
      // From a 20 the hint counts up: the change smallest first, so from below 15 the count passes 15 on its way to 20.
      const up = hintCountsUp(this.plan)
        ? countUpHint(this.order.prices[0], paidFor(this.plan), this.plan.coins)
        : null;
      const idea = up
        ? up.coins
        : this.firstWay
          ? anotherWay(want, this.plan.coins, this.firstWay)
          : fewest(want, this.plan.coins);
      idea.forEach((v, i) => {
        const c = shopCoin(v, this.ctx.level);
        c.alpha = 0.45;
        c.scale.set(0.7);
        c.position.set(-200 + i * 60, -110);
        this.ghost.addChild(c);
      });
      if (up)
        void this.ctx.say('shop.hint.countup', { n: `${this.order.prices[0]}… ${up.stops.join(', ')}` });
      else if (this.plan.mode === 'odd')
        void this.ctx.say('shop.odd.fewer', { n: want, coins: idea.join(' plus ') });
      else void this.ctx.say('shop.hint');
    }
    this.busy = false;
  }

  /**
   * One cell per shell up to what the customer paid (a strip of ten, or two for a 20): the price filled, then one cell per
   * shell of change; too much turns the edge red.
   */
  private drawStrip() {
    if (!this.strip || !this.order) return;
    const paid = paidFor(this.plan);
    const { cells, over } = tenStrip(this.order.prices[0], sum(this.onMat.map((c) => c.value)), paid);
    const at = stripLayout(paid);
    const g = this.strip.clear();
    cells.forEach((cell, i) => {
      const fill = cell === 'price' ? swatch.green.fill : cell === 'change' ? swatch.yellow.fill : 0xffffff;
      const r = at.cells[i];
      g.rect(r.x, r.y, r.w, r.h).fill(fill).stroke({ width: 2, color: ink });
    });
    g.roundRect(at.frame.x, at.frame.y, at.frame.w, at.frame.h, 6).stroke({
      width: 4,
      color: over ? swatch.red.line : wood.line,
    });
  }

  /** The slate shows what is on the counter so far, so the count survives a missed or muted voice. It never judges the amount. */
  private drawTotal() {
    this.shownTotal = totalShown(
      this.plan,
      this.onMat.map((c) => c.value),
    );
    this.slate.visible = this.shownTotal !== null;
    if (this.shownTotal !== null) this.slateNumber.text = String(this.shownTotal);
  }

  // ----- the pet's lesson (docs/definitions/pet-lessons.md) -----

  /** The lesson opens the level's first order, and any order "Show me how" asked for. */
  private lessonDue(): boolean {
    if (!(LESSON_LEVELS as readonly number[]).includes(this.ctx.level)) return false;
    return this.lesson.queued || (this.index === -1 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once when the stall waits for her coins (the counter is cleared, the lesson plays
   * and the same order comes back), otherwise before the next order. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !(LESSON_LEVELS as readonly number[]).includes(this.ctx.level))
      return;
    this.lesson.queued = true;
    if (this.busy) return;
    this.busy = true;
    this.clearMat();
    this.index--;
    void this.next();
  }

  /**
   * Paying with coins worth more than one, by counting on. Guided (preschool, pre-K): the pet pays the first price with
   * the biggest coin first, saying its value and then counting on shell by shell ("five… six, seven"); then she pays the
   * second, tapping each coin while the total is said. Explain (school, level 3): the pet thinks aloud (start with the
   * biggest coin that fits, count on from it, not from one) and writes "5 + 2 = 7"; then it puts down the first coins of
   * the second price and she finishes it. Nothing in it is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const { watch, turn } = MONEY_LESSONS[this.ctx.level];
    this.resize(this.view);
    await this.ctx.teach?.(true);

    await this.lessonGood(watch.price);
    await this.ctx.say(explain ? 'shoplesson.think' : 'shoplesson.watch', { n: watch.price });
    await this.petCoins(watch.coins);
    if (explain) this.lessonSign(coinSentence(watch.coins));
    await this.ctx.say(explain ? 'shoplesson.why' : 'shoplesson.paid', { n: watch.price });
    await this.slideOver();
    await this.lessonGoodsAway();

    await this.lessonGood(turn.price);
    if (explain) {
      await this.ctx.say('shoplesson.faded', { n: turn.price });
      await this.petCoins(turn.petCoins);
      await this.herCoins(turn.price, 'shoplesson.fadedYou');
    } else {
      await this.ctx.say('shoplesson.together', { n: turn.price });
      await this.herCoins(turn.price, 'shoplesson.tapCoins');
    }
    const paid = this.onMat.map((c) => c.value);
    if (explain) this.lessonSign(coinSentence(paid));
    await this.ctx.tw.wait(0.4);
    await this.slideOver();
    await this.ctx.say(explain ? 'shoplesson.fadedYes' : 'shoplesson.yes', { n: turn.price });
    await this.lessonGoodsAway();
    await this.ctx.say(explain ? 'shoplesson.explainYou' : 'shoplesson.you');
    await this.ctx.teach?.(false);
    lesson.on = false;
    this.resize(this.view);
  }

  /** One good with its price tag on the stall, for a lesson's example. */
  private async lessonGood(price: number) {
    this.goods.removeChildren().forEach((c) => c.destroy({ children: true }));
    const good = STALLS[this.stallId].goods[0];
    const art = prop(good.kind, good.color);
    const place = goodPlacement(good.kind, 1, 0);
    art.scale.set(place.scale);
    art.position.set(place.x, place.y);
    const tag = tagArt(price);
    tag.position.set(art.x, -150);
    this.goods.addChild(art, tag);
    this.goods.alpha = 0;
    await this.ctx.tw.to(this.goods, { alpha: 1 }, { duration: 0.3 });
  }

  private async lessonGoodsAway() {
    await this.ctx.tw.to(this.goods, { alpha: 0 }, { duration: 0.3 });
    this.clearGhost();
  }

  /** The explain lesson's sum, written above the counter where a hint's faint coins would sit. */
  private lessonSign(text: string) {
    this.clearGhost();
    const t = label(text, 40, ink);
    t.position.set(0, -110);
    this.ghost.addChild(t);
  }

  /** The pet taps coins onto the counter, saying the first coin's value and then counting on shell by shell. */
  private async petCoins(coins: readonly number[]) {
    for (const value of coins) {
      const before = sum(this.onMat.map((c) => c.value));
      this.put(value, false);
      if (!before) await this.ctx.say('count', { n: value });
      else for (let k = 1; k <= value; k++) await this.ctx.say('count', { n: before + k });
      await this.ctx.tw.wait(0.25);
    }
  }

  /** Her step: she taps coins onto the counter until it holds `price` (`lessonCoin`). Never counted. */
  private herCoins(price: number, line: Parameters<GameContext['instruct']>[0]): Promise<void> {
    return new Promise<void>((done) => {
      const lesson = this.lesson;
      lesson.target = price;
      lesson.idle = 0;
      lesson.done = done;
      void this.ctx.instruct(line, { n: price });
    });
  }

  /**
   * A purse coin tapped in a lesson: in her step a coin that fits goes on with the total said aloud, and the step ends
   * when the counter holds the price; a coin that would be too much hops in the purse and the coin that fits glows.
   */
  private lessonCoin(value: number) {
    const lesson = this.lesson,
      price = lesson.target;
    if (price === null) return;
    lesson.idle = 0;
    const total = sum(this.onMat.map((c) => c.value));
    if (total + value > price) {
      sfx.squeak();
      const coin = this.purse.find((p) => p.value === value);
      if (coin) this.hop(coin.node, 1.25);
      this.glowCoin(price - total);
      void this.ctx.say('shoplesson.tooMuch');
      return;
    }
    this.coinGlow.visible = false;
    this.put(value);
    if (total + value < price) return;
    lesson.target = null;
    const done = lesson.done;
    lesson.done = null;
    done?.();
  }

  /** The purse coin that fits what is still to pay glows. */
  private glowCoin(rest: number) {
    const fits = coinThatFits(rest, this.plan.coins);
    const coin = this.purse.find((p) => p.value === fits);
    if (!coin) return;
    this.coinGlow.position.set(coin.node.x, coin.node.y);
    this.coinGlow.visible = true;
  }

  /** Every coin on the counter goes back to the purse. */
  private clearMat() {
    this.onMat.splice(0).forEach((c) => c.node.destroy({ children: true }));
    this.layoutMat();
    this.drawStrip();
    this.drawTotal();
    this.clearGhost();
  }

  private clearGhost() {
    this.ghost.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say('shop.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

class StallIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics();
    for (let i = 0; i < 4; i++) g.rect(-100 + i * 50, -200, 50, 34).fill(i % 2 ? 0xffffff : swatch.red.fill);
    g.rect(-96, -166, 10, 120).rect(86, -166, 10, 120).fill(wood.fill);
    g.roundRect(-110, -60, 220, 34, 10).fill(wood.fill).stroke({ width: 5, color: wood.line });
    c.addChild(g);
    const apple = prop('apple', 'red');
    apple.position.set(-40, -70);
    c.addChild(apple);
    const coin = coinArt(5);
    coin.position.set(50, -100);
    c.addChild(coin);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const good = GOODS[stickerGood(rng)];
  const art = prop(good.kind, good.color);
  art.scale.set(1.6);
  art.y = -20;
  c.addChild(art);
  [1, 2, 5].forEach((v, i) => {
    const coin = coinArt(v);
    coin.position.set(-70 + i * 70, 80);
    coin.scale.set(0.8);
    c.addChild(coin);
  });
  return c;
}

export const marketStall: GameModule = {
  id: 'market-stall',
  name: 'Market Stall',
  titleLine: 'game.market-stall',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['counting', 'money', 'adding', 'counting-on'],
  bands: ['preschool', 'prek', 'school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: ENTRY_LEVELS,
  describeLevel: (level) => PLANS[level - 1]?.name,
  music: STYLES.stickers,
  coplayHint: 'Take turns being the shopkeeper: "That will be 4, please!" and count the coins together.',
  offScreen: 'Play shop with real coins or buttons: price a few toys and pay for them.',
  hubIcon: () => new StallIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  // Twos (2) and fives (3) open with the pet's lesson: paying by counting on (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  create: (ctx) =>
    planFor(ctx.level).mode === 'shelf' ? new ShelfRound(ctx, { coinArt, tagArt }) : new MarketStall(ctx),
};
