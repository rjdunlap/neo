import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { rangeFor } from '../../progress/difficulty';
import { RoundButton } from '../../ui/buttons';
import { crossIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import { tile, WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { TwoPictures } from './compare';
import { LineUp } from './line';
import {
  BLOCK_H,
  COL_W,
  columnX,
  graphBase,
  LESSON_GRAPH,
  LESSON_SEED,
  LEVELS,
  claimBars,
  claimLayout,
  STAMP_R,
  STAMPS,
  stampWhy,
  UPRIGHT_LIFT,
  type Claim,
  type Stamp,
} from './logic';
import {
  barsFor,
  cardLayout,
  choicesFor,
  graphMove,
  GROUP_GAP,
  groupSpots,
  makeGraph,
  meadowArea,
  meadowSpots,
  MEADOWS,
  planFor,
  prebuilt,
  questionsFor,
  sameHint,
  sameTap,
  tallerCount,
  tallyMove,
  whyBlocks,
  type Graph,
  type GraphPlan,
  type Question,
} from './logic';

const COLORS: ColorName[] = ['orange', 'teal', 'pink', 'purple'];
const NAMES: Partial<Record<CritterName, string>> = {
  duck: 'ducks',
  pig: 'pigs',
  bunny: 'bunnies',
  cat: 'cats',
  cow: 'cows',
  dog: 'dogs',
  bear: 'bears',
};
/** Seconds of a quiet board in the lesson before the critters still to add glow and the pet asks for them. */
const LESSON_NUDGE = 6;
/** How far a bar lifts when it is the first pick of "which two are the same?". */
const LIFT = 14;

function checkArt(): Graphics {
  return new Graphics()
    .moveTo(-20, 0)
    .lineTo(-6, 16)
    .lineTo(22, -16)
    .stroke({ width: 10, color: 0xffffff, cap: 'round', join: 'round' });
}

/** A group of five tally marks centred on (x, y): four lines and one across. */
function tallyGroup(g: Graphics, x: number, y: number, color: number, size = 1) {
  const half = 18 * size;
  for (let k = 0; k < 4; k++)
    g.moveTo(x + (k - 1.5) * 9 * size, y - half).lineTo(x + (k - 1.5) * 9 * size, y + half);
  g.stroke({ width: 5 * size, color, cap: 'round' });
  g.moveTo(x - 20 * size, y + half - 4 * size)
    .lineTo(x + 20 * size, y - half + 4 * size)
    .stroke({ width: 6 * size, color, cap: 'round' });
}

/** Level 11's stamps: yes is a check on green, no a cross on red, and "the graph can't say" a little graph with a question. */
const STAMP_LOOK: Record<Stamp, ColorName> = { yes: 'green', no: 'red', cant: 'purple' };

function stampArt(stamp: Stamp): Container {
  if (stamp === 'yes') return checkArt();
  if (stamp === 'no') {
    const x = crossIcon(0xffffff);
    x.scale.set(1.25);
    return x;
  }
  const c = new Container();
  const g = new Graphics();
  [14, 26, 20].forEach((n, i) => g.roundRect(-30 + i * 14, 18 - n, 10, n, 3).fill(0xffffff));
  g.moveTo(-34, 20).lineTo(14, 20).stroke({ width: 3, color: 0xffffff, cap: 'round' });
  c.addChild(g);
  const q = label('?', 40, 0xffffff);
  q.position.set(24, -2);
  c.addChild(q);
  return c;
}

/** What a can't-say claim is about, drawn beside the face: a flag for first, an apple for hungriest, a moon for sleepiest. */
function aboutArt(about: string): Graphics {
  const g = new Graphics();
  if (about === 'first') {
    g.moveTo(-14, 34).lineTo(-14, -34).stroke({ width: 6, color: wood.line, cap: 'round' });
    g.moveTo(-12, -32)
      .lineTo(30, -18)
      .lineTo(-12, -4)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line });
  } else if (about === 'hungriest') {
    g.circle(-10, 6, 22).circle(10, 6, 22).fill(swatch.red.fill).stroke({ width: 3, color: swatch.red.line });
    g.moveTo(0, -14).lineTo(4, -30).stroke({ width: 5, color: wood.line, cap: 'round' });
    g.ellipse(16, -26, 10, 5).fill(swatch.green.fill);
  } else {
    g.circle(0, 0, 30).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
    g.circle(14, -10, 26).fill(0xffffff);
  }
  return g;
}

/** Which spoken lines a key uses: pairs when a block is two, fives when it is a group of five tally marks. */
const keyed = (per: number) => (per === 5 ? 'fives' : 'pairs');

/** The key of a graph where a block stands for more than one critter: a block, "=", and that many dots (or, for five, a tally group like the cards'). */
function keyArt(per: number): Container {
  const c = new Container();
  c.addChild(tile(124, 100, 'white'));
  // A plain grey block: it stands for a block of any column.
  c.addChild(
    new Graphics().roundRect(-36, -34, 72, 30, 7).fill(0xdde3ea).stroke({ width: 3, color: 0x8a97a6 }),
  );
  const eq = label('=', 34, ink);
  eq.position.set(-44, 24);
  c.addChild(eq);
  const dots = new Graphics();
  if (per === 5) tallyGroup(dots, 14, 24, ink, 0.85);
  else for (let k = 0; k < per; k++) dots.circle(-4 + k * 30, 24, 11).fill(ink);
  c.addChild(dots);
  c.eventMode = 'none';
  return c;
}

