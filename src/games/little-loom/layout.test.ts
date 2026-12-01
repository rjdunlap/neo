import { it, expect } from 'vitest';
import { computeView } from '../../engine/view';
import { layout } from './layout';
import { ink, swatch } from '../../art/palette';
import { CLOTH_COLORS } from '../../content/creations';
const lum = (n: number) =>
  [16, 8, 0]
    .map((s) => ((n >> s) & 255) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: number, b: number) =>
  (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
it('finite demonstration yarns and all mark edges have at least 3:1 contrast', () => {
  for (const color of CLOTH_COLORS.slice(0, 3)) {
    expect(contrast(color, swatch.white.fill)).toBeGreaterThanOrEqual(3);
    expect(Math.max(contrast(color, ink), contrast(color, 0xffffff))).toBeGreaterThanOrEqual(3);
  }
  expect(contrast(ink, swatch.white.fill)).toBeGreaterThan(3);
});
it('all controls fit and clear shell/guide with separated pedal targets', () => {
  for (const [w, h] of [
    [1024, 768],
    [768, 1024],
    [1180, 820],
    [820, 1180],
  ]) {
    const v = computeView(w, h),
      l = layout(v);
    for (const row of [l.pots, l.pedals])
      for (const b of [...row, l.shuttle]) {
        expect(b.w).toBeGreaterThanOrEqual(100);
        expect(b.h).toBeGreaterThanOrEqual(100);
        expect(b.x - b.w / 2).toBeGreaterThan(260);
        expect(b.x + b.w / 2).toBeLessThan(v.w);
        expect(b.y - b.h / 2).toBeGreaterThan(130);
        expect(b.y + b.h / 2).toBeLessThan(v.h - 70);
      }
    expect(l.pedals[1].x - l.pedals[0].x - 140).toBeGreaterThanOrEqual(100);
  }
});

import { GAMES } from '../registry';
import { landFor, visibleIn, olderIn, landPages, landLayout } from '../../content/lands';
it('Painted Canyon capacity retains all bands, both sides/pages in every supported view', () => {
  const land = landFor('treehouse');
  expect(land.games.length).toBe(12);
  for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school', 'grownup'] as const) {
    const younger = visibleIn(land, band, GAMES),
      older = olderIn(land, band, GAMES);
    for (const list of [younger, older])
      for (const v of [
        { w: 1024, h: 768 },
        { w: 1024, h: 1365 },
        { w: 1105, h: 768 },
        { w: 1024, h: 1474 },
      ]) {
        const pages = landPages(list, true);
        pages.forEach((page, i) =>
          expect(
            landLayout(page.length, true, v, v.h * land.backdrop.horizon, {
              prev: i > 0,
              next: i < pages.length - 1,
            }),
          ).not.toBeNull(),
        );
      }
  }
});

it.each([
  [1024, 768],
  [844, 390],
  [667, 375],
])('levels 4–7: the cloth picture clears Help at %i × %i', (w, h) => {
  const { sample } = layout(computeView(w, h));
  // GameScene places Help at y=172 with a 38-unit face and RoundButton adds 14 units for hits.
  // Both cloth pictures have a 5-unit frame inset and a 5-unit centered stroke.
  expect(sample.y - 7.5).toBeGreaterThanOrEqual(172 + 38 + 14 + 8);
});

