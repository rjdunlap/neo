import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import {
  CARD_H,
  CARD_W,
  HOPPER_MOULTS,
  HOPPER_PAIR,
  HOPPER_ROW,
  HOPPER_SPAN_START,
  HOPPER_STAGES,
  hopperGrowth,
  hopperLayout,
  hopperMoultsBy,
  hopperStageAt,
  hopperStageMid,
  HopperState,
  MONARCH_ROW,
  STRIP_TARGETS,
  stripCompareLayout,
  type StripCard,
} from './hopper';
import {
  boxesOn,
  CAMERA,
  CHANGE_MIN,
  compareLayout,
  FRAME_H,
  FRAME_W,
  HANDLE,
  SHOW_H,
  SHOW_W,
  xAtT,
} from './logic';
import { VOICE } from './voice';

/** Plays a round to the end by always taking the hint's action, the way the ghost finger does. */
function playByHints(s: HopperState, steps = 40) {
  for (let i = 0; i < steps && !s.finished; i++) {
    const a = s.hintAction();
    if (!a) {
      expect(s.advance()).toBe(true);
      continue;
    }
    if (a.kind === 'slide') s.move(a.t);
    else if (a.kind === 'camera') s.snap();
    else if (a.kind === 'change') s.tapChange(a.change);
    else s.tapCard(a.card);
  }
}

describe('the grasshopper’s ribbon', () => {
  it('stages cover [0, 1] in order with no gap; each midpoint sits inside its stage', () => {
    let last = -1;
    for (let i = 0; i <= 1000; i++) {
      const idx = HOPPER_STAGES.indexOf(hopperStageAt(i / 1000));
      expect(idx).toBeGreaterThanOrEqual(last);
      last = idx;
    }
    expect(last).toBe(2);
    for (const st of HOPPER_STAGES) expect(hopperStageAt(hopperStageMid(st))).toBe(st);
    expect(hopperStageAt(NaN)).toBe('egg');
  });

  it('the nymph grows steadily and sheds two skins in order, both while it is a nymph', () => {
    let g = 0;
    for (let t = 0.2; t < 0.72; t += 0.01) {
      expect(hopperGrowth(t)).toBeGreaterThanOrEqual(g);
      g = hopperGrowth(t);
    }
    expect(hopperGrowth(0.1)).toBe(0);
    expect(hopperGrowth(0.9)).toBe(1);
    expect([0.3, 0.4, 0.6].map(hopperMoultsBy)).toEqual([0, 1, 2]);
    for (const m of HOPPER_MOULTS) expect(hopperStageAt(m)).toBe('nymph');
    expect(HOPPER_SPAN_START.egg).toBe(0);
  });

  it('a move reports a new stage, the first skin and the first look back, each once', () => {
    const s = new HopperState();
    expect(s.move(0.3)).toEqual({ stage: 'nymph' });
    expect(s.move(0.4)).toEqual({ moult: true });
    expect(s.move(0.2)).toEqual({ back: true });
    expect(s.move(0.6)).toEqual({});
    expect(s.move(0.1)).toEqual({});
  });
});

describe('the strip', () => {
  it('keeps one snapshot per stage and opens the pair only once all three are snapped', () => {
    const s = new HopperState();
    expect(s.snap()).toEqual({ stage: 'egg', replaced: false, full: false });
    expect(s.snap()).toEqual({ stage: 'egg', replaced: true, full: false });
    expect(s.advance()).toBe(false);
    s.move(0.5);
    s.snap();
    s.move(0.9);
    expect(s.snap()).toEqual({ stage: 'adult', replaced: false, full: true });
    expect(s.snaps.size).toBe(3);
    expect(s.advance()).toBe(true);
    expect(s.phase).toBe('comparePair');
    expect(s.snap()).toBeNull();
  });
});

