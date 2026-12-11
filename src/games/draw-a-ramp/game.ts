import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap, palmOnGlass } from '../../engine/input';
import type { View } from '../../engine/view';
import { HINT_AFTER, hinted, newTally, type Tally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  BOARD_H,
  BOARD_W,
  BUTTON_SIZE,
  FLOOR,
  HANDLE_R,
  PATH_STEP,
  makeRound,
  marblesOf,
  nextHintStroke,
  planFor,
  rampLayout,
  sampleStroke,
  simulateAll,
  solves,
  tipAngleAt,
  tipEnd,
  tipRun,
  tipped,
  type Point,
  type Puzzle,
  type RampPlan,
  type RunResult,
  type Segment,
  type Stroke,
} from './logic';
import { marbleArt, balloonArt, rampLine } from './common';

const INSTRUCT: Record<number, LineId> = {
  1: 'draw-a-ramp.instruct-1',
  2: 'draw-a-ramp.instruct-2',
  3: 'draw-a-ramp.instruct-3',
  4: 'draw-a-ramp.instruct-4',
  5: 'draw-a-ramp.instruct-5',
  6: 'draw-a-ramp.instruct-6',
};
/** How fast level 6's handle eases to a working angle on its own, in degrees a second. */
const EASE_SPEED = 45;
/** Level 4's marbles in rolling order; levels 1–3 roll one red marble. */
const TWO: ColorName[] = ['orange', 'blue'];
const MISSED: Record<string, LineId> = {
  orange: 'draw-a-ramp.missed-orange',
  blue: 'draw-a-ramp.missed-blue',
};
const RAMP_COLORS: ColorName[] = ['red', 'blue', 'green'];
const BUTTONS = ['go', 'undo', 'clear', 'hint'] as const;
type ButtonKind = (typeof BUTTONS)[number];

/** Level 6's handle: a big round knob on the plank's free end, 120 units across. */
function handleArt(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 4, HANDLE_R)
      .fill(swatch.orange.line)
      .circle(0, 0, HANDLE_R)
      .fill(swatch.orange.fill)
      .stroke({ width: 5, color: swatch.orange.line })
      .circle(0, 0, HANDLE_R - 22)
      .fill(swatch.yellow.fill)
      .poly([-12, -8, 0, -26, 12, -8])
      .fill(swatch.orange.line)
      .poly([-12, 8, 0, 26, 12, 8])
      .fill(swatch.orange.line),
  );
  c.hitArea = new Rectangle(-HANDLE_R, -HANDLE_R, HANDLE_R * 2, HANDLE_R * 2);
  return c;
}

/** A wooden capsule: the same shape the solver collides with. */
function plank(g: Graphics, s: Segment) {
  g.moveTo(s.ax, s.ay)
    .lineTo(s.bx, s.by)
    .stroke({ width: s.r * 2 + 4, color: wood.line, cap: 'round' });
  g.moveTo(s.ax, s.ay)
    .lineTo(s.bx, s.by)
    .stroke({ width: s.r * 2 - 2, color: wood.fill, cap: 'round' });
}

function buttonArt(kind: ButtonKind): Container {
  const { w, h } = BUTTON_SIZE[kind];
  const color: ColorName = kind === 'go' ? 'green' : kind === 'hint' ? 'yellow' : 'blue';
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2 + 5, w, h, 24)
    .fill(swatch[color].line)
    .roundRect(-w / 2, -h / 2, w, h, 24)
    .fill(swatch[color].fill)
    .stroke({ width: 4, color: swatch[color].line });
  const icon = new Graphics();
  if (kind === 'go') icon.poly([-16, -24, 28, 0, -16, 24]).fill(0xffffff);
  else if (kind === 'undo') {
    icon
      .moveTo(14, 18)
      .quadraticCurveTo(30, -18, -8, -16)
      .stroke({ width: 9, color: 0xffffff, cap: 'round' });
    icon.poly([-6, -34, -30, -14, -4, 0]).fill(0xffffff);
  } else if (kind === 'clear') {
    icon
      .moveTo(-18, -18)
      .lineTo(18, 18)
      .moveTo(18, -18)
      .lineTo(-18, 18)
      .stroke({ width: 10, color: 0xffffff, cap: 'round' });
  } else {
    icon
      .circle(0, -8, 20)
      .fill(0xffffff)
      .roundRect(-10, 12, 20, 12, 4)
      .fill(swatch.yellow.line)
      .moveTo(-6, -8)
      .lineTo(0, 0)
      .lineTo(6, -8)
      .stroke({ width: 3, color: swatch.yellow.line });
  }
  c.addChild(g, icon);
  c.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
  return c;
}

