import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Choose where to look in the meadow, then stamp a claim yes, no or can’t tell yet.',
  steps: [
    { from: 1, to: 1, text: 'Look, then stamp yes or no.' },
    { from: 2, to: 2, text: "Pick where to look. Can't tell yet is a fine answer." },
    { from: 3, to: 3, text: 'Check where Pip looked, then fix the note.' },
    { from: 4, to: 4, text: 'Find the critter Pip counted twice, then fix the note.' },
  ],
  finish: [
    { from: 1, to: 2, text: 'The last claim stamped right finishes the round.' },
    { from: 3, to: 4, text: 'Choosing a true note for Pip finishes the round.' },
  ],
  note: "Most means more than half. Looking, tapping a card and a right Can't tell yet never count; a wrong stamp or a false note is a miss, and two misses light the answer. Hidden cards could be either mark, so a look only reaches as far as where you looked. At level 4 a wrong card is a miss, since the card is the answer.",
};
