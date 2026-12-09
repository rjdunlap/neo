import { spread } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
import type { ColorName } from '../../art/palette';
import { STAMP_KINDS, type SceneId, type StampKindId } from '../../content/creations';
import { Rng } from '../../engine/random';
import { stepFromUnit } from '../../audio/notes';
import type { AnimalSound } from '../../audio/sfx';
import { leafOutline } from '../fossil-dig/logic';
import { hinted, missOnRequest, newRequestTally, nextRequest, type RequestTally } from '../../progress/coach';
export { STAMP_KINDS };
export type { SceneId };
export type StampKind = StampKindId;
export const STAMP_NAMES: Record<StampKind, string> = {
  star: 'A star',
  flower: 'A flower',
  fish: 'A fish',
  cat: 'A cat',
  duck: 'A duck',
  whale: 'A whale',
  crab: 'A crab',
  starfish: 'A starfish',
  shell: 'A shell',
  boat: 'A boat',
  cow: 'A cow',
  pig: 'A pig',
  hen: 'A hen',
  barn: 'A barn',
  butterfly: 'A butterfly',
  ladybug: 'A ladybug',
  snail: 'A snail',
  sunflower: 'A sunflower',
  tree: 'A tree',
  moon: 'A moon',
  rocket: 'A rocket',
  planet: 'A planet',
  comet: 'A comet',
  ufo: 'A UFO',
  apple: 'An apple',
  cupcake: 'A cupcake',
  basket: 'A basket',
  kite: 'A kite',
  balloon: 'A balloon',
  ant: 'An ant',
  house: 'A house',
  car: 'A car',
  bus: 'A bus',
  bike: 'A bike',
  lamp: 'A lamp',
  cloud: 'A cloud',
};

/**
 * A stamp set: six stamps that belong together and the scene they stand on. Sets are all open from the start, nothing
 * unlocks. The four original stamps each joined a set (fish Sea, cat Farm, flower Garden, star Space); Plain stays as
 * blank paper with the classic four, in the sets row only.
 */
export interface StampSet {
  name: string;
  kinds: readonly StampKind[];
  scene: SceneId;
}
export const SETS = {
  sea: {
    name: 'Sea',
    kinds: ['fish', 'whale', 'crab', 'starfish', 'shell', 'boat'],
    scene: 'sea',
  },
  farm: {
    name: 'Farm',
    kinds: ['cat', 'cow', 'pig', 'duck', 'hen', 'barn'],
    scene: 'farm',
  },
  garden: {
    name: 'Garden',
    kinds: ['flower', 'butterfly', 'ladybug', 'snail', 'sunflower', 'tree'],
    scene: 'garden',
  },
  space: {
    name: 'Space',
    kinds: ['star', 'moon', 'rocket', 'planet', 'comet', 'ufo'],
    scene: 'space',
  },
  picnic: {
    name: 'Picnic',
    kinds: ['apple', 'cupcake', 'basket', 'kite', 'balloon', 'ant'],
    scene: 'picnic',
  },
  town: {
    name: 'Town',
    kinds: ['house', 'car', 'bus', 'bike', 'lamp', 'cloud'],
    scene: 'town',
  },
} as const satisfies Record<string, StampSet>;
export type SetId = keyof typeof SETS;
export type SetChoice = 'plain' | SetId;
/** The sets a level 4–6 player can switch between from the sets button. */
export const SET_CHOICES: readonly SetChoice[] = [
  'plain',
  'sea',
  'farm',
  'garden',
  'space',
  'picnic',
  'town',
];
/** The classic four stamps shown on plain paper at levels 4–6 before switching sets. */
export const CLASSIC_KINDS: readonly StampKind[] = ['star', 'flower', 'fish', 'cat'];
/** What a choice in the sets row shows: its label, stamp palette, and optional backdrop. */
export function setChoiceInfo(choice: SetChoice): {
  name: string;
  kinds: readonly StampKind[];
  scene?: SceneId;
} {
  if (choice === 'plain') return { name: 'Plain', kinds: CLASSIC_KINDS };
  const s = SETS[choice];
  return { name: s.name, kinds: s.kinds, scene: s.scene };
}
/** The backdrop each scene paints behind the stamps: where its horizon sits on the paper (0 top to 1 bottom). */
export const SCENES = {
  sea: { name: 'The sea', horizon: 0.82 },
  farm: { name: 'The farm', horizon: 0.42 },
  garden: { name: 'The garden', horizon: 0.5 },
  space: { name: 'Space', horizon: 0.88 },
  picnic: { name: 'The picnic', horizon: 0.4 },
  town: { name: 'The town', horizon: 0.62 },
} as const satisfies Record<SceneId, { name: string; horizon: number }>;
/** The sets a seeded round at levels 1–3 draws from: every set has its backdrop, so Plain gives way there. */
export const SEEDED_SETS: readonly SetId[] = ['sea', 'farm', 'garden', 'space', 'picnic', 'town'];
/** The stamps from before sets existed, which Follow the sparkle (level 10) still draws from on plain paper. */
export const PLAIN_KINDS: readonly StampKind[] = STAMP_KINDS.slice(0, 5);
/** Plain noun for a stamp kind ("duck", "cat", "fish"), used inside spoken prompts. */
export const animalWord = (kind: StampKind) => STAMP_NAMES[kind].replace(/^An? /, '');

