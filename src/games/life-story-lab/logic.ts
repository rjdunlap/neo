import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Life Story Lab (docs/definitions/life-story-lab.md): a time ribbon under a milkweed plant. Sliding its handle plays one
 * monarch's life to that moment: an egg, a caterpillar that grows and sheds its skin, a chrysalis, a butterfly. Level 1
 * watches it change; level 2 snaps one picture of each stage into a strip. Nothing at either level can be wrong.
 *
 * Time `t` runs 0 to 1 along the ribbon. The spans are a picture, not proportions of real days.
 */

export const STAGES = ['egg', 'caterpillar', 'chrysalis', 'butterfly'] as const;
export type Stage = (typeof STAGES)[number];

/** Where each stage starts along the ribbon; each runs to the next one's start (the butterfly to 1). */
export const SPAN_START: Record<Stage, number> = {
  egg: 0,
  caterpillar: 0.15,
  chrysalis: 0.55,
  butterfly: 0.8,
};
/** The two moults: past each, a pale shed skin lies behind the caterpillar. */
export const MOULTS = [0.3, 0.42] as const;

const clamp01 = (t: number) => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0);

export function stageAt(t: number): Stage {
  const c = clamp01(t);
  for (let i = STAGES.length - 1; i > 0; i--) if (c >= SPAN_START[STAGES[i]]) return STAGES[i];
  return 'egg';
}

export function spanOf(s: Stage): { from: number; to: number } {
  const i = STAGES.indexOf(s);
  return { from: SPAN_START[s], to: i + 1 < STAGES.length ? SPAN_START[STAGES[i + 1]] : 1 };
}

/** A moment well inside the stage, where a hint or the ghost finger stops the handle. */
export function stageMid(s: Stage): number {
  const { from, to } = spanOf(s);
  // The butterfly is shown with its wings open, past the first part of its span.
  return s === 'butterfly' ? 0.94 : (from + to) / 2;
}

/** How far the caterpillar has grown, 0 at hatching to 1 at the chrysalis (0 before, 1 after). */
export function growth(t: number): number {
  const { from, to } = spanOf('caterpillar');
  return Math.max(0, Math.min(1, (clamp01(t) - from) / (to - from)));
}

/** How many skins it has shed by `t`, while it is a caterpillar (none before; the skins stay on the leaf after). */
export const moultsBy = (t: number): number => MOULTS.filter((m) => clamp01(t) >= m).length;

/** How open the butterfly's wings are, 0 just out of the chrysalis to 1 open (the first 40% of its span). */
export function wingsOpen(t: number): number {
  const { from, to } = spanOf('butterfly');
  return Math.max(0, Math.min(1, (clamp01(t) - from) / ((to - from) * 0.4)));
}

// ----- the ladder -----

export interface LevelPlan {
  level: 1 | 2;
  name: string;
  /** Level 2's camera and four-slot strip. */
  snapshots: boolean;
}

export const PLANS: readonly LevelPlan[] = [
  { level: 1, name: 'Watch it change: slide the ribbon through a butterfly’s life', snapshots: false },
  { level: 2, name: 'Snapshot strip: stop at each stage and take its picture', snapshots: true },
];

/** Level 3 (*What changed?*) and the school band come with the next slice. */
export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 1 },
  preschool: { min: 1, max: 2 },
  prek: { min: 2, max: 2 },
};

export const planFor = (level: number): LevelPlan =>
  PLANS[Math.max(0, Math.min(PLANS.length - 1, Math.round(level) - 1))];
export const describeLevel = (level: number) => planFor(level).name;

// ----- the round -----

/** What one move of the handle brought: each is said once a round. */
export interface MoveNews {
  /** A stage reached for the first time this round. */
  stage?: Stage;
  /** The first skin shed this round. */
  moult?: true;
  /** The first move back this round. */
  back?: true;
}

/** The next helpful thing: slide the handle to a moment, tap the camera, or tap the finish basket. */
export type HintAction = { kind: 'slide'; t: number; stage: Stage } | { kind: 'camera' } | { kind: 'finish' };

export class LifeState {
  readonly plan: LevelPlan;
  t = 0;
  readonly reached = new Set<Stage>(['egg']);
  /** Level 2's strip: at most one snapshot per stage, a later one replacing it. */
  readonly snaps = new Map<Stage, number>();
  hints = 0;
  /** Support tasks already helped (a stage to reach or snap, or the finish), so each counts one hint at most. */
  private readonly helped = new Set<string>();
  private saidMoult = false;
  private saidBack = false;
  finished = false;

  constructor(level: number) {
    this.plan = planFor(level);
  }

  get level() {
    return this.plan.level;
  }

  get stage(): Stage {
    return stageAt(this.t);
  }

  /** Level 1's basket shows once the butterfly has been reached. */
  get canFinish(): boolean {
    return !this.plan.snapshots && this.reached.has('butterfly');
  }

  get stripFull(): boolean {
    return STAGES.every((s) => this.snaps.has(s));
  }

  /** The handle moved to `t`. Going back only shows the earlier moment; nothing un-happens. */
  move(t: number): MoveNews {
    const to = clamp01(t);
    const news: MoveNews = {};
    if (to < this.t - 1e-6 && !this.saidBack) {
      this.saidBack = true;
      news.back = true;
    }
    if (to > this.t && !this.saidMoult && moultsBy(to) > moultsBy(this.t)) {
      this.saidMoult = true;
      news.moult = true;
    }
    this.t = to;
    const s = stageAt(to);
    if (!this.reached.has(s)) {
      this.reached.add(s);
      news.stage = s;
    }
    return news;
  }

