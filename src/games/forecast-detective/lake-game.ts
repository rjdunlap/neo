import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  cardArt,
  checkArt,
  clueInside,
  flapArt,
  mailbagArt,
  nightArt,
  paintCard,
  paintCheck,
  ruleArt,
  stampArt,
  vaneArt,
  weatherArt,
} from './art';
import { dayMarker, lakePostcard, lakeScene, postcardSky } from './lake-art';
import { LAKE_CARD_H, LAKE_CARD_W, LAKE_FLAP, lakeLayout } from './lake-layout';
import {
  LAKE_BUDGET,
  LAKE_CLUES,
  LAKE_ISLAND,
  check2,
  day1Of,
  day2Of,
  forecast2,
  lakeClue,
  lakeOrder,
  makeLakeCase,
  possible2,
  upwindIslands,
  wetter,
  type Day,
  type LakeClue,
  type LakeVerdict,
  type WeatherPair,
} from './lake';
import { CHECK, WEATHERS, freshHistory, type Box, type Sky, type Weather } from './logic';

const DAYS = [0, 1] as const;
const WHEN = ['tomorrow', 'the day after'];
const COUNT = ['no', 'one', 'two', 'three', 'four'];
const SKY_WORD: Record<Sky, string> = { sun: 'sun', cloud: 'clouds', rain: 'rain' };
let history = freshHistory();
let shown = false;
let saidReal = false;

function position(node: Container, box: Box) {
  node.position.set(box.x, box.y);
}

export class LanternLake implements Game {
  readonly hintLabel = 'Show a hint';
  private readonly authored: boolean;
  private readonly case;
  private readonly answer: WeatherPair;
  private readonly backdrop = new Graphics();
  private readonly scenery = new Container();
  private readonly rule = ruleArt(LAKE_FLAP);
  readonly flaps = {} as Record<LakeClue, ReturnType<typeof flapArt>>;
  private readonly stamps = Array.from({ length: LAKE_BUDGET }, () => stampArt(18));
  private readonly cards = DAYS.flatMap(() =>
    WEATHERS.map((weather) => cardArt(weather, LAKE_CARD_W, LAKE_CARD_H)),
  );
  readonly cardNodes = this.cards.map((card) => card.node);
  private readonly markers = DAYS.map(dayMarker);
  private readonly check = checkArt(CHECK);
  readonly checkBtn = this.check.node;
  private readonly glowRing = new Graphics();
  private readonly revealLayer = new Container();
  private readonly revealPicture = new Container();
  private readonly night = new Container();
  private readonly checks = new Set<string>();
  private layout;
  private open: LakeClue[] = [];
  private selected: [Weather | null, Weather | null] = [null, null];
  private nextGlow: LakeClue | null = null;
  private glowOn = false;
  private showCrosses = false;
  private clock = 0;
  private misses = 0;
  private hints = 0;
  private busy = false;
  private revealing = false;
  private finished = false;
  private gone = false;

  constructor(private readonly ctx: GameContext) {
    this.authored = Boolean(ctx.demo) || !shown;
    const made = makeLakeCase(ctx.rng, this.authored, ctx.demo ? freshHistory() : history);
    this.case = made.c;
    this.answer = forecast2(this.case);
    if (!ctx.demo) {
      history = made.next;
      shown = true;
    }
    this.layout = lakeLayout(ctx.view);
    for (const node of [this.backdrop, this.scenery, this.glowRing, ...this.markers, ...this.stamps]) {
      node.eventMode = 'none';
    }
    this.connect(this.rule, LAKE_FLAP, LAKE_FLAP, () => {
      sfx.bell(9, 0.22);
      void ctx.say('forecast.rules.lake', { count: 'two' });
    });
    for (const k of LAKE_CLUES) {
      const flap = k === 'wind' || k === 'temp' ? flapArt(k, LAKE_FLAP) : lakePostcard(k);
      this.connect(flap.node, LAKE_FLAP, LAKE_FLAP, () => this.tapFlap(k));
      this.flaps[k] = flap;
    }
    this.cards.forEach(({ node }, i) =>
      this.connect(node, LAKE_CARD_W, LAKE_CARD_H, () => {
        this.selected[i < WEATHERS.length ? 0 : 1] = WEATHERS[i % WEATHERS.length];
        sfx.pop(7);
        this.paintCards();
      }),
    );
    this.connect(this.checkBtn, CHECK, CHECK, () => this.tapCheck());
    this.revealPicture.eventMode = 'none';
    this.night.eventMode = 'none';
    this.night.visible = false;
    this.revealLayer.addChild(this.night, this.revealPicture);
    this.revealLayer.visible = false;
    onTap(this.revealLayer, () => this.endReveal());
    ctx.stage.addChild(
      this.backdrop,
      this.scenery,
      this.rule,
      ...LAKE_CLUES.map((k) => this.flaps[k].node),
      ...this.stamps,
      ...this.markers,
      ...this.cardNodes,
      this.checkBtn,
      this.glowRing,
      this.revealLayer,
    );
    this.resize(ctx.view);
  }

