import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { playIcon } from '../../ui/icons';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  CARD_H,
  CARD_W,
  floorLength,
  floorPad,
  goSpot,
  GO_R,
  HEIGHT_PX,
  lanesOf,
  RAMP_W,
  rampPad,
  shelfLayout,
  signSpot,
  tellLayout,
  TILE_H,
  TILE_W,
  type LaneSpot,
} from './layout';
import {
  changed,
  claimWhy,
  CLAIMS,
  classifyFair,
  CONTROL,
  makeChange,
  distance,
  fairLine,
  fairRepair,
  farther,
  FLOORS,
  HEIGHTS,
  makeQuestions,
  makeShelf,
  makeStars,
  makeTell,
  MAX_DISTANCE,
  onStar,
  planFor,
  rampTouch,
  recordOf,
  sideOf,
  tally,
  tellConclusion,
  tellRepair,
  waysTo,
  type Claim,
  type FairQuestion,
  type RampEvent,
  type RampPlan,
  type Setup,
  type TellCase,
  type TrialRecord,
} from './logic';
import { carArt } from './common';
import {
  CARD_FLOOR,
  CARD_MARK,
  CARD_RULER,
  CARD_STEP,
  cardPartGlow,
  drawBadge,
  drawLaneFloor,
  drawLaneRamp,
  drawStarMarker,
  flag,
  floorGlow,
  ghostRamp,
  paintCar,
  paw,
  pulseAt,
  recordCardArt,
  signArt,
  STAR_BURST,
  tileArt,
} from './art';

/** One ramp, its floor and its car. */
class Lane extends Container {
  setup: Setup = { height: 3, floor: 'wood' };
  readonly ramp = new Container();
  readonly floorHit = new Container();
  readonly car: Container;
  private readonly art = new Graphics();
  private readonly floorArt = new Graphics();
  /** Where the floor starts and how many pixels a floor mark is. */
  rampEnd = 0;
  unit = 60;
  floorY = 0;

  constructor(color: number) {
    super();
    this.car = carArt(color);
    this.ramp.addChild(this.art);
    this.addChild(this.floorArt, this.ramp, this.floorHit, this.car);
  }

  layout(at: LaneSpot) {
    this.floorY = at.floorY;
    this.rampEnd = at.rampEnd;
    this.unit = at.unit;
    this.draw();
    this.reset();
  }

  /** Where this lane's ramp starts and ends, its floor and its unit. */
  spot(): LaneSpot {
    return { x0: this.rampEnd - RAMP_W, rampEnd: this.rampEnd, unit: this.unit, floorY: this.floorY };
  }

  draw() {
    const at = this.spot();
    drawLaneRamp(this.art.clear(), at, this.setup.height);
    const pad = rampPad(at);
    this.ramp.hitArea = new Rectangle(pad.x, pad.y, pad.w, pad.h);
    drawLaneFloor(this.floorArt.clear(), at, floorLength(at), this.setup.floor);
    const strip = floorPad(at);
    this.floorHit.hitArea = new Rectangle(strip.x, strip.y, strip.w, strip.h);
  }

  /** The car waits at the top of the ramp. */
  reset() {
    const x0 = this.rampEnd - RAMP_W;
    this.car.position.set(
      x0 + 30,
      this.floorY - this.setup.height * HEIGHT_PX + 30 * ((this.setup.height * HEIGHT_PX) / RAMP_W),
    );
    this.car.rotation = Math.atan2(this.setup.height * HEIGHT_PX, RAMP_W);
  }

  /** Down the ramp, then gliding to a stop. */
  async roll(tw: GameContext['tw']) {
    const d = distance(this.setup.height, this.setup.floor);
    sfx.whoosh();
    await tw.to(
      this.car,
      { x: this.rampEnd, y: this.floorY },
      { duration: 0.35 + this.setup.height * 0.05, ease: ease.inQuad },
    );
    this.car.rotation = 0;
    await tw.to(
      this.car,
      { x: this.rampEnd + d * this.unit },
      { duration: 0.4 + d * 0.12, ease: ease.outQuad },
    );
    return d;
  }
}

