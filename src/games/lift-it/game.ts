import { Circle, Container, Graphics, Text, type FederatedPointerEvent } from 'pixi.js';
import { Critter } from '../../art/critter';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { lessonStyle } from '../../app/lesson';
import { FONT } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  applyPull,
  bestRig,
  BRANCH_Y,
  CARD,
  cardSpots,
  counterBox,
  countsMisses,
  crateBottom,
  crateHook,
  crateRing,
  CRATE_H,
  CRATE_W,
  endsRight,
  guessCards,
  handleAt,
  HANDLE_HIT,
  HOOK_HIT,
  hooksOf,
  knotsCards,
  LIFT_LESSON,
  ledgeSpots,
  ledgeY,
  liftLayout,
  makeRound,
  paws,
  pawsCards,
  planFor,
  pullDirection,
  pullers,
  pullersAt,
  circleBox,
  friendBox,
  LOOKS,
  parcelOf,
  pawSpots,
  ratio,
  REPLAY_HIT,
  replaySpot,
  rigOf,
  rigsFor,
  TIE_HIT,
  TRAY_HIT,
  strokeLevel,
  travel,
  WHEEL_R,
  works,
  type Friend,
  type Haul,
  type HookId,
  type Hooks,
  type LiftLayout,
  type Line,
  type Look,
  type Plan,
  type Pt,
  type Rig,
} from './logic';
import { SPECS, BRASS, wheelArt, crateArt, parcelArt } from './common';
import {
  cardArt,
  cardFace,
  counterBoard,
  emptyHookArt,
  handleArt,
  helperPawArt,
  leafArt,
  pawArt,
  replayArt,
  ropeArt,
  SCENES,
  tieArt,
  treeArt,
} from './art';

/** Each level's authored first lines lead its first round of a session. */
const authoredShown = new Set<number>();
/** Seconds of quiet while the pet waits for her to hang the wheel before the crate's hook glows and it asks again. */
const LESSON_NUDGE = 7;
const NAMES: Record<Friend, string> = {
  bunny: 'bunnies',
  duck: 'ducks',
  mouse: 'mice',
  bear: 'bears',
  frog: 'frogs',
  cat: 'cats',
  dog: 'dogs',
  pig: 'pigs',
};
const FRIEND_SCALE = 0.4;
/** The parcel's place on the crate, left of the crate's wheel. */
const PARCEL_X = -CRATE_W / 2 + 12;
/** The ghost finger's stroke. */
const STROKE = 190;

function voice(f: Friend) {
  if (f === 'cat') sfx.animal('meow');
  else if (f === 'dog') sfx.animal('woof');
  else if (f === 'pig') sfx.animal('oink');
  else if (f === 'duck') sfx.animal('quack');
  else if (f === 'bear') sfx.animal('growl');
  else if (f === 'bunny') sfx.animal('hop');
  else if (f === 'frog') sfx.croak();
  else sfx.squeak(9);
}

interface WheelNode {
  node: Container;
  drag: DragHandle;
  on: HookId | null;
  slot: number;
}

type Question = { kind: 'guess' | 'paws' | 'knots'; values: number[]; answer: number; rig: Rig };

class LiftIt implements Game {
  readonly plan: Plan;
  readonly lines: Line[];
  readonly hintLabel = 'Show a hint';
  line = 0;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  hooks: Hooks = { branch: false, crate: false };
  tiedToCrate = false;
  haul: Haul = { rung: 0, knots: 0 };
  /** Rigs tugged on this parcel that could not lift it or ended at the wrong friends, and this parcel's misses. */
  tried = new Set<Rig>();
  parcelMisses = 0;
  glowRig: Rig | null = null;
  glowCounted = false;
  /** The questions (levels 4 and 6) are answered for this rig on this parcel. */
  answeredFor: Rig | null = null;
  private levelLine: LineId = 'lift-it.instruct-pull';
  question: Question | null = null;
  guess: number | null = null;
  /** Level 4: "now pull" waits behind her guess's echo (U7 R4), and is dropped once she pulls or the question changes. */
  private pullWaits = false;
  t = 0;
  /** The last delivered parcel's line and wheels (from level 3 the replay button hauls it again), and whether it is replaying. */
  last: { line: Line; hooks: Hooks; tiedToCrate: boolean; ons: (HookId | null)[] } | null = null;
  replaying = false;
  private replayLine: Line | null = null;
  readonly replayButton = new Container();

  private layout: LiftLayout;
  private view: View;
  private readonly backdrop: Backdrop;
  private readonly tree = new Graphics();
  private readonly hookRings = new Graphics();
  private readonly crate = new Container();
  private crateBody: Graphics | null = null;
  /** The parcel rides on the crate, then the waiting friend holds it on the ledge until the next line. */
  private readonly parcel = new Container();
  private held = false;
  readonly look: Look;
  /** Autumn leaves drifting past the ledge, moved each frame from the view. */
  private readonly drift = new Container();
  private readonly rope = new Graphics();
  private readonly fixedWheel = wheelArt();
  private readonly wheelLayer = new Container();
  private readonly wheels: WheelNode[] = [];
  private readonly friendLayer = new Container();
  private friends: { c: Critter; at: 'ground' | 'ledge' | 'waiting'; i: number }[] = [];
  readonly handle = new Container();
  readonly tieButton = new Container();
  private readonly tieArt = new Graphics();
  private readonly knotArt = new Graphics();
  private readonly paws = new Container();
  /** The pet's paw riding the handle while Show a hint pulls a stroke (levels 1–2). */
  readonly helperPaw = new Graphics();
  private readonly glow = new Graphics();
  private readonly counter = new Container();
  private readonly counterText = new Text({
    text: '0',
    style: { fontFamily: FONT, fontSize: 48, fontWeight: '700', fill: ink },
  });
  private readonly panel = new Container();
  private cards: { node: Container; value: number; bg: Graphics }[] = [];
  /** Shown rise of the crate, in rungs (eases toward the haul). */
  shown = 0;
  /** The empty crate coming back down. */
  private fall: { r: number } | null = null;
  /** The handle's pull offset, and a wobble. */
  private offset = { d: 0 };
  private rock = { a: 0 };
  private grab: { id: number; from: Pt; best: number; haul: boolean } | null = null;
  private hoverHook: HookId | null = null;
  private lastTick = 0;
  private lastSaid = -10;
  private creakAt = -10;
  private helperLeft = 0;
  private destroyed = false;
  /**
   * The pet's lesson at level 3 (`LIFT_LESSONS`): `played` once it has opened the level, `queued` when "Show me how" asks
   * for it, and `hang` while the pet waits for her to hang the wheel on the crate (with the quiet time before it glows).
   */
  readonly lesson: {
    played: boolean;
    queued: boolean;
    on: boolean;
    hang: (() => void) | null;
    idle: number;
  } = { played: false, queued: false, on: false, hang: null, idle: 0 };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    const first = !authoredShown.has(this.plan.id) && !ctx.demo;
    if (first) authoredShown.add(this.plan.id);
    this.lines = makeRound(this.plan, ctx.rng, first).lines;
    this.look = ctx.rng.pick(LOOKS);
    this.layout = liftLayout(ctx.view, this.plan.movableKnot);
    const scene = SCENES[this.look];
    this.backdrop = new Backdrop(
      { sky: scene.sky, hills: scene.hills, horizon: 0.78, clouds: 2, sun: scene.sun, seed: 271 },
      ctx.view,
    );
    this.drift.eventMode = 'none';
    if (this.look === 'autumn') for (let i = 0; i < 5; i++) this.drift.addChild(leafArt(scene.leaf[i % 3]));
    for (const g of [this.tree, this.hookRings, this.rope, this.glow, this.fixedWheel]) g.eventMode = 'none';
    this.crate.eventMode = 'none';
    this.friendLayer.eventMode = 'none';
    this.paws.eventMode = 'none';
    this.counter.eventMode = 'none';
    this.counterText.anchor.set(0.5);
    this.counter.addChild(counterBoard(), this.counterText);
    this.counter.visible = this.plan.counter;
    this.parcel.eventMode = 'none';
    this.helperPaw.eventMode = 'none';
    this.helperPaw.visible = false;
    helperPawArt(this.helperPaw, swatch[ctx.pet.color]);
    this.replayButton.addChild(replayArt());
    this.replayButton.visible = false;
    onTap(this.replayButton, () => void this.replay(), { radius: REPLAY_HIT, cooldown: 400 });