describe('nymph → adult', () => {
  const overlap = (a: readonly number[], b: readonly number[]) =>
    a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  it('wings and size: boxes inside the frame, apart, and at least 114 frame units on the shorter side', () => {
    const boxes: (readonly number[])[] = HOPPER_PAIR.changes.flatMap((c): (readonly number[])[] => [
      ...c.boxes,
    ]);
    for (const b of boxes) {
      expect(b[0]).toBeGreaterThanOrEqual(-FRAME_W / 2);
      expect(b[2]).toBeLessThanOrEqual(FRAME_W / 2);
      expect(b[1]).toBeGreaterThanOrEqual(-FRAME_H / 2);
      expect(b[3]).toBeLessThanOrEqual(FRAME_H / 2);
      expect(Math.min(b[2] - b[0], b[3] - b[1])).toBeGreaterThanOrEqual(114);
    }
    expect(overlap(boxes[0], boxes[1])).toBe(false);
    expect(HOPPER_PAIR.changes.map((c) => c.change)).toEqual(['wings', 'size']);
  });

  it('settles only when both are found or shown; Show me counts one hint for the pair', () => {
    const s = new HopperState();
    s.phase = 'comparePair';
    expect(s.tapChange('wings')).toEqual({ change: 'wings', fresh: true, settled: false });
    expect(s.tapChange('wings')).toEqual({ change: 'wings', fresh: false, settled: false });
    expect(s.advance()).toBe(false);
    expect(s.showMe()).toEqual({ change: 'size', fresh: true, settled: true });
    expect(s.hints).toBe(1);
    expect(s.tapChange('size')).toBeNull();
    expect(s.advance()).toBe(true);
    expect(s.phase).toBe('compareStrips');
  });

  it('two off taps in a row say "Look closely" for free; a found change resets the count', () => {
    const s = new HopperState();
    s.phase = 'comparePair';
    expect(s.tapOff()).toBe(false);
    s.tapChange('wings');
    expect(s.tapOff()).toBe(false);
    expect(s.tapOff()).toBe(true);
    expect(s.hints).toBe(0);
  });
});

describe('the two rows', () => {
  const strips = () => {
    const s = new HopperState();
    s.phase = 'compareStrips';
    return s;
  };
  const all: StripCard[] = [...MONARCH_ROW, ...HOPPER_ROW];

  it('the monarch has four stages with a chrysalis; the grasshopper three without one', () => {
    expect(MONARCH_ROW.map((c) => c.stage)).toEqual(['egg', 'caterpillar', 'chrysalis', 'butterfly']);
    expect(HOPPER_ROW.map((c) => c.stage)).toEqual(['egg', 'nymph', 'adult']);
  });

  it('step 0 accepts only the monarch’s chrysalis, step 1 only the grasshopper’s nymph; every other card nudges', () => {
    for (const step of [0, 1] as const) {
      for (const card of all) {
        const s = strips();
        if (step === 1) s.tapCard(STRIP_TARGETS[0]);
        const n = s.tapCard(card);
        const right =
          card ===
          all.find((c) => c.species === STRIP_TARGETS[step].species && c.stage === STRIP_TARGETS[step].stage);
        expect(n?.kind).toBe(right ? 'right' : 'nudge');
        if (n?.kind === 'nudge') {
          const want = step === 0 ? 'chrysalis' : card.stage === 'caterpillar' ? 'caterpillar' : 'afterEgg';
          expect(n.nudge).toBe(want);
        }
        expect(s.hints).toBe(0);
      }
    }
  });

  it('two nudges in a row add "Look closely"; the last step finishes the round', () => {
    const s = strips();
    expect(s.tapCard(MONARCH_ROW[0])).toEqual({ kind: 'nudge', nudge: 'chrysalis', look: false });
    expect(s.tapCard(HOPPER_ROW[1])).toEqual({ kind: 'nudge', nudge: 'chrysalis', look: true });
    expect(s.tapCard(STRIP_TARGETS[0])).toEqual({ kind: 'right', step: 0, shown: false, done: false });
    expect(s.tapCard(STRIP_TARGETS[1])).toEqual({ kind: 'right', step: 1, shown: false, done: true });
    expect(s.finished).toBe(true);
    expect(s.tapCard(STRIP_TARGETS[1])).toBeNull();
  });

  it('Show me settles each step and counts one hint per step', () => {
    const s = strips();
    expect(s.showMe()).toEqual({ kind: 'right', step: 0, shown: true, done: false });
    expect(s.showMe()).toEqual({ kind: 'right', step: 1, shown: true, done: true });
    expect(s.hints).toBe(2);
    expect(s.showMe()).toBeNull();
  });
});

