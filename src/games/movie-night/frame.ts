import type { LineVars } from '../../audio/voice';
/**
 * Movie Night levels 6–7, the viewfinder (docs/definitions/movie-night-6-8.md#levels-67-the-viewfinder-framets--frame-artts):
 * point a two-size camera frame over a busy scene and stamp it into each shot of a short show. What a shot teaches is read
 * from the objects whose cell lies inside the frame, never from pixels: a wide frame tells where (and never the tiny
 * detail), a close frame tells the detail (and never where). The tests enumerate 21 frames, 32 of 441 accepted strips at
 * level 6 and 480 of 9,261 at level 7.
 */
export type FrameSize = 'wide' | 'close';
export interface Frame {
  size: FrameSize;
  x: number;
  y: number;
}
export const COLS = 6;
export const ROWS = 4;
/** Each size's footprint in grid cells. */
export const FOOTPRINT: Record<FrameSize, { w: number; h: number }> = {
  wide: { w: 4, h: 3 },
  close: { w: 2, h: 2 },
};
export type ObjectId = 'shed' | 'hook' | 'can' | 'rose' | 'bunny' | 'log' | 'duck' | 'tree' | 'flowers';
export interface SceneObject {
  id: ObjectId;
  /** The one grid cell the object stands in; its art stays inside that cell. */
  at: readonly [number, number];
  wideOnlyFacts: readonly string[];
  facts: readonly string[];
  detailFacts: readonly string[];
}
const thing = (
  id: ObjectId,
  at: readonly [number, number],
  facts: readonly string[] = [],
  wideOnlyFacts: readonly string[] = [],
  detailFacts: readonly string[] = [],
): SceneObject => ({ id, at, wideOnlyFacts, facts, detailFacts });
/** Level 6, *Shed Garden*: the shed is a place to see wide, the key on the hook a detail to see close. */
export const SHED: readonly SceneObject[] = [
  thing('shed', [1, 1], [], ['where:shed']),
  thing('hook', [4, 2], ['thing:hook'], [], ['detail:key']),
  thing('can', [0, 3]),
  thing('rose', [5, 0]),
];
/** Level 7, *Hide and Seek*: Bunny looks, checks the log, and Duck hides behind the berry bush. */
export const HIDE: readonly SceneObject[] = [
  thing('bunny', [0, 1], ['who:bunny', 'event:seeks']),
  thing('log', [2, 2], ['where:log', 'event:checks-log']),
  thing('duck', [5, 2], ['who:duck', 'where:bush', 'event:hides']),
  thing('tree', [3, 0]),
  thing('flowers', [1, 3]),
];

export const FRAME_LEVELS = [6, 7] as const;
export const isFrameLevel = (level: number) => Math.floor(level) === 6 || Math.floor(level) === 7;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** The largest valid top-left of a size: 2 and 1 for wide, 4 and 2 for close. */
export const maxX = (size: FrameSize) => COLS - FOOTPRINT[size].w;
export const maxY = (size: FrameSize) => ROWS - FOOTPRINT[size].h;
/** A frame moved inside the scene for its size. */
export const clampFrame = (f: Frame): Frame => ({
  size: f.size,
  x: clamp(Math.round(f.x), 0, maxX(f.size)),
  y: clamp(Math.round(f.y), 0, maxY(f.size)),
});
/** The frame of a size aimed at a tapped cell: centered on it as far as the scene's edges allow, so it always holds it. */
export const aimAt = (size: FrameSize, cx: number, cy: number): Frame =>
  clampFrame({
    size,
    x: cx - Math.floor((FOOTPRINT[size].w - 1) / 2),
    y: cy - Math.floor((FOOTPRINT[size].h - 1) / 2),
  });
/** Switching size keeps the top-left where it can and moves it in where it must. */
export const resized = (f: Frame, size: FrameSize): Frame => clampFrame({ ...f, size });
export const sameFrame = (a: Frame | null, b: Frame | null) =>
  a === b || (!!a && !!b && a.size === b.size && a.x === b.x && a.y === b.y);

/** Every valid frame, in canonical order: wide before close, then row by row. */
export function allFrames(): Frame[] {
  const out: Frame[] = [];
  for (const size of ['wide', 'close'] as const)
    for (let y = 0; y <= maxY(size); y++) for (let x = 0; x <= maxX(size); x++) out.push({ size, x, y });
  return out;
}
const FRAMES = allFrames();
export const frameIndex = (f: Frame) => FRAMES.findIndex((g) => sameFrame(f, g));

export const inside = (f: Frame, [ox, oy]: readonly [number, number]) =>
  f.x <= ox && ox < f.x + FOOTPRINT[f.size].w && f.y <= oy && oy < f.y + FOOTPRINT[f.size].h;
