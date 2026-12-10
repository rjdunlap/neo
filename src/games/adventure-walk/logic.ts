import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Adventure Walk's rules: the companion walks to a friend's picnic past three landmarks, and at each one she decides which
 * of two ways it goes past (over, under, through, across, around). Screen-only: the companion does all the walking.
 */
export type PathWord = 'over' | 'under' | 'through' | 'across' | 'around';
export type LandmarkId = 'brook' | 'reeds' | 'log' | 'boulder' | 'puddle';
export type FriendId = 'duck' | 'cow' | 'pig';
export type StepSound = 'knock' | 'splash' | 'brush' | 'whoosh' | 'squish' | 'pop';

export const PATH_WORDS: readonly PathWord[] = ['over', 'under', 'through', 'across', 'around'];
export const FRIENDS: readonly FriendId[] = ['duck', 'cow', 'pig'];
export const FRIEND_NAMES: Record<FriendId, string> = { duck: 'Duck', cow: 'Cow', pig: 'Pig' };
export const STOPS = 3;
/** How a landmark is named when the companion says which place comes first on the way home. */
export const LANDMARK_NAMES: Record<LandmarkId, string> = {
  brook: 'the brook',
  reeds: 'the reeds',
  log: 'the log',
  boulder: 'the boulder',
  puddle: 'the puddle',
};

export interface Way {
  word: PathWord;
  /** `${landmark}.${word}`: the key of its voice lines (`walk.way.*` as a phrase, `walk.went.*` as the result). */
  key: string;
  /** What the walker says it is doing, for the grown-ups' card and tests. */
  phrase: string;
  sound: StepSound;
}

export interface Landmark {
  id: LandmarkId;
  ways: readonly [Way, Way];
}

const way = (landmark: LandmarkId, word: PathWord, phrase: string, sound: StepSound): Way => ({
  word,
  key: `${landmark}.${word}`,
  phrase,
  sound,
});

export const LANDMARKS: readonly Landmark[] = [
  {
    id: 'brook',
    ways: [
      way('brook', 'over', 'over the bridge', 'knock'),
      way('brook', 'across', 'across the stones', 'splash'),
    ],
  },
  {
    id: 'reeds',
    ways: [
      way('reeds', 'through', 'through the reeds', 'brush'),
      way('reeds', 'around', 'around the reeds', 'whoosh'),
    ],
  },
  {
    id: 'log',
    ways: [way('log', 'under', 'under the log', 'squish'), way('log', 'over', 'over the log', 'knock')],
  },
  {
    id: 'boulder',
    ways: [
      way('boulder', 'around', 'around the boulder', 'whoosh'),
      way('boulder', 'over', 'over the boulder', 'pop'),
    ],
  },
  {
    id: 'puddle',
    ways: [
      way('puddle', 'across', 'across the puddle', 'splash'),
      way('puddle', 'around', 'around the puddle', 'whoosh'),
    ],
  },
];

export const landmarkOf = (id: LandmarkId): Landmark => LANDMARKS.find((l) => l.id === id)!;

export interface Plan {
  level: number;
  name: string;
  /** The friend calls the way (levels 2-3). */
  calls: boolean;
  /** Stops asked for together before walking, in order (level 3: the first two, then the third). */
  groups: readonly (readonly number[])[];
  /** After the walk out, she leads the walk home on the map (level 4). */
  home?: boolean;
  /** The whole round is on the map: three drawn trails, and the friend calls one there and another home (level 5). */
  trails?: boolean;
  /** How many landmarks the walk passes (3 unless set). */
  stops?: number;
  /** The whole round is on a longer map, each way tapped on its landmark's tile (level 6). */
  long?: boolean;
  /** She draws a way past each place in path order, then the friend calls her trail back (level 7). */
  draw?: boolean;
  /** The friend says a wish first that rules out one way at two places; a drawn way that breaks it is a miss (level 8). */
  wish?: boolean;
}

export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Pick a way', calls: false, groups: [] },
  { level: 2, name: 'Come this way', calls: true, groups: [[0], [1], [2]] },
  { level: 3, name: 'Two at once', calls: true, groups: [[0, 1], [2]] },
  { level: 4, name: 'The way home', calls: false, groups: [], home: true },
  { level: 5, name: 'Which trail?', calls: false, groups: [], trails: true },
  {
    level: 6,
    name: 'A longer map',
    calls: true,
    groups: [
      [0, 1, 2],
      [3, 4],
    ],
    stops: 5,
    long: true,
  },
  {
    level: 7,
    name: 'My trail',
    calls: false,
    groups: [
      [0, 1, 2],
      [3, 4],
    ],
    stops: 5,
    long: true,
    draw: true,
  },
  {
    level: 8,
    name: "The friend's wish",
    calls: false,
    groups: [
      [0, 1, 2],
      [3, 4],
    ],
    stops: 5,
    long: true,
    draw: true,
    wish: true,
  },
];

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 1 },
  preschool: { min: 1, max: 2 },
  prek: { min: 2, max: 4 },
  school: { min: 3, max: 8, order: [3, 4, 5, 7, 6, 8] },
};

