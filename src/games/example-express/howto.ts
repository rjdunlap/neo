import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pick or change examples so a one-feature sorter fits the request as closely as it can.',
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
      text: 'Examples: choose a parcel, then its dock; up to four. Any shape-fitting lesson passes. Tap an example to relabel, swap or remove it.',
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
      to: 4,
      text: 'Tap any of the three lessons to see its three examples and fitted rule.',
    },
    {
      from: 4,
      to: 4,
      text: 'Test sends all eight practice parcels for free and keeps the count on the card. Check submits.',
    },
    {
      from: 4,
      to: 4,
      text: 'Show me picks the first six-delivery lesson for one hint (free once one is chosen). Stop cancels.',
    },
    {
      from: 5,
      text: 'Test, then a parcel: it goes down both rules’ chutes side by side, free. A parcel they send apart opens the third slot.',
    },
    {
      from: 5,
      text: 'Tap the third slot, choose a parcel, then its dock. Check sends all eight through the depot’s rule, each marked practice or fresh.',
    },
    {
      from: 5,
      text: 'Show me tests the blue square, then adds it for the house, one hint each. Change opens Undo, Reset and Remove.',
    },
  ],
  finish: [
    {
      to: 3,
      text: 'After a successful Check, tap Back, then All delivered. Editing requires another Check.',
    },
    {
      from: 4,
      to: 4,
      text: 'Either six-of-eight lesson passes Check; tap All delivered to finish. Switching lessons clears that pass.',
    },
    {
      from: 5,
      text: 'When Check sends all eight as asked, tap All delivered. Any edit needs another Check.',
    },
  ],
  note: [
    {
      to: 3,
      text: 'Failed Checks count one miss; Test and edits are free. Fits six fixed rules by fewest disagreements in color/shape/stamp order. Practice may overlap training.',
    },
    {
      from: 4,
      to: 4,
      text: 'Blank or four-of-eight Checks count one miss; Test and switching lessons are free. One-feature rules cannot match an either-or request on all eight parcels. Two failed Checks glow a best lesson or Check.',
    },
    {
      from: 5,
      text: 'About 10 and up. Tests and edits are free; a failed Check counts one miss. Practice means used this round.',
    },
  ],
};
