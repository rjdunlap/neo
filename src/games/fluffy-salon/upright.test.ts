import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  CARD_BOX,
  isFree,
  LEVELS,
  PAIR_CARD_BOX,
  pairLayout,
  PAT_MIRROR,
  planFor,
  salonLayout,
  TOOL_TAP_PAD,
  toolRadius,
  toolsFor,
  type Box,
} from './logic';

/**
 * Fluffy Salon held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one. The boxes come from `salonLayout` and `pairLayout`, which
 * the scenes place their buttons, request cards and mirror with. A chosen tool grows by 1.12, so each tool is checked at
 * that size.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

const boxAt = (what: string, p: { x: number; y: number }, b: Box): Target => ({
  what,
  x: p.x + b.x + b.w / 2,
  y: p.y + b.y + b.h / 2,
  w: b.w,
  h: b.h,
});

describe.each(Object.entries(views))('Fluffy Salon upright on %s', (_, v) => {
  it.each(cases)('%s level %i: every button and card fits and is clear', (_band, level) => {
    const plan = planFor(level);
    const mode = plan.mode;
    const tap = 2 * (toolRadius(mode) + TOOL_TAP_PAD) * 1.12;
    const where = `${Math.round(v.w)} x ${Math.round(v.h)}`;
    if (level === 9 || level === 10) {
      const l = pairLayout(v);
      expect(l.tall).toBe(true);
      const targets: Target[] = toolsFor(mode).map((t) => square(t, l.pos.get(t)!, tap));
      targets.push(square('the mirror', l.mirror, 108));
      [0, 1].forEach((i) => targets.push(boxAt(`card ${i + 1}`, l.card(i), PAIR_CARD_BOX)));
      expect(uprightProblems(v, targets), where).toEqual([]);
      // The two chairs sit side by side inside the view and below the cards.
      expect(l.seatX[0] + l.half).toBeLessThanOrEqual(l.seatX[1] - l.half + 1e-6);
      expect(l.seatX[0] - l.half).toBeGreaterThanOrEqual(0);
      expect(l.seatX[1] + l.half).toBeLessThanOrEqual(v.w);
      // And above the buttons.
      const topButton = Math.min(...[...l.pos.values()].map((p) => p.y)) - tap / 2;
      expect(l.top + 548, where).toBeLessThanOrEqual(topButton);
      return;
    }
    const l = salonLayout(v, mode);
    expect(l.tall).toBe(true);
    const targets: Target[] = toolsFor(mode).map((t) => square(t, l.pos.get(t)!, tap));
    targets.push(square('the mirror', l.mirror, mode === 'pat' ? 2 * PAT_MIRROR : 108));
    if (!isFree(mode)) targets.push(boxAt('the request card', l.card, CARD_BOX));
    expect(uprightProblems(v, targets), where).toEqual([]);
    // The chair sits above every button, and the mirror ends above the chair.
    const topButton = Math.min(v.h, ...[...l.pos.values()].map((p) => p.y - tap / 2));
    expect(l.floor + 20, where).toBeLessThanOrEqual(topButton);
    expect(l.mirrorFrame.y + l.mirrorFrame.h).toBeLessThan(l.floor);
    expect(l.mirrorFrame.h, where).toBeGreaterThan(250);
  });
});