export const planFor = (level: number): Plan => PLANS[Math.max(1, Math.min(PLANS.length, level)) - 1];
/** How many landmarks a round at `level` passes: five on level 6's longer map, three everywhere else. */
export const stopsFor = (level: number): number => planFor(level).stops ?? STOPS;

export interface Stop {
  landmark: LandmarkId;
  /** Which of the landmark's two ways is drawn on the left (or top). */
  first: 0 | 1;
  /** The way the friend asks for (index into the landmark's ways), or null at level 1. */
  asked: 0 | 1 | null;
}

export type WishId = 'dry' | 'kite';
export const WISH_IDS: readonly WishId[] = ['dry', 'kite'];
/**
 * Level 8's wishes, each ruling out one way (by key) at each of two places: `dry` the two ways whose step is a splash,
 * `kite` the two where a tall kite would catch. Every round then has 8 right trails of 32.
 */
export const WISHES: Record<WishId, readonly [string, string]> = {
  dry: ['brook.across', 'puddle.across'],
  kite: ['log.under', 'reeds.through'],
};

export interface Route {
  level: number;
  friend: FriendId;
  stops: readonly Stop[];
  /** Level 8: the friend's wish; absent at the other levels. */
  wish?: WishId;
}

/** The one check at level 8: does this way keep the route's wish? Every way does where there is no wish. */
export const keepsWish = (route: Route, way: Way): boolean =>
  !route.wish || !WISHES[route.wish].includes(way.key);

const shuffle = <T>(rng: Rng, items: readonly T[]): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const sideOf = (s: Stop): 0 | 1 => (s.asked === s.first ? 0 : 1);

/** A level-6 route asks at least three words, both sides at least twice, and two words in each call. */
export function longFair(route: Route): boolean {
  const word = (i: number) => askedWay(route.stops[i])!.word;
  const all = route.stops.map((_, i) => i);
  if (new Set(all.map(word)).size < 3) return false;
  for (const side of [0, 1]) if (route.stops.filter((s) => sideOf(s) === side).length < 2) return false;
  return planFor(route.level).groups.every((g) => new Set(g.map(word)).size >= 2);
}

/**
 * Different landmarks (three, or all five on level 6's longer map); at levels 2-3 the asked ways differ in word and sit on
 * both sides over the round, and level 6 asks for more of both (`longFair`).
 */
export function makeRoute(level: number, rng: Rng): Route {
  const route = makeWalkRoute(level, rng);
  // Drawn after the route, and only at level 8, so levels 1-7 keep their seeded rounds.
  if (planFor(level).wish) return { ...route, wish: WISH_IDS[Math.floor(rng.next() * WISH_IDS.length)] };
  return route;
}

function makeWalkRoute(level: number, rng: Rng): Route {
  const plan = planFor(level);
  const lands = shuffle(rng, LANDMARKS).slice(0, stopsFor(level));
  const friend = FRIENDS[Math.floor(rng.next() * FRIENDS.length)];
  for (let tries = 0; tries < (plan.long ? 400 : 50); tries++) {
    const stops: Stop[] = lands.map((l) => ({
      landmark: l.id,
      first: rng.next() < 0.5 ? 0 : 1,
      asked: plan.calls ? (rng.next() < 0.5 ? 0 : 1) : null,
    }));
    if (plan.calls) {
      const words = new Set(stops.map((s) => landmarkOf(s.landmark).ways[s.asked!].word));
      const sides = new Set(stops.map(sideOf));
      if (words.size < 2 || sides.size < 2) continue;
      if (plan.long && !longFair({ level, friend, stops })) continue;
    }
    return { level, friend, stops };
  }
  // Practically unreachable; a fixed fair route keeps the round playable.
  if (plan.long) return { level, friend, stops: LONG_FALLBACK };
  return {
    level,
    friend,
    stops: lands.map((l, i) => ({ landmark: l.id, first: (i % 2) as 0 | 1, asked: plan.calls ? 0 : null })),
  };
}

/** Level 6's safety net: five landmarks, four words, both sides twice, two words in each call. */
const LONG_FALLBACK: readonly Stop[] = [
  { landmark: 'brook', first: 0, asked: 0 },
  { landmark: 'reeds', first: 0, asked: 1 },
  { landmark: 'log', first: 0, asked: 0 },
  { landmark: 'boulder', first: 1, asked: 0 },
  { landmark: 'puddle', first: 0, asked: 0 },
];

export const waysAt = (stop: Stop): readonly [Way, Way] => landmarkOf(stop.landmark).ways;
/** The way in drawn position `slot` (0 = left or top). */
export const wayInSlot = (stop: Stop, slot: 0 | 1): 0 | 1 =>
  slot === 0 ? stop.first : ((1 - stop.first) as 0 | 1);
