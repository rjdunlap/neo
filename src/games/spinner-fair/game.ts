import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { cream, grass, ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { block, face, glowSection, heart, spinner as spinnerArt, sw, type SpinnerArt } from './art';
import {
  BAR_H,
  BIG,
  COL_W,
  FACE,
  FAV,
  SPIN_PAD,
  NAME_OF,
  SMALL,
  kindsOf,
  layout,
  makeRound,
  planFor,
  spin,
  stopRotation,
  tallest,
  tally,
  wedgeAt,
  type Kind,
  type Layout,
  type Plan,
  type SetSpec,
} from './logic';
import { DiceGame } from './dice';
import { DueGame } from './due';
import { HiddenGame } from './hidden';
import { RaceGame } from './race';
import { RigGame } from './rig';
import { SettleGame } from './settle';
import { SureGame } from './sure';
import { TypicalGame } from './typical';

type Phase = 'spin' | 'ask' | 'pick';

class SpinnerFair implements Game {
  readonly plan: Plan;
  readonly sets: SetSpec[];
  setIndex = 0;
  phase: Phase;
  /** What each spin of the set landed on, in order. */
  results: Kind[] = [];
  misses = 0;
  hints = 0;
  /** Misses on the set or pick in play; the second lights the glow. */
  setMisses = 0;
  /** Help is showing for this set or pick (counted once). */
  glowing = false;
  hinted = false;
  spinning = false;
  busy = false;
  finished = false;
  /** Level 3's "spin it ten times", waiting behind `sf.picked` (U7 R4): said when it ends, at her first spin, or by the guide. */
  private unasked: (() => void) | null = null;
  /** Level 3: the spinner she picked (0 or 1), once picked. */
  picked: number | null = null;
  /** Level 3's lesson or see-why: the spinners whose favourite section glows while the pet talks about it. */
  private showing: number[] | null = null;
  /** Bumped by each see-why, so only the latest one clears the glow. */
  private whySerial = 0;
  private teaching = false;
  /** Level 2's lesson or see-why: the bar columns ringed while the pet talks about them. */
  private marks: number[] = [];
  /** Level 2's lesson, together step: the column she is asked to tap, and what her tap resolves. */
  private lessonTarget: { column: number; done: () => void } | null = null;
  spinners: SpinnerArt[] = [];
  columns: Container[] = [];
  readonly favourite = new Container();
  private layoutNow: Layout;
  private clock = 0;
  private idle = 0;
  private lastWedge = -1;
  private readonly backdrop: Backdrop;
  private readonly spinLayer = new Container();
  private readonly barsPanel = new Graphics();
  private readonly barsNode = new Container();
  private readonly glowRing = new Graphics();

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.sets = makeRound(ctx.level, ctx.rng);
    this.phase = this.plan.ask === 'pick' ? 'pick' : 'spin';
    this.backdrop = new Backdrop(
      {
        sky: [cream, swatch.blue.light],
        hills: [grass, swatch.green.light],
        horizon: 0.36,
        clouds: 2,
        sun: true,
        seed: 83,
      },
      ctx.view,
    );
    this.barsPanel.eventMode = this.glowRing.eventMode = 'none';
    this.favourite.hitArea = new Rectangle(-FAV / 2, -FAV / 2, FAV, FAV);
    onTap(this.favourite, () => this.tapFavourite());
    this.layoutNow = layout(ctx.view, 3);
    ctx.stage.addChild(
      this.backdrop,
      this.barsPanel,
      this.barsNode,
      this.spinLayer,
      this.favourite,
      this.glowRing,
    );
    this.dressSet();
  }

  get set(): SetSpec {
    return this.sets[this.setIndex];
  }
  /** The spinner that spins now (the one of levels 1–2, or the picked one). */
  get wheel() {
    return this.set.wheels[this.picked ?? 0];
  }
  get kinds(): Kind[] {
    return this.phase === 'pick' ? [] : kindsOf(this.wheel);
  }
  get counts(): number[] {
    return tally(this.kinds, this.results);
  }
  get main(): SpinnerArt {
    return this.spinners[this.picked ?? 0];
  }
  /** What a scripted play reads. */
  get state() {
    return {
      level: this.plan.level,
      set: this.setIndex,
      phase: this.phase,
      results: this.results.slice(),
      kinds: this.kinds,
      counts: this.counts,
      spins: this.plan.spins,
      misses: this.misses,
      hints: this.hints,
      glowing: this.glowing,
      picked: this.picked,
      favourite: this.set.favourite ?? null,
      better: this.set.better ?? null,
      wheels: this.set.wheels,
      spinning: this.spinning,
      busy: this.busy,
      finished: this.finished,
    };
  }

  start() {
    if (this.ctx.lesson && !this.ctx.demo) {
      if (this.phase === 'pick') return void this.teachChance();
      if (this.plan.ask === 'most') return void this.teachMost();
    }
    void this.instruct();
  }

  /** The pause sheet's "Show me how": level 3 while two spinners wait for her pick, level 2 between spins. */
  showLesson() {
    if (this.busy || this.finished || this.teaching || this.spinning) return;
    if (this.phase === 'pick') void this.teachChance();
    else if (this.plan.ask === 'most' && this.phase === 'spin') void this.teachMost();
  }

  /**
   * Preschool and pre-K (guided), level 2 (docs/definitions/pet-lessons.md): the tallest tower came up most.
   * Watch: the pet drops pretend blocks on the bars, one per spin, and says the tallest tower came up most. Together: it
   * spins some more pretend blocks onto another critter and she taps the tower that is now tallest. Then the pretend
   * blocks go and her own spins (if any) come back. Nothing in it is a miss or a hint.
   */
  private async teachMost() {
    const set = this.setIndex;
    const live = () => !this.finished && this.setIndex === set && this.phase === 'spin';
    const kept = this.results;
    const [a, b, c] = this.kinds;
    this.teaching = true;
    this.busy = true;
    const add = async (kinds: Kind[]) => {
      for (const k of kinds) {
        if (!live()) return;
        this.results = [...this.results, k];
        const bar = this.kinds.indexOf(k);
        sfx.pop(3 + Math.min(8, this.counts[bar]));
        this.drawBlocks();
        await this.ctx.tw.wait(0.45);
      }
    };
    try {
      await this.ctx.teach?.(true);
      if (!live()) return;
      this.results = [];
      this.drawBlocks();
      await this.ctx.say('sflesson.most-look');
      await add([a, b, a, c, a]);
      if (!live()) return;
      this.marks = [0];
      await this.ctx.say('sflesson.most-tall', { kind: NAME_OF[a], n: 3 });
      if (!live()) return;
      this.marks = [];
      await add([b, b, b]);
      if (!live()) return;
      await this.ctx.say('sflesson.most-you');
      if (!live()) return;
      let nudge = true;
      const tapped = new Promise<void>((done) => (this.lessonTarget = { column: 1, done }));
      // A quiet board: the tallest tower glows and the pet asks for it.
      void this.ctx.tw.wait(7).then(() => {
        if (nudge && this.lessonTarget && live()) {
          this.marks = [1];
          void this.ctx.say('sflesson.most-tap', { kind: NAME_OF[b] });
        }
      });
      await tapped;
      nudge = false;
      if (!live()) return;
      this.marks = [1];
      sfx.sparkle();
      await this.ctx.say('sflesson.most-yes', { kind: NAME_OF[b], n: 4 });
      if (!live()) return;
      this.marks = [];
      this.results = kept;
      this.drawBlocks();
      await this.ctx.teach?.(false);
      if (live()) void this.instruct();
    } finally {
      this.lessonTarget = null;
      this.marks = [];
      this.teaching = false;
      if (this.results !== kept && !this.finished && this.setIndex === set) {
        this.results = kept;
        this.drawBlocks();
      }
      if (!this.finished) this.busy = false;
    }
  }

  /**
   * Pre-K (guided) and school (explain), level 3 (docs/definitions/pet-lessons.md): more of the wheel is a better chance.
   * Watch: the pet lights its favourite's part of one wheel, then of the other, and says the arrow lands more often where
   * there is more of the wheel. Her turn: she picks. Nothing in it is a miss or a hint.
   */
  private async teachChance() {
    const set = this.setIndex;
    const live = () => !this.finished && this.setIndex === set && this.phase === 'pick';
    const kind = NAME_OF[this.set.favourite!];
    this.teaching = true;
    this.busy = true;
    try {
      await this.ctx.teach?.(true);
      if (!live()) return;
      await this.ctx.say('sflesson.look', { kind });
      if (!live()) return;
      this.showing = [0];
      await this.ctx.say('sflesson.this', { kind });
      if (!live()) return;
      this.showing = [1];
      await this.ctx.say('sflesson.other', { kind });
      if (!live()) return;
      this.showing = [0, 1];
      await this.ctx.say('sflesson.more', { kind });
      if (!live()) return;
      await this.ctx.teach?.(false);
      if (live()) void this.instruct();
    } finally {
      this.teaching = false;
      this.showing = null;
      if (!this.finished) this.busy = false;
    }
  }

  destroy() {
    this.finished = true;
    for (const s of this.spinners) {
      this.ctx.tw.kill(s.wheel);
      this.ctx.tw.kill(s.node);
      this.ctx.tw.kill(s.node.scale);
    }
  }

  private instruct() {
    if (this.plan.ask === 'see') return this.ctx.instruct('sf.instruct.1');
    if (this.plan.ask === 'most')
      return this.ctx.instruct(this.phase === 'ask' ? 'sf.most' : 'sf.instruct.2');
    const kind = NAME_OF[this.set.favourite!];
    return this.ctx.instruct(this.phase === 'pick' ? 'sf.instruct.3' : 'sf.spin-ten', { kind });
  }

  // ---- building a set ----

  private dressSet() {
    for (const s of this.spinners) {
      this.ctx.tw.kill(s.wheel);
      this.ctx.tw.kill(s.node);
      this.ctx.tw.kill(s.node.scale);
      s.node.destroy({ children: true });
    }
    this.spinners = this.set.wheels.map((w, i) => {
      const art = spinnerArt(w, this.plan.ask === 'pick' ? SMALL : BIG);
      const r = this.plan.ask === 'pick' ? SMALL : BIG;
      art.node.hitArea = new Circle(0, 0, r + SPIN_PAD);
      onTap(art.node, () => this.tapSpinner(i));
      this.spinLayer.addChild(art.node);
      return art;
    });
    this.favourite.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.favourite.visible = this.phase === 'pick';
    if (this.set.favourite) {
      const bubble = new Graphics()
        .circle(0, 0, 60)
        .fill(0xffffff)
        .stroke({ width: 5, color: swatch.yellow.line });
      const h = heart();
      h.position.set(38, -40);
      this.favourite.addChild(bubble, face(this.set.favourite, 90), h);
    }
    this.buildBars();
    this.resize(this.ctx.view);
  }

  /** The bars for the wheel that spins now: a column per critter, its face under it and a block per landing. */
  private buildBars() {
    this.barsNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.columns = [];
    this.barsPanel.visible = this.phase !== 'pick';
    if (this.phase === 'pick') return;
    this.kinds.forEach((kind, i) => {
      const col = new Container();
      const f = face(kind, FACE - 6);
      col.addChild(f, new Container());
      onTap(col, () => this.tapColumn(i));
      this.columns.push(col);
      this.barsNode.addChild(col);
    });
    this.drawBlocks();
  }

  private get blockH() {
    return BAR_H / Math.max(8, this.plan.spins);
  }

  private drawBlocks() {
    const counts = this.counts;
    this.columns.forEach((col, i) => {
      const stack = col.children[1] as Container;
      stack.removeChildren().forEach((c) => c.destroy());
      for (let k = 0; k < counts[i]; k++) {
        const b = block(this.kinds[i], 80, this.blockH);
        b.position.set(0, -k * this.blockH);
        stack.addChild(b);
      }
    });
  }

  // ---- play ----

  private tapSpinner(i: number) {
    if (this.finished) return;
    const node = this.spinners[i].node;
    this.ctx.tw.kill(node);
    node.rotation = 0.04;
    void this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.3, ease: ease.outElastic });
    if (this.busy || this.spinning) return;
    if (this.phase === 'pick') {
      void this.pick(i);
      return;
    }
    if (this.phase === 'ask') {
      sfx.pop(2);
      void this.ctx.say('sf.no-more-spins');
      return;
    }
    // A spin is never judged, so it goes on while the waiting ask is said.
    this.askNow();
    void this.doSpin();
  }

  private async doSpin() {
    if (this.results.length >= this.plan.spins) {
      sfx.pop(2);
      void this.ctx.say('sf.no-more-spins');
      return;
    }
    this.idle = 0;
    this.spinning = true;
    const set = this.setIndex;
    // The result is drawn first, honestly, from the game's seeded RNG; the wheel then eases out onto it.
    const s = spin(this.ctx.rng);
    const art = this.main;
    const from = art.wheel.rotation;
    const to = stopRotation(from, s.angle, this.results.length === 0 ? 3 : 2);
    this.lastWedge = wedgeAt(from);
    await this.ctx.tw.to(
      art.wheel,
      { rotation: to },
      { duration: this.results.length === 0 ? 2 : 1.2, ease: ease.outCubic },
    );
    if (this.finished || set !== this.setIndex) return;
    art.wheel.rotation = to % (Math.PI * 2);
    const kind = this.wheel[s.wedge];
    this.results.push(kind);
    this.spinning = false;
    const bar = this.kinds.indexOf(kind);
    sfx.bell(3 + bar * 2, 0.25);
    sfx.pop(3 + Math.min(8, this.counts[bar]));
    this.drawBlocks();
    const col = this.columns[bar];
    const top = col.toGlobal({ x: 0, y: -this.counts[bar] * this.blockH });
    const at = this.ctx.stage.toLocal(top);
    this.ctx.particles.burst(at.x, at.y, {
      kind: 'dot',
      colors: [sw(kind).fill, 0xffffff],
      count: 8,
      speed: [60, 150],
      gravity: 300,
      life: [0.25, 0.5],
    });
    this.ctx.tw.kill(col.scale);
    col.scale.set(1.08);
    void this.ctx.tw.to(col.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    void this.ctx.say('sf.critter', { kind: NAME_OF[kind] });
    if (this.results.length >= this.plan.spins) await this.setSpun();
  }

  /** The set's spins are done: level 1 ends, level 2 asks, level 3 says what chance did. */
  private async setSpun() {
    this.busy = true;
    const set = this.setIndex;
    await this.ctx.tw.wait(0.6);
    if (this.finished || set !== this.setIndex) return;
    if (this.plan.ask === 'see') {
      await this.endSet();
      return;
    }
    if (this.plan.ask === 'most') {
      this.phase = 'ask';
      this.busy = false;
      void this.instruct();
      return;
    }
    const fav = this.set.favourite!;
    const counts = this.counts;
    const favCount = counts[this.kinds.indexOf(fav)];
    const top = tallest(counts).map((i) => this.kinds[i]);
    if (top.includes(fav)) await this.ctx.say('sf.fav-won', { kind: NAME_OF[fav] });
    else await this.ctx.say('sf.still-better', { kind: NAME_OF[fav], other: NAME_OF[top[0]], n: favCount });
    if (this.finished) return;
    await this.endSet();
  }

  private tapColumn(i: number) {
    if (this.finished) return;
    if (this.lessonTarget) return this.lessonTap(i);
    if (this.busy) return;
    const col = this.columns[i];
    this.ctx.tw.kill(col.scale);
    col.scale.set(1.05);
    void this.ctx.tw.to(col.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    if (this.phase !== 'ask') {
      sfx.pop(4);
      return;
    }
    const top = tallest(this.counts);
    if (top.includes(i)) {
      void this.rightMost(i, top);
      return;
    }
    this.misses++;
    this.setMisses++;
    sfx.boing();
    void this.seeWhyMost(i, top[0]);
  }

  /** Level 2's lesson, together step: the tallest tower ends it; another tower is a gentle "count the blocks", no miss. */
  private lessonTap(i: number) {
    const target = this.lessonTarget!;
    const col = this.columns[i];
    this.ctx.tw.kill(col.scale);
    col.scale.set(1.05);
    void this.ctx.tw.to(col.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    if (i === target.column) {
      this.lessonTarget = null;
      target.done();
      return;
    }
    sfx.pop(2);
    this.marks = [target.column];
    void this.ctx.say('sflesson.most-tap', { kind: NAME_OF[this.kinds[target.column]] });
  }

  /** See why (level 2): the tower she tapped and the tallest are ringed, and the pet counts both. */
  private async seeWhyMost(i: number, top: number) {
    const set = this.setIndex,
      serial = ++this.whySerial;
    const counts = this.counts;
    this.marks = [i, top];
    const live = () => serial === this.whySerial && this.setIndex === set && !this.busy && !this.finished;
    await this.ctx.say('sf.count-blocks');
    if (live())
      await this.ctx.say('sflesson.most-why', {
        kind: NAME_OF[this.kinds[i]],
        n: String(counts[i]),
        other: NAME_OF[this.kinds[top]],
        m: String(counts[top]),
      });
    if (serial !== this.whySerial) return;
    this.marks = [];
    if (live() && this.setMisses >= 2 && !this.glowing) {
      this.lightHint();
      await this.ctx.say('sf.help');
    }
  }

  private async rightMost(i: number, top: number[]) {
    this.busy = true;
    this.marks = [];
    this.whySerial++;
    this.glowing = false;
    sfx.sparkle();
    const kind = this.kinds[i];
    if (top.length > 1)
      await this.ctx.say('sf.tie', { kind: NAME_OF[this.kinds[top[0]]], other: NAME_OF[this.kinds[top[1]]] });
    else await this.ctx.say('sf.right-most', { kind: NAME_OF[kind], n: this.counts[i] });
    if (this.finished) return;
    await this.endSet();
  }

  private async pick(i: number) {
    if (i !== this.set.better) {
      this.misses++;
      this.setMisses++;
      sfx.boing();
      void this.seeWhy(i);
      return;
    }
    this.busy = true;
    this.glowing = false;
    this.showing = null;
    this.picked = i;
    sfx.bell(7, 0.3);
    // Her right pick's line never holds the wheel (U7 R4): it starts now, the wheel opens once it has moved over, and
    // the ask to spin waits for the line.
    const line = this.ctx.say('sf.picked', { kind: NAME_OF[this.set.favourite!] });
    const other = this.spinners[1 - i].node;
    other.eventMode = 'none';
    void this.ctx.tw.to(other, { alpha: 0 }, { duration: 0.35, ease: ease.outQuad }).then(() => {
      if (!other.destroyed) other.visible = false;
    });
    this.phase = 'spin';
    this.favourite.visible = false;
    this.buildBars();
    this.layoutNow = layout(this.ctx.view, this.kinds.length);
    this.placeBars();
    const node = this.main.node,
      l = this.layoutNow;
    this.ctx.tw.kill(node);
    this.ctx.tw.kill(node.scale);
    void this.ctx.tw.to(
      node.scale,
      { x: BIG / SMALL, y: BIG / SMALL },
      { duration: 0.45, ease: ease.outBack },
    );
    await this.ctx.tw.to(node, { x: l.spinner.x, y: l.spinner.y }, { duration: 0.45, ease: ease.outQuad });
    if (this.finished) return;
    this.busy = false;
    const ask = () => void this.instruct();
    this.unasked = ask;
    await line;
    if (this.unasked === ask) this.askNow();
  }

  /** Says the waiting ask to spin, if any; true when it did. */
  private askNow() {
    const ask = this.unasked;
    if (!ask || this.finished) return false;
    this.unasked = null;
    ask();
    return true;
  }

  /** The guide was tapped while the ask to spin waits: say it, not the pick's question. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** See why (level 3): both spinners light the favourite's part, and the pet says the picked one has less of it. */
  private async seeWhy(i: number) {
    const set = this.setIndex,
      serial = ++this.whySerial;
    this.showing = [i, 1 - i];
    await this.hearWrong('sflesson.why', { kind: NAME_OF[this.set.favourite!] });
    if (serial === this.whySerial && this.setIndex === set && this.phase === 'pick' && !this.teaching)
      this.showing = null;
  }

  private async hearWrong(line: 'sflesson.why', vars: Record<string, string> = {}) {
    const set = this.setIndex;
    await this.ctx.say(line, vars);
    if (this.finished || this.busy || set !== this.setIndex) return;
    if (this.setMisses >= 2 && !this.glowing) {
      this.lightHint();
      await this.ctx.say('sf.help');
    }
  }

  private lightHint() {
    this.glowing = true;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
  }

  readonly hintLabel = 'Show me';

  /** Asked-for help: the glow on the question's answer (one hint per set or pick); asked again, the ghost answers. During spins it repeats the ask. */
  askForHint() {
    if (this.busy || this.finished || this.spinning) return;
    if (this.phase === 'spin') {
      void this.instruct();
      return;
    }
    if (!this.glowing) {
      this.marks = [];
      if (!this.teaching) this.showing = null;
      this.whySerial++;
      this.lightHint();
      void this.ctx.say('sf.help');
      return;
    }
    if (this.phase === 'ask') this.tapColumn(tallest(this.counts)[0]);
    else this.tapSpinner(this.set.better!);
  }

  private tapFavourite() {
    if (this.finished || !this.set.favourite) return;
    sfx.bell(9, 0.2);
    void this.ctx.say('sf.favourite', { kind: NAME_OF[this.set.favourite] });
  }

  private async endSet() {
    this.busy = true;
    if (this.setIndex + 1 >= this.sets.length) {
      this.finished = true;
      sfx.bell(7, 0.35);
      sfx.bell(11, 0.3);
      await this.ctx.say('sf.done');
      await this.ctx.tw.wait(0.5);
      this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    await this.ctx.tw.wait(0.4);
    if (this.finished) return;
    this.setIndex++;
    this.results = [];
    this.setMisses = 0;
    this.hinted = false;
    this.glowing = false;
    this.picked = null;
    this.phase = this.plan.ask === 'pick' ? 'pick' : 'spin';
    this.dressSet();
    sfx.whoosh();
    await this.ctx.say('sf.next');
    if (this.finished) return;
    this.busy = false;
    void this.instruct();
  }

  // ---- shell hooks ----

  private placeBars() {
    const l = this.layoutNow;
    this.columns.forEach((col, i) => {
      col.position.set(l.columns[i].x, l.base);
      // The face fills its slot under the baseline (bigger upright), and the whole column is the tap.
      const f = col.children[0];
      // `face()` draws a 250-unit critter at size / 250, so the scale is set whole, never multiplied.
      f.scale.set((l.face - 6) / 250);
      f.position.set(0, l.face / 2);
      col.hitArea = new Rectangle(-COL_W / 2, -BAR_H, COL_W, BAR_H + l.face);
    });
    this.barsPanel.clear();
    if (!this.columns.length) return;
    const left = l.columns[0].x - COL_W / 2 - 14,
      right = l.columns[l.columns.length - 1].x + COL_W / 2 + 14;
    this.barsPanel.roundRect(left, l.base - BAR_H - 16, right - left, BAR_H + l.face + 24, 20).fill(cream);
    this.barsPanel
      .moveTo(left + 10, l.base)
      .lineTo(right - 10, l.base)
      .stroke({ width: 4, color: ink, alpha: 0.7 });
  }

  resize(view: View) {
    const l = (this.layoutNow = layout(view, Math.max(1, this.phase === 'pick' ? 3 : this.kinds.length)));
    this.backdrop.resize(view);
    // The sun sits in the open sky at top right, clear of the wheel (left) and the chart.
    if (!l.portrait) {
      this.backdrop.sun?.position.set(view.w - 140, 82);
      this.backdrop.sun?.scale.set(0.8);
    }
    if (this.phase === 'pick') this.spinners.forEach((s, i) => s.node.position.set(l.pair[i].x, l.pair[i].y));
    else {
      this.main.node.position.set(l.spinner.x, l.spinner.y);
      if (this.picked !== null) {
        this.ctx.tw.kill(this.main.node.scale);
        this.main.node.scale.set(BIG / SMALL);
      }
    }
    this.favourite.position.set(l.favourite.x, l.favourite.y);
    this.placeBars();
  }

  update(dt: number) {
    this.clock += dt;
    if (this.spinning) {
      const w = wedgeAt(this.main.wheel.rotation);
      if (w !== this.lastWedge) {
        this.lastWedge = w;
        sfx.tick();
      }
    }
    // Level 1: after ten quiet seconds the pet spins once to show how; that spin counts toward the six.
    if (
      this.plan.ask === 'see' &&
      !this.spinning &&
      !this.busy &&
      !this.finished &&
      this.results.length < this.plan.spins
    ) {
      this.idle += dt;
      if (this.idle > 10) void this.doSpin();
    }
    this.glowRing.clear();
    for (const s of this.spinners) s.glow.clear();
    if (this.marks.length && this.phase !== 'pick' && !this.finished) {
      const pulse = 7 + 3 * Math.sin(this.clock * 5);
      for (const i of this.marks) this.ringColumn(i, pulse);
      return;
    }
    if (this.showing && this.phase === 'pick' && !this.finished) {
      const pulse = 7 + 3 * Math.sin(this.clock * 5);
      for (const i of this.showing) {
        const s = this.spinners[i];
        if (s)
          glowSection(s.glow, this.set.wheels[i], this.set.favourite!, SMALL + pulse, s.wheel.rotation, 9);
      }
      return;
    }
    if (!this.glowing || this.finished || this.busy) return;
    const pulse = 7 + 3 * Math.sin(this.clock * 5);
    if (this.phase === 'ask') {
      for (const i of tallest(this.counts)) this.ringColumn(i, pulse);
    } else if (this.phase === 'pick') {
      const s = this.spinners[this.set.better!];
      glowSection(
        s.glow,
        this.set.wheels[this.set.better!],
        this.set.favourite!,
        SMALL + pulse,
        s.wheel.rotation,
        9,
      );
    }
  }

  private ringColumn(i: number, pulse: number) {
    const c = this.columns[i];
    if (!c) return;
    this.glowRing
      .roundRect(
        c.x - COL_W / 2 - pulse,
        c.y - BAR_H - pulse,
        COL_W + 2 * pulse,
        BAR_H + this.layoutNow.face + 2 * pulse,
        22,
      )
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    // The finger spins after the ask is heard, as she would.
    if (this.busy || this.finished || this.spinning || this.unasked) return null;
    if (this.phase === 'spin') return { tap: { on: this.main.node }, pause: 0.3 };
    if (this.phase === 'ask') return { tap: { on: this.columns[tallest(this.counts)[0]], y: -BAR_H / 2 } };
    return { tap: { on: this.spinners[this.set.better!].node } };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => {
  const ask = planFor(ctx.level).ask;
  if (ask === 'settle') return new SettleGame(ctx);
  if (ask === 'dice') return new DiceGame(ctx);
  if (ask === 'typical') return new TypicalGame(ctx);
  if (ask === 'rig') return new RigGame(ctx);
  if (ask === 'due') return new DueGame(ctx);
  if (ask === 'hidden') return new HiddenGame(ctx);
  return ask === 'sure' ? new SureGame(ctx) : ask === 'fair' ? new RaceGame(ctx) : new SpinnerFair(ctx);
};
