import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  alignments,
  allGreen,
  authored,
  BTN_H,
  BTN_W,
  CARD_H,
  CARD_W,
  claim,
  cliffColumn,
  CLIFFS,
  COL_W,
  commitLook,
  cove,
  currentStep,
  fits,
  glowing,
  glowTarget,
  gull,
  help,
  informative,
  layersLayout,
  LENS_R,
  LOOK_H,
  LOOK_W,
  LOOKS,
  lostRow,
  makeCase,
  move,
  nearestRow,
  petCorner,
  pieceSpan,
  pieceY,
  plainAnswer,
  PICTURES,
  problems,
  ROW_H,
  roundState,
  rowCount,
  rowY,
  shellButtons,
  SLOT_H,
  SLOT_W,
  splitStories,
  story,
  THICK_LAYOUTS,
  ties,
  valid,
  type Case,
  type Placement,
  type Rect,
  type RoundState,
} from './logic';

const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
};

const cases = (level: number, n = 500): Case[] =>
  Array.from({ length: n }, (_, i) => makeCase(level, new Rng(i + 1)));
const triples = (): Placement[] => {
  const out: Placement[] = [];
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      for (let c = 1; c <= 6; c++) if (a !== b && b !== c && a !== c) out.push([a, b, c]);
  return out;
};
const put = (s: RoundState, rows: Placement) => rows.forEach((r, i) => move(s, i, r));

describe('pictures and columns', () => {
  it('draws three distinct pictures, the lost one only at Gull Cliff', () => {
    for (const level of [1, 2]) {
      const layouts = new Set<string>();
      const roles = [new Set<string>(), new Set<string>(), new Set<string>()];
      for (const c of cases(level)) {
        expect(new Set(c.pictures).size).toBe(3);
        const g = gull(c),
          b = cove(c);
        expect(g).toHaveLength(6);
        const pics = g.map((l) => l.picture).filter(Boolean);
        expect(new Set(pics).size).toBe(pics.length);
        expect(pics).toContain(c.pictures[1]);
        expect(b.map((l) => l.picture)).toEqual([c.pictures[0], null, c.pictures[2]]);
        layouts.add(c.layout);
        c.pictures.forEach((p, i) => roles[i].add(p));
        expect(new Set(c.looks)).toEqual(new Set(LOOKS));
      }
      expect(layouts).toEqual(new Set(['low', 'high']));
      for (const r of roles) expect(r).toEqual(new Set(PICTURES));
    }
  });

  it('is deterministic from its seed', () => {
    for (const level of [1, 2]) expect(makeCase(level, new Rng(42))).toEqual(makeCase(level, new Rng(42)));
  });
});

describe('validity', () => {
  const c = authored(1);
  it('rejects a broken order, a picture off its twin and a squeezed wavy line', () => {
    expect(valid(c, [3, 1, 6])).toBe(false);
    expect(problems(c, [3, 1, 6])[0].reason).toBe('out-of-order');
    expect(problems(c, [2, 4, 6]).map((p) => p.reason)).toContain('picture-off-twin');
    expect(problems(c, [1, 2, 6]).map((p) => p.reason)).toEqual(['wavy-squeezed']);
    expect(problems(c, [1, 5, 6]).map((p) => p.reason)).toEqual(['wavy-squeezed']);
  });
  it('accepts the plain piece on a pictured row', () => {
    expect(valid(c, [1, 3, 6])).toBe(true);
  });
  it('enforces the stripe both ways after the look', () => {
    for (const stripe of [true, false]) {
      const k: Case = { ...authored(2), stripe };
      const on: Placement = [1, lostRow(k), 6];
      const off: Placement = [1, lostRow(k) === 3 ? 4 : 3, 6];
      expect(valid(k, on, true)).toBe(stripe);
      expect(valid(k, off, true)).toBe(!stripe);
      expect(valid(k, on)).toBe(true);
      expect(valid(k, off)).toBe(true);
    }
  });
});

describe('level 1: two stories fit', () => {
  it('always has exactly the two fits, one of each story', () => {
    for (const c of cases(1)) {
      const a = alignments(c);
      expect(a).toEqual([
        [1, 3, 6],
        [1, 4, 6],
      ]);
      expect(new Set(a.map((p) => story(c, p)))).toEqual(new Set(['in-the-mud', 'washed-away']));
      for (const r of [2, 5]) expect(problems(c, [1, r, 6]).map((p) => p.reason)).toEqual(['wavy-squeezed']);
    }
  });
});

