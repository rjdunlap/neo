import type { BandLevels } from '../../progress/difficulty';
import type { LineId } from '../../content/voice-script';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';

/**
 * Melt and Freeze: a thing on a little table, a big sun that warms it and a snowflake that cools it. The state
 * table is authored, not simulated, so every change can be tested: `sun` takes a solid to its melted form if the thing melts,
 * `snow` takes a melted thing back to its solid if the change can be undone, and everything else is no change.
 * Level 7 adds two things that arrive already changed for good (toast, a popped kernel): their `cooked` state is fixed under
 * both tools, and the game never shows them being made, so nothing here toasts or pops.
 */

export type Tool = 'sun' | 'snow';
export type State = 'solid' | 'melted' | 'cooked';

export const SUBSTANCES = {
  ice: { solid: 'an ice cube', melted: 'a clear puddle', cooked: null, reversible: true, word: 'ice' },
  butter: {
    solid: 'a butter block',
    melted: 'a yellow puddle',
    cooked: null,
    reversible: true,
    word: 'butter',
  },
  chocolate: {
    solid: 'a chocolate square',
    melted: 'a brown pool',
    cooked: null,
    reversible: true,
    word: 'chocolate',
  },
  stone: { solid: 'a grey stone', melted: null, cooked: null, reversible: false, word: 'stone' },
  spoon: { solid: 'a wooden spoon', melted: null, cooked: null, reversible: false, word: 'spoon' },
  lolly: {
    solid: 'an ice lolly on its stick',
    melted: 'a pink puddle',
    cooked: null,
    reversible: true,
    word: 'ice lolly',
  },
  shell: { solid: 'a sea shell', melted: null, cooked: null, reversible: false, word: 'shell' },
  // Level 7 only, and only ever as their changed form: the hard form is the faint "what it was" outline.
  bread: {
    solid: 'a slice of bread',
    melted: null,
    cooked: 'a slice of toast',
    reversible: false,
    word: 'toast',
  },
  kernel: {
    solid: 'a corn kernel',
    melted: null,
    cooked: 'a popped kernel',
    reversible: false,
    word: 'popped kernel',
  },
} as const satisfies Record<
  string,
  { solid: string; melted: string | null; cooked: string | null; reversible: boolean; word: string }
>;
export type Substance = keyof typeof SUBSTANCES;
export const ALL_SUBSTANCES = Object.keys(SUBSTANCES) as Substance[];

/** Whether warming changes the thing at all. A thing that melts here can always be made hard again. */
export const melts = (s: Substance) => SUBSTANCES[s].melted !== null;
/** Every thing that melts, which is one journal entry each. */
export const CHANGERS = ALL_SUBSTANCES.filter(melts);
/** Things that only ever arrive already changed for good (level 7); they never stand on the table as themselves. */
export const arrivesCooked = (s: Substance) => SUBSTANCES[s].cooked !== null;
/** Every thing that stands on the table as itself and stays the same in the warm. */
export const STAYERS = ALL_SUBSTANCES.filter((s) => !melts(s) && !arrivesCooked(s));

/**
 * Levels 1–4 keep the five things they were built with, as an explicit list: a row added to the table for a later level
 * never changes what level 2 draws, level 3 asks for or level 4 puts on a tray.
 */
export const EARLY: Substance[] = ['ice', 'butter', 'chocolate', 'stone', 'spoon'];
export const EARLY_CHANGERS = EARLY.filter(melts);
export const EARLY_STAYERS = EARLY.filter((s) => !melts(s));

/** One warm or cool step. The same state back means nothing happened. */
export function step(s: Substance, state: State, tool: Tool): State {
  if (state === 'cooked') return state;
  if (tool === 'sun') return state === 'solid' && melts(s) ? 'melted' : state;
  return state === 'melted' && SUBSTANCES[s].reversible ? 'solid' : state;
}

