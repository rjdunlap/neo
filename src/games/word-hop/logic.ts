import { EVERYDAY_THREE } from '../../content/everyday-words';
import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Hop: a frog sits on a word platform (CAT) at the bottom of a climb, and a friend waits on a word platform at the top
 * (DOG). Floating between them are more word platforms. She plans a route by tapping platforms in order, each one changing
 * exactly one letter of the word before (CAT, COT, DOT, DOG), then taps Jump once per hop and the frog hops up the plan at
 * her own pace. Some valid hops lead to a platform that goes nowhere; the back arrow takes the plan, or a hop, back.
 * The third word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest
 * builds"): does she look ahead to see where a word change can take her?
 * The grown-up rung (levels 4–6) has branches that land in different places and more than one way to the friend, one of
 * them shorter; the round ends wherever she climbs, and the frog says how many hops the shortest way takes.
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 6 } };

/** Only reviewed everyday words go on a platform (checked in logic.test.ts). */
export const WORDS = EVERYDAY_THREE;

/** Three lanes across the climb. */
export const LANES = 3;

/** A word platform: how far up the climb it floats (0 is the start) and which lane. */
export interface Spot {
  word: string;
  step: number;
  lane: number;
}

/** One climb: spots[0] is where the frog starts, the last spot is the friend's (or, before the last part, the rest ledge). */
export interface Section {
  spots: Spot[];
}

/** A climb as written: the rows between start and goal, bottom first, one word or nothing per lane. */
interface Authored {
  start: string;
  goal: string;
  rows: (string | null)[][];
}

const section = ({ start, goal, rows }: Authored): Section => ({
  spots: [
    { word: start, step: 0, lane: 1 },
    ...rows.flatMap((row, i) => row.flatMap((word, lane) => (word ? [{ word, step: i + 1, lane }] : []))),
    { word: goal, step: rows.length + 1, lane: 1 },
  ],
});

/**
 * Two boards per level, so a replay is a fresh climb. Each has one shortest route and a side branch whose valid hops stop
 * where no new word is one letter away (checked in logic.test.ts).
 */
export const BOARDS: Record<number, { name: string; preview: boolean; boards: Authored[][] }> = {
  1: {
    name: 'One letter at a time, with the next hops shown',
    preview: true,
    boards: [
      [
        {
          start: 'CAT',
          goal: 'DOG',
          rows: [
            ['HAT', null, 'COT'],
            ['HAM', 'DOT', null],
          ],
        },
      ],
      [
        {
          start: 'SUN',
          goal: 'HUG',
          rows: [
            ['SUB', null, 'BUN'],
            ['CUB', 'BUG', null],
          ],
        },
      ],
    ],
  },
  2: {
    name: 'Look ahead: one way stops short',
    preview: false,
    boards: [
      [
        {
          start: 'CAT',
          goal: 'LOG',
          rows: [
            ['COT', null, 'MAT'],
            ['DOT', 'HAT', 'MAP'],
            ['DOG', null, 'MOP'],
          ],
        },
      ],
      [
        {
          start: 'SIT',
          goal: 'TOP',
          rows: [
            ['FIT', null, 'SIP'],
            ['FIG', null, 'HIP'],
            ['BIG', null, 'HOP'],
          ],
        },
      ],
    ],
  },
  3: {
    name: 'A long climb with a rest ledge',
    preview: false,
    boards: [
      [
        {
          start: 'CAT',
          goal: 'DOG',
          rows: [
            ['PAT', null, 'COT'],
            ['PIT', 'DOT', null],
          ],
        },
        {
          start: 'DOG',
          goal: 'HUG',
          rows: [
            ['LOG', null, 'DIG'],
            ['LEG', null, 'BIG'],
            [null, 'BUG', null],
          ],
        },
      ],
      [
        {
          start: 'SUN',
          goal: 'PIN',
          rows: [
            ['BUN', null, 'SUB'],
            ['BIN', null, 'TUB'],
          ],
        },
        {
          start: 'PIN',
          goal: 'HAT',
          rows: [
            ['PIG', null, 'PAN'],
            ['WIG', 'PAT', null],
          ],
        },
      ],
    ],
  },
  // The grown-up rung: every board has two or more ways to the friend, and the shortest is a single way (logic.test.ts).
  4: {
    name: 'Two ways up: one is shorter',
    preview: false,
    boards: [
      [
        {
          start: 'CAT',
          goal: 'PIG',
          rows: [
            ['PAT', null, 'CAN'],
            ['PIT', null, 'PAN'],
            [null, null, 'PIN'],
          ],
        },
      ],
      [
        {
          start: 'TIN',
          goal: 'POT',
          rows: [
            ['TAN', null, 'PIN'],
            ['PAN', null, 'PIT'],
            ['PAT', null, null],
          ],
        },
      ],
    ],
  },
  5: {
    name: 'A hop down can be the shortcut',
    preview: false,
    boards: [
      [
        {
          start: 'CAT',
          goal: 'DOG',
          rows: [
            ['BAT', 'DOT', 'HAT'],
            ['BAG', null, 'HOT'],
            ['BIG', 'DIG', null],
          ],
        },
      ],
      [
        {
          start: 'PIN',
          goal: 'TOP',
          rows: [
            ['PIT', 'TIP', null],
            ['POT', null, 'TIN'],
            ['HOT', 'HOP', null],
          ],
        },
      ],
    ],
  },
  6: {
    name: 'Two parts, a short way in each',
    preview: false,
    boards: [
      [
        {
          start: 'DOG',
          goal: 'HUT',
          rows: [
            ['DIG', null, 'DOT'],
            ['BIG', null, 'HOT'],
            ['BUG', 'HUG', null],
          ],
        },
        {
          start: 'HUT',
          goal: 'MAP',
          rows: [
            ['HAT', null, 'CUT'],
            ['MAT', null, 'CUP'],
            [null, null, 'CAP'],
          ],
        },
      ],
      [
        {
          start: 'BAT',
          goal: 'HOP',
          rows: [
            ['HAT', null, 'BAG'],
            ['HOT', null, 'TAG'],
            [null, 'TOP', 'TAP'],
          ],
        },
        {
          start: 'HOP',
          goal: 'TIN',
          rows: [
            ['HOT', null, 'TOP'],
            ['POT', null, 'TIP'],
            ['PIT', 'PIN', null],
          ],
        },
      ],
    ],
  },
};

