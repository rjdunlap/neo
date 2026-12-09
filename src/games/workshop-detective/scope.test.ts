import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  LEVELS,
  LOOKS,
  OPENING,
  PAIR_IDS,
  PAIRS,
  SETUPS,
  lampFor,
  predicts,
  trueNote,
  other,
  type Look,
  type Setup,
} from './logic';
import {
  ALL_STATES,
  FINDING_LEVERS,
  SCOPE_SHARED,
  SLINE,
  answer,
  benchState,
  closes,
  drawBench,
  findingSetup,
  hintFor,
  hintKey,
  hintedAnswer,
  looksFor,
  missKey,
  openingRecords,
  sameLook,
  scopeLines,
  scopeWords,
  statusOf,
  stateKey,
  tryOnLamp,
  type Answer,
  type Bench,
  type BenchState,
} from './scope';
import { VOICE } from './voice';

const SEEDS = Array.from({ length: 1500 }, (_, i) => i + 1);
const SEP: Setup[] = [
  [1, 0],
  [0, 1],
];
/** Every record list a lamp 2 or 3 can reach: the opening two, then any run of distinct separating tries. */
const RECORD_SETS: Setup[][] = [
  [...OPENING],
  [...OPENING, SEP[0]],
  [...OPENING, SEP[1]],
  [...OPENING, SEP[0], SEP[1]],
  [...OPENING, SEP[1], SEP[0]],
];
const BENCHES = (note: 'P' | 'Q'): Bench[] =>
  PAIR_IDS.flatMap((pair) => {
    const mine = LOOKS.filter((l) => l.pair === pair);
    const first = mine.find((l) => trueNote(l) === note) as Look;
    return mine.flatMap((a) =>
      mine.map((b) => ({ pair, lamps: [first, a, b] as const, finding: note, kind: 'agree' as const })),
    );
  });
const ALL_BENCHES = [...BENCHES('P'), ...BENCHES('Q')];
const answers: Answer[] = ['every', 'not'];

