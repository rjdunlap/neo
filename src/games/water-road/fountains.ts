/**
 * Water Road level 8, The fountains first: inside the town's tank, three outlets (the public fountains, the baths and
 * the houses) sit at heights 1–5 she raises or lowers with arrows under each. Two water marks are drawn on the wall: the
 * dry day's and the full day's. Open the spring: the water rises to the dry mark (only the fountains may run), then to
 * the full mark (every outlet must run). Anything else is one miss, named by the first problem the water shows.
 * Rules: ./logic.ts; layout: ./layout.ts; definition: docs/definitions/water-road-6-8.md (level 8).
 */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrowButtonArt, groundArt, openButtonArt, SKY, STONE, WATER } from './art';
import { ARROW, centre, fountainLayout, fountainY, type FountainLayout, type Rect } from './layout';
import {
  fountainPlan,
  fountainProblem,
  fountainsHint,
  fountainStart,
  MAX_OUTLET,
  nextFountainDay,
  openFountains,
  OUTLETS,
  pressOutlet,
  runsAt,
  Tally,
  waterBotMove,
  type FountainMiss,
  type FountainPlan,
  type FountainState,
  type Outlet,
} from './logic';

const PIPE = { fill: 0x9aa3ab, line: 0x5f666d };
const DRY = { fill: 0xf2a65a, line: 0xc77a2e };
const FULL = { fill: 0x3d9fd6, line: 0x2a74a3 };
/** The tank's wall rises one step above the top outlet. */
const TANK_STEPS = MAX_OUTLET + 1;

function label(text: string, size: number, color: number = ink): Text {
  const t = new Text({
    text,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: color,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}

/** The outlet's picture under the tank: a public fountain, a bath house's tub, or a little house. */
function outletArt(which: Outlet, x: number, y: number): Graphics {
  const g = new Graphics();
  if (which === 'fountains') {
    g.roundRect(x - 34, y + 2, 68, 22, 8)
      .fill(STONE[1].fill)
      .stroke({ width: 4, color: STONE[1].line });
    g.roundRect(x - 7, y - 22, 14, 26, 4)
      .fill(STONE[0].fill)
      .stroke({ width: 4, color: STONE[0].line });
    g.circle(x, y - 24, 9)
      .fill(STONE[0].fill)
      .stroke({ width: 4, color: STONE[0].line });
  } else if (which === 'baths') {
    g.moveTo(x - 38, y - 8)
      .lineTo(x + 38, y - 8)
      .bezierCurveTo(x + 36, y + 20, x + 20, y + 24, x, y + 24)
      .bezierCurveTo(x - 20, y + 24, x - 36, y + 20, x - 38, y - 8)
      .closePath()
      .fill(0xf4efe6)
      .stroke({ width: 4, color: 0x9a8f7d });
    g.roundRect(x - 30, y + 20, 8, 8, 3).fill(0x9a8f7d);
    g.roundRect(x + 22, y + 20, 8, 8, 3).fill(0x9a8f7d);
  } else {
    g.rect(x - 28, y - 6, 56, 32)
      .fill(0xf6d7a7)
      .stroke({ width: 4, color: 0xc79a5c });
    g.moveTo(x - 36, y - 4)
      .lineTo(x, y - 30)
      .lineTo(x + 36, y - 4)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line });
    g.roundRect(x - 8, y + 8, 16, 18, 3).fill(0xc79a5c);
  }
  g.eventMode = 'none';
  return g;
}

export class Fountains implements Game {
  readonly plan: FountainPlan;
  readonly level = 8;
  fs: FountainState;
  readonly tallies = new Tally();
  busy = false;
  finished = false;
  private alive = true;
  private epoch = 0;
  private clock = 0;
  private view: View;
  private relayout = false;
  layoutNow: FountainLayout | null = null;
  private readonly stepSeconds: number;
  private readonly reduce: boolean;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  /** The outlets' holes and pipes: redrawn as she moves them. */
  private readonly outletLayer = new Container();
  private readonly water = new Graphics();
  private readonly glow = new Graphics();
  /** The water's height in the tank (steps, fractional) while the spring is open. */
  private readonly flow = { level: 0 };
  /** Which outlets ran when they should not have, or stayed dry: ringed while she looks. */
  private bad: Outlet[] = [];
  /** Which outlets were running last frame, for the plink as each one starts. */
  private running = new Set<Outlet>();

