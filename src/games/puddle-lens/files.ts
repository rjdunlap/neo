import type { Rng } from '../../engine/random';
import { ART_R, STOP4_ZOOM, STOPS, SWIMMER_LENGTH, type Stop, type Swimmer } from './basics';
import { CANDIDATES, pathFor, sameSet, type CandidateId, type Evidence, type Motion } from './cells';

/** Puddle Lens levels 9–12: the slide files (name the slide, measure it, open cases, move the slide). */

// ----- levels 9 and 11: slide files (name the slide, open cases) -----

/**
 * The samples a case folder can hold or name. Each row restates the built evidence of the sample it reuses (`CANDIDATES`,
 * `WALL_SLIDES`, `SORT_SAMPLES`), so one comparison serves every case. Nothing shows at stops 1–2 on any row.
 */
export type FileSampleId =
  | 'swimmer'
  | 'green-ball'
  | 'silt'
  | 'mud-speck'
  | 'bubble'
  | 'onion-skin'
  | 'cheek-cells'
  | 'sand-grain'
  | 'cork'
  | 'red-onion'
  | 'tiny-living'
  | 'tiny-clay';

/**
 * The samples a card can name: the sand grain is measured and never a card, and red onion skin is named by the onion-skin card
 * (living plant cells), since its colour is never a clue.
 */
export type FileCardId = Exclude<FileSampleId, 'sand-grain' | 'red-onion'>;
/**
 * What a slide can be. `tiny-dot` is the unknown of an open case: it shows what the two tiny rows show (they are identical), and
 * the model holds no hidden truth about which of them it is.
 */
export type FileUnknownId =
  | 'swimmer'
  | 'green-ball'
  | 'silt'
  | 'bubble'
  | 'onion-skin'
  | 'cheek-cells'
  | 'cork'
  | 'red-onion'
  | 'tiny-dot';

export interface FileSample {
  id: FileSampleId;
  /** Evidence at stops 1–4 (index 0 is stop 1). Colour and motion are drawn and are never evidence. */
  evidence: readonly (readonly Evidence[])[];
  motion: Motion;
}

/** The file samples (the definition's table, the built rows). */
export const FILE_SAMPLES: Record<FileSampleId, FileSample> = {
  swimmer: {
    id: 'swimmer',
    evidence: [[], [], ['edge', 'inside'], ['edge', 'inside', 'hairs']],
    motion: 'swims',
  },
  'green-ball': { id: 'green-ball', evidence: [[], [], [], ['edge', 'inside']], motion: 'still' },
  silt: { id: 'silt', evidence: [[], [], [], ['ragged']], motion: 'still' },
  'mud-speck': { id: 'mud-speck', evidence: [[], [], ['ragged'], ['ragged']], motion: 'drifts' },
  bubble: { id: 'bubble', evidence: [[], [], ['edge', 'empty'], ['edge', 'empty']], motion: 'drifts' },
  'onion-skin': { id: 'onion-skin', evidence: [[], [], ['wall'], ['wall', 'inside']], motion: 'still' },
  'cheek-cells': {
    id: 'cheek-cells',
    evidence: [[], [], ['soft-edge', 'inside'], ['soft-edge', 'inside']],
    motion: 'still',
  },
  'sand-grain': { id: 'sand-grain', evidence: [[], [], ['cracks'], ['cracks']], motion: 'still' },
  // Level 11. Cork is walls with nothing inside any box: cells that are no longer alive (a stated simplification, said of the
  // whole slide). Red onion skin is onion skin in another colour. The two tiny rows are the same in every column.
  cork: { id: 'cork', evidence: [[], [], ['wall'], ['wall', 'empty']], motion: 'still' },
  'red-onion': { id: 'red-onion', evidence: [[], [], ['wall'], ['wall', 'inside']], motion: 'still' },
  'tiny-living': { id: 'tiny-living', evidence: [[], [], [], ['dot']], motion: 'drifts' },
  'tiny-clay': { id: 'tiny-clay', evidence: [[], [], [], ['dot']], motion: 'drifts' },
};
export const FILE_SAMPLE_IDS = Object.keys(FILE_SAMPLES) as FileSampleId[];

export const fileEvidenceAt = (s: FileSampleId, stop: Stop): readonly Evidence[] =>
  FILE_SAMPLES[s].evidence[stop - 1];

