import type { SpeciesId } from '../../creatures/species';
import { swatch, type ColorName } from '../../art/palette';
import type { BandLevels } from '../../progress/difficulty';
import type { AnimalSound } from '../../audio/sfx';

export type Part = 'tummy' | 'head' | 'cheeks' | 'ears' | 'nose';

export interface Plan {
  /** free: scrub it all off. parts: "wash my ears!", one body part at a time. pat: any touch anywhere takes a third off the nearest patch. */
  mode: 'free' | 'parts' | 'pat';
  parts: Part[];
  shuffle?: boolean;
  /** Ask for two parts in one breath ("wash my ears and my nose!"). */
  pairs?: boolean;
  /** With pairs: "first my nose, then my ears", in that order. */
  ordered?: boolean;
  /**
   * This one! (dive, levels below level 1): each asked part sparkles once as it is named, so the answer is shown, and
   * nothing counts as a miss. A wrong part still giggles and repeats the request; the sparkle is not a hint.
   */
  show?: boolean;
  /**
   * What do we hear with? (dive level 9, built as level 11): each part is asked for by what it does, never by its name
   * ("Wash what we hear with!"); a wrong part names what it is for. Misses and hints count as on the naming levels.
   */
  clues?: boolean;
  /**
   * The picture card (dive level 10, built as level 12): one card of up to `CARD_STEPS` small pictures of the bather, each
   * with a ring on a part and numbered, asked in one breath and washed in the card's order (`ordered`). Only the card's
   * parts are muddy, so the round is the card. Each step is its own question for the glow and the hint.
   */
  card?: boolean;
  /**
   * Soap, scrub, rinse (dive level 11, built as level 13): three jobs in order, a tap on the soap bar, scrubbing all the
   * mess off, a tap on the shower (`act`). A job out of order changes nothing but the voice ("Soap first!").
   */
  routine?: boolean;
  /**
   * Top to bottom (dive level 12, built as level 14): every part muddy, no order asked. Washing a part whose own mess
   * comes off while a part below it is already washed lets a drip run down onto that clean part (`dripsOnto`); a drip is
   * never a miss, and the second drip of a round glows the highest part still muddy as the round's one hint.
   */
  drips?: boolean;
  /** How much wider than `SCRUB_R` the brush is, so a palm-sized pat clears a palm-sized disc. */
  brush?: number;
}

export const PLANS: Plan[] = [
  { mode: 'free', parts: ['tummy', 'head', 'cheeks'], brush: 1.6 },
  { mode: 'free', parts: ['tummy', 'head', 'cheeks', 'ears'], brush: 1.6 },
  { mode: 'parts', parts: ['tummy', 'ears', 'head'] },
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'cheeks'] },
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'cheeks'], shuffle: true },
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'cheeks', 'nose'], shuffle: true },
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'nose'], shuffle: true, pairs: true },
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'nose'], shuffle: true, pairs: true, ordered: true },
  { mode: 'pat', parts: ['tummy', 'head', 'cheeks'] },
  // This one! plays between levels 2 and 3: level 3's questions, each shown with a sparkle as it is named.
  { mode: 'parts', parts: ['tummy', 'ears', 'head'], show: true },
  // What do we hear with? plays in pre-K between levels 6 and 7: every part asked by what it is for.
  { mode: 'parts', parts: ['tummy', 'ears', 'head', 'cheeks', 'nose'], shuffle: true, clues: true },
  // The picture card plays last in pre-K, after level 8: three steps in order, with a card to keep them.
  {
    mode: 'parts',
    parts: ['tummy', 'ears', 'head', 'cheeks', 'nose'],
    shuffle: true,
    ordered: true,
    card: true,
  },
  // Soap, scrub, rinse plays after the picture card, last in pre-K: the order of three jobs, each with its own tool.
  { mode: 'free', parts: ['tummy', 'head', 'cheeks', 'ears'], routine: true },
  // Top to bottom plays after soap, scrub, rinse, last in pre-K: which order keeps the washed parts clean.
  { mode: 'free', parts: ['tummy', 'head', 'cheeks', 'ears'], drips: true },
];

/** Pictures on the card, and so steps in a picture-card round (fewer on a bather asked for fewer parts). */
export const CARD_STEPS = 3;

/** A round's parts once the plan is on its bather and shuffled: a card level keeps only the card's first `CARD_STEPS`. */
export const dealCard = (plan: Plan): Plan =>
  plan.card ? { ...plan, parts: plan.parts.slice(0, CARD_STEPS) } : plan;

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 9, order: [9, 1, 2] },
  toddler: { min: 1, max: 10, order: [1, 2, 10, 3, 4] },
  preschool: { min: 3, max: 7 },
  prek: { min: 5, max: 14, order: [5, 6, 11, 7, 8, 12, 13, 14] },
};

