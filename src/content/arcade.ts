import type { PathStop } from './paths';
import type { GameModule } from '../games/types';
import { playsByTouch } from '../games/registry';
import type { Band } from '../progress/bands';
import type { GameStats } from '../progress/save';
import { ageOf, allGames, favoriteGames } from './explore';
import type { Land } from './lands';
import type { LineId } from './voice-script';
import { SUBJECTS, type RegionId } from './world';

/**
 * The Arcade's lists (docs/rework/ARCADE.md): every game in one grid, filtered by a topic, with tags derived from the
 * registry. Built fresh each time from the games and lands, never from a copied list. Nothing here gates: the other ages'
 * games are listed after hers and only tagged as such.
 */

/**
 * What the Topics sheet offers: her own age's games (For me, the default), every game, the ones she has played (last
 * played first), her hearted favourites (newest first; Explore's Favorites moved here when Home became a yard), a name
 * search (Find, for the reading bands only: docs/definitions/find-a-game.md, D9b), or one subject.
 */
/**
 * Where All games was opened from, so its Back goes back there ("Next door", 2026-11-30): Home's arcade cabinet, a
 * place (Cozy Village's shop) or Today's six. Without one, Back goes to Explore's entries.
 */
export type ArcadeFrom = PathStop | 'daily';

export type ArcadeFilter = 'mine' | 'all' | 'played' | 'hearts' | 'find' | RegionId;

/** The bands whose players read, and so the only ones offered Find: navigation never requires reading. */
export const findsByName = (band: Band) => band === 'school' || band === 'grownup';

/** The longest query Find matches (the field's `maxlength`). */
export const FIND_MAX = 30;

/** The filter the Arcade opens on: a first visit, a different player, or a remembered filter no longer offered. */
export const DEFAULT_FILTER: ArcadeFilter = 'mine';

/** A subject's one-word tag, from its spoken line (`subject.music` → Music). */
const TOPIC_WORDS: Record<string, string> = {
  senses: 'Senses',
  music: 'Music',
  art: 'Art',
  animals: 'Animals',
  numbers: 'Numbers',
  everyday: 'Everyday',
  shapes: 'Shapes',
  puzzles: 'Puzzles',
  stories: 'Stories',
  science: 'Science',
};

export function topicWord(region: RegionId): string {
  const s = SUBJECTS.find((x) => x.id === region);
  return s ? (TOPIC_WORDS[s.line.slice('subject.'.length)] ?? s.name) : region;
}

/**
 * The filters in the order the Topics sheet shows them: For me, All, Played before, Favourites, Find (school and grownup
 * only), then each subject that has a game.
 */
export function arcadeFilters(games: readonly GameModule[], band: Band): ArcadeFilter[] {
  return [
    'mine',
    'all',
    'played',
    'hearts',
    ...(findsByName(band) ? (['find'] as const) : []),
    ...SUBJECTS.filter((s) => games.some((g) => g.region === s.id)).map((s) => s.id),
  ];
}

export const isArcadeFilter = (v: unknown, games: readonly GameModule[], band: Band): v is ArcadeFilter =>
  arcadeFilters(games, band).includes(v as ArcadeFilter);

/** A filter's name on its tile and on the Topics button. */
export function filterName(f: ArcadeFilter): string {
  return f === 'mine'
    ? 'For me'
    : f === 'all'
      ? 'All games'
      : f === 'played'
        ? 'Played before'
        : f === 'hearts'
          ? 'Favourites'
          : f === 'find'
            ? 'Find'
            : topicWord(f);
}

/** What a filter's tile says when it is chosen. */
export function filterLine(f: ArcadeFilter): LineId {
  return f === 'mine'
    ? 'arcade.mine'
    : f === 'all'
      ? 'explore.all'
      : f === 'played'
        ? 'arcade.played'
        : f === 'hearts'
          ? 'explore.favorites'
          : f === 'find'
            ? 'find.open'
            : SUBJECTS.find((s) => s.id === f)!.line;
}

/** When she last finished a round of a game, or 0. */
export function lastPlayed(stats: GameStats | undefined): number {
  return stats?.history.reduce((t, r) => Math.max(t, r.at), 0) ?? 0;
}

/**
 * The games a filter shows, in order. For me: only her own age's games (`ageOf` is `'hers'`), land by land. All games and
 * a subject: hers (and younger ones) land by land, then the other ages'. Played before: every game with a finished round,
 * the most recent first.
 */
