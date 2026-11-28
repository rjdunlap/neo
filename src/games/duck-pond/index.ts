import { Container, Graphics, Circle, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { IllustratedDuck } from '../../art/friends/duck';
import { RAINBOW, swatch, wood } from '../../art/palette';
import { Backdrop, type BackdropStyle } from '../../art/scenery';
import { lessonStyle } from '../../app/lesson';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease, type Tweener } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { checkIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  LEVELS,
  BIG_DUCK_SPOT,
  FRIEND_SLOTS,
  HIDING_SLOTS,
  hidingRevealSlots,
  firstSeats,
  firstSign,
  firstStories,
  forwardCheck,
  forwardSentence,
  type FirstStory,
  numberSentence,
  stickerDucks,
  bankSize,
  duckMove,
  hidingPuzzle,
  howManyRounds,
  mixedKinds,
  mixedTotal,
  type HowManyRound,
  type Kind,
  type MixedRound,
  layoutFor,
  storySeats,
  zeroRoundAt,
  dotRows,
  padValues,
  PAD_DOT_GAP,
  PAD_DOT_R,
  PAD_DOT_Y,
  PAD_R,
  PAIR_BUTTON_R,
  planFor,
  SLOTS,
  story,
  tenStarts,
  doublesRounds,
  splitSeats,
  frameSeats,
  teenRounds,
  everyMove,
  everySeats,
  everyTotals,
  firstFreeSeat,
  keepVerdict,
  nextHintMove,
  roundDone,
  teenAnswer,
  teenPadRange,
  type TeenRound,
  type DoublesRound,
  type DuckPlan,
  type PondStory,
  padSpot,
  bankSpot,
  checkSpot,
  CHECK_HIT_R,
  CHECK_R,
  BANK_HIT_R,
  POND_HIT_R,
  lessonStory,
  LESSON_LEVELS,
  freeSlot,
  stopVerdict,
  enterY,
  pondCenter,
  pondDrawRx,
  signSpot,
  POND_RX,
  POND_RY,
  SPLIT_BRIDGE_HALF,
  type Seating,
  peekCounts,
  peekPond,
  peekMove,
  ringDuck,
  unringed,
  PEEK_HIT_R,
  PEEK_POND_RY,
  type PeekCover,
  type PeekGuess,
  type PeekPond,
  compareRounds,
  compareStart,
  compareSide,
  comparePairs,
  compareAnswer,
  compareMove,
  COMPARE_SCALE,
  COMPARE_POND_RY,
  type CompareRound,
  type CompareAnswer,
  pairsAnswer,
  pairsBankSpot,
  pairsCounts,
  pairsMove,
  pairSeat,
  loneDuck,
  type PairsAnswer,
} from './logic';
import { CardRow } from './every';
import { rangeFor } from '../../progress/difficulty';
import { HINT_AFTER } from '../../progress/coach';

const WATER = 0x7cc4f2;
const WATER_EDGE = 0x5aa9e0;
const LILY = { fill: 0x7cc463, line: 0x4a9a35 };

/** Level 13's one big duck, well over twice the size of a friend (half of any duck is under its ripple). */
const BIG_DUCK = 2.4;
/** Seconds of quiet while she counts the lesson's ducks before the next one glows. */
const LESSON_NUDGE = 6;

/** A round of play has one backdrop: the sunny pond, a golden evening, or a frog pond of deeper greens. Level and sticker are unaffected. */
const SCENES: Pick<BackdropStyle, 'sky' | 'hills'>[] = [
  { sky: [0x8fd3f7, 0xe9f7ff], hills: [0xc8ecb0, 0x9edb86] },
  { sky: [0xf7a58f, 0xffe9c2], hills: [0xb7d98f, 0x8cc470] },
  { sky: [0x9ad8d0, 0xe3f7e8], hills: [0x9fd88c, 0x6fc272] },
];

const kindWord = (k: Kind) => (k === 'frog' ? 'frogs' : 'ducks');

/** A duck's seat under the broad centre span of the footbridge (levels 11 and 20), unseen. */
const UNDER_BRIDGE = (i: number): [number, number] => [-90 + (i % 5) * 45, -16];
/**
 * Where level 20's ribbon sits on the duck art (its own units, before the duck's scale): a bow on the head, beside the
 * tuft, since the water ripple covers a swimming duck's neck.
 */
const RIBBON_AT: [number, number] = [40, -218];
const plural = (n: number) => `${n} duck${n === 1 ? '' : 's'}`;

/** A duck that waits on the bank, hops along an arc, and bobs on the water up to its middle. */
class Duck extends Container {
  readonly critter = new IllustratedDuck();
  /** Mixed ponds (levels 6–7): a frog on a lily pad takes this seat; the duck's own art stays hidden. */
  readonly frog?: Container;
  private frogLift = 0;
  swimming = false;
  pondOffset: [number, number] | null = null;
  /** Sitting this one out (for example once enough ducks are in). */
  resting = false;
  /** Its place in the bank's row, kept while it swims, so a duck sent back (levels 4–5) returns to where it stood. */
  home = 0;
  private readonly glowRing = new Graphics();
  private glowing = false;
  /** Level 17: the ring that marks a duck already counted, drawn around its head over the reeds. */
  private readonly ringMark = new Graphics();
  private readonly ripple = new Graphics()
    .ellipse(0, -6, 66, 26)
    .fill(WATER)
    .stroke({ width: 4, color: 0xbfe6ff });
  private clock = Math.random() * 6;
  private arc: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    t: number;
    dur: number;
    h: number;
    done: () => void;
  } | null = null;

  constructor(readonly kind: Kind = 'duck') {
    super();
    this.critter.scale.set(0.36);
    this.ripple.visible = false;
    this.ringMark.visible = false;
    this.addChild(this.glowRing, this.critter, this.ripple, this.ringMark);
    this.hitArea = new Circle(0, -46, 72);
    if (kind === 'frog') {
      this.critter.visible = false;
      const pad = new Graphics()
        .ellipse(0, -2, 62, 22)
        .fill(LILY.fill)
        .stroke({ width: 4, color: LILY.line });
      const frog = frogArt();
      frog.scale.set(0.9);
      frog.y = -4;
      this.frog = frog;
      this.addChild(pad, frog);
    }
  }

  /** The bob while she counts: a duck's hop, or a frog's lift off its lily pad. */
  bob(h = 0.5) {
    if (this.frog) this.frogLift = 1;
    else this.critter.hop(h);
  }

  /** The happy wiggle when a round is won. */
  cheer() {
    if (this.frog) this.frogLift = 1;
    else this.critter.cheer();
  }

  /** Still on its way along an arc (a tap then waits: a second hop would drop the first one's landing). */
  get hopping() {
    return this.arc !== null;
  }

  /** The hint at levels 4–5: a soft ring behind the duck to move next. */
  glow(on: boolean) {
    this.glowing = on;
    if (!on) this.glowRing.clear();
  }

  /** Level 17: ring this duck as counted (a crayon ring around its head), or take the ring off. */
  markCounted(on: boolean) {
    this.ringMark.visible = on;
    if (on)
      this.ringMark
        .clear()
        .ellipse(0, -74, 50, 44)
        .stroke({ width: 8, color: swatch.orange.fill })
        .ellipse(0, -74, 50, 44)
        .stroke({ width: 3, color: swatch.orange.line });
  }

  hopTo(x: number, y: number, duration = 0.65, height = 130): Promise<void> {
    return new Promise((done) => {
      this.arc = { x0: this.x, y0: this.y, x1: x, y1: y, t: 0, dur: duration, h: height, done };
      this.critter.hop(0.4);
    });
  }

  setSwimming(on: boolean) {
    this.swimming = on;
    this.ripple.visible = on;
  }

  hideUnderBridge() {
    this.critter.visible = false;
    this.ripple.visible = false;
  }

  /** Level 20: a red bow on the head marks a duck that came after the story began. */
  wearRibbon() {
    const bow = new Graphics()
      .poly([0, 0, -18, -10, -18, 10])
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line, join: 'round' })
      .poly([0, 0, 18, -10, 18, 10])
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line, join: 'round' })
      .circle(0, 0, 6)
      .fill(swatch.red.line);
    bow.position.set(RIBBON_AT[0], RIBBON_AT[1]);
    bow.scale.set(1.6);
    bow.rotation = 0.3;
    this.critter.wear(bow);
  }

  rest() {
    this.resting = true;
    this.critter.setMood('sleepy');
  }

  update(dt: number) {
    this.clock += dt;
    this.critter.update(dt);
    if (this.frog) {
      this.frogLift = Math.max(0, this.frogLift - dt * 2.5);
      this.frog.y = -4 - 30 * Math.sin(this.frogLift * Math.PI);
    }
    if (this.arc) {
      const a = this.arc;
      a.t = Math.min(1, a.t + dt / a.dur);
      this.x = a.x0 + (a.x1 - a.x0) * a.t;
      this.y = a.y0 + (a.y1 - a.y0) * a.t - Math.sin(Math.PI * a.t) * a.h;
      if (a.t >= 1) {
        this.arc = null;
        a.done();
      }
    }
    this.critter.y = this.swimming ? 6 + 3 * Math.sin(this.clock * 2.6) : 0;
    if (this.glowing)
      this.glowRing
        .clear()
        .circle(0, -46, 62 + 5 * Math.sin(this.clock * 8))
        .fill({ color: 0xfff3a0, alpha: 0.7 });
  }
}

/** A floating answer button. */
class Pad extends Container {
  readonly value: number;
  private readonly glowRing = new Graphics();
  private glowing = false;
  private shake = 0;
  private clock = 0;

  /** `dots`: the pad also carries its number as dots in fives under a smaller numeral (levels 6–7), so she can match dots to ducks before she reads. */
  constructor(value: number, dots = false) {
    super();
    this.value = value;
    const pad = new Graphics()
      .circle(0, 0, PAD_R)
      .fill(LILY.fill)
      .stroke({ width: 6, color: LILY.line })
      .poly([22, -30, 42, -58, 60, -26])
      .fill(WATER);
    const n = label(String(value), dots ? 48 : 64, 0xffffff);
    n.style.stroke = { color: LILY.line, width: dots ? 7 : 8, join: 'round' };
    // Dots are drawn up to ten (two rows of five); a level whose pads pass ten shows numerals only.
    if (dots && value <= 10) {
      n.y = value === 0 ? 0 : value > 5 ? -24 : -18;
      for (const [x, y] of dotRows(value, PAD_DOT_GAP))
        pad
          .circle(x, PAD_DOT_Y + y, PAD_DOT_R)
          .fill(swatch.yellow.fill)
          .stroke({ width: 2, color: swatch.yellow.line });
    }
    this.addChild(this.glowRing, pad, n);
    this.hitArea = new Circle(0, 0, 74);
  }

  glow(on: boolean) {
    this.glowing = on;
  }

  wobble() {
    this.shake = 1;
  }

  update(dt: number) {
    this.clock += dt;
    this.shake = Math.max(0, this.shake - dt * 2);
    this.rotation = 0.03 * Math.sin(this.clock * 1.5) + 0.25 * this.shake * Math.sin(this.shake * 20);
    this.glowRing.clear();
    if (this.glowing)
      this.glowRing.circle(0, 0, 80 + 5 * Math.sin(this.clock * 8)).fill({ color: 0xfff3a0, alpha: 0.7 });
  }
}

