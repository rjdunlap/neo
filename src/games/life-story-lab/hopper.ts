import type { View } from '../../engine/view';
import {
  type Box,
  type Change,
  type LifeLayout,
  lifeLayout,
  type Pt,
  SHOW_H,
  SHOW_W,
  SLOT_GAP,
  SLOT_H,
  SLOT_W,
  type Stage,
  STAGES,
} from './logic';

/**
 * Life Story Lab level 4, *Two kinds of growing* (docs/definitions/life-story-lab-4.md): a meadow grasshopper grows in
 * three stages (egg, nymph, adult) with no chrysalis. She slides the same time ribbon and snaps each stage, taps what is
 * new from nymph to adult (wings and size; its body keeps its shape), then compares the monarch's four-stage row with the
 * grasshopper's three-stage row. As in levels 1–3 nothing is a miss: an off-target tap only brings a spoken nudge.
 */

export const HOPPER_STAGES = ['egg', 'nymph', 'adult'] as const;
export type HopperStage = (typeof HOPPER_STAGES)[number];

export const HOPPER_SPAN_START: Record<HopperStage, number> = { egg: 0, nymph: 0.2, adult: 0.72 };
/** Past each, a pale shed outer skin lies on the grass behind the nymph. */
export const HOPPER_MOULTS = [0.38, 0.56] as const;

const clamp01 = (t: number) => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0);

export function hopperStageAt(t: number): HopperStage {
  const c = clamp01(t);
  for (let i = HOPPER_STAGES.length - 1; i > 0; i--)
    if (c >= HOPPER_SPAN_START[HOPPER_STAGES[i]]) return HOPPER_STAGES[i];
  return 'egg';
}

export function hopperSpanOf(s: HopperStage): { from: number; to: number } {
  const i = HOPPER_STAGES.indexOf(s);
  return {
    from: HOPPER_SPAN_START[s],
    to: i + 1 < HOPPER_STAGES.length ? HOPPER_SPAN_START[HOPPER_STAGES[i + 1]] : 1,
  };
}

/** A moment well inside the stage, where a hint or the ghost finger stops the handle. */
export const HOPPER_MID: Record<HopperStage, number> = { egg: 0.1, nymph: 0.46, adult: 0.88 };
export const hopperStageMid = (s: HopperStage): number => HOPPER_MID[s];

/** How far the nymph has grown, 0 at hatching to 1 when it is an adult (0 before, 1 after). */
export function hopperGrowth(t: number): number {
  const { from, to } = hopperSpanOf('nymph');
  return Math.max(0, Math.min(1, (clamp01(t) - from) / (to - from)));
}

export const hopperMoultsBy = (t: number): number => HOPPER_MOULTS.filter((m) => clamp01(t) >= m).length;

// ----- the pair: nymph → adult -----

/** One authored pair, in the same 360 × 300 frame units as level 3 (`FRAME_W`, `FRAME_H`). */
export const HOPPER_PAIR = {
  id: 'nymph-adult',
  from: 'nymph',
  to: 'adult',
  changes: [
    // The wings raised above the adult's back (none on the nymph).
    { change: 'wings', boxes: [[-130, -145, 70, -20]] },
    // The bigger body and its strong jumping leg; the body's shape stays the same.
    { change: 'size', boxes: [[-150, -12, 150, 145]] },
  ],
} as const satisfies {
  id: string;
  from: HopperStage;
  to: HopperStage;
  changes: readonly { change: Change; boxes: readonly Box[] }[];
};
export type HopperChange = (typeof HOPPER_PAIR.changes)[number]['change'];

// ----- the two rows -----

export type StripCard = { species: 'monarch'; stage: Stage } | { species: 'hopper'; stage: HopperStage };
export const MONARCH_ROW: readonly StripCard[] = STAGES.map((stage) => ({ species: 'monarch', stage }));
export const HOPPER_ROW: readonly StripCard[] = HOPPER_STAGES.map((stage) => ({ species: 'hopper', stage }));
/** Step 0 asks for the butterfly's chrysalis; step 1 for the young insect already shaped like its grown-up. */
export const STRIP_TARGETS: readonly [StripCard, StripCard] = [
  { species: 'monarch', stage: 'chrysalis' },
  { species: 'hopper', stage: 'nymph' },
];
export const sameCard = (a: StripCard, b: StripCard) => a.species === b.species && a.stage === b.stage;

export type Nudge = 'chrysalis' | 'caterpillar' | 'afterEgg';