export const askedWay = (stop: Stop): Way | null => (stop.asked === null ? null : waysAt(stop)[stop.asked]);
/** The drawn slot of the asked way. */
export const askedSlot = (stop: Stop): 0 | 1 | null =>
  stop.asked === null ? null : stop.asked === stop.first ? 0 : 1;

/** The group of stops the friend is calling at `stop`, if a call starts there. */
export function callAt(route: Route, stop: number): readonly number[] | null {
  const g = planFor(route.level).groups.find((grp) => grp[0] === stop);
  return g ?? null;
}

/** The call to repeat while standing at `stop`: the group it belongs to. */
export function groupOf(route: Route, stop: number): readonly number[] {
  return planFor(route.level).groups.find((g) => g.includes(stop)) ?? [stop];
}

export type Choice = { kind: 'go' } | { kind: 'other'; took: Way; asked: Way };

export function choose(route: Route, stop: number, which: 0 | 1): Choice {
  const s = route.stops[stop];
  if (s.asked === null || which === s.asked) return { kind: 'go' };
  const ways = waysAt(s);
  return { kind: 'other', took: ways[which], asked: ways[s.asked] };
}

// ---- State ------------------------------------------------------------------------------------------------------------

export interface WalkState {
  route: Route;
  /** The stop in front of her; STOPS once the picnic is reached. */
  stop: number;
  misses: number;
  hints: number;
  stopMisses: number;
  hinted: boolean;
  /** The asked way glows at this stop. */
  glow: boolean;
  /** The way index she chose at each stop on the walk out, null until walked. */
  taken: (0 | 1 | null)[];
  /** Level 7: the way index drawn at each stop, null until drawn. */
  drawn: (0 | 1 | null)[];
  /** The map's shape (level 4 draws one of the three with the round's seed; the others never show a map). */
  shape: MapShape;
  /** Landmarks passed on the walk home (level 4), 0 to STOPS. */
  home: number;
  legMisses: number;
  legHinted: boolean;
  /** The next landmark on the way home glows. */
  homeGlow: boolean;
  /** Level 5's three drawn trails (a fixed set, never shown, at the other levels). */
  trails: TrailSet;
  /** The trail the friend calls on the way there and on the way home. */
  calls: readonly [number, number];
  /** Which pick she is on: 0 the way there, 1 the way home, 2 once home. */
  pick: number;
  /** For each trail, the stop where it turned back in this pick, or null. */
  turned: (number | null)[];
  /** The trail she is looking along; a second tap on its flag walks it. */
  looking: number | null;
  pickHinted: boolean;
  /** The trail whose flag glows. */
  trailGlow: number | null;
}

export function startWalk(level: number, rng: Rng): WalkState {
  const route = makeRoute(level, rng);
  // Drawn after the route, and only where a map is shown, so levels 1-3 keep their seeded rounds.
  const shape = planFor(level).home ? SHAPE_IDS[Math.floor(rng.next() * SHAPE_IDS.length)] : 'sweep';
  // The same holds for level 5's trails and calls: drawn last, and only there.
  let trails = TRAIL_SETS[0];
  let calls: readonly [number, number] = [0, 1];
  if (planFor(level).trails) {
    trails = makeTrails(route, rng);
    const there = Math.floor(rng.next() * TRAILS);
    const home = (there + 1 + Math.floor(rng.next() * (TRAILS - 1))) % TRAILS;
    calls = [there, home];
  }
  return {
    route,
    stop: 0,
    misses: 0,
    hints: 0,
    stopMisses: 0,
    hinted: false,
    glow: false,
    taken: Array.from({ length: route.stops.length }, () => null),
    drawn: Array.from({ length: route.stops.length }, () => null),
    shape,
    home: 0,
    legMisses: 0,
    legHinted: false,
    homeGlow: false,
    trails,
    calls,
    pick: 0,
    turned: Array.from({ length: TRAILS }, () => null),
    looking: null,
    pickHinted: false,
    trailGlow: null,
  };
}

export type Step =
  | { kind: 'go'; way: Way; arrived: boolean }
  | { kind: 'other'; took: Way; asked: Way; glow: boolean }
  | { kind: 'ignored' };

/** She taps the way in drawn `slot`. A wrong way is a miss; two misses at one stop light the asked way, once (a hint). */
export function step(s: WalkState, slot: 0 | 1): Step {
  if (s.stop >= s.route.stops.length) return { kind: 'ignored' };
  const stop = s.route.stops[s.stop];
  const which = wayInSlot(stop, slot);
  const r = choose(s.route, s.stop, which);
  if (r.kind === 'other') {
    s.misses++;
    s.stopMisses++;
    let glow = false;
    if (s.stopMisses >= 2 && !s.hinted) {
      s.hinted = true;
      s.hints++;
      s.glow = true;
      glow = true;
    }
    return { kind: 'other', took: r.took, asked: r.asked, glow };
  }
  s.taken[s.stop] = which;
  s.stop++;
  s.stopMisses = 0;
  s.hinted = false;
  s.glow = false;
  return { kind: 'go', way: waysAt(stop)[which], arrived: s.stop >= s.route.stops.length };
}

