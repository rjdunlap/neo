import {
  fits,
  galaxyValue,
  isGalaxyRule,
  type GalaxyKind,
  type GalaxyRule,
  matterValue,
  MATTER_THINGS,
  type MatterRule,
  type ThingName,
  type Rule,
  type PlantRule,
  type SortCritter,
  type Leaves,
  type Petals,
} from '../../learning/sorting/rules';
import type { CritterName } from '../../art/critter';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Critter Sort: sorting by what you can see, the way scientists and librarians do. Drag critters
 * into a hoop: first one rule (in or out), then two separate hoops, then two overlapping hoops
 * where the middle means "both", and finally, with critters already sorted, work out the rule.
 */
export type SortMode = 'one' | 'two' | 'venn' | 'guess' | 'not' | 'resort' | 'butnot' | 'pick' | 'which';

/** Modes drawn as two overlapping hoops with a middle for "both". */
export const overlaps = (mode: SortMode): boolean => mode === 'venn' || mode === 'pick';

export interface SortPlan {
  mode: SortMode;
  critters: number;
  rounds: number;
  name: string;
  /** A worked example: one critter already sits in each hoop when the round starts (in overlapping hoops, in the middle). */
  example?: boolean;
  /** Exactly this many critters belong in the hoop (Just a few: the example and one more). */
  fitting?: number;
  /** All but one critter start sorted; the newcomer is the only movable one. */
  newcomer?: boolean;
  /** Count the sorted parts, then compare their quantities. */
  count?: boolean;
  /** Little plants grown from one big plant's seeds, or everyday things (Material Match), instead of critters. */
  cast?: 'plants' | 'things' | 'galaxies';
  /** Galaxy shapes: the first round sorts on one hoop and the leaf mat before the rounds of `mode` (see `roundMode`). */
  sortFirst?: boolean;
  /** The third look: some critters wear a scarf and "wearing a scarf" joins the rules this plan may use. */
  scarf?: boolean;
  /** Whose seeds? (level 17): after the sort, the two look-alikes' seed packets tell which grew from the big plant. */
  seeds?: boolean;
}

/** The rules of the two-hoop and harder levels: each fits two animals (or the hat), so a part rarely holds one animal. */
export const RULES: Rule[] = ['hat', 'brown', 'white', 'floppy', 'pointy', 'whiskers'];
/**
 * Just a few (level 6) also uses a colour only one animal wears: with three critters the sorted one and the pig
 * with or without a hat are the pair, so the look to find is plain. Level 1 needs three or more that fit, so it keeps RULES.
 */
/** Plans that draw a scarf also use it as a rule. */
export const rulesFor = (plan: SortPlan): Rule[] => (plan.scarf ? [...RULES, 'scarf'] : RULES);
export const ENTRY_RULES: Rule[] = [...RULES, 'pink', 'orange', 'yellow'];

export const PLANS: SortPlan[] = [
  {
    mode: 'one',
    critters: 5,
    rounds: 2,
    example: true,
    name: 'One hoop, one critter already in: put in every critter that fits the rule (like "wearing a hat")',
  },
  {
    mode: 'two',
    critters: 6,
    rounds: 2,
    example: true,
    name: 'Two hoops with different rules, one critter already in each; some critters fit neither',
  },
  {
    mode: 'venn',
    critters: 6,
    rounds: 2,
    example: true,
    name: 'Overlapping hoops, one critter already in the middle: the middle is for critters that fit both rules',
  },
  { mode: 'guess', critters: 6, rounds: 3, name: 'Already sorted: what is the rule? Pick the right picture' },
  {
    mode: 'not',
    critters: 6,
    rounds: 3,
    example: true,
    name: 'A not hoop, one critter already in: put in every critter that does not fit the picture rule',
  },
  {
    mode: 'one',
    critters: 3,
    rounds: 2,
    example: true,
    fitting: 2,
    name: 'Just a few: three critters, one already in the hoop; which of the other two fits?',
  },
  {
    mode: 'venn',
    critters: 6,
    rounds: 3,
    newcomer: true,
    scarf: true,
    name: 'Where does the new one go? Place one newcomer in a sorted diagram: left, right, both, or neither',
  },
  {
    mode: 'resort',
    critters: 6,
    rounds: 1,
    scarf: true,
    name: 'A new sign: sort six critters into a hoop or onto the leaf mat, then sort the same six again by a new rule',
  },
  {
    mode: 'butnot',
    critters: 6,
    rounds: 2,
    scarf: true,
    name: 'This but not that: one hoop for critters that fit the first sign but not the crossed-out sign; all others go on the leaf mat',
  },
];

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 14, order: [6, 1, 14] },
  prek: { min: 1, max: 14, order: [6, 1, 12, 14, 2, 3, 13] },
  school: { min: 2, max: 17, order: [2, 12, 14, 3, 13, 4, 15, 5, 7, 8, 9, 10, 11, 16, 17] },
};

