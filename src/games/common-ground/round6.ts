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
  laterIconArt,
  piece4Art,
  porchArt,
  porchIconArt,
  resident4CardArt,
  windowArt,
  wontFitIconArt,
} from './art';
import { CARD4, cellAt4, porch6, roomLayout4 } from './layout';
import { DOOR4, PIECES4, pickVisit4, walkway, type Piece4 } from './logic';
import {
  check6,
  chooseEnding,
  claimWontFit,
  clash6,
  createState6,
  extraOf6,
  hintAction6,
  missedBy6,
  move6,
  needsKept6,
  pickCase6,
  sendOut,
  type Case6,
  type Ending6,
  type Extra6,
  type Hint6,
  type State6,
} from './logic6';

/** The previous round's case, so a session never meets the same case twice running. */
let lastCase6: Case6 | undefined;

const EXTRA_LINE: Record<Extra6, 'window' | 'middle' | 'quiet'> = {
  readWindow: 'window',
  drumsWindow: 'window',
  drawMiddle: 'middle',
  readMiddle: 'middle',
  drumsMiddle: 'middle',
  veryQuiet: 'quiet',
};

/**
 * Level 6, Will it all fit? (docs/definitions/common-ground-6.md): level 4's floor with two extra needs on the cards. She
 * arranges the room and presses Visit, or presses Won't fit; when the room truly cannot hold everyone the conflict shows,
 * she picks Porch or Later and taps a friend in the clash, then arranges the other two. Visits before that are free.
 */
export class Round6 implements Game {
  private readonly visit;
  private s: State6;
  private readonly t = newTally();
  private readonly bg = new Graphics();
  private readonly floor: Graphics;
  private readonly path = new Graphics();
  private readonly conflict = new Graphics();
  private readonly glow = new Graphics();
  private readonly dusk = new Graphics();
  private readonly fixtures = new Container();
  private readonly porch = porchArt(96);
  private readonly cards: ({ piece: Piece4 } & ReturnType<typeof resident4CardArt>)[] = [];
  private readonly friends: Container[] = [];
  private readonly pieces: { piece: Piece4; node: Container; drag: DragHandle }[] = [];
  private readonly wontBtn: RoundButton;
  private readonly porchBtn: RoundButton;
  private readonly laterBtn: RoundButton;
  private readonly go: RoundButton;
  private door: Container | null = null;
  private hint: Hint6 | null = null;
  private busy = false;
  private done = false;
  private clock = 0;
  private layout: ReturnType<typeof roomLayout4>;