  /** Each outlet's up and down arrows (fountains, baths, houses), and Open. */
  arrowNodes: Record<Outlet, { up: Container; down: Container }> | null = null;
  openNode: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = fountainPlan(ctx.rng);
    this.fs = fountainStart(this.plan);
    this.reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.stepSeconds = ctx.demo || this.reduce ? 0.15 : 0.45;
    this.backdrop = new Backdrop(
      {
        sky: [SKY.top, SKY.bottom],
        hills: [0xe9d3b0, 0xdcc097, 0xcfae84],
        horizon: 0.4,
        clouds: 2,
        sun: false,
        seed: 431,
      },
      ctx.view,
    );
    for (const g of [this.water, this.glow]) g.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  get tally() {
    return { misses: this.tallies.misses, hints: this.tallies.hints };
  }

  private get day() {
    return this.plan.days[this.fs.day];
  }

  private started = false;

  start() {
    this.started = true;
    this.build();
    void this.ctx.instruct('wr8.instruct').then(() => this.ctx.say('wr8.history'));
  }

  destroy() {
    this.alive = false;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    // Before start there is nothing to rebuild; after a view too small for the tank, the next resize tries again.
    if (!this.started) return;
    if (this.busy || this.finished) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  private live(epoch: number) {
    return this.alive && epoch === this.epoch && !this.finished;
  }

  // ——— Building ———

  private build() {
    this.epoch++;
    this.relayout = false;
    this.arrowNodes = null;
    this.openNode = null;
    for (const g of [this.outletLayer, this.water, this.glow]) g.removeFromParent();
    for (const c of this.outletLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    this.water.clear();
    if (this.finished) return;
    const l = fountainLayout(this.view);
    this.layoutNow = l;
    if (!l) return;
    const v = this.view;
    this.board.addChild(groundArt(v.w, l.floor, v.h));
    this.board.addChild(this.tankArt(l));
    this.board.addChild(this.outletLayer);
    this.board.addChild(this.marksArt(l));
    l.columns.forEach((x, i) => this.board.addChild(outletArt(OUTLETS[i], x, l.floor + 42)));
    // The water over the holes and pipes, so a running pipe shows the water in it and the spray over its picture.
    this.board.addChild(this.water);
    this.redrawOutlets();
    const nodes = {} as Record<Outlet, { up: Container; down: Container }>;
    OUTLETS.forEach((o, i) => {
      nodes[o] = {
        up: this.button(l.arrows[i].up, arrowButtonArt(ARROW.w, ARROW.h, 1), () => this.tapArrow(o, 1)),
        down: this.button(l.arrows[i].down, arrowButtonArt(ARROW.w, ARROW.h, -1), () => this.tapArrow(o, -1)),
      };
    });
    this.arrowNodes = nodes;
    this.openNode = this.button(l.open, openButtonArt(l.open.w, l.open.h), () => this.open());
    this.board.addChild(this.glow);
  }

  /** The stone tank on the ground, its back wall, the channel pouring in at the top left, and the steps up its side. */
  private tankArt(l: FountainLayout): Container {
    const c = new Container();
    const g = new Graphics();
    const left = l.cx - l.tankW / 2;
    const top = fountainY(l, TANK_STEPS);
    // The aqueduct's last stretch, coming in over the rim.
    g.roundRect(left - 70, top - 34, 120, 28, 8)
      .fill(STONE[2].fill)
      .stroke({ width: 4, color: STONE[2].line });
    g.rect(left - 18, top - 30, 40, 18).fill({ color: WATER.fill, alpha: 0.9 });
    g.roundRect(left - 14, top - 14, l.tankW + 28, l.floor - top + 28, 18)
      .fill(STONE[1].fill)
      .stroke({ width: 5, color: STONE[1].line });
    g.roundRect(left + 4, top, l.tankW - 8, l.floor - top, 10).fill(0xece4d6);
    for (let h = 1; h <= MAX_OUTLET; h++) {
      const y = fountainY(l, h);
      g.moveTo(left + 4, y).lineTo(left + 22, y);
    }
    g.stroke({ width: 3, color: 0xb3a892 });
    c.addChild(g);
    for (let h = 1; h <= MAX_OUTLET; h++) {
      const t = label(String(h), 20, 0x8a7f6a);
      t.position.set(left + 34, fountainY(l, h));
      c.addChild(t);
    }
    c.eventMode = 'none';
    return c;
  }

  /** The day's two water marks, dashed across the wall, each named just outside the tank. */
  private marksArt(l: FountainLayout): Container {
    const c = new Container();
    const g = new Graphics();
    const left = l.cx - l.tankW / 2 + 4;
    const right = l.cx + l.tankW / 2 - 4;
    const marks = [
      { h: this.day.dry, color: DRY, text: 'Dry day' },
      { h: this.day.full, color: FULL, text: 'Full day' },
    ];
    for (const m of marks) {
      const y = fountainY(l, m.h);
      for (let x = left + 44; x < right; x += 26) g.moveTo(x, y).lineTo(Math.min(right, x + 14), y);
      g.stroke({ width: 5, color: m.color.line, cap: 'round' });
      const t = label(m.text, 22, m.color.line);
      t.position.set(Math.min(this.view.w - 60, right + 72), y);
      c.addChild(t);
    }
    c.addChildAt(g, 0);
    c.eventMode = 'none';
    return c;
  }

  /** Where an outlet's hole sits: its height's line runs across the hole's top, so water at that height covers it. */
  private holeY(h: number) {
    return fountainY(this.layoutNow!, h - 0.4);
  }

  /** Each outlet's pipe from its hole down through the floor to its picture, and the hole itself with its number. */
  private redrawOutlets() {
    const l = this.layoutNow;
    if (!l) return;
    for (const c of this.outletLayer.removeChildren()) c.destroy({ children: true });
    const g = new Graphics();
    OUTLETS.forEach((o, i) => {
      const x = l.columns[i];
      const y = this.holeY(this.fs.outlets[o]);
      g.roundRect(x - 13, y, 26, l.floor + 18 - y, 8)
        .fill(PIPE.fill)
        .stroke({ width: 4, color: PIPE.line });
    });
    OUTLETS.forEach((o, i) => {
      const x = l.columns[i];
      const y = this.holeY(this.fs.outlets[o]);
      g.circle(x, y, 19).fill(STONE[0].fill).stroke({ width: 4, color: STONE[0].line });
      g.circle(x, y, 11).fill(0x4a4f55);
    });
    g.eventMode = 'none';
    this.outletLayer.addChild(g);
  }

  private button(r: Rect, art: Container, fn: () => void): Container {
    const node = new Container();
    node.position.copyFrom(centre(r));
    node.addChild(art);
    node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
    onTap(
      node,
      () => {
        if (this.busy) return;
        this.dip(node);
        fn();
      },
      { cooldown: 200 },
    );
    this.board.addChild(node);
    return node;
  }

  /** Touch-down feedback: the button presses in for a moment. */
  private dip(node: Container) {
    if (this.ctx.tw.busy(node.scale)) return;
    void this.ctx.tw.to(node.scale, { x: 0.92, y: 0.92 }, { duration: 0.06 }).then(() => {
      // The tank may have been rebuilt under her finger (a quick arrival): nothing left to spring back.
      if (!node.destroyed)
        void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.16, ease: ease.outBack });
    });
  }

