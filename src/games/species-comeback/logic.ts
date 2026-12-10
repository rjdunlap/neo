import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Species Comeback's rules: a family tree of the island's (invented) pond turtles, the one pairing rule (no close family),
 * an exact solver over every plan, the one-step help, the spring hatch and the release sites.
 * See docs/definitions/species-comeback.md.
 */

export type Sex = 'f' | 'm';
export type Pair = readonly [number, number];
export type Plan = readonly Pair[];

export interface Turtle {
  id: number;
  name: string;
  sex: Sex;
  /** Both parents' ids, or null for a founder. */
  parents: readonly [number, number] | null;
  /** 0 founders, 1 their young, 2 the third generation, 3 this spring's hatchlings. */
  gen: number;
  /** Index into the shell tints. */
  tint: number;
}

export interface Tree {
  turtles: Turtle[];
  /** Young pairs who nested in an earlier spring: their turtles are not candidates. */
  nested: Pair[];
  /**
   * Level 5: the young released last year, one per site in the round's site order (`residents[i]` lives at `sites[i]`).
   * They are not candidates, and a nest is allowed only when its young have no close family at one of the sites at least.
   */
  residents?: readonly number[];
}

export interface ComebackPlan {
  level: number;
  name: string;
  founders: number;
  /** How many young the founder families have, by family, before shuffling. */
  young: readonly number[];
  /** Third-generation turtles under the one young pair that already nested (0 at level 1). */
  third: readonly [number, number];
  /** 1: siblings are close family. 2: cousins, aunts and uncles too. */
  depth: 1 | 2;
  target: number;
  /** Levels 3 and 4: after Spring, pick the release site. */
  site: boolean;
  /**
   * Level 4: the keeper offers two finished plans and a note about this year. Two young pairs nested before, `depth` is the
   * rule both plans follow, and `target` is unused: the round's target is the size of the plan that fits the note.
   */
  keeper: boolean;
  /**
   * Level 5: level 4's tree with two of the free young released last year, one at each of the two suiting sites. A nest's
   * young must have a site with no close family; after Spring each brood goes to one.
   */
  residents: boolean;
}

export const PLANS: readonly ComebackPlan[] = [
  {
    level: 1,
    name: 'Not brothers and sisters',
    founders: 2,
    young: [3, 2],
    third: [0, 0],
    depth: 1,
    target: 2,
    site: false,
    keeper: false,
    residents: false,
  },
  {
    level: 2,
    name: 'Not cousins either',
    founders: 3,
    young: [3, 2, 2],
    third: [2, 3],
    depth: 2,
    target: 3,
    site: false,
    keeper: false,
    residents: false,
  },
  {
    level: 3,
    name: 'Where will they live?',
    founders: 3,
    young: [3, 2, 2],
    third: [2, 3],
    depth: 2,
    target: 3,
    site: true,
    keeper: false,
    residents: false,
  },
  {
    level: 4,
    name: 'Two plans',
    founders: 4,
    young: [3, 2, 2, 2],
    third: [2, 2],
    depth: 1,
    target: 0,
    site: true,
    keeper: true,
    residents: false,
  },
  {
    level: 5,
    name: 'Two release sites',
    founders: 4,
    young: [3, 2, 2, 2],
    third: [2, 2],
    depth: 2,
    target: 3,
    site: true,
    keeper: false,
    residents: true,
  },
];

/** Lantern Lake: levels 1–4 (docs/definitions/species-comeback.md) and level 5 (species-comeback-5.md). */
export const LEVELS: BandLevels = { grownup: { min: 1, max: 5 } };

/** Levels 4 and 5 draw the larger tree: four founder families, two earlier nests and the six extra names. */
const bigTree = (p: ComebackPlan) => p.keeper || p.residents;

export const planFor = (level: number): ComebackPlan => PLANS.find((p) => p.level === level) ?? PLANS[0];

