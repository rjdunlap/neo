import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Take turns with the pet laying fence rails; the fourth rail round a plot claims it.',
  steps: [
    {
      from: 1,
      to: 1,
      text: 'A plot with three rails is ready: tap its last rail to claim it, then lay again.',
    },
    { from: 2, to: 2, text: 'No plot is ready: tap a rail that leaves every plot with two rails or fewer.' },
    {
      from: 3,
      to: 3,
      text: 'Every rail makes a plot ready: give the shortest run of plots, a run of two by its middle rail.',
    },
    {
      from: 4,
      to: 4,
      text: 'The pet gave you a run: take all but the last two, then lay the far rail, so the pet takes two and opens the next run.',
    },
    {
      from: 5,
      to: 5,
      text: 'A plot with three rails is ready: tap its last rail to claim it, then lay again.',
    },
    { from: 6, to: 6, text: 'No plot is ready: tap a rail that leaves every plot with two rails or fewer.' },
    {
      from: 7,
      to: 7,
      text: 'Some safe rails are left. Count ahead: who runs out first?',
    },
    { from: 7, to: 7, text: 'Pick the safe rail that makes the pet open the long run.' },
    {
      from: 8,
      to: 8,
      text: 'A whole game. Lay safe rails until the field is small enough to count.',
    },
    { from: 8, to: 8, text: 'Then count who runs out first, and leave two at the end of a long run.' },
    { text: 'Tap between two posts to lay a rail; a tap inside a plot lays its nearest open rail.' },
  ],
  finish: [
    { from: 8, to: 8, text: 'The round ends on the last rail, whoever holds more plots; one sticker.' },
    {
      text: 'The round ends on the last rail, when you hold the number of plots the strip says you can get; one sticker.',
    },
  ],
  note: [
    {
      from: 8,
      to: 8,
      text: 'The pet lays first. Once the field is small enough to count, a rail that costs a plot stays: the rail you could have laid glows with its line, and the strip shows the new count. Each different costly rail is a miss; the second brings a glowing rail (one hint). The pet sometimes forgets to leave two.',
    },
    {
      text: "A rail that costs a plot is answered by the pet's best reply, then the field steps back to before it; that reply is the lesson. Each different costly rail is a miss; the second brings a glowing rail (one hint), and Help glows one at any time. At school (about 11 and up): a smaller field of six plots.",
    },
  ],
};
