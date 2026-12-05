import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch, type Swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, newTally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  basketArt,
  dottedRing,
  drawNudgeButton,
  drawReadoutPill,
  drawSliderHandle,
  drawSliderTrack,
  drawTossActionButton,
  drawTossButton,
  drawWorld,
  flowerArt,
  podArt,
} from './art';
import {
  NUDGE_BUTTON,
  orbitLayout,
  SLIDER_HANDLE,
  sliderLayout,
  sliderPos,
  speedAtPos,
  TOSS_SIZE,
  toScreen,
  type OrbitLayout,
  type SliderLayout,
} from './layout';
import {
  EDGE_R,
  flight,
  flightSpeed,
  type Flight,
  hintFor,
  hintSpeed,
  judge,
  judgeSpeed,
  makeRound,
  type Point,
  pointAt,
  polar,
  type Result,
  type Round as Plan,
  snapSpeed,
  speedBand,
  type SpeedBand,
  STEPS_PER_CIRCLE,
  type Toss,
  V_START,
  V_STEP,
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
const SLIDER_COLORS: readonly Swatch[] = [swatch.orange, swatch.blue, swatch.purple, swatch.green];
type Spoken = Exclude<Result, 'through' | 'limit'>;
/** Free-try lines: one hoop (levels 1–2, 4), or two (level 3, where inside and wide mean of both). */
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
  4: 'orbit-garden.start.4',
};
const HINT: Record<Plan['level'], LineId> = {
  1: 'orbit-garden.hint.1',
  2: 'orbit-garden.hint.2',
  3: 'orbit-garden.hint.3',
  4: 'orbit-garden.hint.4',
};

interface Button {
  toss: Toss;
  node: Container;
  face: Graphics;
  glow: Graphics;
}

interface Trail {
  f: Flight;
  color: Swatch;
  key: string;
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
  private readonly live4: Trail[] = [];
  private readonly faintTrails: { f: Flight; color: Swatch; g: Graphics }[] = [];
  private readonly flowerSpots: { at: Point; color: Swatch; g: Graphics }[] = [];
  private L: OrbitLayout;
  private sliderL: SliderLayout;
  private speed = V_START;
  private readonly sliderGroup = new Container();
  private readonly trackArt = new Graphics();
  private readonly trackHit = new Container();
  private readonly sliderHandle = new Container();
  private readonly handleFace = new Graphics();
  private dragHandle?: DragHandle;
  private readonly readoutGroup = new Container();
  private readonly readoutBg = new Graphics();
  private readonly readoutText = label(`${V_START.toFixed(2)}  ·  ±0.06 hoop`, 22, ink);
  private readonly minusBtn = new Container();
  private readonly minusFace = new Graphics();
  private readonly plusBtn = new Container();
  private readonly plusFace = new Graphics();
  private readonly tossBtn = new Container();
  private readonly tossFace = new Graphics();
  private readonly tossText = label('Toss', 34, ink);
  private garden = 0;
  private phase: Phase = 'ready';
  private flying: Trail | undefined;
  private lastTrail: Trail | undefined;
  private wait = 0;
  private clock = 0;
  private tried = new Set<Toss>();
  private tried4 = false;
  private glowing: Toss | undefined;
  private hintBand: SpeedBand | undefined;
  private hintedHere = false;
  private advance = false;
  private sliderColorIndex = 0;

