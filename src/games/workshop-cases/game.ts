// Workshop Cases levels 1–3 (docs/definitions/workshop-cases.md): read three neighbors' tested prototypes in a results
// table, then build one cart from the workshop tray that passes all four conditions. Copying each winner fails by design
// (a socket clash, a tall part under the low gate), so she combines features and swaps in the right part.
// Never import ./index from here (G3c).
import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { handArt, tryArt } from '../gadget-bench/art';
import {
  boardArt,
  cartArt,
  conditionTile,
  miniCart,
  neighborBadge,
  partArt,
  partInSocket,
  resultMark,
  socketArt,
  tallBadge,
} from './art';
import { casesLayout, type Box, type CasesLayout } from './layout';
import {
  CONDITION_WORDS,
  CaseRound,
  PART_NAMES,
  PARTS,
  SOCKETS,
  SOCKET_WORDS,
  evalCase,
  partsIn,
  spokenList,
  type PartId,
  type Run,
  type Socket,
  type Step,
} from './logic';

type Button = { node: Container; panel: Graphics; art: Container };
const INSTRUCT: Record<number, LineId> = {
  1: 'workshopcases.instruct.1',
  2: 'workshopcases.instruct.2',
  3: 'workshopcases.instruct.3',
};

class Round implements Game {
  private readonly root = new Container();
  private readonly round: CaseRound;
  private L: CasesLayout;
  private readonly header = new Container();
  private readonly board = new Container();
  private readonly track = new Container();
  private readonly rows: Button[] = [];
  private readonly sockets = {} as Record<Socket, Button>;
  private readonly tray: Button[] = [];
  private readonly tryBtn: Button;
  private readonly hintBtn: Button;
  private readonly giveBtn: Button;
  private readonly glow = new Graphics();
  private runner: Container | null = null;
  /** The tray part lifted, waiting for a socket. */
  private picked: PartId | null = null;
  /** The prototype row open for inspection, or -1. */
  private inspected = -1;
  /** The last run's marks on the track: passed, failed, or not reached. */
  private marks: (boolean | null)[] = [null, null, null, null];
  private busy = false;
  private finished = false;
  /** The demonstration inspects a prototype and tries the cart once before it gives. */
  private didInspect = false;
  private triedThis = false;

  constructor(private readonly ctx: GameContext) {
    this.round = new CaseRound(ctx.level, ctx.rng, !!ctx.demo);
    this.L = casesLayout(ctx.view);
    ctx.stage.addChild(this.root);
    this.header.eventMode = 'none';
    this.board.eventMode = 'none';
    this.track.eventMode = 'none';
    this.root.addChild(this.header, this.board, this.track);
    for (let i = 0; i < 3; i++) this.rows.push(this.button(() => this.inspect(i)));
    for (const s of SOCKETS) this.sockets[s] = this.button(() => this.tapSocket(s));
    this.round.tray.forEach((p) => this.tray.push(this.button(() => this.pick(p))));
    this.tryBtn = this.button(() => void this.pressTry());
    this.hintBtn = this.button(() => this.askForHint());
    this.giveBtn = this.button(() => void this.pressGive());
    this.glow.eventMode = 'none';
    this.root.addChild(this.glow);
    this.resize(ctx.view);
  }

