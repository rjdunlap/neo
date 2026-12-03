import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Spell words that become blocks and lay them into a bridge that holds, so the frog can cross the gap.',
  steps: [
    'Tap letters to spell a word, then tap the green block button: the word becomes a block, one piece per letter, laid along the bridge from the frog’s cliff.',
    { from: 1, to: 1, text: 'Over the gap, a word long enough to rest on both cliffs holds; a short one tips in.' },
    { from: 2, to: 2, text: 'A post holds up the middle: the word that goes first decides where the next one rests.' },
    { from: 3, to: 3, text: 'Two posts: words that fit between two supports make steady blocks.' },
    'Tap Go to settle the blocks. The back arrow takes the last letter, or the last block, back.',
  ],
  finish: 'The round ends when every block holds and the bridge reaches the far cliff, and the frog crosses.',
  note: 'A block holds when something is under it on both sides of its middle. A block that tips at Go is a miss, and its letters come back; every second miss lights the next step. Spelling a word that is not on the list, or a bridge that holds but stops short, is free.',
};
