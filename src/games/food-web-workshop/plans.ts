import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { RECORDS, type Arrow, type Organism, type Pt, type RecordId } from './logic';

/**
 * Food Web Workshop level 6, Meadow Plans (docs/definitions/meadow-plans.md): four always-full patch spaces, one of them
 * the dry patch, and six patch cards. She tries her plan in a dry week (the dry patch's card is gone) and a mowing week
 * (the clover is cut everywhere); a plan works when the bird still has a food path in both. Every working plan is
 * accepted. The arrows come from the reviewed records among whatever is left; nothing is drawn by hand on this board.
 */

export type PatchId =
  'clover-lawn' | 'dandelion-bank' | 'long-grass' | 'log-pile' | 'stepping-stones' | 'bird-bath';
export interface Patch {
  id: PatchId;
  /** The one organism the card brings, or none on our cards. */
  brings: Organism | null;
}
export const PATCHES: readonly Patch[] = [
  { id: 'clover-lawn', brings: 'clover' },
  { id: 'dandelion-bank', brings: 'dandelion' },
  { id: 'long-grass', brings: 'caterpillar' },
  { id: 'log-pile', brings: 'snail' },
  { id: 'stepping-stones', brings: null },
  { id: 'bird-bath', brings: null },
];
export const PATCH_IDS: readonly PatchId[] = PATCHES.map((p) => p.id);
export const bringsOf = (id: PatchId): Organism | null => PATCHES.find((p) => p.id === id)!.brings;

export type Week = 'dry' | 'mowing';
export const WEEKS: readonly Week[] = ['dry', 'mowing'];
export const REQUEST = { eater: 'bird' } as const;
/** Always there, never on a card. */
export const VISITORS: readonly Organism[] = ['bird', 'bunny'];
const PLANTS: readonly Organism[] = ['clover', 'dandelion'];
/** The two record chains that end at the bird. */
export const BIRD_CHAINS: readonly {
  records: readonly [RecordId, RecordId];
  organisms: readonly Organism[];
}[] = [
  { records: ['r1', 'r2'], organisms: ['clover', 'caterpillar'] },
  { records: ['r3', 'r4'], organisms: ['dandelion', 'snail'] },
];

/** Four card IDs, one per space. */
export type Spaces = readonly PatchId[];

/** The two cards not on the board, in the fixed card order. */
export const trayOf = (spaces: Spaces): PatchId[] => PATCH_IDS.filter((id) => !spaces.includes(id));

/** Who is there in a week: the visitors and whatever the cards left bring. */
export function presentIn(spaces: Spaces, drySpace: number, week: Week): Organism[] {
  const out = new Set<Organism>(VISITORS);
  spaces.forEach((id, i) => {
    if (week === 'dry' && i === drySpace) return;
    const o = bringsOf(id);
    if (!o || (week === 'mowing' && o === 'clover')) return;
    out.add(o);
  });
  return [...out];
}

/** The animals with a chain of records from a plant that is there. */
export function fedAmong(present: readonly Organism[]): Organism[] {
  const reached = new Set(PLANTS.filter((p) => present.includes(p)));
  for (let grew = true; grew;) {
    grew = false;
    for (const r of RECORDS)
      if (reached.has(r.from) && present.includes(r.to) && !reached.has(r.to)) {
        reached.add(r.to);
        grew = true;
      }
  }
  return present.filter((o) => reached.has(o) && !PLANTS.includes(o));
}

export interface WeekTry {
  week: Week;
  /** The space whose card is gone this week (the dry patch in the dry week), or null. */
  goneSpace: number | null;
  present: Organism[];
  /** Record arrows between organisms that are there. */
  arrows: Arrow[];
  fed: Organism[];
  birdFed: boolean;
  /** When the bird is not fed: for each chain to the bird, what is missing this week. */
  missing: { records: readonly [RecordId, RecordId]; absent: Organism[] }[];
}

/** One week, tried. Free; never counts. */
export function tryWeek(spaces: Spaces, drySpace: number, week: Week): WeekTry {
  const present = presentIn(spaces, drySpace, week);
  const arrows = RECORDS.filter((r) => present.includes(r.from) && present.includes(r.to)).map((r) => ({
    from: r.from,
    to: r.to,
  }));
  const fed = fedAmong(present);
  const birdFed = fed.includes(REQUEST.eater);
  const missing = birdFed
    ? []
    : BIRD_CHAINS.map((c) => ({
        records: c.records,
        absent: c.organisms.filter((o) => !present.includes(o)),
      }));
  return { week, goneSpace: week === 'dry' ? drySpace : null, present, arrows, fed, birdFed, missing };
}

/** The first week the bird goes hungry, in the order dry then mowing; null when the plan works in both. */
export function failingWeek(spaces: Spaces, drySpace: number): Week | null {
  return WEEKS.find((w) => !tryWeek(spaces, drySpace, w).birdFed) ?? null;
}
export const works = (spaces: Spaces, drySpace: number) => failingWeek(spaces, drySpace) === null;

/* Plans ------------------------------------------------------------------------------------------ */

