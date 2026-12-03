import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Take every rider to their stop above or below the water.',
  steps: [
    'Tap a landing to send the lift there. Every stop it passes counts.',
    'At the lift’s landing, tap a waiting rider to let them on. Riders get off at their own stop by themselves.',
    { from: 2, text: 'Only two fit: choose which two get on at a crowded landing.' },
  ],
  finish:
    'When every rider is off at their stop, the finish shows the stops you used and the fewest there is.',
  note: 'There are no wrong moves. Back and Start over are free; Help lights the next move of a shortest finish.',
};
