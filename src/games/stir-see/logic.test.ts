import { describe, expect, it } from 'vitest';
import { entriesOf } from '../../content/journal';
import { SCRIPT } from '../../content/voice-script';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  ALL_MATERIALS,
  cupLayout,
  cupOf,
  DISCOVERIES,
  emptyCup,
  FindRound,
  findRound,
  GuessRound,
  guessRound,
  heapSpoons,
  LEVELS,
  MATERIALS,
  outcomeOf,
  OUTCOMES,
  overlaps,
  PLANS,
  poolFor,
  sayStir,
  SortRound,
  sortRound,
  stir,
  stirPlan,
  stirRound,
  threeRound,
  countCards,
  holds,
  SOURCES,
  SPOON_CAP,
  spoonCup,
  SpoonsRound,
  spoonsIn,
  spoonsRound,
  stirInto,
  type Box,
  type Material,
  type Mode,
  type Scoops,
} from './logic';
import { VOICE } from './voice';

const rngs = Array.from({ length: 40 }, (_, i) => new Rng(i + 1));
const outcomes = (ms: Material[]) => ms.map(outcomeOf);

describe('the material table', () => {
  it('authors one outcome for each of six materials', () => {
    expect(ALL_MATERIALS).toEqual(['sugar', 'salt', 'sand', 'pebble', 'leaf', 'oil']);
    expect(outcomes(['sugar', 'salt'])).toEqual(['vanish', 'vanish']);
    expect(outcomes(['sand', 'pebble'])).toEqual(['settle', 'settle']);
    expect(outcomes(['leaf', 'oil'])).toEqual(['float', 'float']);
    for (const m of ALL_MATERIALS) expect(MATERIALS[m].word.length).toBeGreaterThan(0);
  });

  it('introduces materials by level: sugar and sand, then the leaf, then all six', () => {
    expect(poolFor(1)).toEqual(['sugar', 'sand']);
    expect(poolFor(2)).toEqual(['sugar', 'sand', 'leaf']);
    expect(poolFor(3)).toEqual(ALL_MATERIALS);
  });
});

describe('stirring', () => {
  it('a vanish leaves only its shimmer; a settle only a heap; a float only something on top', () => {
    expect(cupOf('sugar')).toEqual({ shimmer: ['sugar'], heap: [], floating: [] });
    expect(cupOf('sand')).toEqual({ shimmer: [], heap: [{ material: 'sand', spoons: 1 }], floating: [] });
    expect(cupOf('oil')).toEqual({ shimmer: [], heap: [], floating: ['oil'] });
  });

  it('a heap only grows; a shimmer and a floater stay one piece; the same material always does the same thing', () => {
    let cup = emptyCup();
    for (let i = 1; i <= 4; i++) {
      cup = stir(cup, 'sand');
      expect(heapSpoons(cup)).toBe(i);
    }
    cup = stir(stir(cup, 'sugar'), 'sugar');
    expect(cup.shimmer).toEqual(['sugar']);
    cup = stir(stir(cup, 'oil'), 'oil');
    expect(cup.floating).toEqual(['oil']);
    for (const m of ALL_MATERIALS) expect(stir(emptyCup(), m)).toEqual(cupOf(m));
  });

  it('never changes the cup it was given', () => {
    const cup = cupOf('sand');
    stir(cup, 'sand');
    expect(heapSpoons(cup)).toBe(1);
  });

  it('names what happened in a line that exists', () => {
    for (const m of ALL_MATERIALS) {
      const line = SCRIPT[sayStir(m)];
      expect(line, m).toBeDefined();
      expect(line.join(' ')).toContain(m === 'oil' ? 'oil' : m);
    }
  });
});

