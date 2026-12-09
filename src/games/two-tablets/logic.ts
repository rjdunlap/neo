import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Two Tablets' rules (docs/definitions/two-tablets.md#the-model-logicts): eight island signs carry eight sounds, one sign each.
 * A crib (picture-words with their signs) fixes some signs; she reads a new line by finding the picture-word each group of signs
 * spells. Pure: no Pixi. The true key is never saved.
 */
export const SIGNS = 8;
/** The eight sounds, in the order the true key gives them to signs `0..7`. */
export const SOUNDS = ['lad', 'der', 'ta', 'ble', 'ba', 'by', 'ri', 'ver'] as const;
/** Level 3's eight sounds (docs/definitions/two-tablets-3.md), in the order its true key gives them to signs `0..7`. */
export const SOUNDS3 = ['sun', 'set', 'cup', 'cake', 'star', 'fish', 'light', 'pan'] as const;
/** Level 4's eight sounds (docs/definitions/two-tablets-4.md), in the order its true key gives them to signs `0..7`. */
export const SOUNDS4 = ['snow', 'man', 'ball', 'foot', 'print', 'hand', 'flake', 'bag'] as const;
export type WordId =
  | 'ladder'
  | 'table'
  | 'baby'
  | 'rider'
  | 'river'
  | 'sunset'
  | 'cupcake'
  | 'starfish'
  | 'sunfish'
  | 'starlight'
  | 'sunlight'
  | 'pancake'
  | 'snowman'
  | 'snowball'
  | 'snowflake'
  | 'football'
  | 'footprint'
  | 'handprint'
  | 'handbag';
/** A picture-word: its spoken name and the sounds it is made of, in order (indices into its case's sounds). */
export const WORDS: Record<WordId, readonly number[]> = {
  ladder: [0, 1],
  table: [2, 3],
  baby: [4, 5],
  rider: [6, 1],
  river: [6, 7],
  sunset: [0, 1],
  cupcake: [2, 3],
  starfish: [4, 5],
  sunfish: [0, 5],
  starlight: [4, 6],
  sunlight: [0, 6],
  pancake: [7, 3],
  snowman: [0, 1],
  snowball: [0, 2],
  snowflake: [0, 6],
  football: [3, 2],
  footprint: [3, 4],
  handprint: [5, 4],
  handbag: [5, 7],
};
export const WORD_IDS = Object.keys(WORDS) as WordId[];

export interface CribEntry {
  word: WordId;
  /** One sign per sound of the word, in order. */
  signs: number[];
}
export interface Group {
  signs: number[];
  /** The three picture-words offered, in the order they are shown. */
  candidates: WordId[];
  /** The one the true key reads. */
  answer: WordId;
}
export interface CaseDef {
  /** The case's eight sounds: sign i carries sound i in the true key. */
  sounds: readonly string[];
  crib: CribEntry[];
  groups: Group[];
}

/** The true key: sign i carries sound i. */
export const TRUE_KEY: readonly number[] = SOUNDS.map((_, i) => i);

const entry = (word: WordId): CribEntry => ({ word, signs: [...WORDS[word]] });

/** Level 1, *Find the missing sound*: seven signs known, one unknown, one group. */
const LEVEL_1: CaseDef = {
  sounds: SOUNDS,
  crib: [entry('ladder'), entry('table'), entry('baby'), entry('rider')],
  groups: [{ signs: [6, 7], candidates: ['river', 'rider', 'baby'], answer: 'river' }],
};
/** Level 2, *Two unknown signs*: six known, two unknown, two groups; the first reading fixes a sign the second needs. */
const LEVEL_2: CaseDef = {
  sounds: SOUNDS,
  crib: [entry('ladder'), entry('table'), entry('baby')],
  groups: [
    { signs: [6, 1], candidates: ['rider', 'ladder', 'river'], answer: 'rider' },
    { signs: [6, 7], candidates: ['river', 'rider', 'baby'], answer: 'river' },
  ],
};
/**
 * Level 3, *A new tablet*: new sounds and words, two crib words, four unknown signs and three groups. The first group has
 * two unknown signs and still reads one way; the second reads at once from the crib; the third has two readings from the
 * crib alone and one once the first group is read.
 */
