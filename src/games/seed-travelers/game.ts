import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  basketArt,
  BellowsArt,
  boardFrame,
  boardMark,
  burrArt,
  closeUpArt,
  corkyArt,
  hillArt,
  plumeArt,
  ringArt,
  sceneArt,
  trayArt,
  waterArt,
  WheelArt,
} from './art';
import {
  ALL_CARRIERS,
  ALL_UNITS,
  BASKET,
  BELLOWS,
  BOARD_HEAD,
  CARRIERS,
  ISLAND_HALF,
  CRITTER_R,
  CRITTER_SCALE,
  FURRY,
  planFor,
  roundFor,
  SEED_HIT,
  SeedState,
  tripPoint,
  UNITS,
  WHEEL,
  type Carrier,
  type Furry,
  type Pt,
  type Round,
  type SeedLayout,
  seedLayout,
  type Target,
  type Trip,
  type Unit,
} from './logic';
import { PlanTrips } from './plan-scene';
import { ChangeOneThing } from './test-scene';
import { WhyTrips } from './why-scene';

const ASK: Record<number, LineId> = {
  4: 'seedtest.ask.breeze',
  1: 'seeds.ask.breeze',
  2: 'seeds.ask.fur',
  3: 'seeds.ask.both',
};
const NAME: Record<Unit, LineId> = {
  plume: 'seeds.name.plume',
  burr: 'seeds.name.burr',
  corky: 'seedfloat.name.corky',
};
const ARRIVED: Record<Carrier, LineId> = {
  breeze: 'seeds.arrived.breeze',
  fur: 'seeds.arrived.fur',
  stream: 'seedfloat.arrived',
};
/** How far up the critter's body its centre (and a seed riding its fur) sits, in its own units. */
const BODY_Y = -125;
const BACK = { x: -20, y: -205 };
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
/** Where a fur trip is along its timeline: hop on, walk, drop, walk off, a new critter strolls in. */
const FUR = { hop: 0.15, walk: 0.55, drop: 0.65, exit: 0.8 };

class SeedTravelers implements Game {
  readonly round: Round;
  readonly state: SeedState;
  layout: SeedLayout | null = null;
  busy = false;
  finished = false;
  /** A running trip's progress (0 to 1) and, at level 1, a Replay's float back from the tray. */
  readonly anim = { t: 0, back: 0 };
  /** The trip being shown (kept after `land()` while its critter walks off). */
  shown: Trip | null = null;
  seeds: Partial<Record<Unit, Container>> = {};
  bellows: BellowsArt | null = null;
  wheel: WheelArt | null = null;
  critter: Critter | null = null;
  basket: Container | null = null;

