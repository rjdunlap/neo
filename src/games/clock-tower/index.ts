import { Circle, Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { paperCircle } from '../../art/paper';
import { Backdrop } from '../../art/scenery';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { rangeFor } from '../../progress/difficulty';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  LEVELS,
  LESSON_HALF,
  appointmentFor,
  demoAction,
  digital,
  EVENT_WORDS,
  fiveExample,
  halfLaterExample,
  hasFrom,
  hopsFor,
  hourOf,
  isInterval,
  isShift,
  laterExample,
  lengthOf,
  lengthWords,
  durationOf,
  makeTasks,
  MAX_HOURS,
  minuteChoices,
  planFor,
  copiesModel,
  requestFor,
  spoken,
  timeOf,
  visitFit,
  visitWords,
  type Appointment,
  type ClockPlan,
  type ClockTask,
  type Visit,
} from './logic';
import { R, START_CARD, STRIP, VISIT_SIGN, towerLayout } from './layout';

/** Little pictures of the day, for reading the clock. */
function eventArt(id: string): Graphics {
  const g = new Graphics();
  if (id === 'breakfast') {
    g.moveTo(-36, -4)
      .quadraticCurveTo(0, 44, 36, -4)
      .closePath()
      .fill(swatch.blue.fill)
      .stroke({ width: 4, color: swatch.blue.line });
    g.ellipse(0, -6, 34, 8).fill(swatch.yellow.light);
    g.moveTo(20, -10).lineTo(40, -36).stroke({ width: 6, color: swatch.white.line, cap: 'round' });
  } else if (id === 'school') {
    g.rect(-34, -10, 68, 44).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
    g.poly([-42, -10, 0, -40, 42, -10]).fill(swatch.red.line);
    g.rect(-8, 12, 16, 22).fill(wood.fill).circle(0, -18, 7).fill(0xffffff).stroke({ width: 2, color: ink });
  } else if (id === 'lunch') {
    g.poly([-38, 20, 0, -30, 38, 20])
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line, join: 'round' });
    g.moveTo(-28, 8)
      .lineTo(28, 8)
      .stroke({ width: 6, color: swatch.green.fill })
      .moveTo(-22, 0)
      .lineTo(22, 0)
      .stroke({ width: 5, color: swatch.red.fill });
  } else if (id === 'park') {
    g.moveTo(-30, 34)
      .lineTo(-30, -26)
      .lineTo(30, 34)
      .stroke({ width: 6, color: swatch.orange.line, cap: 'round', join: 'round' });
    g.moveTo(-30, -26).lineTo(-12, -26).lineTo(-12, 34).stroke({ width: 5, color: swatch.orange.fill });
    g.circle(26, -16, 12).fill(swatch.pink.fill).stroke({ width: 3, color: swatch.pink.line });
  } else if (id === 'bath') {
    g.roundRect(-40, -4, 80, 34, 14).fill(0xffffff).stroke({ width: 4, color: swatch.blue.line });
    for (const [x, y, r] of [
      [-20, -10, 10],
      [0, -18, 12],
      [20, -8, 9],
      [12, -30, 6],
    ])
      g.circle(x, y, r)
        .fill({ color: swatch.blue.light, alpha: 0.9 })
        .stroke({ width: 2, color: swatch.blue.fill });
  } else {
    g.roundRect(-40, 4, 80, 24, 8).fill(swatch.purple.fill).stroke({ width: 4, color: swatch.purple.line });
    g.roundRect(-40, -8, 26, 16, 6).fill(0xffffff);
    g.circle(22, -26, 14).fill(swatch.yellow.fill).circle(28, -30, 12).fill(swatch.purple.light);
  }
  return g;
}

/** Seconds of a quiet face in the lesson before a yellow long hand shows where to turn it and the pet asks. */
const LESSON_NUDGE = 6;

class ClockTower implements Game {
  readonly plan: ClockPlan;
  readonly tasks: ClockTask[];
  /** The hands the child has set: an hour 1–12 and a minute from the level's choices. */
  hour = 12;
  minute = 0;
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  readonly face = new Container();
  readonly request = new Container();
  private readonly requestHeading = label('', 26, ink);
  private readonly requestTime = label('', 38, ink);
  private readonly durationBadge = new Container();
  private readonly handKey = new Container();
  private readonly comparison = new Container();
  private readonly oldClock = new Container();
  private readonly newClock = new Container();
  private readonly exampleHand = new Graphics();
  private readonly oldTime = label('', 26, ink);
  private readonly newTime = label('', 26, ink);
  private readonly example = { hour: 0, arc: 0, arcStart: 0 };
  private readonly minuteArc = new Graphics();
  /** The interval level (10): fixed start and end clocks, an hours stepper and a half-hour toggle. */
  private readonly interval = new Container();
  private readonly startClock = new Container();
  private readonly endClock = new Container();
  private readonly startTime = label('', 30, ink);
  private readonly endTime = label('', 30, ink);
  private readonly hoursLabel = label('', 34, ink);
  private readonly summary = label('', 26, ink);
  private readonly hops = label('', 24, ink);
  private readonly halfToggle = new Container();
  private readonly halfBack = new Graphics();
  private readonly halfWord = label('+ half an hour', 28, ink);
  private readonly minusButton: RoundButton;
  private readonly plusButton: RoundButton;
  /** The hours chosen on the picker (0–3) and whether the half hour is on. */
  hours = 0;
  half = false;
  readonly bell: RoundButton;
  readonly choices: { id: string; node: Container; replay: Container; card: Container }[] = [];
  private readonly appointmentHeading = label("A friend's pretend plan", 28, ink);
  /** Preschool at level 1: a small clock showing the hour to copy, there from the start (`copiesModel`). */
  private readonly copying: boolean;
  private readonly model = new Container();
  private readonly modelFace = new Container();
  /** Level 11: the free-time sign, the time strip and the three start cards; she chooses a start, then sets it. */
  private readonly visitSign = new Container();
  private readonly visitTimes = label('', 34, ink);
  private readonly visitLength = label('', 24, ink);
  private readonly strip = new Container();
  private readonly stripArt = new Graphics();
  readonly starts: { start: number; card: Container; back: Graphics }[] = [];
  /** The start she chose that fits; until then the hands stay still. */
  chosen: number | null = null;