/** What an unknown slide shows at a stop. The tiny dot shows what both tiny rows show. */
export const unknownEvidenceAt = (u: FileUnknownId, stop: Stop): readonly Evidence[] =>
  fileEvidenceAt(u === 'tiny-dot' ? 'tiny-living' : u, stop);

/** How an unknown moves (drawn, never evidence). */
export const unknownMotion = (u: FileUnknownId): Motion =>
  FILE_SAMPLES[u === 'tiny-dot' ? 'tiny-living' : u].motion;

export type NameCaseId = 'N1' | 'N2' | 'N3' | 'N4' | 'N5' | 'N6';
export type OpenCaseId = 'O1' | 'O2' | 'O3' | 'O4' | 'O5';
export type FileCaseId = NameCaseId | OpenCaseId;

/**
 * A case: an unknown slide and three field-guide cards. At level 9 one card is the unknown's own row; at level 11 the tiny dot
 * has two cards that fit it at every stop, and red onion skin is named by the onion-skin card.
 */
export interface FileCase {
  id: FileCaseId;
  unknown: FileUnknownId;
  candidates: readonly [FileCardId, FileCardId, FileCardId];
  /** The dot wobbles about its drift path (O2): movement that still proves nothing. */
  jiggles?: boolean;
}

/** The cases (the definition's table, row for row): N1–N6 are level 9's, O1–O5 level 11's. */
export const FILE_CASES: Record<FileCaseId, FileCase> = {
  N1: { id: 'N1', unknown: 'green-ball', candidates: ['green-ball', 'silt', 'bubble'] },
  N2: { id: 'N2', unknown: 'bubble', candidates: ['bubble', 'swimmer', 'mud-speck'] },
  N3: { id: 'N3', unknown: 'cheek-cells', candidates: ['cheek-cells', 'onion-skin', 'swimmer'] },
  N4: { id: 'N4', unknown: 'onion-skin', candidates: ['onion-skin', 'cheek-cells', 'mud-speck'] },
  N5: { id: 'N5', unknown: 'silt', candidates: ['silt', 'green-ball', 'swimmer'] },
  N6: { id: 'N6', unknown: 'swimmer', candidates: ['swimmer', 'bubble', 'green-ball'] },
  O1: { id: 'O1', unknown: 'tiny-dot', candidates: ['tiny-living', 'tiny-clay', 'bubble'] },
  O2: { id: 'O2', unknown: 'tiny-dot', candidates: ['tiny-living', 'tiny-clay', 'swimmer'], jiggles: true },
  O3: { id: 'O3', unknown: 'cork', candidates: ['cork', 'onion-skin', 'cheek-cells'] },
  O4: { id: 'O4', unknown: 'red-onion', candidates: ['onion-skin', 'cork', 'cheek-cells'] },
  O5: { id: 'O5', unknown: 'green-ball', candidates: ['green-ball', 'tiny-living', 'silt'] },
};
/** Level 9's cases. */
export const FILE_CASE_IDS: readonly NameCaseId[] = ['N1', 'N2', 'N3', 'N4', 'N5', 'N6'];
/** Level 11's cases. */
export const OPEN_CASE_IDS: readonly OpenCaseId[] = ['O1', 'O2', 'O3', 'O4', 'O5'];

/** The cards the view has not ruled out: those whose evidence at this stop equals the unknown's. Never grows as the stop rises. */
export function survivors(c: FileCase, stop: Stop): FileCardId[] {
  const seen = unknownEvidenceAt(c.unknown, stop);
  return c.candidates.filter((id) => sameSet(fileEvidenceAt(id, stop), seen));
}

/** The lowest stop that leaves one card standing, or the closest stop, where an open case is closed as not enough evidence. */
export const closingStop = (c: FileCase): Stop => STOPS.find((s) => survivors(c, s).length === 1) ?? 4;

/** An open case: no stop on this lens leaves one card standing. */
export const isOpenCase = (c: FileCase): boolean => survivors(c, 4).length > 1;

/** What closes the file at its closing stop: the one card left standing, or can't tell (not enough evidence) on an open case. */
export const rightClose = (c: FileCase): FileAnswer => {
  const standing = survivors(c, 4);
  return standing.length === 1 ? standing[0] : 'cant-tell';
};

export type FileSeeLine =
  | 'lens.file.see.only-dot'
  | 'lens.file.see.dot'
  | 'lens.file.see.walls-empty'
  | 'lens.file.see.walls-inside'
  | 'lens.look.inside'
  | 'lens.look.empty'
  | 'lens.look.ragged'
  | 'lens.wall.see.wall'
  | 'lens.wall.see.soft'
  | 'lens.see.cracks';

