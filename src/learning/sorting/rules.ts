import type { CritterName } from '../../art/critter';

export const KIND_WORDS: Record<string, string> = {
  cow: 'cow',
  duck: 'duck',
  pig: 'pig',
  cat: 'cat',
  bear: 'bear',
  dog: 'dog',
  bunny: 'bunny',
};

export type Rule =
  | 'hat'
  | 'scarf'
  | 'brown'
  | 'white'
  | 'floppy'
  | 'pointy'
  | 'whiskers'
  | 'pink'
  | 'orange'
  | 'yellow'
  | PlantRule
  | MatterRule
  | GalaxyRule;
export type PlantRule = 'round' | 'pointyleaf' | 'spotted' | 'plain';
/** Material Match (Critter Sort level 14): properties a thing shows when it is picked up. */
export type MatterRule = 'soft' | 'hard' | 'bendy' | 'seethrough';
/** Galaxy shapes (Critter Sort level 15): what a picture of a galaxy shows. */
export type GalaxyRule = 'arms' | 'bar' | 'oval' | 'patchy';
export type Leaves = 'round' | 'pointy';
export type Petals = 'spotted' | 'plain';

export const RULE_WORDS: Record<Rule, string> = {
  hat: 'wearing a hat',
  scarf: 'wearing a scarf',
  brown: 'brown',
  white: 'white',
  floppy: 'with floppy ears',
  pointy: 'with pointy ears',
  whiskers: 'with whiskers',
  pink: 'pink',
  orange: 'orange',
  yellow: 'yellow',
  round: 'with round leaves',
  pointyleaf: 'with pointy leaves',
  spotted: 'with spotted petals',
  plain: 'with plain petals',
  soft: 'soft',
  hard: 'hard',
  bendy: 'bendy',
  seethrough: 'see-through',
  arms: 'with spiral arms',
  bar: 'with a bar',
  oval: 'shaped like a smooth oval',
  patchy: 'with no set shape',
};

/** What a plant has, said after "has": the miss and middle lines name the feature itself. */
export const HAVE_WORDS: Record<PlantRule, string> = {
  round: 'round leaves',
  pointyleaf: 'pointy leaves',
  spotted: 'spotted petals',
  plain: 'plain petals',
};
const MATTER_RULES: Rule[] = ['soft', 'hard', 'bendy', 'seethrough'];
export const isMatterRule = (r: Rule): r is MatterRule => MATTER_RULES.includes(r);

/** The everyday things of Material Match, drawn in `src/art/sort-things.ts`. */
export type ThingName =
  | 'pillow'
  | 'sock'
  | 'sponge'
  | 'feather'
  | 'stone'
  | 'spoon'
  | 'block'
  | 'marble'
  | 'jar'
  | 'ribbon'
  | 'straw';

/** What the pet calls each thing. */
export const THING_WORDS: Record<ThingName, string> = {
  pillow: 'pillow',
  sock: 'sock',
  sponge: 'sponge',
  feather: 'feather',
  stone: 'stone',
  spoon: 'spoon',
  block: 'wooden block',
  marble: 'marble',
  jar: 'glass jar',
  ribbon: 'ribbon',
  straw: 'straw',
};

/**
 * What each thing shows when picked up. `null` is a borderline value: the thing is never dealt under a sign about it.
 * Soft and hard are one feature (`firm`), so "hard" means "not soft" only among things with a definite firmness.
 */
export interface ThingProps {
  firm: 'soft' | 'hard' | null;
  bendy: boolean | null;
  clear: boolean;
}
export const MATTER_THINGS: Record<ThingName, ThingProps> = {
  pillow: { firm: 'soft', bendy: null, clear: false },
  sock: { firm: 'soft', bendy: true, clear: false },
  sponge: { firm: 'soft', bendy: null, clear: false },
  feather: { firm: 'soft', bendy: true, clear: false },
  stone: { firm: 'hard', bendy: false, clear: false },
  spoon: { firm: 'hard', bendy: false, clear: false },
  block: { firm: 'hard', bendy: false, clear: false },
  marble: { firm: 'hard', bendy: false, clear: true },
  jar: { firm: 'hard', bendy: false, clear: true },
  ribbon: { firm: null, bendy: true, clear: false },
  straw: { firm: null, bendy: true, clear: true },
};