const LEVEL_3: CaseDef = {
  sounds: SOUNDS3,
  crib: [entry('sunset'), entry('cupcake')],
  groups: [
    { signs: [4, 5], candidates: ['starfish', 'sunfish', 'cupcake'], answer: 'starfish' },
    { signs: [7, 3], candidates: ['pancake', 'cupcake', 'sunset'], answer: 'pancake' },
    { signs: [4, 6], candidates: ['starlight', 'starfish', 'sunlight'], answer: 'starlight' },
  ],
};
/**
 * Level 4, *Follow the trail*: the new line reads only as a chain. Reading A (snowflake) uses up *flake*, which rules
 * snowflake out of B; reading B (snowball) uses up *ball*, which rules football out of C.
 */
const LEVEL_4: CaseDef = {
  sounds: SOUNDS4,
  crib: [entry('snowman'), entry('handbag')],
  groups: [
    { signs: [0, 6], candidates: ['snowflake', 'snowman', 'handbag'], answer: 'snowflake' },
    { signs: [0, 2], candidates: ['snowball', 'snowflake', 'snowman'], answer: 'snowball' },
    { signs: [3, 4], candidates: ['footprint', 'football', 'handprint'], answer: 'footprint' },
  ],
};
export const CASES: Record<number, CaseDef> = { 1: LEVEL_1, 2: LEVEL_2, 3: LEVEL_3, 4: LEVEL_4 };
/** The last authored case; level 5 deals a seeded case (docs/definitions/two-tablets-seeded.md). */
const AUTHORED = 4;
const TOP = 6;

/** Level 6 (docs/definitions/two-tablets-seeded-two-step.md) is easier than level 4, so it sits between 3 and 4. */
export const LEVELS: BandLevels = { grownup: { min: 1, max: TOP, order: [1, 2, 3, 6, 4, 5] } };

export function describeLevel(level: number): string {
  if (level >= 6) return 'Another fresh tablet: a new message each round; one first reading unlocks the rest';
  if (level >= 5)
    return 'A fresh tablet: a new message each round from words you have met; it reads only as a chain';
  if (level >= 4) return 'Follow the trail: each reading uses up a sound the next group needed';
  if (level >= 3) return 'A new tablet: new signs and words, four unknown; one reading unlocks another';
  return level <= 1
    ? 'Find the missing sound: match signs to sounds from the first tablet and read one group'
    : 'Two unknown signs: read one group to learn a sign, then use it on the next';
}

export function caseFor(level: number): CaseDef {
  return CASES[Math.max(1, Math.min(AUTHORED, Math.round(level)))];
}

/** A word family: the eight sounds of one built case and its words, in the order the seeded deal lists them. */
export interface Family {
  id: 'quay' | 'picnic' | 'snow';
  sounds: readonly string[];
  words: readonly WordId[];
}
export const FAMILIES: readonly Family[] = [
  { id: 'quay', sounds: SOUNDS, words: ['ladder', 'table', 'baby', 'rider', 'river'] },
  {
    id: 'picnic',
    sounds: SOUNDS3,
    words: ['sunset', 'cupcake', 'starfish', 'sunfish', 'starlight', 'sunlight', 'pancake'],
  },
  {
    id: 'snow',
    sounds: SOUNDS4,
    words: ['snowman', 'snowball', 'snowflake', 'football', 'footprint', 'handprint', 'handbag'],
  },
];

/** A seeded case's skeleton: two first-tablet words and three answers, all different words of one family. */
export interface Skeleton {
  family: Family;
  crib: readonly WordId[];
  answers: readonly WordId[];
}

const pairs = <T>(xs: readonly T[]): [T, T][] =>
  xs.flatMap((a, i) => xs.slice(i + 1).map((b) => [a, b] as [T, T]));
const triples = <T>(xs: readonly T[]): [T, T, T][] =>
  xs.flatMap((a, i) => pairs(xs.slice(i + 1)).map(([b, c]) => [a, b, c] as [T, T, T]));

