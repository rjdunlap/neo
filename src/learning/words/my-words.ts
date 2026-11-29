import { latinLetters } from './name-letters';

/** "Words that matter": the grown-ups' list for Letter Trails' level 18 (decided by the developer 2026-10-23): about ten words of up to eight letters. */
export const MY_WORDS_MAX = 10;
export const MY_WORD_LETTERS = 8;

/** A word as Letter Trails' level 18 writes it: its Latin letters (accents dropped), a capital first, then little letters. */
export function writtenWord(word: string): string {
  const all = latinLetters(word).slice(0, MY_WORD_LETTERS);
  return all.slice(0, 1) + all.slice(1).toLowerCase();
}

/**
 * The grown-ups' words as the save keeps them: each written as Letter Trails' level 18 traces it, empty ones dropped, each word once
 * (whatever its case), at most ten. Anything that is not a list of strings becomes an empty list.
 */
export function cleanMyWords(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const w of raw) {
    if (typeof w !== 'string') continue;
    const clean = writtenWord(w);
    if (clean && !out.some((o) => o.toLowerCase() === clean.toLowerCase())) out.push(clean);
    if (out.length === MY_WORDS_MAX) break;
  }
  return out;
}

/** What a grown-up typed in the words box (commas or spaces between words), as the save keeps it. */
export const parseMyWords = (text: string): string[] => cleanMyWords(text.split(/[\s,;]+/));
