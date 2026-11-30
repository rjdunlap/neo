import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { CHOOSE, HIVE, KEY, RESTART, patchLayout } from './layout';

const views = {
  ...UPRIGHT_VIEWS,
  shortWithCaptions: captionPlace(computeView(390, 625, NO_INSETS, true), true).game,
  landscape: computeView(1024, 768),
  landscapeWithCaptions: captionPlace(computeView(844, 390), true).game,
};

describe.each(Object.entries(views))('Pollinator Post on %s', (_, view) => {
  it.each([1, 2, 3])('keeps every level %i target large, clear and inside the play area', (level) => {
    const L = patchLayout(view, level);
    const targets = L.flowers.map((p, id) => square(`flower ${id}`, p, L.flowerRadius * 2));
    if (level === 1) targets.push(square('hive', L.hive, HIVE));
    if (level === 2) targets.push({ what: 'pollen key', ...L.key, ...KEY });
    if (level === 3) {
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
    for (const [i, a] of L.flowers.entries()) {
      for (const b of L.flowers.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(200);
    }
  });
});

it('keeps the comparison cards above the caption bubble on a short portrait phone', () => {
  const place = captionPlace(computeView(390, 625, NO_INSETS, true), true);
  const layout = patchLayout(place.game, 3);
  expect(place.mode).toBe('bubble');
  for (const card of layout.cards) expect(card.y + layout.cardHeight / 2).toBeLessThan(place.band!.y);
});
