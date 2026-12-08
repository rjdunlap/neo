import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Look closer and closer with a lens.',
  steps: [
    {
      from: 1,
      to: 1,
      text: 'Tap the lens; each thing looks bigger, then goes back. On a lap, a touch anywhere swells the lens, and her next touch brings the next thing.',
    },
    { from: 2, to: 2, text: 'Drag the lens over all three things; the paw outside it stays the same size.' },
    {
      from: 3,
      to: 3,
      text: "Tap the dial's pictures to look closer; tap a swimmer, or No swimmers if the drop has none.",
    },
    { from: 4, to: 4, text: 'Tap the dial to just the view the friend asks for, then Show.' },
    {
      from: 5,
      to: 5,
      text: "Turn the dial until you can see the ringed speck's edge, then choose alive, not alive or can't tell yet.",
    },
    {
      from: 6,
      to: 6,
      text: 'Turn the dial until you can see the edges, then put the slide in one cell, many cells or not cells.',
    },
    {
      from: 7,
      to: 7,
      text: "Turn the dial until the edges show, then choose plant cells, animal cells or can't tell yet. The slides are onion skin, a leaf and cheek cells.",
    },
    {
      from: 8,
      to: 8,
      text: 'Turn the dial until you can tell why the water is green: tiny green living things, or green all through the water. One drop is just coloured water.',
    },
    {
      from: 9,
      to: 9,
      text: 'Turn the dial, compare the view with the three cards, and tap the one still standing.',
    },
    {
      from: 10,
      to: 10,
      text: 'Turn the dial until both ends show beside the scale bar, then choose the length.',
    },
    {
      from: 11,
      to: 11,
      text: 'Name the slide, or at the closest view close the file as not enough evidence.',
    },
    {
      from: 12,
      to: 12,
      text: 'Move the slide until the thing is in view, then look closer and choose a card.',
    },
  ],
  finish: [
    { from: 1, to: 2, text: 'Three things looked at.' },
    { from: 3, to: 3, text: 'Every drop checked.' },
    { from: 4, to: 4, text: 'All three views shown.' },
    { from: 5, to: 5, text: 'Every ringed speck answered.' },
    { from: 6, to: 6, text: 'All four slides sorted.' },
    { from: 7, to: 7, text: 'All three slides answered.' },
    { from: 8, to: 8, text: 'All three drops answered.' },
    { from: 9, to: 12, text: 'All three files closed.' },
  ],
  note: [
    {
      from: 1,
      to: 2,
      text: "The lens makes things look bigger; it doesn't make them bigger. Nothing here is ever wrong.",
    },
    {
      from: 3,
      to: 3,
      text: "Saying 'No swimmers' before the closest views is never wrong; it only asks to look closer. Show a hint turns the dial for her and counts as a hint, once per drop.",
    },
    {
      from: 4,
      to: 4,
      text: 'Too far and too close are both misses; turning the dial never is. Show a hint turns the dial for her and counts as a hint, once per question.',
    },
    {
      from: 5,
      to: 8,
      text: "Moving or being green never proves something is alive; the edge and what's inside do.",
    },
    {
      from: 5,
      to: 8,
      text: 'Answering before the view can show it is never wrong; it only asks to look closer.',
    },
    {
      from: 5,
      to: 8,
      text: 'Show a hint turns the dial for her and says what the view shows; it counts as a hint, once per speck, slide or drop.',
    },
    { from: 7, to: 7, text: 'The wall is the plant clue, not the colour: onion skin has no green.' },
    {
      from: 8,
      to: 8,
      text: "No edges even at the closest look means the green is in the water itself. It doesn't prove nothing is alive there.",
    },
    {
      from: 9,
      to: 12,
      text: 'Each card shows the thing at the two microscope stops. A card the view already contradicts is a miss; a card that still fits is free until only one is left.',
    },
    {
      from: 10,
      to: 10,
      text: 'The views are drawings, not one fixed magnification: trust the bar, not how big it looks. A micrometre (µm) is a thousandth of a millimetre. Tap the bar to hear its length.',
    },
    {
      from: 10,
      to: 10,
      text: 'A length chosen before both ends show beside a bar is free; after that a wrong length is a miss.',
    },
    {
      from: 11,
      to: 12,
      text: 'Some things are too small for any view here to show an edge or an inside. Then nobody can say from this lens whether they are alive, and saying so is the right answer.',
    },
    {
      from: 11,
      to: 12,
      text: 'At the closest view the fourth button becomes a closed folder: not enough evidence. It closes a file only when two cards still fit; when one card is left it is a miss, and so is naming either of two cards that both still fit.',
    },
    { from: 11, to: 12, text: 'Colour and movement are drawn and never decide a file.' },
    {
      from: 12,
      to: 12,
      text: 'A microscope sees a small part of the slide, and the closer stop sees less. Nothing in view means nothing in this part, so move the slide before you close the file.',
    },
    {
      from: 12,
      to: 12,
      text: 'On plain water the folder at the closest view is a miss; every other press there is free. Show a hint moves the slide toward the thing first.',
    },
    { from: 9, to: 12, text: 'Looking at more views and moving the slide never cost anything.' },
    {
      from: 9,
      to: 12,
      text: 'Show a hint turns the dial for you and says what the view shows; the first hint on each file counts as one hint.',
    },
    {
      from: 10,
      to: 10,
      text: 'Show a hint turns the dial for you and names the bar to count along, never the length; the first hint on each file counts as one hint.',
    },
  ],
};