/** What the view of a sample shows at a stop (a ruled-out card, and Show a hint), never the verdict. */
export function fileSeeLine(s: FileSampleId, stop: Stop): FileSeeLine {
  const ev = fileEvidenceAt(s, stop);
  if (ev.includes('wall') && ev.includes('empty')) return 'lens.file.see.walls-empty';
  if (ev.includes('dot')) return 'lens.file.see.dot';
  if (ev.includes('wall')) return 'lens.wall.see.wall';
  if (ev.includes('soft-edge')) return 'lens.wall.see.soft';
  if (ev.includes('empty')) return 'lens.look.empty';
  if (ev.includes('inside')) return 'lens.look.inside';
  if (ev.includes('ragged')) return 'lens.look.ragged';
  if (ev.includes('cracks')) return 'lens.see.cracks';
  return 'lens.file.see.only-dot';
}

/**
 * What the view of a case's unknown shows at a stop. Where a cork card is on the table, onion skin's closest view is told apart
 * by what is inside each box (the walls alone fit both cards).
 */
export function caseSeeLine(c: FileCase, stop: Stop): FileSeeLine {
  const ev = unknownEvidenceAt(c.unknown, stop);
  if (ev.includes('wall') && ev.includes('inside') && c.candidates.includes('cork'))
    return 'lens.file.see.walls-inside';
  return fileSeeLine(c.unknown === 'tiny-dot' ? 'tiny-living' : c.unknown, stop);
}

export type FileAnswer = FileCardId | 'cant-tell';
export type FileVerdict =
  | { result: 'free'; line: 'lens.could-be' | 'lens.right-for-now' | 'lens.file.see.clear' }
  | { result: 'right'; line: `lens.file.yes.${Exclude<FileUnknownId, 'tiny-dot'> | 'open'}` }
  | { result: 'miss'; line: 'lens.file.can-tell-now' | 'lens.file.see.clear' | FileSeeLine };

/**
 * A card the view has ruled out is a miss at any stop. While more than one card stands, below the closest stop, naming any of them
 * is free (the same line for a true and a false guess, never an answer key) and can't tell yet is right for now. With one card
 * standing, naming it closes the file and can't tell yet is a miss. At the closest stop with more than one card still standing (an
 * open case), can't tell closes the file as not enough evidence, and naming either card is a miss: the view cannot say which.
 */
export function judgeCase(c: FileCase, stop: Stop, answer: FileAnswer): FileVerdict {
  const standing = survivors(c, stop);
  if (answer !== 'cant-tell' && !standing.includes(answer))
    return { result: 'miss', line: caseSeeLine(c, stop) };
  if (standing.length > 1) {
    if (stop === 4)
      return answer === 'cant-tell'
        ? { result: 'right', line: 'lens.file.yes.open' }
        : { result: 'miss', line: caseSeeLine(c, stop) };
    return answer === 'cant-tell'
      ? { result: 'free', line: 'lens.right-for-now' }
      : { result: 'free', line: 'lens.could-be' };
  }
  if (answer === 'cant-tell') return { result: 'miss', line: 'lens.file.can-tell-now' };
  return { result: 'right', line: `lens.file.yes.${c.unknown as Exclude<FileUnknownId, 'tiny-dot'>}` };
}

/** A file in a round: its case, the seeded order of its three cards, and the unknown's path in the water. */
export interface SlideFile {
  case: FileCase;
  cards: FileCardId[];
  path: Swimmer;
}

/** How far a file's unknown sits from the middle of the view, in drop units. */
export const FILE_SPOT = 0.1;

/**
 * Three files: no unknown twice, and at least one that closes only at the closest stop. The authored round is the bubble, the silt,
 * then the cheek cells (N2, N5, N3). Seeded: the cases, their order, the order of the cards, and positions.
 */
export function fileRoundFor(rng: Rng, authored: boolean): SlideFile[] {
  let ids: FileCaseId[];
  if (authored) ids = ['N2', 'N5', 'N3'];
  else
    for (;;) {
      ids = rng.shuffle([...FILE_CASE_IDS]).slice(0, 3);
      if (ids.some((id) => closingStop(FILE_CASES[id]) === 4)) break;
    }
  return ids.map((id) => filed(rng, FILE_CASES[id]));
}

const filed = (rng: Rng, c: FileCase): SlideFile => ({
  case: c,
  cards: rng.shuffle([...c.candidates]),
  path: pathFor(rng, unknownMotion(c.unknown), 0, FILE_SPOT),
});

