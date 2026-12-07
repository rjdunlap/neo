import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, grass, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { lessonStyle } from '../../app/lesson';
import { tile } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  BASKET_H,
  BASKET_SCALE,
  BASKET_W,
  DROP_GAP,
  DROP_TIME,
  CHAIN_TREES,
  LOOKS,
  chainGlow,
  joinOf,
  PLUS3,
  SLOT,
  TILE,
  basketSpot,
  choosesSign,
  dropStep,
  hintGlow,
  hintGlow3,
  hintTriple,
  hintWay,
  judge,
  judge3,
  layoutFor,
  makeRound,
  keyOp,
  opSign,
  opWord,
  planFor,
  shapeFor,
  takenWays,
  wayKey,
  waysNeeded,
  type ChainGlow,
  type ChainTree,
  type Look,
  type Op,
  type TreeLayout,
  type TreeRound,
  LESSON_LEVELS,
  tripleKey,
} from './logic';
import { FRUIT, fruit } from './common';

/**
 * A plus, a minus, a times or a divide drawn from bars and dots, so it never depends on a font having the glyph; times is a
 * plus turned, and divide a minus with a dot above and below.
 */
function signArt(op: Op, size: number, color: number): Graphics {
  const t = size * 0.18,
    r = size / 2;
  const g = new Graphics().roundRect(-r, -t / 2, size, t, t / 2).fill(color);
  if (op === 'plus' || op === 'times') g.roundRect(-t / 2, -r, t, size, t / 2).fill(color);
  if (op === 'divide')
    g.circle(0, -r * 0.62, t * 0.75)
      .circle(0, r * 0.62, t * 0.75)
      .fill(color);
  if (op === 'times') g.rotation = Math.PI / 4;
  return g;
}

/** Each leaf rings its own pentatonic step and says its sign. */
const LEAF_STEP: Record<Op, number> = { plus: 5, minus: 3, times: 7, divide: 2 };
const LEAF_LINE = {
  plus: 'fsums.plus',
  minus: 'fsums.minus',
  times: 'fsums.times',
  divide: 'fsums8.divide',
} as const;

/** Level 8's regrow button: a small tree on a yellow tile, which puts every fruit back as the tree first grew them. */
function regrowArt(): Container {
  const c = new Container();
  c.addChild(
    tile(TILE, TILE, 'yellow'),
    new Graphics()
      .roundRect(-7, -2, 14, 34, 4)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line })
      .circle(0, -16, 26)
      .fill(swatch.green.fill)
      .stroke({ width: 4, color: swatch.green.line })
      .circle(-10, -20, 6)
      .circle(10, -10, 6)
      .fill(swatch.red.fill),
  );
  return c;
}

/** Each tree's sky and hills; the orchard morning is the game's first look. */
const SCENES: Record<Look, { sky: [number, number]; hills: number[] }> = {
  orchard: { sky: [swatch.green.light, cream], hills: [grass, swatch.green.light] },
  cove: { sky: [swatch.orange.light, swatch.pink.light], hills: [swatch.teal.light, swatch.yellow.light] },
  autumn: {
    sky: [swatch.yellow.light, swatch.orange.light],
    hills: [swatch.orange.light, swatch.yellow.light],
  },
};

/** A lesson's way starts from its bigger fruit, so the count on to the sign is the short one. */
function bigFirst<W extends { a: number; b: number }>(way: W | null, tray: readonly number[]): W | null {
  return way && tray[way.b] > tray[way.a] ? { ...way, a: way.b, b: way.a } : way;
}

