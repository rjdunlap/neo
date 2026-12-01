import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { SCRIPT } from '../../content/voice-script';
import {
  AMOUNT_WORDS,
  amountOf,
  AUTHORED_COMPARE,
  AUTHORED_LOOK,
  AUTHORED_SAME,
  BIG_LEVEL,
  CardRound,
  compareAnswer,
  compareBoards,
  CORNER,
  differsEnough,
  inside,
  isBig,
  later,
  LEVELS,
  lit,
  LOOK_PRESSES,
  lookStart,
  lookViews,
  MIN_DIFFERENCE,
  missSpot,
  moonPlan,
  moonShape,
  overlaps,
  petCorner,
  PLANS,
  polygonArea,
  sameBoards,
  shownBoxes,
  STOPS,
  viewLine,
  windowLayout,
  AUTHORED_ORBIT,
  AUTHORED_STRIPS,
  gapStop,
  mirrorOf,
  ORBIT_LEVEL,
  orbitBoards,
  orbitPoint,
  OrbitRound,
  pathTo,
  RECORD_LEVEL,
  RecordRound,
  recordStrips,
  type Board,
  agrees,
  ALL_MAYBE,
  AUTHORED_MAYBE,
  AUTHORED_MEND,
  before,
  candidates,
  decidingNote,
  fits,
  MAYBE_LEVEL,
  MaybeRound,
  maybeCases,
  MEND_BOARDS,
  MEND_LEVEL,
  mendBoards,
  mendHint,
  MendRound,
  AUTHORED_ECLIPSE,
  AUTHORED_TILT,
  ECLIPSE_BOARDS,
  ECLIPSE_LEVEL,
  eclipseBoards,
  eclipseHint,
  EclipseRound,
  eclipseView,
  fullMoonZ,
  matchingStops,
  matchingYearStops,
  TILT_BOARDS,
  TILT_LEVEL,
  tiltBoards,
  tiltHint,
  TiltRound,
  type EclipseTarget,
  type TiltNodes,
} from './logic';

const seeds = Array.from({ length: 500 }, (_, i) => new Rng(i + 1));
const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};
const mirror = (k: number) => (STOPS - k) % STOPS;

describe('the model', () => {
  it('lights (1 − cos theta) / 2 of the Moon at every stop, symmetric, dark only at 0 and full only at 4', () => {
    for (let k = 0; k < STOPS; k++) {
      expect(lit(k)).toBeCloseTo((1 - Math.cos((k * Math.PI) / 4)) / 2, 10);
      expect(lit(k)).toBeCloseTo(lit(mirror(k)), 10);
      expect(lit(k) < 1e-9).toBe(k === 0);
      expect(lit(k) > 1 - 1e-9).toBe(k === 4);
    }
    expect(lit(1)).toBeCloseTo(0.146, 2);
    expect(lit(2)).toBeCloseTo(0.5, 10);
    expect(lit(3)).toBeCloseTo(0.854, 2);
  });

  it('moves only forward and wraps around', () => {
    for (let k = 0; k < STOPS; k++) expect(later(k)).toBe((k + 1) % STOPS);
    expect(later(7)).toBe(0);
  });

  it('names five fixed amounts and never a phase, night or reason', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(amountOf)).toEqual([
      'none',
      'slice',
      'half',
      'most',
      'full',
      'most',
      'half',
      'slice',
    ]);
    expect(Object.values(AMOUNT_WORDS)).toEqual(['no light', 'a little light', 'half', 'most', 'all']);
    const lines = Object.entries(SCRIPT)
      .filter(([id]) => id.startsWith('moonwindow.') || id === 'game.moon-window')
      .flatMap(([, v]) => v as string[]);
    expect(lines.length).toBeGreaterThan(10);
    for (const line of lines)
      expect(line, line).not.toMatch(
        /phase|waxing|waning|crescent|gibbous|night|tonight|tomorrow|because|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i,
      );
    for (let k = 0; k < STOPS; k++) expect(SCRIPT[viewLine(k)]).toBeDefined();
  });
});

describe('drawing a stop', () => {
  const r = 90;
  const disk = Math.PI * r * r;

  it('lights exactly half the disk at k 2 and 6, all of it at 4 and none at 0', () => {
    expect(moonShape(0, r)).toEqual([]);
    expect(polygonArea(moonShape(4, r, 200)) / disk).toBeCloseTo(1, 2);
    for (const k of [2, 6]) expect(polygonArea(moonShape(k, r, 200)) / disk).toBeCloseTo(0.5, 2);
  });

  it('lights the lit fraction of the disk at every stop, with an ellipse terminator rather than a wedge', () => {
    for (let k = 0; k < STOPS; k++) {
      const area = polygonArea(moonShape(k, r, 400)) / disk;
      expect(Math.abs(area - lit(k)), `k ${k}`).toBeLessThan(0.02);
    }
    // A pie wedge of the same lit fraction would put the terminator at the center; the crescent's bulges toward its lit side.
    const crescent = moonShape(1, r);
    expect(crescent.every((p) => p.x >= -1e-9)).toBe(true);
    expect(crescent.some((p) => p.x > 5 && Math.abs(p.y) < r * 0.5 && p.x < r * 0.9)).toBe(true);
  });

  it('lights the right side as the Moon fills and the left as it empties, one fixed convention', () => {
    const centroidX = (k: number) => moonShape(k, r).reduce((s, p) => s + p.x, 0) / moonShape(k, r).length;
    for (const k of [1, 2, 3]) expect(centroidX(k), `k ${k}`).toBeGreaterThan(5);
    for (const k of [5, 6, 7]) expect(centroidX(k), `k ${k}`).toBeLessThan(-5);
    // The outer edge of the lit part is the Moon's own edge on the lit side; a mostly lit Moon's terminator reaches into the other side.
    expect(moonShape(3, r).some((p) => p.x < -5)).toBe(true);
    expect(moonShape(1, r).some((p) => p.x < -1e-9)).toBe(false);
  });
});

