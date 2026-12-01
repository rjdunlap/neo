import type { BandLevels } from '../../progress/difficulty';
import type { LineId } from '../../content/voice-script';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { JAR, sealedJarWeight } from '../../learning/matter/sealed-jar';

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

export type Mode =
  'watch' | 'turn' | 'make' | 'tray' | 'tap' | 'predict' | 'sort' | 'states' | 'jar' | 'dial';

export const LAP_LEVEL = 5;
export const PREDICT_LEVEL = 6;
export const SORT_LEVEL = 7;
export const STATES_LEVEL = 8;
export const JAR_LEVEL = 9;
export const DIAL_LEVEL = 10;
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
  {
    mode: 'states',
    name: 'Water changes form: warm a puddle into the air, cool it into a cloud of drops, collect them, then freeze them',
  },
  {
    mode: 'jar',
    name: 'The sealed jar: guess what the balance does when ice melts in a shut jar, then tap the sun to see (a guess is never wrong)',
  },
  {
    mode: 'dial',
    name: 'Warm one tray: pick where the warmth goes so the chocolate melts and the ice stays solid, on each side in turn',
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
  school: { min: PREDICT_LEVEL, max: DIAL_LEVEL },
};

// Level 8: water changes form ---------------------------------------------------------------------

/**
 * One sample of water on the table, followed through an idealized model (docs/definitions/melt-and-freeze-states.md):
 * the starting puddle warms into invisible vapor, cooling makes a cloud of tiny liquid drops, the drops are collected
 * into a puddle and that puddle freezes. The strip asks for cloud, puddle, ice in that order; the starting puddle is the
 * sample, so it never fills the puddle picture. `done` is the scene after the last change.
 */
export type StatesScene = 'puddle' | 'vapor' | 'cloud' | 'collected' | 'done';
export type StatesTool = Tool | 'collect';
export const STATES_TOOLS: StatesTool[] = ['sun', 'snow', 'collect'];
export type StatesPicture = 'cloud' | 'puddle' | 'ice';
export const STATES_PICTURES: StatesPicture[] = ['cloud', 'puddle', 'ice'];

/**
 * What a tool does in a scene. `accept` moves the sample on (and fills a strip picture); `preview` shows what the tool would
 * do (`shows`), says why that is not the next step, and restores the scene, counting one miss; `inert` is a dimmed tool that
 * does nothing and never counts; `hidden` is the Collect tile, shown only while the cloud is up.
 */
export type StatesAction =
  | { kind: 'accept'; to: StatesScene; fills?: StatesPicture }
  | { kind: 'preview'; shows: 'ice' | 'vapor'; line: LineId }
  | { kind: 'inert' }
  | { kind: 'hidden' };

/** The level 8 action table, one row per scene she can act in. */
export const STATES_TABLE: Record<Exclude<StatesScene, 'done'>, Record<StatesTool, StatesAction>> = {
  puddle: {
    sun: { kind: 'accept', to: 'vapor' },
    snow: { kind: 'preview', shows: 'ice', line: 'meltstates.iceEarly' },
    collect: { kind: 'hidden' },
  },
  vapor: {
    sun: { kind: 'inert' },
    snow: { kind: 'accept', to: 'cloud', fills: 'cloud' },
    collect: { kind: 'hidden' },
  },
  cloud: {
    sun: { kind: 'preview', shows: 'vapor', line: 'meltstates.cloudWarm' },
    snow: { kind: 'inert' },
    collect: { kind: 'accept', to: 'collected', fills: 'puddle' },
  },
  collected: {
    sun: { kind: 'preview', shows: 'vapor', line: 'meltstates.puddleWarm' },
    snow: { kind: 'accept', to: 'done', fills: 'ice' },
    collect: { kind: 'hidden' },
  },
};

/** The instruction for each step, through `ctx.instruct`. */
export const STATES_ASK: Record<Exclude<StatesScene, 'done'>, LineId> = {
  puddle: 'meltstates.warm',
  vapor: 'meltstates.cool',
  cloud: 'meltstates.collect',
  collected: 'meltstates.freeze',
};

/** The one tool that moves a scene on: what a cue glows and the ghost finger taps. */
export function statesNext(scene: StatesScene): StatesTool | null {
  if (scene === 'done') return null;
  const row = STATES_TABLE[scene];
  return STATES_TOOLS.find((t) => row[t].kind === 'accept') ?? null;
}

