import { describe, expect, it } from 'vitest';
import {
  BOARDS,
  HopRound,
  LANES,
  WORDS,
  changedAt,
  changes,
  distances,
  neighbours,
  planRound,
  type Move,
  type Plan,
  type Section,
} from './logic';

const plans: Plan[] = Object.keys(BOARDS).flatMap((k) =>
  [0.1, 0.9].map((r) => planRound(Number(k), () => r)),
);
const school = plans.filter((p) => p.level <= 3);
const grownup = plans.filter((p) => p.level >= 4);
const named = (ps: Plan[]) => ps.map((p) => [`level ${p.level} ${p.sections[0].spots[0].word}`, p] as const);

/** Every way from the start to the goal that never stands on a platform twice, as spot lists. */
function ways(s: Section): number[][] {
  const goal = s.spots.length - 1;
  const out: number[][] = [];
  const walk = (path: number[]) => {
    const at = path[path.length - 1];
    if (at === goal) return void out.push(path);
    for (const j of neighbours(s, at)) if (!path.includes(j)) walk([...path, j]);
  };
  walk([0]);
  return out;
}

/** Plays the round's own next moves (as the hint and the ghost finger do) until it ends. */
function playOut(r: HopRound, limit = 60) {
  for (let k = 0; k < limit && !r.done; k++) {
    const m = r.nextMove();
    expect(m, `a next move on part ${r.part} from ${r.wordOf(r.frog)}`).not.toBeNull();
    apply(r, m!);
  }
  expect(r.done).toBe(true);
}

function apply(r: HopRound, m: Move) {
  if ('spot' in m) expect(r.tap(m.spot).kind).toBe('planned');
  else if ('back' in m) r.back();
  else r.jump();
}

/** Spots that can still reach the goal without going back through the start. */
function reachWithoutStart(s: Section) {
  const trimmed: Section = { spots: s.spots.map((p, i) => (i === 0 ? { ...p, word: '###' } : p)) };
  return distances(trimmed);
}

describe('Word Hop boards', () => {
  it('two boards per level, six levels, the third and sixth in two parts', () => {
    expect(Object.keys(BOARDS)).toEqual(['1', '2', '3', '4', '5', '6']);
    for (const lv of Object.values(BOARDS)) expect(lv.boards).toHaveLength(2);
    for (const k of [3, 6]) for (const b of BOARDS[k].boards) expect(b).toHaveLength(2);
    for (const k of [1, 2, 4, 5]) for (const b of BOARDS[k].boards) expect(b).toHaveLength(1);
    expect(BOARDS[1].preview).toBe(true);
    for (const k of [2, 3, 4, 5, 6]) expect(BOARDS[k].preview).toBe(false);
  });

  it.each(named(plans))(
    '%s: reviewed words, one per platform, in lanes, and a part starts where the last one ended',
    (_, plan) => {
      plan.sections.forEach((s, k) => {
        const words = s.spots.map((p) => p.word);
        for (const w of words) expect(WORDS.has(w), w).toBe(true);
        expect(new Set(words).size).toBe(words.length);
        for (const p of s.spots)
          (expect(p.lane).toBeGreaterThanOrEqual(0), expect(p.lane).toBeLessThan(LANES));
        const places = s.spots.map((p) => `${p.step},${p.lane}`);
        expect(new Set(places).size).toBe(places.length);
        if (k > 0) expect(s.spots[0].word).toBe(plan.sections[k - 1].spots.at(-1)!.word);
      });
    },
  );

  it.each(named(school))(
    '%s: every part is solvable from every platform, and one valid first hop leads where the goal cannot be reached',
    (_, plan) => {
      for (const s of plan.sections) {
        const d = distances(s);
        // From anywhere, including a dead end, there is a way on (going back counts).
        for (const x of d) expect(x).toBeLessThan(Infinity);
        // The shortest route is a real climb: at least two hops.
        expect(d[0]).toBeGreaterThanOrEqual(2);
        // A side branch: a hop that changes one letter but stops short unless the frog comes back.
        const ahead = reachWithoutStart(s);
        expect(neighbours(s, 0).some((j) => ahead[j] === Infinity)).toBe(true);
      }
    },
  );
});

