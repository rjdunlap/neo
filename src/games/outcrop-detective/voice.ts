import type {
  Card,
  Contact,
  Cross,
  Drift,
  HintStep,
  LookId,
  Reason,
  RecordState,
  Ribbon,
  Rock,
} from './logic.ts';

/**
 * Every line whole, with no slot, so each gets a rendered clip. The `*Line` helpers below map the round's events to
 * these ids; `voice.test.ts` checks that every id they can return exists.
 */
const LINES = {
  'game.outcrop-detective': 'Outcrop Detective',
  'outcrop.start.1':
    'This cliff tells a story. Lower is older, and dark rock cuts what was already there. Swap the cards until the story makes this cliff.',
  'outcrop.start.2': 'Some of this cliff is under sand. Make a story that fits what we can see.',
  'outcrop.rules':
    'Layers were laid flat, lower first. Nothing has been flipped. Dark rock cuts the layers that were already there.',
  'outcrop.card.A': 'Lay layer A.',
  'outcrop.card.B': 'Lay layer B.',
  'outcrop.card.C': 'Lay layer C.',
  'outcrop.card.X': 'The dark rock pushes in.',
  'outcrop.lift': 'Now tap another card to swap them.',
  // Play: one line per card as the story builds.
  'outcrop.lay.A.first': 'A is laid down.',
  'outcrop.lay.B.first': 'B is laid down.',
  'outcrop.lay.C.first': 'C is laid down.',
  'outcrop.lay.A.top': 'A is laid on top.',
  'outcrop.lay.B.top': 'B is laid on top.',
  'outcrop.lay.C.top': 'C is laid on top.',
  'outcrop.lay.A.over': 'A is laid over the dark rock.',
  'outcrop.lay.B.over': 'B is laid over the dark rock.',
  'outcrop.lay.C.over': 'C is laid over the dark rock.',
  'outcrop.dark.0': 'The dark rock pushes up from the floor. There is nothing yet for it to cut.',
  'outcrop.dark.1': 'The dark rock pushes up through the bottom layer.',
  'outcrop.dark.2': 'The dark rock pushes up through both layers.',
  'outcrop.dark.3': 'The dark rock pushes up through all three layers.',
  // Why a story does not fit: the first broken rule.
  'outcrop.why.stack.AB': 'In this story B is laid before A, so B would be lower. Here A is lower.',
  'outcrop.why.stack.BC': 'In this story C is laid before B, so C would be lower. Here B is lower.',
  'outcrop.why.cut.A': 'In this story the dark rock comes before A, so it couldn’t cut A. Here it cuts A.',
  'outcrop.why.cut.B': 'In this story the dark rock comes before B, so it couldn’t cut B. Here it cuts B.',
  'outcrop.why.cut.first':
    'In this story the dark rock comes first, so there is nothing for it to cut. Here it cuts A.',
  'outcrop.why.cover.B': 'In this story the dark rock comes after B, so it would cut B. Here B lies over it.',
  'outcrop.why.cover.C':
    'In this story the dark rock comes after C, so it would cut C too. Here C lies over it.',
  'outcrop.why.cover.last':
    'In this story the dark rock comes last, so it would cut C too. Here C lies over it.',
  // Fits and the question.
  'outcrop.fit': 'This story makes this cliff!',
  'outcrop.fit.sand': 'This story fits everything we can see.',
  'outcrop.sure': 'Do the rocks tell this order for sure?',
  'outcrop.answer.yes': 'Yes, only this story',
  'outcrop.answer.unsure': 'Not enough to tell',
  'outcrop.sure.right.1': 'Yes. Every other order breaks something the cliff shows.',
  'outcrop.sure.right.2': 'Right. Could one more look tell them apart?',
  'outcrop.sure.wrong.1':
    'Watch this other order. Every other order breaks something the cliff shows. Only this one fits.',
  'outcrop.sure.wrong.2': 'This story fits too! The sand hides the one place that would tell.',
  // Looks.
  'outcrop.preview.look-sand': 'Brush the sand away where the dark rock meets B.',
  'outcrop.preview.look-low': 'Look closely where the dark rock meets A.',
  'outcrop.preview.look-top': 'Look at the top of C.',
  'outcrop.result.look-low':
    'The dark rock cuts A. We knew that already. That doesn’t tell the two stories apart.',
  'outcrop.result.look-top': 'Pebbles and sky on top of C. That doesn’t tell the two stories apart.',
  'outcrop.result.sand.cut': 'Under the sand, the dark rock runs up through B!',
  'outcrop.result.sand.covers': 'Under the sand, B lies across the flat top of the dark rock!',
  'outcrop.again.fits': 'Your story still fits. Check it.',
  'outcrop.again.cut': 'Now we can see the dark rock cuts B.',
  'outcrop.again.covers': 'Now we can see B lies over the dark rock.',
  'outcrop.close.1': 'Case closed. The cliff tells this story for sure.',
  'outcrop.close.cut': 'The dark rock cuts B, so it came after B. It was this story.',
  'outcrop.close.covers': 'B came after the dark rock. It was this story.',
  // Hints.
  'outcrop.hint.A': 'A is at the bottom and the dark rock cuts it, so A came first.',
  'outcrop.hint.B.after-A': 'B lies on A, so B came next.',
  'outcrop.hint.B.over': 'B lies over the dark rock, so B came after it.',
  'outcrop.hint.B.maybe': 'In a story that fits, B can come after the dark rock.',
  'outcrop.hint.C': 'C is on top and lies over the dark rock, so C came last.',
  'outcrop.hint.X.cut': 'The dark rock cuts B, so it came after B.',
  'outcrop.hint.X.before-B': 'B lies over the dark rock, so the dark rock came before B.',
  'outcrop.hint.X.maybe-1': 'In a story that fits, the dark rock can come right after A.',
  'outcrop.hint.X.maybe-2': 'In a story that fits, the dark rock can come after A and B.',
  'outcrop.hint.fits': 'This story fits. Check it.',
  'outcrop.hint.sure.1': 'Can we see every place the dark rock meets a layer?',
  'outcrop.hint.sure.2': 'Is there a contact we can’t see?',
  'outcrop.hint.look': 'What is under the sand?',
  'outcrop.pick-look': 'Tap a look card first, then Look.',
  // Level 3 (grown-up), two rocks: its own prefix, device speech until the clips are rendered.
  'outcrop3.start':
    'Two rocks pushed into this cliff. The one that cuts the other came later. Make a story that fits what we can see.',
  'outcrop3.rules':
    'Layers were laid flat, lower first. Nothing has been flipped. A rock that pushes in cuts whatever was already there, even another rock.',
  'outcrop3.card.Y': 'The pale rock pushes in.',
  'outcrop3.lay.A.over-pale': 'A is laid over the pale rock.',
  'outcrop3.lay.B.over-pale': 'B is laid over the pale rock.',
  'outcrop3.lay.C.over-pale': 'C is laid over the pale rock.',
  'outcrop3.lay.A.over-both': 'A is laid over both rocks.',
  'outcrop3.lay.B.over-both': 'B is laid over both rocks.',
  'outcrop3.lay.C.over-both': 'C is laid over both rocks.',
  'outcrop3.pale.0': 'The pale rock pushes up from the floor. There is nothing yet for it to cut.',
  'outcrop3.pale.1': 'The pale rock pushes up through the bottom layer.',
  'outcrop3.pale.2': 'The pale rock pushes up through both layers.',
  'outcrop3.pale.3': 'The pale rock pushes up through all three layers.',
  'outcrop3.pale.cross.0': 'The pale rock pushes up from the floor and cuts the dark rock.',
  'outcrop3.pale.cross.1': 'The pale rock pushes up through the bottom layer and the dark rock.',
  'outcrop3.pale.cross.2': 'The pale rock pushes up through both layers and the dark rock.',
  'outcrop3.pale.cross.3': 'The pale rock pushes up through all three layers and the dark rock.',
  'outcrop3.dark.cross.0': 'The dark rock pushes up from the floor and cuts the pale rock.',
  'outcrop3.dark.cross.1': 'The dark rock pushes up through the bottom layer and the pale rock.',
  'outcrop3.dark.cross.2': 'The dark rock pushes up through both layers and the pale rock.',
  'outcrop3.dark.cross.3': 'The dark rock pushes up through all three layers and the pale rock.',
  'outcrop3.why.cut.A': 'In this story the pale rock comes before A, so it couldn’t cut A. Here it cuts A.',
  'outcrop3.why.cut.B': 'In this story the pale rock comes before B, so it couldn’t cut B. Here it cuts B.',
  'outcrop3.why.cut.first':
    'In this story the pale rock comes first, so there is no layer for it to cut. Here it cuts A.',
  'outcrop3.why.cover.B':
    'In this story the pale rock comes after B, so it would cut B. Here B lies over it.',
  'outcrop3.why.cover.C':
    'In this story the pale rock comes after C, so it would cut C too. Here C lies over it.',
  'outcrop3.why.cover.last':
    'In this story the pale rock comes last, so it would cut C too. Here C lies over it.',
  'outcrop3.why.cross.Y':
    'In this story the pale rock pushed in first, so the dark rock would cut it. Here the pale rock cuts the dark rock.',
  'outcrop3.why.cross.X':
    'In this story the dark rock pushed in first, so the pale rock would cut it. Here the dark rock cuts the pale rock.',
  'outcrop3.sure.wrong': 'This story fits too! The sand hides where the two rocks cross.',
  'outcrop3.hint.sure': 'Is there a place we can’t see that would tell which rock came first?',
  'outcrop3.hint.look': 'What is under the sand where the two rocks cross?',
  'outcrop3.preview.look-cross': 'Brush the sand off where the two rocks cross.',
  'outcrop3.result.look-low':
    'The dark rock cuts A. We knew that already. That doesn’t tell the two stories apart.',
  'outcrop3.result.look-top':
    'C lies across both rocks. We knew that already. That doesn’t tell the two stories apart.',
  'outcrop3.preview.look-top': 'Look where C lies over the two rocks.',
  'outcrop3.result.pale-cuts-dark': 'Under the sand, the pale rock runs straight through the dark rock!',
  'outcrop3.result.dark-cuts-pale': 'Under the sand, the dark rock runs straight through the pale rock!',
  'outcrop3.again.pale-cuts-dark': 'Now we can see the pale rock cuts the dark rock.',
  'outcrop3.again.dark-cuts-pale': 'Now we can see the dark rock cuts the pale rock.',
  'outcrop3.close.pale-cuts-dark':
    'The pale rock cuts the dark rock, so the dark rock came first. It was this story.',
  'outcrop3.close.dark-cuts-pale':
    'The dark rock cuts the pale rock, so the pale rock came first. It was this story.',
  'outcrop3.hint.A': 'A is at the bottom and both rocks cut it, so A came first.',
  'outcrop3.hint.C': 'C is on top and lies over both rocks, so C came last.',
  'outcrop3.hint.X.between': 'The dark rock cuts B and C lies over it, so it came after B and before C.',
  'outcrop3.hint.Y.between': 'The pale rock cuts B and C lies over it, so it came after B and before C.',
  'outcrop3.hint.later.Y': 'The pale rock cuts the dark rock, so the pale rock came after it.',
  'outcrop3.hint.later.X': 'The dark rock cuts the pale rock, so the dark rock came after it.',
  'outcrop3.hint.earlier.X': 'The pale rock cuts the dark rock, so the dark rock came first.',
  'outcrop3.hint.earlier.Y': 'The dark rock cuts the pale rock, so the pale rock came first.',
  // Level 4 (grown-up), sand on the crossing, C decides: device speech until the clips are rendered.
  'outcrop4.start':
    'Two rocks pushed into this cliff, and sand hides where they cross. Can you still tell the one story from what shows?',
  'outcrop4.why.cut.C': 'In this story the dark rock comes before C, so it couldn’t cut C. Here it cuts C.',
  'outcrop4.why.pale.cut.C':
    'In this story the pale rock comes before C, so it couldn’t cut C. Here it cuts C.',
  'outcrop4.sure.wrong':
    'Watch what happens if the rocks swap places: that breaks how they meet C. Only one story fits, even with sand on the crossing.',
  'outcrop4.hint.sure': 'Even with sand on the crossing, look at C. Can only one story fit?',
  'outcrop4.hint.C.pale': 'C lies over the dark rock, and the pale rock cuts C, so C came between them.',
  'outcrop4.hint.C.dark': 'C lies over the pale rock, and the dark rock cuts C, so C came between them.',
  'outcrop4.hint.X.cuts-C': 'The dark rock cuts C, so it came after C.',
  'outcrop4.hint.Y.cuts-C': 'The pale rock cuts C, so it came after C.',
  'outcrop4.close.pale':
    'Case closed! Even with sand on the crossing, the pale rock cuts C while C covers the dark rock, so only this story fits.',
  'outcrop4.close.dark':
    'Case closed! Even with sand on the crossing, the dark rock cuts C while C covers the pale rock, so only this story fits.',
  // Level 5 (grown-up), two drifts and two looks: device speech until the clips are rendered.
  'outcrop5.start': 'Sand hides two places on this cliff. Make a story that fits what we can see.',
  'outcrop5.preview.look-cap.X': 'Brush the sand off the top of the dark rock.',
  'outcrop5.preview.look-cap.Y': 'Brush the sand off the top of the pale rock.',
  'outcrop5.result.look-cap.X': 'C lies across the top of the dark rock. It stopped under C.',
  'outcrop5.result.look-cap.Y': 'C lies across the top of the pale rock. It stopped under C.',
  'outcrop5.result.look-low':
    'The dark rock cuts A. We knew that already. That doesn’t tell the stories apart.',
  'outcrop5.again.cap.X': 'Now we can see C lies over the dark rock.',
  'outcrop5.again.cap.Y': 'Now we can see C lies over the pale rock.',
  'outcrop5.fit.still': 'This story still fits everything we can see.',
  'outcrop5.sure.wrong.2': 'This story fits too! Sand hides two places that could tell.',
  'outcrop5.sure.wrong.cap.X':
    'This story fits too! The sand on top of the dark rock hides the place that would tell.',
  'outcrop5.sure.wrong.cap.Y':
    'This story fits too! The sand on top of the pale rock hides the place that would tell.',
  'outcrop5.hint.sure.1': 'Sand hides two places. Could either one change the story?',
  'outcrop5.hint.sure.2': 'There is still sand on the cliff. Could it tell these two stories apart?',
  'outcrop5.hint.look.1': 'What is under the sand? Either drift could tell.',
  'outcrop5.hint.look.2': 'What is under the other drift?',
  'outcrop5.hint.C.after.X': 'C lies over the dark rock, so C came after it.',
  'outcrop5.hint.C.after.Y': 'C lies over the pale rock, so C came after it.',
  'outcrop5.hint.Y.cut': 'The pale rock cuts B, so it came after B.',
  'outcrop5.close.X':
    'Case closed! The dark rock cuts the pale rock, and C lies over the dark rock. So the pale rock, then the dark rock, then C.',
  'outcrop5.close.Y':
    'Case closed! The pale rock cuts the dark rock, and C lies over the pale rock. So the dark rock, then the pale rock, then C.',
  // Level 6 (grown-up), two rocks apart, no look can decide: device speech until the clips are rendered.
  'outcrop6.start': 'Two rocks pushed into this cliff. Make a story that fits what we can see.',
  'outcrop6.sure.wrong': 'This story fits too! Swap the two rocks, and the cliff looks just the same.',
  'outcrop6.answer.look': 'One more look',
  'outcrop6.answer.none': 'No look can tell',
  'outcrop6.close':
    'Case closed! The two rocks never meet, so nothing on this cliff shows which pushed in first. Both stories fit.',
  'outcrop6.preview.look-gap': 'Look between the two rocks.',
  'outcrop6.result.look-gap': 'Plain A and B between them. The two rocks never meet.',
  'outcrop6.result.same': 'That looks the same in both stories.',
  'outcrop6.hint.sure': 'Swap the two rock cards and press Play. Does the cliff change?',
  'outcrop6.hint.decide': 'Do the two rocks meet anywhere? Is any place still hidden?',
} as const;

