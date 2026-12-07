import { Circle, Container, Graphics } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { paperRect, U } from '../../art/paper';
import { sfx } from '../../audio/sfx';
import { TANGRAM_MAX_PIECES, TANGRAM_MIN_PIECES } from '../../content/creations';
import { draggable, type DragHandle } from '../../engine/drag';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { againIcon, arrowIcon, flipIcon } from '../../ui/icons';
import type { Game, GameContext, TouchIntent } from '../types';
import { shape } from './common';
import { townLayout } from './layout';
import {
  buildFor,
  clampToBoard,
  PICTURE_BOX,
  snapPlacement,
  toCreation,
  TRAY_COLORS,
  type PlacedTangramPiece,
  type Pt,
  type Shape,
} from './logic';
import { selectRing } from './ring';

/** A shape she is handling: the next one waiting on a tray stack, or one on the board. */
interface Bit {
  piece: PlacedTangramPiece;
  node: Container;
  art: Graphics;
  drag: DragHandle;
  onBoard: boolean;
  stack: number;
}
/** A dragged board shape let go this far below the board leaves it (back to the tray). */
const OFF_BOARD = PICTURE_BOX.bottom + 40;
/** A tray shape dropped this near the board lands on it (it is then kept on the board and snapped). */
const NEAR_BOARD = 60;
/** Where a tapped tray shape lands: the board spot furthest from the shapes already there. */
const TAP_SPOTS: readonly Pt[] = [
  { x: 0, y: -10 },
  { x: -110, y: -10 },
  { x: 110, y: -10 },
  { x: 0, y: -120 },
  { x: 0, y: 100 },
  { x: -110, y: 100 },
  { x: 110, y: 100 },
  { x: -110, y: -120 },
  { x: 110, y: -120 },
];

/**
 * Build and keep (level 12, school): a blank board and four reusable shape stacks. She builds any picture: shapes snap
 * along edges and corners, turn and flip freely, and leave the board when dragged back down. The green arrow finishes
 * once two or more shapes sit on the board, and the shell offers to hang the picture in the treehouse. Nothing is wrong.
 */
