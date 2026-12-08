import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, grass, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  bucket as bucketArt,
  button,
  drop as dropArt,
  fillInside,
  fillLine,
  jar as jarArt,
  pot as potArt,
  ratioTable,
  tally,
} from './art';
import { entryId } from '../../content/journal';
import {
  BUTTON_H,
  batchesFor,
  BUTTON_W,
  capFor,
  JAR_H,
  JAR_W,
  POT_H,
  POT_W,
  check,
  completeBatches,
  countsOf,
  glowFor,
  layout,
  makeRound,
  isShelfColour,
  mix,
  mixName,
  multipleOf,
  picture,
  SOLVE_STEPS,
  planFor,
  potsFor,
  ratioTable as tableFor,
  recipeOf,
  rescueCounts,
  rowOf,
  sizeFor,
  solveFrom,
  type Glow,
  type Layout,
  type Plan,
  type Pot,
  type Sample,
} from './logic';
import { JarShelf } from './shelf';

/** A sample's recipe as speech slots: two pots, or three at level 5. */
export const recipeWords = (s: Sample): Record<string, string | number> => ({
  a: s.counts[0],
  potA: s.pots[0],
  b: s.counts[1],
  potB: s.pots[1],
  ...(s.pots.length > 2 ? { c: s.counts[2], potC: s.pots[2] } : {}),
});

type Button = 'undo' | 'tip' | 'check';

