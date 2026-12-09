import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Lower the lantern to see what light reaches each knot: plant the seaweed as deep as it can grow, or find the friends who make their own light.',
  steps: [
    {
      text: 'Drag the lantern down the rope, or tap a knot; the sun dial opens a petal for each bit of daylight there.',
      from: 1,
      to: 3,
    },
    {
      text: 'Tap the deepest ledge whose dial shows at least as many petals as the seaweed needs.',
      from: 1,
      to: 3,
    },
    {
      text: 'Say whether the seaweed will live deeper or not as deep in the second cove, then find out.',
      from: 3,
      to: 3,
    },
    { text: 'Tap the dial that fits the covered knot: each knot leaves half the light.', from: 4, to: 4 },
    { text: 'Take the lantern down to where the sun dial is shut.', from: 5, to: 5 },
    {
      text: 'Tap the hood to cover the lantern; the friends who still shine make their own light.',
      from: 5,
      to: 5,
    },
    { text: 'Tap each friend who glows.', from: 5, to: 5 },
    {
      text: 'Tap the dial that fits the covered knot: in clear water each knot leaves half the light, in cloudy water a quarter.',
      from: 6,
      to: 6,
    },
    {
      text: 'Lower the lantern to see which colours of daylight reach each knot. Hang each fish on the deepest ledge where its colour’s petal still shows.',
      from: 7,
      to: 7,
    },
    {
      text: 'Tap a knot to open its dial. Light only fades going down, so one dial tells you about every knot above or below it.',
      from: 8,
      to: 8,
    },
    {
      text: 'Plant on the deepest ledge with enough light, once the dial below it is too dark.',
      from: 8,
      to: 8,
    },
  ],
  finish: [
    { text: 'The round ends when the third seaweed is growing.', from: 1, to: 2 },
    { text: 'The round ends when the seaweed is growing in both coves.', from: 3, to: 3 },
    { text: 'The round ends when the third dial is uncovered.', from: 4, to: 4 },
    { text: "The round ends when the third dive's glowing friends have swum up.", from: 5, to: 5 },
    { text: 'The round ends when the fourth dial is uncovered.', from: 6, to: 6 },
    { text: 'The round ends when the third fish is hung.', from: 7, to: 7 },
    { text: 'The round ends when the third sprout roots.', from: 8, to: 8 },
  ],
  note: [
    {
      text: 'The guess about the second cove is free, and so is moving the lantern. A lit ledge that is not the deepest is not a miss. Petals are pretend numbers: in the real sea, seaweed lives in the lit water near the top.',
      from: 3,
      to: 3,
    },
    {
      text: 'About 8 and up. The first question never counts. Petals are pretend numbers on a pretend rope.',
      from: 4,
      to: 4,
    },
    {
      text: 'Hooding is free, and so is tapping a friend before she has looked in the dark or where daylight reaches. Which pretend friend glows changes every dive; in the real dark deep many fish, squid and jellies make their own light. Moving up means she used the test, not that she knows which real animals glow.',
      from: 5,
      to: 5,
    },
    {
      text: 'About 8 and up. The first question in each cove never counts. Half and a quarter are pretend numbers; in the real sea light also fades by a share at each step, faster in cloudy water.',
      from: 6,
      to: 6,
    },
    {
      text: 'About 6 and up. Hanging a fish where she has not measured is a free try. In the real sea red light goes first and blue reaches deepest; the knots, how many colours each one takes and the middle colours’ order are pretend.',
      from: 7,
      to: 7,
    },
    {
      text: 'Grown-ups. Every dial you open is a dip; passing a knot is free. The cove answers as unhelpfully as the open dials allow, so only halving what is still unknown is sure to reach the fewest. The dials follow no fading rule here; the petals only say enough or not.',
      from: 8,
      to: 8,
    },
    {
      text: 'Moving the lantern is free, and so is planting where she has not measured. A lit ledge that is not the deepest is not a miss. Petals are pretend numbers: in the real sea, seaweed lives in the lit water near the top.',
    },
  ],
};
