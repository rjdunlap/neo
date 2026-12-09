import { expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { firstLevel, landing, levelsInOrder } from '../../progress/difficulty';
import { tangramTown } from '.';
import {
  fixFor,
  looksSame,
  makeFlipRepair,
  makeRepair,
  repairAction,
  repairMismatches,
  completedCover,
  coverHint,
  unavailableSlots,
  viableCovers,
  bestTarget,
  buildFor,
  DECOYS,
  hintFor,
  isMiss,
  LEVELS,
  makePieces,
  SNAP_HOME,
  PICTURE_BOX,
  PICTURE_IDS,
  PICTURES,
  PLANS,
  sameOrientation,
  targetFor,
  turnsToFit,
  VERTICES,
  type Target,
} from './logic';
const builds = (l: number) =>
  PLANS[l - 1].pool.map((id) => ({
    ...PLANS[l - 1],
    picture: id,
    targets: PICTURES[id] as readonly Target[],
  }));
it('every seeded tray fills its picture by following hints, accepting interchangeable triangles', () => {
  for (let l = 1; l <= PLANS.length; l++)
    for (const b of builds(l))
      for (let seed = 1; seed <= 50; seed++) {
        const targets = b.targets,
          filled = targets.map(() => false);
        for (const piece of makePieces(b, new Rng(seed))) {
          const i = hintFor(piece, targets, filled);
          expect(i).toBeGreaterThanOrEqual(0);
          piece.turns = targets[i].turns;
          const j = targetFor(piece, targets[i].x, targets[i].y, targets, filled);
          expect(j).toBeGreaterThanOrEqual(0);
          filled[j] = true;
        }
        expect(filled.every(Boolean)).toBe(true);
      }
});
it('accepts symmetric rotations, rejects turned roofs and ignores off-board experiments', () => {
  expect(sameOrientation('square', 3, 0)).toBe(true);
  expect(sameOrientation('rectangle', 3, 1)).toBe(true);
  expect(sameOrientation('roof', 2, 0)).toBe(false);
  expect(sameOrientation('triangle', 2, 0)).toBe(false);
  expect(targetFor({ shape: 'square', turns: 0 }, 900, 900, PICTURES.house, [false, false])).toBe(-1);
});
it('counts the turns a piece needs: none when it fits, fewer for a square or a rectangle, never more than three', () => {
  expect(turnsToFit({ shape: 'roof', turns: 0 }, { shape: 'roof', turns: 0 })).toBe(0);
  expect(turnsToFit({ shape: 'roof', turns: 3 }, { shape: 'roof', turns: 0 })).toBe(1);
  expect(turnsToFit({ shape: 'roof', turns: 1 }, { shape: 'roof', turns: 0 })).toBe(3);
  expect(turnsToFit({ shape: 'square', turns: 3 }, { shape: 'square', turns: 0 })).toBe(0);
  expect(turnsToFit({ shape: 'rectangle', turns: 3 }, { shape: 'rectangle', turns: 1 })).toBe(0);
  expect(turnsToFit({ shape: 'rectangle', turns: 0 }, { shape: 'rectangle', turns: 1 })).toBe(1);
});
it('the ghost finger turns each piece with the turn button and drops it in a place that takes it, at every level, with no miss', () => {
  for (let l = 1; l <= PLANS.length; l++)
    for (const plan of builds(l))
      for (let seed = 1; seed <= 50; seed++) {
        const targets = plan.targets,
          filled = targets.map(() => false);
        // The game's order: the piece in hand is the first one still in the tray.
        for (const piece of makePieces(plan, new Rng(seed))) {
          const goal = bestTarget(piece, targets, filled);
          expect(goal).toBeDefined();
          // Lower levels never show the turn button, so their pieces must already fit.
          if (!plan.rotate) expect(goal!.turns).toBe(0);
          for (let tap = 0; tap < goal!.turns; tap++) piece.turns = (piece.turns + 1) % 4;
          expect(bestTarget(piece, targets, filled)!.turns).toBe(0);
          const t = targets[goal!.index],
            placed = targetFor(piece, t.x, t.y, targets, filled);
          expect(placed).toBe(goal!.index);
          filled[placed] = true;
        }
        expect(filled.every(Boolean)).toBe(true);
      }
});

const world = (t: Target) => {
  const turns = ((t.turns % 4) + 4) % 4,
    cos = [1, 0, -1, 0][turns],
    sin = [0, 1, 0, -1][turns],
    v = VERTICES[t.shape],
    out: number[][] = [];
  for (let i = 0; i < v.length; i += 2)
    out.push([t.x + v[i] * cos - v[i + 1] * sin, t.y + v[i] * sin + v[i + 1] * cos]);
  return out;
};
/** Separating-axis test for convex polygons; shapes that only touch along an edge do not overlap. */
const overlap = (a: number[][], b: number[][]) => {
  for (const poly of [a, b])
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length],
        nx = q[1] - p[1],
        ny = p[0] - q[0],
        len = Math.hypot(nx, ny);
      const proj = (s: number[][]) => s.map(([x, y]) => (x * nx + y * ny) / len);
      const pa = proj(a),
        pb = proj(b);
      if (Math.max(...pa) <= Math.min(...pb) + 0.5 || Math.max(...pb) <= Math.min(...pa) + 0.5) return false;
    }
  return true;
};
it('every picture is in some level, has two kinds of shape, never overlaps itself and fits the room beside the buttons and tray', () => {
  const used = new Set(PLANS.flatMap((p) => p.pool));
  for (const id of PICTURE_IDS) {
    expect(used.has(id), `${id} is in a pool`).toBe(true);
    expect(id[0], `${id} reads "a ${id}"`).toMatch(/[bcdfghjklmnpqrstvwxyz]/);
    const t = PICTURES[id];
    expect(new Set(t.map((s) => s.shape)).size, `${id} shapes`).toBeGreaterThanOrEqual(2);
    const polys = t.map(world);
    for (let i = 0; i < t.length; i++) {
      for (let j = i + 1; j < t.length; j++)
        expect(overlap(polys[i], polys[j]), `${id} pieces ${i} and ${j}`).toBe(false);
      for (const [x, y] of polys[i]) {
        expect(Math.abs(x)).toBeLessThanOrEqual(PICTURE_BOX.x);
        expect(y).toBeGreaterThanOrEqual(PICTURE_BOX.top);
        expect(y).toBeLessThanOrEqual(PICTURE_BOX.bottom);
      }
    }
  }
});
it('level pools match the level: fewer pieces low down, a complementary pair at level 4, four pieces at 5, no outlines at 6', () => {
  for (const b of builds(1)) expect(b.targets.length).toBe(2);
  for (const b of builds(2)) expect(b.targets.length).toBe(2);
  for (const l of [1, 2]) expect(PLANS[l - 1].rotate).toBe(false);
  for (const l of [3, 4, 5, 6]) expect(PLANS[l - 1].rotate).toBe(true);
  for (const b of builds(3)) expect(b.targets.length).toBe(2);
  for (const b of builds(4)) {
    expect(b.targets.length).toBe(3);
    expect(b.targets.filter((t) => t.shape === 'triangle').length).toBe(2);
  }
  for (const b of builds(5)) expect(b.targets.length).toBe(4);
  for (const b of builds(6)) expect(b.targets.length).toBeGreaterThanOrEqual(3);
  expect(PLANS.map((p) => p.outlines)).toEqual([
    true,
    true,
    true,
    true,
    true,
    false,
    false,
    true,
    true,
    true,
    true,
    false,
  ]);
});
it('a piece dropped on any slot goes to a slot of its own shape and turn, so every slot can be filled in any order', () => {
  for (const id of PICTURE_IDS) {
    const t = PICTURES[id];
    for (let seed = 1; seed <= 20; seed++) {
      const order = new Rng(seed).shuffle(t.map((_, i) => i)),
        filled = t.map(() => false);
      for (const i of order) {
        const j = targetFor({ shape: t[i].shape, turns: t[i].turns }, t[i].x, t[i].y, t, filled);
        expect(j, `${id} slot ${i}`).toBeGreaterThanOrEqual(0);
        filled[j] = true;
      }
      expect(filled.every(Boolean)).toBe(true);
    }
  }
});
it('a round draws its picture from the level pool with the seeded generator, and the pool varies', () => {
  for (let l = 1; l <= PLANS.length; l++) {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const a = buildFor(l, new Rng(seed)),
        b = buildFor(l, new Rng(seed));
      expect(a.picture).toBe(b.picture);
      expect(PLANS[l - 1].pool).toContain(a.picture);
      seen.add(a.picture);
    }
    expect(seen.size).toBe(PLANS[l - 1].pool.length);
  }
});