describe('the grown-up rung', () => {
  it.each(named(grownup))(
    '%s: each part has two ways that part at the first hop, one of them alone the shortest',
    (_, plan) => {
      for (const s of plan.sections) {
        const all = ways(s);
        const firsts = new Set(all.map((w) => w[1]));
        expect(firsts.size, s.spots[0].word).toBeGreaterThanOrEqual(2);
        const fewest = Math.min(...all.map((w) => w.length));
        expect(all.filter((w) => w.length === fewest)).toHaveLength(1);
        // Every first hop still reaches the friend without coming back through the start, so no branch is a trap.
        const ahead = reachWithoutStart(s);
        for (const j of neighbours(s, 0)) expect(ahead[j], s.spots[j].word).toBeLessThan(Infinity);
        // The longer way is a real choice: at least one hop more.
        expect(Math.max(...all.map((w) => w.length))).toBeGreaterThan(fewest);
        expect(distances(s)[0]).toBe(fewest - 1);
      }
    },
  );

  it('on level 5 the shortest way lands lower on the climb at least once', () => {
    for (const plan of grownup.filter((p) => p.level === 5)) {
      const s = plan.sections[0];
      const all = ways(s);
      const best = all.reduce((a, b) => (b.length < a.length ? b : a));
      expect(best.some((j, k) => k > 0 && s.spots[j].step < s.spots[best[k - 1]].step)).toBe(true);
    }
  });

  it('a longer way is kept: the hint carries on from it rather than taking it back', () => {
    const r = new HopRound(planRound(4, () => 0.1));
    const s = r.section;
    const at = (w: string) => s.spots.findIndex((p) => p.word === w);
    // CAT to PIG: CAN starts the longer way (CAN, PAN, PIN, PIG).
    r.tap(at('CAN'));
    expect(r.nextMove()).toEqual({ spot: at('PAN') });
    r.tap(at('PAN'));
    expect(r.nextMove()).toEqual({ spot: at('PIN') });
    playOut(r);
    expect([r.misses, r.hints, r.hops, r.shortest]).toEqual([0, 0, 4, 3]);
  });

  it.each(named(grownup))('%s: the next moves climb in the fewest hops', (_, plan) => {
    const r = new HopRound(plan);
    playOut(r);
    expect(r.hops).toBe(r.shortest);
    expect(r.shortest).toBe(plan.sections.reduce((n, s) => n + distances(s)[0], 0));
  });

  it('hopping back does not count as a hop', () => {
    const r = new HopRound(planRound(4, () => 0.1));
    r.tap(r.section.spots.findIndex((p) => p.word === 'CAN'));
    r.jump();
    r.back();
    expect([r.hops, r.frog]).toEqual([1, 0]);
  });
});

