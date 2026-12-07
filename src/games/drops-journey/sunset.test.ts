import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { uprightProblems, UPRIGHT_SCREENS } from '../upright-check';
import { dropsJourney } from './index';
import { LEVELS } from './logic';
import { sunsetLayout } from './sunset-layout';
import {
  SUNSET_BOARDS,
  SUNSET_CARDS,
  assignSunset,
  checkSunset,
  dealSunset,
  finishSunset,
  finishSunsetReveal,
  hintSunset,
  newSunsetRound,
  replaySunset,
  restartSunset,
} from './sunset-logic';

const firstCards = ['rain-cloud', 'cold-snow', 'river-mouth', 'deep-ground'] as const;

// The definition's pictured outcomes, independent of the implementation's answer table.
const solutions = {
  'rain-cloud': 'moves',
  'river-mouth': 'moves',
  'cold-snow': 'stays',
  'thawing-snow': 'moves',
  'deep-ground': 'stays',
  'deep-sea': 'stays',
} as const satisfies Record<keyof typeof SUNSET_CARDS, 'moves' | 'stays'>;

const expectedBoards = {
  mountain: firstCards,
  thaw: ['thawing-snow', 'river-mouth', 'deep-ground', 'deep-sea'],
  'two-peaks': ['rain-cloud', 'thawing-snow', 'cold-snow', 'deep-sea'],
} as const satisfies Record<keyof typeof SUNSET_BOARDS, readonly (keyof typeof solutions)[]>;

const boardIds = ['mountain', 'thaw', 'two-peaks'] as const;
type Round = ReturnType<typeof newSunsetRound>;
type Shelf = ReturnType<typeof newSunsetRound>['assignments'][number];

function place(round: Round, shelves: readonly Shelf[]) {
  return shelves.reduce<Round>(
    (current, shelf, index) => (shelf === null ? current : assignSunset(current, index, shelf)),
    round,
  );
}

const inverse = (shelf: NonNullable<Shelf>): NonNullable<Shelf> => (shelf === 'moves' ? 'stays' : 'moves');
const answersFor = (round: Round) => round.cards.map((card) => solutions[card]);

