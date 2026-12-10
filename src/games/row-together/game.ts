import { Container, Graphics, Rectangle } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { drawHand } from '../../engine/ghost';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  arrowArt,
  basketArt,
  crateArt,
  drawApple,
  drawChannel,
  drawLoopBank,
  drawLoopCurrent,
  drawJetty,
  drawOpening,
  drawSlots,
  islandArt,
  loadTagArt,
  loopTreeArt,
  lilyArt,
  markerArt,
  oarArt,
  orderArt,
  padArt,
  pictureSign,
  raftArt,
  rippleArt,
  riverArt,
  START_Y,
} from './art';
import {
  ARROW_HIT,
  BERTH_X,
  CRATE,
  delivered,
  loadRound,
  loopLayout,
  loopPass,
  loopRound,
  type LoopLoad,
  type Load,
  PAD_SIZE,
  SCENE_W,
  STEP,
  farSide,
  forkMiss,
  forkTrip,
  initialState,
  needsGlow,
  newTrip,
  openSide,
  opposite,
  outcome,
  planFor,
  riverLayout,
  step,
  BOARD,
  SIGN,
  type Side,
  type Stroke,
  type StrokeResult,
  type Trip,
} from './logic';

const CHANT = [0, 0, 0, 1, 2, 2, 1, 2, 3, 4];
const SIDES = ['left', 'right'] as const;
const RIPPLE_X = [143, 414, 243, 493, 130, 386, 282, 469];

class RowTogether implements Game {
  private readonly root = new Container();
  private readonly scene = new Container();
  private readonly background = new Graphics();
  private readonly river = riverArt();
  private readonly ripples = RIPPLE_X.map(() => rippleArt());
  private readonly jetty = new Graphics();
  private readonly raft = new Container();
  private readonly basket = basketArt();
  private readonly delivered = basketArt(true);
  private readonly friends = { duck: new Critter(CRITTERS.duck), bunny: new Critter(CRITTERS.bunny) };
  private readonly pet;
  private readonly oars = { left: oarArt('left'), right: oarArt('right') };
  private readonly pads = { left: new Container(), right: new Container() };
  private readonly faces = { left: padArt('left'), right: padArt('right') };
  private readonly anywhere = new Container();
  private readonly glow = new Graphics()
    .circle(0, 0, 109)
    .stroke({ color: swatch.yellow.line, width: 11 })
    .circle(0, 0, 105)
    .stroke({ color: swatch.yellow.light, width: 6 });
  private readonly hand = drawHand();
  private readonly ring = new Graphics().circle(0, 0, 19).stroke({ color: cream, width: 4 });
  private readonly lily = lilyArt();
  private readonly opening = new Graphics();
  private readonly marker = markerArt();
  private readonly arrow = new Container();
  /** Level 5: the island, the second jetty, the dock's picture board, the two jetty signs and the basket's tag. */
  private readonly island = islandArt();
  private readonly otherJetty = new Graphics();
  private readonly board = pictureSign(BOARD.size, 26, swatch.blue);
  private readonly signs = { left: pictureSign(SIGN.size, 24), right: pictureSign(SIGN.size, 24) };
  private readonly tag = pictureSign(46, 0, swatch.blue);
  private readonly channel = new Graphics();
  private readonly pointer = drawHand();
  /** Level 6: a crate in each channel, the friend's order card, the jetty's slot row and the raft's load tag. */
  private readonly round: Load[] = [];
  private readonly crates = { left: crateArt(CRATE.size), right: crateArt(CRATE.size) };
  private readonly order = orderArt(110);
  private readonly slots = new Graphics();
  private readonly loadTag = loadTagArt(100);
  private readonly loopLoads: LoopLoad[] = [];
  private readonly loopBank = new Graphics();
  private readonly loopCurrent = new Graphics();
  private readonly loopTree = loopTreeArt();
  private readonly fallingApples = new Graphics();
  private loopRide = 0;
  private loopHelp = false;
  private slotGroups: number[] = [];
  private readonly slotState = { filled: 0, lit: 0, extra: 0, blink: false };
  private aboard = 0;
  private loading: { side: Side; left: number; wait: number; note: number } | null = null;
  private loaded = false;
  private settling = false;
  private pointAt: Container | null = null;
  private shake = 0;
  private shakeSide: Side | null = null;
  private readonly mirror: boolean;
  /** Level 4 and up wait at the dock for the arrow. */
  private readonly waitsAtDock: boolean;
  private fold = 0;
  private showOpening = false;
  private fingerTaps = 0;
  private readonly plan;
  private readonly score = newTally();
  private readonly previous: Side[] = [];
  private readonly queued: Stroke[] = [];
  private readonly splash = { left: 0, right: 0 };
  private elapsed = 0;
  private clock = 0;
  private gap = 0;
  private note = 0;
  private lastTogether = -Infinity;
  private explainingMiss = false;
  private tripIndex = 0;
  private trip!: Trip;
  private state = initialState();
  private glowSide: Side | null = null;
  private phase: 'waiting' | 'ready' | 'rowing' | 'looping' | 'delivered' | 'done' = 'waiting';