/** Names for the tree; never the island's named friends. */
export const NAMES = [
  'Pebble',
  'Moss',
  'Fern',
  'Reed',
  'Willow',
  'Brook',
  'Sorrel',
  'Thistle',
  'Bramble',
  'Dune',
  'Lichen',
  'Marsh',
  'Pine',
  'Ash',
  'Sage',
  'Flint',
] as const;
/** Six more for the tree of twenty-one (levels 4 and 5); levels 1–3 draw from NAMES alone, so their seeded trees keep their names. */
export const MORE_NAMES = ['Alder', 'Burr', 'Teasel', 'Yarrow', 'Gorse', 'Larch'] as const;
/** Hatchlings' names, so a spring never runs out. */
export const HATCHLING_NAMES = [
  'Rush',
  'Sedge',
  'Briar',
  'Tansy',
  'Rowan',
  'Heath',
  'Cress',
  'Juniper',
] as const;
export const TINTS = 6;

/* ---------------------------------------------------------------------------------------------- */
/* Kin and pairs                                                                                   */
/* ---------------------------------------------------------------------------------------------- */

export const byId = (tree: Tree, id: number): Turtle => {
  const t = tree.turtles.find((x) => x.id === id);
  if (!t) throw new Error(`no turtle ${id}`);
  return t;
};

/** A turtle's parents (depth 1), and grandparents too (depth 2), inside the tree. */
export function ancestors(tree: Tree, id: number, depth: number): Set<number> {
  const out = new Set<number>();
  let layer = [id];
  for (let d = 0; d < depth; d++) {
    const next: number[] = [];
    for (const t of layer)
      for (const p of byId(tree, t).parents ?? []) {
        out.add(p);
        next.push(p);
      }
    layer = next;
  }
  return out;
}

/** Close family: they share a parent (depth 1) or a parent or grandparent (depth 2), or one is the other's. */
export function kin(tree: Tree, a: number, b: number, depth: number): boolean {
  const aa = ancestors(tree, a, depth),
    bb = ancestors(tree, b, depth);
  if (aa.has(b) || bb.has(a)) return true;
  for (const x of aa) if (bb.has(x)) return true;
  return false;
}

/** The nearest relative two kin share, and what that relative is to each: 'mother', 'grandfather' and so on. */
export function sharedRelative(
  tree: Tree,
  a: number,
  b: number,
): { id: number; toA: string; toB: string } | null {
  const steps = (from: number) => {
    const m = new Map<number, number>();
    for (const p of byId(tree, from).parents ?? []) {
      m.set(p, 1);
      for (const g of byId(tree, p).parents ?? []) if (!m.has(g)) m.set(g, 2);
    }
    return m;
  };
  const sa = steps(a),
    sb = steps(b);
  let best: { id: number; d: number } | null = null;
  for (const [id, da] of sa) {
    const db = sb.get(id);
    if (db === undefined) continue;
    const d = da + db;
    // Prefer the mother over the father when both are shared, so a sibling's explanation is the same every time.
    if (
      !best ||
      d < best.d ||
      (d === best.d && byId(tree, id).sex === 'f' && byId(tree, best.id).sex === 'm')
    )
      best = { id, d };
  }
  if (!best) return null;
  const word = (d: number) =>
    `${d === 2 ? 'grand' : ''}${byId(tree, best!.id).sex === 'f' ? 'mother' : 'father'}`;
  return { id: best.id, toA: word(sa.get(best.id)!), toB: word(sb.get(best.id)!) };
}

/** Turtles who may still go in a nest: not founders, not a pair who nested before, and not a released resident. */
export function candidates(tree: Tree): number[] {
  const done = new Set([...tree.nested.flat(), ...(tree.residents ?? [])]);
  return tree.turtles.filter((t) => t.gen >= 1 && t.gen <= 2 && !done.has(t.id)).map((t) => t.id);
}

/**
 * Level 5: the sites (by index into `tree.residents`) where the young of `a` and `b` would have no close family. A hatchling's
 * parents and grandparents are `a`, `b` and theirs; it is close family of a resident (depth 2) when the resident is one of
 * them or shares one of them, so as drawn a site is closed only when a parent is the resident's brother or sister.
 */
