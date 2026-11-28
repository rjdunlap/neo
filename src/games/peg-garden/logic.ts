import { simulate, type BallWorld } from '../../engine/ball';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Peg Garden, after Peggle and pachinko: drop a pearl into a sea garden of flower buds.
 * Every bud it touches blooms and chimes. Nothing is ever lost; the ladder asks for
 * particular flowers, then for aiming at numbers.
 */
export type PegMode = 'drop' | 'bloom' | 'color' | 'number' | 'order' | 'big' | 'cup' | 'plant' | 'flower';

export interface PegPlan {
  mode: PegMode;
  /** Buds on the board. */
  pegs: number;
  /** drop: balls in a round. color: special buds. number/order: numbered buds. cup: asks in a round. plant: seeds in the tray. */
  count: number;
  name: string;
}

export const PLANS: PegPlan[] = [
  { mode: 'drop', pegs: 22, count: 6, name: 'Tap the top to drop a pearl through the flowers' },
  { mode: 'bloom', pegs: 9, count: 0, name: 'Make every flower bloom' },
  { mode: 'color', pegs: 16, count: 4, name: 'Bloom the four orange flowers (counted aloud)' },
  { mode: 'number', pegs: 14, count: 5, name: 'Aim the launcher to hit a numbered flower: "hit 3"' },
  { mode: 'order', pegs: 14, count: 3, name: 'Hit numbered flowers 1, 2, 3 in order' },
  { mode: 'cup', pegs: 12, count: 3, name: 'Into the cup: aim the pearl into the cup with that many dots' },
  {
    mode: 'plant',
    pegs: 11,
    count: 2,
    name: 'Plant a bud: drag a seed onto a marked spot so the dropped pearl rolls into the cup',
  },
];

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 8, order: [8, 1] },
  toddler: { min: 1, max: 8, order: [8, 1, 2] },
  preschool: { min: 2, max: 9, order: [2, 3, 9, 4] },
  prek: { min: 3, max: 9, order: [3, 9, 4, 5, 6, 7] },
};

/** Level 8, the lap entry: four huge buds, and every touch blooms one. Plans are keyed by ID, so it sits outside the ladder's order. */
export const BIG_LEVEL = 8;
export const BIG_PLAN: PegPlan = {
  mode: 'big',
  pegs: 4,
  count: 0,
  name: 'Four huge flowers: any pearl that touches one makes it bloom',
};

/** Level 9, the preschool bridge between colours and numbers: one big golden bud to aim the launcher at, three times. */
export const FLOWER_LEVEL = 9;
export const FLOWER_PLAN: PegPlan = {
  mode: 'flower',
  pegs: 12,
  count: 3,
  name: 'Aim at the big flower: swing the launcher, with the whole path shown, so the pearl reaches the golden flower',
};

export const planFor = (level: number) =>
  level === BIG_LEVEL
    ? BIG_PLAN
    : level === FLOWER_LEVEL
      ? FLOWER_PLAN
      : PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** The huge buds' radius: nearly three plain buds across, so a pearl dropped anywhere near one touches it. */
export const BIG_PEG = 60;

/** The four huge buds, a diamond with a pearl's width and more between each pair and from the walls. */
export const BIG_SPOTS: { x: number; y: number }[] = [
  { x: 340, y: 200 },
  { x: 170, y: 340 },
  { x: 510, y: 340 },
  { x: 340, y: 480 },
];

/** The board, in its own units: pegs live inside it and the ball falls out the bottom. */
export const BOARD = { w: 680, h: 600, top: 120, peg: 22, ball: 15 };

export interface PegSpot {
  x: number;
  y: number;
  /** 'plain', a special color bud, or a number 1..n. */
  kind: 'plain' | 'special' | 'golden' | number;
  /** A bud's radius when it is not a plain bud's. */
  r?: number;
}

/**
 * The board shapes a round is grown on, picked from a seeded pool: staggered rows like a pachinko board, a diamond that
 * widens to the middle, an hourglass that narrows there, and rows that rise and fall like waves. Every shape keeps buds at
 * least 80 units apart, so a pearl always passes between two of them, and above the sand.
 */
export const SHAPES = ['rows', 'diamond', 'hourglass', 'waves'] as const;
export type BoardShape = (typeof SHAPES)[number];

