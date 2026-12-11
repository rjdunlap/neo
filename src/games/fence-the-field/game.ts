import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, grass, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { gridAt, layout, plotAt, railAt, railUnder, type Layout } from './layout';
import { HORIZON, Misses, fieldFor, planFor, type Field, type Hint, type Pools, type Start } from './logic';
import pools from './pools.json';
import { lantern, paw } from './common';

const line = (id: string) => id as LineId;

/** `pet`: the pet is laying its rails. `replay`: *show me why* is playing the pet's answer to a costly rail. */
type Phase = 'turn' | 'pet' | 'replay' | 'done';
type Owner = 'her' | 'pet' | null;

/** Seconds between the pet's rails: a pace she can read. */
const PACE = 0.6;

/** The previous round's pool class at each level, so the next round is another field. Round state only; never saved. */
const lastClass = new Map<number, number>();

class FenceTheField implements Game {
  readonly level: number;
  /** The level's field: nine plots for grown-ups, the little field of six at school. */
  readonly F: Field;
  readonly round: Start;
  /** Level 8 (Play it out): a whole game from an empty field, judged only at or below the horizon, with no step back. */
  readonly whole: boolean;
  /** What the strip says she can get; null in a whole game until the field crosses the horizon. */
  target: number | null;
  /** A whole game's brief glow of the rail she could have laid instead of an unsound one: not a counted hint. */
  private lesson: { rail: number; until: number } | null = null;
  /** A whole game's assisted hint, owed by the second counted miss and shown when the turn comes back to her. */
  private hintDue = false;
  /** A whole game's slips, and the slowest solve the scene waited on (desktop time in a scripted play, not a phone's). */
  private slips = 0;
  private solveMs = 0;
  /** The rails laid, and who holds each plot. During a replay these show the pet's answer, then step back. */
  mask: number;
  owners: Owner[];
  phase: Phase = 'turn';
  finished = false;
  /** The rail glowing as a hint and the position it was given at; asking again there is free. */
  hintNow: (Hint & { at: number }) | null = null;
  private readonly score = newTally();
  private readonly counted = new Misses();
  /** Bumped whenever the position changes hands, so an awaited step from an older one stops short. */
  private gen = 0;
  private L: Layout;
  private clock = 0;
  private saidDown = false;
  private readonly backdrop: Backdrop;
  private readonly ground = new Graphics();
  private readonly rails = new Graphics();
  private readonly marks = new Graphics();
  private readonly glow = new Graphics();
  private readonly press = new Graphics();
  private readonly strip = new Container();
  private readonly stripArt = new Graphics();
  private readonly hers = label('0', 44);
  private readonly pets = label('0', 44);
  private readonly goal = label('', 30);
  /** The one touch surface: the whole field. A scripted play and the ghost finger tap it at a rail's middle. */
  readonly pad = new Container();
  readonly help = new Container();
  private readonly helpArt = new Graphics();
  private readonly helpText = label('Help', 32);

  constructor(private readonly ctx: GameContext) {
    this.level = planFor(ctx.level).level;
    this.F = fieldFor(this.level);
    this.owners = Array.from({ length: this.F.PLOTS }, () => null);
    this.whole = planFor(this.level).whole === true;
    if (this.whole) {
      // No pool: the empty field, and a fresh memo, since every game explores a new part of the field.
      this.F.clearSolver();
      this.round = { klass: 0, mask: 0, target: 0 };
      this.phase = 'pet';
    } else {
      this.round = this.F.pickStart((pools as Pools)[this.level], ctx.rng, lastClass.get(this.level));
      lastClass.set(this.level, this.round.klass);
    }
    this.target = this.whole ? null : this.round.target;
    this.mask = this.round.mask;
    this.backdrop = new Backdrop(
      {
        sky: [0xd9c8f2, 0xffe9c4],
        hills: [0xb9c8f2, 0x9ed6d8, 0xa8dc8f],
        horizon: 0.3,
        clouds: 2,
        sun: false,
        seed: 157,
      },
      ctx.view,
    );
    this.L = layout(ctx.view, this.F);
    for (const g of [this.ground, this.rails, this.marks, this.glow, this.press]) g.eventMode = 'none';
    this.press.alpha = 0;
    this.strip.eventMode = 'none';
    this.strip.addChild(this.stripArt, this.hers, this.pets, this.goal);
    this.helpArt.eventMode = this.helpText.eventMode = 'none';
    this.help.addChild(this.helpArt, this.helpText);
    onTap(this.pad, (e) => this.tapField(e));
    onTap(this.help, () => this.askForHint());
    ctx.stage.addChild(
      this.backdrop,
      this.ground,
      this.pad,
      this.rails,
      this.marks,
      this.glow,
      this.press,
      this.strip,
      this.help,
    );
    this.resize(ctx.view);
  }

