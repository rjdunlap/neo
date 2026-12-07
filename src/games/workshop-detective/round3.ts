import { Container, Graphics, type Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrow, button, carve, drawLamp, drawPeg, frame, place, type Button } from './art';
import { benchLayout3 } from './layout';
import {
  LINE3,
  NOTES3,
  NO_MARKS3,
  OPENING3,
  check3,
  drawLook3,
  fitting,
  hintFor3,
  hintKey3,
  hintWords3,
  lampFor3,
  leverName3,
  missKey3,
  predicts3,
  recordLines3,
  rightMarks3,
  sameSetup3,
  setupWords3,
  toggle3,
  tryOn3,
  verdictWords3,
  type Hint3,
  type Look3,
  type Marks3,
  type Note3,
  type Setup3,
} from './logic3';
import {
  check4,
  claim4,
  firstSplittingSetup4,
  fitting4,
  flipSetting4,
  hintFor4,
  hintKey4,
  hintWords4,
  lampFor4,
  lookPeg,
  missKey4,
  recordLines4,
  rightMarks4,
  verdictWords4,
  type Hint4,
  type Peg,
  type Verdict4,
} from './logic4';

const line = (id: string) => id as LineId;

/**
 * Levels 2 and 3, the three-lever bench (docs/definitions/workshop-detective-2.md, workshop-detective-3.md): three
 * levers, three notes and up to eight records. Level 3 adds a wooden peg joining two levers on some lamps and the
 * "We cannot tell" button for cases no available test can separate.
 */