const ROWS: Record<BoardShape, number[]> = {
  rows: [7, 6, 7, 6, 7, 6],
  diamond: [4, 5, 6, 7, 6, 5],
  hourglass: [7, 6, 5, 4, 5, 6],
  waves: [7, 6, 7, 6, 7, 6],
};

/** The least distance from a side wall to a bud's centre on the newer shapes: the bud, a pearl's width and a little. */
export const EDGE = BOARD.peg + 2 * BOARD.ball + 6;

/** Every place a bud can grow on a shape: rows centred on the board, each a half step from the next. */
export function grid(shape: BoardShape = 'rows'): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  ROWS[shape].forEach((cols, r) => {
    // The newer shapes leave a pearl's width and a little between the side walls and the outer buds, so none wedges there
    // (the first shape, which couch play keeps, has 27 units at its seven-bud rows; a pearl caught there ends after ten seconds).
    const gap = shape === 'rows' ? BOARD.w / 7 : Math.min(BOARD.w / 7, (BOARD.w - 2 * EDGE) / (cols - 1));
    const offset = (BOARD.w - (cols - 1) * gap) / 2;
    for (let c = 0; c < cols; c++) {
      const x = offset + c * gap;
      const wave = shape === 'waves' ? 18 * Math.sin((x / BOARD.w) * Math.PI * 2) : 0;
      out.push({ x, y: BOARD.top + (shape === 'waves' ? 18 : 30) + r * 78 + wave });
    }
  });
  return out;
}

export function makeBoard(plan: PegPlan, rng: Rng, shape: BoardShape = 'rows'): PegSpot[] {
  if (plan.mode === 'flower') return makeFlowerRound(plan, rng, shape).spots;
  if (plan.mode === 'big') return BIG_SPOTS.map((p): PegSpot => ({ ...p, kind: 'plain', r: BIG_PEG }));
  // Into the cup and Plant a bud keep their buds a pearl's width above the cups along the sand.
  const places =
    plan.mode === 'cup' || plan.mode === 'plant'
      ? grid(shape).filter((p) => p.y + BOARD.peg + 2 * BOARD.ball < CUP_TOP)
      : grid(shape);
  const spots = rng
    .shuffle(places)
    .slice(0, plan.pegs)
    .map((p): PegSpot => ({ ...p, kind: 'plain' }));
  // Specials and numbers sit in the middle rows, where an aimed shot can reach them.
  const reachable = rng.shuffle(spots.filter((s) => s.x > 80 && s.x < BOARD.w - 80));
  if (plan.mode === 'color') reachable.slice(0, plan.count).forEach((s) => (s.kind = 'special'));
  if (plan.mode === 'number' || plan.mode === 'order')
    reachable.slice(0, plan.count).forEach((s, i) => (s.kind = i + 1));
  return spots;
}

/** The sea a round is played in: daytime shallows, a pink coral reef, or a green kelp forest. */
export const BACKDROPS = ['shallows', 'reef', 'kelp'] as const;
export type Backdrop = (typeof BACKDROPS)[number];

/** A round's look, drawn first from the round's seed. Couch play keeps the first look, so its boards never change. */
export function pickTheme(rng: Rng | null): { shape: BoardShape; backdrop: Backdrop } {
  if (!rng) return { shape: 'rows', backdrop: 'shallows' };
  return { shape: rng.pick(SHAPES), backdrop: rng.pick(BACKDROPS) };
}

/**
 * Whether a touched bud blooms. On the aiming levels a numbered bud opens only when it is the one asked for (the others
 * chime and wiggle), so open flowers show what is done; every other bud blooms at a touch.
 */
export const blooms = (kind: PegSpot['kind'], mode: PegMode, target: number | undefined) =>
  typeof kind !== 'number' || (mode !== 'number' && mode !== 'order') || kind === target;

/** The shell tray along the sand, where finished pearls collect: this many show, side by side. */
export const TRAY = { slots: 12, gap: 26, y: BOARD.h - 15 };

/** Where the `i`th finished pearl sits in the tray (pearls past the last slot wait in it). */
export const traySlot = (i: number) => ({
  x: BOARD.w / 2 + (Math.min(i, TRAY.slots - 1) - (TRAY.slots - 1) / 2) * TRAY.gap,
  y: TRAY.y,
});

