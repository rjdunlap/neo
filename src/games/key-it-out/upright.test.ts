import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  ROW,
  SCHOOL_ROW,
  entryParts,
  layout,
  maxScroll,
  rowParts,
  sketchCells,
  tableParts,
  type Box,
} from './layout';

/**
 * Key It Out held upright, on the upright screens, the short captioned phone the browser play uses (390 × 625), and two
 * sideways views. Upright, the Sketches and Key pages share the page area and are checked one tab at a time.
 */
const shortPhone = captionPlace(computeView(390, 625, NO_INSETS, true), true).game;
const sideways = captionPlace(computeView(625, 390, NO_INSETS), true).game;
const tablet = captionPlace(computeView(1024, 768, NO_INSETS), true).game;
const views = { ...UPRIGHT_VIEWS, shortPhone, sideways, tablet };
type V = (typeof views)[keyof typeof views];

const target = (what: string, b: Box): Target => ({ what, ...b });

const chrome = (v: V, table = false, school = false) => {
  const l = layout(v, table, school);
  return [
    ...(l.prev ? [target('back', l.prev)] : []),
    ...(l.next ? [target('next', l.next)] : []),
    target('name plate', l.plate),
    target('notes', l.notes),
    target('Key tab', l.tabs.key),
    target('Help', l.tabs.help),
    ...(l.tabs.sketches ? [target('Sketches tab', l.tabs.sketches)] : []),
    ...(l.tabs.table ? [target('Table tab', l.tabs.table)] : []),
  ];
};
const cells = (v: V, n: number, table = false, school = false) =>
  sketchCells(layout(v, table, school), n).map((b, i) => target(`sketch ${i + 1}`, b));
/** The rows wholly on the page before it scrolls, on screen: a key row's question and two ends, or a table row's name and cells. */
function pageRows(v: V, rows: number, table = false, of: 'key' | 'table' = 'key', school = false) {
  const l = layout(v, table, school);
  const x0 = l.page.x - l.page.w / 2,
    y0 = l.page.y - l.page.h / 2;
  const out: Target[] = [];
  const at = (what: string, b: Box) => target(what, { ...b, x: b.x + x0, y: b.y + y0 });
  for (let i = 0; i < rows && (i + 1) * l.row <= l.page.h; i++) {
    if (of === 'table') {
      const parts = tableParts(l, i);
      out.push(at(`table row ${i + 1} name`, parts.name));
      parts.cells.forEach((b, c) => out.push(at(`table row ${i + 1} cell ${c + 1}`, b)));
      continue;
    }
    const parts = rowParts(l, i);
    for (const k of ['question', 'yes', 'no'] as const) out.push(at(`row ${i + 1} ${k}`, parts[k]));
  }
  return out;
}
const keyRows = (v: V, rows: number, table = false) => pageRows(v, rows, table);

describe.each(Object.entries(views))('Key It Out on %s', (name, v) => {
  it.each([6, 9])(
    'lays out the strip, tabs and Help with %i sketches and with the key: at least 64 units, apart, in view, clear of Home and the guide',
    (n) => {
      const l = layout(v);
      const pages = l.upright ? [cells(v, n), keyRows(v, n - 1)] : [[...cells(v, n), ...keyRows(v, n - 1)]];
      for (const page of pages)
        expect(uprightProblems(v, [...chrome(v), ...page], 64), `${name}`).toEqual([]);
      // The note and the page are pictures: in view and apart from the strip and tabs.
      expect(
        uprightProblems(v, [target('strip', l.strip), target('note', l.note), target('page', l.page)], 0),
      ).toEqual([]);
    },
  );

  it.each([9, 12])(
    'with the table (levels 3–4, %i in the guide) fits four tabs, the key and the table rows: at least 64 units, apart, in view',
    (guide) => {
      const l = layout(v, true);
      expect(l.tabs.table).not.toBeNull();
      const pages = l.upright
        ? [cells(v, 9, true), keyRows(v, guide - 1, true), pageRows(v, guide, true, 'table')]
        : [
            [...cells(v, 9, true), ...keyRows(v, guide - 1, true)],
            [...cells(v, 9, true), ...pageRows(v, guide, true, 'table')],
          ];
      for (const page of pages)
        expect(uprightProblems(v, [...chrome(v, true), ...page], 64), `${name}`).toEqual([]);
    },
  );

  it('keeps the page above a caption bubble when upright', () => {
    const l = layout(v);
    const caption = captionPlace(v, true);
    if (l.upright && caption.mode === 'bubble' && caption.band)
      expect(l.page.y + l.page.h / 2).toBeLessThanOrEqual(caption.band.y);
  });
});

