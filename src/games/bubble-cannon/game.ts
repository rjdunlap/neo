import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { bubbleArt, cannonArt, frameArt, poolArt } from './art';
import {
  aimToward,
  at,
  BOARD_H,
  BOARD_W,
  boardLayout,
  CANNON,
  centre,
  cloneBoard,
  friendsOn,
  isStone,
  jammed,
  keepOrLoad,
  letGo,
  loadNext,
  neighbours,
  parAim,
  parControls,
  parStart,
  parStep,
  pathToPost,
  planFor,
  POOL,
  RESTART,
  roundBoards,
  shoot,
  solve,
  STONE,
  WAITING,
  type Board,
  type Bubble,
  type Cell,
  type Load,
  type ParLoads,
  type Plan,
  type Pt,
  type Round as BoardRound,
  type Shot,
} from './logic';

/** Units a second a fired bubble travels. */
const SPEED = 1500;
const FRIEND_SCALE = 0.3;
const key = (c: Cell) => c.r * 10 + c.c;
const FRIEND_NAME: Record<string, string> = {
  duck: 'The duck',
  bunny: 'The bunny',
  cat: 'The cat',
  mouse: 'The mouse',
  hen: 'The hen',
};

interface Node {
  art: Container;
  bubble: Bubble;
}