describe('level 1, Look again', () => {
  it('shows four views in model order with a lit view among the first two, over 500 seeds', () => {
    for (const rng of seeds) {
      const views = lookViews(lookStart(rng, false));
      expect(views).toHaveLength(LOOK_PRESSES + 1);
      for (let i = 1; i < views.length; i++) expect(views[i]).toBe(later(views[i - 1]));
      expect(lit(views[0]) > 0 || lit(views[1]) > 0).toBe(true);
    }
  });

  it('opens its authored round on a thin slice, then half, most and full', () => {
    expect(lookViews(lookStart(new Rng(3), true))).toEqual([1, 2, 3, 4]);
    expect(AUTHORED_LOOK).toBe(1);
  });

  it('has nothing to get wrong: the plan has no cards', () => {
    expect(moonPlan(1).mode).toBe('look');
    expect(PLANS.map((p) => p.mode)).toEqual([
      'look',
      'same',
      'compare',
      'look',
      'record',
      'orbit',
      'mend',
      'maybe',
      'eclipse',
      'tilt',
    ]);
    expect(moonPlan(0).level).toBe(1);
    expect(moonPlan(11).level).toBe(10);
  });
});

const checkPair = (cards: [number, number]) => {
  for (const k of cards) expect(k).toBeGreaterThanOrEqual(1);
  expect(cards[0]).not.toBe(cards[1]);
  expect(Math.abs(lit(cards[0]) - lit(cards[1]))).toBeGreaterThanOrEqual(MIN_DIFFERENCE - 1e-9);
  expect(cards[1]).not.toBe(mirror(cards[0]));
};

