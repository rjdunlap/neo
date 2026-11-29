import type { View } from '../../engine/view';
import { L_RIBBON } from './logic';

/**
 * Where Wave Ribbon's pieces stand, as pure functions of the view so a test can check every level on every upright phone view
 * (chunk 31, docs/definitions/phone-portrait.md). Sideways the design area is 1,024 × 768; held upright it is 768 wide and the
 * ribbon bench sits under Home and the help button with the controls below.
 */
export interface Pt {
  x: number;
  y: number;
}

export interface WaveLayout {
  landscape: boolean;
  /** The ribbon's left end (the driver) and its rest line; lane B's rest line at level 3; the bench frame. */
  ribbonX: number;
  restY: number;
  laneBY: number;
  bench: { x: number; y: number; w: number; h: number };
  send: Pt;
  replay: Pt;
  step: Pt;
  help: Pt;
  check: Pt;
  done: Pt;
  small: Pt;
  tall: Pt;
  laneA: Pt;
  laneB: Pt;
  laneSize: { w: number; h: number };
  /** The small picture of the pulse she is asked about (level 2). */
  badge: Pt;
  /** The trace or hypothesis cards' centres, left to right, and their size. */
  cards: Pt[];
  card: { w: number; h: number };
}

/** `checking` adds Check (levels 2–3); `twoLane` stacks Lane A & Lane B and swaps to two hypothesis cards (level 3). */
export function waveLayout(v: View, checking: boolean, twoLane = false): WaveLayout {
  const landscape = v.w >= v.h;
  if (landscape) {
    const ox = (v.w - 1024) / 2,
      oy = Math.max(0, (v.h - 768) / 2);
    const bar = checking ? [240, 370, 500, 630, 760, 890] : [280, 420, 560, 700, 840];
    const [send, replay, step, help, ...rest] = bar.map((x) => ({ x: x + ox, y: 680 + oy }));
    const done = rest[rest.length - 1];
    const laneA = { x: 410 + ox, y: 426 + oy };
    const laneB = { x: 610 + ox, y: 426 + oy };
    return {
      landscape,
      ribbonX: 260 + ox,
      restY: (twoLane ? 132 : 220) + oy,
      laneBY: 268 + oy,
      bench: twoLane
        ? { x: 170 + ox, y: 24 + oy, w: 790, h: 342 }
        : { x: 170 + ox, y: 40 + oy, w: 790, h: 290 },
      send,
      replay,
      step,
      help,
      check: rest.length > 1 ? rest[0] : { x: 0, y: 0 },
      done,
      small: { x: 430 + ox, y: 400 + oy },
      tall: { x: 590 + ox, y: 400 + oy },
      laneA,
      laneB,
      laneSize: { w: 160, h: 100 },
      badge: { x: 800 + ox, y: 400 + oy },
      cards: twoLane
        ? [370, 670].map((x) => ({ x: x + ox, y: 550 + oy }))
        : [270, 520, 770].map((x) => ({ x: x + ox, y: 540 + oy })),
      card: twoLane ? { w: 250, h: 116 } : { w: 200, h: 120 },
    };
  }
  const ox = (v.w - 768) / 2;
  const r1 = v.h - 225,
    r2 = v.h - 100;
  const row2 = checking ? [250, 400, 550] : [300, 500];
  const pts = row2.map((x) => ({ x: x + ox, y: r2 }));
  const laneA = { x: 250 + ox, y: 615 };
  const laneB = { x: 518 + ox, y: 615 };
  return {
    landscape,
    ribbonX: 104 + ox,
    restY: twoLane ? 315 : 365,
    laneBY: 455,
    bench: twoLane ? { x: 34 + ox, y: 215, w: 700, h: 335 } : { x: 34 + ox, y: 215, w: 700, h: 250 },
    send: { x: 255 + ox, y: r1 },
    replay: { x: 425 + ox, y: r1 },
    step: { x: 595 + ox, y: r1 },
    help: pts[0],
    check: checking ? pts[1] : { x: 0, y: 0 },
    done: pts[pts.length - 1],
    small: { x: 260 + ox, y: 545 },
    tall: { x: 508 + ox, y: 545 },
    laneA,
    laneB,
    laneSize: { w: 160, h: 100 },
    badge: { x: 680 + ox, y: 545 },
    cards: twoLane
      ? [224, 544].map((x) => ({ x: x + ox, y: 755 }))
      : [144, 384, 624].map((x) => ({ x: x + ox, y: 680 })),
    card: twoLane ? { w: 280, h: 120 } : { w: 210, h: 120 },
  };
}

export const RIBBON_SPAN = L_RIBBON;

/** Level 4's layout: one ribbon with a driver at each end, the right pulse's size and way toggles, three claim cards. */
export interface MeetLayout {
  landscape: boolean;
  ribbonX: number;
  restY: number;
  rulerY: number;
  bench: { x: number; y: number; w: number; h: number };
  send: Pt;
  replay: Pt;
  step: Pt;
  help: Pt;
  check: Pt;
  done: Pt;
  size: Pt;
  way: Pt;
  toggle: { w: number; h: number };
  cards: Pt[];
  card: { w: number; h: number };
}

export function meetLayout(v: View): MeetLayout {
  const base = waveLayout(v, true);
  if (base.landscape) {
    const ox = (v.w - 1024) / 2,
      oy = Math.max(0, (v.h - 768) / 2);
    return {
      ...pick(base),
      landscape: true,
      ribbonX: 232 + ox,
      restY: 172 + oy,
      rulerY: 336 + oy,
      bench: { x: 150 + ox, y: 14 + oy, w: 726 + 104, h: 342 },
      size: { x: 420 + ox, y: 426 + oy },
      way: { x: 620 + ox, y: 426 + oy },
      toggle: { w: 160, h: 100 },
      cards: [270, 520, 770].map((x) => ({ x: x + ox, y: 555 + oy })),
      card: { w: 220, h: 120 },
    };
  }
  const ox = (v.w - 768) / 2;
  return {
    ...pick(base),
    landscape: false,
    ribbonX: 104 + ox,
    restY: 370,
    rulerY: 540,
    bench: { x: 34 + ox, y: 215, w: 700, h: 345 },
    size: { x: 260 + ox, y: 625 },
    way: { x: 508 + ox, y: 625 },
    toggle: { w: 160, h: 100 },
    cards: [144, 384, 624].map((x) => ({ x: x + ox, y: 760 })),
    card: { w: 220, h: 120 },
  };
}

const pick = (l: WaveLayout) => ({
  send: l.send,
  replay: l.replay,
  step: l.step,
  help: l.help,
  check: l.check,
  done: l.done,
});
