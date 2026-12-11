import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { drawSketch, habitIcon } from './art';
import { KeyPanel, type KeyTarget } from './key-panel';
import { TablePanel, type TableTarget } from './table-panel';
import { layout, sketchCells, type Box, type Layout } from './layout';
import {
  Misses,
  NAMES,
  OPEN_LINE,
  OTHER_LINE,
  bothLine,
  oneLine,
  PARTS,
  VALUES,
  done,
  cellLine,
  fault,
  faultLine,
  faultWorking,
  give,
  hint,
  hintWorking,
  isQ,
  judged,
  lift,
  makeBoard,
  newPage,
  noteLine,
  noteWords,
  pageKey,
  planFor,
  stamp,
  type Board,
  type Fault,
  type Hint,
  type Page,
} from './logic';
import { stampMark } from './common';

const line = (id: string) => id as LineId;
const nameLine = (n: number) => line(`key.name.${NAMES[n].toLowerCase()}`);

type Tab = 'sketches' | 'key' | 'table';
/** `stamping`: the warden is stamping three (two at level 5); `reveal`: the last stamping colours the page in. */
type Phase = 'play' | 'stamping' | 'reveal' | 'done';

/** Seconds between the warden's stamps, and between sketches colouring in at the end. */
const STAMP_PACE = 0.32;

const NOTE_START = 'Choose a sketch, then follow the key from question 1 to a name.';

/** A box drawn as a button: a rounded card with a wood edge. */
function card(g: Graphics, b: Box, fill: number, edge: number = wood.line, width = 4) {
  g.roundRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 20)
    .fill(fill)
    .stroke({ width, color: edge });
}

function arrow(g: Graphics, b: Box, dir: 1 | -1) {
  card(g, b, swatch.yellow.light, wood.line);
  const s = b.w * 0.22;
  g.poly([b.x + dir * s, b.y, b.x - dir * s * 0.7, b.y - s, b.x - dir * s * 0.7, b.y + s]).fill(wood.line);
}

class KeyItOut implements Game {
  readonly level: number;
  readonly board: Board;
  page: Page;
  chosen = 0;
  tab: Tab = 'sketches';
  phase: Phase = 'play';
  finished = false;
  /** The questions followed from the one first tapped, and the branch ends taken on the way. */
  trail: number[] = [];
  taken = new Set<string>();
  /** The hint showing, and the page it was given on; asking again on the same page is free. */
  hintNow: (Hint & { at: string }) | null = null;
  /** Level 6: whether the Key page is turned to the written entry. */
  entryOpen = false;
  /** The fault showing: a question or a table cell lit. */
  faultNow: Fault | null = null;
  /** Sketches coloured in by the end. */
  private coloured = new Set<number>();
  private readonly score = newTally();
  private readonly counted = new Misses();
  private gen = 0;
  /** Bumped to stop a reading of the notes. */
  private reading = 0;
  private L: Layout;
  private clock = 0;
  private noteText = NOTE_START;
  private readonly backdrop: Backdrop;
  private readonly chrome = new Graphics();
  private readonly glow = new Graphics();
  private readonly big = new Graphics();
  private readonly stripTexts = new Container();
  readonly prev = new Container();
  readonly next = new Container();
  readonly plate = new Container();
  readonly sketchesTab = new Container();
  readonly keyTab = new Container();
  readonly tableTab = new Container();
  /** The sketch's number and margin notes above its plate: a tap reads the notes. */
  readonly notesSpot = new Container();
  readonly help = new Container();
  private readonly note: Text = label('', 26);
  /** The Sketches page: one tap target per sketch. */
  readonly cells: Container[] = [];
  private readonly cellArt = new Graphics();
  private readonly cellTexts = new Container();
  readonly key: KeyPanel;
  /** Levels 3–4: the habits table. */
  readonly table: TablePanel | null;

