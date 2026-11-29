import { afterEach, describe, expect, it, vi } from 'vitest';
import { countGame } from './analytics';

const g = globalThis as { goatcounter?: unknown };

describe('countGame', () => {
  afterEach(() => delete g.goatcounter);

  it('sends only the game, level, band and event', () => {
    const count = vi.fn();
    g.goatcounter = { count };
    countGame('duck-pond', 3, 'toddler', 'finish');
    expect(count).toHaveBeenCalledWith({ path: 'duck-pond/L3/finish', title: 'toddler', event: true });
  });

  it('does nothing when GoatCounter is not loaded, or throws', () => {
    expect(() => countGame('duck-pond', 1, 'lap', 'start')).not.toThrow();
    g.goatcounter = {
      count: () => {
        throw new Error('offline');
      },
    };
    expect(() => countGame('duck-pond', 1, 'lap', 'quit')).not.toThrow();
  });
});
