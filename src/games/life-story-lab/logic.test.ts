import { describe, expect, it } from 'vitest';
import { rangeFor } from '../../progress/difficulty';
import { SCRIPT } from '../../content/voice-script';
import {
  describeLevel,
  growth,
  LEVELS,
  LifeState,
  moultsBy,
  MOULTS,
  planFor,
  spanOf,
  SPAN_START,
  stageAt,
  stageMid,
  STAGES,
  wingsOpen,
  type HintAction,
  type Box,
  CASES,
  CHANGES,
  changeAt,
  FRAME_H,
  FRAME_W,
  PAIRS,
} from './logic';
import { Rng } from '../../engine/random';
import { VOICE } from './voice';
import gameSrc from './game.ts?raw';

const grid = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

describe('stages along the ribbon', () => {
  it('stageAt covers [0,1] in stage order with no gap', () => {
    let last = 0;
    for (const t of grid(1000)) {
      const i = STAGES.indexOf(stageAt(t));
      expect(i).toBeGreaterThanOrEqual(last);
      expect(i - last).toBeLessThanOrEqual(1);
      last = i;
    }
    expect(stageAt(0)).toBe('egg');
    expect(stageAt(1)).toBe('butterfly');
    expect(last).toBe(STAGES.length - 1);
  });
  it('spans tile [0,1] and each stage mid is inside its own stage', () => {
    expect(spanOf('egg').from).toBe(0);
    expect(spanOf('butterfly').to).toBe(1);
    STAGES.forEach((s, i) => {
      if (i > 0) expect(spanOf(s).from).toBe(spanOf(STAGES[i - 1]).to);
      expect(stageAt(stageMid(s))).toBe(s);
      expect(stageAt(SPAN_START[s])).toBe(s);
    });
  });
  it('clamps out-of-range and non-finite times', () => {
    expect(stageAt(-5)).toBe('egg');
    expect(stageAt(7)).toBe('butterfly');
    expect(stageAt(NaN)).toBe('egg');
  });
  it('growth rises monotonically across the caterpillar span, 0 before and 1 after', () => {
    const { from, to } = spanOf('caterpillar');
    let last = -1;
    for (const t of grid(500)) {
      const g = growth(t);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      if (t >= from && t <= to) {
        expect(g).toBeGreaterThanOrEqual(last);
        last = g;
      }
    }
    expect(growth(0)).toBe(0);
    expect(growth(from)).toBe(0);
    expect(growth(to)).toBe(1);
    expect(growth(1)).toBe(1);
    expect(growth((from + to) / 2)).toBeGreaterThan(0);
    expect(growth((from + to) / 2)).toBeLessThan(1);
  });
  it('moults happen inside the caterpillar span, in order, and the count only rises', () => {
    const { from, to } = spanOf('caterpillar');
    for (const m of MOULTS) {
      expect(m).toBeGreaterThan(from);
      expect(m).toBeLessThan(to);
    }
    expect(moultsBy(0)).toBe(0);
    expect(moultsBy(from)).toBe(0);
    expect(moultsBy(1)).toBe(MOULTS.length);
    let last = 0;
    for (const t of grid(500)) {
      const n = moultsBy(t);
      expect(n).toBeGreaterThanOrEqual(last);
      last = n;
    }
    expect(moultsBy(MOULTS[0])).toBe(1);
    expect(moultsBy(MOULTS[1])).toBe(2);
  });
  it('wingsOpen is 0 until the butterfly, rises, and is fully open at its mid', () => {
    expect(wingsOpen(0)).toBe(0);
    expect(wingsOpen(spanOf('chrysalis').to)).toBe(0);
    expect(wingsOpen(1)).toBe(1);
    expect(wingsOpen(stageMid('butterfly'))).toBe(1);
    let last = 0;
    for (const t of grid(500)) {
      const w = wingsOpen(t);
      expect(w).toBeGreaterThanOrEqual(last);
      expect(w).toBeLessThanOrEqual(1);
      last = w;
    }
  });
});

