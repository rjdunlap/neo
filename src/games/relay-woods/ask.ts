import { Container, EventBoundary, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { GhostFinger } from '../../engine/ghost';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { helpArt, postcard, stump, thought } from './art';
import {
  Asker,
  askFixture,
  askLayout,
  askRoundFor,
  picture,
  PICTURES,
  type AskBoxes,
  type Point,
} from './logic';

/**
 * Relay Woods level 11 *Who saw it?* (docs/definitions/relay-cases.md): level 10's ellipse of friends, the pet at stump 0
 * and the receiver holding a hello postcard. She taps a friend to ask whether they carried it; the answer stays up in a
 * bubble beside them (the postcard, or empty). When one group of carriers is left, they hold up the postcard together,
 * the guide says once whether fewer asks were possible, and the round finishes. Nothing here is a miss.
 */
export class AskWoods implements Game {
  readonly asker;
  readonly root = new Container();
  readonly board = new Container();
  readonly glow = new Graphics();
  readonly ghost;
  readonly companion;
  readonly backdrop;
  readonly stumps: Container[] = [];
  readonly hello;
  help!: Container;
  view: View;
  boxes: AskBoxes;
  alive = true;
  busy = false;
  finished = false;
  private generation = 0;
  private pending: { node: Container; pointer: number } | null = null;
  private clock = 0;
  private asked = false;
  private autoHelp = false;
  get misses() {
    return this.asker.misses;
  }
  get hints() {
    return this.asker.hints;
  }
  private cancel = (e: Event) => {
    if (e instanceof PointerEvent && this.pending && e.pointerId !== this.pending.pointer) return;
    this.release();
  };
  constructor(private ctx: GameContext) {
    this.companion = ctx.companion();
    ctx.track(this.companion);
    this.companion.eventMode = 'none';
    this.asker = new Asker(ctx.demo ? askFixture('11a') : askRoundFor(ctx.rng));
    this.hello = picture(ctx.demo ? 'flower' : ctx.rng.pick(PICTURES));
    this.view = ctx.view;
    this.boxes = askLayout(this.view, this.asker.round);
    this.backdrop = new Backdrop(
      { sky: [0xffe2c4, cream], hills: [0xd8ecb0, 0xbfe39a], horizon: 0.4, seed: 131, clouds: 2, sun: true },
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
    return this.asker.round.names[i];
  }
  private get receiver() {
    return this.asker.round.case.receiver;
  }
  start() {
    this.generation++;
    this.draw();
    void this.ctx.instruct('relay-woods.eleven', { friend: this.name(this.receiver) });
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
  }
  private draw() {
    this.clear();
    const a = this.asker,
      c = a.round.case,
      box = (this.boxes = askLayout(this.view, a.round)),
      at = box.stumps,
      paths = new Graphics(),
      carriers = a.carriers;
    paths.eventMode = 'none';
    this.board.addChild(paths);
    for (const [p, q] of c.paths) {
      paths.moveTo(at[p].x, at[p].y).lineTo(at[q].x, at[q].y).stroke({ width: 16, color: wood.line });
      paths.moveTo(at[p].x, at[p].y).lineTo(at[q].x, at[q].y).stroke({ width: 10, color: wood.fill });
    }
    // The request sign: the hello postcard, and who it reached.
    const sign = new Container();
    sign.position.set(box.request.x, box.request.y);
    sign.addChild(
      new Graphics().roundRect(-200, -33, 400, 66, 14).fill(cream).stroke({ width: 4, color: wood.line }),
    );
    const card = postcard(this.hello, 60);
    card.x = -160;
    sign.addChild(card);
    const ask = label(`Who carried it to ${this.name(c.receiver)}?`, 20);
    ask.x = 30;
    sign.addChild(ask);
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
      if (i === c.receiver || carriers?.includes(i)) {
        const held = postcard(this.hello, 54);
        held.position.set(30, -28);
        held.rotation = i === c.receiver ? 0.12 : -0.12;
        art.addChild(held);
      }
      this.stumps.push(this.button(at[i], 120, 120, art, () => this.tap(i)));
    }
    for (const [f, yes] of a.asked) {
      const p = box.bubbles[f],
        inside = yes ? postcard(this.hello, 46) : new Container();
      const b = thought(inside, p.y < at[f].y);
      b.position.set(p.x, p.y);
      this.board.addChild(b);
    }
    const control = new Container();
    control.addChild(
      new Graphics().roundRect(-65, -50, 130, 100, 18).fill(cream).stroke({ width: 4, color: wood.line }),
    );
    const icon = helpArt();
    icon.y = -9;
    const t = label('Help', 21);
    t.y = 29;
    control.addChild(icon, t);
    this.help = this.button(box.help, 130, 100, control, () => this.askForHint());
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
  private tap(i: number) {
    const a = this.asker,
      hadHint = a.hints > 0,
      { result, certain } = a.ask(i);
    if (result === 'ignored') return;
    const friend = this.name(i);
    sfx.tick();
    if (result === 'repeat') {
      void this.ctx.say(a.asked.get(i) ? 'relay-woods.carried' : 'relay-woods.not-me', { friend });
      return;
    }
    this.draw();
    const gen = this.generation;
    if (a.done) {
      this.busy = true;
      void this.reveal(gen, result === 'yes', friend);
      return;
    }
    void this.ctx
      .say(result === 'yes' ? 'relay-woods.carried' : 'relay-woods.not-me', { friend })
      .then(() => {
        if (!this.alive || gen !== this.generation || this.finished) return;
        if (certain) void this.ctx.say('relay-woods.knew', { friend });
        if (!hadHint && a.hints && a.glow !== null)
          void this.ctx.say('relay-woods.ask-hint', { friend: this.name(a.glow) });
      });
  }
  /** One group is left: its carriers hold up the postcard, the guide names the count once, and the round finishes. */
  private async reveal(gen: number, yes: boolean, friend: string) {
    const a = this.asker;
    await this.ctx.say(yes ? 'relay-woods.carried' : 'relay-woods.not-me', { friend });
    if (!this.alive || gen !== this.generation) return;
    for (const s of [...(a.carriers ?? []), this.receiver]) {
      const p = this.boxes.stumps[s];
      this.ctx.particles.burst(p.x, p.y - 30, {
        kind: 'dot',
        colors: [swatch.yellow.fill, 0xffffff, swatch.pink.light],
        count: 10,
      });
    }
    sfx.bell(5);
    const receiver = this.name(this.receiver);
    await this.ctx.say('relay-woods.who-saw', { friend: receiver });
    if (!this.alive || gen !== this.generation) return;
    await this.ctx.say(a.fewest ? 'relay-woods.fewest-asks' : 'relay-woods.fewer-asks', { friend: receiver });
    if (!this.alive || gen !== this.generation) return;
    this.finish();
  }
  private finish() {
    const result = this.asker.complete();
    if (result) {
      this.finished = true;
      this.ctx.finish(result);
    }
  }
  askForHint() {
    if (!this.alive || this.busy || this.finished || !this.ghost.idle) return;
    this.asker.help();
    this.draw();
    if (this.asked) {
      this.autoHelp = true;
      return;
    }
    this.asked = true;
    const g = this.asker.glow;
    if (g !== null) void this.ctx.say('relay-woods.ask-hint', { friend: this.name(g) });
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  /** Taps a best next ask, the first in clockwise order. */
  autotouch(): TouchIntent | null {
    if (!this.alive || this.busy || this.finished || this.asker.done) return null;
    const g = this.asker.glow,
      s = g === null ? undefined : this.stumps[g];
    return s ? { tap: { on: s } } : null;
  }
  update(dt: number) {
    this.clock += dt;
    this.ghost.update(dt);
    if (this.autoHelp && this.ghost.idle) {
      const a = this.autotouch();
      if (a) this.ghost.start(a);
    }
    this.glow.clear();
    const a = this.asker,
      g = a.glow;
    if (!a.done && a.hints && g !== null) {
      const p = this.boxes.stumps[g];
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
    this.draw();
    // A reveal in progress ends at once: the group is known, so the round finishes.
    if (this.asker.done && !this.finished) this.finish();
  }
  destroy() {
    this.alive = false;
    this.generation++;
    this.release();
    this.ghost.stop();
    this.ctx.untrack(this.companion);
  }
}
