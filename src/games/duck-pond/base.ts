import { Container, Graphics, Circle, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { RAINBOW, swatch } from '../../art/palette';
import { Backdrop, type BackdropStyle } from '../../art/scenery';
import { lessonStyle } from '../../app/lesson';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease, type Tweener } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { checkIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import {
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
  padValues,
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
  type Seating,
  peekCounts,
  peekPond,
  peekMove,
  ringDuck,
  unringed,
  PEEK_HIT_R,
  PEEK_POND_RY,
  type PeekGuess,
  type PeekPond,
  pairsAnswer,
  pairsBankSpot,
  pairsCounts,
  pairsMove,
  pairSeat,
  loneDuck,
  type PairsAnswer,
} from './logic';
import { CardRow } from './every';
import { Duck, Pad, drawBridge, drawPond, pairsIcon, peekCover, signBoard } from './art';
import { HINT_AFTER } from '../../progress/coach';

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
export const plural = (n: number) => `${n} duck${n === 1 ? '' : 's'}`;

/** Every level's pond; levels 16 and 18 add their own rounds in `every-game.ts` and `compare-game.ts`. */
export class DuckPond implements Game {
  protected readonly plan: DuckPlan;
  private readonly backdrop: Backdrop;
  private readonly pond = new Graphics();
  private readonly bridge = new Graphics();
  protected readonly sign = new Container();
  protected readonly signText = label('', 76, 0x5a3a22);
  protected readonly signDots = new Graphics();
  protected readonly ducks = new Container();
  private readonly padLayer = new Container();
  private bank: Duck[] = [];
  /** How many ducks the bank was dealt this round: the row's length, which a duck's `home` place is counted in. */
  private bankCount = 0;
  protected swimmers: Duck[] = [];
  private pads: Pad[] = [];
  protected view: View;
  /** Half the pond's width: `POND_RX`, or wider while a round seats twenty (`Seating.pondRx`). */
  protected pondRx = POND_RX;
  /** Half the pond's height: `POND_RY`, or taller while an upright view stacks twenty (`Seating.pondRy`). */
  protected pondRy = POND_RY;
  protected round = 0;
  private want = 0;
  private answer = 0;
  private pondStory: PondStory | null = null;
  /** Level 9: which round is the all-swim-away story (-1: none); unset until the first add round deals it. */
  private zeroRound: number | undefined;
  protected misses = 0;
  protected hints = 0;
  protected wrongThisRound = 0;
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
  /** Level 18: the ring that pulses around the right side or "the same" after two misses. */
  protected readonly cmpRing = new Graphics();
  private readonly pairMarks = new Graphics();
  private pairsQueue: number[] = [];
  /** Level 20: the stories still to come, this round's story, and the ducks who were here first (under the bridge). */
  private firstQueue: FirstStory[] = [];
  private firstStory: FirstStory | null = null;
  private firstDucks: Duck[] = [];
  private pairButtons: Record<PairsAnswer, RoundButton> | null = null;
  private readonly parade = { turn: 0 };
  protected readonly cardRow: CardRow;
  protected busy = true;
  protected finished = false;
  /** Level 20: the sign shakes a moment when a guess played forwards misses the number now. */
  private signShake = 0;
  /** Level 13: the one big duck, and the layer over the whole screen whose touch brings her a friend. */
  private bigDuck: Duck | null = null;
  /** Levels 4–5: "That's enough!", and the ring that glows behind it as a hint once the pond holds the number. */
  protected check: RoundButton | null = null;
  private readonly checkRing = new Graphics();
  private readonly touch = new Container();
  /** Level 13: friends called so far (the count), quiet time since the last touch, and when a spare touch last quacked. */
  private friends = 0;
  private idle = 0;
  private quackAt = -1;
  protected clock = 0;

  constructor(protected readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.view = ctx.view;
    this.backdrop = ctx.track(
      new Backdrop(
        { ...SCENES[ctx.rng.int(0, SCENES.length - 1)], horizon: 0.42, clouds: 3, sun: true, seed: 33 },
        ctx.view,
      ),
    );
    this.signText.y = -14;
    this.sign.addChild(signBoard(), this.signText, this.signDots);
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
    if (this.plan.stop) {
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

  protected get tw(): Tweener {
    return this.ctx.tw;
  }

  start() {
    void this.nextRound();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const { x, y } = this.pondCenter();
    // A round seating twenty widens the pond; its lily pads and reeds keep their places relative to the rim.
    const rx = pondDrawRx(v, this.pondRx);
    const ry = this.pondRy;
    drawPond(this.pond.clear(), v, x, y, rx, ry);
    const bridge = drawBridge(this.bridge.clear(), x, y, ry, !!this.plan.split);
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
    this.layoutMode();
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
    this.drawHintRing();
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
    const own = this.modeIntent();
    if (own !== undefined) return own;
    if (this.plan.mode === 'peek') return this.peekIntent();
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

  protected pondCenter() {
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
  protected async arrive(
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
  protected sizePond(seats: Pick<Seating, 'pondRx' | 'pondRy'>): boolean {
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
    const own = this.modeRound();
    if (own) return own;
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
    if (p.mode === 'peek') {
      await this.startPeek();
      return;
    }
    if (p.mode === 'pairs') {
      await this.startPairs();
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

  protected async roundWon(n: number, announce = true) {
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

  // ----- level 17: count the peekers -----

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
      const g = peekCover(cover);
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

  /** A mode class's own round (levels 16 and 18), or null where this class plays the round. */
  protected modeRound(): Promise<void> | null {
    return null;
  }

  /** A mode class's ghost finger, or undefined where this class finds the move. */
  protected modeIntent(): TouchIntent | null | undefined {
    return undefined;
  }

  /** A mode class lays out its own targets after a resize. */
  protected layoutMode() {}

  /** The hint ring: at level 19 the right pairs button pulses after two misses on this round. */
  protected drawHintRing() {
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
