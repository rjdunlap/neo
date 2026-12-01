import type { View } from '../../engine/view';

export type Box = { x: number; y: number; w: number; h: number };
const box = (x: number, y: number, w: number, h = w): Box => ({ x, y, w, h });

/**
 * Where everything sits (docs/definitions/observatory-files.md#how-she-plays). Upright: the records along the top, the
 * sky and its horizon in the middle, then the dial's arrows and the two viewpoints, the three lettered notches, and
 * the claim buttons. Sideways: the sky and its controls on the left, records, notches and claims on the right.
 * The next questions (level 2) take the notches' places while she chooses one. Every target is at least 100 units, so
 * school's level 1 and the grown-ups' levels share one layout.
 */
export function chartLayout({ w, h, upright }: Pick<View, 'w' | 'h' | 'upright'>) {
  if (upright) {
    const cx = w / 2;
    const top = Math.min(130, Math.max(0, (h - 1206) / 2));
    const sky = { x: cx, y: top + 436, r: 212 };
    const ctrlY = top + 762;
    return {
      upright: true,
      records: [0, 1, 2].map((i) => box(cx + (i - 1) * 206 + 34, top + 112, 194, 156)),
      sky,
      dialY: top + 674,
      dialPitch: 46,
      back: box(cx - 228, ctrlY, 112, 104),
      dock: box(cx - 78, ctrlY, 136, 104),
      hilltop: box(cx + 78, ctrlY, 136, 104),
      on: box(cx + 228, ctrlY, 112, 104),
      notches: [0, 1, 2].map((i) => box(cx + (i - 1) * 210 + 24, top + 892, 190, 128)),
      claim: box(cx - 50, top + 1042, 200, 112),
      cant: box(cx + 190, top + 1042, 240, 112),
    };
  }
  const base = (w - 1024) / 2;
  const sky = { x: base + 360, y: 282, r: 178 };
  const right = [690, 812, 934].map((x) => base + x);
  return {
    upright: false,
    records: right.map((x) => box(x, 112, 114, 150)),
    sky,
    dialY: 474,
    dialPitch: 40,
    back: box(base + 166, 548, 104, 100),
    dock: box(base + 296, 548, 120, 100),
    hilltop: box(base + 426, 548, 120, 100),
    on: box(base + 556, 548, 104, 100),
    notches: right.map((x) => box(x, 320, 114, 120)),
    claim: box(base + 712, 480, 158, 110),
    cant: box(base + 894, 480, 190, 110),
  };
}
export type ChartLayout = ReturnType<typeof chartLayout>;

/** Every target of a layout, named, for the fit tests and the scene's hit areas. */
export function targetsOf(L: ChartLayout) {
  return [
    ...L.records.map((b, i) => ({ what: `record ${i + 1}`, ...b })),
    { what: 'turn back', ...L.back },
    { what: 'dock', ...L.dock },
    { what: 'hilltop', ...L.hilltop },
    { what: 'turn on', ...L.on },
    ...L.notches.map((b, i) => ({ what: `notch ${i + 1}`, ...b })),
    { what: 'claim', ...L.claim },
    { what: "can't tell", ...L.cant },
  ];
}
