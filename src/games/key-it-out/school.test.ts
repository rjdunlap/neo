import { describe, expect, it } from 'vitest';
import { landOf, landPages, olderIn, visibleIn } from '../../content/lands';
import { rangeFor } from '../../progress/difficulty';
import { GAMES } from '../registry';
import { LEVELS } from './logic';

/** Levels 5 and 6 are the school form: where a school-age player finds the game, and what it plays there. */
describe('Key It Out for school age', () => {
  it('plays levels 5–6 at school age and levels 1–4 for grown-ups', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 5, max: 6 });
    expect(rangeFor(LEVELS, 'grownup')).toEqual({ min: 1, max: 4 });
  });

  it('lands on a Lantern Lake page of her own at school age, not behind the bigger-kids signpost', () => {
    const land = landOf('key-it-out')!;
    expect(land.id).toBe('lantern-lake');
    const mine = visibleIn(land, 'school', GAMES);
    expect(mine.map((g) => g.id)).toContain('key-it-out');
    expect(olderIn(land, 'school', GAMES).map((g) => g.id)).not.toContain('key-it-out');
    const pages = landPages(mine, olderIn(land, 'school', GAMES).length > 0);
    expect(pages.flat().map((g) => g.id)).toContain('key-it-out');
    // Below school age it stays behind the signpost.
    expect(visibleIn(land, 'prek', GAMES).map((g) => g.id)).not.toContain('key-it-out');
  });
});
