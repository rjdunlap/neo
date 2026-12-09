/**
 * Forecast Detective: a harbour town between Hill Isle (west) and Lighthouse Isle (east), and from level 5 Windmill
 * Isle to the north. Four covered clues (the wind vane, a postcard from each island, the thermometer; five with the
 * north island) and a disclosed pretend rule: tomorrow's sky comes on the wind
 * from the island it blows from, and freezing turns rain to snow. Clues only rule weathers out; nothing here is a
 * likelihood. The model, the checks, the hints, the seeded rounds and the layout are here; drawing and timing are in index.ts.
 */
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export type Sky = 'sun' | 'cloud' | 'rain';
export const SKIES: readonly Sky[] = ['sun', 'cloud', 'rain'];
export type Weather = 'sunny' | 'cloudy' | 'rainy' | 'snowy';
export const WEATHERS: readonly Weather[] = ['sunny', 'cloudy', 'rainy', 'snowy'];
export type Side = 'west' | 'north' | 'east';
export type Temp = 'freezing' | 'warm';
export type ClueId = 'wind' | 'west' | 'north' | 'east' | 'temp';
/** The noticeboard's order, left to right, at levels 1–4 (two islands). */
export const CLUES: readonly ClueId[] = ['wind', 'west', 'east', 'temp'];
/** Level 5's noticeboard, the postcards in map order (west, north, east). */
export const CLUES3: readonly ClueId[] = ['wind', 'west', 'north', 'east', 'temp'];
export type Answer = Weather | 'cant-tell';

export interface World {
  wind: Side;
  west: Sky;
  east: Sky;
  temp: Temp;
  /** Level 5 only: Windmill Isle's sky. A world without it has two islands, and the wind never blows from the north. */
  north?: Sky;
}
/** A round's truth; `missing` (level 2 only) is the one clue that never arrived. */
export interface Case extends World {
  missing?: ClueId;
}

/** All 36 worlds: wind × west sky × east sky × temperature. */
export const WORLDS: readonly World[] = (['west', 'east'] as const).flatMap((wind) =>
  SKIES.flatMap((west) =>
    SKIES.flatMap((east) =>
      (['freezing', 'warm'] as const).map((temp): World => ({ wind, west, east, temp })),
    ),
  ),
);

/** All 162 three-island worlds (level 5): wind × west × north × east sky × temperature. */
export const WORLDS3: readonly World[] = (['west', 'north', 'east'] as const).flatMap((wind) =>
  SKIES.flatMap((west) =>
    SKIES.flatMap((north) =>
      SKIES.flatMap((east) =>
        (['freezing', 'warm'] as const).map((temp): World => ({ wind, west, north, east, temp })),
      ),
    ),
  ),
);

/** Whether a world has the north island (level 5). */
export const threeIslands = (w: World): boolean => w.north !== undefined;
/** The worlds a case is judged against: never a two-island world for a three-island case, or the reverse. */
const worldsOf = (w: World): readonly World[] => (threeIslands(w) ? WORLDS3 : WORLDS);
/** A case's flaps in noticeboard order. */
export const cluesOf = (w: World): readonly ClueId[] => (threeIslands(w) ? CLUES3 : CLUES);
/** A level's flaps in noticeboard order. */
export const cluesFor = (level: number): readonly ClueId[] => (planFor(level).level === 5 ? CLUES3 : CLUES);
/** The islands a world has, in map order. */
const islandsOf = (w: World): Side[] => (threeIslands(w) ? ['west', 'north', 'east'] : ['west', 'east']);

/** The upwind island's sky (always present: the wind only blows from an island the world has). */
export const upwindSky = (w: World): Sky => w[w.wind]!;

/** The valley's two rules: the upwind island's sky arrives, and freezing turns rain to snow. */
export function tomorrow(w: World): Weather {
  return weatherOf(upwindSky(w), w.temp);
}

