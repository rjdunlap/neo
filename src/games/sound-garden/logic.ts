import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Sound Garden, after Electroplankton: a garden of creatures that sing when touched. The
 * ladder turns play into listening: high or low, fast or slow, going up or down, and
 * echoing a woodpecker's rhythm on a drum.
 */
export type GardenMode =
  'play' | 'highlow' | 'fastslow' | 'updown' | 'updownsame' | 'echo' | 'mix' | 'sing' | 'copy';
export type Ask = 'highlow' | 'fastslow' | 'updown' | 'updownsame';
export type Answer = 'high' | 'low' | 'fast' | 'slow' | 'up' | 'down' | 'same';

export interface GardenPlan {
  mode: GardenMode;
  rounds: number;
  name: string;
  big?: boolean;
}

/** Plans keyed by stable level ID, so a new level can be placed anywhere in a band's order without renumbering. */
export const PLANS: Record<number, GardenPlan> = {
  1: { mode: 'play', rounds: 12, name: 'Tap the garden friends to hear them sing' },
  2: { mode: 'highlow', rounds: 5, name: 'High or low? Bird or frog' },
  3: { mode: 'fastslow', rounds: 5, name: 'Fast or slow? Bunny or turtle' },
  4: { mode: 'updown', rounds: 5, name: 'Does the tune go up or down?' },
  5: { mode: 'echo', rounds: 4, name: "Echo the woodpecker's rhythm on the drum" },
  6: { mode: 'mix', rounds: 6, name: 'Mixed listening: high or low, fast or slow, up or down' },
  8: { mode: 'play', big: true, rounds: 12, name: 'One big friend: tap anywhere to hear a singer' },
  9: { mode: 'sing', rounds: 12, name: 'Sing Higher: drag a singer up and down to make twelve notes' },
  10: { mode: 'copy', rounds: 6, name: 'Copy the shape: sing two- then three-note directions' },
  7: { mode: 'updownsame', rounds: 6, name: 'Does the tune go up, down or stay the same?' },
};

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 8, order: [8, 1] },
  toddler: { min: 1, max: 2 },
  preschool: { min: 2, max: 9, order: [2, 3, 4, 9] },
  prek: { min: 3, max: 10, order: [3, 4, 5, 6, 7, 9, 10] },
};

export const LEVEL_IDS = Object.keys(PLANS).map(Number);

export const planFor = (level: number) =>
  PLANS[level] ?? PLANS[Math.min(Math.max(...LEVEL_IDS), Math.max(1, Math.round(level)))];

export const CHOICES: Record<Ask, Answer[]> = {
  highlow: ['high', 'low'],
  fastslow: ['fast', 'slow'],
  updown: ['up', 'down'],
  updownsame: ['up', 'down', 'same'],
};

/** An instrument the bush can sing with; the drum has no pitch, so its step is only kept for the record. */
export type Voice = 'marimba' | 'bell' | 'pluck' | 'drum';

/** One note of a sound: seconds from the start, a pentatonic scale step (`src/audio/notes.ts`) and the instrument. */
export interface Note {
  at: number;
  step: number;
  voice: Voice;
}

/** A sound and the seconds it lasts, measured to where the next note would fall (so fast and slow fill the same span). */
export interface Sound {
  notes: Note[];
  span: number;
}

export interface Question {
  ask: Ask;
  answer: Answer;
  /**
   * The sound for each choice, built together so they differ only in what is asked: the same instrument and span, and for
   * fast or slow the same step. The bush plays `sounds[answer]`; a replay plays the same notes again.
   */
  sounds: Record<Answer, Sound>;
}

/** The pitched voices a question can use; fast or slow may also use the drum, the bunny's own patter. */
export const PITCHED: Voice[] = ['marimba', 'bell', 'pluck'];
/** Lowest and highest steps a low or high note can take, and the least distance between a question's two notes. */
export const LOW_STEPS = [-4, 2] as const;
export const HIGH_STEPS = [6, 12] as const;
export const MIN_APART = 5;
/** High or low: three repeats of the note. */
export const HIGHLOW_GAP = 0.38;
/** Fast or slow: both fill the same two seconds, fast with twice the beats. */
export const TEMPO_SPAN = 2;
export const FAST_BEATS = 8;
export const SLOW_BEATS = 4;
/** Up or down: 3 to 5 notes, each one or two scale steps from the last, within these steps. */
export const TUNE_STEPS = [-2, 12] as const;
export const TUNE_GAP = 0.34;