describe('LifeState.move news', () => {
  it('reports each stage once, the first moult once and the first move back once', () => {
    const s = new LifeState(1);
    const stages: string[] = [];
    let moults = 0;
    let backs = 0;
    const go = (t: number) => {
      const n = s.move(t);
      if (n.stage) stages.push(n.stage);
      if (n.moult) moults++;
      if (n.back) backs++;
    };
    for (const t of grid(100)) go(t);
    expect(stages).toEqual(['caterpillar', 'chrysalis', 'butterfly']);
    expect(moults).toBe(1);
    expect(backs).toBe(0);
    for (const t of [0.9, 0.5, 0.2, 0, 0.3, 0.1]) go(t);
    expect(backs).toBe(1);
    for (const t of grid(100)) go(t);
    expect(stages).toEqual(['caterpillar', 'chrysalis', 'butterfly']);
    expect(moults).toBe(1);
    expect(backs).toBe(1);
  });
  it('a jump across two moults still says moult once; moving back does not', () => {
    const s = new LifeState(1);
    expect(s.move(0.5).moult).toBe(true);
    s.move(0.1);
    expect(s.move(0.5).moult).toBeUndefined();
  });
  it('an unmoved handle says nothing, and going back un-reaches nothing', () => {
    const s = new LifeState(1);
    expect(s.move(0)).toEqual({});
    s.move(0.9);
    s.move(0);
    expect([...s.reached].sort()).toEqual(['butterfly', 'egg']);
    expect(s.canFinish).toBe(true);
  });
});

describe('snapshots', () => {
  it('level 1 has no camera', () => {
    const s = new LifeState(1);
    expect(s.snap()).toBeNull();
  });
  it('keeps at most one per stage and the strip is full exactly when all four are snapped', () => {
    const s = new LifeState(2);
    STAGES.forEach((st, i) => {
      s.move(stageMid(st));
      s.snap();
      s.snap();
      s.move(stageMid(st) + 0.001);
      const r = s.snap();
      expect(r?.replaced).toBe(true);
      expect(s.snaps.size).toBe(i + 1);
      expect(r?.full).toBe(i === STAGES.length - 1);
      expect(s.stripFull).toBe(i === STAGES.length - 1);
    });
    expect(s.snaps.size).toBe(4);
    expect(s.finishStrip()).toBe(true);
    expect(s.snap()).toBeNull();
  });
  it('the strip cannot finish until full', () => {
    const s = new LifeState(2);
    s.move(0.9);
    s.snap();
    expect(s.finishStrip()).toBe(false);
    expect(s.finished).toBe(false);
  });
  it('level 1 cannot finish before the butterfly is reached', () => {
    const s = new LifeState(1);
    expect(s.tapFinish()).toBe(false);
    s.move(0.6);
    expect(s.tapFinish()).toBe(false);
    s.move(1);
    expect(s.tapFinish()).toBe(true);
    expect(s.tapFinish()).toBe(false);
  });
});

/** Does what a hint says, as the game does. */
function follow(s: LifeState, a: HintAction) {
  if (a.kind === 'slide') s.move(a.t);
  else if (a.kind === 'camera') s.snap();
  else s.tapFinish();
}