describe('rounds', () => {
  it('level 1 is sugar then sand', () => expect(stirRound()).toEqual(['sugar', 'sand']));

  it('level 2 is one of each outcome from its pool, the authored round sugar, sand, leaf', () => {
    expect(threeRound(new Rng(1), true)).toEqual(['sugar', 'sand', 'leaf']);
    for (const rng of rngs) {
      const r = threeRound(rng, false);
      expect(new Set(outcomes(r)).size).toBe(3);
      for (const m of r) expect(poolFor(2)).toContain(m);
    }
  });

  it('level 3 asks for each outcome once, each question solved by exactly one cup', () => {
    const authored = findRound(new Rng(1), true);
    expect(authored.map((q) => outcomeOf(q.target))).toEqual(['vanish', 'settle', 'float']);
    for (const round of [authored, ...rngs.map((r) => findRound(r, false))]) {
      expect(round).toHaveLength(3);
      expect(new Set(round.map((q) => outcomeOf(q.target))).size).toBe(3);
      for (const q of round) {
        expect(q.cups.filter((m) => m === q.target)).toHaveLength(1);
        expect(new Set(outcomes(q.cups)).size).toBe(3);
      }
    }
  });

  it('level 4 holds one of each outcome plus a repeat, never two alike in a row', () => {
    expect(guessRound(new Rng(1), true)).toEqual(['salt', 'pebble', 'leaf', 'sugar']);
    for (const rng of rngs) {
      const r = guessRound(rng, false);
      expect(r).toHaveLength(4);
      expect(new Set(r).size).toBe(4);
      expect(new Set(outcomes(r)).size).toBe(3);
      for (let i = 1; i < r.length; i++) expect(outcomeOf(r[i])).not.toBe(outcomeOf(r[i - 1]));
    }
  });

  it('level 5 shows every outcome twice', () => {
    expect(sortRound(new Rng(1), true)).toEqual(['salt', 'pebble', 'oil', 'sand', 'sugar', 'leaf']);
    for (const rng of rngs) {
      const r = sortRound(rng, false);
      for (const o of OUTCOMES) expect(outcomes(r).filter((x) => x === o)).toHaveLength(2);
      for (let i = 1; i < r.length; i++) expect(outcomeOf(r[i])).not.toBe(outcomeOf(r[i - 1]));
    }
  });
});

describe('accounting', () => {
  it('level 3: a wrong cup is one miss, again is none, two hints asked are one, a third wrong tap is a supported finish', () => {
    const round = new FindRound(findRound(new Rng(1), true));
    expect(round.tap(round.answer)).toMatchObject({ right: true, miss: false, done: true });
    expect([round.misses, round.hints, round.index]).toEqual([0, 0, 1]);
    const w = round.answer === 0 ? 1 : 0;
    const first = round.tap(w);
    expect(first).toMatchObject({ miss: true, glow: false, done: false, hint: 'stirsee.hint.settle' });
    expect(round.tap(w)).toMatchObject({ miss: false, glow: true, done: false });
    expect([round.misses, round.hints]).toEqual([1, 1]);
    round.ask();
    round.ask();
    expect(round.hints).toBe(1);
    expect(round.tap(w)).toMatchObject({ supported: true, done: true });
    expect([round.misses, round.hints, round.index]).toEqual([1, 1, 2]);
  });

  it('level 3: each hint names the outcome its question asks for', () => {
    for (const q of findRound(new Rng(3), false)) {
      const round = new FindRound([q]);
      expect(round.ask().hint).toBe(`stirsee.hint.${outcomeOf(q.target)}`);
      expect(round.ask().glow).toBe(q.cups.indexOf(q.target));
    }
  });

  it('level 4 counts nothing for any taps, and the spoon waits for a guess', () => {
    const round = new GuessRound(guessRound(new Rng(1), true));
    expect(round.test()).toBeNull();
    round.choose('float');
    round.choose('vanish');
    expect(round.test()).toMatchObject({ material: 'salt', match: true, line: 'stirsee.match' });
    round.choose('vanish');
    expect(round.test()).toMatchObject({ material: 'pebble', match: false, line: 'stirsee.surprise' });
    round.choose('float');
    round.test();
    round.choose('settle');
    round.test();
    expect(round.finished).toBe(true);
    expect([round.misses, round.hints]).toEqual([0, 0]);
    expect(round.record.map((r) => r.result)).toEqual(['vanish', 'settle', 'float', 'vanish']);
  });

  it('level 5: looking is free, a wrong tray is a miss, a glow from the second, the pet files on the third', () => {
    const round = new SortRound(sortRound(new Rng(1), true));
    round.look();
    round.look();
    expect([round.misses, round.hints]).toEqual([0, 0]);
    expect(round.file('vanish')).toMatchObject({ done: true, miss: false, looked: false });
    // The pebble, filed before looking: the cup settles first, then the wrong tray is judged.
    expect(round.file('float')).toMatchObject({
      done: false,
      miss: true,
      looked: true,
      glow: false,
      hint: 'stirsee.hint.settle',
    });
    expect(round.file('vanish')).toMatchObject({ done: false, miss: true, glow: true });
    round.ask();
    expect(round.file('float')).toMatchObject({ done: true, supported: true, tray: 'settle' });
    expect([round.misses, round.hints, round.index]).toEqual([3, 1, 2]);
    expect([...round.seen]).toEqual(['vanish', 'settle']);
  });
});

