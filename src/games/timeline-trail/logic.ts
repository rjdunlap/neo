/**
 * Timeline Trail's rules: three made-up island places, each a run of four stages from long ago to now; a round names a
 * place and the stages in play; a line is the cards already hung in stage order; a gap is a space before, between or
 * after them. A card has exactly one valid gap (where it sorts among the hung cards), and a wrong gap answers with a
 * reason about what the picture shows. Level 4 hangs two places on one line: the shore and the tree grow side by side,
 * a card's number is its time on the shared line, and each card carries a clue, a little picture of the other place at
 * the same time, which is the only thing that orders one place's card against the other's. Level 5 grows one of two
 * later places (a village green, a bread oven) whose middle picture is the grandest, then asks which of three things is
 * still here in every picture: every stage lists what its picture `shows`, and an element in all of them is still here.
 * Level 6 hangs a misty picture last: sea mist (or leaves) hides the one thing that would tell it from the picture
 * after it, so it honestly fits two gaps, either is right, and from here on the line is the cards in the order she hung
 * them rather than a sorted list. Level 7 builds a line of four, then one picture grows big and she taps the part of it
 * that proves it comes after the picture before: each askable picture has spots over named elements, and only a thing
 * that grows (a tree, a vine, the pet, flowers) proves anything. Everything here is pure; the scene draws it.
 * Level 8 is a different board, drawn to scale: three dinosaur cards with museum dates hang where their dates fall on a
 * line across the last 200 million years (its own section at the end of this file).
 * Definitions: docs/definitions/timeline-trail.md (levels 1–4), docs/definitions/timeline-trail-5-7.md (levels 5–7) and
 * docs/definitions/deep-time-window.md (level 8).
 */
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

// ——— Places and stages ———

export type PlaceId = 'shore' | 'tree' | 'nest' | 'green' | 'oven';
/** The three places of levels 1–3 (level 4 uses two of them). */
export const PLACE_IDS: readonly PlaceId[] = ['shore', 'tree', 'nest'];
/** The two places used only from level 5 on: in each, something grand is replaced by something plainer. */
export const LATER_PLACES = ['green', 'oven'] as const satisfies readonly PlaceId[];
export type LaterPlace = (typeof LATER_PLACES)[number];

export interface Stage {
  /** `<place>-<n>`; the voice line is `trail.card.<id>`. */
  id: string;
  /** What the picture shows, spoken and used in reasons. */
  caption: string;
  /** The element this stage has that the stage before it lacks (the first stage names what only it shows bare). */
  changes: string;
  /** The named elements this picture draws; one in every stage of a place is still here. */
  shows: readonly string[];
}

export interface Place {
  id: PlaceId;
  /** Spoken in "the life of one {place}". */
  name: string;
  /** Oldest first. */
  stages: readonly Stage[];
}

export const PLACES: Record<PlaceId, Place> = {
  shore: {
    id: 'shore',
    name: 'shore',
    stages: [
      {
        id: 'shore-0',
        caption: 'an empty shore with one rock',
        changes: 'bare sand and one rock',
        shows: ['rock'],
      },
      {
        id: 'shore-1',
        caption: 'a little dock on the shore',
        changes: 'little dock',
        shows: ['rock', 'dock'],
      },
      {
        id: 'shore-2',
        caption: 'the dock with a boat shed',
        changes: 'boat shed',
        shows: ['rock', 'dock', 'shed'],
      },
      {
        id: 'shore-3',
        caption: 'the dock with a boat and a lantern',
        changes: 'boat and lantern',
        shows: ['rock', 'dock', 'shed', 'boat', 'lantern'],
      },
    ],
  },
  tree: {
    id: 'tree',
    name: 'tree',
    stages: [
      {
        id: 'tree-0',
        caption: 'a sapling with two leaves',
        changes: 'tiny sapling',
        shows: ['grass', 'sapling'],
      },
      {
        id: 'tree-1',
        caption: 'a young tree',
        changes: 'trunk and a small crown of leaves',
        shows: ['grass', 'trunk', 'crown'],
      },
      { id: 'tree-2', caption: 'a big tree', changes: 'big round crown', shows: ['grass', 'trunk', 'crown'] },
      {
        id: 'tree-3',
        caption: 'the big tree with a swing',
        changes: 'swing',
        shows: ['grass', 'trunk', 'crown', 'swing'],
      },
    ],
  },
  nest: {
    id: 'nest',
    name: 'nest',
    stages: [
      { id: 'nest-0', caption: 'an egg in the nest', changes: 'egg', shows: ['nest', 'egg'] },
      {
        id: 'nest-1',
        caption: 'a hatchling in the nest',
        changes: 'hatchling',
        shows: ['nest', 'hatchling'],
      },
      {
        id: 'nest-2',
        caption: 'a young pet with a first scarf',
        changes: 'scarf',
        shows: ['nest', 'pet', 'scarf'],
      },
      {
        id: 'nest-3',
        caption: 'the pet now, at the treehouse door',
        changes: 'treehouse door',
        shows: ['pet', 'door'],
      },
    ],
  },
  // The later places: stage 1 is the grandest picture, and what tells stage 2 from it is the thing that only grows
  // (the tree, the vine), never the plain bench or table, so no reason ever says "newer has more".
  green: {
    id: 'green',
    name: 'village green',
    stages: [
      {
        id: 'green-0',
        caption: 'a green with a big rock and a sapling',
        changes: 'big rock and a sapling',
        shows: ['big rock', 'sapling'],
      },
      {
        id: 'green-1',
        caption: 'a grand merry-go-round on the green',
        changes: 'merry-go-round',
        shows: ['big rock', 'merry-go-round', 'flags', 'tree'],
      },
      {
        id: 'green-2',
        caption: 'a plain bench by a taller tree',
        changes: 'taller tree',
        shows: ['big rock', 'bench', 'tree'],
      },
      {
        id: 'green-3',
        caption: 'the bench with a flower bed and a big tree',
        changes: 'flower bed',
        shows: ['big rock', 'bench', 'flower bed', 'tree'],
      },
    ],
  },
  oven: {
    id: 'oven',
    name: 'bread oven',
    stages: [
      {
        id: 'oven-0',
        caption: 'a stone oven with a vine shoot',
        changes: 'stone oven and a vine shoot',
        shows: ['stone oven', 'vine shoot'],
      },
      {
        id: 'oven-1',
        caption: 'a fancy stall around the oven',
        changes: 'striped awning',
        shows: ['stone oven', 'striped awning', 'sign', 'bunting', 'vine'],
      },
      {
        id: 'oven-2',
        caption: 'a plain table beside the oven',
        changes: 'longer vine',
        shows: ['stone oven', 'table', 'vine'],
      },
      {
        id: 'oven-3',
        caption: 'the oven with a cat asleep on top',
        changes: 'sleeping cat',
        shows: ['stone oven', 'table', 'vine', 'sleeping cat'],
      },
    ],
  },
};

/** How much a picture shows: the count of its named elements. In the later places the grandest picture is not the newest. */
export const detail = (place: PlaceId, stage: number) => PLACES[place].stages[stage].shows.length;

/** The elements in every stage of a place: what is still here. */
export function stillHere(place: PlaceId): string[] {
  const [first, ...rest] = PLACES[place].stages;
  return first.shows.filter((e) => rest.every((s) => s.shows.includes(e)));
}