it('the alternative wall covers are exactly the same square with no internal overlap', () => {
  const b = buildFor(7, new Rng(1));
  expect(b.covers).toEqual([
    [0, 1],
    [0, 2, 3],
  ]);
  const inside = (poly: number[][], x: number, y: number) => {
    const signs = poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length];
      return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    });
    return signs.every((v) => v >= 0) || signs.every((v) => v <= 0);
  };
  const square = world(b.targets[1]),
    triangles = [world(b.targets[2]), world(b.targets[3])];
  expect(overlap(triangles[0], triangles[1])).toBe(false);
  for (let x = -100; x <= 100; x += 7)
    for (let y = -20; y <= 160; y += 7)
      expect(
        triangles.some((t) => inside(t, x, y)),
        `cover ${x},${y}`,
      ).toBe(inside(square, x, y));
});
it('every accepted alternative partial build completes without overlapping a wall or contradicting help', () => {
  const b = buildFor(7, new Rng(1));
  for (let mask = 0; mask < 16; mask++) {
    const filled = b.targets.map((_, i) => !!(mask & (1 << i))),
      covers = viableCovers(b, filled);
    if (!covers.length) continue;
    const blocked = unavailableSlots(b, filled),
      complete = completedCover(b, filled);
    expect(!!complete).toBe(covers.some((c) => c.every((i) => filled[i])));
    if (complete) continue;
    const hint = coverHint(b, filled);
    expect(blocked[hint]).toBe(false);
    for (let i = 0; i < 4; i++)
      if (!blocked[i]) {
        const next = [...filled];
        next[i] = true;
        expect(viableCovers(b, next).length).toBeGreaterThan(0);
      }
    const next = [...filled];
    let steps = 0;
    while (!completedCover(b, next) && steps++ < 4) next[coverHint(b, next)] = true;
    expect(completedCover(b, next)).toBeDefined();
  }
  expect(coverHint(b, [false, false, false, false])).toBe(1);
  expect(unavailableSlots(b, [false, true, false, false])).toEqual([false, true, true, true]);
  expect(unavailableSlots(b, [false, false, true, false])).toEqual([false, true, true, false]);
});
it('seeded trays and the ghost finger can finish either cover in any placement order', () => {
  const b = buildFor(7, new Rng(1));
  for (let seed = 1; seed <= 60; seed++)
    for (const cover of b.covers!) {
      const tray = makePieces(b, new Rng(seed)),
        filled = b.targets.map(() => false);
      for (const i of new Rng(seed).shuffle([...cover])) {
        const t = b.targets[i],
          piece = tray.find((p) => p.shape === t.shape)!;
        tray.splice(tray.indexOf(piece), 1);
        piece.turns = t.turns;
        const j = targetFor(piece, t.x, t.y, b.targets, unavailableSlots(b, filled));
        expect(j).toBe(i);
        filled[j] = true;
      }
      expect(completedCover(b, filled)).toEqual(cover);
      expect(tray.length).toBe(4 - cover.length);
    }
});