/** Every skeleton that uses all eight signs and gives each answer a sign not on the first tablet (rules 1 and 2). */
export function allSkeletons(): Skeleton[] {
  const out: Skeleton[] = [];
  for (const family of FAMILIES)
    for (const crib of pairs(family.words)) {
      const cribSigns = new Set(crib.flatMap((w) => WORDS[w]));
      const rest = family.words.filter((w) => !crib.includes(w));
      for (const answers of triples(rest)) {
        const used = new Set([...cribSigns, ...answers.flatMap((w) => WORDS[w])]);
        if (used.size !== SIGNS) continue;
        if (!answers.every((a) => WORDS[a].some((s) => !cribSigns.has(s)))) continue;
        out.push({ family, crib, answers });
      }
    }
  return out;
}

/** A case built from a skeleton and each group's two wrong cards; candidates list the answer first. */
function buildCase(sk: Skeleton, wrong: readonly (readonly [WordId, WordId])[]): CaseDef {
  return {
    sounds: sk.family.sounds,
    crib: sk.crib.map(entry),
    groups: sk.answers.map((answer, i) => ({
      signs: [...WORDS[answer]],
      candidates: [answer, ...wrong[i]],
      answer,
    })),
  };
}

/** Rule 3: the groups can be named A, B, C so that A reads one way at once, B only once A is read, C only once both are. */
export function readsAsChain(def: CaseDef): boolean {
  const n = (g: number, read: number[]) => readings(def, def.groups[g], new Set(read)).length;
  for (const [a, b, c] of ORDERS)
    if (
      n(a, []) === 1 &&
      n(b, []) > 1 &&
      n(b, [a]) === 1 &&
      n(c, []) > 1 &&
      n(c, [a]) > 1 &&
      n(c, [a, b]) === 1
    )
      return true;
  return false;
}

/** Rule 4: level 4's own skeleton is never dealt. */
const isLevel4 = (sk: Skeleton) =>
  sk.crib.join() === 'snowman,handbag' && sk.answers.join() === 'snowball,snowflake,footprint';

const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;

/**
 * A skeleton's cases in deal order: each group's wrong-card pairs in the family's word-list order, kept when `keep` accepts
 * them. The keys depend only on the first tablet and the groups read, not on the wrong cards, so which word fits which
 * group after which reads is worked out once per skeleton; `keep` gets `n(g, mask)`, how many of group g's cards can be
 * read once the groups in `mask` are read.
 */
function skeletonCasesWhere(
  sk: Skeleton,
  keep: (n: (g: number, mask: number) => number) => boolean,
): CaseDef[] {
  if (isLevel4(sk)) return [];
  const base = buildCase(
    sk,
    sk.answers.map(() => ['', ''] as unknown as [WordId, WordId]),
  );
  // fit[mask][g] is the set of family words group g could read once the groups in `mask` are read.
  const fit = Array.from({ length: 8 }, (_, mask) => {
    const read = new Set([0, 1, 2].filter((g) => mask & (1 << g)));
    const ks = keys(base, read);
    return base.groups.map(
      (grp) =>
        new Set(
          sk.family.words.filter((w) => ks.some((k) => grp.signs.every((sg, i) => k[sg] === WORDS[w][i]))),
        ),
    );
  });
  const choices = sk.answers.map((a) => pairs(sk.family.words.filter((w) => w !== a)));
  const out: CaseDef[] = [];
  for (const w0 of choices[0])
    for (const w1 of choices[1])
      for (const w2 of choices[2]) {
        const wrong = [w0, w1, w2];
        const n = (g: number, mask: number) =>
          [sk.answers[g], ...wrong[g]].filter((w) => fit[mask][g].has(w)).length;
        if (keep(n)) out.push(buildCase(sk, wrong));
      }
  return out;
}

/** Level 5's cases of a skeleton: those that read only as a chain (rule 3; the rule tests check each against `readsAsChain`). */
export function skeletonCases(sk: Skeleton): CaseDef[] {
  return skeletonCasesWhere(sk, (n) =>
    ORDERS.some(
      ([a, b, c]) =>
        n(a, 0) === 1 &&
        n(b, 0) > 1 &&
        n(b, 1 << a) === 1 &&
        n(c, 0) > 1 &&
        n(c, 1 << a) > 1 &&
        n(c, (1 << a) | (1 << b)) === 1,
    ),
  );
}

