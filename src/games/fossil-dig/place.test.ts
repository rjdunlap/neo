import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS } from '../upright-check';
import {
  authoredPlace,
  checkFirst,
  CHECK_R,
  edgeCells,
  FLAG,
  FLAGS,
  flagOf,
  helpPlace,
  LAYER_CASES,
  LAYERS,
  layerCaseOf,
  leafIn,
  LEAVES,
  LEVELS,
  makePlaceRound,
  nextBrush,
  olderAnswer,
  patLayer,
  petCorner,
  pickCard,
  placeGlowing,
  placeLayout,
  placeState,
  placeStep,
  planFor,
  RECORD_CARD_H,
  RECORD_CARD_W,
  records,
  returnCard,
  shellButtons,
  SIGN_H,
  SIGN_W,
  SLOT,
  STONE_H,
  STONE_W,
  tapLayerFlag,
  waitingCard,
  type Layer,
  type PlaceState,
  type Pt,
  type Rect,
} from './logic';

/** Fossil Dig level 3, A place, not just a picture (docs/definitions/fossil-dig-3.md). */

const brushOut = (s: PlaceState, layer: Layer): number => {
  let n = 0;
  for (
    let p = nextBrush(s.cleared[layer], leafIn(s.round, layer));
    p;
    p = nextBrush(s.cleared[layer], leafIn(s.round, layer))
  ) {
    patLayer(s, layer, p);
    if (++n > 20) break;
  }
  return n;
};

describe('level 3 plan and cases', () => {
  it('is the school window and names the place', () => {
    expect(LEVELS.school).toEqual({ min: 3, max: 3 });
    expect(planFor(3).id).toBe(3);
    expect(planFor(3).feature).toBeUndefined();
  });
  it('two leaves from LEAVES; the same-leaf case; each different leaf below once; no saw-star', () => {
    const ids = LEAVES.map((l) => l.id);
    for (const c of LAYER_CASES) {
      expect(ids).toContain(c.lower);
      expect(ids).toContain(c.upper);
      expect([c.lower, c.upper]).not.toContain('saw-star');
    }
    expect(layerCaseOf('L3-same').lower).toBe(layerCaseOf('L3-same').upper);
    const diff = LAYER_CASES.filter((c) => c.lower !== c.upper);
    expect(diff.map((c) => c.lower).sort()).toEqual(['ribbon', 'star']);
  });
});

describe('level 3 rounds', () => {
  it('the authored first round is the walk-through', () => {
    const r = authoredPlace();
    expect(r).toEqual({
      level: 3,
      caseId: 'L3-ribbon-under',
      flags: ['blue', 'yellow'],
      tray: ['upper', 'lower'],
      preCleared: [edgeCells('ribbon')[0], edgeCells('star')[0]],
    });
    expect(makePlaceRound(new Rng(1), true)).toEqual(r);
  });
  it('over 500 seeds: every case, ordered flag pair and tray order; two flags; edge pre-cleared; deterministic', () => {
    const cases = new Set<string>(),
      pairs = new Set<string>(),
      trays = new Set<string>();
    for (let seed = 1; seed <= 500; seed++) {
      const r = makePlaceRound(new Rng(seed));
      expect(makePlaceRound(new Rng(seed))).toEqual(r);
      cases.add(r.caseId);
      pairs.add(r.flags.join('-'));
      trays.add(r.tray.join('-'));
      expect(r.flags[0]).not.toBe(r.flags[1]);
      expect(new Set(r.tray).size).toBe(2);
      LAYERS.forEach((layer, i) => expect(edgeCells(leafIn(r, layer))).toContain(r.preCleared[i]));
    }
    expect(cases.size).toBe(3);
    expect(pairs.size).toBe(6);
    expect(trays.size).toBe(2);
  });
});

describe('level 3 records', () => {
  it('identity is the layer: the tray order never changes the older answer', () => {
    for (const tray of [
      ['lower', 'upper'],
      ['upper', 'lower'],
    ] as [Layer, Layer][]) {
      for (const c of LAYER_CASES) {
        const r = { ...authoredPlace(), caseId: c.id, tray };
        expect(olderAnswer(r)).toBe('lower');
        const s = placeState(r);
        const recs = records(s);
        expect(recs.map((x) => x.layer)).toEqual(['lower', 'upper']);
        expect(recs.map((x) => x.leaf)).toEqual([c.lower, c.upper]);
      }
    }
  });
  it('each layer has one flag', () => {
    const r = authoredPlace();
    expect(flagOf(r, 'lower')).toBe('blue');
    expect(flagOf(r, 'upper')).toBe('yellow');
  });
});

