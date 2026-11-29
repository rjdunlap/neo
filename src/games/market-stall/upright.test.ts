import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  AWNING,
  BELL_HIT,
  CARD_HIT,
  COIN_HIT,
  GOOD_HIT,
  MAT_BOX,
  MORE_BUTTON,
  moreButtonAt,
  PLANS,
  purseFor,
  shelfX,
  stallLayout,
} from './logic';
import { ANSWER, SHELF_TAG, SHOW_ME, EVIDENCE, shelfLayout } from './shelf-logic';
import { TRADE_CELL, TRADE_MAT, tradeButtons, tradeLayout, tradeSlot } from './trade-logic';

/**
 * Market Stall held upright (chunk 31, docs/definitions/phone-portrait.md): every level on the upright phone views. The
 * targets are the coins of the purse (on the purse level, the number cards), the payment mat and the bell; the stall's awning must start below Home and "?", and
 * its front must end above the purse.
 */
const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  tallest: computeView(360, 800, NO_INSETS, true),
};

describe.each(Object.entries(views))('Market Stall upright on %s', (_, v) => {
  it.each(PLANS.map((p, i) => [i + 1, p] as const))(
    'level %i: coins, mat and bell are whole, apart and clear',
    (_l, plan) => {
      if (plan.mode === 'shelf') {
        // The shelf you cannot pay (level 18): five tags, the two answers, Show me and Next shelf, clear of the evidence.
        const l = shelfLayout(v);
        const t: Target[] = [
          ...l.tags.map((p, i) => square(`tag ${i + 1}`, p, SHELF_TAG)),
          { what: 'Can pay', ...l.can, ...ANSWER },
          { what: "Can't pay", ...l.cannot, ...ANSWER },
          square('Show me', l.show, SHOW_ME),
          { what: 'Next shelf', ...l.next, ...ANSWER },
          { what: 'evidence', ...l.evidence, ...EVIDENCE },
        ];
        expect(uprightProblems(v, t)).toEqual([]);
        expect(l.tags[0].y - SHELF_TAG / 2).toBeGreaterThanOrEqual(210);
        return;
      }
      if (plan.mode === 'trade') {
        const { cx, cy, awningTop } = tradeLayout(v);
        expect(awningTop).toBeGreaterThanOrEqual(210);
        const cells = Array.from({ length: 12 }, (_, i) => {
          const { x, y } = tradeSlot(i);
          return square(`trade coin ${i + 1}`, { x: cx + x, y: cy + 150 + y }, TRADE_CELL);
        });
        const buttons = tradeButtons(v).map((p, i) => square(`trade control ${i + 1}`, p, BELL_HIT + 28));
        expect(uprightProblems(v, [...cells, ...buttons])).toEqual([]);
        expect(cy + 150 + TRADE_MAT.h / 2).toBeLessThanOrEqual(v.h - 425);
        return;
      }
      const { cx, cy, stockX } = stallLayout(v);
      if (plan.mode === 'sell') {
        // Is it enough? (level 16): one good with its tag, the mat of the customer's coins and More, please; no bell.
        const sell: Target[] = [
          { what: 'good', x: stockX, y: cy + GOOD_HIT.y, w: GOOD_HIT.w, h: GOOD_HIT.h },
          { what: 'mat', x: cx - 50, y: cy + 140, w: MAT_BOX.w, h: MAT_BOX.h },
          square('More, please', moreButtonAt(v), MORE_BUTTON),
        ];
        expect(uprightProblems(v, sell)).toEqual([]);
        return;
      }
      // A purse level has three number cards where the coins stand, and no bell; the afford level has no foot row, and its
      // three goods on the shelf (each with its tag) are the targets, with the bell on spend orders.
      const t: Target[] =
        plan.mode === 'purse'
          ? purseFor(v, 3).map((p, i) => ({ what: `card ${i + 1}`, x: p.x, y: p.y, ...CARD_HIT }))
          : plan.mode === 'afford'
            ? [0, 1, 2].map((i) => ({
                what: `good ${i + 1}`,
                x: stockX + shelfX(i),
                y: cy + GOOD_HIT.y,
                w: GOOD_HIT.w,
                h: GOOD_HIT.h,
              }))
            : purseFor(v, plan.coins.length).map((p, i) => square(`coin ${i + 1}`, p, COIN_HIT));
      t.push({ what: 'mat', x: cx - 50, y: cy + 140, w: MAT_BOX.w, h: MAT_BOX.h });
      if (plan.mode !== 'purse')
        t.push(square('bell', { x: cx + MAT_BOX.w / 2 + 30, y: cy + 140 }, BELL_HIT));
      expect(uprightProblems(v, t)).toEqual([]);
    },
  );

  it('lays the shelf out sideways too, on the 1024 × 768 design area', () => {
    const l = shelfLayout({ w: 1024, h: 768 });
    const t: Target[] = [
      ...l.tags.map((p, i) => square(`tag ${i + 1}`, p, SHELF_TAG)),
      { what: 'Can pay', ...l.can, ...ANSWER },
      { what: "Can't pay", ...l.cannot, ...ANSWER },
      square('Show me', l.show, SHOW_ME),
      { what: 'Next shelf', ...l.next, ...ANSWER },
      { what: 'evidence', ...l.evidence, ...EVIDENCE },
    ];
    expect(uprightProblems({ w: 1024, h: 768 }, t)).toEqual([]);
  });

  it('puts the awning below Home and the counter front above the purse', () => {
    const { cy, awningTop } = stallLayout(v);
    expect(awningTop).toBeGreaterThanOrEqual(210);
    expect(awningTop).toBe(cy - AWNING.drop);
    expect(cy + 250).toBeLessThanOrEqual(v.h - 85 - COIN_HIT / 2);
  });
});