export function homes(tree: Tree, a: number, b: number): number[] {
  const up = new Set([a, b, ...(byId(tree, a).parents ?? []), ...(byId(tree, b).parents ?? [])]);
  return (tree.residents ?? []).flatMap((r, i) => {
    if (up.has(r)) return [];
    for (const x of ancestors(tree, r, 2)) if (up.has(x)) return [];
    return [i];
  });
}

/** Level 5: whether the young of `a` and `b` may be released at site `site` (no close family there). */
export const canLive = (tree: Tree, a: number, b: number, site: number) => homes(tree, a, b).includes(site);

export type PairVerdict = 'ok' | 'same-sex' | 'kin' | 'homeless' | 'taken';

export function judge(tree: Tree, plan: Plan, a: number, b: number, depth: number): PairVerdict {
  if (a === b || plan.some((p) => p.includes(a) || p.includes(b))) return 'taken';
  if (byId(tree, a).sex === byId(tree, b).sex) return 'same-sex';
  if (kin(tree, a, b, depth)) return 'kin';
  if (tree.residents?.length && !homes(tree, a, b).length) return 'homeless';
  return 'ok';
}

export const allowed = (tree: Tree, plan: Plan, a: number, b: number, depth: number) =>
  judge(tree, plan, a, b, depth) === 'ok';

/** A pair written mother first, so two plans compare equal. */
export const ordered = (tree: Tree, a: number, b: number): Pair =>
  byId(tree, a).sex === 'f' ? [a, b] : [b, a];

const key = (plan: Plan) =>
  plan
    .map((p) => `${p[0]}-${p[1]}`)
    .sort()
    .join(',');

/* ---------------------------------------------------------------------------------------------- */
/* The solver                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

/** Every maximal plan (no allowed pair left among the unpaired), each once. */
export function plans(tree: Tree, depth: number): Pair[][] {
  const ids = candidates(tree);
  const out: Pair[][] = [];
  const seen = new Set<string>();
  const walk = (i: number, used: Set<number>, plan: Pair[]) => {
    if (i === ids.length) {
      const free = ids.filter((x) => !used.has(x));
      for (let x = 0; x < free.length; x++)
        for (let y = x + 1; y < free.length; y++) if (allowed(tree, [], free[x], free[y], depth)) return;
      const k = key(plan);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(plan.slice());
      }
      return;
    }
    const a = ids[i];
    if (used.has(a)) return walk(i + 1, used, plan);
    walk(i + 1, used, plan);
    for (let j = i + 1; j < ids.length; j++) {
      const b = ids[j];
      if (used.has(b) || !allowed(tree, [], a, b, depth)) continue;
      used.add(a);
      used.add(b);
      plan.push(ordered(tree, a, b));
      walk(i + 1, used, plan);
      plan.pop();
      used.delete(a);
      used.delete(b);
    }
  };
  walk(0, new Set(), []);
  return out;
}

export const best = (tree: Tree, depth: number) => Math.max(0, ...plans(tree, depth).map((p) => p.length));

export const complete = (plan: Plan, target: number) => plan.length === target;

/** A full plan that keeps every pair she has, or null when her pairs so far block every one. */
export function extend(tree: Tree, plan: Plan, depth: number, target: number): Pair[] | null {
  const used = new Set(plan.flat());
  const free = candidates(tree).filter((x) => !used.has(x));
  const go = (rest: number[], acc: Pair[]): Pair[] | null => {
    if (acc.length >= target) return acc;
    if (acc.length + Math.floor(rest.length / 2) < target || rest.length < 2) return null;
    const [a, ...others] = rest;
    for (let j = 0; j < others.length; j++) {
      const b = others[j];
      if (!allowed(tree, [], a, b, depth)) continue;
      const found = go(
        others.filter((_, k) => k !== j),
        [...acc, ordered(tree, a, b)],
      );
      if (found) return found;
    }
    return go(others, acc);
  };
  return go(free, plan.slice());
}

/**
 * The nest to undo when the plan is blocked: the first whose undo makes the plan extendable, else the newest nest
 * (undoing nests one by one always reaches a plan that extends, since the empty plan does).
 */
