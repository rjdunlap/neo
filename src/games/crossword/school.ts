import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { SCHOOL_MINIS, type Mini } from './clues';
import { miniWords, numbers } from './grown';
import { blanksFor, planFor, wordsAt, type Placed, type Puzzle } from './logic';

/**
 * Crossword level 7, *Read the clue* (docs/definitions/crossword-upper-school.md): one frozen, fully checked 5 by 5 school
 * grid a round, every letter square blank, no clue squares. A clue bar names the active word's written clue and reads it
 * aloud; the letters come from the children's bank and are judged a word at a time, as at levels 1–4 (`game.ts`).
 */

export function schoolPuzzle(mini: Mini): Puzzle {
  const words = miniWords(mini);
  return {
    words,
    w: 5,
    h: 5,
    blanks: blanksFor(planFor(7), words),
    clues: words.map((w) => mini.clues[w.word]),
  };
}

/** A round's grid, picked with the seeded RNG; nothing about it is saved. */
export const makeSchool = (rng: Rng): Puzzle => schoolPuzzle(rng.pick([...SCHOOL_MINIS]));

/** The words through a square, across first: a first tap picks the across word, a second tap on it the down word. */
export const acrossFirst = (words: readonly Placed[], k: string): number[] =>
  wordsAt(words, k).sort((a, b) => (words[a].dir === words[b].dir ? 0 : words[a].dir === 'across' ? -1 : 1));

/** The word a tap on square `k` selects: across, or the other word when `k` was also the last square tapped. */
export function tapWord(words: readonly Placed[], active: number, k: string, last: string | null): number {
  const ws = acrossFirst(words, k);
  const at = ws.indexOf(active);
  return k === last && at >= 0 ? ws[(at + 1) % ws.length] : ws[0];
}

/** "3 Across", by the grid's standard numbers. */
export function clueName(words: readonly Placed[], i: number): string {
  const w = words[i];
  return `${numbers({ words: [...words] }).get(`${w.row},${w.col}`)} ${w.dir === 'across' ? 'Across' : 'Down'}`;
}

export const SQ = 100;
export const PITCH = 104;
/** The grid's side: five squares and four gaps. */
export const GRID = 5 * PITCH - 4;

export interface SchoolLayout {
  /** The clue bar's box (the white panel behind the text). */
  bar: { x: number; y: number; w: number; h: number };
  /** The clue text's left edge, middle and wrapping width. */
  text: { x: number; y: number; w: number };
  /** The speaker key's middle (100 by 100). */
  speaker: { x: number; y: number };
  /** The grid's top-left corner. */
  grid: { x: number; y: number };
  /** Help's middle (120 by 100). */
  help: { x: number; y: number };
  /** The six bank places' middles, in fill order. */
  bank: { x: number; y: number }[];
}

/** At most this much of an upright phone's spare height goes into each gap between bar, grid and bank. */
const MAX_GAP = 90;

/**
 * Where everything sits, from the view alone. Upright (taller than 1.1 times its width, as `game.ts` decides): the bar
 * right of Home and "?", the grid under it, the bank in two rows of three under the grid and Help beside the bank, all at
 * full size; spare height on a tall phone goes between them. Sideways: the grid on the left, clear of the pet's corner,
 * and a right panel with the clue, the speaker, Help and the bank in two columns of three.
 */
export function schoolLayout(v: Pick<View, 'w' | 'h'>, safeX = 0): SchoolLayout {
  if (v.h > v.w * 1.1) {
    const gap = Math.min(MAX_GAP, Math.max(0, v.h - 1024) / 3);
    const bar = { x: 150, y: 110, w: v.w - 174, h: 100 };
    const grid = { x: (v.w - GRID) / 2, y: 226 + gap };
    const top = 800 + 2 * gap;
    const cx = v.w / 2 - 70;
    return {
      bar,
      text: { x: bar.x + 14, y: bar.y + bar.h / 2, w: bar.w - 140 },
      speaker: { x: bar.x + bar.w - 56, y: bar.y + bar.h / 2 },
      grid,
      help: { x: v.w / 2 + 274, y: top + 54 },
      bank: [0, 1, 2, 3, 4, 5].map((i) => ({
        x: cx + ((i % 3) - 1) * 112,
        y: top + Math.floor(i / 3) * 108,
      })),
    };
  }
  const px = v.w - 308;
  const left = safeX + 180;
  const dy = Math.max(0, (v.h - 768) / 2);
  const grid = { x: Math.max(left, left + (px - 20 - left - GRID) / 2), y: 176 + dy };
  return {
    bar: { x: px - 8, y: 140 + dy, w: 308, h: 90 },
    text: { x: px, y: 185 + dy, w: 292 },
    speaker: { x: px + 50, y: 290 + dy },
    grid,
    help: { x: px + 176, y: 290 + dy },
    bank: [0, 1, 2, 3, 4, 5].map((i) => ({
      x: px + 146 + (i % 2) * 108,
      y: 398 + dy + Math.floor(i / 2) * 108,
    })),
  };
}