  // ——— Play ———

  tapArrow(outlet: Outlet, dir: 1 | -1) {
    if (this.finished || this.busy) return;
    const { state, bumped } = pressOutlet(this.fs, outlet, dir);
    if (bumped) {
      sfx.knock();
      return;
    }
    this.fs = state;
    this.bad = [];
    sfx.pluck(Math.min(9, state.outlets[outlet] + 2), 0.25);
    this.redrawOutlets();
  }

  open() {
    if (this.finished || this.busy) return;
    void this.openSpring();
  }

  /** The water rises (or falls) to a height, a step at a time. */
  private async fillTo(level: number, epoch: number): Promise<boolean> {
    if (this.reduce) this.flow.level = level;
    else
      await this.ctx.tw.to(
        this.flow,
        { level },
        { duration: this.stepSeconds * Math.max(1, Math.abs(level - this.flow.level)), ease: ease.inOutSine },
      );
    return this.live(epoch);
  }

  private async pause(seconds: number, epoch: number): Promise<boolean> {
    // Held even with reduced motion: the water stands at the mark so she sees which outlets run.
    await this.ctx.tw.to({ t: 0 }, { t: 1 }, { duration: seconds });
    return this.live(epoch);
  }

  /** The outlets to ring for a problem: those that ran on the dry day, dry fountains, or those above the full mark. */
  private culprits(problem: FountainMiss): Outlet[] {
    const o = this.fs.outlets;
    const { dry, full } = this.day;
    if (problem === 'bath') return (['baths', 'houses'] as const).filter((k) => runsAt(o[k], dry));
    if (problem === 'fountain') return ['fountains'];
    return (['baths', 'houses'] as const).filter((k) => !runsAt(o[k], full));
  }

