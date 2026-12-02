/** Creative stories: every combination is valid. There are no answer/miss rules. */
export const THEATER_PLANS = [
  {
    level: 12,
    compare: false,
    name: 'Story Theater: choose a cast, weather and prop, then watch your picnic',
  },
  { level: 13, compare: true, name: 'Story Theater: change one event and compare two picnic endings' },
] as const;
export type Cast = 'bunny' | 'bear';
export type Weather = 'sun' | 'rain';
export type Prop = 'blanket' | 'umbrella';
export interface TheaterStory {
  cast: Cast;
  weather: Weather;
  prop: Prop;
}
export type TheaterDraft = { [K in keyof TheaterStory]: TheaterStory[K] | null };
export type TheaterField = keyof TheaterStory;
export type Ending = 'sun-blanket' | 'sun-umbrella' | 'rain-blanket' | 'rain-umbrella';
export const OPTIONS = {
  cast: ['bunny', 'bear'],
  weather: ['sun', 'rain'],
  prop: ['blanket', 'umbrella'],
} as const;
export const completeStory = (draft: TheaterDraft): draft is TheaterStory =>
  !!(draft.cast && draft.weather && draft.prop);
export const sameStory = (a: TheaterDraft, b: TheaterDraft): boolean =>
  a.cast === b.cast && a.weather === b.weather && a.prop === b.prop;
export const endingFor = (story: TheaterStory): Ending => `${story.weather}-${story.prop}`;
export const causalChanges = (a: TheaterStory, b: TheaterStory): number =>
  Number(a.weather !== b.weather) + Number(a.prop !== b.prop);
/** Once a comparison starts, keep the cast and change just one event against the first show. */
export function editStory<K extends TheaterField>(
  draft: TheaterDraft,
  field: K,
  value: TheaterStory[K],
  first?: TheaterStory,
): TheaterDraft {
  if (first) return field === 'cast' ? { ...draft } : { ...first, [field]: value };
  return { ...draft, [field]: value };
}
export function canFinish(compare: boolean, draft: TheaterDraft, shows: readonly TheaterStory[]): boolean {
  if (!completeStory(draft) || !shows.length || !sameStory(draft, shows[shows.length - 1])) return false;
  return !compare || (draft.cast === shows[0].cast && causalChanges(shows[0], draft) === 1);
}
export type TheaterAction =
  { kind: 'choose'; field: TheaterField; value: Cast | Weather | Prop } | { kind: 'show' | 'finish' };
/** A useful next action for optional help and the ghost finger, never a preferred creative answer. */
export function nextTheaterAction(
  compare: boolean,
  draft: TheaterDraft,
  shows: readonly TheaterStory[],
): TheaterAction {
  for (const field of ['cast', 'weather', 'prop'] as const)
    if (!draft[field]) return { kind: 'choose', field, value: OPTIONS[field][0] };
  if (canFinish(compare, draft, shows)) return { kind: 'finish' };
  if (compare && shows.length && sameStory(draft, shows[0]))
    return { kind: 'choose', field: 'weather', value: shows[0].weather === 'sun' ? 'rain' : 'sun' };
  return { kind: 'show' };
}

/* Level 14, Two Viewpoints: hear two friends' own words about one event, then choose an ending that keeps both wishes. */
export type ViewpointsEnding = 'stay-loud' | 'turn-off' | 'two-spots' | 'soft-spot';
export type ViewpointsRole = 'music' | 'quiet';
export type ViewpointsVerdict = 'ok' | 'unmet-quiet' | 'unmet-music';
export type Heard = Record<ViewpointsRole, boolean>;
export const VIEWPOINTS_ENDINGS: readonly ViewpointsEnding[] = [
  'stay-loud',
  'turn-off',
  'two-spots',
  'soft-spot',
];
export const VIEWPOINTS_NAME = 'Story Theater: Two Viewpoints, hear two friends and choose an ending';

export interface ViewpointsRound {
  musicFriend: Cast;
  quietFriend: Cast;
  order: ViewpointsEnding[];
}
/** Neither friend is always the loud one: the roles are seeded, and the ending cards are shuffled. */
export function viewpointsRound(rng: {
  chance(p: number): boolean;
  shuffle<T>(a: T[]): T[];
}): ViewpointsRound {
  const bunnyMusic = rng.chance(0.5);
  return {
    musicFriend: bunnyMusic ? 'bunny' : 'bear',
    quietFriend: bunnyMusic ? 'bear' : 'bunny',
    order: rng.shuffle([...VIEWPOINTS_ENDINGS]),
  };
}
export function evaluateViewpoints(ending: ViewpointsEnding): ViewpointsVerdict {
  return ending === 'stay-loud' ? 'unmet-quiet' : ending === 'turn-off' ? 'unmet-music' : 'ok';
}
export const canWatchViewpoints = (heard: Heard, draft: ViewpointsEnding | null): boolean =>
  heard.music && heard.quiet && draft !== null;
export const canFinishViewpoints = (
  heard: Heard,
  draft: ViewpointsEnding | null,
  watched: readonly ViewpointsEnding[],
): boolean =>
  canWatchViewpoints(heard, draft) && watched.includes(draft!) && evaluateViewpoints(draft!) === 'ok';
