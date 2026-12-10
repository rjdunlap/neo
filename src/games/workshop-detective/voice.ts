import { PAIR_IDS, SHARED_LINES, pairLines } from './logic.ts';
import { SHARED3, TRIO_IDS, trioLines } from './logic3.ts';
import { SHARED4, trioLines4 } from './logic4.ts';
import { SHARED5, pairLines5 } from './logic5.ts';
import { scopeLines } from './scope.ts';

/** Every line whole, with no slot, so each gets a rendered clip: 17 per lever pair and the shared ones. */
const perPair = Object.fromEntries(
  PAIR_IDS.flatMap((pair) => Object.entries(pairLines(pair)).map(([id, text]) => [id, [text]])),
);
const shared = Object.fromEntries(Object.entries(SHARED_LINES).map(([id, text]) => [id, [text]])) as Record<
  keyof typeof SHARED_LINES,
  string[]
>;

/** Level 2's lines, under their own `lamp3.` prefix: device speech until the clips are rendered. */
const perTrio = Object.fromEntries(
  TRIO_IDS.flatMap((trio) => Object.entries(trioLines(trio)).map(([id, text]) => [id, [text]])),
);
const shared3 = Object.fromEntries(Object.entries(SHARED3).map(([id, text]) => [id, [text]]));

/** Level 3's lines, under their own `lamp4.` prefix: device speech until the clips are rendered. */
const perTrio4 = Object.fromEntries(
  TRIO_IDS.flatMap((trio) => Object.entries(trioLines4(trio)).map(([id, text]) => [id, [text]])),
);
const shared4 = Object.fromEntries(Object.entries(SHARED4).map(([id, text]) => [id, [text]]));

/** Level 4's lines, under their own `scope.` prefix: device speech until the clips are rendered. */
const scope = Object.fromEntries(Object.entries(scopeLines()).map(([id, text]) => [id, [text]]));

/** Level 5's lines, under their own `lamp5.` prefix: device speech until the clips are rendered. */
const perPair5 = Object.fromEntries(
  PAIR_IDS.flatMap((pair) => Object.entries(pairLines5(pair)).map(([id, text]) => [id, [text]])),
);
const shared5 = Object.fromEntries(Object.entries(SHARED5).map(([id, text]) => [id, [text]]));

export const VOICE = {
  'game.workshop-detective': ['Workshop Detective'],
  'workshop-detective.start': ['One note is right. Mark what the records show, then test.'],
  ...shared,
  ...perPair,
  'lamp3.start': ['Three notes this time. One test can leave two that fit, so test again.'],
  ...shared3,
  ...perTrio,
  ...shared4,
  ...perTrio4,
  ...scope,
  ...shared5,
  ...perPair5,
};