/** Soap, scrub, rinse: the three jobs of the bath, in the only order that works. */
export const JOBS = ['soap', 'scrub', 'rinse'] as const;
export type Job = (typeof JOBS)[number];
/** Where a soap, scrub, rinse round is: the job to do now, or done once the shower has rinsed. */
export type JobState = Job | 'done';

/**
 * What doing `job` does when `now` is due (`mudLeft`: some mess is still on the bather). The job that is due is the
 * only one that moves the round on: the soap goes on, the scrubbing erases (and finishes the scrub once no mud is
 * left), the shower rinses and ends the round. A later job reached too soon is a miss and says what comes first
 * ("Soap first!", "Scrub first!"). An earlier job done again (more soap while scrubbing, rubbing a clean pet before
 * the shower) is not a mistake: it only reminds her of the job that is due. Neither changes the state.
 */
export function act(
  now: JobState,
  job: Job,
  mudLeft = true,
): { next: JobState; ok: boolean; miss: boolean; remind: Job | null } {
  if (now === 'done') return { next: now, ok: false, miss: false, remind: null };
  if (job === now) {
    const next: JobState = job === 'soap' ? 'scrub' : job === 'rinse' ? 'done' : mudLeft ? 'scrub' : 'rinse';
    return { next, ok: true, miss: false, remind: null };
  }
  return { next: now, ok: false, miss: JOBS.indexOf(job) > JOBS.indexOf(now), remind: now };
}

/** The jobs that move a round on from `now`: exactly one until the round is done. */
export const nextJobs = (now: JobState): Job[] => JOBS.filter((j) => act(now, j).ok);

/**
 * The soap bar sits where the second toy sits on the other levels (the left rim; the toy stays away), and the shower
 * hangs over the right of the tub, both from the middle of the tub's top edge with tap circles over 100 units across.
 */
export const SOAP_HIT = { x: -236, y: -48, r: 56 };
export const SHOWER_AT = { x: 250, y: -400 };
export const SHOWER_HIT = { x: SHOWER_AT.x, y: SHOWER_AT.y, r: 62 };

/** Two parts closer in height than this (body units) are side by side: neither drips onto the other. */
export const LEVEL_WITHIN = 12;

/** Each part's height on the bather: the mean `y` of its splotches (smaller is higher; feet are at 0). */
export function partHeights(spots: readonly Spot[]): Partial<Record<Part, number>> {
  const out: Partial<Record<Part, number>> = {};
  for (const part of new Set(spots.map((s) => s.part))) {
    const ys = spots.filter((s) => s.part === part).map((s) => s.y);
    out[part] = ys.reduce((a, b) => a + b, 0) / ys.length;
  }
  return out;
}

/** The parts top first, so the ghost finger, the idle sparkle and the hint all start at the top. */
export const topFirst = (parts: readonly Part[], heights: Partial<Record<Part, number>>): Part[] =>
  [...parts].sort((a, b) => (heights[a] ?? 0) - (heights[b] ?? 0));

/** Whether `low` sits clearly below `high` on the bather, so mess running down from `high` reaches it. */
export const below = (low: Part, high: Part, heights: Partial<Record<Part, number>>) =>
  (heights[low] ?? 0) - (heights[high] ?? 0) > LEVEL_WITHIN;

/**
 * The parts a drip lands on when `washed`'s own mess comes off: every part below it whose own mess is already washed
 * (`done`). Drips only fall from a part's own mess, never from a drip, so every order of washing ends.
 */
export function dripsOnto(
  washed: Part,
  parts: readonly Part[],
  done: (p: Part) => boolean,
  heights: Partial<Record<Part, number>>,
): Part[] {
  return parts.filter((p) => p !== washed && done(p) && below(p, washed, heights));
}

/** The drips a whole round lets fall when the parts' own mess comes off in `order`: one per pair washed bottom-up. */
export function dripsFor(order: readonly Part[], heights: Partial<Record<Part, number>>): number {
  const done = new Set<Part>();
  let drips = 0;
  for (const p of order) {
    drips += dripsOnto(p, order, (q) => done.has(q), heights).length;
    done.add(p);
  }
  return drips;
}

/** Drips in a round before the highest muddy part glows as the round's one hint. */
export const DRIPS_FOR_HINT = 2;