/** What matters about a placement: the dry-patch card and the set of the other three. */
export interface MeadowPlan {
  dry: PatchId;
  others: readonly PatchId[];
}
const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
export const planOf = (spaces: Spaces, drySpace: number): MeadowPlan => ({
  dry: spaces[drySpace],
  others: spaces.filter((_, i) => i !== drySpace).sort(byId),
});
export const planKey = (p: MeadowPlan) => `${p.dry}|${p.others.join(',')}`;

function threesOf<T>(items: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let a = 0; a < items.length; a++)
    for (let b = a + 1; b < items.length; b++)
      for (let c = b + 1; c < items.length; c++) out.push([items[a], items[b], items[c]]);
  return out;
}

/** All 60 plans, in the fixed table order: dry card ID, then the other three sorted by ID. */
export const ALL_PLANS: readonly MeadowPlan[] = [...PATCH_IDS]
  .sort(byId)
  .flatMap((dry) =>
    threesOf(PATCH_IDS.filter((id) => id !== dry).sort(byId)).map((others) => ({ dry, others })),
  );
/** A plan as a placement with the dry card on space 0. */
const spacesOf = (p: MeadowPlan): PatchId[] => [p.dry, ...p.others];
/** The 14 plans that keep the bird fed in both weeks, in table order. */
export const ACCEPTED: readonly MeadowPlan[] = ALL_PLANS.filter((p) => works(spacesOf(p), 0));
/** The 20 plans that pass exactly one week: the round's starts. */
export const ONE_WEEK: readonly MeadowPlan[] = ALL_PLANS.filter(
  (p) => WEEKS.filter((w) => tryWeek(spacesOf(p), 0, w).birdFed).length === 1,
);

/* The round ------------------------------------------------------------------------------------- */

export interface PlanRound {
  start: PatchId[];
  drySpace: number;
}

export interface PlanState {
  round: PlanRound;
  spaces: PatchId[];
  /** The board before each swap (hers and the hints'), newest last; never reaches past the round's start. */
  undo: PatchId[][];
  checks: number;
  misses: number;
  hints: number;
  done: boolean;
}

/** A seeded plan that passes exactly one week, a seeded dry space and seeded places for the other three. */
export function makePlanRound(rng: Rng): PlanRound {
  const plan = rng.pick(ONE_WEEK);
  const drySpace = rng.int(0, 3);
  const others = rng.shuffle([...plan.others]);
  const start: PatchId[] = [];
  for (let i = 0; i < 4; i++) start.push(i === drySpace ? plan.dry : others.shift()!);
  return { start, drySpace };
}

export function newPlanState(round: PlanRound): PlanState {
  return { round, spaces: [...round.start], undo: [], checks: 0, misses: 0, hints: 0, done: false };
}

/** Back to the round's start; misses and hints already counted stay. */
export function startAgain(s: PlanState) {
  s.spaces = [...s.round.start];
  s.undo = [];
}

/** Puts `card` on `space`, swapping with whatever is there (from the tray or another space). False when nothing changed. */
export function place(s: PlanState, card: PatchId, space: number): boolean {
  if (s.done || space < 0 || space > 3 || s.spaces[space] === card) return false;
  s.undo.push([...s.spaces]);
  const from = s.spaces.indexOf(card);
  if (from >= 0) s.spaces[from] = s.spaces[space];
  s.spaces[space] = card;
  return true;
}

export function undoPlace(s: PlanState): boolean {
  if (s.done) return false;
  const prev = s.undo.pop();
  if (!prev) return false;
  s.spaces = prev;
  return true;
}

export type PlanCheck = { ok: true } | { ok: false; week: Week };

/** Show our plan: both weeks fed finishes (once); otherwise one miss, naming the first failing week. */
export function checkPlan(s: PlanState): PlanCheck | null {
  if (s.done) return null;
  s.checks++;
  const week = failingWeek(s.spaces, s.round.drySpace);
  if (!week) {
    s.done = true;
    return { ok: true };
  }
  s.misses++;
  return { ok: false, week };
}

export type PlanHint = { kind: 'place'; card: PatchId; space: number } | { kind: 'check' };

/** How many of a plan's choices the board already has: its dry card on the dry patch, and its other cards elsewhere. */
export function agreement(spaces: Spaces, drySpace: number, p: MeadowPlan): number {
  let n = spaces[drySpace] === p.dry ? 1 : 0;
  spaces.forEach((id, i) => {
    if (i !== drySpace && p.others.includes(id)) n++;
  });
  return n;
}

/** The accepted plan the board is nearest to; ties go to the first in table order. */
export function targetPlan(spaces: Spaces, drySpace: number): MeadowPlan {
  let best = ACCEPTED[0];
  let bestN = -1;
  for (const p of ACCEPTED) {
    const n = agreement(spaces, drySpace, p);
    if (n > bestN) {
      best = p;
      bestN = n;
    }
  }
  return best;
}

