import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { CAPTION_BUDGET } from '../../ui/caption-layout';
import { LEVELS, PAIR_IDS, describeLevel } from './logic';
import {
  LINE5,
  LOOKS,
  NOTES5,
  NO_MARKS5,
  OPENING,
  PAIRS,
  RULES5,
  SETUPS,
  SHARED5,
  check5,
  displayNotes5,
  fitting5,
  hintFor5,
  hintKey5,
  hintWords5,
  isMiss5,
  lampFor5,
  marksKey5,
  missKey5,
  pairLines5,
  predicts5,
  recordLines5,
  rightMarks5,
  ruleTitle5,
  stateKey5,
  toggle5,
  trueRule5,
  tryOn,
  verdictWords5,
  type Look,
  type Mark5,
  type Marks5,
  type Setup,
} from './logic5';
import { VOICE } from './voice';

const MARK_VALUES: readonly Mark5[] = [null, 'fits', 'out'];
const ALL_MARKS: Marks5[] = MARK_VALUES.flatMap((P) =>
  MARK_VALUES.flatMap((Q) =>
    MARK_VALUES.flatMap((BOTH) => MARK_VALUES.map((EITHER) => ({ P, Q, BOTH, EITHER }))),
  ),
);

/** The four reachable record sets (unordered state) and both mixed-order routes to decided. */
const RECORD_SETS: readonly Setup[][] = [
  [...OPENING],
  [...OPENING, [1, 0]],
  [...OPENING, [0, 1]],
  [...OPENING, [1, 0], [0, 1]],
  [...OPENING, [0, 1], [1, 0]],
];

const UNIQUE_RECORD_STATES: readonly Setup[][] = RECORD_SETS.slice(0, 4);

