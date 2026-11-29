import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { CONTRAST_BOARDS } from './contrast';
import { bypass } from './logic';
import {
  boxLit,
  consistentCandidates,
  contradiction,
  isDistinguished,
  makeMystery,
  mysteryCheck,
  noEvidence,
  TOPOLOGIES,
  uninformative,
  type Evidence,
} from './mystery';
import { STATES, wsEdges } from './workshop';

/** Every subset of the four tests, run on a box holding `secret`. */
function subsets(secret: (typeof TOPOLOGIES)[number]) {
  const out: { rows: number[]; evidence: Evidence }[] = [];
  for (let mask = 0; mask < 16; mask++) {
    const evidence = noEvidence();
    const rows = [0, 1, 2, 3].filter((r) => mask & (1 << r));
    for (const r of rows) evidence[r] = boxLit(secret, r);
    out.push({ rows, evidence });
  }
  return out;
}

describe('level 6, Find a useful test', () => {
  it('never makes a path that skips the lamp in either box', () => {
    for (const t of TOPOLOGIES)
      for (const state of STATES) expect(bypass(wsEdges(CONTRAST_BOARDS[t], state))).toBe(false);
  });

  it('deals both orders and both secrets reproducibly, the secret apart from the order', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const round = makeMystery(new Rng(seed));
      expect(makeMystery(new Rng(seed))).toEqual(round);
      expect([...round.candidates].sort()).toEqual(['parallel', 'series']);
      seen.add(`${round.candidates[0]} ${round.secret}`);
    }
    expect(seen.size).toBe(4);
  });

  it('narrows to the secret exactly when a one-switch test was run, over all 16 subsets', () => {
    for (const secret of TOPOLOGIES)
      for (const { rows, evidence } of subsets(secret)) {
        const told = rows.includes(1) || rows.includes(2);
        expect(consistentCandidates(evidence), `${secret} ${rows}`).toEqual(
          told ? [secret] : [...TOPOLOGIES],
        );
        expect(isDistinguished(evidence)).toBe(told);
        // The secret always fits what its own box did.
        expect(contradiction(secret, evidence)).toBeNull();
      }
  });

  it('calls both-open and both-closed uninformative, and they never narrow anything', () => {
    expect([0, 1, 2, 3].map(uninformative)).toEqual([true, false, false, true]);
    for (const secret of TOPOLOGIES) {
      const evidence = noEvidence();
      evidence[0] = boxLit(secret, 0);
      evidence[3] = boxLit(secret, 3);
      expect(consistentCandidates(evidence)).toEqual([...TOPOLOGIES]);
    }
  });

  it('checks: nudge before a useful test, choose, then right or wrong at the contradicting row', () => {
    for (const secret of TOPOLOGIES) {
      const other = secret === 'series' ? 'parallel' : 'series';
      for (const { rows, evidence } of subsets(secret)) {
        if (!isDistinguished(evidence)) {
          // Before a useful test, no choice can be a miss.
          for (const pick of [null, ...TOPOLOGIES]) expect(mysteryCheck(evidence, pick)).toBe('observe');
          continue;
        }
        expect(mysteryCheck(evidence, null)).toBe('choose');
        expect(mysteryCheck(evidence, secret)).toBe('right');
        expect(mysteryCheck(evidence, other)).toBe('wrong');
        // The row a wrong choice is shown is a one-switch test that was run.
        const row = contradiction(other, evidence)!;
        expect(rows).toContain(row);
        expect([1, 2]).toContain(row);
      }
    }
  });
});
