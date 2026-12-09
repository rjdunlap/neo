import type { GameHowTo } from '../types';

/** The grown-ups' how-to card for this game; src/content/howto.ts gathers every card into HOW_TO. */
export const HOW_TO: GameHowTo = {
  goal: 'Follow a water drop as it moves between the sea, the sky, the mountain, the river and the ground.',
  steps: [
    {
      from: 1,
      to: 4,
      text: 'Tap a picture to choose where the drop goes next; dots show it rising, because real water vapour is invisible.',
    },
    { from: 1, to: 1, text: 'Three places: the sea, the cloud and the river.' },
    { from: 2, to: 2, text: "A friend's postcard shows where to send the drop; any way there counts." },
    {
      from: 3,
      to: 3,
      text: "One picture is a place water can't reach from here; pick the places it really can go.",
    },
    {
      from: 4,
      to: 4,
      text: "Get the drop to the postcard's place, then find a different way there.",
    },
    { from: 1, to: 4, text: 'The book button replays the whole trip with the pet telling it.' },
    { from: 5, to: 5, text: 'Tap a picture for a clue, then choose Moves on or Still here.' },
    {
      from: 5,
      to: 5,
      text: 'Sort all four, then tap Check to see what happens by sunset. Move any returned pictures.',
    },
    {
      from: 6,
      to: 6,
      text: 'Get the drop into the tree and out through its leaves; a tree takes in water through its roots, from the ground, so rain on the hill comes first.',
    },
    { from: 6, to: 7, text: 'The book button replays the whole trip with the pet telling it.' },
    {
      from: 7,
      to: 7,
      text: 'Send one drop from the cloud onto the leaves and back up, and one through the tree; rain on the leaves stays outside the tree.',
    },
  ],
  finish: [
    { from: 1, to: 1, text: 'Tap the leaf; it appears after three stops.' },
    { from: 2, to: 2, text: "Tap the leaf; it appears when the drop reaches the postcard's place." },
    { from: 3, to: 3, text: 'Tap the leaf; it appears after four moves.' },
    {
      from: 4,
      to: 4,
      text: "Tap the leaf; it appears when the drop reaches the postcard's place a second way.",
    },
    {
      from: 5,
      to: 5,
      text: 'Once all four pictures are sorted, tap the book to replay or the leaf to finish.',
    },
    { from: 6, to: 6, text: 'Tap the leaf; it appears when the drop leaves the tree as vapour.' },
    { from: 7, to: 7, text: 'Tap the leaf; it appears when both kinds of trip are home.' },
  ],
  note: [
    {
      from: 7,
      to: 7,
      text: 'How much rain leaves catch varies a lot between trees and storms, so the game names no amount. Rounds without hints mean she found both ways, not that she can explain them.',
    },
    {
      from: 5,
      to: 5,
      text: 'These are drops in particular scenes. How long water stays depends on the conditions. Compare the two snow pictures and point to what changes. A wrong Check counts once and keeps the right placements.',
    },
    {
      from: 6,
      to: 6,
      text: 'Real trees let out a lot of water this way. Rounds without hints mean she found the way through the tree, not that she can explain it.',
    },
    {
      from: 1,
      to: 2,
      text: 'No wrong answers here: every picture shown is a real move. A pretend model with five places: real water takes many more paths, can stay in one place for a very long time, and never has to come back where it started. Rounds without hints move her up, which means she joined in, not that she knows the water cycle.',
    },
    {
      from: 4,
      to: 4,
      text: 'No wrong answers here: every picture shown is a real move, and ones that would repeat the first way are left out. A pretend model with five places: real water takes many more paths, can stay in one place for a very long time, and never has to come back where it started. Rounds without hints move her up, which means she joined in, not that she knows the water cycle.',
    },
    {
      from: 3,
      to: 3,
      text: "Picking a place water can't reach counts as a miss; two make the right ones glow, which counts as help. A pretend model with five places: real water takes many more paths, can stay in one place for a very long time, and never has to come back where it started. Rounds without hints move her up, which means she joined in, not that she knows the water cycle.",
    },
  ],
};
