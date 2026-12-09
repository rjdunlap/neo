import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { tally } from '../../progress/coach';
import { RoundButton } from '../../ui/buttons';
import type { Game, GameContext, TouchIntent } from '../types';
import { drawMud, printArt, traceArt } from './art';
import {
  planFor,
  TRACE_MAKERS,
  traceBounds,
  WHOSE_GAP,
  whoseButtonXs,
  whoseDemo,
  whoseShow,
  whosePick,
  whoseRound,
  whoseState,
  type StampPlan,
  type TraceMakerId,
  type WhoseState,
} from './logic';

/** A maker's clue line, said with the glow on the second miss on one print (level 17's makers only). */
const LOOK = { duck: 'whosefoot.lookduck', paw: 'whosefoot.lookpaw', boot: 'whosefoot.lookboot' } as const;
/** How long a match shows before both prints smooth away (1.2 s), and their fade (0.3 s); taps wait for both. */
const MATCH_SHOW = 1.2;
const MATCH_FADE = 0.3;

/**
 * Which foot made this print? (level 17): a print waits in level 9's mud and she taps the duck foot, cat paw or rain boot that
 * made it. The chosen maker presses its own print beside the waiting one, so a different shape is a miss she can see. One
 * request per print (`whosePick`); the round ends itself after the last match, and nothing is kept.
 */
