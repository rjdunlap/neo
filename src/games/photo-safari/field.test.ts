import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import { VOICE } from './voice';
import {
  claim,
  CLAIMS,
  FIELD_BOTH_LEVEL,
  FIELD_BOTH_LINES,
  FIELD_CASES,
  fieldCaseFor,
  FIELD_LEVEL,
  FIELD_LINES,
  fieldBotMove,
  hintAction,
  informative,
  LEVELS,
  planFor,
  requestHint,
  shoot,
  SHOTS,
  startField,
  stillFits,
  type FieldCaseId,
  type FieldPlay,
  type FieldTarget,
  type PhotoId,
  type Shot,
} from './logic';

/** Every subset of the four close-ups, in a fixed order. */
const subsets = (): Shot[][] =>
  Array.from({ length: 1 << SHOTS.length }, (_, m) => SHOTS.filter((_, i) => m & (1 << i)));

const pollen = FIELD_CASES.pollen;
const both = FIELD_CASES.both;

const act = (play: FieldPlay, t: FieldTarget) => ('claim' in t ? claim(play, t.claim) : shoot(play, t.shot));

/** A play in hunt with these photos taken. */
function hunting(shots: Shot[], caseId: FieldCaseId = 'pollen'): FieldPlay {
  const play = startField(caseId);
  claim(play, 'cant-tell');
  for (const s of shots) shoot(play, s);
  return play;
}

describe('Field notes: the case', () => {
  it('every photo fits the true idea, and exactly the two close-ups of the friends decide', () => {
    for (const [p, fit] of Object.entries(pollen.fits)) expect(fit, p).toContain(pollen.truth);
    expect((Object.keys(pollen.fits) as PhotoId[]).filter((p) => informative(pollen, p)).sort()).toEqual([
      'bee',
      'butterfly',
    ]);
  });

  it('any set holding the bee or butterfly close-up leaves only the butterfly; the others leave both', () => {
    for (const shots of subsets()) {
      const fit = stillFits(pollen, [...pollen.given, ...shots]);
      const decides = shots.includes('bee') || shots.includes('butterfly');
      expect(fit, shots.join()).toEqual(decides ? ['butterfly'] : ['bee', 'butterfly']);
    }
  });
});

describe('Field notes: claims and photos', () => {
  it("Can't tell first moves to the hunt and counts nothing; an idea first is free and stays", () => {
    for (const idea of ['bee', 'butterfly'] as const) {
      const play = startField('pollen');
      expect(claim(play, idea)).toEqual({ kind: 'might', idea });
      expect(play.step).toBe('first');
      expect(play.misses + play.hints).toBe(0);
    }
    const play = startField('pollen');
    expect(claim(play, 'cant-tell')).toEqual({ kind: 'cant' });
    expect(play.step).toBe('hunt');
    expect(play.misses + play.hints).toBe(0);
  });

  it('before a deciding photo every claim is free and none finishes; the sunplate and pods change nothing', () => {
    for (const shots of [[], ['sunplate'], ['pods'], ['sunplate', 'pods']] as Shot[][]) {
      const play = hunting(shots);
      expect(stillFits(pollen, play.photos)).toEqual(['bee', 'butterfly']);
      for (const c of CLAIMS) expect(['might', 'still']).toContain(claim(play, c).kind);
      expect(play.step).toBe('hunt');
      expect(play.misses).toBe(0);
    }
  });

  it('after either deciding photo the butterfly finishes, and the bee or Can’t tell is one miss each', () => {
    for (const decider of ['bee', 'butterfly'] as const) {
      for (const wrong of ['bee', 'cant-tell'] as const) {
        const play = hunting(['sunplate', decider]);
        const out = claim(play, wrong);
        expect(out).toMatchObject({ kind: 'miss', claim: wrong, by: decider });
        expect(play.misses).toBe(1);
        expect(play.step).toBe('hunt');
      }
      const play = hunting([decider]);
      expect(claim(play, 'butterfly')).toEqual({ kind: 'yes', by: decider });
      expect(play.step).toBe('done');
      expect(play.misses).toBe(0);
    }
  });

  it('a photo is ignored before the hunt and after the finish, and a repeat never adds a page', () => {
    const play = startField('pollen');
    expect(shoot(play, 'bee')).toEqual({ kind: 'first' });
    expect(play.photos).toEqual(['g1', 'g2']);
    claim(play, 'cant-tell');
    expect(shoot(play, 'pods')).toEqual({ kind: 'photo', shot: 'pods', fresh: true });
    expect(shoot(play, 'pods')).toEqual({ kind: 'photo', shot: 'pods', fresh: false });
    expect(play.photos).toEqual(['g1', 'g2', 'pods']);
    shoot(play, 'butterfly');
    claim(play, 'butterfly');
    expect(shoot(play, 'sunplate')).toEqual({ kind: 'ignored' });
    expect(claim(play, 'bee')).toEqual({ kind: 'ignored' });
  });
});

