#!/usr/bin/env node
// READY's "Next ten": one file per line in docs/ready/next/, so sessions landing neighbouring lines never conflict.
//   node scripts/ready.mjs                                  # the lines in pick order (the first unclaimed one is next)
//   node scripts/ready.mjs add "**`game`, what** (tier): …"  # a new line after the last one (refill)
//   node scripts/ready.mjs add --before=020 "…"             # a new line ahead of 020 (a playtest fix under the phone lines)
// Landing a line: `git rm` its file. Claiming one: edit its own file. Order is the file number (010, 020, …);
// links inside a file are relative to docs/ready/next/ (so `../../deep-dives/x.md`); `add` takes a line written as in
// READY.md and adjusts its links.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const nextDir = join(root, 'docs', 'ready', 'next');
export const NAME = /^(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** A filename slug from a line's bold title: lower case words joined by dashes, at most about 50 characters. */
export function slug(line) {
  const title = /^\*\*(.+?)\*\*/.exec(line)?.[1] ?? line;
  const words = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let out = '';
  for (const w of words) {
    if (out && out.length + 1 + w.length > 50) break;
    out = out ? `${out}-${w}` : w;
  }
  return out || 'line';
}

/**
 * A line copied from READY.md (links relative to docs/) with its links made relative to docs/ready/next/; links that
 * already climb out (`../../…`) or leave the site are kept.
 */
export function relink(line) {
  return line.replace(/\]\(([^)\s]+)\)/g, (all, url) => {
    if (/^(https?:|mailto:|\.\.\/\.\.\/)/.test(url)) return all;
    return `](../../${url.startsWith('#') ? 'READY.md' + url : url})`;
  });
}

/** The lines' files in pick order. */
export function lines(dir = nextDir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => NAME.test(f))
    .sort();
}

/** The number for a new line: after the last (in steps of 10, halving the gap near 999), or halfway below `before`. */
export function numberFor(existing, before) {
  const nums = existing.map((f) => Number(f.slice(0, 3)));
  if (before === undefined) {
    // Never reuse a number: equal numbers sort by slug, which scrambles pick order.
    const last = nums.length ? Math.max(...nums) : 0;
    if (last >= 999) throw new Error('no number free after 999: renumber by hand');
    return last + 10 <= 999 ? last + 10 : Math.ceil((last + 1000) / 2);
  }
  const lower = Math.max(0, ...nums.filter((n) => n < before));
  const n = Math.floor((lower + before) / 2);
  if (n <= lower) throw new Error(`no number free between ${lower} and ${before}: renumber by hand`);
  return n;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const [cmd] = args;
  if (!cmd || cmd === 'list') {
    for (const f of lines()) {
      const text = readFileSync(join(nextDir, f), 'utf8').trim().replace(/\s+/g, ' ');
      console.log(`docs/ready/next/${f}\n  ${text.length > 240 ? text.slice(0, 240) + '…' : text}`);
    }
  } else if (cmd === 'add') {
    const before = args.find((a) => a.startsWith('--before='))?.slice(9);
    const text = args
      .slice(1)
      .filter((a) => !a.startsWith('--'))
      .join(' ')
      .trim()
      .replace(/^- /, '');
    if (!text || (before !== undefined && !/^\d{1,3}$/.test(before))) {
      console.error('usage: node scripts/ready.mjs add [--before=NNN] "**`game`, what** (tier): …"');
      process.exit(2);
    }
    mkdirSync(nextDir, { recursive: true });
    const n = numberFor(lines(), before === undefined ? undefined : Number(before));
    const path = join(nextDir, `${String(n).padStart(3, '0')}-${slug(text)}.md`);
    writeFileSync(path, relink(text) + '\n');
    console.log(path);
  } else {
    console.error('usage: node scripts/ready.mjs [list] | add [--before=NNN] "line"');
    process.exit(2);
  }
}
