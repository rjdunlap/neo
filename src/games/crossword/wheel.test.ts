import { describe, expect, it } from 'vitest';
import { ALPHABET, VOWELS, wheelRoute, wheelStart, wheelStep } from './wheel';

describe('couch letter wheel', () => {
  it('turns one letter and wraps', () => {
    expect(wheelStep('a', 'left')).toBe('z');
    expect(wheelStep('z', 'right')).toBe('a');
    expect(wheelStep('m', 'right')).toBe('n');
  });

  it('jumps to the previous or next vowel, wrapping', () => {
    expect(wheelStep('b', 'down')).toBe('e');
    expect(wheelStep('e', 'down')).toBe('i');
    expect(wheelStep('v', 'down')).toBe('a');
    expect(wheelStep('a', 'up')).toBe('u');
    expect(wheelStep('o', 'up')).toBe('i');
    for (const l of ALPHABET) expect(VOWELS).toContain(wheelStep(l, 'up'));
  });

  it('reaches every letter from every start in at most five presses', () => {
    let total = 0;
    for (const from of ALPHABET)
      for (const to of ALPHABET) {
        const route = wheelRoute(from, to);
        expect(route.length, `${from}→${to}`).toBeLessThanOrEqual(5);
        expect(route.reduce(wheelStep, from)).toBe(to);
        total += route.length;
      }
    expect(total / (26 * 26)).toBeLessThan(3);
  });

  it('opens on the square, then the last letter written, then A', () => {
    expect(wheelStart('q', 'r')).toBe('q');
    expect(wheelStart(undefined, 'r')).toBe('r');
    expect(wheelStart()).toBe('a');
  });
});
