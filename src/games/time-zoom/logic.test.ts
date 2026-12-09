import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  BACK,
  BRACKET,
  botDrop,
  botLook,
  cut,
  deepHang,
  deepWindow,
  DEEP_PAD,
  BTN,
  CARD,
  BILLION_SPAN,
  CARDS,
  centre,
  CHIP,
  deal,
  dotChips,
  dropTime,
  EARTH,
  EARTH_SPAN,
  finishLine,
  hangAt,
  hungRect,
  LEVELS,
  levelName,
  lookPieces,
  markBox,
  marksOf,
  pathOf,
  PATHS,
  perOf,
  pieceRects,
  piecesOf,
  pieceWords,
  rightPiece,
  along,
  wholeIn,
  windowFor,
  zoomLayout,
  ZoomRound,
  type Path,
  type Rect,
  type Span,
  type ZoomLayout,
} from './logic';

const PATH_PIECES: Record<Path, [Span, Span]> = {
  dino: [
    { old: 1000, young: 0 },
    { old: 200, young: 0 },
  ],
  anomalocaris: [
    { old: 1000, young: 0 },
    { old: 600, young: 400 },
  ],
  arthropleura: [
    { old: 1000, young: 0 },
    { old: 400, young: 200 },
  ],
  stromatolites: [
    { old: 4000, young: 3000 },
    { old: 3600, young: 3400 },
  ],
};

const idOf = (id: string) => CARDS.findIndex((z) => z.card.id === id);

/** Plays a card's two right zooms. */
function zoomed(r: ZoomRound) {
  for (let k = 0; k < 2; k++) {
    r.light(r.right);
    expect(r.zoom().kind).toBe('right');
  }
}

