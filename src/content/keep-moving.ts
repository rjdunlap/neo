/**
 * Keep moving in a mix (D6, `docs/definitions/keep-moving.md`): whether a mix stop's result goes on by itself once its own
 * speech queue has finished. Pure, so the table test can read every row. `go` starts the next stop's round with no card,
 * `card` opens the next stop's full card and waits for Play there, `wait` leaves the ordinary result waiting for a press.
 * There is no timer anywhere in it: the caller asks once, at the end of the result's speech, and again only when a held
 * finger lifts.
 */
export type KeepMovingAnswer = 'go' | 'card' | 'wait';

export interface KeepMovingCase {
  /** `settings.keepMoving`: a grown-up's switch, off by default. */
  on: boolean;
  /** `settings.howToCards`: without a card there is no waiting preview, so nothing moves. */
  cards: boolean;
  /** A Little surprises (or My mix) round on a home spot; Today's six Play all and any other round are not. */
  homeMix: boolean;
  /** Pause was pressed earlier in this mix. */
  paused: boolean;
  /** This result had a press of its own, or its speech queue was cut. */
  handled: boolean;
  /** Keep is shown and not yet pressed: leaving would lose what she made. */
  pendingKeep: boolean;
  /** The scene's `canDiscover()`: the same conditions as the Next stop tile, so the two never disagree. */
  discoverable: boolean;
  /** `document.hidden`. */
  hidden: boolean;
  /** The next stop's index, or null after the last stop (All done). */
  next: number | null;
  /** D4b's introduction memory has the next stop's game, band, level and input this visit. */
  introduced: boolean;
}

export function keepMoving(c: KeepMovingCase): KeepMovingAnswer {
  if (!c.on || !c.cards || !c.homeMix || c.paused || c.handled || c.pendingKeep) return 'wait';
  if (!c.discoverable || c.hidden || c.next === null) return 'wait';
  return c.introduced ? 'go' : 'card';
}
