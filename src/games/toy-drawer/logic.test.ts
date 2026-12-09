import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  cellsAt,
  complete,
  copyState,
  describeLevel,
  emptyState,
  footprint,
  legal,
  LEVELS,
  makePuzzle,
  nearestAnchor,
  nextHint,
  PLANS,
  planFor,
  puzzleOf,
  solve,
  spareCells,
  startState,
  TOY_SIZE,
  turn,
  turnChoices,
  turnToy,
  TOY_CELLS,
  outlinePoints,
  type Cell,
  type Puzzle,
  type State,
  type ToyKind,
} from './logic';

const allCases = PLANS.flatMap((plan, i) => plan.cases.map((c) => ({ level: i + 1, c, plan })));

/** Every legal arrangement of any subset of toys, at every distinct turn (two toys of one kind counted as distinct). */
function everyArrangement(p: Puzzle): State[] {
  const out: State[] = [];
  const go = (i: number, s: State) => {
    if (i === p.toys.length) {
      out.push(copyState(s));
      return;
    }
    const t = p.toys[i];
    go(i + 1, s);
    for (const turns of turnChoices(t.kind, p.canTurn))
      for (let r = 0; r < p.rows; r++)
        for (let k = 0; k < p.cols; k++) {
          if (!legal(p, s, t.id, turns, [r, k])) continue;
          s.turns[t.id] = turns;
          s.at[t.id] = [r, k];
          go(i + 1, s);
          s.at[t.id] = undefined;
          s.turns[t.id] = 0;
        }
  };
  go(0, emptyState(p));
  return out;
}

