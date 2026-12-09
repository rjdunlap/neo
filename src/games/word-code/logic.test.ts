import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import {
  absentLetters,
  bestMarks,
  candidateTries,
  consistent,
  countedIgnored,
  describeLevel,
  goodSet,
  hintFor,
  ignoredMarks,
  LEVELS,
  planFor,
  PLANS,
  schoolSet,
  score,
  solverTries,
  SOLVER_BOUND,
  tellingSet,
  trayOf,
  visibleTries,
  type Mark,
  type Try,
} from './logic';
import { ANSWERS, BLOCKED5, GUESSES, POOL3, POOL4 } from './words';
import { ANSWERS6 } from './words6';
import { GUESSES6 } from './guesses6';

const G: Mark = 'green';
const Y: Mark = 'yellow';
const X: Mark = 'gray';
const tried = (hidden: string, ...words: string[]): Try[] =>
  words.map((word) => ({ word, marks: score(hidden, word) }));

describe('the ladder', () => {
  it('school plays the picture levels and grown-up the five-letter level', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 1, max: 2 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 3, max: 4 });
    expect(planFor(3).letters).toBe(5);
    expect(PLANS[1].letters).toBe(3);
  });
});

describe('score', () => {
  it('marks all checks, all crosses and a mix', () => {
    expect(score('CRANE', 'CRANE')).toEqual([G, G, G, G, G]);
    expect(score('CRANE', 'FOGGY')).toEqual([X, X, X, X, X]);
    expect(score('CRANE', 'SLATE')).toEqual([X, X, G, X, G]);
  });
  it('a letter tried twice where the word has one copy marks one match and one cross', () => {
    expect(score('ABOUT', 'LLAMA')).toEqual([X, X, Y, X, X]);
    expect(score('ROBIN', 'ERROR')).toEqual([X, Y, X, Y, X]);
    expect(score('HEN', 'EEE')).toEqual([X, G, X]);
  });
  it('a repeated letter in the word with one in the try marks the one copy', () => {
    expect(score('APPLE', 'PANIC')).toEqual([Y, Y, X, X, X]);
    expect(score('SPEED', 'ABIDE')).toEqual([X, X, X, Y, Y]);
  });
  it('a check takes precedence over a dot for the same letter', () => {
    expect(score('GRASS', 'SASSY')).toEqual([Y, Y, X, G, X]);
    expect(score('MOON', 'NOON')).toEqual([X, G, G, G]);
    expect(score('ALLOY', 'LLAMA')).toEqual([Y, G, Y, X, X]);
  });
});

describe('the evidence', () => {
  it('knows which letters the marks rule out and the best mark of each', () => {
    const h = tried('CRANE', 'SLATE', 'OTTER');
    expect([...absentLetters(h)].sort()).toEqual(['L', 'O', 'S', 'T']);
    const best = bestMarks(h);
    expect(best.get('A')).toBe(G);
    expect(best.get('T')).toBe(X);
    expect(best.get('R')).toBe(Y);
  });
  it('a cross on a second copy only rules out the extra copy', () => {
    const h = tried('ABOUT', 'LLAMA');
    expect(absentLetters(h).has('A')).toBe(false);
    expect(absentLetters(h).has('L')).toBe(true);
  });
});