describe('Time Zoom rules', () => {
  it('1. every card lies in exactly one piece at Earth and at the billion view, on the path in the table', () => {
    for (const z of CARDS) {
      const c = z.card;
      const earth = piecesOf(EARTH_SPAN).filter((p) => c.from <= p.old && c.to >= p.young);
      expect(earth, c.name).toHaveLength(1);
      const billion = piecesOf(earth[0]).filter((p) => c.from <= p.old && c.to >= p.young);
      expect(billion, c.name).toHaveLength(1);
      expect(pathOf(c)).toEqual(PATH_PIECES[z.path]);
    }
  });

  it('2. each view’s pieces tile its span; the close view is the opened piece', () => {
    const tiles = (s: Span) => {
      const ps = piecesOf(s);
      expect(ps).toHaveLength(5);
      expect(ps[0].old).toBe(s.old);
      expect(ps[4].young).toBe(s.young);
      ps.slice(1).forEach((p, i) => expect(p.old).toBe(ps[i].young));
      return ps;
    };
    for (const p of tiles(EARTH_SPAN).slice(1)) for (const q of tiles(p)) expect(piecesOf(q)).toEqual([]);
    for (const z of CARDS) {
      const r = new ZoomRound([CARDS.indexOf(z)]);
      zoomed(r);
      expect(r.span).toEqual(pathOf(z.card)[1]);
    }
  });

  it('4. Zoom in on a wrong piece is a miss with the right direction; again counts nothing; none lit counts nothing', () => {
    const steg = CARDS.findIndex((z) => z.card.id === 'stegosaurus');
    const r = new ZoomRound([steg]);
    expect(r.zoom()).toEqual({ kind: 'none' });
    r.light(3); // 2–1 billion, next to the right piece
    const a = r.zoom();
    expect(a).toMatchObject({ kind: 'wrong', how: 'bit', counted: true });
    expect(r.zoom()).toMatchObject({ kind: 'wrong', counted: false });
    r.light(0);
    expect(r.zoom()).toMatchObject({ kind: 'wrong', how: 'much', counted: true, hint: true });
    expect(r.result).toEqual({ misses: 2, hints: 1 });
    // Stromatolites: the young end is "not long enough ago".
    const s = new ZoomRound([0]);
    s.light(4);
    expect(s.zoom()).toMatchObject({ kind: 'wrong', how: 'young' });
    if (a.kind === 'wrong') expect(pieceWords(a.piece)).toBe('2 billion to 1 billion years ago');
    expect(pieceWords({ old: 1000, young: 0 })).toBe('1 billion years ago to now');
  });

  it('5. Hang it inside the window hangs at the middle; outside names the nearest mark it does not straddle', () => {
    CARDS.forEach((z, i) => {
      const r = new ZoomRound([i]);
      zoomed(r);
      expect(r.hang()).toEqual({ kind: 'empty' });
      const w = windowFor(z);
      r.place(w.old);
      expect(r.hang()).toEqual({ kind: 'hung', at: hangAt(z.card) });
      r.place(w.young);
      expect(r.hang()).toEqual({ kind: 'hung', at: hangAt(z.card) });
      r.place(Math.min(r.span.old, w.old + 15));
      const miss = r.hang();
      expect(miss.kind).toBe('miss');
      if (miss.kind === 'miss') {
        expect(miss.mark > z.card.from || miss.mark < z.card.to).toBe(true);
        // Nearer now than a mark older than every year it lived.
        expect(miss.side).toBe('nearer');
        expect(miss.mark).toBeGreaterThan(z.card.from);
      }
    });
    const rex = new ZoomRound([CARDS.findIndex((z) => z.card.id === 'tyrannosaurus')]);
    zoomed(rex);
    rex.place(10);
    expect(rex.hang()).toMatchObject({ kind: 'miss', mark: 50, side: 'older', counted: true });
    expect(rex.hang()).toMatchObject({ kind: 'miss', counted: false });
  });

  it('6. two misses on a step glow its answer once; hints never pass three per card', () => {
    const r = new ZoomRound([idOf('stegosaurus')]);
    expect(r.askHint()).toBe(true);
    expect(r.askHint()).toBe(false);
    r.light(0);
    r.zoom();
    r.light(1);
    r.zoom();
    expect(r.result.hints).toBe(1);
    // Back and forth cannot earn more help on the same step.
    r.light(r.right);
    r.zoom();
    expect(r.askHint()).toBe(true);
    r.back();
    expect(r.glowing).toBe(true);
    expect(r.askHint()).toBe(false);
    r.light(r.right);
    r.zoom();
    r.light(r.right);
    r.zoom();
    expect(r.askHint()).toBe(true);
    expect(r.result.hints).toBe(3);
    expect(r.askHint()).toBe(false);
  });

  it('Back out returns one view with the piece she came from lit, never counted', () => {
    const r = new ZoomRound([1]);
    r.light(r.right);
    r.zoom();
    expect(r.back()).toBe(true);
    expect(r.step).toBe(0);
    expect(r.lit).toBe(4);
    expect(r.back()).toBe(false);
    expect(r.result).toEqual({ misses: 0, hints: 0 });
  });

  it('7. level 1 asks every path and never the same path twice in a row; level 2 deals two paths in either order', () => {
    const seen = new Set<Path>();
    let last: Path | null = null;
    for (let seed = 1; seed < 200; seed++) {
      const [i] = deal(1, new Rng(seed), last);
      const path = CARDS[i].path;
      expect(path).not.toBe(last);
      seen.add(path);
      last = path;
    }
    expect([...seen].sort()).toEqual([...PATHS].sort());
    const orders = new Set<string>();
    for (let seed = 1; seed < 300; seed++) {
      const cards = deal(2, new Rng(seed), null);
      expect(cards).toHaveLength(2);
      expect(CARDS[cards[0]].path).not.toBe(CARDS[cards[1]].path);
      orders.add(cards.map((i) => CARDS[i].path).join('>'));
    }
    // Four paths, two of them in either order.
    expect(orders.size).toBe(12);
  });

  it('7b. level 3 deals Anomalocaris, Arthropleura and one dinosaur: every dinosaur and all six orders across seeds', () => {
    const dinos = new Set<string>(),
      orders = new Set<string>();
    for (let seed = 1; seed < 400; seed++) {
      const cards = deal(3, new Rng(seed), 'dino');
      expect(cards.map((i) => CARDS[i].path).sort()).toEqual(['anomalocaris', 'arthropleura', 'dino']);
      dinos.add(CARDS[cards.find((i) => CARDS[i].path === 'dino')!].card.id);
      orders.add(cards.map((i) => CARDS[i].path).join('>'));
    }
    expect(dinos.size).toBe(CARDS.filter((z) => z.path === 'dino').length);
    expect(orders.size).toBe(6);
  });

  it('7c. level 3: every card opens the last billion first, then three different neighbouring pieces', () => {
    for (let seed = 1; seed < 50; seed++) {
      const cards = deal(3, new Rng(seed), null);
      const paths = cards.map((i) => pathOf(CARDS[i].card));
      for (const [first] of paths) expect(first).toEqual(BILLION_SPAN);
      const seconds = paths.map(([, second]) => `${second.old}-${second.young}`).sort();
      expect(seconds).toEqual(['200-0', '400-200', '600-400']);
    }
    // Arthropleura's close-view window is 358 to 278 and it hangs at 318.
    const a = CARDS[idOf('arthropleura')];
    expect(windowFor(a)).toEqual({ old: 358, young: 278 });
    expect(hangAt(a.card)).toBe(318);
  });

  it('7d. level 3 adds misses and hints across its three cards, at most three hints per card; the ghost path is clean', () => {
    const r = new ZoomRound(deal(3, new Rng(5), null));
    // A clean card: the ghost finger's path.
    const hangRight = () => {
      zoomed(r);
      r.place(hangAt(r.card));
      expect(r.hang().kind).toBe('hung');
    };
    hangRight();
    expect(r.next()).toBe(true);
    // Second card: a wrong neighbour at the billion view, then the pause sheet's hint at each step.
    r.light(r.right);
    r.zoom();
    r.light(r.right === 0 ? 1 : r.right - 1);
    expect(r.zoom()).toMatchObject({ kind: 'wrong', counted: true });
    expect(r.askHint()).toBe(true);
    r.light(r.right);
    r.zoom();
    expect(r.askHint()).toBe(true);
    r.place(hangAt(r.card));
    r.hang();
    expect(r.next()).toBe(true);
    // Third card: a hint at every step, the most it can get.
    expect(r.askHint()).toBe(true);
    r.light(r.right);
    r.zoom();
    expect(r.askHint()).toBe(true);
    r.light(r.right);
    r.zoom();
    expect(r.askHint()).toBe(true);
    expect(r.askHint()).toBe(false);
    r.place(hangAt(r.card));
    expect(r.hang().kind).toBe('hung');
    expect(r.next()).toBe(false);
    expect(r.done).toBe(true);
    expect(r.result).toEqual({ misses: 1, hints: 5 });
    // A clean level-3 round has no misses.
    const clean = new ZoomRound(deal(3, new Rng(9), null));
    for (let k = 0; k < 3; k++) {
      zoomed(clean);
      clean.place(hangAt(clean.card));
      clean.hang();
      clean.next();
    }
    expect(clean.done).toBe(true);
    expect(clean.result).toEqual({ misses: 0, hints: 0 });
  });

  it('8. levels 1–4 for school and grown-up (the only bands the module lists)', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 1, max: 4 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 4 });
    expect(levelName(3)).toBe('Three in one billion');
    expect(levelName(4)).toBe('A closer look');
    expect(levelName(9)).toBe('A closer look');
    expect(Object.keys(LEVELS).sort()).toEqual(['grownup', 'school']);
  });

  it('9. every finish line holds at every edge of the dates', () => {
    for (let a = 0; a < CARDS.length; a++)
      for (let b = 0; b < CARDS.length; b++) {
        if (CARDS[a].path === CARDS[b].path) continue;
        const f = finishLine([a, b]);
        const older = CARDS.find((z) => z.card.name === f.names[0])!.card,
          younger = CARDS.find((z) => z.card.name === f.names[1])!.card;
        expect(older.to).toBeGreaterThan(younger.from);
      }
    // Level 3's line, "Anomalocaris, then Arthropleura, then {dinosaur}": strictly older to younger at the date edges.
    for (let seed = 1; seed < 60; seed++) {
      const f = finishLine(deal(3, new Rng(seed), null));
      expect(f.key).toBe('three');
      expect(f.names.slice(0, 2)).toEqual(['Anomalocaris', 'Arthropleura']);
      const cs = f.names.map((n) => CARDS.find((z) => z.card.name === n)!.card);
      expect(cs[0].to).toBeGreaterThan(cs[1].from);
      expect(cs[1].to).toBeGreaterThan(cs[2].from);
      expect(cs[2].from).toBeLessThan(BILLION_SPAN.old);
    }
    for (const z of CARDS.filter((c) => c.path !== 'stromatolites'))
      expect(z.card.from).toBeLessThan(EARTH / 2);
    // Stromatolites are near the start: in the oldest quarter of the line.
    expect(CARDS[0].card.to).toBeGreaterThan(EARTH * 0.75);
  });
});

