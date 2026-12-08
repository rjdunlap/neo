import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { BUBBLE, layout, PUPPET_H, PUPPET_W, standAt, type Box } from './logic';

/**
 * Puppet Stage held upright (chunk 31, docs/definitions/phone-portrait.md): all seven levels on the three upright phone views,
 * the captioned one and a short one. What a level shows to touch: the floor (a touch raises a puppet there), the tassel,
 * the parked puppets, level 3's three bubbles, the story levels' two peeks and marquee cards, level 7's tray, and Bow
 * (with The end).
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const levels = [1, 2, 3, 4, 5, 6, 7];

const box = (what: string, b: { x: number; y: number; w: number; h: number }): Target => ({ what, ...b });

function targets(v: View, level: number): Target[] {
  const l = layout(level, v);
  const out: Target[] = [box('tassel', l.tassel), box('Bow', l.bow)];
  l.curtains.forEach((b, i) => out.push(box(`curtain ${i + 1}`, b)));
  l.bubbles.forEach((b, i) => out.push(box(`bubble ${i + 1}`, b)));
  l.peeks.forEach((b, i) => out.push(box(`peek ${i + 1}`, b)));
  l.cards.forEach((b, i) => out.push(box(`card ${i + 1}`, b)));
  if (l.end) out.push(box('The end', l.end));
  l.tray.forEach((b, i) => out.push(box(`tray ${i + 1}`, b)));
  return out;
}

describe.each(Object.entries(views))('Puppet Stage upright on %s', (_, v) => {
  it.each(levels)(
    'level %i: every touch target is whole, apart, in view and clear of Home and the guide',
    (level) => {
      expect(uprightProblems(v, targets(v, level)), `level ${level}`).toEqual([]);
    },
  );

  it.each(levels)(
    'level %i: a risen puppet is still a whole touch target and two stand apart on the floor',
    (level) => {
      const l = layout(level, v);
      expect(PUPPET_W * l.k).toBeGreaterThanOrEqual(100);
      expect(l.stand.apart).toBeGreaterThanOrEqual(PUPPET_W * l.k);
      if (level >= 4) {
        expect(l.stand.min - (PUPPET_W * l.k) / 2).toBeGreaterThanOrEqual(l.stage.left + l.curtains[0].w);
        expect(l.stand.max + (PUPPET_W * l.k) / 2).toBeLessThanOrEqual(l.stage.right - l.curtains[1].w);
      }
      const two = [standAt(l.stand.min, [], l.stand), standAt(l.stand.min, [l.stand.min], l.stand)];
      expect(Math.abs(two[0] - two[1])).toBeGreaterThanOrEqual(l.stand.apart - 1e-6);
      expect(l.stage.floor).toBeLessThan(v.h - PUPPET_H / 2);
      expect(l.floorTouch.y + l.floorTouch.h / 2).toBeLessThanOrEqual(v.h);
    },
  );

  it.each([4, 5, 6, 7])(
    'level %i: the four marks stand a whole puppet apart so no two puppets overlap',
    (level) => {
      const l = layout(level, v);
      const xs = l.marks.flat().sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++)
        expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(PUPPET_W * l.k - 1e-6);
      expect(l.snap).toBeGreaterThanOrEqual(50);
    },
  );
});

it('the sideways layout is unchanged', () => {
  const v = computeView(1024, 768, NO_INSETS);
  const l = layout(1, v);
  expect(l.portrait).toBe(false);
  expect([l.stage.left, l.stage.floor, l.stage.bottom, l.k, l.stand.apart]).toEqual([180, 461, 511, 1, 160]);
});

describe('level 7 sideways: the tray', () => {
  const overlaps = (a: Box, b: Box) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
  it.each([
    [1024, 768],
    [1662, 768],
  ])('at %i × %i three 130 boxes overlap no peek, card, Bow, The end, seat or the guide corner', (w, h) => {
    const l = layout(7, computeView(w, h, NO_INSETS));
    expect(l.tray).toHaveLength(3);
    const seat = (s: { x: number; y: number }): Box => ({ x: s.x, y: s.y - 30, w: 100, h: 100 });
    const others = [...l.peeks, ...l.cards, l.bow, l.end!, ...l.seats.map(seat)];
    for (const t of l.tray) {
      expect([t.w, t.h]).toEqual([BUBBLE, BUBBLE]);
      expect(t.x - t.w / 2).toBeGreaterThan(150);
      expect(t.y + t.h / 2).toBeLessThanOrEqual(h);
      for (const o of others) expect(overlaps(t, o), JSON.stringify(o)).toBe(false);
    }
    for (let i = 1; i < 3; i++) expect(l.tray[i].x - l.tray[i - 1].x).toBeGreaterThanOrEqual(BUBBLE + 12);
    if (w === 1024)
      expect(l.tray.map((t) => [t.x, t.y])).toEqual([
        [355, 693],
        [497, 693],
        [639, 693],
      ]);
  });
  it('is empty at levels 1–6', () => {
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(layout(level, computeView(1024, 768, NO_INSETS)).tray).toEqual([]);
      expect(
        layout(level, UPRIGHT_VIEWS[Object.keys(UPRIGHT_VIEWS)[0] as keyof typeof UPRIGHT_VIEWS]).tray,
      ).toEqual([]);
    }
  });
});
