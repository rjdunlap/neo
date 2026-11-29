import type { View } from '../../engine/view';

export const TARGET = 64;
const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM⌫?'];
const GAP = 6;
const MARGIN = 12;
export const PHONE_CONTROL = 88;

export function phoneCrosswordLayout(v: View, w: number, h: number) {
  const columns = KEY_ROWS[0].length;
  const keySize = Math.min(PHONE_CONTROL, Math.floor((v.w - 2 * MARGIN - (columns - 1) * GAP) / columns));
  const pitch = keySize + GAP;
  // The round’s hear-again button occupies the lower left, with its hit area starting at v.h - 114.
  const keysY = v.h - 118 - (KEY_ROWS.length - 1) * pitch - keySize;
  // The bar stays right of the round buttons and moves up if the full-size board needs the room.
  const clueH = 100;
  const boardGap = 32;
  const clue = { x: 150, y: Math.min(110, keysY - h * TARGET - boardGap - clueH), w: v.w - 174, h: clueH };
  const clueEnd = clue.y + clue.h;
  const keys = KEY_ROWS.flatMap((row, r) =>
    [...row].map((key, col) => ({
      key,
      x: v.w / 2 + (col - (row.length - 1) / 2) * pitch,
      y: keysY + keySize / 2 + r * pitch,
    })),
  );
  const tile = Math.min(
    PHONE_CONTROL,
    Math.floor((v.w - 2 * MARGIN) / w),
    Math.floor((keysY - clueEnd - boardGap) / h),
  );
  const board = {
    x: (v.w - w * tile) / 2,
    y: (clueEnd + keysY - h * tile) / 2,
  };
  return { board, clue, keys, keySize, tile };
}

/** Offsets inside the clue bar for arrows and the speaker, with a separate column for text. */
export function clueBarLayout(w: number, h: number, size: number) {
  const pitch = size + 8;
  const speaker = w - 12 - size / 2;
  const previous = speaker - 2 * pitch;
  const textX = 18;
  return {
    speaker,
    next: speaker - pitch,
    previous,
    y: h / 2,
    textX,
    textW: previous - size / 2 - textX - 12,
  };
}
