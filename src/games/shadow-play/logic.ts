import type { BandLevels } from '../../progress/difficulty';

/**
 * Shadow Play's light model and rules (docs/definitions/shadow-play.md). A point lamp, three flat cut-outs on rails and
 * a screen 12 marks away: a cut-out at mark d casts a shadow 12 ÷ d times its size. Everything here is exact and
 * Pixi-free; the pools are never stored, a board is sampled by rejection and the tests re-derive the pool counts.
 */
export const LEVELS: BandLevels = {
  // Level 10 (shadow pictures, lit and face-on) plays after 7, the top of the school rung.
  school: { min: 6, max: 10, order: [6, 7, 10] },
  // Level 8 (lamps that take turns) plays between 4 and 5: two lamps one at a time before both together.
  // Level 9 (shadow pictures) plays between 3 and 4: level 3's marks and turns, no swap.
  grownup: { min: 1, max: 9, order: [1, 2, 3, 9, 4, 8, 5] },
};

/**
 * The school levels play an earlier level's rules with the lamp lit (shadow-play-school.md): 6 is level 1's pool, 7 is
 * level 2's, face-on only. Every rule that reads a level number reads it through here.
 */
export const rulesOf = (level: number) =>
  level === 6 ? 1 : level === 7 || level === 10 ? 2 : level === 8 ? 5 : level === 9 ? 3 : level;
/**
 * Level 9 plays level 3's rules on a picture's own three pieces (shadow-play-pictures.md); level 10 plays level 2's
 * rules on them, lit and face-on (shadow-play-school-pictures.md).
 */
export const picturesAt = (level: number) => level === 9 || level === 10;
/** Level 8 plays level 5's rules, but its two lamps light one at a time (shadow-play-switching-lamps.md). */
export const takingTurnsAt = (level: number) => level === 8;
/** The lamp stays lit, so the shadow follows every slide and a board finishes by itself: levels 1, 6, 7 and 10. */
export const litAt = (level: number) => level === 1 || steppingAt(level);
/** The school levels: a tap on the handle steps it one mark nearer the lamp. */
export function steppingAt(level: number) {
  return level === 6 || level === 7 || level === 10;
}

const descriptions = [
  'Near and far: the lamp is lit; slide three cut-outs along their rails until the shadow fills the outline',
  'Lamp out: work out each cut-out’s mark from the grid, then light the lamp to check',
  'Turn it: use the height to find the mark and turn a cut-out to make its shadow half as wide',
  'Which goes where?: swap cut-outs between rails, then set their marks and turns to fill the outline',
  'A second lamp: two lamps make two shadows; set the marks and turns so the dark and pale shadow fills the outline',
  'Near and far (school): the lamp is lit; slide three cut-outs until their shadows fill a skyline with gaps',
  'Joined skyline (school): the lamp is lit; slide the cut-outs until the shadow fills a skyline whose parts touch',
  'Lamps that take turns: two lamps light one at a time, so each cut-out’s shadow hops; set the marks and turns so each lamp’s shadow fills its outline',
  'Shadow pictures: set each piece’s mark and turn until the shadow fills a picture of an animal or a boat, then watch it come alive',
  'Shadow pictures (school): the lamp is lit; slide each piece until the shadow fills a picture of an animal or a boat, then watch it come alive',
];

export const describeLevel = (level: number) => descriptions[level - 1] ?? descriptions[0];

export const SHAPES = ['block', 'tent', 'dome'] as const;
/** The skyline shapes, plus level 9's one-sided picture pieces: a ramp rises to its right edge, a slope falls to it. */
export type Shape = (typeof SHAPES)[number] | 'ramp' | 'slope';

export interface Cutout {
  shape: Shape;
  /** Squares wide and tall: 1 or 2. */
  w: number;
  h: number;
}

/** The twelve cut-outs: each shape 1 or 2 squares wide and 1 or 2 tall. */
export const CUTOUTS: readonly Cutout[] = SHAPES.flatMap((shape) =>
  [1, 2].flatMap((w) => [1, 2].map((h) => ({ shape, w, h }))),
);

