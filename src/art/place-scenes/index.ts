import type { LandId } from '../../content/lands';
import type { HubIcon } from '../../games/types';
import type { SceneArt } from './kit';
import { LAKE_SCENE_ART, LAKE_THINGS } from './lantern-lake';

export { Poke, type SceneArt } from './kit';

/** Each scene place's drawings, by scene key (`PLACE_SCENES`). */
export const SCENE_ART: Partial<Record<LandId, Record<string, SceneArt>>> = {
  'lantern-lake': LAKE_SCENE_ART,
};

/** Games drawn as part of a place's scenes, in place of their own picture there. */
const THINGS: Partial<Record<LandId, Record<string, () => HubIcon>>> = {
  'lantern-lake': LAKE_THINGS,
};

/** A game drawn as part of its scene in this place, or null where it stands as its own picture. */
export const sceneThing = (land: LandId, id: string): HubIcon | null => THINGS[land]?.[id]?.() ?? null;