// Existing plan IDs never move: 10 and 11 sit beside PLANS rather than in it.
/** Pick the signs (level 10): she taps two of three offered signs onto the overlapping hoops, then sorts by them. */
export const PICK_PLAN: SortPlan = {
  mode: 'pick',
  critters: 6,
  rounds: 2,
  scarf: true,
  name: 'Pick the signs: choose two of three pictured signs for the overlapping hoops, then sort six critters by your own rules',
};
export const COUNT_PLAN: SortPlan = {
  mode: 'two',
  critters: 6,
  rounds: 2,
  count: true,
  name: 'How many? Sort six critters, tap to count each hoop and the leaf mat aloud, then choose the part with more',
};
// Same Kind, Different Sprouts: every plant belongs to the family; only the hoop changes.
export const SPROUT_PLANS: Record<12 | 13, SortPlan> = {
  12: {
    mode: 'one',
    critters: 4,
    rounds: 2,
    example: true,
    cast: 'plants',
    name: 'Like the big plant: one hoop, one little plant already in; put in every little plant that shares the big plant\u2019s pictured feature',
  },
  13: {
    mode: 'venn',
    critters: 6,
    rounds: 2,
    example: true,
    cast: 'plants',
    name: 'Same and different: overlapping hoops for the big plant\u2019s leaves and petal marks; the middle is both, the leaf mat is different both ways',
  },
};
/** Material Match (level 14): four everyday things and one property sign; picking a thing up shows its property. */
export const MATTER_PLAN: SortPlan = {
  mode: 'one',
  critters: 4,
  rounds: 2,
  example: true,
  cast: 'things',
  name: 'Material Match: pick things up to see if they are soft, hard, bendy or see-through; put the ones like the sign in the hoop',
};
/** Galaxy shapes (level 15): sort invented galaxy pictures by shape, then guess the rule of sorted ones. */
export const GALAXY_PLAN: SortPlan = {
  mode: 'guess',
  critters: 6,
  rounds: 3,
  cast: 'galaxies',
  sortFirst: true,
  name: 'Galaxy shapes: sort galaxy pictures by arms, a bar, a smooth oval or no set shape, then guess the rule; one seen edge-on fits either way',
};
/**
 * Which Example? (level 16): two signs both fit three sorted critters; she taps the one waiting critter that the two
 * signs would put in different places (docs/definitions/critter-sort-which-example.md).
 */
export const WHICH_PLAN: SortPlan = {
  mode: 'which',
  critters: 6,
  rounds: 3,
  scarf: true,
  name: 'Which Example? Two signs fit these critters; tap the critter that tells them apart',
};
/**
 * Whose seeds? (level 17): four little plants sorted by the big plant's leaves and petal marks, then a packet check on
 * the two look-alikes from the middle (docs/definitions/same-kind-different-sprouts.md#whose-seeds-school-level-17).
 */
export const SEEDS_PLAN: SortPlan = {
  mode: 'venn',
  critters: 4,
  rounds: 2,
  cast: 'plants',
  seeds: true,
  name: 'Whose seeds? Sort four little plants by the big plant\u2019s leaves and petals, then use the seed packets to tell which look-alike grew from its seeds',
};
export const planFor = (level: number) =>
  level === 17
    ? SEEDS_PLAN
    : level === 16
      ? WHICH_PLAN
      : level === 15
        ? GALAXY_PLAN
        : level === 10
          ? PICK_PLAN
          : level === 11
            ? COUNT_PLAN
            : level === 12 || level === 13
              ? SPROUT_PLANS[level]
              : level === 14
                ? MATTER_PLAN
                : PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** The signs of Material Match by band: preschool meets the touch words first. */
export const matterSigns = (band: string): MatterRule[] =>
  band === 'preschool' ? ['soft', 'hard'] : ['soft', 'hard', 'bendy', 'seethrough'];

/**
 * A Material Match round: a sign (never the one in `avoid`), then four different things that are each definite for it,
 * two or three of which fit (the worked example among them) and at least one of which does not.
 */
export function makeThingRound(plan: SortPlan, rng: Rng, band: string, avoid?: string): SortRound {
  const signs = matterSigns(band).filter((r) => r !== avoid);
  for (;;) {
    const rule = rng.pick(signs);
    const pool = (Object.keys(MATTER_THINGS) as ThingName[]).filter((k) => matterValue(k, rule) !== null);
    const things = rng.shuffle(pool).slice(0, plan.critters);
    const fitting = things.filter((k) => matterValue(k, rule)).length;
    if (fitting < 2 || fitting > 3) continue;
    return { rules: [rule], critters: things.map((kind) => ({ kind: 'cow', hat: false, thing: { kind } })) };
  }
}

const GALAXY_SIGNS: GalaxyRule[] = ['arms', 'bar', 'oval', 'patchy'];
const DEFINITE: GalaxyKind[] = ['spiral', 'barred', 'oval', 'patchy'];

