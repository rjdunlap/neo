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
} from './logic';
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
  it('the ladder is toddler 1, preschool 1-2, prek 2', () => {
    expect(LEVELS.toddler).toEqual({ min: 1, max: 1 });
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.prek).toEqual({ min: 2, max: 2 });
    expect(Object.keys(LEVELS).sort()).toEqual(['preschool', 'prek', 'toddler'].sort());
  });
  it('every level in every band range has a plan and a description; only level 2 snaps', () => {
    for (const band of Object.keys(LEVELS) as (keyof typeof LEVELS)[]) {
      const r = rangeFor(LEVELS, band);
      for (let l = r.min; l <= r.max; l++) {
        const p = planFor(l);
        expect(p.level).toBe(l);
        expect(p.snapshots).toBe(l === 2);
        expect(describeLevel(l).length).toBeGreaterThan(5);
        expect(new LifeState(l).level).toBe(l);
      }
    }
    expect(planFor(0).level).toBe(1);
    expect(planFor(9).level).toBe(2);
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
