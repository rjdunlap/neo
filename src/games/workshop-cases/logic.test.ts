import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { rangeFor } from '../../progress/difficulty';
import {
  CASES,
  CaseRound,
  LEVELS,
  PARTS,
  SOCKETS,
  applyStep,
  blame,
  casesAt,
  describeLevel,
  evalCase,
  gadgetKey,
  minParts,
  naiveAssemblies,
  nextHintStep,
  partCount,
  passingDesigns,
  runTrack,
  type Case,
  type Gadget,
  type PartId,
} from './logic';

/** Every cart over the case's tray, distinct parts, any socket (wrong sockets included), sockets may stay empty. */
function allCarts(c: Case): Gadget[] {
  const opts: (PartId | undefined)[] = [undefined, ...c.tray];
  const out: Gadget[] = [];
  for (const u of opts)
    for (const t of opts)
      for (const f of opts) {
        const used = [u, t, f].filter(Boolean);
        if (new Set(used).size !== used.length) continue;
        out.push({ ...(u ? { under: u } : {}), ...(t ? { top: t } : {}), ...(f ? { front: f } : {}) });
      }
  return out;
}

const tick = (row: boolean[]) => row.map((b) => (b ? '✓' : '✗')).join(' ');

describe('the authored cases', () => {
  it('six cases, two per level, four distinct conditions and six distinct tray parts each', () => {
    expect(CASES.map((c) => c.id)).toEqual(['1a', '1b', '2a', '2b', '3a', '3b']);
    for (const level of [1, 2, 3]) expect(casesAt(level)).toHaveLength(2);
    for (const c of CASES) {
      expect(new Set(c.conditions).size, c.id).toBe(4);
      expect(new Set(c.tray).size, c.id).toBe(6);
      // Levels 2 and up carry the gate; level 1 never does.
      expect(c.conditions.includes('gate'), c.id).toBe(c.level === 2 || c.id === '3b');
    }
  });

  it('derive the definition’s results table from the prototypes', () => {
    const want: Record<string, string[]> = {
      '1a': ['✓ ✗ ✓ ✗', '✗ ✓ ✗ ✓', '✗ ✗ ✗ ✓'],
      '1b': ['✓ ✓ ✗ ✗', '✗ ✗ ✓ ✓', '✓ ✗ ✗ ✓'],
      '2a': ['✓ ✓ ✗ ✗', '✗ ✓ ✓ ✗', '✓ ✗ ✓ ✓'],
      '2b': ['✓ ✓ ✓ ✗', '✓ ✗ ✓ ✗', '✗ ✓ ✓ ✓'],
      '3a': ['✓ ✗ ✓ ✗', '✗ ✓ ✗ ✓', '✓ ✗ ✗ ✓'],
      '3b': ['✓ ✓ ✗ ✗', '✓ ✗ ✓ ✓', '✗ ✗ ✓ ✓'],
    };
    for (const c of CASES)
      expect(
        c.prototypes.map((p) => tick(evalCase(p.gadget, c.conditions).row)),
        c.id,
      ).toEqual(want[c.id]);
  });

  it('no prototype already passes, and every condition is won by some prototype', () => {
    for (const c of CASES) {
      const rows = c.prototypes.map((p) => evalCase(p.gadget, c.conditions));
      expect(
        rows.some((r) => r.passesAll),
        c.id,
      ).toBe(false);
      c.conditions.forEach((_, i) =>
        expect(
          rows.some((r) => r.row[i]),
          `${c.id} column ${i}`,
        ).toBe(true),
      );
    }
  });

  it('copying each condition’s winning part always fails at least one condition', () => {
    for (const c of CASES) {
      const naive = naiveAssemblies(c.prototypes, c.conditions);
      expect(naive.length, c.id).toBeGreaterThan(0);
      for (const g of naive)
        expect(evalCase(g, c.conditions).passesAll, `${c.id} ${gadgetKey(g)}`).toBe(false);
    }
  });

  it('level 1 forces a socket clash, level 2 a tall winner under the gate', () => {
    for (const c of CASES) {
      const naive = naiveAssemblies(c.prototypes, c.conditions);
      if (c.level === 1) {
        // Two winners want one socket: more than one naive cart.
        expect(naive.length, c.id).toBeGreaterThan(1);
      }
      if (c.level === 2) {
        // A copy that covers every other job is stopped by the gate, and at least one copy covers them.
        const jobs = c.conditions.filter((k) => k !== 'gate');
        const complete = naive.filter((g) => evalCase(g, jobs).passesAll);
        expect(complete.length, c.id).toBeGreaterThan(0);
        for (const g of complete)
          expect(evalCase(g, ['gate']).passesAll, `${c.id} ${gadgetKey(g)}`).toBe(false);
      }
    }
  });

  it('match the definition’s passing designs, all built from the tray', () => {
    const keys = (c: Case) => passingDesigns(c.tray, c.conditions).map(gadgetKey).sort();
    expect(keys(CASES[0])).toEqual(['paddles/umbrella/lantern']);
    expect(keys(CASES[1])).toEqual(['wheels/stormhood/prow']);
    expect(keys(CASES[2])).toEqual(['rollers/lid/lantern']);
    expect(keys(CASES[3])).toEqual(['skids/lid/-', 'skids/lid/float'].sort());
    for (const c of CASES.slice(4)) {
      const designs = passingDesigns(c.tray, c.conditions);
      expect(minParts(c), c.id).toBe(2);
      expect(
        designs.some((d) => partCount(d) === 3),
        c.id,
      ).toBe(true);
    }
    expect(
      passingDesigns(CASES[4].tray, CASES[4].conditions)
        .filter((d) => partCount(d) === 2)
        .map(gadgetKey),
    ).toEqual(['paddles/stormhood/-']);
    expect(
      passingDesigns(CASES[5].tray, CASES[5].conditions)
        .filter((d) => partCount(d) === 2)
        .map(gadgetKey),
    ).toEqual(['rollers/stormhood/-']);
  });

  it('the exhaustive enumeration agrees with passingDesigns', () => {
    for (const c of CASES) {
      const brute = allCarts(c)
        .filter((g) => evalCase(g, c.conditions).passesAll)
        .map(gadgetKey)
        .sort();
      expect(passingDesigns(c.tray, c.conditions).map(gadgetKey).sort(), c.id).toEqual(brute);
    }
  });

  it('a part works only in its own socket; the flag works nowhere; the gate rejects any tall part anywhere', () => {
    expect(evalCase({ top: 'wheels' }, ['bump']).passesAll).toBe(false);
    expect(evalCase({ under: 'wheels' }, ['bump']).passesAll).toBe(true);
    for (const s of SOCKETS)
      expect(evalCase({ [s]: 'flag' }, ['bump', 'puddle', 'rain', 'dark']).row.some(Boolean)).toBe(false);
    for (const p of Object.keys(PARTS) as PartId[])
      for (const s of SOCKETS) expect(evalCase({ [s]: p }, ['gate']).passesAll).toBe(!PARTS[p].tall);
  });
});