/** What the voice says after a tool on a thing: the change, the named thing that stays, or "already" when the tool cannot change it. */
export function sayAfter(s: Substance, before: State, tool: Tool): LineId {
  const after = step(s, before, tool);
  if (before === 'cooked')
    return s === 'kernel' ? 'meltfreeze.sort.still.popped' : 'meltfreeze.sort.still.toast';
  if (after !== before)
    return after === 'melted'
      ? 'meltfreeze.melt'
      : s === 'ice' || s === 'lolly'
        ? 'meltfreeze.freeze.ice'
        : 'meltfreeze.freeze';
  if (!melts(s))
    return s === 'stone'
      ? 'meltfreeze.stays.stone'
      : s === 'shell'
        ? 'meltfreeze.stays.shell'
        : 'meltfreeze.stays.spoon';
  return tool === 'sun' ? 'meltfreeze.already.melted' : 'meltfreeze.already.hard';
}

export type Mode = 'watch' | 'turn' | 'make' | 'tray' | 'tap' | 'predict' | 'sort';

export const LAP_LEVEL = 5;
export const PREDICT_LEVEL = 6;
export const SORT_LEVEL = 7;
export const TAPS_TO_MELT = 3;

export interface Plan {
  mode: Mode;
  name: string;
}

export const PLANS: Plan[] = [
  {
    mode: 'watch',
    name: 'Sun and snow: tap the sun to melt an ice cube and the snowflake to freeze it again',
  },
  {
    mode: 'turn',
    name: 'Three things in turn: warm each one and see which melt, then cool the ones that did',
  },
  { mode: 'make', name: 'Make it…: three request cards, each asking for the sun or the snowflake' },
  { mode: 'tray', name: 'Some do, some don’t: warm and cool a tray of four things together' },
  { mode: 'tap', name: 'One big ice cube: tap anywhere to melt it, then tap the snowflake to freeze it' },
  {
    mode: 'predict',
    name: 'Will it melt?: say what you think, then warm it and find out (a guess is never wrong)',
  },
  {
    mode: 'sort',
    name: 'Can it go back?: test each changed thing with the snowflake and file it under goes back or can’t go back',
  },
];

export const meltPlan = (level: number) => PLANS[Math.max(0, Math.min(PLANS.length - 1, level - 1))];

/** Level 2: three distinct things, at least one that melts and one that stays. */
export function thingsFor(rng: Rng, authored: boolean): Substance[] {
  if (authored) return ['ice', 'butter', 'stone'];
  for (;;) {
    const pick = rng.shuffle([...EARLY]).slice(0, 3);
    if (pick.some(melts) && pick.some((s) => !melts(s))) return pick;
  }
}

export interface Request {
  thing: Substance;
  from: State;
  to: State;
}

/** The one tool that makes a request's change; the other tool is a no-change on that state. */
export const toolFor = (r: Request): Tool => (r.to === 'melted' ? 'sun' : 'snow');

/** Level 3: three requests on things that can change, alternating direction (a melt, then a freeze, then either). */
export function requestsFor(rng: Rng, authored: boolean): Request[] {
  if (authored) {
    return [
      { thing: 'ice', from: 'solid', to: 'melted' },
      { thing: 'butter', from: 'melted', to: 'solid' },
      { thing: 'chocolate', from: 'solid', to: 'melted' },
    ];
  }
  const things = rng.shuffle([...EARLY_CHANGERS]);
  const firstMelts = rng.chance(0.5);
  return things.map((thing, i): Request => {
    const melt = i === 2 ? rng.chance(0.5) : i === 0 ? firstMelts : !firstMelts;
    return melt ? { thing, from: 'solid', to: 'melted' } : { thing, from: 'melted', to: 'solid' };
  });
}

/** Level 4: a round is two trays of four distinct things, each with two that change and two that stay. */
export function traysFor(rng: Rng, authored: boolean): Substance[][] {
  if (authored)
    return [
      ['ice', 'butter', 'stone', 'spoon'],
      ['chocolate', 'ice', 'stone', 'spoon'],
    ];
  return [0, 1].map(() => rng.shuffle([...rng.shuffle([...EARLY_CHANGERS]).slice(0, 2), ...EARLY_STAYERS]));
}

