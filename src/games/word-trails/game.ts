import { Container, Graphics, Rectangle } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { goalArt, goArt, mapArt, stoneArt, tileArt, undoArt } from './art';
import {
  COLS,
  ROWS,
  TrailRound,
  board,
  canFinish,
  cellsOf,
  friendsReached,
  moves,
  planRound,
  reaches,
  spend,
  trailLayout,
  type Box,
  type Cell,
  type Move,
  type TrailLayout,
} from './logic';

/** A pentatonic step per letter, so spelling a word plays a little tune. */
const STEPS = [5, 7, 9, 12];
/** The frogs' scale: small enough to sit in a square's corner without hiding its letter. */
const FROG = 0.6;
/** Each friend's colour (its frog and the ring on its square): pink, and purple for a grown-up map's second friend. */
const FRIEND_COLORS = [swatch.pink, swatch.purple];

class WordTrails implements Game {
  readonly round: TrailRound;
  private readonly backdrop: Backdrop;
  private layoutNow: TrailLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  private readonly glowRing = new Graphics();
  /** The frog and its friends sit above the board so a walk survives a rebuild. */
  private readonly critters = new Container();
  private readonly frog: Container;
  private readonly friends: Container[];
  /** The frog's square now (it stays where a short walk left it until the map changes). */
  private frogAt: Cell;
  private tiles: Container[] = [];
  private wordSlots: Container[] = [];
  /** Letter squares on the map, by "col,row". */
  private cells = new Map<string, Container>();
  private go: Container | null = null;
  private undo: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new TrailRound(planRound(ctx.level, () => ctx.rng.next()));
    this.frogAt = this.round.plan.frog;
    this.layoutNow = trailLayout(ctx.view, this.round.plan)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfe6f2, 0xf2f7ea], hills: [0xb7d99a], horizon: 0.96, clouds: 2, sun: true, seed: 611 },
      ctx.view,
    );
    this.frog = frogArt();
    this.frog.scale.set(FROG);
    this.friends = this.round.plan.friends.map((_, i) => {
      const f = frogArt(FRIEND_COLORS[i % FRIEND_COLORS.length]);
      f.scale.set(FROG);
      return f;
    });
    this.critters.eventMode = 'none';
    this.critters.addChild(...this.friends, this.frog);
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.critters, this.glowRing);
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
      start: r.plan.start.word,
      friends: r.plan.friends.map((f) => [...f]),
      rack: [...r.plan.rack],
      line: r.line.map((e) => r.letterOf(e)).join(''),
      laid: r.laid.map((l) => l.laid.word),
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /**
       * A word the letters left could lay that does not finish the trail, as taps (a scripted play's wrong turn): on a
       * two-friend map, one that reaches a friend and spends a letter the other friend's crossing needs.
       */
      decoy: this.decoy(),
    };
  }

  private decoy() {
    const r = this.round;
    const all = moves(r.words, r.lettersLeft).filter((x) => !reaches(r.plan, [...r.words, x.laid]));
    const now = friendsReached(r.plan, r.words).length;
    const m =
      all.find(
        (x) =>
          friendsReached(r.plan, [...r.words, x.laid]).length > now &&
          !canFinish(r.plan, [...r.words, x.laid], spend(r.lettersLeft, x)),
      ) ?? all[0];
    return m ? { word: m.laid.word, cell: cellsOf(m.laid)[m.at], at: m.at } : null;
  }

  start() {
    const level = this.round.plan.level;
    void this.ctx.instruct(level > 1 ? (`word-trails.start.${level}` as LineId) : 'word-trails.start');
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container) {
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A change on the board: the hint glow goes and the frog goes back to the start of the trail. */
  private changed(pressed?: () => Container | null | undefined) {
    this.hintGlow = null;
    this.frogAt = this.round.plan.frog;
    this.build();
    // The board was rebuilt: the squash lands on the fresh node, so the touch-down feedback shows.
    const n = pressed?.();
    if (n) this.press(n);
  }

  /** What a spelled letter or a finished word says. */
  private spelled(out: ReturnType<TrailRound['tapTile']>, node: () => Container | null | undefined) {
    if (out.kind === 'none') return;
    if (out.kind === 'needtrail' || out.kind === 'onetrail' || out.kind === 'crossed') {
      const n = node();
      if (n) this.press(n);
      sfx.boing();
      return void this.ctx.say(`word-trails.${out.kind}` as LineId);
    }
    sfx.pluck(STEPS[Math.min(this.round.line.length, 3)] ?? 7, 0.22);
    this.changed(node);
    if (out.kind === 'letter') return void this.ctx.say('word-trails.letter', { letter: out.letter });
    if (out.kind === 'placed') {
      sfx.sparkle();
      const two = this.round.plan.friends.length > 1;
      const line = out.reaches
        ? two
          ? 'word-trails.placed.both'
          : 'word-trails.placed.reach'
        : two && out.more
          ? 'word-trails.placed.one'
          : 'word-trails.placed';
      return void this.ctx.say(line, { word: out.word.toLowerCase() });
    }
    sfx.boing();
    if (out.kind === 'noroom') void this.ctx.say('word-trails.noroom', { word: out.word.toLowerCase() });
    else void this.ctx.say('word-trails.notword');
  }

  private tapTile(t: number) {
    if (this.dead || this.busy || !this.round.free(t)) return;
    this.spelled(this.round.tapTile(t), () => this.tiles[t]);
  }

  private tapCell(cell: Cell) {
    if (this.dead || this.busy) return;
    const k = `${cell[0]},${cell[1]}`;
    this.spelled(this.round.tapCell(cell), () => this.cells.get(k));
  }

  private tapWordSlot(i: number) {
    if (this.dead || this.busy) return;
    if (!this.round.tapWord(i)) return;
    sfx.pop(4);
    this.changed(() => this.wordSlots[i]);
    void this.ctx.say('word-trails.back');
  }

  private tapUndo() {
    if (this.dead || this.busy) return;
    const word = this.round.undo();
    if (!word) {
      this.press(this.undo!);
      return void this.ctx.say('word-trails.nothing');
    }
    sfx.whoosh();
    this.changed(() => this.undo);
    void this.ctx.say('word-trails.undo', { word: word.toLowerCase() });
  }

  private tapGo() {
    if (this.dead || this.busy) return;
    this.press(this.go!);
    void this.walk();
  }

  /** The walk: the frog hops stone to stone to each friend the stones reach, then toward any still out of reach. */
  private async walk() {
    const r = this.round;
    // Every walk starts from the frog's own square.
    this.hintGlow = null;
    this.frogAt = r.plan.frog;
    this.build();
    const out = r.go();
    this.busy = true;
    this.build();
    for (const cell of out.path.slice(1)) {
      if (this.gone) return;
      sfx.pop(STEPS[(cell[0] + cell[1]) % STEPS.length]);
      const to = this.cellBox(cell);
      void this.ctx.tw.to(this.frog.scale, { x: FROG * 1.1, y: FROG * 0.9 }, { duration: 0.08 });
      await this.ctx.tw.to(
        this.frog,
        { x: to.x + this.corner().x, y: to.y + this.corner().y },
        { duration: 0.3, ease: ease.inOutSine },
      );
      if (this.gone) return;
      this.frog.scale.set(FROG);
      this.frogAt = cell;
    }
    if (out.reached) {
      this.finished = true;
      sfx.tada();
      for (const f of this.friends) {
        const y = f.y;
        void this.ctx.tw.to(f, { y: y - 30 }, { duration: 0.25, ease: ease.outQuad }).then(() => {
          if (!this.gone) void this.ctx.tw.to(f, { y }, { duration: 0.25, ease: ease.inQuad });
        });
      }
      await this.ctx.say(this.friends.length > 1 ? 'word-trails.reach.both' : 'word-trails.reach');
      if (this.gone) return;
      this.ctx.finish({ misses: r.misses, hints: r.hints });
      return;
    }
    if (out.counted) sfx.boing();
    const some = this.friends.length > 1 && friendsReached(r.plan, r.words).length > 0;
    await this.ctx.say(
      out.counted ? 'word-trails.stuck' : some ? 'word-trails.short.other' : 'word-trails.short',
    );
    if (this.gone) return;
    this.busy = false;
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('word-trails.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('word-trails.hint');
  }

  // ---- drawing ----

  private cellBox(c: Cell): Box {
    return this.layoutNow.cells[c[0]][c[1]];
  }

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the whole board from the layout and the round. */
  private build() {
    const l = this.layoutNow;
    const r = this.round;
    const plan = r.plan;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    const map = mapArt(l.map.w, l.map.h, l.cell);
    map.position.set(l.map.x, l.map.y);
    map.eventMode = 'none';
    this.board.addChild(map);
    plan.friends.forEach((f, i) => {
      const goal = goalArt(l.cell, FRIEND_COLORS[i % FRIEND_COLORS.length]);
      const fb = this.cellBox(f);
      goal.position.set(fb.x, fb.y);
      goal.eventMode = 'none';
      this.board.addChild(goal);
    });

    // The letters on the map: each one a stepping stone and a letter to cross.
    const letters = board(r.words);
    const inLine = new Set(r.line.flatMap((e) => ('cell' in e ? [`${e.cell[0]},${e.cell[1]}`] : [])));
    this.cells = new Map();
    for (let c = 0; c < COLS; c++)
      for (let row = 0; row < ROWS; row++) {
        const k = `${c},${row}`;
        const here = letters.get(k);
        if (!here) continue;
        const n = new Container();
        n.addChild(stoneArt(here.letter, l.cell, here.words.includes(0), inLine.has(k)));
        this.hit(n, l.cells[c][row]);
        onTap(n, () => this.tapCell([c, row]));
        this.board.addChild(n);
        this.cells.set(k, n);
      }

    this.undo = new Container();
    this.undo.addChild(undoArt(l.button, r.laid.length > 0));
    this.hit(this.undo, l.undo);
    onTap(this.undo, () => this.tapUndo());
    this.board.addChild(this.undo);

    this.go = new Container();
    this.go.addChild(goArt(l.button));
    this.hit(this.go, l.go);
    onTap(this.go, () => this.tapGo());
    this.board.addChild(this.go);

    this.wordSlots = l.word.map((b, i) => {
      const n = new Container();
      const e = r.line[i];
      n.addChild(tileArt(e ? r.letterOf(e) : null, l.tile, !!e && 'cell' in e));
      this.hit(n, b);
      onTap(n, () => this.tapWordSlot(i));
      this.board.addChild(n);
      return n;
    });

    this.tiles = l.tiles.map((b, t) => {
      const n = new Container();
      n.addChild(tileArt(r.free(t) ? plan.rack[t] : null, l.tile));
      this.hit(n, b);
      onTap(n, () => this.tapTile(t));
      this.board.addChild(n);
      return n;
    });

    this.placeCritters();
  }

  /** Where a frog stands in its square: the lower-right corner, clear of the letter. */
  private corner() {
    const c = this.layoutNow.cell;
    return { x: c * 0.28, y: c * 0.42 };
  }

  private placeCritters() {
    this.round.plan.friends.forEach((cell, i) => {
      const f = this.cellBox(cell);
      this.friends[i].position.set(f.x + this.corner().x, f.y + this.corner().y);
    });
    // Mid-walk the hop under way carries on (killing it would leave its promise, and the walk, waiting forever).
    if (this.busy) return;
    // A finished trail leaves the frog beside the friend it reached last; otherwise it stands where it last stopped.
    const at = this.frogAt;
    const b = this.cellBox(at);
    const o = this.corner();
    this.frog.position.set(b.x + o.x - (this.round.done ? 26 : 0), b.y + o.y);
  }

  resize(view: View) {
    this.layoutNow = trailLayout(view, this.round.plan) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow ?? (this.round.glowing ? this.round.nextMove() : null);
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('tile' in m) return l.tiles[m.tile];
    if ('cell' in m) return this.cellBox(m.cell);
    if ('word' in m) return l.word[m.word];
    if ('undo' in m) return l.undo;
    return l.go;
  }

  private nodeOf(m: Move): Container | null {
    if ('tile' in m) return this.tiles[m.tile];
    if ('cell' in m) return this.cells.get(`${m.cell[0]},${m.cell[1]}`) ?? null;
    if ('word' in m) return this.wordSlots[m.word];
    if ('undo' in m) return this.undo;
    return this.go;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful speller: the word the map needs, letter by letter with the map letter in its place, then Go. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'tile' in m || 'cell' in m ? 0.9 : 1.6 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordTrails(ctx);