/** How many of a place's pictures show an element. */
export const picturesWith = (place: PlaceId, element: string) =>
  PLACES[place].stages.filter((s) => s.shows.includes(element)).length;

/**
 * Level 5's chips for each later place: the grand thing that came and went, and the plainer things a third chip is
 * drawn from. The growing thing (sapling to tree, shoot to vine) is never a chip: she could fairly call it still here.
 */
export const CHIPS: Record<LaterPlace, { grand: string; others: readonly string[] }> = {
  green: { grand: 'merry-go-round', others: ['bench', 'flower bed'] },
  oven: { grand: 'striped awning', others: ['table', 'sleeping cat'] },
};

/** Why a chip is not the answer, in words about the pictures. */
export function chipReason(place: PlaceId, element: string): string {
  const n = picturesWith(place, element);
  return `The ${element} is ${n === 1 ? 'only in one picture' : 'not in every picture'}.`;
}

// ——— The misty picture (level 6) ———

/** Level 6's places: the two whose every stage only adds something, so hiding the added thing hides the time. */
export const MIST_PLACES = ['shore', 'tree'] as const satisfies readonly PlaceId[];
export type MistPlace = (typeof MIST_PLACES)[number];

/** The misty card's number on the line: one past the last stage, so it never collides with a picture's own stage. */
export const MISTY = 4;

/**
 * The stages that can be misted: the picture shows stage `k`, and the veil covers the spot where stage `k + 1`'s new
 * thing would be, so it could be either. The tree has one (leaves over the branch where the swing would hang): its
 * earlier stages differ by the whole tree's size, which nothing could hide.
 */
export const MIST_STAGES: Record<MistPlace, readonly number[]> = { shore: [0, 1, 2], tree: [2] };

/** What hides the telling spot, spoken after the caption when she taps the misty card. */
export function mistHides(place: PlaceId, k: number): string {
  const next = PLACES[place].stages[k + 1].changes;
  return place === 'tree'
    ? `Leaves hide the branch where a ${next} would hang.`
    : `Sea mist hides the spot where a ${next} would be.`;
}

// ——— Show me why (level 7) ———

/** Level 7's places: each has something that only grows. Never the shore, whose every proof is a thing being added. */
export const PROOF_PLACES = ['tree', 'nest', 'green', 'oven'] as const satisfies readonly PlaceId[];
export type ProofPlace = (typeof PROOF_PLACES)[number];

/** A spot on a picture: a named element and its rectangle in picture hundredths, (0, 0) the picture's centre. */
type SpotDef = readonly [element: string, x0: number, y0: number, x1: number, y1: number];

/** The grass either side of the tree, the nest's two ends, and the ground row of the green: shared rectangles. */
const GRASS: SpotDef[] = [
  ['grass', -50, 20, -18, 50],
  ['grass', 18, 20, 50, 50],
];
const ROCK: SpotDef = ['big rock', -50, 20, -20, 50];
const BENCH: SpotDef = ['bench', -18, 20, 18, 50];
const OVEN: SpotDef = ['stone oven', -40, -4, -8, 32];
const VINE: SpotDef = ['vine', -8, -5, 22, 32];
const TABLE: SpotDef = ['table', 22, 12, 52, 42];

/**
 * The spots of every picture level 7 can ask about, by place and stage. A spot is at least 30 hundredths each way (100
 * units in the smallest frame), spots never overlap, and one element may have two (the grass either side of the tree).
 * Never asked: a first stage (nothing comes before it), the tree with its swing (a swing is hung, not grown) and the
 * pet at the treehouse door (the pet stands in front of the door, so the door has no spot of its own).
 */
const SPOTS: Record<ProofPlace, Partial<Record<number, readonly SpotDef[]>>> = {
  tree: {
    1: [['crown', -16, -24, 16, 8], ['trunk', -15, 8, 15, 38], ...GRASS],
    2: [['crown', -37, -50, 37, 12], ['trunk', -15, 12, 15, 42], ...GRASS],
  },
  nest: {
    1: [
      ['hatchling', -16, -8, 16, 28],
      ['nest', -48, 10, -16, 40],
      ['nest', 16, 10, 48, 40],
    ],
    2: [
      ['pet', -20, -18, 20, 26],
      ['nest', -50, 10, -20, 40],
      ['nest', 20, 10, 50, 40],
    ],
  },
  green: {
    1: [['tree', 20, -12, 50, 36], ['merry-go-round', -20, -12, 20, 44], ROCK],
    2: [['tree', 10, -30, 50, 20], ['tree', 20, 20, 50, 50], BENCH, ROCK],
    3: [['tree', 8, -46, 50, 20], ['flower bed', 18, 20, 48, 50], BENCH, ROCK],
  },
  oven: {
    1: [
      ['vine', 4, 6, 34, 36],
      ['stone oven', -32, -2, 2, 32],
      ['striped awning', -42, -50, 18, -4],
    ],
    2: [VINE, OVEN, TABLE],
    3: [VINE, OVEN, TABLE, ['sleeping cat', -32, -36, -2, -6]],
  },
};

/** What has grown since the picture before, by place, stage and element: the only things that prove when. */
const GROWN: Record<ProofPlace, Partial<Record<number, Record<string, string>>>> = {
  tree: {
    1: {
      crown: 'The sapling has grown a round crown of leaves.',
      trunk: 'The thin stem has grown into a trunk.',
    },
    2: { crown: 'The crown of leaves has grown much bigger.', trunk: 'The trunk has grown thicker.' },
  },
  nest: { 1: { hatchling: 'The egg has hatched.' }, 2: { pet: 'The hatchling has grown bigger.' } },
  green: {
    1: { tree: 'The sapling has grown into a young tree.' },
    2: { tree: 'The tree has grown taller.' },
    3: { tree: 'The tree has grown big.', 'flower bed': 'The flowers have grown where there were none.' },
  },
  oven: {
    1: { vine: 'The vine shoot has climbed to the oven’s knee.' },
    2: { vine: 'The vine has climbed halfway up the oven.' },
    3: { vine: 'The vine has climbed over the top of the oven.' },
  },
};

/** Things that could arrive on any day, so they prove nothing about when. */
const ANY_TIME: Record<string, string> = {
  'merry-go-round': 'A merry-go-round can be built any time',
  bench: 'A bench can be built any time',
  'striped awning': 'A stall can be built any time',
  table: 'A table can be set down any time',
  'sleeping cat': 'A cat can nap there on any day',
};
/** The thing that grows in each place, named when a built thing is tapped. */
const GROWER: Record<ProofPlace, string> = { tree: 'tree', nest: 'pet', green: 'tree', oven: 'vine' };

/** The stages of a place level 7 can ask about, ascending. */
export const askable = (place: ProofPlace): number[] =>
  Object.keys(SPOTS[place])
    .map(Number)
    .sort((a, b) => a - b);

/** Whether tapping `element` in the picture of `stage` proves it comes after the stage before. */
export const proves = (place: ProofPlace, stage: number, element: string) =>
  GROWN[place][stage]?.[element] !== undefined;

/**
 * What the pet says about a tapped spot. A proving spot: what has grown. Any other: it is in every picture, or in the
 * picture before too, so it cannot tell when; or it is a thing that could be built or turn up at any time.
 */
