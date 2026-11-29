/**
 * Anonymous game events for GoatCounter (`analytics.config.ts`). Only the game's id, the level, the band and what happened
 * are sent: never a profile, a name or anything she made. With no site code the script is never added and this does nothing.
 */
type GoatCounter = { count?: (o: { path: string; title?: string; event?: boolean }) => void };

export type GameEvent = 'start' | 'finish' | 'quit';

/** Counts one round event, e.g. `duck-pond/L3/start`, titled by the band so a toddler's and a grown-up's rounds tell apart. */
export function countGame(game: string, level: number, band: string, what: GameEvent): void {
  try {
    const gc = (globalThis as { goatcounter?: GoatCounter }).goatcounter;
    gc?.count?.({ path: `${game}/L${level}/${what}`, title: band, event: true });
  } catch {
    // Counting must never break a round.
  }
}