describe('Drop’s Journey: Where it waits', () => {
  it('opens at school level 5 (level 6 follows it) and uses the authored afternoon outcomes', () => {
    expect(LEVELS).toEqual({
      preschool: { min: 1, max: 1 },
      prek: { min: 1, max: 2 },
      school: { min: 2, max: 6 },
    });
    expect(dropsJourney.describeLevel(5)).toMatch(/Where it waits/i);

    for (const [card, data] of Object.entries(SUNSET_CARDS))
      expect(data.shelf).toBe(solutions[card as keyof typeof solutions]);
    for (const board of boardIds) {
      const cards = SUNSET_BOARDS[board];
      expect([...cards].sort()).toEqual([...expectedBoards[board]].sort());
      expect(new Set(cards).size).toBe(4);
      expect(cards.map((card) => solutions[card]).sort()).toEqual(['moves', 'moves', 'stays', 'stays']);
    }

    const ice = SUNSET_CARDS['cold-snow'];
    const melt = SUNSET_CARDS['thawing-snow'];
    expect(ice.place).toBe(melt.place);
    expect(ice.label).not.toBe(melt.label);
    expect(ice.clue).not.toBe(melt.clue);
    expect(ice.outcome).not.toBe(melt.outcome);
    expect(ice.shelf).not.toBe(melt.shelf);
  });

  it('deals the same authored start by seed, with a preview that leaves the live deal alone', () => {
    function dealAfterPreview(seed: number) {
      const previous = {};
      const rng = new Rng(seed);
      const preview = dealSunset(rng, previous, true);
      expect(preview).toMatchObject({ board: 'mountain', cards: firstCards, next: previous });
      return dealSunset(rng, preview.next);
    }
    for (let seed = 1; seed <= 30; seed++) {
      expect(dealSunset(new Rng(seed), {})).toMatchObject({ board: 'mountain', cards: firstCards });
      expect(dealAfterPreview(seed)).toEqual(dealSunset(new Rng(seed), {}));
    }
    const current = dealSunset(new Rng(3), {}).next;
    expect(dealSunset(new Rng(3), current, true)).toMatchObject({
      board: 'mountain',
      cards: firstCards,
      next: current,
    });
  });

  it('seed-shuffles complete three-board blocks and card order without back-to-back repeats', () => {
    const orders = new Map(boardIds.map((board) => [board, new Set<string>()]));
    const blockOrders = new Set<string>();

    function rounds(seed: number) {
      let previous: Parameters<typeof dealSunset>[1] = {};
      return Array.from({ length: 13 }, (_, index) => {
        const deal = dealSunset(new Rng(seed * 31 + index), previous);
        previous = deal.next;
        return { board: deal.board, cards: deal.cards };
      });
    }

    for (let seed = 1; seed <= 100; seed++) {
      const live = rounds(seed);
      expect(rounds(seed)).toEqual(live);
      expect(live[0]).toEqual({ board: 'mountain', cards: firstCards });
      for (const [index, { board, cards }] of live.entries()) {
        expect([...cards].sort()).toEqual([...expectedBoards[board]].sort());
        expect(board).not.toBe(live[index - 1]?.board);
        if (index > 0) orders.get(board)!.add(cards.join(','));
      }
      for (let index = 1; index < live.length; index += 3) {
        const block = live.slice(index, index + 3).map(({ board }) => board);
        expect([...block].sort()).toEqual([...boardIds].sort());
        blockOrders.add(block.join(','));
      }
    }

    expect(blockOrders.size).toBeGreaterThan(1);
    for (const ordersForBoard of orders.values()) expect(ordersForBoard.size).toBeGreaterThan(1);
  });

  it('handles every partial and full sort across all three boards', () => {
    const choices = [null, 'moves', 'stays'] as const;
    for (const board of boardIds) {
      const initial = newSunsetRound(SUNSET_BOARDS[board]);
      const solution = answersFor(initial);

      // Each of four cards independently has three possible states.
      for (let pattern = 0; pattern < 3 ** 4; pattern++) {
        const tentative = solution.map((_, index) => choices[Math.floor(pattern / 3 ** index) % 3]);
        const round = place(initial, tentative);
        expect(round.assignments).toEqual(tentative);
        expect(round).toMatchObject({ phase: 'sort', misses: 0, hints: 0 });

        const incorrect = tentative.findIndex((shelf, index) => shelf !== solution[index]);
        const withHelp = hintSunset(round);
        expect(withHelp).toMatchObject({
          assignments: tentative,
          hints: incorrect < 0 ? 0 : 1,
          misses: 0,
          glow: incorrect < 0 ? null : incorrect,
        });
        if (incorrect >= 0) {
          expect(hintSunset(withHelp)).toMatchObject({ hints: 2, glow: incorrect });
          const corrected = assignSunset(withHelp, incorrect, solution[incorrect]);
          expect(corrected.assignments[incorrect]).toBe(solution[incorrect]);
          const next = tentative.findIndex((shelf, index) => index > incorrect && shelf !== solution[index]);
          expect(hintSunset(corrected)).toMatchObject({
            glow: next < 0 ? null : next,
            hints: next < 0 ? 1 : 2,
          });
        }

        const checked = checkSunset(round);
        if (tentative.includes(null)) {
          expect(checked).toBe(round);
          continue;
        }
        expect(checked).toMatchObject({
          phase: 'reveal',
          assignments: tentative,
          misses: incorrect < 0 ? 0 : 1,
          hints: 0,
        });
        expect(checkSunset(checked)).toBe(checked);
        expect(hintSunset(checked)).toBe(checked);
        expect(assignSunset(checked, 0, inverse(solution[0]))).toBe(checked);
        expect(finishSunset(checked)).toBe(checked);

        const revealed = finishSunsetReveal(checked);
        expect(revealed).toMatchObject({
          phase: incorrect < 0 ? 'done' : 'sort',
          assignments: tentative.map((shelf, index) => (shelf === solution[index] ? shelf : null)),
          misses: incorrect < 0 ? 0 : 1,
          hints: 0,
        });
        if (incorrect >= 0) {
          expect(checkSunset(revealed)).toBe(revealed);
          expect(finishSunset(revealed)).toBe(revealed);
          const revised = place(revealed, solution);
          expect(finishSunsetReveal(checkSunset(revised))).toMatchObject({ phase: 'done', misses: 1 });
        }
      }
    }
  });

  it('accepts all four on one shelf and lets the player edit a retained answer', () => {
    const blank = newSunsetRound(firstCards);
    expect(assignSunset(blank, -1, 'moves')).toBe(blank);
    expect(assignSunset(blank, firstCards.length, 'stays')).toBe(blank);
    const allMoving = place(blank, ['moves', 'moves', 'moves', 'moves']);
    expect(allMoving.assignments).toEqual(['moves', 'moves', 'moves', 'moves']);
    const revise = finishSunsetReveal(checkSunset(allMoving));
    expect(revise.assignments).toEqual(['moves', null, 'moves', null]);
    expect(assignSunset(revise, 2, 'stays')).toMatchObject({
      assignments: ['moves', null, 'stays', null],
      hints: 0,
      misses: 1,
    });
  });

  it('glows the first returned card after the second miss and charges only for actual help', () => {
    const blank = newSunsetRound(firstCards);
    const solution = answersFor(blank);
    const twoWrong: Shelf[] = [solution[0], solution[1], inverse(solution[2]), inverse(solution[3])];
    const wrongAgain = (round: Round) => finishSunsetReveal(checkSunset(place(round, twoWrong)));

    const first = wrongAgain(blank);
    expect(first).toMatchObject({ misses: 1, hints: 0, glow: null });
    const second = wrongAgain(first);
    expect(second).toMatchObject({ misses: 2, hints: 1, glow: 2 });
    expect(second.assignments).toEqual(['moves', 'stays', null, null]);
    expect(wrongAgain(wrongAgain(second))).toMatchObject({ misses: 4, hints: 1 });

    const ready = place(second, solution);
    expect(hintSunset(ready)).toMatchObject({ misses: 2, hints: 1, glow: null });
  });

  it('replays the same solved scenes, guards finish once, and restarts the same board with its tally', () => {
    const initial = newSunsetRound(firstCards);
    const solution = answersFor(initial);
    const wrong = place(initial, [inverse(solution[0]), ...solution.slice(1)]);
    const partial = hintSunset(finishSunsetReveal(checkSunset(wrong)));
    expect(replaySunset(partial)).toBe(partial);
    expect(finishSunset(partial)).toBe(partial);

    const checked = checkSunset(place(partial, solution));
    const solved = finishSunsetReveal(checked);
    const replay = replaySunset(solved);
    expect(replay).toMatchObject({ cards: firstCards, assignments: solution, phase: 'replay', hints: 1 });
    expect(finishSunset(replay)).toBe(replay);
    const replayed = finishSunsetReveal(replay);
    expect(replayed).toEqual(solved);

    const finished = finishSunset(replayed);
    expect(finished).toMatchObject({ phase: 'finished', misses: 1, hints: 1 });
    expect(finishSunset(finished)).toBe(finished);
    expect(replaySunset(finished)).toBe(finished);

    const restarted = restartSunset(solved);
    expect(restarted).toMatchObject({
      cards: firstCards,
      assignments: [null, null, null, null],
      phase: 'sort',
      misses: 1,
      hints: 1,
      glow: null,
    });
  });
});

