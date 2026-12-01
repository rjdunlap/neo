import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  birdArt,
  bowArt,
  boxArt,
  camArt,
  drawChain,
  flowerHead,
  followerArt,
  handwheelArt,
  postArt,
  requestArt,
  sprocketArt,
} from './art';
import {
  angleOf,
  BIRD_R,
  BOX,
  chainRuns,
  chainSlot,
  CRANK,
  E,
  FLOWER,
  LID_TOP,
  phi,
  R,
  roundFor,
  SHAFT,
  Show,
  SPROCKET_R,
  workshopLayout,
  type Ask,
  type RoundPlan,
  type WorkshopLayout,
} from './logic';

/** Seconds one quarter turn takes, and a refit (the cam slides off, flips and slides back on). */
const TURN_TIME = 0.4;
const REFIT_TIME = 0.6;

/** A running motion: the shaft angle θ (crank, chain, flower) and the cam's own rotation α, from → to. */
interface Motion {
  kind: 'turn' | 'refit';
  t: number;
  dur: number;
  theta: [number, number];
  alpha: [number, number];
}

class PuppetWorkshop implements Game {
  readonly plan: RoundPlan;
  readonly show: Show;
  private alive = true;
  private view: View;
  private lay: WorkshopLayout | null = null;
  /** The shaft angle and the cam's rotation on screen (α = θ − φ when at rest). */
  private theta = 0;
  private alpha = 0;
  private motion: Motion | null = null;
  private queued = false;
  /** A met case, the finish or a spoken beat is playing: taps wait. */
  private busy = false;

  private readonly backdrop: Backdrop;
  private readonly rig = new Container();
  private readonly chain = new Graphics();
  private readonly glow = new Graphics();
  private readonly ui = new Container();
  private sprockets: Graphics[] = [];
  private cam: Container | null = null;
  private follower: Container | null = null;
  private bird: Container | null = null;
  private head: Container | null = null;
  private wheel: Container | null = null;
  private friend: Critter | null = null;
  /** Tap targets in screen space: the handwheel and the cam's swept circle. */
  wheelHit: Container | null = null;
  camHit: Container | null = null;
  pictures: Container[] = [];
  bowButton: Container | null = null;
  private wheelGlow = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = roundFor(ctx.level, ctx.rng);
    this.show = new Show(this.plan);
    this.alpha = -phi(this.show.fit);
    this.backdrop = new Backdrop(
      {
        sky: [swatch.peach.light, cream],
        hills: [swatch.coral.fill, swatch.peach.fill],
        horizon: 0.62,
        clouds: 2,
        sun: true,
        seed: 431,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.rig, this.ui);
    this.build();
  }

  start() {
    void this.ctx.instruct(this.instruction());
  }

  private instruction() {
    const a = this.show.ask;
    if (a) return a === 'bow' ? 'workshop.instruct.ask.bow' : 'workshop.instruct.ask.stretch';
    return this.plan.level >= 2 ? 'workshop.instruct.show' : 'workshop.instruct.turn';
  }

  destroy() {
    this.alive = false;
    if (this.friend) this.ctx.untrack(this.friend);
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.build();
  }

  /** Every node, rebuilt from the model and the layout. */
  private build() {
    this.rig
      .removeChildren()
      .forEach((c) => c !== this.chain && c !== this.glow && c.destroy({ children: true }));
    this.ui.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.friend) {
      this.ctx.untrack(this.friend);
      this.friend = null;
    }
    const l = workshopLayout(this.view, this.plan.level, this.plan.mirror);
    this.lay = l;
    if (!l) return;
    const { mirror, s } = l;
    this.rig.position.set(l.origin.x, l.origin.y);
    this.rig.scale.set(mirror ? -s : s, s);

