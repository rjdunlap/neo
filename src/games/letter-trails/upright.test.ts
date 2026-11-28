import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { BIG_LEVEL, PLANS, trailLayout } from './logic';

/**
 * Letter Trails upright (docs/definitions/phone-portrait.md): at every level the tracing box (the trail and the firefly she
 * drags along it) is inside the view, clear of Home, help and the guide, and at least as big as sideways; level 15's faint
 * capital stays off Home. Checked on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Letter Trails upright on %s', (_, v) => {
  it.each(PLANS.map((_p, i) => i + 1))('level %i: the tracing box fits clear of the corners', (level) => {
    const L = trailLayout(v, level);
    expect(L.size).toBeGreaterThanOrEqual(520);
    const box = { what: 'tracing box', x: L.x + L.size / 2, y: L.y + L.size / 2, w: L.size, h: L.size };
    const ghost = {
      what: 'faint capital',
      x: L.ghost.x + L.ghost.size / 2,
      y: L.ghost.y + L.ghost.size / 2,
      w: L.ghost.size,
      h: L.ghost.size,
    };
    expect(uprightProblems(v, level === BIG_LEVEL ? [box, ghost] : [box])).toEqual([]);
  });
});
