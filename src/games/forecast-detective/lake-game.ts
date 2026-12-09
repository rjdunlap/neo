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
import type { Rng } from '../../engine/random';
import { dayMarker, lakePostcard, lakeScene, postcardSky, turnArrow, vaneMoons } from './lake-art';
import {
  LAKE_CARD_W,
  lakeCardH,
  lakeFlap,
  lakeLayout,
  type LakeBoardClue,
  type LakeDays,
} from './lake-layout';
import {
  LAKE3_BUDGET,
  LAKE3_CLUES,
  LAKE_BUDGET,
  LAKE_CLUES,
  LAKE_ISLAND,
  TURN3_BUDGET,
  TURN3_CLUES,
  TURN_BUDGET,
  TURN_CLUES,
  check2,
  check3,
  checkTurn,
  checkTurn3,
  forecastTurn3,
  makeTurn3Case,
  possibleTurn3,
  turn3Clue,
  turn3Islands,
  turn3Order,
  dayOf3,
  forecast2,
  forecast3,
  forecastTurn,
  lake3Clue,
  lake3Order,
  lakeClue,
  lakeOrder,
  makeLake3Case,
  makeLakeCase,
  makeTurnCase,
  possible2,
  possible3,
  possibleTurn,
  turnClue,
  turnIslands,
  turnOrder,
  upwind3,
  wetter,
  type Lake3Clue,
  type Lake3Island,
  type Lake3World,
  type LakeClue,
  type TripleKey,
  type TurnClue,
  type Turn3Clue,
  type Turn3World,
  type TurnWorld,
  type WeatherTriple,
} from './lake';
import {
  CHECK,
  WEATHERS,
  freshHistory,
  planFor,
  type BudgetHint,
  type Box,
  type History,
  type Sky,
  type Weather,
} from './logic';

type Clue = LakeBoardClue;
/**
 * Level 6's and 7's worlds have no `turn`; level 8's has no outer islands, whose flaps are never on its board; only
 * level 9's has the third night's wind.
 */
type World = Lake3World & Partial<Pick<Turn3World, 'turn' | 'third'>>;

type Verdict =
  | { kind: 'right' }
  | { kind: 'not-yet'; settled: number[] }
  | {
      kind: 'ruled-out';
      reason: { kind: 'clue'; day: number; by: Clue } | { kind: 'lake'; day: number } | { kind: 'shared' };
    };

/**
 * Levels 6–9 share this board: two days and four flaps, three days and five, two days, two vanes and five, or three
 * days, three vanes and seven.
 */
interface LakeModel {
  level: 6 | 7 | 8 | 9;
  days: LakeDays;
  budget: number;
  clues: readonly Clue[];
  make(rng: Rng, authored: boolean, h: History): { c: World; next: History };
  forecast(c: World): readonly Weather[];
  possible(c: World, open: readonly Clue[]): Set<string>;
  order(c: World): Clue[];
  hint(c: World, open: readonly Clue[]): BudgetHint<Clue> | null;
  check(c: World, open: readonly Clue[], answer: readonly Weather[]): Verdict;
  /** The island each day's sky comes from. */
  upwind(c: World): readonly Lake3Island[];
}

const twoDayVerdict = (v: ReturnType<typeof check2> | ReturnType<typeof checkTurn>): Verdict => {
  if (v.kind === 'not-yet') return { kind: 'not-yet', settled: v.settled === null ? [] : [v.settled] };
  if (v.kind === 'right') return v;
  return { kind: 'ruled-out', reason: v.reason.kind === 'lake' ? { kind: 'lake', day: 1 } : v.reason };
};

const TWO_DAYS: LakeModel = {
  level: 6,
  days: 2,
  budget: LAKE_BUDGET,
  clues: LAKE_CLUES,
  // Level 6's worlds have no outer islands; their flaps are never on this board.
  make: (rng, authored, h) => makeLakeCase(rng, authored, h) as { c: Lake3World; next: History },
  forecast: forecast2,
  possible: (c, open) => possible2(c, open as LakeClue[]),
  order: lakeOrder,
  hint: (c, open) => lakeClue(c, open as LakeClue[]),
  check: (c, open, [first, second]) => twoDayVerdict(check2(c, open as LakeClue[], [first, second])),
  upwind: (c) => upwind3(c).slice(0, 2),
};