class FruitSums implements Game {
  readonly plan;
  readonly signs: boolean;
  /** The sign's number (level 8 changes it with each tree). */
  target: number;
  /** Each fruit's number by tray place (level 8 changes a fruit's number when two join). */
  readonly tray: number[];
  /** Level 8: two fruit and a sign join into one, until one fruit is left; two trees in turn. */
  readonly chain: boolean;
  private readonly trees: readonly ChainTree[];
  /** Which of level 8's trees is up, how many are done, and the joins made on it so far (as "8 × 3 = 24"). */
  tree = 0;
  treesDone = 0;
  steps: string[] = [];
  readonly regrow = new Container();
  /** At level 4 the sign shows a sum, "6 + 4", rather than its total. */
  readonly signSum: readonly [number, number] | null;
  /** At level 5 each right pair drops into the basket and the round ends when the tree is empty. */
  readonly clear: boolean;
  /** At level 6 a way is three fruit in three boxes, joined by two plus signs. */
  readonly three: boolean;
  /** Fruit in the basket, in the order they went in; `gone[i]` says fruit i is off the tree. */
  readonly gone: boolean[] = [];
  private readonly basketOrder: number[] = [];
  private readonly round: TreeRound;
  readonly tiles: Container[] = [];
  readonly leaves = new Map<Op, Container>();
  readonly check = new Container();
  slotA: number | null = null;
  slotB: number | null = null;
  slotC: number | null = null;
  op: Op | null;
  /** Keys of the ways she has made, in order. */
  found: string[] = [];
  /** The hint is on (after two misses on a sum) until the next way is found; what glows follows what is in the boxes. */
  hinted = false;
  readonly look: Look;
  /** Fruit still falling in at the start take no taps. */
  readonly landed: boolean[] = [];
  busy = false;
  finished = false;
  /**
   * Level 1's lesson (docs/definitions/pet-lessons.md): `on` while it plays (taps wait, nothing is counted), `queued` by "Show
   * me how" or the round's opening.
   */
  private readonly lesson = { on: false, queued: false };
  /** The tree's "another way" ask, waiting behind a found way's line (U7 R4), or said at her first touch. */
  private unasked = false;
  misses = 0;
  hints = 0;
  private sumMisses = 0;
  private layout: TreeLayout;
  private view: View;
  private clock = 0;
  private readonly backdrop: Backdrop;
  private readonly ropes = new Graphics();
  private readonly sign = new Container();
  private readonly signNumber;
  private readonly foundText = label('', 40, swatch.brown.line);
  private readonly slots = new Container();
  private readonly equals = new Graphics();
  private readonly fixedPlus: Graphics;
  private readonly fixedPlus2: Graphics;
  private readonly opFace = new Container();
  private readonly checkMark = new Graphics();
  private readonly checkMade = label('', 64, swatch.red.line);
  private readonly pick = new Graphics();
  private readonly glow = new Graphics();
  private readonly basketBack = new Graphics();
  private readonly basketFront = new Graphics();

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.signs = choosesSign(ctx.level);
    const round = (this.round = makeRound(ctx.level, ctx.rng));
    this.target = round.target;
    this.tray = round.tray;
    this.signSum = round.sign ?? null;
    this.clear = !!round.clear;
    this.three = !!round.three;
    this.chain = !!this.plan.chain;
    this.trees = round.trees ?? [];
    this.op = this.signs ? null : 'plus';
    this.look = ctx.rng.pick(LOOKS);
    this.view = ctx.view;
    this.layout = layoutFor(ctx.view, this.plan);
    this.backdrop = new Backdrop(
      { ...SCENES[this.look], horizon: 0.3, clouds: 2, sun: true, seed: 57 },
      ctx.view,
    );
    this.glow.eventMode =
      this.pick.eventMode =
      this.foundText.eventMode =
      this.slots.eventMode =
      this.ropes.eventMode =
      this.equals.eventMode =
      this.basketBack.eventMode =
      this.basketFront.eventMode =
        'none';
    this.basketBack.visible = this.basketFront.visible = this.clear;

    this.signNumber = label(`${this.target}`, 84, ink);
    this.sign.addChild(tile(260, 120, 'yellow'));
    if (this.signSum) {
      // Two small fruit of the round's tree and a plus between them, in the order they are spoken.
      this.signSum.forEach((v, k) => {
        const f = fruit(v, 'pink', shapeFor(this.look, k));
        f.scale.set(0.7);
        f.position.set(k === 0 ? -80 : 80, 0);
        this.sign.addChild(f);
      });
      this.sign.addChild(signArt('plus', 40, swatch.brown.line));
    }
    // The numeral stays on the sign (hidden at level 4) so it is destroyed with the stage.
    this.signNumber.visible = !this.signSum;
    this.sign.addChild(this.signNumber);
    this.sign.eventMode = 'none';

    for (const at of this.three ? (['a', 'b', 'c'] as const) : (['a', 'b'] as const))
      this.slots.addChild(this.slotArt(at));
    this.fixedPlus = signArt('plus', this.three ? PLUS3 : 56, swatch.brown.line);
    this.fixedPlus2 = signArt('plus', PLUS3, swatch.brown.line);
    if (this.signs) this.slots.addChild(this.slotArt('op'));
    this.opFace.eventMode = 'none';

    this.checkMark
      .moveTo(-26, 4)
      .lineTo(-8, 24)
      .lineTo(28, -22)
      .stroke({ width: 14, color: 0xffffff, cap: 'round', join: 'round' });
    this.check.addChild(tile(SLOT, SLOT, 'green'), this.checkMark, this.checkMade);
    this.checkMade.visible = false;
    this.check.hitArea = new Rectangle(-SLOT / 2, -SLOT / 2, SLOT, SLOT);
    onTap(this.check, () => this.tapCheck());