/** Misses at one step before the next acting tool glows and one hint is counted. */
export const STATES_GLOW_AFTER = 2;

/**
 * Level 8's record, apart from the drawing. Misses are previews; the streak resets on each accepted step; a hint is counted
 * once per step (by scene), when its glow first appears, whether after two misses or from the pause sheet, and a step whose
 * hint was shown never counts again, even after Start again. Nothing completes itself.
 */
export class StatesRound {
  scene: StatesScene = 'puddle';
  readonly filled = new Set<StatesPicture>();
  misses = 0;
  hints = 0;
  /** Misses at the step in play. */
  streak = 0;
  /** The scenes whose cue has already been counted. */
  readonly hinted = new Set<StatesScene>();
  /** The next acting tool glows. Cleared when the step is accepted. */
  glow = false;

  get finished() {
    return this.scene === 'done';
  }

  /** The strip picture asked for next, or null when all three are filled. */
  get target(): StatesPicture | null {
    return STATES_PICTURES.find((p) => !this.filled.has(p)) ?? null;
  }

  /** The Collect tile is on the board only while the cloud is up. */
  get collectShown() {
    return this.scene === 'cloud';
  }

  /** She taps a tool. Returns what it did; a preview has already been counted when this returns. */
  act(tool: StatesTool): StatesAction {
    if (this.finished) return { kind: 'inert' };
    const action = STATES_TABLE[this.scene as Exclude<StatesScene, 'done'>][tool];
    if (action.kind === 'accept') {
      this.scene = action.to;
      if (action.fills) this.filled.add(action.fills);
      this.streak = 0;
      this.glow = false;
    } else if (action.kind === 'preview') {
      this.misses++;
      this.streak++;
      if (this.streak >= STATES_GLOW_AFTER) this.cue();
    }
    return action;
  }

  /** Glow the next acting tool; the first glow at a step counts one hint. Returns that tool. */
  cue(): StatesTool | null {
    const next = statesNext(this.scene);
    if (!next) return null;
    this.glow = true;
    if (!this.hinted.has(this.scene)) {
      this.hinted.add(this.scene);
      this.hints++;
    }
    return next;
  }

  /** Start again: the sequence goes back to the starting puddle; misses, hints and shown cues stay. */
  restart() {
    if (this.finished) return;
    this.scene = 'puddle';
    this.filled.clear();
    this.streak = 0;
    this.glow = false;
  }
}

/** The water states table: the three strip pictures, the tabletop with its air space above the sample, and three tools. */
export interface StatesLayout {
  strip: [Box, Box, Box];
  table: Box;
  /** Where the sample sits on the table: the centre of its tray. */
  sample: { x: number; y: number };
  /** The air space above the sample, where vapor is marked and the cloud forms. */
  air: Box;
  tools: Record<StatesTool, Box>;
}

const STRIP = 170;
/** The air space's width: the cloud (`cloudArt(1.8)`) is about 340 units across. */
const AIR_W = 420;

/**
 * Portrait: strip at the top (below the Home column), table in the lower middle, three tools in a row below it, shifted
 * right of the guide. Landscape: strip above the table, the tools in a column at the right edge.
 */
export function statesLayout(view: View): StatesLayout {
  const portrait = view.h > view.w;
  if (portrait) {
    const stripY = 220;
    const strip = row3(view.w / 2 + 20, stripY, STRIP, 50);
    const table = { x: 40, y: Math.round(view.h * 0.5), w: view.w - 80, h: 240 };
    const airY = stripY + STRIP + 30;
    const air = { x: view.w / 2 - AIR_W / 2, y: airY, w: AIR_W, h: table.y - airY - 10 };
    const toolY = view.h - 100 - TOOL;
    const [sun, snow, collect] = row3(view.w / 2 + 40, toolY, TOOL, 36);
    return { strip, table, sample: { x: view.w / 2, y: table.y + 90 }, air, tools: { sun, snow, collect } };
  }
  const right = view.w - 40 - TOOL;
  const table = { x: PET.w + 10, y: Math.round(view.h * 0.58), w: right - 60 - PET.w, h: 200 };
  const cx = table.x + table.w / 2;
  const strip = row3(cx, 30, 120, 44);
  const air = { x: cx - AIR_W / 2, y: 30 + 120 + 20, w: AIR_W, h: table.y - 170 - 10 };
  const col = (i: number) => ({
    x: right,
    y: view.h / 2 - TOOL / 2 + (i - 1) * (TOOL + 24),
    w: TOOL,
    h: TOOL,
  });
  return {
    strip,
    table,
    sample: { x: cx, y: table.y + 80 },
    air,
    tools: { sun: col(0), snow: col(1), collect: col(2) },
  };
}