/**
 * Level 6's rule 3 on counts: one or two groups read one way at the start, every other group reads one way once those are
 * read, and the three groups hold at least two traps between them.
 */
function twoStep(n: (g: number, mask: number) => number, groups = 3): boolean {
  const all = Array.from({ length: groups }, (_, g) => g);
  const first = all.filter((g) => n(g, 0) === 1);
  if (first.length < 1 || first.length > 2) return false;
  const mask = first.reduce((m, g) => m | (1 << g), 0);
  if (!all.every((g) => first.includes(g) || n(g, mask) === 1)) return false;
  return all.reduce((t, g) => t + n(g, 0) - 1, 0) >= 2;
}

/** Level 6's rule 3, checked with `readings`: the case reads in two steps with at least two traps. */
export function readsInTwoSteps(def: CaseDef): boolean {
  return twoStep((g, mask) => {
    const read = new Set(def.groups.map((_, i) => i).filter((i) => mask & (1 << i)));
    return readings(def, def.groups[g], read).length;
  }, def.groups.length);
}

/** Level 6's cases of a skeleton: those that read in two steps with at least two traps. */
export function skeletonTwoStepCases(sk: Skeleton): CaseDef[] {
  return skeletonCasesWhere(sk, (n) => twoStep(n));
}

/**
 * The 18 skeletons level 5 deals from, in deal order (family, then first-tablet pair, then answers, in word-list order):
 * every skeleton with at least one case. Listed rather than searched so a round builds one skeleton only; the rule tests
 * prove the list equals the search.
 */
const SEEDED: readonly (readonly [Family['id'], string, string])[] = [
  ['picnic', 'sunset sunfish', 'cupcake starlight pancake'],
  ['picnic', 'sunset sunlight', 'cupcake starfish pancake'],
  ['picnic', 'cupcake pancake', 'sunset starfish starlight'],
  ['picnic', 'cupcake pancake', 'sunset starfish sunlight'],
  ['picnic', 'cupcake pancake', 'sunset sunfish starlight'],
  ['picnic', 'starfish starlight', 'sunset cupcake pancake'],
  ['snow', 'snowman snowflake', 'snowball footprint handbag'],
  ['snow', 'snowman snowflake', 'football footprint handbag'],
  ['snow', 'snowman snowflake', 'football handprint handbag'],
  ['snow', 'snowman handbag', 'snowflake football footprint'],
  ['snow', 'snowman handbag', 'snowflake football handprint'],
  ['snow', 'snowflake handbag', 'snowman snowball footprint'],
  ['snow', 'snowflake handbag', 'snowman football footprint'],
  ['snow', 'snowflake handbag', 'snowman football handprint'],
  ['snow', 'football footprint', 'snowman snowflake handbag'],
  ['snow', 'footprint handbag', 'snowman snowball snowflake'],
  ['snow', 'footprint handbag', 'snowman snowflake football'],
  ['snow', 'handprint handbag', 'snowman snowflake football'],
];
const skeletonsOf = (list: readonly (readonly [Family['id'], string, string])[]): Skeleton[] =>
  list.map(([id, crib, answers]) => ({
    family: FAMILIES.find((f) => f.id === id) as Family,
    crib: crib.split(' ') as WordId[],
    answers: answers.split(' ') as WordId[],
  }));
let seeded: Skeleton[] | null = null;
export function seededSkeletons(): Skeleton[] {
  return (seeded ??= skeletonsOf(SEEDED));
}

/** Level 5's deal: a skeleton picked uniformly, then one of its cases, then a seeded group order. */
export function seededCase(rng: Rng): CaseDef {
  const sks = seededSkeletons();
  const cases = skeletonCases(sks[Math.floor(rng.next() * sks.length)]);
  const def = cases[Math.floor(rng.next() * cases.length)];
  return { ...def, groups: rng.shuffle([...def.groups]) };
}

/**
 * The 23 skeletons level 6 deals from, in deal order (as `SEEDED`): every skeleton with at least one two-step case. The rule
 * tests prove the list equals the search.
 */