function newGalaxy(kind: GalaxyKind, rng: Rng): SortCritter {
  return {
    kind: 'cow',
    hat: false,
    galaxy: {
      kind,
      turn: rng.range(0, Math.PI * 2),
      size: rng.range(0.85, 1),
      tint: rng.chance(0.5) ? 1 : 0,
    },
  };
}

/**
 * A Galaxy shapes round. Round 0 sorts: the sign is arms or bar, exactly one galaxy is seen edge-on (right in the hoop
 * or on the mat), at least two definite galaxies fit and two do not, three or more kinds, a plain spiral under bar and
 * an oval or patchy one under arms. Later rounds guess: six sorted galaxies (two or more in the hoop and out of it, at
 * most one edge-on, placed either way by the rng), and exactly one of the three offered signs is consistent.
 */
export function makeGalaxyRound(plan: SortPlan, rng: Rng, round: number, avoid?: string): SortRound {
  for (;;) {
    if (round === 0) {
      const rule = rng.pick(['arms', 'bar'] as GalaxyRule[]);
      const kinds: GalaxyKind[] = ['edge'];
      for (let i = 1; i < plan.critters; i++) kinds.push(rng.pick(DEFINITE));
      const definite = kinds.filter((k) => k !== 'edge');
      const fitting = definite.filter((k) => galaxyValue(k, rule)).length;
      if (fitting < 2 || definite.length - fitting < 2 || new Set(kinds).size < 3) continue;
      if (rule === 'bar' && !kinds.includes('spiral')) continue;
      if (rule === 'arms' && !kinds.includes('oval') && !kinds.includes('patchy')) continue;
      return { rules: [rule], critters: rng.shuffle(kinds).map((k) => newGalaxy(k, rng)) };
    }
    const rule = rng.pick(GALAXY_SIGNS);
    if (rule === avoid) continue;
    const kinds: GalaxyKind[] = [];
    for (let i = 0; i < plan.critters; i++) kinds.push(rng.pick([...DEFINITE, 'edge']));
    if (kinds.filter((k) => k === 'edge').length > 1) continue;
    const critters = kinds.map((k) => newGalaxy(k, rng));
    const placed: Place[] = kinds.map((k) => {
      const v = galaxyValue(k, rule);
      return (v === null ? rng.chance(0.5) : v) ? 'left' : 'out';
    });
    const inside = placed.filter((p) => p === 'left').length;
    if (inside < 2 || plan.critters - inside < 2) continue;
    const wrong = GALAXY_SIGNS.filter((r) => r !== rule && !consistent(critters, placed, r));
    if (wrong.length < 2) continue;
    const options = rng.shuffle([rule, ...rng.shuffle(wrong).slice(0, 2)]);
    return { rules: [rule], critters, placed, options };
  }
}

const KINDS: CritterName[] = ['cow', 'duck', 'pig', 'cat', 'bear', 'dog', 'bunny'];

/** Rules that never overlap make sense as two separate hoops; overlapping hoops need some critters in both. */
export const SEPARATE: [Rule, Rule][] = [
  ['brown', 'white'],
  ['floppy', 'pointy'],
  ['brown', 'pointy'],
];
export const OVERLAPPING: [Rule, Rule][] = [
  ['hat', 'brown'],
  ['hat', 'whiskers'],
  ['floppy', 'white'],
  ['whiskers', 'white'],
  ['brown', 'floppy'],
  ['hat', 'pointy'],
];

/** Extra overlapping pairs on the plans that draw a scarf. */
export const SCARF_OVERLAPPING: [Rule, Rule][] = [
  ['scarf', 'brown'],
  ['scarf', 'whiskers'],
  ['scarf', 'white'],
  ['hat', 'scarf'],
];

/**
 * The pet's lessons (docs/definitions/pet-lessons.md). Level 6 is the first sorting for preschool and pre-K (one sign, one
 * hoop); level 2 is school's first level and pre-K's first with two signs and the leaf mat. The pet checks each critter
 * against the sign out loud and places it; the last critter is hers. Rules and critters are fixed and small: the hat
 * (drawn on the critter) for one hoop, and brown and white (never both) for two.
 */
export const CRITTER_LESSONS = [6, 2] as const;
export const SORT_LESSONS: Record<
  (typeof CRITTER_LESSONS)[number],
  { rules: Rule[]; critters: SortCritter[] }
> = {
  6: {
    rules: ['hat'],
    critters: [
      { kind: 'duck', hat: true },
      { kind: 'pig', hat: false },
      { kind: 'cat', hat: true },
    ],
  },
  2: {
    rules: ['brown', 'white'],
    critters: [
      { kind: 'bear', hat: false },
      { kind: 'bunny', hat: false },
      { kind: 'duck', hat: false },
      { kind: 'dog', hat: false },
    ],
  },
};