export type OutcropLine = keyof typeof LINES;

export const VOICE = Object.fromEntries(Object.entries(LINES).map(([id, text]) => [id, [text]])) as Record<
  OutcropLine,
  string[]
>;

/** The words for a line, for the on-screen status. */
export const words = (id: OutcropLine): string => LINES[id];

const isRock = (c: Card): c is Rock => c === 'X' || c === 'Y';
const laterOf = (c: Cross): Rock => (c === 'pale-cuts-dark' ? 'Y' : 'X');

export const cardLine = (c: Card): OutcropLine => (c === 'Y' ? 'outcrop3.card.Y' : `outcrop.card.${c}`);

type N = 0 | 1 | 2 | 3;

/**
 * The Play narration: one line per card of the ribbon. A layer is laid first, on top, or over the rock or rocks that
 * pushed in since the last layer; a rock pushes through the layers before it and, at level 3, through the other rock
 * if that one came first.
 */
export function playLines(r: Ribbon, opts?: { apart?: boolean }): OutcropLine[] {
  return r.map((c, i): OutcropLine => {
    const before = r.slice(0, i);
    const n = before.filter((b) => !isRock(b)).length as N;
    if (isRock(c)) {
      const other: Rock = c === 'X' ? 'Y' : 'X';
      if (!opts?.apart && before.includes(other))
        return c === 'X' ? `outcrop3.dark.cross.${n}` : `outcrop3.pale.cross.${n}`;
      return c === 'X' ? `outcrop.dark.${n}` : `outcrop3.pale.${n}`;
    }
    let k = i;
    while (k > 0 && isRock(r[k - 1])) k--;
    const rocks = r.slice(k, i);
    if (!rocks.length) return n ? `outcrop.lay.${c}.top` : `outcrop.lay.${c}.first`;
    if (rocks.length === 2) return `outcrop3.lay.${c}.over-both`;
    return rocks[0] === 'X' ? `outcrop.lay.${c}.over` : `outcrop3.lay.${c}.over-pale`;
  });
}

