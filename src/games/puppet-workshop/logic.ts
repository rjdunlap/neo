import type { CritterName } from '../../art/critter';
import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Puppet Workshop (docs/definitions/puppet-workshop.md): a show box whose one crank turns a chain, a cam and a flower.
 * The songbird rides a rod whose flat foot rests on the cam, so its height is always the cam's lift at the shaft's angle.
 * Everything here is pure: the scene reads it and never decides a rule itself.
 */

export const LEVELS: BandLevels = { prek: { min: 1, max: 1 }, school: { min: 1, max: 5 } };

export const LEVEL_NAMES: Record<number, string> = {
  1: 'Make it move',
  2: 'Bow or stretch',
  3: 'Two riders',
  4: 'This bird, that bird',
  5: 'A second cam shape',
};

export function describeLevel(level: number): string {
  if (level >= 5)
    return 'A second cam shape: three asks to make the bird bob once or twice a turn and bow or stretch when the flower looks, then a free show';
  if (level >= 4)
    return 'This bird, that bird: three asks that set what each of two birds does at the look, by fitting each cam the right way round, then a free show';
  if (level >= 3)
    return 'Two riders: three asks to make two birds take turns or move together by flipping either cam, then a free show';
  return level >= 2
    ? 'Bow or stretch: three asks to make the bird bow or stretch up when the flower looks at it, by fitting the cam the right way round, then a free show'
    : 'Make it move: turn the crank, flip the cam whenever she likes and watch the bird and flower, then take a bow';
}

// ---- The mechanism, in model units at full size; origin at the cam shaft, y down, the flower on the right. ----

/** The cam disc's radius and how far off-centre it is mounted (the eccentric). */
export const R = 68;
export const E = 26;
/** The follower's flat foot: at least 2E + 16 wide so the contact point never reaches its edge. */
export const FOOT_W = 76;
export const FOOT_H = 12;
/** Every sprocket has the same teeth, so the same pitch radius. */
export const SPROCKET_R = 24;
export const TEETH = 12;
/** The crank's handwheel, a separate disc in front of its sprocket. */
export const HANDWHEEL_R = 95;
/** The lid: its top and bottom edges; the rod's collar sits in it. */
export const LID_TOP = -136;
export const LID_BOTTOM = -122;
export const COLLAR_HALF = 14;
/** The box's outline and floor (levels 1–2; level 3 widens it for the second rider, `boxFor`). */
export const BOX = { x0: -130, x1: 215, y0: LID_TOP, y1: 130 };
export const FLOOR = 118;
/** The rod above the foot's top, and the bird on it. */
export const ROD = 170;
export const BIRD_R = 36;

export interface Pt {
  x: number;
  y: number;
}

/** The three sprocket centres: the crank axle at the box's corner on the flower's side, the cam shaft, the flower's post. */
export const CRANK: Pt = { x: 215, y: 95 };
export const SHAFT: Pt = { x: 0, y: 0 };
export const FLOWER: Pt = { x: 215, y: -240 };
/** Level 3's second cam shaft, on the side away from the flower, joined to the cam shaft by a second short chain. */
export const SHAFT2: Pt = { x: -240, y: 0 };

/** The box at a level: level 3 widens it on the side away from the flower to hold the second cam. */
export const boxFor = (level: number) => (level >= 3 ? { ...BOX, x0: SHAFT2.x - 130 } : BOX);
/** Levels 3–4 have two riders; level 5 keeps the wide box but has one rider and a spare cam on a peg at SHAFT2. */
export const hasTwoRiders = (level: number) => level === 3 || level === 4;
/** The rods' collars in the lid at a level (their x; the rods stand over the cam shafts). */
export const collarsFor = (level: number): number[] =>
  hasTwoRiders(level) ? [SHAFT.x, SHAFT2.x] : [SHAFT.x];

export type Fit = 'down' | 'up';
export type Ask = 'bow' | 'stretch';
/** Level 3's asks for the two riders. */
export type Pair = 'together' | 'turns';
/** Level 4's asks: what rider 1 (by the flower) and rider 2 (the far bird) each do at the look. */
export type Poses = readonly [Ask, Ask];
/** Level 5's asks: how many times the bird bobs in one full turn, and what it does at the look. */
export interface BobAsk {
  readonly bobs: 1 | 2;
  readonly pose: Ask;
}
/** Anything a friend can ask for. */
export type Request = Ask | Pair | Poses | BobAsk;
export const isPair = (r: Request): r is Pair => r === 'together' || r === 'turns';
export const isPoses = (r: Request): r is Poses => Array.isArray(r);
export const isBobs = (r: Request): r is BobAsk => typeof r === 'object' && !Array.isArray(r);

