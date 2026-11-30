import { describe, expect, it } from 'vitest';
import { LANDS } from './lands';
import { neighbours, RING, STOP_COLOR, stopName } from './paths';

describe('the paths between places', () => {
  it('puts Home and every land on the ring once', () => {
    expect(new Set(RING).size).toBe(RING.length);
    expect([...RING].sort()).toEqual(['home', ...LANDS.map((l) => l.id)].sort());
  });

  it('walks back the way it came', () => {
    for (const stop of RING) {
      const { left, right } = neighbours(stop);
      expect(neighbours(left).right).toBe(stop);
      expect(neighbours(right).left).toBe(stop);
    }
  });

  it('reaches every stop by walking one way', () => {
    const seen = new Set();
    let at = RING[0];
    for (let i = 0; i < RING.length; i++) {
      seen.add(at);
      at = neighbours(at).right;
    }
    expect(seen.size).toBe(RING.length);
    expect(at).toBe(RING[0]);
  });

  it('paints the two paths out of every place in different colours', () => {
    for (const stop of RING) {
      const { left, right } = neighbours(stop);
      expect(STOP_COLOR[left]).not.toBe(STOP_COLOR[right]);
      expect(STOP_COLOR[stop]).not.toBe(STOP_COLOR[right]);
    }
  });

  it('names Home and the lands', () => {
    expect(stopName('home')).toBe('Home');
    expect(stopName('cozy-village')).toBe('Cozy Village');
    expect(neighbours('home')).toEqual({ left: 'cozy-village', right: 'rainbow-meadow' });
  });
});
