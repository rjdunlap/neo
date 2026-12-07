import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  backArt,
  finishArt,
  flowerArt,
  GEAR_COLORS,
  gearArt,
  handleArt,
  miniMachine,
  panelArt,
  travelArt,
} from './art';
import {
  CompareTally,
  compareHelp,
  flowerEnd,
  otherDriver,
  passages,
  runAt,
  travelLine,
  type CompareHelp,
} from './big-small';
import {
  ADDENDUM,
  centre,
  choiceLayout,
  compareFor,
  compareLayout,
  outputOf,
  phases,
  radiusOf,
  toScreen,
  type CompareCase,
  type Driver,
  type GearLayout,
  type MachineSpec,
  type Rect,
} from './logic';

/** Seconds one revolution of the handle takes, the same for both pairs. */
const RUN_TIME = 3.2;

/** A run in progress: how far through it is (0–1, before easing). */
interface Run {
  driver: Driver;
  t: number;
}

/**
 * Gear Garden level 5, Big and small (docs/definitions/gear-garden.md#level-5-big-and-small). Two pictured machines, each
 * a fixed pair: a small gear turning a big one and a big gear turning a small one. Turn (or a tap on the machine) runs
 * one whole turn of the handle; every gear carries a dark mark that starts at its 12 o'clock tick and leaves a trace, and
 * each full pass adds a disc by the tick. The card beside the open machine shows the other machine with what it did.
 * Once both have been watched all the way, Finish ends the round with no misses.
 */
