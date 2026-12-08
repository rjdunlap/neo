import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Choose where to look in the meadow, then stamp a claim yes, no or can’t tell yet.',
  steps: [
    { from: 1, to: 1, text: 'Look, then stamp yes or no.' },
    { from: 2, to: 2, text: "Pick where to look. Can't tell yet is a fine answer." },
    { from: 3, to: 3, text: 'Check where Pip looked, then fix the note.' },
    { from: 4, to: 4, text: 'Find the critter Pip counted twice, then fix the note.' },
    { from: 5, to: 5, text: 'Check where Pip looked. Stamp yes only when our looks can tell.' },
    { from: 6, to: 6, text: "Count what Pip's look showed. Look again when the window can show more." },
  ],
  finish: [
    { from: 1, to: 2, text: 'The last claim stamped right finishes the round.' },
    { from: 3, to: 4, text: 'Choosing a true note for Pip finishes the round.' },
    { from: 5, to: 5, text: 'Stamping yes once every side is seen finishes the round.' },
    { from: 6, to: 6, text: 'Stamping no once the whole side shows finishes the round.' },
  ],
  note: [
    {
      from: 1,
      to: 3,
      text: "Most means more than half. Looking, tapping a card and a right Can't tell yet never count; a wrong stamp or a false note is a miss, and two misses light the answer. Hidden cards could be either mark, so a look only reaches as far as where you looked.",
    },
    {
      from: 4,
      to: 4,
      text: 'Most means more than half. Pip counted one critter twice, so once the claim is stamped the card you tap is the answer: a wrong stamp, a wrong card or a false note is a miss, and two misses light the answer. Count each critter once.',
    },
    {
      from: 5,
      to: 5,
      text: "Half means exactly half. Looking, tapping a card and a right Can't tell yet never count; a wrong stamp is a miss, and two misses light the answer. A claim can be true before our looks can tell it.",
    },
    {
      from: 6,
      to: 6,
      text: "Every means all of them. Looking, tapping a card and a right Can't tell yet never count; a wrong stamp is a miss, and two misses light the answer. A window can show fewer critters one time and all of them the next.",
    },
  ],
};
