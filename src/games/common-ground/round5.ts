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
  askIconArt,
  doorArt,
  floor4Art,
  friendArt,
  needIconArt,
  piece4Art,
  resident5CardArt,
  windowArt,
} from './art';
import { CARD4, cellAt4, roomLayout4 } from './layout';
import {
  DOOR4,
  PIECES4,
  allResolved,
  check5,
  chooseAsk,
  chooseNeed,
  createState5,
  emptyRoom4,
  hintAction5,
  lift4,
  needsKept5,
  pickDemoPlan4,
  pickVisit4,
  place4,
  walkway,
  type Hint5,
  type Piece4,
  type Room4,
  type State5,
  type Verdict5,
} from './logic';

const MISSED: Partial<Record<Verdict5, Piece4>> = { window: 'drawing', beside: 'drums', quiet: 'reading' };

/**
 * Level 5, Guess or ask (docs/definitions/common-ground-5.md): Phase 1 classifies each of three statement cards with
 * Real need or Ask first (asking is always free; calling a guess a real need is 1 miss); Phase 2 unlocks the tray to
 * arrange level 4's 3 × 3 room with a clear walkway and press Visit.
 */
export class Round5 implements Game {
  private readonly visit;
  private state: State5;
  private room: Room4 = emptyRoom4();
  private readonly t = newTally();
  private readonly bg = new Graphics();
  private readonly floor: Graphics;
  private readonly path = new Graphics();
  private readonly glow = new Graphics();
  private readonly fixtures = new Container();
  private readonly cards: ({ piece: Piece4 } & ReturnType<typeof resident5CardArt>)[] = [];
  private readonly friends: Container[] = [];
  private readonly pieces: { piece: Piece4; node: Container; drag: DragHandle }[] = [];
  private readonly needBtn: RoundButton;
  private readonly askBtn: RoundButton;
  private readonly go: RoundButton;
  private door: Container | null = null;
  private hint: Hint5 | null = null;
  private busy = false;
  private done = false;
  private clock = 0;
  private readonly plan;
  private layout: ReturnType<typeof roomLayout4>;

  constructor(private readonly ctx: GameContext) {
    this.visit = pickVisit4(ctx.rng);
    this.state = createState5(ctx.rng, this.visit);
    this.plan = pickDemoPlan4(ctx.rng);
    const l = (this.layout = roomLayout4(ctx.view));
    this.floor = floor4Art(l.floor.cell);
    for (const d of [this.bg, this.glow, this.floor, this.fixtures, this.path]) d.eventMode = 'none';
    ctx.stage.addChild(this.bg, this.floor, this.path, this.fixtures, this.glow);
    this.needBtn = new RoundButton(needIconArt(), swatch.green, 56, () => this.onNeed()).named('Real need');
    this.askBtn = new RoundButton(askIconArt(), swatch.orange, 56, () => this.onAsk()).named('Ask first');
    this.go = new RoundButton(this.arrowArt(), swatch.green, 56, () => this.visitNow()).named('Visit');
    this.go.visible = false;
    for (const piece of this.state.order) {
      const card = resident5CardArt(
        piece,
        this.visit.friends[piece],
        this.state.guesser[piece],
        this.state.guesses[piece],
        l.cards[0].w,
        l.cards[0].h,
        this.visit.tint,
      );
      card.root.eventMode = 'static';
      card.root.cursor = 'pointer';
      card.root.on('pointerdown', () => this.tapCard(piece));
      this.cards.push({ piece, ...card });
    }
    for (const piece of PIECES4) {
      const f = friendArt(this.visit.friends[piece], 90);
      f.eventMode = 'none';
      this.friends.push(f);
      const node = piece4Art(piece, l.piece, this.visit.tint);
      node.hitArea = new Rectangle(-55, -55, 110, 110);
      ctx.stage.addChild(node);
      const entry = { piece, node, drag: null as unknown as DragHandle };
      entry.drag = draggable(node, ctx.tw, {
        tapToPlace: () => allResolved(this.state),
        onPick: () => sfx.tick(),
        onDrop: (x, y) => this.drop(piece, x, y),
      });
      this.pieces.push(entry);
      ctx.own(() => entry.drag.destroy());
    }
    ctx.stage.addChild(...this.friends, ...this.cards.map((c) => c.root), this.needBtn, this.askBtn, this.go);
    this.resize(ctx.view);
  }

  private arrowArt(): Container {
    return new Container().addChild(new Graphics().poly([-14, -24, 26, 0, -14, 24]).fill(0xffffff));
  }

  private cardOf(piece: Piece4) {
    return this.cards.find((c) => c.piece === piece)!;
  }

  start() {
    void this.begin();
  }

  private async begin() {
    await this.ctx.instruct('common-ground.start5', { name: this.ctx.childName });
    for (const piece of this.state.order) {
      if (!this.ctx.alive || this.done || allResolved(this.state)) return;
      if (this.state.resolved[piece]) continue;
      await this.speakCard(piece);
    }
  }

