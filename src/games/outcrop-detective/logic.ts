import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/*
 * Outcrop Detective: read a made-up cliff as a story. The island's rules: layers were laid flat,
 * lower first; nothing has been flipped; dark rock cuts the layers that were already there.
 * Definition: docs/definitions/outcrop-detective.md.
 */

export type Deposit = 'A' | 'B' | 'C';
/** The dark rock (every level) and, at level 3, the pale rock. */
export type Rock = 'X' | 'Y';
export type Card = Deposit | Rock;
export const CARDS: readonly Card[] = ['A', 'B', 'C', 'X'];
export const CARDS5: readonly Card[] = ['A', 'B', 'C', 'X', 'Y'];
export const isRock = (c: Card): c is Rock => c === 'X' || c === 'Y';
export const DEPOSITS: readonly Deposit[] = ['A', 'B', 'C'];
export type Ribbon = readonly Card[];
export type Contact = 'cut' | 'covers';

/** The canonical story; ties in the hint walk prefer it. */
export const ABXC: Ribbon = ['A', 'B', 'X', 'C'];
/** Level 3's canonical story: the dark rock first, then the pale rock. */
export const ABXYC: Ribbon = ['A', 'B', 'X', 'Y', 'C'];

export const key = (r: Ribbon): string => r.join('');
export const sameRibbon = (a: Ribbon, b: Ribbon): boolean => key(a) === key(b);

const orderings = (cards: readonly Card[], first: Ribbon): Ribbon[] => {
  const out: Card[][] = [];
  const walk = (left: Card[], acc: Card[]): void => {
    if (!left.length) out.push(acc);
    left.forEach((c, i) => walk([...left.slice(0, i), ...left.slice(i + 1)], [...acc, c]));
  };
  walk([...cards], []);
  return [first, ...out.filter((r) => key(r) !== key(first))];
};

/** All 24 orderings, ABXC first, then lexicographic in CARDS order. */
export const RIBBONS: readonly Ribbon[] = orderings(CARDS, ABXC);
/** Level 3's 120 five-card orderings, ABXYC first. */
export const RIBBONS5: readonly Ribbon[] = orderings(CARDS5, ABXYC);
export const ribbons = (level: number): readonly Ribbon[] => (level >= 3 ? RIBBONS5 : RIBBONS);

export interface Preview {
  /** Deposits bottom to top, in ribbon order. */
  stack: Deposit[];
  /** Each deposit's contact with the dark rock: cut (laid before X) or covers (laid after X). */
  contact: Record<Deposit, Contact>;
  /** How many layers the dark rock cuts (0 when no layer comes before it). */
  cuts: number;
  /** Level 3: each deposit's contact with the pale rock, how many layers it cuts, and which rock cuts the other. */
  pale?: Record<Deposit, Contact>;
  paleCuts?: number;
  later?: Rock;
}

/** How many layers come before a rock: the layers it cuts. */
const layersBefore = (r: Ribbon, rock: Rock) => r.slice(0, r.indexOf(rock)).filter((c) => !isRock(c)).length;

/** The preview rule: the cliff a story would make, card by card. */
export function predict(r: Ribbon): Preview {
  const of = (rock: Rock) => {
    const contact = {} as Record<Deposit, Contact>;
    for (const d of DEPOSITS) contact[d] = r.indexOf(d) < r.indexOf(rock) ? 'cut' : 'covers';
    return contact;
  };
  const stack = r.filter((c): c is Deposit => !isRock(c));
  const out: Preview = { stack, contact: of('X'), cuts: layersBefore(r, 'X') };
  if (r.includes('Y'))
    Object.assign(out, {
      pale: of('Y'),
      paleCuts: layersBefore(r, 'Y'),
      later: r.indexOf('Y') > r.indexOf('X') ? 'Y' : 'X',
    });
  return out;
}

/** What the real cliff shows. The real stack is always A, B, C; a missing contact is hidden. */
export interface Obs {
  contacts: Partial<Record<Deposit, Contact>>;
  /** Level 3: the pale rock's contacts, and the crossing once the sand is off. */
  pale?: Partial<Record<Deposit, Contact>>;
  cross?: Cross;
}