export type TileStep = Step | { kind: 'follow'; next: number };

/**
 * Level 6: she taps the way in drawn `slot` on landmark `stop`'s tile. The next landmark along the path is `step`; any other
 * tile (ahead or behind) is free, `follow`, and changes no count.
 */
export function tapTile(s: WalkState, stop: number, slot: 0 | 1): TileStep {
  if (s.stop >= s.route.stops.length || stop < 0 || stop >= s.route.stops.length) return { kind: 'ignored' };
  if (stop !== s.stop) return { kind: 'follow', next: s.stop };
  return step(s, slot);
}

export type DrawStep =
  | { kind: 'drew'; stop: number; way: Way }
  /** Level 8: a way that breaks the wish, a miss; nothing is drawn. `glow` when the other way lights up (a hint). */
  | { kind: 'wish'; stop: number; way: Way; glow: boolean }
  | { kind: 'redrew'; stop: number; way: Way }
  | { kind: 'again'; stop: number }
  | { kind: 'follow'; next: number }
  | { kind: 'ignored' };

/**
 * Level 7: she draws a way in `slot` on `stop`. The next tile records it (`drew`); a tile already drawn moves to the
 * other way (`redrew`) or replays (`again`) while all five are not yet drawn; a tile ahead returns `follow`. Never counts
 * misses or hints.
 */
export function drawWay(s: WalkState, stop: number, slot: 0 | 1): DrawStep {
  if (s.stop >= s.route.stops.length || stop < 0 || stop >= s.route.stops.length) return { kind: 'ignored' };
  if (stop > s.stop) return { kind: 'follow', next: s.stop };
  const which = wayInSlot(s.route.stops[stop], slot);
  const way = waysAt(s.route.stops[stop])[which];
  if (!keepsWish(s.route, way)) {
    s.misses++;
    // Counted at the tile tapped: a redraw's miss starts that tile's own count.
    if (stop !== s.stop) return { kind: 'wish', stop, way, glow: false };
    s.stopMisses++;
    let glow = false;
    if (s.stopMisses >= 2 && !s.hinted) {
      s.hinted = true;
      s.hints++;
      s.glow = true;
      glow = true;
    }
    return { kind: 'wish', stop, way, glow };
  }
  if (stop === s.stop) {
    s.drawn[stop] = which;
    s.stop++;
    s.stopMisses = 0;
    s.hinted = false;
    s.glow = false;
    return { kind: 'drew', stop, way };
  }
  if (s.drawn[stop] === which) return { kind: 'again', stop };
  s.drawn[stop] = which;
  return { kind: 'redrew', stop, way };
}

/** The drawn route with each stop's `asked` set to `drawn[i]` so the call lines name her drawn ways in order. */
export function drawnRoute(s: WalkState): Route {
  return {
    ...s.route,
    stops: s.route.stops.map((st, i) => ({ ...st, asked: s.drawn[i] })),
  };
}

/** Level 8: the way that keeps the wish on stop `i`, when only one does there; null where both are right. */
export function wishWay(route: Route, i: number): 0 | 1 | null {
  if (!route.wish) return null;
  const ways = waysAt(route.stops[i]);
  const keeps = ways.map((w) => keepsWish(route, w));
  return keeps[0] && keeps[1] ? null : keeps[0] ? 0 : 1;
}

/** The drawn slot that glows at the live stop: the asked way, or at level 8 the way that keeps the wish. */
export function glowSlot(s: WalkState): 0 | 1 | null {
  if (s.stop >= s.route.stops.length) return null;
  const stop = s.route.stops[s.stop];
  const which = s.route.wish ? wishWay(s.route, s.stop) : stop.asked;
  return which === null ? null : which === stop.first ? 0 : 1;
}

/** Show a hint: light the asked way (a hint, once per stop); asked again at that stop, say the request again. */
export function askHint(s: WalkState): 'glow' | 'repeat' | 'none' {
  if (s.route.wish) {
    // Level 8 before the call: light the way that keeps the wish where only one does; elsewhere either way is right.
    if (s.stop >= s.route.stops.length) return 'none';
    if (wishWay(s.route, s.stop) === null || s.hinted) return 'repeat';
    s.hinted = true;
    s.hints++;
    s.glow = true;
    return 'glow';
  }
  if (planFor(s.route.level).trails) {
    if (!onTrails(s)) return 'none';
    if (s.pickHinted) return 'repeat';
    s.pickHinted = true;
    s.hints++;
    s.trailGlow = calledTrail(s);
    return 'glow';
  }
  if (onMap(s)) {
    if (s.legHinted) return 'repeat';
    s.legHinted = true;
    s.hints++;
    s.homeGlow = true;
    return 'glow';
  }
  if (s.stop >= s.route.stops.length || s.route.stops[s.stop].asked === null) return 'none';
  if (s.hinted) return 'repeat';
  s.hinted = true;
  s.hints++;
  s.glow = true;
  return 'glow';
}

