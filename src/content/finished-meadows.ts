import { PAR_MEADOWS } from '../games/bunny-patches/par-meadows';

export type FinishedMeadows = Readonly<Partial<Record<string, number>>>;

const MAX_HINTS = 9_999;

/** Old saves start with an empty shelf. Only frozen board IDs and plausible best counts survive. */
export function cleanFinishedMeadows(raw: unknown): FinishedMeadows {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const data = raw as Record<string, unknown>;
  return Object.fromEntries(
    PAR_MEADOWS.flatMap(({ id }) => {
      const hints = Object.hasOwn(data, id) ? data[id] : undefined;
      return typeof hints === 'number' && Number.isInteger(hints) && hints >= 0 && hints <= MAX_HINTS
        ? [[id, hints]]
        : [];
    }),
  );
}

export function finishMeadow(shelf: FinishedMeadows, id: string, hints: number): FinishedMeadows {
  if (!PAR_MEADOWS.some((m) => m.id === id) || !Number.isInteger(hints) || hints < 0) return shelf;
  const count = Math.min(hints, MAX_HINTS);
  const best = shelf[id];
  return best !== undefined && best <= count ? shelf : { ...shelf, [id]: count };
}

export const meadowHintCount = (hints: number) => (hints >= MAX_HINTS ? '9,999+' : String(hints));

/** The next board and replay cards always follow the frozen bank order, regardless of save key order. */
export function meadowSelection(shelf: FinishedMeadows) {
  return {
    next: PAR_MEADOWS.find(({ id }) => shelf[id] === undefined),
    finished: PAR_MEADOWS.filter(({ id }) => shelf[id] !== undefined),
  };
}