  constructor(private readonly ctx: GameContext) {
    const plan = planFor(ctx.level);
    // The card shows the authored loop and delivery once. A full round can outlast the demo window.
    this.plan = ctx.demo && ctx.level === 7 ? { ...plan, trips: 1 } : plan;
    this.waitsAtDock = this.plan.level >= 4;
    this.mirror = (this.plan.level === 5 || this.plan.level === 7) && ctx.rng.chance(0.5);
    this.pet = ctx.track(ctx.companion());
    this.pet.scale.set(0.39);
    this.pet.position.set(5, 13);
    this.raft.addChild(this.oars.left, this.oars.right, raftArt(), this.pet, this.basket);
    this.basket.position.set(-39, -15);
    this.scene.addChild(this.river, ...this.ripples);
    if (this.plan.level === 4) {
      this.scene.addChild(this.opening, this.lily.lily);
      this.raft.addChild(this.marker);
    }
    if (this.plan.level === 5) {
      this.scene.addChild(this.island, this.channel, this.otherJetty);
      this.tag.root.position.set(-39, -52);
      // The picture board stands on the island, where the river splits, facing the raft.
      this.board.root.position.set(BOARD.x, BOARD.y);
      this.raft.addChild(this.tag.root);
    }
    if (this.waitsAtDock) {
      this.arrow.addChild(arrowArt());
      this.arrow.hitArea = new Rectangle(-ARROW_HIT / 2, -ARROW_HIT / 2, ARROW_HIT, ARROW_HIT);
      this.arrow.visible = false;
      onTap(this.arrow, () => this.tapArrow());
    }
    if (this.plan.level >= 6) {
      if (this.plan.level === 6) {
        this.round = loadRound(ctx.rng);
        this.scene.addChild(this.island, this.channel, this.crates.left.root, this.crates.right.root);
      } else {
        this.loopLoads = loopRound(ctx.rng);
        const jettySide = this.mirror ? 'right' : 'left';
        this.scene.addChild(
          this.island,
          this.loopBank,
          this.loopCurrent,
          this.channel,
          this.crates[jettySide].root,
        );
      }
      this.basket.visible = false;
      this.loadTag.root.position.set(-50, -6);
      this.raft.addChild(this.loadTag.root);
    }
    this.scene.addChild(this.jetty, this.raft);
    if (this.plan.level === 5)
      this.scene.addChild(this.signs.left.root, this.signs.right.root, this.board.root);
    this.scene.addChild(...Object.values(this.friends), this.delivered);
    if (this.plan.level === 6) {
      // The order card is held up beside the friend in the jetty's middle; the slot row lies on the boards.
      this.order.root.position.set(SCENE_W / 2 - 112, 74);
      this.slots.position.set(SCENE_W / 2 + 64, 34);
      this.scene.addChild(this.order.root, this.slots);
    }
    if (this.plan.level === 7)
      this.scene.addChild(this.order.root, this.slots, this.loopTree.root, this.fallingApples);
    this.root.addChild(this.background, this.scene);
    if (this.waitsAtDock) this.root.addChild(this.arrow);
    if (this.plan.level >= 5) {
      this.scene.addChild(this.pointer);
      this.pointer.visible = false;
      this.pointer.scale.set(0.9);
    }
    this.scene.eventMode = 'none';
    this.background.eventMode = 'none';
    for (const friend of Object.values(this.friends)) {
      friend.scale.set(0.42);
      ctx.track(friend);
    }
    if (this.plan.level === 1) {
      this.root.addChild(this.anywhere);
      onTap(this.anywhere, () => this.row('both'));
    } else {
      for (const side of SIDES) {
        const pad = this.pads[side];
        pad.addChild(this.faces[side]);
        pad.hitArea = new Rectangle(-PAD_SIZE / 2, -PAD_SIZE / 2, PAD_SIZE, PAD_SIZE);
        this.root.addChild(pad);
        onTap(pad, () => this.row(side), { cooldown: this.plan.level === 2 && side === 'right' ? 275 : 120 });
      }
      this.root.addChild(this.glow, this.hand, this.ring);
      for (const decoration of [this.glow, this.hand, this.ring]) decoration.eventMode = 'none';
    }
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  start() {
    if (this.plan.level === 1) void this.ctx.instruct('row-together.instruct-tap');
    if (this.plan.level === 2) void this.ctx.instruct('row-together.instruct-each');
    if (this.plan.level === 4) void this.ctx.instruct('row-together.instruct-lily');
    this.startTrip();
    if (this.plan.level === 5) void this.introduceFork();
    if (this.plan.level === 6) void this.introduceLoad();
  }

  /** Level 6, trip 1: the pet points at each crate while it introduces them, then gives the trip's instruction. */
  private async introduceLoad() {
    const intro = this.ctx.say('row-together.load-intro');
    const point = async () => {
      for (const target of [this.crates.left.root, this.crates.right.root]) {
        if (!this.ctx.alive || this.phase !== 'ready' || this.tripIndex !== 0) return;
        this.pointAt = target;
        await new Promise((done) => setTimeout(done, 1300));
      }
    };
    await Promise.all([intro, point()]);
    if (this.tripIndex === 0) this.pointAt = null;
    if (!this.ctx.alive || this.tripIndex !== 0) return;
    await this.instructLoad();
  }

  /** Level 6: name the order and what is aboard (never the gap or the side); a helped trip counts on first. */
  private async instructLoad() {
    const index = this.tripIndex;
    const load = this.trip.load!;
    if (this.glowSide) await Promise.all([this.ctx.say('row-together.load-glow', load), this.countOn(index)]);
    if (!this.ctx.alive || this.tripIndex !== index) return;
    await this.ctx.instruct('row-together.load-instruct', { ...load, friend: this.friendName() });
  }

  /** Level 6 help: the slot row fills with the apples aboard, then lights its empty slots one per number. */
  private async countOn(index: number) {
    const load = this.trip.load!;
    this.slotState.filled = load.have;
    this.slotState.lit = load.have;
    for (let n = load.have + 1; n <= load.want; n++) {
      await new Promise((done) => setTimeout(done, 420));
      if (!this.ctx.alive || this.tripIndex !== index || this.phase === 'delivered') return;
      this.slotState.lit = n;
      sfx.pluck(Math.min(9, n - load.have), 0.2);
    }
  }

  private friendName() {
    return this.trip.friend === 'bunny' ? 'Bunny' : 'Duck';
  }

  /** Level 5, trip 1: the pet points to the board, then to each sign, then gives the trip's instruction. */
  private async introduceFork() {
    const picture = this.trip.picture!;
    this.gap = Infinity;
    this.pointAt = this.board.root;
    const intro = this.ctx.say('row-together.fork-intro', { picture });
    const point = async () => {
      for (const target of [this.board.root, this.signs.left.root, this.signs.right.root]) {
        if (!this.ctx.alive || this.tripIndex !== 0) return;
        this.pointAt = target;
        await new Promise((done) => setTimeout(done, 1100));
      }
    };
    await Promise.all([intro, point()]);
    if (!this.ctx.alive || this.tripIndex !== 0) return;
    this.pointAt = null;
    await this.instructFork();
  }

  /** Level 5: name the picture (never the side), then let the raft set off. */
  private async instructFork() {
    const index = this.tripIndex;
    // A stroke during the trip-1 introduction has already set the raft off: never stop it again.
    const waiting = this.state.frame === 0 && !this.state.rowed && this.queued.length === 0;
    if (waiting) this.gap = Infinity;
    if (this.glowSide) await this.ctx.say('row-together.fork-glow', { picture: this.trip.picture! });
    if (!this.ctx.alive || this.tripIndex !== index) return;
    await this.ctx.instruct('row-together.fork-instruct', { picture: this.trip.picture! });
    if (this.ctx.alive && this.tripIndex === index && this.gap === Infinity) this.gap = 0.3;
  }

  /** Level 5: show a trip's board, signs, friends, tag and both jetties. */
  private showFork(trip: Trip) {
    this.board.setPicture(trip.picture!);
    for (const side of SIDES) {
      const sign = trip.signs![side];
      const x = SCENE_W / 2 + (side === 'left' ? -BERTH_X : BERTH_X);
      const outward = side === 'left' ? -1 : 1;
      this.signs[side].setPicture(sign.picture);
      this.signs[side].root.position.set(x + outward * SIGN.dx, SIGN.y);
      this.friends[sign.friend].visible = true;
      this.friends[sign.friend].position.set(x - outward * 50, 92);
    }
  }

  private startTrip() {
    this.trip = newTrip(
      this.plan,
      this.ctx.rng,
      this.tripIndex,
      this.previous,
      this.mirror,
      this.round,
      this.loopLoads,
    );
    this.state = initialState();
    this.elapsed = 0;
    this.gap = this.tripIndex === 0 ? (this.trip.pad ? 2.4 : 1.05) : 0.65;
    this.fingerTaps = 0;
    this.phase = 'rowing';
    this.queued.length = 0;
    this.splash.left = this.splash.right = 0;
    this.basket.visible = true;
    this.tag.root.visible = true;
    this.delivered.visible = false;
    const side = this.trip.berth;
    this.glowSide = needsGlow(this.plan, this.score) ? farSide(this.trip) : null;
    if (this.trip.picture) {
      this.startFork(this.trip);
    } else if (side && !this.trip.loop) {
      this.previous.push(side);
      const friend = this.trip.friend === 'bunny' ? 'Bunny' : 'Duck';
      void this.ctx.instruct('row-together.instruct-jetty', { friend, side, other: farSide(this.trip)! });
      if (this.glowSide) hinted(this.score);
    }
    if (this.trip.pad) this.startLily(this.trip.pad);
    if (this.trip.load) {
      this.basket.visible = false;
      this.startLoad(this.trip.load);
    }
    const destination = side ? (side === 'left' ? -BERTH_X : BERTH_X) : 0;
    this.jetty.x = SCENE_W / 2 + destination;
    drawJetty(this.jetty, side === null);
    for (const [name, friend] of Object.entries(this.friends)) friend.visible = name === this.trip.friend;
    this.friends[this.trip.friend].position.set(this.jetty.x, 90);
    this.delivered.position.set(this.jetty.x + (side === 'right' ? -45 : 45), 92);
    if (this.trip.picture) {
      this.showFork(this.trip);
      const other = SCENE_W / 2 + (side === 'left' ? BERTH_X : -BERTH_X);
      this.otherJetty.x = other;
      drawJetty(this.otherJetty, false);
      this.delivered.position.set(this.jetty.x + (side === 'right' ? 40 : -40), 92);
    }
    if (this.trip.loop) {
      this.aboard = this.trip.loop.have;
      this.startLoop();
    }
    this.drawMotion();
  }

  private startLoop() {
    const loop = this.trip.loop!;
    const layout = loopLayout(loop.side);
    this.basket.visible = false;
    this.loopHelp = needsGlow(this.plan, this.score);
    if (this.loopHelp) hinted(this.score);
    this.order.set(loop.want);
    this.order.root.position.copyFrom(layout.order);
    this.slots.position.copyFrom(layout.slots);
    this.friends[this.trip.friend].position.copyFrom(layout.friend);
    this.loopTree.root.position.copyFrom(layout.tree);
    this.loopTree.set(loop.tree);
    drawLoopBank(this.loopBank, layout, loop.tree);
    this.prepareLoopPass();
    if (this.tripIndex === 0) void this.introduceLoop();
    else void this.promptLoop();
  }

  private prepareLoopPass() {
    this.trip = loopPass(this.trip, this.aboard);
    const loop = this.trip.loop!;
    const berth = this.trip.berth!;
    const layout = loopLayout(loop.side);
    const crate = this.crates[berth];
    this.phase = 'ready';
    this.state = initialState();
    this.elapsed = 0;
    this.fingerTaps = 0;
    this.queued.length = 0;
    this.loopRide = 0;
    this.fallingApples.clear();
    drawLoopCurrent(this.loopCurrent, layout, 0);
    this.raft.alpha = 1;
    this.raft.visible = true;
    this.loadTag.root.visible = true;
    this.loadTag.set(this.aboard);
    this.arrow.visible = true;
    this.pointAt = null;
    this.loading = null;
    this.loaded = false;
    this.glowSide = this.loopHelp && !this.trip.carried ? farSide(this.trip) : null;
    crate.set(loop.crate);
    crate.root.alpha = 1;
    crate.root.position.set(SCENE_W / 2 + (berth === 'left' ? -CRATE.x : CRATE.x), START_Y - CRATE.y);
    const lapsLeft = Math.max(0, (loop.want - this.aboard - loop.crate) / loop.tree);
    this.slotGroups = this.glowSide ? [...Array<number>(lapsLeft).fill(loop.tree), loop.crate] : [];
    Object.assign(this.slotState, {
      filled: this.glowSide ? this.aboard : 0,
      lit: 0,
      extra: 0,
      blink: false,
    });
    drawChannel(this.channel, this.trip.goal!, this.trip.goal === loop.side ? layout.upper : undefined);
  }

  private async introduceLoop() {
    const loop = this.trip.loop!;
    const pass = this.trip;
    this.arrow.visible = false;
    this.pointAt = this.loopBank;
    const said = this.ctx.say('row-together.loop-intro', loop);
    void this.ctx.tw.wait(1.5).then(() => {
      if (this.ctx.alive && this.trip === pass && this.phase === 'ready') this.pointAt = this.loopTree.root;
    });
    await said;
    if (!this.ctx.alive || this.trip !== pass || this.phase !== 'ready') return;
    this.pointAt = null;
    this.arrow.visible = true;
    void this.promptLoop();
  }

  private async promptLoop() {
    const loop = this.trip.loop!;
    if (this.trip.carried) {
      void this.ctx.instruct('row-together.loop-carry', { friend: this.friendName() });
      return;
    }
    const have = this.aboard;
    const pass = this.trip;
    const slots = { ...loop, have, friend: this.friendName() };
    const instruction = this.ctx.instruct('row-together.loop-instruct', slots);
    if (!this.glowSide) return;
    const sums = this.slotGroups.slice(0, -1).map((_, i) => have + (i + 1) * loop.tree);
    const counts = [have, ...sums].join('… ');
    const canHelp = () =>
      this.ctx.alive &&
      this.trip === pass &&
      (this.phase === 'ready' || (this.phase === 'rowing' && !this.state.channel));
    await instruction;
    if (!canHelp()) return;
    await this.ctx.say('row-together.loop-count', { ...slots, counts });
    if (canHelp()) void this.ctx.say('row-together.loop-glow', slots);
  }

  /** Level 6: the raft waits at the dock with the order, both crates and the arrow showing; she counts first. */
  private startLoad(load: Load) {
    this.phase = 'ready';
    this.arrow.visible = true;
    this.pointAt = null;
    this.loading = null;
    this.loaded = false;
    this.aboard = load.have;
    this.loadTag.set(load.have);
    this.loadTag.root.visible = true;
    this.order.set(load.want);
    for (const side of SIDES) {
      const crate = this.crates[side];
      crate.set(load[side]);
      crate.root.alpha = 1;
      crate.root.position.set(SCENE_W / 2 + (side === 'left' ? -CRATE.x : CRATE.x), START_Y - CRATE.y);
    }
    Object.assign(this.slotState, { filled: 0, lit: 0, extra: 0, blink: false });
    drawChannel(this.channel, this.trip.goal!);
    if (this.glowSide) hinted(this.score);
    if (this.tripIndex > 0) void this.instructLoad();
  }

  /** Level 5: this trip's help, and its instruction after the first trip's introduction. */
  private startFork(trip: Trip) {
    this.shake = 0;
    this.shakeSide = null;
    this.pointAt = null;
    drawChannel(this.channel, trip.berth!);
    this.tag.setPicture(trip.picture!);
    if (this.glowSide) hinted(this.score);
    if (this.tripIndex > 0) void this.instructFork();
  }

  /** Level 4: place this trip's lily pad, trace the open water on the first trip and on helped trips. */
  private startLily(pad: { x: number; y: number }) {
    this.fold = 0;
    this.lily.lily.position.set(SCENE_W / 2 + pad.x, START_Y - pad.y);
    drawOpening(this.opening, pad);
    this.showOpening = this.tripIndex === 0 || this.glowSide !== null;
    if (this.glowSide) {
      hinted(this.score);
      void this.ctx.say('row-together.lily-glow');
    }
  }

  /** The dock arrow; level 5 already shows the next trip's board and signs while it waits. */
  private showArrow() {
    if (this.arrow.visible) return;
    this.arrow.visible = true;
    if (this.trip.picture && this.tripIndex + 1 < this.plan.trips) {
      for (const friend of Object.values(this.friends)) friend.visible = false;
      this.delivered.visible = false;
      this.showFork(forkTrip(this.tripIndex + 1, this.mirror));
    }
  }

  private tapArrow() {
    if (this.phase === 'ready' && this.arrow.visible) {
      // Level 6: the count is done; the raft sets off.
      this.arrow.visible = false;
      this.pointAt = null;
      sfx.pop();
      this.phase = 'rowing';
      this.gap = 0.65;
      return;
    }
    if (this.phase !== 'delivered' || !this.arrow.visible) return;
    this.arrow.visible = false;
    sfx.pop();
    this.nextTrip();
  }

  /** Start the next trip, or finish the round; false once finished. */
  private nextTrip() {
    if (++this.tripIndex < this.plan.trips) {
      this.startTrip();
      return true;
    }
    this.phase = 'done';
    this.drawMotion();
    void this.ctx.say('row-together.done');
    this.ctx.finish(tally(this.score));
    return false;
  }

  private row(side: Stroke) {
    if (this.phase !== 'rowing' || this.state.phase !== 'rowing' || this.trip.carried) return;
    this.pointAt = null;
    this.gap = 0;
    this.queued.push(side);
    this.flashStroke(side);
    this.drawMotion();
  }

  private flashStroke(side: Stroke) {
    if (side !== 'right') this.splash.left = 0.34;
    if (side !== 'left') this.splash.right = 0.34;
    sfx.splash();
    for (const oar of SIDES) {
      if (side !== 'both' && side !== oar) continue;
      const x = this.raft.x + (oar === 'left' ? -103 : 103);
      const y = this.raft.y + 29;
      const view = this.scene;
      this.ctx.particles.burst(view.x + x * view.scale.x, view.y + y * view.scale.y, {
        colors: [cream, swatch.blue.light],
        count: 7,
        speed: [38, 100],
        life: [0.24, 0.45],
        size: [0.24, 0.42],
        gravity: 155,
      });
    }
  }

  private hearStroke(stroke: StrokeResult) {
    if (stroke.source === 'pet') {
      this.flashStroke(stroke.side);
      this.pet.setMood('sing', 0.4);
    }
    const pitch = CHANT[this.note++ % CHANT.length];
    sfx.marimba(pitch, 0.35);
    if (stroke.together) {
      sfx.pluck(pitch + 1, 0.18);
      if (this.plan.level === 2 && this.clock - this.lastTogether >= 5) {
        this.lastTogether = this.clock;
        void this.ctx.say('row-together.together');
      }
    }
  }

  private advance() {
    const before = this.state.phase;
    step(this.state, this.queued, this.plan, this.trip);
    this.queued.length = 0;
    if (this.state.petJoined) void this.ctx.say('row-together.pet-joins');
    for (const stroke of this.state.strokes) this.hearStroke(stroke);
    if (this.state.bump) sfx.squish();
    if (this.state.leafTouched) this.touchLeaf();
    if (this.state.forked && forkMiss(this.state, this.trip)) {
      if (this.trip.loop) this.missLoop();
      else if (this.trip.load) this.missLoad();
      else this.missFork();
    }
    const side = this.state.channel;
    if (side && !this.loaded && this.state.y >= CRATE.y) {
      const count =
        this.trip.loop && side === this.trip.berth ? this.trip.loop.crate : this.trip.load?.[side];
      if (count !== undefined) {
        this.loaded = true;
        this.loading = { side, left: count, wait: 0, note: 0 };
      }
    }
    if (this.trip.picture && before === 'rowing' && this.state.phase === 'drifting') {
      // The friend at the other jetty shakes its sign: two soft notes, no words.
      this.shake = 0.8;
      this.shakeSide = opposite(this.trip.berth!);
      sfx.marimba(2, 0.25);
      setTimeout(() => this.ctx.alive && sfx.marimba(4, 0.25), 220);
    }
    if (this.plan.level === 3 && before === 'rowing' && outcome(this.state, this.plan) === 'miss') {
      missEvery(this.score);
      sfx.boing();
      this.explainingMiss = true;
      void this.ctx
        .say('row-together.nearly', { side: this.trip.berth!, other: farSide(this.trip)! })
        .then(() => {
          if (this.ctx.alive) this.explainingMiss = false;
        });
    }
    if (this.state.phase === 'docked') this.dock();
    if (this.state.phase === 'looped') {
      this.phase = 'looping';
      this.loopRide = 0;
      const { loop, aboard } = this.trip;
      // Keep the route explanation audible if a quick extra lap reaches the arch during it.
      if (!this.explainingMiss)
        void this.ctx.say('row-together.loop-round', {
          have: aboard!,
          tree: loop!.tree,
          sum: aboard! + loop!.tree,
        });
    }
  }

  /** Level 5: the raft took the other channel at the nose after she rowed: one miss, explained straight away. */
  private missFork() {
    missEvery(this.score);
    sfx.boing();
    this.explainingMiss = true;
    const berth = this.trip.berth!;
    void this.ctx
      .say('row-together.fork-wrong', {
        other: this.trip.signs![opposite(berth)].picture,
        picture: this.trip.picture!,
        side: berth,
        oar: farSide(this.trip)!,
      })
      .then(() => {
        if (this.ctx.alive) this.explainingMiss = false;
      });
  }

  /** Level 6: the raft took the other channel at the nose after she rowed: one miss, the sum explained at once. */
  private missLoad() {
    missEvery(this.score);
    sfx.boing();
    this.explainingMiss = true;
    const load = this.trip.load!;
    const crate = load[opposite(this.trip.goal!)];
    void this.ctx
      .say('row-together.load-wrong', { ...load, crate, sum: load.have + crate, friend: this.friendName() })
      .then(() => {
        if (this.ctx.alive) this.explainingMiss = false;
      });
  }

  private missLoop() {
    const loop = this.trip.loop!;
    missEvery(this.score);
    sfx.boing();
    this.explainingMiss = true;
    const have = this.aboard;
    const line = this.state.channel === loop.side ? 'row-together.loop-extra' : 'row-together.loop-early';
    void this.ctx.say(line, { ...loop, have, sum: have + loop.crate, friend: this.friendName() }).then(() => {
      if (this.ctx.alive) this.explainingMiss = false;
    });
  }

  private updateLoopRide(dt: number) {
    this.loopRide = Math.min(2.5, this.loopRide + dt);
    const loop = this.trip.loop!;
    const start = this.trip.aboard!;
    const landed = Math.min(loop.tree, Math.max(0, Math.floor((this.loopRide - 0.24) / 0.12)));
    while (this.aboard < start + landed) {
      sfx.marimba(this.aboard - start, 0.4);
      this.loadTag.set(++this.aboard);
    }
    if (this.loopRide >= 2.5) {
      this.prepareLoopPass();
      void this.promptLoop();
    }
  }

  private drawLoopRide() {
    const loop = this.trip.loop!;
    const layout = loopLayout(loop.side);
    const time = this.loopRide;
    this.fallingApples.clear();
    drawLoopCurrent(this.loopCurrent, layout, time);
    if (time < 1.12) {
      const t = time / 1.12;
      this.raft.position.set(
        this.raft.x + (layout.upper.x - this.raft.x) * t,
        this.raft.y + (layout.upper.y - 15 - this.raft.y) * t,
      );
      this.raft.alpha = Math.min(1, (1 - t) * 4);
      for (let i = 0; i < loop.tree; i++) {
        const p = (time - 0.12 * (i + 1)) / 0.24;
        if (p <= 0 || p >= 1) continue;
        const sign = loop.side === 'left' ? -1 : 1;
        const x = layout.upper.x - sign * 107 + (i - (loop.tree - 1) / 2) * 17;
        drawApple(
          this.fallingApples,
          x + (this.raft.x - 50 - x) * p,
          layout.upper.y + (this.raft.y - 6 - layout.upper.y) * p - 34 * Math.sin(Math.PI * p),
        );
      }
    } else {
      const t = Math.max(0, (time - 1.55) / (2.5 - 1.55));
      this.raft.position.set(
        layout.lower.x + (SCENE_W / 2 - layout.lower.x) * t,
        layout.lower.y + (START_Y - layout.lower.y) * t,
      );
      this.raft.alpha = Math.min(1, t * 3);
    }
    this.raft.visible = this.raft.alpha > 0;
  }

  /** Level 6: one apple hops from the crate onto the raft, with a rising note; true once the crate is empty. */
  private hopApple() {
    const loading = this.loading!;
    const crate = this.crates[loading.side];
    loading.left--;
    this.aboard++;
    const { loop, load } = this.trip;
    const count = loop?.crate ?? load![loading.side];
    crate.set(count, loading.left);
    this.loadTag.set(this.aboard);
    sfx.marimba(Math.min(9, loading.note++), 0.4);
    const s = this.scene.scale.x;
    this.ctx.particles.burst(this.scene.x + crate.root.x * s, this.scene.y + crate.root.y * s, {
      colors: [swatch.red.fill, swatch.red.light],
      count: 4,
      speed: [40, 110],
      life: [0.2, 0.4],
      size: [0.25, 0.4],
      gravity: 120,
    });
    if (loading.left > 0) return false;
    crate.root.alpha = 0.45;
    this.loading = null;
    if (loading.side === this.trip.goal && !this.trip.carried) {
      if (loop) {
        void this.ctx.say('row-together.loop-jetty', { ...loop, have: this.trip.aboard! });
      } else {
        void this.ctx.say('row-together.load-right', { ...load!, crate: count });
      }
    }
    return true;
  }

  /** Level 6: set the delivery out in the slot row and put a wrong load right, then thank and go on. */
  private async settle() {
    const index = this.tripIndex;
    const load = (this.trip.loop ?? this.trip.load)!;
    const live = () => this.ctx.alive && this.tripIndex === index;
    const wait = (ms: number) => this.ctx.tw.wait(ms / 1000);
    while (this.loading) this.hopApple();
    const got = delivered(this.trip, this.state.channel ?? this.trip.goal!);
    this.loadTag.root.visible = false;
    this.slotGroups = [];
    Object.assign(this.slotState, { filled: 0, lit: 0, extra: 0, blink: false });
    for (let n = 1; n <= got; n++) {
      if (n <= load.want) this.slotState.filled = n;
      else this.slotState.extra = n - load.want;
      sfx.pop(Math.min(12, 4 + Math.floor(n / 2)));
      await wait(110);
      if (!live()) return;
    }
    while (this.explainingMiss) {
      await wait(150);
      if (!live()) return;
    }
    if (got < load.want) {
      this.slotState.blink = true;
      const numbers = Array.from({ length: load.want - got + 1 }, (_, i) => got + i).join('… ');
      const said = this.ctx.say('row-together.load-short', { numbers, n: load.want - got });
      for (let n = got + 1; n <= load.want; n++) {
        await wait(600);
        if (!live()) return;
        this.slotState.filled = n;
        this.pet.setMood('happy', 0.4);
        sfx.pop(9);
      }
      this.slotState.blink = false;
      await said;
    } else if (got > load.want) {
      const extra = got - load.want;
      const said = this.ctx.say(
        extra === 1 ? 'row-together.load-extra-one' : 'row-together.load-extra-many',
        {
          n: extra,
        },
      );
      await wait(700);
      for (let n = extra - 1; n >= 0; n--) {
        if (!live()) return;
        this.slotState.extra = n;
        this.pet.setMood('happy', 0.5);
        sfx.munch();
        await wait(450);
      }
      await said;
    }
    if (!live()) return;
    this.friends[this.trip.friend].cheer();
    if (this.trip.friend === 'duck') sfx.animal('quack');
    await this.ctx.say('row-together.thanks');
    if (live()) this.settling = false;
  }

  /** Level 4: the raft's marker reached the ripple. The leaf folds aside; after a stroke it is a miss. */
  private touchLeaf() {
    this.fold = 0.001;
    sfx.brush();
    if (this.state.leaf !== 'miss') return;
    missEvery(this.score);
    sfx.boing();
    this.explainingMiss = true;
    void this.ctx
      .say('row-together.lily-miss', { open: openSide(this.trip)!, oar: farSide(this.trip)! })
      .then(() => {
        if (this.ctx.alive) this.explainingMiss = false;
      });
  }

  private dock() {
    this.phase = 'delivered';
    this.gap = 1.12;
    if (this.trip.load || this.trip.loop) {
      this.gap = 0.8;
      this.settling = true;
      sfx.knock();
      this.pet.setMood('happy', 1);
      void this.settle();
      return;
    }
    this.friends[this.trip.friend].cheer();
    this.pet.setMood('happy', 1);
    this.basket.visible = false;
    this.tag.root.visible = false;
    this.delivered.visible = true;
    sfx.knock();
    if (this.trip.friend === 'duck') sfx.animal('quack');
    if (this.state.direct) void this.ctx.say('row-together.thanks');
    this.ctx.particles.burst(
      this.scene.x + this.delivered.x * this.scene.scale.x,
      this.scene.y + this.delivered.y * this.scene.scale.y,
      { colors: [cream, swatch.blue.light, swatch.yellow.light], count: 12, speed: [50, 160], gravity: -35 },
    );
  }

  update(dt: number) {
    if (this.phase === 'waiting' || this.phase === 'done') return;
    this.clock += dt;
    if (this.fold > 0) this.fold = Math.min(1, this.fold + dt * 2.4);
    this.shake = Math.max(0, this.shake - dt);
    for (const side of SIDES) this.splash[side] = Math.max(0, this.splash[side] - dt);
    this.gap = Math.max(0, this.gap - dt);
    if (this.phase === 'delivered') {
      if (this.gap === 0 && !this.explainingMiss && !this.settling) {
        // Level 7 also lets her choose when to leave each completed delivery.
        if (this.waitsAtDock && !this.trip.load) this.showArrow();
        else if (!this.nextTrip()) return;
      }
    } else if (this.phase === 'looping') {
      this.updateLoopRide(dt);
    } else if (this.phase === 'rowing' && this.gap === 0) {
      if (this.loading && (this.loading.wait -= dt) <= 0) {
        this.loading.wait = 0.16;
        this.hopApple();
      }
      this.elapsed += Math.min(dt, 0.1);
      while (this.elapsed >= STEP && this.phase === 'rowing') {
        this.elapsed -= STEP;
        this.advance();
      }
    }
    this.drawMotion();
  }

  private drawMotion() {
    for (const [i, ripple] of this.ripples.entries()) {
      const travel = (i * 64 + this.clock * 25) % 516;
      ripple.position.set(RIPPLE_X[i], 98 + travel);
      ripple.alpha = Math.min(0.85, travel / 40, (516 - travel) / 40);
    }
    if (this.trip?.pad) {
      const away = this.trip.pad.x > 0 ? 1 : -1;
      this.lily.pad.position.set(away * 34 * this.fold, -10 * this.fold);
      this.lily.pad.rotation = away * 0.9 * this.fold;
      this.lily.pad.scale.set(1 - 0.35 * this.fold, 1 - 0.1 * this.fold);
      this.lily.ripple.alpha = 1 - 0.6 * this.fold;
      const departing = this.tripIndex === 0 && this.gap > 0;
      this.opening.visible =
        this.showOpening && this.phase === 'rowing' && (departing || this.glowSide !== null);
      this.opening.alpha = departing ? 0.55 + 0.45 * Math.abs(Math.sin(this.clock * 4)) : 0.8;
    }
    if (this.trip?.picture) this.drawFork();
    if (this.trip?.load || this.trip?.loop) this.drawLoad();
    if (this.waitsAtDock) this.arrow.scale.set(this.scene.scale.x * (1 + 0.05 * Math.sin(this.clock * 5)));
    this.raft.position.set(SCENE_W / 2 + this.state.x, START_Y - this.state.y + Math.sin(this.clock * 3) * 2);
    this.raft.angle = this.state.heading;
    if (this.phase === 'looping') this.drawLoopRide();
    for (const side of SIDES) {
      const sign = side === 'left' ? -1 : 1;
      const press = this.splash[side] / 0.34;
      this.oars[side].position.set(sign * 60, 4);
      this.oars[side].rotation = -sign * (0.96 + 0.61 * press);
      this.faces[side].scale.set(1 - 0.09 * press);
    }
    const going = (this.phase === 'rowing' && this.state.phase === 'rowing') || this.phase === 'ready';
    const side = going ? this.glowSide : null;
    this.glow.visible = this.hand.visible = this.ring.visible = side !== null;
    if (side) {
      const pad = this.pads[side];
      const pulse = (1 + Math.sin(this.clock * 7)) / 2;
      this.glow.position.copyFrom(pad.position);
      this.glow.alpha = 0.66 + 0.34 * pulse;
      this.hand.position.set(pad.x + 33 + 8 * pulse, pad.y + 23 + 12 * pulse);
      this.hand.scale.set(0.83);
      this.ring.position.copyFrom(this.hand.position);
      this.ring.alpha = pulse;
    }
  }

  /** Level 5: pointing, the helped trip's pulsing board and sign and dotted channel, and the other sign's shake. */
  private drawFork() {
    const pulse = (1 + Math.sin(this.clock * 5)) / 2;
    const helped = this.glowSide !== null && this.phase === 'rowing' && this.state.phase === 'rowing';
    const berth = this.trip.berth!;
    this.board.face.scale.set(helped ? 1 + 0.08 * pulse : 1);
    for (const side of SIDES) {
      const face = this.signs[side].face;
      face.scale.set(helped && side === berth ? 1 + 0.08 * pulse : 1);
      face.rotation = side === this.shakeSide ? 0.16 * Math.sin(this.shake * 28) * this.shake : 0;
    }
    this.channel.visible = helped;
    this.channel.alpha = 0.55 + 0.45 * pulse;
    this.pointer.visible = this.pointAt !== null;
    if (this.pointAt) {
      const at = this.pointAt.position;
      this.pointer.position.set(
        at.x + 30 + 8 * pulse,
        at.y + (this.pointAt === this.board.root ? 40 : 52) + 8 * pulse,
      );
    }
  }

  /** Level 6: the helped trip's pulsing order and crate and dotted channel, the slot row, and the intro's pointing. */
  private drawLoad() {
    const pulse = (1 + Math.sin(this.clock * 5)) / 2;
    const helped = this.glowSide !== null && (this.phase === 'ready' || this.state.phase === 'rowing');
    const goal = this.trip.goal!;
    this.order.face.scale.set(helped && this.phase !== 'delivered' ? 1 + 0.07 * pulse : 1);
    for (const side of SIDES)
      this.crates[side].root.scale.set(helped && side === goal && !this.loaded ? 1 + 0.07 * pulse : 1);
    this.channel.visible = helped && this.phase !== 'delivered';
    this.channel.alpha = 0.55 + 0.45 * pulse;
    const { filled, lit, extra, blink } = this.slotState;
    drawSlots(this.slots, (this.trip.loop ?? this.trip.load)!.want, filled, {
      lit,
      extra,
      ...(this.slotGroups.length ? { groups: this.slotGroups } : {}),
      ...(blink ? { blink: 0.2 + 0.8 * Math.abs(Math.sin(this.clock * 6)) } : {}),
    });
    this.pointer.visible = this.pointAt !== null;
    if (this.pointAt) {
      const at =
        this.pointAt === this.loopBank ? loopLayout(this.trip.loop!.side).upper : this.pointAt.position;
      this.pointer.position.set(at.x + 34 + 8 * pulse, at.y + 56 + 8 * pulse);
    }
  }

  resize(view: View) {
    const layout = riverLayout(view);
    this.scene.position.set(layout.x, layout.y);
    this.scene.scale.set(layout.scale);
    for (const side of SIDES) this.pads[side].position.copyFrom(layout.pads[side]);
    this.arrow.position.copyFrom(layout.arrow);
    this.anywhere.position.set(view.w / 2, view.h / 2);
    this.anywhere.hitArea = new Rectangle(-view.w / 2, -view.h / 2, view.w, view.h);
    this.background
      .clear()
      .rect(0, 0, view.w, view.h)
      .fill(swatch.teal.light)
      .ellipse(view.w * 0.5, view.h * 0.99, view.w * 0.83, view.h * 0.35)
      .fill(swatch.orange.light);
  }

  autotouch(): TouchIntent | null {
    if (this.trip?.pad) return this.lilyTouch();
    if (this.trip?.picture || this.trip?.load || this.trip?.loop) return this.forkTouch();
    if (this.phase !== 'rowing' || this.state.phase !== 'rowing') return null;
    const side = farSide(this.trip) ?? 'right';
    return { tap: { on: this.plan.level === 1 ? this.anywhere : this.pads[side] }, pause: 0.05 };
  }

  /** Level 4's finger: the steering oar at 0.4, 1.2 and 2.0 s after departure, then the dock arrow. */
  private lilyTouch(): TouchIntent | null {
    if (this.phase === 'delivered')
      return this.arrow.visible ? { tap: { on: this.arrow }, pause: 0.6 } : null;
    if (this.phase !== 'rowing' || this.gap > 0 || this.fingerTaps >= 3) return null;
    if (this.state.frame < [24, 72, 120][this.fingerTaps]) return null;
    this.fingerTaps++;
    return { tap: { on: this.pads[farSide(this.trip)!] }, pause: 0.05 };
  }

  /** Level 5's finger: the steering oar at 0.5, 1.3 and 2.1 s after departure, then the dock arrow. */
  private forkTouch(): TouchIntent | null {
    if (this.phase === 'ready') return this.arrow.visible ? { tap: { on: this.arrow }, pause: 0.6 } : null;
    if (this.phase === 'delivered')
      return this.arrow.visible ? { tap: { on: this.arrow }, pause: 0.6 } : null;
    if (this.phase !== 'rowing' || this.gap > 0 || this.fingerTaps >= 3 || this.trip.carried) return null;
    if (this.state.frame < [30, 78, 126][this.fingerTaps]) return null;
    this.fingerTaps++;
    return { tap: { on: this.pads[farSide(this.trip)!] }, pause: 0.05 };
  }

  destroy() {
    this.ctx.untrack(this.pet);
    for (const friend of Object.values(this.friends)) this.ctx.untrack(friend);
    this.root.destroy({ children: true });
    // These objects only join the display tree on the levels that use them.
    for (const node of [
      this.anywhere,
      this.arrow,
      this.lily.lily,
      this.opening,
      this.marker,
      this.island,
      this.channel,
      this.otherJetty,
      this.pointer,
      this.board.root,
      this.tag.root,
      this.signs.left.root,
      this.signs.right.root,
      this.crates.left.root,
      this.crates.right.root,
      this.order.root,
      this.slots,
      this.loadTag.root,
      this.loopBank,
      this.loopCurrent,
      this.loopTree.root,
      this.fallingApples,
      ...Object.values(this.pads),
      ...Object.values(this.faces),
      this.glow,
      this.hand,
      this.ring,
    ])
      if (!node.destroyed) node.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new RowTogether(ctx);
