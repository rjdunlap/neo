// Keep House level 5 ("Read the ruin"): inspect each room's remaining features and label which room it was.
import { Container, Rectangle } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { cellArt, figureArt, labelArt, ruinCellArt } from './art';
import { AT_WORK_SOUND, BELL_STEPS, clearChildren, contains, KeepBase } from './base';
import {
  askRuin,
  CELL,
  centre,
  decidingClue as decidingClueOf,
  label,
  PLAN_ROOMS,
  roomInCell,
  ruinDone,
  ruinHint,
  ruinTally,
  spareLabel,
  startRuin,
  TILE,
  type Figure,
  type KeepLayout,
  type PlanRoom,
  type Ruin,
  type RuinBrief,
  type RuinState,
} from './logic';

/** Who comes back for a moment when a ruin's room is named. */
const RUIN_FIGURE: Record<PlanRoom, Figure> = {
  hall: 'ringer',
  kitchen: 'cook',
  stable: 'horse',
  storeroom: 'steward',
  solar: 'groom',
};

export class RuinGame extends KeepBase<RuinBrief> {
  ruins: RuinState[];
  ruinIndex = 0;
  /** The label she holds (level 5). */
  heldLabel: PlanRoom | null = null;
  /** A room has been tapped on this ruin (the bot's one look). */
  looked = false;
  private lookToken = 0;
  ruinCells: Container[] = [];
  labelNodes = new Map<PlanRoom, { node: Container; drag: DragHandle }>();

  constructor(ctx: GameContext, brief: RuinBrief) {
    super(ctx, brief);
    this.ruins = brief.ruins.map(() => startRuin());
  }

  get ruin() {
    return this.ruins[this.ruinIndex];
  }

  get ruinBrief(): Ruin {
    return this.brief.ruins[this.ruinIndex];
  }

  get tally() {
    return ruinTally(this.ruins);
  }

  protected override isHolding() {
    return this.heldLabel !== null;
  }

  protected override releaseDrags() {
    for (const t of this.labelNodes.values()) t.drag.destroy();
    this.labelNodes.clear();
    this.heldLabel = null;
  }

  protected override resetNodes() {
    this.ruinCells = [];
  }

  protected buildBoard(l: KeepLayout) {
    const ruin = this.ruinBrief;
    this.ruinCells = l.cells!.map((r, c) => {
      const node = new Container();
      node.position.set(r.x, r.y);
      if (roomInCell(ruin, c)) {
        node.hitArea = new Rectangle(0, 0, CELL, CELL);
        onTap(node, () => this.lookRoom(c), { cooldown: 400 });
      } else node.eventMode = 'none';
      this.board.addChild(node);
      return node;
    });
    PLAN_ROOMS.forEach((room, i) => {
      if (this.ruin.settled.includes(room)) return;
      const node = new Container();
      node.addChild(labelArt(room, TILE.w));
      node.hitArea = new Rectangle(-TILE.w / 2 - 8, -TILE.h / 2 - 8, TILE.w + 16, TILE.h + 16);
      node.position.copyFrom(centre(l.tray![i]));
      this.board.addChild(node);
      const drag = draggable(node, this.ctx.tw, {
        onPick: () => this.pickLabel(room),
        onMove: () => this.redrawRuin(),
        onDrop: (x, y) => this.dropLabel(room, x, y),
      });
      this.labelNodes.set(room, { node, drag });
    });
    this.redrawRuin();
  }