const TWO_STEP: readonly (readonly [Family['id'], string, string])[] = [
  ['quay', 'ladder table', 'baby rider river'],
  ['quay', 'ladder baby', 'table rider river'],
  ['quay', 'table baby', 'ladder rider river'],
  ['quay', 'table river', 'ladder baby rider'],
  ['quay', 'baby river', 'ladder table rider'],
  ['picnic', 'sunset sunfish', 'cupcake starlight pancake'],
  ['picnic', 'sunset sunlight', 'cupcake starfish pancake'],
  ['picnic', 'cupcake pancake', 'sunset starfish starlight'],
  ['picnic', 'cupcake pancake', 'sunset starfish sunlight'],
  ['picnic', 'cupcake pancake', 'sunset sunfish starlight'],
  ['picnic', 'starfish starlight', 'sunset cupcake pancake'],
  ['snow', 'snowman snowball', 'snowflake footprint handbag'],
  ['snow', 'snowman snowflake', 'snowball footprint handbag'],
  ['snow', 'snowman snowflake', 'football footprint handbag'],
  ['snow', 'snowman snowflake', 'football handprint handbag'],
  ['snow', 'snowman handbag', 'snowflake football footprint'],
  ['snow', 'snowball snowflake', 'snowman footprint handbag'],
  ['snow', 'snowflake handbag', 'snowman snowball footprint'],
  ['snow', 'snowflake handbag', 'snowman football footprint'],
  ['snow', 'football footprint', 'snowman snowflake handbag'],
  ['snow', 'footprint handbag', 'snowman snowball snowflake'],
  ['snow', 'footprint handbag', 'snowman snowflake football'],
  ['snow', 'handprint handbag', 'snowman snowflake football'],
];
let twoStepSeeded: Skeleton[] | null = null;
export function seededTwoStepSkeletons(): Skeleton[] {
  return (twoStepSeeded ??= skeletonsOf(TWO_STEP));
}

/** Level 6's deal: a skeleton picked uniformly, then one of its two-step cases, then a seeded group order. */
export function seededTwoStepCase(rng: Rng): CaseDef {
  const sks = seededTwoStepSkeletons();
  const cases = skeletonTwoStepCases(sks[Math.floor(rng.next() * sks.length)]);
  const def = cases[Math.floor(rng.next() * cases.length)];
  return { ...def, groups: rng.shuffle([...def.groups]) };
}

/** A seeded round: which clay shape each sign wears, and the order of each group's candidates. */
export interface TabletsRound {
  level: number;
  def: CaseDef;
  /** `shapes[sign]` is the shape index (0..7) that sign is drawn with. */
  shapes: number[];
}

export function makeRound(level: number, rng: Rng): TabletsRound {
  const l = Math.max(1, Math.min(TOP, Math.round(level)));
  const base = l === 6 ? seededTwoStepCase(rng) : l === 5 ? seededCase(rng) : caseFor(l);
  const shapes = rng.shuffle(Array.from({ length: SIGNS }, (_, i) => i));
  const groups = base.groups.map((g) => ({ ...g, candidates: rng.shuffle([...g.candidates]) }));
  return {
    level: l,
    def: { sounds: base.sounds, crib: base.crib, groups },
    shapes,
  };
}

/** The sound each sign is fixed to by the crib (and any extra pairs), as `sign -> sound`. */
export function cribMap(def: CaseDef, extra: ReadonlyMap<number, number> = new Map()): Map<number, number> {
  const m = new Map<number, number>(extra);
  for (const e of def.crib) e.signs.forEach((s, i) => m.set(s, WORDS[e.word][i]));
  return m;
}

/**
 * Every bijection (sign -> sound) that agrees with the crib, found by backtracking over the unknown signs. `read` lists
 * groups already read rightly: their signs are fixed too.
 */
export function keys(def: CaseDef, read: ReadonlySet<number> = new Set()): number[][] {
  const fixed = cribMap(def, readMap(def, read));
  const used = new Set(fixed.values());
  const unknown = Array.from({ length: SIGNS }, (_, s) => s).filter((s) => !fixed.has(s));
  const free = SOUNDS.map((_, i) => i).filter((i) => !used.has(i));
  const out: number[][] = [];
  const key = Array.from({ length: SIGNS }, (_, s) => fixed.get(s) ?? -1);
  const rec = (at: number, left: number[]) => {
    if (at === unknown.length) {
      out.push([...key]);
      return;
    }
    left.forEach((snd, i) => {
      key[unknown[at]] = snd;
      rec(
        at + 1,
        left.filter((_, j) => j !== i),
      );
    });
    key[unknown[at]] = -1;
  };
  rec(0, free);
  return out;
}

