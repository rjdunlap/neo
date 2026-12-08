import { Container, Ellipse, Graphics, Rectangle } from 'pixi.js';
import { sheepArt } from '../../art/animals';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import { TabletBase } from './base';
import { SignTablets } from './sign-game';
import {
  ballArt,
  basketArt,
  cantTellArt,
  cartArt,
  cellArt,
  crackArt,
  crateArt,
  goodArt,
  handInArt,
  jarArt,
  neitherArt,
  numberArt,
  pairTabletArt,
  penArt,
  pickArt,
  riverArt,
  rowArt,
  signArt,
  stampArt,
  storeArt,
  stripArt,
  tabletArt,
  tenWedgeArt,
  tokenArt,
  verdictArt,
  wedgeArt,
  yardArt,
} from './art';
import {
  answerFor,
  arrive,
  askCheck,
  askDisagree,
  disagreeTally,
  pickAnswer,
  startDisagree,
  askEnvelope,
  askTablet,
  askTens,
  briefFor,
  CART_VERDICTS,
  cartOf,
  CELL,
  centre,
  checkTally,
  chooseNumber,
  chooseVerdict,
  crackEnvelope,
  envelopeTally,
  handIn,
  hintFor,
  KINDS,
  lift,
  lineUp,
  markCount,
  press,
  pressRow,
  readBack,
  readyToTip,
  ROW_CELLS,
  SCATTER_COLS,
  SCATTER_ROWS,
  scatterFor,
  shortest,
  SIGN,
  stamp,
  startCheck,
  startEnvelope,
  startPen,
  startTablet,
  startTens,
  tabletLayout,
  tabletTally,
  tapJar,
  tensHint,
  tensTally,
  value,
  verdictFor,
  waiting,
  type Answer,
  type Brief,
  type Cart,
  type DisagreeState,
  type CartVerdict,
  type CheckState,
  type DeterminativeBrief,
  type RebusBrief,
  type EnvelopeState,
  type Kind,
  type Mark,
  type PenState,
  type Pt,
  type Reading,
  type Rect,
  type TabletLayout,
  type TabletState,
  type TensState,
  cartCount,
} from './logic';

/** Spoken counts come from bounded slots, never free text. */
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const word = (n: number) => WORDS[Math.min(n, WORDS.length - 1)];
/** The jar glows when a sheep has waited this long for its token. */
const IDLE_GLOW = 8;
const PEEK_SECONDS = 2;

type LedgerBrief = Exclude<Brief, RebusBrief | DeterminativeBrief>;

/** Levels 1–6: tokens, envelopes, rows, the yard and the tablet, the cart's check and two tablets that disagree. */
class RiverTablets extends TabletBase<LedgerBrief> implements Game {
  pen: PenState | null = null;
  envelopes: EnvelopeState[] = [];
  envelopeIndex = 0;
  tablets: TabletState[] = [];
  tabletIndex = 0;
  /** Level 4: one tablet per cart; level 5: one check per cart. `cartIndex` is the cart in the yard. */
  tens: TensState[] = [];
  checks: CheckState[] = [];
  /** Level 6: one state per case (two tablets against one cart); `cartIndex` is the case in the yard. */
  cases: DisagreeState[] = [];
  cartIndex = 0;
  /** Level 6: which tablet the help lineup is playing against now (its tablet glows), or null. */
  linedAgainst: 0 | 1 | null = null;
  /** Level 4: the pet has counted the yard for this cart (the ghost finger asks once). */
  yardCounted = false;
  private idle = 0;
  peekLeft = 0;
  private peeked = false;
  /** The envelope's tokens are inside (the fill has ended). */
  private filled = false;
  /** The ball is shown open (filling or cracked). */
  private opened = false;
  private firstToken = true;
  private readonly walkSeconds: number;

  jarNode: Container | null = null;
  ballNode: Container | null = null;
  cellNodes: Container[] = [];
  crackNode: Container | null = null;
  rowNodes: Container[] = [];
  private signNodes: Container[] = [];
  private storeNode: Container | null = null;
  private cartNode: Container | null = null;
  private goodNode: Container | null = null;
  private sheepNodes: Container[] = [];
  private tokenNodes: Container[] = [];
  private insideNodes: Container[] = [];
  private readonly lineupLayer = new Container();
  yardNode: Container | null = null;
  tabletNode: Container | null = null;
  stripNodes: Container[] = [];
  stampNodes: Container[] = [];
  handInNode: Container | null = null;
  verdictNodes: Container[] = [];
  pairNodes: Container[] = [];
  pickNodes: Container[] = [];
  neitherNode: Container | null = null;
  cantTellNode: Container | null = null;
  numberNodes: Container[] = [];
  crateNodes: Container[] = [];
  private basketNodes: Container[] = [];
  private openCrate = -1;
  /** Level 2's lesson is on (watch and together): Crack, peek and help wait, and `lessonCell` glows for her mark. */
  private teaching = false;
  private lessonCell = -1;

  constructor(ctx: GameContext, brief: LedgerBrief) {
    super(ctx, brief);
    this.walkSeconds = ctx.demo ? 0.5 : 1.2;
    this.lineupLayer.eventMode = 'none';
    if (this.brief.id === 'tokens') this.pen = startPen(this.brief.sheep);
    if (this.brief.id === 'envelope') this.envelopes = this.brief.envelopes.map((n) => startEnvelope(n));
    if (this.brief.id === 'rows') this.tablets = this.brief.deliveries.map((d) => startTablet(d));
    if (this.brief.id === 'tens') this.tens = this.brief.carts.map((c) => startTens(10 * c.crates + c.loose));
    if (this.brief.id === 'check') this.checks = this.brief.deliveries.map((d) => startCheck(d));
    if (this.brief.id === 'disagree') this.cases = this.brief.cases.map((c) => startDisagree(c));
  }

  get envelope(): EnvelopeState {
    return this.envelopes[this.envelopeIndex];
  }

  get tablet(): TabletState {
    return this.tablets[this.tabletIndex];
  }

  get tally() {
    if (this.brief.id === 'envelope') return envelopeTally(this.envelopes);
    if (this.brief.id === 'rows') return tabletTally(this.tablets);
    if (this.brief.id === 'tens') return tensTally(this.tens);
    if (this.brief.id === 'check') return checkTally(this.checks);
    if (this.brief.id === 'disagree') return disagreeTally(this.cases);
    return { misses: 0, hints: 0 };
  }

  start() {
    this.build();
    if (this.brief.id === 'disagree') {
      // One line at a time (a new line cuts the last): the instruction, then the empty cart's story if it comes first.
      void this.ctx.instruct('rt.instruct.6').then(() => {
        if (this.alive && !this.finished && this.pairCase.cart === null)
          void this.ctx.say('rt.disagree.gone');
      });
      return;
    }
    if (this.brief.id === 'envelope' && this.ctx.lesson && !this.ctx.demo) {
      void this.ctx.instruct('rt.instruct.2');
      void this.fillEnvelope().then(() => this.teachMarks());
      return;
    }
    if (this.brief.id === 'tens' && this.ctx.lesson && !this.ctx.demo && this.cart.crates >= 1) {
      void this.begin();
      void this.teachTens();
      return;
    }
    void this.ctx.instruct(`rt.instruct.${this.level}` as LineId);
    if (this.level === 4) void this.ctx.say('rt.history.tens');
    else if (this.level >= 2) void this.ctx.say('rt.history');
    void this.begin();
  }

  // ——— Building ———

