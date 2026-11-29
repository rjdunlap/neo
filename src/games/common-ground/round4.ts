import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { RoundButton } from '../../ui/buttons';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  doorArt,
  floor4Art,
  friendArt,
  lampArt,
  piece4Art,
  posterArt,
  resident4CardArt,
  tickArt,
  undoArt,
  windowArt,
} from './art';
import { cellAt4, roomLayout4 } from './layout';
import {
  DOOR4,
  PIECES4,
  WISH4,
  check4,
  emptyRoom4,
  hintAction4,
  lift4,
  needsKept4,
  pickDemoPlan4,
  pickVisit4,
  place4,
  served4,
  walkway,
  type Move4,
  type Piece4,
  type Room4,
  type Verdict4,
} from './logic';

/** The friend whose need a miss names, by verdict. */
const MISSED: Partial<Record<Verdict4, Piece4>> = { window: 'drawing', beside: 'drums', quiet: 'reading' };

/**
 * Level 4, three residents (docs/definitions/common-ground-4.md): three friends share a 3 × 3 floor, each with a need and a
 * wish, and the room needs a clear way from the door to the window. Any two wishes can be kept, never all three: that plan
 * blocks the way and is shown (`clash`), never scored. Which wishes a kept plan serves is never recorded.
 */
export class Round4 implements Game {
  private readonly visit;
  private room: Room4 = emptyRoom4();
  private readonly t = newTally();
  private readonly bg = new Graphics();
  private readonly floor: Graphics;
  private readonly path = new Graphics();
  private readonly glow = new Graphics();
  private readonly fixtures = new Container();
  private readonly cards: ReturnType<typeof resident4CardArt>[] = [];
  private readonly friends: Container[] = [];
  private readonly pieces: { piece: Piece4; node: Container; drag: DragHandle }[] = [];
  private readonly go: RoundButton;
  private readonly keep: RoundButton;
  private readonly again: RoundButton;
  private door: Container | null = null;
  private hint: Move4 | null = null;
  /** Visited and accepted: the friends are busy and Keep / Try another are showing. */
  private accepted = false;
  private busy = false;
  private done = false;
  private clock = 0;
  private readonly plan;
  private layout: ReturnType<typeof roomLayout4>;

  constructor(private readonly ctx: GameContext) {
    this.visit = pickVisit4(ctx.rng);
    this.plan = pickDemoPlan4(ctx.rng);
    const l = (this.layout = roomLayout4(ctx.view));
    this.floor = floor4Art(l.floor.cell);
    for (const d of [this.bg, this.glow, this.floor, this.fixtures, this.path]) d.eventMode = 'none';
    ctx.stage.addChild(this.bg, this.floor, this.path, this.fixtures, this.glow);
    this.go = new RoundButton(this.arrowArt(), swatch.green, 56, () => this.visitNow()).named('Visit');
    this.keep = new RoundButton(tickArt(), swatch.green, 56, () => this.keepPlan()).named('Keep this plan');
    this.again = new RoundButton(undoArt(), swatch.orange, 56, () => this.tryAnother()).named('Try another');
    this.keep.visible = this.again.visible = false;
    for (const piece of PIECES4) {
      const friend = this.visit.friends[piece];
      const card = resident4CardArt(piece, friend, l.cards[0].w, l.cards[0].h, this.visit.tint);
      card.root.eventMode = 'static';
      card.root.cursor = 'pointer';
      card.root.on('pointerdown', () => void this.ask(piece));
      this.cards.push(card);
      const f = friendArt(friend, 90);
      f.eventMode = 'none';
      this.friends.push(f);
    }
    for (const piece of PIECES4) {
      const node = piece4Art(piece, l.piece, this.visit.tint);
      node.hitArea = new Rectangle(-55, -55, 110, 110);
      ctx.stage.addChild(node);
      const entry = { piece, node, drag: null as unknown as DragHandle };
      entry.drag = draggable(node, ctx.tw, {
        tapToPlace: true,
        onPick: () => sfx.tick(),
        onDrop: (x, y) => this.drop(piece, x, y),
      });
      this.pieces.push(entry);
      ctx.own(() => entry.drag.destroy());
    }
    ctx.stage.addChild(...this.friends, ...this.cards.map((c) => c.root), this.go, this.keep, this.again);
    this.resize(ctx.view);
  }

  private arrowArt(): Container {
    return new Container().addChild(new Graphics().poly([-14, -24, 26, 0, -14, 24]).fill(0xffffff));
  }

  start() {
    void this.begin();
  }

  private async begin() {
    await this.ctx.instruct('common-ground.start4', { name: this.ctx.childName });
    for (const piece of this.visit.order) {
      if (!this.ctx.alive || this.done) return;
      await this.ask(piece);
    }
  }

