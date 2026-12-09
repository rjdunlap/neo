import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { stepToMidi } from '../../audio/notes';
import {
  ANIMALS,
  DOES,
  MOTIONS,
  MOTION_OF,
  PHRASE,
  actedCard,
  allDeals,
  dealRound,
  describeLevel,
  guess,
  hintAction,
  petOrder,
  showMe,
  startState,
  LEVELS,
  ACTIONS,
  ACTION_PHRASE,
  DOING,
  allActionDeals,
  wrongKind,
  type Deal,
} from './logic';

describe('Animal Charades rules', () => {
  it('has six animals with six distinct motions, motion words and phrases', () => {
    expect(new Set(ANIMALS).size).toBe(6);
    expect(new Set(MOTIONS).size).toBe(6);
    expect(new Set(ANIMALS.map((a) => MOTION_OF[a])).size).toBe(6);
    expect(new Set(ANIMALS.map((a) => DOES[a])).size).toBe(6);
    for (const m of MOTIONS) {
      expect(PHRASE[m].length).toBeGreaterThan(0);
      expect(PHRASE[m].length).toBeLessThanOrEqual(4);
      for (const [t, step] of PHRASE[m]) {
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(3);
        expect(Number.isFinite(stepToMidi(step))).toBe(true);
      }
    }
  });

  it('deals exactly 60 rounds: 20 triples with any of their 3 members as the target', () => {
    const all = allDeals();
    expect(all).toHaveLength(60);
    expect(new Set(all.map((d) => `${d.triple}|${d.target}`)).size).toBe(60);
  });

  it('seeded rounds are valid and the targets rotate', () => {
    const targets = new Set<string>();
    const animalsSeen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const d = dealRound(new Rng(seed));
      expect(new Set(d.animals).size).toBe(3);
      expect(d.target).toBeGreaterThanOrEqual(0);
      expect(d.target).toBeLessThan(3);
      // Three distinct animals have three distinct motions.
      expect(new Set(d.animals.map((a) => MOTION_OF[a])).size).toBe(3);
      targets.add(d.animals[d.target]);
      animalsSeen.add(d.animals.join());
    }
    expect(targets.size).toBe(6);
    expect(animalsSeen.size).toBeGreaterThan(20);
  });

  it('every tap sequence reaches the reveal in at most three taps, and the right card always does', () => {
    for (const d of allDeals()) {
      const deal = { animals: d.triple.map((i) => ANIMALS[i]) as never, target: d.target };
      expect(guess(startState(deal), d.target).phase).toBe('reveal');
      for (const order of [
        [0, 1, 2],
        [2, 1, 0],
        [1, 0, 2],
        [1, 2, 0],
      ]) {
        let s = startState(deal);
        let taps = 0;
        for (const c of order) {
          if (s.phase === 'reveal') break;
          s = guess(s, c);
          taps++;
        }
        expect(s.phase).toBe('reveal');
        expect(taps).toBeLessThanOrEqual(3);
        expect(s.misses).toBeLessThanOrEqual(2);
      }
    }
  });

  it('counts misses and hints deliberately', () => {
    const deal = dealRound(new Rng(5));
    const wrong = [0, 1, 2].filter((i) => i !== deal.target);
    let s = guess(startState(deal), wrong[0]);
    expect(s.misses).toBe(1);
    expect(hintAction(s)).toEqual({ kind: 'look' });
    s = guess(s, deal.target);
    expect(s.phase).toBe('reveal');
    expect(s.misses).toBe(1);
    // Two wrong cards glow the target; Show me ends it supported.
    let t = guess(guess(startState(deal), wrong[0]), wrong[1]);
    expect(t.misses).toBe(2);
    expect(hintAction(t)).toEqual({ kind: 'card', index: deal.target });
    t = showMe(t);
    expect(t.phase).toBe('reveal');
    expect(t.shown).toBe(true);
    expect(hintAction(t)).toBeNull();
    // The same wrong card twice is one miss.
    const u = guess(guess(startState(deal), wrong[0]), wrong[0]);
    expect(u.misses).toBe(1);
  });

  it('the pet guesses every dealt animal once in a fixed order, and her own turn never misses', () => {
    for (let seed = 0; seed < 50; seed++) {
      const o = petOrder(seed);
      expect([...o].sort()).toEqual([0, 1, 2]);
      expect(petOrder(seed)).toEqual(o);
    }
    expect(new Set(Array.from({ length: 50 }, (_, s) => petOrder(s).join())).size).toBeGreaterThan(1);
    for (let seed = 0; seed < 50; seed++) {
      const d = dealRound(new Rng(seed));
      expect(actedCard(d)).not.toBe(d.target);
    }
  });

  it('is two levels for preschool and pre-K, and describes both', () => {
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.prek).toEqual({ min: 1, max: 2 });
    expect(describeLevel(1)).toMatch(/Who is moving/);
    expect(describeLevel(2)).toMatch(/An animal with an action/);
  });
});

