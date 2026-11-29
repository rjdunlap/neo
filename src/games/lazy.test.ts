import { describe, expect, it } from 'vitest';
import { COUCH_INFO } from '../couch/catalog';
import { couchGames, loadCouchGames } from '../couch/load';
import { FIRST_COURSE } from '../couch/courses';
import { gameLoaded, isLazyGame, lazyCreate, loadAllGames, loadGame } from './lazy';
import { GAMES, gameById } from './registry';
import type { Game, GameContext } from './types';

const fakeGame = { start() {}, update() {}, resize() {}, destroy() {} } as unknown as Game;
const ctx = {} as GameContext;

describe('lazy game gameplay (G3c)', () => {
  it('refuses to build a round before its gameplay loads, then builds it with the loaded create', async () => {
    let loads = 0;
    const create = lazyCreate('test-game', () => {
      loads++;
      return Promise.resolve({ create: () => fakeGame });
    });
    const mod = { create };
    expect(isLazyGame(mod)).toBe(true);
    expect(gameLoaded(mod)).toBe(false);
    expect(() => create(ctx)).toThrow(/test-game.*not loaded/);
    await Promise.all([loadGame(mod), loadGame(mod)]);
    expect(loads).toBe(1);
    expect(gameLoaded(mod)).toBe(true);
    expect(create(ctx)).toBe(fakeGame);
  });

  it('lets a failed load be tried again, as a tap after coming back online would', async () => {
    let fail = true;
    const create = lazyCreate('flaky-game', () =>
      fail ? Promise.reject(new Error('offline')) : Promise.resolve({ create: () => fakeGame }),
    );
    await expect(loadGame({ create })).rejects.toThrow('offline');
    expect(gameLoaded({ create })).toBe(false);
    fail = false;
    await loadGame({ create });
    expect(create(ctx)).toBe(fakeGame);
  });

  it('treats every eager game as loaded, so its route opens at once', async () => {
    const eager = { create: () => fakeGame };
    expect(isLazyGame(eager)).toBe(false);
    expect(gameLoaded(eager)).toBe(true);
    await loadGame(eager);
  });

  it('pilots Silly Scene and Story Steps as lazy games, and loads every lazy game', async () => {
    const lazy = GAMES.filter(isLazyGame).map((g) => g.id);
    expect(lazy).toEqual(expect.arrayContaining(['silly-scene', 'story-steps']));
    // The G3c sweep left only the games another branch had open; a new game is scaffolded lazy, so this list only shrinks.
    expect(
      GAMES.filter((g) => !isLazyGame(g))
        .map((g) => g.id)
        .sort(),
    ).toEqual(['puzzle-pals', 'seed-travelers']);
    await loadAllGames(GAMES);
    expect(GAMES.every(gameLoaded)).toBe(true);
    expect(typeof gameById('story-steps')!.create).toBe('function');
  });

  it('has couch play load every couch game before its scene opens, since it builds rounds without waiting', async () => {
    const couch = couchGames();
    expect(couch.length).toBe(new Set([...Object.keys(COUCH_INFO), ...Object.keys(FIRST_COURSE)]).size);
    await loadCouchGames();
    expect(couch.every(gameLoaded)).toBe(true);
  });

  it('keeps each gameplay file from importing its own listing, which would fold the chunk back into boot', () => {
    const gameplay = import.meta.glob<string>(['./*/game.ts', './*/common.ts'], {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    expect(Object.keys(gameplay).length).toBeGreaterThan(100);
    for (const [path, source] of Object.entries(gameplay))
      expect(source, path).not.toMatch(/from '\.(\/index)?(\.ts)?'/);
    // And each listing imports gameplay only lazily.
    const listings = import.meta.glob<string>('./*/index.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    for (const [path, source] of Object.entries(listings))
      expect(source, path).not.toMatch(/^import (?!type)[^;]*from '\.\/game'/m);
  });
});