  private readonly backdrop: Backdrop;
  private readonly tower = new Graphics();
  private readonly hourHand = new Graphics();
  private readonly minuteHand = new Graphics();
  private readonly ghost = new Graphics();
  private readonly glow = new Graphics();
  private view: View;
  private wrongs = 0;
  private hinted = false;
  /** The next task's instruction waits behind the last right answer's line (U7 R4). */
  private unasked = false;
  /** Counts the comparisons shown, so a right answer's comparison comes off only if no newer one replaced it. */
  private compared = 0;
  /** The hand being turned, and the finger turning it. */
  private grab: { hand: 'hour' | 'minute'; id: number } | null = null;
  /** While turning, the hand follows the finger freely; it snaps on release. */
  private freeAngle: number | null = null;
  private clock = 0;
  /**
   * Level 3's lesson (docs/definitions/pet-lessons.md): `on` while it plays (no move is shown, nothing is counted), `queued` by
   * "Show me how", `wait` while she turns the long hand (a quiet face shows a yellow long hand at 6).
   */
  private readonly lesson = {
    on: false,
    queued: false,
    played: false,
    wait: null as { done: () => void; idle: number; ghost: boolean } | null,
  };
  private readonly cancelPointer = (e: PointerEvent) => {
    if (this.grab?.id === e.pointerId) this.cancel();
  };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.copying = copiesModel(ctx.band, ctx.level);
    this.tasks = makeTasks(this.plan, ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.6,
        clouds: 2,
        sun: true,
        seed: 19,
      },
      ctx.view,
    );
    this.drawFace();
    this.ghost.eventMode = 'none';
    this.minuteArc.eventMode = 'none';
    this.glow.eventMode = 'none';
    this.face.addChild(this.minuteArc, this.ghost, this.hourHand, this.minuteHand);
    this.face.addChild(new Graphics().circle(0, 0, 14).fill(ink));
    this.face.eventMode = 'static';
    this.face.hitArea = new Circle(0, 0, R + 30);
    this.face.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.face.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    this.face.on('pointerup', (e: FederatedPointerEvent) => this.up(e));
    this.face.on('pointerupoutside', (e: FederatedPointerEvent) => this.up(e));
    this.face.on('pointercancel', () => this.cancel());
    // Pixi's pointer event system listens for pointerup, but not native pointercancel.
    this.ctx.listen(window, 'pointercancel', this.cancelPointer);
    this.request.addChild(
      new Graphics().roundRect(-125, -60, 250, 120, 22).fill(cream).stroke({ width: 4, color: wood.line }),
      this.requestHeading,
      this.requestTime,
      this.durationBadge,
    );
    this.durationBadge.addChild(
      new Graphics()
        .roundRect(-48, -20, 96, 40, 12)
        .fill(swatch.yellow.light)
        .stroke({ width: 3, color: swatch.yellow.line }),
      label('+30 min', 20, ink),
    );
    this.durationBadge.position.set(60, 4);
    this.durationBadge.visible = this.plan.mode === 'half-later';
    this.requestHeading.y = this.plan.mode === 'half-later' ? -36 : -34;
    this.requestTime.position.set(this.plan.mode === 'half-later' ? -50 : 0, 4);
    const replay = label('Tap to hear again', 25, ink);
    replay.y = 42;
    this.request.addChild(replay);
    this.request.hitArea = new Rectangle(-125, -60, 250, 120);
    this.request.visible = this.plan.mode !== 'read' && this.plan.mode !== 'visit';
    onTap(this.request, () => {
      if (!this.busy && !this.finished && !this.lesson.on && !this.askNow()) void this.instruction();
    });
    // A length and shape key, so color is never the only cue for choosing a hand.
    const key = new Graphics()
      .moveTo(-90, 0)
      .lineTo(-35, 0)
      .stroke({ width: 10, color: swatch.blue.line, cap: 'round' })
      .circle(-35, 0, 10)
      .fill(swatch.blue.line);
    key
      .moveTo(-90, 44)
      .lineTo(0, 44)
      .stroke({ width: 7, color: swatch.red.line, cap: 'round' })
      .poly([-10, 44, 0, 34, 10, 44, 0, 54])
      .fill(swatch.red.line);
    this.handKey.addChild(key);
    const short = label('Short: middle', 26, ink);
    short.position.set(62, 0);
    const long = label('Long: edge', 26, ink);
    long.position.set(78, 44);
    this.handKey.addChild(short, long);
    this.appointmentHeading.visible = this.plan.mode === 'read';
    this.appointmentHeading.eventMode = 'none';
    this.handKey.visible = this.plan.mode !== 'read';
    this.handKey.eventMode = 'none';
    // Explanations take no input and leave the existing clock, sign and bell untouched.
    this.comparison.eventMode = 'none';
    this.comparison.visible = false;
    this.comparison.addChild(
      new Graphics().roundRect(-125, -80, 250, 160, 20).fill(cream).stroke({ width: 3, color: wood.line }),
    );
    const before = label('Before', 20, ink);
    before.position.set(-65, -58);
    const after = label(this.plan.mode === 'earlier' ? '−1 hour' : '+1 hour', 20, ink);
    after.position.set(65, -58);
    this.oldClock.position.set(-65, -2);
    this.oldClock.alpha = 0.5;
    this.newClock.position.set(65, -2);
    this.newClock.addChild(this.exampleHand);
    this.oldTime.position.set(-65, 55);
    this.newTime.position.set(65, 55);
    this.comparison.addChild(before, after, this.oldClock, this.newClock, this.oldTime, this.newTime);
    // The model sits where the comparison does on the later levels; it takes no touch.
    this.model.eventMode = 'none';
    this.model.visible = this.copying;
    const copy = label('Copy this clock', 22, ink);
    copy.y = -58;
    this.modelFace.y = 14;
    this.model.addChild(
      new Graphics().roundRect(-125, -80, 250, 160, 20).fill(cream).stroke({ width: 3, color: wood.line }),
      copy,
      this.modelFace,
    );
    this.bell = new RoundButton(this.bellArt(), swatch.white, 60, () => void this.check());
    this.bell.visible = this.plan.mode !== 'read';
    this.minusButton = new RoundButton(stepArt(false), swatch.white, 55, () => this.step(-1));
    this.plusButton = new RoundButton(stepArt(true), swatch.white, 55, () => this.step(1));
    this.buildInterval();
    this.buildVisit();
    ctx.stage.addChild(
      this.backdrop,
      this.tower,
      this.face,
      this.glow,
      this.bell,
      this.request,
      this.handKey,
      this.appointmentHeading,
      this.comparison,
      this.model,
      this.interval,
      this.visitSign,
      this.strip,
    );
  }

  /** Level 11's sign (tap to hear the free time again) and the strip it is drawn on; both stay hidden on other levels. */
  private buildVisit() {
    const on = this.plan.mode === 'visit';
    this.visitSign.visible = on;
    this.strip.visible = on;
    if (!on) return;
    const { w, h } = VISIT_SIGN;
    const heading = label('Our friend is free', 22, ink);
    heading.y = -32;
    this.visitTimes.y = 4;
    this.visitLength.y = 38;
    const back = new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 22)
      .fill(cream)
      .stroke({ width: 4, color: wood.line });
    back.eventMode = 'none';
    this.visitSign.addChild(back, heading, this.visitTimes, this.visitLength);
    this.visitSign.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(this.visitSign, () => {
      if (this.busy || this.finished || this.askNow()) return;
      sfx.tick();
      void this.instruction();
    });
    this.strip.eventMode = 'none';
    this.strip.addChild(this.stripArt);
  }

  /**
   * The time strip: an hour ruler from an hour before the free time to an hour after it, the free time as a green band,
   * and (once she chooses) the visit as a block above it, green where it fits inside and orange where it hangs outside.
   */
  private drawStrip(visit: Visit, start?: number) {
    for (const n of this.strip.removeChildren()) if (n !== this.stripArt) n.destroy();
    this.strip.addChild(this.stripArt);
    const from = Math.floor((visit.open - 45) / 60) * 60;
    const to = Math.ceil((visit.close + 45) / 60) * 60;
    const { w, h } = STRIP;
    const span = w - 40;
    const x = (t: number) => -span / 2 + ((t - from) / (to - from)) * span;
    const g = this.stripArt.clear();
    g.roundRect(-w / 2, -h / 2, w, h, 16)
      .fill({ color: cream, alpha: 0.92 })
      .stroke({ width: 3, color: wood.line });
    // The free time.
    g.roundRect(x(visit.open), 4, x(visit.close) - x(visit.open), 22, 8)
      .fill(swatch.green.light)
      .stroke({ width: 3, color: swatch.green.line });
    for (let t = from; t <= to; t += 15) {
      const major = t % 60 === 0;
      g.moveTo(x(t), major ? 26 : 30)
        .lineTo(x(t), 38)
        .stroke({ width: major ? 3 : 2, color: ink, alpha: major ? 0.8 : 0.35 });
      if (major) {
        const n = label(String(hourOf(t % 720)), 18, ink);
        n.position.set(x(t), -24);
        this.strip.addChild(n);
      }
    }
    if (start === undefined) return;
    // The visit she chose, above the band.
    const fits = visitFit(visit, start) === 'fits';
    const color = fits ? swatch.yellow : swatch.orange;
    g.roundRect(x(start), -14, x(start + visit.length) - x(start), 16, 6)
      .fill(fits ? color.fill : color.light)
      .stroke({ width: 3, color: color.line });
  }

  /** The three start cards for this visit: a little clock and the digital time; a tap chooses. */
  private buildStarts(visit: Visit) {
    for (const c of this.starts.splice(0)) c.card.destroy({ children: true });
    const { w, h } = START_CARD;
    for (const start of visit.starts) {
      const card = new Container();
      const back = new Graphics();
      back.eventMode = 'none';
      const clock = miniClock(hourOf(start % 720), start % 60, 36);
      clock.x = -62;
      const time = label(digital(start % 720), 36, ink);
      time.x = 42;
      card.addChild(back, clock, time);
      card.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
      onTap(card, () => void this.pickStart(start), { cooldown: 300 });
      this.starts.push({ start, card, back });
      this.ctx.stage.addChild(card);
    }
    this.paintStarts();
    this.resize(this.view);
  }

  /** Cards are plain until one is chosen; then it is outlined in yellow and the others fade. */
  private paintStarts() {
    const { w, h } = START_CARD;
    for (const c of this.starts) {
      const picked = this.chosen === c.start;
      c.back
        .clear()
        .roundRect(-w / 2, -h / 2, w, h, 20)
        .fill(picked ? swatch.yellow.light : cream)
        .stroke({ width: picked ? 7 : 4, color: picked ? swatch.yellow.line : wood.line });
      c.card.alpha = this.chosen === null || picked ? 1 : 0.45;
    }
    // The hands and bell wake up once a start is chosen.
    const setting = this.chosen !== null;
    this.face.alpha = setting ? 1 : 0.55;
    this.bell.alpha = setting ? 1 : 0.45;
  }

  private async pickStart(start: number) {
    if (this.busy || this.finished || this.chosen !== null) return;
    this.askNow();
    const visit = this.task.visit!;
    const words = visitWords(visit, start);
    this.drawStrip(visit, start);
    const fit = visitFit(visit, start);
    if (fit === 'fits') {
      this.busy = true;
      sfx.pop();
      this.chosen = start;
      this.paintStarts();
      await this.ctx.say('clock.visit.fits', words);
      this.busy = false;
      void this.instruction();
      return;
    }
    await this.wrong(fit === 'early' ? 'clock.visit.early' : 'clock.visit.late', words);
  }

  /** The level-10 picture: both clocks and the picker sit where the face would, inside the tower. */
  private buildInterval() {
    const on = isInterval(this.plan.mode);
    this.interval.visible = on;
    this.face.visible = !on;
    this.handKey.visible = this.handKey.visible && !on;
    if (!on) return;
    this.requestTime.text = '';
    this.startClock.position.set(-105, -120);
    this.endClock.position.set(105, -120);
    const starts = label('Starts', 24, ink);
    starts.position.set(-105, -236);
    const ends = label('Ends', 24, ink);
    ends.position.set(105, -236);
    this.startTime.position.set(-105, -6);
    this.endTime.position.set(105, -6);
    const arrow = new Graphics()
      .moveTo(-14, -120)
      .lineTo(14, -120)
      .stroke({ width: 6, color: wood.line, cap: 'round' })
      .poly([14, -132, 28, -120, 14, -108])
      .fill(wood.line);
    this.hops.position.set(0, 34);
    this.hops.visible = false;
    this.minusButton.position.set(-150, 100);
    this.plusButton.position.set(150, 100);
    this.hoursLabel.position.set(0, 100);
    this.halfBack.eventMode = 'none';
    this.halfWord.eventMode = 'none';
    this.halfToggle.position.set(0, 205);
    this.halfToggle.addChild(this.halfBack, this.halfWord);
    this.halfToggle.hitArea = new Rectangle(-170, -50, 340, 100);
    onTap(this.halfToggle, () => this.toggleHalf(), { cooldown: 200 });
    this.summary.position.set(0, 285);
    this.interval.addChild(
      starts,
      ends,
      this.startClock,
      this.endClock,
      arrow,
      this.startTime,
      this.endTime,
      this.hops,
      this.minusButton,
      this.hoursLabel,
      this.plusButton,
      this.halfToggle,
      this.summary,
    );
    this.refreshPicker();
  }

  /** Redraws the picker to the choices, so the words, the toggle and the sum always agree. */
  private refreshPicker() {
    this.hoursLabel.text = this.hours === 1 ? '1 hour' : `${this.hours} hours`;
    this.halfBack
      .clear()
      .roundRect(-170, -50, 340, 100, 24)
      .fill(this.half ? swatch.yellow.light : cream)
      .stroke({ width: this.half ? 6 : 4, color: this.half ? swatch.yellow.line : wood.line });
    this.halfWord.text = this.half ? '✓ half an hour' : '+ half an hour';
    this.summary.text = `That is ${lengthWords(lengthOf(this.hours, this.half))}`;
    this.minusButton.alpha = this.hours > 0 ? 1 : 0.4;
    this.plusButton.alpha = this.hours < MAX_HOURS ? 1 : 0.4;
  }

  private step(by: number) {
    if (this.busy || this.finished || !isInterval(this.plan.mode)) return;
    this.askNow();
    this.hours = Math.min(MAX_HOURS, Math.max(0, this.hours + by));
    this.refreshPicker();
  }

  private toggleHalf() {
    if (this.busy || this.finished) return;
    this.askNow();
    sfx.tick();
    this.half = !this.half;
    this.refreshPicker();
  }

  private bellArt() {
    const g = new Graphics();
    g.poly([-26, 14, -20, -14, 0, -26, 20, -14, 26, 14])
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
    g.roundRect(-32, 12, 64, 10, 5).fill(swatch.yellow.line).circle(0, 28, 7).fill(swatch.yellow.line);
    return g;
  }

  private drawFace() {
    // Paper rings with a barely-there wobble, so the rim stays round around the ticks and numbers.
    const g = new Graphics();
    paperCircle(g, 0, 0, R + 18, wood.line, { amp: 0.6, seed: 1 });
    paperCircle(g, 0, 0, R + 8, wood.fill, { amp: 0.5, seed: 2, noShadow: true });
    paperCircle(g, 0, 0, R, cream, { amp: 0.4, seed: 3, noShadow: true });
    for (let m = 0; m < 60; m++) {
      const a = (m / 60) * Math.PI * 2;
      const inner = m % 5 ? R - 12 : R - 24;
      g.moveTo(Math.sin(a) * inner, -Math.cos(a) * inner)
        .lineTo(Math.sin(a) * (R - 4), -Math.cos(a) * (R - 4))
        .stroke({ width: m % 5 ? 2 : 5, color: ink, alpha: m % 5 ? 0.4 : 0.8 });
    }
    this.face.addChild(g);
    if (this.plan.mode === 'five') {
      // Counting by fives: small helper numbers just outside the rim.
      for (let m = 5; m <= 60; m += 5) {
        const a = (m / 60) * Math.PI * 2;
        const n = label(String(m % 60), 24, ink);
        n.alpha = 0.6;
        n.position.set(Math.sin(a) * (R + 40), -Math.cos(a) * (R + 40));
        this.face.addChild(n);
      }
    }
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const n = label(String(h), 38, ink);
      n.position.set(Math.sin(a) * (R - 56), -Math.cos(a) * (R - 56));
      this.face.addChild(n);
    }
  }

  get task() {
    return this.tasks[this.index];
  }

  get shown() {
    return timeOf(this.hour, this.minute);
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const l = towerLayout(v, this.plan.mode);
    const { x: cx, y: cy, s } = l.face;
    this.face.position.set(cx, cy);
    this.face.scale.set(s);
    this.interval.position.set(cx, cy);
    // A little tower around the clock.
    this.tower
      .clear()
      .roundRect(cx - (R + 50) * s, cy - (R + 60) * s, (2 * R + 100) * s, v.h - (cy - (R + 60) * s) + 40, 30)
      .fill(0xe8dcc8)
      .stroke({ width: 6, color: wood.line });
    this.tower
      .poly([
        cx - (R + 70) * s,
        cy - (R + 56) * s,
        cx,
        cy - (R + 150) * s,
        cx + (R + 70) * s,
        cy - (R + 56) * s,
      ])
      .fill(swatch.red.fill)
      .stroke({ width: 6, color: swatch.red.line, join: 'round' });
    this.bell.position.set(l.bell.x, l.bell.y);
    this.request.position.set(l.request.x, l.request.y);
    this.handKey.position.set(l.handKey.x, l.handKey.y);
    this.comparison.position.set(l.comparison.x, l.comparison.y);
    this.model.position.set(l.comparison.x, l.comparison.y);
    this.appointmentHeading.position.set(l.heading.x, l.heading.y);
    this.choices.forEach((c, i) => c.card.position.set(l.cards[i].x, l.cards[i].y));
    this.starts.forEach((c, i) => c.card.position.set(l.cards[i].x, l.cards[i].y));
    this.visitSign.position.set(l.sign.x, l.sign.y);
    this.strip.position.set(l.strip.x, l.strip.y);
  }

  update(dt: number) {
    this.clock += dt;
    this.nudgeLesson(dt);
    this.drawHands();
    if (this.comparison.visible) {
      const a = (this.example.hour / 60) * Math.PI * 2;
      this.exampleHand
        .clear()
        .moveTo(0, 0)
        .lineTo(Math.sin(a) * 22, -Math.cos(a) * 22)
        .stroke({ width: 5, color: swatch.blue.line, cap: 'round' });
    }
    const arc = this.minuteArc.clear();
    if (this.plan.mode === 'five' && this.hinted && this.example.arc > 0) {
      const end = (this.example.arc / 60) * Math.PI * 2;
      arc
        .arc(0, 0, R + 13, -Math.PI / 2, end - Math.PI / 2)
        .stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
      arc
        .circle(Math.sin(end) * (R + 13), -Math.cos(end) * (R + 13), 9)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
    } else if ((this.plan.mode === 'half-later' || this.plan.mode === 'half') && this.example.arc > 0) {
      const start = (this.example.arcStart / 60) * Math.PI * 2 - Math.PI / 2;
      const end = start + (this.example.arc / 60) * Math.PI * 2;
      arc.arc(0, 0, R + 13, start, end).stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
      arc
        .circle(Math.cos(start) * (R + 13), Math.sin(start) * (R + 13), 6)
        .fill(swatch.blue.light)
        .stroke({ width: 3, color: swatch.blue.line });
      arc
        .circle(Math.cos(end) * (R + 13), Math.sin(end) * (R + 13), 9)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
    }
    const g = this.glow.clear();
    if (this.hinted && isInterval(this.plan.mode) && this.task && !this.busy) {
      // The controls she still has to set glow: the stepper for the hours, the toggle for the half hour.
      const length = durationOf(this.task);
      const pulse = 5 + 2 * Math.sin(this.clock * 6);
      const at = (n: Container, w: number, h: number) =>
        g
          .roundRect(this.interval.x + n.x - w / 2, this.interval.y + n.y - h / 2, w, h, 26)
          .stroke({ width: pulse, color: swatch.yellow.fill });
      if (this.hours !== Math.floor(length / 60))
        at(this.hours < Math.floor(length / 60) ? this.plusButton : this.minusButton, 130, 130);
      if (this.half !== (length % 60 === 30)) at(this.halfToggle, 350, 110);
    }
    if (this.hinted && this.plan.mode === 'visit' && this.chosen === null && !this.busy) {
      const right = this.starts.find((c) => c.start % 720 === this.task.time);
      if (right)
        g.roundRect(
          right.card.x - START_CARD.w / 2 - 9,
          right.card.y - START_CARD.h / 2 - 9,
          START_CARD.w + 18,
          START_CARD.h + 18,
          26,
        ).stroke({
          width: 6 + 2 * Math.sin(this.clock * 6),
          color: swatch.yellow.fill,
        });
    }
    if (this.hinted && this.plan.mode === 'read' && !this.busy) {
      const right = this.choices.find((c) => this.isRight(c.id));
      if (right)
        g.roundRect(right.card.x - 224, right.card.y - 79, 448, 158, 26).stroke({
          width: 6 + 2 * Math.sin(this.clock * 6),
          color: swatch.yellow.fill,
        });
    }
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    // The demo waits for the right answer's line and the next instruction, as a child hearing them would.
    if (this.busy || this.finished || this.grab || !this.task || this.unasked || this.lesson.on) return null;
    const interval = isInterval(this.plan.mode);
    const action = demoAction(
      this.plan.mode,
      interval ? this.hours : this.hour,
      interval ? (this.half ? 30 : 0) : this.minute,
      this.task,
      this.chosen !== null,
    );
    if (action.kind === 'hours')
      return { tap: { on: this.hours < action.hours ? this.plusButton : this.minusButton }, pause: 0.25 };
    if (action.kind === 'half') return { tap: { on: this.halfToggle }, pause: 0.25 };
    if (action.kind === 'pick' && this.plan.mode === 'visit') {
      const card = this.starts.find((c) => String(c.start) === action.id);
      return card ? { tap: { on: card.card }, pause: 0.2 } : null;
    }
    if (action.kind === 'pick') {
      const choice = this.choices.find((c) => c.id === action.id);
      return choice ? { tap: { on: choice.node }, pause: 0.12 } : null;
    }
    if (action.kind === 'check') return { tap: { on: this.bell }, pause: 0.12 };
    const radius = action.kind === 'minute' ? R * 0.82 : R * 0.5;
    const fromTurns =
      action.kind === 'minute' ? this.minute / 60 : ((this.hour % 12) + this.minute / 60) / 12;
    const toTurns =
      action.kind === 'minute' ? action.minute / 60 : ((action.hour % 12) + this.minute / 60) / 12;
    const spot = (turns: number) => ({
      on: this.face,
      x: Math.sin(turns * Math.PI * 2) * radius,
      y: -Math.cos(turns * Math.PI * 2) * radius,
    });
    let delta = (((toTurns - fromTurns) % 1) + 1) % 1;
    if (delta > 0.5) delta -= 1;
    const via = Math.abs(delta) >= 0.25 ? [spot(fromTurns + delta / 2), spot(toTurns)] : [spot(toTurns)];
    return { trace: spot(fromTurns), via, pause: 0.12 };
  }

  destroy() {
    this.cancel();
  }

  private drawHands() {
    // The short hand sits between numbers as the minutes pass, like a real clock's gears.
    const hourAngle =
      this.grab?.hand === 'hour' && this.freeAngle !== null
        ? this.freeAngle
        : (((this.hour % 12) + this.minute / 60) / 12) * Math.PI * 2;
    const minuteAngle =
      this.grab?.hand === 'minute' && this.freeAngle !== null
        ? this.freeAngle
        : (this.minute / 60) * Math.PI * 2;
    const hand = (g: Graphics, angle: number, len: number, width: number, color: number, lifted: boolean) => {
      g.clear()
        .moveTo(0, 0)
        .lineTo(Math.sin(angle) * len, -Math.cos(angle) * len)
        .stroke({ width: lifted ? width + 6 : width, color, cap: 'round' });
      const x = Math.sin(angle) * len,
        y = -Math.cos(angle) * len;
      if (g === this.minuteHand) g.poly([x - 12, y, x, y - 12, x + 12, y, x, y + 12]).fill(color);
      else g.circle(x, y, width * 0.9).fill(color);
    };
    hand(this.hourHand, hourAngle, R * 0.52, 18, swatch.blue.line, this.grab?.hand === 'hour');
    hand(this.minuteHand, minuteAngle, R * 0.82, 11, swatch.red.line, this.grab?.hand === 'minute');
    const ghost = this.ghost.clear();
    if (this.lesson.wait?.ghost)
      ghost
        .moveTo(0, 0)
        .lineTo(0, R * 0.82)
        .stroke({ width: 11, color: swatch.yellow.fill, alpha: 0.55, cap: 'round' });
    else if (
      this.hinted &&
      this.plan.mode !== 'read' &&
      this.task &&
      !(this.plan.mode === 'visit' && this.chosen === null)
    ) {
      const t = this.task.time;
      const ha = (((hourOf(t) % 12) + (t % 60) / 60) / 12) * Math.PI * 2;
      const ma = ((t % 60) / 60) * Math.PI * 2;
      ghost
        .moveTo(0, 0)
        .lineTo(Math.sin(ha) * R * 0.52, -Math.cos(ha) * R * 0.52)
        .stroke({ width: 18, color: swatch.yellow.fill, alpha: 0.55, cap: 'round' });
      ghost
        .moveTo(0, 0)
        .lineTo(Math.sin(ma) * R * 0.82, -Math.cos(ma) * R * 0.82)
        .stroke({ width: 11, color: swatch.yellow.fill, alpha: 0.55, cap: 'round' });
    }
  }

  private canTurn(hand: 'hour' | 'minute') {
    if (this.plan.mode === 'read' || isInterval(this.plan.mode)) return false;
    if (this.plan.mode === 'visit' && this.chosen === null) return false;
    // In the lesson she turns the long hand; the pet keeps the short one.
    if (this.lesson.wait) return hand === 'minute';
    return hand === 'hour' || this.plan.mode !== 'hour';
  }

  /** Touch the face: the outer ring takes the long hand, the middle the short one. */
  private down(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.grab || palmOnGlass()) return;
    const p = this.face.toLocal(e.global);
    const r = Math.hypot(p.x, p.y);
    const hand = r > R * 0.6 && this.canTurn('minute') ? 'minute' : 'hour';
    if (!this.canTurn(hand)) return;
    // Her first turn before the instruction was heard says it now (the turn goes on).
    this.askNow();
    this.grab = { hand, id: e.pointerId };
    this.freeAngle = Math.atan2(p.x, -p.y);
    sfx.tick();
  }

  private move(e: FederatedPointerEvent) {
    if (!this.grab || e.pointerId !== this.grab.id) return;
    const p = this.face.toLocal(e.global);
    if (!Number.isFinite(p.x)) return;
    this.freeAngle = Math.atan2(p.x, -p.y);
  }

  private up(e: FederatedPointerEvent) {
    if (!this.grab || e.pointerId !== this.grab.id) return;
    const turns = ((((this.freeAngle ?? 0) / (Math.PI * 2)) % 1) + 1) % 1;
    if (this.grab.hand === 'minute') {
      // Snap the long hand to the nearest mark this level uses.
      const choices = minuteChoices(this.plan.mode);
      const m = turns * 60;
      this.minute = choices.reduce(
        (best, c) =>
          Math.min(Math.abs(c - m), 60 - Math.abs(c - m)) <
          Math.min(Math.abs(best - m), 60 - Math.abs(best - m))
            ? c
            : best,
        choices[0],
      );
    } else {
      // The short hand's number is where it points, allowing for how far past the hour it sits.
      this.hour = Math.round(turns * 12 - this.minute / 60 + 12) % 12 || 12;
    }
    this.cancel();
    sfx.clunk();
    if (this.lesson.wait) this.lessonTurned();
  }

  private cancel() {
    this.grab = null;
    this.freeAngle = null;
  }

  /** The next task; behind `after` (a right answer's line) its instruction waits for the line or her first touch. */
  private async next(after?: Promise<void>) {
    this.busy = true;
    this.unasked = false;
    if (this.lessonDue()) await this.teachHalf();
    this.index++;
    this.wrongs = 0;
    this.hinted = false;
    // Level 6's comparison stays up while its example line plays; `right` takes it off when the line ends.
    if (!after || !isShift(this.plan.mode)) this.comparison.visible = false;
    this.example.arc = 0;
    this.example.arcStart = 0;
    if (this.index >= this.tasks.length) return void this.finale();
    const t = this.task;
    if (isInterval(this.plan.mode)) {
      this.hours = 0;
      this.half = false;
      this.hops.visible = false;
      this.startClock.removeChildren().forEach((n) => n.destroy({ children: true }));
      this.endClock.removeChildren().forEach((n) => n.destroy({ children: true }));
      this.startClock.addChild(miniClock(hourOf(t.from!), t.from! % 60, 78));
      this.endClock.addChild(miniClock(hourOf(t.time), t.time % 60, 78));
      this.startTime.text = digital(t.from!);
      this.endTime.text = digital(t.time);
      this.refreshPicker();
    } else if (this.plan.mode === 'visit') {
      const visit = t.visit!;
      this.chosen = null;
      const words = visitWords(visit);
      this.visitTimes.text = `${words.openFace} to ${words.closeFace}`;
      this.visitLength.text = `A visit takes ${words.lengthFace}`;
      this.drawStrip(visit);
      this.buildStarts(visit);
      // The hands start well away from every start on the cards.
      this.hour = (hourOf(t.time) + 6) % 12 || 12;
      this.minute = 0;
    } else if (this.plan.mode === 'read') {
      this.hour = hourOf(t.time);
      this.minute = t.time % 60;
      this.buildChoices(t.options!);
    } else if (hasFrom(this.plan.mode)) {
      this.hour = hourOf(t.from!);
      this.minute = t.from! % 60;
    } else {
      // Start somewhere else, with the long hand at 12.
      this.hour = (hourOf(t.time) + 4) % 12 || 12;
      this.minute = 0;
      if (this.copying) {
        this.modelFace.removeChildren().forEach((n) => n.destroy({ children: true }));
        this.modelFace.addChild(miniClock(hourOf(t.time), 0, 50));
      }
    }
    this.busy = false;
    const request = requestFor(this.plan.mode, t);
    this.requestHeading.text = request.heading;
    this.requestTime.text = request.time;
    if (after) {
      this.unasked = true;
      const index = this.index;
      void after.then(() => {
        if (this.index === index) this.askNow();
      });
      return;
    }
    await this.instruction();
    if (this.index === 0 && this.plan.mode !== 'read' && this.plan.mode !== 'visit')
      await this.ctx.say(this.plan.mode === 'hour' ? 'clock.control.hour' : 'clock.controls');
    if (this.index === 0 && this.plan.mode === 'five') await this.ctx.say('clock.five.zero');
  }

  /** Says the next task's instruction if it still waits behind a line; true when it did. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    void this.instruction();
    return true;
  }

  /** The guide was tapped while the next instruction waits: say that one, not the last task's. */
  sayWaitingAsk() {
    return this.askNow();
  }

  private instruction() {
    const t = this.task;
    if (this.plan.mode === 'read') return this.ctx.instruct('clock.read');
    if (this.plan.mode === 'visit') {
      const words = visitWords(t.visit!, this.chosen ?? undefined);
      return this.ctx.instruct(this.chosen === null ? 'clock.visit' : 'clock.visit.set', words);
    }
    if (isInterval(this.plan.mode))
      return this.ctx.instruct('clock.how-long', { from: spoken(t.from!), time: spoken(t.time) });
    if (hasFrom(this.plan.mode))
      return this.ctx.instruct(`clock.${this.plan.mode}`, { time: spoken(t.from!) });
    if (this.copying) return this.ctx.instruct('clock.copy', { time: spoken(t.time) });
    return this.ctx.instruct(this.plan.mode === 'hour' ? 'clock.hour' : 'clock.set', {
      time: spoken(t.time),
    });
  }

  private buildChoices(appointments: Appointment[]) {
    for (const c of this.choices.splice(0)) c.card.destroy({ children: true });
    for (const appointment of appointments) {
      const { id, time } = appointment;
      const evidence = appointmentFor(appointment);
      const card = new Container();
      const background = new Graphics()
        .roundRect(-220, -75, 440, 150, 22)
        .fill(cream)
        .stroke({ width: 4, color: wood.line });
      background.moveTo(-40, -70).lineTo(-40, 70).stroke({ width: 3, color: wood.line });
      background.eventMode = 'none';
      const node = new Container();
      node.x = -130;
      const art = eventArt(id);
      art.scale.set(1.1);
      art.y = -14;
      const name = label(evidence.event, 22, ink);
      name.y = 53;
      node.addChild(art, name);
      node.hitArea = new Rectangle(-90, -75, 180, 150);
      onTap(node, () => void this.pick(id), { cooldown: 300 });
      const replay = new Container();
      replay.x = 90;
      const clock = miniClock(hourOf(time), time % 60, 36);
      clock.x = -75;
      const timeLabel = label(evidence.time, 32, ink);
      timeLabel.position.set(44, -18);
      const hear = label('Tap to hear', 19, ink);
      hear.position.set(44, 24);
      replay.addChild(clock, timeLabel, hear);
      replay.hitArea = new Rectangle(-130, -75, 260, 150);
      onTap(replay, () => {
        if (this.busy || this.finished) return;
        this.askNow();
        sfx.tick();
        replay.alpha = 0.65;
        void this.ctx.tw.to(replay, { alpha: 1 }, { duration: 0.2 });
        void this.ctx.say('clock.appointment', { event: evidence.event, time: evidence.speech });
      });
      card.addChild(background, node, replay);
      this.choices.push({ id, node, replay, card });
      this.ctx.stage.addChild(card);
    }
    this.resize(this.view);
  }

  private isRight(id: string) {
    return this.task.options!.some(
      (appointment) => appointment.id === id && appointment.time === this.task.time,
    );
  }

  private async pick(id: string) {
    if (this.busy || this.finished) return;
    // A pick before the instruction was heard is judged; the instruction starts first, so the guide repeats this task's.
    this.askNow();
    if (this.isRight(id)) return void this.right(id);
    await this.wrong('clock.read.wrong', {});
  }

  private async check() {
    if (this.busy || this.finished || this.lesson.on) return;
    this.askNow();
    if (this.plan.mode === 'visit') {
      // The bell waits for a chosen start; before that it repeats the question.
      if (this.chosen === null) return void this.instruction();
      if (this.shown === this.task.time) return void this.right();
      return void this.wrong('clock.visit.set.wrong', {
        now: spoken(this.shown),
        start: spoken(this.task.time),
      });
    }
    if (isInterval(this.plan.mode)) {
      const chosen = lengthOf(this.hours, this.half);
      if (chosen === durationOf(this.task)) return void this.right();
      return void this.wrong(chosen === 0 ? 'clock.how-long.zero' : 'clock.how-long.wrong', {
        chosen: lengthWords(chosen),
        end: spoken((((this.task.start! + chosen) % 720) + 720) % 720),
        from: spoken(this.task.from!),
        time: spoken(this.task.time),
      });
    }
    if (this.shown === this.task.time) return void this.right();
    if (isShift(this.plan.mode))
      return void this.wrong(`clock.${this.plan.mode}.wrong`, {
        now: spoken(this.shown),
        from: spoken(this.task.from!),
      });
    if (this.plan.mode === 'half-later') {
      const e = halfLaterExample(this.task);
      return void this.wrong(e.crossesHour ? 'clock.half-later.wrong.cross' : 'clock.half-later.wrong', {
        now: spoken(this.shown),
        from: e.fromSpeech,
        time: e.toSpeech,
      });
    }
    await this.wrong(this.copying ? 'clock.copy.wrong' : 'clock.shows', {
      now: spoken(this.shown),
      time: spoken(this.task.time),
    });
  }

  private async wrong(
    line:
      | 'clock.read.wrong'
      | 'clock.later.wrong'
      | 'clock.earlier.wrong'
      | 'clock.half-later.wrong'
      | 'clock.half-later.wrong.cross'
      | 'clock.how-long.wrong'
      | 'clock.how-long.zero'
      | 'clock.visit.early'
      | 'clock.visit.late'
      | 'clock.visit.set.wrong'
      | 'clock.shows'
      | 'clock.copy.wrong',
    vars: Record<string, string>,
  ) {
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (isShift(this.plan.mode)) await (await this.explainLater(vars.now)).line;
    else if (this.plan.mode === 'half-later') {
      const e = halfLaterExample(this.task);
      this.example.arcStart = e.fromMinute;
      this.example.arc = 0;
      const sayLine = this.ctx.say(line, vars);
      await this.ctx.tw.to(this.example, { arc: e.arcMinutes }, { duration: 0.7, ease: ease.inOutSine });
      await sayLine;
    } else if (!(this.plan.mode === 'five' && this.wrongs === 2)) {
      await this.ctx.say(line, vars);
      if (this.plan.mode === 'half') await this.showWhyHalf();
    }
    if (this.wrongs >= 2 && !this.hinted) {
      this.hinted = true;
      this.hints++;
      if (this.plan.mode === 'five') {
        const example = fiveExample(this.task);
        await Promise.all([
          this.ctx.tw.to(this.example, { arc: this.task.time % 60 }, { duration: 0.8, ease: ease.linear }),
          this.ctx.say('clock.five.help', { counts: example.counts, time: example.time }),
        ]);
      } else if (isInterval(this.plan.mode)) {
        // Worked help: the hour hops from the start, then the half hour, written on the strip and counted aloud.
        const worked = hopsFor(this.task);
        this.hops.text = worked.strip;
        this.hops.visible = true;
        void this.ctx.say('clock.how-long.help', { count: worked.count });
      } else if (this.plan.mode === 'visit' && this.chosen === null)
        void this.ctx.say('clock.visit.hint', { start: spoken(this.task.time) });
      else void this.ctx.say(this.plan.mode === 'read' ? 'clock.hint.read' : 'clock.hint');
    }
    this.busy = false;
  }

  // ----- level 3: the pet's lesson, and "see why" for half past -----

  /** The lesson opens level 3's first task, and the next task after "Show me how". */
  private lessonDue() {
    if (this.plan.mode !== 'half' || this.ctx.demo) return false;
    return this.lesson.queued || (this.index === -1 && !!this.ctx.lesson && !this.lesson.played);
  }

  /** The pause sheet's "Show me how": as soon as the face is waiting for her; the task she was on comes back after it. */
  showLesson() {
    if (this.finished || this.lesson.on || this.lesson.queued || this.plan.mode !== 'half') return;
    this.lesson.queued = true;
    void this.whenFree().then(() => {
      if (this.finished || !this.lesson.queued) return;
      this.index--;
      void this.next();
    });
  }

  private async whenFree() {
    while (this.busy || this.grab) await this.ctx.tw.wait(0.2);
  }

  /**
   * Half past, on the tower's own face. Pre-K (guided): the pet sets 3 o'clock, turns the long hand halfway round to 6 while
   * the short hand slides halfway to 4 ("half past 3"); then it sets 5 o'clock and she turns the long hand to 6. School
   * (explain): the pet says why (a whole turn of the long hand is an hour, half a turn is 30 minutes, and the short hand goes
   * halfway to the next number), the sign reading 3:00 then 3:30; then she finishes 5 o'clock to 5:30. Nothing is counted.
   */
  private async teachHalf() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    this.busy = true;
    this.hinted = false;
    this.comparison.visible = false;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const { watch, yours } = LESSON_HALF;
    this.setLessonTime(watch);
    await this.ctx.teach?.(true);
    await this.ctx.say(explain ? 'clocklesson.think' : 'clocklesson.watch', { time: spoken(watch) });
    await Promise.all([
      this.ctx.say(explain ? 'clocklesson.why' : 'clocklesson.half', { time: spoken(watch + 30) }),
      this.sweepHalf(),
    ]);
    if (explain) this.requestTime.text = digital(watch + 30);
    await this.chime();
    await this.ctx.tw.wait(0.4);

    this.example.arc = 0;
    this.setLessonTime(yours);
    await new Promise<void>((done) => {
      lesson.wait = { done, idle: 0, ghost: false };
      this.busy = false;
      void this.ctx.instruct(explain ? 'clocklesson.faded' : 'clocklesson.together', {
        time: spoken(yours),
        half: spoken(yours + 30),
      });
    });
    lesson.wait = null;
    this.busy = true;
    if (explain) this.requestTime.text = digital(yours + 30);
    await this.chime();
    this.ctx.pet.cheer();
    await this.ctx.say(explain ? 'clocklesson.done' : 'clocklesson.yes', {
      time: spoken(yours + 30),
      h: hourOf(yours),
      next: (hourOf(yours) % 12) + 1,
    });
    await this.ctx.say('clocklesson.you');
    await this.ctx.teach?.(false);
    this.example.arc = 0;
    lesson.on = false;
  }

  /** The face (and the sign) at a lesson time. */
  private setLessonTime(time: number) {
    this.hour = hourOf(time);
    this.minute = time % 60;
    this.requestHeading.text = '';
    this.requestTime.text = digital(time);
  }

  /** The long hand sweeps from 12 to 6, a yellow arc behind it, and the short hand slides halfway on with it. */
  private async sweepHalf() {
    const from = this.minute;
    this.example.arcStart = from;
    this.example.arc = 0;
    // The minute is fractional only while it sweeps; it lands on 30.
    const turn = {
      get m() {
        return 0;
      },
      set m(v: number) {
        set(v);
      },
    };
    const set = (v: number) => {
      this.minute = from + v;
      this.example.arc = v;
    };
    await this.ctx.tw.to(turn, { m: 30 }, { duration: 1.6, ease: ease.inOutSine });
    set(30);
  }

  private async chime() {
    for (const s of [4, 7, 9]) {
      sfx.bell(s, 0.3);
      await this.ctx.tw.wait(0.18);
    }
  }

  /** She let go of the long hand in the lesson: at 6 the lesson goes on; anywhere else the pet says where again. */
  private lessonTurned() {
    const w = this.lesson.wait!;
    w.idle = 0;
    if (this.minute !== 30) return void this.ctx.say('clocklesson.again');
    w.ghost = false;
    this.busy = true;
    w.done();
  }

  /** A quiet face while she turns the long hand: a yellow long hand at 6 shows where, and the pet asks. Never counted. */
  private nudgeLesson(dt: number) {
    const w = this.lesson.wait;
    if (!w || this.busy || this.grab) return;
    w.idle += dt;
    if (w.idle < LESSON_NUDGE) return;
    w.idle = 0;
    w.ghost = true;
    void this.ctx.say('clocklesson.nudge');
  }

  /**
   * See why, for a wrong half past: with the long hand not at 6, a yellow arc sweeps halfway round from 12 ("half past means
   * halfway round"); with it at 6 but the short hand on the wrong number, the pet says where the short hand goes.
   */
  private async showWhyHalf() {
    const t = this.task.time;
    if (this.minute !== 30) {
      this.example.arcStart = 0;
      this.example.arc = 0;
      const said = this.ctx.say('clocklesson.whyLong');
      await this.ctx.tw.to(this.example, { arc: 30 }, { duration: 1, ease: ease.inOutSine });
      await said;
      this.example.arc = 0;
      return;
    }
    await this.ctx.say('clocklesson.whyShort', { h: hourOf(t), next: (hourOf(t) % 12) + 1 });
  }

  /** Shows the comparison and sweeps its hour hand; resolves when the sweep ends, with the line still playing. */
  private async explainLater(now?: string): Promise<{ line: Promise<void> }> {
    this.compared++;
    const mode = this.plan.mode as 'later' | 'earlier';
    const e = laterExample(this.task, mode);
    for (const node of this.oldClock.removeChildren()) node.destroy({ children: true });
    // Keep the animated hand alive when replacing the small static clock.
    this.exampleHand.removeFromParent();
    for (const node of this.newClock.removeChildren()) node.destroy({ children: true });
    this.oldClock.addChild(miniClock(hourOf(this.task.from!), e.minute, 42));
    // A separate dial avoids changing the icon/sticker's stable drawing helper.
    const face = new Graphics().circle(0, 0, 50).fill(wood.line).circle(0, 0, 42).fill(cream);
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      face.circle(Math.sin(a) * 34, -Math.cos(a) * 34, 2).fill(ink);
    }
    const ma = (e.minute / 60) * Math.PI * 2;
    face
      .moveTo(0, 0)
      .lineTo(Math.sin(ma) * 34, -Math.cos(ma) * 34)
      .stroke({ width: 3, color: swatch.red.line, cap: 'round' });
    this.newClock.addChild(face, this.exampleHand, new Graphics().circle(0, 0, 3).fill(ink));
    this.oldTime.text = e.from;
    this.newTime.text = e.to;
    this.example.hour = e.hourStart;
    this.comparison.visible = true;
    const line = this.ctx.say(now ? `clock.${mode}.wrong` : `clock.${mode}.example`, {
      now: now ?? '',
      from: e.fromSpeech,
      time: e.toSpeech,
    });
    await this.ctx.tw.to(this.example, { hour: e.hourEnd }, { duration: 0.8, ease: ease.inOutSine });
    return { line };
  }

  private async right(event?: string) {
    this.busy = true;
    this.hinted = false;
    this.unasked = false;
    const t = this.task.time;
    // The right answer's line starts and the pulse and the next task follow at once (U7 R4); level 6's example starts
    // with its sweep and the chime rings over it. Only the last task's line is heard out.
    let line: Promise<void> = Promise.resolve();
    if (isShift(this.plan.mode)) {
      line = (await this.explainLater()).line;
      const shown = this.compared;
      void line.then(() => {
        if (this.compared === shown) this.comparison.visible = false;
      });
    } else if (this.plan.mode === 'half-later') {
      const e = halfLaterExample(this.task);
      this.example.arcStart = e.fromMinute;
      this.example.arc = 0;
      line = this.ctx.say('clock.half-later.example', { from: e.fromSpeech, time: e.toSpeech });
      await this.ctx.tw.to(this.example, { arc: e.arcMinutes }, { duration: 0.7, ease: ease.inOutSine });
    }
    // The tower chimes: one dong per hour on the hour, a little tune otherwise.
    if (t % 60 === 0) {
      for (let i = 0; i < hourOf(t); i++) {
        sfx.bell(2, 0.35);
        await this.ctx.tw.wait(0.22);
      }
    } else
      for (const step of [4, 7, 9]) {
        sfx.bell(step, 0.3);
        await this.ctx.tw.wait(0.18);
      }
    this.ctx.particles.burst(this.face.x, this.face.y - R * this.face.scale.x, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch.yellow.fill],
      count: 18,
      speed: [120, 320],
      gravity: 0,
      life: [0.5, 0.9],
    });
    this.ctx.pet.cheer();
    if (event) line = this.ctx.say('clock.itis', { time: spoken(t), event: EVENT_WORDS[event] });
    else if (this.plan.mode === 'visit')
      line = this.ctx.say('clock.visit.yay', visitWords(this.task.visit!, this.chosen!));
    else if (!hasFrom(this.plan.mode)) line = this.ctx.say('clock.yay');
    if (this.index + 1 >= this.tasks.length) await line;
    const body = isInterval(this.plan.mode) ? this.interval : this.face;
    await this.ctx.tw.to(body.scale, { x: 1.04, y: 1.04 }, { duration: 0.12, ease: ease.outQuad });
    await this.ctx.tw.to(body.scale, { x: 1, y: 1 }, { duration: 0.15 });
    await this.next(line);
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say('clock.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The picker's two stepper faces: a bar, with a second bar across it for plus. */
function stepArt(plus: boolean): Graphics {
  const g = new Graphics().roundRect(-24, -5, 48, 10, 5).fill(swatch.blue.line);
  if (plus) g.roundRect(-5, -24, 10, 48, 5).fill(swatch.blue.line);
  return g;
}

/** A small clock face for the hub icon and sticker. */
function miniClock(hour: number, minute: number, r: number): Graphics {
  const g = new Graphics()
    .circle(0, 0, r + 8)
    .fill(wood.line)
    .circle(0, 0, r)
    .fill(cream);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    g.circle(Math.sin(a) * r * 0.82, -Math.cos(a) * r * 0.82, r * 0.05).fill(ink);
  }
  const ha = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  const ma = (minute / 60) * Math.PI * 2;
  g.moveTo(0, 0)
    .lineTo(Math.sin(ha) * r * 0.5, -Math.cos(ha) * r * 0.5)
    .stroke({ width: r * 0.1, color: swatch.blue.line, cap: 'round' });
  g.moveTo(0, 0)
    .lineTo(Math.sin(ma) * r * 0.8, -Math.cos(ma) * r * 0.8)
    .stroke({ width: r * 0.06, color: swatch.red.line, cap: 'round' });
  return g.circle(0, 0, r * 0.07).fill(ink);
}

class ClockIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    c.addChild(
      new Graphics()
        .roundRect(-80, -180, 160, 180, 20)
        .fill(0xe8dcc8)
        .stroke({ width: 5, color: wood.line })
        .poly([-96, -176, 0, -240, 96, -176])
        .fill(swatch.red.fill)
        .stroke({ width: 5, color: swatch.red.line, join: 'round' }),
    );
    const face = miniClock(3, 0, 58);
    face.y = -100;
    c.addChild(face);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  c.addChild(miniClock(rng.int(1, 12), rng.pick([0, 30]), 90));
  return c;
}

export const clockTower: GameModule = {
  id: 'clock-tower',
  name: 'Clock Tower',
  titleLine: 'game.clock-tower',
  region: 'cozy-village',
  challenge: 'numbers',
  skills: ['telling-time', 'daily-routines', 'number-sense'],
  bands: ['preschool', 'prek', 'school'],
  // Level 3 is where the long hand leaves 12: the pet shows half past (docs/definitions/pet-lessons.md).
  lessons: [3],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.hub,
  coplayHint: 'Look at a real clock together at mealtimes: "The short hand is on 12. Lunch time!"',
  offScreen: 'Make a paper-plate clock with a split pin and set it for bedtime, bath time and breakfast.',
  hubIcon: () => new ClockIcon(),
  sticker,
  touchDemo: true,
  upright: true,
  create: (ctx) => new ClockTower(ctx),
};