    const slot = chainSlot(false);
    const post = postArt();
    const head = flowerHead(this.plan.flower, this.plan.flowerColor);
    head.position.set(FLOWER.x, FLOWER.y);
    this.head = head;
    const box = boxArt(slot.x);
    const sprockets = [CRANK, SHAFT, FLOWER].map((p) => {
      const g = sprocketArt();
      g.position.set(p.x, p.y);
      return g;
    });
    this.sprockets = sprockets;
    const cam = camArt();
    cam.position.set(SHAFT.x, SHAFT.y);
    this.cam = cam;
    const bird = birdArt(this.plan.birdColor);
    this.bird = bird;
    const follower = followerArt(bird);
    this.follower = follower;
    const wheel = handwheelArt();
    wheel.position.set(CRANK.x, CRANK.y);
    this.wheel = wheel;
    // Back to front: post, box, sprockets and chain behind the cam, the follower, the flower head, the handwheel.
    this.rig.addChild(
      post,
      box,
      sprockets[1],
      sprockets[2],
      this.chain,
      sprockets[0],
      cam,
      follower,
      head,
      wheel,
      this.glow,
    );
    for (const n of this.rig.children) n.eventMode = 'none';

    const friend = new Critter(CRITTERS[this.plan.friend]);
    friend.eventMode = 'none';
    friend.scale.set(0.3);
    friend.position.set(BOX.x0 + 30, LID_TOP - 4);
    this.rig.addChild(friend);
    this.ctx.track(friend);
    this.friend = friend;

    // Tap targets live in screen space so a mirrored rig never mirrors a hit area.
    const wheelHit = new Container();
    wheelHit.hitArea = new Circle(0, 0, l.handwheel.w / 2);
    wheelHit.position.set(l.handwheel.x + l.handwheel.w / 2, l.handwheel.y + l.handwheel.h / 2);
    onTap(wheelHit, () => this.pressWheel(), { cooldown: 60 });
    const camHit = new Container();
    camHit.hitArea = new Circle(0, 0, l.cam.w / 2);
    camHit.position.set(l.cam.x + l.cam.w / 2, l.cam.y + l.cam.h / 2);
    onTap(camHit, () => this.pressCam());
    this.wheelHit = wheelHit;
    this.camHit = camHit;
    this.ui.addChild(wheelHit, camHit);

