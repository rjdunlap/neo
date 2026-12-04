import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Plan a delivery cart’s stops with PACK, UNPACK and REPACK cards, then tap Go to watch it bring every friend its goods.',
  steps: [
    { to: 3, text: 'Tap the PACK stamp, then a stop: the card shows a little crate with an arrow in.' },
    {
      to: 3,
      text: 'Tap UN, then a PACK card, to make UNPACK: everything comes out and the friend there takes what it wants.',
    },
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
    {
      to: 3,
      text: 'Tap Go. If something goes wrong the cart stops, says why and comes back with the cards kept to change.',
    },
    {
      from: 4,
      text: 'The cards are printed; the stops can go in any order. Tap a stop to hear it, again to number it next.',
    },
    {
      from: 4,
      text: 'The crate is a stack: a friend’s good comes out only from the top, and the bench repacks what came off.',
    },
    {
      from: 4,
      text: 'Tap a number to take it, and every number after it, off. Tap Go once all six have numbers.',
    },
  ],
  finish: 'The round ends when one trip brings every friend what it wants.',
  note: [
    {
      to: 3,
      text: 'A trip that stops at a card that goes wrong (PACK with no goods, UNPACK with an empty crate) is a miss; every second miss lights the next step. A stop with no card yet, picking stamps and changing cards are free.',
    },
    {
      from: 4,
      text: 'A trip that stops (a friend’s good not in the crate, the bench with nothing loose) is a miss; every second lights the next tap. Numbering, taking numbers off and Go too early are free.',
    },
  ],
};