  constructor(private readonly ctx: GameContext) {
    this.level = planFor(ctx.level).level;
    this.board = makeBoard(this.level, ctx.rng);
    this.page = newPage(this.board);
    this.backdrop = new Backdrop(
      {
        sky: [0xcfe6f7, 0xf6ecd6],
        hills: [0xb6d8e6, 0x9cc9d9, 0xcfe3c0],
        horizon: 0.24,
        clouds: 2,
        sun: false,
        seed: 211,
      },
      ctx.view,
    );
    this.L = this.lay(ctx.view);
    for (const g of [this.chrome, this.glow, this.big, this.cellArt]) g.eventMode = 'none';
    this.stripTexts.eventMode = this.cellTexts.eventMode = 'none';
    this.note.eventMode = 'none';
    this.note.style.wordWrap = true;
    this.note.style.fontWeight = '500';
    this.key = new KeyPanel(
      this.board,
      ctx,
      (t) => this.tapKey(t),
      () => this.phase === 'play',
    );
    this.table = this.board.table
      ? new TablePanel(
          this.board,
          ctx,
          (t) => this.tapTable(t),
          () => this.phase === 'play',
        )
      : null;
    onTap(this.prev, () => this.step(-1));
    onTap(this.next, () => this.step(1));
    onTap(this.plate, () => this.liftChosen());
    onTap(this.sketchesTab, () => this.open('sketches'));
    onTap(this.keyTab, () => this.open('key'));
    onTap(this.tableTab, () => this.open('table'));
    onTap(this.notesSpot, () => this.readNotes());
    onTap(this.help, () => this.askForHint());
    this.board.sketches.forEach((_, i) => {
      const c = new Container();
      onTap(c, () => this.choose(i, true));
      this.cells.push(c);
    });
    ctx.stage.addChild(
      this.backdrop,
      this.chrome,
      this.big,
      this.stripTexts,
      this.note,
      ...this.cells,
      this.cellArt,
      this.cellTexts,
      this.key,
      ...(this.table ? [this.table] : []),
      this.glow,
      this.prev,
      this.next,
      this.plate,
      this.sketchesTab,
      this.keyTab,
      this.tableTab,
      this.notesSpot,
      this.help,
    );
    this.resize(ctx.view);
  }

  /** What a scripted play reads. */
  get state() {
    return {
      level: this.level,
      chosen: this.chosen,
      tab: this.tab,
      phase: this.phase,
      names: this.page.names.slice(),
      stamped: this.page.stamped.slice(),
      answer: this.board.sketches.map((s) => s.name),
      misses: this.score.misses,
      hints: this.score.hints,
      hint: this.hintNow
        ? { sketch: this.hintNow.sketch, name: this.hintNow.name, line: this.hintNow.line }
        : null,
      fault: this.faultNow?.kind === 'key' ? this.faultNow.q : null,
      entry: this.entryOpen,
      tableFault: this.faultNow?.kind === 'table' ? this.faultNow.habit : null,
      note: this.noteText,
      finished: this.finished,
    };
  }

  start() {
    void this.ctx.instruct(line('key.start'));
  }

  destroy() {
    this.finished = true;
    this.gen++;
  }

  // ---- choosing and reading ----

  private choose(i: number, fromPage = false) {
    if (this.phase !== 'play') return;
    sfx.tick();
    this.reading++;
    if (this.chosen !== i) {
      this.chosen = i;
      this.trail = [];
      this.taken.clear();
      this.setEntry(false);
    }
    // Upright, choosing a sketch on its page opens the key for it; its strip stays in view.
    if (fromPage && this.L.upright) this.tab = 'key';
    this.draw();
  }

  private step(d: 1 | -1) {
    const n = this.board.sketches.length;
    this.choose((this.chosen + d + n) % n);
  }

  /** Turn the Key page to level 6's entry, or back to the key. */
  private setEntry(open: boolean) {
    if (!this.key.entry || this.entryOpen === open) return;
    this.entryOpen = this.key.open = open;
    this.key.setScroll(0);
  }

  private open(tab: Tab) {
    // The Key tab also turns the page back from the entry to the key.
    if (tab === 'key' && this.entryOpen) {
      sfx.tick();
      this.setEntry(false);
      this.tab = tab;
      return void this.draw();
    }
    if (this.tab === tab) return;
    sfx.tick();
    this.tab = tab;
    this.draw();
  }

