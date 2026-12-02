// Keep House level 2 ("Their workplace"): drag each figure to where it works.
import { Container, Rectangle } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { figureArt, roomArt } from './art';
import { AT_WORK_SOUND, clearChildren, contains, KeepBase } from './base';
import {
  askYard,
  drop,
  glowTarget,
  startYard,
  workplaceOf,
  yardDone,
  yardTally,
  type Figure,
  type KeepLayout,
  type WorkplacesBrief,
  type YardState,
} from './logic';

export class YardGame extends KeepBase<WorkplacesBrief> {
  yards: YardState[];
  yardIndex = 0;
  held: Figure | null = null;
  figureNodes = new Map<Figure, { node: Container; drag: DragHandle }>();
  roomNodes: Container[] = [];

  constructor(ctx: GameContext, brief: WorkplacesBrief) {
    super(ctx, brief);
    this.yards = brief.yards.map(() => startYard());
  }

  get yard() {
    return this.yards[this.yardIndex];
  }

  get yardBrief() {
    return this.brief.yards[this.yardIndex];
  }

  get tally() {
    return yardTally(this.yards);
  }

  protected override isHolding() {
    return this.held !== null;
  }

  protected override releaseDrags() {
    for (const f of this.figureNodes.values()) f.drag.destroy();
    this.figureNodes.clear();
    this.held = null;
  }

  protected override resetNodes() {
    this.roomNodes = [];
  }

  protected buildBoard(l: KeepLayout) {
    const yb = this.yardBrief;
    this.roomNodes = l.rooms!.map((r) => {
      const node = new Container();
      node.position.set(r.x, r.y);
      node.hitArea = new Rectangle(0, 0, r.w, r.h);
      node.eventMode = 'none';
      this.board.addChild(node);
      return node;
    });
    this.redrawRooms();
    yb.figures.forEach((figure, i) => {
      const node = new Container();
      const placed = this.yard.placed[figure];
      if (placed) {
        const r = l.rooms![yb.rooms.indexOf(placed)];
        node.position.set(r.x + r.w / 2, r.y + r.h - 14);
        node.addChild(figureArt(figure, true));
        node.eventMode = 'none';
        this.board.addChild(node);
        return;
      }
      const s = l.slots![i];
      node.position.set(s.x + s.w / 2, s.y + s.h);
      node.addChild(figureArt(figure));
      node.hitArea = new Rectangle(-s.w / 2 - 6, -s.h - 6, s.w + 12, s.h + 12);
      this.board.addChild(node);
      const drag = draggable(node, this.ctx.tw, {
        onPick: () => {
          this.held = figure;
        },
        onDrop: (x, y) => this.dropFigure(figure, x, y),
      });
      this.figureNodes.set(figure, { node, drag });
    });
  }

  private redrawRooms() {
    const l = this.layoutNow;
    if (!l?.rooms) return;
    const yb = this.yardBrief;
    const g = glowTarget(yb, this.yard, this.held);
    yb.rooms.forEach((room, i) => {
      const node = this.roomNodes[i];
      clearChildren(node);
      const working = yb.figures.some((f) => this.yard.placed[f] === room);
      node.addChild(roomArt(room, l.rooms![i].w, l.rooms![i].h, working, g?.room === room && !this.busy));
    });
  }

  private dropFigure(figure: Figure, x: number, y: number): boolean {
    this.held = null;
    const l = this.layoutNow;
    if (!l?.rooms || this.finished) return false;
    const yb = this.yardBrief;
    const i = l.rooms.findIndex((r) => contains(r, x, y + 50, 10));
    if (i < 0) {
      this.redrawRooms();
      return false;
    }
    const room = yb.rooms[i];
    const r = drop(yb, this.yard, figure, room);
    this.yards[this.yardIndex] = r.state;
    if (r.taken) {
      void this.walkIn(figure, i);
      return true;
    }
    sfx.boing();
    void this.ctx.say(`kh.wrong.${figure}` as LineId).then(() => {
      if (r.glowed && this.alive) void this.ctx.say('kh.glow');
    });
    const node = this.roomNodes[i];
    void this.ctx.tw
      .to(node, { rotation: 0.04 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.25, ease: ease.outElastic }));
    this.redrawRooms();
    return false;
  }

  /** The figure walks into its room and its work starts. */
  private async walkIn(figure: Figure, roomIndex: number) {
    const epoch = this.epoch;
    const f = this.figureNodes.get(figure);
    const l = this.layoutNow;
    if (!f || !l?.rooms) return;
    this.busy = true;
    f.drag.enabled = false;
    f.node.eventMode = 'none';
    // One walk at a time: the other figures wait until this one is at work.
    for (const [other, o] of this.figureNodes)
      if (other !== figure && !this.yard.placed[other]) o.drag.enabled = false;
    const r = l.rooms[roomIndex];
    sfx.pluck(6);
    await this.ctx.tw.to(
      f.node.position,
      { x: r.x + r.w / 2, y: r.y + r.h - 14 },
      { duration: this.ctx.demo ? 0.3 : 0.5, ease: ease.inOutSine },
    );
    if (!this.live(epoch)) return;
    clearChildren(f.node);
    f.node.addChild(figureArt(figure, true));
    AT_WORK_SOUND[figure]();
    this.redrawRooms();
    void this.ctx.say(`kh.at-work.${figure}` as LineId);
    for (const [other, o] of this.figureNodes) if (!this.yard.placed[other]) o.drag.enabled = true;
    if (!yardDone(this.yardBrief, this.yard)) {
      this.busy = false;
      if (this.relayout) this.build();
      return;
    }
    await this.ctx.tw.wait(1.2);
    if (!this.live(epoch)) return;
    if (this.yardIndex + 1 >= this.yards.length) {
      this.celebrate();
      return;
    }
    this.yardIndex++;
    this.busy = false;
    this.build();
    void this.ctx.say('kh.next-yard');
  }

  askForHint() {
    if (this.finished || this.busy) return;
    this.yards[this.yardIndex] = askYard(this.yard);
    this.redrawRooms();
    void this.ctx.say('kh.help');
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    const l = this.layoutNow;
    const yb = this.yardBrief;
    const figure = yb.figures.find((f) => !this.yard.placed[f]);
    if (!figure) return null;
    const f = this.figureNodes.get(figure);
    const i = yb.rooms.indexOf(workplaceOf(figure));
    if (!f || i < 0) return null;
    return {
      drag: { on: f.node, y: -60 },
      to: { on: this.roomNodes[i], x: l.rooms![i].w / 2, y: l.rooms![i].h / 2 },
      pause: 0.9,
    };
  }
}
