import type { View } from '../../engine/view';

/**
 * Where Photo Safari puts its tray, as pure functions of the view so a test can check every level on the upright phone
 * views (chunk 31, docs/definitions/phone-portrait.md). On a wide view the numbers are what the scene always used; held
 * upright (768 wide) the question cards go three to a row above the Tell button instead of five across, which needed
 * 806 units beside the guide's corner.
 */
export interface Point {
  x: number;
  y: number;
}

/** The pitch of the picture-word cards (150 wide with a gap). */
export const CARD_PITCH = 156;
/** The tray's bottom row stands this far up from the bottom edge, and each row above it a card's height more. */
export const TRAY_FOOT = 78;
export const ROW_PITCH = 140;
/** The pet's corner takes this much from the left on every view. */
export const GUIDE_X = 150;
/** Cards in a row on a narrow view: three 156-unit cards fit between the guide's corner and the right margin. */
export const NARROW_PER_ROW = 3;
/** The most cards a tell scene shows (three animals: up to three doing words and three places). */
export const MAX_TELL_CHIPS = 6;

/** Tell me which / both: five cards and the button across, in one row, need 806 units beside the guide. */
export const tellIsWide = (v: Pick<View, 'w'>): boolean => v.w - 190 >= 806;

/** The card rows a tell scene may use above its bottom row (the worst case, so the meadow never moves with the cards). */
export const tellRowsReserved = (v: Pick<View, 'w'>): number =>
  tellIsWide(v) ? 0 : Math.ceil(MAX_TELL_CHIPS / NARROW_PER_ROW);

export interface TellLayout {
  chips: Point[];
  button: Point;
}

/** Card centres for `n` cards and the Tell button; a chosen card rises 16, which the scene adds. */
export function tellLayout(v: Pick<View, 'w' | 'h'>, n: number): TellLayout {
  const foot = v.h - TRAY_FOOT;
  if (tellIsWide(v)) {
    const start = (GUIDE_X + v.w - 40 - 806) / 2;
    return {
      chips: Array.from({ length: n }, (_, i) => ({ x: start + 70 + i * CARD_PITCH, y: foot })),
      button: { x: start + 721, y: foot },
    };
  }
  const mid = (GUIDE_X + v.w - 40) / 2;
  const rows = Math.ceil(n / NARROW_PER_ROW);
  const chips: Point[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = Math.min(NARROW_PER_ROW, n - r * NARROW_PER_ROW);
    // The first row is the topmost; the Tell button has the bottom row to itself.
    for (let i = 0; i < inRow; i++)
      chips.push({
        x: mid + (i - (inRow - 1) / 2) * CARD_PITCH,
        y: foot - ROW_PITCH * (rows - r),
      });
  }
  return { chips, button: { x: mid, y: foot } };
}

/** Mystery Friend on a phone upright or any narrow view: the tray takes two rows and the meadow lifts. */
export const mysteryTwoRows = (v: Pick<View, 'w'>, best: boolean): boolean =>
  v.w < 900 || (best ? 5 : 4) * CARD_PITCH > v.w - 190;

/** The Mystery tray: doing words over places in two rows (centred beside the guide), or one row when wide. */
export function mysteryLayout(
  v: Pick<View, 'w' | 'h'>,
  best: boolean,
  actions: number,
  spots: number,
): { two: boolean; chips: Point[] } {
  const two = mysteryTwoRows(v, best);
  const mid = (GUIDE_X + v.w - 40) / 2;
  const foot = v.h - TRAY_FOOT;
  const rows = two ? [actions, spots] : [actions + spots];
  const chips: Point[] = [];
  rows.forEach((count, r) => {
    for (let i = 0; i < count; i++)
      chips.push({ x: mid + (i - (count - 1) / 2) * CARD_PITCH, y: foot - (two && r === 0 ? ROW_PITCH : 0) });
  });
  return { two, chips };
}

