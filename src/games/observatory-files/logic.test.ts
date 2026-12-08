import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ALL_CLOUD_SETTINGS,
  ALL_SETTINGS,
  CASES,
  CLOUD_LETTERS,
  CLUSTER_LETTERS,
  CLOUD_STARS,
  CaseRound,
  GONE,
  LEVELS,
  MASSES,
  PATTERNS,
  SEEDED_LETTERS,
  WORKED_LETTERS,
  STAGES,
  angleOf,
  asDrawn,
  answerFor,
  caseFor,
  cloudShows,
  cloudState,
  clusterState,
  coverOf,
  describeLevel,
  fits,
  helps,
  lookOf,
  sameSetting,
  seededBank,
  seededCase,
  seededCloudBank,
  seededCloudCase,
  seededClusterBank,
  seededClusterCase,
  seededWorkedBank,
  seededWorkedCase,
  type CloudFact,
  type Fact,
  type Pattern,
  type Setting,
  type StarFact,
} from './logic';

/**
 * The definition's table of every setting, letter by letter: a number is the angle the pattern shows at, `t` behind
 * the tree, `h` under the hill (docs/definitions/observatory-files.md#the-model-logicts).
 */
const TABLE: Record<'dock' | 'hilltop', string[]> = {
  dock: [
    'Z0 Rh Lh',
    'Z45 Rh L270',
    'Zt Rh L315',
    'Zh R270 L0',
    'Zh R315 L45',
    'Zh R0 Lt',
    'Z270 R45 Lh',
    'Z315 Rt Lh',
  ],
  hilltop: [
    'Z0 R135 L225',
    'Z45 Rh L270',
    'Z90 R225 L315',
    'Z135 R270 L0',
    'Zh R315 L45',
    'Z225 R0 L90',
    'Z270 R45 L135',
    'Z315 R90 Lh',
  ],
};
const LETTER: Record<string, Pattern> = { Z: 'zigzag', R: 'ring', L: 'ladder' };

const key = (s: Setting) => `${s.h}/${s.view}`;
const survivorsOf = (records: readonly (readonly Parameters<typeof fits>[0][number][])[]) =>
  ALL_SETTINGS.filter((s) => records.every((r) => fits(r, s))).map(key);

describe('Observatory Files model', () => {
  it('shows, hides behind the tree or under the hill exactly as the definition’s table says, at all sixteen settings', () => {
    for (const view of ['dock', 'hilltop'] as const)
      TABLE[view].forEach((row, h) => {
        for (const token of row.split(' ')) {
          const p = LETTER[token[0]];
          const rest = token.slice(1);
          const s = { h, view };
          if (rest === 't') expect(coverOf(p, s), `${token} at ${h} ${view}`).toBe('tree');
          else if (rest === 'h') expect(coverOf(p, s), `${token} at ${h} ${view}`).toBe('hill');
          else {
            expect(coverOf(p, s), `${token} at ${h} ${view}`).toBeNull();
            expect(angleOf(p, h)).toBe(Number(rest));
          }
        }
      });
    expect(ALL_SETTINGS).toHaveLength(16);
    expect(PATTERNS).toHaveLength(3);
  });

  it('school plays the worked case only; grown-ups all nine, the new worked case second, each with a description', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 1 });
    expect(LEVELS.grownup).toEqual({ min: 1, max: 9, order: [1, 7, 2, 3, 4, 5, 6, 8, 9] });
    expect(describeLevel(1)).toMatch(/worked case/);
    expect(describeLevel(2)).toMatch(/open case/);
    expect(describeLevel(3)).toMatch(/season file/);
    expect(describeLevel(4)).toMatch(/cluster file/);
    expect(describeLevel(5)).toMatch(/two-view file/);
    expect(describeLevel(6)).toMatch(/new file/);
    expect(describeLevel(7)).toMatch(/new worked case/);
    expect(describeLevel(8)).toMatch(/new cluster file/);
    expect(describeLevel(9)).toMatch(/new two-view file/);
    expect(describeLevel(12)).toBe(describeLevel(9));
    expect(caseFor(6).level).toBe(6);
    expect(caseFor(6).letters).toEqual(SEEDED_LETTERS);
    expect(caseFor(7).level).toBe(7);
    expect(caseFor(8).letters).toEqual(CLUSTER_LETTERS);
    expect(caseFor(9).letters).toEqual(CLOUD_LETTERS);
    expect(caseFor(12).level).toBe(9);
    expect(caseFor(0).level).toBe(1);
  });
});

describe('Level 1, The worked case', () => {
  const c = CASES[1];
  it('record 1 leaves A and B (and three of sixteen); record 2 leaves A alone, among all sixteen too', () => {
    const [r1, r2] = c.records;
    expect(c.candidates.map((s) => fits(r1, s))).toEqual([true, true, false]);
    expect(survivorsOf([r1])).toEqual(['3/dock', '4/dock', '4/hilltop']);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s))).toEqual([true, false, false]);
    expect(survivorsOf([r1, r2])).toEqual(['3/dock']);
    expect(c.answer).toBe(0);
  });

  it('C claimed first is one miss against record 1; A is only "might" while record 2 is face down', () => {
    const r = new CaseRound(1);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 0, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'might' });
    expect(r.claim(1)).toEqual({ kind: 'might' });
    expect(r.misses).toBe(1);
    expect(r.cantTell()).toEqual({ kind: 'right', opened: true });
    expect(r.open).toHaveLength(2);
    expect(r.claim(1)).toEqual({ kind: 'wrong', record: 1, opened: false });
    expect(r.cantTell()).toEqual({ kind: 'wrong', opened: false });
    expect(r.glowing).toBe(true);
    expect(r.hints).toBe(1);
    expect(r.claim(0)).toEqual({ kind: 'right' });
    expect(r.finished).toBe(true);
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 3, hints: 1 });
  });

  it('two misses while record 2 is face down open it, as Can’t tell would, and count the case’s one hint', () => {
    const r = new CaseRound(1);
    r.claim(2);
    const second = r.claim(2);
    expect(second).toEqual({ kind: 'wrong', record: 0, opened: true });
    expect(r.open).toHaveLength(2);
    expect(r.hints).toBe(1);
    expect(r.glowing).toBe(false);
    // A later glow on the deciding step adds no second hint.
    r.claim(1);
    r.claim(2);
    expect(r.glowing).toBe(true);
    expect(r.hints).toBe(1);
    expect(r.hintAction()).toEqual({ kind: 'claim', i: 0 });
  });
});

