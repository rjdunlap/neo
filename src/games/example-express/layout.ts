import type { View } from '../../engine/view';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Upright: the controls row's bottom edge (plan y 720) sits 40 above the view's bottom. */
const UP_FLOOR_SHIFT = 760;
/** Panels replace one another; hidden shelf targets never sit over live slots. */
export function layout(v: View) {
  const up = !!v.upright,
    // Upright, the 580-wide middle of the plan sits on the 768 width and everything hangs up from the bottom edge.
    dx = up ? v.w / 2 - 550 : (v.w - 1024) / 2,
    tall = v.h > v.w,
    dy = up ? v.h - UP_FLOOR_SHIFT : tall ? (v.h - 768) * 0.5 : 0;
  const box = (x: number, y: number, w = 128, h = 112): Box => ({ x: x + dx, y: y + dy, w, h });
  return {
    request: box(550, 115),
    rule: box(550, 220),
    replay: up ? box(870, 220, 100, 100) : box(915, 220, 100, 100),
    slots: [290, 460, 630, 800].map((x) => box(x, 365, 136, 128)),
    docks: [box(430, 515, 144, 112), box(690, 515, 144, 112)],
    shelf: [290, 460, 630, 800].map((x) => box(x, 365, 136, 128)),
    // Level 3: all eight parcels in two rows with their caption beneath, and Examples beside both docks.
    shelf8: [345, 490].flatMap((y) => [290, 460, 630, 800].map((x) => box(x, y, 136, 128))),
    shelfCaption: up ? box(625, 587, 560, 40) : box(550, 587, 600, 40),
    lesson: [box(300, 515, 140, 112), box(530, 515, 144, 112), box(740, 515, 144, 112)],
    // Level 4: three fixed lesson cards stay in reach at the bottom of the stage, below the trace/training area.
    lessons4: [350, 550, 750].map((x) => box(x, 520, 176, 112)),
    cards4: [370, 550, 730].map((x) => box(x, 350, 152, 112)),
    docks4: [box(330, 345, 144, 112), box(770, 345, 144, 112)],
    parcel4: box(550, 325, 130, 110),
    // Level 5: the two sorter cards, three training slots, then the trace area's docks and parcel; the six-parcel
    // panel replaces cards and slots. Docks stay above plan y 590 so the guide's corner stays clear upright.
    cards5: [400, 700].map((x) => box(x, 235, 250, 120)),
    slots5: [360, 550, 740].map((x) => box(x, 400, 136, 128)),
    docks5: [box(345, 530, 144, 112), box(755, 530, 144, 112)],
    parcel5: box(550, 530, 120, 100),
    shelf5: [330, 480].flatMap((y) => [360, 550, 740].map((x) => box(x, y, 136, 128))),
    // Upright the four sit at a 146 pitch from x 160, clear of the guide corner and inside 768.
    controls: (up ? [396, 542, 688, 834] : [300, 480, 660, 840]).map((x) => box(x, 670, 140, 100)),
    parcel: box(550, 385, 160, 140),
    prev: box(270, 385, 100, 100),
    next: box(830, 385, 100, 100),
    tools: [box(320, 370), box(550, 370), box(780, 370), box(550, 530)],
    tall,
  };
}
