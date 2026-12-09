import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrow, button, carve, drawLamp, frame, place, type Button } from './art';
import { benchLayoutScope } from './layout';
import {
  lampFor,
  leverName,
  recordLines,
  sameSetup,
  setupWords,
  type Look,
  type Note,
  type Setup,
} from './logic';
import {
  SLINE,
  answer,
  benchState,
  drawBench,
  findingCaption,
  hintFor,
  hintKey,
  missKey,
  openingRecords,
  scopeWords,
  tryOnLamp,
  type Answer,
  type Bench,
  type FindingLever,
  type LampNo,
  type ScopeHint,
} from './scope';

const line = (id: string) => id as LineId;

/**
 * Level 4, Every lamp? (docs/definitions/workshop-detective-4.md): three lamps of one lever pair on a shelf strip, one
 * on the bench at a time. Lamp 1's finding is given; the player tests lamps 2 and 3 and answers Every lamp or Not every
 * lamp, judged on what the records support. Reuses level 1's lamp, lever, record and tag drawing.
 */
export class RoundScope implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly tabs: Button[];
  private readonly lamp: Button;
  private readonly levers: Button[];
  private readonly tryButton: Button;
  private readonly status = label('', 22);
  private readonly cards: Button[];
  private readonly finding: Button;
  private readonly helpButton: Button;
  private readonly notButton: Button;
  private readonly everyButton: Button;
  private readonly bench: Bench;
  private readonly counts = newRequestTally();
  private readonly rejected = new Set<string>();
  private readonly hintsShown = new Set<string>();
  private records: Setup[][];
  private settings: [0 | 1, 0 | 1][] = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  private lights: (boolean | null)[] = [null, null, null];
  /** The lamp on the bench, 0 to 2. */
  private at = 0;
  private hint: ScopeHint | null = null;
  private ringRecords = new Set<number>();
  /** The lamp whose records `ringRecords` points at. */
  private ringLamp = -1;
  private ringTabs = new Set<number>();
  private ringFinding = false;
  private lit: number | null = null;
  private busy = false;
  private turn = 0;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.bench = drawBench(ctx.rng);
    this.records = openingRecords(this.bench);
    this.backdrop.eventMode = this.status.eventMode = 'none';
    this.status.style.wordWrap = true;
    this.root.addChild(this.backdrop, this.status);
    this.tabs = [0, 1, 2].map((i) => button(this.root, () => this.choose(i), 30));
    this.lamp = button(this.root, () => this.hearTag());
    this.levers = [0, 1].map((side) => button(this.root, () => this.flip(side)));
    this.tryButton = button(this.root, () => this.tryIt(), 32);
    this.tryButton.text.text = 'Try it';
    this.cards = [0, 1, 2, 3].map((i) => button(this.root, () => this.hearRecord(i)));
    this.finding = button(this.root, () => this.hearFinding(), 20);
    this.finding.text.style.wordWrap = true;
    this.helpButton = button(this.root, () => this.askForHint(), 28);
    this.helpButton.text.text = 'Help';
    this.notButton = button(this.root, () => this.answer('not'), 28);
    this.notButton.text.text = 'Not every lamp';
    this.everyButton = button(this.root, () => this.answer('every'), 28);
    this.everyButton.text.text = 'Every lamp';
    ctx.stage.addChild(this.root);
    this.render();
  }

  private get look(): Look {
    return this.bench.lamps[this.at];
  }

  private get lever(): FindingLever {
    return leverName(this.bench.pair, this.bench.finding) as FindingLever;
  }

  private noteAt(look: Look, side: number): Note {
    return (side === 0) === look.pLeft ? 'P' : 'Q';
  }

  private get setup(): Setup {
    const s = this.settings[this.at];
    return [s[0], s[1]];
  }

  private get state() {
    return benchState(this.bench, this.records);
  }

  start() {
    const turn = this.turn;
    void (async () => {
      await this.ctx.say(line('scope.new'));
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.say(line('scope.tag'));
      if (!this.ctx.alive || turn !== this.turn) return;
      await this.ctx.instruct(line('scope.start'));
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
  }

  private clearRings() {
    this.ringRecords.clear();
    this.ringLamp = -1;
    this.ringTabs.clear();
    this.ringFinding = false;
    this.hint = null;
  }

  private show(text: string) {
    this.status.text = text;
  }

  /** Bringing a lamp to the bench from the shelf: free, and says its number. */
  private choose(i: number) {
    if (this.busy) return;
    this.touched();
    this.bring(i);
    sfx.pop(5);
    this.show(`Lamp ${i + 1}.`);
    this.render();
    void this.ctx.say(line(SLINE.lamp((i + 1) as 1 | 2 | 3)));
  }

  private bring(i: number) {
    if (this.at !== i) this.lit = null;
    this.at = i;
  }

  private hearTag() {
    if (this.busy) return;
    this.touched();
    this.show('Made-up lamps. Each follows its own rule.');
    this.render();
    void this.ctx.say(line('scope.tag'));
  }

  private hearFinding() {
    if (this.busy) return;
    this.touched();
    this.show(findingCaption(this.bench));
    this.render();
    void this.ctx.say(line(SLINE.finding(this.lever)));
  }

  private hearRecord(i: number) {
    const records = this.records[this.at];
    if (this.busy || i >= records.length) return;
    this.touched();
    this.lit = i;
    this.render();
    void this.sayAll(recordLines(this.look, records[i]));
  }

  private flip(side: number) {
    if (this.busy) return;
    this.touched();
    const i = this.noteAt(this.look, side) === 'P' ? 0 : 1;
    const s = this.settings[this.at];
    s[i] = s[i] ? 0 : 1;
    this.lights[this.at] = null;
    this.lit = null;
    sfx.pop(s[i] ? 7 : 3);
    this.render();
  }

  private tryIt() {
    if (this.busy) return;
    this.touched();
    const setup = this.setup;
    const bright = lampFor(this.look, setup);
    const result = tryOnLamp(this.records[this.at], setup);
    this.records[this.at] = result.records;
    this.lights[this.at] = bright;
    sfx.bell(bright ? 9 : 4);
    const lines = recordLines(this.look, setup);
    if (result.repeat !== null) {
      this.lit = result.repeat;
      this.show('Same setup, same light. A repeat adds nothing new.');
      lines.push('lamp.repeat');
    } else {
      this.lit = result.records.length - 1;
      // A new record changes what the bench shows, so an old explanation's rings go.
      this.clearRings();
      this.show(
        `Lamp ${this.at + 1}, record ${result.records.length}: ${setupWords(this.bench.pair, setup).toLowerCase()}, ${bright ? 'bright' : 'dim'}.`,
      );
    }
    this.render();
    void this.sayAll(lines);
  }

  /** Bring a lamp to the bench and ring what an explanation points at. */
  private point(lamp: LampNo, records: number[]) {
    this.bring(lamp - 1);
    this.ringTabs.add(lamp - 1);
    this.ringRecords = new Set(records);
    this.ringLamp = lamp - 1;
  }

  private separating(lamp: LampNo) {
    return this.records[lamp - 1].findIndex(([p, q]) => p !== q);
  }

  private answer(a: Answer) {
    if (this.busy) return;
    this.touched();
    const state = this.state;
    const verdict = answer(state, a);
    const words = scopeWords(this.bench, this.records, verdict);
    this.clearRings();
    this.show(words.caption);
    if (verdict.kind === 'close-every' || verdict.kind === 'close-not') {
      if (verdict.kind === 'close-not') this.point(verdict.lamp, [this.separating(verdict.lamp)]);
      void this.close(words.lines);
      return;
    }
    // A miss counts once per distinct wrong answer within a bench state; the same answer again replays it, free.
    const key = missKey(state, a);
    const first = !this.rejected.has(key);
    this.rejected.add(key);
    const due = first && missOnRequest(this.counts);
    if (first) sfx.boing();
    if (verdict.kind === 'miss-every-out') this.point(verdict.lamp, [this.separating(verdict.lamp)]);
    else if (verdict.kind === 'miss-every-open') this.point(verdict.lamp, [0, 1]);
    else if (verdict.kind === 'miss-not-open') {
      this.ringFinding = true;
      this.point(verdict.lamp, [0, 1]);
    } else {
      this.ringTabs = new Set([1, 2]);
      this.point(2, [this.separating(2)]);
      this.ringTabs.add(2);
    }
    this.render();
    const turn = this.turn;
    void this.sayAll(words.lines, turn).then(() => {
      if (!due || !this.ctx.alive || this.busy) return;
      this.giveHint(this.turn);
    });
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.busy) return;
    this.touched();
    this.giveHint(this.turn);
  }

  private giveHint(turn: number) {
    const state = this.state;
    const hint = hintFor(state, this.bench.finding);
    this.clearRings();
    const key = hintKey(state, hint);
    if (!this.hintsShown.has(key)) {
      this.hintsShown.add(key);
      hinted(this.counts);
    }
    if (hint.step === 1) this.point(hint.lamp, [this.separating(hint.lamp)]);
    else if (hint.step === 2) {
      this.point(hint.lamp, []);
      this.lit = null;
    } else {
      this.point(2, [this.separating(2)]);
      this.ringTabs.add(2);
    }
    this.hint = hint;
    const words = scopeWords(this.bench, this.records, hint);
    this.show(words.caption);
    this.render();
    void this.sayAll(words.lines, turn);
  }

  private async close(lines: string[]) {
    const { ctx } = this;
    this.busy = true;
    this.render();
    sfx.bell(9);
    await this.sayAll(lines);
    if (!ctx.alive) return;
    await ctx.tw.wait(0.3);
    if (ctx.alive) ctx.finish(tally(this.counts));
  }

  private render() {
    const l = benchLayoutScope(this.view);
    const { bench, look } = this;
    const shade = swatch[look.shade].fill;
    const records = this.records[this.at];
    this.backdrop.clear().rect(0, 0, this.view.w, this.view.h).fill(cream);
    // The shelf board under the tabs, and the bench under the lamp.
    const t0 = l.tabs[0];
    const t2 = l.tabs[2];
    this.backdrop
      .roundRect(t0.x - t0.w / 2 - 14, t0.y + t0.h / 2 - 8, t2.x - t0.x + t0.w + 28, 16, 6)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });
    this.backdrop
      .roundRect(l.lamp.x - 260, l.lamp.y + l.lamp.h / 2 - 22, 520, 26, 10)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });

    // The shelf: each lamp in its shade, its levers on their sides, its number plate and one dot per record.
    this.tabs.forEach((b, i) => {
      const box = l.tabs[i];
      const tl = bench.lamps[i];
      const raised = i === this.at;
      const ringed = this.ringTabs.has(i);
      place(b, { ...box, y: box.y - (raised ? 6 : 0) });
      frame(b, box, ringed ? swatch.coral : raised ? swatch.teal : swatch.white, ringed || raised);
      const g = b.panel;
      const k = box.h / 84;
      drawLamp(g, 0, -4 * k, 0.36 * k, swatch[tl.shade].fill, this.lights[i]);
      [0, 1].forEach((side) => {
        const note = this.noteAt(tl, side);
        carve(g, leverName(bench.pair, note), (side ? 1 : -1) * (box.w / 2 - 22), -6 * k, 0.5 * k);
      });
      const n = this.records[i].length;
      for (let d = 0; d < n; d++) g.circle((d - (n - 1) / 2) * 12, box.h / 2 - 12, 4).fill(ink);
      b.text.text = `${i + 1}`;
      b.text.style.fontSize = 18;
      b.text.position.set(-box.w / 2 + 16, -box.h / 2 + 16);
    });

    // The lamp on the bench, its number plate and the made-up tag.
    place(this.lamp, l.lamp);
    const s = l.lamp.h / 230;
    const light = this.lights[this.at];
    this.lamp.panel.clear();
    drawLamp(this.lamp.panel, 0, -10 * s, s * 1.15, shade, light);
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
    // The number plate on the lamp's base.
    this.lamp.panel
      .roundRect(-l.lamp.w / 2 + 6, -l.lamp.h / 2 + 6, 44, 34, 6)
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 2 });
    this.lamp.text.text = `${this.at + 1}`;
    this.lamp.text.style.fontSize = 26;
    this.lamp.text.position.set(-l.lamp.w / 2 + 28, -l.lamp.h / 2 + 23);

    // The levers: angle shows up or down; a hint glows the levers to move.
    this.levers.forEach((b, side) => {
      const box = l.levers[side];
      const note = this.noteAt(look, side);
      const i = note === 'P' ? 0 : 1;
      const up = this.settings[this.at][i] === 1;
      const target =
        this.hint?.step === 2 &&
        this.hint.lamp - 1 === this.at &&
        this.hint.setup[i] !== this.settings[this.at][i];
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
      carve(g, leverName(bench.pair, note), tipX, tipY, 0.85);
      b.text.text = up ? 'up' : 'down';
      b.text.style.fontSize = 20;
      b.text.position.set(0, -box.h / 2 + 18);
    });

    place(this.tryButton, l.tryIt);
    frame(this.tryButton, l.tryIt, swatch.teal, this.hint?.step === 2 && this.hint.lamp - 1 === this.at);

    this.status.position.set(l.status.x, l.status.y);
    this.status.style.wordWrapWidth = l.status.wrap;
    this.status.style.fontSize = l.status.size;

    // The lamp's records, left lever first.
    this.cards.forEach((b, i) => {
      const box = l.records[i];
      const rec = records[i];
      b.node.visible = !!rec;
      if (!rec) return;
      place(b, box);
      const ringed = this.ringLamp === this.at && this.ringRecords.has(i);
      const color = ringed ? swatch.coral : this.lit === i ? swatch.teal : swatch.white;
      frame(b, box, color, ringed || this.lit === i);
      const g = b.panel;
      const k = Math.min(box.w / 160, box.h / 100);
      const compact = box.w < 120;
      [0, 1].forEach((side) => {
        const note = this.noteAt(look, side);
        const up = rec[note === 'P' ? 0 : 1] === 1;
        const x = compact ? -box.w / 4 + side * (box.w / 2) : -box.w / 2 + 26 + side * 44 * k;
        const y = compact ? -box.h / 2 + 28 : -8;
        carve(g, leverName(bench.pair, note), x, y, 0.55 * k);
        arrow(g, x, y + 26 * k, 0.8 * k, up);
      });
      drawLamp(
        g,
        compact ? 0 : box.w / 2 - 34 * k,
        compact ? box.h / 2 - 28 : -4,
        0.32 * k,
        shade,
        lampFor(look, rec),
      );
      b.text.text = `${i + 1}`;
      b.text.style.fontSize = 16;
      b.text.position.set(-box.w / 2 + 12, -box.h / 2 + 14);
    });

    // The finding card: lamp 1's picture rule, then its words and the question.
    const f = l.finding;
    place(this.finding, f);
    frame(this.finding, f, this.ringFinding ? swatch.coral : swatch.peach, this.ringFinding);
    const g = this.finding.panel;
    const k = Math.min(1, f.h / 96);
    const x0 = -f.w / 2 + 34;
    carve(g, this.lever, x0, -4 * k, 0.75 * k);
    arrow(g, x0 + 28, -4 * k, 0.85 * k, true);
    g.moveTo(x0 + 44, -4 * k)
      .lineTo(x0 + 60, -4 * k)
      .stroke({ color: ink, width: 3 });
    drawLamp(g, x0 + 84, -4 * k, 0.3 * k, swatch[bench.lamps[0].shade].fill, true);
    const wide = f.w >= 500;
    this.finding.text.text = wide
      ? `In lamp 1, the ${this.lever} lever sets the light.\nIn every lamp?`
      : `Lamp 1: the ${this.lever} lever. In every lamp?`;
    this.finding.text.style.fontSize = wide ? 22 : 17;
    this.finding.text.style.wordWrapWidth = f.w - 140;
    this.finding.text.position.set(60, 0);
    // A step 2 hint shows both notes' predictions on the card.
    if (this.hint?.step === 2 && wide) {
      const r = leverName(bench.pair, bench.finding === 'P' ? 'Q' : 'P');
      this.finding.text.text = `${this.lever} up, ${r} down: ${this.lever} note says bright, ${r} note says dim.`;
    }

    const narrow = l.not.w < 200;
    this.notButton.text.text = narrow ? 'Not every' : 'Not every lamp';
    for (const [b, box, main] of [
      [this.helpButton, l.help, false],
      [this.notButton, l.not, true],
      [this.everyButton, l.every, true],
    ] as const) {
      place(b, box);
      const glow =
        this.hint &&
        ((this.hint.step === 1 && b === this.notButton) || (this.hint.step === 3 && b === this.everyButton));
      frame(b, box, glow ? swatch.yellow : main ? swatch.teal : swatch.white, main || !!glow);
      b.text.style.fontSize = narrow ? 20 : 26;
      b.node.alpha = this.busy ? 0.55 : 1;
    }
  }

  update() {}

  resize(view: View) {
    this.view = view;
    this.render();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger follows the hint walk: test the first open lamp with the finding setup, then answer. */
  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    const hint = hintFor(this.state, this.bench.finding);
    if (hint.step === 1) return { tap: { on: this.notButton.node } };
    if (hint.step === 3) return { tap: { on: this.everyButton.node } };
    const i = hint.lamp - 1;
    if (this.at !== i) return { tap: { on: this.tabs[i].node } };
    if (!sameSetup(this.setup, hint.setup)) {
      const lever = this.settings[i][0] !== hint.setup[0] ? 'P' : 'Q';
      const side = this.noteAt(this.look, 0) === lever ? 0 : 1;
      return { tap: { on: this.levers[side].node } };
    }
    return { tap: { on: this.tryButton.node } };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}
