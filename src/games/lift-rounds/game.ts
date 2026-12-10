import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { paperRect, U } from '../../art/paper';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, newTally, tally } from '../../progress/coach';
import { finish, spring, squash } from '../../ui/buttons';
import { label } from '../../ui/text';
import { STOPS, TOP, path, stopName } from '../sea-lift/logic';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { carArt, riderArt, riderKind, seatsArt, tagArt } from './art';
import { carFloor, layout, seatBox, sharedLandingButton, type Box, type Layout } from './layout';
import {
  apply,
  canGetOn,
  canWait,
  cost,
  DELIVERED,
  fewest,
  finished,
  finishWords,
  generate,
  getsOff,
  hintFor,
  hintWords,
  liftName,
  liftStop,
  onBoard,
  positionKey,
  RIDING,
  RIGHT_RIDING,
  rideAllowed,
  start,
  WAITING,
  waitingAt,
  type Action,
  type Case,
  type Lift,
  type Position,
} from './logic';

// The gameplay: a chunk of its own, loaded when a round opens. Never import ./index from here.

const BUTTONS = ['Back', 'Start over', 'Help'] as const;
const STEP_SECONDS = 0.22;
const LIFTS = ['left', 'right'] as const;
const LIFT_COLORS = { left: swatch.teal, right: swatch.purple };

type Control = { node: Container; face: Container };

function control(parent: Container, action: () => void): Control {
  const node = new Container();
  const face = new Container();
  face.eventMode = 'none';
  node.addChild(face);
  parent.addChild(node);
  onTap(node, () => {
    squash(face);
    spring(face);
    action();
  });
  return { node, face };
}

function replace(parent: Container, ...children: Container[]) {
  for (const child of parent.removeChildren()) child.destroy({ children: true });
  if (children.length) parent.addChild(...children);
}

function place(c: Control, b: Box, ...children: Container[]) {
  c.node.position.set(b.x, b.y);
  c.node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
  replace(c.face, ...children);
}

const slab = (b: Box, color: number, edge: number) =>
  new Graphics()
    .roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 14)
    .fill(color)
    .stroke({ width: 3, color: edge });

function ring(b: Box): Graphics {
  return new Graphics()
    .roundRect(-b.w / 2 + 2, -b.h / 2 + 2, b.w - 4, b.h - 4, 13)
    .stroke({ width: 6, color: swatch.yellow.line })
    .roundRect(-b.w / 2 + 6, -b.h / 2 + 6, b.w - 12, b.h - 12, 10)
    .stroke({ width: 3, color: cream });
}

