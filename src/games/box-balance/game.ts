import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { clampSlide } from '../../engine/slide';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { hinted, newTally, tally } from '../../progress/coach';
import { finish, spring, squash } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { blockArt, boxArt, jettyArt, seesawArt, tagArt, trayArt } from './art';
import { barPlaces, layout, type Box, type Layout } from './layout';
import {
  apply,
  boxCount,
  doubleMove,
  fewest,
  finished,
  generate,
  hintFor,
  hintWords,
  LETTERS,
  optionsFor,
  newlyFound,
  pileCount,
  piles,
  positionKey,
  putMoves,
  shareBy,
  start,
  swapTargets,
  takeSame,
  trayWords,
  weightsWords,
  type Case,
  type Hint,
  type Move,
  type MoveOptions,
  type Pile,
  type Position,
  type Side,
} from './logic';

// The gameplay: a chunk of its own, loaded when a round opens. Never import ./index from here.

/** Same on both's mark: a little block on each end of a plank, each with a plus. */
function putArt(color: number): Graphics {
  const g = new Graphics().moveTo(-34, 8).lineTo(34, 8).stroke({ width: 4, color, cap: 'round' });
  g.moveTo(0, 8).lineTo(-6, 16).lineTo(6, 16).closePath().fill(color);
  for (const x of [-24, 24]) {
    g.rect(x - 7, -6, 14, 14)
      .fill(swatch.orange.light)
      .stroke({ width: 2, color });
    g.moveTo(x - 4, -14)
      .lineTo(x + 4, -14)
      .moveTo(x, -18)
      .lineTo(x, -10)
      .stroke({ width: 3, color, cap: 'round' });
  }
  return g;
}

/** A tile's little blocks: `n` small squares in rows of up to five under its numeral. */
function tileDots(n: number, b: Box, color: number): Graphics {
  const g = new Graphics();
  const size = Math.min(9, (b.w - 16) / 5 - 2);
  const rows = n > 5 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5);
    const inRow = row === 0 ? Math.min(n, 5) : n - 5;
    const col = i % 5;
    const x = (col - (inRow - 1) / 2) * (size + 2);
    const y = b.h * 0.2 + (row - (rows - 1) / 2) * (size + 2);
    g.rect(x - size / 2, y - size / 2, size, size).fill(color);
  }
  return g;
}

type Control = { node: Container; face: Container };
const BUTTONS = ['Back', 'Start over', 'Help'] as const;

/**
 * A tappable control. On a board that slides, `defer` holds the action until the finger lifts: a touch that turns into
 * a slide drops it (the control still squashes on touch-down).
 */
interface Defer {
  hold: (action: () => void, e: FederatedPointerEvent) => boolean;
  lift: (e: FederatedPointerEvent) => void;
}

function control(parent: Container, action: () => void, defer?: Defer): Control {
  const node = new Container();
  const face = new Container();
  face.eventMode = 'none';
  node.addChild(face);
  parent.addChild(node);
  onTap(node, (e) => {
    squash(face);
    spring(face);
    if (!defer?.hold(action, e)) action();
  });
  // The ghost finger lifts on the control itself (its events do not bubble), so the control passes the lift on.
  if (defer) node.on('pointerup', (e: FederatedPointerEvent) => defer.lift(e));
  return { node, face };
}

/** How far a finger must move before a touch on a sliding board becomes a slide. */
const SLIDE_START = 14;

function replace(parent: Container, ...children: Container[]) {
  for (const child of parent.removeChildren()) child.destroy({ children: true });
  if (children.length) parent.addChild(...children);
}

function position(c: Control, b: Box, ...children: Container[]) {
  c.node.position.set(b.x, b.y);
  c.node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
  replace(c.face, ...children);
}

const slab = (b: Box, color: number, edge: number) =>
  new Graphics()
    .roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 14)
    .fill(color)
    .stroke({ width: 3, color: edge });

function ring(b: Box): Graphics {
  return new Graphics()
    .roundRect(-b.w / 2 + 2, -b.h / 2 + 2, b.w - 4, b.h - 4, 13)
    .stroke({ width: 6, color: swatch.yellow.line })
    .roundRect(-b.w / 2 + 6, -b.h / 2 + 6, b.w - 12, b.h - 12, 10)
    .stroke({ width: 3, color: cream });
}