/** Three square boxes in a row about a centre line. */
function row3(cx: number, y: number, size: number, gap: number): [Box, Box, Box] {
  return [-1, 0, 1].map((i) => ({ x: cx - size / 2 + i * (size + gap), y, w: size, h: size })) as [
    Box,
    Box,
    Box,
  ];
}

// Level 9: the sealed jar -------------------------------------------------------------------------

/**
 * A shut jar with an ice cube on one pan of a fixed balance and a reference weight on the other
 * (docs/definitions/melt-and-freeze-states.md#level-9--the-sealed-jar). She guesses what the jar's side does when the ice
 * melts, taps the sun, and sees the beam stay level. The model is frozen: `jarWeight = containerWeight + contentsWeight`,
 * in toy units, with the contents weighing the same as ice and as water. A reading comes from the two totals alone,
 * never from her guess or from how tall the contents are drawn.
 */
export type JarGuess = 'down' | 'level' | 'up';
export const JAR_GUESSES: JarGuess[] = ['down', 'level', 'up'];
export type JarContents = 'ice' | 'water';
export { JAR };

export const jarWeight = (c: JarContents) => sealedJarWeight(JAR.container, JAR.contents[c]);

/** What the jar's side of the beam does against the reference: heavier goes down. */
export function jarReading(c: JarContents): JarGuess {
  const d = jarWeight(c) - JAR.reference;
  return d > 0 ? 'down' : d < 0 ? 'up' : 'level';
}

/** The seeded mirror: the authored first round puts the jar on the left; later rounds may swap jar and weight. */
export const jarOnLeftFor = (rng: Rng, authored: boolean) => authored || rng.chance(0.5);

/**
 * The beam's tilt for a reading, in radians, clockwise positive (Pixi's sense). The jar's side going down lowers that end:
 * the left end goes down under a counter-clockwise (negative) turn.
 */
export function jarTilt(reading: JarGuess, jarLeft: boolean, angle = 0.16): number {
  if (reading === 'level') return 0;
  const leftDown = (reading === 'down') === jarLeft;
  return leftDown ? -angle : angle;
}

/** `guess`: no card chosen yet. `test`: a card is chosen and the sun is open. `after`: the ice has melted and both readings show. */
export type JarPhase = 'guess' | 'test' | 'after';

/** The instruction for each phase before the result, through `ctx.instruct`. */
export const JAR_ASK: Record<Exclude<JarPhase, 'after'>, LineId> = {
  guess: 'meltjar.predict',
  test: 'meltjar.test',
};

/**
 * Level 9's record, apart from the drawing. Every guess is free and can change until the sun is tapped; there are no
 * misses. Show a hint counts once per round, only at the prediction stage, and stays counted after Start again, which
 * reopens the guess with the same jar and reference. Replay plays the same observation again and changes nothing.
 */
export class JarRound {
  phase: JarPhase = 'guess';
  guess: JarGuess | null = null;
  contents: JarContents = 'ice';
  readonly misses = 0;
  hints = 0;
  hinted = false;
  replays = 0;
  finished = false;

  constructor(readonly jarLeft = true) {}

  /** The reading before the melt: always taken, from the ice. */
  get before(): JarGuess {
    return jarReading('ice');
  }

  /** The reading after the melt, once the sun has been tapped. */
  get after(): JarGuess | null {
    return this.phase === 'after' ? jarReading(this.contents) : null;
  }

  /** The result differs from her guess: said the same way, and never counted. */
  get surprised() {
    return this.after !== null && this.guess !== this.after;
  }

  /** She taps a guess card. Any card, any number of times, until the sun is tapped. */
  pick(g: JarGuess): boolean {
    if (this.finished || this.phase === 'after') return false;
    this.guess = g;
    this.phase = 'test';
    return true;
  }

