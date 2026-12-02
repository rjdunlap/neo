// Keep House level 4 ("Plan the keep"): lay out the rooms on the 3 × 3 castle grid, then ring the bell.
import { Container, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { bellArt, cellArt, figureArt, needArt, tileArt } from './art';
import { BELL_STEPS, clearChildren, contains, KeepBase } from './base';
import {
  allPlaced,
  askPlan,
  CELL,
  centre,
  hintFor,
  movePlan,
  NEEDS,
  PLAN_ROOMS,
  planTally,
  ringBell,
  solutions,
  startPlan,
  TILE,
  type Figure,
  type KeepLayout,
  type Move,
  type PlanBrief,
  type PlanRoom,
  type PlanState,
  type Rect,
} from './logic';

export class PlanGame extends KeepBase<PlanBrief> {
  plans: PlanState[];
  planIndex = 0;
  heldRoom: PlanRoom | null = null;
  cellNodes: Container[] = [];
  planTiles = new Map<PlanRoom, { node: Container; drag: DragHandle }>();
  cardNodes: Container[] = [];
  bellNode: Container | null = null;
  /** The last bell's verdict per need, shown on the cards until she moves a room. */
  private verdict: Map<number, boolean> | null = null;

  constructor(ctx: GameContext, brief: PlanBrief) {
    super(ctx, brief);
    this.plans = brief.boards.map(() => startPlan());
  }

  get plan() {
    return this.plans[this.planIndex];
  }

  get boardNow() {
    return this.brief.boards[this.planIndex];
  }

  get tally() {
    return planTally(this.plans);
  }

  protected override isHolding() {
    return this.heldRoom !== null;
  }

  protected override releaseDrags() {
    for (const t of this.planTiles.values()) t.drag.destroy();
    this.planTiles.clear();
    this.heldRoom = null;
  }

  protected override resetNodes() {
    this.cellNodes = [];
    this.cardNodes = [];
    this.bellNode = null;
  }

  protected buildBoard(l: KeepLayout) {
    this.cellNodes = l.cells!.map((r) => {
      const node = new Container();
      node.position.set(r.x, r.y);
      node.eventMode = 'none';
      this.board.addChild(node);
      return node;
    });
    this.cardNodes = l.cards!.map((r, i) => {
      const node = new Container();
      node.position.copyFrom(centre(r));
      node.hitArea = new Rectangle(-r.w / 2 - 4, -r.h / 2 - 4, r.w + 8, r.h + 8);
      onTap(node, () => this.sayNeed(i + 1), { cooldown: 400 });
      this.board.addChild(node);
      return node;
    });
    const bell = new Container();
    const br = l.bell!;
    bell.position.copyFrom(centre(br));
    bell.hitArea = new Rectangle(-br.w / 2 - 8, -br.h / 2 - 8, br.w + 16, br.h + 16);
    onTap(bell, () => this.ring(), { cooldown: 500 });
    this.board.addChild(bell);
    this.bellNode = bell;
    this.redrawCells();
    this.redrawCards();
    this.redrawBell();
    PLAN_ROOMS.forEach((room) => {
      const node = new Container();
      node.addChild(tileArt(room, TILE.w));
      node.hitArea = new Rectangle(-TILE.w / 2 - 8, -TILE.h / 2 - 8, TILE.w + 16, TILE.h + 16);
      node.position.copyFrom(this.tileHome(room));
      this.board.addChild(node);
      const drag = draggable(node, this.ctx.tw, {
        onPick: () => {
          this.heldRoom = room;
          this.redrawCells();
        },
        onMove: () => this.redrawCells(),
        onDrop: (x, y) => this.dropRoom(room, x, y),
      });
      drag.enabled = !this.plan.done;
      this.planTiles.set(room, { node, drag });
    });
  }

  private cellKind(c: number): 'ground' | 'well' | 'gate' | 'cool' | 'sunny' | 'cool-sunny' {
    const b = this.boardNow;
    if (c === b.well) return 'well';
    if (c === b.gate) return 'gate';
    const sunny = b.sunny.includes(c);
    if (c === b.cool) return sunny ? 'cool-sunny' : 'cool';
    return sunny ? 'sunny' : 'ground';
  }

  private redrawCells() {
    const l = this.layoutNow;
    if (!l?.cells) return;
    const held = this.heldRoom ? this.planTiles.get(this.heldRoom)?.node : null;
    const hint = this.plan.hinted && !this.plan.done ? hintFor(this.boardNow, this.plan.layout) : null;
    this.cellNodes.forEach((node, c) => {
      clearChildren(node);
      const kind = this.cellKind(c);
      const lit = !!held && kind !== 'well' && kind !== 'gate' && contains(l.cells![c], held.x, held.y, 10);
      node.addChild(cellArt(CELL, kind, lit, hint?.to === c));
    });
  }

  private redrawCards() {
    const l = this.layoutNow;
    if (!l?.cards) return;
    this.cardNodes.forEach((node, i) => {
      clearChildren(node);
      node.addChild(
        needArt(i + 1, l.cards![i].w, l.cards![i].h, this.verdict ? (this.verdict.get(i + 1) ?? null) : null),
      );
    });
  }

  private redrawBell() {
    const l = this.layoutNow;
    if (!l?.bell || !this.bellNode) return;
    clearChildren(this.bellNode);
    this.bellNode.addChild(bellArt(l.bell.w, l.bell.h, allPlaced(this.plan.layout) && !this.plan.done));
  }

  /** Where a room tile rests: its cell, or its tray slot. */
  private tileHome(room: PlanRoom) {
    const l = this.layoutNow!;
    const c = this.plan.layout[room];
    return centre(c === undefined ? l.tray![PLAN_ROOMS.indexOf(room)] : l.cells![c]);
  }

  /** Every tile to its home (after a move, a swap or a return), the glow recomputed. */
  private settleTiles(animated = true) {
    for (const [room, t] of this.planTiles) {
      const home = this.tileHome(room);
      t.drag.home = home;
      if (t.node.x !== home.x || t.node.y !== home.y) {
        if (animated)
          void this.ctx.tw.to(
            t.node.position,
            { x: home.x, y: home.y },
            { duration: 0.3, ease: ease.outQuad },
          );
        else t.node.position.set(home.x, home.y);
      }
    }
    this.redrawCells();
    this.redrawBell();
  }

  private dropRoom(room: PlanRoom, x: number, y: number): boolean {
    this.heldRoom = null;
    const l = this.layoutNow;
    if (!l?.cells || this.finished || this.plan.done) {
      this.redrawCells();
      return false;
    }
    const c = l.cells.findIndex((r) => contains(r, x, y, 10));
    let move: Move | null = null;
    if (c >= 0 && c !== this.boardNow.well && c !== this.boardNow.gate) move = { room, to: c };
    else if (c < 0 && l.tray!.some((r) => contains(r, x, y, 60))) move = { room, to: 'tray' };
    if (!move) {
      this.settleTiles();
      return false;
    }
    this.plans[this.planIndex] = movePlan(this.boardNow, this.plan, move);
    this.verdict = null;
    this.redrawCards();
    sfx.pop(move.to === 'tray' ? 4 : 8);
    this.settleTiles();
    return true;
  }

  sayNeed(i: number) {
    if (this.finished) return;
    const node = this.cardNodes[i - 1];
    if (node) {
      node.scale.set(0.96);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    }
    void this.ctx.say(`kh.need.${i}` as LineId);
  }

  ring() {
    if (this.finished || this.busy || this.plan.done) return;
    const bell = this.bellNode;
    if (bell) {
      bell.rotation = -0.12;
      void this.ctx.tw.to(bell, { rotation: 0 }, { duration: 0.35, ease: ease.outElastic });
    }
    const r = ringBell(this.boardNow, this.plan);
    this.plans[this.planIndex] = r.state;
    if (r.empty) {
      sfx.shake();
      void this.ctx.say('kh.tray');
      for (const [room, t] of this.planTiles)
        if (this.plan.layout[room] === undefined)
          void this.ctx.tw
            .to(t.node, { rotation: 0.08 }, { duration: 0.08 })
            .then(() => this.ctx.tw.to(t.node, { rotation: 0 }, { duration: 0.3, ease: ease.outElastic }));
      return;
    }
    this.verdict = new Map(NEEDS.map((n) => [n.index, !r.unmet.includes(n)]));
    this.redrawCards();
    if (r.unmet.length === 0) {
      void this.moveIn();
      return;
    }
    sfx.boing();
    for (const need of r.unmet)
      for (const room of need.rooms) {
        const t = this.planTiles.get(room);
        if (t)
          void this.ctx.tw
            .to(t.node, { rotation: 0.1 }, { duration: 0.08 })
            .then(() => this.ctx.tw.to(t.node, { rotation: 0 }, { duration: 0.35, ease: ease.outElastic }));
      }
    void this.ctx.say(`kh.unmet.${r.unmet[0].index}` as LineId).then(() => {
      if (r.glowed && this.alive) void this.ctx.say('kh.glow');
    });
    this.redrawCells();
  }

  /** Every need met: the bell rings, the household walks in, and the next plan or the finish follows. */
  private async moveIn() {
    const epoch = this.epoch;
    const l = this.layoutNow;
    if (!l?.cells) return;
    this.busy = true;
    for (const t of this.planTiles.values()) t.drag.enabled = false;
    this.redrawBell();
    this.redrawCells();
    for (const [i, step] of BELL_STEPS.entries()) {
      void this.ctx.tw.wait(i * 0.25).then(() => {
        if (this.alive) sfx.bell(step, 0.35);
      });
    }
    void this.ctx.say('kh.plan-done');
    const who: [Figure, PlanRoom][] = [
      ['cook', 'kitchen'],
      ['horse', 'stable'],
      ['steward', 'storeroom'],
    ];
    const gate = l.cells[this.boardNow.gate];
    for (const [figure, room] of who) {
      const c = this.plan.layout[room]!;
      const r = l.cells[c];
      const f = figureArt(figure, true);
      f.scale.set(0.55);
      f.position.set(gate.x + gate.w / 2, gate.y + gate.h - 8);
      this.walkLayer.addChild(f);
      void this.ctx.tw.to(
        f.position,
        { x: r.x + r.w / 2, y: r.y + r.h - 8 },
        { duration: this.ctx.demo ? 0.4 : 0.8, ease: ease.inOutSine },
      );
    }
    await this.ctx.tw.wait(this.ctx.demo ? 0.6 : 1.3);
    if (!this.live(epoch)) return;
    this.ctx.particles.burst(l.cells[4].x + CELL / 2, l.cells[4].y, {
      colors: [swatch.yellow.fill, swatch.green.fill, 0xffffff],
      count: 14,
    });
    await this.ctx.tw.wait(0.5);
    if (!this.live(epoch)) return;
    if (this.planIndex + 1 >= this.plans.length) {
      this.celebrate();
      return;
    }
    this.planIndex++;
    this.verdict = null;
    this.busy = false;
    clearChildren(this.walkLayer);
    this.build();
    void this.ctx.say('kh.next-plan');
  }

  askForHint() {
    if (this.finished || this.busy) return;
    this.plans[this.planIndex] = askPlan(this.plan);
    this.redrawCells();
    void this.ctx.say('kh.help');
  }

  protected override onUpdate() {
    if (this.finished || !this.layoutNow || this.busy) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const ring = (rect: Rect, pad: number) =>
      this.glow
        .roundRect(rect.x - pad * r, rect.y - pad * r, rect.w + 2 * pad * r, rect.h + 2 * pad * r, 26)
        .stroke({ width: 8, color: swatch.yellow.fill });
    if (this.plan.hinted && !this.plan.done) {
      const h = hintFor(this.boardNow, this.plan.layout);
      if (h) {
        const t = this.planTiles.get(h.room)?.node;
        if (t && !this.heldRoom) ring({ x: t.x - TILE.w / 2, y: t.y - TILE.h / 2, w: TILE.w, h: TILE.h }, 8);
        if (h.to === 'tray') ring(this.layoutNow.tray![PLAN_ROOMS.indexOf(h.room)], 10);
      }
    }
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow || this.plan.done) return null;
    const target = solutions(this.boardNow)[0];
    for (const room of PLAN_ROOMS) {
      if (this.plan.layout[room] === target[room]) continue;
      const t = this.planTiles.get(room);
      if (!t) return null;
      return {
        drag: { on: t.node },
        to: { on: this.cellNodes[target[room]!], x: CELL / 2, y: CELL / 2 },
        pause: 0.6,
      };
    }
    return this.bellNode ? { tap: { on: this.bellNode }, pause: 0.6 } : null;
  }
}
