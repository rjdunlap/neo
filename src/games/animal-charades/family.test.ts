import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { playBand } from '../../progress/bands';
import { HINT_AFTER } from '../../progress/coach';
import { game } from './index';
import {
  ACTIONS,
  ANIMALS,
  BOARD_SIZE,
  FAMILY_LEVEL,
  LEVELS,
  NO_TARGET,
  allHands,
  boardDeal,
  botCard,
  dealHand,
  dealRound,
  describeLevel,
  guess,
  hintCards,
  petOrder,
  showMe,
  startState,
  wrongKind,
} from './logic';

/** Level 4, Family charades (docs/definitions/animal-charades-family.md#rule-tests-logictestts-layouttestts). */
describe('Animal Charades level 4, Family charades', () => {
  it('the board is all 18 pairs, one column per animal and one row per action, the same for every seed', () => {
    const b = boardDeal();
    const pairs = b.animals.map((a, i) => `${a}/${b.actions![i]}`);
    expect(new Set(pairs).size).toBe(18);
    for (let i = 0; i < BOARD_SIZE; i++) {
      expect(b.animals[i]).toBe(ANIMALS[i % 6]);
      expect(b.actions![i]).toBe(ACTIONS[Math.floor(i / 6)]);
    }
    for (let seed = 0; seed < 20; seed++) {
      const d = dealRound(new Rng(seed), FAMILY_LEVEL);
      expect(d.animals).toEqual(b.animals);
      expect(d.actions).toEqual(b.actions);
      expect(d.target).toBeGreaterThanOrEqual(0);
      expect(d.target).toBeLessThan(BOARD_SIZE);
    }
  });

  it('hands are three distinct board cards; there are 816 of them and seeds reach many', () => {
    expect(allHands()).toHaveLength(816);
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const h = dealHand(new Rng(seed));
      expect(h).toHaveLength(3);
      expect(new Set(h).size).toBe(3);
      for (const c of h) expect(c >= 0 && c < BOARD_SIZE).toBe(true);
      seen.add([...h].sort((a, b) => a - b).join());
    }
    expect(seen.size).toBeGreaterThan(150);
  });

  it('before a hand card is chosen there is no target: nothing can be guessed, shown or glowed, and the board is the same after', () => {
    const before = boardDeal();
    expect(before.target).toBe(NO_TARGET);
    const s = startState(before);
    for (let i = 0; i < BOARD_SIZE; i++) {
      expect(guess(s, i)).toBe(s);
      expect(wrongKind(before, i)).toBeNull();
    }
    expect(showMe(s)).toBe(s);
    expect(hintCards(before)).toEqual([]);
    const after = boardDeal(7);
    expect(after.animals).toEqual(before.animals);
    expect(after.actions).toEqual(before.actions);
  });

  it('classes every wrong card: 2 same animal, 5 same action and 10 neither, for every target', () => {
    for (let t = 0; t < BOARD_SIZE; t++) {
      const d = boardDeal(t);
      const kinds = d.animals.map((_, i) => wrongKind(d, i));
      expect(kinds[t]).toBeNull();
      expect(kinds.filter((k) => k === 'doing')).toHaveLength(2);
      expect(kinds.filter((k) => k === 'who')).toHaveLength(5);
      expect(kinds.filter((k) => k === 'neither')).toHaveLength(10);
    }
  });

  it('the right card always reaches the reveal, and any tap sequence does within 18 taps', () => {
    const rng = new Rng(4);
    for (let t = 0; t < BOARD_SIZE; t++) {
      const d = boardDeal(t);
      expect(guess(startState(d), t).phase).toBe('reveal');
      let s = startState(d);
      const order = rng.shuffle(Array.from({ length: BOARD_SIZE }, (_, i) => i));
      let taps = 0;
      for (const c of order) {
        s = guess(s, c);
        taps++;
        if (s.phase === 'reveal') break;
      }
      expect(s.phase).toBe('reveal');
      expect(taps).toBeLessThanOrEqual(18);
      expect(s.misses).toBe(taps - 1);
    }
  });

  it('the hint is the target animal column: three cards, the target among them', () => {
    for (let t = 0; t < BOARD_SIZE; t++) {
      const col = hintCards(boardDeal(t));
      expect(col).toHaveLength(3);
      expect(col).toContain(t);
      for (const c of col) expect(boardDeal().animals[c]).toBe(boardDeal().animals[t]);
    }
    // Levels 1–3 still glow the target card itself.
    const d = dealRound(new Rng(3), 3);
    expect(hintCards(d)).toEqual([d.target]);
  });

  it('counts misses and hints: same animal, neither, right is 2 misses and the glow; Show me at once is 0 and 1', () => {
    const d = boardDeal(ANIMALS.indexOf('bear') + 6 * ACTIONS.indexOf('play'));
    const sameAnimal = ANIMALS.indexOf('bear') + 6 * ACTIONS.indexOf('eat');
    const neither = ANIMALS.indexOf('duck') + 6 * ACTIONS.indexOf('sleep');
    expect(wrongKind(d, sameAnimal)).toBe('doing');
    expect(wrongKind(d, neither)).toBe('neither');
    let s = guess(startState(d), sameAnimal);
    s = guess(s, neither);
    expect(s.misses).toBe(HINT_AFTER);
    s = guess(s, d.target);
    expect([s.phase, s.misses]).toEqual(['reveal', 2]);
    const shown = showMe(startState(d));
    expect([shown.phase, shown.misses, shown.shown]).toEqual(['reveal', 0, true]);
  });

  it("the pet's Swap turn visits the three hand cards in a fixed seeded order, each once", () => {
    for (let seed = 0; seed < 60; seed++) {
      const hand = dealHand(new Rng(seed));
      const visits = petOrder(seed, 3).map((k) => hand[k]);
      expect(new Set(visits)).toEqual(new Set(hand));
      expect(petOrder(seed, 3)).toEqual(petOrder(seed, 3));
    }
  });

  it('the ghost finger taps a card in the target column, then the right one: 1 miss, 0 hints, over 50 seeds', () => {
    for (let seed = 0; seed < 50; seed++) {
      const d = dealRound(new Rng(seed), FAMILY_LEVEL);
      let s = startState(d);
      const first = botCard(d, s.tried);
      expect(first).not.toBe(d.target);
      expect(hintCards(d)).toContain(first);
      s = guess(s, first);
      s = guess(s, botCard(d, s.tried));
      expect([s.phase, s.misses]).toEqual(['reveal', 1]);
    }
  });

  it('is level 4 alone for grown-ups; the other bands and school are unchanged', () => {
    expect(LEVELS.grownup).toEqual({ min: 4, max: 4 });
    expect(LEVELS.preschool).toEqual({ min: 1, max: 2 });
    expect(LEVELS.prek).toEqual({ min: 1, max: 3 });
    expect(game.bands).toEqual(['preschool', 'prek', 'grownup']);
    expect(game.levels('grownup')).toEqual({ min: 4, max: 4 });
    expect(playBand(game.bands, 'school')).toBe('prek');
    expect(describeLevel(4)).toMatch(/^Family charades: .*all eighteen/);
    expect(describeLevel(3)).toMatch(/^Four cards/);
  });
});