export function blocking(tree: Tree, plan: Plan, depth: number, target: number): number {
  for (let i = 0; i < plan.length; i++)
    if (
      extend(
        tree,
        plan.filter((_, k) => k !== i),
        depth,
        target,
      )
    )
      return i;
  return plan.length - 1;
}

export type Help = { kind: 'pair'; pair: Pair } | { kind: 'undo'; nest: number } | { kind: 'spring' };

/** The one useful step from here: the next good pair, the nest to undo, or Spring when the nests are full. */
export function helpFor(tree: Tree, plan: Plan, depth: number, target: number): Help {
  if (plan.length >= target) return { kind: 'spring' };
  const full = extend(tree, plan, depth, target);
  if (full) return { kind: 'pair', pair: full[plan.length] };
  return { kind: 'undo', nest: blocking(tree, plan, depth, target) };
}

/** Opposite-sex candidate pairs the rule forbids: the tree tests the rule at least once. */
export function tempting(tree: Tree, depth: number): Pair[] {
  const ids = candidates(tree),
    out: Pair[] = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      if (byId(tree, ids[i]).sex !== byId(tree, ids[j]).sex && kin(tree, ids[i], ids[j], depth))
        out.push(ordered(tree, ids[i], ids[j]));
    }
  return out;
}

/* ---------------------------------------------------------------------------------------------- */
/* Sites                                                                                           */
/* ---------------------------------------------------------------------------------------------- */

export type Feature = 'water' | 'logs' | 'sand' | 'plants' | 'quiet';
export const NEEDS: readonly Feature[] = ['water', 'logs', 'sand', 'plants'];

export interface Site {
  id: string;
  name: string;
  features: readonly Feature[];
}

/** Authored release sites (decision 1: the developer reviews them). Two suit; each other lacks one need, each need once. */
export const SITES: readonly Site[] = [
  { id: 'reedy-pond', name: 'Reedy Pond', features: ['water', 'logs', 'sand', 'plants', 'quiet'] },
  { id: 'sunny-bank', name: 'Sunny Bank', features: ['water', 'logs', 'sand', 'plants'] },
  { id: 'quarry-pool', name: 'Quarry Pool', features: ['water', 'logs', 'plants', 'quiet'] },
  { id: 'mill-stream', name: 'Mill Stream', features: ['logs', 'sand', 'plants', 'quiet'] },
  { id: 'orchard-ditch', name: 'Old Orchard Ditch', features: ['water', 'sand', 'plants'] },
  { id: 'harbour-marsh', name: 'Harbour Marsh', features: ['water', 'logs', 'sand', 'quiet'] },
];

export const missing = (site: Site): Feature[] => NEEDS.filter((n) => !site.features.includes(n));
export const suits = (site: Site) => missing(site).length === 0;

/** Level 5: the two sites that suit, in a seeded order; their residents, not the places, make the puzzle. */
export const suitingSites = (rng: Rng): Site[] => rng.shuffle(SITES.filter(suits));

/** Three sites: two that suit and one missing exactly one need, in a seeded order. */
export function pickSites(rng: Rng): Site[] {
  const good = SITES.filter(suits),
    bad = SITES.filter((s) => missing(s).length === 1);
  return rng.shuffle([...rng.shuffle(good.slice()).slice(0, 2), rng.pick(bad)]);
}

/* ---------------------------------------------------------------------------------------------- */
/* A round                                                                                         */
/* ---------------------------------------------------------------------------------------------- */

/* ---------------------------------------------------------------------------------------------- */
/* Level 4: the keeper's two plans                                                                 */
/* ---------------------------------------------------------------------------------------------- */

export type PlanChoice = 'a' | 'b';
export type NoteId = 'room' | 'big';
export type ReasonId = 'more' | 'apart' | 'every';

/** "Room for few nests, keep the pairs far apart" fits the smaller plan; "a big spring" fits the larger. */
export const NOTE_FITS: Record<NoteId, PlanChoice> = { room: 'b', big: 'a' };
export const REASONS: readonly ReasonId[] = ['more', 'apart', 'every'];
/** Which plan each reason card is true of: "it uses every turtle" is true of neither, in any round. */
export const REASON_FITS: Record<ReasonId, PlanChoice | null> = { more: 'a', apart: 'b', every: null };