interface TrayControls {
  strip: Control;
  piles: Control[];
}

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Container();
  private readonly frames = new Container();
  private readonly bar = new Container();
  private readonly note = new Container();
  /** The seesaws, their trays, piles, Share and Double: the part that slides when the board is taller than its window. */
  private readonly board = new Container();
  private readonly boardMask = new Graphics();
  /** The soft strips at the window's top and bottom edge that show more seesaws lie that way; a tap slides there. */
  private readonly edges: Control[];
  private slid = 0;
  /** Whether each edge strip (top, bottom) is ringed for a lit tray beyond it; read by the browser suite. */
  private edgeLit = [false, false];
  /** A finger on the sliding board: where it started, the slide then, its held action, and whether it has slid. */
  private finger: {
    id: number;
    y: number;
    from: number;
    action: (() => void) | null;
    sliding: boolean;
  } | null = null;
  private readonly trays: TrayControls[][];
  private readonly shares: Control[];
  /** Level 5's Double buttons, one per seesaw; empty at the other levels. */
  private readonly doubles: Control[];
  /** Level 7's Same on both buttons, one per seesaw, in Double's place; empty at the other levels. */
  private readonly puts: Control[];
  /** Level 7's row of number tiles and the cover under it that closes the row; above the board, below the buttons. */
  private readonly rowLayer = new Container();
  private readonly rowCover: Control;
  private readonly tiles: Control[];
  /** The seesaw whose row of number tiles is open, or null. Read by the browser suite. */
  private row: number | null = null;
  private readonly opts: MoveOptions;
  private readonly buttons: Control[];
  private readonly score = newTally();
  private readonly shownHints = new Set<string>();
  private readonly case: Case;
  private readonly best: number;
  private L: Layout;
  private pos: Position;
  private history: Position[] = [];
  private armed: { seesaw: number; side: Side } | null = null;
  private hint: Hint | null = null;
  private noteText = '';
  private pickSaid = false;
  private done = false;
  private readonly solved = new Map<string, Hint | null>();
  private afterDraw: (() => void) | null = null;

  constructor(private readonly ctx: GameContext) {
    this.case = generate(ctx.level, ctx.rng);
    this.opts = optionsFor(ctx.level);
    this.best = fewest(this.case, Infinity, this.opts) ?? 0;
    this.pos = start(this.case);
    const n = this.case.seesaws.length;
    this.L = layout(ctx.view, n);
    ctx.stage.addChild(this.root);
    // Tapping anywhere off the board cancels a swap that has started.
    this.backdrop.eventMode = 'static';
    // On a sliding board the cancel waits for the finger to lift, so a drag over bare planking keeps a swap going.
    onTap(this.backdrop, (e) => {
      if (!(this.within(this.localY(e)) && this.hold(() => this.cancel(), e))) this.cancel();
    });
    this.root.addChild(this.backdrop, this.board, this.boardMask, this.bar, this.note);
    this.board.addChild(this.frames);
    this.board.eventMode = 'static';
    const defer: Defer = { hold: (action, e) => this.hold(action, e), lift: (e) => this.lift(e) };
    this.trays = Array.from({ length: n }, (_, s) =>
      ([0, 1] as const).map((side) => ({
        strip: control(this.board, () => this.tapTray(s, side), defer),
        piles: [0, 1, 2, 3].map((i) => control(this.board, () => this.tapPile(s, side, i), defer)),
      })),
    );
    this.shares = Array.from({ length: n }, (_, s) => control(this.board, () => this.share(s), defer));
    this.doubles = this.opts.double
      ? Array.from({ length: n }, (_, s) => control(this.board, () => this.double(s), defer))
      : [];
    this.puts = this.opts.put
      ? Array.from({ length: n }, (_, s) => control(this.board, () => this.tapPut(s), defer))
      : [];
    this.root.addChild(this.rowLayer);
    this.rowCover = control(this.rowLayer, () => this.closeRow(true));
    this.tiles = Array.from({ length: 9 }, (_, i) => control(this.rowLayer, () => this.tapTile(i + 1)));
    this.rowLayer.visible = false;
    this.edges = [-1, 1].map((way) => control(this.root, () => this.slideTo(this.slid + way * 170, true)));
    // A finger on the sliding board: past SLIDE_START it slides the board and drops what it touched.
    this.board.on('globalpointermove', (e: FederatedPointerEvent) => this.moveFinger(e));
    this.board.on('pointerup', (e: FederatedPointerEvent) => this.lift(e));
    this.board.on('pointerupoutside', (e: FederatedPointerEvent) => this.lift(e));
    // Pixi does not forward a native pointercancel (an iOS system swipe), so the window's own clears a cancelled finger;
    // without it the held finger stays set and every later tap on the board is dropped as a "second finger".
    this.ctx.listen(window, 'pointercancel', this.cancelFinger, true);
    this.ctx.listen(window, 'blur', this.dropFinger);
    this.backdrop.on('globalpointermove', (e: FederatedPointerEvent) => this.moveFinger(e));
    this.backdrop.on('pointerup', (e: FederatedPointerEvent) => this.lift(e));
    this.backdrop.on('pointerupoutside', (e: FederatedPointerEvent) => this.lift(e));
    this.buttons = [
      control(this.root, () => this.back()),
      control(this.root, () => this.startOver()),
      control(this.root, () => this.askForHint()),
    ];
    this.noteText = this.idleNote();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.instruct('box-balance.start');
  }

  private idleNote() {
    if (this.ctx.level === 1) return 'Get the A box alone across from blocks alone.';
    if (this.ctx.level === 2) return 'Find A on the top seesaw, then swap it in to find B.';
    if (this.ctx.level === 3) return 'Neither seesaw solves alone. Tap a tray edge to swap a group.';
    if (this.ctx.level === 5) return 'No group fits yet. Double a seesaw so one does, then swap and share.';
    if (this.ctx.level === 7)
      return 'No group fits yet. Put the same blocks on both trays so one does, then swap and share.';
    if (this.ctx.level >= 6)
      return 'One seesaw solves alone. Find it, then pass each tag to the seesaw that waits on it.';
    return 'One seesaw solves alone. Find it, pass its tag, and swap groups.';
  }

  // Input.

  /** A pointer's height in the round's own units (the stage may be scaled to the screen). */
  private localY(e: FederatedPointerEvent) {
    return this.root.toLocal(e.global).y;
  }

  /** Whether a height in the round's units lies inside the sliding window. */
  private within(y: number) {
    const w = this.L.slide;
    return !!w && y >= w.top && y <= w.bottom;
  }

  /** On a sliding board, hold a touched control's action until the finger lifts; false when the board does not slide. */
  private hold(action: () => void, e: FederatedPointerEvent): boolean {
    if (!this.L.slide) return false;
    // A second finger while one is down does nothing.
    if (this.finger) return true;
    this.finger = { id: e.pointerId, y: this.localY(e), from: this.slid, action, sliding: false };
    return true;
  }

  private moveFinger(e: FederatedPointerEvent) {
    const f = this.finger;
    if (!f || e.pointerId !== f.id) return;
    const dy = this.localY(e) - f.y;
    if (!f.sliding && Math.abs(dy) < SLIDE_START) return;
    f.sliding = true;
    f.action = null;
    this.slideTo(f.from - dy);
  }

  private lift(e: FederatedPointerEvent) {
    const f = this.finger;
    if (!f || e.pointerId !== f.id) return;
    this.finger = null;
    if (!f.sliding) f.action?.();
  }

  /** Slide the board so `y` of it shows at the window's top (kept inside what there is to see). */
  private slideTo(y: number, glide = false) {
    const w = this.L.slide;
    if (!w) return;
    const to = clampSlide(0, y, 0, w.maxY).y;
    if (glide && to !== this.slid) sfx.whoosh();
    this.slid = to;
    this.board.y = -to;
    this.rowLayer.y = -to;
    this.drawEdges();
  }

  /** Slide so a box of the board (in its unslid places) is in view, in the middle when it was not. */
  private showOnBoard(...boxes: Box[]) {
    const w = this.L.slide;
    if (!w || !boxes.length) return;
    const top = Math.min(...boxes.map((b) => b.y - b.h / 2)) - this.slid;
    const bottom = Math.max(...boxes.map((b) => b.y + b.h / 2)) - this.slid;
    if (top >= w.top && bottom <= w.bottom) return;
    const ys = boxes.map((b) => b.y);
    this.slideTo((Math.min(...ys) + Math.max(...ys)) / 2 - (w.top + w.bottom) / 2);
  }

  private tapPile(s: number, side: Side, i: number) {
    if (this.done) return;
    if (this.armed) return this.swapInto(s, side);
    const pile = piles(this.pos.seesaws[s][side])[i];
    if (pile === undefined) return;
    const move = takeSame(this.pos, s, pile);
    if (move) return this.play(move);
    // Nothing like it across the seesaw: a free wobble.
    sfx.tick();
    const face = this.trays[s][side].piles[i].face;
    squash(face);
    spring(face, 0.05);
  }

  private tapTray(s: number, side: Side) {
    if (this.done) return;
    if (this.armed) return this.swapInto(s, side);
    const tray = this.pos.seesaws[s][side];
    if (!boxCount(tray)) {
      sfx.tick();
      if (!this.pickSaid) {
        this.pickSaid = true;
        void this.ctx.say('box-balance.pick');
      }
      return;
    }
    sfx.pluck(4, 0.15);
    this.armed = { seesaw: s, side };
    // Following a swap hint: bring its lit tray into view.
    const h = this.hint;
    if (h?.kind === 'swap' && h.from === s && h.side === side)
      this.showOnBoard(this.L.seesaws[h.into].trays[h.intoSide].strip);
    const what = trayWords(this.pos.seesaws[s][1 - side]);
    this.noteText = swapTargets(this.pos, s, side).length
      ? `This tray balances ${what}. Tap a lit tray to swap it in.`
      : `This tray balances ${what}. No other tray holds it yet.`;
    this.draw();
  }

  private swapInto(s: number, side: Side) {
    const from = this.armed!;
    const move = swapTargets(this.pos, from.seesaw, from.side).find(
      (m) => m.into === s && m.intoSide === side,
    );
    if (move) this.play(move);
    else this.cancel();
  }

  private cancel() {
    if (!this.armed || this.done) return;
    this.armed = null;
    this.noteText = this.idleNote();
    this.draw();
  }

  private share(s: number) {
    if (this.done) return;
    this.armed = null;
    const by = shareBy(this.pos.seesaws[s]);
    if (by) return this.play({ kind: 'share', seesaw: s, by });
    sfx.tick();
    this.draw();
  }

  private double(s: number) {
    if (this.done) return;
    this.armed = null;
    const move = doubleMove(this.pos, s, this.opts);
    if (move) return this.play(move);
    // Doubling would pass 24 blocks or 5 boxes: a free wobble.
    sfx.tick();
    const face = this.doubles[s].face;
    squash(face);
    spring(face, 0.05);
    this.draw();
  }

  /** Same on both: open this seesaw's row of number tiles, or close it if open; dimmed (no put fits) wobbles, free. */
  private tapPut(s: number) {
    if (this.done) return;
    this.armed = null;
    if (this.row === s) return this.closeRow(true);
    if (!putMoves(this.pos, s, this.opts).length) {
      sfx.tick();
      const face = this.puts[s].face;
      squash(face);
      spring(face, 0.05);
      this.draw();
      return;
    }
    sfx.pluck(4, 0.15);
    this.row = s;
    this.noteText = 'Tap a number: that many blocks go on both trays.';
    this.draw();
  }

  /** Close the row of number tiles, free. */
  private closeRow(tick = false) {
    if (this.row === null) return;
    if (tick) sfx.tick();
    this.row = null;
    this.noteText = this.hint ? hintWords(this.pos, this.hint).text : this.idleNote();
    this.draw();
  }

  private tapTile(n: number) {
    if (this.done || this.row === null) return;
    const move = putMoves(this.pos, this.row, this.opts).find((m) => m.kind === 'put' && m.n === n);
    if (move) {
      this.row = null;
      return this.play(move);
    }
    // That many would pass 24 blocks: a free wobble, and the row stays open.
    sfx.tick();
    const face = this.tiles[n - 1].face;
    squash(face);
    spring(face, 0.05);
  }

  private play(move: Move) {
    const before = this.pos;
    this.history.push(before);
    this.pos = apply(before, move);
    this.armed = null;
    this.hint = null;
    this.noteText = this.idleNote();
    sfx.seesaw(true);
    if (move.kind === 'put') {
      sfx.pluck(Math.min(move.n, 7), 0.2);
      // A little stack drops onto each tray's blocks, then the pile pops.
      this.afterDraw = () =>
        this.trays[move.seesaw].forEach((t, side) => {
          const i = piles(this.pos.seesaws[move.seesaw][side]).indexOf('blocks');
          const b = this.L.seesaws[move.seesaw].trays[side].piles[i];
          const c = t.piles[i];
          if (!b || !c) return;
          const drop = blockArt();
          drop.scale.set(Math.min((b.h - 16) / 60, 0.5));
          drop.position.set(b.x, b.y - b.h - this.slid);
          drop.alpha = 0.9;
          this.root.addChild(drop);
          void this.ctx.tw
            .to(drop, { y: b.y - this.slid, alpha: 0 }, { duration: 0.4, ease: ease.outQuad })
            .then(() => {
              if (!drop.destroyed) drop.destroy();
              if (!c.face.destroyed) {
                squash(c.face);
                spring(c.face, 0.08);
              }
            });
        });
    }
    if (move.kind === 'double') {
      sfx.pluck(7, 0.2);
      // Each pile on the doubled seesaw gets a second copy sliding in beside it, then pops.
      this.afterDraw = () =>
        this.trays[move.seesaw].forEach((t, side) =>
          t.piles.forEach((c, i) => {
            const pile = piles(this.pos.seesaws[move.seesaw][side])[i];
            const b = this.L.seesaws[move.seesaw].trays[side].piles[i];
            if (!c.node.visible || pile === undefined || !b) return;
            const copy = pile === 'blocks' ? blockArt() : boxArt(pile);
            const scale = Math.min((b.h - 16) / (pile === 'blocks' ? 60 : 100), 0.5);
            copy.scale.set(scale);
            copy.position.set(b.x + b.w / 2 + 20, b.y + b.h / 2 - 8);
            this.root.addChild(copy);
            void this.ctx.tw
              .to(copy, { x: b.x + b.w * 0.18, alpha: 0 }, { duration: 0.45, ease: ease.outQuad })
              .then(() => {
                if (!copy.destroyed) copy.destroy();
                if (!c.face.destroyed) {
                  squash(c.face);
                  spring(c.face, 0.08);
                }
              });
          }),
        );
    }
    const fresh = newlyFound(before, this.pos);
    for (const letter of fresh) {
      sfx.bell(2 + letter * 2, 0.24);
      void this.ctx.say('box-balance.found', {
        letter: LETTERS[letter],
        n: String(this.case.weights[letter]),
      });
    }
    if (fresh.length)
      this.noteText = fresh.map((l) => `${LETTERS[l]} weighs ${this.case.weights[l]}.`).join(' ');
    this.draw();
    if (finished(this.pos)) void this.finishRound();
  }

  private back() {
    if (this.done) return;
    const last = this.history.pop();
    sfx.tick();
    if (!last) return this.closeRow();
    this.pos = last;
    this.reset();
  }

  private startOver() {
    if (this.done || !this.history.length) return;
    sfx.whoosh();
    this.pos = start(this.case);
    this.history = [];
    this.reset();
  }

  private reset() {
    this.armed = null;
    this.row = null;
    this.hint = null;
    this.noteText = this.idleNote();
    this.draw();
  }

  readonly hintLabel = 'Help';

  private hintHere(): Hint | null {
    const key = positionKey(this.pos);
    if (!this.solved.has(key)) this.solved.set(key, hintFor(this.pos, this.opts));
    return this.solved.get(key)!;
  }

  askForHint() {
    if (this.done) return;
    sfx.tick();
    this.armed = null;
    const hint = this.hintHere();
    if (!hint) return;
    this.hint = hint;
    // One hint counts once for each position; asking again with nothing changed replays it free.
    const key = positionKey(this.pos);
    if (!this.shownHints.has(key)) {
      this.shownHints.add(key);
      hinted(this.score);
    }
    const words = hintWords(this.pos, hint);
    this.noteText = words.text;
    this.showOnBoard(...this.hintBoxes(hint));
    void this.ctx.say(words.line as 'box-balance.hint.same', words.slots);
    this.draw();
  }

  /** What a hint lights on the board: for a swap both trays if they fit in the window together, else the lit one. */
  private hintBoxes(hint: Hint): Box[] {
    const S = this.L.seesaws;
    if (hint.kind === 'back') return [];
    if (hint.kind === 'swap') {
      // Both trays when they fit in the window together, else the one to tap first.
      const from = S[hint.from].trays[hint.side].strip;
      const into = S[hint.into].trays[hint.intoSide].strip;
      const w = this.L.slide;
      const span = Math.abs(from.y - into.y) + from.h;
      return w && span > w.bottom - w.top ? [from] : [from, into];
    }
    if (hint.kind === 'same') return S[hint.seesaw].trays.flatMap((t) => t.piles);
    if (hint.kind === 'put') return [S[hint.seesaw].double];
    if (hint.kind === 'double') return [S[hint.seesaw].double];
    return [S[hint.seesaw].share];
  }

  private async finishRound() {
    this.done = true;
    const moves = this.history.length;
    this.noteText =
      moves <= this.best
        ? `Found in ${moves} moves, the fewest there is.`
        : `Found in ${moves} moves. It can be done in ${this.best}.`;
    this.draw();
    for (const letter of this.case.weights.keys()) {
      await this.ctx.tw.wait(0.25);
      if (!this.ctx.alive) return;
      sfx.bell(4 + letter * 2, 0.28);
    }
    await this.ctx.say('box-balance.done', { weights: weightsWords(this.case) });
    if (!this.ctx.alive) return;
    await (moves <= this.best
      ? this.ctx.say('box-balance.best', { n: String(moves) })
      : this.ctx.say('box-balance.moves', { n: String(moves), fewest: String(this.best) }));
    if (!this.ctx.alive) return;
    this.ctx.pet.cheer();
    this.ctx.finish(tally(this.score));
  }

  // Drawing.

  update() {}

  resize(view: View) {
    this.L = layout(view, this.case.seesaws.length);
    replace(this.backdrop, jettyArt(view.w, view.h));
    this.backdrop.hitArea = new Rectangle(0, 0, view.w, view.h);
    const w = this.L.slide;
    this.boardMask.clear();
    if (w) {
      this.boardMask.rect(0, w.top, view.w, w.bottom - w.top).fill(0xffffff);
      this.board.mask = this.boardMask;
    } else this.board.mask = null;
    this.boardMask.visible = !!w;
    this.slideTo(this.slid);
    if (!w) {
      this.slid = 0;
      this.board.y = 0;
    }
    this.draw();
  }

  /** The window's edge strips, shown where seesaws lie beyond it, ringed when a lit tray waits out of view. */
  private drawEdges() {
    const w = this.L.slide;
    this.edgeLit = [false, false];
    this.edges.forEach((c, i) => {
      const more = !!w && (i === 0 ? this.slid > 0 : this.slid < w.maxY);
      c.node.visible = more;
      if (!w || !more) return;
      const b: Box = {
        x: this.ctx.view.w / 2,
        y: i === 0 ? w.top + 14 : w.bottom - 14,
        w: this.ctx.view.w - 24,
        h: 28,
      };
      // Ringed when a lit tray edge is out of view or partly under this strip.
      const lit = this.litTrays().some((t) => {
        const y = t.y - this.slid;
        return i === 0 ? y - t.h / 2 < w.top + 28 : y + t.h / 2 > w.bottom - 28;
      });
      this.edgeLit[i] = lit;
      const g = new Graphics()
        .roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 14)
        .fill({ color: swatch.white.light, alpha: 0.92 })
        .stroke({ width: lit ? 5 : 3, color: lit ? swatch.yellow.line : swatch.teal.line });
      const arrow = new Graphics()
        .moveTo(-14, i === 0 ? 5 : -5)
        .lineTo(0, i === 0 ? -6 : 6)
        .lineTo(14, i === 0 ? 5 : -5)
        .stroke({ width: 4, color: swatch.teal.line, cap: 'round', join: 'round' });
      position(c, b, g, arrow);
    });
  }

  /** The tray edges lit now: swap targets while a swap picks, or the swap a hint shows. */
  private litTrays(): Box[] {
    const S = this.L.seesaws;
    if (this.armed)
      return swapTargets(this.pos, this.armed.seesaw, this.armed.side).map(
        (m) => S[m.into].trays[m.intoSide].strip,
      );
    if (this.hint?.kind === 'swap')
      return [
        S[this.hint.from].trays[this.hint.side].strip,
        S[this.hint.into].trays[this.hint.intoSide].strip,
      ];
    return [];
  }

  private draw() {
    this.drawBar();
    this.drawNote();
    const targets = this.armed ? swapTargets(this.pos, this.armed.seesaw, this.armed.side) : [];
    const frames: Container[] = [];
    this.L.seesaws.forEach((place, s) => {
      const art = seesawArt(place.arm, place.trays[0].strip.y + 20 - place.pivot.y);
      art.position.set(place.pivot.x, place.pivot.y);
      frames.push(art);
      ([0, 1] as const).forEach((side) => {
        const tray = this.pos.seesaws[s][side];
        const spot = place.trays[side];
        const armed = this.armed?.seesaw === s && this.armed.side === side;
        const lit =
          targets.some((m) => m.into === s && m.intoSide === side) ||
          (this.hint?.kind === 'swap' &&
            ((this.hint.from === s && this.hint.side === side) ||
              (this.hint.into === s && this.hint.intoSide === side)));
        position(
          this.trays[s][side].strip,
          spot.strip,
          trayArt(spot.strip.w, spot.strip.h, armed),
          ...(lit ? [ring(spot.strip)] : []),
        );
        const shown = piles(tray);
        this.trays[s][side].piles.forEach((c, i) => {
          const b = spot.piles[i];
          const pile = b ? shown[i] : undefined;
          c.node.visible = pile !== undefined;
          if (pile === undefined || !b) return;
          const mark =
            (this.hint?.kind === 'same' && this.hint.seesaw === s && this.hint.pile === pile) || armed;
          position(c, b, ...this.pileArt(b, pile, pileCount(tray, pile)), ...(mark ? [ring(b)] : []));
        });
      });
      const by = shareBy(this.pos.seesaws[s]);
      const sw = by ? swatch.green : swatch.white;
      const text = label(
        by ? `Share in ${by}` : 'Share',
        place.share.w < 120 ? 20 : 24,
        by ? ink : swatch.white.line,
      );
      const mark = this.hint?.kind === 'share' && this.hint.seesaw === s;
      position(
        this.shares[s],
        place.share,
        finish({ w: place.share.w, h: place.share.h, corner: 16 }, sw),
        text,
        ...(mark ? [ring(place.share)] : []),
      );
      if (this.puts[s]) {
        const ready = putMoves(this.pos, s, this.opts).length > 0;
        const d = place.double;
        const small = d.w < 120;
        const color = ready ? ink : swatch.white.line;
        const icon = putArt(color);
        icon.scale.set(small ? 0.8 : 1);
        icon.y = -d.h * 0.19;
        const word = label('Same on both', small ? 17 : 20, color);
        word.y = d.h * 0.22;
        const lit = (this.hint?.kind === 'put' && this.hint.seesaw === s) || this.row === s;
        position(
          this.puts[s],
          d,
          finish({ w: d.w, h: d.h, corner: 16 }, ready ? swatch.orange : swatch.white),
          icon,
          word,
          ...(lit ? [ring(d)] : []),
        );
      }
      if (this.doubles[s]) {
        const ready = doubleMove(this.pos, s, this.opts) !== null;
        const d = place.double;
        const small = d.w < 120;
        const times = label('×2', small ? 24 : 30, ready ? ink : swatch.white.line);
        const word = label('Double', small ? 18 : 22, ready ? ink : swatch.white.line);
        times.y = -d.h * 0.17;
        word.y = d.h * 0.2;
        const lit = this.hint?.kind === 'double' && this.hint.seesaw === s;
        position(
          this.doubles[s],
          d,
          finish({ w: d.w, h: d.h, corner: 16 }, ready ? swatch.orange : swatch.white),
          times,
          word,
          ...(lit ? [ring(d)] : []),
        );
      }
    });
    replace(this.frames, ...frames);
    this.drawRow();
    this.drawEdges();
    const after = this.afterDraw;
    this.afterDraw = null;
    after?.();
    this.buttons.forEach((c, i) => {
      const b = this.L.buttons[i];
      const off = (i < 2 && !this.history.length) || this.done;
      c.node.alpha = off ? 0.55 : 1;
      const mark = i === 0 && this.hint?.kind === 'back';
      position(
        c,
        b,
        finish({ w: b.w, h: b.h, corner: 17 }, [swatch.brown, swatch.white, swatch.yellow][i]),
        label(BUTTONS[i], 25),
        ...(mark ? [ring(b)] : []),
      );
    });
  }

  /** Level 7's row of number tiles over the open seesaw, on a paper strip, with a clear cover that closes it. */
  private drawRow() {
    const s = this.row;
    this.rowLayer.visible = s !== null;
    if (s === null) return;
    const view = this.ctx.view;
    const cover: Box = { x: view.w / 2, y: view.h / 2 + this.slid, w: view.w, h: view.h };
    position(
      this.rowCover,
      cover,
      new Graphics().rect(-cover.w / 2, -cover.h / 2, cover.w, cover.h).fill({ color: ink, alpha: 0.12 }),
    );
    const tiles = this.L.seesaws[s].tiles;
    const room = putMoves(this.pos, s, this.opts).length;
    const lit = this.hint?.kind === 'put' && this.hint.seesaw === s ? this.hint.n : 0;
    const x0 = tiles[0].x - tiles[0].w / 2 - 8;
    const x1 = tiles[8].x + tiles[8].w / 2 + 8;
    const t0 = tiles[0];
    // The paper strip under the tiles, in the cover's own units (the cover is centered on the view).
    const strip = new Graphics()
      .roundRect(x0 - cover.x, t0.y - t0.h / 2 - 8 - cover.y, x1 - x0, t0.h + 16, 18)
      .fill(swatch.white.light)
      .stroke({ width: 3, color: wood.line });
    this.rowCover.face.addChild(strip);
    this.tiles.forEach((c, i) => {
      const b = tiles[i];
      const n = i + 1;
      const ready = n <= room;
      const numeral = label(String(n), b.h < 70 ? 26 : 30, ready ? ink : swatch.white.line);
      numeral.y = -b.h * 0.14;
      position(
        c,
        b,
        slab(b, ready ? cream : swatch.white.light, ready ? wood.line : swatch.white.line),
        numeral,
        tileDots(n, b, ready ? swatch.orange.line : swatch.white.line),
        ...(n === lit ? [ring(b)] : []),
      );
    });
  }

  private pileArt(b: Box, pile: Pile, count: number): Container[] {
    const face = slab(b, cream, wood.line);
    const art = pile === 'blocks' ? blockArt() : boxArt(pile);
    const size = pile === 'blocks' ? 60 : 100;
    const compact = b.w < 120;
    const scale = Math.min((b.h - 16) / size, compact ? 0.44 : 0.62);
    art.scale.set(scale);
    art.position.set(b.w * (compact ? 0.22 : 0.18), (size * scale) / 2);
    const n = label(`${count} ×`, compact ? 22 : 28, ink);
    n.position.set(-b.w * (compact ? 0.24 : 0.2), 0);
    const out: Container[] = [face, art, n];
    if (pile !== 'blocks' && this.pos.found[pile]) {
      const tag = tagArt(this.case.weights[pile]);
      tag.scale.set(compact ? 0.68 : 0.8);
      tag.position.set(b.w / 2 - (compact ? 14 : 16), -b.h / 2 + 2);
      out.push(tag);
    }
    return out;
  }

  private drawBar() {
    const b = this.L.bar;
    const places = barPlaces(b, this.case.weights.length);
    const moves = label(`Moves ${this.history.length}`, 28, ink);
    moves.position.set(places.moves, 0);
    const tags = this.case.weights.flatMap((w, letter) => {
      const x = places.tags[letter];
      const icon = boxArt(letter);
      icon.scale.set(0.42);
      icon.position.set(x - 26, 20);
      const tag = tagArt(this.pos.found[letter] ? w : null);
      tag.position.set(x + 30, -26);
      return [icon, tag];
    });
    this.bar.position.set(b.x, b.y);
    replace(this.bar, slab(b, swatch.white.light, swatch.teal.line), moves, ...tags);
  }

  private drawNote() {
    const b = this.L.note;
    const t = label(this.noteText, 24, ink, '500');
    t.style.wordWrap = true;
    t.style.wordWrapWidth = b.w - 24;
    if (t.height > b.h - 12) t.scale.set((b.h - 12) / t.height);
    this.note.position.set(b.x, b.y);
    replace(this.note, slab(b, swatch.white.light, swatch.teal.line), t);
  }

  // The ghost finger and guided first play: the first move of a shortest finish, one tap at a time.

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.done) return null;
    const hint = this.hintHere();
    if (!hint) return null;
    if (hint.kind === 'back') return this.tap(this.buttons[0].node);
    // An open row the hint does not use closes first.
    if (this.row !== null && !(hint.kind === 'put' && hint.seesaw === this.row))
      return {
        tap: { on: this.rowCover.node, x: this.ctx.view.w - 60, y: this.ctx.view.h / 2 },
        pause: 0.35,
      };
    if (hint.kind === 'share') return this.tap(this.shares[hint.seesaw].node);
    if (hint.kind === 'double') return this.tap(this.doubles[hint.seesaw].node);
    if (hint.kind === 'put') {
      if (this.row === hint.seesaw) {
        const t = this.tiles[hint.n - 1].node;
        return { tap: { on: t, x: t.x, y: t.y + this.rowLayer.y }, pause: 0.35 };
      }
      return this.tap(this.puts[hint.seesaw].node);
    }
    if (hint.kind === 'same') {
      const i = piles(this.pos.seesaws[hint.seesaw][0]).indexOf(hint.pile);
      return this.tap(this.trays[hint.seesaw][0].piles[i].node);
    }
    const armedRight = this.armed?.seesaw === hint.from && this.armed.side === hint.side;
    if (this.armed && !armedRight) return this.tap(this.trays[this.armed.seesaw][this.armed.side].strip.node);
    return this.tap(
      armedRight
        ? this.trays[hint.into][hint.intoSide].strip.node
        : this.trays[hint.from][hint.side].strip.node,
    );
  }

  private tap(node: Container): TouchIntent {
    if (node.parent === this.board && this.L.slide) {
      // On a sliding board the ghost brings the control into view first.
      const w = this.L.slide;
      const y = node.y - this.slid;
      if (y < w.top + 40 || y > w.bottom - 40) this.slideTo(node.y - (w.top + w.bottom) / 2, true);
    }
    return { tap: { on: node, x: node.x, y: node.y + this.board.y }, pause: 0.35 };
  }

  private readonly cancelFinger = (e: PointerEvent) => {
    if (e.pointerId === this.finger?.id) this.finger = null;
  };
  private readonly dropFinger = () => {
    this.finger = null;
  };

  destroy() {
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new Round(ctx);