describe('Workshop Detective level 5, two levers together', () => {
  it('is grown-up level 5 with its own description', () => {
    expect(LEVELS).toEqual({ grownup: { min: 1, max: 5 } });
    expect(describeLevel(5)).toMatch(/both work together/i);
  });

  it('maps the 16 looks evenly across the four rules: 4 per rule, 2 per pair, 2 per side', () => {
    expect(LOOKS).toHaveLength(16);
    for (const r of RULES5) {
      expect(LOOKS.filter((l) => trueRule5(l) === r)).toHaveLength(4);
      for (const pair of PAIR_IDS)
        expect(LOOKS.filter((l) => l.pair === pair && trueRule5(l) === r)).toHaveLength(2);
      for (const pLeft of [true, false])
        expect(LOOKS.filter((l) => l.pLeft === pLeft && trueRule5(l) === r)).toHaveLength(2);
    }
  });

  it('leaves 4 fitting notes on opening, 2 after one mixed test, and 1 after both mixed tests', () => {
    for (const look of LOOKS) {
      expect(fitting5(look, OPENING)).toEqual(['P', 'Q', 'BOTH', 'EITHER']);
      for (const mixed of [[1, 0] as Setup, [0, 1] as Setup]) {
        const fit = fitting5(look, [...OPENING, mixed]);
        expect(fit).toHaveLength(2);
        expect(fit).toContain(trueRule5(look));
        expect(lampFor5(look, mixed)).toBe(predicts5(trueRule5(look), mixed));
      }
      expect(fitting5(look, [...OPENING, [1, 0], [0, 1]])).toEqual([trueRule5(look)]);
      expect(fitting5(look, [...OPENING, [0, 1], [1, 0]])).toEqual([trueRule5(look)]);
    }
  });

  it('judges every mark set across every reachable record set and names the first wrong mark left-to-right', () => {
    const kinds: Record<string, number> = {};
    for (const look of LOOKS) {
      const order = displayNotes5(look);
      for (const records of RECORD_SETS) {
        const fit = fitting5(look, records);
        for (const marks of ALL_MARKS) {
          const v = check5(look, records, marks);
          kinds[v.kind] = (kinds[v.kind] ?? 0) + 1;
          if (NOTES5.some((n) => marks[n] === null)) {
            expect(v.kind).toBe('incomplete');
            continue;
          }
          const right = NOTES5.every((n) => (marks[n] === 'fits') === fit.includes(n));
          expect(isMiss5(v)).toBe(!right);
          if (right) {
            expect(v.kind).toBe(fit.length === 4 ? 'open' : fit.length === 2 ? 'narrowed' : 'close');
          } else {
            const firstWrong = order.find((n) => marks[n] !== (fit.includes(n) ? 'fits' : 'out'))!;
            if (v.kind === 'miss-ruled') {
              expect(v.note).toBe(firstWrong);
              expect(fit).not.toContain(v.note);
              const s = records[v.record];
              expect(predicts5(v.note, s)).not.toBe(lampFor5(look, s));
            } else if (v.kind === 'miss-fits') {
              expect(v.note).toBe(firstWrong);
              expect(fit).toContain(v.note);
              expect(v.sofar).toBe(fit.length > 1);
            } else {
              throw new Error(`unexpected miss kind ${v.kind}`);
            }
          }
          const w = verdictWords5(look, records, v);
          expect(w.caption.length).toBeLessThanOrEqual(CAPTION_BUDGET);
          for (const id of w.lines) expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();
        }
      }
    }
    expect(Object.keys(kinds).sort()).toEqual(
      ['close', 'incomplete', 'miss-fits', 'miss-ruled', 'narrowed', 'open'].sort(),
    );
  });

  it('checks left-to-right display order when pLeft is false (Q before P)', () => {
    const look: Look = { pair: 'shell', pLeft: false, shade: 'blue' }; // true rule: Q
    expect(displayNotes5(look)).toEqual(['Q', 'P', 'BOTH', 'EITHER']);
    const records: Setup[] = [...OPENING, [1, 0]]; // Q and BOTH fit; P and EITHER ruled out
    const v = check5(look, records, { P: 'fits', Q: 'out', BOTH: 'out', EITHER: 'fits' });
    expect(v).toEqual({ kind: 'miss-fits', note: 'Q', sofar: true });
  });

  it('keys misses per (stateKey, marksKey) so repeats in the same state share a key and new records get a new key', () => {
    const look: Look = { pair: 'shell', pLeft: true, shade: 'blue' }; // true rule: P
    const m: Marks5 = { P: 'fits', Q: 'out', BOTH: 'out', EITHER: 'out' };
    const kOpen = missKey5(look, OPENING, m);
    const kMid = missKey5(look, [...OPENING, [1, 0]], m);
    const kDone = missKey5(look, [...OPENING, [1, 0], [0, 1]], m);
    expect(new Set([kOpen, kMid, kDone]).size).toBe(3);
    expect(missKey5(look, [...OPENING, [0, 0]], m)).toBe(kOpen);
  });

  it('walks hints from all 6,480 valid (look, opened, records, marks) states to close in <= 5 hints without revealing truth early', () => {
    let walks = 0;
    for (const look of LOOKS) {
      for (const start of UNIQUE_RECORD_STATES) {
        const openedStates = start.length === 2 ? [false, true] : [true];
        for (const startOpened of openedStates) {
          for (const startMarks of ALL_MARKS) {
            walks++;
            let records = [...start];
            let marks = { ...startMarks };
            let opened = startOpened;
            const keys = new Set<string>();
            for (let iter = 0; ; iter++) {
              expect(iter).toBeLessThan(16);
              const v = check5(look, records, marks);
              if (v.kind === 'close') break;
              if (v.kind === 'open') opened = true;
              const h = hintFor5(look, records, marks, opened);
              if (!h) {
                // Only valid when fit.length === 1 and marks are already right: pressing Check closes.
                expect(fitting5(look, records)).toHaveLength(1);
                expect(marks).toEqual(rightMarks5(look, records));
                break;
              }
              keys.add(hintKey5(look, records, h));
              const w = hintWords5(look, records, h);
              expect(w.caption.length).toBeLessThanOrEqual(CAPTION_BUDGET);
              for (const id of w.lines) expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();

              // Never name the true rule as fitting alone before both mixed records are on the bench.
              if (fitting5(look, records).length > 1) {
                expect(w.caption).not.toMatch(/fits every record\./i);
              }

              if (h.step === 1) {
                marks = rightMarks5(look, records);
                opened = true;
              } else if (h.step === 2 || h.step === 4) {
                const before = fitting5(look, records).length;
                records = tryOn(records, h.setup).records;
                expect(fitting5(look, records).length).toBeLessThan(before);
              } else {
                const want = rightMarks5(look, records)[h.note] as 'fits' | 'out';
                expect(marks[h.note]).not.toBe(want);
                marks = toggle5(
                  marks[h.note] === null ? marks : toggle5(marks, h.note, marks[h.note] as 'fits' | 'out'),
                  h.note,
                  want,
                );
              }
            }
            expect(keys.size).toBeLessThanOrEqual(5);
          }
        }
      }
    }
    expect(walks).toBe(6480);
  });

  it('scripts every lamp5 line it can speak and has no unused lamp5 lines', () => {
    const said = new Set<string>(['lamp5.new', 'lamp5.tag', 'lamp5.start', 'lamp5.marks-fit']);
    for (const pair of PAIR_IDS) {
      for (const n of NOTES5) {
        said.add(LINE5.note(pair, n));
        expect(ruleTitle5(pair, n).length).toBeGreaterThan(0);
      }
    }
    for (const look of LOOKS) {
      for (const records of RECORD_SETS) {
        for (const s of SETUPS) {
          for (const id of recordLines5(look, s)) expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeTruthy();
        }
        for (const m of ALL_MARKS) {
          verdictWords5(look, records, check5(look, records, m)).lines.forEach((id) => said.add(id));
          for (const opened of records.length === 2 ? [false, true] : [true]) {
            const h = hintFor5(look, records, m, opened);
            if (h) hintWords5(look, records, h).lines.forEach((id) => said.add(id));
          }
        }
      }
    }
    const level5 = Object.keys(VOICE).filter((id) => id.startsWith('lamp5.'));
    expect(level5.filter((id) => !said.has(id))).toEqual([]);
    expect([...said].filter((id) => id.startsWith('lamp5.') && !level5.includes(id))).toEqual([]);
    for (const id of level5) {
      const variants = (VOICE as Record<string, string[]>)[id];
      expect(variants, id).toHaveLength(1);
      expect(variants[0].length, id).toBeLessThanOrEqual(CAPTION_BUDGET);
      expect(SCRIPT[id as keyof typeof SCRIPT], id).toEqual(variants);
    }
    expect(Object.keys(SHARED5).every((k) => k in VOICE)).toBe(true);
    for (const p of PAIR_IDS) expect(Object.keys(pairLines5(p)).every((k) => k in VOICE)).toBe(true);
    // Pairs are distinct in wording
    expect(PAIRS.shell).not.toEqual(PAIRS.star);
    expect(marksKey5(NO_MARKS5)).toBe('-.-.-.-');
    expect(stateKey5({ pair: 'shell', pLeft: true, shade: 'blue' }, OPENING)).toBe('P,Q,BOTH,EITHER');
  });
});