  private alive = true;
  private view: View;
  private epoch = 0;
  /** Bumped by every line and trip, so `seeds.finish` waits for a line that was heard out (U7 R4). */
  private cue = 0;
  /** Level 1's "Tap the basket" waits behind the first arrival's line, or the next line she hears out. */
  private finishWaiting = false;
  private critterKind: Furry;
  private clock = 0;
  private readonly world = new Container();
  private readonly glow = ringArt(90, 0xffe066, 0.5);
  private readonly ring = ringArt(62);
  private boardLayer: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = roundFor(ctx.rng, ctx.level);
    this.state = new SeedState(ctx.level, this.round.order, this.round.meadow);
    this.critterKind = this.round.critter;
    // Decorations over a target must never take its tap.
    this.glow.eventMode = 'none';
    this.ring.eventMode = 'none';
    ctx.stage.addChild(this.world);
  }

  get level() {
    return this.state.level;
  }

  start() {
    this.build();
    void this.ctx.instruct(this.askLine());
  }

  /** The round's spoken ask (level 5's names the seed asked for at the meadow tray). */
  private askLine(): LineId {
    if (this.level !== 5) return ASK[this.level];
    return this.state.meadow === 'burr' ? 'seedfloat.ask.burr' : 'seedfloat.ask.plume';
  }

  destroy() {
    this.alive = false;
    if (this.critter) this.ctx.untrack(this.critter);
  }

  resize(v: View) {
    this.view = v;
    this.build();
  }

  // ----- building -----

  private build() {
    if (this.critter) this.ctx.untrack(this.critter);
    for (const c of this.world.removeChildren()) {
      if (c === this.glow || c === this.ring) continue;
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.seeds = {};
    this.critter = null;
    this.basket = null;
    this.boardLayer = null;
    const v = this.view;
    const l = (this.layout = seedLayout(v, this.round.order));
    this.world.addChild(sceneArt(v.w, v.h, l.ground));
    const n = this.round.order.length;
    this.world.addChild(hillArt(l.hill.x, l.ground, n > 2 ? 460 : n > 1 ? 380 : 260));
    const w = l.water;
    if (w) this.world.addChild(waterArt(w.x0, w.island.x, w.top, w.bottom, w.island, ISLAND_HALF));
    const tray = trayArt();
    tray.position.set(l.tray.x, l.tray.y);
    this.world.addChild(tray);
    if (this.level === 3 || this.level === 5) this.buildBoard(l);

    if (this.state.plan.carriers.includes('breeze')) {
      const b = (this.bellows = new BellowsArt());
      b.position.set(l.bellows.x, l.bellows.y);
      b.hitArea = new Rectangle(-BELLOWS / 2, -BELLOWS / 2, BELLOWS, BELLOWS);
      onTap(b, () => this.tapCarrier('breeze'), { cooldown: 250 });
      this.world.addChild(b);
    } else this.bellows = null;
    if (this.state.plan.carriers.includes('fur')) this.makeCritter();
    if (w && this.state.plan.carriers.includes('stream')) {
      const k = (this.wheel = new WheelArt());
      k.position.set(w.wheel.x, w.wheel.y);
      k.hitArea = new Rectangle(-WHEEL / 2, -WHEEL / 2, WHEEL, WHEEL);
      onTap(k, () => this.tapCarrier('stream'), { cooldown: 250 });
      this.world.addChild(k);
    } else this.wheel = null;

    if (this.level === 1) {
      const k = (this.basket = basketArt());
      k.position.set(l.basket.x, l.basket.y);
      k.hitArea = new Rectangle(-BASKET / 2, -BASKET / 2, BASKET, BASKET);
      onTap(k, () => this.tapFinish(), { cooldown: 300 });
      this.world.addChild(k);
    }
    this.world.addChild(this.glow, this.ring);
    for (const u of this.round.order) {
      const s = new Container();
      s.addChild(u === 'plume' ? plumeArt() : u === 'burr' ? burrArt() : corkyArt());
      s.hitArea = new Rectangle(-SEED_HIT / 2, -SEED_HIT / 2, SEED_HIT, SEED_HIT);
      onTap(s, () => this.tapUnit(u), { cooldown: 250 });
      this.world.addChild(s);
      this.seeds[u] = s;
    }
    this.update(0);
  }

  private makeCritter() {
    const c = new Critter(CRITTERS[this.critterKind]);
    c.scale.set(CRITTER_SCALE);
    c.hitArea = new Circle(0, BODY_Y, CRITTER_R / CRITTER_SCALE);
    onTap(c, () => this.tapCarrier('fur'), { cooldown: 250 });
    this.critter = this.ctx.track(c);
    const at = this.layout ? this.world.children.indexOf(this.glow) : -1;
    if (at >= 0) this.world.addChildAt(c, at);
    else this.world.addChild(c);
  }

  private buildBoard(l: SeedLayout) {
    const b = new Container();
    const five = this.level === 5;
    const units: readonly Unit[] = five ? ALL_UNITS : UNITS;
    const carriers: readonly Carrier[] = five ? ALL_CARRIERS : CARRIERS;
    const head = l.cell * BOARD_HEAD;
    b.addChild(boardFrame(l.cell, units.length, head));
    for (const t of this.state.trials) {
      const m = boardMark(t.arrived, l.cell, t.carrier === 'stream');
      m.position.set(
        head + carriers.indexOf(t.carrier) * l.cell + l.cell / 2,
        head + units.indexOf(t.unit) * l.cell + l.cell / 2,
      );
      b.addChild(m);
    }
    b.position.set(l.board.x, l.board.y);
    this.world.addChild(b);
    this.boardLayer = b;
  }

  // ----- each frame -----

  update(dt: number) {
    const l = this.layout;
    if (!l) return;
    this.clock += dt;
    const trip = this.shown;
    const t = this.anim.t;
    // The critter: waiting at home, or along its trip.
    const c = this.critter;
    if (c) {
      let x = l.critter.x;
      if (trip?.carrier === 'fur') {
        const end = trip.arrived ? l.dropX : l.critter.x + 170;
        if (t < FUR.hop) x = l.critter.x;
        else if (t < FUR.walk) x = lerp(l.critter.x, end, (t - FUR.hop) / (FUR.walk - FUR.hop));
        else if (t < FUR.drop) x = end;
        else if (t < FUR.exit) x = lerp(end, this.view.w + 160, (t - FUR.drop) / (FUR.exit - FUR.drop));
        else x = lerp(-160, l.critter.x, (t - FUR.exit) / (1 - FUR.exit));
      }
      c.position.set(x, l.critter.y);
    }
    for (const u of this.round.order) {
      const s = this.seeds[u];
      if (!s) continue;
      const p = this.seedAt(u, l);
      const lifted = this.state.chosen.unit === u ? -16 : 0;
      s.position.set(p.x, p.y + lifted);
      // A resting seed is not a target, except level 5's free contrast seed in the meadow tray (choosing it sends it back).
      const at = this.state.place[u];
      const resting = (at === 'tray' || at === 'island') && this.shown?.unit !== u;
      s.eventMode = resting && (this.level !== 5 || this.state.delivered(u)) ? 'none' : 'static';
    }
    const chosen = this.state.chosen.unit && this.seeds[this.state.chosen.unit];
    this.ring.visible = !!chosen;
    if (chosen) this.ring.position.set(chosen.x, chosen.y);
    const carrier = this.state.chosen.carrier;
    if (this.bellows) this.bellows.alpha = carrier && carrier !== 'breeze' ? 0.75 : 1;
    if (c) c.alpha = carrier && carrier !== 'fur' ? 0.8 : 1;
    if (this.wheel) {
      this.wheel.alpha = carrier && carrier !== 'stream' ? 0.75 : 1;
      if (trip?.carrier === 'stream') this.wheel.wheel.rotation = t * Math.PI * 3;
    }
    // The help glow: on the next useful control while one is up (a requested hint, or two stays in a row).
    const target = this.state.glow && !this.busy ? this.state.hintAction() : null;
    const at = target ? this.targetPoint(target) : carrier ? this.carrierPoint(carrier) : null;
    this.glow.visible = !!at;
    if (at) {
      this.glow.position.set(at.x, at.y);
      this.glow.tint = target ? 0xffffff : 0xbfffd0;
      this.glow.alpha = 0.55 + 0.35 * Math.sin(this.clock * 5);
    }
    if (this.basket) {
      this.basket.visible = this.state.arrivedOnce && !this.state.finished;
      this.basket.y = l.basket.y + Math.sin(this.clock * 3) * 6;
    }
  }

  /** Where a seed is drawn right now. */
  private seedAt(u: Unit, l: SeedLayout): Pt {
    const trip = this.shown;
    const c = this.critter;
    const onBack = (): Pt =>
      c ? { x: c.x + BACK.x * CRITTER_SCALE, y: c.y + BACK.y * CRITTER_SCALE } : l.patch[u];
    if (trip && trip.unit === u) {
      const t = this.anim.t;
      if (trip.carrier === 'stream') return tripPoint(l, trip, t);
      if (trip.carrier === 'breeze') {
        if (trip.replay && this.anim.back < 1) {
          const b = ease.inOutSine(this.anim.back);
          return {
            x: lerp(l.inTray[u].x, l.patch[u].x, b),
            y: lerp(l.inTray[u].y, l.patch[u].y, b) - Math.sin(b * Math.PI) * 120,
          };
        }
        return tripPoint(l, trip, ease.inOutSine(t));
      }
      const home = l.patch[u];
      if (t < FUR.hop && this.level !== 2) {
        const k = t / FUR.hop;
        const b = onBack();
        return { x: lerp(home.x, b.x, k), y: lerp(home.y, b.y, k) - Math.sin(k * Math.PI) * 90 };
      }
      if (!trip.arrived) {
        const k = (t - FUR.hop) / (FUR.walk - FUR.hop);
        if (k < 0.35) return onBack();
        const b = onBack();
        const s = (k - 0.35) / 0.65;
        return { x: lerp(b.x, home.x, s), y: lerp(b.y, home.y, s) - Math.sin(Math.min(1, s) * Math.PI) * 50 };
      }
      if (t < FUR.walk) return onBack();
      if (t < FUR.drop) {
        const b = { x: l.dropX + BACK.x * CRITTER_SCALE, y: l.critter.y + BACK.y * CRITTER_SCALE };
        const k = (t - FUR.walk) / (FUR.drop - FUR.walk);
        return { x: lerp(b.x, l.inTray[u].x, k), y: lerp(b.y, l.inTray[u].y, k) };
      }
      return l.inTray[u];
    }
    const at = this.state.place[u];
    if (at === 'island' && l.water) return l.water.inIsland;
    return at === 'tray' ? l.inTray[u] : at === 'fur' ? onBack() : l.patch[u];
  }

  private carrierPoint(c: Carrier): Pt | null {
    const l = this.layout;
    if (!l) return null;
    if (c === 'breeze') return this.bellows ? { x: this.bellows.x, y: this.bellows.y } : null;
    if (c === 'stream') return this.wheel ? { x: this.wheel.x, y: this.wheel.y } : null;
    return this.critter ? { x: this.critter.x, y: this.critter.y + BODY_Y * CRITTER_SCALE } : null;
  }

  private targetPoint(t: Target): Pt | null {
    if ('finish' in t) return this.basket ? { x: this.basket.x, y: this.basket.y } : null;
    if ('carrier' in t) return this.carrierPoint(t.carrier);
    const s = this.seeds[t.unit];
    return s ? { x: s.x, y: s.y } : null;
  }

  private targetObject(t: Target): Container | null {
    if ('finish' in t) return this.basket;
    if ('carrier' in t)
      return t.carrier === 'breeze' ? this.bellows : t.carrier === 'stream' ? this.wheel : this.critter;
    return this.seeds[t.unit] ?? null;
  }

  // ----- taps -----

  private tapUnit(u: Unit) {
    if (this.busy || this.finished) return;
    const s = this.seeds[u];
    if (s) this.bump(s);
    const o = this.state.tapUnit(u);
    // Level 5: the first time a seed is chosen this round, its close-up shows what its coat is like.
    const picked = (o.kind === 'which' && o.ask === 'helper') || o.kind === 'trip';
    const first = picked && this.state.inspect(u);
    if (first) this.closeUp(u);
    if (o.kind === 'name') void this.say(u === 'plume' ? 'seeds.name.plume' : 'seeds.name.burr');
    else if (o.kind === 'which' && first) void this.say(NAME[u]);
    else if (o.kind === 'which') void this.say(o.ask === 'seed' ? 'seeds.which.seed' : 'seeds.which.helper');
    else if (o.kind === 'load') this.loaded();
    else if (o.kind === 'trip') void this.run(o.trip);
    else if (o.kind === 'chose') sfx.pop(5);
    if (o.kind === 'which') sfx.pop(7);
  }

  private tapCarrier(c: Carrier) {
    if (this.busy || this.finished) return;
    if (c === 'breeze' && this.bellows) this.squash(this.bellows);
    if (c === 'fur') this.critter?.poke();
    if (c === 'stream' && this.wheel) this.turn(this.wheel);
    const o = this.state.tapCarrier(c);
    if (o.kind === 'trip') void this.run(o.trip);
    else if (o.kind === 'load-first') void this.say('seeds.load.first');
    else if (o.kind === 'which') {
      sfx.pop(7);
      void this.say(o.ask === 'seed' ? 'seeds.which.seed' : 'seeds.which.helper');
    } else if (o.kind === 'chose') sfx.pop(5);
  }

  private tapFinish() {
    if (this.busy || this.finished) return;
    if (this.state.tapFinish().kind === 'finish') void this.finale();
  }

  /** Level 5: a seed's close-up grows above it for about two and a half seconds and shrinks back; it is never a target. */
  private closeUp(u: Unit) {
    const s = this.seeds[u];
    if (!s) return;
    const bubble = closeUpArt(u);
    bubble.eventMode = 'none';
    const x = Math.max(120, Math.min(this.view.w - 120, s.x));
    bubble.position.set(x, s.y - 190);
    bubble.scale.set(0.2);
    this.world.addChild(bubble);
    const e = this.epoch;
    void this.ctx.tw
      .to(bubble.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack })
      .then(async () => {
        if (bubble.destroyed) return;
        await this.ctx.tw.wait(1.9);
        if (!this.alive || e !== this.epoch || bubble.destroyed) return;
        await this.ctx.tw.to(bubble.scale, { x: 0.2, y: 0.2 }, { duration: 0.3 });
        if (!bubble.destroyed) bubble.destroy({ children: true });
      });
  }

  /** Level 2: the burr hops onto the critter's fur, and a close-up shows its hooks caught in the fur. */
  private loaded() {
    sfx.pop(8);
    const c = this.critter;
    if (!c) return;
    const bubble = new Container();
    bubble.eventMode = 'none';
    const g = new Graphics();
    g.circle(0, 0, 70).fill(0xffffff).stroke({ width: 5, color: 0x2b2b3a, alpha: 0.5 });
    for (let i = 0; i < 12; i++) {
      const x = -55 + i * 10;
      g.moveTo(x, 60)
        .quadraticCurveTo(x + 14, 10, x + 4, -40)
        .stroke({ width: 5, color: c.sw.fill, cap: 'round' });
    }
    bubble.addChild(g);
    const burr = burrArt();
    burr.scale.set(0.9);
    burr.y = -6;
    bubble.addChild(burr);
    bubble.position.set(c.x + 120, c.y - 250);
    bubble.scale.set(0.2);
    this.world.addChild(bubble);
    const e = this.epoch;
    void this.ctx.tw
      .to(bubble.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack })
      .then(async () => {
        if (bubble.destroyed) return;
        await this.ctx.tw.wait(1.4);
        if (!this.alive || e !== this.epoch || bubble.destroyed) return;
        await this.ctx.tw.to(bubble, { alpha: 0 }, { duration: 0.4 });
        if (!bubble.destroyed) bubble.destroy({ children: true });
      });
  }

  // ----- a trip -----

  private async run(trip: Trip) {
    this.busy = true;
    this.cue++;
    this.shown = trip;
    this.anim.t = 0;
    this.anim.back = trip.replay ? 0 : 1;
    const e = this.epoch;
    const ok = () => this.alive && e === this.epoch;
    if (trip.carrier === 'stream') {
      sfx.whoosh();
      await this.ctx.tw.to(this.anim, { t: 1 }, { duration: trip.arrived ? 3.2 : 2.0 });
      if (!ok()) return;
      const { said, held } = this.landed();
      if (held) await said;
      if (!ok()) return;
    } else if (trip.carrier === 'breeze') {
      if (trip.replay) {
        void this.say('seeds.again');
        await this.ctx.tw.to(this.anim, { back: 1 }, { duration: 0.8 });
        if (!ok()) return;
      }
      this.puff();
      sfx.whoosh();
      await this.ctx.tw.to(this.anim, { t: 1 }, { duration: trip.arrived ? 2.2 : 1.4 });
      if (!ok()) return;
      const { said, held } = this.landed();
      if (held) await said;
      if (!ok()) return;
    } else {
      sfx.pop(8);
      await this.ctx.tw.to(this.anim, { t: FUR.drop }, { duration: 2.6 });
      if (!ok()) return;
      const { said, held } = this.landed();
      await this.ctx.tw.to(this.anim, { t: FUR.exit }, { duration: 0.8 });
      if (!ok()) return;
      // A new furry friend strolls in from the left.
      if (this.critter) {
        this.ctx.untrack(this.critter);
        this.critter.destroy({ children: true });
        this.critter = null;
      }
      this.critterKind = FURRY[(FURRY.indexOf(this.critterKind) + 1) % FURRY.length];
      this.makeCritter();
      await this.ctx.tw.to(this.anim, { t: 1 }, { duration: 1.1 });
      if (!ok()) return;
      if (held) await said;
      if (!ok()) return;
    }
    this.shown = null;
    this.busy = false;
    if (this.state.done) void this.finale();
  }

  /**
   * The seed has arrived or stayed: record it, say why, and (at level 1, the first time) bring out the basket. The
   * line is `held` only when a seed stayed (the why her next try builds on) or it is the round's last arrival; any
   * other arrival plays over her next choice (U7 R4).
   */
  private landed(): { said: Promise<unknown>; held: boolean } {
    const first = !this.state.arrivedOnce;
    const t = this.state.land();
    if (!t) return { said: Promise.resolve(), held: false };
    if (this.level === 3 || this.level === 5) this.refreshBoard();
    if (t.arrived) void this.rise();
    const line: LineId = t.arrived
      ? ARRIVED[t.carrier]
      : t.carrier === 'stream'
        ? 'seedfloat.stayed.water'
        : t.carrier === 'breeze'
          ? t.unit === 'corky'
            ? 'seedfloat.stayed.heavy'
            : 'seeds.stayed.breeze'
          : 'seeds.stayed.fur';
    if (!t.arrived) sfx.squish();
    if (this.level === 1 && first && t.arrived) this.finishWaiting = true;
    return { said: this.say(line), held: !t.arrived || this.state.done };
  }

  /** Says level 1's "Tap the basket" once a line has been heard out with nothing said or started after it. */
  private finishAfter(cue: number) {
    if (cue !== this.cue || this.busy) return;
    this.sayFinish();
  }

  private sayFinish() {
    if (!this.alive || this.finished || !this.finishWaiting) return false;
    this.finishWaiting = false;
    void this.ctx.instruct('seeds.finish');
    return true;
  }

  /** The guide was tapped while "Tap the basket" waits behind a line: say it now. */
  sayWaitingAsk() {
    return !this.busy && this.sayFinish();
  }

  private refreshBoard() {
    const l = this.layout;
    if (!l || !this.boardLayer) return;
    const i = this.world.getChildIndex(this.boardLayer);
    this.boardLayer.destroy({ children: true });
    this.buildBoard(l);
    this.world.setChildIndex(this.boardLayer!, i);
  }

  /** A short pentatonic rise on each arrival. */
  private async rise() {
    const e = this.epoch;
    for (const step of [5, 7, 9]) {
      if (!this.alive || e !== this.epoch) return;
      sfx.bell(step);
      await this.ctx.tw.wait(0.14);
    }
  }

  private puff() {
    const b = this.bellows;
    if (!b) return;
    b.puffs.alpha = 1;
    b.puffs.x = 0;
    void this.ctx.tw.to(b.puffs, { alpha: 0, x: 40 }, { duration: 0.7 });
  }

  private squash(b: BellowsArt) {
    void this.ctx.tw.to(b.body.scale, { x: 0.8 }, { duration: 0.1 }).then(() => {
      if (!b.destroyed) void this.ctx.tw.to(b.body.scale, { x: 1 }, { duration: 0.25, ease: ease.outBack });
    });
  }

  /** The water wheel turns a quarter turn on a tap. */
  private turn(k: WheelArt) {
    void this.ctx.tw.to(
      k.wheel,
      { rotation: k.wheel.rotation + Math.PI / 2 },
      { duration: 0.25, ease: ease.outBack },
    );
  }

  private bump(s: Container) {
    void this.ctx.tw.to(s.scale, { x: 1.15, y: 1.15 }, { duration: 0.1 }).then(() => {
      if (!s.destroyed) void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.2 });
    });
  }

  private say(id: LineId) {
    const cue = ++this.cue;
    const said = this.ctx.say(id);
    if (this.finishWaiting) void said.then(() => this.finishAfter(cue));
    return said;
  }

  // ----- help, restart, finish -----

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    if (!this.state.askHint()) return;
    void this.say('seeds.hint');
  }

  /** Start again: every seed back on the patch, the board cleared; hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.epoch++;
    this.cue++;
    this.finishWaiting = false;
    this.ctx.tw.kill(this.anim);
    this.anim.t = 0;
    this.anim.back = 1;
    this.shown = null;
    this.busy = false;
    this.state.restart();
    this.build();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    this.critter?.cheer();
    if (this.level === 3) await this.say('seeds.done');
    if (this.level === 5) await this.say('seedfloat.done');
    await this.ctx.tw.wait(0.8);
    if (this.alive) this.ctx.finish({ misses: 0, hints: this.state.hints });
  }

  // ----- the ghost finger -----

  /** Guided first play: the next helpful touch, without the demonstration's first pairing that does not travel. */
  showMove(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const target = this.state.hintAction();
    const on = target && this.targetObject(target);
    return on ? { tap: { on } } : null;
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const s = this.state;
    // Level 3 first shows a pairing that does not travel: the fluffy seed with the critter.
    if (this.level === 3 && !s.tried('plume', 'fur') && s.place.plume === 'patch' && !s.chosen.carrier) {
      const on = s.chosen.unit === 'plume' ? this.critter : this.seeds.plume;
      if (on && (s.chosen.unit === 'plume' || !s.chosen.unit)) return { tap: { on }, pause: 0.8 };
    }
    // Level 5 first shows the corky seed's close-up, then a pairing that does not travel: the corky seed with the bellows.
    if (this.level === 5 && !s.tried('corky', 'breeze') && s.place.corky === 'patch' && !s.chosen.carrier) {
      const on = s.chosen.unit === 'corky' ? this.bellows : this.seeds.corky;
      if (on) return { tap: { on }, pause: s.chosen.unit === 'corky' ? 2.4 : 0.8 };
    }
    const target = s.hintAction();
    const on = target && this.targetObject(target);
    return on ? { tap: { on }, pause: 0.8 } : null;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => {
  const level = planFor(ctx.level).level;
  return level === 4
    ? new ChangeOneThing(ctx)
    : level === 6
      ? new PlanTrips(ctx)
      : level === 7
        ? new WhyTrips(ctx)
        : new SeedTravelers(ctx);
};
