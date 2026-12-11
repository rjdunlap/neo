import type { Case } from './logic';

// Written by scripts/box-balance-pool.mjs (seed 20261203, 4042 draws, 0 search stops); do not edit by hand.
// Every case passes shapeProblems(4), has fewest in 6–8, and never puts more than three piles on a tray in any reachable position.
export const LEVEL_4_POOL: readonly Case[] = [
  {
    weights: [3, 6, 2],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 1, 0] },
        { blocks: 0, boxes: [2, 1, 3] },
      ],
      [
        { blocks: 6, boxes: [2, 0, 3] },
        { blocks: 0, boxes: [0, 3, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 0] },
        { blocks: 4, boxes: [2, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 3, 8],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 0, 0] },
        { blocks: 4, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 5, boxes: [3, 0, 3] },
        { blocks: 8, boxes: [0, 1, 3] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 2] },
        { blocks: 16, boxes: [3, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 6, 8],
    seesaws: [
      [
        { blocks: 10, boxes: [1, 1, 0] },
        { blocks: 0, boxes: [1, 0, 2] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 8, boxes: [2, 0, 0] },
        { blocks: 4, boxes: [0, 0, 1] },
      ],
    ],
  },
  {
    weights: [7, 3, 8],
    seesaws: [
      [
        { blocks: 2, boxes: [0, 2, 1] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 1, boxes: [1, 3, 0] },
        { blocks: 1, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 0] },
      ],
    ],
  },
  {
    weights: [6, 9, 4],
    seesaws: [
      [
        { blocks: 20, boxes: [2, 0, 0] },
        { blocks: 0, boxes: [1, 2, 2] },
      ],
      [
        { blocks: 18, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 2, boxes: [0, 0, 1] },
        { blocks: 0, boxes: [1, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 5, 9],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1, 0] },
        { blocks: 8, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 3] },
        { blocks: 18, boxes: [0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 2] },
        { blocks: 20, boxes: [1, 0, 0] },
      ],
    ],
  },
  {
    weights: [9, 4, 5],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 2, 1] },
        { blocks: 23, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0] },
        { blocks: 1, boxes: [0, 0, 1] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [1, 3, 0] },
      ],
    ],
  },
  {
    weights: [6, 8, 9],
    seesaws: [
      [
        { blocks: 13, boxes: [1, 0, 0] },
        { blocks: 3, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 18, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 5, boxes: [2, 2, 0] },
        { blocks: 24, boxes: [0, 0, 1] },
      ],
    ],
  },
  {
    weights: [4, 8, 9],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 0, 2] },
        { blocks: 22, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 1, 0] },
        { blocks: 0, boxes: [1, 1, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0] },
        { blocks: 16, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 6, 7],
    seesaws: [
      [
        { blocks: 14, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 8, boxes: [0, 2, 0] },
        { blocks: 2, boxes: [2, 0, 2] },
      ],
      [
        { blocks: 3, boxes: [1, 3, 0] },
        { blocks: 17, boxes: [3, 0, 0] },
      ],
    ],
  },
  {
    weights: [5, 8, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 2] },
        { blocks: 6, boxes: [0, 0, 1] },
      ],
      [
        { blocks: 1, boxes: [3, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 0, 1] },
        { blocks: 10, boxes: [0, 1, 0] },
      ],
    ],
  },
  {
    weights: [9, 8, 3],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 2, 0] },
        { blocks: 5, boxes: [2, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [0, 2, 3] },
        { blocks: 0, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
    ],
  },
  {
    weights: [3, 7, 6],
    seesaws: [
      [
        { blocks: 4, boxes: [0, 0, 0] },
        { blocks: 1, boxes: [1, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 1, 1] },
        { blocks: 12, boxes: [0, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 2] },
        { blocks: 10, boxes: [3, 0, 0] },
      ],
    ],
  },
  {
    weights: [8, 9, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 1, 0] },
        { blocks: 19, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [3, 1, 0] },
        { blocks: 5, boxes: [3, 0, 2] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
    ],
  },
  {
    weights: [8, 5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2, 0] },
        { blocks: 10, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [1, 0, 0] },
        { blocks: 4, boxes: [0, 0, 1] },
      ],
      [
        { blocks: 21, boxes: [1, 0, 3] },
        { blocks: 0, boxes: [3, 1, 3] },
      ],
    ],
  },
  {
    weights: [5, 9, 7],
    seesaws: [
      [
        { blocks: 24, boxes: [0, 1, 0] },
        { blocks: 0, boxes: [2, 1, 2] },
      ],
      [
        { blocks: 4, boxes: [2, 0, 1] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0] },
        { blocks: 9, boxes: [0, 1, 0] },
      ],
    ],
  },
  {
    weights: [8, 5, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 0, 3] },
        { blocks: 10, boxes: [1, 2, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [3, 0, 0] },
        { blocks: 9, boxes: [0, 3, 0] },
      ],
    ],
  },
  {
    weights: [4, 3, 2],
    seesaws: [
      [
        { blocks: 7, boxes: [1, 0, 2] },
        { blocks: 0, boxes: [1, 3, 1] },
      ],
      [
        { blocks: 6, boxes: [0, 2, 3] },
        { blocks: 0, boxes: [3, 2, 0] },
      ],
      [
        { blocks: 5, boxes: [0, 0, 0] },
        { blocks: 3, boxes: [0, 0, 1] },
      ],
    ],
  },
  {
    weights: [2, 8, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 1, 2] },
        { blocks: 6, boxes: [1, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 1, 0] },
        { blocks: 10, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
    ],
  },
  {
    weights: [3, 2, 5],
    seesaws: [
      [
        { blocks: 22, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [1, 2, 3] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 0] },
        { blocks: 1, boxes: [1, 3, 0] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [3, 6, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 0] },
        { blocks: 9, boxes: [1, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 3] },
        { blocks: 24, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 4, 5],
    seesaws: [
      [
        { blocks: 18, boxes: [0, 0, 3] },
        { blocks: 0, boxes: [3, 3, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0] },
      ],
      [
        { blocks: 3, boxes: [2, 0, 0] },
        { blocks: 2, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [3, 8, 2],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 0, 0] },
        { blocks: 4, boxes: [0, 1, 0] },
      ],
      [
        { blocks: 17, boxes: [0, 0, 1] },
        { blocks: 0, boxes: [1, 2, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 3] },
        { blocks: 7, boxes: [3, 0, 3] },
      ],
    ],
  },
  {
    weights: [3, 4, 5],
    seesaws: [
      [
        { blocks: 5, boxes: [1, 0, 0] },
        { blocks: 8, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [3, 0, 3] },
        { blocks: 16, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 3] },
        { blocks: 6, boxes: [2, 0, 3] },
      ],
    ],
  },
  {
    weights: [2, 9, 5],
    seesaws: [
      [
        { blocks: 14, boxes: [0, 0, 0] },
        { blocks: 5, boxes: [0, 1, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 0, 1] },
        { blocks: 0, boxes: [2, 1, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 3] },
        { blocks: 19, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 9, 5],
    seesaws: [
      [
        { blocks: 1, boxes: [2, 1, 0] },
        { blocks: 0, boxes: [2, 0, 2] },
      ],
      [
        { blocks: 5, boxes: [2, 0, 0] },
        { blocks: 19, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 1] },
        { blocks: 8, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [7, 8, 3],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 1, 1] },
        { blocks: 0, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 1] },
        { blocks: 4, boxes: [1, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 3] },
        { blocks: 9, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [4, 6, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 2] },
        { blocks: 6, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 2, 0] },
        { blocks: 13, boxes: [0, 0, 1] },
      ],
      [
        { blocks: 12, boxes: [3, 1, 0] },
        { blocks: 0, boxes: [3, 2, 2] },
      ],
    ],
  },
  {
    weights: [7, 6, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0, 2] },
        { blocks: 5, boxes: [0, 3, 1] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 16, boxes: [3, 0, 1] },
        { blocks: 0, boxes: [3, 3, 0] },
      ],
    ],
  },
  {
    weights: [3, 5, 7],
    seesaws: [
      [
        { blocks: 21, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 10, boxes: [1, 1, 0] },
        { blocks: 3, boxes: [0, 3, 0] },
      ],
      [
        { blocks: 9, boxes: [1, 3, 0] },
        { blocks: 0, boxes: [2, 0, 3] },
      ],
    ],
  },
  {
    weights: [9, 5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 0] },
        { blocks: 15, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 15, boxes: [2, 0, 0] },
        { blocks: 0, boxes: [3, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [1, 2, 0] },
        { blocks: 13, boxes: [0, 0, 1] },
      ],
    ],
  },
  {
    weights: [6, 5, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 3] },
        { blocks: 6, boxes: [1, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 2, 2] },
        { blocks: 1, boxes: [2, 0, 2] },
      ],
      [
        { blocks: 7, boxes: [0, 2, 0] },
        { blocks: 2, boxes: [0, 3, 0] },
      ],
    ],
  },
  {
    weights: [5, 4, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 2] },
        { blocks: 8, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 3, 1] },
        { blocks: 7, boxes: [0, 3, 0] },
      ],
    ],
  },
  {
    weights: [3, 4, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 0] },
        { blocks: 12, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 24, boxes: [3, 0, 0] },
        { blocks: 0, boxes: [1, 3, 3] },
      ],
      [
        { blocks: 13, boxes: [3, 0, 0] },
        { blocks: 4, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [3, 9, 7],
    seesaws: [
      [
        { blocks: 2, boxes: [0, 0, 3] },
        { blocks: 14, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 1, 0] },
        { blocks: 13, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 1, 1] },
        { blocks: 19, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [4, 2, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1, 2] },
        { blocks: 12, boxes: [1, 2, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 3, 0] },
        { blocks: 4, boxes: [2, 0, 0] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [2, 3, 6],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 2, 0] },
        { blocks: 5, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 1, 2] },
        { blocks: 14, boxes: [2, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 3] },
        { blocks: 18, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [9, 6, 2],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 0, 2] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 3, boxes: [2, 0, 0] },
        { blocks: 21, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 2, 2] },
        { blocks: 0, boxes: [2, 0, 3] },
      ],
    ],
  },
  {
    weights: [2, 5, 7],
    seesaws: [
      [
        { blocks: 13, boxes: [0, 0, 1] },
        { blocks: 3, boxes: [1, 3, 0] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 1] },
        { blocks: 3, boxes: [2, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 4, 7],
    seesaws: [
      [
        { blocks: 9, boxes: [0, 2, 0] },
        { blocks: 3, boxes: [1, 3, 0] },
      ],
      [
        { blocks: 14, boxes: [1, 1, 0] },
        { blocks: 1, boxes: [0, 3, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 2] },
        { blocks: 14, boxes: [0, 0, 0] },
      ],
    ],
  },
  {
    weights: [6, 3, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2, 3] },
        { blocks: 9, boxes: [0, 1, 0] },
      ],
      [
        { blocks: 18, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 1, 0] },
        { blocks: 4, boxes: [0, 1, 1] },
      ],
    ],
  },
  {
    weights: [3, 7, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1, 1] },
        { blocks: 7, boxes: [3, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [2, 1, 0] },
        { blocks: 0, boxes: [0, 1, 3] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
    ],
  },
  {
    weights: [4, 5, 6],
    seesaws: [
      [
        { blocks: 3, boxes: [3, 0, 2] },
        { blocks: 12, boxes: [0, 3, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 2] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 14, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [1, 2, 0] },
      ],
    ],
  },
  {
    weights: [8, 2, 7],
    seesaws: [
      [
        { blocks: 5, boxes: [1, 0, 0] },
        { blocks: 4, boxes: [0, 1, 1] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 1] },
        { blocks: 11, boxes: [1, 2, 0] },
      ],
    ],
  },
  {
    weights: [5, 9, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 1, 0] },
        { blocks: 5, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 0, boxes: [1, 1, 0] },
        { blocks: 0, boxes: [0, 0, 2] },
      ],
      [
        { blocks: 18, boxes: [0, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0] },
      ],
    ],
  },
  {
    weights: [3, 9, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 3, 0] },
        { blocks: 14, boxes: [3, 0, 1] },
      ],
      [
        { blocks: 3, boxes: [0, 1, 0] },
        { blocks: 12, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [3, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
    ],
  },
  {
    weights: [3, 6, 9],
    seesaws: [
      [
        { blocks: 24, boxes: [1, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3] },
      ],
      [
        { blocks: 12, boxes: [1, 0, 0] },
        { blocks: 0, boxes: [0, 1, 1] },
      ],
      [
        { blocks: 22, boxes: [0, 0, 0] },
        { blocks: 4, boxes: [0, 3, 0] },
      ],
    ],
  },
  {
    weights: [4, 6, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 0] },
        { blocks: 14, boxes: [1, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 1] },
        { blocks: 6, boxes: [0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 3, 0] },
        { blocks: 22, boxes: [0, 0, 3] },
      ],
    ],
  },
];