  private async openSpring() {
    const s = this.fs;
    const day = this.day;
    const o = openFountains(this.plan, s);
    const epoch = this.epoch;
    this.busy = true;
    this.bad = [];
    this.flow.level = 0;
    this.running.clear();
    sfx.splash();
    void this.ctx.say('wr8.dry');
    if (!(await this.fillTo(day.dry, epoch))) return;
    if (!(await this.pause(0.7, epoch))) return;
    const dryProblem = fountainProblem({ dry: day.dry, full: MAX_OUTLET + 1 }, s.outlets);
    if (!dryProblem || dryProblem === 'full') {
      void this.ctx.say('wr8.full');
      if (!(await this.fillTo(day.full, epoch))) return;
      if (!(await this.pause(0.7, epoch))) return;
    }
    if (o.event === 'pass') {
      this.fs = o.state;
      const l = this.layoutNow;
      const at = l ? { x: l.columns[0], y: l.floor + 20 } : { x: 0, y: 0 };
      sfx.splash();
      this.ctx.particles.burst(at.x, at.y, {
        colors: [WATER.fill, WATER.light, 0xffffff],
        count: 16,
        speed: [40, 120],
      });
      await this.ctx.say('wr8.pass');
      if (!this.live(epoch)) return;
      if (s.day + 1 < this.plan.days.length) {
        this.tallies.next();
        this.fs = nextFountainDay(this.plan, this.fs);
        this.flow.level = 0;
        this.running.clear();
        this.busy = false;
        this.build();
        void this.ctx.say('wr8.next');
        return;
      }
      this.celebrate(at);
      return;
    }
    // A miss: the outlets at fault are ringed, the pet names the first problem, and the tank drains.
    this.bad = this.culprits(o.problem!);
    sfx.boing();
    this.tallies.miss();
    await this.ctx.say(
      o.problem === 'bath'
        ? 'wr8.miss.bath'
        : o.problem === 'fountain'
          ? 'wr8.miss.fountain'
          : 'wr8.miss.full',
    );
    if (!this.live(epoch)) return;
    // The water stands a moment longer with the outlet ringed, even when the line was quick.
    if (!(await this.pause(0.8, epoch))) return;
    if (!(await this.fillTo(0, epoch))) return;
    this.running.clear();
    this.busy = false;
    if (this.tallies.glowing) void this.ctx.say('wr8.glow');
    if (this.relayout) this.build();
  }