describe('Workshop Detective level 4, every lamp?', () => {
  it('is grown-up level 4', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 4 } });
  });

  it('draws one pair, three distinct looks, lamp 1 as the finding, and lamps that match the kind', () => {
    for (const seed of SEEDS) {
      const b = drawBench(new Rng(seed));
      expect(b.lamps.every((l) => l.pair === b.pair)).toBe(true);
      expect(sameLook(b.lamps[0], b.lamps[1])).toBe(false);
      expect(sameLook(b.lamps[0], b.lamps[2])).toBe(false);
      expect(sameLook(b.lamps[1], b.lamps[2])).toBe(false);
      expect(b.finding).toBe(trueNote(b.lamps[0]));
      const differs = [b.lamps[1], b.lamps[2]].filter((l) => trueNote(l) !== b.finding).length;
      expect(differs).toBe({ agree: 0, 'one-differs': 1, 'both-differ': 2 }[b.kind]);
    }
  });

  it('gives the same bench for the same seed', () => {
    for (const seed of SEEDS.slice(0, 200)) {
      expect(drawBench(new Rng(seed))).toEqual(drawBench(new Rng(seed)));
    }
  });

  it('weights the kinds 2 : 1 : 1', () => {
    const n = 8000;
    const count = { agree: 0, 'one-differs': 0, 'both-differ': 0 };
    for (let seed = 1; seed <= n; seed++) count[drawBench(new Rng(seed * 7919)).kind]++;
    expect(count.agree / n).toBeGreaterThan(0.46);
    expect(count.agree / n).toBeLessThan(0.54);
    expect(count['one-differs'] / n).toBeGreaterThan(0.21);
    expect(count['one-differs'] / n).toBeLessThan(0.29);
    expect(count['both-differ'] / n).toBeGreaterThan(0.21);
    expect(count['both-differ'] / n).toBeLessThan(0.29);
  });

  it('reaches all 6 / 24 / 12 ordered choices per first look', () => {
    const seen = {
      agree: new Set<string>(),
      'one-differs': new Set<string>(),
      'both-differ': new Set<string>(),
    };
    const key = (l: Look) => `${l.pair}${l.pLeft}${l.shade}`;
    for (let seed = 1; seed <= 40000; seed++) {
      const b = drawBench(new Rng(seed));
      seen[b.kind].add(b.lamps.map(key).join('|'));
    }
    // 16 first looks over both pairs
    expect(seen.agree.size).toBe(16 * 6);
    expect(seen['one-differs'].size).toBe(16 * 24);
    expect(seen['both-differ'].size).toBe(16 * 12);
  });

  it('has four looks per note in each pair', () => {
    for (const pair of PAIR_IDS)
      for (const n of ['P', 'Q'] as const) expect(looksFor(pair, n)).toHaveLength(8 / 2);
  });

  it('opens lamp 1 with a deciding third record and lamps 2 and 3 on the opening two', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      const b = drawBench(new Rng(seed));
      const [r1, r2, r3] = openingRecords(b);
      expect(r1).toHaveLength(3);
      expect(r1[2]).toEqual(findingSetup(b.finding));
      expect(predicts(b.finding, r1[2])).toBe(true);
      expect(lampFor(b.lamps[0], r1[2])).toBe(true);
      expect(r2).toEqual([...OPENING]);
      expect(r3).toEqual([...OPENING]);
    }
  });

  it('works out each lamp status from every reachable record set', () => {
    for (const b of ALL_BENCHES) {
      for (const look of b.lamps) {
        const agrees = trueNote(look) === b.finding;
        for (const records of RECORD_SETS) {
          const s = statusOf(look, records, b.finding);
          if (records.length === 2) expect(s).toBe('open');
          else expect(s).toBe(agrees ? 'fits' : 'out');
        }
      }
    }
  });

  it('judges the first separating record, and an agreeing second one changes nothing', () => {
    for (const b of ALL_BENCHES.slice(0, 200)) {
      const look = b.lamps[1];
      expect(statusOf(look, RECORD_SETS[3], b.finding)).toBe(statusOf(look, RECORD_SETS[1], b.finding));
      expect(statusOf(look, RECORD_SETS[4], b.finding)).toBe(statusOf(look, RECORD_SETS[2], b.finding));
    }
  });

  it('answers all nine states', () => {
    expect(ALL_STATES).toHaveLength(9);
    for (const s of ALL_STATES) {
      const hasOut = s.includes('out');
      const hasOpen = s.includes('open');
      const e = answer(s, 'every');
      const n = answer(s, 'not');
      expect(closes(e)).toBe(!hasOut && !hasOpen);
      expect(closes(n)).toBe(hasOut);
      if (hasOut) {
        expect(e.kind).toBe('miss-every-out');
        expect(n.kind).toBe('close-not');
      } else if (hasOpen) {
        expect(e.kind).toBe('miss-every-open');
        expect(n.kind).toBe('miss-not-open');
      } else {
        expect(e.kind).toBe('close-every');
        expect(n.kind).toBe('miss-not-fits');
      }
    }
    // the first lamp named is the first in that status
    expect(answer(['fits', 'out'], 'not')).toEqual({ kind: 'close-not', lamp: 3 });
    expect(answer(['out', 'out'], 'not')).toEqual({ kind: 'close-not', lamp: 2 });
    expect(answer(['open', 'out'], 'every')).toEqual({ kind: 'miss-every-out', lamp: 3 });
    expect(answer(['fits', 'open'], 'every')).toEqual({ kind: 'miss-every-open', lamp: 3 });
  });

  it('closes Not every lamp with one lamp still open, and Every lamp never with a lamp open', () => {
    expect(closes(answer(['out', 'open'], 'not'))).toBe(true);
    expect(closes(answer(['open', 'out'], 'not'))).toBe(true);
    expect(closes(answer(['fits', 'open'], 'every'))).toBe(false);
    expect(closes(answer(['open', 'fits'], 'every'))).toBe(false);
    expect(closes(answer(['open', 'open'], 'every'))).toBe(false);
  });

  it('keys misses by answer and state: twelve distinct wrong pairs', () => {
    const wrong = new Set<string>();
    const all = new Set<string>();
    for (const s of ALL_STATES) {
      for (const a of answers) {
        all.add(missKey(s, a));
        if (!closes(answer(s, a))) wrong.add(missKey(s, a));
      }
    }
    expect(all.size).toBe(18);
    expect(wrong.size).toBe(12);
    expect([...wrong].filter((k) => k.startsWith('every:'))).toHaveLength(8);
    expect([...wrong].filter((k) => k.startsWith('not:'))).toHaveLength(4);
  });

  it('allows at most five misses on any path through three or fewer states', () => {
    // Walk every order of separating tries on lamps 2 and 3, from fresh, pressing every wrong answer in each state.
    const moves: [2 | 3, Setup][] = [2, 3].flatMap((l) => SEP.map((s) => [l as 2 | 3, s] as [2 | 3, Setup]));
    let longest = 0;
    for (const b of ALL_BENCHES.filter(
      (x) => !sameLook(x.lamps[1], x.lamps[2]) && !sameLook(x.lamps[0], x.lamps[1]),
    )) {
      const walk = (records: Setup[][], states: BenchState[], misses: Set<string>, depth: number) => {
        const s = benchState(b, records);
        const here = states.some((t) => stateKey(t) === stateKey(s)) ? states : [...states, s];
        const m = new Set(misses);
        for (const a of answers) if (!closes(answer(s, a))) m.add(missKey(s, a));
        longest = Math.max(longest, m.size);
        expect(here.length).toBeLessThanOrEqual(3);
        expect(m.size).toBeLessThanOrEqual(5);
        if (depth === 0) return;
        for (const [lamp, setup] of moves) {
          const next = records.map((r) => [...r]);
          next[lamp - 1] = tryOnLamp(records[lamp - 1], setup).records;
          if (next[lamp - 1].length === records[lamp - 1].length) continue;
          walk(next, here, m, depth - 1);
        }
      };
      // Pressing a closing answer ends the round, so the pressed misses are only the wrong ones along the path.
      walk([[...OPENING], [...OPENING], [...OPENING]], [], new Set(), 4);
    }
    expect(longest).toBeGreaterThan(0);
  });

  it('repeats a setup without a new record and caps lamps at four records', () => {
    const rec = [...OPENING];
    for (const s of OPENING) {
      const r = tryOnLamp(rec, s);
      expect(r.repeat).toBe(OPENING.findIndex((o) => o[0] === s[0] && o[1] === s[1]));
      expect(r.records).toEqual(rec);
    }
    const one = tryOnLamp(rec, SEP[0]);
    expect(one.repeat).toBeNull();
    expect(one.records).toHaveLength(3);
    expect(tryOnLamp(one.records, SEP[0]).repeat).toBe(2);
    const two = tryOnLamp(one.records, SEP[1]);
    expect(two.records).toHaveLength(4);
    for (const s of SETUPS) expect(tryOnLamp(two.records, s).repeat).not.toBeNull();
  });

  it('walks hints from a fresh bench to a close in at most three, never naming an answer early', () => {
    for (const b of ALL_BENCHES) {
      let records = openingRecords(b).map((r) => [...r]);
      const keys = new Set<string>();
      let closed = false;
      for (let i = 0; i < 6 && !closed; i++) {
        const s = benchState(b, records);
        const h = hintFor(s, b.finding);
        keys.add(hintKey(s, h));
        const said = hintedAnswer(h);
        if (h.step === 2) {
          expect(said).toBeNull();
          expect(s[h.lamp - 2]).toBe('open');
          const setup = h.setup;
          expect(setup).toEqual(findingSetup(b.finding));
          expect(predicts(b.finding, setup)).not.toBe(predicts(other(b.finding), setup));
          const t = tryOnLamp(records[h.lamp - 1], setup);
          expect(t.repeat).toBeNull();
          records[h.lamp - 1] = t.records;
          continue;
        }
        expect(said).not.toBeNull();
        if (h.step === 1) {
          expect(said).toBe('not');
          expect(s[h.lamp - 2]).toBe('out');
        } else {
          expect(said).toBe('every');
          expect(s).toEqual(['fits', 'fits']);
        }
        expect(closes(answer(s, said as Answer))).toBe(true);
        closed = true;
      }
      expect(closed).toBe(true);
      expect(keys.size).toBeLessThanOrEqual(3);
    }
  });

  it('hints from every one of the nine states without naming an answer early', () => {
    for (const s of ALL_STATES) {
      const h = hintFor(s, 'P');
      const said = hintedAnswer(h);
      if (said) expect(closes(answer(s, said))).toBe(true);
      else expect(s).toContain('open');
      if (s.includes('out')) expect(h.step).toBe(1);
    }
  });
});

