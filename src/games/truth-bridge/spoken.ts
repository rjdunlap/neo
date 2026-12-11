/**
 * Truth Bridge's spoken sentences, misses and hints for every board in its pools. Working them out takes a few hundred
 * milliseconds, so they are written once into `spoken-lines.ts` (the quality pass, 2026-11-28: this used to run at boot
 * on every device). `spoken.test.ts` fails when that file is stale; `npm run game-docs` rewrites it.
 */
import {
  NAMES,
  PLANKS,
  POOL_IDS,
  check,
  splitters,
  reply,
  type Asked,
  code,
  hintFor,
  hintLine,
  kindWord,
  markings,
  missLine,
  pool,
  sentenceLine,
  solutions,
  suppositionWords,
  title,
  words,
  type Board,
  type Domain,
  type Kind,
  type Name,
  type Step,
} from './logic.ts';

type Lines = Record<string, string[]>;

function seatings(seats: number): Name[][] {
  const choices: Name[][] = [];
  for (const first of NAMES)
    for (const second of NAMES) {
      if (first === second) continue;
      if (seats === 2) choices.push([first, second]);
      else choices.push([first, second, NAMES.find((n) => n !== first && n !== second)!]);
    }
  return choices;
}

const cast = { 2: seatings(2), 3: seatings(3) };

const quoted = (sentenceCode: string) => `“${words(sentenceCode).slice(0, -1)}”`;

function explainMiss(board: Board, speaker: number, kind: Kind) {
  const name = title(board.seats[speaker]);
  const said = quoted(code(board.pattern[speaker], speaker, board.seats));
  return `${name} is marked ${kindWord(kind)}. With these marks, ${name}’s words, ${said}, are ${kind === 'straight' ? 'not so' : 'so'}.`;
}

function explainHint(board: Board, step: Step, asked: Asked | null) {
  if (step.asked && asked && 'seat' in step)
    return `${title(board.seats[asked.seat])} answered “${asked.answer ? 'Yes' : 'No'}.” That settles ${title(board.seats[step.seat])}: ${kindWord(step.kind)}.`;
  if (step.suppose) return suppositionWords(board, step);
  const speaker = title(board.seats[step.speaker]);
  const said = quoted(code(board.pattern[step.speaker], step.speaker, board.seats));
  if ('plank' in step) return `${speaker}’s words, ${said}, leave the ${step.plank} plank as the sound one.`;
  const name = title(board.seats[step.seat]);
  return `${speaker}’s words, ${said}, settle ${name}: ${name} ${step.kind === 'straight' ? 'speaks straight' : step.kind === 'topsy' ? 'is Topsy' : 'goes either way'}.`;
}

/** Compute findings once per pattern. Every wrong or blank mark is equivalent to unknown for a hint. */
export function spokenLines(): Lines {
  const out: Lines = {};
  for (const id of POOL_IDS) {
    for (const pattern of pool(id)) {
      const seats = pattern.length as 2 | 3;
      const oneEach = id === 'either';
      const sols = solutions(pattern, oneEach);
      // A level 6 board may hold either way that fits; the questions that split them may be asked of either.
      const truths = id === 'question' ? [0, 1] : [0];
      for (const at of truths) {
        const solution = sols[at];
        const other = id === 'question' ? { other: sols[1 - at] } : {};
        const board: Board = {
          pattern,
          solution,
          seats: cast[seats][0],
          ...(oneEach ? { oneEach } : {}),
          ...other,
        };
        const asks: (Asked | null)[] = board.other
          ? splitters(solution.kinds, board.other.kinds).map(({ q, seat }) => ({
              q,
              seat,
              answer: reply(q, seat, solution.kinds),
            }))
          : [null];
        addLines(out, board, asks);
      }
    }
  }
  return out;
}

function addLines(out: Lines, board: Board, asks: readonly (Asked | null)[]) {
  const { pattern, solution, oneEach } = board;
  const seats = pattern.length as 2 | 3;
  const planks = solution.plank ? PLANKS : [null];
  const misses = new Set<`${number}:${Kind}`>();
  for (const marks of markings(seats, oneEach))
    for (const plank of planks) {
      const verdict = check(board, marks, plank);
      if (verdict.kind === 'wrong') misses.add(`${verdict.speaker}:${marks[verdict.speaker]}`);
    }
  const starts = solution.kinds.reduce<Domain[][]>(
    (states, kind) =>
      states.flatMap((marks) => [
        [...marks, null],
        [...marks, kind],
      ]),
    [[]],
  );
  const hints = new Map<string, [Step, Asked | null]>();
  for (const asked of asks)
    for (const marks of starts)
      for (const plank of new Set([null, solution.plank])) {
        const hint = hintFor(board, marks, plank, asked);
        if (hint) hints.set(hintLine(board, hint, asked), [hint, asked]);
      }
  for (const names of cast[seats]) {
    const named = { ...board, seats: names };
    pattern.forEach((statement, speaker) => {
      out[sentenceLine(named, speaker)] ??= [words(code(statement, speaker, names))];
    });
    for (const miss of misses) {
      const [seat, kind] = miss.split(':') as [string, Kind];
      const speaker = Number(seat);
      out[missLine(named, speaker, kind)] ??= [explainMiss(named, speaker, kind)];
    }
    for (const [hint, asked] of hints.values())
      out[hintLine(named, hint, asked)] ??= [explainHint(named, hint, asked)];
  }
}