/** Where a critter belongs: in the left hoop, the right hoop, both (the middle) or neither. */
export type Place = 'left' | 'right' | 'both' | 'out';

export function placeOf(c: SortCritter, rules: Rule[], not: boolean | 'butnot' = false): Place {
  if (not === 'butnot') return fits(c, rules[0]) && !fits(c, rules[1]) ? 'left' : 'out';
  const a = not ? !fits(c, rules[0]) : fits(c, rules[0]);
  const b = rules[1] ? fits(c, rules[1]) : false;
  return a && b ? 'both' : a ? 'left' : b ? 'right' : 'out';
}

/** The mode a round plays: a sort-first plan's first round is one hoop and the leaf mat, as A new sign's first pass. */
export const roundMode = (plan: SortPlan, round: number): SortMode =>
  plan.sortFirst && round === 0 ? 'resort' : plan.mode;

/** A galaxy whose picture cannot settle the round's first sign (seen from its edge, under arms or bar). */
export const undecided = (c: SortCritter, rules: readonly Rule[]): boolean =>
  !!c.galaxy && !!rules[0] && isGalaxyRule(rules[0]) && galaxyValue(c.galaxy.kind, rules[0]) === null;

/**
 * The one judge of a drop: its place, or, for a galaxy the picture cannot settle, the hoop or the leaf mat alike.
 * For critters, plants and things this is exactly the `placeOf` comparison.
 */
export function accepts(
  c: SortCritter,
  rules: Rule[],
  place: Place,
  not: boolean | 'butnot' = false,
): boolean {
  if (place === placeOf(c, rules, not)) return true;
  return undecided(c, rules) && (place === 'left' || place === 'out');
}

/** Whether a sorted guess diagram fits a sign, counting only galaxies (or critters) the picture settles. */
export function consistent(critters: readonly SortCritter[], placed: readonly Place[], rule: Rule): boolean {
  return critters.every((c, i) => undecided(c, [rule]) || (placed[i] === 'left') === fits(c, rule));
}

export interface SortRound {
  /** A guess round's diagram when a picture could sit either way (Galaxy shapes); otherwise each `placeOf`. */
  placed?: Place[];
  rules: Rule[];
  critters: SortCritter[];
  /** 'guess': the true rule and two others offered (one hoop). */
  options?: Rule[];
  /** A second pictured rule for the same critters in A new sign. */
  nextRule?: Rule;
  /** Index of the single newcomer in an otherwise sorted diagram. */
  newcomer?: number;
  /** Plant levels: the big plant's features, and the one petal colour the whole family shares. */
  parent?: { leaves: Leaves; petals: Petals };
  petalColor?: number;
  /** Whose seeds?: each little plant's recorded seed packet, kept apart from the features it is sorted by. */
  sources?: SeedSource[];
  /** Whose seeds?: the neighbour plant pictured on its packet (other leaves and other petal marks than the big plant). */
  neighbour?: { leaves: Leaves; petals: Petals };
  /** Whose seeds?: the two look-alikes from the middle, in the order their cards stand in the packet check. */
  packets?: [number, number];
}

export type SeedSource = 'big' | 'neighbour';

interface SeedPlant {
  leaves: Leaves;
  petals: Petals;
  source: SeedSource;
}

/**
 * The two fixed cases of Whose seeds?, in play order. In each, two look-alikes (A, B) fit both signs and go in the
 * middle, exactly one of them from the big plant's seeds; C matches one sign and D neither, both still from the big plant.
 */
export const SEED_CASES: { parent: { leaves: Leaves; petals: Petals }; plants: SeedPlant[] }[] = [
  {
    parent: { leaves: 'round', petals: 'spotted' },
    plants: [
      { leaves: 'round', petals: 'spotted', source: 'big' },
      { leaves: 'round', petals: 'spotted', source: 'neighbour' },
      { leaves: 'round', petals: 'plain', source: 'big' },
      { leaves: 'pointy', petals: 'plain', source: 'big' },
    ],
  },
  {
    parent: { leaves: 'pointy', petals: 'plain' },
    plants: [
      { leaves: 'pointy', petals: 'plain', source: 'neighbour' },
      { leaves: 'pointy', petals: 'plain', source: 'big' },
      { leaves: 'round', petals: 'plain', source: 'big' },
      { leaves: 'round', petals: 'spotted', source: 'big' },
    ],
  },
];

const leafRuleOf = (leaves: Leaves): PlantRule => (leaves === 'round' ? 'round' : 'pointyleaf');
const otherLeaves = (leaves: Leaves): Leaves => (leaves === 'round' ? 'pointy' : 'round');
const otherPetals = (petals: Petals): Petals => (petals === 'spotted' ? 'plain' : 'spotted');

