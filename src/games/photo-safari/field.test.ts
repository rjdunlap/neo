import { describe, expect, it } from 'vitest';
import { VOICE } from './voice';
import {
  claim,
  CLAIMS,
  FIELD_CASE,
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
  type FieldPlay,
  type FieldTarget,
  type PhotoId,
  type Shot,
} from './logic';

/** Every subset of the four close-ups, in a fixed order. */
const subsets = (): Shot[][] =>
  Array.from({ length: 1 << SHOTS.length }, (_, m) => SHOTS.filter((_, i) => m & (1 << i)));

const act = (play: FieldPlay, t: FieldTarget) => ('claim' in t ? claim(play, t.claim) : shoot(play, t.shot));

/** A play in hunt with these photos taken. */
function hunting(shots: Shot[]): FieldPlay {
  const play = startField();
  claim(play, 'cant-tell');
  for (const s of shots) shoot(play, s);
  return play;
}

describe('Field notes: the case', () => {
  it('every photo fits the true idea, and exactly the two close-ups of the friends decide', () => {
    for (const [p, fit] of Object.entries(FIELD_CASE.fits)) expect(fit, p).toContain(FIELD_CASE.truth);
    expect((Object.keys(FIELD_CASE.fits) as PhotoId[]).filter(informative).sort()).toEqual([
      'bee',
      'butterfly',
    ]);
  });

  it('any set holding the bee or butterfly close-up leaves only the butterfly; the others leave both', () => {
    for (const shots of subsets()) {
      const fit = stillFits([...FIELD_CASE.given, ...shots]);
      const decides = shots.includes('bee') || shots.includes('butterfly');
      expect(fit, shots.join()).toEqual(decides ? ['butterfly'] : ['bee', 'butterfly']);
    }
  });
});

describe('Field notes: claims and photos', () => {
  it("Can't tell first moves to the hunt and counts nothing; an idea first is free and stays", () => {
    for (const idea of ['bee', 'butterfly'] as const) {
      const play = startField();
      expect(claim(play, idea)).toEqual({ kind: 'might', idea });
      expect(play.step).toBe('first');
      expect(play.misses + play.hints).toBe(0);
    }
    const play = startField();
    expect(claim(play, 'cant-tell')).toEqual({ kind: 'cant' });
    expect(play.step).toBe('hunt');
    expect(play.misses + play.hints).toBe(0);
  });

  it('before a deciding photo every claim is free and none finishes; the sunplate and pods change nothing', () => {
    for (const shots of [[], ['sunplate'], ['pods'], ['sunplate', 'pods']] as Shot[][]) {
      const play = hunting(shots);
      expect(stillFits(play.photos)).toEqual(['bee', 'butterfly']);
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
    const play = startField();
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
    let frontier = [startField()];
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
    const play = startField();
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
    const play = startField();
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
  it('is school only, appended after 15', () => {
    expect(planFor(FIELD_LEVEL).mode).toBe('field');
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(LEVELS[band]!.max).toBeLessThan(FIELD_LEVEL);
    expect(LEVELS.school).toEqual({ min: 4, max: 16, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16] });
  });

  it('every line the level says is in voice.ts', () => {
    for (const id of FIELD_LINES) expect(VOICE, id).toHaveProperty([id]);
  });
});
