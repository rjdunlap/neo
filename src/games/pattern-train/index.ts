import { Container, Graphics } from 'pixi.js';
import { cream, swatch, type ColorName } from '../../art/palette';
import { shapePath } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { idle, type CouchControls } from '../../engine/controller';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { playIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import { replayArt, tile, trainArt, WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { PatternMake } from './make';
import { PatternMatch } from './match';
import { pieceArt, stackArt, VOICE } from './pieces';
import {
  LEVELS,
  ANIMAL_TRIOS,
  buildTrain,
  countOn,
  LESSONS,
  lessonCars,
  opensBand,
  patternPlan,
  pieceName,
  patternSaid,
  pieceColor,
  pieceShape,
  TUNNEL_SIZE,
  wantedChoice,
  type AddRule,
  type PairLook,
  type PatternPlan,
  trainLayout,
} from './logic';
import { rangeFor } from '../../progress/difficulty';
import { lessonStyle } from '../../app/lesson';

/** Seconds of quiet in the lesson's together step before the next car glows and the pet asks for it. */
const LESSON_NUDGE = 6;

function trainSymbol(
  kind: PatternPlan['kind'],
  value: number,
  size: number,
  look?: PairLook,
  family?: number,
): Container {
  if (kind === 'stack') return stackArt(value, size);
  if (kind === 'number') return label(String(value), value >= 10 ? 31 : 42, swatch.purple.line);
  if (kind === 'pair' && look) {
    const color: (typeof swatch)[ColorName] = swatch[look.colors[pieceColor(value)]];
    return shapePath(new Graphics(), look.shapes[pieceShape(value)], size)
      .fill(color.fill)
      .stroke({ width: 4, color: color.line });
  }
  if (kind === 'pair') return label('?', 40, swatch.purple.line);
  return pieceArt(kind, family, value, size);
}

/** A level-21 jump chip: "+3" under a small hop arc, the same label style as the numbers. */
function chipArt(step: number): Container {
  const chip = new Container();
  const arc = new Graphics()
    .moveTo(-30, -14)
    .quadraticCurveTo(0, -48, 30, -14)
    .stroke({ width: 5, color: swatch.orange.line });
  const text = label(`+${step}`, 42, swatch.purple.line);
  text.y = 14;
  chip.addChild(arc, text);
  return chip;
}

/** `buildTrain`, with `shown` always set: what the cars show is the train unless a car shows a wrong piece. */
function buildTrainShown(plan: PatternPlan, rng: Parameters<typeof buildTrain>[1]) {
  const train = buildTrain(plan, rng);
  return { ...train, shown: train.shown ?? train.sequence };
}

class PatternTrain implements Game {
  readonly plan: PatternPlan;
  readonly sequence: number[];
  readonly targets: number[];
  readonly choiceValues: number[][];
  /** The colors and shapes a color-and-shape train uses this round. */
  readonly look?: PairLook;
  /** How many cars hide in the tunnel (the tunnel level only). */
  readonly hidden?: number;
  /** Which family of things the pieces are made of (see `pieceArt`). */
  readonly family?: number;
  /** What the cars show, when a car shows the wrong piece (the swap level); otherwise the same as `sequence`. */
  readonly shown: number[];
  /** Level 21: the step the cars add and the jump chips on offer; she names it before the number. */
  readonly rule?: AddRule;
  /** The spot-the-mistake levels first ask her to find the wrong car; then, on the swap level, which piece belongs. Level 21 first asks for the rule. */
  private phase: 'find' | 'rule' | 'fill';
  /** Level 21's hop arcs between the cars, marked with the rule: the first gap after the rule hint, every gap once the rule is found. */
  private readonly hops = new Graphics();
  private readonly hopLabels = new Container();
  private ruleFound = false;
  private ruleHinted = false;
  private view: View | null = null;
  private readonly tunnel = new Container();
  private target = 0;
  readonly cars: Container[] = [];
  readonly choices: Container[] = [];
  private readonly scene = new Container();
  private readonly background = new Graphics();
  private readonly tracks = new Graphics();
  private readonly glow = new Graphics();
  private readonly selection = new Graphics();
  private readonly replay: RoundButton;
  private readonly confirm: RoundButton;
  private readonly hintsGlow = new Graphics();
  private selected: number | null = null;
  private misses = 0;
  private hints = 0;
  private wrong = 0;
  private done = false;
  private playing = false;
  private revealing = false;
  private reading = false;
  /** The bell pattern has been played once, so a listener has something to go on. */
  private played = false;
  private clock = 0;
  // Couch play: a ring over the three choices.
  private focus = 0;
  private couchOn = false;
  private readonly ring = new Graphics();
  private botWait = 1.5;
  /**
   * The pet's lesson (levels 1 and 3): `played` once it has opened the round, `on` while it plays, and her step in it: the
   * cars she reads with the pet, in order, and the quiet time before the next one glows.
   */
  readonly lesson: {
    on: boolean;
    played: boolean;
    step: { cars: number[]; idle: number; done: () => void } | null;
  } = { on: false, played: false, step: null };
  private readonly lessonGlow = new Graphics();

  constructor(private readonly ctx: GameContext) {
    this.plan = patternPlan(ctx.level);
    ({
      sequence: this.sequence,
      targets: this.targets,
      choices: this.choiceValues,
      look: this.look,
      hidden: this.hidden,
      family: this.family,
      shown: this.shown,
      rule: this.rule,
    } = buildTrainShown(this.plan, ctx.rng));
    this.phase = this.plan.odd ? 'find' : this.rule ? 'rule' : 'fill';
    ctx.stage.addChild(this.background, this.tracks, this.scene);
    this.scene.addChild(
      this.glow,
      this.hintsGlow,
      this.selection,
      this.hops,
      this.hopLabels,
      this.lessonGlow,
    );
    this.sequence.forEach((_value, i) => {
      const car = new Container();
      car.addChild(tile(100, 108, 'white'));
      const content =
        this.targets.includes(i) && !this.plan.odd
          ? label('?', 60, swatch.purple.line)
          : trainSymbol(this.plan.kind, this.shown[i], 32, this.look, this.family);
      car.addChild(content);
      car.addChild(new Graphics().circle(-27, 65, 12).circle(27, 65, 12).fill(swatch.brown.line));
      onTap(car, () => this.tapCar(i), { radius: 55 });
      this.cars.push(car);
      this.scene.addChild(car);
    });
    for (let i = 0; i < this.choiceValues[0].length; i++) {
      const choice = new Container();
      choice.addChild(
        tile(120, 120, 'white'),
        this.rule
          ? chipArt(this.rule.choices[i])
          : trainSymbol(this.plan.kind, this.choiceValues[0][i], 36, this.look, this.family),
      );
      onTap(choice, () => {
        if (this.done || this.lesson.on) return;
        if (this.phase === 'rule') this.chooseRule(i);
        else if (this.plan.kind === 'bell') {
          this.selected = i;
          sfx.bell(4 + i * 3, 0.45);
          this.layoutGlow();
        } else this.choose(i);
      });
      this.choices.push(choice);
      this.scene.addChild(choice);
    }
    if (this.hidden !== undefined) this.buildTunnel(this.hidden);
    this.replay = new RoundButton(replayArt(), swatch.yellow, 50, () => void this.playPattern());
    this.confirm = new RoundButton(playIcon(), swatch.green, 50, () => {
      if (this.selected !== null) this.choose(this.selected);
    });
    this.confirm.visible = this.plan.kind === 'bell';
    if (this.plan.odd) this.choices.forEach((c) => (c.visible = false));
    this.ring.eventMode = 'none';
    this.scene.addChild(this.tunnel, this.replay, this.confirm, this.ring);
  }

  /** The tunnel after the sixth car: a dark arch with one dot for each hidden car. Tapping it says the count again. */
  private buildTunnel(hidden: number) {
    const { w, h } = TUNNEL_SIZE;
    const arch = new Graphics()
      .roundRect(-w / 2, -66, w, h, 44)
      .fill(swatch.brown.line)
      .roundRect(-w / 2 + 10, -56, w - 20, h - 10, 36)
      .fill(0x3b2f3f);
    this.tunnel.addChild(arch);
    for (let i = 0; i < hidden; i++) {
      const row = i < 4 ? 0 : 1,
        inRow = row === 0 ? Math.min(4, hidden) : hidden - 4;
      this.tunnel.addChild(
        new Graphics().circle(((i % 4) - (inRow - 1) / 2) * 16, -22 + row * 28, 6).fill(swatch.yellow.fill),
      );
    }
    onTap(this.tunnel, () => void this.ctx.say('pattern.tunnel', { n: hidden }), { radius: 55 });
  }

  /** After two misses the hidden cars roll through one by one, so she can count them and see where the pattern goes. */
  private async showHidden() {
    if (this.hidden === undefined || this.revealing) return;
    this.revealing = true;
    const unit = this.plan.pattern.length,
      start = this.sequence.length - 1;
    const tokens = this.sequence.slice(0, unit);
    const minis: Container[] = [];
    for (let j = 0; j < this.hidden; j++) {
      const mini = trainSymbol(this.plan.kind, tokens[(start + j) % unit], 16, this.look, this.family);
      mini.position.set(
        this.tunnel.x + ((j % 4) - (Math.min(4, this.hidden - Math.floor(j / 4) * 4) - 1) / 2) * 54,
        this.tunnel.y - 120 - Math.floor(j / 4) * 40,
      );
      this.scene.addChild(mini);
      minis.push(mini);
      sfx.bell(4 + tokens[(start + j) % unit] * 3, 0.3);
      await this.ctx.tw.wait(0.45);
    }
    await this.ctx.tw.wait(1.2);
    for (const m of minis) m.destroy({ children: true });
    this.revealing = false;
  }

  start() {
    void this.begin();
  }

  // ----- the pet's lesson (levels 1 and 3) -----

  /** The lesson opens the round at the level her band starts on (preschool 1, pre-K 3), on this round's own train. */
  private lessonDue(): boolean {
    if (!LESSONS.includes(this.ctx.level) || lessonStyle(this.ctx.band) === 'none') return false;
    return !!this.ctx.lesson && !this.lesson.played && opensBand(this.ctx.band, this.ctx.level);
  }

  /** The pause sheet's "Show me how": the lesson plays again on the train at once; the empty car waits. */
  showLesson() {
    if (this.done || this.lesson.on || !LESSONS.includes(this.ctx.level)) return;
    void this.teach().then(() => {
      if (!this.done) void this.ctx.instruct('pattern.start');
    });
  }

  /**
   * `guided` (preschool and pre-K, the only bands levels 1 and 3 reach). Watch: the pet reads the train out loud, car by
   * car, naming each piece, then the repeating part hops together ("circle, square. That part comes again, over and
   * over!"). Together: she taps the first two repeats in order while the pet names each one, so she hears the pattern
   * come round. Her turn: the empty car, which the lesson never fills. Nothing in it is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.played = true;
    const unit = this.plan.pattern.length;
    const shown = lessonCars(this.sequence, this.targets);
    await this.ctx.teach?.(true);
    await this.ctx.say('patternlesson.watch');
    for (const i of shown) await this.readCar(i);
    const first = shown.slice(0, unit);
    first.forEach((i) => this.cars[i].scale.set(1.15));
    await this.ctx.say('patternlesson.repeat', {
      list: first.map((i) => this.pieceWord(i)).join(', '),
    });
    first.forEach((i) => this.cars[i].scale.set(1));
    await this.ctx.say('patternlesson.together');
    await new Promise<void>((done) => {
      lesson.step = { cars: shown.slice(0, unit * 2), idle: 0, done };
      void this.ctx.instruct('patternlesson.tap');
    });
    lesson.step = null;
    this.lessonGlow.clear();
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('patternlesson.yes');
    await this.ctx.say('patternlesson.you');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** A piece's spoken name: "circle", "cow", "red flower". */
  private pieceWord(i: number) {
    return pieceName(this.plan.kind, this.family, this.shown[i]);
  }

  /** One car read aloud: it hops, sounds and is named. */
  private async readCar(i: number) {
    const car = this.cars[i];
    car.scale.set(1.12);
    this.sound(this.shown[i], 0.3);
    await this.ctx.say('patternlesson.piece', { piece: this.pieceWord(i) });
    car.scale.set(1);
  }

  /** Her tap on a car in the lesson: the next car in order is read; any other just sounds. Never a miss. */
  private lessonTapCar(i: number) {
    const step = this.lesson.step;
    if (!step) return;
    step.idle = 0;
    this.lessonGlow.clear();
    if (i !== step.cars[0]) {
      this.sound(this.shown[i], 0.3);
      return;
    }
    step.cars.shift();
    void this.readCar(i).then(() => {
      if (step.cars.length === 0) step.done();
    });
  }

  /** A quiet train in her step: the next car glows and the pet asks for it. Never a hint. */
  private nudgeLesson(dt: number) {
    const step = this.lesson.step;
    if (!step || !step.cars.length) return;
    step.idle += dt;
    if (step.idle < LESSON_NUDGE) return;
    step.idle = 0;
    const car = this.cars[step.cars[0]];
    this.lessonGlow
      .clear()
      .roundRect(car.x - 62, car.y - 66, 124, 134, 22)
      .stroke({ width: 8, color: swatch.green.fill });
    void this.ctx.say('patternlesson.nudge');
  }

  /** The lesson first when it is due, then the round's instruction. */
  private async begin() {
    if (this.lessonDue()) await this.teach();
    void this.ctx.instruct(
      this.plan.kind === 'bell'
        ? 'pattern.sound'
        : this.rule
          ? 'pattern.rule'
          : this.plan.kind === 'number'
            ? 'pattern.number'
            : this.plan.kind === 'stack'
              ? this.plan.stackSteps
                ? 'pattern.steps'
                : 'pattern.stairs'
              : this.plan.kind === 'pair'
                ? 'pattern.pair'
                : this.hidden !== undefined
                  ? 'pattern.tunnel'
                  : this.plan.odd === 'extra'
                    ? 'pattern.odd'
                    : this.plan.odd === 'swap'
                      ? 'pattern.swap'
                      : 'pattern.start',
      this.hidden !== undefined
        ? { n: this.hidden }
        : this.plan.stairs || this.rule
          ? { name: this.ctx.childName }
          : undefined,
    );
    if (this.plan.kind === 'bell') void this.ctx.tw.wait(1.5).then(() => this.playPattern());
  }

  /** A tapped or placed piece sounds: an animal with its own voice, anything else as a bell for its place. */
  private sound(value: number, volume: number) {
    // A stack says how many counters it holds.
    if (this.plan.kind === 'stack') {
      void this.ctx.say('pattern.count', { n: value });
      return;
    }
    const voice =
      this.plan.kind === 'animal' && this.family !== undefined
        ? VOICE[ANIMAL_TRIOS[this.family][value % 3]]
        : undefined;
    if (voice) sfx.animal(voice);
    else sfx.bell(4 + value * 3, volume);
  }

  /**
   * The help after two misses: the train reads itself, each car lighting (and sounding) in turn, then the repeating unit
   * hops once together, then a tunnel's hidden cars roll through. The right choice is already glowing.
   */
  private async readTrain() {
    if (this.reading || this.done) return;
    if (this.plan.kind === 'bell') {
      void this.playPattern();
      return;
    }
    this.reading = true;
    const open = this.openCars();
    const shown = this.cars
      .map((car, i) => ({ car, value: this.shown[i] }))
      .filter((_, i) => !open.includes(i));
    for (const [i, { car, value }] of shown.entries()) {
      if (this.done) break;
      if (this.plan.kind !== 'number') this.sound(value, 0.3);
      car.scale.set(1.12);
      await this.ctx.tw.wait(this.plan.kind === 'stack' ? 0.8 : 0.35);
      if (!this.done) car.scale.set(1);
      if (i === shown.length - 1) await this.ctx.tw.wait(0.15);
    }
    const unit = this.plan.pattern.length;
    if (unit > 0) {
      if (!this.done) shown.slice(0, unit).forEach(({ car }) => car.scale.set(1.15));
      await this.ctx.tw.wait(0.5);
      if (!this.done) shown.slice(0, unit).forEach(({ car }) => car.scale.set(1));
    }
    this.reading = false;
    void this.showHidden();
  }

  /** The cars still to be filled: none while she is looking for the wrong car. */
  private openCars() {
    return this.phase === 'find' ? [] : this.targets.slice(this.target);
  }

  private tapCar(i: number) {
    if (this.lesson.on) return this.lessonTapCar(i);
    if (this.done) return;
    if (this.phase !== 'find') {
      if (!this.openCars().includes(i)) this.sound(this.shown[i], 0.35);
      return;
    }
    if (i === this.targets[0]) {
      void this.foundOdd();
      return;
    }
    // A car that fits is a miss with a reason, not a punishment.
    this.sound(this.shown[i], 0.3);
    this.misses++;
    this.wrong++;
    sfx.boing();
    void this.ctx.say('pattern.fits');
    if (this.wrong === 2) {
      this.hints++;
      void this.ctx.say('pattern.oddHint');
      void this.readTrain();
    }
    this.layoutGlow();
  }

  /** The wrong car is found: an extra car hops off and the train closes up; a swapped car empties so the right piece can go in. */
  private async foundOdd() {
    const car = this.cars[this.targets[0]];
    this.wrong = 0;
    if (this.plan.odd === 'extra') {
      this.done = true;
      this.glow.clear();
      this.hintsGlow.clear();
      sfx.bell(10, 0.4);
      await this.ctx.tw.to(car, { y: car.y - 150, alpha: 0 }, { duration: 0.45 });
      this.cars.splice(this.targets[0], 1);
      car.destroy({ children: true });
      if (this.view) this.resize(this.view);
      await this.ctx.tw.wait(0.3);
      await this.sayWhy();
      this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    this.phase = 'fill';
    sfx.bell(10, 0.4);
    car.removeChildAt(1).destroy({ children: true });
    car.addChildAt(label('?', 60, swatch.purple.line), 1);
    this.choices.forEach((c) => (c.visible = true));
    void this.ctx.instruct('pattern.swapChoose');
    this.layoutGlow();
  }

  /**
   * Level 21's first question: which jump is each car? A wrong chip is a miss with a counting hint; after two, the right
   * chip glows and the first hop arc counts on across the first gap. The right chip draws every hop and asks for the number.
   */
  private chooseRule(i: number) {
    const rule = this.rule;
    if (this.done || !rule) return;
    if (rule.choices[i] !== rule.step) {
      this.misses++;
      this.wrong++;
      sfx.boing();
      void this.ctx.say('pattern.ruleWrong', { name: this.ctx.childName });
      if (this.wrong === 2) {
        this.hints++;
        this.ruleHinted = true;
        const from = this.sequence[0];
        void this.ctx.say('pattern.ruleHint', {
          from,
          list: countOn(from, rule.step).join(', '),
          step: rule.step,
        });
      }
      this.layoutHops();
      this.layoutGlow();
      return;
    }
    sfx.bell(10, 0.4);
    this.phase = 'fill';
    this.ruleFound = true;
    this.wrong = 0;
    this.focus = 0;
    this.choices.forEach((c, n) => {
      c.removeChildAt(1).destroy({ children: true });
      c.addChildAt(trainSymbol(this.plan.kind, this.choiceValues[0][n], 36, this.look, this.family), 1);
      c.alpha = 0;
      void this.ctx.tw.to(c, { alpha: 1 }, { duration: 0.35 });
    });
    void this.ctx.instruct('pattern.ruleRight', { step: rule.step });
    this.layoutHops();
    this.layoutGlow();
  }

  /** Level 21's hop arcs above the cars, each marked "+step"; the arc onto the empty car is dashed. */
  private layoutHops() {
    this.hops.clear();
    for (const old of this.hopLabels.removeChildren()) old.destroy();
    const rule = this.rule;
    if (!rule) return;
    const gaps = this.ruleFound ? this.cars.length - 1 : this.ruleHinted ? 1 : 0;
    for (let g = 0; g < gaps; g++) {
      const a = this.cars[g],
        b = this.cars[g + 1];
      const y = a.y - 62,
        mid = (a.x + b.x) / 2,
        top = y - 46;
      const dashed = g === this.cars.length - 2;
      const color = swatch.orange.line;
      if (!dashed) this.hops.moveTo(a.x + 8, y).quadraticCurveTo(mid, top, b.x - 8, y);
      else {
        // A dashed arc: every other short piece of the same curve.
        const at = (t: number) => ({
          x: (1 - t) ** 2 * (a.x + 8) + 2 * (1 - t) * t * mid + t ** 2 * (b.x - 8),
          y: (1 - t) ** 2 * y + 2 * (1 - t) * t * top + t ** 2 * y,
        });
        for (let k = 0; k < 10; k += 2) {
          const p = at(k / 10),
            q = at((k + 1) / 10);
          this.hops.moveTo(p.x, p.y).lineTo(q.x, q.y);
        }
      }
      this.hops.stroke({ width: 5, color });
      const text = label(`+${rule.step}`, 26, swatch.orange.line);
      text.position.set(mid, top - 4);
      this.hopLabels.addChild(text);
    }
  }

  /** The answer that ends the round says the rule back (TotoLogic P7): once, here, never after every car. */
  private async sayWhy() {
    const { key, vars } = patternSaid(this.plan, this);
    await this.ctx.say(key, vars);
  }

  private async playPattern() {
    if (this.playing || this.done) return;
    this.playing = true;
    for (let i = 0; i < this.sequence.length; i++) {
      if (this.targets.slice(this.target).includes(i)) continue;
      const c = this.cars[i];
      sfx.bell(4 + this.sequence[i] * 3, 0.32);
      c.scale.set(1.08);
      await this.ctx.tw.wait(0.38);
      c.scale.set(1);
    }
    this.playing = false;
    this.played = true;
  }

  private choose(value: number) {
    if (this.done) return;
    const index = this.targets[this.target];
    if (this.choiceValues[this.target][value] !== this.sequence[index]) {
      this.misses++;
      this.wrong++;
      sfx.boing();
      const picked = this.choiceValues[this.target][value],
        answer = this.sequence[index];
      // A color-and-shape train says which part was right; level 21 says to add her rule to the last car.
      if (this.rule)
        void this.ctx.say('pattern.addWrong', { step: this.rule.step, last: this.sequence[index - 1] });
      else
        void this.ctx.say(
          this.look && pieceColor(picked) === pieceColor(answer)
            ? 'pattern.colorRight'
            : this.look && pieceShape(picked) === pieceShape(answer)
              ? 'pattern.shapeRight'
              : 'pattern.wrong',
        );
      if (this.wrong === 2) {
        this.hints++;
        void this.ctx.say('pattern.hint');
        void this.readTrain();
      }
      this.layoutGlow();
      return;
    }
    sfx.bell(4 + value * 3, 0.4);
    const car = this.cars[index];
    car.removeChildAt(1).destroy({ children: true });
    car.addChildAt(trainSymbol(this.plan.kind, this.sequence[index], 32, this.look, this.family), 1);
    this.target++;
    this.wrong = 0;
    this.selected = null;
    if (this.target === this.targets.length) {
      this.done = true;
      this.glow.clear();
      this.hintsGlow.clear();
      this.selection.clear();
      void this.ctx.tw
        .wait(0.4)
        .then(() => this.sayWhy())
        .then(() => this.ctx.finish({ misses: this.misses, hints: this.hints }));
    } else {
      void this.ctx.say('pattern.next');
      this.layoutGlow();
    }
  }

  resize(v: View) {
    this.view = v;
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.blue.light)
      .rect(0, v.h * 0.58, v.w, v.h * 0.42)
      .fill(cream);
    // The tunnel takes a place of its own before the last car.
    const slots = this.cars.length + (this.hidden !== undefined ? 1 : 0);
    const L = trainLayout(v, slots, this.choices.length, !this.rule);
    this.tracks.clear();
    for (const t of L.tracks) {
      this.tracks.moveTo(t.x0, t.y).lineTo(t.x1, t.y).stroke({ width: 8, color: swatch.brown.line });
      for (let x = t.x0; x < t.x1; x += 32)
        this.tracks
          .moveTo(x, t.y - 10)
          .lineTo(x + 8, t.y + 14)
          .stroke({ width: 5, color: swatch.brown.fill });
    }
    const slot = (i: number) => L.slots[i];
    this.cars.forEach((c, i) => {
      const p = slot(this.hidden !== undefined && i === this.cars.length - 1 ? i + 1 : i);
      c.position.set(p.x, p.y);
    });
    if (this.hidden !== undefined) {
      const p = slot(this.cars.length - 1);
      this.tunnel.position.set(p.x, p.y + 4);
    }
    this.choices.forEach((c, i) => c.position.set(L.choices[i].x, L.choices[i].y));
    this.replay.position.set(L.replay.x, L.replay.y);
    this.confirm.position.set(L.confirm.x, L.confirm.y);
    this.layoutHops();
    this.layoutGlow();
  }

  private layoutGlow() {
    this.glow.clear();
    this.hintsGlow.clear();
    this.selection.clear();
    if (this.done) return;
    const car = this.cars[this.targets[this.target]];
    if (this.phase === 'find') {
      // Looking for the wrong car: nothing glows until two misses, then it does.
      if (this.wrong >= 2)
        this.hintsGlow
          .roundRect(car.x - 68, car.y - 70, 136, 144, 24)
          .stroke({ width: 8, color: swatch.green.fill });
      return;
    }
    this.glow.roundRect(car.x - 60, car.y - 64, 120, 130, 22).stroke({ width: 7, color: swatch.yellow.line });
    if (this.wrong >= 2) {
      const c = this.choices[this.wantedTile()];
      this.hintsGlow
        .roundRect(c.x - 68, c.y - 68, 136, 136, 24)
        .stroke({ width: 8, color: swatch.green.fill });
    }
    if (this.selected !== null) {
      const c = this.choices[this.selected];
      this.selection
        .roundRect(c.x - 65, c.y - 65, 130, 130, 22)
        .stroke({ width: 5, color: swatch.purple.fill });
    }
  }
  /** The tile that answers the question being asked: the rule chip in the rule phase, else the choice that fits. */
  private wantedTile(): number {
    if (this.phase === 'rule' && this.rule) return this.rule.choices.indexOf(this.rule.step);
    return wantedChoice(this.sequence, this.targets, this.choiceValues, this.target);
  }

  update(dt: number) {
    this.clock += dt;
    this.nudgeLesson(dt);
    this.glow.alpha = 0.65 + 0.35 * Math.sin(this.clock * 3);
    const ring = this.ring.clear();
    const choice = this.couchOn && !this.done && this.phase !== 'find' ? this.choices[this.focus] : undefined;
    if (choice)
      ring
        .roundRect(choice.x - 76, choice.y - 76, 152, 152, 28)
        .stroke({ width: 8, color: swatch.teal.line });
  }
  destroy() {}

  /**
   * The ghost finger on the how-to card: tap the choice that fits the empty car, then on the bell levels press the green
   * button to confirm it; on the bell levels it first waits for the notes to be played.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.done || this.lesson.on) return null;
    if (this.phase === 'find') return { tap: { on: this.cars[this.targets[0]] } };
    const bell = this.plan.kind === 'bell';
    if (bell && (!this.played || this.playing)) return null;
    const want = this.wantedTile();
    if (bell && this.selected === want) return { tap: { on: this.confirm } };
    return { tap: { on: this.choices[want] } };
  }

  /** The round is over. The couch checks read this name on every game. */
  get finished() {
    return this.done;
  }

  /** Couch play: left and right move the ring along the choices; the bottom button picks the one it is on. */
  control(input: CouchControls) {
    this.couchOn = true;
    if (this.done || this.phase === 'find') return;
    for (const p of input.players) {
      const was = this.focus;
      if (p.direction === 0) this.focus = Math.min(this.choices.length - 1, this.focus + 1);
      else if (p.direction === 2) this.focus = Math.max(0, this.focus - 1);
      if (this.focus !== was && this.plan.kind === 'bell') sfx.bell(4 + this.focus * 3, 0.45);
      if (p.action) {
        if (this.phase === 'rule') this.chooseRule(this.focus);
        else this.choose(this.focus);
      }
    }
  }

  /** The "watch me" demo: look at the glowing car, then move to the choice that fits and press. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    out.players[0].active = true;
    this.botWait -= dt;
    if (this.done || this.phase === 'find' || this.botWait > 0) return out;
    const want = this.wantedTile();
    if (want === this.focus) {
      out.players[0].action = true;
      this.botWait = 1;
    } else {
      out.players[0].direction = want > this.focus ? 0 : 2;
      this.botWait = 0.45;
    }
    return out;
  }
}

export const patternTrain: GameModule = {
  id: 'pattern-train',
  liveController: true,
  name: 'Pattern Train',
  titleLine: 'game.pattern-train',
  region: 'puzzle-peaks',
  challenge: 'logic',
  skills: ['patterns', 'sequencing', 'listening'],
  bands: ['preschool', 'prek', 'school'],
  levels: (b) => rangeFor(LEVELS, b),
  describeLevel: (l) => patternPlan(l).name,
  music: STYLES.jelly,
  upright: true,
  offScreen: 'Make a clap–tap pattern together, then leave a beat for your child to fill.',
  hubIcon: () => new WigglyIcon(trainArt()),
  touchDemo: true,
  // Where preschool (1) and pre-K (3) start, the pet reads the train aloud and she reads it with the pet.
  lessons: LESSONS,
  sticker: () => trainArt(),
  create: (ctx) => {
    const plan = patternPlan(ctx.level);
    return plan.make ? new PatternMake(ctx) : plan.match ? new PatternMatch(ctx) : new PatternTrain(ctx);
  },
};