  constructor(private readonly ctx: GameContext) {
    this.plan = makeRound(ctx.level, ctx.rng);
    this.L = orbitLayout(ctx.view, this.plan.tosses.length || 3);
    this.sliderL = sliderLayout(ctx.view);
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
      this.hoopFront,
    );
    if (this.plan.level === 4) {
      this.buttons = [];
      this.buildSliderControls();
    } else {
      this.buttons = this.plan.tosses.map((toss) => {
        const node = new Container();
        const glow = new Graphics();
        const face = new Graphics();
        node.addChild(glow, face);
        const b: Button = { toss, node, face, glow };
        onTap(node, () => this.tossButton(b), { cooldown: 250 });
        this.root.addChild(node);
        return b;
      });
    }
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  private buildSliderControls() {
    this.trackArt.eventMode = 'none';
    this.readoutGroup.eventMode = 'none';
    this.readoutGroup.addChild(this.readoutBg, this.readoutText);
    this.sliderHandle.addChild(this.handleFace);
    this.sliderHandle.hitArea = new Rectangle(
      -SLIDER_HANDLE / 2,
      -SLIDER_HANDLE / 2,
      SLIDER_HANDLE,
      SLIDER_HANDLE,
    );
    this.sliderGroup.addChild(this.trackHit, this.trackArt, this.sliderHandle);
    onTap(
      this.trackHit,
      (e) => {
        if (this.phase !== 'ready') return;
        this.setSpeed(speedAtPos(this.sliderL, this.sliderGroup.toLocal(e.global)));
        sfx.tick();
      },
      { cooldown: 60 },
    );
    this.dragHandle = draggable(this.sliderHandle, this.ctx.tw, {
      lift: 0,
      keepGrab: true,
      onPick: () => {
        sfx.tick();
        this.drawControls();
      },
      onMove: (x, y) => {
        const next = speedAtPos(this.sliderL, { x, y });
        const pos = sliderPos(this.sliderL, next);
        this.sliderHandle.position.set(pos.x, pos.y);
        if (next !== this.speed) {
          this.speed = next;
          this.updateReadout();
          sfx.tick();
        }
      },
      onDrop: (x, y) => {
        this.setSpeed(speedAtPos(this.sliderL, { x, y }));
        this.drawControls();
        return true;
      },
    });
    this.minusBtn.addChild(this.minusFace);
    this.plusBtn.addChild(this.plusFace);
    this.tossText.eventMode = 'none';
    this.tossBtn.addChild(this.tossFace, this.tossText);
    onTap(this.minusBtn, () => this.nudge(-V_STEP), { cooldown: 100 });
    onTap(this.plusBtn, () => this.nudge(V_STEP), { cooldown: 100 });
    onTap(this.tossBtn, () => this.tossSpeed(this.speed), { cooldown: 250 });
    this.root.addChild(this.readoutGroup, this.sliderGroup, this.minusBtn, this.plusBtn, this.tossBtn);
  }

  private get viewLayout(): { cx: number; cy: number; scale: number } {
    return this.plan.level === 4 ? this.sliderL : this.L;
  }

  private updateReadout() {
    this.readoutText.text = `${this.speed.toFixed(2)}  ·  ±0.06 hoop`;
  }

  private setSpeed(v: number) {
    this.speed = snapSpeed(v);
    const pos = sliderPos(this.sliderL, this.speed);
    this.sliderHandle.position.set(pos.x, pos.y);
    if (this.dragHandle) this.dragHandle.home = pos;
    this.updateReadout();
  }

  private nudge(delta: number) {
    if (this.phase !== 'ready') return;
    const next = snapSpeed(this.speed + delta);
    if (next === this.speed) return;
    this.setSpeed(next);
    sfx.tick();
  }

  start() {
    void this.ctx.instruct(START[this.plan.level]);
  }

  private get here() {
    return this.plan.gardens[this.garden];
  }

  askForHint() {
    if (this.phase === 'cheer' || this.phase === 'done') return;
    if (!this.hintedHere) {
      this.hintedHere = true;
      hinted(this.score);
    }
    if (this.plan.level === 4) {
      this.hintBand = speedBand(this.here.hoops[0], this.plan.dir);
      this.drawTrack(1);
    } else {
      this.glowing = hintFor(this.here);
      this.drawControls();
    }
    void this.ctx.say(HINT[this.plan.level]);
  }

  private tossButton(b: Button) {
    if (this.phase !== 'ready') return;
    this.ctx.pet.poke(true);
    sfx.whoosh();
    this.tried.add(b.toss);
    const old = this.live.get(b.toss);
    old?.g.destroy();
    const trail: Trail = {
      f: flight(b.toss, this.plan.dir),
      color: COLOR[b.toss],
      key: b.toss,
      t: 0,
      g: new Graphics({ label: b.toss }),
    };
    this.trails.addChild(trail.g);
    this.live.set(b.toss, trail);
    this.flying = trail;
    this.lastTrail = trail;
    this.phase = 'flying';
    this.pod.alpha = 1;
    this.drawControls();
  }