export type Truth = Contact;
/** Level 3's hidden truth: which rock runs unbroken through the other where they cross. */
export type Cross = 'pale-cuts-dark' | 'dark-cuts-pale';
export const CROSSES: readonly Cross[] = ['pale-cuts-dark', 'dark-cuts-pale'];
/** The rock that came later (and cuts the other) in a crossing. */
export const laterOf = (c: Cross): Rock => (c === 'pale-cuts-dark' ? 'Y' : 'X');
export type RecordState = 'seen' | 'sand' | 'sand-off';

export const LEVEL1_OBS: Obs = { contacts: { A: 'cut', B: 'cut', C: 'covers' } };
export const SAND_OBS: Obs = { contacts: { A: 'cut', C: 'covers' } };
export const sandOffObs = (truth: Truth): Obs => ({ contacts: { A: 'cut', B: truth, C: 'covers' } });
/** Level 3: both rocks cut A and B and C covers both; the sand hides only where they cross. */
export const LEVEL3_OBS: Obs = {
  contacts: { A: 'cut', B: 'cut', C: 'covers' },
  pale: { A: 'cut', B: 'cut', C: 'covers' },
};
/** Level 6: both rocks cut A and B and C covers both; they stand apart and never meet. */
export const LEVEL6_OBS: Obs = {
  contacts: { A: 'cut', B: 'cut', C: 'covers' },
  pale: { A: 'cut', B: 'cut', C: 'covers' },
};
export const crossObs = (cross: Cross): Obs => ({ ...LEVEL3_OBS, cross });
/** Level 4: both rocks cross under sand in B, while one stops under C and the other cuts C. */
export const LEVEL4_PALE_LAST: Obs = {
  contacts: { A: 'cut', B: 'cut', C: 'covers' },
  pale: { A: 'cut', B: 'cut', C: 'cut' },
};
export const LEVEL4_DARK_LAST: Obs = {
  contacts: { A: 'cut', B: 'cut', C: 'cut' },
  pale: { A: 'cut', B: 'cut', C: 'covers' },
};
export const level4Obs = (cross: Cross): Obs =>
  cross === 'pale-cuts-dark' ? LEVEL4_PALE_LAST : LEVEL4_DARK_LAST;

/** Level 5's two drifts: one over the crossing, one (the cap) over the top of the hidden rock. */
export type Drift = 'cross' | 'cap';
/** Level 5: the hidden rock always came later of the two, so it cuts the open rock, and C lies over both. */
export const crossOfHidden = (hidden: Rock): Cross => (hidden === 'Y' ? 'pale-cuts-dark' : 'dark-cuts-pale');
export const otherRock = (r: Rock): Rock => (r === 'X' ? 'Y' : 'X');
/**
 * Level 5's record: the open rock cuts A and B under C in full view; the hidden rock shows only its cuts of A and B
 * until the cap is brushed off (then C covers it), and the crossing shows once its drift is brushed off.
 */
export function level5Obs(hidden: Rock, brushed: readonly Drift[]): Obs {
  const open: Partial<Record<Deposit, Contact>> = { A: 'cut', B: 'cut', C: 'covers' };
  const under: Partial<Record<Deposit, Contact>> = brushed.includes('cap')
    ? { A: 'cut', B: 'cut', C: 'covers' }
    : { A: 'cut', B: 'cut' };
  return {
    contacts: hidden === 'X' ? under : open,
    pale: hidden === 'Y' ? under : open,
    ...(brushed.includes('cross') ? { cross: crossOfHidden(hidden) } : {}),
  };
}

export type Reason =
  | { rule: 'stack'; lower: Deposit; upper: Deposit }
  | { rule: 'cut'; layer: Deposit; first: boolean; last: boolean; rock: Rock }
  | { rule: 'cover'; layer: Deposit; last: boolean; rock: Rock }
  /** Level 3: the crossing shows `later` cutting the other rock, but the story has it first. */
  | { rule: 'cross'; later: Rock };