/** The shaft angle at which the cam's bump points straight down. */
export const phi = (fit: Fit) => (fit === 'down' ? 0 : Math.PI);
export const flip = (fit: Fit): Fit => (fit === 'down' ? 'up' : 'down');
export const mod4 = (k: number) => ((k % 4) + 4) % 4;
/** The shaft angle after k quarter turns, clockwise on screen. */
export const angleOf = (k: number) => (k * Math.PI) / 2;

/** The flat foot's lift above its lowest position: exactly e(1 − cos(θ − φ)). */
export const lift = (fit: Fit, theta: number) => E * (1 - Math.cos(theta - phi(fit)));

/** The lift after k quarter turns, in units of E, as an exact integer: bump down 0,1,2,1; bump up 2,1,0,1. */
export function liftSteps(fit: Fit, k: number): number {
  const q = mod4(k + (fit === 'up' ? 2 : 0));
  return q === 0 ? 0 : q === 2 ? 2 : 1;
}

/** The cam disc's centre at shaft angle θ (the bump is on the far side of the centre from the shaft). */
export const camCentre = (fit: Fit, theta: number): Pt => ({
  x: -E * Math.sin(theta - phi(fit)),
  y: E * Math.cos(theta - phi(fit)),
});

/** Where the foot touches the cam, measured sideways from the rod's line. */
export const contactOffset = (fit: Fit, theta: number) => camCentre(fit, theta).x;

/** The foot's lower face (it rests on the cam's top) at shaft angle θ. */
export const footBottom = (fit: Fit, theta: number) => camCentre(fit, theta).y - R;

/** The flower looks at the bird every second half turn. */
export const looks = (k: number) => mod4(k) === 2;

/** What the bird does when the flower looks at it: bump down lifts it (a stretch), bump up lets it bow. */
export const poseAtLook = (fit: Fit): Ask => (fit === 'down' ? 'stretch' : 'bow');
export const meets = (fit: Fit, ask: Ask) => poseAtLook(fit) === ask;
/** The fit a case starts from, the one that does not meet its ask. */
export const unmetFit = (ask: Ask): Fit => (ask === 'bow' ? 'down' : 'up');

/** What two riders do at any angle: the same fit moves them together, opposite fits make them take turns. */
export const pairOf = (fit1: Fit, fit2: Fit): Pair => (fit1 === fit2 ? 'together' : 'turns');
/** Both fit pairs that give the asked relation meet it: flipping either cam toggles it. */
export const metPair = (fit1: Fit, fit2: Fit, ask: Pair) => pairOf(fit1, fit2) === ask;

/** The fit that meets an ask: bump down for a stretch, bump up for a bow. */
export const fitFor = (ask: Ask): Fit => flip(unmetFit(ask));
/** Level 4: each bird does its own asked pose at the look, so exactly one fit pair meets each ask. */
export const metPoses = (fit1: Fit, fit2: Fit, [a1, a2]: Poses) => meets(fit1, a1) && meets(fit2, a2);
/** Level 4: the cams whose bird does the other thing at the look, near bird first (none, one or both). */
export function wrongCams(fit1: Fit, fit2: Fit, [a1, a2]: Poses): (1 | 2)[] {
  const out: (1 | 2)[] = [];
  if (!meets(fit1, a1)) out.push(1);
  if (!meets(fit2, a2)) out.push(2);
  return out;
}

/** All three sprockets turn by the same angle the same way (an ideal chain over equal teeth). */
export function sprocketAngles(theta: number): { crank: number; shaft: number; flower: number } {
  const teeth = (theta / (2 * Math.PI)) * TEETH;
  const turn = (t: number) => (teeth / t) * 2 * Math.PI;
  return { crank: turn(TEETH), shaft: turn(TEETH), flower: turn(TEETH) };
}