describe('level 4, Big window (lap)', () => {
  it("opens lap's ladder and no other band's: lap plays 4 then 1, toddler still starts at 1", () => {
    expect(LEVELS.lap).toEqual({ min: 1, max: BIG_LEVEL, order: [BIG_LEVEL, 1] });
    expect(LEVELS.toddler).toEqual({ min: 1, max: 2 });
    expect(LEVELS.preschool).toEqual({ min: 2, max: 3 });
    // Pre-K skips lap's level 4 on its way to Our record; school plays the linked views.
    expect(LEVELS.prek).toEqual({ min: 3, max: 5, order: [3, 5] });
    expect(LEVELS.school).toEqual({ min: 5, max: 10, order: [5, 6, 7, 8, 9, 10] });
    expect(PLANS.map((p) => p.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('is a look round with nothing to get wrong: four views in model order, the authored one slice to full', () => {
    expect(moonPlan(BIG_LEVEL).mode).toBe('look');
    expect(moonPlan(BIG_LEVEL).level).toBe(BIG_LEVEL);
    expect(lookViews(lookStart(new Rng(1), true))).toEqual([1, 2, 3, 4]);
  });

  it('shows only the window and the row, the window bigger than level 1, with no Later button among the boxes', () => {
    for (const [name, view] of Object.entries(VIEWS)) {
      const big = windowLayout(view, BIG_LEVEL)!;
      const one = windowLayout(view, 1)!;
      expect(big.window.w, name).toBeGreaterThan(one.window.w);
      expect(big.moonR, name).toBeGreaterThan(one.moonR);
      expect(big.moonR * 2 + 40).toBeLessThanOrEqual(big.window.w);
      expect(shownBoxes(big, BIG_LEVEL)).toEqual([big.window, ...big.ribbon]);
    }
  });

  it('speaks its own instruction, a touch anywhere, never a button', () => {
    const line = SCRIPT['moonwindow.instruct.big'];
    expect(line).toBeDefined();
    expect(line.join(' ')).toMatch(/anywhere/);
    expect(line.join(' ')).not.toMatch(/button|press/i);
  });
});

describe('level 2, Same view', () => {
  it('lays two boards with different targets, one matching card and one that differs enough in lit amount, over 500 seeds', () => {
    for (const rng of seeds) {
      const boards = sameBoards(rng, false);
      expect(boards).toHaveLength(2);
      expect(boards[0].target).not.toBe(boards[1].target);
      for (const b of boards) {
        expect(b.cards[b.answer]).toBe(b.target);
        expect(b.cards.filter((k) => k === b.target)).toHaveLength(1);
        checkPair(b.cards);
      }
    }
  });

  it('never pairs mostly lit with full, mirrored twins, or shows the new Moon', () => {
    expect(differsEnough(3, 4)).toBe(false);
    expect(differsEnough(1, 7)).toBe(false);
    expect(differsEnough(2, 6)).toBe(false);
    expect(differsEnough(3, 5)).toBe(false);
    expect(differsEnough(1, 2)).toBe(true);
    expect(differsEnough(2, 4)).toBe(true);
    for (const rng of seeds) for (const b of sameBoards(rng, false)) expect(b.cards.includes(0)).toBe(false);
  });

  it('opens its authored round on a half Moon against a thin slice, then a full Moon against a slice', () => {
    expect(sameBoards(new Rng(5), true)).toEqual(AUTHORED_SAME);
    expect(AUTHORED_SAME).toEqual([
      { cards: [1, 2], answer: 1, target: 2 },
      { cards: [4, 1], answer: 0, target: 4 },
    ]);
    for (const b of AUTHORED_SAME) checkPair(b.cards);
  });
});

describe('level 3, More light', () => {
  it('asks three comparisons with both requests, a unique answer, and the answer not always on one side, over 500 seeds', () => {
    for (const rng of seeds) {
      const boards = compareBoards(rng, false);
      expect(boards).toHaveLength(3);
      expect(new Set(boards.map((b) => b.ask)).size).toBe(2);
      expect(new Set(boards.map((b) => b.answer)).size).toBe(2);
      for (const b of boards) {
        checkPair(b.cards);
        expect(b.answer).toBe(compareAnswer(b.cards, b.ask!));
        const want =
          b.ask === 'more'
            ? Math.max(lit(b.cards[0]), lit(b.cards[1]))
            : Math.min(lit(b.cards[0]), lit(b.cards[1]));
        expect(lit(b.cards[b.answer])).toBe(want);
        // Mirroring either Moon never changes the answer: the lit amount alone decides.
        const mirrored: [number, number] = [mirror(b.cards[0]), b.cards[1]];
        expect(compareAnswer(mirrored, b.ask!)).toBe(b.answer);
        expect(compareAnswer([b.cards[0], mirror(b.cards[1])], b.ask!)).toBe(b.answer);
      }
    }
  });

  it('opens its authored round on full against a slice (more), then most against half (less)', () => {
    const boards = compareBoards(new Rng(7), true);
    expect(boards.slice(0, 2)).toEqual(AUTHORED_COMPARE);
    expect(AUTHORED_COMPARE).toEqual([
      { cards: [4, 1], answer: 0, ask: 'more' },
      { cards: [3, 2], answer: 1, ask: 'less' },
    ]);
    checkPair(boards[2].cards);
  });
});

describe('accounting', () => {
  const boards = (): Board[] => [
    { cards: [1, 2], answer: 1, target: 2 },
    { cards: [4, 1], answer: 0, target: 4 },
  ];

  it('counts one miss per board and no hint when the glow follows a miss', () => {
    const r = new CardRound(boards());
    expect(r.tap(0)).toBe('wrong');
    expect(r.glowing).toBe(true);
    expect(r.tap(0)).toBe('ignore');
    r.ask();
    expect([r.misses, r.hints]).toEqual([1, 0]);
    expect(r.tap(1)).toBe('right');
    expect(r.index).toBe(1);
    expect(r.glowing).toBe(false);
    expect(r.tap(0)).toBe('right');
    expect(r.finished).toBe(true);
    expect(r.tap(0)).toBe('ignore');
    expect([r.misses, r.hints]).toEqual([1, 0]);
  });

  it('counts Show a hint once per board before any tap, and nothing more on that board', () => {
    const r = new CardRound(boards());
    r.ask();
    r.ask();
    expect([r.misses, r.hints]).toEqual([0, 1]);
    expect(r.hintFor()).toBe(1);
    expect(r.glowing).toBe(true);
    expect(r.tap(1)).toBe('right');
    r.ask();
    expect([r.misses, r.hints]).toEqual([0, 2]);
  });

  it('starts again from the first board and keeps the counts', () => {
    const r = new CardRound(boards());
    r.tap(0);
    r.tap(1);
    r.restart();
    expect(r.index).toBe(0);
    expect(r.glowing).toBe(false);
    expect([r.misses, r.hints]).toEqual([1, 0]);
  });
});

describe('the layout', () => {
  it('fits every control at size, without overlaps, clear of the corners and inside the view, at every level and view', () => {
    for (const [name, view] of Object.entries(VIEWS)) {
      for (const level of [1, 2, 3, 4]) {
        const L = windowLayout(view, level);
        expect(L, `${name} level ${level}`).not.toBeNull();
        if (!L) continue;
        expect(Math.min(L.window.w, L.window.h)).toBeGreaterThanOrEqual(300);
        if (!isBig(level)) {
          expect(Math.min(L.later.w, L.later.h)).toBeGreaterThanOrEqual(140);
          for (const c of L.cards) expect(Math.min(c.w, c.h)).toBeGreaterThanOrEqual(170);
        }
        for (const s of L.ribbon) expect(Math.min(s.w, s.h)).toBeGreaterThanOrEqual(110);
        expect(L.ribbon).toHaveLength(LOOK_PRESSES + 1);
        const boxes = shownBoxes(L, level);
        for (const b of boxes) {
          expect(inside(b, view), `${name} level ${level} ${JSON.stringify(b)}`).toBe(true);
          expect(overlaps(b, petCorner(view)), `${name} level ${level} pet`).toBe(false);
          expect(overlaps(b, { x: 0, y: 0, w: CORNER, h: CORNER }), 'top-left buttons').toBe(false);
          expect(overlaps(b, { x: view.w - CORNER, y: 0, w: CORNER, h: CORNER }), 'top-right button').toBe(
            false,
          );
        }
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++)
            expect(overlaps(boxes[i], boxes[j]), `${name} level ${level} boxes ${i},${j}`).toBe(false);
        // Both Moons at level 3 are drawn at one radius, the window's; level 2's cards are a little smaller.
        if (level === 3) expect(L.cardMoonR).toBe(L.moonR);
        else expect(L.cardMoonR).toBeLessThan(L.moonR);
        if (!isBig(level)) expect(L.cardMoonR * 2 + 20).toBeLessThanOrEqual(L.cards[0].w);
      }
    }
  });

  it('slides a wrong level-2 card to a spot that covers neither card nor the guide and stays on screen', () => {
    for (const [name, view] of Object.entries(VIEWS)) {
      const L = windowLayout(view, 2)!;
      const spot = missSpot(view, L);
      expect(inside(spot, view), name).toBe(true);
      for (const c of L.cards) expect(overlaps(spot, c), `${name} card`).toBe(false);
      expect(overlaps(spot, petCorner(view)), `${name} pet`).toBe(false);
      expect(overlaps(spot, L.window), `${name} window`).toBe(false);
    }
  });

  it('refuses rather than shrinks when a view cannot fit', () => {
    expect(windowLayout({ w: 700, h: 500, scale: 1 }, 1)).toBeNull();
  });
});

describe('levels 5–6, Linked views', () => {
  it('places the orbit with the Sun to the right, stop 2 above the Earth and time going counterclockwise', () => {
    expect(orbitPoint(0, 100).x).toBeCloseTo(100);
    expect(orbitPoint(4, 100).x).toBeCloseTo(-100);
    expect(orbitPoint(2, 100).y).toBeCloseTo(-100);
    for (let k = 0; k < STOPS; k++) {
      const a = orbitPoint(k, 100);
      const b = orbitPoint(later(k), 100);
      // Screen y points down, so a counterclockwise turn on screen has a negative cross product.
      expect(a.x * b.y - a.y * b.x).toBeLessThan(0);
    }
    expect(pathTo(6, 1)).toEqual([7, 0, 1]);
    expect(pathTo(3, 3)).toHaveLength(STOPS);
  });

  it('level 5: two strips of five in model order, an inner gap, one right card and two fair wrong ones', () => {
    for (const rng of seeds) {
      const strips = recordStrips(rng, false);
      expect(strips).toHaveLength(2);
      for (const st of strips) {
        expect(st.stops).toHaveLength(5);
        st.stops.forEach((k, i) => i && expect(k).toBe(later(st.stops[i - 1])));
        expect([1, 2, 3]).toContain(st.gap);
        const g = gapStop(st);
        expect(st.cards.filter((k) => k === g)).toHaveLength(1);
        expect(st.cards[st.answer]).toBe(g);
        const wrong = st.cards.filter((_, i) => i !== st.answer);
        for (const w of wrong) {
          expect(differsEnough(w, g)).toBe(true);
          expect(w).not.toBe(mirrorOf(g));
        }
        expect(lit(wrong[0])).not.toBeCloseTo(lit(wrong[1]), 6);
        const r = new RecordRound([st]);
        expect(r.place(r.hintFor())).toBe('right');
      }
      expect(strips[0].answer).not.toBe(strips[1].answer);
    }
  });

  it('level 5: the authored first round is the defined one', () => {
    expect(AUTHORED_STRIPS[0].stops).toEqual([1, 2, 3, 4, 5]);
    expect(gapStop(AUTHORED_STRIPS[0])).toBe(3);
    expect(AUTHORED_STRIPS[0].cards.map(amountOf)).toEqual(['most', 'slice', 'none']);
    expect(AUTHORED_STRIPS[1].stops).toEqual([6, 7, 0, 1, 2]);
    expect(gapStop(AUTHORED_STRIPS[1])).toBe(0);
    expect(AUTHORED_STRIPS[1].cards.map(amountOf)).toEqual(['full', 'none', 'most']);
    expect(recordStrips(new Rng(1), true)).toEqual(AUTHORED_STRIPS);
  });

  it('level 6: three boards with one right stop each, fair others, a wrong start and a shut last board', () => {
    for (const rng of [...seeds, new Rng(0)]) {
      const boards = orbitBoards(rng, false);
      expect(boards).toHaveLength(3);
      expect(new Set(boards.map((b) => b.target)).size).toBe(3);
      expect(boards.map((b) => b.predict)).toEqual([false, false, true]);
      for (const b of boards) {
        expect(b.target).toBeGreaterThan(0);
        expect(new Set(b.open).size).toBe(3);
        expect(b.open.filter((k) => k === b.target)).toHaveLength(1);
        for (const k of b.open.filter((k) => k !== b.target)) {
          expect(differsEnough(k, b.target)).toBe(true);
          expect(k).not.toBe(mirrorOf(b.target));
        }
        expect(b.open).toContain(b.start);
        expect(b.start).not.toBe(b.target);
      }
      const r = new OrbitRound(boards);
      for (let i = 0; i < 3; i++) {
        r.move(r.hintFor());
        expect(r.check()).toBe('right');
      }
      expect(r.finished).toBe(true);
    }
  });

  it('level 6: the authored first round is the defined one', () => {
    expect(AUTHORED_ORBIT.map((b) => [b.open, amountOf(b.target), b.start, b.predict])).toEqual([
      [[0, 2, 4], 'full', 0, false],
      [[1, 2, 4], 'half', 4, false],
      [[0, 3, 6], 'most', 6, true],
    ]);
    expect(orbitBoards(new Rng(3), true)).toEqual(AUTHORED_ORBIT);
  });

  it('counts misses and hints as defined', () => {
    const st = AUTHORED_STRIPS[0];
    const r = new RecordRound([st]);
    expect(r.place(1)).toBe('wrong');
    expect(r.place(1)).toBe('ignore');
    expect(r.glowing).toBe(false);
    expect(r.place(2)).toBe('wrong');
    expect(r.glowing).toBe(true);
    r.ask();
    expect(r.place(0)).toBe('right');
    expect([r.misses, r.hints]).toEqual([2, 0]);
    const h = new RecordRound([st]);
    h.ask();
    h.ask();
    expect([h.misses, h.hints, h.glowing]).toEqual([0, 1, true]);

    const o = new OrbitRound(AUTHORED_ORBIT.map((b) => ({ ...b })));
    expect(o.move(2)).toBe(true);
    expect(o.move(0)).toBe(true);
    expect(o.move(3)).toBe(false);
    expect(o.misses).toBe(0);
    expect(o.check()).toBe('wrong');
    expect(o.check()).toBe('ignore');
    expect(o.misses).toBe(1);
    o.move(4);
    expect(o.check()).toBe('right');
    expect(o.at).toBe(AUTHORED_ORBIT[1].start);
  });

  it('lays out both levels at size, apart, clear of the corners, at every view', () => {
    for (const [name, view] of Object.entries(VIEWS)) {
      for (const level of [RECORD_LEVEL, ORBIT_LEVEL]) {
        const L = windowLayout(view, level);
        expect(L, `${name} level ${level}`).not.toBeNull();
        if (!L) continue;
        const boxes = shownBoxes(L, level);
        for (const b of boxes) expect(Math.min(b.w, b.h), `${name} ${level}`).toBeGreaterThanOrEqual(110);
        if (L.record) {
          for (const f of L.record.frames) expect(f.w).toBeGreaterThanOrEqual(120);
          for (const c of L.record.cards) expect(c.w).toBeGreaterThanOrEqual(170);
          expect(L.window.w).toBeGreaterThanOrEqual(260);
          expect(L.record.cardMoonR * 2 + 20).toBeLessThanOrEqual(L.record.cards[0].w);
        }
        if (L.orbit) {
          expect(L.orbit.R).toBeGreaterThanOrEqual(170);
          for (const s of L.orbit.stops) expect(s.w).toBeGreaterThanOrEqual(120);
          expect(L.window.w).toBeGreaterThanOrEqual(240);
          expect(L.orbit.request.w).toBeGreaterThanOrEqual(200);
          expect(L.orbit.check.w).toBeGreaterThanOrEqual(140);
        }
      }
    }
  });
});

describe('levels 7–8, Notes and the model', () => {
  const ALL = Array.from({ length: STOPS }, (_, k) => k);
  /** Every arrangement of three distinct places, brute force. */
  const arrangements = () =>
    ALL.flatMap((a) =>
      ALL.flatMap((b) => ALL.filter((c) => c !== a && c !== b && a !== b).map((c) => [a, b, c])),
    );

  it('a note fits both mirror places, and before is the step back', () => {
    for (const k of ALL) {
      expect(fits(mirrorOf(k), amountOf(k))).toBe(true);
      expect(later(before(k))).toBe(k);
    }
  });

  it('generates fair level-7 boards over 500 seeds', () => {
    for (const rng of seeds) {
      const boards = mendBoards(rng, false);
      expect(boards).toHaveLength(MEND_BOARDS);
      for (const b of boards) {
        expect(new Set(b.places).size).toBe(3);
        const bad = b.places.map((k, i) => (fits(k, b.notes[i]) ? -1 : i)).filter((i) => i >= 0);
        expect(bad).toEqual([b.odd]);
        const note = b.notes[b.odd];
        expect(note).not.toBe('none');
        const at = b.places[b.odd];
        expect(ALL.some((s) => fits(s, note) && differsEnough(s, at))).toBe(true);
        expect(ALL.some((s) => !b.places.includes(s) && fits(s, note))).toBe(true);
        const hint = mendHint(b.places, b.notes)!;
        expect(hint.moon).toBe(b.odd);
        const moved = [...b.places];
        moved[hint.moon] = hint.to;
        expect(agrees(moved, b.notes)).toBe(true);
      }
      expect(boards[0].notes[boards[0].odd]).not.toBe(boards[1].notes[boards[1].odd]);
      expect(boards[0].odd).not.toBe(boards[1].odd);
    }
  });

  it('accepts exactly the arrangements a brute-force search accepts; the authored boards give 8 and 4', () => {
    const counts = AUTHORED_MEND.map(
      (b) => arrangements().filter((p) => p.every((k, i) => amountOf(k) === b.notes[i])).length,
    );
    expect(counts).toEqual([8, 4]);
    for (const b of AUTHORED_MEND)
      for (const p of arrangements())
        expect(agrees(p, b.notes)).toBe(
          p.every((k, i) => AMOUNT_WORDS[amountOf(k)] === AMOUNT_WORDS[b.notes[i]]),
        );
    expect(mendBoards(new Rng(1), true)).toEqual(AUTHORED_MEND);
    expect(mendHint(AUTHORED_MEND[0].places, AUTHORED_MEND[0].notes)).toEqual({ moon: 2, to: 2 });
    expect(mendHint(AUTHORED_MEND[1].places, AUTHORED_MEND[1].notes)).toEqual({ moon: 1, to: 4 });
  });

  it('the hint still leads to agreement after Moons were moved about, even onto the only fitting place', () => {
    const b = AUTHORED_MEND[1];
    for (const p of arrangements()) {
      let places = [...p];
      for (let n = 0; n < 6 && !agrees(places, b.notes); n++) {
        const h = mendHint(places, b.notes)!;
        expect(places.includes(h.to)).toBe(false);
        places[h.moon] = h.to;
      }
      expect(agrees(places, b.notes), p.join()).toBe(true);
    }
  });

  it('level 7 accounting: one miss per arrangement, the second miss glows and counts one hint', () => {
    const r = new MendRound(mendBoards(new Rng(1), true));
    expect(r.move(0, 3)).toBe(false); // occupied
    expect(r.check()).toBe('wrong');
    expect(r.check()).toBe('ignore');
    expect([r.misses, r.hints]).toEqual([1, 0]);
    r.move(0, 7);
    expect(r.check()).toBe('wrong');
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    r.ask();
    expect(r.hints).toBe(1);
    r.move(2, 6);
    expect(r.check()).toBe('right');
    expect(r.places).toEqual(AUTHORED_MEND[1].places);
    expect(r.glowing).toBe(false);
    r.ask();
    r.ask();
    expect(r.hints).toBe(2);
    r.move(1, 4);
    expect(r.check()).toBe('right');
    expect(r.finished).toBe(true);
  });

  it('level 8: all ten cases narrow from two places to the true one', () => {
    expect(ALL_MAYBE).toHaveLength(10);
    for (const c of ALL_MAYBE) {
      expect(candidates(c, false)).toHaveLength(2);
      expect(candidates(c, false)).toContain(c.truth);
      expect(candidates(c, true)).toEqual([c.truth]);
      expect(decidingNote(c)).not.toBe('none');
    }
    expect(maybeCases(new Rng(1), true)).toEqual(AUTHORED_MAYBE);
    expect(AUTHORED_MAYBE.map(decidingNote)).toEqual(['slice', 'half']);
    for (const rng of seeds) {
      const [a, b] = maybeCases(rng, false);
      expect(a.first).not.toBe(b.first);
    }
  });

  it('following hintAction from any reachable state finishes and never counts a miss', () => {
    const follow = (r: MaybeRound) => {
      for (let n = 0; n < 20 && !r.finished; n++) {
        const a = r.hintAction()!;
        if (a.kind === 'cant') r.cantTell();
        else if (a.kind === 'open') r.open(a.slot);
        else if (a.kind === 'place') r.tryPlace(a.k);
        else r.tick();
      }
    };
    for (const c of ALL_MAYBE)
      for (const slot of [0, 1] as const)
        for (const prefix of [0, 1, 2]) {
          const r = new MaybeRound([{ ...c, decidingSlot: slot }]);
          if (prefix >= 1) r.tryPlace(mirrorOf(c.truth));
          if (prefix >= 2) {
            r.cantTell();
            r.open((1 - slot) as 0 | 1);
          }
          follow(r);
          expect(r.finished).toBe(true);
          expect(r.misses).toBe(0);
        }
  });

  it('level 8 accounting matches the definition', () => {
    const r = new MaybeRound(maybeCases(new Rng(1), true));
    expect(r.tick()).toBe('ignore'); // nothing tried
    expect(r.tryPlace(6)).toBe(true);
    expect(r.tick()).toBe('might');
    expect(r.cantTell()).toBe('right');
    expect(r.cantTell()).toBe('still');
    expect(r.tick()).toBe('might');
    expect(r.tryPlace(4)).toBe(false);
    expect(r.tick()).toBe('wrong');
    expect(r.tick()).toBe('ignore');
    expect(r.open(0)).toBe('same');
    expect(r.open(1)).toBe('decide');
    r.tryPlace(6);
    expect(r.tick()).toBe('wrong');
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    expect(r.cantTell()).toBe('wrong');
    expect(r.misses).toBe(3);
    r.ask();
    expect(r.hints).toBe(1);
    r.tryPlace(2);
    expect(r.tick()).toBe('right');
    expect([r.step, r.tried, r.glowing]).toEqual(['first', null, false]);
    expect(r.open(1)).toBe('ignore');
  });

  it('lays out both levels at size, apart, clear of the corners, at every view and the upright phone', () => {
    const views = {
      ...VIEWS,
      upright: computeView(390, 844, undefined, true),
      tablet: computeView(768, 1024, undefined, true),
    };
    for (const [name, view] of Object.entries(views)) {
      for (const level of [MEND_LEVEL, MAYBE_LEVEL]) {
        const L = windowLayout(view, level);
        expect(L, `${name} level ${level}`).not.toBeNull();
        if (!L?.evidence) continue;
        const e = L.evidence;
        expect(e.R).toBeGreaterThanOrEqual(170);
        for (const s of e.stops) expect(s.w).toBeGreaterThanOrEqual(120);
        expect(L.window.w).toBeGreaterThanOrEqual(220);
        for (const n of e.notes) expect([n.w, n.h]).toEqual([120, 170]);
        expect(e.notes).toHaveLength(level === MEND_LEVEL ? 3 : 1);
        if (level === MEND_LEVEL) expect(e.check.w).toBeGreaterThanOrEqual(140);
        else {
          for (const b of [e.tick, e.cant]) expect(b.w).toBeGreaterThanOrEqual(140);
          for (const b of e.envelopes) expect([b.w >= 160, b.h >= 120]).toEqual([true, true]);
          expect(e.small.w).toBeGreaterThanOrEqual(120);
        }
        for (const b of shownBoxes(L, level)) {
          expect(inside(b, view), `${name} ${level} ${JSON.stringify(b)}`).toBe(true);
          expect(overlaps(b, petCorner(view))).toBe(false);
        }
      }
    }
  });

  it('plans and bands: school runs 5 to 10', () => {
    expect(moonPlan(MEND_LEVEL).mode).toBe('mend');
    expect(moonPlan(MAYBE_LEVEL).mode).toBe('maybe');
    expect(LEVELS.school).toEqual({ min: 5, max: 10, order: [5, 6, 7, 8, 9, 10] });
  });
});

describe('levels 9–10, Eclipses', () => {
  const targets: EclipseTarget[] = [
    { kind: 'phase', amount: 'slice' },
    { kind: 'phase', amount: 'half' },
    { kind: 'phase', amount: 'most' },
    { kind: 'lunar' },
    { kind: 'solar' },
  ];
  it('shows no Moon at stop 0, the copper Moon in the shadow at 4, and plain amounts elsewhere', () => {
    expect(Array.from({ length: STOPS }, (_, k) => eclipseView(k))).toEqual([
      'none',
      'slice',
      'half',
      'most',
      'lunar',
      'most',
      'half',
      'slice',
    ]);
  });

  it('accepts exactly the stops a brute-force look agrees with', () => {
    const brute = (t: EclipseTarget) =>
      Array.from({ length: STOPS }, (_, k) => k).filter((k) =>
        t.kind === 'solar'
          ? k === 0
          : t.kind === 'lunar'
            ? eclipseView(k) === 'lunar'
            : eclipseView(k) === t.amount,
      );
    for (const t of targets) expect(matchingStops(t)).toEqual(brute(t));
    expect(targets.map(matchingStops)).toEqual([[1, 7], [2, 6], [3, 5], [4], [0]]);
  });

  it('deals a phase, the shadow and the Sun line-up, never starting on a fitting stop or (for a phase) in the shadow', () => {
    expect(AUTHORED_ECLIPSE.map((b) => b.target.kind)).toEqual(['phase', 'lunar', 'solar']);
    for (const rng of seeds.slice(0, 300)) {
      const boards = eclipseBoards(rng, false);
      expect(boards).toHaveLength(ECLIPSE_BOARDS);
      expect(boards.map((b) => b.target.kind)).toEqual(['phase', 'lunar', 'solar']);
      for (const b of boards) {
        expect(matchingStops(b.target)).not.toContain(b.start);
        expect(b.start).not.toBe(4);
      }
    }
  });

  it('hints the nearest fitting stop forward, which reaches it from every start', () => {
    for (const t of targets)
      for (let pos = 0; pos < STOPS; pos++) {
        const h = eclipseHint({ target: t, start: pos }, pos);
        expect(matchingStops(t)).toContain(h);
        const others = matchingStops(t).filter((s) => s !== h);
        if (h !== pos)
          for (const o of others) expect(pathTo(pos, h).length).toBeLessThanOrEqual(pathTo(pos, o).length);
      }
    expect(eclipseHint({ target: { kind: 'phase', amount: 'slice' }, start: 3 }, 3)).toBe(7);
  });

  it('counts one miss per distinct wrong stop, glows and counts one hint after two, and moves are free', () => {
    const r = new EclipseRound(eclipseBoards(new Rng(1), true));
    expect(r.check()).toBe('wrong');
    expect(r.check()).toBe('again');
    expect([r.misses, r.hints, r.glowing]).toEqual([1, 0, false]);
    expect(r.move(4)).toBe(true);
    expect(r.check()).toBe('wrong');
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    r.ask();
    expect(r.hints).toBe(1);
    r.move(r.hintFor());
    expect(r.check()).toBe('right');
    expect([r.index, r.at, r.glowing]).toEqual([1, 2, false]);
    r.ask();
    expect(r.hints).toBe(2);
  });

  it('following the hint finishes every seeded round with no misses', () => {
    for (const rng of seeds.slice(0, 300)) {
      const r = new EclipseRound(eclipseBoards(rng, false));
      while (!r.finished) {
        r.move(r.hintFor());
        expect(r.check()).toBe('right');
      }
      expect([r.misses, r.hints]).toEqual([0, 0]);
    }
  });

  it('level 10: the full Moon lines up with the shadow at 0 and 2 for one tilt, 1 and 3 for the other', () => {
    expect(matchingYearStops('horizontal')).toEqual([0, 2]);
    expect(matchingYearStops('vertical')).toEqual([1, 3]);
    expect([0, 1, 2, 3].map((y) => fullMoonZ(y, 'horizontal'))).toEqual([0, 1, 0, -1]);
    expect([0, 1, 2, 3].map((y) => fullMoonZ(y, 'vertical'))).toEqual([-1, 0, 1, 0]);
  });

  it('level 10: every round uses both tilts and starts off the shadow', () => {
    expect(AUTHORED_TILT.map((b) => b.nodes)).toEqual(['horizontal', 'vertical']);
    for (const rng of seeds.slice(0, 300)) {
      const boards = tiltBoards(rng, false);
      expect(boards).toHaveLength(TILT_BOARDS);
      expect(new Set(boards.map((b) => b.nodes)).size).toBe(2);
      for (const b of boards) expect(matchingYearStops(b.nodes)).not.toContain(b.start);
    }
  });

  it('level 10: only the right mark set passes, over all sixteen sets and both tilts', () => {
    for (const nodes of ['horizontal', 'vertical'] as TiltNodes[])
      for (let mask = 0; mask < 16; mask++) {
        const r = new TiltRound([{ nodes, start: 0 }]);
        for (let y = 0; y < 4; y++)
          if (mask & (1 << y)) {
            r.visit(y);
            r.toggle();
          }
        const right = [...r.marked].sort().join(',') === matchingYearStops(nodes).join(',');
        expect(r.check().out).toBe(right ? 'right' : 'wrong');
      }
  });

  it('level 10: a wrong mark moves Earth there; misses count once per mark set; two glow one hint', () => {
    const r = new TiltRound(tiltBoards(new Rng(1), true));
    r.toggle(); // marks stop 1, where the full Moon passes above
    const a = r.check();
    expect(a).toEqual({ out: 'wrong', wrongStop: 1 });
    expect(r.check().out).toBe('again');
    r.toggle();
    expect(r.check()).toEqual({ out: 'wrong', wrongStop: undefined });
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
  });

  it('level 10: following tiltHint finishes every round with no misses or hints', () => {
    for (const boards of [AUTHORED_TILT, ...seeds.slice(0, 200).map((rng) => tiltBoards(rng, false))]) {
      const r = new TiltRound(boards.map((b) => ({ ...b })));
      for (let guard = 0; !r.finished && guard < 40; guard++) {
        const s = tiltHint(r.board, r.cur, r.marked);
        if (s.kind === 'visit') r.visit(s.y);
        else if (s.kind === 'toggle') r.toggle();
        else expect(r.check().out).toBe('right');
      }
      expect(r.finished).toBe(true);
      expect([r.misses, r.hints]).toEqual([0, 0]);
    }
  });

  it('lays out both levels at size, apart, clear of the corners, at every view and the upright phone', () => {
    const views = {
      ...VIEWS,
      upright: computeView(390, 844, undefined, true),
      tablet: computeView(768, 1024, undefined, true),
    };
    for (const [name, view] of Object.entries(views)) {
      for (const level of [ECLIPSE_LEVEL, TILT_LEVEL]) {
        const L = windowLayout(view, level);
        expect(L, `${name} level ${level}`).not.toBeNull();
        if (!L) continue;
        if (level === ECLIPSE_LEVEL) {
          for (const s of L.orbit!.stops) expect(s.w).toBeGreaterThanOrEqual(120);
          expect(L.window.w).toBeGreaterThanOrEqual(240);
        } else {
          const t = L.tilt!;
          for (const s of t.stops) expect(s.w).toBeGreaterThanOrEqual(120);
          expect([t.mark.w, t.mark.h]).toEqual([180, 140]);
          expect(t.check.w).toBeGreaterThanOrEqual(140);
          expect(L.window.w).toBe(480);
        }
        for (const b of shownBoxes(L, level)) {
          expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(110);
          expect(inside(b, view), `${name} ${level} ${JSON.stringify(b)}`).toBe(true);
          expect(overlaps(b, petCorner(view))).toBe(false);
        }
      }
    }
  });

  it('describes both levels', () => {
    expect(moonPlan(ECLIPSE_LEVEL).mode).toBe('eclipse');
    expect(moonPlan(TILT_LEVEL).mode).toBe('tilt');
  });
});
