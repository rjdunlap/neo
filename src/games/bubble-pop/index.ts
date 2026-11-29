import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { wordKey } from '../../content/words/pt-PT';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, RAINBOW, swatch, type ColorName } from '../../art/palette';
import { STYLES } from '../../audio/music';
import { stepFromUnit } from '../../audio/notes';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { Bubble, drawBubble } from './bubble';
import { BubbleBackdrop } from './backdrop';
import { LOOKS, sceneFor } from './scenes';
import { modePicture } from './mode-art';
import { TargetSignView } from './sign';
import {
  LEVELS,
  BLOW_GAP,
  blowAlong,
  bondNumbers,
  bubbleToPop,
  choosePalette,
  clearSpot,
  countRun,
  dotAsks,
  modeCardFor,
  pictureLine,
  riderFor,
  spawnSize,
  signFor,
  FRIEND_SOUND,
  FRIENDS,
  inReach,
  isRight,
  matchFaces,
  matchPair,
  matchTap,
  meant,
  partners,
  nearestShown,
  openingBubble,
  roomFor,
  planFor,
  spawnBox,
  spawnTarget,
  showsDots,
  staysPut,
  tenFor,
  TAP_REACH,
  type BubblePlan,
  type BubbleSize,
  type Friend,
  type MatchFace,
  type PictureName,
} from './logic';
import { rangeFor } from '../../progress/difficulty';