class RampRace implements Game {
  readonly plan: RampPlan;
  readonly lanes: Lane[] = [];
  readonly go: RoundButton;
  index = -1;
  rolls = 0;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /**
   * The next question's, pair's or case's instruction, waiting behind the last right answer's lesson line (U7 R4); `askGen`
   * drops a stale wait.
   */
  waiting: { id: LineId; vars?: LineVars } | null = null;
  private askGen = 0;
  stars: number[] = [];
  questions: FairQuestion[] = [];
  /** Trial Shelf: each pair's first height, the cards so far, the paw she placed (in marks) and where the pair is. */
  shelfStarts: number[] = [];
  changeStarts: Setup[] = [];
  records: TrialRecord[] = [];
  guess: { side: 'before' | 'past'; at: number } | null = null;
  phase: 'first' | 'change' | 'ask' = 'first';
  /** What each pair counted, so misses and hints come from `tally`. */
  events: RampEvent[][] = [];
  ring = false;
  readonly cards: Container[] = [];
  readonly guessHit = new Container();
  /** What can we tell?: the two cases, the step, the selected claim tile, and the tile help once per claim step. */
  tellCases: TellCase[] = [];
  step: 'claim' | 'repair' = 'claim';
  claim: Claim | null = null;
  claimGlow = false;
  readonly tiles: Container[] = [];
  /** The card part a wrong claim's line names pulses on both cards until this clock time. */
  private pulse: { part: 'ramp' | 'floor'; until: number } | null = null;
  private readonly over = new Graphics();

  private readonly backdrop: Backdrop;
  private readonly star = new Graphics();
  private readonly sign = new Container();
  private readonly glow = new Graphics();
  private readonly marks = new Graphics();
  private readonly badge = new Graphics();
  private view: View;
  private wrongs = 0;
  private hint: Setup | null = null;
  /** Fair mode: the corrective glow is on for this question (from the second unfair Check until `next()`). */
  private fairGlow = false;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.backdrop = new Backdrop(
      {
        sky: [0xcde6ff, 0xf6fbff],
        hills: [0xd6f5c8, 0xc8ecb0],
        horizon: 0.4,
        clouds: 2,
        sun: true,
        seed: 95,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.star.eventMode = 'none';
    this.sign.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.sign);
    const two = this.plan.mode === 'fair' || this.plan.mode === 'change' || this.plan.mode === 'tell';
    for (const color of two ? [swatch.blue.fill, swatch.orange.fill] : [swatch.blue.fill]) {
      const lane = new Lane(color);
      if (this.plan.mode === 'height') lane.setup = { height: 2, floor: 'wood' };
      onTap(lane.ramp, () => this.cycleHeight(lane), { cooldown: 250 });
      onTap(lane.floorHit, () => this.cycleFloor(lane), { cooldown: 250 });
      this.lanes.push(lane);
      ctx.stage.addChild(lane);
    }
    this.go = new RoundButton(playIcon(), swatch.green, GO_R, () => void this.roll());
    this.marks.eventMode = 'none';
    this.badge.eventMode = 'none';
    this.badge.visible = false;
    ctx.stage.addChild(this.marks, this.badge);
    if (this.plan.mode === 'shelf') {
      // The guess zone lies over the floor and above it, and takes touches only while she may guess.
      onTap(this.guessHit, (e) => this.placeGuess(this.guessHit.toLocal(e.global).x), { cooldown: 200 });
      this.guessHit.eventMode = 'none';
      ctx.stage.addChild(this.guessHit);
      this.shelfStarts = makeShelf(ctx.rng);
    }
    if (this.plan.mode === 'tell') {
      CLAIMS.forEach((claim, k) => {
        const t = new Container();
        t.hitArea = new Rectangle(0, 0, TILE_W, TILE_H);
        onTap(t, () => this.selectClaim(claim), { cooldown: 200 });
        this.tiles.push(t);
        ctx.stage.addChild(t);
        void k;
      });
      this.tellCases = makeTell(ctx.rng);
    }
    this.over.eventMode = 'none';
    ctx.stage.addChild(this.star, this.glow, this.go, this.over);
    if (this.plan.mode === 'height' || this.plan.mode === 'both') this.stars = makeStars(this.plan, ctx.rng);
    if (this.plan.mode === 'fair') this.questions = makeQuestions(ctx.rng, this.plan.rounds);
    if (this.plan.mode === 'change') {
      const changes = makeChange(ctx.rng);
      this.questions = changes.map((c) => c.question);
      this.changeStarts = changes.map((c) => c.start);
    }
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const spots = lanesOf(v, this.lanes.length);
    this.lanes.forEach((l, i) => l.layout(spots[i]));
    const go = goSpot(v);
    this.go.position.set(go.x, go.y);
    const sign = signSpot(v);
    this.sign.position.set(sign.x, sign.y);
    this.drawStar();
    if (this.plan.mode === 'shelf' || this.plan.mode === 'change') this.layoutShelf();
    if (this.plan.mode === 'tell') this.layoutTell();
  }