describe('Level 1 after Show a hint', () => {
  it('two misses still open record 2, and the hint already counted stays the only one', () => {
    const r = new CaseRound(1);
    expect(r.askHint()).toBe(true);
    r.claim(2);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 0, opened: true });
    expect(r.open).toHaveLength(2);
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 2, hints: 1 });
  });
});

describe('Level 2, The open case', () => {
  const c = CASES[2];
  it('both records leave D and E (four of sixteen), so Can’t tell is right', () => {
    const [r1, r2] = c.records;
    expect(c.candidates.map((s) => fits(r1, s))).toEqual([true, true, true]);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s))).toEqual([true, true, false]);
    expect(survivorsOf([r1, r2])).toEqual(['0/dock', '1/dock', '1/hilltop', '7/dock']);
  });

  it('the Ladder and Ring-behind-the-tree questions each decide E; the Zigzag question helps nobody', () => {
    const fitting = [c.candidates[0], c.candidates[1]];
    expect(c.questions.map((q) => helps(q, fitting))).toEqual([true, true, false]);
    for (const q of c.questions.slice(0, 2)) {
      const answer = answerFor(c, q);
      expect(c.candidates.map((s) => c.records.every((r) => fits(r, s)) && fits(answer, s))).toEqual([
        false,
        true,
        false,
      ]);
    }
    expect(answerFor(c, c.questions[0])).toEqual([{ p: 'ladder', show: false, cover: 'hill' }]);
    expect(answerFor(c, c.questions[1])).toEqual([{ p: 'ring', show: false, cover: 'tree' }]);
  });

  it('F is one miss, D and E are free, the unhelpful question is free, and E finishes', () => {
    const r = new CaseRound(2);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 1, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'might' });
    expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
    expect(r.stage).toBe('ask');
    expect(r.claim(1)).toEqual({ kind: 'ignore' });
    expect(r.ask(2)).toEqual({ kind: 'useless', yes: true });
    expect(r.misses).toBe(1);
    expect(r.ask(1).kind).toBe('decides');
    expect(r.stage).toBe('claim');
    expect(r.survivors()).toEqual([1]);
    expect(r.cantTell()).toEqual({ kind: 'wrong', opened: false });
    expect(r.claim(0)).toEqual({ kind: 'wrong', record: 2, opened: false });
    expect(r.hints).toBe(1);
    expect(r.claim(1)).toEqual({ kind: 'right' });
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 3, hints: 1 });
  });
});

describe('Level 3, The season file', () => {
  const c = CASES[3];
  const [r1, r2] = c.records;
  it('record 1 leaves G, H and I (eleven of sixteen); record 2 leaves G and H (three of sixteen)', () => {
    expect(c.candidates).toEqual([
      { h: 5, view: 'dock' },
      { h: 7, view: 'hilltop' },
      { h: 5, view: 'hilltop' },
    ]);
    expect(c.openAtStart).toBe(2);
    expect(c.candidates.map((s) => fits(r1, s))).toEqual([true, true, true]);
    expect(survivorsOf([r1])).toEqual([
      '0/hilltop',
      '2/hilltop',
      '3/dock',
      '3/hilltop',
      '4/dock',
      '4/hilltop',
      '5/dock',
      '5/hilltop',
      '6/dock',
      '6/hilltop',
      '7/hilltop',
    ]);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s))).toEqual([true, true, false]);
    expect(survivorsOf([r1, r2])).toEqual(['5/dock', '6/dock', '7/hilltop']);
  });

  it('only the Zigzag question helps; its answer leaves G alone, and (5, dock) alone of sixteen', () => {
    const fitting = [c.candidates[0], c.candidates[1]];
    expect(c.questions.map((q) => helps(q, fitting))).toEqual([false, true, false]);
    const answer = answerFor(c, c.questions[1]);
    expect(answer).toEqual([{ p: 'zigzag', show: false, cover: 'hill' }]);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s) && fits(answer, s))).toEqual([
      true,
      false,
      false,
    ]);
    expect(survivorsOf([r1, r2, answer])).toEqual(['5/dock']);
    expect(c.answer).toBe(0);
  });

  it('I is one miss against record 2; the unhelpful questions answer yes and no and are free; G finishes', () => {
    const r = new CaseRound(3);
    expect(r.open).toHaveLength(2);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 1, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'might' });
    expect(r.claim(1)).toEqual({ kind: 'might' });
    expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
    expect(r.stage).toBe('ask');
    expect(r.ask(0)).toEqual({ kind: 'useless', yes: true });
    expect(r.ask(2)).toEqual({ kind: 'useless', yes: false });
    expect(r.stage).toBe('ask');
    expect(r.misses).toBe(1);
    expect(r.hintAction()).toEqual({ kind: 'ask', q: 1 });
    expect(r.ask(1)).toEqual({ kind: 'decides', record: [{ p: 'zigzag', show: false, cover: 'hill' }] });
    expect(r.survivors()).toEqual([0]);
    expect(r.claim(1)).toEqual({ kind: 'wrong', record: 2, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'right' });
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 2, hints: 0 });
  });
});

/** The definition's every-age table, big / middle / small (docs/definitions/observatory-files.md#the-model). */
const AGE_TABLE = [
  'steady steady steady',
  'steady steady steady',
  'swollen steady steady',
  'finished steady steady',
  'finished swollen steady',
  'finished swollen steady',
  'finished finished steady',
  'finished finished swollen',
];
const ageSurvivors = (records: readonly Parameters<typeof fits>[0][]) =>
  AGE_TABLE.map((_, h) => h).filter((h) => records.every((r) => fits(r, { h, view: 'dock' })));