  get herPlots() {
    return this.owners.filter((o) => o === 'her').length;
  }
  get petPlots() {
    return this.owners.filter((o) => o === 'pet').length;
  }

  /** What a scripted play reads. */
  get state() {
    return {
      level: this.level,
      mask: this.mask,
      target: this.target,
      open: this.F.countOpen(this.mask),
      slips: this.slips,
      solveMs: this.solveMs,
      her: this.herPlots,
      pet: this.petPlots,
      phase: this.phase,
      misses: this.score.misses,
      hints: this.score.hints,
      hint: this.hintNow?.rail ?? null,
      finished: this.finished,
    };
  }

  /** Where a scripted play taps for rail `e`, in the pad's own coordinates. */
  spot(e: number) {
    return railAt(this.L, e);
  }

  start() {
    const g = this.gen;
    if (this.whole) {
      // The pet lays first; the target waits for the horizon.
      void this.ctx.instruct(line('fence.start'));
      void this.petTurn(g);
      return;
    }
    void this.ctx.instruct(line('fence.start')).then(() => {
      if (!this.finished && g === this.gen) void this.ctx.say(line(`fence.target.${this.round.target}`));
    });
  }

  /** A whole game is judged once the field is small enough to solve on a phone: at or below the horizon. */
  private get judged() {
    return !this.whole || this.F.countOpen(this.mask) <= HORIZON;
  }

  /** What she ends with from here with best play on both sides, `herNext` saying who lays the next rail. */
  private countFor(herNext: boolean): number {
    const t0 = performance.now();
    const b = this.F.best(this.mask);
    this.solveMs = Math.max(this.solveMs, Math.round(performance.now() - t0));
    return this.herPlots + (herNext ? b : this.F.openPlots(this.mask) - b);
  }

  /** The first time a whole game reaches the horizon, solve it and say what she can get. */
  private cross(herNext: boolean) {
    if (!this.whole || this.target !== null || !this.judged || this.mask === this.F.FULL) return;
    this.target = this.countFor(herNext);
    this.draw();
    const n = this.target;
    void this.ctx.say(line('fence.countNow')).then(() => {
      if (!this.finished && this.target === n) void this.ctx.say(line(`fence.target.${n}`));
    });
  }

  /** The turn comes back to her in a whole game: a changed count is said, and an owed hint shown. */
  private herTurnAgain() {
    if (!this.whole || this.target === null) return;
    const n = this.countFor(true);
    if (n !== this.target) {
      this.target = n;
      this.draw();
      void this.ctx.say(line(`fence.target.${n}`));
    }
    if (this.hintDue) {
      this.hintDue = false;
      this.showHint();
    }
  }

  destroy() {
    this.finished = true;
    this.gen++;
    this.ctx.tw.kill(this.press);
  }

  // ---- laying rails ----

  /** Lay `e` for `who`: the plots it closes are theirs, each with a rising note. Returns how many it closed. */
  private lay(e: number, who: 'her' | 'pet'): number {
    const closed = this.F.completes(this.mask, e);
    this.mask |= 1 << e;
    sfx.pluck(who === 'her' ? 5 : 1, 0.3);
    for (const p of closed) {
      this.owners[p] = who;
      const n = who === 'her' ? this.herPlots : this.petPlots;
      sfx.bell(3 + n, 0.3);
      const at = plotAt(this.L, p);
      this.ctx.particles.burst(at.x, at.y, {
        kind: 'dot',
        colors: who === 'her' ? [swatch.yellow.fill, 0xffffff] : [swatch.purple.light, 0xffffff],
        count: 8,
        speed: [40, 120],
        gravity: 0,
        life: [0.3, 0.6],
      });
    }
    this.draw();
    return closed.length;
  }

