import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { cpuNow } from '../../test-support/cpu-time';
import { landing, levelsInOrder, stepLevel } from '../../progress/difficulty';
import { computeView } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { BOARDS } from './puzzles';
import { VOICE } from './voice';
import {
  canonical,
  capAt,
  capsFor,
  ENTRY_LEVELS,
  FRUITS,
  LEVELS,
  LID_COLOR,
  LOOKS,
  roundBoards,
  greedy,
  hintMove,
  HIT_W,
  jarLayout,
  JAR_W,
  legal,
  liftCount,
  matLabels,
  move,
  moves,
  parse,
  PLANS,
  PICTURE_HEADER,
  planFor,
  present,
  refusal,
  render,
  search,
  solve,
  solved,
  transferCount,
  uniformFull,
  UNDO_INSET,
  type Board,
  type Caps,
  type Labels,
} from './logic';

const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};

const count = (b: Board) => b.reduce((n, j) => n + j.length, 0);

/** Boards she could reach by wandering from a frozen board: a seeded random walk of legal moves, with the walk so far. */
function walk(b: Board, cap: Caps, steps: number, rng: Rng): { board: Board; history: Board[] } {
  const history: Board[] = [];
  let board = b;
  for (let i = 0; i < steps; i++) {
    const all = moves(board, cap);
    if (!all.length) break;
    const m = rng.pick(all);
    history.push(board);
    board = move(board, m.from, m.to);
  }
  return { board, history };
}