export function weatherOf(sky: Sky, temp: Temp): Weather {
  if (sky === 'rain') return temp === 'freezing' ? 'snowy' : 'rainy';
  return sky === 'sun' ? 'sunny' : 'cloudy';
}

function agrees(w: World, c: World, open: readonly ClueId[]): boolean {
  return open.every((k) => w[k] === c[k]);
}

/** Every weather some world agreeing with the open clues would bring. A set only: never a count or a chance. */
export function possible(c: World, open: readonly ClueId[]): Set<Weather> {
  const out = new Set<Weather>();
  for (const w of worldsOf(c)) if (agrees(w, c, open)) out.add(tomorrow(w));
  return out;
}

export function decided(c: World, open: readonly ClueId[]): boolean {
  return possible(c, open).size === 1;
}
export function available(c: Case): ClueId[] {
  return cluesOf(c).filter((k) => k !== c.missing);
}
export function canTell(c: Case): boolean {
  return decided(c, available(c));
}
/** What a right Check names for this case once every available clue is open. */
export function answerOf(c: Case): Answer {
  return canTell(c) ? tomorrow(c) : 'cant-tell';
}

/** The teaching order: the wind, the island it blows from, the thermometer, the other islands in map order. */
export function clueOrder(c: World): ClueId[] {
  return ['wind', c.wind, 'temp', ...islandsOf(c).filter((s) => s !== c.wind)];
}

export type Verdict =
  { kind: 'right' } | { kind: 'not-yet' } | { kind: 'ruled-out'; by: ClueId } | { kind: 'overclaim' };

/** The first open clue, in teaching order, whose addition removed the weather. */
export function ruledOutBy(c: World, open: readonly ClueId[], weather: Weather): ClueId | null {
  const seen: ClueId[] = [];
  for (const k of clueOrder(c)) {
    if (!open.includes(k)) continue;
    seen.push(k);
    if (!possible(c, seen).has(weather)) return k;
  }
  return null;
}

export function check(c: Case, open: readonly ClueId[], answer: Answer): Verdict {
  const left = possible(c, open);
  const allOpen = available(c).every((k) => open.includes(k));
  if (answer === 'cant-tell') {
    if (left.size === 1) return { kind: 'overclaim' };
    return allOpen ? { kind: 'right' } : { kind: 'not-yet' };
  }
  if (!left.has(answer)) return { kind: 'ruled-out', by: ruledOutBy(c, open, answer)! };
  if (left.size === 1) return { kind: 'right' };
  return allOpen ? { kind: 'overclaim' } : { kind: 'not-yet' };
}

/** A miss is what the shell counts: claiming what the open clues rule out, or more than they hold. */
export function isMiss(v: Verdict): boolean {
  return v.kind === 'ruled-out' || v.kind === 'overclaim';
}

/**
 * The hint: the closed available clue that leaves the fewest weathers, ties (including "none shrinks it yet") in
 * teaching order, so the wind is offered before its postcard makes it count. Null once decided or nothing is closed.
 */
export function usefulClue(c: Case, open: readonly ClueId[]): ClueId | null {
  if (decided(c, open)) return null;
  let best: ClueId | null = null,
    bestSize = Infinity;
  for (const k of clueOrder(c)) {
    if (k === c.missing || open.includes(k)) continue;
    const size = possible(c, [...open, k]).size;
    if (size < bestSize) {
      best = k;
      bestSize = size;
    }
  }
  return best;
}

// ---- levels and rounds ----

type HarbourLevel = 1 | 2 | 3 | 4 | 5;

