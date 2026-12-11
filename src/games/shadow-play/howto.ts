import type { GameHowTo } from '../types';

export const HOW_TO: GameHowTo = {
  goal: 'Fill the outline with the cut-outs’ shadows. Shadow size is cut-out size times 12 divided by its mark.',
  steps: [
    { from: 1, to: 5, text: 'Drag a cut-out along its rail or tap a numbered mark.' },
    { from: 8, to: 8, text: 'Drag a cut-out along its rail or tap a numbered mark.' },
    { from: 9, to: 9, text: 'Drag a piece along its rail or tap a numbered mark.' },
    { from: 6, to: 7, text: 'Drag a cut-out along its rail, or tap it to step it one mark nearer the lamp.' },
    { from: 10, to: 10, text: 'Drag a piece along its rail, or tap it to step it one mark nearer the lamp.' },
    'Read sizes from the grid. The first touch of a cut-out says its size.',
    { from: 1, to: 2, text: 'Tap the cut-out where it stands to hear its size again.' },
    {
      from: 1,
      to: 1,
      text: 'The lamp is lit, so the shadow follows every slide. At mark 3 a shadow is twice as big as at mark 6.',
    },
    {
      from: 2,
      to: 2,
      text: 'With the lamp out, work from the outline: 6 is 3 times 2, so a cut-out 2 tall casts a shadow 6 tall at mark 4.',
    },
    {
      from: 6,
      to: 7,
      text: 'The lamp is lit, so the shadow follows every slide. Tap a cut-out to move it one mark nearer the lamp; from mark 2 it goes back to mark 6.',
    },
    {
      from: 7,
      to: 7,
      text: 'The parts of the skyline touch. Slide until each part of the shadow is as tall as its part of the outline.',
    },
    {
      from: 3,
      to: 5,
      text: 'Tap the cut-out to turn it. Its shadow is half as wide and just as tall. Tap again to turn it back.',
    },
    {
      from: 8,
      to: 8,
      text: 'Tap the cut-out to turn it. Its shadow is half as wide and just as tall. Tap again to turn it back.',
    },
    {
      from: 9,
      to: 9,
      text: 'Tap a piece to turn it: its shadow is half as wide and just as tall.',
    },
    {
      from: 4,
      to: 4,
      text: 'Tap two chips to swap their cut-outs, keeping each mark and turn. Tap a selected chip again to clear it.',
    },
    {
      from: 5,
      to: 5,
      text: 'Two lamps make two shadows of each cut-out: dark where both lamps are blocked, pale where one is. Nearer the lamps, the two shadows sit further apart.',
    },
    {
      from: 8,
      to: 8,
      text: 'The lamps take turns, so each shadow hops. Dashed outline: left lamp; dotted: right lamp. A 6-square hop means mark 3: 24 divided by (6 + 2).',
    },
    {
      from: 9,
      to: 9,
      text: 'The outline is a picture, and each rail holds one of its pieces. A ramp or slope is tallest at one edge: read its height there.',
    },
    {
      from: 10,
      to: 10,
      text: 'The lamp is lit, so the shadow follows every slide. Each rail holds one piece of the picture. A ramp or slope is tallest at one edge: read its height there.',
    },
  ],
  finish: [
    {
      from: 6,
      to: 7,
      text: 'Each of the two skylines finishes by itself when the shadow fills the outline.',
    },
    {
      from: 1,
      to: 1,
      text: 'Each of the two skylines finishes by itself when the shadow fills the outline.',
    },
    {
      from: 2,
      to: 5,
      text: 'Tap Light when every cut-out is set. If the shadow fills the outline, the show begins.',
    },
    {
      from: 8,
      to: 8,
      text: 'Tap Light when every cut-out is set. If both shadows fill their outlines, the show begins.',
    },
    {
      from: 9,
      to: 9,
      text: 'Tap Light when every piece is set. If the shadow fills the picture, it comes alive.',
    },
    {
      from: 10,
      to: 10,
      text: 'Each of the two pictures comes alive by itself when the shadow fills it.',
    },
  ],
  note: [
    { from: 1, to: 1, text: 'Sliding is always free. Help works out one rail’s mark.' },
    {
      from: 6,
      to: 7,
      text: 'Sliding is always free. Help works out one rail’s mark. At school (about 11 and up): the lamp stays lit and nothing turns.',
    },
    {
      from: 2,
      to: 5,
      text: 'Moves are free. Light shows the shadow and names the first differing rail. Help shows one next step.',
    },
    {
      from: 8,
      to: 8,
      text: 'Moves are free. Light names the first differing rail. Help shows one next step.',
    },
    {
      from: 9,
      to: 9,
      text: 'Moves are free. Light shows the shadow and names the first differing rail. Help shows one next step.',
    },
    {
      from: 10,
      to: 10,
      text: 'Sliding is always free. Help works out one piece’s mark. At school (about 11 and up): the lamp stays lit and nothing turns.',
    },
  ],
};