describe('Toy Drawer rules', () => {
  it.each(allCases.map((x) => [x.level, x.c.toys.join('+') + ` in ${x.c.cols}x${x.c.rows}`, x] as const))(
    'level %i %s has a complete legal packing',
    (_l, _name, { c, plan }) => {
      const p = puzzleOf(c, plan.canTurn);
      const s = solve(p, emptyState(p));
      expect(s).not.toBeNull();
      expect(complete(p, s!)).toBe(true);
      // Every toy is inside the drawer and no two overlap.
      const seen = new Set<string>();
      for (const t of p.toys) {
        for (const [r, k] of cellsAt(t.kind, s!.turns[t.id], s!.at[t.id]!)) {
          expect(r >= 0 && k >= 0 && r < p.rows && k < p.cols).toBe(true);
          expect(seen.has(`${r},${k}`)).toBe(false);
          seen.add(`${r},${k}`);
        }
      }
    },
  );

  it('keeps the spare cells the level promises', () => {
    for (const { level, c, plan } of allCases) {
      const spare = spareCells(puzzleOf(c, plan.canTurn));
      if (level === 1) expect(spare).toBeGreaterThanOrEqual(4);
      if (level === 2) expect(spare >= 1 && spare <= 3).toBe(true);
      if (level >= 3) expect(spare).toBeGreaterThanOrEqual(0);
      if (level === 4) expect(spare >= 1 && spare <= 3).toBe(true);
      if (level === 5) expect(spare >= 1 && spare <= 2).toBe(true);
      if (level === 6) expect(spare).toBe(1);
    }
  });

  it('level 1 and 2 cases need no turning; every level 3 case needs one', () => {
    for (const { level, c, plan } of allCases) {
      const p = puzzleOf(c, plan.canTurn);
      const unturned = solve(p, emptyState(p), false);
      if (level >= 4) continue;
      if (level < 3) expect(unturned, `${c.toys}`).not.toBeNull();
      else {
        expect(unturned, `${c.toys}`).toBeNull();
        expect(solve(p, emptyState(p), true)).not.toBeNull();
      }
    }
  });

  it('accepts every legal single placement and refuses overlaps and off-board ones', () => {
    for (const { c, plan } of allCases) {
      const p = puzzleOf(c, plan.canTurn);
      const first = p.toys[0];
      for (let turns = 0; turns < 4; turns++)
        for (let r = -2; r < p.rows + 2; r++)
          for (let k = -2; k < p.cols + 2; k++) {
            const cells = cellsAt(first.kind, turns, [r, k]);
            const inside = cells.every(
              ([a, b]) =>
                a >= 0 &&
                b >= 0 &&
                a < p.rows &&
                b < p.cols &&
                !(p.blocked ?? []).some(([x, y]) => x === a && y === b),
            );
            expect(legal(p, emptyState(p), first.id, turns, [r, k])).toBe(inside);
          }
      // A second toy cannot sit on the first.
      const s = emptyState(p);
      const at = solve(p, emptyState(p))!;
      s.turns[first.id] = at.turns[first.id];
      s.at[first.id] = at.at[first.id];
      const second = p.toys[1];
      for (const [a, b] of cellsAt(first.kind, s.turns[first.id], s.at[first.id]!))
        expect(legal(p, s, second.id, 0, [a, b])).toBe(false);
    }
  });

  it('turns preserve area and four turns come home', () => {
    for (const kind of Object.keys(TOY_SIZE) as ToyKind[]) {
      const base = footprint(kind, 0);
      let cells = base;
      for (let i = 0; i < 4; i++) {
        cells = turn(cells);
        expect(cells).toHaveLength(base.length);
      }
      expect(cells).toEqual(base);
      expect(footprint(kind, 4)).toEqual(base);
    }
    expect(footprint('ladder', 1)).toEqual(footprint('train', 0));
  });

  it('turning a placed toy keeps its corner, shifts by one if it must, and is refused when nothing fits', () => {
    const p = puzzleOf({ rows: 3, cols: 4, toys: ['ladder', 'ball'] }, true);
    const s = emptyState(p);
    s.at.ladder = [0, 2];
    const turned = turnToy(p, s, 'ladder')!;
    expect(turned.turns.ladder).toBe(1);
    // Lying down from the right edge needs a shift left to stay inside.
    expect(turned.at.ladder![1]).toBeLessThanOrEqual(1);
    // A full row blocks it: the ladder cannot lie down anywhere.
    const tight = puzzleOf({ rows: 3, cols: 1, toys: ['ladder'] }, true);
    const t = emptyState(tight);
    t.at.ladder = [0, 0];
    expect(turnToy(tight, t, 'ladder')).toBeNull();
    // In the tray a turn is free.
    expect(turnToy(p, emptyState(p), 'ladder')!.turns.ladder).toBe(1);
  });

  it('solve keeps as many placements as it can', () => {
    const p = puzzleOf({ rows: 3, cols: 4, toys: ['bear', 'car', 'ball'] }, false);
    const s = emptyState(p);
    s.at.bear = [0, 0];
    s.at.ball = [2, 3];
    const out = solve(p, s)!;
    expect(out.at.bear).toEqual([0, 0]);
    expect(out.at.ball).toEqual([2, 3]);
    expect(complete(p, out)).toBe(true);
  });

  it('nearestAnchor looks one cell around and no further', () => {
    const p = puzzleOf({ rows: 3, cols: 4, toys: ['bear'] }, false);
    expect(nearestAnchor(p, emptyState(p), 'bear', 0, { r: 0.4, c: 0.4 })).toEqual([0, 0]);
    expect(nearestAnchor(p, emptyState(p), 'bear', 0, { r: 4, c: 4 })).toBeNull();
  });

  /** Random legal arrangements, found by dropping toys in a seeded order at seeded places. */
  function arrangements(p: Puzzle, seed: number, n: number): State[] {
    const rng = new Rng(seed);
    const out: State[] = [];
    for (let i = 0; i < n; i++) {
      const s = emptyState(p);
      for (const t of rng.shuffle([...p.toys])) {
        if (p.canTurn && rng.chance(0.3)) s.turns[t.id] = 1;
        const turns = s.turns[t.id];
        const spots: [number, number][] = [];
        for (let r = 0; r < p.rows; r++)
          for (let k = 0; k < p.cols; k++) if (legal(p, s, t.id, turns, [r, k])) spots.push([r, k]);
        if (spots.length && rng.chance(0.85)) s.at[t.id] = rng.pick(spots);
      }
      out.push(s);
    }
    return out;
  }

  it('hints lead somewhere: from any legal arrangement, repeated hints reach a full packing', () => {
    for (const { c, plan } of allCases) {
      const p = puzzleOf(c, plan.canTurn);
      for (const start of arrangements(p, 7, 60)) {
        let s = copyState(start);
        let steps = 0;
        while (!complete(p, s)) {
          const h = nextHint(p, s);
          expect(h, `${c.toys} stuck`).not.toBeNull();
          if (h!.kind === 'place') {
            // A ghost is always on a legal place the finished packing uses.
            expect(legal(p, s, h!.toy, h!.turns, h!.anchor)).toBe(true);
            s.turns[h!.toy] = h!.turns;
            s.at[h!.toy] = h!.anchor;
          } else {
            expect(s.at[h!.toy]).toBeDefined();
            s.at[h!.toy] = undefined;
          }
          expect(++steps).toBeLessThan(p.toys.length * 3 + 3);
        }
      }
    }
  });

  it('a place hint never blocks completion; a blocked layout gets a take-out', () => {
    const p = puzzleOf({ rows: 3, cols: 4, toys: ['train', 'bear', 'car', 'book'] }, false);
    let sawTakeOut = false;
    for (const s of arrangements(p, 3, 200)) {
      const h = nextHint(p, s);
      if (!h) continue;
      if (h.kind === 'take-out') sawTakeOut = true;
      else {
        const after = copyState(s);
        after.at[h.toy] = h.anchor;
        after.turns[h.toy] = h.turns;
        expect(solve(p, after, false)).not.toBeNull();
      }
    }
    expect(sawTakeOut).toBe(true);
  });

  it('a round is seeded and the ladder is a real table', () => {
    for (let level = 1; level <= PLANS.length; level++) {
      const a = makePuzzle(level, new Rng(5));
      const b = makePuzzle(level, new Rng(5));
      expect(a).toEqual(b);
      expect(a.canTurn).toBe(planFor(level).canTurn);
      expect(describeLevel(level).length).toBeGreaterThan(10);
    }
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.prek).toEqual({ min: 1, max: 3 });
    expect(LEVELS.school).toEqual({ min: 2, max: 7 });
  });

  describe('level 4, make room for one more', () => {
    const cases = PLANS[3].cases;
    const puzzles = cases.map((c) => puzzleOf(c, PLANS[3].canTurn));

    it('opens with a legal arrangement of all but one toy, turning on', () => {
      for (const p of puzzles) {
        expect(p.canTurn).toBe(true);
        const s = startState(p);
        const ids = Object.keys(p.start!);
        expect(ids).toHaveLength(p.toys.length - 1);
        // Legal: each toy fits with the others already down.
        for (const id of ids) expect(legal(p, s, id, 0, s.at[id]!), id).toBe(true);
        expect(p.toys.filter((t) => !s.at[t.id])).toHaveLength(1);
        expect(complete(p, s)).toBe(false);
      }
    });

    it('leaves the newcomer no legal place, turned or not, though a full packing exists', () => {
      for (const p of puzzles) {
        const s = startState(p);
        const newcomer = p.toys.find((t) => !s.at[t.id])!;
        for (let turns = 0; turns < 4; turns++)
          for (let r = 0; r < p.rows; r++)
            for (let k = 0; k < p.cols; k++)
              expect(legal(p, s, newcomer.id, turns, [r, k]), `${newcomer.id}`).toBe(false);
        expect(solve(p, emptyState(p))).not.toBeNull();
      }
    });

    it('can be finished by moving one toy: the hint is a take-out and the rest stay put', () => {
      for (const p of puzzles) {
        const s = startState(p);
        const h = nextHint(p, s);
        expect(h?.kind).toBe('take-out');
        const after = copyState(s);
        after.at[(h as { toy: string }).toy] = undefined;
        const full = solve(p, after)!;
        expect(complete(p, full)).toBe(true);
        for (const t of p.toys) if (after.at[t.id]) expect(full.at[t.id]).toEqual(after.at[t.id]);
      }
    });

    it('Start over returns to the starting arrangement, not an empty drawer', () => {
      for (const p of puzzles) {
        const s = startState(p);
        expect(Object.values(s.at).filter(Boolean)).toHaveLength(p.toys.length - 1);
        expect(startState(p)).toEqual(s);
      }
      const level1 = makePuzzle(1, new Rng(1));
      expect(Object.values(startState(level1).at).filter(Boolean)).toHaveLength(0);
    });

    it('is a school level only, and its case list is used by a seeded round', () => {
      expect(LEVELS.preschool!.max).toBeLessThan(4);
      expect(LEVELS.prek!.max).toBeLessThan(4);
      const p = makePuzzle(4, new Rng(9));
      expect(p.start).toBeDefined();
      expect(planFor(4)).toBe(PLANS[3]);
    });
  });

  describe('level 5, an odd-shaped drawer', () => {
    const plan = PLANS[4];
    const puzzles = plan.cases.map((c) => puzzleOf(c, plan.canTurn));
    const onFixture = (p: Puzzle, cells: readonly (readonly [number, number])[]) =>
      cells.some(([a, b]) => p.blocked!.some(([x, y]) => x === a && y === b));
    const placementsOf = (p: Puzzle, s: State) =>
      p.toys.filter((t) => s.at[t.id]).map((t) => cellsAt(t.kind, s.turns[t.id], s.at[t.id]!));

    it('is a school level, turning on, with a fixture inside the drawer that is one rectangular piece', () => {
      expect(LEVELS.school!.max).toBeGreaterThanOrEqual(5);
      expect(LEVELS.prek!.max).toBeLessThan(5);
      expect(plan.canTurn).toBe(true);
      expect(planFor(5)).toBe(plan);
      expect(puzzles).toHaveLength(5);
      for (const p of puzzles) {
        expect(p.start).toBeUndefined();
        expect(p.blocked!.length).toBeGreaterThan(0);
        for (const [r, k] of p.blocked!) expect(r >= 0 && k >= 0 && r < p.rows && k < p.cols).toBe(true);
        const rs = p.blocked!.map(([r]) => r);
        const ks = p.blocked!.map(([, k]) => k);
        const box = (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...ks) - Math.min(...ks) + 1);
        expect(new Set(p.blocked!.map(([r, k]) => `${r},${k}`)).size).toBe(box);
        expect(p.rows * p.cols).toBeLessThanOrEqual(20);
      }
      const seeded = makePuzzle(5, new Rng(3));
      expect(seeded.blocked).toBeDefined();
      expect(startState(seeded)).toEqual(emptyState(seeded));
    });

    it('leaves the free cells one connected region and 1–2 of them spare', () => {
      for (const p of puzzles) {
        const free = new Set<string>();
        for (let r = 0; r < p.rows; r++)
          for (let k = 0; k < p.cols; k++) if (!onFixture(p, [[r, k]])) free.add(`${r},${k}`);
        const first = [...free][0];
        const seen = new Set([first]);
        const todo = [first];
        while (todo.length) {
          const [r, k] = todo.pop()!.split(',').map(Number);
          for (const n of [`${r + 1},${k}`, `${r - 1},${k}`, `${r},${k + 1}`, `${r},${k - 1}`])
            if (free.has(n) && !seen.has(n)) {
              seen.add(n);
              todo.push(n);
            }
        }
        expect(seen.size).toBe(free.size);
        expect(spareCells(p)).toBe(
          free.size - p.toys.reduce((n, t) => n + TOY_SIZE[t.kind].w * TOY_SIZE[t.kind].h, 0),
        );
        expect(spareCells(p) >= 1 && spareCells(p) <= 2).toBe(true);
      }
    });

    it('packs from empty around the fixture, in more than one way; only the sock box forces a turn', () => {
      const counts: number[] = [];
      for (const p of puzzles) {
        const s = solve(p, emptyState(p))!;
        expect(complete(p, s)).toBe(true);
        expect(onFixture(p, placementsOf(p, s).flat())).toBe(false);
        const full = everyArrangement(p).filter((a) => complete(p, a));
        expect(full.length).toBeGreaterThanOrEqual(2);
        counts.push(full.length);
        const unturned = solve(p, emptyState(p), false);
        if (p.blocked!.length === 4) expect(unturned).toBeNull();
        else expect(unturned).not.toBeNull();
      }
      // The definition's exhaustive counts (turning allowed, same-kind toys distinct).
      expect(counts).toEqual([13, 32, 20, 64, 158]);
    });

    it('refuses every placement over the fixture, and neither snapping nor turning lands on it', () => {
      for (const p of puzzles) {
        const s = emptyState(p);
        for (const t of p.toys)
          for (let turns = 0; turns < 4; turns++)
            for (let r = -1; r <= p.rows; r++)
              for (let k = -1; k <= p.cols; k++) {
                if (onFixture(p, cellsAt(t.kind, turns, [r, k])))
                  expect(legal(p, s, t.id, turns, [r, k])).toBe(false);
                for (const dr of [0, 0.4, -0.4]) {
                  const a = nearestAnchor(p, s, t.id, turns, { r: r + dr, c: k - dr });
                  if (a) expect(onFixture(p, cellsAt(t.kind, turns, a))).toBe(false);
                }
              }
        for (const a of everyArrangement(p))
          for (const t of p.toys) {
            if (!a.at[t.id]) continue;
            const next = turnToy(p, a, t.id);
            if (next) expect(onFixture(p, placementsOf(p, next).flat())).toBe(false);
          }
      }
    });

    it('hints never ghost over the fixture, and repeated hints from every legal arrangement reach a full packing', () => {
      for (const p of puzzles) {
        for (const start of everyArrangement(p)) {
          let s = copyState(start);
          let steps = 0;
          while (!complete(p, s)) {
            const h = nextHint(p, s);
            expect(h).not.toBeNull();
            if (h!.kind === 'place') {
              expect(
                onFixture(p, cellsAt(p.toys.find((t) => t.id === h!.toy)!.kind, h!.turns, h!.anchor)),
              ).toBe(false);
              expect(legal(p, s, h!.toy, h!.turns, h!.anchor)).toBe(true);
              s = copyState(s);
              s.turns[h!.toy] = h!.turns;
              s.at[h!.toy] = h!.anchor;
            } else {
              s = copyState(s);
              s.at[h!.toy] = undefined;
            }
            expect(++steps).toBeLessThan(p.toys.length * 3 + 3);
          }
        }
      }
    });
  });

  describe('level 6, a toy with a corner', () => {
    const plan = PLANS[5];
    const puzzles = plan.cases.map((c) => puzzleOf(c, plan.canTurn));
    const boot = (p: Puzzle) => p.toys.find((t) => t.kind === 'boot')!;
    const sameCells = (a: readonly Cell[], b: readonly Cell[]) => JSON.stringify(a) === JSON.stringify(b);

    it('the boot is an L of four cells with four distinct turns, never its mirror image', () => {
      const turns = [0, 1, 2, 3].map((t) => footprint('boot', t));
      for (const cells of turns) expect(cells).toHaveLength(4);
      expect(new Set(turns.map((c) => JSON.stringify(c))).size).toBe(4);
      expect(footprint('boot', 4)).toEqual(turns[0]);
      const mirror: Cell[] = [
        [0, 1],
        [1, 1],
        [2, 0],
        [2, 1],
      ];
      for (const cells of turns) expect(sameCells(cells, mirror)).toBe(false);
      expect(turnChoices('boot', true)).toEqual([0, 1, 2, 3]);
      expect(turnChoices('boot', false)).toEqual([0]);
      expect(turnChoices('train', true)).toEqual([0, 1]);
      expect(turnChoices('bear', true)).toEqual([0]);
      expect(turnChoices('ball', true)).toEqual([0]);
    });

    it('outlines follow the cells: a rectangle stays a rectangle, the boot is an L with six corners', () => {
      expect(outlinePoints(footprint('train', 0), 10)).toEqual([0, 0, 30, 0, 30, 10, 0, 10]);
      expect(outlinePoints(footprint('bear', 0), 10, 2)).toEqual([-2, -2, 22, -2, 22, 22, -2, 22]);
      expect(outlinePoints(TOY_CELLS.boot!, 10)).toEqual([0, 0, 10, 0, 10, 20, 20, 20, 20, 30, 0, 30]);
      // Pushed out, the inner corner moves out too (up and right), so the ring stays off the boot's empty corner.
      expect(outlinePoints(TOY_CELLS.boot!, 10, 1)).toEqual([-1, -1, 11, -1, 11, 19, 21, 19, 21, 31, -1, 31]);
    });

    it('is a school level, turning on, no fixture and no starting arrangement, one boot per case', () => {
      expect(LEVELS.school!.max).toBeGreaterThanOrEqual(6);
      expect(plan.canTurn).toBe(true);
      for (const p of puzzles) {
        expect(p.blocked).toBeUndefined();
        expect(p.start).toBeUndefined();
        expect(p.toys.filter((t) => t.kind === 'boot')).toHaveLength(1);
        expect(spareCells(p)).toBe(1);
        expect(startState(p)).toEqual(emptyState(p));
      }
    });

    it('packs as the definition counts, uses every boot turn, and always tucks a toy into the corner', () => {
      const counts: number[] = [];
      const unturned: boolean[] = [];
      for (const p of puzzles) {
        const s = solve(p, emptyState(p))!;
        expect(s).not.toBeNull();
        expect(complete(p, s)).toBe(true);
        const full = everyArrangement(p).filter((a) => complete(p, a));
        counts.push(full.length);
        const b = boot(p);
        expect(new Set(full.map((a) => a.turns[b.id]))).toEqual(new Set([0, 1, 2, 3]));
        // The boot's corner (the empty cells of its bounding box) is covered in every packing.
        for (const a of full) {
          const at = a.at[b.id]!;
          const t = a.turns[b.id];
          const { w, h } = t % 2 ? { w: 3, h: 2 } : { w: 2, h: 3 };
          const own = new Set(cellsAt('boot', t, at).map(([r, k]) => `${r},${k}`));
          const others = new Set(
            p.toys
              .filter((x) => x.id !== b.id)
              .flatMap((x) => cellsAt(x.kind, a.turns[x.id], a.at[x.id]!))
              .map(([r, k]) => `${r},${k}`),
          );
          let tucked = false;
          for (let r = 0; r < h; r++)
            for (let k = 0; k < w; k++) {
              const cell = `${at[0] + r},${at[1] + k}`;
              if (!own.has(cell) && others.has(cell)) tucked = true;
            }
          expect(tucked).toBe(true);
        }
        unturned.push(full.some((a) => p.toys.every((x) => a.turns[x.id] === 0)));
      }
      expect(counts).toEqual([10, 84, 40, 96, 40]);
      expect(unturned).toEqual([true, true, true, false, false]);
    });

    it('a toy in the corner is legal and snapping finds it', () => {
      for (const p of puzzles) {
        const b = boot(p);
        // The boot upright in the top-left; its corner is the cell to the right of its shaft's top.
        const s = emptyState(p);
        s.at[b.id] = [0, 0];
        const ball = { ...p, toys: [...p.toys, { id: 'probe', kind: 'ball' as const }] };
        expect(legal(ball, s, 'probe', 0, [0, 1])).toBe(true);
        expect(legal(ball, s, 'probe', 0, [0, 0])).toBe(false);
        expect(nearestAnchor(ball, s, 'probe', 0, { r: 0.2, c: 1.3 })).toEqual([0, 1]);
      }
    });

    it('repeated hints from every legal arrangement reach a full packing', () => {
      for (const p of puzzles) {
        for (const start of everyArrangement(p)) {
          let s = copyState(start);
          let steps = 0;
          while (!complete(p, s)) {
            const h = nextHint(p, s);
            expect(h).not.toBeNull();
            s = copyState(s);
            if (h!.kind === 'place') {
              expect(legal(p, s, h!.toy, h!.turns, h!.anchor)).toBe(true);
              s.turns[h!.toy] = h!.turns;
              s.at[h!.toy] = h!.anchor;
            } else s.at[h!.toy] = undefined;
            expect(++steps).toBeLessThan(p.toys.length * 3 + 3);
          }
        }
      }
    });
  });

  describe('level 7, a pair of boots', () => {
    const plan = PLANS[6];
    const puzzles = plan.cases.map((c) => puzzleOf(c, plan.canTurn));
    const key = (cells: readonly Cell[]) =>
      JSON.stringify([...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
    const own = (p: Puzzle, kind: ToyKind) => p.toys.find((t) => t.kind === kind)!;
    const fulls = (p: Puzzle) => everyArrangement(p).filter((a) => complete(p, a));
    /** Cells of the toy's bounding box that the toy itself leaves empty. */
    const corner = (kind: ToyKind, t: number, at: Cell): Set<string> => {
      const { w, h } = t % 2 ? { w: 3, h: 2 } : { w: 2, h: 3 };
      const cells = new Set(cellsAt(kind, t, at).map(([r, k]) => `${r},${k}`));
      const out = new Set<string>();
      for (let r = 0; r < h; r++)
        for (let k = 0; k < w; k++)
          if (!cells.has(`${at[0] + r},${at[1] + k}`)) out.add(`${at[0] + r},${at[1] + k}`);
      return out;
    };
    /** For a packing: does each boot reach into the other's corner? */
    const tucks = (p: Puzzle, a: State) => {
      const [x, y] = [own(p, 'boot'), own(p, 'pairBoot')];
      const into = (outer: typeof x, inner: typeof x) => {
        const c = corner(outer.kind, a.turns[outer.id], a.at[outer.id]!);
        return cellsAt(inner.kind, a.turns[inner.id], a.at[inner.id]!).some(([r, k]) => c.has(`${r},${k}`));
      };
      return [into(x, y), into(y, x)];
    };

    it('is the school top, turning on, no fixture, no start, one of each boot, one spare cell', () => {
      expect(LEVELS.school!.max).toBe(7);
      expect(plan.canTurn).toBe(true);
      expect(puzzles).toHaveLength(5);
      for (const p of puzzles) {
        expect(p.blocked).toBeUndefined();
        expect(p.start).toBeUndefined();
        expect(p.toys.filter((t) => t.kind === 'boot')).toHaveLength(1);
        expect(p.toys.filter((t) => t.kind === 'pairBoot')).toHaveLength(1);
        expect(spareCells(p)).toBe(1);
        expect(startState(p)).toEqual(emptyState(p));
      }
      expect(describeLevel(7).length).toBeGreaterThan(10);
    });

    it('pairBoot is the mirror of boot: four cells, four distinct turns, none shared with boot', () => {
      const pair = [0, 1, 2, 3].map((t) => footprint('pairBoot', t));
      const boots = [0, 1, 2, 3].map((t) => footprint('boot', t));
      for (const c of pair) expect(c).toHaveLength(4);
      expect(new Set(pair.map(key)).size).toBe(4);
      for (const c of pair) for (const b of boots) expect(key(c)).not.toBe(key(b));
      expect(footprint('pairBoot', 4)).toEqual(pair[0]);
      const maxC = Math.max(...boots[0].map(([, c]) => c));
      expect(key(pair[0])).toBe(key(boots[0].map(([r, c]) => [r, maxC - c] as Cell)));
      expect(turnChoices('pairBoot', true)).toEqual([0, 1, 2, 3]);
      expect(turnChoices('pairBoot', false)).toEqual([0]);
      expect(outlinePoints(TOY_CELLS.pairBoot!, 10)).toHaveLength(12);
    });

    // [boot turns, pairBoot turns, nothing turned, one or both tucked, both tucked]
    const table = [
      { packings: 8, turns: [1, 3, 1, 3], unturned: 0, one: 8, both: 4, same: 16, every: true },
      { packings: 8, turns: [3, 1, 3, 1], unturned: 0, one: 8, both: 4, same: 16, every: true },
      { packings: 128, turns: [30, 34, 30, 34], unturned: 4, one: 88, both: 16, same: 160, every: false },
      { packings: 52, turns: [17, 9, 17, 9], unturned: 0, one: 8, both: 0, same: 84, every: false },
      { packings: 52, turns: [17, 9, 17, 9], unturned: 0, one: 8, both: 0, same: 84, every: false },
    ];

    it('every case solves and packs as the definition counts, with every turn of both boots used', () => {
      puzzles.forEach((p, i) => {
        const s = solve(p, emptyState(p))!;
        expect(s).not.toBeNull();
        expect(complete(p, s)).toBe(true);
        const full = fulls(p);
        const t = table[i];
        expect(full.length).toBe(t.packings);
        for (const kind of ['boot', 'pairBoot'] as const) {
          const id = own(p, kind).id;
          const counts = [0, 1, 2, 3].map((n) => full.filter((a) => a.turns[id] === n).length);
          expect(counts).toEqual(t.turns);
        }
        expect(full.filter((a) => p.toys.every((x) => a.turns[x.id] === 0)).length).toBe(t.unturned);
        // No packing leaves a boot's corner wholly empty (the one spare cell can fill at most half of it).
        for (const a of full) {
          const filled = new Set(
            p.toys.flatMap((x) => cellsAt(x.kind, a.turns[x.id], a.at[x.id]!)).map(([r, k]) => `${r},${k}`),
          );
          for (const kind of ['boot', 'pairBoot'] as const) {
            const b = own(p, kind);
            expect([...corner(kind, a.turns[b.id], a.at[b.id]!)].some((c) => filled.has(c))).toBe(true);
          }
        }
      });
    });

    it('boot-in-a-boot counts match, and the first two cases always tuck one boot into the other', () => {
      puzzles.forEach((p, i) => {
        const full = fulls(p);
        const t = table[i];
        expect(full.filter((a) => tucks(p, a).some(Boolean)).length).toBe(t.one);
        expect(full.filter((a) => tucks(p, a).every(Boolean)).length).toBe(t.both);
        if (t.every) for (const a of full) expect(tucks(p, a).some(Boolean)).toBe(true);
      });
    });

    it('with either boot a solid 2 x 3 block, or a copy of boot, the other counts hold', () => {
      const saved = { boot: TOY_CELLS.boot, pairBoot: TOY_CELLS.pairBoot };
      const solid: Cell[] = [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
        [2, 0],
        [2, 1],
      ];
      try {
        puzzles.forEach((p) => {
          for (const kind of ['boot', 'pairBoot'] as const) {
            TOY_CELLS[kind] = solid;
            TOY_CELLS[kind === 'boot' ? 'pairBoot' : 'boot'] = saved[kind === 'boot' ? 'pairBoot' : 'boot'];
            const q = { ...p, toys: p.toys.map((x) => ({ ...x })) };
            expect(fulls(q).length).toBe(0);
          }
        });
        TOY_CELLS.boot = saved.boot;
        TOY_CELLS.pairBoot = saved.boot;
        puzzles.forEach((p, i) => expect(fulls(p).length).toBe(table[i].same));
      } finally {
        TOY_CELLS.boot = saved.boot;
        TOY_CELLS.pairBoot = saved.pairBoot;
      }
    });

    it('a tap on the inner boot is reachable: a boot tucked into the other corner is legal and snapping finds it', () => {
      for (const p of puzzles) {
        const full = fulls(p).filter((a) => tucks(p, a).some(Boolean));
        expect(full.length).toBeGreaterThan(0);
        const a = full[0];
        // Rebuild it one toy at a time: every placement stays legal.
        const s = emptyState(p);
        for (const x of p.toys) {
          expect(legal(p, s, x.id, a.turns[x.id], a.at[x.id]!)).toBe(true);
          s.turns[x.id] = a.turns[x.id];
          s.at[x.id] = a.at[x.id];
        }
        expect(complete(p, s)).toBe(true);
      }
    });

    it('repeated hints from every legal arrangement reach a full packing', () => {
      for (const p of puzzles) {
        for (const start of everyArrangement(p)) {
          let s = copyState(start);
          let steps = 0;
          while (!complete(p, s)) {
            const h = nextHint(p, s);
            expect(h).not.toBeNull();
            s = copyState(s);
            if (h!.kind === 'place') {
              expect(legal(p, s, h!.toy, h!.turns, h!.anchor)).toBe(true);
              s.turns[h!.toy] = h!.turns;
              s.at[h!.toy] = h!.anchor;
            } else s.at[h!.toy] = undefined;
            expect(++steps).toBeLessThan(p.toys.length * 3 + 3);
          }
        }
      }
    });
  });
});
