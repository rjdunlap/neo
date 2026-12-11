import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { bridgeLayout, type Box } from './layout';
import {
  KINDS,
  NAMES,
  PLANKS,
  QUESTIONS,
  QUESTION_IDS,
  TWO_KINDS,
  answerKey,
  boardFor,
  boardKey,
  check,
  code,
  countsAsMiss,
  cycle,
  hintFor,
  hintLine,
  kindWord,
  missLine,
  questionHintFor,
  reply,
  roundPools,
  splits,
  sentenceLine,
  suppositionWords,
  title,
  words,
  type Asked,
  type Board,
  type Domain,
  type Kind,
  type Name,
  type Plank,
  type PoolId,
  type QuestionId,
  type Step,
} from './logic';
import { lantern, bridgePoint, drawScene } from './common';

/** The sentence, miss and hint ids are computed in `voice.ts`; `voice.test.ts` checks each one the pools produce has a line. */
const line = (id: string) => id as LineId;

const RULE = 'A Topsy islander says the opposite of what is so.';
const PLANK_RULE = 'Which plank is sound? Read what the islanders say.';
const EITHER_RULE = 'One speaks straight, one is Topsy, and one goes either way.';
const QUESTION_RULE = 'Two ways fit what they say. Tap a question and an islander, then tap Ask.';
const said = (answer: boolean) => (answer ? 'Yes' : 'No');
const oneLine = (q: QuestionId) => QUESTIONS[q].label.replace('\n', ' ');
/** The plate's lantern: upright for Straight, upside down for Topsy, on its side for Either. */
const tilt = (mark: Kind) => (mark === 'either' ? 'side' : mark === 'topsy');
const plankWord = (plank: Plank) => plank[0].toUpperCase() + plank.slice(1);

/** The board each pool showed last, so the next round never repeats it. */
const lastBoard: Partial<Record<PoolId, string>> = {};

function button(root: Container, run: () => void) {
  const node = new Container();
  const panel = new Graphics();
  const text = label('', 30);
  panel.eventMode = text.eventMode = 'none';
  node.addChild(panel, text);
  onTap(node, run);
  root.addChild(node);
  return { node, panel, text };
}

type Button = ReturnType<typeof button>;

