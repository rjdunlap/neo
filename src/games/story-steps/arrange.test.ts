import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { howToFor } from '../../content/howto';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { ARRANGE_LEVEL, LEVELS } from './logic';
import { storySteps } from './index';
import {
  ARRANGE_ORDERS,
  ARRANGE_PAIRS,
  arrangeLines,
  arrangeRound,
  canFinishArrange,
  EMPTY_SLOTS,
  nextArrangeAction,
  orderOf,
  place,
  swap,
  unplace,
  watchOrder,
  type ArrangeOrder,
  type ArrangeSlots,
} from './theater-logic';

const said = (id: string) => SCRIPT[id as keyof typeof SCRIPT]?.[0];

describe('Which comes first? (level 17)', () => {
  it('every pair has an event, an action and two different endings, all spoken', () => {
    for (const pair of ARRANGE_PAIRS) {
      const [event, action, first, second, compare] = arrangeLines(pair);
      for (const id of [event, action, first, second, compare]) expect(said(id), id).toBeTruthy();
      expect(said(event)).not.toBe(said(action));
      expect(said(first)).not.toBe(said(second));
    }
    for (const id of [
      'theater.arrange.start',
      'theater.arrange.fill',
      'theater.arrange.first',
      'theater.arrange.next',
      'theater.arrange.swap',
      'theater.arrange.tryswap',
      'theater.arrange.setoff',
      'theater.arrange.bow',
      'theater.arrange.bowfirst',
      'theater.arrange.done',
      'theater.arrange.help.place',
      'theater.arrange.help.watch',
      'theater.arrange.help.swap',
      'theater.arrange.help.bow',
    ])
      expect(said(id), id).toBeTruthy();
  });
  it('rounds are seeded, and over many seeds draw every pair, both casts and both tray orders', () => {
    expect(arrangeRound(new Rng(7))).toEqual(arrangeRound(new Rng(7)));
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const r = arrangeRound(new Rng(seed));
      expect([...r.tray].sort()).toEqual(['action', 'event']);
      seen.add(r.pair).add(r.cast).add(r.tray.join('-'));
    }
    for (const want of [...ARRANGE_PAIRS, 'bunny', 'bear', 'event-action', 'action-event'])
      expect(seen.has(want), want).toBe(true);
  });
  it('places into slot 1 then 2, never twice, and every move reverses', () => {
    const one = place(EMPTY_SLOTS, 'event');
    expect(one).toEqual(['event', null]);
    expect(place(one, 'event')).toBe(one);
    const two = place(one, 'action');
    expect(two).toEqual(['event', 'action']);
    expect(orderOf(two)).toBe('event-first');
    expect(orderOf(swap(two))).toBe('action-first');
    expect(swap(swap(two))).toEqual(two);
    expect(swap(one)).toBe(one);
    expect(orderOf(one)).toBeNull();
    expect(unplace(two, 0)).toEqual([null, 'action']);
    expect(place(unplace(two, 0), 'event')).toEqual(['event', 'action']);
  });
  it('a bow waits for both orders, on the show just watched', () => {
    const ef: ArrangeSlots = ['event', 'action'];
    const af: ArrangeSlots = ['action', 'event'];
    expect(canFinishArrange(ef, [])).toBe(false);
    expect(canFinishArrange(ef, ['event-first'])).toBe(false);
    const both = watchOrder(['event-first'], 'action-first');
    expect(canFinishArrange(af, both)).toBe(true);
    expect(canFinishArrange(ef, both)).toBe(false);
    expect(canFinishArrange(ef, watchOrder(both, 'event-first'))).toBe(true);
  });
  it('from every reachable state, help reaches the bow within six steps and never swaps before a show', () => {
    const fillings: ArrangeSlots[] = [
      EMPTY_SLOTS,
      ['event', null],
      ['action', null],
      [null, 'event'],
      [null, 'action'],
      ['event', 'action'],
      ['action', 'event'],
    ];
    const watchedSets: ArrangeOrder[][] = [
      [],
      ...ARRANGE_ORDERS.map((o) => [o]),
      ['event-first', 'action-first'],
      ['action-first', 'event-first'],
    ];
    for (const start of fillings)
      for (const w of watchedSets) {
        let slots = start;
        let watched = [...w];
        let steps = 0;
        for (; steps < 6; steps++) {
          const a = nextArrangeAction(slots, watched);
          if (a.kind === 'finish') break;
          if (a.kind === 'swap') expect(watched.length).toBeGreaterThan(0);
          if (a.kind === 'place') slots = place(slots, a.card);
          else if (a.kind === 'swap') slots = swap(slots);
          else watched = watchOrder(watched, orderOf(slots)!);
        }
        expect(canFinishArrange(slots, watched), `${start} ${w}`).toBe(true);
      }
  });
  it('is school only, after 14, with its own how-to card', () => {
    expect(levelsInOrder(rangeFor(LEVELS, 'school')).at(-1)).toBe(ARRANGE_LEVEL);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).not.toContain(15);
    expect(levelsInOrder(rangeFor(LEVELS, 'school'))).not.toContain(16);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(rangeFor(LEVELS, band))).not.toContain(ARRANGE_LEVEL);
    expect(storySteps.describeLevel(ARRANGE_LEVEL)).toContain('Which comes first');
    expect(storySteps.describeLevel(14)).toContain('Two Viewpoints');
    const card = howToFor(storySteps, ARRANGE_LEVEL)!;
    const text = [...card.steps, card.finish].join(' ');
    expect(text).toMatch(/numbered/);
    expect(text).toMatch(/bow/);
    expect(text).not.toMatch(/friends to hear|weather or prop/i);
    for (const l of [12, 13, 14]) expect(howToFor(storySteps, l)!.steps.join(' ')).not.toMatch(/numbered/);
  });
});