export class WhoseFoot implements Game {
  readonly plan: NonNullable<StampPlan['whose']>;
  readonly state: WhoseState;
  /** The maker buttons, always in the plan's order (duck foot, cat paw, boot), so a button's place is never the clue. */
  readonly makers: RoundButton[] = [];
  readonly paper = new Container();
  readonly sheet = new Graphics();
  readonly choiceGlow = new Graphics();
  /** The print waiting in the mud, and the chosen maker's print beside it. */
  waiting: Graphics | null = null;
  compare: Graphics | null = null;
  private readonly background = new Graphics();
  private readonly blots = new Graphics();
  private readonly marks = new Container();
  private readonly lifts = new Container();
  private readonly named = new Set<TraceMakerId>();
  private width = 600;
  private height = 400;
  /** True while a match shows and the next print comes: taps wait. */
  busy = false;
  done = false;
  private destroyed = false;
  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level).whose!;
    this.state = whoseState(whoseRound(ctx.rng, this.plan.makers, this.plan.prints));
    this.blots.eventMode = 'none';
    this.marks.eventMode = 'none';
    this.lifts.eventMode = 'none';
    this.paper.addChild(this.sheet, this.blots, this.marks, this.lifts);
    this.choiceGlow
      .circle(0, 0, 74)
      .fill({ color: 0xfff3a0, alpha: 0.85 })
      .stroke({ width: 5, color: swatch.yellow.line });
    this.choiceGlow.eventMode = 'none';
    this.choiceGlow.visible = false;
    ctx.stage.addChild(this.background, this.paper, this.choiceGlow);
    // The mud only shows a soft dimple where she touches: it makes no print and counts nothing.
    onTap(this.sheet, (e) => {
      if (this.done) return;
      const p = this.paper.toLocal(e.global);
      const d = new Graphics().circle(0, 0, 16).fill({ color: swatch.brown.line, alpha: 0.3 });
      d.position.set(p.x, p.y);
      this.lifts.addChild(d);
      void this.ctx.tw.to(d, { alpha: 0 }, { duration: 0.6 }).then(() => {
        if (!d.destroyed) d.destroy();
      });
    });
    for (const maker of this.plan.makers) {
      const b = traceBounds(maker);
      const art = traceArt(maker, Math.min(90 / TRACE_MAKERS[maker].across, 100 / b.h));
      const button = new RoundButton(art, swatch.white, 60, () => this.choose(maker));
      ctx.stage.addChild(button);
      this.makers.push(button);
    }
  }
  private get waitAt() {
    return { x: this.width / 2 - WHOSE_GAP, y: this.height / 2 };
  }
  private get compareAt() {
    return { x: this.width / 2 + WHOSE_GAP, y: this.height / 2 };
  }
  /** Press the next waiting print: nobody is seen making it. */
  private pressWaiting() {
    const maker = this.state.answers[this.state.at];
    const node = printArt(maker);
    node.position.copyFrom(this.waitAt);
    this.marks.addChild(node);
    this.waiting = node;
    sfx.squish();
  }
  private choose(maker: TraceMakerId) {
    if (this.done || this.busy || this.destroyed) return;
    const button = this.makers[this.plan.makers.indexOf(maker)];
    button.scale.set(1.12);
    void this.ctx.tw.to(button.scale, { x: 1, y: 1 }, { duration: 0.2 });
    const want = this.state.answers[this.state.at];
    const { result, hint, finish } = whosePick(this.state, maker);
    if (result === 'again' || result === 'none') return;
    if (!this.named.has(maker)) {
      this.named.add(maker);
      const sound = TRACE_MAKERS[maker].sound;
      if (sound) sfx.animal(sound);
      else {
        sfx.squish();
        void this.ctx.tw.wait(0.15).then(() => !this.destroyed && sfx.squish());
      }
    }
    this.pressCompare(maker);
    if (result === 'miss') {
      sfx.boing();
      if (hint) {
        this.glow(want);
        void this.ctx.say(LOOK[want as keyof typeof LOOK] ?? 'whosefoot.no');
      } else void this.ctx.say('whosefoot.no');
      return;
    }
    // A match: both prints shimmer, then smooth away, and the next print waits (or the round ends).
    sfx.sparkle();
    this.glow(null);
    this.busy = true;
    void this.ctx.say(finish ? 'whosefoot.done' : 'whosefoot.yes');
    const pair = [this.waiting, this.compare].filter((n): n is Graphics => !!n);
    for (const n of pair) {
      n.scale.set(1.12);
      void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.35 });
    }
    if (finish) {
      this.done = true;
      void this.ctx.tw.wait(0.9).then(() => {
        if (!this.destroyed) this.ctx.finish(tally(this.state.tally));
      });
      return;
    }
    void this.ctx.tw
      .wait(MATCH_SHOW)
      .then(() => Promise.all(pair.map((n) => this.ctx.tw.to(n, { alpha: 0 }, { duration: MATCH_FADE }))))
      .then(() => {
        if (this.destroyed) return;
        for (const n of pair) if (!n.destroyed) n.destroy();
        this.waiting = this.compare = null;
        this.pressWaiting();
        this.busy = false;
        void this.ctx.instruct('whosefoot.next');
      });
  }
  /** The chosen maker presses its own print at the compare spot (replacing a wrong one), pressed flat and lifting away. */
  private pressCompare(maker: TraceMakerId) {
    if (this.compare && !this.compare.destroyed) this.compare.destroy();
    const node = printArt(maker);
    node.position.copyFrom(this.compareAt);
    this.marks.addChild(node);
    this.compare = node;
    sfx.squish();
    const lift = traceArt(maker);
    lift.position.copyFrom(node.position);
    lift.scale.set(1.05);
    this.lifts.addChild(lift);
    void this.ctx.tw.to(lift, { y: lift.y - 40, alpha: 0 }, { duration: 0.35 }).then(() => {
      if (!lift.destroyed) lift.destroy();
    });
  }
  /** The level-11 glow ring behind the right maker's button; it stays until that print is matched. */
  private glow(maker: TraceMakerId | null) {
    this.choiceGlow.visible = maker !== null;
    if (maker) this.choiceGlow.position.copyFrom(this.makers[this.plan.makers.indexOf(maker)].position);
  }
  /** The glowing maker, if any (for tests). */
  get glowing(): TraceMakerId | null {
    if (!this.choiceGlow.visible) return null;
    const i = this.makers.findIndex((b) => b.x === this.choiceGlow.x && b.y === this.choiceGlow.y);
    return i >= 0 ? this.plan.makers[i] : null;
  }
  start() {
    this.pressWaiting();
    void this.ctx.instruct('whosefoot.start');
  }
  resize(v: View) {
    this.background.clear().rect(0, 0, v.w, v.h).fill(swatch.teal.light);
    this.width = v.w - 350;
    this.height = v.h - 290;
    this.paper.position.set(180, 135);
    drawMud(this.sheet, this.blots, this.width, this.height);
    const xs = whoseButtonXs(this.makers.length, v.w);
    this.makers.forEach((b, i) => b.position.set(xs[i], v.h - 77));
    this.waiting?.position.copyFrom(this.waitAt);
    this.compare?.position.copyFrom(this.compareAt);
    const glowing = this.state.tally.helped && !this.done ? this.state.answers[this.state.at] : null;
    this.glow(this.choiceGlow.visible ? glowing : null);
  }
  update() {}
  /** Guided first play points at the right maker for the waiting print (never the demo's deliberate wrong first try). */
  showMove(): TouchIntent | null {
    if (this.done || this.busy || !this.waiting) return null;
    const maker = whoseShow(this.state);
    return maker ? { tap: { on: this.makers[this.plan.makers.indexOf(maker)] } } : null;
  }
  /** The ghost finger: the right maker for each print, after one wrong maker on the first print. */
  autotouch(): TouchIntent | null {
    if (this.done || this.busy || !this.waiting) return null;
    const maker = whoseDemo(this.state, this.plan.makers);
    return maker ? { tap: { on: this.makers[this.plan.makers.indexOf(maker)] } } : null;
  }
  destroy() {
    this.destroyed = true;
  }
}