/** What one tap on a strip card brought. */
export type CardNews =
  | { kind: 'right'; step: 0 | 1; shown: boolean; done: boolean }
  | { kind: 'nudge'; nudge: Nudge; look: boolean };

// ----- the round -----

export type HopperPhase = 'ribbon' | 'comparePair' | 'compareStrips';

export interface HopperMoveNews {
  stage?: HopperStage;
  moult?: true;
  back?: true;
}

export interface PairNews {
  change: HopperChange;
  fresh: boolean;
  settled: boolean;
}

export type HopperHint =
  | { kind: 'slide'; t: number; stage: HopperStage }
  | { kind: 'camera' }
  | { kind: 'change'; change: HopperChange }
  | { kind: 'card'; card: StripCard };

export class HopperState {
  phase: HopperPhase = 'ribbon';
  t = 0;
  readonly reached = new Set<HopperStage>(['egg']);
  readonly snaps = new Map<HopperStage, number>();
  readonly found = new Set<HopperChange>();
  stripStep: 0 | 1 = 0;
  hints = 0;
  finished = false;
  /** Support tasks already helped (a stage to reach or snap, the pair, each strip step): one hint each at most. */
  private readonly helped = new Set<string>();
  private saidMoult = false;
  private saidBack = false;
  /** Off-target taps in a row (on a frame or a card); every second one says "Look closely" (free). */
  private offRow = 0;

  get stage(): HopperStage {
    return hopperStageAt(this.t);
  }

  get stripFull(): boolean {
    return HOPPER_STAGES.every((s) => this.snaps.has(s));
  }

  get pairSettled(): boolean {
    return HOPPER_PAIR.changes.every((c) => this.found.has(c.change));
  }

  move(t: number): HopperMoveNews {
    const to = clamp01(t);
    const news: HopperMoveNews = {};
    if (to < this.t - 1e-6 && !this.saidBack) {
      this.saidBack = true;
      news.back = true;
    }
    if (to > this.t && !this.saidMoult && hopperMoultsBy(to) > hopperMoultsBy(this.t)) {
      this.saidMoult = true;
      news.moult = true;
    }
    this.t = to;
    const s = hopperStageAt(to);
    if (!this.reached.has(s)) {
      this.reached.add(s);
      news.stage = s;
    }
    return news;
  }

  /** The camera: a snapshot of this moment in its stage's slot, replacing one already there. */
  snap(): { stage: HopperStage; replaced: boolean; full: boolean } | null {
    if (this.phase !== 'ribbon' || this.finished) return null;
    const stage = this.stage;
    const replaced = this.snaps.has(stage);
    this.snaps.set(stage, this.t);
    return { stage, replaced, full: this.stripFull };
  }

  /** On to the next phase once this one is done: a full strip opens the pair, a settled pair opens the rows. */
  advance(): boolean {
    if (this.finished) return false;
    if (this.phase === 'ribbon' && this.stripFull) {
      this.phase = 'comparePair';
      this.offRow = 0;
      return true;
    }
    if (this.phase === 'comparePair' && this.pairSettled) {
      this.phase = 'compareStrips';
      this.offRow = 0;
      return true;
    }
    return false;
  }

  tapChange(change: HopperChange): PairNews | null {
    if (this.phase !== 'comparePair' || this.finished || this.pairSettled) return null;
    this.offRow = 0;
    const fresh = !this.found.has(change);
    this.found.add(change);
    return { change, fresh, settled: this.pairSettled };
  }

  /** A tap on nothing that changed. Not a miss; true when it is time to say "Look closely". */
  tapOff(): boolean {
    if (this.phase !== 'comparePair' || this.finished) return false;
    return this.offTap();
  }

  private offTap(): boolean {
    this.offRow++;
    if (this.offRow < 2) return false;
    this.offRow = 0;
    return true;
  }

  /** A tap on a strip card: the step's card settles it; any other brings a nudge (never a miss). */
  tapCard(card: StripCard): CardNews | null {
    if (this.phase !== 'compareStrips' || this.finished) return null;
    if (sameCard(card, STRIP_TARGETS[this.stripStep])) return this.settleStep(false);
    const nudge: Nudge =
      this.stripStep === 0 ? 'chrysalis' : card.stage === 'caterpillar' ? 'caterpillar' : 'afterEgg';
    return { kind: 'nudge', nudge, look: this.offTap() };
  }

  private settleStep(shown: boolean): CardNews {
    const step = this.stripStep;
    this.offRow = 0;
    if (step === 0) this.stripStep = 1;
    else this.finished = true;
    return { kind: 'right', step, shown, done: this.finished };
  }