  private tossSpeed(v: number) {
    if (this.phase !== 'ready') return;
    this.ctx.pet.poke(true);
    sfx.whoosh();
    this.tried4 = true;
    const speed = snapSpeed(v);
    const color = SLIDER_COLORS[this.sliderColorIndex++ % SLIDER_COLORS.length];
    if (this.live4.length >= 4) {
      const oldest = this.live4.shift()!;
      oldest.g.destroy();
    }
    for (const prev of this.live4) prev.g.alpha = 0.5;
    const trail: Trail = {
      f: flightSpeed(speed, this.plan.dir),
      color,
      key: String(Math.round(speed * 100)),
      t: 0,
      g: new Graphics({ label: String(Math.round(speed * 100)) }),
    };
    this.trails.addChild(trail.g);
    this.live4.push(trail);
    this.flying = trail;
    this.lastTrail = trail;
    this.phase = 'flying';
    this.pod.alpha = 1;
    if (this.dragHandle) this.dragHandle.enabled = false;
    this.drawControls();
  }

  private landedAt(trail: Trail) {
    const at = trail.f.points[trail.f.points.length - 1];
    const g = flowerArt(trail.color);
    this.flowers.addChild(g);
    this.flowerSpots.push({ at, color: trail.color, g });
    this.placeFlowers();
  }