describe('Jar Sort rules', () => {
  it('moves only the top piece, onto the same kind or into an empty jar with room', () => {
    const b = parse('01|1|0|');
    expect(legal(b, 2, 0, 1)).toBe(true); // blueberry onto blueberry
    expect(legal(b, 2, 0, 2)).toBe(false); // blueberry onto strawberry
    expect(refusal(b, 2, 0, 2)).toBe('kind');
    expect(legal(b, 2, 0, 3)).toBe(true); // into the empty jar
    expect(legal(b, 2, 3, 0)).toBe(false); // nothing to lift
    expect(legal(b, 2, 0, 0)).toBe(false);
    const full = parse('01|11|1');
    expect(refusal(full, 2, 2, 1)).toBe('full');
    expect(refusal(full, 2, 0, 2)).toBeNull();
    const after = move(b, 0, 1);
    expect(render(after)).toBe('0|11|0|');
    expect(render(b)).toBe('01|1|0|'); // the old board is untouched, so undo is the board before
    expect(count(after)).toBe(count(b));
  });

  it('is solved when every jar is empty or full of one kind, and with mats when each kind is on its own', () => {
    expect(solved(parse('00|11|'), 2)).toBe(true);
    expect(solved(parse('0|011|'), 2)).toBe(false);
    expect(solved(parse('00|1|1'), 2)).toBe(false);
    const labels: Labels = [0, 1, null];
    expect(solved(parse('00|11|'), 2, labels)).toBe(true);
    expect(solved(parse('11|00|'), 2, labels)).toBe(false);
    expect(solved(parse('00||11'), 2, labels)).toBe(false); // the blueberries finished in the spare jar, not on their mat
  });

  it('solves level 1 the way the definition walks it', () => {
    expect(solve(parse(BOARDS[1][0]), 2)).toHaveLength(2);
    expect(solve(parse(BOARDS[1][1]), 2)).toHaveLength(3);
  });

  it('keeps level 1 as authored pairs, each two moves then three, and the seed picks a pair', () => {
    const list = BOARDS[1];
    expect(list.length % 2).toBe(0);
    expect(list.length / 2).toBeGreaterThanOrEqual(4);
    expect(new Set(list).size, 'no two level 1 boards stand alike').toBe(list.length);
    for (let i = 0; i < list.length; i += 2) {
      expect(solve(parse(list[i]), 2), list[i]).toHaveLength(2);
      expect(solve(parse(list[i + 1]), 2), list[i + 1]).toHaveLength(3);
    }
    const plan = planFor(1);
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const round = roundBoards(list, plan, new Rng(seed), plan.boards);
      expect(round).toHaveLength(2);
      expect(list.indexOf(round[0]) % 2, "a round opens with a pair's two-move board").toBe(0);
      expect(list.indexOf(round[1])).toBe(list.indexOf(round[0]) + 1);
      expect(roundBoards(list, plan, new Rng(seed), 1)).toEqual([round[0]]);
      firsts.add(round[0]);
    }
    expect(firsts.size, 'every pair turns up').toBe(list.length / 2);
  });

  it('gives every fruit its refusal and wrong-jar lines, and every look a lid colour', () => {
    for (const f of FRUITS) {
      expect(VOICE, f).toHaveProperty([`jar.refuse-kind.${f}`]);
      expect(VOICE, f).toHaveProperty([`jar.wrong-jar.${f}`]);
    }
    expect(LOOKS).toHaveLength(3);
    expect(new Set(LOOKS.map((l) => LID_COLOR[l])).size).toBe(LOOKS.length);
  });

  it('keeps a frozen list where every board is well formed, solvable and inside its par range', () => {
    for (const plan of PLANS) {
      if (plan.rule === 'any') continue; // Exact picture goals have their own fixtures and checks.
      const list = BOARDS[plan.id];
      if (plan.id > 1) expect(list.length, `level ${plan.id}`).toBeGreaterThanOrEqual(20);
      const labels = matLabels(plan);
      const caps = capsFor(plan);
      for (const s of list) {
        const b = parse(s);
        expect(b, s).toHaveLength(plan.jars);
        expect(
          b.every((j, i) => j.length <= capAt(caps, i)),
          s,
        ).toBe(true);
        for (let k = 0; k < plan.kinds; k++)
          expect(
            b.flat().filter((x) => x === k),
            `${s} kind ${k}`,
          ).toHaveLength(plan.cap);
        expect(
          b.flat().every((k) => k >= 0 && k < plan.kinds),
          s,
        ).toBe(true);
        expect(
          b.some((j, i) => uniformFull(j, capAt(caps, i))),
          `${s} starts with a finished jar`,
        ).toBe(false);
        const path = solve(b, caps, labels, undefined, plan);
        expect(path, s).not.toBeNull();
        expect(path!.length, `${s} at level ${plan.id}`).toBeGreaterThanOrEqual(plan.par[0]);
        expect(path!.length, `${s} at level ${plan.id}`).toBeLessThanOrEqual(plan.par[1]);
        // The path is real: replaying it on the real board finishes it.
        let at = b;
        for (const m of path!) {
          expect(legal(at, caps, m.from, m.to, plan.rule)).toBe(true);
          at = move(at, m.from, m.to, transferCount(at, caps, m.from, m.to, plan.rule));
        }
        expect(solved(at, caps, labels)).toBe(true);
      }
      // Level 1's pairs share their few puzzles and differ in where the fruit stand (its own test checks them).
      if (plan.id > 1)
        expect(
          new Set(list.map((s) => canonical(parse(s), labels, caps))).size,
          `level ${plan.id} repeats a board`,
        ).toBe(list.length);
    }
  });

  it('places level 9, three kinds with bright jars, between 2 and 3 for preschool and pre-K, and lands school at its easiest', () => {
    const plan = planFor(9);
    expect(plan.id).toBe(9);
    expect(plan.lit).toBe(true);
    expect(plan.par).toEqual([4, 6]);
    expect([plan.jars, plan.cap, plan.kinds]).toEqual([planFor(3).jars, planFor(3).cap, planFor(3).kinds]);
    expect(levelsInOrder(LEVELS.preschool!)).toEqual([1, 2, 9, 3]);
    expect(levelsInOrder(LEVELS.prek!)).toEqual([2, 9, 3, 4, 5]);
    expect(levelsInOrder(LEVELS.school!)).toEqual([4, 5, 6, 7, 8, 10, 11, 12]);
    expect(stepLevel(2, 1, LEVELS.prek!)).toBe(9);
    expect(stepLevel(9, 1, LEVELS.prek!)).toBe(3);
    expect(ENTRY_LEVELS).toEqual([9]);
    expect(landing(9, LEVELS.school!, ENTRY_LEVELS)).toBe(4);
    expect(landing(9, LEVELS.prek!, ENTRY_LEVELS)).toBe(9);
    // New puzzles, not level 3's with the lights on.
    const three = new Set(BOARDS[3].map((s) => canonical(parse(s))));
    for (const s of BOARDS[9]) expect(three.has(canonical(parse(s))), s).toBe(false);
    // Every length from 4 to 6 turns up.
    expect(new Set(BOARDS[9].map((s) => solve(parse(s), plan.cap)!.length))).toEqual(new Set([4, 5, 6]));
  });

  it('gives level 10 a little jar that every shortest way needs, and that ends empty', () => {
    const plan = planFor(10);
    expect(plan.id).toBe(10);
    expect(plan.caps).toEqual([4, 4, 4, 4, 2]);
    expect(plan.lit).toBe(false);
    expect(LEVELS.prek!.max).toBeLessThan(10);
    expect(stepLevel(8, 1, LEVELS.school!)).toBe(10);
    expect(stepLevel(10, -1, LEVELS.school!)).toBe(8);
    // Levels 1–9 keep one capacity for every jar.
    for (const p of PLANS.slice(0, 9)) expect(capsFor(p)).toBe(p.cap);
    const closed = [4, 4, 4, 4, 0];
    const lengths = new Set<number>();
    for (const s of BOARDS[10]) {
      const b = parse(s);
      expect(b[4], s).toEqual([]);
      const path = solve(b, plan.caps!)!;
      lengths.add(path.length);
      // With the little jar closed the board takes longer or cannot finish, so every shortest way parks in it.
      const without = solve(b, closed);
      expect(without === null || without.length > path.length, s).toBe(true);
      expect(
        path.some((m) => m.to === 4),
        s,
      ).toBe(true);
      let at = b;
      for (const m of path) at = move(at, m.from, m.to);
      expect(at[4], `${s} ends with the little jar empty`).toEqual([]);
    }
    expect(lengths.size).toBeGreaterThanOrEqual(3);
    // The little jar refuses a third fruit as full, and is told apart from a tall jar in the puzzle key.
    const b = parse('0012|11|2|222|00');
    expect(refusal(b, plan.caps!, 0, 4)).toBe('full');
    expect(legal(b, plan.caps!, 0, 2)).toBe(true); // the same fruit onto a tall jar with room
    expect(canonical(parse('0|1|||'), undefined, plan.caps)).not.toBe(
      canonical(parse('|1|||0'), undefined, plan.caps),
    );
    // A full little jar of one fruit is not a finished jar: the board is not solved while its other two wait.
    expect(solved(parse('0000|1111|22|22|22'), plan.caps!)).toBe(false);
    expect(solved(parse('0000|1111|2222||'), plan.caps!)).toBe(true);
    // Shuffled jars carry their capacity: the little jar is wherever the empty two-high slot went.
    const shown = present(BOARDS[10][0], plan, new Rng(4));
    expect([...(shown.caps as number[])].sort()).toEqual([2, 4, 4, 4, 4]);
  });

  it('matches exact cup order and finds picture solutions even when fruit must be parked first', () => {
    const plan = planFor(11);
    const caps = capsFor(plan);
    const lengths = new Set<number>();
    for (const pair of BOARDS[11]) {
      const [start, goal] = pair.split('>').map(parse);
      expect(start.flat().sort()).toEqual([0, 1, 2]);
      expect(goal.flat().sort()).toEqual([0, 1, 2]);
      for (const b of [start, goal]) expect(b.every((j, i) => j.length <= capAt(caps, i))).toBe(true);
      expect(solved(start, caps, undefined, goal), pair).toBe(false);
      const path = solve(start, caps, undefined, undefined, { rule: plan.rule, goal })!;
      lengths.add(path.length);
      for (const seed of [3, 16, 23]) {
        const shown = present(pair, plan, new Rng(seed));
        const variant = { rule: plan.rule, goal: shown.goal };
        let at = shown.board;
        for (let left = path.length; left > 0; left--) {
          expect(solve(at, shown.caps, undefined, undefined, variant), pair).toHaveLength(left);
          const hint = hintMove(at, shown.caps, undefined, [], undefined, variant);
          expect(hint.kind).toBe('move');
          if (hint.kind !== 'move') break;
          const { from, to } = hint.move;
          expect(legal(at, shown.caps, from, to, plan.rule)).toBe(true);
          at = move(at, from, to);
        }
        expect(at, pair).toEqual(shown.goal);
      }
    }
    expect(lengths).toEqual(new Set([2, 3, 4, 5]));
    expect(refusal(parse('01|2|'), caps, 0, 1, plan.rule)).toBeNull();
    expect(refusal(parse('01|2|'), caps, 0, 1)).toBe('kind');
    expect(refusal(parse('0|12|'), caps, 0, 1, plan.rule)).toBe('full');
  });

  it('scoops just the top run, limited by the room available, and improves on single-fruit play', () => {
    const plan = planFor(12);
    const b = parse('0111|11|2||');
    expect(liftCount(b[0], plan.rule)).toBe(3);
    expect(transferCount(b, 4, 0, 1, plan.rule)).toBe(2);
    expect(render(move(b, 0, 1, 2))).toBe('01|1111|2||');
    expect(render(b)).toBe('0111|11|2||');
    expect(legal(b, 4, 0, 2, plan.rule)).toBe(false);
    for (const s of BOARDS[12]) {
      const start = parse(s);
      const scoop = solve(start, 4, undefined, undefined, plan)!;
      expect(scoop.length, s).toBeLessThanOrEqual(solve(start, 4)!.length);
      expect(
        start.some((jar) => liftCount(jar, plan.rule) > 1),
        s,
      ).toBe(true);
      let at = start;
      let grouped = false;
      for (const [i, { from, to }] of scoop.entries()) {
        const moved = transferCount(at, 4, from, to, plan.rule);
        grouped ||= moved > 1;
        at = move(at, from, to, moved);
        expect(solve(at, 4, undefined, undefined, plan), s).toHaveLength(scoop.length - i - 1);
      }
      expect(grouped, s).toBe(true);
    }
  });

  it('gives level 6 boards that the obvious same-kind-first player cannot finish', () => {
    const plan = planFor(6);
    for (const s of BOARDS[6]) expect(greedy(parse(s), plan.cap), s).toBe(false);
    // The obvious player does finish an easy board, so the check means something.
    expect(greedy(parse(BOARDS[1][0]), 2)).toBe(true);
  });

  it('keeps the shortest length when a round renames kinds and shuffles jars, and a seed repeats itself', () => {
    for (const plan of PLANS) {
      if (plan.rule === 'any') continue;
      const labels = matLabels(plan);
      for (const s of BOARDS[plan.id]) {
        const fewest = solve(parse(s), capsFor(plan), labels, undefined, plan)!.length;
        for (const seed of [7, 19]) {
          const a = present(s, plan, new Rng(seed));
          const b = present(s, plan, new Rng(seed));
          expect(render(a.board)).toBe(render(b.board));
          expect(solve(a.board, a.caps, a.labels, undefined, plan)!.length, s).toBe(fewest);
          // Each jar keeps its own capacity wherever the shuffle puts it.
          expect(
            a.board.every((j, i) => j.length <= capAt(a.caps, i)),
            s,
          ).toBe(true);
          expect(
            a.board.flat().every((k) => k >= 0 && k < FRUITS.length),
            s,
          ).toBe(true);
          expect(new Set(a.board.flat()).size, s).toBe(plan.kinds);
          if (plan.labels) {
            expect(a.labels!.filter((k) => k !== null)).toHaveLength(plan.kinds);
            expect(new Set(a.labels!.filter((k) => k !== null)).size).toBe(plan.kinds);
          }
        }
      }
    }
    // Level 1 renames its fruit but keeps the authored jar order, so the shape of each jar is as drawn.
    const shape = (b: Board) => b.map((j) => j.length).join('|');
    const shown = present(BOARDS[1][0], planFor(1), new Rng(3)).board;
    expect(shape(shown)).toBe(shape(parse(BOARDS[1][0])));
    expect(canonical(shown)).toBe(canonical(parse(BOARDS[1][0])));
    // All seven fruits are in use: over a few seeds, cherries and lemons turn up on a three-kind board.
    const seen = new Set<number>();
    for (let seed = 1; seed <= 40; seed++)
      present(BOARDS[3][0], planFor(3), new Rng(seed))
        .board.flat()
        .forEach((k) => seen.add(k));
    expect(seen.size).toBe(FRUITS.length);
  });

  it('hints a legal move that brings the board one move closer, from boards she could wander to', () => {
    const rng = new Rng(11);
    for (const plan of PLANS.filter((p) => !p.rule)) {
      const labels = matLabels(plan);
      const caps = capsFor(plan);
      for (const s of BOARDS[plan.id].slice(0, 3)) {
        for (let w = 0; w < 4; w++) {
          const { board, history } = walk(parse(s), caps, 1 + w * 3, rng);
          if (solved(board, caps, labels)) continue;
          const before = search(board, caps, labels);
          const hint = hintMove(board, caps, labels, history);
          if (!Array.isArray(before)) {
            expect(hint.kind, `${render(board)}`).not.toBe('move');
            continue;
          }
          expect(hint.kind).toBe('move');
          if (hint.kind !== 'move') continue;
          expect(legal(board, caps, hint.move.from, hint.move.to)).toBe(true);
          const after = solve(move(board, hint.move.from, hint.move.to), caps, labels)!;
          expect(after.length).toBe(before.length - 1);
        }
      }
    }
  });

  it('runs the worst top-level search well under the cap, and falls back to taking moves back past it', () => {
    let worst = 0,
      slowest = 0;
    for (const plan of PLANS.slice(4).filter((p) => !p.rule)) {
      const labels = matLabels(plan);
      for (const s of BOARDS[plan.id]) {
        const t = cpuNow();
        expect(Array.isArray(search(parse(s), capsFor(plan), labels))).toBe(true);
        slowest = Math.max(slowest, cpuNow() - t);
        worst = Math.max(worst, slowest);
      }
    }
    // 93 ms on the developer's Mac, 2026-10-20; the target is under 150 ms, and a generous bound keeps a busy machine from failing it.
    console.log(`Jar Sort slowest frozen-board search: ${slowest.toFixed(0)} ms`);
    expect(slowest).toBeLessThan(1500);
    // Past the cap: never nothing, always some moves back, no more than she made.
    const plan = planFor(7);
    const { board, history } = walk(parse(BOARDS[7][0]), plan.cap, 6, new Rng(5));
    const hint = hintMove(board, plan.cap, undefined, history, 5);
    expect(hint.kind).toBe('back');
    if (hint.kind === 'back') {
      expect(hint.steps).toBeGreaterThanOrEqual(1);
      expect(hint.steps).toBeLessThanOrEqual(history.length);
    }
  });

  it('keeps a hint quick from long wanders on the big boards', () => {
    const rng = new Rng(23);
    let slowest = 0,
      backs = 0;
    for (const plan of PLANS.slice(4).filter((p) => !p.rule)) {
      const labels = matLabels(plan);
      const caps = capsFor(plan);
      for (const s of BOARDS[plan.id].slice(0, 4)) {
        const { board, history } = walk(parse(s), caps, 30 + rng.int(0, 10), rng);
        if (solved(board, caps, labels)) continue;
        const t = cpuNow();
        const hint = hintMove(board, caps, labels, history);
        slowest = Math.max(slowest, cpuNow() - t);
        if (hint.kind === 'back') backs++;
      }
    }
    console.log(
      `Jar Sort slowest hint after a long wander: ${slowest.toFixed(0)} ms, ${backs} fell back to undo`,
    );
    expect(backs).toBe(0);
    expect(slowest).toBeLessThan(1500);
  });

  it('calls a board with no move, or no way out, stuck; a move back from there can still finish', () => {
    const stuck = parse('01|10');
    expect(moves(stuck, 2)).toHaveLength(0);
    expect(hintMove(stuck, 2, undefined, [parse('0|10|1')]).kind).toBe('stuck');
    expect(search(stuck, 2)).toBe('none');
    // One piece fewer in the way: the board before it has a way out.
    expect(solve(parse('0|1|01|'), 2)).not.toBeNull();
  });
});

