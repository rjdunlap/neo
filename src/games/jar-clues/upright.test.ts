import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { JAR_OUTER } from './art';
import {
  MIN_CELL,
  SCHOOL_MIN,
  boardBox,
  cardBoxes,
  cellBox,
  gridFor,
  layout,
  numberAt,
  pageOf,
  type Box,
} from './layout';
import { NUMBERS, numbersTo } from './logic';

/**
 * Jar Clues held upright, on the upright screens and the short captioned phone the browser play uses (390 × 625), and
 * sideways on a phone and a tablet. Every cell, Help, the next button and the clue card are targets; the jar and
 * the note are pictures.
 */
const shortPhone = captionPlace(computeView(390, 625, NO_INSETS, true), true).game;
const sideways = captionPlace(computeView(625, 390, NO_INSETS), true).game;
const tablet = captionPlace(computeView(1024, 768, NO_INSETS), true).game;
const views = { ...UPRIGHT_VIEWS, shortPhone, sideways, tablet };
type V = (typeof views)[keyof typeof views];

const target = (what: string, b: Box): Target => ({ what, ...b });
const targets = (v: V) => {
  const l = layout(v);
  return [
    target('clue card', l.clue),
    target('Help', l.help),
    target('next', l.next),
    ...NUMBERS.map((n) => target(`cell ${n}`, cellBox(l, n))),
  ];
};

describe.each(Object.entries(views))('Jar Clues on %s', (name, v) => {
  it('lays out the cells, the clue card and the buttons: at least 64 units, apart, in view, clear of Home and the guide', () => {
    expect(uprightProblems(v, targets(v), MIN_CELL), name).toEqual([]);
    const l = layout(v);
    expect(
      uprightProblems(
        v,
        [l.jar, l.note].map((b, i) => target(`picture ${i}`, b)),
        0,
      ),
    ).toEqual([]);
  });

  it.each([2, 3])('lays out %i last-look cards in view, apart and at least 64 units', (n) => {
    const l = layout(v);
    const cards = cardBoxes(l, n).map((b, i) => target(`card ${i}`, b));
    expect(uprightProblems(v, [...cards, target('Help', l.help), target('next', l.next)], MIN_CELL)).toEqual(
      [],
    );
  });

  it('finds the number under each cell', () => {
    const l = layout(v);
    for (const n of NUMBERS) expect(numberAt(l, cellBox(l, n).x, cellBox(l, n).y)).toBe(n);
    const b = boardBox(l);
    expect(numberAt(l, b.x - b.w / 2 - 2, b.y)).toBeNull();
  });

  it('keeps everything above a caption bubble when upright', () => {
    const l = layout(v);
    const caption = captionPlace(v, true);
    if (l.upright && caption.mode === 'bubble' && caption.band) {
      expect(l.next.y + l.next.h / 2).toBeLessThanOrEqual(caption.band.y);
      expect(l.help.y + l.help.h / 2).toBeLessThanOrEqual(caption.band.y);
    }
  });
});

describe('Jar Clues on the short captioned phone', () => {
  it('fits the strip, the board and the button row above the caption, with a jar at least 200 units tall', () => {
    const l = layout(shortPhone);
    expect(l.upright).toBe(true);
    expect(l.board.cell).toBeGreaterThanOrEqual(MIN_CELL);
    expect(l.jar.h).toBeGreaterThanOrEqual(200);
    const k = Math.min((l.jar.w - 16) / JAR_OUTER.w, (l.jar.h - 16) / JAR_OUTER.h);
    expect(JAR_OUTER.h * k).toBeGreaterThanOrEqual(200);
  });
});

describe('Jar Clues target sizes', () => {
  it('records the smallest target in CSS pixels at 390 x 844: a cell, 37.6', () => {
    const v = UPRIGHT_VIEWS.phone;
    expect(thumbPx(Math.min(...targets(v).map((t) => Math.min(t.w, t.h))))).toBe(37.6);
  });
});

