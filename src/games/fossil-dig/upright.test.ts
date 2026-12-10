import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import {
  BADGE_R,
  CARD,
  CHECK_R,
  digLayout,
  FLAG,
  LAYERS,
  placeLayout,
  RECORD_CARD_H,
  RECORD_CARD_W,
  SLOT,
} from './logic';

/**
 * Fossil Dig upright (docs/definitions/phone-portrait.md), with the shared check on top of logic.test.ts's own layout test:
 * the flags, cards, badges and the record card's slots stay clear of Home and help (a 210-tall column) and the guide.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Fossil Dig upright on %s', (_, v) => {
  it.each([1, 2])('level %i: every target clear of the corners', (level) => {
    const L = digLayout(v, level);
    expect(
      uprightProblems(v, [
        ...L.flags.map((f) => square('flag', f, FLAG)),
        ...L.cards.map((c) => square('card', c, CARD)),
        ...L.badges.map((b) => square('badge', b, BADGE_R * 2)),
        square('where slot', L.whereSlot, SLOT),
        square('like slot', L.likeSlot, SLOT),
        square('check', L.check, CHECK_R * 2),
      ]),
    ).toEqual([]);
  });
  it('level 3: every target clear of the corners', () => {
    const L = placeLayout(v);
    expect(
      uprightProblems(v, [
        ...LAYERS.map((l) => square(`${l} flag`, L.layerFlags[l], FLAG)),
        ...L.tray.map((p, i) => ({ what: `tray ${i}`, x: p.x, y: p.y, w: RECORD_CARD_W, h: RECORD_CARD_H })),
        { what: 'sign', x: L.sign.x + L.sign.w / 2, y: L.sign.y + L.sign.h / 2, w: L.sign.w, h: L.sign.h },
        square('first slot', L.firstSlot, SLOT),
        square('check', L.check, CHECK_R * 2),
      ]),
    ).toEqual([]);
  });
});
