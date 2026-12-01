import { Container } from 'pixi.js';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';

// The gameplay: a chunk of its own, loaded when a round opens (G3c). Never import ./index from here.
class Round implements Game {
  private readonly root = new Container();

  constructor(private readonly ctx: GameContext) {
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct('sample-safari.start');
    // TODO: seeded board, onTap/draggable input and immediate touch-down feedback.
    // Use ctx.own/ctx.listen for resources; ctx.alive guards async continuations.
    // Use progress/coach for deliberate miss/hint accounting and ctx.finish(tally).
    throw new Error('Scaffold: implement sample-safari before publishing this game');
  }

  update(_dt: number) {}
  resize(_view: View) {
    // TODO: layout from view; >=100-unit targets, pet/corner clearance, both orientations.
  }
  autotouch(_dt: number): TouchIntent | null {
    // TODO: return the next real touch, never mutate the board directly.
    return null;
  }
  destroy() {
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new Round(ctx);