/** Level 5 (school): a 1–30 board five across in pairs of rows, 100-unit cells and buttons, 100-high last-look cards. */
describe.each(Object.entries(views))('Jar Clues level 5 on %s', (name, v) => {
  const grid = gridFor(5);
  const l = layout(v, grid);
  const thirty = numbersTo(30);

  it('lays out 100-unit cells, the clue card and the buttons, apart, in view, clear of Home and the guide', () => {
    const ts = [
      target('clue card', l.clue),
      target('Help', l.help),
      target('next', l.next),
      ...thirty.map((n) => target(`cell ${n}`, cellBox(l, n))),
    ];
    expect(uprightProblems(v, ts, SCHOOL_MIN), name).toEqual([]);
    expect(l.board.cell).toBeGreaterThanOrEqual(SCHOOL_MIN);
    expect(
      uprightProblems(
        v,
        [l.jar, l.note].map((b, i) => target(`picture ${i}`, b)),
        0,
      ),
    ).toEqual([]);
  });

  it.each([2, 3])('lays out %i last-look cards at least 100 units', (n) => {
    const cards = cardBoxes(l, n).map((b, i) => target(`card ${i}`, b));
    expect(
      uprightProblems(v, [...cards, target('Help', l.help), target('next', l.next)], SCHOOL_MIN),
    ).toEqual([]);
  });

  it('reads five across, with a wider gap after rows 2 and 4, and finds the number under each cell', () => {
    for (const n of thirty) expect(numberAt(l, cellBox(l, n).x, cellBox(l, n).y)).toBe(n);
    expect(cellBox(l, 6).x).toBe(cellBox(l, 1).x);
    const step = (a: number, b: number) => cellBox(l, b).y - cellBox(l, a).y;
    expect(step(6, 11)).toBeGreaterThan(step(1, 6));
    expect(step(16, 21)).toBeGreaterThan(step(11, 16));
    // The gap between pairs of rows is no number.
    const gapY = (cellBox(l, 6).y + cellBox(l, 11).y) / 2;
    expect(numberAt(l, cellBox(l, 6).x, gapY)).toBeNull();
    const b = boardBox(l);
    expect(numberAt(l, b.x + b.w / 2 + 2, b.y)).toBeNull();
  });

  it('keeps everything above a caption bubble when upright, with a jar at least 200 units tall', () => {
    const caption = captionPlace(v, true);
    if (l.upright && caption.mode === 'bubble' && caption.band) {
      expect(l.next.y + l.next.h / 2).toBeLessThanOrEqual(caption.band.y);
      expect(l.help.y + l.help.h / 2).toBeLessThanOrEqual(caption.band.y);
    }
    const k = Math.min((l.jar.w - 16) / JAR_OUTER.w, (l.jar.h - 16) / JAR_OUTER.h);
    expect(JAR_OUTER.h * k).toBeGreaterThanOrEqual(l.upright ? 200 : 180);
  });
});

/**
 * Level 7, Board to 100: the full ten-row board upright on the phone, small and tall screens; the paged board (one half
 * in levels 1–4's five top rows, the two tabs in the sixth) on the captioned, short-phone, sideways and tablet views.
 */
const FULL = new Set(['phone', 'small', 'tall']);
describe.each(Object.entries(views))('Jar Clues level 7 on %s', (name, v) => {
  const l = layout(v, gridFor(7));
  const hundred = numbersTo(100);

  it('takes the form the definition gives this view', () => {
    expect(l.paged, name).toBe(!FULL.has(name));
    expect(l.board.rows).toBe(l.paged ? 6 : 10);
  });

  it('lays out the cells (one page at a time when paged), the tabs and the buttons: at least 64 units, apart, in view, clear of Home and the guide', () => {
    const pages = l.paged ? [0, 1] : [0];
    for (const p of pages) {
      const shown = hundred.filter((n) => !l.paged || pageOf(n) === p);
      expect(shown.length).toBe(l.paged ? 50 : 100);
      const ts = [
        target('clue card', l.clue),
        target('Help', l.help),
        target('next', l.next),
        ...shown.map((n) => target(`cell ${n}`, cellBox(l, n))),
        ...(l.tabs ?? []).map((b, i) => target(`tab ${i}`, b)),
      ];
      expect(uprightProblems(v, ts, MIN_CELL), `${name} page ${p}`).toEqual([]);
      for (const n of shown) expect(numberAt(l, cellBox(l, n).x, cellBox(l, n).y, p)).toBe(n);
    }
    if (l.tabs) for (const t of l.tabs) expect(numberAt(l, t.x, t.y, 0)).toBeNull();
    const k = Math.min((l.jar.w - 16) / JAR_OUTER.w, (l.jar.h - 16) / JAR_OUTER.h);
    expect(JAR_OUTER.h * k).toBeGreaterThanOrEqual(l.upright ? 200 : 180);
  });

  it.each([2, 3])('lays out %i last-look cards in view, apart and at least 64 units', (n) => {
    const cards = cardBoxes(l, n).map((b, i) => target(`card ${i}`, b));
    expect(uprightProblems(v, [...cards, target('Help', l.help), target('next', l.next)], MIN_CELL)).toEqual(
      [],
    );
  });

  it('keeps everything above a caption bubble when upright', () => {
    const caption = captionPlace(v, true);
    if (l.upright && caption.mode === 'bubble' && caption.band) {
      expect(l.next.y + l.next.h / 2).toBeLessThanOrEqual(caption.band.y);
      expect(l.help.y + l.help.h / 2).toBeLessThanOrEqual(caption.band.y);
    }
  });
});
