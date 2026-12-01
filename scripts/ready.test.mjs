import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NAME, lines, nextDir, numberFor, relink, root, slug } from './ready.mjs';

describe("READY's Next ten", () => {
  it('holds no list lines in docs/READY.md, where neighbouring lines would conflict', () => {
    const ready = readFileSync(join(root, 'docs', 'READY.md'), 'utf8');
    const start = ready.indexOf('\n## Next ten\n');
    const end = ready.indexOf('\n## ', start + 1);
    expect(start, 'READY.md keeps its "## Next ten" heading').toBeGreaterThan(0);
    const listed = ready
      .slice(start, end)
      .split('\n')
      .filter((l) => /^\s*([-*+]|\d+\.)\s/.test(l));
    expect(
      listed,
      'Put each Next ten line in its own file: node scripts/ready.mjs add "…" (it writes docs/ready/next/NNN-<slug>.md)',
    ).toEqual([]);
  });

  it('names every line file NNN-<slug>.md and gives it one bold-titled line', () => {
    const bad = [];
    for (const f of readdirSync(nextDir).filter((f) => !f.startsWith('.'))) {
      const text = NAME.test(f) ? readFileSync(join(nextDir, f), 'utf8').trim() : '';
      if (!text.startsWith('**') || text.includes('\n\n')) bad.push(f);
    }
    expect(bad, 'Each file is NNN-<slug>.md holding one line that starts with its **bold title**').toEqual(
      [],
    );
  });

  it('numbers new lines after the last, or between two, and slugs the bold title', () => {
    expect(numberFor([])).toBe(10);
    expect(numberFor(['010-a.md', '030-b.md'])).toBe(40);
    expect(numberFor(['010-a.md', '030-b.md'], 30)).toBe(20);
    expect(numberFor(['030-b.md'], 30)).toBe(15);
    expect(() => numberFor(['010-a.md', '011-b.md'], 11)).toThrow(/renumber/);
    expect(numberFor(['990-a.md'])).toBe(1000);
    expect(numberFor(['998-a.md'])).toBe(1008);
    expect(numberFor(['900-a.md', '999-b.md'])).toBe(1009);
    expect(numberFor(['999-a.md', '1009-b.md'])).toBe(1019);
    expect(numberFor(['999-a.md', '1009-b.md'], 1009)).toBe(1004);
    expect(slug('**`tile-pairs`, level 8 *Flower friends*** (after the tower): …')).toBe(
      'tile-pairs-level-8-flower-friends',
    );
    const nums = lines().map((f) => Number(NAME.exec(f)[1]));
    expect(nums).toEqual([...nums].sort((a, b) => a - b));
  });

  it('orders lines by number, so 1009 comes after 999 although `ls` lists it first', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ready-next-'));
    try {
      for (const f of ['1009-d.md', '999-c.md', '900-b.md', '010-a.md', 'notes.txt'])
        writeFileSync(join(dir, f), '**x**\n');
      expect(lines(dir)).toEqual(['010-a.md', '900-b.md', '999-c.md', '1009-d.md']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("adjusts a READY.md line's links for the files' folder", () => {
    expect(
      relink('[dive](deep-dives/x.md#a), [here](#queued), [web](https://x.org), [done](../../GAMES.md)'),
    ).toBe(
      '[dive](../../deep-dives/x.md#a), [here](../../READY.md#queued), [web](https://x.org), [done](../../GAMES.md)',
    );
  });
});
