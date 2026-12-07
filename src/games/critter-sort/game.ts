import { KIND_WORDS } from '../../learning/sorting/rules';
import { ruleIcon } from '../../art/sort-rule-icon';
import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { hatArt, scarfArt } from '../../art/props';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { PlantNode, PETAL_COLORS, drawPlant } from '../../art/sort-plants';
import { STRIPE_COLORS, STRIPE_W, THING_LIFT, ThingNode } from '../../art/sort-things';
import { GalaxyNode } from '../../art/galaxies';
import {
  COUNT_PARTS,
  CRITTER_LESSONS,
  SORT_LESSONS,
  makePlantRound,
  makeThingRound,
  makeGalaxyRound,
  makeWhichRound,
  makeSeedRound,
  seedAnswer,
  separates,
  whichAnswer,
  WHICH_SORTED,
  accepts,
  roundMode,
  undecided,
  countParts,
  countSpot,
  morePart,
  type CountPart,
  exampleIndices,
  HOOP_R,
  hasNeitherMat,
  hintFor,
  MAT_RX,
  MAT_RY,
  makePickRound,
  makeRound,
  nextToSort,
  offerKey,
  overlaps,
  pickOrder,
  sortPlaceAt,
  placeOf,
  planFor,
  ruleToTap,
  spotFor,
  type Place,
  type SortPlan,
  type SortRound,
} from './logic';
import {
  GALAXY_SHOWS,
  galaxyValue,
  isGalaxyRule,
  HAVE_WORDS,
  THING_WORDS,
  fits,
  RULE_WORDS,
  type MatterRule,
  type PlantRule,
  type Rule,
  type SortCritter,
  type Leaves,
  type Petals,
} from '../../learning/sorting/rules';
import {
  CARD_H,
  CARD_W,
  CRITTER_HIT,
  CRITTER_SCALE,
  GALAXY_HIT,
  PLANT_HIT,
  THING_HIT,
  packetBox,
  sortLayout,
} from './layout';

/** A chosen Pick the signs tile at this scale covers its 104 x 92 board and keeps a 118 x 102 touch area. */
const BOARD_SCALE = 0.8;

interface Sorter {
  c: SortCritter;
  node: Critter | PlantNode | ThingNode | GalaxyNode;
  drag?: DragHandle;
  placed: Place | null;
  home: { x: number; y: number };
}

class CritterSort implements Game {
  readonly plan: SortPlan;
  round!: SortRound;
  readonly sorters: Sorter[] = [];
  readonly options: { rule: Rule; node: Container }[] = [];
  index = -1;
  pass = 0;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  counting = false;
  readonly counted = new Map<Sorter, number>();
  readonly comparisons: { place: CountPart; node: Container }[] = [];
  private readonly badges = new Container();
  private comparisonHint = false;
  /** Pick the signs: choosing until both boards hold a sign, then sorting by them. */
  phase: 'choose' | 'sort' = 'sort';
  /** The signs on the left and right boards, in board order (Pick the signs). */
  readonly chosen: (Rule | null)[] = [null, null];
  private offer?: string;
  private botPick: [Rule, Rule] | null = null;
  /** Set by the first drop on a part of the diagram: from then on her signs stay. */
  locked = false;
  private choosingSaid = -Infinity;
  /** Which Example?: the waiting critters already tapped that both signs treat alike (each counts one miss once). */
  private readonly tappedAlike = new Set<Sorter>();
  /** Which Example?: the telling critter has been tapped and the true sign stands alone. */
  private revealed = false;
  /** Whose seeds?: the board has turned to the two look-alikes' cards and their seed packets. */
  packetCheck = false;
  /** Whose seeds?: one card per look-alike (`i` indexes the sorters), its plant above its opened packet. */
  readonly cards: { i: number; node: Container; packet: Container }[] = [];
  /** Whose seeds?: the packet glowing while its source is spoken, and whether the two-miss hint glows the answer. */
  private packetLit: number | null = null;
  private packetHint = false;
  private readonly prompt = new Container();

