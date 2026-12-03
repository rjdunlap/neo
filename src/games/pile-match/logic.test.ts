import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { cpuNow } from '../../test-support/cpu-time';
import { computeView } from '../../engine/view';
import { landing, levelsInOrder, rangeFor, stepLevel } from '../../progress/difficulty';
import {
  accepted,
  askedKind,
  assign,
  budget,
  clearable,
  covers,
  dropDelay,
  dropEnd,
  ENTRY_LEVELS,
  free,
  freePieces,
  fullMask,
  HIT,
  hintFor,
  BASE_COLOURS,
  BASE_KINDS,
  colourOf,
  COLOUR_PAIRS,
  KINDS,
  LOOK_SILHOUETTES,
  silhouetteOf,
  LEVEL1_SECOND,
  LEVELS,
  LOOKS,
  lookFor,
  makeBoard,
  pieceAt,
  pileLayout,
  PLANS,
  planFor,
  present,
  putBack,
  RADIUS,
  SLOT_H,
  SLOT_W,
  take,
  tray,
  trayPieces,
  trayTotal,
  type Board,
} from './logic';
import { SHAPES } from './shapes';
import { VOICE } from './voice';

const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};

/** Random play from a fresh board, put-backs included; returns every mask it passed through. */
function wander(board: Board, t: number, rng: Rng, steps: number, asked = false): number[] {
  let mask = fullMask(board.cells.length);
  const seen = [mask];
  for (let s = 0; s < steps && mask; s++) {
    const back = trayPieces(board, mask);
    if (!asked && back.length && rng.chance(0.25)) {
      mask = putBack(board, mask, rng.pick(back))!;
    } else {
      const a = asked ? askedKind(board, mask) : undefined;
      const options = freePieces(board.cells, mask)
        .map((i) => take(board, mask, i, t, a))
        .filter(accepted);
      if (!options.length) break;
      mask = rng.pick(options).mask;
    }
    seen.push(mask);
  }
  return seen;
}

/** Follow hints alone (put-backs included) and count the taps until the heap is clear. */
function followHints(board: Board, mask: number, t: number, cap?: number): number {
  let fallback = false,
    taps = 0;
  while (mask) {
    const h = hintFor(board, mask, t, { fallback, cap });
    if (!h) throw new Error('no hint on an uncleared heap');
    fallback = h.fallback;
    if ('back' in h) mask = putBack(board, mask, h.back)!;
    else {
      const r = take(board, mask, h.take, t);
      if (!accepted(r)) throw new Error(`hint refused: ${r.refused}`);
      mask = r.mask;
    }
    if (++taps > 200) throw new Error('hints loop');
  }
  return taps;
}

