import { Container, Graphics, type Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrow, button, carve, drawLamp, frame, place, type Button } from './art';
import { benchLayout5 } from './layout';
import { leverName, setupWords } from './logic';
import {
  LINE5,
  NOTES5,
  NO_MARKS5,
  OPENING,
  check5,
  displayNotes5,
  drawLook,
  fitting5,
  hintFor5,
  hintKey5,
  hintWords5,
  lampFor5,
  missKey5,
  predicts5,
  recordLines5,
  rightMarks5,
  ruleTitle5,
  sameSetup,
  toggle5,
  tryOn,
  verdictWords5,
  type Hint5,
  type Look,
  type Mark5,
  type Marks5,
  type Note5,
  type Setup,
} from './logic5';

const line = (id: string) => id as LineId;

/**
 * Level 5, Two levers together (docs/definitions/workshop-detective-5.md): two freely moving levers with four
 * candidate notes (P, Q, Both up, Either up). A single mixed test leaves two notes fitting, so both mixed tests are
 * needed to separate a single-lever rule from a joint rule.
 */
export class Round5 implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly lamp: Button;
  private readonly levers: Button[];
  private readonly tryButton: Button;
  private readonly status = label('', 22);
  private readonly cards: Button[];
  private readonly notes: (Button & { name: Text })[];
  private readonly toggles: Button[][];
  private readonly helpButton: Button;
  private readonly checkButton: Button;
  private readonly look: Look;
  private readonly counts = newRequestTally();
  private readonly rejected = new Set<string>();
  private readonly hintsShown = new Set<string>();
  private records: Setup[] = [...OPENING];
  private setting: [0 | 1, 0 | 1] = [0, 0];
  private light: boolean | null = null;
  private marks: Marks5 = { ...NO_MARKS5 };
  private opened = false;
  private narrowedChecked = false;
  private hint: Hint5 | null = null;
  private ringNotes = new Set<Note5>();
  private ringRecords = new Set<number>();
  private pulse: Note5[] = [];
  private lit: number | null = null;
  private latchFlash = false;
  private busy = false;
  private turn = 0;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.look = drawLook(ctx.rng);
    this.backdrop.eventMode = this.status.eventMode = 'none';
    this.status.style.wordWrap = true;
    this.root.addChild(this.backdrop, this.status);
    this.lamp = button(this.root, () => this.hearTag());
    this.levers = [0, 1].map((side) => button(this.root, () => this.flip(side)));
    this.tryButton = button(this.root, () => this.tryIt(), 32);
    this.tryButton.text.text = 'Try it';
    this.cards = [0, 1, 2, 3].map((i) => button(this.root, () => this.hearRecord(i)));
    this.notes = NOTES5.map((_, slot) => {
      const b = button(this.root, () => this.hearNote(slot), 15);
      const name = label('', 18);
      name.eventMode = 'none';
      b.node.addChild(name);
      return { ...b, name };
    });
    this.toggles = NOTES5.map((_, slot) =>
      (['fits', 'out'] as const).map((mark) => button(this.root, () => this.mark(slot, mark), 19)),
    );
    this.helpButton = button(this.root, () => this.askForHint(), 30);
    this.helpButton.text.text = 'Help';
    this.checkButton = button(this.root, () => this.check(), 30);
    this.checkButton.text.text = 'Check';
    ctx.stage.addChild(this.root);
    this.render();
  }

  private leverAt(side: number): 'P' | 'Q' {
    return (side === 0) === this.look.pLeft ? 'P' : 'Q';
  }

  private noteAt(slot: number): Note5 {
    return displayNotes5(this.look)[slot];
  }

  private slotOf(note: Note5): number {
    return displayNotes5(this.look).indexOf(note);
  }

  private get setup(): Setup {
    return [this.setting[0], this.setting[1]];
  }

  start() {
    const turn = this.turn;
    void (async () => {
      await this.ctx.say(line('lamp5.new'));
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.say(line('lamp5.tag'));
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.instruct(line('lamp5.start'));
    })();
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
    this.show('A made-up lamp. Two levers can work together.');
    this.render();
    void this.ctx.say(line('lamp5.tag'));
  }

  private hearRecord(i: number) {
    if (this.busy || i >= this.records.length) return;
    this.touched();
    this.lit = i;
    this.render();
    void this.sayAll(recordLines5(this.look, this.records[i]));
  }

  private hearNote(slot: number) {
    if (this.busy) return;
    this.touched();
    void this.ctx.say(line(LINE5.note(this.look.pair, this.noteAt(slot))));
  }

  private latched() {
    this.latchFlash = true;
    this.show('Check the notes first.');
    this.render();
    void this.ctx.say('lamp.latched');
    for (const b of this.levers) {
      const node = b.node;
      void this.ctx.tw
        .to(node, { rotation: 0.08 }, { duration: 0.06 })
        .then(() => (this.ctx.alive ? this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.12 }) : undefined));
    }
  }

  private flip(side: number) {
    if (this.busy) return;
    this.touched();
    if (!this.opened) return this.latched();
    const i = this.leverAt(side) === 'P' ? 0 : 1;
    this.setting[i] = this.setting[i] ? 0 : 1;
    this.light = null;
    this.lit = null;
    sfx.pop(this.setting[i] ? 7 : 3);
    this.render();
  }

  private tryIt() {
    if (this.busy) return;
    this.touched();
    if (!this.opened) return this.latched();
    const setup = this.setup;
    const bright = lampFor5(this.look, setup);
    const result = tryOn(this.records, setup);
    this.records = result.records;
    this.light = bright;
    sfx.bell(bright ? 9 : 4);
    const lines = recordLines5(this.look, setup);
    if (result.repeat !== null) {
      this.lit = result.repeat;
      this.show('Same setup, same light. A repeat adds nothing new.');
      lines.push('lamp.repeat');
    } else {
      this.lit = this.records.length - 1;
      if (this.hint?.step === 2 || this.hint?.step === 4) this.clearRings();
      this.show(
        `Record ${this.records.length}: ${setupWords(this.look.pair, setup)}, ${bright ? 'bright' : 'dim'}.`,
      );
    }
    this.render();
    void this.sayAll(lines);
  }

  private mark(slot: number, mark: 'fits' | 'out') {
    if (this.busy) return;
    this.touched();
    const note = this.noteAt(slot);
    this.marks = toggle5(this.marks, note, mark);
    sfx.pop(this.marks[note] ? 6 : 3);
    this.render();
  }

  private check() {
    if (this.busy) return;
    this.touched();
    const verdict = check5(this.look, this.records, this.marks);
    const words = verdictWords5(this.look, this.records, verdict);
    this.clearRings();
    this.show(words.caption);
    if (verdict.kind === 'incomplete') {
      this.pulse = verdict.unmarked;
      this.render();
      void this.ctx.say(line('lamp5.mark-all'));
      return;
    }
    if (verdict.kind === 'open' || verdict.kind === 'narrowed') {
      this.opened = true;
      if (verdict.kind === 'narrowed') this.narrowedChecked = true;
      sfx.bell(7);
      this.render();
      void this.sayAll(words.lines);
      return;
    }
    if (verdict.kind === 'close') {
      void this.close(words.lines);
      return;
    }
    const key = missKey5(this.look, this.records, this.marks);
    const first = !this.rejected.has(key);
    this.rejected.add(key);
    const due = first && missOnRequest(this.counts);
    if (first) sfx.boing();
    this.ringNotes.add(verdict.note);
    if (verdict.kind === 'miss-ruled') this.ringRecords.add(verdict.record);
    else if (fitting5(this.look, this.records).length === 4) this.ringRecords = new Set([0, 1]);
    this.render();
    const turn = this.turn;
    void this.sayAll(words.lines, turn).then(() => {
      if (!due || !this.ctx.alive || this.busy) return;
      this.giveHint(this.turn);
    });
  }

  askForHint() {
    if (this.busy) return;
    this.touched();
    this.giveHint(this.turn);
  }

  private giveHint(turn: number) {
    const hint = hintFor5(this.look, this.records, this.marks, this.opened);
    this.clearRings();
    if (!hint) {
      this.show('This mark fits the records. Check it.');
      this.render();
      void this.ctx.say(line('lamp5.marks-fit'));
      return;
    }
    const key = hintKey5(this.look, this.records, hint);
    if (!this.hintsShown.has(key)) {
      this.hintsShown.add(key);
      hinted(this.counts);
    }
    this.hint = hint;
    if (hint.step === 1) this.ringRecords = new Set([0, 1]);
    if (hint.step === 3) {
      this.ringNotes.add(hint.note);
      if (hint.verdict.kind === 'miss-ruled') this.ringRecords.add(hint.verdict.record);
      else if (fitting5(this.look, this.records).length === 4) this.ringRecords = new Set([0, 1]);
    }
    const words = hintWords5(this.look, this.records, hint);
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

  private render() {
    const l = benchLayout5(this.view);
    const { look } = this;
    const shade = swatch[look.shade].fill;
    this.backdrop.clear().rect(0, 0, this.view.w, this.view.h).fill(cream);
    this.backdrop
      .roundRect(l.lamp.x - 260, l.lamp.y + l.lamp.h / 2 - 22, 520, 26, 10)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });

    place(this.lamp, l.lamp);
    const s = l.lamp.h / 230;
    this.lamp.panel.clear();
    drawLamp(this.lamp.panel, 0, -10 * s, s * 1.15, shade, this.light);
    const tagX = l.lamp.w / 2 - 34;
    const tagY = -l.lamp.h / 2 + 22;
    this.lamp.panel
      .moveTo(14 * s, -48 * s)
      .lineTo(tagX - 12, tagY)
      .stroke({ color: wood.line, width: 2 })
      .roundRect(tagX - 24, tagY - 14, 52, 30, 6)
      .fill(swatch.white.fill)
      .stroke({ color: wood.line, width: 2 })
      .star(tagX - 10, tagY + 1, 6, 9, 6)
      .fill(swatch.white.line);
    this.lamp.text.text = this.light === null ? '?' : '';
    this.lamp.text.style.fontSize = 44;
    this.lamp.text.position.set(0, -2 * s);

    const hintSetup = this.hint?.step === 2 || this.hint?.step === 4 ? this.hint.setup : null;
    this.levers.forEach((b, side) => {
      const box = l.levers[side];
      const lever = this.leverAt(side);
      const idx = lever === 'P' ? 0 : 1;
      const up = this.setting[idx] === 1;
      const target = hintSetup !== null && hintSetup[idx] !== this.setting[idx];
      place(b, box);
      const g = b.panel.clear();
      g.roundRect(-box.w / 2 + 4, -box.h / 2 + 4, box.w - 8, box.h - 8, 18)
        .fill(target ? swatch.yellow.light : swatch.white.light)
        .stroke({ color: target ? swatch.yellow.line : wood.line, width: target ? 6 : 3 });
      const baseY = box.h / 2 - 30;
      const angle = up ? -0.45 : 0.45;
      const len = box.h * 0.55;
      const tipX = Math.sin(angle) * len * 0.3;
      const tipY = baseY - Math.cos(angle) * len * (up ? 1 : 0.35);
      g.roundRect(-30, baseY - 6, 60, 18, 6).fill(wood.line);
      g.moveTo(0, baseY).lineTo(tipX, tipY).stroke({ color: wood.line, width: 9, cap: 'round' });
      g.circle(tipX, tipY, 26).fill(swatch.brown.light).stroke({ color: swatch.brown.line, width: 3 });
      carve(g, leverName(look.pair, lever), tipX, tipY, 0.85);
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

    place(this.tryButton, l.tryIt);
    frame(this.tryButton, l.tryIt, this.opened ? swatch.teal : swatch.white, hintSetup !== null);
    this.tryButton.node.alpha = this.opened ? 1 : 0.6;

    this.status.position.set(l.status.x, l.status.y);
    this.status.style.wordWrapWidth = l.status.wrap;
    this.status.style.fontSize = l.status.size;

    this.cards.forEach((b, i) => {
      const box = l.records[i];
      const s = this.records[i];
      b.node.visible = !!s;
      if (!s) return;
      place(b, box);
      const ringed = this.ringRecords.has(i);
      const color = ringed ? swatch.coral : this.lit === i ? swatch.teal : swatch.white;
      frame(b, box, color, ringed || this.lit === i);
      const g = b.panel;
      const k = Math.min(box.w / 160, box.h / 100);
      const compact = box.w < 120;
      [0, 1].forEach((side) => {
        const lever = this.leverAt(side);
        const up = s[lever === 'P' ? 0 : 1] === 1;
        const x = compact ? -box.w / 4 + side * (box.w / 2) : -box.w / 2 + 26 + side * 44 * k;
        const y = compact ? -box.h / 2 + 28 : -8;
        carve(g, leverName(look.pair, lever), x, y, 0.55 * k);
        arrow(g, x, y + 26 * k, 0.8 * k, up);
      });
      const bright = lampFor5(look, s);
      drawLamp(g, compact ? 0 : box.w / 2 - 34 * k, compact ? box.h / 2 - 30 : -4, 0.32 * k, shade, bright);
      b.text.text = `${i + 1}`;
      b.text.style.fontSize = 15;
      b.text.position.set(-box.w / 2 + 12, -box.h / 2 + 14);
      if (this.hint?.step === 1 && i < 2) {
        b.text.text = `${i + 1} · all 4 ${bright ? 'bright' : 'dim'}`;
        b.text.position.set(0, box.h / 2 - 12);
      }
    });

    const leftLever = leverName(look.pair, this.leverAt(0));
    const rightLever = leverName(look.pair, this.leverAt(1));
    const showForecast = (n: Note5) =>
      this.hint?.step === 2 || (this.hint?.step === 4 && this.hint.left.includes(n));

    this.notes.forEach((b, slot) => {
      const note = this.noteAt(slot);
      const box = l.notes[slot];
      place(b, box);
      const ringed = this.ringNotes.has(note) || this.pulse.includes(note);
      frame(b, box, ringed ? swatch.coral : swatch.peach, ringed);
      const g = b.panel;
      const k = box.h / 92;
      const picX = showForecast(note) ? -22 : 0;
      const picY = -12 * k;
      if (note === 'P' || note === 'Q') {
        const lever = leverName(look.pair, note);
        carve(g, lever, picX - 38, picY, 0.65 * k);
        arrow(g, picX - 16, picY, 0.72 * k, true);
        g.moveTo(picX - 4, picY)
          .lineTo(picX + 10, picY)
          .stroke({ color: ink, width: 2.5 });
        drawLamp(g, picX + 32, picY, 0.25 * k, shade, true);
      } else if (note === 'BOTH') {
        carve(g, leftLever, picX - 44, picY, 0.55 * k);
        arrow(g, picX - 28, picY, 0.62 * k, true);
        carve(g, rightLever, picX - 10, picY, 0.55 * k);
        arrow(g, picX + 6, picY, 0.62 * k, true);
        g.moveTo(picX + 15, picY)
          .lineTo(picX + 24, picY)
          .stroke({ color: ink, width: 2.5 });
        drawLamp(g, picX + 44, picY, 0.25 * k, shade, true);
      } else {
        // EITHER: two mini lever-up branches converging toward one bright lamp.
        carve(g, leftLever, picX - 38, picY - 12 * k, 0.45 * k);
        arrow(g, picX - 22, picY - 12 * k, 0.48 * k, true);
        carve(g, rightLever, picX - 38, picY + 12 * k, 0.45 * k);
        arrow(g, picX - 22, picY + 12 * k, 0.48 * k, true);
        g.moveTo(picX - 12, picY - 12 * k)
          .lineTo(picX + 10, picY)
          .moveTo(picX - 12, picY + 12 * k)
          .lineTo(picX + 10, picY)
          .stroke({ color: ink, width: 2.5 });
        drawLamp(g, picX + 34, picY, 0.25 * k, shade, true);
      }
      b.name.text = ruleTitle5(look.pair, note);
      b.name.style.fontSize = 18;
      b.name.position.set(0, box.h / 2 - 17);
      if (hintSetup && showForecast(note)) {
        b.text.text = predicts5(note, hintSetup) ? 'says\nbright' : 'says\ndim';
        b.text.style.fontSize = 15;
        b.text.position.set(52, picY);
      } else {
        b.text.text = '';
      }

      (['fits', 'out'] as const).forEach((mark: Exclude<Mark5, null>, j) => {
        const t = this.toggles[slot][j];
        const tb = l.toggles[slot][j];
        place(t, tb);
        const on = this.marks[note] === mark;
        const c = on ? (mark === 'fits' ? swatch.green : swatch.red) : swatch.white;
        frame(t, tb, c, on);
        t.text.text = mark === 'fits' ? '✓ fits' : '✗ out';
        t.text.style.fontSize = 19;
      });
    });

    for (const [b, box, main] of [
      [this.helpButton, l.help, false],
      [this.checkButton, l.check, true],
    ] as const) {
      place(b, box);
      frame(b, box, main ? swatch.teal : swatch.white, main);
      b.node.alpha = this.busy ? 0.55 : 1;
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
   * The ghost finger follows the level 5 walk: mark all 4 fits, Check, test [1, 0], update marks, Check (narrows to 2),
   * test [0, 1], mark survivor fits and others out, Check to finish.
   */
  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    const order = displayNotes5(this.look);
    const want = rightMarks5(this.look, this.records);
    const fit = fitting5(this.look, this.records);
    const marksRight = order.every((n) => this.marks[n] === want[n]);
    if (!marksRight) {
      const n = order.find((m) => this.marks[m] !== want[m])!;
      const slot = this.slotOf(n);
      return { tap: { on: this.toggles[slot][want[n] === 'fits' ? 0 : 1].node } };
    }
    if (fit.length === 4 && !this.opened) return { tap: { on: this.checkButton.node } };
    if (fit.length === 2 && !this.narrowedChecked) return { tap: { on: this.checkButton.node } };
    if (fit.length > 1) {
      const target: Setup =
        fit.length === 4 ? [1, 0] : this.records.some((r) => sameSetup(r, [1, 0])) ? [0, 1] : [1, 0];
      if (!sameSetup(this.setup, target)) {
        const idx = this.setting[0] !== target[0] ? 0 : 1;
        const side = this.leverAt(0) === (idx === 0 ? 'P' : 'Q') ? 0 : 1;
        return { tap: { on: this.levers[side].node } };
      }
      return { tap: { on: this.tryButton.node } };
    }
    return { tap: { on: this.checkButton.node } };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}
