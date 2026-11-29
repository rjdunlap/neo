import { describe, expect, it } from 'vitest';
import { SCRIPT } from '../../content/voice-script';
import { bodyBox } from '../../creatures/companion';
import { SPECIES_IDS } from '../../creatures/species';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { levelsInOrder, landing, rangeFor, stepLevel } from '../../progress/difficulty';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import {
  CARD_MIN,
  CARD_MOVES,
  CARD_OFFER,
  CARD_PICTURES,
  cardTop,
  cardLayout,
  ENTRY_PLANS,
  FIRST_POOL,
  LEVELS,
  makeTurns,
  MOVE_CUES,
  petGrow,
  planFor,
  saysLayout,
} from './logic';
import { petSays } from './index';

/** Your turn! (level 14, toddler between 2 and 3; dive slice 12): she picks the move from three cards. */
describe('Your turn! (level 14)', () => {
  const plan = planFor(14);

  it('is an entry level placed between 2 and 3 for a toddler only', () => {
    expect(plan.mode).toBe('pick');
    expect(ENTRY_PLANS[14]).toBe(plan);
    expect(levelsInOrder(rangeFor(LEVELS, 'toddler'))).toEqual([1, 2, 14, 3]);
    expect(stepLevel(2, 1, rangeFor(LEVELS, 'toddler'))).toBe(14);
    expect(stepLevel(14, 1, rangeFor(LEVELS, 'toddler'))).toBe(3);
    for (const band of ['lap', 'preschool', 'prek', 'school'] as const)
      expect(levelsInOrder(rangeFor(LEVELS, band))).not.toContain(14);
    expect(petSays.entryLevels).toContain(14);
    // Carried into preschool (a birthday), it starts that band at its easiest level, not "above the top".
    expect(landing(14, rangeFor(LEVELS, 'preschool'), petSays.entryLevels)).toBe(2);
    expect(petSays.describeLevel?.(14)).toMatch(/Your turn/);
  });

  it('offers four picks of three different cards, never a card twice running, each move spoken', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const turns = makeTurns(plan, new Rng(seed));
      expect(turns).toHaveLength(4);
      turns.forEach((t, i) => {
        const offer = t.offer!;
        expect(offer).toHaveLength(CARD_OFFER);
        expect(new Set(offer).size).toBe(CARD_OFFER);
        for (const m of offer) {
          expect(CARD_MOVES).toContain(m);
          expect(MOVE_CUES[m].line).toMatch(/^says\.move\./);
          seen.add(m);
        }
        if (i) for (const m of offer) expect(turns[i - 1].offer).not.toContain(m);
        // Nothing to copy or answer: no turn holds a rule, a sign or a count.
        expect(t.moves).toEqual([]);
        expect(t.says ?? t.sign ?? t.counts).toBeUndefined();
      });
    }
    expect(seen.size).toBe(CARD_MOVES.length);
  });

  it('draws only moves a toddler already copies, each with its own picture', () => {
    for (const m of CARD_MOVES) expect([...FIRST_POOL, 'head', 'tummy']).toContain(m);
    const pictures = CARD_MOVES.map((m) => JSON.stringify(CARD_PICTURES[m]));
    expect(new Set(pictures).size).toBe(CARD_MOVES.length);
  });

  it('has its spoken lines', () => {
    for (const id of ['says.pick', 'says.pick-again', 'says.pick.you'] as const)
      expect(SCRIPT[id]?.length).toBeGreaterThan(0);
  });

  const views = {
    ...UPRIGHT_VIEWS,
    short: computeView(375, 601, NO_INSETS, true),
    landscape: computeView(1024, 768),
    portraitIpad: computeView(768, 1024),
    phoneSideways: computeView(844, 390),
    notchSideways: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  it.each(Object.entries(views))('the three cards are big, on screen and clear of the pet on %s', (_, v) => {
    for (const species of SPECIES_IDS) {
      const body = bodyBox(species);
      const b = { width: body.width + 120, height: body.height + 120 };
      const grow = petGrow(b);
      const l = saysLayout(v, b, grow);
      const cards = cardLayout(v, l, b);
      expect(cards.size).toBeGreaterThanOrEqual(CARD_MIN);
      const pet: Target = {
        what: `the ${species}`,
        x: v.w / 2,
        y: l.feet - (b.height * l.s) / 2,
        w: b.width * l.s,
        h: b.height * l.s,
      };
      // Sideways, the row stays under the grown-up tip at the top centre, so her first tap meets a card.
      if (!v.upright)
        for (const p of cards.at) expect(p.y - cards.size / 2).toBeGreaterThanOrEqual(cardTop(v) - 1e-6);
      const targets = cards.at.map((p, i): Target => ({
        what: `card ${i + 1}`,
        ...p,
        w: cards.size,
        h: cards.size,
      }));
      expect(
        uprightProblems(v, [...targets, pet], CARD_MIN),
        `${species} on ${Math.round(v.w)} x ${Math.round(v.h)}`,
      ).toEqual([]);
    }
  });
});