  private tapKey(t: KeyTarget) {
    if (this.phase !== 'play') return;
    const q = this.board.key[t.q];
    const e = this.key.entry;
    if (t.end === 'back') {
      sfx.tick();
      this.setEntry(false);
      return void this.draw();
    }
    if (e && (t.end === 'lead' || t.end === 'one' || t.end === 'other')) {
      sfx.pop(5);
      const id =
        t.end === 'lead'
          ? e.lead && bothLine(e.lead.part, e.lead.value)
          : t.end === 'one'
            ? oneLine(e.part, e.value)
            : OTHER_LINE;
      if (id) void this.ctx.say(line(id));
      return;
    }
    if (t.end !== 'yes' && t.end !== 'no') {
      sfx.pop(5);
      this.trail = [t.q];
      this.taken.clear();
      void this.ctx.say(line(`key.q.${PARTS[q.part]}.${VALUES[PARTS[q.part]][q.value]}`));
      this.draw();
      return;
    }
    const b = q[t.end];
    if (e && isQ(b) && b.q === e.q) {
      // The branch that ends in the entry turns the page to it.
      sfx.pop(7);
      this.taken.add(`${t.q}${t.end}`);
      this.setEntry(true);
      void this.ctx.say(line(OPEN_LINE));
      this.draw();
      return;
    }
    if (isQ(b)) {
      // Following a branch lights the question it leads to, and checks nothing.
      sfx.pop(7);
      if (this.trail.at(-1) !== t.q) this.trail = [t.q];
      this.trail.push(b.q);
      this.taken.add(`${t.q}${t.end}`);
      const next = this.board.key[b.q];
      this.key.reveal(b.q);
      void this.ctx.say(line(`key.q.${PARTS[next.part]}.${VALUES[PARTS[next.part]][next.value]}`));
      this.draw();
      return;
    }
    this.taken.add(`${t.q}${t.end}`);
    this.giveName(b.name);
  }

  private tapTable(t: TableTarget) {
    if (this.phase !== 'play') return;
    const c = this.board.guide[t.row];
    if (t.cell < 0) return this.giveName(c.name);
    sfx.pop(5);
    void this.ctx.say(line(cellLine(t.cell, c.habits![t.cell])));
  }

  /** Read the chosen sketch's margin notes aloud, one after another. */
  private async readNotes() {
    const s = this.board.sketches[this.chosen];
    if (this.phase !== 'play' || !s.notes.length) return;
    sfx.tick();
    const g = ++this.reading;
    const own = this.board.table!.get(s.name)!;
    for (const h of s.notes) {
      await this.ctx.say(line(noteLine(h, own[h])));
      // Choosing another sketch, naming, or tapping the notes again stops the reading.
      if (g !== this.reading || this.finished) return;
    }
  }

  // ---- naming ----

  /** Give `name` to the chosen sketch. */
  giveName(name: number) {
    if (this.phase !== 'play') return;
    this.reading++;
    const on = this.page.names.indexOf(name);
    if (this.page.stamped[this.chosen] || (on >= 0 && this.page.stamped[on])) {
      sfx.tick();
      void this.ctx.say(
        line(this.page.stamped[this.chosen] ? 'key.locked' : `key.name.${NAMES[name].toLowerCase()}`),
      );
      return;
    }
    const next = give(this.page, this.chosen, name);
    if (!next) {
      void this.ctx.say(nameLine(name));
      return;
    }
    sfx.pluck(4, 0.3);
    this.settle(next);
    void this.ctx.say(nameLine(name));
  }

  private liftChosen() {
    if (this.phase !== 'play') return;
    const next = lift(this.page, this.chosen);
    if (!next) return void sfx.tick();
    sfx.whoosh();
    this.page = next;
    this.faultNow = null;
    this.draw();
  }

  /** A naming happened: stamp three (two at level 5) if that many are right, or judge a page whose last blank plate it filled. */
  private settle(next: Page) {
    const s = stamp(this.board, next);
    const before = this.page;
    this.page = next;
    this.faultNow = null;
    this.draw();
    if (s.stamped.length) return void this.stampRight(s.page, s.stamped);
    if (judged(before, this.page)) this.wrongPage();
  }

