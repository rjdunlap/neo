import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Decide what a look at part of a meadow can say about the critters there: yes, no, or not yet.',
  steps: [
    { from: 1, to: 1, text: 'Look, then stamp yes or no.' },
    { from: 2, to: 2, text: "Pick where to look. Can't tell yet is a fine answer." },
    { from: 3, to: 3, text: 'Check where Pip looked, then fix the note.' },
    'Tap the claim card to hear it again; tap a card to hear its mark.',
  ],
  finish: [
    { from: 1, to: 2, text: 'The last claim stamped right finishes the round.' },
    { from: 3, to: 3, text: 'Choosing the true note finishes the round.' },
  ],
  note: "Most means more than half. Looking is never wrong and a right Can't tell yet is never counted; a wrong stamp or a false note is a miss with its reason, and two misses light the answer. Moving up means she judged what these invented cards show, not that she knows real sampling or statistics.",
};
