import type { View } from '../../engine/view';

export type Box = { x: number; y: number; w: number; h: number };

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/**
 * Where everything sits, boxes by their centres. Upright, top to bottom: the lamp between its two levers, Try it, a
 * status line, the bench of up to four record cards, the two note cards with their fits and ruled-out toggles, then Help
 * and Check, all above the caption bubble (781 units down on the captioned small phone). Sideways: the lamp, levers and Try it on
 * the left above the caption bubble, and the bench, notes and buttons in a column on its right.
 */
export function benchLayout({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>) {
  if (upright) {
    // A taller screen spreads the board downwards.
    const d = Math.min(220, Math.max(0, (h - 1240) / 2));
    const cx = w / 2;
    const noteXs = [cx - 182, cx + 182];
    const noteY = 568 + d * 0.8;
    // A phone with room grows the small targets to a comfortable thumb (about 44 CSS pixels at 390 × 844).
    const grow = Math.min(22, d / 5);
    return {
      lamp: box(cx, 135 + d * 0.2, 190, 210),
      levers: [box(cx - 190, 145 + d * 0.2, 130, 160), box(cx + 190, 145 + d * 0.2, 130, 160)],
      tryIt: box(cx, 300 + d * 0.35, 260, 100),
      status: { x: cx, y: 382 + d * 0.45, wrap: 700, size: 24 },
      records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 172, 455 + d * 0.6, 160, 96)),
      notes: noteXs.map((x) => box(x, noteY, 350, 100)),
      toggles: noteXs.map((x) => [
        box(x - 88, 660 + d * 0.85, 166, 68 + grow),
        box(x + 88, 660 + d * 0.85, 166, 68 + grow),
      ]),
      help: box(cx - 150, 742 + d, 230, 72 + grow),
      check: box(cx + 150, 742 + d, 290, 72 + grow),
      text: 24,
    };
  }
  // Sideways the caption bubble covers the left 640 units below 343, so the lamp keeps above it and the rest goes right.
  const left = Math.max(0, (w - 1024) / 2);
  const cx = left + 832;
  const noteXs = [cx - 92, cx + 92];
  return {
    lamp: box(left + 330, 135, 170, 210),
    levers: [box(left + 175, 150, 120, 160), box(left + 485, 150, 120, 160)],
    tryIt: box(left + 330, 290, 240, 100),
    status: { x: cx, y: 575, wrap: 360, size: 22 },
    records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 90, 80, 84, 110)),
    notes: noteXs.map((x) => box(x, 225, 176, 120)),
    toggles: noteXs.map((x) => [box(x - 44, 335, 84, 76), box(x + 44, 335, 84, 76)]),
    help: box(cx - 92, 460, 170, 96),
    check: box(cx + 92, 460, 170, 96),
    text: 20,
  };
}

export type BenchLayout = ReturnType<typeof benchLayout>;

/** Every target with a name, for the layout tests and the browser play. */
export const targets = (l: BenchLayout) => [
  { ...l.lamp, what: 'lamp', min: 64 },
  ...l.levers.map((b, i) => ({ ...b, what: `lever ${i}`, min: 100 })),
  { ...l.tryIt, what: 'Try it', min: 100 },
  ...l.records.map((b, i) => ({ ...b, what: `record ${i + 1}`, min: 64 })),
  ...l.notes.map((b, i) => ({ ...b, what: `note ${i}`, min: 64 })),
  ...l.toggles.flatMap((pair, i) =>
    pair.map((b, j) => ({ ...b, what: `note ${i} ${j ? 'ruled out' : 'fits'}`, min: 64 })),
  ),
  { ...l.help, what: 'Help', min: 64 },
  { ...l.check, what: 'Check', min: 64 },
];

/**
 * Level 2's bench (three levers, three notes, up to eight records). Upright, top to bottom: the lamp beside its three
 * levers, Try it, a status line, the records in two rows of four, the three note cards each over its fits and
 * ruled-out toggles, then Help and Check, all above the caption bubble on the captioned small phone. Sideways: lamp,
 * levers and Try it on the left above the caption bubble; records, notes, toggles and buttons in a column on the right.
 */
