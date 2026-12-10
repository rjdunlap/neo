/**
 * The couch letter wheel (docs/definitions/crossword-couch.md#controls): a ring of A–Z. Left and right turn it one letter,
 * up and down jump to the previous or next vowel, all wrapping. Pure state, so the couch scene and its bot share it.
 */
export const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const VOWELS = 'aeiou';
export type WheelMove = 'left' | 'right' | 'up' | 'down';
export const WHEEL_MOVES: readonly WheelMove[] = ['left', 'right', 'up', 'down'];

const at = (i: number) => ALPHABET[(i + 26) % 26];

/** One press of the wheel from `letter`. */
export function wheelStep(letter: string, move: WheelMove): string {
  const i = ALPHABET.indexOf(letter);
  if (move === 'left') return at(i - 1);
  if (move === 'right') return at(i + 1);
  const step = move === 'down' ? 1 : -1;
  for (let k = 1; k <= 26; k++) if (VOWELS.includes(at(i + step * k))) return at(i + step * k);
  return letter;
}

/** Where the wheel opens: the square's letter, else the last letter written this round, else A. */
export const wheelStart = (square?: string, lastWritten?: string) => square ?? lastWritten ?? 'a';

/** The fewest presses from `from` to `to`, first move first (empty when already there). */
export function wheelRoute(from: string, to: string): WheelMove[] {
  const back = new Map<string, [string, WheelMove] | null>([[from, null]]);
  const queue = [from];
  for (let h = 0; h < queue.length && !back.has(to); h++)
    for (const m of WHEEL_MOVES) {
      const n = wheelStep(queue[h], m);
      if (!back.has(n)) {
        back.set(n, [queue[h], m]);
        queue.push(n);
      }
    }
  const route: WheelMove[] = [];
  for (let l = to; back.get(l); l = back.get(l)![0]) route.unshift(back.get(l)![1]);
  return route;
}