/** Where a cut-out can stand on its rail, in marks from the lamp. */
export const MARKS = [2, 3, 4, 6] as const;
export type Mark = (typeof MARKS)[number];
/** The screen's distance from the lamp, in marks. */
export const SCREEN_AT = 12;
/** The screen's grid, in squares, and each rail's spot on its bottom line. */
export const GRID_W = 24;
export const GRID_H = 12;
export const SPOTS = [6, 12, 18] as const;
export const RAILS = ['left', 'middle', 'right'] as const;
export type RailName = (typeof RAILS)[number];

/** How many times its size a cut-out's shadow is at a distance from the lamp (any distance, so a slide can show it). */
export const scaleAt = (distance: number) => SCREEN_AT / distance;

/**
 * Level 5's two lamps stand one square to each side of the single lamp's place (shadow-play-second-lamp.md). A lamp on
 * one side moves a shadow 12 ÷ d − 1 squares to the other side, a whole number at every mark.
 */
export const lampShift = (distance: number) => SCREEN_AT / distance - 1;
/** The lamps lit at a level, by side: −1 left, 1 right, 0 the single lamp in the middle. */
export const lampsAt = (level: number): readonly number[] => (rulesOf(level) === 5 ? [-1, 1] : [0]);
/** How far one part's two shadows sit apart, centre to centre, under two lamps: 10, 6, 4 and 2 squares. */
export const hopAt = (distance: number) => 2 * lampShift(distance);

/** One rail's cut-out, where it stands and whether it is turned on its stick (60° to the screen: half as wide). */
export interface Placed {
  cutout: Cutout;
  mark: number;
  turned: boolean;
}
/** One `Placed` per rail, left to right. */
export type Arrangement = readonly Placed[];

/** A shadow part's size in squares. */
export function part({ cutout, mark, turned }: Placed) {
  const k = scaleAt(mark);
  return { shape: cutout.shape, w: (cutout.w * k) / (turned ? 2 : 1), h: cutout.h * k };
}

/** Where a part's shadow is centred, in squares from the screen's left edge, for the lamp on `side`. */
export const partCentre = (placed: Placed, rail: number, side = 0) =>
  SPOTS[rail] - side * lampShift(placed.mark);

/** A part's height at `x` squares from the screen's left edge, from the lamp on `side` (0: the single lamp). */
export function partHeight(placed: Placed, rail: number, x: number, side = 0): number {
  const { shape, w, h } = part(placed);
  const s = (x - partCentre(placed, rail, side)) / (w / 2);
  const t = Math.abs(s);
  if (t >= 1) return 0;
  if (shape === 'ramp') return (h * (1 + s)) / 2;
  if (shape === 'slope') return (h * (1 - s)) / 2;
  return shape === 'block' ? h : shape === 'tent' ? h * (1 - t) : h * Math.sqrt(1 - t * t);
}

/** The whole shadow's height at `x` from the lamp on `side`: the tallest part there. */
export const shadowHeight = (arr: Arrangement, x: number, side = 0) =>
  Math.max(...arr.map((placed, rail) => partHeight(placed, rail, x, side)));

/** The columns two shadows are compared at: the middle of each quarter-square along the bottom line. */
export const COLUMNS = GRID_W * 4;
const round4 = (n: number) => Math.round(n * 1e4) / 1e4;

const partCache = new Map<string, Float64Array>();
function partProfile(placed: Placed, rail: number, side = 0): Float64Array {
  const { cutout, mark, turned } = placed;
  const key = `${rail}${cutout.shape}${cutout.w}${cutout.h}@${mark}${turned ? 't' : ''}~${side}`;
  let out = partCache.get(key);
  if (!out) {
    out = new Float64Array(COLUMNS);
    for (let i = 0; i < COLUMNS; i++) out[i] = round4(partHeight(placed, rail, (i + 0.5) / 4, side));
    partCache.set(key, out);
  }
  return out;
}

/** The shadow from the lamp on `side` as the rules compare it: its height at each column, to four decimal places. */
export function profile(arr: Arrangement, side = 0): Float64Array {
  const parts = arr.map((p, rail) => partProfile(p, rail, side));
  const out = new Float64Array(COLUMNS);
  for (let i = 0; i < COLUMNS; i++) for (const p of parts) if (p[i] > out[i]) out[i] = p[i];
  return out;
}

