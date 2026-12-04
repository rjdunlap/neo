import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  backArt,
  barnArt,
  bellArt,
  cellArt,
  fenceArt,
  herdArt,
  rockArt,
  stumpArt,
  tileArt,
  trayArt,
} from './art';
import {
  COLS,
  ROWS,
  HerdRound,
  SIDES,
  cellAt,
  herdLayout,
  planRound,
  type BellOutcome,
  type Box,
  type HerdLayout,
  type Move,
  type Side,
} from './logic';

/** A pentatonic step per letter in the tray, so spelling a call plays a little rising tune. */
const STEPS = [0, 2, 4, 7, 9];
/** Seconds per cell the herd walks. */
const PACE = 0.2;

class WordHerd implements Game {
  readonly round: HerdRound;
  private readonly backdrop: Backdrop;
  private layoutNow: HerdLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  private readonly glowRing = new Graphics();
  /** The herds sit above the board so a walk survives a rebuild: white, and brown on the grown-up rung. */
  private readonly herd: Container;
  private herdNodes: Container[] = [];
  private herdSize = 0;
  private tiles: Container[] = [];
  private bells = new Map<Side, Container>();
  private stumps = new Map<number, Container>();
  private backBtn: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new HerdRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = herdLayout(ctx.view, this.round.board.rack.length)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfe9f7, 0xf1f8e6], hills: [0xa8d58e], horizon: 0.97, clouds: 2, sun: true, seed: 711 },
      ctx.view,
    );
    this.herd = new Container();
    this.herd.eventMode = 'none';
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.herd, this.glowRing);
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.plan.level,
      calls: r.plan.calls,
      rack: r.board.rack.join(''),
      spelled: r.spelled,
      herd: r.herd,
      herds: [...r.herds],
      shelter: r.board.shelter,
      waits: [...r.waits],
      /** Rack tiles a standing WAIT keeps (the grown-up rung). */
      kept: [...r.kept],
      moves: r.history.length,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A tile a tap would count as a miss (a scripted play's wrong tap). */
      wrong: r.wrongTile(),
    };
  }

  start() {
    const level = this.round.plan.level;
    const lines = ['word-herd.start', 'word-herd.start.2', 'word-herd.start.3', 'word-herd.start.4'] as const;
    void this.ctx.instruct(lines[Math.min(level, lines.length) - 1] ?? lines[0]);
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A change to the round: the board is drawn again and the touch-down squash lands on the fresh node. */
  private changed(pressed: () => Container | null | undefined) {
    if (!this.round.glowing) this.hintGlow = null;
    this.build();
    this.press(pressed());
  }

  private callWords() {
    return this.round.plan.calls.map((c) => c.toLowerCase()).join(' or ');
  }

  private tapTile(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    const out = r.tapTile(i);
    const node = () => this.tiles[i];
    switch (out.kind) {
      case 'none':
        this.press(node());
        if (r.ready) void this.ctx.say(r.ready === 'CALL' ? 'word-herd.call' : 'word-herd.wait');
        return;
      case 'wrong':
        this.press(node());
        sfx.boing();
        if (out.glow) this.hintGlow = r.nextMove();
        return void this.ctx.say('word-herd.wrong', { letter: out.letter, calls: this.callWords() });
      case 'letter':
        this.hintGlow = null;
        sfx.pluck(STEPS[Math.min(r.tray.length, STEPS.length - 1)], 0.22);
        this.changed(node);
        return void this.ctx.say('word-herd.letter', { letter: out.letter });
      case 'call':
        this.hintGlow = null;
        sfx.pluck(STEPS[STEPS.length - 1], 0.22);
        sfx.sparkle();
        this.changed(node);
        return void this.ctx.say(out.call === 'CALL' ? 'word-herd.call' : 'word-herd.wait');
    }
  }

  private tapBell(side: Side) {
    if (this.dead || this.busy) return;
    const out = this.round.tapBell(side);
    const node = () => this.bells.get(side);
    switch (out.kind) {
      case 'none':
        return;
      case 'spellcall':
        this.press(node());
        return void this.ctx.say('word-herd.spellcall');
      case 'blocked':
        this.press(node());
        sfx.clunk();
        return void this.ctx.say(`word-herd.blocked.${out.by}`);
      case 'walk':
        this.hintGlow = null;
        sfx.bell(7);
        this.changed(node);
        void this.walk(out);
    }
  }

  private tapStump(stump: number) {
    if (this.dead || this.busy) return;
    const out = this.round.tapStump(stump);
    const node = () => this.stumps.get(stump);
    switch (out.kind) {
      case 'none':
        return;
      case 'spellwait':
        this.press(node());
        return void this.ctx.say('word-herd.spellwait');
      case 'taken':
        this.press(node());
        return void this.ctx.say('word-herd.taken');
      case 'wait':
        this.hintGlow = null;
        sfx.knock();
        this.changed(node);
        return void this.ctx.say('word-herd.waitset');
    }
  }

  private tapBack() {
    if (this.dead || this.busy) return;
    const out = this.round.back();
    this.hintGlow = null;
    switch (out.kind) {
      case 'none':
        return;
      case 'nothing':
        this.press(this.backBtn);
        return void this.ctx.say('word-herd.nothing');
      case 'letter':
        sfx.whoosh();
        return void this.changed(() => this.backBtn);
      case 'unwait':
        sfx.whoosh();
        this.changed(() => this.backBtn);
        return void this.ctx.say('word-herd.unwait');
      case 'unwalk':
        sfx.whoosh();
        this.changed(() => this.backBtn);
        void this.walkBack(out.from, out.to);
    }
  }

  /** One herd along its path, a cell at a time; the barn takes it in. */
  private async walkOne(n: Container, from: number, path: number[], sound: boolean) {
    n.position.copyFrom(this.centre(from));
    for (const [k, cell] of path.entries()) {
      if (sound) sfx.pop(STEPS[k % STEPS.length]);
      const p = this.centre(cell);
      await this.ctx.tw.to(n, { x: p.x, y: p.y }, { duration: PACE, ease: ease.inOutSine });
      if (this.gone) return;
    }
    if (path.at(-1) === this.round.board.shelter) {
      sfx.animal('baa');
      void this.ctx.tw.to(n.scale, { x: 0.6, y: 0.6 }, { duration: 0.4, ease: ease.inQuad });
      await this.ctx.tw.to(n, { alpha: 0 }, { duration: 0.4 });
    }
  }

  /** Every herd walks at once; a WAIT stops one, the barn takes them in. */
  private async walk(out: Extract<BellOutcome, { kind: 'walk' }>) {
    this.busy = true;
    const longest = Math.max(...out.steps.map((s) => s.path.length));
    await Promise.all(
      out.steps.map((s, i) =>
        this.walkOne(this.herdNodes[i], out.from[i], s.path, s.path.length === longest),
      ),
    );
    if (this.gone) return;
    if (out.home) {
      this.finished = true;
      sfx.tada();
      await this.ctx.say('word-herd.home');
      if (this.gone) return;
      this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
      return;
    }
    this.busy = false;
    this.build();
    if (out.held.length) {
      sfx.animal('baa');
      void this.ctx.say('word-herd.held');
    } else if (out.steps.some((s) => s.path.length && s.to === this.round.board.shelter))
      void this.ctx.say('word-herd.onehome');
  }

  private async walkBack(from: number[], to: number[]) {
    this.busy = true;
    await Promise.all(
      this.herdNodes.map((n, i) => {
        n.scale.set(1);
        n.alpha = 1;
        n.position.copyFrom(this.centre(from[i]));
        const p = this.centre(to[i]);
        return this.ctx.tw.to(n, { x: p.x, y: p.y }, { duration: 0.35, ease: ease.inOutSine });
      }),
    );
    if (this.gone) return;
    this.busy = false;
    this.build();
    void this.ctx.say('word-herd.unwalk');
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('word-herd.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('word-herd.hint');
  }

  // ---- drawing ----

  private centre(cell: number) {
    const b = this.layoutNow.cells[cell];
    return { x: b.x, y: b.y };
  }

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the pen, the bells, the tray and the rack from a layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const b = r.board;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    const pen = new Container();
    pen.eventMode = 'none';
    const first = l.cells[0],
      last = l.cells[COLS * ROWS - 1];
    const fence = fenceArt(last.x - first.x + l.cell, last.y - first.y + l.cell);
    fence.position.set((first.x + last.x) / 2, (first.y + last.y) / 2);
    pen.addChild(fence);
    this.board.addChild(pen);

    this.stumps.clear();
    l.cells.forEach((box, i) => {
      const { c, r: row } = cellAt(i);
      const g = cellArt(l.cell - 4, (c + row) % 2 === 1);
      g.position.set(box.x, box.y);
      pen.addChild(g);
      if (b.rocks.has(i)) {
        const rock = rockArt(l.cell);
        rock.position.set(box.x, box.y);
        pen.addChild(rock);
      } else if (i === b.shelter) {
        const barn = barnArt(l.cell);
        barn.position.set(box.x, box.y);
        pen.addChild(barn);
      } else if (b.stumps.includes(i)) {
        const n = new Container();
        const art = stumpArt(
          l.cell,
          r.waits.has(i),
          r.ready === 'WAIT' && !r.waits.has(i) && !r.herds.includes(i),
        );
        art.position.set(0, l.cell * 0.18);
        n.addChild(art);
        this.hit(n, box);
        onTap(n, () => this.tapStump(i));
        this.board.addChild(n);
        this.stumps.set(i, n);
      }
    });

    this.bells.clear();
    for (const side of SIDES) {
      const n = new Container();
      n.addChild(bellArt(l.bells[side].w, side, r.ready === 'CALL'));
      this.hit(n, l.bells[side]);
      onTap(n, () => this.tapBell(side));
      this.board.addChild(n);
      this.bells.set(side, n);
    }

    const tray = trayArt(l.tray.w, l.tray.h, r.spelled, r.ready !== null);
    tray.eventMode = 'none';
    tray.position.set(l.tray.x, l.tray.y);
    this.board.addChild(tray);

    const kept = r.kept;
    this.tiles = b.rack.map((letter, i) => {
      const n = new Container();
      // A tile in the tray, or kept by a standing WAIT, shows as used.
      n.addChild(tileArt(letter, l.tiles[i].w, r.tray.includes(i) || kept.has(i)));
      this.hit(n, l.tiles[i]);
      onTap(n, () => this.tapTile(i));
      this.board.addChild(n);
      return n;
    });

    this.backBtn = new Container();
    this.backBtn.addChild(backArt(l.back.w, r.tray.length > 0 || r.history.length > 0));
    this.hit(this.backBtn, l.back);
    onTap(this.backBtn, () => this.tapBack());
    this.board.addChild(this.backBtn);

    this.placeHerd(l);
  }

  private placeHerd(l: HerdLayout) {
    if (this.herdSize !== l.cell) {
      this.herd.removeChildren().forEach((c) => c.destroy({ children: true }));
      this.herdNodes = this.round.herds.map((_, i) => {
        const n = new Container();
        n.addChild(herdArt(l.cell, 3, i ? 'brown' : 'white'));
        return this.herd.addChild(n);
      });
      this.herdSize = l.cell;
    }
    // Mid-walk the walk under way carries on (killing it would leave its promise, and the walk, waiting forever).
    if (this.busy) return;
    this.round.herds.forEach((h, i) => {
      const n = this.herdNodes[i];
      n.position.copyFrom(this.centre(h));
      // A herd in the barn is inside it.
      n.alpha = h === this.round.board.shelter ? 0 : 1;
      n.scale.set(1);
    });
  }

  resize(view: View) {
    this.layoutNow = herdLayout(view, this.round.board.rack.length) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow;
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 22)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('tile' in m) return l.tiles[m.tile];
    if ('side' in m) return l.bells[m.side];
    if ('stump' in m) return l.cells[m.stump];
    return l.back;
  }

  private nodeOf(m: Move): Container | null {
    if ('tile' in m) return this.tiles[m.tile] ?? null;
    if ('side' in m) return this.bells.get(m.side) ?? null;
    if ('stump' in m) return this.stumps.get(m.stump) ?? null;
    return this.backBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful herder: spells each call along a fewest-calls way, then taps its bell or stump. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'tile' in m ? 0.7 : 1.3 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordHerd(ctx);