  /** The sun, open once a guess is chosen: the ice melts in the shut jar. Returns the reading after. */
  sun(): JarGuess | null {
    if (this.finished || this.phase !== 'test') return null;
    this.contents = 'water';
    this.phase = 'after';
    return this.after;
  }

  /** Replay melt: the same observation again, with the same reference and guess. */
  replay(): boolean {
    if (this.finished || this.phase !== 'after') return false;
    this.replays++;
    return true;
  }

  /** Show a hint, at the prediction stage only: counted once per round. */
  hint(): boolean {
    if (this.finished || this.phase === 'after') return false;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    return true;
  }

  /** Start again: the same jar and reference, the guess reopened; the hint total stays. */
  restart() {
    if (this.finished) return;
    this.phase = 'guess';
    this.guess = null;
    this.contents = 'ice';
  }

  /** Done, after the observation: the round finishes once. */
  done(): boolean {
    if (this.finished || this.phase !== 'after') return false;
    this.finished = true;
    return true;
  }
}

/** The sealed jar table: Before and After readings, the balance on its table, three guess cards, the sun, Replay and Done. */
export interface JarLayout {
  readings: [Box, Box];
  table: Box;
  /** The balance's pivot, on the table. */
  pivot: { x: number; y: number };
  /** Half the beam's length. */
  arm: number;
  cards: [Box, Box, Box];
  sun: Box;
  replay: Box;
  done: Box;
}

const JAR_CARD = 160;

/**
 * Portrait: readings at the top (below the Home column), the balance on its table, the three cards below it and the sun
 * below them, shifted right of the guide; after the test, Replay and Done take the sun's row. Landscape: readings above
 * the table, the cards under it, and the sun, Replay and Done in a column at the right edge.
 */
export function jarLayout(view: View): JarLayout {
  const portrait = view.h > view.w;
  if (portrait) {
    // The column (readings, table, cards, tools) is about 900 tall: centred on a tall phone, never above the Home column.
    const top = Math.max(200, Math.min(Math.round((view.h - 900) / 2), view.h - 60 - 900));
    const readings = row2(view.w / 2 + 20, top, 170, 60);
    const table = { x: 40, y: top + 220, w: view.w - 80, h: 300 };
    const cards = row3(view.w / 2 + 20, table.y + table.h + 30, JAR_CARD, 24);
    const toolY = Math.min(cards[0].y + JAR_CARD + 40, view.h - 60 - TOOL);
    const cx = view.w / 2 + 40;
    const [replay, done] = row2(cx, toolY, TOOL, 40);
    return {
      readings,
      table,
      pivot: { x: view.w / 2, y: table.y + 200 },
      arm: 230,
      cards,
      sun: { x: cx - TOOL / 2, y: toolY, w: TOOL, h: TOOL },
      replay,
      done,
    };
  }
  const right = view.w - 40 - TOOL;
  const table = { x: PET.w + 10, y: 170, w: right - 60 - PET.w, h: 280 };
  const cx = table.x + table.w / 2;
  const col = (i: number) => ({ x: right, y: view.h / 2 - TOOL / 2 + i * (TOOL + 24), w: TOOL, h: TOOL });
  return {
    readings: row2(cx, 30, 120, 60),
    table,
    pivot: { x: cx, y: table.y + 190 },
    arm: Math.min(230, table.w / 2 - 80),
    cards: row3(cx, table.y + table.h + 30, 150, 24),
    sun: col(0),
    replay: { ...col(-0.5) },
    done: { ...col(0.5) },
  };
}

/** Two square boxes side by side about a centre line. */
function row2(cx: number, y: number, size: number, gap: number): [Box, Box] {
  return [
    { x: cx - size - gap / 2, y, w: size, h: size },
    { x: cx + gap / 2, y, w: size, h: size },
  ];
}

// Level 10: warm one tray -------------------------------------------------------------------------

/**
 * Two trays on the table, chocolate in one and ice in the other, both cold at the start of every attempt
 * (docs/definitions/melt-and-freeze-states.md#level-10--warm-one-tray). A four-setting picture dial says **where** the
 * warmth goes: neither tray, the left, the right or both. Warmed long enough, a tray's sample melts, ice and chocolate
 * alike, so the only way to melt the chocolate and keep the ice is to warm the chocolate's tray alone. Two cases a round:
 * the second always swaps the trays.
 */
