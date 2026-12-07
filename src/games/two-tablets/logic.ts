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
const TOP = 4;

export const LEVELS: BandLevels = { grownup: { min: 1, max: TOP } };

export function describeLevel(level: number): string {
  if (level >= 4) return 'Follow the trail: each reading uses up a sound the next group needed';
  if (level >= 3) return 'A new tablet: new signs and words, four unknown; one reading unlocks another';
  return level <= 1
    ? 'Find the missing sound: match signs to sounds from the first tablet and read one group'
    : 'Two unknown signs: read one group to learn a sign, then use it on the next';
}

export function caseFor(level: number): CaseDef {
  return CASES[Math.max(1, Math.min(TOP, Math.round(level)))];
}

/** A seeded round: which clay shape each sign wears, and the order of each group's candidates. */
export interface TabletsRound {
  level: number;
  def: CaseDef;
  /** `shapes[sign]` is the shape index (0..7) that sign is drawn with. */
  shapes: number[];
}

export function makeRound(level: number, rng: Rng): TabletsRound {
  const base = caseFor(level);
  const shapes = rng.shuffle(Array.from({ length: SIGNS }, (_, i) => i));
  const groups = base.groups.map((g) => ({ ...g, candidates: rng.shuffle([...g.candidates]) }));
  return {
    level: Math.max(1, Math.min(TOP, Math.round(level))),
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
    // A group that shares a sign with one that reads one way can wait for it; one that reads one way by itself is shown.
    const sharing = def.groups.findIndex(
      (o, i) =>
        i !== group &&
        !right.has(i) &&
        o.signs.some((s) => g.signs.includes(s)) &&
        readings(def, o, right).length === 1,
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