  private button(run: () => void): Button {
    const node = new Container();
    const panel = new Graphics();
    const art = new Container();
    panel.eventMode = 'none';
    art.eventMode = 'none';
    node.addChild(panel, art);
    onTap(node, () => {
      if (this.finished) return;
      void this.ctx.tw.to(node.scale, { x: 0.93, y: 0.93 }, { duration: 0.06 }).then(() => {
        if (this.ctx.alive) void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.12 });
      });
      run();
    });
    this.root.addChild(node);
    return { node, panel, art };
  }

  start() {
    void this.ctx.instruct(INSTRUCT[this.round.c.level]);
  }

  // Free moves -------------------------------------------------------------------------------------------------------

  private inspect(i: number) {
    if (this.busy) return;
    this.didInspect = true;
    this.inspected = this.inspected === i ? -1 : i;
    sfx.pop(5 + i);
    this.drawState();
    if (this.inspected < 0) return;
    const { proto, neighbor } = this.round.rows[i];
    const parts = partsIn(proto.gadget).map((p) => PART_NAMES[p]);
    void this.ctx.say(parts.length ? 'workshopcases.inspect' : 'workshopcases.inspect.none', {
      who: neighbor.name,
      parts: spokenList(parts),
    });
  }

  private pick(p: PartId) {
    if (this.busy) return;
    this.picked = this.picked === p ? null : p;
    sfx.pop(this.picked ? 8 : 4);
    this.drawState();
    if (this.picked) void this.ctx.say('workshopcases.pick');
  }

  private tapSocket(s: Socket) {
    if (this.busy) return;
    const r = this.round;
    if (this.picked) {
      r.set(s, this.picked);
      this.picked = null;
      sfx.bell(3 + SOCKETS.indexOf(s), 0.15);
    } else if (r.bench[s]) {
      r.set(s, null);
      sfx.pop(3);
    } else {
      void this.ctx.say('workshopcases.empty');
      return;
    }
    this.benchChanged();
  }

  private benchChanged() {
    this.marks = [null, null, null, null];
    this.triedThis = false;
    this.drawState();
  }

  // Try and Give -----------------------------------------------------------------------------------------------------

  /** Roll a little cart along the track: a rising note per pass, a wobble where it stops. */
  private async roll(run: Run): Promise<void> {
    const L = this.L;
    const conds = this.round.conditions;
    const stop = run.ok ? conds.length : run.at;
    this.marks = [null, null, null, null];
    if (this.runner) {
      this.ctx.tw.kill(this.runner);
      this.runner.destroy({ children: true });
    }
    const cart = miniCart(this.round.bench, 84);
    this.runner = cart;
    const t0 = L.track[0];
    cart.position.set(t0.x - 90, t0.y - t0.h / 2 - 22);
    this.root.addChild(cart);
    this.drawTrack();
    for (let k = 0; k < conds.length && this.ctx.alive; k++) {
      await this.ctx.tw.to(cart, { x: L.track[k].x }, { duration: 0.32, ease: ease.inOutSine });
      if (!this.ctx.alive) return;
      if (k === stop) {
        this.marks[k] = false;
        sfx.boing();
        this.drawTrack();
        await this.ctx.tw.to(cart, { rotation: 0.2 }, { duration: 0.08 });
        await this.ctx.tw.to(cart, { rotation: -0.2 }, { duration: 0.12 });
        await this.ctx.tw.to(cart, { rotation: 0 }, { duration: 0.08 });
        return;
      }
      this.marks[k] = true;
      sfx.bell(4 + k, 0.2);
      this.drawTrack();
    }
  }

  /** After a run, the little cart fades so the track's marks show. */
  private fadeRunner() {
    const cart = this.runner;
    if (!cart) return;
    void this.ctx.tw.to(cart, { alpha: 0 }, { duration: 0.8 }).then(() => {
      if (!this.ctx.alive || this.runner !== cart) return;
      this.runner = null;
      cart.destroy({ children: true });
    });
  }

  private causeOf(run: Run & { ok: false }) {
    if (run.condition === 'gate' && run.part)
      return this.ctx.say('workshopcases.fail.gate', { part: capital(PART_NAMES[run.part]) });
    return this.ctx.say('workshopcases.fail.socket', { condition: CONDITION_WORDS[run.condition] });
  }

  private async pressTry() {
    if (this.busy) return;
    if (!partsIn(this.round.bench).length) return void this.ctx.say('workshopcases.empty');
    this.busy = true;
    const run = this.round.tryRun();
    await this.roll(run);
    if (!this.ctx.alive) return;
    this.busy = false;
    this.triedThis = true;
    this.fadeRunner();
    if (run.ok) void this.ctx.say('workshopcases.pass.try');
    else {
      this.pulse(run.socket);
      void this.causeOf(run);
    }
  }

  private async pressGive() {
    if (this.busy) return;
    if (!partsIn(this.round.bench).length) return void this.ctx.say('workshopcases.empty');
    this.busy = true;
    const out = this.round.give();
    await this.roll(out.kind === 'pass' ? { ok: true } : out.run);
    if (!this.ctx.alive) return;
    if (out.kind === 'pass') return void this.solve(out.parts, out.fewest);
    this.busy = false;
    this.triedThis = true;
    this.fadeRunner();
    this.pulse(out.run.socket);
    if (!out.counted) await this.ctx.say('workshopcases.same');
    else await this.ctx.say('workshopcases.give');
    if (!this.ctx.alive) return;
    await this.causeOf(out.run);
    if (!this.ctx.alive) return;
    if (out.glowNow) {
      this.drawGlow();
      void this.ctx.say('workshopcases.glow');
    } else if (out.supported) this.announce(out.supported);
  }

  private announce(step: Step) {
    this.benchChanged();
    sfx.sparkle();
    const socket = SOCKET_WORDS[step.socket];
    if (step.part) void this.ctx.say('workshopcases.installed', { part: PART_NAMES[step.part], socket });
    else void this.ctx.say('workshopcases.removed', { socket });
  }

  private pulse(s: Socket | null) {
    if (!s) return;
    const n = this.sockets[s].node;
    void this.ctx.tw.to(n.scale, { x: 1.12, y: 1.12 }, { duration: 0.12 }).then(() => {
      if (this.ctx.alive) void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2 });
    });
  }

  private async solve(parts: number, fewest: boolean) {
    this.finished = true;
    this.glow.clear();
    sfx.tada();
    this.ctx.pet.cheer();
    const b = this.L.board;
    this.ctx.particles.burst(b.x, b.y, {
      kind: 'ring',
      colors: [swatch.yellow.light, swatch.green.light],
      count: 16,
      speed: [60, 180],
      gravity: -20,
    });
    await this.ctx.say('workshopcases.done');
    if (!this.ctx.alive) return;
    if (this.round.c.level === 3) {
      await this.ctx.say(fewest && parts === 2 ? 'workshopcases.fewest' : 'workshopcases.more');
      if (!this.ctx.alive) return;
    }
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  askForHint() {
    if (this.finished || this.busy) return;
    const step = this.round.install();
    if (!step) return void this.ctx.say('workshopcases.nohint');
    this.picked = null;
    this.announce(step);
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.picked = null;
    this.inspected = -1;
    this.benchChanged();
  }

  // Demonstration ----------------------------------------------------------------------------------------------------

  /** The ghost finger: inspect the first prototype, build the cart one helpful part at a time, Try it, then Give. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    if (!this.didInspect) return { tap: { on: this.rows[0].node } };
    const move = this.nextMove();
    if (move) return move;
    return this.triedThis ? { tap: { on: this.giveBtn.node } } : { tap: { on: this.tryBtn.node } };
  }

  showMove(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    return this.nextMove() ?? { tap: { on: this.giveBtn.node } };
  }

  private nextMove(): TouchIntent | null {
    const step = this.round.hint();
    if (!step) return null;
    if (step.part && this.picked !== step.part)
      return { tap: { on: this.tray[this.round.tray.indexOf(step.part)].node } };
    if (!step.part && this.picked)
      return { tap: { on: this.tray[this.round.tray.indexOf(this.picked)].node } };
    return { tap: { on: this.sockets[step.socket].node } };
  }

  // Drawing ----------------------------------------------------------------------------------------------------------

  update() {}

  resize(view: View) {
    this.L = casesLayout(view);
    if (this.runner && !this.busy) {
      this.ctx.tw.kill(this.runner);
      this.runner.destroy({ children: true });
      this.runner = null;
    }
    this.drawState();
  }

  private place(b: Button, box: Box, fill: number, line: number, width = 4) {
    b.node.position.set(box.x, box.y);
    b.node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    b.panel
      .clear()
      .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 18)
      .fill(fill)
      .stroke({ width, color: line });
  }

  private setArt(b: Button, ...art: Container[]) {
    for (const c of b.art.removeChildren()) c.destroy({ children: true });
    for (const a of art) {
      a.eventMode = 'none';
      b.art.addChild(a);
    }
  }

  private get badges() {
    return this.round.c.level >= 2;
  }

  private drawState() {
    const L = this.L;
    const r = this.round;
    const conds = r.conditions;
    // The header: each condition's picture over its column.
    for (const c of this.header.removeChildren()) c.destroy({ children: true });
    const head = Math.min(L.cellW, 64);
    conds.forEach((c, k) => {
      const t = conditionTile(c, head);
      t.position.set(L.cells[k], L.headerY);
      this.header.addChild(t);
    });
    // The results table: a neighbor, their prototype, and a tick or cross per condition.
    this.rows.forEach((b, i) => {
      const box = L.rows[i];
      const open = this.inspected === i;
      this.place(b, box, open ? swatch.yellow.light : cream, open ? swatch.yellow.line : swatch.white.line);
      const { proto, neighbor } = r.rows[i];
      const left = L.badgeX - box.x;
      const badge = neighborBadge(neighbor, 70);
      const wide = L.cells[0] - (box.x - box.w / 2) > 180;
      badge.position.set(left - (wide ? 58 : 44), 36);
      const cart = miniCart(proto.gadget, wide ? 108 : 84);
      cart.position.set(left + (wide ? 30 : 18), 4);
      const { row } = evalCase(proto.gadget, conds);
      const marks = row.map((ok, k) => {
        const m = resultMark(ok, Math.min(58, L.cellW - 8));
        m.position.set(L.cells[k] - box.x, 0);
        return m;
      });
      this.setArt(b, badge, cart, ...marks);
    });
    // The bench: board, cart body, three sockets with what they hold.
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    const bd = L.board;
    const plate = boardArt(bd.w, bd.h);
    plate.position.set(bd.x, bd.y);
    const body = cartArt(Math.min(bd.w * 0.7, 260), null);
    body.position.set(bd.x - bd.w * 0.08, bd.y + bd.h * 0.06);
    this.board.addChild(plate, body);
    for (const s of SOCKETS) {
      const b = this.sockets[s];
      const box = L.sockets[s];
      b.node.position.set(box.x, box.y);
      b.node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
      b.panel.clear();
      const ring = socketArt(true, !!this.picked);
      const part = r.bench[s];
      this.setArt(b, ring, ...(part ? [partInSocket(part, this.badges)] : []));
    }
    // The tray: six parts; one on the bench is dimmed, the lifted one raised and yellow.
    this.tray.forEach((b, i) => {
      const p = r.tray[i];
      const box = L.tray[i];
      const lifted = this.picked === p;
      this.place(
        b,
        box,
        lifted ? swatch.yellow.light : 0xffffff,
        lifted ? swatch.yellow.line : swatch.white.line,
        lifted ? 6 : 4,
      );
      const art = partArt(p, box.w * 0.78);
      if (this.badges && PARTS[p].tall) art.addChild(tallBadge(box.w * 0.78));
      art.alpha = r.socketOf(p) ? 0.35 : 1;
      b.node.scale.set(lifted ? 1.06 : 1);
      this.setArt(b, art);
    });
    this.place(this.tryBtn, L.try, swatch.blue.light, swatch.blue.line);
    const tryIcon = tryArt(swatch.blue.line);
    tryIcon.scale.set(1.3);
    const tryWord = label('Try', 28, ink);
    tryWord.anchor.set(0.5);
    tryIcon.position.set(-L.try.w * 0.2, 0);
    tryWord.position.set(L.try.w * 0.2, 0);
    this.setArt(this.tryBtn, tryIcon, tryWord);
    this.place(this.hintBtn, L.hint, swatch.purple.light, swatch.purple.line);
    const hintWord = label('Hint', 30, ink);
    hintWord.anchor.set(0.5);
    this.setArt(this.hintBtn, hintWord);
    this.place(this.giveBtn, L.give, swatch.green.light, swatch.green.line);
    const hand = handArt(swatch.green.line);
    hand.position.set(-L.give.w * 0.2, 4);
    const giveWord = label('Give', 28, ink);
    giveWord.anchor.set(0.5);
    giveWord.position.set(L.give.w * 0.18, 0);
    this.setArt(this.giveBtn, hand, giveWord);
    this.drawTrack();
    this.drawGlow();
  }

  private drawTrack() {
    for (const c of this.track.removeChildren()) c.destroy({ children: true });
    this.round.conditions.forEach((c, k) => {
      const box = this.L.track[k];
      const t = conditionTile(c, box.w, this.marks[k] === false);
      t.position.set(box.x, box.y);
      this.track.addChild(t);
      if (this.marks[k] !== null) {
        const m = resultMark(this.marks[k]!, 36);
        m.position.set(box.x + box.w * 0.36, box.y + box.h * 0.36);
        this.track.addChild(m);
      }
    });
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (this.finished || !this.round.glowing) return;
    const step = this.round.hint();
    if (!step) return;
    const ring = (b: Box) =>
      g.roundRect(b.x - b.w / 2 - 8, b.y - b.h / 2 - 8, b.w + 16, b.h + 16, 24).stroke({
        width: 8,
        color: swatch.yellow.fill,
      });
    ring(this.L.sockets[step.socket]);
    if (step.part) ring(this.L.tray[this.round.tray.indexOf(step.part)]);
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const create: GameModule['create'] = (ctx) => new Round(ctx);
