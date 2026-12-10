import { Container, Graphics, Rectangle } from 'pixi.js';
import { LanternLake } from './lake-game';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  cardArt,
  checkArt,
  mailbagArt,
  stampArt,
  clueInside,
  flapArt,
  missingArt,
  nightArt,
  paintCard,
  paintCheck,
  paintCover,
  ruleArt,
  sceneArt,
  streaksArt,
  thermoArt,
  vaneArt,
  weatherArt,
  type Flap,
} from './art';
import {
  CARD_H,
  CARD_W,
  CHECK,
  FLAP,
  RULE,
  answerOf,
  answersFor,
  available,
  budgetClue,
  budgetFor,
  check,
  check3,
  clueOrder,
  cluesFor,
  forecastLayout,
  freshHistory,
  makeCase,
  pairOutcome,
  planFor,
  possible,
  tomorrow,
  upwindSky,
  usefulClue,
  type Answer,
  type Case,
  type ClueId,
  type History,
  type Layout,
  type Plan,
  type Side,
  type Sky,
  type Verdict,
  type Weather,
} from './logic';

/** Each level's authored case leads its first round of a session; later rounds remember the ones before. */
const authoredShown = new Set<number>();
const history: Record<Exclude<Plan['level'], 6 | 7 | 8 | 9>, History> = {
  1: freshHistory(),
  2: freshHistory(),
  3: freshHistory(),
  4: freshHistory(),
  5: freshHistory(),
};
/** "Real weather is trickier" is said once a session, after the first reveal. */
let saidReal = false;

/** Levels 3–5's stamps, small decoration on the noticeboard. */
const STAMP = 30;

/** Spoken counts for the friend's flaps. */
const COUNT_WORD = ['no', 'one', 'two', 'three'];

const ISLAND: Record<Side, string> = { west: 'Hill Isle', north: 'Windmill Isle', east: 'Lighthouse Isle' };
const SKY_WORD: Record<Sky, string> = { sun: 'sun', cloud: 'clouds', rain: 'rain' };
const listOf = (ws: string[]) =>
  ws.length <= 1 ? ws.join('') : `${ws.slice(0, -1).join(', ')} or ${ws[ws.length - 1]}`;