class PaintMixer implements Game {
  readonly plan: Plan;
  readonly samples: Sample[];
  /** Pots on screen, left to right as laid out from the right edge. */
  readonly pots: Pot[];
  bucketIndex = 0;
  drops: Pot[] = [];
  misses = 0;
  hints = 0;
  /** Level 5: the recipes whose buckets matched this round, for the journal's paint shelf. */
  readonly matched: string[] = [];
  /** Level 4: the first way's multiple once it is made (the second way must differ), else null. */
  done: number | null = null;
  /** Bumped on every new bucket or way, so a line or ghost pour from an earlier one never acts on this one. */
  private turn = 0;
  /** Misses on the bucket in play; the second lights the glow. */
  bucketMisses = 0;
  /** The glowing control, once help is on; retargeted after every change until the match. */
  glow: Glow | null = null;
  /** A hint has been counted for this bucket. */
  hinted = false;
  busy = false;
  finished = false;
  /** Level 4's "a different amount" ask, waiting behind `pm.one-way` (U7 R4): said when it ends, at her first pour or button, or by the guide. */
  private unasked: (() => void) | null = null;
  /** The ghost pour is running (a second Help after the glow). */
  pouring = false;
  readonly potNodes = new Map<Pot, Container>();
  readonly buttons = new Map<Button, Container>();
  readonly jarNode = new Container();
  private layoutNow: Layout;
  private clock = 0;
  private readonly backdrop: Backdrop;
  private readonly bucketNode: Container;
  private readonly inside: Graphics;
  private readonly rowsNode: Container;
  private readonly recipeNode = new Container();
  private readonly tableNode = new Container();
  private readonly flights = new Container();
  private readonly glowRing = new Graphics();

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.samples = makeRound(ctx.level, ctx.rng, isShelfColour(ctx.request) ? ctx.request : undefined);
    this.pots = potsFor(this.sample);
    this.backdrop = new Backdrop(
      {
        sky: [cream, swatch.blue.light],
        hills: [grass, swatch.green.light],
        horizon: 0.34,
        clouds: 1,
        sun: false,
        seed: 67,
      },
      ctx.view,
    );
    const b = bucketArt();
    this.bucketNode = b.node;
    this.inside = b.inside;
    this.rowsNode = b.rows;
    this.bucketNode.eventMode = 'none';
    this.recipeNode.eventMode =
      this.tableNode.eventMode =
      this.flights.eventMode =
      this.glowRing.eventMode =
        'none';
    this.jarNode.hitArea = new Rectangle(-JAR_W / 2, -JAR_H / 2, JAR_W, JAR_H);
    onTap(this.jarNode, () => this.tapJar());
    for (const kind of ['undo', 'tip', 'check'] as const) {
      const n = button(kind, BUTTON_W, BUTTON_H);
      n.hitArea = new Rectangle(-BUTTON_W / 2, -BUTTON_H / 2, BUTTON_W, BUTTON_H);
      onTap(n, () => this.tapButton(kind));
      this.buttons.set(kind, n);
    }
    this.layoutNow = layout(ctx.view, this.pots.length, this.sample.pots.length);
    ctx.stage.addChild(
      this.backdrop,
      this.jarNode,
      this.recipeNode,
      this.tableNode,
      this.bucketNode,
      ...this.buttons.values(),
      this.flights,
      this.glowRing,
    );
    this.buildPots();
    this.dressBucket();
    this.resize(ctx.view);
  }

  get sample(): Sample {
    return this.samples[this.bucketIndex];
  }
  /** The bucket's whole contents: her drops, and at level 9 the drops poured before. */
  get counts() {
    return this.rescue ? rescueCounts(this.sample, this.drops) : countsOf(this.drops);
  }
  get rescue() {
    return this.plan.kind === 'rescue';
  }
  /** What a scripted play reads. */
  get state() {
    const size = sizeFor(this.plan, this.sample);
    const table = this.plan.level >= 3 && !this.rescue ? tableFor(this.plan, this.sample, this.counts) : null;
    return {
      level: this.plan.level,
      bucket: this.bucketIndex,
      sample: this.sample,
      pots: this.pots.slice(),
      drops: this.drops.slice(),
      start: this.sample.start ?? null,
      misses: this.misses,
      hints: this.hints,
      glow: this.glow,
      size: Number.isFinite(size) ? size : null,
      done: this.done,
      table: table && { columns: table.columns, filled: table.filled },
      busy: this.busy,
      finished: this.finished,
    };
  }

  start() {
    if (this.lessonLevel() && this.ctx.lesson && !this.ctx.demo) void this.teachForEvery();
    else void this.instruct();
  }

  // ---- levels 2 and 3: the pet's lessons and see-why (docs/definitions/pet-lessons.md) ----

  /**
   * Level 2 brings twice as much (the sample's row poured two times); level 3 brings filling to a line by a "for every" rule,
   * the same row again and again, read off the table.
   */
  private lessonLevel() {
    return this.plan.level === 2 || this.plan.level === 3;
  }

  /** The pause sheet's "Show me how" at levels 2 and 3: the bucket is tipped out and the pet teaches on this sample. */
  showLesson() {
    if (!this.lessonLevel() || this.finished || this.busy || this.pouring) return;
    void this.teachForEvery();
  }

  /**
   * The pet fills to the line on the real bucket (school, `explain`): it reads the sample as "for every 2 red, 1 yellow",
   * pours one row, says what the table now holds, pours the same row again and says the table's next column, then leaves the
   * last row for her (a faded example). At level 2 the same shape teaches twice as much: the sample's row once, "that is the
   * sample once", and she pours it the second time. Its pours are ghost pours: never a miss, a hint or a match.
   */
  private async teachForEvery() {
    const turn = this.turn;
    const s = this.sample;
    const alive = () => !this.finished && !this.busy && turn === this.turn;
    this.pouring = true;
    // A replay mid-round starts the bucket afresh: empty, no glow, no misses towards the hint.
    this.glow = null;
    this.bucketMisses = 0;
    if (this.drops.length > 0) this.tipOut(true);
    await this.ctx.teach?.(true);
    const words = recipeWords(s);
    const row = rowOf(s);
    const deep = batchesFor(this.plan, s);
    const twice = this.plan.level === 2;
    if (alive()) await this.ctx.say(twice ? 'pmlesson.twice' : 'pmlesson.rule', words);
    // Every row but the last: she pours that one.
    for (let k = 1; k < deep && alive(); k++) {
      for (const pot of row) {
        if (!alive()) break;
        this.pour(pot, true);
        await this.ctx.tw.wait(0.5);
      }
      if (!alive()) break;
      await this.ctx.say(twice ? 'pmlesson.once' : k === 1 ? 'pmlesson.one' : 'pmlesson.again', {
        ...words,
        x: k * s.counts[0],
        y: k * s.counts[1],
      });
    }
    await this.ctx.teach?.(false);
    this.pouring = false;
    if (!alive()) return;
    const x = deep * s.counts[0],
      y = deep * s.counts[1];
    void this.ctx.instruct(twice ? 'pmlesson.finish2' : 'pmlesson.finish', { ...words, x, y });
  }

  /**
   * See why at levels 2 and 3: a bucket out of step is read against the rule from the pot she has a whole number of rows of, "3 red
   * means 3 rows, so 6 yellow". Nothing when no pot fits the rule yet.
   */
  private async seeWhy() {
    const s = this.sample;
    if (!this.lessonLevel() || s.pots.length !== 2) return;
    const counts = this.counts;
    // The pot she has poured in whole rows leads; the other one is the one to fix.
    const lead = [0, 1].find((i) => counts[s.pots[i]] > 0 && counts[s.pots[i]] % s.counts[i] === 0);
    if (lead === undefined) return;
    const other = 1 - lead;
    const k = counts[s.pots[lead]] / s.counts[lead];
    if (counts[s.pots[other]] === k * s.counts[other]) return;
    await this.ctx.say(k === 1 ? 'pmlesson.why1' : 'pmlesson.why', {
      x: counts[s.pots[lead]],
      potX: s.pots[lead],
      k,
      y: k * s.counts[other],
      potY: s.pots[other],
      has: counts[s.pots[other]],
    });
  }

  /** The level's one ask, and from level 3 the recipe as "for every". */
  private async instruct() {
    const turn = this.turn;
    if (this.rescue) {
      // The ask once a round; each later bucket names only its jar and what is already in it.
      if (this.bucketIndex === 0) await this.ctx.instruct('pm9.instruct');
      if (this.finished || this.busy || turn !== this.turn) return;
      await this.forEvery();
      if (this.finished || this.busy || turn !== this.turn) return;
      await this.sayStart();
      return;
    }
    await this.ctx.instruct(`pm.instruct.${this.plan.level}` as 'pm.instruct.1');
    // A match cuts the instruction short: its recipe line then waits for another time rather than cut `pm.one-way`.
    if (this.finished || this.busy || turn !== this.turn || this.plan.level < 3) return;
    await this.forEvery();
  }

  /** Level 9: what was poured before. */
  private sayStart() {
    const s = this.sample;
    return this.ctx.say('pm9.has', { ...recipeWords(s), a: s.start![0], b: s.start![1] });
  }

  private forEvery() {
    const s = this.sample;
    return this.ctx.say(s.pots.length > 2 ? 'pm.for-every-3' : 'pm.for-every', recipeWords(s));
  }

  destroy() {
    this.finished = true;
    for (const n of this.potNodes.values()) this.ctx.tw.kill(n.scale);
    this.ctx.tw.kill(this.bucketNode);
  }

  // ---- the bucket's picture ----

  private buildPots() {
    for (const n of this.potNodes.values()) n.destroy();
    this.potNodes.clear();
    for (const pot of this.pots) {
      const n = potArt(pot);
      n.hitArea = new Rectangle(-POT_W / 2 - 6, -POT_H - 6, POT_W + 12, POT_H + 12);
      onTap(n, () => this.pour(pot));
      this.potNodes.set(pot, n);
      this.ctx.stage.addChild(n);
    }
    this.ctx.stage.addChild(this.flights, this.glowRing);
  }

  /** The jar, its recipe row and the bucket's empty rows for the bucket in play. */
  private dressBucket() {
    this.jarNode.removeChildren().forEach((c) => c.destroy());
    this.jarNode.addChild(jarArt(mix(countsOf(rowOf(this.sample)))!));
    this.recipeNode.removeChildren().forEach((c) => c.destroy());
    const row = rowOf(this.sample);
    row.forEach((pot, i) => {
      const d = dropArt(pot);
      d.position.set((i - (row.length - 1) / 2) * 42, 0);
      this.recipeNode.addChild(d);
    });
    this.refresh();
  }

  /** Redraw the bucket's colour and rows from the drops, and retarget the glow. */
  private refresh() {
    const counts = this.counts;
    fillInside(this.inside, mix(counts));
    this.rowsNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.rescue) {
      const s = this.sample,
        mine = countsOf(this.drops);
      const lines = this.pots
        .filter((pot) => s.pots.includes(pot) || counts[pot] > 0)
        .map((pot) => ({ pot, now: counts[pot], added: mine[pot] }));
      this.rowsNode.addChild(tally(lines));
      if (this.glow) this.glow = glowFor(this.plan, this.sample, this.drops, this.done);
      return;
    }
    const pic = picture(this.plan, this.sample, counts);
    if (pic.line !== null) this.rowsNode.addChild(fillLine(pic.line));
    let j = 0;
    for (const p of pic.drops) {
      const d = dropArt(p.pot, !p.filled);
      d.position.set(p.x, p.y);
      if (p.loose) d.rotation = j++ % 2 ? 0.35 : -0.35;
      this.rowsNode.addChild(d);
    }
    this.tableNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.plan.level >= 3)
      this.tableNode.addChild(
        ratioTable(tableFor(this.plan, this.sample, counts), this.sample.pots, this.done),
      );
    if (this.glow) this.glow = glowFor(this.plan, this.sample, this.drops, this.done);
  }

  // ---- play ----

  private pour(pot: Pot, ghost = false) {
    if (this.busy || this.finished || (this.pouring && !ghost)) return;
    // Nothing is judged before Check, so her pour goes on while the ask is said.
    if (!ghost) this.askNow();
    const node = this.potNodes.get(pot)!;
    this.ctx.tw.kill(node.scale);
    node.scale.set(1.08, 0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    const held = Object.values(this.counts).reduce((a, b) => a + b, 0);
    if (held >= capFor(this.plan)) {
      sfx.pop(2);
      this.slosh();
      void this.ctx.say(this.rescue ? 'pm9.full' : 'pm.full');
      return;
    }
    this.drops.push(pot);
    const batch = Math.min(4, completeBatches(this.sample, this.counts));
    sfx.pluck(4 + batch, 0.3);
    this.refresh();
    this.fly(pot, node);
  }

  /** A drop leaves the pot for the bucket's opening and fades as it lands (the rows already show it). */
  private fly(pot: Pot, from: Container) {
    const d = dropArt(pot);
    d.position.set(from.x, from.y - POT_H * 0.8);
    this.flights.addChild(d);
    const l = this.layoutNow;
    void this.ctx.tw
      .to(d.position, { x: l.bucket.x, y: l.bucket.y - 90 }, { duration: 0.28, ease: ease.outQuad })
      .then(() => {
        if (this.finished || d.destroyed) return;
        this.ctx.particles.burst(l.bucket.x, l.bucket.y - 90, {
          kind: 'dot',
          colors: [mix(this.counts) ?? 0xffffff],
          count: 5,
          speed: [40, 110],
          gravity: 260,
          life: [0.2, 0.4],
        });
        d.destroy();
      });
  }

  private slosh() {
    this.ctx.tw.kill(this.bucketNode);
    this.bucketNode.rotation = -0.06;
    void this.ctx.tw.to(this.bucketNode, { rotation: 0 }, { duration: 0.4, ease: ease.outElastic });
  }

  private tapButton(kind: Button) {
    if (this.busy || this.finished || this.pouring) return;
    this.askNow();
    const n = this.buttons.get(kind)!;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    if (kind === 'tip' && this.rescue) return;
    if (kind === 'undo') this.undo();
    else if (kind === 'tip') this.tipOut();
    else this.checkBucket();
  }

  undo(ghost = false) {
    if (this.pouring && !ghost) return;
    if (this.drops.length === 0) {
      sfx.pop(3);
      return;
    }
    const pot = this.drops.pop()!;
    sfx.pop(5);
    this.refresh();
    const d = dropArt(pot),
      l = this.layoutNow,
      to = this.potNodes.get(pot) ?? null;
    d.position.set(l.bucket.x, l.bucket.y - 90);
    this.flights.addChild(d);
    void this.ctx.tw
      .to(
        d.position,
        { x: to?.x ?? l.bucket.x, y: (to?.y ?? l.bucket.y) - POT_H * 0.8 },
        { duration: 0.28, ease: ease.inQuad },
      )
      .then(() => {
        if (!d.destroyed) d.destroy();
      });
  }

  tipOut(ghost = false) {
    if (this.pouring && !ghost) return;
    if (this.drops.length === 0) {
      sfx.pop(3);
      return;
    }
    this.drops = [];
    sfx.splash();
    this.ctx.tw.kill(this.bucketNode);
    this.bucketNode.rotation = 0.35;
    void this.ctx.tw.to(this.bucketNode, { rotation: 0 }, { duration: 0.5, ease: ease.outBack });
    this.refresh();
  }

  private checkBucket() {
    const verdict = check(this.plan, this.sample, this.counts, this.done);
    const s = this.sample;
    if (verdict.kind === 'match') {
      void this.celebrate();
      return;
    }
    if (verdict.kind === 'moreSameWay') {
      sfx.pop(6);
      void this.ctx.say(this.plan.kind === 'line' ? 'pm.more-line' : 'pm.more-same-way');
      return;
    }
    if (verdict.kind === 'sameWay') {
      // Level 4's second way made the first way's amount again: the right colour, named, never a miss.
      sfx.pop(6);
      void this.ctx.say('pm.same-way');
      return;
    }
    this.misses++;
    this.bucketMisses++;
    sfx.boing();
    this.slosh();
    if (verdict.kind === 'fewer') {
      void this.hearWrong('pm9.fewer', {});
      return;
    }
    const words = { pot: verdict.pot, ...recipeWords(s) };
    if (this.rescue) {
      const said = { stray: 'pm9.stray', 'too-many': 'pm9.too-many', short: 'pm9.short' } as const;
      void this.hearWrong(said[verdict.direction], words);
      return;
    }
    const line =
      verdict.direction === 'stray'
        ? 'pm.stray'
        : verdict.direction === 'too-many'
          ? 'pm.too-many'
          : this.drops.length === 0
            ? 'pm.start'
            : 'pm.short';
    void this.hearWrong(line, words);
  }

  private async hearWrong(
    line:
      | 'pm.stray'
      | 'pm.too-many'
      | 'pm.start'
      | 'pm.short'
      | 'pm9.fewer'
      | 'pm9.stray'
      | 'pm9.too-many'
      | 'pm9.short',
    words: Record<string, string | number>,
  ) {
    const turn = this.turn;
    const poured = this.drops.length;
    await this.ctx.say(line, words);
    // A lesson (Show me how) or a changed bucket since the miss: no see-why or hint about a bucket she no longer has.
    if (this.pouring || this.finished || this.busy || turn !== this.turn) return;
    if (this.drops.length === poured) await this.seeWhy();
    if (this.pouring) return;
    // She may have fixed the bucket and matched while the line played: no hint for a bucket she solved unaided.
    if (this.finished || this.busy || turn !== this.turn) return;
    if (check(this.plan, this.sample, this.counts, this.done).kind === 'match') return;
    if (this.bucketMisses >= 2 && this.lightHint()) await this.ctx.say('pm.help');
  }

  /** Turn the glow on for this bucket (one hint, counted once per bucket). True when it is on. */
  private lightHint(): boolean {
    if (this.finished) return false;
    this.glow = glowFor(this.plan, this.sample, this.drops, this.done);
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    return true;
  }

  /** Says level 4's waiting ask, if any; true when it did. */
  private askNow() {
    const ask = this.unasked;
    if (!ask || this.finished) return false;
    this.unasked = null;
    ask();
    return true;
  }

  /** The guide was tapped while level 4's second ask waits: say it, not the level's first instruction. */
  sayWaitingAsk() {
    return this.askNow();
  }

  readonly hintLabel = 'Show me';

  /** Asked-for help: the glow (one hint for the bucket); asked again, the ghost pours the rest and Check glows. */
  askForHint() {
    if (this.busy || this.finished || this.pouring) return;
    if (!this.glow) {
      this.lightHint();
      void this.ctx.say('pm.help');
      return;
    }
    void this.ghostPour();
  }

  private async ghostPour() {
    this.pouring = true;
    const turn = this.turn;
    if (solveFrom(this.plan, this.sample, this.drops, this.done).some((g) => g.at === 'tip'))
      void this.ctx.say(this.sample.pots.length > 2 ? 'pm.plan-3' : 'pm.plan', recipeWords(this.sample));
    // One tap a second, each read from the bucket as it is now, until Check is the glowing one.
    for (let i = 0; i < SOLVE_STEPS; i++) {
      if (this.finished || this.busy || turn !== this.turn) break;
      const g = glowFor(this.plan, this.sample, this.drops, this.done);
      if (g.at === 'check') break;
      await this.ctx.tw.wait(1);
      if (this.finished || this.busy || turn !== this.turn) break;
      if (g.at === 'pot') this.pour(g.pot, true);
      else if (g.at === 'undo') this.undo(true);
      else this.tipOut(true);
    }
    this.pouring = false;
  }

  private tapJar() {
    if (this.finished) return;
    sfx.bell(7, 0.2);
    const s = this.sample;
    if (this.rescue) void this.forEvery().then(() => (this.finished ? undefined : this.sayStart()));
    else if (this.plan.level >= 3) void this.forEvery();
    else void this.ctx.say('pm.recipe', recipeWords(s));
  }

  private async celebrate() {
    this.busy = true;
    this.glow = null;
    const l = this.layoutNow;
    sfx.bell(7, 0.35);
    sfx.bell(11, 0.3);
    this.ctx.particles.burst(l.bucket.x, l.bucket.y - 60, {
      kind: 'star',
      colors: [mix(this.counts)!, swatch.yellow.fill, 0xffffff],
      count: 20,
      speed: [120, 280],
      gravity: 320,
      life: [0.5, 0.9],
    });
    // The bucket lifts toward the jar and settles: the two swatches are one colour.
    void this.ctx.tw
      .to(this.bucketNode, { y: l.bucket.y - 30 }, { duration: 0.25, ease: ease.outQuad })
      .then(() =>
        this.ctx.tw.to(
          this.bucketNode,
          { y: this.layoutNow.bucket.y },
          { duration: 0.35, ease: ease.outBack },
        ),
      );
    const firstWay = this.plan.kind === 'any' && this.done === null;
    // Level 5: a matched bucket (her pour or the ghost's) files its recipe on the journal's paint shelf at round end.
    const recipe = recipeOf(this.sample);
    if (recipe && !this.matched.includes(recipe.name)) this.matched.push(recipe.name);
    if (firstWay) {
      // Level 4's first way is kept as a star over its column; the bucket empties by itself and the same jar asks again.
      // `pm.one-way` never holds the bucket (U7 R4): it opens with the line, and the ask waits for the line's end.
      const line = this.ctx.say('pm.one-way', { colour: mixName(this.sample) });
      this.done = multipleOf(this.sample, this.counts);
      await this.ctx.tw.wait(0.4);
      if (this.finished) return;
      this.nextTurn();
      this.refresh();
      this.busy = false;
      const ask = () => void this.ctx.instruct('pm.different-amount');
      this.unasked = ask;
      await line;
      if (this.unasked === ask) this.askNow();
      return;
    }
    await this.ctx.say('pm.match', { colour: mixName(this.sample) });
    if (this.finished) return;
    if (this.bucketIndex + 1 >= this.samples.length) {
      this.finished = true;
      await this.ctx.say(this.plan.kind === 'any' ? 'pm.two-ways' : this.rescue ? 'pm9.done' : 'pm.done');
      await this.ctx.tw.wait(0.5);
      this.ctx.finish({
        misses: this.misses,
        hints: this.hints,
        discoveries: this.matched.map((n) => entryId('paint-mixer', n)),
      });
      return;
    }
    await this.ctx.tw.wait(0.4);
    if (this.finished) return;
    // The bucket empties by itself (a glug, free) and the next sample arrives.
    this.bucketIndex++;
    this.nextTurn();
    this.pots.splice(0, this.pots.length, ...potsFor(this.sample));
    this.buildPots();
    this.dressBucket();
    this.resize(this.ctx.view);
    await this.ctx.say('pm.next');
    if (this.finished) return;
    this.busy = false;
    void this.instruct();
  }

  /** A fresh bucket or way: the bucket empties by itself (free), and its misses, hint and glow start again. */
  private nextTurn() {
    this.turn++;
    this.drops = [];
    sfx.splash();
    this.bucketMisses = 0;
    this.hinted = false;
    this.glow = null;
  }

  // ---- shell hooks ----

  resize(view: View) {
    const l = (this.layoutNow = layout(view, this.pots.length, this.sample.pots.length));
    this.backdrop.resize(view);
    this.jarNode.position.set(l.jar.x, l.jar.y);
    this.recipeNode.position.set(l.recipe.x, l.recipe.y);
    this.tableNode.position.set(l.table.x, l.table.y);
    this.bucketNode.position.set(l.bucket.x, l.bucket.y);
    this.buttons.get('undo')!.position.set(l.undo.x, l.undo.y);
    this.buttons.get('tip')!.position.set(l.tip.x, l.tip.y);
    // Level 9's paint can't come out: no Tip out.
    this.buttons.get('tip')!.visible = !this.rescue;
    this.buttons.get('check')!.position.set(l.check.x, l.check.y);
    this.pots.forEach((pot, i) => this.potNodes.get(pot)!.position.set(l.pots[i].x, l.pots[i].y + POT_H / 2));
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (!this.glow || this.finished || this.busy) return;
    const target = this.glowTarget(this.glow);
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    const b = target.hitArea as Rectangle;
    this.glowRing
      .roundRect(
        target.x + b.x - pulse,
        target.y + b.y - pulse,
        b.width + 2 * pulse,
        b.height + 2 * pulse,
        30,
      )
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private glowTarget(g: Glow): Container {
    if (g.at === 'pot') return this.potNodes.get(g.pot)!;
    return this.buttons.get(g.at)!;
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    // The finger pours after the ask is heard, as she would.
    if (this.busy || this.finished || this.pouring || this.unasked) return null;
    if (this.flights.children.length > 0) return null;
    return {
      tap: { on: this.glowTarget(glowFor(this.plan, this.sample, this.drops, this.done)) },
      pause: 0.45,
    };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  planFor(ctx.level).kind === 'jars' ? new JarShelf(ctx) : new PaintMixer(ctx);
