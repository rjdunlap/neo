import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch, type Swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, newTally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { basketArt, dottedRing, drawTossButton, drawWorld, flowerArt, podArt } from './art';
import { orbitLayout, toScreen, type OrbitLayout } from './layout';
import {
  EDGE_R,
  flight,
  type Flight,
  hintFor,
  judge,
  makeRound,
  type Point,
  pointAt,
  polar,
  type Result,
  type Round as Plan,
  type Toss,
  WORLD_R,
} from './logic';

// The gameplay: a chunk of its own, loaded when a round opens (G3c). Never import ./index from here.

/** Model time per second of play: one circle every five seconds. */
const RATE = (2 * Math.PI) / 5;
/** Each toss's trail colour. */
const COLOR: Record<Toss, Swatch> = {
  soft: swatch.orange,
  middle: swatch.green,
  hard: swatch.purple,
  dip: swatch.pink,
  lowDip: swatch.orange,
  middleDip: swatch.blue,
  highDip: swatch.purple,
  round: swatch.green,
};
type Spoken = Exclude<Result, 'through' | 'limit'>;
/** Free-try lines: one hoop (levels 1–2), or two (level 3, where inside and wide mean of both). */
const SAY: Record<'one' | 'two', Partial<Record<Spoken, LineId>>> = {
  one: {
    landed: 'orbit-garden.landed',
    away: 'orbit-garden.away',
    wide: 'orbit-garden.wide',
    inside: 'orbit-garden.inside',
  },
  two: {
    wide: 'orbit-garden.both-wide',
    inside: 'orbit-garden.both-inside',
    oneWide: 'orbit-garden.one-wide',
    oneInside: 'orbit-garden.one-inside',
  },
};
const START: Record<Plan['level'], LineId> = {
  1: 'orbit-garden.start',
  2: 'orbit-garden.start.2',
  3: 'orbit-garden.start.3',
};
const HINT: Record<Plan['level'], LineId> = {
  1: 'orbit-garden.hint.1',
  2: 'orbit-garden.hint.2',
  3: 'orbit-garden.hint.3',
};

interface Button {
  toss: Toss;
  node: Container;
  face: Graphics;
  glow: Graphics;
}

interface Trail {
  f: Flight;
  /** Model time drawn so far. */
  t: number;
  g: Graphics;
}

type Phase = 'ready' | 'flying' | 'after' | 'cheer' | 'done';

class OrbitGarden implements Game {
  readonly hintLabel = 'Show a hint';
  private readonly root = new Container();
  private readonly ground = new Graphics();
  private readonly hoopBack = new Graphics();
  private readonly faint = new Container();
  private readonly trails = new Container();
  private readonly flowers = new Container();
  private readonly hoopFront = new Graphics();
  private readonly basket = basketArt();
  private readonly pod = podArt();
  private readonly buttons: Button[];
  private readonly plan: Plan;
  private readonly score = newTally();
  private readonly live = new Map<Toss, Trail>();
  private readonly flowerSpots: { at: Point; color: Swatch; g: Graphics }[] = [];
  private L: OrbitLayout;
  private garden = 0;
  private phase: Phase = 'ready';
  private flying: Trail | undefined;
  private lastTrail: Trail | undefined;
  private wait = 0;
  private clock = 0;
  private tried = new Set<Toss>();
  private glowing: Toss | undefined;
  private hintedHere = false;
  private advance = false;

  constructor(private readonly ctx: GameContext) {
    this.plan = makeRound(ctx.level, ctx.rng);
    this.L = orbitLayout(ctx.view, this.plan.tosses.length);
    for (const g of [this.ground, this.hoopBack, this.hoopFront, this.faint, this.trails, this.flowers])
      g.eventMode = 'none';
    this.basket.eventMode = this.pod.eventMode = 'none';
    this.faint.alpha = 0.35;
    this.root.addChild(
      this.ground,
      this.hoopBack,
      this.faint,
      this.trails,
      this.flowers,
      this.basket,
      this.pod,
    );
    this.root.addChild(this.hoopFront);
    this.buttons = this.plan.tosses.map((toss) => {
      const node = new Container();
      const glow = new Graphics();
      const face = new Graphics();
      node.addChild(glow, face);
      const b: Button = { toss, node, face, glow };
      onTap(node, () => this.toss(b), { cooldown: 250 });
      this.root.addChild(node);
      return b;
    });
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct(START[this.plan.level]);
  }

  private get here() {
    return this.plan.gardens[this.garden];
  }