describe('Pile Match rules', () => {
  it('a piece under anything present is not free, and taking pieces never covers a free one', () => {
    const rng = new Rng(3);
    for (const shapes of Object.values(SHAPES))
      for (const cells of shapes) {
        for (let k = 0; k < 40; k++) {
          const mask = rng.int(0, fullMask(cells.length));
          cells.forEach((c, i) => {
            const blocked = cells.some((d, j) => j !== i && present(mask, j) && covers(d, c));
            expect(free(cells, mask, i)).toBe(present(mask, i) && !blocked);
            if (!free(cells, mask, i)) return;
            const fewer = mask & rng.int(0, fullMask(cells.length));
            if (present(fewer, i)) expect(free(cells, fewer, i)).toBe(true);
          });
        }
      }
  });

  it('take refuses covered pieces, other kinds when asked and a full tray, and three of a kind pop', () => {
    const board = makeBoard(4, new Rng(11));
    const full = fullMask(board.cells.length);
    const covered = board.cells.findIndex((_, i) => !free(board.cells, full, i));
    expect(take(board, full, covered, 5)).toEqual({ refused: 'covered' });
    const open = freePieces(board.cells, full)[0];
    const other = (board.kinds[open] + 1) % KINDS.length;
    expect(take(board, full, open, 5, other)).toEqual({ refused: 'wrong-kind' });
    const rng = new Rng(5);
    for (let s = 0; s < 200; s++) {
      const b = makeBoard(rng.int(3, 8), rng);
      for (const mask of wander(b, 5, rng, 60)) {
        expect(trayTotal(b, mask)).toBeLessThanOrEqual(5);
        const counts = tray(b, mask);
        for (const i of freePieces(b.cells, mask)) {
          const r = take(b, mask, i, 5);
          if (counts[b.kinds[i]] === 2) expect(r).toEqual({ mask: mask & ~(1 << i), pop: b.kinds[i] });
          else if (trayTotal(b, mask) >= 5) expect(r).toEqual({ refused: 'full' });
          if (accepted(r)) expect(putBack(b, r.mask, i) ?? r.mask).toBe(r.pop === null ? mask : r.mask);
        }
      }
    }
  });

  it('the tray is what was taken, mod 3, and a popped kind cannot be put back', () => {
    const b = makeBoard(5, new Rng(8));
    let mask = fullMask(b.cells.length);
    const route = b.route;
    for (const i of route.slice(0, 3)) mask = (take(b, mask, i, 5) as { mask: number }).mask;
    expect(trayTotal(b, mask)).toBe(0);
    expect(putBack(b, mask, route[0])).toBeNull();
    mask = (take(b, mask, route[3], 5) as { mask: number }).mask;
    expect(trayPieces(b, mask)).toEqual([route[3]]);
    expect(putBack(b, mask, route[3])).toBe(mask | (1 << route[3]));
  });

  it('every frozen shape matches its plan, lies on its grid and has a clearing route', () => {
    for (const plan of PLANS) {
      const shapes = SHAPES[plan.id];
      expect(shapes.length).toBe(10);
      for (const cells of shapes) {
        expect(cells.length).toBe(plan.pieces);
        expect(cells.length).toBeLessThanOrEqual(24);
        expect(new Set(cells.map((c) => c.z)).size).toBe(plan.layers);
        for (const c of cells) {
          const off = c.z % 2 ? 0.5 : 0;
          expect(Number.isInteger(c.x - off) && Number.isInteger(c.y - off)).toBe(true);
          expect(c.x >= 0 && c.x <= 4 && c.y >= 0 && c.y <= 2).toBe(true);
          // An upper piece rests on something on the layer below it.
          if (c.z > 0) expect(cells.some((d) => d.z === c.z - 1 && covers(c, d))).toBe(true);
        }
        cells.forEach((a, i) =>
          cells.forEach((b, j) => {
            if (i < j && a.z === b.z) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(1);
          }),
        );
      }
    }
  });

  it('every dealt board has three of each kind, distinct kinds, and clears along its route with a three-slot tray', () => {
    const rng = new Rng(21);
    for (const plan of PLANS)
      for (let s = 0; s < 60; s++) {
        const b = makeBoard(plan.id, rng);
        const counts = new Map<number, number>();
        b.kinds.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1));
        expect(counts.size).toBe(plan.kinds);
        for (const n of counts.values()) expect(n).toBe(3);
        let mask = fullMask(b.cells.length);
        for (const i of b.route) {
          const r = take(b, mask, i, 3);
          expect(accepted(r)).toBe(true);
          mask = (r as { mask: number }).mask;
          expect(trayTotal(b, mask)).toBeLessThanOrEqual(2);
        }
        expect(mask).toBe(0);
      }
  });

  it('no shape repeats within a level, levels 1 and 3, 2 and 4, 2 and 11, 4 and 11 share none, and 9 reuses 7', () => {
    // A shape is its cells moved to the corner, since the layout centres every heap.
    const key = (cells: readonly { x: number; y: number; z: number }[]) => {
      const x0 = Math.min(...cells.map((c) => c.x)),
        y0 = Math.min(...cells.map((c) => c.y));
      return cells
        .map((c) => `${c.x - x0},${c.y - y0},${c.z}`)
        .sort()
        .join(' ');
    };
    const keys = (id: number) => SHAPES[id].map(key);
    for (const plan of PLANS) expect(new Set(keys(plan.id)).size).toBe(SHAPES[plan.id].length);
    expect(keys(9)).toEqual(keys(7));
    expect(keys(10)).toEqual(keys(5));
    for (const [a, b] of [
      [1, 3],
      [2, 4],
      [2, 11],
      [4, 11],
    ])
      expect(keys(a).filter((k) => keys(b).includes(k))).toEqual([]);
  });

  it('the same seed deals the same board, and level 1 asks for apples, then a seeded shell, toy duck or leaf', () => {
    expect(makeBoard(6, new Rng(77))).toEqual(makeBoard(6, new Rng(77)));
    const seconds = new Set<string>();
    for (let s = 0; s < 40; s++) {
      const b = makeBoard(1, new Rng(s));
      const full = fullMask(b.cells.length);
      expect(KINDS[askedKind(b, full)!]).toBe('apple');
      let mask = full;
      for (const i of b.route.slice(0, 3)) mask &= ~(1 << i);
      const second = askedKind(b, mask)!;
      expect(LEVEL1_SECOND as readonly number[]).toContain(second);
      seconds.add(KINDS[second]);
    }
    expect([...seconds].sort()).toEqual(['duck', 'leaf', 'shell']);
  });

  it('each look comes from the seed; levels 1 and 2 keep the meadow and every look turns up from level 3', () => {
    for (let s = 0; s < 20; s++) {
      expect(lookFor(1, new Rng(s))).toBe('meadow');
      expect(lookFor(2, new Rng(s))).toBe('meadow');
      expect(lookFor(5, new Rng(s))).toBe(lookFor(5, new Rng(s)));
    }
    for (const level of [3, 4, 5, 6, 7, 8]) {
      const seen = new Set(Array.from({ length: 40 }, (_, s) => lookFor(level, new Rng(s))));
      expect([...seen].sort()).toEqual([...LOOKS].sort());
    }
  });

  it('the windy drop-in lands the bottom layer first and is over in under a second', () => {
    for (const plan of PLANS)
      for (const cells of SHAPES[plan.id]) {
        const order = cells.map((_, i) => i).sort((a, b) => dropDelay(cells, a) - dropDelay(cells, b));
        for (let n = 1; n < order.length; n++)
          expect(cells[order[n]].z).toBeGreaterThanOrEqual(cells[order[n - 1]].z);
        cells.forEach((a, i) =>
          cells.forEach((b, j) => {
            if (covers(a, b)) expect(dropDelay(cells, i)).toBeGreaterThan(dropDelay(cells, j));
          }),
        );
        expect(dropEnd(cells)).toBeLessThan(1);
      }
  });

  it('levels 3 and 11 can never fill their tray; from level 4 a full tray is reachable', () => {
    const reach = (b: Board, t: number) => {
      const seen = new Set<number>(),
        stack = [fullMask(b.cells.length)];
      let full = false;
      while (stack.length) {
        const m = stack.pop()!;
        if (seen.has(m)) continue;
        seen.add(m);
        for (const i of freePieces(b.cells, m)) {
          const r = take(b, m, i, t);
          if (accepted(r)) stack.push(r.mask);
          else if (r.refused === 'full') full = true;
        }
        for (const i of trayPieces(b, m)) stack.push(putBack(b, m, i)!);
      }
      return full;
    };
    const rng = new Rng(2);
    for (let s = 0; s < 40; s++) expect(reach(makeBoard(3, rng), 5)).toBe(false);
    // Every level 11 shape with both kinds on every route: two kinds hold at most two each, four of five places.
    for (const cells of SHAPES[11])
      for (let s = 0; s < 10; s++) expect(reach(assign(cells, [0, 1], rng), 5)).toBe(false);
    for (const level of [4, 5])
      expect(Array.from({ length: 20 }, () => reach(makeBoard(level, rng), 5)).some(Boolean)).toBe(true);
    expect(Array.from({ length: 10 }, () => reach(makeBoard(9, rng), 4)).some(Boolean)).toBe(true);
  });

  it('level 9 is the level 7 heap with a four-place tray, and every board clears along its route', () => {
    const [seven, nine] = [planFor(7), planFor(9)];
    expect([nine.pieces, nine.kinds, nine.layers, nine.tray, nine.count]).toEqual([
      seven.pieces,
      seven.kinds,
      seven.layers,
      4,
      true,
    ]);
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 5, max: 10 });
    const rng = new Rng(9);
    for (let s = 0; s < 40; s++) {
      const b = makeBoard(9, rng);
      let m = fullMask(b.cells.length);
      for (const i of b.route) {
        const r = take(b, m, i, 4);
        expect(accepted(r)).toBe(true);
        m = (r as { mask: number }).mask;
        expect(trayTotal(b, m)).toBeLessThanOrEqual(2);
      }
      expect(m).toBe(0);
    }
  });

  it('in asked mode the asked kind always has a free piece', () => {
    const rng = new Rng(13);
    for (const level of [1, 2])
      for (let s = 0; s < 100; s++) {
        const b = makeBoard(level, rng);
        for (const mask of wander(b, 3, rng, 20, true)) {
          if (!mask) continue;
          const a = askedKind(b, mask)!;
          expect(b.cells.some((_, i) => b.kinds[i] === a && free(b.cells, mask, i))).toBe(true);
          expect(hintFor(b, mask, 3, { asked: a })).not.toBeNull();
        }
      }
  });

  it('hints are legal, keep the heap clearable, and clear it without looping', () => {
    const rng = new Rng(31);
    for (const plan of PLANS.filter((p) => !p.asked))
      for (let s = 0; s < 12; s++) {
        const b = makeBoard(plan.id, rng);
        for (const mask of wander(b, plan.tray, rng, plan.pieces * 2).filter((_, k) => k % 3 === 0)) {
          if (!mask) continue;
          const h = hintFor(b, mask, plan.tray)!;
          if ('take' in h) {
            const r = take(b, mask, h.take, plan.tray);
            expect(accepted(r)).toBe(true);
            if (!h.fallback) expect(clearable(b, (r as { mask: number }).mask, plan.tray)).toBe(true);
          } else expect(trayPieces(b, mask)).toContain(h.back);
          if (
            trayTotal(b, mask) === plan.tray &&
            !freePieces(b.cells, mask).some((i) => tray(b, mask)[b.kinds[i]] === 2)
          ) {
            expect('back' in h).toBe(true);
          }
          expect(followHints(b, mask, plan.tray)).toBeLessThanOrEqual(plan.pieces + 2 * plan.tray);
        }
      }
  });

  it('putting back the whole tray always leaves a heap that clears along the route, and the fallback alone clears every board', () => {
    const rng = new Rng(41);
    for (const plan of PLANS.filter((p) => !p.asked))
      for (let s = 0; s < 12; s++) {
        const b = makeBoard(plan.id, rng);
        for (const mask of wander(b, plan.tray, rng, plan.pieces * 2)) {
          let m = mask;
          for (const i of trayPieces(b, m)) m = putBack(b, m, i)!;
          for (const i of b.route.filter((r) => present(m, r))) {
            const r = take(b, m, i, 3);
            expect(accepted(r)).toBe(true);
            m = (r as { mask: number }).mask;
          }
          expect(m).toBe(0);
        }
        for (const mask of wander(b, plan.tray, rng, plan.pieces * 2))
          expect(followHints(b, mask, plan.tray, 0)).toBeLessThanOrEqual(plan.pieces + plan.tray);
      }
  });

  it('the level-8 and level-9 hint searches stay quick, and a capped search returns the fallback rather than nothing', () => {
    const rng = new Rng(51);
    for (const plan of [planFor(8), planFor(9)]) {
      let worst = 0;
      for (let s = 0; s < 30; s++) {
        const b = makeBoard(plan.id, rng);
        for (const mask of wander(b, plan.tray, rng, 40).filter((_, k) => k % 5 === 0)) {
          const t0 = cpuNow();
          hintFor(b, mask, plan.tray);
          worst = Math.max(worst, cpuNow() - t0);
          if (mask) expect(followHints(b, mask, plan.tray, 0)).toBeLessThanOrEqual(plan.pieces + plan.tray);
        }
      }
      console.log(`Pile Match level-${plan.id} worst hint: ${worst.toFixed(1)} ms`);
      expect(worst).toBeLessThan(250);
    }
    expect(clearable(makeBoard(8, new Rng(1)), fullMask(24), 5, budget(1))).toBeNull();
  });

  it('lays out at every view: pieces 100+ across, free hit areas apart, tray slots 104 × 120, clear of the pet', () => {
    for (const [name, v] of Object.entries(VIEWS))
      for (const plan of PLANS)
        for (const cells of SHAPES[plan.id]) {
          const L = pileLayout(cells, plan.tray, plan.asked, v);
          expect(L.scale, name).toBe(1);
          expect(2 * RADIUS * L.scale).toBeGreaterThanOrEqual(100);
          for (const p of L.pieces) {
            expect(p.x - RADIUS >= 150 && p.x + RADIUS <= v.w - 40, `${name} level ${plan.id}`).toBe(true);
            expect(p.y - RADIUS >= 120 && p.y + RADIUS <= L.slots[0].y - 20, `${name} level ${plan.id}`).toBe(
              true,
            );
          }
          const rects = [...L.slots, L.basket, ...(L.tag ? [L.tag] : [])];
          for (const r of rects) expect(r.x >= 150 && r.x + r.w <= v.w - 40 && r.y + r.h <= v.h).toBe(true);
          for (const s of L.slots) expect([s.w, s.h]).toEqual([SLOT_W, SLOT_H]);
          // Free pieces never share a hit area: two that are both free are at least 120 apart.
          const rng = new Rng(plan.id);
          const b = assign(
            cells,
            Array.from({ length: cells.length / 3 }, (_, k) => k),
            rng,
          );
          for (let k = 0; k < 20; k++) {
            const mask = rng.int(0, fullMask(cells.length));
            const open = freePieces(cells, mask);
            open.forEach((i) =>
              open.forEach((j) => {
                if (i < j)
                  expect(
                    Math.hypot(L.pieces[i].x - L.pieces[j].x, L.pieces[i].y - L.pieces[j].y),
                  ).toBeGreaterThanOrEqual(2 * HIT - 1e-9);
              }),
            );
            for (const i of open)
              expect(pieceAt(b, mask, L, L.pieces[i].x + 30, L.pieces[i].y - 30)).toEqual({ i, free: true });
          }
        }
  });

  it('level 11 is a little pile of two kinds, four on the grass and two on top, between 3 and 4', () => {
    const p = planFor(11);
    expect([p.pieces, p.kinds, p.layers, p.tray, p.asked, p.count, p.freePlay]).toEqual([
      6,
      2,
      2,
      5,
      false,
      false,
      true,
    ]);
    expect(PLANS.filter((q) => q.freePlay).map((q) => q.id)).toEqual([3, 11]);
    for (const cells of SHAPES[11])
      expect([0, 1].map((z) => cells.filter((c) => c.z === z).length)).toEqual([4, 2]);
    expect(levelsInOrder(rangeFor(LEVELS, 'preschool'))).toEqual([1, 2, 3, 11, 4]);
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).toEqual([3, 11, 4, 5, 6]);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).toEqual([5, 6, 7, 8, 9, 10]);
    expect(stepLevel(3, 1, rangeFor(LEVELS, 'preschool'))).toBe(11);
    expect(stepLevel(11, 1, rangeFor(LEVELS, 'prek'))).toBe(4);
    expect(stepLevel(4, -1, rangeFor(LEVELS, 'prek'))).toBe(11);
    // Carried into school (a birthday, a pin), the easy level starts school at its easiest, not its hardest.
    expect(landing(11, rangeFor(LEVELS, 'school'), ENTRY_LEVELS)).toBe(5);
    expect(landing(11, rangeFor(LEVELS, 'prek'), ENTRY_LEVELS)).toBe(11);
    // The other levels keep their plans.
    expect(planFor(4).name).toBe('A little heap, a little tray');
    expect(planFor(9).name).toBe('A smaller tray');
  });

  it('every kind has its outline, colour and both voice lines; the first ten keep their names', () => {
    expect(KINDS.slice(0, 8)).toEqual([
      'shell',
      'acorn',
      'apple',
      'star',
      'leaf',
      'duck',
      'flower',
      'mushroom',
    ]);
    expect(KINDS.slice(8, 10)).toEqual(['feather', 'sock']);
    expect(new Set(KINDS).size).toBe(KINDS.length);
    expect(new Set(BASE_COLOURS).size).toBe(BASE_KINDS.length);
    KINDS.forEach((name, k) => {
      expect(silhouetteOf(k)).toBeLessThan(BASE_KINDS.length);
      expect(colourOf(k)).toBeTruthy();
      if (k < BASE_KINDS.length) expect([silhouetteOf(k), colourOf(k)]).toEqual([k, BASE_COLOURS[k]]);
      else expect(name).toBe(`${colourOf(k)}-${BASE_KINDS[silhouetteOf(k)]}`);
      expect(VOICE).toHaveProperty([`pile.find.${name}`]);
      expect(VOICE).toHaveProperty([`pile.this-is.${name}`]);
    });
  });

  it('below level 10 no two kinds on a board share a colour or an outline', () => {
    const rng = new Rng(31);
    const seen = new Set<number>();
    for (const plan of PLANS.filter((p) => !p.lookAlike))
      for (let s = 0; s < 80; s++) {
        const kinds = [...new Set(makeBoard(plan.id, rng).kinds)];
        kinds.forEach((k) => seen.add(k));
        expect(kinds.every((k) => k < BASE_KINDS.length)).toBe(true);
        expect(new Set(kinds.map(colourOf)).size).toBe(kinds.length);
        expect(new Set(kinds.map(silhouetteOf)).size).toBe(kinds.length);
      }
    // The feather and the sock turn up on ordinary heaps.
    expect([...seen].sort((a, b) => a - b)).toEqual(BASE_KINDS.map((_, k) => k));
  });

  it('level 10 is a 2 × 2 of outline × colour from the safe pairs, after 9 in school', () => {
    const p = planFor(10);
    expect([p.name, p.pieces, p.kinds, p.layers, p.tray, p.asked, p.count, p.freePlay, p.lookAlike]).toEqual([
      'Look closely',
      12,
      4,
      2,
      5,
      false,
      false,
      false,
      true,
    ]);
    expect(PLANS.filter((q) => q.lookAlike).map((q) => q.id)).toEqual([10]);
    const pairs = COLOUR_PAIRS.map((q) => [...q].sort().join());
    expect(pairs).not.toContain(['green', 'red'].join());
    const rng = new Rng(41);
    const silhouettes = new Set<number>(),
      colours = new Set<string>();
    for (let s = 0; s < 200; s++) {
      const b = makeBoard(10, rng);
      const kinds = [...new Set(b.kinds)];
      expect(kinds.length).toBe(4);
      const shapes = [...new Set(kinds.map(silhouetteOf))],
        hues = [...new Set(kinds.map(colourOf))];
      expect(shapes.length).toBe(2);
      expect(hues.length).toBe(2);
      expect(pairs).toContain([...hues].sort().join());
      // Every outline comes in both colours, so each kind differs from exactly two others in one feature.
      for (const a of kinds) {
        expect(LOOK_SILHOUETTES as readonly number[]).toContain(silhouetteOf(a));
        const one = kinds.filter(
          (b) => (silhouetteOf(a) === silhouetteOf(b)) !== (colourOf(a) === colourOf(b)),
        );
        expect(one.length).toBe(2);
      }
      shapes.forEach((x) => silhouettes.add(x));
      hues.forEach((x) => colours.add(x));
    }
    expect(silhouettes.size).toBe(LOOK_SILHOUETTES.length);
    expect(colours.size).toBe(4);
    // A five-place tray with four kinds can fill, so a refusal can happen and be named.
    let full = false;
    for (let s = 0; s < 40 && !full; s++) {
      const b = makeBoard(10, rng);
      full = wander(b, 5, rng, 60).some((m) => trayTotal(b, m) === 5);
    }
    expect(full).toBe(true);
    expect(stepLevel(9, 1, rangeFor(LEVELS, 'school'))).toBe(10);
    expect(planFor(12).id).toBe(11);
  });

  it('plans: preschool to school ladder names', () => {
    expect(PLANS.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(planFor(8).pieces).toBe(24);
    expect(SHAPES[8][0].filter((c) => c.z === 0).length).toBe(15);
  });
});
