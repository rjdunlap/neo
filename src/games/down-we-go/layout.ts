export interface Spot {
  x: number;
  y: number;
}

export interface DownLayout {
  /** The height of a knot's band of water. */
  band: number;
  seaTop: number;
  ropeX: number;
  knots: Spot[];
  /** Each knot's sun dial (display, 96 across) and its radius; level 6 draws 16-petal dials at `dialR6`. */
  dials: Spot[];
  dialR: number;
  dialR6: number;
  /** Ledges are targets: `w` × `h` boxes centered on each spot. */
  ledges: Spot[];
  ledge: { w: number; h: number };
  wallX: number;
  boat: Spot;
  needCard: Spot;
  lantern: number;
  /** Level 3's two answer plates (targets), stacked between the rope and the wall: Deeper above, Not as deep below. */
  plates: Spot[];
  plate: { w: number; h: number };
  /** Level 4's three dial cards (targets) down the right side where the ledges are not used. */
  cards: Spot[];
  card: { w: number; h: number };
  /** Level 3's logbook: the first cove's dials as small displays down the left edge. */
  logbook: Spot[];
  logR: number;
  /** Level 5's hood (a target, `hoodSize` square) where the need card sits in the other levels. */
  hood: Spot;
  hoodSize: number;
  /** Level 5's friends (targets, `friend` square): two side by side per knot between the rope and the right edge. */
  friendSlots: [Spot, Spot][];
  friend: number;
  /** Where found friends wait beside the boat, waving (display only). */
  waiting: Spot[];
  /** Level 8's tally line (display): its centre and the box it and its soft end word stay inside. */
  tally: Spot;
  tallyBox: { w: number; h: number };
  /** The need card's scale: 0.8 on the grown-up nine-knot rope, so it clears ledge 0. */
  needScale: number;
}

/**
 * Where Down We Go puts things, pure so a test can read it at every view (docs/definitions/down-we-go.md#screen-and-controls):
 * the boat strip on top, the rope down the left-centre with a knot per stop, a rock wall down the right with a ledge at each knot.
 * Upright, a band grows to 210 units so the rope fills the tall screen. Returns null rather than squeeze a band under 112 units.
 */
export function downLayout(
  v: { w: number; h: number },
  knots: number,
  opts: { grownup?: boolean } = {},
): DownLayout | null {
  // Upright, the knots share the tall sea down to the guide's corner instead of leaving its lower half empty.
  const upright = v.h > v.w;
  // Level 8's grown-up nine-knot rope (docs/definitions/down-we-go-fewest-dips.md#screen-and-layout): a 64-unit floor, the sea
  // a little higher sideways and lower upright, where the tally line sits under the boat strip.
  const grown = !!opts.grownup;
  const seaTop = grown ? (upright ? 190 : 128) : 150;
  const band = Math.min(upright ? 210 : 150, Math.floor((v.h - seaTop - (upright ? 180 : 24)) / knots));
  if (band < (grown ? 64 : 112)) return null;
  const ropeX = v.w > v.h ? 330 : 300;
  const ys = Array.from({ length: knots }, (_, k) => seaTop + band * (k + 0.5));
  const mid = seaTop + (band * knots) / 2;
  return {
    band,
    seaTop,
    ropeX,
    knots: ys.map((y) => ({ x: ropeX, y })),
    dials: ys.map((y) => ({ x: ropeX - 135, y })),
    dialR: grown ? Math.min(48, Math.floor(band / 2) - 4) : 48,
    dialR6: Math.min(60, Math.floor(band / 2) - 4),
    ledges: ys.map((y) => ({ x: v.w - 110, y })),
    ledge: { w: 170, h: grown ? Math.min(110, band - 4) : 110 },
    wallX: v.w - 215,
    boat: { x: ropeX, y: 80 },
    needCard: { x: v.w - 180, y: 80 },
    lantern: grown ? Math.min(110, band) : 110,
    plates: [-1, 1].map((d) => ({ x: Math.round((ropeX + v.w - 215) / 2), y: mid + d * 80 })),
    plate: { w: 170, h: 130 },
    cards: [-1, 0, 1].map((d) => ({ x: v.w - 110, y: mid + d * 165 })),
    card: { w: 150, h: 150 },
    logbook: ys.slice(0, 4).map((y) => ({ x: 118, y })),
    logR: 22,
    hood: { x: v.w - 90, y: 80 },
    hoodSize: 130,
    friendSlots: ys.map((y) => {
      const a = ropeX + 75;
      const span = v.w - 20 - a;
      return [
        { x: Math.round(a + span / 4), y },
        { x: Math.round(a + (span * 3) / 4), y },
      ] as [Spot, Spot];
    }),
    friend: 110,
    waiting: [0, 1].map((i) => ({ x: ropeX + 125 + i * 80, y: 88 })),
    // Sideways between the boat and the scaled need card; upright one line under the boat strip, right of the rope.
    tally: upright
      ? { x: Math.round((ropeX + 30 + v.w - 20) / 2), y: 160 }
      : { x: Math.round((ropeX + 80 + v.w - 180 - 88) / 2), y: 88 },
    tallyBox: upright
      ? { w: v.w - 20 - (ropeX + 30), h: 52 }
      : { w: v.w - 180 - 88 - (ropeX + 80) - 16, h: 50 },
    needScale: grown ? 0.8 : 1,
  };
}
