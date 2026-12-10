import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Carry a picnic across the river to a friend.',
  steps: [
    { from: 1, to: 1, text: 'Tap anywhere to row both oars.' },
    { from: 2, to: 2, text: 'Tap the right oar. Your grown-up can tap the left oar.' },
    { from: 2, to: 2, text: 'Tap both oars together to go straight.' },
    { from: 3, to: 3, text: 'Tap the oar opposite the friend to turn toward the jetty.' },
    {
      from: 4,
      to: 4,
      text: 'Find the open water beside the lily pad. Tap the oar on the lily pad’s side to row around it.',
    },
    { from: 4, to: 4, text: 'At the jetty, tap the arrow for the next trip.' },
    { from: 5, to: 5, text: 'Look at the picture on the dock.' },
    { from: 5, to: 5, text: 'Find the sign with the same picture.' },
    { from: 5, to: 5, text: 'Row on the other side to turn toward it.' },
    { from: 6, to: 6, text: 'Count the apples on the raft and the apples the friend wants.' },
    { from: 6, to: 6, text: 'Find the crate that makes just enough, then tap the arrow.' },
    { from: 6, to: 6, text: 'Row on the other side to turn toward it.' },
    { from: 7, to: 7, text: 'Count the apples on the raft and the apples the friend wants.' },
    { from: 7, to: 7, text: 'If the crate makes just enough, tap the arrow and row to the jetty.' },
    { from: 7, to: 7, text: 'Otherwise, tap the arrow and row round the loop for another bunch.' },
  ],
  finish: 'The basket reaches the friend on the jetty.',
  note: [
    { from: 1, to: 2, text: 'The current carries the raft across even when you watch.' },
    { from: 2, to: 2, text: 'The pet joins on the left if you are playing by yourself.' },
    {
      from: 4,
      to: 4,
      text: 'Touching the lily pad after rowing counts as a miss. After two, each new trip shows the open water and lights the oar to use.',
    },
    {
      from: 5,
      to: 5,
      text: 'Four trips. Taking the other channel after rowing counts as a miss, and the raft still drifts round to the right jetty. After two, each new trip starts with the sign and oar glowing, which counts as a hint.',
    },
    {
      from: 6,
      to: 6,
      text: 'Four trips; the last two go past ten. Taking the other channel after rowing counts as a miss, and the pet fixes the count at the jetty. After two, each new trip starts with the pet counting on and the oar glowing, which counts as a hint. A grown-up can ask “how many more do we need?” and let her count on fingers before the arrow.',
    },
    {
      from: 7,
      to: 7,
      text: 'Four trips. Rowing the wrong way counts as one miss, and the pet fixes the count at the jetty. After two misses, each new trip starts with a counted hint and a glowing oar. Ask “If we go to the jetty now, how many will our friend get?” before tapping the arrow.',
    },
    {
      from: 3,
      to: 3,
      text: 'After two attempts where you row and miss the jetty, the oar that turns toward the friend lights up.',
    },
  ],
};