/** The chain's three straight runs: outer tangents of three equal circles, around the outside of the triangle. */
export function chainRuns(mirror: boolean): [Pt, Pt][] {
  const m = (p: Pt): Pt => (mirror ? { x: -p.x, y: p.y } : p);
  const loop = [m(CRANK), m(FLOWER), m(SHAFT)];
  // The loop's winding: the outward normal is on the side away from the third point.
  return loop.map((a, i) => {
    const b = loop[(i + 1) % 3];
    const c = loop[(i + 2) % 3];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    let n = { x: -dy / len, y: dx / len };
    if ((c.x - a.x) * n.x + (c.y - a.y) * n.y > 0) n = { x: -n.x, y: -n.y };
    return [
      { x: a.x + n.x * SPROCKET_R, y: a.y + n.y * SPROCKET_R },
      { x: b.x + n.x * SPROCKET_R, y: b.y + n.y * SPROCKET_R },
    ] as [Pt, Pt];
  });
}

/**
 * Level 3's second chain: a second sprocket on the cam shaft (behind the first chain's) looped to an equal one on SHAFT2,
 * so its two runs are the horizontal lines y = ±SPROCKET_R between them, behind both cams.
 */
export function secondChainRuns(mirror: boolean): [Pt, Pt][] {
  const x = (v: number) => (mirror ? -v : v);
  return [-SPROCKET_R, SPROCKET_R].map(
    (y) =>
      [
        { x: x(SHAFT2.x), y },
        { x: x(SHAFT.x), y },
      ] as [Pt, Pt],
  );
}

/** Where the rising run (flower to cam shaft) passes through the lid: the chain slot's centre. */
export function chainSlot(mirror: boolean): Pt {
  const [a, b] = chainRuns(mirror)[1];
  const y = (LID_TOP + LID_BOTTOM) / 2;
  const t = (y - a.y) / (b.y - a.y);
  return { x: a.x + t * (b.x - a.x), y };
}

// ---- A round ----

export const FLOWERS = ['tulip', 'daisy', 'sunflower'] as const;
export type FlowerKind = (typeof FLOWERS)[number];
export const FLOWER_COLORS: ColorName[] = ['pink', 'red', 'orange', 'purple', 'yellow'];
export const BIRD_COLORS: ColorName[] = ['blue', 'teal', 'purple', 'orange'];
const FRIENDS: CritterName[] = ['cow', 'duck', 'pig', 'cat', 'bear', 'dog', 'bunny'];

export interface RoundPlan {
  level: number;
  /** The flower stands on the left (sideways only; upright it always takes the right). */
  mirror: boolean;
  flower: FlowerKind;
  flowerColor: ColorName;
  birdColor: ColorName;
  /** Level 3's second rider, a different colour from the first. */
  birdColor2: ColorName;
  friend: CritterName;
  /**
   * The three asks, in order (bow or stretch at level 2, together or take turns at level 3, each bird's pose at level
   * 4); empty at level 1.
   */
  asks: Request[];
  /** Levels 3–4: each case's starting fits (cam 1, cam 2), seeded so the case starts unmet; empty below level 3. */
  starts: [Fit, Fit][];
  /** Level 5: each case's cam on the shaft and both cams' fits (second-cam.ts), seeded so the case starts unmet. */
  cams?: CamStart[];
}

/**
 * Level 5's two cams: the round cam (one bump, `Fit`) and the two-bump cam, whose fit is a quarter turn: bumps across
 * at the start pose (low at the look, a bow) or up and down (high at the look, a stretch). Geometry is in second-cam.ts.
 */
export type CamShape = 'one' | 'two';
export type Fit2 = 'across' | 'updown';
export const otherShape = (s: CamShape): CamShape => (s === 'one' ? 'two' : 'one');
export const turnFit2 = (f: Fit2): Fit2 => (f === 'across' ? 'updown' : 'across');
export const poseAtLookTwo = (f: Fit2): Ask => (f === 'across' ? 'bow' : 'stretch');
export const fitTwoFor = (ask: Ask): Fit2 => (ask === 'bow' ? 'across' : 'updown');
export const shapeFor = (bobs: 1 | 2): CamShape => (bobs === 1 ? 'one' : 'two');
export const bobsOf = (s: CamShape): 1 | 2 => (s === 'one' ? 1 : 2);

/** Level 5's start for a case: which cam is on the shaft, the round cam's fit and the two-bump cam's fit. */
export interface CamStart {
  shape: CamShape;
  fit: Fit;
  fitTwo: Fit2;
}