export function benchLayout3({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>, withClaim = false) {
  if (upright) {
    const d = Math.min(220, Math.max(0, (h - 1240) / 2));
    const cx = w / 2;
    const grow = Math.min(18, d / 6);
    const noteXs = [cx - 248, cx, cx + 248];
    const recordY = [394 + d * 0.5, 471 + d * 0.5];
    const buttonY = 730 + d;
    return {
      lamp: box(cx - 174, 115 + d * 0.15, 150, 170),
      levers: [0, 1, 2].map((i) => box(cx - 14 + i * 140, 125 + d * 0.15, 120, 150)),
      tryIt: box(cx, 260 + d * 0.3, 260, 100),
      status: { x: cx, y: 322 + d * 0.4, wrap: 720, size: 20 },
      records: Array.from({ length: 8 }, (_, i) => box(cx + ((i % 4) - 1.5) * 172, recordY[i >> 2], 160, 72)),
      notes: noteXs.map((x) => box(x, 560 + d * 0.75, 236, 84)),
      toggles: noteXs.map((x) => [
        box(x - 59, 640 + d * 0.85, 112, 66 + grow),
        box(x + 59, 640 + d * 0.85, 112, 66 + grow),
      ]),
      help: withClaim ? box(cx - 266, buttonY, 170, 72 + grow) : box(cx - 150, buttonY, 230, 72 + grow),
      cannotTell: withClaim ? box(cx, buttonY, 310, 72 + grow) : undefined,
      check: withClaim ? box(cx + 266, buttonY, 190, 72 + grow) : box(cx + 150, buttonY, 290, 72 + grow),
      text: 22,
    };
  }
  const left = Math.max(0, (w - 1024) / 2);
  const cx = left + 842;
  const noteXs = [cx - 120, cx, cx + 120];
  return {
    lamp: withClaim ? box(left + 195, 135, 150, 200) : box(left + 440, 135, 150, 200),
    levers: withClaim
      ? [box(left + 340, 150, 110, 150), box(left + 460, 150, 110, 150), box(left + 580, 150, 110, 150)]
      : [box(left + 180, 150, 110, 150), box(left + 300, 150, 110, 150), box(left + 580, 150, 110, 150)],
    tryIt: box(left + (withClaim ? 390 : 380), 290, 240, 100),
    status: { x: cx, y: withClaim ? 645 : 660, wrap: 350, size: 20 },
    records: Array.from({ length: 8 }, (_, i) => box(cx + ((i % 4) - 1.5) * 90, i < 4 ? 70 : 166, 84, 90)),
    notes: noteXs.map((x) => box(x, 290, 112, 110)),
    toggles: noteXs.map((x) => [box(x, 385, 112, 68), box(x, 460, 112, 68)]),
    help: withClaim ? box(cx - 138, 560, 88, 76) : box(cx - 92, 565, 170, 90),
    cannotTell: withClaim ? box(cx - 2, 560, 172, 76) : undefined,
    check: withClaim ? box(cx + 136, 560, 92, 76) : box(cx + 92, 565, 170, 90),
    text: 18,
  };
}

export type BenchLayout3 = ReturnType<typeof benchLayout3>;

export const targets3 = (l: BenchLayout3) => [
  { ...l.lamp, what: 'lamp', min: 64 },
  ...l.levers.map((b, i) => ({ ...b, what: `lever ${i}`, min: 100 })),
  { ...l.tryIt, what: 'Try it', min: 100 },
  ...l.records.map((b, i) => ({ ...b, what: `record ${i + 1}`, min: 64 })),
  ...l.notes.map((b, i) => ({ ...b, what: `note ${i}`, min: 64 })),
  ...l.toggles.flatMap((pair, i) =>
    pair.map((b, j) => ({ ...b, what: `note ${i} ${j ? 'ruled out' : 'fits'}`, min: 64 })),
  ),
  { ...l.help, what: 'Help', min: 64 },
  ...(l.cannotTell ? [{ ...l.cannotTell, what: 'We cannot tell', min: 64 }] : []),
  { ...l.check, what: 'Check', min: 64 },
];

/**
 * Level 4's bench (docs/definitions/workshop-detective-4.md): three lamps on a shelf strip, one on the bench at a time.
 * Upright, top to bottom: the shelf's three tabs, the lamp between its two levers, Try it, a status line, the lamp's up
 * to four record cards, the finding card, then Help, Not every lamp and Every lamp in one row, all above the caption
 * bubble on the captioned small phone. Sideways: level 1's lamp, levers and Try it on the left above the caption bubble;
 * the shelf, records, finding card and buttons in the right column (the shelf moves right so the lamp keeps its height).
 */
export function benchLayoutScope({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>) {
  if (upright) {
    const d = Math.min(220, Math.max(0, (h - 1240) / 2));
    const cx = w / 2;
    const grow = Math.min(18, d / 6);
    const buttonY = 730 + d;
    return {
      tabs: [-1, 0, 1].map((i) => box(cx + i * 190, 62 + d * 0.1, 150, 84)),
      lamp: box(cx, 218 + d * 0.25, 180, 170),
      levers: [box(cx - 190, 226 + d * 0.25, 130, 150), box(cx + 190, 226 + d * 0.25, 130, 150)],
      tryIt: box(cx, 364 + d * 0.4, 260, 100),
      status: { x: cx, y: 436 + d * 0.45, wrap: 740, size: 18 },
      records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 172, 498 + d * 0.55, 160, 82)),
      finding: box(cx, 602 + d * 0.75, 640, 96),
      help: box(cx - 266, buttonY, 170, 72 + grow),
      not: box(cx, buttonY, 310, 72 + grow),
      every: box(cx + 266, buttonY, 190, 72 + grow),
      text: 22,
    };
  }
  const left = Math.max(0, (w - 1024) / 2);
  const cx = left + 832;
  return {
    tabs: [-1, 0, 1].map((i) => box(cx + i * 122, 58, 114, 80)),
    lamp: box(left + 330, 135, 170, 210),
    levers: [box(left + 175, 150, 120, 160), box(left + 485, 150, 120, 160)],
    tryIt: box(left + 330, 290, 240, 100),
    status: { x: cx, y: 530, wrap: 360, size: 19 },
    records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 90, 162, 84, 92)),
    finding: box(cx, 272, 360, 100),
    help: box(cx - 136, 392, 92, 84),
    not: box(cx - 4, 392, 160, 84),
    every: box(cx + 134, 392, 100, 84),
    text: 18,
  };
}