class BubblePop implements Game {
  private readonly plan: BubblePlan;
  private readonly backdrop: BubbleBackdrop;
  private readonly layer = new Container();
  /** Pop anywhere: a whole-screen layer, last in the stage, that takes the touch instead of the bubbles. */
  private readonly catcher: Container | null = null;
  /** Blow then pop: a whole-screen layer under the bubbles; a touch or a swipe on empty space blows bubbles there. */
  private readonly blower: Container | null = null;
  /** The finger that is blowing, how far it has gone since the last bubble, and where it was last. */
  private blowing: { id: number; carry: number; at: { x: number; y: number } } | null = null;
  /** Blow then pop: seconds with no bubble on the screen; a long wait lets one rise so a child who only taps is not stuck. */
  private empty = 0;
  private bubbles: Bubble[] = [];
  /** Pop anywhere: the large bubble standing still when Play is pressed, until it is popped. */
  private opening: Bubble | null = null;
  private view: View;
  private phase: 'play' | 'finale' | 'done' = 'play';
  private spawnIn = 0.2;
  private spawned = 0;
  private scored = 0;
  private misses = 0;
  private hints = 0;
  private missStreak = 0;
  private clock = 0;
  private lastNag = -10;
  private idle = 0;
  /** Friends already named aloud this round: the first of each says who it is, the rest only make their sound. */
  private readonly named = new Set<Friend | PictureName>();
  /** Size mode: the size to pop this round. */
  private readonly wantSize: BubbleSize | null = null;
  /** Color mode: the color to pop, and the colors in play (target first). */
  private target: ColorName | null = null;
  private palette: ColorName[] = [];
  /** Count mode: the numbers in the order they are popped (1, 2, 3 … unless the level starts elsewhere, counts back or skips). Dots mode: the dot counts asked for, in order. */
  private readonly run: number[] = [];
  /** How many right pops finish the round. */
  private readonly goal: number;
  private readonly sign: TargetSignView | null = null;
  /** Bonds and match modes: the bubble being held still while its partner is found. */
  held: Bubble | null = null;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.view = ctx.view;
    if (this.plan.mode === 'count') this.run = countRun(this.plan, ctx.rng);
    if (this.plan.mode === 'dots') this.run = dotAsks(this.plan, ctx.rng);
    if (this.plan.mode === 'size') this.wantSize = ctx.rng.pick(['big', 'little'] as const);
    this.goal = this.run.length || this.plan.goal;
    this.backdrop = ctx.track(new BubbleBackdrop(sceneFor(ctx.rng), ctx.view));
    const sign = signFor(this.plan, ctx.level, this.run);
    if (sign) {
      this.sign = new TargetSignView(sign);
      this.sign.resize(ctx.view);
    }
    // The sign sits under the bubbles, so the rainbow bubble floats over it.
    if (this.plan.blow) {
      this.blower = new Container();
      this.blower.hitArea = new Rectangle(0, 0, ctx.view.w, ctx.view.h);
      this.blower.eventMode = 'static';
      this.blower.on('pointerdown', this.blowStart);
      this.blower.on('globalpointermove', this.blowMove);
      for (const up of ['pointerup', 'pointerupoutside', 'pointercancel'] as const)
        this.blower.on(up, this.blowEnd);
      ctx.listen(window, 'pointercancel', this.blowEnd, true);
      ctx.listen(window, 'blur', this.blowStop);
      ctx.listen(document, 'visibilitychange', this.blowStop);
    }
    // The blowing layer sits under the bubbles, so a touch on a bubble pops it and a touch beside one blows.
    ctx.stage.addChild(
      this.backdrop,
      ...(this.sign ? [this.sign] : []),
      ...(this.blower ? [this.blower] : []),
      this.layer,
    );
    if (this.plan.anywhere) {
      this.catcher = new Container();
      this.catcher.hitArea = new Rectangle(0, 0, ctx.view.w, ctx.view.h);
      onTap(this.catcher, (e) => this.tappedAnywhere(this.layer.toLocal(e.global)), { cooldown: 150 });
      ctx.stage.addChild(this.catcher);
    }
    if (this.plan.mode === 'color') {
      this.palette = choosePalette(ctx.rng, this.plan.colors);
      this.target = this.palette[0];
    }
  }

  start() {
    const p = this.plan;
    if (p.mode === 'free')
      void this.ctx.instruct(p.anywhere ? 'bubble.anywhere' : p.blow ? 'bubble.blow' : 'bubble.free');
    if (p.anywhere) this.opening = this.spawn(undefined, 0, openingBubble(p, this.view.w, this.view.h));
    if (p.mode === 'color') {
      void this.ctx.instruct('bubble.color', { color: this.target! });
      // WL2: the target colour's word after the first instruction only; the pet's replay stays English.
      this.ctx.sayWord(wordKey('color', this.target!));
    }
    if (p.mode === 'count') {
      const step = this.run.length > 1 ? this.run[1] - this.run[0] : 1;
      const first = this.run[0];
      if (step < 0) void this.ctx.instruct('bubble.back', { n: first });
      else if (step > 1)
        void this.ctx.instruct('bubble.by', { by: step === 10 ? 'tens' : 'fives', n: first });
      else if (first > 1) void this.ctx.instruct('bubble.start', { n: first });
      else void this.ctx.instruct('bubble.count');
      this.run.forEach((n, i) => this.spawn(n, i));
    }
    if (p.mode === 'size') void this.ctx.instruct('bubble.size', { size: this.wantSize! });
    if (p.mode === 'dots') {
      void this.ctx.instruct('bubble.dots', { n: this.nextNumber });
      // One bubble of each count, so the count asked for is always showing and no two look alike.
      this.ctx.rng
        .shuffle(Array.from({ length: p.dotsTo! }, (_, i) => i + 1))
        .forEach((n, i) => this.spawn(n, i));
    }
    if (p.mode === 'match') {
      void this.ctx.instruct('bubble.match');
      matchFaces(p, this.ctx.rng).forEach((face, i) => this.spawn(face.number, i, undefined, face));
    }
    if (p.mode === 'bonds') {
      void this.ctx.instruct('bubble.bonds', { n: p.sum! });
      for (const n of bondNumbers(p.sum!, p.goal, this.ctx.rng)) this.spawn(n);
    }
  }

  resize(view: View) {
    this.view = view;
    this.backdrop.resize(view);
    this.sign?.resize(view);
    if (this.catcher) this.catcher.hitArea = new Rectangle(0, 0, view.w, view.h);
    if (this.blower) this.blower.hitArea = new Rectangle(0, 0, view.w, view.h);
    if (this.opening) {
      const o = openingBubble(this.plan, view.w, view.h);
      this.opening.position.set(o.x, o.y);
    }
  }

  /** Count mode: the number to find next. Dots mode: the dot count asked for. */
  get nextNumber(): number {
    return this.run[Math.min(this.scored, this.run.length - 1)];
  }

  update(dt: number) {
    this.clock += dt;
    const p = this.plan;
    if (this.phase === 'play' && p.blow) {
      // Nothing rises by itself while she is blowing; after a long empty wait one does, so tapping alone still plays.
      const alive = this.bubbles.some((b) => !b.popped && !b.rainbow);
      this.empty = alive || this.blowing ? 0 : this.empty + dt;
      if (this.empty > 6) {
        this.empty = 0;
        this.spawn();
      }
    } else if (this.phase === 'play' && !staysPut(p.mode)) {
      this.spawnIn -= dt;
      const alive = this.bubbles.filter((b) => !b.popped).length;
      // Pop anywhere: once she has popped, a screen with nothing to pop gets a bubble at once.
      if (p.anywhere && alive === 0) this.spawnIn = 0;
      // Pop anywhere places its opening bubble in start(); nothing rises before it.
      const ready = !p.anywhere || this.opening || this.scored > 0;
      if (ready && this.spawnIn <= 0 && alive < roomFor(p, this.scored)) {
        this.spawn();
        this.spawnIn = this.ctx.rng.range(0.35, 0.9);
      }
    }
    if (this.phase === 'play' && (p.mode === 'count' || p.mode === 'dots')) {
      // Stuck for a while? Gently point at the next number (not counted as a hint).
      this.idle += dt;
      if (this.idle > 6) {
        this.idle = 0;
        const next = this.bubbles.find((b) => b.number === this.nextNumber);
        if (next) next.glow = 2.5;
      }
    }
    if (this.phase === 'play' && p.mode === 'match' && this.held) {
      // Holding one and stuck for a while? Gently point at its partner (not counted as a hint).
      this.idle += dt;
      if (this.idle > 6) {
        this.idle = 0;
        const held = this.held;
        const partner = this.bubbles.find((b) => !b.popped && partners(held, b));
        if (partner) partner.glow = 2.5;
      }
    }
    for (const b of [...this.bubbles]) {
      if (b.popped) continue;
      b.update(dt);
      if (b === this.held || b === this.opening) continue;
      if (b.rainbow || staysPut(p.mode)) {
        this.drift(b, dt);
      } else {
        b.vx *= 1 - 1.5 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -b.r - 20) this.remove(b);
      }
    }
  }

  /** The ghost finger on the how-to card: pop what a capable child would, and the rainbow bubble last. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.phase === 'done') return null;
    const shown = this.bubbles.filter(
      (b) => !b.popped && !b.destroyed && inReach(b, this.view.w, this.view.h),
    );
    if (this.phase === 'finale') {
      const rainbow = shown.find((b) => b.rainbow);
      return rainbow ? { tap: { on: rainbow }, ...(this.catcher ? { receiver: this.catcher } : {}) } : null;
    }
    if (this.blower && !shown.some((b) => !b.rainbow)) {
      // Nothing to pop yet: blow a trail, as a capable child would, from low on the left across the middle.
      const v = this.view;
      const at = (x: number, y: number) => ({ on: this.ctx.stage, x: v.w * x, y: v.h * y });
      return { trace: at(0.3, 0.72), via: [at(0.5, 0.62), at(0.7, 0.66)], receiver: this.blower, pause: 0.4 };
    }
    const pick = bubbleToPop(
      this.plan.mode,
      shown,
      this.target,
      this.nextNumber,
      this.plan.sum,
      this.held,
      this.wantSize,
    );
    return pick ? { tap: { on: pick }, ...(this.catcher ? { receiver: this.catcher } : {}) } : null;
  }

  /** The bubbles on screen, for the pad pointer: a touch anywhere pops the nearest, so they have no listener of their own. */
  pointerSpots() {
    return this.bubbles.filter((b) => !b.popped);
  }

  destroy() {
    this.catcher?.removeAllListeners();
    this.blower?.removeAllListeners();
    this.blowing = null;
    this.bubbles = [];
  }

  /**
   * A new bubble: rising in from below (or drifting, for count and bonds), or `standing` still at a given place and size.
   * A match-mode `face` brings its own color and says whether its number is drawn as dots.
   */
  private spawn(
    number?: number,
    index = (number ?? 1) - 1,
    standing?: { x: number; y: number; r: number },
    face?: MatchFace,
    blown = false,
  ) {
    const { rng } = this.ctx;
    const p = this.plan;
    const v = this.view;
    let size: BubbleSize | undefined;
    if (p.mode === 'size') {
      const showing = this.bubbles.some((b) => !b.popped && b.size === this.wantSize);
      size = spawnSize(this.spawned, showing, this.wantSize!, rng);
    }
    const [r0, r1] = size ? p.sizes![size] : p.radius;
    const r = standing?.r ?? rng.range(r0, r1);
    let color: ColorName | null = null;
    if (p.mode === 'color') {
      const targetShowing = this.bubbles.some((b) => !b.popped && b.color === this.target);
      color = spawnTarget(this.spawned, targetShowing, rng) ? this.target : rng.pick(this.palette.slice(1));
    }
    if (staysPut(p.mode)) color = face?.color ?? RAINBOW[index % RAINBOW.length];
    const rider = p.mode === 'free' ? riderFor(rng, this.backdrop.scene) : {};

    const b = new Bubble({
      r,
      color,
      number,
      critter: rider.friend,
      picture: rider.picture,
      size,
      pips: p.mode === 'dots' || !!face?.pips,
      noGlint: p.mode === 'match',
      dots: showsDots(this.ctx.level),
      rim: LOOKS[this.backdrop.scene].rim,
    });
    const at = spawnBox(v.w, v.h, r, staysPut(p.mode), p.anywhere);
    if (standing && blown) {
      // Blown at the finger: it swells out of a speck and floats up from there, a little to one side.
      b.position.set(standing.x, standing.y);
      b.vx = rng.range(-14, 14);
      b.vy = -p.speed * rng.range(0.8, 1.25);
      b.scale.set(0.3);
      void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    } else if (standing) {
      b.position.set(standing.x, standing.y);
      b.vx = b.vy = 0;
    } else if (staysPut(p.mode)) {
      const others = this.bubbles.filter((o) => !o.popped);
      const spot = clearSpot(at, r, others, rng);
      b.position.set(spot.x, spot.y);
      const a = rng.range(0, Math.PI * 2);
      b.vx = Math.cos(a) * p.speed;
      b.vy = Math.sin(a) * p.speed;
    } else {
      b.position.set(rng.range(at.x[0], at.x[1]), at.y[0]);
      b.vy = -p.speed * rng.range(0.8, 1.25);
      if (p.anywhere) {
        // It starts half on the screen, so it swells in rather than appearing at full size.
        b.scale.set(0.5);
        void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
      }
    }
    if (p.anywhere) b.eventMode = 'none';
    else
      onTap(b, (e) => this.tapped(b, this.layer.toLocal(e.global)), { radius: r * TAP_REACH, cooldown: 300 });
    this.layer.addChild(b);
    this.bubbles.push(b);
    this.spawned++;
    return b;
  }

  /** Blow then pop: a finger down on empty space blows a bubble there, and dragging blows a trail. A palm on the glass blows nothing. */
  private readonly blowStart = (e: FederatedPointerEvent) => {
    if (this.phase !== 'play' || this.blowing || palmOnGlass()) return;
    const at = this.layer.toLocal(e.global);
    this.blowing = { id: e.pointerId, carry: BLOW_GAP, at };
    this.blowTo(at, at, BLOW_GAP);
  };

  private readonly blowMove = (e: FederatedPointerEvent) => {
    const b = this.blowing;
    if (!b || e.pointerId !== b.id) return;
    if (e.buttons === 0) return this.blowEnd(e);
    if (palmOnGlass()) return this.blowStop();
    const to = this.layer.toLocal(e.global);
    this.blowTo(b.at, to, b.carry);
    b.at = to;
  };

  private readonly blowEnd = (e: { pointerId?: number }) => {
    if (this.blowing && (e.pointerId === undefined || e.pointerId === this.blowing.id)) this.blowing = null;
  };

  private readonly blowStop = () => {
    this.blowing = null;
  };

  /** Blow the bubbles along a stroke from `from` to `to`, as many as there is room for. */
  private blowTo(from: { x: number; y: number }, to: { x: number; y: number }, carry: number) {
    const live = this.bubbles.filter((b) => !b.popped && !b.rainbow).length;
    const { points, carry: rest } = blowAlong(from, to, carry, this.plan.most - live);
    if (this.blowing) this.blowing.carry = rest;
    const v = this.view;
    for (const pt of points) {
      const r = this.ctx.rng.range(...this.plan.radius);
      // Whole on the screen, and right of Home, the question mark and the guide.
      const x = Math.min(v.w - r, Math.max(130 + r, pt.x));
      const y = Math.min(v.h - r, Math.max(r + 110, pt.y));
      this.spawn(undefined, 0, { x, y, r }, undefined, true);
    }
  }

  /** Floats about inside the screen, bouncing off the edges. */
  private drift(b: Bubble, dt: number) {
    const v = this.view;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const [x0, x1, y0, y1] = [b.r + 30, v.w - b.r - 30, b.r + 110, v.h - b.r - 30];
    if (b.x < x0 || b.x > x1) b.vx = Math.abs(b.vx) * (b.x < x0 ? 1 : -1);
    if (b.y < y0 || b.y > y1) b.vy = Math.abs(b.vy) * (b.y < y0 ? 1 : -1);
  }

  private right(b: Bubble) {
    return isRight(this.plan.mode, b, this.target, this.nextNumber, this.wantSize);
  }

  /** Pop anywhere: any touch pops the bubble nearest it among those on the screen, the rainbow bubble last; with none showing it does nothing. */
  private tappedAnywhere(at: { x: number; y: number }) {
    const shown = this.bubbles.filter(
      (b) => !b.popped && !b.destroyed && inReach(b, this.view.w, this.view.h),
    );
    if (this.phase === 'finale') {
      const rainbow = shown.find((b) => b.rainbow);
      if (rainbow) this.tapped(rainbow);
      return;
    }
    const near = nearestShown(
      shown.filter((b) => !b.rainbow),
      at,
    );
    if (near) this.tapped(near);
  }

  private tapped(tapped: Bubble, at?: { x: number; y: number }) {
    if (tapped.popped || this.phase === 'done') return;
    if (tapped.rainbow) {
      if (this.phase === 'finale') void this.popRainbow(tapped);
      return;
    }
    const p = this.plan;
    if (p.mode === 'bonds' || p.mode === 'match') {
      // Drifting bubbles overlap: the touch goes to the bubble whose middle is nearest the finger.
      const live = this.bubbles.filter((o) => !o.popped && !o.rainbow);
      const near = at
        ? live.reduce(
            (best, o) =>
              Math.hypot(o.x - at.x, o.y - at.y) < Math.hypot(best.x - at.x, best.y - at.y) ? o : best,
            tapped,
          )
        : tapped;
      return void (p.mode === 'match' ? this.tapMatch(near) : this.tapBond(near));
    }
    const live = this.bubbles.filter((o) => !o.popped && !o.rainbow);
    const b = at ? meant(tapped, live, at, (o) => this.right(o)) : tapped;
    if (!this.right(b)) {
      this.wrong(b);
      return;
    }
    this.missStreak = 0;
    this.idle = 0;
    this.pop(b);
    this.scored++;
    if (p.mode === 'color' && this.scored % 3 === 1) void this.ctx.say(`color.${this.target!}`);
    if (p.mode === 'count') {
      void this.ctx.say('count', { n: b.number! });
    }
    if (p.mode === 'dots') {
      if (this.scored >= this.goal) void this.ctx.say('count', { n: b.number! });
      else {
        // Another bubble with as many dots takes its place, so every count is still showing, and the next one is asked for.
        const again = this.spawn(b.number, this.spawned);
        again.scale.set(0.3);
        void this.ctx.tw.to(again.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
        void this.ctx.instruct('bubble.dots', { n: this.nextNumber });
      }
    }
    if (this.scored % 5 === 0) this.ctx.pet.cheer();
    if (this.phase === 'play' && this.scored >= this.goal) void this.finale();
  }

  /** Bonds: the first tap holds a bubble still; a second that makes the total pops them both. */
  private tapBond(b: Bubble) {
    if (this.phase !== 'play') return;
    const sum = this.plan.sum!;
    this.idle = 0;
    if (!this.held) {
      this.held = b;
      b.glow = 1e6;
      sfx.pop(5);
      void this.ctx.say('count', { n: b.number! });
      return;
    }
    const a = this.held;
    if (a === b) {
      // Tap it again to let it go.
      a.glow = 0;
      this.held = null;
      return;
    }
    this.held = null;
    a.glow = 0;
    if (a.number! + b.number! === sum) {
      this.missStreak = 0;
      this.pop(a);
      this.pop(b);
      this.scored++;
      void this.ctx.say('bubble.made', { a: a.number!, b: b.number!, n: sum });
      if (this.scored % 2 === 0) this.ctx.pet.cheer();
      if (this.scored >= this.plan.goal) void this.finale();
      return;
    }
    b.bounce();
    sfx.boing();
    this.misses++;
    this.missStreak++;
    if (this.missStreak >= 2) {
      // Light up a pair that works: on Make 20, the first bubble of her try and its partner, with a making-ten hint.
      this.missStreak = 0;
      this.hints++;
      const live = this.bubbles.filter((o) => !o.popped && !o.rainbow);
      if (sum === 20) {
        const partner = live.find((x) => x !== a && x.number! + a.number! === sum);
        for (const o of [a, partner]) if (o) o.glow = 4;
        const ten = tenFor(a.number!, sum);
        if (ten) void this.ctx.say('bubble.ten20', ten);
        else void this.ctx.say('bubble.made', { a: a.number!, b: sum - a.number!, n: sum });
      } else {
        void this.ctx.say('bubble.notmade', {
          a: a.number!,
          b: b.number!,
          total: a.number! + b.number!,
          n: sum,
        });
        const first = live.find((o) => live.some((x) => x !== o && x.number! + o.number! === sum));
        const partner = first && live.find((x) => x !== first && x.number! + first.number! === sum);
        for (const o of [first, partner]) if (o) o.glow = 4;
      }
    } else {
      void this.ctx.say('bubble.notmade', {
        a: a.number!,
        b: b.number!,
        total: a.number! + b.number!,
        n: sum,
      });
    }
  }

  /**
   * Match: the first tap holds a bubble still; its partner (the same number the other way, numeral or dots) pops them both.
   * Another of the same kind moves the hold, the held one tapped again lets go, and the other kind with another number
   * is a miss that keeps the hold, so she looks again for the same partner.
   */
  private tapMatch(b: Bubble) {
    if (this.phase !== 'play') return;
    this.idle = 0;
    const a = this.held;
    const verdict = a ? matchTap(a, b) : 'switch';
    if (verdict === 'release' || verdict === 'switch') this.missStreak = 0;
    if (verdict === 'release') {
      a!.glow = 0;
      this.held = null;
      return;
    }
    if (verdict === 'switch') {
      if (a) a.glow = 0;
      this.held = b;
      b.glow = 1e6;
      sfx.pop(5);
      // A numeral is read aloud; a dot bubble is not, so her counting is what finds the numeral.
      if (!b.pips) void this.ctx.say('count', { n: b.number! });
      return;
    }
    if (verdict === 'match') {
      this.held = null;
      a!.glow = 0;
      this.missStreak = 0;
      this.pop(a!);
      this.pop(b);
      this.scored++;
      void this.ctx.say('bubble.matched', { n: b.number! });
      if (this.scored % 2 === 0) this.ctx.pet.cheer();
      if (this.scored >= this.plan.goal) return void this.finale();
      // A new pair of the same count takes their place, so every count is still showing as dots and as a numeral.
      for (const face of matchPair(b.number!, this.ctx.rng)) {
        const again = this.spawn(face.number, this.spawned, undefined, face);
        again.scale.set(0.3);
        void this.ctx.tw.to(again.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
      }
      return;
    }
    b.bounce();
    sfx.boing();
    this.misses++;
    this.missStreak++;
    const want = a!.number!;
    if (this.clock - this.lastNag > 4) {
      this.lastNag = this.clock;
      // Held a numeral and tapped dots: count those dots aloud. Held dots and tapped a numeral: name the numeral, and
      // send her back to the dots without saying their count, which is hers to find.
      if (b.pips) void this.ctx.say('bubble.dots.wrong', { wrong: b.number!, n: want });
      else void this.ctx.say('bubble.match.wrong', { wrong: b.number! });
    }
    if (this.missStreak >= 2) {
      // Two misses in a row: light up the held one's partner.
      this.missStreak = 0;
      this.hints++;
      const partner = this.bubbles.find((o) => !o.popped && partners(a!, o));
      if (partner) partner.glow = 3;
    }
  }

  private wrong(b: Bubble) {
    b.bounce();
    sfx.boing();
    this.misses++;
    this.missStreak++;
    this.idle = 0;
    if (this.clock - this.lastNag > 4) {
      this.lastNag = this.clock;
      if (this.plan.mode === 'color')
        void this.ctx.say('bubble.wrong', { wrong: b.color!, color: this.target! });
      else if (this.plan.mode === 'size')
        void this.ctx.say('bubble.size.wrong', { wrong: b.size!, size: this.wantSize! });
      else if (this.plan.mode === 'dots')
        void this.ctx.say('bubble.dots.wrong', { wrong: b.number!, n: this.nextNumber });
      else void this.ctx.say('bubble.find', { n: this.nextNumber });
    }
    if (this.missStreak >= 2) {
      // Two misses in a row: light up the right ones.
      this.missStreak = 0;
      this.hints++;
      for (const o of this.bubbles) if (!o.popped && !o.rainbow && this.right(o)) o.glow = 3;
    }
  }

  private pop(b: Bubble) {
    b.popped = true;
    this.ctx.tw.kill(b.scale); // a pop-anywhere or dots bubble may still be swelling in
    const tint = b.color ? swatch[b.color].fill : 0x9fd8ff;
    this.ctx.particles.burst(b.x, b.y, {
      colors: [tint, 0xffffff],
      count: 14,
      speed: [140, 340],
      gravity: 260,
      size: [0.25, 0.55],
      life: [0.4, 0.8],
    });
    // Size is heard as well as seen: a big bubble pops low and a little one high.
    sfx.pop(b.size ? (b.size === 'big' ? 2 : 10) : stepFromUnit(b.x / this.view.w, 5, 8));
    if (b.critter) this.release(b, b.friend!);
    if (b.picture) this.releasePicture(b, b.pictureName!);
    void this.ctx.tw.to(b, { alpha: 0 }, { duration: 0.12 });
    void this.ctx.tw.to(b.scale, { x: 1.3, y: 1.3 }, { duration: 0.12 }).then(() => this.remove(b));
  }

  /** A friend was inside! It drops to the sand, hops, giggles and waves goodbye. */
  private release(b: Bubble, friend: Friend) {
    const c = b.critter!;
    b.critter = null;
    c.position.set(b.x, b.y + b.r * 0.55);
    this.layer.addChild(c);
    this.ctx.track(c);
    c.poke();
    const floor = this.view.h - 24;
    const fall = Math.max(0.25, Math.sqrt(Math.max(0, floor - c.y) / 900));
    void this.ctx.tw.to(c, { y: floor }, { duration: fall, ease: ease.inQuad }).then(async () => {
      c.hop(0.8);
      sfx.animal(FRIEND_SOUND[friend]);
      if (!this.named.has(friend)) {
        this.named.add(friend);
        void this.ctx.say('bubble.friend', { animal: friend });
        // WL2: free play's first naming of a friend; counting and bonds add no word.
        if (this.plan.mode === 'free') this.ctx.sayWord(wordKey('animal', friend));
      }
      await this.ctx.tw.wait(1.4);
      await this.ctx.tw.to(c, { alpha: 0 }, { duration: 0.4 });
      this.ctx.untrack(c);
      c.destroy({ children: true });
    });
  }

  /** A picture was inside: it drops to the ground, bounces once and is named the first time, as a friend is. */
  private releasePicture(b: Bubble, name: PictureName) {
    const c = b.picture!;
    b.picture = null;
    c.position.set(b.x, b.y);
    this.layer.addChild(c);
    const floor = this.view.h - 24 - 50 * c.scale.y;
    const fall = Math.max(0.25, Math.sqrt(Math.max(0, floor - c.y) / 900));
    void this.ctx.tw.to(c, { y: floor }, { duration: fall, ease: ease.inQuad }).then(async () => {
      if (!this.named.has(name)) {
        this.named.add(name);
        void this.ctx.say(pictureLine(name));
      }
      await this.ctx.tw.to(c, { y: floor - 46 }, { duration: 0.18, ease: ease.outQuad });
      await this.ctx.tw.to(c, { y: floor }, { duration: 0.18, ease: ease.inQuad });
      await this.ctx.tw.wait(1.1);
      await this.ctx.tw.to(c, { alpha: 0 }, { duration: 0.4 });
      c.destroy({ children: true });
    });
  }

  private remove(b: Bubble) {
    if (b === this.opening) this.opening = null;
    this.bubbles = this.bubbles.filter((o) => o !== b);
    b.destroy({ children: true });
  }

  /** Goal reached: pop the stragglers in a cascade, then float up the rainbow bubble. */
  private async finale() {
    this.phase = 'finale';
    const rest = this.bubbles.filter((b) => !b.popped);
    // A straggler may float off the top (and be removed) before its turn comes.
    rest.forEach(
      (b, i) =>
        void this.ctx.tw
          .wait(0.2 + i * 0.09)
          .then(() => !b.popped && this.bubbles.includes(b) && this.pop(b)),
    );
    await this.ctx.tw.wait(0.5 + rest.length * 0.09);

    const v = this.view;
    const rainbow = new Bubble({ r: 120, color: null, rainbow: true });
    rainbow.position.set(v.w / 2, v.h + 140);
    this.layer.addChild(rainbow);
    this.bubbles.push(rainbow);
    if (this.catcher) rainbow.eventMode = 'none';
    else onTap(rainbow, () => this.tapped(rainbow), { radius: 150, cooldown: 300 });
    void this.ctx.instruct('bubble.rainbow');
    sfx.sparkle();
    rainbow.vy = -260;
    rainbow.vx = 0;
    await this.ctx.tw.wait(1.2);
    rainbow.vx = 40;
    rainbow.vy = 26;
  }

  private async popRainbow(b: Bubble) {
    this.phase = 'done';
    b.popped = true;
    const colors = RAINBOW.map((c) => swatch[c].fill);
    this.ctx.particles.burst(b.x, b.y, {
      colors,
      kind: 'confetti',
      count: 70,
      speed: [250, 650],
      gravity: 500,
      size: [0.6, 1.1],
      life: [1, 1.8],
    });
    this.ctx.particles.burst(b.x, b.y, {
      colors: [0xffffff, 0xfff3a0],
      kind: 'star',
      count: 16,
      speed: [120, 300],
      gravity: 0,
      life: [0.6, 1],
    });
    sfx.pop(10);
    sfx.tada();
    this.ctx.pet.cheer();
    void this.ctx.tw.to(b, { alpha: 0 }, { duration: 0.15 });
    await this.ctx.tw.to(b.scale, { x: 1.4, y: 1.4 }, { duration: 0.15 });
    this.remove(b);
    await this.ctx.tw.wait(1.0);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The hub's bubble machine: a happy box that blows a bubble now and then. */
class BubbleMachine extends Container {
  private readonly puffs: { g: Graphics; vx: number; vy: number; life: number }[] = [];
  private readonly box = new Container();
  private next = 0.5;
  private clock = 0;

  constructor() {
    super();
    const sw = swatch.teal;
    const line = (color: number, width = 7) => ({
      width,
      color,
      join: 'round' as const,
      cap: 'round' as const,
    });
    const g = new Graphics()
      .roundRect(-66, -14, 34, 16, 7)
      .roundRect(32, -14, 34, 16, 7)
      .fill(sw.line)
      .roundRect(-22, -170, 44, 40, 12)
      .fill(swatch.yellow.fill)
      .stroke(line(swatch.yellow.line, 6))
      .circle(0, -186, 24)
      .stroke(line(swatch.pink.fill, 8))
      .roundRect(-86, -136, 172, 128, 30)
      .fill(sw.fill)
      .stroke(line(sw.line))
      .roundRect(-62, -66, 124, 44, 16)
      .fill(sw.light)
      .stroke(line(sw.line, 5));
    // Bubbles waiting in the window.
    const waiting = (['pink', 'yellow', 'blue'] as const).map((color, i) => {
      const b = drawBubble(new Graphics(), [12, 9, 13][i], color);
      b.position.set([-28, 4, 34][i], [-44, -40, -46][i]);
      return b;
    });
    const face = new Graphics()
      .circle(-26, -102, 11)
      .circle(26, -102, 11)
      .fill(0xffffff)
      .circle(-24, -100, 6)
      .circle(28, -100, 6)
      .fill(ink)
      .moveTo(-10, -86)
      .quadraticCurveTo(0, -78, 10, -86)
      .stroke(line(ink, 4));
    this.box.addChild(g, ...waiting, face);
    this.addChild(this.box);
  }

  update(dt: number) {
    this.clock += dt;
    this.box.scale.y = 1 + 0.02 * Math.sin(this.clock * 3);
    this.next -= dt;
    if (this.next <= 0 && this.puffs.length < 8) {
      this.next = 0.5 + Math.random() * 0.8;
      const colors: (ColorName | null)[] = [null, 'pink', 'blue', 'yellow', 'green', 'purple'];
      const g = drawBubble(
        new Graphics(),
        10 + Math.random() * 14,
        colors[Math.floor(Math.random() * colors.length)],
      );
      g.position.set(0, -190);
      this.addChild(g);
      this.puffs.push({ g, vx: (Math.random() - 0.5) * 70, vy: -50 - Math.random() * 40, life: 2.6 });
    }
    for (const p of [...this.puffs]) {
      p.life -= dt;
      p.g.x += p.vx * dt + Math.sin(this.clock * 2 + p.vx) * 0.4;
      p.g.y += p.vy * dt;
      p.g.alpha = Math.min(1, p.life);
      if (p.life <= 0) {
        this.puffs.splice(this.puffs.indexOf(p), 1);
        p.g.destroy();
      }
    }
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const friend = new Critter(CRITTERS[rng.pick(FRIENDS)]);
  friend.alive = false;
  friend.scale.set(0.42);
  friend.y = 58;
  c.addChild(friend, drawBubble(new Graphics(), 100, rng.chance(0.5) ? rng.pick(RAINBOW) : null, 0.25));
  return c;
}

/** What a count level asks for, in words for a grown-up. */
function countLevel(level: number): string {
  const p = planFor(level);
  if (p.steps?.includes(-1)) return `Count back to 1 from a number between ${p.start![0]} and ${p.start![1]}`;
  if (p.steps) return 'Count by tens or fives (10, 20, 30 … or 5, 10, 15 …)';
  if (p.start)
    return `Start at a number between ${p.start[0]} and ${p.start[1]} and count up (${p.goal} bubbles)`;
  return `Numbers in order, 1 to ${p.goal}`;
}

export const bubblePop: GameModule = {
  id: 'bubble-pop',
  name: 'Bubble Pop',
  titleLine: 'game.bubble-pop',
  region: 'bubble-beach',
  challenge: 'hands',
  skills: ['cause-effect', 'tracking', 'colors', 'counting'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [15],
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.anywhere)
      return `Tap anywhere on the screen to pop the nearest bubble, ${p.goal} pops (lap's first level)`;
    if (p.blow)
      return `Swipe a finger across the screen to blow bubbles, then pop them, ${p.goal} pops (lap plays it after level 1)`;
    if (p.mode === 'free') return `Pop anything, ${p.goal} pops`;
    if (p.mode === 'size')
      return `Pop one size, big or little, as asked (${p.goal} pops; toddler plays it between levels 3 and 4)`;
    if (p.mode === 'dots')
      return `Pop the bubble with the number of dots asked for, 1 to ${p.dotsTo}, no numerals (${p.goal} asks; preschool plays it between levels 6 and 7)`;
    if (p.mode === 'match')
      return `Match dots to numerals, 1 to ${p.dotsTo}: tap one, then its partner (${p.goal} pairs; preschool plays it between levels 7 and 8)`;
    if (p.mode === 'color') return `Pop one color, ${p.colors} colors in play`;
    if (p.mode === 'bonds') return `Pop two bubbles that make ${p.sum} together (${p.goal} pairs)`;
    return countLevel(level);
  },
  levelCard: (level) => {
    const card = modeCardFor(level);
    return { name: card.name, line: card.line, picture: () => modePicture(card.picture) };
  },
  music: STYLES.bubbles,
  coplayHint: 'Say "pop!" together, name the colors as {name} pops them, and count any dots together.',
  coplayHintLap: 'Say "pop!" as {name} pops each bubble, name its color, and count any dots out loud.',
  offScreen: 'Blow real bubbles outside and pop them together. Count the pops out loud.',
  hubIcon: () => new BubbleMachine(),
  touchDemo: true,
  sticker,
  create: (ctx) => new BubblePop(ctx),
};