export function spotReason(place: ProofPlace, stage: number, element: string): string {
  const grown = GROWN[place][stage]?.[element];
  if (grown) return grown;
  const stages = PLACES[place].stages;
  if (stages.every((s) => s.shows.includes(element)))
    return `The ${element} is in every picture, so it can’t tell us when.`;
  if (stages[stage - 1].shows.includes(element))
    return `The ${element} is in the picture before too, so it can’t tell us when.`;
  return `${ANY_TIME[element]}; the ${GROWER[place]} shows when.`;
}

/** Level 7 asks its question once every card is hung. */
export const proving = (round: Round, line: readonly number[]) =>
  round.level === 7 && round.ask !== undefined && line.length === round.cards.length;

// ——— Levels ———

export interface Plan {
  level: number;
  name: string;
  /** Stages in play. */
  cards: number;
  /** Cards hung before she starts (the pet hangs them). */
  hungAtStart: number;
}

export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Long ago or now?', cards: 2, hungAtStart: 0 },
  { level: 2, name: 'Hang it between', cards: 3, hungAtStart: 2 },
  { level: 3, name: 'Grow the line', cards: 4, hungAtStart: 1 },
  { level: 4, name: 'A clue inside', cards: 4, hungAtStart: 2 },
  { level: 5, name: 'Still here', cards: 4, hungAtStart: 1 },
  { level: 6, name: 'We can’t tell', cards: 4, hungAtStart: 2 },
  { level: 7, name: 'Show me why', cards: 4, hungAtStart: 1 },
  { level: 8, name: 'The long line', cards: 3, hungAtStart: 0 },
  { level: 9, name: 'A second long line', cards: 3, hungAtStart: 0 },
];

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 2 },
  prek: { min: 1, max: 4 },
  school: { min: 2, max: 9 },
};

export function planFor(level: number): Plan {
  return PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];
}

// ——— Rounds ———

export interface Round {
  level: number;
  /** The place on the posts (at level 4, the place whose two cards hang first). */
  place: PlaceId;
  /** Level 4 only: the second place on the line, whose two cards wait loose. */
  other?: PlaceId;
  /** Level 4 only: which place each card (by its time on the shared line) shows. */
  owners?: PlaceId[];
  /** Stage indices in play, ascending (at level 4, times on the shared line; a card shows its owner at that stage). */
  cards: number[];
  /** Stage indices hung before she starts, ascending (level 3's first card; level 2's two ends or two neighbours). */
  hung: number[];
  /** Stage indices waiting in the tray, in their seeded tray order (level 6: the ordinary card, then `MISTY`). */
  loose: number[];
  /** Level 6 only: the misty card shows stage `k` with the spot of stage `k + 1`'s new thing hidden. */
  misty?: { k: number };
  /** Level 5 only: the three elements on the chips, in their seeded order; exactly one is `still`. */
  chips?: string[];
  /** Level 5 only: the element in every picture, the chip that pins to the ribbon. */
  still?: string;
  /** Level 7 only: the stage whose picture grows big once the line is full, to be told from the stage before it. */
  ask?: number;
}

/** Which place the next round shows: a shuffled bag, so every place turns up before any repeats. */
export class PlaceBag<P extends PlaceId = PlaceId> {
  private bag: P[] = [];
  constructor(
    private readonly rng: Rng,
    private readonly ids: readonly P[] = PLACE_IDS as readonly P[],
  ) {}
  next(): P {
    if (!this.bag.length) this.bag = this.rng.shuffle([...this.ids]);
    return this.bag.pop()!;
  }
}

/** Level 4's two places: the shore and the tree grow side by side, so each can show the other in its little picture. */
export const CLUE_PLACES: readonly PlaceId[] = ['shore', 'tree'];

/** The session's bag: rounds take places from it in turn, so consecutive rounds never repeat a place until all three have shown. */
const sessionBag = new PlaceBag(new Rng());
/** Level 5's own bag of the two later places, so the three-place bag above is untouched. */
const laterBag = new PlaceBag<LaterPlace>(new Rng(), LATER_PLACES);
const isLater = (p: PlaceId | undefined): p is LaterPlace =>
  p !== undefined && (LATER_PLACES as readonly PlaceId[]).includes(p);
/** Level 6's own bag of the two places a mist can hide. */
const mistBag = new PlaceBag<MistPlace>(new Rng(), MIST_PLACES);
const isMist = (p: PlaceId | undefined): p is MistPlace =>
  p !== undefined && (MIST_PLACES as readonly PlaceId[]).includes(p);
/** Level 7's own bag of the four places whose pictures hold something that only grows. */
const proofBag = new PlaceBag<ProofPlace>(new Rng(), PROOF_PLACES);
const isProof = (p: PlaceId | undefined): p is ProofPlace =>
  p !== undefined && (PROOF_PLACES as readonly PlaceId[]).includes(p);

/**
 * A round: the place, the stages in play and which hang first. Level 1 shows two stages at least one stage apart, both
 * loose; level 2 drops one stage of the four, hangs two of the remaining three and leaves one loose (any of the three);
 * level 3 uses every stage, hangs the first, and the three others wait in a seeded order; level 5 does the same with a
 * later place and adds three chips (the still-here element, the grand thing and one plainer thing) in a seeded order;
 * level 6 hangs two of three stages of the shore or the tree, leaves one loose and keeps the misty card for last;
 * level 7 is level 3's shape on a place with something that grows, plus the seeded stage it will ask about.
 */
export function roundFor(level: number, rng: Rng, chosen?: PlaceId): Round {
  const plan = planFor(level);
  if (plan.level === 4) {
    // Two places, one line: one place's two cards hang at two seeded times, the other place's two wait loose at the
    // other two times. Nothing in one place's own pictures says where the other's go; only the little picture does.
    const place = chosen && CLUE_PLACES.includes(chosen) ? chosen : rng.pick(CLUE_PLACES);
    const other = CLUE_PLACES.find((p) => p !== place)!;
    const times = [0, 1, 2, 3];
    const hung = rng
      .shuffle([...times])
      .slice(0, 2)
      .sort((a, b) => a - b);
    const owners = times.map((t) => (hung.includes(t) ? place : other));
    const loose = rng.shuffle(times.filter((t) => !hung.includes(t)));
    return { level: plan.level, place, other, owners, cards: times, hung, loose };
  }
  if (plan.level === 5) {
    const place = isLater(chosen) ? chosen : laterBag.next();
    const cards = PLACES[place].stages.map((_s, i) => i);
    const loose = rng.shuffle(cards.slice(1));
    const [still] = stillHere(place);
    const chips = rng.shuffle([still, CHIPS[place].grand, rng.pick(CHIPS[place].others)]);
    return { level: plan.level, place, cards, hung: [cards[0]], loose, chips, still };
  }
  if (plan.level === 6) {
    // The misty card could be stage k or k + 1; the line's ordinary cards are every stage but k, two of them hung, one
    // loose, and the misty card comes last, when the stage k + 1 card is certainly on the line beside its two gaps.
    const place = isMist(chosen) ? chosen : mistBag.next();
    const k = rng.pick(MIST_STAGES[place]);
    const others = PLACES[place].stages.map((_s, i) => i).filter((i) => i !== k);
    const first = rng.pick(others);
    return {
      level: plan.level,
      place,
      cards: [...others, MISTY],
      hung: others.filter((c) => c !== first),
      loose: [first, MISTY],
      misty: { k },
    };
  }
  if (plan.level === 7) {
    const place = isProof(chosen) ? chosen : proofBag.next();
    const cards = PLACES[place].stages.map((_s, i) => i);
    const loose = rng.shuffle(cards.slice(1));
    return { level: plan.level, place, cards, hung: [cards[0]], loose, ask: rng.pick(askable(place)) };
  }
  const place = chosen ?? sessionBag.next();
  const n = PLACES[place].stages.length;
  if (plan.level === 1) {
    const pairs: [number, number][] = [];
    for (let a = 0; a < n; a++) for (let b = a + 2; b < n; b++) pairs.push([a, b]);
    const cards = rng.pick(pairs);
    return { level: plan.level, place, cards: [...cards], hung: [], loose: rng.shuffle([...cards]) };
  }
  if (plan.level === 2) {
    const dropped = rng.int(0, n - 1);
    const cards = Array.from({ length: n }, (_, i) => i).filter((i) => i !== dropped);
    const loose = rng.pick(cards);
    return { level: plan.level, place, cards, hung: cards.filter((c) => c !== loose), loose: [loose] };
  }
  const cards = Array.from({ length: n }, (_, i) => i);
  return { level: plan.level, place, cards, hung: [cards[0]], loose: rng.shuffle(cards.slice(1)) };
}