describe('level 6: how many spoons?', () => {
  const SIZES: Scoops[] = [2, 3];

  it('holds one salt spoon a scoop, recomputed from the sourced table with a clear margin each side', () => {
    expect(holds('salt', 2)).toBe(2);
    expect(holds('salt', 3)).toBe(3);
    expect(holds('sugar', 2)).toBeNull();
    for (const scoops of SIZES) {
      const water = scoops * SOURCES.scoop;
      const limit = (SOURCES.saltPer100 * water) / 100;
      const n = holds('salt', scoops)!;
      expect((n * SOURCES.saltSpoon) / limit, `${scoops} vanish`).toBeLessThanOrEqual(0.9);
      expect(((n + 1) * SOURCES.saltSpoon) / limit, `${scoops} stays`).toBeGreaterThanOrEqual(1.05);
    }
    // Sugar: ten spoons in the smallest cup stay well under its limit.
    const sugarLimit = (SOURCES.sugarPer100 * 2 * SOURCES.scoop) / 100;
    expect((SPOON_CAP * SOURCES.sugarSpoon) / sugarLimit).toBeLessThanOrEqual(0.6);
  });

  it('salt vanishes up to what the water holds, then one heap of salt grows; the shimmer stays', () => {
    for (const scoops of SIZES) {
      let cup = spoonCup(scoops);
      for (let i = 1; i <= SPOON_CAP; i++) {
        cup = stirInto(cup, 'salt');
        expect(cup.shimmer).toEqual(['salt']);
        expect(cup.dissolved!.salt).toBe(Math.min(i, scoops));
        expect(heapSpoons(cup)).toBe(Math.max(0, i - scoops));
        expect(cup.heap.every((h) => h.material === 'salt')).toBe(true);
        expect(spoonsIn(cup, 'salt')).toBe(i);
      }
    }
  });

  it('ten sugar spoons all vanish in either cup', () => {
    for (const scoops of SIZES) {
      let cup = spoonCup(scoops);
      for (let i = 0; i < SPOON_CAP; i++) cup = stirInto(cup, 'sugar');
      expect([heapSpoons(cup), cup.dissolved!.sugar]).toEqual([0, SPOON_CAP]);
    }
  });

  it('leaves levels 1–5 cups as they were', () => {
    expect(emptyCup()).toEqual({ shimmer: [], heap: [], floating: [] });
    for (const m of ALL_MATERIALS)
      expect(Object.keys(cupOf(m)).sort()).toEqual(['floating', 'heap', 'shimmer']);
  });

  it('starts with an authored 3-scoop pair, salt first; seeds use both sizes and both orders', () => {
    expect(spoonsRound(new Rng(1), true)).toEqual({ scoops: 3, first: 'salt' });
    const plans = rngs.map((r) => spoonsRound(r, false));
    expect(new Set(plans.map((p) => p.scoops))).toEqual(new Set([2, 3]));
    expect(new Set(plans.map((p) => p.first))).toEqual(new Set(['salt', 'sugar']));
  });

  it('shows the answer once among three neighbouring cards within 1..4', () => {
    for (const rng of rngs)
      for (const n of [2, 3]) {
        const cards = countCards(n, rng);
        expect(cards.filter((c) => c === n)).toHaveLength(1);
        expect([...cards].sort()).toEqual(n === 2 ? [1, 2, 3] : [2, 3, 4]);
      }
  });

  /** Plays a round's spoons in order, recording when the guess and the comparison become possible. */
  const play = (round: SpoonsRound, guess: 'fewer' | 'same' | 'more') => {
    const log: string[] = [];
    const first = round.plan.first;
    for (let i = 0; i < 12 && round.phase === 'first'; i++) {
      expect(round.stir(round.second).stirred).toBe(false);
      const t = round.stir(first);
      if (t.guessNow) log.push('guess');
      expect(round.guessLine).toBeNull();
    }
    expect(round.stir(round.second).stirred, 'the second spoon waits for the guess').toBe(false);
    round.choose(guess);
    for (let i = 0; i < 12 && round.phase === 'second'; i++) {
      expect(round.guessLine).toBeNull();
      if (round.stir(round.second).bothDone) log.push('both');
    }
    return log;
  };

  it('asks the guess between the powders, and answers it only once both cups are done, in either order', () => {
    for (const first of ['salt', 'sugar'] as const)
      for (const scoops of SIZES) {
        const round = new SpoonsRound({ scoops, first }, new Rng(2));
        expect(play(round, 'more')).toEqual(['guess', 'both']);
        expect(round.phase).toBe('count');
        expect(round.doneWith('salt') && round.doneWith('sugar')).toBe(true);
        expect(round.guessLine).toBe(first === 'salt' ? 'stirsee.match' : 'stirsee.surprise');
        expect(heapSpoons(round.cups.salt)).toBe(1);
        expect(spoonsIn(round.cups.sugar, 'sugar')).toBe(SPOON_CAP);
        expect(round.sawHeap).toBe(true);
      }
  });

  it('counts nothing for spoons and the guess; a wrong card once each, a glow from the second, help on the third', () => {
    const round = new SpoonsRound({ scoops: 3, first: 'salt' }, new Rng(4));
    round.ask();
    play(round, 'same');
    for (let i = 0; i < 5; i++) round.stir('salt');
    expect([round.misses, round.hints]).toEqual([0, 0]);
    const right = round.cards.indexOf(3);
    const w = right === 0 ? 1 : 0;
    expect(round.pick(w)).toMatchObject({
      miss: true,
      glow: false,
      done: false,
      hint: 'stirsee.spoons.hint',
    });
    expect(round.pick(w)).toMatchObject({ miss: false, glow: true, done: false });
    round.ask();
    round.ask();
    expect([round.misses, round.hints]).toEqual([1, 1]);
    expect(round.pick(w)).toMatchObject({ supported: true, done: true });
    expect([round.misses, round.hints, round.phase]).toEqual([1, 1, 'done']);
    const clean = new SpoonsRound({ scoops: 2, first: 'sugar' }, new Rng(5));
    play(clean, 'fewer');
    expect(clean.ask().glow).toBe(clean.cards.indexOf(2));
    expect(clean.pick(clean.cards.indexOf(2))).toMatchObject({ right: true, done: true });
    expect([clean.misses, clean.hints]).toEqual([0, 1]);
  });
});

