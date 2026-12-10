import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { STOPS, TOP } from '../sea-lift/logic';
import type { Lift } from './logic';

// Where Lift Rounds' shaft, landings, waiting riders and buttons go; no Pixi, so the upright test can check it.

/** A box by its centre. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** Most riders who can wait on one landing at levels 1–2 (level 2's crowded landing). */
export const SLOTS = 3;
const UPRIGHT_PITCH = 110;
const SIDEWAYS_PITCH = 90;
/** Under this pitch a landing would be under 70 units tall; the other plan is used, or none. */
const MIN_PITCH = 40;
const GAP = 12;

export interface Layout {
  /** The top bar: the trip meter and the seats. */
  bar: Box;
  note: Box;
  /** Back, Start over and Help. */
  buttons: Box[];
  shaftX: number;
  rightShaftX?: number;
  liftButtons?: readonly [Box, Box];
  pitch: number;
  /**
   * The car: as wide as its seats, a little taller than a stop. Where riders step off (level 5) it is the three-seat width
   * and a landing's height, so each of its two seats is a tap target.
   */
  car: { w: number; h: number; seats: number };
  /** Each landing by stop: even stops left of the shaft, odd stops right, as in Sea Lift. */
  landings: Map<number, Box>;
  /** Where waiting riders stand on a landing, nearest the shaft first; each is a tap target at the lift's landing. */
  slots: Map<number, Box[]>;
  /** The y of each stop on the shaft. */
  stopY: (stop: number) => number;
}

export const carWidth = (seats: number) => 44 * seats + 36;
/** The car's width: a car whose riders are tap targets takes the three-seat width for its two seats. */
const carW = (seats: number, tapSeats: boolean) => carWidth(tapSeats ? Math.max(3, seats) : seats);

/** A ride target in the picked lift's shaft when the other lift is already boarding at the destination. */
export function sharedLandingButton(l: Layout, lift: Lift, stop: number): Box {
  const x = lift === 'right' ? l.rightShaftX! : l.shaftX;
  const y = l.stopY(stop);
  return box(x, x < 115 ? Math.max(242, y) : y, 64, 64);
}

/** The car's floor at a stop, level with the landing's floor; the car is drawn up from it. */
export const carFloor = (l: Layout, stop: number) => l.stopY(stop) + l.landings.get(stop)!.h / 2 - 6;

/** Seat `i` of the car at a stop, as a tap target the height of the car. */
export function seatBox(l: Layout, stop: number, i: number): Box {
  const step = (l.car.w - 20) / l.car.seats;
  return box(
    l.shaftX - l.car.w / 2 + 10 + step * (i + 0.5),
    carFloor(l, stop) - l.car.h / 2,
    step - 4,
    l.car.h - 4,
  );
}

function shaft(
  shaftX: number,
  top: number,
  pitch: number,
  landingW: number,
  seats: number,
  tapSeats: boolean,
  rightShaftX?: number,
): Pick<Layout, 'shaftX' | 'rightShaftX' | 'pitch' | 'car' | 'landings' | 'slots' | 'stopY'> {
  const h = Math.min(110, 2 * pitch - 10);
  const car = { w: carW(seats, tapSeats), h: tapSeats ? h : Math.min(110, Math.round(pitch * 1.2)), seats };
  const stopY = (stop: number) => top + h / 2 + (TOP - stop) * pitch;
  const landings = new Map<number, Box>();
  const slots = new Map<number, Box[]>();
  for (const stop of STOPS) {
    const side = stop % 2 === 0 ? -1 : 1;
    const left = shaftX + car.w / 2 + GAP + landingW / 2;
    const cx =
      rightShaftX === undefined
        ? shaftX + side * (car.w / 2 + GAP + landingW / 2)
        : side === -1
          ? left
          : rightShaftX - car.w / 2 - GAP - landingW / 2;
    const b = box(cx, stopY(stop), landingW, h);
    landings.set(stop, b);
    const slotW = landingW / SLOTS;
    slots.set(
      stop,
      Array.from({ length: SLOTS }, (_, i) =>
        box(cx - side * (landingW / 2 - slotW / 2 - i * slotW), b.y, slotW - 4, h - 4),
      ),
    );
  }
  return { shaftX, rightShaftX, pitch, car, landings, slots, stopY };
}