/** Level 5's four asks, and the authored first one: bob twice and bow. */
export const ALL_BOBS: readonly BobAsk[] = [
  { bobs: 1, pose: 'stretch' },
  { bobs: 1, pose: 'bow' },
  { bobs: 2, pose: 'stretch' },
  { bobs: 2, pose: 'bow' },
];
export const FIRST_BOBS = ALL_BOBS[3];

/** How a level-5 case starts unmet: the wrong cam on the shaft, the right cam fitted wrong, or both. */
export type BobsMiss = 'shape' | 'fit' | 'both';

/** A level-5 start for an ask: the target cam's fit is right unless the fit is wrong; the other cam's fit is free. */
export function camStartFor(ask: BobAsk, miss: BobsMiss, rng: Rng): CamStart {
  const target = shapeFor(ask.bobs);
  const fitWrong = miss !== 'shape';
  let fit: Fit = rng.next() < 0.5 ? 'down' : 'up';
  let fitTwo: Fit2 = rng.next() < 0.5 ? 'across' : 'updown';
  if (target === 'one') fit = fitWrong ? flip(fitFor(ask.pose)) : fitFor(ask.pose);
  else fitTwo = fitWrong ? turnFit2(fitTwoFor(ask.pose)) : fitTwoFor(ask.pose);
  return { shape: miss === 'fit' ? target : otherShape(target), fit, fitTwo };
}

/**
 * Level 5's cases 2–3: two different asks (case 2 not the authored one), at least one asking for a single bob; one
 * starts two steps away (wrong cam and its fit wrong), the other one step (either the cam or the fit).
 */
function bobCases(rng: Rng): { asks: BobAsk[]; cams: CamStart[] } {
  const a2 = rng.pick(ALL_BOBS.filter((p) => p !== FIRST_BOBS));
  const a3 = rng.pick(ALL_BOBS.filter((p) => p !== a2 && (a2.bobs === 1 || p.bobs === 1)));
  const far = rng.next() < 0.5 ? 0 : 1;
  const near: BobsMiss = rng.next() < 0.5 ? 'shape' : 'fit';
  const misses: BobsMiss[] = far === 0 ? ['both', near] : [near, 'both'];
  return { asks: [a2, a3], cams: [camStartFor(a2, misses[0], rng), camStartFor(a3, misses[1], rng)] };
}

const LATER: Ask[][] = [
  ['stretch', 'bow'],
  ['bow', 'stretch'],
  ['stretch', 'stretch'],
];

const LATER_PAIRS: Pair[][] = [
  ['together', 'turns'],
  ['turns', 'together'],
  ['together', 'together'],
];
/** The fit pairs that do not meet an ask: a case starts from one of them. */
const UNMET_PAIRS: Record<Pair, [Fit, Fit][]> = {
  together: [
    ['down', 'up'],
    ['up', 'down'],
  ],
  turns: [
    ['down', 'down'],
    ['up', 'up'],
  ],
};

/** Level 4's four asks, and the authored first one: the bird by the flower stretches, the far bird bows. */
export const ALL_POSES: Poses[] = [
  ['stretch', 'stretch'],
  ['stretch', 'bow'],
  ['bow', 'stretch'],
  ['bow', 'bow'],
];
const FIRST_POSES = ALL_POSES[1];

/** A start for a pose ask at a distance: the fits that meet it, with the wrong cams flipped. */
function startFor(ask: Poses, wrong: (1 | 2)[]): [Fit, Fit] {
  const fits: [Fit, Fit] = [fitFor(ask[0]), fitFor(ask[1])];
  for (const c of wrong) fits[c - 1] = flip(fits[c - 1]);
  return fits;
}

/** Level 4's cases 2–3: two different asks (case 2 not the authored one), at least one starting with both cams wrong. */
function posesCases(rng: Rng): { asks: Poses[]; starts: [Fit, Fit][] } {
  const a2 = rng.pick(ALL_POSES.filter((p) => p !== FIRST_POSES));
  const a3 = rng.pick(ALL_POSES.filter((p) => p !== a2));
  const both = rng.next() < 0.5 ? 0 : 1;
  const wrong = [0, 1].map((i): (1 | 2)[] =>
    i === both || rng.next() < 0.5 ? [1, 2] : [rng.next() < 0.5 ? 1 : 2],
  );
  return { asks: [a2, a3], starts: [startFor(a2, wrong[0]), startFor(a3, wrong[1])] };
}

