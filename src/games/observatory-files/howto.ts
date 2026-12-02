import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Set an invented model (a turning sky, a cluster’s age or a dust cloud) until it agrees with every record.',
  steps: [
    { from: 1, to: 3, text: 'The arrows turn the sky one step; the land stays put.' },
    { from: 1, to: 3, text: 'Dock or hilltop changes what the tree and hill hide.' },
    {
      from: 4,
      to: 4,
      text: 'The arrows set the age, young to old; only the looks change.',
    },
    {
      from: 5,
      to: 5,
      text: 'The arrows set the dust, thin to thick; the eye and infrared buttons change only the picture.',
    },
    'Tap a lettered setting to jump to it. Trying is free.',
    { from: 1, to: 1, text: 'Tick the one that fits, or Can’t tell while two fit.' },
    { from: 2, to: 2, text: 'Can’t tell while two fit, then pick the question that tells them apart.' },
    {
      from: 3,
      to: 3,
      text: 'Same hour, different seasons: can’t tell while two fit, then pick the one question that tells them apart.',
    },
    {
      from: 4,
      to: 4,
      text: 'Bigger stars change sooner. Can’t tell while two ages fit, then look closer at the star that tells them apart.',
    },
    {
      from: 5,
      to: 5,
      text: 'Can’t tell while two settings fit, then choose the look that can see inside the cloud.',
    },
  ],
  finish: [
    { from: 4, to: 4, text: 'The one age that fits every snapshot, claimed with the tick.' },
    { from: 5, to: 5, text: 'The one setting that fits every photo, claimed with the tick.' },
    { from: 1, to: 3, text: 'The one setting that fits every drawing, claimed with the tick.' },
  ],
  note: [
    {
      from: 4,
      to: 4,
      text: 'Claiming an age a snapshot rules out is one miss, and it is outlined; an age that might fit, or a star that would not help, is free. Two misses or Show a hint glow the next step (one per case). The ages and stages are an invented model; it does not show how each kind of star finishes.',
    },
    {
      from: 5,
      to: 5,
      text: 'Claiming a setting a photo rules out is one miss, and it is outlined; a setting that might fit, or a look that would not help, is free. Two misses or Show a hint glow the next step (one per case). The dust and its effect are an invented model; the infrared colours were chosen in wavelength order, and no picture shows what a real cloud looks like.',
    },
    {
      from: 1,
      to: 3,
      text: 'Claiming a setting a drawing rules out is one miss, and that drawing is outlined. A setting that might fit, or a question that would not help, is free. Two misses or Show a hint glow the next step: one hint per case. Nothing here is a real star.',
    },
  ],
};