describe('The cluster model', () => {
  it('reads every age of the definition’s table', () => {
    AGE_TABLE.forEach((row, h) => expect(MASSES.map((m) => lookOf(m, h)).join(' '), `age ${h}`).toBe(row));
  });

  it('steady outlasts swollen for every mass that finishes on the dial; bigger masses swell and finish strictly sooner', () => {
    for (const m of MASSES) {
      const { swells, finishes } = STAGES[m];
      if (finishes < 8) expect(swells, m).toBeGreaterThan(finishes - swells);
    }
    expect(STAGES.big.swells).toBeLessThan(STAGES.middle.swells);
    expect(STAGES.middle.swells).toBeLessThan(STAGES.small.swells);
    expect(STAGES.big.finishes).toBeLessThan(STAGES.middle.finishes);
    expect(STAGES.middle.finishes).toBeLessThan(STAGES.small.finishes);
    expect(STAGES.small.finishes).toBeGreaterThanOrEqual(8);
  });

  it('ages 0 and 1, and ages 4 and 5, draw the same snapshot, and no candidate sits on them', () => {
    const snap = (h: number) => MASSES.map((m) => lookOf(m, h)).join();
    expect(snap(0)).toBe(snap(1));
    expect(snap(4)).toBe(snap(5));
    expect(new Set(AGE_TABLE.map((_, h) => snap(h))).size).toBe(6);
    expect(CASES[4].candidates.map((s) => s.h)).toEqual([2, 3, 4]);
  });

  it('matches a cluster setting by age alone', () => {
    expect(sameSetting({ h: 3, view: 'dock' }, { h: 3, view: 'hilltop' }, 'cluster')).toBe(true);
    expect(sameSetting({ h: 3, view: 'dock' }, { h: 3, view: 'hilltop' })).toBe(false);
    expect(CASES[4].kind).toBe('cluster');
    expect([1, 2, 3].map((l) => CASES[l].kind)).toEqual(['chart', 'chart', 'chart']);
  });
});

describe('Level 4, The cluster file', () => {
  const c = CASES[4];
  const [r1, r2] = c.records;
  it('record 1 leaves J, K and L (ages 0–6); record 2 leaves K and L (ages 3–6)', () => {
    expect(c.letters).toEqual(['J', 'K', 'L']);
    expect(c.openAtStart).toBe(2);
    expect(c.candidates.map((s) => fits(r1, s))).toEqual([true, true, true]);
    expect(ageSurvivors([r1])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s))).toEqual([false, true, true]);
    expect(ageSurvivors([r1, r2])).toEqual([3, 4, 5, 6]);
  });

  it('only the middle star helps; its answer leaves K alone, and age 3 alone of eight', () => {
    const fitting = [c.candidates[1], c.candidates[2]];
    expect(c.questions.map((q) => helps(q, fitting))).toEqual([false, true, false]);
    const answer = answerFor(c, c.questions[1]);
    expect(answer).toEqual([{ mass: 'middle', look: 'steady' }]);
    expect(c.candidates.map((s) => [r1, r2, answer].every((r) => fits(r, s)))).toEqual([false, true, false]);
    expect(ageSurvivors([r1, r2, answer])).toEqual([3]);
    expect(c.answer).toBe(1);
  });

  it('J is one miss against record 2; the unhelpful Look closers reply with the shared look and are free; L after the answer is one miss; K finishes', () => {
    const r = new CaseRound(4);
    expect(r.claim(0)).toEqual({ kind: 'wrong', record: 1, opened: false });
    expect(r.claim(1)).toEqual({ kind: 'might' });
    expect(r.claim(2)).toEqual({ kind: 'might' });
    expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
    expect(r.stage).toBe('ask');
    expect(r.ask(0)).toEqual({ kind: 'useless', yes: true, look: 'finished' });
    expect(r.ask(2)).toEqual({ kind: 'useless', yes: true, look: 'steady' });
    expect(r.misses).toBe(1);
    expect(r.hintAction()).toEqual({ kind: 'ask', q: 1 });
    expect(r.ask(1)).toEqual({ kind: 'decides', record: [{ mass: 'middle', look: 'steady' }] });
    expect(r.survivors()).toEqual([1]);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 2, opened: false });
    expect(r.claim(1)).toEqual({ kind: 'right' });
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 2, hints: 0 });
  });
});

/** The definition's every-notch table in visible light (bright / middle / faint / inside when inside=true). */
const CLOUD_VISIBLE_TABLE = [
  'true true true true',
  'true true true true',
  'true true false false',
  'true true false false',
  'true false false false',
  'true false false false',
  'false false false false',
  'false false false false',
];
const cloudKey = (s: Setting) => `${s.h}/${s.inside ? 'inside' : 'empty'}`;
const cloudSurvivors = (records: readonly (readonly Parameters<typeof fits>[0][number][])[]) =>
  ALL_CLOUD_SETTINGS.filter((s) => records.every((r) => fits(r, s))).map(cloudKey);