export const describeLevel = (level: number) => BOARDS[level]?.name ?? BOARDS[1].name;

export interface Plan {
  level: number;
  /** Whether platforms one letter from the plan's end are shown (school's first level). */
  preview: boolean;
  sections: Section[];
}

/** A seeded round: one of the level's boards. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = BOARDS[level] ? level : 1;
  const { boards, preview } = BOARDS[lv];
  const pick = boards[Math.min(boards.length - 1, Math.floor(rng() * boards.length))];
  return { level: lv, preview, sections: pick.map(section) };
}

/** How many letters differ between two words of the same length. */
export function changes(a: string, b: string) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

/** Which letter changed from one word to the next (-1 unless exactly one did). */
export function changedAt(a: string, b: string) {
  if (changes(a, b) !== 1) return -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return i;
  return -1;
}

/** The spots one letter away from spot `i`. */
export function neighbours(s: Section, i: number) {
  return s.spots.flatMap((p, j) => (j !== i && changes(p.word, s.spots[i].word) === 1 ? [j] : []));
}

/** Hops from each spot to the section's goal (Infinity when it cannot get there), never stepping on an avoided spot. */
export function distances(s: Section, avoid: ReadonlySet<number> = new Set()): number[] {
  const goal = s.spots.length - 1;
  const d = s.spots.map(() => Infinity);
  d[goal] = 0;
  const queue = [goal];
  while (queue.length) {
    const i = queue.shift()!;
    for (const j of neighbours(s, i))
      if (d[j] === Infinity && !avoid.has(j)) {
        d[j] = d[i] + 1;
        queue.push(j);
      }
  }
  return d;
}

/** What a tap does next, for Help and the ghost finger. */
export type Move = { spot: number } | { back: true } | { jump: true };

export type TapOutcome =
  | { kind: 'none' }
  /** The plan's own end: the word is said again. */
  | { kind: 'here'; word: string }
  /** A planned platform (or the frog's own): the plan goes back to it. */
  | { kind: 'backto'; word: string }
  | { kind: 'atgoal' }
  | { kind: 'planned'; from: string; to: string; at: number; goal: boolean }
  /** Two or three letters change: a miss, and a glow when a hint is due. */
  | { kind: 'two'; from: string; to: string; n: number; glow: boolean };

export type JumpOutcome =
  | { kind: 'none' }
  | { kind: 'noplan' }
  | { kind: 'hop'; from: number; to: number; stuck: boolean }
  | { kind: 'ledge'; from: number; to: number }
  | { kind: 'home'; from: number; to: number };