describe('Key It Out on the short captioned phone', () => {
  it('fits the strip, the tabs and at least three key rows above the caption, and slides the rest', () => {
    const l = layout(shortPhone);
    expect(l.upright).toBe(true);
    expect(Math.floor(l.page.h / ROW)).toBeGreaterThanOrEqual(3);
    expect(maxScroll(l, 5)).toBeGreaterThan(0);
    expect(maxScroll(l, 8)).toBe(8 * ROW - l.page.h);
  });

  it('gives each of nine sketches a cell of at least 64 units without scrolling', () => {
    for (const c of sketchCells(layout(shortPhone), 9)) expect(Math.min(c.w, c.h)).toBeGreaterThanOrEqual(64);
  });
});

describe('Key It Out target sizes', () => {
  it('records the smallest target in CSS pixels at 390 x 844: a branch end, 44.7', () => {
    const v = UPRIGHT_VIEWS.phone;
    const all = [...chrome(v), ...cells(v, 9), ...keyRows(v, 8)];
    expect(thumbPx(Math.min(...all.map((t) => Math.min(t.w, t.h))))).toBe(44.7);
  });
});

describe.each(Object.entries(views))('Key It Out level 5 (school) on %s', (name, v) => {
  const l = layout(v, false, true);

  it('lays out the strip, tabs, Help, four sketches and the three key rows: at least 100 units, apart, in view', () => {
    const pages = l.upright
      ? [cells(v, 4, false, true), pageRows(v, 3, false, 'key', true)]
      : [[...cells(v, 4, false, true), ...pageRows(v, 3, false, 'key', true)]];
    for (const page of pages)
      expect(uprightProblems(v, [...chrome(v, false, true), ...page], 100), `${name}`).toEqual([]);
    expect(
      uprightProblems(v, [target('strip', l.strip), target('note', l.note), target('page', l.page)], 0),
    ).toEqual([]);
    for (const b of [l.plate, l.tabs.key, l.tabs.help, ...(l.prev ? [l.prev, l.next!] : [])])
      expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(100);
    for (let i = 0; i < 3; i++)
      for (const b of Object.values(rowParts(l, i))) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(100);
  });

  it('fits all three key rows on the page without scrolling, the note above it, clear of a caption bubble', () => {
    expect(l.row).toBe(SCHOOL_ROW);
    expect(maxScroll(l, 3)).toBe(0);
    expect(l.note.y + l.note.h / 2).toBeLessThanOrEqual(l.page.y - l.page.h / 2);
    const caption = captionPlace(v, true);
    const band = caption.mode === 'bubble' ? caption.band : null;
    if (!band) return;
    if (l.upright) expect(l.page.y + l.page.h / 2).toBeLessThanOrEqual(band.y);
    else {
      // Sideways: the key panel, Help and strip right of the bubble, the sketch grid above it.
      for (const b of [l.page, l.tabs.help, l.tabs.key, l.strip])
        expect(b.x - b.w / 2).toBeGreaterThanOrEqual(band.x + band.w + 10);
      expect(l.page.x + l.page.w / 2).toBeLessThanOrEqual(v.w - 10);
      expect(l.sketches.y + l.sketches.h / 2).toBeLessThanOrEqual(band.y);
    }
  });

  it("fits level 6's entry view in the same three rows: the back arrow and both name ends at least 100 units, in view", () => {
    const x0 = l.page.x - l.page.w / 2,
      y0 = l.page.y - l.page.h / 2;
    const ends = [0, 1, 2].map((i) => {
      const b = entryParts(l, i).end;
      expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(100);
      expect(entryParts(l, i).words.x - entryParts(l, i).words.w / 2).toBeGreaterThan(b.x + b.w / 2);
      return target(['entry back', 'entry one', 'entry other'][i], { ...b, x: b.x + x0, y: b.y + y0 });
    });
    const page = l.upright ? ends : [...cells(v, 4, false, true), ...ends];
    expect(uprightProblems(v, [...chrome(v, false, true), ...page], 100), `${name}`).toEqual([]);
  });

  it('chooses from the sketch grid sideways instead of the arrows, and keeps the arrows upright', () => {
    expect(!!l.prev).toBe(l.upright);
    expect(!!l.tabs.sketches).toBe(l.upright);
  });
});

describe('Key It Out level 5 on the short captioned phone', () => {
  it('starts the page at y = 430 with three 110-unit key rows above the caption bubble', () => {
    const l = layout(shortPhone, false, true);
    expect(l.page.y - l.page.h / 2).toBe(430);
    expect(Math.floor(l.page.h / SCHOOL_ROW)).toBeGreaterThanOrEqual(3);
  });

  it('leaves the grown-up levels their sizes', () => {
    expect(layout(shortPhone).row).toBe(ROW);
    expect(layout(shortPhone).school).toBe(false);
  });
});