const repeat = (step: number, voice: Voice, count: number, gap: number): Sound => ({
  notes: Array.from({ length: count }, (_, i) => ({ at: i * gap, step, voice })),
  span: count * gap,
});

/** The matching sounds for a question, from the seeded RNG. */
export function makeSounds(ask: Ask, rng: Rng): Record<Answer, Sound> {
  const out = {} as Record<Answer, Sound>;
  if (ask === 'highlow') {
    const voice = rng.pick(PITCHED);
    const low = rng.int(LOW_STEPS[0], LOW_STEPS[1]);
    const high = rng.int(Math.max(HIGH_STEPS[0], low + MIN_APART), HIGH_STEPS[1]);
    out.high = repeat(high, voice, 3, HIGHLOW_GAP);
    out.low = repeat(low, voice, 3, HIGHLOW_GAP);
  } else if (ask === 'fastslow') {
    const voice = rng.pick([...PITCHED, 'drum'] as Voice[]);
    const step = rng.int(0, 7);
    out.fast = repeat(step, voice, FAST_BEATS, TEMPO_SPAN / FAST_BEATS);
    out.slow = repeat(step, voice, SLOW_BEATS, TEMPO_SPAN / SLOW_BEATS);
  } else {
    const voice = rng.pick(PITCHED);
    const length = rng.int(3, ask === 'updownsame' ? 4 : 5);
    const rises = Array.from({ length: length - 1 }, () => rng.int(1, 2));
    const climb = rises.reduce((a, b) => a + b, 0);
    let step = rng.int(TUNE_STEPS[0], TUNE_STEPS[1] - climb);
    const steps = [step, ...rises.map((r) => (step += r))];
    const at = (i: number) => i * TUNE_GAP;
    out.up = { notes: steps.map((s, i) => ({ at: at(i), step: s, voice })), span: length * TUNE_GAP };
    if (ask === 'updownsame') out.same = repeat(steps[0], voice, length, TUNE_GAP);
    out.down = {
      notes: [...steps].reverse().map((s, i) => ({ at: at(i), step: s, voice })),
      span: length * TUNE_GAP,
    };
  }
  return out;
}

/** Listening questions: balanced answers, never the same answer three times running. */
export function makeQuestions(plan: GardenPlan, rng: Rng): Question[] {
  if (plan.mode === 'play' || plan.mode === 'echo' || plan.mode === 'sing' || plan.mode === 'copy') return [];
  const asks: Ask[] =
    plan.mode === 'mix'
      ? rng
          .shuffle(['highlow', 'fastslow', 'updown', 'highlow', 'fastslow', 'updown'] as Ask[])
          .slice(0, plan.rounds)
      : Array(plan.rounds).fill(plan.mode);
  const out: Question[] = [];
  for (const ask of asks) {
    const choices = CHOICES[ask];
    const lastTwo = out.slice(-2).map((q) => q.answer);
    let answer = rng.pick(choices);
    if (lastTwo.length === 2 && lastTwo.every((x) => x === answer)) {
      const others = choices.filter((c) => c !== answer);
      // Keep the original binary questions' RNG sequence; only three choices need another draw.
      answer = others.length === 1 ? others[0] : rng.pick(others);
    }
    out.push({ ask, answer, sounds: makeSounds(ask, rng) });
  }
  return out;
}

/** A rhythm is the gaps between taps: short or long. */
export type Gap = 'S' | 'L';
export const GAP_SECONDS: Record<Gap, number> = { S: 0.32, L: 0.72 };