const screens = {
  ...UPRIGHT_SCREENS,
  'short upright phone': computeView(390, 625, NO_INSETS, true),
  'small short upright phone': computeView(375, 601, NO_INSETS, true),
  'short sideways phone': computeView(625, 390),
  'wide sideways phone': computeView(844, 390),
  'landscape tablet': computeView(1024, 768),
  'upright tablet with wide layout': computeView(768, 1024),
};

const screenCases = Object.entries(screens).flatMap(([screen, view]) =>
  [true, false].map((captions) => ({ screen, view, captions })),
);

it.each(screenCases)(
  'keeps all level 5 targets in reach on $screen with captions $captions',
  ({ view, captions }) => {
    const caption = captionPlace(view, captions);
    const layout = sunsetLayout(caption.game);
    expect(layout.cards).toHaveLength(4);
    expect(layout.shelves).toHaveLength(2);
    const targets = [
      ...layout.cards.map((card, index) => ({ ...card, what: `card ${index + 1}` })),
      ...layout.shelves.map((shelf, index) => ({ ...shelf, what: `shelf ${index + 1}` })),
      { ...layout.action, what: 'Check or Finish' },
      { ...layout.replay, what: 'Replay' },
    ];
    expect(uprightProblems(caption.game, targets)).toEqual([]);

    for (const [index, target] of targets.entries()) {
      for (const neighbor of targets.slice(index + 1)) {
        const gapX = Math.abs(target.x - neighbor.x) - (target.w + neighbor.w) / 2;
        const gapY = Math.abs(target.y - neighbor.y) - (target.h + neighbor.h) / 2;
        expect(Math.max(gapX, gapY), `${target.what} and ${neighbor.what}`).toBeGreaterThanOrEqual(6);
      }
      if (caption.band) {
        const { x, y, w, h } = caption.band;
        const left = target.x + caption.dx - target.w / 2;
        const top = target.y - target.h / 2;
        expect(
          left >= x + w || left + target.w <= x || top >= y + h || top + target.h <= y,
          target.what,
        ).toBe(true);
      }
    }
  },
);
