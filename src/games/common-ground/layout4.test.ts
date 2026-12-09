import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { UPRIGHT_VIEWS } from '../upright-check';
import { cellAt4, porch6, roomLayout4 } from './layout';

type Box = { x: number; y: number; w: number; h: number };
const VIEWS: Record<string, View> = {
  ...UPRIGHT_VIEWS,
  ipadUpright: { w: 768, h: 1024, scale: 0.5, upright: true },
  sideways: { w: 1024, h: 768, scale: 1 },
  wide: { w: 1280, h: 768, scale: 1 },
  shortSideways: captionPlace(computeView(844, 390, NO_INSETS), true).game,
};
const overlap = (a: Box, b: Box) =>
  a.x - a.w / 2 < b.x + b.w / 2 &&
  b.x - b.w / 2 < a.x + a.w / 2 &&
  a.y - a.h / 2 < b.y + b.h / 2 &&
  b.y - b.h / 2 < a.y + a.h / 2;

describe('Common Ground level 4 layout', () => {
  it.each(Object.entries(VIEWS))(
    'fits %s: 100-unit cells, every target inside and apart, the corners clear',
    (_, v) => {
      const l = roomLayout4(v);
      expect(l.floor.cell).toBeGreaterThanOrEqual(100);
      const floor: Box = { x: l.floor.cx, y: l.floor.cy, w: l.floor.w, h: l.floor.h };
      const buttons: Box[] = [
        ...l.tray.map((t) => ({ ...t, w: 110, h: 110 })),
        { ...l.visit, w: 112, h: 112 },
        { ...l.undo, w: 112, h: 112 },
      ];
      const all: Box[] = [floor, ...l.cards, ...buttons];
      for (const b of all) {
        expect(b.x - b.w / 2).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w / 2).toBeLessThanOrEqual(v.w);
        expect(b.y - b.h / 2).toBeGreaterThanOrEqual(0);
        expect(b.y + b.h / 2).toBeLessThanOrEqual(v.h);
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) expect(overlap(all[i], all[j]), `${i} ${j}`).toBe(false);
      // The door under cell 6 and the friends beside the floor stay clear of the tray and buttons.
      const door: Box = { x: l.cells[6].x, y: l.fixture.bottomY, w: 70, h: 56 };
      for (const b of buttons) expect(overlap(door, b), `door ${JSON.stringify(b)}`).toBe(false);
      for (const p of l.wait)
        for (const b of [...buttons, ...l.cards])
          expect(
            overlap({ ...p, w: 90, h: 100 }, b),
            `friend ${JSON.stringify(p)} ${JSON.stringify(b)}`,
          ).toBe(false);
      // Home and help sit top left; the pet bottom left.
      const corner: Box = { x: 60, y: 90, w: 120, h: 180 };
      for (const b of all) expect(overlap(corner, b), `corner ${JSON.stringify(b)}`).toBe(false);
      for (const b of buttons) expect(b.x < 150 && b.y > v.h - 150).toBe(false);
      l.cells.forEach((c, i) => expect(cellAt4(l, c.x, c.y)).toBe(i));
    },
  );

  it.each(Object.entries(VIEWS))(
    'level 6 in %s: Won’t fit, Porch and Later reuse the Undo and Visit spots, and the porch touches no target',
    (_, v) => {
      const l = roomLayout4(v);
      const porch = porch6(l);
      expect(porch.x + porch.w / 2).toBeLessThanOrEqual(v.w);
      expect(porch.y + porch.h / 2).toBeLessThanOrEqual(v.h);
      expect(porch.x - porch.w / 2).toBeGreaterThanOrEqual(l.floor.left + l.floor.w);
      const others: Box[] = [
        ...l.cards,
        ...l.tray.map((t) => ({ ...t, w: 110, h: 110 })),
        { ...l.visit, w: 112, h: 112 },
        { ...l.undo, w: 112, h: 112 },
        // The friend at the last spot stands on the porch step; the other two stay clear of it.
        ...l.wait.slice(0, 2).map((p) => ({ x: p.x, y: p.y + 40, w: 90, h: 100 })),
      ];
      for (const b of others) expect(overlap(porch, b), `porch ${JSON.stringify(b)}`).toBe(false);
    },
  );
});
