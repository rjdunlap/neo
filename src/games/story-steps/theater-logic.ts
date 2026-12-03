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
    `arrange.scene.${pair}.event` as const,
    `arrange.scene.${pair}.action` as const,
    `arrange.end.${pair}.action-first` as const,
    `arrange.end.${pair}.event-first` as const,
    `arrange.compare.${pair}` as const,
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

/* Level 18, Neighbor Visits: hear a visiting neighbor's wish, then join it, offer another porch activity or kindly
   say not today, choose a farewell and watch the visit. Every response and farewell is a good, respectful story. */
export const NEIGHBOR_NAME =
  'Story Theater: Neighbor Visits, hear a friend and act out a visit or rain check';
export const VISIT_SCENARIOS = ['tea', 'garden', 'kite'] as const;
export const VISIT_VISITORS = ['duck', 'cat', 'dog'] as const;
export const VISIT_RESPONSES = ['join', 'alternate', 'decline'] as const;
export const VISIT_FAREWELLS = ['wave', 'note'] as const;
export type VisitScenarioId = (typeof VISIT_SCENARIOS)[number];
export type VisitVisitor = (typeof VISIT_VISITORS)[number];
export type VisitResponse = (typeof VISIT_RESPONSES)[number];
export type VisitFarewell = (typeof VISIT_FAREWELLS)[number];
export type VisitField = 'response' | 'farewell';
/** The short card label for each response in each scenario (the decline card is the same kind rain check). */
export const VISIT_RESPONSE_TEXT: Record<VisitScenarioId, Record<VisitResponse, string>> = {
  tea: { join: 'Share tea', alternate: 'Read a book', decline: 'Not today' },
  garden: { join: 'Water together', alternate: 'Draw chalk stars', decline: 'Not today' },
  kite: { join: 'Fly the kite', alternate: 'Watch clouds', decline: 'Not today' },
};
export const VISIT_FAREWELL_TEXT: Record<VisitFarewell, string> = {
  wave: 'Wave at the steps',
  note: 'Warm note',
};
/** The spoken lines a scenario names: its wish, a pick and a scene line for joining and for another activity. */
export const visitLines = (s: VisitScenarioId) =>
  [
    `visit.wish.${s}` as const,
    `visit.pick.join.${s}` as const,
    `visit.pick.alternate.${s}` as const,
    `visit.scene.join.${s}` as const,
    `visit.scene.alternate.${s}` as const,
  ] as const;

export interface VisitRound {
  host: Cast;
  visitor: VisitVisitor;
  scenario: VisitScenarioId;
  /** Display orders, shuffled so joining is not always first. */
  responses: VisitResponse[];
  farewells: VisitFarewell[];
}
/** The host is Bunny or Bear and the visitor a duck, cat or dog, so the two are never the same species. */
export function visitRound(rng: {
  chance(p: number): boolean;
  pick<T>(a: readonly T[]): T;
  shuffle<T>(a: T[]): T[];
}): VisitRound {
  return {
    host: rng.chance(0.5) ? 'bunny' : 'bear',
    visitor: rng.pick(VISIT_VISITORS),
    scenario: rng.pick(VISIT_SCENARIOS),
    responses: rng.shuffle([...VISIT_RESPONSES]),
    farewells: rng.shuffle([...VISIT_FAREWELLS]),
  };
}
export interface VisitDraft {
  response: VisitResponse | null;
  farewell: VisitFarewell | null;
}
export interface VisitShow {
  response: VisitResponse;
  farewell: VisitFarewell;
}
export const EMPTY_VISIT: VisitDraft = { response: null, farewell: null };
export const completeVisit = (heard: boolean, draft: VisitDraft): draft is VisitShow =>
  heard && draft.response !== null && draft.farewell !== null;
export const sameVisit = (a: VisitDraft, b: VisitDraft): boolean =>
  a.response === b.response && a.farewell === b.farewell;
export const canWatchVisit = completeVisit;
/** Any complete visit she has just watched can take a bow; comparing endings is optional. */
export const canFinishVisit = (heard: boolean, draft: VisitDraft, watched: readonly VisitShow[]): boolean =>
  completeVisit(heard, draft) && watched.length > 0 && sameVisit(draft, watched[watched.length - 1]);
export function editVisit<K extends VisitField>(
  draft: VisitDraft,
  field: K,
  value: VisitDraft[K],
): VisitDraft {
  return { ...draft, [field]: value };
}
export type VisitAction =
  | { kind: 'hear' | 'show' | 'finish' }
  | { kind: 'choose'; field: 'response'; value: VisitResponse }
  | { kind: 'choose'; field: 'farewell'; value: VisitFarewell };
/** The next useful control for Help and the ghost finger; it only fills an empty choice, never replaces one. */
export function nextVisitAction(
  heard: boolean,
  draft: VisitDraft,
  watched: readonly VisitShow[],
): VisitAction {
  if (!heard) return { kind: 'hear' };
  if (canFinishVisit(heard, draft, watched)) return { kind: 'finish' };
  if (!draft.response) return { kind: 'choose', field: 'response', value: 'join' };
  if (!draft.farewell) return { kind: 'choose', field: 'farewell', value: 'wave' };
  return { kind: 'show' };
}
