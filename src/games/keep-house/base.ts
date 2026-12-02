// Shared base class and helpers for Keep House's six mode classes (codebase item 9).
import { Container, Graphics } from 'pixi.js';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { keepLayout, type Brief, type Figure, type KeepLayout, type Rect } from './logic';

export const AT_WORK_SOUND: Record<Figure, () => void> = {
  cook: () => sfx.squish(),
  groom: () => sfx.brush(),
  ringer: () => sfx.bell(9),
  steward: () => sfx.knock(),
  horse: () => sfx.munch(),
  hens: () => sfx.animal('cluck'),
};

/** The castle's own bell, step by step, as the Finish sound. */
export const BELL_STEPS = [4, 7, 9];

export const contains = (r: Rect, x: number, y: number, pad = 0) =>
  x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;

export function clearChildren(c: Container) {
  for (const ch of c.removeChildren()) ch.destroy({ children: true });
}

export abstract class KeepBase<B extends Brief> implements Game {
  busy = false;
  finished = false;
  protected alive = true;
  protected epoch = 0;
  protected clock = 0;
  protected relayout = false;
  protected view: View;
  layoutNow: KeepLayout | null = null;

  protected readonly backdrop: Backdrop;
  readonly board = new Container();
  protected readonly glow = new Graphics();
  protected readonly walkLayer = new Container();

  hintLabel = 'Help';

  constructor(
    readonly ctx: GameContext,
    readonly brief: B,
  ) {
    this.view = ctx.view;
    this.backdrop = new Backdrop(
      {
        sky: [0xd6ecf7, 0xfff6e0],
        hills: [0xb9dc9a, 0xa3cf85, 0x8fc277],
        horizon: 0.38,
        clouds: 2,
        sun: true,
        seed: 311,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.walkLayer.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  get level() {
    return this.brief.level;
  }

  abstract get tally(): { misses: number; hints: number };

  start() {
    this.build();
    void this.ctx.instruct(`kh.instruct.${this.level}` as LineId);
    if (this.level >= 5) void this.ctx.say(`kh.history.${this.level}` as LineId);
    else if (this.level >= 2) void this.ctx.say('kh.history');
    this.onStart();
  }

  destroy() {
    this.alive = false;
    this.releaseDrags();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (!this.layoutNow) return;
    if (this.busy || this.finished || this.isHolding()) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  /** A guard after every await: the scene is alive and nothing rebuilt the board meanwhile. */
  protected live(epoch: number) {
    return this.alive && epoch === this.epoch && !this.finished;
  }

  protected build() {
    this.epoch++;
    this.relayout = false;
    this.releaseDrags();
    this.resetNodes();
    this.glow.removeFromParent();
    this.walkLayer.removeFromParent();
    clearChildren(this.walkLayer);
    clearChildren(this.board);
    if (this.finished) return;
    const l = keepLayout(this.brief, this.view);
    this.layoutNow = l;
    if (!l) return;
    this.buildBoard(l);
    this.board.addChild(this.walkLayer, this.glow);
  }

  protected celebrate() {
    if (this.finished) return;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    const result = this.tally;
    void this.ctx.say('kh.done').then(() => {
      if (!this.alive || this.finished) return;
      this.finished = true;
      this.ctx.finish(result);
    });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished && !this.isHolding()) this.build();
    this.glow.clear();
    this.onUpdate(dt);
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  protected isHolding() {
    return false;
  }
  protected releaseDrags() {}
  protected resetNodes() {}
  protected onStart() {}
  protected onUpdate(_dt: number) {}
  protected abstract buildBoard(l: KeepLayout): void;
  abstract askForHint(): void;
  abstract autotouch(): TouchIntent | null;
}