  private async ask(piece: Piece4) {
    if (this.done) return;
    await this.ctx.say(`common-ground.ask4.${piece}`, { name: this.ctx.childName });
  }

  private drop(piece: Piece4, x: number, y: number): boolean {
    if (this.done || this.busy || this.accepted) return false;
    const cell = cellAt4(this.layout, x, y);
    this.room = cell < 0 ? lift4(this.room, piece) : place4(this.room, piece, cell);
    this.hint = null;
    sfx.bell(3 + (cell < 0 ? 0 : cell % 7), 0.25);
    this.sync();
    return true;
  }

  private sync() {
    const l = this.layout;
    for (const p of this.pieces) {
      const cell = this.room.indexOf(p.piece);
      const spot = cell >= 0 ? l.cells[cell] : l.tray[PIECES4.indexOf(p.piece)];
      p.drag.home = { ...spot };
      if (!p.drag.dragging) {
        this.ctx.tw.kill(p.node);
        p.node.position.set(spot.x, spot.y);
      }
    }
    const k = needsKept4(this.room);
    PIECES4.forEach((p, i) => (this.cards[i].needTick.visible = k[p]));
    this.go.alpha = PIECES4.every((p) => this.room.includes(p)) ? 1 : 0.4;
    this.drawPath();
    this.drawGlow();
  }

  /** The clear way from the door to the window, as stepping stones on the empty cells; none when it is blocked. */
  private drawPath() {
    const l = this.layout;
    this.path.clear();
    const way = walkway(this.room);
    if (this.door) this.door.alpha = way ? 1 : 0.55;
    if (!way) return;
    for (const c of way) {
      const p = l.cells[c];
      this.path
        .ellipse(p.x - 12, p.y + 8, 9, 6)
        .fill({ color: swatch.brown.line, alpha: 0.35 })
        .ellipse(p.x + 12, p.y - 8, 9, 6)
        .fill({ color: swatch.brown.line, alpha: 0.35 });
    }
  }

  private drawGlow() {
    const l = this.layout;
    this.glow.clear();
    if (!this.hint) return;
    const from = this.room.indexOf(this.hint.piece);
    const at = from >= 0 ? l.cells[from] : l.tray[PIECES4.indexOf(this.hint.piece)];
    const to = l.cells[this.hint.cell];
    const s = l.piece + 28;
    for (const c of [at, to])
      this.glow.roundRect(c.x - s / 2, c.y - s / 2, s, s, 24).stroke({ width: 8, color: swatch.yellow.line });
  }