  askForHint() {
    if (this.phase === 'cheer' || this.phase === 'done') return;
    const target = hintFor(this.here);
    if (!this.hintedHere) {
      this.hintedHere = true;
      hinted(this.score);
    }
    this.glowing = target;
    this.drawButtons();
    void this.ctx.say(HINT[this.plan.level]);
  }

  private toss(b: Button) {
    if (this.phase !== 'ready') return;
    this.ctx.pet.poke(true);
    sfx.whoosh();
    this.tried.add(b.toss);
    const old = this.live.get(b.toss);
    old?.g.destroy();
    const trail: Trail = { f: flight(b.toss, this.plan.dir), t: 0, g: new Graphics({ label: b.toss }) };
    this.trails.addChild(trail.g);
    this.live.set(b.toss, trail);
    this.flying = trail;
    this.lastTrail = trail;
    this.phase = 'flying';
    this.pod.alpha = 1;
    this.drawButtons();
  }

  private landedAt(trail: Trail) {
    const at = trail.f.points[trail.f.points.length - 1];
    const color = COLOR[trail.f.toss];
    const g = flowerArt(color);
    this.flowers.addChild(g);
    this.flowerSpots.push({ at, color, g });
    this.placeFlowers();
  }

  private ended(trail: Trail) {
    const result = judge(this.here, trail.f.toss, this.plan.dir);
    this.flying = undefined;
    if (result === 'through') {
      this.phase = 'cheer';
      this.glowing = undefined;
      this.ctx.pet.cheer();
      sfx.marimba(9);
      const top = toScreen(this.L, { x: 0, y: 1 });
      this.ctx.particles.burst(top.x, top.y, {
        colors: [swatch.yellow.fill, COLOR[trail.f.toss].fill],
        count: 18,
      });
      this.wait = 1.2;
      this.advance = false;
      void this.ctx.say('orbit-garden.through').then(() => {
        if (this.ctx.alive) this.advance = true;
      });
      this.drawButtons();
      return;
    }
    if (result === 'landed') {
      this.landedAt(trail);
      sfx.pop(4);
    }
    this.phase = 'after';
    this.wait = 0.7;
    const line = result === 'limit' ? undefined : SAY[this.here.hoops.length > 1 ? 'two' : 'one'][result];
    if (line) void this.ctx.say(line);
  }

  private nextGarden() {
    if (this.garden + 1 >= this.plan.gardens.length) {
      this.phase = 'done';
      this.ctx.finish({ misses: 0, hints: this.score.hints });
      return;
    }
    // Levels 2 and 3 keep this garden's trails, faintly, so the next hoop can be read from them.
    for (const trail of this.live.values()) {
      trail.g.removeFromParent();
      this.faint.addChild(trail.g);
    }
    this.live.clear();
    this.garden++;
    this.tried.clear();
    this.hintedHere = false;
    this.phase = 'ready';
    this.drawHoop();
    this.drawButtons();
    this.placePod({ x: 0, y: 1 });
    void this.ctx.instruct(this.plan.level === 3 ? 'orbit-garden.next.3' : 'orbit-garden.next');
  }

  update(dt: number) {
    this.clock += dt;
    for (const b of this.buttons)
      b.glow.alpha = b.toss === this.glowing ? 0.65 + 0.35 * Math.sin(this.clock * 6) : 0;
    if (this.phase === 'flying' && this.flying) {
      const trail = this.flying;
      trail.t = Math.min(trail.f.duration, trail.t + dt * RATE);
      this.drawTrail(trail);
      this.placePod(pointAt(trail.f, trail.t));
      if (trail.t >= trail.f.duration) this.ended(trail);
      return;
    }
    if (this.phase === 'after') {
      this.wait -= dt;
      const f = this.lastTrail?.f;
      // An away pod drifts on past the edge and fades; a landed one is replaced by its flower.
      if (f?.ending === 'away') {
        const n = f.points.length;
        const a = f.points[n - 2];
        const b = f.points[n - 1];
        const k = (0.7 - this.wait) * 30;
        this.placePod({ x: b.x + (b.x - a.x) * k, y: b.y + (b.y - a.y) * k });
        this.pod.alpha = Math.max(0, this.wait / 0.7);
      } else this.pod.alpha = 0;
      if (this.wait <= 0) {
        this.phase = 'ready';
        this.pod.alpha = 1;
        this.placePod({ x: 0, y: 1 });
        this.drawButtons();
      }
      return;
    }
    if (this.phase === 'cheer') {
      this.wait -= dt;
      if (this.wait <= 0 && this.advance) this.nextGarden();
    }
  }

  private placePod(p: Point) {
    const s = toScreen(this.L, p);
    this.pod.position.set(s.x, s.y);
    this.pod.rotation = this.clock * 4;
  }