// ——— Layout ———

const WIDE = {
  ipad: computeView(1024, 768, NO_INSETS),
  phone: computeView(844, 390, NO_INSETS),
  tall: computeView(932, 430, { top: 0, right: 59, bottom: 21, left: 59 }),
};
const UPRIGHT = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const box = (what: string, r: Rect): Target => ({ what, ...centre(r), w: r.w, h: r.h });

/** The spans a round shows: Earth's line, each path's billion and close views. */
const SPANS: Span[] = [EARTH_SPAN, ...Object.values(PATH_PIECES).flat()];

function checkLayout(l: ZoomLayout, name: string) {
  for (const s of SPANS) {
    const rects = pieceRects(l, s);
    for (const r of rects) expect(Math.min(r.w, r.h), `${name} piece ${s.old}`).toBeGreaterThanOrEqual(100);
  }
  // Level 4's 40-million pieces at the close view.
  for (const s of Object.values(PATH_PIECES).map((p) => p[1]))
    for (const r of pieceRects(l, s, 4))
      expect(Math.min(r.w, r.h), `${name} level-4 piece ${s.old}`).toBeGreaterThanOrEqual(100);
  for (const z of CARDS) {
    const close = pathOf(z.card)[1];
    const w = windowFor(z);
    expect((w.old - w.young) * perOf(l, close), `${name} ${z.card.name} window`).toBeGreaterThanOrEqual(100);
    // The ghost finger's drop lands inside the window.
    const t = dropTime(l, close, botDrop(l, z, close));
    expect(t).not.toBeNull();
    expect(t!).toBeLessThanOrEqual(w.old);
    expect(t!).toBeGreaterThanOrEqual(w.young);
  }
}