/** Two shadows are the same when every lamp's shadow covers the same region of the screen. */
export function sameShadow(a: Arrangement, b: Arrangement, level = 1): boolean {
  return lampsAt(level).every((side) => {
    const pa = profile(a, side);
    const pb = profile(b, side);
    for (let i = 0; i < COLUMNS; i++) if (pa[i] !== pb[i]) return false;
    return true;
  });
}

/** Level 5's pool keeps both lamps' shadows wholly on the screen. */
export const onScreen = (arr: Arrangement, level: number) =>
  arr.every((placed, rail) => {
    const { w } = part(placed);
    return lampsAt(level).every((side) => {
      const centre = partCentre(placed, rail, side);
      return centre - w / 2 >= 0 && centre + w / 2 <= GRID_W;
    });
  });

/** Filter: every part's width and height is a whole number of squares, so every edge sits on a grid line. */
export const wholeSquares = (arr: Arrangement) =>
  arr.every((placed) => {
    const { w, h } = part(placed);
    return Number.isInteger(w) && Number.isInteger(h);
  });

const pairWidths = (arr: Arrangement) => [0, 1].map((i) => part(arr[i]).w + part(arr[i + 1]).w);
/** Neither neighbouring pair of parts touches. */
export const apart = (arr: Arrangement) => pairWidths(arr).every((sum) => sum < SCREEN_AT);
/** Both neighbouring pairs touch or overlap. */
export const joined = (arr: Arrangement) => pairWidths(arr).every((sum) => sum >= SCREEN_AT);

const turns = (level: number) => (rulesOf(level) >= 3 ? [false, true] : [false]);

function settingsFor(level: number, cutout: Cutout): Placed[] {
  return MARKS.flatMap((mark) => turns(level).map((turned) => ({ cutout, mark, turned })));
}

const railOrders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

function cutoutOrders(level: number, cutouts: readonly Cutout[]) {
  return rulesOf(level) === 4 ? railOrders.map((order) => order.map((i) => cutouts[i])) : [cutouts];
}

/** Every setting of the board's cut-outs available at this level, including all six orders at level 4. */
export function* openArrangements(cutouts: readonly Cutout[], level = 2): Generator<Arrangement> {
  for (const [a, b, c] of cutoutOrders(level, cutouts))
    for (const left of settingsFor(level, a))
      for (const middle of settingsFor(level, b))
        for (const right of settingsFor(level, c)) yield [left, middle, right];
}

/**
 * A part can only contribute to this outline if it stays inside it under every lamp. Record where it fills each lamp's
 * outline to the edge, one run of `COLUMNS` bits per lamp.
 */
function coverage(targets: Float64Array[], parts: Float64Array[]): Uint32Array | null {
  const mask = new Uint32Array((COLUMNS / 32) * targets.length);
  for (let lamp = 0; lamp < targets.length; lamp++) {
    const target = targets[lamp];
    const part = parts[lamp];
    for (let i = 0; i < COLUMNS; i++) {
      if (part[i] > target[i]) return null;
      const bit = lamp * COLUMNS + i;
      if (part[i] === target[i]) mask[bit >>> 5] |= 1 << (bit & 31);
    }
  }
  return mask;
}

/** Only one combination of legal settings can both stay inside and fill the entire outline. */
export function oneAnswer(solution: Arrangement, level = 2): boolean {
  const sides = lampsAt(level);
  const targets = sides.map((side) => profile(solution, side));
  const cutouts = solution.map((p) => p.cutout);
  const masks = SPOTS.map(
    (_, rail) =>
      new Map(
        [...new Set(cutouts)].map((cutout) => [
          cutout,
          settingsFor(level, cutout)
            .map((p) =>
              coverage(
                targets,
                sides.map((side) => partProfile(p, rail, side)),
              ),
            )
            .filter((mask) => mask !== null),
        ]),
      ),
  );
  let answers = 0;
  for (const [a, b, c] of cutoutOrders(level, cutouts))
    for (const left of masks[0].get(a)!)
      for (const middle of masks[1].get(b)!)
        for (const right of masks[2].get(c)!)
          if (left.every((bits, i) => (bits | middle[i] | right[i]) === -1) && ++answers > 1) return false;
  return answers === 1;
}