describe('The two-view cloud model', () => {
  it('reads every notch of the definition’s table in visible light and shows everything there is in infrared', () => {
    CLOUD_VISIBLE_TABLE.forEach((row, h) => {
      const sIn: Setting = { h, view: 'dock', inside: true };
      const sEmpty: Setting = { h, view: 'dock', inside: false };
      expect(
        CLOUD_STARS.map((star) => String(cloudShows('visible', star, sIn))).join(' '),
        `vis in ${h}`,
      ).toBe(row);
      expect(cloudShows('visible', 'inside', sEmpty), `vis empty ${h}`).toBe(false);
      expect(CLOUD_STARS.map((star) => cloudShows('infrared', star, sIn))).toEqual([true, true, true, true]);
      expect(CLOUD_STARS.map((star) => cloudShows('infrared', star, sEmpty))).toEqual([
        true,
        true,
        true,
        false,
      ]);
    });
    expect(ALL_CLOUD_SETTINGS).toHaveLength(16);
  });

  it('hides each background star no earlier than a fainter star, and pairs 0–1, 2–3, 4–5, 6–7 to eyes', () => {
    expect(GONE.faint).toBeLessThanOrEqual(GONE.middle);
    expect(GONE.middle).toBeLessThanOrEqual(GONE.bright);
    const vis = (h: number, inside: boolean) =>
      CLOUD_STARS.map((star) => cloudShows('visible', star, { h, view: 'dock', inside })).join();
    for (const inside of [false, true]) {
      expect(vis(0, inside)).toBe(vis(1, inside));
      expect(vis(2, inside)).toBe(vis(3, inside));
      expect(vis(4, inside)).toBe(vis(5, inside));
      expect(vis(6, inside)).toBe(vis(7, inside));
    }
  });

  it('matches a cloud setting by dust notch and inside flag, ignoring view', () => {
    expect(
      sameSetting({ h: 4, view: 'dock', inside: true }, { h: 4, view: 'hilltop', inside: true }, 'cloud'),
    ).toBe(true);
    expect(
      sameSetting({ h: 4, view: 'dock', inside: true }, { h: 4, view: 'dock', inside: false }, 'cloud'),
    ).toBe(false);
    expect(CASES[5].kind).toBe('cloud');
  });
});

describe('Level 5, The two-view file', () => {
  const c = CASES[5];
  const [r1, r2] = c.records;
  it('record 1 leaves M, N, O (12 of 16); records 1–2 leave M and N (4/inside, 4/empty, 5/inside, 5/empty)', () => {
    expect(c.letters).toEqual(['M', 'N', 'O']);
    expect(c.openAtStart).toBe(2);
    expect(c.candidates.map((s) => fits(r1, s))).toEqual([true, true, true]);
    expect(cloudSurvivors([r1])).toHaveLength(12);
    expect(c.candidates.map((s) => fits(r1, s) && fits(r2, s))).toEqual([true, true, false]);
    expect(cloudSurvivors([r1, r2])).toEqual(['4/inside', '4/empty', '5/inside', '5/empty']);
  });

  it('only the infrared look at the cloud’s heart helps; its answer leaves M (and 4/inside, 5/inside of 16)', () => {
    const fitting = [c.candidates[0], c.candidates[1]];
    expect(c.questions.map((q) => helps(q, fitting))).toEqual([false, true, false]);
    const answer = answerFor(c, c.questions[1]);
    expect(answer).toEqual([{ light: 'infrared', star: 'inside', show: true }]);
    expect(c.candidates.map((s) => [r1, r2, answer].every((r) => fits(r, s)))).toEqual([true, false, false]);
    expect(cloudSurvivors([r1, r2, answer])).toEqual(['4/inside', '5/inside']);
    expect(c.answer).toBe(0);
  });

  it('O is one miss against record 2; unhelpful Look agains reply no and yes and are free; N after the answer is one miss; M finishes', () => {
    const r = new CaseRound(5);
    expect(r.claim(2)).toEqual({ kind: 'wrong', record: 1, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'might' });
    expect(r.claim(1)).toEqual({ kind: 'might' });
    expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
    expect(r.stage).toBe('ask');
    expect(r.ask(0)).toEqual({ kind: 'useless', yes: false, look: undefined });
    expect(r.ask(2)).toEqual({ kind: 'useless', yes: true, look: undefined });
    expect(r.misses).toBe(1);
    expect(r.hintAction()).toEqual({ kind: 'ask', q: 1 });
    expect(r.ask(1)).toEqual({
      kind: 'decides',
      record: [{ light: 'infrared', star: 'inside', show: true }],
    });
    expect(r.survivors()).toEqual([0]);
    expect(r.claim(1)).toEqual({ kind: 'wrong', record: 2, opened: false });
    expect(r.claim(0)).toEqual({ kind: 'right' });
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 2, hints: 0 });
  });
});

describe('hints and accounting', () => {
  it.each([1, 2, 3, 4, 5, 6])('following hintAction finishes level %i with no miss and no hint', (level) => {
    const r = new CaseRound(level);
    for (let step = 0; step < 6 && !r.finished; step++) {
      const a = r.hintAction()!;
      if (a.kind === 'cant') r.cantTell();
      else if (a.kind === 'ask') r.ask(a.q);
      else expect(r.claim(a.i)).toEqual({ kind: 'right' });
    }
    expect(r.finished).toBe(true);
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 0, hints: 0 });
    expect(r.hintAction()).toBeNull();
  });

  it('Show a hint glows the target and counts once per case; Start again keeps the counts', () => {
    const r = new CaseRound(2);
    expect(r.askHint()).toBe(true);
    expect(r.askHint()).toBe(false);
    expect(r.hints).toBe(1);
    r.claim(2);
    r.cantTell();
    r.restart();
    expect(r.stage).toBe('claim');
    expect(r.open).toHaveLength(2);
    expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 1, hints: 1 });
  });
});