/** Saved sticker seeds always use these original four kinds and colors, in their historical order. */
const STICKER_KINDS = STAMP_KINDS.slice(0, 4);
const STICKER_COLORS = ['purple', 'pink', 'blue', 'green'] as const;
export function stickerStamp(seed: number) {
  return { kind: new Rng(seed).pick(STICKER_KINDS), color: new Rng(seed + 3).pick(STICKER_COLORS) };
}
export interface Stamp {
  kind: StampKind;
  color: ColorName;
  x: number;
  y: number;
  size: number;
  turns: number;
  /** Printed mirrored, the other half of a Butterfly paper press (level 15). */
  flip?: true;
}
export const LIMIT = 24;
export interface StampPlan {
  kinds: readonly StampKind[];
  color: boolean;
  move: boolean;
  transform: boolean;
  prompt:
    | 'pats'
    | 'sparkle'
    | 'stars'
    | 'friends'
    | 'picture'
    | 'sizes'
    | 'garden'
    | 'story'
    | 'leaf'
    | 'feet'
    | 'ask'
    | 'places'
    | 'pattern'
    | 'butterfly'
    | 'wrapping'
    | 'whose';
  name: string;
  /** Every stamp is pressed at this size, and this many of them finish the picture (the lap level). */
  pat?: { size: number; count: number };
  /** Follow the sparkle (level 10): a glowing spot shows where to tap; this many stamps finish the picture. */
  follow?: { count: number };
  /** Stamp a duck! (level 11): the voice asks for this many distinct animals in turn, then free play. */
  ask?: { count: number };
  /** Where does it go? (level 12): on the Farm scene, this many place invitations in a row, met by where a stamp lands. */
  invite?: { count: number };
  /** Next to, between, above (level 13): two animals fixed on plain paper, this many relation invitations in a row. */
  relate?: { count: number };
  /** Make a pattern (level 14): a row of this many slots across the top; a press fills the nearest empty one. */
  pattern?: { slots: number };
  /** Butterfly paper (level 15): a fold line down the middle, and every press prints twice, mirrored across it. */
  mirror?: boolean;
  /** Wrapping paper (level 16): a 2 by 2 tile in the top-left corner repeated across the paper (3 by 2 tiles). */
  tile?: { cols: number; rows: number };
  /** After the green arrow the pet says what it sees in the picture, only what is true (dive slice 9, `tell.ts`). */
  tell?: boolean;
  /** A music-note button plays the picture back, left to right. */
  play?: boolean;
  /** The stamps on the paper are counted aloud, one to ten, each number once (levels 1–3, dive slice 3). */
  count?: boolean;
  /** Levels 4–6: a sets button lets her switch stamp sets and scenes freely (dive slice 6). */
  sets?: boolean;
  /** Trace Prints (levels 8–9): the paper is mud, and each maker presses its own shape; `count` prints finish the round. */
  trace?: { makers: readonly TraceMakerId[]; count: number; tilt: boolean };
  /** Which foot made this print? (level 17): a print waits in the mud; she taps the maker that made it. `prints` matches end the round. */
  whose?: { makers: readonly TraceMakerId[]; prints: number };
}
/** Each pat is a stamp of 170 units across (the art's radius is 48 at size 1); the eighth finishes the picture. */
export const PAT = { size: 85 / 48, count: 8 } as const;
export const PLANS = [
  {
    kinds: ['star'],
    color: false,
    move: false,
    transform: false,
    prompt: 'stars',
    count: true,
    name: 'Press one kind of stamp onto a picture',
  },
  {
    kinds: ['cat', 'fish'],
    color: false,
    move: false,
    transform: false,
    prompt: 'friends',
    count: true,
    name: 'Make a picture with two kinds of stamps',
  },
  {
    kinds: ['star', 'flower', 'fish'],
    color: true,
    move: true,
    transform: false,
    prompt: 'picture',
    count: true,
    play: true,
    name: 'Choose colors, stamp, and rearrange a picture',
  },
  {
    kinds: ['star', 'flower', 'fish', 'cat'],
    color: true,
    move: true,
    transform: true,
    prompt: 'sizes',
    play: true,
    sets: true,
    name: 'Turn stamps and make them big or small',
  },
  {
    kinds: ['star', 'flower', 'fish', 'cat'],
    color: true,
    move: true,
    transform: true,
    prompt: 'garden',
    play: true,
    tell: true,
    sets: true,
    name: 'Make an imaginary garden, then tell its story',
  },
  {
    kinds: ['star', 'flower', 'fish', 'cat'],
    color: true,
    move: true,
    transform: true,
    prompt: 'story',
    play: true,
    tell: true,
    sets: true,
    name: 'Make two friends on an adventure; every story is welcome',
  },
  // Easiest of all: placed first for lap by `order`, so it has the highest ID.
  {
    kinds: ['star'],
    color: false,
    move: false,
    transform: false,
    prompt: 'pats',
    name: 'Pat the paper: eight big soft stamps make a picture',
    pat: PAT,
  },
  // Trace Prints: fresh prints in mud, appended so levels 1–7 keep their IDs (lap and toddler reach them through `order`).
  {
    kinds: [],
    color: false,
    move: false,
    transform: false,
    prompt: 'leaf',
    name: 'Leaf prints: pat the mud and the leaf leaves its shape',
    trace: { makers: ['leaf'], count: 8, tilt: true },
  },
  {
    kinds: [],
    color: false,
    move: false,
    transform: false,
    prompt: 'feet',
    name: 'Two feet: a duck foot and a cat paw each leave their own print',
    trace: { makers: ['duck', 'paw'], count: 10, tilt: false },
  },
  // Follow the sparkle: one glowing spot at a time, so it sits between levels 1 and 2 by `order` and has the highest ID.
  {
    kinds: ['star'],
    color: false,
    move: false,
    transform: false,
    prompt: 'sparkle',
    name: 'Follow the sparkle: tap the glowing spot and a stamp lands there',
    follow: { count: 5 },
  },
  // Stamp a duck!: three animal stamps with sounds; three asks in a round, then free (between 2 and 3 for toddler).
  {
    kinds: ['cat', 'fish', 'duck'],
    color: false,
    move: false,
    transform: false,
    prompt: 'ask',
    name: 'Stamp a duck!: find the animal the voice asks for',
    ask: { count: 3 },
  },
  // Where does it go?: three spoken place words on the Farm scene, any stamp meets one by where it lands; then free.
  {
    kinds: ['cloud', 'cow', 'duck'],
    color: true,
    move: true,
    transform: false,
    prompt: 'places',
    name: 'Where does it go?: put a stamp up in the sky, on the grass or in the water',
    invite: { count: 3 },
    tell: true,
  },
  // Next to, between, above: two animals printed on plain paper; three spoken relations, met by where any stamp lands.
  {
    kinds: ['star', 'flower', 'kite'],
    color: true,
    move: true,
    transform: false,
    // An invitation level: its first line is the open invitation's, as at level 12.
    prompt: 'places',
    name: 'Next to, between, above: put a stamp beside, between, above or below two animals',
    relate: { count: 3 },
    tell: true,
  },
  // Make a pattern: a row of six slots, sometimes started (AB, ABB or ABC), sometimes empty; any stamp fits any slot.
  {
    kinds: ['star', 'flower', 'fish'],
    color: true,
    move: false,
    transform: false,
    prompt: 'pattern',
    name: 'Make a pattern: fill a row of six, going on from a start or making your own',
    pattern: { slots: 6 },
  },
  // Butterfly paper: a fold down the middle, every press printed twice, mirrored; a toy with nothing to meet (school only).
  {
    kinds: ['butterfly', 'flower', 'cat', 'fish'],
    color: true,
    move: false,
    transform: false,
    prompt: 'butterfly',
    name: 'Butterfly paper: every stamp prints twice, mirrored across the fold',
    mirror: true,
  },
  // Wrapping paper: a 2 by 2 tile in the top-left corner repeated 3 by 2 across the paper; nothing to meet (school only).
  {
    kinds: ['star', 'flower', 'fish', 'cat'],
    color: true,
    move: false,
    transform: false,
    prompt: 'wrapping',
    name: 'Wrapping paper: stamp in the 2 by 2 tile and watch the whole sheet repeat it',
    tile: { cols: 2, rows: 2 },
  },
  // Which foot made this print?: a print waits in level 9's mud and she taps the maker whose shape matches; four prints, nothing kept (preschool only).
  {
    kinds: [],
    color: false,
    move: false,
    transform: false,
    prompt: 'whose',
    name: 'Which foot made this print?: tap the foot whose shape matches the print in the mud',
    whose: { makers: ['duck', 'paw', 'boot'], prints: 4 },
  },
] as const satisfies readonly StampPlan[];
export const planFor = (level: number): StampPlan =>
  PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];
/** Normalized coordinates leave room for the largest stamp (or, with its margin, a whole print), including after resizing. */
export function place(x: number, y: number, width: number, height: number, margin = 70) {
  return {
    x: Math.max(0, Math.min(1, (x - margin) / (width - 2 * margin))),
    y: Math.max(0, Math.min(1, (y - margin) / (height - 2 * margin))),
  };
}
export const pixel = (s: Pick<Stamp, 'x' | 'y'>, width: number, height: number, margin = 70) => ({
  x: margin + s.x * (width - 2 * margin),
  y: margin + s.y * (height - 2 * margin),
});

/**
 * Butterfly paper's fold is the paper's middle (x 0.5, since `place` keeps an equal margin each side). A press within `line`
 * of it prints once, on the fold, since its mirror would land on top of it.
 */
export const FOLD = { x: 0.5, line: 0.04 } as const;
/**
 * A stamp's mirror across the fold: the same stamp at the other side, the quarter turn reversed, and flipped. It is its own
 * inverse, and a stamp on the paper (x 0 to 1) mirrors onto the paper.
 */
export function mirror(s: Stamp): Stamp {
  const { flip, ...rest } = s;
  return {
    ...rest,
    x: 2 * FOLD.x - s.x,
    turns: (4 - s.turns) % 4,
    ...(flip ? {} : { flip: true as const }),
  };
}
export const onFold = (x: number) => Math.abs(x - FOLD.x) < FOLD.line;
/**
 * What one press prints on Butterfly paper: the stamp and its mirror, or a single stamp set on the fold when pressed near it.
 * `room` is how many more stamps the paper holds; a pair needs two, so a press with room for one only is refused (empty).
 */
export function mirrorPress(s: Stamp, room: number): Stamp[] {
  if (onFold(s.x)) return room >= 1 ? [{ ...s, x: FOLD.x }] : [];
  return room >= 2 ? [s, mirror(s)] : [];
}

