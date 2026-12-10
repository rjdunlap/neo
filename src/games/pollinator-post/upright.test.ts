import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { BEE_TAP, CHOOSE, HIVE, KEY, RESTART, TAG, patchLayout } from './layout';

const views = {
  ...UPRIGHT_VIEWS,
  shortWithCaptions: captionPlace(computeView(390, 625, NO_INSETS, true), true).game,
  landscape: computeView(1024, 768),
  landscapeWithCaptions: captionPlace(computeView(844, 390), true).game,
};

describe.each(Object.entries(views))('Pollinator Post on %s', (_, view) => {
  it.each([1, 2, 3, 4, 5, 6])(
    'keeps every level %i target large, clear and inside the play area',
    (level) => {
      const L = patchLayout(view, level);
      // Level 4's source (id 0) and level 6's three (ids 0–2) are next door, never drawn.
      const patch = level === 4 ? L.flowers.slice(1) : level === 6 ? L.flowers.slice(3) : L.flowers;
      const targets = patch.map((p, id) => square(`flower ${id}`, p, L.flowerRadius * 2));
      if (level === 1) targets.push(square('hive', L.hive, HIVE));
      if (level === 2 || level === 4 || level === 6) targets.push({ what: 'pollen key', ...L.key, ...KEY });
      if (level === 4) targets.push(square('fly on', L.hive, HIVE), square('came from', L.tag, TAG));
      if (level === 6) targets.push(square('fly on', L.hive, HIVE), square('perched bee', L.perch, BEE_TAP));
      // Level 5 plays on level 3's board; its guess badges are the choose buttons' squares.
      if (level === 3 || level === 5) {
        L.cards.forEach((card, i) => {
          targets.push({
            what: `replay ${i}`,
            x: card.x - 68,
            y: card.y,
            w: L.cardWidth - 144,
            h: L.cardHeight - 12,
          });
          targets.push(square(`choose ${i}`, { x: card.x + L.cardWidth / 2 - 67, y: card.y }, CHOOSE));
        });
        expect(
          uprightProblems(view, [
            ...targets.slice(0, 6),
            ...L.cards.map((card, i) => ({
              what: `whole card ${i}`,
              ...card,
              w: L.cardWidth,
              h: L.cardHeight,
            })),
          ]),
        ).toEqual([]);
      }
      targets.push(square('start again', L.again, RESTART));
      expect(uprightProblems(view, targets)).toEqual([]);
      for (const [i, a] of patch.entries()) {
        for (const b of patch.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(200);
      }
    },
  );
});

it('keeps the comparison cards above the caption bubble on a short portrait phone', () => {
  const place = captionPlace(computeView(390, 625, NO_INSETS, true), true);
  const layout = patchLayout(place.game, 3);
  expect(place.mode).toBe('bubble');
  for (const card of layout.cards) expect(card.y + layout.cardHeight / 2).toBeLessThan(place.band!.y);
  expect(patchLayout(place.game, 5)).toEqual(layout);
});

it("keeps level 4's fly on button and came-from tag clear of the caption bubble on a short portrait phone", () => {
  const place = captionPlace(computeView(390, 625, NO_INSETS, true), true);
  const layout = patchLayout(place.game, 4);
  const band = place.band!;
  expect(place.mode).toBe('bubble');
  for (const [p, size] of [
    [layout.hive, HIVE],
    [layout.tag, TAG],
  ] as const) {
    const clear = p.y + size / 2 <= band.y || p.x - size / 2 >= band.x + band.w || p.x + size / 2 <= band.x;
    expect(clear).toBe(true);
  }
});

it("keeps level 6's fly on button and perched bee clear of the caption bubble on a short portrait phone", () => {
  const place = captionPlace(computeView(390, 625, NO_INSETS, true), true);
  const layout = patchLayout(place.game, 6);
  const band = place.band!;
  expect(layout.flowers.slice(3)).toEqual(patchLayout(place.game, 4).flowers.slice(1));
  for (const [p, size] of [
    [layout.hive, HIVE],
    [layout.perch, BEE_TAP],
  ] as const) {
    const clear = p.y + size / 2 <= band.y || p.x - size / 2 >= band.x + band.w || p.x + size / 2 <= band.x;
    expect(clear).toBe(true);
  }
});