import { ACTION_SECONDS, MOTION_SECONDS, PROP_R, actionPose, pose } from './motion';
describe("the pet's motions", () => {
  it('are finite and pairwise different over the performance', () => {
    const sig = (m: (typeof MOTIONS)[number]) => {
      const out: number[] = [];
      for (let i = 0; i <= 30; i++) {
        const p = pose(m, (i / 30) * MOTION_SECONDS);
        for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
        out.push(p.x, p.y, p.rot * 100, p.sx * 100, p.sy * 100);
      }
      return out;
    };
    const sigs = MOTIONS.map(sig);
    for (let a = 0; a < 6; a++)
      for (let b = a + 1; b < 6; b++) {
        const d = sigs[a].reduce((s, v, i) => s + Math.abs(v - sigs[b][i]), 0);
        expect(d).toBeGreaterThan(200);
      }
  });
  it('slide has no bounce and only stomp shakes', () => {
    for (let i = 0; i <= 30; i++) {
      const t = (i / 30) * MOTION_SECONDS;
      expect(pose('slide', t).y).toBe(0);
      for (const m of MOTIONS) if (m !== 'stomp') expect(pose(m, t).shake).toBe(0);
    }
  });
});

describe('level 1 is unchanged', () => {
  it('deals the same seeded rounds as before level 2 existed', () => {
    const rounds = Array.from({ length: 12 }, (_, seed) => {
      const rng = new Rng(seed);
      const d = dealRound(rng);
      return `${d.animals.join(',')}|${d.target}|${rng.int(0, 999)}`;
    });
    expect(rounds).toMatchInlineSnapshot(`
      [
        "bear,fish,duck|1|981",
        "bear,fish,duck|1|981",
        "bird,bear,duck|1|537",
        "bird,bear,duck|0|74",
        "snail,bear,fish|0|81",
        "bird,duck,snail|2|623",
        "bird,fish,duck|1|202",
        "fish,duck,frog|2|699",
        "bear,frog,duck|1|695",
        "duck,frog,bear|2|821",
        "duck,fish,bird|0|802",
        "duck,bird,fish|0|590",
      ]
    `);
  });
});

describe('level 2 is unchanged', () => {
  it('deals the same seeded rounds and pet orders as before level 3 existed', () => {
    const rounds = Array.from({ length: 12 }, (_, seed) => {
      const rng = new Rng(seed);
      const d = dealRound(rng, 2);
      return `${d.animals.join(',')}|${d.actions!.join(',')}|${d.target}|${rng.int(0, 999)}|${petOrder(seed).join('')}`;
    });
    expect(rounds).toMatchInlineSnapshot(`
      [
        "duck,bird,bird|play,eat,play|2|981|012",
        "duck,bird,bird|play,eat,play|2|981|120",
        "snail,duck,snail|eat,sleep,sleep|2|537|201",
        "snail,bear,snail|play,eat,eat|2|74|021",
        "bear,bird,bear|eat,sleep,sleep|2|81|102",
        "snail,snail,fish|sleep,eat,eat|1|623|210",
        "fish,bird,bird|eat,sleep,eat|2|202|012",
        "fish,frog,frog|eat,sleep,eat|2|699|120",
        "bear,frog,frog|play,play,eat|1|695|201",
        "duck,duck,bird|play,eat,eat|1|821|021",
        "bird,bird,frog|eat,sleep,eat|0|802|102",
        "bird,duck,bird|eat,eat,sleep|0|590|210",
      ]
    `);
  });
});