  update(dt: number) {
    this.clock += dt;
    const g = this.glow.clear();
    if (this.hint && !this.busy) {
      // A ghost ramp at the suggested height, and the floor to choose.
      const l = this.lanes[0];
      const pulse = pulseAt(this.clock);
      ghostRamp(g, l.spot(), this.hint.height, pulse);
      if (this.hint.floor !== l.setup.floor) floorGlow(g, l.spot(), pulse);
    }
    if (this.fairGlow && !this.busy) this.drawFairGlow(g);
    if (this.plan.mode === 'tell') this.drawTellGlow(g);
    if (this.ring && this.phase === 'ask' && !this.busy && this.records.length === 2) {
      const box = this.cardBoxes()[farther(this.records[0], this.records[1])];
      const pulse = pulseAt(this.clock);
      g.roundRect(box.x - 9, box.y - 9, box.w + 18, box.h + 18, 26).stroke({
        width: 8,
        color: swatch.yellow.fill,
        alpha: 0.5 + pulse,
      });
    }
  }

  /**
   * The part of the orange lane to change next, worked out from the lanes as they are now (nothing is frozen in a
   * remembered target, so editing either lane is fine): a ghost ramp at the height to match, the floor strip, or a ring
   * around go once the pair is fair.
   */
  private drawFairGlow(g: Graphics) {
    const q = this.questions[this.index];
    const [a, b] = this.lanes;
    if (!b || (!q && this.plan.mode !== 'tell')) return;
    const pulse = pulseAt(this.clock);
    const fix = this.plan.mode === 'tell' ? tellRepair(a.setup, b.setup) : fairRepair(q, a.setup, b.setup);
    if (fix === 'ramp') {
      const height =
        b.setup.height !== a.setup.height
          ? a.setup.height
          : HEIGHTS[(HEIGHTS.indexOf(b.setup.height as 2 | 3 | 4) + 1) % HEIGHTS.length];
      ghostRamp(g, b.spot(), height, pulse);
    } else if (fix === 'floor') {
      floorGlow(g, b.spot(), pulse);
    } else {
      g.circle(this.go.x, this.go.y, 74).stroke({ width: 7, color: swatch.yellow.fill, alpha: 0.5 + pulse });
    }
  }

  /** The ghost finger: change the ramp (and the floor where it can change) to what the question needs, then press go. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.waiting) return null;
    const move = rampTouch(
      this.plan,
      this.lanes.map((l) => l.setup),
      {
        star: this.stars[this.index],
        question: this.questions[this.index],
        rolls: this.rolls,
        records: this.records,
        guess: this.guess?.side,
        step: this.step,
        claim: this.claim,
      },
    );
    if (!move) return null;
    if (move === 'go') return { tap: { on: this.go } };
    if ('claim' in move)
      return {
        tap: { on: this.tiles[CLAIMS.indexOf(move.claim)], x: TILE_W / 2, y: TILE_H / 2 },
        pause: 0.4,
      };
    if ('card' in move) return { tap: { on: this.cards[move.card], x: CARD_W / 2, y: CARD_H / 2 } };
    if ('guess' in move) {
      // The middle of the chosen side of the blue flag, a little above the floor.
      const zone = shelfLayout(this.view, this.records[0].stop, this.lanes.length).guess[move.guess];
      return { tap: { on: this.guessHit, x: zone.x + zone.w / 2, y: this.lanes[0].floorY - 40 }, pause: 0.4 };
    }
    const lane = this.lanes[move.lane];
    // The hand lands on the slope near its foot, or on the floor strip, in the lane's own coordinates.
    return move.change === 'ramp'
      ? { tap: { on: lane.ramp, x: lane.rampEnd - RAMP_W + 40, y: lane.floorY - 25 }, pause: 0.3 }
      : { tap: { on: lane.floorHit, x: lane.rampEnd + 90, y: lane.floorY + 14 }, pause: 0.3 };
  }

  destroy() {}

  private drawStar() {
    const g = this.star.clear();
    const s = this.stars[this.index];
    if (s === undefined || this.plan.mode === 'fair' || this.plan.mode === 'explore') return;
    const l = this.lanes[0];
    drawStarMarker(g, l.rampEnd + s * l.unit, l.floorY);
  }

  private drawSign() {
    this.sign.removeChildren().forEach((c) => c.destroy({ children: true }));
    const q = this.questions[this.index];
    if (!q) return;
    this.sign.addChild(signArt(q.compare));
  }

  /**
   * The next star, question, pair or case. With `said` (the last right answer's line, still playing), it opens with input
   * open and its instruction waits for the line, her first touch or the guide (U7 R4); the round's last line is heard out.
   */
  private async next(said?: Promise<unknown>) {
    this.dropAsk();
    this.busy = true;
    this.index++;
    this.wrongs = 0;
    this.hint = null;
    this.fairGlow = false;
    for (const l of this.lanes) l.reset();
    const mode = this.plan.mode;
    const total =
      mode === 'tell'
        ? this.tellCases.length
        : mode === 'fair' || mode === 'change'
          ? this.questions.length
          : mode === 'shelf'
            ? this.shelfStarts.length
            : this.stars.length;
    if (mode !== 'explore' && this.index >= total) {
      if (said) await said;
      return void this.finale();
    }
    if (mode === 'shelf') {
      // A fresh pair: the ramp at its start height, no cards, a blue car.
      this.lanes[0].setup = { height: this.shelfStarts[this.index], floor: 'wood' };
      this.records = [];
      this.guess = null;
      this.ring = false;
      this.phase = 'first';
      this.events[this.index] = [];
      paintCar(this.lanes[0].car, swatch.blue.fill);
    }
    if (mode === 'change') {
      this.lanes[0].setup = { ...CONTROL };
      this.lanes[1].setup = { ...this.changeStarts[this.index] };
      this.records = [];
      this.ring = false;
      this.phase = 'first';
      this.events[this.index] = [];
      this.sign.visible = true;
    }
    if (mode === 'tell') return void this.startCase(said);
    this.resize(this.view);
    this.drawSign();
    this.busy = false;
    if (mode === 'explore') return this.index === 0 ? this.ctx.instruct('ramp.explore') : undefined;
    if (mode === 'shelf') return this.ask('ramp.shelf', said);
    if (mode === 'change')
      return this.ask(
        this.questions[this.index].compare === 'floor' ? 'ramp.change.floor' : 'ramp.change.height',
        said,
      );
    if (mode === 'fair')
      return this.ask(
        this.questions[this.index].compare === 'floor' ? 'ramp.fair.floor' : 'ramp.fair.height',
        said,
      );
    if (this.index === 0) return this.ctx.instruct(mode === 'height' ? 'ramp.height' : 'ramp.both');
  }