describe('level 3 brushing and steps', () => {
  it('the bot reaches Shown on each stone, and one stone never clears the other', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = placeState(makePlaceRound(new Rng(seed)));
      const before = [...s.cleared.upper];
      expect(brushOut(s, 'lower')).toBeLessThanOrEqual(12);
      expect(s.cleared.upper).toEqual(before);
      expect(s.shown).toEqual(['lower']);
      expect(brushOut(s, 'upper')).toBeLessThanOrEqual(12);
      expect(s.shown).toEqual(['lower', 'upper']);
    }
  });
  it('a flag before any print shows is free; a second shown card waits for the first', () => {
    const s = placeState(authoredPlace());
    expect(placeStep(s)).toBe('brush');
    expect(tapLayerFlag(s, 'blue')).toBe('early');
    expect(s.misses).toBe(0);
    brushOut(s, 'upper');
    brushOut(s, 'lower');
    expect(placeStep(s)).toBe('where');
    expect(waitingCard(s)).toBe('upper');
    expect(tapLayerFlag(s, 'yellow')).toBe('right');
    expect(waitingCard(s)).toBe('lower');
    expect(pickCard(s, 'lower')).toBe('early');
    expect(tapLayerFlag(s, 'blue')).toBe('right');
    expect(placeStep(s)).toBe('first');
    expect(tapLayerFlag(s, 'blue')).toBe('ignored');
  });
  it('back to brushing when the other stone is still dusty', () => {
    const s = placeState(authoredPlace());
    brushOut(s, 'lower');
    expect(tapLayerFlag(s, 'blue')).toBe('right');
    expect(placeStep(s)).toBe('brush');
  });
});

describe('level 3 accounting', () => {
  const ready = () => {
    const s = placeState(authoredPlace());
    brushOut(s, 'upper');
    tapLayerFlag(s, 'yellow');
    brushOut(s, 'lower');
    tapLayerFlag(s, 'blue');
    return s;
  };
  it('the walk-through: one wrong flag, one wrong Check, then right: misses 2, hints 0', () => {
    const s = placeState(authoredPlace());
    brushOut(s, 'upper');
    expect(tapLayerFlag(s, 'blue')).toBe('miss');
    expect(tapLayerFlag(s, 'yellow')).toBe('right');
    brushOut(s, 'lower');
    expect(tapLayerFlag(s, 'blue')).toBe('right');
    expect(pickCard(s, 'upper')).toBe('placed');
    expect(checkFirst(s)).toBe('miss');
    expect(s.first).toBeNull();
    expect(pickCard(s, 'lower')).toBe('placed');
    expect(checkFirst(s)).toBe('right');
    expect([s.misses, s.hints, placeStep(s)]).toEqual([2, 0, 'done']);
  });
  it('three wrong Checks glow the older record and count one hint for First', () => {
    const s = ready();
    for (let k = 0; k < 3; k++) {
      pickCard(s, 'upper');
      checkFirst(s);
    }
    expect([s.misses, s.hints]).toEqual([3, 1]);
    expect(placeGlowing(s)).toEqual({ record: 'lower' });
  });
  it('two wrong flags glow the waiting card flag; each card counts its own Where hint', () => {
    const s = placeState(authoredPlace());
    brushOut(s, 'upper');
    tapLayerFlag(s, 'blue');
    tapLayerFlag(s, 'blue');
    expect([s.misses, s.hints]).toEqual([2, 1]);
    expect(placeGlowing(s)).toEqual({ flag: 'yellow' });
    tapLayerFlag(s, 'yellow');
    brushOut(s, 'lower');
    expect(placeGlowing(s)).toBeNull();
    expect(helpPlace(s)).toBe(true);
    expect(helpPlace(s)).toBe(false);
    expect(s.hints).toBe(2);
    expect(placeGlowing(s)).toEqual({ flag: 'blue' });
  });
  it('an empty Check, swapping and returning change nothing; help while brushing counts nothing', () => {
    const s = placeState(authoredPlace());
    expect(helpPlace(s)).toBe(false);
    const t = ready();
    expect(checkFirst(t)).toBe('empty');
    expect(pickCard(t, 'upper')).toBe('placed');
    expect(pickCard(t, 'lower')).toBe('placed');
    expect(pickCard(t, 'lower')).toBe('returned');
    pickCard(t, 'upper');
    expect(returnCard(t)).toBe(true);
    expect([t.misses, t.hints, t.first]).toEqual([0, 0, null]);
  });
  it('at most three hints a round', () => {
    const s = placeState(authoredPlace());
    brushOut(s, 'upper');
    brushOut(s, 'lower');
    for (let k = 0; k < 4; k++) {
      helpPlace(s);
      tapLayerFlag(s, flagOf(s.round, waitingCard(s) ?? 'lower') === 'blue' ? 'red' : 'blue');
    }
    tapLayerFlag(s, 'yellow');
    helpPlace(s);
    tapLayerFlag(s, 'blue');
    helpPlace(s);
    helpPlace(s);
    expect(s.hints).toBe(3);
  });
});

