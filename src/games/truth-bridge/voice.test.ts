import { expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import {
  KINDS,
  TWO_KINDS,
  NAMES,
  PLANKS,
  POOL_IDS,
  QUESTION_IDS,
  check,
  questionHintFor,
  reply,
  splits,
  type Asked,
  hintFor,
  hintLine,
  missLine,
  pool,
  sentenceLine,
  solutions,
  type Board,
  type Domain,
  type Kind,
  type Name,
} from './logic';
import { VOICE } from './voice';

const seatings = (seats: number): Name[][] => {
  const out: Name[][] = [];
  const go = (sofar: Name[]) => {
    if (sofar.length === seats) out.push(sofar);
    else for (const name of NAMES) if (!sofar.includes(name)) go([...sofar, name]);
  };
  go([]);
  return out;
};

/** Every line id the level pools can ask for: each board, seating and mark state. */
function produced() {
  const ids = new Set<string>();
  for (const id of POOL_IDS)
    for (const pattern of pool(id)) {
      if (id === 'question') {
        askedLines(pattern, ids);
        continue;
      }
      const oneEach = id === 'either';
      const solution = solutions(pattern, oneEach)[0];
      const states = pattern.reduce<Domain[][]>(
        (all) => all.flatMap((m) => [null, ...(oneEach ? KINDS : TWO_KINDS)].map((d) => [...m, d])),
        [[]],
      );
      for (const seats of seatings(pattern.length)) {
        const board: Board = { seats, pattern, solution, ...(oneEach ? { oneEach } : {}) };
        pattern.forEach((_, seat) => ids.add(sentenceLine(board, seat)));
        for (const marks of states)
          for (const plank of solution.plank ? [null, ...PLANKS] : [null]) {
            const verdict = check(board, marks, plank);
            if (verdict.kind === 'blank') ids.add(`bridge.blank.${seats[verdict.seat]}`);
            if (verdict.kind === 'choose-plank') ids.add('bridge.blank.plank');
            if (verdict.kind === 'need-one-each') ids.add('bridge.miss.one-each');
            if (verdict.kind === 'wrong')
              ids.add(missLine(board, verdict.speaker, marks[verdict.speaker] as Kind));
            const hint = hintFor(board, marks, plank);
            if (hint) ids.add(hintLine(board, hint));
          }
      }
    }
  return ids;
}

const yn = (answer: boolean) => (answer ? 'yes' : 'no');

/** Level 6: each way as the true one, every question asked of every islander, then every mark state once answered. */
function askedLines(pattern: Board['pattern'], ids: Set<string>) {
  const [a, b] = solutions(pattern);
  const states = pattern.reduce<Domain[][]>(
    (all) => all.flatMap((m) => [null, ...TWO_KINDS].map((d) => [...m, d])),
    [[]],
  );
  for (const [solution, other] of [
    [a, b],
    [b, a],
  ]) {
    const base: Board = { seats: [...NAMES], pattern, solution, other };
    // Worked out by seat once, then named for every seating.
    const found: ((board: Board) => string)[] = [];
    const ask = questionHintFor(base)!;
    found.push((board) => `bridgeask.qhint.${board.seats[ask.seat]}.${ask.q}`);
    for (const q of QUESTION_IDS)
      for (const seat of [0, 1, 2]) {
        const answer = reply(q, seat, solution.kinds);
        if (!splits(base, q, seat)) {
          found.push((board) => `bridgeask.qmiss.${board.seats[seat]}.${yn(answer)}`);
          continue;
        }
        const asked: Asked = { q, seat, answer };
        found.push(() => `bridgeask.reply.${yn(answer)}`);
        for (const marks of states) {
          const verdict = check(base, marks, null, asked);
          if (verdict.kind === 'blank') found.push((board) => `bridge.blank.${board.seats[verdict.seat]}`);
          if (verdict.kind === 'wrong')
            found.push((board) => missLine(board, verdict.speaker, marks[verdict.speaker] as Kind));
          if (verdict.kind === 'wrong-answer')
            found.push((board) => `bridgeask.amiss.${board.seats[seat]}.${marks[seat]}.${yn(answer)}`);
          const hint = hintFor(base, marks, null, asked);
          if (hint) found.push((board) => hintLine(board, hint, asked));
        }
      }
    for (const seats of seatings(3)) {
      const board = { ...base, seats };
      pattern.forEach((_, seat) => ids.add(sentenceLine(board, seat)));
      for (const make of found) ids.add(make(board));
    }
  }
}

it('has a spoken line for every sentence, miss and hint the pools can produce, and no unused lines', () => {
  const fixed = [
    'game.truth-bridge',
    'bridge.start',
    'bridge.start.planks',
    'bridge.start.either',
    'bridge.miss.one-each',
    'bridge.topsy',
    'bridge.next',
    'bridge.hint.done',
    'bridge.done',
    'bridgeask.start',
    'bridgeask.blank.question',
    'bridgeask.blank.asker',
  ];
  const want = new Set([...produced(), ...fixed]);
  const have = Object.keys(VOICE);
  expect([...want].filter((id) => !have.includes(id))).toEqual([]);
  expect(have.filter((id) => !want.has(id))).toEqual([]);
  expect([...want].filter((id) => id.startsWith('bridge.s.'))).toHaveLength(46);
  expect([...want].some((id) => id.startsWith('bridge.hint.') && id.endsWith('.either'))).toBe(true);
  expect([...want].some((id) => id.startsWith('bridge.try.'))).toBe(true);
  expect([...want].some((id) => id.startsWith('bridge.hint.') && id.endsWith('.plank.left'))).toBe(true);
});

it('keeps every line whole, with no slot, so each one gets a rendered clip, and puts them in the script', () => {
  for (const [id, variants] of Object.entries(VOICE)) {
    expect(variants, id).toHaveLength(1);
    expect(variants[0], id).not.toMatch(/[{}]/);
    expect((SCRIPT as Record<string, string[]>)[id], id).toEqual(variants);
  }
});

it('explains a miss with what is on screen', () => {
  expect((VOICE as Record<string, string[]>)['bridge.miss.duck.straight.mine.bear.same']).toEqual([
    'Duck is marked Straight. With these marks, Duck’s words, “Bear is my kind”, are not so.',
  ]);
  expect((VOICE as Record<string, string[]>)['bridge.hint.bear.some.duck.topsy']).toEqual([
    'Bear’s words, “At least one of us is Topsy”, settle Duck: Duck is Topsy.',
  ]);
});