describe('level 2: one more look', () => {
  it('leaves exactly one fit after the mud look, the stripe deciding which', () => {
    const seen = new Set<boolean>();
    for (const c of cases(2)) {
      expect(alignments(c)).toHaveLength(2);
      const after = alignments(c, true);
      expect(after).toHaveLength(1);
      expect(story(c, after[0]) === 'in-the-mud').toBe(c.stripe);
      seen.add(c.stripe);
      expect(LOOKS.filter((l) => informative(c, l))).toEqual(['lens-mud']);
    }
    expect(seen).toEqual(new Set([true, false]));
  });
});

describe('ties', () => {
  it('are all green exactly when the placement is valid, over every arrangement', () => {
    for (const c of [...cases(1, 20), ...cases(2, 20)]) {
      for (const looked of c.level >= 2 ? [false, true] : [false]) {
        for (const p of triples()) expect(allGreen(ties(c, p, looked)), `${p}`).toBe(valid(c, p, looked));
      }
    }
  });
  it('shows the squeezed band, and a slanted tie for a moved bottom piece', () => {
    const c = authored(1);
    expect(ties(c, [1, 2, 6]).bands.map((b) => b.red)).toEqual([true, false]);
    expect(ties(c, [1, 5, 6]).bands.map((b) => b.red)).toEqual([false, true]);
    const t = ties(c, [2, 4, 6]).ties.find((x) => x.piece === 0)!;
    expect([t.green, t.from, t.to]).toEqual([false, 2, 1]);
  });
});

describe('accounting and hints', () => {
  it("plays the definition's level-1 round: misses 2, hints 0", () => {
    const s = roundState(authored(1));
    expect(s.rows).toEqual([1, 2, 6]);
    expect(fits(s)).toMatchObject({ kind: 'red', reason: 'wavy-squeezed' });
    move(s, 1, 3);
    expect(fits(s)).toMatchObject({ kind: 'stamped', story: 'in-the-mud' });
    expect(fits(s)).toMatchObject({ kind: 'already' });
    expect(claim(s, 'cant-tell').kind).toBe('maybe');
    expect(claim(s, 'in-the-mud')).toMatchObject({ kind: 'other-fits', placement: [1, 4, 6] });
    expect(s.stamped).toHaveLength(2);
    expect(currentStep(s)).toBe('claim');
    expect(claim(s, 'cant-tell').kind).toBe('right');
    expect([s.misses, s.hints, s.done]).toEqual([2, 0, true]);
  });

  it('glows a fit after two red It fits, once, and a request then leaves it', () => {
    const s = roundState(authored(1));
    fits(s);
    expect(fits(s)).toMatchObject({ kind: 'red', glow: true });
    expect(s.hints).toBe(1);
    expect(glowing(s)).toEqual({ kind: 'fit', placement: [1, 3, 6] });
    expect(help(s)).toBe(false);
    expect(s.hints).toBe(1);
    put(s, [1, 3, 6]);
    fits(s);
    expect(glowing(s)).toEqual({ kind: 'fit', placement: [1, 4, 6] });
  });

  it("plays the definition's level-2 round: misses 1, hints 0", () => {
    const s = roundState(authored(2));
    expect(s.stamped).toHaveLength(2);
    expect(s.rows).toEqual([1, 3, 6]);
    expect(claim(s, 'cant-tell').kind).toBe('not-yet');
    expect(claim(s, 'in-the-mud').kind).toBe('not-yet');
    expect(commitLook(s, 'lens-wavy')).toMatchObject({ kind: 'useless', glow: false });
    expect(commitLook(s, 'lens-mud')).toEqual({ kind: 'informative', stripe: true });
    expect(commitLook(s, 'lens-shell').kind).toBe('ignored');
    move(s, 1, 4);
    expect(claim(s, 'in-the-mud').kind).toBe('right');
    expect([s.misses, s.hints]).toEqual([1, 0]);
  });

  it('two useless looks glow the mud look: misses 2, hints 1', () => {
    const s = roundState(authored(2));
    commitLook(s, 'lens-wavy');
    expect(commitLook(s, 'lens-shell')).toMatchObject({ glow: true });
    expect(glowing(s)).toEqual({ kind: 'look', look: 'lens-mud' });
    commitLook(s, 'lens-mud');
    expect(claim(s, 'in-the-mud').kind).toBe('right');
    expect([s.misses, s.hints]).toEqual([2, 1]);
  });

  it('a wrong level-2 claim shows the ruled-out story and counts', () => {
    for (const c of cases(2, 50)) {
      const s = roundState(c);
      commitLook(s, 'lens-mud');
      const r = claim(s, 'cant-tell');
      expect(r.kind).toBe('ruled-out');
      expect(valid(c, s.rows, true)).toBe(false);
      expect(s.misses).toBe(1);
    }
  });

  it('every glow leads somewhere: following it finishes its step', () => {
    for (const c of [...cases(1, 50), ...cases(2, 50)]) {
      const s = roundState(c);
      for (let guard = 0; guard < 6 && !s.done; guard++) {
        const g = glowTarget(s)!;
        if (g.kind === 'fit') {
          put(s, g.placement);
          expect(fits(s).kind).toBe('stamped');
        } else if (g.kind === 'look') expect(commitLook(s, g.look).kind).toBe('informative');
        else expect(claim(s, g.claim).kind).toBe('right');
      }
      expect([s.done, s.misses]).toEqual([true, 0]);
    }
  });

  it('a requested hint counts once per step', () => {
    const s = roundState(authored(2));
    expect(help(s)).toBe(true);
    expect(help(s)).toBe(false);
    commitLook(s, 'lens-mud');
    expect(help(s)).toBe(true);
    expect(s.hints).toBe(2);
  });
});

