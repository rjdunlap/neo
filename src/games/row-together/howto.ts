import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Carry a picnic across the river to a friend.',
  steps: [
    { from: 1, to: 1, text: 'Tap anywhere to row both oars.' },
    { from: 2, to: 2, text: 'Tap the right oar. Your grown-up can tap the left oar.' },
    { from: 2, to: 2, text: 'Tap both oars together to go straight.' },
    { from: 3, to: 3, text: 'Tap the oar opposite the friend to turn toward the jetty.' },
  ],
  finish: 'The basket reaches the friend on the jetty.',
  note: [
    { from: 1, to: 2, text: 'The current carries the raft across even when you watch.' },
    { from: 2, to: 2, text: 'The pet joins on the left if you are playing by yourself.' },
    {
      from: 3,
      to: 3,
      text: 'After two attempts where you row and miss the jetty, the oar that turns toward the friend lights up.',
    },
  ],
};