    this.regrow.visible = this.chain;
    this.regrow.addChild(regrowArt());
    this.regrow.hitArea = new Rectangle(-TILE / 2, -TILE / 2, TILE, TILE);
    onTap(this.regrow, () => this.tapRegrow());
    this.tray.forEach((v, i) => {
      const c = fruit(v, FRUIT[i % FRUIT.length], shapeFor(this.look, i));
      c.hitArea = new Rectangle(-TILE / 2, -TILE / 2, TILE, TILE);
      onTap(c, () => this.tapTile(i));
      this.tiles.push(c);
      this.landed.push(false);
      this.gone.push(false);
    });
    if (this.signs) {
      for (const op of this.plan.ops) {
        const leaf = new Container();
        leaf.addChild(tile(TILE, TILE, 'green'), signArt(op, 58, 0xffffff));
        leaf.hitArea = new Rectangle(-TILE / 2, -TILE / 2, TILE, TILE);
        onTap(leaf, () => this.tapLeaf(op));
        this.leaves.set(op, leaf);
      }
    }
    ctx.stage.addChild(
      this.backdrop,
      this.ropes,
      this.sign,
      this.foundText,
      this.slots,
      this.equals,
      this.fixedPlus,
      this.fixedPlus2,
      this.opFace,
      this.check,
      this.regrow,
      ...this.leaves.values(),
      this.pick,
      this.basketBack,
      ...this.tiles,
      this.basketFront,
      this.glow,
    );
    this.fixedPlus.visible = !this.signs;
    this.fixedPlus.eventMode = this.fixedPlus2.eventMode = 'none';
    this.fixedPlus2.visible = this.three;
    this.resize(ctx.view);
    // Up in the tree until start() drops them: lifted by the pivot, so layout and resize stay put.
    for (const t of this.tiles) t.pivot.y = t.y + TILE;
  }

  private slotArt(at: 'a' | 'b' | 'c' | 'op'): Graphics {
    const g = new Graphics()
      .roundRect(-SLOT / 2, -SLOT / 2, SLOT, SLOT, 24)
      .fill({ color: cream, alpha: 0.75 })
      .stroke({ width: 5, color: swatch.brown.line, alpha: 0.7 });
    g.label = at;
    return g;
  }

  start() {
    this.drop();
    if (LESSON_LEVELS.includes(this.ctx.level) && this.ctx.lesson && !this.ctx.demo) {
      // The lesson opens the round once the fruit have landed; it ends with the round's own ask.
      this.lesson.queued = true;
      return;
    }
    if (this.signSum) void this.ctx.instruct('fsums.start4', this.signWords());
    else if (this.clear) void this.ctx.instruct('fsums.start5', { n: this.target });
    else if (this.three) void this.ctx.instruct('fsums.start6', { n: this.target });
    else if (this.chain) void this.ctx.instruct('fsums8.start', { n: this.target });
    else if (this.plan.times) void this.ctx.instruct('fsums.start7', { n: this.target });
    else void this.ctx.instruct(this.signs ? 'fsums.start3' : 'fsums.start', { n: this.target });
  }

  /** The sign's sum, for the level-4 lines. */
  private signWords() {
    const [p, q] = this.signSum ?? [0, 0];
    return { p, q, n: this.target };
  }

  /** The ways that are no longer new: the sign's own sum at level 4, then hers. */
  taken(): string[] {
    return takenWays(this.round, this.found);
  }

  /** The tree drops its fruit: each falls from above the top edge and lands with a bounce on a falling note. */
  private drop() {
    this.tiles.forEach((t, i) => {
      void this.ctx.tw
        .to(t.pivot, { y: 0 }, { duration: DROP_TIME, delay: i * DROP_GAP, ease: ease.outBack })
        .then(() => {
          if (this.finished) return;
          this.landed[i] = true;
          sfx.pop(dropStep(i));
        });
    });
  }

  /** A found way's two fruit take a little hop. */
  private hop(i: number) {
    const t = this.tiles[i];
    void this.ctx.tw.to(t.pivot, { y: 34 }, { duration: 0.14, ease: ease.outQuad }).then(() => {
      if (!this.finished) void this.ctx.tw.to(t.pivot, { y: 0 }, { duration: 0.2, ease: ease.outBack });
    });
  }

  destroy() {
    this.finished = true;
  }

  // ---- play ----

  private tapTile(i: number) {
    if (this.busy || this.finished || !this.landed[i] || this.gone[i]) return;
    this.askNow();
    if (this.slotA === i) this.slotA = null;
    else if (this.slotB === i) this.slotB = null;
    else if (this.slotC === i) this.slotC = null;
    else if (this.slotA === null) this.slotA = i;
    else if (this.three && this.slotB !== null)
      this.slotC = i; // all full: the newest is swapped, as with two
    else this.slotB = i; // both full: the newest one is swapped for this fruit, which is free
    sfx.marimba(this.tray[i] % 8, 0.4);
    void this.ctx.say('fsums.num', { n: this.tray[i] });
    this.afterChange();
  }

  private tapLeaf(op: Op) {
    if (this.busy || this.finished) return;
    this.askNow();
    this.op = this.op === op ? null : op;
    if (this.op) {
      sfx.bell(LEAF_STEP[this.op], 0.3);
      void this.ctx.say(LEAF_LINE[this.op]);
    } else sfx.bell(3, 0.3);
    this.afterChange();
  }

  private afterChange() {
    this.checkMade.visible = false;
    this.checkMark.visible = true;
    this.place();
  }

  /** Move every piece to where the state says it is: fruit in their boxes or home, the chosen sign in its box and ringed. */
  private place(animate = true) {
    const l = this.layout;
    this.tiles.forEach((t, i) => {
      if (!animate || !this.gone[i]) this.ctx.tw.kill(t.position);
      if (this.gone[i]) {
        // In the basket: its own tween carries it there; a resize puts it straight in its spot.
        if (!animate) {
          const to = basketSpot(l.basket, this.basketOrder.indexOf(i));
          t.position.set(to.x, to.y);
        }
        return;
      }
      const to = i === this.slotA ? l.a : i === this.slotB ? l.b : i === this.slotC ? l.c : l.tiles[i];
      if (animate)
        void this.ctx.tw.to(t.position, { x: to.x, y: to.y }, { duration: 0.22, ease: ease.outBack });
      else t.position.set(to.x, to.y);
    });
    this.opFace.removeChildren().forEach((c) => c.destroy());
    if (this.signs && this.op) {
      this.opFace.addChild(signArt(this.op, 56, swatch.brown.line));
      this.opFace.position.set(l.op.x, l.op.y);
    }
    this.pick.clear();
    const leaf = this.op && this.leaves.get(this.op);
    if (this.signs && leaf)
      this.pick
        .roundRect(leaf.x - TILE / 2 - 6, leaf.y - TILE / 2 - 6, TILE + 12, TILE + 12, 22)
        .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private tapCheck() {
    if (this.busy || this.finished) return;
    this.askNow();
    if (this.three) return this.checkThree();
    if (this.chain) return void this.checkJoin();
    if (this.slotA === null || this.slotB === null || this.op === null) {
      sfx.pop(3);
      void this.ctx.say(this.signs ? 'fsums.fillsign' : 'fsums.fill');
      return;
    }
    const av = this.tray[this.slotA],
      bv = this.tray[this.slotB],
      op = this.op;
    const verdict = judge(av, op, bv, this.target, this.taken());
    const words = { ...this.signWords(), a: av, b: bv, op: opWord(op), m: verdict.made };
    if (verdict.kind === 'below') {
      sfx.pop(2);
      void this.ctx.say('fsums.below', words);
      return;
    }
    if (verdict.kind === 'same') {
      sfx.pop(4);
      const theSign = this.signSum && wayKey(av, op, bv) === this.taken()[0];
      void this.ctx.say(theSign ? 'fsums.samesign' : 'fsums.same', words);
      this.clearSlots();
      return;
    }
    if (verdict.kind === 'wrong') {
      this.misses++;
      this.sumMisses++;
      this.checkMark.visible = false;
      this.checkMade.text = `${verdict.made}`;
      this.checkMade.visible = true;
      sfx.boing();
      void this.hearWrong(words, this.lightHint());
      return;
    }
    void this.celebrate(words, verdict.key);
  }

  /** Level 6: three fruit in the boxes, or a nudge for the one still missing (never a miss). */
  private checkThree() {
    const boxed = [this.slotA, this.slotB, this.slotC].filter((i): i is number => i !== null);
    if (boxed.length < 3) {
      sfx.pop(3);
      void this.ctx.say(boxed.length === 2 ? 'fsums.third' : 'fsums.fill6');
      return;
    }
    const [a, b, c] = boxed.map((i) => this.tray[i]);
    const verdict = judge3([a, b, c], this.target, this.found);
    const words = { n: this.target, a, b, c, m: verdict.made };
    if (verdict.kind === 'same') {
      sfx.pop(4);
      void this.ctx.say('fsums.same', words);
      this.clearSlots();
      return;
    }
    if (verdict.kind === 'right') return void this.celebrate(words, verdict.key);
    this.misses++;
    this.sumMisses++;
    this.checkMark.visible = false;
    this.checkMade.text = `${verdict.made}`;
    this.checkMade.visible = true;
    sfx.boing();
    void this.hearWrong(words, this.lightHint());
  }

  // ---- level 8: joining ----

  /** The fruit still on the tree, by tray place. */
  vals(): (number | null)[] {
    return this.tray.map((v, i) => (this.gone[i] ? null : v));
  }

  /** Level 8's check: the two fruit join into the first one's place, and the last fruit left is the tree's answer. */
  private async checkJoin() {
    if (this.slotA === null || this.slotB === null || this.op === null) {
      sfx.pop(3);
      void this.ctx.say('fsums.fillsign');
      return;
    }
    const a = this.slotA,
      b = this.slotB,
      av = this.tray[a],
      bv = this.tray[b],
      op = this.op;
    const r = joinOf(av, op, bv);
    const words = { n: this.target, a: av, b: bv, op: opWord(op) };
    if (!r.ok) {
      sfx.pop(2);
      void this.ctx.say(r.why === 'below' ? 'fsums.below' : 'fsums8.uneven', words);
      return;
    }
    this.busy = true;
    this.steps.push(`${av} ${opSign(op)} ${bv} = ${r.made}`);
    this.showSteps();
    this.tray[a] = r.made;
    this.gone[b] = true;
    this.slotA = this.slotB = null;
    this.op = null;
    this.paint(a);
    const t = this.tiles[b];
    t.eventMode = 'none';
    void this.ctx.tw.to(t.scale, { x: 0, y: 0 }, { duration: 0.26, ease: ease.inQuad });
    void this.ctx.tw.to(
      t.position,
      { x: this.layout.tiles[a].x, y: this.layout.tiles[a].y },
      { duration: 0.26 },
    );
    sfx.pop(6);
    this.afterChange();
    this.hop(a);
    await this.ctx.tw.wait(0.3);
    if (this.finished) return;
    t.visible = false;
    const rest = this.vals().filter((v) => v !== null);
    if (rest.length > 1) {
      this.busy = false;
      void this.ctx.say('fsums8.join', { ...words, m: r.made });
      return;
    }
    if (r.made === this.target) return this.treeMade();
    // The last fruit is not the number: a miss, and the tree grows its fruit back.
    this.misses++;
    this.sumMisses++;
    this.checkMark.visible = false;
    this.checkMade.text = `${r.made}`;
    this.checkMade.visible = true;
    sfx.boing();
    await this.ctx.say('fsums8.wrong', { n: this.target, m: r.made });
    if (this.finished) return;
    this.regrowTree();
    this.busy = false;
    if (this.lightHint()) void this.ctx.say('fsums.hint');
  }

  /** A fruit's numeral, rewritten for its number now (smaller for two and three digits, as `fruit` draws it). */
  private paint(i: number) {
    const n = this.tiles[i].children.find((c): c is Text => c instanceof Text);
    if (!n) return;
    const v = this.tray[i];
    n.text = `${v}`;
    n.style.fontSize = v >= 100 ? 38 : v >= 10 ? 50 : 60;
  }

  private showSteps() {
    this.foundText.text = this.steps.join('   ');
    this.fitFound();
  }

  /** The regrow button: free, and the boxes empty. */
  private tapRegrow() {
    if (this.busy || this.finished || !this.chain) return;
    if (this.steps.length === 0 && this.slotA === null && this.slotB === null) return void sfx.pop(3);
    sfx.bell(4, 0.3);
    void this.ctx.say('fsums8.regrow');
    this.regrowTree();
  }

  /** Every fruit back as the tree first grew them, and its joins forgotten. */
  private regrowTree() {
    const tree = this.trees[this.tree];
    tree.tray.forEach((v, i) => {
      this.tray[i] = v;
      this.gone[i] = false;
      const t = this.tiles[i];
      this.ctx.tw.kill(t.scale);
      t.scale.set(1);
      t.visible = true;
      t.eventMode = 'static';
      this.paint(i);
    });
    this.steps = [];
    this.showSteps();
    this.slotA = this.slotB = null;
    this.op = null;
    this.afterChange();
  }

  /** The last fruit is the number: the tree is done, then the next one drops its fruit, or the round ends. */
  private async treeMade() {
    this.treesDone++;
    this.hinted = false;
    this.sumMisses = 0;
    sfx.sparkle();
    this.ctx.particles.burst(this.layout.check.x, this.layout.check.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.green.fill, swatch.pink.fill],
      count: 18,
      speed: [120, 260],
      gravity: 300,
      life: [0.5, 0.9],
    });
    await this.ctx.say('fsums8.right', { n: this.target });
    if (this.finished) return;
    if (this.treesDone >= CHAIN_TREES) {
      this.finished = true;
      await this.ctx.say('fsums8.done');
      await this.ctx.tw.wait(0.6);
      this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    this.tree++;
    const next = this.trees[this.tree];
    this.target = next.target;
    this.signNumber.text = `${this.target}`;
    this.regrowTree();
    this.place(false);
    for (let i = 0; i < this.tiles.length; i++) {
      this.landed[i] = false;
      this.tiles[i].pivot.y = this.tiles[i].y + TILE;
    }
    this.drop();
    this.busy = false;
    void this.ctx.instruct('fsums8.next', { n: this.target });
  }

  /** After two misses on a sum the first fruit of a way she has not found glows; that is one hint, counted when it appears. */
  private lightHint(): boolean {
    if (this.sumMisses < 2) return false;
    if (!this.hinted) {
      if (!this.glowing()) return false;
      this.hinted = true;
      this.hints++;
    }
    return true;
  }

  /** What glows now: the next step of a way she has not found, from what is in the boxes. */
  glowing(): ChainGlow | null {
    if (this.chain)
      return chainGlow(this.vals(), this.plan.ops, this.target, this.slotA, this.slotB, this.op);
    if (this.three)
      return hintGlow3(this.tray, this.target, this.found, [this.slotA, this.slotB, this.slotC]);
    return hintGlow(
      this.tray,
      this.plan.ops,
      this.target,
      this.taken(),
      this.slotA,
      this.slotB,
      this.signs ? this.op : 'plus',
      this.gone,
    );
  }

  private async hearWrong(words: Record<string, string | number>, hint: boolean) {
    const boxed = `${this.slotA},${this.slotB},${this.slotC}`;
    await this.ctx.say(this.signSum ? 'fsums.wrong4' : this.three ? 'fsums.wrong6' : 'fsums.wrong', words);
    // See why reads the boxes as they were at the miss: skipped once she has changed them or a lesson has started.
    const still = () =>
      !this.finished &&
      !this.lesson.on &&
      !this.lesson.queued &&
      boxed === `${this.slotA},${this.slotB},${this.slotC}`;
    if (this.lessonLevel() && still()) await this.seeWhy(words);
    else if (this.three && still()) await this.seeWhyThree(words);
    if (hint && !this.finished && !this.lesson.on && !this.lesson.queued) await this.ctx.say('fsums.hint');
  }

  private async celebrate(words: Record<string, string | number>, key: string) {
    this.busy = true;
    this.found.push(key);
    this.foundText.text = this.found.map((k) => this.sentence(k)).join(this.clear ? '   ' : '     ');
    this.fitFound();
    this.checkMark.visible = true;
    this.checkMade.visible = false;
    this.hinted = false;
    if (this.clear) this.toBasket();
    else {
      if (this.slotA !== null) this.hop(this.slotA);
      if (this.slotB !== null) this.hop(this.slotB);
      if (this.slotC !== null) this.hop(this.slotC);
    }
    sfx.sparkle();
    this.ctx.particles.burst(this.layout.check.x, this.layout.check.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.green.fill, swatch.pink.fill],
      count: 18,
      speed: [120, 260],
      gravity: 300,
      life: [0.5, 0.9],
    });
    const line = this.ctx.say(
      this.signSum
        ? 'fsums.right4'
        : this.clear
          ? 'fsums.right5'
          : this.three
            ? 'fsums.right6'
            : 'fsums.right',
      words,
    );
    if (this.found.length >= waysNeeded(this.plan)) {
      // The last way's line is heard out, because the closing line would cut it.
      await line;
      this.finished = true;
      await this.ctx.say(
        this.signSum ? 'fsums.done4' : this.clear ? 'fsums.done5' : this.three ? 'fsums.done6' : 'fsums.done',
        words,
      );
      await this.ctx.tw.wait(0.6);
      this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    // The found way's line never holds the tree (U7 R4): after the fruit's hop (or the flight to the basket) the boxes
    // clear and input reopens while it plays; the found sentence stays on screen, and the "another way" ask waits for the
    // line, or is said at her first touch.
    await this.ctx.tw.wait(this.clear ? 0.45 : 0.34);
    if (this.finished) return;
    this.clearSlots();
    this.sumMisses = 0;
    this.busy = false;
    const at = this.found.length;
    this.unasked = true;
    await line;
    if (this.found.length === at) this.askNow();
  }

  // ---- the pet's lessons (levels 1, 4 and 6) and see-why ----

  /** Adding two fruit to a number on the sign, the plain plus levels (1 and 2): where the lesson's idea is the whole game. */
  private lessonLevel(): boolean {
    return !this.signs && !this.signSum && !this.clear && !this.three && !this.chain && this.ctx.level <= 2;
  }

  /**
   * The pause sheet's "Show me how" at level 1: the boxes empty and the pet teaches on this tree as soon as it is waiting for
   * her. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !LESSON_LEVELS.includes(this.ctx.level)) return;
    this.lesson.queued = true;
  }

  /**
   * The pet makes the number on the real tree (school, `explain`): it starts from one fruit and asks how many more fill the gap
   * to the sign, counts on, finds that fruit and reads the sum; the fruit go home. Then a faded example: it boxes the first
   * fruit of a different way and she finds its partner. Nothing in it is a miss, a hint or a found way.
   */
  private teach() {
    return this.three ? this.teachTen() : this.teachAdding();
  }

  private async teachAdding() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    this.busy = true;
    this.unasked = false;
    this.slotA = this.slotB = null;
    this.afterChange();
    const n = this.target;
    // Level 4: the sign shows a sum, and the lesson is that equals means "the same as" (6 + 4 = 7 + 3), not "the answer is".
    const same = this.signSum ? this.signWords() : null;
    const watch = bigFirst(hintWay(this.tray, this.plan.ops, n, this.taken(), null, this.gone), this.tray);
    const alive = () => !this.finished;
    await this.ctx.teach?.(true);
    if (same && alive()) {
      this.pulse(this.sign);
      await this.ctx.say('fsumslesson.sign4', same);
    }
    if (watch && alive()) {
      const a = this.tray[watch.a],
        b = this.tray[watch.b];
      this.slotA = watch.a;
      this.afterChange();
      sfx.marimba(a % 8, 0.4);
      // The guided style (not a band this game has yet) and explain say the same here: one fruit, then the gap.
      const think = same
        ? 'fsumslesson.same4'
        : lessonStyle(this.ctx.band) === 'explain'
          ? 'fsumslesson.think'
          : 'fsumslesson.watch';
      await this.ctx.say(think, { n, a });
      for (let k = a + 1; k <= n && alive(); k++) {
        sfx.pop(Math.min(9, 3 + k - a));
        await this.ctx.say('count', { n: k });
      }
      if (!alive()) return;
      await this.ctx.say('fsumslesson.gap', { a, b, n });
      this.slotB = watch.b;
      this.afterChange();
      this.hop(watch.b);
      sfx.marimba(b % 8, 0.4);
      if (same) this.pulse(this.sign);
      await this.ctx.say(same ? 'fsumslesson.why4' : 'fsumslesson.why', { ...same, a, b, n });
      if (!alive()) return;
      this.slotA = this.slotB = null;
      this.afterChange();
      await this.ctx.tw.wait(0.4);
    }
    if (!alive()) return;
    // Faded: the pet boxes the first fruit of a different way, and she finds its partner.
    const fade = bigFirst(
      hintWay(
        this.tray,
        this.plan.ops,
        n,
        watch ? [...this.taken(), wayKey(this.tray[watch.a], 'plus', this.tray[watch.b])] : this.taken(),
        null,
        this.gone,
      ),
      this.tray,
    );
    if (fade) {
      this.slotA = fade.a;
      this.afterChange();
      sfx.marimba(this.tray[fade.a] % 8, 0.4);
      await this.ctx.say('fsumslesson.start', { a: this.tray[fade.a], n });
    }
    await this.ctx.teach?.(false);
    lesson.on = false;
    this.busy = false;
    if (!alive()) return;
    if (fade)
      void this.ctx.instruct(same ? 'fsumslesson.finish4' : 'fsumslesson.finish', {
        ...same,
        a: this.tray[fade.a],
        n,
      });
    else if (same) void this.ctx.instruct('fsums.start4', same);
    else void this.ctx.instruct('fsums.start', { n });
  }

  /** The sign (or any piece) swells and settles once, so the pet's words point at it. */
  private pulse(on: Container) {
    void this.ctx.tw.to(on.scale, { x: 1.12, y: 1.12 }, { duration: 0.18, ease: ease.outQuad }).then(() => {
      if (!this.finished)
        void this.ctx.tw.to(on.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    });
  }

  /**
   * Level 6's lesson (school, `explain`): make ten first. The pet boxes a pair that makes ten ("7 and 3 make ten!"), then the
   * third fruit, counting on from ten to the sign, and reads 7 + 3 + 4 = 14; the fruit go home. Faded: it boxes two fruit of a
   * different way, says what they make, and she finds the third. Nothing in it is a miss, a hint or a found way.
   */
  private async teachTen() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    this.busy = true;
    this.unasked = false;
    this.slotA = this.slotB = this.slotC = null;
    this.afterChange();
    const n = this.target;
    const watch = hintTriple(this.tray, n, this.found, []);
    const alive = () => !this.finished;
    await this.ctx.teach?.(true);
    let shown: string | null = null;
    if (watch && alive()) {
      const [a, b, c] = watch.map((i) => this.tray[i]);
      this.slotA = watch[0];
      this.slotB = watch[1];
      this.afterChange();
      sfx.marimba(a % 8, 0.4);
      // The hint puts a pair that makes ten first; a tray with none still teaches "two, then the third".
      const ten = a + b === 10;
      await this.ctx.say(ten ? 'fsumslesson.ten6' : 'fsumslesson.pair6', { n, a, b, s: a + b });
      if (!alive()) return;
      this.slotC = watch[2];
      this.afterChange();
      this.hop(watch[2]);
      for (let k = a + b + 1; k <= n && alive(); k++) {
        sfx.pop(Math.min(9, 3 + k - a - b));
        await this.ctx.say('count', { n: k });
      }
      if (!alive()) return;
      await this.ctx.say(ten ? 'fsumslesson.on6' : 'fsumslesson.on6b', { n, a, b, c, s: a + b });
      shown = tripleKey([a, b, c]);
      this.slotA = this.slotB = this.slotC = null;
      this.afterChange();
      await this.ctx.tw.wait(0.4);
    }
    if (!alive()) return;
    // Faded: the pet boxes two fruit of a different way, and she finds the third.
    const fade = hintTriple(this.tray, n, shown ? [...this.found, shown] : this.found, []);
    const s = fade ? this.tray[fade[0]] + this.tray[fade[1]] : 0;
    if (fade) {
      this.slotA = fade[0];
      this.slotB = fade[1];
      this.afterChange();
      sfx.marimba(this.tray[fade[0]] % 8, 0.4);
      await this.ctx.say('fsumslesson.start6', { a: this.tray[fade[0]], b: this.tray[fade[1]], s, n });
    }
    await this.ctx.teach?.(false);
    lesson.on = false;
    this.busy = false;
    if (!alive()) return;
    if (fade) void this.ctx.instruct('fsumslesson.finish6', { s, n });
    else void this.ctx.instruct('fsums.start6', { n });
  }

  /**
   * See why at level 6: a wrong three is read the make-ten way. When two of them make ten, they hop and the pet says ten and the
   * third make the sum, against the ten and how many the sign needs; otherwise it points her to two that make ten first.
   */
  private async seeWhyThree(words: Record<string, string | number>) {
    const m = Number(words.m),
      n = this.target;
    const boxed = [this.slotA, this.slotB, this.slotC];
    if (!Number.isFinite(m) || m === n || boxed.includes(null)) return;
    const [i, j, k] = boxed as number[];
    const pair = [
      [i, j, k],
      [i, k, j],
      [j, k, i],
    ].find(([p, q]) => this.tray[p] + this.tray[q] === 10);
    if (pair) {
      this.hop(pair[0]);
      this.hop(pair[1]);
      await this.ctx.say('fsumslesson.ten6why', {
        a: this.tray[pair[0]],
        b: this.tray[pair[1]],
        c: this.tray[pair[2]],
        m,
        d: n - 10,
        n,
      });
    } else if (n > 10) await this.ctx.say('fsumslesson.noten6', { n, d: n - 10 });
  }

  /**
   * See why, at the plain plus levels: a sum that misses says how far off it is and which way to swap, keeping the first fruit
   * and changing its partner (too many wants a smaller one, too few a bigger one).
   */
  private async seeWhy(words: Record<string, string | number>) {
    const m = Number(words.m),
      n = this.target;
    const boxed = [this.slotA, this.slotB];
    if (!Number.isFinite(m) || m === n || boxed.includes(null)) return;
    // Keep the fruit that has a partner on the tree; swapping the other one is a change that can work.
    const keep = boxed.find((i) =>
      this.tray.some((v, j) => j !== i && !this.gone[j] && v === n - this.tray[i!]),
    );
    if (keep === undefined || keep === null) return;
    const other = boxed.find((i) => i !== keep)!;
    await this.ctx.say(m > n ? 'fsumslesson.over' : 'fsumslesson.under', {
      a: this.tray[keep],
      b: this.tray[other],
      d: Math.abs(m - n),
    });
  }

  /** Says the "another way" ask if it is still waiting behind a found way's line. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    if (this.signSum) void this.ctx.instruct('fsums.again4', this.signWords());
    else if (this.clear) void this.ctx.instruct('fsums.again5', { n: this.target });
    else void this.ctx.instruct('fsums.again', { n: this.target });
    return true;
  }

  /** The guide was tapped while the ask waits: say "another way" now rather than the tree's first ask. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** "7 + 5 = 12" for a found way, rebuilt from its key; at level 4 "7 + 5 = 6 + 4", at level 6 "2 + 3 + 7 = 12", or "3 × 4 = 12". */
  private sentence(key: string): string {
    const parts = key.slice(1).split(',');
    const total = this.signSum ? `${this.signSum[0]} + ${this.signSum[1]}` : `${this.target}`;
    return `${parts.join(` ${opSign(keyOp(key))} `)} = ${total}`;
  }

  /** The right pair leaves the tree: both fruit shrink into the basket, and the boxes are empty again. */
  private toBasket() {
    for (const i of [this.slotA, this.slotB]) {
      if (i === null) continue;
      this.gone[i] = true;
      this.basketOrder.push(i);
      const t = this.tiles[i],
        to = basketSpot(this.layout.basket, this.basketOrder.length - 1);
      t.eventMode = 'none';
      void this.ctx.tw.to(t.position, { x: to.x, y: to.y }, { duration: 0.45, ease: ease.inOutSine });
      void this.ctx.tw.to(t.scale, { x: BASKET_SCALE, y: BASKET_SCALE }, { duration: 0.45 });
    }
    sfx.pop(6);
    this.slotA = this.slotB = null;
  }

  /** The found ways stay on one line under the sign, narrower than the screen. */
  private fitFound() {
    this.foundText.scale.set(1);
    const room = this.view.w - 260;
    if (this.foundText.width > room) this.foundText.scale.set(room / this.foundText.width);
  }

  private clearSlots() {
    this.slotA = this.slotB = this.slotC = null;
    if (this.signs) this.op = null;
    this.afterChange();
  }

  // ---- shell hooks ----

  resize(view: View) {
    this.view = view;
    const l = (this.layout = layoutFor(view, this.plan));
    this.backdrop.resize(view);
    this.sign.position.set(l.sign.x, l.sign.y);
    this.foundText.position.set(l.found.x, l.found.y);
    this.fitFound();
    this.drawBasket(l.basket);
    this.ropes
      .clear()
      .moveTo(l.sign.x - 90, 0)
      .lineTo(l.sign.x - 90, l.sign.y - 56)
      .moveTo(l.sign.x + 90, 0)
      .lineTo(l.sign.x + 90, l.sign.y - 56)
      .stroke({ width: 6, color: wood.line });
    const slotNodes = this.slots.children as Graphics[];
    for (const s of slotNodes) {
      const at = s.label === 'a' ? l.a : s.label === 'b' ? l.b : s.label === 'c' ? l.c : l.op;
      s.position.set(at.x, at.y);
    }
    this.fixedPlus.position.set(l.op.x, l.op.y);
    this.fixedPlus2.position.set(l.op2.x, l.op2.y);
    this.equals
      .clear()
      .roundRect(l.equals.x - 22, l.equals.y - 16, 44, 9, 4)
      .roundRect(l.equals.x - 22, l.equals.y + 7, 44, 9, 4)
      .fill(swatch.brown.line);
    this.check.position.set(l.check.x, l.check.y);
    this.regrow.position.set(l.regrow.x, l.regrow.y);
    let k = 0;
    for (const leaf of this.leaves.values()) {
      leaf.position.set(l.leaves[k].x, l.leaves[k].y);
      k++;
    }
    this.place(false);
  }

  /** A woven basket: the back sits behind the fruit and the front band in front, so fruit peek over the rim. */
  private drawBasket(at: { x: number; y: number }) {
    const w = BASKET_W,
      h = BASKET_H;
    this.basketBack
      .clear()
      .ellipse(at.x, at.y - h / 2 + 8, w / 2, 16)
      .fill(wood.line)
      .ellipse(at.x, at.y + h / 2 + 4, w / 2 - 6, 9)
      .fill({ color: ink, alpha: 0.12 });
    this.basketFront
      .clear()
      .roundRect(at.x - w / 2, at.y - h / 2 + 8, w, h - 8, 22)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line });
    for (let k = 1; k < 4; k++) {
      const y = at.y - h / 2 + 8 + (k * (h - 8)) / 4;
      this.basketFront.moveTo(at.x - w / 2 + 10, y).lineTo(at.x + w / 2 - 10, y);
    }
    this.basketFront.stroke({ width: 3, color: wood.line, alpha: 0.5 });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.lesson.queued && !this.lesson.on && !this.busy && !this.finished && this.landed.every(Boolean))
      void this.teach();
    this.glow.clear();
    if (!this.hinted || this.busy || this.finished) return;
    const at = this.glowing();
    if (!at) return;
    const on =
      'tile' in at
        ? this.tiles[at.tile]
        : 'leaf' in at
          ? this.leaves.get(at.leaf)!
          : 'regrow' in at
            ? this.regrow
            : this.check;
    this.glow
      .circle(on.x, on.y + ('tile' in at ? 4 : 0), 62 + 4 * Math.sin(this.clock * 5))
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.lesson.on || !this.landed.every(Boolean)) return null;
    if (this.chain) {
      // Joining: the bot follows the hint's own steps, and regrows the tree if the fruit left cannot make the number.
      const at = this.glowing();
      if (!at) return null;
      if ('tile' in at) return { tap: { on: this.tiles[at.tile] }, pause: 0.35 };
      if ('leaf' in at) {
        const on = this.op !== null && this.op !== at.leaf ? this.op : at.leaf;
        return { tap: { on: this.leaves.get(on)! }, pause: 0.35 };
      }
      return { tap: { on: 'regrow' in at ? this.regrow : this.check } };
    }
    if (this.three) {
      // Three fruit: the bot follows the hint's own steps, a stray boxed fruit home, then the pair that makes ten.
      const at = hintGlow3(this.tray, this.target, this.found, [this.slotA, this.slotB, this.slotC]);
      if (!at || 'leaf' in at) return null;
      return 'tile' in at ? { tap: { on: this.tiles[at.tile] }, pause: 0.35 } : { tap: { on: this.check } };
    }
    const way = hintWay(this.tray, this.plan.ops, this.target, this.taken(), null, this.gone);
    if (!way) return null;
    const want = [way.a, way.b],
      have = [this.slotA, this.slotB];
    for (let k = 0; k < 2; k++) {
      const h = have[k];
      if (h !== null && h !== want[k]) return { tap: { on: this.tiles[h] } };
    }
    if (have[0] === null) return { tap: { on: this.tiles[want[0]] }, pause: 0.35 };
    if (have[1] === null) return { tap: { on: this.tiles[want[1]] }, pause: 0.35 };
    if (this.signs && this.op !== way.op) {
      if (this.op !== null) return { tap: { on: this.leaves.get(this.op)! }, pause: 0.35 };
      return { tap: { on: this.leaves.get(way.op)! }, pause: 0.35 };
    }
    return { tap: { on: this.check } };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new FruitSums(ctx);