  private async stampRight(after: Page, which: number[]) {
    const g = ++this.gen;
    this.phase = 'stamping';
    this.hintNow = null;
    await this.ctx.tw.wait(0.35);
    for (const [k, i] of which.entries()) {
      if (g !== this.gen) return;
      this.page = { names: this.page.names, stamped: this.page.stamped.map((x, j) => x || j === i) };
      sfx.bell(3 + k * 2, 0.32);
      this.draw();
      await this.ctx.tw.wait(STAMP_PACE);
    }
    if (g !== this.gen) return;
    this.page = after;
    this.noteText = `Stamped: sketches ${which
      .map((i) => i + 1)
      .join(', ')
      .replace(/, (\d+)$/, ' and $1')}.`;
    if (done(this.page)) return void this.end(g);
    this.phase = 'play';
    // Choose the next sketch still to name.
    const open = this.page.stamped.findIndex((x, i) => !x && this.page.names[i] === null);
    if (this.page.stamped[this.chosen]) {
      this.chosen = open >= 0 ? open : this.page.stamped.indexOf(false);
      this.setEntry(false);
    }
    this.trail = [];
    this.taken.clear();
    this.draw();
    void this.ctx.say(line(which.length === 2 ? 'key.stamped-pair' : 'key.stamped'));
  }

  /** A full page that does not hold: a boing and what on the page rules a name out. One miss per distinct page. */
  private wrongPage() {
    const f = fault(this.board, this.page)!;
    const due = this.counted.count(this.page) && missEvery(this.score);
    sfx.boing();
    this.chosen = f.sketch;
    this.faultNow = f;
    this.trail = [];
    this.taken.clear();
    this.hintNow = null;
    // A key fault opens the key at its question; a note's opens the table at the name's row.
    if (f.kind === 'key') {
      if (this.L.upright || this.tab === 'table') this.tab = 'key';
      // A fault at level 6's entry opens the entry with the named creature's line lit.
      this.setEntry(f.q === this.key.entry?.q);
      this.key.reveal(f.q);
    } else {
      this.tab = 'table';
      this.table!.reveal(this.table!.rowOf(f.name));
    }
    this.noteText = faultWorking(f, this.board);
    this.draw();
    const g = this.gen;
    const at = pageKey(this.page);
    void this.ctx.say(line(faultLine(f))).then(() => {
      // The second counted miss of the round brings one assisted hint, for the page it was earned on.
      if (due && g === this.gen && this.phase === 'play' && pageKey(this.page) === at) this.showHint();
    });
  }

  // ---- hints ----

  readonly hintLabel = 'Help';

