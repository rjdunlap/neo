import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Put an action card on each stop of a delivery road, then tap Go to watch the cart bring every friend its goods.',
  steps: [
    'Tap the PACK stamp, then a stop: the card shows a little crate with an arrow in.',
    'Tap UN, then a PACK card, to make UNPACK: everything comes out and the friend there takes what it wants.',
    {
      from: 2,
      to: 2,
      text: 'Three or four stops: pick things up at the stalls and drop them with the right friend.',
    },
    {
      from: 3,
      to: 3,
      text: 'RE makes REPACK: what came out goes back in the crate. Loose things fall off at the bumpy bridge.',
    },
    'Tap Go. If something goes wrong the cart stops, says why and comes back with the cards kept to change.',
  ],
  finish: 'The round ends when one trip brings every friend what it wants.',
  note: 'A trip that stops at a card that goes wrong (PACK with no goods, UNPACK with an empty crate) is a miss; every second miss lights the next step. A stop with no card yet, picking stamps and changing cards are free.',
};
