import { describe, expect, it } from 'vitest';
import {
  acceptedFrameStrips,
  aimAt,
  allFrames,
  COLS,
  frameAccepted,
  frameDistance,
  frameFacts,
  framePlan,
  FrameRound,
  HIDE,
  inside,
  isFrameLevel,
  maxX,
  maxY,
  nextFrameRepair,
  objectsIn,
  resized,
  ROWS,
  SHED,
  unmetFrameRequirement,
  type Frame,
  type FrameStrip,
} from './frame';
import { isCutLevel } from './cut';

const W = (x: number, y: number): Frame => ({ size: 'wide', x, y });
const C = (x: number, y: number): Frame => ({ size: 'close', x, y });
const FRAMES = allFrames();
function* strips(slots: number, withEmpty = false, prefix: FrameStrip = []): Generator<FrameStrip> {
  if (prefix.length === slots) return yield prefix;
  for (const f of withEmpty ? [null, ...FRAMES] : FRAMES) yield* strips(slots, withEmpty, [...prefix, f]);
}
const premiere = (r: FrameRound) => {
  expect(r.begin('premiere')).toBe(true);
  return r.complete();
};

describe('Movie Night levels 6–7: the coarse grid and what a frame tells', () => {
  it('has 6 wide and 15 close frames, wide first, row by row', () => {
    expect(FRAMES).toHaveLength(21);
    expect(FRAMES.filter((f) => f.size === 'wide')).toHaveLength(6);
    expect(FRAMES.slice(0, 7)).toEqual([W(0, 0), W(1, 0), W(2, 0), W(0, 1), W(1, 1), W(2, 1), C(0, 0)]);
    expect(FRAMES.at(-1)).toEqual(C(4, 2));
    for (const f of FRAMES) {
      expect(f.x).toBeLessThanOrEqual(maxX(f.size));
      expect(f.y).toBeLessThanOrEqual(maxY(f.size));
    }
  });

  it('routes levels 4–5 to the picture cards and 6–7 to the viewfinder', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(isCutLevel)).toEqual([false, false, false, true, true, false, false]);
    expect([1, 2, 3, 4, 5, 6, 7].map(isFrameLevel)).toEqual([false, false, false, false, false, true, true]);
  });

  it('a wide frame never tells a detail and a close frame never tells where', () => {
    for (const scene of [SHED, HIDE])
      for (const f of FRAMES) {
        const facts = frameFacts(scene, f);
        for (const o of objectsIn(scene, f)) {
          for (const d of o.detailFacts) expect(facts.includes(d)).toBe(f.size === 'close');
          for (const w of o.wideOnlyFacts) expect(facts.includes(w)).toBe(f.size === 'wide');
          for (const k of o.facts) expect(facts).toContain(k);
        }
      }
    // Wide (1, 0) holds both the shed and the hook but shows no key.
    expect(frameFacts(SHED, W(1, 0))).toEqual(['where:shed', 'thing:hook']);
    expect(frameFacts(SHED, C(4, 2))).toEqual(['thing:hook', 'detail:key']);
  });

  it('every object stands in its own cell of the grid', () => {
    for (const scene of [SHED, HIDE]) {
      const cells = scene.map((o) => o.at.join(','));
      expect(new Set(cells).size).toBe(cells.length);
      for (const o of scene) {
        expect(o.at[0]).toBeGreaterThanOrEqual(0);
        expect(o.at[0]).toBeLessThan(COLS);
        expect(o.at[1]).toBeLessThan(ROWS);
      }
    }
  });

  it('level 6: 4 wide frames show the shed and 4 close frames the key, never both in one shot', () => {
    const shed = FRAMES.filter((f) => frameFacts(SHED, f).includes('where:shed'));
    const key = FRAMES.filter((f) => frameFacts(SHED, f).includes('detail:key'));
    expect(shed).toEqual([W(0, 0), W(1, 0), W(0, 1), W(1, 1)]);
    expect(key).toEqual([C(3, 1), C(4, 1), C(3, 2), C(4, 2)]);
    expect(shed.filter((f) => key.includes(f))).toEqual([]);
  });

  it('level 7: 4 frames show Bunny, 4 show Duck, none both; wide frames on the log leak Duck', () => {
    const has = (id: string) => FRAMES.filter((f) => objectsIn(HIDE, f).some((o) => o.id === id));
    expect(has('bunny')).toEqual([W(0, 0), W(0, 1), C(0, 0), C(0, 1)]);
    expect(has('duck')).toEqual([W(2, 0), W(2, 1), C(4, 1), C(4, 2)]);
    for (const f of FRAMES)
      expect(objectsIn(HIDE, f).filter((o) => o.id === 'bunny' || o.id === 'duck').length).toBeLessThan(2);
    for (const f of [W(2, 0), W(2, 1)]) expect(objectsIn(HIDE, f).map((o) => o.id)).toContain('log');
  });

  it('a tapped cell aims a frame of either size that holds it, and switching size stays in bounds', () => {
    for (const size of ['wide', 'close'] as const)
      for (let cy = 0; cy < ROWS; cy++)
        for (let cx = 0; cx < COLS; cx++) {
          const f = aimAt(size, cx, cy);
          expect(inside(f, [cx, cy])).toBe(true);
          expect(FRAMES).toContainEqual(f);
        }
    for (const f of FRAMES)
      for (const size of ['wide', 'close'] as const) expect(FRAMES).toContainEqual(resized(f, size));
    // The ghost finger's taps land on the frames the definition walks through.
    expect(aimAt('wide', 1, 1)).toEqual(W(0, 0));
    expect(aimAt('close', 4, 2)).toEqual(C(4, 2));
    expect(aimAt('wide', 0, 1)).toEqual(W(0, 0));
    expect(aimAt('close', 2, 2)).toEqual(C(2, 2));
    expect(aimAt('close', 5, 2)).toEqual(C(4, 2));
  });
});

