import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  AIMS,
  AUTHORED,
  MAX_AIM,
  MIN_AIM,
  bubbles,
  friendsOn,
  jammed,
  keepOrLoad,
  letGo,
  loadNext,
  makeBoard,
  parseBoard,
  shoot,
  useful,
  type Board,
  type Load,
} from './logic';

// Row 0 hangs from the beam, a column runs down each side and through the middle, and row 5 is full edge to edge: the
// board random play reached in the stone sampling (docs/definitions/bubble-cannon-stone-bubbles.md).
const fullRow5 = () =>
  parseBoard([
    'R B Y R B Y R',
    'G . . Bd . Y',
    'Y . . R . . B',
    'B . Gc . . R',
    'R . . Y . . G',
    'Y B R G Y B',
  ]);

describe('the beam lets go', () => {
  it('jams on the full-row-5 board: every aim drifts, no colour and no rainbow pops anything, and friends remain', () => {
    const b = fullRow5();
    expect(friendsOn(b)).toHaveLength(2);
    for (const a of AIMS) expect(shoot(b, 'rainbow', a).drifted, `aim ${a}`).toBe(true);
    for (const load of ['red', 'blue', 'yellow', 'green', 'rainbow'] as Load[])
      expect(AIMS.some((a) => useful(b, load, a))).toBe(false);
    // The cannon's own loading gives a rainbow that cannot help: without letting go, the board never ends.
    expect(loadNext(b, new Rng(1))).toBe('rainbow');
    expect(jammed(b)).toBe(true);
  });

  it('letting go brings every friend down and leaves the board empty', () => {
    const b = fullRow5();
    const out = letGo(b);
    expect(out.friends.map((f) => f.friend).sort()).toEqual(['cat', 'duck']);
    expect(out.friends.length + out.others.length).toBe(bubbles(b).length);
    expect(bubbles(out.board)).toHaveLength(0);
    expect(jammed(out.board)).toBe(false);
  });

  it('never fires on a board with a working shot, or with no friend left', () => {
    for (const level of [1, 2, 3, 4, 5]) expect(jammed(AUTHORED[level].board), `level ${level}`).toBe(false);
    // The same full row 5 with no friend: the board is already done, so nothing lets go.
    const b = fullRow5();
    for (const row of b.cells) for (const x of row) if (x) delete x.friend;
    expect(jammed(b)).toBe(false);
  });

  it('random play at levels 1-5 always finishes a board: every friend comes down, or the beam lets go', () => {
    const stuck: string[] = [];
    for (let seed = 1; seed <= 12; seed++)
      for (const level of [1, 2, 3, 4, 5]) {
        const rng = new Rng(seed * 31 + level);
        let b: Board = makeBoard(level, 0, rng).board;
        let load: Load = loadNext(b, rng);
        let waiting: Load = loadNext(b, rng);
        let shots = 0;
        while (friendsOn(b).length && !jammed(b) && shots < 120) {
          const angle = MIN_AIM + rng.next() * (MAX_AIM - MIN_AIM);
          b = shoot(b, load, angle).board;
          shots++;
          load = keepOrLoad(b, waiting, rng);
          waiting = loadNext(b, rng);
        }
        if (friendsOn(b).length && !jammed(b)) stuck.push(`level ${level} seed ${seed}`);
      }
    expect(stuck).toEqual([]);
  });
});
