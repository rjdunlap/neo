import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { LEVELS, describeLevel } from './logic';
import {
  LINE3,
  LOOKS3,
  NOTES3,
  NO_MARKS3,
  OPENING3,
  predicts3,
  toggle3,
  tryOn3,
  type Look3,
  type Mark3,
  type Marks3,
  type Setup3,
} from './logic3';
import {
  availableSetups4,
  check4,
  claim4,
  firstSplittingSetup4,
  fitting4,
  flipSetting4,
  hintFor4,
  hintKey4,
  hintWords4,
  isMiss4,
  lampFor4,
  lampRule4,
  lookPeg,
  missKey4,
  recordLines4,
  rightMarks4,
  stateKey4,
  verdictWords4,
} from './logic4';
import { VOICE } from './voice';

const MARKS: Marks3[] = ([null, 'fits', 'out'] as Mark3[]).flatMap((a) =>
  ([null, 'fits', 'out'] as Mark3[]).flatMap((b) =>
    ([null, 'fits', 'out'] as Mark3[]).map((c) => [a, b, c] as const),
  ),
);

function recordSetsFor(look: Look3): Setup3[][] {
  let all: Setup3[][] = [[...OPENING3]];
  for (const s of availableSetups4(look).slice(2)) all = [...all, ...all.map((r) => tryOn3(r, s).records)];
  return all;
}