export type DialSetting = 'off' | 'left' | 'right' | 'both';
export const DIAL_SETTINGS: DialSetting[] = ['off', 'left', 'right', 'both'];
export type DialSample = 'chocolate' | 'ice';
export type Side = 'left' | 'right';
export const SIDES: Side[] = ['left', 'right'];

/** Does this setting send warmth to that tray? */
export const dialWarms = (setting: DialSetting, side: Side) => setting === 'both' || setting === side;

/** What each sample is after a Try, from the setting and which side the chocolate is on. */
export interface DialOutcome {
  chocolate: 'solid' | 'melted';
  ice: 'solid' | 'melted';
}

export function dialOutcome(setting: DialSetting, chocolateLeft: boolean): DialOutcome {
  const side = (s: DialSample): Side => ((s === 'chocolate') === chocolateLeft ? 'left' : 'right');
  const after = (s: DialSample) => (dialWarms(setting, side(s)) ? 'melted' : 'solid');
  return { chocolate: after('chocolate'), ice: after('ice') };
}

/** Both goals at once: the chocolate melted and the ice still solid. The only check, whatever led to the Try. */
export const dialMet = (o: DialOutcome) => o.chocolate === 'melted' && o.ice === 'solid';

/** The one setting that meets both goals: the chocolate's own tray. */
export const dialAnswer = (chocolateLeft: boolean): DialSetting => (chocolateLeft ? 'left' : 'right');

/** What a Try said: success, or the line naming each missed goal. */
export function dialLine(o: DialOutcome): LineId {
  if (dialMet(o)) return 'meltdial.success';
  if (o.chocolate === 'melted') return 'meltdial.both';
  return o.ice === 'melted' ? 'meltdial.ice' : 'meltdial.off';
}

/** The two cases' chocolate sides: the authored round starts on the left, a later one may start on either; the second mirrors. */
export function dialCasesFor(rng: Rng, authored: boolean): [boolean, boolean] {
  const first = authored || rng.chance(0.5);
  return [first, !first];
}

/** Misses in one case before the chocolate's setting glows. */
export const DIAL_GLOW_AFTER = 2;

/** `choose`: both trays cold, the dial open. `shown`: a Try that missed shows its outcome until Try again. */
export type DialPhase = 'choose' | 'shown';

/**
 * Level 10's record, apart from the drawing. Choosing a setting is free and changes nothing; each Try that misses a goal
 * counts one miss and shows what it did until Try again (or a new choice) puts both samples back. After two misses in a
 * case, or from the pause sheet, the chocolate's setting glows and the case counts one hint the first time. Start again
 * returns to the first case with the totals and the cases already hinted kept.
 */
export class DialRound {
  index = 0;
  setting: DialSetting | null = null;
  phase: DialPhase = 'choose';
  outcome: DialOutcome | null = null;
  misses = 0;
  hints = 0;
  /** Misses in the case in play. */
  streak = 0;
  glow = false;
  /** The cases whose cue has already been counted. */
  readonly hinted = new Set<number>();

  constructor(readonly cases: [boolean, boolean] = [true, false]) {}

  get finished() {
    return this.index >= this.cases.length;
  }

  /** Which side the chocolate is on in the case in play. */
  get chocolateLeft() {
    return this.cases[Math.min(this.index, this.cases.length - 1)];
  }

  /** What sits in a tray in the case in play. */
  sampleAt(side: Side): DialSample {
    return (side === 'left') === this.chocolateLeft ? 'chocolate' : 'ice';
  }

  /** The state a tray's sample is drawn in: cold and solid unless a shown Try melted it. */
  stateAt(side: Side): 'solid' | 'melted' {
    return this.outcome ? this.outcome[this.sampleAt(side)] : 'solid';
  }

  /** She taps a setting: always free. A shown outcome is put back first, so both trays start cold again. */
  choose(s: DialSetting): boolean {
    if (this.finished) return false;
    this.reset();
    this.setting = s;
    return true;
  }

