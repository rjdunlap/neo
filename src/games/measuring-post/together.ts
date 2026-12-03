/**
 * Measuring Post level 6, *Together and left* (grown-up): three friends each bring two things measured in two metric
 * units at once. She taps how much they make together (always a carry), then how much is left when a piece is used
 * (always an exchange). A wrong pad is a miss that says the working in the little unit; two misses on a step glow the
 * answer (that step's hint), and Help says the working first and does the step if pressed again. Rules:
 * ./together-logic.ts; definition: docs/definitions/measuring-post-6.md. Shares level 5's layout and pad art.
 */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton, spring, squash } from '../../ui/buttons';
import { FONT, label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { handIcon, objectArt, padArt, speakerIcon } from './art';
import { BUTTON, MIXED_CARD, MIXED_PAD, mixedLayout, type MixedLayout } from './layout';
import { GLOW_AFTER, HelpTally, helpId, type Attribute } from './logic';
import { METRIC } from './mixed-logic';
import {
  CARD_FONT,
  CARD_ROOM,
  joinPad,
  labelWidth,
  left,
  leftPad,
  PAD_FONT,
  PAD_ROOM,
  parts,
  spoken2,
  spokenParts,
  together,
  togetherTasks,
  written2,
  written2Lines,
  type TogetherTask,
} from './together-logic';

const WORDS: Record<Attribute, { things: string; how: string; use: string }> = {
  length: { things: 'ribbons', how: 'How long', use: 'for a kite tail' },
  mass: { things: 'parcels', how: 'How heavy', use: 'for a cake' },
  capacity: { things: 'jugs', how: 'How much', use: 'for tea' },
};

type Phase = 'join' | 'left' | 'done';

/** A label on one line, or big part over little part when one line would not fit the room. */
function amountLabel(attribute: Attribute, amount: number, size: number, room: number): Text {
  const one = written2(attribute, amount);
  const text = labelWidth(one, size) <= room ? one : written2Lines(attribute, amount).join('\n');
  const t = label(text, size);
  t.style.lineHeight = size * 1.1;
  return t;
}

export class TogetherAndLeft implements Game {
  readonly tasks: TogetherTask[];
  task = 0;
  phase: Phase = 'join';
  misses = 0;
  /** Misses on the current step: two glow the answer. */
  stepMisses = 0;
  readonly tally = new HelpTally();
  /** Help pointed at this step already: pressed again, it does the step. */
  private pointed = false;
  glowing = false;
  finished = false;
  busy = false;
  /** What the middle card shows: the question mark, or the joined or left amount while the right answer is said. */
  private show: 'ask' | 'joined' | 'rest' = 'ask';
  layout: MixedLayout;

  readonly cards: Container[] = [];
  readonly pads: Container[] = [];
  readonly helpButton: RoundButton;
  readonly replayButton: RoundButton;
  private readonly background = new Graphics();
  private readonly question: Text;
  private readonly marks = new Container();
  private readonly glow = new Graphics();
  private alive = true;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.tasks = togetherTasks(ctx.rng);
    this.layout = mixedLayout(ctx.view);
    this.question = new Text({
      text: '',
      style: {
        fontFamily: FONT,
        fontSize: 34,
        fontWeight: '600',
        fill: ink,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: this.layout.questionW,
      },
    });
    this.question.anchor.set(0.5);
    ctx.stage.addChild(this.background, this.question);
    for (let i = 0; i < 3; i++) {
      // The cards only show the things; she answers on the pads.
      const card = new Container();
      card.eventMode = 'none';
      this.cards.push(card);
      const pad = new Container();
      pad.hitArea = new Rectangle(-MIXED_PAD.w / 2, -MIXED_PAD.h / 2, MIXED_PAD.w, MIXED_PAD.h);
      onTap(pad, () => this.choose(i), { cooldown: 300 });
      this.pads.push(pad);
      ctx.stage.addChild(card, pad);
    }
    this.marks.eventMode = 'none';
    this.helpButton = new RoundButton(handIcon(), swatch.orange, BUTTON / 2, () => this.askForHint());
    this.replayButton = new RoundButton(speakerIcon(), swatch.white, BUTTON / 2, () => this.replay());
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.marks, this.helpButton, this.replayButton, this.glow);
  }

  get hints(): number {
    return this.tally.count;
  }

  get current(): TogetherTask {
    return this.tasks[this.task];
  }

  start() {
    this.resize(this.ctx.view);
    void this.ctx.instruct('mp6.instruct').then(() => this.alive && this.ask());
  }

  private vars() {
    const t = this.current;
    const a = t.attribute;
    const m = METRIC[a];
    const w = WORDS[a];
    const [, l1] = parts(a, t.first);
    const l2 = t.second % m.per;
    const [tb, tl] = parts(a, together(t));
    const pl = t.piece % m.per;
    return {
      things: w.things,
      how: w.how,
      use: w.use,
      little: m.little.long,
      bigOne: m.big.one,
      per: m.per,
      l1,
      l2,
      lsum: l1 + l2,
      carry: l1 + l2 - m.per,
      tl,
      pl,
      total: spoken2(a, together(t)),
      piece: spoken2(a, t.piece),
      rest: spoken2(a, left(t)),
      exch: spokenParts(a, tb - 1, tl + m.per),
    };
  }

  private ask() {
    const id: LineId = this.phase === 'left' ? 'mp6.ask.left' : 'mp6.ask.join';
    void this.ctx.instruct(id, this.vars());
  }

  private replay() {
    if (this.finished) return;
    this.ask();
  }

  private stepHelp() {
    return helpId(this.task * 2 + (this.phase === 'left' ? 1 : 0), 'answer');
  }

  private answerPad(): number {
    return this.phase === 'left' ? leftPad(this.current) : joinPad(this.current);
  }

  choose(i: number) {
    if (this.finished || this.busy || this.phase === 'done') return;
    const pad = this.pads[i];
    if (i !== this.answerPad()) {
      sfx.boing();
      squash(pad);
      this.misses++;
      this.stepMisses++;
      if (this.stepMisses >= GLOW_AFTER && !this.glowing) {
        this.glowing = true;
        this.tally.give(this.stepHelp());
      }
      void this.ctx.say(this.phase === 'left' ? 'mp6.wrong.left' : 'mp6.wrong.join', this.vars());
      return;
    }
    sfx.sparkle();
    spring(pad);
    this.ctx.particles.burst(pad.position.x, pad.position.y, {
      colors: [swatch.yellow.fill, swatch.teal.fill, 0xffffff],
      count: 10,
    });
    this.busy = true;
    this.glowing = false;
    const wasLeft = this.phase === 'left';
    this.show = wasLeft ? 'rest' : 'joined';
    this.drawCards();
    void this.ctx.say(wasLeft ? 'mp6.right.left' : 'mp6.right.join', this.vars()).then(() => {
      if (!this.alive) return;
      this.busy = false;
      this.stepMisses = 0;
      this.pointed = false;
      if (wasLeft) {
        if (this.task + 1 >= this.tasks.length) return void this.end();
        this.task++;
        this.phase = 'join';
      } else {
        this.phase = 'left';
      }
      this.show = 'ask';
      this.draw();
      this.ask();
    });
  }

  private end() {
    this.phase = 'done';
    this.finished = true;
    sfx.tada();
    this.ctx.pet.cheer();
    void this.ctx.say('mp6.done').then(() => {
      if (this.alive) this.ctx.finish({ misses: this.misses, hints: this.tally.count });
    });
  }

  /** Help: the first press says the working and glows the answer (one hint a step); the second does it. */
  askForHint() {
    if (this.finished || this.busy) return;
    if (this.pointed) return this.choose(this.answerPad());
    this.pointed = true;
    this.glowing = true;
    this.tally.give(this.stepHelp());
    void this.ctx.say(this.phase === 'left' ? 'mp6.help.left' : 'mp6.help.join', this.vars());
  }

  /** One card: a thing's picture and label, or a "?" while its amount is the question. */
  private fillCard(card: Container, amount: number | null, tag: string, small = false) {
    for (const c of card.removeChildren()) c.destroy({ children: true });
    const a = this.current.attribute;
    card.addChild(padArt(MIXED_CARD.w, MIXED_CARD.h));
    const top = label(tag, 24, ink, '500');
    top.position.set(0, -MIXED_CARD.h / 2 + 24);
    card.addChild(top);
    if (amount === null) {
      const q = label('?', 96);
      q.position.set(0, 0);
      card.addChild(q);
      return;
    }
    const art = objectArt(a, 150);
    const s = (a === 'length' ? 0.9 : 0.8) * (small ? 0.7 : 1);
    art.scale.set(s);
    art.position.set(a === 'length' ? -64 * (small ? 0.7 : 1) : 0, a === 'length' ? -30 : 0);
    const name = amountLabel(a, amount, CARD_FONT, CARD_ROOM);
    name.position.set(0, 80);
    card.addChild(art, name);
  }

  /** The cards for this moment: Together shows the two things and a "?" between; Left the joined thing and the piece. */
  private drawCards() {
    const t = this.current;
    const show = this.show;
    const [c0, c1, c2] = this.cards;
    if (this.phase === 'join') {
      this.fillCard(c0, t.first, 'first');
      this.fillCard(c1, show === 'joined' ? together(t) : null, 'together');
      this.fillCard(c2, t.second, 'second');
    } else {
      this.fillCard(c0, together(t), 'both');
      this.fillCard(c1, show === 'rest' ? left(t) : null, 'left');
      this.fillCard(c2, t.piece, 'used', true);
    }
    this.drawMarks();
  }

  /** Arrows into the middle card for Together; for Left an arrow from the joined thing and a minus for the piece. */
  private drawMarks() {
    for (const c of this.marks.removeChildren()) c.destroy({ children: true });
    const [a, b, c] = this.layout.cards;
    const y = a.y + a.h / 2;
    const gaps = [(a.x + a.w + b.x) / 2, (b.x + b.w + c.x) / 2];
    const signs = this.phase === 'left' ? ['→', '−'] : ['→', '←'];
    gaps.forEach((x, i) => {
      const badge = new Container();
      badge.position.set(x, y);
      const r = 24;
      badge.addChild(
        new Graphics()
          .circle(0, 0, r)
          .fill(i === 1 && this.phase === 'left' ? swatch.orange.fill : swatch.yellow.fill)
          .stroke({
            width: 4,
            color: i === 1 && this.phase === 'left' ? swatch.orange.line : swatch.yellow.line,
          }),
      );
      const s = label(signs[i], 32);
      s.position.set(0, -2);
      badge.addChild(s);
      this.marks.addChild(badge);
    });
  }

  private draw() {
    const t = this.current;
    const w = WORDS[t.attribute];
    this.question.text =
      this.phase === 'left' ? `Some is used ${w.use}. How much is left?` : `${w.how} are they together?`;
    this.drawCards();
    const options = this.phase === 'left' ? t.leftOptions : t.joinOptions;
    this.pads.forEach((pad, i) => {
      for (const c of pad.removeChildren()) c.destroy({ children: true });
      pad.addChild(
        padArt(MIXED_PAD.w, MIXED_PAD.h),
        amountLabel(t.attribute, options[i], PAD_FONT, PAD_ROOM),
      );
    });
  }

  resize(v: View) {
    const L = (this.layout = mixedLayout(v));
    this.background.clear().rect(0, 0, v.w, v.h).fill(0xf3efe2);
    this.question.position.copyFrom(L.question);
    this.question.style.wordWrapWidth = L.questionW;
    this.cards.forEach((c, i) =>
      c.position.set(L.cards[i].x + L.cards[i].w / 2, L.cards[i].y + L.cards[i].h / 2),
    );
    this.pads.forEach((p, i) => p.position.copyFrom(L.pads[i]));
    this.helpButton.position.copyFrom(L.help);
    this.replayButton.position.copyFrom(L.replay);
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    if (!this.glowing || this.finished) return;
    const m = 8 + 3 * Math.sin(this.clock * 6);
    const p = this.layout.pads[this.answerPad()];
    const { w, h } = MIXED_PAD;
    this.glow
      .roundRect(p.x - w / 2 - m, p.y - h / 2 - m, w + 2 * m, h + 2 * m, 28)
      .stroke({ width: 8, color: swatch.yellow.fill });
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    return { tap: { on: this.pads[this.answerPad()] } };
  }

  destroy() {
    this.alive = false;
  }
}