/**
 * A Whose seeds? round for case `index` (0 or 1): the left hoop is the big plant's leaf shape and the right its petal
 * marks. A seeded shuffle places the four pots on the grass, gives them different pot designs (never the big plant's),
 * picks the family's petal colour and orders the two packet cards. Hoop places come only from the signs; the packet
 * answer only from `sources`.
 */
export function makeSeedRound(rng: Rng, index: number): SortRound {
  const data = SEED_CASES[Math.min(SEED_CASES.length - 1, Math.max(0, index))];
  const { parent } = data;
  const pots = rng.shuffle([0, 1, 2, 3, 4]);
  const plants = rng.shuffle(data.plants.map((p, i) => ({ ...p, pot: pots[i] })));
  const critters: SortCritter[] = plants.map(({ leaves, petals, pot }) => ({
    kind: 'cow',
    hat: false,
    plant: { leaves, petals, pot },
  }));
  const rules: Rule[] = [leafRuleOf(parent.leaves), parent.petals];
  const twins = critters.map((_, i) => i).filter((i) => placeOf(critters[i], rules) === 'both');
  return {
    rules,
    critters,
    parent: { ...parent },
    petalColor: rng.int(0, 2),
    sources: plants.map((p) => p.source),
    neighbour: { leaves: otherLeaves(parent.leaves), petals: otherPetals(parent.petals) },
    packets: rng.shuffle(twins) as [number, number],
  };
}

/** The look-alike that grew from the big plant's seeds: read from the recorded packets, never from the picture. */
export const seedAnswer = (round: SortRound): number =>
  round.packets!.find((i) => round.sources![i] === 'big')!;

/**
 * A family of little plants for levels 12-13. Level 12 shows one of the big plant's features on a single sign (a petal
 * mark in one round and a leaf shape in the other); level 13 shows both on overlapping signs. Two or three of the four
 * level-12 plants share the sign (the example included) and at least one differs; level 13 fills all four parts.
 */
export function makePlantRound(plan: SortPlan, rng: Rng, avoid?: string): SortRound {
  for (;;) {
    const parent = {
      leaves: rng.pick(['round', 'pointy'] as Leaves[]),
      petals: rng.pick(['spotted', 'plain'] as Petals[]),
    };
    const leafRule: PlantRule = parent.leaves === 'round' ? 'round' : 'pointyleaf';
    let rules: Rule[];
    if (plan.mode === 'venn') {
      rules = [leafRule, parent.petals];
      if (rng.chance(0.5)) rules.reverse();
    } else {
      // The second round shows the other kind of feature from the first.
      const petalNow = avoid ? !['spotted', 'plain'].includes(avoid) : rng.chance(0.5);
      rules = [petalNow ? parent.petals : leafRule];
    }
    if (rules.join() === avoid) continue;
    const plants: SortCritter[] = [];
    for (let i = 0; i < plan.critters; i++) {
      plants.push({
        kind: 'cow',
        hat: false,
        plant: {
          leaves: rng.pick(['round', 'pointy'] as Leaves[]),
          petals: rng.pick(['spotted', 'plain'] as Petals[]),
          pot: rng.int(0, 5),
        },
      });
    }
    const key = (c: SortCritter) => `${c.plant!.leaves}${c.plant!.petals}${c.plant!.pot}`;
    if (new Set(plants.map(key)).size < plants.length) continue;
    const places = plants.map((c) => placeOf(c, rules));
    if (plan.mode === 'venn') {
      if (!(['left', 'right', 'both', 'out'] as Place[]).every((p) => places.includes(p))) continue;
    } else {
      const matching = places.filter((p) => p !== 'out').length;
      if (matching < 2 || matching > 3) continue;
    }
    return { rules, critters: plants, parent, petalColor: rng.int(0, 2) };
  }
}

/** A random critter; the scarf is drawn from the rng only on plans that use it, so older plans deal as they always did. */
function newCritter(plan: SortPlan, rng: Rng): SortCritter {
  const critter: SortCritter = { kind: rng.pick(KINDS), hat: rng.chance(0.4) };
  if (plan.scarf) critter.scarf = rng.chance(0.4);
  return critter;
}

