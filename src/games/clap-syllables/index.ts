import { Circle, Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { STYLES, silenced } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { rangeFor } from '../../progress/difficulty';
import { RoundButton } from '../../ui/buttons';
import { FONT } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { Bead, fitTo, handsArt, wordPicture } from './art';
import {
  LEVELS,
  LESSONS,
  answerOf,
  clapsToGo,
  clapsWord,
  dotsWord,
  fitsCar,
  lessonWords,
  makeQuestions,
  nextForTrain,
  nextToSort,
  PAUSE,
  pictureToTap,
  planFor,
  syllables,
  waitFill,
  WORDS,
  type ClapPlan,
  type Question,
  type Word,
} from './logic';
import {
  BIN_HEIGHT,
  CARD_SIZE,
  CAR_GAP,
  CAR_Y,
  ENGINE_X,
  PAD_RADIUS,
  REPLAY_RADIUS,
  binWidth,
  clapLayout,
  sortedSlot,
} from './layout';

const BEAT_COLORS: ColorName[] = ['red', 'yellow', 'blue'];
/** Seconds with no clap before the pet shows the word again. */
const NUDGE = 8;
/** Seconds of quiet during the lesson's together step before the pet asks again and the next thing glows. */
const LESSON_NUDGE = 6;

interface Card {
  word: Word;
  node: Container;
  drag?: DragHandle;
}

interface Bin {
  count: number;
  node: Container;
  face: Graphics;
  filled: number;
}

const INSTRUCTION = {
  along: 'clap.along',
  solo: 'clap.solo',
  sort: 'clap.sort',
  match: 'clap.match',
  train: 'clap.train',
} as const;

const CAR_COLORS: ColorName[] = ['blue', 'green', 'orange'];

interface Car {
  node: Container;
  word?: Word;
}

class ClapSyllables implements Game {
  readonly plan: ClapPlan;
  readonly questions: Question[];
  readonly cards: Card[] = [];
  readonly bins: Bin[] = [];
  /** The beat train's cars, left to right (fewest claps to most), and the train that carries them off. */
  readonly cars: Car[] = [];
  private train: Container | null = null;
  private departing = false;
  readonly beads: Bead[] = [];
  readonly pad = new Container();
  /** The ring round the hands that fills while the pause runs out in solo clapping. */
  private readonly ring = new Graphics();
  readonly replay: RoundButton;
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** Claps counted so far on this word: lit beads when the beats are showing, taps in this try when they are not. */
  claps = 0;
  /** The beats are showing and each clap lights one (clap along, and a try she needed help with). */
  guided = false;
  /** The next word's ask, waiting behind the last word's count (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  private askGen = 0;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly caption: Text;
  private readonly glow = new Graphics();
  private view: View;
  private wrongs = 0;
  private glowing: Container | null = null;
  private clock = 0;
  private lastClap = 0;
  private idle = 0;
  private padFace: Container;
  /**
   * The pet's lesson (levels 2 and 5): `played` once it has opened the round, `queued` when "Show me how" asks for it again,
   * `on` while it plays, and her step in it: the word she claps with the pet, or the picture she sorts.
   */
  readonly lesson: {
    on: boolean;
    queued: boolean;
    played: boolean;
    step: { word: Word; idle: number; done: () => void } | null;
  } = { on: false, queued: false, played: false, step: null };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.questions = makeQuestions(this.plan, ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0xe0d4ff, 0xfff4e3],
        hills: [0xc8ecb0, 0xa6de8e],
        horizon: 0.74,
        clouds: 2,
        sun: true,
        seed: 31,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.board.eventMode = 'passive';
    this.caption = new Text({
      text: '',
      style: { fontFamily: FONT, fontSize: 40, fill: ink, fontWeight: '600', align: 'center' },
    });
    this.caption.anchor.set(0.5);
    this.caption.eventMode = 'none';
    // The big hands: a clap is a touch anywhere on them.
    const disc = new Graphics()
      .circle(0, 6, 96)
      .fill({ color: 0x000000, alpha: 0.12 })
      .circle(0, 0, 96)
      .fill(swatch.yellow.fill)
      .stroke({ width: 7, color: swatch.yellow.line });
    this.padFace = handsArt(130);
    this.padFace.position.set(0, 12);
    this.ring.eventMode = 'none';
    this.pad.addChild(disc, this.padFace, this.ring);
    this.pad.hitArea = new Circle(0, 0, PAD_RADIUS);
    onTap(this.pad, () => this.clap(), { cooldown: 90 });
    this.pad.visible = this.plan.mode === 'along' || this.plan.mode === 'solo';
    this.replay = new RoundButton(
      handsArt(60),
      swatch.white,
      REPLAY_RADIUS,
      () => void (this.askNow() || this.again()),
    );
    this.replay.visible = this.plan.mode === 'match' || this.plan.mode === 'compare';
    ctx.stage.addChild(this.backdrop, this.board, this.caption, this.glow, this.pad, this.replay);
  }

  get q() {
    return this.questions[Math.min(this.index, this.questions.length - 1)];
  }

  get word() {
    return this.q.words[0];
  }

  start() {
    void this.next(true);
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.layout();
  }

  update(dt: number) {
    this.clock += dt;
    const g = this.glow.clear();
    if (this.glowing && !this.busy) {
      const b = this.glowing.getBounds();
      const p = this.board.toLocal({ x: b.x, y: b.y });
      g.roundRect(
        p.x - 8,
        p.y - 8,
        b.width / this.view.scale + 16,
        b.height / this.view.scale + 16,
        30,
      ).stroke({ width: 7 + 2 * Math.sin(this.clock * 5), color: swatch.yellow.fill });
    }
    const waiting = this.plan.mode === 'solo' && !this.guided && !this.busy && !this.finished;
    const fill = waiting ? waitFill(this.clock, this.lastClap, this.claps) : 0;
    this.ring.clear();
    if (fill > 0)
      this.ring
        .moveTo(0, -112)
        .arc(0, 0, 112, -Math.PI / 2, -Math.PI / 2 + fill * Math.PI * 2)
        .stroke({ width: 12, color: swatch.green.line, cap: 'round' });
    if (this.lesson.on) return this.nudgeLesson(dt);
    if (this.busy || this.finished) return;
    // The ask is coming when the count ends: no nudge before it.
    if (this.unasked) this.idle = 0;
    const mode = this.plan.mode;
    if (mode === 'solo' && !this.guided && this.claps > 0 && this.clock - this.lastClap > PAUSE)
      void this.judge();
    // A quiet moment: the pet shows the word again, as often as it takes.
    if ((mode === 'along' || mode === 'solo') && this.claps === 0) {
      this.idle += dt;
      if (this.idle > NUDGE) void this.again();
    }
  }

  /**
   * The ghost finger on the how-to card: clap the pad once for each beat (quickly enough that the game does not count the word
   * before the last beat), carry each picture to the hoop for its beats, or tap the picture with as many beats as were played.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (
      this.busy ||
      this.finished ||
      this.lesson.on ||
      this.unasked ||
      this.index < 0 ||
      this.index >= this.questions.length
    )
      return null;
    switch (this.plan.mode) {
      case 'along':
      case 'solo':
        // No rest between claps: the gap is the hand's own trip and press, well inside the pause after which a word is counted.
        return clapsToGo(this.word, this.claps) > 0 ? { tap: { on: this.pad }, pause: 0 } : null;
      case 'sort': {
        const next = nextToSort(
          this.cards.map((card) => ({
            card,
            word: card.word,
            sorted: !card.drag || !card.drag.enabled || card.drag.dragging,
          })),
          this.bins,
        );
        return next ? { drag: { on: next.card.card.node }, to: { on: next.bin.node } } : null;
      }
      case 'compare':
      case 'match': {
        const card = pictureToTap(this.q, this.cards);
        return card ? { tap: { on: card.node } } : null;
      }
      case 'train': {
        const next = nextForTrain(
          this.q.words,
          this.cars.map((c) => c.word),
          this.cards.map((card) => ({
            card,
            word: card.word,
            loaded: !card.drag || !card.drag.enabled || card.drag.dragging,
          })),
        );
        return next ? { drag: { on: next.card.card.node }, to: { on: this.cars[next.car].node } } : null;
      }
    }
  }

  destroy() {
    for (const c of this.cards) c.drag?.destroy();
  }

  // --- a round of questions ---

  private clear() {
    for (const c of this.cards.splice(0)) {
      c.drag?.destroy();
      c.node.destroy({ children: true });
    }
    for (const b of this.bins.splice(0)) b.node.destroy({ children: true });
    for (const b of this.beads.splice(0)) b.destroy();
    this.cars.length = 0;
    this.train?.destroy({ children: true });
    this.train = null;
    this.caption.text = '';
    this.glowing = null;
  }

  /**
   * The next word or pictures. With `said` (the last word's count, still playing), the board opens at once and its ask
   * waits for the count, her first clap or tap, or the guide (U7 R4).
   */
  private async next(first = false, said?: Promise<unknown>) {
    this.busy = true;
    this.unasked = false;
    this.askGen++;
    this.index++;
    this.wrongs = 0;
    this.claps = 0;
    this.idle = 0;
    this.guided = this.plan.mode === 'along';
    if (this.index >= this.questions.length) return void this.finale();
    this.clear();
    if (this.lessonDue()) {
      await this.teach();
      this.claps = 0;
      this.idle = 0;
      this.guided = this.plan.mode === 'along';
      first = true;
    }
    const q = this.q;
    switch (this.plan.mode) {
      case 'along':
      case 'solo': {
        const card = this.makeCard(q.words[0], CARD_SIZE[this.plan.mode]);
        this.board.addChild(card.node);
        this.cards.push(card);
        if (this.guided) this.makeBeads(syllables(q.words[0]));
        this.layout();
        card.node.scale.set(0);
        await this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
        if (first) await this.ctx.instruct(INSTRUCTION[this.plan.mode]);
        if (said) return this.askLater(said);
        await this.ctx.say('clap.word', { word: q.words[0].word });
        if (this.guided) await this.demo(q.words[0]);
        break;
      }
      case 'sort':
        this.buildSort(q);
        await this.ctx.tw.wait(0.4);
        if (first) await this.ctx.instruct(INSTRUCTION.sort);
        break;
      case 'match':
        this.buildMatch(q);
        this.layout();
        await this.ctx.tw.wait(0.4);
        if (first) await this.ctx.instruct(INSTRUCTION.match);
        if (said) return this.askLater(said);
        await this.playClaps(q.target!);
        break;
      case 'compare':
        this.buildMatch(q);
        this.layout();
        await this.ctx.tw.wait(0.4);
        if (said) return this.askLater(said);
        await this.comparePrompt();
        break;
      case 'train':
        this.buildTrain(q);
        await this.ctx.tw.wait(0.4);
        if (this.index === 0) await this.ctx.instruct(INSTRUCTION.train);
        // Each picture's name, so she knows what she is clapping.
        for (const card of this.cards) {
          card.node.scale.set(1.12);
          void this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
          await this.ctx.say('clap.word', { word: card.word.word });
        }
        break;
    }
    this.busy = false;
  }

  /** Opens the board with its ask waiting for `said`. */
  private askLater(said: Promise<unknown>) {
    this.unasked = true;
    this.busy = false;
    const gen = ++this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  /**
   * Says the waiting ask, if there is one: the word (and the pet's claps when clapping along), the claps to match, or the
   * comparison. `byClap`: she has started clapping the word already, so only its name is said and her claps count.
   */
  private askNow(byClap = false) {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    this.askGen++;
    const q = this.q;
    switch (this.plan.mode) {
      case 'along':
      case 'solo':
        if (byClap) {
          void this.ctx.say('clap.word', { word: q.words[0].word });
          break;
        }
        this.busy = true;
        void this.ctx
          .say('clap.word', { word: q.words[0].word })
          .then(() => (this.guided ? this.demo(q.words[0]) : undefined))
          .then(() => {
            if (!this.finished) this.busy = false;
          });
        break;
      case 'match':
        void this.playClaps(q.target!);
        break;
      case 'compare':
        void this.comparePrompt();
        break;
    }
    return true;
  }

  /** The guide was tapped while the next ask waits: say it, not the ask before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** A picture on a card. */
  private makeCard(word: Word, size: number): Card {
    const node = new Container();
    const h = size / 2;
    const bg = new Graphics()
      .roundRect(-h, -h, size, size, 44)
      .fill(0xffffff)
      .stroke({ width: 6, color: swatch.purple.line });
    const art = fitTo(wordPicture(word.word), size * 0.72);
    art.eventMode = 'none';
    node.addChild(bg, art);
    node.hitArea = new Rectangle(-h, -h, size, size);
    return { word, node };
  }

  private makeBeads(n: number) {
    for (let i = 0; i < n; i++) {
      const bead = new Bead(BEAT_COLORS[i % BEAT_COLORS.length], 26);
      this.board.addChild(bead);
      this.beads.push(bead);
    }
  }

  /** One beat of the pet's clapping: a clap, a bead lighting, the picture bouncing. */
  private beat(i: number, card?: Container) {
    sfx.clap();
    sfx.bell(4 + i * 2, 0.22);
    this.beads[i]?.light(true);
    if (card) {
      card.scale.set(1.07);
      void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    }
  }

  /** The pet claps a word, one beat at a time, saying nothing so the claps can be heard. */
  private async demo(word: Word) {
    for (const b of this.beads) b.light(false);
    this.claps = 0;
    for (let i = 0; i < syllables(word); i++) {
      this.beat(i, this.cards[0]?.node);
      await this.ctx.tw.wait(0.6);
    }
    await this.ctx.tw.wait(0.4);
    for (const b of this.beads) b.light(false);
    this.claps = 0;
  }

  /** Just the claps, for 'match': beads show how many. */
  private async playClaps(n: number) {
    this.busy = true;
    for (const b of this.beads) b.light(false);
    for (let i = 0; i < n; i++) {
      this.beat(i);
      await this.ctx.tw.wait(0.6);
    }
    this.busy = false;
  }

  private async again() {
    if (this.busy || this.finished) return;
    this.idle = 0;
    if (this.plan.mode === 'compare') return this.comparePrompt();
    if (this.plan.mode === 'match') return this.playClaps(this.q.target!);
    this.busy = true;
    this.claps = 0;
    if (this.guided) for (const b of this.beads) b.light(false);
    const word = this.word;
    await this.ctx.say('clap.word', { word: word.word });
    if (!this.beads.length) {
      this.makeBeads(syllables(word));
      this.layout();
    }
    await this.demo(word);
    if (!this.guided) for (const b of this.beads.splice(0)) b.destroy();
    this.busy = false;
  }

  // --- clap along, and clap it yourself ---

  private clap() {
    if (this.busy || this.finished) return;
    const mode = this.plan.mode;
    if (mode !== 'along' && mode !== 'solo') return;
    // Her first clap before the word was named: name it now, and the clap counts.
    this.askNow(true);
    this.idle = 0;
    this.lastClap = this.clock;
    sfx.clap();
    this.pad.scale.set(0.9);
    void this.ctx.tw.to(this.pad.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    const card = this.cards[0].node;
    const step = this.lesson.step;
    if (step) {
      step.idle = 0;
      this.glowing = null;
      const n = syllables(step.word);
      if (this.claps >= n) return;
      this.beat(this.claps, card);
      this.claps++;
      if (this.claps === n) step.done();
      return;
    }
    if (this.guided) {
      const n = syllables(this.word);
      if (this.claps >= n) return;
      this.beat(this.claps, card);
      this.claps++;
      if (this.claps === n) void this.wordDone();
    } else {
      this.claps++;
      card.scale.set(1.04);
      void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.2 });
    }
  }

  /** She stopped clapping: count her claps. A wrong count brings the pet's demonstration and another go. */
  private async judge() {
    this.busy = true;
    const word = this.word;
    const n = syllables(word);
    const got = this.claps;
    this.claps = 0;
    if (got === n) {
      this.makeBeads(n);
      this.layout();
      this.beads.forEach((b) => b.light(true));
      return this.wordDone();
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    await this.ctx.say('clap.try');
    this.makeBeads(n);
    this.layout();
    await this.demo(word);
    if (this.wrongs >= 2) {
      // Second try wrong: the beats stay on show and each clap lights one, so the word can be finished.
      this.hints++;
      this.guided = true;
      this.glowing = this.pad;
    } else for (const b of this.beads.splice(0)) b.destroy();
    this.busy = false;
  }

  private async wordDone() {
    this.busy = true;
    this.glowing = null;
    const word = this.word;
    const card = this.cards[0].node;
    sfx.sparkle();
    this.ctx.particles.burst(card.x, card.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, 0xffffff, swatch.pink.fill],
      count: 14,
      speed: [160, 320],
      gravity: 0,
      life: [0.5, 0.9],
    });
    void this.ctx.tw
      .to(card.scale, { x: 1.1, y: 1.1 }, { duration: 0.2 })
      .then(() => this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.25 }));
    this.caption.text = word.parts.join(' · ');
    const said = this.ctx.say('clap.count', { word: word.word, count: clapsWord(syllables(word)) });
    // The count starts and the next word comes after 0.5 s, its ask waiting for the count (U7 R4); the last is heard out.
    if (this.index + 1 < this.questions.length) {
      await this.ctx.tw.wait(0.5);
      return void this.next(false, said);
    }
    await said;
    await this.ctx.tw.wait(0.5);
    void this.next();
  }

  // --- sort pictures by claps ---

  private buildSort(q: Question) {
    for (const word of q.words) {
      const card = this.makeCard(word, CARD_SIZE[this.plan.mode]);
      this.board.addChild(card.node);
      this.cards.push(card);
    }
    const max = this.plan.max;
    const width = binWidth(max);
    const dotGap = max === 4 ? 38 : 50;
    for (let n = 1; n <= max; n++) {
      const node = new Container();
      const face = new Graphics()
        .roundRect(-width / 2, -BIN_HEIGHT / 2, width, BIN_HEIGHT, 28)
        .fill({ color: 0xffffff, alpha: 0.9 })
        .stroke({ width: 6, color: swatch.purple.line });
      node.addChild(face);
      for (let i = 0; i < n; i++) {
        const dot = new Bead(BEAT_COLORS[i % BEAT_COLORS.length], 17);
        dot.light(true);
        dot.position.set((i - (n - 1) / 2) * dotGap, 38);
        node.addChild(dot);
      }
      const hands = handsArt(46);
      hands.position.set(0, -22);
      hands.eventMode = 'none';
      node.addChild(hands);
      this.board.addChild(node);
      this.bins.push({ count: n, node, face, filled: 0 });
    }
    this.layout();
    for (const card of this.cards) {
      card.drag = draggable(card.node, this.ctx.tw, {
        onPick: () => {
          sfx.tick();
          this.glowing = null;
        },
        onDrop: (x, y) => this.drop(card, x, y),
      });
      card.drag.home = { x: card.node.x, y: card.node.y };
    }
  }

  private drop(card: Card, x: number, y: number): boolean {
    if (this.lesson.on) return this.lessonDrop(card, x, y);
    if (this.busy || this.finished || card.drag?.tapped) return false;
    // Dropping in empty space is just a try with no penalty.
    const near = this.nearBin(x, y);
    if (!near) return false;
    const n = syllables(card.word);
    if (near.count !== n) {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      // School names the strategy the lesson taught; younger bands hear the count.
      const why = lessonStyle(this.ctx.band) === 'explain' ? 'claplesson.whySort' : 'clap.sort.wrong';
      void this.ctx.say(why, { word: card.word.word, count: clapsWord(n) });
      void this.clapOut(n);
      if (this.wrongs >= 2) {
        this.hints++;
        this.glowing = this.bins.find((b) => b.count === n)!.face;
      }
      return false;
    }
    this.wrongs = 0;
    this.glowing = null;
    this.settle(card, near, x, y);
    void this.clapOut(n);
    if (this.cards.every((c) => c.drag && !c.drag.enabled)) void this.sorted();
    return true;
  }

  /** The nearest bin to a drop at (x, y), if the drop is anywhere near one. */
  private nearBin(x: number, y: number): Bin | undefined {
    const near = this.bins
      .map((b) => ({ b, d: Math.hypot(b.node.x - x, b.node.y - y) }))
      .sort((a, b) => a.d - b.d)[0];
    return near && near.d <= 190 ? near.b : undefined;
  }

  /** A picture dropped at (x, y) shrinks into its bin's next slot. */
  private settle(card: Card, bin: Bin, x: number, y: number) {
    card.drag!.enabled = false;
    bin.node.addChild(card.node);
    card.node.position.set(x - bin.node.x, y - bin.node.y);
    void this.ctx.tw.to(card.node, sortedSlot(bin.filled++), { duration: 0.35, ease: ease.outBack });
    void this.ctx.tw.to(card.node.scale, { x: 0.38, y: 0.38 }, { duration: 0.35 });
  }

  /** The pet's claps for a word, quickly and without words. */
  private async clapOut(n: number) {
    for (let i = 0; i < n; i++) {
      sfx.clap();
      sfx.bell(4 + i * 2, 0.2);
      await this.ctx.tw.wait(0.32);
    }
  }

  private async sorted() {
    this.busy = true;
    await this.ctx.tw.wait(0.9);
    void this.next();
  }

  // --- hear the claps, find the picture ---

  private buildMatch(q: Question) {
    for (const word of q.words) {
      const card = this.makeCard(word, CARD_SIZE[this.plan.mode]);
      onTap(card.node, () => void this.pick(card), { cooldown: 350 });
      this.board.addChild(card.node);
      this.cards.push(card);
    }
    if (this.plan.mode === 'match') this.makeBeads(q.target!);
  }

  /** Say and clap both whole words, then repeat the requested comparison. Replay costs no hint. */
  private async comparePrompt() {
    this.busy = true;
    for (const card of this.cards) {
      card.node.scale.set(1.07);
      await this.ctx.say('clap.count', { word: card.word.word, count: clapsWord(syllables(card.word)) });
      await this.clapOut(syllables(card.word));
      await this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.2 });
    }
    await this.ctx.instruct(this.q.comparison === 'more' ? 'clap.more' : 'clap.fewer');
    this.busy = false;
  }

  private async pick(card: Card) {
    if (this.busy || this.finished) return;
    // A tap before she has heard the claps or the comparison is not a mistake: the ask is said now.
    if (this.askNow()) return;
    const n = syllables(card.word);
    const q = this.q;
    if (n !== q.target) {
      this.misses++;
      this.wrongs++;
      this.busy = true;
      sfx.boing();
      if (this.plan.mode === 'compare') {
        await this.ctx.say('clap.compare.wrong', { word: card.word.word, count: clapsWord(n) });
        await this.comparePrompt();
      } else {
        await this.ctx.say('clap.match.wrong', { word: card.word.word, count: clapsWord(n) });
        await this.clapOut(n);
        await this.playClaps(q.target!);
      }
      if (this.wrongs >= 2) {
        this.hints++;
        this.glowing = this.cards.find((c) => c.word === answerOf(q))!.node;
      }
      this.busy = false;
      return;
    }
    this.busy = true;
    this.glowing = null;
    sfx.sparkle();
    this.ctx.particles.burst(card.node.x, card.node.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, 0xffffff],
      count: 12,
      speed: [160, 300],
      gravity: 0,
      life: [0.5, 0.9],
    });
    void this.ctx.tw.to(card.node.scale, { x: 1.12, y: 1.12 }, { duration: 0.2 });
    const said = this.ctx.say('clap.count', { word: card.word.word, count: clapsWord(n) });
    if (this.index + 1 < this.questions.length) {
      await this.ctx.tw.wait(0.5);
      return void this.next(false, said);
    }
    await said;
    await this.ctx.tw.wait(0.5);
    void this.next();
  }

  // --- the beat train: fewest claps to most ---

  private buildTrain(q: Question) {
    this.departing = false;
    const train = new Container();
    train.eventMode = 'passive';
    this.train = train;
    this.board.addChild(train);
    const engine = engineArt();
    engine.position.set(ENGINE_X, 0);
    train.addChild(engine);
    for (let i = 0; i < q.words.length; i++) {
      const node = carArt(CAR_COLORS[i % CAR_COLORS.length], i > 0);
      node.position.set(i * CAR_GAP, 0);
      train.addChild(node);
      this.cars.push({ node });
    }
    for (const word of q.words) {
      const card = this.makeCard(word, CARD_SIZE[this.plan.mode]);
      this.board.addChild(card.node);
      this.cards.push(card);
    }
    this.layout();
    for (const card of this.cards) {
      card.drag = draggable(card.node, this.ctx.tw, {
        onPick: () => {
          sfx.tick();
          this.glowing = null;
        },
        onDrop: (x, y) => this.load(card, x, y),
      });
      card.drag.home = { x: card.node.x, y: card.node.y };
    }
  }

  /** A picture dropped near a car. An empty car in its place in the line takes it; a wrong car sends it back with its claps. */
  private load(card: Card, x: number, y: number): boolean {
    if (this.busy || this.finished || !this.train) return false;
    const t = this.train;
    const near = this.cars
      .map((c, i) => ({ i, d: Math.hypot(t.x + c.node.x - x, t.y + c.node.y + CAR_Y / 2 - y) }))
      .sort((a, b) => a.d - b.d)[0];
    // Empty space, or a car that already has a passenger: just a try, with no penalty.
    if (!near || near.d > 150 || this.cars[near.i].word) return false;
    const words = this.q.words;
    const n = syllables(card.word);
    if (
      !fitsCar(
        words,
        this.cars.map((c) => c.word),
        card.word,
        near.i,
      )
    ) {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      void this.ctx.say('clap.train.wrong', { word: card.word.word, count: clapsWord(n) });
      void this.clapOut(n);
      if (this.wrongs >= 2) {
        this.hints++;
        const next = nextForTrain(
          words,
          this.cars.map((c) => c.word),
          this.cards.map((c) => ({ card: c, word: c.word, loaded: !c.drag?.enabled })),
        );
        this.glowing = next?.card.card.node ?? null;
      }
      return false;
    }
    this.wrongs = 0;
    this.glowing = null;
    card.drag!.enabled = false;
    const car = this.cars[near.i];
    car.word = card.word;
    // The picture rides in the car from now on, so it leaves with the train.
    t.addChild(card.node);
    card.node.position.set(x - t.x, y - t.y);
    void this.ctx.tw.to(
      card.node,
      { x: car.node.x, y: car.node.y + CAR_Y },
      { duration: 0.3, ease: ease.outBack },
    );
    void this.ctx.tw.to(card.node.scale, { x: 0.72, y: 0.72 }, { duration: 0.3 });
    for (let i = 0; i < n; i++) {
      const dot = new Bead(BEAT_COLORS[i % BEAT_COLORS.length], 13);
      dot.light(true);
      dot.position.set((i - (n - 1) / 2) * 32, 8);
      car.node.addChild(dot);
    }
    void this.clapOut(n);
    if (this.cars.every((c) => c.word)) void this.depart();
    return true;
  }

  /** The full train claps its cars in order, fewest to most, and chugs away. */
  private async depart() {
    this.busy = true;
    this.departing = true;
    await this.ctx.tw.wait(0.6);
    for (const car of this.cars) {
      car.node.scale.set(1.08);
      void this.ctx.tw.to(car.node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
      await this.clapOut(syllables(car.word!));
      await this.ctx.tw.wait(0.25);
    }
    sfx.sparkle();
    await this.ctx.say('clap.train.go');
    if (this.train) {
      sfx.whoosh();
      await this.ctx.tw.to(this.train, { x: this.view.w + 200 }, { duration: 1.1, ease: ease.inQuad });
    }
    void this.next();
  }

  // --- the pet's lessons (levels 2 and 5) ---

  /** The lesson opens the round's first word or sort, and the next one after "Show me how". */
  private lessonDue(): boolean {
    if (!lessonWords(this.ctx.level) || lessonStyle(this.ctx.band) === 'none') return false;
    return this.lesson.queued || (this.index === 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once if the board is waiting for her (the word or sort in play starts again after
   * the lesson), otherwise before the next one. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !lessonWords(this.ctx.level)) return;
    this.lesson.queued = true;
    if (this.busy) return;
    this.index--;
    void this.next();
  }

  /**
   * Level 2 reaches preschool and pre-K, so it is `guided`: watch the pet clap a word, then clap one with it. Level 5 is
   * school's first level, so it is `explain`: the pet says why clapping the parts finds the bin, then claps a word and she
   * sorts it (a test keeps each level's bands to its one style). Nothing in a lesson is a miss or a hint.
   */
  private async teach() {
    const words = lessonWords(this.ctx.level)!;
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    this.busy = true;
    await this.ctx.teach?.(true);
    if (this.plan.mode === 'sort') await this.teachSorting(words);
    else await this.teachClapping(words);
    this.clear();
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** Guided: the pet claps butterfly (three beads light), then she claps apple with it, a bead lighting at each clap. */
  private async teachClapping(words: { watch: Word; together: Word }) {
    await this.ctx.say('claplesson.watch');
    await this.lessonCard(words.watch);
    await this.ctx.say('clap.word', { word: words.watch.word });
    await this.demo(words.watch);
    await this.showBeats(words.watch, 'claplesson.count');
    this.clear();

    await this.ctx.say('claplesson.together');
    await this.lessonCard(words.together);
    await this.ctx.say('clap.word', { word: words.together.word });
    this.guided = true;
    void this.ctx.instruct('claplesson.tap');
    await this.herStep(words.together);
    this.cheer();
    await this.showBeats(words.together, 'claplesson.yes');
  }

  /**
   * Explain: the pet's trick (say it slowly, one clap for each part), watermelon clapped and carried to the four-dot bin;
   * then the pet claps ladybug and she carries it to its bin (a wrong bin only glows the right one).
   */
  private async teachSorting(words: { watch: Word; together: Word }) {
    await this.ctx.say('claplesson.think');
    const watch = await this.lessonCard(words.watch);
    await this.ctx.say('clap.word', { word: words.watch.word });
    await this.demo(words.watch);
    const n = syllables(words.watch);
    const bin = this.bins.find((b) => b.count === n)!;
    await this.showBeats(words.watch, 'claplesson.bin', { dots: dotsWord(n) });
    await this.ctx.tw.to(
      watch.node,
      { x: bin.node.x, y: bin.node.y },
      { duration: 0.6, ease: ease.inOutSine },
    );
    this.settle(watch, bin, watch.node.x, watch.node.y);
    void this.clapOut(n);
    await this.ctx.say('claplesson.why');
    this.clear();

    await this.ctx.say('claplesson.start');
    const yours = await this.lessonCard(words.together);
    await this.ctx.say('clap.word', { word: words.together.word });
    await this.demo(words.together);
    this.beads.forEach((b) => b.light(true));
    this.caption.text = words.together.parts.join(' · ');
    yours.node.eventMode = 'static';
    void this.ctx.instruct('claplesson.yours', {
      word: words.together.word,
      count: clapsWord(syllables(words.together)),
    });
    await this.herStep(words.together);
    this.cheer();
    const m = syllables(words.together);
    await this.ctx.say('claplesson.binYes', { count: clapsWord(m), dots: dotsWord(m) });
    this.clear();
    await this.ctx.say('claplesson.sortAll');
  }

  /** One lesson picture, with its beads (and at level 5 the four bins); she cannot move it until her step. */
  private async lessonCard(word: Word): Promise<Card> {
    let card: Card;
    if (this.plan.mode === 'sort') {
      this.buildSort({ words: [word] });
      card = this.cards[0];
      card.node.eventMode = 'none';
    } else {
      card = this.makeCard(word, CARD_SIZE[this.plan.mode]);
      this.board.addChild(card.node);
      this.cards.push(card);
    }
    this.makeBeads(syllables(word));
    this.layout();
    card.node.scale.set(0);
    await this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    return card;
  }

  /** Every bead lit and the word's parts under it while the pet says the count. */
  private async showBeats(
    word: Word,
    line: 'claplesson.count' | 'claplesson.yes' | 'claplesson.bin',
    vars = {},
  ) {
    this.beads.forEach((b) => b.light(true));
    this.caption.text = word.parts.join(' · ');
    await this.ctx.say(line, { word: word.word, count: clapsWord(syllables(word)), ...vars });
  }

  /** Her step: clap the word with the pet, or carry its picture to the bin. Resolves when it is done; nothing is counted. */
  private async herStep(word: Word) {
    this.claps = 0;
    await new Promise<void>((done) => {
      this.lesson.step = { word, idle: 0, done };
      this.busy = false;
    });
    this.lesson.step = null;
    this.busy = true;
    this.glowing = null;
  }

  private cheer() {
    sfx.sparkle();
    this.ctx.pet.cheer();
    const card = this.cards[0]?.node;
    if (card)
      this.ctx.particles.burst(card.x, card.y, {
        kind: 'star',
        colors: [swatch.yellow.fill, 0xffffff, swatch.pink.fill],
        count: 12,
        speed: [160, 300],
        gravity: 0,
        life: [0.5, 0.9],
      });
  }

  /** A quiet board in her step: the hands (or the right bin) glow and the pet asks again. Never a hint. */
  private nudgeLesson(dt: number) {
    const step = this.lesson.step;
    if (!step || this.busy) return;
    step.idle += dt;
    if (step.idle < LESSON_NUDGE) return;
    step.idle = 0;
    if (this.plan.mode === 'sort') {
      const n = syllables(step.word);
      this.glowing = this.bins.find((b) => b.count === n)?.face ?? null;
      void this.ctx.say('claplesson.binNudge', { dots: dotsWord(n) });
    } else {
      this.glowing = this.pad;
      void this.ctx.say('claplesson.nudge');
    }
  }

  /** Her drop in the sorting lesson: the right bin takes it; a wrong one boings and glows the right one, never a miss. */
  private lessonDrop(card: Card, x: number, y: number): boolean {
    const step = this.lesson.step;
    if (!step || this.busy || card.drag?.tapped) return false;
    const near = this.nearBin(x, y);
    if (!near) return false;
    step.idle = 0;
    const n = syllables(card.word);
    const right = this.bins.find((b) => b.count === n)!;
    if (near !== right) {
      sfx.boing();
      this.glowing = right.face;
      void this.ctx.say('claplesson.binNudge', { dots: dotsWord(n) });
      return false;
    }
    this.glowing = null;
    this.settle(card, right, x, y);
    void this.clapOut(n);
    step.done();
    return true;
  }

  // --- layout and the end ---

  private layout() {
    const l = clapLayout(this.view, this.plan.mode, this.cards.length, this.bins.length, this.beads.length);
    this.pad.position.copyFrom(l.pad);
    this.replay.position.copyFrom(l.replay);
    this.caption.position.copyFrom(l.caption);
    this.cards.forEach((card, i) => {
      if (card.drag?.enabled === false) return;
      const p = l.cards[i];
      if (!card.drag?.dragging) {
        // A rejected drop can still be floating back to the old home when the view changes.
        if (card.drag) this.ctx.tw.kill(card.node);
        card.node.position.copyFrom(p);
      }
      if (card.drag) card.drag.home = p;
    });
    this.bins.forEach((bin, i) => bin.node.position.copyFrom(l.bins[i]));
    this.beads.forEach((bead, i) => bead.position.copyFrom(l.beads[i]));
    // The sorting lesson's one picture shows its beads and parts just under it, clear of the bins.
    const one = this.cards[0];
    if (this.lesson.on && this.plan.mode === 'sort' && one && one.drag?.enabled !== false) {
      this.beads.forEach((bead, i) =>
        bead.position.set(one.node.x + (i - (this.beads.length - 1) / 2) * 76, one.node.y + 112),
      );
      this.caption.position.set(one.node.x, one.node.y + 172);
    }
    if (this.train && !this.departing) this.train.position.copyFrom(l.train);
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.clear();
    this.pad.visible = false;
    sfx.sparkle();
    this.ctx.pet.cheer();
    await this.ctx.say('clap.done');
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** A train car: an open wagon with wheels, in its colour. A picture rides on top. */
function carArt(color: ColorName, coupled: boolean): Container {
  const c = new Container();
  const s = swatch[color];
  const g = new Graphics();
  // The hitch to the car behind.
  if (coupled) g.rect(-CAR_GAP + 82, 4, 34, 10).fill(wood.line);
  g.roundRect(-84, -26, 168, 70, 16)
    .fill(s.fill)
    .stroke({ width: 6, color: s.line })
    .roundRect(-70, -16, 140, 46, 10)
    .fill({ color: 0xffffff, alpha: 0.55 });
  for (const x of [-50, 50]) g.circle(x, 52, 18).fill(ink).circle(x, 52, 7).fill(0xdddddd);
  c.addChild(g);
  return c;
}

/** The engine at the front (on the right), with a cab and a chimney. */
function engineArt(): Container {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-70, -90, 70, 134, 14)
    .fill(swatch.red.fill)
    .stroke({ width: 6, color: swatch.red.line })
    .roundRect(-58, -76, 46, 40, 8)
    .fill(swatch.blue.light)
    .roundRect(-6, -30, 100, 74, 18)
    .fill(swatch.red.fill)
    .stroke({ width: 6, color: swatch.red.line })
    .rect(50, -78, 26, 50)
    .fill(ink)
    .circle(94, 20, 10)
    .fill(swatch.yellow.fill);
  for (const x of [-34, 30, 70])
    g.circle(x, 52, x < 0 ? 22 : 16)
      .fill(ink)
      .circle(x, 52, 7)
      .fill(0xdddddd);
  c.addChild(g);
  return c;
}

function clapIcon(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-90, -150, 180, 150, 20)
      .fill(0xffffff)
      .stroke({ width: 7, color: swatch.purple.line }),
  );
  const hands = handsArt(120);
  hands.position.set(0, -92);
  c.addChild(hands);
  for (let i = 0; i < 3; i++) {
    const dot = new Bead(BEAT_COLORS[i], 12);
    dot.light(true);
    dot.position.set((i - 1) * 34, -22);
    c.addChild(dot);
  }
  return c;
}

