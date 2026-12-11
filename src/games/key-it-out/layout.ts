import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A box by its centre, as the upright check takes targets. */
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
/** A box by its top-left corner, turned into one by its centre. */
const span = (x0: number, y0: number, x1: number, y1: number): Box =>
  box((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0);

export interface Layout {
  upright: boolean;
  /** The chosen sketch's strip, with the sketch drawn large, its arrows and its name plate. */
  strip: Box;
  sketchAt: { x: number; y: number; k: number };
  /** The strip's arrows; null on the school level held sideways, where the sketch grid beside the key chooses instead. */
  prev: Box | null;
  next: Box | null;
  plate: Box;
  /** Above the plate: the sketch's number and its margin notes, one target that reads the notes aloud. */
  notes: Box;
  /** The page tabs: Sketches (upright only), Key and (levels 3–4) Table, then Help. */
  tabs: { sketches: Box | null; key: Box; table: Box | null; help: Box };
  /** The warden's note: the working of a fault or a hint, or what to do. */
  note: Box;
  /** The Key page's panel, and (sideways) the Sketches page beside it; upright both share `page`. */
  page: Box;
  sketches: Box;
  /** A key or table row's height and the size of a branch end: grown-up sizes, or 100-unit targets on the school level. */
  row: number;
  end: { w: number; h: number };
  /** The school level: four sketches two by two, three key rows, every target at least 100 units each way. */
  school: boolean;
}

/** A grown-up key row's height and the size of its two branch ends. */
export const ROW = 104;
export const END = { w: 178, h: 88 };
/** The school level's: three rows of 110 fit above the caption bubble from y = 430 on the short captioned phone. */
export const SCHOOL_ROW = 110;
const SCHOOL_END_H = 100;

/**
 * With `table` (levels 3–4) a Table tab joins Key, and the tabs narrow to fit four in the row.
 *
 * Upright, top to bottom: the chosen-sketch strip beside Home, the tabs and Help, the warden's note, then the open page,
 * which ends above the caption bubble on a short phone and above the guide's corner otherwise. Sideways: the Sketches page
 * on the left, always open, and the strip, the Key tab, Help, the note and the Key page on the right.
 */
export function layout(view: Pick<View, 'w' | 'h' | 'upright'>, table = false, school = false): Layout {
  const { w, h } = view;
  const caption = captionPlace({ ...view, scale: 1 } as View, true);
  const bubble = caption.mode === 'bubble' ? caption.band : null;
  if (school) return schoolLayout(view, bubble);
  const sizes = { row: ROW, end: END, school: false };
  if (view.upright) {
    const tabsY = 300;
    const bottom = bubble ? bubble.y - 6 : h - 176;
    const page = span(10, 460, w - 10, bottom);
    return {
      upright: true,
      ...stripIn(125, w - 10),
      tabs: table
        ? {
            sketches: box(115, tabsY, 210, 90),
            key: box(305, tabsY, 150, 90),
            table: box(475, tabsY, 170, 90),
            help: box(w - 100, tabsY, 180, 90),
          }
        : {
            sketches: box(140, tabsY, 250, 90),
            key: box(410, tabsY, 250, 90),
            table: null,
            help: box(w - 100, tabsY, 180, 90),
          },
      note: span(10, 352, w - 10, 452),
      page,
      sketches: page,
      ...sizes,
    };
  }
  const mid = Math.round(w * 0.46);
  const r0 = mid + 10;
  return {
    upright: false,
    ...stripIn(r0, w - 10),
    tabs: table
      ? {
          sketches: null,
          key: box(r0 + 80, 300, 160, 90),
          table: box(r0 + 255, 300, 170, 90),
          help: box(w - 100, 300, 180, 90),
        }
      : { sketches: null, key: box(r0 + 135, 300, 250, 90), table: null, help: box(w - 100, 300, 180, 90) },
    note: span(r0, 352, w - 10, 452),
    page: span(r0, 460, w - 10, h - 10),
    sketches: span(150, 10, mid, h - 10),
    ...sizes,
  };
}

/**
 * The school level (docs/definitions/key-it-out.md#level-5-four-sketches-school): every target at least 100 units each
 * way. Upright, as the grown-up layout but with 100-unit tabs and plate, the worked note above a page that starts at
 * y = 430, and three 110-unit key rows above the caption bubble. Sideways, the two-by-two sketch grid stays on the left
 * above the bubble and chooses directly (no arrows); the strip, Key tab, Help, note and key panel stand right of the
 * bubble, from x = 650 to 10 units before the edge.
 */
function schoolLayout(view: Pick<View, 'w' | 'h' | 'upright'>, bubble: Box | null): Layout {
  const { w, h } = view;
  if (view.upright) {
    const bottom = bubble ? bubble.y - 6 : h - 176;
    const page = span(10, 430, w - 10, bottom);
    return {
      upright: true,
      ...stripIn(125, w - 10, true, true),
      tabs: {
        sketches: box(140, 305, 250, 100),
        key: box(410, 305, 250, 100),
        table: null,
        help: box(w - 100, 305, 180, 100),
      },
      note: span(10, 361, w - 10, 424),
      page,
      sketches: page,
      row: SCHOOL_ROW,
      end: { w: 178, h: SCHOOL_END_H },
      school: true,
    };
  }
  const r0 = bubble ? bubble.x + bubble.w + 10 : Math.round(w * 0.46) + 10;
  const r1 = w - 10;
  const page = span(r0, 428, r1, h - 8);
  return {
    upright: false,
    ...stripIn(r0, r1, false, true),
    tabs: {
      sketches: null,
      key: box(r0 + 90, 305, 180, 100),
      table: null,
      help: box(r1 - 85, 305, 170, 100),
    },
    note: span(r0, 360, r1, 422),
    page,
    // Above the bubble when there is one, clear of Home on the left.
    sketches: span(150, 10, r0 - 10, bubble ? bubble.y - 6 : h - 10),
    row: SCHOOL_ROW,
    // Narrower branch ends leave the question room for its words beside the bubble.
    end: { w: page.w >= 700 ? 178 : 110, h: SCHOOL_END_H },
    school: true,
  };
}

/**
 * The strip from x0 to x1: the back arrow, the sketch, the number over the name plate, and the next arrow. Without
 * arrows the plate moves to the right edge. The school strip's plate is 100 tall, and the number above it shorter.
 */
function stripIn(x0: number, x1: number, arrows = true, school = false) {
  const right = arrows ? 110 : 0;
  const plate = school ? box(x1 - right - 85, 190, 170, 100) : box(x1 - right - 85, 185, 170, 88);
  const left = arrows ? x0 + 105 : x0;
  return {
    strip: span(x0, 10, x1, 250),
    sketchAt: {
      x: (left + plate.x - plate.w / 2) / 2,
      y: 128,
      k: arrows ? 0.8 : Math.min(0.8, (plate.x - plate.w / 2 - left) / 330),
    },
    prev: arrows ? box(x0 + 55, 130, 100, 100) : null,
    next: arrows ? box(x1 - 55, 130, 100, 100) : null,
    plate,
    notes: span(plate.x - plate.w / 2, school ? 20 : 26, plate.x + plate.w / 2, school ? 130 : 136),
  };
}

/** The Sketches page's cells: three across, two rows at six sketches and three at nine; two by two at four. It never scrolls. */
export function sketchCells(l: Layout, n: number): Box[] {
  const across = n === 4 ? 2 : 3;
  const rows = Math.ceil(n / across);
  const p = l.sketches;
  const cw = p.w / across,
    ch = Math.min(p.h / rows, cw * 1.1);
  const top = p.y - p.h / 2;
  return Array.from({ length: n }, (_, i) =>
    box(p.x - p.w / 2 + cw * ((i % across) + 0.5), top + ch * (Math.floor(i / across) + 0.5), cw - 8, ch - 8),
  );
}

/** Where a key row sits in the Key panel's own coordinates (its top-left at the panel's), before scrolling. */
export const rowTop = (l: Layout, i: number) => i * l.row;

/** A key row's parts, in the panel's coordinates before scrolling: the question and its two branch ends. */
export function rowParts(l: Layout, i: number): { question: Box; yes: Box; no: Box } {
  const W = l.page.w;
  const E = l.end;
  const y = rowTop(l, i) + l.row / 2;
  const no = box(W - E.w / 2 - 6, y, E.w, E.h);
  const yes = box(no.x - E.w - 10, y, E.w, E.h);
  const qw = yes.x - E.w / 2 - 10;
  return { question: box(qw / 2, y, qw - 4, E.h), yes, no };
}

/** The entry view's rows, in the panel's coordinates: the lead with its back arrow, then the two names with their words. */
export function entryParts(l: Layout, i: number): { end: Box; words: Box } {
  const W = l.page.w;
  const y = i * l.row + l.row / 2;
  const ew = i === 0 ? 100 : 120;
  const end = { x: 6 + ew / 2, y, w: ew, h: l.end.h };
  const x0 = 6 + ew + 8;
  return { end, words: { x: (x0 + W - 6) / 2, y, w: W - 6 - x0, h: l.end.h } };
}

/** A table row's parts, in the panel's coordinates before scrolling: the name, then the call, time and food cells. */
export function tableParts(l: Layout, i: number): { name: Box; cells: Box[] } {
  const W = l.page.w;
  const y = rowTop(l, i) + l.row / 2;
  const nameW = Math.min(l.end.w + 20, Math.round(W * 0.32));
  const name = box(6 + nameW / 2, y, nameW, l.end.h);
  const x0 = 6 + nameW + 8;
  const cw = (W - 6 - x0) / 3;
  return { name, cells: [0, 1, 2].map((c) => box(x0 + cw * (c + 0.5), y, cw - 8, l.end.h)) };
}

/** The Key and Table panels' furthest scroll. */
export const maxScroll = (l: Layout, rows: number) => Math.max(0, rows * l.row - l.page.h);