describe('Level 6, The new file: seeded sky-chart files', () => {
  const bank = seededBank();
  const unhelpful = (f: (typeof bank)[number]) => [...f.above, ...f.other];

  it('holds exactly 374 files offering 1,004 question sets, each helpful question straight above', () => {
    expect(bank).toHaveLength(374);
    // A set is the helpful question plus an unordered pair of unhelpful ones, at least one straight above.
    const sets = bank.reduce((n, f) => {
      const pairs = new Set<string>();
      const all = unhelpful(f);
      for (const u of f.above)
        for (const v of all) if (v !== u) pairs.add([all.indexOf(u), all.indexOf(v)].sort().join());
      return n + pairs.size;
    }, 0);
    expect(sets).toBe(1004);
    const byPattern = { zigzag: 0, ring: 0, ladder: 0 };
    for (const f of bank) byPattern[f.helpful.p]++;
    expect(byPattern).toEqual({ zigzag: 132, ring: 131, ladder: 111 });
    expect(bank.every((f) => f.helpful.at === 0)).toBe(true);
  });

  it('every file meets the six rules, checked directly', () => {
    const authored = [1, 2, 3].map((l) => CASES[l].candidates.map(key).sort().join());
    const counts: Record<number, number> = {};
    for (const f of bank) {
      const { truth: T, decoy: D, outlier: X } = f;
      const [d1, d2] = f.drawings;
      // 1. The opening narrows.
      expect([T, D, X].map((s) => fits([d1], s))).toEqual([true, true, true]);
      expect([T, D, X].map((s) => fits([d2], s))).toEqual([true, true, false]);
      const both = ALL_SETTINGS.filter((s) => fits([d1], s) && fits([d2], s));
      expect(both.length).toBeLessThan(survivorsOf([[d1]]).length);
      // 2. A true ambiguity: four, seven or eight of sixteen.
      counts[both.length] = (counts[both.length] ?? 0) + 1;
      // 3. One helpful question; its answer, drawn as the card draws it, leaves T alone of sixteen.
      const c = { ...CASES[2], candidates: [T, D, X], answer: 0 };
      const [answer] = answerFor(c, { ask: f.helpful }) as Fact[];
      expect(helps({ ask: f.helpful }, [T, D])).toBe(true);
      expect(survivorsOf([[d1], [d2], [asDrawn(answer)]])).toEqual([key(T)]);
      for (const q of unhelpful(f)) expect(helps({ ask: q }, [T, D])).toBe(false);
      // 4. Every question is worth asking: still open among the settings that fit both drawings.
      for (const q of [f.helpful, ...unhelpful(f)]) expect(helps({ ask: q }, both)).toBe(true);
      expect(unhelpful(f).length).toBeGreaterThanOrEqual(2);
      // 5. A second, unhelpful straight-above question about another pattern.
      expect(f.above.length).toBeGreaterThan(0);
      for (const q of f.above) expect(q.at === 0 && q.p !== f.helpful.p).toBe(true);
      // 6. Never an authored candidate set.
      expect(authored).not.toContain([T, D, X].map(key).sort().join());
    }
    expect(counts).toEqual({ 4: 15, 7: 287, 8: 72 });
  });

  it('every file plays fair: the outlier is one miss against drawing 2, the others free, the hints finish clean', () => {
    for (let i = 0; i < bank.length; i++) {
      // Drive file i through seededCase with a stubbed rng: it picks this file, the first of each list, no shuffle.
      const f = bank[i];
      const stub = {
        pick: <T>(xs: readonly T[]) => (xs === bank ? (f as T) : xs[0]),
        shuffle: <T>(xs: T[]) => xs,
      };
      const c = seededCase(stub as unknown as Rng);
      expect(c.candidates).toEqual([f.truth, f.decoy, f.outlier]);
      const r = new CaseRound(1);
      Object.assign(r, { c, revealed: 2 });
      expect(r.claim(0)).toEqual({ kind: 'might' });
      expect(r.claim(1)).toEqual({ kind: 'might' });
      expect(r.claim(2)).toEqual({ kind: 'wrong', record: 1, opened: false });
      expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
      expect(r.ask(1).kind).toBe('useless');
      expect(r.ask(2).kind).toBe('useless');

      const clean = new CaseRound(1);
      Object.assign(clean, { c, revealed: 2 });
      for (let step = 0; step < 6 && !clean.finished; step++) {
        const a = clean.hintAction()!;
        if (a.kind === 'cant') clean.cantTell();
        else if (a.kind === 'ask') expect(clean.ask(a.q).kind).toBe('decides');
        else expect(clean.claim(a.i)).toEqual({ kind: 'right' });
      }
      expect(clean.finished).toBe(true);
      expect({ misses: clean.misses, hints: clean.hints }).toEqual({ misses: 0, hints: 0 });
    }
  });

  it('over seeds 0–999 the answer and the helpful question land in every slot, with two arrows at least', () => {
    const answers = [0, 0, 0];
    const slots = [0, 0, 0];
    for (let seed = 0; seed < 1000; seed++) {
      const r = new CaseRound(6, new Rng(seed));
      const c = r.c;
      expect(c.level).toBe(6);
      expect(c.letters).toEqual(SEEDED_LETTERS);
      expect(c.openAtStart).toBe(2);
      answers[c.answer]++;
      const fitting = r.survivors().map((i) => c.candidates[i]);
      const helpful = c.questions.map((q) => helps(q, fitting));
      expect(helpful.filter(Boolean)).toHaveLength(1);
      slots[helpful.indexOf(true)]++;
      expect(c.questions.filter((q) => (q.ask as Fact).at === 0).length).toBeGreaterThanOrEqual(2);
      expect(new Set(c.questions.map((q) => JSON.stringify(q.ask))).size).toBe(3);
    }
    for (const n of [...answers, ...slots]) expect(n).toBeGreaterThanOrEqual(250);
  });

  it('a seed always names the same file, Start again keeps it, and a new seed can name another', () => {
    const a = new CaseRound(6, new Rng(42));
    expect(new CaseRound(6, new Rng(42)).c).toEqual(a.c);
    const before = a.c;
    a.restart();
    expect(a.c).toBe(before);
    const files = new Set(
      Array.from({ length: 20 }, (_, s) => JSON.stringify(new CaseRound(6, new Rng(s)).c)),
    );
    expect(files.size).toBeGreaterThan(1);
  });
});