class BubbleCannon implements Game {
  private readonly back: Backdrop;
  private readonly board = new Container();
  private readonly frame = frameArt(BOARD_W, BOARD_H);
  private readonly pool = poolArt(POOL.x0, POOL.y0, POOL.x1, POOL.y1);
  private readonly poolFriends = new Container();
  private readonly cluster = new Container();
  private readonly pathG = new Graphics();
  private readonly glowG = new Graphics();
  private readonly ghost = new Container();
  private readonly cannon = cannonArt();
  private readonly loaded = new Container();
  private readonly waitingArt = new Container();
  private readonly flyer = new Container();
  /** Takes every press on the board. */
  private readonly touch = new Container();
  private readonly plan: Plan;
  private readonly rounds: BoardRound[];
  private index = 0;
  private state!: Board;
  private load: Load = 'red';
  private waiting: Load = 'red';
  private nodes = new Map<number, Node>();
  private aiming: { id: number; angle: number } | null = null;
  private preview: Shot | null = null;
  private shimmer: Container[] = [];
  private glowShot: Shot | null = null;
  private solved: number | null | undefined;
  busy = true;
  finished = false;
  private misses = 0;
  private hints = 0;
  /** Shots on this board that stuck touching none of their colour (the glow comes after two). */
  private offColour = 0;
  private hinted = false;
  private clock = 0;
  private landed: Critter[] = [];
  /** Level 6: the cannon's places and queue position, the shots on this board, the tally and the restart button. */
  private parLoads: ParLoads | null = null;
  private shots = 0;
  private readonly tally = label('', 30);
  private readonly verdict = label('', 26, swatch.blue.line);
  private readonly restartButton = new Container();
  private stacked = false;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.rounds = roundBoards(this.plan.level, ctx.rng);
    if (ctx.demo) this.rounds = this.rounds.slice(0, 1);
    this.back = ctx.track(
      new Backdrop(
        {
          sky: [0x9fd8f5, 0xfff6e0],
          hills: [0x9fd8f5, 0x7cc7ec, 0xffe7a3],
          horizon: 0.55,
          clouds: 3,
          sun: true,
          seed: 211,
        },
        ctx.view,
      ),
    );
    this.back.eventMode = 'none';
    for (const g of [
      this.frame,
      this.pool,
      this.poolFriends,
      this.cluster,
      this.pathG,
      this.glowG,
      this.ghost,
    ])
      g.eventMode = 'none';
    for (const g of [this.cannon, this.loaded, this.waitingArt, this.flyer]) g.eventMode = 'none';
    this.cannon.position.set(CANNON.x, CANNON.y + 30);
    this.loaded.position.set(CANNON.x, CANNON.y);
    this.waitingArt.position.set(WAITING.x, WAITING.y);
    this.waitingArt.scale.set(0.8);
    this.ghost.alpha = 0.45;
    this.touch.eventMode = 'static';
    this.touch.hitArea = new Rectangle(0, 0, BOARD_W, BOARD_H);
    this.touch.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.touch.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    // The ghost finger lets go on the touch layer itself (it sends no window events); a real release reaches it too.
    this.touch.on('pointerup', this.release);
    // Letting go off the board, or a cancel, drops the aim with no shot.
    this.touch.on('pointerupoutside', this.cancel);
    this.touch.on('pointercancel', this.cancel);
    this.ctx.listen(window, 'pointercancel', this.cancel);
    this.board.addChild(
      this.frame,
      this.pool,
      this.poolFriends,
      this.glowG,
      this.cluster,
      this.pathG,
      this.ghost,
      this.cannon,
      this.waitingArt,
      this.loaded,
      this.flyer,
      this.touch,
    );
    ctx.stage.addChild(this.back, this.board);
    if (this.plan.kind === 'par') {
      this.tally.eventMode = this.verdict.eventMode = 'none';
      const art = tile(RESTART.w, RESTART.h, 'purple');
      const text = label('Start\nagain ↺', 24);
      art.eventMode = text.eventMode = 'none';
      this.restartButton.addChild(art, text);
      this.restartButton.hitArea = new Rectangle(-RESTART.w / 2, -RESTART.h / 2, RESTART.w, RESTART.h);
      onTap(this.restartButton, () => this.restart());
      ctx.stage.addChild(this.tally, this.verdict, this.restartButton);
    }
    this.resize(ctx.view);
  }

  start() {
    this.showBoard(0);
    void this.ctx.instruct(this.plan.instruct);
  }

  resize(v: View) {
    this.back.resize(v);
    const o = boardLayout(v);
    this.board.position.set(o.x, o.y);
    if (this.plan.kind === 'par') {
      const c = parControls(v);
      this.stacked = c.stacked;
      this.tally.position.set(c.tally.x, c.tally.y);
      this.verdict.position.set(c.tally.x, c.tally.y + (c.stacked ? 62 : 34));
      this.restartButton.position.set(c.button.x, c.button.y);
      this.drawTally();
    }
  }

  update(dt: number) {
    this.clock += dt;
    const s = 0.5 + 0.5 * Math.sin(this.clock * 9);
    for (const a of this.shimmer) a.alpha = 0.65 + 0.35 * s;
    if (this.glowShot) this.glowG.alpha = 0.6 + 0.4 * s;
  }

  destroy() {
    this.aiming = null;
    this.finished = true;
    for (const k of this.landed) this.ctx.untrack(k);
  }

  /** The pause sheet's hint: the glowing path of a good shot. */
  askForHint() {
    if (this.busy || this.finished || this.aiming) return;
    this.showGlow();
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: press on the solver's first leg 300 units from the cannon, hold so the path shows, and let go. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.aiming) return null;
    const a = this.solution();
    if (a === null) return null;
    const rad = (a * Math.PI) / 180;
    const p = { x: CANNON.x + 300 * Math.cos(rad), y: CANNON.y - 300 * Math.sin(rad) };
    return {
      trace: { on: this.board, ...p },
      via: [
        { on: this.board, x: p.x + 0.01, y: p.y },
        { on: this.board, ...p },
      ],
      receiver: this.touch,
    };
  }

  // ---- Boards ----

  private solution(): number | null {
    if (this.solved === undefined)
      this.solved = this.plan.kind === 'par' ? parAim(this.state, this.load) : solve(this.state, this.load);
    return this.solved;
  }

  /** Show board `i` as drawn; `again` is a restart, which keeps the board's hint (it counts once a board). */
  private showBoard(i: number, again = false) {
    this.index = i;
    const round = this.rounds[i];
    // A copy, so Start this board again can restore it as drawn.
    this.state = cloneBoard(round.board);
    this.offColour = 0;
    if (!again) this.hinted = false;
    this.clearGlow();
    for (const n of this.nodes.values()) n.art.destroy({ children: true });
    this.nodes.clear();
    for (const k of this.landed) this.ctx.untrack(k);
    this.landed = [];
    this.poolFriends.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const [r, row] of this.state.cells.entries())
      for (const [c, b] of row.entries()) if (b) this.addNode({ r, c }, b);
    if (round.par) {
      // Level 6 loads from the board's queue, never at random, so the reference player sees the same colours.
      this.parLoads = parStart(this.state, round.par.queue);
      this.load = this.parLoads.load;
      this.waiting = this.parLoads.waiting;
      this.shots = 0;
      this.verdict.text = '';
      this.drawTally();
    } else {
      this.load = round.first;
      this.waiting = loadNext(this.state, this.ctx.rng);
    }
    this.drawLoads();
    this.busy = false;
  }

  private drawTally() {
    const par = this.rounds[this.index]?.par;
    if (!par) return;
    this.tally.text = this.stacked
      ? `Shots ${this.shots}\npar ${par.par}`
      : `Shots ${this.shots} · par ${par.par}`;
  }

  /** Start this board again: the board as drawn, the queue from its start, the count from 0. Nothing is saved. */
  restart() {
    if (this.busy || this.finished || this.aiming) return;
    sfx.squeak(4);
    this.showBoard(this.index, true);
  }

  private addNode(cell: Cell, b: Bubble): Node {
    const art = bubbleArt(b.colour, b.friend);
    const p = centre(cell);
    art.position.set(p.x, p.y);
    this.cluster.addChild(art);
    const node = { art, bubble: b };
    this.nodes.set(key(cell), node);
    return node;
  }

  private drawLoads() {
    this.solved = undefined;
    this.loaded.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.loaded.addChild(bubbleArt(this.load));
    this.loaded.scale.set(0.3);
    void this.ctx.tw.to(this.loaded.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    this.waitingArt.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.waitingArt.addChild(bubbleArt(this.waiting));
  }

  // ---- Aiming ----

  private down(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.aiming || palmOnGlass()) return;
    this.aiming = { id: e.pointerId, angle: 90 };
    this.aimAt(this.board.toLocal(e.global));
    sfx.squeak(6);
  }

  private move(e: FederatedPointerEvent) {
    if (!this.aiming || e.pointerId !== this.aiming.id) return;
    this.aimAt(this.board.toLocal(e.global));
  }

  private aimAt(p: Pt) {
    if (!this.aiming) return;
    const angle = aimToward(p);
    if (this.preview && Math.abs(angle - this.aiming.angle) < 0.25) return;
    this.aiming.angle = angle;
    this.loaded.rotation = ((90 - angle) * Math.PI) / 180;
    this.cannon.rotation = this.loaded.rotation * 0.5;
    const shot = shoot(this.state, this.load, angle);
    this.preview = shot;
    // Level 5: a bounced aim shows the path only to the first post, with an arrow, and hides where it lands.
    const guess = !!this.plan.shortPath && shot.path.bounces > 0;
    this.pathG.clear();
    if (guess) this.drawToPost(this.pathG, shot);
    else this.drawPath(this.pathG, shot, 0xffffff, 0.9);
    this.ghost.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (shot.cell && !guess) {
      const g = bubbleArt(this.load === 'rainbow' ? 'rainbow' : this.load);
      const p = centre(shot.cell);
      g.position.set(p.x, p.y);
      this.ghost.addChild(g);
    }
    this.setShimmer(guess ? null : shot);
  }

  /** The dotted path up to the first post, and a small arrow there pointing the way it came in. */
  private drawToPost(g: Graphics, shot: Shot) {
    const [a, b] = pathToPost(shot.path);
    this.dotted(g, [a, b], 0xffffff, 0.9);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len,
      uy = (b.y - a.y) / len;
    const tip = { x: b.x - ux * 6, y: b.y - uy * 6 };
    const back = { x: tip.x - ux * 34, y: tip.y - uy * 34 };
    g.poly([tip.x, tip.y, back.x - uy * 18, back.y + ux * 18, back.x + uy * 18, back.y - ux * 18]).fill({
      color: 0xffffff,
      alpha: 0.95,
    });
  }

  private setShimmer(shot: Shot | null) {
    for (const a of this.shimmer) a.alpha = 1;
    this.shimmer = [];
    if (!shot?.popped.length) return;
    for (const x of shot.popped) {
      const n = this.nodes.get(key(x));
      if (n) this.shimmer.push(n.art);
    }
  }

  private dotted(g: Graphics, pts: Pt[], color: number, alpha: number, size = 6) {
    let left = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1],
        b = pts[k];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = left; d < len; d += 28)
        g.circle(a.x + ((b.x - a.x) * d) / len, a.y + ((b.y - a.y) * d) / len, size).fill({ color, alpha });
      left = (28 - ((len - left) % 28)) % 28;
    }
    return g;
  }

  private drawPath(g: Graphics, shot: Shot, color: number, alpha: number, size = 6) {
    // Start a little out of the cannon's mouth.
    const pts = shot.path.points.slice();
    this.dotted(g, pts, color, alpha, size);
  }

  private readonly release = (e: { pointerId: number }) => {
    if (!this.aiming || e.pointerId !== this.aiming.id) return;
    const angle = this.aiming.angle;
    this.aiming = null;
    this.clearAim();
    void this.fire(angle);
  };

  private readonly cancel = (e: { pointerId: number }) => {
    if (!this.aiming || e.pointerId !== this.aiming.id) return;
    this.aiming = null;
    this.clearAim();
  };

  private clearAim() {
    this.preview = null;
    this.pathG.clear();
    this.ghost.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.setShimmer(null);
    this.loaded.rotation = 0;
    this.cannon.rotation = 0;
  }

  // ---- The shot ----

  private async fire(angle: number) {
    this.busy = true;
    const load = this.load;
    // Level 6: every bubble fired is a shot, whatever it does.
    if (this.parLoads) {
      this.shots++;
      this.drawTally();
    }
    const shot = shoot(this.state, load, angle);
    this.clearGlow();
    sfx.whoosh();
    // The loaded bubble becomes the flyer.
    const fly = bubbleArt(load);
    this.loaded.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.flyer.addChild(fly);
    fly.position.set(CANNON.x, CANNON.y);
    const pts = shot.path.points;
    for (let k = 1; k < pts.length; k++) {
      const len = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
      await this.ctx.tw.to(fly, { x: pts[k].x, y: pts[k].y }, { duration: len / SPEED, ease: ease.linear });
      if (this.finished) return;
      // A wooden tok on each post, a step higher each bounce.
      if (k < pts.length - 1) sfx.marimba(2 + k);
    }
    if (shot.drifted || !shot.cell) {
      if (shot.drifted) {
        sfx.pop(1);
        const said = this.ctx.say('bubble-cannon.drift');
        await this.ctx.tw.to(fly, { y: fly.y + 260, alpha: 0 }, { duration: 0.7, ease: ease.inQuad });
        await said;
        if (this.finished) return;
      } else {
        // A rainbow that only touched the beam bursts.
        sfx.sparkle();
        await this.ctx.tw.to(fly.scale, { x: 1.4, y: 1.4 }, { duration: 0.2 });
      }
      fly.destroy({ children: true });
      void this.afterShot(shot);
      return;
    }
    fly.destroy({ children: true });
    const placed = this.addNode(shot.cell, { colour: shot.colour! });
    placed.art.scale.set(1.1, 0.9);
    void this.ctx.tw.to(placed.art.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    sfx.pop(4);
    this.state = shot.board;
    if (shot.popped.length) await this.popAndDrop(shot);
    else if (!shot.touchedOwn) {
      sfx.boing();
      placed.art.scale.set(0.85, 1.15);
      void this.ctx.tw.to(placed.art.scale, { x: 1, y: 1 }, { duration: 0.4, ease: ease.outBack });
      this.offColour++;
      if (this.plan.counts) this.misses++;
      const colour = shot.colour!;
      // Awaited, so the next colour's name does not cut the hint off. Against a stone, the useful hint is the chain.
      const cell = shot.cell;
      if (neighbours(cell.r, cell.c).some((n) => isStone(at(this.state, n))))
        await this.ctx.say('bubble-cannon.stone');
      else await this.ctx.say('bubble-cannon.find', { colour });
      if (this.finished) return;
      if (this.plan.kind === 'bunch') await this.ctx.say('bubble-cannon.holds');
      else if (this.plan.kind === 'post' && shot.path.bounces) await this.ctx.say('bubble-cannon.watch-post');
      if (this.finished) return;
    }
    void this.afterShot(shot);
  }

  private async popAndDrop(shot: Shot) {
    const cellKey = key(shot.cell!);
    const popping = [cellKey, ...shot.popped.map(key)];
    let step = 0;
    for (const k of popping) {
      const n = this.nodes.get(k);
      if (!n) continue;
      this.nodes.delete(k);
      sfx.marimba(Math.min(9, step++));
      const p = { x: n.art.x, y: n.art.y };
      // Only coloured bubbles pop (a stone never does).
      if (n.bubble.colour !== STONE) this.burst(p, swatch[n.bubble.colour].fill);
      if (n.bubble.friend) this.toPool(n.bubble.friend, p);
      const art = n.art;
      void this.ctx.tw
        .to(art.scale, { x: 1.3, y: 1.3 }, { duration: 0.12 })
        .then(() => !art.destroyed && art.destroy({ children: true }));
      await this.ctx.tw.wait(0.07);
      if (this.finished) return;
    }
    if (shot.dropped.length) {
      let clunked = false;
      for (const [i, x] of shot.dropped.entries()) {
        const n = this.nodes.get(key(x));
        if (!n) continue;
        this.nodes.delete(key(x));
        sfx.marimba(Math.max(0, 8 - i));
        // Level 7: falling stones sink into the tide pool with one low clunk, on the scale.
        if (n.bubble.colour === STONE && !clunked) {
          clunked = true;
          void this.ctx.tw.wait(0.6).then(() => !this.finished && sfx.marimba(-5, 0.6));
        }
        const p = { x: n.art.x, y: n.art.y };
        if (n.bubble.friend) {
          n.art.destroy({ children: true });
          this.toPool(n.bubble.friend, p);
          continue;
        }
        const art = n.art;
        void this.ctx.tw
          .to(art, { y: BOARD_H + 80, alpha: 0.2 }, { duration: 0.7 + 0.03 * i, ease: ease.inQuad })
          .then(() => !art.destroyed && art.destroy({ children: true }));
      }
    }
    if (shot.friendsDown.length) {
      const f = shot.friendsDown[shot.friendsDown.length - 1].friend!;
      await this.ctx.tw.wait(0.5);
      if (this.finished) return;
      sfx.splash();
      sfx.giggle();
      await this.ctx.say('bubble-cannon.splash', { friend: FRIEND_NAME[f] });
    } else await this.ctx.tw.wait(0.5);
  }

  private burst(p: Pt, color: number) {
    const g = this.ctx.stage.toLocal(this.board.toGlobal(p));
    this.ctx.particles.burst(g.x, g.y, {
      kind: 'star',
      colors: [0xffffff, color],
      count: 8,
      speed: [80, 220],
      gravity: 0,
      life: [0.3, 0.6],
    });
  }

  /** A friend let out of its bubble floats down into the tide pool. */
  private toPool(kind: Bubble['friend'] & string, from: Pt) {
    const k = new Critter(CRITTERS[kind]);
    k.scale.set(FRIEND_SCALE);
    k.position.set(from.x, from.y + 20);
    this.poolFriends.addChild(k);
    this.ctx.track(k);
    this.landed.push(k);
    const slot = this.landed.length - 1;
    const tx = POOL.x0 + 40 + (slot % 3) * 50;
    const ty = POOL.y1 - 30 - (slot % 2) * 8;
    k.setMood('surprised', 1);
    void this.ctx.tw.to(k, { x: tx, y: ty }, { duration: 0.9, ease: ease.inOutSine }).then(() => {
      if (k.destroyed) return;
      k.setMood('happy');
      k.cheer();
    });
  }

  private afterShot(shot: Shot) {
    if (this.finished) return;
    if (!friendsOn(this.state).length) return this.boardDone();
    if (jammed(this.state)) return this.letGo();
    const prev = this.load;
    const queue = this.rounds[this.index].par?.queue;
    if (this.parLoads && queue) {
      this.parLoads = parStep(this.state, queue, this.parLoads);
      // A waiting colour that no longer works is dropped with a soft bloop.
      if (this.parLoads.dropped) sfx.pop(1);
      this.load = this.parLoads.load;
      this.waiting = this.parLoads.waiting;
    } else {
      this.load = keepOrLoad(this.state, this.waiting, this.ctx.rng);
      this.waiting = loadNext(this.state, this.ctx.rng);
    }
    this.drawLoads();
    if (this.load === 'rainbow') void this.ctx.say('bubble-cannon.rainbow');
    else if (this.load !== prev) void this.ctx.say('bubble-cannon.colour', { colour: this.load });
    // Two shots on this board that stuck touching none of their colour: a good path glows (and stays lit after another).
    if (!shot.popped.length && this.offColour >= 2) this.showGlow();
    this.busy = false;
  }

  /**
   * No load, not even the rainbow, can pop anything while a friend remains (random play can fill row 5 edge to edge): the
   * beam lets go, everything left comes down, the friends into the tide pool, and the board ends. It counts as the board's
   * hint (assisted, never a miss); at level 6 the tally stands and par goes unsaid.
   */
  private async letGo() {
    this.clearGlow();
    const out = letGo(this.state);
    this.state = out.board;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    this.loaded.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.waitingArt.removeChildren().forEach((c) => c.destroy({ children: true }));
    const said = this.ctx.say('bubble-cannon.let-go');
    for (const [i, x] of [...out.others, ...out.friends].entries()) {
      const n = this.nodes.get(key(x));
      if (!n) continue;
      this.nodes.delete(key(x));
      sfx.marimba(Math.max(0, 8 - (i % 9)));
      const art = n.art;
      if (n.bubble.friend) {
        const p = { x: art.x, y: art.y };
        art.destroy({ children: true });
        this.toPool(n.bubble.friend, p);
        continue;
      }
      void this.ctx.tw
        .to(art, { y: BOARD_H + 80, alpha: 0.2 }, { duration: 0.7 + 0.03 * i, ease: ease.inQuad })
        .then(() => !art.destroyed && art.destroy({ children: true }));
    }
    await this.ctx.tw.wait(0.9);
    if (this.finished) return;
    sfx.splash();
    sfx.giggle();
    await said;
    if (this.finished) return;
    return this.boardDone(true);
  }

  /** Every friend is down (`afterLetGo`: the beam let go, so par goes unsaid). */
  private async boardDone(afterLetGo = false) {
    this.clearGlow();
    for (const k of this.landed) k.cheer();
    // The bubbles left on the beam pop in a ripple from the middle: a celebration, not a requirement.
    const left = [...this.nodes.entries()].sort(
      (u, v) => Math.abs(u[1].art.x - BOARD_W / 2) - Math.abs(v[1].art.x - BOARD_W / 2),
    );
    for (const [i, [k, n]] of left.entries()) {
      this.nodes.delete(k);
      const art = n.art;
      void this.ctx.tw
        .to(art, { alpha: 0 }, { duration: 0.15, delay: 0.04 * i })
        .then(() => !art.destroyed && art.destroy({ children: true }));
      if (i % 3 === 0) sfx.pop(5 + (i % 4));
    }
    await this.ctx.tw.wait(0.6 + 0.04 * left.length);
    if (this.finished) return;
    const par = this.rounds[this.index].par;
    if (par && !afterLetGo) {
      // Under, on or over par, said in the same voice: nothing marks over par as worse.
      this.verdict.text = this.shots < par.par ? 'under par' : this.shots === par.par ? 'on par' : 'over par';
      await this.ctx.say('bubble-cannon.par-board', { shots: this.shots, par: par.par });
      if (this.finished) return;
    }
    if (this.index + 1 < this.rounds.length) {
      await this.ctx.tw.wait(0.6);
      if (this.finished) return;
      this.showBoard(this.index + 1);
      return;
    }
    this.finished = true;
    await this.ctx.say('bubble-cannon.done');
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // ---- Help ----

  /** The glow: the path of a good shot shines from the cannon, and the group it pops shimmers. Counts one hint a board. */
  private showGlow() {
    const a = this.solution();
    if (a === null) return;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
      void this.ctx.say('bubble-cannon.hint');
    }
    const shot = shoot(this.state, this.load, a);
    this.glowShot = shot;
    this.drawPath(this.glowG.clear(), shot, swatch.yellow.fill, 0.95, 9);
    if (shot.cell) {
      const p = centre(shot.cell);
      this.glowG.circle(p.x, p.y, 54).stroke({ width: 8, color: swatch.yellow.fill, alpha: 0.9 });
    }
    // The group it pops shimmers too.
    this.setShimmer(shot);
  }

  private clearGlow() {
    this.glowShot = null;
    this.glowG.clear();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new BubbleCannon(ctx);
