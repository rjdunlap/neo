import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Fill the order in the fewest mornings.',
  steps: [
    'Each sign shows how many of each good its workshop makes in a morning.',
    { to: 3, text: 'Tap a square to pick crates or boats. Watch the order card fill.' },
    {
      from: 4,
      to: 4,
      text: 'Tap a square again to step it through crates, boats and lanterns. Watch the order card fill.',
    },
    {
      from: 2,
      to: 2,
      text: 'Add or take away mornings. Being best at both does not mean doing both. Filled it? Ask whether it could take fewer mornings.',
    },
    { from: 3, to: 4, text: 'Add or take away mornings. A workshop can split its mornings between goods.' },
    { to: 3, text: 'Tap Send it when both goods are ready.' },
    { from: 4, to: 4, text: 'Tap Send it when every line of the order is ready.' },
    { from: 5, to: 5, text: 'Tap a square to pick crates or boats. Watch the order card fill.' },
    { from: 5, to: 5, text: 'Tap Send it when both goods are ready.' },
    {
      from: 6,
      to: 6,
      text: 'Tap a square to pick crates or boats. Watch both halves of the order card fill.',
    },
    {
      from: 6,
      to: 6,
      text: 'The early boat takes what the first morning makes, the last boat the rest. Add or take away mornings.',
    },
    { from: 6, to: 6, text: 'Tap Send it when both boats are ready.' },
    { from: 7, text: 'Tap a square to pick crates or boats. Watch the order card fill.' },
    {
      from: 7,
      text: 'Line the workshops up by what each gives up: the boats it would make instead of its crates. The front makes crates, the back makes boats, and one may split.',
    },
    { from: 7, text: 'Tap Send it when both goods are ready.' },
  ],
  finish: [
    { to: 5, text: 'The boat leaves when the order is full and no shorter plan can fill it.' },
    { from: 6, to: 6, text: 'The boats leave when both orders are full and no shorter plan fills them.' },
    { from: 7, text: 'The boat leaves when the order is full and no shorter plan can fill it.' },
  ],
  note: [
    { to: 1, text: 'The mornings are given. Try any plan and tap Help if you get stuck.' },
    {
      from: 2,
      to: 4,
      text: 'Trying ideas is free. After one free check, extra-morning sends count once per plan. Help shows a step.',
    },
    {
      from: 5,
      to: 5,
      text: "The mornings are given. Each workshop's best good alone is not enough: one has to help with the other.",
    },
    {
      from: 6,
      to: 6,
      text: 'Trying ideas is free. After one free check, extra-morning sends count once per plan. Help shows a step.',
    },
    {
      from: 7,
      text: 'A workshop that is worse at crates can still be the one to make them. Trying ideas is free, and Help shows a step.',
    },
  ],
};
