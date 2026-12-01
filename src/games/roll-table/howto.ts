import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Pull back the ball and let go to roll it.',
  steps: [
    { from: 1, to: 3, text: 'Point the pull the other way from where you want it to go' },
    { from: 2, to: 2, text: 'A bigger pull rolls farther' },
    { from: 3, to: 3, text: 'Hit the coloured ball so it rolls into a pocket' },
  ],
  finish: 'Fill the row of pictures to finish.',
  note: 'Every roll is a try. Nothing is lost when a ball misses. The Hint button shows a ghost pull, which counts as a hint; after three rolls in a row that change nothing, the ghost shows by itself once.',
};
