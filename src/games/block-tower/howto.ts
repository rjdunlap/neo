import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Explore tower height and balance by stacking, comparing, predicting, mending towers, adding a counterweight and taking out spare blocks.',
  steps: [
    { from: 1, to: 1, text: 'Tap anywhere to stack six blocks, then tap again to knock the tower down.' },
    {
      from: 2,
      to: 2,
      text: 'Tap anywhere to stack until the tower is as tall as the friend, then tap again to knock it down.',
    },
    { from: 3, to: 4, text: 'Tap the basket for blocks; tap the tower to take the top block off.' },
    {
      from: 3,
      to: 3,
      text: 'Build up to the kite flag: its number and dots show how many blocks. Then ring the bell.',
    },
    {
      from: 4,
      to: 4,
      text: "Build a tower as tall as Duck's, one block taller or one shorter, as asked, then ring the bell.",
    },
    {
      from: 3,
      to: 4,
      text: 'A wrong height is a miss. After two, the blocks are counted together, and a tower too tall glows its top block.',
    },
    {
      from: 5,
      to: 5,
      text: 'Tap the tower you think will stand. The ropes let go automatically; watch what happens.',
    },
    {
      from: 5,
      to: 5,
      text: 'The round arrow watches the same release again. The forward arrow continues to the next observation.',
    },
    {
      from: 6,
      to: 6,
      text: 'Drag blocks from the tray out past this table edge so one touches the star line without tipping. One task reaches left and one right.',
    },
    { from: 6, to: 6, text: 'Drag the top block to move it, or drag it back to the tray to take it off.' },
    {
      from: 6,
      to: 6,
      text: 'A tumble or a full stack short of the star is an experiment, never a miss. After two, a place that works glows.',
    },
    {
      from: 7,
      to: 7,
      text: 'Drag the top block along the block below it, then tap the green button to let the ropes go. Two mended towers finish.',
    },
    {
      from: 8,
      to: 8,
      text: 'Drag the last block from the tray onto the held tower, behind the table edge, then tap the green button to let the ropes go. Two towers that stand and touch the star finish.',
    },
    {
      from: 9,
      to: 9,
      text: 'Tap a block’s round tab to pull it out of the held tower, then tap the green button to let the ropes go. Two towers that still stand and still touch the star finish.',
    },
  ],
  finish: [
    { from: 1, to: 1, text: 'The round ends after two towers are knocked down.' },
    { from: 2, to: 2, text: 'The round ends after three friend-height towers are knocked down.' },
    {
      from: 3,
      to: 3,
      text: 'The round ends after three towers reach their flags and are checked with the bell.',
    },
    {
      from: 4,
      to: 4,
      text: 'The round ends after three towers match the requests and are checked with the bell.',
    },
    {
      from: 5,
      to: 5,
      text: 'Press Continue after each observation. The third Continue ends the round, whichever towers you chose.',
    },
    { from: 6, to: 6, text: 'The round ends after two standing stacks touch their star lines.' },
    {
      from: 7,
      to: 7,
      text: 'The round ends after two leaning towers are mended and stand without their ropes.',
    },
    {
      from: 8,
      to: 8,
      text: 'The round ends after two held towers stand without their ropes and still touch the star.',
    },
    {
      from: 9,
      to: 9,
      text: 'The round ends after two towers stand without their ropes, one block lighter, and still touch the star.',
    },
  ],
  note: [
    {
      from: 5,
      to: 5,
      text: 'Either prediction is welcome; choosing the tower that falls counts no miss or hint.',
    },
    {
      from: 7,
      to: 8,
      text: 'A tumble is an experiment, never a miss: the round arrow watches it again, the rope holds the tower again where she left it, and the back arrow undoes a move. After two tumbles a place that works glows.',
    },
    {
      from: 9,
      to: 9,
      text: 'A tumble or a tower that falls short is an experiment, never a miss. The round arrow watches it again, the rope holds the tower again with the same block out, and the back arrow puts a block back. After two tries a spare block glows.',
    },
  ],
};