it('repair rounds have one visible mismatch, distinct selectable centers and free-turn recovery at every seed/picture', () => {
  for (const id of PLANS[7].pool)
    for (let seed = 1; seed <= 60; seed++) {
      const b = { targets: PICTURES[id] },
        pieces = makeRepair(b, new Rng(seed));
      expect(repairMismatches(b.targets, pieces)).toHaveLength(1);
      b.targets.forEach((a, i) =>
        b.targets.forEach((c, j) => {
          if (i !== j) expect(Math.hypot(a.x - c.x, a.y - c.y)).toBeGreaterThanOrEqual(100);
        }),
      );
      const first = repairMismatches(b.targets, pieces)[0];
      expect(repairAction(b.targets, pieces, null)).toEqual({ pick: first });
      let selected: number | null = null;
      for (let k = 0; k < 20; k++) {
        const a = repairAction(b.targets, pieces, selected);
        if ('check' in a) break;
        if ('pick' in a) selected = a.pick;
        else pieces[selected!].turns = (pieces[selected!].turns + 1) % 4;
      }
      expect(repairMismatches(b.targets, pieces)).toEqual([]);
      expect(repairAction(b.targets, pieces, selected)).toEqual({ check: true });
      // A player may change a correct piece and restore it; four turns undo a cycle.
      const original = pieces[0].turns;
      for (let k = 0; k < 4; k++) pieces[0].turns = (pieces[0].turns + 1) % 4;
      expect(pieces[0].turns).toBe(original);
    }
});
it('repair help follows actual mismatches even after changing more than one piece', () => {
  const targets = PICTURES.sailboat,
    pieces = targets.map((t) => ({ shape: t.shape, turns: (t.turns + 1) % 4 }));
  expect(repairMismatches(targets, pieces)).toEqual([0, 1]);
  pieces[0].turns = targets[0].turns;
  expect(repairAction(targets, pieces, 0)).toEqual({ pick: 1 });
  expect(repairMismatches(targets, pieces)).toEqual([1]);
});