/**
 * Upright: the bar and the note to the right of Home, the shaft down the middle with landings across the rest of the width,
 * and Back, Start over and Help in a row above the caption. The pitch is Sea Lift's upright 110 when the height allows and
 * shrinks on short screens, never under 40. Sideways: the shaft at the right with the bar, note and buttons in a column on
 * the left above the guide's corner. Null when neither fits, rather than shrink a target. `tapSeats` (level 5) makes the
 * riders in the car tap targets.
 */
export function layout(view: View, seats: number, tapSeats = false, twoLifts = false): Layout | null {
  const { w, h, upright } = view;
  if (upright) {
    const caption = captionPlace(view, true);
    const bottom = caption.mode === 'bubble' ? caption.band!.y - 8 : h - 176;
    const buttonH = bottom > 900 ? 88 : 76;
    const buttonsY = bottom - buttonH / 2;
    const top = 172;
    const room = buttonsY - buttonH / 2 - GAP - top;
    // Ten pitches plus one landing (2·pitch − 10, at most 110) fill the room.
    const pitch = Math.floor(Math.min(UPRIGHT_PITCH, room >= 710 ? (room - 110) / 10 : (room + 10) / 12));
    if (pitch >= MIN_PITCH) {
      const cx = w / 2;
      const landingW = twoLifts
        ? Math.min(230, (w - 2 * carWidth(seats) - 4 * GAP) / 2)
        : Math.min(330, w / 2 - carW(seats, tapSeats) / 2 - 2 * GAP);
      if (twoLifts && landingW / SLOTS - 4 < 64) return null;
      const left = GAP + carWidth(seats) / 2;
      const rightShaft = w - left;
      const right = w - 12;
      return {
        bar: twoLifts ? box(cx + 48, 45, 130, 64) : box((130 + right) / 2, 45, right - 130, 70),
        ...(twoLifts ? { liftButtons: [box(245, 45, 220, 64), box(w - 122, 45, 220, 64)] } : {}),
        note: box((130 + right) / 2, 128, right - 130, 80),
        buttons: [0, 1, 2].map((i) => box(cx + 80 + (i - 1) * 206, buttonsY, 196, buttonH)),
        ...shaft(
          twoLifts ? left : cx,
          top,
          pitch,
          landingW,
          seats,
          tapSeats,
          twoLifts ? rightShaft : undefined,
        ),
      };
    }
  }
  const room = h - 40;
  const pitch = Math.floor(Math.min(SIDEWAYS_PITCH, room >= 710 ? (room - 110) / 10 : (room + 10) / 12));
  if (pitch < MIN_PITCH) return null;
  const columnW = twoLifts ? 126 : 230;
  const colX = 150 + columnW / 2;
  const left = 150 + columnW + 20;
  const regionW = w - 12 - left;
  const landingW = Math.min(330, (regionW - carW(seats, tapSeats) * (twoLifts ? 2 : 1)) / 2 - GAP);
  if (landingW / SLOTS - 4 < 64) return null;
  const shaftX = left + (twoLifts ? carWidth(seats) : regionW) / 2;
  const rightShaft = w - 12 - carWidth(seats) / 2;
  const landingH = Math.min(110, 2 * pitch - 10);
  const top = (h - 10 * pitch - landingH) / 2;
  return {
    bar: box(colX, twoLifts ? 67 : 200, columnW, twoLifts ? 64 : 80),
    note: box(colX, twoLifts ? 374 : 350, columnW, twoLifts ? 120 : 180),
    ...(twoLifts ? { liftButtons: [box(colX, 156, columnW, 64), box(colX, 236, columnW, 64)] } : {}),
    buttons: [0, 1, 2].map((i) => box(colX, 480 + i * 86, columnW, 76)),
    ...shaft(shaftX, top, pitch, landingW, seats, tapSeats, twoLifts ? rightShaft : undefined),
  };
}
