import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Take every rider to their stop above or below the water.',
  steps: [
    { from: 1, to: 5, text: 'Tap a landing to send the lift there. Every stop it passes counts.' },
    { from: 6, to: 6, text: 'Tap Left lift or Right lift, then tap a landing to send it there.' },
    'At the lift’s landing, tap a waiting rider to let them on. Riders get off at their own stop by themselves.',
    { from: 2, to: 2, text: 'Only two fit: choose which two get on at a crowded landing.' },
    { from: 3, to: 3, text: 'This lift has a third seat. You can carry up to three riders at once.' },
    {
      from: 4,
      to: 4,
      text: 'The lift goes toward its riders. Stop for the nearest rider before going farther, and board riders going the same way. Faded landings have to wait.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap a rider in the lift to let them step off and wait on that landing. When the lift comes back, tap them to let them on again.',
    },
  ],
  finish:
    'When every rider is off at their stop, the finish shows the stops you used and the fewest there is.',
  note: [
    {
      from: 5,
      to: 5,
      text: 'Getting off to wait is free, but not in the water. Back and Start over are free; Help lights the next move.',
    },
    { from: 6, to: 6, text: 'Both lifts’ stops count. Help lights the lift and the next action.' },
    { text: 'Back and Start over are free; Help lights the next move of a shortest finish.' },
  ],
};
