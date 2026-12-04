import { Container, Graphics, Rectangle } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { drawHand } from '../../engine/ghost';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { basketArt, drawJetty, oarArt, padArt, raftArt, rippleArt, riverArt, START_Y } from './art';
import {
  BERTH_X,
  PAD_SIZE,
  SCENE_W,
  STEP,
  farSide,
  initialState,
  needsGlow,
  newTrip,
  outcome,
  planFor,
  riverLayout,
  step,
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
  private phase: 'waiting' | 'rowing' | 'delivered' | 'done' = 'waiting';

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.pet = ctx.track(ctx.companion());
    this.pet.scale.set(0.39);
    this.pet.position.set(5, 13);
    this.raft.addChild(this.oars.left, this.oars.right, raftArt(), this.pet, this.basket);
    this.basket.position.set(-39, -15);
    this.scene.addChild(
      this.river,
      ...this.ripples,
      this.jetty,
      this.raft,
      ...Object.values(this.friends),
      this.delivered,
    );
    this.root.addChild(this.background, this.scene);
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
    this.startTrip();
  }

  private startTrip() {
    this.trip = newTrip(this.plan, this.ctx.rng, this.tripIndex, this.previous);
    this.state = initialState();
    this.elapsed = 0;
    this.gap = this.tripIndex === 0 ? 1.05 : 0.65;
    this.phase = 'rowing';
    this.queued.length = 0;
    this.splash.left = this.splash.right = 0;
    this.basket.visible = true;
    this.delivered.visible = false;
    const side = this.trip.berth;
    this.glowSide = needsGlow(this.plan, this.score) ? farSide(this.trip) : null;
    if (side) {
      this.previous.push(side);
      const friend = this.trip.friend === 'bunny' ? 'Bunny' : 'Duck';
      void this.ctx.instruct('row-together.instruct-jetty', { friend, side, other: farSide(this.trip)! });
      if (this.glowSide) hinted(this.score);
    }
    const destination = side ? (side === 'left' ? -BERTH_X : BERTH_X) : 0;
    this.jetty.x = SCENE_W / 2 + destination;
    drawJetty(this.jetty, side === null);
    for (const [name, friend] of Object.entries(this.friends)) friend.visible = name === this.trip.friend;
    this.friends[this.trip.friend].position.set(this.jetty.x, 90);
    this.delivered.position.set(this.jetty.x + (side === 'right' ? -45 : 45), 92);
    this.drawMotion();
  }

  private row(side: Stroke) {
    if (this.phase !== 'rowing' || this.state.phase !== 'rowing') return;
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
    if (before === 'rowing' && outcome(this.state, this.plan) === 'miss') {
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
  }

  private dock() {
    this.phase = 'delivered';
    this.gap = 1.12;
    this.friends[this.trip.friend].cheer();
    this.pet.setMood('happy', 1);
    this.basket.visible = false;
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
    for (const side of SIDES) this.splash[side] = Math.max(0, this.splash[side] - dt);
    this.gap = Math.max(0, this.gap - dt);
    if (this.phase === 'delivered') {
      if (this.gap === 0 && !this.explainingMiss) {
        if (++this.tripIndex < this.plan.trips) {
          this.startTrip();
        } else {
          this.phase = 'done';
          this.drawMotion();
          void this.ctx.say('row-together.done');
          this.ctx.finish(tally(this.score));
          return;
        }
      }
    } else if (this.gap === 0) {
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
    this.raft.position.set(SCENE_W / 2 + this.state.x, START_Y - this.state.y + Math.sin(this.clock * 3) * 2);
    this.raft.angle = this.state.heading;
    for (const side of SIDES) {
      const sign = side === 'left' ? -1 : 1;
      const press = this.splash[side] / 0.34;
      this.oars[side].position.set(sign * 60, 4);
      this.oars[side].rotation = -sign * (0.96 + 0.61 * press);
      this.faces[side].scale.set(1 - 0.09 * press);
    }
    const side = this.phase === 'rowing' && this.state.phase === 'rowing' ? this.glowSide : null;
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

  resize(view: View) {
    const layout = riverLayout(view);
    this.scene.position.set(layout.x, layout.y);
    this.scene.scale.set(layout.scale);
    for (const side of SIDES) this.pads[side].position.copyFrom(layout.pads[side]);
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
    if (this.phase !== 'rowing' || this.state.phase !== 'rowing') return null;
    const side = farSide(this.trip) ?? 'right';
    return { tap: { on: this.plan.level === 1 ? this.anywhere : this.pads[side] }, pause: 0.05 };
  }

  destroy() {
    this.ctx.untrack(this.pet);
    for (const friend of Object.values(this.friends)) this.ctx.untrack(friend);
    this.root.destroy({ children: true });
    // These objects only join the display tree on the levels that use them.
    for (const node of [
      this.anywhere,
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
