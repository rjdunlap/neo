import { Container, Graphics } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch } from '../../art/palette';
import type { GameContext } from '../types';
import type { Box } from './layout';
import { Button } from './ui';

/** Remove and destroy every child of a container. */
export function clear(c: Container) {
  for (const child of c.removeChildren()) child.destroy({ children: true });
}

export interface ShowState {
  /** Playing, or the round has bowed. */
  locked: boolean;
  /** A Watch or Premiere is playing (Watch turns into Stop). */
  running: boolean;
  /** The strip on screen has no shot to watch. */
  empty: boolean;
  /** Every slot of every movie is full, so Premiere is offered. */
  full: boolean;
  qualified: boolean;
  canUndo: boolean;
  /** A slot is selected for Return. */
  selected: boolean;
}

/**
 * Movie Night's show buttons for levels 4–8 (both `ShotShow` and `Viewfinder`): Watch (Stop while playing), Premiere
 * (Bow once the audience accepts), Undo and Return, with their drawn faces, plus the three-friend audience and the
 * accepted tick beside the request.
 */
export class ShowControls {
  readonly watch: Button;
  readonly premiere: Button;
  readonly undo: Button;
  readonly remove: Button;
  readonly audience: Container[] = [];

  constructor(
    private readonly ctx: GameContext,
    root: Container,
    on: { watch: () => void; premiere: () => void; undo: () => void; remove: () => void },
  ) {
    this.watch = new Button(120, 100, 'Watch', on.watch);
    this.premiere = new Button(120, 100, 'Premiere', on.premiere);
    this.undo = new Button(120, 100, 'Undo', on.undo);
    this.remove = new Button(120, 100, 'Return', on.remove);
    root.addChild(this.watch, this.premiere, this.undo, this.remove);
    this.undo.face.addChild(
      new Graphics()
        .moveTo(25, -8)
        .bezierCurveTo(20, -40, -22, -40, -23, -12)
        .lineTo(-34, -23)
        .moveTo(-23, -12)
        .lineTo(-9, -23)
        .stroke({ color: ink, width: 5 }),
    );
    this.remove.face.addChild(
      new Graphics()
        .roundRect(-32, -13, 64, 19, 4)
        .stroke({ color: ink, width: 4 })
        .moveTo(0, -40)
        .lineTo(0, -13)
        .lineTo(-9, -23)
        .moveTo(0, -13)
        .lineTo(9, -23)
        .stroke({ color: ink, width: 4 }),
    );
    for (const kind of ['frog', 'bear', 'bunny'] as const) {
      const c = kind === 'frog' ? frogArt() : new Critter(CRITTERS[kind]);
      c.scale.set(kind === 'frog' ? 0.6 : 0.25);
      c.eventMode = 'none';
      this.audience.push(c);
      root.addChild(c);
      if (c instanceof Critter) ctx.track(c);
    }
  }
  /** Watch, Premiere, Undo and Return, in that order. */
  get buttons() {
    return [this.watch, this.premiere, this.undo, this.remove];
  }
  place(controls: readonly Box[]) {
    this.buttons.forEach((b, i) => b.position.set(controls[i].x, controls[i].y));
  }
  /** Watch's play or stop face and Premiere's audience or bow face. */
  drawFaces(running: boolean, qualified: boolean) {
    this.watch.caption.text = running ? 'Stop' : 'Watch';
    clear(this.watch.face);
    this.watch.face.addChild(
      running
        ? new Graphics().rect(-17, -31, 34, 34).fill(ink)
        : new Graphics().poly([-17, -32, 19, -13, -17, 6]).fill(ink),
    );
    this.premiere.caption.text = qualified ? 'Bow' : 'Premiere';
    clear(this.premiere.face);
    if (qualified)
      this.premiere.face.addChild(
        new Graphics()
          .circle(0, -34, 7)
          .fill(ink)
          .moveTo(0, -27)
          .lineTo(13, -10)
          .lineTo(30, -21)
          .moveTo(13, -10)
          .lineTo(-18, -4)
          .moveTo(13, -10)
          .lineTo(8, 6)
          .stroke({ color: ink, width: 5 }),
      );
    else
      for (const x of [-25, 0, 25])
        this.premiere.face.addChild(
          new Graphics()
            .circle(x, -30, 8)
            .fill(ink)
            .roundRect(x - 10, -20, 20, 23, 5)
            .fill(ink),
        );
  }
  refresh(s: ShowState) {
    const watchOff = s.empty && !s.running;
    this.watch.eventMode = watchOff ? 'none' : 'static';
    this.watch.alpha = watchOff ? 0.4 : 1;
    const premiereOn = !s.locked && (s.full || s.qualified);
    this.premiere.eventMode = premiereOn ? 'static' : 'none';
    this.premiere.alpha = premiereOn ? 1 : 0.4;
    this.undo.eventMode = this.remove.eventMode = s.locked ? 'none' : 'static';
    this.undo.alpha = s.locked || !s.canUndo ? 0.4 : 1;
    this.remove.alpha = s.locked || !s.selected ? 0.4 : 1;
  }
  /** The audience beside the request at (x, y), happy once accepted, and the accepted tick. */
  drawAudience(request: Container, x: number, y: number, qualified: boolean) {
    if (qualified) {
      const check = new Graphics()
        .moveTo(-14, 0)
        .lineTo(-4, 12)
        .lineTo(16, -14)
        .stroke({ color: swatch.green.line, width: 8, cap: 'round', join: 'round' });
      check.position.set(x + 215, y);
      request.addChild(check);
    }
    this.audience.forEach((a, i) => {
      a.position.set(x - 310 + i * 62, y + 45);
      if (a instanceof Critter) a.setMood(qualified ? 'happy' : 'calm');
    });
  }
  /** A drag let go of outside the canvas, a cancelled pointer or a lost window all cancel it. */
  listenOutside(cancel: () => void) {
    const outsideUp = (e: PointerEvent) => {
      if (!(e.target instanceof HTMLCanvasElement)) {
        cancel();
        return;
      }
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancel();
    };
    this.ctx.listen(window, 'pointercancel', cancel, true);
    this.ctx.listen(window, 'pointerup', outsideUp, true);
    this.ctx.listen(window, 'blur', cancel);
  }
  destroy() {
    this.audience.forEach((a) => {
      if (a instanceof Critter) this.ctx.untrack(a);
    });
  }
}