/**
 * Level 11, three files from O1–O5 with one or two open cases (never none, never all three), so closing a file as not enough
 * evidence is neither automatic nor absent. The authored round is the cork, the drifting dot, then the green ball (O3, O1, O5).
 */
export function openRoundFor(rng: Rng, authored: boolean): SlideFile[] {
  let ids: OpenCaseId[];
  if (authored) ids = ['O3', 'O1', 'O5'];
  else
    for (;;) {
      ids = rng.shuffle([...OPEN_CASE_IDS]).slice(0, 3);
      const open = ids.filter((id) => isOpenCase(FILE_CASES[id])).length;
      if (open >= 1 && open <= 2) break;
    }
  return ids.map((id) => filed(rng, FILE_CASES[id]));
}

// ----- level 12: move the slide (the stage) -----

/** The three spots of a slide in a row; every file starts with the middle under the microscope. */
export type Spot = 'left' | 'middle' | 'right';
export const SPOTS: readonly Spot[] = ['left', 'middle', 'right'];
/** Where a staged unknown can lie: never the middle, so the first microscope view is always plain water. */
export type Side = Exclude<Spot, 'middle'>;
export const SIDES: readonly Side[] = ['left', 'right'];
export const FIRST_SPOT: Spot = 'middle';

/** The spot one press of an arrow leads to, or null at the end of the slide. */
export const stepSpot = (spot: Spot, dir: Side): Spot | null => {
  const i = SPOTS.indexOf(spot) + (dir === 'left' ? -1 : 1);
  return i < 0 || i >= SPOTS.length ? null : SPOTS[i];
};

/**
 * The staged cases: the nine level 9 and 11 cases whose drawings fit one spot. Cork and red onion skin (O3, O4) are sheets that
 * fill the whole slide, so they are never staged.
 */
export type StagedCaseId = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8' | 'S9';
export const STAGED_CASES: Record<StagedCaseId, FileCaseId> = {
  S1: 'N1',
  S2: 'N2',
  S3: 'N3',
  S4: 'N4',
  S5: 'N5',
  S6: 'N6',
  S7: 'O1',
  S8: 'O2',
  S9: 'O5',
};
export const STAGED_CASE_IDS = Object.keys(STAGED_CASES) as StagedCaseId[];

/** A staged case: a case plus the spot its unknown lies in. The other two spots are plain water. */
export interface Staged {
  case: FileCase;
  at: Side;
}
/** A level-12 file: a slide file whose unknown lies left or right of the middle. */
export interface StagedFile extends SlideFile, Staged {}

/**
 * What the microscope view shows: at stops 1–2 the whole drop (the built evidence, none), at stops 3–4 the unknown's evidence on its
 * own spot and `clear` (nothing in this part of the slide) anywhere else. `clear` is not "no evidence yet": it means the thing is not
 * in view.
 */
export function viewAt(s: Staged, stop: Stop, spot: Spot): readonly Evidence[] | 'clear' {
  if (stop >= 3 && spot !== s.at) return 'clear';
  return unknownEvidenceAt(s.case.unknown, stop);
}

/** An empty part of the slide rules nothing out: on a `clear` view every card still stands. */
export function survivorsAt(s: Staged, stop: Stop, spot: Spot): FileCardId[] {
  return viewAt(s, stop, spot) === 'clear' ? [...s.case.candidates] : survivors(s.case, stop);
}

/**
 * The built judge on the thing's spot (and at stops 1–2, which show the whole drop). On plain water the view holds no evidence, so
 * every press is free and says to move the slide, except closing the file as not enough evidence at the closest stop: that is a
 * miss, because "nothing here" is not "not enough evidence".
 */
export function judgeStaged(s: Staged, stop: Stop, spot: Spot, answer: FileAnswer): FileVerdict {
  if (viewAt(s, stop, spot) !== 'clear') return judgeCase(s.case, stop, answer);
  if (answer === 'cant-tell' && stop === 4) return { result: 'miss', line: 'lens.file.see.clear' };
  return { result: 'free', line: 'lens.file.see.clear' };
}

/** The stop to scan the slide at: the first microscope stop, which sees the most of it. */
export const SCAN_STOP: Stop = 3;