// Written by scripts/box-balance-pool.mjs (seed 20261206, 3377 draws); do not edit by hand.
// Every case passes shapeProblems(3), has no finish without Double (limits lifted, depth 14), has fewest with Double in
// 6–9, and never puts more than three piles on a tray in any reachable position with Double.
export const LEVEL_5_POOL: readonly Case[] = [
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 2] },
        { blocks: 10, boxes: [1, 0] },
      ],
      [
        { blocks: 5, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 1] },
      ],
    ],
  },
  {
    weights: [6, 3],
    seesaws: [
      [
        { blocks: 13, boxes: [0, 0] },
        { blocks: 4, boxes: [1, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 0] },
        { blocks: 3, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 8, boxes: [0, 2] },
      ],
      [
        { blocks: 6, boxes: [0, 1] },
        { blocks: 0, boxes: [1, 2] },
      ],
    ],
  },
  {
    weights: [2, 4],
    seesaws: [
      [
        { blocks: 4, boxes: [3, 3] },
        { blocks: 18, boxes: [2, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 1] },
        { blocks: 8, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [5, 3],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 1] },
        { blocks: 0, boxes: [2, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 3] },
        { blocks: 4, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [2, 6],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 2] },
        { blocks: 0, boxes: [1, 3] },
      ],
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 6, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [6, 3],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
      [
        { blocks: 1, boxes: [3, 1] },
        { blocks: 16, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 2] },
        { blocks: 17, boxes: [0, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 8, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [3, 7],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
      [
        { blocks: 11, boxes: [1, 0] },
        { blocks: 0, boxes: [0, 2] },
      ],
    ],
  },
  {
    weights: [7, 3],
    seesaws: [
      [
        { blocks: 4, boxes: [2, 1] },
        { blocks: 14, boxes: [1, 0] },
      ],
      [
        { blocks: 7, boxes: [0, 3] },
        { blocks: 2, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 4, boxes: [1, 3] },
        { blocks: 0, boxes: [3, 0] },
      ],
      [
        { blocks: 7, boxes: [1, 2] },
        { blocks: 0, boxes: [2, 3] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
      [
        { blocks: 8, boxes: [0, 0] },
        { blocks: 0, boxes: [2, 1] },
      ],
    ],
  },
  {
    weights: [5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 7, boxes: [1, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0] },
        { blocks: 4, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [2, 8],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 14, boxes: [1, 0] },
      ],
      [
        { blocks: 5, boxes: [1, 1] },
        { blocks: 15, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [4, 7],
    seesaws: [
      [
        { blocks: 16, boxes: [0, 1] },
        { blocks: 5, boxes: [1, 2] },
      ],
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 2, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [7, 2],
    seesaws: [
      [
        { blocks: 8, boxes: [1, 3] },
        { blocks: 0, boxes: [3, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 1] },
        { blocks: 9, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [4, 3],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 1] },
        { blocks: 2, boxes: [1, 3] },
      ],
      [
        { blocks: 3, boxes: [2, 0] },
        { blocks: 8, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [3, 5],
    seesaws: [
      [
        { blocks: 1, boxes: [3, 0] },
        { blocks: 0, boxes: [0, 2] },
      ],
      [
        { blocks: 0, boxes: [1, 2] },
        { blocks: 8, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [5, 6],
    seesaws: [
      [
        { blocks: 4, boxes: [0, 2] },
        { blocks: 0, boxes: [2, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 1] },
        { blocks: 11, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [3, 5],
    seesaws: [
      [
        { blocks: 7, boxes: [1, 0] },
        { blocks: 0, boxes: [0, 2] },
      ],
      [
        { blocks: 1, boxes: [3, 0] },
        { blocks: 2, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [8, 3],
    seesaws: [
      [
        { blocks: 11, boxes: [2, 0] },
        { blocks: 0, boxes: [3, 1] },
      ],
      [
        { blocks: 8, boxes: [0, 3] },
        { blocks: 1, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [4, 8],
    seesaws: [
      [
        { blocks: 12, boxes: [2, 0] },
        { blocks: 0, boxes: [3, 1] },
      ],
      [
        { blocks: 5, boxes: [3, 0] },
        { blocks: 1, boxes: [0, 2] },
      ],
    ],
  },
  {
    weights: [7, 3],
    seesaws: [
      [
        { blocks: 15, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 1] },
      ],
      [
        { blocks: 10, boxes: [0, 1] },
        { blocks: 0, boxes: [1, 2] },
      ],
    ],
  },
  {
    weights: [6, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 2, boxes: [1, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 1] },
        { blocks: 0, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [7, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 3] },
        { blocks: 9, boxes: [0, 2] },
      ],
      [
        { blocks: 17, boxes: [0, 1] },
        { blocks: 5, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 4, boxes: [1, 1] },
      ],
      [
        { blocks: 0, boxes: [3, 1] },
        { blocks: 11, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [6, 9],
    seesaws: [
      [
        { blocks: 14, boxes: [1, 0] },
        { blocks: 2, boxes: [0, 2] },
      ],
      [
        { blocks: 3, boxes: [0, 2] },
        { blocks: 0, boxes: [2, 1] },
      ],
    ],
  },
  {
    weights: [2, 8],
    seesaws: [
      [
        { blocks: 15, boxes: [2, 0] },
        { blocks: 1, boxes: [1, 2] },
      ],
      [
        { blocks: 17, boxes: [0, 0] },
        { blocks: 5, boxes: [2, 1] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 0] },
        { blocks: 4, boxes: [1, 2] },
      ],
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 0, boxes: [2, 1] },
      ],
    ],
  },
  {
    weights: [6, 5],
    seesaws: [
      [
        { blocks: 11, boxes: [1, 0] },
        { blocks: 0, boxes: [2, 1] },
      ],
      [
        { blocks: 11, boxes: [0, 1] },
        { blocks: 4, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [5, 4],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 1, boxes: [1, 1] },
      ],
      [
        { blocks: 6, boxes: [0, 1] },
        { blocks: 0, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [4, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 2] },
        { blocks: 10, boxes: [0, 0] },
      ],
      [
        { blocks: 4, boxes: [2, 1] },
        { blocks: 15, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 1] },
        { blocks: 3, boxes: [1, 2] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 1] },
      ],
    ],
  },
  {
    weights: [3, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 0] },
        { blocks: 2, boxes: [0, 1] },
      ],
      [
        { blocks: 1, boxes: [1, 3] },
        { blocks: 10, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 1, boxes: [0, 2] },
        { blocks: 5, boxes: [1, 0] },
      ],
      [
        { blocks: 11, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 3] },
      ],
    ],
  },
  {
    weights: [3, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 3] },
        { blocks: 15, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 5, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 3] },
        { blocks: 7, boxes: [0, 2] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 4, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [3, 5],
    seesaws: [
      [
        { blocks: 13, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
      [
        { blocks: 11, boxes: [1, 0] },
        { blocks: 0, boxes: [3, 1] },
      ],
    ],
  },
  {
    weights: [4, 3],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 1] },
        { blocks: 5, boxes: [2, 0] },
      ],
      [
        { blocks: 21, boxes: [0, 0] },
        { blocks: 0, boxes: [3, 3] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 5, boxes: [0, 2] },
      ],
      [
        { blocks: 5, boxes: [1, 1] },
        { blocks: 0, boxes: [2, 2] },
      ],
    ],
  },
  {
    weights: [3, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2] },
        { blocks: 5, boxes: [3, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [4, 6],
    seesaws: [
      [
        { blocks: 4, boxes: [1, 2] },
        { blocks: 12, boxes: [2, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [3, 5],
    seesaws: [
      [
        { blocks: 11, boxes: [1, 1] },
        { blocks: 0, boxes: [3, 2] },
      ],
      [
        { blocks: 0, boxes: [1, 2] },
        { blocks: 7, boxes: [2, 0] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 1] },
        { blocks: 9, boxes: [0, 0] },
      ],
      [
        { blocks: 4, boxes: [1, 1] },
        { blocks: 3, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [3, 4],
    seesaws: [
      [
        { blocks: 2, boxes: [0, 2] },
        { blocks: 0, boxes: [2, 1] },
      ],
      [
        { blocks: 3, boxes: [0, 3] },
        { blocks: 12, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [2, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 1] },
        { blocks: 11, boxes: [0, 0] },
      ],
      [
        { blocks: 16, boxes: [1, 0] },
        { blocks: 4, boxes: [0, 2] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 13, boxes: [0, 3] },
        { blocks: 2, boxes: [3, 1] },
      ],
      [
        { blocks: 14, boxes: [0, 0] },
        { blocks: 0, boxes: [2, 2] },
      ],
    ],
  },
  {
    weights: [9, 8],
    seesaws: [
      [
        { blocks: 1, boxes: [1, 2] },
        { blocks: 8, boxes: [2, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0] },
        { blocks: 10, boxes: [0, 1] },
      ],
    ],
  },
];

// Written by scripts/box-balance-pool.mjs (seed 20261210, 1218 draws, 7 search stops while drawing); do not
// edit by hand. Every case passes shapeProblems(6), has fewest in 8–10 with Double off, and has a reachable graph of at
// most 20000 positions that never puts more than three piles on a tray.
export const LEVEL_6_POOL: readonly Case[] = [
  {
    weights: [9, 4, 5, 6],
    seesaws: [
      [
        { blocks: 24, boxes: [0, 0, 0, 0] },
        { blocks: 5, boxes: [1, 0, 2, 0] },
      ],
      [
        { blocks: 1, boxes: [1, 2, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 3, 0] },
        { blocks: 15, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 19, boxes: [0, 0, 0, 2] },
        { blocks: 1, boxes: [0, 3, 0, 3] },
      ],
    ],
  },
  {
    weights: [8, 5, 2, 3],
    seesaws: [
      [
        { blocks: 16, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 11, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 0, 0] },
        { blocks: 1, boxes: [0, 0, 3, 1] },
      ],
      [
        { blocks: 1, boxes: [2, 0, 3, 0] },
        { blocks: 23, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 9, 5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 0, 3] },
        { blocks: 11, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0, 0] },
        { blocks: 4, boxes: [0, 1, 1, 0] },
      ],
      [
        { blocks: 11, boxes: [0, 0, 0, 0] },
        { blocks: 4, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 3, 0] },
        { blocks: 2, boxes: [0, 2, 2, 0] },
      ],
    ],
  },
  {
    weights: [6, 7, 2, 3],
    seesaws: [
      [
        { blocks: 4, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 0, 0, 3] },
        { blocks: 17, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 22, boxes: [0, 0, 0, 0] },
        { blocks: 3, boxes: [2, 1, 0, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 1, 2] },
      ],
    ],
  },
  {
    weights: [6, 8, 3, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2, 0, 0] },
        { blocks: 5, boxes: [0, 1, 1, 0] },
      ],
      [
        { blocks: 11, boxes: [0, 0, 0, 1] },
        { blocks: 3, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 0] },
        { blocks: 13, boxes: [0, 1, 1, 0] },
      ],
    ],
  },
  {
    weights: [3, 9, 6, 5],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 1, 0, 0] },
        { blocks: 12, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 1, 2, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 0, 3] },
        { blocks: 0, boxes: [0, 0, 3, 1] },
      ],
      [
        { blocks: 3, boxes: [1, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 6, 5, 4],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 0, 0, 3] },
        { blocks: 10, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 0, 0, 1] },
        { blocks: 0, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 3, 0] },
        { blocks: 3, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2, 0] },
      ],
    ],
  },
  {
    weights: [3, 4, 6, 5],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 0, 1, 0] },
        { blocks: 12, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 10, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 0, 3, 0] },
        { blocks: 6, boxes: [0, 0, 0, 3] },
      ],
      [
        { blocks: 7, boxes: [0, 1, 0, 0] },
        { blocks: 0, boxes: [1, 2, 0, 0] },
      ],
    ],
  },
  {
    weights: [4, 6, 5, 2],
    seesaws: [
      [
        { blocks: 18, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 2, 0] },
        { blocks: 6, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 1, 3] },
        { blocks: 7, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 0, boxes: [1, 2, 0, 0] },
        { blocks: 16, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 7, 6, 9],
    seesaws: [
      [
        { blocks: 5, boxes: [3, 1, 0, 0] },
        { blocks: 15, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 0] },
        { blocks: 21, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 2, 2] },
        { blocks: 7, boxes: [0, 0, 0, 3] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 3, 0] },
        { blocks: 0, boxes: [0, 2, 2, 0] },
      ],
    ],
  },
  {
    weights: [8, 6, 3, 5],
    seesaws: [
      [
        { blocks: 3, boxes: [0, 0, 3, 0] },
        { blocks: 12, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 5, boxes: [0, 1, 0, 3] },
        { blocks: 21, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 7, boxes: [0, 0, 3, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 2, 0] },
        { blocks: 0, boxes: [0, 0, 1, 3] },
      ],
    ],
  },
  {
    weights: [7, 8, 3, 4],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 3, boxes: [0, 1, 0, 2] },
        { blocks: 19, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 23, boxes: [2, 0, 0, 0] },
        { blocks: 0, boxes: [3, 2, 0, 0] },
      ],
      [
        { blocks: 1, boxes: [0, 1, 2, 0] },
        { blocks: 15, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [8, 5, 2, 4],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 0, 0, 0] },
        { blocks: 1, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 3, 0] },
        { blocks: 0, boxes: [0, 0, 2, 2] },
      ],
      [
        { blocks: 11, boxes: [0, 3, 0, 0] },
        { blocks: 2, boxes: [3, 0, 0, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0, 3] },
        { blocks: 3, boxes: [0, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 5, 6, 4],
    seesaws: [
      [
        { blocks: 19, boxes: [0, 0, 0, 2] },
        { blocks: 5, boxes: [0, 2, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [3, 1, 0, 0] },
        { blocks: 11, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 6, boxes: [3, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2, 0] },
      ],
    ],
  },
  {
    weights: [4, 2, 7, 5],
    seesaws: [
      [
        { blocks: 5, boxes: [1, 0, 0, 0] },
        { blocks: 5, boxes: [0, 2, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 2, 0] },
        { blocks: 16, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 8, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 2, 9, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 6, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 19, boxes: [1, 0, 0, 0] },
        { blocks: 4, boxes: [3, 0, 1, 0] },
      ],
      [
        { blocks: 1, boxes: [0, 3, 1, 0] },
        { blocks: 16, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0, 1] },
        { blocks: 9, boxes: [0, 1, 0, 0] },
      ],
    ],
  },
  {
    weights: [8, 2, 7, 4],
    seesaws: [
      [
        { blocks: 14, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 1, 0, 3] },
      ],
      [
        { blocks: 9, boxes: [0, 2, 0, 0] },
        { blocks: 0, boxes: [0, 3, 1, 0] },
      ],
      [
        { blocks: 8, boxes: [2, 0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 1, 0] },
        { blocks: 9, boxes: [0, 0, 2, 0] },
      ],
    ],
  },
  {
    weights: [9, 4, 7, 6],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 4, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 0, 1, 1] },
        { blocks: 0, boxes: [0, 0, 2, 2] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 12, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 3, boxes: [1, 2, 0, 0] },
        { blocks: 16, boxes: [0, 1, 0, 0] },
      ],
    ],
  },
  {
    weights: [5, 7, 8, 3],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 2, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [1, 0, 2, 0] },
      ],
      [
        { blocks: 16, boxes: [0, 0, 1, 0] },
        { blocks: 3, boxes: [1, 0, 2, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 1, 0, 2] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 6, 4, 5],
    seesaws: [
      [
        { blocks: 3, boxes: [0, 2, 0, 0] },
        { blocks: 15, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 17, boxes: [0, 0, 1, 0] },
        { blocks: 0, boxes: [3, 0, 3, 0] },
      ],
      [
        { blocks: 14, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 1, 2, 0] },
      ],
      [
        { blocks: 1, boxes: [0, 0, 1, 0] },
        { blocks: 0, boxes: [0, 0, 0, 1] },
      ],
    ],
  },
  {
    weights: [4, 6, 2, 7],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [1, 0, 2, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 0, 2, 0] },
        { blocks: 3, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 2, 0] },
        { blocks: 4, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 14, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 1, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 7, 8, 9],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 0, 2, 0] },
        { blocks: 2, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 11, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 22, boxes: [0, 0, 1, 0] },
        { blocks: 5, boxes: [3, 0, 2, 0] },
      ],
    ],
  },
  {
    weights: [8, 4, 7, 5],
    seesaws: [
      [
        { blocks: 4, boxes: [0, 2, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 17, boxes: [0, 0, 2, 0] },
        { blocks: 0, boxes: [0, 0, 3, 2] },
      ],
      [
        { blocks: 19, boxes: [0, 0, 0, 1] },
        { blocks: 0, boxes: [3, 0, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 3, 0, 0] },
        { blocks: 0, boxes: [0, 0, 0, 3] },
      ],
    ],
  },
  {
    weights: [2, 4, 5, 7],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 0, 2, 0] },
        { blocks: 15, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 9, boxes: [1, 0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 1, 0] },
      ],
      [
        { blocks: 7, boxes: [0, 0, 0, 1] },
        { blocks: 4, boxes: [0, 0, 2, 0] },
      ],
      [
        { blocks: 1, boxes: [3, 1, 0, 0] },
        { blocks: 11, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [9, 6, 5, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 1, 3] },
        { blocks: 19, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 1] },
        { blocks: 19, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 0, 0, 1] },
        { blocks: 16, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [0, 1, 0, 0] },
        { blocks: 8, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 7, 9, 8],
    seesaws: [
      [
        { blocks: 3, boxes: [0, 1, 0, 0] },
        { blocks: 4, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 0, 0, 3] },
        { blocks: 14, boxes: [0, 2, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 3, 0] },
        { blocks: 18, boxes: [0, 0, 1, 0] },
      ],
      [
        { blocks: 5, boxes: [0, 0, 1, 0] },
        { blocks: 0, boxes: [0, 2, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 5, 3, 4],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 3, 0, 0] },
        { blocks: 20, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 0, 0, 0] },
        { blocks: 3, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 17, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [1, 2, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 1, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3, 0] },
      ],
    ],
  },
  {
    weights: [2, 5, 6, 3],
    seesaws: [
      [
        { blocks: 21, boxes: [0, 0, 2, 0] },
        { blocks: 0, boxes: [0, 3, 3, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 6, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 0, boxes: [0, 0, 1, 0] },
      ],
    ],
  },
  {
    weights: [2, 9, 5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 1, 2] },
        { blocks: 11, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 0, 0] },
        { blocks: 7, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [0, 0, 2, 0] },
        { blocks: 12, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 24, boxes: [0, 1, 0, 0] },
        { blocks: 4, boxes: [1, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [4, 6, 7, 3],
    seesaws: [
      [
        { blocks: 3, boxes: [0, 1, 0, 0] },
        { blocks: 9, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [3, 0, 0, 0] },
        { blocks: 0, boxes: [1, 2, 0, 0] },
      ],
      [
        { blocks: 9, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 1, 0, 1] },
      ],
      [
        { blocks: 22, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 2, 0] },
      ],
    ],
  },
  {
    weights: [8, 5, 6, 2],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 1, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 23, boxes: [0, 0, 0, 1] },
        { blocks: 4, boxes: [0, 3, 0, 3] },
      ],
      [
        { blocks: 8, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 1, 1] },
      ],
      [
        { blocks: 2, boxes: [0, 0, 2, 0] },
        { blocks: 0, boxes: [1, 0, 1, 0] },
      ],
    ],
  },
  {
    weights: [3, 9, 7, 8],
    seesaws: [
      [
        { blocks: 2, boxes: [0, 0, 2, 0] },
        { blocks: 1, boxes: [0, 0, 1, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 7, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 6, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [5, 7, 2, 3],
    seesaws: [
      [
        { blocks: 5, boxes: [1, 1, 0, 0] },
        { blocks: 17, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 1, 0] },
        { blocks: 0, boxes: [2, 0, 2, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 3] },
        { blocks: 3, boxes: [0, 0, 3, 0] },
      ],
      [
        { blocks: 2, boxes: [3, 0, 0, 0] },
        { blocks: 17, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [8, 4, 5, 2],
    seesaws: [
      [
        { blocks: 3, boxes: [1, 1, 0, 0] },
        { blocks: 15, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 16, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 2, 3] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 0] },
        { blocks: 12, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 0, 3, 0] },
        { blocks: 23, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [9, 3, 6, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 2, 0, 0] },
        { blocks: 3, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 1, 0] },
      ],
      [
        { blocks: 5, boxes: [0, 0, 3, 3] },
        { blocks: 17, boxes: [0, 0, 2, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 0, boxes: [1, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [8, 9, 2, 3],
    seesaws: [
      [
        { blocks: 17, boxes: [1, 1, 0, 0] },
        { blocks: 0, boxes: [2, 2, 0, 0] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0, 2] },
        { blocks: 3, boxes: [0, 0, 3, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0, 0] },
        { blocks: 9, boxes: [0, 1, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 0, 1] },
        { blocks: 12, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [7, 5, 3, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 0, 1, 0] },
        { blocks: 10, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 2] },
        { blocks: 21, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 16, boxes: [0, 0, 0, 0] },
        { blocks: 2, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 2, boxes: [1, 0, 0, 0] },
        { blocks: 3, boxes: [0, 0, 0, 1] },
      ],
    ],
  },
  {
    weights: [5, 7, 4, 8],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 2, 0] },
        { blocks: 8, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 3] },
        { blocks: 19, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 4, boxes: [0, 2, 0, 0] },
        { blocks: 14, boxes: [0, 0, 1, 0] },
      ],
      [
        { blocks: 0, boxes: [3, 0, 2, 0] },
        { blocks: 11, boxes: [0, 0, 3, 0] },
      ],
    ],
  },
  {
    weights: [8, 6, 2, 7],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3, 3, 0] },
        { blocks: 24, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 1, 0, 0] },
        { blocks: 14, boxes: [1, 0, 0, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 0, 0] },
        { blocks: 3, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [3, 0, 0, 1] },
        { blocks: 17, boxes: [0, 0, 0, 2] },
      ],
    ],
  },
  {
    weights: [7, 4, 2, 5],
    seesaws: [
      [
        { blocks: 1, boxes: [0, 1, 0, 1] },
        { blocks: 0, boxes: [0, 0, 0, 2] },
      ],
      [
        { blocks: 5, boxes: [0, 1, 0, 3] },
        { blocks: 24, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 5, boxes: [1, 0, 2, 0] },
        { blocks: 0, boxes: [2, 0, 1, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 0, 3, 0] },
        { blocks: 9, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [5, 4, 2, 7],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 0, 2, 0] },
        { blocks: 7, boxes: [0, 0, 1, 0] },
      ],
      [
        { blocks: 2, boxes: [0, 1, 2, 0] },
        { blocks: 10, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 1, 3] },
        { blocks: 23, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 6, 5, 9],
    seesaws: [
      [
        { blocks: 3, boxes: [3, 0, 0, 0] },
        { blocks: 0, boxes: [0, 2, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 18, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 3, boxes: [2, 0, 0, 2] },
        { blocks: 0, boxes: [0, 0, 0, 3] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 1, 0] },
        { blocks: 11, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [3, 2, 5, 4],
    seesaws: [
      [
        { blocks: 5, boxes: [0, 1, 0, 0] },
        { blocks: 1, boxes: [2, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 1, 0] },
        { blocks: 11, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 11, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [1, 0, 0, 2] },
      ],
      [
        { blocks: 6, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [2, 6, 7, 9],
    seesaws: [
      [
        { blocks: 15, boxes: [0, 0, 0, 0] },
        { blocks: 1, boxes: [0, 0, 2, 0] },
      ],
      [
        { blocks: 8, boxes: [0, 3, 0, 0] },
        { blocks: 0, boxes: [0, 2, 2, 0] },
      ],
      [
        { blocks: 20, boxes: [1, 0, 0, 0] },
        { blocks: 0, boxes: [2, 3, 0, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0, 1] },
        { blocks: 0, boxes: [0, 0, 3, 0] },
      ],
    ],
  },
  {
    weights: [5, 4, 3, 6],
    seesaws: [
      [
        { blocks: 6, boxes: [0, 0, 1, 0] },
        { blocks: 3, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 3, 0, 2] },
        { blocks: 24, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 21, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [3, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 0, 0, 0] },
        { blocks: 10, boxes: [0, 0, 0, 0] },
      ],
    ],
  },
  {
    weights: [6, 5, 7, 9],
    seesaws: [
      [
        { blocks: 19, boxes: [0, 0, 0, 1] },
        { blocks: 3, boxes: [0, 0, 1, 2] },
      ],
      [
        { blocks: 15, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 3, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 0, boxes: [3, 0, 0, 0] },
      ],
      [
        { blocks: 10, boxes: [0, 0, 1, 0] },
        { blocks: 2, boxes: [0, 3, 0, 0] },
      ],
    ],
  },
  {
    weights: [5, 4, 7, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 0, 0, 2] },
        { blocks: 6, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 2, 0, 0] },
        { blocks: 5, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 1, boxes: [0, 0, 3, 0] },
        { blocks: 19, boxes: [0, 0, 0, 1] },
      ],
      [
        { blocks: 0, boxes: [3, 0, 0, 0] },
        { blocks: 12, boxes: [0, 0, 0, 1] },
      ],
    ],
  },
  {
    weights: [5, 8, 4, 6],
    seesaws: [
      [
        { blocks: 7, boxes: [2, 0, 0, 0] },
        { blocks: 5, boxes: [0, 0, 3, 0] },
      ],
      [
        { blocks: 12, boxes: [0, 0, 0, 0] },
        { blocks: 0, boxes: [0, 0, 3, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 1, 2, 0] },
        { blocks: 16, boxes: [0, 0, 0, 0] },
      ],
      [
        { blocks: 11, boxes: [0, 0, 0, 2] },
        { blocks: 0, boxes: [1, 0, 0, 3] },
      ],
    ],
  },
];