describe('Field notes: help', () => {
  /** Every reachable state within a few moves from the start. */
  function reachable(): FieldPlay[] {
    const moves: FieldTarget[] = [...CLAIMS.map((c) => ({ claim: c })), ...SHOTS.map((s) => ({ shot: s }))];
    let frontier = [startField('pollen')];
    const all = [...frontier];
    for (let depth = 0; depth < 4; depth++) {
      frontier = frontier.flatMap((p) =>
        moves.map((m) => {
          const next = structuredClone(p);
          act(next, m);
          return next;
        }),
      );
      all.push(...frontier);
    }
    return all.filter((p) => p.step !== 'done');
  }

  it('following the hint target finishes in at most three moves and never counts a miss', () => {
    for (const start of reachable()) {
      const play = structuredClone(start);
      const misses = play.misses;
      let moves = 0;
      while (play.step !== 'done') {
        const t = hintAction(play)!;
        expect(act(play, t).kind).not.toBe('miss');
        expect(++moves).toBeLessThanOrEqual(3);
      }
      expect(play.misses).toBe(misses);
    }
  });

  it('the second miss glows the butterfly card and counts one hint; a third adds none', () => {
    const play = hunting(['bee']);
    claim(play, 'bee');
    expect(play.glow).toBeNull();
    expect(claim(play, 'cant-tell')).toMatchObject({ kind: 'miss', glow: true });
    expect(play.glow).toEqual({ claim: 'butterfly' });
    expect(play.hints).toBe(1);
    expect(claim(play, 'bee')).toMatchObject({ kind: 'miss', glow: false });
    expect(play.hints).toBe(1);
    expect(requestHint(play)).toEqual({ target: { claim: 'butterfly' }, counted: false });
    expect(play.hints).toBe(1);
  });

  it('a requested hint counts once a round and nothing while a glow is up', () => {
    const play = startField('pollen');
    expect(requestHint(play)).toEqual({ target: { claim: 'cant-tell' }, counted: true });
    expect(requestHint(play)).toEqual({ target: { claim: 'cant-tell' }, counted: false });
    claim(play, 'cant-tell');
    expect(play.glow).toBeNull();
    expect(requestHint(play)).toEqual({ target: { shot: 'bee' }, counted: false });
    // The butterfly close-up decides it too: the bee spot's glow goes, and the next hint points at the card.
    shoot(play, 'butterfly');
    expect(play.glow).toBeNull();
    expect(requestHint(play)?.target).toEqual({ claim: 'butterfly' });
    expect(play.hints).toBe(1);
  });

  it('the ghost finger shows a photo that does not decide, then the deciding one, and never misses', () => {
    const play = startField('pollen');
    const path: FieldTarget[] = [];
    for (let t = fieldBotMove(play); t; t = fieldBotMove(play)) {
      path.push(t);
      expect(act(play, t).kind).not.toBe('miss');
    }
    expect(path).toEqual([
      { claim: 'cant-tell' },
      { shot: 'sunplate' },
      { shot: 'bee' },
      { claim: 'butterfly' },
    ]);
  });
});

describe('Field notes: level and voice', () => {
  it('is school only, appended after 15 (16, then 17)', () => {
    expect(planFor(FIELD_LEVEL).mode).toBe('field');
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      for (const level of [FIELD_LEVEL, FIELD_BOTH_LEVEL])
        expect(levelsInOrder(LEVELS[band]!)).not.toContain(level);
    expect(planFor(FIELD_BOTH_LEVEL)).toMatchObject({ mode: 'field', photos: 1, animals: 2 });
    expect(planFor(FIELD_LEVEL)).toMatchObject({ mode: 'field', photos: 1, animals: 2 });
    expect(LEVELS.school).toEqual({ min: 4, max: 17, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17] });
  });

  it('every line the level says is in voice.ts', () => {
    for (const id of FIELD_LINES) expect(VOICE, id).toHaveProperty([id]);
  });
});