describe('Level 7, The new worked case: seeded files with a face-down drawing', () => {
  const bank = seededWorkedBank();

  it('holds exactly 955 files over 397 sets of three and 8 truths, with drawing 2 kinds and patterns as defined', () => {
    expect(bank).toHaveLength(955);
    expect(new Set(bank.map((f) => [f.truth, f.decoy, f.outlier].map(key).sort().join())).size).toBe(397);
    expect([...new Set(bank.map((f) => key(f.truth)))].sort()).toEqual([
      '0/dock',
      '0/hilltop',
      '2/dock',
      '3/dock',
      '3/hilltop',
      '5/dock',
      '5/hilltop',
      '7/dock',
    ]);
    const kinds = { above: 0, tree: 0, not: 0 };
    const patterns = { zigzag: 0, ring: 0, ladder: 0 };
    for (const { down } of bank) {
      expect(down.cover === 'hill').toBe(false);
      expect(down.at === 0 || down.cover === 'tree' || down.show === false).toBe(true);
      kinds[down.at === 0 ? 'above' : down.cover === 'tree' ? 'tree' : 'not']++;
      patterns[down.p]++;
    }
    expect(kinds).toEqual({ above: 638, tree: 194, not: 123 });
    expect(patterns).toEqual({ zigzag: 349, ring: 331, ladder: 275 });
  });

  it('every file meets the four rules, checked directly', () => {
    const authored = [1, 2, 3].map((l) => CASES[l].candidates.map(key).sort().join());
    const counts: Record<number, number> = {};
    for (const f of bank) {
      const { truth: T, decoy: D, outlier: X, open, down } = f;
      expect(open[0].p).not.toBe(open[1].p);
      expect([open[0].at, open[0].cover, open[1].at, open[1].cover]).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
      // 1. The opening narrows to two.
      expect([T, D, X].map((s) => fits(open, s))).toEqual([true, true, false]);
      // 2. A true ambiguity: three to eight of sixteen fit drawing 1.
      const n = survivorsOf([open]).length;
      counts[n] = (counts[n] ?? 0) + 1;
      // 3. Drawing 2 holds at T, not at D, and both drawings leave T alone of sixteen.
      expect([fits([down], T), fits([down], D)]).toEqual([true, false]);
      expect(survivorsOf([open, [down]])).toEqual([key(T)]);
      // 4. Never an authored candidate set.
      expect(authored).not.toContain([T, D, X].map(key).sort().join());
    }
    expect(counts).toEqual({ 3: 127, 4: 393, 7: 323, 8: 112 });
  });

  it('every file plays like the worked case: the outlier misses, Can’t tell’s second miss turns drawing 2, hints finish clean', () => {
    for (const f of bank) {
      // Drive the file through seededWorkedCase with a stubbed rng: it picks this file, no shuffle (U, V, W = T, D, X).
      const stub = {
        pick: <T>(xs: readonly T[]) => (xs === bank ? (f as T) : xs[0]),
        shuffle: <T>(xs: T[]) => xs,
      };
      const c = seededWorkedCase(stub as unknown as Rng);
      expect(c.candidates).toEqual([f.truth, f.decoy, f.outlier]);
      const r = new CaseRound(1);
      Object.assign(r, { c, revealed: c.openAtStart });
      expect(r.claim(2)).toEqual({ kind: 'wrong', record: 0, opened: false });
      expect(r.claim(0)).toEqual({ kind: 'might' });
      expect(r.claim(1)).toEqual({ kind: 'might' });
      expect(r.claim(2)).toEqual({ kind: 'wrong', record: 0, opened: true });
      expect(r.hints).toBe(1);
      expect(r.claim(1)).toEqual({ kind: 'wrong', record: 1, opened: false });
      expect(r.claim(0)).toEqual({ kind: 'right' });
      expect({ misses: r.misses, hints: r.hints }).toEqual({ misses: 3, hints: 1 });

      const clean = new CaseRound(1);
      Object.assign(clean, { c, revealed: c.openAtStart });
      for (let step = 0; step < 4 && !clean.finished; step++) {
        const a = clean.hintAction()!;
        expect(a.kind).not.toBe('ask');
        if (a.kind === 'cant') expect(clean.cantTell()).toEqual({ kind: 'right', opened: true });
        else if (a.kind === 'claim') expect(clean.claim(a.i)).toEqual({ kind: 'right' });
      }
      expect(clean.finished).toBe(true);
      expect({ misses: clean.misses, hints: clean.hints }).toEqual({ misses: 0, hints: 0 });
    }
  });

  it('over seeds 0–999 the answer lands on each of U, V and W, one drawing open and no questions', () => {
    const answers = [0, 0, 0];
    for (let seed = 0; seed < 1000; seed++) {
      const c = new CaseRound(7, new Rng(seed)).c;
      expect(c.level).toBe(7);
      expect(c.kind).toBe('chart');
      expect(c.letters).toEqual(WORKED_LETTERS);
      expect(c.openAtStart).toBe(1);
      expect(c.records).toHaveLength(2);
      expect(c.questions).toEqual([]);
      answers[c.answer]++;
    }
    for (const n of answers) expect(n).toBeGreaterThanOrEqual(250);
  });

  it('a seed always names the same file, and Start again keeps it with drawing 2 face down again', () => {
    const a = new CaseRound(7, new Rng(42));
    expect(new CaseRound(7, new Rng(42)).c).toEqual(a.c);
    const before = a.c;
    a.cantTell();
    expect(a.revealed).toBe(2);
    a.restart();
    expect(a.c).toBe(before);
    expect(a.revealed).toBe(1);
    const files = new Set(
      Array.from({ length: 20 }, (_, s) => JSON.stringify(new CaseRound(7, new Rng(s)).c)),
    );
    expect(files.size).toBeGreaterThan(1);
  });
});

/** Drive a seeded file through a CaseRound as the stub picks it: the outlier misses on record 2, T and D are free, the
 * two unhelpful questions are free, and the hints alone finish with no miss and no hint. */