  private readonly backdrop: Backdrop;
  private readonly hoops = new Graphics();
  /** Material Match's peek board: stripes behind the loose things and inside the hoop. */
  private readonly stripes = new Graphics();
  private readonly mat = new Graphics();
  private readonly signs = new Container();
  private readonly bigPlant = new Container();
  private readonly glow = new Graphics();
  private view: View;
  private layout!: ReturnType<typeof sortLayout>;
  private wrongs = 0;
  private hinting: Sorter | null = null;
  private clock = 0;
  /**
   * The pet's lesson at levels 6 and 2 (`CRITTER_LESSONS`): `played` once it has opened the level, `on` while it plays,
   * and `hers`, the critter the pet waits for her to place (with the quiet time before it and its place glow).
   */
  readonly lesson: {
    played: boolean;
    on: boolean;
    hers: { s: Sorter; done: () => void } | null;
    idle: number;
  } = { played: false, on: false, hers: null, idle: 0 };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.3,
        clouds: 2,
        sun: false,
        seed: 44,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.hoops.eventMode = 'none';
    this.stripes.eventMode = 'none';
    this.mat.eventMode = 'none';
    this.badges.eventMode = 'none';
    this.signs.eventMode = 'none';
    this.bigPlant.eventMode = 'none';
    ctx.stage.addChild(
      this.backdrop,
      this.hoops,
      this.stripes,
      this.mat,
      this.signs,
      this.bigPlant,
      this.glow,
      this.badges,
    );
    this.prompt.eventMode = 'none';
  }

  start() {
    if (this.lessonLevel && this.ctx.lesson && !this.lesson.played) return void this.playLesson();
    void this.next();
  }

  private get lessonLevel(): (typeof CRITTER_LESSONS)[number] | null {
    return (CRITTER_LESSONS as readonly number[]).includes(this.ctx.level)
      ? (this.ctx.level as (typeof CRITTER_LESSONS)[number])
      : null;
  }

  // ----- levels 6 and 2: the pet's lesson -----

  /** The pause sheet's "Show me how": the lesson plays now and the round is dealt afresh after it (counts kept). */
  showLesson() {
    if (this.finished || this.lesson.on || this.busy || !this.lessonLevel) return;
    if (this.sorters.some((s) => s.drag?.dragging)) return;
    this.index--;
    void this.playLesson();
  }

  private async playLesson() {
    await this.teach();
    if (!this.finished) void this.next();
  }

  /**
   * The pet steps forward and sorts critters of its own on the real hoops, checking each one against the sign out loud
   * ("Is the duck wearing a hat? Yes! In the hoop."); the last critter is hers. Level 6 (`guided`): one sign, one hoop,
   * and she asks the pet's question about the cat. Level 2: two signs and the leaf mat; `guided` (pre-K) hands her the
   * dog, `explain` (school) first names the strategy (ask both questions; neither means the leaf mat) and stops before the
   * last answer so she finishes it. A wrong place is explained and never counted.
   */
  private async teach() {
    const level = this.lessonLevel!;
    const lesson = this.lesson;
    lesson.on = true;
    lesson.played = true;
    const data = SORT_LESSONS[level];
    await this.next({ rules: [...data.rules], critters: data.critters.map((c) => ({ ...c })) });
    await this.ctx.teach?.(true);
    if (this.finished) return;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const [a, b] = this.round.rules.map((r) => RULE_WORDS[r]);
    const two = this.round.rules.length > 1;
    if (two) await this.ctx.say(explain ? 'sortlesson.think-two' : 'sortlesson.sign-two', { a, b });
    else await this.ctx.say('sortlesson.sign-one', { a });
    const pets = this.sorters.slice(0, -1);
    for (const s of pets) {
      const place = placeOf(s.c, this.round.rules);
      const who = KIND_WORDS[s.c.kind];
      if (two)
        await this.ctx.say(
          place === 'left'
            ? 'sortlesson.left'
            : place === 'right'
              ? 'sortlesson.right'
              : 'sortlesson.neither',
          { who, a, b },
        );
      else await this.ctx.say(place === 'out' ? 'sortlesson.out' : 'sortlesson.in', { who, rule: a });
      await this.petPlace(s, place);
    }
    const hers = this.sorters[this.sorters.length - 1];
    const who = KIND_WORDS[hers.c.kind];
    void this.ctx.instruct(
      two ? (explain ? 'sortlesson.finish-two' : 'sortlesson.your-two') : 'sortlesson.your-one',
      { who, a, b, rule: a },
    );
    await new Promise<void>((done) => {
      lesson.idle = 0;
      lesson.hers = { s: hers, done };
    });
    if (this.finished) return;
    this.hinting = null;
    this.ctx.pet.cheer();
    await this.ctx.say('sortlesson.yes');
    await this.ctx.say('sortlesson.you');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** The pet carries a critter to its place, or, in a one-hoop lesson, shakes its head over one that stays out. */
  private async petPlace(s: Sorter, place: Place) {
    if (place === 'out' && !hasNeitherMat(this.mode)) {
      s.node.setMood('surprised', 0.8);
      await this.ctx.tw.to(s.node, { rotation: 0.12 }, { duration: 0.12 });
      await this.ctx.tw.to(s.node, { rotation: -0.12 }, { duration: 0.18 });
      await this.ctx.tw.to(s.node, { rotation: 0 }, { duration: 0.12 });
      return;
    }
    const k = this.sorters.filter((x) => x.placed === place).length;
    const to = this.spotFor(place, k);
    sfx.tick();
    await this.ctx.tw.to(s.node, { x: to.x, y: to.y }, { duration: 0.6 });
    s.placed = place;
    if (s.drag) s.drag.enabled = false;
    sfx.pop(6 + this.sorters.filter((x) => x.placed).length);
    s.node.cheer();
    this.resize(this.view);
  }

  /** Her critter in the lesson: its right place keeps it; anywhere else it is explained and goes back, never counted. */
  private lessonDrop(s: Sorter, x: number, y: number): boolean {
    const hers = this.lesson.hers;
    if (!hers || hers.s !== s) return false;
    const at = sortPlaceAt(this.layout.centers, this.mode, x, y);
    if (at === null) return false;
    this.lesson.idle = 0;
    const right = placeOf(s.c, this.round.rules);
    if (at !== right) {
      sfx.boing();
      s.node.setMood('surprised', 1);
      this.hinting = s;
      void this.explain(s, at);
      return false;
    }
    s.placed = at;
    if (s.drag) s.drag.enabled = false;
    sfx.pop(9);
    s.node.cheer();
    this.resize(this.view);
    this.lesson.hers = null;
    hers.done();
    return true;
  }

  /** A quiet board while the pet waits for her: her critter and its place glow and it asks again. Never counted. */
  private nudgeLesson(dt: number) {
    const hers = this.lesson.hers;
    if (!hers || hers.s.drag?.dragging) return;
    this.lesson.idle += dt;
    if (this.lesson.idle < 7) return;
    this.lesson.idle = 0;
    this.hinting = hers.s;
    void this.ctx.say('sortlesson.nudge');
  }

  /** The mode this round plays: Galaxy shapes sorts first, then guesses (`roundMode`). */
  private get mode() {
    return roundMode(this.plan, Math.max(0, this.index));
  }

  private get ruleMode(): boolean | 'butnot' {
    return this.mode === 'butnot' ? 'butnot' : this.mode === 'not';
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (!this.round) return;
    const loose = this.sorters.filter((s) => !s.placed);
    // Which Example?'s waiting critters keep their places on the grass when the telling one leaves.
    const homes = this.mode === 'which' ? this.sorters.slice(WHICH_SORTED) : loose;
    const outside = this.sorters.filter((s) => s.placed === 'out').length;
    const layout = (this.layout = sortLayout(
      v,
      this.mode,
      this.mode === 'butnot' ? 1 : this.mode === 'pick' ? 2 : this.round.rules.length,
      homes.length,
      outside,
    ));
    const g = this.hoops.clear();
    if (this.packetCheck) return this.layoutPackets(v);
    const colors = [swatch.orange, swatch.teal];
    this.layout.centers.forEach((c, i) =>
      g
        .circle(c.x, c.y, HOOP_R)
        .fill({ color: colors[i].light, alpha: 0.45 })
        .stroke({ width: 10, color: colors[i].fill }),
    );
    this.drawStripes(loose.length);
    this.mat.clear();
    if (hasNeitherMat(this.mode)) {
      const p = layout.mat;
      this.mat
        .ellipse(p.x, p.y, MAT_RX, MAT_RY)
        .fill(swatch.green.light)
        .stroke({ width: 5, color: swatch.green.line });
      for (const dx of [-125, -75, -25, 25, 75, 125]) {
        this.mat.ellipse(p.x + dx, p.y, 30, 46).fill({ color: swatch.green.fill, alpha: 0.6 });
        this.mat
          .moveTo(p.x + dx, p.y + 35)
          .lineTo(p.x + dx, p.y - 35)
          .stroke({ width: 3, color: swatch.green.line, alpha: 0.6 });
      }
    }
    this.signs.removeChildren().forEach((c) => c.destroy({ children: true }));
    // The sign layer survives resize, including when the rule is flipping.
    this.signs.pivot.x = this.signs.x = this.layout.centers[0].x;
    layout.signs.forEach((point, i) => {
      const sign = new Container();
      sign.addChild(
        new Graphics()
          .roundRect(-52, -46, 104, 92, 20)
          .fill(0xffffff)
          .stroke({ width: 6, color: colors[i].fill }),
      );
      if (this.mode === 'guess') sign.addChild(label('?', 64, ink));
      else if (this.mode === 'which') {
        // Two candidate signs on one wide board until the telling critter shows which one runs the hoop.
        if (!this.revealed) {
          sign.children[0].destroy();
          sign.addChild(
            new Graphics()
              .roundRect(-112, -46, 224, 92, 20)
              .fill(0xffffff)
              .stroke({ width: 6, color: colors[i].fill }),
          );
          this.round.options!.forEach((rule, k) => {
            const icon = ruleIcon(rule);
            icon.x = k ? 62 : -62;
            sign.addChild(icon);
          });
          sign.addChild(label('or', 26, ink));
        } else sign.addChild(ruleIcon(this.round.rules[0]));
      } else if (this.mode === 'pick') {
        // A blank board: the sign she picks sits on it as its own tappable tile.
      } else {
        sign.addChild(ruleIcon(this.round.rules[i]));
        if (this.mode === 'not')
          sign.addChild(
            new Graphics()
              .moveTo(-38, -34)
              .lineTo(38, 34)
              .stroke({ width: 9, color: swatch.red.fill, cap: 'round' }),
          );
      }
      if (this.mode === 'butnot') {
        // A single paired sign belongs to the single hoop; the second picture means exclusion.
        sign.children[0].destroy();
        sign.addChildAt(
          new Graphics()
            .roundRect(-112, -46, 224, 92, 20)
            .fill(0xffffff)
            .stroke({ width: 6, color: colors[i].fill }),
          0,
        );
        sign.children[1].x = -58;
        const excluded = ruleIcon(this.round.rules[1]);
        excluded.x = 58;
        sign.addChild(
          excluded,
          new Graphics()
            .moveTo(20, -34)
            .lineTo(96, 34)
            .stroke({ width: 9, color: swatch.red.fill, cap: 'round' }),
        );
      }
      sign.position.copyFrom(point);
      this.signs.addChild(sign);
    });
    this.bigPlant.position.copyFrom(layout.parent);
    loose.forEach((s) => {
      s.home = layout.loose[homes.indexOf(s)];
      if (s.drag) s.drag.home = s.home;
      if (!s.drag?.dragging) {
        this.ctx.tw.kill(s.node);
        s.node.position.copyFrom(s.home);
        // A killed wiggle would leave a waiting critter tilted.
        if (this.mode === 'which') s.node.rotation = 0;
      }
    });
    const placedCounts: Record<Place, number> = { left: 0, right: 0, both: 0, out: 0 };
    for (const s of this.sorters) {
      if (!s.placed) continue;
      const k = placedCounts[s.placed]++;
      if (s.placed === 'out' && !hasNeitherMat(this.mode)) {
        s.node.position.copyFrom(layout.outside[k]);
      } else {
        const p = this.counting
          ? countSpot(this.layout.centers, s.placed as CountPart, k, this.totals()[s.placed as CountPart])
          : this.spotFor(s.placed, k);
        s.node.position.set(p.x, p.y);
      }
    }
    if (this.counting) {
      this.comparisons.forEach((o, i) => o.node.position.copyFrom(layout.compares[i]));
      this.drawBadges();
    }
    if (this.mode === 'pick') this.options.forEach((o, i) => this.placeSign(o, i));
    else this.options.forEach((o, i) => o.node.position.copyFrom(layout.guesses[i]));
  }

  /** A Pick the signs tile sits on its board once chosen, or in its tray place across the empty hoops. */
  private placeSign(o: { rule: Rule; node: Container }, i: number, glide = false) {
    const slot = this.chosen.indexOf(o.rule);
    const to = slot >= 0 ? this.layout.signs[slot] : this.layout.picks[i];
    const scale = slot >= 0 ? BOARD_SCALE : 1;
    this.ctx.tw.kill(o.node);
    this.ctx.tw.kill(o.node.scale);
    if (!glide) {
      o.node.position.copyFrom(to);
      o.node.scale.set(scale);
      return;
    }
    void this.ctx.tw.to(o.node, { x: to.x, y: to.y }, { duration: 0.22 });
    void this.ctx.tw.to(o.node.scale, { x: scale, y: scale }, { duration: 0.22 });
  }

  /** Tap an offered sign onto the next empty board, or tap a board's sign to take it back before sorting starts. */
  private pickSign(rule: Rule) {
    if (this.busy || this.finished || this.mode !== 'pick') return;
    // The signs lock at the first drop.
    if (this.locked) return;
    const index = this.index;
    sfx.tick();
    const slot = this.chosen.indexOf(rule);
    if (slot >= 0) {
      this.chosen[slot] = null;
      if (this.phase === 'sort') {
        this.phase = 'choose';
        this.round.rules = [];
        for (const s of this.sorters) if (s.drag) s.drag.enabled = false;
        // Bring back only the faded tile; a chosen tile may still be gliding to its board.
        for (const o of this.options) {
          if (this.chosen.includes(o.rule) || o.rule === rule) continue;
          this.ctx.tw.kill(o.node);
          o.node.visible = true;
          o.node.alpha = 1;
          o.node.eventMode = 'static';
        }
      }
      this.options.forEach((o, i) => o.rule === rule && this.placeSign(o, i, true));
      return;
    }
    const free = this.chosen.indexOf(null);
    if (free < 0) return;
    this.chosen[free] = rule;
    this.options.forEach((o, i) => o.rule === rule && this.placeSign(o, i, true));
    if (this.chosen.includes(null)) return;
    this.phase = 'sort';
    this.round.rules = [...(this.chosen as Rule[])];
    this.hinting = null;
    this.wrongs = 0;
    for (const o of this.options) {
      if (this.chosen.includes(o.rule)) continue;
      o.node.eventMode = 'none';
      void this.ctx.tw.to(o.node, { alpha: 0 }, { duration: 0.25 }).then(() => {
        if (this.index === index && !this.chosen.includes(o.rule)) o.node.visible = false;
      });
    }
    for (const s of this.sorters) if (s.drag) s.drag.enabled = true;
    void this.instruct();
  }

  update(dt: number) {
    this.clock += dt;
    for (const s of this.sorters) if (s.node instanceof ThingNode) s.node.carried = !!s.drag?.dragging;
    const g = this.glow.clear();
    if (this.counting && this.comparisonHint && !this.busy) {
      const right = this.comparisons.find((o) => o.place === morePart(this.totals()))!;
      g.roundRect(right.node.x - 80, right.node.y - 60, 160, 120, 24).stroke({
        width: 6 + 2 * Math.sin(this.clock * 5),
        color: swatch.yellow.fill,
      });
    }
    this.nudgeLesson(dt);
    if (this.packetCheck) {
      const pulse = 6 + 2 * Math.sin(this.clock * 5);
      for (const card of this.cards) {
        const lit = this.packetLit === card.i || (this.packetHint && card.i === seedAnswer(this.round));
        if (!lit) continue;
        const k = card.node.scale.x;
        const p = { x: card.node.x, y: card.node.y + card.packet.y * k };
        g.roundRect(p.x - 102 * k, p.y - 108 * k, 204 * k, 202 * k, 20).stroke({
          width: pulse,
          color: swatch.yellow.fill,
        });
        if (this.packetHint && card.i === seedAnswer(this.round))
          g.roundRect(
            card.node.x - (CARD_W / 2 + 8) * k,
            card.node.y - (CARD_H / 2 + 8) * k,
            (CARD_W + 16) * k,
            (CARD_H + 16) * k,
            30,
          ).stroke({ width: pulse, color: swatch.yellow.fill });
      }
      return;
    }
    if (!this.hinting || (this.busy && !this.lesson.hers)) return;
    const pulse = 6 + 2 * Math.sin(this.clock * 5);
    // Which Example? glows only the telling critter: its place would give the hoop's rule away.
    if (this.mode !== 'which') {
      const target = this.spotFor(placeOf(this.hinting.c, this.round.rules, this.ruleMode));
      g.circle(target.x, target.y - 50, 60).stroke({ width: pulse, color: swatch.yellow.fill });
    }
    g.circle(this.hinting.node.x, this.hinting.node.y - 50, 70).stroke({
      width: pulse,
      color: swatch.yellow.fill,
    });
  }

  /** The ghost finger carries critters to hoops and the leaf mat, or taps the picture of the rule. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.round) return null;
    if (this.counting) {
      const next = this.sorters.find((s) => !this.counted.has(s));
      if (next) return { tap: { on: next.node, y: -120 } };
      const right = this.comparisons.find((o) => o.place === morePart(this.totals()));
      return right ? { tap: { on: right.node } } : null;
    }
    if (this.packetCheck) {
      const card = this.cards.find((c) => c.i === seedAnswer(this.round));
      return card ? { tap: { on: card.node } } : null;
    }
    if (this.mode === 'which') {
      const answer = this.sorters[whichAnswer(this.round)];
      return answer && !answer.placed ? { tap: { on: answer.node, y: CRITTER_HIT.y / CRITTER_SCALE } } : null;
    }
    if (this.mode === 'guess') {
      const option = this.options.find((o) => o.rule === ruleToTap(this.round));
      return option ? { tap: { on: option.node } } : null;
    }
    if (this.phase === 'choose') {
      const want = this.botPick?.find((r) => !this.chosen.includes(r));
      const option = this.options.find((o) => o.rule === want);
      return option ? { tap: { on: option.node } } : null;
    }
    const next = nextToSort(
      this.sorters.filter((s) => !s.drag?.dragging && !s.node.destroyed),
      this.round.rules,
      this.ruleMode,
      hasNeitherMat(this.mode),
    );
    if (!next?.who.drag) return null;
    const spot = this.spotFor(next.place, 1);
    return {
      drag: {
        on: next.who.node,
        y: next.who.c.galaxy
          ? GALAXY_HIT.y
          : next.who.c.thing
            ? THING_HIT.y
            : next.who.c.plant
              ? PLANT_HIT.y
              : CRITTER_HIT.y / CRITTER_SCALE,
      },
      to: { on: this.ctx.stage, x: spot.x, y: spot.y },
    };
  }

  destroy() {
    for (const s of this.sorters) s.drag?.destroy();
    this.clearPackets();
  }

  /** Picking a thing up is its test: it squashes or knocks (or, neither soft nor hard, wobbles) with its sound. */
  private test(node: ThingNode) {
    node.press();
    if (node.props.firm === 'soft') sfx.squish();
    else if (node.props.firm === 'hard') sfx.knock();
    else sfx.wave(false);
  }

  /**
   * Material Match's peek board: bold stripes along each row of loose things and across the hoop, so a see-through
   * thing shows them wherever it waits.
   */
  private drawStripes(loose: number) {
    const g = this.stripes.clear();
    if (this.plan.cast !== 'things') return;
    const band = (left: number, right: number, top: number, bottom: number) => {
      for (let x = left, i = 0; x < right; x += STRIPE_W, i++)
        g.rect(x, top, Math.min(STRIPE_W, right - x), bottom - top).fill({
          color: STRIPE_COLORS[i % 2],
          alpha: 0.75,
        });
    };
    // Each row of loose things gets its own band, ending a stripe past its outer things (clear of the corner buttons).
    const homes = this.layout.loose.slice(0, loose);
    for (const y of new Set(homes.map((p) => p.y))) {
      const xs = homes.filter((p) => p.y === y).map((p) => p.x);
      band(Math.min(...xs) - 72, Math.max(...xs) + 72, y - THING_LIFT - 58, y - THING_LIFT + 58);
    }
    // Inside the hoop: vertical stripes cut to the circle.
    const c = this.layout.centers[0];
    const r = HOOP_R - 8;
    for (let x = c.x - r, i = 0; x < c.x + r; x += STRIPE_W, i++) {
      const x1 = Math.min(x + STRIPE_W, c.x + r);
      const half = (px: number) => Math.sqrt(Math.max(0, r * r - (px - c.x) ** 2));
      const pts: number[] = [];
      for (let k = 0; k <= 4; k++) {
        const px = x + ((x1 - x) * k) / 4;
        pts.push(px, c.y - half(px));
      }
      for (let k = 4; k >= 0; k--) {
        const px = x + ((x1 - x) * k) / 4;
        pts.push(px, c.y + half(px));
      }
      g.poly(pts).fill({ color: STRIPE_COLORS[i % 2], alpha: 0.6 });
    }
  }

  private spotFor(place: Place, k = 0) {
    return spotFor(this.layout.centers, this.mode, place, k);
  }

  private async next(lessonRound?: SortRound) {
    this.busy = true;
    if (!lessonRound) this.index++;
    this.wrongs = 0;
    this.hinting = null;
    this.counting = false;
    this.counted.clear();
    this.comparisonHint = false;
    this.badges.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const o of this.comparisons.splice(0)) o.node.destroy({ children: true });
    this.clearPackets();
    if (!lessonRound && this.index >= this.plan.rounds) return void this.finale();
    for (const s of this.sorters.splice(0)) {
      s.drag?.destroy();
      this.ctx.untrack(s.node);
      s.node.destroy({ children: true });
    }
    for (const o of this.options.splice(0)) o.node.destroy({ children: true });
    this.phase = 'sort';
    this.chosen.fill(null);
    this.botPick = null;
    this.locked = false;
    this.tappedAlike.clear();
    this.revealed = false;
    this.signs.scale.x = 1;
    if (lessonRound) this.round = lessonRound;
    else if (this.plan.seeds) this.round = makeSeedRound(this.ctx.rng, this.index);
    else if (this.mode === 'which') {
      this.round = makeWhichRound(this.ctx.rng, this.offer);
      this.offer = offerKey(this.round.options!);
    } else if (this.mode === 'pick') {
      this.round = makePickRound(this.plan, this.ctx.rng, this.offer);
      this.offer = offerKey(this.round.options!);
      this.phase = 'choose';
      // Its own seeded stream, so the ghost finger's choice never shifts the game's dealing.
      this.botPick = pickOrder(this.round, new Rng(1000 + this.index));
    } else
      this.round =
        this.plan.cast === 'galaxies'
          ? makeGalaxyRound(this.plan, this.ctx.rng, this.index, this.round?.rules.join())
          : this.plan.cast === 'things'
            ? makeThingRound(this.plan, this.ctx.rng, this.ctx.band, this.round?.rules.join())
            : this.plan.cast === 'plants'
              ? makePlantRound(this.plan, this.ctx.rng, this.round?.rules.join())
              : makeRound(this.plan, this.ctx.rng, this.round?.rules.join());
    this.bigPlant.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.round.parent) {
      const { parent, petalColor } = this.round;
      const big = drawPlant(new Graphics(), {
        ...parent,
        petalColor: PETAL_COLORS[petalColor!],
        pot: 5,
        big: true,
      });
      big.scale.set(overlaps(this.mode) ? 0.95 : 1.15);
      this.bigPlant.addChild(big);
    }
    for (const [i, c] of this.round.critters.entries()) {
      const node = c.galaxy
        ? new GalaxyNode(c.galaxy)
        : c.thing
          ? new ThingNode(c.thing.kind)
          : c.plant
            ? new PlantNode({ ...c.plant, petalColor: PETAL_COLORS[this.round.petalColor!] })
            : new Critter(CRITTERS[c.kind]);
      if (c.galaxy) node.hitArea = new Circle(0, GALAXY_HIT.y, GALAXY_HIT.radius);
      else if (c.thing) node.hitArea = new Circle(0, THING_HIT.y, THING_HIT.radius);
      else if (c.plant) node.hitArea = new Circle(0, PLANT_HIT.y, PLANT_HIT.radius);
      else {
        node.scale.set(CRITTER_SCALE);
        if (c.hat) (node as Critter).attach(hatArt());
        if (c.scarf) (node as Critter).attach(scarfArt());
        node.hitArea = new Circle(0, CRITTER_HIT.y / CRITTER_SCALE, CRITTER_HIT.radius / CRITTER_SCALE);
      }
      this.ctx.track(node);
      this.ctx.stage.addChild(node);
      const s: Sorter = { c, node, placed: null, home: { x: 0, y: 0 } };
      if (this.mode === 'which') {
        // The sorted three are the evidence; the waiting three are tapped, never dragged.
        if (i < WHICH_SORTED) {
          node.eventMode = 'none';
          s.placed = this.round.placed![i];
        } else onTap(node, () => void this.tell(s), { cooldown: 350 });
      } else if (this.mode === 'guess' || (this.plan.newcomer && i !== this.round.newcomer)) {
        // The sorted diagram is a reference, leaving only the newcomer movable.
        node.eventMode = 'none';
        s.placed = this.round.placed?.[i] ?? placeOf(c, this.round.rules);
      } else {
        s.drag = draggable(node, this.ctx.tw, {
          onPick: () => (node instanceof ThingNode ? this.test(node) : sfx.tick()),
          onDrop: (x, y) => this.drop(s, x, y),
        });
        if (this.phase === 'choose') {
          // Critters wait while she chooses; touching one repeats the choosing line.
          s.drag.enabled = false;
          node.on('pointerdown', () => {
            if (this.phase !== 'choose' || this.busy || this.finished) return;
            // A drumming finger hears the choosing line once, not restarted on every touch.
            if (this.clock - this.choosingSaid < 3) return;
            this.choosingSaid = this.clock;
            void this.instruct();
          });
        }
      }
      this.sorters.push(s);
    }
    // A worked example: one critter already sits in its place in each hoop (the middle when they overlap).
    const examples = (lessonRound ? [] : exampleIndices(this.plan, this.round, this.index)).map(
      (i) => this.sorters[i],
    );
    for (const done of examples) {
      done.placed = placeOf(done.c, this.round.rules, this.ruleMode);
      if (done.drag) done.drag.enabled = false;
    }
    if (this.mode === 'guess' || this.mode === 'pick') {
      for (const rule of this.round.options!) {
        const node = new Container();
        node.addChild(
          new Graphics()
            .roundRect(-70, -60, 140, 120, 24)
            .fill(0xffffff)
            .stroke({ width: 6, color: wood.line }),
          ruleIcon(rule),
        );
        node.hitArea = new Rectangle(-74, -64, 148, 128);
        onTap(node, () => (this.mode === 'pick' ? this.pickSign(rule) : void this.guess(rule)), {
          cooldown: 350,
        });
        this.options.push({ rule, node });
        this.ctx.stage.addChild(node);
      }
    }
    this.resize(this.view);
    if (lessonRound) return;
    this.busy = false;
    const index = this.index;
    await this.instruct();
    // Name the example only while its round is still on the board.
    if (this.index !== index || this.finished) return;
    if (this.plan.cast === 'things') {
      const rule = this.round.rules[0] as MatterRule;
      const thing = examples[0]?.c.thing;
      return thing && this.ctx.say(`sort.matter.example.${rule}`, { thing: THING_WORDS[thing.kind] });
    }
    if (this.plan.cast === 'plants') return examples.length > 0 && this.ctx.say('sort.plant.example');
    if (this.plan.cast === 'galaxies') {
      const rule = this.round.rules[0];
      return (
        examples[0] &&
        isGalaxyRule(rule) &&
        this.ctx.say('sortgalaxy.example', { shows: GALAXY_SHOWS[rule][0] })
      );
    }
    const [first, second] = examples.map((s) => KIND_WORDS[s.c.kind]);
    if (second) return this.ctx.say('sort.examples', { a: first, b: second });
    if (first) return this.ctx.say('sort.example', { who: first });
  }

  private instruct() {
    if (this.plan.seeds) return this.ctx.instruct(this.packetCheck ? 'sortseed.tap' : 'sortseed.sort');
    if (this.mode === 'which') {
      const [a, b] = this.round.options!.map((r) => RULE_WORDS[r]);
      return this.ctx.instruct('sortwhich.ask', { a, b });
    }
    const [a, b] = this.round.rules.map((r) => RULE_WORDS[r]);
    if (this.plan.cast === 'things') return this.ctx.instruct('sort.matter.one', { prop: a });
    if (this.plan.cast === 'galaxies')
      return this.mode === 'guess'
        ? this.ctx.instruct('sortgalaxy.guess')
        : this.ctx.instruct('sortgalaxy.sort', { rule: a });
    if (this.plan.cast === 'plants')
      return this.ctx.instruct(this.mode === 'venn' ? 'sort.plant.venn' : 'sort.plant.one', { a, b });
    if (this.plan.count) return this.ctx.instruct('sort.howmany.sort', { a, b });
    if (this.mode === 'pick')
      return this.phase === 'choose'
        ? this.ctx.instruct('sortpick.choose')
        : this.ctx.instruct('sortpick.go', { a, b });
    if (this.mode === 'butnot') return this.ctx.instruct('sort.butnot', { a, b });
    if (this.plan.newcomer) return this.ctx.instruct('sort.newcomer', { a, b });
    if (this.mode === 'resort') return this.ctx.instruct(this.pass ? 'sort.again' : 'sort.first', { a });
    if (this.mode === 'one') return this.ctx.instruct('sort.one', { a });
    if (this.mode === 'two') return this.ctx.instruct('sort.two', { a, b });
    if (this.mode === 'venn') return this.ctx.instruct('sort.venn', { a, b });
    if (this.mode === 'not') return this.ctx.instruct('sort.not', { a });
    return this.ctx.instruct('sort.guess');
  }

  private drop(s: Sorter, x: number, y: number): boolean {
    if (this.lesson.on) return this.lessonDrop(s, x, y);
    if (this.busy || this.finished || this.phase === 'choose') return false;
    const at = sortPlaceAt(this.layout.centers, this.mode, x, y);
    // Back on the grass: just put down again, never a mistake.
    if (at === null) return false;
    if (!this.locked && this.mode === 'pick')
      // Her signs stay from the first drop on, so they no longer look tappable.
      for (const o of this.options) o.node.eventMode = 'none';
    this.locked = true;
    if (accepts(s.c, this.round.rules, at, this.ruleMode)) {
      s.placed = at;
      if (s.drag) s.drag.enabled = false;
      sfx.pop(6 + this.sorters.filter((x) => x.placed).length);
      if (this.mode === 'butnot') void this.explainButNot(s);
      if (undecided(s.c, this.round.rules))
        void this.ctx.say('sortgalaxy.edge', { feature: this.round.rules[0] === 'bar' ? 'a bar' : 'arms' });
      if (at === 'out') {
        sfx.whoosh();
        if (s.c.galaxy) {
          // A galaxy on the mat gets the rustle alone; the edge-on line above says why it may go either way.
        } else if (this.plan.cast === 'plants') void this.ctx.say('sort.plant.mat');
        else if (this.mode !== 'butnot')
          void this.ctx.say(this.mode === 'not' ? 'sort.mat.not' : 'sort.mat.yes', {
            who: KIND_WORDS[s.c.kind],
            rule: RULE_WORDS[this.round.rules[0]],
          });
      }
      s.node.cheer();
      this.wrongs = 0;
      if (this.hinting === s) this.hinting = null;
      this.resize(this.view);
      if (
        this.sorters.every(
          (x) =>
            x.placed ||
            (!hasNeitherMat(this.mode) && placeOf(x.c, this.round.rules, this.ruleMode) === 'out'),
        )
      ) {
        if (this.plan.count) this.startCounting();
        else if (this.plan.seeds) void this.startPackets();
        else void this.roundDone();
      }
      return true;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    s.node.setMood('surprised', 1);
    void this.explain(s, at);
    if (this.wrongs >= 2 && !this.hinting) {
      this.hints++;
      this.hinting = hintFor(this.sorters, s, this.round.rules, this.ruleMode, hasNeitherMat(this.mode));
    }
    return false;
  }

  /** Say why it doesn't go there: which rule it fails, or which rule it also fits. */
  private explain(s: Sorter, at: Place) {
    if (this.mode === 'butnot') return this.explainButNot(s);
    if (this.plan.cast === 'plants') return this.explainPlant(s, at);
    if (s.c.galaxy) {
      // One hoop and the mat: in the hoop it does not show the sign; on the mat it does.
      const rule = this.round.rules[0];
      if (at === 'out' && isGalaxyRule(rule))
        return this.ctx.say('sortgalaxy.belongs', { shows: GALAXY_SHOWS[rule][0] });
      // Under arms or bar only these kinds can land wrongly in the hoop; the edge-on one is never wrong.
      const kind = s.c.galaxy.kind;
      return this.ctx.say(
        kind === 'oval'
          ? 'sortgalaxy.isnot.oval'
          : kind === 'patchy'
            ? 'sortgalaxy.isnot.patchy'
            : 'sortgalaxy.isnot.spiral',
      );
    }
    if (s.c.thing) {
      // Only a thing unlike the sign can land wrongly (one hoop, free grass): the reason cites its test.
      const rule = this.round.rules[0] as MatterRule;
      return this.ctx.say(`sort.matter.isnot.${rule}`, { thing: THING_WORDS[s.c.thing.kind] });
    }
    const who = KIND_WORDS[s.c.kind];
    const rules = this.round.rules;
    if (at === 'out' && this.mode !== 'not') {
      const rule = rules.find((r) => fits(s.c, r))!;
      return this.ctx.say('sort.mat.hoop', { who, rule: RULE_WORDS[rule] });
    }
    if (this.mode === 'not')
      return this.ctx.say(fits(s.c, rules[0]) ? 'sort.not.in' : 'sort.not.out', {
        who,
        rule: RULE_WORDS[rules[0]],
      });
    const wantA = at === 'left' || at === 'both';
    const wantB = at === 'right' || at === 'both';
    if (wantA && !fits(s.c, rules[0])) return this.ctx.say('sort.isnot', { who, rule: RULE_WORDS[rules[0]] });
    if (wantB && !fits(s.c, rules[1])) return this.ctx.say('sort.isnot', { who, rule: RULE_WORDS[rules[1]] });
    // It fits both, so it belongs in the middle.
    return this.ctx.say('sort.both', { who, a: RULE_WORDS[rules[0]], b: RULE_WORDS[rules[1]] });
  }

  /** Names what the little plant has beside what the big plant has; no answer is ever "not in the family". */
  private explainPlant(s: Sorter, at: Place) {
    const rules = this.round.rules as PlantRule[];
    const miss = (at === 'left' ? [rules[0]] : at === 'right' ? [rules[1]] : at === 'both' ? rules : []).find(
      (r) => !fits(s.c, r),
    );
    if (miss) {
      // The feature the rule is about: say what this plant has there and what the big plant has.
      const leafRule = miss === 'round' || miss === 'pointyleaf';
      const p = s.c.plant!;
      const have = leafRule
        ? HAVE_WORDS[p.leaves === 'round' ? 'round' : 'pointyleaf']
        : HAVE_WORDS[p.petals];
      return this.ctx.say('sort.plant.isnot', { have, parent: HAVE_WORDS[miss] });
    }
    const p = s.c.plant!;
    const have = `${HAVE_WORDS[p.leaves === 'round' ? 'round' : 'pointyleaf']} and ${HAVE_WORDS[p.petals]}`;
    if (at === 'out') return this.ctx.say('sort.plant.hoop', { have });
    return this.ctx.say('sort.plant.both', { have });
  }

  private explainButNot(s: Sorter) {
    const [a, b] = this.round.rules;
    const key = fits(s.c, a)
      ? fits(s.c, b)
        ? 'sort.butnot.both'
        : 'sort.butnot.in'
      : fits(s.c, b)
        ? 'sort.butnot.onlyb'
        : 'sort.butnot.neither';
    return this.ctx.say(key, { who: KIND_WORDS[s.c.kind], a: RULE_WORDS[a], b: RULE_WORDS[b] });
  }

  /**
   * Which Example?: a tapped waiting critter. One both signs treat alike is explained (one miss the first time it is
   * tapped; two misses glow the telling critter, one hint). The telling critter hops to its real place while the board
   * turns over to the true sign alone.
   */
  private async tell(s: Sorter) {
    if (this.busy || this.finished || this.mode !== 'which' || s.placed) return;
    const [a, b] = this.round.options!;
    const who = KIND_WORDS[s.c.kind];
    if (!separates(s.c, a, b)) {
      if (!this.tappedAlike.has(s)) {
        this.tappedAlike.add(s);
        this.misses++;
        this.wrongs++;
      }
      sfx.boing();
      s.node.setMood('surprised', 0.9);
      void this.ctx.tw
        .to(s.node, { rotation: 0.12 }, { duration: 0.12 })
        .then(() => this.ctx.tw.to(s.node, { rotation: -0.12 }, { duration: 0.18 }))
        .then(() => this.ctx.tw.to(s.node, { rotation: 0 }, { duration: 0.12 }));
      if (this.wrongs >= 2 && !this.hinting) {
        this.hints++;
        this.hinting = this.sorters[whichAnswer(this.round)];
      }
      return this.ctx.say(fits(s.c, a) ? 'sortwhich.both' : 'sortwhich.neither', {
        who,
        a: RULE_WORDS[a],
        b: RULE_WORDS[b],
      });
    }
    this.busy = true;
    this.hinting = null;
    const index = this.index;
    const [rule, other] = [this.round.rules[0], a === this.round.rules[0] ? b : a];
    const place: Place = fits(s.c, rule) ? 'left' : 'out';
    const to = this.spotFor(place, this.sorters.filter((x) => x.placed === place).length);
    s.placed = place;
    s.node.eventMode = 'none';
    sfx.pop(7);
    if (place === 'out') sfx.whoosh();
    this.ctx.tw.kill(s.node);
    s.node.rotation = 0;
    await Promise.all([
      this.ctx.tw.to(s.node, { x: to.x, y: to.y }, { duration: 0.5 }),
      this.ctx.tw.to(this.signs.scale, { x: 0 }, { duration: 0.25 }).then(() => {
        this.revealed = true;
        this.resize(this.view);
        return this.ctx.tw.to(this.signs.scale, { x: 1 }, { duration: 0.25 });
      }),
    ]);
    if (this.index !== index || this.finished) return;
    s.node.cheer();
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say(place === 'left' ? 'sortwhich.in' : 'sortwhich.out', {
      who,
      rule: RULE_WORDS[rule],
      other: RULE_WORDS[other],
    });
    if (this.index !== index || this.finished) return;
    await this.ctx.tw.wait(0.6);
    if (this.index !== index || this.finished) return;
    return this.next();
  }

  // ----- level 17, Whose seeds?: the packet check -----

  /**
   * All four plants are sorted: the board turns to the two look-alikes from the middle, each above its opened seed
   * packet, with a small big plant as the prompt picture. Each packet glows while its source is spoken, then she taps
   * the card of the little plant that grew from the big plant's seeds.
   */
  private async startPackets() {
    this.busy = true;
    this.hinting = null;
    this.wrongs = 0;
    const index = this.index;
    sfx.sparkle();
    for (const s of this.sorters) if (s.placed && s.placed !== 'out') s.node.cheer();
    await this.ctx.tw.wait(0.9);
    if (this.index !== index || this.finished) return;
    for (const s of this.sorters) {
      // The sorting board is replaced, so its drag handles go with it.
      s.drag?.destroy();
      s.drag = undefined;
      s.node.visible = false;
    }
    const round = this.round;
    const color = PETAL_COLORS[round.petalColor!];
    for (const i of round.packets!) {
      const plant = round.critters[i].plant!;
      const node = new Container();
      node.addChild(
        new Graphics()
          .roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 26)
          .fill(0xffffff)
          .stroke({ width: 6, color: swatch.green.line }),
      );
      const little = drawPlant(new Graphics(), { ...plant, petalColor: color });
      little.y = -14;
      node.addChild(little);
      const source = round.sources![i] === 'big' ? round.parent! : round.neighbour!;
      const packet = seedPacket(source, color, round.sources![i] === 'big');
      packet.y = 112;
      node.addChild(packet);
      node.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      onTap(node, () => void this.tapCard(i), { cooldown: 350 });
      this.ctx.stage.addChild(node);
      this.cards.push({ i, node, packet });
    }
    this.prompt.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.prompt.addChild(
      drawPlant(new Graphics(), { ...round.parent!, petalColor: color, pot: 5, big: true }),
    );
    this.ctx.stage.addChild(this.prompt);
    this.packetCheck = true;
    this.resize(this.view);
    await this.ctx.say('sortseed.match');
    if (this.index !== index || this.finished) return;
    const answer = seedAnswer(round);
    const other = round.packets!.find((i) => i !== answer)!;
    this.packetLit = answer;
    await this.ctx.say('sortseed.big');
    if (this.index !== index || this.finished) return;
    this.packetLit = other;
    await this.ctx.say('sortseed.neighbour');
    if (this.index !== index || this.finished) return;
    this.packetLit = null;
    this.busy = false;
    await this.instruct();
  }

  /** A tapped card: the neighbour's packet is one miss (two glow the answer, one hint); the big plant's ends the round. */
  private async tapCard(i: number) {
    if (this.busy || this.finished || !this.packetCheck) return;
    const card = this.cards.find((c) => c.i === i)!;
    const index = this.index;
    if (i !== seedAnswer(this.round)) {
      this.busy = true;
      this.misses++;
      this.wrongs++;
      sfx.boing();
      void this.ctx.tw
        .to(card.node, { rotation: 0.05 }, { duration: 0.1 })
        .then(() => this.ctx.tw.to(card.node, { rotation: -0.05 }, { duration: 0.14 }))
        .then(() => this.ctx.tw.to(card.node, { rotation: 0 }, { duration: 0.1 }));
      if (this.wrongs >= 2 && !this.packetHint) {
        this.hints++;
        this.packetHint = true;
      }
      await this.ctx.say('sortseed.wrong');
      if (this.index !== index || this.finished) return;
      this.busy = false;
      return;
    }
    this.busy = true;
    this.packetHint = false;
    const k = packetBox(this.view).scale;
    sfx.sparkle();
    this.ctx.pet.cheer();
    void this.ctx.tw
      .to(card.node.scale, { x: k * 1.08, y: k * 1.08 }, { duration: 0.18 })
      .then(() => this.ctx.tw.to(card.node.scale, { x: k, y: k }, { duration: 0.18 }));
    await this.ctx.say('sortseed.yes');
    if (this.index !== index || this.finished) return;
    await this.ctx.tw.wait(0.5);
    if (this.index !== index || this.finished) return;
    return this.next();
  }

  /**
   * Cards side by side under the small big plant, as large as the view allows (never below their drawn size), the
   * group centred between the top controls and the corner guide's row.
   */
  private layoutPackets(v: View) {
    this.mat.clear();
    this.stripes.clear();
    this.signs.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.bigPlant.visible = false;
    const box = packetBox(v);
    this.prompt.position.set(v.w / 2, box.prompt);
    this.prompt.scale.set(box.scale * 0.8);
    this.cards.forEach((card, k) => {
      card.node.position.copyFrom(box.cards[k]);
      this.ctx.tw.kill(card.node.scale);
      card.node.scale.set(box.scale);
    });
  }

  private clearPackets() {
    for (const card of this.cards.splice(0)) {
      this.ctx.tw.kill(card.node);
      this.ctx.tw.kill(card.node.scale);
      card.node.destroy({ children: true });
    }
    this.prompt.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.prompt.removeFromParent();
    this.packetCheck = false;
    this.packetLit = null;
    this.packetHint = false;
    this.bigPlant.visible = true;
  }

  private async guess(rule: Rule) {
    if (this.busy || this.finished) return;
    if (rule === this.round.rules[0]) return void this.roundDone();
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (isGalaxyRule(rule)) {
      // A galaxy the picture settles, in the wrong place for this sign.
      const witness = this.sorters.find((s) => {
        const v = s.c.galaxy ? galaxyValue(s.c.galaxy.kind, rule) : null;
        return v !== null && (s.placed === 'left') !== v;
      })!;
      const has = fits(witness.c, rule);
      witness.node.hop(0.8);
      await this.ctx.say(has ? 'sortgalaxy.notguess.out' : 'sortgalaxy.notguess.in', {
        shows: GALAXY_SHOWS[rule][has ? 0 : 1],
      });
      return this.guessHint();
    }
    // Find a critter that shows this rule is wrong.
    const witness = this.sorters.find((s) => fits(s.c, rule) !== fits(s.c, this.round.rules[0]))!;
    witness.node.hop(0.8);
    await this.ctx.say(fits(witness.c, rule) ? 'sort.notguess.out' : 'sort.notguess.in', {
      who: KIND_WORDS[witness.c.kind],
      rule: RULE_WORDS[rule],
    });
    this.guessHint();
  }

  /** Two wrong taps make the right sign larger (one hint). */
  private guessHint() {
    if (this.wrongs >= 2) {
      this.hints++;
      const right = this.options.find((o) => o.rule === this.round.rules[0])!;
      right.node.scale.set(1.12);
    }
    this.busy = false;
  }

  private totals() {
    return countParts(this.round.critters, this.round.rules);
  }

  private drawBadges() {
    this.badges.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const [i, part] of COUNT_PARTS.entries()) {
      const n = this.comparisonHint
        ? this.totals()[part]
        : [...this.counted.keys()].filter((s) => s.placed === part).length;
      const badge = new Container();
      badge.addChild(
        new Graphics().circle(0, 0, 27).fill(0xffffff).stroke({ width: 4, color: wood.line }),
        label(String(n), 34, ink),
      );
      badge.position.copyFrom(this.layout.badges[i]);
      this.badges.addChild(badge);
    }
    // A ring marks each counted critter without intercepting another touch.
    for (const s of this.counted.keys()) {
      this.badges.addChild(
        new Graphics().circle(s.node.x, s.node.y - 38, 48).stroke({ width: 4, color: swatch.yellow.fill }),
      );
    }
  }

  private startCounting() {
    this.counting = true;
    this.wrongs = 0;
    this.hinting = null;
    for (const s of this.sorters) {
      s.drag?.destroy();
      s.drag = undefined;
      onTap(s.node, () => {
        if (this.busy || this.finished || !this.counting) return;
        if (!this.counted.has(s))
          this.counted.set(s, [...this.counted.keys()].filter((x) => x.placed === s.placed).length + 1);
        s.node.hop(0.5);
        sfx.tick();
        void this.ctx.say('count', { n: this.counted.get(s)! });
        this.drawBadges();
      });
    }
    for (const [i, place] of COUNT_PARTS.entries()) {
      const node = new Container();
      const color = [swatch.orange, swatch.teal, swatch.green][i];
      node.addChild(
        new Graphics()
          .roundRect(-72, -54, 144, 108, 22)
          .fill(0xffffff)
          .stroke({ width: 5, color: color.fill }),
      );
      if (place === 'out')
        node.addChild(
          new Graphics().ellipse(0, 0, 45, 23).fill(color.light).stroke({ width: 4, color: color.line }),
        );
      else {
        node.addChild(
          new Graphics().circle(0, 0, 38).stroke({ width: 6, color: color.fill }),
          ruleIcon(this.round.rules[i]),
        );
      }
      node.hitArea = new Rectangle(-72, -54, 144, 108);
      onTap(node, () => void this.compare(place));
      this.comparisons.push({ place, node });
      this.ctx.stage.addChild(node);
    }
    this.resize(this.view);
    void this.ctx.instruct('sort.howmany.count');
  }

  private async compare(place: CountPart) {
    if (this.busy || this.finished || !this.counting) return;
    const totals = this.totals();
    const right = morePart(totals)!;
    if (place === right) return void this.roundDone();
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    this.comparisons.find((o) => o.place === place)!.node.scale.set(0.96);
    if (this.wrongs >= 2 && !this.comparisonHint) {
      this.hints++;
      this.comparisonHint = true;
      this.drawBadges();
    }
    await this.ctx.say('sort.howmany.try', { small: totals[place], big: totals[right] });
    this.comparisons.find((o) => o.place === place)!.node.scale.set(1);
    this.busy = false;
  }

  private async roundDone() {
    this.busy = true;
    this.hinting = null;
    sfx.sparkle();
    this.ctx.pet.cheer();
    for (const s of this.sorters) if (s.placed && s.placed !== 'out') s.node.cheer();
    if (this.mode === 'pick') {
      const index = this.index;
      const [a, b] = this.round.rules.map((r) => RULE_WORDS[r]);
      if (!this.sorters.some((s) => s.placed === 'both')) await this.ctx.say('sortpick.nomiddle');
      if (this.index !== index || this.finished) return;
      await this.ctx.say('sortpick.yay', { a, b });
      await this.ctx.tw.wait(0.5);
      return this.next();
    }
    if (this.plan.cast === 'galaxies') {
      const index = this.index;
      if (this.mode !== 'guess') await this.ctx.say('sortgalaxy.sorted');
      else {
        await this.ctx.say('sort.guessyay', { rule: RULE_WORDS[this.round.rules[0]] });
        if (this.index !== index || this.finished) return;
        if (this.sorters.some((s) => undecided(s.c, this.round.rules)))
          await this.ctx.say('sortgalaxy.edgeguess');
      }
      if (this.index !== index || this.finished) return;
      await this.ctx.tw.wait(0.5);
      return this.next();
    }
    await this.ctx.say(
      this.plan.cast === 'things'
        ? 'sort.matter.done'
        : this.plan.cast === 'plants'
          ? 'sort.plant.family'
          : this.mode === 'guess'
            ? 'sort.guessyay'
            : 'sort.yay',
      { rule: RULE_WORDS[this.round.rules[0]], prop: RULE_WORDS[this.round.rules[0]] },
    );
    await this.ctx.tw.wait(0.5);
    if (this.plan.mode === 'resort' && this.pass === 0) {
      // Keep the very same critters and drag handles; the sign and destinations change.
      await this.ctx.tw.to(this.signs.scale, { x: 0 }, { duration: 0.25 });
      this.pass = 1;
      this.round.rules = [this.round.nextRule!];
      this.wrongs = 0;
      for (const s of this.sorters) s.placed = null;
      this.resize(this.view);
      this.signs.scale.x = 0;
      for (const s of this.sorters) s.node.hop();
      await this.ctx.tw.to(this.signs.scale, { x: 1 }, { duration: 0.25 });
      await this.instruct();
      for (const s of this.sorters) if (s.drag) s.drag.enabled = true;
      this.busy = false;
      return;
    }
    await this.next();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say(
      this.plan.cast === 'galaxies'
        ? 'sortgalaxy.done'
        : this.plan.mode === 'which'
          ? 'sortwhich.done'
          : 'sort.done',
    );
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** An opened paper seed packet with a picture of the plant its seeds came from (the big plant keeps its tagged pot). */
function seedPacket(look: { leaves: Leaves; petals: Petals }, petalColor: number, big: boolean): Container {
  const packet = new Container();
  packet.addChild(
    new Graphics()
      .poly([-92, -70, -70, -88, 70, -88, 92, -70, 92, 84, -92, 84])
      .fill(cream)
      .stroke({ width: 5, color: swatch.brown.line, join: 'round' })
      .moveTo(-92, -70)
      .lineTo(92, -70)
      .stroke({ width: 3, color: swatch.brown.line, alpha: 0.6 }),
  );
  for (const [dx, dy] of [
    [-76, -80],
    [-60, -94],
    [62, -96],
    [78, -82],
  ])
    packet.addChild(new Graphics().ellipse(dx, dy, 5, 3.2).fill(swatch.brown.fill));
  const picture = drawPlant(new Graphics(), { ...look, petalColor, pot: 5, big });
  picture.scale.set(0.82);
  picture.y = 76;
  packet.addChild(picture);
  return packet;
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new CritterSort(ctx);
