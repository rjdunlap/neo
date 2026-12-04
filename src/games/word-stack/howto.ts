import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Spell words that become blocks and lay them into a bridge that holds, so the frog can cross.',
  steps: [
    'Tap letters to spell a word, then the green block button: the word becomes a block along the bridge.',
    { from: 1, to: 1, text: 'A word long enough to rest on both cliffs holds; a short one tips in.' },
    { from: 2, to: 2, text: 'A post holds the middle: the first word decides where the next one rests.' },
    { from: 3, to: 3, text: 'Two posts: words that fit between two supports make steady blocks.' },
    {
      from: 4,
      to: 4,
      text: 'Two gaps share one rack: the top bridge is built first, and the lower one only from the letters left over.',
    },
    'Tap Go to settle the blocks. The back arrow takes the last letter, or block, back.',
  ],
  finish:
    'The round ends when every block holds and the bridge reaches the far cliff, or both bridges reach where there are two gaps.',
  note: 'A block holds when something is under it on both sides of its middle. A block that tips at Go is a miss; every second miss lights the next step. A word not on the list, a bridge that stops short, and a top bridge that leaves too few letters (the back arrow takes it apart) are free.',
};
