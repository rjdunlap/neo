import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { summerMark, windFlagArt } from './wind-art';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  arrow,
  boatArt,
  cardArt,
  checkArt,
  drawIsland,
  fogArt,
  friendArt,
  patchCardArt,
  SAND,
  SAND_LINE,
  SEA,
  SEA_DARK,
  WALL,
  WALL_LINE,
} from './art';
import {
  BEACH_NAME,
  blind,
  beachesFor,
  boatsFor,
  CARDS,
  cellAt,
  contradictedBy,
  confusedBy,
  decidingPair,
  fits,
  patchRound,
  landings,
  planCase,
  planReturns,
  PatchTurn,
  shownSea,
  traceShown,
  cellCentre,
  dcPlan,
  besideIsland,
  DIR_WORD,
  drift,
  driftLayout,
  FRIEND,
  isLand,
  nextStep,
  predict,
  predictRound,
  sendRound,
  sideOf,
  sideways,
  turnWind,
  tally,
  traceAhead,
  Turn,
  type Beach,
  type Box,
  type Cell,
  type Drift,
  type DriftLayout,
  type PatchCase,
  type Plan,
  type PlanCase,
  type Return,
  type Request,
  type Sea,
} from './logic';

/** Each level's authored first round leads its first round of a session, and every demonstration. */
const authoredShown = new Set<number>();
/** The real-science line is said once a session, after the first finish. */
let realSaid = false;
let planRealSaid = false;
let windRealSaid = false;
/** Level 3's line about real currents changing is said once a session, after its replay. */
let limitsSaid = false;

/** Seconds a card takes to cross one cell. */
const STEP = 0.35;
/** Seconds a free trace stays before it fades. */
const TRACE_HOLD = 2;
const BOAT_COLORS = [swatch.red, swatch.blue, swatch.green] as const;

interface Boat {
  col: number;
  node: Container;
  flag?: Container;
  raised?: Graphics;
}

interface Friend {
  beach: Beach;
  node: Container;
  art: Container;
  /** The empty-hand bubble of the friend asking at level 2. */
  ask: Graphics;
  found: number;
}

class DriftCards implements Game {
  readonly plan: Plan;
  readonly level: number;
  finished = false;
  busy = false;
  /** Level 2: the friend's ask is shown but not spoken yet (it waits behind "Found by …", U7 R4). */
  private unasked = false;
  index = 0;
  turns: Turn[] = [];
  /** Misses and hints from before a Start again. */
  private banked = { misses: 0, hints: 0 };
  /** Level 1: has she seen a card drift on this sea yet? The first card of a round is a free guess. */
  seenDrift = false;
  sea: Sea;
  private readonly summerSea: Sea | null;
  season: 'summer' | 'turning' | 'winter' | null = null;
  readonly windFlag = new Container();
  private readonly flagArt: ReturnType<typeof windFlagArt> | null;
  readonly summerCards: { node: Container; beach: Beach; slot: number }[] = [];
  private windTime = 0;
  readonly requests: Request[] = [];
  /** Level 3: the case (its true sea stays inside it), the patch card in the fog, and the fogged cells while none is. */
  readonly pc: PatchCase | null = null;
  private readonly planningCase: PlanCase | null = null;
  readonly raisedCols: number[] = [];
  private readonly dropArt = checkArt(true);
  private readonly tickArt = checkArt();
  private planHintCol: number | null = null;
  option: number | null = null;
  fog: Cell[] = [];
  /** The boats' columns: the plan's, or level 3's return columns. */
  readonly boatCols: readonly number[];
  readonly patchCards: Container[] = [];
  readonly checkBtn = new Container();
  /** Level 3's Show me: a dimmed wrong card, or Check glowing when the patch in the fog already fits. */
  dimmed = -1;
  checkGlow = false;
  private readonly fogG = new Container();
  private ridingCard: Container | null = null;
  private readonly returnCards: { node: Container; beach: Beach; k: number }[] = [];
  private demoOpt = 0;
  /** Level 5: has this round's "the island split the current" line been said? */
  private splitSaid = false;

  private readonly bg = new Graphics();
  private readonly seaG = new Graphics();
  private readonly shimmer = new Graphics();
  private readonly traceG = new Graphics();
  private readonly glowG = new Graphics();
  readonly seaHit = new Container();
  readonly boats: Boat[] = [];
  readonly plates = new Map<Beach, Container>();
  readonly friends = new Map<Beach, Friend>();
  private readonly cardLayer = new Container();
  private held: Container | null = null;
  private trace: { cells: Cell[]; t: number; hold: boolean } | null = null;
  private tracing: { id: number; key: string } | null = null;
  private view: View;
  L: DriftLayout;
  private clock = 0;
  private demoStep = -1;
  private demoTraced = new Set<number>();
  private readonly demoPlanRoutes = new Set<string>();
  askForHint?: () => void;
  hintLabel = 'Show me';

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = dcPlan(ctx.level);
    this.level = this.plan.level;
    const authored = !!ctx.demo || !authoredShown.has(this.level);
    if (!ctx.demo) authoredShown.add(this.level);
    if (this.plan.planning) {
      this.planningCase = planCase(ctx.rng, authored, this.plan);
      this.pc = { ...this.planningCase, returns: [] };
      this.turns.push(new PatchTurn());
    } else if (this.plan.mode === 'patch') this.pc = patchRound(ctx.rng, authored);
    this.boatCols = this.planningCase?.boats ?? this.pc?.returns.map((r) => r.col) ?? this.plan.boats;
    if (this.pc) {
      const shown = shownSea(this.pc, null);
      this.sea = shown.sea;
      this.fog = shown.fog;
      this.turns.push(new PatchTurn());
    } else if (this.plan.mode === 'predict') {
      this.sea = predictRound(ctx.rng, authored, this.level);
      for (let i = 0; i < CARDS; i++) this.turns.push(new Turn());
    } else {
      this.requests.push(...sendRound(ctx.rng, authored));
      this.sea = this.requests[0].sea;
      for (let i = 0; i < this.requests.length; i++) this.turns.push(new Turn());
    }
    this.summerSea = this.plan.wind ? this.sea : null;
    this.flagArt = this.summerSea ? windFlagArt() : null;
    if (this.flagArt) {
      this.windFlag.addChild(this.flagArt.art);
      onTap(this.windFlag, () => void this.changeWind());
      this.windFlag.eventMode = 'none';
    }
    // Level 5's island target depends on where this round's island is.
    this.L = this.layoutFor(ctx.view);
    if (!this.summerSea) this.askForHint = () => this.hint();
    for (const g of [this.bg, this.seaG, this.shimmer, this.traceG, this.glowG]) g.eventMode = 'none';
    this.cardLayer.eventMode = 'none';
    this.fogG.eventMode = 'none';
    ctx.stage.addChild(this.bg, this.seaG, this.shimmer, this.fogG, this.seaHit);