class ForecastDetective implements Game {
  readonly plan: Plan;
  readonly case: Case;
  readonly answers: Answer[];
  /** This level's flaps in noticeboard order (five at level 5). */
  readonly clues: readonly ClueId[];
  /** Whether this round is the level's authored case (level 5 then introduces the north island). */
  private readonly authored: boolean;
  open: ClueId[] = [];
  selected: Answer | null = null;
  misses = 0;
  hints = 0;
  glowOn = false;
  crossed = new Set<Answer>();
  busy = false;
  finished = false;
  readonly flaps = {} as Record<ClueId, Flap>;
  readonly cardNodes: Container[] = [];
  readonly rule: Container;
  readonly checkBtn: Container;
  private readonly checkFace: Graphics;
  private readonly cardBacks: Graphics[] = [];
  private readonly crosses: Graphics[] = [];
  private gone = false;
  /** Every Check this round, by answer and open clues: the same Check again repeats its line and counts nothing. */
  private readonly checks = new Map<string, Verdict>();
  private layoutNow: Layout;
  private clock = 0;
  private readonly backdrop: Backdrop;
  private scene: Graphics;
  private readonly vane = new Container();
  private readonly thermo = new Container();
  private streaks: Graphics | null = null;
  private readonly glowRing = new Graphics();
  private readonly revealLayer = new Container();
  /** Levels 3–4: the friend's stamps, one per flap (decoration, not targets). */
  private readonly stamps: Graphics[] = [];

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    const lv = this.plan.level;
    if (lv === 6 || lv === 7 || lv === 8 || lv === 9) throw new Error('Lantern Lake uses its own board');
    const first = ctx.demo || !authoredShown.has(lv);
    if (first && !ctx.demo) authoredShown.add(lv);
    const made = makeCase(lv, ctx.rng, first, ctx.demo ? freshHistory() : history[lv]);
    if (!ctx.demo) history[lv] = made.next;
    this.case = made.c;
    this.authored = first;
    this.clues = cluesFor(lv);
    this.answers = answersFor(lv);
    this.layoutNow = forecastLayout(ctx.view, lv)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfe8fb, 0xe9f5ff], hills: [0xcfe8fb], horizon: 0.98, clouds: 0, sun: false, seed: 157 },
      ctx.view,
    );
    this.scene = sceneArt(this.layoutNow);
    for (const n of [this.scene, this.vane, this.thermo, this.glowRing, this.revealLayer])
      n.eventMode = 'none';
    this.rule = ruleArt(RULE);
    this.rule.hitArea = new Rectangle(-RULE / 2, -RULE / 2, RULE, RULE);
    onTap(this.rule, () => this.tapRule());
    const flapLayer = new Container();
    for (const k of this.clues) {
      const f = flapArt(k, FLAP);
      f.node.hitArea = new Rectangle(-FLAP / 2, -FLAP / 2, FLAP, FLAP);
      onTap(f.node, () => this.tapFlap(k));
      this.flaps[k] = f;
      flapLayer.addChild(f.node);
    }
    if (this.case.missing) this.markMissing(this.case.missing);
    const cardLayer = new Container();
    this.answers.forEach((a, i) => {
      const { node, back, cross } = cardArt(a, CARD_W, CARD_H);
      node.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      onTap(node, () => this.select(i));
      cardLayer.addChild(node);
      this.cardNodes.push(node);
      this.cardBacks.push(back);
      this.crosses.push(cross);
    });
    const c = checkArt(CHECK);
    this.checkBtn = c.node;
    this.checkFace = c.face;
    this.checkBtn.hitArea = new Rectangle(-CHECK / 2, -CHECK / 2, CHECK, CHECK);
    onTap(this.checkBtn, () => this.tapCheck());
    this.vane.addChild(vaneArt(null));
    this.thermo.addChild(thermoArt(null, 50));
    const stampLayer = new Container();
    stampLayer.eventMode = 'none';
    if (this.budgeted)
      for (let i = 0; i < this.budget; i++) {
        const st = stampArt(STAMP);
        st.rotation = [-0.08, 0.12, -0.04][i];
        this.stamps.push(st);
        stampLayer.addChild(st);
      }
    ctx.stage.addChild(
      this.backdrop,
      this.scene,
      this.vane,
      this.thermo,
      this.rule,
      flapLayer,
      stampLayer,
      cardLayer,
      this.checkBtn,
      this.glowRing,
      this.revealLayer,
    );
    this.resize(ctx.view);
  }

  /** What a scripted play reads. */
  get state() {
    return {
      level: this.plan.level,
      case: { ...this.case },
      open: [...this.open],
      selected: this.selected,
      answers: [...this.answers],
      possible: [...possible(this.case, this.open)],
      answer: answerOf(this.case),
      misses: this.misses,
      hints: this.hints,
      glowOn: this.glowOn,
      crossed: [...this.crossed],
      busy: this.busy,
      finished: this.finished,
      stamps: this.budgeted ? this.budget - this.open.length : null,
      locked: this.budgeted && this.open.length >= this.budget,
      glowTarget: this.glowOn ? this.glowTarget() : null,
    };
  }

  /** Levels 3–5: a friend can send only two or three flaps. */
  private get budgeted() {
    return this.plan.level >= 3;
  }
  private get budget() {
    return budgetFor(this.plan.level);
  }

  start() {
    if (this.plan.level === 5 && this.authored) {
      // The first level 5 round introduces Windmill Isle before the usual instruction.
      void this.ctx
        .say('forecast.north', { island: ISLAND.north })
        .then(() => (this.dead ? undefined : this.instruct()));
      return;
    }
    void this.instruct();
  }

  private instruct() {
    const lv = this.plan.level;
    if (this.budgeted) return this.ctx.instruct('forecast.instruct.3', { count: COUNT_WORD[this.budget] });
    return this.ctx.instruct(lv === 2 ? 'forecast.instruct.2' : 'forecast.instruct.1');
  }

  destroy() {
    this.gone = true;
    this.finished = true;
    for (const n of [
      ...this.cardNodes,
      this.checkBtn,
      this.rule,
      ...this.clues.map((k) => this.flaps[k].node),
    ])
      this.ctx.tw.kill(n.scale);
    for (const k of this.clues) this.ctx.tw.kill(this.flaps[k].node);
    this.ctx.tw.kill(this.revealLayer);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  private press(n: Container) {
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.22, ease: ease.outBack });
  }

  // ---- clues ----

  private markMissing(k: ClueId) {
    const f = this.flaps[k];
    paintCover(f.cover, FLAP, true);
    f.picture.visible = false;
    const m = missingArt(FLAP * 0.8);
    m.label = 'missing';
    f.node.addChild(m);
  }

  private tapRule() {
    if (this.dead) return;
    this.press(this.rule);
    sfx.bell(9, 0.22);
    void this.ctx.say('forecast.rules');
  }

  private tapFlap(k: ClueId) {
    if (this.dead || this.busy) return;
    const f = this.flaps[k];
    this.press(f.node);
    if (k === this.case.missing) {
      void this.ctx.say('forecast.missing');
      return;
    }
    if (this.budgeted && !this.open.includes(k)) {
      if (this.open.length >= this.budget) {
        void this.ctx.say('forecast.locked', { count: COUNT_WORD[this.budget] });
        return;
      }
      this.openBudgeted(k);
      return;
    }
    if (!this.open.includes(k)) this.openFlap(k);
    void this.sayClue(k);
  }

  /** Levels 3–5: open one of the friend's flaps; the last one either decides or is a dead end. */
  private openBudgeted(k: ClueId, line?: Promise<void>) {
    this.openFlap(k);
    this.paintStamps();
    const said = (line ?? Promise.resolve()).then(() => (this.dead ? undefined : this.sayClue(k)));
    if (this.open.length < this.budget) return;
    if (pairOutcome(this.case, this.open) === 'decides') {
      this.showMailbags();
      return;
    }
    void this.deadEnd(said);
  }

  /** A full budget that cannot decide: one miss, a wobble and the reason, then the flaps close and the stamps come back. */
  private async deadEnd(said: Promise<void>) {
    this.busy = true;
    this.misses++;
    sfx.boing();
    const pair = [...this.open];
    for (const k of pair) this.wobble(k);
    await said;
    if (this.gone) return;
    const left = possible(this.case, pair);
    // Rain is coming, but the thermometer was skipped: rain or snow.
    const rainOrSnow = left.size === 2 && left.has('rainy') && left.has('snowy');
    await Promise.all([
      rainOrSnow
        ? this.ctx.say('forecast.deadend.snow', { count: COUNT_WORD[this.budget] })
        : this.ctx.say('forecast.deadend', { count: COUNT_WORD[this.budget] }),
      this.ctx.tw.wait(1.5),
    ]);
    if (this.gone) return;
    for (const k of pair) this.closeFlap(k);
    this.paintStamps();
    this.busy = false;
    if (!this.glowOn && this.misses >= 2) this.glow();
  }

  private wobble(k: ClueId) {
    const n = this.flaps[k].node;
    this.ctx.tw.kill(n);
    n.rotation = 0;
    void this.ctx.tw
      .to(n, { rotation: 0.09 }, { duration: 0.1, ease: ease.outQuad })
      .then(() => (this.gone ? undefined : this.ctx.tw.to(n, { rotation: -0.07 }, { duration: 0.14 })))
      .then(() =>
        this.gone ? undefined : this.ctx.tw.to(n, { rotation: 0 }, { duration: 0.2, ease: ease.outBack }),
      );
  }

  /** Put a flap's cover back, and the town's vane or thermometer back to unread. */
  private closeFlap(k: ClueId) {
    this.open = this.open.filter((o) => o !== k);
    const f = this.flaps[k];
    f.inside.removeChildren(1).forEach((c) => c.destroy({ children: true }));
    if (k !== this.case.missing) {
      f.cover.visible = true;
      f.picture.visible = true;
    }
    if (k === 'wind') {
      this.vane.removeChildren().forEach((c) => c.destroy());
      this.vane.addChild(vaneArt(null));
      this.streaks?.destroy();
      this.streaks = null;
    }
    if (k === 'temp') {
      this.thermo.removeChildren().forEach((c) => c.destroy());
      this.thermo.addChild(thermoArt(null, 50));
    }
    this.clearMailbags();
  }

  private paintStamps() {
    const left = this.budget - this.open.length;
    this.stamps.forEach((st, i) => {
      st.alpha = i < left ? 1 : 0.22;
    });
  }

  private showMailbags() {
    for (const k of this.clues) {
      if (this.open.includes(k) || this.flaps[k].node.getChildByLabel('mailbag')) continue;
      const m = mailbagArt(FLAP);
      m.label = 'mailbag';
      m.eventMode = 'none';
      this.flaps[k].node.addChild(m);
    }
  }

  private clearMailbags() {
    for (const k of this.clues) this.flaps[k].node.getChildByLabel('mailbag')?.destroy();
  }

  private openFlap(k: ClueId) {
    this.open.push(k);
    const f = this.flaps[k];
    f.cover.visible = false;
    f.picture.visible = false;
    f.inside.addChild(clueInside(k, this.case[k]!, FLAP * 0.9));
    sfx.brush();
    this.showInScene(k);
    if (this.glowOn) this.updateCrosses();
  }

  /** The town's vane and thermometer show what has been read; the wind's streaks cross the sea. */
  private showInScene(k: ClueId) {
    if (k === 'wind') {
      this.vane.removeChildren().forEach((c) => c.destroy());
      this.vane.addChild(vaneArt(this.case.wind));
      this.streaks?.destroy();
      this.streaks = streaksArt(this.layoutNow, this.case.wind);
      this.streaks.eventMode = 'none';
      this.ctx.stage.addChildAt(this.streaks, this.ctx.stage.getChildIndex(this.scene) + 1);
    }
    if (k === 'temp') {
      this.thermo.removeChildren().forEach((c) => c.destroy());
      this.thermo.addChild(thermoArt(this.case.temp, 50));
    }
  }

  private sayClue(k: ClueId) {
    const c = this.case;
    if (k === 'wind') return this.ctx.say('forecast.wind', { island: ISLAND[c.wind] });
    if (k === 'temp') return this.ctx.say(c.temp === 'freezing' ? 'forecast.freezing' : 'forecast.warm');
    return this.ctx.say('forecast.postcard', { island: ISLAND[k], sky: SKY_WORD[c[k]!] });
  }

  // ---- answers ----

  private select(i: number) {
    if (this.dead || this.busy) return;
    this.press(this.cardNodes[i]);
    sfx.pop(7);
    this.selected = this.answers[i];
    this.paintCards();
  }

  private paintCards() {
    this.answers.forEach((a, i) => paintCard(this.cardBacks[i], CARD_W, CARD_H, a === this.selected));
    paintCheck(this.checkFace, CHECK, this.selected !== null);
  }

  private tapCheck() {
    if (this.dead || this.busy) return;
    this.press(this.checkBtn);
    if (this.selected === null) {
      void this.instruct();
      return;
    }
    const key = `${this.selected}|${[...this.open].sort().join(',')}`;
    // The same Check again repeats its line and counts nothing.
    const seen = this.checks.get(key);
    if (seen) {
      void this.explain(seen, this.selected);
      return;
    }
    const v = this.budgeted
      ? check3(this.case, this.open, this.selected as Weather)
      : check(this.case, this.open, this.selected);
    this.checks.set(key, v);
    if (v.kind === 'right') {
      void this.reveal();
      return;
    }
    if (v.kind === 'ruled-out' || v.kind === 'overclaim') {
      this.misses++;
      sfx.boing();
    }
    void this.explain(v, this.selected).then(() => {
      if (this.dead || this.busy || this.glowOn || this.misses < 2) return;
      this.glow();
    });
    if (v.kind === 'not-yet') this.bobClosed();
  }

  private explain(v: Verdict, a: Answer): Promise<void> {
    const c = this.case;
    if (v.kind === 'not-yet' && this.budgeted)
      return this.open.length > 0
        ? this.ctx.say('forecast.notyet.3', { left: COUNT_WORD[this.budget - this.open.length] })
        : this.instruct();
    if (v.kind === 'not-yet')
      return this.ctx.say(a === 'cant-tell' ? 'forecast.notyet.cant' : 'forecast.notyet');
    if (v.kind === 'overclaim') {
      if (a === 'cant-tell') return this.ctx.say('forecast.overclaim.cant');
      const others = [...possible(c, this.open)].filter((w) => w !== a);
      return this.ctx.say('forecast.overclaim', { weather: a, others: listOf(others) });
    }
    if (v.kind === 'ruled-out') {
      const w = a as Weather;
      if (v.by === 'temp')
        return this.ctx.say(c.temp === 'warm' ? 'forecast.ruledout.warm' : 'forecast.ruledout.freezing');
      if (this.open.includes('wind')) {
        return this.ctx.say('forecast.ruledout.wind', {
          island: ISLAND[c.wind],
          sky: SKY_WORD[upwindSky(c)],
          weather: w,
        });
      }
      // With the wind shut, only every postcard together rules a weather out: at level 5 that is all three.
      if (c.north)
        return this.ctx.say('forecast.ruledout.islands3', {
          a: ISLAND.west,
          skyA: SKY_WORD[c.west],
          b: ISLAND.north,
          skyB: SKY_WORD[c.north],
          c: ISLAND.east,
          skyC: SKY_WORD[c.east],
          weather: w,
        });
      return this.ctx.say('forecast.ruledout.islands', {
        a: ISLAND.west,
        skyA: SKY_WORD[c.west],
        b: ISLAND.east,
        skyB: SKY_WORD[c.east],
        weather: w,
      });
    }
    return Promise.resolve();
  }

  /** Two misses: cross out what the open clues rule out, glow the answer, and bob a clue that would still help. One hint. */
  private glow() {
    this.glowOn = true;
    this.hints++;
    if (this.budgeted) {
      // Levels 3–5: the glow follows the hint. It closes only what a restart would, then lights each named flap in turn.
      for (const k of budgetClue(this.case, this.open, this.budget)?.close ?? []) this.closeFlap(k);
      this.paintStamps();
      void this.ctx.say('forecast.glow.budget', { count: COUNT_WORD[this.budget] });
      return;
    }
    this.updateCrosses();
    const k = usefulClue(this.case, this.open);
    if (k) this.bob(k);
    void this.ctx.say('forecast.glow');
  }

  private updateCrosses() {
    const left = possible(this.case, this.open);
    this.answers.forEach((a, i) => {
      const out = a === 'cant-tell' ? left.size === 1 : !left.has(a);
      if (out) this.crossed.add(a);
      this.crosses[i].visible = this.crossed.has(a);
    });
  }

  private bob(k: ClueId) {
    const n = this.flaps[k].node,
      y = this.layoutNow.flaps[k].y;
    this.ctx.tw.kill(n);
    n.y = y;
    void this.ctx.tw.to(n, { y: y + 14 }, { duration: 0.18, ease: ease.outQuad }).then(() => {
      if (this.gone) return;
      return this.ctx.tw.to(n, { y }, { duration: 0.3, ease: ease.outBack });
    });
  }

  private bobClosed() {
    for (const k of available(this.case)) if (!this.open.includes(k)) this.bob(k);
  }

  // ---- help ----

  readonly hintLabel = 'Show a hint';

  askForHint() {
    if (this.dead || this.busy) return;
    if (this.budgeted) {
      this.pairHint();
      return;
    }
    const k = usefulClue(this.case, this.open);
    if (!k) {
      // Crossing out counts only when it crosses something new; asking again just repeats the line.
      const before = this.crossed.size;
      this.updateCrosses();
      if (this.crossed.size > before) this.hints++;
      void this.ctx.say('forecast.hint.cross');
      return;
    }
    this.hints++;
    const line: LineId =
      k === 'wind' ? 'forecast.hint.wind' : k === 'temp' ? 'forecast.hint.temp' : 'forecast.hint.postcard';
    this.bob(k);
    this.openFlap(k);
    void this.ctx
      .say(line, k === 'west' || k === 'east' ? { island: ISLAND[k] } : undefined)
      .then(() => (this.dead ? undefined : this.sayClue(k)));
  }

  /** Levels 3–5's Show a hint: the next flap of a deciding set holding what is open, or close what cannot help first. */
  private pairHint() {
    const h = budgetClue(this.case, this.open, this.budget);
    if (h === null) {
      const before = this.crossed.size;
      this.updateCrosses();
      if (this.crossed.size > before) this.hints++;
      void this.ctx.say('forecast.hint.cross');
      return;
    }
    this.hints++;
    const k = h.next;
    if (h.close.length > 0 && this.plan.level === 3) {
      const clue = this.open[0] === 'temp' ? 'thermometer' : `${ISLAND[this.open[0] as Side]} postcard`;
      for (const o of [...this.open]) this.closeFlap(o);
      this.bob(k);
      this.openBudgeted(k, this.ctx.say('forecast.hint.restart', { clue }));
      return;
    }
    let before: Promise<void> = Promise.resolve();
    if (h.close.length > 0) {
      // Levels 4–5: only postcards off the route close (one at level 4, one or two at level 5); the wind and the
      // thermometer stay open.
      const island = ISLAND[h.close[0] as Side];
      for (const o of h.close) this.closeFlap(o);
      this.paintStamps();
      before =
        h.close.length === 1
          ? this.ctx.say('forecast.hint.restart.4', { island })
          : this.ctx.say('forecast.hint.restart.5', { count: COUNT_WORD[h.close.length] });
    }
    this.bob(k);
    this.openBudgeted(
      k,
      before.then(() => (this.dead ? undefined : this.hintLine(k))),
    );
  }

  /** What a hint says before it opens a flap. A postcard is "the one the wind says" only once the wind is open. */
  private hintLine(k: ClueId): Promise<void> {
    if (k === 'wind') return this.ctx.say('forecast.hint.wind');
    if (k === 'temp') return this.ctx.say('forecast.hint.temp');
    const island = ISLAND[k];
    return this.open.includes('wind')
      ? this.ctx.say('forecast.hint.pair', { island })
      : this.ctx.say('forecast.hint.postcard', { island });
  }

  restart() {
    if (this.dead) return;
    const go = () => {
      if (this.dead) return;
      if (this.busy) {
        void this.ctx.tw.wait(0.2).then(go);
        return;
      }
      this.selected = null;
      for (const k of this.clues) this.closeFlap(k);
      this.paintStamps();
      this.crossed.clear();
      if (this.glowOn) this.updateCrosses();
      else
        this.crosses.forEach((x) => {
          x.visible = false;
        });
      this.paintCards();
    };
    go();
  }

  // ---- tomorrow ----

  private async reveal() {
    this.busy = true;
    const c = this.case;
    [4, 6, 8, 11].forEach(
      (s, i) =>
        void this.ctx.tw.wait(i * 0.12).then(() => {
          if (!this.gone) sfx.pluck(s, 0.3);
        }),
    );
    const answer = this.selected!;
    if (answer === 'cant-tell') {
      await this.ctx.say('forecast.right.cant', { list: listOf([...possible(c, this.open)]) });
    } else if (this.plan.level === 5) {
      await this.ctx.say('forecast.right.5', { island: ISLAND[c.wind], weather: answer });
    } else if (this.plan.level === 4) {
      await this.ctx.say('forecast.right.4', { weather: answer });
    } else if (this.budgeted) {
      await this.ctx.say('forecast.right.3', { weather: answer });
    } else {
      await this.ctx.say('forecast.right', { weather: answer });
    }
    if (this.gone) return;
    if (this.budgeted) {
      // The flaps the friend didn't send lift too: they never mattered for this sky.
      this.clearMailbags();
      for (const k of this.clues) if (!this.open.includes(k)) this.openFlap(k);
    }
    // Night falls.
    const l = this.layoutNow;
    const night = nightArt(l, this.ctx.view);
    night.alpha = 0;
    this.revealLayer.addChild(night);
    void this.ctx.say('forecast.reveal');
    await this.ctx.tw.to(night, { alpha: 1 }, { duration: 1, ease: ease.inOutSine });
    if (this.gone) return;
    await this.ctx.tw.wait(1);
    if (this.gone) return;
    // Morning: a late postcard arrives first, then the upwind sky slides over on the wind.
    if (c.missing) {
      const f = this.flaps[c.missing];
      f.node.getChildByLabel('missing')?.destroy();
      paintCover(f.cover, FLAP, false);
      f.cover.visible = false;
      f.inside.addChild(clueInside(c.missing, c[c.missing]!, FLAP * 0.9));
      sfx.chirp();
      if (c.missing === 'wind' || c.missing === 'temp') this.showInScene(c.missing);
    }
    await this.ctx.tw.to(night, { alpha: 0 }, { duration: 0.8, ease: ease.inOutSine });
    if (this.gone) return;
    if (!this.streaks) this.showInScene('wind');
    const weather = tomorrow(c);
    const from = c.wind === 'west' ? l.hill : c.wind === 'north' ? l.windmill! : l.lighthouse;
    const sky = weatherArt(weather, 140);
    sky.position.set(from.x, from.y - 70);
    this.revealLayer.addChild(sky);
    if (weather === 'rainy')
      [0, 0.4, 0.8, 1.2].forEach(
        (t) =>
          void this.ctx.tw.wait(t).then(() => {
            if (!this.gone) sfx.pluck(2, 0.08);
          }),
      );
    if (weather === 'snowy')
      [0, 0.5, 1].forEach(
        (t, i) =>
          void this.ctx.tw.wait(t).then(() => {
            if (!this.gone) sfx.bell(12 + i, 0.12);
          }),
      );
    await this.ctx.tw.to(sky, { x: l.town.x, y: l.town.y - 150 }, { duration: 1.6, ease: ease.inOutSine });
    if (this.gone) return;
    if (weather === 'rainy' || weather === 'snowy') {
      this.ctx.particles.burst(l.town.x, l.town.y - 100, {
        kind: 'star',
        colors: weather === 'snowy' ? [0xffffff, 0xcfe8fb] : [swatch.blue.fill, swatch.blue.light],
        count: 18,
        speed: [40, 120],
        gravity: 200,
        life: [0.6, 1],
      });
    }
    if (answer === 'cant-tell') await this.ctx.say('forecast.reveal.cant', { weather });
    if (this.gone) return;
    if (!saidReal && !this.ctx.demo) {
      saidReal = true;
      await this.ctx.say('forecast.real');
    }
    if (this.gone) return;
    this.finished = true;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // ---- shell hooks ----

  resize(view: View) {
    const l = (this.layoutNow = forecastLayout(view, this.plan.level) ?? this.layoutNow);
    this.backdrop.resize(view);
    const old = this.scene;
    this.scene = sceneArt(l);
    this.scene.eventMode = 'none';
    this.ctx.stage.addChildAt(this.scene, this.ctx.stage.getChildIndex(old));
    old.destroy();
    if (this.streaks) this.showInScene('wind');
    this.vane.position.set(l.town.x, l.town.y - 120);
    this.thermo.position.set(l.town.x + 152, l.town.y);
    this.rule.position.set(l.rule.x, l.rule.y);
    for (const k of this.clues) {
      this.ctx.tw.kill(this.flaps[k].node);
      this.flaps[k].node.rotation = 0;
      this.flaps[k].node.position.set(l.flaps[k].x, l.flaps[k].y);
    }
    // The stamps sit in the last flap's lower-right corner, inside the noticeboard row (a phone's row is at the top edge).
    const last = l.flaps[this.clues[this.clues.length - 1]];
    this.stamps.forEach((st, i) =>
      st.position.set(
        last.x + last.w / 2 - STAMP / 2 - 6 - i * (STAMP + 4),
        last.y + last.h / 2 - STAMP / 2 - 8,
      ),
    );
    this.cardNodes.forEach((n, i) => n.position.set(l.cards[i].x, l.cards[i].y));
    this.checkBtn.position.set(l.checkBtn.x, l.checkBtn.y);
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy || !this.glowOn) return;
    const t = this.glowTarget();
    const n = t === 'card' ? this.cardNodes[this.answers.indexOf(answerOf(this.case))] : this.flaps[t].node;
    const [bw, bh] = t === 'card' ? [CARD_W, CARD_H] : [FLAP, FLAP];
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(n.x - bw / 2 - pulse, n.y - bh / 2 - pulse, bw + 2 * pulse, bh + 2 * pulse, 28)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  /** What the glow lights: the answer card, or at levels 3–5 the hint's next flap until the friend's flaps are open. */
  private glowTarget(): ClueId | 'card' {
    if (!this.budgeted) return 'card';
    return budgetClue(this.case, this.open, this.budget)?.next ?? 'card';
  }

  /** Like a detective: the wind, its postcard, the thermometer only when rain is coming (level 2 opens every clue it has). */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const c = this.case;
    const order = clueOrder(c).filter((k) => k !== c.missing);
    const wanted: ClueId[] =
      this.plan.level === 2 ? order : upwindSky(c) === 'rain' ? ['wind', c.wind, 'temp'] : ['wind', c.wind];
    const next = wanted.find((k) => !this.open.includes(k));
    if (next) return { tap: { on: this.flaps[next].node }, pause: 1.6 };
    const left = possible(c, this.open);
    const pick: Answer = left.size === 1 ? [...left][0] : 'cant-tell';
    if (this.selected !== pick)
      return { tap: { on: this.cardNodes[this.answers.indexOf(pick)] }, pause: 0.6 };
    return { tap: { on: this.checkBtn }, pause: 2 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  planFor(ctx.level).level >= 6 ? new LanternLake(ctx) : new ForecastDetective(ctx);
