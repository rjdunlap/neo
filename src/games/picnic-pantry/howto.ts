import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Choose dishes that one pantry of three jars can cover, and see why another menu cannot. About 9 and up.',
  steps: [
    {
      text: 'Tap two dishes. Each takes its tokens from the jars; an empty outline is a token a jar could not give.',
      to: 1,
    },
    { text: 'Two friends have a wish. Tap a friend to hear it.', from: 3 },
    {
      text: 'Tap two dishes: each wish needs a dish with its fruit or oats, and the jars must cover both.',
      from: 3,
      to: 3,
    },
    { text: 'Tap two dishes: one dish may keep both wishes. Look at the jars too.', from: 4 },
    {
      text: 'Tap a dish on the blanket, or its card, to put it back. Tap a jar to hear what is left.',
      to: 1,
    },
    {
      text: 'Tap a dish card to make a batch; tap it again to make that dish twice. Each batch takes its tokens from the jars.',
      from: 2,
      to: 2,
    },
    {
      text: 'Tap a dish on the blanket to put that batch back. Tap a jar to hear what is left.',
      from: 2,
      to: 2,
    },
    { text: 'Tap a placed dish or its card to put it back. Tap a jar to hear what is left.', from: 3 },
    'Ring the bell to lay the picnic. Then Next, or Another way? to try a different menu.',
  ],
  finish: 'A round is two picnics. It ends with Next after the second.',
  note: [
    {
      text: 'Two menus fit. Only a bell on a pair that misses a wish or runs a jar short is a miss; after two on a picnic the next step glows (a hint). Another way? is never judged. A wish is a liking, never a food to avoid. The dishes are pretend.',
      from: 3,
    },
    {
      text: 'More than one menu is right. Only a bell on a pair the pantry cannot cover is a miss; after two on a picnic the next step glows (a hint), as with Show a hint on the pause sheet. Another way? is never judged. The dishes are pretend: not a recipe or advice about food.',
    },
  ],
};
