import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { square, thumbPx, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { commissionerLayout, overlaps } from './layout';
import { CASES, caseFor } from './logic';

const sideways: Record<string, View> = {
  ipad: computeView(1024, 768, NO_INSETS),
  wide: computeView(1366, 768, NO_INSETS),
  phone: computeView(844, 390, NO_INSETS),
  tall: computeView(1024, 1024, NO_INSETS),
};

function targets(level: number, v: View, mirror: boolean): Target[] {
  const L = commissionerLayout(v, caseFor(level), mirror);
  const c = caseFor(level);
  return [
    ...L.points.map((p, i) => square(`point ${c.points[i].id}`, p, L.point)),
    ...L.marks.map((p, i) => square(`mark ${i}`, p, L.mark)),
    ...L.tags.map((p, i) => square(`tag ${i}`, p, L.tag)),
    ...L.buttons.map((p, i) => square(`button ${i}`, p, L.button)),
  ];
}

const seg = (
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  d: { x: number; y: number },
) => {
  const o = (p: typeof a, q: typeof a, r: typeof a) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

describe.each([
  ...Object.entries(UPRIGHT_VIEWS).map(([n, v]) => [`upright ${n}`, v] as const),
  ...Object.entries(sideways).map(([n, v]) => [`sideways ${n}`, v] as const),
])('The Water Commissioner on %s', (_, v) => {
  CASES.forEach((_c, k) => {
    const level = k + 1;
    [false, true].forEach((mirror) => {
      it(`level ${level}${mirror ? ' mirrored' : ''}: points 100, marks at least 64, apart and clear of the corners`, () => {
        const all = targets(level, v, mirror);
        // Size, bounds and corners per target; overlap between round targets by distance.
        expect(all.flatMap((t) => uprightProblems(v, [t], 64))).toEqual([]);
        const clashes = all.flatMap((t, i) =>
          all.slice(i + 1).flatMap((u) => (overlaps(t, t.w, u, u.w) ? [`${t.what} overlaps ${u.what}`] : [])),
        );
        expect(clashes).toEqual([]);
        const L = commissionerLayout(v, caseFor(level), mirror);
        expect(L.point).toBe(100);
        const c = caseFor(level);
        // A higher point is drawn higher on screen; no two slot segments cross.
        c.points.forEach((p, i) =>
          c.points.forEach((q, j) => {
            if (p.h > q.h) expect(L.points[i].y).toBeLessThan(L.points[j].y);
          }),
        );
        // No stone sits on a channel it does not end (the definition's 0.6-unit rule, here a stone's radius plus a margin).
        const near = (
          p: { x: number; y: number },
          a: { x: number; y: number },
          b: { x: number; y: number },
        ) => {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
          return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
        };
        c.slots.forEach(([a, b]) =>
          c.points.forEach((p, k) => {
            if (k === a || k === b) return;
            expect(
              near(L.points[k], L.points[a], L.points[b]),
              `${p.id} near ${c.points[a].id}-${c.points[b].id}`,
            ).toBeGreaterThanOrEqual(L.point / 2 + 10);
          }),
        );
        c.slots.forEach(([a, b], i) =>
          c.slots.forEach(([p, q], j) => {
            if (j > i) expect(seg(L.points[a], L.points[b], L.points[p], L.points[q])).toBe(false);
          }),
        );
        // The quarters' wall (level 4) is drawing only: it stays on screen and clear of every stone and mark.
        L.wall.slice(1).forEach((b, k) => {
          const a = L.wall[k];
          L.points.forEach((p, i) =>
            expect(near(p, a, b), `wall near ${c.points[i].id}`).toBeGreaterThanOrEqual(L.point / 2 + 6),
          );
          L.marks.forEach((m, s) =>
            expect(near(m, a, b), `wall near mark ${s}`).toBeGreaterThanOrEqual(L.mark / 2 + 6),
          );
          [a, b].forEach((e) => {
            expect(e.x).toBeGreaterThan(0);
            expect(e.x).toBeLessThan(v.w);
            expect(e.y).toBeLessThan(v.h);
          });
        });
        expect(L.wall.length > 0).toBe(level === 4);
      });
    });
  });
});

describe('The Water Commissioner thumb sizes', () => {
  it('records the smallest mark in CSS pixels on the 390 × 844 phone', () => {
    const sizes = CASES.map((c) => commissionerLayout(UPRIGHT_VIEWS.phone, c).mark);
    // Points are 100 units (50.8 px); on this phone every slot mark is the full 100 too.
    expect(Math.min(...sizes)).toBe(100);
    expect(thumbPx(Math.min(...sizes))).toBe(50.8);
  });
});
