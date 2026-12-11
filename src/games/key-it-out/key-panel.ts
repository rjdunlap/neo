import { Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { LifetimeContext } from '../../engine/lifetime';
import { paint, partShapes } from './art';
import {
  NAMES,
  OTHER_WORDS,
  bothWords,
  entryOf,
  isQ,
  oneWords,
  questionWords,
  type Board,
  type Branch,
  type Entry,
  type Page,
} from './logic';
import { entryParts, rowParts, type Box } from './layout';
import { ScrollRows } from './scroll-rows';

/**
 * What a touch on the Key page means: a question, or one of its two branch ends. With level 6's entry open, `yes` and `no`
 * are the entry's two name ends, `one` and `other` their words, `lead` the lead row's words and `back` its back arrow.
 */
export type KeyTarget = { q: number; end: 'question' | 'yes' | 'no' | 'back' | 'lead' | 'one' | 'other' };

/** What the page shows lit: the questions followed, the branch ends taken, a hint's path and a fault's question. */
export interface KeyLights {
  trail: readonly number[];
  taken: ReadonlySet<string>;
  hint: ReadonlySet<number>;
  hintName: number | null;
  fault: number | null;
  /** The name a fault is about, so a fault at the entry lights that name's line. */
  faultName: number | null;
}

/** An open book, the entry's sign at the end of the branch that leads to it. */
export function bookIcon(g: Graphics, x: number, y: number, k = 1) {
  const w = 24 * k,
    h = 30 * k;
  for (const side of [-1, 1]) {
    const x0 = x + (side < 0 ? -w : 0);
    g.roundRect(x0, y - h / 2, w, h, 4 * k)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: swatch.blue.line });
    for (let r = 0; r < 3; r++)
      g.moveTo(x0 + 5 * k, y - h / 2 + (9 + r * 7) * k)
        .lineTo(x0 + w - 5 * k, y - h / 2 + (9 + r * 7) * k)
        .stroke({ width: 2, color: swatch.blue.line, alpha: 0.6 });
  }
  g.moveTo(x, y - h / 2)
    .lineTo(x, y + h / 2)
    .stroke({ width: 3, color: swatch.blue.line });
}

/** Where a part's own drawing sits in the creature, so a question's icon shows the asked value on its own. */
const PART_MID = [
  { x: -66, y: -58 },
  { x: 8, y: 6 },
  { x: 102, y: -20 },
  { x: 13, y: 82 },
];
const ICON_K = [0.55, 0.42, 0.55, 0.5];

/** A question's icon: the asked part, drawn with the asked value. */
export function partIcon(g: Graphics, part: number, v: number, x: number, y: number) {
  const k = ICON_K[part];
  const m = PART_MID[part];
  const shapes =
    part === 0
      ? [{ k: 'circle' as const, x: -66, y: -34, r: 30, f: 'body' as const }, ...partShapes(0, v)]
      : partShapes(part, v);
  paint(g, shapes, x - m.x * k, y - m.y * k, k, { colour: false, sw: swatch.white });
}

/** The Key page: one row per question, its number, icon and words, and its Yes and No ends. */
export class KeyPanel extends ScrollRows<KeyTarget> {
  private readonly art = new Graphics();
  private readonly icons = new Graphics();
  private readonly shade = new Graphics();
  /** Level 6's written entry, and whether the page is turned to it. */
  readonly entry: Entry | null;
  open = false;

  constructor(
    private readonly board: Board,
    life: LifetimeContext,
    act: (t: KeyTarget) => void,
    live: () => boolean,
  ) {
    super(life, act, live);
    this.entry = entryOf(board);
    for (const g of [this.art, this.icons, this.shade]) g.eventMode = 'none';
    this.rows.addChild(this.shade, this.art, this.icons);
  }

  /** The key's printed rows: level 6 prints its last question as the entry, so the key has one row fewer. */
  protected get count() {
    if (this.open) return 3;
    return this.board.key.length - (this.entry ? 1 : 0);
  }

  protected boxAt(t: KeyTarget): Box {
    if (this.open) {
      const [row, part] = ENTRY_SPOT[t.end];
      return entryParts(this.l, row)[part];
    }
    if (t.end === 'question' || t.end === 'yes' || t.end === 'no') return rowParts(this.l, t.q)[t.end];
    throw new Error(`${t.end} is only on the entry`);
  }

  /** The branch end that leads to the entry. */
  entryEnd(): KeyTarget | null {
    const e = this.entry;
    if (!e) return null;
    for (let q = 0; q < e.q; q++)
      for (const end of ['yes', 'no'] as const) {
        const b = this.board.key[q][end];
        if (isQ(b) && b.q === e.q) return { q, end };
      }
    return null;
  }

