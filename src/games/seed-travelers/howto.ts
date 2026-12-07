import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Send each seed across to the tray, and find out how each one travels.',
  steps: [
    { from: 1, to: 1, text: 'Tap the bellows to blow the fluffy seed.' },
    { from: 1, to: 1, text: "Tap the basket when you're done." },
    { from: 2, to: 2, text: 'Tap the hooky seed, then tap the critter.' },
    { from: 3, to: 3, text: 'Choose a seed and a helper, in either order.' },
    { from: 3, to: 3, text: 'If it stays, try another helper.' },
    { from: 4, to: 4, text: 'Tap a test card to run it beside the known trip.' },
    { from: 4, to: 4, text: 'Tap the looking glass when only the asked-about thing changed.' },
    { from: 5, to: 5, text: 'Tap a seed to look inside its coat.' },
    { from: 5, to: 5, text: 'Send the corky seed to the island, and the asked-for seed to the meadow tray.' },
    { from: 6, to: 6, text: 'Tap a seed, then the stops it will pass and the patch.' },
    { from: 6, to: 6, text: "Each path's pictures show which helpers work there." },
    { from: 6, to: 6, text: 'Tap Go to send them. Tap the last place again to take it off.' },
    { from: 7, to: 7, text: 'Which helper carried the seed? Pick a test.' },
    { from: 7, to: 7, text: 'A test helps when the two answers say different things.' },
    { from: 7, to: 7, text: 'Both still possible is a real answer.' },
  ],
  finish: 'Every asked-for seed in its place earns a sticker.',
  note: 'A seed that stays is a good test, not a mistake. A fair test changes one thing. This is a toy model: real seeds travel in many ways.',
};