// ---- Wrapping paper (level 16): a 2 by 2 tile in the top-left corner, repeated 3 by 2 across the paper. ----
export const TILE_CELLS = 2;
export const TILE_COLS = 3;
export const TILE_ROWS = 2;
/** Wrapping-paper stamps share `SLOT_SIZE` (0.85, ~82 units across), so neighbours never touch even at `gap = 87` on upright phones. */
export const TILE_SIZE = 0.85;
/** Cell spacing: 100 sideways, and 87 on the 578-wide upright phone paper so all 6 columns fit inside `place`'s 70-unit margin. */
export function tileGap(w: number, h: number): number {
  return Math.min(
    100,
    Math.floor((w - 140) / (TILE_COLS * TILE_CELLS - 1)),
    Math.floor((h - 140) / (TILE_ROWS * TILE_CELLS - 1)),
  );
}
/** Top-left cell centre and spacing for the 3 by 2 tile grid on a paper of this size. */
export function tileOrigin(w: number, h: number) {
  const gap = tileGap(w, h);
  return {
    gap,
    x: (w - (TILE_COLS * TILE_CELLS - 1) * gap) / 2,
    y: (h - (TILE_ROWS * TILE_CELLS - 1) * gap) / 2,
  };
}
/** Pixel centre of cell `(col, row)` (`col` 0..5, `row` 0..3) on a paper of this size. */
export function tileCellPixel(col: number, row: number, w: number, h: number): Pt {
  const o = tileOrigin(w, h);
  return { x: o.x + col * o.gap, y: o.y + row * o.gap };
}
/** Which cell `(0..1, 0..1)` of the top-left 2 by 2 tile a press lands in, or null if outside (copies take no touch). */
export function tileHit(p: Pt, w: number, h: number): { col: number; row: number } | null {
  const o = tileOrigin(w, h);
  if (
    p.x < o.x - o.gap * 0.7 ||
    p.x >= o.x + o.gap * 1.5 ||
    p.y < o.y - o.gap * 0.7 ||
    p.y >= o.y + o.gap * 1.5
  )
    return null;
  return {
    col: p.x < o.x + o.gap / 2 ? 0 : 1,
    row: p.y < o.y + o.gap / 2 ? 0 : 1,
  };
}
/** All six copies (one per tile across the 3 by 2 sheet) for one cell `(col, row)` of the 2 by 2 tile. */
export function tileCopies(
  cell: { col: number; row: number },
  item: SlotItem,
  w: number,
  h: number,
): { col: number; row: number; stamp: Stamp }[] {
  const out: { col: number; row: number; stamp: Stamp }[] = [];
  for (let ty = 0; ty < TILE_ROWS; ty++) {
    for (let tx = 0; tx < TILE_COLS; tx++) {
      const col = cell.col + tx * TILE_CELLS;
      const row = cell.row + ty * TILE_CELLS;
      const p = tileCellPixel(col, row, w, h);
      out.push({
        col,
        row,
        stamp: { kind: item.kind, color: item.color, ...place(p.x, p.y, w, h), size: TILE_SIZE, turns: 0 },
      });
    }
  }
  return out;
}

/** Playing the picture: the lowest and highest scale steps (C4 to E5), and the longest gap between two notes. */
export const PLAY = { from: 0, count: 8, gap: 0.4, longest: 5.5 } as const;
export interface PlayNote {
  index: number;
  step: number;
  at: number;
}
/**
 * Play the picture: a scan from left to right, so stamps sound in x-order (ties, top first), each pitched by its height on the
 * pentatonic scale (higher on the paper sounds higher). Notes are evenly spaced, at most 0.4 s apart and never longer than 5.5 s
 * in all, so a full paper of 24 still plays in under 6 s. Nothing here is scored.
 */
export function playOrder(stamps: readonly Pick<Stamp, 'x' | 'y'>[]): PlayNote[] {
  const order = stamps.map((s, index) => ({ s, index })).sort((a, b) => a.s.x - b.s.x || a.s.y - b.s.y);
  const gap = order.length > 1 ? Math.min(PLAY.gap, PLAY.longest / (order.length - 1)) : 0;
  return order.map(({ s, index }, i) => ({
    index,
    step: stepFromUnit(1 - s.y, PLAY.from, PLAY.count),
    at: i * gap,
  }));
}

/**
 * Each stamp's own sound (dive slice 3), from what `sfx` already synthesizes. A pitched one rings a pentatonic step: the
 * step climbs with each press (`from` and the four above it, then round again), so a row of stars is a little tune.
 */
export type StampSound =
  { play: 'bell' | 'marimba'; from: number } | { play: 'splash' } | { play: 'animal'; animal: AnimalSound };
export const STAMP_SOUNDS: Record<StampKind, StampSound> = {
  star: { play: 'bell', from: 7 },
  flower: { play: 'marimba', from: 3 },
  fish: { play: 'splash' },
  cat: { play: 'animal', animal: 'meow' },
  duck: { play: 'animal', animal: 'quack' },
  whale: { play: 'splash' },
  crab: { play: 'splash' },
  starfish: { play: 'bell', from: 5 },
  shell: { play: 'marimba', from: 6 },
  boat: { play: 'marimba', from: 2 },
  cow: { play: 'animal', animal: 'moo' },
  pig: { play: 'animal', animal: 'oink' },
  hen: { play: 'animal', animal: 'cluck' },
  barn: { play: 'marimba', from: 1 },
  butterfly: { play: 'marimba', from: 7 },
  ladybug: { play: 'marimba', from: 4 },
  snail: { play: 'marimba', from: 0 },
  sunflower: { play: 'bell', from: 3 },
  tree: { play: 'marimba', from: 2 },
  moon: { play: 'bell', from: 4 },
  rocket: { play: 'marimba', from: 5 },
  planet: { play: 'bell', from: 1 },
  comet: { play: 'bell', from: 6 },
  ufo: { play: 'bell', from: 0 },
  apple: { play: 'marimba', from: 3 },
  cupcake: { play: 'bell', from: 5 },
  basket: { play: 'marimba', from: 1 },
  kite: { play: 'bell', from: 2 },
  balloon: { play: 'bell', from: 7 },
  ant: { play: 'marimba', from: 6 },
  house: { play: 'marimba', from: 0 },
  car: { play: 'marimba', from: 4 },
  bus: { play: 'marimba', from: 2 },
  bike: { play: 'bell', from: 3 },
  lamp: { play: 'bell', from: 4 },
  cloud: { play: 'bell', from: 1 },
};
/** The scale step a pitched stamp rings on its `press`-th press (counting from 1), or null for an unpitched sound. */
export function stampStep(kind: StampKind, press: number): number | null {
  const sound = STAMP_SOUNDS[kind];
  return 'from' in sound ? sound.from + ((((press - 1) % 5) + 5) % 5) : null;
}

/** Counting aloud (levels 1–3): the paper's stamps are counted up to ten. */
export const COUNT_TO = 10;
export const COUNT_WORDS = [
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
] as const;
/**
 * The number to say after a press leaves `onPaper` stamps on the paper, or null. Each number is said once a round (an
 * undo and a new press does not say it again), so the count never names more stamps than she can see, and after ten it
 * stays quiet. `said` is updated.
 */
export function countAloud(onPaper: number, said: Set<number>): string | null {
  if (onPaper < 1 || onPaper > COUNT_TO || said.has(onPaper)) return null;
  said.add(onPaper);
  return COUNT_WORDS[onPaper - 1];
}

/** The wake-up after the green arrow: each stamp bounces once, in the order it was placed, all done within `longest` s. */
export const WAKE = { gap: 0.3, bounce: 0.35, longest: 2.5 } as const;
/** When each of `count` stamps (in placement order) starts its bounce, and when the last bounce has ended. */
export function wakeSchedule(count: number): { at: number[]; end: number } {
  if (count < 1) return { at: [], end: 0 };
  const gap = count > 1 ? Math.min(WAKE.gap, (WAKE.longest - WAKE.bounce) / (count - 1)) : 0;
  const at = Array.from({ length: count }, (_, i) => i * gap);
  return { at, end: at[count - 1] + WAKE.bounce };
}

/** The shortest time between two unpitched wake-up sounds (meow, splash), so a crowded paper never stacks into a wail. */
export const WAKE_UNPITCHED_GAP = 0.5;
/**
 * Which stamps sound as they wake (all bounce): every pitched stamp, and an unpitched one only when at least
 * `WAKE_UNPITCHED_GAP` s have passed since the last unpitched sound. A short picture (0.3 s apart) still sounds every
 * other cat or fish at worst; a picture of different kinds keeps more.
 */
export function wakeSounds(kinds: readonly StampKind[], at: readonly number[]): boolean[] {
  let last = -Infinity;
  return kinds.map((kind, i) => {
    if ('from' in STAMP_SOUNDS[kind]) return true;
    if (at[i] - last < WAKE_UNPITCHED_GAP - 1e-9) return false;
    last = at[i];
    return true;
  });
}

/** The colors on the color buttons, in order: the six rainbow colors, then pink (dive slice 2). */
export const STAMP_COLORS: ColorName[] = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];