    this.tieButton.addChild(this.tieArt);
    this.tieButton.visible = false;
    onTap(this.tieButton, () => this.moveKnot(), { radius: TIE_HIT });
    this.handle.addChild(this.knotArt);
    this.handle.hitArea = new Circle(0, 0, HANDLE_HIT);
    this.handle.eventMode = 'static';
    this.handle.cursor = 'grab';
    this.handle.on('pointerdown', this.onDown);
    this.handle.on('globalpointermove', this.onMove);
    // The ghost finger lets go on the handle itself (it sends no window events); a real release reaches both.
    this.handle.on('pointerup', this.release);
    this.handle.on('pointerupoutside', this.release);
    this.ctx.listen(window, 'pointerup', this.release);
    this.ctx.listen(window, 'pointercancel', this.release, true);

    ctx.stage.addChild(
      this.backdrop,
      this.tree,
      this.hookRings,
      this.crate,
      this.rope,
      this.fixedWheel,
      this.drift,
      this.friendLayer,
      this.counter,
      this.glow,
      this.paws,
      this.handle,
      this.helperPaw,
      this.wheelLayer,
      this.tieButton,
      this.replayButton,
      this.panel,
    );
    this.crate.addChild(this.parcel);

    for (let i = 0; i < this.plan.tray; i++) {
      const node = new Container();
      node.addChild(
        new Graphics().ellipse(0, WHEEL_R + 6, WHEEL_R, 10).fill({ color: 0x000000, alpha: 0.12 }),
        wheelArt(),
      );
      node.hitArea = new Circle(0, 0, TRAY_HIT);
      this.wheelLayer.addChild(node);
      const w: WheelNode = { node, on: null, slot: i, drag: null as unknown as DragHandle };
      w.drag = draggable(node, ctx.tw, {
        onPick: () => sfx.pop(5),
        onMove: (x, y) => (this.hoverHook = this.hookNear(x, y, w)),
        onDrop: (x, y) => this.dropWheel(w, x, y),
      });
      this.wheels.push(w);
    }
    this.buildLine();
  }

  get cur(): Line {
    if (this.replayLine) return this.replayLine;
    return this.lines[Math.min(this.line, this.lines.length - 1)];
  }

  get rig(): Rig {
    return this.plan.prebuilt ?? rigOf(this.hooks, this.tiedToCrate);
  }

  /** Whether the rope has a handle at all: at levels 5–6 a crate with no wheel has no rope to pull. */
  private get hasHandle(): boolean {
    return !(this.plan.request && this.rig === 'direct');
  }

  start() {
    if (this.plan.id === 3 && this.ctx.lesson && !this.lesson.played)
      return void this.teach().then(() => {
        if (!this.destroyed && !this.finished) this.start();
      });
    const lines: Record<number, LineId> = {
      1: 'lift-it.instruct-pull',
      2: 'lift-it.instruct-push-or-pull',
      3: 'lift-it.instruct-heavy',
      4: 'lift-it.instruct-knots',
      5: 'lift-it.instruct-who',
      6: 'lift-it.instruct-numbers',
      7: 'lift-it.instruct-three',
      8: 'lift-it.instruct-three-numbers',
      9: 'lift-it.instruct-paws',
      10: 'lift-it.instruct-one-pull',
    };
    this.levelLine = lines[this.plan.id];
    // Who wants to pull follows the level's instruction (said at once, it used to cut the instruction off).
    void this.ctx.instruct(this.levelLine).then(() => {
      if (
        this.plan.request &&
        !this.destroyed &&
        !this.finished &&
        this.line === 0 &&
        !this.question &&
        !this.busy
      )
        void this.sayAsk();
    });
  }

  /** Who wants to pull this parcel: the instruction until a question takes over, so the guide can say it again. */
  private sayAsk() {
    return this.cur.ask === 'ledge'
      ? this.ctx.instruct('lift-it.ask-ledge')
      : this.ctx.instruct('lift-it.ask-ground');
  }

  /* Lines ----------------------------------------------------------------------------------------- */

  private buildLine() {
    this.dress(this.cur);
    this.hooks = { branch: this.plan.prebuilt === 'fixed', crate: false };
    this.tiedToCrate = false;
    for (const w of this.wheels) {
      w.on = null;
      w.drag.home = { ...this.layout.tray[w.slot] };
      w.node.position.copyFrom(w.drag.home);
    }
    this.haul = { rung: 0, knots: 0 };
    this.shown = 0;
    this.lastTick = 0;
    this.counterText.text = '0';
    this.tried.clear();
    this.parcelMisses = 0;
    this.glowRig = null;
    this.glowCounted = false;
    this.answeredFor = null;
    this.guess = null;
    this.pullWaits = false;
    this.helperLeft = 0;
    this.layoutAll();
    this.busy = false;
  }

  /** Draws a line's friends, crate and parcel, touching none of the parcel's accounting (the replay dresses the last line, then this one again). */
  private dress(l: Line) {
    for (const f of this.friends) {
      this.ctx.untrack(f.c);
      f.c.destroy({ children: true });
    }
    this.friends = [];
    const add = (kind: Friend, at: 'ground' | 'ledge' | 'waiting', i: number) => {
      const c = new Critter(SPECS[kind]);
      c.scale.set(FRIEND_SCALE);
      if (at === 'ground' && i % 2 === 1) c.scale.x = -FRIEND_SCALE;
      c.alpha = 0;
      this.friendLayer.addChild(c);
      this.ctx.track(c);
      void this.ctx.tw.to(c, { alpha: 1 }, { duration: 0.35 });
      this.friends.push({ c, at, i });
    };
    add(l.waiting, 'waiting', 0);
    for (let i = 0; i < l.g; i++) add(l.puller, 'ground', i);
    for (let i = 0; i < l.l; i++) add(l.puller, 'ledge', i);
    this.crateBody?.destroy();
    this.crateBody = crateArt(l.w);
    this.crate.addChildAt(this.crateBody, 0);
    for (const c of this.parcel.removeChildren()) c.destroy();
    this.parcel.addChild(parcelArt(parcelOf(l)));
    this.crate.addChild(this.parcel);
    this.held = false;
    this.parcel.alpha = 1;
    // On the crate's left corner, clear of the crate's wheel and the rope tied at its middle.
    this.parcel.position.set(PARCEL_X, -CRATE_H);
    this.parcel.scale.set(0.95);
  }

  private async landed() {
    this.busy = true;
    this.grab = null;
    const l = this.cur;
    const rig = this.rig;
    this.last = {
      line: l,
      hooks: { ...this.hooks },
      tiedToCrate: this.tiedToCrate,
      ons: this.wheels.map((w) => w.on),
    };
    sfx.clunk();
    const waiting = this.friends.find((f) => f.at === 'waiting');
    const L = this.layout;
    const spot = ledgeSpots(L, this.view, l.h).waiting;
    // The parcel hops over to the waiting friend.
    const from = this.crate.toLocal({ x: spot.x - 40, y: spot.y }, this.ctx.stage);
    void this.ctx.tw.to(this.parcel.scale, { x: 1, y: 1 }, { duration: 0.5 });
    await this.ctx.tw.to(this.parcel, { x: from.x, y: from.y }, { duration: 0.5, ease: ease.outBack });
    if (this.destroyed) return;
    // The friend keeps it on the ledge beside them.
    this.friendLayer.addChild(this.parcel);
    this.held = true;
    this.placeHeld();
    voice(l.waiting);
    waiting?.c.hop(1);
    waiting?.c.setMood('happy', 1.5);
    this.ctx.pet.cheer();
    this.ctx.particles.burst(spot.x, spot.y - 80, {
      kind: 'star',
      colors: [BRASS.fill, 0xffffff, swatch.yellow.light],
      count: 12,
      speed: [100, 240],
      gravity: 0,
      life: [0.5, 0.9],
    });
    let say: LineId = 'lift-it.landed';
    if (this.plan.id === 2) say = 'lift-it.same-friends';
    else if (this.plan.id === 3) say = 'lift-it.two-ropes';
    else if (rig === 'three') say = 'lift-it.three-ropes';
    else if (this.plan.counter) say = ratio(rig) === 2 ? 'lift-it.half-twice' : 'lift-it.count-knots';
    await this.ctx.say(say, { knots: travel(rig, l), w: l.w, paws: paws(rig, l) });
    if (this.destroyed) return;
    // The crate comes back down empty.
    this.haul = { rung: 0, knots: 0 };
    this.fall = { r: this.shown };
    await this.ctx.tw.to(this.fall, { r: 0 }, { duration: 0.8, ease: ease.inOutSine });
    this.fall = null;
    if (this.destroyed) return;
    this.line++;
    if (this.line >= this.lines.length) {
      void this.finale();
      return;
    }
    for (const f of this.friends) void this.ctx.tw.to(f.c, { alpha: 0 }, { duration: 0.3 });
    void this.ctx.tw.to(this.parcel, { alpha: 0 }, { duration: 0.3 });
    await this.ctx.tw.wait(0.35);
    if (this.destroyed) return;
    this.buildLine();
    if (this.plan.request) void this.sayAsk();
    // A question or "now pull" was the last instruction: the next parcel starts from the level's again.
    else if (this.plan.ask !== 'none') void this.ctx.instruct(this.levelLine);
  }

  /* Layout ---------------------------------------------------------------------------------------- */

  resize(v: View) {
    this.view = v;
    this.layout = liftLayout(v, this.plan.movableKnot);
    this.backdrop.resize(v);
    for (const w of this.wheels) {
      w.drag.home = w.on ? this.hookPos(w.on) : { ...this.layout.tray[w.slot] };
      if (!w.drag.dragging) w.node.position.copyFrom(w.drag.home);
    }
    if (this.question) this.placeCards();
    this.layoutAll();
  }

  private hookPos(h: HookId): Pt {
    return h === 'branch' ? { ...this.layout.branchHook } : crateHook(this.layout, this.shown);
  }

  private layoutAll() {
    this.drawTree();
    const L = this.layout;
    const l = this.cur;
    const ledge = ledgeSpots(L, this.view, l.h);
    for (const f of this.friends) {
      const p = f.at === 'waiting' ? ledge.waiting : f.at === 'ledge' ? ledge.pullers[f.i] : L.ground[f.i];
      f.c.position.set(p.x, p.y);
    }
    const cb = counterBox(L, this.view.upright);
    this.counter.position.set(cb.x + cb.w / 2, cb.y + cb.h / 2);
    this.replayButton.position.copyFrom(replaySpot(this.view));
    if (this.held) this.placeHeld();
    this.fixedWheel.position.copyFrom(L.branchHook);
  }

  private placeHeld() {
    const spot = ledgeSpots(this.layout, this.view, this.cur.h).waiting;
    this.parcel.position.set(spot.x - 40, spot.y);
  }

  private drawTree() {
    const l = this.cur;
    treeArt(
      this.tree,
      this.layout,
      ledgeSpots(this.layout, this.view, l.h),
      ledgeY(this.layout, l.h),
      this.look,
      this.view.w,
    );
  }

  /* Wheels ---------------------------------------------------------------------------------------- */

  private canHang(): boolean {
    return !this.busy && !this.finished && this.haul.rung === 0 && !this.grab && !this.question;
  }

  private hookNear(x: number, y: number, w: WheelNode): HookId | null {
    let best: HookId | null = null;
    let d = 95;
    for (const h of this.plan.hooks) {
      const p = this.hookPos(h);
      const dist = Math.hypot(p.x - x, p.y - y);
      const taken = this.wheels.some((o) => o !== w && o.on === h);
      if (dist < d && !taken) {
        d = dist;
        best = h;
      }
    }
    return best;
  }

  private dropWheel(w: WheelNode, x: number, y: number): boolean {
    this.hoverHook = null;
    if (this.lesson.on) return this.lessonDrop(w, x, y);
    // Mid-haul nothing moves: it floats back where it was.
    if (!this.canHang()) return false;
    const before = this.rig;
    const hook = this.hookNear(x, y, w);
    if (w.on) this.hooks = { ...this.hooks, [w.on]: false };
    w.on = hook;
    if (hook) {
      this.hooks = { ...this.hooks, [hook]: true };
      w.drag.home = this.hookPos(hook);
      w.node.position.copyFrom(w.drag.home);
      sfx.clunk();
    } else w.drag.home = { ...this.layout.tray[w.slot] };
    if (!this.hooks.branch || !this.hooks.crate) this.tiedToCrate = false;
    if (this.rig !== before) this.rigChanged();
    return !!hook;
  }

  private moveKnot() {
    if (!this.plan.movableKnot || !this.hooks.branch || !this.hooks.crate || !this.canHang()) return;
    if (this.wheels.some((w) => w.drag.dragging)) return;
    this.tiedToCrate = !this.tiedToCrate;
    sfx.clunk();
    this.tieArt.scale.set(1.15);
    void this.ctx.tw.to(this.tieArt.scale, { x: 1, y: 1 }, { duration: 0.25 });
    this.rigChanged();
    this.speak(this.tiedToCrate ? 'lift-it.tied-crate' : 'lift-it.tied-branch', undefined, true);
  }

  private rigChanged() {
    this.answeredFor = null;
    this.pullWaits = false;
    if (this.glowRig && this.rig === this.glowRig) this.glowRig = null;
    if (this.rig !== 'direct' || !this.plan.request) {
      this.handle.scale.set(1.2);
      void this.ctx.tw.to(this.handle.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    }
  }

  /* Pulling --------------------------------------------------------------------------------------- */

  private readonly onDown = (e: FederatedPointerEvent) => {
    if (this.busy || this.finished || this.grab || this.question || palmOnGlass() || !this.hasHandle) return;
    const rig = this.rig;
    const l = this.cur;
    const can = works(rig, l) && endsRight(rig, l);
    // Level 9 asks the paws for any rig, even one that cannot lift: she says its paws and the tug checks her card.
    if ((can || this.plan.ask === 'paws') && this.plan.ask !== 'none' && this.answeredFor !== rig) {
      this.ask(rig);
      return;
    }
    if (pullers(rig, l) === 0) {
      this.tug(rig);
      return;
    }
    this.pullWaits = false;
    this.grab = { id: e.pointerId, from: this.ctx.stage.toLocal(e.global), best: 0, haul: can };
    this.knotArt.scale.set(1.15);
    sfx.squeak(4);
    if (!can) this.tug(rig);
  };

  private readonly onMove = (e: FederatedPointerEvent) => {
    const grab = this.grab;
    if (!grab || e.pointerId !== grab.id) return;
    const p = this.ctx.stage.toLocal(e.global);
    const rig = this.rig;
    const along = pullDirection(rig) === 'down' ? p.y - grab.from.y : grab.from.y - p.y;
    if (!grab.haul) {
      // Too heavy: the rope stretches a little and the crate rocks.
      this.offset.d = Math.max(0, Math.min(30, along));
      return;
    }
    if (along > grab.best) {
      this.haul = applyPull(this.haul, rig, this.cur, along - grab.best);
      grab.best = along;
      if (this.t - this.creakAt > 0.25) {
        this.creakAt = this.t;
        sfx.ratchet(3);
      }
    }
    this.offset.d = rig === 'direct' ? 0 : Math.max(-20, Math.min(200, along));
  };

  private readonly release = (e: { pointerId: number }) => {
    if (!this.grab || e.pointerId !== this.grab.id) return;
    this.grab = null;
    this.knotArt.scale.set(1);
    void this.ctx.tw.to(this.offset, { d: 0 }, { duration: 0.3, ease: ease.outBack });
  };

  /** A tug on a rig that cannot lift the crate or ends at the wrong friends: it rocks and the pet says why. */
  private tug(rig: Rig) {
    const l = this.cur;
    this.ctx.tw.kill(this.rock);
    this.rock.a = 1;
    void this.ctx.tw.to(this.rock, { a: 0 }, { duration: 0.8 });
    const reason: LineId = !endsRight(rig, l)
      ? 'lift-it.wrong-pullers'
      : pullers(rig, l) === 0
        ? 'lift-it.nobody-up'
        : 'lift-it.too-heavy';
    const vars = { paws: paws(rig, l), friends: pullers(rig, l), who: NAMES[l.puller] };
    if (countsMisses(this.plan)) {
      if (this.tried.has(rig)) {
        this.speak('lift-it.tried');
        return;
      }
      this.tried.add(rig);
      this.misses++;
      this.parcelMisses++;
      sfx.boing();
      this.speak(reason, vars, true);
      if (this.parcelMisses >= 2) this.showGlow();
      return;
    }
    this.tried.add(rig);
    sfx.boing();
    this.speak(reason, vars);
  }

  private speak(id: LineId, vars?: Record<string, string | number>, always = false) {
    if (!always && this.t - this.lastSaid < 1.6) return;
    this.lastSaid = this.t;
    void this.ctx.say(id, vars);
  }

  /* Questions (levels 4, 6 and 9) -------------------------------------------------------------------- */

  private ask(rig: Rig) {
    const l = this.cur;
    if (this.plan.ask === 'knots')
      this.showQuestion({ kind: 'guess', values: guessCards(l), answer: travel(rig, l), rig });
    else this.showQuestion({ kind: 'paws', values: pawsCards(rig, l), answer: paws(rig, l), rig });
  }

  private showQuestion(q: Question) {
    this.question = q;
    this.pullWaits = false;
    this.clearCards();
    const bg = new Graphics();
    bg.eventMode = 'none';
    this.panel.addChild(bg);
    for (const v of q.values) {
      const node = cardArt(v);
      const cbg = node.children[0] as Graphics;
      onTap(node, () => void this.pick(v), { cooldown: 300 });
      this.panel.addChild(node);
      this.cards.push({ node, value: v, bg: cbg });
    }
    this.placeCards();
    this.drawCards();
    if (q.kind !== 'guess' && this.parcelMisses >= 2) this.countGlow();
    if (q.kind === 'paws') void this.ctx.instruct('lift-it.ask-paws');
    else void this.ctx.instruct('lift-it.ask-knots');
  }

  private placeCards() {
    const spots = cardSpots(this.view, this.cards.length);
    this.cards.forEach((c, i) => c.node.position.copyFrom(spots[i]));
    const bg = this.panel.children[0] as Graphics | undefined;
    if (bg && spots.length) {
      const x0 = spots[0].x - CARD / 2 - 24,
        x1 = spots[spots.length - 1].x + CARD / 2 + 24;
      bg.clear()
        .roundRect(x0, spots[0].y - CARD / 2 - 24, x1 - x0, CARD + 48, 30)
        .fill({ color: 0xffffff, alpha: 0.75 });
    }
  }

  private cardGlow: number | null = null;

  private drawCards(lit: number | null = null) {
    for (const c of this.cards) {
      const glowing = this.cardGlow === c.value || lit === c.value;
      cardFace(c.bg, glowing);
    }
  }

  private countGlow() {
    if (!this.question) return;
    this.cardGlow = this.question.answer;
    if (!this.glowCounted) {
      this.glowCounted = true;
      this.hints++;
    }
    this.drawCards();
  }

  private clearCards() {
    for (const c of this.panel.removeChildren()) c.destroy({ children: true });
    this.cards = [];
    this.cardGlow = null;
  }

  async pick(v: number) {
    const q = this.question;
    if (!q || this.busy || this.finished) return;
    this.busy = true;
    const node = this.cards.find((c) => c.value === v)?.node;
    if (node) {
      node.scale.set(1.15);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25 });
    }
    sfx.pop(6);
    const l = this.cur;
    if (q.kind === 'guess') {
      // An echo of her free pick never holds the pull (U7 R4): the cards clear and the handle is free while it plays,
      // and "now pull" waits for it, or is dropped when she pulls first.
      this.guess = v;
      const heard = this.ctx.instruct('lift-it.guess-heard', { n: v });
      this.clearCards();
      this.question = null;
      this.answeredFor = q.rig;
      this.pullWaits = true;
      this.busy = false;
      void heard.then(() => this.sayPull());
      return;
    } else if (v === q.answer) {
      sfx.bell(7, 0.3);
      this.drawCards(v);
      await this.ctx.tw.wait(0.4);
    } else {
      this.misses++;
      this.parcelMisses++;
      sfx.boing();
      this.drawCards(q.answer);
      const said: LineId =
        q.kind !== 'paws'
          ? 'lift-it.count-knots'
          : ratio(q.rig) > 1
            ? 'lift-it.count-paws'
            : 'lift-it.count-paws-one';
      await this.ctx.say(said, {
        paws: q.answer,
        knots: q.answer,
        w: l.w,
        ropes: ratio(q.rig),
      });
    }
    if (this.destroyed) return;
    this.clearCards();
    if (q.kind === 'paws' && this.plan.ask === 'numbers') {
      this.question = null;
      this.showQuestion({ kind: 'knots', values: knotsCards(l), answer: travel(q.rig, l), rig: q.rig });
    } else {
      this.question = null;
      this.answeredFor = q.rig;
      void this.ctx.instruct('lift-it.now-pull');
    }
    this.busy = false;
  }

  /** Says level 4's waiting "now pull", once. */
  private sayPull() {
    if (!this.pullWaits || this.finished || this.destroyed) return false;
    this.pullWaits = false;
    void this.ctx.say('lift-it.now-pull');
    return true;
  }

  /** The guide was tapped while "now pull" waits behind her guess's echo: say it now. */
  sayWaitingAsk() {
    return this.sayPull();
  }

  /* Replay (level 3 up) -------------------------------------------------------------------------- */

  /** The button shows once a parcel has arrived this round, while nothing is being pulled, hung or asked. */
  get canReplay(): boolean {
    return (
      this.plan.id >= 3 &&
      this.plan.id !== 10 &&
      this.last !== null &&
      !this.busy &&
      !this.finished &&
      !this.question &&
      !this.grab &&
      this.haul.rung === 0 &&
      this.shown < 0.01
    );
  }

  /** Hauls the last parcel again on its own wheels with the knots counted aloud; never a miss, a hint or a new parcel. */
  async replay() {
    const last = this.last;
    if (!last || !this.canReplay) return;
    this.busy = true;
    this.replaying = true;
    this.helperLeft = 0;
    this.replayButton.scale.set(1.15);
    void this.ctx.tw.to(this.replayButton.scale, { x: 1, y: 1 }, { duration: 0.25 });
    sfx.pop(6);
    const saved = {
      hooks: { ...this.hooks },
      tiedToCrate: this.tiedToCrate,
      ons: this.wheels.map((w) => w.on),
    };
    const setWheels = ({
      hooks,
      tiedToCrate,
      ons,
    }: Pick<NonNullable<LiftIt['last']>, 'hooks' | 'tiedToCrate' | 'ons'>) => {
      this.hooks = { ...hooks };
      this.tiedToCrate = tiedToCrate;
      this.wheels.forEach((w, i) => {
        w.on = ons[i];
        w.drag.home = w.on ? this.hookPos(w.on) : { ...this.layout.tray[w.slot] };
        w.node.position.copyFrom(w.drag.home);
      });
    };
    this.replayLine = last.line;
    setWheels(last);
    this.dress(last.line);
    this.counter.visible = true;
    this.counterText.text = '0';
    this.lastTick = 0;
    this.haul = { rung: 0, knots: 0 };
    this.layoutAll();
    const l = last.line;
    const rig = this.rig;
    const total = travel(rig, l);
    await this.ctx.say('lift-it.replay');
    if (this.destroyed) return;
    // One knot at a time: the rope comes, the handle dips, and the pet says the count before the next.
    for (let k = 1; k <= total; k++) {
      if (rig !== 'direct')
        void this.ctx.tw.to(this.offset, { d: 50 }, { duration: 0.4, ease: ease.outQuad });
      await this.ctx.tw.to(
        this.haul,
        { knots: k, rung: (l.h * k) / total },
        { duration: 0.5, ease: ease.inOutSine },
      );
      if (this.destroyed) return;
      void this.ctx.tw.to(this.offset, { d: 0 }, { duration: 0.2 });
      await this.ctx.say('lift-it.knot-n', { n: k });
      if (this.destroyed) return;
    }
    this.friends.find((f) => f.at === 'waiting')?.c.hop(1);
    await this.ctx.say(ratio(rig) === 2 ? 'lift-it.half-twice' : 'lift-it.count-knots', { knots: total });
    if (this.destroyed) return;
    this.haul = { rung: 0, knots: 0 };
    this.fall = { r: this.shown };
    await this.ctx.tw.to(this.fall, { r: 0 }, { duration: 0.8, ease: ease.inOutSine });
    this.fall = null;
    if (this.destroyed) return;
    // Back to her own parcel, with her wheels where she left them.
    this.replayLine = null;
    setWheels(saved);
    this.dress(this.cur);
    this.shown = 0;
    this.lastTick = 0;
    this.counterText.text = '0';
    this.counter.visible = this.plan.counter;
    this.layoutAll();
    this.replaying = false;
    this.busy = false;
  }

  /* The pet's lesson (level 3) -------------------------------------------------------------------- */

  /**
   * The pause sheet's "Show me how": at once when the board is still (her parcel and wheels come back as she left them),
   * otherwise as soon as the haul or delivery in progress has finished. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || this.lesson.queued || this.plan.id !== 3) return;
    this.lesson.queued = true;
    void (async () => {
      while (!this.destroyed && (this.busy || this.grab || this.haul.rung > 0 || this.shown > 0.01))
        await this.ctx.tw.wait(0.2);
      if (!this.destroyed && !this.finished && this.lesson.queued) await this.teach();
    })();
  }

  /**
   * Two parcels of the pet's own on the real tree, the branch wheel already up and only ground friends. Watch: one rope
   * cannot lift it (the crate rocks), the pet hangs the second wheel on the crate, and now two ropes share the pull and it
   * goes up, the knots counted. Together (`guided`, pre-K): a heavier crate and more friends; she hangs the crate wheel.
   * `explain` (school): the pet reasons in stones, ropes and paws, and in the second stops before the answer so she
   * finishes by hanging the wheel. Her parcel and wheels come back after; nothing is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    this.busy = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const saved = {
      hooks: { ...this.hooks },
      tiedToCrate: this.tiedToCrate,
      ons: this.wheels.map((w) => w.on),
    };
    const counter = this.counter.visible;
    await this.ctx.teach?.(true);
    if (this.destroyed) return;

    // Watch: one rope is too heavy; a wheel on the crate makes two, and one friend lifts it.
    this.lessonParcel(LIFT_LESSON.watch);
    await this.ctx.say(explain ? 'liftlesson.think' : 'liftlesson.watch');
    if (this.destroyed) return;
    this.rockCrate();
    await this.ctx.say('liftlesson.heavy');
    await this.moveWheel(this.wheels[1], 'crate');
    await this.ctx.say('liftlesson.hang');
    await this.lessonHaul();
    await this.ctx.say(explain ? 'liftlesson.why' : 'liftlesson.half');
    await this.lessonDown();
    if (this.destroyed) return;

    // Together, or the faded example: she hangs the crate wheel herself.
    this.lessonParcel(LIFT_LESSON.together);
    this.rockCrate();
    void this.ctx.instruct(explain ? 'liftlesson.finish' : 'liftlesson.together');
    await new Promise<void>((done) => {
      lesson.idle = 0;
      lesson.hang = done;
    });
    if (this.destroyed) return;
    this.glowRig = null;
    this.ctx.pet.cheer();
    await this.ctx.say('liftlesson.yes');
    await this.lessonHaul();
    await this.lessonDown();
    await this.ctx.say('liftlesson.you');
    if (this.destroyed) return;

    // Back to her own parcel, with her wheels where she left them.
    this.replayLine = null;
    this.putWheels(saved.hooks, saved.tiedToCrate, saved.ons);
    this.dress(this.cur);
    this.shown = 0;
    this.lastTick = 0;
    this.counterText.text = '0';
    this.counter.visible = counter;
    this.layoutAll();
    await this.ctx.teach?.(false);
    lesson.on = false;
    this.busy = false;
  }

  /** A lesson parcel on the crate, the branch wheel up and the other wheel in the tray. */
  private lessonParcel(line: Line) {
    this.replayLine = { ...line };
    this.putWheels({ branch: true, crate: false }, false, [
      'branch',
      ...this.wheels.slice(1).map(() => null),
    ]);
    this.dress(line);
    this.haul = { rung: 0, knots: 0 };
    this.shown = 0;
    this.lastTick = 0;
    this.counterText.text = '0';
    this.counter.visible = true;
    this.layoutAll();
  }

  private putWheels(hooks: Hooks, tiedToCrate: boolean, ons: (HookId | null)[]) {
    this.hooks = { ...hooks };
    this.tiedToCrate = tiedToCrate;
    this.wheels.forEach((w, i) => {
      w.on = ons[i] ?? null;
      w.drag.home = w.on ? this.hookPos(w.on) : { ...this.layout.tray[w.slot] };
      w.node.position.copyFrom(w.drag.home);
    });
  }

  /** One rope and too few friends: the crate rocks, as for her own tug. Never a miss. */
  private rockCrate() {
    this.ctx.tw.kill(this.rock);
    this.rock.a = 1;
    void this.ctx.tw.to(this.rock, { a: 0 }, { duration: 0.8 });
  }

  /** The pet carries a wheel from the tray to a hook. */
  private async moveWheel(w: WheelNode, hook: HookId) {
    const to = this.hookPos(hook);
    sfx.pop(5);
    await this.ctx.tw.to(w.node, { x: to.x, y: to.y }, { duration: 0.6, ease: ease.inOutSine });
    if (this.destroyed) return;
    this.hang(w, hook);
  }

  private hang(w: WheelNode, hook: HookId) {
    w.on = hook;
    this.hooks = { ...this.hooks, [hook]: true };
    w.drag.home = this.hookPos(hook);
    w.node.position.copyFrom(w.drag.home);
    sfx.clunk();
    this.rigChanged();
  }

  /** Her wheel in the lesson: the crate's hook hangs it and the pet goes on; anywhere else it floats back with a clue. */
  private lessonDrop(w: WheelNode, x: number, y: number): boolean {
    const done = this.lesson.hang;
    if (!done || w.on) return false;
    this.lesson.idle = 0;
    if (this.hookNear(x, y, w) !== 'crate') {
      this.glowRig = 'both';
      void this.ctx.say('liftlesson.not-there');
      return false;
    }
    this.hang(w, 'crate');
    this.lesson.hang = null;
    done();
    return true;
  }

  /** A quiet tree while the pet waits for her wheel: the crate's hook glows and it asks again. Never counted. */
  private nudgeLesson(dt: number) {
    if (!this.lesson.hang || this.wheels.some((w) => w.drag.dragging)) return;
    this.lesson.idle += dt;
    if (this.lesson.idle < LESSON_NUDGE) return;
    this.lesson.idle = 0;
    this.glowRig = 'both';
    void this.ctx.say('liftlesson.nudge');
  }

  /** The pet pulls the lesson parcel up a knot at a time, counting the knots (twice the rope for two ropes). */
  private async lessonHaul() {
    const l = this.cur;
    const rig = this.rig;
    const total = travel(rig, l);
    this.replaying = true;
    for (let k = 1; k <= total; k++) {
      void this.ctx.tw.to(this.offset, { d: 50 }, { duration: 0.4, ease: ease.outQuad });
      await this.ctx.tw.to(
        this.haul,
        { knots: k, rung: (l.h * k) / total },
        { duration: 0.5, ease: ease.inOutSine },
      );
      if (this.destroyed) return;
      void this.ctx.tw.to(this.offset, { d: 0 }, { duration: 0.2 });
      await this.ctx.say('lift-it.knot-n', { n: k });
      if (this.destroyed) return;
    }
    this.friends.find((f) => f.at === 'waiting')?.c.hop(1);
  }

  /** The lesson crate comes back down. */
  private async lessonDown() {
    this.haul = { rung: 0, knots: 0 };
    this.fall = { r: this.shown };
    await this.ctx.tw.to(this.fall, { r: 0 }, { duration: 0.8, ease: ease.inOutSine });
    this.fall = null;
    this.replaying = false;
  }

  /* Help ------------------------------------------------------------------------------------------ */

  private showGlow() {
    const best = bestRig(this.cur, rigsFor(this.plan));
    if (!best || best === this.rig) return;
    this.glowRig = best;
    if (!this.glowCounted) {
      this.glowCounted = true;
      this.hints++;
    }
    const knotOnly = this.hooks.branch && this.hooks.crate && (best === 'both' || best === 'three');
    const line = knotOnly ? 'lift-it.hint-ring' : best === 'three' ? 'lift-it.hint-three' : 'lift-it.hint';
    void this.ctx.say(line);
  }

  askForHint() {
    if (this.finished || this.lesson.on) return;
    if (this.busy) {
      void this.ctx.say('lift-it.hint');
      return;
    }
    if (strokeLevel(this.plan)) {
      // The pet's paw pulls the next stroke with her.
      if (!works(this.rig, this.cur)) {
        this.showGlow();
        return;
      }
      this.hints++;
      this.helperLeft = 1;
      void this.ctx.say('lift-it.hint-pull');
      return;
    }
    if (this.question && this.question.kind !== 'guess') {
      if (this.cardGlow === null) this.countGlow();
      void this.ctx.say('lift-it.hint');
      return;
    }
    if (this.plan.movableKnot && works(this.rig, this.cur) && endsRight(this.rig, this.cur)) {
      void this.ctx.say('lift-it.now-pull');
      return;
    }
    const best = bestRig(this.cur, rigsFor(this.plan));
    if (best && best !== this.rig && (this.glowRig === null || this.plan.movableKnot)) this.showGlow();
    else void this.ctx.say(best === this.rig ? 'lift-it.hint-pull' : 'lift-it.hint');
  }

  /* Frame ----------------------------------------------------------------------------------------- */

  update(dt: number) {
    if (this.destroyed) return;
    this.t += dt;
    const L = this.layout;
    const l = this.cur;
    const rig = this.rig;
    // The pet's helping stroke (levels 1–2).
    if (this.helperLeft > 0 && !this.busy) {
      const step = Math.min(this.helperLeft, dt * 1.6);
      this.helperLeft -= step;
      this.haul = applyPull(this.haul, rig, l, step * 120);
      // The pet's paw draws the handle along with the stroke, then lets it spring back.
      if (!this.grab && rig !== 'direct') {
        this.offset.d = (1 - this.helperLeft) * 120;
        if (this.helperLeft <= 0)
          void this.ctx.tw.to(this.offset, { d: 0 }, { duration: 0.3, ease: ease.outBack });
      }
    }
    if (this.look === 'autumn') this.driftLeaves();
    if (this.fall) this.shown = this.fall.r;
    else if (this.replaying) this.shown = this.haul.rung;
    else if (!this.busy) this.shown += (this.haul.rung - this.shown) * (1 - Math.exp(-dt * 10));
    // One tick per knot going by, and the counter at levels 4–6.
    const k = Math.floor(this.haul.knots + 1e-6);
    if (k > this.lastTick) {
      this.lastTick = k;
      sfx.tick();
      this.counterText.text = String(k);
      if (this.plan.counter) {
        this.counter.scale.set(1.15);
        void this.ctx.tw.to(this.counter.scale, { x: 1, y: 1 }, { duration: 0.2 });
      }
    }
    if (!this.busy && this.haul.rung >= l.h && Math.abs(this.shown - l.h) < 0.02) {
      this.shown = l.h;
      void this.landed();
    }
    // The crate and what hangs on it.
    const bottom = crateBottom(L, this.shown);
    this.crate.position.set(L.cx, bottom);
    this.crate.rotation = 0.06 * this.rock.a * Math.sin(this.t * 30);
    for (const w of this.wheels) {
      if (w.drag.dragging) continue;
      if (w.on === 'crate') w.node.position.copyFrom(crateHook(L, this.shown));
      else if (w.on === 'branch') w.node.position.copyFrom(L.branchHook);
      // While the pet waits for her, only the wheel still in the tray can be carried.
      w.drag.enabled = this.lesson.hang ? w.on === null : this.canHang();
    }
    this.nudgeLesson(dt);
    this.fixedWheel.visible = this.plan.prebuilt === 'fixed';
    this.drawRope();
    this.drawHandle();
    this.drawHooks();
    if (this.plan.movableKnot) this.drawTie();
    this.replayButton.visible = this.canReplay;
    this.helperPaw.visible = this.helperLeft > 0 && this.handle.visible;
    if (this.helperPaw.visible) this.helperPaw.position.set(this.handle.x + 6, this.handle.y - 8);
    for (const f of this.friends) {
      if (f.at === 'waiting' || this.busy) continue;
      // The pullers lean in while the rope moves.
      const pulling = this.grab?.haul && f.at === pullersAt(rig);
      f.c.rotation = pulling ? 0.08 * Math.sin(this.t * 8) : 0;
    }
  }

  private freeEnd(): Pt {
    const p = handleAt(this.layout, this.view, this.rig, this.cur, this.shown);
    const d = pullDirection(this.rig) === 'down' ? this.offset.d : -this.offset.d;
    return { x: p.x, y: p.y + (this.rig === 'direct' ? 0 : d) };
  }

  private drawRope() {
    const L = this.layout;
    const ends = {
      top: crateBottom(L, this.shown) - CRATE_H,
      crate: crateHook(L, this.shown),
      branch: L.branchHook,
      end: this.freeEnd(),
      tie: crateRing(L, this.shown),
    };
    ropeArt(this.rope, this.rig, L, ends, this.haul.knots);
  }

  private drawHandle() {
    const rig = this.rig;
    const l = this.cur;
    const show = this.hasHandle && !this.finished;
    this.handle.visible = show;
    this.paws.visible = show;
    if (!show) return;
    const H = this.freeEnd();
    const L = this.layout;
    this.handle.position.set(H.x, H.y);
    const nobody = pullers(rig, l) === 0;
    handleArt(this.knotArt, rig, nobody, pullDirection(rig) === 'up');
    // Paw prints: how many friends' pulls the rope needs (hidden at levels 6 and 9 until the cards are answered).
    const need = paws(rig, l);
    const hidesPaws = this.plan.ask === 'numbers' || this.plan.ask === 'paws';
    const hide = hidesPaws && this.answeredFor !== rig && !this.replaying;
    if (this.paws.children.length !== (hide ? 0 : need)) {
      for (const c of this.paws.removeChildren()) c.destroy();
      if (!hide) for (let i = 0; i < need; i++) this.paws.addChild(pawArt());
    }
    const n = this.paws.children.length;
    const avoid = [
      ...this.friends.map((f) => friendBox(f.c.position)),
      circleBox(L.branchHook, WHEEL_R),
      circleBox(crateHook(L, this.shown), WHEEL_R),
    ];
    if (this.held) avoid.push({ x: this.parcel.x - 30, y: this.parcel.y - 56, w: 60, h: 56 });
    const spots = pawSpots(this.view, H, n, avoid);
    this.paws.children.forEach((p, i) => p.position.copyFrom(spots[i]));
    this.paws.alpha = n && this.rock.a > 0 && Math.sin(this.t * 20) < 0 ? 0.35 : 1;
  }

  private drawHooks() {
    const g = this.hookRings.clear();
    const gl = this.glow.clear();
    for (const h of this.plan.hooks) {
      const p = this.hookPos(h);
      const filled = this.hooks[h];
      if (!filled) emptyHookArt(g, p, this.hoverHook === h);
      if (this.glowRig && !this.replaying) {
        const want = hooksOf(this.glowRig)[h];
        if (want !== filled) {
          const pulse = 6 * Math.sin(this.t * 5);
          gl.circle(p.x, p.y, HOOK_HIT + 10 + pulse).stroke({
            width: want ? 9 : 4,
            color: swatch.yellow.fill,
            alpha: want ? 0.9 : 0.5,
          });
          if (!want) {
            const w = this.wheels.find((o) => o.on === h);
            if (w) {
              const slot = this.layout.tray[w.slot];
              gl.circle(slot.x, slot.y, TRAY_HIT + 4 + pulse).stroke({
                width: 4,
                color: swatch.yellow.fill,
                alpha: 0.5,
              });
            }
          }
        }
      }
    }
  }

  private drawTie() {
    const at = crateRing(this.layout, this.shown);
    const both = this.hooks.branch && this.hooks.crate;
    this.tieButton.visible = both && !this.finished;
    this.tieButton.eventMode = this.canHang() ? 'static' : 'none';
    this.tieButton.position.copyFrom(at);
    if (both) tieArt(this.tieArt, this.tiedToCrate);
    if (this.glowRig && !this.replaying && (this.glowRig === 'three') !== this.tiedToCrate) {
      const pulse = 5 * Math.sin(this.t * 5);
      this.glow.circle(at.x, at.y, 42 + pulse).stroke({ color: swatch.yellow.fill, width: 8 });
    }
  }

  /* Bot ------------------------------------------------------------------------------------------- */

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.grab || this.pullWaits) return null;
    const q = this.question;
    if (q) {
      const c = this.cards.find((c) => c.value === q.answer) ?? this.cards[0];
      return c ? { tap: { on: c.node }, pause: 0.8 } : null;
    }
    const best = bestRig(this.cur, rigsFor(this.plan));
    if (!best) return null;
    if (!this.plan.prebuilt && this.rig !== best) {
      const want = hooksOf(best);
      const stage = this.ctx.stage;
      for (const h of this.plan.hooks) {
        if (this.hooks[h] && !want[h]) {
          const w = this.wheels.find((o) => o.on === h);
          if (w) return { drag: { on: w.node }, to: { on: stage, ...this.layout.tray[w.slot] } };
        }
      }
      for (const h of this.plan.hooks) {
        if (want[h] && !this.hooks[h]) {
          const w = this.wheels.find((o) => o.on === null) ?? this.wheels.find((o) => o.on && !want[o.on]);
          if (w) return { drag: { on: w.node }, to: { on: stage, ...this.hookPos(h) }, pause: 0.7 };
        }
      }
      if ((best === 'three') !== this.tiedToCrate) return { tap: { on: this.tieButton }, pause: 0.6 };
      return null;
    }
    if (this.plan.ask !== 'none' && this.answeredFor !== this.rig) return { tap: { on: this.handle } };
    // A stroke begun from an end still hanging low would run off the bottom of a short view, so it stops short of the edge.
    const H = this.freeEnd();
    const dy =
      pullDirection(this.rig) === 'down'
        ? Math.min(STROKE, this.view.h - 20 - H.y)
        : -Math.min(STROKE, H.y - 20);
    return {
      trace: { on: this.ctx.stage, x: H.x, y: H.y },
      via: [{ on: this.ctx.stage, x: H.x, y: H.y + dy }],
      receiver: this.handle,
      pause: 0.35,
    };
  }

  /** Five leaves fall slowly from the bough past the ledge, wrapping round the view. */
  private driftLeaves() {
    const v = this.view;
    const top = BRANCH_Y + 40,
      span = Math.max(200, this.layout.groundY - top);
    this.drift.children.forEach((leaf, i) => {
      const k = (this.t * (0.05 + 0.012 * i) + i / 5) % 1;
      const x = (i * 0.23 + 0.15) * v.w + Math.sin(this.t * 0.9 + i * 2) * 40 + k * 120;
      leaf.position.set(((x % v.w) + v.w) % v.w, top + k * span);
      leaf.rotation = Math.sin(this.t * 1.3 + i) * 0.7;
    });
  }

  /* Finish ---------------------------------------------------------------------------------------- */

  private async finale() {
    this.finished = true;
    this.busy = true;
    for (const f of this.friends) {
      f.c.alpha = 1;
      f.c.hop(0.9);
      f.c.setMood('happy', 2);
    }
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('lift-it.done');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  destroy() {
    this.destroyed = true;
    this.handle.removeAllListeners();
    this.tieButton.removeAllListeners();
    for (const w of this.wheels) w.drag.destroy();
    for (const f of this.friends) this.ctx.untrack(f.c);
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LiftIt(ctx);