/** A round where every place in play gets at least one critter, so each part of the diagram matters. */
export function makeRound(plan: SortPlan, rng: Rng, avoid?: string): SortRound {
  for (;;) {
    let rules: Rule[];
    if (plan.mode === 'two') rules = [...rng.pick(SEPARATE)];
    else if (plan.mode === 'venn' || plan.mode === 'butnot')
      rules = [...rng.pick(plan.scarf ? [...OVERLAPPING, ...SCARF_OVERLAPPING] : OVERLAPPING)];
    else rules = [rng.pick(plan.mode === 'one' && plan.fitting ? ENTRY_RULES : rulesFor(plan))];
    if (rng.chance(0.5)) rules.reverse();
    if (rules.join() === avoid) continue;
    const critters: SortCritter[] = [];
    for (let i = 0; i < plan.critters; i++) critters.push(newCritter(plan, rng));
    const key = (c: SortCritter) => `${c.kind}${c.hat}${!!c.scarf}`;
    if (new Set(critters.map(key)).size < critters.length) continue;
    const not = plan.mode === 'butnot' ? 'butnot' : plan.mode === 'not';
    const places = new Set(critters.map((c) => placeOf(c, rules, not)));
    const needed: Place[] =
      plan.mode === 'two'
        ? ['left', 'right', 'out']
        : plan.mode === 'venn'
          ? ['left', 'right', 'both', 'out']
          : ['left', 'out'];
    if (!needed.every((p) => places.has(p))) continue;
    // Both tempting A-and-B exclusions and critters matching neither must be visible.
    if (
      plan.mode === 'butnot' &&
      (!critters.some((c) => fits(c, rules[0]) && fits(c, rules[1])) ||
        !critters.some((c) => !fits(c, rules[0]) && !fits(c, rules[1])))
    )
      continue;
    // Three distinct, small quantities (1, 2, 3) keep counting targets roomy and "more" clear.
    if (plan.count && new Set(COUNT_PARTS.map((p) => countParts(critters, rules)[p])).size !== 3) continue;
    const bound = critters.filter((c) => placeOf(c, rules, not) !== 'out').length;
    // Just a few: two to sort after the example, one of which fits.
    if (plan.fitting && bound !== plan.fitting) continue;
    // Otherwise the examples still leave at least two critters for her to carry into a hoop.
    if (plan.example && !plan.fitting && bound - examplePlaces(plan.mode).length < 2) continue;
    if (plan.mode === 'resort') {
      const choices = rulesFor(plan).filter(
        (rule) =>
          critters.some((c) => fits(c, rule)) &&
          critters.some((c) => !fits(c, rule)) &&
          critters.some((c) => fits(c, rule) !== fits(c, rules[0])),
      );
      if (!choices.length) continue;
      return { rules, critters, nextRule: rng.pick(choices) };
    }
    if (plan.mode === 'guess') {
      // Two other rules that would sort these critters differently, so only one rule fits.
      const others = rng.shuffle(
        rulesFor(plan).filter(
          (r) => r !== rules[0] && critters.some((c) => fits(c, r) !== fits(c, rules[0])),
        ),
      );
      if (others.length < 2) continue;
      return { rules, critters, options: rng.shuffle([rules[0], ...others.slice(0, 2)]) };
    }
    if (plan.newcomer) {
      // Removing it must leave a visible example in every region, including neither.
      const candidates = critters
        .map((c, i) => ({ i, place: placeOf(c, rules) }))
        .filter(({ place }) => critters.filter((c) => placeOf(c, rules) === place).length > 1);
      return { rules, critters, newcomer: rng.pick(candidates).i };
    }
    return { rules, critters };
  }
}

/** Whether two rules would put this critter in different places (in the hoop under one, on the leaf mat under the other). */
export const separates = (c: SortCritter, a: Rule, b: Rule): boolean => fits(c, a) !== fits(c, b);

/** Every distinct critter of a scarf plan: seven kinds, with or without a hat, with or without a scarf. */
const ALL_SCARFED: SortCritter[] = KINDS.flatMap((kind) =>
  [false, true].flatMap((hat) => [false, true].map((scarf) => ({ kind, hat, scarf }))),
);

/** The critters sorted before a Which Example? round's three waiting ones. */
export const WHICH_SORTED = 3;

/**
 * A Which Example? round: an overlapping pair of signs (never the unordered pair in `avoid`), one of them secretly the
 * hoop's rule. Three critters start sorted, one or two in the hoop (fitting both signs) and the rest on the leaf mat
 * (fitting neither), so both signs explain the sort. Three more wait on the grass: exactly one that the signs split
 * (`separates`), one that fits both and one that fits neither. `placed` holds the three sorted places; `options` holds
 * the two signs as shown; `rules[0]` is the true rule.
 */
export function makeWhichRound(rng: Rng, avoid?: string): SortRound {
  const pairs = [...OVERLAPPING, ...SCARF_OVERLAPPING].filter((p) => offerKey(p) !== avoid);
  const [r0, r1] = rng.pick(pairs);
  const [trueRule, tieRule] = rng.chance(0.5) ? [r0, r1] : [r1, r0];
  const region = (a: boolean, b: boolean) =>
    rng.shuffle(ALL_SCARFED.filter((c) => fits(c, trueRule) === a && fits(c, tieRule) === b));
  const both = region(true, true);
  const neither = region(false, false);
  const inside = rng.chance(0.5) ? 1 : 2;
  const sorted = [...both.slice(0, inside), ...neither.slice(0, WHICH_SORTED - inside)];
  // The telling critter lands in the hoop (only the true rule fits it) or on the leaf mat (only the other one does).
  const answer = rng.pick(rng.chance(0.5) ? region(true, false) : region(false, true));
  const loose = rng.shuffle([answer, both[inside], neither[WHICH_SORTED - inside]]);
  return {
    rules: [trueRule],
    critters: [...sorted, ...loose].map((c) => ({ ...c })),
    placed: sorted.map((c) => (fits(c, trueRule) ? 'left' : 'out')),
    options: rng.shuffle([trueRule, tieRule]),
  };
}

