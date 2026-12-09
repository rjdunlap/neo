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
    },
    'With a friend: press the eye to peek, then your friend acts it out. Tap a card, then press the tick.',
    'Press Swap to act for the pet. Press the tick for yes or the arrow for not yet.',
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
    },
  ],
};