  protected build() {
    this.epoch++;
    this.relayout = false;
    this.jarNode = this.ballNode = this.crackNode = this.storeNode = this.cartNode = this.goodNode = null;
    this.yardNode = this.tabletNode = this.handInNode = null;
    this.stripNodes = [];
    this.stampNodes = [];
    this.verdictNodes = [];
    this.numberNodes = [];
    this.pairNodes = [];
    this.pickNodes = [];
    this.neitherNode = this.cantTellNode = null;
    this.crateNodes = [];
    this.basketNodes = [];
    this.cellNodes = [];
    this.rowNodes = [];
    this.signNodes = [];
    this.sheepNodes = [];
    this.tokenNodes = [];
    this.insideNodes = [];
    this.glow.removeFromParent();
    this.lineupLayer.removeFromParent();
    for (const c of this.lineupLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    if (this.finished) return;
    const l = tabletLayout(this.level, this.view);
    this.layoutNow = l;
    if (!l) return;
    if (this.brief.id === 'tens' || this.brief.id === 'check') {
      this.buildYard(l);
      this.buildTablet(l);
      this.board.addChild(this.lineupLayer, this.glow);
      if (this.brief.id === 'check' && this.check.lined)
        this.drawLineup(shortest(this.check.t), cartOf(this.check.c), true);
      return;
    }
    if (this.brief.id === 'disagree') {
      this.buildYard(l);
      this.buildPair(l);
      this.board.addChild(this.lineupLayer, this.glow);
      // A rebuild keeps the help on screen: both lineups held (a cart), or the empty cart's glow (gone).
      const c = this.pairCase;
      if (c.lined && c.cart !== null && !c.done) this.drawPairLineups(true);
      return;
    }
    const river = riverArt(l.lane.w, l.lane.h * 0.5);
    river.position.set(l.lane.x, l.lane.y);
    this.board.addChild(river);
    if (this.brief.id === 'tokens') this.buildPen(l);
    else if (this.brief.id === 'envelope') this.buildEnvelope(l);
    else this.buildRows(l);
    this.board.addChild(this.lineupLayer, this.glow);
  }

  private buildPen(l: TabletLayout) {
    const b = this.brief;
    if (b.id !== 'tokens' || !this.pen) return;
    const pen = penArt(l.lane.w, l.lane.h, b.gate);
    pen.position.set(l.lane.x, l.lane.y);
    this.board.addChild(pen);
    // Sheep already in the pen stand at their slots; the walking one is placed by the walk.
    for (let i = 0; i < this.pen.arrived; i++) {
      const s = sheepArt(b.colors[i], 110);
      s.position.copyFrom(this.sheepSlot(i));
      this.board.addChild(s);
      this.sheepNodes.push(s);
    }
    const jar = new Container();
    const r = l.jar!;
    jar.position.set(r.x + r.w / 2, r.y + r.h);
    jar.addChild(jarArt(r.w, r.h));
    jar.hitArea = new Rectangle(-r.w / 2 - 10, -r.h - 10, r.w + 20, r.h + 20);
    onTap(jar, () => this.tapJar(), { cooldown: 200 });
    this.board.addChild(jar);
    this.jarNode = jar;
    for (let i = 0; i < this.pen.tokens; i++) this.tokenNodes.push(this.tokenInJar(i));
    this.redrawJar();
  }

  private buildEnvelope(l: TabletLayout) {
    // A small jar of tokens waits in the lane.
    const jar = new Container();
    jar.position.set(l.lane.x + 120, l.lane.y + l.lane.h - 10);
    jar.addChild(jarArt(120, 130));
    jar.eventMode = 'none';
    this.board.addChild(jar);
    this.jarNode = jar;
    const r = l.ball!;
    const ball = new Container();
    ball.position.copyFrom(centre(r));
    ball.hitArea = new Ellipse(0, 0, r.w / 2, r.h / 2);
    onTap(ball, () => this.peek(), { cooldown: 200 });
    this.board.addChild(ball);
    this.ballNode = ball;
    this.cellNodes = l.cells!.map((c, i) => {
      const node = new Container();
      node.position.set(centre(c).x - ball.x, centre(c).y - ball.y);
      node.hitArea = new Rectangle(-c.w / 2, -c.h / 2, c.w, c.h);
      onTap(
        node,
        (e) => {
          e.stopPropagation();
          this.pressCell(i);
        },
        { cooldown: 150 },
      );
      ball.addChild(node);
      return node;
    });
    const cr = l.crack!;
    const crack = new Container();
    crack.position.copyFrom(centre(cr));
    crack.addChild(crackArt(cr.w, cr.h));
    crack.hitArea = new Rectangle(-cr.w / 2 - 8, -cr.h / 2 - 8, cr.w + 16, cr.h + 16);
    onTap(crack, () => this.crack(), { cooldown: 400 });
    this.board.addChild(crack);
    this.crackNode = crack;
    // A rebuilt (rotated) envelope that was already filled keeps its tokens inside, hidden until a peek or the crack.
    if (this.filled) {
      for (let i = 0; i < this.envelope.tokens; i++) {
        const t = tokenArt(24);
        const at = this.insideAt(i);
        t.position.set(at.x, at.y);
        t.visible = false;
        this.board.addChildAt(t, this.board.getChildIndex(ball));
        this.insideNodes.push(t);
      }
    }
    this.redrawBall();
  }

  private buildRows(l: TabletLayout) {
    const store = new Container();
    const sr = l.store!;
    store.position.set(sr.x, sr.y);
    store.eventMode = 'none';
    this.board.addChild(store);
    this.storeNode = store;
    this.rowNodes = KINDS.map((kind, i) => {
      const r = l.rows![i];
      const node = new Container();
      node.position.copyFrom(centre(r));
      node.hitArea = new Rectangle(-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12);
      onTap(node, () => this.pressRowFor(kind), { cooldown: 250 });
      this.board.addChild(node);
      return node;
    });
    const cart = cartArt(150);
    cart.position.set(l.lane.x + l.lane.w * 0.5, l.lane.y + l.lane.h - 12);
    this.board.addChild(cart);
    this.cartNode = cart;
    this.redrawRows();
    this.redrawStore(false);
    // The waiting good is on the cart (its arrival already shown, or shown when the walk ends).
    const good = waiting(this.tablet);
    if (good && !this.busy) this.placeGood(good);
  }

  // ——— Redrawing from the model ———

  private sheepSlot(i: number): Pt {
    const lane = this.layoutNow!.lane;
    const b = this.brief as { sheep: number; gate: 'left' | 'right' };
    const spacing = Math.min(150, (lane.w - 160) / Math.max(1, b.sheep - 1));
    const start = b.gate === 'left' ? lane.x + lane.w - 90 : lane.x + 90;
    const dir = b.gate === 'left' ? -1 : 1;
    return { x: start + dir * spacing * i, y: lane.y + lane.h - 18 };
  }

  private redrawJar() {
    const j = this.jarNode;
    const l = this.layoutNow;
    if (!j || !l?.jar || !this.pen) return;
    const art = j.children[0] as Graphics;
    const glowing = this.idle >= IDLE_GLOW && this.pen.tokens < this.pen.arrived && !this.pen.walking;
    const ready = readyToTip(this.pen);
    art.destroy();
    j.addChildAt(jarArt(l.jar.w, l.jar.h, glowing || ready), 0);
  }

  private tokenInJar(i: number): Container {
    const t = tokenArt(26);
    const r = this.layoutNow!.jar!;
    const j = this.jarNode!;
    t.position.set(j.x + ((i % 3) - 1) * 36, j.y - r.h * 0.35 - Math.floor(i / 3) * 22);
    this.board.addChild(t);
    return t;
  }

  private redrawBall() {
    const ball = this.ballNode;
    const l = this.layoutNow;
    if (!ball || !l?.ball) return;
    const e = this.envelope;
    const open = this.opened || this.peekLeft > 0;
    if (ball.children[0] && !this.cellNodes.includes(ball.children[0] as Container))
      ball.children[0].destroy();
    ball.addChildAt(ballArt(l.ball.w, l.ball.h, open), 0);
    const h = e.glowing ? hintFor(e) : null;
    this.cellNodes.forEach((node, i) => {
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(cellArt(CELL, e.marks[i], h?.cell === i));
      node.alpha = this.peekLeft > 0 ? 0.3 : 1;
    });
    for (const t of this.insideNodes) t.visible = open;
  }

  private redrawRows() {
    const l = this.layoutNow;
    if (!l?.rows) return;
    const t = this.tablet;
    KINDS.forEach((kind, i) => {
      const node = this.rowNodes[i];
      const r = l.rows![i];
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(rowArt(r.w, r.h, SIGN, t.rows[kind], ROW_CELLS, CELL * 0.8));
      const sign = signArt(kind, SIGN - 10, this.glowRow() === kind);
      sign.position.set(-r.w / 2 + SIGN / 2 + 4, 0);
      node.addChild(sign);
      this.signNodes[i] = sign;
    });
  }

  /** The row whose heading glows: the waiting good's, for the rest of a tablet that has had its hint. */
  private glowRow(): Kind | null {
    const t = this.tablet;
    return t && t.hinted ? waiting(t) : null;
  }

  private redrawStore(open: boolean) {
    const s = this.storeNode;
    const r = this.layoutNow?.store;
    if (!s || !r) return;
    for (const c of s.removeChildren()) c.destroy();
    s.addChild(storeArt(r.w, r.h, open));
  }

  /** The good waits on the cart, shown large. */
  private placeGood(kind: Kind) {
    this.goodNode?.destroy({ children: true });
    const g = goodArt(kind, 110);
    const cart = this.cartNode!;
    g.position.set(cart.x, cart.y - 150);
    this.board.addChild(g);
    this.goodNode = g;
  }

  /** The centre of a row's next empty cell. */
  private cellAt(kind: Kind, index: number): Pt {
    const i = KINDS.indexOf(kind);
    const r = this.layoutNow!.rows![i];
    const x0 = r.x + SIGN + 6;
    const step = (r.w - SIGN - 12) / ROW_CELLS;
    return { x: x0 + step * (Math.min(index, ROW_CELLS - 1) + 0.5), y: r.y + r.h / 2 };
  }

  // ——— The round's beginning ———

  private async begin() {
    if (this.brief.id === 'tokens') {
      void this.walkNext();
      return;
    }
    if (this.brief.id === 'envelope') {
      void this.fillEnvelope();
      return;
    }
    if (this.brief.id === 'tens' || this.brief.id === 'check') return;
    void this.arrival();
  }

  // ——— Level 1: one token each ———

  /** The walking sheep comes along the path into its slot. */
  private async walkNext() {
    const p = this.pen;
    const l = this.layoutNow;
    const b = this.brief;
    if (!p || !p.walking || !l || b.id !== 'tokens') return;
    const epoch = this.epoch;
    this.busy = true;
    const i = p.arrived;
    const s = sheepArt(b.colors[i], 110);
    const slot = this.sheepSlot(i);
    const from = b.gate === 'left' ? l.lane.x - 80 : l.lane.x + l.lane.w + 80;
    s.position.set(from, slot.y);
    s.scale.x = b.gate === 'left' ? 1 : -1;
    this.board.addChild(s);
    this.sheepNodes[i] = s;
    await this.ctx.tw.to(s.position, { x: slot.x }, { duration: this.walkSeconds, ease: ease.inOutSine });
    if (!this.live(epoch)) return;
    s.scale.x = 1;
    sfx.pop(9);
    this.pen = arrive(this.pen!);
    this.busy = false;
    this.idle = 0;
    if (this.relayout) this.build();
  }

  tapJar() {
    const p = this.pen;
    const j = this.jarNode;
    if (!p || !j || this.finished) return;
    this.idle = 0;
    // Touch-down feedback before any rule.
    j.scale.set(1.06, 0.92);
    void this.ctx.tw.to(j.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    if (this.busy) {
      sfx.pop(5);
      return;
    }
    const { state, result } = tapJar(p);
    this.pen = state;
    if (result === 'token') {
      const n = state.tokens;
      sfx.marimba(2 + n, 0.4);
      const t = this.tokenInJar(n - 1);
      this.tokenNodes.push(t);
      const y = t.y;
      t.y = y - 120;
      void this.ctx.tw.to(t.position, { y }, { duration: 0.3, ease: ease.inQuad });
      if (this.firstToken) {
        this.firstToken = false;
        void this.ctx.say('rt.token-in');
      }
      this.redrawJar();
      if (state.walking) void this.walkNext();
      else if (readyToTip(state)) void this.ctx.say('rt.tip');
      return;
    }
    if (result === 'tip') {
      void this.tip();
      return;
    }
    // A wobble: nothing changes.
    sfx.pop(4);
    void this.ctx.tw
      .to(j, { rotation: 0.08 }, { duration: 0.1 })
      .then(() => this.ctx.tw.to(j, { rotation: 0 }, { duration: 0.2, ease: ease.outElastic }));
    const last = this.tokenNodes.at(-1);
    if (last) {
      const y = last.y;
      void this.ctx.tw
        .to(last.position, { y: y - 40 }, { duration: 0.12 })
        .then(() => this.ctx.tw.to(last.position, { y }, { duration: 0.2, ease: ease.inQuad }));
    }
    void this.ctx.say(readyToTip(state) ? 'rt.tip' : 'rt.already');
  }

  /** The jar tips: the tokens roll out and line up under the sheep, one to one, and the pet counts both. */
  private async tip() {
    const j = this.jarNode;
    const p = this.pen;
    if (!j || !p) return;
    const epoch = this.epoch;
    this.busy = true;
    this.redrawJar();
    sfx.whoosh();
    await this.ctx.tw.to(j, { rotation: -0.9 }, { duration: 0.5, ease: ease.outBack });
    if (!this.live(epoch)) return;
    const l = this.layoutNow!;
    for (let i = 0; i < p.sheep; i++) {
      const t = this.tokenNodes[i];
      const slot = this.sheepSlot(i);
      void this.ctx.tw.to(
        t.position,
        { x: slot.x, y: l.lineup.y + 40 },
        { duration: 0.5, delay: i * 0.12, ease: ease.outQuad },
      );
    }
    await this.ctx.tw.wait(0.6 + p.sheep * 0.12);
    if (!this.live(epoch)) return;
    for (let i = 0; i < p.sheep; i++) {
      const t = this.tokenNodes[i];
      const s = this.sheepNodes[i];
      t.scale.set(1.3);
      void this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.3 });
      s.scale.set(1.1);
      void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.3 });
      sfx.marimba(4 + i, 0.4);
      await this.ctx.say(`rt.count.${i + 1}` as LineId);
      if (!this.live(epoch)) return;
    }
    await this.ctx.say('rt.tip-count', { count: word(p.sheep), lower: word(p.sheep).toLowerCase() });
    if (!this.live(epoch)) return;
    this.celebrate();
  }

  // ——— Level 2: marks on the envelope ———

  /** The tokens drop into the open ball one by one, then it closes. */
  private async fillEnvelope() {
    const ball = this.ballNode;
    const l = this.layoutNow;
    if (!ball || !l?.ball) return;
    const epoch = this.epoch;
    this.busy = true;
    this.peeked = false;
    this.filled = false;
    this.opened = true;
    this.redrawBall();
    const e = this.envelope;
    for (let i = 0; i < e.tokens; i++) {
      const t = tokenArt(24);
      const to = this.insideAt(i);
      t.position.set(this.jarNode!.x, this.jarNode!.y - 110);
      this.board.addChildAt(t, this.board.getChildIndex(ball));
      this.insideNodes.push(t);
      sfx.marimba(2 + i, 0.35);
      await this.ctx.tw.to(
        t.position,
        { x: to.x, y: to.y },
        { duration: this.ctx.demo ? 0.25 : 0.45, ease: ease.inOutSine },
      );
      if (!this.live(epoch)) return;
    }
    await this.ctx.tw.wait(this.ctx.demo ? 0.3 : 0.7);
    if (!this.live(epoch)) return;
    this.opened = false;
    this.filled = true;
    this.busy = false;
    for (const t of this.insideNodes) t.visible = false;
    this.redrawBall();
    sfx.squish();
    if (this.relayout) this.build();
  }

  /** Where a token sits inside the ball (a loose heap, so counting them is the point of the marks). */
  private insideAt(i: number): Pt {
    const b = this.ballNode!;
    return {
      x: b.x - 90 + (i % 3) * 70 + (Math.floor(i / 3) % 2) * 20,
      y: b.y + 40 - Math.floor(i / 3) * 44,
    };
  }

  pressCell(i: number) {
    if (this.finished || this.busy) return;
    // In the lesson's together step only the glowing cell takes her mark, and the lesson goes on at once.
    if (this.teaching) {
      if (i !== this.lessonCell) return;
      this.busy = true;
    }
    const node = this.cellNodes[i];
    node.scale.set(0.92);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    const before = markCount(this.envelope);
    this.envelopes[this.envelopeIndex] = press(this.envelope, i);
    const after = markCount(this.envelope);
    if (after > before) sfx.marimba(1 + after, 0.35);
    else sfx.pop(5);
    this.redrawBall();
  }

  /** Tapping the ball shows the tokens inside for a moment; never counted. */
  peek() {
    if (this.finished || this.busy || this.teaching) return;
    this.peekLeft = this.ctx.demo ? 1 : PEEK_SECONDS;
    if (!this.peeked) {
      this.peeked = true;
      void this.ctx.say('rt.peek');
    }
    sfx.pop(8);
    this.redrawBall();
  }

  /** Crack is the one commit: the ball splits and the tokens line up under the marks. */
  private async crack() {
    if (this.finished || this.busy || this.teaching || !this.crackNode) return;
    const epoch = this.epoch;
    this.busy = true;
    this.peekLeft = 0;
    const c = this.crackNode;
    c.scale.set(0.9);
    void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    const { state, crack } = crackEnvelope(this.envelope);
    this.envelopes[this.envelopeIndex] = state;
    sfx.clunk();
    this.opened = true;
    this.redrawBall();
    for (const t of this.insideNodes) t.visible = true;
    // The marks in reading order along the lineup, the tokens under them.
    const l = this.layoutNow!;
    const n = Math.max(crack.marks, crack.tokens);
    const spacing = Math.min(100, (l.lineup.w - 60) / Math.max(1, n - 1));
    const x0 = l.lineup.x + l.lineup.w / 2 - (spacing * (n - 1)) / 2;
    for (let i = 0; i < crack.marks; i++) {
      const m = wedgeArt(40);
      m.position.set(x0 + i * spacing, l.lineup.y + 26);
      this.lineupLayer.addChild(m);
    }
    this.insideNodes.forEach((t, i) => {
      void this.ctx.tw.to(
        t.position,
        { x: x0 + i * spacing, y: l.lineup.y + 80 },
        { duration: 0.45, delay: i * 0.1, ease: ease.outQuad },
      );
    });
    await this.ctx.tw.wait(0.6 + crack.tokens * 0.1);
    if (!this.live(epoch)) return;
    if (crack.verdict === 'match') {
      sfx.sparkle();
      await this.ctx.say('rt.match', { count: word(crack.marks), lower: word(crack.marks).toLowerCase() });
      if (!this.live(epoch)) return;
      if (this.envelopeIndex + 1 >= this.envelopes.length) {
        this.celebrate();
        return;
      }
      this.envelopeIndex++;
      this.clearLineup();
      this.build();
      void this.ctx.say('rt.next-envelope');
      void this.fillEnvelope();
      return;
    }
    // The unmatched ones wiggle alone.
    sfx.boing();
    const loners =
      crack.verdict === 'fewer'
        ? this.insideNodes.slice(crack.paired)
        : this.lineupLayer.children.slice(crack.paired);
    for (const t of loners) {
      void this.ctx.tw
        .to(t, { rotation: 0.3 }, { duration: 0.15 })
        .then(() => this.ctx.tw.to(t, { rotation: -0.3 }, { duration: 0.3 }))
        .then(() => this.ctx.tw.to(t, { rotation: 0 }, { duration: 0.15 }));
    }
    const vars = {
      marks: word(crack.marks),
      tokens: word(crack.tokens).toLowerCase(),
      diff: word(crack.diff),
    };
    await this.ctx.say(`rt.${crack.verdict}.${crack.diff === 1 ? 'one' : 'many'}` as LineId, vars);
    if (!this.live(epoch)) return;
    // The ball closes again with her marks kept.
    this.clearLineup();
    this.insideNodes.forEach((t, i) => {
      const to = this.insideAt(i);
      t.position.set(to.x, to.y);
      t.visible = false;
    });
    this.opened = false;
    this.busy = false;
    this.redrawBall();
    if (state.glowing) void this.ctx.say('rt.glow');
    if (this.relayout) this.build();
  }

  private clearLineup() {
    for (const c of this.lineupLayer.removeChildren()) c.destroy({ children: true });
  }

  // ——— Level 3: which row? ———

  /** The next good arrives on the cart. */
  private async arrival() {
    const cart = this.cartNode;
    const l = this.layoutNow;
    const good = waiting(this.tablet);
    if (!cart || !l || good === null) return;
    const epoch = this.epoch;
    this.busy = true;
    this.placeGood(good);
    const g = this.goodNode!;
    const toX = l.lane.x + l.lane.w * 0.5;
    cart.x = l.lane.x + 60;
    g.x = cart.x;
    sfx.ratchet(3);
    void this.ctx.tw.to(
      cart.position,
      { x: toX },
      { duration: this.ctx.demo ? 0.4 : 0.9, ease: ease.inOutSine },
    );
    await this.ctx.tw.to(
      g.position,
      { x: toX },
      { duration: this.ctx.demo ? 0.4 : 0.9, ease: ease.inOutSine },
    );
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  pressRowFor(kind: Kind) {
    if (this.finished) return;
    const i = KINDS.indexOf(kind);
    const node = this.rowNodes[i];
    // The row lifts on touch-down, before any rule.
    node.y -= 8;
    void this.ctx.tw.to(node.position, { y: node.y + 8 }, { duration: 0.2, ease: ease.outQuad });
    if (this.busy || waiting(this.tablet) === null) {
      sfx.pop(5);
      return;
    }
    const good = waiting(this.tablet)!;
    const r = pressRow(this.tablet, kind);
    this.tablets[this.tabletIndex] = r.state;
    if (r.accepted) {
      void this.landMark(kind, false);
      return;
    }
    if (r.moved) {
      void this.landMark(good, true);
      return;
    }
    void this.bounceMark(kind, good);
  }

  /** A wrong row: the mark bounces back out and the good stays waiting. */
  private async bounceMark(row: Kind, good: Kind) {
    const epoch = this.epoch;
    this.busy = true;
    sfx.boing();
    const at = this.cellAt(row, this.tablet.rows[row]);
    const m = wedgeArt(44);
    m.position.set(at.x, at.y);
    this.board.addChild(m);
    void this.ctx.say(`rt.wrong-row.${good}` as LineId);
    await this.ctx.tw.to(m.position, { y: at.y - 90 }, { duration: 0.25, ease: ease.outQuad });
    if (!this.live(epoch)) {
      m.destroy();
      return;
    }
    await this.ctx.tw.to(m, { alpha: 0 }, { duration: 0.2 });
    m.destroy();
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** The mark lands in the right row's next cell and the good rolls into the storehouse; `moved` when the pet did it. */
  private async landMark(row: Kind, moved: boolean) {
    const epoch = this.epoch;
    this.busy = true;
    const l = this.layoutNow!;
    const index = this.tablet.rows[row] - 1;
    const to = this.cellAt(row, index);
    const m = wedgeArt(44);
    const g = this.goodNode;
    m.position.set(g ? g.x : to.x, g ? g.y - 40 : to.y - 100);
    this.board.addChild(m);
    if (moved) {
      void this.ctx.say('rt.moved');
      this.redrawRows();
    }
    await this.ctx.tw.to(
      m.position,
      { x: to.x, y: to.y },
      { duration: moved ? 0.7 : 0.35, ease: ease.inOutSine },
    );
    if (!this.live(epoch)) {
      m.destroy();
      return;
    }
    m.destroy();
    sfx.squish();
    this.redrawRows();
    if (g) {
      const s = l.store!;
      await this.ctx.tw.to(
        g.position,
        { x: s.x + s.w / 2, y: s.y + s.h - 100 },
        { duration: 0.45, ease: ease.inQuad },
      );
      if (!this.live(epoch)) return;
      g.destroy({ children: true });
      this.goodNode = null;
      sfx.tick();
    }
    if (waiting(this.tablet) !== null) {
      this.busy = false;
      void this.arrival();
      return;
    }
    void this.readBackTablet();
  }

  /** The storehouse opens and the goods line up under their rows while the pet reads the tablet. */
  private async readBackTablet() {
    const epoch = this.epoch;
    this.busy = true;
    const l = this.layoutNow!;
    this.redrawStore(true);
    const counts = readBack(this.tablet.delivery);
    const s = l.store!;
    sfx.whoosh();
    let shown = 0;
    for (const kind of KINDS) {
      for (let i = 0; i < counts[kind]; i++) {
        const g = goodArt(kind, 70);
        g.position.set(s.x + s.w / 2, s.y + s.h - 70);
        const cell = this.cellAt(kind, i);
        this.lineupLayer.addChild(g);
        void this.ctx.tw.to(
          g.position,
          { x: cell.x, y: l.lineup.y + (kind === 'sheep' ? 0 : 50) },
          { duration: 0.5, delay: shown * 0.1, ease: ease.outQuad },
        );
        shown++;
      }
    }
    await this.ctx.tw.wait(0.6 + shown * 0.1);
    if (!this.live(epoch)) return;
    await this.ctx.say('rt.read-back', {
      sheep: word(counts.sheep),
      sheepLower: word(counts.sheep).toLowerCase(),
      jars: word(counts.jar),
      jarsLower: word(counts.jar).toLowerCase(),
    });
    if (!this.live(epoch)) return;
    if (this.tabletIndex + 1 >= this.tablets.length) {
      this.celebrate();
      return;
    }
    this.tabletIndex++;
    this.clearLineup();
    this.build();
    void this.ctx.say('rt.next-tablet');
    void this.arrival();
  }

  // ——— Levels 4–5: the yard and the tablet ———

  get tensNow(): TensState {
    return this.tens[this.cartIndex];
  }

  get check(): CheckState {
    return this.checks[this.cartIndex];
  }

  get pairCase(): DisagreeState {
    return this.cases[this.cartIndex];
  }

  /** The cart in the yard: level 4's brief, the cart that came at level 5, or level 6's cart (empty when gone). */
  private get cart(): Cart {
    if (this.brief.id === 'tens') return this.brief.carts[this.cartIndex];
    if (this.brief.id === 'disagree') return cartOf(this.pairCase.cart ?? 0);
    return cartOf(this.check.c);
  }

  /** Where each loose basket stands: level 4's seeded scatter, or one seeded by the delivery at level 5. */
  private get scatter(): number[] {
    if (this.brief.id === 'tens') return this.brief.scatter[this.cartIndex];
    if (this.brief.id === 'disagree') {
      const p = this.pairCase;
      return scatterFor(this.cart.loose, new Rng(p.farm * 41 + p.store * 7 + (p.cart ?? 0)));
    }
    const c = this.check;
    return scatterFor(this.cart.loose, new Rng(c.t * 41 + c.c));
  }

  /** What the tablet says now: her marks at level 4, the farm's at level 5. */
  private get reading(): Reading {
    return this.brief.id === 'tens' ? this.tensNow : shortest(this.check.t);
  }

  private buildYard(l: TabletLayout) {
    const yard = new Container();
    yard.position.set(l.lane.x, l.lane.y);
    yard.addChild(yardArt(l.lane.w, l.lane.h));
    yard.hitArea = new Rectangle(0, 0, l.lane.w, l.lane.h);
    onTap(yard, () => this.countYard(), { cooldown: 300 });
    this.board.addChild(yard);
    this.yardNode = yard;
    const cart = this.cart;
    this.crateNodes = l.crates!.slice(0, cart.crates).map((r, i) => {
      const node = new Container();
      // The crate stands on the yard's ground; opened, its ten baskets show above it.
      node.position.set(r.x + r.w / 2 - l.lane.x, r.y + r.h - l.lane.y);
      node.addChild(crateArt(r.w - 10, r.h - 40, this.openCrate === i));
      node.hitArea = new Rectangle(-r.w / 2, -r.h, r.w, r.h);
      onTap(
        node,
        (e) => {
          e.stopPropagation();
          void this.openCrateAt(i);
        },
        { cooldown: 300 },
      );
      yard.addChild(node);
      return node;
    });
    const b = l.baskets!;
    this.basketNodes = this.scatter.map((slot) => {
      const col = slot % SCATTER_COLS;
      const row = Math.floor(slot / SCATTER_COLS);
      const jitter = ((slot * 37) % 9) - 4;
      const g = basketArt(Math.min(40, b.w / SCATTER_COLS - 4));
      g.position.set(
        b.x - l.lane.x + (col + 0.5) * (b.w / SCATTER_COLS) + jitter,
        b.y - l.lane.y + (row + 1) * (b.h / SCATTER_ROWS) - 6 + jitter / 2,
      );
      yard.addChild(g);
      return g;
    });
    // Level 6, gone: an empty cart stands in the yard.
    if (this.brief.id === 'disagree' && this.pairCase.cart === null) {
      const cart = new Container();
      cart.addChild(cartArt(Math.min(220, b.w * 0.6)));
      cart.position.set(b.x - l.lane.x + b.w / 2, l.lane.h - 30);
      cart.eventMode = 'none';
      yard.addChild(cart);
    }
  }

  // ——— Level 6: two tablets disagree ———

  private buildPair(l: TabletLayout) {
    this.pairNodes = l.pair!.map((r, i) => {
      const node = new Container();
      node.position.set(r.x, r.y);
      node.hitArea = new Rectangle(0, 0, r.w, r.h);
      onTap(node, () => this.readPair(i as 0 | 1), { cooldown: 400 });
      this.board.addChild(node);
      return node;
    });
    const answers: Answer[] = ['farm', 'storehouse'];
    this.pickNodes = l.picks!.map((r, i) => this.answerNode(r, pickArt(r.w), answers[i]));
    this.neitherNode = this.answerNode(l.neither!, neitherArt(l.neither!.w), 'neither');
    this.cantTellNode = this.answerNode(l.cantTell!, cantTellArt(l.cantTell!.w), 'cantTell');
    this.redrawPair();
  }

  private answerNode(r: Rect, art: Container, a: Answer): Container {
    const node = new Container();
    node.position.copyFrom(centre(r));
    node.addChild(art);
    node.hitArea = new Rectangle(-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12);
    onTap(node, () => void this.pickPair(a, node), { cooldown: 300 });
    this.board.addChild(node);
    return node;
  }

  /** Each tablet in shortest form; the one the help lineup is playing against glows. */
  private redrawPair() {
    const l = this.layoutNow;
    if (!l?.pair) return;
    const c = this.pairCase;
    [c.farm, c.store].forEach((n, i) => {
      const node = this.pairNodes[i];
      if (!node) return;
      for (const ch of node.removeChildren()) ch.destroy({ children: true });
      const r = shortest(n);
      node.addChild(
        pairTabletArt(
          l.pair![i].w,
          l.pair![i].h,
          i === 0 ? 'farm' : 'store',
          r.tens,
          r.ones,
          this.linedAgainst === i,
        ),
      );
    });
  }

  /** Tapping a tablet reads it aloud; never counted. */
  readPair(i: 0 | 1) {
    if (this.finished || this.busy || this.brief.id !== 'disagree') return;
    const c = this.pairCase;
    const r = shortest(i === 0 ? c.farm : c.store);
    sfx.pop(7);
    void this.ctx.say('rt.read-tablet', { tens: r.tens, ones: r.ones, n: value(r) });
  }

  /** Picking is the commit: the accepted answer ends the case; anything else is one miss with the pet's reason. */
  private async pickPair(a: Answer, node: Container) {
    if (this.finished || this.busy || this.brief.id !== 'disagree') return;
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    const before = this.pairCase;
    const r = pickAnswer(before, a);
    if (r.result === 'none') return;
    this.cases[this.cartIndex] = r.state;
    const epoch = this.epoch;
    this.busy = true;
    sfx.clunk();
    const c = r.state;
    if (r.result === 'right') {
      if (c.cart === null) {
        sfx.sparkle();
        await this.ctx.say('rt.disagree.cant-tell');
      } else if (a === 'neither') {
        await this.playPairLineups(epoch, false);
        if (!this.live(epoch)) return;
        sfx.sparkle();
        await this.ctx.say('rt.disagree.neither', { f: c.farm, s: c.store, c: c.cart });
      } else {
        const i = a === 'farm' ? 0 : 1;
        this.linedAgainst = i;
        this.redrawPair();
        this.drawLineup(shortest(c.cart), cartOf(c.cart), false, this.layoutNow!.lineups![i]);
        await this.ctx.tw.wait(0.7);
        if (!this.live(epoch)) return;
        sfx.sparkle();
        await this.ctx.say(i === 0 ? 'rt.disagree.farm' : 'rt.disagree.store', { n: c.cart });
      }
      if (!this.live(epoch)) return;
      this.linedAgainst = null;
      void this.nextCart(this.cases.length);
      return;
    }
    sfx.boing();
    const says = a === 'farm' ? c.farm : c.store;
    if (r.reason === 'wrong-tablet') await this.ctx.say('rt.disagree.wrong-tablet', { says, c: c.cart ?? 0 });
    else if (r.reason === 'wrong-neither')
      await this.ctx.say('rt.disagree.wrong-neither', { c: c.cart ?? 0 });
    else if (r.reason === 'wrong-cant') await this.ctx.say('rt.disagree.wrong-cant');
    else await this.ctx.say('rt.disagree.wrong-gone');
    if (!this.live(epoch)) return;
    if (c.lined && !before.lined) {
      await this.pairHelp(epoch);
      if (!this.live(epoch)) return;
    }
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** The help: each tablet's lineup in turn, its leftovers glowing, both held; for gone, the empty cart glows. */
  private async pairHelp(epoch: number) {
    const c = this.pairCase;
    if (c.cart === null) {
      await this.ctx.say('rt.disagree.help');
      return;
    }
    await this.playPairLineups(epoch, true);
    if (!this.live(epoch)) return;
    await this.ctx.say('rt.check.help');
  }

  /** Line the cart up against the farm's tablet, then the storehouse's, each under its own tablet; both stay. */
  private async playPairLineups(epoch: number, glow: boolean) {
    const c = this.pairCase;
    const l = this.layoutNow;
    if (c.cart === null || !l?.lineups) return;
    this.clearLineup();
    for (const i of [0, 1] as const) {
      this.linedAgainst = i;
      this.redrawPair();
      this.drawLineup(shortest(i === 0 ? c.farm : c.store), cartOf(c.cart), glow, l.lineups[i], false);
      sfx.whoosh();
      await this.ctx.tw.wait(this.ctx.demo ? 0.5 : 1.1);
      if (!this.live(epoch)) return;
    }
    this.linedAgainst = null;
    this.redrawPair();
  }

  /** Both lineups at once, as a rebuild redraws the held help. */
  private drawPairLineups(glow: boolean) {
    const c = this.pairCase;
    const l = this.layoutNow;
    if (c.cart === null || !l?.lineups) return;
    this.clearLineup();
    this.drawLineup(shortest(c.farm), cartOf(c.cart), glow, l.lineups[0], false);
    this.drawLineup(shortest(c.store), cartOf(c.cart), glow, l.lineups[1], false);
  }

  private buildTablet(l: TabletLayout) {
    const t = l.tablet!;
    const tablet = new Container();
    tablet.position.set(t.x, t.y);
    tablet.addChild(tabletArt(t.w, t.h, l.strips![0].y - t.y - 8));
    tablet.hitArea = new Rectangle(0, 0, t.w, t.h);
    onTap(tablet, () => this.readTablet(), { cooldown: 400 });
    this.board.addChild(tablet);
    this.tabletNode = tablet;
    const tens = this.brief.id === 'tens';
    this.stripNodes = (['ten', 'one'] as Mark[]).map((mark, i) => {
      const r = l.strips![i];
      const node = new Container();
      node.position.set(r.x - t.x, r.y - t.y);
      if (tens) {
        node.hitArea = new Rectangle(0, 0, r.w, r.h);
        onTap(
          node,
          (e) => {
            e.stopPropagation();
            this.liftMark(mark);
          },
          { cooldown: 150 },
        );
      } else node.eventMode = 'none';
      tablet.addChild(node);
      return node;
    });
    if (tens) {
      this.stampNodes = (['ten', 'one'] as Mark[]).map((mark, i) => {
        const r = l.stamps![i];
        const node = new Container();
        node.position.copyFrom(centre(r));
        node.addChild(stampArt(r.w, r.h, mark));
        node.hitArea = new Rectangle(-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12);
        onTap(node, () => this.pressStamp(mark), { cooldown: 150 });
        this.board.addChild(node);
        return node;
      });
      const h = l.handIn!;
      const hand = new Container();
      hand.position.copyFrom(centre(h));
      hand.addChild(handInArt(h.w, h.h));
      hand.hitArea = new Rectangle(-h.w / 2 - 8, -h.h / 2 - 8, h.w + 16, h.h + 16);
      onTap(hand, () => void this.handInTablet(), { cooldown: 400 });
      this.board.addChild(hand);
      this.handInNode = hand;
    } else {
      this.verdictNodes = CART_VERDICTS.map((v, i) => {
        const r = l.verdicts![i];
        const node = new Container();
        node.position.copyFrom(centre(r));
        node.hitArea = new Rectangle(-r.w / 2 - 6, -r.h / 2 - 6, r.w + 12, r.h + 12);
        onTap(node, () => void this.pickVerdict(v), { cooldown: 300 });
        this.board.addChild(node);
        return node;
      });
      this.numberNodes = [1, 2, 3].map((n, i) => {
        const r = l.numbers![i];
        const node = new Container();
        node.position.copyFrom(centre(r));
        node.addChild(numberArt(n, r.w));
        node.hitArea = new Rectangle(-r.w / 2 - 4, -r.h / 2 - 4, r.w + 8, r.h + 8);
        onTap(node, () => void this.pickNumber(n), { cooldown: 300 });
        this.board.addChild(node);
        return node;
      });
    }
    this.redrawTablet();
  }

  /** The strips from the model; at level 5 the verdicts show which is chosen and the numbers only while short or extra is open. */
  private redrawTablet() {
    const l = this.layoutNow;
    if (!l?.strips) return;
    const r = this.reading;
    (['ten', 'one'] as Mark[]).forEach((mark, i) => {
      const node = this.stripNodes[i];
      if (!node) return;
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(stripArt(l.strips![i].w, l.strips![i].h, mark, mark === 'ten' ? r.tens : r.ones));
    });
    if (this.brief.id !== 'check') return;
    const c = this.check;
    this.verdictNodes.forEach((node, i) => {
      for (const ch of node.removeChildren()) ch.destroy({ children: true });
      node.addChild(verdictArt(CART_VERDICTS[i], l.verdicts![i].w, c.open === CART_VERDICTS[i]));
    });
    // The numbers stand beside the open verdict.
    const open = c.open ? CART_VERDICTS.indexOf(c.open) : -1;
    this.numberNodes.forEach((node, i) => {
      node.visible = open >= 0;
      node.eventMode = open >= 0 ? 'static' : 'none';
      const at = l.numbers![i];
      node.position.set(at.x + at.w / 2, at.y + at.h / 2);
      if (open >= 0) node.alpha = 1;
    });
  }

  /** The rect the level-4 glow rings: the next step toward the fewest marks. */
  private tensGlowRect(): Rect | null {
    const l = this.layoutNow;
    if (!l?.strips) return null;
    const h = tensHint(this.tensNow);
    if (h === 'handIn') return l.handIn!;
    if (h === 'liftTen') return l.strips[0];
    if (h === 'liftOne') return l.strips[1];
    return l.stamps![h === 'stampTen' ? 0 : 1];
  }

  private tensTarget(h: ReturnType<typeof tensHint>): Container {
    if (h === 'handIn') return this.handInNode!;
    if (h === 'liftTen') return this.stripNodes[0];
    if (h === 'liftOne') return this.stripNodes[1];
    return this.stampNodes[h === 'stampTen' ? 0 : 1];
  }

  /** The ghost finger's spot for a step: strips are drawn from their top-left, so it aims at their middle. */
  private tensSpot(h: ReturnType<typeof tensHint>) {
    const on = this.tensTarget(h);
    const strip =
      h === 'liftTen' ? this.layoutNow!.strips![0] : h === 'liftOne' ? this.layoutNow!.strips![1] : null;
    return strip ? { on, x: strip.w / 2, y: strip.h / 2 } : { on };
  }

  /** Tapping the tablet's face reads it aloud; never counted. */
  readTablet() {
    if (this.finished || this.busy || !this.tabletNode) return;
    const r = this.reading;
    sfx.pop(7);
    void this.ctx.say('rt.read-tablet', { tens: r.tens, ones: r.ones, n: value(r) });
  }

  /** Tapping a crate opens it for a moment and counts its ten; never counted. */
  private async openCrateAt(i: number) {
    if (this.finished || this.busy) return;
    // Only this crate's art changes, so nothing else on the board (and no running commit) is rebuilt.
    const node = this.crateNodes[i];
    this.openCrate = i;
    this.redrawCrate(node, true);
    sfx.pop(8);
    await this.ctx.say('rt.crate-ten');
    await this.ctx.tw.wait(this.ctx.demo ? 0.3 : 0.8);
    if (!this.alive || this.openCrate !== i) return;
    this.openCrate = -1;
    // A rebuild meanwhile made a new node for this crate; close whichever stands there now.
    const now = this.crateNodes[i];
    if (now) this.redrawCrate(now, false);
  }

  private redrawCrate(node: Container, open: boolean) {
    const r = this.layoutNow?.crates?.[0];
    if (!r || node.destroyed) return;
    for (const c of node.removeChildren()) c.destroy({ children: true });
    node.addChild(crateArt(r.w - 10, r.h - 40, open));
  }

  /** Level 4: tapping the yard makes the pet count it, crates by tens then each loose basket with a bounce; never counted. */
  private async countYard() {
    if (this.finished || this.busy || this.brief.id !== 'tens') return;
    const epoch = this.epoch;
    this.busy = true;
    this.yardCounted = true;
    let n = 0;
    const bounce = (node: Container) => {
      const y = node.y;
      void this.ctx.tw
        .to(node.position, { y: y - 16 }, { duration: 0.12 })
        .then(() => this.ctx.tw.to(node.position, { y }, { duration: 0.18, ease: ease.inQuad }));
    };
    for (const crate of this.crateNodes) {
      n += 10;
      bounce(crate);
      sfx.marimba(2, 0.4);
      await this.ctx.say('rt.number', { n });
      if (!this.live(epoch)) return;
    }
    for (const basket of this.basketNodes) {
      n += 1;
      bounce(basket);
      sfx.marimba(4 + (n % 5), 0.3);
      await this.ctx.say('rt.number', { n });
      if (!this.live(epoch)) return;
    }
    await this.ctx.say('rt.yard-count', { n });
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  pressStamp(mark: Mark) {
    if (this.finished || this.busy || this.brief.id !== 'tens') return;
    const node = this.stampNodes[mark === 'ten' ? 0 : 1];
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    const { state, capped } = stamp(this.tensNow, mark);
    if (capped) {
      sfx.pop(3);
      void this.ctx.tw
        .to(node, { rotation: 0.12 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.25, ease: ease.outElastic }));
      return;
    }
    this.tens[this.cartIndex] = state;
    // A low thup for a ten, a high one for a one.
    sfx.marimba(mark === 'ten' ? 0 : 7, 0.4);
    this.redrawTablet();
  }

  liftMark(mark: Mark) {
    if (this.finished || this.busy || this.brief.id !== 'tens') return;
    const before = this.tensNow;
    this.tens[this.cartIndex] = lift(before, mark);
    sfx.pop(5);
    this.redrawTablet();
  }

  /**
   * "Show me how" at level 2 replays the lesson while the ball has no marks yet, and at level 4 while her tablet is empty, so
   * it never wipes her marks.
   */
  showLesson() {
    if (this.finished || this.busy || this.teaching) return;
    if (this.brief.id === 'envelope') {
      if (this.filled && markCount(this.envelope) === 0) void this.teachMarks();
      return;
    }
    if (this.brief.id !== 'tens') return;
    const t = this.tensNow;
    if (t.tens || t.ones || this.cart.crates < 1) return;
    void this.teachTens();
  }

  /**
   * Preschool and pre-K (guided), level 2 (docs/definitions/pet-lessons.md): one mark for each token. The ball opens so the
   * tokens show; the pet hops the first token and presses a mark for it, then the second (watch). Together: the third token
   * hops, its cell glows and the pet waits for her press. Then the ball closes and she marks the rest and cracks it. The pet's
   * marks stay hers (a faded example); nothing in it is a miss or a hint.
   */
  private async teachMarks() {
    if (this.brief.id !== 'envelope' || !this.filled || this.finished || this.busy || this.teaching) return;
    if (markCount(this.envelope) > 0 || this.envelope.matched) return;
    const epoch = this.epoch;
    this.teaching = true;
    this.busy = true;
    this.peekLeft = 0;
    try {
      await this.ctx.teach?.(true);
      if (!this.live(epoch)) return;
      this.opened = true;
      this.redrawBall();
      await this.lineUpTokens(epoch, true);
      if (!this.live(epoch)) return;
      await this.ctx.say('rtlesson2.look', { n: 2 });
      if (!this.live(epoch)) return;
      // Watch: a hop for each token, and a mark for it.
      for (let i = 0; i < 2; i++) {
        await this.hopToken(i, epoch);
        if (!this.live(epoch)) return;
        this.envelopes[this.envelopeIndex] = press(this.envelope, i);
        sfx.marimba(2 + i, 0.35);
        this.redrawBall();
        await this.ctx.say('rtlesson2.pair', { n: i + 1 });
        if (!this.live(epoch)) return;
      }
      // Together: the third token hops and its mark is hers to press (any cell counts).
      void this.hopToken(2, epoch);
      this.lessonCell = this.envelope.marks.indexOf(false);
      this.busy = false;
      await this.ctx.say('rtlesson2.together', { n: 3 });
      let quiet = 0;
      while (this.live(epoch) && markCount(this.envelope) < 3) {
        await this.ctx.tw.wait(0.25);
        quiet += 0.25;
        if (quiet >= 8 && this.live(epoch) && markCount(this.envelope) === 2) {
          quiet = 0;
          void this.hopToken(2, epoch);
          await this.ctx.say('rtlesson2.together', { n: 3 });
        }
      }
      if (!this.live(epoch)) return;
      this.lessonCell = -1;
      this.busy = true;
      sfx.sparkle();
      await this.ctx.say('rtlesson2.yes', { n: 3 });
      if (!this.live(epoch)) return;
      const left = this.envelope.tokens - markCount(this.envelope);
      if (left > 1) await this.ctx.say('rtlesson2.you', { n: left });
      else if (left === 1) await this.ctx.say('rtlesson2.you1', { n: this.envelope.tokens });
      else await this.ctx.say('rtlesson2.crack', { n: this.envelope.tokens });
      if (!this.live(epoch)) return;
      await this.lineUpTokens(epoch, false);
      if (!this.live(epoch)) return;
      await this.ctx.teach?.(false);
    } finally {
      this.teaching = false;
      this.lessonCell = -1;
      if (this.alive && !this.finished && epoch === this.epoch) {
        void this.lineUpTokens(epoch, false, true);
        this.opened = false;
        this.busy = false;
        this.redrawBall();
        if (this.relayout) this.build();
      } else if (this.alive && !this.finished) {
        // A rotation rebuilt the board mid-lesson: the ball closes again, the pet walks off and play goes on.
        void this.ctx.teach?.(false);
        this.opened = false;
        this.busy = false;
        this.redrawBall();
      }
    }
  }

  /**
   * The lesson lifts the ball's tokens into a row above it, so each one can be seen and matched with its mark, and puts them
   * back in the ball when it hands over (`now` puts them back at once).
   */
  private async lineUpTokens(epoch: number, up: boolean, now = false) {
    const ball = this.ballNode;
    const r = this.layoutNow?.ball;
    if (!ball || !r) return;
    const n = this.insideNodes.length;
    const step = Math.min(64, (r.w - 40) / Math.max(1, n - 1));
    const moves = this.insideNodes.map((t, i) => {
      if (t.destroyed) return Promise.resolve();
      if (up) this.board.addChild(t);
      else this.board.addChildAt(t, this.board.getChildIndex(ball));
      const to = up
        ? { x: ball.x - (step * (n - 1)) / 2 + i * step, y: ball.y - r.h / 2 - 34 }
        : this.insideAt(i);
      if (now) {
        this.ctx.tw.kill(t.position);
        t.position.set(to.x, to.y);
        return Promise.resolve();
      }
      return this.ctx.tw.to(t.position, to, { duration: 0.4, delay: i * 0.06, ease: ease.inOutSine });
    });
    await Promise.all(moves);
    if (!this.live(epoch)) return;
  }

  /** A token inside the open ball hops once, so the pet's words point at it. */
  private async hopToken(i: number, epoch: number) {
    const t = this.insideNodes[i];
    if (!t || t.destroyed) return;
    const y = t.y;
    await this.ctx.tw.to(t.position, { y: y - 22 }, { duration: 0.18, ease: ease.outQuad });
    if (!this.live(epoch) || t.destroyed) return;
    await this.ctx.tw.to(t.position, { y }, { duration: 0.22, ease: ease.inQuad });
  }

  /**
   * School (explain), level 4 (docs/definitions/pet-lessons.md): a ten is one big mark. The pet opens the first crate and
   * presses a small mark for each of its ten baskets, counting, then says that is slow; it lifts the ten small marks and
   * presses one big mark in their place, "the same ten". That big mark stays as the first crate's mark (a faded example)
   * and she marks the rest. Nothing in it is a miss or a hint; touches wait while it plays.
   */
  private async teachTens() {
    if (this.brief.id !== 'tens') return;
    const epoch = this.epoch;
    this.busy = true;
    await this.ctx.teach?.(true);
    if (!this.live(epoch)) return;
    const n = cartCount(this.cart);
    await this.ctx.say('rtlesson.think', { n });
    if (!this.live(epoch)) return;
    const crate = this.crateNodes[0];
    if (crate) {
      this.openCrate = 0;
      this.redrawCrate(crate, true);
    }
    // Ten small marks, one for each basket in the crate.
    for (let i = 1; i <= 10; i++) {
      this.tens[this.cartIndex] = { ...this.tensNow, ones: i };
      sfx.marimba(7, 0.3);
      this.redrawTablet();
      await this.ctx.tw.wait(0.28);
      if (!this.live(epoch)) return;
    }
    await this.ctx.say('rtlesson.slow', { n: 10 });
    if (!this.live(epoch)) return;
    // The ten small marks lift, and one big mark stands for them.
    for (let i = 9; i >= 0; i--) {
      this.tens[this.cartIndex] = { ...this.tensNow, ones: i };
      this.redrawTablet();
      await this.ctx.tw.wait(0.06);
      if (!this.live(epoch)) return;
    }
    sfx.whoosh();
    this.tens[this.cartIndex] = { ...this.tensNow, tens: 1, ones: 0 };
    sfx.marimba(0, 0.4);
    this.redrawTablet();
    await this.ctx.say('rtlesson.big', { n: 10 });
    if (!this.live(epoch)) return;
    if (crate && !crate.destroyed) this.redrawCrate(crate, false);
    this.openCrate = -1;
    await this.ctx.say('rtlesson.you', { n });
    if (!this.live(epoch)) return;
    await this.ctx.teach?.(false);
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** Hand in is level 4's one commit: the goods line up under the marks while the pet reads both. */
  private async handInTablet() {
    if (this.finished || this.busy || this.brief.id !== 'tens' || !this.handInNode) return;
    const epoch = this.epoch;
    this.busy = true;
    const node = this.handInNode;
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    const hers: Reading = { tens: this.tensNow.tens, ones: this.tensNow.ones };
    const { state, result } = handIn(this.tensNow);
    this.tens[this.cartIndex] = state;
    sfx.clunk();
    const n = state.n;
    if (result === 'longer') {
      // Right as it is; then ten small marks slide together into one big mark.
      sfx.sparkle();
      await this.ctx.say('rt.tens.longer', { n });
      if (!this.live(epoch)) return;
      this.redrawTablet();
      sfx.whoosh();
      await this.ctx.say('rt.tens.shorter-way');
      if (!this.live(epoch)) return;
    }
    const mismatched = this.drawLineup(result === 'wrong' ? hers : state, this.cart, false);
    await this.ctx.tw.wait(0.7);
    if (!this.live(epoch)) return;
    if (result !== 'wrong') {
      sfx.sparkle();
      await this.ctx.say('rt.tens.match', { tens: state.tens, ones: state.ones, n });
      if (!this.live(epoch)) return;
      void this.nextCart(this.tens.length);
      return;
    }
    sfx.boing();
    for (const t of mismatched) {
      void this.ctx.tw
        .to(t, { rotation: 0.3 }, { duration: 0.15 })
        .then(() => this.ctx.tw.to(t, { rotation: -0.3 }, { duration: 0.3 }))
        .then(() => this.ctx.tw.to(t, { rotation: 0 }, { duration: 0.15 }));
    }
    await this.ctx.say('rt.tens.wrong', { says: value(hers), n });
    if (!this.live(epoch)) return;
    // The tablet comes back with her marks kept.
    this.clearLineup();
    this.busy = false;
    if (state.glowing) void this.ctx.say('rt.tens.help');
    if (this.relayout) this.build();
  }

  /** Level 5: a verdict button says its name; Right commits, short and extra open the numbers. */
  private async pickVerdict(v: CartVerdict) {
    if (this.finished || this.busy || this.brief.id !== 'check') return;
    const node = this.verdictNodes[CART_VERDICTS.indexOf(v)];
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    void this.ctx.say(`rt.verdict.${v}` as LineId);
    const r = chooseVerdict(this.check, v);
    this.checks[this.cartIndex] = r.state;
    if (r.result === 'none') {
      sfx.pop(7);
      this.redrawTablet();
      return;
    }
    await this.settleCheck(r.result === 'right');
  }

  private async pickNumber(n: number) {
    if (this.finished || this.busy || this.brief.id !== 'check' || !this.check.open) return;
    const node = this.numberNodes[n - 1];
    node.scale.set(0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    const r = chooseNumber(this.check, n);
    this.checks[this.cartIndex] = r.state;
    await this.settleCheck(r.result === 'right');
  }

  private async settleCheck(right: boolean) {
    const epoch = this.epoch;
    this.busy = true;
    this.redrawTablet();
    const c = this.check;
    if (right) {
      this.drawLineup(shortest(c.t), cartOf(c.c), false);
      await this.ctx.tw.wait(0.7);
      if (!this.live(epoch)) return;
      sfx.sparkle();
      const want = verdictFor(c.t, c.c);
      await this.ctx.say(
        want.verdict === 'right' ? 'rt.check.right.same' : (`rt.check.right.${want.verdict}` as LineId),
        { t: c.t, c: c.c, by: want.by },
      );
      if (!this.live(epoch)) return;
      void this.nextCart(this.checks.length);
      return;
    }
    sfx.boing();
    await this.ctx.say('rt.check.wrong', { t: c.t });
    if (!this.live(epoch)) return;
    if (c.lined) {
      // The lineup plays and holds while she answers again.
      this.drawLineup(shortest(c.t), cartOf(c.c), true);
      await this.ctx.say('rt.check.help');
      if (!this.live(epoch)) return;
    }
    this.busy = false;
    if (this.relayout) this.build();
  }

  /** The next cart rolls into the yard, or the round is done. */
  private async nextCart(count: number) {
    if (this.cartIndex + 1 >= count) {
      this.celebrate();
      return;
    }
    this.cartIndex++;
    this.yardCounted = false;
    this.openCrate = -1;
    this.linedAgainst = null;
    this.clearLineup();
    this.busy = false;
    this.build();
    sfx.ratchet(3);
    if (this.brief.id === 'disagree' && this.pairCase.cart === null) {
      const alive = () => this.alive && !this.finished;
      void this.ctx.say('rt.next-cart').then(() => {
        if (alive()) void this.ctx.say('rt.disagree.gone');
      });
      return;
    }
    void this.ctx.say('rt.next-cart');
  }

  /**
   * The goods under the marks: each ten-mark over a crate (or its loose baskets, with empty places), each small mark over a
   * basket or an empty place, then any extra baskets. `glow` lights what does not match. Returns the mismatched pieces.
   */
  private drawLineup(r: Reading, cart: Cart, glow: boolean, into?: Rect, clear = true): Container[] {
    if (clear) this.clearLineup();
    const l = this.layoutNow;
    if (!l) return [];
    const area = into ?? l.lineup;
    const before = this.lineupLayer.children.length;
    const lu = lineUp(r, cart);
    const TEN = 2.4;
    const units = lu.tens.length * TEN + lu.ones.length + (lu.extra > 0 ? lu.extra + 0.6 : 0);
    const step = Math.min(46, (area.w - 20) / Math.max(1, units));
    const odd: Container[] = [];
    const lit = (c: Container) => {
      if (glow) {
        const g = new Graphics()
          .circle(0, -step * 0.35, step * 0.55)
          .fill({ color: swatch.yellow.fill, alpha: 0.6 });
        c.addChildAt(g, 0);
      }
      odd.push(c);
    };
    let x = area.x + 10;
    const markY = area.y + 22;
    const goodsY = area.y + area.h - 8;
    for (const t of lu.tens) {
      const w = step * TEN;
      const m = tenWedgeArt(Math.min(44, w * 0.7));
      m.position.set(x + w / 2, markY);
      this.lineupLayer.addChild(m);
      if (t.crate) {
        const crate = crateArt(w - 6, Math.min(50, step * 1.2));
        crate.position.set(x + w / 2, goodsY);
        this.lineupLayer.addChild(crate);
      } else {
        // Ten places in a 5 × 2 block, filled with what loose baskets there are.
        for (let i = 0; i < 10; i++) {
          const px = x + ((i % 5) + 0.5) * (w / 5);
          const py = goodsY - (i < 5 ? 0 : step * 0.5);
          const c = new Container();
          c.position.set(px, py);
          if (i < t.filled) c.addChild(basketArt(w / 5 - 2));
          else {
            c.addChild(new Graphics().circle(0, -w / 14, w / 14).stroke({ width: 3, color: ink }));
            lit(c);
          }
          this.lineupLayer.addChild(c);
        }
      }
      x += w;
    }
    for (const filled of lu.ones) {
      const m = wedgeArt(Math.min(28, step * 0.7));
      m.position.set(x + step / 2, markY);
      this.lineupLayer.addChild(m);
      const c = new Container();
      c.position.set(x + step / 2, goodsY);
      if (filled) c.addChild(basketArt(step * 0.85));
      else {
        c.addChild(new Graphics().circle(0, -step * 0.3, step * 0.3).stroke({ width: 3, color: ink }));
        lit(c);
      }
      this.lineupLayer.addChild(c);
      x += step;
    }
    x += step * 0.6;
    for (let i = 0; i < lu.extra; i++) {
      const c = new Container();
      c.position.set(x + step / 2, goodsY);
      c.addChild(basketArt(step * 0.85));
      lit(c);
      this.lineupLayer.addChild(c);
      x += step;
    }
    for (const c of this.lineupLayer.children.slice(before)) {
      c.scale.set(0.4);
      void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    }
    return odd;
  }

  // ——— Finishing and help ———

  /** The pet's Help: at level 1 the ask again (free); at levels 2–6 the help, the part's one hint if not yet spent. */
  askForHint() {
    if (this.finished) return;
    if (this.brief.id === 'tokens') {
      void this.ctx.instruct('rt.instruct.1');
      return;
    }
    if (this.busy || this.teaching) return;
    if (this.brief.id === 'envelope') {
      this.envelopes[this.envelopeIndex] = askEnvelope(this.envelope);
      this.redrawBall();
      void this.ctx.say(markCount(this.envelope) === this.envelope.tokens ? 'rt.help.crack' : 'rt.help.cell');
      return;
    }
    if (this.brief.id === 'tens') {
      if (this.tensNow.done) return;
      this.tens[this.cartIndex] = askTens(this.tensNow);
      void this.ctx.say('rt.tens.help');
      return;
    }
    if (this.brief.id === 'check') {
      if (this.check.done) return;
      this.checks[this.cartIndex] = askCheck(this.check);
      this.drawLineup(shortest(this.check.t), cartOf(this.check.c), true);
      void this.ctx.say('rt.check.help');
      return;
    }
    if (this.brief.id === 'disagree') {
      const c = this.pairCase;
      if (c.done) return;
      const first = !c.lined;
      this.cases[this.cartIndex] = askDisagree(c);
      if (!first) return;
      const epoch = this.epoch;
      this.busy = true;
      void this.pairHelp(epoch).then(() => {
        if (!this.live(epoch)) return;
        this.busy = false;
        if (this.relayout) this.build();
      });
      return;
    }
    this.tablets[this.tabletIndex] = askTablet(this.tablet);
    this.redrawRows();
    const good = waiting(this.tablet);
    if (good) void this.ctx.say(`rt.help.${good}` as LineId);
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    if (this.brief.id === 'tokens' && this.pen && !this.busy && !this.finished) {
      const was = this.idle >= IDLE_GLOW;
      this.idle += dt;
      if (!was && this.idle >= IDLE_GLOW) this.redrawJar();
    }
    if (this.peekLeft > 0) {
      this.peekLeft -= dt;
      if (this.peekLeft <= 0) {
        this.peekLeft = 0;
        this.redrawBall();
      }
    }
    this.glow.clear();
    if (this.finished || !this.layoutNow) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    if (this.brief.id === 'envelope' && this.teaching && this.lessonCell >= 0) {
      const c = this.layoutNow.cells![this.lessonCell];
      this.glow
        .roundRect(c.x - 8 * r, c.y - 8 * r, c.w + 16 * r, c.h + 16 * r, 24)
        .stroke({ width: 8, color: swatch.yellow.fill });
    }
    if (this.brief.id === 'envelope' && this.envelope.glowing && !this.busy) {
      const h = hintFor(this.envelope);
      if (h) {
        const c = this.layoutNow.cells![h.cell];
        this.glow
          .roundRect(c.x - 8 * r, c.y - 8 * r, c.w + 16 * r, c.h + 16 * r, 24)
          .stroke({ width: 8, color: swatch.yellow.fill });
      } else if (this.crackNode) {
        const c = this.layoutNow.crack!;
        this.glow
          .roundRect(c.x - 10 * r, c.y - 10 * r, c.w + 20 * r, c.h + 20 * r, 30)
          .stroke({ width: 8, color: swatch.yellow.fill });
      }
    }
    if (
      this.brief.id === 'disagree' &&
      this.pairCase.lined &&
      this.pairCase.cart === null &&
      !this.pairCase.done &&
      this.layoutNow.lane
    ) {
      // Gone: the empty cart glows while the help holds.
      const y = this.layoutNow.lane;
      const b = this.layoutNow.baskets!;
      const w = Math.min(220, b.w * 0.6) + 40;
      this.glow
        .roundRect(b.x + b.w / 2 - w / 2 - 6 * r, y.y + y.h - 110 - 6 * r, w + 12 * r, 100 + 12 * r, 28)
        .stroke({ width: 8, color: swatch.yellow.fill });
    }
    if (this.brief.id === 'tens' && this.tensNow.glowing && !this.busy) {
      const c = this.tensGlowRect();
      if (c)
        this.glow
          .roundRect(c.x - 10 * r, c.y - 10 * r, c.w + 20 * r, c.h + 20 * r, 28)
          .stroke({ width: 8, color: swatch.yellow.fill });
    }
    const glowRow = this.brief.id === 'rows' ? this.glowRow() : null;
    if (glowRow && !this.busy) {
      const i = KINDS.indexOf(glowRow);
      const row = this.layoutNow.rows![i];
      this.glow
        .roundRect(row.x - 8 * r, row.y - 8 * r, SIGN + 16 * r, row.h + 16 * r, 24)
        .stroke({ width: 8, color: swatch.yellow.fill });
    }
  }

  /**
   * The ghost finger: the jar for each sheep then the tip; peek, one mark per token, Crack; each good's row; the yard, the
   * stamps toward the fewest marks, Hand in; the cart's verdict, then its number; the accepted tablet, neither or can't tell.
   * Never a wrong answer.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    if (this.teaching) return null;
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    if (this.brief.id === 'tokens') {
      if (!this.pen || this.pen.walking || this.pen.tipped) return null;
      return this.jarNode ? { tap: { on: this.jarNode, y: -this.layoutNow.jar!.h / 2 }, pause: 0.5 } : null;
    }
    if (this.brief.id === 'envelope') {
      const e = this.envelope;
      if (!this.peeked && this.ballNode)
        return { tap: { on: this.ballNode, y: -this.layoutNow.ball!.h / 2 + 36 }, pause: 1.1 };
      const h = hintFor(e);
      if (h) return { tap: { on: this.cellNodes[h.cell] }, pause: 0.4 };
      return this.crackNode ? { tap: { on: this.crackNode }, pause: 0.5 } : null;
    }
    if (this.brief.id === 'tens') {
      const s = this.tensNow;
      if (s.done) return null;
      if (!this.yardCounted && this.yardNode)
        return {
          tap: {
            on: this.yardNode,
            x: this.layoutNow.baskets!.x + this.layoutNow.baskets!.w / 2 - this.yardNode.x,
            y: this.layoutNow.lane.h / 2,
          },
          pause: 0.6,
        };
      return { tap: this.tensSpot(tensHint(s)), pause: 0.4 };
    }
    if (this.brief.id === 'check') {
      const c = this.check;
      if (c.done) return null;
      const want = verdictFor(c.t, c.c);
      if (want.verdict !== 'right' && c.open === want.verdict)
        return { tap: { on: this.numberNodes[want.by - 1] }, pause: 0.6 };
      return { tap: { on: this.verdictNodes[CART_VERDICTS.indexOf(want.verdict)] }, pause: 0.9 };
    }
    if (this.brief.id === 'disagree') {
      const c = this.pairCase;
      if (c.done) return null;
      const a = answerFor(c);
      const node =
        a === 'farm'
          ? this.pickNodes[0]
          : a === 'storehouse'
            ? this.pickNodes[1]
            : a === 'neither'
              ? this.neitherNode
              : this.cantTellNode;
      return node ? { tap: { on: node }, pause: 1.2 } : null;
    }
    const good = waiting(this.tablet);
    if (good === null) return null;
    return { tap: { on: this.rowNodes[KINDS.indexOf(good)] }, pause: 0.5 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => {
  // The brief is drawn once, here, so the seeded round is the same whichever class plays it.
  const brief = briefFor(ctx.level, ctx.rng);
  return brief.id === 'rebus' || brief.id === 'determinative'
    ? new SignTablets(ctx, brief)
    : new RiverTablets(ctx, brief);
};