export interface Plan {
  level: HarbourLevel | 6 | 7 | 8 | 9;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Which way is the wind? Open clues, pick the one weather they leave' },
  { level: 2, name: "A postcard didn't come: one weather, or Can't tell yet" },
  { level: 3, name: 'Fewest clues: your friend sends only two flaps, so pick the two that tell' },
  { level: 4, name: 'Rain or snow: your friend sends three flaps, and the thermometer matters' },
  {
    level: 5,
    name: 'Three islands: the wind can blow from three ways, and your friend sends three flaps',
  },
  { level: 6, name: 'Lantern Lake: two days, three rules, and your friend sends four flaps' },
  {
    level: 7,
    name: 'A third day at Lantern Lake: three days, the same three rules, and your friend sends five flaps',
  },
  { level: 8, name: 'The wind turns overnight: two days, two wind vanes, and your friend sends five flaps' },
  {
    level: 9,
    name: 'Three days of turning wind: three days, three wind vanes, and your friend sends seven flaps',
  },
];
export const LEVELS: BandLevels = { school: { min: 1, max: 5 }, grownup: { min: 1, max: 9 } };
export function planFor(level: number): Plan {
  return PLANS[Math.max(1, Math.min(PLANS.length, Math.round(level))) - 1];
}

export const AUTHORED: Record<HarbourLevel, Case> = {
  1: { wind: 'west', west: 'rain', east: 'sun', temp: 'warm' },
  2: { wind: 'east', west: 'sun', east: 'cloud', temp: 'warm', missing: 'east' },
  // The rain postcard and the freezing thermometer look like snow together; only wind + Lighthouse Isle decides.
  3: { wind: 'east', west: 'rain', east: 'sun', temp: 'freezing' },
  // Level 3's mirror: the rain is upwind now, so wind + Lighthouse Isle leaves rain or snow and the thermometer decides.
  4: { wind: 'east', west: 'sun', east: 'rain', temp: 'freezing' },
  // The rain on Hill Isle is tempting and does not matter: the wind names Windmill Isle, and wind + its postcard decide.
  5: { wind: 'north', west: 'rain', north: 'cloud', east: 'sun', temp: 'warm' },
};

/** Rain upwind: the thermometer matters. */
export const rainUpwind = (w: World): boolean => upwindSky(w) === 'rain';
/** Level 1 draws from worlds whose postcards differ, so the wind always matters. */
export const LEVEL1_WORLDS: readonly World[] = WORLDS.filter((w) => w.west !== w.east);

// ---- levels 3 and 4: a friend sends only two or three flaps ----

/** How many flaps the friend can send at the budgeted levels. */
export function budgetFor(level: number): number {
  const lv = planFor(level).level;
  if (lv === 9) return 7;
  if (lv >= 7) return 5;
  if (lv === 6) return 4;
  return lv >= 4 ? 3 : 2;
}
export type Pair = readonly [ClueId, ClueId];

/** Every `n`-clue set, each in noticeboard order, the sets in noticeboard order. */
export function subsets<Clue>(n: number, from: readonly Clue[]): Clue[][] {
  if (n === 0) return [[]];
  return from.flatMap((k, i) => subsets(n - 1, from.slice(i + 1)).map((rest) => [k, ...rest]));
}
/** The six unordered pairs of clues, in noticeboard order. */
export const PAIRS: readonly Pair[] = subsets(2, CLUES) as unknown as Pair[];

/** The `n`-clue sets of this world's flaps that leave one weather for it. */
export function decidingSets(w: World, n: number): ClueId[][] {
  return subsets(n, cluesOf(w)).filter((s) => decided(w, s));
}
/** The pairs of flaps that leave one weather for this world. */
export function decidingPairs(w: World): Pair[] {
  return decidingSets(w, 2) as unknown as Pair[];
}
/** Level 3 draws from worlds two flaps can decide: never rain upwind, which needs the thermometer as a third. */
export const LEVEL3_WORLDS: readonly World[] = WORLDS.filter((w) => decidingPairs(w).length > 0);
/** Level 4 draws from the 12 rain-upwind worlds: no pair decides, and every deciding three holds the thermometer. */
export const LEVEL4_WORLDS: readonly World[] = WORLDS.filter(rainUpwind);
export const postcardsMatch = (w: World): boolean => w.west === w.east;