describe('level 2, an animal with an action', () => {
  const clues = (d: Deal, i: number) =>
    Number(d.animals[i] === d.animals[d.target]) + Number(d.actions![i] === d.actions![d.target]);

  it('has 180 deals, each with one two-clue card and two one-clue cards', () => {
    const all = allActionDeals();
    expect(all).toHaveLength(180);
    expect(new Set(all.map((d) => `${d.animals}|${d.actions}`)).size).toBe(180);
    for (const raw of all) {
      const d: Deal = {
        animals: raw.animals.map((i) => ANIMALS[i]) as Deal['animals'],
        actions: raw.actions.map((i) => ACTIONS[i]) as NonNullable<Deal['actions']>,
        target: 0,
      };
      expect(new Set([0, 1, 2].map((i) => `${d.animals[i]}-${d.actions![i]}`)).size).toBe(3);
      expect([0, 1, 2].map((i) => clues(d, i)).sort()).toEqual([1, 1, 2]);
      expect([1, 2].map((i) => wrongKind(d, i)).sort()).toEqual(['doing', 'who']);
      expect(wrongKind(d, 0)).toBeNull();
    }
  });

  it('seeded level 2 rounds are such deals, and the targets rotate over animals and actions', () => {
    const animals = new Set<string>();
    const actions = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const d = dealRound(new Rng(seed), 2);
      expect(d.actions).toBeDefined();
      expect([0, 1, 2].map((i) => clues(d, i)).sort()).toEqual([1, 1, 2]);
      expect(clues(d, d.target)).toBe(2);
      for (const i of [0, 1, 2]) {
        const k = wrongKind(d, i);
        if (i === d.target) expect(k).toBeNull();
        else if (d.animals[i] === d.animals[d.target]) expect(k).toBe('doing');
        else expect(k).toBe('who');
      }
      animals.add(d.animals[d.target]);
      actions.add(d.actions![d.target]);
    }
    expect(animals.size).toBe(6);
    expect(actions.size).toBe(3);
  });

  it('every tap sequence reaches the reveal within three taps, and counts misses and hints as level 1 does', () => {
    for (let seed = 0; seed < 60; seed++) {
      const deal = dealRound(new Rng(seed), 2);
      const wrong = [0, 1, 2].filter((i) => i !== deal.target);
      for (const order of [
        [0, 1, 2],
        [2, 1, 0],
        [1, 0, 2],
        [1, 2, 0],
      ]) {
        let s = startState(deal);
        let taps = 0;
        for (const c of order) {
          if (s.phase === 'reveal') break;
          s = guess(s, c);
          taps++;
        }
        expect(s.phase).toBe('reveal');
        expect(taps).toBeLessThanOrEqual(3);
      }
      const one = guess(guess(startState(deal), wrong[0]), deal.target);
      expect([one.phase, one.misses]).toEqual(['reveal', 1]);
      const two = guess(guess(startState(deal), wrong[0]), wrong[1]);
      expect(hintAction(two)).toEqual({ kind: 'card', index: deal.target });
      expect(showMe(two)).toMatchObject({ phase: 'reveal', misses: 2, shown: true });
    }
  });

  it('the pet guesses the three dealt cards once each, and the acted card is never the target', () => {
    for (let seed = 0; seed < 50; seed++) {
      const d = dealRound(new Rng(seed), 2);
      expect([...petOrder(seed)].sort()).toEqual([0, 1, 2]);
      expect(actedCard(d)).not.toBe(d.target);
    }
  });

  it('has three action words and phrases, each phrase different from every motion phrase', () => {
    expect(new Set(ACTIONS.map((a) => DOING[a])).size).toBe(3);
    const steps = (p: [number, number][]) => p.map(([, s]) => s).join();
    const motionPhrases = new Set(MOTIONS.map((m) => steps(PHRASE[m])));
    for (const a of ACTIONS) {
      expect(motionPhrases.has(steps(ACTION_PHRASE[a]))).toBe(false);
      for (const [t, step] of ACTION_PHRASE[a]) {
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(ACTION_SECONDS);
        expect(Number.isFinite(stepToMidi(step))).toBe(true);
      }
    }
    expect(new Set(ACTIONS.map((a) => steps(ACTION_PHRASE[a]))).size).toBe(3);
  });

  it('the actions look different from each other and from every motion, and keep the prop on the stage', () => {
    const N = 30;
    const actionSig = (a: (typeof ACTIONS)[number]) => {
      const out: number[] = [];
      for (let i = 0; i <= N; i++) {
        const p = actionPose(a, (i / N) * ACTION_SECONDS);
        for (const v of [p.x, p.y, p.rot, p.sx, p.sy, p.px, p.py]) expect(Number.isFinite(v)).toBe(true);
        expect(p.shake).toBe(0);
        if (p.prop !== 'none') {
          expect(Math.abs(p.px) + PROP_R).toBeLessThanOrEqual(120);
          expect(Math.abs(p.py) + PROP_R).toBeLessThanOrEqual(120);
        }
        out.push(p.x, p.y, p.rot * 100, p.sx * 100, p.sy * 100, p.px, p.py, p.eyesClosed ? 100 : 0);
      }
      return out;
    };
    const motionSig = (m: (typeof MOTIONS)[number]) => {
      const out: number[] = [];
      for (let i = 0; i <= N; i++) {
        const p = pose(m, (i / N) * MOTION_SECONDS);
        out.push(p.x, p.y, p.rot * 100, p.sx * 100, p.sy * 100, 0, 0, 0);
      }
      return out;
    };
    const dist = (a: number[], b: number[]) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
    const acts = ACTIONS.map(actionSig);
    for (let a = 0; a < 3; a++) {
      for (let b = a + 1; b < 3; b++) expect(dist(acts[a], acts[b])).toBeGreaterThan(200);
      for (const m of MOTIONS) expect(dist(acts[a], motionSig(m))).toBeGreaterThan(200);
    }
    expect(actionPose('sleep', 1).eyesClosed).toBe(true);
    expect(actionPose('eat', 1).eyesClosed).toBe(false);
  });
});