/**
 * The first broken rule, in the fixed order: the stack (A under B, then B under C), then each
 * visible cut, then each visible cover. Null when the ribbon fits.
 */
export function whyNot(r: Ribbon, obs: Obs): Reason | null {
  const at = (c: Card): number => r.indexOf(c);
  for (const [lower, upper] of [
    ['A', 'B'],
    ['B', 'C'],
  ] as const) {
    if (at(lower) > at(upper)) return { rule: 'stack', lower, upper };
  }
  const p = predict(r);
  const seen: [Rock, Partial<Record<Deposit, Contact>>, Record<Deposit, Contact>][] = [
    ['X', obs.contacts, p.contact],
  ];
  if (obs.pale && p.pale) seen.push(['Y', obs.pale, p.pale]);
  for (const [rock, o, q] of seen)
    for (const d of DEPOSITS)
      if (o[d] === 'cut' && q[d] !== 'cut')
        return { rule: 'cut', layer: d, first: at(rock) === 0, last: false, rock };
  for (const [rock, o, q] of seen)
    for (const d of DEPOSITS)
      if (o[d] === 'covers' && q[d] !== 'covers')
        return { rule: 'cover', layer: d, last: at(rock) === r.length - 1, rock };
  if (obs.cross && p.later !== laterOf(obs.cross)) return { rule: 'cross', later: laterOf(obs.cross) };
  return null;
}

/** Every visible contact matches and the stack is A, B, C. Hidden contacts are never checked. */
export const fits = (r: Ribbon, obs: Obs): boolean => whyNot(r, obs) === null;
export const fitting = (obs: Obs): Ribbon[] => ribbons(obs.pale ? 3 : 1).filter((r) => fits(r, obs));

/* Looks (level 2) ---------------------------------------------------------------------------- */

export type LookId = 'look-sand' | 'look-low' | 'look-top' | 'look-cross' | 'look-cap' | 'look-gap';
export const LOOKS: readonly LookId[] = ['look-sand', 'look-low', 'look-top'];
/** Level 3's looks: only brushing the sand off the crossing tells. */
export const LOOKS3: readonly LookId[] = ['look-cross', 'look-low', 'look-top'];
/** Level 5's looks: either drift can be brushed off; where the dark rock meets A tells nothing new. */
export const LOOKS5: readonly LookId[] = ['look-cross', 'look-cap', 'look-low'];
/** Level 6's looks: none changes the record; look-gap checks the plain layers between the two rocks. */
export const LOOKS6: readonly LookId[] = ['look-gap', 'look-low', 'look-top'];
/** The drift a look brushes off at level 5, if any. */
export const driftOf = (look: LookId): Drift | null =>
  look === 'look-cross' ? 'cross' : look === 'look-cap' ? 'cap' : null;
/** The look that decides at a level. */
export const decidingLook = (level: number): LookId => (level >= 3 ? 'look-cross' : 'look-sand');

/** The record after a look: only the sand look (level 2) and the crossing look (level 3) reveal anything new. */
export function afterLook(obs: Obs, look: LookId, truth: Truth | Cross): Obs {
  if (look === 'look-sand') return { ...obs, contacts: { ...obs.contacts, B: truth as Truth } };
  if (look === 'look-cross') return { ...obs, cross: truth as Cross };
  return obs;
}

/** True exactly when the look changes the set of fitting ribbons, for some value of what it would reveal. */
export function informative(obs: Obs, look: LookId): boolean {
  const before = fitting(obs).map(key).join();
  const values: readonly (Truth | Cross)[] = look === 'look-cross' ? CROSSES : ['cut', 'covers'];
  return values.some(
    (t) =>
      fitting(afterLook(obs, look, t))
        .map(key)
        .join() !== before,
  );
}

/* Hint walk ---------------------------------------------------------------------------------- */

const sharedRun = (a: Ribbon, b: Ribbon): number => {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return n;
};

/** The fitting ribbon sharing the longest opening run with hers (ties: ABXC first). */
export function hintTarget(r: Ribbon, obs: Obs): Ribbon | null {
  let best: Ribbon | null = null;
  let bestRun = -1;
  for (const f of fitting(obs)) {
    const run = sharedRun(r, f);
    if (run > bestRun) {
      best = f;
      bestRun = run;
    }
  }
  return best;
}

