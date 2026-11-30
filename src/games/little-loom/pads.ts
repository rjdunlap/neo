import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { onTap, palmOnGlass } from '../../engine/input';
import type { GameContext } from '../types';
import { finish } from '../../ui/buttons';

/** A Little Loom button: a raised face that takes no touch itself, and a rim for selection and help glows. */
export class Pad extends Container {
  readonly face = new Container();
  readonly rim = new Graphics();
  constructor(w: number, h: number) {
    super();
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    this.addChild(finish({ w, h, corner: 20 }, swatch.brown, cream), this.face, this.rim);
    this.face.eventMode = this.rim.eventMode = 'none';
  }
}

/** A pedal or card's lifted threads as line glyphs: tall and thick for up, short and thin for down. */
export const glyph = (lift: readonly boolean[]) => {
  const g = new Graphics();
  lift.forEach((up, c) =>
    g
      .moveTo(-48 + c * 19, up ? -29 : 0)
      .lineTo(-48 + c * 19, up ? 0 : 29)
      .stroke({ color: ink, width: up ? 8 : 3 }),
  );
  return g;
};

/**
 * Press-then-release for every Little Loom button: touch-down dims the pad at once, release inside acts, and a cancel,
 * a release outside the canvas, a blur or leaving the pad drops the press. One press at a time; palms do nothing.
 */
export class Presser {
  private held: { node: Container; id: number; action: () => void } | null = null;
  constructor(
    ctx: GameContext,
    /** Whether a press may start or act now (not busy, finished or destroyed). */
    private readonly ready: () => boolean,
    /** Called after a press is dropped or released, so the scene can clear a preview. */
    private readonly dropped: () => void = () => {},
  ) {
    ctx.listen(window, 'pointercancel', this.cancel, true);
    ctx.listen(window, 'pointerup', this.outside, true);
    ctx.listen(window, 'blur', this.cancel);
  }
  readonly cancel = () => {
    if (this.held) this.held.node.alpha = 1;
    this.held = null;
    this.dropped();
  };
  private readonly outside = (e: PointerEvent) => {
    if (!(e.target instanceof HTMLCanvasElement)) {
      this.cancel();
      return;
    }
    const b = e.target.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) this.cancel();
  };
  bind(node: Container, action: () => void, down?: () => void) {
    onTap(
      node,
      (e) => {
        if (!this.ready() || this.held) return;
        node.alpha = 0.65;
        this.held = { node, id: e.pointerId, action };
        down?.();
      },
      { cooldown: 0 },
    );
    const up = (e: FederatedPointerEvent) => {
      const h = this.held;
      if (!h || h.node !== node || h.id !== e.pointerId) return;
      const p = node.toLocal(e.global);
      const inside = node.hitArea?.contains(p.x, p.y);
      this.cancel();
      if (inside && !palmOnGlass() && this.ready()) h.action();
    };
    node.on('pointerup', up);
    node.on('pointerupoutside', () => this.cancel());
    node.on('pointerout', () => this.cancel());
  }
}

/** The Undo row button's curled arrow. */
export const undoArrow = () =>
  new Graphics()
    .moveTo(26, 14)
    .arc(0, 0, 30, 0.5, -Math.PI * 1.1, true)
    .stroke({ color: ink, width: 8 })
    .poly([-34, -34, -34, -2, -2, -18])
    .fill(ink);

/** The shuttle pad's wooden shuttle. */
export const shuttleFace = () =>
  new Graphics()
    .poly([-55, 0, -25, -22, 27, -22, 55, 0, 27, 22, -25, 22])
    .fill(wood.fill)
    .stroke({ color: wood.line, width: 4 });