  private async speakCard(piece: Piece4) {
    if (this.done) return;
    const isGuess = this.state.guesses[piece] && !this.state.resolved[piece];
    await this.ctx.say(`common-ground.${isGuess ? 'guess5' : 'real5'}.${piece}`, {
      name: this.ctx.childName,
    });
  }

  private tapCard(piece: Piece4) {
    if (this.done || this.busy) return;
    if (!allResolved(this.state) && !this.state.resolved[piece]) {
      this.state = { ...this.state, selected: piece };
      this.hint = null;
      sfx.tick();
      this.sync();
    }
    void this.speakCard(piece);
  }

  private onNeed() {
    if (this.done || this.busy || allResolved(this.state)) return;
    const piece = this.state.selected;
    const res = chooseNeed(this.state, piece);
    this.state = res.state;
    this.hint = null;
    if (res.outcome === 'confirmed') {
      sfx.bell(5, 0.25);
      this.sync();
      if (allResolved(this.state)) void this.enterPhase2();
      return;
    }
    if (res.outcome === 'was-guess') {
      sfx.boing();
      const due = missEvery(this.t);
      this.pulse(this.cardOf(piece).root);
      this.sync();
      void (async () => {
        await this.ctx.say('common-ground.miss5.guess', { name: this.ctx.childName });
        if (due && this.ctx.alive && !this.done) this.giveHint();
      })();
    }
  }

  private onAsk() {
    if (this.done || this.busy || allResolved(this.state)) return;
    const piece = this.state.selected;
    const res = chooseAsk(this.state, piece);
    this.state = res.state;
    this.hint = null;
    if (res.outcome === 'revealed') {
      sfx.bell(7, 0.28);
      const card = this.cardOf(piece);
      card.showConfirmed();
      this.pulse(card.root);
      const donePhase1 = allResolved(this.state);
      this.sync();
      void (async () => {
        await this.ctx.say(`common-ground.real5.${piece}`, { name: this.ctx.childName });
        if (donePhase1 && this.ctx.alive && !this.done) await this.enterPhase2();
      })();
      return;
    }
    if (res.outcome === 'already-sure') {
      sfx.tick();
      this.pulse(this.cardOf(piece).root);
      this.sync();
      void this.ctx.say('common-ground.ask5.sure', { name: this.ctx.childName });
    }
  }

  private async enterPhase2() {
    if (!this.ctx.alive || this.done) return;
    await this.ctx.say('common-ground.phase2.ready5', { name: this.ctx.childName });
  }

  private drop(piece: Piece4, x: number, y: number): boolean {
    if (this.done || this.busy) return false;
    if (!allResolved(this.state)) {
      sfx.tick();
      void this.ctx.say('common-ground.tray5', { name: this.ctx.childName });
      return false;
    }
    const cell = cellAt4(this.layout, x, y);
    this.room = cell < 0 ? lift4(this.room, piece) : place4(this.room, piece, cell);
    this.hint = null;
    sfx.bell(3 + (cell < 0 ? 0 : cell % 7), 0.25);
    this.sync();
    return true;
  }