export interface HintStep {
  ribbon: Card[];
  /** The card moved into place and the slot it moved to. */
  card: Card;
  slot: number;
  target: Ribbon;
}

/** One hint: the first card that differs from the target swaps into place. Null when it fits. */
export function hintStep(r: Ribbon, obs: Obs): HintStep | null {
  if (fits(r, obs)) return null;
  const target = hintTarget(r, obs);
  if (!target) return null;
  const slot = sharedRun(r, target);
  const card = target[slot];
  const ribbon = [...r];
  const from = ribbon.indexOf(card);
  [ribbon[slot], ribbon[from]] = [ribbon[from], ribbon[slot]];
  return { ribbon, card, slot, target };
}

/** How many hints the walk needs from this ribbon to reach a fitting one. */
export function hintsToFit(r: Ribbon, obs: Obs): number {
  let cur: Ribbon = r;
  for (let n = 0; n < 8; n++) {
    const step = hintStep(cur, obs);
    if (!step) return n;
    cur = step.ribbon;
  }
  throw new Error(`hint walk does not close from ${key(r)}`);
}

/* Levels and the seeded round ----------------------------------------------------------------- */

export const LEVELS: BandLevels = { school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } };

export const PATTERNS = ['dotted', 'striped', 'pebbled', 'wavy', 'checked'] as const;
export type Pattern = (typeof PATTERNS)[number];

export type Level = 1 | 2 | 3 | 4 | 5 | 6;

export interface Round {
  level: Level;
  /** Pattern per deposit, never two alike. */
  pattern: Record<Deposit, Pattern>;
  /** Index into the five-colour layer palette per deposit, never two alike. */
  colour: Record<Deposit, number>;
  side: 'left' | 'right';
  /** Small offsets (-1..1) for the cliff's outline. */
  outline: number[];
  opening: Card[];
  looks: LookId[];
  /** Level 2 only: what the sand hides. */
  truth: Truth;
  /** Levels 3–5: which rock cuts the other under the sand, and the pale rock's colour (never a layer's). */
  cross?: Cross;
  paleColour?: number;
  /** Level 5: the rock under the cap; it came later, so `cross` is derived from it. */
  hidden?: Rock;
}

/** The record a round opens on. `seed` is the crossing at level 4 and the hidden rock at level 5. */
export const openingObs = (level: Level, seed?: Cross | Rock): Obs =>
  level === 1
    ? LEVEL1_OBS
    : level === 2
      ? SAND_OBS
      : level === 3
        ? LEVEL3_OBS
        : level === 4
          ? level4Obs(seed as Cross)
          : level === 5
            ? level5Obs(seed as Rock, [])
            : LEVEL6_OBS;

/** Ribbons that need exactly two hints from the opening record: the round never opens nearly solved. */
export const openingSet = (level: Level, seed?: Cross | Rock): Ribbon[] =>
  ribbons(level).filter((r) => hintsToFit(r, openingObs(level, seed)) === 2);

export function makeRound(level: number, rng: Rng): Round {
  const lv: Level = level >= 6 ? 6 : level >= 5 ? 5 : level >= 4 ? 4 : level >= 3 ? 3 : level >= 2 ? 2 : 1;
  const pats = rng.shuffle([...PATTERNS]);
  const cols = rng.shuffle([0, 1, 2, 3, 4]);
  // Level 5 picks only the hidden rock: the truth is always open rock, hidden rock, then C.
  const hidden = lv === 5 ? rng.pick<Rock>(['X', 'Y']) : undefined;
  const cross = hidden ? crossOfHidden(hidden) : lv === 3 || lv === 4 ? rng.pick(CROSSES) : undefined;
  return {
    level: lv,
    pattern: { A: pats[0], B: pats[1], C: pats[2] },
    colour: { A: cols[0], B: cols[1], C: cols[2] },
    side: rng.chance(0.5) ? 'left' : 'right',
    outline: [0, 1, 2, 3, 4].map(() => rng.range(-1, 1)),
    opening: [...rng.pick(openingSet(lv, hidden ?? cross))],
    looks: rng.shuffle([...(lv === 6 ? LOOKS6 : lv === 5 ? LOOKS5 : lv >= 3 ? LOOKS3 : LOOKS)]),
    truth: rng.chance(0.5) ? 'cut' : 'covers',
    ...(lv >= 3 ? { paleColour: cols[3 + rng.int(0, 1)] } : {}),
    ...(cross ? { cross } : {}),
    ...(hidden ? { hidden } : {}),
  };
}

