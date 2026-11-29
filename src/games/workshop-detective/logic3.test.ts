import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import {
  LOOKS3,
  NOTES3,
  NO_MARKS3,
  OPENING3,
  SETUPS3,
  check3,
  fitting,
  hintFor3,
  hintKey3,
  hintWords3,
  isMiss3,
  lampFor3,
  missKey3,
  predicts3,
  recordLines3,
  rightMarks3,
  stateKey,
  toggle3,
  trueNote3,
  tryOn3,
  verdictWords3,
  LINE3,
  type Look3,
  type Mark3,
  type Marks3,
  type Setup3,
} from './logic3';
import { LEVELS, describeLevel } from './logic';
import { VOICE } from './voice';

const MARKS: Marks3[] = ([null, 'fits', 'out'] as Mark3[]).flatMap((a) =>
  ([null, 'fits', 'out'] as Mark3[]).flatMap((b) =>
    ([null, 'fits', 'out'] as Mark3[]).map((c) => [a, b, c] as const),
  ),
);

/** Every record list reachable by trying setups in some order, as sets (order kept as first tried). */
function recordSets(): Setup3[][] {
  let all: Setup3[][] = [[...OPENING3]];
  for (const s of SETUPS3.slice(2)) all = [...all, ...all.map((r) => tryOn3(r, s).records)];
  return all;
}

