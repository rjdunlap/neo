/**
 * Circuit Garden's lantern workshop (levels 4–6, docs/definitions/circuit-garden-lantern-workshop.md). Level 5, *Build for
 * either friend*: four supply-side sockets in two branches between the battery's `P` and the lamp's `L` (top branch
 * through `T`, bottom branch through `B`), with the return wire `R`–`N` always drawn. She places switch A, switch B and
 * two plain wires so the lantern lights when A, or B, or both are closed, and stays off with both open. Every socket sits
 * on the supply side, so no placement or switch state can join `P` to `N` without the lamp. The same Boolean connection
 * model as levels 1–3 (`litWith`); no current, brightness or household wiring.
 */
import { litWith, type Edge } from './logic';

export type WsSlot = 'topLeft' | 'topRight' | 'botLeft' | 'botRight';
/** The kit's pieces. The two wires are separate things to carry, but the same kind to the rules. */
export type WsPiece = 'A' | 'B' | 'W1' | 'W2';
export type WsKind = 'A' | 'B' | 'wire';
export type Branch = 'top' | 'bot';

export const WS_SLOTS: readonly WsSlot[] = ['topLeft', 'topRight', 'botLeft', 'botRight'];
export const WS_PIECES: readonly WsPiece[] = ['A', 'B', 'W1', 'W2'];
export const WS_EDGES: Record<WsSlot, Edge> = {
  topLeft: ['P', 'T'],
  topRight: ['T', 'L'],
  botLeft: ['P', 'B'],
  botRight: ['B', 'L'],
};
export const RETURN: Edge = ['R', 'N'];
export const branchOf = (slot: WsSlot): Branch => (slot.startsWith('top') ? 'top' : 'bot');
export const BRANCH_SLOTS: Record<Branch, readonly [WsSlot, WsSlot]> = {
  top: ['topLeft', 'topRight'],
  bot: ['botLeft', 'botRight'],
};
export const kindOf = (piece: WsPiece): WsKind => (piece === 'A' || piece === 'B' ? piece : 'wire');

/** Which piece sits in each socket (null: empty). */
export type Placement = Record<WsSlot, WsPiece | null>;
export const emptyPlacement = (): Placement => ({
  topLeft: null,
  topRight: null,
  botLeft: null,
  botRight: null,
});

/** `[A closed, B closed]`. */
export type SwitchState = readonly [boolean, boolean];
/** The four tests, always in this order: both open, A alone, B alone, both closed. */
export const STATES: readonly SwitchState[] = [
  [false, false],
  [true, false],
  [false, true],
  [true, true],
];
/** The brief: dark with both open, lit for either friend's switch, lit with both. */
export const TARGET: readonly boolean[] = [false, true, true, true];

/** The conducting edges: wires always, a switch when it is closed, and the fixed return wire. */
export function wsEdges(p: Placement, [a, b]: SwitchState): Edge[] {
  const edges: Edge[] = [RETURN];
  for (const slot of WS_SLOTS) {
    const piece = p[slot];
    if (!piece) continue;
    const kind = kindOf(piece);
    if (kind === 'wire' || (kind === 'A' && a) || (kind === 'B' && b)) edges.push(WS_EDGES[slot]);
  }
  return edges;
}

export const wsLit = (p: Placement, s: SwitchState) => litWith(wsEdges(p, s));
/** The lantern in each of the four tests. */
export const rowsOf = (p: Placement) => STATES.map((s) => wsLit(p, s));
export const solved = (p: Placement) => rowsOf(p).every((on, i) => on === TARGET[i]);

export const slotOf = (p: Placement, piece: WsPiece): WsSlot | null =>
  WS_SLOTS.find((s) => p[s] === piece) ?? null;
const slotOfKind = (p: Placement, kind: WsKind): WsSlot | null =>
  WS_SLOTS.find((s) => p[s] && kindOf(p[s]!) === kind) ?? null;

/**
 * Why the first failing test fails, spoken and pulsed on the board:
 * - `always-on`: both switches open and the lantern still lights, because one branch is two plain wires (`at`: that branch);
 * - `missing`: one switch closed, but that switch is not on the board (`at`: null);
 * - `series`: one switch closed, but the other, open switch sits on the same branch and stops the path (`at`: its socket);
 * - `gap`: one switch closed, but its branch has an empty socket (`at`: that socket).
 */
export type WsFault =
  | { kind: 'always-on'; at: Branch }
  | { kind: 'missing'; at: null }
  | { kind: 'series'; at: WsSlot }
  | { kind: 'gap'; at: WsSlot };

export type WsCheck = { right: true } | { right: false; row: number; fault: WsFault };

/** A deliberate Check: every row in `STATES` order; the first that differs from `TARGET` is the one shown. */
export function checkWorkshop(p: Placement): WsCheck {
  const rows = rowsOf(p);
  const row = rows.findIndex((on, i) => on !== TARGET[i]);
  if (row < 0) return { right: true };
  return { right: false, row, fault: faultAt(p, row) };
}