export function arcadeList(
  filter: ArcadeFilter,
  band: Band,
  games: readonly GameModule[],
  lands: readonly Land[],
  stats: Readonly<Record<string, GameStats | undefined>>,
  /** Her hearted game IDs, newest last (`store.favorites`), for Favourites. */
  hearts: readonly string[] = [],
  /** What she typed, for Find. */
  query = '',
): GameModule[] {
  if (filter === 'find') return findGames(query, band, games, lands);
  if (filter === 'mine') return allGames(band, games, lands).filter((g) => ageOf(g, band) === 'hers');
  const ordered = [...allGames(band, games, lands), ...allGames(band, games, lands, true)];
  if (filter === 'played') {
    return ordered
      .map((g) => ({ g, at: lastPlayed(stats[g.id]) }))
      .filter((x) => x.at > 0)
      .sort((a, b) => b.at - a.at)
      .map((x) => x.g);
  }
  if (filter === 'hearts') return favoriteGames(hearts, games);
  return filter === 'all' ? ordered : ordered.filter((g) => g.region === filter);
}

/**
 * A name for matching: lower case, accents removed, `&` read as `and`, every other run of non-letters and non-digits one
 * space, trimmed.
 */
export function normalName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Find (D9b): the games whose displayed name (`mod.name`, the card's own title) has, for every word of the query, a word
 * starting with it, in any order. A name that is the whole query comes first, then names starting with it, then the other
 * matches; inside each group, All games' order (hers and younger land by land, then the other ages). Nothing is hidden by
 * band. An empty query is All games.
 */
export function findGames(
  query: string,
  band: Band,
  games: readonly GameModule[],
  lands: readonly Land[],
): GameModule[] {
  const ordered = [...allGames(band, games, lands), ...allGames(band, games, lands, true)];
  const q = normalName(query.slice(0, FIND_MAX));
  if (!q) return ordered;
  const words = q.split(' ');
  const rank = (name: string) => (name === q ? 0 : name.startsWith(q) ? 1 : 2);
  return ordered
    .map((g, i) => ({ g, i, name: normalName(g.name) }))
    .filter(({ name }) => {
      const own = name.split(' ');
      return words.every((w) => own.some((n) => n.startsWith(w)));
    })
    .sort((a, b) => rank(a.name) - rank(b.name) || a.i - b.i)
    .map((x) => x.g);
}

/** A card's tags: its subject, who it is for when that is not her, and Pads for a game played only with a controller. */
export function tagsFor(mod: GameModule, band: Band): string[] {
  const tags = [topicWord(mod.region)];
  const age = ageOf(mod, band);
  if (age === 'bigger') tags.push('Bigger kids');
  else if (age === 'little') tags.push('Little ones');
  if (!playsByTouch(mod)) tags.push('Pads');
  return tags;
}

/** The cards on one page of a list, and how many pages it takes (at least one: an empty page says so). */
export const arcadePages = (n: number, perPage: number) => Math.max(1, Math.ceil(n / perPage));
/** The page count under the grid ("2 of 6"), or null when the list fits on one page. */
export function pageLabel(page: number, n: number, perPage: number): string | null {
  const pages = arcadePages(n, perPage);
  return pages > 1 ? `${clampArcadePage(page, n, perPage) + 1} of ${pages}` : null;
}
export const clampArcadePage = (page: number, n: number, perPage: number) =>
  Math.min(Math.max(0, Math.floor(page) || 0), arcadePages(n, perPage) - 1);
export function arcadePage<T>(items: readonly T[], page: number, perPage: number): T[] {
  const p = clampArcadePage(page, items.length, perPage);
  return items.slice(p * perPage, (p + 1) * perPage);
}

/**
 * Where she was in the Arcade this visit: the filter, the spotlit game and what she typed into Find, kept so Back from a
 * game lands where she was. Never saved; a player change forgets it, so one person's search never reaches another.
 */
export interface ArcadeMemory {
  filter: ArcadeFilter;
  spotlight: string | null;
  query: string;
}

export const arcadeMemory: ArcadeMemory = { filter: DEFAULT_FILTER, spotlight: null, query: '' };

export function forgetArcade() {
  arcadeMemory.filter = DEFAULT_FILTER;
  arcadeMemory.spotlight = null;
  arcadeMemory.query = '';
}
