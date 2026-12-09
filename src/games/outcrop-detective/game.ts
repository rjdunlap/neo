import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { outcropLayout, type Box } from './layout';
import {
  answer,
  check,
  decide,
  decidingLook,
  laterOf,
  fits,
  hint,
  hintStep,
  look,
  makeRound,
  sandLooks,
  obsOf,
  predict,
  restart,
  rightAnswer,
  start,
  swap,
  type Card,
  type Contact,
  type Cross,
  type DecideChoice,
  type Deposit,
  type Event,
  type LookId,
  type Reason,
  type Ribbon,
  type Rock,
  type State,
  whyNot,
} from './logic';
import {
  cardLine,
  hintLine,
  hintLine3,
  hintLine4,
  hintLine5,
  playLines,
  previewLine,
  sureWrong5,
  whyLine,
  words,
  type OutcropLine,
} from './voice';
import {
  LAYER_COLOURS,
  DARK,
  SAND,
  type Look,
  paleOf,
  drawPattern,
  type Section,
  drawSection,
} from './common';

const line = (id: OutcropLine) => id as LineId;

/** Where layer i's letter badge sits on a frame box (the geometry `drawSection` uses). */
function badgeAt(f: Box, i: number) {
  const lh = (f.h - 70) / 3;
  return { x: f.x - f.w / 2 + 28, y: f.y + f.h / 2 - 10 - (i + 0.5) * lh };
}

/** A card's picture in a w × h card centred on (0, 0). */
function drawCard(g: Graphics, card: Card, w: number, h: number, look: Look) {
  const k = Math.min(w / 160, h / 144);
  if (card === 'Y') {
    const c = paleOf(look);
    g.rect(-55 * k, 18 * k, 110 * k, 26 * k).fill(swatch.brown.light);
    g.poly([-26 * k, 44 * k, 2 * k, -22 * k, 24 * k, -22 * k, -4 * k, 44 * k])
      .fill(c.light)
      .stroke({ color: c.line, width: 3 });
    for (const [x, y] of [
      [-6, 26],
      [4, 6],
      [12, -12],
    ])
      g.circle(x * k, y * k, 2.5 * k).fill(c.line);
    g.poly([4 * k, -26 * k, 26 * k, -26 * k, 24 * k, -46 * k]).fill(c.line);
    return;
  }
  if (card === 'X') {
    g.rect(-55 * k, 18 * k, 110 * k, 26 * k).fill(swatch.brown.light);
    g.poly([-16 * k, 44 * k, -12 * k, -22 * k, 12 * k, -22 * k, 16 * k, 44 * k])
      .fill(DARK.fill)
      .stroke({ color: DARK.line, width: 3 });
    g.poly([-14 * k, -26 * k, 14 * k, -26 * k, 0, -46 * k]).fill(DARK.line);
    return;
  }
  drawPattern(g, look.pattern[card], -55 * k, 0, 110 * k, 40 * k, LAYER_COLOURS[look.colour[card]]);
  g.rect(-55 * k, 0, 110 * k, 40 * k).stroke({ color: ink, width: 2 });
  g.poly([
    -10 * k,
    -36 * k,
    10 * k,
    -36 * k,
    10 * k,
    -20 * k,
    18 * k,
    -20 * k,
    0,
    -6 * k,
    -18 * k,
    -20 * k,
    -10 * k,
    -20 * k,
  ]).fill(ink);
}