describe('hints', () => {
  it.each([1, 2])(
    'level %i: following hintAction from a fresh state completes within a few hints',
    (level) => {
      const s = new LifeState(level);
      let guard = 0;
      for (let a = s.hintAction(); a; a = s.hintAction()) {
        expect(guard++).toBeLessThan(20);
        follow(s, a);
      }
      if (level === 1) {
        expect(s.canFinish).toBe(true);
        expect(s.finished).toBe(true);
      } else {
        expect(s.stripFull).toBe(true);
        expect(s.finishStrip()).toBe(true);
      }
    },
  );
  it.each([1, 2])(
    'level %i: askHint (asked repeatedly) counts at most four hints and always progresses',
    (level) => {
      const s = new LifeState(level);
      let guard = 0;
      for (;;) {
        const a = s.askHint();
        if (!a) break;
        expect(guard++).toBeLessThan(40);
        s.askHint();
        s.askHint();
        const before = JSON.stringify([s.t, [...s.reached], [...s.snaps], s.finished]);
        follow(s, a);
        const after = JSON.stringify([s.t, [...s.reached], [...s.snaps], s.finished]);
        expect(after).not.toBe(before);
      }
      expect(s.hints).toBeGreaterThan(0);
      expect(s.hints).toBeLessThanOrEqual(4);
      if (level === 1) expect(s.finished).toBe(true);
      else expect(s.stripFull).toBe(true);
    },
  );
  it('a hint from a handle already in the wrong place still reaches the goal', () => {
    for (const start of grid(10)) {
      const s = new LifeState(2);
      s.move(start);
      let n = 0;
      for (let a = s.askHint(); a && n < 30; a = s.askHint(), n++) follow(s, a);
      expect(s.stripFull).toBe(true);
      expect(s.hints).toBeLessThanOrEqual(4);
    }
  });
  it('the slide hint always targets a moment inside its stage', () => {
    for (const level of [1, 2]) {
      const s = new LifeState(level);
      if (level === 2) s.snap(); // the egg's picture first; the camera is the hint while on the egg
      const a = s.hintAction();
      expect(a?.kind).toBe('slide');
      if (a?.kind === 'slide') expect(stageAt(a.t)).toBe(a.stage);
    }
  });
  it('no action adds anything but hints: there is no miss counter and only askHint raises hints', () => {
    const s = new LifeState(2) as unknown as Record<string, unknown>;
    expect('misses' in s).toBe(false);
    const st = s as unknown as LifeState;
    for (const t of [0.9, 0.2, 1, 0, 0.5]) {
      st.move(t);
      st.snap();
      st.hintAction();
      st.tapFinish();
      st.finishStrip();
      expect(st.hints).toBe(0);
    }
    st.restart();
    expect(st.hints).toBe(0);
    st.askHint();
    expect(st.hints).toBe(1);
  });
  it('restart goes back to the egg with an empty strip but keeps hints', () => {
    const s = new LifeState(2);
    s.askHint();
    s.move(0.9);
    s.snap();
    s.restart();
    expect(s.t).toBe(0);
    expect([...s.reached]).toEqual(['egg']);
    expect(s.snaps.size).toBe(0);
    expect(s.hints).toBe(1);
    // the same help is not counted twice for the same task
    s.askHint();
    expect(s.hints).toBe(1);
  });
});

describe('levels', () => {
  it('the ladder is toddler 1, preschool 1-2, prek 2-3, school 3-4', () => {
    expect(LEVELS.toddler).toEqual({ min: 1, max: 1 });
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.prek).toEqual({ min: 2, max: 3 });
    expect(LEVELS.school).toEqual({ min: 3, max: 4 });
    expect(Object.keys(LEVELS).sort()).toEqual(['preschool', 'prek', 'school', 'toddler'].sort());
  });
  it('every level in every band range has a plan and a description; only level 2 snaps, only level 3 compares (level 4 is its own scene)', () => {
    for (const band of Object.keys(LEVELS) as (keyof typeof LEVELS)[]) {
      const r = rangeFor(LEVELS, band);
      for (let l = r.min; l <= r.max; l++) {
        const p = planFor(l);
        expect(p.level).toBe(l);
        expect(p.snapshots).toBe(l === 2);
        expect(p.compare).toBe(l === 3);
        expect(describeLevel(l).length).toBeGreaterThan(5);
        expect(new LifeState(l).level).toBe(l);
      }
    }
    expect(planFor(0).level).toBe(1);
    expect(planFor(9).level).toBe(4);
  });
});