class PictureGraph implements Game {
  readonly plan: GraphPlan;
  graph!: Graph;
  /** Blocks in each column. */
  bars: number[] = [];
  tallies: number[] = [];
  phase: 'tally' | 'graph' = 'graph';
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  questions: Question[] = [];
  q = 0;
  /**
   * The next question's ask, waiting behind a right answer's or a built graph's line (U7 R4): said when the line ends,
   * at her first answering tap (which is not judged, since the question is only spoken) or by the guide.
   */
  private unasked: (() => unknown) | null = null;
  readonly columns: Container[] = [];
  readonly pads: { n: number; node: Container }[] = [];
  readonly check: RoundButton;

  private readonly backdrop: Backdrop;
  private readonly meadow = new Container();
  private readonly chart = new Container();
  private readonly blocks = new Graphics();
  private readonly glow = new Graphics();
  /** Shown when a block stands for more than one critter. */
  private readonly key: Container;
  private critters: { kind: number; node: Critter }[] = [];
  /** Level 9: the tally cards that stand where the meadow was. */
  private readonly cards = new Container();
  private view: View;
  private wrongs = 0;
  /** Hint: the column whose critters glow, or the column/pad to tap. */
  private hint: number | null = null;
  private clock = 0;
  /** While the blocks above the shorter bar are counted aloud, the hint stays drawn. */
  private counting = false;
  /** Level 11: the three stamps, the claim's picture card, the bars a wrong stamp lit and the stamp that glows after two. */
  readonly stamps: { stamp: Stamp; node: RoundButton }[] = [];
  private readonly claimCard = new Container();
  lit: number[] = [];
  stampHint: Stamp | null = null;
  /**
   * Level 1's lesson (docs/definitions/pet-lessons.md): `on` while it plays (no move is shown, nothing is counted), `queued` by
   * "Show me how", `wait` while she adds the lesson bar's blocks (a quiet board makes that bar's critters glow).
   */
  private readonly lesson = {
    on: false,
    queued: false,
    played: false,
    wait: null as { col: number; done: () => void; idle: number } | null,
  };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.3,
        clouds: 2,
        sun: true,
        seed: ctx.rng.pick(MEADOWS),
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.meadow.eventMode = 'none';
    this.cards.eventMode = 'none';
    this.chart.addChild(this.blocks);
    this.key = keyArt(this.plan.per);
    this.key.visible = this.plan.per > 1;
    this.check = new RoundButton(checkArt(), swatch.green, 56, () => void this.checkGraph());
    this.claimCard.eventMode = 'none';
    ctx.stage.addChild(
      this.backdrop,
      this.meadow,
      this.cards,
      this.claimCard,
      this.chart,
      this.key,
      this.glow,
      this.check,
    );
  }

  start() {
    void this.next();
  }

  private baseY() {
    return graphBase(this.view.h, !!this.view.upright);
  }

  /** How far the graph stands above its sideways place: held upright it clears the guide in the bottom-left corner. */
  private lift() {
    return this.view.upright ? UPRIGHT_LIFT : 0;
  }

  private colX(i: number) {
    return columnX(this.view.w, this.graph.kinds.length, i);
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (!this.graph) return;
    this.columns.forEach((c, i) => c.position.set(this.colX(i), this.baseY()));
    this.check.position.set(v.w - 90, this.baseY() - 40);
    this.key.position.set(88, v.h * 0.34);
    this.pads.forEach((p, i) => p.node.position.set(v.w - 100, v.h * 0.32 + i * 125));
    const claims = claimLayout(v.w, v.h, this.lift());
    this.stamps.forEach((s, i) => s.node.position.set(claims.stamp(i).x, claims.stamp(i).y));
    this.claimCard.position.set(claims.card.x, claims.card.y);
    this.drawCards();
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    this.nudgeLesson(dt);
    const g = this.glow.clear();
    const pulse = 6 + 2 * Math.sin(this.clock * 5);
    const cq = this.questions[this.q];
    if (cq?.ask === 'claim') return this.drawClaimGlow(g, pulse);
    if (this.hint === null || (this.busy && !this.counting)) return;
    if (this.questions.length && this.q < this.questions.length) {
      // On questions, the answer glows: a column (for "same", the answer bar not yet lifted) or a number pad.
      const q = this.questions[this.q];
      const p = this.pads.find((x) => x.n === this.hint);
      if (p) {
        g.roundRect(p.node.x - 66, p.node.y - 60, 132, 120, 22).stroke({
          width: pulse,
          color: swatch.yellow.fill,
        });
        this.drawWhy(g, q, pulse);
        return;
      }
      const cols = q.ask === 'same' ? sameHint(this.firstSame, q.answer) : [this.hint];
      for (const i of cols)
        g.roundRect(
          this.colX(i) - COL_W / 2 - 8,
          this.baseY() - 8 * BLOCK_H - 20,
          COL_W + 16,
          8 * BLOCK_H + 90,
          20,
        ).stroke({ width: pulse, color: swatch.yellow.fill });
      return;
    }
    if (this.phase === 'tally') {
      g.roundRect(this.colX(this.hint) - COL_W / 2 - 8, this.baseY() - 104, COL_W + 16, 116, 20).stroke({
        width: pulse,
        color: swatch.yellow.fill,
      });
      return;
    }
    if (this.plan.mode === 'fives') {
      // The card's groups of five glow, one ring to a block.
      const cards = this.cardLayout();
      for (let k = 0; k < this.graph.counts[this.hint] / 5; k++)
        g.roundRect(
          cards.groupX(k) - cards.group / 2 + 2,
          cards.rowY(this.hint) - cards.rowH / 2 + 4,
          cards.group - 4,
          cards.rowH - 8,
          12,
        ).stroke({ width: pulse * 0.7, color: swatch.yellow.fill });
      return;
    }
    for (const c of this.critters.filter((x) => x.kind === this.hint))
      g.circle(c.node.x, c.node.y - 30, 40).stroke({ width: pulse, color: swatch.yellow.fill });
  }

  /**
   * The ghost finger: add a block above a short bar (quick taps, they belong together), press the check, then answer
   * each question by its column or its number.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    // The finger answers after hearing the question, as she would.
    if (this.busy || this.finished || !this.graph || this.unasked || this.lesson.on) return null;
    const move =
      this.phase === 'tally'
        ? tallyMove(this.graph, this.tallies)
        : graphMove(this.plan, this.graph, this.bars, this.questions[this.q], this.firstSame);
    if (!move) return null;
    if (move.do === 'check') return { tap: { on: this.check } };
    if (move.do === 'stamp') {
      const s = this.stamps.find((x) => x.stamp === move.stamp);
      return s ? { tap: { on: s.node }, pause: 0.4 } : null;
    }
    if (move.do === 'number') {
      const pad = this.pads.find((p) => p.n === move.n);
      return pad ? { tap: { on: pad.node } } : null;
    }
    const column = this.columns[move.kind];
    if (!column) return null;
    // A tap above the bar adds a block there, where the next one will sit.
    if (move.do === 'add')
      return {
        tap: { on: column, x: 0, y: this.phase === 'tally' ? -64 : -(this.bars[move.kind] + 0.5) * BLOCK_H },
        pause: 0.15,
      };
    return { tap: { on: column, x: 0, y: -Math.max(1, this.bars[move.kind]) * BLOCK_H * 0.5 } };
  }

  destroy() {}

  /** Level 11: the bars a wrong stamp named, lit, and after two misses the right stamp. */
  private drawClaimGlow(g: Graphics, pulse: number) {
    for (const i of this.lit)
      g.roundRect(
        this.colX(i) - COL_W / 2 - 8,
        this.baseY() - 8 * BLOCK_H - 20,
        COL_W + 16,
        8 * BLOCK_H + 90,
        20,
      ).stroke({ width: pulse * 0.7, color: swatch.yellow.fill });
    const s = this.stamps.find((x) => x.stamp === this.stampHint);
    if (s) g.circle(s.node.x, s.node.y, STAMP_R + 12).stroke({ width: pulse, color: swatch.yellow.fill });
  }

  /** Why the number is what it is: the line from the shorter bar across the taller one and the blocks above it, or every block for "in all". */
  private drawWhy(g: Graphics, q: Question, pulse: number) {
    const base = this.baseY();
    const why = whyBlocks(q, this.bars);
    for (const b of why.blocks)
      g.roundRect(this.colX(b.kind) - 44, base - (b.k + 1) * BLOCK_H - 2, 88, BLOCK_H + 4, 8).stroke({
        width: pulse * 0.6,
        color: swatch.yellow.fill,
      });
    if (!why.line) return;
    const y = base - why.line.at * BLOCK_H;
    const x0 = this.colX(why.line.from) - COL_W / 2;
    const x1 = this.colX(why.line.to) + COL_W / 2;
    const dir = Math.sign(x1 - x0) || 1;
    for (let x = x0; dir * (x1 - x) > 0; x += dir * 22)
      g.moveTo(x, y).lineTo(dir > 0 ? Math.min(x + 12, x1) : Math.max(x - 12, x1), y);
    g.stroke({ width: 5, color: ink, cap: 'round' });
  }

  private async next() {
    this.busy = true;
    this.unasked = null;
    if (
      this.index === -1 &&
      this.ctx.lesson &&
      !this.ctx.demo &&
      !this.lesson.played &&
      this.plan.mode === 'build'
    )
      await this.teachGraph();
    this.index++;
    this.wrongs = 0;
    this.hint = null;
    this.q = 0;
    this.questions = [];
    if (this.index >= this.plan.graphs) return void this.finale();
    this.graph = makeGraph(this.plan, this.ctx.rng);
    const read = prebuilt(this.plan);
    this.phase = this.plan.mode === 'tally' ? 'tally' : 'graph';
    this.bars = read ? barsFor(this.plan, this.graph) : this.graph.kinds.map(() => 0);
    this.tallies = this.graph.kinds.map(() => 0);
    this.buildMeadow(!read);
    this.buildColumns();
    this.clearPads();
    this.check.visible = !read;
    this.resize(this.view);
    this.busy = false;
    if (this.phase === 'tally') return this.ctx.instruct('graph.tally');
    if (read && this.plan.mode === 'claim' && this.index === 0) {
      // Once a visit: what the stamps are for, before the first claim.
      this.busy = true;
      await this.ctx.say('graph.claim');
      this.busy = false;
    }
    if (read) return this.askNext();
    return this.ctx.instruct(this.plan.per > 1 ? `graph.build${keyed(this.plan.per)}` : 'graph.build');
  }

  private cardLayout() {
    return cardLayout(this.view.w, this.view.h, this.graph.kinds.length, this.plan.max, this.lift());
  }

  /** Level 9's tally cards: a face, then the kind's marks in groups of five, one group for each block its bar needs. */
  private drawCards() {
    for (const c of this.cards.removeChildren()) c.destroy({ children: true });
    if (this.plan.mode !== 'fives' || !this.graph) return;
    const cards = this.cardLayout();
    const g = new Graphics();
    this.cards.addChild(g);
    this.graph.kinds.forEach((kind, i) => {
      const y = cards.rowY(i);
      g.roundRect(cards.left, y - cards.rowH / 2 + 3, cards.right - cards.left, cards.rowH - 6, 14)
        .fill({ color: 0xffffff, alpha: 0.9 })
        .stroke({ width: 3, color: wood.line });
      for (let k = 0; k < this.graph.counts[i] / 5; k++)
        tallyGroup(
          g,
          cards.groupX(k),
          y,
          swatch[COLORS[i % COLORS.length]].line,
          Math.min(1, (cards.rowH - 18) / 40),
        );
      const face = new Critter(CRITTERS[kind]);
      face.alive = false;
      face.scale.set(0.16);
      face.position.set(cards.faceX, y + 20);
      this.cards.addChild(face);
    });
  }

  /** The critters, scattered in the meadow above the graph (the lesson's with its own seed). */
  private buildMeadow(show: boolean, rng = this.ctx.rng) {
    for (const c of this.critters) {
      this.ctx.untrack(c.node);
      c.node.destroy({ children: true });
    }
    this.critters = [];
    if (!show || this.plan.mode === 'fives') return;
    const v = this.view;
    const per = this.plan.per;
    const add = (kind: number, x: number, y: number) => {
      const node = new Critter(CRITTERS[this.graph.kinds[kind]]);
      node.scale.set(0.22);
      node.position.set(x, y);
      this.ctx.track(node);
      this.meadow.addChild(node);
      this.critters.push({ kind, node });
    };
    if (per > 1) {
      // A block's worth of critters (a pair) stands together, so a pair is counted as one block.
      const groups = this.graph.counts.flatMap((n, kind) => Array.from({ length: n / per }, () => kind));
      const spots = groupSpots(groups.length, per, meadowArea(v.w, v.h), this.ctx.rng);
      groups.forEach((kind, k) => {
        for (let j = 0; j < per; j++) add(kind, spots[k].x + (j - (per - 1) / 2) * GROUP_GAP, spots[k].y);
      });
      return;
    }
    // One critter to a slot, so none hides another or stands on the graph.
    for (const p of meadowSpots(this.graph, v.w, v.h, rng)) add(p.kind, p.x, p.y);
  }

  /** One column per kind, with a face underneath; tap above the bar to add, on it to take away. */
  private buildColumns() {
    for (const c of this.columns.splice(0)) c.destroy({ children: true });
    this.graph.kinds.forEach((kind, i) => {
      const col = new Container();
      const face = new Critter(CRITTERS[kind]);
      face.alive = false;
      face.scale.set(0.2);
      face.y = 58;
      col.addChild(face);
      col.hitArea = new Rectangle(-COL_W / 2, -8 * BLOCK_H - 20, COL_W, 8 * BLOCK_H + 80);
      onTap(col, (e) => this.tapColumn(i, e), { cooldown: 120 });
      this.columns.push(col);
      this.chart.addChild(col);
    });
  }

  private draw() {
    const g = this.blocks.clear();
    this.chart.children
      .filter((c) => {
        const tag = (c as Container & { tag?: string }).tag;
        return tag === 'num' || tag === 'tally-title';
      })
      .forEach((c) => c.destroy());
    const base = this.baseY();
    const left = this.colX(0) - COL_W / 2 - 30;
    const right = this.colX(this.graph.kinds.length - 1) + COL_W / 2 + 20;
    g.roundRect(left - 10, base - 8 * BLOCK_H - 30, right - left + 20, 8 * BLOCK_H + 110, 18).fill({
      color: 0xffffff,
      alpha: 0.75,
    });
    if (this.phase === 'tally') {
      const title = label('Tally marks', 24, ink);
      title.position.set(this.view.w / 2, base - 154);
      const taggedTitle = title as unknown as Container & { tag?: string };
      taggedTitle.tag = 'tally-title';
      this.chart.addChild(taggedTitle);
      this.tallies.forEach((count, i) => {
        const x = this.colX(i) - (Math.min(count, 5) === 5 ? 35 : count * 8);
        const y = base - 52;
        for (let k = 0; k < Math.min(count, 4); k++)
          g.moveTo(x + k * 17, y)
            .lineTo(x + k * 17, y + 38)
            .stroke({ width: 6, color: swatch[COLORS[i % COLORS.length]].line, cap: 'round' });
        if (count >= 5)
          g.moveTo(x - 2, y + 34)
            .lineTo(x + 52, y + 4)
            .stroke({ width: 7, color: swatch[COLORS[i % COLORS.length]].line, cap: 'round' });
        for (let k = 5; k < count; k++)
          g.moveTo(this.colX(i) + 28 + (k - 5) * 17, y)
            .lineTo(this.colX(i) + 28 + (k - 5) * 17, y + 38)
            .stroke({ width: 6, color: swatch[COLORS[i % COLORS.length]].line, cap: 'round' });
      });
      return;
    }
    // Grid lines with numbers, for reading the bars.
    for (let n = 1; n <= 8; n++) {
      g.moveTo(left + 20, base - n * BLOCK_H)
        .lineTo(right, base - n * BLOCK_H)
        .stroke({ width: 2, color: ink, alpha: 0.12 });
    }
    g.moveTo(left + 20, base)
      .lineTo(right, base)
      .stroke({ width: 4, color: ink, alpha: 0.6 });
    this.bars.forEach((n, i) => {
      const x = this.colX(i);
      const sw = swatch[COLORS[i % COLORS.length]];
      // The first pick of "which two are the same?" lifts and gets an outline, so she sees which one she chose.
      const lift = this.firstSame === i ? LIFT : 0;
      for (let k = 0; k < n; k++)
        g.roundRect(x - 40, base - (k + 1) * BLOCK_H + 2 - lift, 80, BLOCK_H - 4, 6)
          .fill(sw.fill)
          .stroke({ width: 3, color: sw.line });
      if (lift)
        g.roundRect(x - 48, base - n * BLOCK_H - 6 - lift, 96, n * BLOCK_H + 12, 10).stroke({
          width: 5,
          color: ink,
        });
    });
    // Number labels down the side.
    // With a key, every row says how many critters the bar stands for up to there (2, 4, 6...).
    const per = this.plan.per;
    for (let n = per > 1 ? 1 : 2; n <= 8; n += per > 1 ? 1 : 2) {
      const t = label(String(n * per), 20, ink) as unknown as Container & { tag?: string };
      t.tag = 'num';
      t.position.set(left + 6, base - n * BLOCK_H);
      this.chart.addChild(t);
    }
  }

  private tapColumn(i: number, e: FederatedPointerEvent) {
    if (this.busy || this.finished) return;
    if (this.lesson.on) return this.lessonTap(i);
    if (this.askNow()) return;
    // Answering "which one?" questions: tap a column.
    const q = this.questions[this.q];
    if (q && (q.ask === 'most' || q.ask === 'fewest' || q.ask === 'same')) return void this.answerColumn(i);
    if (prebuilt(this.plan) || this.questions.length) return;
    const p = this.columns[i].toLocal(e.global);
    if (this.phase === 'tally') {
      if (p.y < -52 && this.tallies[i] < this.graph.counts[i]) {
        this.tallies[i]++;
        sfx.pop(3 + this.tallies[i]);
      } else if (this.tallies[i] > 0) {
        this.tallies[i]--;
        sfx.pop(2);
      }
      this.draw();
      return;
    }
    const top = -this.bars[i] * BLOCK_H;
    if (p.y < top && this.bars[i] < 8) {
      this.bars[i]++;
      sfx.pop(3 + this.bars[i]);
      void this.ctx.say('count', { n: this.bars[i] });
    } else if (this.bars[i] > 0) {
      this.bars[i]--;
      sfx.pop(2);
    }
    this.draw();
  }

  private async checkGraph() {
    if (this.busy || this.finished || this.lesson.on || prebuilt(this.plan) || this.questions.length) return;
    if (this.phase === 'tally') {
      const wrongTally = this.tallies.findIndex((n, i) => n !== this.graph.counts[i]);
      if (wrongTally < 0) {
        this.busy = true;
        this.phase = 'graph';
        this.wrongs = 0;
        this.hint = null;
        this.tallies = this.graph.kinds.map(() => 0);
        this.draw();
        sfx.sparkle();
        await this.ctx.say('graph.tally.done');
        this.busy = false;
        return this.ctx.instruct('graph.build');
      }
      this.busy = true;
      this.misses++;
      this.wrongs++;
      sfx.boing();
      await this.ctx.say('graph.tally.recount', {
        kind: NAMES[this.graph.kinds[wrongTally]]!,
        count: this.graph.counts[wrongTally],
      });
      if (this.wrongs >= 2 && this.hint === null) {
        this.hints++;
        this.hint = wrongTally;
      }
      this.busy = false;
      return;
    }
    const wrong = this.bars.findIndex((n, i) => n !== this.graph.counts[i] / this.plan.per);
    if (wrong < 0) {
      this.busy = true;
      this.hint = null;
      sfx.sparkle();
      this.ctx.pet.cheer();
      const line = this.ctx.say('graph.built');
      this.wrongs = 0;
      this.questions = questionsFor(this.plan, this.graph, this.ctx.rng);
      if (!this.questions.length) {
        // Level 1: the built graph is praised before the next meadow (between boards).
        await line;
        this.check.visible = false;
        this.busy = false;
        return void this.next();
      }
      // Questions on the graph she just built never wait for its praise (U7 R4): they open with it.
      this.check.visible = false;
      this.busy = false;
      return this.askNext(line);
    }
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    // See why (level 1): one block for each critter, so the kind's critters hop and are counted, one by one.
    if (this.plan.mode === 'build') await this.showWhy(wrong);
    else
      await this.ctx.say(this.plan.per > 1 ? `graph.recount${keyed(this.plan.per)}` : 'graph.recount', {
        kind: NAMES[this.graph.kinds[wrong]]!,
      });
    if (this.wrongs >= 2 && this.hint === null) {
      this.hints++;
      this.hint = wrong;
    }
    this.busy = false;
  }

  /**
   * The next question's board (its pads or claim card) at once, and its ask: now, or, behind `after` (a right answer's
   * or a built graph's line), when that line ends or at her first tap, whichever comes first.
   */
  private askNext(after?: Promise<unknown>): Promise<void> | void {
    this.hint = null;
    this.wrongs = 0;
    this.firstSame = null;
    this.unasked = null;
    this.clearPads();
    const q = this.questions.length ? this.questions[this.q] : undefined;
    if (!q && prebuilt(this.plan)) {
      this.questions = questionsFor(this.plan, this.graph, this.ctx.rng);
      return this.askNext(after);
    }
    if (!q) return void this.next();
    const ask = this.board(q);
    if (!after) return ask();
    this.unasked = ask;
    void after.then(() => {
      if (this.unasked === ask) this.askNow();
    });
  }

  /** Says the question's ask if it is still waiting behind a line; true when it did. */
  private askNow() {
    const ask = this.unasked;
    if (!ask || this.finished) return false;
    this.unasked = null;
    void ask();
    return true;
  }

  /** The guide was tapped while the next question's ask waits: say that ask, not the last question's. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** Lays out a question's pads or claim card and returns its spoken ask. */
  private board(q: Question): () => Promise<void> | void {
    const name = (i: number) => NAMES[this.graph.kinds[i]]!;
    if (q.ask === 'claim') {
      this.lit = [];
      this.stampHint = null;
      this.showClaim(q.claim);
      const c = q.claim;
      if (c.say === 'more')
        return () => this.ctx.instruct('graph.claim.more', { a: name(c.a), b: name(c.b) });
      if (c.say === 'most') return () => this.ctx.instruct('graph.claim.most', { a: name(c.a) });
      return () => this.ctx.instruct(`graph.claim.${c.about}`, { a: name(c.a) });
    }
    if (q.ask === 'more' || q.ask === 'total') {
      for (const n of choicesFor(
        q.answer,
        this.ctx.rng,
        this.plan.per,
        tallerCount(this.plan, this.graph, q),
      )) {
        const node = new Container();
        node.addChild(tile(116, 104, 'white'), label(String(n), 46, ink));
        node.hitArea = new Rectangle(-62, -56, 124, 112);
        onTap(node, () => void this.answerNumber(n), { cooldown: 300 });
        this.pads.push({ n, node });
        this.ctx.stage.addChild(node);
      }
      this.resize(this.view);
    }
    if (q.ask === 'most') return () => this.ctx.instruct('graph.most');
    if (q.ask === 'fewest') return () => this.ctx.instruct('graph.fewest');
    if (q.ask === 'same') return () => this.ctx.instruct('graph.same');
    if (q.ask === 'total')
      return () => this.ctx.instruct(this.plan.per > 1 ? 'graph.totalpairs' : 'graph.total');
    if (q.ask !== 'more') return () => undefined;
    const words = { a: name(q.a), b: name(q.b) };
    return () =>
      this.ctx.instruct(this.plan.per > 1 ? `graph.more${keyed(this.plan.per)}` : 'graph.more', words);
  }

  private clearPads() {
    for (const p of this.pads.splice(0)) p.node.destroy({ children: true });
    for (const c of this.claimCard.removeChildren()) c.destroy({ children: true });
  }

  /** Level 11: the stamps (made once) and the claim's picture: who it is about and what it says. */
  private showClaim(c: Claim) {
    if (!this.stamps.length) {
      for (const stamp of STAMPS) {
        const node = new RoundButton(
          stampArt(stamp),
          swatch[STAMP_LOOK[stamp]],
          STAMP_R,
          () => void this.answerStamp(stamp),
        );
        this.stamps.push({ stamp, node });
        this.ctx.stage.addChild(node);
      }
      this.resize(this.view);
    }
    for (const x of this.claimCard.removeChildren()) x.destroy({ children: true });
    const t = claimLayout(this.view.w, this.view.h, this.lift()).card;
    this.claimCard.addChild(tile(t.w, t.h, 'white'));
    const face = (i: number, x: number) => {
      const f = new Critter(CRITTERS[this.graph.kinds[i]]);
      f.alive = false;
      f.scale.set(0.2);
      f.position.set(x, 34);
      this.claimCard.addChild(f);
    };
    const g = new Graphics();
    const stack = (x: number, n: number, color: number, line: number) => {
      for (let k = 0; k < n; k++)
        g.roundRect(x - 18, 46 - (k + 1) * 22, 36, 19, 5)
          .fill(color)
          .stroke({ width: 3, color: line });
    };
    const sw = (i: number) => swatch[COLORS[i % COLORS.length]];
    if (c.say === 'more') {
      // More of one than the other: a tall stack beside a short one, each by its face.
      face(c.a, -140);
      stack(-70, 4, sw(c.a).fill, sw(c.a).line);
      stack(70, 1, sw(c.b).fill, sw(c.b).line);
      face(c.b, 140);
    } else if (c.say === 'most') {
      // The most: its stack the tallest of three.
      face(c.a, -110);
      stack(-20, 2, 0xdde3ea, 0x8a97a6);
      stack(30, 4, sw(c.a).fill, sw(c.a).line);
      stack(80, 1, 0xdde3ea, 0x8a97a6);
    } else {
      face(c.a, -70);
      const about = aboutArt(c.about);
      about.position.set(70, 0);
      this.claimCard.addChild(about);
    }
    this.claimCard.addChild(g);
  }

  /** Level 11: a stamp on the claim. A wrong one is a miss that lights the bars it names; after two, the right stamp glows. */
  private async answerStamp(stamp: Stamp) {
    const q = this.questions[this.q];
    if (this.busy || this.finished || q?.ask !== 'claim') return;
    if (this.askNow()) return;
    const why = stampWhy(q.claim, stamp);
    if (why === 'right') return void this.right();
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    this.lit = claimBars(q.claim, this.graph.kinds.length);
    const c = q.claim;
    await this.ctx.say(
      c.say === 'cant'
        ? `graph.claim.cant.${c.about}`
        : why === 'can'
          ? 'graph.claim.can'
          : 'graph.claim.look',
    );
    if (this.wrongs >= 2 && this.stampHint === null) {
      this.hints++;
      this.stampHint = q.claim.answer;
    }
    this.busy = false;
  }

  /** "Same" questions need two columns: the first tap is remembered. */
  firstSame: number | null = null;

  private async answerColumn(i: number) {
    const q = this.questions[this.q];
    if (q.ask === 'same') {
      const tap = sameTap(this.firstSame, i, q.answer);
      this.firstSame = tap.first;
      this.draw();
      if (tap.result === 'lift') return void sfx.pop(5);
      if (tap.result === 'lower') return void sfx.pop(2);
      if (tap.result === 'right') return void this.right();
      return void this.wrong(q.answer[0]);
    }
    if (q.ask !== 'most' && q.ask !== 'fewest') return;
    if (i === q.answer) return void this.right();
    return void this.wrong(q.answer);
  }

  private async answerNumber(n: number) {
    if (this.busy || this.finished) return;
    if (this.askNow()) return;
    const q = this.questions[this.q] as Extract<Question, { ask: 'more' | 'total' }>;
    if (n === q.answer) return void this.right();
    // Reading the number of blocks and forgetting the key, or the taller bar instead of the difference, each gets its own gentle explanation.
    if (this.plan.per > 1 && n === q.answer / this.plan.per) return void this.wrong(q.answer, 'blocks');
    if (q.ask === 'more' && n === tallerCount(this.plan, this.graph, q))
      return void this.wrong(q.answer, 'taller');
    return void this.wrong(q.answer);
  }

  private async wrong(answer: number, why: 'blocks' | 'taller' | null = null) {
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const q = this.questions[this.q];
    const name = (i: number) => NAMES[this.graph.kinds[i]]!;
    if (why === 'taller' && q.ask === 'more')
      await this.ctx.say('graph.taller', { a: name(q.a), b: name(q.b) });
    else
      await this.ctx.say(
        why === 'blocks' ? (this.plan.per === 5 ? 'graph.fives' : 'graph.blocks') : 'graph.look',
      );
    if (this.wrongs >= 2 && this.hint === null) {
      this.hints++;
      this.hint = answer;
      // With a key, the blocks above the shorter bar are counted aloud by twos while they glow.
      if (q.ask === 'more' && this.plan.per > 1) {
        const extra = whyBlocks(q, this.bars).blocks.length;
        this.counting = true;
        for (let k = 1; k <= extra; k++) await this.ctx.say('count', { n: k * this.plan.per });
        this.counting = false;
      }
    }
    this.busy = false;
  }

  private async right() {
    this.busy = true;
    sfx.sparkle();
    this.ctx.pet.cheer();
    const q = this.questions[this.q];
    const line = this.ctx.say(q?.ask === 'claim' ? `graph.claim.${q.claim.answer}yay` : 'graph.yay');
    this.q++;
    if (this.q >= this.questions.length) {
      // The graph's last answer is praised before the next graph or the closing line.
      await line;
      this.busy = false;
      return void this.next();
    }
    // Another question on the same graph never waits for the praise (U7 R4): its board opens with it.
    this.busy = false;
    return this.askNext(line);
  }

  // ----- level 1: the pet's lesson, and "see why" for a wrong bar -----

  /**
   * The pause sheet's "Show me how": as soon as the board is waiting for her. The lesson plays on its own meadow, then a
   * fresh meadow comes for her (the blocks she had laid go with the old one).
   */
  showLesson() {
    if (this.finished || this.lesson.on || this.lesson.queued || this.plan.mode !== 'build') return;
    this.lesson.queued = true;
    void this.whenFree().then(async () => {
      if (this.finished || !this.lesson.queued) return;
      this.busy = true;
      this.unasked = null;
      this.hint = null;
      await this.teachGraph();
      this.index--;
      void this.next();
    });
  }

  private async whenFree() {
    while (this.busy) await this.ctx.tw.wait(0.2);
  }

  /**
   * One block for each critter, taught on a small meadow of three ducks and two pigs. Pre-K (guided): the pet builds the
   * ducks' bar, each duck hopping as its block goes on, then she builds the pigs' bar with it, and the pet says the taller
   * bar shows more. School (explain): the pet says why a bar shows how many (one block for each, no more, no less), builds the
   * ducks' bar and reads it, starts the pigs' bar, and she adds the last block; then it compares them. Nothing is counted.
   */
  private async teachGraph() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    this.busy = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    this.graph = LESSON_GRAPH;
    this.bars = this.graph.kinds.map(() => 0);
    this.questions = [];
    this.clearPads();
    this.buildMeadow(true, new Rng(LESSON_SEED));
    this.buildColumns();
    this.check.visible = false;
    this.resize(this.view);
    const name = (i: number) => NAMES[this.graph.kinds[i]]!;
    const [a, b] = this.graph.counts;
    await this.ctx.teach?.(true);
    await this.ctx.say(explain ? 'graphlesson.think' : 'graphlesson.watch', { kind: name(0) });
    for (let k = 0; k < a; k++) await this.lessonBlock(0);
    await this.ctx.say(explain ? 'graphlesson.read' : 'graphlesson.built', { n: a, kind: name(0) });
    if (explain) {
      await this.ctx.say('graphlesson.start', { kind: name(1) });
      for (let k = 0; k < b - 1; k++) await this.lessonBlock(1);
    }
    await new Promise<void>((done) => {
      lesson.wait = { col: 1, done, idle: 0 };
      this.busy = false;
      void this.ctx.instruct(explain ? 'graphlesson.last' : 'graphlesson.together', { kind: name(1) });
    });
    lesson.wait = null;
    this.busy = true;
    this.hint = null;
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('graphlesson.yes', { n: b, kind: name(1) });
    await this.ctx.say(explain ? 'graphlesson.why' : 'graphlesson.taller', {
      a,
      b,
      ka: name(0),
      kb: name(1),
    });
    await this.ctx.tw.wait(0.3);
    await this.ctx.say('graphlesson.you');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** One lesson block on column `i`, for the next critter of its kind: the critter hops, the block goes on, it is counted. */
  private async lessonBlock(i: number) {
    const n = ++this.bars[i];
    this.critters.filter((c) => c.kind === i)[n - 1]?.node.hop(0.6);
    sfx.pop(3 + n);
    this.draw();
    await this.ctx.say('count', { n });
  }

  /** Her tap in the lesson: a block on the bar she is building, up to one for each critter; other taps do nothing. */
  private lessonTap(i: number) {
    const w = this.lesson.wait;
    if (!w || i !== w.col || this.bars[i] >= this.graph.counts[i]) return;
    w.idle = 0;
    this.hint = null;
    this.busy = true;
    void this.lessonBlock(i).then(() => {
      if (this.bars[i] >= this.graph.counts[i]) return w.done();
      this.busy = false;
    });
  }

  /** A quiet board while she builds the lesson bar: its critters glow and the pet asks for a block for each. Never counted. */
  private nudgeLesson(dt: number) {
    const w = this.lesson.wait;
    if (!w || this.busy) return;
    w.idle += dt;
    if (w.idle < LESSON_NUDGE) return;
    w.idle = 0;
    this.hint = w.col;
    void this.ctx.say('graphlesson.nudge', { kind: NAMES[this.graph.kinds[w.col]]! });
  }

  /** See why, for a wrong bar at level 1: the kind's critters hop one by one and are counted, one block for each. */
  private async showWhy(i: number) {
    await this.ctx.say('graphlesson.whyCount', { kind: NAMES[this.graph.kinds[i]]! });
    const mine = this.critters.filter((c) => c.kind === i);
    for (const [k, c] of mine.entries()) {
      c.node.hop(0.6);
      await this.ctx.say('count', { n: k + 1 });
    }
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say('graph.done');
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

class GraphIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const g = new Graphics()
      .roundRect(-100, -190, 200, 180, 18)
      .fill(0xffffff)
      .stroke({ width: 5, color: wood.line });
    [3, 5, 2].forEach((n, i) => {
      for (let k = 0; k < n; k++)
        g.roundRect(-70 + i * 55, -40 - k * 26, 40, 22, 5).fill(swatch[COLORS[i]].fill);
    });
    c.addChild(g);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  for (let i = 0; i < 3; i++) {
    const n = rng.int(1, 5);
    for (let k = 0; k < n; k++)
      c.addChild(
        new Graphics()
          .roundRect(-90 + i * 64, 60 - k * 30, 52, 26, 6)
          .fill(swatch[COLORS[i]].fill)
          .stroke({ width: 3, color: swatch[COLORS[i]].line }),
      );
  }
  return c;
}

export const pictureGraph: GameModule = {
  id: 'picture-graph',
  name: 'Picture Graph',
  titleLine: 'game.picture-graph',
  region: 'counting-cove',
  upright: true,
  challenge: 'numbers',
  skills: ['counting', 'data', 'graphs', 'comparing'],
  bands: ['prek', 'school'],
  // Level 1 is where a bar starts to show how many: the pet builds one, a block for each critter (docs/definitions/pet-lessons.md).
  lessons: [1],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint:
    'Point and count together, crossing off each critter in your head: "one duck, two ducks..." On the shore level, be the one who finds things: point, and let her line them up. On the last level, make up your own claims about the graph ("there are more cats than dogs", "the cats are the fastest") and let her stamp them.',
  offScreen:
    "Make a graph of the family's favorite fruits with sticky notes or blocks. Which is the most popular?",
  hubIcon: () => new GraphIcon(),
  touchDemo: true,
  sticker,
  create: (ctx) => {
    const mode = planFor(ctx.level).mode;
    return mode === 'line' ? new LineUp(ctx) : mode === 'pair' ? new TwoPictures(ctx) : new PictureGraph(ctx);
  },
};