/** The meadow's ground line for the tell and mystery levels, lifted over the tray; other levels stand at 78%. */
export function groundLine(
  v: Pick<View, 'w' | 'h'>,
  kind: 'plain' | 'tell' | 'mystery',
  best = false,
): number {
  if (kind === 'plain') return v.h * 0.78;
  const lift = kind === 'tell' ? tellRowsReserved(v) * ROW_PITCH : mysteryTwoRows(v, best) ? ROW_PITCH : 0;
  return Math.min(v.h * 0.78, v.h - 200) - lift;
}

/* Field notes (level 16): the notebook strip, two plants, two visitors and three claim cards. */

/** A notebook page (a polaroid) and the gap between pages. */
export const PAGE_W = 120;
export const PAGE_H = 140;
export const PAGE_PITCH = 132;
/** Pages start right of the Home and help column. */
export const PAGE_LEFT = 170;
/** A photo spot's forgiving circle, and the claim cards (150 square, 170 apart). */
export const SPOT_R = 80;
export const FIELD_CARD = 150;
export const FIELD_CARD_PITCH = 170;

export type FieldSpot = 'sunplate' | 'pods' | 'bee' | 'butterfly';

export interface FieldLayout {
  upright: boolean;
  ground: number;
  /** Page centres for the most pages a round can hold (the two given and four close-ups). */
  pages: Point[];
  /** Where each subject stands: the plants' flower heads (the longbell's pods hang there) and the visitors' bodies. */
  spots: Record<FieldSpot, Point>;
  /** The cards left to right: bee, butterfly, Can't tell. */
  cards: Point[];
}

export const MAX_PAGES = 6;

/** Field notes' screen, from the view alone: one notebook row when wide, three pages to a row upright. */
export function fieldLayout(v: Pick<View, 'w' | 'h'>): FieldLayout {
  const upright = v.h > v.w;
  const ground = Math.min(v.h * 0.78, v.h - 200);
  const perRow = upright ? 3 : MAX_PAGES;
  const pages = Array.from({ length: MAX_PAGES }, (_, i) => ({
    x: PAGE_LEFT + PAGE_W / 2 + (i % perRow) * PAGE_PITCH,
    y: (upright ? 220 : 90) + Math.floor(i / perRow) * (PAGE_H + 12),
  }));
  const notebookFoot = pages[MAX_PAGES - 1].y + PAGE_H / 2;
  const plantY = ground - 90;
  // Upright, the visitors fly halfway between the notebook and the flowers; wide, they hover above the flowers.
  const visitorY = upright ? (notebookFoot + plantY) / 2 : ground - 260;
  const spots: Record<FieldSpot, Point> = upright
    ? {
        sunplate: { x: v.w * 0.27, y: plantY },
        pods: { x: v.w * 0.73, y: plantY },
        bee: { x: v.w * 0.3, y: visitorY },
        butterfly: { x: v.w * 0.7, y: visitorY },
      }
    : {
        sunplate: { x: v.w * 0.25, y: plantY },
        pods: { x: v.w * 0.75, y: plantY },
        bee: { x: v.w * 0.42, y: visitorY },
        butterfly: { x: v.w * 0.58, y: visitorY },
      };
  const mid = (GUIDE_X + v.w - 40) / 2;
  const cards = [-1, 0, 1].map((i) => ({ x: mid + i * FIELD_CARD_PITCH, y: v.h - TRAY_FOOT }));
  return { upright, ground, pages, spots, cards };
}

/** The photo spot a touch is on: the nearest centre within its circle, or null. */
export function fieldSpotAt(at: FieldLayout, p: Point): FieldSpot | null {
  let best: FieldSpot | null = null;
  let distance = SPOT_R;
  for (const [k, c] of Object.entries(at.spots) as [FieldSpot, Point][]) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d <= distance) {
      best = k;
      distance = d;
    }
  }
  return best;
}