/**
 * A drip's size on a bather with brush `brush` (`brushOn`): small enough that one stroke of the brush clears it (one
 * row of `scrubPath`), so on screen it is the same small drop on every species.
 */
export const dripSize = (brush: number) => 0.33 * brush;

/**
 * Where the drips on one splotch sit, from its middle in the bather's units: a part takes as many drips as there are
 * parts above it (three at most on four parts), each on its own spot so none hides another.
 */
export const DRIP_SPOTS: readonly { x: number; y: number }[] = [
  { x: -16, y: -10 },
  { x: 16, y: 8 },
  { x: -4, y: 18 },
];

/** Pats it takes to wash one patch of mud off in `pat` mode. */
export const PATS_PER_PATCH = 3;

/** Entry levels: easier than levels with lower IDs, placed by `order`; carried into a band without them, a player starts at its easiest. */
export const ENTRY_LEVELS = [9, 10];

/** Whether a wrong part counts as a miss: never on a level that shows the answer. */
export const countsMisses = (plan: Plan) => !plan.show;

/** Seconds the shown part's sparkle lasts: one pass up and back down, as it is named. */
export const SHOW_FOR = 1.4;

/** The shown sparkle's alpha `t` seconds after the part is named (one rise and fall), or null once it has ended. */
export function showAlpha(t: number): number | null {
  if (t < 0 || t >= SHOW_FOR) return null;
  return 0.9 * Math.sin((Math.PI * t) / SHOW_FOR);
}

export function planFor(level: number): Plan {
  return PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];
}

/** The parts asked for right now, starting at `index`: one, or a pair. */
export function askedParts(plan: Plan, index: number): Part[] {
  return plan.parts.slice(index, index + (plan.card ? CARD_STEPS : plan.pairs ? 2 : 1));
}

/**
 * On an ordered question, the step to wash now and the one after it, when `touched` is a later step reached too soon
 * ("First my ears! Then my nose."); otherwise null.
 */
export function tooSoon(
  plan: Plan,
  index: number,
  clean: (p: Part) => boolean,
  touched: Part,
): [Part, Part] | null {
  if (!plan.ordered) return null;
  const left = askedParts(plan, index).filter((p) => !clean(p));
  return left.indexOf(touched) > 0 ? [left[0], left[1]] : null;
}

/** The asked-for parts that may be scrubbed now: in order, only the first one still muddy. */
export function allowedParts(plan: Plan, index: number, clean: (p: Part) => boolean): Part[] {
  const left = askedParts(plan, index).filter((p) => !clean(p));
  return plan.ordered ? left.slice(0, 1) : left;
}

/** Each part's splotch size, against a `MUD_W` × `MUD_H` texture: the face's are smaller than the tummy's. */
export const PART_SIZE: Record<Part, number> = { tummy: 1, head: 0.9, cheeks: 0.62, ears: 0.7, nose: 0.42 };

/** The old pip's stage scale, at which the brush was `SCRUB_R` body units: a star drawn larger gets a smaller brush in its own units, so on screen it stays finger-sized. */
export const PIP_SCALE = 1.2;

/**
 * How each species sits in the tub (RW05 slice 2b, docs/rework/CREATURE-COLLECTION.md): its stage scale, its splotches'
 * share of `PART_SIZE` (the tummy's own share apart, since it has room), and the parts the bath asks for on it. Decided
 * 2026-10-23: a species is asked only for parts its table has that sit far enough apart at stage scale for "not that
 * part" to fire (`separable`). The river and the glider are side on, with the whole face in a small corner, so only the
 * tummy and the head are far enough apart; the sprout keeps four, with smaller splotches than the pip had: its nose sits between a cheek and an eye, inside both one's reach.
 */
export const STAR: Record<SpeciesId, { scale: number; mud: number; tummy: number; parts: readonly Part[] }> =
  {
    sprout: { scale: 1.2, mud: 0.55, tummy: 0.7, parts: ['tummy', 'head', 'cheeks', 'ears'] },
    river: { scale: 1.7, mud: 0.7, tummy: 0.9, parts: ['tummy', 'head'] },
    glider: { scale: 1.8, mud: 0.6, tummy: 0.5, parts: ['tummy', 'head'] },
  };

/** The brush's width on a star at `scale`, as a share of `SCRUB_R` in its own units. */
export const brushOn = (scale: number, brush = 1) => (brush * PIP_SCALE) / scale;

/** A level's plan on one species: only the parts it is asked for there, in the plan's order. */
export function planOn(plan: Plan, parts: readonly Part[]): Plan {
  return { ...plan, parts: plan.parts.filter((p) => parts.includes(p)) };
}