/** The size button cycles a stamp middle, big, small, middle (dive slice 2); all inside the saved 0.5–2 clamp. */
export const STAMP_SIZES = { small: 0.7, middle: 1, big: 1.5 } as const;
/** The next size the size button gives a stamp; a size from an older picture (1.3) counts as big. */
export function nextSize(size: number): number {
  if (size < 0.85) return STAMP_SIZES.middle;
  if (size < 1.2) return STAMP_SIZES.big;
  return STAMP_SIZES.small;
}

/**
 * A stamp's outline: its color's line, except yellow, whose line is too pale on the cream paper (about 2:1), so it takes a
 * darker gold that reads at 3:1 or more.
 */
export const stampLine = (color: ColorName, line: number) => (color === 'yellow' ? YELLOW_LINE : line);
export const YELLOW_LINE = 0xa87a00;

/**
 * Follow the sparkle (level 10). The glow is `across` units wide at its smallest and its centre keeps `margin` from the
 * paper's edge, so the whole glow is on the paper. `w` and `h` are the smallest room the centres ever have, across and
 * down, in any layout (the upright paper is the narrowest, the sideways one the shortest), so spots `apart` units from
 * each other there are at least that far apart on every paper.
 */
export const SPARKLE = {
  across: 160,
  radius: 85,
  pulse: 0.05,
  margin: 90,
  apart: 200,
  w: 398,
  h: 298,
} as const;
/**
 * One round's sparkle spots, in the order they glow, as 0 to 1 positions inside the paper's `SPARKLE.margin`
 * (`sparklePixel`): the four corners and the middle, each nudged a little and shuffled, so every two are at least
 * `SPARKLE.apart` units apart on the smallest paper and no spot is used twice.
 */
export function sparkleSpots(rng: Rng): Pt[] {
  const nudge = (most: number) => rng.next() * most;
  const spots = [
    { x: nudge(0.05), y: nudge(0.05) },
    { x: 1 - nudge(0.05), y: nudge(0.05) },
    { x: nudge(0.05), y: 1 - nudge(0.05) },
    { x: 1 - nudge(0.05), y: 1 - nudge(0.05) },
    { x: 0.46 + nudge(0.08), y: 0.46 + nudge(0.08) },
  ];
  return rng.shuffle(spots);
}
/** Where a sparkle spot is on a paper of this size. */
export const sparklePixel = (spot: Pt, width: number, height: number) =>
  pixel(spot, width, height, SPARKLE.margin);
/** A tap inside the glow lands on its centre; a tap anywhere else stamps where it fell. Neither is a miss. */
export function sparkleTap(x: number, y: number, spot: Pt, width: number, height: number): Pt {
  const p = sparklePixel(spot, width, height);
  return Math.hypot(x - p.x, y - p.y) <= SPARKLE.radius ? p : { x, y };
}

/** Wrong presses on one ask before the asked stamp's button glows (Stamp a duck!, level 11). */
export const ASK_HINT_AFTER = 2;

/**
 * Three distinct asks for a Stamp a duck! round, starting on a kind different from `selected` so the child must
 * pick a new stamp right away (and every later ask differs from the stamp just placed to complete the one before).
 */
export function animalAsks(kinds: readonly StampKind[], selected: StampKind, rng: Rng): StampKind[] {
  const other = kinds.filter((k) => k !== selected);
  const first = rng.pick(other.length ? other : kinds);
  const rest = rng.shuffle(kinds.filter((k) => k !== first));
  return [first, ...rest];
}

/** Where does it go? (level 12): the place words a Farm round invites, and how each is said after its stamp. */
export type PlaceWord = 'sky' | 'grass' | 'water';
export const PLACE_WORDS: readonly PlaceWord[] = ['sky', 'grass', 'water'];
export const PLACE_PHRASES: Record<PlaceWord, string> = {
  sky: 'up in the sky',
  grass: 'on the grass',
  water: 'in the water',
};
/** The stamps a round suggests for each place (one of each is offered); any stamp meets a word by where it lands. */
export const PLACE_KINDS: Record<PlaceWord, readonly StampKind[]> = {
  sky: ['cloud', 'kite', 'balloon'],
  grass: ['cow', 'pig', 'hen'],
  water: ['duck', 'fish'],
};
/**
 * The pond the Farm backdrop paints (`sceneArt`), as fractions of the paper: centre and radii. `POND_REACH` units more on
 * each radius still count as in the water, so a stamp half on the bank is in it and the zone is wide enough at every view.
 */
export const POND = { x: 0.72, y: 0.76, rx: 0.18, ry: 0.13 } as const;
export const POND_REACH = 40;
/** Idle seconds before the named place glows softly (not a hint). */
export const PLACE_GLOW_AFTER = 12;
/** Whether a stamp at this pixel (its centre, on a paper of this size) meets the place word. Only the position counts. */
export function meetsWord(word: PlaceWord, x: number, y: number, w: number, h: number): boolean {
  const horizon = h * SCENES.farm.horizon;
  const dx = (x - w * POND.x) / (w * POND.rx + POND_REACH);
  const dy = (y - h * POND.y) / (h * POND.ry + POND_REACH);
  const wet = dx * dx + dy * dy <= 1;
  if (word === 'water') return wet;
  if (word === 'sky') return y < horizon;
  return y >= horizon && !wet;
}
/** Where the ghost finger presses for a word, as a pixel on a paper of this size: well inside the place at every view. */
export function placeTarget(word: PlaceWord, w: number, h: number): Pt {
  if (word === 'sky') return { x: w * 0.3, y: Math.max(80, h * SCENES.farm.horizon * 0.55) };
  if (word === 'grass') return { x: w * 0.22, y: h * 0.72 };
  return { x: w * POND.x, y: Math.min(h * POND.y, h - 80) };
}
/** One Where does it go? round: the three place words in a seeded order, each with the stamp the voice suggests. */
export function placeInvites(rng: Rng): { word: PlaceWord; kind: StampKind }[] {
  return rng.shuffle([...PLACE_WORDS]).map((word) => ({ word, kind: rng.pick(PLACE_KINDS[word]) }));
}

/**
 * Next to, between, above (level 13): the two animals printed on the paper. Each sits at a fixed offset in units from the
 * paper's centre (not a fraction of it), so the gap between them and the room around them are the same on every device.
 */
export interface Anchor {
  kind: StampKind;
  /** Offset of the centre from the paper's centre, in units. */
  dx: number;
  dy: number;
}
export const ANCHOR_KINDS: readonly StampKind[] = ['cat', 'fish', 'cow', 'duck', 'pig', 'hen'];
/** Half the gap between the anchors' centres, and how far each may sit above or below the middle line. */
export const ANCHOR_SPREAD = 170;
export const ANCHOR_RISE = 30;
/** A stamp centred this close to an animal is on it, and meets no relation. */
export const ON_ANCHOR = 60;
/** `next to`: a centre within this of the animal's. `between`: at most this far from the line joining them. */
export const NEXT_TO = 160;
export const BETWEEN_REACH = 70;
/** `above` and `below`: at most this far to either side of the animal's centre. */
export const ABOVE_REACH = 90;
/** The stamps a round suggests for its three relations (three different ones are offered); any stamp meets a relation. */
export const RELATION_KINDS: readonly StampKind[] = [
  'star',
  'flower',
  'kite',
  'balloon',
  'butterfly',
  'cloud',
];
export type Relation = { rel: 'next' | 'above' | 'below'; anchor: 0 | 1 } | { rel: 'between' };
/** One invitation of an invitation level: a place word on the Farm (level 12) or a relation to the animals (level 13). */
export type Invite = { word: PlaceWord; kind: StampKind } | { relation: Relation; kind: StampKind };