  /** The branch end that gives `name`. */
  endOf(name: number): KeyTarget {
    for (let q = 0; q < this.board.key.length; q++)
      for (const end of ['yes', 'no'] as const) {
        const b = this.board.key[q][end];
        if (!isQ(b) && b.name === name) return { q, end };
      }
    throw new Error(`no branch gives ${name}`);
  }

  protected targetAt(x: number, y: number): KeyTarget | null {
    const q = Math.floor((y + this.scroll) / this.l.row);
    if (this.open && this.entry) {
      if (q < 0 || q > 2) return null;
      const e = entryParts(this.l, q).end;
      const onEnd = x <= e.x + e.w / 2 + 5;
      const end = (
        [
          ['back', 'lead'],
          ['yes', 'one'],
          ['no', 'other'],
        ] as const
      )[q][onEnd ? 0 : 1];
      return { q: this.entry.q, end };
    }
    if (q < 0 || q >= this.count) return null;
    const parts = rowParts(this.l, q);
    for (const end of ['yes', 'no'] as const) {
      const b = parts[end];
      if (Math.abs(x - b.x) <= b.w / 2 + 5 && Math.abs(y + this.scroll - b.y) <= this.l.row / 2)
        return { q, end };
    }
    return { q, end: 'question' };
  }

  /** Draw every row from the page and what is lit. */
  draw(page: Page, chosenName: number | null, lights: KeyLights) {
    const l = this.l;
    const W = l.page.w;
    this.clearTexts();
    this.art.clear();
    this.icons.clear();
    this.shade
      .clear()
      .roundRect(0, 0, W, Math.max(l.page.h, this.count * this.l.row), 22)
      .fill({ color: cream, alpha: 0.94 });
    if (this.open && this.entry) return this.drawEntry(this.entry, page, chosenName, lights);
    const text = this.text.bind(this);
    this.board.key.forEach((q, i) => {
      if (i >= this.count) return;
      const parts = rowParts(l, i);
      const top = i * this.l.row;
      const lit = lights.trail.includes(i);
      if (lights.hint.has(i) || lights.fault === i || lit)
        this.art
          .roundRect(4, top + 4, W - 8, this.l.row - 8, 18)
          .fill(
            lights.fault === i
              ? swatch.red.light
              : lights.hint.has(i)
                ? swatch.yellow.light
                : swatch.teal.light,
          );
      if (i > 0)
        this.art
          .moveTo(16, top)
          .lineTo(W - 16, top)
          .stroke({ width: 2, color: wood.light });
      // The number, the icon and the question.
      const qb = parts.question;
      const mid = top + this.l.row / 2;
      // A question cell too narrow for words (the school level's key beside the caption bubble on a tablet) shows its
      // number and the part's drawing; tapping it still speaks the question.
      const narrow = qb.w < 200;
      this.art.circle(narrow ? 28 : 36, mid, narrow ? 22 : 26).fill(lit ? swatch.teal.fill : wood.light);
      text(String(i + 1), 30, narrow ? 28 : 36, mid);
      partIcon(this.icons, q.part, q.value, narrow ? 82 : 100, mid);
      if (!narrow) {
        // The question wraps onto two lines in a narrow panel rather than shrinking.
        const words = text(questionWords(q.part, q.value), 25, 0, mid);
        words.style.wordWrap = true;
        words.style.wordWrapWidth = Math.max(120, qb.w - 140);
        words.style.align = 'left';
        if (words.height > this.l.row - 12) words.scale.set((this.l.row - 12) / words.height);
        words.anchor.set(0, 0.5);
        words.x = 136;
      }
      for (const end of ['yes', 'no'] as const) {
        const b = parts[end];
        const branch: Branch = q[end];
        const taken = lights.taken.has(`${i}${end}`);
        const named = !isQ(branch);
        const name = named ? branch.name : null;
        const on = name === null ? -1 : page.names.indexOf(name);
        const stamped = on >= 0 && page.stamped[on];
        const hinted = name !== null && name === lights.hintName;
        const fill = stamped
          ? 0xe6e2da
          : name !== null && name === chosenName
            ? swatch.green.light
            : named
              ? 0xffffff
              : wood.light;
        this.art
          .roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 16)
          .fill(fill)
          .stroke({
            width: taken || hinted ? 6 : 3,
            color: hinted ? swatch.yellow.line : taken ? swatch.teal.line : named ? wood.line : wood.fill,
          });
        text(end === 'yes' ? 'Yes' : 'No', 22, b.x - b.w / 2 + 28, b.y - b.h / 2 + 18, 0x6b6b78);
        if (named) {
          text(NAMES[name!], 28, b.x, b.y + 8, stamped ? 0x9c98a6 : ink, b.w - 16);
          if (on >= 0) {
            this.art
              .circle(b.x + b.w / 2 - 18, b.y - b.h / 2 + 18, 15)
              .fill(stamped ? 0x9c98a6 : swatch.blue.fill);
            text(String(on + 1), 20, b.x + b.w / 2 - 18, b.y - b.h / 2 + 18, 0xffffff);
          }
        } else if (this.entry && (branch as { q: number }).q === this.entry.q) {
          // The branch that leads to the entry ends in an open book and the word.
          bookIcon(this.art, b.x, b.y - 6, b.w < 150 ? 0.85 : 1);
          text('Entry', 22, b.x, b.y + 30);
        } else text(`→ ${(branch as { q: number }).q + 1}`, 30, b.x + 8, b.y + 6);
      }
    });
  }

  /**
   * The entry view: the lead ("Both have fanned tails.") with a back arrow to the key, then each name's end and its line
   * ("The one with a crest.", "The other one."). Words wrap onto two lines; a panel too narrow for words shows the part.
   */
  private drawEntry(e: Entry, page: Page, chosenName: number | null, lights: KeyLights) {
    const l = this.l;
    const W = l.page.w;
    const text = this.text.bind(this);
    const rows: { name: number | null; words: string; icon: { part: number; value: number } | null }[] = [
      { name: null, words: e.lead ? bothWords(e.lead.part, e.lead.value) : '', icon: e.lead },
      { name: e.one, words: oneWords(e.part, e.value), icon: { part: e.part, value: e.value } },
      { name: e.other, words: OTHER_WORDS, icon: null },
    ];
    rows.forEach((r, i) => {
      const { end: b, words: wb } = entryParts(l, i);
      const top = i * l.row;
      const fault = lights.fault === e.q && r.name !== null && r.name === lights.faultName;
      const hinted = r.name !== null && r.name === lights.hintName;
      if (fault || hinted)
        this.art
          .roundRect(4, top + 4, W - 8, l.row - 8, 18)
          .fill(fault ? swatch.red.light : swatch.yellow.light);
      if (i > 0)
        this.art
          .moveTo(16, top)
          .lineTo(W - 16, top)
          .stroke({ width: 2, color: wood.light });
      if (r.name === null) {
        // The back arrow returns to the key.
        this.art
          .roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 16)
          .fill(swatch.yellow.light)
          .stroke({ width: 3, color: wood.line });
        const s = 18;
        this.art.poly([b.x - s, b.y, b.x + s * 0.7, b.y - s, b.x + s * 0.7, b.y + s]).fill(wood.line);
      } else {
        const end = i === 1 ? 'yes' : 'no';
        const taken = lights.taken.has(`${e.q}${end}`);
        const on = page.names.indexOf(r.name);
        const stamped = on >= 0 && page.stamped[on];
        this.art
          .roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 16)
          .fill(stamped ? 0xe6e2da : r.name === chosenName ? swatch.green.light : 0xffffff)
          .stroke({
            width: taken || hinted ? 6 : 3,
            color: hinted ? swatch.yellow.line : taken ? swatch.teal.line : wood.line,
          });
        text(NAMES[r.name], 28, b.x, b.y, stamped ? 0x9c98a6 : ink, b.w - 16);
        if (on >= 0) {
          this.art
            .circle(b.x + b.w / 2 - 18, b.y - b.h / 2 + 18, 15)
            .fill(stamped ? 0x9c98a6 : swatch.blue.fill);
          text(String(on + 1), 20, b.x + b.w / 2 - 18, b.y - b.h / 2 + 18, 0xffffff);
        }
      }
      // The line's part drawing (the lead's two parts share the row), then its words if they fit.
      const narrow = wb.w < 170;
      let x = wb.x - wb.w / 2;
      if (i === 0 && narrow) {
        if (e.lead) partIcon(this.icons, e.lead.part, e.lead.value, x + 36, b.y);
        partIcon(this.icons, e.part, e.value, x + 104, b.y);
        return;
      }
      if (r.icon) {
        partIcon(this.icons, r.icon.part, r.icon.value, x + 36, b.y);
        x += 72;
      }
      if (narrow && r.icon) return;
      const words = text(r.words, 25, 0, b.y);
      words.style.wordWrap = true;
      words.style.wordWrapWidth = Math.max(100, wb.x + wb.w / 2 - x - 4);
      words.style.align = 'left';
      if (words.height > l.row - 12) words.scale.set((l.row - 12) / words.height);
      words.anchor.set(0, 0.5);
      words.x = x;
    });
  }
}

/** Which entry row and part a target names. */
const ENTRY_SPOT: Record<KeyTarget['end'], [number, 'end' | 'words']> = {
  back: [0, 'end'],
  lead: [0, 'words'],
  question: [0, 'words'],
  yes: [1, 'end'],
  one: [1, 'words'],
  no: [2, 'end'],
  other: [2, 'words'],
};
