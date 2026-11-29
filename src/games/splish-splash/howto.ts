import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Give the pet a bath.',
  steps: [
    { to: 2, text: 'Rub or pat a finger over the mess to scrub it off.' },
    {
      from: 9,
      to: 9,
      text: 'Pat anywhere on the screen: each pat washes a third of the nearest patch of mess away.',
    },
    {
      from: 3,
      to: 6,
      text: 'Rub a finger over the body part the pet names to wash it, then the next one it asks for.',
    },
    {
      from: 10,
      to: 10,
      text: 'The pet asks for one body part at a time and it sparkles as it is named: rub a finger over it to wash it.',
    },
    {
      from: 11,
      to: 11,
      text: 'The pet says what a body part does instead of its name, like "wash what we hear with": rub a finger over the part that fits.',
    },
    { from: 7, to: 7, text: 'Rub a finger over each of the two body parts the pet names.' },
    { from: 8, to: 8, text: 'Wash the two body parts in the order the pet says: first one, then the other.' },
    {
      from: 12,
      to: 12,
      text: "A card at the top shows the steps: a numbered picture of the pet for each, with a ring on the part. Wash them in the card's order, 1, 2, 3.",
    },
  ],
  finish: [
    {
      to: 2,
      text: 'The round ends when the mess is all gone: the shower pops the foam and the pet shakes dry.',
    },
    {
      from: 3,
      to: 8,
      text: 'The round ends when everything asked for is clean: the shower pops the foam and the pet shakes dry.',
    },
    {
      from: 10,
      to: 12,
      text: 'The round ends when everything asked for is clean: the shower pops the foam and the pet shakes dry.',
    },
    {
      from: 9,
      to: 9,
      text: 'The round ends when the mess is all gone: the shower pops the foam and the pet shakes dry.',
    },
  ],
  note: [
    {
      to: 2,
      text: 'The pet names each part at its first touch and again when it is clean. After a quiet spell a messy spot sparkles and the pet wiggles; that is an invitation, not help. The toy on the left rim squeaks and says its name; the duck repeats the request.',
    },
    {
      from: 3,
      to: 8,
      text: 'Washing the wrong part just makes the pet giggle and repeats the request. Each part is named when it is clean. The toy on the left rim squeaks and says its name; the duck repeats the request.',
    },
    {
      from: 11,
      to: 11,
      text: 'Washing the wrong part makes the pet giggle and say what that part is for, then repeat the clue. The duck repeats the clue.',
    },
    { from: 9, to: 9, text: 'The pet names each part at its first pat and again when it is clean.' },
    {
      from: 12,
      to: 12,
      text: 'The pet says the whole card once. Washing a step before its turn counts as a miss, and the pet says which comes first; each picture gets a tick when its part is clean. Tapping the card or the duck says the steps again.',
    },
    {
      from: 10,
      to: 10,
      text: 'The sparkle shows the answer, so washing the wrong part is never a mistake: the pet giggles and asks again. The duck repeats the request and the sparkle.',
    },
    {
      from: 1,
      to: 12,
      text: 'Each round picks a room: the bathroom (mud), the garden (mud and grass), the beach (sand), the art room (paint in a colour that shows on the pet) or the kitchen (jam).',
    },
  ],
};