/** Start again: the first stop of the same seeded route (the walk out again at level 4; home with every mark cleared and the same trails and calls at level 5), keeping misses and hints. */
export function restart(s: WalkState) {
  s.stop = 0;
  s.stopMisses = 0;
  s.hinted = false;
  s.glow = false;
  s.taken.fill(null);
  s.drawn.fill(null);
  s.home = 0;
  s.legMisses = 0;
  s.legHinted = false;
  s.homeGlow = false;
  s.pick = 0;
  s.turned.fill(null);
  s.looking = null;
  s.pickHinted = false;
  s.trailGlow = null;
}

// ---- The way home (level 4) ---------------------------------------------------------------------------------------------

/** The walk out is done and the walk home is not: taps on the map's tiles count. */
export const onMap = (s: WalkState): boolean =>
  !!planFor(s.route.level).home && s.stop >= STOPS && s.home < STOPS;

/** The stop the walk home comes to next: the stops in the order 2, 1, 0. */
export const nextHome = (s: WalkState): number => STOPS - 1 - s.home;

export type HomeStep =
  /** The next landmark: the companion goes back past it the way it came. `home` once the last one is passed. */
  | { kind: 'back'; stop: number; way: Way; home: boolean }
  /** A landmark further along the way home: a miss. `next` is the stop that comes first; `glow` when it lights up (a hint). */
  | { kind: 'later'; next: number; glow: boolean }
  /** A landmark already passed: a wiggle, nothing counted. */
  | { kind: 'passed' }
  | { kind: 'ignored' };

/** She taps landmark `stop` on the map. A landmark that is not next is a miss; two on one leg light the next one, once (a hint). */
export function stepHome(s: WalkState, stop: number): HomeStep {
  if (!onMap(s) || stop < 0 || stop >= STOPS) return { kind: 'ignored' };
  const next = nextHome(s);
  if (stop > next) return { kind: 'passed' };
  if (stop < next) {
    s.misses++;
    s.legMisses++;
    let glow = false;
    if (s.legMisses >= 2 && !s.legHinted) {
      s.legHinted = true;
      s.hints++;
      s.homeGlow = true;
      glow = true;
    }
    return { kind: 'later', next, glow };
  }
  s.home++;
  s.legMisses = 0;
  s.legHinted = false;
  s.homeGlow = false;
  return { kind: 'back', stop, way: waysAt(s.route.stops[stop])[s.taken[stop] ?? 0], home: s.home >= STOPS };
}

// ---- Which trail? (level 5) ---------------------------------------------------------------------------------------------

export const TRAILS = 3;
/** One way index per stop. */
export type Trail = readonly [0 | 1, 0 | 1, 0 | 1];
export type TrailSet = readonly [Trail, Trail, Trail];

/**
 * Every ordered set of three trails that are pairwise different and use both ways at every landmark (two trails share one
 * way, the third takes the other), so no single landmark tells all three apart and none is the same on all three: 192 sets.
 */
export function allTrailSets(): TrailSet[] {
  // What the three trails do at one landmark: every split that is not all the same.
  const splits: (0 | 1)[][] = [
    [0, 0, 1],
    [0, 1, 0],
    [1, 0, 0],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
  ];
  const out: TrailSet[] = [];
  for (const a of splits)
    for (const b of splits)
      for (const c of splits) {
        const set = [0, 1, 2].map((t) => [a[t], b[t], c[t]] as const) as unknown as TrailSet;
        const keys = new Set(set.map((t) => t.join('')));
        if (keys.size === TRAILS) out.push(set);
      }
  return out;
}
export const TRAIL_SETS: readonly TrailSet[] = allTrailSets();

/** Three trails past the route's landmarks, drawn from the fair sets with the round's seed. */
export function makeTrails(_route: Route, rng: Rng): TrailSet {
  return TRAIL_SETS[Math.floor(rng.next() * TRAIL_SETS.length)];
}

/** A pick is open: the flags choose a trail. */
export const onTrails = (s: WalkState): boolean => !!planFor(s.route.level).trails && s.pick < 2;
/** The trail the friend is calling now. */
export const calledTrail = (s: WalkState): number => s.calls[Math.min(s.pick, 1)];
/** The trail walked to the picnic, once there: it is not a candidate for the way home. */
export const walkedThere = (s: WalkState): number | null => (s.pick >= 1 ? s.calls[0] : null);
/** The stops in the order walked: out from home, or back from the picnic. */
export const stopOrder = (pick: number): readonly number[] => (pick === 0 ? [0, 1, 2] : [2, 1, 0]);
/** A trail's ways in the order walked in this pick: what the friend's call names, and what the companion walks. */
export const trailWays = (s: WalkState, trail: number, pick = s.pick): Way[] =>
  stopOrder(pick).map((i) => waysAt(s.route.stops[i])[s.trails[trail][i]]);