export type BenchLayoutScope = ReturnType<typeof benchLayoutScope>;

export const targetsScope = (l: BenchLayoutScope) => [
  ...l.tabs.map((b, i) => ({ ...b, what: `lamp ${i + 1} tab`, min: 72 })),
  { ...l.lamp, what: 'lamp', min: 64 },
  ...l.levers.map((b, i) => ({ ...b, what: `lever ${i}`, min: 100 })),
  { ...l.tryIt, what: 'Try it', min: 100 },
  ...l.records.map((b, i) => ({ ...b, what: `record ${i + 1}`, min: 64 })),
  { ...l.finding, what: 'finding card', min: 64 },
  { ...l.help, what: 'Help', min: 64 },
  { ...l.not, what: 'Not every lamp', min: 64 },
  { ...l.every, what: 'Every lamp', min: 64 },
];

/**
 * Level 5's bench (docs/definitions/workshop-detective-5.md): two levers, four records and four candidate notes
 * (P, Q, Both up, Either up). Upright places all four notes in one row; sideways lays them out as a 2 x 2 grid.
 */
export function benchLayout5({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>) {
  if (upright) {
    const d = Math.min(220, Math.max(0, (h - 1240) / 2));
    const cx = w / 2;
    const grow = Math.min(22, d / 5);
    const noteXs = [-279, -93, 93, 279].map((dx) => cx + dx);
    return {
      lamp: box(cx, 135 + d * 0.2, 190, 210),
      levers: [box(cx - 190, 145 + d * 0.2, 130, 160), box(cx + 190, 145 + d * 0.2, 130, 160)],
      tryIt: box(cx, 300 + d * 0.35, 260, 100),
      status: { x: cx, y: 382 + d * 0.45, wrap: 700, size: 22 },
      records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 172, 452 + d * 0.58, 160, 90)),
      notes: noteXs.map((x) => box(x, 550 + d * 0.72, 178, 92)),
      toggles: noteXs.map((x) => [
        box(x - 45, 642 + d * 0.85, 84, 68 + grow),
        box(x + 45, 642 + d * 0.85, 84, 68 + grow),
      ]),
      help: box(cx - 150, 736 + d, 230, 72 + grow),
      check: box(cx + 150, 736 + d, 290, 72 + grow),
      text: 22,
    };
  }
  const left = Math.max(0, (w - 1024) / 2);
  const cx = left + 832;
  const noteCenters = [
    [cx - 94, 194],
    [cx + 94, 194],
    [cx - 94, 362],
    [cx + 94, 362],
  ] as const;
  return {
    lamp: box(left + 330, 135, 170, 210),
    levers: [box(left + 175, 150, 120, 160), box(left + 485, 150, 120, 160)],
    tryIt: box(left + 330, 290, 240, 100),
    status: { x: cx, y: 604, wrap: 360, size: 20 },
    records: [0, 1, 2, 3].map((i) => box(cx + (i - 1.5) * 90, 80, 84, 100)),
    notes: noteCenters.map(([x, y]) => box(x, y, 178, 84)),
    toggles: noteCenters.map(([x, y]) => [box(x - 45, y + 84, 84, 66), box(x + 45, y + 84, 84, 66)]),
    help: box(cx - 92, 534, 170, 96),
    check: box(cx + 92, 534, 170, 96),
    text: 18,
  };
}

export type BenchLayout5 = ReturnType<typeof benchLayout5>;

export const targets5 = (l: BenchLayout5) => [
  { ...l.lamp, what: 'lamp', min: 64 },
  ...l.levers.map((b, i) => ({ ...b, what: `lever ${i}`, min: 100 })),
  { ...l.tryIt, what: 'Try it', min: 100 },
  ...l.records.map((b, i) => ({ ...b, what: `record ${i + 1}`, min: 64 })),
  ...l.notes.map((b, i) => ({ ...b, what: `note ${i}`, min: 64 })),
  ...l.toggles.flatMap((pair, i) =>
    pair.map((b, j) => ({ ...b, what: `note ${i} ${j ? 'ruled out' : 'fits'}`, min: 64 })),
  ),
  { ...l.help, what: 'Help', min: 64 },
  { ...l.check, what: 'Check', min: 64 },
];