/** The numbers to aim for, one per shot. Order levels count up from 1. */
export function targets(plan: PegPlan, rng: Rng): number[] {
  if (plan.mode === 'order') return Array.from({ length: plan.count }, (_, i) => i + 1);
  if (plan.mode !== 'number') return [];
  return rng.shuffle(Array.from({ length: plan.count }, (_, i) => i + 1)).slice(0, 3);
}

/** Aiming: the launcher swings between these angles (radians from straight down). */
export const AIM_LIMIT = 1.15;
export const SHOT_SPEED = 620;

/** The launch velocity for an aim angle (0 is straight down, positive is to the right). */
export function aimVelocity(angle: number) {
  const a = Math.max(-AIM_LIMIT, Math.min(AIM_LIMIT, angle));
  return { vx: Math.sin(a) * SHOT_SPEED, vy: Math.cos(a) * SHOT_SPEED };
}

/**
 * An angle near `near` whose shot touches bud `want`, preferring one whose neighbours a hair either side touch it too (the
 * couch bot and the ghost finger both aim with it), or null if no angle does. A shot is exact, so a lone angle still works.
 */
export function aimAt(
  world: BallWorld,
  want: number,
  near: number,
  margins: readonly number[] = [0.012, 0.005, 0],
): number | null {
  const hits = (a: number) =>
    simulate(
      { x: BOARD.w / 2, y: 40, ...aimVelocity(a), r: BOARD.ball },
      world,
      BOARD.h,
      12,
      1 / 30,
    ).hits.includes(want);
  const angles: number[] = [];
  for (let a = -AIM_LIMIT; a <= AIM_LIMIT; a += 0.01) angles.push(a);
  for (const m of margins) {
    let best: number | null = null;
    for (const a of angles) {
      if (best !== null && Math.abs(a - near) >= Math.abs(best - near)) continue;
      if (hits(a) && (m === 0 || (hits(a - m) && hits(a + m)))) best = a;
    }
    if (best !== null) return best;
  }
  return null;
}

/** How far a dropped pearl drifts sideways as it is let go (the game picks a drift between plus and minus this). */
export const DRIFT = 20;

/**
 * Where to let a pearl go from the top so it touches the buds that `wanted` accepts, given the drift it will have (the bot
 * looks at the game's next random draw). Each place is tried a unit or two either side too, as a real frame rate is never
 * quite the simulation's. The best place is the one whose every try touches a wanted bud (`sure`), and then, when a shot
 * with none counts against her (`early`), the one that touches it soonest, since a pearl is least certain after many bounces,
 * and otherwise the one that touches most. Ties go to the middle.
 */
export function dropAt(
  world: BallWorld,
  wanted: (bud: number) => boolean,
  drift: number,
  early = false,
): { x: number; sure: boolean } {
  const xs: number[] = [];
  for (let x = BOARD.ball + 2; x <= BOARD.w - BOARD.ball - 2; x += 4) xs.push(x);
  xs.sort((a, b) => Math.abs(a - BOARD.w / 2) - Math.abs(b - BOARD.w / 2));
  // What each place is worth, best first when compared in turn.
  const worth = (x: number) => {
    const tries = [-2, 0, 2].map((off) => {
      const hits = simulate(
        { x: x + off, y: 40, vx: drift, vy: 60, r: BOARD.ball },
        world,
        BOARD.h,
        12,
        1 / 30,
      ).hits;
      const first = hits.findIndex(wanted);
      return { count: hits.filter(wanted).length, first: first < 0 ? Infinity : first };
    });
    const floor = Math.min(...tries.map((t) => t.count));
    const sum = tries.reduce((a, t) => a + t.count, 0);
    return {
      floor,
      key: early ? [floor > 0 ? 1 : 0, -Math.max(...tries.map((t) => t.first)), sum] : [floor, sum],
    };
  };
  const beats = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
    return false;
  };
  let best = { x: xs[0], ...worth(xs[0]) };
  for (const x of xs.slice(1)) {
    const w = worth(x);
    if (beats(w.key, best.key)) best = { x, ...w };
  }
  return { x: best.x, sure: best.floor > 0 };
}

/** On the bloom level, pearls in a row that wake no new flower before the next one is let go over a waiting flower. */
export const STALL_AT = 2;

/** How far a pearl may drift as it is let go on a level: none on the colour level, so a miss there is her choice of spot. */
export const driftOf = (mode: PegMode) => (mode === 'color' ? 0 : DRIFT);

