import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Watch a butterfly’s life change.',
  steps: [
    { from: 1, to: 2, text: 'Slide the ribbon to watch it change.' },
    { from: 1, to: 1, text: "Tap the basket when you're done." },
    { from: 2, to: 2, text: 'Stop at each picture and tap the camera.' },
    { from: 3, to: 3, text: 'Tap something that changed, on either picture.' },
    { from: 3, to: 3, text: 'Stuck? Tap the eye to be shown one.' },
  ],
  finish:
    'Reaching the butterfly and tapping the basket, filling all four snapshots, or finding what changed in two pairs of pictures earns a sticker.',
  note: 'Sliding back is fine: it only looks back. In real life this takes many days. This shows part of one butterfly’s life, drawn as a picture of a monarch.',
};