export function whyLine(reason: Reason): OutcropLine {
  if (reason.rule === 'stack') return reason.lower === 'A' ? 'outcrop.why.stack.AB' : 'outcrop.why.stack.BC';
  if (reason.rule === 'cross') return `outcrop3.why.cross.${reason.later}`;
  if (reason.rock === 'Y') {
    if (reason.rule === 'cut')
      return reason.first
        ? 'outcrop3.why.cut.first'
        : reason.layer === 'C'
          ? 'outcrop4.why.pale.cut.C'
          : `outcrop3.why.cut.${reason.layer as 'A' | 'B'}`;
    if (reason.layer === 'C' && reason.last) return 'outcrop3.why.cover.last';
    return `outcrop3.why.cover.${reason.layer as 'B' | 'C'}`;
  }
  if (reason.rule === 'cut') {
    if (reason.first) return 'outcrop.why.cut.first';
    return reason.layer === 'A'
      ? 'outcrop.why.cut.A'
      : reason.layer === 'B'
        ? 'outcrop.why.cut.B'
        : 'outcrop4.why.cut.C';
  }
  if (reason.layer === 'C' && reason.last) return 'outcrop.why.cover.last';
  return reason.layer === 'B' ? 'outcrop.why.cover.B' : 'outcrop.why.cover.C';
}

