import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Work out each islander’s kind from what they say. Straight speaks straight; Topsy says the opposite of what is so.',
  steps: [
    'Read each speech bubble. Tap a bubble to hear it again.',
    {
      to: 4,
      text: 'Tap an islander to mark them Straight, tap again for Topsy, and once more to clear the mark.',
    },
    {
      from: 1,
      to: 1,
      text: 'Start with a sentence only one kind could say. “Both of us are Topsy” cannot be so, so its speaker is Topsy and the other speaks straight.',
    },
    {
      from: 2,
      to: 2,
      text: 'With three islanders, settle one, then use that to read what the others say.',
    },
    {
      from: 3,
      to: 3,
      text: 'Try a mark and see what would have to follow. If a sentence can no longer fit, change the mark.',
    },
    {
      from: 4,
      to: 4,
      text: 'Tap Left, Middle or Right to choose the sound plank. A plank sentence still has to fit the kind of islander who said it.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap an islander to cycle Straight, Topsy, Either and clear. One speaks straight, one is Topsy, and one goes either way.',
    },
    {
      from: 5,
      to: 5,
      text: 'An Either islander’s words can be so or not so. Use Straight and Topsy first, then settle the last mark.',
    },
    {
      from: 6,
      text: 'Two ways still fit what they say. Tap a question and tap an islander, then tap Ask.',
    },
    {
      from: 6,
      text: 'Pick a question whose Yes or No answer would differ between the two ways. An answer stays pinned above.',
    },
    { from: 6, text: 'Tap an islander to mark Straight or Topsy, just as before.' },
  ],
  finish: [
    {
      to: 4,
      text: 'Mark every islander and choose a plank when the board shows planks. Then tap Cross. If every sentence fits its speaker, they all walk over the bridge.',
    },
    {
      from: 5,
      to: 5,
      text: 'Mark one Straight, one Topsy and one Either, then tap Cross. If every sentence fits, they all walk over the bridge.',
    },
    { from: 6, text: 'Ask one question that settles the split, mark every islander, then tap Cross.' },
  ],
  note: [
    {
      to: 2,
      text: 'Marks are free to change. A wrong crossing shows the first sentence that does not fit; Help shows what settles next. At school (about 10 and up): direct deduction only.',
    },
    {
      from: 3,
      to: 5,
      text: 'Marks are free to change. A wrong crossing shows the first sentence that does not fit; Help shows what settles next.',
    },
    {
      from: 6,
      text: 'A question that gets the same answer both ways does not spend your turn. Help shows what to ask or mark next.',
    },
  ],
};