/** Show a hint at level 12: move toward the thing while it is not in view, then turn to the stop that closes the file. */
export type StagedHelp = { do: 'move'; toward: Side } | { do: 'turn'; stop: Stop };
export function stagedHelp(s: Staged, spot: Spot): StagedHelp {
  if (spot !== s.at)
    return { do: 'move', toward: SPOTS.indexOf(s.at) < SPOTS.indexOf(spot) ? 'left' : 'right' };
  return { do: 'turn', stop: closingStop(s.case) };
}

/**
 * Level 12, three files from S1–S9: no unknown twice, at most one open case, and at least one that closes only at the closest stop.
 * Each unknown lies left or right by seed. The authored round is the bubble at the right, the drifting dot at the left, then the
 * green ball at the right (S2, S7, S1).
 */
export function stagedRoundFor(rng: Rng, authored: boolean): StagedFile[] {
  if (authored)
    return (
      [
        ['S2', 'right'],
        ['S7', 'left'],
        ['S1', 'right'],
      ] as const
    ).map(([id, at]) => ({ ...filed(rng, FILE_CASES[STAGED_CASES[id]]), at }));
  for (;;) {
    const ids = rng.shuffle([...STAGED_CASE_IDS]).slice(0, 3);
    const cases = ids.map((id) => FILE_CASES[STAGED_CASES[id]]);
    if (new Set(cases.map((c) => c.unknown)).size < 3) continue;
    if (cases.filter(isOpenCase).length > 1) continue;
    if (!cases.some((c) => closingStop(c) === 4)) continue;
    return cases.map((c) => ({ ...filed(rng, c), at: rng.pick(SIDES) }));
  }
}

/** How far the jiggling dot strays from its drift path, in art units. */
export const JIGGLE_MAX = 6;
/** The jiggling dot's wobble about its drift path at time `t`, in art units: small, slow enough to keep under the speed limit. */
export const jiggleAt = (phase: number, t: number) => ({
  x: 2.8 * Math.sin(1.3 * t + phase) + 1.4 * Math.sin(2.1 * t + phase * 1.7),
  y: 2.8 * Math.sin(1.5 * t + phase * 0.6) + 1.4 * Math.sin(1.9 * t + phase * 2.3),
});

// ----- level 10: slide files (measure it) -----

/** A swimmer's body length in art units at stop 3 (stop 4 draws it `STOP4_ZOOM` times as long), and the green ball's radius at stop 4. */
export const SWIMMER_ART_LEN = SWIMMER_LENGTH * ART_R;
export const GREEN_BALL_R = 44;

/** The things measured at level 10 (the cheek cell is left out: no source for its length was opened). */
export type MeasuredId = 'swimmer' | 'green-ball' | 'sand-grain';

export interface Measured {
  id: MeasuredId;
  /** The length the drawing stands for, in micrometres, and the sourced range it lies in. */
  microns: number;
  range: readonly [number, number];
  /** How long it is drawn at stops 1–4, in art units; 0 where it shows no evidence yet. The art draws from this row. */
  drawn: readonly [number, number, number, number];
}

/** The measured samples (the definition's table). The views are separate drawings, not one magnification, so each has its own bar. */
export const MEASURED: Record<MeasuredId, Measured> = {
  swimmer: {
    id: 'swimmer',
    microns: 200,
    range: [60, 300],
    drawn: [0, 0, SWIMMER_ART_LEN, SWIMMER_ART_LEN * STOP4_ZOOM],
  },
  'green-ball': { id: 'green-ball', microns: 10, range: [2, 12], drawn: [0, 0, 0, GREEN_BALL_R * 2] },
  'sand-grain': { id: 'sand-grain', microns: 300, range: [200, 630], drawn: [0, 0, 300, 660] },
};
export const MEASURED_IDS = Object.keys(MEASURED) as MeasuredId[];

/** The scale bar's values in micrometres (1 mm, 100 µm, 10 µm, 1 µm), and how long a bar may be drawn, in art units. */
export const BAR_VALUES = [1000, 100, 10, 1] as const;
export type BarValue = (typeof BAR_VALUES)[number];
export const BAR_MIN = 60;
export const BAR_MAX = 240;
/** The widest thing that shows both its ends in the view, in art units. */
export const FITS_WHOLE = ART_R * 2 * 0.9;

/** Art units to one micrometre in a view, or 0 where the sample shows nothing to measure yet. */
export const unitsPerMicron = (s: MeasuredId, stop: Stop): number =>
  MEASURED[s].drawn[stop - 1] / MEASURED[s].microns;