// A broom's handle ends at the brush tip: no gap, overlap, or extra piece.
it('the two-piece broom joins its handle to its brush and belongs only to the early pools', () => {
  const [handle, brush] = PICTURES.broom,
    h = world(handle),
    b = world(brush);
  expect(handle.shape).toBe('rectangle');
  expect(brush.shape).toBe('roof');
  expect(Math.max(...h.map((p) => p[1]))).toBe(Math.min(...b.map((p) => p[1])));
  expect(b).toContainEqual([0, 30]);
  expect(h.some(([x, y]) => x < 0 && y === 30)).toBe(true);
  expect(h.some(([x, y]) => x > 0 && y === 30)).toBe(true);
  expect(overlap(h, b)).toBe(false);
  expect(
    [...h, ...b].every(
      ([x, y]) => Math.abs(x) <= PICTURE_BOX.x && y >= PICTURE_BOX.top && y <= PICTURE_BOX.bottom,
    ),
  ).toBe(true);
  expect(PLANS.flatMap((p, i) => (p.pool.includes('broom') ? [i + 1] : []))).toEqual([1, 2, 3, 10, 11]);
  // Every seeded tray, its useful hint and real quarter-turn bot path are
  // exercised above for every pool entry; low levels require zero turns.
});

// The farmhouse's shed leans on the house: its wall meets the house wall, its sloped roof stands on the shed and
// against the house's eave, and the slope falls away from the house.
it('the four-piece farmhouse joins its shed to the house and belongs to levels 5 and 6', () => {
  const [wall, roof, shed, slope] = PICTURES.farmhouse.map(world),
    xs = (p: number[][]) => p.map(([x]) => x),
    ys = (p: number[][]) => p.map(([, y]) => y);
  expect(PICTURES.farmhouse.map((t) => t.shape)).toEqual(['square', 'roof', 'rectangle', 'triangle']);
  // The roof sits on the house wall; the shed shares the wall's right edge and its floor.
  expect(Math.max(...ys(roof))).toBe(Math.min(...ys(wall)));
  expect(Math.min(...xs(shed))).toBe(Math.max(...xs(wall)));
  expect(Math.max(...ys(shed))).toBe(Math.max(...ys(wall)));
  // The slope stands on the shed, its upright side at the eave's corner, high by the house and low away from it.
  expect(Math.max(...ys(slope))).toBe(Math.min(...ys(shed)));
  expect(Math.min(...xs(slope))).toBe(Math.max(...xs(roof)));
  const top = slope.find(([, y]) => y === Math.min(...ys(slope)))!;
  expect(top[0]).toBe(Math.min(...xs(slope)));
  expect(PLANS.flatMap((p, i) => (p.pool.includes('farmhouse') ? [i + 1] : []))).toEqual([5, 6]);
});