function playsFair(c: ReturnType<typeof caseFor>) {
  const r = new CaseRound(1);
  Object.assign(r, { c, revealed: 2 });
  expect(r.claim(0)).toEqual({ kind: 'might' });
  expect(r.claim(1)).toEqual({ kind: 'might' });
  expect(r.claim(2)).toEqual({ kind: 'wrong', record: 1, opened: false });
  expect(r.cantTell()).toEqual({ kind: 'right', opened: false });
  const fitting = r.survivors().map((i) => c.candidates[i]);
  const helpful = c.questions.map((q) => helps(q, fitting));
  expect(helpful.filter(Boolean)).toHaveLength(1);
  const useless = c.questions.map((_, q) => q).filter((q) => !helpful[q]);
  const outs = useless.map((q) => r.ask(q));
  for (const out of outs) expect(out.kind).toBe('useless');

  const clean = new CaseRound(1);
  Object.assign(clean, { c, revealed: 2 });
  for (let step = 0; step < 6 && !clean.finished; step++) {
    const a = clean.hintAction()!;
    if (a.kind === 'cant') clean.cantTell();
    else if (a.kind === 'ask') expect(clean.ask(a.q).kind).toBe('decides');
    else expect(clean.claim(a.i)).toEqual({ kind: 'right' });
  }
  expect(clean.finished).toBe(true);
  expect({ misses: clean.misses, hints: clean.hints }).toEqual({ misses: 0, hints: 0 });
  return outs;
}
const noShuffle = <F>(bank: readonly F[], f: F) => ({
  pick: <T>(xs: readonly T[]) => (xs === (bank as unknown) ? (f as unknown as T) : xs[0]),
  shuffle: <T>(xs: T[]) => xs,
});
const AGE_RANGE = Array.from({ length: 8 }, (_, h) => h);
const tally = (xs: string[]) =>
  xs.reduce<Record<string, number>>((a, k) => ((a[k] = (a[k] ?? 0) + 1), a), {});

describe('Level 8, The new cluster file: seeded cluster files under the state-unique rule', () => {
  const bank = seededClusterBank();

  it('holds exactly 72 files over 25 sets of ages, every age a truth, helpful masses as defined', () => {
    expect(bank).toHaveLength(72);
    expect(new Set(bank.map((f) => [f.truth.h, f.decoy.h, f.outlier.h].sort().join())).size).toBe(25);
    expect(tally(bank.map((f) => String(f.truth.h)))).toEqual({
      0: 6,
      1: 6,
      2: 8,
      3: 19,
      4: 7,
      5: 8,
      6: 15,
      7: 3,
    });
    expect(tally(bank.map((f) => f.helpful))).toEqual({ big: 28, middle: 38, small: 6 });
  });

  it('the twin ages draw the same cluster, so one observable state is the strongest answer', () => {
    expect(clusterState(0)).toBe(clusterState(1));
    expect(clusterState(4)).toBe(clusterState(5));
    expect(new Set(AGE_RANGE.map(clusterState)).size).toBe(6);
  });

  it('every file meets the five rules, checked directly', () => {
    const after = (facts: readonly StarFact[]) =>
      AGE_RANGE.filter((h) => facts.every((f) => lookOf(f.mass, h) === f.look));
    let twins = 0;
    for (const f of bank) {
      const [T, D, X] = [f.truth.h, f.decoy.h, f.outlier.h];
      const [d1, d2] = f.snapshots;
      // 1. The opening narrows: all three fit snapshot 1; snapshot 2 keeps T and D and rules out X.
      for (const h of [T, D, X]) expect(lookOf(d1.mass, h)).toBe(d1.look);
      expect([T, D, X].map((h) => lookOf(d2.mass, h) === d2.look)).toEqual([true, true, false]);
      expect(after([d1]).length).toBeLessThan(8);
      expect(after([d1, d2]).length).toBeLessThan(after([d1]).length);
      // 2. A true ambiguity: at least two observable states fit both snapshots.
      expect(new Set(after([d1, d2]).map(clusterState)).size).toBeGreaterThanOrEqual(2);
      // 3. Exactly one mass differs between T and D, and its answer leaves one observable state.
      expect(MASSES.filter((m) => lookOf(m, T) !== lookOf(m, D))).toEqual([f.helpful]);
      const left = after([d1, d2, { mass: f.helpful, look: lookOf(f.helpful, T) }]);
      expect(new Set(left.map(clusterState)).size).toBe(1);
      if (left.length === 2) twins++;
      // The candidates never share a state, and the two snapshots are about the two other masses.
      expect(new Set([T, D, X].map(clusterState)).size).toBe(3);
      expect(new Set([d1.mass, d2.mass, f.helpful]).size).toBe(3);
      // 5. Never level 4's ages.
      expect([T, D, X].sort().join()).not.toBe('2,3,4');
    }
    expect(twins).toBe(27);
  });

  it('every file plays fair: the outlier misses, the other two masses answer with the look both share, hints finish clean', () => {
    for (const f of bank) {
      const c = seededClusterCase(noShuffle(bank, f) as unknown as Rng);
      expect(c.candidates).toEqual([f.truth, f.decoy, f.outlier]);
      expect(c.questions.map((q) => (q.ask as StarFact).mass)).toEqual([...MASSES]);
      // The other two masses answer with the look truth and decoy share, as level 4's Look closer does.
      expect(playsFair(c)).toEqual(
        MASSES.filter((m) => m !== f.helpful).map((m) => ({
          kind: 'useless',
          yes: true,
          look: lookOf(m, f.truth.h),
        })),
      );
    }
  });

  it('over seeds 0–999 the answer lands on each of S, T and U, with all three masses offered', () => {
    const answers = [0, 0, 0];
    for (let seed = 0; seed < 1000; seed++) {
      const c = new CaseRound(8, new Rng(seed)).c;
      expect(c.level).toBe(8);
      expect(c.kind).toBe('cluster');
      expect(c.letters).toEqual(CLUSTER_LETTERS);
      expect(c.openAtStart).toBe(2);
      expect(c.questions.map((q) => (q.ask as StarFact).mass).sort()).toEqual([...MASSES].sort());
      answers[c.answer]++;
    }
    for (const n of answers) expect(n).toBeGreaterThanOrEqual(250);
  });
});

