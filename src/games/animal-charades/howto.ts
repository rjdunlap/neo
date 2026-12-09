import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Watch how an animal moves and say which animal it is.',
  steps: [
    'Choose to play with the pet or with a friend next to you.',
    {
      text: 'With the pet: watch its shape move, then tap the animal you think it is. Press the arrow to watch again.',
      to: 1,
    },
    {
      text: 'With the pet: watch how its shape moves, then what it does (eats, sleeps or plays). Tap the card showing both. The arrow replays it.',
      from: 2,
      to: 2,
    },
    {
      text: 'With the pet: watch how its shape moves, then what it does. Four cards: three animals do the same thing, so watch how it moves to find the one doing both. The arrow replays it.',
      from: 3,
      to: 3,
    },
    {
      text: 'With a friend: press the eye to peek, then your friend acts it out. Tap a card, then press the tick.',
      to: 3,
    },
    { text: 'Press Swap to act for the pet. Press the tick for yes or the arrow for not yet.', to: 3 },
    {
      text: 'Two of us: the actor presses the eye, picks one of three cards, presses the eye again and acts it out, no names.',
      from: 4,
    },
    {
      text: 'The others find it on the board: a column per animal, a row per action. Tap a card, then the tick.',
      from: 4,
    },
    {
      text: 'Alone: the pet acts and you find its card. Swap: pick from your hand and act it for the pet.',
      from: 4,
    },
  ],
  finish: 'Press the tick to finish. A round gives one sticker.',
  note: [
    {
      text: 'A wrong animal gets a soft boing and a hint about how that animal moves, then you can try another. After two tries the right card glows, and the eye shows it any time.',
      to: 1,
    },
    {
      text: 'Each wrong card matches one clue, and its hint says which to watch again. After two tries the right card glows; the eye shows it any time.',
      from: 2,
      to: 3,
    },
    {
      text: "A wrong card gets a boing and a hint. After two tries the animal's column glows; the orange eye shows the card.",
      from: 4,
    },
  ],
};
