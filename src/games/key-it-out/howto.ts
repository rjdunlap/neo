import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: "Follow a field guide's key to name every sketched creature on the page.",
  steps: [
    {
      from: 1,
      to: 1,
      text: 'Choose a sketch, then on the Key page answer question 1 from what it shows: Yes or No leads to the next question, and a name at the end names the sketch.',
    },
    {
      from: 2,
      to: 2,
      text: 'A part behind reeds, a smudge or water can answer neither way, so the key leaves two names open: the name already on another sketch settles it.',
    },
    {
      from: 3,
      to: 3,
      text: 'Each sketch has a margin note. Where the key leaves names open, the Table page gives every name a call, time and food: a row that disagrees with the note rules that name out.',
    },
    {
      from: 4,
      to: 4,
      text: 'The guide has twelve names for nine sketches, so three names are never used: settle each sketch from what it shows, its notes and the names already taken.',
    },
    {
      from: 5,
      to: 5,
      text: 'Four sketches show every part. Choose one, open the Key and answer each question from the drawing: a tail that is not fanned but curled leads to Lurkin.',
    },
    {
      from: 6,
      to: 6,
      text: 'The key stops one question early at an Entry: "Dabbin: the one with a crest. Fennow: the other one." A sketch with horns is the other one, Fennow.',
    },
    { text: 'Tap a name plate to lift its name off; a name given again moves from the sketch it was on.' },
  ],
  finish: [
    {
      from: 5,
      to: 6,
      text: 'Two right names at once are stamped together; two stampings name all four; one sticker.',
    },
    {
      text: 'Three right names at once are stamped together; the round ends when every sketch is stamped; one sticker.',
    },
  ],
  note: [
    {
      from: 5,
      to: 6,
      text: 'Choosing, following the key and moving names are free. A full page that does not hold is a miss (once per page): the note says which shown part rules a name out. The second brings a worked hint, and Help gives one at any time.',
    },
    {
      text: 'Choosing, following the key and moving names are free. A full page that does not hold is a miss (once per page; swapping an unused name onto a full page is not judged): the note says which shown part rules a name out. The second brings a worked hint, and Help gives one at any time.',
    },
  ],
};