/** Original shared pool: Rhythm Neighbors builds its own twelve replies from these eight. */
export const RHYTHMS: Gap[][] = [
  ['S'],
  ['L'],
  ['S', 'S'],
  ['L', 'S'],
  ['S', 'L'],
  ['S', 'S', 'S'],
  ['L', 'S', 'S'],
  ['S', 'S', 'L'],
];
/** Sound Garden's twelve rhythms, from two taps up to five. */
export const ECHO_RHYTHMS: Gap[][] = [
  ...RHYTHMS,
  ['L', 'S', 'L'],
  ['S', 'L', 'S'],
  ['S', 'L', 'S', 'L'],
  ['L', 'S', 'L', 'S'],
];

export function makeRhythms(rounds: number, rng: Rng): Gap[][] {
  // Two/three taps first, then four, then five. Draw without replacement.
  const easy = rng.shuffle(ECHO_RHYTHMS.filter((r) => r.length <= 2));
  const middle = rng.shuffle(ECHO_RHYTHMS.filter((r) => r.length === 3));
  const last = rng.pick(ECHO_RHYTHMS.filter((r) => r.length === 4));
  return [...easy.slice(0, 2), ...middle].slice(0, Math.max(0, rounds - 1)).concat(rounds > 0 ? [last] : []);
}

// Dot positions use elapsed sound time, so their spacing exactly follows the heard gaps.
export function echoDots(pattern: Gap[]): number[] {
  let at = 0;
  return [0, ...pattern.map((g) => (at += GAP_SECONDS[g] * 100))];
}

/**
 * Did the taps echo the rhythm? The tap count must match. Little hands aren't metronomes, so
 * gaps are only compared with each other: a long gap must be clearly longer than a short one,
 * and gaps that should match must be roughly alike.
 */
export function judgeEcho(pattern: Gap[], taps: number[]): boolean {
  if (taps.length !== pattern.length + 1) return false;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]);
  if (gaps.some((g) => g > 2.5)) return false;
  for (let i = 0; i < gaps.length; i++) {
    for (let j = 0; j < gaps.length; j++) {
      if (pattern[i] === 'L' && pattern[j] === 'S' && gaps[i] < gaps[j] * 1.35) return false;
      if (pattern[i] === pattern[j] && gaps[i] > gaps[j] * 1.8) return false;
    }
  }
  return true;
}

/** Every singer that can stand in the free-play garden: the four answer pictures of the listening levels, the bell and the woodpecker. */
export const SINGERS = ['bird', 'frog', 'bunny', 'turtle', 'bell', 'woodpecker'] as const;
export type Singer = (typeof SINGERS)[number];
/** How many singers stand in the garden each round. */
export const CAST_SIZE = 5;

/** A round's garden: a seeded five of the six, in a seeded standing order, so the garden changes but every answer picture is met over a few rounds. */
export const makeCast = (rng: Rng): Singer[] => rng.shuffle([...SINGERS]).slice(0, CAST_SIZE);

/** The singer the demonstration touches for the next tap: each of the round's cast in turn, so the garden is heard whole. */
export const singerToTap = (cast: readonly Singer[], played: number) => cast[played % cast.length];

/** The sound a singer makes: a bird's chirp, a pitched ribbit, a drum beat, a wooden tock, a bell or a woodpecker's knock. */
export type Call = 'chirp' | 'ribbit' | 'drum' | 'tock' | 'bell' | 'knock';

/** What a singer sings on one tap: its call at each beat (seconds from the touch) on a pentatonic step, unpitched calls keeping step 0. */
export interface Song {
  call: Call;
  beats: { at: number; step: number }[];
}

/** The bell's little tune, one note a tap. */
export const BELL_STEPS = [5, 7, 9, 7, 10];
/** The frog's low steps, alternating, well under the bird's 10–13 as in the high-or-low level. */
export const FROG_STEPS = [-3, -4];
/** The bunny pats four quick beats and the turtle plods two slow ones over the same second, the fast-or-slow level's tempos. */
export const PATTER_BEATS = 4;
export const PLOD_BEATS = 2;

const beats = (count: number, gap: number, step = 0) =>
  Array.from({ length: count }, (_, i) => ({ at: i * gap, step }));

/**
 * Each singer sings its listening role, so the answer pictures of levels 2 and 3 are heard before they are asked about: the bird high,
 * the frog low, the bunny fast and the turtle slow (the same beat gaps as the fast-or-slow level's).
 */