  /** The cells (with the glow's clue), the settled labels and the glowing label, from the model. */
  private redrawRuin() {
    const l = this.layoutNow;
    if (!l?.cells) return;
    const ruin = this.ruinBrief;
    const hint = this.busy ? null : ruinHint(ruin, this.ruin, this.heldLabel);
    const held = this.heldLabel ? this.labelNodes.get(this.heldLabel)?.node : null;
    this.ruinCells.forEach((node, c) => {
      clearChildren(node);
      const at = roomInCell(ruin, c);
      if (!at) {
        node.addChild(
          cellArt(CELL, c === ruin.board.well ? 'well' : c === ruin.board.gate ? 'gate' : 'ground'),
        );
        return;
      }
      const lit = !!held && contains(l.cells![c], held.x, held.y, 10);
      node.addChild(
        ruinCellArt(CELL, at.shown, lit, hint && !hint.spare && hint.cell === c ? hint.clue : null),
      );
      if (this.ruin.settled.includes(at.room)) {
        const tag = labelArt(at.room, 50);
        tag.position.set(CELL - 26, 26);
        node.addChild(tag);
      }
    });
    for (const [room, t] of this.labelNodes) {
      const glow = !!hint && (hint.spare ? room === spareLabel(ruin) : hint.label === room);
      clearChildren(t.node);
      t.node.addChild(labelArt(room, TILE.w, glow));
    }
  }

  private pickLabel(room: PlanRoom) {
    this.heldLabel = room;
    this.lookToken++;
    sfx.pop(7);
    const hint = ruinHint(this.ruinBrief, this.ruin, room);
    void this.ctx.say(hint?.spare ? 'kh.not-here' : (`kh.label.${room}` as LineId));
    this.redrawRuin();
  }

  /** The free look: the cell brightens and the pet names what is left in it, one clue after another. */
  async lookRoom(c: number) {
    if (this.finished || this.busy || this.heldLabel) return;
    const at = roomInCell(this.ruinBrief, c);
    if (!at) return;
    this.looked = true;
    const node = this.ruinCells[c];
    node.alpha = 0.7;
    void this.ctx.tw.to(node, { alpha: 1 }, { duration: 0.4 });
    sfx.tick();
    const token = ++this.lookToken;
    const epoch = this.epoch;
    for (const k of at.shown) {
      await this.ctx.say(`kh.clue.${k}` as LineId);
      if (!this.live(epoch) || token !== this.lookToken) return;
    }
  }

  private dropLabel(room: PlanRoom, x: number, y: number): boolean {
    this.heldLabel = null;
    const l = this.layoutNow;
    if (!l?.cells || this.finished || this.busy) {
      this.redrawRuin();
      return false;
    }
    const c = l.cells.findIndex((r) => contains(r, x, y, 10));
    if (c < 0) {
      this.redrawRuin();
      return false;
    }
    const r = label(this.ruinBrief, this.ruin, room, c);
    this.ruins[this.ruinIndex] = r.state;
    if (r.settled) {
      void this.settleLabel(room, c);
      return true;
    }
    this.redrawRuin();
    if (!r.missed) return false;
    sfx.boing();
    const node = this.ruinCells[c];
    void this.ctx.tw
      .to(node, { x: node.x + 8 }, { duration: 0.06 })
      .then(() => this.ctx.tw.to(node, { x: l.cells![c].x }, { duration: 0.3, ease: ease.outElastic }));
    const epoch = this.epoch;
    void this.ctx.say('kh.has').then(() => {
      if (!this.live(epoch)) return;
      return this.ctx.say(`kh.clue.${r.clue}` as LineId).then(() => {
        if (r.glowed && this.alive) void this.ctx.say('kh.glow-clue');
      });
    });
    return false;
  }

