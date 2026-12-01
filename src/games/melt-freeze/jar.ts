import { Container, Graphics, Rectangle } from 'pixi.js';
import { jarGlassArt, jarLidArt, sunArt } from '../../art/jar';
import { ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { againIcon, checkIcon } from '../../ui/icons';
import { drawPlank } from '../seesaw-balance/common';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { drawTable, jarReadingArt, puddleArt, solidArt, weightArt } from './art';
import { JAR_ASK, JAR_GUESSES, jarLayout, jarReading, JarRound, jarTilt, type JarGuess } from './logic';

/** The jar and weight on the big balance, drawn larger than the pictures. */
const LOAD_SCALE = 1.15;
/** The ice cube in the big jar. */
const ICE = 70;

/**
 * Level 9, The sealed jar (docs/definitions/melt-and-freeze-states.md#level-9--the-sealed-jar): a shut jar with ice on one
 * pan of a fixed balance, a reference weight on the other. She picks any of three guess cards, taps the sun, watches the
 * ice melt with the lid on, and sees the After reading match Before. The rules live in `JarRound`; this draws them. Every
 * drawn part is posed from the round alone (`pose`), so a turned screen redraws the same step without repeating a line,
 * a count or a reward.
 */
export class SealedJar implements Game {
  readonly round: JarRound;
  misses = 0;
  hints = 0;
  busy = false;
  hintLabel = 'Show a hint';
  private dead = false;
  private clock = 0;

  private readonly background = new Graphics();
  private readonly table = new Graphics();
  private readonly stand = new Graphics();
  private readonly beam = new Container();
  private readonly plank = new Graphics();
  private readonly pans = [new Graphics(), new Graphics()];
  private readonly jar = new Container();
  private readonly ice = solidArt('ice', ICE);
  private readonly water = puddleArt('ice', 80);
  private readonly weight = weightArt();
  private readonly readings = [new Container(), new Container()];
  private readonly readingPics: Container[] = [new Container(), new Container()];
  private readonly arrow = new Graphics();
  readonly cards = {} as Record<JarGuess, Container>;
  private readonly ring = new Graphics();
  readonly sunButton = new Container();
  readonly replayButton = new Container();
  readonly doneButton = new Container();
  private readonly glow = new Graphics();
  private readonly pulse = new Map<Container, number>();
  /** Each tappable's scale at rest, from the layout, so a pulse returns to it. */
  private readonly base = new Map<Container, number>();

  constructor(
    private readonly ctx: GameContext,
    jarLeft: boolean,
  ) {
    this.round = new JarRound(jarLeft);
    const stage = ctx.stage;
    stage.addChild(this.background, this.table, this.stand);
    this.water.y = -16;
    this.ice.y = -10;
    this.jar.addChild(jarGlassArt(), this.water, this.ice, jarLidArt());
    this.jar.scale.set(LOAD_SCALE);
    this.weight.scale.set(LOAD_SCALE);
    this.beam.addChild(this.plank, ...this.pans, this.jar, this.weight);
    stage.addChild(this.beam);
    for (const r of this.readings) {
      r.addChild(tile(130, 130));
      stage.addChild(r);
    }
    this.readings.forEach((r, i) => r.addChild(this.readingPics[i]));
    this.arrow.eventMode = 'none';
    stage.addChild(this.arrow);
    for (const g of JAR_GUESSES) {
      const card = new Container();
      card.addChild(tile(150, 150), jarReadingArt(g, jarLeft));
      card.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(card, () => this.pick(g));
      this.cards[g] = card;
      stage.addChild(card);
    }
    this.ring.eventMode = 'none';
    stage.addChild(this.ring);
    const button = (b: Container, icon: Container, act: () => void) => {
      b.addChild(tile(150, 150), icon);
      b.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(b, () => {
        this.pulse.set(b, 1);
        act();
      });
      stage.addChild(b);
    };
    const sun = sunArt();
    sun.scale.set(1.15);
    button(this.sunButton, sun, () => void this.melt());
    const again = againIcon(ink);
    again.scale.set(1.9);
    button(this.replayButton, again, () => void this.replay());
    const check = checkIcon(swatch.green.line);
    check.scale.set(2);
    button(this.doneButton, check, () => void this.done());
    this.glow.eventMode = 'none';
    stage.addChild(this.glow);
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct(JAR_ASK.guess);
  }

  /** The pause sheet's Show a hint: any guess will do, and the sun is the test. Counted once per round. */
  askForHint() {
    if (this.dead || !this.round.hint()) return;
    this.sync();
    this.drawGlow();
    void this.ctx.say('meltjar.hint');
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: the level card, then the sun, then Done, each once the board is still. */
  autotouch(): TouchIntent | null {
    const r = this.round;
    if (r.finished || this.busy) return null;
    if (r.phase === 'guess') return { tap: { on: this.cards.level } };
    if (r.phase === 'test') return { tap: { on: this.sunButton } };
    return { tap: { on: this.doneButton } };
  }

  // Taps ------------------------------------------------------------------------------------------

  private pick(g: JarGuess) {
    if (this.dead || this.busy || this.round.phase === 'after') return;
    this.pulse.set(this.cards[g], 1);
    const first = this.round.phase === 'guess';
    if (!this.round.pick(g)) return;
    sfx.pluck(7);
    this.pose();
    if (first) void this.ctx.instruct(JAR_ASK.test);
  }

  private async melt() {
    if (this.dead || this.busy) return;
    if (this.round.phase !== 'test') return void sfx.tick();
    this.round.sun();
    this.busy = true;
    this.poseControls();
    sfx.pop(7);
    await this.animateMelt();
    if (this.dead) return;
    this.busy = false;
    this.pose();
    void this.ctx.instruct('meltjar.result');
  }

  /** Replay melt: back to the ice with the same guess and weight, then the same melt and the same After reading. */
  private async replay() {
    if (this.dead || this.busy || !this.round.replay()) return;
    this.busy = true;
    this.showContents('ice');
    this.poseReadings(false);
    this.poseControls();
    await this.ctx.tw.wait(0.6);
    if (this.dead) return;
    await this.animateMelt();
    if (this.dead) return;
    this.busy = false;
    this.pose();
  }

  private async done() {
    if (this.dead || this.busy || !this.round.done()) return;
    this.busy = true;
    this.poseControls();
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.tw.wait(0.6);
    if (this.dead) return;
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [entryId('melt-freeze', 'sealed-jar')],
    });
  }

  /** Start again: the same jar and weight, the guess reopened; the hint total stays. */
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

  /** The ice slumps into a puddle on the jar's floor; the lid, the beam and the weight never move. */
  private async animateMelt() {
    const tw = this.ctx.tw;
    this.showContents('ice');
    this.water.alpha = 0;
    this.water.scale.set(0.3);
    sfx.whoosh();
    await Promise.all([
      tw.to(this.ice.scale, { x: 0.6, y: 0.1 }, { duration: 1.6, ease: ease.inOutSine }),
      tw.to(this.ice, { alpha: 0 }, { duration: 1.6 }),
      tw.to(this.water, { alpha: 1 }, { duration: 1.2, delay: 0.4 }),
      tw.to(this.water.scale, { x: 1, y: 1 }, { duration: 1.4, delay: 0.2, ease: ease.outQuad }),
    ]);
    if (this.dead) return;
    sfx.splash();
    this.showContents('water');
    this.poseReadings(true);
    await tw.wait(0.4);
  }

  private showContents(c: 'ice' | 'water') {
    for (const o of [this.ice, this.water, this.ice.scale, this.water.scale]) this.ctx.tw.kill(o);
    this.ice.alpha = c === 'ice' ? 1 : 0;
    this.ice.scale.set(1);
    this.water.alpha = c === 'water' ? 1 : 0;
    this.water.scale.set(1);
  }

  // Posing ----------------------------------------------------------------------------------------

  /** Draws the whole board exactly as the round says, with no animation. */
  private pose() {
    const r = this.round;
    this.showContents(r.contents);
    this.poseReadings(r.phase === 'after');
    this.poseControls();
  }

  private poseReadings(after: boolean) {
    const r = this.round;
    // After shows the melted jar's own reading from the totals, drawn ahead of the melt and shown once it is seen.
    const pics = [
      jarReadingArt(r.before, r.jarLeft, 'ice'),
      jarReadingArt(jarReading('water'), r.jarLeft, 'water'),
    ];
    this.readingPics.forEach((holder, i) => {
      for (const old of holder.removeChildren()) old.destroy({ children: true });
      holder.addChild(pics[i]);
    });
    // The After tile waits empty until the melt has been seen.
    const afterPic = pics[1];
    afterPic.visible = after;
  }

  private poseControls() {
    const r = this.round;
    const after = r.phase === 'after';
    for (const g of JAR_GUESSES) {
      const card = this.cards[g];
      card.alpha = after && r.guess !== g ? 0.4 : 1;
      card.eventMode = after || this.busy ? 'none' : 'static';
    }
    this.sunButton.visible = !after;
    this.sunButton.alpha = r.phase === 'test' ? 1 : 0.4;
    this.replayButton.visible = this.doneButton.visible = after && !this.busy;
    this.drawRing();
    this.drawGlow();
  }

  /** Her guess, ringed, and kept visible beside the result. */
  private drawRing() {
    const g = this.ring.clear();
    const guess = this.round.guess;
    if (!guess) return;
    const c = this.cards[guess];
    const k = c.scale.x;
    g.roundRect(c.x - 84 * k, c.y - 84 * k, 168 * k, 168 * k, 26).stroke({
      width: 7,
      color: swatch.yellow.line,
    });
  }

  /** A requested hint glows the sun while the guess is still open. */
  private drawGlow() {
    const g = this.glow.clear();
    const r = this.round;
    if (!r.hinted || r.phase === 'after' || r.finished) return;
    const b = this.sunButton;
    g.roundRect(b.x - 92, b.y - 92, 184, 184, 30).stroke({ width: 8, color: swatch.yellow.line });
  }

  // Layout ----------------------------------------------------------------------------------------

  resize(v: View) {
    const L = jarLayout(v);
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.teal.light)
      .rect(0, L.table.y + L.table.h - 20, v.w, v.h)
      .fill({ color: swatch.teal.fill, alpha: 0.18 });
    drawTable(this.table, L.table);
    const { x, y } = L.pivot;
    this.stand
      .clear()
      .poly([x, y, x - 46, y + 80, x + 46, y + 80])
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line, join: 'round' });
    this.beam.position.set(x, y);
    this.beam.rotation = jarTilt(this.round.before, this.round.jarLeft);
    drawPlank(this.plank.clear(), L.arm);
    const jarX = this.round.jarLeft ? -L.arm : L.arm;
    this.pans.forEach((p, i) => {
      const px = i === 0 ? -L.arm : L.arm;
      p.clear()
        .roundRect(px - 70, -32, 140, 20, 10)
        .fill(swatch.white.light)
        .stroke({ width: 5, color: swatch.white.line });
    });
    this.jar.position.set(jarX, -32);
    this.weight.position.set(-jarX, -32);
    L.readings.forEach((b, i) => {
      this.readings[i].position.set(b.x + b.w / 2, b.y + b.h / 2);
      this.readings[i].scale.set(b.w / 130);
    });
    const [l, rr] = L.readings;
    const ay = l.y + l.h / 2;
    const x0 = l.x + l.w + 10;
    const x1 = rr.x - 10;
    this.arrow
      .clear()
      .moveTo(x0, ay)
      .lineTo(x1, ay)
      .moveTo(x1 - 12, ay - 12)
      .lineTo(x1, ay)
      .lineTo(x1 - 12, ay + 12)
      .stroke({ width: 6, color: swatch.teal.line, cap: 'round', join: 'round' });
    JAR_GUESSES.forEach((g, i) => {
      const b = L.cards[i];
      this.cards[g].position.set(b.x + b.w / 2, b.y + b.h / 2);
      this.cards[g].scale.set(b.w / 150);
      this.base.set(this.cards[g], b.w / 150);
    });
    const at = (c: Container, b: { x: number; y: number; w: number; h: number }) =>
      c.position.set(b.x + b.w / 2, b.y + b.h / 2);
    at(this.sunButton, L.sun);
    at(this.replayButton, L.replay);
    at(this.doneButton, L.done);
    if (!this.busy) this.pose();
    else {
      this.drawRing();
      this.drawGlow();
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    // A part that has faded out is hidden, and shown again as it fades in (Pixi skips a container first drawn at alpha 0).
    for (const o of [this.ice, this.water]) o.visible = o.alpha > 0.001 || this.ctx.tw.busy(o);
    for (const [b, p] of this.pulse) {
      const next = Math.max(0, p - dt * 2.2);
      if (next === 0) this.pulse.delete(b);
      else this.pulse.set(b, next);
      b.scale.set((this.base.get(b) ?? 1) * (1 + 0.12 * Math.sin(next * Math.PI)));
    }
  }

  destroy() {
    this.dead = true;
  }
}