export function roundFor(level: number, rng: Rng): RoundPlan {
  const friend = rng.pick(FRIENDS);
  if (level <= 1)
    // The authored first show: a pink tulip on the right and the bump down.
    return {
      level: 1,
      mirror: false,
      flower: 'tulip',
      flowerColor: 'pink',
      birdColor: 'blue',
      birdColor2: 'teal',
      friend,
      asks: [],
      starts: [],
    };
  const mirror = rng.next() < 0.5;
  const flower = rng.pick([...FLOWERS]);
  const flowerColor = rng.pick(FLOWER_COLORS);
  const birdColor = rng.pick(BIRD_COLORS);
  if (level === 2)
    return {
      level: 2,
      mirror,
      flower,
      flowerColor,
      birdColor,
      birdColor2: birdColor,
      friend,
      // The authored first case asks for a bow; the next two are seeded with at least one stretch.
      asks: ['bow', ...rng.pick(LATER)],
      starts: [],
    };
  if (level >= 5) {
    // Level 5: one bird, the round cam and the two-bump cam. The authored first case asks for two bobs and a bow from the
    // round cam on the shaft, with the two-bump cam on the peg already fitted to bow (one swap away).
    const later = bobCases(rng);
    return {
      level: 5,
      mirror,
      flower,
      flowerColor,
      birdColor,
      birdColor2: birdColor,
      friend,
      asks: [FIRST_BOBS, ...later.asks],
      starts: [],
      cams: [{ shape: 'one', fit: 'down', fitTwo: 'across' }, ...later.cams],
    };
  }
  if (level >= 4) {
    const birdColor2 = rng.pick(BIRD_COLORS.filter((c) => c !== birdColor));
    // The authored first case asks for a stretch by the flower and a bow far away from both bumps down (cam 2 is wrong).
    const later = posesCases(rng);
    return {
      level: 4,
      mirror,
      flower,
      flowerColor,
      birdColor,
      birdColor2,
      friend,
      asks: [FIRST_POSES, ...later.asks],
      starts: [['down', 'down'], ...later.starts],
    };
  }
  // Level 3: the authored first case asks them to take turns from both bumps down; the next two are seeded with at
  // least one together, each from a pair that does not meet it.
  const later = rng.pick(LATER_PAIRS);
  return {
    level: 3,
    mirror,
    flower,
    flowerColor,
    birdColor,
    birdColor2: rng.pick(BIRD_COLORS.filter((c) => c !== birdColor)),
    friend,
    asks: ['turns', ...later],
    starts: [['down', 'down'], ...later.map((a) => rng.pick(UNMET_PAIRS[a]))],
  };
}

/** Quarter turns in a free show before Take a bow appears: two full turns. */
export const BOW_AFTER = 8;
/** Looks with an unchanged unmet fit before the cam glows, and more after the glow before it refits itself. */
export const GLOW_AFTER = 2;
export const REFIT_AFTER = 2;

/**
 * Refit cam 1, refit cam 2 (level 3's deterministic choice, where flipping cam 1 is equally right; level 4's when only
 * cam 2 is wrong) or turn the crank.
 */
export type Help = 'refit' | 'refit2' | 'turn' | 'swap';

/** What a turn of the crank did. */
export interface TurnResult {
  /** The flower looked at the bird, and what the bird (rider 1) did. */
  look: Ask | null;
  /** Level 3: at the look, what rider 2 did and whether the two moved together or took turns. */
  look2: Ask | null;
  pair: Pair | null;
  /** The case's ask was met (levels 2–3). */
  met: boolean;
  /** The ask was not met at this look. */
  unmet: boolean;
  /** The cam (both cams at level 3) starts glowing (a counted hint). */
  glow: boolean;
  /** The cam (cam 2 at level 3) should refit itself (the supported finish, same counted hint). */
  autoRefit: boolean;
}

/**
 * The round's state: the fit, the crank's quarter turns since the start pose, the case or the free show, and the help
 * counted. Misses are always 0: every turn and refit is an experiment.
 */