describe('levels', () => {
  it('defines six plans and bands that match the definition', () => {
    expect(PLANS.map((p) => p.mode)).toEqual(['stir', 'three', 'find', 'guess', 'sort', 'spoons']);
    expect(rangeFor(LEVELS, 'toddler')).toMatchObject({ min: 1, max: 2 });
    expect(rangeFor(LEVELS, 'preschool')).toMatchObject({ min: 1, max: 4 });
    expect(rangeFor(LEVELS, 'prek')).toMatchObject({ min: 3, max: 4 });
    expect(rangeFor(LEVELS, 'school')).toMatchObject({ min: 4, max: 6 });
    expect(stirPlan(9).mode).toBe('spoons');
  });
});

describe('speech', () => {
  it('never says the words kept for later levels', () => {
    const banned = [
      'react',
      'reaction',
      'chemical',
      'melt',
      'taste',
      'eat',
      'drink',
      'sweet',
      'fizz',
      'dissolve',
    ];
    const lines = [
      ...Object.entries(VOICE)
        .filter(([id]) => !id.startsWith('stirsee.spoons.'))
        .flatMap(([, l]) => l),
      ...entriesOf('stir-see').flatMap((e) => SCRIPT[e.line]),
    ]
      .join(' ')
      .toLowerCase();
    for (const w of banned) expect(lines, w).not.toMatch(new RegExp(`\\b${w}`));
  });

  it('level 6 may say "dissolves" but none of its other kept words', () => {
    const banned = [
      'taste',
      'eat',
      'drink',
      'sweet',
      'melt',
      'react',
      'reaction',
      'chemical',
      'fizz',
      'saturated',
      'gram',
      'forever',
    ];
    const lines = Object.entries(VOICE)
      .filter(([id]) => id.startsWith('stirsee.spoons.'))
      .flatMap(([, l]) => l)
      .join(' ')
      .toLowerCase();
    expect(lines).toContain('dissolves');
    for (const w of banned) expect(lines, w).not.toMatch(new RegExp(`\\b${w}`));
  });

  it('files one journal entry per discovery, each with a spoken line', () => {
    expect(entriesOf('stir-see').map((e) => e.key)).toEqual(DISCOVERIES);
    for (const e of entriesOf('stir-see')) expect(SCRIPT[e.line]?.length).toBeGreaterThan(0);
  });
});