export type BackOutcome =
  | { kind: 'none' }
  | { kind: 'nothing' }
  | { kind: 'unplan'; word: string }
  | { kind: 'hopback'; from: number; to: number; word: string };

/** The round's state, free of Pixi. Spots are indexes into the current section. */
export class HopRound implements Tally {
  /** Which part of the climb. */
  part = 0;
  /** The frog's spot. */
  frog = 0;
  /** Spots the frog came from in this part, for hopping back. */
  trail: number[] = [];
  /** The planned hops, in order, after the frog's spot. */
  route: number[] = [];
  misses = 0;
  hints = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next good plan or a step back. */
  glowing = false;
  /** Hops the frog has made, back hops apart: the grown-up rung compares them with the shortest way. */
  hops = 0;
  /** The fewest hops that climb every part. */
  readonly shortest: number;

  constructor(readonly plan: Plan) {
    this.shortest = plan.sections.reduce((n, s) => n + distances(s)[0], 0);
  }

  get section() {
    return this.plan.sections[this.part];
  }

  get lastPart() {
    return this.part === this.plan.sections.length - 1;
  }

  get goal() {
    return this.section.spots.length - 1;
  }

  wordOf(i: number) {
    return this.section.spots[i].word;
  }

  /** Where the plan ends now: its last planned spot, or the frog's. */
  get end() {
    return this.route.length ? this.route[this.route.length - 1] : this.frog;
  }

  /** Spots one letter from the plan's end, that a tap would plan (the first level shows them). */
  reachable(): number[] {
    if (this.done || this.end === this.goal) return [];
    return neighbours(this.section, this.end);
  }

  /** Tap a platform: plan it when it changes one letter of the plan's last word. */
  tap(i: number): TapOutcome {
    if (this.done || i < 0 || i >= this.section.spots.length) return { kind: 'none' };
    const word = this.wordOf(i);
    if (i === this.end) return { kind: 'here', word };
    const at = this.route.indexOf(i);
    if (i === this.frog || at >= 0) {
      this.route = this.route.slice(0, at + 1);
      this.glowing = false;
      return { kind: 'backto', word };
    }
    if (this.end === this.goal) return { kind: 'atgoal' };
    const from = this.wordOf(this.end);
    const n = changes(from, word);
    if (n !== 1) {
      const glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
      return { kind: 'two', from, to: word, n, glow };
    }
    this.route.push(i);
    this.glowing = false;
    return { kind: 'planned', from, to: word, at: changedAt(from, word), goal: i === this.goal };
  }

  /** Jump: the frog hops to the next planned platform. */
  jump(): JumpOutcome {
    if (this.done) return { kind: 'none' };
    if (!this.route.length) return { kind: 'noplan' };
    const from = this.frog;
    const to = this.route.shift()!;
    this.hops++;
    this.trail.push(from);
    this.frog = to;
    if (to !== this.goal) {
      // Nowhere new to go: every platform one letter away is one the frog has already stood on.
      const stuck = !this.route.length && neighbours(this.section, to).every((j) => this.trail.includes(j));
      return { kind: 'hop', from, to, stuck };
    }
    if (this.lastPart) {
      this.done = true;
      this.glowing = false;
      return { kind: 'home', from, to };
    }
    // The rest ledge: the next part starts from the ledge's word.
    this.part++;
    this.frog = 0;
    this.trail = [];
    this.route = [];
    this.glowing = false;
    return { kind: 'ledge', from, to };
  }

  /** The back arrow: the last planned hop comes off; with nothing planned, the frog hops back where it came from. */
  back(): BackOutcome {
    if (this.done) return { kind: 'none' };
    this.glowing = false;
    if (this.route.length) return { kind: 'unplan', word: this.wordOf(this.route.pop()!) };
    if (!this.trail.length) return { kind: 'nothing' };
    const from = this.frog;
    this.frog = this.trail.pop()!;
    return { kind: 'hopback', from, to: this.frog, word: this.wordOf(this.frog) };
  }

