/**
 * Where Drop's Journey puts things, as a pure function of the view, so the sideways layout and the upright phone's
 * (chunk 31, docs/definitions/phone-portrait.md) are both testable (`logic.test.ts` sideways, `upright.test.ts` upright).
 * Sideways (and on any view that is not an upright phone's): the journey strip, the book and the leaf along the top,
 * the land in the middle, the cards along the bottom. Held upright the cards stay at the bottom and the strip, the book
 * and the leaf (or the postcard) sit in a row just above them, in a thumb's reach; the land sits on that row and keeps
 * its shape (no taller than `LAND_TALL` times its width), leaving the sky above it on a tall phone.
 * Level 4 (`twoStrips`) adds the first trip's strip, not a target: below the strip sideways, above it held upright; the
 * land gives up that height.
 */
import { placesFor, type Place } from './logic';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type PlaceBoxes = Record<Exclude<Place, 'tree' | 'leaves'>, Box> & { tree?: Box; leaves?: Box };
export interface Layout {
  portrait: boolean;
  /** The land picture's area. */
  land: Box;
  /** How far down the sea is drawn: under the cards sideways, to the land's own floor held upright (the row is below it). */
  seaFloor: number;
  places: PlaceBoxes;
  sun: { x: number; y: number };
  cards: Box[];
  strip: Box;
  /** Level 4 only: the first way's strip, the same width as `strip`. */
  firstStrip: Box | null;
  book: Box;
  leaf: Box;
  postcard: Box;
}

export const CARD_W = 150,
  CARD_H = 130,
  RING = 124,
  LEAF = 120,
  BOOK = 110,
  /** One stop on the journey strip, edge to edge. */
  STRIP_STEP = 80,
  /** Level 4's first-way strip is this tall, with this gap to the strip it sits beside. */
  FIRST_H = 76,
  FIRST_GAP = 4,
  /** Held upright, the land is no taller than this times its width: a picture, not a ribbon up a tall phone. */
  LAND_TALL = 1.25;
/** The shell's corners: Home and help down the top-left, the pet bottom-left. */
const LEFT_COLUMN = 125,
  PET_CORNER = 175,
  /** The guide's corner is this tall; the upright row above the cards ends at its top, so the strip may start at the edge. */
  PET_TALL = 170;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Where each place sits in the land, as a fraction of its box (landscape, portrait). */
const SPOTS: Record<Place, [[number, number], [number, number]]> = {
  snow: [
    [0.14, 0.2],
    [0.18, 0.34],
  ],
  cloud: [
    [0.5, 0.16],
    [0.42, 0.1],
  ],
  ground: [
    [0.16, 0.68],
    [0.16, 0.68],
  ],
  river: [
    [0.42, 0.56],
    [0.53, 0.58],
  ],
  sea: [
    [0.78, 0.8],
    [0.72, 0.86],
  ],
  tree: [
    [0.29, 0.34],
    [0.36, 0.48],
  ],
  // Level 7 only: placed from the tree's spot below (the crown above, the trunk under it).
  leaves: [
    [0.29, 0.34],
    [0.36, 0.48],
  ],
};
/** Level 7: the leaves ring sits this far above the tree's spot and the tree's (trunk) ring this far below it. */
const LEAVES_UP = 50,
  TRUNK_DOWN = 80,
  /** Level 7's leaves and tree rings where the land is too short for two full rings one above the other. */
  TREE_RING = 112,
  /** Level 7's rings on a land shorter than `SHORT_LAND`. */
  SMALL_RING = 100,
  SHORT_LAND = 330;

/** How many stops of the journey the strip shows at once (at most six; older ones slide off the left). */
export function stripRoom(strip: Box): number {
  return Math.max(1, Math.min(6, Math.floor(strip.w / STRIP_STEP)));
}