export class Round3 implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly lamp: Button;
  private readonly levers: Button[];
  private readonly pegLayer = new Graphics();
  private readonly pegTag = new Container();
  private readonly pegTagBg = new Graphics();
  private readonly pegTagText = label('These two move together.', 12);
  private readonly tryButton: Button;
  private readonly status = label('', 22);
  private readonly cards: Button[];
  private readonly notes: (Button & { name: Text })[];
  private readonly toggles: Button[][];
  private readonly helpButton: Button;
  private readonly cannotTellButton: Button;
  private readonly checkButton: Button;
  private readonly look: Look3;
  private readonly claimMode: boolean;
  private readonly peg: Peg | null;
  private readonly counts = newRequestTally();
  private readonly rejected = new Set<string>();
  private readonly hintsShown = new Set<string>();
  private records: Setup3[] = [...OPENING3];
  private setting: [0 | 1, 0 | 1, 0 | 1] = [0, 0, 0];
  private light: boolean | null = null;
  private marks: Marks3 = NO_MARKS3;
  private opened = false;
  private hint: Hint3 | Hint4 | null = null;
  private ringNotes = new Set<Note3>();
  private ringRecords = new Set<number>();
  private pulse: Note3[] = [];
  private lit: number | null = null;
  private latchFlash = false;
  private busy = false;
  private turn = 0;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.claimMode = ctx.level >= 3;
    this.look = drawLook3(ctx.rng);
    this.peg = this.claimMode ? lookPeg(this.look) : null;
    this.backdrop.eventMode = this.status.eventMode = 'none';
    this.pegLayer.eventMode = this.pegTag.eventMode = 'none';
    this.pegTagBg.eventMode = this.pegTagText.eventMode = 'none';
    this.pegTagText.style.wordWrap = true;
    this.pegTagText.style.wordWrapWidth = 126;
    this.pegTagText.style.align = 'center';
    this.pegTag.addChild(this.pegTagBg, this.pegTagText);
    this.status.style.wordWrap = true;
    this.root.addChild(this.backdrop, this.status);
    this.lamp = button(this.root, () => this.hearTag());
    this.levers = NOTES3.map((n) => button(this.root, () => this.flip(n)));
    this.root.addChild(this.pegLayer, this.pegTag);
    this.tryButton = button(this.root, () => this.tryIt(), 32);
    this.tryButton.text.text = 'Try it';
    this.cards = Array.from({ length: 8 }, (_, i) => button(this.root, () => this.hearRecord(i)));
    this.notes = NOTES3.map((n) => {
      const b = button(this.root, () => this.hearNote(n));
      const name = label('', 20);
      name.eventMode = 'none';
      b.node.addChild(name);
      return { ...b, name };
    });
    this.toggles = NOTES3.map((n) =>
      (['fits', 'out'] as const).map((mark) => button(this.root, () => this.mark(n, mark), 20)),
    );
    this.helpButton = button(this.root, () => this.askForHint(), 30);
    this.helpButton.text.text = 'Help';
    this.cannotTellButton = button(this.root, () => this.claim(), 24);
    this.cannotTellButton.text.text = 'We cannot tell';
    if (!this.claimMode) {
      this.cannotTellButton.node.visible = false;
      this.cannotTellButton.node.eventMode = 'none';
    }
    this.checkButton = button(this.root, () => this.check(), 30);
    this.checkButton.text.text = 'Check';
    ctx.stage.addChild(this.root);
    this.render();
  }

  start() {
    const turn = this.turn;
    void (async () => {
      await this.ctx.say(line('lamp3.new'));
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.say('lamp.tag');
      if (!this.ctx.alive || turn !== this.turn) return;
      if (this.claimMode && this.peg) {
        await this.ctx.say(line('lamp4.peg-tag'));
        if (!this.ctx.alive || turn !== this.turn) return;
      }
      await this.ctx.instruct(line(this.claimMode ? 'lamp4.start' : 'lamp3.start'));
    })();
  }

  private lampResult(s: Setup3): boolean {
    return this.claimMode ? lampFor4(this.look, s) : lampFor3(this.look, s);
  }

  private fittingNotes(): Note3[] {
    return this.claimMode ? fitting4(this.look, this.records) : fitting(this.look, this.records);
  }

  private expectedMarks(): Marks3 {
    return this.claimMode ? rightMarks4(this.look, this.records) : rightMarks3(this.look, this.records);
  }

  private recordLines(s: Setup3): string[] {
    return this.claimMode ? recordLines4(this.look, s) : recordLines3(this.look, s);
  }

  private async sayAll(lines: string[], turn = this.turn) {
    for (const id of lines) {
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.say(line(id));
    }
  }

  private touched() {
    this.turn++;
    this.pulse = [];
    this.latchFlash = false;
  }

  private clearRings() {
    this.ringNotes.clear();
    this.ringRecords.clear();
    this.hint = null;
  }

  private show(text: string) {
    this.status.text = text;
  }

  private hearTag() {
    if (this.busy) return;
    this.touched();
    this.show('A made-up lamp. It follows its own rule.');
    this.render();
    void this.ctx.say('lamp.tag');
  }

  private hearRecord(i: number) {
    if (this.busy || i >= this.records.length) return;
    this.touched();
    this.lit = i;
    this.render();
    void this.sayAll(this.recordLines(this.records[i]));
  }

  private hearNote(n: Note3) {
    if (this.busy) return;
    this.touched();
    void this.ctx.say(line(LINE3.note(this.look.trio, n)));
  }

  private latched() {
    this.latchFlash = true;
    this.show('Check the notes first.');
    this.render();
    void this.ctx.say('lamp.latched');
    const nodes = this.claimMode
      ? [...this.levers.map((b) => b.node), this.cannotTellButton.node]
      : this.levers.map((b) => b.node);
    for (const node of nodes) {
      void this.ctx.tw
        .to(node, { rotation: 0.08 }, { duration: 0.06 })
        .then(() => (this.ctx.alive ? this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.12 }) : undefined));
    }
  }

  private flip(n: Note3) {
    if (this.busy) return;
    this.touched();
    if (!this.opened) return this.latched();
    if (this.claimMode) {
      this.setting = flipSetting4(this.look, this.setting, n);
    } else {
      this.setting[n] = this.setting[n] ? 0 : 1;
    }
    this.light = null;
    this.lit = null;
    sfx.pop(this.setting[n] ? 7 : 3);
    this.render();
  }

  private tryIt() {
    if (this.busy) return;
    this.touched();
    if (!this.opened) return this.latched();
    const setup: Setup3 = [...this.setting];
    const bright = this.lampResult(setup);
    const result = tryOn3(this.records, setup);
    this.records = result.records;
    this.light = bright;
    sfx.bell(bright ? 9 : 4);
    const lines = this.recordLines(setup);
    if (result.repeat !== null) {
      this.lit = result.repeat;
      this.show('Same setup, same light. A repeat adds nothing new.');
      lines.push('lamp.repeat');
    } else {
      this.lit = this.records.length - 1;
      if (this.hint?.step === 2 || this.hint?.step === 4) this.clearRings();
      this.show(
        `Record ${this.records.length}: ${setupWords3(this.look.trio, setup)}, ${bright ? 'bright' : 'dim'}.`,
      );
    }
    this.render();
    void this.sayAll(lines);
  }

  private mark(n: Note3, mark: 'fits' | 'out') {
    if (this.busy) return;
    this.touched();
    this.marks = toggle3(this.marks, n, mark);
    sfx.pop(this.marks[n] ? 6 : 3);
    this.render();
  }

  private recordMiss(key: string, lines: string[], ringNote?: Note3, ringRecord?: number) {
    const first = !this.rejected.has(key);
    this.rejected.add(key);
    const due = first && missOnRequest(this.counts);
    if (first) sfx.boing();
    if (ringNote !== undefined) this.ringNotes.add(ringNote);
    if (ringRecord !== undefined) this.ringRecords.add(ringRecord);
    else if (ringNote !== undefined && this.fittingNotes().length === 3) this.ringRecords = new Set([0, 1]);
    this.render();
    const turn = this.turn;
    void this.sayAll(lines, turn).then(() => {
      if (!due || !this.ctx.alive || this.busy) return;
      this.giveHint(this.turn);
    });
  }

  private check() {
    if (this.busy) return;
    this.touched();
    const verdict = this.claimMode
      ? check4(this.look, this.records, this.marks)
      : check3(this.look, this.records, this.marks);
    const words = this.claimMode
      ? verdictWords4(this.look, this.records, verdict as Verdict4)
      : verdictWords3(this.look, this.records, verdict as ReturnType<typeof check3>);
    this.clearRings();
    this.show(words.caption);
    if (verdict.kind === 'incomplete') {
      this.pulse = verdict.unmarked;
      this.render();
      void this.ctx.say(line('lamp3.mark-all'));
      return;
    }
    if (verdict.kind === 'open' || verdict.kind === 'narrowed') {
      this.opened = true;
      if (verdict.kind === 'narrowed') this.ringRecords.add(verdict.record);
      sfx.bell(7);
      this.render();
      void this.sayAll(words.lines);
      return;
    }
    if (verdict.kind === 'close') {
      void this.close(words.lines);
      return;
    }
    if (verdict.kind !== 'miss-ruled' && verdict.kind !== 'miss-fits') return;
    const key = this.claimMode
      ? missKey4('check', this.look, this.records, this.marks)
      : missKey3(this.look, this.records, this.marks);
    this.recordMiss(
      key,
      words.lines,
      verdict.note,
      verdict.kind === 'miss-ruled' ? verdict.record : undefined,
    );
  }

  private claim() {
    if (this.busy || !this.claimMode) return;
    this.touched();
    if (!this.opened) return this.latched();
    const verdict = claim4(this.look, this.records, this.marks);
    const words = verdictWords4(this.look, this.records, verdict);
    this.clearRings();
    this.show(words.caption);
    if (verdict.kind === 'incomplete') {
      this.pulse = verdict.unmarked;
      this.render();
      void this.ctx.say(line('lamp4.mark-all'));
      return;
    }
    if (verdict.kind === 'close-cannot-tell') {
      void this.close(words.lines);
      return;
    }
    const key = missKey4('claim', this.look, this.records, this.marks);
    const ringNote =
      verdict.kind === 'miss-ruled' || verdict.kind === 'miss-fits' || verdict.kind === 'miss-only'
        ? verdict.note
        : undefined;
    const ringRecord = verdict.kind === 'miss-ruled' ? verdict.record : undefined;
    this.recordMiss(key, words.lines, ringNote, ringRecord);
  }

  askForHint() {
    if (this.busy) return;
    this.touched();
    this.giveHint(this.turn);
  }

  private giveHint(turn: number) {
    const hint = this.claimMode
      ? hintFor4(this.look, this.records, this.marks, this.opened)
      : hintFor3(this.look, this.records, this.marks, this.opened);
    this.clearRings();
    if (!hint) {
      this.show('These marks fit the records. Check them.');
      this.render();
      void this.ctx.say('lamp.marks-fit');
      return;
    }
    const key = this.claimMode
      ? hintKey4(this.look, this.records, hint as Hint4)
      : hintKey3(this.look, this.records, hint as Hint3);
    if (!this.hintsShown.has(key)) {
      this.hintsShown.add(key);
      hinted(this.counts);
    }
    this.hint = hint;
    if (hint.step === 1) this.ringRecords = new Set([0, 1]);
    if (hint.step === 3) {
      this.ringNotes.add(hint.note);
      if (hint.verdict.kind === 'miss-ruled') this.ringRecords.add(hint.verdict.record);
    }
    const words = this.claimMode
      ? hintWords4(this.look, this.records, hint as Hint4)
      : hintWords3(this.look, this.records, hint as Hint3);
    this.show(words.caption);
    this.render();
    void this.sayAll(words.lines, turn);
  }

  private async close(lines: string[]) {
    const { ctx } = this;
    this.busy = true;
    this.light = true;
    this.render();
    sfx.bell(9);
    await this.sayAll(lines);
    if (!ctx.alive) return;
    await ctx.tw.wait(0.3);
    if (ctx.alive) ctx.finish(tally(this.counts));
  }

  /** The setup a test hint asks for, or null. */
  private get hintSetup(): Setup3 | null {
    return this.hint?.step === 2 || this.hint?.step === 4 ? this.hint.setup : null;
  }

  private render() {
    const l = benchLayout3(this.view, this.claimMode);
    const { look } = this;
    const shade = swatch[look.shade].fill;
    this.backdrop.clear().rect(0, 0, this.view.w, this.view.h).fill(cream);
    const benchLeft = Math.min(l.lamp.x - l.lamp.w / 2, ...l.levers.map((b) => b.x - b.w / 2)) - 10;
    const benchRight = Math.max(l.lamp.x + l.lamp.w / 2, ...l.levers.map((b) => b.x + b.w / 2)) + 10;
    this.backdrop
      .roundRect(benchLeft, l.lamp.y + l.lamp.h / 2 - 22, benchRight - benchLeft, 26, 10)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });

    place(this.lamp, l.lamp);
    const s = l.lamp.h / 230;
    this.lamp.panel.clear();
    drawLamp(this.lamp.panel, 0, -10 * s, s * 1.15, shade, this.light);
    const tagX = l.lamp.w / 2 - 30;
    const tagY = -l.lamp.h / 2 + 22;
    this.lamp.panel
      .moveTo(14 * s, -48 * s)
      .lineTo(tagX - 12, tagY)
      .stroke({ color: wood.line, width: 2 })
      .roundRect(tagX - 22, tagY - 13, 46, 28, 6)
      .fill(swatch.white.fill)
      .stroke({ color: wood.line, width: 2 })
      .star(tagX, tagY + 1, 6, 8, 5)
      .fill(swatch.white.line);
    this.lamp.text.text = this.light === null ? '?' : '';
    this.lamp.text.style.fontSize = 40;
    this.lamp.text.position.set(0, -2 * s);

    const target = this.hintSetup;
    const handleTip = (box: { h: number }, up: boolean) => {
      const baseY = box.h / 2 - 28;
      const angle = up ? -0.45 : 0.45;
      const len = box.h * 0.55;
      return {
        baseY,
        tipX: Math.sin(angle) * len * 0.3,
        tipY: baseY - Math.cos(angle) * len * (up ? 1 : 0.35),
      };
    };

    this.levers.forEach((b, n) => {
      const box = l.levers[n];
      const up = this.setting[n] === 1;
      const pegGlow = this.hint?.step === 5 && this.peg?.includes(n as Note3);
      const glow = (target !== null && target[n] !== this.setting[n]) || !!pegGlow;
      place(b, box);
      const g = b.panel.clear();
      g.roundRect(-box.w / 2 + 4, -box.h / 2 + 4, box.w - 8, box.h - 8, 18)
        .fill(glow ? swatch.yellow.light : swatch.white.light)
        .stroke({ color: glow ? swatch.yellow.line : wood.line, width: glow ? 6 : 3 });
      const { baseY, tipX, tipY } = handleTip(box, up);
      g.roundRect(-28, baseY - 6, 56, 18, 6).fill(wood.line);
      g.moveTo(0, baseY).lineTo(tipX, tipY).stroke({ color: wood.line, width: 9, cap: 'round' });
      g.circle(tipX, tipY, 25).fill(swatch.brown.light).stroke({ color: swatch.brown.line, width: 3 });
      carve(g, leverName3(look.trio, n as Note3), tipX, tipY, 0.8);
      if (!this.opened) {
        const c = this.latchFlash ? swatch.coral : swatch.white;
        g.roundRect(-22, baseY - 28, 44, 20, 6)
          .fill(c.fill)
          .stroke({ color: c.line, width: 2 });
        g.circle(0, baseY - 18, 4).fill(ink);
      }
      b.text.text = up ? 'up' : 'down';
      b.text.style.fontSize = 20;
      b.text.position.set(0, -box.h / 2 + 18);
    });

    this.pegLayer.clear();
    this.pegTag.visible = !!this.peg;
    if (this.peg) {
      const [a, b] = this.peg;
      const up = this.setting[a] === 1;
      const { tipX, tipY } = handleTip(l.levers[a], up);
      const ax = l.levers[a].x + tipX;
      const bx = l.levers[b].x + tipX;
      const py = l.levers[a].y + tipY;
      drawPeg(this.pegLayer, ax, bx, py, this.hint?.step === 5);
      const midX = (ax + bx) / 2;
      const tagY = up ? py + 34 : py - 36;
      this.pegLayer.moveTo(midX, py).lineTo(midX, tagY).stroke({ color: wood.line, width: 2 });
      this.pegTag.position.set(midX, tagY);
      this.pegTagBg
        .clear()
        .roundRect(-70, -19, 140, 38, 8)
        .fill(swatch.white.fill)
        .stroke({ color: wood.line, width: 2 });
    }

    place(this.tryButton, l.tryIt);
    frame(this.tryButton, l.tryIt, this.opened ? swatch.teal : swatch.white, target !== null);
    this.tryButton.node.alpha = this.opened ? 1 : 0.6;

    this.status.position.set(l.status.x, l.status.y);
    this.status.style.wordWrapWidth = l.status.wrap;
    this.status.style.fontSize = l.status.size;

    this.cards.forEach((b, i) => {
      const box = l.records[i];
      const rec = this.records[i];
      b.node.visible = !!rec;
      if (!rec) return;
      place(b, box);
      const ringed = this.ringRecords.has(i);
      const color = ringed ? swatch.coral : this.lit === i ? swatch.teal : swatch.white;
      frame(b, box, color, ringed || this.lit === i);
      const g = b.panel;
      const wide = box.w >= 140;
      // Wide cards: three levers in a row then the lamp. Narrow ones: the levers on top, the lamp below.
      const k = wide ? box.h / 80 : box.w / 90;
      NOTES3.forEach((n) => {
        const x = wide ? -box.w / 2 + 28 + n * 34 * k : (n - 1) * 26 * k;
        const y = wide ? -10 * k : -box.h / 2 + 26;
        carve(g, leverName3(look.trio, n), x, y, 0.4 * k);
        arrow(g, x, y + 20 * k, 0.6 * k, rec[n] === 1);
      });
      const bright = this.lampResult(rec);
      drawLamp(g, wide ? box.w / 2 - 28 * k : 0, wide ? -4 : box.h / 2 - 26, 0.26 * k, shade, bright);
      b.text.text = `${i + 1}`;
      b.text.style.fontSize = 15;
      b.text.position.set(-box.w / 2 + 11, -box.h / 2 + 12);
      if (this.hint?.step === 1 && i < 2) {
        b.text.text = `${i + 1} · all say ${bright ? 'bright' : 'dim'}`;
        b.text.position.set(0, box.h / 2 - 11);
      }
    });

    this.notes.forEach((b, n) => {
      const note = n as Note3;
      const box = l.notes[n];
      place(b, box);
      const ringed = this.ringNotes.has(note) || this.pulse.includes(note);
      frame(b, box, ringed ? swatch.coral : swatch.peach, ringed);
      const g = b.panel;
      const lever = leverName3(look.trio, note);
      const narrow = box.w < 200;
      const k = Math.min(1, box.h / 100);
      const py = narrow ? -box.h / 2 + 34 : -4;
      const px = narrow ? -36 : -box.w / 2 + 26;
      carve(g, lever, px, py, 0.6 * k);
      arrow(g, px + 22, py + 2, 0.7 * k, true);
      g.moveTo(px + 34, py + 2)
        .lineTo(px + 46, py + 2)
        .stroke({ color: ink, width: 3 });
      drawLamp(g, px + 64, py + 2, 0.24 * k, shade, true);
      b.text.text = '';
      b.name.text = `${lever[0].toUpperCase()}${lever.slice(1)} note`;
      b.name.style.fontSize = narrow ? 17 : 18;
      if (narrow) b.name.position.set(0, box.h / 2 - 18);
      else b.name.position.set(box.w / 2 - 58, 0);
      if (target)
        b.name.text = `${narrow ? '' : `${b.name.text}\n`}says ${predicts3(note, target) ? 'bright' : 'dim'}`;

      (['fits', 'out'] as const).forEach((mark, j) => {
        const t = this.toggles[n][j];
        const tb = l.toggles[n][j];
        place(t, tb);
        const on = this.marks[note] === mark;
        const c = on ? (mark === 'fits' ? swatch.green : swatch.red) : swatch.white;
        frame(t, tb, c, on);
        t.text.text = `${mark === 'fits' ? '✓ fits' : '✗ out'}`;
        t.text.style.fontSize = 20;
      });
    });

    for (const [b, box, main] of [
      [this.helpButton, l.help, false],
      [this.checkButton, l.check, true],
    ] as const) {
      place(b, box);
      frame(b, box, main ? swatch.teal : swatch.white, main);
      b.text.style.fontSize = box.w < 120 ? 22 : 30;
      b.node.alpha = this.busy ? 0.55 : 1;
    }

    if (this.claimMode && l.cannotTell) {
      place(this.cannotTellButton, l.cannotTell);
      const pegHint = this.hint?.step === 5;
      frame(this.cannotTellButton, l.cannotTell, this.opened ? swatch.peach : swatch.white, pegHint);
      this.cannotTellButton.text.style.fontSize = l.cannotTell.w < 200 ? 20 : 26;
      this.cannotTellButton.node.alpha = this.opened ? (this.busy ? 0.55 : 1) : 0.6;
    }
  }

  update() {}

  resize(view: View) {
    this.view = view;
    this.render();
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /**
   * The ghost finger follows the hint walk: mark all three fits and Check, set the hinted test and Try it, mark what the
   * records show, test the last two apart (or tap We cannot tell when joined), then Check.
   */
  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    const want = this.expectedMarks();
    const fit = this.fittingNotes();
    const marksRight = NOTES3.every((n) => this.marks[n] === want[n]);
    if (!marksRight) {
      const n = NOTES3.find((m) => this.marks[m] !== want[m])!;
      return { tap: { on: this.toggles[n][want[n] === 'fits' ? 0 : 1].node } };
    }
    if (fit.length === 3 && !this.opened) return { tap: { on: this.checkButton.node } };
    if (fit.length > 1) {
      let setup: Setup3 | null = null;
      if (this.claimMode) {
        setup = firstSplittingSetup4(this.look, fit);
      } else {
        const h = hintFor3(this.look, this.records, this.marks, true);
        setup = h && (h.step === 2 || h.step === 4) ? h.setup : null;
      }
      if (setup) {
        if (!sameSetup3(this.setting, setup)) {
          const n = NOTES3.find((m) => this.setting[m] !== setup[m])!;
          return { tap: { on: this.levers[n].node } };
        }
        return { tap: { on: this.tryButton.node } };
      }
      if (this.claimMode) return { tap: { on: this.cannotTellButton.node } };
    }
    return { tap: { on: this.checkButton.node } };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}
