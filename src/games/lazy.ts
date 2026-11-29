import type { GameModule } from './types';

type Create = GameModule['create'];

/** The loader behind each lazy `create`, and what it resolved to once loaded. */
const loaders = new WeakMap<Create, { load: () => Promise<void>; real?: Create }>();

/**
 * A game whose gameplay is a chunk of its own (G3c): its `index.ts` keeps the metadata the island needs to list it (name,
 * icon, sticker, levels) and hands `create` to this, pointing at the file that holds the game itself. The contract stays
 * synchronous: `create` works once `loadGame(mod)` has resolved, and the island awaits that before building a round.
 * The gameplay file must not import the game's `index.ts`, or the chunk folds back into the boot bundle.
 */
export function lazyCreate(id: string, load: () => Promise<{ create: Create }>): Create {
  const create: Create = (ctx) => {
    const real = loaders.get(create)?.real;
    if (!real) throw new Error(`${id}'s gameplay is not loaded yet: await loadGame() before create()`);
    return real(ctx);
  };
  let pending: Promise<void> | undefined;
  const entry: { load: () => Promise<void>; real?: Create } = {
    load: () =>
      (pending ??= load().then(
        (m) => void (entry.real = m.create),
        // A failed fetch (offline before the chunk was cached) may be retried by the next tap.
        (err: unknown) => {
          pending = undefined;
          throw err;
        },
      )),
  };
  loaders.set(create, entry);
  return create;
}

/** Whether a game's `create` can run now: every eager game, and a lazy one whose gameplay has loaded. */
export const gameLoaded = (mod: Pick<GameModule, 'create'>): boolean => {
  const entry = loaders.get(mod.create);
  return !entry || !!entry.real;
};

/** Whether a game's gameplay is a chunk of its own. */
export const isLazyGame = (mod: Pick<GameModule, 'create'>): boolean => loaders.has(mod.create);

/** Loads a lazy game's gameplay (at once for an eager game); `create` works once it resolves. */
export const loadGame = async (mod: Pick<GameModule, 'create'>): Promise<void> => {
  await loaders.get(mod.create)?.load();
};

/** Loads every lazy game, for tests and tools that build rounds of the whole catalog. */
export const loadAllGames = async (mods: readonly Pick<GameModule, 'create'>[]): Promise<void> => {
  await Promise.all(mods.map(loadGame));
};