export function anchorPixel(a: Pick<Anchor, 'dx' | 'dy'>, w: number, h: number): Pt {
  return { x: w / 2 + a.dx, y: h / 2 + a.dy };
}
/** A round's two animals: two different kinds, one left and one right of the middle, each nudged up or down a little. */
export function relationAnchors(rng: Rng): [Anchor, Anchor] {
  const [a, b] = rng.shuffle([...ANCHOR_KINDS]);
  const rise = () => rng.pick([-ANCHOR_RISE, 0, ANCHOR_RISE]);
  return [
    { kind: a, dx: -ANCHOR_SPREAD, dy: rise() },
    { kind: b, dx: ANCHOR_SPREAD, dy: rise() },
  ];
}
/** A round's three relations in a seeded order: next to one animal, between both, above or below the other. */
export function relationInvites(rng: Rng): { relation: Relation; kind: StampKind }[] {
  const near = rng.pick([0, 1] as const);
  const far = (1 - near) as 0 | 1;
  const relations: Relation[] = [
    { rel: 'next', anchor: near },
    { rel: 'between' },
    { rel: rng.pick(['above', 'below'] as const), anchor: far },
  ];
  const kinds = rng.shuffle([...RELATION_KINDS]);
  return rng.shuffle(relations).map((relation, i) => ({ relation, kind: kinds[i] }));
}
/** How a relation is said after its stamp: "next to the cat", "between the cat and the fish", "above the fish". */
export function relationPhrase(r: Relation, anchors: readonly Pick<Anchor, 'kind'>[]): string {
  if (r.rel === 'between')
    return `between the ${animalWord(anchors[0].kind)} and the ${animalWord(anchors[1].kind)}`;
  const word = r.rel === 'next' ? 'next to' : r.rel;
  return `${word} the ${animalWord(anchors[r.anchor].kind)}`;
}
/** Whether a stamp centred at this pixel meets the relation. Only its position counts; on an animal meets nothing. */
export function meetsRelation(r: Relation, x: number, y: number, anchors: readonly Pt[]): boolean {
  const d = anchors.map((a) => Math.hypot(x - a.x, y - a.y));
  if (Math.min(...d) < ON_ANCHOR) return false;
  if (r.rel === 'next') return d[r.anchor] <= NEXT_TO;
  if (r.rel === 'between') {
    const [a, b] = anchors;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const t = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / len;
    const off = Math.abs((x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x)) / len;
    return t >= 0 && t <= len && off <= BETWEEN_REACH;
  }
  const a = anchors[r.anchor];
  if (Math.abs(x - a.x) > ABOVE_REACH) return false;
  return r.rel === 'above' ? a.y - y >= ON_ANCHOR : y - a.y >= ON_ANCHOR;
}
/** Where the ghost finger presses for a relation, as a pixel: well inside it at every view. */
export function relationTarget(r: Relation, anchors: readonly Pt[]): Pt {
  if (r.rel === 'between')
    return { x: (anchors[0].x + anchors[1].x) / 2, y: (anchors[0].y + anchors[1].y) / 2 };
  const a = anchors[r.anchor];
  if (r.rel === 'next') return { x: a.x + (r.anchor === 0 ? 1 : -1) * 115, y: a.y };
  return { x: a.x, y: a.y + (r.rel === 'above' ? -110 : 110) };
}

// ---- Make a pattern (level 14): a row of six slots across the top of the paper. ----
export const PATTERN_SLOTS = 6;
/** The slots' centres sit this far below the paper's top edge, inside `place`'s 70-unit margin. */
export const SLOT_TOP = 90;
/**
 * The gap between slot centres: 100 on the sideways papers, and on the upright phone paper (578 wide, narrower than the
 * dive's 674) as much as keeps all six inside `place`'s 70-unit margin, 87.
 */
export const slotGap = (w: number) => Math.min(100, Math.floor((w - 140) / (PATTERN_SLOTS - 1)));
/** A slot's stamp is drawn at this size: 96 × 0.85, about 82 units across, so neighbours never touch even 87 apart. */
export const SLOT_SIZE = 0.85;
export function slotPixel(i: number, w: number): Pt {
  return { x: w / 2 + (i - (PATTERN_SLOTS - 1) / 2) * slotGap(w), y: SLOT_TOP };
}
/** The empty slot nearest a press (any press on the paper fills one while one is open), or null when the row is full. */
export function nearestSlot(p: Pt, open: readonly number[], w: number): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  for (const i of open) {
    const s = slotPixel(i, w);
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < bestD) [best, bestD] = [i, d];
  }
  return best;
}
/** One item of the row: the same kind in another color is another item. */
export interface SlotItem {
  kind: StampKind;
  color: ColorName;
}
const sameItem = (a: SlotItem, b: SlotItem) => a.kind === b.kind && a.color === b.color;
/** How a round's row starts: AB, ABB or ABC printed on the left, or empty ("Make your own pattern"). */
export type PatternStart = 'ab' | 'abb' | 'abc' | 'own';
export const PATTERN_STARTS: readonly PatternStart[] = ['ab', 'abb', 'abc', 'own'];
/** Each start's unit, as indexes into the round's three stamps; an empty row's demonstration makes AB. */
export const PATTERN_UNITS: Record<PatternStart, readonly number[]> = {
  ab: [0, 1],
  abb: [0, 1, 1],
  abc: [0, 1, 2],
  own: [0, 1],
};
/**
 * The shortest unit of two or three items, not all the same, that repeats across the whole row; null while a slot is empty,
 * for one item over and over, or for anything else (AABB is a unit of four, so six slots end it mid-unit: not found).
 */
export function unitOf(strip: readonly (SlotItem | null)[]): SlotItem[] | null {
  if (!strip.length || strip.some((s) => !s)) return null;
  const items = strip as SlotItem[];
  for (const n of [2, 3]) {
    const unit = items.slice(0, n);
    if (unit.every((u) => sameItem(u, unit[0]))) continue;
    if (items.every((it, i) => sameItem(it, unit[i % n]))) return unit;
  }
  return null;
}
/** The row read aloud: "star, flower, star". Colors are named whenever the row has more than one ("red star, blue star"). */
export function patternWords(items: readonly SlotItem[]): string {
  const colors = new Set(items.map((i) => i.color));
  return items.map((i) => (colors.size > 1 ? `${i.color} ` : '') + animalWord(i.kind)).join(', ');
}
/** What the pet says when the sixth slot fills: a pattern is noticed; anything else is read out as hers. */
export function patternLine(strip: readonly SlotItem[]): {
  line: 'stamp.patternmade' | 'stamp.patternyours';
  vars: { items: string };
} {
  return {
    line: unitOf(strip) ? 'stamp.patternmade' : 'stamp.patternyours',
    vars: { items: patternWords(strip) },
  };
}
export interface PatternRound {
  start: PatternStart;
  /** The round's start printed in the row, slot by slot (null for an empty slot); fixed, not hers to remove. */
  printed: (SlotItem | null)[];
}
/**
 * A round's row: a seeded start, its printed items in the round's own starting color (so going on in that color is noticed),
 * drawn from the three stamps on offer. A first look (a lesson or the how-to demonstration) starts star, flower.
 */
export function patternRound(
  kinds: readonly StampKind[],
  color: ColorName,
  rng: Rng,
  first = false,
): PatternRound {
  const start = first ? 'ab' : rng.pick(PATTERN_STARTS);
  const printed: (SlotItem | null)[] = Array.from({ length: PATTERN_SLOTS }, () => null);
  if (start !== 'own') PATTERN_UNITS[start].forEach((k, i) => (printed[i] = { kind: kinds[k], color }));
  return { start, printed };
}
/**
 * The ghost finger's next slot: the first empty one, filled to go on with the round's unit (an empty row makes AB). From any
 * row, even one she changed, it fills every slot in turn, so it always reaches a full row; from the round's own start, a pattern.
 */
export function patternNext(
  strip: readonly (SlotItem | null)[],
  start: PatternStart,
  kinds: readonly StampKind[],
  color: ColorName,
): { slot: number; item: SlotItem } | null {
  const slot = strip.findIndex((s) => !s);
  if (slot < 0) return null;
  const unit = PATTERN_UNITS[start];
  return { slot, item: { kind: kinds[unit[slot % unit.length]], color } };
}