class BigSmall implements Game {
  readonly tally = new CompareTally();
  readonly pair: CompareCase;
  /** The open machine, or null while the two cards wait for a choice. */
  opened: Driver | null = null;
  run: Run | null = null;
  /** The open machine's gear turns (quarter turns), kept after a run until a replay or a switch. */
  private turns: number[] = [];
  finished = false;
  private alive = true;
  private clock = 0;
  private view: View;
  private layoutNow: GearLayout | null = null;
  /** What Show me lit up, glowing until it is used. */
  private glowOn: 'card' | 'finish' | Driver | null = null;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly glow = new Graphics();
  private readonly trace = new Graphics();
  face: Container | null = null;
  turnButton: Container | null = null;
  card: Container | null = null;
  finishButton: Container | null = null;
  panels: Partial<Record<Driver, Container>> = {};
  private gears: Container[] = [];
  private marks: Container[] = [];
  private pips: Container[] = [];
  private handle: Container | null = null;
  private flower: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.pair = compareFor(ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0xcfe9ff, 0xf3fbff],
        hills: [swatch.green.light, 0xbfe39a],
        horizon: 0.55,
        clouds: 3,
        sun: true,
        seed: 211,
      },
      ctx.view,
    );
    this.glow.eventMode = this.trace.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  start() {
    this.build();
    void this.ctx.instruct('gearsize.choose');
  }

  destroy() {
    this.alive = false;
    this.run = null;
    // The glow and trace are reused across rebuilds; once off the board (after Finish) the stage no longer owns them.
    for (const g of [this.glow, this.trace]) if (!g.parent && !g.destroyed) g.destroy();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    // Everything is drawn from the model, so a run carries on from where it was on the new layout.
    this.build();
  }

  /** Card order: the small driver first unless the round swaps them. */
  get order(): Driver[] {
    return this.pair.swap ? ['big', 'small'] : ['small', 'big'];
  }

  private specOf(d: Driver): MachineSpec {
    return d === 'small' ? this.pair.small : this.pair.big;
  }

  /** Open one machine fresh (a run on the other one stops and counts nothing). */
  open(d: Driver) {
    if (this.finished) return;
    const first = !this.opened;
    this.run = null;
    this.opened = d;
    this.turns = this.specOf(d).board.sockets.map(() => 0);
    if (this.glowOn === d || this.glowOn === 'card') this.glowOn = null;
    sfx.whoosh();
    this.build();
    if (first) void this.ctx.instruct('gearsize.instruct');
  }

  /** Turn: one whole turn of the handle from the marked start. Nothing happens while a run is going. */
  turn() {
    if (this.finished || this.run || !this.opened) return;
    this.turns = this.turns.map(() => 0);
    this.run = { driver: this.opened, t: 0 };
    if (this.handle) this.handle.scale.set(0.92);
    sfx.ratchet(3);
    this.build();
  }

  finish() {
    if (this.finished || !this.tally.ready || this.run) return;
    this.finished = true;
    this.glowOn = null;
    sfx.tada();
    this.ctx.pet.cheer();
    this.ctx.finish({ misses: 0, hints: this.tally.hints });
  }

  // ----- drawing -----

  private build() {
    this.layoutNow = null;
    this.face = this.turnButton = this.card = this.finishButton = this.handle = this.flower = null;
    this.panels = {};
    this.gears = [];
    this.marks = [];
    this.pips = [];
    this.glow.removeFromParent();
    this.trace.removeFromParent();
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    if (this.finished) return;
    if (!this.opened) return this.buildChoice();
    const spec = this.specOf(this.opened);
    const board = spec.board;
    const l = compareLayout(this.view, board);
    this.layoutNow = l;
    if (!l) return;
    const u = l.r;

    const face = new Container();
    const fc = centre(l.face);
    const panel = panelArt(l.face.w + 40, l.face.h + 40);
    panel.eventMode = 'none';
    panel.position.set(fc.x, fc.y);
    face.addChild(panel);
    face.hitArea = new Rectangle(l.face.x - 20, l.face.y - 20, l.face.w + 40, l.face.h + 40);
    onTap(face, () => this.turn(), { cooldown: 60 });
    this.board.addChild(face);
    this.face = face;

    const deco = new Container();
    deco.eventMode = 'none';
    face.addChild(deco);
    board.sockets.forEach((s) => {
      const at = toScreen(l, s);
      const g = gearArt(u, GEAR_COLORS[s.role as 'input' | 'output'], s.teeth);
      g.position.set(at.x, at.y);
      deco.addChild(g);
      this.gears.push(g);
      // The stationary start tick above each axle at 12 o'clock, just outside the teeth.
      const tip = (radiusOf(s) + ADDENDUM) * u;
      const tick = new Graphics()
        .poly([0, -tip - 4, -u * 0.16, -tip - 4 - u * 0.26, u * 0.16, -tip - 4 - u * 0.26])
        .fill(ink);
      tick.position.set(at.x, at.y);
      deco.addChild(tick);
      // The pips for full passes, in a row beside the tick.
      const pips = new Container();
      pips.position.set(at.x + u * 0.5, at.y - tip - 4 - u * 0.13);
      deco.addChild(pips);
      this.pips.push(pips);
    });
    deco.addChild(this.trace);
    const inI = 0;
    const outI = outputOf(board);
    const inAt = toScreen(l, board.sockets[inI]);
    const outAt = toScreen(l, board.sockets[outI]);
    // The handle rides the handle's gear, pointing at 12 o'clock at the start.
    const handle = new Container();
    const h = handleArt(u * radiusOf(board.sockets[inI]));
    h.rotation = -Math.PI / 2;
    handle.addChild(h);
    handle.position.set(inAt.x, inAt.y);
    this.handle = handle;
    const flower = new Container();
    flower.addChild(flowerArt(spec.flower, spec.color, u, 3));
    flower.position.set(outAt.x, outAt.y);
    this.flower = flower;
    // A high-contrast mark on each gear, at 12 o'clock when the run starts: rotated by the gear's turns only.
    board.sockets.forEach((s) => {
      const at = toScreen(l, s);
      const rr = radiusOf(s) * u * 0.7;
      const mark = new Container();
      mark.addChild(
        new Graphics()
          .moveTo(0, 0)
          .lineTo(0, -rr)
          .stroke({ width: Math.max(5, u * 0.08), color: ink, cap: 'round' })
          .circle(0, -rr, Math.max(9, u * 0.16))
          .fill(ink)
          .stroke({ width: 4, color: 0xffffff }),
      );
      mark.position.set(at.x, at.y);
      deco.addChild(mark);
      this.marks.push(mark);
    });
    deco.addChild(handle, flower);

    const turn = backArt(l.back.w, 1, 'green');
    const bc = centre(l.back);
    turn.position.set(bc.x, bc.y);
    turn.hitArea = new Circle(0, 0, l.back.w / 2 + 6);
    onTap(
      turn,
      () => {
        void this.bounce(turn);
        this.turn();
      },
      { cooldown: 60 },
    );
    this.board.addChild(turn);
    this.turnButton = turn;

    if (l.card) {
      const other = otherDriver(this.opened);
      const os = this.specOf(other);
      const card = new Container();
      const cc = centre(l.card);
      card.position.set(cc.x, cc.y);
      const bg = panelArt(l.card.w, l.card.h);
      const pic = miniMachine(os.board.sockets, os.flower, os.color, 14);
      const seen = this.tally.observed(other);
      const room = seen ? 34 : 0;
      pic.scale.set(
        Math.min((l.card.w - 20) / Math.max(1, pic.width), (l.card.h - 20 - room) / Math.max(1, pic.height)),
      );
      pic.y = -room / 2;
      bg.eventMode = pic.eventMode = 'none';
      card.addChild(bg, pic);
      if (seen) {
        const res = travelArt(flowerEnd(os.board), 26);
        res.position.set(0, l.card.h / 2 - 24);
        res.eventMode = 'none';
        card.addChild(res);
      }
      card.hitArea = new Rectangle(-l.card.w / 2, -l.card.h / 2, l.card.w, l.card.h);
      onTap(card, () => {
        void this.bounce(card);
        this.open(other);
      });
      this.board.addChild(card);
      this.card = card;
    }

    if (this.tally.ready) {
      const fin = finishArt(Math.min(l.tray.w, l.tray.h, 130));
      const tc = centre(l.tray);
      fin.position.set(tc.x, tc.y);
      fin.hitArea = new Circle(0, 0, Math.min(l.tray.w, l.tray.h, 130) / 2 + 6);
      onTap(fin, () => this.finish());
      this.board.addChild(fin);
      this.finishButton = fin;
    }

    this.board.addChild(this.glow);
    this.sync();
  }

  /** The two pictured machines, side by side (stacked upright). */
  private buildChoice() {
    const rects = choiceLayout(this.view);
    if (!rects) return;
    this.order.forEach((d, i) => {
      const spec = this.specOf(d);
      const r: Rect = rects[i];
      const node = new Container();
      const c = centre(r);
      node.position.set(c.x, c.y);
      const bg = panelArt(r.w, r.h);
      const pic = miniMachine(spec.board.sockets, spec.flower, spec.color, 34);
      pic.scale.set(Math.min(1, (r.w - 40) / Math.max(1, pic.width), (r.h - 40) / Math.max(1, pic.height)));
      bg.eventMode = pic.eventMode = 'none';
      node.addChild(bg, pic);
      node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      onTap(node, () => {
        void this.bounce(node);
        this.open(d);
      });
      this.board.addChild(node);
      this.panels[d] = node;
    });
    this.board.addChild(this.glow);
  }

  /** Rotate the marks, handle and flower to the current turns, and redraw the traces and pips. */
  private sync() {
    const l = this.layoutNow;
    if (!l || !this.opened) return;
    const board = this.specOf(this.opened).board;
    const ph = phases(board);
    const outI = outputOf(board);
    this.trace.clear();
    board.sockets.forEach((s, i) => {
      const q = this.turns[i] ?? 0;
      const a = (q * Math.PI) / 2;
      this.gears[i].rotation = ph[i] + a;
      this.marks[i].rotation = a;
      // The trace: the mark's path so far, stepping outward a little each full turn so two turns show as two loops.
      const at = toScreen(l, s);
      const base = radiusOf(s) * l.r * 0.7;
      const step = l.r * 0.12;
      const n = Math.max(2, Math.ceil(Math.abs(a) / 0.08));
      const sw = swatch[GEAR_COLORS[s.role as 'input' | 'output']];
      if (Math.abs(a) > 0.01) {
        for (let k = 0; k <= n; k++) {
          const t = (a * k) / n;
          const rr = base + (step * Math.abs(t)) / (2 * Math.PI);
          const x = at.x + Math.cos(t - Math.PI / 2) * rr;
          const y = at.y + Math.sin(t - Math.PI / 2) * rr;
          if (k === 0) this.trace.moveTo(x, y);
          else this.trace.lineTo(x, y);
        }
        this.trace.stroke({ width: Math.max(6, l.r * 0.1), color: sw.light, alpha: 0.9, cap: 'round' });
      }
      const pips = this.pips[i];
      const want = passages(q);
      while (pips.children.length < want) {
        const k = pips.children.length;
        const dot = new Graphics()
          .circle(0, 0, Math.max(8, l.r * 0.13))
          .fill(sw.fill)
          .stroke({ width: 3, color: ink });
        dot.x = k * Math.max(20, l.r * 0.32);
        pips.addChild(dot);
      }
    });
    if (this.handle) this.handle.rotation = ((this.turns[0] ?? 0) * Math.PI) / 2;
    if (this.flower) this.flower.rotation = ((this.turns[outI] ?? 0) * Math.PI) / 2;
  }

  update(dt: number) {
    this.clock += dt;
    if (this.handle && this.handle.scale.x < 1)
      this.handle.scale.set(Math.min(1, this.handle.scale.x + dt * 0.8));
    const run = this.run;
    if (run && this.opened === run.driver) {
      const board = this.specOf(run.driver).board;
      const before = this.turns.map(passages);
      run.t = Math.min(1, run.t + dt / RUN_TIME);
      this.turns = runAt(board, ease.inOutSine(run.t));
      // A bell as a mark passes its start tick: higher for the flower's gear.
      this.turns.forEach((q, i) => {
        if (passages(q) > before[i]) sfx.bell(i === 0 ? 3 : 6 + passages(q));
      });
      this.sync();
      if (run.t >= 1) this.ranToEnd(run.driver);
    }
    this.drawGlow();
  }

  /** A run reached its end: the result stays on the machine, the card and the pair's watched mark. */
  private ranToEnd(d: Driver) {
    this.run = null;
    const board = this.specOf(d).board;
    const end = flowerEnd(board);
    const first = this.tally.ran(d);
    if (first) sfx.sparkle();
    const wasReady = this.finishButton !== null;
    if (this.tally.ready && !wasReady) this.build();
    void this.afterRun(end, first);
  }

  private async afterRun(end: number, first: boolean) {
    await this.ctx.say(travelLine(end));
    if (!this.alive || this.finished || this.run) return;
    if (!first) return;
    if (this.tally.ready) void this.ctx.instruct('gearsize.finish');
    else void this.ctx.instruct('gearsize.other');
  }

  private drawGlow() {
    this.glow.clear();
    const g = this.glowOn;
    if (!g || this.finished) return;
    const pulse = 1 + 0.04 * Math.sin(this.clock * 5);
    const ring = (n: Container | null | undefined, w: number, h: number, round: boolean) => {
      if (!n) return;
      if (round) this.glow.circle(n.x, n.y, (w / 2 + 12) * pulse);
      else
        this.glow.roundRect(
          n.x - (w / 2 + 10) * pulse,
          n.y - (h / 2 + 10) * pulse,
          (w + 20) * pulse,
          (h + 20) * pulse,
          30,
        );
      this.glow.stroke({ width: 8, color: swatch.yellow.fill });
    };
    const l = this.layoutNow;
    if (g === 'card' && l?.card) ring(this.card, l.card.w, l.card.h, false);
    else if (g === 'finish' && l) ring(this.finishButton, Math.min(l.tray.w, l.tray.h, 130), 0, true);
    else if (g === 'small' || g === 'big') {
      const p = this.panels[g];
      const rects = choiceLayout(this.view);
      const r = rects?.[this.order.indexOf(g)];
      if (p && r) ring(p, r.w, r.h, false);
    }
  }

  private async bounce(n: Container) {
    await this.ctx.tw.to(n.scale, { x: 0.94, y: 0.94 }, { duration: 0.06 });
    if (this.alive && !n.destroyed)
      await this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.15, ease: ease.outBack });
  }

  // ----- help, the ghost finger and Start again -----

  get help(): CompareHelp {
    return compareHelp(this.opened, this.tally, this.order);
  }

  /**
   * Show me: light the unwatched card (nothing open), run the open machine all the way, light the other machine's card,
   * or light Finish. Help about a pair counts once for that pair; lighting Finish counts nothing.
   */
  askForHint() {
    if (this.finished || this.run) return;
    const h = this.help;
    if (h.kind === 'finish') {
      this.glowOn = 'finish';
      return;
    }
    this.tally.asked(h.driver);
    if (h.kind === 'open') {
      this.glowOn = h.driver;
      const p = this.panels[h.driver];
      if (p) void this.bounce(p);
      void this.ctx.say('gearsize.choose');
    } else if (h.kind === 'switch') {
      this.glowOn = 'card';
      void this.ctx.say('gearsize.other');
    } else {
      void this.ctx.say('gearsize.instruct');
      this.turn();
    }
  }

  hintLabel = 'Show me';

  restart() {
    if (this.finished) return;
    this.run = null;
    this.opened = null;
    this.glowOn = null;
    this.tally.restart();
    this.build();
    void this.ctx.instruct('gearsize.choose');
  }

  /** The ghost finger: open the first unwatched machine, turn it, switch through the card, turn, then Finish. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.run) return null;
    const h = this.help;
    if (h.kind === 'open') {
      const p = this.panels[h.driver];
      return p ? { tap: { on: p } } : null;
    }
    if (h.kind === 'run') return this.turnButton ? { tap: { on: this.turnButton }, pause: 0.4 } : null;
    if (h.kind === 'switch') return this.card ? { tap: { on: this.card }, pause: 0.6 } : null;
    return this.finishButton ? { tap: { on: this.finishButton }, pause: 0.8 } : null;
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }
}

export const createBigSmall = (ctx: GameContext): Game => new BigSmall(ctx);