/** Supported finish on the third miss of a request: the pet taps the right tool. */
export const SUPPORTED_AT = 3;

export interface Outcome {
  /** The thing changed state. */
  changed: boolean;
  /** The request is now met. */
  done: boolean;
  /** Counted as a miss. */
  miss: boolean;
  /** A spoken hint follows (after the first miss) and the right tool glows (from the second). */
  hint: LineId | null;
  glow: boolean;
  /** The pet taps the right tool for her: the request finishes with help. */
  supported: boolean;
}

/**
 * Level 3's accounting, kept apart from the drawing so it can be tested: a tool that does not make the requested change is
 * one miss each time, a hint line after the first, a glow (one counted hint per request) from the second, and the pet's own
 * tap on the third. Picking the right tool is never scolded, whatever came before.
 */
export class MakeRound {
  index = 0;
  state: State;
  misses = 0;
  hints = 0;
  /** Misses on the request in play. */
  wrong = 0;
  hinted = false;

  constructor(readonly requests: Request[]) {
    this.state = requests[0].from;
  }

  get request(): Request {
    return this.requests[Math.min(this.index, this.requests.length - 1)];
  }

  get finished() {
    return this.index >= this.requests.length;
  }

  hintLine(): LineId {
    return toolFor(this.request) === 'sun' ? 'meltfreeze.hint.melt' : 'meltfreeze.hint.freeze';
  }

  /** She taps a tool. */
  tap(tool: Tool): Outcome {
    if (this.finished)
      return { changed: false, done: false, miss: false, hint: null, glow: false, supported: false };
    const r = this.request;
    const after = step(r.thing, this.state, tool);
    const changed = after !== this.state;
    this.state = after;
    if (this.state === r.to) {
      this.next();
      return { changed, done: true, miss: false, hint: null, glow: false, supported: false };
    }
    this.misses++;
    this.wrong++;
    const glow = this.wrong >= 2;
    if (glow && !this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    if (this.wrong >= SUPPORTED_AT) {
      this.state = r.to;
      this.next();
      return { changed, done: true, miss: true, hint: null, glow: false, supported: true };
    }
    return { changed, done: false, miss: true, hint: this.hintLine(), glow, supported: false };
  }

  /** Show a hint: the right tool glows; one counted hint per request however often she asks. */
  ask(): { glow: boolean; hint: LineId } {
    if (!this.hinted && !this.finished) {
      this.hinted = true;
      this.hints++;
    }
    return { glow: true, hint: this.hintLine() };
  }

  private next() {
    this.index++;
    this.wrong = 0;
    this.hinted = false;
    if (!this.finished) this.state = this.request.from;
  }
}

// Level 6: will it melt? -----------------------------------------------------------------------

/** The things that can stand on the table as themselves at level 6. */
export const PREDICT_POOL: Substance[] = ['ice', 'butter', 'chocolate', 'lolly', 'stone', 'spoon', 'shell'];

/** Level 6: four distinct things, two that melt and two that stay, the first two one of each. */
export function predictFor(rng: Rng, authored: boolean): Substance[] {
  if (authored) return ['lolly', 'shell', 'chocolate', 'spoon'];
  const melt = rng.shuffle(PREDICT_POOL.filter(melts)).slice(0, 2);
  const stay = rng.shuffle(PREDICT_POOL.filter((s) => !melts(s))).slice(0, 2);
  return [...rng.shuffle([melt[0], stay[0]]), ...rng.shuffle([melt[1], stay[1]])];
}

export type Guess = 'melts' | 'stays';
export const GUESSES: Guess[] = ['melts', 'stays'];

/** What the sun does to a thing standing on the table, in a guess's own words. */
export const truthOf = (s: Substance): Guess => (melts(s) ? 'melts' : 'stays');

/**
 * Level 6's record, kept apart from the drawing so it can be tested: she says what she thinks (and may change her mind until
 * the sun is tapped), then the sun shows what happens. A guess is an experimental prediction, never a wrong answer, so
 * nothing here is ever counted: misses and hints are 0 whatever she taps.
 */
export class PredictRound {
  index = 0;
  readonly misses = 0;
  readonly hints = 0;
  /** What she thought and what the sun showed, one per thing tested so far. */
  readonly record: { thing: Substance; guess: Guess; result: Guess }[] = [];
  /** Her guess for the thing in play, until the sun is tapped. */
  guess: Guess | null = null;

