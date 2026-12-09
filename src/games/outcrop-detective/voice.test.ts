import { describe, expect, it } from 'vitest';
import {
  CROSSES,
  LEVEL3_OBS,
  LEVEL6_OBS,
  LOOKS,
  LOOKS3,
  LOOKS6,
  RIBBONS,
  RIBBONS5,
  crossObs,
  SAND_OBS,
  LEVEL1_OBS,
  hintStep,
  level4Obs,
  sandOffObs,
  whyNot,
  type Cross,
  type Obs,
  type RecordState,
} from './logic';
import {
  VOICE,
  cardLine,
  hintLine,
  hintLine3,
  hintLine4,
  playLines,
  previewLine,
  whyLine,
  type OutcropLine,
} from './voice';

const has = (id: OutcropLine) => expect(VOICE[id], id).toBeDefined();
const states: [RecordState, Obs, 'cut' | 'covers'][] = [
  ['seen', LEVEL1_OBS, 'cut'],
  ['sand', SAND_OBS, 'cut'],
  ['sand-off', sandOffObs('cut'), 'cut'],
  ['sand-off', sandOffObs('covers'), 'covers'],
];

describe('Outcrop Detective voice', () => {
  it('narrates every ribbon card by card, the dark rock by how many layers it cuts', () => {
    for (const r of RIBBONS) {
      const lines = playLines(r);
      expect(lines).toHaveLength(4);
      lines.forEach(has);
    }
    expect(playLines(['A', 'B', 'X', 'C'])).toEqual([
      'outcrop.lay.A.first',
      'outcrop.lay.B.top',
      'outcrop.dark.2',
      'outcrop.lay.C.over',
    ]);
    expect(playLines(['X', 'A', 'B', 'C'])[0]).toBe('outcrop.dark.0');
    expect(playLines(['X', 'A', 'B', 'C'])[1]).toBe('outcrop.lay.A.over');
    expect(playLines(['A', 'B', 'C', 'X'])[3]).toBe('outcrop.dark.3');
  });

  it('has a reason for every wrong ribbon in every record state', () => {
    for (const [, obs] of states)
      for (const r of RIBBONS) {
        const reason = whyNot(r, obs);
        if (reason) has(whyLine(reason));
      }
  });

  it('gives a hint reason for every hint step, never claiming the only story while sand is in place', () => {
    for (const [record, obs, truth] of states)
      for (const r of RIBBONS) {
        const step = hintStep(r, obs);
        if (!step) continue;
        const id = hintLine(step, record, truth);
        has(id);
        if (record === 'sand') expect(VOICE[id][0]).not.toMatch(/\bthe story\b|only/i);
      }
  });

  it('has the card, preview and fixed lines', () => {
    (['A', 'B', 'C', 'X'] as const).forEach((c) => has(cardLine(c)));
    LOOKS.forEach((l) => has(previewLine(l)));
    for (const [id, [text]] of Object.entries(VOICE)) {
      expect(text.length, id).toBeLessThanOrEqual(180);
      expect(text, id).not.toMatch(/\{\w+\}/);
    }
  });
});

describe('Outcrop Detective voice, level 3', () => {
  const states3: [Obs, Cross | null][] = [
    [LEVEL3_OBS, null],
    [crossObs('pale-cuts-dark'), 'pale-cuts-dark'],
    [crossObs('dark-cuts-pale'), 'dark-cuts-pale'],
  ];

  it('narrates every five-card ribbon, a rock that comes second cutting the first', () => {
    for (const r of RIBBONS5) {
      const lines = playLines(r);
      expect(lines).toHaveLength(5);
      lines.forEach(has);
    }
    expect(playLines(['A', 'B', 'X', 'Y', 'C'])).toEqual([
      'outcrop.lay.A.first',
      'outcrop.lay.B.top',
      'outcrop.dark.2',
      'outcrop3.pale.cross.2',
      'outcrop3.lay.C.over-both',
    ]);
    expect(playLines(['X', 'Y', 'A', 'B', 'C']).slice(0, 3)).toEqual([
      'outcrop.dark.0',
      'outcrop3.pale.cross.0',
      'outcrop3.lay.A.over-both',
    ]);
    expect(playLines(['Y', 'A', 'B', 'C', 'X'])[4]).toBe('outcrop3.dark.cross.3');
    expect(playLines(['A', 'Y', 'B', 'X', 'C'])[2]).toBe('outcrop3.lay.B.over-pale');
  });

  it('has a reason for every wrong ribbon and a hint line for every step, never claiming the only story with sand', () => {
    for (const [obs, cross] of states3)
      for (const r of RIBBONS5) {
        const reason = whyNot(r, obs);
        if (reason) has(whyLine(reason));
        const step = hintStep(r, obs);
        if (!step) continue;
        const id = hintLine3(step, cross);
        has(id);
        if (!cross) expect(VOICE[id][0]).not.toMatch(/\bthe story\b|only/i);
      }
  });

  it('has the pale card and level 3 previews', () => {
    has(cardLine('Y'));
    LOOKS3.forEach((l) => has(previewLine(l, 3)));
  });
});

describe('Outcrop Detective voice, level 4', () => {
  it('has a reason for every wrong ribbon and a valid hint line for every step without claiming C came last', () => {
    for (const cross of CROSSES) {
      const obs = level4Obs(cross);
      for (const r of RIBBONS5) {
        const reason = whyNot(r, obs);
        if (reason) has(whyLine(reason));
        const step = hintStep(r, obs);
        if (!step) continue;
        const id = hintLine4(step, cross);
        has(id);
        expect(id).not.toBe('outcrop3.hint.C');
      }
    }
  });

  it('has all level 4 start, wrong-answer, hint and closing lines', () => {
    for (const id of [
      'outcrop4.start',
      'outcrop4.why.cut.C',
      'outcrop4.why.pale.cut.C',
      'outcrop4.sure.wrong',
      'outcrop4.hint.sure',
      'outcrop4.hint.C.pale',
      'outcrop4.hint.C.dark',
      'outcrop4.hint.X.cuts-C',
      'outcrop4.hint.Y.cuts-C',
      'outcrop4.close.pale',
      'outcrop4.close.dark',
    ] as const)
      has(id);
  });
});

describe('Outcrop Detective voice, level 6', () => {
  it('playLines with apart never uses a crossing line', () => {
    for (const r of RIBBONS5) {
      const lines = playLines(r, { apart: true });
      expect(lines).toHaveLength(5);
      for (const id of lines) {
        has(id);
        expect(id).not.toMatch(/\.cross\./);
      }
    }
  });

  it('has reasons, null-cross hints, previews and all level 6 lines', () => {
    for (const r of RIBBONS5) {
      const reason = whyNot(r, LEVEL6_OBS);
      if (reason) has(whyLine(reason));
      const step = hintStep(r, LEVEL6_OBS);
      if (step) {
        const id = hintLine3(step, null);
        has(id);
        expect(id).not.toMatch(/hint\.(later|earlier)/);
      }
    }
    LOOKS6.forEach((l) => has(previewLine(l, 6)));
    for (const id of [
      'outcrop6.start',
      'outcrop6.sure.wrong',
      'outcrop6.answer.look',
      'outcrop6.answer.none',
      'outcrop6.close',
      'outcrop6.preview.look-gap',
      'outcrop6.result.look-gap',
      'outcrop6.result.same',
      'outcrop6.hint.sure',
      'outcrop6.hint.decide',
    ] as const)
      has(id);
  });
});
