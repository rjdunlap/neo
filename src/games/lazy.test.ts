import { describe, expect, it } from 'vitest';
import { COUCH_INFO } from '../couch/catalog';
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
    await loadAllGames(GAMES);
    expect(GAMES.every(gameLoaded)).toBe(true);
    expect(typeof gameById('story-steps')!.create).toBe('function');
  });

  it('keeps every couch game eager, since couch play builds its rounds without waiting for a chunk', () => {
    const couch = new Set([...Object.keys(COUCH_INFO), ...Object.keys(FIRST_COURSE)]);
    const lazyCouch = GAMES.filter((g) => couch.has(g.id) && isLazyGame(g)).map((g) => g.id);
    expect(lazyCouch).toEqual([]);
  });
});