/** Where a tap lets a pearl go: straight above it, or the nearest point on the ledge for a tap beside the board. */
export const ledgeX = (x: number) => Math.max(BOARD.ball, Math.min(BOARD.w - BOARD.ball, x));

/**
 * Whether the next pearl is let go over a waiting flower instead of the tapped spot: on the bloom and colour levels after
 * `STALL_AT` pearls in a row that woke nothing wanted, and on the colour level while its hint is on.
 */
export const guided = (mode: PegMode, stalled: number, hinting: boolean) =>
  (mode === 'bloom' || mode === 'big' || mode === 'color') &&
  (stalled >= STALL_AT || (mode === 'color' && hinting));

// Level 6, Into the cup ------------------------------------------------------------------------------------------------

/** Cups along the sand, side by side across the whole board, so every pearl that rolls out lands in one of them. */
export const CUPS = 4;
/** The cups' rims, in board units. */
export const CUP_TOP = BOARD.h - 56;
export const CUP_W = BOARD.w / CUPS;
/** The cup a pearl leaving the board at `x` falls into. */
export const cupAt = (x: number) => Math.max(0, Math.min(CUPS - 1, Math.floor(x / CUP_W)));
export const cupCentre = (i: number) => (i + 0.5) * CUP_W;

/** A stuck pearl is let go after this long; it lands in no cup and counts nothing. */
export const CUTOFF = 10;
/** The physics sample both the rules and an aimed cup shot step by, so a shot in play is exactly the simulated one. */
export const SAMPLE = 1 / 30;
/** Aims sampled across the launcher's swing, and how far either side of a chosen aim must land in the same cup. */
export const CUP_STEP = 0.005;
export const CUP_MARGIN = 0.012;

export const worldOf = (spots: PegSpot[]): BallWorld => ({
  pegs: spots.map((s) => ({ x: s.x, y: s.y, r: s.r ?? BOARD.peg })),
  left: 0,
  right: BOARD.w,
  gravity: 900,
  bounce: 0.62,
});

/** Where an aimed shot ends up: the cup it falls into, or null when it is still on the board at the cutoff. */
export function landing(world: BallWorld, angle: number): number | null {
  const { landed } = simulate(
    { x: BOARD.w / 2, y: 40, ...aimVelocity(angle), r: BOARD.ball },
    world,
    BOARD.h,
    CUTOFF,
    SAMPLE,
  );
  return landed.y - BOARD.ball >= BOARD.h ? cupAt(landed.x) : null;
}

/** Every aim across the swing and the cup it lands in, worked out once per board. */
export function landingTable(world: BallWorld): { angle: number; cup: number | null }[] {
  const n = Math.round((2 * AIM_LIMIT) / CUP_STEP);
  return Array.from({ length: n + 1 }, (_, i) => {
    const angle = -AIM_LIMIT + i * CUP_STEP;
    return { angle, cup: landing(world, angle) };
  });
}

/**
 * An aim that lands in `cup` with room to spare: a sampled aim (whose landing is exact) whose neighbours `CUP_MARGIN` either
 * side land there too, checked by fresh shots since a shot between samples can bounce anywhere. Aims nearest the middle of
 * the widest run of samples in that cup are tried first; null when none has the margin.
 */
export function aimInto(
  world: BallWorld,
  table: { angle: number; cup: number | null }[],
  cup: number,
): number | null {
  const runs: { from: number; to: number }[] = [];
  for (let i = 0; i < table.length; i++) {
    if (table[i].cup !== cup) continue;
    let j = i;
    while (j + 1 < table.length && table[j + 1].cup === cup) j++;
    runs.push({ from: i, to: j });
    i = j;
  }
  // Only samples with sampled neighbours in the cup across the whole margin are worth a fresh check.
  const span = Math.ceil(CUP_MARGIN / CUP_STEP);
  runs.sort((a, b) => b.to - b.from - (a.to - a.from));
  for (const r of runs) {
    const mid = (r.from + r.to) / 2;
    const order = Array.from({ length: r.to - r.from + 1 }, (_, k) => r.from + k)
      .filter((k) => k - span >= r.from && k + span <= r.to)
      .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    for (const k of order) {
      const a = table[k].angle;
      if (landing(world, a - CUP_MARGIN) === cup && landing(world, a + CUP_MARGIN) === cup) return a;
    }
  }
  return null;
}