describe('help and restart', () => {
  it('following the hint from the start finishes the round with no misses to count and no hints', () => {
    const s = new HopperState();
    playByHints(s);
    expect(s.finished).toBe(true);
    expect(s.hints).toBe(0);
  });

  it('asking for every hint on the ribbon counts at most one per stage, then the round still finishes', () => {
    const s = new HopperState();
    for (let i = 0; i < 12 && s.phase === 'ribbon'; i++) {
      const a = s.askHint();
      if (!a) break;
      if (a.kind === 'slide') s.move(a.t);
      else s.snap();
    }
    expect(s.stripFull).toBe(true);
    expect(s.hints).toBeLessThanOrEqual(3);
    expect(s.askHint()).toBeNull();
    playByHints(s);
    expect(s.finished).toBe(true);
  });

  it('every reachable state completes by the hints, also after a restart mid-way (hints stay)', () => {
    for (let cut = 0; cut < 10; cut++) {
      const s = new HopperState();
      playByHints(s, cut);
      s.showMe();
      const hints = s.hints;
      if (!s.finished) {
        s.restart();
        expect(s.phase).toBe('ribbon');
        expect(s.t).toBe(0);
        expect(s.snaps.size).toBe(0);
        expect(s.found.size).toBe(0);
        expect(s.stripStep).toBe(0);
        expect(s.hints).toBe(hints);
      }
      playByHints(s);
      expect(s.finished).toBe(true);
    }
  });

  it('every level-4 line exists and says nothing about eating, catching or keeping', () => {
    const lines = Object.entries(VOICE).filter(([k]) => k.startsWith('life.four.'));
    expect(lines.length).toBeGreaterThanOrEqual(13);
    for (const [, [text]] of lines) expect(text).not.toMatch(/\b(eat|food|catch|keep|pet|crop|pest)\b/i);
  });
});

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  'landscape 1024x768': computeView(1024, 768),
  'phone landscape 844x390': computeView(844, 390),
};

describe.each(Object.entries(views))('level 4 layout on %s', (_, v) => {
  it('the ribbon: the handle at both ends and the camera are big enough, inside and apart; three slots fit', () => {
    const L = hopperLayout(v);
    for (const t of [0, 1])
      expect(
        uprightProblems(v, [
          square(`handle t=${t}`, { x: xAtT(L, t), y: L.ribbon.y }, HANDLE),
          square('camera', L.button, CAMERA),
        ]),
      ).toEqual([]);
    expect(L.slots).toHaveLength(3);
    expect(L.slots[0].x).toBeGreaterThanOrEqual(125);
  });

  it('the pair: wings and size are big enough on both pictures and clear of Show me and the handle', () => {
    const L = compareLayout(v);
    const targets = HOPPER_PAIR.changes.flatMap((ch) =>
      ([0, 1] as const).flatMap((f) =>
        boxesOn(L, f, ch.boxes).map((b) => ({
          what: `${ch.change} ${f}`,
          x: (b.x0 + b.x1) / 2,
          y: (b.y0 + b.y1) / 2,
          w: b.x1 - b.x0,
          h: b.y1 - b.y0,
        })),
      ),
    );
    for (const t of [0, 1])
      expect(
        uprightProblems(v, [
          ...targets,
          { what: 'Show me', x: L.button.x, y: L.button.y, w: SHOW_W, h: SHOW_H },
          square(`handle t=${t}`, { x: xAtT(L, t), y: L.ribbon.y }, HANDLE),
        ]),
      ).toEqual([]);
    expect(uprightProblems(v, targets, CHANGE_MIN)).toEqual([]);
  });

  it('the rows: all seven cards and Show me are big enough, inside, apart and clear of the chrome', () => {
    const L = stripCompareLayout(v);
    const k = L.cardScale;
    const cards = [...L.monarch, ...L.hopper].map((p, i) => ({
      what: `card ${i}`,
      x: p.x,
      y: p.y,
      w: CARD_W * k,
      h: CARD_H * k,
    }));
    expect(
      uprightProblems(v, [...cards, { what: 'Show me', x: L.button.x, y: L.button.y, w: SHOW_W, h: SHOW_H }]),
    ).toEqual([]);
    expect(Math.min(CARD_W, CARD_H) * k).toBeGreaterThanOrEqual(100);
  });
});
