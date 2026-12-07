import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Toss seed pods sideways and see what makes a pod go all the way round.',
  steps: [
    {
      text: 'Tap a toss: soft, middle or hard (one, two or three swooshes). The pod flies and leaves its trail.',
      to: 1,
    },
    { text: 'Too soft falls in, too hard flies away: try another toss.', to: 1 },
    {
      text: 'Three gardens, three hoops. Every toss goes round; tap the one whose loop passes through the hoop.',
      from: 2,
      to: 2,
    },
    {
      text: 'Loop wide of the hoop: a softer toss dips closer. Loop inside it: a harder toss stays wider.',
      from: 2,
      to: 4,
    },
    {
      text: 'Four tosses, two hoops on one trail. Find the one toss whose loop goes through both.',
      from: 3,
      to: 3,
    },
    {
      from: 4,
      to: 4,
      text: 'Slide or nudge − / + to pick a speed, then tap Toss. The hoop gate is ±0.06 wide.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap one toss to send two pods. Watch their trails on the weaker-pull and stronger-pull worlds.',
    },
    {
      from: 5,
      to: 5,
      text: 'Try all three tosses on each garden pair. Tap the arrow to visit the second pair.',
    },
    {
      from: 6,
      to: 6,
      text: 'Tap one toss to send two pods from baskets at two starting heights above identical worlds.',
    },
    { from: 6, to: 6, text: 'Try all three tosses and compare where each pod goes.' },
  ],
  finish: [
    { text: 'The round ends when a pod goes round through the hoop.', to: 1 },
    { text: 'The round ends after the third hoop.', from: 2, to: 2 },
    { text: 'The round ends after the second garden, each with two hoops.', from: 3, to: 3 },
    { from: 4, to: 4, text: 'The round ends after the third hoop.' },
    { from: 5, to: 5, text: 'After all three tosses on the second pair, tap the Finish check.' },
    { from: 6, to: 6, text: 'After all three tosses, tap the Finish check.' },
  ],
  note: [
    { text: 'Every toss is a free try, never a mistake. Show a hint makes the right toss glow.', to: 3 },
    {
      from: 4,
      to: 4,
      text: 'Every toss is a free try, never a mistake. Show a hint glows the passing speed band on the slider.',
    },
    {
      from: 5,
      text: 'Every toss is an experiment. You can replay it. Show a hint lights up the next thing to try.',
    },
  ],
};