    this.pictures = [];
    if (l.pictures)
      (['bow', 'stretch'] as const).forEach((ask, i) => {
        const r = l.pictures![i];
        const p = new Container();
        p.addChild(requestArt(ask, this.plan.birdColor, r.w));
        p.position.set(r.x + r.w / 2, r.y + r.h / 2);
        p.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
        onTap(p, () => this.pickAsk(ask));
        this.ui.addChild(p);
        this.pictures.push(p);
      });
    const bow = new Container();
    bow.addChild(bowArt(l.bow.w));
    bow.position.set(l.bow.x + l.bow.w / 2, l.bow.y + l.bow.h / 2);
    bow.hitArea = new Rectangle(-l.bow.w / 2, -l.bow.h / 2, l.bow.w, l.bow.h);
    onTap(bow, () => this.takeBow());
    this.ui.addChild(bow);
    this.bowButton = bow;
    this.refreshUi();
    this.pose();
  }

  /** The request card's ring, the pictures' visibility and Take a bow. */
  private refreshUi() {
    const ask = this.show.ask;
    this.pictures.forEach((p, i) => {
      p.visible = ask !== null;
      const picked = (i === 0 ? 'bow' : 'stretch') === ask;
      p.alpha = picked ? 1 : 0.55;
      p.scale.set(picked ? 1 : 0.9);
    });
    if (this.bowButton) this.bowButton.visible = this.show.canBow;
  }

  /** Put every moving part where θ and α say: the follower always rests on the cam. */
  private pose() {
    if (!this.cam || !this.follower || !this.head || !this.wheel || !this.bird) return;
    const th = this.theta;
    this.cam.rotation = this.alpha;
    // The cam's centre is (−E sin α, E cos α) from the shaft, so the foot's lower face is E cos α − R.
    const lift = E * (1 - Math.cos(this.alpha));
    this.follower.position.set(0, E * Math.cos(this.alpha) - R);
    // Low, the bird leans toward the flower (a bow); high, it stands tall (a stretch).
    const low = 1 - lift / (2 * E);
    this.bird.rotation = 0.38 * low;
    this.bird.scale.set(1, 1 + 0.1 * (1 - low));
    this.head.rotation = th;
    this.wheel.rotation = th;
    for (const sp of this.sprockets) sp.rotation = th;
    drawChain(this.chain, chainRuns(false), th * SPROCKET_R);
    this.glow.clear();
    if (this.show.glowing && !this.show.done)
      this.glow.circle(0, 0, R + E + 12).stroke({ color: swatch.yellow.fill, width: 10, alpha: 0.8 });
    if (this.wheelGlow > 0)
      this.glow
        .circle(CRANK.x, CRANK.y, 110)
        .stroke({ color: swatch.yellow.fill, width: 10, alpha: Math.min(1, this.wheelGlow) });
    const knob = this.wheel.getChildByLabel('knob');
    if (knob && knob.scale.x < 1) knob.scale.set(Math.min(1, knob.scale.x + 0.05));
  }

  update(dt: number) {
    if (this.wheelGlow > 0) this.wheelGlow = Math.max(0, this.wheelGlow - dt * 0.6);
    const m = this.motion;
    if (m) {
      m.t = Math.min(m.dur, m.t + dt);
      const u = ease.inOutSine(m.t / m.dur);
      this.theta = m.theta[0] + (m.theta[1] - m.theta[0]) * u;
      this.alpha = m.alpha[0] + (m.alpha[1] - m.alpha[0]) * u;
      if (m.kind === 'refit' && this.cam) this.cam.scale.set(1 + 0.14 * Math.sin(Math.PI * (m.t / m.dur)));
      if (m.t >= m.dur) {
        this.motion = null;
        if (this.cam) this.cam.scale.set(1);
        if (m.kind === 'turn') this.turned();
      }
    }
    this.pose();
  }

  private get still() {
    return !this.motion && !this.busy && !this.show.done && !!this.lay;
  }

  /** A press on the handwheel: one quarter turn (one more may queue while it turns). */
  private pressWheel() {
    if (this.show.done || this.busy) return;
    const knob = this.wheel?.getChildByLabel('knob');
    knob?.scale.set(0.8);
    if (this.motion) {
      if (this.motion.kind === 'turn') this.queued = true;
      return;
    }
    this.startTurn();
  }

  private startTurn() {
    sfx.tick();
    const th = angleOf(this.show.k);
    this.motion = {
      kind: 'turn',
      t: 0,
      dur: TURN_TIME,
      theta: [th, th + Math.PI / 2],
      alpha: [th - phi(this.show.fit), th + Math.PI / 2 - phi(this.show.fit)],
    };
  }

  /** A quarter turn has finished: the rules say what happened. */
  private turned() {
    const r = this.show.turn();
    this.refreshUi();
    if (r.look) {
      sfx.chirp(r.look === 'stretch' ? 14 : 7);
      if (r.met) return void this.met(r.look);
      void this.ctx.say(r.look === 'bow' ? 'workshop.bowed' : 'workshop.stretched').then(() => {
        if (!this.alive || !r.unmet || this.show.done) return;
        if (r.autoRefit) return;
        void this.ctx.say(this.show.ask === 'bow' ? 'workshop.not.bow' : 'workshop.not.stretch');
      });
      if (r.glow) void this.ctx.say('workshop.hint');
      if (r.autoRefit) return void this.refit(true);
    }
    if (this.queued) {
      this.queued = false;
      this.startTurn();
    }
  }

  /** A press on the cam: fit it the other way round (any time no turn is running). */
  private pressCam() {
    if (!this.still) return;
    this.queued = false;
    this.refit(false);
  }

  /** Slide the cam off, flip it a half turn and slide it back on, while everything glides back to the start pose. */
  private refit(byItself: boolean) {
    this.show.refit();
    this.glide(true);
    sfx.whoosh();
    if (!byItself) void this.ctx.say('workshop.refit');
    this.refreshUi();
  }

  /** Back to the start pose with the show's current fit (flipping the cam on the way when `flipping`). */
  private glide(flipping: boolean) {
    const th0 = this.theta % (2 * Math.PI);
    const th1 = th0 > Math.PI ? 2 * Math.PI : 0;
    const a0 = this.alpha;
    let a1 = -phi(this.show.fit);
    // The cam takes the short way to its new rotation, a half turn when it flips.
    while (a1 - a0 > Math.PI + 1e-6) a1 -= 2 * Math.PI;
    while (a0 - a1 > Math.PI + 1e-6) a1 += 2 * Math.PI;
    this.theta = th0;
    this.motion = {
      kind: 'refit',
      t: 0,
      dur: flipping ? REFIT_TIME : 0.45,
      theta: [th0, th1],
      alpha: [a0, a1],
    };
  }

  /** The friend picks the other ask before the crank first turns; the cam flips so the case still starts unmet. */
  private pickAsk(ask: Ask) {
    if (!this.still || this.show.ask === ask) return;
    const before = this.show.fit;
    if (!this.show.pickAsk(ask)) return;
    sfx.pop();
    if (this.show.fit !== before) this.glide(true);
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /** The ask was met: the friend claps, then the next ask (or the free show) begins. */
  private async met(look: Ask) {
    this.busy = true;
    this.queued = false;
    sfx.clap();
    this.friend?.cheer();
    this.ctx.pet.cheer();
    await this.ctx.say(look === 'bow' ? 'workshop.bowed' : 'workshop.stretched');
    if (!this.alive) return;
    await this.ctx.say('workshop.met');
    if (!this.alive) return;
    const before = this.show.fit;
    this.show.nextCase();
    this.glide(this.show.fit !== before);
    this.refreshUi();
    this.busy = false;
    void this.ctx.instruct(this.instruction());
  }

  private async takeBow() {
    if (!this.show.canBow || this.busy || this.motion) return;
    this.show.bow();
    this.busy = true;
    this.refreshUi();
    sfx.clap();
    sfx.tada();
    this.friend?.cheer();
    this.ctx.pet.cheer();
    const l = this.lay;
    if (l) {
      // The curtain flap drops over the box's front.
      const flap = new Graphics()
        .rect(BOX.x0, LID_TOP, BOX.x1 - BOX.x0, BOX.y1 - LID_TOP)
        .fill(swatch.red.fill)
        .stroke({ color: swatch.red.line, width: 6 });
      flap.eventMode = 'none';
      flap.scale.y = 0;
      flap.position.y = 0;
      flap.pivot.y = LID_TOP;
      flap.y = LID_TOP;
      this.rig.addChild(flap);
      void this.ctx.tw.to(flap.scale, { y: 1 }, { duration: 0.5, ease: ease.outBack });
      this.ctx.particles.burst(l.origin.x, l.origin.y - (BIRD_R + 200) * l.s, {
        colors: [swatch.yellow.fill, swatch[this.plan.flowerColor].fill, swatch[this.plan.birdColor].fill],
        count: 24,
      });
    }
    await this.ctx.say('workshop.bow');
    if (!this.alive) return;
    this.ctx.finish({ misses: 0, hints: this.show.hints });
  }

  /** The pause sheet's Show a hint: the cam refits itself, or the crank turns once by itself (once per ask). */
  askForHint() {
    if (!this.still) return;
    const h = this.show.askHint();
    void this.ctx.say('workshop.hint');
    if (h === 'refit') this.refit(true);
    else {
      this.wheelGlow = 1.2;
      this.startTurn();
    }
  }

  hintLabel = 'Show a hint';

  /** Start again: the same round from its first case, hints kept. */
  restart() {
    if (this.show.done || this.busy) return;
    this.motion = null;
    this.queued = false;
    this.show.restart();
    this.theta = 0;
    this.alpha = -phi(this.show.fit);
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /** The ghost finger follows the rules' help: turn to the look, flip the cam when the look did not meet the ask. */
  autotouch(): TouchIntent | null {
    const l = this.lay;
    if (!this.still || !l || !this.wheelHit || !this.camHit) return null;
    const s = this.show;
    const centre = (r: { x: number; y: number; w: number; h: number }) => ({
      x: r.x + r.w / 2,
      y: r.y + r.h / 2,
    });
    const wheel: TouchIntent = { tap: { on: this.wheelHit, ...centre(l.handwheel) }, pause: 0.5 };
    const cam: TouchIntent = { tap: { on: this.camHit, ...centre(l.cam) }, pause: 0.8 };
    if (s.canBow && this.bowButton) return { tap: { on: this.bowButton } };
    if (s.ask) return s.help() === 'refit' && s.unmetLooks >= 1 ? cam : wheel;
    // Level 1's free show: two turns, a flip, then on to the bow.
    if (this.plan.level === 1 && s.showTurns === 2 && s.refits === 0) return cam;
    return wheel;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new PuppetWorkshop(ctx);