  private ended(trail: Trail) {
    const result =
      this.plan.level === 4
        ? judgeSpeed(this.here, trail.f.speed, this.plan.dir)
        : judge(this.here, trail.key as Toss, this.plan.dir);
    this.flying = undefined;
    if (result === 'through') {
      this.phase = 'cheer';
      this.glowing = undefined;
      this.hintBand = undefined;
      if (this.plan.level === 4) this.drawTrack();
      this.ctx.pet.cheer();
      sfx.marimba(9);
      const top = toScreen(this.viewLayout, { x: 0, y: 1 });
      this.ctx.particles.burst(top.x, top.y, {
        colors: [swatch.yellow.fill, trail.color.fill],
        count: 18,
      });
      this.wait = 1.2;
      this.advance = false;
      void this.ctx.say('orbit-garden.through').then(() => {
        if (this.ctx.alive) this.advance = true;
      });
      this.drawControls();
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
    if (this.plan.level === 4) {
      // Move only the winning trail to `faint` (0.35 alpha) and clear older non-winning trails.
      const winner = this.lastTrail;
      for (const trail of this.live4) {
        if (trail === winner) {
          trail.g.removeFromParent();
          trail.g.alpha = 1;
          this.faint.addChild(trail.g);
          this.faintTrails.push({ f: trail.f, color: trail.color, g: trail.g });
        } else {
          trail.g.destroy();
        }
      }
      this.live4.length = 0;
    } else {
      // Levels 2 and 3 keep this garden's trails, faintly, so the next hoop can be read from them.
      for (const trail of this.live.values()) {
        trail.g.removeFromParent();
        this.faint.addChild(trail.g);
        this.faintTrails.push({ f: trail.f, color: trail.color, g: trail.g });
      }
      this.live.clear();
    }
    this.garden++;
    this.tried.clear();
    this.hintedHere = false;
    this.hintBand = undefined;
    this.glowing = undefined;
    this.phase = 'ready';
    if (this.dragHandle) this.dragHandle.enabled = true;
    this.drawHoop();
    if (this.plan.level === 4) this.drawTrack();
    this.drawControls();
    this.placePod({ x: 0, y: 1 });
    const nextLine: LineId =
      this.plan.level === 4
        ? 'orbit-garden.next.4'
        : this.plan.level === 3
          ? 'orbit-garden.next.3'
          : 'orbit-garden.next';
    void this.ctx.instruct(nextLine);
  }

  update(dt: number) {
    this.clock += dt;
    for (const b of this.buttons)
      b.glow.alpha = b.toss === this.glowing ? 0.65 + 0.35 * Math.sin(this.clock * 6) : 0;
    if (this.plan.level === 4 && this.hintBand) {
      this.drawTrack(0.5 + 0.5 * Math.sin(this.clock * 6));
    }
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
        if (this.dragHandle) this.dragHandle.enabled = true;
        this.drawControls();
      }
      return;
    }
    if (this.phase === 'cheer') {
      this.wait -= dt;
      if (this.wait <= 0 && this.advance) this.nextGarden();
    }
  }

  private placePod(p: Point) {
    const s = toScreen(this.viewLayout, p);
    this.pod.position.set(s.x, s.y);
    this.pod.rotation = this.clock * 4;
  }

  private placeFlowers() {
    const scale = this.viewLayout.scale;
    for (const f of this.flowerSpots) {
      const s = toScreen(this.viewLayout, f.at);
      f.g.position.set(s.x, s.y);
      f.g.scale.set(Math.max(0.8, scale / 250));
    }
  }

  private drawTrail(trail: { f: Flight; color: Swatch; t: number; g: Graphics }) {
    const { f, color, t, g } = trail;
    g.clear();
    const upto = Math.min(f.points.length - 1, Math.ceil(t / ((2 * Math.PI) / STEPS_PER_CIRCLE)));
    const start = toScreen(this.viewLayout, f.points[0]);
    g.moveTo(start.x, start.y);
    for (let i = 4; i < upto; i += 4) {
      const p = toScreen(this.viewLayout, f.points[i]);
      g.lineTo(p.x, p.y);
    }
    const end = toScreen(this.viewLayout, pointAt(f, t));
    g.lineTo(end.x, end.y);
    g.stroke({ width: 7, color: color.fill, cap: 'round', join: 'round', alpha: 0.9 });
  }

  private drawHoop() {
    const back = this.hoopBack.clear();
    const front = this.hoopFront.clear();
    for (const hoop of this.here.hoops) {
      const inner = toScreen(this.viewLayout, polar(hoop.theta, hoop.r - hoop.half, this.plan.dir));
      const outer = toScreen(this.viewLayout, polar(hoop.theta, hoop.r + hoop.half, this.plan.dir));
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

  private drawTrack(glow = 1) {
    const hint = this.hintBand
      ? {
          a: sliderPos(this.sliderL, this.hintBand.min),
          b: sliderPos(this.sliderL, this.hintBand.max),
          glow,
        }
      : undefined;
    drawSliderTrack(this.trackArt, this.sliderL.track.a, this.sliderL.track.b, hint);
  }

  private drawControls() {
    if (this.plan.level === 4) {
      const active = this.phase === 'ready';
      const dragging = !!this.dragHandle?.dragging;
      const flying = this.phase === 'flying';
      drawSliderHandle(this.handleFace, SLIDER_HANDLE, dragging);
      drawNudgeButton(this.minusFace, NUDGE_BUTTON, 'minus', false);
      drawNudgeButton(this.plusFace, NUDGE_BUTTON, 'plus', false);
      drawTossActionButton(this.tossFace, TOSS_SIZE.w, TOSS_SIZE.h, flying);
      this.sliderHandle.alpha = active || dragging ? 1 : 0.7;
      this.minusBtn.alpha = active ? 1 : 0.7;
      this.plusBtn.alpha = active ? 1 : 0.7;
      this.tossBtn.alpha = active || flying ? 1 : 0.7;
      return;
    }
    const size = this.L.button;
    this.buttons.forEach((b, i) => {
      const pressed = this.flying?.key === b.toss;
      drawTossButton(b.face, size, COLOR[b.toss], i + 1, pressed);
      b.glow.clear();
      b.glow.roundRect(-size / 2 - 12, -size / 2 - 12, size + 24, size + 24, 36).fill(swatch.yellow.light);
      b.node.alpha = this.phase === 'ready' || pressed ? 1 : 0.7;
    });
  }

  resize(view: View) {
    this.L = orbitLayout(view, this.plan.tosses.length || 3);
    this.sliderL = sliderLayout(view);
    const { cx, cy, scale } = this.viewLayout;
    const g = this.ground.clear();
    dottedRing(g, EDGE_R * scale, swatch.blue.line);
    g.position.set(cx, cy);
    drawWorld(g, WORLD_R * scale);
    const top = toScreen(this.viewLayout, { x: 0, y: 1 });
    this.basket.position.set(top.x, top.y + 14);
    if (this.plan.level === 4) {
      const L = this.sliderL;
      const { a, b } = L.track;
      const x0 = Math.min(a.x, b.x) - SLIDER_HANDLE / 2;
      const y0 = Math.min(a.y, b.y) - SLIDER_HANDLE / 2;
      const x1 = Math.max(a.x, b.x) + SLIDER_HANDLE / 2;
      const y1 = Math.max(a.y, b.y) + SLIDER_HANDLE / 2;
      this.trackHit.hitArea = new Rectangle(x0, y0, x1 - x0, y1 - y0);
      this.drawTrack();
      this.setSpeed(this.speed);
      this.readoutGroup.position.set(L.readout.x, L.readout.y);
      drawReadoutPill(this.readoutBg, 244, 38);
      this.minusBtn.position.set(L.minus.x, L.minus.y);
      this.minusBtn.hitArea = new Rectangle(-NUDGE_BUTTON / 2, -NUDGE_BUTTON / 2, NUDGE_BUTTON, NUDGE_BUTTON);
      this.plusBtn.position.set(L.plus.x, L.plus.y);
      this.plusBtn.hitArea = new Rectangle(-NUDGE_BUTTON / 2, -NUDGE_BUTTON / 2, NUDGE_BUTTON, NUDGE_BUTTON);
      this.tossBtn.position.set(L.toss.x, L.toss.y);
      this.tossBtn.hitArea = new Rectangle(-TOSS_SIZE.w / 2, -TOSS_SIZE.h / 2, TOSS_SIZE.w, TOSS_SIZE.h);
      for (const trail of this.live4) this.drawTrail(trail);
    } else {
      const button = this.L.button;
      this.buttons.forEach((b, i) => {
        b.node.position.set(this.L.buttons[i].x, this.L.buttons[i].y);
        b.node.hitArea = new Rectangle(-button / 2, -button / 2, button, button);
      });
      for (const trail of this.live.values()) this.drawTrail(trail);
    }
    // Faint trails of earlier gardens are always whole.
    for (const trail of this.faintTrails) this.drawTrail({ ...trail, t: Infinity });
    this.drawHoop();
    this.placeFlowers();
    if (!this.flying) this.placePod({ x: 0, y: 1 });
    this.drawControls();
  }

  private get target() {
    return this.buttons.find((b) => b.toss === hintFor(this.here));
  }

  /** Guided first play points at the toss that finishes the garden (or moves slider + taps Toss on level 4). */
  showMove(): TouchIntent | null {
    if (this.phase !== 'ready') return null;
    if (this.plan.level === 4) {
      const band = speedBand(this.here.hoops[0], this.plan.dir);
      if (band.speeds.includes(this.speed)) return { tap: { on: this.tossBtn } };
      const p = sliderPos(this.sliderL, hintSpeed(this.here));
      return { drag: { on: this.sliderHandle }, to: { on: this.sliderGroup, x: p.x, y: p.y }, lift: 0 };
    }
    const b = this.target;
    return b ? { tap: { on: b.node } } : null;
  }

  /**
   * Level 1 shows all three things a toss can do (soft, then hard, then middle); level 2 tosses the hoop's toss; level 3
   * tosses the first button (never the finisher: a free try) and then the toss through both hoops; level 4 tries V_START
   * once on garden 0, then slides/nudges into the passing band and taps Toss.
   */
  autotouch(): TouchIntent | null {
    if (this.phase !== 'ready') return null;
    if (this.plan.level === 4) {
      if (this.garden === 0 && !this.tried4) return { tap: { on: this.tossBtn }, pause: 0.3 };
      const band = speedBand(this.here.hoops[0], this.plan.dir);
      if (band.speeds.includes(this.speed)) return { tap: { on: this.tossBtn }, pause: 0.3 };
      const target = hintSpeed(this.here);
      if (Math.abs(this.speed - target) <= 0.05) {
        return { tap: { on: this.speed < target ? this.plusBtn : this.minusBtn }, pause: 0.2 };
      }
      const p = sliderPos(this.sliderL, target);
      return {
        drag: { on: this.sliderHandle },
        to: { on: this.sliderGroup, x: p.x, y: p.y },
        lift: 0,
        pause: 0.3,
      };
    }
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
    this.dragHandle?.destroy();
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new OrbitGarden(ctx);