/** The index of the one waiting critter that tells a Which Example? round's two signs apart. */
export const whichAnswer = (round: SortRound): number =>
  round.critters.findIndex((c, i) => i >= WHICH_SORTED && separates(c, round.options![0], round.options![1]));

/** The offered set of a Pick the signs round, order-free, so the next round can avoid it. */
export const offerKey = (options: readonly Rule[]): string => [...options].sort().join();

/**
 * Whether two signs she might pick make a sort worth doing for these critters: each hoop gets a critter, the leaf mat
 * gets one, and the two signs split the group differently. The middle may still be empty; that is a true answer.
 */
export function pairWorks(critters: readonly SortCritter[], a: Rule, b: Rule): boolean {
  return (
    critters.some((c) => fits(c, a)) &&
    critters.some((c) => fits(c, b)) &&
    critters.some((c) => !fits(c, a) && !fits(c, b)) &&
    critters.some((c) => fits(c, a) !== fits(c, b))
  );
}

/**
 * Pick the signs: six different critters and three offered signs, where every pair she could choose works
 * (`pairWorks`). `rules` stays empty until she chooses; the scene fills it in board order.
 */
export function makePickRound(plan: SortPlan, rng: Rng, avoid?: string): SortRound {
  for (;;) {
    const critters: SortCritter[] = [];
    for (let i = 0; i < plan.critters; i++) critters.push(newCritter(plan, rng));
    const key = (c: SortCritter) => `${c.kind}${c.hat}${!!c.scarf}`;
    if (new Set(critters.map(key)).size < critters.length) continue;
    const options = rng.shuffle([...rulesFor(plan)]).slice(0, 3);
    if (offerKey(options) === avoid) continue;
    const pairs: [Rule, Rule][] = [
      [options[0], options[1]],
      [options[0], options[2]],
      [options[1], options[2]],
    ];
    if (!pairs.every(([a, b]) => pairWorks(critters, a, b))) continue;
    return { rules: [], critters, options };
  }
}

/** The ghost finger's choice of signs: a seeded random two of the three offered, in board order. */
export function pickOrder(round: SortRound, rng: Rng): [Rule, Rule] {
  const [a, b] = rng.shuffle([...round.options!]);
  return [a, b];
}

/** Where a worked example's critters start: one in each hoop, but only the middle when the hoops overlap. */
export const examplePlaces = (mode: SortMode): Place[] =>
  mode === 'two'
    ? ['left', 'right']
    : mode === 'venn'
      ? ['both']
      : mode === 'guess' || mode === 'pick' || mode === 'which'
        ? []
        : ['left'];

/** The critters that start already sorted in a worked-example round: the first one belonging in each example place. */
export function exampleIndices(plan: SortPlan, round: SortRound, index = 0): number[] {
  const mode = roundMode(plan, index);
  if (!plan.example && !(plan.sortFirst && index === 0)) return [];
  const not = mode === 'butnot' ? 'butnot' : mode === 'not';
  return examplePlaces(mode).map((place) =>
    round.critters.findIndex((c) => placeOf(c, round.rules, not) === place),
  );
}

/** The younger one-hoop entries keep their free leave-it-out choice. */
export const hasNeitherMat = (mode: SortMode): boolean =>
  mode === 'two' ||
  overlaps(mode) ||
  mode === 'not' ||
  mode === 'resort' ||
  mode === 'butnot' ||
  mode === 'which';

/** The critter the hint points at: the one she just missed, including the mat when it is in play. */
export function hintFor<S extends { c: SortCritter; placed: Place | null }>(
  sorters: readonly S[],
  missed: S,
  rules: readonly Rule[],
  not: boolean | 'butnot' = false,
  mat = false,
): S | null {
  if (mat)
    return missed.placed
      ? (sorters.find((s) => !s.placed && !undecided(s.c, rules)) ?? sorters.find((s) => !s.placed) ?? null)
      : missed;
  if (placeOf(missed.c, [...rules], not) !== 'out') return missed;
  return sorters.find((x) => !x.placed && placeOf(x.c, [...rules], not) !== 'out') ?? null;
}

/** How big a hoop is. */
export const HOOP_R = 150;

export interface Point {
  x: number;
  y: number;
}

