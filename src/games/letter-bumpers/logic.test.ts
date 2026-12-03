import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import {
  ALL_SHOTS,
  BUMPER,
  BumperRound,
  LAUNCH_Y,
  LEVELS,
  MARBLE,
  MAX_BUMPS,
  PLANS,
  TABLE,
  WORDS,
  bumperLayout,
  describeLevel,
  familyWords,
  planRound,
  traceShot,
  type Plan,
  type Table,
} from './logic';

const tables: [string, number, Table][] = Object.entries(PLANS).flatMap(([lv, p]) =>
  p.tables.map(
    (t) =>
      [
        `level ${lv} ${t.goal.kind === 'word' ? t.goal.word : t.goal.kind === 'pair' ? t.goal.words.join(' or ') : '_' + t.goal.ending}`,
        Number(lv),
        t,
      ] as [string, number, Table],
  ),
);
const planOf = (lv: number, table: Table): Plan => ({ level: lv, guide: PLANS[lv].guide, table });
const letters = (t: Table, hits: number[]) => hits.map((i) => t.bumpers[i].letter);

/** Plays a round with the hint's moves until it ends; returns the round. */
function playByHints(r: BumperRound, limit = 60) {
  for (let n = 0; n < limit && !r.done; n++) {
    const m = r.nextMove();
    expect(m, 'a hint leads somewhere until the round ends').not.toBeNull();
    if ('pad' in m!) r.choosePad(m.pad);
    else if ('tilt' in m!) r.turn(m.tilt);
    else {
      const out = r.shoot();
      if (out.kind === 'shot' && out.made) r.nextFamilyWord();
      expect(out.kind === 'shot' && out.miss, 'a hinted shot catches something').toBe(false);
    }
  }
  return r;
}

describe('Letter Bumpers levels', () => {
  it('has school levels 1–3 and grown-up levels 4–5, each described', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 3 });
    expect(LEVELS.grownup).toEqual({ min: 4, max: 5 });
    for (let lv = 1; lv <= 5; lv++) expect(describeLevel(lv)).toBe(PLANS[lv].name);
  });

  it('a seeded round picks one of the level’s tables', () => {
    expect(planRound(2, () => 0).table).toBe(PLANS[2].tables[0]);
    expect(planRound(2, () => 0.99).table).toBe(PLANS[2].tables[1]);
    expect(planRound(9, () => 0).level).toBe(1);
  });
});