  private flash(e: number) {
    const { x, y } = railAt(this.L, e);
    const t = this.L.s / 2;
    this.press
      .clear()
      .roundRect(x - t / 2, y - t / 2, t, t, 14)
      .fill({ color: ink, alpha: 0.22 });
    this.ctx.tw.kill(this.press);
    this.press.alpha = 1;
    void this.ctx.tw.to(this.press, { alpha: 0 }, { duration: 0.35 });
  }

  private tapField(e: FederatedPointerEvent) {
    if (this.finished || this.phase !== 'turn') return;
    const at = e.getLocalPosition(this.pad);
    const hit = railUnder(this.L, this.mask, at.x, at.y);
    if (!hit) return;
    this.flash(hit.rail);
    if (hit.laid) {
      // A laid rail stays down; nothing is laid and nothing counts.
      sfx.tick();
      if (!this.saidDown) {
        this.saidDown = true;
        void this.ctx.say(line('fence.down'));
      }
      return;
    }
    // Above a whole game's horizon any rail is accepted; nothing there is judged.
    if (!this.judged || this.F.sound(this.mask, hit.rail)) void this.herRail(hit.rail);
    else if (this.whole) void this.misstep(hit.rail);
    else void this.showWhy(hit.rail);
  }

  private async herRail(e: number) {
    const g = ++this.gen;
    this.hintNow = null;
    const closed = this.lay(e, 'her');
    if (this.mask === this.F.FULL) return this.end(g);
    this.cross(closed > 0);
    if (closed) return; // she claimed, so she lays again
    if (this.whole) return this.petTurn(g);
    this.phase = 'pet';
    let rails = 0;
    for (;;) {
      await this.ctx.tw.wait(PACE);
      if (g !== this.gen) return;
      const took = this.lay(this.ctx.rng.pick(this.F.petChoices(this.mask)), 'pet');
      rails++;
      if (this.mask === this.F.FULL) return this.end(g);
      if (!took) break;
      if (rails === 1) void this.ctx.say(line('fence.again'));
    }
    this.phase = 'turn';
    if (rails > 1) void this.ctx.say(line('fence.your-turn'));
  }

  // ---- a whole game (level 8) ----

  /**
   * The pet's turn in a whole game: `petTurn` from logic.ts, worked out inside the first pause so any solve is hidden by
   * it. A slip's give is announced before it is laid.
   */
  private async petTurn(g: number) {
    this.phase = 'pet';
    await this.ctx.tw.wait(PACE);
    if (g !== this.gen) return;
    const t0 = performance.now();
    const turn = this.F.petTurn(this.mask, this.ctx.rng);
    // The turn solved only if one of its rails was chosen at or below the horizon.
    if (this.F.countOpen(this.mask) - turn.rails.length + 1 <= HORIZON)
      this.solveMs = Math.max(this.solveMs, Math.round(performance.now() - t0));
    if (turn.slipped) this.slips++;
    for (let i = 0; i < turn.rails.length; i++) {
      if (i > 0) {
        await this.ctx.tw.wait(PACE);
        if (g !== this.gen) return;
      }
      if (i === turn.slipGive) {
        await this.ctx.say(line('fence.slip'));
        if (g !== this.gen) return;
      }
      const took = this.lay(turn.rails[i], 'pet');
      if (this.mask === this.F.FULL) return this.end(g);
      this.cross(!took);
      if (took && i === 0) void this.ctx.say(line('fence.again'));
    }
    this.phase = 'turn';
    if (turn.rails.length > 1) void this.ctx.say(line('fence.your-turn'));
    this.herTurnAgain();
  }