/** A full budget of open flaps either decides or is a dead end (the friend sends that many more). */
export function pairOutcome(c: World, open: readonly ClueId[]): 'decides' | 'dead-end' {
  return decided(c, open) ? 'decides' : 'dead-end';
}

/**
 * The level 3 Check. One flap open: a ruled-out weather is a miss, one still possible is a free not-yet. Two open
 * and deciding: the one weather left is right. A non-deciding pair never reaches Check (the flaps close first).
 */
export function check3(c: World, open: readonly ClueId[], answer: Weather): Verdict {
  const left = possible(c, open);
  if (!left.has(answer)) return { kind: 'ruled-out', by: ruledOutBy(c, open, answer)! };
  return left.size === 1 ? { kind: 'right' } : { kind: 'not-yet' };
}

/** A budgeted hint: the flap to open next, after closing `close` (empty unless the open flaps cannot be completed). */
export interface BudgetHint<Clue = ClueId> {
  next: Clue;
  close: Clue[];
}

/**
 * The level 3–5 hint. The route is the first `budget` clues in teaching order (the wind, its postcard, and at levels
 * 4–5 the thermometer). With nothing open: the wind. When the open flaps sit inside a deciding set of `budget` clues:
 * that set's first closed clue in teaching order, preferring the route. Otherwise a restart: close the open flaps off
 * the route (at level 4 only ever the downwind postcard; at level 5 one or two postcards) and name the first closed
 * route clue. Null once the budget is open or the open flaps already decide (only reachable at level 5, where wind +
 * upwind postcard can decide under a budget of three).
 */
export function budgetClue(c: World, open: readonly ClueId[], budget: number): BudgetHint | null {
  if (open.length >= budget) return null;
  return budgetStep(
    clueOrder(c),
    () => decidingSets(c, budget),
    () => decided(c, open),
    open,
    budget,
  );
}

export function budgetStep<Clue>(
  order: readonly Clue[],
  decidingSets: () => readonly (readonly Clue[])[],
  decided: () => boolean,
  open: readonly Clue[],
  budget: number,
): BudgetHint<Clue> | null {
  if (open.length > budget || decided()) return null;
  const route = order.slice(0, budget);
  const firstClosed = (set: readonly Clue[], kept: readonly Clue[]) =>
    order.find((k) => set.includes(k) && !kept.includes(k))!;
  if (open.length === 0) return { next: order[0], close: [] };
  const sets = decidingSets().filter((s) => open.every((k) => s.includes(k)));
  if (sets.length > 0) {
    const set = sets.find((s) => route.every((k) => s.includes(k))) ?? sets[0];
    return { next: firstClosed(set, open), close: [] };
  }
  const close = open.filter((k) => !route.includes(k));
  const kept = open.filter((k) => route.includes(k));
  return { next: firstClosed(route, kept), close };
}

/**
 * The level 3 hint: the wind with nothing open; the partner of a flap that is in a deciding pair; 'restart' (close it
 * and open the wind) for a flap that can decide with nothing; null once a deciding pair is open.
 */
export function pairClue(c: World, open: readonly ClueId[]): ClueId | 'restart' | null {
  const h = budgetClue(c, open, 2);
  if (!h) return null;
  return h.close.length > 0 ? 'restart' : h.next;
}

/** What the next round needs to know about the ones before it (kept by index.ts across rounds). */
export interface History {
  sinceRain: number;
  lastCanTell: boolean | null;
  /** Levels 3–4: rounds since one with matching postcards (level 3's second pair, level 4's second three). Level 5 uses `sinceRain`. */
  sinceMatch: number;
  /** Level 8: rounds since one where the wind turned overnight; level 9: since the third night's wind turned. */
  sinceTurn: number;
}
export const freshHistory = (): History => ({ sinceRain: 0, lastCanTell: null, sinceMatch: 0, sinceTurn: 0 });