// ——— The line and its gaps ———

/** How many gaps the line offers: one more than the hung cards, level 1's two posts, or none once level 5's line is full. */
export function gapCount(round: Round, line: readonly number[]): number {
  if (round.level === 1) return 2;
  if (asking(round, line)) return 0;
  return line.length + 1;
}

/** What one card shows: its place and stage, and at level 4 its clue, the other place at the same time. */
export interface CardFace {
  place: PlaceId;
  stage: number;
  /** The little picture in the card's corner (level 4): the other place as it was when this picture was made. */
  clue?: { place: PlaceId; stage: number };
  /**
   * The misty card (level 6): the two stages it could be. `stage` is the earlier, the picture actually drawn; the veil
   * covers where the later one's new thing would be.
   */
  could?: readonly [number, number];
}

/** The face of card `n`: its own place's stage n, at level 4 its owner and clue, and level 6's misty card its two readings. */
export function faceOf(round: Round, n: number): CardFace {
  if (round.misty && n === MISTY) {
    const k = round.misty.k;
    return { place: round.place, stage: k, could: [k, k + 1] };
  }
  if (round.level !== 4 || !round.owners || !round.other) return { place: round.place, stage: n };
  const place = round.owners[n];
  const other = place === round.place ? round.other : round.place;
  return { place, stage: n, clue: { place: other, stage: n } };
}

/**
 * How two faces compare by what the pictures show: negative when `a` is older, positive when newer, null when nothing in
 * them decides it. One place's pictures compare by stage; two places' compare only through a clue that shows the other.
 */
export function compareFaces(a: CardFace, b: CardFace, clues = true): number | null {
  if (a.place === b.place) return a.stage - b.stage;
  if (!clues) return null;
  if (a.clue && a.clue.place === b.place) return a.clue.stage - b.stage;
  if (b.clue && b.clue.place === a.place) return a.stage - b.clue.stage;
  return null;
}

/**
 * Every gap where card `n` could hang without any picture contradicting the order: each hung card it can be compared
 * with must be on the right side of it. With the clues there is exactly one; without them (`clues: false`), a level-4
 * card of the second place fits several, because only the little picture ties the two places' times together. A misty
 * card fits a gap when some stage it could be is no older than every card before the gap and no newer than every card
 * after it, so hung last it fits exactly two: either side of the card it might be a second picture of.
 */
export function fittingGaps(round: Round, line: readonly number[], n: number, clues = true): number[] {
  const me = faceOf(round, n);
  const readings = (f: CardFace) => f.could ?? [f.stage];
  const fits: number[] = [];
  for (let gap = 0; gap <= line.length; gap++) {
    const ok = readings(me).some((s) =>
      line.every((m, i) => {
        const them = faceOf(round, m);
        return readings(them).some((t) => {
          const c = compareFaces({ ...me, stage: s }, { ...them, stage: t }, clues);
          // Nothing decides it, or (a misty card only) the two could be the same moment: either side is honest.
          if (c === null || c === 0) return true;
          return i < gap ? c > 0 : c < 0;
        });
      }),
    );
    if (ok) fits.push(gap);
  }
  return fits;
}

/**
 * The gaps where a card fits given the cards already hung: exactly one for every ordinary card at every level, exactly
 * two for level 6's misty card. Level 1 offers the two posts, and the older card belongs on the left; the others are
 * decided by what the pictures (and level 4's clues) show.
 */
export function validGaps(round: Round, line: readonly number[], stage: number): number[] {
  if (round.level === 1) return [stage === Math.min(...round.cards) ? 0 : 1];
  return fittingGaps(round, line, stage);
}

/** A caption read after "the": "an empty shore" becomes "empty shore", "the dock" stays "dock". */
export const bare = (caption: string) => caption.replace(/^(a|an|the) /i, '');

/**
 * Why `card` cannot hang on the wrong side of `neighbour` (`after`: it belongs after it), in words about what the
 * pictures show: the card's own picture when both show one place, else the little picture in its corner.
 */
export function reasonFor(round: Round, card: number, neighbour: number, after: boolean): string {
  const me = faceOf(round, card);
  const them = faceOf(round, neighbour);
  const theirs = PLACES[them.place].stages;
  const caption = bare(theirs[them.stage].caption);
  if (me.place === them.place) {
    const mine = PLACES[me.place].stages;
    return after
      ? `This picture already has the ${mine[me.stage].changes}, so it comes after the ${caption}.`
      : `This picture has no ${theirs[them.stage].changes} yet, so it comes before the ${caption}.`;
  }
  // Two places: the little picture shows the neighbour's place as it was when this picture was made.
  const clue = me.clue!;
  const name = PLACES[them.place].name;
  return after
    ? `In the little picture, the ${name} already has the ${theirs[clue.stage].changes}, so this comes after the ${caption}.`
    : `In the little picture, the ${name} has no ${theirs[them.stage].changes} yet, so this comes before the ${caption}.`;
}

export type Placement = { ok: true; line: number[] } | { ok: false; reason: string; line: readonly number[] };

/**
 * Hang a card in a gap. Any fitting gap returns the new line with the card put in at that gap, so the line is the cards
 * in the order she hung them: for an ordinary card that is stage order (its one fitting gap is where it sorts), and the
 * misty card stays on whichever side she chose. Any other gap returns the line untouched and a reason about what the
 * picture shows, built from the hung neighbour the card is wrongly before or after, measured from the nearest fitting gap.
 */
export function place(round: Round, line: readonly number[], stage: number, gap: number): Placement {
  const valid = validGaps(round, line, stage);
  if (valid.includes(gap)) return { ok: true, line: [...line.slice(0, gap), stage, ...line.slice(gap)] };
  if (round.level === 1) {
    // The only wrong answer: the newer picture called "long ago" (or the older one hung at "now").
    const other = round.cards.find((c) => c !== stage)!;
    return { ok: false, reason: reasonFor(round, stage, other, stage > other), line };
  }
  // Too early, the hung card just after the gap is older than this one; too late, the one just before it is newer.
  if (gap < valid[0]) return { ok: false, line, reason: reasonFor(round, stage, line[gap], true) };
  return { ok: false, line, reason: reasonFor(round, stage, line[gap - 1], false) };
}