/** Early rounds vary their existing tools without adding simultaneous choices. */
export function roundPlan(
  level: number,
  rng: Rng,
  first = false,
): {
  plan: StampPlan;
  color: ColorName;
  scene?: SceneId;
  invites?: Invite[];
  anchors?: [Anchor, Anchor];
  pattern?: PatternRound;
} {
  const base = planFor(level);
  if (base.pattern) {
    // Plain paper and three of the plain stamps (star, flower first on a first look), in the order the unit uses them.
    const kinds = first ? [...base.kinds] : rng.shuffle([...PLAIN_KINDS]).slice(0, 3);
    const color = first ? 'purple' : rng.pick(STAMP_COLORS);
    return { plan: { ...base, kinds }, color, pattern: patternRound(kinds, color, rng, first) };
  }
  if (base.relate) {
    // Plain paper, two animals fixed on it, and one suggested stamp for each relation, shown in a seeded order.
    const anchors = relationAnchors(rng);
    const invites = relationInvites(rng);
    return {
      plan: { ...base, kinds: rng.shuffle(invites.map((i) => i.kind)) },
      color: rng.pick(STAMP_COLORS),
      invites,
      anchors,
    };
  }
  if (base.invite) {
    // The Farm scene, and one suggested stamp for each place in the round, shown in a seeded order.
    const invites = placeInvites(rng);
    return {
      plan: { ...base, kinds: rng.shuffle(invites.map((i) => i.kind)) },
      color: rng.pick(STAMP_COLORS),
      scene: 'farm',
      invites,
    };
  }
  if (base.ask) {
    return {
      plan: { ...base, kinds: rng.shuffle([...base.kinds]) },
      color: rng.pick(STAMP_COLORS),
    };
  }
  if (level > 3 && !base.follow) return { plan: base, color: 'purple' };
  // Levels 1–3 draw from one seeded set (Sea, Farm, Garden, Space, Picnic or Town); Follow the sparkle (level 10) keeps Plain.
  const picked = level <= 3 ? rng.pick(SEEDED_SETS) : undefined;
  const pool = picked ? SETS[picked].kinds : PLAIN_KINDS;
  const scene = picked ? SETS[picked].scene : undefined;
  return {
    plan: { ...base, kinds: rng.shuffle([...pool]).slice(0, base.kinds.length) },
    color: rng.pick(STAMP_COLORS),
    ...(scene ? { scene } : {}),
  };
}

/** What the demonstration needs to see of the sheet to know its next move. */
export interface StampState {
  stamps: Pick<Stamp, 'x' | 'y' | 'size' | 'turns'>[];
  /** The stamp and color picked now. */
  kind: StampKind;
  color: ColorName;
  /** Follow the sparkle: where the glowing spot is now, in the sheet's own 0 to 1 coordinates. */
  sparkle?: Pt;
  /** Stamp a duck!: the animal currently asked for, while asks remain. */
  ask?: StampKind;
  /** Where does it go? and Next to, between, above: the stamp suggested for the open invitation and where to press (0 to 1). */
  invite?: { kind: StampKind; at: Pt };
  /** Make a pattern: what goes in the next empty slot and where it is (0 to 1); absent once the row is full. */
  slot?: { kind: StampKind; color: ColorName; at: Pt };
  /** Wrapping paper: the next empty cell in the 2 by 2 tile and its place (0 to 1); absent once all 4 cells are filled. */
  tile?: { col: number; row: number; at: Pt };
}

export type StampMove =
  | { do: 'kind'; kind: StampKind }
  | { do: 'color'; color: ColorName }
  | { do: 'stamp'; x: number; y: number }
  | { do: 'turn' }
  | { do: 'grow' }
  | { do: 'move'; stamp: number; x: number; y: number }
  | { do: 'finish' };

/**
 * Where the demonstration presses its five stamps, in the sheet's own 0 to 1 coordinates. At the smallest sheet they are at least
 * 190 units apart, so no stamp lands on another (a stamp's touch circle is 55 units wide).
 */
/** Where the demonstration pats the paper at the lap level: two rows of four. */
export const PAT_SPOTS = [0.12, 0.37, 0.63, 0.88].flatMap((x) => [
  { x, y: 0.25 },
  { x, y: 0.8 },
]);
export const DEMO_SPOTS = [
  { x: 0.15, y: 0.25 },
  { x: 0.5, y: 0.2 },
  { x: 0.85, y: 0.25 },
  { x: 0.3, y: 0.8 },
  { x: 0.7, y: 0.8 },
] as const;
const DEMO_COLORS: ColorName[] = ['red', 'yellow', 'blue', 'pink', 'orange'];
/** Butterfly paper's demonstration: three presses on the left half and one on the fold, each far from the others' mirrors. */
export const MIRROR_SPOTS = [
  { x: 0.2, y: 0.3 },
  { x: 0.5, y: 0.15 },
  { x: 0.3, y: 0.75 },
  { x: 0.05, y: 0.6 },
] as const;
/** Wrapping paper's demonstration: fills all four cells of the 2 by 2 tile in order. */
export const TILE_SPOTS: readonly { col: number; row: number }[] = [
  { col: 0, row: 0 },
  { col: 1, row: 0 },
  { col: 0, row: 1 },
  { col: 1, row: 1 },
];
/** On a level where stamps move, the first stamp is carried to the middle. */
const DEMO_MOVE = { stamp: 0, x: 0.5, y: 0.55 } as const;

/**
 * The next thing a capable child does to make a small picture at this level, from the sheet as it is: choose a stamp (and color,
 * where the level has colors) for each of five presses, turn the third and make the fourth big where a level has those buttons,
 * carry the first to the middle where stamps move, then press the green arrow. Nothing here is a right or wrong answer.
 */
export function stampDemo(plan: StampPlan, st: StampState): StampMove {
  const n = st.stamps.length;
  if (plan.pat) return n < plan.pat.count ? { do: 'stamp', ...PAT_SPOTS[n] } : { do: 'finish' };
  if (plan.follow)
    return n < plan.follow.count && st.sparkle ? { do: 'stamp', ...st.sparkle } : { do: 'finish' };
  if (plan.pattern) {
    if (!st.slot) return { do: 'finish' };
    if (st.kind !== st.slot.kind) return { do: 'kind', kind: st.slot.kind };
    if (st.color !== st.slot.color) return { do: 'color', color: st.slot.color };
    return { do: 'stamp', ...st.slot.at };
  }
  if (plan.mirror) {
    // Each press prints one stamp on the left half or the fold, so the stamps there count the presses made.
    const pressed = st.stamps.filter((s) => s.x <= FOLD.x + 1e-9).length;
    if (pressed >= MIRROR_SPOTS.length) return { do: 'finish' };
    const kind = plan.kinds[pressed % plan.kinds.length];
    if (st.kind !== kind) return { do: 'kind', kind };
    if (plan.color && st.color !== DEMO_COLORS[pressed]) return { do: 'color', color: DEMO_COLORS[pressed] };
    return { do: 'stamp', ...MIRROR_SPOTS[pressed] };
  }
  if (plan.tile) {
    if (!st.tile) return { do: 'finish' };
    const filled = Math.floor(st.stamps.length / (TILE_COLS * TILE_ROWS));
    const kind = plan.kinds[filled % plan.kinds.length];
    if (st.kind !== kind) return { do: 'kind', kind };
    if (plan.color && st.color !== DEMO_COLORS[filled % DEMO_COLORS.length])
      return { do: 'color', color: DEMO_COLORS[filled % DEMO_COLORS.length] };
    return { do: 'stamp', ...st.tile.at };
  }
  if (plan.invite || plan.relate) {
    if (!st.invite) return { do: 'finish' };
    if (st.kind !== st.invite.kind) return { do: 'kind', kind: st.invite.kind };
    return { do: 'stamp', ...st.invite.at };
  }
  if (plan.ask && st.ask) {
    if (st.kind !== st.ask) return { do: 'kind', kind: st.ask };
    return { do: 'stamp', ...DEMO_SPOTS[n % DEMO_SPOTS.length] };
  }
  const last = st.stamps[n - 1];
  if (plan.transform && n === 3 && last.turns === 0) return { do: 'turn' };
  if (plan.transform && n === 4 && last.size === 1) return { do: 'grow' };
  if (n < DEMO_SPOTS.length) {
    const kind = plan.kinds[n % plan.kinds.length];
    if (st.kind !== kind) return { do: 'kind', kind };
    if (plan.color && st.color !== DEMO_COLORS[n]) return { do: 'color', color: DEMO_COLORS[n] };
    return { do: 'stamp', ...DEMO_SPOTS[n] };
  }
  if (plan.move && Math.abs(st.stamps[DEMO_MOVE.stamp].x - DEMO_MOVE.x) > 0.02)
    return { do: 'move', ...DEMO_MOVE };
  return { do: 'finish' };
}

// ---- Trace Prints (levels 8–9): fresh prints in mud. Every touch is creative play: 0 misses, 0 hints, nothing kept. ----

export type TraceMakerId = 'leaf' | 'duck' | 'paw' | 'boot';
export const TRACE_MAKERS: Record<
  TraceMakerId,
  { name: string; across: number; toes: number; sound?: AnimalSound }
> = {
  leaf: { name: 'A leaf', across: 170, toes: 0 },
  duck: { name: 'Duck foot', across: 150, toes: 3, sound: 'quack' },
  paw: { name: 'Cat paw', across: 150, toes: 4, sound: 'meow' },
  boot: { name: 'Rain boot', across: 120, toes: 0 },
};
export interface Pt {
  x: number;
  y: number;
}
/** A maker's shape, centred on its bounds: filled outlines and circles (the print's dent) and inner lines (veins, toe and pad gaps). */
export interface TraceShape {
  polys: Pt[][];
  circles: (Pt & { r: number })[];
  lines: Pt[][];
}