/** One round's case, and the history after it. The authored case leads; a demo always gets it. */
export function makeCase(level: number, rng: Rng, authored: boolean, h: History): { c: Case; next: History } {
  const lv = planFor(Math.min(level, 5)).level as HarbourLevel;
  let c: Case;
  if (authored) c = { ...AUTHORED[lv] };
  else if (lv === 5) {
    // At least one round in three has rain upwind (a third of the 162 worlds already): after two without, the third must.
    const pool = h.sinceRain >= 2 ? WORLDS3.filter(rainUpwind) : WORLDS3;
    c = { ...rng.pick(pool) };
  } else if (lv >= 3) {
    // At least one round in three has matching postcards: after two without, the third must.
    const worlds = lv === 4 ? LEVEL4_WORLDS : LEVEL3_WORLDS;
    const pool = h.sinceMatch >= 2 ? worlds.filter(postcardsMatch) : worlds;
    c = { ...rng.pick(pool) };
  } else if (lv === 1) {
    // At least one round in three has rain upwind: after two without, the third must.
    const pool = h.sinceRain >= 2 ? LEVEL1_WORLDS.filter(rainUpwind) : LEVEL1_WORLDS;
    c = { ...rng.pick(pool) };
  } else {
    // Alternate between rounds the clues can decide and rounds they cannot.
    const want = h.lastCanTell === null ? null : !h.lastCanTell;
    for (;;) {
      const t: Case = { ...rng.pick(WORLDS), missing: rng.pick(CLUES) };
      if (want === null || canTell(t) === want) {
        c = t;
        break;
      }
    }
  }
  const next: History =
    lv === 1 || lv === 5
      ? { ...h, sinceRain: rainUpwind(c) ? 0 : h.sinceRain + 1 }
      : lv === 2
        ? { ...h, lastCanTell: canTell(c) }
        : { ...h, sinceMatch: postcardsMatch(c) ? 0 : h.sinceMatch + 1 };
  return { c, next };
}