  /** Walk the chain to the first sketch without its right name, and show the working. New hints count once. */
  private showHint() {
    const at = pageKey(this.page);
    if (this.hintNow?.at !== at) {
      const h = hint(this.board, this.page);
      if (!h) return;
      hinted(this.score);
      this.hintNow = { ...h, at };
    }
    const h = this.hintNow;
    this.chosen = h.sketch;
    this.faultNow = null;
    this.trail = [];
    this.taken.clear();
    // A hint a note settles opens the Table at the name's row; any other, the Key at the name's branch.
    if (h.line === 'note') this.tab = 'table';
    else if (this.L.upright || this.tab === 'table') this.tab = 'key';
    // A hint that ends at level 6's entry opens it with the right name's line lit.
    const e = this.key.entry;
    this.setEntry(!!e && (h.name === e.one || h.name === e.other));
    this.key.reveal(this.key.endOf(h.name).q);
    this.table?.reveal(this.table.rowOf(h.name));
    this.noteText = hintWorking(this.board, h);
    this.draw();
    void this.ctx.say(line(`key.hint.${h.line}`));
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.finished || this.phase !== 'play') return;
    sfx.tick();
    this.showHint();
  }

  // ---- the end ----

  private async end(g: number) {
    this.phase = 'reveal';
    this.hintNow = null;
    this.faultNow = null;
    this.trail = [];
    this.taken.clear();
    if (this.L.upright) this.tab = 'sketches';
    this.noteText = 'Every sketch has its name.';
    this.draw();
    for (let i = 0; i < this.board.sketches.length; i++) {
      await this.ctx.tw.wait(STAMP_PACE * 0.8);
      if (g !== this.gen) return;
      this.coloured.add(i);
      sfx.bell(1 + (i % 5), 0.22);
      this.draw();
    }
    this.phase = 'done';
    this.finished = true;
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say(line('key.done'));
    if (g !== this.gen) return;
    await this.ctx.tw.wait(0.4);
    if (g !== this.gen) return;
    this.ctx.finish(tally(this.score));
  }

  // ---- drawing ----

  private plateWords(i: number) {
    const n = this.page.names[i];
    return n === null ? '?' : NAMES[n];
  }

  private draw() {
    const L = this.L;
    const { showSketches, showKey, showTable } = this.shown();
    const c = this.chrome.clear();
    for (const t of this.stripTexts.removeChildren()) t.destroy();
    for (const t of this.cellTexts.removeChildren()) t.destroy();
    const text = (
      into: Container,
      s: string,
      size: number,
      x: number,
      y: number,
      color = ink,
      maxW = Infinity,
    ) => {
      const t = label(s, size, color);
      if (t.width > maxW) t.scale.set(maxW / t.width);
      t.position.set(x, y);
      into.addChild(t);
      return t;
    };

    // The strip: the chosen sketch drawn large, its number over its name plate, and the arrows.
    const s = L.strip;
    c.roundRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 26)
      .fill({ color: cream, alpha: 0.96 })
      .stroke({ width: 4, color: wood.fill });
    const chosen = this.board.sketches[this.chosen];
    const stamped = this.page.stamped[this.chosen];
    this.big.clear();
    drawSketch(
      this.big,
      chosen.look,
      chosen.hidden,
      chosen.name,
      L.sketchAt.x,
      L.sketchAt.y,
      L.sketchAt.k,
      this.coloured.has(this.chosen),
    );
    if (L.prev) arrow(c, L.prev, -1);
    if (L.next) arrow(c, L.next, 1);
    const p = L.plate;
    // The sketch's number, and under it the warden's margin notes, each with its habit's icon.
    const own = this.board.table?.get(chosen.name);
    // The notes are a target only when the sketch has some.
    this.notesSpot.eventMode = chosen.notes.length ? 'static' : 'none';
    text(this.stripTexts, `Sketch ${this.chosen + 1}`, 30, p.x, chosen.notes.length ? 46 : 78);
    chosen.notes.forEach((h, k) => {
      const y = 84 + k * 30;
      const t = text(this.stripTexts, noteWords(h, own![h]), 25, p.x + 14, y, 0x4a4652, p.w - 30);
      habitIcon(this.big, h, own![h], p.x + 14 - t.width / 2 - 16, y, 0.36);
    });
    card(
      c,
      p,
      stamped ? 0xe6e2da : 0xffffff,
      this.hintNow?.sketch === this.chosen ? swatch.yellow.line : wood.line,
      4,
    );
    text(
      this.stripTexts,
      this.plateWords(this.chosen),
      30,
      p.x,
      p.y,
      this.page.names[this.chosen] === null ? 0x9c98a6 : ink,
      p.w - 20,
    );
    if (stamped) stampMark(c, p.x + p.w / 2 - 6, p.y - p.h / 2 + 4, 24);

    // The tabs and Help.
    const tabs = L.tabs;
    if (tabs.sketches) {
      card(
        c,
        tabs.sketches,
        this.tab === 'sketches' ? swatch.teal.light : 0xffffff,
        wood.line,
        this.tab === 'sketches' ? 6 : 3,
      );
      text(this.stripTexts, 'Sketches', 32, tabs.sketches.x, tabs.sketches.y);
    }
    // Sideways the Key page is always open unless the Table is, so its tab is lit only beside a Table tab.
    const keyLit = showKey && (L.upright || !!tabs.table);
    card(c, tabs.key, keyLit ? swatch.teal.light : 0xffffff, wood.line, keyLit ? 6 : 3);
    text(this.stripTexts, 'Key', 32, tabs.key.x, tabs.key.y);
    if (tabs.table) {
      card(c, tabs.table, showTable ? swatch.teal.light : 0xffffff, wood.line, showTable ? 6 : 3);
      text(this.stripTexts, 'Table', 32, tabs.table.x, tabs.table.y);
    }
    card(c, tabs.help, swatch.yellow.fill, wood.line, 4);
    text(this.stripTexts, 'Help', 32, tabs.help.x, tabs.help.y);

    // The warden's note.
    const nb = L.note;
    c.roundRect(nb.x - nb.w / 2, nb.y - nb.h / 2, nb.w, nb.h, 18)
      .fill({ color: 0xfffbea, alpha: 0.96 })
      .stroke({ width: 3, color: wood.light });
    this.note.text = this.noteText;
    this.note.style.wordWrapWidth = nb.w - 36;
    this.note.scale.set(1);
    if (this.note.height > nb.h - 16) this.note.scale.set((nb.h - 16) / this.note.height);
    this.note.position.set(nb.x, nb.y);

    // The Sketches page.
    const cells = sketchCells(L, this.board.sketches.length);
    this.cellArt.clear();
    this.cellArt.visible = this.cellTexts.visible = showSketches;
    if (showSketches) {
      const pb = L.sketches;
      this.cellArt
        .roundRect(pb.x - pb.w / 2, pb.y - pb.h / 2, pb.w, pb.h, 22)
        .fill({ color: cream, alpha: 0.9 });
    }
    cells.forEach((b, i) => {
      const cell = this.cells[i];
      cell.visible = showSketches;
      cell.hitArea = new Rectangle(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      if (!showSketches) return;
      const sk = this.board.sketches[i];
      const isChosen = i === this.chosen;
      card(
        this.cellArt,
        b,
        this.page.stamped[i] ? 0xf2efe8 : 0xffffff,
        isChosen ? swatch.teal.line : wood.light,
        isChosen ? 6 : 3,
      );
      // A wide cell has the drawing on the left and the number over the plate on the right; a narrow one has them below.
      const wide = b.w > b.h * 1.6;
      const k = wide
        ? Math.min((b.h - 14) / 200, (b.w * 0.5) / 260)
        : Math.min((b.h * 0.62) / 200, (b.w - 16) / 260);
      const ax = wide ? b.x - b.w / 2 + 10 + 120 * k : b.x - 10 * k;
      const ay = wide ? b.y : b.y - b.h / 2 + 8 + 110 * k;
      drawSketch(this.cellArt, sk.look, sk.hidden, sk.name, ax, ay, k, this.coloured.has(i));
      const words = this.page.names[i] === null ? 0x9c98a6 : ink;
      if (wide) {
        const tx = (ax + 140 * k + b.x + b.w / 2) / 2;
        const tw = b.x + b.w / 2 - (ax + 140 * k) - 8;
        text(this.cellTexts, String(i + 1), 26, tx, b.y - b.h * 0.22, 0x6b6b78);
        text(this.cellTexts, this.plateWords(i), 26, tx, b.y + b.h * 0.14, words, tw);
      } else {
        text(this.cellTexts, String(i + 1), 24, b.x - b.w / 2 + 20, b.y - b.h / 2 + 22, 0x6b6b78);
        text(this.cellTexts, this.plateWords(i), 28, b.x, b.y + b.h / 2 - 24, words, b.w - 16);
      }
      if (this.page.stamped[i]) stampMark(this.cellArt, b.x + b.w / 2 - 24, b.y - b.h / 2 + 24, 17);
    });

    // The Key page.
    this.key.visible = showKey;
    if (showKey) {
      const h = this.hintNow;
      this.key.draw(this.page, this.page.names[this.chosen], {
        trail: this.trail,
        taken: this.taken,
        hint: new Set(h ? h.path : []),
        hintName: h?.name ?? null,
        fault: this.faultNow?.kind === 'key' ? this.faultNow.q : null,
        faultName: this.faultNow?.name ?? null,
      });
    }
    if (this.table) {
      this.table.visible = showTable;
      const f = this.faultNow;
      if (showTable)
        this.table.draw(this.page, this.page.names[this.chosen], {
          hintName: this.hintNow?.name ?? null,
          fault: f?.kind === 'table' ? { name: f.name, habit: f.habit } : null,
        });
    }
  }

  /** Which pages show: upright one at a time; sideways the Sketches always, beside the Key or the Table. */
  private shown() {
    const L = this.L;
    const showTable = !!this.table && this.tab === 'table';
    return {
      showSketches: !L.upright || this.tab === 'sketches',
      showKey: L.upright ? this.tab === 'key' : !showTable,
      showTable,
    };
  }

  /** The layout for this level: the habits table at levels 3–4, and the school sizes at level 5. */
  private lay(view: View): Layout {
    return layout(view, !!this.board.table, !!planFor(this.level).school);
  }

  resize(view: View) {
    this.L = this.lay(view);
    const L = this.L;
    this.backdrop.resize(view);
    const hit = (node: Container, b: Box) =>
      (node.hitArea = new Rectangle(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h));
    // The school level held sideways chooses from the sketch grid beside the key, so it has no arrows.
    this.prev.visible = !!L.prev;
    this.next.visible = !!L.next;
    if (L.prev) hit(this.prev, L.prev);
    if (L.next) hit(this.next, L.next);
    hit(this.plate, L.plate);
    hit(this.keyTab, L.tabs.key);
    hit(this.help, L.tabs.help);
    hit(this.notesSpot, L.notes);
    this.tableTab.visible = !!L.tabs.table;
    if (L.tabs.table) hit(this.tableTab, L.tabs.table);
    this.sketchesTab.visible = !!L.tabs.sketches;
    if (L.tabs.sketches) hit(this.sketchesTab, L.tabs.sketches);
    this.key.place(L);
    this.table?.place(L);
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    const h = this.hintNow;
    if (!h || this.phase !== 'play') return;
    // The hinted sketch's plate breathes.
    if (this.chosen === h.sketch) {
      const p = this.L.plate;
      const t = 6 + 4 * Math.sin(this.clock * 5);
      this.glow
        .roundRect(p.x - p.w / 2 - t, p.y - p.h / 2 - t, p.w + 2 * t, p.h + 2 * t, 24)
        .stroke({ width: 6, color: swatch.yellow.fill });
    }
  }

  /** Where a scripted play or the ghost finger taps for a key target, after sliding it into view: in the panel's coordinates. */
  keySpot(t: KeyTarget) {
    this.key.reveal(t.q);
    const b = this.key.boxOf(t);
    return { x: b.x, y: b.y };
  }

  /** Where a scripted play taps for a table target, after sliding it into view: in the panel's coordinates. */
  tableSpot(t: TableTarget) {
    this.table!.reveal(t.row);
    const b = this.table!.boxOf(t);
    return { x: b.x, y: b.y };
  }

  /** The key target that gives `name`. */
  nameEnd(name: number): KeyTarget {
    return this.key.endOf(name);
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.phase !== 'play') return null;
    const h = hint(this.board, this.page);
    if (!h) return null;
    if (this.chosen !== h.sketch) {
      if (this.L.upright && this.tab !== 'sketches')
        return { tap: { on: this.sketchesTab, ...centre(this.L.tabs.sketches!) } };
      return {
        tap: {
          on: this.cells[h.sketch],
          ...centre(sketchCells(this.L, this.board.sketches.length)[h.sketch]),
        },
      };
    }
    const { showKey, showTable } = this.shown();
    if (showTable && this.table)
      return { tap: { on: this.table, ...this.tableSpot({ row: this.table.rowOf(h.name), cell: -1 }) } };
    if (!showKey) return { tap: { on: this.keyTab, ...centre(this.L.tabs.key) } };
    // Level 6: turn to the entry for its two names, or back to the key for the others.
    const e = this.key.entry;
    if (e) {
      const atEntry = h.name === e.one || h.name === e.other;
      if (atEntry && !this.entryOpen) return { tap: { on: this.key, ...this.keySpot(this.key.entryEnd()!) } };
      if (!atEntry && this.entryOpen)
        return { tap: { on: this.key, ...this.keySpot({ q: e.q, end: 'back' }) } };
    }
    const spot = this.keySpot(this.nameEnd(h.name));
    return { tap: { on: this.key, ...spot } };
  }
}

const centre = (b: Box) => ({ x: b.x, y: b.y });

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new KeyItOut(ctx);