  /** Show me: one unfound change on the pair, or the current row step's card. One hint per task at most. */
  showMe(): PairNews | CardNews | null {
    if (this.finished) return null;
    if (this.phase === 'comparePair') {
      const next = HOPPER_PAIR.changes.find((c) => !this.found.has(c.change));
      if (!next) return null;
      this.count('pair');
      this.offRow = 0;
      this.found.add(next.change);
      return { change: next.change, fresh: true, settled: this.pairSettled };
    }
    if (this.phase === 'compareStrips') {
      this.count(`row${this.stripStep}`);
      return this.settleStep(true);
    }
    return null;
  }

  private count(task: string) {
    if (this.helped.has(task)) return;
    this.helped.add(task);
    this.hints++;
  }

  /** The next helpful thing to do, or null when there is nothing (the round is done or a phase is closing). */
  hintAction(): HopperHint | null {
    if (this.finished) return null;
    if (this.phase === 'ribbon') {
      const want = HOPPER_STAGES.find((s) => !this.snaps.has(s));
      if (!want) return null;
      return this.stage === want ? { kind: 'camera' } : { kind: 'slide', t: HOPPER_MID[want], stage: want };
    }
    if (this.phase === 'comparePair') {
      const next = HOPPER_PAIR.changes.find((c) => !this.found.has(c.change));
      return next ? { kind: 'change', change: next.change } : null;
    }
    return { kind: 'card', card: STRIP_TARGETS[this.stripStep] };
  }

  /** The ribbon's hint (one per stage to reach or snap); the compare phases' hint is Show me. */
  askHint(): HopperHint | null {
    if (this.phase !== 'ribbon') return null;
    const a = this.hintAction();
    if (!a) return null;
    this.count(a.kind === 'slide' ? a.stage : this.stage);
    return a;
  }

  /** Start again: the ribbon at the egg with an empty strip, nothing lit and the first row step; hints stay. */
  restart() {
    this.phase = 'ribbon';
    this.t = 0;
    this.reached.clear();
    this.reached.add('egg');
    this.snaps.clear();
    this.found.clear();
    this.stripStep = 0;
    this.offRow = 0;
  }
}

// ----- layout -----

/** The ribbon phase: level 2's layout with three slots centred across the top instead of four. */
export function hopperLayout(v: Pick<View, 'w' | 'h'>): LifeLayout {
  const base = lifeLayout(v, true);
  const k = base.slotScale;
  const sw = SLOT_W * k;
  const gap = SLOT_GAP * k;
  const total = 3 * sw + 2 * gap;
  const left = Math.max(125, (v.w - total) / 2);
  const y = 24 + (SLOT_H * k) / 2;
  return { ...base, slots: HOPPER_STAGES.map((_, i) => ({ x: left + sw / 2 + i * (sw + gap), y })) };
}

export const CARD_W = 156;
export const CARD_H = 140;
export const CARD_GAP = 18;

export interface StripLayout {
  /** Card centres: the monarch's four on the top row, the grasshopper's three below. */
  monarch: Pt[];
  hopper: Pt[];
  cardScale: number;
  /** Where each row's small animal badge sits, left of the row. */
  badges: [Pt, Pt];
  /** Show me, at the bottom right. */
  button: Pt;
}

/** The rows sit below Home and help and above the guide; Show me stands at the bottom right. */
export function stripCompareLayout(v: Pick<View, 'w' | 'h'>): StripLayout {
  const { w, h } = v;
  const want = 4 * CARD_W + 3 * CARD_GAP;
  const k = Math.min(1, (w - 40) / want);
  const cw = CARD_W * k;
  const gap = CARD_GAP * k;
  const ch = CARD_H * k;
  const row0Y = Math.max(220 + ch / 2, h * 0.34);
  const row1Y = Math.min(h - 170 - 18 - ch / 2, row0Y + ch + 80);
  const row = (n: number, y: number) => {
    const total = n * cw + (n - 1) * gap;
    const left = (w - total) / 2;
    return Array.from({ length: n }, (_, i) => ({ x: left + cw / 2 + i * (cw + gap), y }));
  };
  const monarch = row(4, row0Y);
  const hopper = row(3, row1Y);
  return {
    monarch,
    hopper,
    cardScale: k,
    badges: [
      { x: monarch[0].x - cw / 2 + 24, y: row0Y - ch / 2 - 24 },
      { x: hopper[0].x - cw / 2 + 24, y: row1Y - ch / 2 - 24 },
    ],
    button: { x: w - 30 - SHOW_W / 2, y: h - 40 - SHOW_H / 2 },
  };
}