export type TrailStep =
  /** The called trail: the companion walks `stops` by `ways`. `done` when that brings it home. */
  | { kind: 'go'; trail: number; stops: readonly number[]; ways: Way[]; done: boolean }
  /**
   * Another trail: a miss. It turns back at `stop`, the first one, in the order walked, where it leaves the call; `before`
   * are the stops walked first. `glow` when one trail is left and its flag lights up (a hint).
   */
  | {
      kind: 'other';
      trail: number;
      stop: number;
      before: readonly number[];
      took: Way;
      asked: Way;
      glow: boolean;
    }
  /** A trail already turned back in this pick: the reason again, nothing counted. */
  | { kind: 'reason'; trail: number; stop: number; took: Way; asked: Way }
  /** The trail walked to the picnic, on the way home: "We came that way." Nothing counted. */
  | { kind: 'came'; trail: number }
  /** A first tap on a flag: look along its trail. Nothing counted. */
  | { kind: 'look'; trail: number }
  | { kind: 'ignored' };

/** Walk `trail`. Only the called one goes; another is a miss, marked where it went wrong, and cannot be walked again. */
export function goTrail(s: WalkState, trail: number): TrailStep {
  if (!onTrails(s) || trail < 0 || trail >= TRAILS) return { kind: 'ignored' };
  if (trail === walkedThere(s)) return { kind: 'came', trail };
  const called = calledTrail(s);
  const order = stopOrder(s.pick);
  if (trail === called) {
    const ways = trailWays(s, trail);
    s.pick++;
    s.turned.fill(null);
    s.looking = null;
    s.pickHinted = false;
    s.trailGlow = null;
    return { kind: 'go', trail, stops: order, ways, done: s.pick >= 2 };
  }
  const stop = order.find((i) => s.trails[trail][i] !== s.trails[called][i])!;
  const ways = waysAt(s.route.stops[stop]);
  const took = ways[s.trails[trail][stop]];
  const asked = ways[s.trails[called][stop]];
  if (s.turned[trail] !== null) return { kind: 'reason', trail, stop, took, asked };
  s.misses++;
  s.turned[trail] = stop;
  // Its flag looks again on the next tap; a second tap then repeats the reason.
  s.looking = null;
  const left = [0, 1, 2].filter((t) => t !== walkedThere(s) && s.turned[t] === null);
  let glow = false;
  if (left.length === 1 && !s.pickHinted) {
    s.pickHinted = true;
    s.hints++;
    s.trailGlow = called;
    glow = true;
  }
  return { kind: 'other', trail, stop, before: order.slice(0, order.indexOf(stop)), took, asked, glow };
}

/** She taps a flag: the first tap looks along its trail (free), a second tap on the same flag walks it. */
export function tapFlag(s: WalkState, trail: number): TrailStep {
  if (!onTrails(s) || trail < 0 || trail >= TRAILS) return { kind: 'ignored' };
  if (s.looking === trail) return goTrail(s, trail);
  s.looking = trail;
  return trail === walkedThere(s) ? { kind: 'came', trail } : { kind: 'look', trail };
}

/** What a capable walker taps: the asked slot, else alternating sides so the demonstration shows both are fine. */
export function botSlot(s: WalkState): 0 | 1 {
  const stop = s.route.stops[s.stop];
  return askedSlot(stop) ?? ((s.stop % 2) as 0 | 1);
}

// ---- Layout -----------------------------------------------------------------------------------------------------------

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StopLayout {
  zones: readonly [Rect, Rect];
  /** The friend's picture at levels 2-3, else null. */
  badge: Rect | null;
  /** Where the companion stands at the start of a stop (its feet). */
  stand: { x: number; y: number };
  trail: Rect;
}

const BADGE = 140;

// ---- The map (level 4) --------------------------------------------------------------------------------------------------

export interface Pt {
  x: number;
  y: number;
}
export type MapShape = 'sweep' | 'zigzag' | 'hook';
export const SHAPE_IDS: readonly MapShape[] = ['sweep', 'zigzag', 'hook'];

/**
 * Each shape is five points in a unit square, drawn wide: home, the three landmarks in route order, the picnic. An upright
 * view swaps the axes. `sweep` waves from one side to the other; `zigzag` climbs in three turns; `hook` goes out along
 * one edge and comes back along the other, so the picnic sits beside the walk's first landmark and only following the
 * path finds the order home.
 */
export const MAP_SHAPES: Record<MapShape, readonly Pt[]> = {
  sweep: [
    { x: 0, y: 0.6 },
    { x: 0.22, y: 0.05 },
    { x: 0.5, y: 0.95 },
    { x: 0.78, y: 0.05 },
    { x: 1, y: 0.6 },
  ],
  zigzag: [
    { x: 0, y: 1 },
    { x: 0.5, y: 1 },
    { x: 0.1, y: 0.42 },
    { x: 0.62, y: 0.3 },
    { x: 1, y: 0 },
  ],
  hook: [
    { x: 0, y: 1 },
    { x: 0.42, y: 1 },
    { x: 1, y: 0.55 },
    { x: 0.85, y: 0 },
    { x: 0.42, y: 0.42 },
  ],
};