/** The loose cards she can reach: level 6's misty card waits out of the tray until every other card is hung. */
export const inTray = (round: Round, loose: readonly number[]): number[] =>
  round.misty && loose.length > 1 ? loose.filter((c) => c !== MISTY) : [...loose];

/** The loose card the ghost finger takes next: the oldest (the misty card, numbered past every stage, last), so any line it builds is legal. */
export function nextCard(round: Round, loose: readonly number[]): number | null {
  if (!loose.length) return null;
  if (round.level === 1) return Math.min(...round.cards);
  return Math.min(...loose);
}

// ——— Misses and hints ———

/**
 * Keeps the round's accounting: a miss per distinct wrong drop (the same card in the same wrong gap again repeats the
 * reason and counts nothing), a glow on a card's valid gap (both, for the misty card) after its second miss (one hint a card, at most), and
 * Show a hint for the card in hand (the same single hint). Level 5's three chips count the same way as one more card:
 * a miss per distinct wrong chip, the right chip glowing after the second, one hint at most. Level 7's question counts
 * the same way again: a miss per distinct wrong element tapped, the proving spots glowing after the second.
 */
export class Tally {
  /** The key level 5's chip set counts under, as a card's stage does: `missed(CHIP_SET, chip)`, `help(CHIP_SET)`. */
  static readonly CHIP_SET = -1;
  /** The key level 7's question counts under: `missed(PROOF, element's index)`, `help(PROOF)`. */
  static readonly PROOF = -2;
  misses = 0;
  hints = 0;
  private wrong = new Map<number, number>();
  private last: { stage: number; gap: number } | null = null;
  private hinted = new Set<number>();
  /** The stage whose valid gap glows, or null. */
  glowing: number | null = null;

  /** A wrong drop of `stage` in `gap`: whether it counted, and whether the glow just lit. */
  missed(stage: number, gap: number): { counted: boolean; lit: boolean } {
    if (this.last && this.last.stage === stage && this.last.gap === gap)
      return { counted: false, lit: false };
    this.last = { stage, gap };
    this.misses++;
    const n = (this.wrong.get(stage) ?? 0) + 1;
    this.wrong.set(stage, n);
    if (n >= 2 && !this.hinted.has(stage)) return { counted: true, lit: this.help(stage) };
    return { counted: true, lit: false };
  }

  /** Light the card's valid gap, once per card; true when it lit now. */
  help(stage: number): boolean {
    if (this.hinted.has(stage)) {
      this.glowing = stage;
      return false;
    }
    this.hinted.add(stage);
    this.hints++;
    this.glowing = stage;
    return true;
  }

  /** The card was hung: its glow goes out and the last wrong drop no longer repeats. */
  hung(stage: number) {
    if (this.glowing === stage) this.glowing = null;
    this.last = null;
  }
}

// ——— Layout ———

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}
export const centre = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export const CARD = 150;
/** A loose card's or chip's touch box: its picture and a 6-unit rim all round. */
export const CARD_HIT = CARD + 12;
export const GAP_W = 110;
export const GAP_H = 150;
/** Between a card and a gap. */
const SPACE = 24;
/** Between the two rows when the line wraps. */
const ROW_SPACE = 36;
/** A post's own width, picture included. */
const POST_W = 112;
/** Where the posts start: below the home and help buttons in the top-left corner. */
const POST_Y = 150;
/** The post's small picture hangs this far below its top (its centre a further 48 down). */
export const POST_PICTURE_Y = 70;

export interface LineLayout {
  posts: { left: Rect; right: Rect };
  /** Each hung card's rectangle, in line order. */
  cards: Rect[];
  /** Each gap's rectangle, gap 0 first (the posts themselves while level 1's line is empty). */
  gaps: Rect[];
  /** The y of each row the line uses (one or two). */
  rows: number[];
  /** Loose cards' rectangles, tray order. */
  tray: Rect[];
  /** The flipbook frame. */
  frame: Rect;
  /** Level 5, once the line is full: the "still here" ribbon under the row of cards, the chips' drop target. */
  ribbon?: Rect;
  /** Level 5, once the line is full: the three chips, where the tray was. */
  chips: Rect[];
}

/** The ribbon's height: a full-size drop target. */
export const RIBBON_H = 100;
/** Level 5 asks its question once every card is hung. */
export const asking = (round: Round, line: readonly number[]) =>
  round.level === 5 && line.length === round.cards.length;

/** The flipbook frame, in the middle: 360 across in landscape, 420 in portrait. Level 7's big picture uses it too. */
export function frameRect(v: View): Rect {
  const wide = v.w >= v.h;
  const size = wide ? 360 : 420;
  return { x: (v.w - size) / 2, y: wide ? 100 : 180, w: size, h: size };
}

/**
 * Posts at the edges, the line between them (wrapping into two rows when its cards and gaps do not fit one), the tray
 * below and the flipbook frame in the middle. Every target keeps full size; null when the view cannot hold them.
 * Level 5's full line needs no gaps any more, so its four cards stand in one row with the ribbon under them and the
 * three chips where the tray was; null rather than a smaller ribbon or chip.
 */