const THREE_DAYS: LakeModel = {
  level: 7,
  days: 3,
  budget: LAKE3_BUDGET,
  clues: LAKE3_CLUES,
  make: makeLake3Case,
  forecast: forecast3,
  possible: (c, open) => possible3(c, open as Lake3Clue[]),
  order: lake3Order,
  hint: (c, open) => lake3Clue(c, open as Lake3Clue[]),
  check: (c, open, answer) => check3(c, open as Lake3Clue[], answer as WeatherTriple),
  upwind: upwind3,
};

// Level 8's worlds have no outer islands either; the casts mirror TWO_DAYS'.
const turnWorld = (c: World) => c as TurnWorld;
const TURNING: LakeModel = {
  level: 8,
  days: 2,
  budget: TURN_BUDGET,
  clues: TURN_CLUES,
  make: (rng, authored, h) => makeTurnCase(rng, authored, h) as { c: World; next: History },
  forecast: (c) => forecastTurn(turnWorld(c)),
  possible: (c, open) => possibleTurn(turnWorld(c), open as TurnClue[]),
  order: (c) => turnOrder(turnWorld(c)),
  hint: (c, open) => turnClue(turnWorld(c), open as TurnClue[]),
  check: (c, open, [first, second]) =>
    twoDayVerdict(checkTurn(turnWorld(c), open as TurnClue[], [first, second])),
  upwind: (c) => turnIslands(turnWorld(c)),
};
const turn3World = (c: World) => c as Turn3World;
const TURNING3: LakeModel = {
  level: 9,
  days: 3,
  budget: TURN3_BUDGET,
  clues: TURN3_CLUES,
  make: makeTurn3Case,
  forecast: (c) => forecastTurn3(turn3World(c)),
  possible: (c, open) => possibleTurn3(turn3World(c), open as Turn3Clue[]),
  order: (c) => turn3Order(turn3World(c)),
  hint: (c, open) => turn3Clue(turn3World(c), open as Turn3Clue[]),
  check: (c, open, answer) => checkTurn3(turn3World(c), open as Turn3Clue[], answer as WeatherTriple),
  upwind: (c) => turn3Islands(turn3World(c)),
};
const MODELS = { 6: TWO_DAYS, 7: THREE_DAYS, 8: TURNING, 9: TURNING3 } as const;
/** Each night's vane at levels 8–9, in night order: tonight's, tomorrow night's, the third night's. */
const VANES = ['wind', 'turn', 'third'] as const;
const isVane = (k: Clue): k is (typeof VANES)[number] => (VANES as readonly Clue[]).includes(k);

const dayOf = (keys: ReadonlySet<string>, day: number) =>
  dayOf3(keys as ReadonlySet<TripleKey>, day as 0 | 1 | 2);
const WHEN = ['tomorrow', 'the day after', 'the third day'];
const WHEN_SHORT = ['tomorrow', 'day after', 'third day'];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const SKY_WORD: Record<Sky, string> = { sun: 'sun', cloud: 'clouds', rain: 'rain' };
const history: Record<LakeModel['level'], History> = {
  6: freshHistory(),
  7: freshHistory(),
  8: freshHistory(),
  9: freshHistory(),
};
const shown = new Set<LakeModel['level']>();
let saidReal = false;

function position(node: Container, box: Box) {
  node.position.set(box.x, box.y);
}