function place({ node }: Button, { x, y, w, h }: Box) {
  node.position.set(x, y);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
}

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly scene = new Graphics();
  private readonly status = label(RULE, 26);
  private readonly bubbles: Button[];
  private readonly planks: Button[];
  /** Level 6's question buttons, in the planks' places. */
  private readonly questions: Button[];
  private readonly seats: (Button & { word: Text })[];
  private readonly critters: Record<Name, Critter>;
  private readonly helpButton = button(this.root, () => this.askForHint());
  private readonly crossButton = button(this.root, () => this.cross());
  private readonly boards: Board[];
  private readonly rejected = new Set<string>();
  private readonly counts = newTally();
  private at = 0;
  private marks: Domain[];
  private plank: Plank | null = null;
  private plankMissing = false;
  private hint: Step | null = null;
  private hintedAt: string | null = null;
  private wrong: number | null = null;
  /** Level 6: the question and islander chosen, the one asked and its answer, and Help's suggestion before asking. */
  private question: QuestionId | null = null;
  private asker: number | null = null;
  private asked: Asked | null = null;
  private askHint: { q: QuestionId; seat: number } | null = null;
  private wrongAnswer = false;
  private blank: number | null = null;
  private reading: number | null = null;
  private lit = 0;
  private busy = false;
  private crossing: { critter: Critter; t: number } | null = null;
  /** Bumped by every touch, so a read-aloud in progress stops speaking over the player. */
  private turn = 0;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.boards = roundPools(ctx.level).map((id) => {
      const board = boardFor(id, ctx.rng, lastBoard[id]);
      lastBoard[id] = boardKey(board.seats, board.pattern);
      return board;
    });
    const count = this.boards[0].seats.length;
    this.marks = Array<Domain>(count).fill(null);
    this.planks = this.withPlanks ? PLANKS.map((plank) => button(this.root, () => this.choose(plank))) : [];
    this.questions = this.board.other
      ? QUESTION_IDS.map((q) => {
          const b = button(this.root, () => this.pickQuestion(q));
          b.text.style.wordWrap = true;
          b.text.style.align = 'center';
          return b;
        })
      : [];
    this.status.text = this.rule;
    this.backdrop.eventMode = this.scene.eventMode = this.status.eventMode = 'none';
    this.status.style.wordWrap = true;
    this.root.addChildAt(this.backdrop, 0);
    this.root.addChildAt(this.scene, 1);
    this.root.addChild(this.status);
    this.bubbles = [...Array(count).keys()].map((seat) => {
      const b = button(this.root, () => this.hear(seat));
      b.text.style.wordWrap = true;
      return b;
    });
    this.seats = [...Array(count).keys()].map((seat) => {
      const b = button(this.root, () => this.mark(seat));
      const word = label('', 24);
      word.eventMode = 'none';
      b.node.addChild(word);
      return { ...b, word };
    });
    this.critters = Object.fromEntries(
      NAMES.map((name) => {
        const critter = ctx.track(new Critter(CRITTERS[name]));
        critter.eventMode = 'none';
        this.root.addChild(critter);
        return [name, critter];
      }),
    ) as Record<Name, Critter>;
    this.helpButton.text.text = 'Help';
    this.crossButton.text.text = 'Cross';
    ctx.stage.addChild(this.root);
    this.render();
  }

  private get board() {
    return this.boards[this.at];
  }

  private get withPlanks() {
    return this.board.solution.plank !== null;
  }

  private get rule() {
    if (this.asked)
      return `${title(this.board.seats[this.asked.seat])} answered “${said(this.asked.answer)}.” Now mark who is who.`;
    if (this.board.other) return QUESTION_RULE;
    return this.withPlanks ? PLANK_RULE : this.board.oneEach ? EITHER_RULE : RULE;
  }

  /** Level 6 before its question is asked: the islanders are chosen to ask, not marked. */
  private get asking() {
    return !!this.board.other && !this.asked;
  }

  private get layout() {
    // Level 6's three question buttons take the planks' row.
    return bridgeLayout(this.view, this.board.seats.length, this.withPlanks || !!this.board.other);
  }

  start() {
    void this.open(this.ctx.level === 1);
  }

  /** The festival rule (level 1), the instruction, then each sentence in seat order. Any touch stops the reading. */
  private async open(rule: boolean) {
    const turn = this.turn;
    if (rule) await this.ctx.say('bridge.topsy');
    if (!this.ctx.alive || turn !== this.turn) return;
    await this.ctx.instruct(
      this.board.other
        ? 'bridgeask.start'
        : this.withPlanks
          ? 'bridge.start.planks'
          : this.board.oneEach
            ? 'bridge.start.either'
            : 'bridge.start',
    );
    await this.readAll(turn);
  }

  private async readAll(turn: number) {
    for (let seat = 0; seat < this.board.seats.length; seat++) {
      if (!this.ctx.alive || turn !== this.turn) return;
      this.reading = seat;
      this.render();
      await this.ctx.say(line(sentenceLine(this.board, seat)));
    }
    if (!this.ctx.alive || turn !== this.turn) return;
    this.reading = null;
    this.render();
  }

  private touched() {
    this.turn++;
    this.reading = null;
    this.blank = null;
    this.plankMissing = false;
  }

  /** Tapping a bubble repeats its sentence, free. */
  private hear(seat: number) {
    if (this.busy) return;
    this.touched();
    const turn = this.turn;
    this.reading = seat;
    this.render();
    void this.ctx.say(line(sentenceLine(this.board, seat))).then(() => {
      if (!this.ctx.alive || turn !== this.turn) return;
      this.reading = null;
      this.render();
    });
  }

  /** Tapping an islander cycles blank, Straight, Topsy (and Either at level 5). Always free; nothing is refused. */
  private mark(seat: number) {
    if (this.busy) return;
    if (this.asking) {
      this.pickAsker(seat);
      return;
    }
    this.touched();
    this.marks = this.marks.map((m, i) =>
      i === seat ? cycle(m, this.board.oneEach ? KINDS : TWO_KINDS) : m,
    );
    this.clearFeedback();
    this.critters[this.board.seats[seat]].poke();
    const pitch = { straight: 7, topsy: 5, either: 6 } as const;
    sfx.pop(this.marks[seat] === null ? 3 : pitch[this.marks[seat]!]);
    this.render();
  }

  private choose(plank: Plank) {
    if (this.busy) return;
    this.touched();
    this.plank = this.plank === plank ? null : plank;
    this.clearFeedback();
    sfx.pop(this.plank ? 7 : 3);
    this.render();
  }

  /** Level 6: choose a question (again to clear it). Once one is asked, the buttons only show it. */
  private pickQuestion(q: QuestionId) {
    if (this.busy || this.asked) return;
    this.touched();
    this.question = this.question === q ? null : q;
    this.clearFeedback();
    sfx.pop(this.question ? 7 : 3);
    this.render();
  }

  private pickAsker(seat: number) {
    this.touched();
    this.asker = this.asker === seat ? null : seat;
    this.clearFeedback();
    this.critters[this.board.seats[seat]].poke();
    sfx.pop(this.asker === null ? 3 : 7);
    this.render();
  }

  /**
   * Level 6's Ask. A question that gets the same answer both ways is not spent: one miss per distinct question and
   * islander, with the answer they would give either way. One that splits the ways is answered, pinned, and marking starts.
   */
  private ask() {
    this.touched();
    const { seats } = this.board;
    if (this.question === null || this.asker === null) {
      const which = this.question === null ? 'question' : 'asker';
      this.status.text = which === 'question' ? 'Choose a question first.' : 'Choose who to ask first.';
      this.render();
      void this.ctx.say(which === 'question' ? 'bridgeask.blank.question' : 'bridgeask.blank.asker');
      return;
    }
    const q = this.question;
    const seat = this.asker;
    const answer = reply(q, seat, this.board.solution.kinds);
    if (!splits(this.board, q, seat)) {
      const key = `${this.at}:q:${q}:${seat}`;
      const first = !this.rejected.has(key);
      this.rejected.add(key);
      const due = first && missEvery(this.counts);
      if (first) sfx.boing();
      this.askHint = null;
      this.hint = null;
      this.status.text = `Both ways still fit. ${title(seats[seat])} would say “${said(answer)}” either way.`;
      this.render();
      const turn = this.turn;
      void this.ctx.say(line(`bridgeask.qmiss.${seats[seat]}.${answer ? 'yes' : 'no'}`)).then(() => {
        if (due && this.ctx.alive && turn === this.turn) this.showAskHint(true);
      });
      return;
    }
    this.asked = { q, seat, answer };
    this.question = q;
    this.asker = null;
    this.askHint = null;
    this.hint = null;
    this.wrong = null;
    sfx.marimba(4);
    this.critters[seats[seat]].poke();
    this.status.text = this.rule;
    this.render();
    void this.ctx.say(line(`bridgeask.reply.${answer ? 'yes' : 'no'}`));
  }

  /** Help before asking: a question and islander whose answer splits the two ways, counted once per board. */
  private showAskHint(speak: boolean) {
    const next = questionHintFor(this.board);
    if (!next) return;
    const key = `${this.at}:ask`;
    if (this.hintedAt !== key) {
      hinted(this.counts);
      this.hintedAt = key;
    }
    this.askHint = next;
    const name = this.board.seats[next.seat];
    this.status.text = `Ask ${title(name)}: “${QUESTIONS[next.q].words}”`;
    this.render();
    if (speak) void this.ctx.say(line(`bridgeask.qhint.${name}.${next.q}`));
  }

  private clearFeedback() {
    this.hint = null;
    this.askHint = null;
    this.wrong = null;
    this.wrongAnswer = false;
    this.status.text = this.rule;
  }

  /** Shows the next hint, counting it once until the marks change. Null when every mark is already right. */
  private showHint(): Step | null {
    this.hint = hintFor(this.board, this.marks, this.plank, this.asked);
    if (!this.hint) return null;
    const key = answerKey(this.at, this.marks, this.plank);
    if (this.hintedAt !== key) {
      hinted(this.counts);
      this.hintedAt = key;
    }
    const { seats } = this.board;
    const step = this.hint;
    const speaker = title(seats[step.speaker]);
    if (step.asked && this.asked && 'seat' in step)
      this.status.text = `${speaker} answered “${said(this.asked.answer)}.” That settles ${title(seats[step.seat])}: ${kindWord(step.kind)}.`;
    else if (step.suppose) this.status.text = suppositionWords(this.board, step);
    else if ('plank' in step) this.status.text = `${speaker}’s words leave the ${step.plank} plank.`;
    else this.status.text = `${speaker}’s words settle ${title(seats[step.seat])}: ${kindWord(step.kind)}.`;
    this.render();
    return this.hint;
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.busy) return;
    this.touched();
    this.wrong = null;
    this.wrongAnswer = false;
    if (this.asking) {
      this.showAskHint(true);
      return;
    }
    const hint = this.showHint();
    if (hint) void this.ctx.say(line(hintLine(this.board, hint, this.asked)));
    else {
      this.status.text = 'Every sentence fits. Tap Cross.';
      this.render();
      void this.ctx.say('bridge.hint.done');
    }
  }

  private cross() {
    if (this.busy) return;
    if (this.asking) {
      this.ask();
      return;
    }
    this.touched();
    const verdict = check(this.board, this.marks, this.plank, this.asked);
    if (verdict.kind === 'cross') {
      void this.walk();
      return;
    }
    const { seats } = this.board;
    if (verdict.kind === 'blank') {
      this.blank = verdict.seat;
      this.status.text = `Mark ${title(seats[verdict.seat])} first.`;
      this.render();
      void this.ctx.say(line(`bridge.blank.${seats[verdict.seat]}`));
      return;
    }
    if (verdict.kind === 'choose-plank') {
      this.plankMissing = true;
      this.status.text = 'Choose a plank first.';
      this.render();
      void this.ctx.say('bridge.blank.plank');
      return;
    }
    // One miss per distinct wrong complete answer; the same marks again replay the explanation, free.
    const first = countsAsMiss(this.rejected, this.at, this.marks, this.plank);
    const due = first && missEvery(this.counts);
    if (first) sfx.boing();
    const turn = this.turn;
    const helpIfDue = () => {
      if (!due || !this.ctx.alive || turn !== this.turn) return;
      const hint = this.showHint();
      if (hint) void this.ctx.say(line(hintLine(this.board, hint, this.asked)));
    };
    if (verdict.kind === 'need-one-each') {
      // Level 5: two islanders share a kind. Every sentence could fit then, so the rule itself is the reason.
      this.wrong = null;
      this.hint = null;
      this.status.text = EITHER_RULE;
      this.render();
      void this.ctx.say('bridge.miss.one-each').then(helpIfDue);
      return;
    }
    const speaker = verdict.speaker;
    const marked = this.marks[speaker] as Kind;
    if (verdict.kind === 'wrong-answer' && this.asked) {
      // Every sentence fits these marks (the other way), but the answer does not.
      const { answer } = this.asked;
      const name = title(seats[speaker]);
      this.wrong = null;
      this.wrongAnswer = true;
      this.hint = null;
      this.status.text = `${name} is marked ${kindWord(marked)} and answered “${said(answer)}.” With these marks, ${name} would say “${said(!answer)}.”`;
      this.critters[seats[speaker]].setMood('surprised', 1.2);
      this.render();
      void this.ctx
        .say(line(`bridgeask.amiss.${seats[speaker]}.${marked}.${answer ? 'yes' : 'no'}`))
        .then(helpIfDue);
      return;
    }
    this.wrong = speaker;
    this.hint = null;
    this.status.text = `${title(seats[speaker])} is marked ${kindWord(marked)}, so these words ${marked === 'straight' ? 'should be so. They are not' : 'should not be so. They are'}.`;
    this.critters[seats[speaker]].setMood('surprised', 1.2);
    this.render();
    void this.ctx.say(line(missLine(this.board, speaker, marked))).then(helpIfDue);
  }

  /** An accepted answer: the islanders cross in seat order, a lantern lighting as each steps off. */
  private async walk() {
    const { ctx } = this;
    this.busy = true;
    this.hint = null;
    this.wrong = null;
    this.status.text = 'Every sentence fits.';
    this.render();
    for (const [seat, name] of this.board.seats.entries()) {
      const critter = this.critters[name];
      const near = bridgePoint(this.layout.scene, 0, this.plank);
      await ctx.tw.to(critter, { x: near.x, y: near.y }, { duration: 0.3 });
      if (!ctx.alive) return;
      const crossing = { critter, t: 0 };
      this.crossing = crossing;
      sfx.marimba(2 + seat * 2);
      await ctx.tw.to(crossing, { t: 1 }, { duration: 0.56 });
      if (!ctx.alive) return;
      this.crossing = null;
      critter.visible = false;
      this.lit = seat + 1;
      sfx.bell(4 + seat * 2);
      this.render();
    }
    await ctx.tw.wait(0.3);
    if (!ctx.alive) return;
    if (this.at < this.boards.length - 1) {
      this.at++;
      this.marks = this.marks.map(() => null);
      this.question = this.asker = this.asked = null;
      this.lit = 0;
      this.hintedAt = null;
      this.status.text = this.rule;
      this.busy = false;
      this.render();
      const turn = this.turn;
      await ctx.say('bridge.next');
      await this.readAll(turn);
      return;
    }
    await ctx.say('bridge.done');
    if (ctx.alive) ctx.finish(tally(this.counts));
  }

  private render() {
    const { board } = this;
    const layout = this.layout;
    this.backdrop.clear().rect(0, 0, this.view.w, this.view.h).fill(cream);
    drawScene(this.scene, layout.scene, board.seats.length, this.lit, this.withPlanks, this.plank);

    this.status.position.set(layout.status.x, layout.status.y);
    this.status.style.wordWrapWidth = layout.status.wrap;
    this.status.style.fontSize = layout.statusSize;

    for (const name of NAMES) {
      const critter = this.critters[name];
      const seat = board.seats.indexOf(name);
      if (this.busy) continue;
      critter.visible = seat >= 0;
      if (seat < 0) continue;
      const box = layout.seats[seat];
      critter.scale.set(layout.critter);
      critter.position.set(box.x, box.y - box.h / 2 + 250 * layout.critter + 8);
    }

    board.seats.forEach((name, seat) => {
      const bubble = this.bubbles[seat];
      const box = layout.bubbles[seat];
      place(bubble, box);
      const speaking = this.reading === seat;
      const pointed = this.hint?.speaker === seat && !this.hint.asked;
      const broken = this.wrong === seat;
      const color = broken ? swatch.coral : pointed ? swatch.yellow : speaking ? swatch.teal : swatch.white;
      const { w, h } = box;
      bubble.panel
        .clear()
        .roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 20, 24)
        .fill(broken || pointed || speaking ? color.light : swatch.white.fill)
        .stroke({ color: color.line, width: broken || pointed || speaking ? 6 : 3 });
      if (layout.rows) bubble.panel.poly([-w / 2 + 5, -8, -w / 2 - 9, 2, -w / 2 + 5, 12]).fill(color.line);
      else bubble.panel.poly([-12, h / 2 - 18, 0, h / 2 - 2, 12, h / 2 - 18]).fill(color.line);
      bubble.text.text = words(code(board.pattern[seat], seat, board.seats));
      bubble.text.style.fontSize = layout.text;
      bubble.text.style.wordWrapWidth = layout.wrap;
      bubble.text.position.set(0, -7);

      const control = this.seats[seat];
      const at = layout.seats[seat];
      place(control, at);
      const mark = this.marks[seat];
      const target =
        (this.hint && 'seat' in this.hint && this.hint.seat === seat) ||
        this.blank === seat ||
        this.askHint?.seat === seat;
      const chosen = this.asking && this.asker === seat;
      const plateH = layout.rows ? 54 : 88;
      const plateY = at.h / 2 - plateH / 2 - 3;
      const plateW = at.w - 10;
      control.panel
        .clear()
        .roundRect(-at.w / 2 + 2, -at.h / 2 + 2, at.w - 4, at.h - 4, 20)
        .fill({ color: swatch.yellow.light, alpha: target ? 1 : 0 })
        .stroke({ color: swatch.yellow.line, width: target ? 6 : 0, alpha: target ? 1 : 0 })
        .roundRect(-plateW / 2, plateY - plateH / 2, plateW, plateH, 16)
        .fill(chosen ? swatch.teal.light : mark ? swatch.peach.light : swatch.white.fill)
        .stroke({
          color: chosen ? swatch.teal.line : mark ? wood.line : swatch.white.line,
          width: chosen ? 6 : 3,
        });
      const size = layout.rows ? 20 : 26;
      control.text.style.fontSize = size;
      control.word.style.fontSize = size;
      control.text.text = title(name);
      control.text.style.fill = ink;
      control.word.text = mark
        ? kindWord(mark)
        : this.asking
          ? chosen
            ? '✓ Asking'
            : 'Tap to ask'
          : 'Tap to mark';
      control.word.alpha = mark || chosen ? 1 : 0.6;
      if (layout.rows) {
        // Sideways the plate is too small for the name as well, so it heads the islander's bubble.
        control.text.style.fontSize = 22;
        control.text.style.fill = swatch.teal.line;
        control.text.position.set(box.x - at.x, -box.h / 2 + 24);
        bubble.text.position.set(0, 10);
        control.word.text = mark ? kindWord(mark) : this.asking ? (chosen ? '✓ Ask' : 'Ask') : 'Tap';
        control.word.position.set(mark ? 14 : 0, plateY);
        if (mark) lantern(control.panel, -plateW / 2 + 22, plateY, 0.7, tilt(mark));
      } else {
        control.text.position.set(0, plateY - 22);
        control.word.position.set(mark ? 16 : 0, plateY + 18);
        if (mark) lantern(control.panel, -plateW / 2 + 40, plateY + 16, 0.72, tilt(mark));
      }
    });

    this.planks.forEach((control, i) => {
      const box = layout.planks[i];
      const plank = PLANKS[i];
      const selected = this.plank === plank;
      const target = (this.hint && 'plank' in this.hint && this.hint.plank === plank) || this.plankMissing;
      place(control, box);
      const color = target ? swatch.yellow : selected ? swatch.teal : swatch.peach;
      control.panel
        .clear()
        .roundRect(-box.w / 2 + 4, -box.h / 2 + 7, box.w - 8, box.h - 14, 16)
        .fill(color.light)
        .stroke({ color: color.line, width: target || selected ? 6 : 3 });
      control.text.style.fontSize = layout.rows ? 22 : 27;
      control.text.text = selected ? `✓ ${plankWord(plank)}` : plankWord(plank);
    });

    this.questions.forEach((control, i) => {
      const box = layout.planks[i];
      const q = QUESTION_IDS[i];
      const asked = this.asked?.q === q;
      const selected = asked || (!this.asked && this.question === q);
      const target = this.askHint?.q === q || (asked && !!this.hint?.asked);
      place(control, box);
      const color =
        asked && this.wrongAnswer
          ? swatch.coral
          : target
            ? swatch.yellow
            : selected
              ? swatch.teal
              : swatch.peach;
      control.panel
        .clear()
        .roundRect(-box.w / 2 + 4, -box.h / 2 + 7, box.w - 8, box.h - 14, 16)
        .fill(color.light)
        .stroke({ color: color.line, width: target || selected || (asked && this.wrongAnswer) ? 6 : 3 });
      control.text.style.fontSize = layout.rows ? 20 : 25;
      control.text.style.wordWrapWidth = box.w - 14;
      // Once asked, the question and its answer stay pinned; the other two dim.
      control.text.text = asked
        ? `✓ ${oneLine(q)} → ${said(this.asked!.answer)}`
        : selected
          ? `✓ ${oneLine(q)}`
          : QUESTIONS[q].label;
      control.node.alpha = this.asked && !asked ? 0.4 : 1;
    });

    this.crossButton.text.text = this.asking ? 'Ask' : 'Cross';

    for (const [control, box, main] of [
      [this.helpButton, layout.help, false],
      [this.crossButton, layout.cross, true],
    ] as const) {
      place(control, box);
      const color = main ? swatch.teal : swatch.white;
      control.panel
        .clear()
        .roundRect(-box.w / 2 + 4, -box.h / 2 + 4, box.w - 8, box.h - 8, 22)
        .fill(color.light)
        .stroke({ color: color.line, width: main ? 5 : 3 });
      control.text.style.fontSize = 32;
      control.node.alpha = this.busy ? 0.55 : 1;
    }
  }

  update() {
    if (!this.crossing) return;
    const { critter, t } = this.crossing;
    const { scene } = this.layout;
    const p = bridgePoint(scene, t, this.plank);
    critter.scale.set(scene.h / 520);
    critter.position.set(p.x, p.y);
  }

  resize(view: View) {
    this.view = view;
    this.render();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    if (this.asking) {
      const ask = questionHintFor(this.board);
      if (!ask) return null;
      if (this.question !== ask.q) return { tap: { on: this.questions[QUESTION_IDS.indexOf(ask.q)].node } };
      if (this.asker !== ask.seat) return { tap: { on: this.seats[ask.seat].node } };
      return { tap: { on: this.crossButton.node } };
    }
    const next = hintFor(this.board, this.marks, this.plank, this.asked);
    if (!next) return { tap: { on: this.crossButton.node } };
    const control = 'seat' in next ? this.seats[next.seat] : this.planks[PLANKS.indexOf(next.plank)];
    return { tap: { on: control.node } };
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