/** The bar a view shows: the largest value drawn between 60 and 240 art units long, from the stop where the sample first shows evidence. */
export function barAt(s: MeasuredId, stop: Stop): { value: BarValue; units: number } | null {
  const k = unitsPerMicron(s, stop);
  if (!k) return null;
  const value = BAR_VALUES.find((v) => v * k >= BAR_MIN && v * k <= BAR_MAX);
  return value ? { value, units: value * k } : null;
}

/** The lowest stop where the sample shows evidence and both its ends fit in the view. */
export const measuringStop = (s: MeasuredId): Stop =>
  STOPS.find((stop) => MEASURED[s].drawn[stop - 1] > 0 && MEASURED[s].drawn[stop - 1] <= FITS_WHOLE) ?? 4;

/** How many bars long the sample is in a view (the same count at every stop that shows a bar; a test). */
export const barsAlong = (s: MeasuredId, stop: Stop): number => {
  const bar = barAt(s, stop);
  return bar ? MEASURED[s].microns / bar.value : 0;
};

/** Which of the three length buttons is the right one. */
export type SizeSlot = 0 | 1 | 2;
export const SIZE_SLOTS: readonly SizeSlot[] = [0, 1, 2];

/** Three lengths ten times apart in rising order, in micrometres, with the true length at `slot`. */
export function sizeChoices(s: MeasuredId, slot: SizeSlot): [number, number, number] {
  const m = MEASURED[s].microns;
  const ladder = [m / 100, m / 10, m, m * 10, m * 100];
  return [ladder[2 - slot], ladder[3 - slot], ladder[4 - slot]];
}

/** A length as its button shows it: micrometres below a millimetre, millimetres from there up. */
export const lengthLabel = (microns: number): string =>
  microns >= 1000 ? `${microns / 1000} mm` : `${microns} µm`;

/** The voice line that says a length in full (`lens.file.len.200-um`; a tenth of a micrometre is `tenth-um`). */
export type LengthKey = `${number}-um` | `${number}-mm` | 'tenth-um';
export const lengthKey = (microns: number): LengthKey =>
  microns >= 1000 ? `${microns / 1000}-mm` : microns < 1 ? 'tenth-um' : `${microns}-um`;

export type SizeVerdict =
  | { result: 'free'; line: 'lens.file.need-ends' }
  | { result: 'right'; line: `lens.file.yes.size.${MeasuredId}` }
  | { result: 'miss'; line: `lens.file.see.bars.${BarValue}` };

/**
 * Below the measuring stop every length is free (both ends are not beside a bar yet). At or above it the true length closes the
 * file, and a wrong one is a miss whose line names the bar and never the answer.
 */
export function judgeSize(s: MeasuredId, slot: SizeSlot, stop: Stop, choice: SizeSlot): SizeVerdict {
  const bar = barAt(s, stop);
  if (stop < measuringStop(s) || !bar) return { result: 'free', line: 'lens.file.need-ends' };
  if (choice === slot) return { result: 'right', line: `lens.file.yes.size.${s}` };
  return { result: 'miss', line: `lens.file.see.bars.${bar.value}` };
}

/** A level-10 file: the thing to measure, which button holds its true length, and its path in the water. */
export interface MeasureFile {
  sample: MeasuredId;
  slot: SizeSlot;
  path: Swimmer;
}

/** A level-10 sample's path: the swimmer and the green ball move as they do at level 5, the sand grain as its file sample does. */
function makePath(rng: Rng, id: CandidateId | FileSampleId, i: number, r: number): Swimmer {
  const motion =
    id in CANDIDATES ? CANDIDATES[id as CandidateId].motion : FILE_SAMPLES[id as FileSampleId].motion;
  return pathFor(rng, motion, i, r);
}

/**
 * Three files, one of each measured sample. The authored round is the swimmer (20 µm, 200 µm, 2 mm), the green ball, then the sand
 * grain. Seeded: the order, where the true length sits among the three (never the same place on all three files), and positions.
 */
export function measureRoundFor(rng: Rng, authored: boolean): MeasureFile[] {
  const ids: MeasuredId[] = authored
    ? ['swimmer', 'green-ball', 'sand-grain']
    : rng.shuffle([...MEASURED_IDS]);
  let slots: SizeSlot[];
  do {
    slots = ids.map((_, i) => (authored && i === 0 ? 1 : rng.pick(SIZE_SLOTS)));
  } while (slots.every((k) => k === slots[0]));
  return ids.map((sample, i) => ({ sample, slot: slots[i], path: makePath(rng, sample, 0, FILE_SPOT) }));
}
