import { describe, expect, it } from 'vitest';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { circuitGarden } from './index';
import { bypass, GLOW_AFTER, HelpTally, LEVELS, levelName, planFor } from './logic';
import {
  allKindPlacements,
  checkWorkshop,
  editsLeft,
  emptyPlacement,
  helpIdFor,
  kindOf,
  movePiece,
  nextWorkshopEdit,
  nextWorkshopMove,
  rowsOf,
  solved,
  STATES,
  TARGET,
  VALID,
  WS_PIECES,
  WS_SLOTS,
  wsEdges,
  type Placement,
  type WsKind,
  type WsSlot,
} from './workshop';

/** A board from kinds, the two wires becoming W1 then W2. */
function board(kinds: Partial<Record<WsSlot, WsKind>>): Placement {
  const p = emptyPlacement();
  let wire = 0;
  for (const s of WS_SLOTS) {
    const k = kinds[s];
    if (k) p[s] = k === 'wire' ? (wire++ === 0 ? 'W1' : 'W2') : k;
  }
  return p;
}
const kindsOf = (p: Placement) =>
  Object.fromEntries(WS_SLOTS.map((s) => [s, p[s] ? kindOf(p[s]!) : null])) as Record<WsSlot, WsKind | null>;

describe('level 5, Build for either friend: the board', () => {
  const all = allKindPlacements();

  it('enumerates every arrangement of A, B and two alike wires, empties allowed', () => {
    // Choose sockets for A (5 ways incl. tray), then B, then the wires; distinct arrangements only.
    const keys = new Set(all.map((p) => JSON.stringify(p)));
    expect(keys.size).toBe(all.length);
    expect(all.length).toBe(115); // 11 + 28 + 28 + 48 by how many of A and B are placed
  });

  it('never joins the battery to itself without the lamp, in any arrangement and switch state', () => {
    for (const kinds of all)
      for (const s of STATES) expect(bypass(wsEdges(board(kinds as never), s))).toBe(false);
  });

  it('exactly the eight parallel routings pass all four tests', () => {
    const passing = all.filter((k) => solved(board(k as never)));
    expect(passing.length).toBe(8);
    expect(new Set(passing.map((p) => JSON.stringify(p)))).toEqual(
      new Set(VALID.map((v) => JSON.stringify(v))),
    );
    for (const v of VALID) {
      expect(rowsOf(board(v))).toEqual(TARGET);
      // Each passing board: A with a wire on one branch, B with a wire on the other.
      const top = [v.topLeft, v.topRight].sort().join(),
        bot = [v.botLeft, v.botRight].sort().join();
      expect([top, bot].sort()).toEqual(['A,wire', 'B,wire']);
    }
  });

  it('either wire may sit in either socket: W1/W2 identity never matters', () => {
    const a = board({ topLeft: 'A', topRight: 'wire', botLeft: 'B', botRight: 'wire' });
    const swapped = { ...a, topRight: 'W2', botRight: 'W1' } as Placement;
    expect(solved(a) && solved(swapped)).toBe(true);
  });
});

describe('level 5: a Check names the first failing test', () => {
  it('series (A and B on one branch, one wire) fails first at A alone, stopped at switch B', () => {
    const r = checkWorkshop(board({ topLeft: 'A', topRight: 'B', botLeft: 'wire' }));
    expect(r).toEqual({ right: false, row: 1, fault: { kind: 'series', at: 'topRight' } });
    const rb = checkWorkshop(board({ botLeft: 'B', botRight: 'A', topLeft: 'wire', topRight: 'wire' }));
    // Both wires on the other branch: lit with both open, so always-on comes first.
    expect(rb).toEqual({ right: false, row: 0, fault: { kind: 'always-on', at: 'top' } });
  });

  it('series with B first fails at A alone, stopped at B in the left socket', () => {
    const r = checkWorkshop(board({ botLeft: 'B', botRight: 'A' }));
    expect(r).toEqual({ right: false, row: 1, fault: { kind: 'series', at: 'botLeft' } });
  });

  it('two plain wires on one branch keep the lantern on with both switches open', () => {
    const r = checkWorkshop(board({ botLeft: 'wire', botRight: 'wire', topLeft: 'A', topRight: 'B' }));
    expect(r).toEqual({ right: false, row: 0, fault: { kind: 'always-on', at: 'bot' } });
  });

  it('a missing switch fails at its own test; a gap on its branch is named by socket', () => {
    expect(checkWorkshop(emptyPlacement())).toEqual({
      right: false,
      row: 1,
      fault: { kind: 'missing', at: null },
    });
    expect(checkWorkshop(board({ topLeft: 'A', topRight: 'wire' }))).toEqual({
      right: false,
      row: 2,
      fault: { kind: 'missing', at: null },
    });
    expect(checkWorkshop(board({ topLeft: 'A', topRight: 'wire', botRight: 'B' }))).toEqual({
      right: false,
      row: 2,
      fault: { kind: 'gap', at: 'botLeft' },
    });
    expect(checkWorkshop(board({ topRight: 'A' }))).toEqual({
      right: false,
      row: 1,
      fault: { kind: 'gap', at: 'topLeft' },
    });
  });

  it('every failing arrangement fails at a row whose lamp differs from the brief, never first at both closed', () => {
    for (const kinds of allKindPlacements()) {
      const p = board(kinds as never);
      const r = checkWorkshop(p);
      if (r.right) continue;
      expect(rowsOf(p)[r.row]).not.toBe(TARGET[r.row]);
      expect(rowsOf(p).slice(0, r.row)).toEqual(TARGET.slice(0, r.row));
      expect(r.row).toBeLessThan(3);
      if (r.fault.kind === 'always-on') expect(r.row).toBe(0);
      if (r.fault.at && r.fault.kind !== 'always-on') {
        const piece = p[r.fault.at];
        if (r.fault.kind === 'gap')
          expect(piece === null || kindOf(piece) === (r.row === 1 ? 'A' : 'B')).toBe(true);
        if (r.fault.kind === 'series') expect(kindOf(piece!)).toBe(r.row === 1 ? 'B' : 'A');
      }
    }
  });
});