  /** The instruction, said now, or with `said` waiting for that line to end (U7 R4). */
  private ask(id: LineId, said?: Promise<unknown>) {
    if (!said) return void this.ctx.instruct(id);
    this.waiting = { id };
    const gen = this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  /** Says the waiting instruction, if there is one. A free touch while it waits hears it and goes on; Go hears it instead of rolling. */
  private askNow() {
    const w = this.waiting;
    if (!w || this.finished) return false;
    this.dropAsk();
    void this.ctx.instruct(w.id, w.vars);
    return true;
  }

  private dropAsk() {
    this.waiting = null;
    this.askGen++;
  }

  /** The guide was tapped while the next instruction waits: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** A locked control is a free nudge; while reading, all lane controls are inert. */
  private changeLocked(l: Lane): boolean {
    if (this.plan.mode === 'tell' && this.step === 'claim') return true;
    if (this.plan.mode !== 'change' && this.plan.mode !== 'tell') return false;
    if (this.plan.mode === 'change' && this.phase === 'ask') return true;
    if (l !== this.lanes[0]) return false;
    sfx.tick();
    void this.ctx.say('ramp.keepblue');
    return true;
  }

  private cycleHeight(l: Lane) {
    if (this.busy || this.finished) return;
    // A change before she has heard the question: she hears it now, and the change still happens.
    this.askNow();
    if (this.changeLocked(l)) return;
    if (this.plan.mode === 'shelf') {
      // Locked until the first card lands, so every pair really starts at 2 or 4; inert while the cards ask.
      if (this.phase === 'first') return void this.ctx.say('ramp.shelf.first');
      if (this.phase === 'ask') return;
    }
    const i = HEIGHTS.indexOf(l.setup.height as 2 | 3 | 4);
    l.setup = { ...l.setup, height: HEIGHTS[(i + 1) % HEIGHTS.length] };
    sfx.bell(3 + i, 0.2);
    l.draw();
    l.reset();
  }

  private cycleFloor(l: Lane) {
    if (
      this.busy ||
      this.finished ||
      ((this.plan.mode === 'shelf' || this.plan.mode === 'change') && this.phase === 'ask')
    )
      return;
    this.askNow();
    if (this.changeLocked(l)) return;
    if (this.plan.mode === 'height' || this.plan.mode === 'explore' || this.plan.mode === 'shelf')
      return void this.ctx.say('ramp.woodonly');
    const i = FLOORS.indexOf(l.setup.floor);
    l.setup = { ...l.setup, floor: FLOORS[(i + 1) % FLOORS.length] };
    sfx.tick();
    l.draw();
  }

  private async roll() {
    if (
      this.busy ||
      this.finished ||
      ((this.plan.mode === 'shelf' || this.plan.mode === 'change') && this.phase === 'ask')
    )
      return;
    // Go before she has heard the question: the question, never a roll to judge.
    if (this.askNow()) return;
    this.busy = true;
    const mode = this.plan.mode;
    if (mode === 'tell') return void this.tellGo();
    if (mode === 'fair' || mode === 'change') return void this.fairTest();
    if (mode === 'shelf') return void this.shelfRoll();
    const d = await this.lanes[0].roll(this.ctx.tw);
    if (mode === 'explore') {
      this.rolls++;
      await this.ctx.say('ramp.went', { n: Math.round(d * 10) / 10 });
      if (this.rolls >= this.plan.rounds) return void this.finale();
      await this.ctx.tw.wait(0.4);
      this.lanes[0].reset();
      this.busy = false;
      return;
    }
    const star = this.stars[this.index];
    if (onStar(d, star)) {
      sfx.sparkle();
      this.ctx.pet.cheer();
      this.ctx.particles.burst(this.lanes[0].car.x, this.lanes[0].car.y - 40, STAR_BURST);
      // The line starts and the same lane opens for the next star at once (U7 R4); the last star's is heard out.
      return void this.next(this.ctx.say('ramp.yay'));
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const short = d < star;
    await this.ctx.say(
      mode === 'height' ? (short ? 'ramp.short' : 'ramp.long') : short ? 'ramp.short2' : 'ramp.long2',
    );
    if (this.wrongs >= 2 && !this.hint) {
      this.hints++;
      this.hint = waysTo(star, mode === 'height' ? ['wood'] : FLOORS)[0];
      void this.ctx.say('ramp.hint');
    }
    this.lanes[0].reset();
    this.busy = false;
  }

  private async fairTest() {
    const q = this.questions[this.index];
    const [a, b] = this.lanes;
    const kind = classifyFair(q, a.setup, b.setup);
    const line = fairLine(q, kind);
    if (kind === 'same') {
      // Identical lanes get a nudge, not a miss.
      await this.ctx.say(line!);
      this.busy = false;
      return;
    }
    if (line) {
      if (this.plan.mode === 'change') this.count('unfair-check');
      else this.misses++;
      this.wrongs++;
      sfx.boing();
      await this.ctx.say(line);
      if (this.wrongs >= 2 && this.plan.mode === 'fair') this.hints++;
      if (this.wrongs >= 2 && !this.fairGlow) {
        // The glow turns on once per question and is never restarted or re-announced.
        this.fairGlow = true;
        await this.ctx.say('ramp.fairhint');
      }
      this.busy = false;
      return;
    }
    const [da, db] = await Promise.all([a.roll(this.ctx.tw), b.roll(this.ctx.tw)]);
    if (this.plan.mode === 'change') {
      this.fairGlow = false;
      this.sign.visible = false;
      this.records = [recordOf(a.setup), recordOf(b.setup)];
      sfx.bell(4, 0.25);
      await Promise.all([this.slideCard(0), this.slideCard(1)]);
      a.reset();
      b.reset();
      this.phase = 'ask';
      this.busy = false;
      void this.ctx.instruct('ramp.shelf.ask');
      return;
    }
    const winner = da > db ? a : b;
    sfx.sparkle();
    this.ctx.particles.burst(winner.car.x, winner.car.y - 40, STAR_BURST);
    const what =
      q.compare === 'floor'
        ? winner.setup.floor
        : winner.setup.height === Math.max(a.setup.height, b.setup.height)
          ? 'taller ramp'
          : 'shorter ramp';
    // The lesson starts and the next question follows the beat, the lesson playing over it (U7 R4).
    const said = this.ctx.say('ramp.fairyay', { what });
    await this.ctx.tw.wait(0.4);
    // Back to the same start for the next question.
    for (const l of this.lanes) l.setup = { height: 3, floor: 'wood' };
    return void this.next(said);
  }

  /** Log an event for this pair (or tell step, the newest list); misses and hints are always the lists' `tally`. */
  private count(e: RampEvent) {
    this.events[this.events.length - 1].push(e);
    const counts = this.events.map(tally);
    this.misses = counts.reduce((n, c) => n + c.misses, 0);
    this.hints = counts.reduce((n, c) => n + c.hints, 0);
  }

  /** Trial Shelf: the first roll fills card A; the second, at a different height, fills card B; then the cards ask. */
  private async shelfRoll() {
    const lane = this.lanes[0];
    const second = this.phase === 'change';
    if (second && lane.setup.height === this.records[0].setup.height) {
      // The same ramp again teaches nothing new: a nudge, never a miss, and nothing rolls.
      this.count('free');
      await this.ctx.say('ramp.shelf.same');
      this.busy = false;
      return;
    }
    this.guessHit.eventMode = 'none';
    await lane.roll(this.ctx.tw);
    this.records.push(recordOf(lane.setup, second ? this.guess?.side : undefined));
    // One landing note acknowledges the stop; it never judges.
    sfx.bell(second ? 4 : 2, 0.25);
    this.drawMarks();
    await this.slideCard(this.records.length - 1);
    await this.ctx.tw.wait(0.3);
    lane.reset();
    if (!second) {
      this.phase = 'change';
      paintCar(lane.car, swatch.orange.fill);
      this.guessHit.eventMode = 'static';
      this.busy = false;
      return void this.ctx.instruct('ramp.shelf.change');
    }
    // The lane's flags and paw clear: the cards are now the only record.
    const [a, b] = this.records;
    const guess = this.guess?.side;
    this.guess = null;
    this.phase = 'ask';
    this.drawMarks();
    this.badge.visible = true;
    if (guess) {
      const side = sideOf(b.stop, a.stop);
      await this.ctx.say(guess === side ? 'ramp.guess.right' : 'ramp.guess.new', { side, guess });
    }
    this.busy = false;
    void this.ctx.instruct('ramp.shelf.ask');
  }

  /** A guess is free: a paw where she tapped, moved by the next tap, before or past the blue flag. */
  private placeGuess(x: number) {
    if (this.busy || this.finished || this.phase !== 'change' || !this.records[0]) return;
    this.askNow();
    const l = this.lanes[0];
    const at = Math.max(0, Math.min(MAX_DISTANCE, (x - l.rampEnd) / l.unit));
    this.guess = { side: sideOf(at, this.records[0].stop), at };
    this.count('free');
    sfx.tick();
    this.drawMarks();
  }

  private async tapCard(i: 0 | 1) {
    if (this.plan.mode === 'tell') return void this.replayTellCard(i);
    if (this.busy || this.finished || this.phase !== 'ask' || this.records.length < 2) return;
    this.busy = true;
    const [a, b] = this.records;
    const right = farther(a, b);
    const card = this.cards[i];
    if (i === right) {
      let said: Promise<void>;
      this.count('free');
      sfx.sparkle();
      this.ctx.pet.cheer();
      this.ctx.particles.burst(card.x + CARD_W / 2, card.y + CARD_H / 2, STAR_BURST);
      if (this.plan.mode === 'change') {
        const winner = this.records[right].setup;
        const what =
          this.questions[this.index].compare === 'floor'
            ? winner.floor
            : winner.height === Math.max(a.setup.height, b.setup.height)
              ? 'taller ramp'
              : 'shorter ramp';
        said = this.ctx.say('ramp.fairyay', { what });
      } else said = this.ctx.say('ramp.shelf.yay', { what: 'taller' });
      // The lesson plays over the cards' exit and the next pair (U7 R4).
      this.badge.visible = false;
      await Promise.all(
        this.cards.splice(0).map(async (c) => {
          await this.ctx.tw.to(c, { x: this.view.w + 40 }, { duration: 0.35, ease: ease.inQuad });
          c.destroy({ children: true });
        }),
      );
      return void this.next(said);
    }
    this.count('wrong-card');
    sfx.boing();
    // Both cards replay at once: each mini car slides from its ramp to its flag.
    await Promise.all([
      this.ctx.say('ramp.shelf.wrong'),
      ...this.cards.map((c, k) => this.replayCard(c, this.records[k])),
    ]);
    if (!this.ring && this.events[this.index].filter((e) => e === 'wrong-card').length >= 2) {
      this.ring = true;
      await this.ctx.say('ramp.shelf.hint');
    }
    this.busy = false;
  }

  private cardBoxes() {
    return shelfLayout(this.view, this.records[0]?.stop ?? 0, this.lanes.length).cards;
  }

  /** Cards sit at their slots and the guess zone over the floor; flags and the paw are redrawn from marks. */
  private layoutShelf() {
    const L = shelfLayout(this.view, this.records[0]?.stop ?? 0, this.lanes.length);
    this.cards.forEach((c, k) => c.position.set(L.cards[k].x, L.cards[k].y));
    const z = L.guess;
    this.guessHit.hitArea = new Rectangle(z.before.x, z.before.y, z.before.w + z.past.w, z.before.h);
    drawBadge(this.badge.clear(), L.badge);
    this.drawMarks();
  }

  /** On the lane floor while she changes the ramp: each card's flag and her paw. Cleared once the cards ask. */
  private drawMarks() {
    const g = this.marks.clear();
    if (this.plan.mode !== 'shelf' || this.phase === 'ask') return;
    const l = this.lanes[0];
    this.records.forEach((r, k) =>
      flag(g, l.rampEnd + r.stop * l.unit, l.floorY, 70, k ? swatch.orange.fill : swatch.blue.fill),
    );
    if (this.guess) paw(g, l.rampEnd + this.guess.at * l.unit, l.floorY - 44, 18);
  }

  /** One record card: a color stripe with its car, the ramp at its height, the floor, and a ruler with the flag at the stop. */
  private cardArt(k: 0 | 1, r: TrialRecord): Container {
    const c = recordCardArt(k ? swatch.orange.fill : swatch.blue.fill, r, this.records[0]?.stop);
    c.hitArea = new Rectangle(0, 0, CARD_W, CARD_H);
    onTap(c, () => void this.tapCard(k), { cooldown: 250 });
    return c;
  }

  private async slideCard(k: number) {
    const card = this.cardArt(k as 0 | 1, this.records[k]);
    const box = this.cardBoxes()[k];
    card.position.set(this.view.w + 20, box.y);
    this.cards[k] = card;
    this.ctx.stage.addChild(card);
    this.ctx.stage.addChild(this.over);
    await this.ctx.tw.to(card, { x: box.x }, { duration: 0.4, ease: ease.outQuad });
    // A resize mid-slide moved the shelf: land where it is now.
    if (!card.destroyed) card.position.set(this.cardBoxes()[k].x, this.cardBoxes()[k].y);
  }

  private async replayCard(c: Container, r: TrialRecord) {
    const mini = c.getChildByLabel('mini');
    if (!mini) return;
    mini.position.set(60, CARD_FLOOR - r.setup.height * CARD_STEP);
    await this.ctx.tw.to(mini, { x: 126, y: CARD_FLOOR }, { duration: 0.3, ease: ease.inQuad });
    await this.ctx.tw.to(mini, { x: CARD_RULER + r.stop * CARD_MARK }, { duration: 0.6, ease: ease.outQuad });
  }

  /** What can we tell?: a case starts with both cards sliding onto the shelf and replaying once, the lanes hidden. */
  private async startCase(said?: Promise<unknown>) {
    const c = this.tellCases[this.index];
    this.records = [recordOf(c.a), recordOf(c.b)];
    this.resize(this.view);
    this.openClaim();
    sfx.bell(3, 0.2);
    await Promise.all([this.slideCard(0), this.slideCard(1)]);
    await Promise.all(this.cards.map((card, k) => this.replayCard(card, this.records[k])));
    this.busy = false;
    this.ask('ramp.tell.ask', said);
  }

  /** A claim step: its own events list and help, the tiles up and the lanes hidden and inert. */
  private openClaim() {
    this.step = 'claim';
    this.claim = null;
    this.claimGlow = false;
    this.fairGlow = false;
    this.pulse = null;
    this.events.push([]);
    for (const l of this.lanes) l.visible = false;
    for (const t of this.tiles) t.visible = true;
    this.drawTiles();
  }

  /** Touching a tile selects it and speaks its claim; free. */
  private selectClaim(claim: Claim) {
    if (this.busy || this.finished || this.step !== 'claim') return;
    // Chosen before she has heard the question: it is chosen, and she hears the question in place of its name.
    const asked = this.askNow();
    this.claim = claim;
    this.count('free');
    sfx.tick();
    this.drawTiles();
    if (!asked) void this.ctx.say(`ramp.claim.${claim}`);
  }

  /** A card replays its roll; free, and only while she reads the cards. */
  private async replayTellCard(i: 0 | 1) {
    if (this.busy || this.finished || this.step !== 'claim' || !this.cards[i]) return;
    this.askNow();
    this.busy = true;
    this.count('free');
    await this.replayCard(this.cards[i], this.records[i]);
    this.busy = false;
  }

  /** Go checks the selected claim, or in a repair, the orange lane. */
  private async tellGo() {
    const [ra, rb] = this.records;
    if (this.step === 'repair') return void this.tellRepairGo();
    if (!this.claim) {
      await this.ctx.say('ramp.tell.pick');
      this.busy = false;
      return;
    }
    const actual = changed(ra.setup, rb.setup) as Claim;
    const why = claimWhy(this.claim, actual);
    if (why) {
      this.count('wrong-claim');
      sfx.boing();
      this.pulse = {
        part: why === 'floorsame' || why === 'floorsdiffer' ? 'floor' : 'ramp',
        until: this.clock + 2.6,
      };
      await this.ctx.say(`ramp.why.${why}`);
      if (
        !this.claimGlow &&
        this.events[this.events.length - 1].filter((e) => e === 'wrong-claim').length >= 2
      ) {
        this.claimGlow = true;
        await this.ctx.say('ramp.tell.hint');
      }
      this.busy = false;
      return;
    }
    sfx.sparkle();
    this.ctx.pet.cheer();
    const right = this.tiles[CLAIMS.indexOf(actual)];
    this.ctx.particles.burst(right.x + TILE_W / 2, right.y + TILE_H / 2, STAR_BURST);
    this.claimGlow = false;
    this.pulse = null;
    if (actual === 'both') {
      await this.ctx.say('ramp.tell.both');
      return void this.openRepair();
    }
    const end = tellConclusion(ra.setup, rb.setup)!;
    // The conclusion starts and plays over the cards' exit and the next case (U7 R4).
    const said =
      end.line === 'floor'
        ? this.ctx.say('ramp.tell.floor', { floor: end.floor })
        : this.ctx.say('ramp.tell.height', { what: end.what });
    await Promise.all(
      this.cards.splice(0).map(async (c) => {
        await this.ctx.tw.to(c, { x: this.view.w + 40 }, { duration: 0.35, ease: ease.inQuad });
        c.destroy({ children: true });
      }),
    );
    return void this.next(said);
  }

  /** A repair step: the tiles hide, lane A shows card A's setup (locked) and lane B starts at card B's. */
  private openRepair() {
    this.step = 'repair';
    this.fairGlow = false;
    this.events.push([]);
    for (const t of this.tiles) t.visible = false;
    const [a, b] = this.lanes;
    a.setup = { ...this.records[0].setup };
    b.setup = { ...this.records[1].setup };
    for (const l of this.lanes) {
      l.visible = true;
      l.draw();
      l.reset();
    }
    this.busy = false;
    void this.ctx.instruct('ramp.tell.fix');
  }

  /** Identical lanes are a nudge; lanes that still differ in both are a miss; one difference rolls and replaces card B. */
  private async tellRepairGo() {
    const [a, b] = this.lanes;
    const c = changed(a.setup, b.setup);
    if (c === 'none') {
      await this.ctx.say('ramp.same.tell');
      this.busy = false;
      return;
    }
    if (c === 'both') {
      this.count('tell-unfair');
      sfx.boing();
      await this.ctx.say('ramp.unfair.tell');
      if (
        !this.fairGlow &&
        this.events[this.events.length - 1].filter((e) => e === 'tell-unfair').length >= 2
      ) {
        this.fairGlow = true;
        await this.ctx.say('ramp.fairhint');
      }
      this.busy = false;
      return;
    }
    this.fairGlow = false;
    await Promise.all([a.roll(this.ctx.tw), b.roll(this.ctx.tw)]);
    sfx.bell(4, 0.25);
    // Card A is still a true record of lane A; the old card B leaves and the new roll becomes card B.
    const old = this.cards[1];
    this.records = [this.records[0], recordOf(b.setup)];
    await this.ctx.tw.to(old, { x: this.view.w + 40 }, { duration: 0.3, ease: ease.inQuad });
    old.destroy({ children: true });
    await this.slideCard(1);
    a.reset();
    b.reset();
    this.openClaim();
    this.busy = false;
    void this.ctx.instruct('ramp.tell.again');
  }

  /** Cards on the shelf, tiles in a row under it. */
  private layoutTell() {
    const L = tellLayout(this.view);
    this.cards.forEach((c, k) => c.position.set(L.cards[k].x, L.cards[k].y));
    this.drawTiles();
  }

  /** Each tile: its two-row picture, lifted and outlined when selected; the Both tile carries a question-mark bubble. */
  private drawTiles() {
    const L = tellLayout(this.view);
    this.tiles.forEach((t, k) => {
      const claim = CLAIMS[k];
      const on = this.claim === claim;
      t.position.set(L.tiles[k].x, L.tiles[k].y - (on ? 8 : 0));
      t.removeChildren().forEach((ch) => ch.destroy());
      t.addChild(tileArt(claim, on));
    });
  }

  /** The tile help ring, and a wrong claim's named part pulsing on both cards (drawn over the cards). */
  private drawTellGlow(g: Graphics) {
    const pulse = pulseAt(this.clock);
    if (this.claimGlow && this.step === 'claim' && !this.busy && this.records.length === 2) {
      const t = this.tiles[CLAIMS.indexOf(changed(this.records[0].setup, this.records[1].setup) as Claim)];
      g.roundRect(t.x - 10, t.y - 10, TILE_W + 20, TILE_H + 20, 28).stroke({
        width: 8,
        color: swatch.yellow.fill,
        alpha: 0.5 + pulse,
      });
    }
    const o = this.over.clear();
    if (!this.pulse || this.clock > this.pulse.until || this.step !== 'claim') return;
    for (const c of this.cards) {
      if (!c || c.destroyed) continue;
      cardPartGlow(o, c, this.pulse.part, pulse);
    }
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    const mode = this.plan.mode;
    await this.ctx.say(
      mode === 'explore'
        ? 'ramp.done.explore'
        : mode === 'fair' || mode === 'change'
          ? 'ramp.done'
          : mode === 'shelf'
            ? 'ramp.done.shelf'
            : mode === 'tell'
              ? 'ramp.done.tell'
              : 'ramp.done.stars',
    );
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new RampRace(ctx);
