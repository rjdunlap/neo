import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pick or change examples so a one-feature sorter follows the request as well as it can.',
  steps: [
    {
      to: 1,
      text: 'Tap an example without a dock, then the tree or house. The first two examples stay fixed.',
    },
    {
      from: 2,
      to: 2,
      text: 'Watch the free surprise. Back → Examples: choose a labelled card, then a slot. Any offered card can repair this lesson.',
    },
    {
      from: 3,
      to: 3,
      text: 'Examples: choose a parcel, then its dock; up to four. Any lesson that makes the sorter use shape passes. Tap an example to relabel, swap or remove it.',
    },
    {
      to: 3,
      text: 'Test opens practice: arrows choose a parcel; Send shows its route for free. Back returns. Check submits the lesson.',
    },
    {
      to: 3,
      text: 'Show me makes one useful change for one hint. Change opens Undo/Reset; select an added example to Remove. Stop cancels delivery.',
    },
    {
      from: 4,
      text: 'Tap any of the three lessons to inspect its three labeled examples and the single-feature rule it fits.',
    },
    {
      from: 4,
      text: 'Test sends all eight practice parcels for free and keeps the count on the lesson card. Check submits the chosen lesson.',
    },
    {
      from: 4,
      text: 'Show me selects the first six-delivery lesson for one hint (free once a six-delivery lesson is chosen). Stop cancels a run.',
    },
  ],
  finish: [
    {
      to: 3,
      text: 'After a successful Check, tap Back, then All delivered. Editing requires another Check.',
    },
    {
      from: 4,
      text: 'Either six-of-eight lesson passes Check; tap All delivered to finish. Switching lessons clears that pass.',
    },
  ],
  note: [
    {
      to: 3,
      text: 'Each failed Check counts one miss; Test and edits are free. This toy fits six fixed rules by fewest disagreements, breaking ties in color/shape/stamp order. Practice may overlap training. Swap choosing examples and tests.',
    },
    {
      from: 4,
      text: 'Blank or four-of-eight Checks count one miss; Test and switching lessons are free. The sorter uses only one feature at a time, so no single rule can follow an either-or request on all eight parcels. Two failed Checks glow a best lesson or Check.',
    },
  ],
};
