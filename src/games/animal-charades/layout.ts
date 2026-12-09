import type { View } from '../../engine/view';

/**
 * Where Animal Charades puts things, as a pure function of the view so a test can check both orientations. The stage (the
 * pet's performance) is on top in portrait and on the left in landscape; `n` cards (3, or 4 at level 3) in one row of at
 * least 100 units each; the
 * buttons along the bottom edge from the right so the pet's bottom-left corner stays clear.
 */
export function charadesLayout(v: View, n = 3) {
  const upright = v.h > v.w;
  const gap = 14;
  const card = upright
    ? Math.max(100, Math.min(190, (v.w - 60 - (n - 1) * gap) / n))
    : Math.max(100, Math.min(190, (v.w * 0.5 - 40 - (n - 1) * gap) / n));
  const stage = upright ? Math.min(340, v.w - 40) : 320;
  const radius = 56;
  const buttonY = v.h - 100;
  // Upright, the stage and the cards under it stand a little above the middle of the room over the buttons, so a tall phone
  // does not leave its lower half empty.
  const group = stage + 40 + card;
  const top = upright ? 80 + Math.max(0, (buttonY - radius - 40 - 80 - group) * 0.4) : 0;
  const stageC = upright ? { x: v.w / 2, y: top + stage / 2 } : { x: v.w * 0.26, y: v.h * 0.4 };
  const cx = upright ? v.w / 2 : v.w * 0.7;
  const cardY = upright ? stageC.y + stage / 2 + 40 + card / 2 : v.h * 0.4;
  const cards = Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * (card + gap), y: cardY }));
  const buttons = [0, 1, 2].map((i) => ({ x: v.w - 110 - i * 160, y: buttonY }));
  const seats = [-1, 1].map((i) => ({ x: v.w / 2 + i * 150, y: v.h * 0.45 }));
  return { upright, card, stage, stageC, cx, cards, cardY, buttons, radius, seats };
}

/**
 * Level 4's screen (docs/definitions/animal-charades-family.md#screen-and-controls-layoutts): the board of 18 cards, 6
 * across (one column per animal) and 3 down (one row per action), at least 100 units each in both orientations. Upright
 * it sits under the stage; sideways the stage shrinks on the left and the board fills the right. When room is short the
 * stage shrinks, never the cards (the grown-up band's 64-unit allowance is not used: guessers may be children). The hand
 * (the Peek card) is three cards of at least 150 units in a row, centred while the board is hidden. The reveal spot is
 * the stage's centre, which is empty by then. Buttons and the pet's corner as `charadesLayout`.
 */
export function boardLayout(v: View) {
  const upright = v.h > v.w;
  const gap = 14;
  const cols = 6;
  const rows = 3;
  const radius = 56;
  const buttonY = v.h - 100;
  const card = upright
    ? Math.max(100, Math.min(150, (v.w - 60 - (cols - 1) * gap) / cols))
    : Math.max(100, Math.min(150, (v.w * 0.66 - 40 - (cols - 1) * gap) / cols));
  const boardW = cols * card + (cols - 1) * gap;
  const boardH = rows * card + (rows - 1) * gap;
  // The lowest the board may reach: above the buttons and clear of the pet's bottom-left 190 units.
  const floor = Math.min(buttonY - radius - 16, v.h - 196);
  let stage: number;
  let stageC: { x: number; y: number };
  let boardC: { x: number; y: number };
  if (upright) {
    stage = Math.max(0, Math.min(340, v.w - 40, floor - boardH - 40 - 80));
    const group = stage + 40 + boardH;
    const top = 80 + Math.max(0, (floor - 80 - group) * 0.4);
    stageC = { x: v.w / 2, y: top + stage / 2 };
    boardC = { x: v.w / 2, y: top + stage + 40 + boardH / 2 };
  } else {
    const left = v.w - 20 - boardW;
    stage = Math.max(0, Math.min(320, left - 40));
    stageC = { x: 20 + stage / 2, y: v.h * 0.4 };
    boardC = { x: left + boardW / 2, y: Math.min(v.h * 0.4, floor - boardH / 2) };
  }
  const cards = Array.from({ length: cols * rows }, (_, i) => ({
    x: boardC.x + ((i % cols) - (cols - 1) / 2) * (card + gap),
    y: boardC.y + (Math.floor(i / cols) - (rows - 1) / 2) * (card + gap),
  }));
  const hand = Math.max(150, Math.min(200, (v.w - 80 - 2 * gap) / 3));
  const handY = upright ? v.h * 0.42 : v.h * 0.4;
  const hands = [-1, 0, 1].map((i) => ({ x: v.w / 2 + i * (hand + gap), y: handY }));
  const buttons = [0, 1, 2].map((i) => ({ x: v.w - 110 - i * 160, y: buttonY }));
  const seats = [-1, 1].map((i) => ({ x: v.w / 2 + i * 150, y: v.h * 0.45 }));
  const reveal = Math.max(card * 1.35, Math.min(220, stage * 0.8));
  return { upright, card, stage, stageC, boardC, cards, hand, hands, reveal, buttons, radius, seats };
}