describe('layout', () => {
  const box = (p: { x: number; y: number }, w: number, h: number): Rect => ({
    x: p.x - w / 2,
    y: p.y - h / 2,
    w,
    h,
  });
  const overlap = (a: Rect, b: Rect) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const inside = (a: Rect, v: { w: number; h: number }) =>
    a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;
  for (const [name, v] of Object.entries(VIEWS)) {
    for (const level of [1, 2]) {
      it(`fits ${name} at level ${level}`, () => {
        const L = layersLayout(v, level);
        const top = L.bottom - 6 * ROW_H;
        const cols: [string, Rect][] = [
          ['gull', { x: L.gullX, y: top, w: COL_W, h: 6 * ROW_H }],
          ['cove', { x: L.coveX, y: top, w: COL_W, h: 6 * ROW_H }],
        ];
        const targets: [string, Rect][] = [
          ['action', box(L.action, BTN_W, BTN_H)],
          ['cant', box(L.cantTell, BTN_W, BTN_H)],
          ...L.cards.map((c, i): [string, Rect] => [`card${i}`, box(c, CARD_W, CARD_H)]),
        ];
        if (level >= 2) {
          targets.push(['slot', box(L.slot, SLOT_W, SLOT_H)]);
          L.looks.forEach((p, i) => targets.push([`look${i}`, box(p, LOOK_W, LOOK_H)]));
        }
        const fixed = [petCorner(v), ...shellButtons(v)];
        const all = [...cols, ...targets];
        for (const [n, r] of all) {
          expect(inside(r, v), `${n} inside`).toBe(true);
          for (const f of fixed) expect(overlap(r, f), `${n} vs shell`).toBe(false);
          expect(Math.min(r.w, r.h), n).toBeGreaterThanOrEqual(100);
        }
        for (let i = 0; i < all.length; i++)
          for (let j = i + 1; j < all.length; j++)
            expect(overlap(all[i][1], all[j][1]), `${all[i][0]} vs ${all[j][0]}`).toBe(false);
        expect(L.coveX - (L.gullX + COL_W)).toBeGreaterThanOrEqual(60);
        expect(inside(box(L.lens, 2 * LENS_R, 2 * LENS_R), v)).toBe(true);
        for (let r = 1; r <= 6; r++) expect(nearestRow(L, rowY(L, r) + 30)).toBe(r);
      });
    }
  }
});