export class Show {
  fit: Fit = 'down';
  /** Level 3's second cam (unused below level 3). */
  fit2: Fit = 'down';
  k = 0;
  /** Index into the plan's asks; equal to their length in the free show. */
  index = 0;
  readonly asks: Request[];
  /** Quarter turns in the free show (Take a bow comes after BOW_AFTER), and cam flips there. */
  showTurns = 0;
  showRefits = 0;
  /** The crank has turned in this case (the ask can no longer be changed). */
  turnedInCase = false;
  /** Looks with the current fits that did not meet the ask. */
  unmetLooks = 0;
  glowing = false;
  refits = 0;
  hints = 0;
  readonly misses = 0;
  done = false;
  private readonly counted = new Set<number>();

  constructor(readonly plan: RoundPlan) {
    this.asks = [...plan.asks];
    this.startCase();
  }

  get inShow() {
    return this.index >= this.asks.length;
  }

  get ask(): Request | null {
    return this.inShow ? null : this.asks[this.index];
  }

  get twoRiders() {
    return hasTwoRiders(this.plan.level);
  }

  /** The current fits meet the case's ask. */
  private metNow(a: Request) {
    if (isBobs(a)) return false;
    if (isPoses(a)) return metPoses(this.fit, this.fit2, a);
    return isPair(a) ? metPair(this.fit, this.fit2, a) : meets(this.fit, a);
  }

  /** Level 4: the cams that are wrong for the case's ask, near bird first (empty otherwise). */
  get wrong(): (1 | 2)[] {
    const a = this.ask;
    return a && isPoses(a) ? wrongCams(this.fit, this.fit2, a) : [];
  }

  /** The cams that glow: the one cam, both at level 3 (either flip is right), only the wrong ones at level 4. */
  get glowCams(): (1 | 2)[] {
    if (!this.glowing || this.done) return [];
    const a = this.ask;
    if (a && isPoses(a)) return this.wrong;
    return this.twoRiders ? [1, 2] : [1];
  }

  get canBow() {
    return this.inShow && !this.done && this.showTurns >= BOW_AFTER;
  }

  /** The help that leads to completion from here. */
  help(): Help {
    const a = this.ask;
    if (!a || this.metNow(a)) return 'turn';
    if (isPoses(a)) return this.wrong[0] === 1 ? 'refit' : 'refit2';
    return this.twoRiders ? 'refit2' : 'refit';
  }

  protected startCase() {
    this.k = 0;
    this.turnedInCase = false;
    this.unmetLooks = 0;
    this.glowing = false;
    const a = this.ask;
    if (a && (isPair(a) || isPoses(a))) [this.fit, this.fit2] = this.plan.starts[this.index];
    else if (a && !isBobs(a)) this.fit = unmetFit(a);
    else if (this.plan.level <= 1) this.fit = 'down';
  }

  protected count() {
    if (this.inShow || this.counted.has(this.index)) return;
    this.counted.add(this.index);
    this.hints++;
  }