  /** Try: runs the chosen setting. Returns the outcome, or null when nothing is chosen or an outcome is still shown. */
  try(): DialOutcome | null {
    if (this.finished || this.phase !== 'choose' || !this.setting) return null;
    const o = dialOutcome(this.setting, this.chocolateLeft);
    this.outcome = o;
    if (dialMet(o)) return o;
    this.misses++;
    this.streak++;
    this.phase = 'shown';
    if (this.streak >= DIAL_GLOW_AFTER) this.cue();
    return o;
  }

  /** After a success has been seen: the next case, mirrored, or the end. */
  advance() {
    if (this.finished || !this.outcome || !dialMet(this.outcome)) return;
    this.index++;
    this.setting = null;
    this.outcome = null;
    this.phase = 'choose';
    this.streak = 0;
    this.glow = false;
  }

  /** Try again: both samples back to their start states, the setting kept. */
  reset() {
    if (this.finished) return;
    this.phase = 'choose';
    this.outcome = null;
  }

  /** Glow the chocolate's setting; the first glow in a case counts one hint. Returns that setting. */
  cue(): DialSetting | null {
    if (this.finished) return null;
    this.glow = true;
    if (!this.hinted.has(this.index)) {
      this.hinted.add(this.index);
      this.hints++;
    }
    return dialAnswer(this.chocolateLeft);
  }

  /** Start again: the first case, both trays cold and nothing chosen; misses, hints and hinted cases stay. */
  restart() {
    if (this.finished) return;
    this.index = 0;
    this.setting = null;
    this.outcome = null;
    this.phase = 'choose';
    this.streak = 0;
    this.glow = false;
  }
}

/** The tray table: two trays with room above each for a warmth mark, the 2 × 2 dial and Try. */
export interface DialLayout {
  table: Box;
  /** Each tray's centre, its floor on the point. */
  trays: Record<Side, { x: number; y: number }>;
  /** The trays' drawn scale: smaller on a narrow sideways table so the two never touch. */
  trayScale: number;
  dial: Record<DialSetting, Box>;
  go: Box;
}

const DIAL = 150;
/** `trayArt`'s width at scale 1. */
export const TRAY_W = 192;

/**
 * Portrait: the table with its two trays at the top (below the Home column), the 2 × 2 dial below it and Try below the
 * dial, shifted right of the guide. Landscape: the table at the left beside the pet, the dial and Try in a column at the
 * right.
 */
export function dialLayout(view: View): DialLayout {
  const portrait = view.h > view.w;
  const grid = (cx: number, y: number, gap: number): Record<DialSetting, Box> => {
    const [a, b] = row2(cx, y, DIAL, gap);
    const [c, d] = row2(cx, y + DIAL + gap, DIAL, gap);
    return { off: a, both: b, left: c, right: d };
  };
  if (portrait) {
    // The column (table, dial, Try) is about 850 tall: centred on a tall phone, never above the Home column.
    const top = Math.max(220, Math.min(Math.round((view.h - 850) / 2), view.h - 60 - 850));
    const table = { x: 40, y: top, w: view.w - 80, h: 320 };
    const trayY = table.y + 230;
    const dial = grid(view.w / 2 + 40, table.y + table.h + 30, 30);
    const go = { x: view.w / 2 + 40 - DIAL / 2, y: dial.left.y + DIAL + 40, w: DIAL, h: DIAL };
    return {
      table,
      trays: { left: { x: view.w / 2 - 150, y: trayY }, right: { x: view.w / 2 + 150, y: trayY } },
      trayScale: 1,
      dial,
      go,
    };
  }
  const gridW = DIAL * 2 + 24;
  const right = view.w - 40 - gridW;
  const table = { x: PET.w + 10, y: 150, w: right - 40 - PET.w - 10, h: 320 };
  const cx = table.x + table.w / 2;
  const gx = right + gridW / 2;
  const dialTop = Math.max(130, Math.round(view.h / 2 - (DIAL * 3 + 24 + 30) / 2));
  const dial = grid(gx, dialTop, 24);
  const half = Math.min(150, table.w / 4);
  return {
    table,
    trays: { left: { x: cx - half, y: table.y + 230 }, right: { x: cx + half, y: table.y + 230 } },
    trayScale: Math.min(1, (half * 2 - 20) / TRAY_W),
    dial,
    go: { x: gx - DIAL / 2, y: dial.left.y + DIAL + 30, w: DIAL, h: DIAL },
  };
}
