import type { View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { STOPS, TOP } from '../sea-lift/logic';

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
  pitch: number;
  /** The car: as wide as its seats, a little taller than a stop. */
  car: { w: number; h: number };
  /** Each landing by stop: even stops left of the shaft, odd stops right, as in Sea Lift. */
  landings: Map<number, Box>;
  /** Where waiting riders stand on a landing, nearest the shaft first; each is a tap target at the lift's landing. */
  slots: Map<number, Box[]>;
  /** The y of each stop on the shaft. */
  stopY: (stop: number) => number;
}

export const carWidth = (seats: number) => 44 * seats + 36;

function shaft(
  shaftX: number,
  top: number,
  pitch: number,
  landingW: number,
  seats: number,
): Pick<Layout, 'shaftX' | 'pitch' | 'car' | 'landings' | 'slots' | 'stopY'> {
  const h = Math.min(110, 2 * pitch - 10);
  const car = { w: carWidth(seats), h: Math.min(110, Math.round(pitch * 1.2)) };
  const stopY = (stop: number) => top + h / 2 + (TOP - stop) * pitch;
  const landings = new Map<number, Box>();
  const slots = new Map<number, Box[]>();
  for (const stop of STOPS) {
    const side = stop % 2 === 0 ? -1 : 1;
    const cx = shaftX + side * (car.w / 2 + GAP + landingW / 2);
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
  return { shaftX, pitch, car, landings, slots, stopY };
}

/**
 * Upright: the bar and the note to the right of Home, the shaft down the middle with landings across the rest of the width,
 * and Back, Start over and Help in a row above the caption. The pitch is Sea Lift's upright 110 when the height allows and
 * shrinks on short screens, never under 40. Sideways: the shaft at the right with the bar, note and buttons in a column on
 * the left above the guide's corner. Null when neither fits, rather than shrink a target.
 */
export function layout(view: View, seats: number): Layout | null {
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
      const landingW = Math.min(330, w / 2 - carWidth(seats) / 2 - 2 * GAP);
      const right = w - 12;
      return {
        bar: box((130 + right) / 2, 45, right - 130, 70),
        note: box((130 + right) / 2, 128, right - 130, 80),
        buttons: [0, 1, 2].map((i) => box(cx + 80 + (i - 1) * 206, buttonsY, 196, buttonH)),
        ...shaft(cx, top, pitch, landingW, seats),
      };
    }
  }
  const room = h - 40;
  const pitch = Math.floor(Math.min(SIDEWAYS_PITCH, room >= 710 ? (room - 110) / 10 : (room + 10) / 12));
  if (pitch < MIN_PITCH) return null;
  const columnW = 230;
  const colX = 150 + columnW / 2;
  const left = 150 + columnW + 20;
  const regionW = w - 12 - left;
  const landingW = Math.min(330, (regionW - carWidth(seats)) / 2 - GAP);
  if (landingW / SLOTS - 4 < 64) return null;
  const shaftX = left + regionW / 2;
  const landingH = Math.min(110, 2 * pitch - 10);
  const top = (h - 10 * pitch - landingH) / 2;
  return {
    bar: box(colX, 160 + 40, columnW, 80),
    note: box(colX, 260 + 90, columnW, 180),
    buttons: [0, 1, 2].map((i) => box(colX, 480 + i * 86, columnW, 76)),
    ...shaft(shaftX, top, pitch, landingW, seats),
  };
}
