import { HILLS_PICTURES } from './hills';
import { LAKE_PICTURES } from './lantern-lake';
import { MEADOW_PICTURES } from './meadow';
import { SHORE_PICTURES } from './shore';
import { UPLAND_PICTURES } from './village-peaks-grove';
import type { PlaceIcon } from './kit';

/**
 * Every game whose picture is drawn as a thing of its place ("Next door", the picture redraw of 2026-12-02), by game id.
 * A game's `hubIcon` returns `placePicture(id)`, so the same picture shows in its place and everywhere else.
 */
export const PLACE_PICTURES: Readonly<Record<string, () => PlaceIcon>> = {
  ...LAKE_PICTURES,
  ...SHORE_PICTURES,
  ...MEADOW_PICTURES,
  ...HILLS_PICTURES,
  ...UPLAND_PICTURES,
};

export type PlaceGame =
  | keyof typeof LAKE_PICTURES
  | keyof typeof SHORE_PICTURES
  | keyof typeof MEADOW_PICTURES
  | keyof typeof HILLS_PICTURES
  | keyof typeof UPLAND_PICTURES;

/** A game's picture as a thing standing in its place. */
export const placePicture = (id: PlaceGame): PlaceIcon => PLACE_PICTURES[id]();