/** A word's picture with a ball for each of its claps. */
function sticker(seed: number): Container {
  const word = new Rng(seed).pick(WORDS);
  const c = new Container();
  const art = fitTo(wordPicture(word.word), 110);
  art.y = -14;
  c.addChild(art);
  for (let i = 0; i < syllables(word); i++) {
    const dot = new Bead(BEAT_COLORS[i % BEAT_COLORS.length], 11);
    dot.light(true);
    dot.position.set((i - (syllables(word) - 1) / 2) * 30, 62);
    c.addChild(dot);
  }
  return c;
}

export const clapSyllables: GameModule = {
  id: 'clap-syllables',
  name: 'Clap the Syllables',
  titleLine: 'game.clap-syllables',
  region: 'story-grove',
  challenge: 'words',
  upright: true,
  skills: ['syllables', 'phonological-awareness', 'rhythm', 'counting'],
  bands: ['preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [9],
  describeLevel: (level) => planFor(level).name,
  touchDemo: true,
  // Level 2 (clapping a word by herself, where pre-K starts) and level 5 (long words, where school starts).
  lessons: LESSONS,
  music: silenced(STYLES.paint),
  coplayHint:
    'Clap along with {name} and say the word slowly: "but-ter-fly", one clap for each beat. Try the names of people in the family.',
  offScreen: 'Clap the beats in names, foods and animals at home: "ba-na-na" is three claps, "dog" is one.',
  hubIcon: () => new WigglyIcon(clapIcon()),
  sticker,
  create: (ctx) => new ClapSyllables(ctx),
};
