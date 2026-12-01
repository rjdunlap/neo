import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Set an invented sky and where the watcher stood until it agrees with every drawing.',
  steps: [
    'The arrows turn the sky one step; the land stays put.',
    'Dock or hilltop changes what the tree and hill hide.',
    'Tap a lettered setting to jump to it. Trying is free.',
    { from: 1, to: 1, text: 'Tick the one that fits, or Can’t tell while two fit.' },
    { from: 2, to: 2, text: 'Can’t tell while two fit, then pick the question that tells them apart.' },
    {
      from: 3,
      to: 3,
      text: 'Same hour, different seasons: can’t tell while two fit, then pick the one question that tells them apart.',
    },
  ],
  finish: 'The one setting that fits every drawing, claimed with the tick.',
  note: 'Claiming a setting a drawing rules out is one miss, and that drawing is outlined. A setting that might fit, or a question that would not help, is free. Two misses or Show a hint glow the next step: one hint per case. Nothing here is a real star.',
};
