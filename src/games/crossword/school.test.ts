import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { BLOCKED } from '../../learning/words/blocked';
import { levelsInOrder, rangeFor, stepLevel } from '../../progress/difficulty';
import { UPRIGHT_VIEWS, square, uprightProblems, type Target } from '../upright-check';
import { MINIS, SCHOOL_MINIS } from './clues';
import {
  LEVELS,
  applyHelp,
  bankFor,
  crossings,
  decoysFor,
  firstOpen,
  helpFor,
  judge,
  planFor,
  problems,
  solved,
  squaresOf,
  wordRight,
  wordsAt,
  type Fills,
} from './logic';
import {
  GRID,
  PITCH,
  SQ,
  acrossFirst,
  clueName,
  makeSchool,
  schoolLayout,
  schoolPuzzle,
  tapWord,
} from './school';

const plan = planFor(7);
const reads = (s: string) => [s.toUpperCase(), s.toUpperCase().split('').reverse().join('')];

describe('Crossword level 7 grids', () => {
  it('has six grids, none a level-6 mini', () => {
    expect(SCHOOL_MINIS).toHaveLength(6);
    const grown = new Set(MINIS.map((m) => m.rows.join('/')));
    for (const m of SCHOOL_MINIS) expect(grown.has(m.rows.join('/'))).toBe(false);
  });

  it.each(SCHOOL_MINIS.map((m) => [m.id, m] as const))('%s is a fully checked, symmetric 5 by 5', (_, m) => {
    const p = schoolPuzzle(m);
    expect(m.rows).toHaveLength(5);
    for (const r of m.rows) expect(r).toHaveLength(5);
    // Blocks match when the grid turns half round.
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) expect(m.rows[r][c] === '#').toBe(m.rows[4 - r][4 - c] === '#');
    expect(p.words).toHaveLength(10);
    expect(problems(p.words, { clueSquares: false })).toEqual([]);
    for (const w of p.words) expect(w.word.length).toBeGreaterThanOrEqual(3);
    // Every letter square is in an across and a down word.
    for (const k of p.blanks)
      expect(acrossFirst(p.words, k).map((i) => p.words[i].dir)).toEqual(['across', 'down']);
    expect(new Set(p.words.map((w) => w.word)).size).toBe(10);
    expect(Object.keys(m.clues).sort()).toEqual(p.words.map((w) => w.word).sort());
    for (const w of p.words) expect(reads(w.word).some((x) => BLOCKED.includes(x))).toBe(false);
    // Every square starts blank.
    expect(p.blanks).toHaveLength(new Set(p.words.flatMap((w) => squaresOf(w).map((s) => s.key))).size);
  });

  it.each(SCHOOL_MINIS.map((m) => [m.id, m] as const))(
    "%s's clues are short and never name an answer of the grid",
    (_, m) => {
      const answers = Object.keys(m.clues);
      for (const clue of Object.values(m.clues)) {
        expect(clue.length).toBeLessThanOrEqual(40);
        const words = clue.toLowerCase().match(/[a-z]+/g) ?? [];
        for (const a of answers) expect(words).not.toContain(a);
      }
    },
  );

  it('picks a grid with the seeded RNG and clues every word', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 60; s++) {
      const p = makeSchool(new Rng(s));
      expect(p.clues).toHaveLength(p.words.length);
      for (const c of p.clues!) expect(c).toBeTruthy();
      seen.add(p.words[0].word);
    }
    expect(seen.size).toBe(6);
  });

  it('names words by their standard numbers', () => {
    const p = schoolPuzzle(SCHOOL_MINIS[0]); // ##ape / #clay / close / aunt# / bee##
    expect(p.words.map((_, i) => clueName(p.words, i))).toContain('1 Across');
    expect(
      clueName(
        p.words,
        p.words.findIndex((w) => w.word === 'close'),
      ),
    ).toBe('5 Across');
    expect(
      clueName(
        p.words,
        p.words.findIndex((w) => w.word === 'alone'),
      ),
    ).toBe('1 Down');
  });
});