  private pulse(card: Container) {
    void this.ctx.tw
      .to(card.scale, { x: 1.12, y: 1.12 }, { duration: 0.18 })
      .then(() => this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.25 }));
  }

  private visitNow() {
    if (this.done || this.busy || this.accepted) return;
    const verdict = check4(this.room);
    if (verdict === 'unplaced') {
      sfx.boing();
      return;
    }
    if (verdict === 'ok') {
      void this.welcome();
      return;
    }
    sfx.boing();
    const name = this.ctx.childName;
    if (verdict === 'clash') {
      // All three wishes together block the way: shown, never scored, and never told which wish to give up.
      for (const c of this.cards) this.pulse(c.root);
      if (this.door) this.pulse(this.door);
      void this.ctx.say('common-ground.clash4', { name });
      return;
    }
    const due = missEvery(this.t);
    const who = MISSED[verdict];
    if (who) this.pulse(this.cards[PIECES4.indexOf(who)].root);
    else if (this.door) this.pulse(this.door);
    void (async () => {
      await this.ctx.say(`common-ground.miss4.${verdict as 'window' | 'beside' | 'quiet' | 'path'}`, {
        name,
      });
      if (due && this.ctx.alive && !this.done) this.giveHint();
    })();
  }

  private giveHint() {
    if (this.done || this.busy || this.accepted) return;
    const move = hintAction4(this.room);
    if (!move) return;
    hinted(this.t);
    void this.ctx.say('common-ground.hint', { name: this.ctx.childName });
    if (this.t.hints >= 3) {
      this.room = place4(this.room, move.piece, move.cell);
      this.hint = null;
      sfx.bell(5, 0.3);
      this.sync();
      return;
    }
    this.hint = move;
    this.drawGlow();
  }

  askForHint() {
    this.giveHint();
  }

  /** Every need kept: each friend goes to their piece; the wishes resolve; Keep and Try another appear. */
  private async welcome() {
    this.busy = true;
    this.hint = null;
    this.drawGlow();
    for (const p of this.pieces) p.drag.enabled = false;
    const l = this.layout;
    sfx.bell(7, 0.3);
    await Promise.all(
      PIECES4.map((piece, i) => {
        const c = l.cells[this.room.indexOf(piece)];
        return this.ctx.tw.to(
          this.friends[i],
          { x: c.x + 40, y: c.y + 44 },
          { duration: 1, ease: ease.inOutSine },
        );
      }),
    );
    if (!this.ctx.alive) return;
    const s = served4(this.room);
    PIECES4.forEach((p, i) => {
      const star = this.cards[i].wishStar;
      star.visible = true;
      // "Not this time" is shown neutrally: a pale star, never a warning colour.
      star.alpha = s[p] ? 1 : 0.25;
    });
    for (const [i, p] of this.pieces.entries())
      void this.ctx.tw
        .to(p.node.scale, { x: 1.15, y: 1.15 }, { duration: 0.2 })
        .then(() => this.ctx.tw.to(p.node.scale, { x: 1, y: 1 }, { duration: 0.25 }))
        .then(() => sfx.bell(8 + i * 2, 0.25));
    this.accepted = true;
    this.busy = false;
    this.go.visible = false;
    this.keep.visible = this.again.visible = true;
    const kept = PIECES4.filter((p) => s[p]).length;
    await this.ctx.say(
      kept === 2 ? 'common-ground.ok4.two' : kept === 1 ? 'common-ground.ok4.one' : 'common-ground.ok4.none',
      {
        name: this.ctx.childName,
      },
    );
  }

  /** Free: the friends step back, the wishes hide and the pieces can be moved again. */
  private tryAnother() {
    if (!this.accepted || this.done || this.busy) return;
    this.accepted = false;
    this.keep.visible = this.again.visible = false;
    this.go.visible = true;
    for (const c of this.cards) c.wishStar.visible = false;
    for (const p of this.pieces) p.drag.enabled = true;
    this.placeFriends();
    sfx.tick();
    this.sync();
    void this.ctx.say('common-ground.again', { name: this.ctx.childName });
  }

  private async keepPlan() {
    if (!this.accepted || this.done || this.busy) return;
    this.done = true;
    this.keep.visible = this.again.visible = false;
    await this.ctx.tw.wait(0.6);
    if (!this.ctx.alive) return;
    await this.ctx.say('common-ground.finish4', { name: this.ctx.childName });
    if (this.ctx.alive) this.ctx.finish(tally(this.t));
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.7 + 0.3 * Math.sin(this.clock * 3.2);
  }

  private placeFriends() {
    this.friends.forEach((f, i) => {
      this.ctx.tw.kill(f);
      f.position.set(this.layout.wait[i].x, this.layout.wait[i].y + 40);
    });
  }

  resize(v: View) {
    const l = (this.layout = roomLayout4(v));
    this.bg.clear().rect(0, 0, v.w, v.h).fill(swatch.teal.light);
    this.floor.position.set(l.floor.cx, l.floor.cy);
    // The fixed room: the window on the top wall, the poster beside cell 3, the lamp beside cell 5, the door under cell 6.
    this.fixtures.removeChildren().forEach((n) => n.destroy({ children: true }));
    const win = windowArt(l.fixture.w, 44);
    win.position.set(l.fixture.x, l.fixture.y);
    const poster = posterArt(34);
    poster.position.set(l.floor.left - 26, l.cells[3].y);
    const lamp = lampArt(64);
    lamp.position.set(l.floor.left + l.floor.w + 22, l.cells[WISH4.reading].y - 4);
    const door = doorArt(64, 52);
    door.position.set(l.cells[DOOR4].x, l.fixture.bottomY - 2);
    this.door = door;
    this.fixtures.addChild(win, poster, lamp, door);
    l.cards.forEach((b, i) => this.cards[i].root.position.set(b.x, b.y));
    this.go.position.set(l.visit.x, l.visit.y);
    this.keep.position.set(l.visit.x, l.visit.y);
    this.again.position.set(l.undo.x, l.undo.y);
    if (this.accepted || this.done) {
      PIECES4.forEach((piece, i) => {
        const c = l.cells[this.room.indexOf(piece)];
        this.ctx.tw.kill(this.friends[i]);
        this.friends[i].position.set(c.x + 40, c.y + 44);
      });
    } else this.placeFriends();
    this.sync();
  }

  /** The ghost finger: one accepted plan chosen from the seed, placed piece by piece, then Visit and Keep this plan. */
  autotouch(): TouchIntent | null {
    if (this.done || this.busy || !this.ctx.alive) return null;
    if (this.pieces.some((p) => p.drag.dragging || p.drag.held)) return null;
    if (this.accepted) return { tap: { on: this.keep } };
    const l = this.layout;
    for (const [i, piece] of PIECES4.entries()) {
      const cell = this.plan[i];
      if (this.room.indexOf(piece) === cell) continue;
      const p = this.pieces.find((x) => x.piece === piece)!;
      return { drag: { on: p.node }, to: { on: this.ctx.stage, x: l.cells[cell].x, y: l.cells[cell].y } };
    }
    return { tap: { on: this.go } };
  }

  destroy() {
    for (const p of this.pieces) p.drag.destroy();
  }
}