/** The signs fixed by groups already read rightly, as `sign -> sound`. */
export function readMap(def: CaseDef, read: ReadonlySet<number>): Map<number, number> {
  const m = new Map<number, number>();
  read.forEach((g) => def.groups[g].signs.forEach((s, i) => m.set(s, WORDS[def.groups[g].answer][i])));
  return m;
}

/** Whether a picture-word can be what a group of signs reads, in some key that agrees with the crib (and `read`). */
export function consistent(
  def: CaseDef,
  group: Group,
  word: WordId,
  read: ReadonlySet<number> = new Set(),
): boolean {
  const w = WORDS[word];
  if (w.length !== group.signs.length) return false;
  return keys(def, read).some((k) => group.signs.every((s, i) => k[s] === w[i]));
}

/** The candidates of a group that can be read, from the crib (and groups already read). */
export function readings(def: CaseDef, group: Group, read: ReadonlySet<number> = new Set()): WordId[] {
  return group.candidates.filter((c) => consistent(def, group, c, read));
}

/** Which groups a commit reads rightly; `picks[g]` is a candidate index or -1. Only groups with a pick are judged. */
export function judge(def: CaseDef, picks: readonly number[]): (boolean | null)[] {
  return def.groups.map((g, i) => (picks[i] < 0 ? null : g.candidates[picks[i]] === g.answer));
}

/** The signs a right reading makes known: those in the crib plus those in groups already read. */
export function knownSigns(def: CaseDef, right: ReadonlySet<number>): Set<number> {
  const k = new Set(cribMap(def).keys());
  right.forEach((g) => def.groups[g].signs.forEach((s) => k.add(s)));
  return k;
}

export type ReadingHint =
  /** Dim one candidate that cannot be read. */
  | { kind: 'dim'; group: number; candidate: number }
  /** Glow the crib position that fixes a sign of the group, and the candidate it points to. */
  | { kind: 'crib'; group: number; candidate: number; entry: number; pos: number }
  /** Nothing in the crib helps this group yet: look at another group first. */
  | { kind: 'other'; group: number; first: number }
  /**
   * A trap (a wrong card that fits the first tablet alone) ruled out by what she has read: `sign` already carries a sound
   * the trap needs, learned in group `from` or on the first tablet (`'crib'`). Dim the trap and glow that sign.
   */
  | { kind: 'used'; group: number; candidate: number; sign: number; from: 'crib' | number };

/**
 * The next help for a group, from how many hints it has already had. Step 0 dims an unreadable candidate (never the right one),
 * later steps glow the crib sign that gives the answer away. A group none of whose signs are known yet points to the group
 * that makes one known.
 */
