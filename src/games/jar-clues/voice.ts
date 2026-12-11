/**
 * Jar Clues' spoken lines (docs/definitions/jar-clues.md). The clues are closed, so every line is a whole line with no
 * slots and renders as a clip; the numbers of a fault, a hint or the reveal are on the note, which is fuller than the
 * speech. `voice.test.ts` checks a line exists for every clue, fault and hint a board can produce.
 */
import { CLUES, HUNDRED_CLUES, PICTURES, clueLine } from './logic.ts';

const fixed = {
  'game.jar-clues': ['Jar Clues'],
  'jarclues.start': ['Guess, then cross off what each clue rules out.'],
  'jarclues.guess': ['About how many? Tap your first guess.'],
  'jarclues.fault.standing': ['A number the clue rules out is still standing.'],
  'jarclues.fault.crossed': ['A number you crossed off fits every clue so far.'],
  'jarclues.fault.either': ['For this number both are true, or neither is.'],
  'jarclues.hint.cross': ['Cross off the lit numbers in this row.'],
  'jarclues.hint.bring': ['Bring the lit number back.'],
  'jarclues.hint.bring-many': ['Bring the lit numbers back.'],
  'jarclues.hint.mixed': ['Cross off the lit numbers that are standing, and bring back the crossed ones.'],
  'jarclues.hint.holds': ['This board fits the clue. Ask for the next one.'],
  'jarclues.last': ['Which one does the jar hold?'],
  'jarclues.holds': ['The jar holds this many.'],
  'jarclues.close': ['Close from the start.'],
  // A one-of-two clue: this lead line, then its two clues' own lines.
  'jarclues.clue.either': ['Exactly one of these is true.'],
};

const clues: Record<string, string[]> = {};
for (const c of CLUES) clues[clueLine(c)] = [`${c.words}.`];

// Level 7, Board to 100: its 22 clues and the line for a page the game turns by itself, under `jarclues7.*` (device
// speech until the clips are rendered).
const hundred: Record<string, string[]> = { 'jarclues7.page': ['Look at the other half of the board.'] };
for (const c of HUNDRED_CLUES) hundred[clueLine(c)] = [`${c.words}.`];

// Level 6, Half full?: the picture clue, the jar's two readings and the fault for a number right on the half mark.
const half = {
  [clueLine(PICTURES[0])]: [`${PICTURES[0].words}`],
  'jarclues.reading.more': ['The jar is more than half full.'],
  'jarclues.reading.less': ['The jar is less than half full.'],
  'jarclues.fault.on-mark': ['That number would put the pebbles right on the half mark.'],
};

export const VOICE = { ...fixed, ...clues, ...half, ...hundred };
