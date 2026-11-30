import { describe, expect, it, vi } from 'vitest';
import type { Routes } from './App';
import { dailyOriginContext, goToOrigin, placeAtRoot } from './origin';

const routes = () =>
  ({
    land: vi.fn(),
    place: vi.fn(),
    journal: vi.fn(),
    library: vi.fn(),
    book: vi.fn(),
    explore: vi.fn(),
  }) as unknown as Routes &
    Record<'land' | 'place' | 'journal' | 'library' | 'book' | 'explore', ReturnType<typeof vi.fn>>;

describe('goToOrigin', () => {
  it('returns to the land, the home spot or the journal a game was opened from', () => {
    const fallback = vi.fn();
    const a = routes();
    goToOrigin(a, { land: 'lantern-lake' }, fallback);
    expect(a.land).toHaveBeenCalledWith('lantern-lake', undefined);
    const b = routes();
    goToOrigin(b, { place: 'grownup' }, fallback);
    expect(b.place).toHaveBeenCalledWith('grownup');
    const c = routes();
    goToOrigin(c, { journal: true }, fallback);
    expect(c.journal).toHaveBeenCalled();
    const d = routes();
    goToOrigin(d, { library: true }, fallback);
    expect(d.library).toHaveBeenCalled();
    expect(d.journal).not.toHaveBeenCalled();
    expect(fallback).not.toHaveBeenCalled();
  });

  it('returns to the book when it opened the game', () => {
    const go = routes();
    goToOrigin(go, { book: true }, vi.fn());
    expect(go.book).toHaveBeenCalledOnce();
  });

  it('returns to the page of a full land a game was opened from', () => {
    const a = routes();
    goToOrigin(a, { land: 'tinker-lab', page: 1 }, vi.fn());
    expect(a.land).toHaveBeenCalledWith('tinker-lab', 1);
  });

  it('returns to the Explore page a game was opened from (RW08)', () => {
    const fallback = vi.fn();
    const a = routes();
    goToOrigin(a, { explore: 'arcade', page: 2 }, fallback);
    expect(a.explore).toHaveBeenCalledWith('arcade', 2);
    // All games opened from Cozy Village's shop still knows it, so its Back goes back there.
    const shop = routes();
    goToOrigin(shop, { explore: 'arcade', page: 1, from: 'cozy-village' }, fallback);
    expect(shop.explore).toHaveBeenCalledWith('arcade', 1, undefined, 'cozy-village');
    const b = routes();
    goToOrigin(b, { explore: 'favorites', page: 0 }, fallback);
    expect(b.explore).toHaveBeenCalledWith('favorites', 0);
    expect(fallback).not.toHaveBeenCalled();
  });

  it('uses the fallback when there is no origin', () => {
    const fallback = vi.fn(),
      go = routes();
    goToOrigin(go, undefined, fallback);
    expect(fallback).toHaveBeenCalledOnce();
    expect(go.land).not.toHaveBeenCalled();
  });

  it("sends the root's home spot, where the mix lives, to Explore's entries (RW08 slice 2, U6b)", () => {
    const go = routes();
    placeAtRoot(go);
    expect(go.explore).toHaveBeenCalledWith();
    expect(go.place).not.toHaveBeenCalled();
  });
});

describe('dailyOriginContext (G1)', () => {
  it('preserves the launched day and layout mode across midnight rollover and rotation', () => {
    expect(
      dailyOriginContext(
        { daily: true, day: '2026-11-28', upright: true, onPhone: true },
        '2026-11-29',
        false,
        false,
      ),
    ).toEqual({ day: '2026-11-28', upright: true, onPhone: true });
  });

  it('falls back to live day and layout when a daily origin omits them or is absent', () => {
    expect(dailyOriginContext({ daily: true }, '2026-11-29', true, true)).toEqual({
      day: '2026-11-29',
      upright: true,
      onPhone: true,
    });
    expect(dailyOriginContext(undefined, '2026-11-29', false, false)).toEqual({
      day: '2026-11-29',
      upright: false,
      onPhone: false,
    });
  });
});