const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};
const ipadUpright = computeView(768, 1024);
const MODES: Mode[] = ['stir', 'three', 'find', 'guess', 'sort', 'spoons'];
/** Level 6 shows its spoons or its cards in one row, never both, so each is checked as its own screen. */
const SCREENS: [Mode, 'spoons' | 'cards' | null][] = [
  ...MODES.filter((m) => m !== 'spoons').map((m): [Mode, null] => [m, null]),
  ['spoons', 'spoons'],
  ['spoons', 'cards'],
];
const targetsOf = (view: { w: number; h: number }, mode: Mode, row: 'spoons' | 'cards' | null = null) => {
  const L = cupLayout(view, mode);
  const boxes: [string, Box][] = [
    ...L.cups.map((b, i): [string, Box] => [`cup ${i}`, b]),
    ...(L.spoon ? [['spoon', L.spoon] as [string, Box]] : []),
    ...(row !== 'spoons' ? L.choices.map((b, i): [string, Box] => [`choice ${i}`, b]) : []),
    ...(row !== 'cards' ? L.spoons.map((b, i): [string, Box] => [`spoons ${i}`, b]) : []),
    ...(L.card ? [['card', L.card] as [string, Box]] : []),
    // The ten-frames are not targets, but nothing may cover them.
    ...L.frames.map((b, i): [string, Box] => [`frame ${i}`, b]),
  ];
  return boxes;
};

describe('cupLayout', () => {
  it('keeps every target big, apart and clear of Home and the guide upright', () => {
    for (const [name, view] of Object.entries({
      ...UPRIGHT_VIEWS,
      short: computeView(375, 601, NO_INSETS, true),
    }))
      for (const [mode, row] of SCREENS) {
        const targets: Target[] = targetsOf(view, mode, row).map(([what, b]) => ({
          what,
          x: b.x + b.w / 2,
          y: b.y + b.h / 2,
          w: b.w - 1e-7,
          h: b.h - 1e-7,
        }));
        expect(uprightProblems(view, targets, 84), `${name} ${mode} ${row}`).toEqual([]);
        for (const t of targets)
          if (!t.what.startsWith('frame'))
            expect(Math.min(t.w, t.h), `${name} ${mode} ${t.what}`).toBeGreaterThanOrEqual(120 - 1e-6);
      }
  });

  it('sideways and on an upright iPad: inside the view, apart, clear of the corners and the pet', () => {
    for (const [name, view] of Object.entries({ ...sideways, ipadUpright }))
      for (const [mode, row] of SCREENS) {
        const boxes = targetsOf(view, mode, row);
        const keepOut: Box[] = [
          { x: 0, y: 0, w: 120, h: 210 },
          { x: view.w - 120, y: 0, w: 120, h: 120 },
          { x: 0, y: view.h - 230, w: 230, h: 230 },
        ];
        for (const [what, b] of boxes) {
          if (!what.startsWith('frame'))
            expect(Math.min(b.w, b.h), `${name} ${mode} ${what}`).toBeGreaterThanOrEqual(120);
          expect(
            b.x >= 0 && b.y >= 0 && b.x + b.w <= view.w && b.y + b.h <= view.h,
            `${name} ${mode} ${what}`,
          ).toBe(true);
          for (const k of keepOut) expect(overlaps(b, k), `${name} ${mode} ${what} corner`).toBe(false);
        }
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++)
            expect(overlaps(boxes[i][1], boxes[j][1]), `${name} ${mode} ${boxes[i][0]}/${boxes[j][0]}`).toBe(
              false,
            );
      }
  });

  it('gives a single cup at least 220 units and level 3 and 6 cups at least 150', () => {
    for (const view of [...Object.values(sideways), ...Object.values(UPRIGHT_VIEWS)])
      for (const mode of MODES) {
        const L = cupLayout(view, mode);
        for (const c of L.cups)
          expect(c.w).toBeGreaterThanOrEqual(mode === 'find' || mode === 'spoons' ? 150 : 220);
      }
  });
});
