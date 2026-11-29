import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Give the sorter a lesson so the parcels go to the docks the request asks for.',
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
      from: 4,
      text: 'Tap a lesson to see its three examples and fitted rule. Test runs all eight parcels for free and keeps the count on the card. Check the lesson with the most right; two lessons tie at six of eight.',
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
      text: 'Show me picks a best lesson for one hint, or points to Check for free. Stop cancels a run.',
    },
  ],
  finish: [
    {
      to: 3,
      text: 'After a successful Check, tap Back, then All delivered. Editing requires another Check.',
    },
    {
      from: 4,
      text: 'After a six-of-eight Check, the Check button becomes All delivered. Choosing another lesson needs another Check.',
    },
  ],
  note: 'Each failed Check counts one miss; Test and edits are free. This toy fits six fixed rules by fewest disagreements, breaking ties in color/shape/stamp order. Practice may overlap training. Swap choosing examples and tests.',
};