function centred(shape: TraceShape, across: number): TraceShape {
  const xs: number[] = [],
    ys: number[] = [];
  for (const p of shape.polys.flat()) {
    xs.push(p.x);
    ys.push(p.y);
  }
  for (const c of shape.circles) {
    xs.push(c.x - c.r, c.x + c.r);
    ys.push(c.y - c.r, c.y + c.r);
  }
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const k = across / (Math.max(...xs) - Math.min(...xs));
  const at = (p: Pt) => ({ x: (p.x - cx) * k, y: (p.y - cy) * k });
  return {
    polys: shape.polys.map((ps) => ps.map(at)),
    circles: shape.circles.map((c) => ({ ...at(c), r: c.r * k })),
    lines: shape.lines.map((ps) => ps.map(at)),
  };
}
const SHAPES: Record<TraceMakerId, TraceShape> = {
  // Fossil Dig's invented five-lobed leaf: a midrib to the top lobe and a vein to each of the other four.
  leaf: centred(
    {
      polys: [leafOutline('star')],
      circles: [],
      lines: [-90, -18, 54, 126, 198].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return [
          { x: 0, y: 15 },
          { x: Math.cos(a) * 128 * 0.85, y: 15 + Math.sin(a) * 128 * 0.85 },
        ];
      }),
    },
    TRACE_MAKERS.leaf.across,
  ),
  // Three long webbed toes, taller than wide.
  duck: centred(
    {
      polys: [
        [
          { x: -14, y: 75 },
          { x: -75, y: -52 },
          { x: -62, y: -64 },
          { x: -32, y: -40 },
          { x: -11, y: -85 },
          { x: 11, y: -85 },
          { x: 32, y: -40 },
          { x: 62, y: -64 },
          { x: 75, y: -52 },
          { x: 14, y: 75 },
        ],
      ],
      circles: [],
      lines: [
        [
          { x: 0, y: 58 },
          { x: -64, y: -50 },
        ],
        [
          { x: 0, y: 58 },
          { x: 0, y: -74 },
        ],
        [
          { x: 0, y: 58 },
          { x: 64, y: -50 },
        ],
      ],
    },
    TRACE_MAKERS.duck.across,
  ),
  // One round pad and four round toes, wider than tall.
  paw: centred(
    {
      polys: [],
      circles: [
        { x: 0, y: 25, r: 38 },
        { x: -58, y: -22, r: 17 },
        { x: -22, y: -50, r: 17 },
        { x: 22, y: -50, r: 17 },
        { x: 58, y: -22, r: 17 },
      ],
      lines: [],
    },
    TRACE_MAKERS.paw.across,
  ),
  // A rain boot's sole (level 17): wide at the toe, a narrow waist, a separate rounded heel and four tread lines across the sole.
  boot: centred(
    {
      polys: [
        [
          ...Array.from({ length: 9 }, (_, i) => {
            const a = Math.PI + (i * Math.PI) / 8;
            return { x: Math.round(Math.cos(a) * 60), y: Math.round(-45 + Math.sin(a) * 55) };
          }),
          { x: 52, y: 0 },
          { x: 40, y: 30 },
          { x: -40, y: 30 },
          { x: -52, y: 0 },
        ],
        [
          { x: -42, y: 45 },
          { x: 42, y: 45 },
          { x: 42, y: 75 },
          ...Array.from({ length: 7 }, (_, i) => {
            const a = ((i + 1) * Math.PI) / 8;
            return { x: Math.round(Math.cos(a) * 42), y: Math.round(75 + Math.sin(a) * 25) };
          }),
          { x: -42, y: 75 },
        ],
      ],
      circles: [],
      lines: [
        [
          { x: -38, y: -72 },
          { x: 38, y: -72 },
        ],
        [
          { x: -44, y: -42 },
          { x: 44, y: -42 },
        ],
        [
          { x: -40, y: -12 },
          { x: 40, y: -12 },
        ],
        [
          { x: -32, y: 15 },
          { x: 32, y: 15 },
        ],
      ],
    },
    TRACE_MAKERS.boot.across,
  ),
};
export const traceShape = (id: TraceMakerId) => SHAPES[id];
/** The shape's width and height (before any tilt). */
export function traceBounds(id: TraceMakerId) {
  const s = SHAPES[id],
    xs: number[] = [],
    ys: number[] = [];
  for (const p of s.polys.flat()) {
    xs.push(p.x);
    ys.push(p.y);
  }
  for (const c of s.circles) {
    xs.push(c.x - c.r, c.x + c.r);
    ys.push(c.y - c.r, c.y + c.r);
  }
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}
/** The farthest any part of the shape reaches from its centre, so a print at any tilt stays inside this radius. */
export function traceReach(id: TraceMakerId) {
  const s = SHAPES[id];
  return Math.max(
    ...s.polys.flat().map((p) => Math.hypot(p.x, p.y)),
    ...s.circles.map((c) => Math.hypot(c.x, c.y) + c.r),
  );
}
/** How far a print's centre keeps from the mud's edge: at least half its width and 5 more, and never less than its reach, so the whole print stays on the mud. */
export const traceMargin = (id: TraceMakerId) =>
  Math.ceil(Math.max(TRACE_MAKERS[id].across / 2, traceReach(id))) + 5;
/** The seeded tilt of one leaf press, in degrees (the leaf and its print share it). */
export const TILTS = [-20, -10, 0, 10, 20] as const;
export const traceTilt = (rng: Rng) => rng.pick(TILTS);

/** One round's prints, in order, and whether the pair moment has been said. */
export interface TraceRound {
  prints: TraceMakerId[];
  paired: boolean;
  done: boolean;
}
export const traceRound = (): TraceRound => ({ prints: [], paired: false, done: false });
/**
 * Press one print. `pair` is true on the one press of a round that first makes every one of the plan's makers present (never at
 * level 8, which has one); undoing a print never makes it fire again. `finish` is true on the press that reaches the plan's count.
 */
export function tracePress(plan: NonNullable<StampPlan['trace']>, round: TraceRound, maker: TraceMakerId) {
  if (round.done) return { pair: false, finish: false };
  round.prints.push(maker);
  const pair = plan.makers.length > 1 && !round.paired && plan.makers.every((m) => round.prints.includes(m));
  if (pair) round.paired = true;
  const finish = round.prints.length >= plan.count;
  if (finish) round.done = true;
  return { pair, finish };
}
/** The back arrow smooths away the latest print. */
export const traceUndo = (round: TraceRound) => {
  if (!round.done) round.prints.pop();
};

export type TraceMove =
  { do: 'choose'; maker: TraceMakerId } | { do: 'press'; x: number; y: number } | { do: 'finish' };
/**
 * The ghost finger: level 8 pats `PAT_SPOTS` in order until the round ends itself; level 9 presses three duck prints, chooses the
 * paw, presses two paw prints, then taps the green arrow, so it shows choosing, both marks and the optional finish.
 */
export function traceDemo(
  plan: NonNullable<StampPlan['trace']>,
  st: { prints: readonly TraceMakerId[]; chosen: TraceMakerId },
): TraceMove {
  const n = st.prints.length;
  if (plan.makers.length === 1)
    return n < plan.count ? { do: 'press', ...PAT_SPOTS[n % PAT_SPOTS.length] } : { do: 'finish' };
  if (n >= 5) return { do: 'finish' };
  const want = n < 3 ? plan.makers[0] : plan.makers[1];
  return st.chosen !== want ? { do: 'choose', maker: want } : { do: 'press', ...DEMO_SPOTS[n] };
}

// ---- Which foot made this print? (level 17): a waiting print and three makers; a checked answer, counted per print. ----

/** Half the distance between the waiting print's centre and the compare spot's. */
export const WHOSE_GAP = 100;
/** The three maker buttons' centres along the bottom (120 across, 135 apart, so 15 between them even on a 768-wide view). */
export const whoseButtonXs = (n: number, viewW: number) => spread(n, 180, viewW - 180, 135);
/**
 * The round's answers: a seeded pick from every sequence of `prints` makers in which each maker is the answer at least once and
 * no answer comes twice in a row (18 sequences for three makers and four prints).
 */