  /** One quarter turn of the crank. */
  turn(): TurnResult {
    const out: TurnResult = {
      look: null,
      look2: null,
      pair: null,
      met: false,
      unmet: false,
      glow: false,
      autoRefit: false,
    };
    if (this.done) return out;
    this.k++;
    if (this.inShow) this.showTurns++;
    else this.turnedInCase = true;
    if (!looks(this.k)) return out;
    out.look = poseAtLook(this.fit);
    if (this.twoRiders) {
      out.look2 = poseAtLook(this.fit2);
      out.pair = pairOf(this.fit, this.fit2);
    }
    const a = this.ask;
    if (!a) return out;
    if (this.metNow(a)) {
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

  /** The met case is over: the next ask (or the free show) begins from the start pose. */
  nextCase() {
    if (this.inShow) return;
    this.index++;
    this.startCase();
  }

  /** Fit a cam (cam 1 unless told) the other way round: the crank, flower and birds return to the start pose. */
  refit(cam: 1 | 2 = 1) {
    if (this.done) return;
    if (cam === 2) this.fit2 = flip(this.fit2);
    else this.fit = flip(this.fit);
    this.k = 0;
    this.refits++;
    if (this.inShow) this.showRefits++;
    this.unmetLooks = 0;
    this.glowing = false;
  }

  /**
   * The role swap: before the first turn of a case, pick the other ask; a cam flips so the case still starts unmet (cam 2
   * at level 3, since flipping either toggles which ask the pair meets).
   */
  pickAsk(ask: Request): boolean {
    if (this.inShow || this.turnedInCase || this.done || ask === this.ask) return false;
    if (isPoses(ask) || isBobs(ask) || this.plan.level >= 4 || isPair(ask) !== this.twoRiders) return false;
    this.asks[this.index] = ask;
    if (isPair(ask)) this.fit2 = flip(this.fit2);
    else this.fit = unmetFit(ask);
    this.k = 0;
    this.unmetLooks = 0;
    this.glowing = false;
    return true;
  }

  /**
   * Level 4's role swap: before the first turn of a case, toggle one bird's asked pose and flip its cam, so the case
   * keeps its distance and still starts unmet.
   */
  pickPose(rider: 1 | 2): boolean {
    const a = this.ask;
    if (this.inShow || this.turnedInCase || this.done || !a || !isPoses(a)) return false;
    const toggle = (x: Ask): Ask => (x === 'bow' ? 'stretch' : 'bow');
    this.asks[this.index] = rider === 1 ? [toggle(a[0]), a[1]] : [a[0], toggle(a[1])];
    if (rider === 1) this.fit = flip(this.fit);
    else this.fit2 = flip(this.fit2);
    this.k = 0;
    this.unmetLooks = 0;
    this.glowing = false;
    return true;
  }

  /** Show a hint: counted once per case (never in a free show). Returns what the hint does. */
  askHint(): Help {
    const h = this.help();
    this.count();
    return h;
  }

  /** Start again: the same round from its first case; hints already counted stay counted. */
  restart() {
    this.asks.splice(0, this.asks.length, ...this.plan.asks);
    this.index = 0;
    this.showTurns = 0;
    this.showRefits = 0;
    this.refits = 0;
    this.done = false;
    this.startCase();
  }

  bow(): boolean {
    if (!this.canBow) return false;
    this.done = true;
    return true;
  }
}

// ---- Layout ----

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Margin, the Home-and-help column and the guide's corner (matching `uprightProblems`). */
const M = 20;
const HOME = { w: 115, h: 210 };
const GUIDE = { w: 150, h: 170 };
export const PICTURE = 140;
export const BOW_SIZE = 120;
/** The scene's scale may not fall below this: the handwheel stays at least 150 across and the cam's swept circle 130. */
export const MIN_SCALE = Math.max(150 / (2 * HANDWHEEL_R), 130 / (2 * (R + E)), 100 / (2 * R));
const MAX_SCALE = 1.4;

/** The whole scene's extent in model units (unmirrored): the bird at its highest down to the handwheel. */
export const EXTENT = {
  x0: BOX.x0 - 20,
  x1: CRANK.x + HANDWHEEL_R,
  y0: -(R + E) - FOOT_H - ROD - 2 * BIRD_R - 14,
  y1: CRANK.y + HANDWHEEL_R,
};
/** The extent at a level: level 3's wider box only. */
export const extentFor = (level: number) => ({ ...EXTENT, x0: boxFor(level).x0 - 20 });
/** Level 3: cam 2's tap target stays at least this far from every other target. */
export const CAM2_GAP = 40;

export interface WorkshopLayout {
  /** Model units to screen: screen = origin + s · (mirror ? −x : x, y). */
  s: number;
  origin: Pt;
  mirror: boolean;
  /** The handwheel's and the cam's swept circle's tap boxes (squares around circles). */
  handwheel: Rect;
  cam: Rect;
  /** Level 3's second cam's swept circle; null below level 3. */
  cam2: Rect | null;
  /** The request card's two pictures (level 2: bow, stretch; level 3: together, take turns; level 4: one per bird). */
  pictures: [Rect, Rect] | null;
  bow: Rect;
}

export const toScreen = (l: WorkshopLayout, p: Pt): Pt => ({
  x: l.origin.x + l.s * (l.mirror ? -p.x : p.x),
  y: l.origin.y + l.s * p.y,
});

/**
 * Level 4's request card: which rider each picture shows. Where the two sit side by side they follow the birds' order on
 * screen, so the left picture is the left bird; stacked, the bird by the flower comes first.
 */
export function pictureRiders(l: WorkshopLayout): [1 | 2, 1 | 2] {
  const p = l.pictures;
  if (!p || p[0].y !== p[1].y) return [1, 2];
  return toScreen(l, SHAFT).x < toScreen(l, SHAFT2).x ? [1, 2] : [2, 1];
}

const circleBox = (c: Pt, r: number): Rect => ({ x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r });
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** The gap between two boxes (0 when they touch or overlap). */
export const gapBetween = (a: Rect, b: Rect) =>
  Math.hypot(
    Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)),
    Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h)),
  );