  /**
   * An unsound rail below a whole game's horizon: the rail stays and the game goes on. The boing, then the rail she could
   * have laid glows briefly with its line. Each different unsound rail at a position is one miss.
   */
  private async misstep(e: number) {
    const g = ++this.gen;
    const before = this.mask;
    const better = this.F.hint(before, this.level);
    if (this.counted.count(before, e) && missEvery(this.score)) this.hintDue = true;
    this.hintNow = null;
    const closed = this.lay(e, 'her');
    if (this.mask === this.F.FULL) return this.end(g);
    sfx.boing();
    this.phase = 'pet';
    this.lesson = { rail: better.rail, until: this.clock + 2.5 };
    await this.ctx.say(line(`fence.hint.${better.kind}`));
    if (g !== this.gen) return;
    this.lesson = null;
    if (!closed) return this.petTurn(g);
    // She claimed with it, so she lays again.
    this.phase = 'turn';
    this.herTurnAgain();
  }

  // ---- show me why ----

  /** A costly rail: it is laid, the play to the pet's best answer follows, then the field steps back to before it. */
  private async showWhy(e: number) {
    const g = ++this.gen;
    const before = { mask: this.mask, owners: this.owners.slice() };
    const cost = this.F.drop(before.mask, e);
    const fresh = this.counted.count(before.mask, e);
    const due = fresh && missEvery(this.score);
    this.phase = 'replay';
    this.hintNow = null;
    // Level 7 (Count the runs): the quiet rails before the first give replay at half pace, so the longest stays short.
    const counting = planFor(this.level).test === 5;
    const ranOut = counting && this.F.ranOut(before.mask, e);
    this.lay(e, 'her');
    const reply = this.F.petReply(before.mask, e);
    for (const step of reply.steps) {
      const quiet = counting && this.F.kindOf(this.mask, step.rail) === 'safe';
      await this.ctx.tw.wait(quiet ? PACE / 2 : PACE);
      if (g !== this.gen) return;
      this.lay(step.rail, step.who);
    }
    await this.ctx.tw.wait(0.4);
    if (g !== this.gen) return;
    sfx.boing();
    if (ranOut) await this.ctx.say(line('fence.ranOut'));
    if (g !== this.gen) return;
    if (reply.handed)
      await Promise.all([this.ctx.say(line(`fence.handed.${reply.handed}`)), this.ctx.tw.wait(0.8)]);
    if (g !== this.gen) return;
    this.mask = before.mask;
    this.owners = before.owners;
    this.draw();
    sfx.whoosh();
    await this.ctx.say(line(`fence.only.${this.round.target - cost}`));
    if (g !== this.gen) return;
    this.phase = 'turn';
    // The second counted miss of the round brings one assisted hint.
    if (due) this.showHint();
  }

  // ---- hints ----

  readonly hintLabel = 'Help';

