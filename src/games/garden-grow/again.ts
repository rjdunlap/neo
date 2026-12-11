import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { puffs } from '../../art/shapes';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { Bloom } from './bloom';
import { CARD, STEP, drawCard, drawPacket } from './conditions';
import {
  AGAIN_PAIRS,
  CONDITIONS,
  RULER,
  againAnswer,
  againHeights,
  againMarks,
  againOrder,
  againTally,
  makeAgain,
  type AgainAsk,
  type AgainRound,
  type FlowerKind,
} from './logic';

/** A row's width and height in its own units: cards at the left, five pots, the ruler at the right. */
const ROW_W = 720;
const ROW_H = 250;
const POT_X = (i: number) => 190 + i * 105;
const RULER_X = 680;
/** The answer cards, at least 150 by 120 on screen. */
const ANSWER = { w: 190, h: 150 } as const;
/** Flowers in a row of pots are drawn smaller so their heads do not crowd; the stem still reaches its ruler mark. */
const BLOOM_SCALE = 0.62;
type Answer = 'taller' | 'none';

/** The two rows' spoken names for a question: the row that changed is B. */
function rowWords(r: AgainRound): [string, string] {
  if (r.ask === 'light') return ['shade', 'sun'];
  if (r.ask === 'water') return ['less-water', 'more-water'];
  return [r.potColors[0], 'red'];
}
const ASK_WHAT: Record<AgainAsk, string> = { light: 'sun', water: 'water', pot: 'red pot' };

/** A cut-out paper pot with a darker crayon rim; its top edge sits on y = 0. */
export function drawPot(color: ColorName): Graphics {
  const sw = swatch[color];
  return new Graphics()
    .poly([-34, 6, 34, 6, 26, 46, -26, 46])
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line, join: 'round' })
    .roundRect(-40, -4, 80, 14, 6)
    .fill(sw.line)
    .ellipse(0, -2, 32, 6)
    .fill(0x8a5a36);
}

/** A five-point star, the mark on the taller pot of a pair. */
function drawStar(r: number): Graphics {
  const pts: number[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const d = k % 2 ? r * 0.45 : r;
    pts.push(Math.cos(a) * d, Math.sin(a) * d);
  }
  return new Graphics()
    .poly(pts)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line, join: 'round' });
}

/** An "=" between the two pots of a pair that grew the same. */
function drawSame(): Graphics {
  return new Graphics()
    .roundRect(-30, -22, 60, 44, 16)
    .fill(0xfff8ec)
    .stroke({ width: 4, color: wood.line })
    .roundRect(-18, -11, 36, 7, 3)
    .fill(wood.line)
    .roundRect(-18, 4, 36, 7, 3)
    .fill(wood.line);
}

interface Row {
  root: Container;
  cards: Container;
  pots: Container;
  blooms: Bloom[];
  stars: Container;
}

/**
 * Garden Grow level 16, Plant it again (docs/definitions/garden-grow-plant-it-again.md). Two rows of five pots from the same
 * seed packet; each tap of the sun and cloud grows the next pair, and a star marks the taller pot. After five pairs she says
 * whether the difference made them taller or made no real difference. The wobbles are drawn with the round: nothing she does
 * changes a height, and growing is never judged.
 */