export interface Keeper {
  /** The larger plan: no brothers and sisters, but at least one pair who share a parent or grandparent. */
  a: Pair[];
  /** The smaller plan: no pair shares a parent or grandparent. */
  b: Pair[];
  note: NoteId;
  fits: PlanChoice;
}

/** How many of a plan's pairs are related within two generations (cousins, or an aunt or uncle with a niece or nephew). */
export const relatedPairs = (tree: Tree, plan: Plan) => plan.filter(([a, b]) => kin(tree, a, b, 2)).length;

export const usesEvery = (tree: Tree, plan: Plan) => plan.length * 2 === candidates(tree).length;

/**
 * The keeper's two plans, or null when the tree cannot offer the trade: A is a largest plan under the siblings rule and must
 * be larger than B, a largest plan with no related pair at all, so every largest A has a related pair in it.
 */
export function keeperPlans(tree: Tree): { a: Pair[]; b: Pair[] } | null {
  const loose = plans(tree, 1),
    strict = plans(tree, 2);
  const topA = Math.max(0, ...loose.map((x) => x.length)),
    topB = Math.max(0, ...strict.map((x) => x.length));
  if (topA <= topB || topA < 3 || topA > 4 || topB < 2 || topB > 3) return null;
  const a = loose.find((x) => x.length === topA && !usesEvery(tree, x)),
    b = strict.find((x) => x.length === topB);
  return a && b ? { a, b } : null;
}

export interface Round {
  plan: ComebackPlan;
  tree: Tree;
  target: number;
  sites: Site[];
  /** Level 4 only. */
  keeper: Keeper | null;
}

export const MAX_DRAWS = 400;

function drawTree(p: ComebackPlan, rng: Rng): Tree | null {
  const names: string[] = rng.shuffle(bigTree(p) ? [...NAMES, ...MORE_NAMES] : NAMES.slice());
  let next = 0;
  const turtles: Turtle[] = [];
  const add = (sex: Sex, parents: readonly [number, number] | null, gen: number) => {
    const t: Turtle = { id: next, name: names[next], sex, parents, gen, tint: rng.int(0, TINTS - 1) };
    next++;
    turtles.push(t);
    return t;
  };
  const families: Turtle[][] = [];
  const sizes = rng.shuffle(p.young.slice());
  for (let f = 0; f < p.founders; f++) {
    const mum = add('f', null, 0),
      dad = add('m', null, 0);
    const kids: Turtle[] = [];
    for (let k = 0; k < sizes[f]; k++) kids.push(add(rng.chance(0.5) ? 'f' : 'm', [mum.id, dad.id], 1));
    families.push(kids);
  }
  const nested: Pair[] = [];
  // A young mother and father from two different families nested last spring; with the keeper, two such pairs did.
  for (let n = 0; n < (bigTree(p) ? 2 : p.third[1] > 0 ? 1 : 0); n++) {
    const thirdCount = rng.int(p.third[0], p.third[1]);
    const taken = new Set(nested.flat());
    // The second pair shares a family with the first, so the two third generations are cousins.
    const first = families.map((kids) => kids.some((t) => taken.has(t.id)));
    const options: Pair[] = [];
    for (let i = 0; i < families.length; i++)
      for (let j = 0; j < families.length; j++) {
        if (i === j || (n > 0 && first[i] === first[j])) continue;
        for (const a of families[i])
          for (const b of families[j])
            if (a.sex === 'f' && b.sex === 'm' && !taken.has(a.id) && !taken.has(b.id))
              options.push([a.id, b.id]);
      }
    if (!options.length) return null;
    const pair = rng.pick(options);
    nested.push(pair);
    for (let k = 0; k < thirdCount; k++) add(rng.chance(0.5) ? 'f' : 'm', [pair[0], pair[1]], 2);
  }
  if (next > names.length) return null;
  if (!p.residents) return { turtles, nested };
  // Two young who did not nest were released last year, from two different families, each leaving a brother or sister free.
  const taken = new Set(nested.flat());
  const free = (kids: Turtle[]) => kids.filter((t) => !taken.has(t.id));
  const options: Pair[] = [];
  for (let i = 0; i < families.length; i++)
    for (let j = 0; j < families.length; j++) {
      if (i === j || free(families[i]).length < 2 || free(families[j]).length < 2) continue;
      for (const a of free(families[i])) for (const b of free(families[j])) options.push([a.id, b.id]);
    }
  if (!options.length) return null;
  return { turtles, nested, residents: rng.pick(options) };
}