describe('Level 9, The new two-view file: seeded dust-cloud files under the state-unique rule', () => {
  const bank = seededCloudBank();
  const key9 = (s: Setting) => `${s.h}/${s.inside ? 'in' : 'out'}`;

  it('holds exactly 1,011 files and 5,938 mixed question sets over 271 triples and 7 truth states', () => {
    expect(bank).toHaveLength(1011);
    expect(bank.reduce((n, f) => n + f.visible.length * f.infrared.length, 0)).toBe(5938);
    expect(new Set(bank.map((f) => [f.truth, f.decoy, f.outlier].map(key9).sort().join())).size).toBe(271);
    expect(new Set(bank.map((f) => key9(f.truth))).size).toBe(14);
    expect(tally(bank.map((f) => cloudState(f.truth)))).toEqual({
      '0/out': 152,
      '1/in': 158,
      '1/out': 112,
      '2/in': 110,
      '2/out': 111,
      '3/in': 192,
      '3/out': 176,
    });
    expect(tally(bank.map((f) => String(!!f.truth.inside)))).toEqual({ true: 460, false: 551 });
    expect(tally(bank.map((f) => `${f.helpful.light}:${f.helpful.star}`))).toEqual({
      'infrared:inside': 406,
      'visible:bright': 256,
      'visible:faint': 184,
      'visible:middle': 165,
    });
    expect(tally(bank.map((f) => f.photos.map((p) => p.light).join('+')))).toEqual({
      'visible+visible': 470,
      'visible+infrared': 373,
      'infrared+visible': 168,
    });
  });

  it('every file meets the five rules, checked directly', () => {
    const after = (facts: readonly CloudFact[]) => ALL_CLOUD_SETTINGS.filter((s) => fits(facts, s));
    const authored = CASES[5].candidates.map(key9).sort().join();
    for (const f of bank) {
      const { truth: T, decoy: D, outlier: X, photos, helpful } = f;
      const [d1, d2] = photos;
      // Never an infrared photo that every setting agrees on.
      for (const d of photos) expect(d.light === 'visible' || d.star === 'inside').toBe(true);
      // 1. The opening narrows.
      expect([T, D, X].map((s) => fits([d1], s))).toEqual([true, true, true]);
      expect([T, D, X].map((s) => fits([d2], s))).toEqual([true, true, false]);
      expect(after([d1]).length).toBeLessThan(16);
      expect(after([d1, d2]).length).toBeLessThan(after([d1]).length);
      // 2. A true ambiguity.
      expect(new Set(after([d1, d2]).map(cloudState)).size).toBeGreaterThanOrEqual(2);
      // 3. The helpful look is the only fresh card to tell T from D, and its answer leaves 2 of 16 in one state.
      const fresh = [helpful, ...f.visible, ...f.infrared];
      expect(new Set(fresh.map((q) => `${q.light}:${q.star}`)).size).toBe(fresh.length);
      for (const q of fresh) {
        expect(photos.some((d) => d.light === q.light && d.star === q.star)).toBe(false);
        expect(cloudShows(q.light, q.star, T) !== cloudShows(q.light, q.star, D)).toBe(q === helpful);
      }
      const left = after([d1, d2, { ...helpful, show: cloudShows(helpful.light, helpful.star, T) }]);
      expect(left).toHaveLength(2);
      expect(new Set(left.map(cloudState)).size).toBe(1);
      // 4. Both lights among the unhelpful cards.
      expect(f.visible.every((q) => q.light === 'visible') && f.visible.length > 0).toBe(true);
      expect(f.infrared.every((q) => q.light === 'infrared') && f.infrared.length > 0).toBe(true);
      // The candidates never share a state; 5. never level 5's settings.
      expect(new Set([T, D, X].map(cloudState)).size).toBe(3);
      expect([T, D, X].map(key9).sort().join()).not.toBe(authored);
    }
  });

  it('every file plays fair with each eye and infrared decoy: the outlier misses, decoys are free, hints finish clean', () => {
    for (const f of bank) {
      const c = seededCloudCase(noShuffle(bank, f) as unknown as Rng);
      expect(c.candidates).toEqual([f.truth, f.decoy, f.outlier]);
      expect(c.questions.map((q) => q.ask)).toEqual([f.helpful, f.visible[0], f.infrared[0]]);
      playsFair(c);
    }
  });

  it('over seeds 0–999 X, Y and Z and the helpful slot are each dealt fairly, and every round shows both lights', () => {
    const answers = [0, 0, 0];
    const slots = [0, 0, 0];
    for (let seed = 0; seed < 1000; seed++) {
      const r = new CaseRound(9, new Rng(seed));
      const c = r.c;
      expect(c.level).toBe(9);
      expect(c.kind).toBe('cloud');
      expect(c.letters).toEqual(CLOUD_LETTERS);
      answers[c.answer]++;
      const fitting = r.survivors().map((i) => c.candidates[i]);
      slots[c.questions.findIndex((q) => helps(q, fitting))]++;
      const lights = new Set(c.questions.map((q) => (q.ask as CloudFact).light));
      expect(lights).toEqual(new Set(['visible', 'infrared']));
    }
    for (const n of [...answers, ...slots]) expect(n).toBeGreaterThanOrEqual(250);
  });

  it('a seed always names the same file at levels 8 and 9, and Start again keeps it', () => {
    for (const level of [8, 9]) {
      const a = new CaseRound(level, new Rng(42));
      expect(new CaseRound(level, new Rng(42)).c).toEqual(a.c);
      const before = a.c;
      a.restart();
      expect(a.c).toBe(before);
      const files = new Set(
        Array.from({ length: 20 }, (_, s) => JSON.stringify(new CaseRound(level, new Rng(s)).c)),
      );
      expect(files.size).toBeGreaterThan(1);
    }
  });
});
