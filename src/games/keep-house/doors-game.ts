// Keep House level 1 ("Who's at the door?"): open doors and tap the well.
import { Container, Rectangle } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { GameContext, TouchIntent } from '../types';
import { doorArt, figureArt, frontArt, wellArt } from './art';
import { clearChildren, KeepBase } from './base';
import {
  doorsDone,
  nextDoor,
  startDoors,
  tapDoor,
  tapWell,
  type DoorsBrief,
  type DoorsState,
  type KeepLayout,
  type Person,
} from './logic';

/** A closed door glows after this long with no tap (entry guidance; it records nothing). */
const IDLE_GLOW = 8;
const PERSON_SOUND: Record<Person, () => void> = {
  cook: () => sfx.clunk(),
  groom: () => sfx.brush(),
  ringer: () => sfx.bell(7),
  steward: () => sfx.tick(),
};

export class DoorsGame extends KeepBase<DoorsBrief> {
  doors: DoorsState;
  /** The well has been tapped at least once this round (the bot's one well tap). */
  wellTapped = false;
  private idle = 0;
  doorNodes: Container[] = [];
  private peopleOut: Container[] = [];
  wellNode: Container | null = null;

  constructor(ctx: GameContext, brief: DoorsBrief) {
    super(ctx, brief);
    this.doors = startDoors(brief);
  }

  get tally() {
    return { misses: 0, hints: 0 };
  }

  protected override resetNodes() {
    this.doorNodes = [];
    this.peopleOut = [];
    this.wellNode = null;
  }

  protected buildBoard(l: KeepLayout) {
    const doors = l.doors!;
    const first = doors[0],
      last = doors[doors.length - 1];
    const wallX = Math.min(first.x, l.well!.x) - 110;
    const wallW = Math.max(last.x + last.w, l.well!.x + l.well!.w) + 110 - wallX;
    const front = frontArt(wallW, first.h + 120);
    front.position.set(wallX, first.y - 100);
    this.board.addChild(front);
    this.doorNodes = doors.map((r, i) => {
      const node = new Container();
      node.position.set(r.x, r.y);
      node.hitArea = new Rectangle(-10, -10, r.w + 20, r.h + 20);
      onTap(node, () => this.tapDoor(i), { cooldown: 250 });
      this.board.addChild(node);
      return node;
    });
    const w = l.well!;
    const well = new Container();
    well.position.set(w.x + w.w / 2, w.y + w.h);
    well.hitArea = new Rectangle(-w.w / 2 - 10, -w.h - 10, w.w + 20, w.h + 20);
    onTap(well, () => this.tapWell(), { cooldown: 300 });
    this.board.addChild(well);
    this.wellNode = well;
    this.redrawDoors();
    // People already out stand in front of their doors.
    this.doors.opened.forEach((open, i) => {
      if (open) this.standOut(i, this.brief.doors[i]);
    });
  }

  private redrawDoors() {
    const l = this.layoutNow;
    if (!l?.doors) return;
    const glowing = this.idle >= IDLE_GLOW && !this.busy ? nextDoor(this.doors) : null;
    this.doorNodes.forEach((node, i) => {
      clearChildren(node);
      node.addChild(doorArt(l.doors![i].w, l.doors![i].h, this.doors.opened[i], glowing === i));
    });
    if (this.wellNode) {
      clearChildren(this.wellNode);
      this.wellNode.addChild(wellArt(l.well!.w, l.well!.h, this.doors.bucket === 'up'));
    }
  }

  /** A person standing in front of door `i`. */
  private standOut(i: number, person: Person): Container {
    const r = this.layoutNow!.doors![i];
    const node = figureArt(person);
    node.position.set(r.x + r.w / 2, r.y + r.h + 10);
    this.walkLayer.addChild(node);
    this.peopleOut[i] = node;
    return node;
  }

  tapDoor(i: number) {
    if (this.finished || !this.layoutNow) return;
    const node = this.doorNodes[i];
    this.idle = 0;
    // The door starts to swing on touch-down, before any rule.
    node.scale.x = 0.94;
    void this.ctx.tw.to(node.scale, { x: 1 }, { duration: 0.2, ease: ease.outBack });
    if (this.doors.opened[i]) {
      const p = this.peopleOut[i];
      if (p) {
        sfx.pop(9);
        void this.ctx.tw
          .to(p, { rotation: -0.15 }, { duration: 0.12 })
          .then(() => this.ctx.tw.to(p, { rotation: 0 }, { duration: 0.2, ease: ease.outBack }));
      }
      return;
    }
    this.doors = tapDoor(this.doors, i);
    this.redrawDoors();
    const person = this.brief.doors[i];
    PERSON_SOUND[person]();
    sfx.pluck(4 + i * 2);
    void this.ctx.say(`kh.door.${person}` as LineId);
    const r = this.layoutNow.doors![i];
    const out = this.standOut(i, person);
    out.y = r.y + r.h - 30;
    out.alpha = 0;
    void this.ctx.tw.to(out, { alpha: 1 }, { duration: 0.2 });
    void this.ctx.tw.to(out.position, { y: r.y + r.h + 10 }, { duration: 0.4, ease: ease.outQuad });
    if (doorsDone(this.doors)) void this.wave();
  }

  tapWell() {
    if (this.finished) return;
    this.idle = 0;
    this.wellTapped = true;
    this.doors = tapWell(this.doors);
    sfx.splash();
    this.redrawDoors();
    const w = this.wellNode;
    if (w) {
      w.scale.y = 0.95;
      void this.ctx.tw.to(w.scale, { y: 1 }, { duration: 0.25, ease: ease.outBack });
    }
  }

  /** Every door is open: the people wave together, then the round finishes. */
  private async wave() {
    const epoch = this.epoch;
    this.busy = true;
    await this.ctx.tw.wait(0.5);
    if (!this.live(epoch)) return;
    for (const p of this.peopleOut)
      if (p)
        void this.ctx.tw
          .to(p, { rotation: -0.12 }, { duration: 0.15 })
          .then(() => this.ctx.tw.to(p, { rotation: 0 }, { duration: 0.25, ease: ease.outBack }));
    sfx.giggle();
    await this.ctx.tw.wait(0.5);
    if (!this.live(epoch)) return;
    this.celebrate();
  }

  askForHint() {
    if (this.finished) return;
    void this.ctx.instruct('kh.instruct.1');
  }

  protected override onUpdate(dt: number) {
    if (!this.busy && !this.finished) {
      const was = this.idle >= IDLE_GLOW;
      this.idle += dt;
      if (!was && this.idle >= IDLE_GLOW) this.redrawDoors();
    }
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    const l = this.layoutNow;
    const next = nextDoor(this.doors);
    if (next === null) return null;
    const left = this.doors.opened.filter((o) => !o).length;
    if (!this.wellTapped && left === 1 && this.wellNode)
      return { tap: { on: this.wellNode, y: -l.well!.h / 2 }, pause: 0.8 };
    return {
      tap: { on: this.doorNodes[next], x: l.doors![next].w / 2, y: l.doors![next].h / 2 },
      pause: 1.0,
    };
  }
}
