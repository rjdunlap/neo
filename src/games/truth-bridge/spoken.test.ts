import { describe, expect, it } from 'vitest';
// @ts-expect-error: a plain Node script with no type declarations.
import { writeMode, writeText } from '../../../scripts/game-docs-io.mjs';
import { spokenLines } from './spoken.ts';
import { SPOKEN } from './spoken-lines.ts';

describe("Truth Bridge's written-out lines", () => {
  // `npm run game-docs` (GAME_DOCS=write) rewrites the file; otherwise this fails when it is stale.
  it('match what the pools say', () => {
    const lines = spokenLines();
    if (writeMode) {
      const body = Object.entries(lines)
        .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
        .join('\n');
      writeText(
        'src/games/truth-bridge/spoken-lines.ts',
        `// Written by src/games/truth-bridge/spoken.test.ts from spoken.ts (\`npm run game-docs\`); do not edit by hand.\n// prettier-ignore\nexport const SPOKEN: Record<string, string[]> = {\n${body}\n};\n`,
      );
      return;
    }
    expect(SPOKEN).toEqual(lines);
  });
});
