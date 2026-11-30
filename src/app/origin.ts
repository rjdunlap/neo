import type { Origin, Routes } from './App';

/** Back to where a game was opened from (a land, a home spot, the journal, the root's library, an Explore page or today's six), or to `fallback` when it has no origin. */
export function goToOrigin(go: Routes, origin: Origin | undefined, fallback: () => void) {
  if (origin && 'land' in origin) go.land(origin.land, origin.page);
  else if (origin && 'place' in origin) go.place(origin.place);
  else if (origin && 'journal' in origin) go.journal();
  else if (origin && 'library' in origin) go.library();
  else if (origin && 'book' in origin)
    go.book(origin.recipe ? { colour: origin.recipe } : origin.form ? { form: origin.form } : undefined);
  else if (origin && 'explore' in origin) {
    if (origin.from) go.explore(origin.explore, origin.page, undefined, origin.from);
    else go.explore(origin.explore, origin.page);
  } else if (origin && 'daily' in origin) go.daily();
  else if (origin && 'home' in origin) go.hub();
  else fallback();
}

/**
 * The root has no age places (RW08 slice 2): there `go.place` and a `{ place }` origin, which Little surprises and a
 * game with no origin use, open Explore's entries, where the mix's picnic blanket stands first at lap and toddler (U6b).
 */
export const placeAtRoot = (go: Routes) => go.explore();

/**
 * The day and layout mode a Today's six round was launched from (G1): keeps the playtest Notes pencil and Next-of-six
 * pointing at the launched lineup even if the round finishes past midnight or after a viewport rotation.
 */
export function dailyOriginContext(
  origin: Origin | undefined,
  fallbackDay: string,
  liveUpright: boolean,
  liveOnPhone: boolean,
): { day: string; upright: boolean; onPhone: boolean } {
  if (origin && 'daily' in origin) {
    return {
      day: origin.day ?? fallbackDay,
      upright: origin.upright ?? liveUpright,
      onPhone: origin.onPhone ?? liveOnPhone,
    };
  }
  return { day: fallbackDay, upright: liveUpright, onPhone: liveOnPhone };
}
