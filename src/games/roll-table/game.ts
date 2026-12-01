import { Circle, Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap, palmOnGlass } from '../../engine/input';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  GRAB_R,
  HINT_SIZE,
  LAUNCH,
  MAX_PULL,
  MIN_PULL,
  PIN_DOWN,
  PIT_Y,
  POCKETS,
  POCKET_R,
  RING_R,
  ROLL_CAP,
  STEP,
  TABLE_H,
  TABLE_W,
  clampShot,
  direction,
  endRoll,
  finished,
  hintShot,
  makeRound,
  planFor,
  ring,
  shoot,
  startTable,
  step,
  stillRolling,
  tableLayout,
  type Body,
  type Feedback,
  type Plan,
  type Shot,
  type Table,
  type TableEvent,
} from './logic';
import { bodyArt } from './common';

const INSTRUCT: Record<number, LineId> = {
  1: 'roll-table.instruct-1',
  2: 'roll-table.instruct-2',
  3: 'roll-table.instruct-3',
};
const FEEDBACK: Record<NonNullable<Feedback>, LineId> = {
  left: 'roll-table.left',
  right: 'roll-table.right',
  softer: 'roll-table.softer',
  harder: 'roll-table.harder',
  'other-side': 'roll-table.other-side',
  'pull-more': 'roll-table.pull-more',
};
const FELT = [swatch.yellow.light, swatch.blue.light, swatch.green.fill] as const;
/** The aim line's fixed length: it shows direction only, never how far. */
const AIM_LEN = 120;
/** The most fixed steps run in one frame. */
const MAX_STEPS = 12;
/** A still table is shown this long before the next roll is set up, so she sees what fell. */
const REST_TIME = 0.7;
/** Rolls in a row with no progress before the ghost shows by itself (once a round). */
const QUIET_ROLLS = 3;

function hintButton(): Container {
  const s = HINT_SIZE;
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-s / 2, -s / 2 + 5, s, s, 26)
      .fill(swatch.yellow.line)
      .roundRect(-s / 2, -s / 2, s, s, 26)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line }),
    new Graphics()
      .circle(0, -10, 24)
      .fill(0xffffff)
      .roundRect(-12, 14, 24, 14, 4)
      .fill(swatch.yellow.line)
      .moveTo(-7, -10)
      .lineTo(0, 0)
      .lineTo(7, -10)
      .stroke({ width: 3, color: swatch.yellow.line }),
  );
  c.hitArea = new Rectangle(-s / 2, -s / 2, s, s);
  return c;
}

interface Shown {
  node: Container;
  body: Body;
}