describe('one letter at a time', () => {
  it('counts changed letters and finds the changed one', () => {
    expect(changes('CAT', 'COT')).toBe(1);
    expect(changedAt('CAT', 'COT')).toBe(1);
    expect(changes('COT', 'DIG')).toBe(3);
    expect(changedAt('COT', 'DIG')).toBe(-1);
  });

  it('plans a one-letter hop, refuses a two-letter one as a miss, and glows on every second miss', () => {
    const r = new HopRound(planRound(1, () => 0.1));
    const s = r.section;
    const cot = s.spots.findIndex((p) => p.word === 'COT');
    const dot = s.spots.findIndex((p) => p.word === 'DOT');
    const ham = s.spots.findIndex((p) => p.word === 'HAM');
    expect(r.reachable()).toContain(cot);
    expect(r.reachable()).not.toContain(dot);
    const two = r.tap(dot);
    expect(two).toMatchObject({ kind: 'two', from: 'CAT', to: 'DOT', n: 2, glow: false });
    expect([r.misses, r.hints, r.route]).toEqual([1, 0, []]);
    expect(r.tap(ham)).toMatchObject({ kind: 'two', n: 2, glow: true });
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    expect(r.tap(cot)).toEqual({ kind: 'planned', from: 'CAT', to: 'COT', at: 1, goal: false });
    expect(r.glowing).toBe(false);
    expect(r.tap(dot)).toMatchObject({ kind: 'planned', from: 'COT', to: 'DOT' });
    expect(r.tap(r.goal)).toMatchObject({ kind: 'planned', to: 'DOG', goal: true });
    expect(r.tap(cot)).toEqual({ kind: 'backto', word: 'COT' });
    expect(r.route).toEqual([cot]);
  });

  it('Jump hops one planned platform at a time; with nothing planned it only nudges', () => {
    const r = new HopRound(planRound(1, () => 0.1));
    expect(r.jump()).toEqual({ kind: 'noplan' });
    const cot = r.section.spots.findIndex((p) => p.word === 'COT');
    r.tap(cot);
    expect(r.jump()).toMatchObject({ kind: 'hop', from: 0, to: cot, stuck: false });
    expect([r.frog, r.route]).toEqual([cot, []]);
    expect(r.misses).toBe(0);
  });

  it('a hop into a dead end is free and says so; the back arrow hops back', () => {
    const r = new HopRound(planRound(1, () => 0.1));
    const s = r.section;
    const hat = s.spots.findIndex((p) => p.word === 'HAT');
    const ham = s.spots.findIndex((p) => p.word === 'HAM');
    r.tap(hat);
    r.tap(ham);
    expect(r.back()).toEqual({ kind: 'unplan', word: 'HAM' });
    r.tap(ham);
    r.jump();
    expect(r.jump()).toMatchObject({ kind: 'hop', to: ham, stuck: true });
    expect(r.misses).toBe(0);
    expect(r.nextMove()).toEqual({ spot: hat });
    expect(r.back()).toMatchObject({ kind: 'hopback', from: ham, to: hat, word: 'HAT' });
    expect(r.back()).toMatchObject({ kind: 'hopback', to: 0 });
    expect(r.back()).toEqual({ kind: 'nothing' });
    playOut(r);
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('the hint takes a planned hop off the shortest way back first, then follows it', () => {
    const r = new HopRound(planRound(2, () => 0.1));
    const mat = r.section.spots.findIndex((p) => p.word === 'MAT');
    r.tap(mat);
    expect(r.takeHint()).toEqual({ back: true });
    expect([r.hints, r.glowing]).toEqual([1, true]);
    playOut(r);
    expect(r.hints).toBe(1);
  });

  it('the rest ledge starts the next part from its word; reaching the last goal ends the round', () => {
    const r = new HopRound(planRound(3, () => 0.1));
    const ledge = r.section.spots.at(-1)!.word;
    let out;
    for (let k = 0; k < 20; k++) {
      const m = r.nextMove()!;
      if ('jump' in m) {
        out = r.jump();
        if (out.kind === 'ledge') break;
      } else apply(r, m);
    }
    expect(out?.kind).toBe('ledge');
    expect([r.part, r.frog, r.route, r.done]).toEqual([1, 0, [], false]);
    expect(r.wordOf(0)).toBe(ledge);
    playOut(r);
    expect(r.jump()).toEqual({ kind: 'none' });
  });

  it.each(named(school))(
    '%s: the next moves finish the round with no miss, from a fresh round and from a wrong turn',
    (_, plan) => {
      const fresh = new HopRound(plan);
      playOut(fresh);
      expect([fresh.misses, fresh.hints]).toEqual([0, 0]);
      // Down the side branch first: plan and hop as far as it goes, then let the next moves recover.
      const r = new HopRound(plan);
      const ahead = reachWithoutStart(r.section);
      let at = neighbours(r.section, 0).find((j) => ahead[j] === Infinity)!;
      r.tap(at);
      for (;;) {
        const on = neighbours(r.section, at).find(
          (j) => j !== 0 && !r.route.includes(j) && ahead[j] === Infinity,
        );
        if (on === undefined) break;
        r.tap(on);
        at = on;
      }
      while (r.route.length) r.jump();
      playOut(r);
      expect(r.misses).toBe(0);
    },
  );

  it('a wrong tap is always on offer before the goal is planned, and counts', () => {
    for (const plan of plans) {
      const r = new HopRound(plan);
      const w = r.wrongTap();
      expect(w).not.toBeNull();
      expect(r.tap(w!).kind).toBe('two');
      expect(r.misses).toBe(1);
    }
  });
});