describe('the one miss: ignoring a mark she can still see', () => {
  const hidden = 'CRANE';
  it('a fresh try on fresh letters ignores nothing, whatever it marks', () => {
    expect(ignoredMarks([], 'SLATE')).toEqual([]);
    expect(ignoredMarks(tried(hidden, 'SLATE'), 'FRAME')).toEqual([]);
  });
  it('a letter the marks rule out, used again, is ignored', () => {
    const h = tried(hidden, 'SLATE');
    expect(ignoredMarks(h, 'SPOUT').map((i) => i.letter)).toContain('S');
  });
  it('a dot spot used again for the same letter is ignored', () => {
    const h = tried(hidden, 'FRONT'); // R is a check; O,F,T,N: N dot at 3 (CRANE has N at 3? no, index 3)
    const h2 = tried('ROBIN', 'BRING'); // B dot at 0 (B is at 2 in ROBIN), R is not a check
    expect(ignoredMarks(h2, 'BEGIN').some((i) => i.letter === 'B' && i.kind === 'spot')).toBe(true);
    expect(h.length).toBe(1);
  });
  it('dropping a visible check is ignored', () => {
    const h = tried(hidden, 'SLATE');
    expect(ignoredMarks(h, 'CRAKY').some((i) => i.kind === 'check')).toBe(true);
    expect(ignoredMarks(h, 'DRAPE')).toEqual([]);
  });
  it('a cross on a second copy does not rule out the first', () => {
    const h = tried('ABOUT', 'LLAMA');
    // A is a dot at 2 and a cross at 4: only those spots are ruled out; A elsewhere is fine.
    expect(ignoredMarks(h, 'ABOUT')).toEqual([]);
  });
  it('tries that have scrolled off cost nothing', () => {
    const h = tried(hidden, 'SLATE', 'FRONT');
    expect(visibleTries(h, 1)).toHaveLength(1);
    expect(ignoredMarks(visibleTries(h, 1), 'SPOUT').some((i) => i.letter === 'S')).toBe(false);
  });
});

describe('the hint', () => {
  it('names the first spot no try has checked, and the round can always be finished by hints', () => {
    const hidden = 'CRANE';
    let h: Try[] = [];
    for (let n = 0; n < 5; n++) {
      const hint = hintFor(hidden, h);
      expect(hint.letter).toBe(hidden[hint.index]);
      const word = hidden
        .split('')
        .map((c, i) => (i <= hint.index ? c : 'Z'))
        .join('');
      h = [...h, { word, marks: score(hidden, word) }];
    }
    expect(consistent(hidden, h)).toBe(true);
    expect(hintFor(hidden, tried(hidden, 'SLATE')).index).toBe(0);
    expect(hintFor(hidden, tried(hidden, 'CRAZY')).index).toBe(3);
  });
});

describe('school sets', () => {
  const combos = (pool: readonly string[]): string[][] => {
    const out: string[][] = [];
    for (let a = 0; a < pool.length; a++)
      for (let b = a + 1; b < pool.length; b++)
        for (let c = b + 1; c < pool.length; c++)
          for (let d = c + 1; d < pool.length; d++) out.push([pool[a], pool[b], pool[c], pool[d]]);
    return out;
  };
  it.each([
    [1, POOL3],
    [2, POOL4],
  ])(
    'level %i: every seed draws four distinct pool words, one hidden, inside the tray and tries bounds',
    (level, pool) => {
      const plan = planFor(level);
      for (let seed = 1; seed <= 300; seed++) {
        const s = schoolSet(plan, new Rng(seed));
        expect(new Set(s.words).size).toBe(4);
        s.words.forEach((w) => expect(pool).toContain(w));
        expect(s.words).toContain(s.hidden);
        expect(s.tray).toEqual(trayOf(s.words));
        expect(s.tray.length).toBeLessThanOrEqual(12);
        expect(candidateTries(s.words, s.hidden)).toBeLessThanOrEqual(3);
      }
    },
  );
  it.each([
    [1, POOL3],
    [2, POOL4],
  ])('level %i: every hidden word can be reached in a good set', (_level, pool) => {
    for (const hidden of pool) {
      const sets = combos(pool).filter((w) => w.includes(hidden) && goodSet(w, hidden));
      expect(sets.length, hidden).toBeGreaterThan(0);
    }
  });
  it('a candidate-only solver always finishes in at most four tries', () => {
    for (const pool of [POOL3, POOL4])
      for (const w of combos(pool)) for (const h of w) expect(candidateTries(w, h)).toBeLessThanOrEqual(4);
  });
});