export function lineLayout(
  round: Round,
  line: readonly number[],
  looseCount: number,
  v: View,
): LineLayout | null {
  const wide = v.w >= v.h;
  // Landscape: tall posts at the sides with the line between them. Portrait: shorter posts in the top corners, the line
  // below them across the width (two rows when it does not fit one), the tray at the bottom.
  // Level 1 hangs its cards on the posts themselves, so they stand a little further in to give a full card room.
  const px = round.level === 1 ? 40 : 16;
  // The posts start below the corner buttons; level 1's cards hang on the posts, so those stay tall in portrait too.
  const postH = wide || round.level === 1 ? 330 : 230;
  const posts = {
    left: { x: px, y: POST_Y, w: POST_W, h: postH },
    right: { x: v.w - px - POST_W, y: POST_Y, w: POST_W, h: postH },
  };
  const trayY = v.h - CARD - 28;
  const trayLeft = 176;
  const trayRight = v.w - 24;
  /** `count` card-sized places along the tray, or null when they do not fit side by side. */
  const trayRects = (count: number): Rect[] | null => {
    const step = Math.min(CARD + SPACE, (trayRight - trayLeft - CARD) / Math.max(1, count - 1) || 0);
    const start = (trayLeft + trayRight) / 2 - (step * (Math.max(1, count) - 1)) / 2 - CARD / 2;
    const rects = Array.from({ length: count }, (_, i) => ({
      x: start + i * step,
      y: trayY,
      w: CARD,
      h: CARD,
    }));
    if (count > 1 && step < CARD) return null;
    if (rects.length && (rects[0].x < trayLeft || rects[rects.length - 1].x + CARD > trayRight)) return null;
    return rects;
  };
  const tray = trayRects(looseCount);
  if (!tray) return null;

  const frame = frameRect(v);

  const gapsN = gapCount(round, line);
  if (round.level === 1) {
    // The posts are the two gaps, and a hung card sits on its post.
    const pic = (p: Rect): Rect => ({
      x: p.x + p.w / 2 - CARD / 2,
      y: p.y + p.h - GAP_H - 20,
      w: CARD,
      h: GAP_H,
    });
    const gaps = [pic(posts.left), pic(posts.right)];
    return {
      posts,
      cards: line.map((_s, i) => gaps[i]),
      gaps,
      rows: [posts.left.y + posts.left.h - GAP_H / 2 - 20],
      tray,
      frame,
      chips: [],
    };
  }
  const left = wide ? posts.left.x + posts.left.w + 12 : 24;
  const right = wide ? posts.right.x - 12 : v.w - 24;
  const room = right - left;
  const lineTop = wide ? posts.left.y + 40 : posts.left.y + posts.left.h + 20;
  const lineBottom = trayY - 30;
  if (asking(round, line)) {
    // The cards in one row, no gaps, the ribbon under them as wide as the row, the chips in the tray.
    const chips = trayRects(round.chips?.length ?? 3);
    const rowW = line.length * CARD + (line.length - 1) * SPACE;
    const blockH = CARD + 16 + RIBBON_H;
    if (!chips || rowW > room || blockH > lineBottom - lineTop) return null;
    const top = (lineTop + lineBottom) / 2 - blockH / 2;
    const x0 = (left + right) / 2 - rowW / 2;
    const cards = line.map((_s, i) => ({ x: x0 + i * (CARD + SPACE), y: top, w: CARD, h: CARD }));
    const ribbon = { x: x0, y: top + CARD + 16, w: rowW, h: RIBBON_H };
    return { posts, cards, gaps: [], rows: [top + CARD / 2], tray, frame, ribbon, chips };
  }
  // Items in line order: gap, card, gap, card, …, gap.
  type Item = { kind: 'gap' | 'card'; index: number; w: number };
  const items: Item[] = [];
  for (let g = 0; g < gapsN; g++) {
    items.push({ kind: 'gap', index: g, w: GAP_W });
    if (g < line.length) items.push({ kind: 'card', index: g, w: CARD });
  }
  const width = (its: Item[]) => its.reduce((s, it) => s + it.w, 0) + SPACE * (its.length - 1);
  let rowsOf: Item[][];
  if (width(items) <= room) rowsOf = [items];
  else {
    // Break after a card so each row starts and ends usefully; the first row takes the larger half.
    const cardsHung = line.length;
    const firstCards = Math.ceil(cardsHung / 2);
    const cut = items.findIndex((it) => it.kind === 'card' && it.index === firstCards - 1) + 1;
    rowsOf = [items.slice(0, cut), items.slice(cut)];
  }
  // Upright, a wrapped row may run to 16 units from each edge: a full line's second row (two cards between three gaps,
  // 726 across) is 6 wider than the 720 a 768-wide phone leaves inside the usual margins, and without it the finished
  // line, and level 7's question after it, had no layout at all there. Rows are centred, so nothing else moves.
  const reach = wide ? room : Math.max(room, v.w - 32);
  if (rowsOf.some((r) => width(r) > reach)) return null;
  const rowH = Math.max(CARD, GAP_H);
  const mid = (lineTop + lineBottom) / 2;
  const rows =
    rowsOf.length === 1
      ? [wide ? posts.left.y + posts.left.h - GAP_H / 2 - 20 : mid]
      : [mid - rowH / 2 - ROW_SPACE / 2, mid + rowH / 2 + ROW_SPACE / 2];
  if (rows[rows.length - 1] + rowH / 2 > lineBottom) return null;
  const cards: Rect[] = [];
  const gaps: Rect[] = [];
  rowsOf.forEach((its, r) => {
    let x = (left + right) / 2 - width(its) / 2;
    for (const it of its) {
      const h = it.kind === 'card' ? CARD : GAP_H;
      const rect = { x, y: rows[r] - h / 2, w: it.w, h };
      (it.kind === 'card' ? cards : gaps)[it.index] = rect;
      x += it.w + SPACE;
    }
  });
  return { posts, cards, gaps, rows, tray, frame, chips: [] };
}

// ——— Level 7's frame ———

/** A card's white rim, as a share of its size; the big picture in level 7's frame is drawn without one. */
export const CARD_RIM = 0.06;
/** The frame's own border inside its rectangle: the picture fills the rest. */
export const FRAME_BORDER = 12;

export interface ProofSpot extends Rect {
  element: string;
  proves: boolean;
}

/** The spots of the picture of `stage`, as screen rectangles on the picture that fills `frame` inside its border. */
export function proofSpots(place: ProofPlace, stage: number, frame: Rect): ProofSpot[] {
  const u = (frame.w - FRAME_BORDER * 2) / 100;
  const cx = frame.x + frame.w / 2;
  const cy = frame.y + frame.h / 2;
  // Whole screen units, so spots that share an edge in the table share it exactly on screen.
  return (SPOTS[place][stage] ?? []).map(([element, x0, y0, x1, y1]) => {
    const x = Math.round(cx + x0 * u);
    const y = Math.round(cy + y0 * u);
    return {
      element,
      proves: proves(place, stage, element),
      x,
      y,
      w: Math.round(cx + x1 * u) - x,
      h: Math.round(cy + y1 * u) - y,
    };
  });
}

/** The spot under a point, or null: a tap on any other part of the frame is free. */
export const spotAt = (spots: readonly ProofSpot[], p: Pt): ProofSpot | null =>
  spots.find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) ?? null;

export interface ProofLayout {
  /** The big picture's frame (the flipbook's). */
  frame: Rect;
  /** The picture before it, at card size: beside the frame in landscape, under it in portrait. */
  before: Rect;
  spots: ProofSpot[];
}

/** Level 7's question: the asked picture in the flipbook frame with its spots, and the card before it at full size. */
export function proofLayout(round: Round, v: View): ProofLayout | null {
  if (round.ask === undefined || !isProof(round.place)) return null;
  const frame = frameRect(v);
  const wide = v.w >= v.h;
  // The frame's wooden rim reaches 16 past its rectangle.
  const before = wide
    ? { x: frame.x - 16 - 24 - CARD, y: frame.y + frame.h / 2 - CARD / 2, w: CARD, h: CARD }
    : { x: frame.x + frame.w / 2 - CARD / 2, y: frame.y + frame.h + 16 + 24, w: CARD, h: CARD };
  if (before.x < 0 || before.y + before.h > v.h) return null;
  return { frame, before, spots: proofSpots(round.place, round.ask, frame) };
}

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// ——— Levels 8 and 9: the long lines ———

/** The cards, oldest first: level 8's three dinosaurs, level 9's Triceratops, Basilosaurus and Woolly mammoth. */
export type DeepId =
  'stegosaurus' | 'iguanodon' | 'tyrannosaurus' | 'triceratops' | 'basilosaurus' | 'mammoth';
export interface DeepCard {
  id: DeepId;
  name: string;
  /** When it lived, in millions of years ago: `from` the older end, `to` the younger. */
  from: number;
  to: number;
  /** The card's big numbers ("152–145") and the words under them, in the unit the dates are read in. */
  face: string;
  unit: 'million' | 'thousand';
  /** The dates said aloud ("152 to 145 million years ago"). */
  dates: string;
}
const card = (id: DeepId, name: string, from: number, to: number): DeepCard => ({
  id,
  name,
  from,
  to,
  face: `${from}–${to}`,
  unit: 'million',
  dates: `${from} to ${to} million years ago`,
});
/**
 * The Natural History Museum's Dino Directory dates (opened 2026-11-30), each checked against a second museum source
 * (docs/definitions/deep-time-window.md and its verification entry).
 */