export interface Spot {
  part: Part;
  x: number;
  y: number;
  size: number;
}

/** The splotches on a star whose part points (in its own units) are `points`: one on each point of each part asked for. */
export function spotsOn(
  parts: readonly Part[],
  points: (p: Part) => readonly { x: number; y: number }[],
  star: { mud: number; tummy: number },
): Spot[] {
  return parts.flatMap((part) =>
    points(part).map(({ x, y }) => ({
      part,
      x,
      y,
      size: PART_SIZE[part] * (part === 'tummy' ? star.tummy : star.mud),
    })),
  );
}

/** Whether a finger on `b`'s centre would scrub `a` too (it lies in `a`'s reach, exactly as the game tests a touch). */
export const reaches = (a: Spot, b: Spot, brush = 1) =>
  nearMud((b.x - a.x) / a.size, (b.y - a.y) / a.size, a.size, brush);

/** Every pair of different parts' splotches that are too close for "not that part": each centre must lie outside the other's reach. */
export function crowded(spots: readonly Spot[], brush = 1): [Part, Part][] {
  const out: [Part, Part][] = [];
  for (const a of spots)
    for (const b of spots) if (a.part !== b.part && reaches(a, b, brush)) out.push([a.part, b.part]);
  return out;
}

/** A splotch's texture, and the scrub radius in Pip body units: the brush reaches `SCRUB_R / size` texture units. */
export const MUD_W = 120;
export const MUD_H = 96;
export const SCRUB_R = 26;
/**
 * Half the box, from the middle of a splotch's texture, that any speck of its mud can lie in: blob centers at most 28 and 20 away,
 * a speck at most 0.9 of a blob's radius (26) from its center.
 */
export const MUD_BOX = { x: 52, y: 44 };

/** The brush's reach in a splotch's own texture units: the same on screen whatever the splotch's size. */
export function reach(size: number, brush = 1): number {
  return (SCRUB_R * brush) / size;
}

/** How each part is spoken: its word, and whether it is a pair, so the lines read naturally ("Those are my cheeks!", not "That's my cheeks!"). */
export const PHRASES: Record<Part, { word: string; plural: boolean }> = {
  tummy: { word: 'tummy', plural: false },
  head: { word: 'head', plural: false },
  cheeks: { word: 'cheeks', plural: true },
  ears: { word: 'ears', plural: true },
  nose: { word: 'nose', plural: false },
};

/**
 * What each part is for, asked as a clue ("Wash what we hear with!") and told back when a wrong part is touched ("We smell
 * with it."). Every clue is true of exactly one part in the bath, and none says the part's own word.
 */
export const CLUES: Record<Part, { clue: string; job: string }> = {
  ears: { clue: 'what we hear with', job: 'We hear with them.' },
  nose: { clue: 'what we smell with', job: 'We smell with it.' },
  tummy: { clue: 'where our dinner goes', job: 'Our dinner goes in it.' },
  head: { clue: 'where a hat sits', job: 'A hat sits on it.' },
  cheeks: { clue: 'what goes pink when we giggle', job: 'They go pink when we giggle.' },
};

/** A bather's own words for some parts (the pig's nose is its snout); every other part reads from `PHRASES`. */
export type Words = Partial<Record<Part, { word: string; plural: boolean }>>;

/** How a part is spoken on a bather with its own `words`. */
export const phraseOf = (part: Part, words: Words = {}) => words[part] ?? PHRASES[part];

/** The parts as said after "Wash": "my ears", or "my ears and my nose". */
export function askedPhrase(parts: Part[], words: Words = {}): string {
  return parts.map((p) => `my ${phraseOf(p, words).word}`).join(' and ');
}

/** The parts as said after "Clean": "ears", or "ears and nose". */
export function cleanPhrase(parts: Part[], words: Words = {}): string {
  return parts.map((p) => phraseOf(p, words).word).join(' and ');
}

/**
 * Friends in the tub (dive slice 5, decision 1, decided 2026-10-23): from level 3, about a quarter of rounds, a farm
 * friend bathes in place of her pet. The pig came first; the duck, dog, cow, bear, bunny and cat followed (slice 5b).
 */
export const FRIENDS = ['pig', 'duck', 'dog', 'cow', 'bear', 'bunny', 'cat'] as const;
export type Friend = (typeof FRIENDS)[number];
/** The first level a friend may take the tub, and the share of rounds it does (all the friends together). */
export const FRIEND_FROM = 3;
export const FRIEND_SHARE = 0.25;