export const objectsIn = (scene: readonly SceneObject[], f: Frame) => scene.filter((o) => inside(f, o.at));
/** What a shot tells the audience. */
export function frameFacts(scene: readonly SceneObject[], f: Frame): string[] {
  return objectsIn(scene, f).flatMap((o) =>
    f.size === 'wide' ? [...o.wideOnlyFacts, ...o.facts] : [...o.facts, ...o.detailFacts],
  );
}

/** A strip is one frame (or null) per slot; a frame may be used in more than one slot. */
export type FrameStrip = (Frame | null)[];
export type FrameLine =
  | 'mn.shedWideRequest'
  | 'mn.keyCloseRequest'
  | 'mn.seekRequest'
  | 'mn.hideEarlyRequest'
  | 'mn.hideEndRequest';
export interface FrameRequirement {
  line: FrameLine;
  vars: LineVars;
  /** What the friend points at, and a frame that shows it as asked (pictured in the request). */
  point: ObjectId;
  show: Frame;
  met: (strip: FrameStrip, scene: readonly SceneObject[]) => boolean;
}
const shows = (strip: FrameStrip, scene: readonly SceneObject[], fact: string, slots?: readonly number[]) =>
  strip.some((f, i) => !!f && (!slots || slots.includes(i)) && frameFacts(scene, f).includes(fact));

export interface FramePlan {
  level: 6 | 7;
  scene: readonly SceneObject[];
  slots: number;
  friend: 'frog' | 'bear';
  instruction: 'mn.instruction6' | 'mn.instruction7';
  success: 'mn.success6' | 'mn.success7';
  instructionVars: LineVars;
  successVars: LineVars;
  requirements: readonly FrameRequirement[];
  /** Where the viewfinder starts: wide, top left. */
  start: Frame;
}
const SHED_VARS: LineVars = { place: 'shed', thing: 'key' };
const PLAN_6: FramePlan = {
  level: 6,
  scene: SHED,
  slots: 2,
  friend: 'frog',
  instruction: 'mn.instruction6',
  success: 'mn.success6',
  instructionVars: SHED_VARS,
  successVars: { friend: 'Frog' },
  start: { size: 'wide', x: 2, y: 0 },
  requirements: [
    {
      line: 'mn.shedWideRequest',
      vars: SHED_VARS,
      point: 'shed',
      show: { size: 'wide', x: 0, y: 0 },
      met: (s, c) => shows(s, c, 'where:shed'),
    },
    {
      line: 'mn.keyCloseRequest',
      vars: SHED_VARS,
      point: 'hook',
      show: { size: 'close', x: 4, y: 2 },
      met: (s, c) => shows(s, c, 'detail:key'),
    },
  ],
};
const EARLY = [0, 1] as const;
const DUCK: LineVars = { hider: 'Duck', hero: 'Bunny' };
const PLAN_7: FramePlan = {
  level: 7,
  scene: HIDE,
  slots: 3,
  friend: 'bear',
  instruction: 'mn.instruction7',
  success: 'mn.success7',
  instructionVars: { hider: 'Duck' },
  successVars: { friend: 'Bear' },
  start: { size: 'wide', x: 1, y: 0 },
  requirements: [
    {
      line: 'mn.seekRequest',
      vars: DUCK,
      point: 'bunny',
      show: { size: 'close', x: 0, y: 0 },
      met: (s, c) => shows(s, c, 'event:seeks', EARLY),
    },
    {
      line: 'mn.hideEarlyRequest',
      vars: DUCK,
      point: 'duck',
      show: { size: 'close', x: 4, y: 2 },
      met: (s, c) => !shows(s, c, 'who:duck', EARLY),
    },
    {
      line: 'mn.hideEndRequest',
      vars: DUCK,
      point: 'duck',
      show: { size: 'close', x: 4, y: 2 },
      met: (s, c) => shows(s, c, 'event:hides', [2]),
    },
  ],
};
export function framePlan(level: number): FramePlan {
  return Math.floor(level) >= 7 ? PLAN_7 : PLAN_6;
}
export function unmetFrameRequirement(level: number, strip: FrameStrip): FrameRequirement | undefined {
  const p = framePlan(level);
  return p.requirements.find((r) => !r.met(strip, p.scene));
}
export const isFullStrip = (strip: FrameStrip) => strip.every((f) => f !== null);
const valid = (f: Frame | null) => !!f && frameIndex(f) >= 0;
/** Accepted only when every slot holds a valid frame and every requirement is met. */
export function frameAccepted(level: number, strip: FrameStrip): boolean {
  const p = framePlan(level);
  return strip.length === p.slots && strip.every(valid) && unmetFrameRequirement(level, strip) === undefined;
}
const cache = new Map<number, Frame[][]>();
/** Every accepted full strip, in canonical frame order slot by slot (the definition's list order). */
export function acceptedFrameStrips(level: number): Frame[][] {
  const p = framePlan(level);
  const hit = cache.get(p.level);
  if (hit) return hit;
  const out: Frame[][] = [];
  const walk = (prefix: Frame[]) => {
    if (prefix.length === p.slots) {
      if (frameAccepted(p.level, prefix)) out.push(prefix);
      return;
    }
    for (const f of FRAMES) walk([...prefix, f]);
  };
  walk([]);
  cache.set(p.level, out);
  return out;
}
/** How many slots differ from a target, an empty slot counting as different. */
export const frameDistance = (strip: FrameStrip, target: readonly Frame[]) =>
  strip.filter((f, i) => !sameFrame(f, target[i])).length;
