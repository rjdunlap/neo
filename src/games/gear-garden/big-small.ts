import { outputOf, propagate, type Board, type Driver } from './logic';

/**
 * Gear Garden level 5, Big and small (docs/definitions/gear-garden.md#level-5-big-and-small): the rules of one comparison.
 * A run is exactly one clockwise revolution of the handle (4 quarter turns), the same duration and easing for both pairs.
 * Turns are kept in quarter turns, so the two endpoints are the exact integers -2 (half a turn back) and -8 (two turns
 * back); animation samples the same straight line from 0 to them.
 */

/** One revolution of the handle, in quarter turns. */
export const REVOLUTION = 4;

/** Every gear's quarter turns at the end of a run: the handle's +4, the flower's −4 × input teeth / output teeth. */
export function runEnd(board: Board): number[] {
  return propagate(
    board,
    board.sockets.map(() => true),
    REVOLUTION,
  );
}

/** The flower's quarter turns at the end of a run (−2 with the small driver, −8 with the big one). */
export const flowerEnd = (board: Board) => runEnd(board)[outputOf(board)];

/** Every gear's quarter turns `f` (0–1, already eased) of the way through a run: the same clock for both gears. */
export const runAt = (board: Board, f: number) => runEnd(board).map((q) => q * f);

/** Complete passages of a gear's mark past its 12 o'clock start after `quarterTurns` (either way). */
export const passages = (quarterTurns: number) => Math.floor(Math.abs(quarterTurns) / REVOLUTION + 1e-9);

/** What a run's flower travel is called aloud: half a turn or two turns. */
export const travelLine = (flowerQuarterTurns: number) =>
  Math.abs(flowerQuarterTurns) < REVOLUTION ? 'gearsize.half' : 'gearsize.two';

/** The other pair. */
export const otherDriver = (d: Driver): Driver => (d === 'small' ? 'big' : 'small');

/**
 * The comparison's accounting. A pair is observed when a run on it reaches its end (a demonstration from Show me included);
 * a run cut short by switching, Start again or leaving counts nothing, and a replay adds nothing. Requested help counts one
 * hint per pair it was about, however often it is asked. Nothing is ever a miss.
 */
export class CompareTally {
  readonly misses = 0;
  private readonly seen = new Set<Driver>();
  private readonly helped = new Set<Driver>();

  /** A run on this pair reached its end. True the first time, so the scene can tell a first look from a replay. */
  ran(d: Driver): boolean {
    if (this.seen.has(d)) return false;
    this.seen.add(d);
    return true;
  }

  observed(d: Driver): boolean {
    return this.seen.has(d);
  }

  /** Both pairs have been watched all the way: Finish can show. */
  get ready(): boolean {
    return this.seen.size === 2;
  }

  /** Help about this pair (a highlighted card or a demonstrated run): counted once per pair. */
  asked(d: Driver) {
    this.helped.add(d);
  }

  get hints(): number {
    return this.helped.size;
  }

  /** Start again: both pairs unwatched again; hints already counted stay. */
  restart() {
    this.seen.clear();
  }
}

/** What helps next: open a pair, run the open one, switch to the unwatched one, or finish. */
export type CompareHelp =
  | { kind: 'open'; driver: Driver }
  | { kind: 'run'; driver: Driver }
  | { kind: 'switch'; driver: Driver }
  | { kind: 'finish' };

/** The next helpful move from here; the first unwatched pair in card order when nothing is open. */
export function compareHelp(
  open: Driver | null,
  tally: CompareTally,
  order: readonly Driver[] = ['small', 'big'],
): CompareHelp {
  if (!open) {
    const driver = order.find((d) => !tally.observed(d));
    return driver ? { kind: 'open', driver } : { kind: 'finish' };
  }
  if (!tally.observed(open)) return { kind: 'run', driver: open };
  const other = otherDriver(open);
  if (!tally.observed(other)) return { kind: 'switch', driver: other };
  return { kind: 'finish' };
}