function differentCutoutsWithSharedShape(cutouts: readonly Cutout[]) {
  return new Set(cutouts).size === 3 && new Set(cutouts.map((c) => c.shape)).size < 3;
}

/** Pool geometry and allowed cut-outs, before checking the uniqueness of the shadow. */
export function poolCandidate(at: number, solution: Arrangement): boolean {
  const level = rulesOf(at);
  const turned = solution.some((p) => p.turned);
  if ((level < 3 && turned) || ((level === 3 || level === 5) && !turned) || !wholeSquares(solution))
    return false;
  if (level === 5 && !onScreen(solution, level)) return false;
  if (level === 1) return apart(solution);
  if (level === 4 && !differentCutoutsWithSharedShape(solution.map((p) => p.cutout))) return false;
  return joined(solution);
}

export const inPool = (level: number, solution: Arrangement) =>
  poolCandidate(level, solution) && oneAnswer(solution, level);

/** Every arrangement the filters consider, ordered by cut-out and rail. */
export function* candidateArrangements(level: number): Generator<Arrangement> {
  const settings = CUTOUTS.flatMap((cutout) => settingsFor(level, cutout));
  for (const a of settings)
    for (const b of settings)
      for (const c of settings) {
        const arr = [a, b, c];
        if (poolCandidate(level, arr)) yield arr;
      }
}

export function* faceOnArrangements(): Generator<Arrangement> {
  for (const a of CUTOUTS)
    for (const b of CUTOUTS) for (const c of CUTOUTS) yield* openArrangements([a, b, c]);
}

export interface Board {
  level: number;
  /** The arrangement whose shadow is the outline. */
  solution: Arrangement;
  /** Where the cut-outs stand when the board opens: each at a mark that is not its solution's. */
  start: Arrangement;
  /** Level 9: the picture the three pieces make. */
  picture?: PictureName;
}

interface Picker {
  int(min: number, max: number): number;
}

const sizeCode = ({ shape, w, h }: Cutout) => `${shape}${w}${h}`;

/** The cut-outs, marks and turns identify a board or a submitted arrangement. */
export const boardKey = (arr: Arrangement) =>
  arr.map(({ cutout, mark, turned }) => `${sizeCode(cutout)}@${mark}${turned ? 't' : ''}`).join(' ');

/** Each cut-out starts face-on and away from its own solution mark; level 4 also changes the order. */
export function startFor(solution: Arrangement, rng: Picker, level = 2): Arrangement {
  const start = solution.map((p) => {
    const others = MARKS.filter((mark) => mark !== p.mark);
    return { ...p, turned: false, mark: others[rng.int(0, others.length - 1)] };
  });
  if (rulesOf(level) !== 4) return start;
  return railOrders[rng.int(1, railOrders.length - 1)].map((i) => start[i]);
}

/** A board sampled evenly from the level's pool (by rejection), never the one named by `avoid`. */
export function boardFor(level: number, rng: Picker, avoid?: string): Board {
  if (picturesAt(level)) return pictureBoardFor(level, rng, avoid ? pictureOfKey(avoid) : undefined);
  for (;;) {
    const solution: Placed[] = RAILS.map(() => ({
      cutout: CUTOUTS[rng.int(0, CUTOUTS.length - 1)],
      mark: MARKS[rng.int(0, MARKS.length - 1)],
      turned: rulesOf(level) >= 3 && rng.int(0, 1) === 1,
    }));
    if (boardKey(solution) === avoid || !inPool(level, solution)) continue;
    return { level, solution, start: startFor(solution, rng, level) };
  }
}

const cut = (shape: Shape, w: number, h: number) =>
  CUTOUTS.find((c) => c.shape === shape && c.w === w && c.h === h) as Cutout;
