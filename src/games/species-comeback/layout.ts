import type { View } from '../../engine/view';
import type { Tree, Turtle } from './logic';

// Where Species Comeback's tree, nests, Spring, level 4's choices and level 5's signs stand, apart from the drawing so tests can measure
// it without loading the game.

export type Rect = { x: number; y: number; w: number; h: number };
export const NEST_W = 120;
/** The smallest turtle card (the grown-up band's 64-unit target). */
export const MIN_TOUCH = 64;
export const UPRIGHT_CARD = 88;

/**
 * The tree's slots (card centers), card sizes, nests, Spring and the wall behind the tree. Upright (chunk 31) the tree starts
 * below Home and "?", and Spring stands under a centered row of nests rather than at the row's right end.
 */
export function comebackLayout(v: View, tree: Tree, hatchlings: readonly Turtle[], nests: number) {
  const portrait = v.h > v.w;
  const families: { founders: Turtle[]; kids: Turtle[] }[] = [];
  const founders = tree.turtles.filter((t) => t.gen === 0);
  for (let i = 0; i < founders.length; i += 2) {
    const mum = founders[i],
      dad = founders[i + 1];
    families.push({
      founders: [mum, dad],
      kids: tree.turtles.filter((t) => t.gen === 1 && t.parents?.[0] === mum.id),
    });
  }
  const blocks = families.map((f) => Math.max(2, f.kids.length));
  // Up to eight in a row draw at 96 and nine or ten at 80 (level 4). A row still too wide at the 64-unit floor (level 4
  // on the 768-wide areas) closes its gaps rather than shrink a card.
  let s = blocks.reduce((a, b) => a + b, 0) > 8 ? 80 : 96;
  let gap = 14,
    famGap = 30;
  const widthAt = (size: number) =>
    blocks.reduce((a, b) => a + b * (size + gap), 0) + famGap * (blocks.length - 1);
  // Sideways the founders' row is level with Home and "?", so a wide tree keeps to their right.
  const CHROME = 125;
  const largeTree = v.upright && families.length >= 3;
  if (largeTree) s = UPRIGHT_CARD;
  else while (s > MIN_TOUCH && widthAt(s) > v.w - (portrait ? 40 : CHROME + 20)) s -= 4;
  if (!largeTree && widthAt(s) > v.w - 40) {
    gap = 8;
    famGap = 20;
  }
  const treeWidth = largeTree ? Math.max(v.w, widthAt(s) + 40) : v.w;
  const rowH = s + 38;
  let x = (treeWidth - widthAt(s)) / 2;
  // Not upright, a tree that would reach under Home and "?" moves right of them, or (too wide for that) starts below them
  // as the upright tree does.
  const below = v.upright || (x < CHROME && widthAt(s) > v.w - CHROME - 20);
  if (!below) x = Math.max(x, Math.min(CHROME, v.w - 20 - widthAt(s)));
  const wallTop = below ? 200 : 92;
  const top = wallTop + 20 + s / 2;
  const slots = new Map<number, { x: number; y: number }>();
  families.forEach((f, i) => {
    const bw = blocks[i] * (s + gap),
      mid = x + bw / 2;
    f.founders.forEach((t, k) => slots.set(t.id, { x: mid + (k - 0.5) * (s + gap), y: top }));
    f.kids.forEach((t, k) =>
      slots.set(t.id, { x: mid + (k - (f.kids.length - 1) / 2) * (s + gap), y: top + rowH }),
    );
    x += bw + famGap;
  });
  // Each third generation sits under the middle of its parents, inside the wall; two of them (level 4) move apart.
  const thirds = tree.nested
    .map((pair) => {
      const third = tree.turtles.filter(
        (t) => t.gen === 2 && t.parents?.[0] === pair[0] && t.parents?.[1] === pair[1],
      );
      const w = third.length * (s + gap);
      const want = (slots.get(pair[0])!.x + slots.get(pair[1])!.x) / 2;
      return { third, w, mid: Math.min(Math.max(want, 40 + w / 2), treeWidth - 40 - w / 2) };
    })
    .sort((p, q) => p.mid - q.mid);
  for (let i = 1; i < thirds.length; i++)
    thirds[i].mid = Math.max(thirds[i].mid, thirds[i - 1].mid + (thirds[i - 1].w + thirds[i].w) / 2 + famGap);
  for (let i = thirds.length - 1; i >= 0; i--) {
    const g = thirds[i],
      next = thirds[i + 1];
    g.mid = Math.min(g.mid, next ? next.mid - (next.w + g.w) / 2 - famGap : treeWidth - 40 - g.w / 2);
  }
  for (const g of thirds)
    g.third.forEach((t, k) =>
      slots.set(t.id, { x: g.mid + (k - (g.third.length - 1) / 2) * (s + gap), y: top + rowH * 2 }),
    );
  const hatchRow = tree.nested.length ? 3 : 2;
  const hs = Math.max(MIN_TOUCH, Math.round(s * 0.8));
  hatchlings.forEach((t, k) =>
    slots.set(t.id, {
      x: treeWidth / 2 + (k - (hatchlings.length - 1) / 2) * (hs + 10),
      y: top + rowH * hatchRow - (s - hs) / 2,
    }),
  );
  // The nest row along the bottom, clear of the pet's corner, with Spring at its right end (upright: centered, Spring below).
  const nestY = portrait ? top + rowH * (hatchRow + 1) + 20 : v.h - 86;
  const spacing = v.upright
    ? Math.min(170, (v.w - 40 - NEST_W) / Math.max(1, nests - 1))
    : Math.min(170, (v.w - 220 - 200) / Math.max(1, nests - 1 || 1));
  const left = v.upright ? v.w / 2 - ((nests - 1) * spacing) / 2 : 220;
  // Level 4's note and choices stand under the tree, where the hatchlings and (upright) the nests come later: the note
  // across the top with the two plans or three reasons under it, or sideways the note at their left.
  const kTop = top + rowH * (hatchRow - 1) + s / 2 + 12;
  const kBottom = nestY - 74;
  // Upright there is room below the tree, so the choices grow (their text with them) and stop above the guide's corner
  // or, when the view is short, stand beside it.
  const zTop = kTop + 180,
    zH = Math.max(170, Math.min(420, v.h - zTop - 20)),
    zLeft = zTop + zH > v.h - 170 ? 170 : 20;
  const keeper: { note: Rect; zone: Rect } = portrait
    ? {
        note: { x: 20, y: kTop, w: v.w - 40, h: 170 },
        zone: { x: zLeft, y: zTop, w: v.w - 20 - zLeft, h: zH },
      }
    : {
        note: { x: 20, y: kTop, w: 270, h: kBottom - kTop },
        zone: { x: 302, y: kTop, w: v.w - 322, h: kBottom - kTop },
      };
  // Level 5's two site signs stand where level 4's note does: side by side upright, stopping above the nests, or stacked in
  // the note's column sideways.
  const wallBottom = portrait ? nestY - 60 : nestY - 70;
  const signs: Rect[] = portrait
    ? [0, 1].map((i) => {
        const w = (v.w - 40 - 12) / 2;
        return { x: 20 + i * (w + 12), y: kTop, w, h: Math.min(170, wallBottom - 10 - kTop) };
      })
    : [0, 1].map((i) => {
        const h = (kBottom - kTop - 10) / 2;
        return { x: 20, y: kTop + i * (h + 10), w: 270, h };
      });
  return {
    keeper,
    signs,
    card: s,
    hatch: hs,
    scroll: treeWidth - v.w,
    slots,
    nests: Array.from({ length: nests }, (_, i) => ({ x: left + i * spacing, y: nestY })),
    spring: v.upright ? { x: v.w / 2, y: nestY + 120 } : { x: v.w - 110, y: nestY },
    wall: { top: wallTop, bottom: wallBottom },
  };
}
