import type { ParEntry } from './logic';

/**
 * Bubble Cannon level 6's frozen bank (docs/definitions/bubble-cannon-fewest-shots.md): twelve boards in `parseBoard`'s
 * text form, each with the twelve-colour queue the cannon loads from. Written by scripts/bubble-cannon-par.mjs; par is
 * worked out from these by `parShots`, never typed in. Bump `version` when a change to the model moves a par.
 */
export const PAR_BANK: { version: number; boards: ParEntry[] } = {
  version: 1,
  boards: [
    {
      // pocket, par 6, beatable looking two shots ahead
      rows: [
        'G B R G Y Y Y',
        'Y R G R B Rb',
        'G R Y G R . .',
        'Gd Rm Y Y Gh .',
        '. . Y Y R . .',
      ],
      queue: 'YGRYBGBYRBGR',
    },
    {
      // pocket, par 5, beatable looking two shots ahead
      rows: [
        'B B R G R B B',
        'B B B G R Bb',
        'B B Gm Y Yd . .',
        'B R Y Yc R .',
        '. . . G . . .',
      ],
      queue: 'YGBGRRGBRYYB',
    },
    {
      // pocket, par 6
      rows: [
        'B B R R B R R',
        'B B B R B Yb',
        'B Bh G G G . .',
        'Bc Y Gm Y R .',
        '. . G . Y . .',
      ],
      queue: 'YGBRBGYRYGBR',
    },
    {
      // pocket, par 5
      rows: [
        'B B B R B B B',
        'Rc G R G R B',
        '. . Y Y B Bb B',
        '. B Y B Bd R',
        '. . B Bm R . .',
      ],
      queue: 'RBBGYBYGGRYR',
    },
    {
      // bunch, par 6, beatable looking two shots ahead
      rows: [
        'Y Y Y B B R Y',
        'Y . Y B . .',
        'Y Gb . . R . .',
        'Rd R Yh . Rm G',
        '. Y . . R R G',
      ],
      queue: 'GGYGBRBRRBYY',
    },
    {
      // bunch, par 5, beatable looking two shots ahead
      rows: [
        'B B G R R R R',
        '. G G B R .',
        '. Gh Y R . Gm Y',
        '. . Y . Gc Yb',
        '. . . . . . Y',
      ],
      queue: 'RYGBBYBYRRGG',
    },
    {
      // bunch, par 5
      rows: [
        'B G R Y B R G',
        'B . . R B .',
        '. Bd Bh . Gm Y Y',
        'Rb . . . R .',
        '. R . . R R .',
      ],
      queue: 'BGRGRYYBRYBG',
    },
    {
      // bunch, par 4
      rows: [
        'Y Y Y R Y B B',
        '. Y Y . R B',
        'R Ym Yb . . Y B',
        'Yh G . . . Gd',
        'Y . . . . Y .',
      ],
      queue: 'GGBRBBYYGYRR',
    },
    {
      // mixed, par 6, beatable looking two shots ahead
      rows: [
        'R B Y B Y B R',
        'Y G G B B R',
        'Y Ym G B Gb R .',
        'Rh G B . Gd Y',
        'B . . . . Y .',
      ],
      queue: 'GYYRYBRRBGBG',
    },
    {
      // mixed, par 6, beatable looking two shots ahead
      rows: [
        'G Y Y R R B B',
        'B Y Y R B R',
        '. B G G R G Bm',
        'B . G Rb . B',
        'Rd Rh . . B B B',
      ],
      queue: 'BGRBYGGYBRRY',
    },
    {
      // mixed, par 5
      rows: [
        'G R R G Y Y Y',
        'R G G G G B',
        'Rb B B G Rm B Y',
        'Bd G G Gh G R',
        'B G G . G Y .',
      ],
      queue: 'GRBBGYYYRBGR',
    },
    {
      // mixed, par 5
      rows: [
        'B B B B B Y G',
        'B B G B G Y',
        'Gc B . B Bm Y Yh',
        '. R Y R . Yb',
        '. . Y R . Y Y',
      ],
      queue: 'RRYYGBYRBBGG',
    },
  ],
};