describe('Jar Sort layout', () => {
  it('keeps every upright shelf clear of a caption and Undo at full jar size', () => {
    for (const [width, height] of [
      [390, 625],
      [375, 667],
      [390, 844],
    ]) {
      for (const captions of [false, true]) {
        const place = captionPlace(computeView(width, height, undefined, true), captions);
        const v = place.game;
        for (const plan of PLANS) {
          const where = `level ${plan.id} at ${width}×${height} with captions ${captions}`;
          const picture = plan.rule === 'any';
          // The little jar can be shuffled into any position, including either shelf.
          for (let i = 0; i < (plan.caps?.length ?? 1); i++) {
            const caps = plan.caps ? [...plan.caps.slice(i), ...plan.caps.slice(0, i)] : plan.cap;
            const spots = jarLayout(plan.jars, caps, v, picture ? PICTURE_HEADER : undefined);
            expect(new Set(spots.map((s) => s.y)).size, where).toBe(plan.jars <= 4 ? 1 : 2);
            for (const [j, { x, y, hit }] of spots.entries()) {
              expect(hit.w, where).toBe(HIT_W);
              expect(hit.h, where).toBeGreaterThanOrEqual(100);
              expect(x - JAR_W, where).toBeGreaterThanOrEqual(0);
              expect(x + JAR_W, where).toBeLessThanOrEqual(v.w);
              expect(hit.x, where).toBeGreaterThanOrEqual(116);
              expect(hit.y, where).toBeGreaterThanOrEqual(picture ? PICTURE_HEADER : 120);
              expect(y + 34, where).toBeLessThanOrEqual(v.h - 134);
              if (place.mode === 'bubble') expect(y + 34, where).toBeLessThanOrEqual(place.band!.y);
              for (const { hit: other } of spots.slice(j + 1)) {
                const apart =
                  hit.y >= other.y + other.h ||
                  y <= other.y ||
                  hit.x >= other.x + other.w ||
                  hit.x + hit.w <= other.x;
                expect(apart, where).toBe(true);
              }
            }
            if (picture) {
              expect(spots[0].x - 60, where).toBeGreaterThan(116);
              expect(spots.at(-1)!.x + 60, where).toBeLessThan(v.w);
              expect(Math.min(...spots.map((s) => s.hit.y)) - 170, where).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });

  it('fits every level at every view: big separate jars, clear of the pet and the round arrow, inside the screen', () => {
    for (const plan of PLANS) {
      for (const [name, v] of Object.entries(VIEWS)) {
        const picture = plan.rule === 'any';
        const spots = jarLayout(plan.jars, capsFor(plan), v, picture ? PICTURE_HEADER : undefined);
        if (picture) expect(Math.min(...spots.map((s) => s.hit.y))).toBeGreaterThanOrEqual(PICTURE_HEADER);
        const where = `level ${plan.id} ${name}`;
        expect(spots, where).toHaveLength(plan.jars);
        for (const [i, s] of spots.entries()) {
          const h = s.hit;
          expect(h.w, where).toBeGreaterThanOrEqual(HIT_W);
          expect(h.h, where).toBeGreaterThanOrEqual(100);
          expect(h.x, where).toBeGreaterThanOrEqual(0);
          expect(h.x + h.w, where).toBeLessThanOrEqual(v.w);
          expect(h.y, where).toBeGreaterThanOrEqual(110);
          // Room for level 8's mat under the jar.
          expect(s.y + 30, where).toBeLessThanOrEqual(v.h);
          // The pet's corner: the bottom-left 150 by 220.
          expect(h.x >= 150 || h.y + h.h <= v.h - 220, `${where} jar ${i} in the pet's corner`).toBe(true);
          // The round arrow: a 54 circle 80 in from the bottom-right corner.
          const ux = v.w - UNDO_INSET,
            uy = v.h - UNDO_INSET;
          const clear = h.x + h.w <= ux - 54 || h.y + h.h <= uy - 54;
          expect(clear, `${where} jar ${i} under the round arrow`).toBe(true);
          for (const o of spots.slice(i + 1)) {
            const apart =
              h.x + h.w <= o.hit.x ||
              o.hit.x + o.hit.w <= h.x ||
              h.y + h.h <= o.hit.y ||
              o.hit.y + o.hit.h <= h.y;
            expect(apart, `${where} jars overlap`).toBe(true);
          }
        }
      }
    }
    // The definition's arithmetic: six jars in one row on a sideways iPad, seven in two. Held upright the view is still 1024
    // wide (it grows taller instead), so the rows are the same.
    for (const v of [VIEWS.landscape, VIEWS.portrait]) {
      expect(new Set(jarLayout(6, 4, v).map((s) => s.y)).size).toBe(1);
      expect(new Set(jarLayout(7, 4, v).map((s) => s.y)).size).toBe(2);
    }
  });
});