class RollTable implements Game {
  private readonly root = new Container();
  private readonly back: Backdrop;
  /** Everything in table units; turned a quarter when the screen is sideways. */
  private readonly table = new Container();
  private readonly felt = new Graphics();
  private readonly marks = new Graphics();
  private readonly trail = new Graphics();
  private readonly ghost = new Graphics();
  private readonly pullArt = new Graphics();
  private readonly bodies = new Container();
  private readonly input = new Container();
  private readonly strip = new Container();
  private readonly stripIcons: Container[] = [];
  private readonly stripGlow = new Graphics();
  private readonly hint = hintButton();
  private readonly plan: Plan;
  private readonly t: Table;
  private shown = new Map<number, Shown>();
  private grab: number | null = null;
  /** The current pull, in table units, while a finger holds the ball. */
  private pull: Shot | null = null;
  private acc = 0;
  private clock = 0;
  /** Seconds the table has been still after a roll, before the next one is set up; -1 when not waiting. */
  private resting = -1;
  private trailPoints: { x: number; y: number }[] = [];
  private stepsInRoll = 0;
  private quiet = 0;
  private autoHinted = false;
  private hints = 0;
  private ghostShot: Shot | null = null;
  private ghostPending = false;
  /** Rolls made so far, and the hint shot for the table after the last one. */
  private rolls = 0;
  private cached: { roll: number; shot: Shot | null } | null = null;
  private glow = 0;
  private finishing = false;
  private dead = false;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.t = startTable(makeRound(this.plan, ctx.rng));
    this.back = ctx.track(
      new Backdrop(
        {
          sky: [0xfde9c8, 0xfff6e0],
          hills: [0xe8cfa8, 0xd9b98c, 0xc9a577],
          horizon: 0.55,
          clouds: 1,
          sun: false,
          seed: 307,
        },
        ctx.view,
      ),
    );
    this.back.eventMode = 'none';
    for (const g of [this.felt, this.marks, this.trail, this.ghost, this.pullArt, this.bodies, this.strip])
      g.eventMode = 'none';
    // The ball's grab circle takes the press; the pull is followed anywhere on screen after that.
    this.input.eventMode = 'static';
    this.input.hitArea = new Circle(LAUNCH.x, LAUNCH.y, GRAB_R);
    this.input.cursor = 'grab';
    this.input.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.input.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    this.input.on('pointerup', (e: FederatedPointerEvent) => this.up(e.pointerId));
    this.input.on('pointerupoutside', (e: FederatedPointerEvent) => this.up(e.pointerId));
    this.input.on('pointercancel', () => this.cancel());
    ctx.listen(window, 'pointerup', (e) => this.up(e.pointerId));
    ctx.listen(window, 'pointercancel', () => this.cancel());
    ctx.listen(window, 'blur', () => this.cancel());
    onTap(this.hint, () => this.askForHint(), { cooldown: 300 });
    this.table.addChild(this.felt, this.marks, this.trail, this.ghost, this.bodies, this.pullArt, this.input);
    this.buildStrip();
    this.root.addChild(this.back, this.strip, this.table, this.hint);
    ctx.stage.addChild(this.root);
    this.drawFelt();
    this.drawMarks();
    this.sync();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct(INSTRUCT[this.plan.level] ?? INSTRUCT[1]);
  }

  // ---- Drawing ----

  private drawFelt() {
    const g = this.felt.clear();
    const felt = FELT[this.plan.level - 1];
    // The wooden rim and soft bumpers, then the felt.
    g.roundRect(-22, -22, TABLE_W + 44, TABLE_H + 44, 30)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    g.rect(0, 0, TABLE_W, TABLE_H).fill(felt);
    g.rect(0, 0, 8, TABLE_H).fill({ color: wood.light, alpha: 0.9 });
    g.rect(TABLE_W - 8, 0, 8, TABLE_H).fill({ color: wood.light, alpha: 0.9 });
    if (this.plan.level === 1) {
      // The soft pit at the far end, and lane boards.
      g.rect(0, 0, TABLE_W, PIT_Y).fill({ color: ink, alpha: 0.25 });
      for (let x = 50; x < TABLE_W; x += 50)
        g.rect(x - 1, PIT_Y, 2, TABLE_H - PIT_Y).fill({ color: wood.line, alpha: 0.15 });
    } else g.rect(0, 0, TABLE_W, 8).fill({ color: wood.light, alpha: 0.9 });
    g.rect(0, TABLE_H - 8, TABLE_W, 8).fill({ color: wood.light, alpha: 0.9 });
    if (this.plan.level === 3)
      for (const p of POCKETS)
        g.circle(p.x, p.y, POCKET_R * 0.78)
          .fill(ink)
          .stroke({ width: 4, color: wood.line });
    // The launch spot.
    g.circle(LAUNCH.x, LAUNCH.y, 30).stroke({ width: 4, color: 0xffffff, alpha: 0.7 });
  }

  /** The ring (level 2), redrawn when the stone moves on to the next one. */
  private drawMarks() {
    const g = this.marks.clear();
    const c = ring(this.t);
    if (this.plan.level !== 2 || !c) return;
    g.circle(c.x, c.y, RING_R)
      .fill({ color: swatch.red.light, alpha: 0.6 })
      .stroke({ width: 6, color: swatch.red.fill });
    g.circle(c.x, c.y, RING_R * 0.55).fill({ color: 0xffffff, alpha: 0.8 });
    g.circle(c.x, c.y, RING_R * 0.2).fill({ color: swatch.blue.fill, alpha: 0.8 });
  }

  private buildStrip() {
    for (let k = 0; k < this.plan.goal; k++) {
      const kind = this.plan.level === 1 ? 'pin' : this.plan.level === 2 ? 'stone' : 'target';
      const icon = bodyArt(kind, k);
      icon.scale.set(this.plan.level === 1 ? 1.8 : 1.2);
      this.stripIcons.push(icon);
      this.strip.addChild(icon);
    }
    // The card goes behind the pictures.
    this.strip.addChildAt(this.stripGlow, 0);
    this.fillStrip();
  }

  private fillStrip() {
    this.stripIcons.forEach((icon, k) => (icon.alpha = k < this.t.done ? 1 : 0.3));
  }

  /** Make the drawn bodies match the table. */
  private sync() {
    const alive = new Set<number>();
    for (const b of this.t.bodies) {
      alive.add(b.id);
      let s = this.shown.get(b.id);
      if (!s) {
        s = { node: bodyArt(b.kind, this.t.stage), body: b };
        this.bodies.addChild(s.node);
        this.shown.set(b.id, s);
      }
      s.body = b;
      s.node.visible = !b.gone;
      s.node.position.set(b.x, b.y);
    }
    for (const [id, s] of this.shown) {
      if (alive.has(id)) continue;
      s.node.destroy({ children: true });
      this.shown.delete(id);
    }
    // The launch body shows pulled back while she holds it.
    const l = this.shown.get(this.t.launch);
    if (l && this.pull) {
      const d = direction(this.pull.angle);
      const back = Math.min(this.pull.pull, MAX_PULL) * 0.18;
      l.node.position.set(LAUNCH.x - d.x * back, LAUNCH.y - d.y * back);
    }
  }

  private drawPull() {
    const g = this.pullArt.clear();
    if (!this.pull || this.pull.pull < MIN_PULL) return;
    this.drawShot(g, this.pull, 1);
  }

  /** A pull: the stretchy band behind the ball and the short aim line ahead of it. */
  private drawShot(g: Graphics, s: Shot, alpha: number) {
    const d = direction(s.angle);
    const fx = LAUNCH.x - d.x * s.pull;
    const fy = LAUNCH.y - d.y * s.pull;
    const width = 4 + (8 * s.pull) / MAX_PULL;
    g.moveTo(LAUNCH.x - 22, LAUNCH.y + 10)
      .lineTo(fx, fy)
      .lineTo(LAUNCH.x + 22, LAUNCH.y + 10)
      .stroke({ width, color: swatch.orange.fill, alpha, cap: 'round', join: 'round' });
    g.circle(fx, fy, 14).fill({ color: swatch.orange.line, alpha });
    for (let k = 1; k <= 6; k++) {
      const at = 30 + (AIM_LEN * k) / 6;
      g.circle(LAUNCH.x + d.x * at, LAUNCH.y + d.y * at, 5).fill({ color: ink, alpha: 0.45 * alpha });
    }
  }

  private drawTrail() {
    const g = this.trail.clear();
    this.trailPoints.forEach((p, k) => {
      if (k % 2 === 0) g.circle(p.x, p.y, 4).fill({ color: ink, alpha: 0.18 });
    });
  }

  // ---- Touch ----

  private local(e: FederatedPointerEvent) {
    return this.table.toLocal(e.global);
  }

  private canPull() {
    return !this.t.rolling && this.resting < 0 && !this.finishing && !this.dead;
  }

  private down(e: FederatedPointerEvent) {
    if (this.grab !== null || !this.canPull() || palmOnGlass()) return;
    this.grab = e.pointerId;
    this.ghostShot = null;
    this.ghost.clear();
    sfx.tick();
    this.track(e);
  }

  private move(e: FederatedPointerEvent) {
    if (this.grab !== e.pointerId) return;
    this.track(e);
  }

  private track(e: FederatedPointerEvent) {
    const p = this.local(e);
    const dx = LAUNCH.x - p.x;
    const dy = LAUNCH.y - p.y;
    const len = Math.hypot(dx, dy);
    const raw = Math.atan2(dx, -dy);
    const s = clampShot(raw, len);
    // A finger ahead of the ball, or out to its side, is no pull: letting go there only gets the nudge.
    this.pull = { angle: s.angle, pull: Math.abs(raw) > Math.PI / 2 ? 0 : Math.min(len, MAX_PULL) };
    this.drawPull();
    this.sync();
  }

  private up(id: number) {
    if (this.grab === null || this.grab !== id) return;
    this.grab = null;
    const s = this.pull;
    this.pull = null;
    this.pullArt.clear();
    if (!s || !this.canPull()) return this.sync();
    if (s.pull < MIN_PULL) {
      // Too short to roll: a nudge, never counted.
      this.sync();
      void this.ctx.say('roll-table.pull-more');
      return;
    }
    this.roll(s);
  }

  private cancel() {
    this.grab = null;
    this.pull = null;
    this.pullArt.clear();
    this.sync();
  }

  private roll(s: Shot) {
    if (!shoot(this.t, s.angle, s.pull)) return;
    this.rolls++;
    this.trailPoints = [];
    this.stepsInRoll = 0;
    this.trail.clear();
    this.ghostShot = null;
    this.ghost.clear();
    this.acc = 0;
    sfx.whoosh();
  }

  // ---- Help ----

  /** The Hint button and the pause sheet's hint: show a ghost pull for a shot that works. Counts a hint. */
  askForHint() {
    if (this.finishing || this.dead) return;
    this.hints++;
    // Pressed mid-roll: the ghost waits for the table to be ready, so a counted hint always shows something.
    if (!this.canPull()) {
      this.ghostPending = true;
      return;
    }
    this.showGhost();
    void this.ctx.say('roll-table.hint');
  }

  private showGhost() {
    if (!this.canPull()) return;
    this.ghostShot = this.hintShot();
    this.glow = 2.5;
  }

  // ---- The roll ----

  private react(events: TableEvent[]) {
    for (const e of events) {
      if (e.kind === 'hit') {
        sfx.knock();
      } else if (e.kind === 'cushion') {
        if (e.speed > 80) sfx.tick();
      } else if (e.kind === 'pot' || e.kind === 'pit') {
        sfx.clunk();
      }
    }
  }

  /** The roll has stopped: score it, speak, and set up the next roll. */
  private settle() {
    const level = this.plan.level;
    const r = endRoll(this.t);
    if (r.gained) {
      this.quiet = 0;
      if (level === 1) for (let k = 0; k < r.gained; k++) sfx.marimba(2 + this.t.done - r.gained + k);
      else sfx.bell(4 + this.t.done);
      const line: LineId =
        level === 1 ? 'roll-table.pin' : level === 2 ? 'roll-table.home' : 'roll-table.pot';
      if (!finished(this.t)) void this.ctx.say(line);
      const icon = this.stripIcons[Math.min(this.t.done, this.stripIcons.length) - 1];
      if (icon) {
        const at = this.ctx.stage.toLocal(icon.position, this.strip);
        this.ctx.particles.burst(at.x, at.y, {
          colors: [swatch.yellow.fill, swatch.pink.fill, swatch.blue.fill],
          count: 10,
        });
      }
      // The next ring (a new target body gets its own colour when it is first drawn).
      if (level === 2) this.drawMarks();
    } else {
      this.quiet++;
      if (r.feedback) void this.ctx.say(FEEDBACK[r.feedback]);
      if (!this.autoHinted && this.quiet >= QUIET_ROLLS) {
        this.autoHinted = true;
        this.hints++;
        this.showGhost();
      }
    }
    this.fillStrip();
    this.sync();
    if (finished(this.t)) return void this.win();
    if (this.ghostPending) {
      this.ghostPending = false;
      this.showGhost();
      void this.ctx.say('roll-table.hint');
    }
  }

  private async win() {
    if (this.finishing) return;
    this.finishing = true;
    this.ghost.clear();
    sfx.tada();
    const g = this.ctx.stage.toLocal({ x: TABLE_W / 2, y: TABLE_H / 2 }, this.table);
    this.ctx.particles.burst(g.x, g.y, {
      colors: [swatch.yellow.fill, swatch.orange.fill, swatch.pink.fill, swatch.blue.fill],
      count: 40,
    });
    void this.ctx.say('roll-table.done');
    await this.ctx.tw.wait(1.8);
    if (!this.ctx.alive || this.dead) return;
    this.dead = true;
    this.ctx.finish({ misses: 0, hints: this.hints });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.dead) return;
    if (this.t.rolling) {
      this.acc = Math.min(this.acc + dt, MAX_STEPS * STEP);
      const events: TableEvent[] = [];
      while (this.acc >= STEP && this.t.rolling) {
        this.acc -= STEP;
        events.push(...step(this.t));
        if (this.stepsInRoll++ % 3 === 0) {
          const l = this.t.bodies.find((b) => b.id === this.t.launch);
          if (l && !l.gone) this.trailPoints.push({ x: l.x, y: l.y });
        }
        if (!stillRolling(this.t) || this.t.t >= ROLL_CAP) {
          this.t.rolling = false;
          this.resting = 0;
          break;
        }
      }
      this.react(events);
      this.drawTrail();
      this.sync();
    } else if (this.resting >= 0) {
      this.resting += dt;
      // Knocked pins tip and fade while she looks.
      if (this.plan.level === 1)
        for (const s of this.shown.values())
          if (s.body.kind === 'pin' && this.isDown(s.body))
            s.node.alpha = Math.max(0.3, 1 - this.resting * 1.5);
      if (this.resting >= REST_TIME) {
        this.resting = -1;
        // `endRoll` expects the roll still marked as going; it stops everything itself.
        this.t.rolling = true;
        this.settle();
      }
    }
    // The ghost pull pulses; the Hint button glows after it is pressed or shows itself.
    const g = this.ghost.clear();
    if (this.ghostShot && this.canPull() && this.grab === null)
      this.drawShot(g, this.ghostShot, 0.3 + 0.15 * Math.sin(this.clock * 5));
    this.glow = Math.max(0, this.glow - dt);
    this.hint.scale.set(1 + (this.glow > 0 ? 0.06 * Math.sin(this.clock * 8) : 0));
  }

  private isDown(b: Body) {
    const s = this.t.spots[b.id];
    return !!s && (b.gone || Math.hypot(b.x - s.x, b.y - s.y) > PIN_DOWN);
  }

  resize(v: View) {
    this.back.resize(v);
    const l = tableLayout(v);
    this.table.position.set(l.origin.x, l.origin.y);
    this.table.rotation = l.turned ? -Math.PI / 2 : 0;
    this.hint.position.set(l.hint.x, l.hint.y);
    this.stripIcons.forEach((icon, k) =>
      icon.position.set(l.strip.x + l.strip.dx * k, l.strip.y + l.strip.dy * k),
    );
    // A cream card behind the pictures, so they read against any sky.
    const n = this.stripIcons.length;
    this.stripGlow
      .clear()
      .roundRect(l.strip.x - 38, l.strip.y - 34, l.strip.dx * (n - 1) + 76, 68, 34)
      .fill({ color: cream, alpha: 0.92 })
      .stroke({ width: 3, color: wood.line, alpha: 0.5 });
  }

  /** The hint shot, without counting a hint (the ghost finger and the browser suite use it). */
  hintShot(): Shot | null {
    if (!this.canPull()) return null;
    // The search runs dozens of rolls, so it is kept until the table changes (the next roll).
    if (this.cached?.roll !== this.rolls) this.cached = { roll: this.rolls, shot: hintShot(this.t) };
    return this.cached.shot;
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: press the ball, pull back along the hint shot, let go. */
  autotouch(): TouchIntent | null {
    if (this.grab !== null || !this.canPull()) return null;
    const s = this.hintShot();
    if (!s) return null;
    const d = direction(s.angle);
    const at = (k: number) => ({
      on: this.table,
      x: LAUNCH.x - d.x * s.pull * k,
      y: LAUNCH.y - d.y * s.pull * k,
    });
    return { trace: at(0), via: [at(0.35), at(0.7), at(1)], receiver: this.input, pause: 0.6 };
  }

  destroy() {
    this.grab = null;
    this.finishing = true;
    this.dead = true;
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new RollTable(ctx);