export interface FriendSpec {
  /** How the opening line names it: "Oink! The pig is muddy!" */
  name: string;
  /** Its colour, as its `Critter` is drawn: the messes' contrast rule and the art room's paints are read against it. */
  color: ColorName;
  /** The sound it makes when it is clean. */
  sound: AnimalSound;
  /** Stage scale, splotch shares and the parts asked for, as `STAR`. */
  scale: number;
  mud: number;
  tummy: number;
  parts: readonly Part[];
  /**
   * Where each part's splotches sit, in `Critter` units (feet at 0, about 250 tall), read from its drawing in
   * `src/art/critter.ts` so a splotch lies on the part it names. Only the parts in `parts` are read.
   */
  points: Partial<Record<Part, readonly { x: number; y: number }[]>>;
  /** Its own word for a part, read from its spec so a word is never false (the pig's snout, the duck's bill and wings). */
  words: Words;
}

/** A pair of points, one each side. */
const pair = (x: number, y: number) => [
  { x: -x, y },
  { x, y },
];
/** The blush ellipses either side of the face (the cat's and the bunny's whiskers lie over them). */
const BLUSH = pair(74, -98);
/** The pointy ears' triangles, the round ears' circles, the floppy flaps outside the body, the long ears above it. */
const POINTY = pair(79, -238);
const ROUND = pair(88, -240);
const FLOPPY = pair(135, -181);
const LONG = pair(48, -305);
/** The little nose disc of the dog, bear, cat and bunny. */
const NOSE = [{ x: 0, y: -106 }];
/** The forehead, above the eyes (-142) and between the ears; low on the belly, under the mouth (-88). */
const HEAD = [{ x: 0, y: -205 }];
const TUMMY = [{ x: 0, y: -35 }];
const ALL: readonly Part[] = ['tummy', 'head', 'cheeks', 'ears', 'nose'];

export const FRIEND: Record<Friend, FriendSpec> = {
  pig: {
    name: 'pig',
    color: 'pink',
    sound: 'oink',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ALL,
    points: {
      // Low on the round belly, well under the snout.
      tummy: [{ x: 0, y: -30 }],
      // The forehead between the ears, over the eyes (-142).
      head: [{ x: 0, y: -200 }],
      cheeks: BLUSH,
      ears: POINTY,
      // The snout disc.
      nose: [{ x: 0, y: -100 }],
    },
    words: { nose: { word: 'snout', plural: false } },
  },
  // No ears and no cheeks (the blush sits right beside the bill): its wings stand in the ears' place, the bill the nose's.
  duck: {
    name: 'duck',
    color: 'yellow',
    sound: 'quack',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ['tummy', 'head', 'ears', 'nose'],
    points: {
      // Lower than the others', clear of the wide bill's reach.
      tummy: [{ x: 0, y: -24 }],
      // Under the head tuft (-234).
      head: HEAD,
      // The part of each wing outside the body.
      ears: pair(136, -84),
      // The middle of the bill.
      nose: [{ x: 0, y: -90 }],
    },
    words: { ears: { word: 'wings', plural: true }, nose: { word: 'bill', plural: false } },
  },
  dog: {
    name: 'dog',
    color: 'brown',
    sound: 'woof',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ALL,
    points: { tummy: TUMMY, head: HEAD, cheeks: BLUSH, ears: FLOPPY, nose: NOSE },
    words: {},
  },
  // A muzzle and no belly: the muzzle reaches down to -22, so it has no cheeks and no tummy, and its nose is the muzzle.
  cow: {
    name: 'cow',
    color: 'white',
    sound: 'moo',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ['head', 'ears', 'nose'],
    points: {
      // Above its eyes (-150), clear of its dark spots and the tuft (-244).
      head: [{ x: 0, y: -212 }],
      ears: FLOPPY,
      // The muzzle, between the nostrils.
      nose: [{ x: 0, y: -72 }],
    },
    words: {},
  },
  bear: {
    name: 'bear',
    color: 'brown',
    sound: 'growl',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ALL,
    points: { tummy: TUMMY, head: HEAD, cheeks: BLUSH, ears: ROUND, nose: NOSE },
    words: {},
  },
  bunny: {
    name: 'bunny',
    color: 'white',
    sound: 'hop',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ALL,
    points: { tummy: TUMMY, head: HEAD, cheeks: BLUSH, ears: LONG, nose: NOSE },
    words: { cheeks: { word: 'whiskers', plural: true } },
  },
  cat: {
    name: 'cat',
    color: 'orange',
    sound: 'meow',
    scale: 1.2,
    mud: 0.8,
    tummy: 0.7,
    parts: ALL,
    points: { tummy: TUMMY, head: HEAD, cheeks: BLUSH, ears: POINTY, nose: NOSE },
    words: { cheeks: { word: 'whiskers', plural: true } },
  },
};