  private celebrate(at: { x: number; y: number }) {
    if (this.finished) return;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    this.ctx.particles.burst(at.x, at.y, { colors: [swatch.yellow.fill, WATER.fill, 0xffffff], count: 18 });
    const result = this.tally;
    void this.ctx.say('wr.fountain').then(() => {
      if (!this.alive || this.finished) return;
      this.finished = true;
      this.ctx.finish(result);
    });
  }

  hintLabel = 'Help';

  /** The pet's Help: the glowing outlet arrow, counted once per day; free when the outlets are already right. */
  askForHint() {
    if (this.finished || this.busy) return;
    if (!fountainsHint(this.plan, this.fs)) {
      void this.ctx.say('wr.open');
      return;
    }
    this.tallies.help();
    void this.ctx.say('wr8.glow');
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    this.drawWater();
    this.glow.clear();
    const l = this.layoutNow;
    if (this.finished || !l) return;
    for (const o of this.bad) {
      const i = OUTLETS.indexOf(o);
      this.glow
        .circle(l.columns[i], this.holeY(this.fs.outlets[o]), 30 + 3 * Math.sin(this.clock * 8))
        .stroke({ width: 6, color: swatch.red.fill });
    }
    if (this.busy || !this.tallies.glowing || this.fs.done || !this.arrowNodes) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const ring = (rect: Rect) =>
      this.glow
        .roundRect(rect.x - 10 * r, rect.y - 10 * r, rect.w + 20 * r, rect.h + 20 * r, 26)
        .stroke({ width: 8, color: swatch.yellow.fill });
    const hint = fountainsHint(this.plan, this.fs);
    if (!hint) ring(l.open);
    else {
      const a = l.arrows[OUTLETS.indexOf(hint.outlet)];
      ring(hint.dir === 1 ? a.up : a.down);
    }
  }

  /** The water in the tank up to its level, water inside each running outlet's pipe, and drops over its picture. */
  private drawWater() {
    const g = this.water;
    g.clear();
    const l = this.layoutNow;
    if (!l || this.flow.level <= 0) return;
    const left = l.cx - l.tankW / 2 + 4;
    const y = fountainY(l, this.flow.level);
    g.rect(left, y, l.tankW - 8, l.floor - y).fill({ color: WATER.fill, alpha: 0.55 });
    g.moveTo(left, y)
      .lineTo(left + l.tankW - 8, y)
      .stroke({ width: 4, color: WATER.deep, alpha: 0.8 });
    OUTLETS.forEach((o, i) => {
      const h = this.fs.outlets[o];
      const runs = runsAt(h, this.flow.level);
      if (runs && !this.running.has(o)) {
        this.running.add(o);
        sfx.marimba(i * 2, 0.3);
      }
      if (!runs) return;
      const x = l.columns[i];
      const hy = this.holeY(h);
      g.roundRect(x - 7, hy, 14, l.floor + 14 - hy, 6).fill(WATER.deep);
      for (let k = 0; k < 3; k++) {
        const t = (this.clock * 1.6 + k / 3) % 1;
        g.circle(x - 22 + 22 * k, l.floor + 16 - 30 * Math.sin(Math.PI * t), 7)
          .fill(WATER.fill)
          .stroke({ width: 3, color: WATER.deep });
      }
    });
  }

  /** The ghost finger: the glowing outlet's arrow until fountains come first, then Open. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow || !this.arrowNodes) return null;
    const move = waterBotMove(this.plan, this.fs);
    if (!move || 'drag' in move) return null;
    if (move.tap === 'open') return this.openNode ? { tap: { on: this.openNode }, pause: 1 } : null;
    if (move.tap !== 'outlet') return null;
    const a = this.arrowNodes[move.outlet];
    return { tap: { on: move.dir === 1 ? a.up : a.down }, pause: 0.45 };
  }
}
