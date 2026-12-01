import { Container, Graphics, Rectangle } from 'pixi.js';
import { sunArt } from '../../art/jar';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { againIcon, playIcon } from '../../ui/icons';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { coldMarkArt, dialPictureArt, drawTable, puddleArt, solidArt, trayArt, trayCue } from './art';
import {
  dialAnswer,
  dialLayout,
  dialLine,
  dialMet,
  DialRound,
  DIAL_SETTINGS,
  dialWarms,
  SIDES,
  type DialLayout,
  type DialSample,
  type DialSetting,
  type Side,
} from './logic';

/** A sample's size in its tray. */
const SAMPLE = 96;
/** Where the warmth mark sits above a tray's floor. */
const MARK_UP = 160;

/** One tray on the table: its cue outline, the tray, a solid and a puddle for each sample, and the warmth mark above. */
interface TrayParts {
  root: Container;
  outline: Graphics;
  solids: Record<DialSample, Graphics>;
  puddles: Record<DialSample, Graphics>;
  sun: Graphics;
  cold: Graphics;
}

/**
 * Level 10, Warm one tray (docs/definitions/melt-and-freeze-states.md#level-10--warm-one-tray): chocolate in one tray and
 * ice in the other, a 2 × 2 picture dial for where the warmth goes, and Try. The table itself is the preview: a sun over
 * each tray the chosen setting warms, a cold ring over each it leaves, the trays outlined orange or blue to match. Try
 * shows what really happens before checking both goals. The rules live in `DialRound`; this draws them, posed from the
 * round alone, so a turned screen redraws the same step without repeating a line, a count or a reward.
 */
export class WarmOneTray implements Game {
  readonly round: DialRound;
  misses = 0;
  hints = 0;
  busy = false;
  hintLabel = 'Show a hint';
  private dead = false;
  private clock = 0;
  private L!: DialLayout;

  private readonly background = new Graphics();
  private readonly table = new Graphics();
  readonly trays = {} as Record<Side, TrayParts>;
  readonly dial = {} as Record<DialSetting, Container>;
  private readonly ring = new Graphics();
  readonly tryButton = new Container();
  readonly againButton = new Container();
  private readonly glow = new Graphics();
  private readonly pips = new Graphics();
  private readonly pulse = new Map<Container, number>();

  constructor(
    private readonly ctx: GameContext,
    cases: [boolean, boolean],
  ) {
    this.round = new DialRound(cases);
    const stage = ctx.stage;
    stage.addChild(this.background, this.table, this.pips);
    for (const side of SIDES) {
      const root = new Container();
      const outline = new Graphics();
      const sample = (make: (s: DialSample) => Graphics) =>
        ({ chocolate: make('chocolate'), ice: make('ice') }) as Record<DialSample, Graphics>;
      const solids = sample((s) => solidArt(s, SAMPLE));
      const puddles = sample((s) => puddleArt(s, SAMPLE + 14));
      const sun = sunArt();
      const cold = coldMarkArt();
      sun.y = cold.y = -MARK_UP;
      cold.scale.set(1.3);
      root.addChild(outline, trayArt(), ...Object.values(puddles), ...Object.values(solids), sun, cold);
      for (const p of Object.values(puddles)) p.y = -8;
      for (const s of Object.values(solids)) s.y = -4;
      root.eventMode = 'none';
      this.trays[side] = { root, outline, solids, puddles, sun, cold };
      stage.addChild(root);
    }
    for (const s of DIAL_SETTINGS) {
      const b = new Container();
      const pic = dialPictureArt(s);
      pic.scale.set(1.1);
      b.addChild(tile(150, 150), pic);
      b.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(b, () => this.choose(s));
      this.dial[s] = b;
      stage.addChild(b);
    }
    this.ring.eventMode = 'none';
    stage.addChild(this.ring);
    const button = (b: Container, icon: Container, act: () => void) => {
      b.addChild(tile(150, 150, 'green'), icon);
      b.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(b, () => {
        this.pulse.set(b, 1);
        act();
      });
      stage.addChild(b);
    };
    const play = playIcon();
    play.scale.set(1.5);
    play.x = 6;
    button(this.tryButton, play, () => void this.go());
    const again = againIcon(0xffffff);
    again.scale.set(1.9);
    button(this.againButton, again, () => this.again());
    this.glow.eventMode = 'none';
    stage.addChild(this.glow);
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct('meltdial.instruct');
  }