/** A friend's points for one of its parts (none for a part it is not asked for). */
export const friendPoints = (friend: Friend, part: Part) => FRIEND[friend].points[part] ?? [];

/**
 * Who bathes this round: a friend on a naming level from `FRIEND_FROM` (in the ladder: not on This one!), about a quarter of rounds; otherwise null (her
 * pet). `only` (a development hook for the browser checks) puts that friend in the tub on every naming level.
 */
export function pickBather(
  level: number,
  rng: { next(): number; pick<T>(items: readonly T[]): T },
  only?: Friend,
): Friend | null {
  // This one! (`show`) plays before level 3 in the ladder, so her own pet bathes there.
  const plan = planFor(level);
  if (level < FRIEND_FROM || plan.mode !== 'parts' || plan.show) return null;
  if (only) return only;
  return rng.next() < FRIEND_SHARE ? rng.pick(FRIENDS) : null;
}

/** The least time between two spoken names, so a busy finger does not chatter. */
export const NAME_GAP = 2.5;

/**
 * Names each part once a round at its first touch, in free play. A name that comes too soon after the last (or before the
 * opening instruction has finished) is not said and not marked, so the next touch on that part tries again.
 */
export class Namer {
  private readonly said = new Set<Part>();
  private last = -Infinity;

  /** The part to name now for a touch on `part` at `now` seconds, or null. `quiet` holds every name (the pet is still talking). */
  touch(part: Part, now: number, quiet = false): Part | null {
    if (quiet || this.said.has(part) || now - this.last < NAME_GAP) return null;
    this.said.add(part);
    this.last = now;
    return part;
  }

  /** Something else was just said: wait a gap before the next name. */
  spoke(now: number) {
    this.last = now;
  }

  named(part: Part): boolean {
    return this.said.has(part);
  }
}

/** Seconds without a touch on a free level before a muddy spot sparkles and the pet wiggles: an invitation, never a hint. */
export const NUDGE_AFTER = 8;

/** Counts quiet time in free play; `tick` is true once each time NUDGE_AFTER seconds pass without a touch. */
export class IdleNudge {
  private quiet = 0;

  touch() {
    this.quiet = 0;
  }

  tick(dt: number): boolean {
    this.quiet += dt;
    if (this.quiet < NUDGE_AFTER) return false;
    this.quiet = 0;
    return true;
  }
}

/** Seconds without progress on a parts question before the asked-for splotches glow: a free reminder, never a hint. */
export const GLOW_AFTER = 7;

/** Misses on one question before the glow counts as that question's one hint. */
export const MISSES_FOR_HINT = 2;

/**
 * Help on one parts question (decided 2026-10-23): seven quiet seconds light the glow for free; the second miss
 * lights it and counts one hint. At most one hint per question; `ask` starts the next question.
 */
export class QuestionHelp {
  private quiet = 0;
  private missed = 0;
  private glowed = false;
  private counted = false;

  ask() {
    this.quiet = 0;
    this.missed = 0;
    this.glowed = false;
    this.counted = false;
  }

  progress() {
    this.quiet = 0;
  }

  /** True once per question, when the quiet time first passes GLOW_AFTER: light the glow, count nothing. */
  tick(dt: number): boolean {
    this.quiet += dt;
    if (this.glowed || this.quiet <= GLOW_AFTER) return false;
    this.glowed = true;
    return true;
  }

  /** A counted miss. True when it is the one that lights the glow as this question's hint. */
  miss(): boolean {
    this.missed++;
    if (this.counted || this.missed < MISSES_FOR_HINT) return false;
    this.counted = this.glowed = true;
    return true;
  }
}

/** The part to scrub next: any muddy one when scrubbing freely, and otherwise the first the question allows. */
export function nextToScrub(plan: Plan, index: number, clean: (p: Part) => boolean): Part | null {
  if (plan.mode !== 'parts') return plan.parts.find((p) => !clean(p)) ?? null;
  return allowedParts(plan, index, clean)[0] ?? null;
}

/**
 * A zig-zag of scrubbing, in a splotch's own texture units (the middle is 0, 0), whose brush leaves no mud behind: every point
 * of the box mud can lie in is within the brush's reach of the path. Rows are 1.2 reaches apart and stop 0.55 of a reach short
 * of the box's sides, so the corners are still inside it.
 */