/** A phone held upright: much taller than wide (a tablet turned upright, 3:4, keeps the swapped sideways map). */
const isTall = (view: View): boolean => view.h >= view.w * 1.4;

/**
 * Level 4's shapes on a phone held upright, x across and y down the screen: the landmarks keep to two columns (two 260-wide
 * tiles and a gap fill the 768 width), the door and the picnic sit between them, and the left column stays between the
 * Home button and the guide. `sweep` goes down the screen from side to side, `zigzag` climbs it, and `hook` goes down the
 * left and back up the right, to a picnic beside the first landmark.
 */
export const UPRIGHT_SHAPES: Record<MapShape, readonly Pt[]> = {
  sweep: [
    { x: 0.6, y: 0 },
    { x: 0, y: 0.25 },
    { x: 1, y: 0.5 },
    { x: 0, y: 0.75 },
    { x: 0.7, y: 1 },
  ],
  zigzag: [
    { x: 0.95, y: 1 },
    { x: 0, y: 0.75 },
    { x: 1, y: 0.5 },
    { x: 0, y: 0.25 },
    { x: 0.95, y: 0 },
  ],
  hook: [
    { x: 0.4, y: 0 },
    { x: 0, y: 0.25 },
    { x: 0, y: 0.75 },
    { x: 1, y: 0.85 },
    { x: 0.615, y: 0.25 },
  ],
};

/**
 * Level 6's longer map, seven points each (door, the five landmarks in route order, picnic). `LONG_WIDE` sits in a box from
 * x 140 to the view's width less 144 and y 150 to its height less 150 (a tablet held upright swaps the axes, as levels 4-5
 * do); `LONG_TALL`, on a phone held upright (x 140 to the width less 140, y 205 to the height less 280), zigzags down the screen below Home and help and keeps the fifth tile above the guide.
 */
export const LONG_WIDE: readonly Pt[] = [
  { x: 0.16, y: 0 },
  { x: 0, y: 0.385 },
  { x: 0.392, y: 0.385 },
  { x: 0.784, y: 0.385 },
  { x: 1, y: 1 },
  { x: 0.57, y: 1 },
  { x: 0.23, y: 1 },
];
export const LONG_TALL: readonly Pt[] = [
  { x: 0.5, y: 0 },
  { x: 0, y: 0.15 },
  { x: 1, y: 0.36 },
  { x: 0, y: 0.57 },
  { x: 1, y: 0.78 },
  { x: 0, y: 1 },
  { x: 0.9, y: 1.12 },
];

export const TILE = { w: 260, h: 200 };
/** A trail's flag at level 5. */
export const FLAG = { w: 140, h: 120, gap: 50 };
/** The walker's tap area on the map, a square of this side around its body. */
export const MAP_WALKER = 120;

export interface MapLayout {
  /** Home, the three landmarks in route order, the picnic: the dotted path joins them. */
  path: readonly Pt[];
  tiles: readonly Rect[];
  /** The room the home door and the picnic (blanket and friend) take. */
  home: Rect;
  picnic: Rect;
  /** Level 5: one flag per trail, the only way to choose one; empty elsewhere. */
  flags: readonly Rect[];
  /** Level 5: the friend's picture, which speaks the call; null elsewhere. */
  badge: Rect | null;
}

/** The whole path on one screen. Tiles are tap targets at level 4; the guide's corner and the home button stay clear. */
export function mapLayout(view: View, level: number, shape: MapShape): MapLayout {
  const upright = view.h > view.w;
  const trails = !!planFor(level).trails;
  // The left margin clears the guide (bottom-left) and the home button (top-left) for every shape.
  let x0 = 300;
  let x1 = view.w - 150;
  let y0 = 160;
  let y1 = view.h - 140;
  const n = stopsFor(level);
  if (planFor(level).long) {
    x0 = 140;
    x1 = view.w - 144;
    y0 = 150;
    y1 = view.h - 150;
  } else if (trails && upright) {
    // The sweep runs down the screen: tiles against both sides, the row of flags under the picnic.
    const dx = (view.w - 280) / 0.9;
    x0 = 140 - 0.05 * dx;
    x1 = x0 + dx;
    y0 = 90;
    y1 = view.h - 200;
  } else if (trails) {
    // The sweep runs across: the badge keeps the top-right corner and the row of flags the bottom edge.
    x0 = 130;
    x1 = view.w - 144;
    y0 = 98;
    y1 = view.h - 238;
  }
  const long = !!planFor(level).long;
  const path =
    long && isTall(view)
      ? LONG_TALL.map((p) => ({ x: 140 + p.x * (view.w - 280), y: 205 + p.y * (view.h - 485) }))
      : isTall(view) && !trails && !long
        ? UPRIGHT_SHAPES[shape].map((p) => ({ x: 140 + p.x * (view.w - 280), y: 95 + p.y * (view.h - 160) }))
        : (long ? LONG_WIDE : MAP_SHAPES[shape]).map((p) => {
            const u = upright ? p.y : p.x;
            const v = upright ? p.x : p.y;
            return { x: x0 + u * (x1 - x0), y: y0 + v * (y1 - y0) };
          });
  const tiles = path.slice(1, 1 + n).map((p) => ({ x: p.x - TILE.w / 2, y: p.y - TILE.h / 2, ...TILE }));
  const h = path[0];
  const p = path[n + 1];
  // The flags sit in a row along the bottom, right of the guide's corner.
  const row = TRAILS * FLAG.w + (TRAILS - 1) * FLAG.gap;
  const fx = 180 + (view.w - 200 - row) / 2;
  return {
    path,
    tiles,
    home: { x: h.x - 60, y: h.y - 70, w: 120, h: 130 },
    picnic: { x: p.x - 140, y: p.y - 95, w: 250, h: 130 },
    flags: trails
      ? Array.from({ length: TRAILS }, (_, i) => ({
          x: fx + i * (FLAG.w + FLAG.gap),
          y: view.h - 20 - FLAG.h,
          w: FLAG.w,
          h: FLAG.h,
        }))
      : [],
    badge: trails || long ? { x: view.w - 20 - BADGE, y: 80, w: BADGE, h: BADGE } : null,
  };
}