/** Every order of the four close-ups. */
const orders = (xs: Shot[]): Shot[][] =>
  xs.length <= 1
    ? [xs]
    : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r]));

describe('Field notes 2: the both case', () => {
  it('every photo fits both ideas, none is informative, and every subset still fits both', () => {
    expect(both.truth).toBeNull();
    for (const [p, fit] of Object.entries(both.fits)) expect(fit, p).toEqual(['bee', 'butterfly']);
    for (const p of Object.keys(both.fits) as PhotoId[]) expect(informative(both, p), p).toBe(false);
    for (const shots of subsets())
      expect(stillFits(both, [...both.given, ...shots]), shots.join()).toEqual(['bee', 'butterfly']);
  });

  it("Can't tell in the hunt is still with three or fewer shots and finishes with all four", () => {
    for (const shots of subsets()) {
      const play = hunting(shots, 'both');
      const out = claim(play, 'cant-tell');
      if (shots.length < SHOTS.length) {
        expect(out, shots.join()).toEqual({ kind: 'still' });
        expect(play.step).toBe('hunt');
      } else {
        expect(out).toEqual({ kind: 'both' });
        expect(play.step).toBe('done');
      }
      expect(play.misses + play.hints).toBe(0);
    }
  });

  it("in pollen a deciding photo comes before the fourth shot, so Can't tell is never the both finish", () => {
    for (const order of orders(SHOTS)) {
      const play = hunting([], 'pollen');
      for (let i = 0; i < order.length; i++) {
        shoot(play, order[i]!);
        const decided = stillFits(pollen, play.photos).length === 1;
        if (i < SHOTS.length - 1 && order.slice(0, i + 1).some((s) => s === 'bee' || s === 'butterfly'))
          expect(decided).toBe(true);
      }
      expect(stillFits(pollen, play.photos)).toEqual(['butterfly']);
      const out = claim(play, 'cant-tell');
      expect(out.kind, order.join()).toBe('miss');
      expect(play.step).toBe('hunt');
    }
    // Before the fourth shot some deciding photo is always in.
    for (const order of orders(SHOTS))
      expect(order.slice(0, 3).some((s) => s === 'bee' || s === 'butterfly')).toBe(true);
  });

  it('every idea card in every reachable state is a free might, and misses stay 0', () => {
    const moves: FieldTarget[] = [...CLAIMS.map((c) => ({ claim: c })), ...SHOTS.map((s) => ({ shot: s }))];
    let frontier = [startField('both')];
    for (let depth = 0; depth < 7; depth++) {
      for (const p of frontier) {
        if (p.step === 'done') continue;
        for (const idea of ['bee', 'butterfly'] as const) {
          const copy = structuredClone(p);
          expect(claim(copy, idea)).toEqual({ kind: 'might', idea });
          expect(copy.step).toBe(p.step);
          expect(copy.misses).toBe(0);
        }
      }
      frontier = frontier.flatMap((p) =>
        moves.map((m) => {
          const next = structuredClone(p);
          act(next, m);
          expect(next.misses).toBe(0);
          return next;
        }),
      );
      // Keep the search small: distinct states only.
      const seen = new Map(frontier.map((p) => [JSON.stringify(p), p]));
      frontier = [...seen.values()];
    }
  });

  it('following the hint target finishes in six moves from the start, and from anywhere in the shots missing plus claims', () => {
    const play = startField('both');
    const path: FieldTarget[] = [];
    while (play.step !== 'done') {
      const t = hintAction(play)!;
      path.push(t);
      expect(act(play, t).kind).not.toBe('miss');
    }
    expect(path).toEqual([
      { claim: 'cant-tell' },
      { shot: 'bee' },
      { shot: 'butterfly' },
      { shot: 'sunplate' },
      { shot: 'pods' },
      { claim: 'cant-tell' },
    ]);
    expect(play.misses + play.hints).toBe(0);

    const moves: FieldTarget[] = [...CLAIMS.map((c) => ({ claim: c })), ...SHOTS.map((s) => ({ shot: s }))];
    let frontier = [startField('both')];
    const all = [...frontier];
    for (let d = 0; d < 4; d++) {
      frontier = frontier.flatMap((p) =>
        moves.map((m) => {
          const n = structuredClone(p);
          act(n, m);
          return n;
        }),
      );
      all.push(...frontier);
    }
    for (const start of all.filter((p) => p.step !== 'done')) {
      const p = structuredClone(start);
      const missing = SHOTS.filter((s) => !p.photos.includes(s)).length;
      const limit = missing + (p.step === 'first' ? 2 : 1);
      let n = 0;
      while (p.step !== 'done') {
        expect(act(p, hintAction(p)!).kind).not.toBe('miss');
        expect(++n).toBeLessThanOrEqual(limit);
      }
      expect(p.misses).toBe(0);
    }
  });

  it('a requested hint counts once a round and nothing while a glow is up; a taken spot clears its glow', () => {
    const play = startField('both');
    expect(requestHint(play)).toEqual({ target: { claim: 'cant-tell' }, counted: true });
    expect(requestHint(play)).toEqual({ target: { claim: 'cant-tell' }, counted: false });
    claim(play, 'cant-tell');
    expect(play.glow).toBeNull();
    expect(requestHint(play)).toEqual({ target: { shot: 'bee' }, counted: false });
    expect(requestHint(play)).toEqual({ target: { shot: 'bee' }, counted: false });
    shoot(play, 'bee');
    expect(play.glow).toBeNull();
    expect(requestHint(play)).toEqual({ target: { shot: 'butterfly' }, counted: false });
    // Another spot taken leaves the glow on its own spot.
    shoot(play, 'pods');
    expect(play.glow).toEqual({ shot: 'butterfly' });
    shoot(play, 'butterfly');
    shoot(play, 'sunplate');
    expect(requestHint(play)).toEqual({ target: { claim: 'cant-tell' }, counted: false });
    expect(play.hints).toBe(1);
    expect(play.misses).toBe(0);
  });

  it('the ghost finger tours the magnifier, sunplate, bee, butterfly, pods, magnifier without a miss', () => {
    const play = startField('both');
    const path: FieldTarget[] = [];
    for (let t = fieldBotMove(play); t; t = fieldBotMove(play)) {
      path.push(t);
      expect(act(play, t).kind).not.toBe('miss');
    }
    expect(path).toEqual([
      { claim: 'cant-tell' },
      { shot: 'sunplate' },
      { shot: 'bee' },
      { shot: 'butterfly' },
      { shot: 'pods' },
      { claim: 'cant-tell' },
    ]);
  });
});

