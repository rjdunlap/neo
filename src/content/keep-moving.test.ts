import { describe, expect, it } from 'vitest';
import { keepMoving, type KeepMovingCase } from './keep-moving';

const ready: KeepMovingCase = {
  on: true,
  cards: true,
  homeMix: true,
  paused: false,
  handled: false,
  pendingKeep: false,
  discoverable: true,
  hidden: false,
  next: 1,
  introduced: false,
};

describe('keepMoving (D6)', () => {
  it.each<[string, Partial<KeepMovingCase>]>([
    ['the switch is off', { on: false }],
    ['how-to cards are off', { cards: false }],
    ['not a home-spot mix (or Play all)', { homeMix: false }],
    ['Pause was pressed in this mix', { paused: true }],
    ['the result had a press, or its speech was cut', { handled: true }],
    ['a Keep is waiting', { pendingKeep: true }],
    ['the result is not discoverable now', { discoverable: false }],
    ['the page is hidden', { hidden: true }],
    ['the last stop is done (All done)', { next: null }],
  ])('waits when %s', (_, change) => {
    expect(keepMoving({ ...ready, ...change })).toBe('wait');
    expect(keepMoving({ ...ready, introduced: true, ...change })).toBe('wait');
  });
  it('opens the next card when the next stop has not been introduced', () => {
    expect(keepMoving(ready)).toBe('card');
  });
  it('goes straight into an introduced next stop', () => {
    expect(keepMoving({ ...ready, introduced: true })).toBe('go');
    expect(keepMoving({ ...ready, next: 0, introduced: true })).toBe('go');
  });
});
