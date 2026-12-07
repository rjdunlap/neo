import { Circle, Container, Graphics, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import type { CompanionRig } from '../../creatures/companion';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { prop } from '../../art/props';
import { sfx } from '../../audio/sfx';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { entryId } from '../../content/journal';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { idle, type CouchControls } from '../../engine/controller';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { CLOUDS } from './course';
import {
  cloudAt,
  cloudCount,
  NEAR_FAR_WINDOW,
  friendSpots,
  judge,
  nearestPad,
  notchesReached,
  notchStep,
  cloudBag,
  SKIES,
  skyIndex,
  judgeFriend,
  MAX_PULL,
  MAGNET_AFTER,
  magnetPull,
  MIN_PULL,
  nextAsk,
  padAt,
  PADS,
  planFor,
  pullFor,
  pullToTake,
  reach,
  revealsPullRule,
  targets,
  type LaunchPlan,
  type SpringKind,
  launchLayout,
  PAD_W,
} from './logic';
import { padArt, starArt } from './common';
import {
  drawDots,
  drawFootprint,
  drawNotchArcs,
  drawPennant,
  drawPullArrow,
  drawSpringArt,
  FRIEND_SCALE,
  PET_SCALE,
  SPRING_STYLE,
  SQUASH,
} from './art';

/** Shared spring, flight, pull, cloud, and scoring mechanics for Bouncy Launch modes. */
export class BouncyLaunch implements Game {
  readonly plan: LaunchPlan;
  readonly targets: number[];
  /** Feed the friend: where the friend stands for each shot, as a fraction along the strip. */
  readonly spots: number[] = [];
  askForHint?: () => void;
  hintLabel?: string;
  protected view: View;
  readonly pet: CompanionRig;
  readonly pads: Container[] = [];
  shot = 0;
  misses = 0;
  hints = 0;
  /** How far every launch landed from the middle of its cloud, as a fraction of the strip, added up. */
  off = 0;
  /** Where the last landing was (0..1 along the strip), for compare levels. */
  last: number | undefined;
  ask: 'farther' | 'nearer' | undefined;
  flying = false;
  finished = false;
  hinting = false;
  /**
   * The next shot's instruction, waiting behind the last right landing's line (U7 R4): said when the line ends, at her
   * first pull or key, or by the guide; `askGen` drops a stale wait.
   */
  unasked = false;
  private askGen = 0;
  /** Landing distances produced by deliberate pulls (the tap-only level has none). */
  readonly observedPulls: number[] = [];

  protected readonly backdrop: Backdrop;
  private readonly spring = new Graphics();
  private readonly preview = new Graphics();
  /** The pet itself launches, so the fixed spring base is the safe instruction-replay target. */
  protected readonly replay = new Container();
  protected readonly star = starArt(30);
  private readonly flag = new Graphics();
  private readonly flagNumbers = new Container();
  protected readonly lastArc = new Graphics();
  /** The five notches on the spring: arcs that brighten as the pull passes each. */
  private readonly notches = new Graphics();
  private notchKey = '';
  /** How many notches the pull in hand has reached, so a tick sounds only as one is first crossed. */
  private notchSeen = 0;
  /** Footprint puffs on the grass where each landing came down (fractions along the strip). */
  private readonly footprints = new Graphics();
  private prints: number[] = [];
  /** Level 1: the five taps visit the five clouds once each, in a seeded order. */
  private bag: number[] = [];
  protected readonly compareRing = new Graphics();
  protected lastFlight: number | undefined;
  private arcAge = 0;
  private readonly predictionFlights: number[] = [];
  /** A ring around the cloud the child predicted; it stays there while the flight proves the answer. */
  protected readonly predictionRing = new Graphics();
  protected readonly pullArrow = new Graphics();
  private friend: Critter | null = null;
  private friendName = '';
  private snack: Container | null = null;
  private emptyPulls = 0;
  private wobble = 0;
  private rawPull = 0;
  /** The finger pulling the spring, and where it first touched. */
  private grab: { id: number; from: { x: number; y: number } } | null = null;
  private readonly release = (e: { pointerId: number }) => {
    if (!this.grab || e.pointerId !== this.grab.id) return;
    this.grab = null;
    if (!this.letGo()) {
      this.emptyPulls++;
      void this.ctx.say(this.rawPull >= MIN_PULL ? 'launch.wrong-way' : 'launch.too-short');
      this.returnToSeat();
    } else {
      this.emptyPulls = 0;
      this.pullArrow.clear();
    }
  };
  private readonly cancel = (e: { pointerId: number }) => {
    if (!this.grab || e.pointerId !== this.grab.id) return;
    this.grab = null;
    this.preview.clear();
    this.returnToSeat();
  };
  private returnToSeat() {
    void this.ctx.tw
      .to(this.pet, { x: this.seat.x, y: this.seat.y }, { duration: 0.3, ease: ease.outBack })
      .then(() => this.drawSpring());
  }
  protected wrongs = 0;
  private clock = 0;
  protected seat = { x: 0, y: 0 };
  private flight: { pts: { x: number; y: number }[]; t: number; duration: number; done: () => void } | null =
    null;
  protected strip = { x0: 0, x1: 0, y: 0 };
  private controllerPower = 0.5;
  /** Driven by a stick or keys (couch play, or a key pressed on the island) instead of a finger: the spring squashes straight down by the power. */
  private stick = false;
  private botWait = 1;
  /** Couch challenge: a fixed run of small clouds, scored by launches. Null in ordinary play. */
  protected readonly course: { padWidth: number } | null;
  /** Launches taken at each cloud finished so far. */
  private done: number[] = [];
  /** Launches at the cloud in play, carried across a reload so leaving cannot erase them. */
  private tries = 0;
  private assisted = false;
  private told = false;
  private instruction: { id: LineId; vars?: LineVars } | null = null;
  /** The cloud chosen before this shown pull is released. Predictions are never misses. */
  prediction: number | undefined;

  /** The "watch me" demo: hold toward the next cloud's power, then press the launch button. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    this.botWait -= dt;
    const target = this.targets[this.shot];
    if (this.flying || this.finished || this.grab || this.unasked || this.botWait > 0 || target === undefined)
      return out;
    const gap = cloudAt(this.plan, target) - this.controllerPower;
    out.players[0].active = true;
    if (Math.abs(gap) > 0.015) out.players[0].x = Math.max(-1, Math.min(1, gap / (Math.max(dt, 1e-3) * 0.5)));
    else {
      out.players[0].action = true;
      this.botWait = 1.4;
    }
    return out;
  }

  /**
   * The ghost finger on the how-to card: tap the spring on the first level, and after that put a finger on the pet, pull it
   * back and down by the pull that lands where it should (on the cloud, or nearer or farther than last time), and let go.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.flying || this.finished || this.grab || this.unasked) return null;
    if (this.plan.mode === 'tap') return { tap: { on: this.pet, x: this.pet.touch.x, y: this.pet.touch.y } };
    if (this.plan.mode === 'predict') {
      const target = this.targets[this.shot];
      return target === undefined ? null : { tap: { on: this.pads[target] } };
    }
    const pull = pullToTake(this.plan, this.shot, this.targets, this.last, this.spots, this.pullSpringKind());
    // Back and down, the way the leash allows; the finger travels as far as the pet is to be pulled.
    const from = {
      x: this.seat.x + this.pet.touch.x * PET_SCALE,
      y: this.seat.y + this.pet.touch.y * PET_SCALE,
    };
    const d = { x: -0.35, y: 0.94 };
    const len = Math.hypot(d.x, d.y);
    return {
      trace: { on: this.ctx.stage, ...from },
      via: [{ on: this.ctx.stage, x: from.x + (d.x / len) * pull, y: from.y + (d.y / len) * pull }],
      receiver: this.pet,
    };
  }

  control(input: CouchControls, dt: number) {
    if (this.flying || this.finished || this.grab) return;
    const p = input.players.find((p) => p.x || p.y || p.action);
    // A key before she has heard where this shot should land: she hears it now, and the key still moves the spring.
    if (p) this.askNow();
    if (!p) {
      // The first key on the island (GameScene passes control() only after a real press) shows the spring at once.
      if (!this.stick) {
        this.stick = true;
        this.squash();
      }
      return;
    }
    // Down (or right) squashes the spring for more power; up (or left) lets it back up.
    const push = Math.max(-1, Math.min(1, p.x + p.y));
    this.stick = true;
    this.controllerPower = Math.max(0, Math.min(1, this.controllerPower + push * dt * 0.5));
    this.squash();
    if (p.action) this.fire();
  }

  /** The spring squashed straight down by the current power, the pet riding on top of it. */
  private squash() {
    this.pet.position.set(this.seat.x, this.seat.y + this.controllerPower * SQUASH);
    this.drawPreview();
    this.drawSpring();
  }

  /** A finger came back after keys on the island: the spring springs back up and the pet waits on it to be pulled. */
  touchReturned() {
    if (!this.stick || this.ctx.couch || this.finished) return;
    this.stick = false;
    // In the air the hop back lands it on the unsquashed seat.
    if (this.flying) return;
    this.ctx.tw.kill(this.pet);
    this.pet.position.set(this.seat.x, this.restingY());
    this.drawPreview();
    this.drawSpring();
  }

  /** Let the squashed spring go. The power is already the landing spot, so no pull has to be measured. */
  private fire() {
    if (this.flying || this.finished) return;
    this.preview.clear();
    void this.launch(this.controllerPower);
  }

  /** Where the pet sits on the spring between launches. */
  protected restingY() {
    return this.seat.y + (this.stick ? this.controllerPower * SQUASH : 0);
  }

  protected get handlesOwnInput() {
    return false;
  }

  protected get hasPads() {
    return this.plan.mode !== 'friend';
  }

  protected get tapsPadsToPredict() {
    return this.plan.mode === 'predict';
  }

  protected get showsPreviewOnResize() {
    return this.plan.mode === 'predict';
  }

  protected get recordObservedPulls() {
    return this.plan.mode !== 'tap' && !this.stick;
  }

  protected get hidesHistoryArc() {
    return this.plan.mode === 'tap' || !!this.ctx.couch;
  }

  protected get showsFootprints() {
    return (
      (this.notched || this.plan.mode === 'predict') &&
      !this.course &&
      !this.ctx.couch &&
      this.plan.mode !== 'friend'
    );
  }

  protected get showsNotches() {
    return true;
  }

  protected get showsPreview() {
    return this.hinting;
  }

  protected get playsLandingMarimba() {
    return !this.course;
  }

  constructor(
    protected readonly ctx: GameContext,
    preTargets?: number[],
  ) {
    this.view = ctx.view;
    const run = ctx.couch?.course;
    if (run?.id === 'clouds') {
      // A star over each cloud, as in the "land on the cloud with the star" level, but on the course's own clouds.
      this.plan = planFor(3);
      this.targets = [...CLOUDS.targets];
      this.course = { padWidth: CLOUDS.padWidth };
      this.shot = run.resume.board;
      this.done = run.resume.done.slice();
      this.tries = run.resume.attempts;
      this.assisted = run.resume.assisted;
    } else {
      this.plan = planFor(ctx.level);
      this.course = null;
      if (preTargets !== undefined) {
        this.targets = preTargets;
      } else if (this.plan.mode === 'friend') {
        this.targets = [];
        this.spots = friendSpots(this.plan, ctx.rng);
      } else {
        this.targets = targets(this.plan, ctx.rng);
      }
      if (this.plan.mode === 'tap') this.bag = cloudBag(ctx.rng, this.plan.shots);
    }
    const skies = this.course ? SKIES[0] : SKIES[skyIndex(ctx.rng)];
    this.backdrop = new Backdrop(
      {
        sky: skies.sky,
        hills: skies.hills,
        horizon: 0.78,
        clouds: 4,
        sun: true,
        seed: 88,
      },
      ctx.view,
    );
    this.flag.eventMode =
      this.flagNumbers.eventMode =
      this.lastArc.eventMode =
      this.notches.eventMode =
      this.footprints.eventMode =
      this.compareRing.eventMode =
        'none';
    ctx.stage.addChild(
      this.backdrop,
      this.footprints,
      this.lastArc,
      this.flag,
      this.flagNumbers,
      this.compareRing,
      this.predictionRing,
      this.pullArrow,
    );
    this.pullArrow.eventMode = 'none';
    const padW = this.course?.padWidth ?? 0.85;
    for (let i = 0; i < cloudCount(this.plan); i++) {
      const pad = new Container();
      // Near or far's two big clouds are drawn to the strip's width in resize(), so each shows its whole window.
      if (this.plan.mode !== 'nearfar') pad.addChild(padArt(PAD_W * padW));
      if (this.plan.mode === 'number' || this.plan.mode === 'predict' || this.plan.mode === 'between') {
        const n = label(String(i + 1), 46, ink);
        n.anchor.set(0.5);
        n.y = -22;
        pad.addChild(n);
      }
      this.pads.push(pad);
      pad.visible = this.hasPads;
      ctx.stage.addChild(pad);
      if (this.tapsPadsToPredict) onTap(pad, () => void this.predict(i), { cooldown: 500 });
    }
    this.star.visible = this.plan.mode === 'star' || this.plan.mode === 'nearfar';
    this.stick = !!ctx.couch;
    // The pet is the one flying, so the corner guide steps out (as in Splish Splash).
    ctx.pet.visible = false;
    this.pet = ctx.companion();
    this.pet.scale.set(PET_SCALE);
    // Body-centred, and never smaller than the pip's old 190-unit circle, whatever the species.
    this.pet.hitArea = this.pet.touchArea(Math.max(0, 190 - this.pet.touch.r));
    this.replay.hitArea = new Circle(0, 0, 68);
    onTap(this.replay, () => this.repeatInstruction(), { cooldown: 500 });
    ctx.track(this.pet);
    if (this.plan.mode === 'friend') {
      // A friend waits on the grass, not on a cloud, with a snack at its feet.
      const kind: CritterName = ctx.rng.pick(['bunny', 'duck'] as const);
      this.friendName = kind === 'bunny' ? 'Bunny' : 'Duck';
      this.friend = new Critter(CRITTERS[kind]);
      this.friend.scale.set(FRIEND_SCALE);
      this.friend.eventMode = 'none';
      this.snack = prop('apple', 'red');
      this.snack.scale.set(0.45);
      this.snack.eventMode = 'none';
      ctx.track(this.friend);
      ctx.stage.addChild(this.friend, this.snack);
    }
    ctx.stage.addChild(this.star, this.spring, this.notches, this.preview, this.replay, this.pet);
    if (this.plan.mode === 'tap') {
      onTap(this.pet, () => void this.launch(padAt(this.bag[this.shot] ?? this.ctx.rng.int(0, PADS - 1))), {
        cooldown: 500,
      });
    } else if (!this.handlesOwnInput && this.plan.mode !== 'predict') {
      this.bindSlingshot();
    }
  }

  protected bindSlingshot() {
    // A slingshot pull, not a drag-and-drop: the pet moves by however far the finger moves,
    // wherever on the pet it was grabbed (drag.ts would snap the pet onto the fingertip).
    this.pet.eventMode = 'static';
    this.pet.on('pointerdown', (e: FederatedPointerEvent) => {
      if (this.flying || this.finished || this.grab || palmOnGlass()) return;
      if (!this.canStartPull()) return;
      // A pull before she has heard where this shot should land: she hears it now, and the pull goes on.
      this.askNow();
      this.grab = { id: e.pointerId, from: this.ctx.stage.toLocal(e.global) };
      this.rawPull = 0;
      this.notchSeen = 0;
      this.wobble = 0.35;
      this.pet.rotation = 0.07;
      sfx.squeak(6);
    });
    this.pet.on('globalpointermove', (e: FederatedPointerEvent) => {
      if (!this.grab || e.pointerId !== this.grab.id) return;
      const p = this.ctx.stage.toLocal(e.global);
      this.pull(this.seat.x + p.x - this.grab.from.x, this.seat.y + p.y - this.grab.from.y);
    });
    this.ctx.listen(window, 'pointerup', this.release);
    this.ctx.listen(window, 'pointercancel', this.cancel);
    this.pet.on('pointercancel', this.cancel);
    // The ghost finger on the how-to card lets go on the pet itself (it sends no window events); a real release reaches both, and the second finds the pull already gone.
    this.pet.on('pointerup', this.release);
    this.pet.on('pointerupoutside', this.release);
  }

  protected canStartPull() {
    return true;
  }

  protected wobblePet() {
    this.wobble = 0.35;
    this.pet.rotation = 0.07;
    sfx.squeak(6);
  }

  start(): void {
    // A challenge run left after its last cloud was landed on has nothing more to play: settle it.
    if (this.course && this.shot >= this.targets.length) {
      void this.finale();
      return;
    }
    void this.askShot();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const L = launchLayout(v.w, v.h, this.backdrop.groundY, !!v.upright);
    this.seat = L.seat;
    this.strip = L.strip;
    this.replay.position.copyFrom(L.replay);
    this.pads.forEach((pad, i) => pad.position.set(this.landX(cloudAt(this.plan, i)), this.strip.y));
    if (this.plan.mode === 'nearfar') {
      // As wide as the landing that counts (the cloud's window), and never narrower than a big target.
      const w = Math.max(140, 2 * NEAR_FAR_WINDOW * (this.strip.x1 - this.strip.x0));
      for (const pad of this.pads) pad.removeChildren().forEach((c) => c.destroy());
      for (const pad of this.pads) pad.addChild(padArt(w));
    }
    if (!this.flying && !this.grab) {
      if (this.showsPreviewOnResize) this.showPredictionPull();
      else this.pet.position.set(this.seat.x, this.restingY());
    }
    if (this.stick && !this.flying) this.squash();
    else this.drawSpring();
    this.placeStar();
    this.placeFriend();
    this.drawHistory();
    this.drawFlag();
    this.notchKey = '';
    this.drawFootprints();
  }

  private placeFriend() {
    const spot = this.spots[this.shot];
    if (!this.friend || !this.snack || spot === undefined) return;
    this.ctx.tw.kill(this.friend);
    this.friend.position.set(this.landX(spot), this.strip.y);
    this.snack.position.set(this.landX(spot) + 52, this.strip.y - 22);
  }

  /** The next friend hops over to its spot, with the snack, once the last one has been fed. */
  private moveFriend() {
    const spot = this.spots[this.shot];
    if (!this.friend || !this.snack || spot === undefined) return;
    const x = this.landX(spot);
    this.snack.scale.set(0.45);
    this.snack.visible = true;
    this.snack.position.set(x + 52, this.strip.y - 22);
    this.friend.position.set(x, this.strip.y);
    this.friend.poke();
  }

  /** The friend eats the snack the pet brought: a cheer, a few sparkles and a thank you, returned still playing (U7 R4). */
  private feed() {
    this.pet.cheer();
    this.friend?.cheer();
    sfx.sparkle();
    if (this.friend)
      this.ctx.particles.burst(this.friend.x, this.friend.y - 100, {
        kind: 'star',
        colors: [0xffffff, 0xfff3a0, swatch.yellow.fill],
        count: 18,
        speed: [120, 300],
        gravity: 0,
        life: [0.6, 1],
      });
    if (this.snack)
      void this.ctx.tw.to(this.snack.scale, { x: 0, y: 0 }, { duration: 0.4, ease: ease.outBack });
    const said = this.ctx.say('launch.fed', { friend: this.friendName });
    this.lastFlight = undefined;
    this.drawHistory();
    return said;
  }

  protected landX(f: number) {
    return this.strip.x0 + f * (this.strip.x1 - this.strip.x0);
  }

  update(dt: number) {
    this.clock += dt;
    this.arcAge += dt;
    this.lastArc.alpha = Math.max(0, 1 - this.arcAge / 16);
    this.drawNotches();
    if (!this.flying && this.wobble > 0) {
      this.wobble = Math.max(0, this.wobble - dt);
      this.pet.rotation = (0.09 * Math.sin(this.clock * 35) * this.wobble) / 0.35;
    }
    const arrow = this.pullArrow.clear();
    if (this.emptyPulls >= 2 && !this.flying) drawPullArrow(arrow, this.seat, this.clock);
    this.star.rotation = 0.2 * Math.sin(this.clock * 2);
    this.star.scale.set(1 + 0.08 * Math.sin(this.clock * 5));
    if (this.grab) this.drawSpring();
    const fl = this.flight;
    if (fl) {
      fl.t = Math.min(1, fl.t + dt / fl.duration);
      const { pts } = fl;
      const i = Math.min(pts.length - 2, Math.floor(fl.t * (pts.length - 1)));
      const k = fl.t * (pts.length - 1) - i;
      this.pet.position.set(
        pts[i].x + (pts[i + 1].x - pts[i].x) * k,
        pts[i].y + (pts[i + 1].y - pts[i].y) * k,
      );
      this.pet.rotation = fl.t * Math.PI * 2;
      if (fl.t >= 1) {
        this.flight = null;
        fl.done();
      }
    }
  }

  destroy() {
    this.grab = null;
    this.flight = null;
  }

  protected activeTarget(): number | undefined {
    return this.targets[this.shot];
  }

  protected placeStar() {
    const t = this.activeTarget();
    if (t === undefined) return;
    this.star.position.set(this.landX(cloudAt(this.plan, t)), this.strip.y - 110);
  }

  /** The shot's instruction, said now, or with `said` (the last landing's line) waiting for it to end (U7 R4). */
  protected instruct(id: LineId, vars?: LineVars, said?: Promise<unknown>) {
    this.instruction = { id, vars };
    if (!said) return this.ctx.instruct(id, vars);
    this.unasked = true;
    const gen = this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  /** Says the waiting instruction, if there is one. */
  protected askNow() {
    if (!this.unasked || this.finished || !this.instruction) return false;
    this.dropAsk();
    void this.ctx.instruct(this.instruction.id, this.instruction.vars);
    return true;
  }

  protected dropAsk() {
    this.unasked = false;
    this.askGen++;
  }

  /** The guide was tapped while the next shot's instruction waits: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  protected repeatInstruction() {
    if (!this.instruction || this.flying || this.finished || this.grab) return;
    this.pet.poke();
    sfx.giggle();
    if (this.askNow()) return;
    void this.ctx.say(this.instruction.id, this.instruction.vars);
  }

  /**
   * The next shot: the star, friend or shown pull move at once. With `said` (the last landing's line, still playing), its
   * instruction waits for the line, her first pull or the guide (U7 R4).
   */
  protected async askShot(said?: Promise<unknown>) {
    this.dropAsk();
    this.wrongs = 0;
    this.drawHistory();
    this.hinting = this.plan.mode === 'free';
    this.placeStar();
    if (this.plan.mode === 'friend' && this.shot > 0) this.moveFriend();
    if (this.plan.mode === 'predict') this.showPredictionPull();
    if (this.course) {
      // The misses already made at this cloud (after a reload) count towards the hint.
      this.wrongs = this.tries;
      this.hinting = this.wrongs >= 2;
      this.report();
      if (this.told) return;
      this.told = true;
      return this.instruct('launch.star');
    }
    return this.askModeShot(said);
  }

  protected async askModeShot(said?: Promise<unknown>): Promise<void> {
    switch (this.plan.mode) {
      case 'tap':
        if (this.shot === 0) await this.instruct('launch.tap');
        return;
      case 'free':
        if (this.shot === 0) await this.instruct('launch.pull');
        return;
      case 'star':
        return this.instruct('launch.star', undefined, said);
      case 'nearfar':
        return this.instruct(this.targets[this.shot] === 0 ? 'launch.near' : 'launch.far', undefined, said);
      case 'number':
        return this.instruct('launch.number', { n: this.targets[this.shot] + 1 }, said);
      case 'compare':
        if (this.last === undefined) return this.instruct('launch.pull', undefined, said);
        this.ask = nextAsk(this.last);
        return this.instruct(this.ask === 'farther' ? 'launch.farther' : 'launch.nearer', undefined, said);
      case 'predict':
        return this.instruct('launch.predict', undefined, said);
      case 'friend':
        return this.instruct('launch.feed', { friend: this.friendName }, said);
    }
  }

  /** Keep the pull on a short leash behind and below the seat. */
  private pull(x: number, y: number) {
    this.rawPull = Math.hypot(x - this.seat.x, y - this.seat.y);
    let dx = Math.min(0, x - this.seat.x);
    let dy = Math.max(0, y - this.seat.y);
    const d = Math.hypot(dx, dy);
    if (d > MAX_PULL) {
      dx *= MAX_PULL / d;
      dy *= MAX_PULL / d;
    }
    const magnet = this.magnetTarget();
    if (magnet !== undefined && d > 0) {
      const held = magnetPull(Math.min(d, MAX_PULL), magnet);
      dx *= held / Math.min(d, MAX_PULL);
      dy *= held / Math.min(d, MAX_PULL);
    }
    this.pet.position.set(this.seat.x + dx, this.seat.y + dy);
    this.tickNotches();
    this.drawPreview();
  }

  /** After four misses on one star, number or near/far shot, the pull that lands on its cloud, which the spring then leans toward. */
  private magnetTarget(): number | undefined {
    const m = this.plan.mode;
    if (!this.notched || this.wrongs < MAGNET_AFTER) return undefined;
    if (m !== 'star' && m !== 'number' && m !== 'nearfar') return undefined;
    const t = this.targets[this.shot];
    return t === undefined ? undefined : pullFor(cloudAt(this.plan, t));
  }

  /** The notches and footprints belong to plain island pulls, not to couch play or the Cloud Hopper course. */
  private get notched() {
    const m = this.plan.mode;
    return (
      !this.course &&
      !this.ctx.couch &&
      (m === 'free' || m === 'star' || m === 'number' || m === 'compare' || m === 'friend' || m === 'nearfar')
    );
  }

  /** A quiet tick, one pentatonic step higher for each notch the pull first reaches. */
  private tickNotches() {
    if (!this.notched) return;
    const n = notchesReached(this.pullNow());
    for (let i = this.notchSeen; i < n; i++) sfx.pluck(notchStep(i), 0.12);
    this.notchSeen = n;
  }

  /** The five notches: faint white arcs on the grass side of the spring that turn yellow as the pull passes them. */
  private drawNotches() {
    const reached = this.grab ? notchesReached(this.pullNow()) : 0;
    const key = `${this.notched}|${reached}|${this.seat.x}|${this.seat.y}|${this.flying}|${this.finished}`;
    if (key === this.notchKey) return;
    this.notchKey = key;
    const g = this.notches.clear();
    if (!this.notched || this.flying || this.finished) return;
    drawNotchArcs(g, this.seat, reached);
  }

  /** A soft footprint on the grass for each landing so far, so a round ends with the pulls she made. */
  private drawFootprints() {
    const g = this.footprints.clear();
    if (!this.showsFootprints) return;
    for (const f of this.prints) drawFootprint(g, this.landX(f), this.strip.y);
  }

  private pullNow() {
    return Math.hypot(this.pet.x - this.seat.x, this.pet.y - this.seat.y);
  }

  protected predictionBase(): number | undefined {
    const target = this.targets[this.shot];
    return target === undefined ? undefined : cloudAt(this.plan, target);
  }

  /** Set the pet at a fixed, visible pull. The pure pull/landing mapping makes this repeatable on every device. */
  protected showPredictionPull() {
    const base = this.predictionBase();
    if (base === undefined) return;
    const pull = pullFor(base);
    const d = { x: -0.35, y: 0.94 };
    const len = Math.hypot(d.x, d.y);
    this.pet.position.set(this.seat.x + (d.x / len) * pull, this.seat.y + (d.y / len) * pull);
    this.drawSpring();
  }

  protected canPredict() {
    return this.plan.mode === 'predict';
  }

  /** Pick first, then watch the same fixed pull fly. A different guess teaches by showing, never by marking a miss. */
  private async predict(pad: number) {
    if (!this.canPredict()) return;
    if (this.flying || this.finished || this.prediction !== undefined) return;
    // A free pick: her prediction's own line takes the waiting instruction's place.
    this.dropAsk();
    this.prediction = pad;
    const x = this.landX(padAt(pad));
    this.predictionRing
      .clear()
      .ellipse(x, this.strip.y - 4, 67, 30)
      .stroke({ width: 6, color: swatch.yellow.fill, alpha: 0.95 });
    sfx.pop(5);
    await this.ctx.say('launch.lets-see');
    if (!this.finished) void this.launch(padAt(this.targets[this.shot]));
  }

  protected pullSpringKind(): SpringKind | undefined {
    return undefined;
  }

  protected springFactorForLaunch() {
    return 1;
  }

  protected springStyleForDraw() {
    return { style: null as (typeof SPRING_STYLE)[SpringKind] | null, bare: false };
  }

  private letGo(): boolean {
    this.preview.clear();
    const p = this.pullNow();
    if (p < MIN_PULL || this.flying || this.finished) return false;
    void this.launch(reach(p, 1, this.springFactorForLaunch()));
    return true;
  }

  /** While pulling: where this pull would land (always on easy levels, after a hint on target levels). */
  private drawPreview() {
    const g = this.preview.clear();
    if (!this.showsPreview) return;
    const f = this.stick ? this.controllerPower : reach(this.pullNow());
    const x1 = this.landX(f);
    drawDots(g, this.arc(f), 6, 0xffffff, 0.85);
    g.ellipse(x1, this.strip.y - 4, 46, 14).stroke({ width: 5, color: 0xffffff, alpha: 0.9 });
    // A ring shows how far the right pull is: a circle around the seat for a pulled pet, and for a squashed
    // spring an outline where the red plate should be pushed down to.
    const t = this.targets[this.shot];
    const spot = this.spots[this.shot];
    if (spot !== undefined && !this.stick)
      g.circle(this.seat.x, this.seat.y, pullFor(spot)).stroke({
        width: 4,
        color: swatch.yellow.fill,
        alpha: 0.7,
      });
    if (
      t !== undefined &&
      (this.plan.mode === 'star' || this.plan.mode === 'number' || this.plan.mode === 'nearfar')
    ) {
      const at = cloudAt(this.plan, t);
      if (this.stick)
        g.roundRect(this.seat.x - 68, this.seat.y + at * SQUASH - 8, 136, 36, 14).stroke({
          width: 5,
          color: swatch.yellow.fill,
          alpha: 0.85,
        });
      else
        g.circle(this.seat.x, this.seat.y, pullFor(at)).stroke({
          width: 4,
          color: swatch.yellow.fill,
          alpha: 0.7,
        });
    }
  }

  /** The flight path for a landing at `f`, as points. */
  private arc(f: number) {
    const from = { ...this.seat };
    const to = { x: this.landX(f), y: this.strip.y - 20 };
    const h = 140 + 260 * f;
    return Array.from({ length: 31 }, (_, i) => {
      const t = i / 30;
      return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - h * 4 * t * (1 - t) };
    });
  }

  protected drawSpring() {
    const g = this.spring.clear();
    const base = { x: this.seat.x, y: this.strip.y + 4 };
    const top = this.flying ? this.seat : { x: this.pet.x, y: this.pet.y };
    const { style, bare } = this.springStyleForDraw();
    drawSpringArt(g, base, top, style, bare);
  }

  protected flightDurationScale() {
    return 1;
  }

  protected landingPopStep() {
    return 4;
  }

  protected landingParticleGravity() {
    return 300;
  }

  /** Wheee: up, over and down onto the grass or a cloud. */
  protected async launch(f: number) {
    if (this.flying || this.finished) return;
    this.flying = true;
    // A squashed spring is not a pull: only a finger's pulls count toward the "bigger pull" journal entry.
    if (this.recordObservedPulls) this.observedPulls.push(f);
    if (this.course) {
      this.tries++;
      this.report();
    }
    sfx.boing();
    // A challenge run goes launch after launch, so it stays quiet between them.
    if (!this.course) void this.ctx.say('launch.wee');
    const pts = this.arc(f);
    // Fly from where the pull let go.
    pts[0] = { x: this.pet.x, y: this.pet.y };
    this.drawSpring();
    await new Promise<void>(
      (done) =>
        (this.flight = {
          pts,
          t: 0,
          duration: (0.7 + 0.6 * f) * this.flightDurationScale(),
          done,
        }),
    );
    this.lastFlight = f;
    this.arcAge = 0;
    this.lastArc.alpha = 1;
    this.drawHistory();
    this.pet.rotation = 0;
    this.pet.y = this.strip.y - 20;
    sfx.pop(this.landingPopStep());
    // The landing rings the note of the cloud it is nearest, the same step as that cloud's notch.
    if (this.playsLandingMarimba) sfx.marimba(notchStep(nearestPad(f)), 0.28);
    this.prints.push(f);
    this.drawFootprints();
    this.ctx.particles.burst(this.pet.x, this.pet.y, {
      colors: [0xffffff, 0xd6eefa],
      count: 14,
      speed: [80, 220],
      gravity: this.landingParticleGravity(),
      angle: -Math.PI / 2,
      spread: 1.6,
      size: [0.3, 0.6],
    });
    this.pet.poke();
    await this.onLanded(f);
  }

  protected praiseLine(predicted: boolean | undefined): Promise<unknown> | undefined {
    const firstCompare = this.plan.mode === 'compare' && this.last === undefined;
    if (this.plan.mode === 'friend') return this.feed();
    if (this.plan.mode === 'predict') {
      return this.ctx.say(predicted ? 'launch.predicted' : 'launch.revealed', {
        n: (this.targets[this.shot] ?? 0) + 1,
      });
    }
    if (!firstCompare && this.plan.mode !== 'tap' && this.plan.mode !== 'free') {
      this.pet.cheer();
      sfx.sparkle();
      this.ctx.particles.burst(this.pet.x, this.pet.y - 100, {
        kind: 'star',
        colors: [0xffffff, 0xfff3a0, swatch.yellow.fill],
        count: 18,
        speed: [120, 300],
        gravity: 0,
        life: [0.6, 1],
      });
      if (!this.course) return this.ctx.say('praise');
      return undefined;
    }
    this.pet.cheer();
    return undefined;
  }

  protected recordRightLanding(f: number) {
    this.last = f;
    if (this.plan.mode === 'predict') this.predictionFlights.push(this.targets[this.shot]);
  }

  protected async sayMiss(verdict: 'short' | 'long', _shotTarget: number) {
    if (!this.course) await this.ctx.say(verdict === 'short' ? 'launch.short' : 'launch.long');
  }

  protected onHintActivated() {}

  protected get awaitsPraiseBeforeAsk() {
    return false;
  }

  protected async onLanded(f: number): Promise<void> {
    const tw = this.ctx.tw;
    const shotTarget = this.activeTarget() ?? 0;
    const verdict =
      this.plan.mode === 'friend'
        ? judgeFriend(f, this.spots[this.shot])
        : judge(this.plan, f, shotTarget, this.ask, this.last, this.course?.padWidth);
    if (
      this.plan.mode === 'star' ||
      this.plan.mode === 'number' ||
      this.plan.mode === 'nearfar' ||
      this.plan.mode === 'spring'
    )
      this.off += Math.abs(f - cloudAt(this.plan, shotTarget));
    const predicted =
      this.plan.mode === 'predict' || this.plan.mode === 'between'
        ? this.prediction === this.targets[this.shot]
        : undefined;
    // A right landing's line starts and the hop back and the next shot follow at once (U7 R4).
    let said: Promise<unknown> | undefined;
    if (verdict === 'yes') {
      said = this.praiseLine(predicted);
      if (said && this.awaitsPraiseBeforeAsk) {
        await said;
        said = undefined;
      }
      this.recordRightLanding(f);
      this.drawFlag();
      this.shot++;
      this.prediction = undefined;
      this.predictionRing.clear();
      if (this.course) {
        this.done.push(this.tries);
        this.tries = 0;
        this.report(true);
      }
    } else {
      this.misses++;
      this.wrongs++;
      await this.sayMiss(verdict, shotTarget);
      if (this.wrongs >= 2 && !this.hinting) {
        this.hinting = true;
        this.hints++;
        this.assisted = true;
        this.report();
        this.onHintActivated();
      }
      // The magnet is a second, counted help: the spring leans toward the right notch (a motor aid, not an answer).
      if (this.wrongs === MAGNET_AFTER && this.magnetTarget() !== undefined) {
        this.hints++;
        this.assisted = true;
        this.report();
      }
    }
    this.drawHistory();
    const goal = this.course
      ? this.targets.length
      : this.plan.mode === 'compare'
        ? this.plan.shots + 1
        : this.plan.shots;
    // The last shot's line is heard out (still flying, so nothing launches) before the closing line.
    if (said && this.shot >= goal) await said;
    // Hop back onto the spring (still squashed to the last power on a stick, so a retry is a nudge away).
    await tw.to(this.pet, { x: this.seat.x, y: this.restingY() }, { duration: 0.7, ease: ease.outBack });
    // A finger may have come back during the hop.
    this.pet.position.set(this.seat.x, this.restingY());
    this.flying = false;
    if (this.stick) this.squash();
    else this.drawSpring();
    if (this.shot >= goal) return void this.finale();
    if (verdict === 'yes') await this.askShot(said);
  }

  /** Hand a course's numbers to the shell. `finished` means the cloud was just landed on, so none of its launches are "in progress". */
  private report(finished = false) {
    const run = this.ctx.couch?.course;
    if (!run || !this.course) return;
    run.progress({
      board: this.shot,
      boards: this.targets.length,
      done: this.done.slice(),
      attempts: finished ? 0 : this.tries,
      par: 1,
      minimum: this.targets.length,
      assisted: this.assisted,
    });
  }

  /** Previous flight in normalized strip coordinates, so a resize preserves the evidence. */
  protected drawHistory() {
    const g = this.lastArc.clear();
    if (this.lastFlight !== undefined && !this.hidesHistoryArc) {
      drawDots(g, this.arc(this.lastFlight), 4, ink, 0.25);
      // Feed the friend: a puff where the pet came down, so the next pull can be judged against it.
      if (this.plan.mode === 'friend')
        g.ellipse(this.landX(this.lastFlight), this.strip.y - 4, 40, 12).stroke({
          width: 5,
          color: ink,
          alpha: 0.3,
        });
    }
    const ring = this.compareRing.clear();
    if (this.plan.mode === 'compare' && this.wrongs > 0 && this.last !== undefined && !this.ctx.couch) {
      ring
        .circle(this.seat.x, this.seat.y, pullFor(this.last))
        .stroke({ width: 4, color: swatch.red.fill, alpha: 0.5 });
    }
  }

  protected flagEntries(): number[] {
    if (this.plan.mode === 'compare' && this.last !== undefined) return [this.last];
    if (this.plan.mode === 'predict') return [...new Set(this.predictionFlights)].map(padAt);
    return [];
  }

  protected flagNumber(f: number): string | null {
    return this.plan.mode === 'predict' ? String(Math.round(f * PADS + 0.5)) : null;
  }

  /** Compare keeps its reference flag; predictions keep a numbered flag for every watched cloud. */
  protected drawFlag() {
    const g = this.flag.clear();
    this.flagNumbers.removeChildren().forEach((child) => child.destroy());
    for (const f of this.flagEntries()) {
      const x = this.landX(f),
        y = this.strip.y + 10;
      drawPennant(g, x, y, 90, 50, swatch.red);
      const text = this.flagNumber(f);
      if (text !== null) {
        const n = label(text, 24, 0xffffff);
        n.position.set(x + 17, y - 75);
        this.flagNumbers.addChild(n);
      }
    }
  }

  protected async finale() {
    this.finished = true;
    sfx.tada();
    this.pet.cheer();
    await this.ctx.say('launch.done');
    await this.ctx.tw.wait(0.8);
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      score: Math.round(this.off * 100),
      discoveries: revealsPullRule(this.observedPulls, 0.15, !!this.ctx.couch, !!this.course)
        ? [entryId('bouncy-launch', 'bigger-pull')]
        : [],
    });
  }
}
