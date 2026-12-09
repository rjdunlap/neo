import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';
import { VOICE } from './voice';

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 2 },
  school: { min: 2, max: 4 },
};
export const BANDS = ['preschool', 'prek', 'school'] as const;

const descriptions = [
  'Spot the silly thing',
  'Two silly things',
  'Could it happen?',
  'Fix it: drag each silly thing to where it belongs',
];
export const describeLevel = (level: number) => descriptions[level - 1] ?? descriptions[0];

export type Backdrop = 'pond' | 'beach' | 'farm' | 'kitchen';
export type Slot =
  'leftSky' | 'high' | 'canopy' | 'rightSky' | 'leftGround' | 'middleGround' | 'bank' | 'rightGround';
export type Art =
  | 'cloud'
  | 'gull'
  | 'owl'
  | 'duck'
  | 'flower'
  | 'lily'
  | 'frog'
  | 'turtle'
  | 'sandcastle'
  | 'shell'
  | 'pail'
  | 'crab'
  | 'fish'
  | 'sun'
  | 'pig'
  | 'hen'
  | 'sheep'
  | 'cow'
  | 'apple'
  | 'rain'
  | 'fishTree'
  | 'flyingTurtle'
  | 'risingRain'
  | 'cloudCrab'
  | 'walkingFish'
  | 'wingedPig'
  | 'fourLegHen'
  | 'risingApple'
  | 'dogHat'
  | 'bunnyPail'
  | 'roofCat'
  | 'loaf'
  | 'milk'
  | 'sponge'
  | 'kite'
  | 'clock'
  | 'cupcake'
  | 'cookie'
  | 'bun'
  | 'pear'
  | 'fruit'
  | 'loafInSink'
  | 'milkOnStove'
  | 'spongeOnTable'
  | 'kitchenCat'
  | 'owlInPond'
  | 'turtleOnCloud'
  | 'fishOnSand'
  | 'kiteInSea'
  | 'pigInTree'
  | 'henOnCloud'
  | 'sheepOnCloud';

type Reason = Extract<keyof typeof VOICE, `sillyscene.why.${string}` | `sillyfix.why.${string}`>;
interface Picture {
  slot: Slot;
  art: Art;
  why: Reason;
}
/** Where a level 1–3 repair lands on the backdrop. */
export type Destination = 'water' | 'rock' | 'sand';
/** Level 4's home zones: three on each backdrop, where she drags each thing that is in the wrong place. */
export type PlaceZone =
  'table' | 'sink' | 'fridge' | 'water' | 'tree' | 'rock' | 'sand' | 'sky' | 'mud' | 'coop' | 'meadow';
interface Impossible extends Picture {
  kind: 'impossible';
  wrong: 'place' | 'part' | 'direction';
  fix: { art: Art; to?: Destination | PlaceZone };
}
export type Thing = Impossible | (Picture & { kind: 'fine' | 'possible' });
export interface Scene {
  backdrop: Backdrop;
  things: Thing[];
}

const fine = (slot: Slot, art: Art, reason: Reason): Thing => ({ kind: 'fine', slot, art, why: reason });
const possible = (slot: Slot, art: Art, why: Reason): Thing => ({ kind: 'possible', slot, art, why });
const wrong = (
  slot: Slot,
  art: Art,
  kind: Impossible['wrong'],
  why: Reason,
  fix: Impossible['fix'],
): Impossible => ({ kind: 'impossible', slot, art, wrong: kind, why, fix });

const POND_FISH = wrong('canopy', 'fishTree', 'place', 'sillyscene.why.fishTree', {
  art: 'fish',
  to: 'water',
});
const CLOUD_CRAB = wrong('high', 'cloudCrab', 'place', 'sillyscene.why.cloudCrab', {
  art: 'crab',
  to: 'sand',
});
const WALKING_FISH = wrong('middleGround', 'walkingFish', 'part', 'sillyscene.why.walkingFish', {
  art: 'fish',
  to: 'water',
});
const WINGED_PIG = wrong('middleGround', 'wingedPig', 'part', 'sillyscene.why.wingedPig', { art: 'pig' });
const RISING_APPLE = wrong('canopy', 'risingApple', 'direction', 'sillyscene.why.risingApple', {
  art: 'apple',
});

