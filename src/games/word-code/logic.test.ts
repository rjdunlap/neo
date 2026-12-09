import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { landing, levelsInOrder, nextLevel, rangeFor } from '../../progress/difficulty';
import { game } from './index';
import {
  absentLetters,
  bestMarks,
  candidateTries,
  consistent,
  countedIgnored,
  describeLevel,
  ENTRY_LEVELS,
  LITTLE_FALLBACK,
  goodSet,
  hintFor,
  ignoredMarks,
  LEVELS,
  planFor,
  PLANS,
  schoolSet,
  score,
  solverTries,
  tellingSet,
  tellingTry,
  SOLVER_BOUND,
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

describe('level 5, three pictures', () => {
  const seeds = Array.from({ length: 150 }, (_, i) => i * 7 + 1);

  it('draws three distinct pool words, a small tray, and a telling wrong try for the hidden word', () => {
    for (const seed of seeds) {
      const set = schoolSet(planFor(5), new Rng(seed));
      expect(set.words).toHaveLength(3);
      expect(new Set(set.words).size).toBe(3);
      for (const w of set.words) expect(POOL3).toContain(w);
      expect(set.words).toContain(set.hidden);
      expect(set.tray.length).toBeLessThanOrEqual(9);
      expect(candidateTries(set.words, set.hidden)).toBeLessThanOrEqual(3);
      expect(set.words.some((w) => w !== set.hidden && tellingTry(set.words, set.hidden, w))).toBe(true);
    }
  });

  it('is deterministic for a seed', () => {
    for (const seed of seeds.slice(0, 20))
      expect(schoolSet(planFor(5), new Rng(seed))).toEqual(schoolSet(planFor(5), new Rng(seed)));
  });

  it('tellingSet over all three-word sets of POOL3 keeps only sets sharing a letter, and the fallback passes', () => {
    let total = 0;
    let passing = 0;
    const n = POOL3.length;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let c = b + 1; c < n; c++) {
          const words = [POOL3[a], POOL3[b], POOL3[c]];
          total++;
          const ok = tellingSet(words);
          if (ok) passing++;
          const shared = trayOf(words).length < 9;
          if (!shared) expect(ok).toBe(false);
        }
    expect(total).toBe(120);
    expect(passing).toBe(91);
    expect(tellingSet([...LITTLE_FALLBACK.words])).toBe(true);
    expect(LITTLE_FALLBACK.words).toContain(LITTLE_FALLBACK.hidden);
  });

  it('has its own plan and description; levels 1 and 2 still draw four', () => {
    expect(planFor(5)).toBe(PLANS[5]);
    expect(describeLevel(5)).toBe(PLANS[5].name);
    expect(describeLevel(5)).not.toBe(describeLevel(1));
    for (const level of [1, 2])
      for (const seed of seeds.slice(0, 40))
        expect(schoolSet(planFor(level), new Rng(seed)).words).toHaveLength(4);
  });

  it('band table: pre-K plays 5 only, school and grown-up land a saved 5 on their easiest level', () => {
    const prek = game.levels('prek');
    expect(levelsInOrder(prek)).toEqual([5]);
    expect(nextLevel(5, [], prek)).toBe(5);
    const smooth = { level: 5, misses: 0, hints: 0, seconds: 30, at: 0 };
    const rough = { ...smooth, misses: 9 };
    expect(nextLevel(5, [smooth, smooth], prek)).toBe(5);
    expect(nextLevel(5, [rough, rough], prek)).toBe(5);
    const school = game.levels('school');
    expect(levelsInOrder(school)[0]).toBe(1);
    expect(levelsInOrder(school)).not.toContain(5);
    expect(game.entryLevels).toEqual(ENTRY_LEVELS);
    expect(landing(5, school, game.entryLevels)).toBe(1);
    expect(landing(5, game.levels('grownup'), game.entryLevels)).toBe(
      levelsInOrder(game.levels('grownup'))[0],
    );
    expect(landing(5, prek, game.entryLevels)).toBe(5);
  });

  it('counts only absent marks as a miss at level 5, and every kind elsewhere', () => {
    const plan = planFor(5);
    for (const seed of seeds) {
      const rng = new Rng(seed);
      const set = schoolSet(plan, rng);
      const history: Try[] = [];
      for (let k = 0; k < 3; k++) {
        const guess = rng.pick(set.words);
        const ignored = ignoredMarks(history, guess);
        const counted = countedIgnored(plan, ignored);
        expect(counted).toEqual(ignored.filter((i) => i.kind === 'absent'));
        expect(countedIgnored(planFor(1), ignored)).toEqual(ignored);
        if (ignored.every((i) => i.kind !== 'absent')) expect(counted).toEqual([]);
        history.push({ word: guess, marks: score(set.hidden, guess) });
      }
    }
    expect(
      countedIgnored(plan, [
        { letter: 'A', kind: 'spot' },
        { letter: 'B', kind: 'check' },
      ]),
    ).toEqual([]);
  });

  it('typing the hidden word from the tray finishes the round with every mark green', () => {
    for (const seed of seeds) {
      const set = schoolSet(planFor(5), new Rng(seed));
      for (const l of set.hidden) expect(set.tray).toContain(l);
      expect(score(set.hidden, set.hidden)).toEqual([G, G, G]);
      expect(ignoredMarks([], set.hidden)).toEqual([]);
    }
  });
});