/* The round's steps and accounting ---------------------------------------------------------------- */

export type Step = 'order' | 'sure' | 'look' | 'again' | 'decide' | 'done';
export type Answer = 'yes' | 'unsure';
export type DecideChoice = 'look' | 'none';

export interface State {
  round: Round;
  step: Step;
  ribbon: Card[];
  record: RecordState;
  misses: number;
  hints: number;
  /** Wrong ribbons already counted, keyed `${record}:${ribbon}` (level 5: by the drifts brushed off). */
  counted: string[];
  /** Level 5: the drifts brushed off so far, in order. */
  brushed: Drift[];
  /** Level 6: look cards already committed. */
  looked: LookId[];
  stepMisses: number;
  /** The step's target has glowed (after two misses or a hint press). */
  glowed: boolean;
  /** Wrong looks already counted. */
  lookMissed: LookId[];
  sureMissed: boolean;
  /** Cards a hint moved, shown as helped. */
  helped: Card[];
}

export const obsOf = (s: State): Obs =>
  s.round.level === 6
    ? LEVEL6_OBS
    : s.round.level === 5
      ? level5Obs(s.round.hidden!, s.brushed)
      : s.round.level === 4
        ? level4Obs(s.round.cross!)
        : s.round.level === 3
          ? s.record === 'sand'
            ? LEVEL3_OBS
            : crossObs(s.round.cross!)
          : s.record === 'seen'
            ? LEVEL1_OBS
            : s.record === 'sand'
              ? SAND_OBS
              : sandOffObs(s.round.truth);

export function start(round: Round): State {
  return {
    round,
    step: 'order',
    ribbon: [...round.opening],
    record: round.level === 1 || round.level === 6 ? 'seen' : 'sand',
    misses: 0,
    hints: 0,
    counted: [],
    brushed: [],
    looked: [],
    stepMisses: 0,
    glowed: false,
    lookMissed: [],
    sureMissed: false,
    helped: [],
  };
}

/** Start again: the same seeded round; misses and hints are kept. */
export const restart = (s: State): State => ({ ...start(s.round), misses: s.misses, hints: s.hints });

export type Event =
  /** `still`: level 5's first look left two stories, so the question comes round again. */
  | { kind: 'fit'; last: boolean; still?: boolean }
  | { kind: 'wrong'; reason: Reason; counted: boolean }
  | { kind: 'sure-right' }
  | { kind: 'sure-wrong'; counted: boolean; other?: Ribbon }
  | { kind: 'decide-look' }
  | { kind: 'decide-none' }
  | { kind: 'look-wrong'; look: LookId; counted: boolean }
  | { kind: 'look-same'; look: LookId }
  | { kind: 'look-sand'; truth: Truth; stillFits: boolean }
  | { kind: 'look-cross'; cross: Cross; stillFits: boolean }
  | { kind: 'look-cap'; hidden: Rock; stillFits: boolean }
  | { kind: 'hint'; step: HintStep | null; counted: boolean }
  | { kind: 'glow' }
  | { kind: 'ignored' };

export interface Result {
  state: State;
  events: Event[];
}

const miss = (s: State, events: Event[]): State => {
  const stepMisses = s.stepMisses + 1;
  let { hints, glowed } = s;
  if (stepMisses >= 2 && !glowed) {
    glowed = true;
    hints += 1;
    events.push({ kind: 'glow' });
  }
  return { ...s, misses: s.misses + 1, stepMisses, hints, glowed };
};