it('levels 4–5: every control is at least 100 square, separated by 16, clear of the guide strip, the loom and the sample', () => {
  for (const [w, h] of [
    [1024, 768],
    [768, 1024],
    [1180, 820],
    [820, 1180],
    [844, 390],
    [390, 844],
    [1366, 1024],
  ]) {
    const v = computeView(w, h),
      l = layout(v);
    const loom = {
      x: l.loom.x - 30,
      y: l.loom.y - 35,
      w: 6 * l.loom.cell + 60,
      h: 8 * l.loom.cell + 65,
    };
    const sample = { x: l.sample.x, y: l.sample.y, w: 6 * l.sample.cell, h: 8 * l.sample.cell };
    const rect = (b: { x: number; y: number; w: number; h: number }) => ({
      l: b.x - b.w / 2,
      r: b.x + b.w / 2,
      t: b.y - b.h / 2,
      b: b.y + b.h / 2,
    });
    const gap = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) =>
      Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
    const plain = (b: { x: number; y: number; w: number; h: number }) =>
      rect({ ...b, x: b.x + b.w / 2, y: b.y + b.h / 2 });
    for (const set of [
      [l.shuttle45, l.undo, ...l.pots4, ...l.pedals4],
      [l.shuttle45, l.undo, ...l.pedals5],
    ]) {
      for (const b of set) {
        const r = rect(b);
        expect(b.w).toBeGreaterThanOrEqual(100);
        expect(b.h).toBeGreaterThanOrEqual(100);
        expect(r.l).toBeGreaterThan(260);
        expect(r.r).toBeLessThanOrEqual(v.w);
        expect(r.t).toBeGreaterThan(130);
        expect(r.b).toBeLessThanOrEqual(v.h - 60);
        expect(gap(r, plain(loom))).toBeGreaterThanOrEqual(16);
        expect(gap(r, plain(sample))).toBeGreaterThanOrEqual(16);
      }
      set.forEach((a, i) =>
        set.slice(i + 1).forEach((b) => expect(gap(rect(a), rect(b))).toBeGreaterThanOrEqual(16)),
      );
    }
    expect(l.pedals5[1].x - l.pedals5[0].x - 140).toBeGreaterThanOrEqual(100);
    expect(l.pedals4[1].x - l.pedals4[0].x - 140).toBeGreaterThanOrEqual(100);
  }
});

it('levels 6–7: holes, tiles, Undo, Check, shuttle and rack are 100 square, 16 apart, clear of the guide, the loom and the target', () => {
  for (const [w, h] of [
    [1024, 768],
    [768, 1024],
    [1180, 820],
    [820, 1180],
    [844, 390],
    [390, 844],
    [1366, 1024],
  ]) {
    const v = computeView(w, h),
      l = layout(v);
    const rect = (b: { x: number; y: number; w: number; h: number }) => ({
      l: b.x - b.w / 2,
      r: b.x + b.w / 2,
      t: b.y - b.h / 2,
      b: b.y + b.h / 2,
    });
    const gap = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) =>
      Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
    const frame = (loom: { x: number; y: number; cell: number }) => ({
      l: loom.x - 30,
      r: loom.x + 6 * loom.cell + 30,
      t: loom.y - 35,
      b: loom.y + 8 * loom.cell + 30,
    });
    const target = {
      l: l.sample.x - 5,
      r: l.sample.x + 6 * l.sample.cell + 5,
      t: l.sample.y - 5,
      b: l.sample.y + 8 * l.sample.cell + 5,
    };
    const guide = { l: 0, r: 260, t: v.h - 270, b: v.h };
    for (const [loom, set] of [
      [l.loom, [l.shuttle67, l.undo6, l.check, ...l.holes]],
      [l.loom7, [l.shuttle67, l.check, ...l.holes, ...l.rack]],
    ] as const) {
      for (const b of set) {
        const r = rect(b);
        expect(b.w).toBeGreaterThanOrEqual(100);
        expect(b.h).toBeGreaterThanOrEqual(100);
        expect(r.l).toBeGreaterThanOrEqual(0);
        expect(r.r).toBeLessThanOrEqual(v.w);
        expect(r.t, `${w}×${h} top`).toBeGreaterThanOrEqual(120); // the definition's reserved top
        expect(r.b).toBeLessThanOrEqual(v.h - 60);
        expect(gap(r, guide), `${w}×${h} guide`).toBeGreaterThan(0);
        expect(gap(r, frame(loom)), `${w}×${h} loom`).toBeGreaterThanOrEqual(16);
        expect(gap(r, target), `${w}×${h} target`).toBeGreaterThanOrEqual(16);
      }
      set.forEach((a, i) =>
        set.slice(i + 1).forEach((b) => expect(gap(rect(a), rect(b))).toBeGreaterThanOrEqual(16)),
      );
    }
  }
});
