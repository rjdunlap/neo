import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Make a complete connection so the lantern lights, and watch a switch change it.',
  steps: [
    { from: 1, to: 1, text: 'Drag the wire piece into the gap, or tap the piece and then tap the gap.' },
    {
      from: 1,
      to: 1,
      text: 'Watch the lantern light. The arrow button puts the piece back; the round arrow undoes the last change.',
    },
    { from: 2, to: 2, text: 'Tap the switch to close and open it, and watch the lantern go on and off.' },
    {
      from: 3,
      to: 3,
      text: 'Fit a wire piece into each of the two gaps, in either order. The arrow button puts a selected piece back; the round arrow undoes.',
    },
    {
      from: 3,
      to: 3,
      text: 'Press the magnifier to check that the lantern lights. Changing a piece means checking again.',
    },
    {
      from: 4,
      to: 4,
      text: 'Tap A or B to change the same switch on both boards. The four cards replay each test.',
    },
    {
      from: 4,
      to: 4,
      text: 'Try one closed switch. Tap the board that fits the question, then press the magnifier.',
    },
    {
      from: 5,
      to: 5,
      text: 'Drag switch A, switch B and the two plain wires into the four sockets; a piece dropped on another swaps them.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap a test row to set the switches and watch the lantern, then press the magnifier to check all four tests.',
    },
    {
      from: 6,
      to: 6,
      text: 'Set A and B, then press the play button to test the covered box. Each test fills a row of the log.',
    },
    {
      from: 6,
      to: 6,
      text: 'Find a test where the two circuits differ, tap the one that fits the log, then press the magnifier.',
    },
    'The hand button shows one next step.',
  ],
  finish: [
    {
      from: 1,
      to: 1,
      text: 'Press the tick once the lantern has lit; it may be on or off when she finishes.',
    },
    {
      from: 2,
      to: 2,
      text: 'Press the tick once she has seen the lantern both on and off; either final state is fine.',
    },
    { from: 3, to: 3, text: 'Press the tick after a check that found the lantern lit.' },
    { from: 4, to: 4, text: 'Press the tick once your board passes the check.' },
    { from: 5, to: 5, text: 'Press the tick after a check where all four tests match.' },
    { from: 6, to: 6, text: 'Press the tick after a check that named the circuit in the box.' },
  ],
  note: [
    {
      from: 1,
      to: 2,
      text: 'Nothing here is a mistake: trying pieces, flipping the switch and pressing the tick early never count.',
    },
    {
      from: 3,
      to: 3,
      text: 'Trying pieces and pressing the tick early never count; a check while the lantern is off is a miss and names the open gap, which glows after two.',
    },
    { from: 4, to: 4, text: 'Testing is free. A wrong check shows what happens with only A closed.' },
    {
      from: 5,
      to: 5,
      text: 'Trying tests and moving pieces never count; a check that fails is a miss and shows the first failing test and where its path breaks.',
    },
    {
      from: 6,
      to: 6,
      text: 'Tests are free, even ones that tell nothing. A check before a useful test only nudges; a pick the log rules out is a miss.',
    },
    {
      text: 'The hand button counts as a hint once for each thing it shows. A toy model: the flower is a made lamp, and the battery gives energy; nothing is used up.',
    },
  ],
};