class DuckPond implements Game {
  private readonly plan: DuckPlan;
  private readonly backdrop: Backdrop;
  private readonly pond = new Graphics();
  private readonly bridge = new Graphics();
  private readonly sign = new Container();
  private readonly signText = label('', 76, 0x5a3a22);
  private readonly signDots = new Graphics();
  private readonly ducks = new Container();
  private readonly padLayer = new Container();
  private bank: Duck[] = [];
  /** How many ducks the bank was dealt this round: the row's length, which a duck's `home` place is counted in. */
  private bankCount = 0;
  private swimmers: Duck[] = [];
  private pads: Pad[] = [];
  private view: View;
  /** Half the pond's width: `POND_RX`, or wider while a round seats twenty (`Seating.pondRx`). */
  private pondRx = POND_RX;
  /** Half the pond's height: `POND_RY`, or taller while an upright view stacks twenty (`Seating.pondRy`). */
  private pondRy = POND_RY;
  private round = 0;
  private want = 0;
  private answer = 0;
  private pondStory: PondStory | null = null;
  /** Level 9: which round is the all-swim-away story (-1: none); unset until the first add round deals it. */
  private zeroRound: number | undefined;
  private misses = 0;
  private hints = 0;
  private wrongThisRound = 0;
  /**
   * The pet's lesson at level 8 (`src/app/lesson.ts`): `played` once it has opened the level, `queued` when "Show me how"
   * asks for it again, and while she counts the lesson's ducks with the pet, the ducks still to count and the quiet time
   * before the next one glows.
   */
  private readonly lesson: {
    played: boolean;
    queued: boolean;
    on: boolean;
    count: { left: Duck[]; said: number; idle: number; done: () => void } | null;
  } = { played: false, queued: false, on: false, count: null };
  /** Levels 6–7: how many ducks each round shows (zero is an empty pond). */
  private rounds: HowManyRound[] = [];
  /** Levels 6–7: this round's pond holds frogs too, and she counts one kind. */
  private mixed: MixedRound | null = null;
  /** The layout this round's ducks were dealt (read by the browser check). */
  layoutKind = 'none';
  /** Make-ten levels: how many ducks each round starts with. */
  private starts: number[] = [];
  /** Level 14: the level's doubles rounds still to come, and this round's two sides. */
  private doubles: DoublesRound[] = [];
  sides: DoublesRound | null = null;
  /** Level 15: the level's rounds still to come, and this round (a full ten and some more). */
  private teens: TeenRound[] = [];
  teen: TeenRound | null = null;
  /** Level 16: this round's total, the right counts kept so far, who sits where, and how the round is going. */
  private every: {
    total: number;
    found: Set<number>;
    seats: ReturnType<typeof everySeats>;
    left: (Duck | null)[];
    right: (Duck | null)[];
    /** Keeps of splits already found, in a row; the second glows a duck. */
    again: number;
    hinted: boolean;
    saidFirst: boolean;
  } | null = null;
  /** Level 17: the counts still to come, and this round's pond: hiding places, peekers, rings and the guess. */
  private peekQueue: number[] = [];
  private peek: {
    pond: PeekPond;
    covers: { g: Graphics; at: [number, number] }[];
    guessed: boolean;
    guesses: { button: RoundButton; guess: PeekGuess }[];
    /** Indexes into `swimmers` (counting order), in the order she ringed them. */
    rung: number[];
  } | null = null;
  /** Level 18: the rounds still to come, and this round: the ducks on each side, whether they have paired up, and the targets. */
  private compares: CompareRound[] = [];
  private cmp: {
    round: CompareRound;
    left: Duck[];
    right: Duck[];
    paired: boolean;
    sides: { area: Container; flash: Graphics; side: 'left' | 'right' }[];
    same: RoundButton;
  } | null = null;
  /** Level 18: the ring that pulses around the right side or "the same" after two misses. */
  private readonly cmpRing = new Graphics();
  private readonly pairMarks = new Graphics();
  private pairsQueue: number[] = [];
  /** Level 20: the stories still to come, this round's story, and the ducks who were here first (under the bridge). */
  private firstQueue: FirstStory[] = [];
  private firstStory: FirstStory | null = null;
  private firstDucks: Duck[] = [];
  private pairButtons: Record<PairsAnswer, RoundButton> | null = null;
  private readonly parade = { turn: 0 };
  private readonly cardRow: CardRow;
  private busy = true;
  private finished = false;
  /** Level 20: the sign shakes a moment when a guess played forwards misses the number now. */
  private signShake = 0;
  /** Level 13: the one big duck, and the layer over the whole screen whose touch brings her a friend. */
  private bigDuck: Duck | null = null;
  /** Levels 4–5: "That's enough!", and the ring that glows behind it as a hint once the pond holds the number. */
  private check: RoundButton | null = null;
  private readonly checkRing = new Graphics();
  private readonly touch = new Container();
  /** Level 13: friends called so far (the count), quiet time since the last touch, and when a spare touch last quacked. */
  private friends = 0;
  private idle = 0;
  private quackAt = -1;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.view = ctx.view;
    this.backdrop = ctx.track(
      new Backdrop(
        { ...SCENES[ctx.rng.int(0, SCENES.length - 1)], horizon: 0.42, clouds: 3, sun: true, seed: 33 },
        ctx.view,
      ),
    );
    const board = new Graphics()
      .rect(-8, 40, 16, 110)
      .fill(wood.line)
      .roundRect(-110, -66, 220, 132, 18)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    this.signText.y = -14;
    this.sign.addChild(board, this.signText, this.signDots);
    this.sign.visible = false;
    this.pairMarks.eventMode = this.cmpRing.eventMode = 'none';
    // Ducks lower on the screen (nearer to us) draw in front.
    this.ducks.sortableChildren = true;
    this.cardRow = new CardRow(ctx.tw);
    ctx.stage.addChild(
      this.backdrop,
      this.pond,
      this.pairMarks,
      this.sign,
      this.bridge,
      this.ducks,
      this.padLayer,
      this.cardRow,
      this.cmpRing,
    );
    if (this.plan.mode === 'every') {
      // Level 16: the check keeps the split on the pond (lit only while both sides hold a duck).
      this.check = new RoundButton(checkIcon(), swatch.green, CHECK_R, () => void this.keepSplit());
      this.check.visible = false;
      ctx.stage.addChild(this.check);
    } else if (this.plan.stop) {
      this.check = new RoundButton(checkIcon(), swatch.green, CHECK_R, () => void this.pressCheck());
      this.check.visible = this.checkRing.visible = false;
      ctx.stage.addChild(this.checkRing, this.check);
    }
    if (this.plan.mode === 'friends') {
      // Lap's level: the big duck is on the pond from the start, and a layer over the whole screen takes every touch.
      const big = new Duck();
      big.scale.set(BIG_DUCK);
      big.eventMode = 'none';
      big.setSwimming(true);
      this.bigDuck = big;
      this.ducks.addChild(big);
      onTap(this.touch, (e) => this.anywhere(e), { cooldown: 60 });
      this.touch.cursor = 'default';
      ctx.stage.addChild(this.touch);
    }
  }

  private get tw(): Tweener {
    return this.ctx.tw;
  }

  start() {
    void this.nextRound();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const { x, y } = this.pondCenter();
    const g = this.pond.clear();
    // A round seating twenty widens the pond; its lily pads and reeds keep their places relative to the rim.
    const rx = pondDrawRx(v, this.pondRx);
    const ry = this.pondRy;
    const k = rx / POND_RX;
    g.ellipse(x, y, rx, ry).fill(WATER).stroke({ width: 10, color: WATER_EDGE });
    g.ellipse(x - 40 * k, y - 20, 300 * k, 80).fill({ color: 0xffffff, alpha: 0.12 });
    for (const [dx, dy, r] of [
      [-330, 50, 28],
      [310, 70, 24],
      [-280, -70, 20],
    ]) {
      g.circle(x + dx * k, y + dy, r)
        .fill(LILY.fill)
        .stroke({ width: 4, color: LILY.line });
    }
    for (const [dx, h] of [
      [-410, 120],
      [-395, 90],
      [405, 110],
      [420, 80],
    ]) {
      // Reeds stand just outside the rim, however wide the pond.
      const rx0 = x + Math.sign(dx) * Math.min(rx + Math.abs(dx) - POND_RX, v.w / 2 - 12);
      g.moveTo(rx0, y + 60)
        .quadraticCurveTo(rx0 + 6, y + 60 - h / 2, rx0 - 4, y + 60 - h)
        .stroke({ width: 7, color: 0x4a9a35, cap: 'round' });
      g.ellipse(rx0 - 4, y + 60 - h, 7, 20).fill(0x8f6142);
    }
    const bridge = this.bridge.clear();
    if (this.plan.split) {
      // A footbridge from the far bank to the near one, splitting the pond into a left and a right side.
      const half = SPLIT_BRIDGE_HALF;
      bridge
        .roundRect(x - half, y - ry - 14, half * 2, ry * 2 + 28, 10)
        .fill(wood.fill)
        .stroke({ width: 6, color: wood.line });
      for (let py = y - ry + 20; py < y + ry; py += 36)
        bridge
          .moveTo(x - half + 6, py)
          .lineTo(x + half - 6, py)
          .stroke({ width: 4, color: wood.line });
    } else {
      // Hiding ducks: the bridge spans the middle, seen from the front.
      bridge.rect(x - 190, y - 58, 28, 138).fill(wood.line);
      bridge.rect(x + 162, y - 58, 28, 138).fill(wood.line);
      bridge
        .roundRect(x - 220, y - 58, 440, 34, 8)
        .fill(wood.fill)
        .stroke({ width: 6, color: wood.line });
      bridge
        .roundRect(x - 220, y - 8, 440, 46, 8)
        .fill(wood.fill)
        .stroke({ width: 6, color: wood.line });
    }
    bridge.visible = this.plan.mode === 'hide' || this.plan.mode === 'first' || !!this.plan.split;
    const sg = signSpot(v);
    this.sign.position.set(sg.x, sg.y);
    const ck = checkSpot(v);
    this.check?.position.set(ck.x, ck.y);
    this.checkRing.position.set(ck.x, ck.y);
    this.layoutBank();
    this.layoutPads();
    this.cardRow.layout(v);
    this.touch.hitArea = new Rectangle(0, 0, v.w, v.h);
    if (this.bigDuck) {
      this.bigDuck.position.set(x + BIG_DUCK_SPOT[0], y + BIG_DUCK_SPOT[1]);
      this.bigDuck.zIndex = this.bigDuck.y;
    }
    this.swimmers.forEach((d, i) => {
      const slot = d.pondOffset ?? SLOTS[i];
      d.position.set(x + slot[0], y + slot[1]);
    });
    if (this.cmp) this.layoutCompare();
    if (this.pairButtons) this.layoutPairs();
    if (this.peek) {
      for (const c of this.peek.covers) c.g.position.set(x + c.at[0], y + c.at[1]);
      this.peek.guesses.forEach(({ button }, i) => {
        const at = padSpot(v, i, 2);
        button.position.set(at.x, at.y);
      });
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.bigDuck?.update(dt);
    // Level 13: while she has not touched for a while, the big duck hops, an invitation without words. It counts nothing.
    if (this.bigDuck && !this.finished && this.friends < this.plan.max) {
      this.idle += dt;
      if (this.idle > 4) {
        this.idle = 0;
        this.bigDuck.critter.hop(0.5);
      }
    }
    for (const d of [...this.bank, ...this.swimmers]) d.update(dt);
    for (const p of this.pads) p.update(dt);
    this.signShake = Math.max(0, this.signShake - dt * 2);
    this.sign.rotation = 0.12 * this.signShake * Math.sin(this.signShake * 24);
    this.nudgeLessonCount(dt);
    const ring = this.checkRing.clear();
    if (this.check?.visible && this.wrongThisRound >= HINT_AFTER && this.swimmers.length === this.want)
      ring.circle(0, 0, CHECK_HIT_R + 4 + 5 * Math.sin(this.clock * 8)).fill({ color: 0xfff3a0, alpha: 0.7 });
    this.drawCompareHint();
    if (this.parade.turn > 0) {
      const { x, y } = this.pondCenter();
      const dx = 62 * Math.sin(this.parade.turn);
      const dy = 27 * (1 - Math.cos(this.parade.turn));
      this.swimmers.forEach((d, i) => {
        const [seatX, seatY] = pairSeat(i);
        d.position.set(x + seatX + dx, y + seatY - dy);
        d.zIndex = d.y;
      });
    }
  }

  /** The ghost finger on the how-to card: send the ducks in (all of them, or as many as the sign says), or touch the lily pad with the answer. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const move = duckMove(
      this.plan,
      this.bank.filter((d) => !d.resting).length,
      this.swimmers.length,
      this.want,
      this.pads.map((p) => p.value),
      this.answer,
    );
    if (this.plan.mode === 'every') return this.everyIntent();
    if (this.plan.mode === 'peek') return this.peekIntent();
    if (this.plan.mode === 'compare') return this.compareIntent();
    if (this.plan.mode === 'pairs') return this.pairsIntent();
    if (move === null) return null;
    if (move === 'check') return this.check ? { tap: { on: this.check } } : null;
    // Level 13: the finger touches the water or the grass well away from the big duck, to show that anywhere will do.
    if (move === 'duck' && this.bigDuck)
      return {
        tap: {
          on: this.touch,
          x: this.view.w / 2 + (this.friends % 2 ? 1 : -1) * Math.min(300, this.view.w * 0.32),
          y: this.view.h * 0.78,
        },
        pause: 0.4,
      };
    if (move === 'duck')
      return {
        tap: {
          on: (this.plan.mode === 'bye'
            ? this.swimmers[0]
            : this.bank.find((d) => !d.resting && !d.hopping))!,
          y: -46,
        },
      };
    return { tap: { on: this.pads[move.pad] } };
  }

  destroy() {}

  private pondCenter() {
    return pondCenter(this.view);
  }

  // ----- ducks coming and going -----

  private spawnBank(n: number) {
    this.bankCount = n;
    this.bank = Array.from({ length: n }, (_, i) => {
      const d = new Duck();
      d.home = i;
      if (this.plan.mode === 'pairs') d.hitArea = new Circle(0, -46, POND_HIT_R);
      onTap(d, () => void (this.swimmers.includes(d) ? this.sendBack(d) : this.tapBank(d)), {
        cooldown: 300,
      });
      this.ducks.addChild(d);
      return d;
    });
    this.layoutBank();
    this.bank.forEach((d, i) => {
      d.scale.set(0);
      void this.tw.to(d.scale, { x: 1, y: 1 }, { duration: 0.35, delay: i * 0.08, ease: ease.outBack });
    });
  }

  /** Each waiting duck stands at its own place in the row it was dealt in, so the row never shifts as ducks come and go. */
  private layoutBank() {
    const v = this.view;
    for (const d of this.bank) {
      if (d.hopping) continue;
      const spot = this.plan.mode === 'pairs' ? pairsBankSpot : bankSpot;
      const at = spot(v, d.home, this.bankCount);
      d.position.set(at.x, at.y);
      d.zIndex = 10000;
    }
  }

  /** A duck hops from wherever it is into the next free spot on the pond. */
  private async swimIn(d: Duck, slot = SLOTS[this.swimmers.length % SLOTS.length]) {
    d.pondOffset = slot;
    this.swimmers.push(d);
    this.bank = this.bank.filter((b) => b !== d);
    const { x, y } = this.pondCenter();
    await d.hopTo(x + slot[0], y + slot[1]);
    if (d.destroyed) return;
    // A resize during the hop (a phone turned) moved the pond: land on the slot where it is now.
    const now = this.pondCenter();
    d.position.set(now.x + slot[0], now.y + slot[1]);
    d.setSwimming(true);
    d.zIndex = d.y;
    sfx.splash();
    this.ctx.particles.burst(d.x, d.y - 10, {
      colors: [0xffffff, 0xbfe6ff],
      count: 10,
      speed: [80, 220],
      gravity: 500,
      size: [0.2, 0.4],
      life: [0.4, 0.7],
    });
  }

  /**
   * Ducks arriving from off-screen straight into the pond (no tapping needed). A `Seating`'s `scale` draws counted-only
   * ducks smaller, and its `pondRx` widens the pond first (twenty seats).
   */
  private async arrive(
    n: number,
    slots?: readonly [number, number][],
    seating?: Pick<Seating, 'scale' | 'pondRx' | 'pondRy'>,
    fromRight = false,
    kinds?: readonly Kind[],
  ) {
    if (seating && this.sizePond(seating)) {
      this.resize(this.view);
    }
    for (let i = 0; i < n; i++) {
      const d = new Duck(kinds?.[i]);
      d.scale.set(seating?.scale ?? 1);
      d.position.set(fromRight ? this.view.w + 80 : -80, enterY(this.view));
      this.ducks.addChild(d);
      await this.swimIn(d, slots?.[i]);
    }
  }

  /** Takes the pond size a seating asks for; true when it changed, so the pond is drawn again. */
  private sizePond(seats: Pick<Seating, 'pondRx' | 'pondRy'>): boolean {
    const ry = seats.pondRy ?? POND_RY;
    const changed = seats.pondRx !== this.pondRx || ry !== this.pondRy;
    this.pondRx = seats.pondRx;
    this.pondRy = ry;
    return changed;
  }

  /** Level 15: a full ten pops onto the pond at once, with one splash, rather than hopping in one by one. */
  private async arriveTen(seats: Seating) {
    if (this.sizePond(seats)) {
      this.resize(this.view);
    }
    const { x, y } = this.pondCenter();
    const ten = seats.slots.slice(0, 10).map((slot, i) => {
      const d = new Duck();
      d.pondOffset = slot;
      d.position.set(x + slot[0], y + slot[1]);
      d.setSwimming(true);
      d.zIndex = d.y;
      d.scale.set(0);
      this.ducks.addChild(d);
      this.swimmers.push(d);
      return this.tw.to(
        d.scale,
        { x: seats.scale, y: seats.scale },
        { duration: 0.35, delay: i * 0.03, ease: ease.outBack },
      );
    });
    sfx.splash();
    this.ctx.particles.burst(x - 200, y - 10, {
      colors: [0xffffff, 0xbfe6ff],
      count: 24,
      speed: [100, 300],
      gravity: 500,
      size: [0.2, 0.45],
      life: [0.5, 0.8],
    });
    await Promise.all(ten);
  }

  /** Level 15: the ones swim in from the right a little apart, into the second ten-frame. */
  private async arriveOnes(n: number, seats: Seating) {
    await Promise.all(
      Array.from({ length: n }, (_, i) =>
        this.tw.wait(i * 0.22).then(() => {
          const d = new Duck();
          d.scale.set(seats.scale);
          d.position.set(this.view.w + 80, enterY(this.view));
          this.ducks.addChild(d);
          return this.swimIn(d, seats.slots[10 + i]);
        }),
      ),
    );
  }

  /** Ducks beneath the bridge are real, but the bridge hides their count. */
  private async arriveHiding(visible: number, hidden: number) {
    for (let i = 0; i < visible; i++) {
      const d = new Duck();
      d.position.set(-80, enterY(this.view));
      this.ducks.addChild(d);
      await this.swimIn(d, HIDING_SLOTS[i]);
    }
    for (let i = 0; i < hidden; i++) {
      const d = new Duck();
      d.position.set(-80, enterY(this.view));
      this.ducks.addChild(d);
      await this.swimIn(d, UNDER_BRIDGE(i));
      d.hideUnderBridge();
    }
  }

  /** Everyone on the water paddles off to the right. */
  private async swimAway(ducks = this.swimmers) {
    const leaving = [...ducks];
    this.swimmers = this.swimmers.filter((d) => !leaving.includes(d));
    // A duck paddling past must not catch the touch meant for one it passes.
    for (const d of leaving) d.eventMode = 'none';
    await Promise.all(
      leaving.map(async (d, i) => {
        await this.tw.to(d, { x: this.view.w + 120 }, { duration: 1.4 + i * 0.05, ease: ease.inQuad });
        d.destroy({ children: true });
      }),
    );
  }

  private clearBank() {
    for (const d of this.bank) {
      void this.tw.to(d, { alpha: 0 }, { duration: 0.3 }).then(() => d.destroy({ children: true }));
    }
    this.bank = [];
  }

  private quackChorus() {
    this.swimmers.forEach(
      (d, i) =>
        void this.tw.wait(i * 0.12).then(() => {
          d.cheer();
          if (i < 4) {
            if (d.kind === 'frog') sfx.croak();
            else sfx.animal('quack');
          }
        }),
    );
  }

  /** Each swimming duck bobs in turn while the voice counts. */
  private async countAloud() {
    // A mixed pond: only the kind she was asked about is counted, in the pond's own order.
    const counted = this.mixed ? this.swimmers.filter((d) => d.kind === this.mixed!.ask) : this.swimmers;
    for (let i = 0; i < counted.length; i++) {
      counted[i].bob();
      sfx.bell(5 + (i % 5), 0.15);
      await this.ctx.say('count', { n: i + 1 });
    }
  }

  // ----- the rounds -----

  private async nextRound() {
    this.busy = true;
    this.wrongThisRound = 0;
    const p = this.plan;
    const rng = this.ctx.rng;
    if (p.mode === 'along') {
      this.spawnBank(p.max);
      if (this.lessonDue()) await this.showAlong();
      if (this.round === 0) await this.ctx.instruct('duck.along');
      this.busy = false;
      return;
    }
    if (p.mode === 'bye') {
      for (let i = 0; i < p.max; i++) {
        const d = new Duck();
        // Five ducks sit 106 units apart, so each target is a 106-unit circle that stays its own.
        d.hitArea = new Circle(0, -46, POND_HIT_R);
        d.position.set(-80, enterY(this.view));
        this.ducks.addChild(d);
        onTap(d, () => void this.tapSwimmer(d), { cooldown: 300 });
        await this.swimIn(d);
      }
      if (this.round === 0) await this.ctx.instruct('duck.byeTap');
      this.busy = false;
      return;
    }
    if (p.mode === 'friends') {
      // Nothing holds her: the first touch counts while the line is still being said.
      this.busy = false;
      void this.ctx.instruct('duck.friends');
      return;
    }
    if (p.mode === 'make') {
      this.want = rng.int(p.min, p.max);
      this.showSign(this.want, !!p.dots);
      this.spawnBank(bankSize(p));
      await this.ctx.instruct(p.stop ? 'duck.makeStop' : 'duck.make', { n: plural(this.want) });
      if (this.check) {
        this.check.visible = this.checkRing.visible = true;
        this.check.scale.set(0);
        void this.tw.to(this.check.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
      }
      this.busy = false;
      return;
    }
    if (p.mode === 'howmany') {
      if (p.layouts) {
        // Levels 6–7: a dice face, two rows of five or a scatter, and sometimes an empty pond (never first).
        if (!this.rounds.length) this.rounds = howManyRounds(rng, p);
        const next = this.rounds.shift()!;
        this.answer = next.answer;
        this.mixed = next.mixed ?? null;
        const total = next.mixed ? mixedTotal(next.mixed) : next.answer;
        const { kind, slots } = layoutFor(rng, p, total);
        this.layoutKind = kind;
        if (next.mixed) await this.arrive(total, slots, undefined, false, mixedKinds(rng, next.mixed));
        else if (this.answer) await this.arrive(this.answer, slots);
        else await this.tw.wait(0.8);
      } else {
        this.answer = rng.int(p.min, p.max);
        await this.arrive(this.answer);
      }
      if (this.mixed) await this.ctx.instruct('duck.howmanyKind', { kind: kindWord(this.mixed.ask) });
      else await this.ctx.instruct('duck.howmany');
      this.showPads(this.answer);
      this.busy = false;
      return;
    }
    if (p.mode === 'ten') {
      if (!this.starts.length) this.starts = tenStarts(rng, p);
      const a = this.starts.shift()!;
      this.answer = 10 - a;
      await this.arrive(a);
      await this.ctx.instruct('duck.ten', { a });
      this.showPads(this.answer);
      this.busy = false;
      return;
    }
    if (p.mode === 'double') {
      // The left side swims in from the left, then the right side from the right, each side seated by the bridge.
      if (!this.doubles.length) this.doubles = doublesRounds(rng, p);
      const sides = this.doubles.shift()!;
      this.sides = sides;
      this.answer = sides.left + sides.right;
      const seats = splitSeats(sides.left, sides.right);
      await this.arrive(sides.left, seats.slots.slice(0, sides.left), seats);
      await this.arrive(sides.right, seats.slots.slice(sides.left), seats, true);
      // Each side bobs as the line names it, so "this side" and "that side" point somewhere.
      for (const d of this.swimmers.slice(0, sides.left)) d.critter.hop(0.5);
      void this.tw.wait(1.2).then(() => {
        for (const d of this.swimmers.slice(sides.left)) if (!d.destroyed) d.critter.hop(0.5);
      });
      await this.ctx.instruct('duck.double', { a: plural(sides.left), b: sides.right });
      this.showPads(this.answer);
      this.busy = false;
      return;
    }
    if (p.mode === 'every') {
      await this.startEvery();
      return;
    }
    if (p.mode === 'peek') {
      await this.startPeek();
      return;
    }
    if (p.mode === 'pairs') {
      await this.startPairs();
      return;
    }
    if (p.mode === 'compare') {
      await this.startCompare();
      return;
    }
    if (p.mode === 'teen') {
      // A full ten arrives at once, then the ones swim into the second frame; in turn, ask the whole or the ones.
      if (!this.teens.length) this.teens = teenRounds(rng, p);
      const t = this.teens.shift()!;
      this.teen = t;
      this.answer = teenAnswer(t);
      const total = 10 + t.ones;
      const seats = frameSeats(total, !!this.view.upright);
      if (t.ask === 'ones') this.showSign(total, false);
      await this.arriveTen(seats);
      await this.ctx.say('duck.fullTen');
      await this.arriveOnes(t.ones, seats);
      if (t.ask === 'ones') {
        for (const d of this.swimmers.slice(0, 10)) d.critter.hop(0.5);
        void this.tw.wait(1.4).then(() => {
          for (const d of this.swimmers.slice(10)) if (!d.destroyed) d.critter.hop(0.5);
        });
      }
      await this.ctx.instruct(t.ask === 'total' ? 'duck.teen' : 'duck.teenSplit', { b: t.ones, total });
      this.showPads(this.answer);
      this.busy = false;
      return;
    }
    if (p.mode === 'first') {
      await this.startFirst();
      return;
    }
    if (p.mode === 'hide') {
      const puzzle = hidingPuzzle(rng, p);
      this.answer = puzzle.hidden;
      this.want = puzzle.total;
      this.showSign(puzzle.total, false);
      await this.arriveHiding(puzzle.visible, puzzle.hidden);
      await this.ctx.instruct('duck.hiding', { total: puzzle.total, visible: puzzle.visible });
      this.showPads(this.answer);
      this.busy = false;
      return;
    }
    // add / take away
    if (this.lessonDue()) await this.teachAdding();
    // Level 9 may have one "they all swim away" round (never first), whose answer is zero.
    if (this.zeroRound === undefined) this.zeroRound = zeroRoundAt(rng, p);
    const s = story(rng, p, this.round === this.zeroRound);
    const { a, b, away, answer } = s;
    this.answer = answer;
    this.pondStory = s;
    const { kind, slots } = storySeats(rng, p, s);
    this.layoutKind = kind;
    if (away) {
      await this.arrive(a, slots);
      await this.ctx.say('duck.away', { a, b });
      await this.swimAway(this.swimmers.slice(-b));
    } else {
      await this.arrive(a, slots);
      await this.ctx.say('duck.more', { a, b });
      await this.arrive(b, slots.slice(a));
    }
    await this.ctx.instruct('duck.now');
    this.showPads(this.answer);
    this.busy = false;
  }

  private async tapBank(d: Duck) {
    if (this.busy || d.resting || !this.bank.includes(d)) return;
    const p = this.plan;
    if (p.mode === 'pairs') {
      d.eventMode = 'none';
      const swim = this.swimIn(d, pairSeat(this.swimmers.length));
      if (this.bank.length === 0) {
        this.busy = true;
        await swim;
        await this.askPairs();
      }
      return;
    }
    if (p.mode === 'along') {
      const n = this.swimmers.length + 1;
      void this.swimIn(d);
      void this.ctx.say('count', { n });
      if (this.bank.length === 0) {
        this.busy = true;
        await this.tw.wait(1.1);
        await this.roundWon(n);
      }
      return;
    }
    if (p.mode === 'make' && p.stop) {
      // Levels 4–5: she decides when it is enough, so every duck may go in; each takes the first free place on the pond.
      if (d.hopping) return;
      const n = this.swimmers.length + 1;
      d.hitArea = new Circle(0, -46, POND_HIT_R);
      void this.swimIn(d, SLOTS[freeSlot(this.swimmers.map((w) => SLOTS.indexOf(w.pondOffset!)))]);
      void this.ctx.say('count', { n });
      this.refreshHint();
      return;
    }
    if (p.mode === 'make') {
      const n = this.swimmers.length + 1;
      void this.swimIn(d);
      void this.ctx.say('count', { n });
      if (n === this.want) {
        // Enough! The rest sit this one out, so there's no way to overshoot.
        this.busy = true;
        this.bank.forEach((b) => b.rest());
        await this.tw.wait(1.1);
        void this.ctx.say('duck.made', { n: plural(n) });
        await this.roundWon(n, false);
      }
    }
  }

  /** Levels 4–5: a duck tapped on the pond hops back to its place on the bank, a free undo that counts nothing. */
  private async sendBack(d: Duck) {
    if (this.busy || !this.plan.stop || !d.swimming || d.hopping) return;
    this.swimmers = this.swimmers.filter((w) => w !== d);
    this.bank.push(d);
    d.setSwimming(false);
    d.pondOffset = null;
    d.hitArea = new Circle(0, -46, BANK_HIT_R);
    d.zIndex = 10000;
    sfx.animal('quack');
    void this.ctx.say('duck.back', { count: plural(this.swimmers.length) });
    this.refreshHint();
    const at = bankSpot(this.view, d.home, this.bankCount);
    await d.hopTo(at.x, at.y, 0.55, 110);
    if (d.destroyed) return;
    // A resize during the hop moved the bank: stand where its place is now.
    const now = bankSpot(this.view, d.home, this.bankCount);
    d.position.set(now.x, now.y);
  }

  /** Levels 4–5: "That's enough!" Just the sign's number ends the round; too few or too many is a gentle miss, counted aloud. */
  private async pressCheck() {
    if (this.busy || this.finished || !this.check?.visible) return;
    this.busy = true;
    // A duck still on its way counts once it lands.
    while ([...this.swimmers, ...this.bank].some((d) => d.hopping)) await this.tw.wait(0.1);
    const n = this.swimmers.length;
    if (stopVerdict(n, this.want) === 'right') {
      this.check.visible = this.checkRing.visible = false;
      for (const d of [...this.bank, ...this.swimmers]) d.glow(false);
      this.bank.forEach((b) => b.rest());
      void this.ctx.say('duck.made', { n: plural(n) });
      await this.roundWon(n, false);
      return;
    }
    this.misses++;
    this.wrongThisRound++;
    sfx.boing();
    if (n) {
      await this.ctx.say('duck.countus');
      await this.countAloud();
    }
    await this.ctx.say(n ? 'duck.extra' : 'duck.extraNone', { count: plural(n), n: this.want });
    // From the second miss the duck to move glows (or the check, once the number is there); the question counts one hint.
    if (this.wrongThisRound === HINT_AFTER) this.hints++;
    this.refreshHint();
    this.busy = false;
  }

  /** The hint at levels 4–5, kept up to date as ducks come and go: a waiting duck glows while too few swim, a swimmer while too many. */
  private refreshHint() {
    for (const d of [...this.bank, ...this.swimmers]) d.glow(false);
    if (!this.plan.stop || this.wrongThisRound < HINT_AFTER) return;
    const verdict = stopVerdict(this.swimmers.length, this.want);
    if (verdict === 'few') (this.bank.find((d) => !d.hopping) ?? this.bank[0])?.glow(true);
    if (verdict === 'many') this.swimmers[this.swimmers.length - 1]?.glow(true);
  }

  /** Bye-bye ducks: the tapped duck waves and swims off, the voice counts down, and the last one brings them all back. */
  private async tapSwimmer(d: Duck) {
    if (this.busy || !this.swimmers.includes(d)) return;
    d.critter.cheer();
    sfx.animal('quack');
    const left = this.swimmers.length - 1;
    const gone = this.swimAway([d]);
    void this.ctx.say(left ? 'duck.bye' : 'duck.byeAll', { n: left });
    if (left > 0) return;
    this.busy = true;
    await gone;
    await this.tw.wait(0.5);
    await this.ctx.say('duck.callback');
    await this.arrive(this.plan.max);
    await this.countAloud();
    await this.roundWon(this.plan.max, false);
  }

  /** Level 13: any touch has the big duck quack and brings the next friend swimming in, with the count; after the fifth, a touch gets a quack. */
  private anywhere(e: FederatedPointerEvent) {
    const big = this.bigDuck;
    if (!big) return;
    this.idle = 0;
    // After the fifth (and through the confetti), a touch only quacks.
    if (this.busy || this.finished || this.friends >= this.plan.max) {
      // A spare touch is answered, never ignored, and counts nothing.
      if (this.clock - this.quackAt < 0.25) return;
      this.quackAt = this.clock;
      big.critter.cheer();
      sfx.animal('quack');
      const at = this.ctx.stage.toLocal(e.global);
      this.ctx.particles.burst(at.x, at.y, {
        colors: [0xffffff, 0xbfe6ff],
        count: 6,
        speed: [60, 160],
        gravity: 400,
        size: [0.2, 0.35],
        life: [0.3, 0.5],
      });
      return;
    }
    const n = ++this.friends;
    big.critter.cheer();
    sfx.animal('quack');
    this.showSign(n, true);
    void this.ctx.say('count', { n });
    const d = new Duck();
    d.eventMode = 'none';
    // Friends come from the side she did not just see one come from: left, right, left…
    d.position.set(n % 2 ? -80 : this.view.w + 80, enterY(this.view));
    this.ducks.addChild(d);
    const swum = this.swimIn(d, FRIEND_SLOTS[n - 1]);
    if (n < this.plan.max) return;
    this.busy = true;
    void swum.then(() => this.allFriends());
  }

  /** Level 13: all five friends are in; everyone quacks, then the pond celebrates. */
  private async allFriends() {
    await this.tw.wait(0.5);
    this.bigDuck?.critter.cheer();
    this.quackChorus();
    sfx.sparkle();
    await this.ctx.say('duck.friendsAll');
    await this.tw.wait(0.4);
    void this.finale();
  }

  private async roundWon(n: number, announce = true) {
    const line = this.mixed?.ask === 'frog' ? 'duck.totalFrogs' : 'duck.total';
    this.quackChorus();
    this.ctx.pet.cheer();
    sfx.sparkle();
    if (announce) await this.ctx.say(line, { n });
    else await this.tw.wait(1.2);
    await this.tw.wait(0.4);
    this.clearBank();
    this.hideSign();
    this.cardRow.reset(0);
    await this.swimAway();
    this.round++;
    // The how-to card shows the first two rounds in these longer modes.
    const short =
      this.plan.mode === 'every' ||
      this.plan.mode === 'compare' ||
      this.plan.mode === 'pairs' ||
      this.plan.mode === 'first';
    const rounds = short && this.ctx.demo ? 2 : this.plan.rounds;
    if (this.round >= rounds) void this.finale();
    else void this.nextRound();
  }

  private showSign(n: number, dots: boolean) {
    this.sign.visible = true;
    this.signText.style.fontSize = 76;
    this.signText.text = String(n);
    this.signText.y = dots ? -18 : 0;
    const g = this.signDots.clear();
    if (dots)
      for (let i = 0; i < n; i++)
        g.circle((i - (n - 1) / 2) * 26, 40, 9)
          .fill(swatch.yellow.fill)
          .stroke({ width: 3, color: swatch.yellow.line });
    this.sign.scale.set(0);
    void this.tw.to(this.sign.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
  }

  private async showSentence(a: number, b: number, away = false) {
    this.showSign(0, false);
    this.signText.style.fontSize = 32;
    this.signText.text = numberSentence(a, b, away);
    await this.ctx.say(away ? 'duck.minus' : 'duck.plus', { a, b, n: away ? a - b : a + b });
  }

  private hideSign() {
    this.sign.visible = false;
  }

  private showPads(answer: number) {
    const [lo, hi] =
      this.plan.mode === 'teen' && this.teen
        ? teenPadRange(this.teen)
        : [this.plan.zero ? 0 : 1, this.plan.padMax];
    const values = padValues(this.ctx.rng, answer, lo, hi);
    this.pads = values.map((v) => {
      const pad = new Pad(v, !!this.plan.padDots);
      onTap(pad, () => void this.tapPad(pad), { cooldown: 400 });
      pad.scale.set(0);
      this.padLayer.addChild(pad);
      return pad;
    });
    this.layoutPads();
    this.pads.forEach(
      (pad, i) =>
        void this.tw.to(pad.scale, { x: 1, y: 1 }, { duration: 0.4, delay: i * 0.1, ease: ease.outBack }),
    );
  }

  private layoutPads() {
    const v = this.view;
    this.pads.forEach((p, i) => {
      const at = padSpot(v, i, this.pads.length);
      p.position.set(at.x, at.y);
    });
  }

  private clearPads() {
    for (const p of this.pads) p.destroy({ children: true });
    this.pads = [];
  }

  private async tapPad(pad: Pad) {
    if (this.busy || this.finished) return;
    this.busy = true;
    if (pad.value === this.answer && this.plan.mode === 'ten') {
      // The missing ducks swim in and the pond is full: ten.
      pad.glow(true);
      sfx.bell(9, 0.3);
      this.clearPads();
      const a = this.swimmers.length;
      await this.arrive(this.answer);
      await this.showSentence(a, this.answer);
      await this.ctx.say('duck.tenmade', { a, b: this.answer });
      await this.roundWon(10, false);
      return;
    }
    if (pad.value === this.answer && this.plan.mode === 'teen' && this.teen) {
      // Ten and some more: the sign writes "10 + 4 = 14" and the pet reads it.
      pad.glow(true);
      sfx.bell(9, 0.3);
      for (const d of this.swimmers.slice(10)) d.critter.hop(0.5);
      await this.showSentence(10, this.teen.ones);
      await this.tw.wait(0.2);
      this.clearPads();
      await this.roundWon(10 + this.teen.ones, false);
      return;
    }
    if (pad.value === this.answer && this.plan.mode === 'first' && this.firstStory) {
      pad.glow(true);
      sfx.bell(9, 0.3);
      await this.revealFirst(this.firstStory);
      await this.tw.wait(0.2);
      this.clearPads();
      await this.roundWon(this.firstStory.now, false);
      return;
    }
    if (pad.value === this.answer) {
      pad.glow(true);
      sfx.bell(9, 0.3);
      if (this.plan.mode === 'hide') {
        const visible = this.want - this.answer;
        await this.ctx.say('duck.hidingCount', { visible, total: this.want });
        const slots = hidingRevealSlots({ visible, hidden: this.answer, total: this.want });
        for (let i = 0; i < slots.length; i++) {
          const d = this.swimmers[visible + i];
          d.critter.visible = true;
          d.setSwimming(true);
          d.pondOffset = slots[i];
          const { x, y } = this.pondCenter();
          sfx.splash();
          await Promise.all([
            this.tw.to(d, { x: x + slots[i][0], y: y + slots[i][1] }, { duration: 0.6 }),
            this.ctx.say('count', { n: visible + i + 1 }),
          ]);
          d.zIndex = d.y;
        }
        await this.showSentence(visible, this.answer);
        await this.ctx.say('duck.hidingFound', { hidden: this.answer, visible, total: this.want });
        await this.tw.wait(0.2);
        this.clearPads();
        await this.roundWon(this.want, false);
        return;
      } else if (this.answer === 0) {
        // An empty pond: none is a number too.
        await this.ctx.say('duck.none');
        if (this.plan.mode === 'add' && this.pondStory)
          await this.showSentence(this.pondStory.a, this.pondStory.b, true);
        this.clearPads();
        await this.roundWon(0, false);
        return;
      } else if (this.plan.mode === 'peek') {
        // She counted them herself: the rings go and the hiding places fold away (the chorus in `roundWon` has every duck wave).
        for (const d of this.swimmers) d.markCounted(false);
        this.clearPeek();
      } else {
        await this.countAloud();
        if (this.plan.mode === 'add' && this.pondStory) {
          const { a, b, away } = this.pondStory;
          await this.showSentence(a, b, away);
        }
        if (this.plan.mode === 'double' && this.sides)
          await this.showSentence(this.sides.left, this.sides.right);
      }
      await this.tw.wait(0.2);
      this.clearPads();
      await this.roundWon(this.answer);
      return;
    }
    // Not quite: count them together, then show the right pad.
    this.misses++;
    this.wrongThisRound++;
    pad.wobble();
    sfx.boing();
    if (this.plan.mode === 'ten') {
      // Count on from the ducks already swimming, up to ten, on the fingers.
      await this.ctx.say('duck.counton', { a: this.swimmers.length });
      for (let n = this.swimmers.length + 1; n <= 10; n++) {
        await this.ctx.say('count', { n });
        await this.tw.wait(0.15);
      }
    } else if (this.plan.mode === 'first' && this.firstStory) {
      await this.checkFirst(this.firstStory, pad.value);
    } else if (this.plan.mode === 'hide') {
      const visible = this.want - this.answer;
      await this.ctx.say('duck.hidingCount', { visible, total: this.want });
      for (let n = visible + 1; n <= this.want; n++) {
        await this.ctx.say('count', { n });
        await this.tw.wait(0.15);
      }
    } else if (this.plan.mode === 'teen' && this.teen) {
      // In all: count on from the full ten ("ten… eleven, twelve"). Past ten: the ten bobs, then the ones are counted.
      for (const d of this.swimmers.slice(0, 10)) d.critter.hop(0.5);
      const all = this.teen.ask === 'total';
      await this.ctx.say(all ? 'duck.teenCounton' : 'duck.teenTen');
      if (all) await this.ctx.say('count', { n: 10 });
      for (let i = 10; i < this.swimmers.length; i++) {
        this.swimmers[i].critter.hop(0.5);
        sfx.bell(5 + (i % 5), 0.15);
        await this.ctx.say('count', { n: all ? i + 1 : i - 9 });
      }
    } else if (this.plan.mode === 'double' && this.sides) {
      // One side, then count on across the bridge: "4 on this side, and 4 more: 5, 6, 7, 8."
      const { left, right } = this.sides;
      for (const d of this.swimmers.slice(0, left)) d.critter.hop(0.5);
      await this.ctx.say('duck.doubleCount', { a: left, b: right });
      for (let i = left; i < this.swimmers.length; i++) {
        this.swimmers[i].critter.hop(0.5);
        sfx.bell(5 + (i % 5), 0.15);
        await this.ctx.say('count', { n: i + 1 });
      }
    } else if (this.plan.mode === 'peek' && this.peek) {
      await this.peekMiss();
    } else if (this.swimmers.length === 0) {
      await this.ctx.say('duck.noneHere');
    } else if (this.plan.mode === 'add' && this.pondStory) {
      await this.showWhy(this.pondStory);
    } else {
      if (this.mixed) await this.ctx.say('duck.countKind', { kind: kindWord(this.mixed.ask) });
      else await this.ctx.say('duck.countus');
      await this.countAloud();
    }
    // The right pad glows from the second miss on a question, and that question counts one hint, however many more misses.
    if (this.wrongThisRound === HINT_AFTER) this.hints++;
    if (this.wrongThisRound >= HINT_AFTER) this.peekHint();
    this.busy = false;
  }

  // ----- level 20: who was here first? -----

  /** Some ducks are already under the bridge, unseen; then more come with ribbons, or some swim away. */
  private async startFirst() {
    if (!this.firstQueue.length)
      this.firstQueue = this.ctx.demo
        ? [
            { start: 3, change: 2, away: false, now: 5 },
            { start: 6, change: 2, away: true, now: 4 },
          ]
        : firstStories(this.ctx.rng, this.plan);
    const s = this.firstQueue.shift()!;
    this.firstStory = s;
    this.answer = s.start;
    this.want = s.now;
    this.showSignText('?', 76);
    // The ducks who were here first are already snoozing under the bridge: placed, never seen arriving.
    const { x, y } = this.pondCenter();
    this.firstDucks = Array.from({ length: s.start }, (_, i) => {
      const d = new Duck();
      d.pondOffset = UNDER_BRIDGE(i);
      d.position.set(x + d.pondOffset[0], y + d.pondOffset[1]);
      d.hideUnderBridge();
      d.eventMode = 'none';
      this.ducks.addChild(d);
      this.swimmers.push(d);
      return d;
    });
    await this.ctx.say('duckfirst.intro');
    if (!s.away) {
      const { shown } = firstSeats(s);
      for (let i = 0; i < s.change; i++) {
        const d = new Duck();
        d.wearRibbon();
        d.eventMode = 'none';
        d.position.set(-80, enterY(this.view));
        this.ducks.addChild(d);
        await Promise.all([this.swimIn(d, shown[i]), this.ctx.say('count', { n: i + 1 })]);
      }
      this.showSignText(firstSign(s, false), 56);
      await this.ctx.say('duckfirst.came', { b: s.change });
    } else {
      // The leavers are the last ducks under the bridge: they paddle out into view, then away over the hill.
      const leavers = this.firstDucks.splice(s.now);
      for (let i = 0; i < leavers.length; i++) {
        const d = leavers[i];
        d.critter.visible = true;
        d.setSwimming(true);
        const at = this.pondCenter();
        await Promise.all([
          this.tw.to(d, { y: at.y + 60 }, { duration: 0.4 }),
          this.ctx.say('count', { n: i + 1 }),
        ]);
        d.zIndex = d.y;
      }
      this.showSignText(firstSign(s, false), 56);
      await Promise.all([this.swimAway(leavers), this.ctx.say('duckfirst.went', { b: s.change })]);
    }
    this.showSignText(firstSign(s, true), 48);
    await this.ctx.instruct(s.away ? 'duckfirst.askWent' : 'duckfirst.askCame', { n: s.now });
    this.showPads(this.answer);
    this.busy = false;
  }

  /** The right answer: the ducks who were here first paddle out, counted, and the sign writes the whole story. */
  private async revealFirst(s: FirstStory) {
    const { shown, revealed } = firstSeats(s);
    const { x, y } = this.pondCenter();
    for (let i = 0; i < this.firstDucks.length; i++) {
      const d = this.firstDucks[i];
      d.critter.visible = true;
      d.setSwimming(true);
      d.pondOffset = revealed[i];
      sfx.splash();
      await Promise.all([
        this.tw.to(d, { x: x + revealed[i][0], y: y + revealed[i][1] }, { duration: 0.6 }),
        this.ctx.say('count', { n: i + 1 }),
      ]);
      d.zIndex = d.y;
    }
    // The ones who swam away come back for a moment, from the far side, so both parts can be seen.
    if (s.away) await this.arrive(s.change, shown, undefined, true);
    this.showSignText(numberSentence(s.start, s.change, s.away), 32);
    await this.ctx.say(s.away ? 'duckfirst.foundWent' : 'duckfirst.found', {
      a: s.start,
      b: s.change,
      n: s.now,
    });
  }

  /** A wrong pad: the guess is played forwards on the sign ("4 + 3 = 7", the 7 shaking), then the question again. */
  private async checkFirst(s: FirstStory, guess: number) {
    const m = forwardCheck(s, guess);
    this.showSignText(forwardSentence(s, guess), 32);
    this.signShake = 1;
    const line = !s.away ? 'duckfirst.checkCame' : m <= 0 ? 'duckfirst.checkNone' : 'duckfirst.checkWent';
    await this.ctx.say(line, { g: guess, b: s.change, m, n: s.now });
    if (this.finished || this.firstStory !== s) return;
    this.showSignText(firstSign(s, true), 48);
  }

  /** The sign with words or a sentence on it rather than one number. */
  private showSignText(text: string, size: number) {
    this.showSign(0, false);
    this.signText.style.fontSize = size;
    this.signText.text = text;
  }

  // ----- level 8: the pet's lesson, and "see why" for adding and taking away -----

  /** The lesson opens level 1's and level 8's first round, and any round "Show me how" asked for. */
  private lessonDue(): boolean {
    if (!(LESSON_LEVELS as readonly number[]).includes(this.ctx.level)) return false;
    if (this.plan.mode !== 'add' && this.plan.mode !== 'along') return false;
    return this.lesson.queued || (this.round === 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once if the board is waiting for her answer (the story swims off and the lesson
   * plays before a fresh one), otherwise at the start of the next round. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !(LESSON_LEVELS as readonly number[]).includes(this.ctx.level))
      return;
    if (this.plan.mode === 'along') {
      // Count along: at once while every duck still waits on the bank, otherwise at the next round.
      if (this.busy || this.swimmers.length) this.lesson.queued = true;
      else {
        this.busy = true;
        void this.showAlong().then(() => (this.busy = false));
      }
      return;
    }
    if (this.plan.mode !== 'add') return;
    this.lesson.queued = true;
    if (this.busy) return;
    this.busy = true;
    this.clearPads();
    this.hideSign();
    void this.swimAway().then(() => this.nextRound());
  }

  /**
   * Watch, together, her turn. The pet steps forward and adds out loud on the pond (three ducks, two more come, count them
   * all: three and two make five), then she counts a second pond (two and two) by touching each duck while the pet says the
   * numbers. Nothing in it is a miss or a hint: a quiet pond only makes the next duck glow.
   */
  private async teachAdding() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    await this.ctx.teach?.(true);
    if (lessonStyle(this.ctx.band) === 'explain') await this.explainAdding();
    else await this.guideAdding();
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /**
   * Show (level 1, lap and toddler): the pet taps the first duck on the bank and it swims in, counted; then the round goes
   * on with the ducks still waiting. Two short lines before the usual "tap a duck".
   */
  private async showAlong() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    await this.ctx.teach?.(true);
    await this.ctx.say('ducklesson.alongWatch');
    const d = this.bank[0];
    if (d) {
      this.busy = false;
      void this.tapBank(d);
      this.busy = true;
      await this.tw.wait(1.1);
    }
    this.ctx.pet.cheer();
    await this.ctx.say('ducklesson.alongSplash');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /**
   * Explain (school): the pet thinks aloud on 3 and 2 more, why it counts on from the first group rather than counting
   * every duck, and writes 3 + 2 = 5; then on 2 and 2 more it counts on to 3 and she taps the last duck, which says 4.
   */
  private async explainAdding() {
    const lesson = this.lesson;
    const watch = lessonStory(3, 2);
    const seats = storySeats(this.ctx.rng, this.plan, watch).slots;
    await this.arrive(watch.a, seats);
    await this.ctx.say('ducklesson.think', { ducks: plural(watch.a), b: watch.b });
    await this.arrive(watch.b, seats.slice(watch.a));
    for (const d of this.swimmers.slice(0, watch.a)) d.bob();
    await this.ctx.say('ducklesson.countOn', { a: watch.a });
    for (let i = watch.a; i < this.swimmers.length; i++) {
      this.swimmers[i].bob();
      sfx.bell(5 + (i % 5), 0.15);
      await this.ctx.say('count', { n: i + 1 });
    }
    await this.showSentence(watch.a, watch.b);
    await this.ctx.say('ducklesson.explainWhy', { a: watch.a, b: watch.b, n: watch.answer });
    await this.tw.wait(0.4);
    this.hideSign();
    await this.swimAway();

    const faded = lessonStory(2, 2);
    const seats2 = storySeats(this.ctx.rng, this.plan, faded).slots;
    await this.arrive(faded.a, seats2);
    await this.arrive(faded.b, seats2.slice(faded.a));
    for (const d of this.swimmers.slice(0, faded.a)) d.bob();
    await this.ctx.say('ducklesson.faded', { a: faded.a, b: faded.b });
    // The pet counts on to the second-last duck; she taps the last one, which says the total.
    for (let i = faded.a; i < this.swimmers.length - 1; i++) {
      this.swimmers[i].markCounted(true);
      sfx.bell(5 + (i % 5), 0.15);
      await this.ctx.say('count', { n: i + 1 });
    }
    await new Promise<void>((done) => {
      const last = this.swimmers[this.swimmers.length - 1];
      lesson.count = { left: [last], said: this.swimmers.length - 1, idle: 0, done };
      for (const d of this.swimmers) {
        d.hitArea = new Circle(0, -46, POND_HIT_R);
        onTap(d, () => this.countLessonDuck(d), { cooldown: 250 });
      }
      void this.ctx.instruct('ducklesson.fadedYou');
    });
    lesson.count = null;
    for (const d of this.swimmers) d.glow(false);
    await this.tw.wait(0.5);
    for (const d of this.swimmers) d.markCounted(false);
    await this.showSentence(faded.a, faded.b);
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('ducklesson.fadedYes', { a: faded.a, b: faded.b, n: faded.answer });
    this.hideSign();
    await this.swimAway();
    await this.ctx.say('ducklesson.explainYou');
  }

  /** Guided (pre-K): watch the pet add 3 and 2 more, then count 2 and 2 more together, touching each duck. */
  private async guideAdding() {
    const lesson = this.lesson;
    await this.ctx.say('ducklesson.watch');
    const watch = lessonStory(3, 2);
    const seats = storySeats(this.ctx.rng, this.plan, watch).slots;
    await this.arrive(watch.a, seats);
    await this.ctx.say('ducklesson.start', { ducks: plural(watch.a) });
    await this.ctx.say('ducklesson.join', { b: watch.b });
    await this.arrive(watch.b, seats.slice(watch.a));
    await this.ctx.say('ducklesson.all');
    await this.countAloud();
    await this.showSentence(watch.a, watch.b);
    await this.tw.wait(0.4);
    this.hideSign();
    await this.swimAway();

    await this.ctx.say('ducklesson.together');
    const together = lessonStory(2, 2);
    const seats2 = storySeats(this.ctx.rng, this.plan, together).slots;
    await this.arrive(together.a, seats2);
    await this.ctx.say('duck.more', { a: together.a, b: together.b });
    await this.arrive(together.b, seats2.slice(together.a));
    await new Promise<void>((done) => {
      lesson.count = { left: [...this.swimmers], said: 0, idle: 0, done };
      for (const d of this.swimmers) {
        d.hitArea = new Circle(0, -46, POND_HIT_R);
        onTap(d, () => this.countLessonDuck(d), { cooldown: 250 });
      }
      void this.ctx.instruct('ducklesson.tap');
    });
    lesson.count = null;
    for (const d of this.swimmers) d.glow(false);
    await this.tw.wait(0.5);
    for (const d of this.swimmers) d.markCounted(false);
    await this.showSentence(together.a, together.b);
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('ducklesson.yes');
    this.hideSign();
    await this.swimAway();
    await this.ctx.say('ducklesson.you');
  }

  /** She touched a lesson duck: a new one is ringed and counted aloud; one already counted just quacks. */
  private countLessonDuck(d: Duck) {
    const c = this.lesson.count;
    if (!c || !this.swimmers.includes(d)) return;
    c.idle = 0;
    d.cheer();
    if (!c.left.includes(d)) {
      sfx.animal('quack');
      return;
    }
    c.left = c.left.filter((x) => x !== d);
    for (const w of this.swimmers) w.glow(false);
    d.markCounted(true);
    c.said++;
    sfx.bell(5 + ((c.said - 1) % 5), 0.15);
    const said = this.ctx.say('count', { n: c.said });
    if (!c.left.length) void said.then(c.done);
  }

  /** A quiet pond while she counts the lesson's ducks: the next one glows and the pet asks for it. Never counted. */
  private nudgeLessonCount(dt: number) {
    const c = this.lesson.count;
    if (!c || !c.left.length) return;
    c.idle += dt;
    if (c.idle < LESSON_NUDGE) return;
    c.idle = 0;
    c.left[0].glow(true);
    void this.ctx.say('ducklesson.nudge');
  }

  /**
   * "See why" after a wrong pad on an adding or taking-away pond. Adding: the ducks that were there first bob together, and
   * the pet counts on through the ones that came ("three ducks, and two more: four, five"). Taking away: the pet tells the
   * story back, then counts who is left. The right pad still glows only from the second miss.
   */
  private async showWhy(s: PondStory) {
    if (s.away) {
      await this.ctx.say('ducklesson.whyAway', { ducks: plural(s.a), b: s.b });
      await this.countAloud();
      return;
    }
    const first = this.swimmers.slice(0, s.a);
    for (const d of first) d.bob();
    await this.ctx.say('ducklesson.whyStart', { ducks: plural(s.a), b: s.b });
    for (let i = s.a; i < this.swimmers.length; i++) {
      this.swimmers[i].bob();
      sfx.bell(5 + (i % 5), 0.15);
      await this.ctx.say('count', { n: i + 1 });
    }
  }

  // ----- level 19: pairs -----

  private async startPairs() {
    if (!this.pairsQueue.length)
      this.pairsQueue = this.ctx.demo ? [4, 3] : pairsCounts(this.ctx.rng, this.plan);
    this.want = this.pairsQueue.shift()!;
    this.showSign(this.want, false);
    if (this.round < this.plan.rounds - 2) {
      this.spawnBank(this.want);
      this.busy = false;
      void this.ctx.instruct('duckpair.ask', { n: this.want });
      return;
    }
    void this.ctx.say('duckpair.arrive');
    for (let i = 0; i < this.want; i += 2) {
      const pair = this.want - i === 1 ? [i] : [i, i + 1];
      await Promise.all(
        pair.map((seat) => {
          const d = new Duck();
          d.position.set(-80, this.pondCenter().y - 140 + (seat % 2) * 95);
          this.ducks.addChild(d);
          return this.swimIn(d, pairSeat(seat));
        }),
      );
    }
    await this.askPairs();
  }

  private async askPairs() {
    await this.showPartners();
    this.pairButtons = {
      even: new RoundButton(pairsIcon(2), swatch.blue, PAIR_BUTTON_R, () => void this.pickPairs('even')),
      odd: new RoundButton(pairsIcon(1), swatch.yellow, PAIR_BUTTON_R, () => void this.pickPairs('odd')),
    };
    this.padLayer.addChild(...Object.values(this.pairButtons));
    this.layoutPairs();
    this.busy = false;
    void this.ctx.instruct('duckpair.q');
  }

  private layoutPairs() {
    if (!this.pairButtons) return;
    Object.values(this.pairButtons).forEach((button, i) => {
      const at = padSpot(this.view, i, 2);
      button.position.set(at.x, at.y);
    });
    const { x, y } = this.pondCenter();
    const g = this.pairMarks.clear();
    for (let i = 0; i + 1 < this.want; i += 2) {
      const [dx, dy] = pairSeat(i);
      g.roundRect(x + dx - 47, y + dy - 24, 94, 158, 44)
        .fill({ color: 0xc8f0ff, alpha: 0.45 })
        .stroke({ color: 0xdbf5ff, alpha: 0.8, width: 3 });
    }
  }

  private async showPartners() {
    for (let i = 0; i + 1 < this.want; i += 2) {
      this.swimmers[i].bob();
      this.swimmers[i + 1].bob();
      await this.tw.wait(0.18);
    }
    const spare = loneDuck(this.want);
    if (spare !== null) {
      const duck = this.swimmers[spare];
      duck.glow(true);
      duck.critter.scale.x *= -1;
      await this.tw.wait(0.25);
      duck.critter.scale.x *= -1;
      duck.bob();
      await this.tw.wait(0.25);
    }
  }

  private async pickPairs(choice: PairsAnswer) {
    const buttons = this.pairButtons;
    if (this.busy || !buttons) return;
    this.busy = true;
    const answer = pairsAnswer(this.want);
    if (choice !== answer) {
      this.misses++;
      this.wrongThisRound++;
      if (this.wrongThisRound === HINT_AFTER) this.hints++;
      sfx.boing();
      await Promise.all([
        this.showPartners(),
        this.ctx.say(answer === 'odd' ? 'duckpair.hintOdd' : 'duckpair.hintEven'),
      ]);
      this.busy = false;
      return;
    }
    await this.tw.wait(0.18);
    for (const button of Object.values(buttons)) button.destroy({ children: true });
    this.pairButtons = null;
    this.pairMarks.clear();
    for (const duck of this.swimmers) duck.glow(false);
    sfx.bell(9, 0.3);
    this.signText.style.fontSize = 42;
    this.signText.text = `${this.want} is ${answer}`;
    await Promise.all([
      this.tw.to(this.parade, { turn: 2 * Math.PI }, { duration: 1.45 }),
      this.ctx.say(answer === 'even' ? 'duckpair.even' : 'duckpair.odd', { n: this.want }),
    ]);
    this.parade.turn = 0;
    await this.roundWon(this.want, false);
  }

  private pairsIntent(): TouchIntent | null {
    const move = pairsMove(this.bank.length, pairsAnswer(this.want));
    if (move === 'duck') return { tap: { on: this.bank[0], y: -46 } };
    return this.pairButtons ? { tap: { on: this.pairButtons[move] } } : null;
  }

  // ----- level 18: which side has more? -----

  /** A round of level 18: each side's ducks pop up on the split pond (lined up, or scattered), then "Which side has more?" */
  private async startCompare() {
    const rng = this.ctx.rng;
    if (!this.compares.length) this.compares = compareRounds(rng, this.plan);
    const round = this.compares.shift()!;
    if (this.sizePond({ pondRx: POND_RX, pondRy: COMPARE_POND_RY })) this.resize(this.view);
    const { x, y } = this.pondCenter();
    const popIn = (n: number, sign: -1 | 1, wait: number) =>
      compareStart(rng, n, sign, round.scatter).map((slot, i) => {
        const d = new Duck();
        d.eventMode = 'none';
        d.pondOffset = slot;
        d.position.set(x + slot[0], y + slot[1]);
        d.setSwimming(true);
        d.zIndex = d.y;
        d.scale.set(0);
        this.ducks.addChild(d);
        this.swimmers.push(d);
        void this.tw.to(
          d.scale,
          { x: COMPARE_SCALE, y: COMPARE_SCALE },
          { duration: 0.3, delay: wait + i * 0.05, ease: ease.outBack },
        );
        return d;
      });
    const left = popIn(round.left, -1, 0);
    sfx.splash();
    await this.tw.wait(0.5);
    const right = popIn(round.right, 1, 0);
    sfx.splash();
    await this.tw.wait(0.6);
    if (this.finished) return;
    const sides = (['left', 'right'] as const).map((side) => {
      const area = new Container();
      const flash = new Graphics();
      flash.alpha = 0;
      area.addChild(flash);
      onTap(area, () => void this.pickCompare(side), { cooldown: 400 });
      this.ctx.stage.addChild(area);
      return { area, flash, side };
    });
    const same = new RoundButton(sameIcon(), swatch.blue, PAD_R, () => void this.pickCompare('same'));
    same.scale.set(0);
    this.ctx.stage.addChild(same);
    void this.tw.to(same.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    this.cmp = { round, left, right, paired: false, sides, same };
    this.layoutCompare();
    // The first round is the model: the ducks pair up before the question, so she sees what "more" looks like.
    if (this.round === 0) await this.pairUp();
    if (this.finished || !this.cmp) return;
    await this.ctx.instruct('duckcmp.ask');
    this.busy = false;
  }

  /** The two sides' tap areas (each half of the pond, either side of the bridge) and "the same" in the pad row. */
  private layoutCompare() {
    const cmp = this.cmp;
    if (!cmp) return;
    const v = this.view;
    const { x, y } = this.pondCenter();
    const rx = pondDrawRx(v, this.pondRx);
    const ry = this.pondRy;
    const w = rx - SPLIT_BRIDGE_HALF;
    for (const { area, flash, side } of cmp.sides) {
      const sign = side === 'left' ? -1 : 1;
      area.position.set(x + sign * (SPLIT_BRIDGE_HALF + w / 2), y);
      area.hitArea = new Rectangle(-w / 2, -ry, w, 2 * ry);
      flash
        .clear()
        .ellipse(0, 0, w / 2 - 10, ry - 10)
        .fill({ color: 0xffffff, alpha: 0.35 });
    }
    const at = padSpot(v, 0, 1);
    cmp.same.position.set(at.x, at.y);
  }

  /** The right side or "the same", pulsing after two misses on this round. */
  private drawCompareHint() {
    const g = this.cmpRing.clear();
    if (this.wrongThisRound < HINT_AFTER) return;
    if (this.pairButtons) {
      const button = this.pairButtons[pairsAnswer(this.want)];
      g.circle(button.x, button.y, PAIR_BUTTON_R + 16 + 4 * Math.sin(this.clock * 8)).stroke({
        width: 9,
        color: 0xfff3a0,
      });
      return;
    }
    const cmp = this.cmp;
    if (!cmp) return;
    const pulse = 5 * Math.sin(this.clock * 8);
    const answer = compareAnswer(cmp.round);
    if (answer === 'same') {
      g.circle(cmp.same.x, cmp.same.y, PAD_R + 18 + pulse).stroke({ width: 10, color: 0xfff3a0, alpha: 0.9 });
      return;
    }
    const area = cmp.sides.find((s) => s.side === answer)!.area;
    const hit = area.hitArea as Rectangle;
    g.roundRect(
      area.x + hit.x - 6 - pulse,
      area.y + hit.y - 6 - pulse,
      hit.width + 12 + 2 * pulse,
      hit.height + 12 + 2 * pulse,
      40,
    ).stroke({
      width: 10,
      color: 0xfff3a0,
      alpha: 0.9,
    });
  }

  /**
   * The ducks pair up across the bridge: each side lines up outward from it (mirror images), each pair bobs together and gets a
   * ring, then the spare ducks on the side with more hop and quack.
   */
  private async pairUp() {
    const cmp = this.cmp;
    if (!cmp) return;
    if (!cmp.paired) {
      cmp.paired = true;
      await this.ctx.say('duckcmp.pairs');
      if (!this.cmp) return;
      const { x, y } = this.pondCenter();
      const lineUp = (ducks: Duck[], sign: -1 | 1) =>
        compareSide(ducks.length, sign).map((slot, i) => {
          const d = ducks[i];
          d.pondOffset = slot;
          return this.tw
            .to(d, { x: x + slot[0], y: y + slot[1] }, { duration: 0.5, ease: ease.inOutSine })
            .then(() => {
              if (!d.destroyed) d.zIndex = d.y;
            });
        });
      await Promise.all([...lineUp(cmp.left, -1), ...lineUp(cmp.right, 1)]);
      const { pairs } = comparePairs(cmp.left.length, cmp.right.length);
      for (let i = 0; i < pairs; i++) {
        if (!this.cmp) return;
        for (const d of [cmp.left[i], cmp.right[i]]) {
          d.bob();
          d.markCounted(true);
        }
        sfx.bell(5 + (i % 5), 0.15);
        await this.tw.wait(0.28);
      }
    }
    await this.showSpare();
  }

  /** The ducks with no partner hop and glow; with none spare, every pair bobs once more. */
  private async showSpare() {
    const cmp = this.cmp;
    if (!cmp) return;
    const { spare } = comparePairs(cmp.left.length, cmp.right.length);
    if (!spare) {
      for (const d of [...cmp.left, ...cmp.right]) d.bob();
      return;
    }
    const ducks = spare.seats.map((i) => (spare.side === 'left' ? cmp.left : cmp.right)[i]);
    ducks.forEach((d, i) => {
      d.glow(true);
      void this.tw.wait(i * 0.12).then(() => {
        if (d.destroyed) return;
        d.critter.hop(0.5);
        if (i < 3) sfx.animal('quack');
      });
    });
    await this.tw.wait(0.4 + ducks.length * 0.12);
  }

  /** She taps a side or "the same". A right answer pairs the ducks up (if they have not yet) and says why; a wrong one shows the pairs. */
  private async pickCompare(pick: CompareAnswer) {
    const cmp = this.cmp;
    if (!cmp || this.busy || this.finished) return;
    this.busy = true;
    const answer = compareAnswer(cmp.round);
    const side = cmp.sides.find((s) => s.side === pick);
    if (side) {
      side.flash.alpha = 1;
      void this.tw.to(side.flash, { alpha: 0 }, { duration: 0.5 });
    }
    if (pick === answer) {
      sfx.bell(9, 0.3);
      await this.pairUp();
      if (!this.cmp) return;
      await this.ctx.say(answer === 'same' ? 'duckcmp.same' : 'duckcmp.more');
      this.clearCompare();
      await this.roundWon(0, false);
      return;
    }
    this.misses++;
    this.wrongThisRound++;
    sfx.boing();
    await this.pairUp();
    if (!this.cmp) return;
    await this.ctx.say(answer === 'same' ? 'duckcmp.hintSame' : 'duckcmp.hintMore');
    // From the second miss the right side (or "the same") glows, and this round counts one hint.
    if (this.wrongThisRound === HINT_AFTER) this.hints++;
    this.busy = false;
  }

  /** The ghost finger at level 18: the middle of the side with more, or "the same". */
  private compareIntent(): TouchIntent | null {
    const cmp = this.cmp;
    if (!cmp) return null;
    const move = compareMove(cmp.round);
    if (move === 'same') return { tap: { on: cmp.same } };
    return { tap: { on: cmp.sides.find((s) => s.side === move)!.area } };
  }

  /** The targets go and the rings come off before the ducks swim away. */
  private clearCompare() {
    const cmp = this.cmp;
    if (!cmp) return;
    this.cmp = null;
    this.cmpRing.clear();
    for (const d of [...cmp.left, ...cmp.right]) {
      d.markCounted(false);
      d.glow(false);
    }
    for (const { area } of cmp.sides) area.destroy({ children: true });
    cmp.same.destroy({ children: true });
  }

  // ----- level 17: count the peekers -----

  /** A reed clump or a standing lily leaf, drawn from its foot: it hides the lower half of a duck peeking from behind it. */
  private peekCover(cover: PeekCover): Graphics {
    const g = new Graphics();
    if (cover === 'reeds') {
      // Thin blades with gaps between them, low enough that the duck's eyes and beak show over and between them.
      for (const [dx, h, lean] of [
        [-42, 52, -10],
        [-18, 62, -4],
        [18, 64, 6],
        [42, 50, 12],
      ])
        g.poly([dx - 7, 12, dx + lean, 12 - h, dx + 7, 12])
          .fill(LILY.fill)
          .stroke({ width: 3, color: LILY.line });
      for (const dx of [-30, 32]) g.roundRect(dx - 6, -74, 12, 28, 6).fill(0x8f6142);
      g.moveTo(-30, -46).lineTo(-30, 12).stroke({ width: 4, color: LILY.line });
      g.moveTo(32, -46).lineTo(32, 12).stroke({ width: 4, color: LILY.line });
    } else {
      // Two lily leaves standing at the waterline, below the duck's face, and a flower.
      g.ellipse(-30, -8, 32, 24).fill(LILY.fill).stroke({ width: 4, color: LILY.line });
      g.ellipse(28, -4, 32, 22).fill(0x8fd16f).stroke({ width: 4, color: LILY.line });
      g.ellipse(0, 10, 62, 14).fill(LILY.fill).stroke({ width: 4, color: LILY.line });
      g.circle(40, -26, 10).fill(swatch.pink.fill).stroke({ width: 3, color: swatch.pink.line });
    }
    g.eventMode = 'none';
    return g;
  }

  /** A round of level 17: the hiding places stand up, ducks peek out from some, then "a few, or lots?" (any answer is welcome). */
  private async startPeek() {
    const rng = this.ctx.rng;
    if (!this.peekQueue.length) this.peekQueue = peekCounts(rng, this.plan);
    const n = this.peekQueue.shift()!;
    this.answer = n;
    const pond = peekPond(rng, n);
    if (this.sizePond({ pondRx: POND_RX, pondRy: PEEK_POND_RY })) this.resize(this.view);
    const { x, y } = this.pondCenter();
    const covers = pond.spots.map(({ at, cover }) => {
      const g = this.peekCover(cover);
      g.position.set(x + at[0], y + at[1]);
      // In front of a duck at the same place, behind any nearer the front.
      g.zIndex = g.y + 0.5;
      g.scale.set(0);
      this.ducks.addChild(g);
      return { g, at };
    });
    this.peek = { pond, covers, guessed: false, guesses: [], rung: [] };
    await Promise.all(
      covers.map(({ g }, i) =>
        this.tw.to(g.scale, { x: 1, y: 1 }, { duration: 0.3, delay: i * 0.03, ease: ease.outBack }),
      ),
    );
    // The ducks pop up from behind their hiding places, back row first.
    await Promise.all(
      pond.ducks.map((slot, i) => {
        const d = new Duck();
        d.pondOffset = slot;
        d.position.set(x + slot[0], y + slot[1]);
        d.setSwimming(true);
        d.zIndex = d.y;
        d.hitArea = new Circle(0, -60, PEEK_HIT_R);
        d.scale.set(0);
        this.ducks.addChild(d);
        this.swimmers.push(d);
        onTap(d, () => void this.tapPeeker(d), { cooldown: 300 });
        return this.tw.wait(0.25 + i * 0.07).then(() => {
          if (!d.destroyed) sfx.pop();
          return this.tw.to(d.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
        });
      }),
    );
    if (this.finished || !this.peek) return;
    this.showGuesses();
    await this.ctx.instruct('duckpeek.guess');
    this.busy = false;
  }

  /** The two guess buttons, where the pads will be: two dots for a few, a crowd of dots for lots. */
  private showGuesses() {
    const peek = this.peek!;
    const icon = (dots: [number, number][]) => {
      const g = new Graphics();
      for (const [dx, dy] of dots)
        g.circle(dx, dy, 9).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
      return g;
    };
    const few = icon([
      [-13, 0],
      [13, 0],
    ]);
    const lots = icon([
      [-24, -18],
      [0, -20],
      [24, -16],
      [-30, 4],
      [-6, 2],
      [18, 4],
      [-18, 24],
      [8, 24],
      [30, 22],
    ]);
    peek.guesses = (
      [
        [few, 'few'],
        [lots, 'lots'],
      ] as const
    ).map(([art, guess]) => {
      const button = new RoundButton(art, swatch.blue, PAD_R, () => void this.pickGuess(guess));
      button.scale.set(0);
      this.ctx.stage.addChild(button);
      void this.tw.to(button.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      return { button, guess };
    });
    this.resize(this.view);
  }

  /** Either guess is welcome; it is never a miss. Then the counting starts, with the dotted pads ready below. */
  private async pickGuess(guess: PeekGuess) {
    const peek = this.peek;
    if (this.busy || this.finished || !peek || peek.guessed) return;
    this.busy = true;
    peek.guessed = true;
    sfx.bell(guess === 'few' ? 5 : 8, 0.2);
    for (const { button } of peek.guesses) button.destroy({ children: true });
    peek.guesses = [];
    await this.ctx.say(guess === 'few' ? 'duckpeek.few' : 'duckpeek.lots');
    this.showPads(this.answer);
    await this.ctx.instruct('duckpeek.ask');
    this.busy = false;
  }

  /** A tap rings a duck and counts it; a ringed duck just quacks, so none is counted twice. Never a miss. */
  private tapPeeker(d: Duck) {
    const peek = this.peek;
    if (!peek || this.finished) return;
    const i = this.swimmers.indexOf(d);
    if (i < 0) return;
    d.cheer();
    // Before the guess, or while the pet is counting the rings aloud, a duck just waves and quacks: it is not counted yet.
    if (!peek.guessed || this.busy) {
      sfx.animal('quack');
      return;
    }
    const { rung, say } = ringDuck(peek.rung, i);
    peek.rung = rung;
    if (say === null) {
      sfx.animal('quack');
      return;
    }
    d.markCounted(true);
    d.glow(false);
    sfx.bell(5 + ((say - 1) % 5), 0.15);
    void this.ctx.say('count', { n: say });
  }

  /** A wrong pad: count the rings aloud, then say whether some ducks are still peeking uncounted. */
  private async peekMiss() {
    const peek = this.peek!;
    const rung = peek.rung.map((i) => this.swimmers[i]);
    if (rung.length) {
      await this.ctx.say('duckpeek.rings', { n: rung.length });
      for (let i = 0; i < rung.length; i++) {
        rung[i].bob();
        sfx.bell(5 + (i % 5), 0.15);
        await this.ctx.say('count', { n: i + 1 });
      }
    }
    const left = unringed(this.swimmers.length, peek.rung).length;
    if (!rung.length) await this.ctx.say('duckpeek.tapEach');
    else if (left) await this.ctx.say('duckpeek.more', { n: rung.length });
    else await this.ctx.say('duckpeek.allRung', { n: rung.length });
  }

  /** After two misses: the ducks not yet counted glow, or, once every duck is ringed, the pad with the answer. */
  private peekHint() {
    const peek = this.peek;
    if (!peek) {
      this.pads.find((p) => p.value === this.answer)?.glow(true);
      return;
    }
    const left = unringed(this.swimmers.length, peek.rung);
    for (const i of left) this.swimmers[i].glow(true);
    if (!left.length) this.pads.find((p) => p.value === this.answer)?.glow(true);
  }

  /** The ghost finger at level 17: a guess, then each duck not yet ringed, then the pad. */
  private peekIntent(): TouchIntent | null {
    const peek = this.peek;
    if (!peek) return null;
    const move = peekMove(
      this.swimmers.length,
      peek.guessed,
      peek.rung,
      this.pads.map((p) => p.value),
      this.answer,
    );
    if (!move) return null;
    if ('guess' in move) {
      const b = peek.guesses.find((g) => g.guess === move.guess)?.button;
      return b ? { tap: { on: b } } : null;
    }
    if ('duck' in move) return { tap: { on: this.swimmers[move.duck], y: -60 }, pause: 0.3 };
    return { tap: { on: this.pads[move.pad] } };
  }

  /** The hiding places fold away before the ducks swim off. */
  private clearPeek() {
    const peek = this.peek;
    if (!peek) return;
    this.peek = null;
    for (const { button } of peek.guesses) button.destroy({ children: true });
    for (const { g } of peek.covers)
      void this.tw.to(g.scale, { x: 0, y: 0 }, { duration: 0.25 }).then(() => g.destroy());
  }

  // ----- level 16: every way -----

  /** The ducks, all on one side to start (the left in the first round, either in the rest), then the sign, the empty row and the pet's line. */
  private async startEvery() {
    const total = everyTotals(this.plan)[this.round];
    const startRight = this.round > 0 && this.ctx.rng.chance(0.5);
    const seats = everySeats(total);
    const side = startRight ? seats.right : seats.left;
    const e = {
      total,
      found: new Set<number>(),
      seats,
      left: Array.from({ length: total }, (): Duck | null => null),
      right: Array.from({ length: total }, (): Duck | null => null),
      again: 0,
      hinted: false,
      saidFirst: false,
    };
    this.every = e;
    this.cardRow.reset(total - 1);
    this.check!.visible = false;
    await this.arrive(total, side, { scale: seats.scale, pondRx: POND_RX }, startRight);
    this.swimmers.forEach((d, i) => {
      (startRight ? e.right : e.left)[i] = d;
      d.hitArea = new Circle(0, -46, seats.hitR);
      onTap(d, () => void this.crossBridge(d), { cooldown: 300 });
    });
    this.showWays();
    this.check!.visible = true;
    this.check!.scale.set(0);
    void this.tw.to(this.check!.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
    this.refreshCheck();
    await this.ctx.instruct('duck.every', { n: total });
    if (this.round === 0) await this.ctx.say('duck.everyFind', { what: 'ducks' });
    this.busy = false;
  }

  private everyCounts() {
    const e = this.every!;
    const right = e.right.filter(Boolean).length;
    return { left: e.total - right, right };
  }

  /** The sign reads the live split as numerals, "3 and 2". */
  private showWays() {
    const { left, right } = this.everyCounts();
    this.sign.visible = true;
    this.sign.scale.set(1);
    this.signText.style.fontSize = 40;
    this.signText.y = 0;
    this.signText.text = `${left} and ${right}`;
    this.signDots.clear();
  }

  /** The check is lit while both sides hold a duck. */
  private refreshCheck() {
    const { left, right } = this.everyCounts();
    if (this.check) this.check.alpha = left > 0 && right > 0 ? 1 : 0.45;
  }

  private clearEveryGlow() {
    for (const d of this.swimmers) d.glow(false);
  }

  /** A tapped duck hops across the bridge to the nearest free seat on the other side. Every tap is allowed: it is how she tries splits. */
  private async crossBridge(d: Duck) {
    const e = this.every;
    if (!e || this.busy || this.finished || d.hopping) return;
    const from = e.left.includes(d) ? e.left : e.right.includes(d) ? e.right : null;
    if (!from) return;
    const toRight = from === e.left;
    const to = toRight ? e.right : e.left;
    from[from.indexOf(d)] = null;
    const seat = firstFreeSeat(to.flatMap((x, i) => (x ? [i] : [])));
    to[seat] = d;
    const spot = (toRight ? e.seats.right : e.seats.left)[seat];
    d.pondOffset = spot;
    d.glow(false);
    this.showWays();
    this.refreshCheck();
    sfx.animal('quack');
    const c = this.pondCenter();
    await d.hopTo(c.x + spot[0], c.y + spot[1], 0.5, 90);
    if (d.destroyed) return;
    // A resize during the hop moved the pond: land where the seat is now.
    const now = this.pondCenter();
    d.position.set(now.x + spot[0], now.y + spot[1]);
    d.zIndex = d.y;
    sfx.splash();
  }

  /** The check: keep this split. A new one makes a card; one already found pulses its card; an empty side is not a split yet. */
  private async keepSplit() {
    const e = this.every;
    if (!e || this.busy || this.finished || !this.check?.visible) return;
    this.busy = true;
    while (this.swimmers.some((d) => d.hopping)) await this.tw.wait(0.1);
    const { left, right } = this.everyCounts();
    const verdict = keepVerdict(e.total, right, e.found);
    if (verdict === 'none') {
      if (!e.saidFirst) {
        e.saidFirst = true;
        await this.ctx.say('duck.wayFirst', { n: plural(e.total) });
      }
      this.busy = false;
      return;
    }
    if (verdict === 'again') {
      this.cardRow.pulse([right]);
      sfx.pop();
      e.again++;
      // The second repeat in a row glows the duck to move next; that is the round's one hint.
      if (e.again >= 2) {
        const move = nextHintMove(e.total, right, e.found);
        const side = move === 'left' ? e.left : e.right;
        const duck = [...side].reverse().find((d) => d && !d.hopping);
        if (duck) {
          this.clearEveryGlow();
          duck.glow(true);
          if (!e.hinted) {
            e.hinted = true;
            this.hints++;
          }
        }
      }
      await this.ctx.say('duck.wayAgain', { a: left, b: right });
      if (e.again >= 2) await this.ctx.say('duck.wayHint', { n: plural(e.total) });
      this.busy = false;
      return;
    }
    e.again = 0;
    this.clearEveryGlow();
    e.found.add(right);
    sfx.sparkle();
    sfx.bell(4 + (e.found.size % 6), 0.2);
    this.cardRow.add(left, right);
    for (const d of this.swimmers) d.critter.hop(0.4);
    await this.ctx.say('duck.way', { a: left, b: right });
    if (verdict === 'swap') {
      this.cardRow.pulse([right, e.total - right]);
      await this.ctx.say('duck.waySwap', { a: left, b: right });
    }
    if (roundDone(e.total, e.found)) {
      await this.ctx.say('duck.wayAll', { n: e.total, ways: e.total - 1 });
      this.every = null;
      this.check.visible = false;
      await this.roundWon(e.total, false);
      return;
    }
    this.busy = false;
  }

  /** The ghost finger: keep the split on the pond when it is a new one, else tap a duck on the side the hint names. */
  private everyIntent(): TouchIntent | null {
    const e = this.every;
    if (!e || !this.check?.visible) return null;
    const move = everyMove(e.total, this.everyCounts().right, e.found);
    if (move === null) return null;
    if (move === 'check') return { tap: { on: this.check } };
    const side = move === 'left' ? e.left : e.right;
    const duck = side.find((d) => d && !d.hopping);
    return duck ? { tap: { on: duck, y: -46 } } : null;
  }

  private async finale() {
    this.finished = true;
    // On the split pond the five finale ducks sit either side of the footbridge, never on it.
    if (this.plan.split) {
      const seats = splitSeats(3, 2);
      await this.arrive(5, seats.slots, seats);
    } else if (this.plan.mode === 'teen') {
      // The pond narrows back from the two ten-frames for five full-size ducks.
      const seats = frameSeats(5, !!this.view.upright);
      await this.arrive(5, seats.slots, seats);
    } else if (this.plan.mode !== 'friends') await this.arrive(5);
    this.quackChorus();
    this.ctx.pet.cheer();
    const colors = RAINBOW.map((c) => swatch[c].fill);
    const { x, y } = this.pondCenter();
    this.ctx.particles.burst(x, y - 100, {
      kind: 'confetti',
      colors,
      count: 60,
      speed: [200, 600],
      gravity: 600,
      life: [1.2, 2],
    });
    sfx.tada();
    await this.tw.wait(1.8);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** One or two duck pictures answer the question without printed words. */
function pairsIcon(count: number): Container {
  const icon = new Container();
  for (let i = 0; i < count; i++) {
    const duck = new IllustratedDuck();
    duck.alive = false;
    duck.scale.set(0.19);
    duck.position.set((i - (count - 1) / 2) * 50, 24);
    icon.addChild(duck);
  }
  return icon;
}

/** Level 18's "the same" button: two matching triangles of dots either side of a little bridge. */
function sameIcon(): Graphics {
  const g = new Graphics();
  g.roundRect(-5, -22, 10, 44, 4).fill(wood.fill).stroke({ width: 3, color: wood.line });
  for (const sign of [-1, 1])
    for (const [dx, dy] of [
      [22, -12],
      [22, 12],
      [38, 0],
    ])
      g.circle(sign * dx, dy, 8)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
  return g;
}

/** The hub's little pond with two ducks bobbing about. */
class PondIcon extends Container {
  private readonly ducks: IllustratedDuck[] = [];
  private clock = 0;
  private next = 2;

  constructor() {
    super();
    const water = new Graphics()
      .ellipse(0, -30, 150, 52)
      .fill(WATER)
      .stroke({ width: 7, color: WATER_EDGE })
      .circle(-100, -16, 18)
      .fill(LILY.fill)
      .stroke({ width: 3, color: LILY.line });
    this.addChild(water);
    for (const x of [-40, 50]) {
      const d = new IllustratedDuck();
      d.scale.set(0.3);
      d.position.set(x, -28);
      this.ducks.push(d);
      const ripple = new Graphics().ellipse(x, -38, 52, 14).fill(WATER).stroke({ width: 3, color: 0xbfe6ff });
      this.addChild(d, ripple);
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.ducks.forEach((d, i) => {
      d.update(dt);
      d.y = -28 + 3 * Math.sin(this.clock * 2.4 + i * 2);
    });
    this.next -= dt;
    if (this.next <= 0) {
      this.next = 1.8 + Math.random() * 2;
      this.ducks[Math.floor(Math.random() * this.ducks.length)].hop(0.5);
    }
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const n = stickerDucks(rng);
  for (let i = 0; i < n; i++) {
    const d = new IllustratedDuck();
    d.alive = false;
    d.scale.set(0.5);
    d.position.set((i - (n - 1) / 2) * 110, i % 2 ? 14 : 0);
    c.addChild(d);
  }
  c.addChild(
    new Graphics()
      .ellipse(0, -6, 80 + n * 50, 26)
      .fill(WATER)
      .stroke({ width: 5, color: 0xbfe6ff }),
  );
  return c;
}

export const duckPond: GameModule = {
  id: 'duck-pond',
  name: 'Duck Pond',
  titleLine: 'game.duck-pond',
  region: 'counting-cove',
  challenge: 'numbers',
  skills: ['counting', 'number-sense', 'adding'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.mode === 'along') return `Count along as ${p.max} ducks hop in`;
    if (p.mode === 'bye') return 'Wave bye-bye as each of five ducks swims off, then count them back';
    if (p.mode === 'friends') return 'One big duck: a touch anywhere brings a friend, up to five';
    if (p.mode === 'make')
      return `Put ${p.min} to ${p.max} ducks in the pond${p.dots ? ' (number and dots)' : ' (number only)'}${p.stop ? ', then tap the check' : ''}`;
    if (p.mode === 'howmany')
      return p.zero
        ? `How many ducks? 0 to ${p.max}, ${p.layouts?.includes('scatter') ? 'dice, rows or scattered' : 'dice or rows'}, dotted pads; some ponds share the water with frogs and ask for just one kind`
        : `How many ducks? ${p.min} to ${p.max}`;
    if (p.mode === 'ten') return 'Make ten: how many more ducks fill the pond to 10?';
    if (p.mode === 'hide') return 'Part and whole: how many ducks hide under the bridge?';
    if (p.mode === 'double')
      return `Doubles: ${p.min} + ${p.min} to ${p.max} + ${p.max} across the bridge, then one more on a side; how many in all?`;
    if (p.mode === 'teen')
      return 'Ten and some more: a full pond of ten and 1 to 9 more; how many in all (11 to 19), or how many past ten?';
    if (p.mode === 'first')
      return 'Who was here first? Some ducks came or swam away; how many were swimming at the start?';
    if (p.mode === 'pairs')
      return 'Pairs: line the ducks up two by two; does every duck have a partner? (even and odd, 2 to 10)';
    if (p.mode === 'compare')
      return `Which side has more? ${p.min} to ${p.max} ducks either side of the bridge pair up one to one; tap the side with more, or "the same"`;
    if (p.mode === 'peek')
      return `Count the peekers: ${p.min} to ${p.max} ducks peek from reeds and leaves; tap each one to ring and count it, then pick the dotted pad. "A few, or lots?" first, never wrong`;
    if (p.mode === 'every')
      return `Every way: send ducks across the bridge and find every way to share ${p.min} to ${p.max} ducks`;
    if (p.mode === 'add')
      return p.subtract
        ? 'Adding and taking away, up to 10, dice, rows or scattered; once, all the ducks swim away'
        : 'Adding, up to 5, the ducks in dice or rows';
    const exhaustive: never = p.mode;
    return exhaustive;
  },
  music: STYLES.hub,
  coplayHint: 'Count out loud with {name}, and touch each duck as you count.',
  coplayHintLap: 'Count out loud as {name} touches each duck: "one, two, three!"',
  offScreen: 'Line up toy ducks or spoons and count them together, touching each one.',
  hubIcon: () => new PondIcon(),
  // 17 (Count the peekers) is played between 6 and 7 by preschool and pre-K; a school save of it starts at school's first level.
  // 18 (Which side has more?) is pre-K's, played between 7 and 8.
  entryLevels: [12, 13, 17, 18],
  touchDemo: true,
  // Count along (1) is where lap and toddler first count ducks, and level 8 is where counting turns into adding: the pet
  // shows each (docs/definitions/pet-lessons.md).
  lessons: LESSON_LEVELS,
  upright: true,
  sticker,
  create: (ctx) => new DuckPond(ctx),
};