/** A thing's answer to a matter sign, or null when it is borderline for that sign. */
export function matterValue(kind: ThingName, rule: MatterRule): boolean | null {
  const t = MATTER_THINGS[kind];
  if (rule === 'seethrough') return t.clear;
  if (rule === 'bendy') return t.bendy;
  return t.firm === null ? null : t.firm === rule;
}

/** The invented galaxies of Galaxy shapes, drawn in `src/art/galaxies.ts`; none is a real galaxy. */
export type GalaxyKind = 'spiral' | 'barred' | 'oval' | 'patchy' | 'edge';
/**
 * What each kind's picture shows for each sign: yes, no, or `null` where the picture cannot tell. A spiral seen from its
 * edge hides its arms and any bar, so it is right in the hoop or on the mat under those two signs.
 */
export const GALAXY_KINDS: Record<GalaxyKind, Record<GalaxyRule, boolean | null>> = {
  spiral: { arms: true, bar: false, oval: false, patchy: false },
  barred: { arms: true, bar: true, oval: false, patchy: false },
  oval: { arms: false, bar: false, oval: true, patchy: false },
  patchy: { arms: false, bar: false, oval: false, patchy: true },
  edge: { arms: null, bar: null, oval: false, patchy: false },
};
const GALAXY_RULES: Rule[] = ['arms', 'bar', 'oval', 'patchy'];
export const isGalaxyRule = (r: Rule): r is GalaxyRule => GALAXY_RULES.includes(r);
export const galaxyValue = (kind: GalaxyKind, rule: GalaxyRule): boolean | null => GALAXY_KINDS[kind][rule];
/** What a galaxy shows, said after "this galaxy": [fits, does not fit]. */
export const GALAXY_SHOWS: Record<GalaxyRule, [string, string]> = {
  arms: ['has spiral arms', 'has no spiral arms'],
  bar: ['has a bar across its middle', 'has no bar across its middle'],
  oval: ['is a smooth oval', 'is not a smooth oval'],
  patchy: ['has no set shape', 'has a set shape'],
};
/** A dealt galaxy: its kind, and a turn, size and tint that never carry meaning. */
export interface SortGalaxy {
  kind: GalaxyKind;
  /** Radians. */
  turn: number;
  /** 0.85-1 of the card. */
  size: number;
  tint: 0 | 1;
}

const PLANT_RULES: Rule[] = ['round', 'pointyleaf', 'spotted', 'plain'];
export const isPlantRule = (r: Rule): r is PlantRule => PLANT_RULES.includes(r);

/** A little plant's two sortable features; the pot (0-5) is decoration that tells two alike plants apart. */
export interface SortSprout {
  leaves: Leaves;
  petals: Petals;
  pot: number;
}

export interface SortCritter {
  kind: CritterName;
  hat: boolean;
  /** A third look, drawn only on the later levels of Critter Crossing and Critter Sort; absent means no scarf. */
  scarf?: boolean;
  /** Set on the little plants of levels 12-13 (`kind` is then unused). */
  plant?: SortSprout;
  /** Set on the everyday things of level 14 (`kind` is then unused). */
  thing?: { kind: ThingName };
  /** Set on the galaxy pictures of level 15 (`kind` is then unused). */
  galaxy?: SortGalaxy;
}

export function fits(c: SortCritter, rule: Rule): boolean {
  if (isGalaxyRule(rule)) return !!c.galaxy && galaxyValue(c.galaxy.kind, rule) === true;
  if (c.galaxy) return false;
  if (isMatterRule(rule)) return !!c.thing && matterValue(c.thing.kind, rule) === true;
  if (c.thing) return false;
  if (isPlantRule(rule)) {
    const p = c.plant;
    return (
      !!p &&
      (rule === 'round'
        ? p.leaves === 'round'
        : rule === 'pointyleaf'
          ? p.leaves === 'pointy'
          : p.petals === rule)
    );
  }
  switch (rule) {
    case 'hat':
      return c.hat;
    case 'scarf':
      return !!c.scarf;
    case 'brown':
      return c.kind === 'bear' || c.kind === 'dog';
    case 'white':
      return c.kind === 'cow' || c.kind === 'bunny';
    case 'floppy':
      return c.kind === 'cow' || c.kind === 'dog';
    case 'pointy':
      return c.kind === 'pig' || c.kind === 'cat';
    case 'whiskers':
      return c.kind === 'cat' || c.kind === 'bunny';
    case 'pink':
      return c.kind === 'pig';
    case 'orange':
      return c.kind === 'cat';
    case 'yellow':
      return c.kind === 'duck';
    default:
      return false;
  }
}
