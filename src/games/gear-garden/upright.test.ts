import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  choiceLayout,
  compareFor,
  compareLayout,
  gapOf,
  gearLayout,
  LEVELS,
  planFor,
  roundFor,
  type Board,
  type Rect,
} from './logic';

/**
 * Gear Garden held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one, over many seeded rounds. The boxes come from
 * `gearLayout` and `choiceLayout`, which the scene places with: the machine face (its tap box 20 larger all round), the
 * tray, Turn-back, level 3's picture of the other machine and its two panels to choose from (level 4 with room for the
 * flower's sign). Level 1 takes a touch anywhere.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

const box = (what: string, r: Rect, grow = 0): Target => ({
  what,
  x: r.x + r.w / 2,
  y: r.y + r.h / 2,
  w: r.w + 2 * grow,
  h: r.h + 2 * grow,
});

describe.each(Object.entries(views))('Gear Garden upright on %s', (_, v) => {
  it.each(cases)('%s level %i: the machine, tray, Turn-back and panels fit and are clear', (_band, level) => {
    const where = `${Math.round(v.w)} x ${Math.round(v.h)}`;
    const machine = (board: Board, withCard: boolean, request = false) => {
      const l = gearLayout(v, board, withCard, request);
      expect(l, where).not.toBeNull();
      if (!l) return;
      const t = [box('the machine', l.face, 20), box('Turn back', l.back)];
      if (gapOf(board) >= 0) t.push(box('the tray', l.tray));
      if (l.card) t.push(box('the other machine', l.card));
      // Level 1 takes a touch anywhere, so its face only has to stay in the view and off the corners.
      expect(uprightProblems(v, planFor(level).anywhere ? [box('the machine', l.face)] : t), where).toEqual(
        [],
      );
    };
    if (planFor(level).level === 5) {
      // Big and small: the two cards, then each machine with its Turn, the other machine's card and Finish.
      const panels = choiceLayout(v);
      expect(panels, where).not.toBeNull();
      expect(
        uprightProblems(
          v,
          panels!.map((p, i) => box(`panel ${i + 1}`, p)),
        ),
        where,
      ).toEqual([]);
      const pair = compareFor(new Rng(5));
      for (const spec of [pair.small, pair.big]) {
        const l = compareLayout(v, spec.board);
        expect(l, where).not.toBeNull();
        if (!l) continue;
        const t = [box('the machine', l.face, 20), box('Turn', l.back), box('Finish', l.tray)];
        if (l.card) t.push(box('the other machine', l.card));
        expect(l.card, where).not.toBeNull();
        expect(Math.min(l.back.w, l.tray.w, l.card!.w), where).toBeGreaterThanOrEqual(100);
        expect(uprightProblems(v, t), where).toEqual([]);
      }
      return;
    }
    for (let seed = 1; seed <= 6; seed++)
      for (const step of roundFor(level, new Rng(seed * 17 + level))) {
        if (step.kind === 'one') machine(step.machine.board, false);
        else {
          const panels = choiceLayout(v);
          expect(panels, where).not.toBeNull();
          expect(
            uprightProblems(
              v,
              panels!.map((p, i) => box(`panel ${i + 1}`, p)),
            ),
            where,
          ).toEqual([]);
          machine(step.pair.a.board, true, step.pair.a.want !== undefined);
          machine(step.pair.b.board, true, step.pair.b.want !== undefined);
        }
      }
  });
});