  constructor(private readonly ctx: GameContext) {
    this.visit = pickVisit4(ctx.rng);
    const c = pickCase6(ctx.rng, lastCase6);
    lastCase6 = c;
    this.s = createState6(c);
    const l = (this.layout = roomLayout4(ctx.view));
    this.floor = floor4Art(l.floor.cell);
    for (const d of [
      this.bg,
      this.glow,
      this.floor,
      this.fixtures,
      this.path,
      this.conflict,
      this.dusk,
      this.porch,
    ])
      d.eventMode = 'none';
    ctx.stage.addChild(this.bg, this.floor, this.path, this.conflict, this.fixtures, this.porch, this.glow);
    this.wontBtn = new RoundButton(wontFitIconArt(), swatch.orange, 56, () => this.onWontFit()).named(
      'Won’t fit',
    );
    this.porchBtn = new RoundButton(porchIconArt(), swatch.green, 56, () => this.onEnding('porch')).named(
      'Porch',
    );
    this.laterBtn = new RoundButton(laterIconArt(), swatch.blue, 56, () => this.onEnding('later')).named(
      'Later',
    );
    this.go = new RoundButton(this.arrowArt(), swatch.green, 56, () => this.visitNow()).named('Visit');
    for (const piece of this.visit.order) {
      const card = resident4CardArt(
        piece,
        this.visit.friends[piece],
        l.cards[0].w,
        l.cards[0].h,
        this.visit.tint,
        extraOf6(c, piece),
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
        onPick: () => sfx.tick(),
        onDrop: (x, y) => this.drop(piece, x, y),
      });
      this.pieces.push(entry);
      ctx.own(() => entry.drag.destroy());
    }
    ctx.stage.addChild(
      ...this.friends,
      ...this.cards.map((x) => x.root),
      this.wontBtn,
      this.porchBtn,
      this.laterBtn,
      this.go,
      this.dusk,
    );
    this.resize(ctx.view);
  }

  private arrowArt(): Container {
    return new Container().addChild(new Graphics().poly([-14, -24, 26, 0, -14, 24]).fill(0xffffff));
  }

  private cardOf(piece: Piece4) {
    return this.cards.find((x) => x.piece === piece)!;
  }

  private friendOf(piece: Piece4) {
    return this.friends[PIECES4.indexOf(piece)];
  }

  private get choosingOut() {
    return this.s.claimed === 'right' && !this.s.out;
  }

  start() {
    void this.begin();
  }

  private async begin() {
    await this.ctx.instruct('common-ground.start6', { name: this.ctx.childName });
    for (const piece of this.visit.order) {
      if (!this.ctx.alive || this.done || this.s.claimed !== 'none') return;
      await this.speakCard(piece);
    }
  }

  private async speakCard(piece: Piece4) {
    const name = this.ctx.childName;
    await this.ctx.say(`common-ground.need6.${piece}`, { name });
    const extra = extraOf6(this.s.case, piece);
    if (extra && this.ctx.alive) await this.ctx.say(`common-ground.extra6.${EXTRA_LINE[extra]}`, { name });
  }

  private tapCard(piece: Piece4) {
    if (this.done || this.busy) return;
    if (this.choosingOut && this.s.ending) {
      this.sendOutFriend(piece);
      return;
    }
    sfx.tick();
    void this.speakCard(piece);
  }

  private onWontFit() {
    if (this.done || this.busy || this.s.claimed !== 'none') return;
    const res = claimWontFit(this.s);
    this.s = res.state;
    this.hint = null;
    const name = this.ctx.childName;
    if (res.miss) {
      sfx.boing();
      const due = missEvery(this.t);
      this.sync();
      void (async () => {
        await this.ctx.say('common-ground.wrong6', { name });
        if (due && this.ctx.alive && !this.done) this.giveHint();
      })();
      return;
    }
    sfx.bell(6, 0.28);
    for (const p of clash6(this.s.case)) if (this.s.case !== 'W1') this.pulse(this.cardOf(p).root);
    this.sync();
    void (async () => {
      await this.ctx.say(`common-ground.conflict6.${this.s.case === 'W1' ? 'window' : 'middle'}`, { name });
      if (this.ctx.alive && !this.done && !this.s.ending)
        await this.ctx.say('common-ground.endings6', { name });
    })();
  }

  private onEnding(ending: Ending6) {
    if (this.done || this.busy || !this.choosingOut) return;
    const first = !this.s.ending;
    this.s = chooseEnding(this.s, ending);
    this.hint = null;
    sfx.tick();
    this.sync();
    if (first) void this.ctx.say('common-ground.pick6', { name: this.ctx.childName });
  }

  private sendOutFriend(piece: Piece4) {
    const res = sendOut(this.s, piece);
    const name = this.ctx.childName;
    this.hint = null;
    if (!res.ok) {
      sfx.boing();
      const due = missEvery(this.t);
      for (const p of clash6(this.s.case)) this.pulse(this.cardOf(p).root);
      this.sync();
      void (async () => {
        await this.ctx.say('common-ground.refuse6', { name });
        if (due && this.ctx.alive && !this.done) this.giveHint();
      })();
      return;
    }
    this.s = res.state;
    sfx.bell(8, 0.28);
    const f = this.friendOf(piece);
    this.ctx.tw.kill(f);
    if (this.s.ending === 'porch') {
      const p = porch6(this.layout);
      void this.ctx.tw.to(f, { x: p.x, y: p.y - 30 }, { duration: 0.5, ease: ease.inOutSine });
    } else void this.ctx.tw.to(f, { alpha: 0.35 }, { duration: 0.5 });
    this.sync();
    void this.ctx.say(`common-ground.out6.${this.s.ending!}`, { name });
  }

  private drop(piece: Piece4, x: number, y: number): boolean {
    if (this.done || this.busy || piece === this.s.out) return false;
    const cell = cellAt4(this.layout, x, y);
    this.s = move6(this.s, piece, cell);
    this.hint = null;
    sfx.bell(3 + (cell < 0 ? 0 : cell % 7), 0.25);
    this.sync();
    return true;
  }

  private sync() {
    const l = this.layout;
    for (const p of this.pieces) {
      const out = p.piece === this.s.out;
      p.node.visible = !out || (this.done && this.s.ending === 'later');
      p.drag.enabled = !out && !this.done && !this.busy;
      if (out) continue;
      const cell = this.s.room.indexOf(p.piece);
      const spot = cell >= 0 ? l.cells[cell] : l.tray[PIECES4.indexOf(p.piece)];
      p.drag.home = { ...spot };
      if (!p.drag.dragging) {
        this.ctx.tw.kill(p.node);
        p.node.position.set(spot.x, spot.y);
      }
    }
    const k = needsKept6(this.s.room, this.s.case, this.s.out);
    for (const c of this.cards) {
      c.needTick.visible = c.piece !== this.s.out && this.s.room.includes(c.piece) && k[c.piece];
      c.root.alpha = c.piece === this.s.out ? 0.5 : 1;
    }
    this.wontBtn.visible = this.s.claimed === 'none';
    this.porchBtn.visible = this.laterBtn.visible = this.choosingOut;
    this.porchBtn.alpha = this.s.ending === 'later' ? 0.55 : 1;
    this.laterBtn.alpha = this.s.ending === 'porch' ? 0.55 : 1;
    this.go.visible = !this.choosingOut;
    this.go.alpha = PIECES4.every((p) => p === this.s.out || this.s.room.includes(p)) ? 1 : 0.4;
    this.porch.visible = !(this.done && this.s.ending === 'later');
    this.drawPath();
    this.drawConflict();
    this.drawGlow();
  }

  private stones(g: Graphics, cells: readonly number[], alpha = 0.35) {
    for (const c of cells) {
      const p = this.layout.cells[c];
      g.ellipse(p.x - 12, p.y + 8, 9, 6)
        .fill({ color: swatch.brown.line, alpha })
        .ellipse(p.x + 12, p.y - 8, 9, 6)
        .fill({ color: swatch.brown.line, alpha });
    }
  }

  private drawPath() {
    this.path.clear();
    const way = walkway(this.s.room);
    if (this.door) this.door.alpha = way ? 1 : 0.55;
    if (way) this.stones(this.path, way);
  }

  /** The clash, shown (never scored) once she says the room cannot fit: the window row, or the one middle spot. */
  private drawConflict() {
    const g = this.conflict.clear();
    if (!this.choosingOut) return;
    const l = this.layout;
    const s = l.floor.cell - 10;
    const cells = this.s.case === 'W1' ? [0, 1, 2] : [1];
    for (const c of cells)
      g.roundRect(l.cells[c].x - s / 2, l.cells[c].y - s / 2, s, s, 18)
        .fill({ color: swatch.orange.fill, alpha: 0.25 })
        .stroke({ width: 7, color: swatch.orange.line });
    if (this.s.case === 'W1') this.stones(g, [DOOR4, 3], 0.6);
    else
      for (const p of clash6(this.s.case)) {
        const card = this.cardOf(p).root;
        g.roundRect(
          card.x - CARD4.w / 2 - 6,
          card.y - CARD4.h / 2 - 6,
          CARD4.w + 12,
          CARD4.h + 12,
          28,
        ).stroke({
          width: 6,
          color: swatch.orange.line,
        });
      }
  }

  private drawGlow() {
    const l = this.layout;
    const g = this.glow.clear();
    const h = this.hint;
    if (!h) return;
    const ring = (b: Container) => g.circle(b.x, b.y, 64).stroke({ width: 8, color: swatch.yellow.line });
    if (h.kind === 'claim') {
      ring(this.wontBtn);
      const s = l.floor.cell - 4;
      for (const c of this.s.case === 'W1' ? [0, 1, 2] : [1])
        g.roundRect(l.cells[c].x - s / 2, l.cells[c].y - s / 2, s, s, 20).stroke({
          width: 8,
          color: swatch.yellow.line,
        });
      return;
    }
    if (h.kind === 'ending') {
      ring(h.ending === 'porch' ? this.porchBtn : this.laterBtn);
      return;
    }
    if (h.kind === 'out') {
      const card = this.cardOf(h.piece).root;
      g.roundRect(
        card.x - CARD4.w / 2 - 10,
        card.y - CARD4.h / 2 - 10,
        CARD4.w + 20,
        CARD4.h + 20,
        30,
      ).stroke({
        width: 8,
        color: swatch.yellow.line,
      });
      return;
    }
    const from = this.s.room.indexOf(h.piece);
    const at = from >= 0 ? l.cells[from] : l.tray[PIECES4.indexOf(h.piece)];
    const to = l.cells[h.cell];
    const s = l.piece + 28;
    for (const c of [at, to])
      g.roundRect(c.x - s / 2, c.y - s / 2, s, s, 24).stroke({ width: 8, color: swatch.yellow.line });
  }

  private pulse(node: Container) {
    void this.ctx.tw
      .to(node.scale, { x: 1.12, y: 1.12 }, { duration: 0.18 })
      .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25 }));
  }

  private visitNow() {
    if (this.done || this.busy || this.choosingOut) return;
    const verdict = check6(this.s.room, this.s.case, this.s.out);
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
    // Trying the room is free until a friend is out (definition, open decision 2).
    const due = this.s.out ? missEvery(this.t) : false;
    const who = missedBy6(this.s.room, this.s.case, this.s.out);
    if (who) this.pulse(this.cardOf(who).root);
    else if (this.door) this.pulse(this.door);
    void (async () => {
      await this.ctx.say(
        verdict === 'extra' ? 'common-ground.miss6.extra' : `common-ground.miss4.${verdict}`,
        {
          name,
        },
      );
      if (due && this.ctx.alive && !this.done) this.giveHint();
    })();
  }

  private giveHint() {
    if (this.done || this.busy) return;
    const h = hintAction6(this.s, this.visit.order);
    if (!h) return;
    hinted(this.t);
    void this.ctx.say(h.kind === 'move' ? 'common-ground.hint' : 'common-ground.hint6', {
      name: this.ctx.childName,
    });
    if (this.t.hints < 3) {
      this.hint = h;
      this.drawGlow();
      return;
    }
    // From the third hint on, the pet carries out the step, so every round can finish.
    this.hint = null;
    if (h.kind === 'claim') this.onWontFit();
    else if (h.kind === 'ending') this.onEnding(h.ending);
    else if (h.kind === 'out') this.sendOutFriend(h.piece);
    else {
      this.s = move6(this.s, h.piece, h.cell);
      sfx.bell(5, 0.3);
      this.sync();
    }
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
    const inRoom = PIECES4.filter((p) => p !== this.s.out);
    const way = walkway(this.s.room);
    const mid = way && way.length > 1 ? l.cells[way[Math.floor(way.length / 2)]] : null;
    sfx.bell(7, 0.3);
    if (mid) {
      await Promise.all(
        inRoom.map((p) =>
          this.ctx.tw.to(
            this.friendOf(p),
            { x: mid.x, y: mid.y + 20 },
            { duration: 0.45, ease: ease.inOutSine },
          ),
        ),
      );
      if (!this.ctx.alive) return;
    }
    await Promise.all(
      inRoom.map((p) => {
        const c = l.cells[this.s.room.indexOf(p)];
        return this.ctx.tw.to(
          this.friendOf(p),
          { x: c.x + 40, y: c.y + 44 },
          { duration: mid ? 0.55 : 0.9, ease: ease.inOutSine },
        );
      }),
    );
    if (!this.ctx.alive) return;
    for (const [i, p] of inRoom.entries()) {
      const node = this.pieces.find((x) => x.piece === p)!.node;
      void this.ctx.tw
        .to(node.scale, { x: 1.15, y: 1.15 }, { duration: 0.2 })
        .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25 }))
        .then(() => sfx.bell(8 + i * 2, 0.25));
    }
    if (this.s.out && this.s.ending === 'porch') this.pulse(this.friendOf(this.s.out));
    this.done = true;
    await this.ctx.tw.wait(0.6);
    if (!this.ctx.alive) return;
    if (this.s.out && this.s.ending === 'later') {
      await this.evening(this.s.out);
      if (!this.ctx.alive) return;
    }
    const how = !this.s.out ? 'fit' : this.s.ending!;
    await this.ctx.say(`common-ground.finish6.${how}`, { name: this.ctx.childName });
    if (this.ctx.alive) this.ctx.finish(tally(this.t));
  }

  /** Later: the scene dims to evening, the two friends and their things go, and the friend out has the room alone at the middle of the window. */
  private async evening(out: Piece4) {
    const v = this.ctx.view;
    this.dusk.clear().rect(0, 0, v.w, v.h).fill({ color: swatch.blue.line, alpha: 0.3 });
    this.dusk.alpha = 0;
    await this.ctx.tw.to(this.dusk, { alpha: 1 }, { duration: 0.6 });
    if (!this.ctx.alive) return;
    const l = this.layout;
    await Promise.all(
      PIECES4.filter((p) => p !== out).flatMap((p, i) => [
        this.ctx.tw.to(
          this.friendOf(p),
          { x: l.wait[i].x, y: l.wait[i].y + 40 },
          { duration: 0.6, ease: ease.inOutSine },
        ),
        this.ctx.tw.to(this.pieces.find((x) => x.piece === p)!.node, { alpha: 0 }, { duration: 0.6 }),
      ]),
    );
    if (!this.ctx.alive) return;
    this.placeEvening(out);
    sfx.bell(9, 0.3);
    await this.ctx.tw.wait(0.5);
  }

  private placeEvening(out: Piece4) {
    const c = this.layout.cells[1];
    const node = this.pieces.find((x) => x.piece === out)!.node;
    node.visible = true;
    node.alpha = 1;
    node.position.set(c.x, c.y);
    const f = this.friendOf(out);
    this.ctx.tw.kill(f);
    f.alpha = 1;
    f.position.set(c.x + 40, c.y + 44);
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.7 + 0.3 * Math.sin(this.clock * 3.2);
    this.conflict.alpha = 0.75 + 0.25 * Math.sin(this.clock * 4);
  }

  private placeFriends() {
    PIECES4.forEach((p, i) => {
      const f = this.friends[i];
      this.ctx.tw.kill(f);
      if (p === this.s.out && this.s.ending === 'porch') {
        const pp = porch6(this.layout);
        f.position.set(pp.x, pp.y - 30);
      } else f.position.set(this.layout.wait[i].x, this.layout.wait[i].y + 40);
      f.alpha = p === this.s.out && this.s.ending === 'later' ? 0.35 : 1;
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
    const pp = porch6(l);
    this.porch.position.set(pp.x, pp.y);
    if (this.dusk.alpha > 0 && this.done)
      this.dusk.clear().rect(0, 0, v.w, v.h).fill({ color: swatch.blue.line, alpha: 0.3 });
    l.cards.forEach((b, i) => this.cards[i].root.position.set(b.x, b.y));
    this.wontBtn.position.set(l.undo.x, l.undo.y);
    this.porchBtn.position.set(l.undo.x, l.undo.y);
    this.laterBtn.position.set(l.visit.x, l.visit.y);
    this.go.position.set(l.visit.x, l.visit.y);
    this.placeFriends();
    const evening = this.done && this.s.ending === 'later' && this.dusk.alpha > 0;
    if ((this.done || this.busy) && !evening)
      PIECES4.forEach((p, i) => {
        if (p === this.s.out) return;
        const c = l.cells[this.s.room.indexOf(p)];
        this.ctx.tw.kill(this.friends[i]);
        this.friends[i].position.set(c.x + 40, c.y + 44);
      });
    this.sync();
    if (evening && this.s.out) this.placeEvening(this.s.out);
  }

  /** Ghost finger: follow hintAction6 (claim only when the room cannot fit, the porch, a clashing friend, moves), then Visit. */
  autotouch(): TouchIntent | null {
    if (this.done || this.busy || !this.ctx.alive) return null;
    if (this.pieces.some((p) => p.drag.dragging || p.drag.held)) return null;
    const h = hintAction6(this.s, this.visit.order);
    if (!h) return { tap: { on: this.go } };
    if (h.kind === 'claim') return { tap: { on: this.wontBtn } };
    if (h.kind === 'ending') return { tap: { on: h.ending === 'porch' ? this.porchBtn : this.laterBtn } };
    if (h.kind === 'out') return { tap: { on: this.cardOf(h.piece).root } };
    const p = this.pieces.find((x) => x.piece === h.piece)!;
    const c = this.layout.cells[h.cell];
    return { drag: { on: p.node }, to: { on: this.ctx.stage, x: c.x, y: c.y } };
  }

  destroy() {
    for (const p of this.pieces) p.drag.destroy();
  }
}