describe('the track', () => {
  it('stops at the first failing condition, blaming a tall part at the gate', () => {
    const run = runTrack({ under: 'wheels', top: 'lid', front: 'lantern' }, CASES[2].conditions);
    expect(run).toMatchObject({ ok: false, condition: 'gate', socket: 'under', part: 'wheels' });
    expect(runTrack({ under: 'rollers', top: 'lid', front: 'lantern' }, CASES[2].conditions)).toEqual({
      ok: true,
    });
    expect(runTrack({}, CASES[0].conditions)).toMatchObject({
      ok: false,
      at: 0,
      condition: 'bump',
      socket: 'under',
    });
  });
});

describe('blame', () => {
  it('points at a socket where a tray part does the failed job, never at a part already right', () => {
    for (const c of CASES)
      for (const g of allCarts(c)) {
        const run = runTrack(g, c.conditions);
        if (run.ok || run.condition === 'gate') continue;
        const s = blame(g, c, run.condition);
        expect(
          c.tray.some((p) => PARTS[p].socket === s && PARTS[p].fixes.includes(run.condition)),
          `${c.id} ${gadgetKey(g)}`,
        ).toBe(true);
      }
  });

  it('a lantern-less 1a cart is pointed at the front, and the gate at the tall part', () => {
    expect(blame({ under: 'paddles', top: 'umbrella' }, CASES[0], 'dark')).toBe('front');
    expect(blame({ under: 'wheels', top: 'stormhood' }, CASES[1], 'puddle')).toBe('front');
    expect(blame({ under: 'rollers', top: 'umbrella' }, CASES[2], 'gate')).toBe('top');
  });

  it('a round’s Try carries the blamed socket and what sits there', () => {
    const r = new CaseRound(1, new Rng(1), true);
    r.set('under', 'paddles');
    r.set('top', 'umbrella');
    expect(r.tryRun()).toMatchObject({ ok: false, condition: 'dark', socket: 'front', part: null });
  });
});