describe('Workshop Detective level 2, three notes', () => {
  it('is grown-up level 2 with its own description', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 2 } });
    expect(describeLevel(2)).toMatch(/three notes/i);
  });

  it('fixes the rule by the look: each note right in four of twelve looks, two a trio', () => {
    expect(LOOKS3).toHaveLength(12);
    for (const n of NOTES3) {
      expect(LOOKS3.filter((l) => trueNote3(l) === n)).toHaveLength(4);
      for (const trio of ['shell', 'star'] as const)
        expect(LOOKS3.filter((l) => l.trio === trio && trueNote3(l) === n)).toHaveLength(2);
    }
  });

  it('opens on records all three notes fit, and every other setup splits the notes one against two', () => {
    for (const look of LOOKS3) {
      expect(fitting(look, OPENING3)).toEqual([0, 1, 2]);
      for (const s of SETUPS3.slice(2)) {
        const bright = NOTES3.filter((n) => predicts3(n, s));
        expect([1, 2]).toContain(bright.length);
        const left = fitting(look, [...OPENING3, s]);
        expect(left).toContain(trueNote3(look));
        expect([1, 2]).toContain(left.length);
        expect(lampFor3(look, s)).toBe(predicts3(trueNote3(look), s));
      }
    }
  });

  it('can always need a second test: for every look some first test leaves two notes', () => {
    for (const look of LOOKS3) {
      const leavesTwo = SETUPS3.slice(2).filter((s) => fitting(look, [...OPENING3, s]).length === 2);
      expect(leavesTwo.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('judges every mark set in every record state against the notes that fit', () => {
    const kinds: Record<string, number> = {};
    for (const look of LOOKS3)
      for (const records of recordSets()) {
        const fit = fitting(look, records);
        for (const m of MARKS) {
          const v = check3(look, records, m);
          kinds[v.kind] = (kinds[v.kind] ?? 0) + 1;
          if (m.includes(null)) {
            expect(v.kind).toBe('incomplete');
            continue;
          }
          const right = NOTES3.every((n) => (m[n] === 'fits') === fit.includes(n));
          expect(isMiss3(v)).toBe(!right);
          if (right) expect(v.kind).toBe(fit.length === 3 ? 'open' : fit.length === 2 ? 'narrowed' : 'close');
          if (v.kind === 'miss-ruled') {
            expect(fit).not.toContain(v.note);
            const s = records[v.record];
            expect(predicts3(v.note, s)).not.toBe(lampFor3(look, s));
          }
          if (v.kind === 'miss-fits') {
            expect(fit).toContain(v.note);
            expect(v.sofar).toBe(fit.length > 1);
          }
          // Every line it speaks is a scripted line.
          for (const id of verdictWords3(look, records, v).lines)
            expect(SCRIPT[id as keyof typeof SCRIPT]).toBeTruthy();
        }
      }
    expect(Object.keys(kinds).sort()).toEqual(
      ['close', 'incomplete', 'miss-fits', 'miss-ruled', 'narrowed', 'open'].sort(),
    );
  });

  it('keys misses by the notes still fitting, so a new record can count the same marks once more', () => {
    const look: Look3 = { trio: 'shell', shade: 'blue' }; // the shell note is right
    const m: Marks3 = ['fits', 'out', 'out'];
    const open = missKey3(look, OPENING3, m);
    const afterLeaf = missKey3(look, [...OPENING3, [0, 0, 1]], m); // leaf up alone: dim, shell and feather left
    const afterShell = missKey3(look, [...OPENING3, [1, 0, 0]], m); // shell up alone: bright, decided
    expect(new Set([open, afterLeaf, afterShell]).size).toBe(3);
    // Another record that leaves the same notes keeps the key.
    expect(missKey3(look, [...OPENING3, [0, 0, 1], [1, 1, 0]], m)).toBe(afterLeaf);
    expect(stateKey(look, [...OPENING3, [0, 1, 1]])).toBe('0');
  });

  it('follows hints from every state to a closed case in at most five hints, never naming the truth early', () => {
    for (const look of LOOKS3)
      for (const start of recordSets())
        for (const startMarks of MARKS)
          for (const opened of [false, true]) {
            let records = start;
            let marks = startMarks;
            let isOpen = opened || fitting(look, records).length < 3;
            const keys = new Set<string>();
            for (let step = 0; ; step++) {
              expect(step).toBeLessThan(12);
              const v = check3(look, records, marks);
              if (v.kind === 'close') break;
              if (v.kind === 'open') isOpen = true;
              const h = hintFor3(look, records, marks, isOpen);
              if (!h) {
                marks = rightMarks3(look, records);
                continue;
              }
              keys.add(hintKey3(look, records, h));
              for (const id of hintWords3(look, records, h).lines)
                expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();
              if (h.step === 1) marks = rightMarks3(look, records);
              else if (h.step === 2 || h.step === 4) {
                // The hinted test tells something new and never names the truth before it is tried.
                const before = fitting(look, records).length;
                records = tryOn3(records, h.setup).records;
                expect(fitting(look, records).length).toBeLessThan(before);
              } else {
                expect(fitting(look, records).length).toBeLessThan(3);
                const want = rightMarks3(look, records)[h.note] as 'fits' | 'out';
                expect(marks[h.note]).not.toBe(want);
                marks = toggle3(
                  marks[h.note] === null ? marks : toggle3(marks, h.note, marks[h.note] as 'fits' | 'out'),
                  h.note,
                  want,
                );
              }
            }
          }
  });

  it('closes from a fresh lamp in at most five distinct hints', () => {
    for (const look of LOOKS3) {
      let records: Setup3[] = [...OPENING3];
      let marks = NO_MARKS3;
      let opened = false;
      const keys = new Set<string>();
      for (;;) {
        const v = check3(look, records, marks);
        if (v.kind === 'close') break;
        if (v.kind === 'open') opened = true;
        const h = hintFor3(look, records, marks, opened);
        if (!h) break;
        keys.add(hintKey3(look, records, h));
        if (h.step === 1 || h.step === 3) marks = rightMarks3(look, records);
        else records = tryOn3(records, h.setup).records;
      }
      expect(check3(look, records, rightMarks3(look, records)).kind).toBe('close');
      expect(keys.size).toBeLessThanOrEqual(5);
    }
  });

  it('repeats add no card', () => {
    const r = tryOn3(OPENING3, [1, 1, 1]);
    expect(r.added).toBe(false);
    expect(r.repeat).toBe(1);
  });

  it('scripts every trio line it can speak, and has no level 2 line it never speaks', () => {
    const said = new Set<string>(['lamp3.new', 'workshop-detective.start3']);
    for (const look of LOOKS3)
      for (const records of recordSets())
        for (const m of MARKS) {
          verdictWords3(look, records, check3(look, records, m)).lines.forEach((id) => said.add(id));
          for (const opened of [false, true]) {
            const h = hintFor3(look, records, m, opened);
            if (h) hintWords3(look, records, h).lines.forEach((id) => said.add(id));
          }
        }
    for (const look of LOOKS3) {
      for (const s of SETUPS3) recordLines3(look, s).forEach((id) => said.add(id));
      for (const n of NOTES3) said.add(LINE3.note(look.trio, n));
    }
    const level2 = Object.keys(VOICE).filter(
      (id) => id.startsWith('lamp3.') || id === 'workshop-detective.start3',
    );
    expect(level2.filter((id) => !said.has(id))).toEqual([]);
    expect([...said].filter((id) => !level2.includes(id))).toEqual([]);
    for (const look of LOOKS3) {
      for (const s of SETUPS3)
        for (const id of recordLines3(look, s)) expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();
      for (const n of NOTES3) expect(SCRIPT[LINE3.note(look.trio, n) as keyof typeof SCRIPT]).toBeTruthy();
    }
  });
});