const VIEWS = {
  landscape: computeView(1024, 768),
  portrait: computeView(768, 1024),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  ...Object.fromEntries(Object.entries(UPRIGHT_VIEWS).map(([k, v]) => [`upright ${k}`, v])),
  'upright short': computeView(375, 601, NO_INSETS, true),
};
const box = (p: Pt, w: number, h = w): Rect => ({ x: p.x - w / 2, y: p.y - h / 2, w, h });
const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, v: { w: number; h: number }) =>
  a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;
const within = (a: Rect, b: Rect) =>
  a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

describe('level 3 layout', () => {
  for (const [name, v] of Object.entries(VIEWS)) {
    it(`fits ${name}: targets ≥100, apart, clear of the pet and the shell; stones in their bands`, () => {
      const L = placeLayout(v);
      const fixed = [petCorner(v), ...shellButtons(v), L.book];
      const targets: [string, Rect][] = [
        ...LAYERS.map((l): [string, Rect] => [`${l} flag`, box(L.layerFlags[l], FLAG)]),
        ...LAYERS.map((l): [string, Rect] => [
          `${l} stone`,
          box(L.stones[l], STONE_W * L.scale, STONE_H * L.scale),
        ]),
        ...L.tray.map((p, i): [string, Rect] => [`tray ${i}`, box(p, RECORD_CARD_W, RECORD_CARD_H)]),
        ['sign', L.sign],
        ['first', box(L.firstSlot, SLOT)],
        ['check', box(L.check, 2 * CHECK_R)],
      ];
      expect(SIGN_W).toBeGreaterThanOrEqual(100);
      expect(SIGN_H).toBeGreaterThanOrEqual(100);
      for (const [n, r] of targets) {
        expect(Math.min(r.w, r.h), n).toBeGreaterThanOrEqual(100);
        expect(inside(r, v), `${n} inside`).toBe(true);
        for (const f of fixed) expect(overlap(r, f), `${n} vs shell`).toBe(false);
      }
      for (let i = 0; i < targets.length; i++)
        for (let j = i + 1; j < targets.length; j++)
          expect(overlap(targets[i][1], targets[j][1]), `${targets[i][0]} vs ${targets[j][0]}`).toBe(false);
      for (const l of LAYERS) {
        expect(
          within(box(L.stones[l], STONE_W * L.scale, STONE_H * L.scale), L.bands[l]),
          `${l} stone in band`,
        ).toBe(true);
        expect(within(box(L.layerFlags[l], FLAG), L.bands[l]), `${l} flag in band`).toBe(true);
      }
      expect(L.bands.lower.y).toBeGreaterThan(L.bands.upper.y);
      expect(within(box(L.firstSlot, SLOT), L.page) && within(box(L.check, 2 * CHECK_R), L.page)).toBe(true);
      expect(inside(L.book, v)).toBe(true);
    });
  }
  it('flags are distinct ids from FLAGS', () => expect(new Set(FLAGS.map((f) => f.id)).size).toBe(3));
});