export function songFor(singer: Singer, tap: number): Song {
  switch (singer) {
    case 'bird':
      return { call: 'chirp', beats: beats(1, 0, 10 + (tap % 4)) };
    case 'frog':
      return { call: 'ribbit', beats: beats(1, 0, FROG_STEPS[tap % FROG_STEPS.length]) };
    case 'bunny':
      return { call: 'drum', beats: beats(PATTER_BEATS, TEMPO_SPAN / FAST_BEATS) };
    case 'turtle':
      return { call: 'tock', beats: beats(PLOD_BEATS, TEMPO_SPAN / SLOW_BEATS) };
    case 'bell':
      return { call: 'bell', beats: beats(1, 0, BELL_STEPS[tap % BELL_STEPS.length]) };
    default:
      return { call: 'knock', beats: beats(1, 0) };
  }
}

/** The tiles show every choice in order, including the third, flat path. */
export const tileFor = (q: Question): number => CHOICES[q.ask].indexOf(q.answer);

/**
 * The seconds the demonstration's hand rests after a drum tap so that the next tap makes a short or a long gap. The hand needs at least
 * `minGap` seconds to lift, come back and press (`MIN_TAP_GAP`), slower than the game's own short gap, so the whole echo is slowed together:
 * `judgeEcho` only compares long gaps with short ones, so a long gap 1.7 times a short one is a clear long and a short is a short, and
 * every gap is the same as the others of its kind.
 */
export function echoRest(gap: Gap, minGap: number): number {
  const short = minGap + 0.05;
  return gap === 'S' ? 0.05 : short * 1.7 - minGap;
}

/** Four songs with one friend before the next takes the stage. */
export const bigSingerIndex = (played: number, castSize: number) => Math.floor(played / 4) % castSize;

/** Broad lap touch field, leaving the shell's corner controls and companion clear. */
export function bigTouch(x: number, y: number, w: number, h: number): boolean {
  return (
    x >= 0 &&
    y >= 0 &&
    x <= w &&
    y <= h &&
    !(y < 160 && (x < 180 || x > w - 180)) &&
    !(x < 300 && y > h - 300)
  );
}

/** Touch radii: an answer tile, the replay bush, a singer, the woodpecker's tree and the echo drum. */
export const TILE_R = 130;
export const BUSH_R = 130;
export const SINGER_R = 100;
export const WOODPECKER_R = 140;
export const DRUM_R = 150;

type At = { x: number; y: number };

/**
 * Where Sound Garden's things stand on a `vw` × `vh` view (chunk 31, docs/definitions/phone-portrait.md). Sideways, as
 * always. On an upright phone three answer tiles stand two over one (three in a row would overlap), and the echo drum
 * moves up off the woodpecker's tree, which stands right of the guide's corner.
 */
export function gardenSpots(vw: number, vh: number, upright = false) {
  return {
    bush: { x: vw / 2, y: vh * 0.27 },
    woodpecker: { x: vw * (upright ? 0.42 : 0.3), y: vh - 90 },
    drum: upright ? { x: vw * 0.7, y: vh - 480 } : { x: vw * 0.68, y: vh - 200 },
    /** `n` answer tiles; a high-or-low pair stands at its pitch, the high one higher. */
    tiles(n: number, high: boolean): At[] {
      if (n === 3)
        return upright
          ? [
              { x: vw * 0.3, y: vh * 0.58 },
              { x: vw * 0.7, y: vh * 0.58 },
              { x: vw * 0.5, y: vh * 0.58 + 2 * TILE_R + 20 },
            ]
          : [0, 1, 2].map((i) => ({ x: vw * (0.24 + i * 0.26), y: vh * 0.65 }));
      return [
        { x: vw * 0.33, y: vh * 0.68 - (high ? 40 : 0) },
        { x: vw * 0.67, y: vh * 0.68 + (high ? 40 : 0) },
      ];
    },
    singers(n: number): At[] {
      return Array.from({ length: n }, (_, i) => ({
        x: 200 + ((vw - 300) * i) / Math.max(1, n - 1),
        y: vh * (i % 2 ? 0.72 : 0.5),
      }));
    },
  };
}