export const DEEP_CARDS: readonly DeepCard[] = [
  card('stegosaurus', 'Stegosaurus', 152, 145),
  card('iguanodon', 'Iguanodon', 140, 110),
  card('tyrannosaurus', 'Tyrannosaurus', 68, 66),
];
/**
 * Level 9's cards (docs/definitions/timeline-trail-second-long-line.md): NHM and Britannica for Triceratops,
 * Britannica and the Smithsonian for Basilosaurus, AMNH and Britannica for the woolly mammoth, whose dates are read
 * in thousands (400 thousand to 4 thousand years ago, 0.4 to 0.004 million).
 */
export const DEEP_CARDS_2: readonly DeepCard[] = [
  card('triceratops', 'Triceratops', 68, 66),
  card('basilosaurus', 'Basilosaurus', 41, 34),
  {
    id: 'mammoth',
    name: 'Woolly mammoth',
    from: 0.4,
    to: 0.004,
    face: '400–4',
    unit: 'thousand',
    dates: '400 thousand to 4 thousand years ago',
  },
];
/** The line runs from 200 million years ago (its long-ago post) to now. */
export const DEEP_SPAN = 200;
/** The numbered marks, every 50 million years; the other end is the *now* post. */
export const DEEP_MARKS: readonly number[] = [200, 150, 100, 50];
/** A card is accepted this many million years either side of its dates. */
export const WINDOW_PAD = 12;
/** A drop counts as on the line when the card's centre is within this of it, across the line. */
export const DEEP_BAND = 120;
/** The close-up window shows this many million years, at 12 units each. */
export const CLOSE_SPAN = 30;
export const CLOSE_PER = 12;
/** The question chips: the far card or today. */
export const DEEP_CHIP = { w: 140, h: 100 } as const;
export type DeepGuess = 'far' | 'today';

/** One long line: its cards, scale, marks, windows, close look, question and words. */
export interface DeepPlan {
  level: number;
  cards: readonly DeepCard[];
  /** Million years from the long-ago post to now, and the numbered marks. */
  span: number;
  marks: readonly number[];
  /** Small ticks every `tick` million years. */
  tick: number;
  /** Each card's window: its dates widened this much at each end. */
  pad: number;
  /** The close look: this many million years at `closePer` units each, numbered every `closeStep`. */
  closeSpan: number;
  closePer: number;
  closeStep: number;
  /** The card that hangs on a longer string (a second row), or -1 when all hang in one row. */
  longString: number;
  /** The question: is `near` closer in time to `far`, or to today? (Card indices.) */
  far: number;
  near: number;
  /** The level's own voice lines (`instruct`, `ask`, `chip`, `card`, `nearer`, `older`, `help`, `answer`). */
  voice: 'deeptime' | 'deeptime2';
}
export const DEEP_PLANS: readonly DeepPlan[] = [
  {
    level: 8,
    cards: DEEP_CARDS,
    span: DEEP_SPAN,
    marks: DEEP_MARKS,
    tick: 10,
    pad: WINDOW_PAD,
    closeSpan: CLOSE_SPAN,
    closePer: CLOSE_PER,
    closeStep: 5,
    longString: 1,
    far: 0,
    near: 2,
    voice: 'deeptime',
  },
  {
    level: 9,
    cards: DEEP_CARDS_2,
    span: 80,
    marks: [80, 60, 40, 20],
    tick: 5,
    pad: 10,
    closeSpan: 12,
    closePer: 30,
    closeStep: 2,
    longString: -1,
    far: 0,
    near: 2,
    voice: 'deeptime2',
  },
];
/** The long line for a level: 9's for 9 and up, else 8's. */
export const deepPlan = (level: number): DeepPlan => (level >= 9 ? DEEP_PLANS[1] : DEEP_PLANS[0]);

/** Where a card hangs: the middle of its dates. */
export const hangAt = (c: DeepCard) => (c.from + c.to) / 2;
/** A card's accepted window: its dates widened by the plan's pad (`WINDOW_PAD` on level 8) at each end. */
export const windowOf = (c: DeepCard, pad: number = WINDOW_PAD) => ({ old: c.from + pad, young: c.to - pad });

/** The round's answer, at every edge of the dates: the shortest far-to-near gap and the longest near-to-today one. */
export function deepGaps(plan: DeepPlan = DEEP_PLANS[0]) {
  const far = plan.cards[plan.far],
    near = plan.cards[plan.near];
  return { shortestSteg: far.to - near.from, longestToday: near.from };
}
/** The ropes at the finish: far card to near card (hang point to hang point), then near card to now, in millions of years. */
export function deepRopes(plan: DeepPlan = DEEP_PLANS[0]) {
  const far = plan.cards[plan.far],
    near = plan.cards[plan.near];
  return { steg: hangAt(far) - hangAt(near), today: hangAt(near) };
}

/** A long-line round: the tray's seeded order of the three cards (indices into `DEEP_CARDS`). */
export const deepTray = (rng: Rng): number[] => rng.shuffle([0, 1, 2]);

export interface DeepLayout {
  plan: DeepPlan;
  /** The line runs across (landscape) or down (upright). */
  wide: boolean;
  /** The long-ago end (200) and the now end (0) of the line. */
  a: Pt;
  b: Pt;
  /** Units per million years along the line. */
  per: number;
  /** Each card's place in the tray, by card index. */
  tray: Rect[];
  /** The question's two chips: Stegosaurus, then today. */
  chips: Rect[];
  /** Each card's place once hung, by card index (Iguanodon on the long string, a second row further out). */
  hung: Rect[];
  /** Each numbered mark's label box. */
  marks: { t: number; box: Rect }[];
  /** Where the two ropes come to rest at the finish, side by side, the far card's first. */
  ropes: [Pt, Pt];
  /** The *now* post's picture and its word. */
  now: { pic: Rect; label: Rect };
}

/** The point on the line at `t` million years ago. */
export function along(l: DeepLayout, t: number): Pt {
  const k = (l.plan.span - t) / l.plan.span;
  return { x: l.a.x + (l.b.x - l.a.x) * k, y: l.a.y + (l.b.y - l.a.y) * k };
}
/** The time on the line at `p` (not clamped), and how far `p` is from the line across it. */
export function timeAt(l: DeepLayout, p: Pt): { t: number; off: number } {
  const s = l.wide ? (p.x - l.a.x) / l.per : (p.y - l.a.y) / l.per;
  return { t: l.plan.span - s, off: l.wide ? p.y - l.a.y : p.x - l.a.x };
}

/** A rectangle `w` × `h` centred on `p`. */
const around = (p: Pt, w: number, h: number): Rect => ({ x: p.x - w / 2, y: p.y - h / 2, w, h });

/**
 * The long line. Landscape: across at y = 310 from x = 82 to 82 from the right, the numbers just above it, the tray and
 * the chips in a row along the top, the hung cards below the line. Upright: down at x = 230 from y = 130 to 94 above
 * the bottom, the numbers to its left, the tray and chips in a column on the right, the hung cards right of the line.
 * Level 9 hangs every card in one row, so its landscape line sits lower (y = 350) with the tray higher, and its *now*
 * picture moves clear of the woolly mammoth, which hangs right by the now post.
 * Null when the view is too small to hold it at full size.
 */
