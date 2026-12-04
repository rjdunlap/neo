import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { View } from '../../engine/view';
import type { GameContext } from '../types';
import type { Brief, TabletLayout } from './logic';

/**
 * What every River Tablets mode shares: the river backdrop, the board and its glow, the scene guards, relayout on
 * resize and the finish. `game.ts` holds levels 1–6 and `sign-game.ts` levels 7–8; `create()` in `game.ts` picks one.
 */
export abstract class TabletBase<B extends Brief = Brief> {
  /** An animation is running; inputs wait. */
  busy = false;
  finished = false;
  protected alive = true;
  protected epoch = 0;
  protected clock = 0;
  protected view: View;
  protected relayout = false;
  layoutNow: TabletLayout | null = null;
  hintLabel = 'Help';

  protected readonly backdrop: Backdrop;
  protected readonly board = new Container();
  protected readonly glow = new Graphics();

  constructor(
    protected readonly ctx: GameContext,
    readonly brief: B,
  ) {
    this.view = ctx.view;
    this.backdrop = new Backdrop(
      {
        sky: [0xcfe9f7, 0xfff6e0],
        hills: [0xd9c58f, 0xcfe0a3],
        horizon: 0.42,
        clouds: 2,
        sun: true,
        seed: 211,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  get level() {
    return this.brief.level;
  }

  /** Round totals so far, for a check or the finish. */
  abstract get tally(): { misses: number; hints: number };

  /** Clears the board and draws it again from the model for the current layout. */
  protected abstract build(): void;

  destroy() {
    this.alive = false;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (!this.layoutNow) return;
    if (this.busy || this.finished) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  /** A guard after every await: the scene is alive and nothing rebuilt the board meanwhile. */
  protected live(epoch: number) {
    return this.alive && epoch === this.epoch && !this.finished;
  }

  protected celebrate() {
    if (this.finished) return;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    const l = this.layoutNow;
    if (l)
      this.ctx.particles.burst(l.lineup.x + l.lineup.w / 2, l.lineup.y + 40, {
        colors: [swatch.yellow.fill, swatch.orange.fill, 0xffffff],
        count: 14,
      });
    const result = this.tally;
    void this.ctx.say('rt.done').then(() => {
      if (!this.alive || this.finished) return;
      this.finished = true;
      this.ctx.finish(result);
    });
  }
}
