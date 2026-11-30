import type { View } from '../../engine/view';
export type LoomLayout = ReturnType<typeof sideLayout>;

/** Where the loom, the sample and every control stand on a view: upright on a phone held upright, the plan below otherwise. */
export function layout(v: Pick<View, 'w' | 'h' | 'upright'>): LoomLayout {
  return v.upright ? uprightLayout(v) : sideLayout(v);
}

function sideLayout(v: Pick<View, 'w' | 'h'>) {
  const tall = v.h > v.w,
    dx = (v.w - 1024) / 2;
  const at = (xs: number[], y: number, w: number, h: number) => xs.map((x) => ({ x: dx + x, y, w, h }));
  return {
    tall,
    loom: { x: dx + 300, y: tall ? 240 : 160, cell: tall ? 58 : 38 },
    shuttle: { x: dx + 850, y: tall ? v.h - 405 : 390, w: 180, h: 120 },
    pots: [430, 620, 810].map((x) => ({ x: dx + x, y: v.h - 148, w: 120, h: 120 })),
    pedals: [510, 750].map((x) => ({ x: dx + x, y: v.h - 148, w: 140, h: 120 })),
    free: { x: 260, y: 140, w: v.w - 280, h: v.h - 165 },
    companion: { x: dx + 650, y: tall ? 940 : 510 },
    // Levels 4–5: a sample cloth (not a touch target) beside the loom, an Undo row button, two yarn
    // pots (level 4) and two or three pedals. Keep the picture frame below the shell Help hit area (172 + 52).
    sample: { x: tall ? 30 : 40, y: tall ? 300 : 240, cell: 35 },
    shuttle45: { x: dx + (tall ? 810 : 880), y: tall ? 960 : 220, w: 180, h: 120 },
    undo: { x: dx + (tall ? 950 : 880), y: tall ? 800 : 500, w: 120, h: 120 },
    pots4: at(tall ? [420, 610] : [824, 960], tall ? 1190 : 360, 120, 120),
    pedals4: at(tall ? [380, 620] : [400, 640], tall ? 1010 : v.h - 130, 140, 120),
    pedals5: at(tall ? [340, 580, 820] : [360, 600, 840], tall ? 1170 : v.h - 130, 140, 120),
    // Levels 6–7 (docs/definitions/little-loom.md#layout-and-touch): six card holes or warp tiles 116 apart, Undo
    // (level 6), Check and the shuttle, and level 7's weft rack. The loom and the target stay where 4–5 put them.
    holes: at(
      [0, 1, 2, 3, 4, 5].map((i) => (tall ? 222 : 352) + 116 * i),
      tall ? 840 : v.h - 125,
      100,
      100,
    ),
    undo6: at([tall ? 380 : 880], tall ? 1000 : 500, 120, 120)[0],
    check: at([tall ? 560 : 880], tall ? 1000 : 360, 120, 120)[0],
    shuttle67: at([tall ? 800 : 880], tall ? 1000 : 220, 180, 120)[0],
    rack: [0, 1, 2, 3].map((i) => ({
      x: dx + (tall ? 750 : 640),
      y: (tall ? 300 : 175) + 116 * i,
      w: 100,
      h: 100,
    })),
    loom7: { x: dx + 300, y: tall ? 240 : 160, cell: tall ? 58 : 38 },
  };
}

/** The 768 × 1,200–1,700 upright area: no room under the 1024-wide tall plan's `dx`. */
export const UPRIGHT_LOOM = { cell: 58, sample: 30 };

/**
 * A phone held upright (chunk 31, docs/definitions/phone-portrait.md). The loom stands under Home and help with the
 * sample cloth at its left, and the controls sit in two rows under it: the shuttle (and Undo, and level 4's two pots) in
 * the first, the pots or pedals in the second, all above the guide corner. On a tall screen the whole stack moves down
 * to sit in the middle. Pedals stay 100 apart, as sideways.
 */
export function uprightLayout(v: Pick<View, 'w' | 'h'>): LoomLayout {
  const off = Math.round(Math.max(0, Math.min(200, (v.h - 1206) / 2)));
  const cell = UPRIGHT_LOOM.cell;
  const loom = { x: 270, y: 240 + off, cell };
  const rowA = loom.y + 8 * cell + 110;
  const rowB = rowA + 150;
  const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
  return {
    tall: true,
    loom,
    shuttle: box(560, rowA, 180, 120),
    pots: [250, 420, 590].map((x) => box(x, rowB, 120, 120)),
    pedals: [300, 540].map((x) => box(x, rowB, 140, 120)),
    free: { x: 0, y: 220, w: v.w, h: v.h - 400 },
    // At the end she stands bottom right holding the cloth up (half size, 135 left of her and 180 up).
    companion: { x: v.w - 160, y: v.h - 60 },
    sample: { x: 30, y: loom.y + 60, cell: UPRIGHT_LOOM.sample },
    shuttle45: box(670, rowA, 180, 120),
    undo: box(200, rowA, 120, 120),
    pots4: [340, 480].map((x) => box(x, rowA, 120, 120)),
    pedals4: [230, 470].map((x) => box(x, rowB, 140, 120)),
    pedals5: [150, 390, 630].map((x) => box(x, rowB, 140, 120)),
    holes: [0, 1, 2, 3, 4, 5].map((i) => box(94 + 116 * i, rowA, 100, 100)),
    undo6: box(200, rowB, 120, 120),
    check: box(380, rowB, 120, 120),
    shuttle67: box(600, rowB, 180, 120),
    // Level 7's weft rack stands right of the loom, so the loom moves 10 left.
    rack: [0, 1, 2, 3].map((i) => box(704, loom.y + 60 + 116 * i, 100, 100)),
    loom7: { ...loom, x: 260 },
  };
}