  constructor(readonly things: Substance[]) {}

  get thing(): Substance {
    return this.things[Math.min(this.index, this.things.length - 1)];
  }

  get finished() {
    return this.index >= this.things.length;
  }

  /** She taps a card; a tap on the other card before the sun changes her mind freely. */
  choose(guess: Guess) {
    if (!this.finished) this.guess = guess;
  }

  /** Start again: the thing in play has no guess yet. */
  clear() {
    this.guess = null;
  }

  /** The sun is tapped. Null while she has not guessed (the sun waits); otherwise the outcome line, and the next thing's turn. */
  test(): { thing: Substance; result: Guess; match: boolean; line: LineId } | null {
    if (this.finished || !this.guess) return null;
    const thing = this.thing;
    const result = truthOf(thing);
    const match = this.guess === result;
    this.record.push({ thing, guess: this.guess, result });
    this.guess = null;
    this.index++;
    return {
      thing,
      result,
      match,
      line: match ? 'meltfreeze.predict.match' : 'meltfreeze.predict.surprise',
    };
  }

  /** Show a hint says how the level works; there is no right card to show and nothing is counted. */
  ask(): LineId {
    return 'meltfreeze.hint.predict';
  }
}

// Level 7: can it go back? ---------------------------------------------------------------------

/** The puddles that go hard again, each arriving melted. */
export const SORT_BACK: Substance[] = ['ice', 'butter', 'chocolate', 'lolly'];
/** The things that arrive changed for good. */
export const SORT_STUCK: Substance[] = ['bread', 'kernel'];

/** How a thing arrives at level 7: a puddle, or already changed for good. Never as its hard self. */
export const arrivesAs = (s: Substance): State => (arrivesCooked(s) ? 'cooked' : 'melted');

/** Level 7: four things in turn, both that cannot go back and two of the puddles that can, never three alike in a row. */
export function sortFor(rng: Rng, authored: boolean): Substance[] {
  if (authored) return ['butter', 'bread', 'lolly', 'kernel'];
  return rng.shuffle([...rng.shuffle([...SORT_BACK]).slice(0, 2), ...SORT_STUCK]);
}

export type Bin = 'back' | 'stuck';
export const BINS: Bin[] = ['back', 'stuck'];

/** Whether the change a thing arrived with can be undone: exactly what the snowflake test shows. */
export const goesBack = (s: Substance) => SUBSTANCES[s].reversible;
export const binFor = (s: Substance): Bin => (goesBack(s) ? 'back' : 'stuck');
/**
 * The pet's lessons (docs/definitions/pet-lessons.md). Level 3 is where she first chooses the tool for a change (warm melts,
 * cool makes it hard again); level 7 is where she first asks whether a change can go back. Each request in `MAKE_LESSON`
 * runs the other way from the authored first round's request on the same thing, so the lesson never does hers for her.
 * `SORT_LESSON` gives each style one puddle that goes back and one thing changed for good.
 */
export const MELT_LESSONS = [3, SORT_LEVEL] as const;
export const MAKE_LESSON = {
  show: { thing: 'ice' },
  watch: { thing: 'butter', from: 'solid', to: 'melted' },
  together: { thing: 'chocolate', from: 'melted', to: 'solid' },
} as const satisfies { show: { thing: Substance }; watch: Request; together: Request };
export const SORT_LESSON = {
  guided: { back: 'ice', stuck: 'bread' },
  explain: { back: 'chocolate', stuck: 'kernel' },
} as const satisfies Record<'guided' | 'explain', { back: Substance; stuck: Substance }>;

/** The spoken clue for a thing: what the snowflake test showed, and so where it belongs. */
export const sortLine = (s: Substance): LineId =>
  goesBack(s) ? 'meltfreeze.sort.back' : 'meltfreeze.sort.stuck';

export type SortDiscovery = 'goes-back' | 'cant-go-back';

export interface Filing {
  /** The thing is filed (by her, or by the pet on the third wrong bin) and the next one's turn begins. */
  done: boolean;
  miss: boolean;
  /** After a wrong bin: what the test showed. */
  hint: LineId | null;
  /** From the second wrong bin of a thing, the right bin glows. */
  glow: boolean;
  /** The third wrong bin: the pet files it. */
  supported: boolean;
  /** She filed before testing, so the game runs the snowflake itself: every filing has its evidence. */
  ranTest: boolean;
  /** Where the thing belongs. */
  bin: Bin;
}

/**
 * Level 7's accounting, kept apart from the drawing so it can be tested, and shaped like `MakeRound`. The snowflake is the
 * test and is always free. Only a wrong bin counts: one miss each time and a spoken clue, a glow (one counted hint per thing)
 * from the second, and the pet's own filing on the third. Filing before testing is allowed and judged; the test then runs.
 */
export class SortRound {
  index = 0;
  state: State;
  misses = 0;
  hints = 0;
  /** Wrong bins for the thing in play. */
  wrong = 0;
  hinted = false;
  /** The snowflake has been tried on the thing in play. */
  tested = false;
  /** What the round has shown so far, which is what it may file in the journal. */
  readonly shown = new Set<SortDiscovery>();