  private placeFlowers() {
    for (const f of this.flowerSpots) {
      const s = toScreen(this.L, f.at);
      f.g.position.set(s.x, s.y);
      f.g.scale.set(Math.max(0.8, this.L.scale / 250));
    }
  }

  private drawTrail(trail: Trail, g = trail.g) {
    const { f, t } = trail;
    g.clear();
    const upto = Math.min(f.points.length - 1, Math.ceil(t / ((2 * Math.PI) / 2000)));
    const start = toScreen(this.L, f.points[0]);
    g.moveTo(start.x, start.y);
    for (let i = 4; i < upto; i += 4) {
      const p = toScreen(this.L, f.points[i]);
      g.lineTo(p.x, p.y);
    }
    const end = toScreen(this.L, pointAt(f, t));
    g.lineTo(end.x, end.y);
    g.stroke({ width: 7, color: COLOR[f.toss].fill, cap: 'round', join: 'round', alpha: 0.9 });
  }

  private drawHoop() {
    const back = this.hoopBack.clear();
    const front = this.hoopFront.clear();
    for (const hoop of this.here.hoops) {
      const inner = toScreen(this.L, polar(hoop.theta, hoop.r - hoop.half, this.plan.dir));
      const outer = toScreen(this.L, polar(hoop.theta, hoop.r + hoop.half, this.plan.dir));
      back
        .moveTo(inner.x, inner.y)
        .lineTo(outer.x, outer.y)
        .stroke({ width: 30, color: swatch.yellow.line, cap: 'round' })
        .moveTo(inner.x, inner.y)
        .lineTo(outer.x, outer.y)
        .stroke({ width: 22, color: swatch.yellow.light, cap: 'round' });
      for (const p of [inner, outer])
        front.circle(p.x, p.y, 11).fill(swatch.yellow.fill).stroke({ width: 4, color: ink });
    }
  }

  private drawButtons() {
    const size = this.L.button;
    this.buttons.forEach((b, i) => {
      const pressed = this.flying?.f.toss === b.toss;
      drawTossButton(b.face, size, COLOR[b.toss], i + 1, pressed);
      b.glow.clear();
      b.glow.roundRect(-size / 2 - 12, -size / 2 - 12, size + 24, size + 24, 36).fill(swatch.yellow.light);
      b.node.alpha = this.phase === 'ready' || pressed ? 1 : 0.7;
    });
  }

  resize(view: View) {
    this.L = orbitLayout(view, this.plan.tosses.length);
    const { cx, cy, scale, button } = this.L;
    const g = this.ground.clear();
    dottedRing(g, EDGE_R * scale, swatch.blue.line);
    g.position.set(cx, cy);
    drawWorld(g, WORLD_R * scale);
    const top = toScreen(this.L, { x: 0, y: 1 });
    this.basket.position.set(top.x, top.y + 14);
    this.buttons.forEach((b, i) => {
      b.node.position.set(this.L.buttons[i].x, this.L.buttons[i].y);
      b.node.hitArea = new Rectangle(-button / 2, -button / 2, button, button);
    });
    for (const trail of this.live.values()) this.drawTrail(trail);
    // Faint trails of earlier gardens are always whole.
    for (const g2 of this.faint.children as Graphics[]) {
      const toss = [...this.plan.tosses].find((t) => g2.label === t);
      if (toss) this.drawTrail({ f: flight(toss, this.plan.dir), t: Infinity, g: g2 });
    }
    this.drawHoop();
    this.placeFlowers();
    if (!this.flying) this.placePod({ x: 0, y: 1 });
    this.drawButtons();
  }

  private get target() {
    return this.buttons.find((b) => b.toss === hintFor(this.here));
  }

  /** Guided first play points at the toss that finishes the garden. */
  showMove(): TouchIntent | null {
    if (this.phase !== 'ready') return null;
    const b = this.target;
    return b ? { tap: { on: b.node } } : null;
  }

  /**
   * Level 1 shows all three things a toss can do (soft, then hard, then middle); level 2 tosses the hoop's toss; level 3
   * tosses the first button (never the finisher: a free try) and then the toss through both hoops.
   */
  autotouch(): TouchIntent | null {
    if (this.phase !== 'ready') return null;
    const finisher = hintFor(this.here);
    const order: Toss[] =
      this.plan.level === 1
        ? ['soft', 'hard', 'middle']
        : this.plan.level === 3
          ? [this.plan.tosses[0], finisher]
          : [finisher];
    const next = order.find((t) => !this.tried.has(t)) ?? finisher;
    const b = this.buttons.find((x) => x.toss === next);
    return b ? { tap: { on: b.node }, pause: 0.3 } : null;
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new OrbitGarden(ctx);
