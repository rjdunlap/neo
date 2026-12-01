import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ANIMALS,
  ANIMAL_IDS,
  AUTHORED_WRITE,
  HELP_AFTER,
  LEVELS,
  WRITE,
  WRITE_ANIMALS,
  acceptedIndex,
  accepted,
  acceptedPlacement,
  cardPicture,
  lineOf,
  makeRound,
  place,
  planFor,
  readPage,
  says,
  SLOTS,
  VisitTally,
  writeHint,
  writeTouch,
  type AnimalId,
  type Card,
  type Placement,
  type Slot,
} from './logic';

/** Look It Up level 7, Write a guide page (docs/definitions/look-it-up-7.md). */
const SEEDS = Array.from({ length: 500 }, (_, i) => i + 1);
const PAGE_WORD: Record<'eats' | 'where', (id: AnimalId) => string[]> = {
  // The page animal's own food and place words, which an untrue line must not say.
  eats: (id) =>
    ({ cow: ['grass'], rabbit: ['grass'], frog: ['slugs', 'snails', 'bugs'], penguin: ['fish'] })[
      id as 'cow'
    ] ?? [],
  where: (id) =>
    ({ cow: ['field'], rabbit: ['burrow'], frog: ['pond'], penguin: ['beach'] })[id as 'cow'] ?? [],
};

/** Every placement of five cards into the two slots, at most one card per slot. */
function allPlacements(): Placement[] {
  const out: Placement[] = [];
  for (let w = -1; w < 5; w++)
    for (let e = -1; e < 5; e++) {
      if (w >= 0 && w === e) continue;
      const at: Placement = [null, null, null, null, null];
      if (w >= 0) at[w] = 'where';
      if (e >= 0) at[e] = 'eats';
      out.push(at);
    }
  return out;
}

describe('Look It Up level 7: the ladder', () => {
  it('appends Write a guide page above level 6 for school', () => {
    expect(LEVELS.school).toEqual({ min: 3, max: 7 });
    expect(planFor(7).mode).toBe('write');
    expect(planFor(7).name).toBe('Write a guide page: choose the true lines a younger friend needs');
  });
});

describe('Look It Up level 7: which lines may be offered as untrue', () => {
  it('names only other animals, never a page animal that is pig, duck or bear', () => {
    expect([...WRITE_ANIMALS].sort()).toEqual(['cow', 'frog', 'penguin', 'rabbit']);
    for (const page of WRITE_ANIMALS) {
      const w = WRITE[page];
      for (const id of [...w.untrueEats, ...w.untrueWhere]) {
        expect(id).not.toBe(page);
        expect(ANIMAL_IDS).toContain(id);
      }
      // Offered and never offered do not overlap, and between them cover every other animal.
      for (const slot of SLOTS) {
        const offered = slot === 'eats' ? w.untrueEats : w.untrueWhere;
        const never = w.never[slot] ?? [];
        expect(offered.filter((id) => never.includes(id))).toEqual([]);
        expect([...offered, ...never, page].sort()).toEqual([...ANIMAL_IDS].sort());
      }
    }
  });

  it("no untrue line says the page animal's own food or place word", () => {
    for (const page of WRITE_ANIMALS)
      for (const slot of SLOTS) {
        const offered = slot === 'eats' ? WRITE[page].untrueEats : WRITE[page].untrueWhere;
        for (const id of offered)
          for (const word of PAGE_WORD[slot](page))
            expect(says(lineOf({ animal: id, row: slot }), word), `${page} ${slot} ${id} ${word}`).toBe(
              false,
            );
      }
  });
});