export function scrubPath(size: number, brush = 1): { x: number; y: number }[] {
  const r = reach(size, brush);
  const rows = Math.ceil((2 * MUD_BOX.y) / (1.2 * r));
  const half = Math.max(0, MUD_BOX.x - 0.55 * r);
  const path: { x: number; y: number }[] = [];
  for (let k = 0; k < rows; k++) {
    const y = -MUD_BOX.y + ((k + 0.5) * 2 * MUD_BOX.y) / rows;
    const [a, b] = k % 2 ? [half, -half] : [-half, half];
    path.push({ x: a, y }, { x: b, y });
  }
  return path;
}

/** Whether a point in a splotch's own texture units is close enough to scrub it: on the texture, or within the brush's reach of it. */
export function nearMud(lx: number, ly: number, size: number, brush = 1): boolean {
  const r = reach(size, brush);
  return Math.abs(lx) < MUD_W / 2 + r && Math.abs(ly) < MUD_H / 2 + r;
}

/**
 * The splotches a scrub point should count as "not that part" for. The splotches' reaches overlap (the ears reach into the head's,
 * the nose sits inside the tummy's), so a point on a splotch that is asked for is scrubbing it, and a finger rubbing on past one it
 * has just cleaned is still within that splotch's reach (`forgiven`, the caller checks `nearMud` against each splotch it scrubbed): neither is a mistake. A finger that
 * slides on to a different part (outside the reach of what it scrubbed) is told off, so "first this, then that" still teaches.
 */
export function wrongTouches(allowed: Part[], near: Part[], forgiven = false): Part[] {
  return forgiven || near.some((p) => allowed.includes(p)) ? [] : near;
}

/** The index of the point nearest (x, y), for a pat that lands anywhere; null when there are none. */
export function nearestIndex(points: { x: number; y: number }[], x: number, y: number): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** The least distance between two foam puffs, as a share of the brush's reach: a trail, not a pile. */
export const FOAM_GAP = 0.7;
/** The most foam puffs one splotch carries, so a long scrub never builds a heavy drawing. */
export const FOAM_MAX = 24;

/**
 * The white foam trail scrubbing leaves on one splotch (slice 3), in its own texture units: a puff where the brush has been,
 * never closer than `FOAM_GAP` reaches to another and never more than `FOAM_MAX`. Only looks; the shower pops it all.
 */
export class FoamTrail {
  readonly puffs: { x: number; y: number }[] = [];

  constructor(private readonly reach: number) {}

  /** A puff to lay at (x, y), or null when one is already near or the splotch is full. */
  lay(x: number, y: number): { x: number; y: number; r: number } | null {
    if (this.puffs.length >= FOAM_MAX) return null;
    const gap = FOAM_GAP * this.reach;
    if (this.puffs.some((p) => Math.hypot(p.x - x, p.y - y) < gap)) return null;
    this.puffs.push({ x, y });
    return { x, y, r: 0.5 * this.reach };
  }
}

/** The old pip's tummy splotch sat this far above the tub's line, just over the foam: every star sits with its lowest splotch there. */
export const TUMMY_Y = -86;

/**
 * Where the rim's two toys sit, from the middle of the tub's top edge, and their tap circles (in stage units): the duck on the
 * right repeats the instruction, the second toy on the left squeaks and says its name. Each circle is over 100 units across.
 */
/** The tub's rim, this far down the view (sideways or upright: an upright phone's tall wall just shows more tiles). */
export const tubTopFor = (vh: number) => vh * 0.66;
/** The tub's rim is this wide, centred. */
export const RIM_W = 592;
export const DUCK_AT = { x: 236, y: -18 };
export const TOY_AT = { x: -236, y: -18 };
export const DUCK_HIT = { x: DUCK_AT.x, y: DUCK_AT.y - 30, r: 55 };
export const TOY_HIT = { x: TOY_AT.x, y: TOY_AT.y - 30, r: 56 };

/** The second bath toy, chosen by seed each round; the word is what it says. */
export const TOYS = ['boat', 'fish', 'whale'] as const;
export type Toy = (typeof TOYS)[number];

/** Where the bath is, chosen by seed each round (slice 4): each room brings its own mess and its own opening word. */
export const ROOMS = ['bathroom', 'garden', 'beach', 'art', 'kitchen'] as const;
export type Room = (typeof ROOMS)[number];

/** A mess's three shades: the blobs, the dark specks and the light specks. */
export interface Mess {
  fill: number;
  dark: number;
  light: number;
}

/** The art room's paint colours, the rainbow's six. */
export const PAINT_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const;
export type Paint = (typeof PAINT_COLORS)[number];

