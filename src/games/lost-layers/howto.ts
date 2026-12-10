import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: "Slide the broken cliff's pieces beside the whole one until the fossils line up, then say what the rocks can tell.",
  steps: [
    'Drag a piece up or down: green ties mean each fossil sits by its twin.',
    "Leave a layer's room at each wavy line, where the sea took rock.",
    { from: 1, to: 1, text: 'When all is green, tap It fits to keep that story. Find every way it fits.' },
    { from: 1, to: 1, text: "Then tap the story the rocks show, or Can't tell if both fit." },
    { from: 2, to: 2, text: 'Drag the look that could tell the stories apart into the slot and tap Look.' },
    { from: 2, to: 2, text: 'Then tap the story card that still fits.' },
    { from: 3, to: 3, text: "Find every row the new creature's piece fits." },
    {
      from: 3,
      to: 3,
      text: 'Drag the cliff that could tie it to Gull Cliff into the slot, tap Lay it, then tap the row that still fits.',
    },
    { from: 4, to: 4, text: 'Find both ways the thick mud piece fits between the wavy lines.' },
    {
      from: 4,
      to: 4,
      text: "Check both cards: if both tell the same story, tap it; if they disagree, tap Can't tell.",
    },
  ],
  finish: "The rocks' answer is given, even when it is Can't tell.",
  note: [
    {
      from: 1,
      to: 1,
      text: "Sliding is free. It fits with something red, or one story while two fit, is a miss; after two the answer glows (a hint). Two stories fit, so Can't tell is right. The cliffs and rules are made up; real rocks tilt and hide more.",
    },
    {
      from: 2,
      to: 2,
      text: 'Sliding and tapping a look are free. A look that cannot help, or a ruled-out story, is a miss; after two the answer glows (a hint). The dark stripe fell everywhere in one day. The cliffs and rules are made up; real rocks tilt and hide more.',
    },
    {
      from: 3,
      to: 3,
      text: 'A cliff only helps if it shares a creature with Gull Cliff and kept the new one; a cliff with no wavy line kept every layer, row for row. A useless cliff or a wrong row is a miss. The cliffs are made up.',
    },
    {
      from: 4,
      to: 4,
      text: 'The thick mud covers two layers, so only two spots leave room at both wavy lines. Sliding is free; a squeezed line, claiming before both fits, or a wrong claim is a miss. The cliffs and rules are made up.',
    },
  ],
};