/**
 * A round of Into the cup: a board of plain buds on which every cup can be reached with room to spare (a board that
 * fails is grown again from the same seed), the dots on each cup (1 to 4, shuffled), and three different counts to ask for.
 */
export function makeCupRound(plan: PegPlan, rng: Rng, shape: BoardShape) {
  let spots = makeBoard(plan, rng, shape);
  let table = landingTable(worldOf(spots));
  for (
    let tries = 0;
    tries < 30 &&
    !Array.from({ length: CUPS }, (_, c) => aimInto(worldOf(spots), table, c)).every((a) => a !== null);
    tries++
  ) {
    spots = makeBoard(plan, rng, shape);
    table = landingTable(worldOf(spots));
  }
  const dots = rng.shuffle(Array.from({ length: CUPS }, (_, i) => i + 1));
  // Only a cup some aim reaches with room to spare is ever asked for (every cup, unless thirty boards in a row failed).
  const world = worldOf(spots);
  const reachable = dots.filter((_, c) => aimInto(world, table, c) !== null);
  const asks = rng
    .shuffle(Array.from({ length: CUPS }, (_, i) => i + 1))
    .filter((n) => reachable.includes(n))
    .slice(0, plan.count);
  return { spots, table, dots, asks };
}

// Level 7, Plant a bud ---------------------------------------------------------------------------------------------------

/** Marked places to plant on: at least this far apart, so each is its own target on screen (portrait scale is about 0.88). */
export const PLACE_GAP = 120;
/** At most this many marked places on a board. */
export const PLACES = 5;
/** How near a let-go seed must be to a marked place to snap onto it, and a seed's and the drop button's touch radius. */
export const SNAP = 100;
export const HIT = 62;
/** The two seeds' homes in the tray, at the ends of the ledge, and where the pearl drop button may sit between them. */
export const SEED_HOMES = [
  { x: 60, y: 40 },
  { x: BOARD.w - 60, y: 40 },
];
export const DROP_RANGE = { min: 200, max: BOARD.w - 200 };

export type Place = { x: number; y: number };

/** The deterministic drop: no drift, stepped by the shared sample, so the run in play is exactly this one. */
export const plantDrop = (x: number) => ({ x, y: 40, vx: 0, vy: 60, r: BOARD.ball });

/** Where the dropped pearl ends up with buds planted on `planted`: the cup it falls into, or null if still on the board at the cutoff. */
export function plantRun(spots: PegSpot[], planted: Place[], dropX: number): number | null {
  const world = worldOf([...spots, ...planted.map((p): PegSpot => ({ ...p, kind: 'plain' }))]);
  const { landed } = simulate(plantDrop(dropX), world, BOARD.h, CUTOFF, SAMPLE);
  return landed.y - BOARD.ball >= BOARD.h ? cupAt(landed.x) : null;
}

/** Every planting she can make: nothing, one place, or both seeds on two places. */
export function plantings(n: number): number[][] {
  const out: number[][] = [[]];
  for (let i = 0; i < n; i++) out.push([i]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push([i, j]);
  return out;
}

/**
 * A board of Plant a bud: plain buds, a fixed drop spot, marked empty places at least `PLACE_GAP` apart, and the friend's cup,
 * which the pearl misses as the board stands and reaches with one bud planted on the `hint` place. Every planting she can make
 * rolls out before the cutoff. A board that fails is grown again from the same seed.
 */
export function makePlantRound(plan: PegPlan, rng: Rng, shape: BoardShape) {
  for (let tries = 0; tries < 80; tries++) {
    const spots = makeBoard(plan, rng, shape);
    const taken = (p: Place) => spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 1);
    const places: Place[] = [];
    for (const p of rng.shuffle(
      grid(shape).filter((p) => p.y + BOARD.peg + 2 * BOARD.ball < CUP_TOP && !taken(p)),
    )) {
      if (places.length < PLACES && places.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= PLACE_GAP))
        places.push(p);
    }
    const dropX = Math.round(rng.range(DROP_RANGE.min, DROP_RANGE.max));
    if (places.length < 3) continue;
    const runs = plantings(places.length).map((ix) => ({
      ix,
      cup: plantRun(
        spots,
        ix.map((i) => places[i]),
        dropX,
      ),
    }));
    if (runs.some((r) => r.cup === null)) continue;
    const bare = runs[0].cup;
    const singles = runs.filter((r) => r.ix.length === 1 && r.cup !== bare);
    if (!singles.length) continue;
    const cup = rng.pick(singles).cup!;
    // The hint is the place whose single bud reaches the cup nearest under the drop, where it is easiest to see.
    const hint = singles
      .filter((r) => r.cup === cup)
      .map((r) => r.ix[0])
      .sort((a, b) => Math.abs(places[a].x - dropX) - Math.abs(places[b].x - dropX))[0];
    return { spots, dropX, places, cup, hint };
  }
  // Eighty failed boards in a row never happen on the shipped shapes (a rule test grows hundreds); this keeps the type total.
  return { spots: [] as PegSpot[], dropX: BOARD.w / 2, places: [] as Place[], cup: 0, hint: -1 };
}

