import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Watch a butterfly’s life change.',
  steps: [
    { from: 1, to: 2, text: 'Slide the ribbon to watch it change.' },
    { from: 1, to: 1, text: "Tap the basket when you're done." },
    { from: 2, to: 2, text: 'Stop at each picture and tap the camera.' },
  ],
  finish: 'Reaching the butterfly and tapping the basket, or filling all four snapshots, earns a sticker.',
  note: 'Sliding back is fine: it only looks back. In real life this takes many days. This shows part of one butterfly’s life, drawn as a picture of a monarch.',
};
