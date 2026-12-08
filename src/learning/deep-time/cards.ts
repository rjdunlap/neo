// The dated cards and scaled-line rules shared by Timeline Trail's long lines (levels 8–9) and Time Zoom
// (docs/definitions/time-zoom.md): a card's museum dates, where it hangs, its accepted window, and where a time falls on a
// line drawn from an older end to a younger one.

/** Every dated card: Timeline Trail 8–9's animals and Time Zoom's Anomalocaris, Arthropleura and Stromatolites. */
export type DeepId =
  | 'stegosaurus'
  | 'iguanodon'
  | 'tyrannosaurus'
  | 'triceratops'
  | 'basilosaurus'
  | 'mammoth'
  | 'anomalocaris'
  | 'arthropleura'
  | 'stromatolites';
export interface DeepCard {
  id: DeepId;
  name: string;
  /** When it lived, in millions of years ago: `from` the older end, `to` the younger. */
  from: number;
  to: number;
  /** The card's big numbers ("152–145") and the words under them, in the unit the dates are read in. */
  face: string;
  unit: 'million' | 'thousand' | 'billion';
  /** The dates said aloud ("152 to 145 million years ago"). */
  dates: string;
}
/** A card dated in millions of years ago, `from` the older end. */
export const deepCard = (id: DeepId, name: string, from: number, to: number): DeepCard => ({
  id,
  name,
  from,
  to,
  face: `${from}–${to}`,
  unit: 'million',
  dates: `${from} to ${to} million years ago`,
});
/**
 * The Natural History Museum's Dino Directory dates (opened 2026-11-30), each checked against a second museum source
 * (docs/definitions/deep-time-window.md and its verification entry).
 */
export const DEEP_CARDS: readonly DeepCard[] = [
  deepCard('stegosaurus', 'Stegosaurus', 152, 145),
  deepCard('iguanodon', 'Iguanodon', 140, 110),
  deepCard('tyrannosaurus', 'Tyrannosaurus', 68, 66),
];

/** A card is accepted this many million years either side of its dates (Timeline Trail level 8, Time Zoom's dinosaurs). */
export const WINDOW_PAD = 12;
/** Where a card hangs: the middle of its dates. */
export const hangAt = (c: DeepCard) => (c.from + c.to) / 2;
/** A card's accepted window: its dates widened by `pad` at each end. */
export const windowOf = (c: DeepCard, pad: number = WINDOW_PAD) => ({ old: c.from + pad, young: c.to - pad });

/** A stretch of time, in millions of years ago: `old` the older end, `young` the younger (0 is now). */
export interface Span {
  old: number;
  young: number;
}
export interface Pt {
  x: number;
  y: number;
}
/** The point at `t` on a line drawn from `a` (the span's older end) to `b` (its younger end). */
export function pointOn(a: Pt, b: Pt, span: Span, t: number): Pt {
  const k = (span.old - t) / (span.old - span.young);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
/**
 * The time at `p` on a straight across (`wide`) or down line from `a` to `b` (not clamped), and how far `p` is from the line
 * across it.
 */
export function timeOn(a: Pt, b: Pt, span: Span, wide: boolean, p: Pt): { t: number; off: number } {
  const per = (wide ? b.x - a.x : b.y - a.y) / (span.old - span.young);
  const s = wide ? (p.x - a.x) / per : (p.y - a.y) / per;
  return { t: span.old - s, off: wide ? p.y - a.y : p.x - a.x };
}