describe('Movie Night levels 6–7: the exact accepted strips', () => {
  it('level 6 accepts exactly 32 of the 441 full strips, both orders', () => {
    const all = [...strips(2)];
    expect(all).toHaveLength(441);
    expect(all.filter((s) => frameAccepted(6, s))).toHaveLength(32);
    const accepted = acceptedFrameStrips(6);
    expect(accepted).toHaveLength(32);
    expect(accepted.filter((s) => s[0].size === 'wide')).toHaveLength(16);
    expect(accepted.filter((s) => s[0].size === 'close')).toHaveLength(16);
  });

  it('level 7 accepts exactly 480 of the 9,261 full strips: (17² − 13²) × 4', () => {
    const all = [...strips(3)];
    expect(all).toHaveLength(9261);
    expect(acceptedFrameStrips(7)).toHaveLength((17 ** 2 - 13 ** 2) * 4);
    expect(all.filter((s) => frameAccepted(7, s))).toHaveLength(480);
    for (const s of acceptedFrameStrips(7)) {
      expect(objectsIn(HIDE, s[2]).map((o) => o.id)).toContain('duck');
      for (const f of s.slice(0, 2)) expect(objectsIn(HIDE, f).map((o) => o.id)).not.toContain('duck');
    }
  });

  it('passes the Photo Safari overlap test: framing decides what is out across shots, not one tapped animal', () => {
    // Level 7: the right animal in the wrong shot is the mistake, so no single shot is ever enough.
    expect(frameAccepted(7, [C(4, 2), C(0, 1), C(4, 2)])).toBe(false);
    expect(unmetFrameRequirement(7, [C(4, 2), C(0, 1), C(4, 2)])?.line).toBe('mn.hideEarlyRequest');
    // Level 6: two shots of the same thing at different sizes tell different things.
    expect(frameFacts(SHED, W(1, 1))).not.toEqual(frameFacts(SHED, C(4, 2)));
  });

  it('never accepts a partial strip or a frame outside the grid', () => {
    expect(frameAccepted(6, [W(0, 0), null])).toBe(false);
    expect(frameAccepted(6, [W(0, 0)])).toBe(false);
    expect(frameAccepted(6, [W(0, 0), C(5, 2)])).toBe(false);
    expect(frameAccepted(6, [W(0, 0), C(4, 2)])).toBe(true);
  });
});

describe('Movie Night levels 6–7: which request comes first', () => {
  it('level 6 asks for the shed wide, then the key close', () => {
    expect(unmetFrameRequirement(6, [null, null])?.line).toBe('mn.shedWideRequest');
    expect(unmetFrameRequirement(6, [C(4, 2), null])?.line).toBe('mn.shedWideRequest');
    expect(unmetFrameRequirement(6, [W(1, 0), null])?.line).toBe('mn.keyCloseRequest');
  });

  it('level 7 asks for the seeking, then Duck kept out, then Duck hiding at the end', () => {
    expect(unmetFrameRequirement(7, [null, null, null])?.line).toBe('mn.seekRequest');
    expect(unmetFrameRequirement(7, [W(0, 0), W(2, 1), null])?.line).toBe('mn.hideEarlyRequest');
    expect(unmetFrameRequirement(7, [W(0, 0), C(2, 2), C(0, 0)])?.line).toBe('mn.hideEndRequest');
    expect(unmetFrameRequirement(7, [W(0, 0), C(2, 2), C(4, 2)])).toBeUndefined();
  });

  it('every request pictures a frame that shows what it asks', () => {
    for (const level of [6, 7]) {
      const p = framePlan(level);
      for (const r of p.requirements) {
        expect(objectsIn(p.scene, r.show).map((o) => o.id)).toContain(r.point);
        expect(FRAMES).toContainEqual(r.show);
      }
    }
  });
});