/** The answer cards on the board: Can't tell yet only at level 2 (levels 3–5's flaps always can decide). */
export function answersFor(level: number): Answer[] {
  return planFor(level).level === 2 ? [...WEATHERS, 'cant-tell'] : [...WEATHERS];
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Layout {
  portrait: boolean;
  rule: Box;
  /** The level's flaps only (`cluesFor(level)`): no north flap below level 5. */
  flaps: Record<ClueId, Box>;
  cards: Box[];
  checkBtn: Box;
  /** The scene between the noticeboard and the cards. */
  scene: Box;
  hill: { x: number; y: number };
  lighthouse: { x: number; y: number };
  /** Level 5 only: Windmill Isle on the horizon behind the town, right of the tower so the vane stays clear. */
  windmill?: { x: number; y: number };
  town: { x: number; y: number };
}

/** Windmill Isle sits on the sea's far edge (the sea starts 30% down the scene), right of the tower. */
function windmillAt(scene: Box, town: { x: number; y: number }): { x: number; y: number } {
  return { x: town.x + 110, y: scene.y - scene.h / 2 + scene.h * 0.3 - 20 };
}

export const FLAP = 150,
  RULE = 110,
  CARD_W = 150,
  CARD_H = 170,
  CHECK = 130;
/** The shell's corners: Home and help down the top-left, the pet bottom-left. */
const LEFT_COLUMN = 125,
  PET_CORNER = 175;
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** An upright view's lowest thing rests this far above the bottom edge. */
export const UPRIGHT_FLOOR = 24;

/**
 * Upright (a phone held tall): everything hangs up from the bottom edge, so a tall phone's spare height is sky at the
 * top. From the bottom: the cards in rows of up to three beside the guide's corner with Check after them, the scene,
 * the four flaps in one row (648 wide, so the whole board cannot take the rule card too) and the rule card above them.
 */
function uprightForecast(view: { w: number; h: number }, level: number): Layout | null {
  const { w, h } = view;
  const gap = 16,
    cg = 14,
    floor = UPRIGHT_FLOOR;
  const n = answersFor(level).length;
  const left = PET_CORNER + 10,
    right = w - 20;
  const perRow = Math.max(1, Math.floor((right - left + cg) / (CARD_W + cg)));
  // Check joins the last row when it fits, else takes a row of its own.
  const lastCount = n % perRow || perRow;
  const checkBeside = lastCount * (CARD_W + cg) + CHECK <= right - left + cg + gap;
  const cardRows = Math.ceil(n / perRow);
  const rows = cardRows + (checkBeside ? 0 : 1);
  const cards: Box[] = [];
  let checkBtn = box(0, 0, CHECK, CHECK);
  for (let r = 0; r < cardRows; r++) {
    const count = Math.min(perRow, n - r * perRow);
    const last = r === cardRows - 1;
    const withCheck = last && checkBeside;
    const rowW = count * CARD_W + (count - 1) * cg + (withCheck ? gap + CHECK : 0);
    const x0 = (left + right) / 2 - rowW / 2;
    const y = h - floor - CARD_H / 2 - (rows - 1 - r) * (CARD_H + 12);
    for (let i = 0; i < count; i++) cards.push(box(x0 + CARD_W / 2 + i * (CARD_W + cg), y, CARD_W, CARD_H));
    if (withCheck) checkBtn = box(x0 + rowW - CHECK / 2, y, CHECK, CHECK);
  }
  if (!checkBeside) checkBtn = box((left + right) / 2, h - floor - CHECK / 2, CHECK, CHECK);
  const cardsTop = Math.min(...cards.map((c) => c.y - c.h / 2), checkBtn.y - CHECK / 2);
  const SCENE_H = 240;
  const flapsY = cardsTop - 12 - SCENE_H - 12 - FLAP / 2;
  const scene = box(w / 2, cardsTop - 12 - SCENE_H / 2, w, SCENE_H);
  const sy = scene.y + scene.h * 0.08;
  const town = { x: w / 2, y: scene.y + scene.h * 0.18 };
  const flaps = {} as Record<ClueId, Box>;
  let rule: Box;
  if (planFor(level).level === 5) {
    // Five flaps do not fit one row: the three postcards on top in map order, then the wind, the rule card and the
    // thermometer, each row centred (the top row's left edge stays right of the Home column).
    const topY = flapsY - FLAP - gap;
    const topW = 3 * FLAP + 2 * gap,
      lowW = 2 * FLAP + RULE + 2 * gap;
    const tx = (w - topW) / 2,
      lx = (w - lowW) / 2;
    if (tx < 125 && topY - FLAP / 2 < 215) return null;
    if (topY - FLAP / 2 < 4 || tx + topW > w - 4) return null;
    (['west', 'north', 'east'] as const).forEach((k, i) => {
      flaps[k] = box(tx + FLAP / 2 + i * (FLAP + gap), topY, FLAP, FLAP);
    });
    flaps.wind = box(lx + FLAP / 2, flapsY, FLAP, FLAP);
    rule = box(lx + FLAP + gap + RULE / 2, flapsY, RULE, RULE);
    flaps.temp = box(lx + lowW - FLAP / 2, flapsY, FLAP, FLAP);
    return {
      portrait: true,
      rule,
      flaps,
      cards,
      checkBtn,
      scene,
      hill: { x: 120, y: sy },
      lighthouse: { x: w - 120, y: sy },
      windmill: windmillAt(scene, town),
      town,
    };
  }
  const ruleY = flapsY - FLAP / 2 - gap - RULE / 2;
  const boardW = 4 * FLAP + 3 * gap;
  // Centred, but right of the Home column when the row reaches that high.
  const bx = flapsY - FLAP / 2 < 215 ? 116 : (w - boardW) / 2;
  if (bx + boardW > w - 4 || ruleY - RULE / 2 < 4) return null;
  CLUES.forEach((k, i) => {
    flaps[k] = box(bx + FLAP / 2 + i * (FLAP + gap), flapsY, FLAP, FLAP);
  });
  rule = box(w / 2, ruleY, RULE, RULE);
  return {
    portrait: true,
    rule,
    flaps,
    cards,
    checkBtn,
    scene,
    hill: { x: 120, y: sy },
    lighthouse: { x: w - 120, y: sy },
    town,
  };
}

export function forecastLayout(
  view: { w: number; h: number; upright?: boolean },
  level: number,
): Layout | null {
  if (view.upright) return uprightForecast(view, level);
  const { w, h } = view;
  const portrait = h > w;
  const top = 18,
    gap = 16;
  // The noticeboard: the rule card, then the four flaps, centred in the room right of the Home column. Level 5's five
  // flaps take the whole row, and the rule card drops below the first flap, into the scene's sky.
  const five = planFor(level).level === 5;
  const clues = cluesFor(level);
  const ruleW = five ? 0 : RULE + gap;
  const boardW = ruleW + clues.length * FLAP + (clues.length - 1) * gap;
  const boardLeft = Math.max(LEFT_COLUMN + 10, (LEFT_COLUMN + 10 + w - 20) / 2 - boardW / 2);
  if (boardLeft + boardW > w - 20) return null;
  const rule = five
    ? box(boardLeft + FLAP / 2, top + FLAP + gap + RULE / 2, RULE, RULE)
    : box(boardLeft + RULE / 2, top + FLAP / 2, RULE, RULE);
  const flaps = {} as Record<ClueId, Box>;
  clues.forEach((k, i) => {
    flaps[k] = box(boardLeft + ruleW + FLAP / 2 + i * (FLAP + gap), top + FLAP / 2, FLAP, FLAP);
  });
  // The cards and Check along the bottom, right of the pet's corner; two rows when one cannot hold them.
  const n = answersFor(level).length;
  const rowLeft = PET_CORNER + 10,
    rowRight = w - 20,
    cg = 14;
  const oneRow = n * CARD_W + (n - 1) * cg + gap + CHECK;
  const rows = oneRow <= rowRight - rowLeft ? 1 : 2;
  const perRow = rows === 1 ? n : Math.ceil(n / 2);
  const cards: Box[] = [];
  let checkBtn = box(0, 0, CHECK, CHECK);
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? Math.min(perRow, n) : n - perRow;
    const last = r === rows - 1;
    const rowW = count * CARD_W + (count - 1) * cg + (last ? gap + CHECK : 0);
    if (rowW > rowRight - rowLeft) return null;
    const x0 = (rowLeft + rowRight) / 2 - rowW / 2;
    const y = h - 20 - CARD_H / 2 - (rows - 1 - r) * (CARD_H + 12);
    for (let i = 0; i < count; i++) cards.push(box(x0 + CARD_W / 2 + i * (CARD_W + cg), y, CARD_W, CARD_H));
    if (last) checkBtn = box(x0 + rowW - CHECK / 2, y, CHECK, CHECK);
  }
  const boardBottom = top + FLAP;
  const cardsTop = Math.min(...cards.map((c) => c.y - c.h / 2));
  if (cardsTop - boardBottom < 160) return null;
  if (five && cardsTop - (rule.y + RULE / 2) < 20) return null;
  const scene = box(w / 2, (boardBottom + 10 + cardsTop - 10) / 2, w, cardsTop - boardBottom - 20);
  const sy = scene.y + scene.h * 0.08;
  const town = { x: w / 2, y: scene.y + scene.h * 0.18 };
  return {
    portrait,
    rule,
    flaps,
    cards,
    checkBtn,
    scene,
    hill: { x: 120, y: sy },
    lighthouse: { x: w - 120, y: sy },
    ...(five ? { windmill: windmillAt(scene, town) } : {}),
    town,
  };
}

/** The sticker's weather, seeded. */
export function stickerWeather(seed: number): Weather {
  return WEATHERS[Math.abs(seed) % 4];
}