export function deepLayout(v: View, plan: DeepPlan = DEEP_PLANS[0]): DeepLayout | null {
  const wide = v.w >= v.h;
  const oneRow = plan.longString < 0;
  const hungDepth = [30, 30 + CARD + 20];
  const deepest = oneRow ? hungDepth[0] : hungDepth[1];
  const depthOf = (i: number) => hungDepth[i === plan.longString ? 1 : 0];
  if (wide) {
    const y = oneRow ? 350 : 310;
    if (v.h < y + deepest + CARD + 16) return null;
    const a = { x: 82, y },
      b = { x: v.w - 82, y };
    const per = (b.x - a.x) / plan.span;
    // The top row: two chips then three cards, spread across from just right of the corner buttons.
    const x0 = 140,
      room = v.w - 16 - x0,
      need = 2 * DEEP_CHIP.w + 3 * CARD;
    if (room < need + 4 * 12) return null;
    const space = Math.min(40, (room - need) / 4);
    const top = oneRow ? 56 : 90;
    let x = x0;
    const chips = [0, 1].map(() => {
      const r = { x, y: top + (CARD - DEEP_CHIP.h) / 2, w: DEEP_CHIP.w, h: DEEP_CHIP.h };
      x += DEEP_CHIP.w + space;
      return r;
    });
    const tray = [0, 1, 2].map(() => {
      const r = { x, y: top, w: CARD, h: CARD };
      x += CARD + space;
      return r;
    });
    const now = oneRow
      ? { pic: around({ x: b.x, y: 247 }, 76, 76), label: around({ x: b.x - 64, y: y - 40 }, 90, 44) }
      : { pic: around({ x: b.x, y: b.y - 84 }, 84, 84), label: around({ x: b.x, y: b.y + 54 }, 90, 44) };
    const l: DeepLayout = { plan, wide, a, b, per, tray, chips, hung: [], marks: [], ropes: [a, a], now };
    l.hung = plan.cards.map((c, i) => {
      const p = along(l, hangAt(c));
      return around({ x: p.x, y: y + depthOf(i) + CARD / 2 }, CARD, CARD);
    });
    l.marks = plan.marks.map((t) => ({ t, box: around({ x: along(l, t).x, y: y - 40 }, 90, 44) }));
    l.ropes = [
      { x: x0, y: top + 40 },
      { x: x0, y: top + 110 },
    ];
    return l;
  }
  const x = 230;
  const a = { x, y: 130 },
    b = { x, y: v.h - 94 };
  const per = (b.y - a.y) / plan.span;
  const colX = v.w - 16 - CARD,
    space = 24;
  if (colX < x + hungDepth[1] + CARD + 16) return null;
  if (a.y + 2 * DEEP_CHIP.h + 3 * CARD + 4 * space > v.h - 16) return null;
  let y0 = a.y;
  const chips = [0, 1].map(() => {
    const r = { x: colX + (CARD - DEEP_CHIP.w) / 2, y: y0, w: DEEP_CHIP.w, h: DEEP_CHIP.h };
    y0 += DEEP_CHIP.h + space;
    return r;
  });
  y0 += space;
  const tray = [0, 1, 2].map(() => {
    const r = { x: colX, y: y0, w: CARD, h: CARD };
    y0 += CARD + space;
    return r;
  });
  // Level 9: in the open lane right of the hung cards, clear of the mammoth hanging by the post and of the close-up
  // window (220 across at the right margin), so a look near now leaves the now picture and its word in sight.
  const nowX = oneRow ? Math.min((x + hungDepth[0] + CARD + colX) / 2, v.w - 16 - 220 - 20 - 45) : b.x + 104;
  const now = oneRow
    ? { pic: around({ x: nowX, y: b.y - 36 }, 84, 84), label: around({ x: nowX, y: b.y + 30 }, 90, 44) }
    : { pic: around({ x: nowX, y: b.y - 20 }, 84, 84), label: around({ x: nowX, y: b.y + 40 }, 90, 44) };
  const l: DeepLayout = { plan, wide, a, b, per, tray, chips, hung: [], marks: [], ropes: [a, a], now };
  l.hung = plan.cards.map((c, i) => {
    const p = along(l, hangAt(c));
    return around({ x: x + depthOf(i) + CARD / 2, y: p.y }, CARD, CARD);
  });
  l.marks = plan.marks.map((t) => ({ t, box: around({ x: x - 60, y: along(l, t).y }, 90, 44) }));
  l.ropes = [
    { x: colX + 40, y: a.y },
    { x: colX + 110, y: a.y },
  ];
  return l;
}

/** How long a card's accepted window is along the line, in units: the part of it on the line. */
export const windowLength = (l: DeepLayout, c: DeepCard) => {
  const w = windowOf(c, l.plan.pad);
  return (Math.min(l.plan.span, w.old) - Math.max(0, w.young)) * l.per;
};

export type DeepDrop =
  { kind: 'free' } | { kind: 'hang' } | { kind: 'miss'; mark: number; side: 'nearer' | 'older'; key: number };

/**
 * A card let go with its centre at `p`. Off the line's band (or past either post) is free; inside its own window it
 * hangs; elsewhere on the line it is a miss, told against the nearest numbered mark that its dates do not straddle, so
 * the reason is true of every year it lived. `key` is the same for the same side of the same mark (a repeat counts nothing).
 */
export function deepDrop(l: DeepLayout, card: number, p: Pt): DeepDrop {
  const { plan } = l;
  const c = plan.cards[card];
  const { t, off } = timeAt(l, p);
  if (Math.abs(off) > DEEP_BAND || t > plan.span + 10 || t < -10) return { kind: 'free' };
  const w = windowOf(c, plan.pad);
  if (t <= w.old && t >= w.young) return { kind: 'hang' };
  const marks = plan.marks.filter((m) => m > c.from || m < c.to);
  const mark = marks.reduce((best, m) => (Math.abs(m - t) < Math.abs(best - t) ? m : best), marks[0]);
  const side = hangAt(c) < mark ? 'nearer' : 'older';
  return { kind: 'miss', mark, side, key: plan.marks.indexOf(mark) * 2 + (side === 'older' ? 1 : 0) };
}

/** The close-up window: the plan's `closeSpan` million years around `t`, kept inside the line. */
export function closeSpan(t: number, plan: DeepPlan = DEEP_PLANS[0]): { old: number; young: number } {
  const old = Math.min(plan.span, Math.max(plan.closeSpan, t + plan.closeSpan / 2));
  return { old, young: old - plan.closeSpan };
}
/** The close-up window's frame for a look at `t`: 360 along the line by 220 across, over the tray side. */
export function closeRect(l: DeepLayout, v: View, t: number): Rect {
  const long = l.plan.closeSpan * l.plan.closePer,
    across = 220;
  const s = closeSpan(t, l.plan);
  const p = along(l, (s.old + s.young) / 2);
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
  if (l.wide) return { x: clamp(p.x - long / 2, 130, v.w - 16 - long), y: 40, w: long, h: across };
  return { x: v.w - 16 - across, y: clamp(p.y - long / 2, 40, v.h - 16 - long), w: across, h: long };
}