/** The reason a hint gives for the card it moved, in words that never claim the only story before the look. */
export function hintLine(step: HintStep, record: RecordState, truth: Contact): OutcropLine {
  const { card, slot } = step;
  const known: Contact | null = record === 'sand' ? null : record === 'seen' ? 'cut' : truth;
  if (card === 'A') return 'outcrop.hint.A';
  if (card === 'C') return 'outcrop.hint.C';
  if (card === 'B') {
    if (slot === 1) return 'outcrop.hint.B.after-A';
    return known === 'covers' ? 'outcrop.hint.B.over' : 'outcrop.hint.B.maybe';
  }
  if (known === 'cut') return 'outcrop.hint.X.cut';
  if (known === 'covers') return 'outcrop.hint.X.before-B';
  return slot === 1 ? 'outcrop.hint.X.maybe-1' : 'outcrop.hint.X.maybe-2';
}

/** Level 3's hint words: the moved card's reason from the cliff, never claiming the only story before the look. */
export function hintLine3(step: HintStep, cross: Cross | null): OutcropLine {
  const { card } = step;
  if (card === 'A') return 'outcrop3.hint.A';
  if (card === 'C') return 'outcrop3.hint.C';
  if (card === 'B') return 'outcrop.hint.B.after-A';
  const rock = card as Rock;
  if (!cross) return `outcrop3.hint.${rock}.between`;
  return laterOf(cross) === rock ? `outcrop3.hint.later.${rock}` : `outcrop3.hint.earlier.${rock}`;
}

