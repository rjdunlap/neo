import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Build the machine the sign asks for, then check it on every friend.',
  steps: [
    { from: 1, to: 6, text: 'Tap a friend, then Send, and watch the sensor and the door.' },
    { from: 1, to: 1, text: 'Send both friends, then tap the tick.' },
    { from: 2, to: 2, text: 'Tap the slot to choose the sensor.' },
    { from: 3, to: 4, text: 'Tap the slot to choose the gate that joins the two sensors.' },
    {
      from: 5,
      to: 5,
      text: 'Tap the slot to choose the part after the sensor: same keeps its answer, not flips it.',
    },
    {
      from: 6,
      to: 6,
      text: 'Fill both slots: the gate joins the two sensors, the part after the second sensor keeps or flips its answer.',
    },
    { from: 8, to: 9, text: 'Tap a slot to choose its part and where its signals come from.' },
    { from: 8, to: 9, text: "Tap a friend, then Send, and read each slot's star or ring." },
    { from: 9, to: 9, text: 'The lantern listens to one slot: tap it to move its wire.' },
    { from: 2, to: 9, text: 'Check tries every friend at once.' },
  ],
  finish: [
    { from: 1, to: 1, text: 'Both friends have been through the machine.' },
    { from: 2, to: 6, text: 'Every friend gets the answer the sign wants.' },
    { from: 8, to: 9, text: "Every friend's lantern matches the sign." },
  ],
  note: [
    { from: 1, to: 1, text: 'This first look is a try-out, not a test. Sending is never counted.' },
    { from: 2, to: 6, text: 'Sending is never counted. A wrong Check only costs a gentle hint.' },
    {
      from: 8,
      to: 9,
      text: 'Trying friends is never counted. There are several right machines; any one that matches every row is right.',
    },
  ],
};
