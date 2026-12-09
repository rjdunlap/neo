import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  birdArt,
  bobRequestArt,
  bowArt,
  boxArt,
  camArt,
  drawChain,
  flowerHead,
  followerArt,
  handwheelArt,
  pairRequestArt,
  pegArt,
  postArt,
  requestArt,
  sprocketArt,
  twoBumpCamArt,
} from './art';
import { A2, liftAt2, phi2, R0, SecondCam, type CamTurn } from './second-cam';
import {
  angleOf,
  BIRD_R,
  boxFor,
  chainRuns,
  chainSlot,
  collarsFor,
  CRANK,
  E,
  FLOWER,
  LID_TOP,
  phi,
  R,
  isBobs,
  isPair,
  isPoses,
  pictureRiders,
  roundFor,
  secondChainRuns,
  SHAFT,
  SHAFT2,
  Show,
  SPROCKET_R,
  workshopLayout,
  type Ask,
  type BobAsk,
  type Fit,
  type Fit2,
  type Pair,
  type Poses,
  type Request,
  type RoundPlan,
  type WorkshopLayout,
} from './logic';

/** Seconds one quarter turn takes, and a refit (the cam slides off, flips and slides back on). */
const TURN_TIME = 0.4;
const REFIT_TIME = 0.6;

/** A running motion: the shaft angle θ (crank, chain, flower) and each cam's own rotation α, from → to. */
interface Motion {
  kind: 'turn' | 'refit';
  t: number;
  dur: number;
  theta: [number, number];
  alpha: [number, number];
  alpha2: [number, number];
  /** Which cams are flipping (they swell as they slide off and back on). */
  flips: [boolean, boolean];
  /** Level 5: where the cams sit, 0 with the round cam on the shaft and 1 with the two-bump cam there. */
  slide: [number, number];
}

/** A one-word ask (levels 2–3); level 4's asks are pairs of poses. */
type Word = Ask | Pair;

/** The line for what the birds did at the flower's look. */
const LOOK_LINE: Record<Word, LineId> = {
  bow: 'workshop.bowed',
  stretch: 'workshop.stretched',
  together: 'workshop.together',
  turns: 'workshop.turns',
};
/** The nudge when the look did the other thing than the ask. */
const NOT_LINE: Record<Word, LineId> = {
  bow: 'workshop.not.bow',
  stretch: 'workshop.not.stretch',
  together: 'workshop.not.together',
  turns: 'workshop.not.turns',
};
const ASK_LINE: Record<Word, LineId> = {
  bow: 'workshop.instruct.ask.bow',
  stretch: 'workshop.instruct.ask.stretch',
  together: 'workshop.instruct.ask.together',
  turns: 'workshop.instruct.ask.turns',
};
/** Level 4: the ask for each bird's pose, near bird first (s stretch, b bow). */
const POSES_LINE: Record<string, LineId> = {
  ss: 'workshop.instruct.poses.ss',
  sb: 'workshop.instruct.poses.sb',
  bs: 'workshop.instruct.poses.bs',
  bb: 'workshop.instruct.poses.bb',
};
/** Level 4's nudge for one wrong bird, by which bird and what it should do instead. */
const NOT_BIRD_LINE: Record<'near' | 'far', Record<Ask, LineId>> = {
  near: { bow: 'workshop.not.near.bow', stretch: 'workshop.not.near.stretch' },
  far: { bow: 'workshop.not.far.bow', stretch: 'workshop.not.far.stretch' },
};
const posesLine = (a: Poses) => POSES_LINE[a[0][0] + a[1][0]];
/** Level 5: the ask by bobs and pose (s stretch, b bow). */
const BOBS_LINE: Record<string, LineId> = {
  '1s': 'workshop.instruct.bobs.1s',
  '1b': 'workshop.instruct.bobs.1b',
  '2s': 'workshop.instruct.bobs.2s',
  '2b': 'workshop.instruct.bobs.2b',
};
const bobsLine = (a: BobAsk) => BOBS_LINE[`${a.bobs}${a.pose[0]}`];
/** Level 5's nudge after a full turn that did not meet the ask, by what is wrong and what was asked. */
function notBobsLine(miss: 'shape' | 'fit' | 'both', a: BobAsk): LineId {
  if (miss === 'fit') return a.pose === 'bow' ? 'workshop.not.fit.bow' : 'workshop.not.fit.stretch';
  if (miss === 'shape') return a.bobs === 2 ? 'workshop.not.bobs.2' : 'workshop.not.bobs.1';
  return a.bobs === 2 ? 'workshop.not.bobsAndFit.2' : 'workshop.not.bobsAndFit.1';
}
/** The round cam's foot height and lift at its rotation α; the two-bump cam's. */
const footOne = (alpha: number) => E * Math.cos(alpha) - R;
const footTwo = (alpha: number) => -(R0 + liftAt2(alpha));
/** The shortest way from a0 to a rest angle, given the cam's symmetry period. */
function nearest(a0: number, rest: number, period: number) {
  let a1 = rest;
  while (a1 - a0 > period / 2 + 1e-6) a1 -= period;
  while (a0 - a1 > period / 2 + 1e-6) a1 += period;
  return a1;
}