const board = (level: number, rows: [Cutout, Mark, Mark, boolean?][], swapStart = false): Board => ({
  level,
  solution: rows.map(([cutout, mark, , turned = false]) => ({ cutout, mark, turned })),
  start: (swapStart ? [rows[1], rows[0], rows[2]] : rows).map(([cutout, , mark]) => ({
    cutout,
    mark,
    turned: false,
  })),
});

/**
 * The how-to card's boards. Level 1: only the tent is out of place, and sliding it from mark 6 to mark 3 doubles its
 * shadow. Level 2: a dome 2 wide and 1 tall, a tent and a block 2 by 2, whose outline parts are 4, 6 and 6 tall.
 */
export function demoBoard(at: number): Board {
  if (picturesAt(at)) return pictureDemoBoard(at);
  const level = rulesOf(at);
  if (level === 3) {
    return board(3, [
      [cut('block', 2, 1), 3, 3, true],
      [cut('tent', 2, 2), 2, 2],
      [cut('dome', 2, 2), 4, 4],
    ]);
  }
  if (level === 5) {
    // Level 8 shows level 5's board with its own level, so the card's hints read the hop.
    return board(at === 8 ? 8 : 5, [
      [cut('block', 2, 1), 3, 3, true],
      [cut('tent', 2, 2), 3, 6],
      [cut('dome', 2, 2), 4, 4],
    ]);
  }
  if (level === 4) {
    return board(
      4,
      [
        [cut('dome', 2, 1), 3, 3, true],
        [cut('dome', 2, 2), 2, 2],
        [cut('block', 2, 2), 4, 4],
      ],
      true,
    );
  }
  return level === 1
    ? board(1, [
        [cut('block', 1, 1), 4, 4],
        [cut('tent', 1, 2), 3, 6],
        [cut('dome', 1, 1), 6, 6],
      ])
    : board(2, [
        [cut('dome', 2, 1), 3, 6],
        [cut('tent', 2, 2), 4, 2],
        [cut('block', 2, 2), 4, 6],
      ]);
}

/** Boards a round: the lit levels (1, 6, 7 and 10) play two, the dark levels one. */
export const boardsPerRound = (level: number) => (litAt(level) ? 2 : 1);

/** An arrangement is accepted when its shadow is the outline, whichever arrangement made it. */
export const accepted = (b: Board, arr: Arrangement) => sameShadow(b.solution, arr, b.level);

/** The arrangement with one rail's cut-out moved to a mark. Always allowed; nothing is refused. */
export const slide = (arr: Arrangement, rail: number, mark: Mark): Arrangement =>
  arr.map((p, i) => (i === rail ? { ...p, mark } : p));

/** Turn changes the width but leaves the cut-out and its mark in place. */
export const turnCutout = (arr: Arrangement, rail: number): Arrangement =>
  arr.map((p, i) => (i === rail ? { ...p, turned: !p.turned } : p));

/** Swap whole pieces, including their current marks and turns. */
export const swap = (arr: Arrangement, a: number, b: number): Arrangement =>
  arr.map((p, i) => (i === a ? arr[b] : i === b ? arr[a] : p));

/** The mark nearest a distance from the lamp. */
export const nearestMark = (distance: number): Mark =>
  MARKS.reduce((best, mark) => (Math.abs(mark - distance) < Math.abs(best - distance) ? mark : best));

/** One mark nearer the lamp, and from mark 2 back to mark 6: four taps reach any mark. */
export const stepNearer = (mark: number): Mark => {
  const i = MARKS.indexOf(mark as Mark);
  return i <= 0 ? MARKS[MARKS.length - 1] : MARKS[i - 1];
};

/**
 * Where a tap on a handle sends its cut-out. At the school levels any tap inside the handle steps it, even one over a
 * neighbouring mark; elsewhere it goes to the mark nearest the finger (the grown-up turn is decided before this).
 */
export const tappedMark = (level: number, current: number, distance: number): Mark =>
  steppingAt(level) ? stepNearer(current) : nearestMark(distance);

export type Fault = 'shape' | 'tall' | 'short' | 'wide' | 'narrow';

export interface Wrong {
  rail: number;
  fault: Fault;
  /** What stands on the rail, and the outline's part there. */
  placed: Placed;
  want: ReturnType<typeof part>;
}

