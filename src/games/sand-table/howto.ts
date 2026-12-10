import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Play with dry sand and see how it moves.',
  steps: [
    { from: 1, to: 1, text: 'Tap the sand to pour a shower of grains. At lap age a tap anywhere pours.' },
    { from: 2, to: 3, text: 'Tap the sand to pour a shower of grains.' },
    { from: 1, to: 1, text: 'Tap a scoop to lift some sand back into the bucket. Lap age has no scoop.' },
    { from: 2, to: 3, text: 'Tap a scoop to lift some sand back into the bucket.' },
    { from: 2, to: 3, text: 'Tap a side to choose where the sand goes.' },
    { from: 3, to: 3, text: 'Make it tall, flat or hilly, then tap the flag and watch the pet walk it.' },
    { from: 4, to: 4, text: 'Tap the breeze and watch the shimmering grains.' },
    { from: 4, to: 4, text: 'Tap Replay to watch again.' },
    { from: 4, to: 4, text: 'Tap under the part where the sand landed.' },
    { from: 5, to: 5, text: 'Tap the breeze to blow the bare hill.' },
    { from: 5, to: 5, text: 'Lay a grass mat and blow again.' },
    { from: 5, to: 5, text: 'Tap the run that blew fewer grains, or the same.' },
    { from: 7, to: 7, text: 'Tap the breeze to blow the bare hill.' },
    { from: 7, to: 7, text: 'Lay a grass mat and blow again.' },
    { from: 7, to: 7, text: 'Match the grains to find the cup with fewer, or the same.' },
    { from: 6, to: 6, text: 'Keep the path clear and build a dune at the flag.' },
    { from: 6, to: 6, text: 'Tap two boards to place a fence or grass at their spots.' },
    { from: 6, to: 6, text: 'Tap Test breeze, then change a piece and test again.' },
  ],
  finish: [
    {
      from: 1,
      to: 1,
      text: 'Tap the flag whenever you like the sand. At lap age the round ends by itself after eight pours.',
    },
    { from: 2, to: 2, text: 'Tap the flag whenever you like the sand.' },
    { from: 3, to: 3, text: 'Tap the flag (Show) whenever you like the sand.' },
    { from: 4, to: 4, text: 'The round ends when she finds where it landed.' },
    {
      from: 5,
      to: 5,
      text: 'The round ends when she picks the run that blew fewer, or the same. Trying the other mat is free.',
    },
    {
      from: 7,
      to: 7,
      text: 'The round ends when she picks the cup with one fewer, or the same. Show a hint pairs the grains one to one.',
    },
    {
      from: 6,
      to: 6,
      text: 'The round ends when a test keeps the path clear and builds the dune. Tests with fewer than two pieces are free.',
    },
  ],
  note: [
    {
      from: 1,
      to: 2,
      text: 'Nothing here is wrong, and finishing is not a test. The sand follows a made-up toy rule; real sand behaves differently.',
    },
    {
      from: 3,
      to: 3,
      text: 'The picture is an idea to try, never a target. The sand follows a made-up toy rule; real sand behaves differently.',
    },
    {
      from: 4,
      to: 4,
      text: 'The breeze is a made-up toy rule. Real wind also carries sand downwind and drops it where it is sheltered, but not like this.',
    },
    {
      from: 5,
      to: 5,
      text: 'Grass that stops all sand is a made-up toy rule; real grass slows blowing sand. Same hill, same breeze, one change: a fair test.',
    },
    {
      from: 7,
      to: 7,
      text: 'Grass that stops all sand is a made-up toy rule; real grass slows blowing sand. Here the mat sits past the top, so only the top grain stays: where a cover lies matters.',
    },
    {
      from: 6,
      to: 6,
      text: 'The fences and grass follow made-up toy rules. Real sand fences do trap sand and build dunes.',
    },
  ],
};
