import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Look at the Moon through the window and notice how its lit part changes.',
  steps: [
    { from: 1, to: 1, text: 'Press the big button to see how the Moon looks a few days on.' },
    { from: 4, to: 4, text: 'Touch anywhere: the window turns to how the Moon looks a few days on.' },
    { from: 1, to: 1, text: 'Tap a picture along the bottom to hear it again.' },
    { from: 4, to: 4, text: 'Each view joins the row along the bottom; tap one to hear it again.' },
    { from: 2, to: 2, text: 'Tap the card that looks the same as the Moon in the window.' },
    { from: 3, to: 3, text: 'Tap the Moon that shows more light, or less, as asked.' },
    { from: 5, to: 5, text: 'Tap the Moon that belongs in the empty frame.' },
    {
      from: 6,
      to: 6,
      text: "Tap a place on the Moon's path, then Check when the window shows the asked-for Moon.",
    },
    {
      from: 7,
      to: 7,
      text: 'Tap a Moon to see it from Earth, then move it until every note agrees, and press the tick.',
    },
    { from: 8, to: 8, text: 'Try places on the path. Tap the magnifier while two places still fit.' },
    { from: 8, to: 8, text: 'Open the note that tells them apart, then tap the tick on the right place.' },
    {
      from: 9,
      to: 9,
      text: "Move the Moon around Earth: phases happen outside Earth's shadow, and a lunar eclipse happens inside it. Check when it matches the card.",
    },
    {
      from: 10,
      to: 10,
      text: "Visit each stop around the year to see the tilted path edge-on, mark both stops in Earth's shadow, then Check.",
    },
  ],
  finish: [
    { from: 1, to: 1, text: 'Three looks, then a sticker.' },
    { from: 4, to: 4, text: 'Three looks, then a sticker.' },
    { from: 2, to: 3, text: 'Every card answered.' },
    { from: 5, to: 5, text: 'Two strips made whole.' },
    { from: 6, to: 6, text: 'Three views made.' },
    { from: 7, to: 7, text: 'Two boards where every note agrees.' },
    { from: 8, to: 8, text: 'Two cases told apart.' },
    { from: 9, to: 9, text: 'Three boards: a phase, the shadow and the Sun line-up.' },
    { from: 10, to: 10, text: 'Two years marked.' },
  ],
  note: [
    {
      from: 1,
      to: 1,
      text: "Each view is a few days after the one before; the game never reads today's date and never asks you to come back on another night. There is nothing here to get wrong: finishing shows she looked, not that she knows why the Moon changes.",
    },
    {
      from: 4,
      to: 4,
      text: 'Any touch counts, even while the window is still turning; Show a hint pulses the window and counts nothing. Each view is a few days after the one before, and finishing shows she looked, not that she knows why the Moon changes.',
    },
    {
      from: 2,
      to: 2,
      text: 'Each view is a few days after the one before. A wrong card is one miss, and then the right card glows; Show a hint before trying counts as a hint.',
    },
    {
      from: 3,
      to: 3,
      text: 'More light means more of the Moon is lit, not a brighter Moon. A wrong card is one miss, and then the right card glows; Show a hint before trying counts as a hint.',
    },
    {
      from: 5,
      to: 5,
      text: 'A wrong card is a miss; after two, the last card glows. Watch again and touching a frame are free.',
    },
    {
      from: 6,
      to: 6,
      text: "The picture is seen from above the Earth's north pole, with the Sun far off to the right. Where you live in the south, the Moon looks the other way round; nothing here asks which side is lit.",
    },
    {
      from: 6,
      to: 6,
      text: 'Moving the Moon and watching it go round are free; only Check can miss.',
    },
    {
      from: 7,
      to: 8,
      text: 'A note says only how much was lit, not which side, so both places with that much light fit.',
    },
    {
      from: 7,
      to: 7,
      text: 'Moving Moons is free; Check while a note disagrees is one miss. After two misses a Moon and a place that fits glow, which counts one hint.',
    },
    {
      from: 8,
      to: 8,
      text: "Can't tell is a good answer until a note tells them apart. Trying places and opening notes are free; a tick on a place that doesn't fit is a miss.",
    },
    {
      from: 9,
      to: 9,
      text: 'The Sun line-up is shown only as a picture of the path, with the window shut: nothing here shows the Sun in the sky or gives viewing advice. Moving is free; Check at a wrong stop is one miss, and after two the nearest right stop glows, which counts one hint.',
    },
    {
      from: 10,
      to: 10,
      text: 'The tilt is drawn bigger than real life so it is easy to see; no viewing advice or real dates are used. Visiting and marking are free; Check with the wrong marks is one miss, and after two the next step glows, which counts one hint.',
    },
  ],
};
