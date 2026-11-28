import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { idle, type CouchControls } from '../../engine/controller';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { entryId } from '../../content/journal';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import { spread, type View } from '../../engine/view';
import { tile, WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { drawClay, drawTank, floatIcon, sameWeightIcon, sinkIcon, smallArt, thingArt } from './art';
import { rangeFor } from '../../progress/difficulty';
import { lessonStyle, type LessonStyle } from '../../app/lesson';
import { BoatLoad } from './boat';
import { GardenRaft } from './raft';
import { SaltTanks } from './salt';
import {
  ALL_SHAPES,
  CLAY_SHAPES,
  floats,
  GUESS_LESSON,
  HOLD_LEVEL,
  PAIR_LESSON,
  SINK_LESSONS,
  PAIRS,
  pairsFor,
  shapesFor,
  SINK_LEVELS,
  sinkPlan,
  thingsFor,
  thingWord,
  BASKET_H,
  BASKET_W,
  BUTTON_H,
  BUTTON_W,
  sinkBasketAt,
  sinkLayout,
  THING_HIT,
  trayHomes,
  UPRIGHT_LEVELS,
  type SinkLayout,
  type ClayExperiment,
  type ClayShape,
  type PairKind,
  type SinkPlan,
  type Thing,
} from './logic';

interface Item {
  /** The thing as the journal knows it; null for the small one of a Big and small pair, which files nothing. */
  thing: Thing | null;
  floats: boolean;
  word: string;
  /** The scale it is shown at while waiting: 1.2, or a Big and small member's size. */
  size: number;
  /** Big and small: the pair it belongs to, and whether it is the big one (shown going in) or the small one (guessed). */
  pair?: { kind: PairKind; big: boolean };
  node: Container;
  drag: DragHandle | null;
  /** Dropped in the water or sorted into a basket. */
  done: boolean;
}

/** Something in the water: floaters bob at the surface, sinkers rest on the bottom. */
interface Wet {
  node: Container;
  floats: boolean;
  slot: number;
  phase: number;
  settled: boolean;
  /** How far above the bottom it rests if it sinks. */
  rest: number;
}

/** A guess's reaction is given this long before the next thing's ask cuts it. */
const GUESS_BEAT = 0.4;
/** The lap level's held thing is drawn this big over the water; in the water it shrinks to the others' size. */
const HELD_SIZE = 2.6;
/** Seconds of quiet while the pet waits for her lesson guess before the buttons glow and it asks again. */
const LESSON_NUDGE = 7;

class SinkFloat implements Game {
  readonly plan: SinkPlan;
  readonly items: Item[] = [];
  readonly wet: Wet[] = [];
  /** Guess levels: the thing being guessed about, one at a time. */
  current = 0;
  guessing = false;
  wrong = 0;
  misses = 0;
  hints = 0;
  busy = false;
  finished = false;

  private readonly background = new Graphics();
  private readonly tankBack = new Graphics();
  private readonly tankFront = new Graphics();
  private readonly tray = new Graphics();
  private readonly glow = new Graphics();
  readonly floatButton = new Container();
  readonly sinkButton = new Container();
  private readonly baskets = new Graphics();
  private readonly basketFill = { float: 0, sink: 0 };
  private tank = { l: 0, r: 0, top: 0, surface: 0, bottom: 0 };
  private view: View;
  /** Where the tank, baskets, buttons and tray go on this view. */
  private L: SinkLayout;
  private clock = 0;
  private nextSlot = 0;
  /** Things she has watched go into the water this round: the discoveries for her journal. */
  private readonly seen = new Set<Thing>();
  // Couch play on guessing levels: a ring on Float (left) or Sink (right).
  private pick = 0;
  private couchOn = false;
  private readonly ring = new Graphics();
  private botWait = 1.5;
  // Make it float (level 7): one lump of clay, three shape tiles, and the experiment under way.
  readonly experiments: ClayExperiment[] = [];
  experiment = 0;
  readonly tiles: { shape: ClayShape; node: Container; icon: Graphics }[] = [];
  /** The shape tiles take a tap. */
  choosing = false;
  /** Sinking trials in this experiment: experiments, never misses. */
  sunk = 0;
  private hinted = false;
  private glowOn = false;
  private readonly clay = new Container();
  private readonly clayArt = new Graphics();
  clayShape: ClayShape | 'ball' = 'ball';
  private clayAt: 'shelf' | 'moving' | 'float' | 'bottom' = 'shelf';
  private readonly leak = { water: 0 };
  private drawnWater = 0;
  private sameWeight: Container | null = null;
  askForHint?: () => void;
  hintLabel?: string;
  // One big thing (the lap level): the thing held over the water, and the layer that takes a touch anywhere.
  holding: Item | null = null;
  /** Things dropped and not yet settled in the water. */
  private falling = 0;
  private readonly catcher = new Container();
  private held = { x: 0, y: 0 };
  /**
   * The pet's lesson at levels 3 and 9 (`SINK_LESSONS`): `played` once it has opened the level, `queued` when "Show me how"
   * asks for it again, `ask` while the pet waits for her guess (and the quiet time before the buttons glow), and the
   * buttons glowing for it.
   */
  readonly lesson: {
    played: boolean;
    queued: boolean;
    on: boolean;
    ask: ((floatsGuess: boolean) => void) | null;
    idle: number;
    glow: Container[];
  } = { played: false, queued: false, on: false, ask: null, idle: 0, glow: [] };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = sinkPlan(ctx.level);
    this.L = sinkLayout(ctx.view.w, ctx.view.h, this.plan.mode, !!ctx.view.upright);
    ctx.stage.addChild(this.background, this.tankBack, this.tray, this.baskets);
    if (this.plan.mode === 'hold') {
      // Behind everything else, so a touch on the held thing, the water, the tank or the sky all land here.
      this.catcher.hitArea = new Rectangle(0, 0, ctx.view.w, ctx.view.h);
      onTap(this.catcher, (e) => this.touchAnywhere(e), { cooldown: 60 });
      ctx.stage.addChildAt(this.catcher, 1);
    }
    if (this.plan.mode === 'shape') this.buildClay();
    for (const thing of this.plan.mode === 'shape' || this.plan.mode === 'pair'
      ? []
      : thingsFor(this.plan, ctx.rng)) {
      const node = new Container();
      node.addChild(thingArt(thing));
      node.hitArea = new Rectangle(-THING_HIT / 2, -THING_HIT / 2, THING_HIT, THING_HIT);
      const item: Item = {
        thing,
        floats: floats(thing),
        word: thingWord(thing),
        size: 1.2,
        node,
        drag: null,
        done: false,
      };
      if (this.plan.mode === 'sort')
        item.drag = draggable(node, ctx.tw, {
          onPick: () => sfx.tick(),
          onDrop: (x, y) => this.sort(item, x, y),
        });
      else if (this.plan.mode === 'hold') node.visible = false;
      else if (this.plan.mode !== 'guess') onTap(node, () => this.tapDrop(item));
      this.items.push(item);
      ctx.stage.addChild(node);
    }
    if (this.plan.mode === 'pair') {
      // Big and small: each pair's big one, then its small one, so they sit side by side in the tank.
      for (const kind of pairsFor(this.plan, ctx.rng)) {
        const p = PAIRS[kind];
        for (const big of [true, false]) {
          const node = new Container();
          node.addChild(big ? thingArt(p.big.thing) : smallArt(p.small.art));
          node.visible = false;
          node.scale.set(0);
          this.items.push({
            thing: big ? p.big.thing : null,
            floats: p.floats,
            word: big ? p.big.word : p.small.word,
            size: big ? p.big.size : p.small.size,
            pair: { kind, big },
            node,
            drag: null,
            done: false,
          });
          ctx.stage.addChild(node);
        }
      }
    }
    for (const [button, icon, guess] of [
      [this.floatButton, floatIcon(), true],
      [this.sinkButton, sinkIcon(), false],
    ] as const) {
      button.addChild(tile(150, 130), icon);
      icon.scale.set(1.3);
      button.hitArea = new Rectangle(-BUTTON_W / 2, -BUTTON_H / 2, BUTTON_W, BUTTON_H);
      onTap(button, () => this.guess(guess));
      button.visible = this.guessMode;
      ctx.stage.addChild(button);
    }
    this.ring.eventMode = 'none';
    ctx.stage.addChild(this.tankFront, this.glow, this.ring);
  }

  /** Guess levels and Big and small both guess with the two buttons. */
  get guessMode() {
    return this.plan.mode === 'guess' || this.plan.mode === 'pair';
  }

  private buildClay() {
    this.experiments.push(...shapesFor(this.plan, this.ctx.rng));
    this.clay.addChild(this.clayArt);
    this.clay.visible = false;
    this.ctx.stage.addChild(this.clay);
    for (const shape of ALL_SHAPES) {
      const node = new Container();
      const icon = new Graphics();
      icon.scale.set(0.95);
      icon.y = -6;
      node.addChild(tile(150, 130), icon);
      node.hitArea = new Rectangle(-85, -75, 170, 150);
      node.visible = false;
      onTap(node, () => this.tryShape(shape));
      this.tiles.push({ shape, node, icon });
      this.ctx.stage.addChild(node);
    }
    this.askForHint = () => this.showClayHint();
    this.hintLabel = 'Show a hint';
  }

  start() {
    if (this.plan.mode === 'hold') {
      void this.ctx.instruct('sink.hold');
      this.hold();
    } else if (this.plan.mode === 'shape') void this.nextExperiment();
    else if (this.guessMode) void this.nextGuess();
    else void this.ctx.instruct(this.plan.mode === 'sort' ? 'sink.sort' : 'sink.drop');
  }

  /**
   * The ghost finger on the how-to card: tap each thing to drop it in, guess the right button for it, or carry it to its basket.
   * (A guess is never a wrong answer here, but a demonstration shows the plain right one.)
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    if (this.plan.mode === 'shape') return this.choosing ? { tap: { on: this.tileFor('boat').node } } : null;
    if (this.plan.mode === 'hold')
      return this.holding ? { tap: { on: this.holding.node }, receiver: this.catcher } : null;
    if (this.guessMode) {
      if (!this.guessing) return null;
      return { tap: { on: this.items[this.current].floats ? this.floatButton : this.sinkButton } };
    }
    const item = this.items.find((i) => !i.done && !i.node.destroyed && !i.drag?.dragging);
    if (!item) return null;
    if (this.plan.mode !== 'sort') return { tap: { on: item.node } };
    return {
      drag: { on: item.node },
      to: { on: this.baskets, ...this.L.baskets[item.floats ? 'float' : 'sink'] },
    };
  }

  // Dropping things in ----------------------------------------------------------------

  private tapDrop(item: Item) {
    if (item.done || this.finished) return;
    item.done = true;
    void this.splash(item).then(() => {
      if (this.plan.mode === 'say') void this.ctx.say(item.floats ? 'sink.floats' : 'sink.sinks');
      if (this.items.every((i) => i.done)) void this.end();
    });
  }

  // One big thing (the lap level) ---------------------------------------------------------

  /** The next thing grows in over the water and waits there, swaying, for as long as she likes. */
  private hold() {
    const item = this.items.find((i) => !i.done && i !== this.holding);
    if (!item || this.finished) return;
    this.holding = item;
    const node = item.node;
    node.visible = true;
    node.position.set(this.held.x, this.held.y);
    node.scale.set(0);
    sfx.pop(9);
    void this.ctx.tw.to(node.scale, { x: HELD_SIZE, y: HELD_SIZE }, { duration: 0.35, ease: ease.outBack });
  }

  /**
   * Every touch answers at once, wherever it lands: a thing waiting over the water drops in with a whoosh, a touch on the water
   * splashes under the finger, and a touch anywhere else while the next thing is on its way gets a pop and a puff of bubbles.
   */
  private touchAnywhere(e: FederatedPointerEvent) {
    const p = this.ctx.stage.toLocal(e.global);
    const t = this.tank;
    const onWater = p.x >= t.l && p.x <= t.r && p.y >= t.surface - 10 && p.y <= t.bottom;
    if (onWater) this.splashAt(p.x, p.y);
    const item = this.finished ? null : this.holding;
    if (item) {
      this.holding = null;
      item.done = true;
      this.falling++;
      sfx.whoosh();
      void this.splash(item, () => this.hold()).then(() => {
        // The round ends once every thing is in and nothing is still on its way down.
        if (--this.falling === 0 && this.items.every((i) => i.done)) void this.end();
      });
    } else if (!onWater) {
      sfx.pop(6);
      this.ctx.particles.burst(p.x, p.y, {
        kind: 'ring',
        colors: [swatch.white.fill, swatch.blue.light],
        count: 5,
        speed: [30, 90],
        gravity: -80,
        life: [0.5, 0.8],
      });
    }
  }

  /** A touch on the water: a splash under the finger, and the floaters bob. */
  private splashAt(x: number, y: number) {
    sfx.splash();
    const t = this.tank;
    this.ctx.particles.burst(x, t.surface, {
      colors: [swatch.blue.fill, swatch.blue.light],
      count: 8,
      speed: [100, 220],
      gravity: 700,
      angle: -Math.PI / 2,
      spread: 1.2,
      size: [0.25, 0.4],
    });
    if (y > t.surface + 30)
      this.ctx.particles.burst(x, y, {
        kind: 'ring',
        colors: [swatch.white.fill],
        count: 4,
        speed: [20, 50],
        gravity: -120,
        angle: -Math.PI / 2,
        spread: 0.6,
        life: [0.6, 1],
      });
    for (const w of this.wet) if (w.floats && w.settled) w.phase += 1.2;
  }

  /**
   * Arcs a thing over the tank and into the water (the lap level's held thing falls straight in and shrinks to size); floaters
   * bob, sinkers drift to the bottom. `onWater` runs as it meets the water.
   */
  private async splash(item: Item, onWater?: () => void) {
    const t = this.tank;
    const tw = this.ctx.tw;
    // Big and small files no discoveries: the big things already have their pages, and a pair adds nothing.
    if (item.thing && this.plan.mode !== 'pair') this.seen.add(item.thing);
    // Reserve the spot now: several things can be in the air at once.
    const slot = this.nextSlot++;
    const x = this.slotX(slot);
    const node = item.node;
    this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.tankFront));
    tw.kill(node);
    if (this.plan.mode === 'hold') {
      tw.kill(node.scale);
      void tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.inQuad });
      await tw.to(node, { x, y: t.surface, rotation: 0 }, { duration: 0.4, ease: ease.inQuad });
    } else {
      await tw.to(node, { x, y: t.top - 70 }, { duration: 0.45, ease: ease.outQuad });
      await tw.to(node, { y: t.surface }, { duration: 0.25, ease: ease.inQuad });
    }
    sfx.splash();
    onWater?.();
    this.ctx.particles.burst(x, t.surface, {
      colors: [swatch.blue.fill, swatch.blue.light],
      count: 14,
      speed: [150, 320],
      gravity: 700,
      angle: -Math.PI / 2,
      spread: 1.4,
      size: [0.3, 0.5],
    });
    const wet: Wet = {
      node,
      floats: item.floats,
      slot,
      phase: this.ctx.rng.range(0, 6),
      settled: false,
      rest: this.restGap(item),
    };
    this.wet.push(wet);
    if (wet.floats) {
      await tw.to(node, { y: t.surface - 8 }, { duration: 0.3, ease: ease.outBack });
      sfx.pop(9);
    } else {
      for (let i = 0; i < 3; i++) void tw.wait(0.2 + i * 0.25).then(() => sfx.pop(3 - i));
      this.ctx.particles.burst(x, t.surface + 40, {
        kind: 'ring',
        colors: [swatch.white.fill],
        count: 6,
        speed: [20, 60],
        gravity: -120,
        angle: -Math.PI / 2,
        spread: 0.6,
        life: [0.8, 1.2],
      });
      await tw.to(node, { y: t.bottom - wet.rest }, { duration: 1.1, ease: ease.inOutSine });
      sfx.clunk();
    }
    wet.settled = true;
  }

  /** How far above the bottom a sinker rests: a Big and small member by its size, everything else as before. */
  private restGap(item: Item) {
    return item.pair || item.size !== 1.2 ? 32 * item.size : 38;
  }

  private slotX(slot: number) {
    const t = this.tank;
    // Big and small has only the pair under test in the water: the big one at the left third, the small one at the right.
    if (this.plan.mode === 'pair') return t.l + ((t.r - t.l) * (slot % 2 ? 2 : 1)) / 3;
    const n = Math.max(this.items.length, 5);
    return t.l + 60 + ((t.r - t.l - 120) * (slot % n)) / Math.max(1, n - 1);
  }

  // Guessing --------------------------------------------------------------------------

  private async nextGuess() {
    if (this.lessonDue()) await this.teach();
    const item = this.items[this.current];
    if (!item) return void this.end();
    if (item.pair?.big) return void this.showBig(item);
    this.guessing = true;
    const node = item.node;
    if (item.pair) {
      // The small one has waited beside the big one: a little hop says it is its turn.
      void this.ctx.tw
        .to(node.scale, { x: item.size * 1.25, y: item.size * 1.25 }, { duration: 0.2, ease: ease.outQuad })
        .then(() =>
          this.ctx.tw.to(node.scale, { x: item.size, y: item.size }, { duration: 0.3, ease: ease.outBack }),
        );
      return void this.ctx.instruct('sink.pair-guess', { thing: item.word });
    }
    node.scale.set(0);
    void this.ctx.tw.to(node.scale, { x: item.size, y: item.size }, { duration: 0.35, ease: ease.outBack });
    void this.ctx.instruct('sink.guess', { thing: item.word });
  }

  /** Big and small: the pair appears together, and the big one goes in by itself while she watches. */
  private async showBig(item: Item) {
    const small = this.items[this.current + 1];
    const tw = this.ctx.tw;
    this.busy = true;
    // The last pair leaves the water so the new one has the tank to itself.
    const old = this.wet.splice(0);
    for (const w of old) void tw.to(w.node, { alpha: 0 }, { duration: 0.3 });
    if (old.length) await tw.wait(0.3);
    this.resize(this.view);
    for (const it of [item, small]) {
      it.node.scale.set(0);
      void tw.to(it.node.scale, { x: it.size, y: it.size }, { duration: 0.35, ease: ease.outBack });
    }
    await this.ctx.say('sink.pair-big', { thing: item.word });
    item.done = true;
    await this.splash(item);
    await this.ctx.say(item.floats ? 'sink.floats' : 'sink.sinks');
    this.busy = false;
    this.current++;
    void this.nextGuess();
  }

  private guess(floatsGuess: boolean) {
    if (this.lesson.ask) return this.lesson.ask(floatsGuess);
    if (!this.guessing || this.finished) return;
    this.guessing = false;
    const item = this.items[this.current];
    item.done = true;
    (floatsGuess ? this.floatButton : this.sinkButton).scale.set(0.9);
    void this.ctx.tw.to(
      (floatsGuess ? this.floatButton : this.sinkButton).scale,
      { x: 1, y: 1 },
      { duration: 0.3, ease: ease.outBack },
    );
    // A guess is never a wrong answer: the water shows what happens, and surprises are celebrated too.
    void this.splash(item).then(async () => {
      const result = item.floats;
      await this.ctx.say(result ? 'sink.floats' : 'sink.sinks');
      if (result === floatsGuess) this.ctx.pet.cheer();
      else sfx.sparkle();
      // The reaction to her guess never holds the next thing (U7 R4): it starts, and after a short beat the next
      // thing's ask cuts what is left of it. It is heard out where something held follows it anyway: the pair's
      // rule, or the closing line.
      const reaction = this.ctx.say(result === floatsGuess ? 'sink.right' : 'sink.surprise');
      if (item.pair || this.current + 1 >= this.items.length) await reaction;
      else await this.ctx.tw.wait(GUESS_BEAT);
      // Big and small: the stuff's rule, whichever way the guess went. Size never changed it.
      if (item.pair) await this.ctx.say(PAIRS[item.pair.kind].line);
      this.current++;
      this.resize(this.view);
      void this.nextGuess();
    });
  }

  // The pet's lesson (levels 3 and 9) ----------------------------------------------------

  /** The lesson opens the level's first guess, and any guess "Show me how" asked for. */
  private lessonDue(): boolean {
    if (!this.guessMode || this.lesson.on || this.finished) return false;
    return this.lesson.queued || (this.current === 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once if a guess is waiting for her (the thing steps aside and comes back after),
   * otherwise before the next guess. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !this.guessMode) return;
    this.lesson.queued = true;
    if (!this.guessing || this.busy) return;
    this.guessing = false;
    void this.nextGuess();
  }

  /**
   * The pet steps forward and runs the experiment out loud on the real tank, with things of its own: the round's things
   * step aside while it teaches and come back after. Nothing in it is a miss or a hint; `busy` keeps the ghost finger off.
   */
  private async teach() {
    const lesson = this.lesson;
    const tw = this.ctx.tw;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const wasBusy = this.busy;
    this.busy = true;
    const aside = [...this.items.map((i) => i.node), ...this.wet.map((w) => w.node)].filter(
      (n) => !n.destroyed && n.alpha > 0,
    );
    for (const n of aside) void tw.to(n, { alpha: 0 }, { duration: 0.25 });
    const roundWet = this.wet.splice(0);
    const roundSlot = this.nextSlot;
    this.nextSlot = 0;
    await this.ctx.teach?.(true);
    const style = lessonStyle(this.ctx.band);
    if (this.plan.mode === 'pair') await this.teachPairs(style);
    else await this.teachGuess(style);
    await this.clearLessonWater();
    this.wet.push(...roundWet);
    this.nextSlot = roundSlot;
    for (const n of aside) void tw.to(n, { alpha: 1 }, { duration: 0.25 });
    await this.ctx.teach?.(false);
    this.busy = wasBusy;
    lesson.on = false;
  }

  /**
   * Level 3. `show` (toddler): in goes a duck (it floats), in goes a rock (it sinks), then her turn. `guided` (preschool):
   * the pet guesses the rock out loud with its reason, presses Sink and tests it; then she guesses the ball with the pet,
   * which says why it floated.
   */
  private async teachGuess(style: LessonStyle) {
    const at = this.L.guess;
    if (style === 'show') {
      const [a, b] = GUESS_LESSON.show;
      const first = this.lessonThing(a, 1.2, at);
      await this.ctx.say('sinklesson.show-in');
      await this.splash(first);
      this.ctx.pet.cheer();
      await this.ctx.say('sinklesson.show-duck');
      const second = this.lessonThing(b, 1.2, at);
      await this.ctx.tw.wait(0.4);
      await this.splash(second);
      sfx.sparkle();
      this.ctx.pet.cheer();
      await this.ctx.say('sinklesson.show-rock');
      return;
    }
    const { watch, together } = GUESS_LESSON;
    await this.ctx.say('sinklesson.watch');
    const rock = this.lessonThing(watch.thing, 1.2, at);
    await this.ctx.say('sinklesson.guess-rock');
    await this.petPress(floats(watch.thing));
    await this.splash(rock);
    this.ctx.pet.cheer();
    await this.ctx.say(watch.line);
    const ball = this.lessonThing(together.thing, 1.2, at);
    void this.ctx.instruct('sinklesson.together');
    const guess = await this.herGuess();
    await this.splash(ball);
    await this.react(guess === ball.floats);
    await this.ctx.say(together.line);
    await this.ctx.say('sinklesson.you');
  }

  /**
   * Level 9. `guided` (pre-K): a big key sinks, the pet says the little one is metal too, guesses Sink and tests it; then a
   * big apple floats and she guesses the little one. `explain` (school): the pet asks whether size decides, reasons from the
   * stuff ("metal is heavier than water"), tests it and states the rule; then it starts the apple pair and she finishes it.
   */
  private async teachPairs(style: LessonStyle) {
    const explain = style === 'explain';
    const [left, right] = this.L.pair;
    const w = PAIR_LESSON.watch;
    const big = this.lessonThing(w.thing, w.big, left);
    const little = this.lessonThing(w.thing, w.small, right);
    await this.ctx.say(explain ? 'sinklesson.think' : 'sinklesson.pair-watch');
    await this.splash(big);
    await this.ctx.say('sinklesson.big-key');
    await this.ctx.say(explain ? 'sinklesson.think-little' : 'sinklesson.guess-little');
    await this.petPress(floats(w.thing));
    await this.splash(little);
    this.ctx.pet.cheer();
    await this.ctx.say(w.line);
    if (explain) await this.ctx.say('sinklesson.rule');
    await this.clearLessonWater();
    const t = PAIR_LESSON.together;
    const bigApple = this.lessonThing(t.thing, t.big, left);
    const littleApple = this.lessonThing(t.thing, t.small, right);
    await this.ctx.tw.wait(0.4);
    await this.splash(bigApple);
    await this.ctx.say('sinklesson.big-apple');
    void this.ctx.instruct(explain ? 'sinklesson.finish' : 'sinklesson.pair-ask');
    const guess = await this.herGuess();
    await this.splash(littleApple);
    await this.react(guess === littleApple.floats);
    await this.ctx.say(t.line);
    await this.ctx.say('sinklesson.pair-you');
  }

  /** A thing of the pet's own for the lesson: never one of the round's, and it files nothing in the journal. */
  private lessonThing(thing: Thing, size: number, at: { x: number; y: number }): Item {
    const node = new Container();
    node.addChild(thingArt(thing));
    node.position.set(at.x, at.y);
    node.scale.set(0);
    node.eventMode = 'none';
    this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.tankFront));
    void this.ctx.tw.to(node.scale, { x: size, y: size }, { duration: 0.35, ease: ease.outBack });
    return { thing: null, floats: floats(thing), word: thingWord(thing), size, node, drag: null, done: true };
  }

  /** The lesson's things leave the tank. */
  private async clearLessonWater() {
    const used = this.wet.splice(0);
    for (const w of used) void this.ctx.tw.to(w.node, { alpha: 0 }, { duration: 0.3 });
    await this.ctx.tw.wait(0.3);
    for (const w of used) w.node.destroy({ children: true });
    this.nextSlot = 0;
  }

  /** The pet makes its guess on the real button, so she sees where a guess goes. */
  private async petPress(floatsGuess: boolean) {
    const b = floatsGuess ? this.floatButton : this.sinkButton;
    this.lesson.glow = [b];
    this.drawGlow();
    sfx.tick();
    b.scale.set(0.88);
    await this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    await this.ctx.tw.wait(0.3);
    this.lesson.glow = [];
    this.drawGlow();
  }

  /** Her guess in the lesson: either button, and never wrong. */
  private herGuess(): Promise<boolean> {
    return new Promise((done) => {
      this.lesson.idle = 0;
      this.lesson.ask = (floatsGuess) => {
        this.lesson.ask = null;
        this.lesson.glow = [];
        this.drawGlow();
        const b = floatsGuess ? this.floatButton : this.sinkButton;
        b.scale.set(0.9);
        void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
        done(floatsGuess);
      };
    });
  }

  private async react(right: boolean) {
    if (right) this.ctx.pet.cheer();
    else sfx.sparkle();
    await this.ctx.say(right ? 'sink.right' : 'sink.surprise');
  }

  /** A quiet board while the pet waits for her guess: both buttons glow and it asks again. Never counted. */
  private nudgeLesson(dt: number) {
    if (!this.lesson.ask) return;
    this.lesson.idle += dt;
    if (this.lesson.idle < LESSON_NUDGE) return;
    this.lesson.idle = 0;
    this.lesson.glow = [this.floatButton, this.sinkButton];
    this.drawGlow();
    void this.ctx.say('sinklesson.nudge');
  }

  // Sorting ---------------------------------------------------------------------------

  private basketAt(x: number, y: number): 'float' | 'sink' | null {
    return sinkBasketAt(this.L, x, y);
  }

  private sort(item: Item, x: number, y: number): boolean {
    if (this.busy || this.finished || item.done) return false;
    const basket = this.basketAt(x, y);
    if (!basket) return false;
    const right = (basket === 'float') === item.floats;
    item.done = true;
    item.drag!.enabled = false;
    if (right) {
      this.wrong = 0;
      sfx.bell(5 + this.items.filter((i) => i.done).length, 0.3);
      this.toBasket(item, basket);
      this.after();
      return true;
    }
    // Not quite: test it in the water, then it goes where it belongs.
    this.misses++;
    this.wrong++;
    if (this.wrong === 2) this.hints++;
    sfx.boing();
    void this.ctx.say('sink.oops');
    this.busy = true;
    void this.splash(item).then(async () => {
      await this.ctx.say(item.floats ? 'sink.floats' : 'sink.sinks');
      if (this.wrong >= 2) void this.ctx.say('sink.hint');
      this.wet.splice(
        this.wet.findIndex((w) => w.node === item.node),
        1,
      );
      this.toBasket(item, item.floats ? 'float' : 'sink');
      this.busy = false;
      this.after();
    });
    this.drawGlow();
    return true;
  }

  private toBasket(item: Item, kind: 'float' | 'sink') {
    const n = this.basketFill[kind]++;
    const x = this.L.baskets[kind].x - 50 + (n % 3) * 50;
    const y = this.L.baskets[kind].y - 10 - Math.floor(n / 3) * 30;
    this.ctx.tw.kill(item.node);
    void this.ctx.tw.to(item.node, { x, y }, { duration: 0.35, ease: ease.outQuad });
    void this.ctx.tw.to(item.node.scale, { x: 0.55, y: 0.55 }, { duration: 0.35 });
  }

  private after() {
    this.drawGlow();
    if (this.items.every((i) => i.done) && !this.busy) void this.end();
  }

  private async end() {
    if (this.finished) return;
    this.finished = true;
    await this.ctx.tw.wait(1.4);
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('sink.done');
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [...this.seen].map((t) => entryId('sink-float', t)),
    });
  }

  // Make it float ----------------------------------------------------------------------

  private tileFor(shape: ClayShape) {
    return this.tiles.find((t) => t.shape === shape)!;
  }

  private setClay(shape: ClayShape | 'ball') {
    this.clayShape = shape;
    this.leak.water = this.drawnWater = 0;
    drawClay(this.clayArt, shape, this.experiments[this.experiment].color);
  }

  /** A fresh lump: it is shown sinking first, then the tiles ask her to change its shape. */
  private async nextExperiment() {
    const e = this.experiments[this.experiment];
    if (!e) return void this.end();
    const tw = this.ctx.tw;
    this.sunk = 0;
    this.hinted = this.glowOn = false;
    this.sameWeight?.destroy({ children: true });
    this.sameWeight = null;
    for (const t of this.tiles) drawClay(t.icon, t.shape, e.color);
    this.setClay('ball');
    this.clay.visible = true;
    this.clay.alpha = 1;
    this.clay.rotation = 0;
    this.clayAt = 'shelf';
    this.clay.scale.set(0);
    this.resize(this.view);
    await tw.to(this.clay.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    await this.ctx.say('sink.clay-sinks');
    await this.dunk();
    await this.lift();
    this.choosing = true;
    this.resize(this.view);
    void this.ctx.instruct('sink.clay-ask');
  }

  private tryShape(shape: ClayShape) {
    if (!this.choosing || this.finished) return;
    this.choosing = false;
    this.glowOn = false;
    const node = this.tileFor(shape).node;
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    this.resize(this.view);
    void this.trial(shape);
  }

  /** One trial: squash the clay into the shape, drop it in, and say what happened and why. */
  private async trial(shape: ClayShape) {
    const tw = this.ctx.tw;
    sfx.squish();
    await tw.to(this.clay.scale, { x: 1.3, y: 0.6 }, { duration: 0.15, ease: ease.outQuad });
    this.setClay(shape);
    await tw.to(this.clay.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    const floated = await this.dunk();
    await this.ctx.say(CLAY_SHAPES[shape].line);
    if (floated) {
      this.ctx.pet.cheer();
      sfx.sparkle();
      const icon = (this.sameWeight = sameWeightIcon(this.experiments[this.experiment].color));
      icon.eventMode = 'none';
      this.ctx.stage.addChildAt(icon, this.ctx.stage.getChildIndex(this.glow));
      icon.scale.set(0);
      this.resize(this.view);
      void tw.to(icon.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      await this.ctx.say('sink.clay-same');
      await tw.wait(0.6);
      this.experiment++;
      if (this.experiment >= this.experiments.length) return void this.end();
      await tw.to(this.clay, { alpha: 0 }, { duration: 0.4 });
      return void this.nextExperiment();
    }
    this.sunk++;
    await this.lift();
    if (this.sunk >= 2) this.showClayHint();
    this.choosing = true;
    this.resize(this.view);
  }

  /** The boat tile glows with a spoken clue: after two sinking trials, or when she asks. One hint per experiment. */
  private showClayHint() {
    if (this.finished || this.plan.mode !== 'shape') return;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    this.glowOn = true;
    this.drawGlow();
    void this.ctx.say('sink.clay-hint');
  }

  /** Arcs the clay into the middle of the tank. A boat bobs; a leaky boat fills through its hole first; the rest sink. */
  private async dunk(): Promise<boolean> {
    const t = this.tank;
    const tw = this.ctx.tw;
    const node = this.clay;
    const x = (t.l + t.r) / 2;
    this.clayAt = 'moving';
    tw.kill(node);
    await tw.to(node, { x, y: t.top - 70 }, { duration: 0.45, ease: ease.outQuad });
    await tw.to(node, { y: t.surface }, { duration: 0.25, ease: ease.inQuad });
    sfx.splash();
    this.ctx.particles.burst(x, t.surface, {
      colors: [swatch.blue.fill, swatch.blue.light],
      count: 14,
      speed: [150, 320],
      gravity: 700,
      angle: -Math.PI / 2,
      spread: 1.4,
      size: [0.3, 0.5],
    });
    if (this.clayShape === 'boat' || this.clayShape === 'leaky') {
      await tw.to(node, { y: t.surface - 8 }, { duration: 0.3, ease: ease.outBack });
      this.clayAt = 'float';
      if (this.clayShape === 'boat') {
        sfx.pop(9);
        return true;
      }
      await tw.wait(0.4);
      for (let i = 0; i < 4; i++)
        void tw.wait(i * 0.25).then(() =>
          this.ctx.particles.burst(node.x + 14, node.y + 30, {
            kind: 'ring',
            colors: [swatch.white.fill],
            count: 3,
            speed: [20, 50],
            gravity: -120,
            angle: -Math.PI / 2,
            spread: 0.5,
            life: [0.6, 1],
          }),
        );
      await tw.to(this.leak, { water: 1 }, { duration: 1, ease: ease.inOutSine });
      this.clayAt = 'moving';
    }
    for (let i = 0; i < 3; i++) void tw.wait(0.2 + i * 0.25).then(() => sfx.pop(3 - i));
    this.ctx.particles.burst(x, t.surface + 40, {
      kind: 'ring',
      colors: [swatch.white.fill],
      count: 6,
      speed: [20, 60],
      gravity: -120,
      angle: -Math.PI / 2,
      spread: 0.6,
      life: [0.8, 1.2],
    });
    await tw.to(
      node,
      { y: t.bottom - 30, rotation: this.clayShape === 'leaky' ? 0.25 : 0 },
      { duration: this.clayShape === 'flat' ? 1.5 : 1.1, ease: ease.inOutSine },
    );
    sfx.clunk();
    this.clayAt = 'bottom';
    await tw.wait(0.3);
    return false;
  }

  /** A sunk shape comes out of the water and back to the shelf as the lump, so every trial starts from the same clay. */
  private async lift() {
    const tw = this.ctx.tw;
    this.clayAt = 'moving';
    await tw.to(this.clay, { y: this.tank.top - 70, rotation: 0 }, { duration: 0.5, ease: ease.outQuad });
    sfx.squish();
    this.setClay('ball');
    await tw.to(this.clay, this.shelf(), { duration: 0.4, ease: ease.inOutSine });
    this.clayAt = 'shelf';
  }

  private shelf() {
    return { x: this.view.w * 0.86, y: this.view.h * 0.42 };
  }

  // Layout -----------------------------------------------------------------------------

  resize(v: View) {
    this.view = v;
    const L = (this.L = sinkLayout(v.w, v.h, this.plan.mode, !!v.upright));
    const counter = L.counter;
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.teal.light)
      .rect(0, counter, v.w, v.h - counter)
      .fill(wood.light)
      .rect(0, counter - 8, v.w, 12)
      .fill(wood.fill);
    const sorting = this.plan.mode === 'sort';
    const guessing = this.guessMode;
    const shaping = this.plan.mode === 'shape';
    // The lap level holds one big thing above the water, so its tank sits lower to leave the sky for it.
    const { l, r, top } = L.tank;
    this.tank = { l, r, top, surface: top + 80, bottom: counter };
    // Upright, just over the tank, below the grown-up tip.
    this.held = { x: (l + r) / 2, y: v.upright ? top - 120 : (top + 110) / 2 + 10 };
    this.catcher.hitArea = new Rectangle(0, 0, v.w, v.h);
    const t = this.tank;
    drawTank(this.tankBack.clear(), this.tankFront.clear(), t);

    const b = this.baskets.clear();
    if (sorting) {
      for (const kind of ['float', 'sink'] as const) {
        const { x, y } = L.baskets[kind];
        b.roundRect(x - BASKET_W / 2, y - BASKET_H / 2, BASKET_W, BASKET_H, 26)
          .fill(kind === 'float' ? swatch.blue.light : swatch.white.light)
          .stroke({ width: 6, color: wood.line });
      }
      this.drawBasketIcons();
    }

    const waiting = this.items.filter((i) => !i.done);
    this.tray.clear();
    if (shaping) this.layoutClay(v);
    else if (this.plan.mode === 'hold') {
      if (this.holding) this.holding.node.position.set(this.held.x, this.held.y);
    } else if (!guessing) {
      const { homes, box } = trayHomes(v.w, v.h, waiting.length, !!v.upright);
      this.tray.roundRect(box.x, box.y, box.w, box.h, 30).fill({ color: swatch.white.fill, alpha: 0.6 });
      waiting.forEach((item, i) => {
        if (item.drag) item.drag.home = homes[i];
        if (!item.drag?.dragging) {
          this.ctx.tw.kill(item.node);
          item.node.position.set(homes[i].x, homes[i].y);
        }
      });
    } else {
      // The thing to guess about waits on the right, with the two guess buttons below the tank. Big and small shows the
      // pair together there, the big one above the small one.
      const pairing = this.plan.mode === 'pair';
      const at = Math.min(this.current, this.items.length - 1);
      const pairEnd = at - (at % 2) + 1;
      this.items.forEach((item, i) => {
        item.node.visible = pairing
          ? (i >= pairEnd - 1 && i <= pairEnd) || this.wet.some((w) => w.node === item.node)
          : i <= this.current || item.done;
        if (item.done) return;
        if (pairing)
          item.node.position.set(L.pair[item.pair?.big ? 0 : 1].x, L.pair[item.pair?.big ? 0 : 1].y);
        else if (i === this.current) item.node.position.set(L.guess.x, L.guess.y);
      });
      this.floatButton.position.set(L.buttons.float.x, L.buttons.float.y);
      this.sinkButton.position.set(L.buttons.sink.x, L.buttons.sink.y);
    }
    for (const w of this.wet) {
      w.node.x = this.slotX(w.slot);
      if (w.settled) w.node.y = w.floats ? t.surface - 8 : t.bottom - w.rest;
    }
    this.drawGlow();
  }

  private layoutClay(v: View) {
    const t = this.tank;
    const e = this.experiments[Math.min(this.experiment, this.experiments.length - 1)];
    const xs = spread(3, 150, v.w - 40, 200);
    for (const tl of this.tiles) {
      tl.node.position.set(xs[e.order.indexOf(tl.shape)], v.h - 85);
      tl.node.visible = this.choosing || this.sunk > 0 || this.clayShape !== 'ball';
      tl.node.alpha = this.choosing ? 1 : 0.5;
    }
    const x = (t.l + t.r) / 2;
    if (this.clayAt === 'shelf') this.clay.position.copyFrom(this.shelf());
    else if (this.clayAt === 'float') this.clay.x = x;
    else if (this.clayAt === 'bottom') this.clay.position.set(x, t.bottom - 30);
    this.sameWeight?.position.copyFrom(this.shelf());
  }

  private readonly basketIcons: Container[] = [];
  private drawBasketIcons() {
    if (!this.basketIcons.length) {
      for (const icon of [floatIcon(), sinkIcon()]) {
        icon.alpha = 0.5;
        icon.scale.set(1.2);
        this.basketIcons.push(icon);
        this.ctx.stage.addChildAt(icon, this.ctx.stage.getChildIndex(this.baskets) + 1);
      }
    }
    for (const [i, kind] of (['float', 'sink'] as const).entries())
      this.basketIcons[i].position.set(this.L.baskets[kind].x, this.L.baskets[kind].y + 30);
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (this.lesson.glow.length) {
      for (const b of this.lesson.glow)
        g.roundRect(b.x - 92, b.y - 82, 184, 164, 30).stroke({ width: 8, color: swatch.yellow.line });
      return;
    }
    if (this.plan.mode === 'shape') {
      if (!this.glowOn || !this.choosing || this.finished) return;
      const b = this.tileFor('boat').node;
      g.roundRect(b.x - 92, b.y - 82, 184, 164, 30).stroke({ width: 8, color: swatch.yellow.line });
      return;
    }
    if (this.wrong < 2 || this.finished || this.plan.mode !== 'sort') return;
    const next = this.items.find((i) => !i.done);
    if (!next) return;
    const { x, y } = this.L.baskets[next.floats ? 'float' : 'sink'];
    g.roundRect(x - 108, y - 78, 216, 156, 30).stroke({
      width: 8,
      color: swatch.yellow.line,
    });
    if (next.drag)
      g.roundRect(next.drag.home.x - 66, next.drag.home.y - 66, 132, 132, 24).stroke({
        width: 8,
        color: swatch.yellow.line,
      });
  }

  /** Couch play on guessing levels: left and right choose float or sink; the bottom button makes the guess. */
  control(input: CouchControls) {
    this.couchOn = true;
    if (this.plan.mode === 'shape') {
      if (!this.choosing || this.finished) return;
      for (const p of input.players) {
        if (p.direction === 0) this.pick = Math.min(2, this.pick + 1);
        else if (p.direction === 2) this.pick = Math.max(0, this.pick - 1);
        if (p.action) return void this.tryShape(this.experiments[this.experiment].order[this.pick]);
      }
      return;
    }
    if (!this.guessMode || !this.guessing || this.finished) return;
    for (const p of input.players) {
      if (p.direction === 0) this.pick = 1;
      else if (p.direction === 2) this.pick = 0;
      if (p.action) this.guess(this.pick === 0);
    }
  }

  /** The "watch me" demo: a player who knows how things behave in water, choosing and pressing. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    out.players[0].active = true;
    this.botWait -= dt;
    if (this.plan.mode === 'shape') {
      if (!this.choosing || this.finished || this.botWait > 0) return out;
      const want = this.experiments[this.experiment].order.indexOf('boat');
      if (want === this.pick) out.players[0].action = true;
      else out.players[0].direction = want > this.pick ? 0 : 2;
      this.botWait = want === this.pick ? 1.2 : 0.6;
      return out;
    }
    if (!this.guessing || this.finished || this.botWait > 0) return out;
    const want = this.items[this.current].floats ? 0 : 1;
    if (want === this.pick) {
      out.players[0].action = true;
      this.botWait = 1.2;
    } else {
      out.players[0].direction = want === 1 ? 0 : 2;
      this.botWait = 0.6;
    }
    return out;
  }

  update(dt: number) {
    this.clock += dt;
    this.nudgeLesson(dt);
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    const ring = this.ring.clear();
    if (this.couchOn && this.choosing && !this.finished) {
      const b = this.tileFor(this.experiments[this.experiment].order[this.pick]).node;
      ring.roundRect(b.x - 92, b.y - 82, 184, 164, 30).stroke({ width: 8, color: swatch.teal.line });
    }
    if (this.plan.mode === 'shape') {
      if (this.leak.water !== this.drawnWater) {
        this.drawnWater = this.leak.water;
        drawClay(this.clayArt, this.clayShape, this.experiments[this.experiment].color, this.leak.water);
      }
      if (this.clayAt === 'float') {
        this.clay.y = this.tank.surface - 8 + Math.sin(this.clock * 2.4) * 4;
        this.clay.rotation = Math.sin(this.clock * 1.8) * 0.08;
      }
    }
    if (this.couchOn && this.guessing && !this.finished) {
      const b = this.pick === 0 ? this.floatButton : this.sinkButton;
      ring.roundRect(b.x - 92, b.y - 82, 184, 164, 30).stroke({ width: 8, color: swatch.teal.line });
    }
    if (this.holding) {
      // The held thing sways gently while it waits; nothing drops it but her touch.
      this.holding.node.y = this.held.y + Math.sin(this.clock * 2) * 6;
      this.holding.node.rotation = Math.sin(this.clock * 1.4) * 0.1;
    }
    for (const w of this.wet) {
      if (!w.settled || !w.floats) continue;
      w.node.y = this.tank.surface - 8 + Math.sin(this.clock * 2.4 + w.phase) * 4;
      w.node.rotation = Math.sin(this.clock * 1.8 + w.phase) * 0.08;
    }
  }

  destroy() {
    for (const i of this.items) i.drag?.destroy();
    this.catcher.removeAllListeners();
  }
}

function tankArt(seed = 1): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const g = new Graphics();
  drawTank(g, g, { l: -90, r: 90, top: -150, surface: -100, bottom: 0 });
  c.addChild(g);
  const floater = thingArt(rng.pick(['duck', 'boat', 'ball'] as Thing[]));
  floater.scale.set(0.6);
  floater.position.set(-34, -108);
  const sinker = thingArt(rng.pick(['rock', 'key', 'coin'] as Thing[]));
  sinker.scale.set(0.5);
  sinker.position.set(36, -24);
  c.addChild(floater, sinker);
  return c;
}

export const sinkFloat: GameModule = {
  id: 'sink-float',
  liveController: true,
  name: 'Sink or Float',
  titleLine: 'game.sink-float',
  region: 'tinker-lab',
  challenge: 'noticing',
  skills: ['science', 'prediction', 'sorting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  uprightLevels: UPRIGHT_LEVELS,
  levels: (b) => rangeFor(SINK_LEVELS, b),
  entryLevels: [HOLD_LEVEL],
  describeLevel: (l) => sinkPlan(l).name,
  music: STYLES.bubbles,
  coplayHint: 'Before each splash, ask {name}: will it float or sink? Every guess is a good guess.',
  coplayHintLap:
    'Before each splash, say what you think: "I think it will float!" Then watch it with {name}. Every guess is a good guess.',
  offScreen: 'At bath time, test a spoon, a cup, a toy and a sponge: which float and which sink?',
  hubIcon: () => new WigglyIcon(tankArt()),
  touchDemo: true,
  // Level 3 is where she first guesses before a test, level 9 where size stops deciding: the pet runs the experiment first.
  lessons: [...SINK_LESSONS],
  sticker: (seed) => tankArt(seed),
  create: (ctx) => {
    const mode = sinkPlan(ctx.level).mode;
    if (mode === 'raft') return new GardenRaft(ctx);
    if (mode === 'boat') return new BoatLoad(ctx);
    return mode === 'salt' ? new SaltTanks(ctx) : new SinkFloat(ctx);
  },
};