/** Whether a drawn tree meets every condition the definition sets for its level. */
export function fits(tree: Tree, p: ComebackPlan): boolean {
  if (p.keeper) return keeperPlans(tree) !== null;
  const all = plans(tree, p.depth);
  const top = Math.max(0, ...all.map((x) => x.length));
  if (top !== p.target) return false;
  const full = all.filter((x) => x.length === p.target);
  if (full.length < 2) return false;
  const tempt = tempting(tree, p.depth);
  if (!tempt.length) return false;
  if (p.depth === 2 && !tempt.some(([a, b]) => !kin(tree, a, b, 1))) return false;
  if (p.residents) {
    // The new rule is tested in every tree, and each site's sign decides something at the release in every full plan.
    if (!homeless(tree, p.depth).length) return false;
    const only = (plan: Plan, site: number) =>
      plan.some(([a, b]) => {
        const h = homes(tree, a, b);
        return h.length === 1 && h[0] === site;
      });
    if (!full.every((plan) => only(plan, 0) && only(plan, 1))) return false;
  }
  return true;
}

/** Level 5: opposite-sex candidate pairs the kin rule allows whose young would have close family at every site. */
export function homeless(tree: Tree, depth: number): Pair[] {
  const ids = candidates(tree),
    out: Pair[] = [];
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = [ids[i], ids[j]];
      if (byId(tree, a).sex !== byId(tree, b).sex && !kin(tree, a, b, depth) && !homes(tree, a, b).length)
        out.push(ordered(tree, a, b));
    }
  return out;
}

export function makeRound(level: number, rng: Rng): Round {
  const p = planFor(level);
  // The keeper's trade is rarer than a tree with two plans (about one draw in thirty), and level 5's two sites about one in
  // sixteen, so both get a longer bound.
  for (let i = 0; i < MAX_DRAWS * (bigTree(p) ? 5 : 1); i++) {
    const tree = drawTree(p, rng);
    if (!tree) continue;
    if (p.keeper) {
      const both = keeperPlans(tree);
      if (!both) continue;
      const note: NoteId = rng.chance(0.5) ? 'room' : 'big';
      const choice = NOTE_FITS[note];
      return {
        plan: p,
        tree,
        target: both[choice].length,
        sites: pickSites(rng),
        keeper: { ...both, note, fits: choice },
      };
    }
    if (fits(tree, p))
      return {
        plan: p,
        tree,
        target: p.target,
        sites: p.residents ? suitingSites(rng) : p.site ? pickSites(rng) : [],
        keeper: null,
      };
  }
  throw new Error(`species-comeback: no tree for level ${level}`);
}

/** Spring: two hatchlings in every nest, a new generation with both parents set. */
export function hatch(tree: Tree, plan: Plan, rng: Rng): Turtle[] {
  const used = new Set(tree.turtles.map((t) => t.name));
  const pool = rng.shuffle([...HATCHLING_NAMES, ...NAMES, ...MORE_NAMES].filter((n) => !used.has(n)));
  let id = Math.max(...tree.turtles.map((t) => t.id)) + 1;
  const out: Turtle[] = [];
  for (const [a, b] of plan)
    for (let k = 0; k < 2; k++) {
      out.push({
        id: id++,
        name: pool[out.length],
        sex: rng.chance(0.5) ? 'f' : 'm',
        parents: [a, b],
        gen: 3,
        tint: byId(tree, rng.chance(0.5) ? a : b).tint,
      });
    }
  tree.turtles.push(...out);
  return out;
}