  /** Show a hint: counts one and lights the next helpful touch. */
  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) {
      hinted(this);
      this.glowing = true;
    }
    return m;
  }

  /**
   * The next helpful touch: on along a shortest way from where the plan ends, without stepping back onto the plan. Any
   * plan that can still reach the goal is kept, so a longer way is never undone; a plan into a branch that stops short
   * comes back off first.
   */
  nextMove(): Move | null {
    if (this.done) return null;
    const chain = [this.frog, ...this.route];
    const at = chain[chain.length - 1];
    if (at === this.goal) return { jump: true };
    const avoid = new Set(chain.slice(0, -1));
    const d = distances(this.section, avoid);
    if (d[at] === Infinity) return this.route.length || this.trail.length ? { back: true } : null;
    const next = neighbours(this.section, at).find((j) => !avoid.has(j) && d[j] === d[at] - 1);
    return next === undefined ? null : { spot: next };
  }

  /** A platform a tap would count as a miss: two or more letters from the plan's end (a scripted play's wrong tap). */
  wrongTap(): number | null {
    if (this.done || this.end === this.goal) return null;
    const from = this.wordOf(this.end);
    const i = this.section.spots.findIndex(
      (p, j) => j !== this.frog && !this.route.includes(j) && changes(from, p.word) > 1,
    );
    return i < 0 ? null : i;
  }
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const BUTTON = 120;
export const JUMP = 140;
const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;

export interface HopLayout {
  upright: boolean;
  /** Each spot's touch area (the platform sits at its foot, the frog above it). */
  spots: Box[];
  /** The drawn platform, by spot. */
  platforms: Box[];
  back: Box;
  jump: Box;
}

/**
 * Lays a part of the climb out from the view: the climb goes up the screen, bottom to top, with Jump and the back arrow
 * below it when upright and beside it when sideways. Null when a target would not fit.
 */
export function hopLayout(view: { w: number; h: number }, s: Section): HopLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const rows = Math.max(...s.spots.map((p) => p.step)) + 1;
  let left: number, right: number, top: number, bottom: number, back: Box, jump: Box;
  if (upright) {
    // Buttons along the bottom, right of the guide; the climb above them, right of Home.
    const by = h - 28 - JUMP / 2;
    jump = box(w - 30 - JUMP / 2, by, JUMP, JUMP);
    back = box(GUIDE_W + 40 + BUTTON / 2, by, BUTTON, BUTTON);
    // The climb uses the full width below Home and help, so the platforms and their letters can be big.
    left = 14;
    right = w - 14;
    top = HOME_H + 10;
    bottom = h - 28 - JUMP - 28;
  } else {
    // Buttons in a column on the right; the climb between the guide's column and the buttons.
    const bx = w - 30 - JUMP / 2;
    jump = box(bx, h - 30 - JUMP / 2, JUMP, JUMP);
    back = box(bx, jump.y - JUMP / 2 - 36 - BUTTON / 2, BUTTON, BUTTON);
    left = GUIDE_W + 16;
    right = w - 30 - JUMP - 30;
    top = 16;
    bottom = h - 16;
  }
  const lanePitch = Math.min(260, (right - left) / LANES);
  const rowPitch = Math.min(upright ? 270 : 230, (bottom - top) / rows);
  if (lanePitch < 150 || rowPitch < 120) return null;
  const cx = (left + right) / 2;
  const climbH = rowPitch * rows;
  const y0 = top + (bottom - top - climbH) / 2;
  const spots: Box[] = [];
  const platforms: Box[] = [];
  const pw = Math.min(lanePitch - 18, 236),
    ph = Math.min(110, rowPitch * 0.55);
  for (const p of s.spots) {
    const x = cx + (p.lane - 1) * lanePitch;
    const cy = y0 + climbH - rowPitch * (p.step + 0.5);
    spots.push(box(x, cy, lanePitch - 14, rowPitch - 14));
    platforms.push(box(x, cy + (rowPitch - 14) / 2 - ph / 2 - 4, pw, ph));
  }
  // The top row's left lane must clear Home and help.
  if (spots.some((b) => b.x - b.w / 2 < HOME_W && b.y - b.h / 2 < HOME_H)) return null;
  if (spots.some((b) => b.x - b.w / 2 < GUIDE_W && b.y + b.h / 2 > h - GUIDE_H)) return null;
  return { upright, spots, platforms, back, jump };
}

/** A sticker's look from its seed: the little ladder it shows. */
export const STICKER_LADDERS = [
  ['CAT', 'COT', 'DOT'],
  ['SUN', 'BUN', 'BUG'],
  ['PIN', 'PAN', 'PAT'],
] as const;
export const stickerLadder = (seed: number) =>
  STICKER_LADDERS[Math.abs(Math.floor(seed)) % STICKER_LADDERS.length];
