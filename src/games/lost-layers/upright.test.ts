import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  BTN_H,
  BTN_W,
  CARD_H,
  CARD_W,
  COL_W,
  layersLayout,
  LENS_R,
  LOOK_H,
  LOOK_W,
  petCorner,
  type Rect,
  ROW_H,
  shellButtons,
  ROWS,
  rowCount,
  SLOT_H,
  SLOT_W,
} from './logic';

/**
 * Lost Layers held upright (chunk 31, docs/definitions/phone-portrait.md): both levels, on the three upright phone views,
 * the captioned one and a short one. What a level shows to touch: the two columns of layers (the cove column holds the
 * pieces a finger carries), It fits and Can't tell, the two story cards, and on level 2 the three look cards and the slot.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const levels = [1, 2, 3, 4];

const box = (what: string, p: { x: number; y: number }, w: number, h: number): Target => ({
  what,
  ...p,
  w,
  h,
});

function targets(v: View, level: number): Target[] {
  const L = layersLayout(v, level);
  const n = rowCount(level);
  const top = L.bottom - n * ROW_H;
  const out: Target[] = [
    box('gull column', { x: L.gullX + COL_W / 2, y: top + (n * ROW_H) / 2 }, COL_W, n * ROW_H),
    box('cove column', { x: L.coveX + COL_W / 2, y: top + (n * ROW_H) / 2 }, COL_W, n * ROW_H),
    box(level === 2 || level === 3 ? 'Look' : 'It fits', L.action, BTN_W, BTN_H),
    box("can't tell", L.cantTell, BTN_W, BTN_H),
    ...L.cards.map((c, i) => box(`story card ${i + 1}`, c, CARD_W, CARD_H)),
  ];
  if (level === 2 || level === 3) {
    out.push(box('slot', L.slot, SLOT_W, SLOT_H));
    L.looks.forEach((p, i) => out.push(box(`look ${i + 1}`, p, LOOK_W, LOOK_H)));
  }
  return out;
}

describe.each(Object.entries(views))('Lost Layers upright on %s', (_, v) => {
  it.each(levels)(
    'level %i: every touch target is whole, apart, in view and clear of Home and the guide',
    (level) => {
      expect(uprightProblems(v, targets(v, level)), `level ${level}`).toEqual([]);
    },
  );

  it.each(levels)('level %i: the lens opens inside the view', (level) => {
    const L = layersLayout(v, level);
    expect(L.lens.x - LENS_R).toBeGreaterThanOrEqual(0);
    expect(L.lens.x + LENS_R).toBeLessThanOrEqual(v.w);
    expect(L.lens.y - LENS_R).toBeGreaterThanOrEqual(0);
    expect(L.lens.y + LENS_R).toBeLessThanOrEqual(v.h);
  });

  it.each(levels)('level %i: the buttons stand up from the bottom edge', (level) => {
    const L = layersLayout(v, level);
    const low = Math.max(...targets(v, level).map((t) => t.y + t.h / 2));
    expect(v.h - low).toBeLessThanOrEqual(80);
    expect(L.action.y).toBeGreaterThan(L.bottom);
  });
});

it.each([...Object.entries(views), ['sideways', computeView(1024, 768, NO_INSETS)] as const])(
  'level 3 on %s: the laid cliff fits left of Gull Cliff, clear of Home, the guide and the columns',
  (_, v) => {
    const L = layersLayout(v, 3);
    const r = L.third;
    const top = L.bottom - ROWS * ROW_H;
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(L.gullX);
    expect(r.y).toBeGreaterThanOrEqual(top);
    expect(r.y + r.h).toBeLessThanOrEqual(L.bottom);
    // Rows 2–5, where a laid cliff can sit, stay clear of the pet's corner and the shell buttons.
    const rows25 = { x: r.x, y: top + ROW_H, w: r.w, h: 4 * ROW_H };
    const apart = (a: Rect, b: Rect) =>
      a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
    for (const b of [petCorner(v), ...shellButtons(v)]) expect(apart(rows25, b)).toBe(true);
    expect(L.coveX + COL_W).toBeLessThanOrEqual(v.w);
  },
);

it('the sideways layout is unchanged', () => {
  const v = computeView(1024, 768, NO_INSETS);
  const L = layersLayout(v, 1);
  expect(L.portrait).toBe(false);
  expect([L.gullX, L.coveX, L.bottom]).toEqual([300, 560, 680]);
});