describe('the lists', () => {
  it('the reference solver reaches every answer within six tries', () => {
    const slow = ANSWERS.filter((a) => solverTries(a) > SOLVER_BOUND);
    expect(slow).toEqual([]);
  });
  it('every answer is a five-letter capital word on the guess list, and none is blocked', () => {
    expect(ANSWERS.length).toBeGreaterThanOrEqual(380);
    for (const a of ANSWERS) {
      expect(a).toMatch(/^[A-Z]{5}$/);
      expect(GUESSES.has(a), a).toBe(true);
      expect(BLOCKED5.has(a), a).toBe(false);
    }
  });
  it('no blocked word is a guess', () => {
    for (const w of BLOCKED5) expect(GUESSES.has(w), w).toBe(false);
    expect(GUESSES.size).toBeGreaterThan(2000);
  });
  it('answers are everyday words, not plurals made only by adding S', () => {
    for (const a of ANSWERS)
      if (a.endsWith('S'))
        expect(ANSWERS.includes(a.slice(0, 4)) || !GUESSES.has(a.slice(0, 4)), a).toBe(true);
  });
  it('school pools are the built picture words', () => {
    expect(POOL3.every((w) => w.length === 3)).toBe(true);
    expect(POOL4.every((w) => w.length === 4)).toBe(true);
  });
});

describe('Word Code level 4, six letters', () => {
  it('has a plan of six free letters drawn from the six-letter answers', () => {
    expect(planFor(4)).toMatchObject({ picture: false, letters: 6, pool: ANSWERS6 });
  });
  it('has about three hundred everyday answers, all on the guess list, none repeated', () => {
    expect(ANSWERS6.length).toBeGreaterThanOrEqual(280);
    expect(new Set(ANSWERS6).size).toBe(ANSWERS6.length);
    for (const a of ANSWERS6) {
      expect(a, a).toMatch(/^[A-Z]{6}$/);
      expect(GUESSES6.has(a), a).toBe(true);
    }
    expect(GUESSES6.size).toBeGreaterThan(20000);
    for (const w of ['FUCKED', 'SHITTY', 'RAPIST']) expect(GUESSES6.has(w), w).toBe(false);
  });
  it('the reference solver reaches every six-letter answer within the bound', () => {
    expect(ANSWERS6.filter((a) => solverTries(a, ANSWERS6) > SOLVER_BOUND)).toEqual([]);
  });
});

