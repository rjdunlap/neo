import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Spell helpers from one tray of letters and place them so the rain leaves the path clear.',
  steps: [
    'Tap letters to spell DAM, NET or FAN. The picture cards show each helper and its word.',
    'Tap a circle to put the helper there. Tap a placed helper to give its letters back.',
    {
      from: 2,
      to: 2,
      text: 'A fan blows leaves out of its own lane and the next one, so one fan can do two lanes.',
    },
    { from: 3, to: 3, text: 'There is only one A, so choose which helper gets it.' },
    {
      from: 4,
      to: 6,
      text: 'A second friend crosses the bridge. A helper acts from its circle down: one above the bridge keeps both paths dry, one below it only the bottom path.',
    },
    { from: 4, to: 6, text: 'The tray spells exactly three helpers, so each letter has one right place.' },
  ],
  finish: 'Tap the cloud. The round ends when no water and no leaves reach the path.',
  note: 'Spelling, placing and taking back are free, and a rain with an empty circle is a free look. A rain with every circle full that leaves water or leaves on a path is a miss; two in a row light the next step.',
};
