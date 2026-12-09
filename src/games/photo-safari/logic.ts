import { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Photo Safari, after Pokémon Snap: animals around the island are busy doing things in
 * different places. Tap one to take its photo. Requests grow from naming the animal to
 * what it's doing ("jumping") and where it is ("under the tree"), for verbs and positions.
 */
export type SafariMode =
  | 'snap'
  | 'who'
  | 'doing'
  | 'where'
  | 'both'
  | 'not'
  | 'clues'
  | 'tell'
  | 'act'
  | 'changed'
  | 'true'
  | 'mystery'
  | 'field'
  | 'night'
  | 'garden'
  | 'frame'
  | 'pasted';
export type Animal = 'cat' | 'dog' | 'bunny' | 'pig' | 'duck' | 'bear';
export type Action = 'jumping' | 'sleeping' | 'eating' | 'dancing' | 'waving' | 'swimming';
export type Spot = 'tree' | 'bush' | 'rock' | 'pond';

export interface SafariPlan {
  mode: SafariMode;
  tell?: 'which' | 'both';
  /** Level 15: questions differ in how many friends they send away, and the pet notes a better one. */
  best?: boolean;
  /** Level 13, lap's opening: one big friend in the middle of the meadow, and a touch anywhere takes its photo. */
  big?: boolean;
  photos: number;
  /** Animals on screen per request. */
  animals: number;
  name: string;
}

export const PLANS: SafariPlan[] = [
  { mode: 'snap', photos: 6, animals: 3, name: 'Tap any animal to take its photo' },
  { mode: 'who', photos: 4, animals: 3, name: 'Photograph the animal named: "the pig"' },
  { mode: 'doing', photos: 4, animals: 3, name: 'Action words: "the bunny jumping"' },
  { mode: 'where', photos: 4, animals: 3, name: 'Place words: "the duck under the tree"' },
  { mode: 'both', photos: 4, animals: 3, name: 'Both: "the cat sleeping behind the bush"' },
  { mode: 'not', photos: 4, animals: 3, name: 'Not: "the animal that is not sleeping"' },
  {
    mode: 'clues',
    photos: 4,
    animals: 4,
    name: 'Two clues, no name: combine what an animal is doing and where it is',
  },
];

/** Level 13, lap's opening before levels 1 and 2: one big friend at a time; toddler still starts at 1. */
export const BIG_LEVEL = 13;
export const BIG_PLAN: SafariPlan = {
  mode: 'snap',
  big: true,
  photos: 6,
  animals: 1,
  name: 'One big friend: a touch anywhere takes its photo, and the next friend walks in (6 photos)',
};

/** Mystery Friend (SL5): she asks the picture questions; the visiting friend knows the secret. School only. */
export const MYSTERY_LEVEL = 14;
export const BEST_LEVEL = 15;
export const MYSTERY_PLAN: SafariPlan = {
  mode: 'mystery',
  photos: 4,
  animals: 4,
  name: "Mystery friend: tap a picture question, and the friends who don't fit step away",
};
export const BEST_PLAN: SafariPlan = {
  mode: 'mystery',
  best: true,
  photos: 4,
  animals: 6,
  name: 'Best question: which picture question sends the most friends away?',
};

/** Level 18, Night Safari (docs/definitions/night-safari.md): level 2's ask-and-snap with sky things for content. */
export const NIGHT_LEVEL = 18;
export const NIGHT_PLAN: SafariPlan = {
  mode: 'night',
  photos: 4,
  animals: 3,
  name: 'Night Safari: photograph the Moon, the cloud, the star, then the brightest light',
};

/** Level 21, Night Garden (docs/definitions/night-garden.md): level 18's night meadow with night friends for its cast. */
export const GARDEN_LEVEL = 21;
export const GARDEN_PLAN: SafariPlan = {
  mode: 'garden',
  photos: 4,
  animals: 3,
  name: 'Night Garden: photograph the owl, the bat and the fireflies, then the friend who is asleep',
};

export const FRAME_LEVEL = 19;
const FRAME_PLAN: SafariPlan = {
  mode: 'frame',
  photos: 4,
  animals: 3,
  name: "Outside the frame: open the friend's photo to see all of it, then thumbs up or down: is what they said still true?",
};

/** Level 20, Pasted in (docs/definitions/pasted-in.md): two photos of one moment, one with a cutout stuck on. */
export const PASTED_LEVEL = 20;
export const PASTED_PLAN: SafariPlan = {
  mode: 'pasted',
  photos: 4,
  animals: 2,
  name: 'Pasted in: compare two photos of the same moment and tap what was stuck onto one',
};

export const LEVELS: BandLevels = {
  lap: { min: 1, max: NIGHT_LEVEL, order: [BIG_LEVEL, 1, 2, NIGHT_LEVEL] },
  // "Who is sleeping?" (12) is the toddler step after naming; younger players never hear a false claim (9 is school only).
  // Night Garden (21) follows Night Safari; lap stays out, since its asleep round is a checked answer.
  toddler: { min: 1, max: GARDEN_LEVEL, order: [1, 2, 12, NIGHT_LEVEL, GARDEN_LEVEL] },
  preschool: { min: 2, max: GARDEN_LEVEL, order: [2, 3, 4, NIGHT_LEVEL, GARDEN_LEVEL] },
  prek: { min: 3, max: GARDEN_LEVEL, order: [3, 4, 5, NIGHT_LEVEL, GARDEN_LEVEL] },
  school: {
    min: 4,
    max: PASTED_LEVEL,
    order: [4, 5, 6, 7, 8, 9, 10, 11, MYSTERY_LEVEL, BEST_LEVEL, 16, 17, FRAME_LEVEL, PASTED_LEVEL],
  },
};

export const TELL_WHICH_LEVEL = 10;
export const TELL_BOTH_LEVEL = 11;
export const TELL_WHICH_PLAN: SafariPlan = {
  mode: 'tell',
  tell: 'which',
  photos: 4,
  animals: 3,
  name: 'Tell me which: tap the one picture word only the sparkly animal has, then Tell',
};
export const TELL_BOTH_PLAN: SafariPlan = {
  mode: 'tell',
  tell: 'both',
  photos: 4,
  animals: 4,
  name: 'Tell me both: every picture word fits two, so tell a doing word and a place word together',
};
export const CHANGED_LEVEL = 8;
export const TRUE_LEVEL = 9;
/** The toddler entry: appended above the ladder, played between 2 and 3 in the toddler order. */
export const WHO_DOING_LEVEL = 12;
export const CHANGED_PLAN: SafariPlan = {
  mode: 'changed',
  photos: 4,
  animals: 3,
  name: 'What changed? Photograph the meadow, then find the friend doing something new or in a new place',
};
export const TRUE_PLAN: SafariPlan = {
  mode: 'true',
  photos: 4,
  animals: 3,
  name: 'Is it true? Photograph the animal named, then thumbs up or down: does the photo show what was said?',
};
export const WHO_DOING_PLAN: SafariPlan = {
  mode: 'act',
  photos: 4,
  animals: 3,
  name: 'Doing words only: "Who is sleeping?"',
};
const PLANS_BY_ID: Record<number, SafariPlan> = {
  ...Object.fromEntries(PLANS.map((p, i) => [i + 1, p])),
  [CHANGED_LEVEL]: CHANGED_PLAN,
  [TRUE_LEVEL]: TRUE_PLAN,
  10: TELL_WHICH_PLAN,
  11: TELL_BOTH_PLAN,
  [WHO_DOING_LEVEL]: WHO_DOING_PLAN,
  [BIG_LEVEL]: BIG_PLAN,
  [MYSTERY_LEVEL]: MYSTERY_PLAN,
  [BEST_LEVEL]: BEST_PLAN,
  [NIGHT_LEVEL]: NIGHT_PLAN,
  [GARDEN_LEVEL]: GARDEN_PLAN,
  [FRAME_LEVEL]: FRAME_PLAN,
  [PASTED_LEVEL]: PASTED_PLAN,
  [16]: {
    mode: 'field',
    photos: 1,
    animals: 2,
    name: 'Field notes: find the photo that tells two ideas apart',
  },
  [17]: {
    mode: 'field',
    photos: 1,
    animals: 2,
    name: "Field notes: sometimes every photo still can't tell",
  },
};
export const planFor = (level: number) =>
  PLANS_BY_ID[level] ?? PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

export const ANIMALS: Animal[] = ['cat', 'dog', 'bunny', 'pig', 'duck', 'bear'];
export const ACTIONS: Action[] = ['jumping', 'sleeping', 'eating', 'dancing', 'waving', 'swimming'];
/** A swimming animal must have water; other actions work at every spot. */
export const actionsAt = (spot: Spot): Action[] => ACTIONS.filter((a) => a !== 'swimming' || spot === 'pond');
export const SPOTS: Spot[] = ['tree', 'bush', 'rock', 'pond'];
export const PLACE_WORDS: Record<Spot, string> = {
  tree: 'under the tree',
  bush: 'behind the bush',
  rock: 'on the rock',
  pond: 'in the pond',
};

export interface Sighting {
  animal: Animal;
  action: Action;
  spot: Spot;
}

export interface Scene {
  sightings: Sighting[];
  /** Which sighting is asked for (-1 for free snapping). */
  target: number;
  /** 'not' levels: what every other animal is doing. */
  notAction?: Action;
  /** 'changed' levels: the meadow as photographed, and the one thing that then changed. */
  before?: Sighting[];
  change?: 'action' | 'spot';
  /** 'true' levels: what the pet says about the target, and whether the photo will bear it out. */
  claim?: Sighting;
  truthy?: boolean;
}

/** Actions a toddler can see at a glance, none tied to one place. */
export const TODDLER_ACTIONS: Action[] = ['sleeping', 'eating', 'jumping', 'dancing'];
/**
 * A big round's friends, one per photo, all different: each does something a toddler sees at a glance and none needs the
 * pond, since the big meadow draws no places.
 */
export function bigFriends(rng: Rng, photos = BIG_PLAN.photos): Sighting[] {
  const animals = rng.shuffle([...ANIMALS]);
  return Array.from({ length: photos }, (_, i) => ({
    animal: animals[i % animals.length],
    action: rng.pick(TODDLER_ACTIONS),
    spot: 'rock' as Spot,
  }));
}
/** Level 9 rounds: exactly two true claims and two false ones, in a seeded order. */
export const claimTruths = (rng: Rng): boolean[] => rng.shuffle([true, true, false, false]);

/** What a request talks about at each level. */
const keys = (mode: SafariMode): (keyof Sighting)[] =>
  mode === 'act'
    ? ['action']
    : mode === 'true'
      ? ['animal']
      : mode === 'clues'
        ? ['action', 'spot']
        : mode === 'who'
          ? ['animal']
          : mode === 'not'
            ? ['action']
            : mode === 'doing'
              ? ['animal', 'action']
              : mode === 'where'
                ? ['animal', 'spot']
                : mode === 'both'
                  ? ['animal', 'action', 'spot']
                  : [];

/** Does a sighting match the target on everything the request mentions? */
export function matches(mode: SafariMode, s: Sighting, target: Sighting): boolean {
  return keys(mode).every((k) => s[k] === target[k]);
}

/**
 * One scene with exactly one match. Both-clue modes share places so that neither
 * the action nor the place alone identifies the target; other modes use distinct spots.
 */
export function makeScene(plan: SafariPlan, rng: Rng, round = 0, truthy = true): Scene {
  if (plan.mode === 'mystery') return makeMysteryScene(plan, rng);
  // Field notes (16, 17) are authored cases with no friends to pick between: see FIELD_CASES.
  if (plan.mode === 'field') return { sightings: [], target: -1 };
  // One big friend and nothing to choose between: any touch photographs it.
  if (plan.big) return { sightings: [bigFriends(rng, round + 1)[round]], target: -1 };
  if (plan.mode === 'act') {
    // Three different friends in three places, each doing something different: the doing word alone decides.
    const spots = rng.shuffle([...SPOTS]).slice(0, 3);
    const animals = rng.shuffle([...ANIMALS]);
    const actions = rng.shuffle([...TODDLER_ACTIONS]);
    const sightings = spots.map((spot, i): Sighting => ({ animal: animals[i], action: actions[i], spot }));
    const order = rng.shuffle([0, 1, 2]);
    return { sightings: order.map((i) => sightings[i]), target: order.indexOf(0) };
  }
  if (plan.mode === 'changed') return changeScene(meadow(rng), round < 2 ? 'action' : 'spot', rng);
  if (plan.mode === 'true') {
    const sightings = meadow(rng);
    const target = rng.int(0, sightings.length - 1);
    return {
      sightings,
      target,
      claim: truthy ? { ...sightings[target] } : falseClaim(sightings[target], rng),
      truthy,
    };
  }
  if (plan.mode === 'both') {
    const [spot, otherSpot] = rng.shuffle([...SPOTS]);
    // Each action must occur at two distinct places, so pond-only swimming cannot be a clue.
    const [action, otherAction] = rng.shuffle(actionsAt('tree'));
    const animal = rng.pick(ANIMALS);
    // Name alone and either name + action or name + place leave multiple matches.
    const sightings: Sighting[] = [
      { animal, action, spot },
      { animal, action: otherAction, spot },
      { animal, action, spot: otherSpot },
    ];
    const order = rng.shuffle([0, 1, 2]);
    return { sightings: order.map((i) => sightings[i]), target: order.indexOf(0) };
  }
  if (plan.mode === 'clues' || plan.mode === 'tell') {
    const [spot, otherSpot] = rng.shuffle([...SPOTS]);
    // Each action must occur at two distinct places, so pond-only swimming cannot be a clue.
    const [action, otherAction] = rng.shuffle(actionsAt('tree'));
    const animals = rng.shuffle([...ANIMALS]);
    // Neither clue suffices: one action-only, one place-only and one neither witness.
    const sightings: Sighting[] = [
      { animal: animals[0], action, spot },
      { animal: animals[1], action: otherAction, spot },
      { animal: animals[2], action, spot: otherSpot },
      { animal: animals[3], action: otherAction, spot: otherSpot },
    ];
    if (plan.tell === 'which') sightings.splice(rng.chance(0.5) ? 1 : 2, 1);
    const order = rng.shuffle(sightings.map((_, i) => i));
    return { sightings: order.map((i) => sightings[i]), target: order.indexOf(0) };
  }
  for (let tries = 0; tries < 200; tries++) {
    const spots = rng.shuffle([...SPOTS]).slice(0, plan.animals);
    const target: Sighting = {
      animal: rng.pick(ANIMALS),
      action: rng.pick(actionsAt(spots[0])),
      spot: spots[0],
    };
    const sightings: Sighting[] = [target];
    for (const spot of spots.slice(1)) {
      let s: Sighting;
      switch (plan.mode) {
        case 'doing':
          s = {
            animal: rng.chance(0.7) ? target.animal : rng.pick(ANIMALS),
            action: rng.pick(actionsAt(spot).filter((a) => a !== target.action)),
            spot,
          };
          break;
        case 'where':
          s = { animal: target.animal, action: rng.pick(actionsAt(spot)), spot };
          break;
        case 'not':
          // Everyone else is doing the same thing; only the target is doing something different.
          // Distractors share an action across distinct spots, including dry land.
          s = {
            animal: rng.pick(ANIMALS),
            action: rng.pick(actionsAt('tree').filter((a) => a !== target.action)),
            spot,
          };
          if (sightings.length > 1) s.action = sightings[1].action;
          break;
        default:
          s = {
            animal: rng.pick(ANIMALS.filter((a) => !sightings.some((x) => x.animal === a))),
            action: rng.pick(actionsAt(spot)),
            spot,
          };
      }
      sightings.push(s);
    }
    const order = rng.shuffle(sightings.map((_, i) => i));
    const shuffled = order.map((i) => sightings[i]);
    const t = order.indexOf(0);
    if (plan.mode === 'snap') return { sightings: shuffled, target: -1 };
    if (shuffled.filter((s) => matches(plan.mode, s, shuffled[t])).length === 1) {
      return {
        sightings: shuffled,
        target: t,
        notAction: plan.mode === 'not' ? sightings[1].action : undefined,
      };
    }
  }
  throw new Error('No scene');
}

/** Three different animals in three of the four places, each doing something that suits its place. */
function meadow(rng: Rng): Sighting[] {
  const spots = rng.shuffle([...SPOTS]).slice(0, 3);
  const animals = rng.shuffle([...ANIMALS]);
  return spots.map((spot, i) => ({ animal: animals[i], action: rng.pick(actionsAt(spot)), spot }));
}

/** One friend changes exactly one thing: what it is doing, or (in later rounds) moving to the empty place. */
export function changeScene(before: Sighting[], change: 'action' | 'spot', rng: Rng): Scene {
  const free = SPOTS.find((s) => !before.some((b) => b.spot === s))!;
  // A swimmer cannot climb out to dry land still swimming; those rounds change an action instead.
  const movable = before.flatMap((b, i) => (actionsAt(free).includes(b.action) ? [i] : []));
  const kind = change === 'spot' && movable.length ? 'spot' : 'action';
  const target = kind === 'spot' ? rng.pick(movable) : rng.int(0, before.length - 1);
  const was = before[target];
  const now: Sighting =
    kind === 'spot'
      ? { ...was, spot: free }
      : { ...was, action: rng.pick(actionsAt(was.spot).filter((a) => a !== was.action)) };
  return { sightings: before.map((b, i) => (i === target ? now : { ...b })), target, before, change: kind };
}

/** The same animal, wrong by one thing, and still a sensible sentence (nobody swims on a rock). */
function falseClaim(s: Sighting, rng: Rng): Sighting {
  const otherSpots = SPOTS.filter((p) => p !== s.spot && actionsAt(p).includes(s.action));
  if (otherSpots.length && rng.chance(0.5)) return { ...s, spot: rng.pick(otherSpots) };
  return { ...s, action: rng.pick(actionsAt(s.spot).filter((a) => a !== s.action)) };
}

/** "the duck is sleeping in the pond": a claim, or what a photo really shows. */
export const sentence = (s: Sighting): string => `the ${s.animal} is ${s.action} ${PLACE_WORDS[s.spot]}`;

/** A wrong pick on What changed?: that friend is just as it was in the photo. */
export function stillLine(scene: Scene, i: number): string {
  const s = scene.sightings[i];
  return `the ${s.animal} is still ${scene.change === 'spot' ? PLACE_WORDS[s.spot] : s.action}`;
}

/** What changed, told after the right pick. */
export function changeLine(scene: Scene): string {
  const was = scene.before![scene.target];
  const now = scene.sightings[scene.target];
  return scene.change === 'spot'
    ? `the ${now.animal} was ${PLACE_WORDS[was.spot]}, and now it is ${PLACE_WORDS[now.spot]}`
    : `the ${now.animal} was ${was.action}, and now it is ${now.action}`;
}

/** "the bunny jumping behind the bush", for the voice. */
export function describe(mode: SafariMode, s: Sighting): string {
  const parts = [mode === 'clues' ? 'the animal' : `the ${s.animal}`];
  if (
    mode === 'clues' ||
    mode === 'doing' ||
    mode === 'both' ||
    mode === 'snap' ||
    mode === 'not' ||
    mode === 'act' ||
    mode === 'true'
  )
    parts.push(s.action);
  if (mode === 'clues' || mode === 'where' || mode === 'both' || mode === 'true')
    parts.push(PLACE_WORDS[s.spot]);
  return parts.join(' ');
}

/** What the voice asks for: the target's description, or on 'not' levels the thing it isn't doing. */
export function request(mode: SafariMode, scene: Scene): string {
  if (mode === 'not') return `the animal that is not ${scene.notAction}`;
  if (mode === 'act') return scene.sightings[scene.target].action;
  if (mode === 'true') return sentence(scene.claim!);
  return describe(mode, scene.sightings[scene.target]);
}

/** Which animal a capable child photographs next: the one asked for, or in free snapping each in turn. Always a right one. */
export const animalToTap = (scene: Scene, photos: number): number =>
  scene.target >= 0 ? scene.target : photos % scene.sightings.length;

export interface SafariPoint {
  x: number;
  y: number;
}
const SPOT_X: Record<Spot, number> = { tree: 0.24, bush: 0.45, rock: 0.66, pond: 0.86 };
/** Level 15's three shared places, two friends each. */
export const THREE_PLACE_X = [0.18, 0.5, 0.82];
/** How far apart two friends sharing a place stand: 80 either side, or 60 when three places share the meadow. */
export const peerOffset = (sightings: Sighting[]): number =>
  new Set(sightings.map((s) => s.spot)).size === 3 && sightings.length === 6 ? 60 : 80;

/** Shared places get two broad, separated stages; the earlier single-place layout stays intact. */
export function spotPosition(
  spot: Spot,
  sightings: Sighting[],
  w: number,
  h: number,
  ground = h * 0.78,
): SafariPoint {
  const shared = new Set(sightings.map((s) => s.spot)).size < sightings.length;
  const occupied = SPOTS.filter((s) => sightings.some((a) => a.spot === s));
  const x = shared
    ? occupied.length === 3
      ? THREE_PLACE_X[occupied.indexOf(spot)]
      : occupied.indexOf(spot) === 0
        ? 0.3
        : 0.76
    : SPOT_X[spot];
  return { x: w * x, y: ground + (spot === 'rock' ? -56 : spot === 'pond' ? 26 : 0) };
}

export function sightingPositions(
  sightings: Sighting[],
  w: number,
  h: number,
  ground = h * 0.78,
): SafariPoint[] {
  return sightings.map((s, i) => {
    const at = spotPosition(s.spot, sightings, w, h, ground);
    const peers = sightings.flatMap((other, j) => (other.spot === s.spot ? [j] : []));
    const off = peerOffset(sightings);
    return { x: at.x + (peers.length > 1 ? (peers.indexOf(i) === 0 ? -off : off) : 0), y: at.y };
  });
}

/** Nearest body centre wins overlapping forgiving circles, independently of draw order. */
export function nearestSighting(positions: SafariPoint[], point: SafariPoint): number {
  let nearest = -1;
  let distance = 95;
  positions.forEach((p, i) => {
    const d = Math.hypot(p.x - point.x, p.y - 60 - point.y);
    if (d < distance) {
      nearest = i;
      distance = d;
    }
  });
  return nearest;
}

/** Descriptions contain at most one doing word and one place word. */
export type Chip = { kind: 'action'; value: Action } | { kind: 'spot'; value: Spot };
export const sameChip = (a: Chip, b: Chip): boolean => a.kind === b.kind && a.value === b.value;
export function chipsFor(scene: Scene, rng: Rng): Chip[] {
  return rng.shuffle([
    ...[...new Set(scene.sightings.map((s) => s.action))].map((value): Chip => ({ kind: 'action', value })),
    ...[...new Set(scene.sightings.map((s) => s.spot))].map((value): Chip => ({ kind: 'spot', value })),
  ]);
}
export function fits(chips: Chip[], sightings: Sighting[]): number[] {
  return sightings.flatMap((s, i) => (chips.every((c) => s[c.kind] === c.value) ? [i] : []));
}
export function toggleChip(chosen: Chip[], chip: Chip): Chip[] {
  const rest = chosen.filter((c) => c.kind !== chip.kind);
  return chosen.some((c) => sameChip(c, chip)) ? rest : [...rest, chip];
}
export type TellResult = 'empty' | 'right' | 'too-little' | 'other' | 'other-many' | 'nobody';
export function judgeTell(chips: Chip[], scene: Scene): { result: TellResult; fits: number[] } {
  const found = fits(chips, scene.sightings);
  const result: TellResult = !chips.length
    ? 'empty'
    : !found.length
      ? 'nobody'
      : found.includes(scene.target)
        ? found.length === 1
          ? 'right'
          : 'too-little'
        : found.length === 1
          ? 'other'
          : 'other-many';
  return { result, fits: found };
}
export function fewestChips(scene: Scene): Chip[] {
  const t = scene.sightings[scene.target];
  const both: Chip[] = [
    { kind: 'action', value: t.action },
    { kind: 'spot', value: t.spot },
  ];
  return both.find((c) => fits([c], scene.sightings).length === 1)
    ? [both.find((c) => fits([c], scene.sightings).length === 1)!]
    : both;
}
/** Remove contradictions before offering solver chips, so accepting help always works. */
export function tellHint(chosen: Chip[], scene: Scene): { chosen: Chip[]; glow: Chip[] } {
  const kept = chosen.filter((c) => fits([c], scene.sightings).includes(scene.target));
  return { chosen: kept, glow: fewestChips(scene).filter((c) => !kept.some((k) => sameChip(k, c))) };
}
export function chipPhrase(chips: Chip[]): string {
  const action = chips.find((c) => c.kind === 'action');
  const spot = chips.find((c) => c.kind === 'spot');
  return [action?.value, spot?.kind === 'spot' ? PLACE_WORDS[spot.value] : undefined]
    .filter(Boolean)
    .join(' ');
}

/* Mystery Friend (levels 14–15): she chooses the question, the friend answers yes or no about its secret. */

/** Every doing word × place pair dealt to exactly one friend, so doing and place questions alone single out anyone. */
export function makeMysteryScene(plan: SafariPlan, rng: Rng): Scene {
  const places = plan.animals === 6 ? 3 : 2;
  const picked = rng.shuffle([...SPOTS]).slice(0, places);
  const spots = SPOTS.filter((s) => picked.includes(s));
  const actions = rng.shuffle(actionsAt('tree')).slice(0, 2);
  const animals = rng.shuffle([...ANIMALS]);
  const pairs = actions.flatMap((action) => spots.map((spot) => ({ action, spot })));
  const sightings = rng.shuffle(pairs).map((p, i): Sighting => ({ animal: animals[i], ...p }));
  return { sightings, target: rng.int(0, sightings.length - 1) };
}

/** The question tray: the scene's doing words, then its places in SPOTS order, so it never reshuffles. */
export function mysteryChips(scene: Scene): Chip[] {
  const actions = ACTIONS.filter((a) => scene.sightings.some((s) => s.action === a));
  const spots = SPOTS.filter((p) => scene.sightings.some((s) => s.spot === p));
  return [
    ...actions.map((value): Chip => ({ kind: 'action', value })),
    ...spots.map((value): Chip => ({ kind: 'spot', value })),
  ];
}

/** The friend's truthful yes or no about its secret. */
export const answer = (chip: Chip, scene: Scene): boolean =>
  fits([chip], [scene.sightings[scene.target]]).length === 1;

/** The remaining friends (sighting indices) that fit the question, and those that don't. */
export function split(chip: Chip, remaining: number[], scene: Scene): { yes: number[]; no: number[] } {
  const fit = fits([chip], scene.sightings);
  return { yes: remaining.filter((i) => fit.includes(i)), no: remaining.filter((i) => !fit.includes(i)) };
}

/** Everyone left fits it, or no one does: the answer is already known, so nobody leaves. */
export function unhelpful(chip: Chip, remaining: number[], scene: Scene): boolean {
  const { yes, no } = split(chip, remaining, scene);
  return !yes.length || !no.length;
}

/** The unasked questions that split the remaining friends most evenly (ties are all best). */
export function bestQuestions(chips: Chip[], remaining: number[], scene: Scene, asked: Chip[] = []): Chip[] {
  const open = chips.filter((c) => !asked.some((a) => sameChip(a, c)) && !unhelpful(c, remaining, scene));
  const gap = (c: Chip) => {
    const { yes, no } = split(c, remaining, scene);
    return Math.abs(yes.length - no.length);
  };
  const least = Math.min(...open.map(gap));
  return open.filter((c) => gap(c) === least);
}

export interface MysteryPlay {
  scene: Scene;
  chips: Chip[];
  remaining: number[];
  asked: { chip: Chip; yes: boolean }[];
  unhelpfulCount: number;
  /** Wrong guesses among three or more, this mystery: two glow the best questions. */
  wrongGuesses: number;
  /** The level-15 better-question note is said at most once per mystery. */
  noted: boolean;
  misses: number;
  hints: number;
}

export type MysteryOutcome =
  | { kind: 'narrowed'; yes: boolean; gone: number[]; better?: { n: number; m: number; kind: Chip['kind'] } }
  | { kind: 'unhelpful'; yes: boolean; all: boolean; glow: boolean }
  | { kind: 'repeat'; yes: boolean }
  | { kind: 'found' }
  | { kind: 'wrong-guess'; gone: number; glow: boolean }
  | { kind: 'not-it'; gone: number }
  | { kind: 'snap' };

export function startMystery(scene: Scene, misses = 0, hints = 0): MysteryPlay {
  return {
    scene,
    chips: mysteryChips(scene),
    remaining: scene.sightings.map((_, i) => i),
    asked: [],
    unhelpfulCount: 0,
    wrongGuesses: 0,
    noted: false,
    misses,
    hints,
  };
}

/** Asking a picture question: never a miss; the second unhelpful one in a mystery glows the best (one hint). */
export function ask(play: MysteryPlay, chip: Chip, best = false): MysteryOutcome {
  const before = play.asked.find((a) => sameChip(a.chip, chip));
  if (before) return { kind: 'repeat', yes: before.yes };
  const yes = answer(chip, play.scene);
  const options = bestQuestions(
    play.chips,
    play.remaining,
    play.scene,
    play.asked.map((a) => a.chip),
  );
  play.asked.push({ chip, yes });
  const { yes: fit, no } = split(chip, play.remaining, play.scene);
  if (!fit.length || !no.length) {
    play.unhelpfulCount++;
    const glow = play.unhelpfulCount === 2;
    if (glow) play.hints++;
    return { kind: 'unhelpful', yes, all: !no.length, glow };
  }
  const gone = yes ? no : fit;
  play.remaining = yes ? fit : no;
  let better: { n: number; m: number; kind: Chip['kind'] } | undefined;
  if (best && !play.noted && options.length && !options.some((c) => sameChip(c, chip))) {
    // Said only when the answer sent fewer away than a better question was sure to, whatever its answer.
    const sure = (c: Chip) => {
      const s = split(c, [...gone, ...play.remaining], play.scene);
      return Math.min(s.yes.length, s.no.length);
    };
    const top = options[0];
    if (sure(top) > gone.length) {
      play.noted = true;
      better = { n: gone.length, m: sure(top), kind: top.kind };
    }
  }
  return { kind: 'narrowed', yes, gone, better };
}

/** Tapping a standing friend: "Is it you?" Only a wrong guess among three or more is a miss. */
export function guess(play: MysteryPlay, i: number): MysteryOutcome {
  if (!play.remaining.includes(i)) return { kind: 'repeat', yes: false };
  if (play.remaining.length === 1) return { kind: 'snap' };
  if (i === play.scene.target) {
    play.remaining = [i];
    return { kind: 'found' };
  }
  play.remaining = play.remaining.filter((r) => r !== i);
  if (play.remaining.length === 1) return { kind: 'not-it', gone: i };
  play.misses++;
  play.wrongGuesses++;
  const glow = play.wrongGuesses === 2;
  if (glow) play.hints++;
  return { kind: 'wrong-guess', gone: i, glow };
}

/** The ghost finger's move: the first best question, or the last friend. */
export function botMove(play: MysteryPlay): { chip: Chip } | { friend: number } {
  if (play.remaining.length === 1) return { friend: play.remaining[0] };
  const best = bestQuestions(
    play.chips,
    play.remaining,
    play.scene,
    play.asked.map((a) => a.chip),
  );
  return best.length ? { chip: best[0] } : { friend: play.scene.target };
}

/*
 * Field notes (level 16, docs/definitions/photo-safari-field-notes.md): the longbell has new seed pods, and the bee or the
 * butterfly brought its pollen. The notebook's two given photos fit both ideas; she says "Can't tell", then photographs the
 * meadow until a photo rules one out, and claims again. The accounting is Trackway Tales 3's: an idea that still fits is
 * free, claiming against the evidence is a miss. Level 17 (docs/definitions/photo-safari-field-notes-2.md) adds a second
 * case where both friends carry purple pollen, so no photo decides and "Can't tell" after every photo is the answer; each
 * level-17 round draws either case, so the magnifier is never the answer to every round.
 */

export const FIELD_LEVEL = 16;
export const FIELD_BOTH_LEVEL = 17;
export type Idea = 'bee' | 'butterfly';
export type Shot = 'sunplate' | 'pods' | 'bee' | 'butterfly';
export type Claim = Idea | 'cant-tell';
export type PhotoId = 'g1' | 'g2' | Shot;
export const IDEAS: Idea[] = ['bee', 'butterfly'];
export const SHOTS: Shot[] = ['sunplate', 'pods', 'bee', 'butterfly'];
/** The cards left to right: the bee, the butterfly, then the magnifier for Can't tell. */
export const CLAIMS: Claim[] = ['bee', 'butterfly', 'cant-tell'];

export type FieldCaseId = 'pollen' | 'both';

export interface FieldCase {
  id: FieldCaseId;
  given: PhotoId[];
  /** Which ideas each photo fits (the evidence table in the definition). */
  fits: Record<PhotoId, Idea[]>;
  /** The idea the photos can prove, or null when every photo fits both. */
  truth: Idea | null;
  /** The bee carries purple pollen too (it went into a longbell). */
  beePurple: boolean;
  /** The spoken premise. */
  ask: 'fieldnotes.ask' | 'fieldnotes.both.ask';
}

export const FIELD_CASES: Record<FieldCaseId, FieldCase> = {
  pollen: {
    id: 'pollen',
    given: ['g1', 'g2'],
    fits: {
      g1: ['bee', 'butterfly'],
      g2: ['bee', 'butterfly'],
      sunplate: ['bee', 'butterfly'],
      pods: ['bee', 'butterfly'],
      // Pollen stays on a friend all day: a bee with no purple never went into a longbell.
      bee: ['butterfly'],
      // Only one friend went into a longbell: purple pollen on the butterfly rules the bee out.
      butterfly: ['butterfly'],
    },
    truth: 'butterfly',
    beePurple: false,
    ask: 'fieldnotes.ask',
  },
  both: {
    id: 'both',
    given: ['g1', 'g2'],
    // Both friends went into a longbell and nothing says only one did: every photo fits both ideas.
    fits: {
      g1: ['bee', 'butterfly'],
      g2: ['bee', 'butterfly'],
      sunplate: ['bee', 'butterfly'],
      pods: ['bee', 'butterfly'],
      bee: ['bee', 'butterfly'],
      butterfly: ['bee', 'butterfly'],
    },
    truth: null,
    beePurple: true,
    ask: 'fieldnotes.both.ask',
  },
};

/** Level 16 is always the pollen case; level 17 draws either case with equal chance, one draw a round. */
export const fieldCaseFor = (level: number, rng: Rng): FieldCaseId =>
  level === FIELD_BOTH_LEVEL && rng.chance(0.5) ? 'both' : 'pollen';

/** A photo that rules an idea out. */
export const informative = (fc: FieldCase, p: PhotoId): boolean => fc.fits[p].length < IDEAS.length;

/** The ideas every photo in the notebook fits. */
export const stillFits = (fc: FieldCase, photos: readonly PhotoId[]): Idea[] =>
  IDEAS.filter((idea) => photos.every((p) => fc.fits[p].includes(idea)));

export type FieldTarget = { claim: Claim } | { shot: Shot };

export interface FieldPlay {
  case: FieldCaseId;
  step: 'first' | 'hunt' | 'done';
  /** The notebook's pages in order: the two given photos, then hers, never twice. */
  photos: PhotoId[];
  misses: number;
  hints: number;
  /** A requested hint has been counted this round. */
  hinted: boolean;
  /** What glows, if anything: a requested hint's target, or the true card after two misses. */
  glow: FieldTarget | null;
}

export type FieldOutcome =
  | { kind: 'cant' }
  | { kind: 'still' }
  | { kind: 'might'; idea: Idea }
  | { kind: 'first' }
  | { kind: 'photo'; shot: Shot; fresh: boolean }
  | { kind: 'yes'; by: PhotoId }
  /** Can't tell with every photo taken while both ideas still fit: the honest finish. */
  | { kind: 'both' }
  | { kind: 'miss'; claim: Claim; by: PhotoId; glow: boolean }
  | { kind: 'ignored' };

export const startField = (caseId: FieldCaseId): FieldPlay => ({
  case: caseId,
  step: 'first',
  photos: [...FIELD_CASES[caseId].given],
  misses: 0,
  hints: 0,
  hinted: false,
  glow: null,
});

const sameTarget = (a: FieldTarget | null, b: FieldTarget): boolean =>
  !!a && ('claim' in a ? 'claim' in b && a.claim === b.claim : 'shot' in b && a.shot === b.shot);

/** The first page in the notebook that rules an idea out (the deciding page that pulses). */
export const decidingPhoto = (play: FieldPlay): PhotoId | undefined =>
  play.photos.find((p) => informative(FIELD_CASES[play.case], p));

/** Every close-up is in the notebook. */
const allTaken = (play: FieldPlay): boolean => SHOTS.every((s) => play.photos.includes(s));

/** A close-up photo: only while hunting, and never a miss. A repeat re-reads its page. */
export function shoot(play: FieldPlay, shot: Shot): FieldOutcome {
  if (play.step === 'first') return { kind: 'first' };
  if (play.step !== 'hunt') return { kind: 'ignored' };
  const fresh = !play.photos.includes(shot);
  if (fresh) play.photos.push(shot);
  // The glowing spot was taken, or another photo already decided it: the old help no longer points the way.
  if (
    play.glow &&
    'shot' in play.glow &&
    (play.glow.shot === shot || informative(FIELD_CASES[play.case], shot))
  )
    play.glow = null;
  return { kind: 'photo', shot, fresh };
}

/** Answering "Can we tell yet?" with an idea card or the magnifier. */
export function claim(play: FieldPlay, c: Claim): FieldOutcome {
  if (play.step === 'done') return { kind: 'ignored' };
  const fc = FIELD_CASES[play.case];
  const fit = stillFits(fc, play.photos);
  if (fit.length > 1) {
    if (c !== 'cant-tell') return { kind: 'might', idea: c };
    if (sameTarget(play.glow, { claim: c })) play.glow = null;
    if (play.step === 'first') {
      play.step = 'hunt';
      return { kind: 'cant' };
    }
    // Looked everywhere and both ideas still fit: "we can't tell" is the finding.
    if (allTaken(play)) {
      play.step = 'done';
      play.glow = null;
      return { kind: 'both' };
    }
    return { kind: 'still' };
  }
  const by = decidingPhoto(play)!;
  if (c === fc.truth) {
    play.step = 'done';
    play.glow = null;
    return { kind: 'yes', by };
  }
  play.misses++;
  const glow = play.misses === 2 && !play.glow;
  if (glow) {
    play.glow = { claim: fc.truth! };
    play.hints++;
  }
  return { kind: 'miss', claim: c, by, glow };
}

/** Where a `both` round's hint looks next: the friends first, then the plants. */
const BOTH_HINT_ORDER: Shot[] = ['bee', 'butterfly', 'sunplate', 'pods'];

/**
 * The next right move: the magnifier first. In `pollen`, the bee up close, then the butterfly card; in `both`, the first
 * spot not yet photographed, then the magnifier once all four are in.
 */
export function hintAction(play: FieldPlay): FieldTarget | null {
  if (play.step === 'done') return null;
  if (play.step === 'first') return { claim: 'cant-tell' };
  const fc = FIELD_CASES[play.case];
  if (fc.truth === null) {
    const next = BOTH_HINT_ORDER.find((s) => !play.photos.includes(s));
    return next ? { shot: next } : { claim: 'cant-tell' };
  }
  return stillFits(fc, play.photos).length > 1 ? { shot: 'bee' } : { claim: fc.truth };
}

/** The pause sheet's "show a hint": glows the next right move; one counted hint a round, none while a glow is up. */
export function requestHint(play: FieldPlay): { target: FieldTarget; counted: boolean } | null {
  if (play.glow) return { target: play.glow, counted: false };
  const target = hintAction(play);
  if (!target) return null;
  play.glow = target;
  const counted = !play.hinted;
  if (counted) {
    play.hinted = true;
    play.hints++;
  }
  return { target, counted };
}

/** The ghost finger's `both` demonstration after the magnifier: every spot, then the magnifier again. */
const BOTH_BOT_ORDER: Shot[] = ['sunplate', 'bee', 'butterfly', 'pods'];

/**
 * The ghost finger's demonstration: the magnifier, the sunplate (a photo that does not decide), then in `pollen` the bee
 * and the butterfly card, in `both` the bee, the butterfly, the pods and the magnifier again.
 */
export function fieldBotMove(play: FieldPlay): FieldTarget | null {
  if (play.step === 'done') return null;
  if (play.step === 'first') return { claim: 'cant-tell' };
  if (FIELD_CASES[play.case].truth === null) {
    const next = BOTH_BOT_ORDER.find((s) => !play.photos.includes(s));
    return next ? { shot: next } : { claim: 'cant-tell' };
  }
  if (!play.photos.includes('sunplate')) return { shot: 'sunplate' };
  return hintAction(play);
}

/** The spoken lines level 16 uses, all under `fieldnotes.*` (device speech: no rendered clips). */
export const FIELD_LINES = [
  'fieldnotes.ask',
  'fieldnotes.given',
  'fieldnotes.tell',
  'fieldnotes.first',
  'fieldnotes.cant',
  'fieldnotes.still',
  'fieldnotes.might.bee',
  'fieldnotes.might.butterfly',
  ...SHOTS.map((s) => `fieldnotes.photo.${s}` as const),
  'fieldnotes.yes',
  'fieldnotes.not.bee',
  'fieldnotes.not.cant',
  'fieldnotes.hint.cant',
  'fieldnotes.hint.photo',
  'fieldnotes.hint.claim',
] as const;

/** The lines level 17 adds: the second premise, the neutral first-step line, the bee's purple close-up, the finish. */
export const FIELD_BOTH_LINES = [
  'fieldnotes.both.ask',
  'fieldnotes.look',
  'fieldnotes.photo.bee.both',
  'fieldnotes.both.more',
  'fieldnotes.both.yes',
  'fieldnotes.hint.spot',
  'fieldnotes.hint.done',
] as const;

/*
 * Level 18, Night Safari (docs/definitions/night-safari.md): three sky things over the sleeping meadow, level 2's ask and
 * snap. Rounds 1–3 ask for the Moon, then the cloud and the star in a seeded order; round 4 asks for the brightest light
 * between a star and a dim star, and never shows the Moon (in a real sky the Moon is brighter than any star).
 */
export type SkyThing = 'moon' | 'cloud' | 'star' | 'dim-star';
/** What each sky thing is called, in an ask and in "That is …!". The dim star is "a little light", so "star" is never wrong. */
export const SKY_WORDS: Record<SkyThing, string> = {
  moon: 'the Moon',
  cloud: 'the cloud',
  star: 'the star',
  'dim-star': 'a little light',
};
export const BRIGHTEST = 'the brightest light';
/** The Moon's three drawings, all simply "the Moon"; the shape is never asked about. */
export type MoonLook = 'full' | 'half' | 'crescent';
/** Moon Window's stops for each look: lit on the right, the evening Moon seen from the Northern Hemisphere. */
export const MOON_STOP: Record<MoonLook, number> = { full: 4, half: 2, crescent: 1 };

export interface NightRound {
  /** Left to right. */
  things: SkyThing[];
  target: number;
  /** Round 4: "the brightest light". */
  brightest: boolean;
  /** Seeds this round's places in the sky, so a turned phone keeps the same picture. */
  seed: number;
}

export function nightRounds(rng: Rng): NightRound[] {
  const asks: SkyThing[] = ['moon', ...rng.shuffle<SkyThing>(['cloud', 'star'])];
  const rounds = asks.map((ask) => {
    const things = rng.shuffle<SkyThing>(['moon', 'cloud', 'star']);
    return { things, target: things.indexOf(ask), brightest: false, seed: rng.int(1, 2 ** 30) };
  });
  const last = rng.shuffle<SkyThing>(['star', 'dim-star', 'cloud']);
  rounds.push({ things: last, target: last.indexOf('star'), brightest: true, seed: rng.int(1, 2 ** 30) });
  return rounds;
}

export const nightMoon = (rng: Rng): MoonLook => rng.pick<MoonLook>(['full', 'half', 'crescent']);

/** The spoken ask's `{what}`. */
export const nightAsk = (r: NightRound): string => (r.brightest ? BRIGHTEST : SKY_WORDS[r.things[r.target]]);

/*
 * Level 21, Night Garden (docs/definitions/night-garden.md): the same night meadow, ask and snap, with the night's own
 * friends. Rounds 1–3 ask for the owl, the bat and the fireflies once each in a seeded order, all three showing; round 4
 * shows the owl, the bat and one meadow friend curled up asleep, and asks for the friend who is asleep. No fact about any
 * of them is said: the game names them, and the picture (eyes shut) shows who is asleep.
 */
export type GardenThing = 'owl' | 'bat' | 'fireflies' | 'sleeper';
/** The three meadow friends level 18 already draws asleep on the hills; one of them is round 4's sleeper. */
export type Sleeper = 'cat' | 'bunny' | 'bear';
export const SLEEPERS: readonly Sleeper[] = ['cat', 'bunny', 'bear'];
/** What each night friend is called in an ask (`{what}` of `safari.ask`). */
export const GARDEN_ASK: Record<GardenThing, string> = {
  owl: 'the owl',
  bat: 'the bat',
  fireflies: 'the fireflies',
  sleeper: 'the friend who is asleep',
};
/** What a miss calls it (`{desc}` of `safari.thatis`): "That is a glow of fireflies!". */
export const GARDEN_MISS: Record<GardenThing, string> = {
  owl: 'the owl',
  bat: 'the bat',
  fireflies: 'a glow of fireflies',
  sleeper: 'the friend who is asleep',
};
/** In round 4 the owl and the bat are the wakeful ones. */
export const GARDEN_AWAKE_MISS: Partial<Record<GardenThing, string>> = {
  owl: 'the owl, wide awake',
  bat: 'the bat, wide awake',
};

export interface GardenRound {
  /** Left to right. */
  things: GardenThing[];
  target: number;
  /** Round 4: "the friend who is asleep". */
  asleep: boolean;
  /** Seeds this round's places, as level 18's rounds do. */
  seed: number;
}

export interface GardenLevel {
  rounds: GardenRound[];
  /** Who curls up asleep in round 4. */
  sleeper: Sleeper;
}

export function gardenRounds(rng: Rng): GardenLevel {
  const asks = rng.shuffle<GardenThing>(['owl', 'bat', 'fireflies']);
  const rounds: GardenRound[] = asks.map((ask) => {
    const things = rng.shuffle<GardenThing>(['owl', 'bat', 'fireflies']);
    return { things, target: things.indexOf(ask), asleep: false, seed: rng.int(1, 2 ** 30) };
  });
  const last = rng.shuffle<GardenThing>(['owl', 'bat', 'sleeper']);
  rounds.push({ things: last, target: last.indexOf('sleeper'), asleep: true, seed: rng.int(1, 2 ** 30) });
  return { rounds, sleeper: rng.pick(SLEEPERS) };
}

/** The spoken ask's `{what}`. */
export const gardenAsk = (r: GardenRound): string => GARDEN_ASK[r.things[r.target]];

/** A miss's `{desc}`: round 4 says the owl or the bat is wide awake. */
export const gardenMiss = (r: GardenRound, thing: GardenThing): string =>
  (r.asleep && GARDEN_AWAKE_MISS[thing]) || GARDEN_MISS[thing];

/** A sky thing's radius: drawn and tapped (each at least 120 units across, its touch circle a little wider). */
export const SKY_R = 70;
export const SKY_TOUCH_R = 78;
/** Edge to edge, two sky things stand at least one thing-width apart. */
export const SKY_MIN_CENTRES = 4 * SKY_R;
/** The album strip at the top left (its polaroids at 180 + 74 per photo, 24 down), kept clear of the sky things. */
export const ALBUM_BOX = { x0: 130, x1: 440, y0: 20, y1: 118 };
/** The pet's bottom-left corner. */
export const PET_CORNER = { w: 160, h: 170 };

/** The band of sky the things sit in: upright a tall band across the width, sideways the middle 80%. */
export function skyBand(w: number, h: number) {
  return h > w
    ? { x0: 40, x1: w - 40, y0: h * 0.14, y1: h * 0.62 }
    : { x0: w * 0.1, x1: w * 0.9, y0: h * 0.12, y1: h * 0.58 };
}

const clearOfAlbum = (p: SafariPoint) =>
  p.x + SKY_R < ALBUM_BOX.x0 ||
  p.x - SKY_R > ALBUM_BOX.x1 ||
  p.y + SKY_R < ALBUM_BOX.y0 ||
  p.y - SKY_R > ALBUM_BOX.y1;

const skyFits = (pts: SafariPoint[], h: number) =>
  pts.every(
    (p, i) =>
      clearOfAlbum(p) &&
      !(p.x - SKY_R < PET_CORNER.w && p.y + SKY_R > h - PET_CORNER.h) &&
      pts.every((q, j) => j <= i || Math.hypot(p.x - q.x, p.y - q.y) >= SKY_MIN_CENTRES),
  );

/**
 * Where a round's three things hang: left to right in thirds of the band with seeded jitter, never overlapping, at least a
 * thing-width apart, clear of the album and the pet. A stagger (low, high, low) is the fallback when no draw fits.
 */
export function skyPositions(seed: number, w: number, h: number): SafariPoint[] {
  const b = skyBand(w, h);
  const third = (b.x1 - b.x0) / 3;
  const ylo = b.y0 + SKY_R;
  const yhi = b.y1 - SKY_R;
  const rng = new Rng(seed);
  for (let tries = 0; tries < 60; tries++) {
    const pts = [0, 1, 2].map((i) => ({
      x: b.x0 + third * (i + 0.5) + rng.range(-0.18, 0.18) * third,
      y: rng.range(ylo, yhi),
    }));
    if (skyFits(pts, h)) return pts;
  }
  return [0, 1, 2].map((i) => ({ x: b.x0 + third * (i + 0.5), y: i % 2 ? ylo : yhi }));
}

/** The sky thing under a touch: the nearest centre within its touch circle. */
export function skyThingAt(pts: SafariPoint[], p: SafariPoint): number {
  let best = -1;
  let d = SKY_TOUCH_R;
  pts.forEach((q, i) => {
    const e = Math.hypot(q.x - p.x, q.y - p.y);
    if (e <= d) {
      d = e;
      best = i;
    }
  });
  return best;
}

export const FRAME_WIDTH = 640;
export const FRAME_HEIGHT = 400;
export const FRAME_SLOT_X = [109, 320, 531] as const;
export const FRAME_CROP_WIDTH = 190;
export const FRAME_BODY_HALF = 95;

export interface FrameRound {
  kind: 'alone' | 'only';
  sightings: Sighting[];
  target: number;
  peer: number | null;
  truth: boolean;
}

export function frameRounds(rng: Rng): FrameRound[] {
  const kinds = rng.shuffle<FrameRound['kind']>(['alone', 'only']);
  return kinds.flatMap((kind) =>
    rng.shuffle([true, false]).map((truth) => {
      const sightings = meadow(rng);
      const target = rng.int(0, 2);
      const subject = sightings[target];
      const others = [0, 1, 2].filter((i) => i !== target);
      let peer: number | null = null;
      if (kind === 'alone') {
        // Use the same pond in true and false crops. Only the full photo shows whether a peer shares it.
        const pond = sightings.findIndex((s) => s.spot === 'pond');
        if (pond >= 0) [sightings[target].spot, sightings[pond].spot] = [sightings[pond].spot, subject.spot];
        subject.spot = 'pond';
        for (const friend of sightings) friend.action = rng.pick(actionsAt(friend.spot));
        if (!truth) {
          peer = rng.pick(others.filter((i) => Math.abs(i - target) === 1));
          const other = sightings[peer];
          other.spot = 'pond';
          other.action = rng.pick(actionsAt('pond').filter((action) => action !== subject.action));
        }
      }
      if (kind === 'only') {
        const actions = rng.shuffle(actionsAt('tree'));
        subject.action = actions[0];
        others.forEach((i, n) => (sightings[i].action = actions[n + 1]));
        if (!truth) {
          peer = rng.pick(others);
          sightings[peer].action = subject.action;
        }
      }
      return { kind, sightings, target, peer, truth };
    }),
  );
}

export function frameClaim({ kind, sightings, target }: FrameRound): string {
  const { animal, action, spot } = sightings[target];
  return kind === 'alone'
    ? `the ${animal} is all alone ${PLACE_WORDS[spot]}`
    : `the ${animal} is the only one ${action}`;
}

export function frameShows({ kind, sightings, target, peer }: FrameRound): string {
  const { action, spot } = sightings[target];
  const what = kind === 'alone' ? PLACE_WORDS[spot] : action;
  return peer === null ? `nobody else is ${what}` : `the ${sightings[peer].animal} is ${what} too`;
}