/** A new step starts its own misses and glow; each *for sure?* gets its own counted wrong Yes. */
const nextStep = (s: State, step: Step): State => ({
  ...s,
  step,
  stepMisses: 0,
  glowed: false,
  ...(step === 'sure' ? { sureMissed: false } : {}),
});

/** The key a wrong ribbon is counted under: the record state, or at level 5 the drifts brushed off. */
const countKey = (s: State): string =>
  `${s.round.level === 5 ? [...s.brushed].sort().join('+') || 'none' : s.record}:${key(s.ribbon)}`;

/** Swap two slots. Never a miss. */
export function swap(s: State, i: number, j: number): State {
  if ((s.step !== 'order' && s.step !== 'again') || i === j) return s;
  const ribbon = [...s.ribbon];
  [ribbon[i], ribbon[j]] = [ribbon[j], ribbon[i]];
  return { ...s, ribbon };
}

export function check(s: State): Result {
  if (s.step !== 'order' && s.step !== 'again') return { state: s, events: [{ kind: 'ignored' }] };
  const reason = whyNot(s.ribbon, obsOf(s));
  if (!reason) {
    // Level 5: after one look two stories can still fit, so the question comes round again.
    const still = s.step === 'again' && fitting(obsOf(s)).length > 1;
    const last = s.step === 'again' && !still;
    return {
      state: nextStep(s, last ? 'done' : 'sure'),
      events: [{ kind: 'fit', last, ...(still ? { still } : {}) }],
    };
  }
  const k = countKey(s);
  if (s.counted.includes(k)) return { state: s, events: [{ kind: 'wrong', reason, counted: false }] };
  const events: Event[] = [{ kind: 'wrong', reason, counted: true }];
  const state = miss({ ...s, counted: [...s.counted, k] }, events);
  return { state, events };
}

export const rightAnswer = (s: State): Answer => (fitting(obsOf(s)).length === 1 ? 'yes' : 'unsure');

/** An order with the cliff's stack (A, B, C) that breaks a visible contact: the one the pet plays to show why only one fits. */
export const brokenNeighbour = (obs: Obs, level = 1): Ribbon | undefined => {
  if (level === 4) {
    const fit = fitting(obs)[0];
    return fit ? fit.map((c) => (c === 'X' ? 'Y' : c === 'Y' ? 'X' : c)) : undefined;
  }
  return RIBBONS.find((r) => whyNot(r, obs)?.rule === 'cut' || whyNot(r, obs)?.rule === 'cover');
};

export function answer(s: State, a: Answer): Result {
  if (s.step !== 'sure') return { state: s, events: [{ kind: 'ignored' }] };
  if (a === rightAnswer(s)) {
    return {
      state: nextStep(
        s,
        s.round.level === 1 || s.round.level === 4 ? 'done' : s.round.level === 6 ? 'decide' : 'look',
      ),
      events: [{ kind: 'sure-right' }],
    };
  }
  // A wrong Yes (levels 2–3) swaps to the other story that fits; a second wrong Yes swaps back, free. A wrong Not
  // enough to tell (levels 1, 4) shows one other order that keeps the stack but breaks a contact, and her ribbon stays.
  const other =
    a === 'yes'
      ? fitting(obsOf(s)).find((r) => !sameRibbon(r, s.ribbon))
      : brokenNeighbour(obsOf(s), s.round.level);
  const ribbon = a === 'yes' && other ? [...other] : s.ribbon;
  if (s.sureMissed)
    return { state: { ...s, ribbon }, events: [{ kind: 'sure-wrong', counted: false, other }] };
  const events: Event[] = [{ kind: 'sure-wrong', counted: true, other }];
  return { state: miss({ ...s, ribbon, sureMissed: true }, events), events };
}

/** Level 6: after Not enough to tell, she picks One more look (free) or No look can tell (closes the case). */
export function decide(s: State, choice: DecideChoice): Result {
  if (s.step !== 'decide') return { state: s, events: [{ kind: 'ignored' }] };
  if (choice === 'none') return { state: nextStep(s, 'done'), events: [{ kind: 'decide-none' }] };
  if (s.looked.length >= s.round.looks.length) return { state: s, events: [{ kind: 'ignored' }] };
  return { state: nextStep(s, 'look'), events: [{ kind: 'decide-look' }] };
}