/** The marked place a let-go seed snaps onto: the nearest free place within `SNAP`, or null to go back to the tray. */
export function snapPlace(
  places: Place[],
  x: number,
  y: number,
  taken: (i: number) => boolean,
): number | null {
  let best: number | null = null;
  places.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= SNAP && !taken(i) && (best === null || d < Math.hypot(places[best].x - x, places[best].y - y)))
      best = i;
  });
  return best;
}

// Level 9, Aim at the big flower ---------------------------------------------------------------------------------------

/** The golden bud's radius: about 1.6 plain buds across, so it is the easiest flower on the board to see and to hit. */
export const GOLD_PEG = 35;
/** Golden places stay this far from the side walls and from each other, so the next flower is clearly somewhere new. */
export const GOLD_WALL = 100;
export const GOLD_GAP = 150;

/**
 * A board of Aim at the big flower: plain buds and one golden bud, with the three places it will grow in turn (the golden bud
 * is the last spot, standing on the first place). Every place can be hit by some aim with room to spare, checked by fresh
 * shots a hair either side, with the golden bud standing there; a board that fails is grown again from the same seed.
 */
export function makeFlowerRound(plan: PegPlan, rng: Rng, shape: BoardShape = 'rows') {
  let last = { spots: [] as PegSpot[], places: [] as Place[] };
  for (let tries = 0; tries < 80; tries++) {
    const all = rng.shuffle(grid(shape).filter((p) => p.y + GOLD_PEG + 2 * BOARD.ball < CUP_TOP));
    const places: Place[] = [];
    for (const p of all)
      if (
        places.length < plan.count &&
        p.x >= GOLD_WALL &&
        p.x <= BOARD.w - GOLD_WALL &&
        places.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= GOLD_GAP)
      )
        places.push(p);
    if (places.length < plan.count) continue;
    const isPlace = (p: Place) => places.some((q) => q.x === p.x && q.y === p.y);
    const plain = all
      .filter((p) => !isPlace(p))
      .slice(0, plan.pegs)
      .map((p): PegSpot => ({ ...p, kind: 'plain' }));
    const spots = [...plain, { ...places[0], kind: 'golden' as const, r: GOLD_PEG }];
    last = { spots, places };
    if (places.every((_, i) => goldReachable(spots, places[i]))) return last;
  }
  // Eighty failed boards in a row never happen on the shipped shapes (a rule test grows hundreds); this keeps the type total.
  return last;
}

/** Whether some aim hits a golden bud standing at `at` with room to spare either side. */
export function goldReachable(spots: PegSpot[], at: Place): boolean {
  const moved = spots.map((s, i): PegSpot => (i === spots.length - 1 ? { ...s, x: at.x, y: at.y } : s));
  return aimAt(worldOf(moved), moved.length - 1, 0, [CUP_MARGIN]) !== null;
}

/**
 * The board's scale and top-left corner (chunk 31, docs/definitions/phone-portrait.md). Sideways, as always: right of
 * Home's column. On an upright phone the board takes the width at full size, in the middle of the tall view and below
 * Home's column.
 */
export function boardPlace(vw: number, vh: number, upright = false): { s: number; x: number; y: number } {
  if (upright) {
    const s = Math.min(1, (vw - 40) / BOARD.w, (vh - 440) / (BOARD.h + 30));
    return { s, x: (vw - BOARD.w * s) / 2, y: Math.max(240, (vh - BOARD.h * s) / 2) };
  }
  const s = Math.min(1, (vh - 60) / (BOARD.h + 30), (vw - 220) / BOARD.w);
  return { s, x: Math.max(180, (vw - BOARD.w * s) / 2), y: (vh - BOARD.h * s) / 2 + 10 };
}