    // The sea traces two cells ahead wherever she touches it; never counted.
    this.seaHit.eventMode = 'static';
    this.seaHit.on('pointerdown', this.onSeaDown);
    this.seaHit.on('globalpointermove', this.onSeaMove);
    this.seaHit.on('pointerup', this.onSeaUp);
    this.seaHit.on('pointerupoutside', this.onSeaUp);
    this.ctx.listen(window, 'pointerup', this.onSeaUp);
    this.ctx.listen(window, 'pointercancel', this.onSeaUp, true);

    // Level 5's island is a place a card can wash up, so it is a plate too; added after the sea, it wins over a trace.
    for (const beach of [...beachesFor(this.plan.split), ...(this.sea.land ? (['I'] as const) : [])]) {
      // The plate draws its own sand, so a touch-down press shows on it.
      const plate = new Container();
      plate.addChild(new Graphics());
      this.plates.set(beach, plate);
      ctx.stage.addChild(plate);
      if (this.plan.mode === 'predict') onTap(plate, () => this.pickBeach(beach));
      const node = new Container();
      const art = friendArt(beach);
      const ask = new Graphics();
      ask.visible = false;
      node.addChild(ask, art);
      node.eventMode = 'none';
      this.friends.set(beach, { beach, node, art, ask, found: 0 });
    }
    this.boatCols.forEach((col, i) => {
      const node = new Container();
      node.addChild(boatArt(BOAT_COLORS[i % BOAT_COLORS.length]));
      const boat: Boat = { col, node };
      if (this.pc) {
        const flag = cardArt(i + 1, 0.7);
        flag.position.set(-30, -48);
        node.addChild(flag);
        boat.flag = flag;
        if (this.planningCase) {
          const ring = new Graphics()
            .roundRect(-50, -16, 40, 32, 8)
            .stroke({ color: swatch.orange.line, width: 3 });
          ring.position.set(0, -66);
          node.addChild(ring);
          boat.raised = ring;
          onTap(node, () => this.raiseCard(col));
        }
      }
      ctx.stage.addChild(node);
      if (this.plan.mode === 'send') onTap(node, () => this.pickBoat(col));
      this.boats.push(boat);
    });
    for (const f of this.friends.values()) ctx.stage.addChild(f.node);
    if (this.pc) {
      for (const ret of this.pc.returns) this.fileReturn(ret, cardArt(this.cardNumber(ret.col)));
      this.pc.options.forEach((o, i) => {
        const card = patchCardArt(o, this.planningCase ? this.patchName(i) : undefined);
        onTap(card, () => this.layPatch(i));
        this.patchCards.push(card);
        ctx.stage.addChild(card);
      });
      this.checkBtn.addChild(this.tickArt);
      if (this.planningCase) this.checkBtn.addChild(this.dropArt);
      onTap(this.checkBtn, () => this.check());
      ctx.stage.addChild(this.checkBtn);
    }
    ctx.stage.addChild(this.traceG, this.glowG, this.cardLayer);
    if (this.flagArt) ctx.stage.addChild(this.windFlag);
    this.layoutAll();
  }

  get restartLabel() {
    return this.summerSea && !this.busy ? 'Start again' : undefined;
  }

  get planning() {
    return this.planningCase !== null && this.index === 0;
  }

  get misses() {
    return this.banked.misses + tally(this.turns).misses;
  }

  get hints() {
    return this.banked.hints + tally(this.turns).hints;
  }

  get turn(): Turn | undefined {
    return this.turns[this.index];
  }

  get request(): Request | undefined {
    return this.requests[this.index];
  }

  private layoutFor(v: View): DriftLayout {
    // The layout fits every view the island has; at an untried shape, the iPad's layout is the fallback.
    return (
      driftLayout(v, this.level, this.boatCols, this.sea.land) ??
      driftLayout({ w: 1024, h: 768, scale: 1 }, this.level, this.boatCols, this.sea.land)!
    );
  }

  start() {
    if (this.summerSea) void this.showSummer();
    else if (this.planning) void this.ctx.instruct(this.level === 7 ? 'drift7.instruct' : 'drift4.instruct');
    else if (this.pc) void this.ctx.instruct('drift.instruct.3');
    else if (this.plan.mode === 'predict') {
      this.instructPredict();
      this.holdCard();
    } else this.askFriend();
  }

  private instructPredict() {
    if (this.sea.land) void this.ctx.instruct('drift5.instruct', { friend: FRIEND.I });
    else void this.ctx.instruct('drift.instruct.1');
  }

  // The free trace ----------------------------------------------------------------------------------

  private readonly onSeaDown = (e: FederatedPointerEvent) => {
    if (this.finished || this.season === 'turning' || this.tracing || palmOnGlass()) return;
    const p = this.ctx.stage.toLocal(e.global);
    const cell = cellAt(this.L, this.plan, p.x, p.y);
    this.tracing = { id: e.pointerId, key: `${cell.r},${cell.c}` };
    this.showTrace(this.traceFrom(cell));
    sfx.tick();
  };

  private readonly onSeaMove = (e: FederatedPointerEvent) => {
    const t = this.tracing;
    if (!t || e.pointerId !== t.id) return;
    const p = this.ctx.stage.toLocal(e.global);
    const g = this.L.grid;
    if (p.x < g.x || p.y < g.y || p.x > g.x + g.w || p.y > g.y + g.h) return;
    const cell = cellAt(this.L, this.plan, p.x, p.y);
    const key = `${cell.r},${cell.c}`;
    if (key === t.key) return;
    t.key = key;
    this.showTrace(this.traceFrom(cell));
  };

  private readonly onSeaUp = (e: { pointerId: number }) => {
    if (this.tracing && e.pointerId === this.tracing.id) this.tracing = null;
  };

  /** The free trace from a touched cell; in the fog it shows nothing and it stops at the fog's edge. */
  private traceFrom(cell: Cell): Cell[] {
    return this.pc ? traceShown({ sea: this.sea, fog: this.fog }, cell) : traceAhead(this.sea, cell);
  }

  private showTrace(cells: Cell[], hold = false) {
    // A held trace (the hint's whole drift) stays until the card moves; a free one does not replace it.
    if (this.trace?.hold && !hold) return;
    if (!cells.length) return void this.clearTrace();
    this.trace = { cells, t: 0, hold };
    this.drawTrace();
  }

  private clearTrace() {
    this.trace = null;
    this.traceG.clear();
  }

  private drawTrace() {
    const g = this.traceG.clear();
    const tr = this.trace;
    if (!tr) return;
    const pts = tr.cells.map((c) => cellCentre(this.L, c));
    const last = tr.cells[tr.cells.length - 1];
    const end = this.exitPoint(last);
    if (end && tr.hold) pts.push(end);
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i],
        b = pts[i + 1];
      const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 16));
      for (let k = 0; k < n; k++) g.circle(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, 6);
    }
    g.fill({ color: swatch.orange.fill });
    g.circle(pts[0].x, pts[0].y, 12).fill(swatch.orange.fill).stroke({ color: swatch.orange.line, width: 3 });
    const tip = pts[pts.length - 1];
    g.circle(tip.x, tip.y, 9).fill(swatch.orange.line);
  }

  /** Where a drift ending at `cell` leaves the sea (or reaches the island's shore), if that cell's current leaves it. */
  private exitPoint(cell: Cell): { x: number; y: number } | null {
    const d = this.sea.cells[cell.r][cell.c];
    const c = cellCentre(this.L, cell);
    const h = this.L.cell * 0.75;
    const ahead = nextStep(this.sea, cell);
    if (!ahead.next && this.sea.land) {
      const raw =
        d === 'e'
          ? { r: cell.r, c: cell.c + 1 }
          : d === 'w'
            ? { r: cell.r, c: cell.c - 1 }
            : { r: cell.r + 1, c: cell.c };
      if (isLand(this.sea, raw)) {
        const q = this.L.cell * 0.35;
        return { x: c.x + (d === 'e' ? q : d === 'w' ? -q : 0), y: c.y + (d === 's' ? q : 0) };
      }
    }
    if (d === 'e' && cell.c === this.plan.cols - 1) return { x: c.x + h, y: c.y };
    if (d === 'w' && cell.c === 0) return { x: c.x - h, y: c.y };
    if (d === 's' && cell.r === this.plan.rows - 1) return { x: c.x, y: c.y + h };
    return null;
  }

  // Level 6: watch summer, then turn the wind ---------------------------------------------------------

  private async showSummer() {
    this.season = 'summer';
    this.askForHint = undefined;
    this.busy = true;
    this.sea = this.summerSea!;
    this.windTime = 0;
    this.drawWind();
    this.drawSea();
    await this.ctx.instruct('drift6.summer');
    for (const [i, col] of this.boatCols.entries()) {
      const d = drift(this.sea, col);
      const slot = this.summerCards.filter((entry) => entry.beach === d.beach).length;
      const card = cardArt(i + 1);
      if (!(await this.ride(card, col, d, slot))) return;
      card.destroy({ children: true });
      const node = summerMark(i + 1);
      node.position.copyFrom(this.summerCardPoint(d.beach, slot));
      this.cardLayer.addChild(node);
      this.summerCards.push({ node, beach: d.beach, slot });
      this.wobble(this.friends.get(d.beach)!.art);
      await this.ctx.say('drift.landed', { friend: FRIEND[d.beach], beach: BEACH_NAME[d.beach] });
    }
    if (!this.ctx.alive) return;
    this.busy = false;
    this.windFlag.eventMode = 'static';
    void this.ctx.instruct('drift6.flag');
  }

  private summerCardPoint(beach: Beach, slot: number) {
    const b = this.placeBox(beach);
    if (beach === 'W' || beach === 'E') {
      return { x: b.x + b.w / 2 - 24 + slot * 46, y: b.y + b.h / 2 - 103 };
    }
    return { x: b.x + 30, y: b.y + 28 + slot * 45 };
  }

  private async changeWind() {
    if (this.busy || this.season !== 'summer') return;
    this.busy = true;
    this.season = 'turning';
    this.press(this.windFlag);
    this.windFlag.eventMode = 'none';
    this.tracing = null;
    this.clearTrace();
    sfx.whoosh();
    const columns = this.plan.cols;
    const total = 0.4 + (columns - 1) * 0.08;
    const game = this;
    await this.ctx.tw.to(
      {
        get time() {
          return 0;
        },
        set time(t: number) {
          const column = Math.min(columns - 1, Math.floor(t / 0.08));
          if (!game.windTime || column > Math.floor(game.windTime / 0.08)) {
            sfx.marimba(2 + column, 0.2);
          }
          game.windTime = t;
          game.drawWind();
          game.drawSea();
        },
      },
      { time: total },
      { duration: total, ease: ease.linear },
    );
    if (!this.ctx.alive) return;
    this.sea = turnWind(this.sea);
    this.season = 'winter';
    this.askForHint = () => this.hint();
    this.seenDrift = false;
    this.drawWind();
    this.drawSea();
    void this.ctx.instruct('drift6.instruct');
    this.holdCard();
    this.busy = false;
  }

  private flagInWest() {
    return this.L.windFlag!.x < this.L.grid.x;
  }

  private drawWind() {
    const flag = this.flagArt!;
    const progress = this.season === 'winter' ? 1 : Math.min(1, this.windTime / 0.6);
    const winter = progress >= 0.5;
    flag.pennant.scale.x = Math.cos(Math.PI * progress);
    flag.summer.visible = !winter;
    flag.winter.visible = winter;
  }

  private windFeedback(d: Drift) {
    const summer = this.summerCards[this.index];
    if (summer.beach !== d.beach) return 'drift6.moved';
    return sideways(this.sea, d) ? 'drift6.same.2' : 'drift6.same';
  }

  // Level 1: where will it wash up? -------------------------------------------------------------------

  private boatOf(col: number): Boat {
    return this.boats.find((b) => b.col === col)!;
  }

  private holdCard() {
    if (this.finished) return;
    const boat = this.plan.mode === 'predict' ? this.boats[this.index] : null;
    if (!boat) return;
    const card = cardArt(this.index + 1);
    card.position.set(boat.node.x - 40, boat.node.y - 66);
    card.scale.set(0);
    this.cardLayer.addChild(card);
    this.held = card;
    void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
  }

  private pickBeach(beach: Beach) {
    const turn = this.turn;
    if (this.finished || this.busy || !turn || (this.summerSea && this.season !== 'winter')) return;
    const plate = this.plates.get(beach)!;
    this.press(plate);
    const col = this.plan.boats[this.index];
    const right = predict(this.sea, col, beach);
    const free = !this.seenDrift;
    const out = turn.choose(right, free);
    if (right || free) {
      void this.dropAndDrift(col, right ? 'right' : 'first');
      return;
    }
    // A counted wrong: the card stays; the first two cells from the boat light up.
    sfx.boing();
    this.wobble(this.friends.get(beach)!.art);
    const cells = traceAhead(this.sea, { r: 0, c: col }, 1);
    const dirs = cells.map((c) => DIR_WORD[this.sea.cells[c.r][c.c]]);
    this.showTrace(cells);
    if (this.summerCards[this.index]?.beach === beach) void this.ctx.say('drift6.wrong');
    else void this.ctx.say('drift.wrong.1', { dir: dirs[0], dir2: dirs[1] ?? dirs[0] });
    if (out.glow) this.drawGlow();
  }

  /** The card drops from its boat and rides the currents to whoever finds it. */
  private async dropAndDrift(col: number, why: 'right' | 'first' | 'wrong') {
    this.busy = true;
    this.clearTrace();
    this.drawGlow();
    const d = drift(this.sea, col);
    const boat = this.boatOf(col);
    const tw = this.ctx.tw;
    const card = this.held ?? cardArt(this.index + 1);
    this.held = null;
    const f = this.friends.get(d.beach)!;
    if (!(await this.ride(card, col, d, f.found))) return;
    this.wobble(f.art);
    this.seenDrift = true;
    if (why === 'wrong') {
      // Whoever found it waves it back to the boat; the request stays.
      const req = this.request!;
      await this.ctx.say('drift.wrong.2', { friend2: FRIEND[d.beach], friend: FRIEND[req.ask] });
      await tw.to(
        card,
        { x: boat.node.x - 40, y: boat.node.y - 66, alpha: 0 },
        { duration: 0.6, ease: ease.inOutSine },
      );
      if (this.finished) return;
      card.destroy({ children: true });
      this.busy = false;
      this.drawGlow();
      return;
    }
    if (this.summerSea) this.returnCards.push({ node: card, beach: d.beach, k: f.found });
    f.found++;
    // "Found by …" never holds the next card or sea (U7 R4): it starts, the next card is held or the next sea shown
    // at once, and at level 2 the friend's ask is spoken when it ends. On the last card it is heard out, because
    // the closing line would cut it. The free first drop's line is a result with what to do next time, so it holds.
    let landed: Promise<unknown> | undefined;
    // Level 5: the first coast card that went round the island says so, once a round, after its own line.
    const split = !!this.sea.land && !this.splitSaid && d.beach !== 'I' && besideIsland(this.sea, d);
    if (split) this.splitSaid = true;
    const thenSplit = (p: Promise<unknown>) =>
      split
        ? p.then(() => (this.finished ? undefined : this.ctx.say('drift5.round', { side: sideOf(d.beach) })))
        : p;
    if (this.summerSea) {
      if (why === 'first') await this.ctx.say('drift.first');
      landed = this.ctx.say(this.windFeedback(d));
      if (this.index + 1 >= this.turns.length) await landed;
    } else if (why === 'first') await thenSplit(this.ctx.say('drift.first'));
    else {
      landed = thenSplit(
        d.beach === 'I'
          ? this.ctx.say('drift5.shore', { friend: FRIEND.I })
          : this.ctx.say('drift.landed', { friend: FRIEND[d.beach], beach: BEACH_NAME[d.beach] }),
      );
      if (this.index + 1 >= this.turns.length) await landed;
    }
    if (this.finished) return;
    this.index++;
    if (this.index >= this.turns.length) return void this.end();
    if (this.plan.mode === 'predict') this.holdCard();
    else this.nextSea(landed);
    this.busy = false;
    this.drawGlow();
  }

  // Level 2: send it to a friend ----------------------------------------------------------------------

  private askFriend(after?: Promise<unknown>) {
    const req = this.request;
    if (!req || this.finished) return;
    for (const f of this.friends.values()) f.ask.visible = f.beach === req.ask;
    this.drawAsk();
    if (!after) return this.sayAsk();
    // The ask is on the sand already; its line waits for the one before it, or for her first pick.
    this.unasked = true;
    void after.then(() => {
      if (this.unasked) this.sayAsk();
    });
  }

  private sayAsk() {
    const req = this.request;
    this.unasked = false;
    if (!req || this.finished) return;
    void this.ctx.instruct('drift.instruct.2', { friend: FRIEND[req.ask] });
  }

  /** The guide was tapped while the ask waits: say this friend's ask, not the last one's. */
  sayWaitingAsk() {
    if (!this.unasked || this.finished) return false;
    this.sayAsk();
    return true;
  }

  private nextSea(after?: Promise<unknown>) {
    const req = this.request;
    if (!req) return;
    this.sea = req.sea;
    this.demoStep = -1;
    this.clearTrace();
    this.drawSea();
    this.askFriend(after);
  }

  private pickBoat(col: number) {
    const turn = this.turn;
    const req = this.request;
    if (this.finished || this.busy || !turn || !req) return;
    if (this.unasked) this.sayAsk();
    this.press(this.boatOf(col).node);
    const right = boatsFor(this.sea, this.plan.boats, req.ask).includes(col);
    turn.choose(right);
    if (!right) sfx.boing();
    else sfx.pop(6);
    void this.dropAndDrift(col, right ? 'right' : 'wrong');
  }

  // Help --------------------------------------------------------------------------------------------

  /** Show me: level 1 traces the whole drift from the boat; level 2 glows a right boat. One hint per card or request. */
  private hint() {
    const turn = this.turn;
    if (this.finished || this.busy || !turn || (this.summerSea && this.season !== 'winter')) return;
    turn.ask();
    if (this.planning) return this.planHint();
    if (this.pc) return this.patchHint();
    if (this.plan.mode === 'predict') {
      const d = drift(this.sea, this.plan.boats[this.index]);
      this.showTrace(d.path, true);
      void this.ctx.say('drift.hint.1');
    } else {
      this.drawGlow(true);
      void this.ctx.say('drift.hint.2');
    }
  }

  /** The glow: the right beach (level 1) or a right boat (level 2), after two misses or on Show me. */
  private drawGlow(asked = false) {
    const g = this.glowG.clear();
    const turn = this.turn;
    if (this.finished || !turn || turn.done) return;
    if (this.planningCase && this.planning) {
      const cols = turn.glow ? decidingPair(this.planningCase) : [this.planHintCol];
      for (const [i, b] of this.L.boats.entries()) {
        if (!cols.includes(this.boatCols[i])) continue;
        g.roundRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8, 22).stroke({
          color: swatch.orange.line,
          width: 10,
        });
      }
      return;
    }
    if (this.pc) {
      // The right patch card after two contradicted patches; Check when Show me finds the patch in the fog already fits.
      const boxes = [
        ...(turn.glow ? [this.L.cards[this.pc.answer]] : []),
        ...(this.checkGlow && this.L.check ? [this.L.check] : []),
      ];
      for (const b of boxes)
        g.roundRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 24).stroke({
          color: swatch.orange.line,
          width: 10,
        });
      return;
    }
    if (this.plan.mode === 'predict') {
      // An asked hint at level 1 is the traced drift, not a glow.
      if (!turn.glow) return;
      const beach = drift(this.sea, this.plan.boats[this.index]).beach;
      const b = this.placeBox(beach);
      g.roundRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8, 18).stroke({ color: swatch.orange.line, width: 10 });
    } else {
      if (!turn.glow && !turn.hinted && !asked) return;
      const col = boatsFor(this.sea, this.plan.boats, this.request!.ask)[0];
      const b = this.L.boats[this.plan.boats.indexOf(col)];
      g.roundRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8, 22).stroke({ color: swatch.orange.line, width: 10 });
    }
  }

  restart() {
    if (this.finished || this.busy) return;
    this.tracing = null;
    this.clearTrace();
    if (this.pc) {
      // The same case with the fog back. Keep ruled-out choices and their progress toward each glow.
      for (const turn of this.turns) turn.done = false;
      if (this.planningCase) {
        this.index = 0;
        this.pc.returns = [];
        this.raisedCols.length = 0;
        this.planHintCol = null;
        for (const rc of this.returnCards) rc.node.destroy();
        this.returnCards.length = 0;
        for (const friend of this.friends.values()) friend.found = 0;
        this.drawRaised();
      }
      this.dimmed = -1;
      this.checkGlow = false;
      this.demoOpt = 0;
      this.demoPlanRoutes.clear();
      this.setPatch(null);
      void this.ctx.instruct(
        this.planning && this.level === 7
          ? 'drift7.instruct'
          : this.planning
            ? 'drift4.instruct'
            : 'drift.instruct.3',
      );
    } else if (this.plan.mode === 'predict') {
      // The same sea from its first card; tries already made keep counting.
      this.banked = { misses: this.misses, hints: this.hints };
      this.turns = this.turns.map(() => new Turn());
      this.index = 0;
      this.cardLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
      this.held = null;
      for (const f of this.friends.values()) f.found = 0;
      this.splitSaid = false;
      if (this.summerSea) {
        this.summerCards.length = 0;
        this.returnCards.length = 0;
        this.demoTraced.clear();
        this.windFlag.eventMode = 'none';
        void this.showSummer();
      } else {
        this.holdCard();
        this.instructPredict();
      }
    } else this.askFriend();
    this.drawGlow();
  }

  // Level 4: choose where to drop ---------------------------------------------------------------------

  private patchName(option: number) {
    return 'ABCD'[option];
  }

  private cardNumber(col: number) {
    return this.boatCols.indexOf(col) + 1;
  }

  private fileReturn(ret: Return, node: Container) {
    const k = this.friends.get(ret.beach)!.found++;
    const hand = this.handOf(ret.beach, k);
    node.position.set(hand.x, hand.y);
    node.rotation = -0.15;
    this.returnCards.push({ node, beach: ret.beach, k });
    this.cardLayer.addChild(node);
  }

  private raiseCard(col: number) {
    if (this.finished || this.busy || !this.planning) return;
    const raised = this.raisedCols;
    this.press(this.boatOf(col).node);
    const at = raised.indexOf(col);
    if (at >= 0) raised.splice(at, 1);
    else {
      if (raised.length === 2) raised.shift();
      raised.push(col);
    }
    sfx.pop(4 + raised.length);
    this.drawRaised();
    this.drawPatchCards();
  }

  private drawRaised() {
    for (const boat of this.boats) {
      const raised = this.planning && this.raisedCols.includes(boat.col);
      boat.flag!.y = raised ? -66 : -48;
      boat.raised!.visible = raised;
    }
  }

  private async drop() {
    const pc = this.planningCase!;
    const turn = this.turn as PatchTurn;
    if (this.finished || this.busy || this.raisedCols.length !== 2) return;
    this.press(this.checkBtn);
    const pair = pc.boats.filter((col) => this.raisedCols.includes(col));
    const confused = confusedBy(pc, pair);
    const selection = pair[0] * pc.sea.cols + pair[1];
    const { counted } = turn.check(selection, !confused);
    if (confused) {
      if (counted) sfx.boing();
      await this.comparePatches(pair, confused);
      return;
    }
    this.busy = true;
    this.setPatch(null);
    sfx.pop(7);
    const line = this.ctx.say(this.level === 7 ? 'drift7.drop' : 'drift4.drop');
    for (const ret of planReturns(pc, pair)) {
      const card = cardArt(this.cardNumber(ret.col));
      const slot = this.friends.get(ret.beach)!.found;
      if (!(await this.ride(card, ret.col, drift(pc.sea, ret.col), slot, true))) return;
      this.fileReturn(ret, card);
      this.pc!.returns.push(ret);
    }
    await line;
    this.index++;
    this.raisedCols.length = 0;
    this.demoTraced.clear();
    this.demoOpt = 0;
    this.drawRaised();
    this.setPatch(null);
    this.busy = false;
    void this.ctx.instruct('drift4.read');
  }

  private planHint() {
    const pc = this.planningCase!;
    if (this.raisedCols.length === 2) {
      const pair = pc.boats.filter((col) => this.raisedCols.includes(col));
      const confused = confusedBy(pc, pair);
      if (confused) {
        void this.comparePatches(pair, confused);
        return;
      }
    }
    const [left, right] = decidingPair(pc);
    this.planHintCol = left;
    if (this.level === 7) {
      const distinct = (col: number) =>
        new Set(pc.options.map((_, i) => landings(pc, i)[pc.boats.indexOf(col)])).size;
      if (distinct(right) > distinct(left)) this.planHintCol = right;
    }
    this.drawGlow();
    void this.ctx.say(this.level === 7 ? 'drift7.hint' : 'drift4.hint');
  }

  private async comparePatches(pair: readonly number[], [a, b]: readonly [number, number]) {
    this.busy = true;
    const before = this.option;
    const pc = this.planningCase!;
    if (pair.some((col) => blind(pc, col))) await this.ctx.say('drift4.blind');
    const line = this.ctx.say('drift4.same', { a: this.patchName(a), b: this.patchName(b) });
    for (const option of [a, b]) {
      this.setPatch(option);
      const cards: Container[] = [];
      const usedSlots = new Map<Beach, number>();
      for (const col of pair) {
        const path = drift(this.sea, col);
        const slot = usedSlots.get(path.beach) ?? 0;
        usedSlots.set(path.beach, slot + 1);
        const card = cardArt(this.cardNumber(col));
        cards.push(card);
        if (!(await this.ride(card, col, path, slot))) return;
      }
      await this.ctx.tw.wait(0.45);
      for (const card of cards) card.destroy();
    }
    await line;
    this.setPatch(before);
    this.busy = false;
  }

  // Level 3: find the hidden current -------------------------------------------------------------------

  /** Lay a patch card's arrows into the fog (free; the one before lifts out), or put the fog back with null. */
  private setPatch(option: number | null) {
    const shown = shownSea(this.pc!, option);
    this.option = option;
    this.checkGlow = false;
    this.sea = shown.sea;
    this.fog = shown.fog;
    this.clearTrace();
    this.drawSea();
    this.drawPatchCards();
    this.drawGlow();
  }

  private layPatch(i: number) {
    if (this.finished || this.busy || !this.pc) return;
    this.press(this.patchCards[i]);
    if (this.option === i) return;
    sfx.pop(4 + i);
    this.setPatch(i);
  }

  private async check() {
    if (this.planning) return this.drop();
    const pc = this.pc;
    const turn = this.turn as PatchTurn | undefined;
    if (this.finished || this.busy || !pc || !turn) return;
    this.press(this.checkBtn);
    if (this.option === null) return;
    const option = this.option;
    const against = contradictedBy(pc, option);
    if (!against) {
      turn.check(option, true);
      sfx.pop(7);
      return void this.replayRight();
    }
    const out = turn.check(option, false);
    const ret = pc.returns[against.card - 1];
    if (!out.counted) {
      // A patch already checked: nothing new to learn, so its line again and nothing counted.
      void this.ctx.say('drift.wrong.3', { n: this.cardNumber(ret.col), friend: FRIEND[ret.beach] });
      return;
    }
    // The contradicting card rides her patch to where it would wash up; its real finder shakes their head.
    sfx.boing();
    this.busy = true;
    this.checkGlow = false;
    this.clearTrace();
    this.drawGlow();
    const card = cardArt(this.cardNumber(ret.col));
    if (
      !(await this.ride(
        card,
        ret.col,
        { path: against.path, beach: against.beach },
        this.friends.get(against.beach)!.found,
      ))
    )
      return;
    this.wobble(this.friends.get(ret.beach)!.art);
    await this.ctx.say('drift.wrong.3', { n: this.cardNumber(ret.col), friend: FRIEND[ret.beach] });
    if (this.finished) return;
    await this.ctx.tw.to(card, { alpha: 0 }, { duration: 0.5 });
    card.destroy();
    this.busy = false;
    this.drawGlow();
  }

  /** A right Check: every return rides her patch into its finder's hand. */
  private async replayRight() {
    const pc = this.pc!;
    this.busy = true;
    this.checkGlow = false;
    this.dimmed = -1;
    this.clearTrace();
    this.glowG.clear();
    this.drawPatchCards();
    // Each finder's own card goes back to its boat and rides her arrows into the same hand, so a resize keeps it there.
    for (let i = 0; i < pc.returns.length; i++) {
      const ret = pc.returns[i];
      const rc = this.returnCards[i];
      if (!(await this.ride(rc.node, ret.col, drift(this.sea, ret.col), rc.k))) return;
      this.wobble(this.friends.get(ret.beach)!.art);
    }
    await this.ctx.say('drift.right.3');
    if (this.finished) return;
    if (!limitsSaid) {
      limitsSaid = true;
      await this.ctx.say('drift.limits');
    }
    void this.end();
  }

  /** A card drops from the boat over `col` and rides `d` to the friend on its beach, landing in hand slot `slot`. False if the round ended. */
  private async ride(
    card: Container,
    col: number,
    d: Drift,
    slot: number,
    hideInFog = false,
  ): Promise<boolean> {
    const tw = this.ctx.tw;
    const boat = this.boatOf(col);
    this.ridingCard = card;
    const start = () => ({ x: boat.node.x - 40, y: boat.node.y - 66 });
    const point = (i: number) => () => cellCentre(this.L, d.path[i]);
    const hidden = (i: number) => hideInFog && this.fogged(d.path[i].r, d.path[i].c);
    card.position.set(start().x, start().y);
    this.cardLayer.addChild(card);
    await this.rideLeg(card, start, point(0), 0.4);
    sfx.splash();
    for (let i = 1; i < d.path.length; i++) {
      if (!hidden(i)) sfx.marimba(2 + (i % 8), 0.25);
      await this.rideLeg(card, point(i - 1), point(i), STEP, hidden(i - 1), hidden(i));
    }
    sfx.wave(false);
    void tw.to(card, { rotation: -0.15 }, { duration: 0.5, ease: ease.inOutSine });
    const last = d.path.length - 1;
    const landing = () =>
      this.season === 'summer' ? this.summerCardPoint(d.beach, slot) : this.handOf(d.beach, slot);
    await this.rideLeg(card, point(last), landing, 0.5, hidden(last));
    this.ridingCard = null;
    if (this.finished || !this.ctx.alive) return false;
    sfx.sparkle();
    return true;
  }

  /** Resolve both endpoints from the current layout so a turn of the phone keeps the card on its route. */
  private rideLeg(
    card: Container,
    from: () => { x: number; y: number },
    to: () => { x: number; y: number },
    duration: number,
    hiddenFrom = false,
    hiddenTo = false,
  ) {
    return this.ctx.tw.to(
      {
        get progress() {
          return 0;
        },
        set progress(t: number) {
          const a = from();
          const b = to();
          card.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
          // Fade only on the clear side of the boundary between cell centres.
          if (hiddenFrom && hiddenTo) card.alpha = 0;
          else if (hiddenFrom) card.alpha = Math.max(0, 2 * t - 1);
          else if (hiddenTo) card.alpha = Math.max(0, 1 - 2 * t);
          else card.alpha = 1;
        },
      },
      { progress: 1 },
      { duration, ease: ease.inOutSine },
    );
  }

  private handOf(beach: Beach, slot: number) {
    const f = this.friends.get(beach)!;
    if (this.summerSea) {
      const b = this.placeBox(beach);
      if (beach === 'W' || beach === 'E') {
        return { x: f.node.x + slot * 54 - 27, y: b.y + b.h / 2 - 51 };
      }
      return { x: b.x + b.w - 32, y: b.y + 28 + slot * 45 };
    }
    if (this.planningCase) return { x: f.node.x + slot * 56 - 28, y: f.node.y - 70 };
    return { x: f.node.x + (slot % 3) * 16 - 16, y: f.node.y - 70 - Math.floor(slot / 3) * 10 };
  }

  /** Show me at level 3: name the card that rules out the patch in the fog (tracing its ride), glow Check if it fits, or with none in dim a wrong card and name its card. */
  private patchHint() {
    const pc = this.pc!;
    if (this.option !== null) {
      const against = contradictedBy(pc, this.option);
      if (against) {
        this.showTrace(against.path, true);
        void this.ctx.say('drift.hint.3', { n: this.cardNumber(pc.returns[against.card - 1].col) });
      } else {
        this.checkGlow = true;
        this.drawGlow();
        void this.ctx.say('drift.hint.3fit');
      }
      return;
    }
    const wrong = this.dimmed >= 0 ? this.dimmed : pc.options.findIndex((_, i) => i !== pc.answer);
    this.dimmed = wrong;
    this.drawPatchCards();
    const against = contradictedBy(pc, wrong)!;
    void this.ctx.say('drift.hint.3', { n: this.cardNumber(pc.returns[against.card - 1].col) });
  }

  private drawPatchCards() {
    this.patchCards.forEach((card, i) => {
      const ring = card.children[0] as Graphics;
      ring.visible = this.option === i;
      card.alpha = this.dimmed === i && this.option !== i ? 0.4 : 1;
    });
    if (this.planningCase) {
      this.dropArt.visible = this.planning;
      this.tickArt.visible = !this.planning;
    }
    const ready = this.planning ? this.raisedCols.length === 2 : this.option !== null;
    this.checkBtn.alpha = ready ? 1 : 0.45;
  }

  // The ghost finger ----------------------------------------------------------------------------------

  /** Guided first play: the right answer's touch, without the demonstration's tracing of every boat first. */
  showMove(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    if (this.season === 'summer') return { tap: { on: this.windFlag } };
    if (this.planningCase && this.planning) {
      const pair = decidingPair(this.planningCase);
      const missing = pair.find((col) => !this.raisedCols.includes(col));
      return { tap: { on: missing === undefined ? this.checkBtn : this.boatOf(missing).node } };
    }
    if (this.pc) {
      const pc = this.pc;
      const k = pc.options.findIndex((_, i) => fits(pc, i));
      if (k < 0) return null;
      return this.option !== k ? { tap: { on: this.patchCards[k] } } : { tap: { on: this.checkBtn } };
    }
    if (this.plan.mode === 'predict') {
      if (!this.held || this.ctx.tw.busy(this.held.scale)) return null;
      const d = drift(this.sea, this.plan.boats[this.index]);
      return { tap: { on: this.plates.get(d.beach)! } };
    }
    const req = this.request;
    if (!req) return null;
    const right = boatsFor(this.sea, this.plan.boats, req.ask);
    return { tap: { on: this.boatOf(right[0]).node } };
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    if (this.season === 'summer') return this.showMove();
    if (this.planningCase && this.planning) {
      const pc = this.planningCase;
      if (this.demoOpt >= pc.options.length) return this.showMove();
      if (this.option !== this.demoOpt) {
        this.demoTraced.clear();
        return { tap: { on: this.patchCards[this.demoOpt] } };
      }
      const demoBoats = this.level === 7 ? decidingPair(pc) : pc.boats;
      for (const col of demoBoats) {
        if (this.demoTraced.has(col)) continue;
        this.demoTraced.add(col);
        const { path, beach } = drift(this.sea, col);
        const key = [beach, ...path.map(({ r, c }) => `${r},${c}`)].join('/');
        // A boat following the same cells under another patch has already shown that route.
        if (this.demoPlanRoutes.has(key)) continue;
        this.demoPlanRoutes.add(key);
        return this.traceIntent(path);
      }
      this.demoOpt++;
      return null;
    }
    if (this.pc) {
      // Lay each patch card in turn, trace every return through it, and press Check on the first that fits.
      const pc = this.pc;
      const k = this.demoOpt;
      if (k >= pc.options.length) return null;
      if (this.option !== k) {
        this.demoTraced.clear();
        return { tap: { on: this.patchCards[k] } };
      }
      // After planning, one contradiction is enough to rule out a patch. Trace both on a fit.
      const against = this.planningCase ? contradictedBy(pc, k) : null;
      const next = pc.returns.findIndex(
        (_, i) => !this.demoTraced.has(i) && (!against || i === against.card - 1),
      );
      if (next >= 0) {
        this.demoTraced.add(next);
        return this.traceIntent(drift(this.sea, pc.returns[next].col).path);
      }
      if (fits(pc, k)) return { tap: { on: this.checkBtn } };
      this.demoOpt++;
      return null;
    }
    if (this.plan.mode === 'predict') {
      if (!this.held || this.ctx.tw.busy(this.held.scale)) return null;
      const col = this.plan.boats[this.index];
      const d = drift(this.sea, col);
      if (!this.demoTraced.has(this.index)) {
        this.demoTraced.add(this.index);
        return this.traceIntent(this.summerSea ? d.path.slice(0, 2) : d.path);
      }
      return { tap: { on: this.plates.get(d.beach)! } };
    }
    const req = this.request;
    if (!req) return null;
    const right = boatsFor(this.sea, this.plan.boats, req.ask);
    // Trace from each boat in turn until one reaches the friend, then tap that boat.
    const order = this.plan.boats.slice(0, this.plan.boats.indexOf(right[0]) + 1);
    if (this.demoStep < order.length - 1) {
      this.demoStep++;
      return this.traceIntent(drift(this.sea, order[this.demoStep]).path);
    }
    return { tap: { on: this.boatOf(right[0]).node } };
  }

  private traceIntent(path: Cell[]): TouchIntent {
    // In the two-part demo, one continuous gesture covers each straight run of the same route.
    const route = this.planningCase
      ? path.filter((cell, i) => {
          const before = path[i - 1];
          const after = path[i + 1];
          return (
            !before ||
            !after ||
            !((before.r === cell.r && cell.r === after.r) || (before.c === cell.c && cell.c === after.c))
          );
        })
      : path;
    const pts = route.map((c) => cellCentre(this.L, c));
    if (pts.length === 1) return { tap: { on: this.seaHit, x: pts[0].x, y: pts[0].y } };
    return {
      trace: { on: this.seaHit, x: pts[0].x, y: pts[0].y },
      via: pts.slice(1).map((p) => ({ on: this.seaHit, x: p.x, y: p.y })),
      receiver: this.seaHit,
      pause: 0.3,
    };
  }

  // Round end -------------------------------------------------------------------------------------------

  private async end() {
    if (this.finished) return;
    this.finished = true;
    this.clearTrace();
    this.glowG.clear();
    for (const f of this.friends.values()) f.ask.visible = false;
    this.ctx.pet.cheer();
    sfx.tada();
    if (this.summerSea) {
      await this.ctx.say(windRealSaid ? 'drift.done' : 'drift6.real');
      windRealSaid = true;
    } else if (this.planningCase && this.level === 4 && !planRealSaid) {
      planRealSaid = true;
      await this.ctx.say('drift4.real');
    } else if (!realSaid && !this.planningCase) {
      realSaid = true;
      await this.ctx.say('drift.real');
    } else await this.ctx.say('drift.done');
    if (this.ctx.alive) this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // Layout and drawing ----------------------------------------------------------------------------------

  /** The tap box of a beach plate, or of level 5's island. */
  private placeBox(beach: Beach): Box {
    return beach === 'I' ? this.L.island! : this.L.beaches[beach]!;
  }

  private press(node: Container) {
    if (this.ctx.tw.busy(node.scale)) return;
    void this.ctx.tw
      .to(node.scale, { x: 0.92, y: 0.92 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack }));
  }

  private wobble(node: Container) {
    if (this.ctx.tw.busy(node)) return;
    void this.ctx.tw
      .to(node, { rotation: 0.14 }, { duration: 0.1 })
      .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.5, ease: ease.outElastic }));
  }

  resize(v: View) {
    this.view = v;
    this.L = this.layoutFor(v);
    this.layoutAll();
  }

  private layoutAll() {
    const v = this.view;
    const L = this.L;
    const g = this.bg.clear();
    g.rect(0, 0, v.w, v.h).fill(0xcdeefb);
    // The harbour wall along the top of the sea.
    g.roundRect(L.wall.x, L.wall.y, L.wall.w, L.wall.h, 6).fill(WALL).stroke({ color: WALL_LINE, width: 3 });
    for (const [beach, b] of Object.entries(L.beaches) as [Beach, (typeof L.beaches)[Beach] & object][]) {
      const plate = this.plates.get(beach)!;
      (plate.children[0] as Graphics)
        .clear()
        .roundRect(-b.w / 2 + 3, -b.h / 2 + 3, b.w - 6, b.h - 6, 16)
        .fill(SAND)
        .stroke({ color: SAND_LINE, width: 3 });
      plate.position.set(b.x + b.w / 2, b.y + b.h / 2);
      plate.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      plate.pivot.set(0, 0);
      const f = this.friends.get(beach)!;
      f.node.position.set(b.x + b.w / 2, b.y + b.h / 2 + 34);
    }
    const isl = L.island;
    const islandPlate = this.plates.get('I');
    if (isl && islandPlate && this.sea.land) {
      // The island is drawn the size of its cell; its tap box may be wider (at least 100) when the cells are small.
      const at = cellCentre(L, this.sea.land);
      const g = (islandPlate.children[0] as Graphics).clear();
      drawIsland(g, L.cell);
      islandPlate.position.set(at.x, at.y);
      islandPlate.hitArea = new Rectangle(isl.x - at.x, isl.y - at.y, isl.w, isl.h);
      this.friends.get('I')!.node.position.set(at.x - L.cell * 0.2, at.y + L.cell * 0.2);
    }
    this.boatCols.forEach((_, i) => {
      const b = L.boats[i];
      const node = this.boats[i].node;
      node.position.set(b.x + b.w / 2, b.y + b.h - 8);
      node.hitArea = new Rectangle(-b.w / 2, -b.h + 8, b.w, b.h);
    });
    this.seaHit.hitArea = new Rectangle(L.grid.x, L.grid.y, L.grid.w, L.grid.h);
    L.cards.forEach((b, i) => {
      const card = this.patchCards[i];
      if (!card) return;
      card.position.set(b.x + b.w / 2, b.y + b.h / 2);
      card.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    });
    if (L.check) {
      this.checkBtn.position.set(L.check.x + L.check.w / 2, L.check.y + L.check.h / 2);
      this.checkBtn.hitArea = new Rectangle(-L.check.w / 2, -L.check.h / 2, L.check.w, L.check.h);
    }
    if (L.windFlag) {
      const { x, y, w, h } = L.windFlag;
      this.windFlag.position.set(x + w / 2, y + h / 2);
      this.windFlag.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    }
    for (const { node, beach, slot } of this.summerCards)
      node.position.copyFrom(this.summerCardPoint(beach, slot));
    for (const rc of this.returnCards) {
      if (rc.node === this.ridingCard) continue;
      const hand = this.handOf(rc.beach, rc.k);
      rc.node.position.set(hand.x, hand.y);
    }
    if (this.planningCase) this.drawRaised();
    this.drawPatchCards();
    if (this.held && this.plan.mode === 'predict') {
      const boat = this.boats[this.index];
      if (boat && !this.ctx.tw.busy(this.held)) this.held.position.set(boat.node.x - 40, boat.node.y - 66);
    }
    this.drawSea();
    this.drawAsk();
    this.drawTrace();
    this.drawGlow();
  }

  private drawSea() {
    const L = this.L;
    const g = this.seaG.clear();
    const turning = this.season === 'turning';
    const cool = this.season === 'winter' ? 1 : Math.min(1, this.windTime / 0.6);
    const water = () => g.roundRect(L.grid.x - 6, L.grid.y, L.grid.w + 12, L.grid.h + 6, 10);
    water().fill(SEA);
    if (cool) water().fill({ color: swatch.blue.fill, alpha: cool * 0.55 });
    for (let r = 0; r < this.plan.rows; r++) {
      for (let c = 0; c < this.plan.cols; c++) {
        const x = L.grid.x + c * L.cell,
          y = L.grid.y + r * L.cell;
        g.rect(x + 2, y + 2, L.cell - 4, L.cell - 4).stroke({ color: SEA_DARK, width: 1.5, alpha: 0.35 });
        // A fogged cell's entry is a placeholder, as is the island's: never drawn.
        if (this.fogged(r, c) || isLand(this.sea, { r, c })) continue;
        const dir = this.sea.cells[r][c];
        const fromFlag = turning && !this.flagInWest() ? this.plan.cols - 1 - c : c;
        const fraction =
          turning && dir !== 's' ? Math.min(1, Math.max(0, (this.windTime - fromFlag * 0.08) / 0.4)) : 0;
        arrow(g, x + L.cell / 2, y + L.cell / 2, L.cell * 0.9, dir, 1, Math.PI * ease.inOutSine(fraction));
      }
    }
    this.fogG.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.pc) {
      const at = cellCentre(this.L, this.pc.at);
      const fog = fogArt(L.cell, this.option !== null, this.pc.patchWidth);
      fog.position.set(at.x - L.cell / 2, at.y - L.cell / 2);
      this.fogG.addChild(fog);
    }
  }

  private fogged(r: number, c: number) {
    return this.fog.some((f) => f.r === r && f.c === c);
  }

  private drawAsk() {
    for (const f of this.friends.values()) {
      const g = f.ask.clear();
      if (!f.ask.visible) continue;
      // An empty hand held up: a bubble with a dotted card outline in it.
      // Beside the friend, so it never covers the sea's arrows.
      const side = f.beach === 'E' ? -1 : 1;
      g.roundRect(side > 0 ? 44 : -132, -92, 88, 60, 16)
        .fill(0xffffff)
        .stroke({ color: SAND_LINE, width: 3 });
      g.poly([side * 44, -70, side * 44, -54, side * 34, -50]).fill(0xffffff);
      g.roundRect(side > 0 ? 62 : -114, -80, 52, 36, 6).stroke({ color: SAND_LINE, width: 3, alpha: 0.8 });
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.glowG.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    if (this.held) this.held.rotation = Math.sin(this.clock * 3) * 0.08;
    const tr = this.trace;
    if (tr && !tr.hold) {
      tr.t += dt;
      this.traceG.alpha = tr.t < TRACE_HOLD ? 1 : Math.max(0, 1 - (tr.t - TRACE_HOLD) * 2);
      if (tr.t > TRACE_HOLD + 0.5 && !this.tracing) this.clearTrace();
    } else this.traceG.alpha = 1;
    for (const f of this.friends.values()) if (f.ask.visible) f.ask.y = Math.sin(this.clock * 3) * 4;
    // A soft shimmer runs along every arrow so the currents look like moving water.
    const L = this.L;
    const g = this.shimmer.clear();
    if (this.season === 'turning') return;
    for (let r = 0; r < this.plan.rows; r++) {
      for (let c = 0; c < this.plan.cols; c++) {
        if (this.fogged(r, c) || isLand(this.sea, { r, c })) continue;
        const d = this.sea.cells[r][c];
        const k = ((this.clock * 0.5 + (r * 0.37 + c * 0.23)) % 1) - 0.5;
        const ctr = { x: L.grid.x + (c + 0.5) * L.cell, y: L.grid.y + (r + 0.5) * L.cell };
        const dx = d === 'e' ? 1 : d === 'w' ? -1 : 0,
          dy = d === 's' ? 1 : 0;
        const x = ctr.x + dx * k * L.cell * 0.8 + dy * L.cell * 0.32;
        const y = ctr.y + dy * k * L.cell * 0.8 + (dx ? L.cell * 0.32 : 0);
        g.moveTo(x - dx * 8, y - dy * 8).lineTo(x + dx * 8, y + dy * 8);
      }
    }
    g.stroke({ color: 0xffffff, width: 3, cap: 'round', alpha: 0.6 });
  }

  destroy() {}
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new DriftCards(ctx);