/** The first rail from the left whose part differs from the outline's, and how. Null when every part is the outline's. */
export function firstWrong(b: Board, arr: Arrangement): Wrong | null {
  for (let rail = 0; rail < arr.length; rail++) {
    const got = part(arr[rail]);
    const want = part(b.solution[rail]);
    const fault: Fault | null =
      got.shape !== want.shape
        ? 'shape'
        : got.h !== want.h
          ? got.h > want.h
            ? 'tall'
            : 'short'
          : got.w !== want.w
            ? got.w > want.w
              ? 'wide'
              : 'narrow'
            : null;
    if (fault) return { rail, fault, placed: arr[rail], want };
  }
  return null;
}

/** Hints settle the rails from left to right, placing a cut-out before setting its mark and turn. */
export type Step =
  | { rail: number; kind: 'mark'; mark: Mark }
  | { rail: number; kind: 'turn' }
  | { rail: number; kind: 'swap'; from: number };

export function hintFor(b: Board, arr: Arrangement): Step | null {
  for (let rail = 0; rail < arr.length; rail++) {
    const got = arr[rail];
    const want = b.solution[rail];
    if (got.cutout !== want.cutout)
      return { rail, kind: 'swap', from: arr.findIndex((p) => p.cutout === want.cutout) };
    if (got.mark !== want.mark) return { rail, kind: 'mark', mark: want.mark as Mark };
    if (got.turned !== want.turned) return { rail, kind: 'turn' };
  }
  return null;
}

/** A hint extends the solved prefix. A swap carries the settings of both pieces to their new rails. */
export function follow(arr: Arrangement, step: Step): Arrangement {
  switch (step.kind) {
    case 'mark':
      return slide(arr, step.rail, step.mark);
    case 'turn':
      return turnCutout(arr, step.rail);
    case 'swap':
      return swap(arr, step.rail, step.from);
  }
}

export const valuesAt = (at: number) => {
  const level = rulesOf(at);
  return 3 * (level === 4 ? 3 : level >= 3 ? 2 : 1);
};