describe('Word Code level 5, Three pictures (pre-K)', () => {
  const triples: string[][] = [];
  for (let a = 0; a < POOL3.length; a++)
    for (let b = a + 1; b < POOL3.length; b++)
      for (let c = b + 1; c < POOL3.length; c++) triples.push([POOL3[a], POOL3[b], POOL3[c]]);
  const leavesOne = (words: string[], hidden: string, w: string) =>
    words.filter((c) => consistent(c, tried(hidden, w))).length === 1;

  it('every seed draws three distinct level-1 pictures, one hidden, a small tray, and a telling wrong try', () => {
    const plan = planFor(5);
    for (let seed = 1; seed <= 300; seed++) {
      const s = schoolSet(plan, new Rng(seed));
      expect(new Set(s.words).size).toBe(3);
      s.words.forEach((w) => expect(POOL3).toContain(w));
      expect(s.words).toContain(s.hidden);
      expect(s.tray).toEqual(trayOf(s.words));
      expect(s.tray.length).toBeLessThanOrEqual(9);
      expect(candidateTries(s.words, s.hidden)).toBeLessThanOrEqual(3);
      expect(s.words.some((w) => w !== s.hidden && leavesOne(s.words, s.hidden, w))).toBe(true);
    }
  });

  it('of the 120 three-picture sets, exactly 91 are telling, and none without a shared letter', () => {
    expect(triples).toHaveLength(120);
    const telling = triples.filter((w) => tellingSet(w));
    expect(telling).toHaveLength(91);
    const sharesLetter = (w: string[]) =>
      w.some((x, i) => w.some((y, j) => i < j && x.split('').some((l) => y.includes(l))));
    telling.forEach((w) => expect(sharesLetter(w), w.join()).toBe(true));
    // Every telling set also keeps the tray and tries bounds for each hidden word.
    telling.forEach((w) => w.forEach((h) => expect(goodSet(w, h)).toBe(true)));
  });

  it('the fixed fallback, CAT, DOG and PIG with CAT hidden, is good and telling', () => {
    expect(goodSet(['CAT', 'DOG', 'PIG'], 'CAT')).toBe(true);
    expect(tellingSet(['CAT', 'DOG', 'PIG'])).toBe(true);
    expect(leavesOne(['CAT', 'DOG', 'PIG'], 'CAT', 'DOG')).toBe(true);
  });

  it('has its own plan and name, and levels 1 and 2 still draw four pictures', () => {
    expect(PLANS[5]).toMatchObject({ picture: true, letters: 3, pool: POOL3, candidates: 3, spoken: true });
    expect(planFor(5)).toBe(PLANS[5]);
    expect(describeLevel(5)).toBe(PLANS[5].name);
    expect(schoolSet(planFor(1), new Rng(7)).words).toHaveLength(4);
    expect(schoolSet(planFor(2), new Rng(7)).words).toHaveLength(4);
  });

  it('pre-K plays level 5 alone; school still starts at 1; a saved 5 lands on the easiest level elsewhere', async () => {
    const { game: mod } = await import('./index');
    const { firstLevel, landing, levelsInOrder, stepLevel } = await import('../../progress/difficulty');
    const prek = mod.levels('prek');
    expect(levelsInOrder(prek)).toEqual([5]);
    expect(stepLevel(5, 1, prek)).toBe(5);
    expect(stepLevel(5, -1, prek)).toBe(5);
    expect(firstLevel(prek, mod.entryLevels)).toBe(5);
    const school = mod.levels('school');
    expect(levelsInOrder(school)).toEqual([1, 2]);
    expect(firstLevel(school, mod.entryLevels)).toBe(1);
    expect(mod.entryLevels).toEqual([5]);
    expect(landing(5, school, mod.entryLevels)).toBe(1);
    expect(landing(5, mod.levels('grownup'), mod.entryLevels)).toBe(3);
    expect(mod.bands).toEqual(['prek', 'school', 'grownup']);
  });

  it('counts only a ruled-out letter used again as a miss; spot and check slips are free', () => {
    const little = planFor(5);
    for (let seed = 1; seed <= 200; seed++) {
      const rng = new Rng(seed);
      const s = schoolSet(little, rng);
      const history = tried(
        s.hidden,
        ...rng
          .shuffle([...s.words])
          .filter((w) => w !== s.hidden)
          .slice(0, 1),
      );
      for (const guess of s.words) {
        const all = ignoredMarks(history, guess);
        const counted = countedIgnored(little, all);
        expect(counted).toEqual(all.filter((x) => x.kind === 'absent'));
        expect(countedIgnored(planFor(1), all)).toEqual(all);
      }
    }
    // A try whose only slip is a dot spot reused counts nothing at level 5, and one at level 1.
    const spotOnly = ignoredMarks(tried('CAT', 'ACE'), 'AXX');
    expect(spotOnly.map((x) => x.kind)).toEqual(['spot']);
    expect(countedIgnored(little, spotOnly)).toEqual([]);
    expect(countedIgnored(planFor(1), spotOnly)).toHaveLength(1);
    // A crossed-out letter used again counts at level 5.
    expect(countedIgnored(little, ignoredMarks(tried('CAT', 'DOG'), 'DIG')).map((x) => x.letter)).toEqual([
      'D',
      'G',
    ]);
  });
});
