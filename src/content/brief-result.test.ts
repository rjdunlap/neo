import { describe, expect, it } from 'vitest';
import { GAMES } from '../games/registry';
import {
  BRIEF_RESULT_GAMES,
  briefResult,
  celebrationSkip,
  celebrationSkippable,
  type BriefResultCase,
} from './brief-result';

const base: BriefResultCase = {
  on: true,
  guest: false,
  id: 'bubble-pop',
  earlierRounds: 3,
  made: false,
  discovered: false,
  grewForm: false,
  story: false,
  mix: false,
  daily: false,
  book: false,
};

describe('briefResult', () => {
  it('is short for a pilot game on a later round with the switch on', () => {
    for (const id of BRIEF_RESULT_GAMES) expect(briefResult({ ...base, id })).toBe(true);
  });

  it('is the full result in every other case', () => {
    const cases: Partial<BriefResultCase>[] = [
      { on: false },
      { guest: true },
      { id: 'duck-pond' },
      { earlierRounds: 0 },
      { made: true },
      { discovered: true },
      { grewForm: true },
      { story: true },
      { mix: true },
      { daily: true },
      { book: true },
    ];
    for (const c of cases) expect(briefResult({ ...base, ...c }), JSON.stringify(c)).toBe(false);
  });

  it('names only games that exist', () => {
    for (const id of BRIEF_RESULT_GAMES)
      expect(
        GAMES.some((g) => g.id === id),
        id,
      ).toBe(true);
  });
});

describe('celebrationSkippable', () => {
  it("lets a tap skip on Today's six and grown-up rounds only", () => {
    expect(celebrationSkippable({ daily: true, band: 'toddler' })).toBe(true);
    expect(celebrationSkippable({ daily: false, band: 'grownup' })).toBe(true);
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school'])
      expect(celebrationSkippable({ daily: false, band })).toBe(false);
  });
});

describe('celebrationSkip', () => {
  const never = () => new Promise<void>(() => {});

  it('waits out a pause until skipped', async () => {
    const s = celebrationSkip();
    let done = false;
    void s.pass(never()).then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    s.skip();
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toBe(true);
    expect(s.skipped).toBe(true);
  });

  it('ends every later pause at once and ignores a second tap', async () => {
    const s = celebrationSkip();
    s.skip();
    s.skip();
    let n = 0;
    await s.pass(never()).then(() => n++);
    await s.pass(never()).then(() => n++);
    expect(n).toBe(2);
  });

  it('passes a pause that ends by itself unchanged', async () => {
    const s = celebrationSkip();
    await expect(s.pass(Promise.resolve('done'))).resolves.toBe('done');
    expect(s.skipped).toBe(false);
  });
});