describe.each(tables)('%s', (_, lv, t) => {
  it('asks only for reviewed everyday words, and bumpers stand on the field apart', () => {
    if (t.goal.kind === 'word') expect(WORDS.has(t.goal.word)).toBe(true);
    else if (t.goal.kind === 'pair') for (const w of t.goal.words) expect(WORDS.has(w), w).toBe(true);
    else expect(familyWords(t.goal.ending).length).toBeGreaterThanOrEqual(t.goal.count + 2);
    for (const b of t.bumpers) {
      expect(b.letter).toMatch(/^[A-Z]$/);
      expect(b.x - BUMPER).toBeGreaterThanOrEqual(0);
      expect(b.x + BUMPER).toBeLessThanOrEqual(TABLE.w);
      expect(b.y - BUMPER).toBeGreaterThan(TABLE.tray);
      expect(b.y + BUMPER).toBeLessThan(LAUNCH_Y - MARBLE * 3);
    }
    t.bumpers.forEach((a, i) =>
      t.bumpers.forEach((b, j) => {
        if (i < j) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * (BUMPER + MARBLE) + 10);
      }),
    );
  });

  it('every shot rolls home, bumps at most twice, and stays on the table', () => {
    for (const s of ALL_SHOTS) {
      const tr = traceShot(t.bumpers, s);
      expect(tr.hits.length).toBeLessThanOrEqual(MAX_BUMPS);
      expect(tr.points.at(-1)!.y).toBeCloseTo(LAUNCH_Y);
      for (const p of tr.points) {
        expect(p.x).toBeGreaterThanOrEqual(MARBLE - 1e-6);
        expect(p.x).toBeLessThanOrEqual(TABLE.w - MARBLE + 1e-6);
        expect(p.y).toBeGreaterThanOrEqual(TABLE.tray + MARBLE - 1e-6);
      }
    }
  });

  it('every letter the goal needs can be caught, and no one shot catches the whole goal', () => {
    const caught = new Set(ALL_SHOTS.flatMap((s) => letters(t, traceShot(t.bumpers, s).hits)));
    if (t.goal.kind === 'word') {
      for (const ch of t.goal.word) expect(caught.has(ch), ch).toBe(true);
      for (const s of ALL_SHOTS) expect(new BumperRound(planOf(lv, t)).wouldCatch(s).length).toBeLessThan(3);
    } else if (t.goal.kind === 'pair') {
      for (const w of t.goal.words) for (const ch of w) expect(caught.has(ch), `${w} ${ch}`).toBe(true);
      // A decoy stands on the table too.
      const all = t.goal.words.join('');
      expect(t.bumpers.some((b) => !all.includes(b.letter))).toBe(true);
    } else {
      const g = t.goal;
      const makes = [...caught].filter((ch) => WORDS.has(ch + g.ending));
      expect(makes.length).toBeGreaterThanOrEqual(g.count);
      // Some bumper makes no word, so not every letter fits the family.
      expect(t.bumpers.some((b) => !WORDS.has(b.letter + g.ending))).toBe(true);
    }
  });

  if (t.goal.kind === 'pair') {
    const [a, b] = t.goal.words;
    const onlyA = [...a].filter((c) => !b.includes(c));
    const onlyB = [...b].filter((c) => !a.includes(c));
    const hitsOf = ALL_SHOTS.map((s) => letters(t, traceShot(t.bumpers, s).hits));

    it('the two signs’ own letters lie on different shots, and a straight-up shot catches at most one', () => {
      for (const h of hitsOf) {
        expect(h.some((c) => onlyA.includes(c)) && h.some((c) => onlyB.includes(c)), h.join('')).toBe(false);
      }
      ALL_SHOTS.forEach((s, k) => {
        if (s.tilt === 0)
          expect(hitsOf[k].filter((c) => a.includes(c) || b.includes(c)).length).toBeLessThan(2);
      });
    });

    it('either sign can be finished, and finishing one ends the round', () => {
      for (const k of [0, 1] as const) {
        const r = new BumperRound(planOf(lv, t));
        const own = k ? onlyB : onlyA;
        for (let n = 0; n < 40 && !r.done; n++) {
          // Aim only at shots that help this sign and leave the other's own letters alone, as a player who chose it would.
          const other = k ? onlyA : onlyB;
          const s = ALL_SHOTS.find((s) => {
            const got = r.wouldCatch(s);
            return got.some((c) => r.needs()[k].includes(c)) && !got.some((c) => other.includes(c));
          });
          expect(s, `${k ? b : a} can still be helped`).toBeDefined();
          r.choosePad(s!.pad);
          r.tilt = s!.tilt;
          r.shoot();
        }
        expect(r.done).toBe(true);
        expect(r.winner).toBe(k);
        expect(r.signs[k].tray.join('')).toBe(k ? b : a);
        expect(own.length).toBeGreaterThan(0);
      }
    });

    if (lv === 5)
      it('each sign needs a bank: one of its own letters is only ever the second bump', () => {
        for (const own of [onlyA, onlyB])
          expect(
            own.some((c) => hitsOf.every((h) => h.indexOf(c) !== 0)),
            own.join(''),
          ).toBe(true);
      });
  }

  if (lv > 1 && lv < 4)
    it('straight-up shots never catch what the word needs: it takes a bank', () => {
      const r = new BumperRound(planOf(lv, t));
      for (const s of ALL_SHOTS.filter((s) => s.tilt === 0)) {
        const got = r.wouldCatch(s);
        if (t.goal.kind === 'word') expect(got, `pad ${s.pad}`).toEqual([]);
      }
      if (t.goal.kind === 'word')
        expect(ALL_SHOTS.filter((s) => s.tilt === 0).some((s) => r.wouldCatch(s).length)).toBe(false);
    });

  it('following the hints finishes the round with no misses', () => {
    const r = playByHints(new BumperRound(planOf(lv, t)));
    expect(r.done).toBe(true);
    expect(r.misses).toBe(0);
    if (t.goal.kind === 'word') expect(r.tray.join('')).toBe(t.goal.word);
    else if (t.goal.kind === 'pair') expect(r.signs[r.winner!].tray.join('')).toBe(t.goal.words[r.winner!]);
    else expect(r.made.every((w) => WORDS.has(w))).toBe(true);
  });

  it('a shot that catches nothing new is a miss; every second miss lights a hint', () => {
    const r = new BumperRound(planOf(lv, t));
    const wrong = r.wrongShot()!;
    expect(wrong).not.toBeNull();
    r.choosePad(wrong.pad);
    r.tilt = wrong.tilt;
    const a = r.shoot();
    expect(a.kind === 'shot' && a.miss && !a.glow).toBe(true);
    const b = r.shoot();
    expect(b.kind === 'shot' && b.miss && b.glow).toBe(true);
    expect(r.misses).toBe(2);
    expect(r.hints).toBe(1);
    expect(r.glowing).toBe(true);
    // Help still leads to the end after misses.
    expect(playByHints(r).done).toBe(true);
  });
});