describe('Movie Night levels 6–7: the repair rule', () => {
  it.each([
    [6, 2],
    [7, 3],
  ])(
    'level %i: from every strip, empties included, the distance drops by one each step, in at most %i',
    (level, most) => {
      let worst = 0;
      for (const start of strips(most, true)) {
        let s = [...start],
          steps = 0;
        const target = () => Math.min(...acceptedFrameStrips(level).map((t) => frameDistance(s, t)));
        let d = target();
        while (!frameAccepted(level, s)) {
          const r = nextFrameRepair(level, s)!;
          expect(r).toBeDefined();
          s[r.slot] = r.frame;
          s = [...s];
          const next = target();
          expect(next).toBe(d - 1);
          d = next;
          steps++;
        }
        worst = Math.max(worst, steps);
        expect(nextFrameRepair(level, s)).toBeUndefined();
      }
      expect(worst).toBe(most);
    },
    60_000,
  );

  it('keeps her own good shots where a target allows', () => {
    const r = nextFrameRepair(6, [C(3, 1), null]);
    expect(r).toEqual({ slot: 1, frame: W(0, 0) });
  });
});

describe('Movie Night levels 6–7: shooting, Watch, Premiere and accounting', () => {
  it('stamps a frame into a slot, the same frame twice is no edit, and Undo restores', () => {
    const r = new FrameRound(6);
    expect(r.shoot(0, W(0, 0))).toBe(true);
    expect(r.shoot(0, W(0, 0))).toBe(false);
    expect(r.shoot(1, W(0, 0))).toBe(true);
    expect(r.shoot(2, W(0, 0))).toBe(false);
    expect(r.shoot(1, C(5, 3))).toBe(false);
    expect(r.remove(1)).toBe(true);
    expect(r.strip).toEqual([W(0, 0), null]);
    expect(r.undo()).toBe(true);
    expect(r.strip).toEqual([W(0, 0), W(0, 0)]);
  });

  it('offers Watch for any nonempty strip and Premiere only for a full one, neither costing a miss', () => {
    const r = new FrameRound(6);
    expect(r.begin('watch')).toBe(false);
    expect(r.begin('premiere')).toBe(false);
    r.shoot(0, C(4, 2));
    expect(r.begin('watch')).toBe(true);
    expect(r.complete()).toMatchObject({ kind: 'watch', ok: false });
    expect(r.begin('premiere')).toBe(false);
    expect([r.misses, r.hints, r.failures]).toEqual([0, 0, 0]);
  });

  it('counts a wrong Premiere 0/0, then 1 miss and 1 hint, then 1 more miss (level 6)', () => {
    const r = new FrameRound(6);
    r.shoot(0, C(4, 2));
    r.shoot(1, C(4, 2));
    expect(premiere(r)).toMatchObject({ ok: false, request: { line: 'mn.shedWideRequest' } });
    expect([r.misses, r.hints, r.automaticHint]).toEqual([0, 0, false]);
    premiere(r);
    expect([r.misses, r.hints, r.automaticHint]).toEqual([1, 1, true]);
    premiere(r);
    expect([r.misses, r.hints]).toEqual([2, 1]);
  });

  it('counts the same way at level 7 and finishes once after a good Premiere', () => {
    const r = new FrameRound(7);
    r.shoot(0, W(0, 0));
    r.shoot(1, W(2, 1));
    r.shoot(2, C(4, 2));
    expect(premiere(r)).toMatchObject({ ok: false, request: { line: 'mn.hideEarlyRequest' } });
    r.shoot(1, C(2, 2));
    expect(premiere(r)).toMatchObject({ ok: true });
    expect([r.misses, r.hints]).toEqual([0, 0]);
    expect(r.bow()).toEqual({ misses: 0, hints: 0 });
    expect(r.bow()).toBeNull();
    expect(r.shoot(0, C(0, 0))).toBe(false);
  });

  it('Help costs one hint per repairing shot, nothing on an accepted strip, and never judges', () => {
    const r = new FrameRound(7);
    let steps = 0;
    while (r.help()) steps++;
    expect(steps).toBe(3);
    expect(r.hints).toBe(3);
    expect(frameAccepted(7, r.strip)).toBe(true);
    expect([r.misses, r.failures, r.qualified]).toEqual([0, 0, false]);
    expect(r.help()).toBeUndefined();
    expect(premiere(r)?.ok).toBe(true);
  });

  it('an edit invalidates a good Premiere, nothing edits mid-run, and a stopped run is not judged', () => {
    const r = new FrameRound(6);
    r.shoot(0, W(0, 0));
    r.shoot(1, C(4, 2));
    premiere(r);
    expect(r.qualified).toBe(true);
    r.shoot(1, C(3, 2));
    expect(r.qualified).toBe(false);
    r.begin('premiere');
    expect(r.shoot(0, C(0, 0))).toBe(false);
    expect(r.help()).toBeUndefined();
    r.stop();
    expect(r.complete()).toBeNull();
    expect(r.failures).toBe(0);
    r.destroy();
    expect(r.begin('watch')).toBe(false);
  });
});
