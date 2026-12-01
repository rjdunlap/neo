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

export const LEVELS: BandLevels = { prek: { min: 1, max: 1 }, school: { min: 1, max: 2 } };

export const LEVEL_NAMES: Record<number, string> = { 1: 'Make it move', 2: 'Bow or stretch' };

export function describeLevel(level: number): string {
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
/** The box's outline and floor. */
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

export type Fit = 'down' | 'up';
export type Ask = 'bow' | 'stretch';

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
  friend: CritterName;
  /** Level 2's three asks, in order; empty at level 1. */
  asks: Ask[];
}

const LATER: Ask[][] = [
  ['stretch', 'bow'],
  ['bow', 'stretch'],
  ['stretch', 'stretch'],
];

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
      friend,
      asks: [],
    };
  return {
    level: 2,
    mirror: rng.next() < 0.5,
    flower: rng.pick([...FLOWERS]),
    flowerColor: rng.pick(FLOWER_COLORS),
    birdColor: rng.pick(BIRD_COLORS),
    friend,
    // The authored first case asks for a bow; the next two are seeded with at least one stretch.
    asks: ['bow', ...rng.pick(LATER)],
  };
}

/** Quarter turns in a free show before Take a bow appears: two full turns. */
export const BOW_AFTER = 8;
/** Looks with an unchanged unmet fit before the cam glows, and more after the glow before it refits itself. */
export const GLOW_AFTER = 2;
export const REFIT_AFTER = 2;

export type Help = 'refit' | 'turn';

/** What a turn of the crank did. */
export interface TurnResult {
  /** The flower looked at the bird, and what the bird did. */
  look: Ask | null;
  /** The case's ask was met (level 2). */
  met: boolean;
  /** The ask was not met at this look. */
  unmet: boolean;
  /** The cam starts glowing (a counted hint). */
  glow: boolean;
  /** The cam should refit itself (the supported finish, same counted hint). */
  autoRefit: boolean;
}

/**
 * The round's state: the fit, the crank's quarter turns since the start pose, the case or the free show, and the help
 * counted. Misses are always 0: every turn and refit is an experiment.
 */
export class Show {
  fit: Fit = 'down';
  k = 0;
  /** Index into the plan's asks; equal to their length in the free show. */
  index = 0;
  readonly asks: Ask[];
  /** Quarter turns in the free show (Take a bow comes after BOW_AFTER). */
  showTurns = 0;
  /** The crank has turned in this case (the ask can no longer be changed). */
  turnedInCase = false;
  /** Looks with the current fit that did not meet the ask. */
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

  get ask(): Ask | null {
    return this.inShow ? null : this.asks[this.index];
  }

  get canBow() {
    return this.inShow && !this.done && this.showTurns >= BOW_AFTER;
  }

  /** The help that leads to completion from here. */
  help(): Help {
    const a = this.ask;
    return a && !meets(this.fit, a) ? 'refit' : 'turn';
  }

  private startCase() {
    this.k = 0;
    this.turnedInCase = false;
    this.unmetLooks = 0;
    this.glowing = false;
    const a = this.ask;
    if (a) this.fit = unmetFit(a);
    else if (this.plan.level <= 1) this.fit = 'down';
  }

  private count() {
    if (this.inShow || this.counted.has(this.index)) return;
    this.counted.add(this.index);
    this.hints++;
  }

  /** One quarter turn of the crank. */
  turn(): TurnResult {
    const out: TurnResult = { look: null, met: false, unmet: false, glow: false, autoRefit: false };
    if (this.done) return out;
    this.k++;
    if (this.inShow) this.showTurns++;
    else this.turnedInCase = true;
    if (!looks(this.k)) return out;
    out.look = poseAtLook(this.fit);
    const a = this.ask;
    if (!a) return out;
    if (meets(this.fit, a)) {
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

  /** Fit the cam the other way round: the crank, flower and bird return to the start pose. */
  refit() {
    if (this.done) return;
    this.fit = flip(this.fit);
    this.k = 0;
    this.refits++;
    this.unmetLooks = 0;
    this.glowing = false;
  }

  /** The role swap: before the first turn of a case, pick the other ask; the cam flips so the case still starts unmet. */
  pickAsk(ask: Ask): boolean {
    if (this.inShow || this.turnedInCase || this.done) return false;
    this.asks[this.index] = ask;
    this.fit = unmetFit(ask);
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

export interface WorkshopLayout {
  /** Model units to screen: screen = origin + s · (mirror ? −x : x, y). */
  s: number;
  origin: Pt;
  mirror: boolean;
  /** The handwheel's and the cam's swept circle's tap boxes (squares around circles). */
  handwheel: Rect;
  cam: Rect;
  /** Level 2's request card: the two pictures (bow, stretch). */
  pictures: [Rect, Rect] | null;
  bow: Rect;
}

export const toScreen = (l: WorkshopLayout, p: Pt): Pt => ({
  x: l.origin.x + l.s * (l.mirror ? -p.x : p.x),
  y: l.origin.y + l.s * p.y,
});

const circleBox = (c: Pt, r: number): Rect => ({ x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r });
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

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
  const ew = EXTENT.x1 - EXTENT.x0;
  const eh = EXTENT.y1 - EXTENT.y0;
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
  const origin = { x: mirror ? left + EXTENT.x1 * s : left - EXTENT.x0 * s, y: top - EXTENT.y0 * s };
  const l: WorkshopLayout = {
    s,
    origin,
    mirror,
    handwheel: { x: 0, y: 0, w: 0, h: 0 },
    cam: { x: 0, y: 0, w: 0, h: 0 },
    pictures,
    bow,
  };
  l.handwheel = circleBox(toScreen(l, CRANK), HANDWHEEL_R * s);
  l.cam = circleBox(toScreen(l, SHAFT), (R + E) * s);
  const parts = [l.handwheel, l.cam, bow, ...(pictures ?? [])];
  const inside = (r: Rect) => r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h;
  const corners: Rect[] = [
    { x: 0, y: 0, w: HOME.w, h: HOME.h },
    { x: 0, y: v.h - GUIDE.h, w: GUIDE.w, h: GUIDE.h },
  ];
  if (!parts.every(inside)) return null;
  if (parts.some((p) => corners.some((c) => overlaps(p, c)))) return null;
  if (parts.some((p, i) => parts.some((q, j) => i < j && overlaps(p, q)))) return null;
  return l;
}