describe('Field notes 2: the draw, ranges and voice', () => {
  it('level 16 is always pollen; level 17 draws both cases across seeds 1-100, each at least 30 times', () => {
    const count: Record<FieldCaseId, number> = { pollen: 0, both: 0 };
    for (let seed = 1; seed <= 100; seed++) {
      expect(fieldCaseFor(FIELD_LEVEL, new Rng(seed))).toBe('pollen');
      count[fieldCaseFor(FIELD_BOTH_LEVEL, new Rng(seed))]++;
      // Same seed, same draw.
      expect(fieldCaseFor(FIELD_BOTH_LEVEL, new Rng(seed))).toBe(
        fieldCaseFor(FIELD_BOTH_LEVEL, new Rng(seed)),
      );
    }
    expect(count.pollen).toBeGreaterThanOrEqual(30);
    expect(count.both).toBeGreaterThanOrEqual(30);
  });

  it('level 16 keeps its case data and only school gained 17', () => {
    expect(pollen).toMatchObject({
      given: ['g1', 'g2'],
      truth: 'butterfly',
      beePurple: false,
      ask: 'fieldnotes.ask',
    });
    expect(pollen.fits.bee).toEqual(['butterfly']);
    expect(pollen.fits.butterfly).toEqual(['butterfly']);
    expect(LEVELS.school!.order!.slice(0, -1)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16]);
    expect(LEVELS.school!.order!.at(-1)).toBe(FIELD_BOTH_LEVEL);
  });

  it('every line level 17 says, for either case, is in voice.ts', () => {
    for (const id of [...FIELD_BOTH_LINES, ...FIELD_LINES, both.ask, pollen.ask])
      expect(VOICE, id).toHaveProperty([id]);
  });
});