  private sync() {
    const l = this.layout;
    const phase2 = allResolved(this.state);
    for (const p of this.pieces) {
      const cell = this.room.indexOf(p.piece);
      const spot = cell >= 0 ? l.cells[cell] : l.tray[PIECES4.indexOf(p.piece)];
      p.drag.home = { ...spot };
      p.node.alpha = phase2 ? 1 : 0.45;
      if (!p.drag.dragging) {
        this.ctx.tw.kill(p.node);
        p.node.position.set(spot.x, spot.y);
      }
    }
    const k = needsKept5(this.room);
    for (const c of this.cards) {
      c.selectOutline.visible = !phase2 && !this.state.resolved[c.piece] && this.state.selected === c.piece;
      c.seal.visible = this.state.resolved[c.piece];
      c.needTick.visible = phase2 && k[c.piece];
    }
    this.needBtn.visible = !phase2;
    this.askBtn.visible = !phase2;
    this.go.visible = phase2;
    this.go.alpha = PIECES4.every((p) => this.room.includes(p)) ? 1 : 0.4;
    this.drawPath();
    this.drawGlow();
  }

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
    if (this.hint.phase === 1) {
      const card = this.cardOf(this.hint.piece).root;
      this.glow
        .roundRect(card.x - CARD4.w / 2 - 8, card.y - CARD4.h / 2 - 8, CARD4.w + 16, CARD4.h + 16, 30)
        .stroke({ width: 8, color: swatch.yellow.line });
      const btn = this.hint.action === 'ask' ? this.askBtn : this.needBtn;
      this.glow.circle(btn.x, btn.y, 64).stroke({ width: 8, color: swatch.yellow.line });
      return;
    }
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
    if (this.done || this.busy || !allResolved(this.state)) return;
    const verdict = check5(this.room);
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
    const due = missEvery(this.t);
    const who = MISSED[verdict];
    if (who) this.pulse(this.cardOf(who).root);
    else if (this.door) this.pulse(this.door);
    void (async () => {
      await this.ctx.say(`common-ground.miss4.${verdict as 'window' | 'beside' | 'quiet' | 'path'}`, {
        name,
      });
      if (due && this.ctx.alive && !this.done) this.giveHint();
    })();
  }

  private giveHint() {
    if (this.done || this.busy) return;
    const h = hintAction5(this.state, this.room);
    if (!h) return;
    hinted(this.t);
    void this.ctx.say('common-ground.hint', { name: this.ctx.childName });
    if (this.t.hints >= 3) {
      this.hint = null;
      if (h.phase === 1) {
        if (h.action === 'ask') {
          const res = chooseAsk(this.state, h.piece);
          this.state = res.state;
          this.cardOf(h.piece).showConfirmed();
          sfx.bell(7, 0.28);
        } else {
          const res = chooseNeed(this.state, h.piece);
          this.state = res.state;
          sfx.bell(5, 0.25);
        }
        this.sync();
        if (allResolved(this.state)) void this.enterPhase2();
      } else {
        this.room = place4(this.room, h.piece, h.cell);
        sfx.bell(5, 0.3);
        this.sync();
      }
      return;
    }
    this.hint = h;
    this.drawGlow();
  }

  askForHint() {
    this.giveHint();
  }

  private async welcome() {
    this.busy = true;
    this.hint = null;
    this.drawGlow();
    for (const p of this.pieces) p.drag.enabled = false;
    const l = this.layout;
    const way = walkway(this.room);
    const mid = way && way.length > 1 ? l.cells[way[Math.floor(way.length / 2)]] : null;
    sfx.bell(7, 0.3);
    if (mid) {
      await Promise.all(
        this.friends.map((f) =>
          this.ctx.tw.to(f, { x: mid.x, y: mid.y + 20 }, { duration: 0.45, ease: ease.inOutSine }),
        ),
      );
      if (!this.ctx.alive) return;
    }
    await Promise.all(
      PIECES4.map((piece, i) => {
        const c = l.cells[this.room.indexOf(piece)];
        return this.ctx.tw.to(
          this.friends[i],
          { x: c.x + 40, y: c.y + 44 },
          { duration: mid ? 0.55 : 0.9, ease: ease.inOutSine },
        );
      }),
    );
    if (!this.ctx.alive) return;
    for (const [i, p] of this.pieces.entries())
      void this.ctx.tw
        .to(p.node.scale, { x: 1.15, y: 1.15 }, { duration: 0.2 })
        .then(() => this.ctx.tw.to(p.node.scale, { x: 1, y: 1 }, { duration: 0.25 }))
        .then(() => sfx.bell(8 + i * 2, 0.25));
    this.done = true;
    await this.ctx.tw.wait(0.6);
    if (!this.ctx.alive) return;
    await this.ctx.say('common-ground.finish5', { name: this.ctx.childName });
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
    this.fixtures.removeChildren().forEach((n) => n.destroy({ children: true }));
    const win = windowArt(l.fixture.w, 44);
    win.position.set(l.fixture.x, l.fixture.y);
    const door = doorArt(64, 52);
    door.position.set(l.cells[DOOR4].x, l.fixture.bottomY - 2);
    this.door = door;
    this.fixtures.addChild(win, door);
    l.cards.forEach((b, i) => this.cards[i].root.position.set(b.x, b.y));
    this.needBtn.position.set(l.undo.x, l.undo.y);
    this.askBtn.position.set(l.visit.x, l.visit.y);
    this.go.position.set(l.visit.x, l.visit.y);
    if (this.done || this.busy) {
      PIECES4.forEach((piece, i) => {
        const c = l.cells[this.room.indexOf(piece)];
        this.ctx.tw.kill(this.friends[i]);
        this.friends[i].position.set(c.x + 40, c.y + 44);
      });
    } else this.placeFriends();
    this.sync();
  }

  /** Ghost finger: follow hintAction5 through Phase 1, then drag each piece to `this.plan` and tap Visit. */
  autotouch(): TouchIntent | null {
    if (this.done || this.busy || !this.ctx.alive) return null;
    if (this.pieces.some((p) => p.drag.dragging || p.drag.held)) return null;
    const l = this.layout;
    if (!allResolved(this.state)) {
      const h = hintAction5(this.state, this.room);
      if (!h || h.phase !== 1) return null;
      if (this.state.selected !== h.piece) return { tap: { on: this.cardOf(h.piece).root } };
      return { tap: { on: h.action === 'ask' ? this.askBtn : this.needBtn } };
    }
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
