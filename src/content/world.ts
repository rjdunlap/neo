import type { ColorName } from '../art/palette';

/** Stable IDs shared by region art, save migration, and game metadata. */
export const REGION_IDS = [
  'bubble-beach',
  'music-mountain',
  'treehouse',
  'barnyard',
  'counting-cove',
  'cozy-village',
  'rainbow-meadow',
  'puzzle-peaks',
  'story-grove',
  'tinker-lab',
] as const;
export type RegionId = (typeof REGION_IDS)[number];
export const PET_COLORS = [
  'teal',
  'pink',
  'blue',
  'purple',
  'green',
  'yellow',
  'orange',
  'red',
] as const satisfies readonly ColorName[];
/**
 * The paint shelf's six colours (Paint Mixer level 5, the same names as its recipes): a friend's colour once she has
 * mixed one (batch paint-mixer 4). Which she has is read from her journal (`mixedColors`), never stored, so nothing is lost.
 */
export const MIXED_COLORS = [
  'peach',
  'coral',
  'blush',
  'lavender',
  'rose',
  'lilac',
] as const satisfies readonly ColorName[];
export type MixedColor = (typeof MIXED_COLORS)[number];
/** Every colour a friend may wear: the eight everyone has, then the mixed six. Save repair accepts all of them. */
export const ALL_PET_COLORS = [...PET_COLORS, ...MIXED_COLORS] as const;
export type PetColor = (typeof ALL_PET_COLORS)[number];
export const isPetColor = (c: unknown): c is PetColor => (ALL_PET_COLORS as readonly unknown[]).includes(c);
export const isMixedColor = (c: unknown): c is MixedColor => (MIXED_COLORS as readonly unknown[]).includes(c);
/**
 * The colours to offer for a friend: hers (`have`), in the order of `ALL_PET_COLORS`, plus the friend's own colour when
 * it is not among them (a restored or copied friend keeps a colour this profile has not mixed).
 */
export function colorChoices(have: readonly PetColor[], current?: PetColor | null): PetColor[] {
  return ALL_PET_COLORS.filter((c) => have.includes(c) || c === current);
}
export const STICKER_PAGES = ['meadow', 'beach', 'farm', 'sea', 'space'] as const;
export type StickerPage = (typeof STICKER_PAGES)[number];
/** The treehouse's six free furnishings. Everyone has all of them from the start; they can be moved and turned, never lost. */
export const ROOM_ITEMS = ['bed', 'lamp', 'rug', 'shelf', 'plant', 'musicbox'] as const;
export type RoomItemId = (typeof ROOM_ITEMS)[number];
/** The Windy Picnic's three requests, saved by these IDs; they can be done in any order. */
export const PICNIC_STEPS = ['blanket', 'sandwiches', 'invitation'] as const;
export type PicnicStep = (typeof PICNIC_STEPS)[number];
/** The Woodland Picnic's three requests (Hazel's, in Wonder Woods), saved by these IDs; any order. */
export const WOODLAND_STEPS = ['invitations', 'baskets', 'beat'] as const;
export type WoodlandStep = (typeof WOODLAND_STEPS)[number];
/** The Missing Melody's three requests (Wren's, on Bumpy Hills), saved by these IDs; any order. */
export const MELODY_STEPS = ['notes', 'highlow', 'friends'] as const;
export type MelodyStep = (typeof MELODY_STEPS)[number];
/** The Mixed-Up Invitations' three jobs (Hazel's concert, from the Library), saved by these IDs; any order. Only `route` and `pieces` are game rounds. */
export const INVITATIONS_STEPS = ['route', 'pieces', 'envelope'] as const;
export type InvitationsStep = (typeof INVITATIONS_STEPS)[number];
/** The island's stories, as saved under `stories`: the Windy Picnic, the Woodland Picnic, the Missing Melody and the Mixed-Up Invitations. */
export const STORY_STEPS = {
  picnic: PICNIC_STEPS,
  woodland: WOODLAND_STEPS,
  melody: MELODY_STEPS,
  invitations: INVITATIONS_STEPS,
} as const;
export type StoryId = keyof typeof STORY_STEPS;
export type StoryStep<S extends StoryId = StoryId> = (typeof STORY_STEPS)[S][number];

/** Illustrated subject choices; IDs remain the existing catalog grouping IDs. */
export const SUBJECTS = [
  { id: 'bubble-beach', name: 'Bubble Beach', line: 'subject.senses' },
  { id: 'music-mountain', name: 'Music Mountain', line: 'subject.music' },
  { id: 'treehouse', name: 'Painted Canyon', line: 'subject.art' },
  { id: 'barnyard', name: 'Barnyard', line: 'subject.animals' },
  { id: 'counting-cove', name: 'Counting Cove', line: 'subject.numbers' },
  { id: 'cozy-village', name: 'Cozy Village', line: 'subject.everyday' },
  { id: 'rainbow-meadow', name: 'Rainbow Meadow', line: 'subject.shapes' },
  { id: 'puzzle-peaks', name: 'Puzzle Peaks', line: 'subject.puzzles' },
  { id: 'story-grove', name: 'Story Grove', line: 'subject.stories' },
  { id: 'tinker-lab', name: 'Tinker Lab', line: 'subject.science' },
] as const satisfies readonly { id: RegionId; name: string; line: import('./voice-script').LineId }[];