export function whoseSequences(makers: readonly TraceMakerId[], prints: number): TraceMakerId[][] {
  let seqs: TraceMakerId[][] = [[]];
  for (let i = 0; i < prints; i++)
    seqs = seqs.flatMap((s) => makers.filter((m) => m !== s[s.length - 1]).map((m) => [...s, m]));
  return seqs.filter((s) => makers.every((m) => s.includes(m)));
}
export const whoseRound = (rng: Rng, makers: readonly TraceMakerId[], prints: number): TraceMakerId[] =>
  rng.pick(whoseSequences(makers, prints));
export interface WhoseState {
  answers: readonly TraceMakerId[];
  /** The waiting print's index. */
  at: number;
  /** The wrong maker whose print shows beside the waiting one, if any. */
  showing: TraceMakerId | null;
  tally: RequestTally;
  done: boolean;
}
export const whoseState = (answers: readonly TraceMakerId[]): WhoseState => ({
  answers,
  at: 0,
  showing: null,
  tally: newRequestTally(),
  done: false,
});
export interface WhoseResult {
  /** `again` is a free tap on the wrong maker whose print still shows; `none` is a tap after the round ended. */
  result: 'match' | 'miss' | 'again' | 'none';
  /** The second miss on this print: glow the right maker and count one hint. */
  hint: boolean;
  finish: boolean;
}
/** She taps one maker. A miss counts once per new wrong choice; the second miss on one print brings its one hint. */
export function whosePick(st: WhoseState, maker: TraceMakerId): WhoseResult {
  if (st.done) return { result: 'none', hint: false, finish: false };
  if (maker === st.showing) return { result: 'again', hint: false, finish: false };
  if (maker === st.answers[st.at]) {
    st.at++;
    st.showing = null;
    nextRequest(st.tally);
    st.done = st.at >= st.answers.length;
    return { result: 'match', hint: false, finish: st.done };
  }
  st.showing = maker;
  const hint = missOnRequest(st.tally, ASK_HINT_AFTER);
  if (hint) hinted(st.tally);
  return { result: 'miss', hint, finish: false };
}
/** The ghost finger: the right maker for each print, except one wrong maker first on the round's first print. */
export function whoseDemo(st: WhoseState, makers: readonly TraceMakerId[]): TraceMakerId | null {
  if (st.done) return null;
  const want = st.answers[st.at];
  if (st.at === 0 && st.tally.roundMisses === 0) return makers.find((m) => m !== want)!;
  return want;
}

/** Guided first play's hand (`showMove`): always the right maker for the waiting print, never the demo's wrong first try. */
export function whoseShow(st: WhoseState): TraceMakerId | null {
  return st.done ? null : st.answers[st.at];
}

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 10, order: [7, 8, 1, 10, 2] },
  toddler: { min: 2, max: 11, order: [9, 10, 2, 11, 3] },
  // Where does it go? (12) closes the preschool 3–7, pre-K 4–9 and school 5–11 windows decided 2026-10-23 (old numbering).
  // Next to, between, above (13) starts at pre-K: a three-year-old's "between" is a person check.
  // Which foot made this print? (17) comes second: her first round is still a picture, never a test (preschool only).
  preschool: { min: 3, max: 17, order: [3, 17, 4, 5, 6, 12] },
  // Make a pattern (14) follows them from pre-K up.
  prek: { min: 4, max: 14, order: [4, 5, 6, 12, 13, 14] },
  // Butterfly paper (15) and Wrapping paper (16) are school only: young children match mirrored pairs at chance (the deep dive's research row).
  school: { min: 5, max: 16, order: [5, 6, 12, 13, 14, 15, 16] },
};

/** A round button's touch radius (`RoundButton`: its 48 radius and 14 more). */
export const BUTTON_REACH = 62;
/** A set-row button's radius and touch reach (116 across >= 100). */
export const SET_RADIUS = 44;
export const SET_REACH = SET_RADIUS + 14;
/** A color disc's radius; its touch radius is 14 more, so each disc is a target 108 units across. */
export const COLOR_RADIUS = 40;
export const COLOR_REACH = COLOR_RADIUS + 14;

/** Stamp choice button radius: 48 up to four stamps; 40 sideways or 36 upright for a six-stamp set (still >= 100 across). */
export function choiceButtonRadius(choices: number, upright?: true) {
  if (choices <= 4) return 48;
  return upright ? 36 : COLOR_RADIUS;
}

/**
 * Where the seven color discs sit along the top, between Home and "?" (their column ends at x 115) and the green arrow
 * (its reach starts 139 from the right edge): one row where seven fit without touching, from the 1024-wide sideways view up,
 * at most 125 apart; otherwise (an upright phone) two rows, four above and three below, each disc 108 apart and below the
 * row above, so the second row still ends above the paper (y 230).
 */
export function colorSpots(w: number) {
  const left = 115 + COLOR_REACH;
  const right = w - 139 - COLOR_REACH;
  const n = STAMP_COLORS.length;
  const gap = 2 * COLOR_REACH;
  if ((right - left) / (n - 1) >= gap) {
    const step = Math.min(125, (right - left) / (n - 1));
    return STAMP_COLORS.map((_, i) => ({ x: left + i * step, y: 60 }));
  }
  const top = Math.ceil(n / 2);
  return STAMP_COLORS.map((_, i) =>
    i < top ? { x: left + i * gap, y: 58 } : { x: left + gap / 2 + (i - top) * gap, y: 58 + gap },
  );
}

/**
 * Where the paper and the buttons sit in a view. Sideways: the paper between the left column (Home, "?", Sets, Play, the pet)
 * and the right one (Finish, Bin, Turn, Grow, Undo), the colours above it and the stamps below. On the narrow upright area
 * (chunk 31) the paper runs from the left edge below Home and "?", Play, Sets and Undo join the right column, and the stamps
 * take the whole bottom row right of the guide; the colours start 45 further left, clear of Finish.
 */
export function stampLayout(
  v: { w: number; h: number; upright?: true },
  choices: number,
  transform: boolean,
  setsCount = SET_CHOICES.length,
) {
  const tall = v.upright === true;
  const paper = tall
    ? { x: 20, y: 230, w: v.w - 190, h: v.h - 230 - 180 }
    : { x: 180, y: 135, w: v.w - 350, h: v.h - 290 };
  const col = v.w - 77;
  const choiceRadius = choiceButtonRadius(choices, v.upright);
  const choiceReach = choiceRadius + 14;
  const choiceXs =
    tall && choices > 4
      ? (() => {
          const left = 165 + choiceReach;
          const right = v.w - choiceReach;
          const step = (right - left) / Math.max(1, choices - 1);
          return Array.from({ length: choices }, (_, i) => left + i * step);
        })()
      : tall
        ? spread(choices, 165, v.w - 20, 135)
        : spread(choices, 185, v.w - 180, 135);
  const sets = tall ? { x: col, y: 340 } : { x: 88, y: 274 };
  const setStep = SET_REACH * 2 + 4;
  const setRow = tall
    ? Array.from({ length: setsCount }, (_, i) => {
        const cols = Math.min(3, setsCount);
        const colIdx = i % cols;
        const rowIdx = Math.floor(i / cols);
        const right = col - BUTTON_REACH - 8 - SET_REACH;
        return { x: right - (cols - 1 - colIdx) * setStep, y: sets.y + rowIdx * setStep };
      })
    : Array.from({ length: setsCount }, (_, i) => {
        // One row while it clears the right-hand buttons; a long row wraps onto a second one below.
        const perRow = Math.max(1, Math.floor((col - BUTTON_REACH - SET_REACH - 225) / setStep) + 1);
        return { x: 225 + (i % perRow) * setStep, y: sets.y + Math.floor(i / perRow) * setStep };
      });
  return {
    paper,
    choiceRadius,
    choices: choiceXs.map((x) => ({ x, y: v.h - 77 })),
    colors: colorSpots(v.w),
    finish: { x: col, y: 65 },
    undo: { x: col, y: tall ? v.h - 237 : v.h - 77 },
    bin: { x: col, y: v.h / 2 - (transform ? 130 : 0) },
    turn: { x: col, y: v.h / 2 },
    grow: { x: col, y: v.h / 2 + 130 },
    // Sideways: left of the paper, between the hold-to-open help (y 160) and the pet.
    play: tall ? { x: col, y: 200 } : { x: 88, y: v.h / 2 + 20 },
    sets,
    setRow,
  };
}