describe('Look It Up level 7: rounds', () => {
  it('deals three different page animals, each with the five cards its tray needs and distinct pictures', () => {
    for (const seed of SEEDS) {
      const r = makeRound(7, new Rng(seed));
      const pages = r.visits.map((v) => v.animal);
      expect(new Set(pages).size).toBe(3);
      for (const v of r.visits) {
        expect(WRITE_ANIMALS).toContain(v.animal);
        const tray = v.write!.tray;
        expect(tray).toHaveLength(5);
        const own = tray.filter((c) => c.animal === v.animal).map((c) => c.row);
        expect(own.sort()).toEqual(['baby', 'eats', 'where']);
        const other = tray.filter((c) => c.animal !== v.animal);
        expect(other.map((c) => c.row).sort()).toEqual(['eats', 'where']);
        expect(WRITE[v.animal as 'cow'].untrueEats).toContain(other.find((c) => c.row === 'eats')!.animal);
        expect(WRITE[v.animal as 'cow'].untrueWhere).toContain(other.find((c) => c.row === 'where')!.animal);
        expect(new Set(tray.map(cardPicture)).size).toBe(5);
        for (const slot of SLOTS) expect(acceptedIndex(v.animal, tray, slot)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('plays the authored first round from the definition', () => {
    expect(AUTHORED_WRITE).toEqual([
      { animal: 'cow', eats: 'penguin', where: 'rabbit' },
      { animal: 'penguin', eats: 'rabbit', where: 'bear' },
      { animal: 'frog', eats: 'cow', where: 'penguin' },
    ]);
    const r = makeRound(7, new Rng(3), true);
    r.visits.forEach((v, i) => {
      const a = AUTHORED_WRITE[i];
      expect(v.animal).toBe(a.animal);
      const other = v.write!.tray.filter((c) => c.animal !== v.animal);
      expect(other.find((c) => c.row === 'eats')!.animal).toBe(a.eats);
      expect(other.find((c) => c.row === 'where')!.animal).toBe(a.where);
    });
  });
});

describe('Look It Up level 7: Duckling reads the page', () => {
  const tray: Card[] = [
    { animal: 'cow', row: 'where' },
    { animal: 'cow', row: 'eats' },
    { animal: 'cow', row: 'baby' },
    { animal: 'penguin', row: 'eats' },
    { animal: 'rabbit', row: 'where' },
  ];
  const at = (...slots: (Slot | null)[]): Placement => slots;

  it('reads Where, then Eats, and stops at the first line that does not lead to a snack', () => {
    expect(readPage('cow', tray, at('where', 'eats', null, null, null))).toEqual({ kind: 'right' });
    expect(readPage('cow', tray, at(null, 'eats', null, null, null))).toEqual({
      kind: 'missing',
      slot: 'where',
    });
    expect(readPage('cow', tray, at('where', null, null, null, null))).toEqual({
      kind: 'missing',
      slot: 'eats',
    });
    expect(readPage('cow', tray, at(null, null, 'where', null, null))).toMatchObject({
      kind: 'unhelpful',
      slot: 'where',
    });
    expect(readPage('cow', tray, at('eats', 'where', null, null, null))).toMatchObject({
      kind: 'unhelpful',
      slot: 'where',
    });
    expect(readPage('cow', tray, at('where', null, 'eats', null, null))).toMatchObject({
      kind: 'unhelpful',
      slot: 'eats',
    });
    expect(readPage('cow', tray, at(null, 'eats', null, null, 'where'))).toEqual({
      kind: 'untrue',
      slot: 'where',
      card: tray[4],
    });
    expect(readPage('cow', tray, at('where', null, null, 'eats', null))).toEqual({
      kind: 'untrue',
      slot: 'eats',
      card: tray[3],
    });
    // Another animal's line under the other heading is still about someone else: followed, and a miss.
    expect(readPage('cow', tray, at(null, null, null, 'where', null))).toMatchObject({
      kind: 'untrue',
      slot: 'where',
    });
    // A wrong Eats line is not reached while Where is missing.
    expect(readPage('cow', tray, at(null, null, null, 'eats', null)).kind).toBe('missing');
    expect(accepted('cow', tray, at('where', 'eats', null, null, null))).toBe(true);
  });

  it('a card put in a full slot sends the card there back to the tray', () => {
    expect(place(at('where', null, null, null, null), 4, 'where')).toEqual(
      at(null, null, null, null, 'where'),
    );
    expect(place(at('where', 'eats', null, null, null), 0, 'eats')).toEqual(
      at('eats', null, null, null, null),
    );
    expect(place(at('where', null, null, null, null), 0, null)).toEqual(at(null, null, null, null, null));
  });

  it('the supported finish leaves just the two accepted lines on the page', () => {
    expect(acceptedPlacement('cow', tray)).toEqual(at('where', 'eats', null, null, null));
  });
});

describe('Look It Up level 7: hints and the ghost finger', () => {
  it('from every placement, the glow reaches the accepted page in at most four moves (two taps each), then Give', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      for (const v of makeRound(7, new Rng(seed)).visits) {
        const tray = v.write!.tray;
        for (const start of allPlacements()) {
          let at = start;
          let held: number | null = null;
          let taps = 0;
          for (;;) {
            const h = writeHint(v.animal, tray, at, held);
            if (h.kind === 'give') break;
            taps++;
            // A tap on the glowing card lifts it; a tap on the glowing slot or tray spot puts it there.
            if (h.kind === 'card') held = h.card;
            else {
              at = place(at, held!, h.kind === 'slot' ? h.slot : null);
              held = null;
            }
            expect(taps).toBeLessThanOrEqual(8);
          }
          expect(accepted(v.animal, tray, at)).toBe(true);
        }
      }
    }
  });

  it("takes another animal's line out first, then fills Where, then Eats", () => {
    const tray: Card[] = [
      { animal: 'frog', row: 'eats' },
      { animal: 'frog', row: 'where' },
      { animal: 'frog', row: 'baby' },
      { animal: 'cow', row: 'eats' },
      { animal: 'penguin', row: 'where' },
    ];
    const at: Placement = [null, 'eats', null, null, 'where'];
    expect(writeTouch('frog', tray, at)).toEqual({ card: 4, to: null });
    expect(writeHint('frog', tray, at)).toEqual({ kind: 'card', card: 4 });
    expect(writeHint('frog', tray, at, 4)).toEqual({ kind: 'home', card: 4 });
    const next = place(at, 4, null);
    expect(writeTouch('frog', tray, next)).toEqual({ card: 1, to: 'where' });
    const filled = place(next, 1, 'where');
    expect(writeTouch('frog', tray, filled)).toEqual({ card: 0, to: 'eats' });
    expect(writeTouch('frog', tray, place(filled, 0, 'eats'))).toEqual({ give: true });
  });

  it('a scripted page counts two misses and one hint; four uses of a wrong line bring the supported finish', () => {
    const tray: Card[] = [
      { animal: 'cow', row: 'where' },
      { animal: 'cow', row: 'eats' },
      { animal: 'cow', row: 'baby' },
      { animal: 'penguin', row: 'eats' },
      { animal: 'rabbit', row: 'where' },
    ];
    const t = new VisitTally();
    const give = (at: Placement) => {
      const r = readPage('cow', tray, at);
      return r.kind === 'untrue' ? t.wrong(cardPicture(r.card)) : null;
    };
    // An untrue Where line, the same Give again (the glow), a missing Eats line (free), Show a hint, an untrue Eats line.
    give([null, null, null, null, 'where']);
    expect(give([null, null, null, null, 'where'])).toEqual({ firstGlow: true, help: false });
    expect(give(['where', null, null, null, null])).toBeNull();
    t.hint();
    expect(give(['where', null, null, 'eats', null])).toEqual({ firstGlow: false, help: false });
    expect([t.misses, t.hints]).toEqual([2, 1]);
    expect(give(['where', null, null, 'eats', null])!.help).toBe(t.attempts >= HELP_AFTER);
    expect(t.attempts).toBe(HELP_AFTER);
    expect(t.misses).toBe(2);
  });

  it('prints every card verbatim from the fact table', () => {
    for (const seed of SEEDS.slice(0, 50))
      for (const v of makeRound(7, new Rng(seed)).visits)
        for (const c of v.write!.tray) expect(lineOf(c)).toBe(ANIMALS[c.animal].rows[c.row].line);
  });
});
