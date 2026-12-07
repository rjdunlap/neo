import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Join the islands with bridges: each island needs as many planks as its number.',
  steps: [
    'Tap the water between two islands to lay a plank; tap again for a second. Bridges cannot cross.',
    'Tap Take off, then a bridge, to lift a plank.',
    // The 9 by 9 and 11 by 11 seas slide on an upright phone; the 5 by 5 (level 5) and 7 by 7 (level 1) show whole.
    { from: 1, to: 1, text: 'Hint shows a bridge to try; Start over clears the sea.' },
    {
      from: 2,
      to: 4,
      text: 'Hint shows a bridge to try; Start over clears the sea. On a phone, drag to slide the sea.',
    },
    { from: 5, to: 5, text: 'Hint shows a bridge to try; Start over clears the sea.' },
    {
      from: 6,
      to: 8,
      text: 'Hint shows a bridge to try; Start over clears the sea. On a phone, drag to slide the sea.',
    },
    {
      from: 6,
      to: 6,
      text: 'Counting alone stalls here: a bridge that would leave a group of full islands cut off from the rest cannot be filled. Hint rings such a group with dashes.',
    },
    {
      from: 7,
      to: 7,
      text: 'A bridge can carry up to three planks here: tap the water a third time for a third. A fourth bumps. Numbers run to twelve.',
    },
    {
      from: 8,
      to: 8,
      text: 'Each island is an atom (C 4, N 3, O 2, H 1). Lay single or double planks so every atom has its bonds and all atoms join into one molecule.',
    },
  ],
  finish: 'The puzzle is done when every island has its planks and all the islands are joined.',
  note: [
    {
      from: 8,
      to: 8,
      text: 'Only a hint counts, as help; taking a plank off is free. A flat 2D puzzle model: real molecules have 3D shapes and angles, and planks stand only for bond counts, not electrons.',
    },
    {
      from: 1,
      to: 7,
      text: 'Only a hint counts, as help: a plank that is not in the answer is not a miss, and taking a plank off is free. At school she plays the two small seas, 5 by 5 then 7 by 7 (about 9 and up), with bigger cells and buttons.',
    },
  ],
};