export class AgainGarden implements Game {
  private readonly backdrop: Backdrop;
  private readonly glow = new Graphics();
  private readonly packet = new Container();
  private readonly token = new Container();
  private readonly marks = new Container();
  readonly cards: Record<Answer, Container> = { taller: new Container(), none: new Container() };
  readonly rows: Row[] = [];
  private view: View;
  readonly rounds: AgainRound[] = [];
  private round = -1;
  /** Pairs grown this round. */
  grown = 0;
  step: 'grow' | 'answer' = 'grow';
  private clock = 0;
  private misses = 0;
  private hints = 0;
  private wrongs = 0;
  hintOn = false;
  busy = true;
  private finished = false;
  private scale = 1;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.5,
        clouds: 1,
        sun: true,
        seed: 43,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.marks.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.packet);
    for (let i = 0; i < 2; i++) this.rows.push(this.makeRow(i));
    this.buildToken();
    this.buildCards();
    ctx.stage.addChild(this.marks, this.token, this.cards.taller, this.cards.none, this.glow);
    let last: FlowerKind | undefined;
    for (const ask of againOrder(ctx.rng)) {
      const r = makeAgain(ctx.rng, ask, last);
      last = r.kind;
      this.rounds.push(r);
    }
  }

  get cur() {
    return this.rounds[this.round];
  }

  private makeRow(i: number): Row {
    const root = new Container();
    const cards = new Container();
    const pots = new Container();
    const stars = new Container();
    const ruler = new Graphics()
      .moveTo(RULER_X, -10)
      .lineTo(RULER_X, -10 - STEP * RULER)
      .stroke({ width: 4, color: wood.line, cap: 'round' });
    for (let k = 1; k <= RULER; k++) {
      ruler
        .moveTo(RULER_X - 12, -10 - STEP * k)
        .lineTo(RULER_X + 12, -10 - STEP * k)
        .stroke({ width: 4, color: wood.line, cap: 'round' });
      const t = new Text({
        text: String(k),
        style: { fontFamily: 'sans-serif', fontSize: 16, fontWeight: '700', fill: wood.line },
      });
      t.anchor.set(0, 0.5);
      t.position.set(RULER_X + 18, -10 - STEP * k);
      root.addChild(t);
    }
    root.addChild(cards, ruler, pots, stars);
    // Tapping a row replays its count of stars: free, never a miss.
    root.hitArea = new Rectangle(140, -ROW_H + 30, RULER_X - 120, ROW_H + 30);
    onTap(root, () => void this.tapRow(i), { cooldown: 400 });
    this.ctx.stage.addChild(root);
    return { root, cards, pots, blooms: [], stars };
  }

  private buildToken() {
    const t = puffs(
      new Graphics(),
      [
        [-34, 14, 30],
        [0, 0, 40],
        [38, 14, 30],
      ],
      0xffffff,
      0xc9d6e6,
      5,
    );
    const sun = new Graphics()
      .circle(-34, -34, 24)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line });
    this.token.addChild(sun, t);
    this.token.hitArea = new Rectangle(-80, -70, 160, 130);
    onTap(this.token, () => void this.tapToken(), { cooldown: 400 });
  }

  /** "It made them taller": a tall and a short flower. "No real difference": two flowers nearly the same. */
  private buildCards() {
    const flower = (g: Graphics, x: number, h: number, color: ColorName) => {
      g.moveTo(x, 50)
        .lineTo(x, 50 - h)
        .stroke({ width: 5, color: swatch.green.line, cap: 'round' });
      g.circle(x, 50 - h, 15)
        .fill(swatch[color].fill)
        .stroke({ width: 3, color: swatch[color].line });
    };
    (['taller', 'none'] as Answer[]).forEach((a) => {
      const c = this.cards[a];
      const g = new Graphics()
        .roundRect(-ANSWER.w / 2, -ANSWER.h / 2, ANSWER.w, ANSWER.h, 22)
        .fill(0xfff8ec)
        .stroke({ width: 5, color: wood.line });
      g.moveTo(-70, 52).lineTo(70, 52).stroke({ width: 5, color: 0x8a5a36, cap: 'round' });
      if (a === 'taller') {
        flower(g, -30, 50, 'pink');
        flower(g, 30, 100, 'pink');
        g.poly([30, -68, 20, -54, 40, -54]).fill(swatch.green.line);
      } else {
        flower(g, -30, 74, 'pink');
        flower(g, 30, 66, 'pink');
        g.roundRect(-12, -40, 24, 5, 2).fill(wood.line).roundRect(-12, -30, 24, 5, 2).fill(wood.line);
      }
      c.addChild(g);
      c.hitArea = new Rectangle(-ANSWER.w / 2, -ANSWER.h / 2, ANSWER.w, ANSWER.h);
      c.visible = false;
      onTap(c, () => void this.tapAnswer(a), { cooldown: 400 });
    });
  }

  start() {
    void this.begin();
  }

  private async begin() {
    this.round++;
    if (this.round >= this.rounds.length) return void this.finale();
    const r = this.cur;
    this.busy = true;
    this.grown = 0;
    this.step = 'grow';
    this.wrongs = 0;
    this.hintOn = false;
    this.cards.taller.visible = this.cards.none.visible = false;
    this.token.visible = true;
    this.packet.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.packet.addChild(drawPacket(r.kind, r.color));
    this.marks.removeChildren().forEach((c) => c.destroy());
    this.rows.forEach((row, i) => {
      const setup = i === 0 ? r.a : r.b;
      row.cards.removeChildren().forEach((c) => c.destroy({ children: true }));
      CONDITIONS.forEach((cond, k) => {
        const card = drawCard(new Graphics(), cond, setup);
        card.position.set(60, -175 + k * 120);
        row.cards.addChild(card);
      });
      row.pots.removeChildren().forEach((c) => c.destroy({ children: true }));
      row.stars.removeChildren().forEach((c) => c.destroy());
      row.blooms = [];
      for (let p = 0; p < AGAIN_PAIRS; p++) {
        const bloom = new Bloom(r.color, r.kind);
        bloom.setStage(1);
        bloom.scale.set(BLOOM_SCALE);
        bloom.visible = false;
        bloom.position.set(POT_X(p), 0);
        const pot = drawPot(r.potColors[i]);
        pot.position.set(POT_X(p), 0);
        row.pots.addChild(bloom, pot);
        row.blooms.push(bloom);
      }
    });
    this.layout();
    this.busy = false;
    return this.ctx.instruct(`growagain.ask.${r.ask}`);
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.layout();
  }

  /** Portrait: packet, two rows, then the token or the answer cards. Sideways: the rows at the left, the controls at the right. */
  private layout() {
    const { w, h } = this.view;
    const wide = w > h * 1.15;
    const rowsW = wide ? w - 300 : w - 30;
    const top = 150;
    const bottom = wide ? h - 30 : h - (this.view.upright ? 360 : 280);
    const s = Math.max(0.4, Math.min(1.3, rowsW / ROW_W, (bottom - top) / (2 * ROW_H + 40)));
    this.scale = s;
    const left = wide ? 20 : (w - ROW_W * s) / 2;
    const rowsTop = top + Math.max(0, (bottom - top - (2 * ROW_H + 40) * s) / 2);
    this.rows.forEach((row, i) => {
      row.root.scale.set(s);
      row.root.position.set(left, rowsTop + (ROW_H + i * (ROW_H + 40)) * s);
    });
    // The marks layer draws in row-A units, so its "=" sits in the gap under row A's pots.
    this.marks.scale.set(s);
    this.marks.position.copyFrom(this.rows[0].root.position);
    this.packet.scale.set(0.7);
    this.packet.position.set(wide ? left + (ROW_W * s) / 2 : w / 2, Math.max(70, rowsTop - 60));
    if (wide) {
      const x = w - 150;
      this.token.position.set(x, h * 0.5);
      this.cards.taller.position.set(x, h * 0.34);
      this.cards.none.position.set(x, h * 0.66);
    } else {
      const y = h - (this.view.upright ? 230 : 160);
      this.token.position.set(w / 2, y);
      const gap = Math.min(ANSWER.w + 24, (w - 20) / 2);
      this.cards.taller.position.set(w / 2 - gap / 2, y);
      this.cards.none.position.set(w / 2 + gap / 2, y);
    }
  }

  update(dt: number) {
    this.clock += dt;
    for (const row of this.rows)
      row.blooms.forEach((b, i) => {
        b.step(dt);
        b.head.rotation = b.visible ? 0.05 * Math.sin(this.clock * 2 + i) : 0;
      });
    const g = this.glow.clear();
    if (this.busy || this.finished || this.round < 0) return;
    const pulse = 6 + 2 * Math.sin(this.clock * 6);
    if (this.step === 'grow')
      g.roundRect(this.token.x - 95, this.token.y - 79, 190, 150, 24).stroke({
        width: pulse,
        color: swatch.yellow.fill,
      });
    if (this.hintOn) {
      const c = this.cards[againAnswer(this.cur)];
      g.roundRect(c.x - ANSWER.w / 2 - 10, c.y - ANSWER.h / 2 - 10, ANSWER.w + 20, ANSWER.h + 20, 28).stroke({
        width: pulse,
        color: swatch.yellow.fill,
      });
    }
  }

  private async tapToken() {
    if (this.busy || this.finished || this.step !== 'grow') return;
    this.busy = true;
    const r = this.cur;
    const p = this.grown;
    const heights = againHeights(r)[p];
    sfx.whoosh();
    this.rows.forEach((row, i) => {
      const b = row.blooms[p];
      b.visible = true;
      b.setReach(heights[i] / RULER / BLOOM_SCALE);
      b.setStage(1);
    });
    for (let stage = 2; stage <= 5; stage++) {
      await this.ctx.tw.wait(0.3);
      for (const row of this.rows) row.blooms[p].setStage(stage);
    }
    await this.ctx.tw.wait(0.3);
    this.markPair(p);
    this.grown++;
    const [aWord, bWord] = rowWords(r);
    if (p === 0) {
      const m = againMarks(r)[0];
      if (m === 'same') await this.ctx.say('growagain.first.same');
      else if (m === 'b') await this.ctx.say('growagain.first.taller', { what: bWord });
      else await this.ctx.say('growagain.first.other', { what: aWord });
    }
    if (this.grown >= AGAIN_PAIRS) {
      this.step = 'answer';
      this.token.visible = false;
      this.cards.taller.visible = this.cards.none.visible = true;
      await this.ctx.instruct('growagain.answer', { what: ASK_WHAT[r.ask] });
    }
    this.busy = false;
  }

  /** A star on the taller pot of the pair, or an "=" between two that grew the same. */
  private markPair(p: number) {
    const m = againMarks(this.cur)[p];
    if (m === 'same') {
      const eq = drawSame();
      eq.position.set(POT_X(p), 76);
      this.marks.addChild(eq);
      sfx.pop();
      return;
    }
    const star = drawStar(18);
    star.position.set(POT_X(p), 28);
    this.rows[m === 'a' ? 0 : 1].stars.addChild(star);
    sfx.sparkle();
  }

  private async tapRow(i: number) {
    if (this.busy || this.finished || this.round < 0 || !this.grown) return;
    this.busy = true;
    const t = againTally(this.cur, this.grown);
    await this.ctx.say('growagain.count', { what: rowWords(this.cur)[i], n: i === 0 ? t.a : t.b });
    this.busy = false;
  }

  private async tapAnswer(a: Answer) {
    if (this.busy || this.finished || this.step !== 'answer') return;
    this.busy = true;
    const r = this.cur;
    const t = againTally(r);
    if (a === againAnswer(r)) {
      sfx.sparkle();
      this.ctx.pet.cheer();
      if (r.ask === 'pot')
        await this.ctx.say('growagain.result.pot', { n: t.b, m: t.a, color: r.potColors[0] });
      else await this.ctx.say(`growagain.result.${r.ask}`, { n: t.b });
      await this.ctx.tw.wait(0.3);
      return void this.begin();
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const [aWord, bWord] = rowWords(r);
    await this.ctx.say('growagain.wrong', { a: bWord, n: t.b, b: aWord, m: t.a, what: ASK_WHAT[r.ask] });
    if (this.wrongs >= 2 && !this.hintOn) {
      this.hints++;
      this.hintOn = true;
    }
    this.busy = false;
  }

  /** The ghost finger: grow five pairs, then tap the right card. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.round < 0 || this.round >= this.rounds.length) return null;
    if (this.step === 'grow') return { tap: { on: this.token } };
    return { tap: { on: this.cards[againAnswer(this.cur)] } };
  }

  /** Test hook: a condition card's size on screen. */
  get cardSize() {
    return CARD * this.scale;
  }

  destroy() {}

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    await this.ctx.say('grow.done');
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}
