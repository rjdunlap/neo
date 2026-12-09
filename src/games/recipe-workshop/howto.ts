import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Put pretend things in a bowl, mix them, and serve what you made.',
  steps: [
    'Tap a pot to put some in the bowl; the spoon mixes everything in it.',
    { from: 1, to: 1, text: 'Any bowl is right: tap Serve when you like.' },
    { from: 2, to: 3, text: 'Make the bowl on the card: one of each, in either order, then mix.' },
    { from: 3, to: 3, text: "Tap a bowl to work on it; mix first, then put that friend's topping on top." },
    { from: 4, to: 4, text: 'The pictures over the bowl show what was done; Undo takes the last one back.' },
    {
      from: 5,
      to: 5,
      text: 'Each picture shows a finished bowl: stripes mean leave them, one color means stir.',
    },
  ],
  finish: [
    { from: 1, to: 1, text: 'Serve shows the bowl you made.' },
    { from: 2, to: 2, text: "When Serve matches the card, it's done." },
    { from: 4, to: 4, text: "When Serve matches the card, it's done." },
    { from: 3, to: 3, text: "When both friends have their bowl, it's done." },
    { from: 5, to: 5, text: "When both friends have their bowl, it's done." },
  ],
  note: [
    {
      from: 1,
      to: 1,
      text: 'Every bowl is right here, so this shows play, not following a recipe. Pretend food only: nothing here is a real recipe or advice about what to eat.',
    },
    {
      from: 2,
      to: 5,
      text: "Adding, mixing and Undo are free to try; only a Serve that doesn't match the card counts as a miss, and two on one bowl light up the next step and count as help. Pretend food only: nothing here is a real recipe or advice about what to eat.",
    },
  ],
};