export class TangramBuild implements Game {
  readonly plan;
  readonly placed: Bit[] = [];
  /** The shape waiting on each tray stack (a fresh one appears as soon as one is taken). */
  readonly tops: Bit[] = [];
  readonly board = new Container();
  readonly turn: RoundButton;
  readonly flip: RoundButton;
  readonly finishButton: RoundButton;
  private readonly bg = new Graphics();
  private readonly mat = new Graphics();
  private readonly layer = new Container();
  private readonly ring = new Graphics();
  private readonly stackBacks: Graphics[] = [];
  private trayAt: Pt[] = [];
  selected: Bit | null = null;
  done = false;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.plan = buildFor(ctx.level, ctx.rng);
    this.ring.eventMode = this.mat.eventMode = 'none';
    // The soft blank mat: the board's whole room, with no outline or shadow to copy.
    const { x, top, bottom } = PICTURE_BOX;
    paperRect(this.mat, -x - 10, top - 10, 2 * x + 20, bottom - top + 20, 22, 0xfffbf0, {
      amp: 0.6 * U,
      seed: 12,
    });
    this.board.addChild(this.mat, this.layer, this.ring);
    ctx.stage.addChild(this.bg, this.board);
    const shapes = this.plan.trayShapes ?? [];
    shapes.forEach((s, i) => {
      // The stack under the waiting shape: one more of it, a little lower, so the tray reads as "more where that came from".
      const back = shape(s, TRAY_COLORS[i]);
      back.alpha = 0.45;
      back.eventMode = 'none';
      this.stackBacks.push(back);
      ctx.stage.addChild(back);
      this.tops.push(this.makeTop(i, s));
    });
    this.turn = new RoundButton(againIcon(), swatch.blue, 50, () =>
      this.change((p) => (p.turns = (p.turns + 1) % 4)),
    );
    this.flip = new RoundButton(flipIcon(), swatch.purple, 50, () => this.change((p) => (p.flip = !p.flip)));
    this.finishButton = new RoundButton(arrowIcon(1), swatch.green, 50, () => this.tryFinish());
    ctx.stage.addChild(this.turn, this.flip, this.finishButton);
  }

  private makeTop(stack: number, s: Shape): Bit {
    const node = new Container(),
      art = shape(s, TRAY_COLORS[stack]);
    node.addChild(art);
    node.hitArea = new Circle(0, 0, 75);
    const at = this.trayAt[stack];
    if (at) node.position.set(at.x, at.y);
    this.ctx.stage.addChild(node);
    const bit: Bit = {
      piece: { shape: s, turns: 0, color: TRAY_COLORS[stack], x: 0, y: 0 },
      node,
      art,
      drag: null!,
      onBoard: false,
      stack,
    };
    bit.drag = draggable(node, this.ctx.tw, {
      onPick: () => {
        if (this.done) return;
        sfx.tick();
        if (bit.onBoard) {
          this.selected = bit;
          this.ring.clear();
        } else if (this.placed.length >= TANGRAM_MAX_PIECES) void this.ctx.say('tangrambuild.full');
      },
      onDrop: (x, y) => (bit.onBoard ? this.moveOnBoard(bit, x, y) : this.dropFromTray(bit, x, y)),
    });
    if (at) bit.drag.home = { ...at };
    node.alpha = this.placed.length >= TANGRAM_MAX_PIECES ? 0.5 : 1;
    return bit;
  }

  /** The other shapes on the board, for snapping one that moves. */
  private others(bit: Bit) {
    return this.placed.filter((b) => b !== bit).map((b) => b.piece);
  }

  private dropFromTray(bit: Bit, x: number, y: number): boolean {
    if (this.done || this.placed.length >= TANGRAM_MAX_PIECES) return false;
    let local = { x: x - this.board.x, y: y - this.board.y };
    if (bit.drag.tapped) local = this.freeSpot();
    else if (
      Math.abs(local.x) > PICTURE_BOX.x + NEAR_BOARD ||
      local.y < PICTURE_BOX.top - NEAR_BOARD ||
      local.y > PICTURE_BOX.bottom + NEAR_BOARD
    )
      return false;
    const at = snapPlacement(bit.piece, local.x, local.y, this.others(bit));
    bit.onBoard = true;
    this.layer.addChild(bit.node);
    this.settle(bit, at);
    this.placed.push(bit);
    this.selected = bit;
    if (at.snapped) sfx.bell(5 + (this.placed.length % 5), 0.25);
    // A fresh shape waits on the stack she took this one from.
    this.tops[bit.stack] = this.makeTop(bit.stack, bit.piece.shape);
    this.dimTray();
    this.drawRing();
    return true;
  }

  private moveOnBoard(bit: Bit, x: number, y: number): boolean {
    if (this.done) return false;
    if (bit.drag.tapped) {
      // A still tap only picks it: it stays where it was.
      this.settle(bit, bit.piece);
      this.drawRing();
      return true;
    }
    if (y > OFF_BOARD) {
      // Dragged back down to the tray: it leaves the board.
      bit.drag.destroy();
      bit.node.destroy({ children: true });
      this.placed.splice(this.placed.indexOf(bit), 1);
      this.selected = this.placed[this.placed.length - 1] ?? null;
      this.dimTray();
      this.drawRing();
      return true;
    }
    const at = snapPlacement(bit.piece, x, y, this.others(bit));
    this.settle(bit, at);
    if (at.snapped) sfx.bell(5 + (this.placed.length % 5), 0.25);
    this.drawRing();
    return true;
  }

  /** Puts a board shape at a spot (board units) and makes that its home. */
  private settle(bit: Bit, at: Pt) {
    bit.piece.x = at.x;
    bit.piece.y = at.y;
    bit.drag.home = { x: at.x, y: at.y };
    this.ctx.tw.kill(bit.node);
    bit.node.position.set(at.x, at.y);
  }

  private freeSpot(): Pt {
    let best = TAP_SPOTS[0],
      room = -1;
    for (const s of TAP_SPOTS) {
      const near = Math.min(
        Infinity,
        ...this.placed.map((b) => Math.hypot(b.piece.x - s.x, b.piece.y - s.y)),
      );
      if (near > room + 1e-9) {
        best = s;
        room = near;
      }
    }
    return best;
  }

  /** Turn or flip the picked shape (mirror first, then turn, as the rule reads it), kept on the board. */
  private change(edit: (p: PlacedTangramPiece) => void) {
    const bit = this.selected;
    if (this.done || !bit || !bit.onBoard || bit.drag.dragging) return;
    edit(bit.piece);
    this.pose(bit);
    this.settle(bit, clampToBoard(bit.piece, bit.piece.x, bit.piece.y));
    sfx.tick();
    this.drawRing();
  }

  private pose(bit: Bit) {
    bit.art.scale.x = bit.piece.flip ? -1 : 1;
    bit.art.rotation = (bit.piece.turns * Math.PI) / 2;
  }

  private dimTray() {
    const full = this.placed.length >= TANGRAM_MAX_PIECES;
    for (const t of this.tops) t.node.alpha = full ? 0.5 : 1;
    for (const b of this.stackBacks) b.alpha = full ? 0.22 : 0.45;
  }

  private drawRing() {
    this.ring.clear();
    const bit = this.selected;
    if (bit && bit.onBoard && !this.done) selectRing(this.ring, bit.piece.x, bit.piece.y, 112);
  }

  private tryFinish() {
    if (this.done) return;
    if (this.placed.length < TANGRAM_MIN_PIECES) {
      sfx.tick();
      void this.ctx.say('tangrambuild.more');
      return;
    }
    this.done = true;
    for (const b of [...this.placed, ...this.tops]) b.drag.enabled = false;
    this.ring.clear();
    sfx.bell(7, 0.4);
    sfx.sparkle();
    void this.ctx.say('tangram.build-done');
    const creation = toCreation(this.placed.map((b) => b.piece)) ?? undefined;
    void this.ctx.tw.wait(1.2).then(() => this.ctx.finish({ misses: 0, hints: 0, creation }));
  }

  start() {
    void this.ctx.instruct('tangrambuild.start');
  }

  resize(v: View) {
    const l = townLayout(v, this.tops.length);
    this.bg.clear().rect(0, 0, v.w, v.h).fill(swatch.blue.light);
    paperRect(this.bg, l.panel.x, l.panel.y, l.panel.w, l.panel.h, 25, cream, { amp: 0.7 * U, seed: 6 });
    this.board.position.set(l.board.x, l.board.y);
    this.turn.position.set(l.turn.x, l.turn.y);
    // The flip takes the help button's place: this round has no help, since nothing in it is wrong.
    this.flip.position.set(l.help.x, l.help.y);
    this.finishButton.position.set(l.check.x, l.check.y);
    this.trayAt = l.tray;
    this.tops.forEach((t, i) => {
      t.drag.home = { ...l.tray[i] };
      this.stackBacks[i].position.set(l.tray[i].x + 10, l.tray[i].y + 10);
      if (!t.drag.dragging) {
        this.ctx.tw.kill(t.node);
        t.node.position.set(l.tray[i].x, l.tray[i].y);
      }
    });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.done) for (const b of this.placed) b.node.scale.set(1 + 0.05 * Math.sin(this.clock * 5));
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger builds a little house (a square, then a roof that snaps onto its top edge) and finishes. */
  autotouch(): TouchIntent | null {
    if (this.done || this.tops.some((t) => t.drag.dragging) || this.placed.some((b) => b.drag.dragging))
      return null;
    const goal: readonly [number, Pt][] = [
      [0, { x: 0, y: 70 }],
      [1, { x: 0, y: -60 }],
    ];
    const next = goal[this.placed.length];
    if (next) return { drag: { on: this.tops[next[0]].node }, to: { on: this.board, ...next[1] } };
    return { tap: { on: this.finishButton } };
  }

  destroy() {
    for (const b of [...this.placed, ...this.tops]) b.drag.destroy();
  }
}