describe('Workshop Detective level 3, we cannot tell', () => {
  it('is grown-up level 3 with its own description', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 5 } });
    expect(describeLevel(3)).toMatch(/joined.*cannot tell|two levers joined/i);
    expect(describeLevel(4)).toMatch(/every lamp/i);
  });

  it('fixes the peg by shade and the rule by look: six cannot-tell and six one-note looks', () => {
    expect(LOOKS3).toHaveLength(12);
    const cannotTell = LOOKS3.filter((l) => lampRule4(l) === 'joined');
    const oneNote = LOOKS3.filter((l) => lampRule4(l) !== 'joined');
    expect(cannotTell).toHaveLength(6);
    expect(oneNote).toHaveLength(6);
    expect(oneNote.filter((l) => lookPeg(l) !== null)).toHaveLength(2);
    expect(oneNote.filter((l) => lookPeg(l) === null)).toHaveLength(4);
    for (const l of LOOKS3) {
      expect(lampRule4({ ...l })).toBe(lampRule4(l));
      expect(lookPeg({ ...l })).toEqual(lookPeg(l));
      if (l.shade === 'blue' || l.shade === 'pink') expect(lookPeg(l)).toEqual([0, 1]);
      if (l.shade === 'green' || l.shade === 'orange') expect(lookPeg(l)).toEqual([1, 2]);
      if (l.shade === 'teal' || l.shade === 'lavender') expect(lookPeg(l)).toBeNull();
    }
  });

  it('allows four setups on a pegged lamp and eight without, and flips joined levers together', () => {
    for (const look of LOOKS3) {
      const setups = availableSetups4(look);
      const peg = lookPeg(look);
      const rule = lampRule4(look);
      expect(setups).toHaveLength(peg ? 4 : 8);
      expect(fitting4(look, OPENING3)).toEqual([0, 1, 2]);
      for (const s of setups) {
        expect(lampFor4(look, s)).toBe(rule === 'joined' ? s[peg![0]] === 1 : predicts3(rule, s));
      }
      if (peg) {
        for (const s of setups) expect(s[peg[0]]).toBe(s[peg[1]]);
        const flippedA = flipSetting4(look, [0, 0, 0], peg[0]);
        const flippedB = flipSetting4(look, [0, 0, 0], peg[1]);
        expect(flippedA).toEqual(flippedB);
        expect(flippedA[peg[0]]).toBe(1);
        expect(flippedA[peg[1]]).toBe(1);
        const free = NOTES3.find((n) => n !== peg[0] && n !== peg[1])!;
        const flippedFree = flipSetting4(look, [0, 0, 0], free);
        expect(flippedFree[free]).toBe(1);
        expect(flippedFree[peg[0]]).toBe(0);
        expect(flippedFree[peg[1]]).toBe(0);
      }
    }
  });

  it('reaches the same inseparable pair regardless of test order on every cannot-tell look', () => {
    for (const look of LOOKS3) {
      const peg = lookPeg(look);
      const sets = recordSetsFor(look);
      for (const records of sets) {
        const fit = fitting4(look, records);
        const splits = firstSplittingSetup4(look, fit);
        if (!splits) {
          if (lampRule4(look) === 'joined') {
            expect(fit).toEqual([...peg!]);
          } else {
            expect(fit).toEqual([lampRule4(look)]);
          }
        }
      }
    }
  });

  it('judges Check and We cannot tell in every state and mark set', () => {
    const checkKinds: Record<string, number> = {};
    const claimKinds: Record<string, number> = {};
    for (const look of LOOKS3) {
      for (const records of recordSetsFor(look)) {
        const fit = fitting4(look, records);
        const splits = firstSplittingSetup4(look, fit);
        for (const m of MARKS) {
          const vCheck = check4(look, records, m);
          const vClaim = claim4(look, records, m);
          checkKinds[vCheck.kind] = (checkKinds[vCheck.kind] ?? 0) + 1;
          claimKinds[vClaim.kind] = (claimKinds[vClaim.kind] ?? 0) + 1;
          if (m.includes(null)) {
            expect(vCheck.kind).toBe('incomplete');
            expect(vClaim.kind).toBe('incomplete');
            continue;
          }
          const right = NOTES3.every((n) => (m[n] === 'fits') === fit.includes(n));
          if (!right) {
            expect(isMiss4(vCheck)).toBe(true);
            expect(isMiss4(vClaim)).toBe(true);
            expect(vClaim).toEqual(vCheck);
            continue;
          }
          if (fit.length === 3) {
            expect(vCheck.kind).toBe('open');
            expect(vClaim.kind).toBe('miss-would-tell');
          } else if (fit.length === 2) {
            expect(vCheck.kind).toBe('narrowed');
            if (vCheck.kind === 'narrowed') expect(vCheck.inseparable).toBe(!splits);
            expect(vClaim.kind).toBe(splits ? 'miss-would-tell' : 'close-cannot-tell');
          } else {
            expect(vCheck.kind).toBe('close');
            expect(vClaim.kind).toBe('miss-only');
          }
          if (vClaim.kind === 'miss-would-tell') {
            expect(fit).toContain(vClaim.a);
            expect(fit).toContain(vClaim.b);
            expect(vClaim.setup).toEqual(splits);
          }
        }
      }
    }
    expect(Object.keys(checkKinds).sort()).toEqual(
      ['close', 'incomplete', 'miss-fits', 'miss-ruled', 'narrowed', 'open'].sort(),
    );
    expect(Object.keys(claimKinds).sort()).toEqual(
      ['close-cannot-tell', 'incomplete', 'miss-fits', 'miss-only', 'miss-ruled', 'miss-would-tell'].sort(),
    );
  });

  it('keys misses per action and fitting-notes state', () => {
    const look: Look3 = { trio: 'shell', shade: 'blue' }; // peg [0, 1], joined
    const m: Marks3 = ['fits', 'fits', 'fits'];
    const openCheck = missKey4('check', look, OPENING3, m);
    const openClaim = missKey4('claim', look, OPENING3, m);
    const afterTestClaim = missKey4('claim', look, [...OPENING3, [0, 0, 1]], m);
    expect(new Set([openCheck, openClaim, afterTestClaim]).size).toBe(3);
    expect(stateKey4(look, [...OPENING3, [0, 0, 1]])).toBe('01');
  });

  it('closes from every reachable state within five hints and never suggests cannot-tell before the free note is ruled out', () => {
    for (const look of LOOKS3) {
      for (const start of recordSetsFor(look)) {
        for (const startMarks of MARKS) {
          for (const opened of [false, true]) {
            let records = start;
            let marks = startMarks;
            let isOpen = opened || fitting4(look, records).length < 3;
            for (let step = 0; ; step++) {
              expect(step).toBeLessThan(12);
              const vCheck = check4(look, records, marks);
              const vClaim = claim4(look, records, marks);
              if (vCheck.kind === 'close' || vClaim.kind === 'close-cannot-tell') break;
              if (vCheck.kind === 'open') isOpen = true;
              const h = hintFor4(look, records, marks, isOpen);
              if (!h) {
                marks = rightMarks4(look, records);
                continue;
              }
              if (h.step === 5) {
                const peg = lookPeg(look)!;
                const free = NOTES3.find((n) => n !== peg[0] && n !== peg[1])!;
                expect(fitting4(look, records)).not.toContain(free);
                // Pressing We cannot tell after step 5 closes the case.
                expect(claim4(look, records, marks).kind).toBe('close-cannot-tell');
                break;
              }
              if (h.step === 1) marks = rightMarks4(look, records);
              else if (h.step === 2 || h.step === 4) {
                const before = fitting4(look, records).length;
                records = tryOn3(records, h.setup).records;
                expect(fitting4(look, records).length).toBeLessThan(before);
              } else {
                const want = rightMarks4(look, records)[h.note] as 'fits' | 'out';
                marks = toggle3(
                  marks[h.note] === null ? marks : toggle3(marks, h.note, marks[h.note] as 'fits' | 'out'),
                  h.note,
                  want,
                );
              }
            }
          }
        }
      }
    }
  });

  it('closes from a fresh lamp in at most four distinct hints on a pegged lamp and five on an unpegged one', () => {
    for (const look of LOOKS3) {
      let records: Setup3[] = [...OPENING3];
      let marks = NO_MARKS3;
      let opened = false;
      const keys = new Set<string>();
      for (;;) {
        const right = rightMarks4(look, records);
        if (
          check4(look, records, marks).kind === 'close' ||
          claim4(look, records, marks).kind === 'close-cannot-tell'
        )
          break;
        if (check4(look, records, marks).kind === 'open') opened = true;
        const h = hintFor4(look, records, marks, opened);
        if (!h) break;
        keys.add(hintKey4(look, records, h));
        if (h.step === 1 || h.step === 3) marks = right;
        else if (h.step === 2 || h.step === 4) records = tryOn3(records, h.setup).records;
        else break;
      }
      const done =
        check4(look, records, rightMarks4(look, records)).kind === 'close' ||
        claim4(look, records, rightMarks4(look, records)).kind === 'close-cannot-tell';
      expect(done).toBe(true);
      expect(keys.size).toBeLessThanOrEqual(lookPeg(look) ? 4 : 5);
    }
  });

  it('scripts every level 3 line it can speak and leaves no unused lamp4 line', () => {
    const said = new Set<string>(['lamp4.start', 'lamp4.peg-tag']);
    for (const look of LOOKS3) {
      for (const records of recordSetsFor(look)) {
        for (const m of MARKS) {
          verdictWords4(look, records, check4(look, records, m)).lines.forEach((id) => said.add(id));
          verdictWords4(look, records, claim4(look, records, m)).lines.forEach((id) => said.add(id));
          for (const opened of [false, true]) {
            const h = hintFor4(look, records, m, opened);
            if (h) hintWords4(look, records, h).lines.forEach((id) => said.add(id));
          }
        }
      }
      for (const s of availableSetups4(look)) recordLines4(look, s).forEach((id) => said.add(id));
      for (const n of NOTES3) said.add(LINE3.note(look.trio, n));
    }
    const level3 = Object.keys(VOICE).filter((id) => id.startsWith('lamp4.'));
    const saidLevel3 = [...said].filter((id) => id.startsWith('lamp4.'));
    expect(level3.filter((id) => !said.has(id))).toEqual([]);
    expect(saidLevel3.filter((id) => !level3.includes(id))).toEqual([]);
    for (const id of said) expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();
  });
});
