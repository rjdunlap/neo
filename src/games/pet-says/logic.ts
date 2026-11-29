import type { LineId } from '../../content/voice-script';
import type { Rng } from '../../engine/random';
import { textBoost, type View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
import { cream, grass, swatch, wood } from '../../art/palette';
import type { BackdropStyle } from '../../art/scenery';

/**
 * Pet Says, after Simon Says and action songs: the big pet does a move with a sound, and the child copies it
 * off the screen while a grown-up taps the arrow to go on. Nothing is judged automatically; this is co-play.
 * The ladder: copy single moves, body words ("touch your nose"), two moves in order, the "Pet says" rule
 * (move only when you hear "Pet says", which practices waiting), and a freeze dance.
 */
export type Move =
  | 'clap'
  | 'stomp'
  | 'wave'
  | 'jump'
  | 'spin'
  | 'wiggle'
  | 'up'
  | 'down'
  | 'peekaboo'
  | 'patacake'
  | 'tiptoe'
  | 'march'
  | 'frog'
  | 'cat'
  | 'duck'
  | 'bird'
  | 'tree'
  | 'shake'
  | 'nose'
  | 'tummy'
  | 'ears'
  | 'head'
  | 'toes'
  | 'eyes'
  | 'mouth'
  | 'cheeks'
  | 'shoulders'
  | 'chin'
  | 'fastwiggle'
  | 'slowwiggle'
  | 'loudclap'
  | 'softclap'
  | 'wide'
  | 'hug';
export type SaysMode =
  | 'copy'
  | 'body'
  | 'pairs'
  | 'says'
  | 'says-opposite'
  | 'freeze'
  | 'opposite'
  | 'quiet'
  | 'walk'
  | 'pat'
  | 'pick'
  | 'hand';

/**
 * The moves in tiers (dive slice 3). Base is the first eight; social moves are the ones a one-year-old already plays
 * (pat-a-cake, peekaboo); walking and animal moves need a body that can travel and pretend; calm moves wind down.
 * The tiers partition every move the pet shows apart from the body words.
 */
export const TIERS = {
  base: ['clap', 'stomp', 'wave', 'jump', 'spin', 'wiggle', 'up', 'down'],
  social: ['peekaboo', 'patacake'],
  walking: ['tiptoe', 'march'],
  animal: ['frog', 'cat', 'duck', 'bird'],
  calm: ['tree', 'shake'],
} satisfies Record<string, Move[]>;
export type Tier = keyof typeof TIERS;

/** The first eight moves, the base tier. */
export const MOVES: Move[] = TIERS.base;
/** Every whole-body move, all tiers. */
export const ALL_MOVES: Move[] = Object.values(TIERS).flat();
/** Level 1 (and lap's copying) draws from base and social only, so a lap round never meets an animal move. */
export const FIRST_POOL: Move[] = [...TIERS.base, ...TIERS.social];
/**
 * Moves told apart by how they are done (More opposites, level 8): a wiggle fast or slow, a clap loud or soft, and arms
 * wide or crossed in a hug. They are only ever dealt as opposites, so they sit outside the tiers.
 */
export const MANNER_MOVES = [
  'fastwiggle',
  'slowwiggle',
  'loudclap',
  'softclap',
  'wide',
  'hug',
] as const satisfies readonly Move[];
/** The ten body words (level 2): the first five, then five more each friend can show (dive slice 2). */
export const BODY = [
  'nose',
  'tummy',
  'ears',
  'head',
  'toes',
  'eyes',
  'mouth',
  'cheeks',
  'shoulders',
  'chin',
] as const satisfies readonly Move[];
export type BodyWord = (typeof BODY)[number];

/**
 * Where on the body each word sits. Two words in a row never share a zone, so the mittens travel between them and show
 * which part is meant: the face is small on every friend (eyes, nose, mouth and chin sit close), so face words alternate
 * with the head or the body below it. A rule on words, not on one friend's drawing, so a seed deals the
 * same words to every friend (the test measures the travel on each species).
 */
export const BODY_ZONE: Record<BodyWord, 'face' | 'top' | 'body'> = {
  eyes: 'face',
  nose: 'face',
  mouth: 'face',
  cheeks: 'face',
  chin: 'face',
  ears: 'face',
  head: 'top',
  shoulders: 'body',
  tummy: 'body',
  // With the tummy: a friend with no feet (the glider) touches the floor just under its tummy.
  toes: 'body',
};

/**
 * Moves whose mittens land where a body word's do, so a round never deals both (the eyes are peekaboo's hiding place).
 * Dropped from the "Pet says" deck one side at a time, at random.
 */
export const CLASHES: [Move, Move][] = [['eyes', 'peekaboo']];

/**
 * The chant (level 2's last turn), the "head, shoulders, knees and toes" shape with words a blob can show: four words,
 * sung and touched. Each verse leaves one more word unsung from the front while the touch stays, until the last verse
 * goes all the way through with touches and no words at all. `CHANT_VERSES[v][i]` is whether word i is sung in verse v.
 */
export const CHANT_WORDS: BodyWord[] = ['head', 'shoulders', 'tummy', 'toes'];
export const CHANT_VERSES: boolean[][] = Array.from({ length: CHANT_WORDS.length + 1 }, (_, v) =>
  CHANT_WORDS.map((_, i) => i >= v),
);
/** The marimba note under each chant word: a step down the five-note scale as the hands go down the body. */
export const CHANT_STEPS = [9, 7, 5, 4];
export const CHANT_LINES = {
  head: 'says.chant.head',
  shoulders: 'says.chant.shoulders',
  tummy: 'says.chant.tummy',
  toes: 'says.chant.toes',
} satisfies Partial<Record<BodyWord, LineId>>;

/** How "Pet says" asks (level 4). `says` and `this` mean move; the rest are tricks, where she stays still. */
export type SaysCue = 'says' | 'this' | 'plain' | 'name' | 'that';
export const TRICK_CUES: SaysCue[] = ['plain', 'name', 'that'];

/** Other names a trick can borrow ("Bunny says: clap!"), never the pet's own or the child's. */
export const WRONG_NAMES = ['Bunny', 'Teddy', 'Ducky'];
export function wrongName(start: number, avoid: string[]): string {
  const no = new Set(avoid.map((a) => a.trim().toLowerCase()));
  for (let k = 0; k < WRONG_NAMES.length; k++) {
    const name = WRONG_NAMES[(start + k) % WRONG_NAMES.length];
    if (!no.has(name.toLowerCase())) return name;
  }
  return WRONG_NAMES[start % WRONG_NAMES.length];
}

/** Spoken names, for "clap, then stomp" and "Pip says: wave". */
export const MOVE_CUES = {
  clap: { word: 'clap', line: 'says.move.clap' },
  stomp: { word: 'stomp', line: 'says.move.stomp' },
  wave: { word: 'wave', line: 'says.move.wave' },
  jump: { word: 'jump', line: 'says.move.jump' },
  spin: { word: 'turn around', line: 'says.move.spin' },
  wiggle: { word: 'wiggle', line: 'says.move.wiggle' },
  up: { word: 'reach up high', line: 'says.move.up' },
  down: { word: 'crouch down low', line: 'says.move.down' },
  peekaboo: { word: 'play peekaboo', line: 'says.move.peekaboo' },
  patacake: { word: 'pat-a-cake', line: 'says.move.patacake' },
  tiptoe: { word: 'tiptoe', line: 'says.move.tiptoe' },
  march: { word: 'march', line: 'says.move.march' },
  frog: { word: 'hop like a frog', line: 'says.move.frog' },
  cat: { word: 'stretch like a cat', line: 'says.move.cat' },
  duck: { word: 'waddle like a duck', line: 'says.move.duck' },
  bird: { word: 'flap like a bird', line: 'says.move.bird' },
  tree: { word: 'sway like a tree', line: 'says.move.tree' },
  shake: { word: 'shake it out', line: 'says.move.shake' },
  nose: { word: 'touch your nose', line: 'says.move.nose' },
  tummy: { word: 'pat your tummy', line: 'says.move.tummy' },
  ears: { word: 'touch your ears', line: 'says.move.ears' },
  head: { word: 'pat your head', line: 'says.move.head' },
  toes: { word: 'touch your toes', line: 'says.move.toes' },
  eyes: { word: 'point to your eyes', line: 'says.move.eyes' },
  mouth: { word: 'touch your mouth', line: 'says.move.mouth' },
  cheeks: { word: 'pat your cheeks', line: 'says.move.cheeks' },
  shoulders: { word: 'touch your shoulders', line: 'says.move.shoulders' },
  chin: { word: 'hold your chin', line: 'says.move.chin' },
  fastwiggle: { word: 'wiggle fast', line: 'says.move.fastwiggle' },
  slowwiggle: { word: 'wiggle slowly', line: 'says.move.slowwiggle' },
  loudclap: { word: 'clap loudly', line: 'says.move.loudclap' },
  softclap: { word: 'clap softly', line: 'says.move.softclap' },
  wide: { word: 'open your arms wide', line: 'says.move.wide' },
  hug: { word: 'give yourself a hug', line: 'says.move.hug' },
} satisfies Record<Move, { word: string; line: LineId }>;

export const MOVE_WORDS = Object.fromEntries(
  Object.entries(MOVE_CUES).map(([id, cue]) => [id, cue.word]),
) as Record<Move, string>;

/**
 * Counts (level 3): the moves made of beats a child can count, and how many beats each does when no count is asked.
 * A pair turn may ask for two or three of one of these ("stomp three times, then clap"); the pet then does exactly that
 * many, counting aloud.
 */
export const BEATS = { clap: 3, stomp: 3, jump: 2, march: 4 } satisfies Partial<Record<Move, number>>;
export type Countable = keyof typeof BEATS;
export const isCountable = (m: Move): m is Countable => m in BEATS;
export const MAX_COUNT = 5;

/** How many beats the pet performs: the asked-for count, or the move's own number. */
export const beatsFor = (m: Countable, count?: number) => count ?? BEATS[m];

const COUNT_WORDS: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five' };

/** The spoken name of a move in a turn: "stomp three times" when a count is asked, else the plain word. */
export function cueWord(move: Move, count?: number): string {
  return count ? `${MOVE_WORDS[move]} ${COUNT_WORDS[count]} times` : MOVE_WORDS[move];
}

interface Pt {
  x: number;
  y: number;
}
type Pair = { left: Pt; right: Pt };

/**
 * Where the mittens go on this friend (RW05 slice 2), in the companion's units: built from its named parts and its body
 * box, so the sprout, the river and the glider each touch their own nose. The mittens float beside the body at rest
 * (the glider has no hands, and the river walks on its paws); a part a species lacks (the glider's feet) falls back to
 * the floor under it.
 */
export interface SaysFrame {
  rest: Pair;
  /** Where the mittens go for each body word. Mouth, chin and shoulders are not marked parts: they are placed from the nose, the neck and the body box. */
  targets: Record<BodyWord, Pair>;
  /** Peekaboo: both mittens over the eyes (beside the nose where a friend's eyes are not marked). */
  eyes: Pair;
  clap: Pair;
  up: Pair;
  down: Pair;
  /** Arms open wide, out past the body's sides (More opposites). */
  wide: Pair;
  /** A hug: the mittens cross over the tummy, the left one to the right side and the right one to the left. */
  hug: Pair;
  /** Where the right mitten waves, and how far it swings. */
  wave: Pt;
  /** How high the head pat knocks, above its target. */
  knock: number;
}

export function saysFrame(
  at: (part: 'nose' | 'tummy' | 'ears' | 'head' | 'feet' | 'eyes' | 'cheeks' | 'neck') => readonly Pt[],
  box: { x: number; y: number; width: number; height: number },
): SaysFrame {
  const cx = box.x + box.width / 2;
  const right = box.x + box.width;
  const floor = Math.min(0, box.y + box.height);
  const y = box.y + box.height * 0.62;
  const rest = { left: { x: box.x - 10, y }, right: { x: right + 10, y } };
  const one = (p: 'nose' | 'tummy' | 'head') => at(p)[0] ?? { x: cx, y };
  const h = box.height;
  const sorted = (list: readonly Pt[]) => [...list].sort((a, b) => a.x - b.x);
  const pair = (list: readonly Pt[], spread: number, fallback: Pt): Pair => {
    const s = sorted(list);
    if (s.length >= 2) return { left: s[0], right: s[s.length - 1] };
    const p = s[0] ?? fallback;
    return { left: { x: p.x - spread, y: p.y }, right: { x: p.x + spread, y: p.y } };
  };
  const nose = one('nose');
  const head = one('head');
  const tummy = one('tummy');
  const eyes = pair(at('eyes'), 18, { x: nose.x, y: nose.y - 8 });
  // Just below the nose; the chin cupped under that; the shoulders out from the neck (or above the tummy, where a friend
  // has no neck) toward the body's sides.
  const mouth = { x: nose.x, y: nose.y + Math.max(8, h * 0.09) };
  const chinY = mouth.y + Math.max(10, h * 0.08);
  const neck = at('neck')[0] ?? { x: tummy.x, y: tummy.y - h * 0.1 };
  const spread = Math.max(24, box.width * 0.32);
  return {
    rest,
    targets: {
      nose: { left: rest.left, right: nose },
      tummy: { left: { x: tummy.x - 38, y: tummy.y }, right: { x: tummy.x + 38, y: tummy.y } },
      ears: pair(at('ears'), 14, head),
      head: { left: rest.left, right: { x: head.x, y: head.y - 36 } },
      toes: pair(at('feet'), 40, { x: cx, y: floor }),
      // Pointing just outside each eye, so the eyes stay open (peekaboo covers them).
      eyes: {
        left: { x: eyes.left.x - 16, y: eyes.left.y },
        right: { x: eyes.right.x + 16, y: eyes.right.y },
      },
      mouth: { left: rest.left, right: mouth },
      cheeks: pair(at('cheeks'), 16, { x: nose.x, y: mouth.y }),
      shoulders: {
        left: { x: neck.x - spread, y: neck.y + h * 0.06 },
        right: { x: neck.x + spread, y: neck.y + h * 0.06 },
      },
      chin: { left: { x: mouth.x - 14, y: chinY }, right: { x: mouth.x + 14, y: chinY } },
    },
    eyes,
    clap: { left: { x: cx - 20, y: y - 17 }, right: { x: cx + 20, y: y - 17 } },
    up: { left: { x: cx - 70, y: box.y - 50 }, right: { x: cx + 70, y: box.y - 50 } },
    down: { left: { x: box.x - 22, y: floor - 30 }, right: { x: right + 22, y: floor - 30 } },
    wide: { left: { x: box.x - 80, y: y - 24 }, right: { x: right + 80, y: y - 24 } },
    hug: { left: { x: tummy.x + 26, y: tummy.y - 12 }, right: { x: tummy.x - 26, y: tummy.y + 4 } },
    wave: { x: right + 22, y: box.y + 40 },
    knock: 14,
  };
}

/** How much larger than its own drawing the friend stands, so every friend is about the pip's size on screen. */
export const petGrow = (b: { width: number; height: number }) =>
  Math.max(1, Math.min(2.2, 270 / b.height, 520 / b.width));

/** Waiting is co-play, never a missed answer or automatic advance. */
export const shouldNudge = (idle: number, busy: boolean, finished: boolean) =>
  idle >= 10 && !busy && !finished;

/** Preserve the original color/pose draw order for owned stickers. */
export function stickerRecipe(rng: Rng) {
  return { color: rng.pick(['teal', 'pink', 'purple', 'orange'] as const), pose: rng.int(0, 2) };
}

export interface SaysPlan {
  mode: SaysMode;
  turns: number;
  name: string;
  /** Opposite levels: the move pool and when the sign changes. */
  opposites?: 'first' | 'more' | 'switching';
}

export const PLANS: SaysPlan[] = [
  {
    mode: 'copy',
    turns: 6,
    name: 'Copy the pet: clap, stomp, wave, jump, peekaboo, pat-a-cake (a grown-up taps the arrow)',
  },
  {
    mode: 'body',
    turns: 6,
    name: 'Body words: point to your eyes, touch your shoulders, hold your chin; then the "head, shoulders, tummy, toes" chant',
  },
  {
    mode: 'pairs',
    turns: 4,
    name: 'Two moves in order, sometimes counted: "stomp three times, then hop like a frog"',
  },
  {
    mode: 'says',
    turns: 6,
    name: '"Pet says": move only when you hear the pet\'s name first; later a wrong name, and "do this, do that"',
  },
  {
    mode: 'freeze',
    turns: 4,
    name: 'Freeze dance: four tunes to bounce, sway or dance like a robot to, then freeze like a tree or a flamingo',
  },
  {
    mode: 'opposite',
    turns: 6,
    opposites: 'first',
    name: 'Opposite day: a sun means copy the pet, a moon means do the opposite (reach up high, so crouch down low)',
  },
  {
    mode: 'quiet',
    turns: 4,
    name: 'Quiet dance: dance while it is quiet, and freeze when the music plays (the freeze dance turned around)',
  },
  {
    mode: 'opposite',
    turns: 6,
    opposites: 'more',
    name: 'More opposites: stomp or tiptoe, wiggle fast or slowly, clap loudly or softly, arms wide or a hug (three pairs a round, mostly moons)',
  },
  {
    mode: 'walk',
    turns: 4,
    name: 'A walk in the woods: act out four stops on a woodland, beach or farm adventure',
  },
  {
    mode: 'opposite',
    turns: 8,
    opposites: 'switching',
    name: 'Sun or moon: listen for the sign on each of eight turns. Copy on the sun and do the opposite on the moon.',
  },
  {
    mode: 'says-opposite',
    turns: 8,
    name: 'Pet says, opposite: when you hear the pet’s name first, do the opposite. If you only hear the move, stay still.',
  },
  {
    mode: 'hand',
    turns: 6,
    name: 'This hand: wave the hand that lights up (blue or red), then left and right like a mirror: wave your left hand, touch your right ear',
  },
];

/**
 * This hand (level 12): the mirror convention, the island's one left and right rule (shared with Splish Splash). The pet
 * faces her, so the mitten on the screen's right is her right hand, as in a mirror, and `HAND_MITTEN` is the one place
 * a spoken side becomes a mitten. The two mittens are always told apart by color (blue left, red right), never by side alone.
 */
export type Hand = 'left' | 'right';
export const HANDS: Hand[] = ['left', 'right'];
export const HAND_MITTEN: Record<Hand, 'left' | 'right'> = { left: 'left', right: 'right' };
export const HAND_COLORS = { left: 'blue', right: 'red' } as const satisfies Record<Hand, 'blue' | 'red'>;
/** The first turns light the mitten ("Wave this hand!"); the rest only say the side, after "like a mirror" is told once. */
export const HAND_LIT_TURNS = 3;
/** What one hand does on a named turn. */
export const HAND_MOVES: Move[] = ['wave', 'ears'];

/** Six hands: no side three times running, both sides in the lit turns and in the named ones; named turns wave once and touch an ear at least once. */
export function handTurns(turns: number, rng: Rng): Turn[] {
  const bothIn = (sides: Hand[]) => HANDS.every((h) => sides.includes(h));
  for (;;) {
    const sides = Array.from({ length: turns }, () => rng.pick(HANDS));
    if (sides.some((h, i) => i >= 2 && h === sides[i - 1] && h === sides[i - 2])) continue;
    if (!bothIn(sides.slice(0, HAND_LIT_TURNS)) || !bothIn(sides.slice(HAND_LIT_TURNS))) continue;
    const named = rng.shuffle<Move>(['wave', 'ears', rng.pick(HAND_MOVES)]);
    return sides.map((hand, i): Turn =>
      i < HAND_LIT_TURNS
        ? { moves: ['wave'], hand }
        : { moves: [named[i - HAND_LIT_TURNS] ?? 'wave'], hand, named: true },
    );
  }
}

export const LEVELS: BandLevels = {
  // Level 13, Pat the pet, is the easiest, so lap plays it first, then 1 and 2 (see `order`).
  lap: { min: 1, max: 13, order: [13, 1, 2] },
  // Level 14, Your turn!, sits between 2 and 3: she picks the move, so it asks less than two moves in order.
  toddler: { min: 1, max: 14, order: [1, 2, 14, 3] },
  preschool: { min: 2, max: 4 },
  prek: { min: 3, max: Math.min(10, PLANS.length) },
  // The school window opens at Opposite day (decision 1, 2026-10-23) and grows to 12 as the rule levels are built; a
  // school player's saved level lifts to 6.
  school: { min: 6, max: Math.min(12, PLANS.length) },
};

/**
 * Levels that sit apart from the numbered ladder (its IDs 6–12 are kept for the planned levels), placed by a band's `order`.
 * 13, Pat the pet, is lap's first: her touch (on the pet or anywhere) is the cue, so there is no arrow and nothing to copy.
 */
export const ENTRY_PLANS: Record<number, SaysPlan> = {
  13: {
    mode: 'pat',
    turns: 5,
    name: 'Pat the pet: a touch anywhere makes the pet do its next move (no arrow)',
  },
  14: {
    mode: 'pick',
    turns: 4,
    name: 'Your turn!: she taps one of three move cards and the pet does it, then everyone does it too (four picks)',
  },
};

/**
 * Your turn! (level 14, toddler): the moves a card can offer. Each has a mitten pictogram a toddler can read without
 * words (`CARD_PICTURES`), and each is one she already copies at levels 1 and 2.
 */
export const CARD_MOVES = [
  'clap',
  'stomp',
  'wave',
  'jump',
  'spin',
  'wiggle',
  'up',
  'down',
  'peekaboo',
  'patacake',
  'head',
  'tummy',
] as const satisfies readonly Move[];
export type CardMove = (typeof CARD_MOVES)[number];
/** Cards on offer at each pick. */
export const CARD_OFFER = 3;

/** What a card's small picture adds to the mittens, for a move whose pose alone is the rest pose or a clap. */
export type CardMark = 'none' | 'clap' | 'pat' | 'stomp' | 'hop' | 'spin' | 'wiggle';

/** The card's tiny body, in its own units: a round friend 110 across, its feet at 0. */
const CARD_BOX = { x: -55, y: -120, width: 110, height: 120 };
const CARD_FRAME = saysFrame(
  (part) =>
    ({
      nose: [{ x: 0, y: -74 }],
      tummy: [{ x: 0, y: -36 }],
      head: [{ x: 0, y: -115 }],
      eyes: [
        { x: -17, y: -84 },
        { x: 17, y: -84 },
      ],
      ears: [
        { x: -44, y: -104 },
        { x: 44, y: -104 },
      ],
      cheeks: [
        { x: -29, y: -67 },
        { x: 29, y: -67 },
      ],
      feet: [
        { x: -24, y: 0 },
        { x: 24, y: 0 },
      ],
      neck: [{ x: 0, y: -53 }],
    })[part],
  CARD_BOX,
);

/** Where a card's two mittens sit and which mark it adds. The card's body is `cardBody()`. */
export interface CardPicture {
  left: { x: number; y: number };
  right: { x: number; y: number };
  mark: CardMark;
}

const picture = (pair: { left: Pt; right: Pt }, mark: CardMark = 'none'): CardPicture => ({
  left: { ...pair.left },
  right: { ...pair.right },
  mark,
});

export const CARD_PICTURES: Record<CardMove, CardPicture> = {
  clap: picture(CARD_FRAME.clap, 'clap'),
  patacake: picture(CARD_FRAME.clap, 'pat'),
  stomp: picture(CARD_FRAME.rest, 'stomp'),
  jump: picture(CARD_FRAME.up, 'hop'),
  spin: picture(CARD_FRAME.rest, 'spin'),
  wiggle: picture(CARD_FRAME.rest, 'wiggle'),
  wave: picture({ left: CARD_FRAME.rest.left, right: CARD_FRAME.wave }),
  up: picture(CARD_FRAME.up),
  down: picture(CARD_FRAME.down),
  peekaboo: picture(CARD_FRAME.eyes),
  head: picture(CARD_FRAME.targets.head),
  tummy: picture(CARD_FRAME.targets.tummy),
};

/** The card picture's body box (in the picture's units), which the card scales to fit. */
export const cardBody = () => ({ ...CARD_BOX });

/**
 * The offers of a Your turn! round: `picks` sets of three different cards, no card on offer twice running, so each pick
 * shows a fresh three.
 */
export function cardOffers(picks: number, rng: Rng): CardMove[][] {
  const offers: CardMove[][] = [];
  for (let i = 0; i < picks; i++) {
    const last = offers[i - 1] ?? [];
    offers.push(rng.shuffle(CARD_MOVES.filter((m) => !last.includes(m))).slice(0, CARD_OFFER));
  }
  return offers;
}

/**
 * Sideways, the top of the cards' row: below the grown-up tip that shows at the top centre as a round starts
 * (`GameScene.placeTip`: 16 down, a 49-unit frame and up to three lines of 25, all grown by `textBoost` on a phone), so
 * her first tap meets a card and not the tip.
 */
export const cardTop = (v: Pick<View, 'scale'>) => 16 + (49 + 3 * 25) * textBoost(v.scale) + 8;

/** The card's side, in units: large for a toddler's finger, and never under 110. */
export const CARD_MIN = 110;

/**
 * Where Your turn!'s three cards stand on view `v`, given the pet's layout `l` and its drawing `b`. Sideways they make a
 * row above the pet's head; upright they take the row under its feet, where the arrow and the repeat button stand on
 * other levels (this level has neither). Left of the row stays clear of Home and of the corner guide's place.
 */
export function cardLayout(
  v: Pick<View, 'w' | 'h' | 'scale'>,
  l: Pick<SaysLayout, 's' | 'feet'>,
  b: { width: number; height: number },
): { size: number; at: { x: number; y: number }[] } {
  const tall = v.h > v.w * 1.3;
  const gap = 24;
  if (tall) {
    // Under the feet, the row's left edge clear of the guide's corner (150 wide).
    const size = Math.max(CARD_MIN, Math.min(150, v.h - l.feet - 50, (v.w - 150 - 20 - 4 * gap) / 3));
    const total = 3 * size + 2 * gap;
    const x0 = Math.max((v.w - total) / 2, 150 + gap);
    const y = l.feet + (v.h - l.feet) / 2;
    return { size, at: [0, 1, 2].map((k) => ({ x: x0 + size / 2 + k * (size + gap), y })) };
  }
  // Sideways the row sits under the grown-up tip's place at the top centre (about 120 units deep), above the pet's head.
  const top = l.feet - b.height * l.s;
  const y0 = cardTop(v);
  const size = Math.max(CARD_MIN, Math.min(150, top - y0 - 16));
  const y = y0 + size / 2;
  return { size, at: [-1, 0, 1].map((k) => ({ x: v.w / 2 + k * (size + gap), y })) };
}

/** The moves a pat brings out: the easiest to watch, and the two social games she already plays. */
export const PAT_MOVES: Move[] = ['wave', 'clap', 'jump', 'wiggle', 'spin', 'peekaboo', 'patacake'];

export const planFor = (level: number) =>
  ENTRY_PLANS[level] ?? PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

export interface Turn {
  moves: Move[];
  /** "Pet says" level: false is a trick, where the right thing to do is stay still. */
  says?: boolean;
  /** "Pet says" level: how the pet asks; `says` is true exactly for `says` and `this`. */
  cue?: SaysCue;
  /** A wrong-name trick: where to start in `WRONG_NAMES` (see `wrongName`). */
  who?: number;
  /** Level 2's last turn: the chant's verses (`CHANT_VERSES`), with no single move. */
  chant?: boolean[][];
  /** Level 3: how many times to do each move, where one is asked (only countable moves, two or three). */
  counts?: (number | undefined)[];
  /** Level 5: the tune, how the pet dances to it, and the statue it freezes into. */
  dance?: Dance;
  /** Opposite day: the sun means copy the move, the moon means do its partner (which the pet reveals after the arrow). */
  sign?: 'sun' | 'moon';
  /** Quiet dance: the stretches of this dance, quiet (dance) then music (freeze); `dance` gives the tune and the style. */
  segments?: Segment[];
  /** A walk: the place and spoken cue for this stop. */
  stop?: WalkStop;
  /** This hand: which hand the turn asks for, and whether the pet only names it (left and right) instead of lighting its mitten. */
  hand?: Hand;
  named?: boolean;
  /** Your turn!: the three cards she picks from. */
  offer?: CardMove[];
}

export type WalkPlace = 'woods' | 'beach' | 'farm';

export const WALKS = {
  woods: [
    { landmark: 'bear', move: 'tiptoe', line: 'says.walk.bear' },
    { landmark: 'stream', move: 'jump', line: 'says.walk.stream' },
    { landmark: 'hill', move: 'march', line: 'says.walk.hill' },
    { landmark: 'owl', move: 'wave', line: 'says.walk.owl' },
  ],
  beach: [
    { landmark: 'gulls', move: 'bird', line: 'says.walk.gulls' },
    { landmark: 'pools', move: 'jump', line: 'says.walk.pools' },
    { landmark: 'shells', move: 'down', line: 'says.walk.shells' },
    { landmark: 'castle', move: 'clap', line: 'says.walk.castle' },
  ],
  farm: [
    { landmark: 'barn', move: 'march', line: 'says.walk.barn' },
    { landmark: 'hen', move: 'tiptoe', line: 'says.walk.hen' },
    { landmark: 'pond', move: 'duck', line: 'says.walk.pond' },
    { landmark: 'gate', move: 'wave', line: 'says.walk.gate' },
  ],
} as const satisfies Record<WalkPlace, readonly { move: Move; line: LineId; landmark: string }[]>;
export type WalkStop = (typeof WALKS)[WalkPlace][number] & { place: WalkPlace };
export const WALK_PLACES = ['woods', 'beach', 'farm'] as const satisfies readonly WalkPlace[];

export function walkLandmark(view: { w: number; h: number }) {
  return { x: view.w * 0.73, y: view.h * 0.66, scale: Math.min(1.35, view.w / 768) };
}

// Opposite day (level 6, dive slice 5) -----------------------------------------------------------------

/** The move pairs Opposite day flips between: each move's partner is the one it is the opposite of. */
export const OPPOSITE_PAIRS: [Move, Move][] = [
  ['up', 'down'],
  ['head', 'toes'],
];
/**
 * More opposites (level 8, dive slice 7): level 6's two pairs and four more, each pair told apart by where the mittens go
 * (`wide`/`hug`), how tall the pet stands and what it sounds like (`stomp`/`tiptoe`), its tempo (the wiggles) or its
 * volume (the claps): `CONTRASTS` says which, and a rule test measures it.
 */
export const MORE_OPPOSITE_PAIRS: [Move, Move][] = [
  ...OPPOSITE_PAIRS,
  ['stomp', 'tiptoe'],
  ['fastwiggle', 'slowwiggle'],
  ['loudclap', 'softclap'],
  ['wide', 'hug'],
];
export const CONTRASTS = ['place', 'place', 'height', 'tempo', 'volume', 'place'] as const;
/** The wiggles: how many sways and how long each takes. Slow is under half as many, each more than three times as long. */
export const WIGGLE_TEMPO = {
  fastwiggle: { sways: 8, seconds: 0.07 },
  slowwiggle: { sways: 3, seconds: 0.45 },
} as const;
/** The claps: three each, the soft one at under a third of the loud one's volume, the mittens barely parting. */
export const CLAP_LOUDNESS = { loudclap: 1.2, softclap: 0.3 } as const;
/** How tall the pet stands for stomp and tiptoe (stomp squats into each beat; tiptoe rises). */
export const STOMP_TIPTOE_STRETCH = { stomp: 0.88, tiptoe: 1.08 } as const;
/** How many pairs a More opposites round draws. */
export const MORE_PAIRS_A_ROUND = 3;

export const PARTNER: Partial<Record<Move, Move>> = Object.fromEntries(
  MORE_OPPOSITE_PAIRS.flatMap(([a, b]) => [
    [a, b],
    [b, a],
  ]),
);
export const partnerOf = (m: Move): Move => {
  const p = PARTNER[m];
  if (!p) throw new Error(`${m} has no opposite`);
  return p;
};

/** The expected response to a single-move rule cue. */
export function ruleAnswer(turn: Turn, mode: SaysMode): Move | 'still' {
  if (turn.says === false) return 'still';
  const move = turn.moves[0];
  return mode === 'says-opposite' || turn.sign === 'moon' ? partnerOf(move) : move;
}
/** The first turns are suns, so copying is met before flipping. */
export const SUN_TURNS = 2;
/** More opposites opens with one sun, then moons: the rule is known from level 6, so moon turns are most of them. */
export const MORE_SUN_TURNS = 1;

/**
 * Six turns: two suns (copy me), then moons (do the opposite). Each turn draws from the other pair than the turn before,
 * so the move she just did as a reveal is never the next turn's ask.
 */
export function oppositeTurns(turns: number, rng: Rng): Turn[] {
  let pair = rng.int(0, OPPOSITE_PAIRS.length - 1);
  return Array.from({ length: turns }, (_, i) => {
    pair = (pair + 1) % OPPOSITE_PAIRS.length;
    return { moves: [rng.pick(OPPOSITE_PAIRS[pair])], sign: i < SUN_TURNS ? 'sun' : 'moon' };
  });
}

// Sun or moon starts with two copies before switching several times at different intervals.
const sun = 'sun';
const moon = 'moon';
const SWITCHING_SIGNS = [
  [sun, sun, moon, moon, sun, moon, sun, moon],
  [sun, sun, moon, sun, sun, moon, moon, sun],
  [sun, sun, sun, moon, sun, moon, moon, sun],
  [sun, sun, moon, moon, moon, sun, sun, moon],
] as const;

/** Draw three pairs from level 8's pool, spread as evenly as possible with no adjacent turns from the same pair. */
function moreOppositeMoves(turns: number, rng: Rng): Move[] {
  const chosen = rng.shuffle(MORE_OPPOSITE_PAIRS.map((_, i) => i)).slice(0, MORE_PAIRS_A_ROUND);
  const deck = Array.from({ length: turns }, (_, i) => chosen[i % chosen.length]);
  let order = rng.shuffle([...deck]);
  for (let tries = 0; order.some((p, i) => i > 0 && p === order[i - 1]); tries++) {
    // Most shuffles already alternate. The plain cycle always does.
    order = tries < 50 ? rng.shuffle([...deck]) : deck;
  }
  return order.map((pair) => rng.pick(MORE_OPPOSITE_PAIRS[pair]));
}

export function moreOppositeTurns(
  turns: number,
  rng: Rng,
  signs?: readonly NonNullable<Turn['sign']>[],
): Turn[] {
  return moreOppositeMoves(turns, rng).map((move, i) => ({
    moves: [move],
    sign: signs?.[i] ?? (i < MORE_SUN_TURNS ? sun : moon),
  }));
}

/** Two or three tricks, never first or back to back, so the rule has a chance to settle in. */
function trickPositions(turns: number, rng: Rng): number[] {
  const count = rng.chance(0.3) ? 3 : 2;
  for (;;) {
    const tricks = [...new Set(Array.from({ length: count }, () => rng.int(1, turns - 1)))].sort(
      (a, b) => a - b,
    );
    if (tricks.length === count && tricks.every((t, k) => k === 0 || t - tricks[k - 1] >= 2)) return tricks;
  }
}

/** The levels with the held "once more" button, where a replayed turn counts one hint (decision 2): the rule levels. */
export const ONCE_MORE_MODES: SaysMode[] = ['says', 'says-opposite', 'opposite', 'walk', 'hand'];

export function makeTurns(plan: SaysPlan, rng: Rng): Turn[] {
  const deck = (pool: Move[]) => {
    const out: Move[] = [];
    while (out.length < plan.turns * 2) {
      for (const m of rng.shuffle([...pool])) if (m !== out[out.length - 1]) out.push(m);
    }
    return out;
  };
  switch (plan.mode) {
    case 'copy':
      return deck(FIRST_POOL)
        .slice(0, plan.turns)
        .map((m) => ({ moves: [m] }));
    case 'body': {
      // Five of the ten words, never two in a row from one zone, then the chant.
      for (;;) {
        const words = rng.shuffle([...BODY]).slice(0, plan.turns - 1);
        if (words.some((w, i) => i > 0 && BODY_ZONE[w] === BODY_ZONE[words[i - 1]])) continue;
        return [...words.map((m): Turn => ({ moves: [m] })), { moves: [], chant: CHANT_VERSES }];
      }
    }
    case 'pairs': {
      // Each turn asks for at most one count, on a move made of beats, and about half the turns ask for one.
      const d = deck(ALL_MOVES);
      return Array.from({ length: plan.turns }, (_, i) => {
        const moves = [d[2 * i], d[2 * i + 1]];
        const slots = moves.flatMap((m, k) => (isCountable(m) ? [k] : []));
        if (!slots.length || !rng.chance(0.6)) return { moves };
        const counts: (number | undefined)[] = [undefined, undefined];
        counts[rng.pick(slots)] = rng.int(2, 3);
        return { moves, counts };
      });
    }
    case 'says': {
      // The first trick is plain. A wrong name or "do that" can come later, after the matching "do this".
      const tricks = trickPositions(plan.turns, rng);
      const cues: SaysCue[] = Array.from({ length: plan.turns }, () => 'says');
      tricks.forEach((t, k) => (cues[t] = k === 0 ? 'plain' : rng.pick(TRICK_CUES)));
      const firstThat = cues.indexOf('that');
      if (firstThat >= 0) {
        const room = cues.flatMap((c, i) => (c === 'says' && i > tricks[0] && i < firstThat ? [i] : []));
        if (room.length) cues[rng.pick(room)] = 'this';
        else cues[firstThat] = 'name';
      }
      let pool: Move[] = [...ALL_MOVES, ...BODY];
      for (const pair of CLASHES) {
        const drop = rng.pick(pair);
        pool = pool.filter((m) => m !== drop);
      }
      // Body words here keep level 2's rule too: never two in a row from one zone.
      const isWord = (m: Move): m is BodyWord => m in BODY_ZONE;
      let dealt: Move[];
      do dealt = deck(pool).slice(0, plan.turns);
      while (
        dealt.some(
          (m, i) =>
            i > 0 &&
            isWord(m) &&
            isWord(dealt[i - 1]) &&
            BODY_ZONE[m] === BODY_ZONE[dealt[i - 1] as BodyWord],
        )
      );
      return dealt.map((m, i): Turn => {
        const cue = cues[i];
        const turn: Turn = { moves: [m], says: cue === 'says' || cue === 'this', cue };
        if (cue === 'name') turn.who = rng.int(0, WRONG_NAMES.length - 1);
        return turn;
      });
    }
    case 'says-opposite': {
      const tricks = trickPositions(plan.turns, rng);
      return moreOppositeMoves(plan.turns, rng).map((move, i) => {
        const says = !tricks.includes(i);
        return { moves: [move], says, cue: says ? 'says' : 'plain' };
      });
    }
    case 'hand':
      return handTurns(plan.turns, rng);
    case 'pick':
      return cardOffers(plan.turns, rng).map((offer) => ({ moves: [], offer }));
    case 'pat':
      return rng
        .shuffle([...PAT_MOVES])
        .slice(0, plan.turns)
        .map((m) => ({ moves: [m] }));
    case 'freeze':
      return makeDances(plan.turns, rng).map((dance) => ({ moves: [], dance }));
    case 'opposite':
      if (plan.opposites === 'switching')
        return moreOppositeTurns(plan.turns, rng, rng.pick(SWITCHING_SIGNS));
      if (plan.opposites === 'more') return moreOppositeTurns(plan.turns, rng);
      return oppositeTurns(plan.turns, rng);
    case 'quiet': {
      const dances = makeDances(plan.turns, rng);
      return quietSegments(plan.turns, rng).map((segments, i) => ({ moves: [], dance: dances[i], segments }));
    }
    case 'walk': {
      const place = rng.pick(WALK_PLACES);
      return WALKS[place].map((stop) => ({ moves: [stop.move], stop: { ...stop, place } }));
    }
  }
}

/** How long the music plays before "freeze!": a few seconds, never the same twice in a row. */
export function danceSeconds(rng: Rng, last: number): number {
  for (;;) {
    const s = rng.int(3, 7);
    if (s !== last) return s;
  }
}

// The freeze dance (dive slice 4) ---------------------------------------------------------------------

/**
 * Four tunes of different feel, in pentatonic scale steps for `sfx.marimba` (0 = middle C, 5 = the C above), each with
 * its own beat. A step is a place on the five-note scale, so every note of every tune sounds good with the others.
 */
export const TUNES = {
  bounce: { beat: 0.3, steps: [5, 7, 9, 7, 5, 4, 5, 7, 9, 10, 9, 7] },
  sway: { beat: 0.46, steps: [5, 4, 2, 4, 5, 7, 5, 4, 2, 0, 2, 4] },
  shimmy: { beat: 0.22, steps: [7, 9, 7, 9, 10, 9, 7, 5, 7, 9, 7, 5, 4, 5, 7, 9] },
  march: { beat: 0.36, steps: [5, 5, 7, 5, 9, 9, 7, 5, 4, 4, 5, 7] },
} satisfies Record<string, { beat: number; steps: number[] }>;
export type Tune = keyof typeof TUNES;
export const TUNE_IDS = Object.keys(TUNES) as Tune[];
/** The lowest and highest scale steps a tune may use: the marimba's comfortable middle. */
export const TUNE_RANGE = { low: 0, high: 12 };

/** How the pet dances; each tune is danced in a style that suits its feel. */
export type DanceStyle = 'bounce' | 'sway' | 'twirl' | 'shimmy' | 'robot';
export const DANCE_STYLES: DanceStyle[] = ['bounce', 'sway', 'twirl', 'shimmy', 'robot'];
export const STYLES_FOR: Record<Tune, DanceStyle[]> = {
  bounce: ['bounce', 'twirl'],
  sway: ['sway', 'twirl'],
  shimmy: ['shimmy', 'robot'],
  march: ['robot', 'bounce'],
};

/** The statue the pet strikes when the music stops: "Freeze like a tree!" She can copy it, or freeze any way at all. */
export type Statue = 'tree' | 'icecream' | 'flamingo' | 'star' | 'teapot';
export const STATUES: Statue[] = ['tree', 'icecream', 'flamingo', 'star', 'teapot'];

export const STYLE_LINES = {
  bounce: 'says.style.bounce',
  sway: 'says.style.sway',
  twirl: 'says.style.twirl',
  shimmy: 'says.style.shimmy',
  robot: 'says.style.robot',
} satisfies Record<DanceStyle, LineId>;
export const STATUE_LINES = {
  tree: 'says.statue.tree',
  icecream: 'says.statue.icecream',
  flamingo: 'says.statue.flamingo',
  star: 'says.statue.star',
  teapot: 'says.statue.teapot',
} satisfies Record<Statue, LineId>;

export interface Dance {
  tune: Tune;
  style: DanceStyle;
  statue: Statue;
}

/**
 * A round's dances: every tune once in a new order (so two dances never share a tune), a style that suits each, never
 * the same style twice running, and a different statue each time.
 */
export function makeDances(count: number, rng: Rng): Dance[] {
  const tunes: Tune[] = [];
  while (tunes.length < count) tunes.push(...rng.shuffle([...TUNE_IDS]));
  const statues: Statue[] = [];
  while (statues.length < count) statues.push(...rng.shuffle([...STATUES]));
  const out: Dance[] = [];
  for (let i = 0; i < count; i++) {
    const tune = tunes[i];
    const fits = STYLES_FOR[tune].filter((s) => s !== out[i - 1]?.style);
    out.push({ tune, style: rng.pick(fits), statue: statues[i] });
  }
  return out;
}

/** Where the mittens go for each statue, from the friend's frame. */
export function statuePose(statue: Statue, f: SaysFrame): Pair {
  const cx = (f.up.left.x + f.up.right.x) / 2;
  const top = f.targets.head.right;
  switch (statue) {
    case 'tree':
      // Branches: both arms straight up.
      return f.up;
    case 'icecream':
      // A scoop on top: the mittens meet over the head.
      return { left: { x: cx - 22, y: top.y - 20 }, right: { x: cx + 22, y: top.y - 20 } };
    case 'flamingo':
      // One wing up high, the other tucked low: standing on one leg.
      return { left: f.down.left, right: f.up.right };
    case 'star':
      // Arms wide at the sides.
      return {
        left: { x: f.rest.left.x - 50, y: f.rest.left.y - 40 },
        right: { x: f.rest.right.x + 50, y: f.rest.right.y - 40 },
      };
    case 'teapot':
      // A handle on the hip and a spout up and out.
      return {
        left: { x: f.rest.left.x + 18, y: f.rest.left.y + 10 },
        right: { x: f.wave.x + 30, y: f.wave.y - 30 },
      };
  }
}

// Quiet dance (level 7, dive slice 6) -----------------------------------------------------------------

/** A stretch of a quiet dance: in the `quiet` the pet dances to a soft tick; while the `music` plays it stands still. */
export interface Segment {
  kind: 'quiet' | 'music';
  seconds: number;
}
export const QUIET_SECONDS = { min: 3, max: 7 };
export const MUSIC_SECONDS = { min: 2, max: 4 };
/** The most dancing (quiet and music together) a round holds, so a round stays short. */
export const QUIET_ROUND_MAX = 40;

/**
 * Each dance is a quiet stretch and then a music stretch, so the round alternates quiet, music, quiet, music. The first
 * quiet is at least three seconds (every quiet is), so the turned-around rule shows before the first freeze. No stretch is
 * as long as the one just before it, nor as the last one of its kind, and the whole round is at most 40 seconds.
 */
export function quietSegments(dances: number, rng: Rng): Segment[][] {
  for (;;) {
    const flat: Segment[] = [];
    const lastOf = { quiet: 0, music: 0 };
    for (let i = 0; i < dances * 2; i++) {
      const kind = i % 2 === 0 ? 'quiet' : 'music';
      const span = kind === 'quiet' ? QUIET_SECONDS : MUSIC_SECONDS;
      const before = flat[flat.length - 1]?.seconds;
      const options = Array.from({ length: span.max - span.min + 1 }, (_, k) => span.min + k).filter(
        (s) => s !== before && s !== lastOf[kind],
      );
      const seconds = rng.pick(options);
      lastOf[kind] = seconds;
      flat.push({ kind, seconds });
    }
    if (flat.reduce((t, s) => t + s.seconds, 0) <= QUIET_ROUND_MAX)
      return Array.from({ length: dances }, (_, d) => flat.slice(2 * d, 2 * d + 2));
  }
}

/** Which stretch is playing `elapsed` seconds into a dance: its index, or `segments.length` once all have played. */
export function segmentAt(segments: Segment[], elapsed: number): number {
  let end = 0;
  for (let i = 0; i < segments.length; i++) {
    end += segments[i].seconds;
    if (elapsed < end) return i;
  }
  return segments.length;
}

/** The turned-around rule: the pet moves only in the quiet. */
export const petDances = (kind: Segment['kind']) => kind === 'quiet';

// Scenes (dive slice 4) -----------------------------------------------------------------------------

/** The places the pet plays, one per round by seed. Nothing in a round depends on which. */
export type Scene = 'meadow' | 'beach' | 'room' | 'snow' | 'evening';
export const SCENES = {
  meadow: {
    sky: [swatch.blue.light, cream],
    hills: [swatch.green.light, 0xc8ecb0, grass],
    horizon: 0.62,
    clouds: 3,
    sun: true,
    seed: 33,
  },
  beach: {
    sky: [swatch.blue.light, swatch.teal.light],
    hills: [swatch.teal.fill, swatch.blue.light, swatch.yellow.light],
    horizon: 0.64,
    clouds: 2,
    sun: true,
    seed: 41,
  },
  room: {
    sky: [swatch.yellow.light, cream],
    hills: [wood.light],
    horizon: 0.66,
    seed: 5,
  },
  snow: {
    sky: [swatch.blue.light, swatch.white.light],
    hills: [swatch.purple.light, swatch.white.light, swatch.white.fill],
    horizon: 0.62,
    clouds: 2,
    seed: 17,
  },
  evening: {
    sky: [swatch.purple.line, swatch.pink.light],
    hills: [swatch.purple.fill, swatch.blue.line, swatch.green.line],
    horizon: 0.64,
    seed: 23,
  },
} satisfies Record<Scene, BackdropStyle>;
export const SCENE_IDS = Object.keys(SCENES) as Scene[];
/** A round's place: drawn after its turns, so a seed deals the same moves it always has. */
export const pickScene = (rng: Rng): Scene => rng.pick(SCENE_IDS);

/** What a scene adds over its sky and hills: stars and a moon, a window and a rug, or snowflakes. */
export const SCENE_EXTRAS: Record<Scene, ('stars' | 'moon' | 'window' | 'rug' | 'flakes' | 'waves')[]> = {
  meadow: [],
  beach: ['waves'],
  room: ['window', 'rug'],
  snow: ['flakes'],
  evening: ['stars', 'moon'],
};

/** The pet stands with its feet this far above the bottom of the view (`resize` in index.ts). */
export const PET_FEET = 50;

/** The green arrow's radius and the hold-to-repeat button's, in units. */
export const NEXT_R = 62;
export const ONCE_MORE_R = 52;
/** Upright, the pet stands this far above the bottom, over a row for the arrow and the hold-to-repeat button. */
export const TALL_FEET = 260;

export interface SaysLayout {
  /** The pet's scale (its grow included) and where its feet stand. */
  s: number;
  feet: number;
  next: { x: number; y: number };
  onceMore: { x: number; y: number };
  /** Opposite day's sign: its scale and center, just above the pet's head. */
  sign: { k: number; x: number; y: number };
}

/**
 * Where the pet, the arrow, the hold-to-repeat button and the sign stand on view `v`, for a friend whose own drawing is
 * `b` (local bounds) and grows by `grow`. Sideways the pet stands on the bottom edge with the buttons at its right. On an
 * upright phone (much taller than wide) it stands larger, higher up, with the two buttons in a row under its feet, so it
 * fills the tall screen instead of a strip at the bottom; its moves (arms wide, a wave) keep inside the width.
 */
export function saysLayout(
  v: Pick<View, 'w' | 'h'>,
  b: { width: number; height: number },
  grow: number,
): SaysLayout {
  const tall = v.h > v.w * 1.3;
  const feet = v.h - (tall ? TALL_FEET : PET_FEET);
  // Upright: as large as arms held wide (80 past each side) leave room for across the width.
  const s = tall
    ? Math.min(1.6 * grow, ((v.h - 200) / 330) * grow, (v.w - 60) / (b.width + 200))
    : Math.min(1.15, (v.h - 200) / 330) * grow;
  const k = Math.min(1.8, Math.max(1.2, v.w / 600));
  return {
    s,
    feet,
    next: { x: v.w - 110, y: v.h - 110 },
    // Above the arrow sideways; beside it upright, in the row under the pet.
    onceMore: tall ? { x: v.w - 280, y: v.h - 110 } : { x: v.w - 110, y: v.h - 260 },
    sign: { k, x: v.w / 2, y: Math.max(70 * k + 20, feet - b.height * s - 70 - 70 * k) },
  };
}