describe('Time Zoom layout', () => {
  describe.each(Object.entries(UPRIGHT))('upright on %s', (name, v) => {
    it('3. fits: pieces, windows, buttons and tray at full size, clear of Home and the guide', () => {
      const l = zoomLayout(v);
      expect(l, name).not.toBeNull();
      checkLayout(l!, name);
      const targets: Target[] = [
        box('tray', l!.tray),
        box('Zoom in', l!.button),
        box('Back out', l!.back),
        // Neighbouring pieces share an edge; a hair's inset keeps the overlap check about real overlaps.
        ...pieceRects(l!, EARTH_SPAN).map((r, i) => box(`piece ${i}`, { ...r, y: r.y + 0.5, h: r.h - 1 })),
      ];
      expect(uprightProblems(v, targets)).toEqual([]);
      // The close view's hung row stays clear of the tray column.
      const hung = hungRect(l!, PATH_PIECES.dino[1], 0);
      expect(hung.x + hung.w).toBeLessThan(l!.tray.x);
      expect(l!.button.w).toBeGreaterThanOrEqual(BTN.w);
      expect(l!.back.h).toBeGreaterThanOrEqual(BACK.h);
    });
  });

  describe.each(Object.entries(WIDE))('sideways on %s', (name, v) => {
    it('3. fits: pieces and windows at full size; tray and buttons below the hung row, clear of the corners', () => {
      const l = zoomLayout(v);
      expect(l, name).not.toBeNull();
      checkLayout(l!, name);
      const hungBottom = l!.a.y + 30 + CARD;
      for (const r of [l!.tray, l!.button, l!.back]) {
        expect(r.y).toBeGreaterThan(hungBottom);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
        // The pet's corner: the bottom-left 200 × 205.
        expect(r.x >= 200 || r.y + r.h <= v.h - 205).toBe(true);
      }
      // Overviews between the top corner buttons (130 wide).
      for (const [a, b] of l!.overview)
        expect(Math.min(a.x, b.x) > 130 && Math.max(a.x, b.x) < v.w - 130).toBe(true);
    });
  });

  it('3b. level 3: three hung dots’ name chips stay clear of each other, the tray, the buttons and the corners', () => {
    const hit = (a: Rect, b: Rect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const orders: number[][] = [];
    for (let seed = 1; seed < 400 && orders.length < 18; seed++) {
      const o = deal(3, new Rng(seed), null);
      if (!orders.some((x) => x.join() === o.join())) orders.push(o);
    }
    expect(orders).toHaveLength(18);
    for (const [name, v] of [...Object.entries(UPRIGHT), ...Object.entries(WIDE)]) {
      const l = zoomLayout(v)!;
      // Chrome the chips must keep clear of: Home and help, the guide (upright) or the pet's corner and the corner buttons.
      const chrome: [string, Rect][] = l.wide
        ? [
            ['pet corner', { x: 0, y: v.h - 205, w: 200, h: 205 }],
            ['top-left buttons', { x: 0, y: 0, w: 130, h: 130 }],
            ['top-right buttons', { x: v.w - 130, y: 0, w: 130, h: 130 }],
          ]
        : [
            ['Home and help', { x: 0, y: 0, w: 115, h: 210 }],
            ['the guide', { x: 0, y: v.h - 170, w: 150, h: 170 }],
          ];
      const fixed: [string, Rect][] = [['tray', l.tray], ['button', l.button], ['back', l.back], ...chrome];
      for (const o of orders)
        for (const s of [EARTH_SPAN, BILLION_SPAN]) {
          const chips = dotChips(
            l,
            s,
            o.map((i) => CARDS[i].card),
          );
          chips.forEach(({ chip }, k) => {
            const what = `${name} ${s.old} ${CARDS[o[k]].card.name}`;
            expect(chip.x >= 0 && chip.y >= 0 && chip.x + chip.w <= v.w && chip.y + chip.h <= v.h, what).toBe(
              true,
            );
            for (const [n, r] of fixed) expect(hit(chip, r), `${what} on ${n}`).toBe(false);
            // Overview lines run along an edge; a chip never crosses one.
            for (const [a, b] of l.overview) {
              const line = {
                x: Math.min(a.x, b.x) - 3,
                y: Math.min(a.y, b.y) - 3,
                w: Math.abs(b.x - a.x) + 6,
                h: Math.abs(b.y - a.y) + 6,
              };
              expect(hit(chip, line), `${what} on an overview`).toBe(false);
            }
            for (const other of chips.slice(k + 1))
              expect(hit(chip, other.chip), `${what} on another chip`).toBe(false);
            // Chips stay off the dots too.
            for (const other of chips) {
              const d = other.dot;
              expect(hit(chip, { x: d.x - 13, y: d.y - 13, w: 26, h: 26 }), `${what} on a dot`).toBe(false);
            }
          });
        }
      expect(CHIP.h).toBeGreaterThanOrEqual(CHIP.size);
    }
  });

  it('rightPiece finds nothing for a span with no pieces', () => {
    expect(rightPiece(CARDS[idOf('stegosaurus')].card, [])).toBe(-1);
  });
});

// ——— Level 4, A closer look (docs/definitions/time-zoom-closer-look.md) ———

/** The close-view pieces (200-million view) that show each range card's deep window, as the definition's table has them. */
const LOOKS: Record<string, Span[]> = {
  anomalocaris: [{ old: 520, young: 480 }],
  arthropleura: [
    { old: 360, young: 320 },
    { old: 320, young: 280 },
  ],
  stegosaurus: [{ old: 160, young: 120 }],
  iguanodon: [
    { old: 160, young: 120 },
    { old: 120, young: 80 },
  ],
  tyrannosaurus: [{ old: 80, young: 40 }],
};
const HANGS: Record<string, number[]> = {
  anomalocaris: [507.5],
  arthropleura: [333, 305],
  stegosaurus: [148.5],
  iguanodon: [130, 115],
  tyrannosaurus: [67],
};
const L4 = 4;
const range = Object.keys(LOOKS).map(idOf);

/** Plays a level-4 card's two judged zooms to the close view. */
function toClose(i: number) {
  const r = new ZoomRound([i], L4);
  zoomed(r);
  expect(r.looking).toBe(true);
  return r;
}
/** Opens the close-view piece `p` (free). */
function look(r: ZoomRound, p: Span) {
  r.light(r.pieces.findIndex((q) => q.old === p.old && q.young === p.young));
  expect(r.zoom().kind).toBe('right');
  expect(r.atHang).toBe(true);
}

describe('Time Zoom level 4, A closer look', () => {
  it('1. the close view has five 40-million pieces numbered at their ends; levels 1–3 keep none and 50-million marks', () => {
    for (const i of range) {
      const close = pathOf(CARDS[i].card)[1];
      const ps = piecesOf(close, L4);
      expect(ps).toHaveLength(5);
      expect(ps[0].old).toBe(close.old);
      expect(ps[4].young).toBe(close.young);
      ps.forEach((p, k) => {
        expect(p.old - p.young).toBe(40);
        if (k) expect(p.old).toBe(ps[k - 1].young);
        expect(piecesOf(p, L4)).toEqual([]);
        expect(marksOf(p, L4).filter((m) => m % 10 !== 0)).toEqual([]);
      });
      const ends = [...new Set(ps.flatMap((p) => [p.old, p.young]))].filter((t) => t > 0);
      expect(marksOf(close, L4)).toEqual(ends);
      for (const level of [1, 2, 3]) {
        expect(piecesOf(close, level)).toEqual([]);
        expect(marksOf(close, level).every((m) => m % 50 === 0)).toBe(true);
      }
    }
  });

  it('2. each deep window is the dates widened by 2, shown by exactly the table’s pieces, each also showing dates', () => {
    for (const i of range) {
      const c = CARDS[i].card;
      const close = pathOf(c)[1];
      const shown = lookPieces(c, close).map((k) => piecesOf(close, L4)[k]);
      expect(shown, c.name).toEqual(LOOKS[c.id]);
      shown.forEach((p, k) => {
        expect(deepWindow(c, p)).toEqual(cut({ old: c.from + DEEP_PAD, young: c.to - DEEP_PAD }, p));
        // No piece holds only padding.
        expect(cut({ old: c.from, young: c.to }, p), `${c.name} ${p.old}`).not.toBeNull();
        expect(deepHang(c, p)).toBe(HANGS[c.id][k]);
        expect(wholeIn(c, p)).toBe(shown.length === 1);
      });
      piecesOf(close, L4).forEach((p, k) => {
        if (!lookPieces(c, close).includes(k)) expect(deepWindow(c, p)).toBeNull();
      });
    }
  });

  it('3. every deep window shown is at least 100 units at both layouts; Tyrannosaurus’s is under 100 at the close view', () => {
    for (const v of [...Object.values(UPRIGHT), ...Object.values(WIDE)]) {
      const l = zoomLayout(v)!;
      for (const i of range) {
        const c = CARDS[i].card;
        for (const p of LOOKS[c.id]) {
          const w = deepWindow(c, p)!;
          expect((w.old - w.young) * perOf(l, p), `${c.name} ${p.old}`).toBeGreaterThanOrEqual(100);
        }
      }
      const t = CARDS[idOf('tyrannosaurus')].card;
      expect((t.from - t.to + 2 * DEEP_PAD) * perOf(l, PATH_PIECES.dino[1])).toBeLessThan(100);
    }
  });

  it('4. the look never counts; an empty piece’s Hang it counts nothing and points the right way', () => {
    for (const i of range) {
      const c = CARDS[i].card;
      const close = pathOf(c)[1];
      piecesOf(close, L4).forEach((p, k) => {
        const r = toClose(i);
        look(r, p);
        const shows = lookPieces(c, close).includes(k);
        expect(r.empty).toBe(!shows);
        if (!shows) {
          r.place((p.old + p.young) / 2);
          const res = r.hang();
          expect(res.kind).toBe('away');
          const how = (res as { how: string }).how;
          expect(how === 'young').toBe(p.old <= c.to);
          if (how !== 'young') expect(p.young).toBeGreaterThanOrEqual(c.from);
          expect(r.hang().kind).toBe('away');
        }
        expect(r.result.misses).toBe(0);
        expect(r.result.hints).toBe(0);
        expect(r.back()).toBe(true);
        expect(r.looking).toBe(true);
        expect(r.lit).toBe(k);
      });
    }
    // The definition's example: Tyrannosaurus in 120 to 80 is "a bit too long ago".
    const r = toClose(idOf('tyrannosaurus'));
    look(r, { old: 120, young: 80 });
    expect(r.hang()).toEqual({ kind: 'away', how: 'bit' });
    // Zoom in with nothing lit says so and counts nothing.
    const q = toClose(idOf('tyrannosaurus'));
    expect(q.zoom().kind).toBe('none');
  });

  it('5. inside the cut window hangs at the dates in view; outside is a miss naming the nearest 10-million mark', () => {
    for (const i of range) {
      const c = CARDS[i].card;
      LOOKS[c.id].forEach((p, k) => {
        const r = toClose(i);
        look(r, p);
        const w = r.window!;
        r.place(w.old);
        expect(r.hang()).toEqual({ kind: 'hung', at: HANGS[c.id][k] });
        // Just outside the window, on whichever side the piece has room.
        const out = w.old + 1 <= p.old ? w.old + 1 : w.young - 1;
        const m = toClose(i);
        look(m, p);
        m.place(out);
        const res = m.hang();
        expect(res.kind, `${c.name} ${out}`).toBe('miss');
        if (res.kind !== 'miss') return;
        expect(res.mark % 10).toBe(0);
        expect(res.mark > c.from || res.mark < c.to).toBe(true);
        expect(res.side).toBe(HANGS[c.id][k] < res.mark ? 'nearer' : 'older');
        expect(m.result.misses).toBe(1);
      });
    }
  });

  it('6. level 4 deals one range card, never the same path twice in a row, all five across seeds', () => {
    const seen = new Set<string>();
    let last: Path | null = null;
    for (let seed = 1; seed < 200; seed++) {
      const d = deal(L4, new Rng(seed), last);
      expect(d).toHaveLength(1);
      const z = CARDS[d[0]];
      expect(z.path).not.toBe('stromatolites');
      expect(z.path).not.toBe(last);
      seen.add(z.card.id);
      last = z.path;
    }
    expect([...seen].sort()).toEqual(Object.keys(LOOKS).sort());
    for (let seed = 1; seed < 40; seed++)
      expect(finishLine(deal(L4, new Rng(seed), null)).key).not.toBe('stromatolites');
  });

  it('7. the third overview line and its bracket stay clear of the deep view’s numbers, buttons, tray and corners', () => {
    const hit = (a: Rect, b: Rect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const [name, v] of [...Object.entries(UPRIGHT), ...Object.entries(WIDE)]) {
      const l = zoomLayout(v)!;
      expect(l.overview).toHaveLength(3);
      const [a, b] = l.overview[2];
      // The line with a bracket's reach on either side, along its whole length.
      const band = l.wide
        ? { x: a.x, y: a.y - BRACKET, w: b.x - a.x, h: 2 * BRACKET }
        : { x: a.x - BRACKET, y: a.y, w: 2 * BRACKET, h: b.y - a.y };
      const chrome: Rect[] = l.wide
        ? [
            { x: 0, y: v.h - 205, w: 200, h: 205 },
            { x: 0, y: 0, w: 130, h: 130 },
            { x: v.w - 130, y: 0, w: 130, h: 130 },
          ]
        : [{ x: 0, y: v.h - 170, w: 150, h: 170 }];
      for (const r of [l.tray, l.button, l.back, ...chrome]) expect(hit(band, r), name).toBe(false);
      for (const i of range)
        for (const p of LOOKS[CARDS[i].card.id])
          for (const t of marksOf(p, L4)) {
            const m = markBox(l, along(l, p, t), String(t));
            expect(hit(band, m), `${name} ${t}`).toBe(false);
          }
      // Upright, the overview lines start below Home and help (the top 210).
      if (!l.wide) expect(a.y).toBeGreaterThanOrEqual(210);
    }
  });

  it('8. empty looks add no misses or hints; the look and hang share one hint, so never more than three', () => {
    const i = idOf('iguanodon');
    const r = toClose(i);
    look(r, { old: 80, young: 40 });
    r.hang();
    expect(r.askHint()).toBe(true);
    expect(r.glowing).toBe(true);
    expect(r.back()).toBe(true);
    // Still the same step: the glow stays on both pieces that show Iguanodon, and no second hint.
    expect(r.glowing).toBe(true);
    expect(r.answers.map((k) => r.pieces[k])).toEqual(LOOKS.iguanodon);
    expect(r.askHint()).toBe(false);
    look(r, LOOKS.iguanodon[1]);
    expect(r.askHint()).toBe(false);
    expect(r.result).toEqual({ misses: 0, hints: 1 });
    // Two judged misses in one piece glow the cut window; a miss in the other piece adds to the same step.
    const m = toClose(i);
    look(m, LOOKS.iguanodon[0]);
    m.place(158);
    expect(m.hang().kind).toBe('miss');
    m.back();
    look(m, LOOKS.iguanodon[1]);
    m.place(82);
    const res = m.hang();
    expect(res.kind === 'miss' && res.hint).toBe(true);
    expect(m.result.hints).toBe(1);
    // Hints across a card's three steps stop at three.
    const h = new ZoomRound([i], L4);
    for (let k = 0; k < 2; k++) {
      expect(h.askHint()).toBe(true);
      h.light(h.right);
      h.zoom();
    }
    expect(h.askHint()).toBe(true);
    h.light(0);
    h.zoom();
    expect(h.askHint()).toBe(false);
    expect(h.result.hints).toBe(3);
  });

  it('9. finish4 only when the whole range is in the opened piece; each {n} comes from the dates', () => {
    const N: Record<string, number> = {
      anomalocaris: 5,
      arthropleura: 56,
      stegosaurus: 7,
      iguanodon: 30,
      tyrannosaurus: 2,
    };
    for (const i of range) {
      const c = CARDS[i].card;
      expect(c.from - c.to).toBe(N[c.id]);
      expect(LOOKS[c.id].every((p) => wholeIn(c, p))).toBe(
        ['anomalocaris', 'stegosaurus', 'tyrannosaurus'].includes(c.id),
      );
    }
  });

  it('10. the ghost finger opens the piece with the window’s middle and hangs without a miss at both layouts', () => {
    const want: Record<string, Span> = {
      iguanodon: { old: 160, young: 120 },
      arthropleura: { old: 320, young: 280 },
    };
    for (const v of [...Object.values(UPRIGHT), ...Object.values(WIDE)]) {
      const l = zoomLayout(v)!;
      for (const i of range) {
        const c = CARDS[i].card;
        const r = toClose(i);
        const k = botLook(c, r.span);
        const p = r.pieces[k];
        if (want[c.id]) expect(p).toEqual(want[c.id]);
        look(r, p);
        const t = dropTime(l, r.span, botDrop(l, CARDS[i], r.span, r.hangPoint));
        r.place(t);
        expect(r.hang().kind, c.name).toBe('hung');
        expect(r.result).toEqual({ misses: 0, hints: 0 });
      }
    }
  });
});
