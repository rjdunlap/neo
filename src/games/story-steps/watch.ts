import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { replayArt } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { storyCard } from './art';
import { watchLayout } from './layout';
import { nextWatchSlot, pictureText, STORIES, watchPuzzle } from './logic';

/**
 * Press the picture to watch (level 16, dive 0b): three cards that play in order when tapped. A story told, not
 * asked — there is no wrong tap, no miss and no hint.
 */
export class WatchStory implements Game {
  readonly puzzle;
  readonly slots: Container[] = [];
  revealed = 0;
  private readonly background = new Graphics();
  private readonly panel = new Graphics();
  private readonly path = new Graphics();
  private readonly glow = new Graphics();
  private readonly replay: RoundButton;
  private busy = false;
  private done = false;
  private alive = true;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.puzzle = watchPuzzle(ctx.rng);
    this.replay = new RoundButton(replayArt(), swatch.yellow, 50, () => {
      if (!this.done && !this.busy) void this.readTold();
    });
    for (const node of [this.background, this.panel, this.path, this.glow]) node.eventMode = 'none';
    ctx.stage.addChild(this.background, this.panel, this.path, this.replay);
    this.puzzle.sequence.forEach((card, i) => {
      const slot = new Container();
      slot.hitArea = new Rectangle(-82, -82, 164, 164);
      slot.addChild(storyCard(card));
      onTap(slot, () => void this.tapCard(i));
      this.slots.push(slot);
      ctx.stage.addChild(slot);
    });
    ctx.stage.addChild(this.glow);
    this.drawCards();
  }

  start() {
    this.instruction();
  }

  private instruction() {
    void this.ctx.instruct('story.watch.start', { story: STORIES[this.puzzle.story].name });
  }

  private async tapCard(index: number) {
    if (!this.alive || this.done || this.busy) return;
    if (index < this.revealed) {
      this.busy = true;
      sfx.tick();
      const spoken = this.ctx.say('story.step', { step: pictureText(this.puzzle.sequence[index]) });
      await this.popCard(index);
      await spoken;
      if (!this.alive) return;
      this.busy = false;
      return;
    }
    const stepIndex = nextWatchSlot(this.revealed, this.slots.length);
    if (stepIndex === null) return;
    this.busy = true;
    this.revealed++;
    this.drawCards();
    this.drawGlow();
    const slot = this.slots[stepIndex];
    sfx.bell(5 + stepIndex, 0.3);
    this.ctx.particles.burst(slot.x, slot.y, {
      colors: [swatch.yellow.fill, swatch.teal.fill],
      count: 14,
    });
    const spoken = this.ctx.say('story.step', { step: pictureText(this.puzzle.sequence[stepIndex]) });
    await this.popCard(stepIndex);
    await spoken;
    if (!this.alive) return;
    this.busy = false;
    if (this.revealed === this.slots.length) {
      this.done = true;
      this.drawGlow();
      await this.ctx.tw.wait(0.8);
      if (this.alive) this.ctx.finish({ misses: 0, hints: 0 });
    }
  }

  private async popCard(index: number) {
    const slot = this.slots[index];
    this.ctx.tw.kill(slot.scale);
    slot.scale.set(0.82);
    await this.ctx.tw.to(slot.scale, { x: 1.14, y: 1.14 }, { duration: 0.25 });
    if (!this.alive) return;
    await this.ctx.tw.to(slot.scale, { x: 1, y: 1 }, { duration: 0.22 });
  }

  private async readTold() {
    if (!this.alive || this.busy || this.done) return;
    if (this.revealed === 0) {
      this.instruction();
      return;
    }
    this.busy = true;
    for (let i = 0; i < this.revealed; i++) {
      const slot = this.slots[i];
      this.glow
        .clear()
        .roundRect(slot.x - 91, slot.y - 91, 182, 182, 24)
        .stroke({ width: 7, color: swatch.yellow.line });
      await this.ctx.say('story.step', { step: pictureText(this.puzzle.sequence[i]) });
      if (!this.alive) return;
      await this.ctx.tw.wait(0.4);
    }
    this.busy = false;
    this.drawGlow();
    this.instruction();
  }

  private drawCards() {
    this.slots.forEach((slot, i) => {
      if (i < this.revealed) {
        slot.alpha = 1;
        if (!this.busy || i !== this.revealed - 1) slot.scale.set(1);
      } else if (i === this.revealed) {
        slot.alpha = 1;
        slot.scale.set(1);
      } else {
        slot.alpha = 0.45;
        slot.scale.set(0.92);
      }
    });
  }

  resize(v: View) {
    const L = watchLayout(v);
    this.background.clear().rect(0, 0, v.w, v.h).fill(swatch.teal.light);
    this.panel.clear().roundRect(L.panel.x, L.panel.y, L.panel.w, L.panel.h, 35).fill(cream);
    this.slots.forEach((slot, i) => slot.position.set(L.slots[i].x, L.slots[i].y));
    const p = this.path.clear();
    for (const a of L.arrows)
      p.moveTo(a.x - 8, a.y - 13)
        .lineTo(a.x + 5, a.y)
        .lineTo(a.x - 8, a.y + 13)
        .stroke({ width: 5, color: swatch.teal.line });
    this.replay.position.set(L.replay.x, L.replay.y);
    this.drawGlow();
  }

  private drawGlow() {
    this.glow.clear();
    if (this.done) return;
    const next = nextWatchSlot(this.revealed, this.slots.length);
    if (next === null) return;
    const slot = this.slots[next];
    this.glow
      .roundRect(slot.x - 91, slot.y - 91, 182, 182, 24)
      .stroke({ width: 7, color: swatch.yellow.line });
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.75 + 0.25 * Math.sin(this.clock * 3);
  }

  /** The ghost finger on the how-to card and in fingerdemo: tap each of the three pictures in order. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.done || this.busy || !this.alive) return null;
    const next = nextWatchSlot(this.revealed, this.slots.length);
    return next === null ? null : { tap: { on: this.slots[next] } };
  }

  destroy() {
    this.alive = false;
    this.slots.forEach((slot) => this.ctx.tw.kill(slot.scale));
  }
}
