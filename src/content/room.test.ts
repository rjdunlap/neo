import { describe, expect, it } from 'vitest';
import { clampSpot, FLOOR, starterRoom } from './room';
import { ROOM_ITEMS } from './world';

describe('treehouse save defaults', () => {
  it('starts with every furnishing, each on the floor and none on top of another', () => {
    const room = starterRoom();
    expect(room.items.map((i) => i.id)).toEqual([...ROOM_ITEMS]);
    for (const it of room.items) {
      expect(it.x).toBeGreaterThanOrEqual(FLOOR.left);
      expect(it.x).toBeLessThanOrEqual(FLOOR.right);
      expect(it.y).toBeGreaterThanOrEqual(FLOOR.top);
      expect(it.y).toBeLessThanOrEqual(FLOOR.bottom);
      expect(it.flip).toBe(false);
    }
    // Starting spots at least a tenth of the room apart, so every item can be picked up by itself.
    room.items.forEach((a, i) =>
      room.items
        .slice(i + 1)
        .forEach((b) =>
          expect(Math.hypot(a.x - b.x, (a.y - b.y) * 1.5), `${a.id} ${b.id}`).toBeGreaterThan(0.1),
        ),
    );
    expect(room.frame).toBeNull();
  });

  it('bounds restored coordinates to the floor', () => {
    expect(clampSpot(2, -1)).toEqual({ x: FLOOR.right, y: FLOOR.top });
    expect(clampSpot(NaN, NaN)).toEqual({ x: FLOOR.left, y: FLOOR.top });
    expect(clampSpot(0.4, 0.8)).toEqual({ x: 0.4, y: 0.8 });
  });
});