describe('Workshop Detective level 4 voice', () => {
  it('has every spoken line, for both pairs and every lever, as a VOICE key', () => {
    const said = new Set<string>([
      'scope.start',
      'scope.new',
      'scope.tag',
      'scope.lamp.1',
      'scope.lamp.2',
      'scope.lamp.3',
    ]);
    const collect = (b: Bench, records: Setup[][], v: Parameters<typeof scopeWords>[2]) => {
      const w = scopeWords(b, records, v);
      expect(w.caption.length).toBeGreaterThan(0);
      w.lines.forEach((id) => said.add(id));
    };
    // The finding card's line is spoken when it is tapped, outside any verdict.
    FINDING_LEVERS.forEach((l) => said.add(SLINE.finding(l)));
    for (const b of ALL_BENCHES) {
      for (const r2 of RECORD_SETS) {
        for (const r3 of RECORD_SETS) {
          const records = [openingRecords(b)[0], r2, r3];
          const s = benchState(b, records);
          for (const a of answers) collect(b, records, answer(s, a));
          collect(b, records, hintFor(s, b.finding));
        }
      }
    }
    for (const id of said) expect(VOICE, id).toHaveProperty([id]);
    const scopeKeys = Object.keys(VOICE).filter((id) => id.startsWith('scope.'));
    expect(scopeKeys.filter((id) => !said.has(id))).toEqual([]);
    expect(Object.keys(SCOPE_SHARED).every((k) => k in VOICE)).toBe(true);
    expect(Object.keys(scopeLines()).every((k) => k in VOICE)).toBe(true);
    expect(FINDING_LEVERS.sort()).toEqual(PAIR_IDS.flatMap((p) => [...PAIRS[p]]).sort());
  });
});
