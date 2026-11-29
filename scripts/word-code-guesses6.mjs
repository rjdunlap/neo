// Builds src/games/word-code/words6.ts's guess-list block: every six-letter lowercase entry of the `word-list` package's
// words.txt (sindresorhus/word-list 4.1.0, MIT; its words come from atebits/Words), less words carrying a strong block-list
// stem. The answers in words6.ts are chosen by hand and must all be on this list (a test checks).
// Run: npm pack word-list@4.1.0 && tar xzf word-list-4.1.0.tgz && node scripts/word-code-guesses6.mjs package/words.txt
import { readFileSync, writeFileSync } from 'node:fs';

const source = process.argv[2];
if (!source) throw new Error('Pass the path of word-list 4.1.0 words.txt');
const file = new URL('../src/games/word-code/words6.ts', import.meta.url);
const src = readFileSync(file, 'utf8');
const STEMS = [
  'FUCK',
  'SHIT',
  'CUNT',
  'TWAT',
  'PISS',
  'NAZI',
  'DYKE',
  'KIKE',
  'NIGG',
  'FAGG',
  'WHOR',
  'SLUT',
  'PORN',
];
const EXTRA = [
  'RAPIST',
  'RAPING',
  'RAPERS',
  'COONS',
  'BITCHY',
  'BITCHES',
  'PENISES',
  'HOMOS',
  'DILDOS',
  'BOOBIE',
  'TITTIE',
];
const words = readFileSync(source, 'utf8')
  .split('\n')
  .filter((w) => /^[a-z]{6}$/.test(w))
  .map((w) => w.toUpperCase())
  .filter((w) => !STEMS.some((s) => w.includes(s)) && !EXTRA.includes(w))
  .sort();
const lines = [];
for (let i = 0; i < words.length; i += 12) lines.push(words.slice(i, i + 12).join(' '));
const block = `/* GUESS6:start */\nexport const GUESS6_LIST = \`\n${lines.join('\n')}\n\`;\n/* GUESS6:end */`;
writeFileSync(file, src.replace(/\/\* GUESS6:start \*\/[\s\S]*\/\* GUESS6:end \*\//, block));
console.log(`${words.length} six-letter guess words`);
