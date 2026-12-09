import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Bring the spring’s water to every fountain, bath and house, fountains first, with as few channels as you can.',
  steps: [
    {
      text: 'Tap the marks to lay channels downhill. Every fountain must run before the bath and the house.',
      to: 1,
    },
    {
      text: 'Water only runs down, so the fountains go highest to lowest. A basin can bridge a gap.',
      from: 2,
      to: 2,
    },
    {
      text: 'A fountain above the spring can’t run. Hang its dry sign, then lay the fewest channels.',
      from: 3,
      to: 3,
    },
    {
      text: 'Each quarter’s fountains run before its bath and houses: join above them, never below.',
      from: 4,
      to: 4,
    },
    {
      text: 'Each round is a new slope with one spring or two: read the numbers, fountains first, then the fewest channels.',
      from: 5,
      to: 5,
    },
    {
      text: 'A new slope every round, with one fountain up on a knoll. Hang its dry sign, then lay the fewest channels for the rest.',
      from: 6,
    },
    'Tap a channel again to lift it; tap a stone to hear its height.',
    'Open the spring to watch a dry day, then a full day.',
  ],
  finish:
    'The round ends when both days work with the fewest channels. A plan with spare channels stays, to trim.',
  note: 'A dry outlet, or a bath or house drinking first, gets a boing; the pet points at the problem. Two misses make Show me glow: it names one channel to lay or lift. Rome’s water commissioner Frontinus wrote a book about its aqueducts; the architect Vitruvius set the order: public fountains, then baths, then houses.',
};