function faultAt(p: Placement, row: number): WsFault {
  if (row === 0) {
    // Both open and lit: a branch of two plain wires.
    const at = (['top', 'bot'] as const).find((b) =>
      BRANCH_SLOTS[b].every((s) => p[s] && kindOf(p[s]!) === 'wire'),
    );
    return { kind: 'always-on', at: at ?? 'top' };
  }
  // A dark row with one switch closed (row 3 is never the first failure: closing more never breaks a path).
  const [a] = STATES[row];
  const need: WsKind = a ? 'A' : 'B',
    other: WsKind = a ? 'B' : 'A';
  const at = slotOfKind(p, need);
  if (!at) return { kind: 'missing', at: null };
  const mates = BRANCH_SLOTS[branchOf(at)];
  const blocker = mates.find((s) => s !== at && p[s] && kindOf(p[s]!) === other);
  if (blocker) return { kind: 'series', at: blocker };
  const gap = mates.find((s) => !p[s]);
  return { kind: 'gap', at: gap ?? at };
}

/** Every placement of the three kinds (two wires alike) into the four sockets, empties allowed. */
export function allKindPlacements(): Record<WsSlot, WsKind | null>[] {
  const out: Record<WsSlot, WsKind | null>[] = [];
  const fill = (i: number, left: { A: number; B: number; wire: number }, cur: (WsKind | null)[]) => {
    if (i === WS_SLOTS.length) {
      out.push(Object.fromEntries(WS_SLOTS.map((s, k) => [s, cur[k]])) as Record<WsSlot, WsKind | null>);
      return;
    }
    fill(i + 1, left, [...cur, null]);
    for (const k of ['A', 'B', 'wire'] as const)
      if (left[k] > 0) fill(i + 1, { ...left, [k]: left[k] - 1 }, [...cur, k]);
  };
  fill(0, { A: 1, B: 1, wire: 2 }, []);
  return out;
}

/** The kind placements that pass all four tests: A with a wire on one branch, B with a wire on the other (eight). */
export const VALID: readonly Record<WsSlot, WsKind>[] = (() => {
  const out: Record<WsSlot, WsKind>[] = [];
  for (const aBranch of ['top', 'bot'] as const)
    for (const aFirst of [true, false])
      for (const bFirst of [true, false]) {
        const bBranch = aBranch === 'top' ? 'bot' : 'top';
        const v = {} as Record<WsSlot, WsKind>;
        const [a0, a1] = BRANCH_SLOTS[aBranch],
          [b0, b1] = BRANCH_SLOTS[bBranch];
        v[aFirst ? a0 : a1] = 'A';
        v[aFirst ? a1 : a0] = 'wire';
        v[bFirst ? b0 : b1] = 'B';
        v[bFirst ? b1 : b0] = 'wire';
        out.push(Object.fromEntries(WS_SLOTS.map((s) => [s, v[s]])) as Record<WsSlot, WsKind>);
      }
  return out;
})();

/** Sockets whose kind differs from a valid arrangement: how far the board is from it. */
const mismatch = (p: Placement, v: Record<WsSlot, WsKind>) =>
  WS_SLOTS.filter((s) => !p[s] || kindOf(p[s]!) !== v[s]);

/** The valid arrangement closest to the board (fewest sockets to change; the first such in `VALID` on a tie). */
export function closestValid(p: Placement): Record<WsSlot, WsKind> {
  let best = VALID[0],
    bestD = Infinity;
  for (const v of VALID) {
    const d = mismatch(p, v).length;
    if (d < bestD) {
      best = v;
      bestD = d;
    }
  }
  return best;
}

export const editsLeft = (p: Placement) => mismatch(p, closestValid(p)).length;

/** One edit: carry `piece` to `to` (an occupied socket swaps its piece back to where `piece` came from). */
export interface WsEdit {
  piece: WsPiece;
  to: WsSlot;
}

/**
 * Help's next step toward the closest valid arrangement: the first socket (in `WS_SLOTS` order) that holds the wrong kind
 * or nothing, and a piece of the kind it needs: one in the tray if any, else one misplaced on the board. Never moves a piece
 * that already fits, and each edit leaves fewer sockets to change. Null when the board already passes.
 */
export function nextWorkshopEdit(p: Placement): WsEdit | null {
  const v = closestValid(p);
  const wrong = mismatch(p, v);
  if (!wrong.length) return null;
  const to = wrong[0];
  const want = v[to];
  const candidates = WS_PIECES.filter((piece) => kindOf(piece) === want);
  const inTray = candidates.find((piece) => !slotOf(p, piece));
  const misplaced = candidates.find((piece) => {
    const at = slotOf(p, piece);
    return at !== null && wrong.includes(at);
  });
  return { piece: (inTray ?? misplaced)!, to };
}

/** The board after carrying `piece` to `to` (null: back to the tray). An occupant of `to` swaps to where `piece` was. */
export function movePiece(p: Placement, piece: WsPiece, to: WsSlot | null): Placement {
  const next = { ...p };
  const from = slotOf(p, piece);
  if (from === to) return next;
  if (from) next[from] = null;
  if (to) {
    const occupant = p[to];
    if (occupant && from) next[from] = occupant;
    next[to] = piece;
  }
  return next;
}

/** Help's stable identity: the edit that leaves `n` sockets to change counts once, however she gets back to it. */
export type WsHelpId = `edit-${number}`;
export const helpIdFor = (p: Placement): WsHelpId => `edit-${editsLeft(p)}`;

/** What a capable player does next: the next edit toward a working board, then Check, then Done. */
export type WsMove = { edit: WsEdit } | { check: true } | { done: true };

export function nextWorkshopMove(p: Placement, checked: boolean): WsMove {
  if (checked) return { done: true };
  const edit = nextWorkshopEdit(p);
  return edit ? { edit } : { check: true };
}