describe('Letter Bumpers rounds', () => {
  it('a shared letter caught last can finish both signs at once', () => {
    const t = PLANS[5].tables[0]; // WEB or TUB
    const r = new BumperRound(planOf(5, t));
    r.tray = ['W', 'E', ''];
    r.second = ['T', 'U', ''];
    const b = ALL_SHOTS.find((s) => r.wouldCatch(s).join('') === 'B')!;
    r.choosePad(b.pad);
    r.tilt = b.tilt;
    const out = r.shoot();
    expect(out.kind === 'shot' && out.done).toBe(true);
    expect(r.signs.map((s) => s.tray.join(''))).toEqual(['WEB', 'TUB']);
    expect(r.winner).toBe(0);
  });

  it('a letter both signs share fills both, and the hint keeps to one sign', () => {
    const t = PLANS[5].tables[0]; // WEB or TUB: B is in both
    const r = new BumperRound(planOf(5, t));
    expect(r.wants('B') && r.wants('W') && r.wants('T')).toBe(true);
    const b = ALL_SHOTS.find((s) => r.wouldCatch(s).join('') === 'B')!;
    r.choosePad(b.pad);
    r.tilt = b.tilt;
    r.shoot();
    expect(r.tray).toEqual(['', '', 'B']);
    expect(r.second).toEqual(['', '', 'B']);
    expect(r.wants('B')).toBe(false);
    // From here the hints finish one sign without catching for the other.
    const before = r.needs();
    playByHints(r);
    const k = r.winner!;
    expect(r.needs()[1 - k]).toEqual(before[1 - k]);
  });

  it('a word’s tray fills in place, whatever order the letters come in', () => {
    const r = new BumperRound(planOf(1, PLANS[1].tables[0]));
    r.choosePad(2);
    const out = r.shoot();
    expect(out.kind === 'shot' && out.caught).toEqual(['N']);
    expect(r.tray).toEqual(['', '', 'N']);
    // The same shot again brings nothing new.
    const again = r.shoot();
    expect(again.kind === 'shot' && again.miss).toBe(true);
  });

  it('a family word lights the sign, then the tray asks for a different first letter', () => {
    const t = PLANS[3].tables[0];
    const r = new BumperRound(planOf(3, t));
    r.choosePad(0);
    const out = r.shoot();
    expect(out.kind === 'shot' && out.made).toBe('HUG');
    r.nextFamilyWord();
    expect(r.tray).toEqual(['', 'U', 'G']);
    expect(r.wants('H')).toBe(false);
    expect(r.wants('M')).toBe(true);
    expect(r.wants('S')).toBe(false);
  });

  it('the aim tilts within its range, and the first-bump guide stops at the first bump', () => {
    const r = new BumperRound(planOf(2, PLANS[2].tables[0]));
    expect(r.turn(-1) && r.turn(-1)).toBe(true);
    expect(r.turn(-1)).toBe(false);
    const tr = traceShot(r.bumpers, r.shot);
    const g = r.guide();
    expect(g.length).toBe(tr.hitAt[0] + 1);
    const full = new BumperRound(planOf(1, PLANS[1].tables[0]));
    expect(full.guide()).toEqual(traceShot(full.bumpers, full.shot).points);
  });
});

const t = (what: string, b: { x: number; y: number; w: number; h: number }): Target => ({ what, ...b });
const views = {
  ...UPRIGHT_VIEWS,
  ipad: computeView(768, 1024, NO_INSETS, true),
  landscape: computeView(1024, 768),
  sideways: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

describe.each(Object.entries(views))('Letter Bumpers on %s', (name, v) => {
  it('every target fits, apart, clear of Home and the guide', () => {
    const l = bumperLayout(v);
    expect(l, name).not.toBeNull();
    expect(l!.upright).toBe(v.h > v.w);
    const targets = [
      t('left', l!.left),
      t('right', l!.right),
      t('shoot', l!.shoot),
      ...l!.pads.map((b, i) => t(`pad ${i}`, b)),
    ];
    expect(uprightProblems(v, targets)).toEqual([]);
  });
});

it('pads and buttons are comfortable to a thumb on an upright phone', () => {
  const l = bumperLayout(UPRIGHT_VIEWS.phone)!;
  for (const b of [...l.pads, l.left, l.right, l.shoot])
    expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
});