/** The lens's close-up: what a look shows. */
function drawLensView(
  g: Graphics,
  r: number,
  kind: LookId,
  truth: Contact,
  look: Look,
  cross?: Cross,
  hidden?: Rock,
) {
  g.circle(0, 0, r + 10)
    .fill(wood.fill)
    .stroke({ color: wood.line, width: 6 });
  g.circle(0, 0, r).fill(swatch.blue.light);
  const band = (d: Deposit, y0: number, h: number) =>
    drawPattern(g, look.pattern[d], -r * 0.85, y0, r * 1.7, h, LAYER_COLOURS[look.colour[d]]);
  if (kind === 'look-cross') {
    // Layer B, the dark rock upright and the pale rock slanting across; the later one runs unbroken.
    band('B', -r * 0.75, r * 1.5);
    const c = paleOf(look);
    const dark = () => g.rect(-r * 0.2, -r * 0.8, r * 0.4, r * 1.6);
    const pale = () =>
      g.poly([-r * 0.7, r * 0.75, -r * 0.35, r * 0.75, r * 0.7, -r * 0.75, r * 0.35, -r * 0.75]);
    const later = cross === 'dark-cuts-pale' ? 'X' : 'Y';
    for (const rock of later === 'X' ? (['Y', 'X'] as const) : (['X', 'Y'] as const)) {
      const draw = rock === 'X' ? dark : pale;
      if (rock === later) draw().stroke({ color: swatch.blue.light, width: 14 });
      if (rock === 'X') draw().fill(DARK.fill).stroke({ color: DARK.line, width: 4 });
      else draw().fill(c.light).stroke({ color: c.line, width: 4 });
    }
    return;
  }
  if (kind === 'look-cap') {
    // Level 5's cap: C lies flat across the hidden rock's top, the rock rising through B below it.
    band('C', -r * 0.75, r * 0.7);
    band('B', -r * 0.05, r * 0.8);
    const c = hidden === 'Y' ? paleOf(look) : { light: DARK.fill, line: DARK.line };
    g.rect(-r * 0.22, -r * 0.05, r * 0.44, r * 0.8)
      .fill(c.light)
      .stroke({ color: c.line, width: 4 });
    g.moveTo(-r * 0.32, -r * 0.05)
      .lineTo(r * 0.32, -r * 0.05)
      .stroke({ color: c.line, width: 5 });
    return;
  }
  if (kind === 'look-gap') {
    // Level 6: plain A and B running unbroken between the two rocks, with no rock in between.
    band('B', -r * 0.75, r * 0.75);
    band('A', 0, r * 0.75);
    return;
  }
  if (kind === 'look-top') {
    band('C', -r * 0.1, r * 0.8);
    for (const x of [-0.5, -0.1, 0.35]) g.ellipse(x * r, -r * 0.14, 12, 7).fill(swatch.white.line);
    return;
  }
  const lower: Deposit = kind === 'look-low' ? 'A' : 'B';
  band(lower, -r * 0.4, r * 0.8);
  const reaches = kind === 'look-low' || truth === 'cut';
  const top = reaches ? -r * 0.6 : -r * 0.4;
  if (!reaches) band('A', r * 0.4, r * 0.45);
  g.rect(-r * 0.22, reaches ? top : r * 0.4 - r * 0.5, r * 0.44, reaches ? r * 1.5 : r * 0.5).fill(DARK.fill);
  if (!reaches)
    g.moveTo(-r * 0.3, r * 0.4 - r * 0.5)
      .lineTo(r * 0.3, r * 0.4 - r * 0.5)
      .stroke({ color: DARK.line, width: 4 });
}

function button(root: Container, run: () => void, size = 26) {
  const node = new Container();
  const panel = new Graphics();
  const text = label('', size);
  panel.eventMode = text.eventMode = 'none';
  text.style.wordWrap = true;
  node.addChild(panel, text);
  onTap(node, run);
  root.addChild(node);
  return { node, panel, text };
}
type Button = ReturnType<typeof button>;

/** A ribbon card: like a button, but its touches come through its drag handle. */
function cardButton(root: Container): Button {
  const node = new Container();
  const panel = new Graphics();
  const text = label('', 22);
  panel.eventMode = text.eventMode = 'none';
  text.style.wordWrap = true;
  node.addChild(panel, text);
  root.addChild(node);
  return { node, panel, text };
}

function place({ node }: Button, { x, y, w, h }: Box) {
  node.position.set(x, y);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
}

function frame(b: Button, { w, h }: Box, color: { line: number; light: number }, strong = false) {
  b.panel
    .clear()
    .roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 18)
    .fill(color.light)
    .stroke({ color: color.line, width: strong ? 6 : 3 });
}