/** One miss per distinct wrong arrangement lit in a round: true the first time this one is lit. */
export function countsAsMiss(seen: Set<string>, boardAt: number, arr: Arrangement): boolean {
  const key = `${boardAt}:${boardKey(arr)}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

/** A cut-out's size line: `shadow.size.tent22`. */
export const sizeLine = (cutout: Cutout) => `shadow.size.${sizeCode(cutout)}`;
/** A miss line: the rail, the fault, the cut-out's shape and height, its mark and the outline's height there. */
export const missLine = ({ rail, fault, placed, want }: Wrong, level: number) =>
  rulesOf(level) >= 3
    ? `shadow.check.${RAILS[rail]}.${fault}`
    : `shadow.miss.${RAILS[rail]}.${fault}.${placed.cutout.shape}${placed.cutout.h}.${placed.mark}.${want.h}`;
/** A hint line: the rail, the step, the cut-out's shape and height, and the mark to slide to. */
export const hintLine = (b: Board, step: Step) => {
  const { cutout, mark, turned } = b.solution[step.rail];
  if (step.kind === 'swap') return `shadow.hint.swap.${RAILS[step.rail]}.${sizeCode(cutout)}`;
  if (step.kind === 'mark' && b.picture) return pictureHintLine(b.picture, step.rail, step.mark);
  if (step.kind === 'mark' && takingTurnsAt(b.level))
    return `shadowhop.mark.${RAILS[step.rail]}.${step.mark}`;
  if (step.kind === 'turn')
    return `shadow.hint.turn.${RAILS[step.rail]}.${cutout.w * scaleAt(mark)}.${turned ? 'in' : 'out'}`;
  return `shadow.hint.${RAILS[step.rail]}.mark.${cutout.shape}${cutout.h}.${step.mark}`;
};

/** The words of a size, a miss and a hint; `voice.ts` lists every one the pools can produce. */
export const sizeWords = ({ shape, w, h }: Cutout) => `A ${shape}, ${w} wide and ${h} tall.`;
export const missWords = (
  rail: RailName,
  fault: 'tall' | 'short',
  shape: Shape,
  h: number,
  mark: number,
  wantH: number,
) =>
  `The ${rail} shadow is too ${fault}. This ${shape} is ${h} tall at mark ${mark}, so its shadow is ${h * scaleAt(mark)} tall. The outline there is ${wantH} tall.`;
export const hintWords = (rail: RailName, shape: Shape, h: number, mark: Mark) => {
  const k = scaleAt(mark);
  return `The ${rail} outline is ${h * k} tall. This ${shape} is ${h} tall. ${h * k} is ${k} times ${h}, and 12 divided by ${k} is ${mark}. Slide it to mark ${mark}.`;
};
/** Level 8's mark hint reads the hop between the two lamps' outlines: mark = 24 ÷ (hop + 2). */
export const hopWords = (rail: RailName, mark: Mark) => {
  const hop = hopAt(mark);
  return `The ${rail} outline hops ${hop} squares between the lamps. ${hop} and 2 make ${hop + 2}, and 24 divided by ${hop + 2} is ${mark}. Slide it to mark ${mark}.`;
};

/** Level 9's pictures (shadow-play-pictures.md): each an authored set of three named pieces, one per rail. */
export const PICTURES = ['boat', 'duck', 'whale', 'snail', 'camel'] as const;
export type PictureName = (typeof PICTURES)[number];

export interface Piece {
  name: string;
  cutout: Cutout;
}

const piece = (name: string, shape: Shape, w: number, h: number): Piece => ({
  name,
  cutout: { shape, w, h },
});

/** Each picture's pieces, left rail to right, every one facing right. */
export const PICTURE_PIECES: Record<PictureName, readonly [Piece, Piece, Piece]> = {
  boat: [piece('stern', 'block', 2, 1), piece('sail', 'tent', 2, 2), piece('bow', 'slope', 2, 1)],
  duck: [piece('tail', 'slope', 2, 1), piece('body', 'dome', 2, 1), piece('head', 'dome', 1, 2)],
  whale: [piece('tail', 'slope', 2, 2), piece('body', 'dome', 2, 2), piece('head', 'slope', 2, 1)],
  snail: [piece('foot', 'ramp', 2, 1), piece('shell', 'dome', 2, 2), piece('head', 'block', 1, 2)],
  camel: [piece('back hump', 'dome', 2, 1), piece('front hump', 'dome', 2, 1), piece('neck', 'block', 1, 2)],
};

type Size = { w: number; h: number };
/** When the three parts' sizes on the screen read as the picture. */
const READS: Record<PictureName, (a: Size, b: Size, c: Size) => boolean> = {
  boat: (stern, sail, bow) => sail.h > stern.h && sail.h > bow.h && stern.h === bow.h,
  duck: (tail, body, head) => body.w >= tail.w && body.w > head.w && head.h > body.h && tail.h <= body.h,
  whale: (tail, body, head) => body.h > tail.h && body.h > head.h && body.w >= tail.w && body.w >= head.w,
  snail: (foot, shell, head) => shell.w >= foot.w && shell.w > head.w && shell.h > foot.h && head.h > foot.h,
  camel: (back, front, neck) => neck.h > back.h && neck.h > front.h,
};

/** The parts read as the picture: the table's condition on their widths and heights. */
export const readsAs = (picture: PictureName, arr: Arrangement) => {
  const [a, b, c] = arr.map(part);
  return READS[picture](a, b, c);
};

/** Columns (of `COLUMNS`) where a piece must be strictly the tallest part: 2 squares of the bottom line. */
export const SHOW_COLUMNS = 8;

/** Every piece shows: each is strictly the tallest part in at least 8 columns, so none hides behind another. */
export function everyPieceShows(arr: Arrangement): boolean {
  const parts = arr.map((p, rail) => partProfile(p, rail));
  return parts.every((mine, rail) => {
    let shown = 0;
    for (let i = 0; i < COLUMNS; i++)
      if (parts.every((other, j) => j === rail || mine[i] > other[i])) shown++;
    return shown >= SHOW_COLUMNS;
  });
}

/** A picture's pool, before the one-answer check: whole squares, joined, reads as the picture, every piece shows. */
export const pictureCandidate = (picture: PictureName, arr: Arrangement) =>
  wholeSquares(arr) && joined(arr) && readsAs(picture, arr) && everyPieceShows(arr);

export const inPicturePool = (picture: PictureName, arr: Arrangement) =>
  pictureCandidate(picture, arr) && oneAnswer(arr, 9);

/** All 512 arrangements of a picture's pieces: each at one of the 4 marks, face-on or turned. */
export function* pictureArrangements(picture: PictureName): Generator<Arrangement> {
  yield* openArrangements(
    PICTURE_PIECES[picture].map((p) => p.cutout),
    9,
  );
}

/** The picture a board key was dealt from (its pieces' sizes in rail order tell the pictures apart). */
export function pictureOfKey(key: string): PictureName | undefined {
  const codes = key.split(' ').map((k) => k.split('@')[0]);
  return PICTURES.find((name) => PICTURE_PIECES[name].every((p, i) => sizeCode(p.cutout) === codes[i]));
}

/**
 * Levels 9–10: a picture other than the last board's, then a board from its pool by rejection. Level 10 has no turns,
 * so it deals only the pool's face-on boards.
 */
function pictureBoardFor(level: number, rng: Picker, avoid?: PictureName): Board {
  const choices = PICTURES.filter((name) => name !== avoid);
  const picture = choices[rng.int(0, choices.length - 1)];
  const pieces = PICTURE_PIECES[picture];
  for (;;) {
    const solution: Placed[] = pieces.map(({ cutout }) => ({
      cutout,
      mark: MARKS[rng.int(0, MARKS.length - 1)],
      turned: rulesOf(level) >= 3 && rng.int(0, 1) === 1,
    }));
    if (!inPicturePool(picture, solution)) continue;
    return { level, solution, start: startFor(solution, rng, level), picture };
  }
}

/** Levels 9–10's how-to board: the boat face-on at mark 3, the sail starting at mark 6. */
export function pictureDemoBoard(level = 9): Board {
  const [stern, sail, bow] = PICTURE_PIECES.boat.map((p) => p.cutout);
  const solution = [stern, sail, bow].map((cutout) => ({ cutout, mark: 3, turned: false }));
  return { level, solution, start: slide(solution, 1, 6), picture: 'boat' };
}

/** A picture piece's name on a rail, e.g. `sail`. */
export const pieceName = (b: Board, rail: number) => (b.picture ? PICTURE_PIECES[b.picture][rail].name : '');
const pieceId = (name: string) => name.replace(' ', '');

/** Level 9's size line, said when a handle is first touched: `shadowpic.size.boat.sail`. */
export const pictureSizeLine = (picture: PictureName, rail: number) =>
  `shadowpic.size.${picture}.${pieceId(PICTURE_PIECES[picture][rail].name)}`;
/** Level 9's mark hint: `shadowpic.hint.boat.sail.3`. */
export const pictureHintLine = (picture: PictureName, rail: number, mark: Mark) =>
  `shadowpic.hint.${picture}.${pieceId(PICTURE_PIECES[picture][rail].name)}.${mark}`;

const SHAPE_WORDS: Record<Shape, string> = {
  block: 'a block',
  tent: 'a tent',
  dome: 'a dome',
  ramp: 'a ramp',
  slope: 'a slope',
};
export const pictureSizeWords = (picture: PictureName, rail: number) => {
  const { name, cutout } = PICTURE_PIECES[picture][rail];
  return `The ${picture}'s ${name}: ${SHAPE_WORDS[cutout.shape]}, ${cutout.w} wide and ${cutout.h} tall.`;
};
export const pictureHintWords = (picture: PictureName, rail: number, mark: Mark) => {
  const { name, cutout } = PICTURE_PIECES[picture][rail];
  const k = scaleAt(mark);
  const h = cutout.h;
  const edge = cutout.shape === 'ramp' || cutout.shape === 'slope' ? ' at its tall edge' : '';
  return `The ${name}'s outline is ${h * k} tall${edge}. The ${name} is ${h} tall. ${h * k} is ${k} times ${h}, and 12 divided by ${k} is ${mark}. Slide it to mark ${mark}.`;
};