it('a flip makes a mirror that no turn can, and only the parallelogram needs one', () => {
  const lean = { shape: 'parallelogram', turns: 0 } as const;
  const mirrored = { ...lean, flip: true };
  for (let k = 0; k < 4; k++) expect(looksSame({ ...lean, turns: k }, mirrored)).toBe(false);
  expect(looksSame({ ...mirrored, flip: false }, lean)).toBe(true);
  expect(looksSame({ ...mirrored, turns: 2 }, { ...mirrored })).toBe(true);
  // A symmetric shape looks the same flipped; a flipped roof still points up.
  expect(looksSame({ shape: 'roof', turns: 0, flip: true }, { shape: 'roof', turns: 0 })).toBe(true);
  expect(looksSame({ shape: 'square', turns: 1, flip: true }, { shape: 'square', turns: 0 })).toBe(true);
  expect(looksSame({ shape: 'roof', turns: 0 }, { shape: 'hull', turns: 0 })).toBe(false);
});
it('level 9 rounds have one wrong parallelogram, always fixable, and the bot flips only when a flip is needed', () => {
  const plan = PLANS[8];
  expect(plan.flip && plan.repair && plan.rotate).toBe(true);
  const seen = new Set<string>();
  for (const id of plan.pool) {
    const targets = PICTURES[id] as readonly Target[];
    expect(targets.filter((t) => t.shape === 'parallelogram')).toHaveLength(1);
    for (let seed = 1; seed <= 60; seed++) {
      const pieces = makeFlipRepair({ targets }, new Rng(seed)),
        first = repairMismatches(targets, pieces);
      expect(first).toHaveLength(1);
      expect(targets[first[0]].shape).toBe('parallelogram');
      seen.add(`${pieces[first[0]].flip ? 'flip' : 'plain'}${pieces[first[0]].turns % 2}`);
      let selected: number | null = null,
        flips = 0;
      for (let k = 0; k < 10; k++) {
        const a = repairAction(targets, pieces, selected);
        if ('check' in a) break;
        if ('pick' in a) selected = a.pick;
        else if ('flip' in a) {
          flips++;
          pieces[selected!].flip = !pieces[selected!].flip;
        } else pieces[selected!].turns = (pieces[selected!].turns + 1) % 4;
      }
      expect(repairMismatches(targets, pieces)).toEqual([]);
      expect(repairAction(targets, pieces, selected)).toEqual({ check: true });
      expect(flips).toBeLessThanOrEqual(1);
    }
  }
  // Mirrored (either parity) and plainly turned a quarter all occur, so both buttons are needed across rounds.
  expect([...seen].sort()).toEqual(['flip0', 'flip1', 'plain1']);
  expect(fixFor({ shape: 'parallelogram', turns: 1 }, { shape: 'parallelogram', turns: 0 })).toEqual({
    flip: false,
    turns: 1,
  });
});