export function journeyLayout(
  view: { w: number; h: number; upright?: true },
  cardCount: number,
  twoStrips = false,
  level = 2,
): Layout | null {
  const { w, h } = view;
  const portrait = h > w;
  const upright = !!view.upright;
  // Cards along the bottom, right of the pet's corner; wrap to two rows if one row cannot hold them.
  const gap = 18;
  const rowLeft = PET_CORNER + 10,
    rowRight = w - 20;
  const perRow = Math.max(1, Math.floor((rowRight - rowLeft + gap) / (CARD_W + gap)));
  const rows = Math.ceil(cardCount / perRow);
  if (rows > 2) return null;
  const cards: Box[] = [];
  for (let r = 0; r < rows; r++) {
    const n = r === rows - 1 ? cardCount - perRow * (rows - 1) : perRow;
    const rowW = n * CARD_W + (n - 1) * gap;
    const x0 = Math.max(rowLeft, (rowLeft + rowRight) / 2 - rowW / 2);
    const y = h - 20 - CARD_H / 2 - (rows - 1 - r) * (CARD_H + 14);
    for (let i = 0; i < n; i++) cards.push(box(x0 + CARD_W / 2 + i * (CARD_W + gap), y, CARD_W, CARD_H));
  }
  const cardsTop = Math.min(h - 20 - CARD_H, ...cards.map((c) => c.y - c.h / 2));
  // The strip, the book and the leaf: one row along the top, or held upright just above the cards.
  const rowTop = upright ? Math.min(cardsTop - 20, h - PET_TALL) - LEAF : 18;
  const leaf = box(w - 20 - LEAF / 2, rowTop + LEAF / 2, LEAF, LEAF);
  const book = box(leaf.x - LEAF / 2 - 20 - BOOK / 2, leaf.y - LEAF / 2 + BOOK / 2, BOOK, BOOK);
  const stripLeft = upright ? 20 : LEFT_COLUMN + 10,
    stripRight = book.x - BOOK / 2 - 16;
  const strip = box((stripLeft + stripRight) / 2, rowTop + 50, stripRight - stripLeft, 92);
  const firstStrip = twoStrips
    ? box(
        strip.x,
        upright
          ? strip.y - strip.h / 2 - FIRST_GAP - FIRST_H / 2
          : strip.y + strip.h / 2 + FIRST_GAP + FIRST_H / 2,
        strip.w,
        FIRST_H,
      )
    : null;
  // The land: between the top row and the cards; held upright, on the row above the cards and no taller than its shape.
  // The first-way strip, where there is one, takes its height from the land's top (sideways) or floor (upright).
  const below = firstStrip ? FIRST_H + FIRST_GAP + 10 : 0;
  const landFloor = upright ? rowTop - 14 - (firstStrip ? FIRST_H : 0) : cardsTop - 10;
  const landRoom = landFloor - 128 - (upright ? 0 : below);
  const landH = upright ? Math.min(landRoom, LAND_TALL * w) : landRoom;
  const land = box(w / 2, landFloor - landH / 2, w, landH);
  const places = {} as PlaceBoxes;
  const active = level === 6 || level === 7 ? placesFor(level) : placesFor(2);
  // Level 7's six cards and first-way strip leave a short land sideways on a 4:3 screen: smaller (still 100+) rings.
  const ring = level === 7 && land.h < SHORT_LAND ? SMALL_RING : RING;
  for (const p of active) {
    const [fx, fy] = SPOTS[p][portrait ? 1 : 0];
    places[p] = box(land.x - land.w / 2 + fx * land.w, land.y - land.h / 2 + fy * land.h, ring, ring);
  }
  if (level === 7) {
    // A short land brings the river close under the cloud: keep it a ring's height below.
    if (ring === SMALL_RING) places.river.y = Math.max(places.river.y, places.cloud.y + ring + 4);
    // The crown's top (water on the outside) and the trunk (water inside) are two separate targets.
    // On a short sideways land the two are a little smaller and the crown sits at the land's top.
    const t = places.tree!;
    const landTop = land.y - land.h / 2;
    const r = land.h >= 2 * RING + 20 ? RING : ring === SMALL_RING ? SMALL_RING : TREE_RING;
    const leavesY = Math.max(landTop + r / 2 + 2, t.y - LEAVES_UP);
    places.leaves = box(t.x, leavesY, r, r);
    places.tree = box(t.x, Math.max(t.y + TRUNK_DOWN, leavesY + r + 6), r, r);
  }
  if (level === 6 || level === 7) {
    // Reject if a tree ring overlaps any other place ring, leaves the land, or covers the top-left buttons.
    const hit = (a: Box, b: Box) =>
      Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
    const extra = active.filter((p) => p === 'tree' || p === 'leaves');
    for (const p of extra) {
      const tr = places[p]!;
      if (
        tr.x - tr.w / 2 < 0 ||
        tr.x + tr.w / 2 > w ||
        tr.y - tr.h / 2 < land.y - land.h / 2 ||
        tr.y + tr.h / 2 > land.y + land.h / 2 ||
        (tr.x - tr.w / 2 < 120 && tr.y - tr.h / 2 < 215)
      )
        return null;
      for (const q of active) if (q !== p && hit(tr, places[q]!)) return null;
    }
  }
  const sun = {
    x: land.x + land.w / 2 - (portrait ? 110 : 130),
    y: land.y - land.h / 2 + (portrait ? 70 : 60),
  };
  const seaFloor = landFloor + (upright ? 0 : 44);
  return { portrait, land, seaFloor, places, sun, cards, strip, firstStrip, book, leaf, postcard: leaf };
}