describe('level 3: a third cliff', () => {
  const L3 = cases(3);
  const qOf = (c: Case) => c.q!;
  const nonNull = (ls: { picture: string | null }[]) => ls.map((l) => l.picture).filter(Boolean);

  it('draws all four pictures in every role, both layouts and qRows, and permuted cards', () => {
    const roles = [new Set<string>(), new Set<string>(), new Set<string>(), new Set<string>()];
    const layouts = new Set<string>(),
      qRows = new Set<number>();
    for (const c of L3) {
      expect(c.level).toBe(3);
      expect(new Set([...c.pictures, c.q]).size).toBe(4);
      [...c.pictures, c.q!].forEach((p, i) => roles[i].add(p));
      layouts.add(c.layout);
      qRows.add(c.qRow!);
      expect([...c.looks].sort()).toEqual([...CLIFFS].sort());
    }
    for (const r of roles) expect(r).toEqual(new Set(PICTURES));
    expect(layouts).toEqual(new Set(['early', 'late']));
    expect(qRows).toEqual(new Set([3, 4]));
  });

  it('has an authored first round and is deterministic', () => {
    const a = authored(3);
    expect(a.pictures).toEqual(['curl', 'fan', 'ribbon']);
    expect(a.q).toBe('dot');
    expect(a.layout).toBe('early');
    expect(a.qRow).toBe(4);
    expect(a.looks).toEqual(['cliff-new', 'cliff-both', 'cliff-old']);
    expect(makeCase(3, new Rng(1), true)).toEqual(a);
    for (let i = 1; i <= 50; i++) expect(makeCase(3, new Rng(i))).toEqual(makeCase(3, new Rng(i)));
  });

  it('builds the columns', () => {
    for (const c of L3) {
      const [p1, p2, p3] = c.pictures;
      const g = gull(c);
      expect(g[0].picture).toBe(p1);
      expect(g[5].picture).toBe(p3);
      expect(g[lostRow(c) - 1].picture).toBe(p2);
      expect([2, 5]).toContain(lostRow(c));
      expect(g[2].picture).toBeNull();
      expect(g[3].picture).toBeNull();
      expect(g.some((l) => l.stripe)).toBe(false);
      expect(g.map((l) => l.picture)).not.toContain(qOf(c));
      expect(cove(c).map((l) => l.picture)).toEqual([p1, qOf(c), p3]);

      const both = cliffColumn(c, 'cliff-both');
      const lo = Math.min(lostRow(c), c.qRow!),
        hi = Math.max(lostRow(c), c.qRow!);
      expect(both.layers).toHaveLength(hi - lo + 1);
      expect(both.layers.length).toBeGreaterThanOrEqual(2);
      expect(both.layers.length).toBeLessThanOrEqual(3);
      expect(both.base).toBe(lo);
      expect(lo).toBeGreaterThanOrEqual(2);
      expect(hi).toBeLessThanOrEqual(5);
      expect(both.layers[lostRow(c) - lo].picture).toBe(p2);
      expect(both.layers[c.qRow! - lo].picture).toBe(qOf(c));
      expect(nonNull(both.layers)).toHaveLength(2);

      const kelp = cliffColumn(c, 'cliff-new');
      expect(nonNull(kelp.layers)).toEqual([qOf(c)]);
      expect(kelp.base).toBeNull();
      const pebble = cliffColumn(c, 'cliff-old');
      expect(nonNull(pebble.layers)).toEqual([p3]);
    }
  });

  it('resolves alignments before and after the lay', () => {
    for (const c of L3) {
      const before = [
        [1, 3, 6],
        [1, 4, 6],
      ];
      expect(alignments(c)).toEqual(before);
      expect(alignments(c, true)).toEqual([[1, c.qRow!, 6]]);
      expect(informative(c, 'cliff-both')).toBe(true);
      expect(informative(c, 'cliff-new')).toBe(false);
      expect(informative(c, 'cliff-old')).toBe(false);
      for (const r of [2, 5])
        expect(problems(c, [1, r, 6], true).map((p) => p.reason)).not.toContain('picture-off-twin');
      for (const r of [2, 5]) expect(problems(c, [1, r, 6]).map((p) => p.reason)).toEqual(['wavy-squeezed']);
      expect(story(c, [1, 3, 6])).toBe('row-3');
      expect(story(c, [1, 4, 6])).toBe('row-4');
    }
  });

  it('draws the q tie only after Driftwood Point, and valid means nothing red', () => {
    for (const c of L3.slice(0, 100)) {
      for (const p of triples()) {
        const t0 = ties(c, p);
        expect(t0.ties.some((x) => x.piece === 1)).toBe(false);
        for (const looked of [false, true]) {
          const t = ties(c, p, looked);
          expect(valid(c, p, looked)).toBe(allGreen(t));
          if (looked) {
            const q = t.ties.find((x) => x.piece === 1)!;
            expect(q.to).toBe(c.qRow);
            expect(q.green).toBe(p[1] === c.qRow);
          }
        }
      }
    }
  });

  it('plays the scripted round with misses 2 and hints 0', () => {
    const s = roundState(authored(3));
    expect(s.rows).toEqual([1, 2, 6]);
    expect(currentStep(s)).toBe('arrange');
    expect(fits(s).kind).toBe('red');
    put(s, [1, 3, 6]);
    expect(fits(s).kind).toBe('stamped');
    put(s, [1, 4, 6]);
    expect(fits(s).kind).toBe('stamped');
    expect(currentStep(s)).toBe('look');
    expect(commitLook(s, 'cliff-new').kind).toBe('useless');
    expect(commitLook(s, 'cliff-both').kind).toBe('informative');
    expect(s.looked).toBe(true);
    expect(currentStep(s)).toBe('claim');
    expect(claim(s, 'row-4')).toEqual({ kind: 'right', claim: 'row-4' });
    expect(s.done).toBe(true);
    expect(s.misses).toBe(2);
    expect(s.hints).toBe(0);
  });

  it("counts a hint after two useless lays, and treats Can't tell by timing", () => {
    for (const c of L3.slice(0, 100)) {
      const s = roundState(c);
      expect(claim(s, 'cant-tell').kind).toBe('ignored');
      put(s, [1, 3, 6]);
      fits(s);
      expect(claim(s, 'cant-tell').kind).toBe('maybe');
      put(s, [1, 4, 6]);
      fits(s);
      expect(claim(s, 'cant-tell').kind).toBe('not-yet');
      expect(claim(s, 'row-3').kind).toBe('not-yet');
      expect(s.misses).toBe(0);
      expect(commitLook(s, 'cliff-new').kind).toBe('useless');
      expect(commitLook(s, 'cliff-old').kind).toBe('useless');
      expect(s.misses).toBe(2);
      expect(s.hints).toBe(1);
      expect(commitLook(s, 'cliff-both').kind).toBe('informative');
      expect(claim(s, 'cant-tell').kind).toBe('tied-now');
      expect(s.misses).toBe(3);
      const wrong = c.qRow === 3 ? 'row-4' : 'row-3';
      expect(claim(s, wrong).kind).toBe('ruled-out');
      expect(s.misses).toBe(4);
      expect(claim(s, c.qRow === 3 ? 'row-3' : 'row-4').kind).toBe('right');
      expect(s.hints).toBe(2); // two claim-step misses add the claim hint
    }
  });

  it('leaves levels 1 and 2 untouched', () => {
    for (const level of [1, 2])
      for (let i = 1; i <= 50; i++) {
        const c = makeCase(level, new Rng(i));
        expect(c.q).toBeUndefined();
        expect(c.qRow).toBeUndefined();
        const r = new Rng(i);
        const pool = r.shuffle([...PICTURES]);
        expect(c.pictures).toEqual([pool[0], pool[1], pool[2]]);
        expect(c.layout).toBe(r.chance(0.5) ? 'low' : 'high');
        if (level === 2) expect(c.stripe).toBe(r.chance(0.5));
        expect(c.looks).toEqual(r.shuffle([...LOOKS]));
      }
  });
});