describe('Crossword level 7 play', () => {
  const grids = SCHOOL_MINIS.map((m) => schoolPuzzle(m));

  it('a first tap picks the across word, a second tap on the same square the down word', () => {
    for (const p of grids)
      for (const k of p.blanks) {
        const [a, d] = acrossFirst(p.words, k);
        const first = tapWord(p.words, d, k, null);
        expect(first).toBe(a);
        expect(tapWord(p.words, first, k, k)).toBe(d);
        expect(tapWord(p.words, d, k, k)).toBe(a);
      }
  });

  it('the bank holds the missing letters plus decoys, at most six tiles, and no decoy completes a word', () => {
    for (let s = 1; s <= 40; s++) {
      const rng = new Rng(s);
      const p = grids[s % grids.length];
      p.words.forEach((w, i) => {
        const decoys = decoysFor(plan, p, i, rng);
        expect(decoys).toHaveLength(2);
        const bank = bankFor(p, new Map(), i, decoys, plan.bank);
        expect(bank.length).toBeLessThanOrEqual(6);
        // One decoy while all five letters are missing, two once a crossing has filled one.
        expect(bank.length - w.word.length).toBe(w.word.length === 5 ? 1 : 2);
        for (const s of squaresOf(w)) expect(bank).toContain(s.letter);
        const one = new Map([[squaresOf(w)[0].key, w.word[0]]]);
        expect(bankFor(p, one, i, decoys, plan.bank).length - (w.word.length - 1)).toBe(2);
        for (const d of decoys) {
          expect(w.word).not.toContain(d);
          for (const sq of squaresOf(w)) {
            for (const j of wordsAt(p.words, sq.key)) {
              const spelled = squaresOf(p.words[j])
                .map((t) => (t.key === sq.key ? d : t.letter))
                .join('');
              expect(p.words.map((x) => x.word)).not.toContain(spelled);
            }
          }
        }
      });
    }
  });

  it('judges a crossing once, and a wrong full word is one miss', () => {
    const p = grids[0];
    const fills = new Map<string, string>();
    const close = p.words.findIndex((w) => w.word === 'close');
    // Fill close with one wrong letter at a crossing that also completes nothing else.
    for (const s of squaresOf(p.words[close])) fills.set(s.key, s.letter);
    const last = squaresOf(p.words[close])[4];
    fills.set(last.key, 'z');
    const j = judge(p, fills, last.key);
    expect(j.wrong).toEqual([close]);
    expect(j.right).toEqual([]);
    // Right again, the square finishes close; eye is not full yet, so only close is judged.
    fills.set(last.key, 'e');
    expect(judge(p, fills, last.key).right).toEqual([close]);
  });

  it("Help's letter is right, prefers a crossing, and repeated Help finishes every grid", () => {
    for (const p of grids) {
      let fills: Fills = new Map();
      const across = new Set(crossings(p.words));
      let helps = 0;
      while (!solved(p, fills) && helps < 100) {
        const i = Math.max(0, firstOpen(p, fills));
        const h = helpFor(p, fills, i)!;
        expect(squaresOf(p.words[i]).find((s) => s.key === h.key)!.letter).toBe(h.letter);
        expect(across.has(h.key)).toBe(true);
        fills = applyHelp(fills, h);
        helps++;
      }
      expect(solved(p, fills)).toBe(true);
      expect(p.words.every((_, i) => wordRight(p, fills, i))).toBe(true);
    }
  });
});

describe('Crossword level 7 on the ladder', () => {
  const school = rangeFor(LEVELS, 'school');

  it('is the top of school, past the grown-ups’ levels', () => {
    expect(levelsInOrder(school)).toEqual([2, 3, 4, 7]);
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 5, max: 6 });
    expect(stepLevel(4, 1, school)).toBe(7);
    expect(stepLevel(7, -1, school)).toBe(4);
    expect(stepLevel(7, 1, school)).toBe(7);
  });

  it('a saved school level 5 or 6 lands on a listed level', () => {
    for (const l of [5, 6]) expect(levelsInOrder(school)).toContain(stepLevel(l, 0, school));
  });

  it('plays in the children’s scene', () => {
    expect(plan.grown).toBeUndefined();
    expect(plan.school).toBe(true);
    expect(plan.name).toBe('Read the clue');
  });
});

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  minimum: computeView(768, 1024, NO_INSETS, true),
};

function targets(l: ReturnType<typeof schoolLayout>): Target[] {
  const out: Target[] = [];
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 5; c++)
      out.push(
        square(
          `square ${r},${c}`,
          { x: l.grid.x + c * PITCH + SQ / 2, y: l.grid.y + r * PITCH + SQ / 2 },
          SQ,
        ),
      );
  out.push(square('speaker', l.speaker, 100));
  out.push({ what: 'Help', ...l.help, w: 120, h: 100 });
  l.bank.forEach((b, i) => out.push(square(`tile ${i}`, b, 100)));
  return out;
}

describe.each(Object.entries(views))('Crossword level 7 upright on %s', (_, view) => {
  it('fits the bar, a full-size grid, Help and a six-tile bank', () => {
    const l = schoolLayout(view);
    expect(uprightProblems(view, targets(l))).toEqual([]);
    expect(l.bar.x).toBeGreaterThan(115);
    expect(l.bar.x + l.bar.w).toBeLessThanOrEqual(view.w);
    expect(l.grid.y).toBeGreaterThan(l.bar.y + l.bar.h);
    expect(l.bank[0].y - 50).toBeGreaterThan(l.grid.y + GRID);
    expect(l.text.x + l.text.w).toBeLessThan(l.speaker.x - 50);
    // The bank and Help stay clear of the hear-again button and the guide in the lower left.
    for (const t of [...l.bank, l.help]) expect(t.x - 50).toBeGreaterThanOrEqual(150);
  });
});

describe('Crossword level 7 sideways', () => {
  it.each([
    [1024, 768],
    [1366, 768],
    [1024, 900],
  ])('fits at %i by %i, clear of the pet corner', (w, h) => {
    const view = { w, h };
    const l = schoolLayout(view);
    const ts = targets(l);
    const box = (t: Target) => ({
      x0: t.x - t.w / 2,
      y0: t.y - t.h / 2,
      x1: t.x + t.w / 2,
      y1: t.y + t.h / 2,
    });
    ts.forEach((t, i) => {
      const b = box(t);
      expect(b.x0).toBeGreaterThanOrEqual(0);
      expect(b.x1).toBeLessThanOrEqual(w);
      expect(b.y1).toBeLessThanOrEqual(h);
      // Home and "?" (top left) and the pet (bottom left).
      expect(b.x0 < 160 && (b.y0 < 210 || b.y1 > h - 220)).toBe(false);
      for (const u of ts.slice(i + 1)) {
        const c = box(u);
        expect(b.x0 < c.x1 && c.x0 < b.x1 && b.y0 < c.y1 && c.y0 < b.y1, `${t.what} / ${u.what}`).toBe(false);
      }
    });
    expect(l.text.x + l.text.w).toBeLessThanOrEqual(w);
    expect(l.bar.y + l.bar.h).toBeLessThan(l.speaker.y - 50);
  });
});