/** Hoop centers: one hoop in the middle, two apart, or two overlapping. */
export function hoopCenters(mode: SortMode, hoops: number, v: { w: number; h: number }): Point[] {
  const y = v.h * 0.42;
  if (hoops === 1) return [{ x: v.w / 2, y }];
  const gap = overlaps(mode) ? 210 : 360;
  return [
    { x: v.w / 2 - gap / 2, y },
    { x: v.w / 2 + gap / 2, y },
  ];
}

/**
 * Which part of the diagram a critter let go at (x, y) lands in. A critter's origin is its feet, 50 units below the
 * middle of the body, so the hoops are measured from 50 above the drop.
 */
export function placeAt(centers: readonly Point[], x: number, y: number): Place {
  const inA = Math.hypot(x - centers[0].x, y - 50 - centers[0].y) < HOOP_R;
  const inB = centers[1] ? Math.hypot(x - centers[1].x, y - 50 - centers[1].y) < HOOP_R : false;
  return inA && inB ? 'both' : inA ? 'left' : inB ? 'right' : 'out';
}

/** A wide leaf mat below the hoops, clear of the loose critters and corner guide. */
export function neitherMat(centers: readonly Point[]): Point {
  return { x: (centers[0].x + centers[centers.length - 1].x) / 2, y: centers[0].y + HOOP_R + 85 };
}

export const MAT_RX = 170;
export const MAT_RY = 60;

/** Bare grass is a free put-down; only the pictured mat is an explicit outside answer. */
export function sortPlaceAt(centers: readonly Point[], mode: SortMode, x: number, y: number): Place | null {
  const hoop = placeAt(centers, x, y);
  if (hoop !== 'out' || !hasNeitherMat(mode)) return hoop === 'out' ? null : hoop;
  const mat = neitherMat(centers);
  return ((x - mat.x) / MAT_RX) ** 2 + ((y - 50 - mat.y) / MAT_RY) ** 2 <= 1 ? 'out' : null;
}

/** A good spot inside a part of the diagram for a critter's feet (`k` spreads several apart; 1 is the middle of the part). */
export function spotFor(centers: readonly Point[], mode: SortMode, place: Place, k = 0): Point {
  if (place === 'out') {
    const mat = neitherMat(centers);
    return { x: mat.x + (k % 4) * 64 - 96, y: mat.y + 50 };
  }
  const jitter = (k % 3) * 64 - 64;
  if (place === 'both') return { x: (centers[0].x + centers[1].x) / 2, y: centers[0].y + 40 + jitter * 0.6 };
  const c = centers[place === 'right' ? 1 : 0];
  const out = centers.length === 2 && overlaps(mode) ? (place === 'right' ? 70 : -70) : 0;
  return { x: c.x + out + jitter, y: c.y + 50 + (k > 2 ? -70 : 0) };
}

/**
 * What a capable child does next: carry the first critter still on the grass that belongs in a hoop to the middle of
 * its part of the diagram, including the leaf mat where present. The ghost finger follows this.
 */
export function nextToSort<S extends { c: SortCritter; placed: Place | null }>(
  sorters: readonly S[],
  rules: readonly Rule[],
  not: boolean | 'butnot' = false,
  mat = false,
): { who: S; place: Place } | undefined {
  // A galaxy the picture cannot settle waits until last, and then goes on the mat.
  for (const last of [false, true])
    for (const who of sorters) {
      if (undecided(who.c, rules) !== last) continue;
      const place = placeOf(who.c, [...rules], not);
      if (!who.placed && (mat || place !== 'out')) return { who, place };
    }
  return undefined;
}

/** In the "what is the rule?" round, the picture the ghost finger taps. */
export const ruleToTap = (round: SortRound): Rule => round.rules[0];

/** Disjoint parts of How many?: the outside mat counts too. */
export const COUNT_PARTS = ['left', 'right', 'out'] as const;
export type CountPart = (typeof COUNT_PARTS)[number];
export function countParts(critters: readonly SortCritter[], rules: Rule[]): Record<CountPart, number> {
  const counts = { left: 0, right: 0, out: 0 };
  for (const c of critters) {
    const place = placeOf(c, rules);
    if (place !== 'both') counts[place]++;
  }
  return counts;
}
export function morePart(counts: Record<CountPart, number>): CountPart | null {
  const ranked = [...COUNT_PARTS].sort((a, b) => counts[b] - counts[a]);
  return counts[ranked[0]] > counts[ranked[1]] ? ranked[0] : null;
}

/** Separate 100-unit touch targets for the counted critters, within their own part. */
export function countSpot(centers: readonly Point[], place: CountPart, k: number, total: number): Point {
  if (place === 'out') {
    const mat = neitherMat(centers);
    return { x: mat.x + (k - (total - 1) / 2) * 112, y: mat.y + 50 };
  }
  const c = centers[place === 'left' ? 0 : 1];
  return total === 3 && k === 2
    ? { x: c.x, y: c.y - 50 }
    : { x: c.x + (k - (Math.min(total, 2) - 1) / 2) * 112, y: c.y + 70 };
}