export class LanternLake implements Game {
  readonly hintLabel = 'Show a hint';
  private readonly authored: boolean;
  private readonly model: LakeModel;
  private readonly days: readonly number[];
  private readonly flapSize: number;
  private readonly cardH: number;
  private readonly case: World;
  private readonly answer: readonly Weather[];
  private readonly backdrop = new Graphics();
  private readonly scenery = new Container();
  private readonly rule: Container;
  readonly flaps = {} as Record<Clue, ReturnType<typeof flapArt>>;
  private readonly stamps: Graphics[];
  private readonly cards: ReturnType<typeof cardArt>[];
  readonly cardNodes: Container[];
  private readonly markers: Container[];
  private readonly check = checkArt(CHECK);
  readonly checkBtn = this.check.node;
  private readonly glowRing = new Graphics();
  private readonly revealLayer = new Container();
  private readonly revealPicture = new Container();
  private readonly night = new Container();
  /** Levels 8–9: a curved arrow between two neighbouring vanes once both are open and point opposite ways. */
  private readonly turnMarks = [turnArrow(), turnArrow()];
  private readonly checks = new Set<string>();
  private layout;
  private open: Clue[] = [];
  private selected: (Weather | null)[];
  private nextGlow: Clue | null = null;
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
    const lv = planFor(ctx.level).level;
    const m = (this.model = MODELS[lv === 7 || lv === 8 || lv === 9 ? lv : 6]);
    this.days = Array.from({ length: m.days }, (_, d) => d);
    this.flapSize = lakeFlap(m.days);
    this.cardH = lakeCardH(m.days);
    this.rule = ruleArt(this.flapSize);
    this.stamps = Array.from({ length: m.budget }, () =>
      stampArt(m.budget > 5 ? 13 : m.days === 3 ? 16 : 18),
    );
    this.cards = this.days.flatMap(() =>
      WEATHERS.map((weather) => cardArt(weather, LAKE_CARD_W, this.cardH)),
    );
    this.cardNodes = this.cards.map((card) => card.node);
    this.markers = this.days.map(dayMarker);
    this.selected = this.days.map(() => null);
    this.authored = Boolean(ctx.demo) || !shown.has(m.level);
    const made = m.make(ctx.rng, this.authored, ctx.demo ? freshHistory() : history[m.level]);
    this.case = made.c;
    this.answer = m.forecast(this.case);
    if (!ctx.demo) {
      history[m.level] = made.next;
      shown.add(m.level);
    }
    this.layout = lakeLayout(ctx.view, m.days, this.turning);
    for (const mark of this.turnMarks) mark.visible = false;
    for (const node of [
      this.backdrop,
      this.scenery,
      this.glowRing,
      ...this.turnMarks,
      ...this.markers,
      ...this.stamps,
    ]) {
      node.eventMode = 'none';
    }
    const size = this.flapSize;
    this.connect(this.rule, size, size, () => {
      sfx.bell(9, 0.22);
      void (async () => {
        if (m.level === 8) return ctx.say('forecast.rules.turn', { count: COUNT[2] });
        if (m.level === 9) return ctx.say('forecast.rules.turn3', { count: COUNT[3] });
        await ctx.say('forecast.rules.lake', { count: COUNT[m.days] });
        if (m.days === 3 && !this.dead) await ctx.say('forecast.rules.lake3', { count: COUNT[m.days] });
      })();
    });
    for (const k of m.clues) {
      const flap = isVane(k)
        ? flapArt('wind', size)
        : k === 'temp'
          ? flapArt(k, size)
          : lakePostcard(k, size);
      if (this.turning && isVane(k)) {
        const moons = vaneMoons(k === 'wind' ? 1 : k === 'turn' ? 2 : 3, size);
        moons.eventMode = 'none';
        flap.node.addChild(moons);
      }
      this.connect(flap.node, size, size, () => this.tapFlap(k));
      this.flaps[k] = flap;
    }
    this.cards.forEach(({ node }, i) =>
      this.connect(node, LAKE_CARD_W, this.cardH, () => {
        this.selected[Math.floor(i / WEATHERS.length)] = WEATHERS[i % WEATHERS.length];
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
      ...m.clues.map((k) => this.flaps[k].node),
      ...this.stamps,
      ...this.markers,
      ...this.cardNodes,
      this.checkBtn,
      ...this.turnMarks,
      this.glowRing,
      this.revealLayer,
    );
    this.resize(ctx.view);
  }

  get state() {
    return {
      level: this.model.level,
      case: { ...this.case },
      open: [...this.open],
      selected: [...this.selected],
      answer: this.answer,
      possible: [...this.model.possible(this.case, this.open)],
      misses: this.misses,
      hints: this.hints,
      busy: this.busy,
      glowOn: this.glowOn,
      glowTarget: this.glowOn ? this.nextGlow : null,
      finished: this.finished,
      stamps: Math.max(0, this.model.budget - this.open.length),
    };
  }

  /** Levels 8–9: a vane for each night. */
  private get turning() {
    return this.model.level >= 8;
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
    const lv = this.model.level;
    if (this.authored) {
      const welcome =
        lv === 9
          ? 'forecast.lake.turn3'
          : lv === 8
            ? 'forecast.lake.turn'
            : lv === 7
              ? 'forecast.lake3'
              : 'forecast.lake';
      await this.ctx.say(welcome, { count: COUNT[this.model.days] });
    }
    if (!this.dead) {
      void this.ctx.instruct(lv === 6 ? 'forecast.instruct.6' : 'forecast.instruct.7', {
        count: COUNT[this.model.budget],
      });
    }
  }

  private tapFlap(k: Clue) {
    if (this.open.includes(k)) {
      void this.sayClue(k);
    } else if (this.open.length >= this.model.budget) {
      void this.ctx.say('forecast.locked', { count: COUNT[this.model.budget] });
    } else {
      this.openWithFeedback(k);
    }
  }

  private sayClue(k: Clue) {
    const c = this.case;
    if (this.turning && isVane(k)) {
      const [near, far, outer] = this.model.upwind(c);
      if (k === 'wind')
        return this.ctx.say('forecast.wind.tonight', { side: c.wind, near: LAKE_ISLAND[near] });
      if (k === 'third') {
        const turns = this.open.includes('turn') && c.third !== c.turn;
        return this.ctx.say(turns ? 'forecast.wind.third.turns' : 'forecast.wind.third.holds', {
          side: c.third ?? c.wind,
          outer: LAKE_ISLAND[outer],
        });
      }
      const turns = this.open.includes('wind') && c.turn !== c.wind;
      return this.ctx.say(turns ? 'forecast.wind.turns' : 'forecast.wind.holds', {
        side: c.turn ?? c.wind,
        far: LAKE_ISLAND[far],
      });
    }
    if (k === 'turn' || k === 'third') throw new Error('Only levels 8 and 9 have a vane for each night');
    if (k === 'wind') {
      const [near, far, outer] = upwind3(c);
      if (this.model.days === 3) {
        return this.ctx.say('forecast.wind.lake3', {
          side: c.wind,
          near: LAKE_ISLAND[near],
          far: LAKE_ISLAND[far],
          outer: LAKE_ISLAND[outer],
        });
      }
      return this.ctx.say('forecast.wind.lake', {
        side: c.wind,
        near: LAKE_ISLAND[near],
        far: LAKE_ISLAND[far],
      });
    }
    if (k === 'temp') return this.ctx.say(c.temp === 'freezing' ? 'forecast.freezing' : 'forecast.warm');
    return this.ctx.say('forecast.postcard', { island: LAKE_ISLAND[k], sky: SKY_WORD[c[k]] });
  }

  private openWithFeedback(k: Clue, before = Promise.resolve()) {
    this.openFlap(k);
    sfx.brush();
    const said = before.then(() => (this.dead ? undefined : this.sayClue(k)));
    const putBack = this.glowOn ? (this.model.hint(this.case, this.open)?.close ?? []) : [];
    if (putBack.length) {
      this.closeFlaps(putBack);
      void said.then(() => (this.dead || this.busy ? undefined : this.explainPutBack(putBack)));
      return;
    }
    this.refresh();
    if (this.open.length !== this.model.budget) return;
    const pairs = this.model.possible(this.case, this.open);
    if (pairs.size === 1) {
      for (const other of this.model.clues) {
        if (this.open.includes(other)) continue;
        const bag = mailbagArt(this.flapSize);
        bag.label = 'mailbag';
        bag.eventMode = 'none';
        this.flaps[other].node.addChild(bag);
      }
    } else {
      void this.deadEnd(said, pairs);
    }
  }

  private openFlap(k: Clue) {
    this.open.push(k);
    const flap = this.flaps[k];
    flap.node.getChildByLabel('mailbag')?.destroy();
    flap.cover.visible = false;
    flap.picture.visible = false;
    const inside = isVane(k)
      ? vaneArt(this.case[k] ?? this.case.wind)
      : k === 'temp'
        ? clueInside(k, this.case.temp, this.flapSize * 0.9)
        : postcardSky(k, this.case[k], this.flapSize);
    flap.inside.addChild(inside);
  }

  private closeFlaps(clues: readonly Clue[]) {
    for (const k of clues) {
      const flap = this.flaps[k];
      flap.inside.removeChildren(1).forEach((child) => child.destroy({ children: true }));
      flap.cover.visible = true;
      flap.picture.visible = true;
    }
    this.open = this.open.filter((k) => !clues.includes(k));
    for (const k of this.model.clues) this.flaps[k].node.getChildByLabel('mailbag')?.destroy();
    this.showCrosses = false;
    this.refresh();
  }

  private async deadEnd(said: Promise<void>, pairs: ReadonlySet<string>) {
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
      [...pairs].some((pair) => pair.includes('rainy') && pairs.has(pair.replaceAll('rainy', 'snowy')));
    await Promise.all([
      this.ctx.say(onlyTemperature ? 'forecast.deadend.snow' : 'forecast.deadend', {
        count: COUNT[this.model.budget],
      }),
      this.ctx.tw.wait(1.1),
    ]);
    if (this.dead) return;
    this.closeFlaps(this.open);
    this.busy = false;
    this.maybeGlow();
  }

  private tapCheck() {
    const empty = this.selected.indexOf(null);
    if (empty >= 0) {
      void this.ctx.say('forecast.pick.both', { when: WHEN[empty] });
      return;
    }
    const pair = this.selected as Weather[];
    const verdict = this.model.check(this.case, this.open, pair);
    if (verdict.kind === 'right') {
      void this.reveal();
      return;
    }
    const key = `${pair.join('/')}|${this.model.clues.filter((k) => this.open.includes(k)).join(',')}`;
    if (verdict.kind === 'ruled-out' && !this.checks.has(key)) {
      this.misses++;
      sfx.boing();
    }
    this.checks.add(key);
    const explained = this.explain(verdict, pair);
    this.maybeGlow(explained);
  }

  private explain(v: Exclude<Verdict, { kind: 'right' }>, picked: readonly Weather[]) {
    const c = this.case;
    const three = this.model.days === 3;
    const [first, second, third] = picked;
    if (v.kind === 'not-yet') {
      if (v.settled.length === 0) {
        return this.ctx.say('forecast.notyet.3', { left: COUNT[this.model.budget - this.open.length] });
      }
      if (!three) return this.ctx.say('forecast.notyet.day', { when: WHEN[v.settled[0]] });
      return this.ctx.say('forecast.notyet.days', { when: v.settled.map((d) => WHEN[d]).join(' and ') });
    }
    const r = v.reason;
    if (r.kind === 'lake') {
      return three
        ? this.ctx.say('forecast.ruledout.lake3', { when: WHEN_SHORT[r.day], weather: picked[r.day] })
        : this.ctx.say('forecast.ruledout.lake', { weather: second });
    }
    if (r.kind === 'shared') {
      if (this.model.level === 8) return this.ctx.say('forecast.ruledout.thermo', { first, second });
      if (this.model.level === 9) {
        return this.ctx.say('forecast.ruledout.thermo3', { count: COUNT[3], first, second, third });
      }
      return three
        ? this.ctx.say('forecast.ruledout.all3', { count: 'three', first, second, third })
        : this.ctx.say('forecast.ruledout.both', { first, second });
    }
    if (r.by === 'temp') {
      return this.ctx.say(c.temp === 'freezing' ? 'forecast.ruledout.freezing' : 'forecast.ruledout.warm');
    }
    const when = WHEN[r.day];
    const weather = picked[r.day];
    // Levels 8–9 read each day from its own vane: tonight's for tomorrow, tomorrow night's for the day after, the
    // third night's for the third day.
    const vane = this.turning ? VANES[r.day] : 'wind';
    if (!this.open.includes(vane)) return this.ctx.say('forecast.ruledout.postcards', { when, weather });
    const island = this.model.upwind(c)[r.day];
    const words = { island: LAKE_ISLAND[island], sky: SKY_WORD[c[island]], weather };
    if (r.day === 0) return this.ctx.say('forecast.ruledout.near', words);
    return three
      ? this.ctx.say('forecast.ruledout.far3', { ...words, when: WHEN_SHORT[r.day] })
      : this.ctx.say('forecast.ruledout.far', words);
  }

  private maybeGlow(before = Promise.resolve()) {
    if (this.dead || this.busy || this.glowOn || this.misses < 2) return;
    this.hints++;
    this.glowOn = true;
    const hint = this.model.hint(this.case, this.open);
    if (hint?.close.length) this.closeFlaps(hint.close);
    this.refresh();
    void before.then(() => {
      if (!this.dead && !this.busy) {
        void this.ctx.say('forecast.glow.budget', { count: COUNT[this.model.budget] });
      }
    });
  }

  private explainPutBack(clues: readonly Clue[]) {
    const [first] = clues;
    if (first === undefined || isVane(first) || first === 'temp') {
      return Promise.resolve();
    }
    return clues.length === 1
      ? this.ctx.say('forecast.hint.restart.4', { island: LAKE_ISLAND[first] })
      : this.ctx.say('forecast.hint.restart.5', { count: COUNT[clues.length] });
  }

  askForHint() {
    if (this.dead || this.busy) return;
    const hint = this.model.hint(this.case, this.open);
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
        if (isVane(k)) return this.ctx.say('forecast.hint.wind');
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
    this.selected = this.days.map(() => null);
    this.closeFlaps(this.open);
  }

  private refresh() {
    this.turnMarks.forEach((mark, i) => {
      const [a, b] = [VANES[i], VANES[i + 1]];
      mark.visible =
        this.turning &&
        this.model.clues.includes(b) &&
        this.open.includes(a) &&
        this.open.includes(b) &&
        this.case[a] !== this.case[b];
    });
    this.stamps.forEach((stamp, i) => (stamp.alpha = i + this.open.length < this.model.budget ? 1 : 0.24));
    this.nextGlow = this.glowOn ? (this.model.hint(this.case, this.open)?.next ?? null) : null;
    this.paintCards();
  }

  private paintCards() {
    const pairs = this.model.possible(this.case, this.open);
    const crossed = this.showCrosses || (this.glowOn && pairs.size === 1);
    const left = this.days.map((day) => dayOf(pairs, day));
    this.cards.forEach((card, i) => {
      const day = Math.floor(i / WEATHERS.length);
      const weather = WEATHERS[i % WEATHERS.length];
      paintCard(card.back, LAKE_CARD_W, this.cardH, this.selected[day] === weather);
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
    const [near, far, outer] = this.model.upwind(this.case);
    const [first, second, third] = this.answer;
    const names = { near: LAKE_ISLAND[near], far: LAKE_ISLAND[far], first, second };
    const lv = this.model.level;
    await (lv === 7 || lv === 9
      ? this.ctx.say(lv === 9 ? 'forecast.right.9' : 'forecast.right.7', {
          ...names,
          outer: LAKE_ISLAND[outer],
          third,
        })
      : this.ctx.say(lv === 8 ? 'forecast.right.8' : 'forecast.right.6', names));
    if (this.dead) return;
    for (const k of this.model.clues) if (!this.open.includes(k)) this.openFlap(k);
    void this.ctx.say('forecast.reveal.6', { count: COUNT[this.model.days] });
    for (const day of this.days) {
      await this.showDay(day);
      if (this.dead) return;
    }
    if (!saidReal && !this.ctx.demo) {
      saidReal = true;
      await this.ctx.say('forecast.real');
    }
    this.endReveal();
  }

  private flight: { day: number; progress: number } | null = null;

  private async showDay(day: number) {
    this.flight = null;
    this.sky?.destroy();
    this.sky = null;
    this.night.alpha = 0;
    this.night.visible = true;
    await this.ctx.tw.to(this.night, { alpha: 1 }, { duration: 0.5, ease: ease.inOutSine });
    if (this.dead) return;
    if (this.turning) {
      // Each night's vane swings before its sky sets off.
      const vane = this.flaps[VANES[day]].node;
      vane.rotation = 0.14;
      void this.ctx.tw.to(vane, { rotation: 0 }, { duration: 0.6, ease: ease.outElastic });
    }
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
    const island = this.model.upwind(this.case)[day];
    const start = this.layout.islands[island];
    const end = this.layout.town;
    const startSky = this.case[island];
    let value: Sky | Weather = startSky;
    if (progress >= 0.78) value = this.answer[day];
    else if (day >= 1 && progress >= 0.36) value = wetter(startSky);
    if (value !== this.skyValue || !this.sky?.parent) {
      this.sky?.destroy();
      this.sky = weatherArt(value, 100);
      this.skyValue = value;
      this.revealPicture.addChild(this.sky);
      if (value === 'snowy') sfx.bell(12, 0.15);
      if (value === 'rainy' || value === 'rain') sfx.pluck(2, 0.08);
    }
    // The third day's sky walks its sandbar to the far island on its own side first, then crosses the lake like the
    // far sky (at level 9 the third night's wind can blow from the other side than tomorrow night's).
    const far = this.layout.islands[island === 'outerWest' ? 'farWest' : 'farEast'];
    const bar = day === 2 ? 0.3 : 0;
    const [from, to, t] =
      progress < bar
        ? [start, far, progress / bar]
        : day === 2
          ? [far, end, (progress - bar) / (1 - bar)]
          : [start, end, progress];
    this.sky.position.set(
      from.x + (to.x - from.x) * t,
      from.y - 60 + (to.y - from.y + (to === end ? 2 : 0)) * t,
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
    const l = (this.layout = lakeLayout(view, this.model.days, this.turning));
    this.backdrop.clear().rect(0, 0, view.w, view.h).fill(swatch.blue.light);
    this.scenery.removeChildren().forEach((child) => child.destroy({ children: true }));
    this.scenery.addChild(lakeScene(l, this.model.days));
    position(this.rule, l.rule);
    for (const k of this.model.clues) position(this.flaps[k].node, l.flaps[k]);
    this.cardNodes.forEach((node, i) => position(node, l.cards[i]));
    this.markers.forEach((node, i) => position(node, l.markers[i]));
    position(this.checkBtn, l.check);
    if (this.turning) {
      // Between two neighbouring vanes, on their bottom edge.
      this.turnMarks.forEach((mark, i) => {
        const a = l.flaps[VANES[i]];
        const b = l.flaps[VANES[i + 1]];
        if (b) mark.position.set((a.x + b.x) / 2, a.y + a.h / 2);
      });
    }
    if (this.model.days === 2) {
      // Centred under the thermometer: four stamps at level 6, five at level 8.
      const first = l.flaps.temp.x - 11 * (this.stamps.length - 1) - 1;
      this.stamps.forEach((stamp, i) => stamp.position.set(first + 22 * i, l.flaps.temp.y + 41));
    } else {
      // Centred under the thermometer: five stamps at level 7, seven (closer) at level 9.
      const { x, y, h } = l.flaps.temp;
      const n = this.stamps.length;
      const step = n > 5 ? 13 : 17;
      this.stamps.forEach((stamp, i) => stamp.position.set(x + (i - (n - 1) / 2) * step, y + h / 2 - 12));
    }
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
      : this.days.map((day) => this.layout.cards[day * WEATHERS.length + WEATHERS.indexOf(this.answer[day])]);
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
    if (this.model.possible(this.case, this.open).size > 1) {
      const next = this.model
        .order(this.case)
        .slice(0, this.model.budget)
        .find((k) => !this.open.includes(k));
      if (next) return { tap: { on: this.flaps[next].node }, pause: 0.7 };
    }
    for (const day of this.days) {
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
      ...this.model.clues.map((k) => this.flaps[k].node),
    ]) {
      this.ctx.tw.kill(node.scale);
      this.ctx.tw.kill(node);
    }
    if (this.flight) this.ctx.tw.kill(this.flight);
    this.ctx.tw.kill(this.night);
  }
}