it('one piece home (level 10): one piece is already placed, the other is the tray, upright and ready to go home', () => {
  const plan = PLANS[9];
  expect(plan.onePiece).toBe(true);
  expect(plan.rotate).toBe(false);
  // Level 1's pictures: two big shapes, each already the right way up.
  expect(plan.pool).toEqual(PLANS[0].pool);
  const missing = new Set<string>();
  for (let seed = 1; seed <= 80; seed++) {
    const b = buildFor(10, new Rng(seed));
    expect(b.targets).toHaveLength(2);
    expect(b.preset).toHaveLength(1);
    const pieces = makePieces(b, new Rng(seed));
    expect(pieces).toHaveLength(1);
    const open = b.targets.findIndex((_, i) => !b.preset!.includes(i));
    expect(pieces[0]).toEqual({ shape: b.targets[open].shape, turns: b.targets[open].turns });
    missing.add(`${b.picture}:${open}`);
  }
  // Either of a picture's two shapes can be the one left to place.
  expect(missing.size).toBeGreaterThan(plan.pool.length);
});
it('one piece home: any drop within 110 of the shadow places the piece, and no drop anywhere is a miss', () => {
  for (const id of PLANS[9].pool) {
    const targets = PICTURES[id] as readonly Target[];
    for (const open of [0, 1]) {
      const filled = targets.map((_, i) => i !== open),
        t = targets[open],
        piece = { shape: t.shape, turns: t.turns },
        build = { targets, onePiece: true };
      for (let a = 0; a < 24; a++) {
        const ang = (a * Math.PI) / 12;
        for (const r of [0, 40, 80, 105, SNAP_HOME - 1]) {
          const x = t.x + r * Math.cos(ang),
            y = t.y + r * Math.sin(ang);
          expect(targetFor(piece, x, y, targets, filled, SNAP_HOME), `${id} ${open} r${r}`).toBe(open);
        }
        for (const r of [SNAP_HOME + 1, 150, 200, 400]) {
          const x = t.x + r * Math.cos(ang),
            y = t.y + r * Math.sin(ang);
          expect(targetFor(piece, x, y, targets, filled, SNAP_HOME)).toBe(-1);
          expect(isMiss(build, x, y, filled)).toBe(false);
        }
      }
    }
  }
  // The usual rounds keep their reach and their miss ring.
  const house = PICTURES.house as readonly Target[];
  expect(targetFor({ shape: 'square', turns: 0 }, house[0].x + 90, house[0].y, house, [false, false])).toBe(
    -1,
  );
  expect(isMiss({ targets: house }, house[0].x + 90, house[0].y, [false, false])).toBe(true);
});
it('one piece home and pick the missing piece play first at toddler only, and carried into another band start it at its easiest level', () => {
  expect(levelsInOrder(LEVELS.toddler!)).toEqual([10, 11, 1, 2]);
  expect(firstLevel(LEVELS.toddler!, tangramTown.entryLevels)).toBe(10);
  for (const band of ['preschool', 'prek', 'school'] as const)
    for (const entry of [10, 11]) {
      expect(levelsInOrder(LEVELS[band]!)).not.toContain(entry);
      expect(landing(entry, LEVELS[band]!, tangramTown.entryLevels)).toBe(levelsInOrder(LEVELS[band]!)[0]);
    }
});
it('pick the missing piece (level 11): one open slot, the right piece and one plainly different wrong one in the tray', () => {
  const plan = PLANS[10];
  expect(plan.pick).toBe(true);
  expect(plan.onePiece).toBeFalsy();
  expect(plan.rotate).toBe(false);
  expect(plan.pool).toEqual(PLANS[0].pool);
  const seen = new Set<string>();
  for (let seed = 1; seed <= 120; seed++) {
    const b = buildFor(11, new Rng(seed));
    expect(b.targets).toHaveLength(2);
    expect(b.preset).toHaveLength(1);
    const open = b.targets.findIndex((_, i) => !b.preset!.includes(i)),
      slot = b.targets[open];
    const pieces = makePieces(b, new Rng(seed));
    expect(pieces).toHaveLength(2);
    // The right piece, upright, and the wrong one, never the same shape, a look-alike or the school band's mirror piece.
    expect(pieces).toContainEqual({ shape: slot.shape, turns: slot.turns });
    const wrong = pieces.find((p) => p.shape !== slot.shape)!;
    expect(wrong).toEqual(b.decoy);
    expect(DECOYS[slot.shape as keyof typeof DECOYS]).toContain(wrong.shape);
    expect(wrong.shape).not.toBe('parallelogram');
    const pair = [slot.shape, wrong.shape].sort().join('+');
    expect(['roof+triangle', 'hull+rectangle']).not.toContain(pair);
    seen.add(`${b.picture}:${open}:${wrong.shape}`);
  }
  // Either shape of each picture can be the missing one, with more than one wrong shape across rounds.
  expect(seen.size).toBeGreaterThan(2 * plan.pool.length);
});
it('pick the missing piece: the wrong piece never fits the open slot at any turn; dropped there it is a miss, and the right piece still snaps from 110', () => {
  for (const id of PLANS[10].pool) {
    const targets = PICTURES[id] as readonly Target[];
    for (const open of [0, 1]) {
      const filled = targets.map((_, i) => i !== open),
        t = targets[open],
        build = { targets, pick: true };
      for (const shape of DECOYS[t.shape as keyof typeof DECOYS])
        for (let turns = 0; turns < 4; turns++)
          for (const [dx, dy] of [
            [0, 0],
            [30, -20],
            [-60, 40],
          ]) {
            expect(targetFor({ shape, turns }, t.x + dx, t.y + dy, targets, filled, SNAP_HOME)).toBe(-1);
            expect(isMiss(build, t.x + dx, t.y + dy, filled), `${id} ${open} ${shape}`).toBe(true);
          }
      // Nothing that fits is ever pointed at for the wrong piece; the right piece's hint is the open slot.
      expect(hintFor({ shape: DECOYS[t.shape as keyof typeof DECOYS][0], turns: 0 }, targets, filled)).toBe(
        -1,
      );
      expect(hintFor({ shape: t.shape, turns: t.turns }, targets, filled)).toBe(open);
      for (const r of [0, 60, 105, SNAP_HOME - 1])
        expect(targetFor({ shape: t.shape, turns: t.turns }, t.x + r, t.y, targets, filled, SNAP_HOME)).toBe(
          open,
        );
      // A drop far from the shadow is never a miss, whichever piece it is.
      expect(isMiss(build, t.x + 300, t.y + 300, filled)).toBe(false);
    }
  }
});