/** Where a way's picture is centred across its tile: the drawn slot 0 on the left, 1 on the right. */
export const laneX = (tile: Rect, slot: 0 | 1): number =>
  tile.x + tile.w / 2 + (slot === 0 ? -1 : 1) * (tile.w / 4 - 2);

/** Where the companion's feet are on the map: `-1` at home, a stop's landmark, or past the last landmark at the picnic. */
export function mapSpot(l: MapLayout, at: number): Pt {
  if (at < 0) return { x: l.path[0].x, y: l.path[0].y + 50 };
  if (at >= l.tiles.length) return { x: l.picnic.x + 65, y: l.picnic.y + 105 };
  const t = l.tiles[at];
  return { x: t.x + t.w / 2, y: t.y + t.h - 10 };
}

/** The walker's tap area when its feet are at `feet` (its body is above them). */
export const walkerArea = (feet: Pt): Rect => ({
  x: feet.x - MAP_WALKER / 2,
  y: feet.y - 45 - MAP_WALKER / 2,
  w: MAP_WALKER,
  h: MAP_WALKER,
});

/**
 * How large the companion is drawn on the map: 0.35 sideways; a little larger on a phone held upright, where the map has the room and
 * its body would otherwise be just under 100 units across.
 */
export const mapWalkerScale = (view: View): number => (isTall(view) ? 0.42 : 0.35);

/** The walker's tap area at a stop is a circle around its body, at most this far across for any companion. */
export const STAND_WALKER = 200;
/** The room the walker's tap area takes when it stands at a stop with its feet at `stand`: an outer bound. */
export const standArea = (stand: Pt): Rect => ({
  x: stand.x - STAND_WALKER / 2,
  y: stand.y - 50 - STAND_WALKER / 2,
  w: STAND_WALKER,
  h: STAND_WALKER,
});

/** Every rectangle for one stop. Nothing is under 100; the guide's corner (bottom-left) and the home button stay clear. */
export function stopLayout(view: View, level: number): StopLayout {
  const landscape = view.w >= view.h;
  const calls = planFor(level).calls;
  const trail: Rect = { x: 170, y: 22, w: Math.max(200, view.w - 340 - (calls ? BADGE : 0)), h: 40 };
  const badge: Rect | null = calls ? { x: view.w - 20 - BADGE, y: 80, w: BADGE, h: BADGE } : null;
  let zones: readonly [Rect, Rect];
  let stand: { x: number; y: number };
  if (landscape) {
    const w = 320;
    const h = 300;
    const gap = 60;
    const x0 = (view.w - 2 * w - gap) / 2;
    const y = 130;
    zones = [
      { x: x0, y, w, h },
      { x: x0 + w + gap, y, w, h },
    ];
    stand = { x: view.w / 2, y: view.h - 50 };
  } else {
    const w = 340;
    const h = 250;
    const gap = 50;
    const x = (view.w - w) / 2;
    zones = [
      { x, y: 150, w, h },
      { x, y: 150 + h + gap, w, h },
    ];
    stand = { x: view.w / 2, y: view.h - 80 };
  }
  return { zones, badge, stand, trail };
}

// ---- Words for grown-ups ----------------------------------------------------------------------------------------------

export function describeWalk(level: number): string {
  return level <= 1
    ? 'Pick either way past each landmark'
    : level === 2
      ? 'Take the way the friend calls at each landmark'
      : level === 3
        ? 'Follow two of the friend’s calls in order, then a third'
        : level === 4
          ? 'Walk to the picnic, then lead the way home on the map'
          : level === 5
            ? 'Pick the drawn trail the friend describes, there and back'
            : level === 6
              ? 'Follow the friend’s calls along a longer map, five places in two parts'
              : level === 7
                ? 'Draw a trail past five places; the friend calls it back'
                : 'Draw a trail past five places that keeps the friend’s wish';
}