const SKY = [
  fine('leftSky', 'sun', 'sillyscene.why.sun'),
  fine('high', 'gull', 'sillyscene.why.gull'),
  fine('rightSky', 'cloud', 'sillyscene.why.cloud'),
];
const POOLS = {
  pond: {
    impossible: [
      POND_FISH,
      wrong('high', 'flyingTurtle', 'part', 'sillyscene.why.flyingTurtle', { art: 'turtle', to: 'rock' }),
      wrong('rightSky', 'risingRain', 'direction', 'sillyscene.why.risingRain', { art: 'rain' }),
    ],
    possible: possible('rightGround', 'bunnyPail', 'sillyscene.why.bunnyPail'),
    fine: [
      ...SKY,
      fine('canopy', 'owl', 'sillyscene.why.owl'),
      fine('leftGround', 'flower', 'sillyscene.why.flower'),
      fine('middleGround', 'duck', 'sillyscene.why.duck'),
      fine('bank', 'lily', 'sillyscene.why.lily'),
      fine('rightGround', 'frog', 'sillyscene.why.frog'),
    ],
  },
  beach: {
    impossible: [CLOUD_CRAB, WALKING_FISH],
    possible: possible('rightGround', 'dogHat', 'sillyscene.why.dogHat'),
    fine: [
      ...SKY,
      fine('canopy', 'gull', 'sillyscene.why.gull'),
      fine('leftGround', 'sandcastle', 'sillyscene.why.sandcastle'),
      fine('middleGround', 'shell', 'sillyscene.why.shell'),
      fine('bank', 'crab', 'sillyscene.why.crab'),
      fine('rightGround', 'pail', 'sillyscene.why.pail'),
    ],
  },
  farm: {
    impossible: [
      WINGED_PIG,
      RISING_APPLE,
      wrong('bank', 'fourLegHen', 'part', 'sillyscene.why.fourLegHen', { art: 'hen' }),
    ],
    possible: possible('rightSky', 'roofCat', 'sillyscene.why.roofCat'),
    fine: [
      ...SKY,
      fine('canopy', 'owl', 'sillyscene.why.owl'),
      fine('leftGround', 'sheep', 'sillyscene.why.sheep'),
      fine('middleGround', 'pig', 'sillyscene.why.pig'),
      fine('bank', 'hen', 'sillyscene.why.hen'),
      fine('rightGround', 'cow', 'sillyscene.why.cow'),
    ],
  },
} satisfies Record<
  Exclude<Backdrop, 'kitchen'>,
  { impossible: Impossible[]; possible: Thing; fine: Thing[] }
>;

/** Level 4 (Fix it): every wrong thing is only in the wrong place, and each has its own home zone on the backdrop. */
const ZONES = {
  kitchen: ['table', 'sink', 'fridge'],
  pond: ['water', 'tree', 'rock'],
  beach: ['water', 'sand', 'sky'],
  farm: ['mud', 'coop', 'meadow'],
} as const satisfies Record<Backdrop, readonly PlaceZone[]>;
export const zonesFor = (backdrop: Backdrop): readonly PlaceZone[] => ZONES[backdrop];

const misplaced = (slot: Slot, art: Art, why: Reason, fixArt: Art, to: PlaceZone) =>
  wrong(slot, art, 'place', why, { art: fixArt, to });
const LOAF_IN_SINK = misplaced('middleGround', 'loafInSink', 'sillyfix.why.loafInSink', 'loaf', 'table');
const MILK_ON_STOVE = misplaced('bank', 'milkOnStove', 'sillyfix.why.milkOnStove', 'milk', 'fridge');
const KITCHEN_CAT = possible('rightGround', 'kitchenCat', 'sillyfix.why.kitchenCat');
const KITCHEN_FINE = [
  fine('leftSky', 'sun', 'sillyscene.why.sun'),
  fine('high', 'clock', 'sillyfix.why.clock'),
  fine('canopy', 'cupcake', 'sillyfix.why.cupcake'),
  fine('rightSky', 'pear', 'sillyfix.why.pear'),
  fine('leftGround', 'cookie', 'sillyfix.why.cookie'),
  fine('middleGround', 'bun', 'sillyfix.why.bun'),
  fine('bank', 'fruit', 'sillyfix.why.fruit'),
];
const FIX_POOLS = {
  kitchen: {
    impossible: [
      LOAF_IN_SINK,
      MILK_ON_STOVE,
      misplaced('leftGround', 'spongeOnTable', 'sillyfix.why.spongeOnTable', 'sponge', 'sink'),
    ],
    possible: KITCHEN_CAT,
    fine: KITCHEN_FINE,
  },
  pond: {
    impossible: [
      POND_FISH,
      misplaced('middleGround', 'owlInPond', 'sillyfix.why.owlInPond', 'owl', 'tree'),
      misplaced('high', 'turtleOnCloud', 'sillyfix.why.turtleOnCloud', 'turtle', 'rock'),
    ],
    possible: POOLS.pond.possible,
    fine: POOLS.pond.fine,
  },
  beach: {
    impossible: [
      CLOUD_CRAB,
      misplaced('leftGround', 'fishOnSand', 'sillyfix.why.fishOnSand', 'fish', 'water'),
      misplaced('bank', 'kiteInSea', 'sillyfix.why.kiteInSea', 'kite', 'sky'),
    ],
    possible: POOLS.beach.possible,
    fine: POOLS.beach.fine,
  },
  farm: {
    impossible: [
      misplaced('canopy', 'pigInTree', 'sillyfix.why.pigInTree', 'pig', 'mud'),
      misplaced('high', 'henOnCloud', 'sillyfix.why.henOnCloud', 'hen', 'coop'),
      misplaced('leftSky', 'sheepOnCloud', 'sillyfix.why.sheepOnCloud', 'sheep', 'meadow'),
    ],
    possible: POOLS.farm.possible,
    fine: POOLS.farm.fine,
  },
} satisfies Record<Backdrop, { impossible: Impossible[]; possible: Thing; fine: Thing[] }>;