/** The paints of the art room: the deeper `line` shade of each rainbow colour, so paint reads on a pale highlight too. */
export const PAINTS: Record<Paint, number> = {
  red: 0xc23a40,
  orange: 0xd9731a,
  yellow: 0xd9a520,
  green: 0x4a9a35,
  blue: 0x2f78c9,
  purple: 0x6c45c4,
};

/**
 * Each room's mess and how the opening line says it ("{pet} is {messy}!"). The art room's paint is chosen per pet
 * (`paintsFor`), so its `mess` is null here. The bathroom is the bath before slice 4: the same mud.
 */
export const ROOM_MESS: Record<Room, { mess: Mess | null; messy: string }> = {
  bathroom: { mess: { fill: 0x8b5a2b, dark: 0x6b4423, light: 0xa8743f }, messy: 'muddy' },
  // Dark garden mud with blades of grass in it.
  garden: { mess: { fill: 0x6e4a2a, dark: 0x3f8f2f, light: 0x2f6e22 }, messy: 'muddy and grassy' },
  // Damp grey sand: dry yellow sand would vanish on a yellow or orange pet.
  beach: { mess: { fill: 0xa8946e, dark: 0x8a7652, light: 0xb5a17a }, messy: 'sandy' },
  art: { mess: null, messy: 'covered in paint' },
  // Berry jam with chocolate cake crumbs.
  kitchen: { mess: { fill: 0xa3214f, dark: 0x7a1638, light: 0x5a3a22 }, messy: 'sticky with jam' },
};

/** How far apart two colours look (the "redmean" weighted RGB distance, 0 to about 765). */
export function colorDistance(a: number, b: number): number {
  const [r1, g1, b1] = [(a >> 16) & 255, (a >> 8) & 255, a & 255];
  const [r2, g2, b2] = [(b >> 16) & 255, (b >> 8) & 255, b & 255];
  const rm = (r1 + r2) / 2;
  return Math.sqrt(
    (2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2,
  );
}

/** The least distance at which a mess shade reads on the pet: mud on a red pet is 186, damp sand on an orange one 142; red paint on a red pet (104) fails. */
export const READS_AT = 130;

/**
 * Whether a mess shade reads on a pet of `color`, against both its `fill` and its pale `light`. The swatch stands in for
 * the pet: the illustrated skin is hue-turned toward it (`recolor`), not filled with the exact swatch.
 */
export function readsOn(shade: number, color: ColorName): boolean {
  const tone = swatch[color];
  return colorDistance(shade, tone.fill) >= READS_AT && colorDistance(shade, tone.light) >= READS_AT;
}

/** `a` moved a share `t` of the way to `b`, channel by channel. */
const mix = (a: number, b: number, t: number) =>
  [16, 8, 0].reduce((out, s) => {
    const ca = (a >> s) & 255;
    return out | (Math.round(ca + (((b >> s) & 255) - ca) * t) << s);
  }, 0);

/** A paint mess in `paint`: the blobs, a deeper speck and a lighter one. */
export function paintMess(paint: Paint): Mess {
  const fill = PAINTS[paint];
  return { fill, dark: mix(fill, 0x000000, 0.25), light: mix(fill, 0xffffff, 0.15) };
}

/** Whether every shade of a mess reads on a pet of `color`. */
export const messReadsOn = (mess: Mess, color: ColorName) =>
  [mess.fill, mess.dark, mess.light].every((shade) => readsOn(shade, color));

/** The paints whose every shade reads on a pet of `color` (never its own colour, nor a near one). */
export function paintsFor(color: ColorName): Paint[] {
  return PAINT_COLORS.filter((c) => c !== color && messReadsOn(paintMess(c), color));
}

/**
 * The rooms whose mess reads on a bather of `color`: every room on every pet colour, but mud and damp sand are too near
 * a brown friend's fur (the dog's and the bear's), so they bathe in the garden, the art room and the kitchen.
 */
export const roomsFor = (color: ColorName): Room[] =>
  ROOMS.filter((r) => {
    const mess = ROOM_MESS[r].mess;
    return mess ? messReadsOn(mess, color) : paintsFor(color).length > 0;
  });

/** The round's room and its mess on a bather of `color`, drawn from `rng`: the room, then (in the art room) the paint. */
export function pickRoom(
  rng: { pick<T>(items: readonly T[]): T },
  color: ColorName,
): { room: Room; mess: Mess; messy: string } {
  const room = rng.pick(roomsFor(color));
  const { mess, messy } = ROOM_MESS[room];
  return { room, mess: mess ?? paintMess(rng.pick(paintsFor(color))), messy };
}