const LOOK_LABEL: Record<LookId, string> = {
  'look-sand': 'Under the sand',
  'look-low': 'Where it meets A',
  'look-top': 'Top of C',
  'look-cross': 'Where they cross',
  'look-cap': 'Top of the dark rock',
  'look-gap': 'Between the rocks',
};
const lookLabel = (id: LookId, hidden?: Rock) =>
  id === 'look-cap' && hidden === 'Y' ? 'Top of the pale rock' : LOOK_LABEL[id];

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly cliff = new Graphics();
  private readonly story = new Graphics();
  /** Each frame's layer letters, bottom to top. */
  private readonly letters: Text[][];
  private readonly sign = label('', 19, ink, '500');
  private readonly lens = new Container();
  private readonly lensArt = new Graphics();
  private readonly cards: Button[];
  /** Each card's drag handle: a still tap goes to `tapCard`, a drag onto another card swaps the two. */
  private readonly cardDrags: DragHandle[];
  /** The finger carrying a card was cancelled by the system: its release returns the card. */
  private dragCancelled = false;
  private readonly play: Button;
  private readonly checkButton: Button;
  private readonly answers: Button[];
  private readonly lookCards: Button[];
  private readonly lookButton: Button;
  private readonly look: Look;
  private s: State;
  private lifted: number | null = null;
  /** How many cards of the current ribbon the story frame shows (0: empty). */
  private built = 0;
  private playing = false;
  private pulse: Reason | null = null;
  /** What glows: card indices (order steps), an answer, or a look card. */
  private glow: { card?: Card; slot?: number; answer?: 'yes' | 'unsure'; looks?: LookId[] } = {};
  private picked: LookId | null = null;
  /** Another order the pet is playing in the story frame (level 1's wrong Not enough to tell); her ribbon stays. */
  private storyRibbon: Ribbon | null = null;
  private lensOpen = false;
  private busy = false;
  /** Bumped by every touch, so speech or a Play in progress stops when the player acts. */
  private turn = 0;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const round = makeRound(ctx.level, ctx.rng);
    this.look = { pattern: round.pattern, colour: round.colour, side: round.side, pale: round.paleColour };
    this.s = start(round);
    this.backdrop.eventMode = this.cliff.eventMode = this.story.eventMode = this.sign.eventMode = 'none';
    this.sign.text =
      round.level >= 3
        ? 'Lower is older. A rock cuts what was already there, even another rock.'
        : 'Lower is older. Dark rock cuts what was already there.';
    this.sign.style.wordWrap = true;
    this.root.addChild(this.backdrop, this.cliff, this.story, this.sign);
    this.letters = [this.cliff, this.story].map(() =>
      [0, 1, 2].map(() => {
        const t = label('', 20);
        t.eventMode = 'none';
        this.root.addChild(t);
        return t;
      }),
    );
    this.cards = round.opening.map(() => cardButton(this.root));
    this.cardDrags = this.cards.map((b, i) =>
      draggable(b.node, ctx.tw, {
        lift: 0,
        onDrop: (x, y) => this.dropCard(i, x, y),
      }),
    );
    // Pixi does not pass a cancelled touch on, and the drag ends it as a release: the window is watched first.
    ctx.listen(
      window,
      'pointercancel',
      () => {
        if (this.cardDrags.some((d) => d.dragging)) this.dragCancelled = true;
      },
      { capture: true },
    );
    this.play = button(this.root, () => void this.playStory(), 30);
    this.play.text.text = '▶ Play';
    this.checkButton = button(this.root, () => this.check(), 30);
    this.checkButton.text.text = 'Check';
    this.answers = (['yes', 'unsure'] as const).map((a, i) =>
      button(
        this.root,
        () => (this.s.step === 'decide' ? this.decide(i ? 'none' : 'look') : this.answer(a)),
        26,
      ),
    );
    this.answers[0].text.text = words('outcrop.answer.yes');
    this.answers[1].text.text = words('outcrop.answer.unsure');
    this.lookCards = [0, 1, 2].map((i) => button(this.root, () => this.pick(this.s.round.looks[i]), 18));
    this.lookButton = button(this.root, () => this.commitLook(), 30);
    this.lookButton.text.text = 'Look';
    this.lens.addChild(this.lensArt);
    this.lens.visible = false;
    this.lens.eventMode = 'static';
    onTap(this.lens, () => this.closeLens());
    this.root.addChild(this.lens);
    ctx.stage.addChild(this.root);
    this.render();
  }

  start() {
    const level = this.s.round.level;
    void this.ctx.instruct(
      line(
        level === 1
          ? 'outcrop.start.1'
          : level === 2
            ? 'outcrop.start.2'
            : level === 3
              ? 'outcrop3.start'
              : level === 4
                ? 'outcrop4.start'
                : level === 5
                  ? 'outcrop5.start'
                  : 'outcrop6.start',
      ),
    );
  }

  private get ribbon(): Ribbon {
    return this.s.ribbon;
  }

  private touched() {
    this.turn++;
    this.pulse = null;
    this.playing = false;
    if (this.storyRibbon) {
      this.storyRibbon = null;
      this.built = 0;
    }
  }

  /** Speaks lines in order; any touch stops the rest. */
  private async sayAll(lines: OutcropLine[], turn = this.turn) {
    for (const id of lines) {
      if (!this.ctx.alive || turn !== this.turn) return false;
      await this.ctx.say(line(id));
    }
    return this.ctx.alive && turn === this.turn;
  }

  private ordering() {
    return this.s.step === 'order' || this.s.step === 'again';
  }

  /** A card came down at (x, y): a still tap is a tap; a drag onto another card on the ribbon swaps the two. */
  private dropCard(i: number, x: number, y: number): boolean {
    const cancelled = this.dragCancelled;
    this.dragCancelled = false;
    if (this.cardDrags[i].tapped && !cancelled) this.tapCard(i);
    else if (!cancelled && !this.busy && this.ordering()) {
      const l = outcropLayout(this.view, this.ribbon.length);
      const onto = l.cards.findIndex(
        (b, j) => j !== i && Math.abs(x - b.x) <= b.w / 2 + 12 && Math.abs(y - b.y) <= b.h / 2 + 24,
      );
      if (onto >= 0) {
        this.touched();
        this.swapCards(i, onto);
        return true;
      }
    }
    // Anywhere else (or a cancelled touch) the card goes back to its place; a drag is never a miss.
    this.render();
    return true;
  }

  private swapCards(a: number, b: number) {
    this.s = swap(this.s, a, b);
    this.lifted = null;
    this.built = 0;
    this.glow = {};
    sfx.marimba(3);
    void this.ctx.tw.wait(0.12).then(() => this.ctx.alive && sfx.marimba(5));
    this.render();
  }

  private tapCard(i: number) {
    if (this.busy) return;
    this.touched();
    const card = this.ribbon[i];
    if (!this.ordering()) {
      this.render();
      void this.ctx.say(line(cardLine(card)));
      return;
    }
    if (this.lifted === null) {
      this.lifted = i;
      sfx.pluck(4);
      this.render();
      void this.ctx.say(line(cardLine(card)));
      return;
    }
    if (this.lifted === i) {
      this.lifted = null;
      sfx.pluck(2);
      this.render();
      return;
    }
    this.swapCards(this.lifted, i);
  }

  /** Builds the story's cliff card by card. Free; any touch stops it. */
  private async playStory(turn?: number) {
    if (this.busy && turn === undefined) return;
    if (turn === undefined) {
      this.touched();
      turn = this.turn;
    }
    this.lifted = null;
    this.playing = true;
    const ribbon = this.storyRibbon ?? this.ribbon;
    const lines = playLines(ribbon, { apart: this.s.round.level === 6 });
    for (let i = 0; i < ribbon.length; i++) {
      if (!this.ctx.alive || turn !== this.turn) return false;
      this.built = i + 1;
      this.render();
      if (ribbon[i] === 'X') sfx.rumble();
      else if (ribbon[i] === 'Y') sfx.rumble(1.25);
      else sfx.marimba([2, 4, 6][i % 3]);
      await this.ctx.say(line(lines[i]));
      if (!this.ctx.alive || turn !== this.turn) return false;
      await this.ctx.tw.wait(0.25);
    }
    this.playing = false;
    this.render();
    return this.ctx.alive && turn === this.turn;
  }

  private apply(r: { state: State; events: Event[] }) {
    this.s = r.state;
    if (r.events.some((e) => e.kind === 'glow')) this.setGlow();
  }

  /** The current step's target glows (after two misses, or a hint). */
  private setGlow() {
    if (this.ordering()) {
      const step = hintStep(this.ribbon, obsOf(this.s));
      this.glow = step ? { card: step.card, slot: step.slot } : {};
    } else if (this.s.step === 'sure' || this.s.step === 'decide')
      this.glow = { answer: rightAnswer(this.s) };
    else if (this.s.step === 'look')
      this.glow = {
        looks: this.s.round.level === 5 ? sandLooks(this.s) : [decidingLook(this.s.round.level)],
      };
  }

  private check() {
    if (this.busy) return;
    this.touched();
    this.lifted = null;
    const r = check(this.s);
    const e = r.events[0];
    this.apply(r);
    if (e.kind === 'fit') {
      sfx.bell(9);
      this.glow = {};
      this.built = this.ribbon.length;
      this.render();
      if (e.last && this.s.round.level === 5)
        return void this.close(`outcrop5.close.${this.s.round.hidden!}`);
      if (e.last && this.s.round.level === 3) return void this.close(`outcrop3.close.${this.s.round.cross!}`);
      if (e.still) return void this.sayAll(['outcrop5.fit.still', 'outcrop.sure']);
      if (e.last)
        return void this.close(this.s.round.truth === 'cut' ? 'outcrop.close.cut' : 'outcrop.close.covers');
      void this.sayAll([this.s.round.level === 1 ? 'outcrop.fit' : 'outcrop.fit.sand', 'outcrop.sure']);
      return;
    }
    if (e.kind !== 'wrong') return;
    sfx.boing();
    this.pulse = e.reason;
    this.built = this.ribbon.length;
    this.render();
    void this.sayAll([whyLine(e.reason)]);
  }

  private answer(a: 'yes' | 'unsure') {
    if (this.busy) return;
    this.touched();
    const r = answer(this.s, a);
    const e = r.events[0];
    this.apply(r);
    const level = this.s.round.level;
    if (e.kind === 'sure-right') {
      sfx.bell(8);
      this.glow = {};
      this.render();
      if (level === 1) return void this.close('outcrop.sure.right.1');
      if (level === 4)
        return void this.close(
          this.s.round.cross === 'pale-cuts-dark' ? 'outcrop4.close.pale' : 'outcrop4.close.dark',
        );
      void this.sayAll(['outcrop.sure.right.2']);
      return;
    }
    if (e.kind !== 'sure-wrong') return;
    sfx.boing();
    const turn = this.turn;
    if (a === 'yes') {
      // The ribbon is now the other story that fits: play it.
      this.built = 0;
      this.render();
      const words =
        level === 6
          ? 'outcrop6.sure.wrong'
          : level === 5
            ? sureWrong5(this.s.round.hidden!, this.s.brushed)
            : level === 3
              ? 'outcrop3.sure.wrong'
              : 'outcrop.sure.wrong.2';
      void this.playStory(turn).then((done) => done && this.sayAll([words], turn));
      return;
    }
    // Levels 1 and 4: the pet plays one other order in the story frame (her ribbon stays) and shows where it breaks.
    const other = e.other;
    if (!other) return;
    this.storyRibbon = other;
    void this.playStory(turn).then(async (done) => {
      if (!done) return;
      this.pulse = whyNot(other, obsOf(this.s));
      this.render();
      await this.sayAll([level === 4 ? 'outcrop4.sure.wrong' : 'outcrop.sure.wrong.1'], turn);
    });
  }

  private decide(choice: DecideChoice) {
    if (this.busy) return;
    if (choice === 'look' && this.s.round.level === 6 && this.s.looked.length >= this.s.round.looks.length)
      return;
    this.touched();
    const r = decide(this.s, choice);
    const e = r.events[0];
    this.apply(r);
    if (e.kind === 'decide-none') {
      sfx.bell(8);
      this.glow = {};
      this.render();
      return void this.close('outcrop6.close');
    }
    if (e.kind === 'decide-look') {
      sfx.pluck(6);
      this.glow = {};
      this.picked = null;
      this.render();
    }
  }

  /** Level 5: a drift already brushed off, or level 6: a look already committed, is dimmed and no longer a target. */
  private brushedCard(id: LookId) {
    return (
      this.s.round.level === 5 &&
      (id === 'look-cross' || id === 'look-cap') &&
      !sandLooks(this.s).includes(id)
    );
  }

  private usedLook(id: LookId) {
    return this.brushedCard(id) || (this.s.round.level === 6 && this.s.looked.includes(id));
  }

  private pick(id: LookId) {
    if (this.busy || this.s.step !== 'look' || this.usedLook(id)) return;
    this.touched();
    this.picked = id;
    sfx.pluck(6);
    this.render();
    void this.ctx.say(line(previewLine(id, this.s.round.level, this.s.round.hidden)));
  }

  private commitLook() {
    if (this.busy || this.s.step !== 'look') return;
    this.touched();
    if (!this.picked) {
      this.render();
      void this.ctx.say(line('outcrop.pick-look'));
      return;
    }
    const id = this.picked;
    const r = look(this.s, id);
    const e = r.events[0];
    this.apply(r);
    this.openLens(id);
    if (e.kind === 'look-same') {
      this.picked = null;
      this.glow = {};
      this.render();
      void this.sayAll([e.look === 'look-gap' ? 'outcrop6.result.look-gap' : 'outcrop6.result.same']);
      return;
    }
    if (e.kind === 'look-wrong') {
      sfx.boing();
      this.render();
      const which = id as 'look-low' | 'look-top';
      const level = this.s.round.level;
      void this.sayAll([
        level === 5
          ? 'outcrop5.result.look-low'
          : level === 3
            ? `outcrop3.result.${which}`
            : `outcrop.result.${which}`,
      ]);
      return;
    }
    if (e.kind === 'look-cap') {
      sfx.brush();
      this.picked = null;
      this.glow = {};
      this.built = 0;
      if (!e.stillFits) this.pulse = whyNot(this.ribbon, obsOf(this.s));
      this.render();
      void this.sayAll([
        `outcrop5.result.look-cap.${e.hidden}`,
        e.stillFits ? 'outcrop.again.fits' : `outcrop5.again.cap.${e.hidden}`,
      ]);
      return;
    }
    if (e.kind === 'look-cross') {
      sfx.brush();
      this.picked = null;
      this.glow = {};
      this.built = 0;
      if (!e.stillFits) this.pulse = { rule: 'cross', later: laterOf(e.cross) };
      this.render();
      void this.sayAll([
        `outcrop3.result.${e.cross}`,
        e.stillFits ? 'outcrop.again.fits' : `outcrop3.again.${e.cross}`,
      ]);
      return;
    }
    if (e.kind !== 'look-sand') return;
    sfx.brush();
    this.picked = null;
    this.glow = {};
    this.built = 0;
    const result: OutcropLine = e.truth === 'cut' ? 'outcrop.result.sand.cut' : 'outcrop.result.sand.covers';
    if (!e.stillFits)
      this.pulse = {
        rule: e.truth === 'cut' ? 'cut' : 'cover',
        layer: 'B',
        first: false,
        last: false,
      } as Reason;
    this.render();
    void this.sayAll([
      result,
      e.stillFits ? 'outcrop.again.fits' : e.truth === 'cut' ? 'outcrop.again.cut' : 'outcrop.again.covers',
    ]);
  }

  private openLens(id: LookId) {
    this.lensOpen = true;
    sfx.bell(12, 0.15);
    const l = outcropLayout(this.view, this.ribbon.length);
    const r = Math.min(150, l.cliff.w / 2 - 6);
    this.lensArt.clear();
    drawLensView(this.lensArt, r, id, this.s.round.truth, this.look, this.s.round.cross, this.s.round.hidden);
    this.lensArt.position.set(l.cliff.x, l.cliff.y);
    this.lens.hitArea = new Rectangle(0, 0, this.view.w, this.view.h);
    this.lens.visible = true;
  }

  private closeLens() {
    if (!this.lensOpen) return;
    this.lensOpen = false;
    this.lens.visible = false;
  }

  /** The pause sheet's Show a hint. */
  askForHint() {
    if (this.busy) return;
    this.touched();
    this.lifted = null;
    const step = this.s.step;
    const r = hint(this.s);
    const e = r.events[0];
    this.s = r.state;
    if (e.kind !== 'hint') return;
    if (step === 'order' || step === 'again') {
      if (!e.step) {
        this.render();
        void this.ctx.say(line('outcrop.hint.fits'));
        return;
      }
      this.built = 0;
      this.glow = { card: e.step.card, slot: e.step.slot };
      sfx.marimba(5);
      this.render();
      void this.sayAll([
        this.s.round.level === 6
          ? hintLine3(e.step, null)
          : this.s.round.level === 5
            ? hintLine5(e.step, this.s.round.hidden!, this.s.brushed)
            : this.s.round.level === 4
              ? hintLine4(e.step, this.s.round.cross!)
              : this.s.round.level === 3
                ? hintLine3(e.step, this.s.record === 'sand' ? null : this.s.round.cross!)
                : hintLine(e.step, this.s.record, this.s.round.truth),
      ]);
      return;
    }
    this.setGlow();
    this.render();
    const level = this.s.round.level;
    if (step === 'sure')
      void this.sayAll([
        level === 1
          ? 'outcrop.hint.sure.1'
          : level === 2
            ? 'outcrop.hint.sure.2'
            : level === 3
              ? 'outcrop3.hint.sure'
              : level === 4
                ? 'outcrop4.hint.sure'
                : level === 5
                  ? this.s.brushed.length
                    ? 'outcrop5.hint.sure.2'
                    : 'outcrop5.hint.sure.1'
                  : 'outcrop6.hint.sure',
      ]);
    else if (step === 'decide' || level === 6) void this.sayAll(['outcrop6.hint.decide']);
    else
      void this.sayAll([
        level === 5
          ? this.s.brushed.length
            ? 'outcrop5.hint.look.2'
            : 'outcrop5.hint.look.1'
          : level === 3
            ? 'outcrop3.hint.look'
            : 'outcrop.hint.look',
      ]);
  }

  restart() {
    if (this.busy) return;
    this.touched();
    this.s = restart(this.s);
    this.lifted = null;
    this.built = 0;
    this.glow = {};
    this.picked = null;
    this.closeLens();
    this.render();
  }

  private async close(last: OutcropLine) {
    const { ctx } = this;
    this.busy = true;
    this.closeLens();
    this.render();
    const turn = this.turn;
    await this.sayAll(
      [last, ...(this.s.round.level === 1 && last !== 'outcrop.close.1' ? ['outcrop.close.1' as const] : [])],
      turn,
    );
    if (!ctx.alive) return;
    await ctx.tw.wait(0.3);
    if (ctx.alive) ctx.finish({ misses: this.s.misses, hints: this.s.hints });
  }

  private sectionFor(record: State['record']): Section {
    const { truth, cross, level, hidden } = this.s.round;
    // Level 6: both rocks cut A and B under C, standing upright apart with no sand.
    if (level === 6)
      return {
        layers: ['A', 'B', 'C'],
        dark: 2,
        pale: 2,
        later: null,
        apart: true,
        sand: false,
        pulse: this.pulse,
      };
    // Level 5: both rocks cut A and B under C; one drift hides the crossing, the cap hides the hidden rock's top.
    if (level === 5) {
      const crossOff = this.s.brushed.includes('cross');
      return {
        layers: ['A', 'B', 'C'],
        dark: 2,
        pale: 2,
        later: crossOff ? laterOf(cross!) : null,
        sand: !crossOff,
        cap: this.s.brushed.includes('cap') ? null : hidden,
        low: true,
        pulse: this.pulse,
      };
    }
    // Level 4: both rocks cross under sand in B, while one stops under C and the other cuts C.
    if (level === 4)
      return {
        layers: ['A', 'B', 'C'],
        dark: cross === 'dark-cuts-pale' ? 3 : 2,
        pale: cross === 'pale-cuts-dark' ? 3 : 2,
        later: null,
        sand: true,
        pulse: this.pulse,
      };
    // Level 3: both rocks cut A and B under C; the crossing shows once the sand is off.
    if (level === 3)
      return {
        layers: ['A', 'B', 'C'],
        dark: 2,
        pale: 2,
        later: record === 'sand' ? null : laterOf(cross!),
        sand: record === 'sand',
        pulse: this.pulse,
      };
    const dark = record === 'seen' ? 2 : truth === 'cut' ? 2 : 1;
    return { layers: ['A', 'B', 'C'], dark, sand: record === 'sand', pulse: this.pulse };
  }

  private storySection(): Section {
    const ribbon = this.storyRibbon ?? this.ribbon;
    const shown = ribbon.slice(0, this.built);
    const p = predict(ribbon);
    const layers = shown.filter((c): c is Deposit => c !== 'X' && c !== 'Y');
    const both = shown.includes('X') && shown.includes('Y');
    return {
      layers,
      dark: shown.includes('X') ? p.cuts : null,
      pale: shown.includes('Y') ? p.paleCuts! : null,
      later: both ? p.later! : null,
      sand: false,
      low: this.s.round.level === 5,
      apart: this.s.round.level === 6,
      pulse: this.built === ribbon.length ? this.pulse : null,
    };
  }

  private render() {
    const l = outcropLayout(this.view, this.ribbon.length);
    const { w, h } = this.view;
    this.backdrop.clear().rect(0, 0, w, h).fill(cream);

    this.cliff.clear();
    drawSection(this.cliff, l.cliff.w, l.cliff.h, this.look, this.sectionFor(this.s.record));
    this.cliff.position.set(l.cliff.x, l.cliff.y);
    this.story.clear();
    drawSection(this.story, l.story.w, l.story.h, this.look, this.storySection());
    if (this.built === 0) this.story.circle(0, 0, 30).fill({ color: swatch.white.fill, alpha: 0.7 });
    this.story.position.set(l.story.x, l.story.y);
    // The letters on each frame's layer badges.
    const frames = [
      [l.cliff, this.sectionFor(this.s.record).layers],
      [l.story, this.storySection().layers],
    ] as const;
    frames.forEach(([f, layers], k) =>
      this.letters[k].forEach((t, i) => {
        const pos = badgeAt(f, i);
        t.text = layers[i] ?? '';
        t.position.set(pos.x, pos.y);
      }),
    );
    this.sign.position.set(l.sign.x, l.sign.y);
    this.sign.style.fontSize = l.sign.size;
    this.sign.style.wordWrapWidth = l.sign.wrap;

    const ordering = this.ordering();
    this.cards.forEach((b, i) => {
      const box = l.cards[i];
      const card = this.ribbon[i];
      const lifted = this.lifted === i;
      const drag = this.cardDrags[i];
      drag.enabled = !this.busy;
      drag.home = { x: box.x, y: box.y - (lifted ? 12 : 0) };
      // A card under a finger stays there; it is put in its place when it comes down.
      if (!drag.dragging) place(b, box);
      else b.node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
      const glow = this.glow.card === card || this.glow.slot === i;
      const helped = this.s.helped.includes(card);
      frame(b, box, glow ? swatch.yellow : lifted ? swatch.teal : swatch.white, glow || lifted);
      if (!drag.dragging) b.node.position.y = drag.home.y;
      drawCard(b.panel, card, box.w, box.h, this.look);
      if (helped)
        b.panel
          .star(box.w / 2 - 20, -box.h / 2 + 20, 5, 11, 5)
          .fill(swatch.yellow.fill)
          .stroke({ color: swatch.yellow.line, width: 2 });
      b.text.text =
        (l.numbered ? `${i + 1}. ` : '') +
        (card === 'X' ? 'dark rock' : card === 'Y' ? 'pale rock' : `lay ${card}`);
      b.text.style.fontSize = Math.min(22, box.h / 6);
      b.text.position.set(0, box.h / 2 - 14);
      b.node.alpha = ordering ? 1 : 0.85;
    });

    place(this.play, l.play);
    frame(this.play, l.play, this.playing ? swatch.teal : swatch.white, this.playing);
    this.checkButton.node.visible = ordering;
    place(this.checkButton, l.check);
    frame(this.checkButton, l.check, swatch.teal, true);

    const sure = this.s.step === 'sure';
    const deciding = this.s.step === 'decide';
    const allLooked = deciding && this.s.looked.length >= this.s.round.looks.length;
    (['yes', 'unsure'] as const).forEach((a, i) => {
      const b = this.answers[i];
      b.node.visible = sure || deciding;
      b.text.text = deciding
        ? words(i ? 'outcrop6.answer.none' : 'outcrop6.answer.look')
        : words(i ? 'outcrop.answer.unsure' : 'outcrop.answer.yes');
      place(b, l.answers[i]);
      b.text.style.wordWrapWidth = l.answers[i].w - 20;
      const dim = deciding && i === 0 && allLooked;
      frame(
        b,
        l.answers[i],
        this.glow.answer === a ? swatch.yellow : dim ? swatch.white : swatch.peach,
        this.glow.answer === a,
      );
      b.node.alpha = dim ? 0.55 : 1;
    });

    const looking = this.s.step === 'look';
    this.lookCards.forEach((b, i) => {
      const id = this.s.round.looks[i];
      const box = l.looks[i];
      b.node.visible = looking;
      place(b, box);
      const on = this.picked === id;
      const glow = !!this.glow.looks?.includes(id);
      const missed = this.s.lookMissed.includes(id) || this.usedLook(id);
      frame(
        b,
        box,
        glow ? swatch.yellow : on ? swatch.teal : missed ? swatch.white : swatch.lavender,
        glow || on,
      );
      const k = Math.min(box.w, box.h) / 150;
      const y = id === 'look-top' ? -40 * k : id === 'look-low' ? -8 * k : -24 * k;
      b.panel.circle(0, y, 22 * k).stroke({ color: ink, width: 4 * k });
      b.panel
        .moveTo(15 * k, y + 15 * k)
        .lineTo(30 * k, y + 30 * k)
        .stroke({ color: ink, width: 6 * k, cap: 'round' });
      if (id === 'look-sand' || id === 'look-cross' || id === 'look-cap')
        b.panel.ellipse(0, y, 14 * k, 8 * k).fill(SAND.fill);
      b.node.alpha = missed ? 0.6 : 1;
      b.text.text = lookLabel(id, this.s.round.hidden);
      b.text.style.fontSize = Math.round(18 * Math.max(0.8, k));
      b.text.style.wordWrapWidth = box.w - 12;
      b.text.position.set(0, box.h / 2 - 30 * k);
    });
    this.lookButton.node.visible = looking;
    place(this.lookButton, l.look);
    frame(this.lookButton, l.look, this.picked ? swatch.teal : swatch.white, !!this.picked);
    // While the case closes, every control dims: taps do nothing then.
    if (this.busy)
      for (const b of [
        this.play,
        this.checkButton,
        ...this.answers,
        ...this.lookCards,
        this.lookButton,
        ...this.cards,
      ])
        b.node.alpha = 0.55;
    this.root.addChild(this.lens);
  }

  update() {}

  resize(view: View) {
    this.view = view;
    if (this.lensOpen) this.closeLens();
    this.render();
  }

  /** The ghost finger: one wrong Check, then the hint walk's swaps by tap, Play, Check, the right answer and the sand look. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    if (this.lensOpen) return { tap: { on: this.lens } };
    const s = this.s;
    if (this.ordering()) {
      const obs = obsOf(s);
      if (fits(this.ribbon, obs)) {
        if (this.built < this.ribbon.length && !this.playing) return { tap: { on: this.play.node } };
        if (this.playing) return null;
        return { tap: { on: this.checkButton.node } };
      }
      if (s.misses === 0 && s.step === 'order') return { tap: { on: this.checkButton.node } };
      const step = hintStep(this.ribbon, obs);
      if (!step) return null;
      const from = this.ribbon.indexOf(step.card);
      if (this.lifted === null) return { tap: { on: this.cards[from].node }, pause: 0.3 };
      if (this.lifted !== from) return { tap: { on: this.cards[this.lifted].node } };
      return { tap: { on: this.cards[step.slot].node } };
    }
    if (s.step === 'sure') return { tap: { on: this.answers[rightAnswer(s) === 'yes' ? 0 : 1].node } };
    if (s.step === 'decide') return { tap: { on: this.answers[1].node } };
    if (s.step === 'look') {
      const want = s.round.level === 5 ? sandLooks(s)[0] : decidingLook(s.round.level);
      if (this.picked !== want)
        return { tap: { on: this.lookCards[s.round.looks.indexOf(want)].node }, pause: 0.4 };
      return { tap: { on: this.lookButton.node } };
    }
    return null;
  }

  destroy() {
    this.turn++;
    for (const d of this.cardDrags) d.destroy();
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