/** Level 4's hint words: C came between the two rocks, and the later rock cuts C. */
export function hintLine4(step: HintStep, cross: Cross): OutcropLine {
  const { card } = step;
  if (card === 'A') return 'outcrop3.hint.A';
  if (card === 'B') return 'outcrop.hint.B.after-A';
  if (card === 'C') return cross === 'pale-cuts-dark' ? 'outcrop4.hint.C.pale' : 'outcrop4.hint.C.dark';
  const rock = card as Rock;
  return laterOf(cross) === rock ? `outcrop4.hint.${rock}.cuts-C` : `outcrop3.hint.${rock}.between`;
}

/**
 * Level 5's hint words, keyed to the moved card and to which drifts are off: never "C came last" while the cap hides
 * the hidden rock's top, and never the hidden rock's contact with C before the cap is off.
 */
export function hintLine5(step: HintStep, hidden: Rock, brushed: readonly Drift[]): OutcropLine {
  const { card } = step;
  const open: Rock = hidden === 'X' ? 'Y' : 'X';
  const crossOff = brushed.includes('cross');
  const capOff = brushed.includes('cap');
  if (card === 'A') return 'outcrop3.hint.A';
  if (card === 'B') return 'outcrop.hint.B.after-A';
  if (card === 'C') return capOff ? 'outcrop3.hint.C' : `outcrop5.hint.C.after.${open}`;
  if (card === open) return crossOff ? `outcrop3.hint.earlier.${open}` : `outcrop3.hint.${open}.between`;
  if (crossOff) return `outcrop3.hint.later.${hidden}`;
  if (capOff) return `outcrop3.hint.${hidden}.between`;
  return hidden === 'X' ? 'outcrop.hint.X.cut' : 'outcrop5.hint.Y.cut';
}

/** What a look card says when picked. Level 5's cap look names the rock under it. */
export const previewLine = (id: LookId, level = 2, hidden: Rock = 'X'): OutcropLine =>
  id === 'look-gap'
    ? 'outcrop6.preview.look-gap'
    : id === 'look-cap'
      ? `outcrop5.preview.look-cap.${hidden}`
      : id === 'look-cross'
        ? 'outcrop3.preview.look-cross'
        : level >= 3 && id === 'look-top'
          ? 'outcrop3.preview.look-top'
          : `outcrop.preview.${id as 'look-sand' | 'look-low' | 'look-top'}`;

/** The pet's words when a wrong Yes at level 5 swaps to another story: what the sand still left hides. */
export const sureWrong5 = (hidden: Rock, brushed: readonly Drift[]): OutcropLine =>
  brushed.length === 0
    ? 'outcrop5.sure.wrong.2'
    : brushed.includes('cross')
      ? `outcrop5.sure.wrong.cap.${hidden}`
      : 'outcrop3.sure.wrong';
