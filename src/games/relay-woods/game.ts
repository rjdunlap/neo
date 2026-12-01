import { Container, EventBoundary, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, ink, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { GhostFinger } from '../../engine/ghost';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { AskWoods } from './ask';
import { JoinWoods } from './join';
import { LocksWoods } from './locks';
import { PathsWoods } from './paths';
import {
  bird,
  envelope,
  frameSpace,
  helpArt,
  hill,
  key,
  mosaic,
  padlock,
  postcard,
  pieceCard,
  pond,
  quarterFrame,
  resetArt,
  splash,
  stump,
  thought,
  tickMark,
} from './art';
import {
  fixture,
  layout,
  mailLayout,
  piecesLayout,
  Relay,
  roundFor,
  type Lock,
  type MailBoxes,
  type Message,
  type PiecesBoxes,
  type Point,
  type Wrap,
} from './logic';

interface Control {
  node: Container;
  w: number;
  h: number;
}
export class RelayWoods implements Game {
  readonly relay;
  readonly root = new Container();
  readonly board = new Container();
  readonly glow = new Graphics();
  readonly ghost;
  readonly companion;
  readonly backdrop;
  readonly friends = new Map<string, Container>();
  controls: Control[] = [];
  reset!: Container;
  help!: Container;
  message = new Container();
  view: View;
  boxes;
  alive = true;
  busy = false;
  finished = false;
  private generation = 0;
  private pending: { node: Container; pointer: number } | null = null;
  private clock = 0;
  private asked = false;
  private autoHelp = false;
  private demoStep = 0;
  private wave: Graphics | null = null;
  /** Level 5: where the cards and spaces are, and the drag on the piece waiting at the receiver. */
  pieceBoxes: PiecesBoxes | null = null;
  card: Container | null = null;
  private drag: DragHandle | null = null;
  /** Levels 6–7: the pet's copies of each piece (tap targets while she chooses); the bird, splash and ticks in flight. */
  readonly copies = new Map<number, Container>();
  private flyers: Container[] = [];
  private autoGen = -1;
  /** Level 7: the hill over the receiver's frame, slid aside once the last tick is back. */
  private hill: Container | null = null;
  private revealed = false;
  /** Level 7: the ticks that have landed on the pet's copies (the logic's received pieces, once each tick arrives). */
  private ticks = new Set<number>();
  /** Levels 8–9: the layout, the two choice cards or padlocks, and the message on its way as she wrapped or locked it. */
  mailBoxes: MailBoxes | null = null;
  readonly choices = new Map<Wrap | Lock, Container>();
  private carrying: { m: Message; wrapped: Wrap | null; locked: Lock | null } | null = null;
  /** Levels 8–9: the carriers whose bubbles stay up while the message that arrived is answered. */
  private popping: string[] | null = null;
  private introduced = false;
  get mail() {
    return this.relay.plan.messages.length > 0;
  }
  /** Level 9's padlock colours: the pet's own, and the receiver's (a different colour). */
  lockColor(l: Lock): number {
    const pet: ColorName = this.companion.color,
      receiver: ColorName = pet === 'purple' ? 'orange' : 'purple';
    return swatch[l === 'pet' ? pet : receiver].fill;
  }
  /** Levels 6–7: the pieces travel by themselves first and one never arrives. */
  get auto() {
    return this.relay.plan.lost !== null;
  }
  get seven() {
    return this.relay.plan.level === 7;
  }
  get five() {
    return this.relay.plan.pieces.length > 0;
  }
  get misses() {
    return this.relay.misses;
  }
  get hints() {
    return this.relay.hints;
  }
  private cancel = (e: Event) => {
    if (e instanceof PointerEvent && this.pending && e.pointerId !== this.pending.pointer) return;
    this.release();
  };
  constructor(private ctx: GameContext) {
    this.companion = ctx.companion();
    ctx.track(this.companion);
    this.companion.eventMode = 'none';
    this.relay = new Relay(
      ctx.demo
        ? fixture(ctx.level, 0, this.companion.color)
        : roundFor(ctx.level, ctx.rng, this.companion.color),
    );
    this.view = ctx.view;
    this.boxes = layout(this.view, this.relay.plan);
    this.backdrop = new Backdrop(
      { sky: [0xffe2c4, cream], hills: [0xd8ecb0, 0xbfe39a], horizon: 0.4, seed: 127, clouds: 2, sun: true },
      this.view,
    );
    this.ghost = new GhostFinger(this.root, new EventBoundary(this.root));
    ctx.stage.addChild(this.backdrop, this.root);
    this.root.addChild(this.board, this.glow, this.companion, this.ghost.hand);
    this.glow.eventMode = 'none';
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
  }
  start() {
    // A resize before start() may already have begun level 6's auto-send; this redraw supersedes it.
    this.generation++;
    this.ticks = new Set(this.relay.placed);
    this.draw();
    this.instruct();
    if (this.relay.phase === 'auto') {
      this.busy = true;
      void this.autoPlay(this.generation);
    }
  }
  private instruct() {
    if (this.mail) {
      const r = this.relay,
        friend = r.plan.names.R;
      if (r.plan.level === 8 && !this.introduced) {
        this.introduced = true;
        // The first message's line follows, unless she has already wrapped it meanwhile.
        void this.ctx.say('relay-woods.eight', { friend }).then(() => {
          if (this.alive && r.phase === 'wrapping' && r.msg === 0) this.instruct();
        });
        return;
      }
      void this.ctx.instruct(
        r.phase === 'wrapping'
          ? r.message?.kind === 'surprise'
            ? 'relay-woods.surprise'
            : 'relay-woods.hello'
          : r.phase === 'locking'
            ? 'relay-woods.nine'
            : 'relay-woods.two',
        { friend },
      );
      return;
    }
    if (this.seven) {
      const r = this.relay;
      void this.ctx.instruct(r.phase === 'choosing' ? 'relay-woods.no-tick' : 'relay-woods.seven', {
        friend: r.plan.names.R,
      });
      return;
    }
    if (this.auto) {
      const r = this.relay;
      void this.ctx.instruct(
        r.phase === 'auto'
          ? 'relay-woods.six'
          : r.phase === 'placing'
            ? 'relay-woods.place'
            : 'relay-woods.resend',
        { friend: r.plan.names.R, n: r.piece ?? 1 },
      );
      return;
    }
    if (this.five) {
      void this.ctx.instruct(this.relay.phase === 'placing' ? 'relay-woods.place' : 'relay-woods.five', {
        friend: this.relay.plan.names.R,
        n: this.relay.piece ?? 1,
      });
      return;
    }
    const line =
      this.relay.plan.level === 1
        ? 'relay-woods.one'
        : this.relay.plan.level === 2
          ? 'relay-woods.two'
          : this.relay.plan.level === 3
            ? 'relay-woods.three'
            : 'relay-woods.four';
    void this.ctx.instruct(line, { friend: this.relay.plan.names.R });
  }
  private release() {
    if (this.pending && !this.pending.node.destroyed) this.pending.node.alpha = 1;
    this.pending = null;
  }
  private button(p: Point, w: number, h: number, art: Container, act: () => void) {
    const n = new Container();
    n.position.set(p.x, p.y);
    n.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    art.eventMode = 'none';
    n.addChild(art);
    this.board.addChild(n);
    this.controls.push({ node: n, w, h });
    onTap(n, (e) => {
      if (!this.alive || this.busy || this.finished || this.pending) return;
      n.alpha = 0.65;
      this.pending = { node: n, pointer: e.pointerId };
    });
    n.on('pointerup', (e: FederatedPointerEvent) => {
      if (this.pending?.node !== n || this.pending.pointer !== e.pointerId) return;
      const p = n.toLocal(e.global);
      const inside = Math.abs(p.x) <= w / 2 && Math.abs(p.y) <= h / 2;
      this.release();
      if (inside && this.alive && !this.busy && !this.finished) act();
    });
    n.on('pointerupoutside', (e: FederatedPointerEvent) => {
      if (this.pending?.pointer === e.pointerId) this.release();
    });
    return n;
  }
  private clear() {
    this.release();
    this.companion.removeFromParent();
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    this.friends.clear();
    this.copies.clear();
    this.choices.clear();
    this.hill = null;
    this.stopFlyers();
    this.controls = [];
    this.wave = null;
    this.drag?.destroy();
    this.drag = null;
    this.card = null;
  }
  private fitPet(p: Point) {
    const b = this.companion.bodyBounds(),
      s = Math.min(72 / b.width, 76 / b.height);
    this.companion.scale.set(s);
    this.companion.position.set(p.x - (b.x + b.width / 2) * s, p.y - 7 - (b.y + b.height / 2) * s);
    this.root.addChild(this.companion);
  }
  private draw() {
    this.clear();
    const r = this.relay,
      p = r.plan;
    this.pieceBoxes = this.five ? piecesLayout(this.view, p) : null;
    this.mailBoxes = this.mail ? mailLayout(this.view, p) : null;
    const own = this.pieceBoxes ?? this.mailBoxes;
    this.boxes = own ? { ...own, ribbon: own.request } : layout(this.view, p);
    const box = this.boxes,
      edges = new Graphics();
    edges.eventMode = 'none';
    this.board.addChild(edges);
    for (const e of p.edges) {
      const a = box.nodes[e.a],
        b = box.nodes[e.b];
      edges.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 14, color: wood.fill });
      edges.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 3, color: wood.line });
      if (e.blocked) {
        const mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2,
          log = new Container();
        log.position.set(mx, my);
        log.rotation = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
        log.addChild(
          new Graphics()
            .roundRect(-39, -14, 78, 28, 12)
            .fill(wood.line)
            .stroke({ width: 3, color: ink })
            .ellipse(-27, 0, 9, 12)
            .fill(wood.light)
            .stroke({ width: 2, color: ink })
            .moveTo(2, -10)
            .lineTo(20, 10)
            .stroke({ width: 3, color: wood.fill }),
        );
        log.eventMode = 'none';
        this.board.addChild(log);
      }
    }
    p.nodes.forEach((id, i) => {
      const art = new Container();
      art.addChild(stump());
      if (id !== 'S') {
        const c = new Critter(CRITTERS[id === 'R' ? 'bunny' : i % 2 ? 'bunny' : 'duck']);
        c.alive = false;
        c.scale.set(0.24);
        c.position.set(0, 25);
        art.addChild(c);
      }
      const name = label(p.names[id], 18);
      name.position.set(0, 49);
      art.addChild(name);
      if (id === 'R') {
        this.wave = new Graphics()
          .moveTo(0, 13)
          .lineTo(0, 0)
          .stroke({ width: 6, color: swatch.green.line })
          .circle(0, -5, 9)
          .fill(cream)
          .stroke({ width: 3, color: wood.line })
          .moveTo(-6, -10)
          .lineTo(-7, -17)
          .moveTo(0, -13)
          .lineTo(0, -20)
          .moveTo(6, -10)
          .lineTo(8, -16)
          .stroke({ width: 3, color: wood.line });
        this.wave.position.set(43, -28);
        art.addChild(this.wave);
        const m = mosaic(p.creation, 22);
        m.position.set(-36, -37);
        art.addChild(m);
      }
      this.friends.set(
        id,
        this.button(box.nodes[id], 120, 120, art, () => {
          void this.hop(id);
        }),
      );
    });
    this.fitPet(box.nodes.S);
    const request = new Container();
    request.position.set(box.request.x, box.request.y);
    if (p.level === 8)
      // Both messages on the sign: the hello and the surprise (with its bow), in send order.
      p.messages.forEach((m, i) => {
        const paper = this.picture(m, 42);
        paper.position.set(-158 + i * 60, 0);
        request.addChild(paper);
      });
    else {
      const paper = mosaic(p.creation, 66);
      paper.position.set(-125, 0);
      request.addChild(paper);
    }
    const arrow = new Graphics()
      .moveTo(-68, 0)
      .lineTo(25, 0)
      .lineTo(10, -13)
      .moveTo(25, 0)
      .lineTo(10, 13)
      .stroke({ width: 6, color: wood.line });
    request.addChild(arrow);
    const receiver = new Critter(CRITTERS.bunny);
    receiver.alive = false;
    receiver.scale.set(0.21);
    receiver.position.set(100, 33);
    request.addChild(receiver);
    const name = label(p.names.R, 21);
    name.position.set(165, 0);
    request.addChild(name);
    request.eventMode = 'none';
    this.board.addChild(request);
    if (!this.five && !this.mail) this.ribbon();
    const control = (name: string, icon: Container) => {
      const a = new Container();
      a.addChild(
        new Graphics().roundRect(-65, -50, 130, 100, 18).fill(cream).stroke({ width: 4, color: wood.line }),
        icon,
      );
      icon.y = -9;
      const t = label(name, 17);
      t.y = 29;
      a.addChild(t);
      return a;
    };
    this.reset = this.button(box.reset, 130, 100, control('Start over', resetArt()), () => {
      if (r.reset()) {
        this.draw();
        this.instruct();
      }
    });
    this.help = this.button(box.help, 130, 100, control('Help', helpArt()), () => this.askForHint());
    const holder = box.nodes[r.holder];
    if (this.five) this.drawPieces();
    else if (this.mail) this.drawMail();
    else {
      this.message = mosaic(p.creation, 48);
      this.message.position.set(holder.x + 36, holder.y - 23);
      this.board.addChild(this.message);
    }
    this.root.addChild(this.glow, this.companion, this.ghost.hand);
  }
  /** Level 5: the frame, the pet's waiting cards, and the piece on its way or waiting at the receiver. */
  private drawPieces() {
    const r = this.relay,
      p = r.plan,
      box = this.pieceBoxes!;
    const piece = (n: number) => p.pieces[n - 1];
    if (this.seven) {
      // The receiver's frame is behind a hill; only the receiver's stump stays in view.
      const frame = quarterFrame(p.pieces, r.placed);
      frame.position.set(box.hill.x, box.hill.y);
      this.board.addChild(frame);
      if (!this.revealed) {
        this.hill = hill();
        this.hill.position.set(box.hill.x, box.hill.y);
        this.board.addChild(this.hill);
      }
    }
    if (p.level === 6) {
      const water = pond();
      water.position.set(box.pond.x, box.pond.y);
      this.board.addChildAt(water, 0);
    }
    box.slots.forEach((pt, i) => {
      const s = frameSpace(i + 1, r.placed.has(i + 1) ? piece(i + 1) : null);
      s.position.set(pt.x, pt.y);
      this.board.addChild(s);
    });
    p.order.forEach((n, k) => {
      if (this.auto) {
        // The pet keeps a copy of every piece; while she chooses, each copy is a tap target. At 7 a landed tick sits on it.
        const art = pieceCard(piece(n), 110);
        if (this.seven && this.ticks.has(n)) {
          const t = tickMark();
          t.position.set(38, -38);
          art.addChild(t);
        }
        this.copies.set(
          n,
          this.button(box.cards[k], 110, 110, art, () => this.choose(n)),
        );
        return;
      }
      if (k <= r.sent) return;
      const c = pieceCard(piece(n), 110);
      c.position.set(box.cards[k].x, box.cards[k].y);
      c.eventMode = 'none';
      this.board.addChild(c);
    });
    const now = r.piece;
    if (now === null) {
      this.message = new Container();
      return;
    }
    if (r.phase === 'placing') {
      const at = box.nodes[p.receiver],
        c = pieceCard(piece(now), 110);
      c.position.set(at.x, at.y);
      c.hitArea = new Rectangle(-55, -55, 110, 110);
      this.board.addChild(c);
      this.card = c;
      this.message = c;
      this.drag = draggable(c, this.ctx.tw, {
        onPick: () => sfx.tick(),
        onDrop: (x, y) => this.drop(now, x, y),
      });
      return;
    }
    const holder = box.nodes[r.holder];
    this.message = pieceCard(piece(now), 60);
    this.message.eventMode = 'none';
    this.message.position.set(holder.x + 36, holder.y - 23);
    this.board.addChild(this.message);
  }
  /** A message's picture, `size` units, with a ribbon bow on the surprise. */
  private picture(m: Message, size: number): Container {
    const c = mosaic(m.creation, size);
    if (m.kind === 'surprise') {
      const s = size / 48;
      c.addChild(
        new Graphics()
          .poly([0, 0, -13 * s, -9 * s, -13 * s, 9 * s])
          .poly([0, 0, 13 * s, -9 * s, 13 * s, 9 * s])
          .fill(swatch.pink.fill)
          .stroke({ width: 2, color: swatch.pink.line })
          .circle(0, 0, 4 * s)
          .fill(swatch.pink.line),
      ).position.set(size / 2, -size / 2);
    }
    return c;
  }
  /** Levels 8–9: what travels, as she wrapped or locked it, `size` units wide. */
  private parcel(c: NonNullable<typeof this.carrying>, size: number): Container {
    if (c.wrapped === 'postcard') return postcard(c.m.creation, size);
    if (c.wrapped === null && c.locked === null && this.relay.plan.level === 8)
      return this.picture(c.m, size * 0.8);
    return envelope(size, c.locked ? this.lockColor(c.locked) : undefined);
  }
  /** Level 9: a padlock choice, a 110 card with the open padlock and its owner's face on the tag. */
  private lockCard(l: Lock): Container {
    const n = new Container();
    n.addChild(
      new Graphics().roundRect(-55, -55, 110, 110, 16).fill(cream).stroke({ width: 4, color: wood.line }),
    );
    const lockArt = padlock(this.lockColor(l), false, 76);
    lockArt.position.set(-8, 4);
    const tag = new Graphics()
      .circle(30, 26, 17)
      .fill(0xffffff)
      .stroke({ width: 3, color: this.lockColor(l) })
      .circle(24, 24, 2.5)
      .circle(36, 24, 2.5)
      .fill(ink);
    if (l === 'receiver')
      tag.ellipse(23, 6, 4, 9).ellipse(37, 6, 4, 9).fill(0xffffff).stroke({ width: 2, color: ink });
    else tag.moveTo(25, 32).quadraticCurveTo(30, 36, 35, 32).stroke({ width: 2, color: ink });
    n.addChild(lockArt, tag);
    return n;
  }
  /** Levels 8–9: the choice cards or padlocks, the message at its holder, the receiver's key, the carriers' bubbles. */
  private drawMail() {
    const r = this.relay,
      p = r.plan,
      box = this.mailBoxes!,
      m = r.message;
    if (p.level === 9) {
      const k = key(this.lockColor('receiver'), 44),
        at = box.nodes[p.receiver];
      k.position.set(at.x - 30, at.y + 12);
      this.board.addChild(k);
    }
    // While an arrival is answered, the next message and its choices wait.
    if (r.phase === 'wrapping' && m && !this.popping) {
      const choice: Wrap[] = ['postcard', 'envelope'];
      choice.forEach((w, i) =>
        this.choices.set(
          w,
          this.button(
            box.cards[i],
            110,
            110,
            w === 'postcard' ? postcard(m.creation, 110) : envelope(110),
            () => this.wrapTap(w),
          ),
        ),
      );
    }
    if (r.phase === 'locking' && !this.popping)
      p.locks.forEach((l, i) =>
        this.choices.set(
          l,
          this.button(box.cards[i], 110, 110, this.lockCard(l), () => this.lockTap(l)),
        ),
      );
    if (
      m &&
      !this.popping &&
      (r.phase === 'ready' || r.phase === 'flying' || r.phase === 'wrapping' || r.phase === 'locking')
    )
      this.carrying = { m, wrapped: r.wrapped, locked: r.locked };
    const c = this.carrying,
      holder = box.nodes[r.holder];
    if (c && r.phase !== 'done' && !this.popping) {
      this.message = this.parcel(c, 60);
      this.message.position.set(holder.x + 36, holder.y - 23);
      this.board.addChild(this.message);
    } else this.message = new Container();
    const ids = this.popping ?? (r.phase === 'ready' || r.phase === 'returning' ? r.carried() : []);
    if (!c) return;
    for (const id of ids) {
      const at = box.bubbles[id],
        inside =
          c.wrapped === 'postcard'
            ? mosaic(c.m.creation, 40)
            : envelope(56, c.locked ? this.lockColor(c.locked) : undefined);
      inside.y = -2;
      const b = thought(inside, at.y < box.nodes[id].y);
      b.position.set(at.x, at.y);
      this.board.addChild(b);
    }
  }
  private wrapTap(w: Wrap) {
    if (this.relay.wrap(w) === 'ignored') return;
    sfx.tick();
    this.draw();
    this.instruct();
  }
  private lockTap(l: Lock) {
    if (this.relay.lock(l) === 'ignored') return;
    sfx.tick();
    this.draw();
    this.instruct();
  }
  /**
   * Levels 8–9: the message is at the receiver. The carriers' bubbles stay up while it is answered; a surprise everyone
   * saw waits to be wrapped again, a wrong lock flies back by itself, and the last delivery finishes the round.
   */
  private async answer(result: 'delivered' | 'seen' | 'wrong-lock', gen: number) {
    const r = this.relay,
      friend = r.plan.names.R,
      c = this.carrying,
      live = () => this.alive && gen === this.generation;
    this.busy = true;
    this.popping = r.seenBy;
    this.draw();
    // The message, as it arrived, held up beside the receiver.
    const at = this.mailBoxes!.nodes[r.plan.receiver];
    if (c) {
      const held = result === 'delivered' ? this.picture(c.m, 56) : this.parcel(c, 60);
      held.position.set(at.x + 36, at.y - 23);
      this.board.addChild(held);
    }
    if (result === 'seen') {
      sfx.boing();
      await this.ctx.say('relay-woods.everyone-saw', { friend });
      if (!live()) return;
      this.popping = null;
      this.draw();
      const card = this.choices.get('envelope');
      if (card) {
        // A flyer, so a redraw mid-bounce cancels its tween before the board is rebuilt.
        this.flyers.push(card);
        await this.fly(card, { x: card.x, y: card.y - 18 }, 0.15);
        if (!live()) return;
        await this.fly(card, { x: card.x, y: card.y + 18 }, 0.15);
        if (!live()) return;
      }
      await this.ctx.say('relay-woods.again-envelope', { friend });
      if (!live()) return;
      this.busy = false;
      this.instruct();
      return;
    }
    if (result === 'wrong-lock') {
      sfx.boing();
      await this.ctx.say('relay-woods.wrong-lock', { friend });
      if (!live()) return;
      this.popping = null;
      this.draw();
      for (const id of [...r.route].reverse().slice(1)) {
        const to = this.mailBoxes!.nodes[id];
        await this.fly(this.message, { x: to.x + 36, y: to.y - 23 }, 0.35);
        if (!live()) return;
      }
      r.returned();
      this.draw();
      this.busy = false;
      this.instruct();
      return;
    }
    sfx.bell(5);
    await this.ctx.say(
      r.plan.level === 9
        ? 'relay-woods.unlocked'
        : c?.m.kind === 'surprise'
          ? 'relay-woods.surprise-arrived'
          : c?.wrapped === 'envelope'
            ? 'relay-woods.hello-envelope'
            : 'relay-woods.hello-arrived',
      { friend },
    );
    if (!live()) return;
    this.popping = null;
    if (r.phase === 'done') {
      void this.finish(gen);
      return;
    }
    this.carrying = null;
    this.draw();
    this.busy = false;
    this.instruct();
  }
  private stopFlyers() {
    for (const f of this.flyers) {
      this.ctx.tw.kill(f);
      if (!f.destroyed) f.destroy({ children: true });
    }
    this.flyers = [];
  }
  /** Levels 6–7: the copy she taps while choosing which piece to send again. */
  private choose(n: number) {
    const r = this.relay,
      result = r.choose(n);
    if (result === 'ignored') return;
    if (result === 'have') {
      sfx.boing();
      void this.ctx.say('relay-woods.have', { friend: r.plan.names.R });
      return;
    }
    sfx.tick();
    this.draw();
    this.instruct();
  }
  private async fly(c: Container, props: { x: number; y: number; alpha?: number }, duration: number) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) Object.assign(c, props);
    else await this.ctx.tw.to(c, props, { duration });
  }
  /**
   * Level 7: a piece at the receiver goes behind the hill; if it got there, a tick flies back along `route` to its copy.
   * Returns false if the scene moved on meanwhile.
   */
  private async behindHill(n: number, route: string[], ticked: boolean, live: () => boolean) {
    const box = this.pieceBoxes!,
      at = box.nodes[this.relay.plan.receiver],
      card = pieceCard(this.relay.plan.pieces[n - 1], 60);
    card.eventMode = 'none';
    card.position.set(at.x + 36, at.y - 23);
    this.board.addChildAt(card, this.hill ? this.board.getChildIndex(this.hill) : this.board.children.length);
    this.flyers.push(card);
    await this.fly(card, { x: box.hill.x, y: box.hill.y, alpha: 0 }, 0.45);
    if (!live()) return false;
    if (!ticked) return true;
    const t = tickMark();
    t.position.set(at.x, at.y - 40);
    this.board.addChild(t);
    this.flyers.push(t);
    sfx.tick();
    for (const id of [...route].reverse().slice(1)) {
      const to = box.nodes[id];
      await this.fly(t, { x: to.x, y: to.y - 40 }, 0.3);
      if (!live()) return false;
    }
    const copy = box.cards[this.relay.plan.order.indexOf(n)];
    await this.fly(t, { x: copy.x + 38, y: copy.y - 38 }, 0.3);
    if (!live()) return false;
    this.ticks.add(n);
    sfx.bell(4 + this.ticks.size);
    return true;
  }
  /**
   * Levels 6–7: the pieces travel by themselves, one after another along alternating arms. At 6 the second one sent is
   * bumped by a passing bird into the pond; at 7 each goes behind the hill and a tick comes back, except for the third.
   * A resize restarts the piece in flight from the pet; nothing here counts.
   */
  private async autoPlay(gen: number) {
    // One run per generation.
    if (this.autoGen === gen) return;
    this.autoGen = gen;
    const r = this.relay,
      tw = this.ctx.tw,
      live = () => this.alive && gen === this.generation,
      fly = this.fly.bind(this);
    for (let n = r.autoPiece; n !== null; n = r.autoPiece) {
      const box = this.pieceBoxes!,
        route = r.autoRoute(r.sent),
        lost = n === r.plan.lost,
        card = pieceCard(r.plan.pieces[n - 1], 60);
      card.eventMode = 'none';
      card.position.set(box.nodes.S.x + 36, box.nodes.S.y - 23);
      this.board.addChild(card);
      this.message = card;
      for (const id of lost && !this.seven ? route.slice(1, 2) : route.slice(1)) {
        const to = box.nodes[id];
        await fly(card, { x: to.x + 36, y: to.y - 23 }, 0.4);
        if (!live()) return;
      }
      if (this.seven) {
        card.destroy();
        r.autoArrive();
        if (!(await this.behindHill(n, route, !lost, live))) return;
        this.draw();
        await tw.wait(lost ? 0.6 : 0.25);
        if (!live()) return;
      } else if (lost) {
        const b = bird();
        b.position.set(card.x - 220, card.y - 90);
        this.board.addChild(b);
        this.flyers.push(b);
        sfx.chirp();
        await fly(b, { x: card.x - 10, y: card.y - 30 }, 0.5);
        if (!live()) return;
        void fly(b, { x: card.x + 260, y: card.y - 200, alpha: 0 }, 0.45);
        await fly(card, { x: box.pond.x, y: box.pond.y, alpha: 0.3 }, 0.5);
        if (!live()) return;
        r.autoArrive();
        this.draw();
        sfx.splash();
        const drops = splash();
        drops.position.set(box.pond.x, box.pond.y);
        this.board.addChild(drops);
        await this.ctx.say('relay-woods.lost', { friend: r.plan.names.R });
        if (!live()) return;
      } else {
        r.autoArrive();
        sfx.bell(4 + r.placed.size);
        this.draw();
        await tw.wait(0.25);
        if (!live()) return;
      }
    }
    if (r.phase === 'waiting') {
      void this.quietWait(gen);
      return;
    }
    this.draw();
    this.busy = false;
    this.instruct();
  }
  /** Level 7: after the last tick, a quiet 1.5 s pause (nothing ends; input is simply not open yet), then she chooses. */
  private async quietWait(gen: number) {
    const r = this.relay;
    this.draw();
    await this.ctx.tw.wait(1.5);
    if (!this.alive || gen !== this.generation) return;
    r.open();
    this.draw();
    this.busy = false;
    this.instruct();
  }
  /** Level 7: the resent piece goes behind the hill, its tick comes back, and the hill slides aside on the whole picture. */
  private async lastTick(gen: number) {
    const r = this.relay,
      n = r.plan.order.find((k) => !this.ticks.has(k)),
      live = () => this.alive && gen === this.generation;
    if (n !== undefined && !(await this.behindHill(n, r.route, true, live))) return;
    this.draw();
    if (this.hill) {
      // A flyer, so a redraw mid-slide cancels its tween before the board is rebuilt.
      this.flyers.push(this.hill);
      sfx.chirp();
      await this.fly(this.hill, { x: this.hill.x + 420, y: this.hill.y, alpha: 0 }, 0.7);
      if (!live()) return;
    }
    this.revealed = true;
    void this.finish(gen);
  }
  /** Which space (1–3) a put-down at (x, y) lands in, or null off the frame. */
  private spaceAt(x: number, y: number): number | null {
    const i =
      this.pieceBoxes?.slots.findIndex((s) => Math.abs(x - s.x) <= 150 && Math.abs(y - s.y) <= 50) ?? -1;
    return i < 0 ? null : i + 1;
  }
  private drop(piece: number, x: number, y: number): boolean {
    if (!this.alive || this.finished) return false;
    const slot = this.spaceAt(x, y);
    if (slot === null) return false;
    const result = this.relay.place(piece, slot);
    if (result === 'ignored') return false;
    if (result === 'wrong') {
      sfx.boing();
      void this.ctx.say('relay-woods.wrong-space', { m: slot, n: piece });
      return false;
    }
    const gen = this.generation;
    sfx.bell(4 + this.relay.sent);
    // Redraw after the drag handler returns, not inside it.
    void Promise.resolve().then(() => {
      if (!this.alive || gen !== this.generation) return;
      this.draw();
      if (result === 'whole') {
        this.busy = true;
        void this.finish(gen);
      } else this.instruct();
    });
    return true;
  }
  private ribbon() {
    const r = this.relay,
      p = this.boxes.ribbon,
      n = new Container();
    n.position.set(p.x, p.y);
    n.eventMode = 'none';
    const g = new Graphics();
    n.addChild(g);
    const dots = (count: number, y: number, color: number) => {
      const shown = Math.min(12, count),
        start = -shown * 9;
      for (let i = 0; i < shown; i++) g.circle(start + i * 18, y, 6).fill(color);
    };
    dots(r.hops, 0, swatch.blue.line);
    if (r.plan.level === 4) dots(r.optimum, 28, swatch.green.line);
    const t = label(
      r.plan.level === 4
        ? `${r.hops} ${r.hops === 1 ? 'hop' : 'hops'} • fewest ${r.optimum}`
        : `${r.hops} ${r.hops === 1 ? 'hop' : 'hops'}`,
      19,
    );
    t.position.set(0, r.plan.level === 4 ? 50 : 22);
    n.addChild(t);
    this.board.addChild(n);
  }
  private async hop(id: string) {
    const r = this.relay,
      result = r.tap(id);
    if (result === 'ignored') return;
    this.busy = true;
    const gen = this.generation;
    if (result !== 'hop') {
      sfx.boing();
      await this.ctx.say(
        result === 'blocked'
          ? 'relay-woods.blocked'
          : result === 'not-next'
            ? 'relay-woods.not-next'
            : 'relay-woods.unjoined',
      );
      if (!this.alive || gen !== this.generation) return;
      r.feedbackDone();
      this.busy = false;
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.arrival(r.settle(), gen);
      return;
    }
    const to = this.boxes.nodes[id];
    await this.ctx.tw.to(this.message, { x: to.x + 36, y: to.y - 23 }, { duration: 0.4 });
    if (!this.alive || gen !== this.generation) return;
    this.arrival(r.settle(), gen);
  }
  private arrival(result: ReturnType<Relay['settle']>, gen: number) {
    if (result === 'delivered' || result === 'seen' || result === 'wrong-lock') {
      void this.answer(result, gen);
      return;
    }
    this.draw();
    if (result === 'piece') {
      this.busy = false;
      this.instruct();
      return;
    }
    if (result === 'ticked') {
      this.busy = true;
      void this.lastTick(gen);
      return;
    }
    if (result === 'arrived') {
      this.busy = true;
      sfx.bell(5);
      void this.finish(gen);
      return;
    }
    if (result === 'long') {
      this.busy = true;
      sfx.bell(3);
      void this.retry(gen);
      return;
    }
    this.busy = false;
  }
  private async finish(gen: number) {
    // At 8–9 the receiver has already answered the last message.
    if (!this.mail)
      await this.ctx.say(this.five ? 'relay-woods.whole' : 'relay-woods.arrived', {
        friend: this.relay.plan.names.R,
      });
    if (!this.alive || gen !== this.generation) return;
    const result = this.relay.complete();
    if (result) {
      this.finished = true;
      this.ctx.finish(result);
    }
  }
  private async retry(gen: number) {
    await this.ctx.say('relay-woods.arrived');
    if (!this.alive || gen !== this.generation) return;
    await this.ctx.say('relay-woods.long', { n: this.relay.lastArrival, few: this.relay.optimum });
    if (!this.alive || gen !== this.generation) return;
    this.relay.feedbackDone();
    this.busy = false;
    this.draw();
    this.instruct();
  }
  askForHint() {
    if (!this.alive || this.busy || this.finished || !this.ghost.idle) return;
    this.relay.help();
    if (this.asked) {
      this.autoHelp = true;
      return;
    }
    this.asked = true;
    if (this.relay.phase === 'wrapping' || this.relay.phase === 'locking') {
      void this.ctx.say(this.relay.phase === 'wrapping' ? 'relay-woods.wrap-hint' : 'relay-woods.lock-hint', {
        friend: this.relay.plan.names.R,
      });
      return;
    }
    if (this.relay.phase === 'choosing') {
      void this.ctx.say(this.seven ? 'relay-woods.no-tick' : 'relay-woods.resend', {
        friend: this.relay.plan.names.R,
      });
      return;
    }
    if (this.relay.phase === 'placing') {
      void this.ctx.say('relay-woods.space-hint', { n: this.relay.piece ?? 1 });
      return;
    }
    void this.ctx.say(this.relay.next === 'reset' ? 'relay-woods.reset-hint' : 'relay-woods.hint');
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (!this.alive || this.busy || this.finished) return null;
    const r = this.relay;
    if (r.phase === 'wrapping' || r.phase === 'locking') {
      const c = this.choices.get(r.phase === 'wrapping' ? r.rightWrap : 'receiver');
      return c ? { tap: { on: c } } : null;
    }
    if (r.phase === 'choosing') {
      const copy = r.plan.lost === null ? undefined : this.copies.get(r.plan.lost);
      return copy ? { tap: { on: copy } } : null;
    }
    if (r.phase === 'placing') {
      const n = r.piece,
        slot = n === null ? undefined : this.pieceBoxes?.slots[n - 1];
      if (!this.card || !slot || this.drag?.dragging) return null;
      return { drag: { on: this.card }, to: { on: this.board, x: slot.x, y: slot.y } };
    }
    if (r.phase !== 'ready') return null;
    // Demo previews the level's distinctive choice using the same input handlers.
    if (this.ctx.demo && !this.five) {
      const l = this.relay.plan.level;
      const script =
        l === 2
          ? ['A', 'S', 'B', 'R']
          : l === 3
            ? ['A', 'S', 'B', 'R']
            : l === 4
              ? ['B', 'C', 'R', 'A', 'R']
              : ['A', 'R'];
      const id = script[this.demoStep];
      if (id) {
        this.demoStep++;
        return { tap: { on: this.friends.get(id)! } };
      }
    }
    const n = this.relay.next;
    return { tap: { on: n === 'reset' ? this.reset : this.friends.get(n)! } };
  }
  update(dt: number) {
    this.clock += dt;
    if (this.wave)
      this.wave.rotation = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 0
        : Math.sin(this.clock * 4) * 0.18;
    this.ghost.update(dt);
    if (this.autoHelp && this.ghost.idle) {
      const a = this.autotouch();
      if (a) this.ghost.start(a);
    }
    this.glow.clear();
    const r = this.relay;
    const space = r.piece === null ? undefined : this.pieceBoxes?.slots[r.piece - 1];
    if (r.phase === 'placing' && r.hints && space)
      this.glow
        .roundRect(space.x - 158, space.y - 56, 316, 112, 16)
        .stroke({ width: 5 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
    const copy = r.plan.lost === null ? undefined : this.copies.get(r.plan.lost);
    const choice = this.choices.get(r.phase === 'wrapping' ? r.rightWrap : 'receiver');
    if ((r.phase === 'wrapping' || r.phase === 'locking') && r.hints && choice)
      this.glow
        .roundRect(choice.x - 62, choice.y - 62, 124, 124, 20)
        .stroke({ width: 5 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
    if (r.phase === 'choosing' && r.hints && copy)
      this.glow
        .roundRect(copy.x - 62, copy.y - 62, 124, 124, 20)
        .stroke({ width: 5 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
    if (r.phase === 'ready' && (r.hints || r.plan.level === 1)) {
      const id = r.next,
        n = id === 'reset' ? this.boxes.reset : this.boxes.nodes[id];
      if (n)
        this.glow.roundRect(n.x - 66, n.y - 66, 132, 132, 24).stroke({
          width: r.hints ? 5 + Math.sin(this.clock * 5) : 2,
          color: r.hints ? swatch.yellow.fill : swatch.green.line,
        });
    }
  }
  resize(v: View) {
    this.generation++;
    this.release();
    this.ghost.stop();
    this.ctx.tw.kill(this.message);
    this.view = v;
    this.backdrop.resize(v);
    const r = this.relay;
    // Animations in flight are dropped: the copies show every tick the receiver has sent, and a finished round's hill is gone.
    this.stopFlyers();
    this.ticks = new Set(r.placed);
    if (r.phase === 'done') this.revealed = true;
    // Levels 8–9: an answer in progress is dropped, and an envelope flying back is home at once.
    this.popping = null;
    r.returned();
    if (r.phase === 'flying') {
      const result = r.settle();
      this.draw();
      this.arrival(result, this.generation);
      return;
    }
    this.draw();
    if (r.phase === 'auto') {
      this.busy = true;
      void this.autoPlay(this.generation);
    } else if (r.phase === 'waiting') {
      this.busy = true;
      void this.quietWait(this.generation);
    } else if (r.phase === 'done') {
      this.busy = true;
      void this.finish(this.generation);
    } else if (r.phase === 'retry') {
      this.busy = true;
      void this.retry(this.generation);
    } else {
      r.feedbackDone();
      this.busy = false;
    }
  }
  destroy() {
    this.alive = false;
    this.generation++;
    this.release();
    this.ghost.stop();
    this.ctx.tw.kill(this.message);
    this.stopFlyers();
    this.drag?.destroy();
    this.drag = null;
    this.relay.destroy();
    this.ctx.untrack(this.companion);
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`); levels 10 to 13 have their own boards. */
export const create: GameModule['create'] = (ctx) =>
  Math.floor(ctx.level) >= 13
    ? new LocksWoods(ctx)
    : Math.floor(ctx.level) >= 12
      ? new PathsWoods(ctx)
      : Math.floor(ctx.level) >= 11
        ? new AskWoods(ctx)
        : Math.floor(ctx.level) >= 10
          ? new JoinWoods(ctx)
          : new RelayWoods(ctx);