class PuppetWorkshop implements Game {
  readonly plan: RoundPlan;
  readonly show: Show;
  /** Level 5's round (the same object as `show`), or null below level 5. */
  private readonly cams: SecondCam | null;
  /** Level 5: 0 with the round cam on the shaft, 1 with the two-bump cam there (eased during a swap). */
  private slide = 0;
  /** Level 5: the cams as last drawn at rest, so a glide knows which one changed. */
  private rest: { shape: 'one' | 'two'; fit: Fit; fitTwo: Fit2 } | null = null;
  private peg: Graphics | null = null;
  private alive = true;
  private view: View;
  private lay: WorkshopLayout | null = null;
  /** The shaft angle and each cam's rotation on screen (α = θ − φ when at rest). */
  private theta = 0;
  private alpha = 0;
  private alpha2 = 0;
  private motion: Motion | null = null;
  private queued = false;
  /** A met case, the finish or a spoken beat is playing: taps wait. */
  private busy = false;

  private readonly backdrop: Backdrop;
  private readonly rig = new Container();
  private readonly chain = new Graphics();
  /** Level 3's second chain, from the cam shaft to the second cam shaft, behind both cams. */
  private readonly chain2 = new Graphics();
  private readonly glow = new Graphics();
  private readonly ui = new Container();
  private sprockets: Graphics[] = [];
  private cam: Container | null = null;
  private follower: Container | null = null;
  private bird: Container | null = null;
  /** Level 3's second rider: its cam, follower and bird. */
  private cam2: Container | null = null;
  private follower2: Container | null = null;
  private bird2: Container | null = null;
  private head: Container | null = null;
  private wheel: Container | null = null;
  private friend: Critter | null = null;
  /** Tap targets in screen space: the handwheel and the cam's swept circle. */
  wheelHit: Container | null = null;
  camHit: Container | null = null;
  cam2Hit: Container | null = null;
  pictures: Container[] = [];
  /** Level 4: which rider each picture shows (null below level 4). */
  private pictureRiders: [1 | 2, 1 | 2] | null = null;
  bowButton: Container | null = null;
  private wheelGlow = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = roundFor(ctx.level, ctx.rng);
    this.cams = this.plan.level >= 5 ? new SecondCam(this.plan) : null;
    this.show = this.cams ?? new Show(this.plan);
    this.atRest();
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
    if (a) return isBobs(a) ? bobsLine(a) : isPoses(a) ? posesLine(a) : ASK_LINE[a];
    if (this.cams) return 'workshop.instruct.show.cams';
    return this.plan.level >= 2 ? 'workshop.instruct.show' : 'workshop.instruct.turn';
  }

  /** Every cam at its start-pose rotation, and (level 5) the cams where the round says they sit. */
  private atRest() {
    this.theta = 0;
    const c = this.cams;
    if (c) {
      this.alpha = -phi(c.fit);
      this.alpha2 = -phi2(c.fitTwo);
      this.slide = c.shape === 'two' ? 1 : 0;
      this.rest = { shape: c.shape, fit: c.fit, fitTwo: c.fitTwo };
      return;
    }
    this.alpha = -phi(this.show.fit);
    this.alpha2 = -phi(this.show.fit2);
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
      .forEach(
        (c) => c !== this.chain && c !== this.chain2 && c !== this.glow && c.destroy({ children: true }),
      );
    this.ui.removeChildren().forEach((c) => c.destroy({ children: true }));
    if (this.friend) {
      this.ctx.untrack(this.friend);
      this.friend = null;
    }
    const l = workshopLayout(this.view, this.plan.level, this.plan.mirror);
    this.lay = l;
    if (!l) return;
    const { mirror, s } = l;
    const level = this.plan.level;
    const two = this.show.twoRiders;
    const bx = boxFor(level);
    this.rig.position.set(l.origin.x, l.origin.y);
    this.rig.scale.set(mirror ? -s : s, s);

    const slot = chainSlot(false);
    const post = postArt();
    const head = flowerHead(this.plan.flower, this.plan.flowerColor);
    head.position.set(FLOWER.x, FLOWER.y);
    this.head = head;
    const box = boxArt(slot.x, bx, collarsFor(level));
    const sprockets = [CRANK, SHAFT, FLOWER].map((p) => {
      const g = sprocketArt();
      g.position.set(p.x, p.y);
      return g;
    });
    this.sprockets = sprockets;
    const cam = camArt();
    cam.position.set(SHAFT.x, SHAFT.y);
    this.cam = cam;
    this.peg = this.cams ? pegArt(SHAFT2) : null;
    const bird = birdArt(this.plan.birdColor);
    this.bird = bird;
    const follower = followerArt(bird);
    this.follower = follower;
    const wheel = handwheelArt();
    wheel.position.set(CRANK.x, CRANK.y);
    this.wheel = wheel;
    // Level 3: the second chain's sprockets (one behind the cam shaft's, one on the second shaft), its cam and rider.
    const back: Container[] = [];
    this.cam2 = this.follower2 = this.bird2 = null;
    this.chain2.clear();
    if (two) {
      const s2 = [SHAFT, SHAFT2].map((p) => {
        const g = sprocketArt();
        g.position.set(p.x, p.y);
        return g;
      });
      this.sprockets.push(...s2);
      back.push(this.chain2, ...s2);
      const cam2 = camArt();
      cam2.position.set(SHAFT2.x, SHAFT2.y);
      this.cam2 = cam2;
      this.bird2 = birdArt(this.plan.birdColor2);
      this.follower2 = followerArt(this.bird2);
    }
    // Level 5: the two-bump cam is `cam2` (by identity, not by where it sits); the spare cam waits on the peg.
    if (this.cams) {
      this.cam2 = twoBumpCamArt();
      back.push(this.peg!);
    }
    // Back to front: post, box, the second chain, sprockets and chain behind the cams, the followers, the flower head,
    // the handwheel.
    this.rig.addChild(
      post,
      box,
      ...back,
      sprockets[1],
      sprockets[2],
      this.chain,
      sprockets[0],
      cam,
      ...(this.cam2 ? [this.cam2] : []),
      follower,
      ...(this.follower2 ? [this.follower2] : []),
      head,
      wheel,
      this.glow,
    );
    for (const n of this.rig.children) n.eventMode = 'none';

    const friend = new Critter(CRITTERS[this.plan.friend]);
    friend.eventMode = 'none';
    friend.scale.set(0.3);
    // At level 3 the friend stands between the second rod and the box's end.
    friend.position.set(level >= 3 ? (bx.x0 + SHAFT2.x) / 2 - 20 : bx.x0 + 30, LID_TOP - 4);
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
    onTap(camHit, () => this.pressCam(1));
    this.wheelHit = wheelHit;
    this.camHit = camHit;
    this.ui.addChild(wheelHit, camHit);
    this.cam2Hit = null;
    if (l.cam2) {
      const cam2Hit = new Container();
      cam2Hit.hitArea = new Circle(0, 0, l.cam2.w / 2);
      cam2Hit.position.set(l.cam2.x + l.cam2.w / 2, l.cam2.y + l.cam2.h / 2);
      onTap(cam2Hit, () => this.pressCam(2));
      this.cam2Hit = cam2Hit;
      this.ui.addChild(cam2Hit);
    }

    this.pictures = [];
    this.pictureRiders = level === 4 ? pictureRiders(l) : null;
    if (l.pictures)
      l.pictures.forEach((r, i) => {
        const p = new Container();
        p.position.set(r.x + r.w / 2, r.y + r.h / 2);
        p.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
        const rider = this.pictureRiders?.[i];
        if (rider) onTap(p, () => this.pickPose(rider));
        else if (this.cams) onTap(p, () => this.pickBobs(i === 0 ? 'bobs' : 'pose'));
        else {
          const ask = this.pictureAsks()[i];
          p.addChild(
            isPair(ask)
              ? pairRequestArt(ask, [this.plan.birdColor, this.plan.birdColor2], r.w)
              : requestArt(ask, this.plan.birdColor, r.w),
          );
          onTap(p, () => this.pickAsk(ask));
        }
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

  /** The request card's two pictures, in order: bow and stretch, or (level 3) together and take turns. */
  private pictureAsks(): Word[] {
    return this.show.twoRiders
      ? (['together', 'turns'] satisfies Pair[])
      : (['bow', 'stretch'] satisfies Ask[]);
  }

  /** The request card's ring, the pictures' visibility and Take a bow. */
  private refreshUi() {
    const ask = this.show.ask;
    if (this.bowButton) this.bowButton.visible = this.show.canBow;
    const cams = this.cams;
    if (cams) {
      // Level 5: how many bobs, and the pose at the look; both are the ask, so neither dims.
      const a = cams.bobAsk;
      this.pictures.forEach((p, i) => {
        p.visible = a !== null;
        p.removeChildren().forEach((c) => c.destroy({ children: true }));
        if (!a) return;
        const w = this.lay?.pictures?.[i].w ?? 0;
        p.addChild(
          i === 0
            ? bobRequestArt(a.bobs, this.plan.birdColor, w)
            : requestArt(a.pose, this.plan.birdColor, w),
        );
      });
      return;
    }
    const riders = this.pictureRiders;
    if (riders) {
      // Level 4: each picture is one bird in its own colour, in the pose asked of it; both are the ask, so neither dims.
      this.pictures.forEach((p, i) => {
        p.visible = ask !== null;
        p.removeChildren().forEach((c) => c.destroy({ children: true }));
        if (!ask || !isPoses(ask)) return;
        const rider = riders[i];
        const w = this.lay?.pictures?.[i].w ?? 0;
        p.addChild(requestArt(ask[rider - 1], rider === 1 ? this.plan.birdColor : this.plan.birdColor2, w));
      });
      return;
    }
    const asks = this.pictureAsks();
    this.pictures.forEach((p, i) => {
      p.visible = ask !== null;
      const picked = asks[i] === ask;
      p.alpha = picked ? 1 : 0.55;
      p.scale.set(picked ? 1 : 0.9);
    });
  }

  /** One rider on its cam: the follower rests on the cam, and the bird bows low or stands tall. */
  private poseRider(cam: Container, follower: Container, bird: Container, x: number, alpha: number) {
    cam.rotation = alpha;
    // The cam's centre is (−E sin α, E cos α) from the shaft, so the foot's lower face is E cos α − R.
    const lift = E * (1 - Math.cos(alpha));
    follower.position.set(x, E * Math.cos(alpha) - R);
    // Low, the bird leans toward the flower (a bow); high, it stands tall (a stretch).
    const low = 1 - lift / (2 * E);
    bird.rotation = 0.38 * low;
    bird.scale.set(1, 1 + 0.1 * (1 - low));
  }

  /** Put every moving part where θ and the cams' α say. */
  private pose() {
    if (!this.cam || !this.follower || !this.head || !this.wheel || !this.bird) return;
    const th = this.theta;
    if (this.cams && this.cam2) {
      // Level 5: the cams slide between the shaft and the peg; the foot rests on whichever is (mostly) on the shaft.
      const u = this.slide;
      const at = (v: number) => ({ x: SHAFT.x + (SHAFT2.x - SHAFT.x) * v, y: SHAFT.y });
      this.cam.position.copyFrom(at(u));
      this.cam2.position.copyFrom(at(1 - u));
      this.cam.rotation = this.alpha;
      this.cam2.rotation = this.alpha2;
      const foot = footOne(this.alpha) * (1 - u) + footTwo(this.alpha2) * u;
      this.follower.position.set(SHAFT.x, foot);
      const low =
        (1 - (E * (1 - Math.cos(this.alpha))) / (2 * E)) * (1 - u) +
        (1 - liftAt2(this.alpha2) / (2 * A2)) * u;
      this.bird.rotation = 0.38 * low;
      this.bird.scale.set(1, 1 + 0.1 * (1 - low));
    } else this.poseRider(this.cam, this.follower, this.bird, SHAFT.x, this.alpha);
    if (this.cam2 && this.follower2 && this.bird2)
      this.poseRider(this.cam2, this.follower2, this.bird2, SHAFT2.x, this.alpha2);
    this.head.rotation = th;
    this.wheel.rotation = th;
    for (const sp of this.sprockets) sp.rotation = th;
    drawChain(this.chain, chainRuns(false), th * SPROCKET_R);
    if (this.cam2) drawChain(this.chain2, secondChainRuns(false), th * SPROCKET_R);
    this.glow.clear();
    // At level 3 both cams glow (flipping either one fixes it); at level 4 only the wrong ones.
    for (const c of this.show.glowCams.map((n) => (n === 1 ? SHAFT : SHAFT2)))
      this.glow.circle(c.x, c.y, R + E + 12).stroke({ color: swatch.yellow.fill, width: 10, alpha: 0.8 });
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
      this.alpha2 = m.alpha2[0] + (m.alpha2[1] - m.alpha2[0]) * u;
      this.slide = m.slide[0] + (m.slide[1] - m.slide[0]) * u;
      const swell = 1 + 0.14 * Math.sin(Math.PI * (m.t / m.dur));
      if (m.flips[0]) this.cam?.scale.set(swell);
      if (m.flips[1]) this.cam2?.scale.set(swell);
      if (m.t >= m.dur) {
        this.motion = null;
        this.cam?.scale.set(1);
        this.cam2?.scale.set(1);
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
    const c = this.cams;
    if (c) {
      // Level 5: only the cam on the shaft turns with it; the spare waits still on its peg.
      const q = Math.PI / 2;
      this.motion = {
        kind: 'turn',
        t: 0,
        dur: TURN_TIME,
        theta: [th, th + q],
        alpha: [this.alpha, this.alpha + (c.shape === 'one' ? q : 0)],
        alpha2: [this.alpha2, this.alpha2 + (c.shape === 'two' ? q : 0)],
        flips: [false, false],
        slide: [this.slide, this.slide],
      };
      return;
    }
    this.motion = {
      kind: 'turn',
      t: 0,
      dur: TURN_TIME,
      theta: [th, th + Math.PI / 2],
      alpha: [th - phi(this.show.fit), th + Math.PI / 2 - phi(this.show.fit)],
      alpha2: [th - phi(this.show.fit2), th + Math.PI / 2 - phi(this.show.fit2)],
      flips: [false, false],
      slide: [0, 0],
    };
  }

  /** A quarter turn has finished: the rules say what happened. */
  private turned() {
    if (this.cams) return this.turnedCams(this.cams.turn());
    const r = this.show.turn();
    this.refreshUi();
    if (r.look) {
      // Each bird chirps its own note: high stretched, low bowed.
      const note = (a: Ask) => (a === 'stretch' ? 14 : 7);
      sfx.chirp(note(r.look));
      const look2 = r.look2;
      if (look2)
        void this.ctx.tw.wait(0.18).then(() => {
          if (this.alive) sfx.chirp(note(look2));
        });
      const what: Word = r.pair ?? r.look;
      if (r.met) return void this.met(this.plan.level >= 4 ? null : what);
      if (this.plan.level >= 4) {
        // The nudge itself says what the wrong bird did; the cam fitting itself speaks for itself.
        if (!r.autoRefit) void this.ctx.say(this.notPosesLine());
      } else
        void this.ctx.say(LOOK_LINE[what]).then(() => {
          if (!this.alive || !r.unmet || this.show.done) return;
          if (r.autoRefit) return;
          const a = this.show.ask;
          if (a && !isPoses(a) && !isBobs(a)) void this.ctx.say(NOT_LINE[a]);
        });
      if (r.glow) void this.ctx.say(this.hintLine());
      if (r.autoRefit) return void this.refit(true, this.show.help() === 'refit' ? 1 : 2);
    }
    if (this.queued) {
      this.queued = false;
      this.startTurn();
    }
  }

  /**
   * Level 5's quarter turn: the bird chirps its pose at the look, a high chirp at each other peak, and a full turn is
   * judged (bobs and pose) with a nudge that says what to change.
   */
  private turnedCams(r: CamTurn) {
    const c = this.cams!;
    this.refreshUi();
    if (r.look) sfx.chirp(r.look === 'stretch' ? 14 : 7);
    else if (r.peak) sfx.chirp(14);
    if (r.met) return void this.met(null);
    if (r.unmet) {
      const a = c.bobAsk;
      const miss = c.miss;
      if (!r.autoRefit && a && miss) void this.ctx.say(notBobsLine(miss, a));
      if (r.glow) void this.ctx.say(this.hintLine());
      if (r.autoRefit) return void this.refit(true, c.help() === 'swap' ? 2 : 1);
    }
    if (this.queued) {
      this.queued = false;
      this.startTurn();
    }
  }

  private hintLine(): LineId {
    const c = this.cams;
    if (c) {
      const h = c.help();
      return h === 'swap'
        ? 'workshop.hint.swap'
        : h === 'refit'
          ? 'workshop.hint.turnCam'
          : 'workshop.hint.crank';
    }
    if (this.plan.level >= 4) return 'workshop.hint.which';
    return this.show.twoRiders ? 'workshop.hint.two' : 'workshop.hint';
  }

  /** Level 4's nudge after an unmet look: which bird did the other thing, or both. */
  private notPosesLine(): LineId {
    const a = this.show.ask;
    const wrong = this.show.wrong;
    if (!a || !isPoses(a) || wrong.length !== 1) return 'workshop.not.both';
    return NOT_BIRD_LINE[wrong[0] === 1 ? 'near' : 'far'][a[wrong[0] - 1]];
  }

  /** A press on a cam: fit it the other way round (any time no turn is running). */
  private pressCam(cam: 1 | 2) {
    if (!this.still) return;
    this.queued = false;
    this.refit(false, cam);
  }

  /** Slide a cam off, flip it a half turn and slide it back on, while everything glides back to the start pose. */
  private refit(byItself: boolean, cam: 1 | 2 = 1) {
    this.show.refit(cam);
    this.glide();
    sfx.whoosh();
    if (!byItself) void this.ctx.say(this.refitLine(cam));
    this.refreshUi();
  }

  /** What a tap on a cam says: a flip; at level 5 a swap or the two-bump cam's quarter turn. */
  private refitLine(cam: 1 | 2): LineId {
    const c = this.cams;
    if (!c) return 'workshop.refit';
    if (cam === 2) return c.shape === 'two' ? 'workshop.swap.two' : 'workshop.swap.one';
    return c.shape === 'two' ? 'workshop.turnCam' : 'workshop.refit';
  }

  /**
   * Level 5's glide back to the start pose: the cams slide to where they now sit (a swap), the one on the shaft comes to
   * its fit's start rotation and the spare to its rest on the peg; a cam that swapped or turned swells on the way.
   */
  private glideCams(c: SecondCam) {
    const th0 = this.theta % (2 * Math.PI);
    const th1 = th0 > Math.PI ? 2 * Math.PI : 0;
    const was = this.rest ?? { shape: c.shape, fit: c.fit, fitTwo: c.fitTwo };
    const swapped = was.shape !== c.shape;
    const f1 = swapped || was.fit !== c.fit;
    const f2 = swapped || was.fitTwo !== c.fitTwo;
    const a1 = nearest(this.alpha, -phi(c.fit) + (c.shape === 'one' ? th1 : 0), 2 * Math.PI);
    const a2 = nearest(this.alpha2, -phi2(c.fitTwo) + (c.shape === 'two' ? th1 : 0), Math.PI);
    this.rest = { shape: c.shape, fit: c.fit, fitTwo: c.fitTwo };
    this.theta = th0;
    this.motion = {
      kind: 'refit',
      t: 0,
      dur: f1 || f2 ? REFIT_TIME : 0.45,
      theta: [th0, th1],
      alpha: [this.alpha, a1],
      alpha2: [this.alpha2, a2],
      flips: [f1, f2],
      slide: [this.slide, c.shape === 'two' ? 1 : 0],
    };
  }

  /**
   * Back to the start pose with the show's current fits. A cam whose fit changed flips on the way (it lands a half turn
   * from where the crank's rotation alone would put it).
   */
  private glide() {
    if (this.cams) return this.glideCams(this.cams);
    const th0 = this.theta % (2 * Math.PI);
    const th1 = th0 > Math.PI ? 2 * Math.PI : 0;
    // Each cam takes the short way to its new rotation, a half turn when it flips.
    const target = (a0: number, fit: 'down' | 'up'): [[number, number], boolean] => {
      let a1 = -phi(fit) + th1;
      while (a1 - a0 > Math.PI + 1e-6) a1 -= 2 * Math.PI;
      while (a0 - a1 > Math.PI + 1e-6) a1 += 2 * Math.PI;
      const plain = a0 + (th1 - th0);
      return [[a0, a1], Math.abs(a1 - plain) > 1e-6 && Math.abs(Math.abs(a1 - plain) - 2 * Math.PI) > 1e-6];
    };
    const [alpha, f1] = target(this.alpha, this.show.fit);
    const [alpha2, f2] = target(this.alpha2, this.show.fit2);
    this.theta = th0;
    this.motion = {
      kind: 'refit',
      t: 0,
      dur: f1 || (f2 && !!this.cam2) ? REFIT_TIME : 0.45,
      theta: [th0, th1],
      alpha,
      alpha2,
      flips: [f1, f2 && !!this.cam2],
      slide: [0, 0],
    };
  }

  /** Level 4: a picture tap toggles that bird's asked pose before the crank first turns, and its cam flips with it. */
  private pickPose(rider: 1 | 2) {
    if (!this.still || !this.show.pickPose(rider)) return;
    sfx.pop();
    this.glide();
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /** Level 5: a picture tap asks for the other number of bobs or the other pose before the crank first turns. */
  private pickBobs(which: 'bobs' | 'pose') {
    const c = this.cams;
    if (!c || !this.still || !(which === 'bobs' ? c.pickBobs() : c.pickBobPose())) return;
    sfx.pop();
    this.glide();
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /** The friend picks the other ask before the crank first turns; a cam flips so the case still starts unmet. */
  private pickAsk(ask: Request) {
    if (!this.still || this.show.ask === ask) return;
    const before = [this.show.fit, this.show.fit2];
    if (!this.show.pickAsk(ask)) return;
    sfx.pop();
    if (this.show.fit !== before[0] || this.show.fit2 !== before[1]) this.glide();
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /** The ask was met: the friend claps, then the next ask (or the free show) begins. */
  private async met(look: Word | null) {
    this.busy = true;
    this.queued = false;
    sfx.clap();
    this.friend?.cheer();
    this.ctx.pet.cheer();
    if (look) await this.ctx.say(LOOK_LINE[look]);
    if (!this.alive) return;
    await this.ctx.say('workshop.met');
    if (!this.alive) return;
    this.show.nextCase();
    this.glide();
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
      const bx = boxFor(this.plan.level);
      const flap = new Graphics()
        .rect(bx.x0, LID_TOP, bx.x1 - bx.x0, bx.y1 - LID_TOP)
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

  /**
   * The pause sheet's Show a hint: the cam (cam 2 at level 3) refits itself, or the crank turns once by itself (once per
   * ask).
   */
  askForHint() {
    if (!this.still) return;
    const h = this.show.askHint();
    void this.ctx.say(this.hintLine());
    if (h === 'refit') this.refit(true, 1);
    else if (h === 'refit2' || h === 'swap') this.refit(true, 2);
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
    this.atRest();
    this.refreshUi();
    void this.ctx.instruct(this.instruction());
  }

  /**
   * The ghost finger follows the rules' help: turn to the look, flip the cam (cam 2 at level 3) when the look did not
   * meet the ask; in a free show (levels 1 and 3) two turns, a cam-1 flip, then on to the bow.
   */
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
    const peg: TouchIntent | null =
      this.cam2Hit && l.cam2 ? { tap: { on: this.cam2Hit, ...centre(l.cam2) }, pause: 0.8 } : null;
    if (this.cams) {
      // Level 5: a full turn first; after an unmet one, swap (the peg) or turn the shaft's cam, then the other straight after.
      if (s.ask) {
        const h = s.help();
        const fixing = s.unmetLooks >= 1 || (s.turnedInCase && s.k === 0);
        if (h === 'turn' || !fixing) return wheel;
        return h === 'swap' && peg ? peg : cam;
      }
      return s.showTurns === 2 && s.showRefits === 0 && peg ? peg : wheel;
    }
    if (s.ask) {
      const h = s.help();
      // At level 4 a second wrong cam is flipped straight after the first, before turning again.
      const flipping = s.unmetLooks >= 1 || (this.plan.level >= 4 && s.turnedInCase && s.k === 0);
      if (h === 'turn' || !flipping) return wheel;
      if (h === 'refit2' && this.cam2Hit && l.cam2)
        return { tap: { on: this.cam2Hit, ...centre(l.cam2) }, pause: 0.8 };
      return cam;
    }
    if (this.plan.level !== 2 && s.showTurns === 2 && s.showRefits === 0) return cam;
    return wheel;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new PuppetWorkshop(ctx);
