import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Spell calls from the letters to walk the sheep around the rocks and into the barn.',
  steps: [
    'Tap letters to spell CALL, then tap a bell: the sheep walk toward it until a rock or the fence stops them.',
    {
      from: 2,
      to: 3,
      text: 'Spell WAIT and tap a stump: the sheep stop on it the next time they walk over it.',
    },
    { from: 3, to: 3, text: 'Look at the pen first: walk the sheep somewhere before a WAIT can help.' },
    'The back arrow takes the last letter off, or undoes the last move.',
  ],
  finish: 'The round ends when the sheep walk into the barn.',
  note: 'A letter that does not come next in a call is a miss; every second miss lights the next step. A bell with a rock right there, a walk that goes the long way and any undo are free.',
};
