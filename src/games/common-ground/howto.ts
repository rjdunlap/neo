import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'A friend says two things they would like. Arrange the room so both are kept.',
  steps: [
    { to: 2, text: 'Listen to the two request bubbles; tap a bubble to hear them again.' },
    {
      from: 3,
      to: 3,
      text: 'Listen to the two friends; tap a card to hear one again. The solid row is a need, the star row is a wish.',
    },
    {
      from: 4,
      to: 4,
      text: 'Listen to the three friends; tap a card to hear one again. The top row is a need, the star row is a wish.',
    },
    {
      from: 5,
      to: 5,
      text: 'Listen to the three cards; solid cards are real needs and dotted ? cards are another friend’s guess.',
    },
    {
      from: 6,
      to: 6,
      text: 'Listen to the three friends; tap a card to hear one again. A plus row is an extra need.',
    },
    { from: 7, text: 'Listen to the two request bubbles; tap a bubble to hear them again.' },
    {
      to: 2,
      text: 'Drag the cushion to the wall with the window or door, and the book basket right beside it.',
    },
    {
      from: 3,
      to: 3,
      text: 'Drag the easel to the top row by the window, and the drum to a spot that is not right next to the easel.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap Real need on a confirmed card or Ask first on a guess before dragging the pieces onto the floor.',
    },
    {
      from: 4,
      to: 6,
      text: 'Easel by the window, drums not next to the easel, the chair not next to the drums, and a clear path of empty squares from the door to the window.',
    },
    { to: 2, text: 'Add the plant anywhere if you like. It is just an extra.' },
    {
      from: 3,
      to: 3,
      text: 'Press Visit. Then keep the plan, or try another. Both friends cannot always get their wish.',
    },
    {
      from: 4,
      to: 4,
      text: 'Press Visit. Then keep the plan, or try another. Two wishes can be kept together, never all three.',
    },
    { from: 5, to: 5, text: 'Press Visit once all three pieces are on the floor.' },
    {
      from: 7,
      text: 'Drag the cushion to the wall with the window or door, and the book basket right beside it.',
    },
    {
      from: 6,
      to: 6,
      text: 'Press Visit, or Won’t fit if the room cannot hold every need. Then pick the porch or the moon (another time) and tap a friend who needs the same spot.',
    },
    { to: 1, text: 'Press Visit to let the friend in.' },
    {
      from: 2,
      to: 2,
      text: 'Press Visit. The friend asks for the basket on a different side: drag it there (the dashed square is its old place; the back arrow undoes), then press Visit again.',
    },
    {
      from: 7,
      text: 'Press Visit. The friend asks for the cushion by the other wall: move it there, next to the basket, which can stay (the dashed square is the old place; the back arrow undoes), then Visit again.',
    },
  ],
  finish: [
    {
      from: 7,
      text: 'The friend sits down once the cushion is by the new wall with the basket beside it. Moving one piece or both is fine. A round gives one sticker.',
    },
    {
      from: 6,
      to: 6,
      text: 'The friends walk in once every need in the room is kept; a friend on the porch or coming this evening gets a turn too. A round gives one sticker.',
    },
    {
      from: 5,
      to: 5,
      text: 'All three friends walk along the path once every rule is kept. A round gives one sticker.',
    },
    {
      from: 4,
      to: 4,
      text: 'Press Keep this plan once every need is kept. A round gives one sticker, whichever wishes the plan serves.',
    },
    {
      from: 3,
      to: 3,
      text: 'Press Keep this plan once both needs are kept. A round gives one sticker, whichever wish the plan serves.',
    },
    { from: 2, text: 'The friend sits down once the basket is on a new side. A round gives one sticker.' },
    { text: 'The friend sits down once both requests are kept. A round gives one sticker.' },
  ],
  note: [
    {
      from: 6,
      to: 6,
      text: 'Trying Visit is free until a friend leaves. Won’t fit in a room that fits is one miss, and the glow shows a step that helps.',
    },
    {
      from: 5,
      to: 5,
      text: 'Asking a friend first is always free. If a rule is not kept yet, the friend says which one, and the glow shows a step that helps.',
    },
    {
      from: 3,
      to: 4,
      text: 'A wish is a nice extra, never a mistake. If a need is not kept the friend says which one, and the glow shows a move that helps.',
    },
    {
      text: 'Moving things around is never a mistake. If a request is not kept yet, the friend says which one, and the glow shows a move that helps.',
    },
  ],
};
