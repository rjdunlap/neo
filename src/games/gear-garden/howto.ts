import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Make the flowers spin with a machine of gears.',
  steps: [
    { from: 1, to: 1, text: 'Tap anywhere to turn the handle; the gears turn the flower.' },
    { from: 2, to: 2, text: 'Drag the loose gear into the gap, then tap to turn.' },
    { from: 3, to: 3, text: 'Pick one of two broken machines, put its gear in the gap and turn.' },
    {
      from: 4,
      to: 4,
      text: 'Mend a machine, then turn the flower the way the purple arrow on its sign points.',
    },
    {
      from: 5,
      to: 5,
      text: 'Pick a machine and tap the green arrow: the handle turns once. Then try the other machine and compare.',
    },
    { from: 1, to: 4, text: 'The round arrow turns it the other way.' },
  ],
  finish: 'Every flower has bloomed.',
  note: [
    {
      from: 1,
      to: 1,
      text: 'Nothing here is ever wrong and nothing is counted: a tap while a flower blooms rings a bell, and Show a hint turns the handle once by itself.',
    },
    {
      from: 2,
      to: 2,
      text: 'Nothing here is ever wrong: turning a broken machine shows where the turning stops. Show a hint, the glow on the gap and the gear going in by itself count as one hint per machine.',
    },
    {
      from: 3,
      to: 3,
      text: 'Nothing here is ever wrong. Three gears turn the flower the same way as the handle and four the other way; she only watches this. Help counts as one hint per machine.',
    },
    {
      from: 4,
      to: 4,
      text: 'A turn the wrong way is a free try: the blue arrow shows where the flower went. Three gears need the machine and four the round arrow for a clockwise sign. Help counts as one hint per machine.',
    },
    {
      from: 5,
      to: 5,
      text: 'A small gear turns a big one half a turn; a big gear turns a small one two turns. Replays are free. Show me counts one hint per machine.',
    },
  ],
};
