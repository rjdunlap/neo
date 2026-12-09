import { describe, expect, it } from 'vitest';
import { howToFor } from '../../content/howto';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { firstLevel, landing, levelsInOrder, stepLevel } from '../../progress/difficulty';
import { stampStudio } from './index';
import {
  LEVELS,
  PLANS,
  roundPlan,
  traceBounds,
  WHOSE_GAP,
  whoseButtonXs,
  whoseDemo,
  whosePick,
  whoseRound,
  whoseSequences,
  whoseShow,
  whoseState,
  type TraceMakerId,
} from './logic';

const PRESCHOOL = LEVELS.preschool!;
const MAKERS: readonly TraceMakerId[] = ['duck', 'paw', 'boot'];
const PRINTS = 4;
const SEEDS = Array.from({ length: 500 }, (_, i) => i + 1);
/** FNV-1a over the JSON text: a compact pin of a large structure. */
const hash = (x: unknown) => {
  let a = 0x811c9dc5;
  for (const c of JSON.stringify(x)) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0;
  return a.toString(16);
};
const wrongFor = (answer: TraceMakerId) => MAKERS.filter((m) => m !== answer);

describe('Stamp Studio level 17: which foot made this print?', () => {
  it('1. leaves levels 1-16 exactly as they were', () => {
    // Hashes taken from the commit before level 17 existed.
    expect(PLANS).toHaveLength(17);
    expect(hash(PLANS.slice(0, 16))).toBe('dd56785b');
    expect(PLANS[16].prompt).toBe('whose');
    const rounds: unknown[] = [];
    for (let l = 1; l <= 16; l++)
      for (const s of [1, 7, 42]) for (const f of [false, true]) rounds.push(roundPlan(l, new Rng(s), f));
    expect(hash(rounds)).toBe('5d09838a');
  });

  it('2. bands and landing', () => {
    expect(PRESCHOOL).toMatchObject({ min: 3, max: 17 });
    expect(levelsInOrder(PRESCHOOL)).toEqual([3, 17, 4, 5, 6, 12]);
    expect(LEVELS.lap).toEqual({ min: 1, max: 10, order: [7, 8, 1, 10, 2] });
    expect(LEVELS.toddler).toEqual({ min: 2, max: 11, order: [9, 10, 2, 11, 3] });
    expect(LEVELS.prek).toEqual({ min: 4, max: 14, order: [4, 5, 6, 12, 13, 14] });
    expect(LEVELS.school).toEqual({ min: 5, max: 16, order: [5, 6, 12, 13, 14, 15, 16] });
    const entries = stampStudio.entryLevels;
    expect(entries).toContain(17);
    // 17 is an entry level: bands that do not list it start at their easiest level.
    expect(landing(17, LEVELS.prek!, entries)).toBe(4);
    expect(landing(17, LEVELS.school!, entries)).toBe(5);
    expect(landing(17, LEVELS.toddler!, entries)).toBe(9);
    expect(landing(17, PRESCHOOL, entries)).toBe(17);
    expect(firstLevel(PRESCHOOL, entries)).toBe(3);
    // The real clamp: a saved 13 or 14 lands on 12, 15 or 16 on 17 (the nearest listed level; a tie takes the lower).
    for (const [l, to] of [
      [13, 12],
      [14, 12],
      [15, 17],
      [16, 17],
    ])
      expect(stepLevel(l, 0, PRESCHOOL), `clamp ${l}`).toBe(to);
  });

  it('3. a round has four answers, each maker, never twice in a row, all 18 sequences reachable', () => {
    expect(whoseSequences(MAKERS, PRINTS)).toHaveLength(18);
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const a = whoseRound(new Rng(seed), MAKERS, PRINTS);
      expect(a).toHaveLength(PRINTS);
      for (const m of MAKERS) expect(a, `seed ${seed}`).toContain(m);
      a.forEach((m, i) => {
        if (i) expect(m, `seed ${seed}`).not.toBe(a[i - 1]);
      });
      expect(whoseRound(new Rng(seed), MAKERS, PRINTS)).toEqual(a);
      seen.add(a.join());
    }
    expect(seen.size).toBe(18);
  });

  it('4. duck foot, cat paw and boot differ in print aspect by at least 15% pairwise', () => {
    const aspect = (id: TraceMakerId) => traceBounds(id).w / traceBounds(id).h;
    for (const [a, b] of [
      ['duck', 'paw'],
      ['duck', 'boot'],
      ['paw', 'boot'],
    ] as const)
      expect(
        Math.abs(aspect(a) - aspect(b)) / Math.min(aspect(a), aspect(b)),
        `${a} ${b}`,
      ).toBeGreaterThanOrEqual(0.15);
    expect(traceBounds('boot')).toMatchObject({ w: expect.any(Number), h: expect.any(Number) });
  });

  describe('5. accounting', () => {
    const fresh = (seed = 3) => whoseState(whoseRound(new Rng(seed), MAKERS, PRINTS));
    it('a first-try round is 0 misses and 0 hints, finishing exactly once on the fourth match', () => {
      for (const seed of SEEDS.slice(0, 60)) {
        const st = fresh(seed);
        const finishes: boolean[] = [];
        for (let i = 0; i < PRINTS; i++) {
          const r = whosePick(st, st.answers[i]);
          expect(r.result).toBe('match');
          expect(r.finish).toBe(i === PRINTS - 1);
          finishes.push(r.finish);
        }
        expect(finishes.filter(Boolean)).toHaveLength(1);
        expect(st.tally).toMatchObject({ misses: 0, hints: 0 });
        expect(st.done).toBe(true);
        expect(whosePick(st, st.answers[0])).toEqual({ result: 'none', hint: false, finish: false });
      }
    });
    it('one wrong maker then the right one is 1 miss, 0 hints', () => {
      for (const seed of SEEDS.slice(0, 60)) {
        const st = fresh(seed);
        const w = wrongFor(st.answers[0])[0];
        expect(whosePick(st, w)).toEqual({ result: 'miss', hint: false, finish: false });
        expect(st.showing).toBe(w);
        expect(whosePick(st, st.answers[0]).result).toBe('match');
        expect(st.showing).toBeNull();
        expect(st.tally).toMatchObject({ misses: 1, hints: 0 });
      }
    });
    it('two different wrong makers are 2 misses and one hint; a third wrong tap adds a miss, no second hint', () => {
      for (const seed of SEEDS.slice(0, 60)) {
        const st = fresh(seed);
        const [w1, w2] = wrongFor(st.answers[0]);
        expect(whosePick(st, w1).hint).toBe(false);
        expect(whosePick(st, w2)).toEqual({ result: 'miss', hint: true, finish: false });
        expect(st.tally).toMatchObject({ misses: 2, hints: 1 });
        expect(whosePick(st, w1)).toEqual({ result: 'miss', hint: false, finish: false });
        expect(st.tally).toMatchObject({ misses: 3, hints: 1 });
      }
    });
    it('tapping the showing wrong maker again counts nothing', () => {
      const st = fresh();
      const w = wrongFor(st.answers[0])[0];
      whosePick(st, w);
      for (let i = 0; i < 5; i++)
        expect(whosePick(st, w)).toEqual({ result: 'again', hint: false, finish: false });
      expect(st.tally).toMatchObject({ misses: 1, hints: 0 });
    });
    it('the hint allowance starts over on the next print', () => {
      const st = fresh();
      const [a, b] = wrongFor(st.answers[0]);
      whosePick(st, a);
      whosePick(st, b);
      whosePick(st, st.answers[0]);
      const [c, d] = wrongFor(st.answers[1]);
      expect(whosePick(st, c).hint).toBe(false);
      expect(whosePick(st, d).hint).toBe(true);
      expect(st.tally).toMatchObject({ misses: 4, hints: 2 });
    });
  });

  it('6b. guided first play shows the right maker, even on a fresh first print where the demo errs on purpose', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const st = whoseState(whoseRound(new Rng(seed), MAKERS, PRINTS));
      expect(whoseDemo(st, MAKERS), `seed ${seed}`).not.toBe(st.answers[0]);
      while (!st.done) {
        const m = whoseShow(st);
        expect(m, `seed ${seed}`).toBe(st.answers[st.at]);
        whosePick(st, m!);
      }
      expect(whoseShow(st)).toBeNull();
    }
  });

  it('6. the demo finishes from a fresh round in at most prints + 1 taps, one miss and no hint', () => {
    for (const seed of SEEDS) {
      const st = whoseState(whoseRound(new Rng(seed), MAKERS, PRINTS));
      let taps = 0,
        finished = false;
      while (!st.done && taps < 20) {
        const m = whoseDemo(st, MAKERS);
        expect(m, `seed ${seed}`).not.toBeNull();
        taps++;
        finished = whosePick(st, m!).finish;
      }
      expect(finished).toBe(true);
      expect(taps).toBeLessThanOrEqual(PRINTS + 1);
      expect(st.tally).toMatchObject({ misses: 1, hints: 0 });
      expect(whoseDemo(st, MAKERS)).toBeNull();
    }
  });

  const VIEWS = {
    sideways: computeView(1024, 768),
    'sideways phone': computeView(844, 390),
    'upright phone': computeView(390, 844, NO_INSETS, true),
    'portrait tablet': computeView(768, 1024, NO_INSETS, true),
  };
  it.each(Object.entries(VIEWS))('7. fits on the %s', (_, v) => {
    // The layout in whose.ts: tray at (180, 135), v.w - 350 by v.h - 290; prints at the tray's middle, WHOSE_GAP either side.
    const tray = { x: 180, y: 135, w: v.w - 350, h: v.h - 290 };
    expect(tray.w).toBeGreaterThan(0);
    const half = (id: TraceMakerId) => ({ w: traceBounds(id).w / 2, h: traceBounds(id).h / 2 });
    const cx = tray.w / 2,
      cy = tray.h / 2;
    for (const id of MAKERS) {
      const { w, h } = half(id);
      for (const x of [cx - WHOSE_GAP, cx + WHOSE_GAP]) {
        expect(x - w, `${id} left`).toBeGreaterThanOrEqual(0);
        expect(x + w, `${id} right`).toBeLessThanOrEqual(tray.w);
        expect(cy - h, `${id} top`).toBeGreaterThanOrEqual(0);
        expect(cy + h, `${id} bottom`).toBeLessThanOrEqual(tray.h);
      }
    }
    // The waiting print and any maker's print beside it stay at least 40 apart.
    for (const a of MAKERS)
      for (const b of MAKERS)
        expect(2 * WHOSE_GAP - half(a).w - half(b).w, `${a} beside ${b}`).toBeGreaterThanOrEqual(40);
    const xs = whoseButtonXs(3, v.w);
    const y = v.h - 77;
    expect(xs).toHaveLength(3);
    xs.forEach((x, i) => {
      expect(x - 60).toBeGreaterThanOrEqual(0);
      expect(x + 60).toBeLessThanOrEqual(v.w);
      expect(y - 60).toBeGreaterThanOrEqual(0);
      expect(y + 60).toBeLessThanOrEqual(v.h);
      if (i) expect(x - xs[i - 1] - 120).toBeGreaterThanOrEqual(15);
      // Clear of the pet's bottom-left corner (the shared 150 by 170 keep-out of upright-check.ts).
      const hitsPet = x - 60 < 150 && y + 60 > v.h - 170;
      expect(hitsPet, `button ${i} on the pet`).toBe(false);
    });
    // The buttons also stay below the tray.
    expect(y - 60).toBeGreaterThanOrEqual(tray.y + tray.h);
  });

  it('8. wording never calls a fresh print old', () => {
    const ids = Object.keys(SCRIPT).filter((k) => /^whosefoot\./.test(k)) as (keyof typeof SCRIPT)[];
    expect(ids.length).toBeGreaterThanOrEqual(8);
    const card = howToFor(stampStudio, 17)!;
    const text = [
      ...ids.flatMap((id) => SCRIPT[id]),
      stampStudio.describeLevel!(17),
      card.goal,
      ...card.steps,
      ...[card.finish].flat(),
      card.note ?? '',
    ];
    expect(card.steps.join(' ')).toMatch(/foot/i);
    for (const t of text) expect(t).not.toMatch(/fossil|long ago|dinosaur|million|stone|extinct/i);
  });
});
