import {
  bobsOf,
  flip,
  fitFor,
  fitTwoFor,
  GLOW_AFTER,
  REFIT_AFTER,
  isBobs,
  liftSteps,
  looks,
  mod4,
  otherShape,
  poseAtLook,
  poseAtLookTwo,
  shapeFor,
  Show,
  turnFit2,
  ALL_BOBS,
  type Ask,
  type BobAsk,
  type BobsMiss,
  type CamShape,
  type Fit,
  type Fit2,
  type Help,
  type RoundPlan,
  type TurnResult,
} from './logic';

/**
 * Puppet Workshop level 5, A second cam shape (docs/definitions/puppet-workshop-5.md): one bird over the shaft, the
 * round cam and a two-bump cam, one on the shaft and the other on a peg at SHAFT2. Tapping the shaft's cam turns it on
 * the shaft; tapping the peg's cam swaps the two. A full turn of the crank shows how many times the bird bobs (the cam's
 * shape) and what it does when the flower looks (the cam's fit). Pure: the scene reads it and never decides a rule.
 */

// ---- The two-bump cam, in model units (y down, origin at the shaft) ----

/** Base radius and half-stroke: r₀ + s + s″ = R0 + A2 + 3·A2·cos 2α ≥ R0 − 2·A2 = 34 > 0, so the cam is convex. */
export const R0 = 64;
export const A2 = 15;

/** The shaft angle at which the two-bump cam's bumps point across (left and right). */
export const phi2 = (fit: Fit2) => (fit === 'across' ? 0 : Math.PI / 2);

/** The flat foot's lift above its lowest position at cam body rotation α: A2·(1 − cos 2α). */
export const liftAt2 = (alpha: number) => A2 * (1 - Math.cos(2 * alpha));
export const lift2 = (fit: Fit2, theta: number) => liftAt2(theta - phi2(fit));
/** The foot's lower face and where it touches the cam, measured sideways from the rod's line. */
export const footBottom2 = (fit: Fit2, theta: number) => -(R0 + lift2(fit, theta));
export const contactOffset2 = (fit: Fit2, theta: number) => -2 * A2 * Math.sin(2 * (theta - phi2(fit)));

/** The lift after k quarter turns in units of A2: across 0,2,0,2; up and down 2,0,2,0. */
export function lift2Steps(fit: Fit2, k: number): number {
  return (((k + (fit === 'updown' ? 1 : 0)) % 2) + 2) % 2 === 1 ? 2 : 0;
}

/**
 * The two-bump cam's outline in its own frame at body angle β: the envelope of the foot's lines, so a flat foot at
 * height −p(α) touches it exactly when the cam is rotated by α (Pixi's rotation, clockwise on screen).
 */
export function contour2(beta: number): { x: number; y: number } {
  const p = R0 + liftAt2(beta);
  const dp = 2 * A2 * Math.sin(2 * beta);
  return { x: -dp * Math.cos(beta) - p * Math.sin(beta), y: dp * Math.sin(beta) - p * Math.cos(beta) };
}

// ---- The rules ----

/** What the bird does at the look with this cam on the shaft. */
export const poseOf = (shape: CamShape, fit: Fit, fitTwo: Fit2): Ask =>
  shape === 'one' ? poseAtLook(fit) : poseAtLookTwo(fitTwo);

/** The cam on the shaft lifts the bird to its highest after k quarter turns (a bob's peak). */
export const peakAt = (shape: CamShape, fit: Fit, fitTwo: Fit2, k: number) =>
  shape === 'one' ? liftSteps(fit, k) === 2 : lift2Steps(fitTwo, k) === 2;

/** Bobs in one full turn: one per bump. */
export function bobsInTurn(shape: CamShape, fit: Fit, fitTwo: Fit2): number {
  let n = 0;
  for (let k = 1; k <= 4; k++) if (peakAt(shape, fit, fitTwo, k)) n++;
  return n;
}

/** The ask is met: the cam with the asked number of bumps is on the shaft, fitted so the bird does the asked pose. */
export const metBob = (shape: CamShape, fit: Fit, fitTwo: Fit2, ask: BobAsk) =>
  shape === shapeFor(ask.bobs) && poseOf(shape, fit, fitTwo) === ask.pose;

/** What is wrong for an ask: the cam on the shaft, the asked cam's fit, both, or nothing. */
export function missOf(shape: CamShape, fit: Fit, fitTwo: Fit2, ask: BobAsk): BobsMiss | null {
  const target = shapeFor(ask.bobs);
  const fitRight = target === 'one' ? fit === fitFor(ask.pose) : fitTwo === fitTwoFor(ask.pose);
  const shapeRight = shape === target;
  if (shapeRight && fitRight) return null;
  if (shapeRight) return 'fit';
  return fitRight ? 'shape' : 'both';
}

/** A full turn's result: a quarter turn's, plus whether it reached a peak and, after a full turn, the bobs seen. */
export interface CamTurn extends TurnResult {
  peak: boolean;
  /** After a full turn (k ≡ 0 mod 4): how many times the bird bobbed; null otherwise. */
  bobs: 1 | 2 | null;
}

const toggle = (a: Ask): Ask => (a === 'bow' ? 'stretch' : 'bow');
const bobAsk = (bobs: 1 | 2, pose: Ask): BobAsk => ALL_BOBS.find((b) => b.bobs === bobs && b.pose === pose)!;

