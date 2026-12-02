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
  | MatterRule;
export type PlantRule = 'round' | 'pointyleaf' | 'spotted' | 'plain';
/** Material Match (Critter Sort level 14): properties a thing shows when it is picked up. */
export type MatterRule = 'soft' | 'hard' | 'bendy' | 'seethrough';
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
}

export function fits(c: SortCritter, rule: Rule): boolean {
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