/**
 * Where everything goes. Sideways a column on the side away from the flower holds the request card (level 2) with Take a
 * bow below it; held upright the card crosses the top beside the Home column, the scene fills the middle and Take a bow
 * sits at the bottom, the flower and handwheel on the right. Null rather than shrink the handwheel or cam.
 */
export function workshopLayout(
  v: Pick<View, 'w' | 'h'>,
  level: number,
  mirrorWanted = false,
): WorkshopLayout | null {
  const wide = v.w >= v.h;
  const mirror = wide && mirrorWanted;
  const withCard = level >= 2;
  const ext = extentFor(level);
  const ew = ext.x1 - ext.x0;
  const eh = ext.y1 - ext.y0;
  let area: Rect;
  let pictures: [Rect, Rect] | null = null;
  let bow: Rect;
  if (wide) {
    const colW = PICTURE + 20;
    const colX = mirror ? v.w - M - colW : GUIDE.w + 10;
    const cx = colX + colW / 2;
    let y = M;
    if (withCard) {
      pictures = [
        { x: cx - PICTURE / 2, y: M, w: PICTURE, h: PICTURE },
        { x: cx - PICTURE / 2, y: M + PICTURE + 12, w: PICTURE, h: PICTURE },
      ];
      y = M + 2 * PICTURE + 12 + 24;
    }
    bow = { x: cx - BOW_SIZE / 2, y: withCard ? y : (v.h - BOW_SIZE) / 2, w: BOW_SIZE, h: BOW_SIZE };
    area = mirror
      ? { x: GUIDE.w + 10, y: M, w: colX - 20 - GUIDE.w - 10, h: v.h - 2 * M }
      : { x: colX + colW + 20, y: M, w: v.w - M - colX - colW - 20, h: v.h - 2 * M };
  } else {
    let top = HOME.h + 10;
    if (withCard) {
      const cx = (HOME.w + 10 + v.w - M) / 2;
      pictures = [
        { x: cx - PICTURE - 8, y: M, w: PICTURE, h: PICTURE },
        { x: cx + 8, y: M, w: PICTURE, h: PICTURE },
      ];
      top = Math.max(top, M + PICTURE + 20);
    }
    bow = { x: v.w / 2 - BOW_SIZE / 2, y: v.h - M - BOW_SIZE, w: BOW_SIZE, h: BOW_SIZE };
    area = { x: M, y: top, w: v.w - 2 * M, h: bow.y - 16 - top };
  }
  const s = Math.min(MAX_SCALE, area.w / ew, area.h / eh);
  if (!(s >= MIN_SCALE)) return null;
  // Centre the extent in its area (mirrored, the extent flips about the shaft).
  const left = area.x + (area.w - ew * s) / 2;
  const top = area.y + (area.h - eh * s) / 2;
  const origin = { x: mirror ? left + ext.x1 * s : left - ext.x0 * s, y: top - ext.y0 * s };
  const l: WorkshopLayout = {
    s,
    origin,
    mirror,
    handwheel: { x: 0, y: 0, w: 0, h: 0 },
    cam: { x: 0, y: 0, w: 0, h: 0 },
    cam2: null,
    pictures,
    bow,
  };
  l.handwheel = circleBox(toScreen(l, CRANK), HANDWHEEL_R * s);
  l.cam = circleBox(toScreen(l, SHAFT), (R + E) * s);
  if (level >= 3) l.cam2 = circleBox(toScreen(l, SHAFT2), (R + E) * s);
  const parts = [l.handwheel, l.cam, bow, ...(pictures ?? []), ...(l.cam2 ? [l.cam2] : [])];
  const inside = (r: Rect) => r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h;
  const corners: Rect[] = [
    { x: 0, y: 0, w: HOME.w, h: HOME.h },
    { x: 0, y: v.h - GUIDE.h, w: GUIDE.w, h: GUIDE.h },
  ];
  if (!parts.every(inside)) return null;
  if (parts.some((p) => corners.some((c) => overlaps(p, c)))) return null;
  if (parts.some((p, i) => parts.some((q, j) => i < j && overlaps(p, q)))) return null;
  const cam2 = l.cam2;
  if (cam2 && [...parts.filter((p) => p !== cam2), ...corners].some((p) => gapBetween(cam2, p) < CAM2_GAP))
    return null;
  return l;
}
