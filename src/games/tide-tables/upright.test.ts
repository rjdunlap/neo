import { expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { tableLayout } from './layout';

const shortPhone = captionPlace(computeView(390, 625, NO_INSETS, true), true);
const sideways = captionPlace(computeView(625, 390, NO_INSETS), true);
const views = { ...UPRIGHT_VIEWS, shortPhone: shortPhone.game, sideways: sideways.game };

const cases = Object.entries(views).flatMap(([name, view]) => [
  { name, view, rows: 4, jobs: 3, harbors: 1 },
  { name, view, rows: 6, jobs: 4, harbors: 1 },
  { name, view, rows: 4, jobs: 3, harbors: 2 },
]);

it.each(cases)(
  'keeps every touch target clear of each other and the shell at $name ($rows rows, $jobs jobs, $harbors harbors)',
  ({ view, rows, jobs, harbors }) => {
    const layout = tableLayout(view, rows, jobs, harbors);
    const targets = [...layout.harbors, ...layout.rows, ...layout.jobs, ...layout.actions].map((b, i) => ({
      ...b,
      what: `target ${i}`,
    }));
    expect(uprightProblems(view, targets, 64)).toEqual([]);
    const smallest = Math.min(...targets.map(({ w, h }) => Math.min(w, h)));
    if (rows === 4 && harbors === 1) expect(thumbPx(smallest)).toBe(48.8);
    else expect(smallest).toBeGreaterThanOrEqual(66);
    const caption = captionPlace(view, true);
    if (caption.mode === 'bubble' && caption.band) {
      const { x, y, w } = caption.band;
      expect(targets.every((box) => box.y + box.h / 2 <= y || box.x - box.w / 2 >= x + w)).toBe(true);
    }
  },
);