  get state() {
    return {
      level: 6,
      case: { ...this.case },
      open: [...this.open],
      selected: [...this.selected],
      answer: this.answer,
      possible: [...possible2(this.case, this.open)],
      misses: this.misses,
      hints: this.hints,
      busy: this.busy,
      glowOn: this.glowOn,
      glowTarget: this.glowOn ? this.nextGlow : null,
      finished: this.finished,
      stamps: Math.max(0, LAKE_BUDGET - this.open.length),
    };
  }

  private get dead() {
    return this.gone || this.finished;
  }

  private connect(node: Container, w: number, h: number, action: () => void) {
    node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(node, () => {
      if (this.dead || this.busy) return;
      this.ctx.tw.kill(node.scale);
      node.scale.set(0.92);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.22, ease: ease.outBack });
      action();
    });
  }

  async start() {
    if (this.authored) await this.ctx.say('forecast.lake', { count: 'two' });
    if (!this.dead) void this.ctx.instruct('forecast.instruct.6', { count: COUNT[LAKE_BUDGET] });
  }

  private tapFlap(k: LakeClue) {
    if (this.open.includes(k)) {
      void this.sayClue(k);
    } else if (this.open.length >= LAKE_BUDGET) {
      void this.ctx.say('forecast.locked', { count: COUNT[LAKE_BUDGET] });
    } else {
      this.openWithFeedback(k);
    }
  }

  private sayClue(k: LakeClue) {
    const c = this.case;
    if (k === 'wind') {
      const [near, far] = upwindIslands(c);
      return this.ctx.say('forecast.wind.lake', {
        side: c.wind,
        near: LAKE_ISLAND[near],
        far: LAKE_ISLAND[far],
      });
    }
    if (k === 'temp') return this.ctx.say(c.temp === 'freezing' ? 'forecast.freezing' : 'forecast.warm');
    return this.ctx.say('forecast.postcard', { island: LAKE_ISLAND[k], sky: SKY_WORD[c[k]] });
  }

  private openWithFeedback(k: LakeClue, before = Promise.resolve()) {
    this.openFlap(k);
    sfx.brush();
    const said = before.then(() => (this.dead ? undefined : this.sayClue(k)));
    const putBack = this.glowOn ? (lakeClue(this.case, this.open)?.close ?? []) : [];
    if (putBack.length) {
      this.closeFlaps(putBack);
      void said.then(() => (this.dead || this.busy ? undefined : this.explainPutBack(putBack)));
      return;
    }
    this.refresh();
    if (this.open.length !== LAKE_BUDGET) return;
    const pairs = possible2(this.case, this.open);
    if (pairs.size === 1) {
      for (const other of LAKE_CLUES) {
        if (this.open.includes(other)) continue;
        const bag = mailbagArt(LAKE_FLAP);
        bag.label = 'mailbag';
        bag.eventMode = 'none';
        this.flaps[other].node.addChild(bag);
      }
    } else {
      void this.deadEnd(said, pairs);
    }
  }

  private openFlap(k: LakeClue) {
    this.open.push(k);
    const flap = this.flaps[k];
    flap.node.getChildByLabel('mailbag')?.destroy();
    flap.cover.visible = false;
    flap.picture.visible = false;
    const inside =
      k === 'wind'
        ? vaneArt(this.case.wind)
        : k === 'temp'
          ? clueInside(k, this.case.temp, LAKE_FLAP * 0.9)
          : postcardSky(k, this.case[k]);
    flap.inside.addChild(inside);
  }

  private closeFlaps(clues: readonly LakeClue[]) {
    for (const k of clues) {
      const flap = this.flaps[k];
      flap.inside.removeChildren(1).forEach((child) => child.destroy({ children: true }));
      flap.cover.visible = true;
      flap.picture.visible = true;
    }
    this.open = this.open.filter((k) => !clues.includes(k));
    for (const k of LAKE_CLUES) this.flaps[k].node.getChildByLabel('mailbag')?.destroy();
    this.showCrosses = false;
    this.refresh();
  }

  private async deadEnd(said: Promise<void>, pairs: ReturnType<typeof possible2>) {
    this.busy = true;
    this.misses++;
    sfx.boing();
    for (const k of this.open) {
      const node = this.flaps[k].node;
      node.rotation = 0.08;
      void this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.45, ease: ease.outElastic });
    }
    await said;
    if (this.dead) return;
    const onlyTemperature =
      pairs.size === 2 &&
      [...pairs].some(
        (pair) => pair.includes('rainy') && pairs.has(pair.replaceAll('rainy', 'snowy') as typeof pair),
      );
    await Promise.all([
      this.ctx.say(onlyTemperature ? 'forecast.deadend.snow' : 'forecast.deadend', {
        count: COUNT[LAKE_BUDGET],
      }),
      this.ctx.tw.wait(1.1),
    ]);
    if (this.dead) return;
    this.closeFlaps(this.open);
    this.busy = false;
    this.maybeGlow();
  }

  private tapCheck() {
    const [first, second] = this.selected;
    if (first === null || second === null) {
      const when = first === null ? WHEN[0] : WHEN[1];
      void this.ctx.say('forecast.pick.both', { when });
      return;
    }
    const pair: WeatherPair = [first, second];
    const verdict = check2(this.case, this.open, pair);
    if (verdict.kind === 'right') {
      void this.reveal();
      return;
    }
    const key = `${first}/${second}|${LAKE_CLUES.filter((k) => this.open.includes(k)).join(',')}`;
    if (verdict.kind === 'ruled-out' && !this.checks.has(key)) {
      this.misses++;
      sfx.boing();
    }
    this.checks.add(key);
    const explained = this.explain(verdict, pair);
    this.maybeGlow(explained);
  }

  private explain(v: Exclude<LakeVerdict, { kind: 'right' }>, [first, second]: WeatherPair) {
    const c = this.case;
    if (v.kind === 'not-yet') {
      return v.settled === null
        ? this.ctx.say('forecast.notyet.3', { left: COUNT[LAKE_BUDGET - this.open.length] })
        : this.ctx.say('forecast.notyet.day', { when: WHEN[v.settled] });
    }
    const r = v.reason;
    if (r.kind === 'lake') return this.ctx.say('forecast.ruledout.lake', { weather: second });
    if (r.kind === 'shared') return this.ctx.say('forecast.ruledout.both', { first, second });
    if (r.by === 'temp') {
      return this.ctx.say(c.temp === 'freezing' ? 'forecast.ruledout.freezing' : 'forecast.ruledout.warm');
    }
    const when = WHEN[r.day];
    const weather = r.day === 0 ? first : second;
    if (!this.open.includes('wind')) return this.ctx.say('forecast.ruledout.postcards', { when, weather });
    const island = upwindIslands(c)[r.day];
    return this.ctx.say(r.day === 0 ? 'forecast.ruledout.near' : 'forecast.ruledout.far', {
      island: LAKE_ISLAND[island],
      sky: SKY_WORD[c[island]],
      weather,
    });
  }

  private maybeGlow(before = Promise.resolve()) {
    if (this.dead || this.busy || this.glowOn || this.misses < 2) return;
    this.hints++;
    this.glowOn = true;
    const hint = lakeClue(this.case, this.open);
    if (hint?.close.length) this.closeFlaps(hint.close);
    this.refresh();
    void before.then(() => {
      if (!this.dead && !this.busy) void this.ctx.say('forecast.glow.budget', { count: COUNT[LAKE_BUDGET] });
    });
  }

  private explainPutBack(clues: readonly LakeClue[]) {
    const [first] = clues;
    if (first === undefined || first === 'wind' || first === 'temp') return Promise.resolve();
    return clues.length === 1
      ? this.ctx.say('forecast.hint.restart.4', { island: LAKE_ISLAND[first] })
      : this.ctx.say('forecast.hint.restart.5', { count: COUNT[clues.length] });
  }

  askForHint() {
    if (this.dead || this.busy) return;
    const hint = lakeClue(this.case, this.open);
    if (!hint) {
      if (!this.showCrosses && !this.glowOn) this.hints++;
      this.showCrosses = true;
      this.paintCards();
      void this.ctx.say('forecast.hint.cross');
      return;
    }
    this.hints++;
    let before = Promise.resolve();
    if (hint.close.length) {
      this.closeFlaps(hint.close);
      before = this.explainPutBack(hint.close);
    }
    const k = hint.next;
    this.openWithFeedback(
      k,
      before.then(() => {
        if (this.dead) return;
        if (k === 'wind') return this.ctx.say('forecast.hint.wind');
        if (k === 'temp') return this.ctx.say('forecast.hint.temp');
        return this.ctx.say(this.open.includes('wind') ? 'forecast.hint.pair' : 'forecast.hint.postcard', {
          island: LAKE_ISLAND[k],
        });
      }),
    );
  }

  restart() {
    if (this.dead || this.revealing) return;
    if (this.busy) {
      void this.ctx.tw.wait(0.2).then(() => this.restart());
      return;
    }
    this.selected = [null, null];
    this.closeFlaps(this.open);
  }

  private refresh() {
    this.stamps.forEach((stamp, i) => (stamp.alpha = i + this.open.length < LAKE_BUDGET ? 1 : 0.24));
    this.nextGlow = this.glowOn ? (lakeClue(this.case, this.open)?.next ?? null) : null;
    this.paintCards();
  }

  private paintCards() {
    const pairs = possible2(this.case, this.open);
    const crossed = this.showCrosses || (this.glowOn && pairs.size === 1);
    const left = [day1Of(pairs), day2Of(pairs)];
    this.cards.forEach((card, i) => {
      const day = i < WEATHERS.length ? 0 : 1;
      const weather = WEATHERS[i % WEATHERS.length];
      paintCard(card.back, LAKE_CARD_W, LAKE_CARD_H, this.selected[day] === weather);
      card.cross.visible = crossed && !left[day].has(weather);
    });
    paintCheck(
      this.check.face,
      CHECK,
      this.selected.every((choice) => choice !== null),
    );
  }

  private async reveal() {
    this.busy = true;
    this.revealing = true;
    this.revealLayer.visible = true;
    sfx.bell(10, 0.27);
    const [near, far] = upwindIslands(this.case);
    const [first, second] = this.answer;
    await this.ctx.say('forecast.right.6', { near: LAKE_ISLAND[near], far: LAKE_ISLAND[far], first, second });
    if (this.dead) return;
    for (const k of LAKE_CLUES) if (!this.open.includes(k)) this.openFlap(k);
    void this.ctx.say('forecast.reveal.6', { count: 'two' });
    await this.showDay(0);
    if (this.dead) return;
    await this.showDay(1);
    if (this.dead) return;
    if (!saidReal && !this.ctx.demo) {
      saidReal = true;
      await this.ctx.say('forecast.real');
    }
    this.endReveal();
  }

  private flight: { day: Day; progress: number } | null = null;

  private async showDay(day: Day) {
    this.flight = null;
    this.sky?.destroy();
    this.sky = null;
    this.night.alpha = 0;
    this.night.visible = true;
    await this.ctx.tw.to(this.night, { alpha: 1 }, { duration: 0.5, ease: ease.inOutSine });
    if (this.dead) return;
    const flight = { day, progress: 0 };
    this.flight = flight;
    await this.ctx.tw.to(flight, { progress: 1 }, { duration: 1.7, ease: ease.inOutSine });
    if (this.dead) return;
    await this.ctx.tw.wait(0.65);
  }

  private sky: Graphics | null = null;
  private skyValue: Sky | Weather | null = null;

  private drawFlight() {
    if (!this.flight) return;
    const { day, progress } = this.flight;
    const island = upwindIslands(this.case)[day];
    const start = this.layout.islands[island];
    const end = this.layout.town;
    const startSky = this.case[island];
    let value: Sky | Weather = startSky;
    if (progress >= 0.78) value = this.answer[day];
    else if (day === 1 && progress >= 0.36) value = wetter(startSky);
    if (value !== this.skyValue || !this.sky?.parent) {
      this.sky?.destroy();
      this.sky = weatherArt(value, 100);
      this.skyValue = value;
      this.revealPicture.addChild(this.sky);
      if (value === 'snowy') sfx.bell(12, 0.15);
      if (value === 'rainy' || value === 'rain') sfx.pluck(2, 0.08);
    }
    this.sky.position.set(
      start.x + (end.x - start.x) * progress,
      start.y - 60 + (end.y - start.y + 2) * progress,
    );
    this.night.alpha = Math.max(0, 1 - progress * 1.8);
  }

  private endReveal() {
    if (this.dead || !this.revealing) return;
    this.finished = true;
    this.revealLayer.visible = false;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  resize(view: View) {
    const l = (this.layout = lakeLayout(view));
    this.backdrop.clear().rect(0, 0, view.w, view.h).fill(swatch.blue.light);
    this.scenery.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.scenery.addChild(lakeScene(l));
    position(this.rule, l.rule);
    for (const k of LAKE_CLUES) position(this.flaps[k].node, l.flaps[k]);
    this.cardNodes.forEach((node, i) => position(node, l.cards[i]));
    this.markers.forEach((node, i) => position(node, l.markers[i]));
    position(this.checkBtn, l.check);
    this.stamps.forEach((stamp, i) => stamp.position.set(l.flaps.temp.x - 34 + 22 * i, l.flaps.temp.y + 41));
    this.revealLayer.hitArea = new Rectangle(0, 0, view.w, view.h);
    this.night.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.night.addChild(nightArt(l, view));
  }

  update(dt: number) {
    if (this.revealing && !this.dead) this.drawFlight();
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy || !this.glowOn) return;
    const boxes = this.nextGlow
      ? [this.layout.flaps[this.nextGlow]]
      : DAYS.map((day) => this.layout.cards[day * WEATHERS.length + WEATHERS.indexOf(this.answer[day])]);
    const pulse = 4 + 2 * Math.sin(this.clock * 5);
    for (const { x, y, w, h } of boxes) {
      this.glowRing
        .roundRect(x - w / 2 - pulse, y - h / 2 - pulse, w + 2 * pulse, h + 2 * pulse, 24)
        .stroke({ width: 5, color: swatch.yellow.line });
    }
  }

  showMove() {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    if (possible2(this.case, this.open).size > 1) {
      const next = lakeOrder(this.case)
        .slice(0, LAKE_BUDGET)
        .find((k) => !this.open.includes(k));
      if (next) return { tap: { on: this.flaps[next].node }, pause: 0.7 };
    }
    for (const day of DAYS) {
      if (this.selected[day] !== this.answer[day]) {
        const i = day * WEATHERS.length + WEATHERS.indexOf(this.answer[day]);
        return { tap: { on: this.cardNodes[i] }, pause: 0.6 };
      }
    }
    return { tap: { on: this.checkBtn }, pause: 2 };
  }

  destroy() {
    this.gone = true;
    for (const node of [
      this.rule,
      this.checkBtn,
      ...this.cardNodes,
      ...LAKE_CLUES.map((k) => this.flaps[k].node),
    ]) {
      this.ctx.tw.kill(node.scale);
      this.ctx.tw.kill(node);
    }
    if (this.flight) this.ctx.tw.kill(this.flight);
    this.ctx.tw.kill(this.night);
  }
}