  /** The label settles on its room, the room's people come back for a moment, and the pet names the deciding clue. */
  private async settleLabel(room: PlanRoom, c: number) {
    const epoch = this.epoch;
    const l = this.layoutNow!;
    const t = this.labelNodes.get(room);
    this.busy = true;
    if (t) {
      t.drag.enabled = false;
      await this.ctx.tw.to(t.node.position, centre(l.cells![c]), { duration: 0.2, ease: ease.outBack });
      if (!this.live(epoch)) return;
      t.drag.destroy();
      t.node.destroy({ children: true });
      this.labelNodes.delete(room);
    }
    sfx.pluck(4 + this.ruin.settled.length * 2);
    this.redrawRuin();
    const r = l.cells![c];
    const who = figureArt(RUIN_FIGURE[room], true);
    who.scale.set(0.5);
    who.position.set(r.x + CELL / 2 - 14, r.y + CELL - 6);
    who.alpha = 0;
    this.walkLayer.addChild(who);
    void this.ctx.tw.to(who, { alpha: 1 }, { duration: 0.25 });
    AT_WORK_SOUND[RUIN_FIGURE[room]]();
    const clue = `kh.clue.${decidingClueOf(this.ruinBrief, room)}` as LineId;
    if (!ruinDone(this.ruinBrief, this.ruin)) {
      // The clue and the name never hold the ruin (U7 R4): they are the reason, so they play over her next label. The
      // labels open as the clue starts; picking one, a look or a wrong drop cuts the pair, and the figure fades after.
      const token = this.lookToken;
      void this.ctx
        .say(clue)
        .then(() =>
          this.live(epoch) && token === this.lookToken ? this.ctx.say(`kh.was.${room}` as LineId) : undefined,
        )
        .then(() =>
          this.live(epoch) && !who.destroyed
            ? this.ctx.tw.to(who, { alpha: 0 }, { duration: 0.4 })
            : undefined,
        )
        .then(() => {
          if (!who.destroyed) who.destroy({ children: true });
        });
      this.busy = false;
      this.redrawRuin();
      if (this.relayout) this.build();
      return;
    }
    // The ruin's last label is heard out, before the household comes back.
    await this.ctx.say(clue);
    if (!this.live(epoch)) return;
    await this.ctx.say(`kh.was.${room}` as LineId);
    if (!this.live(epoch)) return;
    await this.ctx.tw.to(who, { alpha: 0 }, { duration: 0.4 });
    if (!this.live(epoch)) return;
    who.destroy({ children: true });
    // The household walks back into every room for a moment, then the ruin is quiet again.
    for (const [i, step] of BELL_STEPS.entries())
      void this.ctx.tw.wait(i * 0.25).then(() => {
        if (this.alive) sfx.bell(step, 0.35);
      });
    for (const rr of this.ruinBrief.rooms) {
      const cell = l.cells![rr.cell];
      const f = figureArt(RUIN_FIGURE[rr.room], true);
      f.scale.set(0.5);
      f.position.set(cell.x + CELL / 2 - 14, cell.y + CELL - 6);
      this.walkLayer.addChild(f);
    }
    await this.ctx.say('kh.ruin-done');
    if (!this.live(epoch)) return;
    await this.ctx.tw.wait(this.ctx.demo ? 0.3 : 0.6);
    if (!this.live(epoch)) return;
    if (this.ruinIndex + 1 >= this.ruins.length) {
      this.celebrate();
      return;
    }
    this.ruinIndex++;
    this.looked = false;
    this.busy = false;
    clearChildren(this.walkLayer);
    this.build();
    void this.ctx.say('kh.next-ruin');
  }

  askForHint() {
    if (this.finished || this.busy) return;
    this.ruins[this.ruinIndex] = askRuin(this.ruin);
    this.redrawRuin();
    void this.ctx.say('kh.help-clue');
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    const ruin = this.ruinBrief;
    const next = ruin.rooms.find((r) => !this.ruin.settled.includes(r.room));
    if (!next) return null;
    const i = ruin.rooms.indexOf(next);
    if (!this.looked) return { tap: { on: this.ruinCells[next.cell], x: CELL / 2, y: CELL / 2 }, pause: 1.2 };
    const t = this.labelNodes.get(next.room);
    if (!t || i < 0) return null;
    return {
      drag: { on: t.node },
      to: { on: this.ruinCells[next.cell], x: CELL / 2, y: CELL / 2 },
      pause: 0.8,
    };
  }
}