describe('level 5: help', () => {
  it('each edit leaves fewer sockets to change, never moves a fitting piece, and reaches a passing board', () => {
    for (const kinds of allKindPlacements()) {
      let p = board(kinds as never);
      for (let step = 0; step < 6; step++) {
        const edit = nextWorkshopEdit(p);
        if (!edit) break;
        const before = editsLeft(p);
        const next = movePiece(p, edit.piece, edit.to);
        expect(editsLeft(next), JSON.stringify(kindsOf(p))).toBeLessThan(before);
        p = next;
      }
      expect(nextWorkshopEdit(p)).toBeNull();
      expect(solved(p), JSON.stringify(kinds)).toBe(true);
    }
  });

  it('keeps a valid branch already built while mending the other', () => {
    const p = board({ topLeft: 'A', topRight: 'wire', botLeft: 'wire' });
    expect(nextWorkshopEdit(p)).toEqual({ piece: 'B', to: 'botRight' });
  });

  it('from an empty board walks the demonstrated route: A, wire, B, wire', () => {
    let p = emptyPlacement();
    const route: string[] = [];
    for (;;) {
      const m = nextWorkshopMove(p, false);
      if (!('edit' in m)) {
        expect(m).toEqual({ check: true });
        break;
      }
      route.push(`${m.edit.piece}>${m.edit.to}`);
      p = movePiece(p, m.edit.piece, m.edit.to);
    }
    expect(route).toEqual(['A>topLeft', 'W1>topRight', 'B>botLeft', 'W2>botRight']);
    expect(nextWorkshopMove(p, true)).toEqual({ done: true });
  });

  it('counts the same remaining edit once, after Undo or a glow', () => {
    const t = new HelpTally<ReturnType<typeof helpIdFor>>();
    const p = emptyPlacement();
    t.give(helpIdFor(p));
    t.give(helpIdFor(p));
    expect(t.count).toBe(1);
    t.give(helpIdFor(movePiece(p, 'A', 'topLeft')));
    expect(t.count).toBe(2);
    expect(GLOW_AFTER).toBe(2);
  });
});

describe('level 5: moving pieces', () => {
  it('swaps with an occupant, sends a piece home, and never duplicates a piece', () => {
    let p = movePiece(emptyPlacement(), 'A', 'topLeft');
    p = movePiece(p, 'B', 'botLeft');
    p = movePiece(p, 'A', 'botLeft');
    expect(p.botLeft).toBe('A');
    expect(p.topLeft).toBe('B');
    p = movePiece(p, 'W1', 'topLeft');
    expect(p.topLeft).toBe('W1');
    expect(Object.values(p).filter((x) => x === 'B')).toEqual([]);
    p = movePiece(p, 'A', null);
    expect(p.botLeft).toBeNull();
    for (const piece of WS_PIECES)
      expect(Object.values(p).filter((x) => x === piece).length).toBeLessThanOrEqual(1);
  });
});

describe('level 5 on the ladder', () => {
  it('school plays 1–5; grown-ups play 4–6; pre-K is unchanged', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([1, 2, 3, 4, 5]);
    expect(levelsInOrder(rangeFor(LEVELS, 'grownup'))).toEqual([4, 5, 6]);
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).toEqual([1, 2, 3]);
    expect(circuitGarden.bands).toContain('grownup');
    expect(circuitGarden.describeLevel(5)).toBe(levelName(5));
    expect(levelName(4)).toMatch(/Two ways to switch/);
    expect(levelName(5)).toMatch(/either friend/);
    expect(levelName(6)).toMatch(/Find a useful test/);
    expect(levelName(3)).toBe(planFor(3).name);
  });
});