class Round implements Game {
  private readonly root = new Container();
  private readonly sky = new Graphics();
  private readonly board = new Container();
  private readonly boardBg = new Graphics();
  private readonly fixedG = new Graphics();
  private readonly trailG = new Graphics();
  private readonly rampsG = new Graphics();
  private readonly liveG = new Graphics();
  private readonly hintG = new Graphics();
  private readonly input = new Graphics();
  /** One marble and balloon per marble the level rolls, in rolling order. */
  private readonly colors: ColorName[];
  private readonly marbles: Container[];
  private readonly balloons: Container[];
  private readonly buttons = {} as Record<ButtonKind, Container>;
  /** Level 6: the plank's handle, its drag, the plank's angle and the angle the handle is easing to on its own. */
  private readonly handle = handleArt();
  private readonly handleDrag: DragHandle | null = null;
  private tilt = 0;
  private easeTo: number | null = null;

  private readonly plan: RampPlan;
  private readonly tipMode: boolean;
  private readonly puzzles: Puzzle[];
  private index = 0;
  private strokes: Stroke[] = [];
  private history: Stroke[][] = [];
  private raw: Point[] = [];
  private grab: number | null = null;
  /** A run in progress: every marble's result, the one rolling now and how far along it is. */
  private run: { results: RunResult[]; which: number; t: number; played: Set<number> } | null = null;
  private fails = 0;
  private hintShown = false;
  private hintStroke: Stroke | null = null;
  private clock = 0;
  private busy = false;
  private done = false;
  private readonly tally: Tally = newTally();

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.puzzles = makeRound(this.plan, ctx.rng);
    const two = marblesOf(this.puzzles[0]).length > 1;
    this.colors = two ? TWO : ['red'];
    this.marbles = this.colors.map((c) => marbleArt(c));
    this.balloons = this.colors.map((c) => balloonArt(two ? c : undefined));
    this.board.addChild(
      this.boardBg,
      this.fixedG,
      this.trailG,
      this.rampsG,
      this.hintG,
      this.liveG,
      ...this.balloons,
      ...this.marbles,
      this.input,
    );
    this.tipMode = this.plan.mode === 'tip';
    if (this.tipMode) {
      // No drawing: the board takes no strokes, Undo and Clear go, and the handle is the one thing to move.
      this.board.addChild(this.handle);
      this.handleDrag = draggable(this.handle, ctx.tw, {
        keepGrab: true,
        lift: 0,
        onPick: () => {
          if (this.run) this.stopRun();
          this.easeTo = null;
          sfx.tick();
        },
        onMove: (x, y) => this.setTilt(tipAngleAt(this.puzzle.tip!, { x, y })),
        onDrop: (x, y) => {
          this.setTilt(tipAngleAt(this.puzzle.tip!, { x, y }));
          return true;
        },
      });
    }
    this.root.addChild(this.sky, this.board);
    for (const k of BUTTONS) {
      const b = buttonArt(k);
      this.buttons[k] = b;
      this.root.addChild(b);
    }
    ctx.stage.addChild(this.root);
    this.buttons.undo.visible = this.buttons.clear.visible = !this.tipMode;
    this.input.eventMode = this.tipMode ? 'none' : 'static';
    this.input.hitArea = new Rectangle(0, 0, BOARD_W, BOARD_H);
    this.input.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.input.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    this.input.on('pointerup', (e: FederatedPointerEvent) => this.up(e.pointerId));
    this.input.on('pointerupoutside', (e: FederatedPointerEvent) => this.up(e.pointerId));
    this.input.on('pointercancel', () => this.cancelStroke());
    ctx.listen(window, 'pointerup', (e) => this.up(e.pointerId));
    ctx.listen(window, 'pointercancel', () => this.cancelStroke());
    onTap(this.buttons.go, () => this.go(), { cooldown: 250 });
    onTap(this.buttons.undo, () => this.undo(), { cooldown: 200 });
    onTap(this.buttons.clear, () => this.clear(), { cooldown: 200 });
    onTap(this.buttons.hint, () => this.askForHint(), { cooldown: 300 });
    this.resize(ctx.view);
  }

  private get puzzle(): Puzzle {
    return this.puzzles[this.index];
  }

  start() {
    this.setupPuzzle();
    void this.ctx.instruct(INSTRUCT[this.plan.id] ?? INSTRUCT[1]);
  }

  // ---- Drawing ----

  private local(e: FederatedPointerEvent): Point {
    return this.board.toLocal(e.global);
  }

  private down(e: FederatedPointerEvent) {
    if (this.grab !== null || this.run || this.busy || this.done || palmOnGlass()) return;
    this.grab = e.pointerId;
    const p = this.local(e);
    this.raw = [p];
    this.clearHint();
    sfx.brush();
    this.drawLive();
  }

  private move(e: FederatedPointerEvent) {
    if (this.grab !== e.pointerId) return;
    const p = this.local(e);
    // Leaving the board ends the stroke, like lifting the finger.
    if (p.x < 0 || p.y < 0 || p.x > BOARD_W || p.y > BOARD_H) return this.up(e.pointerId);
    this.raw.push(p);
    this.drawLive();
  }

  private up(id: number) {
    if (this.grab === null || this.grab !== id) return;
    this.grab = null;
    const s = sampleStroke(this.raw, this.puzzle);
    this.raw = [];
    this.liveG.clear();
    if (!s) {
      void this.ctx.say('draw-a-ramp.drag-line');
      return;
    }
    if (this.strokes.length >= this.plan.maxStrokes) {
      if (this.plan.maxStrokes === 1) {
        this.history.push(this.strokes);
        this.strokes = [s];
      } else {
        void this.ctx.say('draw-a-ramp.full');
        this.pulse(this.buttons.undo);
        this.pulse(this.buttons.clear);
        return;
      }
    } else {
      this.history.push(this.strokes);
      this.strokes = [...this.strokes, s];
    }
    this.drawRamps();
    if (solves(this.puzzle, this.strokes)) {
      this.pulse(this.buttons.go);
      void this.ctx.say('draw-a-ramp.ready-go');
    }
  }

  private cancelStroke() {
    this.grab = null;
    this.raw = [];
    this.liveG.clear();
  }

  private pulse(b: Container) {
    b.scale.set(1.12);
    void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.3 });
  }

  private drawLive() {
    const g = this.liveG.clear();
    const p = this.raw[0];
    if (!p) return;
    g.circle(p.x, p.y, 12).fill({ color: swatch[RAMP_COLORS[this.strokes.length % 3]].fill, alpha: 0.9 });
    rampLine(g, this.raw, RAMP_COLORS[this.strokes.length % 3], 0.8);
  }

  /** Redraws her ramps after any change; a changed design brings back every balloon a run popped. */
  private drawRamps() {
    const g = this.rampsG.clear();
    this.strokes.forEach((s, i) => rampLine(g, s, RAMP_COLORS[i % 3]));
    this.resetMarbles();
  }

  /** Every marble back on its shelf and every balloon up, ready for a fresh run of the design. */
  private resetMarbles() {
    const p = this.tipMode ? tipped(this.puzzle, this.tilt) : this.puzzle;
    marblesOf(p).forEach((m, i) => {
      this.marbles[i].position.set(m.start.x, m.start.y);
      this.marbles[i].visible = true;
      this.balloons[i].visible = true;
    });
  }

  // ---- Level 6's plank ----

  /** Tips the plank to an angle: the plank, the marble on it and the handle on its end follow. */
  private setTilt(deg: number) {
    // A soft click every 5 degrees, like a ratchet, so the tipping is heard without a click per degree.
    if (Math.round(deg / 5) !== Math.round(this.tilt / 5)) sfx.tick();
    this.tilt = deg;
    this.drawPlank();
  }

  private drawPlank() {
    const tip = this.puzzle.tip;
    if (!tip) return;
    const end = tipEnd(tip, this.tilt);
    const g = this.rampsG.clear();
    plank(g, { ax: tip.pivot.x, ay: tip.pivot.y, bx: end.x, by: end.y, r: 8 });
    g.circle(tip.pivot.x, tip.pivot.y, 9).fill(wood.line);
    // The handle rides the plank's end, even mid-drag, so the finger feels the plank turn on its pin.
    this.handle.position.set(end.x, end.y);
    if (this.handleDrag) this.handleDrag.home = { x: end.x, y: end.y };
    if (!this.run) this.resetMarbles();
  }

  /** The handle eases to the reference angle on its own: after two missed runs, or on Hint. Counted once as a hint. */
  private easeHandle() {
    const tip = this.puzzle.tip;
    if (!tip) return;
    if (!this.hintShown) {
      this.hintShown = true;
      hinted(this.tally);
    }
    this.easeTo = tip.ref;
    void this.ctx.say('draw-a-ramp.tip-hint');
  }

  // ---- Buttons ----

  private undo() {
    if (this.busy || this.done) return;
    if (this.run) this.stopRun();
    const prev = this.history.pop();
    if (!prev) return;
    this.strokes = prev;
    this.drawRamps();
    this.clearHint();
    sfx.pop(3);
  }

  private clear() {
    if (this.busy || this.done) return;
    if (this.run) this.stopRun();
    if (!this.strokes.length) return;
    this.history.push(this.strokes);
    this.strokes = [];
    this.drawRamps();
    this.clearHint();
    sfx.pop(2);
  }

  /** The pause sheet's hint and the Hint button: a dashed ramp that works, counted once per puzzle. */
  askForHint() {
    if (this.busy || this.done || this.run) return;
    if (this.tipMode) {
      if (tipRun(this.puzzle, this.tilt).hit) {
        void this.ctx.say('draw-a-ramp.ready-go');
        this.pulse(this.buttons.go);
      } else this.easeHandle();
      return;
    }
    const h = nextHintStroke(this.puzzle, this.strokes);
    if (!h && solves(this.puzzle, this.strokes)) {
      void this.ctx.say('draw-a-ramp.ready-go');
      this.pulse(this.buttons.go);
      return;
    }
    if (!h) {
      // Every dashed ramp is drawn, but an extra ramp of hers is in the way: point at Undo and Clear, not at Go.
      void this.ctx.say('draw-a-ramp.blocked');
      this.pulse(this.buttons.undo);
      this.pulse(this.buttons.clear);
      return;
    }
    this.showHint(h);
  }

  private showHint(h: Stroke) {
    if (!this.hintShown) {
      this.hintShown = true;
      hinted(this.tally);
    }
    this.hintStroke = h;
    this.hintAlpha = 0;
    void this.ctx.say('draw-a-ramp.hint');
  }

  private hintAlpha = 0;

  private clearHint() {
    this.hintStroke = null;
    this.hintG.clear();
  }

  private drawHint() {
    const g = this.hintG.clear();
    const h = this.hintStroke;
    if (!h) return;
    const pulse = 0.55 + 0.35 * Math.sin(this.clock * 5);
    const alpha = Math.min(1, this.hintAlpha) * pulse;
    let carry = 0;
    for (let i = 1; i < h.length; i++) {
      const a = h[i - 1];
      const b = h[i];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      for (let at = carry; at < d; at += 22) {
        const x0 = a.x + ((b.x - a.x) * at) / d;
        const y0 = a.y + ((b.y - a.y) * at) / d;
        const e = Math.min(d, at + 12);
        g.moveTo(x0, y0).lineTo(a.x + ((b.x - a.x) * e) / d, a.y + ((b.y - a.y) * e) / d);
      }
      carry = 0;
    }
    g.stroke({ width: 8, color: swatch.purple.fill, alpha, cap: 'round' });
  }

  // ---- Runs ----

  private go() {
    if (this.busy || this.done) return;
    if (this.run) return;
    if (this.tipMode) {
      if (this.handleDrag?.dragging) return;
      this.easeTo = null;
      sfx.pop(4);
      this.trailG.clear();
      this.resetMarbles();
      this.run = { results: [tipRun(this.puzzle, this.tilt)], which: 0, t: 0, played: new Set() };
      return;
    }
    if (!this.strokes.length) {
      void this.ctx.say('draw-a-ramp.draw-first');
      this.pulse(this.buttons.go);
      return;
    }
    this.clearHint();
    sfx.pop(4);
    this.trailG.clear();
    this.resetMarbles();
    this.run = { results: simulateAll(this.puzzle, this.strokes), which: 0, t: 0, played: new Set() };
  }

  private stopRun() {
    this.run = null;
    this.resetMarbles();
    this.trailG.clear();
  }

  private at(i: number, frac: number, path: Point[]): Point {
    const a = path[Math.min(i, path.length - 1)];
    const b = path[Math.min(i + 1, path.length - 1)];
    return { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
  }

  private stepRun(dt: number) {
    const r = this.run;
    if (!r) return;
    r.t += dt;
    const res = r.results[r.which];
    const f = r.t / PATH_STEP;
    const i = Math.floor(f);
    const p = this.at(i, f - i, res.path);
    this.marbles[r.which].position.set(p.x, p.y);
    const fixedCount = this.puzzle.fixed.length;
    res.firstTouch.forEach((touch, k) => {
      if (k < fixedCount || touch < 0 || touch > i || r.played.has(k)) return;
      r.played.add(k);
      sfx.marimba(r.played.size - 1 + 2);
    });
    if (i < res.path.length - 1) return;
    if (res.hit) this.popBalloon(r.which);
    // The next marble rolls only once this one has finished and, if it missed, hopped back to its shelf: they never meet.
    if (r.which + 1 < r.results.length) {
      const m = marblesOf(this.puzzle)[r.which];
      if (!res.hit) this.marbles[r.which].position.set(m.start.x, m.start.y);
      r.which++;
      r.t = 0;
      r.played = new Set();
      return;
    }
    this.endRun(r.results);
  }

  private popBalloon(i: number) {
    const g = marblesOf(this.puzzle)[i].goal;
    sfx.pop(9);
    sfx.sparkle();
    this.ctx.particles.burst(this.board.x + g.x, this.board.y + g.y, {
      colors: [swatch.yellow.fill, swatch.orange.fill, swatch.pink.fill, swatch.blue.fill],
      count: 30,
    });
    this.balloons[i].visible = false;
    this.marbles[i].visible = false;
  }

  private endRun(results: RunResult[]) {
    this.run = null;
    if (results.every((r) => r.hit)) {
      void this.solved();
      return;
    }
    const missed = results.flatMap((r, i) => (r.hit ? [] : [i]));
    for (const i of missed) this.drawTrail(results[i].path, results.length > 1 ? this.colors[i] : null);
    sfx.boing();
    this.fails++;
    if (this.tipMode) {
      // Any tip down pops the balloon, so a miss means the plank was flat or tipped up: the marble sat or rolled back.
      void this.ctx.say('draw-a-ramp.tip-down');
      // The art inside the handle pulses, so the drag's own lift-and-settle scale is left alone.
      this.pulse(this.handle.children[0] as Container);
      void this.ctx.tw.wait(0.6).then(() => {
        if (!this.ctx.alive || this.run || this.busy) return;
        this.resetMarbles();
        if (this.fails >= HINT_AFTER && !this.hintShown) this.easeHandle();
      });
      return;
    }
    // One marble of two missed: name it. Otherwise say why the (first) missed marble missed.
    const first = missed[0];
    const res = results[first];
    const hitFixed = res.firstTouch.slice(0, this.puzzle.fixed.length).some((t, k) => k !== first && t >= 0);
    void this.ctx.say(
      missed.length === 1 && results.length > 1
        ? MISSED[this.colors[first]]
        : res.reason === 'stalled' || (this.plan.mode === 'climb' && res.reason === 'timeout')
          ? this.plan.mode === 'climb'
            ? 'draw-a-ramp.too-high'
            : 'draw-a-ramp.stalled'
          : hitFixed
            ? 'draw-a-ramp.blocked'
            : 'draw-a-ramp.short',
    );
    // A missed marble hops back to its shelf (an earlier one already has); a popped balloon stays popped until she
    // changes the ramps. A missed run is a free experiment, never a miss.
    void this.ctx.tw.wait(0.5).then(() => {
      if (!this.ctx.alive || this.run || this.busy) return;
      const marbles = marblesOf(this.puzzle);
      for (const i of missed) this.marbles[i].position.set(marbles[i].start.x, marbles[i].start.y);
    });
    if (this.fails >= HINT_AFTER && !this.hintShown) {
      const h = nextHintStroke(this.puzzle, this.strokes);
      if (h)
        void this.ctx.tw.wait(1.4).then(() => this.ctx.alive && !this.run && !this.busy && this.showHint(h));
    }
  }

  /** A missed marble's dotted trail, in its own colour when two marbles roll. */
  private drawTrail(path: Point[], color: ColorName | null) {
    const g = this.trailG;
    path.forEach((p, i) => {
      if (i % 3 !== 0) return;
      if (color) g.circle(p.x, p.y, 5).fill({ color: swatch[color].line, alpha: 0.5 });
      else g.circle(p.x, p.y, 4).fill({ color: ink, alpha: 0.28 });
    });
  }

  /** Every balloon popped during the run (`popBalloon`); celebrate and move on. */
  private async solved() {
    this.busy = true;
    // The handle rests through the celebration: tipping it now would bring the popped balloon back.
    if (this.handleDrag) this.handleDrag.enabled = false;
    this.trailG.clear();
    void this.ctx.say(this.marbles.length > 1 ? 'draw-a-ramp.both' : 'draw-a-ramp.pop');
    await this.ctx.tw.wait(1.6);
    if (!this.ctx.alive) return;
    if (this.index + 1 >= this.puzzles.length) {
      this.done = true;
      sfx.bell(4);
      void this.ctx.say('draw-a-ramp.done');
      await this.ctx.tw.wait(1.2);
      if (this.ctx.alive) this.ctx.finish({ misses: 0, hints: this.tally.hints });
      return;
    }
    this.index++;
    this.setupPuzzle();
    void this.ctx.instruct(INSTRUCT[this.plan.id] ?? INSTRUCT[1]);
  }

  private setupPuzzle() {
    const p = this.puzzle;
    this.strokes = [];
    this.history = [];
    this.fails = 0;
    this.hintShown = false;
    this.busy = false;
    this.run = null;
    this.clearHint();
    this.trailG.clear();
    this.rampsG.clear();
    this.tilt = 0;
    this.easeTo = null;
    if (this.handleDrag) this.handleDrag.enabled = true;
    const f = this.fixedG.clear();
    p.fixed.forEach((s) => plank(f, s));
    if (p.tip) this.drawPlank();
    marblesOf(p).forEach((m, i) => this.balloons[i].position.set(m.goal.x, m.goal.y));
    this.resetMarbles();
  }

  // ---- Frame and layout ----

  update(dt: number) {
    this.clock += dt;
    marblesOf(this.puzzle).forEach(
      (m, i) => (this.balloons[i].y = m.goal.y + Math.sin(this.clock * 2 + i) * 4),
    );
    this.stepRun(dt);
    if (this.easeTo !== null && !this.run && !this.handleDrag?.dragging) {
      const step = EASE_SPEED * dt;
      const d = this.easeTo - this.tilt;
      if (Math.abs(d) <= step) {
        this.tilt = this.easeTo;
        this.easeTo = null;
        this.pulse(this.buttons.go);
      } else this.tilt += Math.sign(d) * step;
      this.drawPlank();
    }
    if (this.hintStroke) {
      this.hintAlpha += dt * 2.5;
      this.drawHint();
    }
  }

  resize(view: View) {
    const l = rampLayout(view);
    this.board.position.set(l.board.x, l.board.y);
    this.sky.clear().rect(0, 0, view.w, view.h).fill(swatch.blue.light);
    this.boardBg
      .clear()
      .roundRect(-8, -8, BOARD_W + 16, BOARD_H + 16, 28)
      .fill(swatch.white.fill)
      .stroke({ width: 5, color: wood.line })
      .roundRect(0, 0, BOARD_W, BOARD_H, 22)
      .fill(swatch.teal.light)
      .roundRect(0, FLOOR, BOARD_W, BOARD_H - FLOOR, 12)
      .fill(swatch.green.fill);
    for (const k of BUTTONS) this.buttons[k].position.set(l[k].x, l[k].y);
  }

  // ---- The ghost finger ----

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.run || this.busy || this.done || this.grab !== null) return null;
    const p = this.puzzle;
    const spot = (q: Point) => ({ on: this.board, x: q.x, y: q.y });
    if (p.tip) {
      if (this.easeTo !== null || this.handleDrag?.dragging) return null;
      if (tipRun(p, this.tilt).hit) return { tap: { on: this.buttons.go, x: 0, y: 0 } };
      // The touch goes to the handle itself, then carries it to the plank's working angle.
      return { drag: { on: this.handle, x: 0, y: 0 }, to: spot(tipEnd(p.tip, p.tip.ref)), lift: 0 };
    }
    const next = nextHintStroke(p, this.strokes);
    if (!next) {
      if (!this.strokes.length) return null;
      // An extra ramp blocks the dashed ones: clear the board instead of pressing Go again and again.
      const on = solves(p, this.strokes) ? this.buttons.go : this.buttons.clear;
      return { tap: { on, x: 0, y: 0 } };
    }
    if (this.strokes.length >= this.plan.maxStrokes) return { tap: { on: this.buttons.clear, x: 0, y: 0 } };
    return {
      trace: spot(next[0]),
      via: next.slice(1).map(spot),
      receiver: this.input,
      pause: 0.4,
    };
  }

  destroy() {
    this.handleDrag?.destroy();
    this.grab = null;
    this.run = null;
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