const FIRST: { backdrop: Backdrop; impossible: Impossible[] }[] = [
  { backdrop: 'pond', impossible: [POND_FISH] },
  { backdrop: 'farm', impossible: [WINGED_PIG, RISING_APPLE] },
  { backdrop: 'beach', impossible: [CLOUD_CRAB, WALKING_FISH] },
  { backdrop: 'kitchen', impossible: [LOAF_IN_SINK, MILK_ON_STOVE] },
];

export function makeScene(level: number, rng: Rng, authored = false): Scene {
  if (level >= 4) return makeFixScene(rng, authored);
  const first = FIRST[level - 1];
  const backdrop = authored
    ? (first.backdrop as Exclude<Backdrop, 'kitchen'>)
    : rng.pick<Exclude<Backdrop, 'kitchen'>>(['pond', 'beach', 'farm']);
  const pool = POOLS[backdrop];
  // Keep the single wrong thing in the middle third on the opening level.
  const candidates =
    level === 1
      ? pool.impossible.filter((thing) => thing.slot !== 'rightSky' && thing.slot !== 'bank')
      : pool.impossible;
  const candidatesInOrder = authored ? first.impossible : rng.shuffle([...candidates]);
  const selected: Impossible[] = [];
  for (const thing of candidatesInOrder) {
    if (selected.length < (level === 1 ? 1 : 2) && !selected.some((other) => other.wrong === thing.wrong)) {
      selected.push(thing);
    }
  }
  const things: Thing[] = [...selected];
  if (level === 3) things.push(pool.possible);
  const available = pool.fine.filter((item) => !things.some((thing) => thing.slot === item.slot));
  const fillers = authored ? available : rng.shuffle(available);
  things.push(...fillers.slice(0, (level === 1 ? 6 : 8) - things.length));
  return { backdrop, things };
}

export function glowFor(scene: Scene, found: ReadonlySet<Thing>, xFor: (slot: Slot) => number) {
  return scene.things
    .filter((thing) => thing.kind === 'impossible' && !found.has(thing))
    .sort((a, b) => xFor(a.slot) - xFor(b.slot))[0];
}

/** Level 4: two things in the wrong place (distinct home zones), the backdrop's possible decoy, and five fine things. */
function makeFixScene(rng: Rng, authored: boolean): Scene {
  const first = FIRST[3];
  const backdrop = authored ? first.backdrop : rng.pick<Backdrop>(['kitchen', 'pond', 'beach', 'farm']);
  const pool = FIX_POOLS[backdrop];
  const selected = authored ? first.impossible : rng.shuffle([...pool.impossible]).slice(0, 2);
  const things: Thing[] = [...selected, pool.possible];
  const available = pool.fine.filter((item) => !things.some((thing) => thing.slot === item.slot));
  things.push(...(authored ? available : rng.shuffle(available)).slice(0, 8 - things.length));
  return { backdrop, things };
}

export type DropResult = 'free' | 'miss' | 'wrongZone' | 'fixed';

/**
 * Level 4's judgment of one drop. Off every zone is free. A fine or possible thing on a zone is a miss once per
 * thing before the next fix (`tried`); a wrong thing in the wrong zone is a miss once per thing and zone
 * (`triedMoves`); a wrong thing in its own zone is fixed. The caller clears both sets after a fix.
 */
export function dropResult(
  thing: Thing,
  zone: PlaceZone | undefined,
  tried: Set<Thing>,
  triedMoves: Set<string>,
): { result: DropResult; counted: boolean } {
  if (!zone) return { result: 'free', counted: false };
  if (thing.kind !== 'impossible') {
    const counted = !tried.has(thing);
    tried.add(thing);
    return { result: 'miss', counted };
  }
  if (thing.fix.to === zone) return { result: 'fixed', counted: false };
  const key = `${thing.art}>${zone}`;
  const counted = !triedMoves.has(key);
  triedMoves.add(key);
  return { result: 'wrongZone', counted };
}