export function readingHint(
  def: CaseDef,
  group: number,
  step: number,
  right: ReadonlySet<number>,
  dimmed: ReadonlySet<number> = new Set(),
): ReadingHint {
  const g = def.groups[group];
  const answer = g.candidates.indexOf(g.answer);
  const bad = g.candidates.map((_, i) => i).filter((i) => i !== answer && !dimmed.has(i));
  // 1. A first press dims a card that fits no key of the first tablet. A trap is dimmed only by `used`, which shows why.
  const none = bad.filter((i) => !consistent(def, g, g.candidates[i]));
  if (step <= 0 && none.length) return { kind: 'dim', group, candidate: none[0] };
  // 2. A group that still reads more than one way waits for the group at the start of its chain.
  if (readings(def, g, right).length > 1) {
    const first = chainFirst(def, group, right);
    if (first >= 0) return { kind: 'other', group, first };
  }
  // 3. A trap ruled out by what she has read: glow the sign that already carries a sound it needs.
  for (const c of bad) {
    if (!consistent(def, g, g.candidates[c]) || consistent(def, g, g.candidates[c], right)) continue;
    const ev = usedEvidence(def, group, g.candidates[c], right);
    if (ev) return { kind: 'used', group, candidate: c, ...ev };
  }
  // 4. Otherwise the first tablet's sign (or the key strip) gives the answer away, as before.
  const known = knownSigns(def, right);
  const at = g.signs.findIndex((s) => known.has(s));
  if (at < 0) {
    // A group that shares a sign with one that reads one way from the first tablet can wait for it; one that reads one way
    // by itself is shown. The other group must hold a first-tablet sign, so two such groups never point at each other.
    const cribOnly = new Set(cribMap(def).keys());
    const sharing = def.groups.findIndex(
      (o, i) =>
        i !== group &&
        !right.has(i) &&
        o.signs.some((s) => g.signs.includes(s)) &&
        readings(def, o, right).length === 1 &&
        o.signs.some((s) => cribOnly.has(s)),
    );
    if (sharing >= 0) return { kind: 'other', group, first: sharing };
    if (readings(def, g, right).length !== 1) {
      const first = def.groups.findIndex(
        (o, i) => i !== group && !right.has(i) && o.signs.some((s) => known.has(s)),
      );
      if (first >= 0) return { kind: 'other', group, first };
    }
    return bad.length
      ? { kind: 'dim', group, candidate: bad[0] }
      : { kind: 'crib', group, candidate: answer, entry: -1, pos: at };
  }
  const sign = g.signs[at];
  const entryAt = def.crib.findIndex((e) => e.signs.includes(sign));
  return {
    kind: 'crib',
    group,
    candidate: answer,
    entry: entryAt,
    pos: entryAt < 0 ? at : def.crib[entryAt].signs.indexOf(sign),
  };
}

/**
 * The sign that shows why a trap is ruled out: a known sign outside the group carrying a sound the trap needs at a position
 * where the answer has another sound. A group already read is named before the first tablet.
 */
export function usedEvidence(
  def: CaseDef,
  group: number,
  trap: WordId,
  right: ReadonlySet<number>,
): { sign: number; from: 'crib' | number } | null {
  const g = def.groups[group];
  const w = WORDS[trap];
  const a = WORDS[g.answer];
  const crib = cribMap(def);
  for (let i = 0; i < w.length; i++) {
    if (w[i] === a[i]) continue;
    for (const r of [...right].sort((x, y) => x - y)) {
      const o = def.groups[r];
      const k = o.signs.findIndex((s, j) => !g.signs.includes(s) && WORDS[o.answer][j] === w[i]);
      if (k >= 0) return { sign: o.signs[k], from: r };
    }
    for (const [s, snd] of crib) if (snd === w[i] && !g.signs.includes(s)) return { sign: s, from: 'crib' };
  }
  return null;
}

/**
 * The group at the start of a chain: breadth-first from `group` through "reading that group rightly leaves this one fewer
 * readings", the first unread group found that reads one way now; -1 if the group reads one way already or none is found.
 */
export function chainFirst(def: CaseDef, group: number, right: ReadonlySet<number>): number {
  if (readings(def, def.groups[group], right).length <= 1) return -1;
  const seen = new Set([group]);
  const queue = [group];
  while (queue.length) {
    const at = queue.shift() as number;
    const now = readings(def, def.groups[at], right).length;
    for (let o = 0; o < def.groups.length; o++) {
      if (seen.has(o) || right.has(o)) continue;
      if (readings(def, def.groups[at], new Set([...right, o])).length >= now) continue;
      seen.add(o);
      if (readings(def, def.groups[o], right).length === 1) return o;
      queue.push(o);
    }
  }
  return -1;
}

/**
 * Where a Show me press goes: the group the last `other` hint pointed at while it is unread, then a group with two misses,
 * then the first unread group.
 */
export function hintTarget(
  def: CaseDef,
  right: ReadonlySet<number>,
  lagging: number,
  pointed: number,
): number {
  if (pointed >= 0 && !right.has(pointed)) return pointed;
  if (lagging >= 0 && !right.has(lagging)) return lagging;
  return hintGroup(def, right);
}

/** The next group worth a hint: the first one not yet read. */
export function hintGroup(def: CaseDef, right: ReadonlySet<number>): number {
  const g = def.groups.findIndex((_, i) => !right.has(i));
  return g < 0 ? 0 : g;
}