  constructor(readonly things: Substance[]) {
    this.state = arrivesAs(things[0]);
  }

  get thing(): Substance {
    return this.things[Math.min(this.index, this.things.length - 1)];
  }

  get finished() {
    return this.index >= this.things.length;
  }

  /** The snowflake is tapped (or the game runs it): a puddle goes hard again, a cooked thing stays. Never counted. */
  test(): { changed: boolean; line: LineId } {
    const thing = this.thing;
    const before = this.state;
    const line = sayAfter(thing, before, 'snow');
    if (this.finished) return { changed: false, line };
    this.state = step(thing, before, 'snow');
    this.tested = true;
    this.shown.add(goesBack(thing) ? 'goes-back' : 'cant-go-back');
    return { changed: this.state !== before, line };
  }

  /** She taps a bin. */
  file(bin: Bin): Filing {
    const thing = this.thing;
    const right = binFor(thing);
    if (this.finished)
      return {
        done: false,
        miss: false,
        hint: null,
        glow: false,
        supported: false,
        ranTest: false,
        bin: right,
      };
    const ranTest = !this.tested;
    if (ranTest) this.test();
    if (bin === right) {
      this.next();
      return { done: true, miss: false, hint: null, glow: false, supported: false, ranTest, bin: right };
    }
    this.misses++;
    this.wrong++;
    const glow = this.wrong >= 2;
    if (glow && !this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    const hint = sortLine(thing);
    if (this.wrong >= SUPPORTED_AT) {
      this.next();
      return { done: true, miss: true, hint, glow: false, supported: true, ranTest, bin: right };
    }
    return { done: false, miss: true, hint, glow, supported: false, ranTest, bin: right };
  }

  /** Show a hint: the test runs if it has not, and the right bin glows; one counted hint per thing however often she asks. */
  ask(): { glow: Bin; hint: LineId; ranTest: boolean } {
    const ranTest = !this.finished && !this.tested;
    if (ranTest) this.test();
    if (!this.hinted && !this.finished) {
      this.hinted = true;
      this.hints++;
    }
    return { glow: binFor(this.thing), hint: sortLine(this.thing), ranTest };
  }

  /** Start again: the thing in play returns to how it arrived, untested. Counts and filed things stay. */
  reset() {
    if (this.finished) return;
    this.state = arrivesAs(this.thing);
    this.tested = false;
  }

  private next() {
    this.index++;
    this.wrong = 0;
    this.hinted = false;
    this.tested = false;
    if (!this.finished) this.state = arrivesAs(this.thing);
  }
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TableLayout {
  /** The tabletop. */
  table: Box;
  /** Centres of the things, left to right, each at least `thing` wide. */
  spots: { x: number; y: number }[];
  thing: number;
  sun: Box;
  snow: Box;
  /** Level 3's request card, beside the thing and never over it. */
  card: Box;
  /** Level 6's two prediction cards (it melts, it stays), each at least 140 units, clear of the thing and the tools. */
  cards: [Box, Box];
  /** Level 7's two bins (goes back, can't go back), each at least 150 units, in the places level 6's cards take. */
  bins: [Box, Box];
}

const TOOL = 150;
const PET = { w: 230, h: 230 };

/** Things left to right on the table; the two tools together at the right edge (landscape) or along the bottom (portrait). */
export function tableLayout(view: View, n: number): TableLayout {
  const portrait = view.h > view.w;
  const top = 120;
  if (portrait) {
    const toolY = view.h - 100 - TOOL / 2;
    const sun = { x: view.w / 2 - TOOL - 20, y: toolY - TOOL / 2, w: TOOL, h: TOOL };
    const snow = { x: view.w / 2 + 20, y: toolY - TOOL / 2, w: TOOL, h: TOOL };
    const table = { x: 40, y: Math.round(view.h * 0.36), w: view.w - 80, h: 240 };
    const thing = Math.min(150, Math.floor((table.w - 40) / Math.max(n, 1)) - 16);
    return {
      table,
      spots: spots(n, table, thing),
      thing,
      sun,
      snow,
      card: { x: view.w / 2 - 80, y: top, w: 160, h: 160 },
      cards: pair(view.w / 2, table.y + table.h + 40, 160),
      bins: pair(view.w / 2, table.y + table.h + 40, 160),
    };
  }
  const right = view.w - 40 - TOOL;
  const sun = { x: right, y: view.h / 2 - TOOL - 24, w: TOOL, h: TOOL };
  const snow = { x: right, y: view.h / 2 + 24, w: TOOL, h: TOOL };
  const table = { x: PET.w + 10, y: view.h / 2 - 40, w: right - 60 - PET.w, h: 220 };
  const thing = Math.min(150, Math.floor((table.w - 40) / Math.max(n, 1)) - 16);
  return {
    table,
    spots: spots(n, table, thing),
    thing,
    sun,
    snow,
    card: { x: table.x + table.w / 2 - 80, y: top - 30, w: 160, h: 160 },
    cards: pair(table.x + table.w / 2, top - 30, 150),
    bins: pair(table.x + table.w / 2, top - 30, 150),
  };
}

/** Two square boxes side by side about a centre line. */
function pair(cx: number, y: number, size: number): [Box, Box] {
  return [
    { x: cx - size - 12, y, w: size, h: size },
    { x: cx + 12, y, w: size, h: size },
  ];
}

function spots(n: number, table: Box, size: number) {
  const gap = (table.w - n * size) / (n + 1);
  return Array.from({ length: n }, (_, i) => ({
    x: table.x + gap + size / 2 + i * (size + gap),
    y: table.y + table.h / 2 - 20,
  }));
}

export const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const petCorner = (view: View): Box => ({ x: 0, y: view.h - PET.h, w: PET.w, h: PET.h });

export const LEVELS: BandLevels = {
  lap: { min: 1, max: LAP_LEVEL, order: [LAP_LEVEL, 1, 2] },
  toddler: { min: 1, max: 3 },
  preschool: { min: 3, max: PREDICT_LEVEL, order: [3, 4, PREDICT_LEVEL] },
  prek: { min: 4, max: SORT_LEVEL, order: [4, PREDICT_LEVEL, SORT_LEVEL] },
  school: { min: PREDICT_LEVEL, max: SORT_LEVEL },
};