describe('level 4: a thick plain piece', () => {
  const L4 = cases(4);
  const FITS: Placement[] = [
    [1, 3, 7],
    [1, 4, 7],
  ];
  const withLayout = (layout: Case['layout']): Case => ({ ...authored(4), layout });

  it('covers every picture role and all five layouts, deterministically', () => {
    const roles = [new Set<string>(), new Set<string>(), new Set<string>()];
    const rows = new Set<number>();
    for (const c of L4) {
      expect(c.level).toBe(4);
      expect(new Set(c.pictures).size).toBe(3);
      c.pictures.forEach((p, i) => roles[i].add(p));
      expect(THICK_LAYOUTS).toContain(c.layout);
      rows.add(lostRow(c));
      expect(c.looks).toEqual([]);
    }
    for (const r of roles) expect(r).toEqual(new Set(PICTURES));
    expect(rows).toEqual(new Set([2, 3, 4, 5, 6]));
    expect(makeCase(4, new Rng(42))).toEqual(makeCase(4, new Rng(42)));
    expect(authored(4).layout).toBe('middle-mud');
    expect(lostRow(authored(4))).toBe(4);
    expect(makeCase(4, new Rng(1), true)).toEqual(authored(4));
    expect(makeCase(4, new Rng(99), true)).toEqual(authored(4));
  });

  it('gives Gull Cliff seven rows and the plain piece two rows', () => {
    expect(rowCount(4)).toBe(7);
    for (const l of [1, 2, 3]) expect(rowCount(l)).toBe(6);
    for (const c of L4) {
      const g = gull(c);
      expect(g).toHaveLength(7);
      expect(g[0].picture).toBe(c.pictures[0]);
      expect(g[6].picture).toBe(c.pictures[2]);
      expect(g[lostRow(c) - 1].picture).toBe(c.pictures[1]);
      expect(g.filter((l) => l.picture)).toHaveLength(3);
      expect(cove(c).map((l) => l.picture)).toEqual([c.pictures[0], null, c.pictures[2]]);
      expect(pieceSpan(c, 1)).toBe(2);
      expect(pieceSpan(c, 0)).toBe(1);
      expect(pieceSpan(c, 2)).toBe(1);
    }
    for (const l of [1, 2, 3]) for (let i = 0; i < 3; i++) expect(pieceSpan(authored(l), i)).toBe(1);
  });

  it('has exactly two fits, and the squeezed neighbours are red', () => {
    for (const c of L4) {
      expect(alignments(c)).toEqual(FITS);
      for (const r of [2, 5]) expect(problems(c, [1, r, 7]).map((p) => p.reason)).toEqual(['wavy-squeezed']);
    }
  });

  it('valid agrees with all-green ties across every placement', () => {
    for (const layout of THICK_LAYOUTS) {
      const c = withLayout(layout);
      let n = 0;
      for (let a = 1; a <= 7; a++)
        for (let b = 1; b <= 6; b++)
          for (let d = 1; d <= 7; d++) {
            const p: Placement = [a, b, d];
            n++;
            expect(valid(c, p), `${layout} ${p}`).toBe(allGreen(ties(c, p)));
          }
      expect(n).toBe(294);
    }
  });

  it("tells each layout's stories", () => {
    const want: Record<string, [string, string]> = {
      'low-gap': ['washed-away', 'washed-away'],
      'low-split': ['in-the-mud', 'washed-away'],
      'middle-mud': ['in-the-mud', 'in-the-mud'],
      'high-split': ['washed-away', 'in-the-mud'],
      'high-gap': ['washed-away', 'washed-away'],
    };
    const answer: Record<string, string> = {
      'low-gap': 'washed-away',
      'low-split': 'cant-tell',
      'middle-mud': 'in-the-mud',
      'high-split': 'cant-tell',
      'high-gap': 'washed-away',
    };
    for (const layout of THICK_LAYOUTS) {
      const c = withLayout(layout);
      expect(FITS.map((p) => story(c, p))).toEqual(want[layout]);
      expect(plainAnswer(c)).toBe(answer[layout]);
      expect(splitStories(c)).toBe(answer[layout] === 'cant-tell');
    }
  });

  it("starts on the lower red fit and counts free moves, repeats and early Can't tell as no miss", () => {
    const s = roundState(authored(4));
    expect(s.rows).toEqual([1, 2, 7]);
    expect(currentStep(s)).toBe('arrange');
    put(s, [1, 3, 7]);
    expect(fits(s)).toMatchObject({ kind: 'stamped', story: 'in-the-mud', index: 0 });
    expect(fits(s).kind).toBe('already');
    expect(claim(s, 'cant-tell').kind).toBe('maybe');
    expect(s.misses).toBe(0);
  });

  it('scripted authored round gives misses 2, hints 0', () => {
    const s = roundState(authored(4));
    fits(s); // red on row 2
    put(s, [1, 3, 7]);
    fits(s);
    put(s, [1, 4, 7]);
    fits(s);
    claim(s, 'cant-tell');
    expect(claim(s, 'in-the-mud').kind).toBe('right');
    expect({ misses: s.misses, hints: s.hints, done: s.done }).toEqual({ misses: 2, hints: 0, done: true });
  });

  const stamped = (c: Case): RoundState => {
    const s = roundState(c);
    for (const p of FITS) {
      put(s, p);
      expect(fits(s).kind).toBe('stamped');
    }
    return s;
  };

  it("same-story Can't tell is a miss on the gap and mud layouts, and the story wins", () => {
    for (const [layout, win] of [
      ['low-gap', 'washed-away'],
      ['high-gap', 'washed-away'],
      ['middle-mud', 'in-the-mud'],
    ] as const) {
      const s = stamped(withLayout(layout));
      expect(claim(s, 'cant-tell')).toMatchObject({ kind: 'same-story' });
      expect(s.misses).toBe(1);
      expect(s.done).toBe(false);
      expect(claim(s, win)).toEqual({ kind: 'right', claim: win });
    }
  });

  it("a story card on a split layout is both-fit and Can't tell wins", () => {
    for (const layout of ['low-split', 'high-split'] as const) {
      const s = stamped(withLayout(layout));
      expect(claim(s, 'in-the-mud')).toMatchObject({ kind: 'both-fit' });
      expect(claim(s, 'washed-away')).toMatchObject({ kind: 'both-fit', glow: true });
      expect(s.misses).toBe(2);
      expect(s.hints).toBe(1);
      expect(glowing(s)).toEqual({ kind: 'claim', claim: 'cant-tell' });
      expect(claim(s, 'cant-tell')).toEqual({ kind: 'right', claim: 'cant-tell' });
    }
  });

  it('the glow walk finishes every case with no misses', () => {
    for (const c of [...L4, ...THICK_LAYOUTS.map(withLayout), authored(4)]) {
      const s = roundState(c);
      for (let guard = 0; guard < 6 && currentStep(s) === 'arrange'; guard++) {
        const t = glowTarget(s);
        expect(t?.kind).toBe('fit');
        if (t?.kind !== 'fit') break;
        put(s, t.placement);
        expect(fits(s).kind).toBe('stamped');
      }
      expect(currentStep(s)).toBe('claim');
      const t = glowTarget(s);
      expect(t?.kind).toBe('claim');
      if (t?.kind !== 'claim') continue;
      expect(claim(s, t.claim).kind).toBe('right');
      expect(s).toMatchObject({ misses: 0, hints: 0, done: true });
    }
  });

  it('keeps the thick piece inside the column and the layout maths consistent', () => {
    const s = roundState(authored(4));
    move(s, 1, 7);
    expect(s.rows[1]).toBe(6);
    move(s, 1, 0);
    expect(s.rows[1]).toBe(1);
    const L = layersLayout(VIEWS.landscape, 4);
    expect(L.rows).toBe(7);
    for (let r = 1; r <= 6; r++) {
      expect(pieceY(L, r, 2)).toBe(L.bottom - (r + 0) * ROW_H);
      expect(nearestRow(L, pieceY(L, r, 2), 2)).toBe(r);
      expect(nearestRow(L, pieceY(L, r, 2) + 30, 2)).toBe(r);
    }
    for (let r = 1; r <= 7; r++) expect(nearestRow(L, rowY(L, r) + 30)).toBe(r);
    expect(pieceY(L, 3, 1)).toBe(rowY(L, 3));
  });

  for (const [name, v] of Object.entries(VIEWS)) {
    it(`lays out level 4 on ${name}`, () => {
      const L = layersLayout(v, 4);
      const top = L.bottom - 7 * ROW_H;
      const box = (p: { x: number; y: number }, w: number, h: number): Rect => ({
        x: p.x - w / 2,
        y: p.y - h / 2,
        w,
        h,
      });
      const overlap = (a: Rect, b: Rect) =>
        a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      const all: [string, Rect][] = [
        ['gull', { x: L.gullX, y: top, w: COL_W, h: 7 * ROW_H }],
        ['cove', { x: L.coveX, y: top, w: COL_W, h: 7 * ROW_H }],
        ['action', box(L.action, BTN_W, BTN_H)],
        ['cant', box(L.cantTell, BTN_W, BTN_H)],
        ...L.cards.map((c, i): [string, Rect] => [`card${i}`, box(c, CARD_W, CARD_H)]),
      ];
      for (const [n, r] of all) {
        expect(r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h, `${n} inside`).toBe(true);
        for (const f of [petCorner(v), ...shellButtons(v)])
          expect(overlap(r, f), `${n} vs shell`).toBe(false);
        expect(Math.min(r.w, r.h), n).toBeGreaterThanOrEqual(100);
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          expect(overlap(all[i][1], all[j][1]), `${all[i][0]} vs ${all[j][0]}`).toBe(false);
      expect(L.coveX - (L.gullX + COL_W)).toBeGreaterThanOrEqual(60);
    });
  }
});