// Written by scripts/box-balance-pool.mjs (seed 20261211, every passing case in 8000 draws); do not edit by hand.
// Every case passes shapeProblems(3), has no finish without Put (Double offered, limits lifted, depth 14), has fewest with
// Put in 6–9, and has a reachable graph with Put of at most 20000 positions that never puts more than three
// piles on a tray.
export const LEVEL_7_POOL: readonly Case[] = [
  {
    weights: [5, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 13, boxes: [1, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 22, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [5, 6],
    seesaws: [
      [
        { blocks: 4, boxes: [3, 0] },
        { blocks: 13, boxes: [0, 1] },
      ],
      [
        { blocks: 23, boxes: [0, 0] },
        { blocks: 1, boxes: [2, 2] },
      ],
    ],
  },
  {
    weights: [8, 4],
    seesaws: [
      [
        { blocks: 4, boxes: [3, 0] },
        { blocks: 0, boxes: [2, 3] },
      ],
      [
        { blocks: 2, boxes: [1, 1] },
        { blocks: 14, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [6, 3],
    seesaws: [
      [
        { blocks: 3, boxes: [1, 1] },
        { blocks: 12, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 15, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 13, boxes: [0, 1] },
      ],
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 14, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 1] },
        { blocks: 0, boxes: [3, 0] },
      ],
      [
        { blocks: 9, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 3] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 15, boxes: [0, 3] },
        { blocks: 2, boxes: [3, 2] },
      ],
      [
        { blocks: 7, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [5, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 18, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [3, 2] },
        { blocks: 11, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [7, 3],
    seesaws: [
      [
        { blocks: 20, boxes: [0, 1] },
        { blocks: 2, boxes: [3, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 2, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [7, 5],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 1] },
        { blocks: 19, boxes: [0, 0] },
      ],
      [
        { blocks: 2, boxes: [2, 0] },
        { blocks: 1, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [4, 8],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 24, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 3] },
        { blocks: 20, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 7, boxes: [0, 1] },
        { blocks: 0, boxes: [3, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 3] },
        { blocks: 9, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 16, boxes: [0, 2] },
        { blocks: 5, boxes: [3, 0] },
      ],
      [
        { blocks: 9, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
    ],
  },
  {
    weights: [4, 9],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1] },
        { blocks: 13, boxes: [0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 2] },
      ],
    ],
  },
  {
    weights: [6, 5],
    seesaws: [
      [
        { blocks: 5, boxes: [3, 2] },
        { blocks: 18, boxes: [0, 3] },
      ],
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 22, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 9, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
      [
        { blocks: 11, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 1] },
      ],
    ],
  },
  {
    weights: [8, 4],
    seesaws: [
      [
        { blocks: 20, boxes: [0, 3] },
        { blocks: 0, boxes: [3, 2] },
      ],
      [
        { blocks: 24, boxes: [0, 0] },
        { blocks: 0, boxes: [2, 2] },
      ],
    ],
  },
  {
    weights: [9, 5],
    seesaws: [
      [
        { blocks: 6, boxes: [3, 0] },
        { blocks: 0, boxes: [2, 3] },
      ],
      [
        { blocks: 14, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 10, boxes: [0, 0] },
      ],
      [
        { blocks: 3, boxes: [0, 1] },
        { blocks: 0, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [5, 4],
    seesaws: [
      [
        { blocks: 3, boxes: [1, 2] },
        { blocks: 16, boxes: [0, 0] },
      ],
      [
        { blocks: 7, boxes: [0, 2] },
        { blocks: 0, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [3, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 1] },
        { blocks: 13, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 9, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [3, 6],
    seesaws: [
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 15, boxes: [1, 0] },
      ],
      [
        { blocks: 9, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 12, boxes: [0, 0] },
      ],
      [
        { blocks: 6, boxes: [1, 0] },
        { blocks: 4, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [5, 7],
    seesaws: [
      [
        { blocks: 8, boxes: [0, 1] },
        { blocks: 0, boxes: [3, 0] },
      ],
      [
        { blocks: 0, boxes: [2, 2] },
        { blocks: 24, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 14, boxes: [0, 0] },
        { blocks: 0, boxes: [2, 2] },
      ],
      [
        { blocks: 0, boxes: [2, 3] },
        { blocks: 1, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [5, 9],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 6, boxes: [0, 1] },
      ],
      [
        { blocks: 14, boxes: [1, 0] },
        { blocks: 0, boxes: [2, 1] },
      ],
    ],
  },
  {
    weights: [2, 4],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1] },
        { blocks: 6, boxes: [0, 0] },
      ],
      [
        { blocks: 0, boxes: [3, 2] },
        { blocks: 2, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 3, boxes: [0, 3] },
        { blocks: 5, boxes: [1, 0] },
      ],
      [
        { blocks: 0, boxes: [1, 2] },
        { blocks: 8, boxes: [0, 0] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 14, boxes: [0, 0] },
        { blocks: 4, boxes: [2, 1] },
      ],
      [
        { blocks: 4, boxes: [3, 0] },
        { blocks: 14, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [5, 3],
    seesaws: [
      [
        { blocks: 19, boxes: [0, 1] },
        { blocks: 1, boxes: [3, 2] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 4, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [6, 4],
    seesaws: [
      [
        { blocks: 10, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 14, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [4, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 10, boxes: [0, 1] },
      ],
      [
        { blocks: 14, boxes: [0, 0] },
        { blocks: 2, boxes: [2, 2] },
      ],
    ],
  },
  {
    weights: [8, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 2] },
        { blocks: 14, boxes: [0, 0] },
      ],
      [
        { blocks: 6, boxes: [1, 0] },
        { blocks: 5, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [7, 3],
    seesaws: [
      [
        { blocks: 0, boxes: [3, 0] },
        { blocks: 18, boxes: [0, 1] },
      ],
      [
        { blocks: 5, boxes: [1, 0] },
        { blocks: 3, boxes: [0, 3] },
      ],
    ],
  },
  {
    weights: [4, 9],
    seesaws: [
      [
        { blocks: 6, boxes: [0, 1] },
        { blocks: 3, boxes: [3, 0] },
      ],
      [
        { blocks: 13, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 1] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 9, boxes: [0, 0] },
        { blocks: 2, boxes: [1, 2] },
      ],
      [
        { blocks: 5, boxes: [0, 2] },
        { blocks: 0, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [3, 2],
    seesaws: [
      [
        { blocks: 0, boxes: [1, 1] },
        { blocks: 5, boxes: [0, 0] },
      ],
      [
        { blocks: 1, boxes: [3, 0] },
        { blocks: 8, boxes: [0, 1] },
      ],
    ],
  },
  {
    weights: [6, 3],
    seesaws: [
      [
        { blocks: 12, boxes: [0, 0] },
        { blocks: 0, boxes: [1, 2] },
      ],
      [
        { blocks: 12, boxes: [0, 2] },
        { blocks: 0, boxes: [3, 0] },
      ],
    ],
  },
  {
    weights: [5, 2],
    seesaws: [
      [
        { blocks: 18, boxes: [0, 0] },
        { blocks: 1, boxes: [3, 1] },
      ],
      [
        { blocks: 0, boxes: [0, 3] },
        { blocks: 1, boxes: [1, 0] },
      ],
    ],
  },
  {
    weights: [2, 3],
    seesaws: [
      [
        { blocks: 3, boxes: [3, 0] },
        { blocks: 6, boxes: [0, 1] },
      ],
      [
        { blocks: 1, boxes: [2, 2] },
        { blocks: 11, boxes: [0, 0] },
      ],
    ],
  },
];