describe('hints', () => {
  it('from every cart, each step moves closer and reaches a passing cart in at most three', () => {
    for (const c of CASES) {
      for (const start of allCarts(c)) {
        let g = start;
        let steps = 0;
        for (let s = nextHintStep(g, c); s; s = nextHintStep(g, c)) {
          if (s.part) expect(c.tray, c.id).toContain(s.part);
          const next = applyStep(g, s);
          expect(gadgetKey(next), `${c.id} stalls at ${gadgetKey(g)}`).not.toBe(gadgetKey(g));
          g = next;
          steps++;
          expect(steps, `${c.id} from ${gadgetKey(start)}`).toBeLessThanOrEqual(3);
        }
        expect(evalCase(g, c.conditions).passesAll, `${c.id} from ${gadgetKey(start)}`).toBe(true);
      }
    }
  });

  it('keeps parts that are already right', () => {
    const c = CASES[0];
    const s = nextHintStep({ under: 'wheels', top: 'umbrella', front: 'lantern' }, c);
    expect(s).toEqual({ socket: 'under', part: 'paddles' });
  });

  it('level 3 prefers the two-part cart from an empty bench', () => {
    let g: Gadget = {};
    for (let s = nextHintStep(g, CASES[4]); s; s = nextHintStep(g, CASES[4])) g = applyStep(g, s);
    expect(gadgetKey(g)).toBe('paddles/stormhood/-');
  });
});

describe('a round', () => {
  it('round one of a demonstration plays the authored a case in table order', () => {
    for (const level of [1, 2, 3]) {
      const r = new CaseRound(level, new Rng(7), true);
      expect(r.c.id).toBe(`${level}a`);
      expect(r.tray).toEqual(r.c.tray);
      expect(r.rows.map((x) => x.proto)).toEqual(r.c.prototypes);
    }
  });

  it('seeds both cases of a level, with three different neighbors and a shuffled tray of the same parts', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const r = new CaseRound(2, new Rng(seed));
      seen.add(r.c.id);
      expect(new Set(r.rows.map((x) => x.neighbor.name)).size).toBe(3);
      expect([...r.tray].sort()).toEqual([...r.c.tray].sort());
    }
    expect([...seen].sort()).toEqual(['2a', '2b']);
  });

  it('a failing Give counts once per distinct cart; Try never counts', () => {
    const r = new CaseRound(1, new Rng(1), true);
    r.set('under', 'wheels');
    r.tryRun();
    r.tryRun();
    expect(r.misses).toBe(0);
    expect(r.give()).toMatchObject({ kind: 'fail', counted: true });
    expect(r.give()).toMatchObject({ kind: 'fail', counted: false });
    expect(r.misses).toBe(1);
    r.set('under', 'float');
    const second = r.give();
    expect(second).toMatchObject({ kind: 'fail', counted: true, glowNow: true });
    expect([r.misses, r.hints, r.glowing]).toEqual([2, 1, true]);
    // After the glow, a new failing Give installs the next helpful part.
    r.set('under', null);
    r.set('top', 'flag');
    const third = r.give();
    expect(third.kind === 'fail' && third.supported).toBeTruthy();
    expect([r.misses, r.hints]).toEqual([3, 2]);
  });

  it('the Hint button installs parts until the cart passes; start again keeps the tally', () => {
    const r = new CaseRound(3, new Rng(3), true);
    r.set('front', 'lantern');
    r.give();
    r.restart();
    expect(r.bench).toEqual({});
    expect(r.misses).toBe(1);
    while (r.install());
    expect(r.give()).toEqual({ kind: 'pass', parts: 2, fewest: true });
    expect(r.hints).toBe(2);
    expect(r.finished).toBe(true);
  });

  it('a three-part pass at level 3 is a pass, just not the fewest', () => {
    const r = new CaseRound(3, new Rng(3), true);
    r.set('under', 'paddles');
    r.set('top', 'umbrella');
    r.set('front', 'lantern');
    expect(r.give()).toEqual({ kind: 'pass', parts: 3, fewest: false });
    expect([r.misses, r.hints]).toEqual([0, 0]);
  });

  it('moving a part into a new socket takes it out of the old one', () => {
    const r = new CaseRound(1, new Rng(1), true);
    r.set('under', 'float');
    r.set('front', 'float');
    expect(r.bench).toEqual({ front: 'float' });
  });
});

describe('levels', () => {
  it('school plays 1–2, grown-ups 1–3, each described', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 1, max: 2 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 3 });
    for (const l of [1, 2, 3]) expect(describeLevel(l).length).toBeGreaterThan(10);
  });
});