/** Show one useful patch: one swap toward the nearest accepted plan, or Show our plan when the board already works. */
export function hintAction(spaces: Spaces, drySpace: number): PlanHint {
  if (works(spaces, drySpace)) return { kind: 'check' };
  const p = targetPlan(spaces, drySpace);
  if (spaces[drySpace] !== p.dry) return { kind: 'place', card: p.dry, space: drySpace };
  const space = spaces.findIndex((id, i) => i !== drySpace && !p.others.includes(id));
  const card = p.others.find((id) => !spaces.includes(id))!;
  return { kind: 'place', card, space };
}

/** Show a hint: makes the swap and counts one hint; with nothing to change it counts nothing. */
export function applyPlanHint(s: PlanState): PlanHint | null {
  if (s.done) return null;
  const h = hintAction(s.spaces, s.round.drySpace);
  if (h.kind === 'check') return h;
  s.hints++;
  place(s, h.card, h.space);
  return h;
}

/* The ghost finger ------------------------------------------------------------------------------- */

export type PlanTouch = { try: Week } | { drag: PatchId; to: number } | 'show';

/** One Try of the failing week (only before any Try), then the hint's swaps as drags, then Show our plan. */
export function planDemoNext(s: PlanState, tried: ReadonlySet<Week>): PlanTouch | null {
  if (s.done) return null;
  const week = failingWeek(s.spaces, s.round.drySpace);
  if (!week) return 'show';
  if (!tried.size) return { try: week };
  const h = hintAction(s.spaces, s.round.drySpace);
  return h.kind === 'place' ? { drag: h.card, to: h.space } : 'show';
}

/* Layout ---------------------------------------------------------------------------------------- */

export const SPACE = { w: 220, h: 180 };
export const TRAY = { w: 200, h: 160 };
export const BUTTON = { w: 220, h: 110 };
export const PLAN_UNDO_R = 54;
/** A card let go this close to a space or tray slot's centre lands there (the nearest wins). */
export const PLAN_DROP_R = 170;

export interface PlanLayout {
  spaces: Pt[];
  tray: Pt[];
  tryDry: Pt;
  tryMowing: Pt;
  show: Pt;
  undo: Pt;
  /** Where the bird and the bunny stand (pictures, not targets). */
  visitors: Pt[];
}

/** Upright: visitors, the 2 × 2 grid, the tray row, then the three buttons. Sideways: grid left, tray column, buttons below. */
export function planLayout(v: View): PlanLayout {
  const cx = v.w / 2;
  const undo = { x: v.w - 80, y: 80 };
  if (v.upright) {
    const col = SPACE.w / 2 + 15;
    let top = Math.max(v.h * 0.3 + SPACE.h / 2, 340);
    const rowGap = SPACE.h + 30;
    // The tray sits apart from the meadow, on its own shelf, so its cards never read as a third row.
    const trayDy = SPACE.h / 2 + 70 + TRAY.h / 2;
    const buttonDy = TRAY.h / 2 + 30 + BUTTON.h / 2;
    const buttonsY = () => top + rowGap + trayDy + buttonDy;
    const lowest = v.h - 180 - BUTTON.h / 2;
    if (buttonsY() > lowest) top -= buttonsY() - lowest;
    const bottom = top + rowGap;
    const trayY = bottom + trayDy;
    const by = buttonsY();
    const step = BUTTON.w + 24;
    const visitorsY = top - SPACE.h / 2 - 85;
    return {
      spaces: [
        { x: cx - col, y: top },
        { x: cx + col, y: top },
        { x: cx - col, y: bottom },
        { x: cx + col, y: bottom },
      ],
      tray: [
        { x: cx - col, y: trayY },
        { x: cx + col, y: trayY },
      ],
      tryDry: { x: cx - step, y: by },
      tryMowing: { x: cx, y: by },
      show: { x: cx + step, y: by },
      undo,
      visitors: [
        { x: cx - 110, y: visitorsY },
        { x: cx + 110, y: visitorsY },
      ],
    };
  }
  const gx = cx - 245;
  const by = v.h - 85;
  const bottom = by - BUTTON.h / 2 - 30 - SPACE.h / 2;
  const top = bottom - SPACE.h - 20;
  const step = BUTTON.w + 24;
  const trayX = gx + 360;
  return {
    spaces: [
      { x: gx - 125, y: top },
      { x: gx + 125, y: top },
      { x: gx - 125, y: bottom },
      { x: gx + 125, y: bottom },
    ],
    tray: [
      { x: trayX, y: top },
      { x: trayX, y: bottom },
    ],
    tryDry: { x: cx - step, y: by },
    tryMowing: { x: cx, y: by },
    show: { x: cx + step, y: by },
    undo,
    visitors: [
      { x: trayX + 230, y: top },
      { x: trayX + 230, y: bottom },
    ],
  };
}

/** Where a card let go at (x, y) lands: the nearest space or tray slot within reach, or none. */
export function planDropTarget(
  L: PlanLayout,
  x: number,
  y: number,
): { space: number } | { tray: number } | null {
  let best: { space: number } | { tray: number } | null = null;
  let bestD = PLAN_DROP_R;
  L.spaces.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) [best, bestD] = [{ space: i }, d];
  });
  L.tray.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) [best, bestD] = [{ tray: i }, d];
  });
  return best;
}
