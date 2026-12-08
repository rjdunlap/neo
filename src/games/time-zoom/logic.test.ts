import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  BACK,
  botDrop,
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
  pathOf,
  PATHS,
  perOf,
  pieceRects,
  piecesOf,
  pieceWords,
  rightPiece,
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

  it('8. levels 1–3 for school and grown-up (the only bands the module lists)', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 1, max: 3 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 3 });
    expect(levelName(3)).toBe('Three in one billion');
    expect(levelName(9)).toBe('Three in one billion');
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
