import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Toss the seed pod sideways so it goes all the way round the little world, through the hoop, and back to the basket.',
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
    },
    {
      text: 'Four tosses, two hoops on one trail. Find the one toss whose loop goes through both.',
      from: 3,
      to: 3,
    },
    {
      from: 4,
      text: 'Slide or nudge − / + to pick a speed, then tap Toss. The hoop gate is ±0.06 wide.',
    },
  ],
  finish: [
    { text: 'The round ends when a pod goes round through the hoop.', to: 1 },
    { text: 'The round ends after the third hoop.', from: 2, to: 2 },
    { text: 'The round ends after the second garden, each with two hoops.', from: 3, to: 3 },
    { from: 4, text: 'The round ends after the third hoop.' },
  ],
  note: [
    { text: 'Every toss is a free try, never a mistake. Show a hint makes the right toss glow.', to: 3 },
    {
      from: 4,
      text: 'Every toss is a free try, never a mistake. Show a hint glows the passing speed band on the slider.',
    },
  ],
};