  /** The pause sheet's Show a hint: the chocolate's setting glows, counted once per case. */
  askForHint() {
    if (this.dead || this.round.finished) return;
    this.round.cue();
    this.sync();
    this.drawGlow();
    void this.ctx.say('meltdial.hint');
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: Try again after a miss, else the chocolate's setting, then Try, each once the table is still. */
  autotouch(): TouchIntent | null {
    const r = this.round;
    if (r.finished || this.busy) return null;
    if (r.phase === 'shown') return { tap: { on: this.againButton } };
    const answer = dialAnswer(r.chocolateLeft);
    if (r.setting !== answer) return { tap: { on: this.dial[answer] } };
    return { tap: { on: this.tryButton } };
  }

  // Taps ------------------------------------------------------------------------------------------

  /** A setting: always free. A shown outcome goes back to cold trays first. */
  private choose(s: DialSetting) {
    if (this.dead || this.round.finished) return;
    this.pulse.set(this.dial[s], 1);
    if (this.busy) return;
    if (!this.round.choose(s)) return;
    sfx.pluck(dialWarms(s, 'left') || dialWarms(s, 'right') ? 7 : 11);
    this.pose();
  }

  /** Try: the warmed trays melt, then both goals are checked. */
  private async go() {
    if (this.dead || this.busy || this.round.finished) return;
    if (this.round.phase !== 'choose' || !this.round.setting) return void sfx.tick();
    const o = this.round.try();
    if (!o) return;
    this.sync();
    this.busy = true;
    this.poseControls();
    sfx.pop(7);
    await this.animateMelt();
    if (this.dead) return;
    if (!dialMet(o)) {
      // What it did stays on the table while the pet names each missed goal.
      sfx.boing();
      this.busy = false;
      this.pose();
      void this.ctx.say(dialLine(o));
      return;
    }
    sfx.sparkle();
    await Promise.all([this.ctx.say(dialLine(o)), this.ctx.tw.wait(1.4)]);
    if (this.dead) return;
    this.round.advance();
    if (this.round.finished) return void this.end();
    // The second case: the trays swap sides, both cold, nothing chosen.
    await this.swap();
    if (this.dead) return;
    this.busy = false;
    this.pose();
    void this.ctx.instruct('meltdial.instruct');
  }

  /** Try again: both samples back to their start states, the setting kept. */
  private again() {
    if (this.dead || this.busy || this.round.phase !== 'shown') return;
    this.round.reset();
    sfx.pluck(9);
    this.pose();
  }

  private async end() {
    this.pose();
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.tw.wait(0.8);
    if (this.dead) return;
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [entryId('melt-freeze', 'one-warm-tray')],
    });
  }

  /** Start again: the first case, both trays cold, nothing chosen; the totals and hinted cases stay. */
  restart() {
    if (this.round.finished || this.busy) return;
    this.round.restart();
    this.pose();
    this.start();
  }

  private sync() {
    this.misses = this.round.misses;
    this.hints = this.round.hints;
  }

  // Animation ------------------------------------------------------------------------------------

  /** Each warmed tray's sample slumps into its puddle; a cold tray's sample never moves. */
  private async animateMelt() {
    const tw = this.ctx.tw;
    const r = this.round;
    const runs: Promise<unknown>[] = [];
    this.poseSamples(false);
    for (const side of SIDES) {
      if (r.stateAt(side) !== 'melted') continue;
      const t = this.trays[side];
      const s = r.sampleAt(side);
      const solid = t.solids[s];
      const puddle = t.puddles[s];
      puddle.alpha = 0;
      puddle.scale.set(0.3);
      runs.push(
        tw.to(solid.scale, { x: 0.6, y: 0.1 }, { duration: 1.5, ease: ease.inOutSine }),
        tw.to(solid, { alpha: 0 }, { duration: 1.5 }),
        tw.to(puddle, { alpha: 1 }, { duration: 1.1, delay: 0.4 }),
        tw.to(puddle.scale, { x: 1, y: 1 }, { duration: 1.3, delay: 0.2, ease: ease.outQuad }),
      );
    }
    if (!runs.length) {
      // Off: nothing warms, and the pause before the line says so.
      await tw.wait(0.9);
      return;
    }
    sfx.whoosh();
    await Promise.all(runs);
    if (this.dead) return;
    sfx.splash();
    this.poseSamples(true);
    await tw.wait(0.3);
  }

  /** Between the cases: the samples fade out and come back in each other's trays. */
  private async swap() {
    const tw = this.ctx.tw;
    const roots = SIDES.map((s) => this.trays[s].root);
    await Promise.all(roots.map((t) => tw.to(t, { alpha: 0 }, { duration: 0.35 })));
    if (this.dead) return;
    this.pose();
    sfx.pluck(9);
    await Promise.all(roots.map((t) => tw.to(t, { alpha: 1 }, { duration: 0.35 })));
  }

  // Posing ----------------------------------------------------------------------------------------

  /** Draws the whole board exactly as the round says, with no animation. */
  private pose() {
    this.poseSamples(true);
    this.poseTrays();
    this.poseControls();
  }

  /** Each tray's sample, solid or melted as the round says (or all solid, ahead of a melt). */
  private poseSamples(settled: boolean) {
    const r = this.round;
    for (const side of SIDES) {
      const t = this.trays[side];
      const here = r.sampleAt(side);
      const melted = settled && r.stateAt(side) === 'melted';
      for (const s of ['chocolate', 'ice'] as const) {
        for (const o of [t.solids[s], t.puddles[s], t.solids[s].scale, t.puddles[s].scale])
          this.ctx.tw.kill(o);
        t.solids[s].scale.set(1);
        t.puddles[s].scale.set(1);
        t.solids[s].alpha = s === here && !melted ? 1 : 0;
        t.puddles[s].alpha = s === here && melted ? 1 : 0;
      }
    }
  }

  /** The preview: a sun over each tray the chosen setting warms, a cold ring over each it leaves, outlines to match. */
  private poseTrays() {
    const setting = this.round.setting;
    const k = this.L.trayScale;
    for (const side of SIDES) {
      const t = this.trays[side];
      const warm = !!setting && dialWarms(setting, side);
      t.sun.visible = warm;
      t.cold.visible = !warm;
      t.outline
        .clear()
        .roundRect(-104, -MARK_UP - 60, 208, MARK_UP + 88, 26)
        .stroke({ width: setting ? 7 : 4, color: trayCue(warm), alpha: setting ? 1 : 0.4 });
      t.root.scale.set(k);
    }
    this.drawPips();
  }

  private poseControls() {
    const r = this.round;
    const shown = r.phase === 'shown';
    for (const s of DIAL_SETTINGS) {
      const b = this.dial[s];
      b.alpha = r.setting === s || !r.setting ? 1 : 0.75;
    }
    this.tryButton.visible = !shown;
    this.tryButton.alpha = r.setting && !this.busy ? 1 : 0.4;
    this.againButton.visible = shown && !this.busy;
    this.drawRing();
    this.drawGlow();
  }

  /** Her setting, ringed. */
  private drawRing() {
    const g = this.ring.clear();
    const s = this.round.setting;
    if (!s) return;
    const c = this.dial[s];
    g.roundRect(c.x - 84, c.y - 84, 168, 168, 26).stroke({ width: 7, color: swatch.yellow.line });
  }

  /** The cue: the chocolate's setting glows, after two misses in a case or from the pause sheet. */
  private drawGlow() {
    const g = this.glow.clear();
    const r = this.round;
    if (!r.glow || r.finished) return;
    const b = this.dial[dialAnswer(r.chocolateLeft)];
    g.roundRect(b.x - 92, b.y - 92, 184, 184, 30).stroke({ width: 8, color: swatch.orange.line });
  }

  /** Two small pips on the table's edge: the case in play, and the one done. */
  private drawPips() {
    const g = this.pips.clear();
    const { table } = this.L;
    const y = table.y + table.h - 27;
    [0, 1].forEach((i) => {
      const x = table.x + table.w / 2 + (i - 0.5) * 36;
      const done = i < this.round.index;
      const now = i === this.round.index;
      g.circle(x, y, 10)
        .fill(done ? swatch.green.fill : swatch.white.fill)
        .stroke({ width: 4, color: now ? swatch.yellow.line : swatch.green.line });
    });
  }

  // Layout ----------------------------------------------------------------------------------------

  resize(v: View) {
    const L = dialLayout(v);
    this.L = L;
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.teal.light)
      .rect(0, L.table.y + L.table.h - 20, v.w, v.h)
      .fill({ color: swatch.teal.fill, alpha: 0.18 });
    drawTable(this.table, L.table);
    for (const side of SIDES) this.trays[side].root.position.set(L.trays[side].x, L.trays[side].y);
    const at = (c: Container, b: { x: number; y: number; w: number; h: number }) =>
      c.position.set(b.x + b.w / 2, b.y + b.h / 2);
    for (const s of DIAL_SETTINGS) at(this.dial[s], L.dial[s]);
    at(this.tryButton, L.go);
    at(this.againButton, L.go);
    if (!this.busy) this.pose();
    else {
      this.poseTrays();
      this.drawRing();
      this.drawGlow();
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    for (const side of SIDES) {
      const t = this.trays[side];
      // A part that has faded out is hidden, and shown again as it fades in (Pixi skips a container first drawn at alpha 0).
      for (const o of [...Object.values(t.solids), ...Object.values(t.puddles)])
        o.visible = o.alpha > 0.001 || this.ctx.tw.busy(o);
    }
    for (const [b, p] of this.pulse) {
      const next = Math.max(0, p - dt * 2.2);
      if (next === 0) this.pulse.delete(b);
      else this.pulse.set(b, next);
      b.scale.set(1 + 0.12 * Math.sin(next * Math.PI));
    }
  }

  destroy() {
    this.dead = true;
  }
}
