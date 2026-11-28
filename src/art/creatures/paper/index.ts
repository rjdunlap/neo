import type { CastId } from '../cast';
import type { SpeciesId } from '../creature';
import type { ArtSet } from '../illustrated';

/**
 * The paper cut-out creatures (docs/ART-STYLE.md), drawn in code into the illustrated rigs' sprite boxes. Each species
 * is one file here named after it (`sprout.ts`, `tote.ts`…) whose default export draws its set; a species with no file
 * keeps its painted set. `?paintedpets` in the address brings the painted sets back, to compare.
 */
const files = import.meta.glob<() => ArtSet>(['./*.ts', '!./index.ts', '!./canvas.ts', '!./*.test.ts'], {
  import: 'default',
  eager: true,
});

export type PaperSpecies = SpeciesId | CastId;

export const PAPER_ART: Partial<Record<PaperSpecies, () => ArtSet>> = Object.fromEntries(
  Object.entries(files).map(([path, draw]) => [path.slice(2, -3), draw]),
);

export const PAPER_CREATURES =
  typeof location === 'undefined' || !new URLSearchParams(location.search).has('paintedpets');

/** A species' paper set, or null to load its painted one. */
export function paperArt(species: PaperSpecies): ArtSet | null {
  const draw = PAPER_CREATURES && typeof document !== 'undefined' ? PAPER_ART[species] : undefined;
  return draw ? draw() : null;
}

/** Whether a species is drawn in paper on this page: its set is then drawn on first use rather than at boot. */
export const paperDrawn = (species: PaperSpecies): boolean =>
  PAPER_CREATURES && typeof document !== 'undefined' && !!PAPER_ART[species];

/**
 * A set from `sets`, drawing a paper species the first time it is asked for (the quality pass, 2026-11-28: boot used to
 * draw every species' six expressions before "Who's playing?", about 1.4 s on a mid-range phone, for one sprout).
 */
export function lazyPaper<K extends PaperSpecies>(
  sets: Partial<Record<K, ArtSet>>,
  species: K,
): ArtSet | undefined {
  if (species in sets) return sets[species];
  if (!paperDrawn(species)) return undefined;
  try {
    return (sets[species] = paperArt(species) ?? undefined);
  } catch (e) {
    // As a failed load at boot did: the species falls back to its plain drawing, and is not tried again.
    console.warn(`Could not draw the ${species} art`, e);
    return (sets[species] = undefined);
  }
}