/**
 * Level 5's round: `fit` (inherited) is the round cam's fit, `fitTwo` the two-bump cam's, `shape` the cam on the shaft.
 * A case is judged after each full turn, not at the look. Misses are always 0; help is counted once per case.
 */
export class SecondCam extends Show {
  // Declared, not initialised: Show's constructor sets them through startCase before a field initialiser would run.
  declare shape: CamShape;
  declare fitTwo: Fit2;

  constructor(plan: RoundPlan) {
    super(plan);
    if (!this.shape) this.shape = 'one';
    if (!this.fitTwo) this.fitTwo = 'across';
  }

  override get twoRiders() {
    return false;
  }

  /** The case's ask (null in the free show). */
  get bobAsk(): BobAsk | null {
    const a = this.ask;
    return a && isBobs(a) ? a : null;
  }

  /** What the bird does at the look with the cam now on the shaft. */
  get pose(): Ask {
    return poseOf(this.shape, this.fit, this.fitTwo);
  }

  get miss(): BobsMiss | null {
    const a = this.bobAsk;
    return a ? missOf(this.shape, this.fit, this.fitTwo, a) : null;
  }

  /** Only the cam that helps next glows: the peg's (a swap) when the wrong cam is on the shaft, else the shaft's. */
  override get glowCams(): (1 | 2)[] {
    if (!this.glowing || this.done) return [];
    const h = this.help();
    return h === 'swap' ? [2] : h === 'refit' ? [1] : [];
  }

  /** Swap first when the wrong cam is on the shaft, then turn the shaft's cam, then turn the crank. */
  override help(): Help {
    const m = this.miss;
    if (m === null) return 'turn';
    return m === 'fit' ? 'refit' : 'swap';
  }

  protected override startCase() {
    this.k = 0;
    this.turnedInCase = false;
    this.unmetLooks = 0;
    this.glowing = false;
    const start = this.ask ? this.plan.cams?.[this.index] : undefined;
    if (start) ({ shape: this.shape, fit: this.fit, fitTwo: this.fitTwo } = start);
  }

  /** One quarter turn of the crank: the look shows the pose, a full turn judges the case. */
  override turn(): CamTurn {
    const out: CamTurn = {
      look: null,
      look2: null,
      pair: null,
      met: false,
      unmet: false,
      glow: false,
      autoRefit: false,
      peak: false,
      bobs: null,
    };
    if (this.done) return out;
    this.k++;
    if (this.inShow) this.showTurns++;
    else this.turnedInCase = true;
    out.peak = peakAt(this.shape, this.fit, this.fitTwo, this.k);
    if (looks(this.k)) out.look = this.pose;
    if (mod4(this.k) !== 0) return out;
    out.bobs = bobsOf(this.shape);
    const a = this.bobAsk;
    if (!a) return out;
    if (metBob(this.shape, this.fit, this.fitTwo, a)) {
      out.met = true;
      return out;
    }
    out.unmet = true;
    this.unmetLooks++;
    if (!this.glowing && this.unmetLooks >= GLOW_AFTER) {
      this.glowing = true;
      this.count();
      out.glow = true;
    } else if (this.glowing && this.unmetLooks >= GLOW_AFTER + REFIT_AFTER) {
      this.count();
      out.autoRefit = true;
    }
    return out;
  }

  /** Cam 1 turns the shaft's cam on its shaft (a half turn for the round cam, a quarter turn for the two-bump cam); cam 2 swaps. */
  override refit(cam: 1 | 2 = 1) {
    if (this.done) return;
    if (cam === 2) this.shape = otherShape(this.shape);
    else if (this.shape === 'one') this.fit = flip(this.fit);
    else this.fitTwo = turnFit2(this.fitTwo);
    this.k = 0;
    this.refits++;
    if (this.inShow) this.showRefits++;
    this.unmetLooks = 0;
    this.glowing = false;
  }

  private canPick() {
    return !this.inShow && !this.turnedInCase && !this.done && !!this.bobAsk;
  }

  private repick(ask: BobAsk) {
    this.asks[this.index] = ask;
    this.k = 0;
    this.unmetLooks = 0;
    this.glowing = false;
  }

  /**
   * The role swap's first picture: before the first turn, ask for the other number of bobs. The cams swap so the wrong
   * (or right) cam is still on the shaft, and the newly asked cam's fit matches the pose exactly as the old one did, so
   * the case keeps its distance and still starts unmet.
   */
  pickBobs(): boolean {
    const a = this.bobAsk;
    if (!a || !this.canPick()) return false;
    const miss = this.miss;
    const fitRight = miss === null || miss === 'shape';
    const next = bobAsk(a.bobs === 1 ? 2 : 1, a.pose);
    this.shape = otherShape(this.shape);
    if (next.bobs === 1) this.fit = fitRight ? fitFor(a.pose) : flip(fitFor(a.pose));
    else this.fitTwo = fitRight ? fitTwoFor(a.pose) : turnFit2(fitTwoFor(a.pose));
    this.repick(next);
    return true;
  }

  /** The second picture: before the first turn, ask for the other pose; both cams turn so the distance stays the same. */
  pickBobPose(): boolean {
    const a = this.bobAsk;
    if (!a || !this.canPick()) return false;
    this.fit = flip(this.fit);
    this.fitTwo = turnFit2(this.fitTwo);
    this.repick(bobAsk(a.bobs, toggle(a.pose)));
    return true;
  }
}