  /** Level 2's camera: a snapshot of this moment in its stage's slot (replacing one already there). */
  snap(): { stage: Stage; replaced: boolean; full: boolean } | null {
    if (!this.plan.snapshots || this.finished) return null;
    const stage = this.stage;
    const replaced = this.snaps.has(stage);
    this.snaps.set(stage, this.t);
    return { stage, replaced, full: this.stripFull };
  }

  /** The next helpful thing to do, or null when the round is done. */
  hintAction(): HintAction | null {
    if (this.finished) return null;
    if (this.plan.snapshots) {
      const want = STAGES.find((s) => !this.snaps.has(s));
      if (!want) return null;
      return this.stage === want ? { kind: 'camera' } : { kind: 'slide', t: stageMid(want), stage: want };
    }
    const next = STAGES.find((s) => !this.reached.has(s));
    if (next) return { kind: 'slide', t: stageMid(next), stage: next };
    return { kind: 'finish' };
  }

  /** The task a hint helps with: one hint at most per stage (to reach, or to snap) and one for the finish. */
  private task(): string | null {
    const a = this.hintAction();
    if (!a) return null;
    if (a.kind === 'finish') return 'finish';
    if (a.kind === 'slide') return a.stage;
    return this.stage;
  }

  /** A hint asked for: counts once per support task. Returns the help to show, or null if there is nothing to do. */
  askHint(): HintAction | null {
    const a = this.hintAction();
    const task = this.task();
    if (!a || !task) return null;
    if (!this.helped.has(task)) {
      this.helped.add(task);
      this.hints++;
    }
    return a;
  }

  /** Level 1's basket. */
  tapFinish(): boolean {
    if (!this.canFinish || this.finished) return false;
    this.finished = true;
    return true;
  }

  /** Level 2 ends when the strip is full. */
  finishStrip(): boolean {
    if (!this.plan.snapshots || !this.stripFull || this.finished) return false;
    this.finished = true;
    return true;
  }

  /** Start again: back to the egg with an empty strip; hints already counted stay. */
  restart() {
    this.t = 0;
    this.reached.clear();
    this.reached.add('egg');
    this.snaps.clear();
  }
}

// ----- layout -----

export const HANDLE = 130;
export const RIBBON_H = 120;
export const CAMERA = 140;
export const BASKET = 130;
export const SLOT_W = 150;
export const SLOT_H = 110;
export const SLOT_GAP = 12;

export interface Pt {
  x: number;
  y: number;
}

export interface LifeLayout {
  /** The ribbon's band: the handle's centre runs from `x0` (t = 0) to `x1` (t = 1) along `y`. */
  ribbon: { x0: number; x1: number; y: number };
  /** Where the camera (level 2) or the finish basket (level 1) stands. */
  button: Pt;
  /** Level 2's four slot centres, left to right in stage order. */
  slots: Pt[];
  slotScale: number;
  /** The plant's base and how big it is drawn (1 is about 460 units tall). */
  plant: Pt;
  plantScale: number;
}

/** The pet's corner and Home/help stay clear: the ribbon starts right of the guide and the strip below Home. */
export function lifeLayout(v: Pick<View, 'w' | 'h'>, snapshots: boolean): LifeLayout {
  const { w, h } = v;
  const ribbonY = h - 40 - RIBBON_H / 2;
  const x0 = 150 + HANDLE / 2 + 30;
  const x1 = w - 80 - HANDLE / 2 + 30;
  const button = { x: w - 30 - CAMERA / 2, y: ribbonY - RIBBON_H / 2 - 40 - CAMERA / 2 };
  // The strip: four slots across the top, right of Home and help (which take the top left 115 × 210).
  const avail = w - 125 - 20;
  const want = 4 * SLOT_W + 3 * SLOT_GAP;
  const slotScale = Math.min(1, avail / want);
  const sw = SLOT_W * slotScale;
  const gap = SLOT_GAP * slotScale;
  const total = 4 * sw + 3 * gap;
  const left = Math.max(125, (w - total) / 2);
  const slotY = 24 + (SLOT_H * slotScale) / 2;
  const slots = STAGES.map((_, i) => ({ x: left + sw / 2 + i * (sw + gap), y: slotY }));
  const top = snapshots ? slotY + (SLOT_H * slotScale) / 2 + 20 : 30;
  const bottom = ribbonY - RIBBON_H / 2 - 10;
  const plantScale = Math.max(0.55, Math.min(1.6, (bottom - top) / 520, (w - 40) / 520));
  return {
    ribbon: { x0, x1, y: ribbonY },
    button,
    slots,
    slotScale,
    plant: { x: w / 2, y: bottom },
    plantScale,
  };
}

/** The ribbon's moment under an x, clamped to the ends. */
export function tAtX(l: LifeLayout, x: number): number {
  return clamp01((x - l.ribbon.x0) / (l.ribbon.x1 - l.ribbon.x0));
}

export function xAtT(l: LifeLayout, t: number): number {
  return l.ribbon.x0 + clamp01(t) * (l.ribbon.x1 - l.ribbon.x0);
}