interface Step {
  pos: Position;
  meter: number;
  lift: Lift;
}

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly shaft = new Graphics();
  private readonly marks = new Container();
  private readonly bar = new Container();
  private readonly note = new Container();
  private readonly cars = { left: new Container(), right: new Container() };
  private readonly liftButtons = new Map<Lift, Control>();
  private sharedRide?: Control;
  private picked: Lift = 'left';
  private motion: { lift: Lift; from: number; to: number; progress: number } | null = null;
  private readonly landings = new Map<number, Control>();
  private readonly riders: Control[];
  private readonly buttons: Control[];
  private readonly score = newTally();
  private readonly shownHints = new Set<string>();
  private readonly solved = new Map<string, Action | null>();
  private readonly case: Case;
  private readonly best: number;
  private readonly refused = new Set<'ride' | 'on' | 'water'>();
  private L: Layout;
  /** The position the rules are in; `shown` is what is drawn, a step behind while the lift moves. */
  private pos: Position;
  private shown: Position;
  private meter = 0;
  private shownMeter = 0;
  private history: Step[] = [];
  private hint: Action | null = null;
  private noteText = '';
  private busy = false;
  private done = false;
  private gen = 0;

  constructor(private readonly ctx: GameContext) {
    this.case = generate(ctx.level, ctx.rng);
    this.best = fewest(this.case);
    this.pos = start(this.case);
    this.shown = this.pos;
    this.L = layout(ctx.view, this.case.seats, this.tapSeats, this.twoLifts)!;
    ctx.stage.addChild(this.root);
    this.root.addChild(this.backdrop, this.shaft, this.marks);
    for (const stop of STOPS)
      this.landings.set(
        stop,
        control(this.root, () => this.tapLanding(stop)),
      );
    for (const lift of this.lifts) {
      this.cars[lift].eventMode = 'none';
      this.root.addChild(this.cars[lift]);
    }
    this.riders = this.case.riders.map((_, i) => control(this.root, () => this.tapRider(i)));
    this.root.addChild(this.bar, this.note);
    if (this.twoLifts) {
      for (const lift of LIFTS)
        this.liftButtons.set(
          lift,
          control(this.root, () => this.pickLift(lift)),
        );
      this.sharedRide = control(this.root, () => this.tapLanding(this.otherStop));
    }
    this.buttons = [
      control(this.root, () => this.back()),
      control(this.root, () => this.startOver()),
      control(this.root, () => this.askForHint()),
    ];
    this.noteText = this.idleNote();
    this.resize(ctx.view);
  }

  /** Level 5: riders in the car are tap targets, to step off and wait. */
  private get tapSeats() {
    return Boolean(this.case.stepOff);
  }

  private get twoLifts() {
    return this.case.starts !== undefined;
  }

  private get lifts(): readonly Lift[] {
    return this.twoLifts ? LIFTS : ['left'];
  }

  start() {
    const line = this.twoLifts
      ? 'lift-rounds.start.two'
      : this.case.stepOff
        ? 'lift-rounds.start.wait'
        : this.ctx.level === 4
          ? 'lift-rounds.start.direction'
          : this.case.seats === 3
            ? 'lift-rounds.start.three'
            : 'lift-rounds.start';
    void this.ctx.instruct(line);
  }

  private idleNote() {
    if (this.sharedRideAvailable)
      return 'Tap the numbered arrow to send the picked lift to the other lift’s landing.';
    if (this.twoLifts) return 'Pick a lift, then tap a landing. Both lifts’ stops count.';
    if (this.case.directional)
      return 'Go toward the riders’ stops. Let off the nearest rider before going farther.';
    if (this.case.stepOff)
      return 'Tap a landing to send the lift. Tap a rider at the lift to let them on, or one in the lift to let them wait.';
    if (this.ctx.level === 2 && !this.history.length)
      return 'Three wait on one landing, and only two fit. Choose who goes first.';
    return 'Tap a landing to send the lift. At the lift, tap a rider to let them on.';
  }

  // Input.

  private pickLift(lift: Lift) {
    if (this.done || this.busy) return;
    this.picked = lift;
    if (!this.hint) this.noteText = this.idleNote();
    sfx.tick();
    this.draw();
  }

  private liftAt(p: Position, stop: number): Lift | undefined {
    if (liftStop(p, this.picked) === stop) return this.picked;
    return this.lifts.find((lift) => liftStop(p, lift) === stop);
  }

  private get otherStop() {
    return liftStop(this.pos, this.picked === 'left' ? 'right' : 'left');
  }

  private get sharedRideAvailable() {
    return (
      this.twoLifts &&
      !this.busy &&
      !this.done &&
      this.otherStop !== liftStop(this.pos, this.picked) &&
      this.pos.riders.some(
        (state, i) => state === WAITING && waitingAt(this.case, this.pos, i) === this.otherStop,
      )
    );
  }

  /** Rider taps can fill a landing when the other lift is there. Its separate ride button stays free. */
  private rideTarget(stop: number): Control {
    return this.sharedRideAvailable && stop === this.otherStop ? this.sharedRide! : this.landings.get(stop)!;
  }

  private tapLanding(stop: number) {
    if (this.done || this.busy) return;
    if (stop === liftStop(this.pos, this.picked)) {
      sfx.tick();
      return;
    }
    if (!rideAllowed(this.case, this.pos, stop, this.picked)) {
      this.refuse(
        'ride',
        this.landings.get(stop)!.face,
        this.case.riders[this.pos.riders.indexOf(RIDING)].to,
      );
      return;
    }
    void this.ride(stop, this.picked);
  }

  private tapRider(i: number) {
    if (this.done || this.busy) return;
    if (this.pos.riders[i] === RIDING) {
      this.tapRiding(i);
      return;
    }
    if (this.pos.riders[i] !== WAITING) return;
    const lift = this.liftAt(this.pos, waitingAt(this.case, this.pos, i));
    if (!lift) return;
    if (!canGetOn(this.case, this.pos, i, lift)) {
      if (onBoard(this.pos, lift) >= this.case.seats) {
        this.wobble(this.riders[i].face);
        if (this.twoLifts) {
          this.noteText = `The ${liftName(lift)} is full.`;
          this.drawNote();
          void this.ctx.say('lift-rounds.full.lift', { lift: liftName(lift) });
        } else void this.ctx.say('lift-rounds.full');
      } else {
        this.refuse('on', this.riders[i].face, this.case.riders[i].to);
      }
      return;
    }
    this.record(lift);
    this.picked = lift;
    this.pos = apply(this.case, this.pos, { kind: 'on', rider: i, lift });
    this.shown = this.pos;
    sfx.pluck(4 + i, 0.2);
    this.afterMove();
  }

  /** Level 5: a rider in the car steps off onto the lift's landing to wait; never into the water. */
  private tapRiding(i: number) {
    if (!this.case.stepOff) return;
    if (!canWait(this.case, this.pos, i)) {
      this.wobble(this.riders[i].face);
      this.noteText = 'Not in the water. Riders can wait on a landing.';
      if (!this.refused.has('water')) void this.ctx.say('lift-rounds.refuse.water');
      this.refused.add('water');
      this.drawNote();
      return;
    }
    this.record();
    this.pos = apply(this.case, this.pos, { kind: 'wait', rider: i });
    this.shown = this.pos;
    sfx.pluck(2 + i, 0.2);
    void this.ctx.say('lift-rounds.wait');
    this.afterMove();
    const face = this.riders[i].face;
    face.y = -18;
    void this.ctx.tw.to(face, { y: 0 }, { duration: 0.22 });
  }

  private wobble(face: Container) {
    sfx.tick();
    this.ctx.tw.kill(face);
    void this.ctx.tw
      .to(face, { x: -8 }, { duration: 0.06 })
      .then(() => this.ctx.tw.to(face, { x: 8 }, { duration: 0.08 }))
      .then(() => this.ctx.tw.to(face, { x: 0 }, { duration: 0.06 }));
  }

  private refuse(kind: 'ride' | 'on', face: Container, destination: number) {
    this.wobble(face);
    const way = destination > this.pos.lift ? 'up' : 'down';
    if (kind === 'ride') {
      this.noteText = `Going ${way}. Stop for the nearest rider before going farther.`;
      if (!this.refused.has(kind)) void this.ctx.say('lift-rounds.refuse.ride', { way });
    } else {
      this.noteText = `This rider is going ${way} and will wait.`;
      if (!this.refused.has(kind)) void this.ctx.say('lift-rounds.refuse.on', { way });
    }
    this.refused.add(kind);
    this.drawNote();
  }

  private record(lift = this.picked) {
    this.history.push({ pos: this.pos, meter: this.meter, lift });
  }

  private afterMove() {
    this.hint = null;
    this.noteText = this.idleNote();
    this.draw();
  }

  private async ride(to: number, lift: Lift) {
    const gen = ++this.gen;
    this.record(lift);
    const from = this.pos;
    const car = this.cars[lift];
    const action = { kind: 'ride', stop: to, lift } as const;
    this.pos = apply(this.case, from, action);
    this.meter += cost(from, action);
    this.hint = null;
    this.busy = true;
    this.draw();
    let shown = from;
    for (const s of path(liftStop(from, lift), to)) {
      const motion = { lift, from: liftStop(shown, lift), to: s, progress: 0 };
      this.motion = motion;
      await this.ctx.tw.to(motion, { progress: 1 }, { duration: STEP_SECONDS, ease: (t) => t });
      if (!this.ctx.alive || gen !== this.gen) return;
      const off = getsOff(this.case, shown, s, lift);
      shown = apply(this.case, shown, { kind: 'ride', stop: s, lift });
      this.motion = null;
      car.y = this.carY(s);
      this.shown = shown;
      this.shownMeter++;
      sfx.marimba(s + 7, 0.35);
      if (s === 0) {
        sfx.splash();
        this.ctx.particles.burst(car.x, car.y - 12, {
          kind: 'ring',
          colors: [0xffffff, 0xcde6ff],
          count: 10,
          speed: [80, 200],
          gravity: 300,
          life: [0.4, 0.7],
        });
      }
      for (const i of off) {
        this.stepOff(i, s);
        void this.ctx.say('lift-rounds.off', { stop: cap(stopName(s)) });
      }
      this.drawBar();
      this.drawCars();
      this.drawMarks();
    }
    this.shown = this.pos;
    this.shownMeter = this.meter;
    this.busy = false;
    this.noteText = this.idleNote();
    this.draw();
    if (finished(this.pos)) void this.finishRound();
  }

  /** A delivered rider steps onto their landing, hops and fades away; their tag stays as a mark. */
  private stepOff(i: number, stop: number) {
    const b = this.L.landings.get(stop)!;
    const r = this.case.riders[i];
    const node = riderArt(riderKind(r.from, i), r.to, i);
    node.position.set(b.x, b.y + b.h / 2 - 8);
    this.root.addChild(node);
    void this.ctx.tw
      .to(node, { y: node.y - 20 }, { duration: 0.15 })
      .then(() => this.ctx.tw.to(node, { y: node.y + 20, alpha: 0 }, { duration: 0.6 }))
      .then(() => {
        if (!node.destroyed) node.destroy({ children: true });
      });
  }

  private back() {
    if (this.done || this.busy) return;
    const last = this.history.pop();
    sfx.tick();
    if (!last) return;
    this.restore(last.pos, last.meter, last.lift);
  }

  private startOver() {
    if (this.done || this.busy || (!this.history.length && this.picked === 'left')) return;
    sfx.whoosh();
    this.history = [];
    this.restore(start(this.case), 0);
  }

  private restore(pos: Position, meter: number, lift: Lift = 'left') {
    this.picked = lift;
    this.pos = pos;
    this.shown = pos;
    this.meter = meter;
    this.shownMeter = meter;
    this.afterMove();
  }

  restart() {
    if (this.done) return;
    // A ride in flight stops where it is: its tween never resolves, and its loop is a generation behind.
    this.gen++;
    if (this.motion) this.ctx.tw.kill(this.motion);
    this.motion = null;
    this.busy = false;
    this.history = [];
    this.restore(start(this.case), 0);
  }

  readonly hintLabel = 'Help';

  private hintHere(): Action | null {
    const key = positionKey(this.pos);
    if (!this.solved.has(key)) this.solved.set(key, hintFor(this.case, this.pos));
    return this.solved.get(key)!;
  }

  askForHint() {
    if (this.done || this.busy) return;
    sfx.tick();
    const hint = this.hintHere();
    if (!hint) return;
    this.hint = hint;
    // One hint counts once for each position; asking again with nothing changed replays it free.
    const key = positionKey(this.pos);
    if (!this.shownHints.has(key)) {
      this.shownHints.add(key);
      hinted(this.score);
    }
    const words = hintWords(this.case, hint);
    this.noteText = words.text;
    void this.ctx.say(words.line, words.slots);
    this.draw();
  }

  private async finishRound() {
    this.done = true;
    const n = this.meter;
    this.noteText = finishWords(n, this.best);
    this.draw();
    for (const [i] of this.case.riders.entries()) {
      await this.ctx.tw.wait(0.22);
      if (!this.ctx.alive) return;
      sfx.bell(3 + i * 2, 0.26);
    }
    await (n <= this.best
      ? this.ctx.say('lift-rounds.best', { n: String(n) })
      : this.ctx.say('lift-rounds.moves', { n: String(n), fewest: String(this.best) }));
    if (!this.ctx.alive) return;
    this.ctx.pet.cheer();
    // Every action is true play, so a round reports no misses; Help presses count as hints.
    this.ctx.finish(tally(this.score));
  }

  // Drawing.

  update() {
    const motion = this.motion;
    if (!motion) return;
    const from = this.carY(motion.from);
    this.cars[motion.lift].y = from + (this.carY(motion.to) - from) * motion.progress;
  }

  resize(view: View) {
    this.L = layout(view, this.case.seats, this.tapSeats, this.twoLifts) ?? this.L;
    this.drawScene(view);
    this.draw();
  }

  private drawScene(view: View) {
    const L = this.L;
    const y0 = L.stopY(0) + 20;
    const shaftTop = L.stopY(TOP) - L.pitch;
    const bottom = L.stopY(-TOP) + L.pitch * 0.7;
    // Lantern Lake at dusk: a lilac sky, the sea in bands deepening below the water line, sand at the foot of the shaft.
    const g = this.backdrop.clear();
    g.rect(0, 0, view.w, y0).fill(0xe7dcf5);
    g.rect(0, y0 * 0.55, view.w, y0 * 0.45).fill(0xf6d9d2);
    // A low evening sun beside the top stop, on the side with no landing.
    const sun = L.landings.get(TOP)!;
    g.circle(this.twoLifts ? sun.x - sun.w / 2 - 36 : 2 * L.shaftX - sun.x, sun.y, 30).fill(
      swatch.yellow.light,
    );
    const shades = [0x8fd0ef, 0x74c0e8, 0x5aaedc, 0x4797cc, 0x3a84bb];
    for (let i = 0; i < TOP; i++) g.rect(0, y0 + i * L.pitch, view.w, L.pitch + 1).fill(shades[i]);
    g.rect(0, y0 + TOP * L.pitch, view.w, view.h).fill(0x3a84bb);
    g.moveTo(0, bottom)
      .bezierCurveTo(view.w * 0.3, bottom - 14, view.w * 0.6, bottom + 12, view.w, bottom - 6)
      .lineTo(view.w, view.h)
      .lineTo(0, view.h)
      .fill(0xf3dcb0);
    g.moveTo(0, y0);
    for (let x = 0; x <= view.w; x += 60)
      g.quadraticCurveTo(x + 15, y0 - 8, x + 30, y0).quadraticCurveTo(x + 45, y0 + 8, x + 60, y0);
    g.stroke({ width: 6, color: 0xffffff });

    const s = this.shaft.clear();
    for (const lift of this.lifts) {
      const x = this.shaftX(lift);
      const half = L.car.w / 2 + (this.twoLifts ? 0 : 6);
      const rail = this.twoLifts ? LIFT_COLORS[lift] : swatch.teal;
      s.rect(x - half, shaftTop, 2 * half, bottom - shaftTop).fill({ color: 0xffffff, alpha: 0.28 });
      for (const edge of [x - half, x + half])
        paperRect(s, edge - 6, shaftTop, 12, bottom - shaftTop, 6, rail.fill, { amp: 0.5 * U, seed: edge });
      const cap = this.twoLifts ? 6 : 14;
      paperRect(s, x - half - cap, shaftTop - 8, 2 * (half + cap), 16, 8, rail.fill, {
        amp: 0.5 * U,
        seed: 5,
      });
    }
    if (L.rightShaftX !== undefined) {
      for (const stop of STOPS) {
        const floor = carFloor(L, stop);
        s.moveTo(L.shaftX + L.car.w / 2, floor).lineTo(L.rightShaftX - L.car.w / 2, floor);
      }
      s.stroke({ width: 5, color: swatch.white.line, alpha: 0.6 });
    }
  }

  private draw() {
    this.drawLandings();
    this.drawMarks();
    this.drawCars();
    this.drawRiders();
    this.drawSharedRide();
    this.drawBar();
    this.drawNote();
    this.buttons.forEach((c, i) => {
      const b = this.L.buttons[i];
      const off =
        (i === 0 && !this.history.length) ||
        (i === 1 && !this.history.length && this.picked === 'left') ||
        this.done;
      c.node.alpha = off ? 0.55 : 1;
      place(
        c,
        b,
        finish({ w: b.w, h: b.h, corner: 17 }, [swatch.brown, swatch.white, swatch.yellow][i]),
        label(BUTTONS[i], 25),
      );
    });
  }

  private drawLandings() {
    for (const stop of STOPS) {
      const b = this.L.landings.get(stop)!;
      const sw =
        stop === 0
          ? { fill: wood.fill, line: wood.line, light: wood.light }
          : stop > 0
            ? swatch.brown
            : swatch.white;
      const floor = b.h / 2 - 16;
      const g = new Graphics();
      if (this.liftAt(this.shown, stop))
        g.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 16).fill({ color: cream, alpha: 0.5 });
      g.roundRect(-b.w / 2, floor, b.w, 22, 9)
        .fill(stop < 0 ? 0xb8c2cc : sw.fill)
        .stroke({ width: 4, color: stop < 0 ? 0x7d8894 : sw.line });
      if (stop > 0)
        g.roundRect(-b.w / 2 - 2, floor - 6, b.w + 4, 12, 6)
          .fill(swatch.green.fill)
          .stroke({ width: 3, color: swatch.green.line });
      // Below the water a bubble mark, so the minus sign is never the only cue.
      const side = this.landingSide(stop);
      const ox = side * (b.w / 2 - 18);
      if (stop < 0)
        g.circle(ox, floor - 30, 6)
          .circle(ox - side * 10, floor - 44, 4)
          .stroke({ width: 3, color: 0xffffff });
      // The stop's numeral on a paper tab at the landing's outer end, under its bubble mark.
      const tab = new Graphics()
        .roundRect(-26, -20, 52, 40, 10)
        .fill(stop < 0 ? swatch.blue.light : stop === 0 ? wood.light : swatch.yellow.light)
        .stroke({
          width: 3,
          color: stop < 0 ? swatch.blue.line : stop === 0 ? wood.line : swatch.yellow.line,
        });
      const n = label(stop < 0 ? `−${-stop}` : String(stop), 28, ink);
      const tx = side * (b.w / 2 - 30);
      tab.position.set(tx, floor + 11);
      n.position.set(tx, floor + 11);
      const lit = this.hint?.kind === 'ride' && this.hint.stop === stop;
      const landing = this.landings.get(stop)!;
      const faded =
        this.case.directional &&
        !this.busy &&
        stop !== this.pos.lift &&
        !rideAllowed(this.case, this.pos, stop);
      landing.face.alpha = faded ? 0.48 : 1;
      place(landing, b, g, tab, n, ...(lit ? [ring(b)] : []));
    }
  }

  /** Delivered riders' tags stay small on their landing, along its outer edge. */
  private drawMarks() {
    const tags: Container[] = [];
    const count = new Map<number, number>();
    this.case.riders.forEach((r, i) => {
      if (this.shown.riders[i] !== DELIVERED) return;
      const b = this.L.landings.get(r.to)!;
      const k = count.get(r.to) ?? 0;
      count.set(r.to, k + 1);
      const side = this.landingSide(r.to);
      const t = tagArt(r.to, 0.55, true);
      t.position.set(b.x + side * (b.w / 2 - 80 - k * 34), b.y + b.h / 2 - 76);
      tags.push(t);
    });
    replace(this.marks, ...tags);
  }

  private landingSide(stop: number) {
    return stop % 2 === 0 ? -1 : 1;
  }

  private shaftX(lift: Lift) {
    return lift === 'right' ? this.L.rightShaftX! : this.L.shaftX;
  }

  /** The car's floor level with a landing's floor. */
  private carY(stop: number) {
    return carFloor(this.L, stop);
  }

  /** Level 5, the lift at rest: riders in the car are drawn as tap targets on their seats rather than inside the car. */
  private get seatsTappable() {
    return this.tapSeats && !this.busy && !this.done;
  }

  private drawCars() {
    for (const lift of this.lifts) this.drawCar(lift);
    this.update();
  }

  private drawCar(lift: Lift) {
    const L = this.L;
    const skin = this.twoLifts ? LIFT_COLORS[lift] : swatch.teal;
    const inside: Container[] = [carArt(L.car.w, L.car.h, this.case.seats, onBoard(this.shown, lift), skin)];
    if (this.twoLifts && this.picked === lift) {
      const glow = ring({ x: 0, y: 0, w: L.car.w + 8, h: L.car.h + 8 });
      glow.y = -L.car.h / 2;
      inside.push(glow);
    }
    let seat = 0;
    const step = (L.car.w - 20) / this.case.seats;
    this.case.riders.forEach((r, i) => {
      if (this.shown.riders[i] !== (lift === 'left' ? RIDING : RIGHT_RIDING)) return;
      if (this.seatsTappable) {
        seat++;
        return;
      }
      const thirdSeat = this.case.seats === 3;
      const node = riderArt(riderKind(r.from, i), r.to, i, thirdSeat);
      node.scale.set(Math.min(0.85, (L.car.h - 16) / (thirdSeat ? 88 : 80), step / (thirdSeat ? 80 : 64)));
      node.position.set(-L.car.w / 2 + 10 + step * (seat + 0.5), -14);
      seat++;
      inside.push(node);
    });
    const car = this.cars[lift];
    replace(car, ...inside);
    car.x = this.shaftX(lift);
    car.y = this.carY(liftStop(this.shown, lift));
  }

  private drawRiders() {
    const slotsUsed = new Map<number, number>();
    let seat = 0;
    this.case.riders.forEach((r, i) => {
      const c = this.riders[i];
      const state = this.shown.riders[i];
      const inSeat = state === RIDING && this.seatsTappable;
      c.node.visible = state === WAITING || inSeat;
      if (inSeat) {
        // Level 5: a rider in the car is a target on their seat, drawn at waiting-rider size.
        const b = seatBox(this.L, this.shown.lift, seat++);
        c.node.eventMode = 'static';
        const art = riderArt(riderKind(r.from, i), r.to, i);
        const k2 = Math.min(1.3, (b.h - 30) / 64, b.w / 84);
        art.scale.set(k2);
        art.position.set(-8 * k2, b.h / 2 - 22);
        const lit = this.hint?.kind === 'wait' && this.hint.rider === i;
        place(c, b, art, ...(lit ? [ring(b)] : []));
        return;
      }
      if (state !== WAITING) return;
      const at = waitingAt(this.case, this.shown, i);
      const k = slotsUsed.get(at) ?? 0;
      slotsUsed.set(at, k + 1);
      const b = this.L.slots.get(at)![k];
      const atLift = this.liftAt(this.shown, at) !== undefined && !this.busy && !this.done;
      // Riders on other landings are part of their landing: a tap there sends the lift.
      c.node.eventMode = atLift ? 'static' : 'none';
      const art = riderArt(riderKind(r.from, i), r.to, i);
      const k2 = Math.min(1.3, (b.h - 30) / 64, b.w / 84);
      art.scale.set(k2);
      art.position.set(-8 * k2, b.h / 2 - 22);
      const lit = this.hint?.kind === 'on' && this.hint.rider === i;
      place(c, b, ...(atLift ? [slab(b, 0xffffff, swatch.teal.line)] : []), art, ...(lit ? [ring(b)] : []));
      if (atLift) c.face.children[0].alpha = 0.55;
    });
  }

  private drawSharedRide() {
    const button = this.sharedRide;
    if (!button) return;
    button.node.visible = this.sharedRideAvailable;
    if (!button.node.visible) return;
    const stop = this.otherStop;
    const b = sharedLandingButton(this.L, this.picked, stop);
    const title = label(`${this.picked === 'left' ? '›' : '‹'} ${stop < 0 ? `−${-stop}` : stop}`, 23, ink);
    const lit = this.hint?.kind === 'ride' && this.hint.stop === stop && this.hint.lift === this.picked;
    place(
      button,
      b,
      finish({ w: b.w, h: b.h, corner: 14 }, LIFT_COLORS[this.picked]),
      title,
      ...(lit ? [ring(b)] : []),
    );
  }

  private drawBar() {
    const b = this.L.bar;
    const meter = label(`Stops: ${this.shownMeter}`, 30, ink);
    if (this.L.liftButtons) {
      this.bar.position.set(b.x, b.y);
      replace(this.bar, slab(b, swatch.white.light, swatch.teal.line), meter);
      this.drawLiftButtons(this.L.liftButtons);
      return;
    }
    const seats = seatsArt(this.case.seats, onBoard(this.shown));
    if (b.w > 300) {
      meter.position.set(-b.w / 2 + 110, 0);
      seats.position.set(b.w / 2 - 40 - (this.case.seats - 1) * 40, 0);
    } else {
      meter.position.set(0, -16);
      seats.position.set(-((this.case.seats - 1) * 40) / 2, 22);
    }
    this.bar.position.set(b.x, b.y);
    replace(this.bar, slab(b, swatch.white.light, swatch.teal.line), meter, seats);
  }

  private drawLiftButtons(boxes: readonly [Box, Box]) {
    LIFTS.forEach((lift, i) => {
      const b = boxes[i];
      const active = this.picked === lift;
      const skin = LIFT_COLORS[lift];
      const name = label(`${i === 0 ? '‹' : '›'} ${cap(liftName(lift))}`, 22, ink);
      name.y = -12;
      const seats = seatsArt(this.case.seats, onBoard(this.shown, lift));
      seats.scale.set(0.52);
      seats.position.set(-10.4, 14);
      const lit = this.hint && this.hint.kind !== 'wait' && this.hint.lift === lift && !active;
      place(
        this.liftButtons.get(lift)!,
        b,
        finish({ w: b.w, h: b.h, corner: 15 }, skin),
        name,
        seats,
        ...(active || lit ? [ring(b)] : []),
      );
    });
  }

  private drawNote() {
    const b = this.L.note;
    const t = label(this.noteText, 24, ink, '500');
    t.style.wordWrap = true;
    t.style.wordWrapWidth = b.w - 24;
    if (t.height > b.h - 12) t.scale.set((b.h - 12) / t.height);
    this.note.position.set(b.x, b.y);
    replace(this.note, slab(b, swatch.white.light, swatch.teal.line), t);
  }

  // The ghost finger and guided first play: the first action of a shortest finish, one tap at a time.

  showMove(): TouchIntent | null {
    if (this.busy) return null;
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.done || (this.twoLifts && this.busy)) return null;
    const hint = this.hintHere();
    if (!hint) return null;
    const lift = hint.kind === 'wait' ? undefined : hint.lift;
    const select = lift !== undefined && lift !== this.picked;
    const next = select
      ? this.liftButtons.get(lift)!
      : hint.kind === 'ride'
        ? this.rideTarget(hint.stop)
        : this.riders[hint.rider];
    const node = next.node;
    return { tap: { on: node }, pause: 0.35, when: () => !this.busy };
  }

  destroy() {
    this.gen++;
    if (this.motion) this.ctx.tw.kill(this.motion);
    if (!this.twoLifts) this.cars.right.destroy();
    this.root.destroy({ children: true });
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const create: GameModule['create'] = (ctx) => new Round(ctx);
