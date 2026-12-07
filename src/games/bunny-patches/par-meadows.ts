import type { Board } from './logic';

export interface ParMeadow {
  readonly id: string;
  readonly par: number;
  readonly board: Board;
}

// IDs and orientations are fixed because a player's best hint count refers to this exact board.
// Each digit in answer is the authored one-based column in that row.
const MEADOWS = [
  ['01', 'EEEEECCB FEEEECBB FFHDDDBA FFHHDDDA FFFFDDDA GFFGGDAA GGGGGDAA GGGGGDAA', '64735281', 2],
  ['02', 'BBBFFFFF BBHHHFFF BBEEHFFF BBBEEEEE BBBEEEEG BDDDEGGG AADDDGGG ACCDDGGG', '75268413', 3],
  ['03', 'GFDDCCCC GFDDCCCC FFDDCCCC FEBBCAAA EEBBAAAA EEEBBABH EEEBBABH EEEBBBBH', '14257386', 3],
  ['04', 'AAAAAAAC BAAAAAAC BHHHHHHC BBBBCCCC BBBBCCED FFBBCEED FFBFFFGD FFFFFFGG', '41358627', 2],
  ['05', 'BBBBBFFF BBBBCFFF BBBCCCCC AAACCCCC HAACDDDD HAAAADDD HAADDDDG HADDDEEG', '37425186', 3],
  ['06', 'CEEEEFGG CCEEEFFD CCEEEEFD CCHAEEDD CHHABBDD CAAABBBB AAAABBBB AAAABBBB', '86473152', 2],
  ['07', 'EEEECBHA EEECCBHA EFFFCHHA FFAACAAA FFDAAAAA GFDDADDD GGDDDDDD GGGGGGGG', '63758241', 3],
  ['08', 'AAAAABBB AHHHHBBB ACCCBBBE ACCCCDDE AACCCDDE AFCFFFGE AFFFFFGG AFFFFFGG', '13526847', 2],
  ['09', 'HCAABBBB HCCCBBDD HCBBBBDD CCBBBBDD CEDDDDDF CEEGDDFF CEEGDFFF EEEGGFFF', '41627385', 2],
  ['10', 'CCCCDDFG HBBCDDFG HBBCCDFF HABBBEFF HAABBEEF HABBBEEE HAABBEEE HAAAEEEE', '58471362', 2],
  ['11', 'AAAAAAAB AAAAABAB ACCCDBBB CCCDDBBB CCEDDDDD CCEGDDHF CCGGGDHF HHHHHHHH', '16253847', 2],
  ['12', 'BBBBCCAA BBBBECAA BBBBECCC BDDDECCC BDDEEECF HDDDEECF HDDDEGGG HDDDGGGG', '73624815', 2],
] as const;

export const PAR_MEADOWS: readonly ParMeadow[] = Object.freeze(
  MEADOWS.map(([id, rows, answer, par]) => {
    const patch = Object.freeze([...rows.replaceAll(' ', '')].map((letter) => letter.charCodeAt(0) - 65));
    const solution = Object.freeze([...answer].map((column) => Number(column) - 1));
    return Object.freeze({ id, par, board: Object.freeze({ n: 8, patch, solution }) });
  }),
);
