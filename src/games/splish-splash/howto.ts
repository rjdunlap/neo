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
      text: "A card along the top shows three numbered pictures of the pet, each with a ring on a body part: wash the parts in the card's order, 1, 2, 3.",
    },
    {
      from: 13,
      to: 13,
      text: 'Three bath jobs in order: tap the soap bar on the left rim, rub a finger over the mess to scrub it all off, then tap the shower.',
    },
    {
      from: 14,
      to: 14,
      text: 'Rub a finger over the mess to scrub it all off, in any order: starting at the top keeps the washed parts clean.',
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
    {
      from: 13,
      to: 13,
      text: 'The round ends only when she taps the shower after scrubbing: it pops the foam and the pet shakes dry.',
    },
    {
      from: 14,
      to: 14,
      text: 'The round ends when the mess and every drip are gone: the shower pops the foam and the pet shakes dry.',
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
    {
      from: 12,
      to: 12,
      text: 'Washing a part further along the card first is a mistake the pet names ("First my ears!"); each picture ticks when its part is clean. A tap on the card or the duck repeats the request.',
    },
    {
      from: 13,
      to: 13,
      text: 'Scrubbing before the soap leaves the mess on and the pet says "Soap first!"; the shower before the scrubbing says "Scrub first!". Both are mistakes; two on one job make its tool glow. Tapping the soap again is never wrong. The duck repeats the job.',
    },
    {
      from: 14,
      to: 14,
      text: 'Washing a part while a part below it is already clean lets a small drip run down onto it ("Drip! Start at the top!"). A drip is never a mistake, only one more quick rub; the second drip of a round makes the highest messy part glow, which counts as help. The duck repeats the opening line.',
    },
    { from: 9, to: 9, text: 'The pet names each part at its first pat and again when it is clean.' },
    {
      from: 10,
      to: 10,
      text: 'The sparkle shows the answer, so washing the wrong part is never a mistake: the pet giggles and asks again. The duck repeats the request and the sparkle.',
    },
    {
      from: 1,
      to: 14,
      text: 'Each round picks a room: the bathroom (mud), the garden (mud and grass), the beach (sand), the art room (paint in a colour that shows on the pet) or the kitchen (jam).',
    },
  ],
};
