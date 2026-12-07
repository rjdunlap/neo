import { Container, EventBoundary, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { GhostFinger } from '../../engine/ghost';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { helpArt, key, lockbox, mosaic, padlock, resetArt, stump, thought } from './art';
import {
  Lockbox,
  lockFixture,
  lockLayout,
  lockRoundFor,
  picture,
  PICTURES,
  type AskBoxes,
  type Point,
} from './logic';

/** Where the box sits on its holder's stump, and how wide it is drawn there. */
const HELD = { x: 34, y: -34, size: 62 };

/**
 * Relay Woods level 13 *Two locks* (docs/definitions/relay-cases.md): level 10's ellipse of friends, the surprise in a
 * box with two hasps at the pet. The pet and each receiver keep their own padlock (a badge on their stump) and its key.
 * A tap on the friend holding the box snaps their padlock on or opens it; a tap on a neighbour sends the box one hop.
 * A box with no padlock handed to a carrier is seen (a bubble shows the surprise, one miss) and comes back. When every
 * receiver has opened it, the guide says once whether fewer hops would do, and the round finishes.
 */
export class LocksWoods implements Game {
  readonly lock;
  readonly root = new Container();
  readonly board = new Container();
  readonly glow = new Graphics();
  readonly ghost;
  readonly companion;
  readonly backdrop;
  readonly stumps: Container[] = [];
  readonly surprise;
  reset!: Container;
  help!: Container;
  /** The box as drawn: at its holder, or on its way during a hop. */
  box: Container | null = null;
  view: View;
  boxes: AskBoxes;
  alive = true;
  busy = false;
  finished = false;
  /** While a hop is shown: the stump the box is drawn at (the model has already moved it). */
  private shownAt: number | null = null;
  /** A carrier whose bubble shows the surprise they saw. */
  private seenBy: number | null = null;
  private generation = 0;
  private pending: { node: Container; pointer: number } | null = null;
  private clock = 0;
  private asked = false;
  private autoHelp = false;
  get misses() {
    return this.lock.misses;
  }
  get hints() {
    return this.lock.hints;
  }
  private cancel = (e: Event) => {
    if (e instanceof PointerEvent && this.pending && e.pointerId !== this.pending.pointer) return;
    this.release();
  };
  constructor(private ctx: GameContext) {
    this.companion = ctx.companion();
    ctx.track(this.companion);
    this.companion.eventMode = 'none';
    this.lock = new Lockbox(ctx.demo ? lockFixture('13a') : lockRoundFor(ctx.rng));
    this.surprise = picture(ctx.demo ? 'cake' : ctx.rng.pick(PICTURES));
    this.view = ctx.view;
    this.boxes = lockLayout(this.view, this.lock.round);
    this.backdrop = new Backdrop(
      { sky: [0xffe2c4, cream], hills: [0xd8ecb0, 0xbfe39a], horizon: 0.4, seed: 137, clouds: 2, sun: true },
      this.view,
    );
    this.ghost = new GhostFinger(this.root, new EventBoundary(this.root));
    ctx.stage.addChild(this.backdrop, this.root);
    this.root.addChild(this.board, this.glow, this.companion, this.ghost.hand);
    this.glow.eventMode = 'none';
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
  }
  private name(i: number) {
    return this.lock.round.names[i];
  }
  /** A name inside a sentence: the pet is "your pet". */
  private spoken(i: number) {
    return i === 0 ? 'your pet' : this.name(i);
  }
  private get receivers() {
    return this.lock.case.receivers;
  }
  /** Each owner's padlock colour: the pet's own colour, then a different one for each receiver. */
  color(owner: number): number {
    const pet: ColorName = this.companion.color;
    if (owner === 0) return swatch[pet].fill;
    const others = (['purple', 'orange', 'blue', 'green', 'red'] as const).filter((c) => c !== pet);
    return swatch[others[this.receivers.indexOf(owner)] ?? others[0]].fill;
  }
  start() {
    this.generation++;
    this.draw();
    const [a, b] = this.receivers;
    if (b === undefined) void this.ctx.instruct('relay-woods.thirteen', { friend: this.name(a) });
    else void this.ctx.instruct('relay-woods.thirteen-two', { friend: this.name(a), other: this.name(b) });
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
    onTap(n, (e) => {
      if (!this.alive || this.busy || this.finished || this.pending) return;
      n.alpha = 0.65;
      this.pending = { node: n, pointer: e.pointerId };
    });
    n.on('pointerup', (e: FederatedPointerEvent) => {
      if (this.pending?.node !== n || this.pending.pointer !== e.pointerId) return;
      const q = n.toLocal(e.global);
      const inside = Math.abs(q.x) <= w / 2 && Math.abs(q.y) <= h / 2;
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
    this.stumps.length = 0;
    if (this.box) this.ctx.tw.kill(this.box);
    this.box = null;
  }
  private controlArt(text: string, icon: Container) {
    const a = new Container();
    a.addChild(
      new Graphics().roundRect(-65, -50, 130, 100, 18).fill(cream).stroke({ width: 4, color: wood.line }),
      icon,
    );
    icon.y = -9;
    const t = label(text, 21);
    t.y = 29;
    a.addChild(t);
    return a;
  }
  private draw() {
    this.clear();
    const l = this.lock,
      c = l.case,
      s = l.state,
      box = (this.boxes = lockLayout(this.view, l.round)),
      at = box.stumps,
      paths = new Graphics(),
      locks = s.locks.map((o) => this.color(o));
    paths.eventMode = 'none';
    this.board.addChild(paths);
    for (const [p, q] of c.paths) {
      paths.moveTo(at[p].x, at[p].y).lineTo(at[q].x, at[q].y).stroke({ width: 16, color: wood.line });
      paths.moveTo(at[p].x, at[p].y).lineTo(at[q].x, at[q].y).stroke({ width: 10, color: wood.fill });
    }
    // The request sign: the box as it is now (its padlocks), and who the surprise is for.
    const sign = new Container();
    sign.position.set(box.request.x, box.request.y);
    sign.addChild(
      new Graphics().roundRect(-200, -33, 400, 66, 14).fill(cream).stroke({ width: 4, color: wood.line }),
    );
    const icon = lockbox(locks, 66);
    icon.position.set(-152, 2);
    const names = this.receivers.map((r) => this.name(r)).join(' and ');
    const ask = label(`A surprise for ${names}`, 22);
    // Fit two long names beside the padlock icon (the sign's text room is about 300 units).
    if (ask.width > 300) ask.scale.set(300 / ask.width);
    ask.x = 36;
    sign.addChild(icon, ask);
    sign.eventMode = 'none';
    this.board.addChild(sign);
    for (let i = 0; i < c.n; i++) {
      const art = new Container();
      art.addChild(stump());
      if (i !== 0) {
        const k = new Critter(CRITTERS[i % 2 ? 'bunny' : 'duck']);
        k.alive = false;
        k.scale.set(0.24);
        k.position.set(0, 25);
        art.addChild(k);
      }
      const name = label(this.name(i), 22);
      name.position.set(0, 49);
      art.addChild(name);
      if (c.owners.includes(i)) {
        // The owner's badge: their open padlock while it is off the box, their key while it is on.
        const badge = s.locks.includes(i) ? key(this.color(i), 40) : padlock(this.color(i), false, 40);
        badge.position.set(-38, s.locks.includes(i) ? -34 : -30);
        art.addChild(badge);
      }
      if (s.opened.includes(i)) {
        const held = mosaic(this.surprise, 34);
        held.position.set(-40, 6);
        held.rotation = -0.12;
        art.addChild(held);
      }
      this.stumps.push(this.button(at[i], 120, 120, art, () => this.tap(i)));
    }
    if (this.seenBy !== null) {
      const p = box.bubbles[this.seenBy],
        b = thought(mosaic(this.surprise, 40), p.y < at[this.seenBy].y);
      b.position.set(p.x, p.y);
      this.board.addChild(b);
    }
    if (!l.done || this.shownAt !== null) {
      const holder = at[this.shownAt ?? s.at];
      this.box = lockbox(locks, HELD.size);
      this.box.position.set(holder.x + HELD.x, holder.y + HELD.y);
      this.board.addChild(this.box);
    }
    this.reset = this.button(box.reset, 130, 100, this.controlArt('Start over', resetArt()), () =>
      this.startOver(),
    );
    this.help = this.button(box.help, 130, 100, this.controlArt('Help', helpArt()), () => this.askForHint());
    this.fitPet(at[0]);
    this.root.addChild(this.glow, this.companion, this.ghost.hand);
  }
  private fitPet(p: Point) {
    const b = this.companion.bodyBounds(),
      s = Math.min(72 / b.width, 76 / b.height);
    this.companion.scale.set(s);
    this.companion.position.set(p.x - (b.x + b.width / 2) * s, p.y - 7 - (b.y + b.height / 2) * s);
    this.root.addChild(this.companion);
  }
  private async slide(to: number) {
    const p = this.boxes.stumps[to];
    if (this.box) await this.ctx.tw.to(this.box, { x: p.x + HELD.x, y: p.y + HELD.y }, { duration: 0.35 });
  }
  private tap(i: number) {
    const l = this.lock,
      from = l.state.at,
      hadHint = l.hints > 0,
      result = l.tap(i);
    if (result === 'ignored') return;
    if (result === 'far') {
      sfx.boing();
      void this.ctx.say('relay-woods.unjoined');
      return;
    }
    if (result === 'full') {
      sfx.boing();
      void this.ctx.say('relay-woods.full', { friend: this.name(i) });
      return;
    }
    if (result === 'locked' || result === 'opened-own') {
      sfx.pop();
      this.draw();
      return;
    }
    const gen = this.generation;
    this.busy = true;
    sfx.tick();
    if (result === 'seen') void this.showSeen(gen, from, i, !hadHint && l.hints > 0);
    else if (i === from) void this.showOpened(gen, i);
    else void this.showHop(gen, from, i, result === 'opened');
  }
  private async showHop(gen: number, from: number, to: number, opened: boolean) {
    this.shownAt = from;
    this.draw();
    await this.slide(to);
    if (!this.alive || gen !== this.generation) return;
    this.shownAt = null;
    if (opened) await this.showOpened(gen, to);
    else {
      this.busy = false;
      this.draw();
    }
  }
  /** A box with no padlock reached a carrier: their bubble shows the surprise, then the box comes back. */
  private async showSeen(gen: number, from: number, to: number, hinted: boolean) {
    this.shownAt = from;
    this.draw();
    await this.slide(to);
    if (!this.alive || gen !== this.generation) return;
    this.seenBy = to;
    this.shownAt = to;
    this.draw();
    sfx.boing();
    await Promise.all([this.ctx.say('relay-woods.saw-it', { friend: this.name(to) }), this.ctx.tw.wait(1.5)]);
    if (!this.alive || gen !== this.generation) return;
    this.seenBy = null;
    this.draw();
    await this.slide(from);
    if (!this.alive || gen !== this.generation) return;
    this.shownAt = null;
    this.busy = false;
    this.draw();
    if (hinted) this.sayHint();
  }
  /** A receiver opened the box: they hold up the surprise; once every receiver has, the round finishes. */
  private async showOpened(gen: number, who: number) {
    this.shownAt = null;
    this.draw();
    const p = this.boxes.stumps[who];
    this.ctx.particles.burst(p.x, p.y - 30, {
      kind: 'dot',
      colors: [swatch.yellow.fill, 0xffffff, swatch.pink.light],
      count: 12,
    });
    sfx.sparkle();
    await this.ctx.say('relay-woods.opened', { friend: this.name(who) });
    if (!this.alive || gen !== this.generation) return;
    if (!this.lock.done) {
      this.busy = false;
      this.draw();
      return;
    }
    sfx.bell(5);
    const last = this.name(who);
    await this.ctx.say(this.lock.fewest ? 'relay-woods.fewest-hops' : 'relay-woods.fewer-hops', {
      friend: last,
    });
    if (!this.alive || gen !== this.generation) return;
    this.finish();
  }
  private finish() {
    const result = this.lock.complete();
    if (result) {
      this.finished = true;
      this.ctx.finish(result);
    }
  }
  private startOver() {
    if (!this.lock.reset()) return;
    sfx.tick();
    this.draw();
  }
  /** The spoken hint follows the glow: where to send the box, or whose padlock to snap on or open. */
  private sayHint() {
    const l = this.lock,
      m = l.next;
    if (!m) return;
    if ('hop' in m) void this.ctx.say('relay-woods.send-hint', { friend: this.spoken(m.hop) });
    else if (l.state.locks.includes(m.own))
      void this.ctx.say('relay-woods.open-own', { friend: this.spoken(m.own) });
    else void this.ctx.say('relay-woods.lock-own', { friend: this.spoken(m.own) });
  }
  askForHint() {
    if (!this.alive || this.busy || this.finished || !this.ghost.idle) return;
    this.lock.help();
    this.draw();
    if (this.asked) {
      this.autoHelp = true;
      return;
    }
    this.asked = true;
    this.sayHint();
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  /** Taps the next move of a best plan: a neighbour to hop to, or the holder to snap on or open their padlock. */
  autotouch(): TouchIntent | null {
    if (!this.alive || this.busy || this.finished || this.lock.done) return null;
    const m = this.lock.next,
      on = m ? this.stumps['hop' in m ? m.hop : m.own] : undefined;
    return on ? { tap: { on } } : null;
  }
  update(dt: number) {
    this.clock += dt;
    this.ghost.update(dt);
    if (this.autoHelp && this.ghost.idle) {
      const a = this.autotouch();
      if (a) this.ghost.start(a);
    }
    this.glow.clear();
    const l = this.lock;
    if (l.hints && !l.done && !this.busy) {
      const m = l.next,
        s = m ? ('hop' in m ? m.hop : m.own) : null,
        p = s === null ? undefined : this.boxes.stumps[s];
      if (p)
        this.glow
          .roundRect(p.x - 66, p.y - 66, 132, 132, 24)
          .stroke({ width: 5 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
    }
  }
  resize(v: View) {
    this.generation++;
    this.release();
    this.ghost.stop();
    this.view = v;
    this.backdrop.resize(v);
    // A hop or a seen surprise in progress ends at once: the model already holds where the box is.
    this.shownAt = null;
    this.seenBy = null;
    this.busy = false;
    this.draw();
    if (this.lock.done && !this.finished) this.finish();
  }
  destroy() {
    this.alive = false;
    this.generation++;
    this.release();
    this.ghost.stop();
    this.ctx.untrack(this.companion);
  }
}