/** A first look at a one-sided ending is free exploration; looking at the same one again counts a miss. */
export function watchConsequence(ending: ViewpointsEnding, watchedBefore: readonly ViewpointsEnding[]) {
  const verdict = evaluateViewpoints(ending);
  const accepted = verdict === 'ok';
  return { verdict, accepted, miss: !accepted && watchedBefore.includes(ending) };
}
export type ViewpointsAction =
  | { kind: 'hear'; role: ViewpointsRole }
  | { kind: 'choose'; ending: ViewpointsEnding }
  | { kind: 'show' | 'finish' };
/** The next useful control for Help and the ghost finger; it never replaces an ending she chose that already works. */
export function nextViewpointsAction(
  heard: Heard,
  draft: ViewpointsEnding | null,
  watched: readonly ViewpointsEnding[],
): ViewpointsAction {
  if (!heard.music) return { kind: 'hear', role: 'music' };
  if (!heard.quiet) return { kind: 'hear', role: 'quiet' };
  if (canFinishViewpoints(heard, draft, watched)) return { kind: 'finish' };
  if (!draft || evaluateViewpoints(draft) !== 'ok') return { kind: 'choose', ending: 'two-spots' };
  return { kind: 'show' };
}

/* Level 17, Which comes first?: one event and one action, tapped into two numbered slots, watched in both orders. */
export const ARRANGE_NAME = 'Story Theater: Which comes first? Watch one event and one action in both orders';
export type ArrangePairId = 'rain' | 'wind' | 'sun';
export type ArrangeCard = 'event' | 'action';
export type ArrangeOrder = 'action-first' | 'event-first';
export const ARRANGE_PAIRS: readonly ArrangePairId[] = ['rain', 'wind', 'sun'];
export const ARRANGE_ORDERS: readonly ArrangeOrder[] = ['action-first', 'event-first'];
/** The spoken lines a pair names: a scene line per card, an ending per order and a comparison. */
export const arrangeLines = (pair: ArrangePairId) =>
  [
    `theater.arrange.scene.${pair}.event` as const,
    `theater.arrange.scene.${pair}.action` as const,
    `theater.arrange.end.${pair}.action-first` as const,
    `theater.arrange.end.${pair}.event-first` as const,
    `theater.arrange.compare.${pair}` as const,
  ] as const;

export interface ArrangeRound {
  cast: Cast;
  pair: ArrangePairId;
  /** The tray's order, left to right: the event card is not always on the left. */
  tray: [ArrangeCard, ArrangeCard];
}
export function arrangeRound(rng: { chance(p: number): boolean; pick<T>(a: readonly T[]): T }): ArrangeRound {
  const cast: Cast = rng.chance(0.5) ? 'bunny' : 'bear';
  const pair = rng.pick(ARRANGE_PAIRS);
  return { cast, pair, tray: rng.chance(0.5) ? ['event', 'action'] : ['action', 'event'] };
}

export type ArrangeSlots = readonly [ArrangeCard | null, ArrangeCard | null];
export const EMPTY_SLOTS: ArrangeSlots = [null, null];
/** Fills the first empty slot; a card already placed is not placed twice. */
export function place(slots: ArrangeSlots, card: ArrangeCard): ArrangeSlots {
  if (slots.includes(card)) return slots;
  return slots[0] === null ? [card, slots[1]] : slots[1] === null ? [slots[0], card] : slots;
}
export const unplace = (slots: ArrangeSlots, i: 0 | 1): ArrangeSlots =>
  i === 0 ? [null, slots[1]] : [slots[0], null];
export const swap = (slots: ArrangeSlots): ArrangeSlots =>
  slots[0] && slots[1] ? [slots[1], slots[0]] : slots;
export const orderOf = (slots: ArrangeSlots): ArrangeOrder | null =>
  slots[0] && slots[1] ? (slots[0] === 'action' ? 'action-first' : 'event-first') : null;
/** `watched` lists each order once, the most recent show last. */
export function watchOrder(watched: readonly ArrangeOrder[], order: ArrangeOrder): ArrangeOrder[] {
  return [...watched.filter((o) => o !== order), order];
}
/** Both orders watched, and she bows on the show she just saw. */
export const canFinishArrange = (slots: ArrangeSlots, watched: readonly ArrangeOrder[]): boolean =>
  watched.length === 2 && orderOf(slots) === watched[1];
export type ArrangeAction = { kind: 'place'; card: ArrangeCard } | { kind: 'watch' | 'swap' | 'finish' };
/** The next useful control for Help and the ghost finger; it never treats one order as the answer. */
export function nextArrangeAction(slots: ArrangeSlots, watched: readonly ArrangeOrder[]): ArrangeAction {
  const order = orderOf(slots);
  if (!order) return { kind: 'place', card: slots.includes('event') ? 'action' : 'event' };
  if (canFinishArrange(slots, watched)) return { kind: 'finish' };
  if (!watched.includes(order) || watched.length === 2) return { kind: 'watch' };
  return { kind: 'swap' };
}