/** The sand looks still open at level 5 (a brushed drift is gone). */
export const sandLooks = (s: State): LookId[] =>
  s.round.looks.filter((l) => {
    const d = driftOf(l);
    return d !== null && !s.brushed.includes(d);
  });

export function look(s: State, id: LookId): Result {
  if (s.step !== 'look') return { state: s, events: [{ kind: 'ignored' }] };
  if (s.round.level === 6) {
    if (s.looked.includes(id)) return { state: s, events: [{ kind: 'ignored' }] };
    const next = nextStep({ ...s, looked: [...s.looked, id] }, 'decide');
    return { state: next, events: [{ kind: 'look-same', look: id }] };
  }
  const drift = s.round.level === 5 ? driftOf(id) : null;
  if (drift && s.brushed.includes(drift)) return { state: s, events: [{ kind: 'ignored' }] };
  if (drift) {
    const brushed = [...s.brushed, drift];
    const next = nextStep({ ...s, brushed, record: brushed.length === 2 ? 'sand-off' : 'sand' }, 'again');
    const stillFits = fits(s.ribbon, obsOf(next));
    const hidden = s.round.hidden!;
    return {
      state: next,
      events: [
        drift === 'cross'
          ? { kind: 'look-cross', cross: s.round.cross!, stillFits }
          : { kind: 'look-cap', hidden, stillFits },
      ],
    };
  }
  if (id === decidingLook(s.round.level)) {
    const next = nextStep({ ...s, record: 'sand-off' }, 'again');
    const stillFits = fits(s.ribbon, obsOf(next));
    return {
      state: next,
      events: [
        s.round.level === 3
          ? { kind: 'look-cross', cross: s.round.cross!, stillFits }
          : { kind: 'look-sand', truth: s.round.truth, stillFits },
      ],
    };
  }
  if (s.lookMissed.includes(id))
    return { state: s, events: [{ kind: 'look-wrong', look: id, counted: false }] };
  const events: Event[] = [{ kind: 'look-wrong', look: id, counted: true }];
  return { state: miss({ ...s, lookMissed: [...s.lookMissed, id] }, events), events };
}

/** Show a hint: counts one hint per press that changes something. */
export function hint(s: State): Result {
  if (s.step === 'order' || s.step === 'again') {
    const step = hintStep(s.ribbon, obsOf(s));
    if (!step) return { state: s, events: [{ kind: 'hint', step: null, counted: false }] };
    const helped = s.helped.includes(step.card) ? s.helped : [...s.helped, step.card];
    return {
      state: { ...s, ribbon: step.ribbon, hints: s.hints + 1, helped },
      events: [{ kind: 'hint', step, counted: true }],
    };
  }
  if (s.step === 'look' && s.round.level === 6) {
    return {
      state: { ...nextStep(s, 'decide'), glowed: true, hints: s.hints + 1 },
      events: [{ kind: 'hint', step: null, counted: true }],
    };
  }
  if (s.step === 'sure' || s.step === 'look' || s.step === 'decide') {
    if (s.glowed) return { state: s, events: [{ kind: 'hint', step: null, counted: false }] };
    return {
      state: { ...s, glowed: true, hints: s.hints + 1 },
      events: [{ kind: 'hint', step: null, counted: true }],
    };
  }
  return { state: s, events: [{ kind: 'ignored' }] };
}

export const describeLevel = (level: number): string =>
  level >= 6
    ? 'Two rocks that never meet: say when no look can tell'
    : level >= 5
      ? 'Sand hides two places: look twice before you are sure'
      : level >= 4
        ? 'Sand on the cliff, one story fits: say when a hidden place changes nothing'
        : level >= 3
          ? 'Two dark rocks: find which one pushed in first'
          : level >= 2
            ? 'Two stories fit: find the look that tells them apart'
            : 'Put four rock events in the order the cliff shows';