export interface FrameRepair {
  slot: number;
  frame: Frame;
}
/**
 * The next repair: the accepted strip nearest the current one (ties to the first in list order), and its first differing
 * slot set to its frame. Every other slot is kept, so the distance drops by exactly one each time.
 */
export function nextFrameRepair(level: number, strip: FrameStrip): FrameRepair | undefined {
  if (frameAccepted(level, strip)) return undefined;
  let best: Frame[] | undefined,
    d = Infinity;
  for (const t of acceptedFrameStrips(level)) {
    const k = frameDistance(strip, t);
    if (k < d) {
      d = k;
      best = t;
    }
  }
  if (!best) return undefined;
  const slot = strip.findIndex((f, i) => !sameFrame(f, best![i]));
  return slot < 0 ? undefined : { slot, frame: best[slot] };
}

/** Accounting as in levels 1–5: only a completed, judged Premiere counts; Watch, framing and edits never miss. */
export class FrameRound {
  readonly plan: FramePlan;
  strip: FrameStrip;
  readonly history: FrameStrip[] = [];
  misses = 0;
  hints = 0;
  failures = 0;
  automaticHint = false;
  qualified = false;
  finished = false;
  destroyed = false;
  private run: { kind: 'watch' | 'premiere' | 'audition'; strip: FrameStrip } | null = null;
  constructor(level: number) {
    this.plan = framePlan(level);
    this.strip = Array.from({ length: this.plan.slots }, () => null);
  }
  get busy() {
    return this.run !== null;
  }
  private get locked() {
    return this.busy || this.finished || this.destroyed;
  }
  /** Stamp a frame into a slot. One history entry; nothing when nothing changes. */
  shoot(slot: number, frame: Frame) {
    if (this.locked || slot < 0 || slot >= this.strip.length || !valid(frame)) return false;
    if (sameFrame(this.strip[slot], frame)) return false;
    this.history.push([...this.strip]);
    this.strip[slot] = { ...frame };
    this.qualified = false;
    return true;
  }
  /** Clear a slot. */
  remove(slot: number) {
    if (this.locked || slot < 0 || slot >= this.strip.length || this.strip[slot] === null) return false;
    this.history.push([...this.strip]);
    this.strip[slot] = null;
    this.qualified = false;
    return true;
  }
  undo() {
    if (this.locked || !this.history.length) return false;
    this.strip = this.history.pop()!;
    this.qualified = false;
    return true;
  }
  /** Help: one repairing shot for one hint, then the caller auditions it. Nothing on an accepted strip. */
  help(): FrameRepair | undefined {
    if (this.locked) return undefined;
    const r = nextFrameRepair(this.plan.level, this.strip);
    if (!r) return undefined;
    this.history.push([...this.strip]);
    this.strip[r.slot] = { ...r.frame };
    this.qualified = false;
    this.hints++;
    return r;
  }
  /** Watch is free for any nonempty strip; Premiere is offered only when every slot is full. */
  begin(kind: 'watch' | 'premiere' | 'audition') {
    if (this.locked) return false;
    if (kind === 'premiere' && !isFullStrip(this.strip)) return false;
    if (kind === 'watch' && !this.strip.some(Boolean)) return false;
    this.run = { kind, strip: [...this.strip] };
    return true;
  }
  complete() {
    const run = this.run;
    if (!run || this.destroyed) return null;
    this.run = null;
    if (run.kind !== 'premiere') return { kind: run.kind, ok: false, request: undefined };
    const ok = frameAccepted(this.plan.level, run.strip);
    this.qualified = ok;
    const request = unmetFrameRequirement(this.plan.level, run.strip);
    if (!ok) {
      this.failures++;
      if (this.failures >= 2) this.misses++;
      if (this.failures === 2) {
        this.hints++;
        this.automaticHint = true;
      }
    }
    return { kind: run.kind, ok, request };
  }
  stop() {
    this.run = null;
  }
  bow() {
    if (this.busy || !this.qualified || this.finished || this.destroyed) return null;
    this.finished = true;
    return { misses: this.misses, hints: this.hints };
  }
  destroy() {
    this.destroyed = true;
    this.stop();
  }
}