  /** Glow one sound rail and say its line. A new hint counts once; the same one asked again at the same position is free. */
  private showHint() {
    if (this.hintNow?.at !== this.mask) {
      hinted(this.score);
      // Above a whole game's horizon: a claim or a safe rail, each line true of it, never claimed to be the best.
      const h = this.judged
        ? this.F.hint(this.mask, this.level)
        : this.F.openingHint(this.mask, this.ctx.rng);
      this.hintNow = { ...h, at: this.mask };
    }
    void this.ctx.say(line(`fence.hint.${this.hintNow.kind}`));
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.finished || this.phase !== 'turn') return;
    this.showHint();
  }

  // ---- the last rail ----

  private async end(g: number) {
    this.phase = 'done';
    this.finished = true;
    this.hintNow = null;
    this.draw();
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say(line(`fence.score${this.F.PLOTS === 6 ? '6' : ''}.${this.herPlots}`));
    if (g !== this.gen) return;
    await this.ctx.tw.wait(0.4);
    if (g !== this.gen) return;
    this.ctx.finish(tally(this.score));
  }

  // ---- drawing ----

  private draw() {
    const L = this.L,
      s = L.s;
    const F = this.F;
    const post = (i: number) => gridAt(L, i % (F.cols + 1), Math.floor(i / (F.cols + 1)));
    const done = this.phase === 'done';
    this.ground
      .clear()
      .roundRect(L.field.x - L.field.w / 2, L.field.y - L.field.h / 2, L.field.w, L.field.h, 30)
      .fill(done ? swatch.yellow.light : grass)
      .stroke({ width: 6, color: swatch.green.line });
    this.rails.clear();
    for (let e = 0; e < F.RAILS; e++) {
      const [a, b] = F.railPosts(e);
      const from = post(a[1] * (F.cols + 1) + a[0]),
        to = post(b[1] * (F.cols + 1) + b[0]);
      const down = (this.mask & (1 << e)) !== 0;
      // An open rail is a pale line where a rail can go; a laid one is wood, hers and the pet's alike.
      this.rails
        .moveTo(from.x, from.y)
        .lineTo(to.x, to.y)
        .stroke(
          down
            ? { width: s * 0.12, color: wood.fill, cap: 'round' }
            : { width: s * 0.05, color: cream, alpha: 0.7, cap: 'round' },
        );
    }
    for (let i = 0; i < (F.cols + 1) * (F.rows + 1); i++) {
      const p = post(i);
      this.rails
        .circle(p.x, p.y, s * 0.1)
        .fill(wood.line)
        .circle(p.x, p.y, s * 0.045)
        .fill(wood.light);
    }
    this.marks.clear();
    this.owners.forEach((o, p) => {
      if (!o) return;
      const at = plotAt(L, p);
      if (o === 'her') lantern(this.marks, at.x, at.y, s / 100, done);
      else paw(this.marks, at.x, at.y, s / 100);
    });
    this.hers.text = String(this.herPlots);
    this.pets.text = String(this.petPlots);
    // A whole game's strip shows only the counts until the horizon.
    const t = this.target;
    this.goal.text = t === null ? '' : this.L.score.w < 420 ? `Get ${t}` : `You can get ${t}`;
  }

  resize(view: View) {
    this.L = layout(view, this.F);
    const L = this.L;
    this.backdrop.resize(view);
    this.pad.hitArea = new Rectangle(
      L.field.x - L.field.w / 2,
      L.field.y - L.field.h / 2,
      L.field.w,
      L.field.h,
    );
    // The score strip: her lantern and count, the pet's paw and count, and what she can get.
    const { w, h } = L.score;
    this.strip.position.set(L.score.x, L.score.y);
    this.stripArt
      .clear()
      .roundRect(-w / 2, -h / 2, w, h, 22)
      .fill({ color: cream, alpha: 0.94 })
      .stroke({ width: 4, color: wood.fill });
    const left = -w / 2 + 44;
    lantern(this.stripArt, left, 0, 0.8);
    this.hers.position.set(left + 52, 0);
    paw(this.stripArt, left + 128, 0, 0.8);
    this.pets.position.set(left + 180, 0);
    this.goal.position.set((left + 210 + w / 2) / 2, 0);
    this.help.position.set(L.help.x, L.help.y);
    this.help.hitArea = new Rectangle(-L.help.w / 2, -L.help.h / 2, L.help.w, L.help.h);
    this.helpArt
      .clear()
      .roundRect(-L.help.w / 2, -L.help.h / 2, L.help.w, L.help.h, 22)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: wood.line });
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    const lesson = this.lesson;
    if (lesson && this.clock < lesson.until && !(this.mask & (1 << lesson.rail))) {
      const { x, y } = railAt(this.L, lesson.rail);
      const t = this.L.s / 2 - 16 + 6 * Math.sin(this.clock * 5);
      this.glow.roundRect(x - t / 2, y - t / 2, t, t, 16).stroke({ width: 7, color: swatch.yellow.fill });
    }
    if (!this.hintNow || this.phase !== 'turn') return;
    const { x, y } = railAt(this.L, this.hintNow.rail);
    const t = this.L.s / 2 - 16 + 6 * Math.sin(this.clock * 5);
    this.glow.roundRect(x - t / 2, y - t / 2, t, t, 16).stroke({ width: 7, color: swatch.yellow.fill });
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.phase !== 'turn') return null;
    // Read-only: above a whole game's horizon a copy of the round's random numbers picks the rail, so play is unchanged.
    const rail =
      this.hintNow?.at === this.mask
        ? this.hintNow.rail
        : this.judged
          ? this.F.hint(this.mask, this.level).rail
          : this.F.openingHint(this.mask, this.ctx.rng.clone()).rail;
    const { x, y } = railAt(this.L, rail);
    return { tap: { on: this.pad, x, y } };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new FenceTheField(ctx);
