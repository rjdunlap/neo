/**
 * Measuring Post level 5, *Mixed units* (grown-up): three friends each bring three things of one kind, labelled in two
 * metric units. She taps the biggest, then how much bigger it is than the smallest, from three amounts in the little
 * unit. A wrong card or pad is a miss that says the amounts in one unit; two misses on a step glow the answer (that
 * step's hint), and Help says the conversion first and does the step if pressed again. Rules: ./mixed-logic.ts;
 * definition: docs/definitions/measuring-post-5.md.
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
import {
  biggest,
  difference,
  differencePad,
  inLittle,
  METRIC,
  mixedTasks,
  smallest,
  spoken,
  written,
  writtenLittle,
  type MixedTask,
} from './mixed-logic';

const WORDS: Record<Attribute, { things: string; most: string; least: string; more: string }> = {
  length: { things: 'ribbons', most: 'longest one', least: 'shortest', more: 'longer' },
  mass: { things: 'parcels', most: 'heaviest one', least: 'lightest', more: 'heavier' },
  capacity: { things: 'jugs', most: 'jug that holds the most', least: 'smallest', more: 'more' },
};

type Phase = 'pick' | 'diff' | 'done';

export class MixedUnits implements Game {
  readonly tasks: MixedTask[];
  task = 0;
  phase: Phase = 'pick';
  misses = 0;
  /** Misses on the current step: two glow the answer. */
  stepMisses = 0;
  readonly tally = new HelpTally();
  /** Help pointed at this step already: pressed again, it does the step. */
  private pointed = false;
  glowing = false;
  finished = false;
  busy = false;
  layout: MixedLayout;

  readonly cards: Container[] = [];
  readonly pads: Container[] = [];
  readonly helpButton: RoundButton;
  readonly replayButton: RoundButton;
  private readonly background = new Graphics();
  private readonly question: Text;
  private readonly glow = new Graphics();
  private alive = true;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.tasks = mixedTasks(ctx.rng);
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
      const card = new Container();
      card.hitArea = new Rectangle(-MIXED_CARD.w / 2, -MIXED_CARD.h / 2, MIXED_CARD.w, MIXED_CARD.h);
      onTap(card, () => this.pick(i), { cooldown: 300 });
      this.cards.push(card);
      const pad = new Container();
      pad.hitArea = new Rectangle(-MIXED_PAD.w / 2, -MIXED_PAD.h / 2, MIXED_PAD.w, MIXED_PAD.h);
      onTap(pad, () => this.choose(i), { cooldown: 300 });
      this.pads.push(pad);
      ctx.stage.addChild(card, pad);
    }
    this.helpButton = new RoundButton(handIcon(), swatch.orange, BUTTON / 2, () => this.askForHint());
    this.replayButton = new RoundButton(speakerIcon(), swatch.white, BUTTON / 2, () => this.replay());
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.helpButton, this.replayButton, this.glow);
  }

  get hints(): number {
    return this.tally.count;
  }

  get current(): MixedTask {
    return this.tasks[this.task];
  }

  start() {
    this.resize(this.ctx.view);
    void this.ctx.instruct('mp5.instruct').then(() => this.alive && this.ask());
  }

  private vars() {
    const t = this.current;
    const w = WORDS[t.attribute];
    const b = t.things[biggest(t)];
    const s = t.things[smallest(t)];
    return {
      things: w.things,
      most: w.most,
      least: w.least,
      more: w.more,
      unit: METRIC[t.attribute].little.long,
      big: inLittle(t.attribute, b.amount),
      small: inLittle(t.attribute, s.amount),
      diff: inLittle(t.attribute, difference(t)),
      all: t.things.map((x) => inLittle(t.attribute, x.amount)).join(', '),
    };
  }

  private ask() {
    const id: LineId = this.phase === 'diff' ? 'mp5.ask.diff' : 'mp5.ask.pick';
    void this.ctx.instruct(id, this.vars());
  }

  private replay() {
    if (this.finished) return;
    this.ask();
  }

  private miss(target: Container) {
    sfx.boing();
    squash(target);
    this.misses++;
    this.stepMisses++;
    if (this.stepMisses >= GLOW_AFTER && !this.glowing) {
      this.glowing = true;
      this.tally.give(helpId(this.task, this.phase === 'diff' ? 'answer' : 'tool'));
    }
  }

  pick(i: number) {
    if (this.finished || this.busy || this.phase !== 'pick') return;
    const t = this.current;
    const card = this.cards[i];
    if (i !== biggest(t)) {
      this.miss(card);
      void this.ctx.say('mp5.wrong.pick', {
        that: spoken(t.attribute, t.things[i]),
        little: inLittle(t.attribute, t.things[i].amount),
      });
      return;
    }
    sfx.pluck(5);
    spring(card);
    this.phase = 'diff';
    this.stepMisses = 0;
    this.pointed = false;
    this.glowing = false;
    this.draw();
    void this.ctx.say('mp5.right.pick', this.vars()).then(() => this.alive && this.ask());
  }

  choose(i: number) {
    if (this.finished || this.busy || this.phase !== 'diff') return;
    const t = this.current;
    const pad = this.pads[i];
    if (i !== differencePad(t)) {
      this.miss(pad);
      void this.ctx.say('mp5.wrong.diff', this.vars());
      return;
    }
    sfx.sparkle();
    spring(pad);
    const at = pad.position;
    this.ctx.particles.burst(at.x, at.y, {
      colors: [swatch.yellow.fill, swatch.teal.fill, 0xffffff],
      count: 10,
    });
    this.busy = true;
    this.glowing = false;
    void this.ctx.say('mp5.right.diff', this.vars()).then(() => {
      if (!this.alive) return;
      this.busy = false;
      if (this.task + 1 >= this.tasks.length) return void this.end();
      this.task++;
      this.phase = 'pick';
      this.stepMisses = 0;
      this.pointed = false;
      this.draw();
      this.ask();
    });
  }

  private end() {
    this.phase = 'done';
    this.finished = true;
    sfx.tada();
    this.ctx.pet.cheer();
    void this.ctx.say('mp5.done').then(() => {
      if (this.alive) this.ctx.finish({ misses: this.misses, hints: this.tally.count });
    });
  }

  /** Help: the first press says the amounts in one unit and glows the answer (one hint a step); the second does it. */
  askForHint() {
    if (this.finished || this.busy) return;
    const t = this.current;
    if (this.pointed) {
      if (this.phase === 'pick') this.pick(biggest(t));
      else this.choose(differencePad(t));
      return;
    }
    this.pointed = true;
    this.glowing = true;
    this.tally.give(helpId(this.task, this.phase === 'diff' ? 'answer' : 'tool'));
    void this.ctx.say(this.phase === 'diff' ? 'mp5.help.diff' : 'mp5.help.pick', this.vars());
  }

  private draw() {
    const t = this.current;
    const w = WORDS[t.attribute];
    this.question.text =
      this.phase === 'diff' ? `How much ${w.more} than the ${w.least}?` : `Which is the ${w.most}?`;
    const chosen = this.phase === 'diff' ? biggest(t) : -1;
    this.cards.forEach((card, i) => {
      for (const c of card.removeChildren()) c.destroy({ children: true });
      const art = objectArt(t.attribute, 150);
      art.scale.set(t.attribute === 'length' ? 0.9 : 0.85);
      art.position.set(t.attribute === 'length' ? -64 : 0, t.attribute === 'length' ? -40 : 0);
      const name = label(written(t.attribute, t.things[i]), 38);
      name.position.set(0, 72);
      const back = padArt(MIXED_CARD.w, MIXED_CARD.h);
      card.addChild(back, art, name);
      if (i === chosen)
        card.addChild(
          new Graphics()
            .roundRect(-MIXED_CARD.w / 2 - 6, -MIXED_CARD.h / 2 - 6, MIXED_CARD.w + 12, MIXED_CARD.h + 12, 24)
            .stroke({ width: 7, color: swatch.green.line }),
        );
    });
    this.pads.forEach((pad, i) => {
      for (const c of pad.removeChildren()) c.destroy({ children: true });
      pad.visible = this.phase === 'diff';
      pad.addChild(padArt(MIXED_PAD.w, MIXED_PAD.h), label(writtenLittle(t.attribute, t.options[i]), 32));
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
    const t = this.current;
    const m = 8 + 3 * Math.sin(this.clock * 6);
    const r =
      this.phase === 'diff'
        ? { ...this.layout.pads[differencePad(t)], ...MIXED_PAD }
        : (() => {
            const b = this.layout.cards[biggest(t)];
            return { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h };
          })();
    this.glow
      .roundRect(r.x - r.w / 2 - m, r.y - r.h / 2 - m, r.w + 2 * m, r.h + 2 * m, 28)
      .stroke({ width: 8, color: swatch.yellow.fill });
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    const t = this.current;
    return this.phase === 'pick'
      ? { tap: { on: this.cards[biggest(t)] } }
      : { tap: { on: this.pads[differencePad(t)] } };
  }

  destroy() {
    this.alive = false;
  }
}
