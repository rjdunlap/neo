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
import { dottedLine, helpArt, rainCloud, rainDrops, stump } from './art';
import {
  Builder,
  joinLayout,
  pathsFixture,
  pathsRoundFor,
  samePair,
  type JoinBoxes,
  type Pair,
  type Point,
} from './logic';

/**
 * Relay Woods level 12 *Fewest new paths* (docs/definitions/relay-cases.md): level 10's ellipse of friends with dotted
 * lines where new paths may go. She taps two stumps on a dotted line to build a path (the same two again take it away),
 * then taps Rain, which sits in Start over's slot. A bridge left is rained on, the friends past it droop, and it comes
 * back with her paths kept (one miss). No bridge left: the cloud rains on each of the board's first bridges, every friend
 * stays lit, the guide says once whether fewer paths would do, and the round finishes.
 */
export class PathsWoods implements Game {
  readonly builder;
  readonly root = new Container();
  readonly board = new Container();
  readonly glow = new Graphics();
  readonly ghost;
  readonly companion;
  readonly backdrop;
  readonly stumps: Container[] = [];
  rain!: Container;
  help!: Container;
  view: View;
  boxes: JoinBoxes;
  alive = true;
  busy = false;
  finished = false;
  /** Where the cloud hangs, which path is washed out right now, and the friends drooping while cut off. */
  private cloudAt: Pair;
  private washed: Pair | null = null;
  private drooping = new Set<number>();
  /** The two stumps of a pair with no dotted line, shaking until `shakeUntil`. */
  private shaking: number[] = [];
  private shakeUntil = 0;
  private generation = 0;
  private pending: { node: Container; pointer: number } | null = null;
  private clock = 0;
  private asked = false;
  private autoHelp = false;
  get misses() {
    return this.builder.misses;
  }
  get hints() {
    return this.builder.hints;
  }
  private cancel = (e: Event) => {
    if (e instanceof PointerEvent && this.pending && e.pointerId !== this.pending.pointer) return;
    this.release();
  };
  constructor(private ctx: GameContext) {
    this.companion = ctx.companion();
    ctx.track(this.companion);
    this.companion.eventMode = 'none';
    this.builder = new Builder(ctx.demo ? pathsFixture('12a') : pathsRoundFor(ctx.rng));
    this.cloudAt = this.builder.before[0];
    this.view = ctx.view;
    this.boxes = joinLayout(this.view, this.builder.round);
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
  private name(i: number) {
    return this.builder.round.names[i];
  }
  /** The friend the safe line names: the first end of the first path in the fewest set (never the pet). */
  private get named() {
    return this.name(this.builder.target[0][0]);
  }
  start() {
    this.generation++;
    this.draw();
    void this.ctx.instruct('relay-woods.twelve');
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
  private plank(g: Graphics, a: Point, b: Point, fresh: boolean) {
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .stroke({ width: 16, color: fresh ? swatch.green.line : wood.line });
    g.moveTo(a.x, a.y)
      .lineTo(b.x, b.y)
      .stroke({ width: 10, color: fresh ? swatch.green.light : wood.fill });
  }
  /** A washed-out path: darkened, with a blue puddle across its middle. */
  private washedPlank(g: Graphics, a: Point, b: Point) {
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 14, color: 0x6f6a78 });
    const mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2;
    g.ellipse(mx, my, 34, 18).fill(swatch.blue.light).stroke({ width: 3, color: swatch.blue.line });
  }
  private draw() {
    this.clear();
    const j = this.builder,
      box = (this.boxes = joinLayout(this.view, j.round)),
      at = box.stumps,
      paths = new Graphics(),
      dots = new Graphics();
    paths.eventMode = 'none';
    dots.eventMode = 'none';
    this.board.addChild(paths, dots);
    for (const e of j.paths) {
      const fresh = j.built.includes(e);
      if (this.washed && samePair(e, this.washed)) this.washedPlank(paths, at[e[0]], at[e[1]]);
      else this.plank(paths, at[e[0]], at[e[1]], fresh);
    }
    // Dotted lines not yet built go over the planks, so the one that crosses a path still reads.
    for (const e of j.case.dotted)
      if (!j.built.some((b) => samePair(b, e))) dottedLine(dots, at[e[0]], at[e[1]]);
    for (let i = 0; i < j.case.n; i++) {
      const art = new Container(),
        cut = this.drooping.has(i),
        lifted = j.selected === i;
      art.addChild(stump());
      if (lifted)
        art.addChild(new Graphics().ellipse(0, 18, 60, 24).stroke({ width: 6, color: swatch.green.line }));
      if (i !== 0) {
        const c = new Critter(CRITTERS[i % 2 ? 'bunny' : 'duck']);
        c.alive = false;
        c.scale.set(0.24, cut ? 0.19 : 0.24);
        c.position.set(0, cut ? 30 : 25);
        art.addChild(c);
      }
      if (cut) art.alpha = 0.45;
      if (lifted) art.y = -10;
      const name = label(this.name(i), 22);
      name.position.set(0, 49 + (lifted ? 10 : 0));
      art.addChild(name);
      this.stumps.push(this.button(at[i], 120, 120, art, () => this.tap(i)));
    }
    const cloud = new Container(),
      ca = at[this.cloudAt[0]],
      cb = at[this.cloudAt[1]];
    // Low over the middle of its path and small, so it stays clear of the stumps at either end.
    cloud.position.set((ca.x + cb.x) / 2, (ca.y + cb.y) / 2 - 44);
    cloud.scale.set(0.75);
    cloud.addChild(rainCloud());
    if (this.washed && samePair(this.washed, this.cloudAt)) {
      const drops = rainDrops();
      drops.position.set(0, 34);
      cloud.addChildAt(drops, 0);
    }
    cloud.eventMode = 'none';
    this.board.addChild(cloud);
    const control = (text: string, icon: Container) => {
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
    };
    const cloudIcon = new Container(),
      small = rainCloud();
    small.scale.set(0.42);
    const drops = rainDrops(18);
    drops.scale.set(0.42);
    drops.y = 14;
    cloudIcon.addChild(drops, small);
    this.rain = this.button(box.reset, 130, 100, control('Rain', cloudIcon), () => this.test());
    this.help = this.button(box.help, 130, 100, control('Help', helpArt()), () => this.askForHint());
    this.fitPet(at[0], j.selected === 0);
    this.root.addChild(this.glow, this.companion, this.ghost.hand);
  }
  private fitPet(p: Point, lifted: boolean) {
    const b = this.companion.bodyBounds(),
      s = Math.min(72 / b.width, 76 / b.height);
    this.companion.scale.set(s);
    this.companion.position.set(
      p.x - (b.x + b.width / 2) * s,
      p.y - 7 - (lifted ? 10 : 0) - (b.y + b.height / 2) * s,
    );
    this.root.addChild(this.companion);
  }
  private tap(i: number) {
    const j = this.builder,
      was = j.selected,
      result = j.tap(i);
    if (result === 'ignored') return;
    if (result === 'joined') {
      sfx.boing();
      this.draw();
      void this.ctx.say('relay-woods.joined-already', { friend: this.name(was!), other: this.name(i) });
      return;
    }
    if (result === 'no-path') {
      sfx.boing();
      this.shaking = [was!, i];
      this.shakeUntil = this.clock + 0.45;
      this.draw();
      void this.ctx.say('relay-woods.no-path');
      return;
    }
    if (result === 'built') sfx.pop();
    else sfx.tick();
    this.draw();
    if (
      result === 'built' &&
      j.hints &&
      j.built.at(-1) &&
      !j.target.some((e) => samePair(e, j.built.at(-1)!))
    )
      void this.ctx.say('relay-woods.not-needed');
  }
  /** Rain: no bridge left rains on each first bridge and finishes; any bridge left washes out (one miss). */
  private test() {
    const j = this.builder,
      had = j.hints > 0,
      result = j.rain();
    if (result === 'ignored') return;
    this.busy = true;
    sfx.tick();
    this.draw();
    if (result === 'safe') void this.testSafe(this.generation);
    else void this.testCut(this.generation, !had && j.hints > 0);
  }
  private async testSafe(gen: number) {
    const j = this.builder;
    for (const bridge of j.before) {
      this.cloudAt = bridge;
      this.washed = bridge;
      this.draw();
      sfx.splash();
      await this.ctx.tw.wait(0.5);
      if (!this.alive || gen !== this.generation) return;
    }
    this.washed = null;
    this.draw();
    for (const e of j.built) {
      const a = this.boxes.stumps[e[0]],
        b = this.boxes.stumps[e[1]];
      for (let k = 1; k < 6; k++)
        this.ctx.particles.burst(a.x + ((b.x - a.x) * k) / 6, a.y + ((b.y - a.y) * k) / 6, {
          kind: 'dot',
          colors: [swatch.yellow.fill, 0xffffff],
          count: 4,
        });
    }
    for (let i = 1; i < j.case.n; i++) {
      const p = this.boxes.stumps[i];
      this.ctx.particles.burst(p.x, p.y - 20, {
        kind: 'dot',
        colors: [swatch.yellow.fill, 0xffffff, swatch.green.light],
        count: 10,
      });
    }
    sfx.bell(5);
    await this.ctx.say('relay-woods.safe', { friend: this.named });
    if (!this.alive || gen !== this.generation) return;
    await this.ctx.say(j.fewest ? 'relay-woods.fewest-paths' : 'relay-woods.fewer-paths');
    if (!this.alive || gen !== this.generation) return;
    this.finish();
  }
  /** A bridge is left: the cloud moves to it and rains, the friends past it droop, then it comes back. */
  private async testCut(gen: number, hinted: boolean) {
    const cut = this.builder.cutOff();
    if (cut) {
      this.cloudAt = cut.bridge;
      this.washed = cut.bridge;
      this.drooping = new Set(cut.group);
      this.draw();
      sfx.splash();
      const names = cut.group.map((s) => this.name(s)),
        friends = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
      await Promise.all([this.ctx.say('relay-woods.cut-off', { friends }), this.ctx.tw.wait(1.5)]);
      if (!this.alive || gen !== this.generation) return;
    }
    this.afterCut();
    if (hinted) this.sayHint();
  }
  private afterCut() {
    this.builder.rained();
    this.washed = null;
    this.drooping = new Set();
    this.busy = false;
    this.draw();
  }
  private finish() {
    this.builder.rained();
    const result = this.builder.complete();
    if (result) {
      this.finished = true;
      this.ctx.finish(result);
    }
  }
  /** The spoken hint follows the glow: a path to take away, a path to build, or the cloud. */
  private sayHint() {
    const j = this.builder,
      aim = j.aim;
    if (aim && j.built.some((e) => samePair(e, aim))) void this.ctx.say('relay-woods.not-needed');
    else if (aim) void this.ctx.say('relay-woods.join-hint', { friend: this.name(aim[0]) });
    else void this.ctx.say('relay-woods.rain-hint');
  }
  askForHint() {
    if (!this.alive || this.busy || this.finished || !this.ghost.idle) return;
    this.builder.help();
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
  /** Taps the glow: a stump of the aimed path (or a stray selection to drop it), else Rain. */
  autotouch(): TouchIntent | null {
    if (!this.alive || this.busy || this.finished || this.builder.phase !== 'choosing') return null;
    const m = this.builder.next,
      on = m === 'rain' ? this.rain : this.stumps[m.stump];
    return on ? { tap: { on } } : null;
  }
  update(dt: number) {
    this.clock += dt;
    this.ghost.update(dt);
    if (this.autoHelp && this.ghost.idle) {
      const a = this.autotouch();
      if (a) this.ghost.start(a);
    }
    const at = this.boxes.stumps;
    for (const s of this.shaking) {
      const n = this.stumps[s];
      if (!n || n.destroyed) continue;
      n.x = at[s].x + (this.clock < this.shakeUntil ? Math.sin(this.clock * 50) * 8 : 0);
    }
    if (this.clock >= this.shakeUntil) this.shaking = [];
    this.glow.clear();
    const j = this.builder;
    if (j.phase === 'choosing' && j.hints) {
      const m = j.next,
        stroke = { width: 5 + Math.sin(this.clock * 5), color: swatch.yellow.fill };
      if (m === 'rain') {
        const p = this.boxes.reset;
        this.glow.roundRect(p.x - 71, p.y - 56, 142, 112, 22).stroke(stroke);
      } else {
        // Both ends of the aimed path glow until one is chosen; then the other end (or the stray choice to drop).
        const aim = j.aim,
          ends = j.selected === null && aim ? aim : [m.stump];
        for (const s of ends) {
          const p = at[s];
          if (p) this.glow.roundRect(p.x - 66, p.y - 66, 132, 132, 24).stroke(stroke);
        }
      }
    }
  }
  resize(v: View) {
    this.generation++;
    this.release();
    this.ghost.stop();
    this.shaking = [];
    this.view = v;
    this.backdrop.resize(v);
    const j = this.builder;
    // A test in progress ends at once: a safe one finishes, a cut one comes back.
    if (j.phase === 'raining') {
      this.washed = null;
      this.draw();
      this.finish();
      return;
    }
    if (j.phase === 'cut') {
      this.afterCut();
      return;
    }
    this.draw();
  }
  destroy() {
    this.alive = false;
    this.generation++;
    this.release();
    this.ghost.stop();
    this.ctx.untrack(this.companion);
  }
}