describe('level 3: what changed?', () => {
  const overlap = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  it.each(CASES.map((c) => [c.id, c] as const))(
    '%s: two or more true changes, boxes inside the frame and apart',
    (_, c) => {
      expect(c.changes.length).toBeGreaterThanOrEqual(2);
      expect(STAGES.indexOf(c.to)).toBeGreaterThan(STAGES.indexOf(c.from));
      const all = c.changes.flatMap((ch) => ch.boxes.map((b) => ({ ch: ch.change, b })));
      for (const { b } of all) {
        expect(b[0]).toBeGreaterThanOrEqual(-FRAME_W / 2);
        expect(b[2]).toBeLessThanOrEqual(FRAME_W / 2);
        expect(b[1]).toBeGreaterThanOrEqual(-FRAME_H / 2);
        expect(b[3]).toBeLessThanOrEqual(FRAME_H / 2);
        expect(b[2]).toBeGreaterThan(b[0]);
        expect(b[3]).toBeGreaterThan(b[1]);
      }
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++)
          if (all[i].ch !== all[j].ch) expect(overlap(all[i].b, all[j].b)).toBe(false);
      for (const ch of c.changes) {
        const [x0, y0, x1, y1] = ch.boxes[0];
        expect(changeAt(c, (x0 + x1) / 2, (y0 + y1) / 2)).toBe(ch.change);
      }
      expect(changeAt(c, 9999, 9999)).toBeNull();
    },
  );
  it('legs and feelers are never changes', () => {
    expect(CHANGES as readonly string[]).not.toContain('legs');
    expect(CHANGES as readonly string[]).not.toContain('feelers');
  });
  it('seeds 0-199: a valid order, caterpillar → butterfly first, the same seed the same round', () => {
    for (let seed = 0; seed < 200; seed++) {
      const a = new LifeState(3, (n) => new Rng(seed).int(0, n - 1));
      const b = new LifeState(3, (n) => new Rng(seed).int(0, n - 1));
      expect(a.pairs.length).toBe(PAIRS);
      expect(a.pairs[0].id).toBe('caterpillar-butterfly');
      expect(a.pairs[1].id).not.toBe('caterpillar-butterfly');
      expect(a.pairs.map((p) => p.id)).toEqual(b.pairs.map((p) => p.id));
    }
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++)
      seen.add(new LifeState(3, (n) => new Rng(seed).int(0, n - 1)).pairs[1].id);
    expect(seen.size).toBe(2);
  });
  it('a pair settles after two found changes; the round ends after the second pair; no hints', () => {
    const s = new LifeState(3);
    expect(s.tapChange('wings')).toEqual({ change: 'wings', fresh: true, settled: false, done: false });
    expect(s.tapChange('wings')?.fresh).toBe(false);
    expect(s.finishCompare()).toBe(false);
    expect(s.tapChange('head')).toBeNull();
    expect(s.tapChange('shape')).toEqual({ change: 'shape', fresh: true, settled: true, done: false });
    expect(s.tapChange('wings')).toBeNull();
    expect(s.nextPair()).toBe(true);
    const [a, b] = s.pair!.changes.map((c) => c.change);
    s.tapChange(a);
    expect(s.tapChange(b)?.done).toBe(true);
    expect(s.nextPair()).toBe(false);
    expect(s.finishCompare()).toBe(true);
    expect(s.hints).toBe(0);
  });
  it('one found plus Show me settles the pair; Show me counts one hint per pair at most', () => {
    const s = new LifeState(3);
    s.tapChange('wings');
    expect(s.showMe()).toEqual({ change: 'shape', fresh: true, settled: true, done: false });
    expect(s.showMe()).toBeNull();
    expect(s.hints).toBe(1);
    s.nextPair();
    s.showMe();
    expect(s.pairSettled).toBe(false);
    s.askHint();
    expect(s.pairSettled).toBe(true);
    expect(s.hints).toBe(2);
    expect(s.finishCompare()).toBe(true);
  });
  it('off-region taps say "look closely" on every second one in a row, and a found change breaks the run', () => {
    const s = new LifeState(3);
    expect([s.tapOff(), s.tapOff(), s.tapOff()]).toEqual([false, true, false]);
    s.tapChange('wings');
    expect(s.tapOff()).toBe(false);
    expect(s.hints).toBe(0);
  });
  it('the hint always names an unfound change on the showing pair', () => {
    const s = new LifeState(3);
    expect(s.hintAction()).toEqual({ kind: 'change', change: 'wings' });
    s.tapChange('wings');
    expect(s.hintAction()).toEqual({ kind: 'change', change: 'shape' });
    s.tapChange('shape');
    expect(s.hintAction()).toBeNull();
  });
  it('restart unlights the showing pair and keeps hints', () => {
    const s = new LifeState(3);
    s.showMe();
    s.restart();
    expect(s.found.size).toBe(0);
    expect(s.pairIndex).toBe(0);
    expect(s.hints).toBe(1);
  });
});

describe('voice lines', () => {
  const ids = [...new Set([...gameSrc.matchAll(/'(life\.[a-z.]+)'/g)].map((m) => m[1]))];
  it('finds the ids the game uses', () => {
    expect(ids.length).toBeGreaterThan(5);
  });
  it.each(ids)('%s exists in voice.ts', (id) => {
    expect(Object.keys(VOICE)).toContain(id);
  });
  it('the lines are gathered into the shared script', () => {
    for (const id of Object.keys(VOICE)) expect(Object.keys(SCRIPT)).toContain(id);
  });
  it('no line states facts still waiting on a source check', () => {
    const banned =
      /\beat|\bate\b|\bfeed|\bmunch|\bchew|\blegs?\b|\bgold|\bweeks?\b|\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen) days?\b/i;
    for (const [id, lines] of Object.entries(VOICE))
      for (const line of lines) expect(`${id}: ${line}`.replace(id, '')).not.toMatch(banned);
  });
});
