import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { centre, readLayout } from './layout';
import { answerIndex, makeTasks, matches, meaning, type Choice, type Word } from './logic';
import { picture } from './common';
import { WORD_LINES, actOut, speaker, type Tile } from './parts';

// Levels 1–3: read the sign, pick the picture it names.
export class ReadDo implements Game {
  readonly tasks;
  readonly choices: Tile[] = [];
  readonly words: Container[] = [];
  readonly replay = new Container();
  readonly actor = new Container();
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  private alive = true;
  private wrongs = 0;
  private hinted = false;
  private clock = 0;
  private readonly glow = new Graphics();
  private readonly backdrop: Backdrop;
  private view: View;
  /** The next sign's instruction, waiting behind the last right picture's line (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  private askGen = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.tasks = makeTasks(ctx.level, ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [swatch.green.light, cream],
        hills: [swatch.green.fill, swatch.teal.light],
        horizon: 0.72,
        clouds: 2,
        sun: false,
        seed: 47,
      },
      ctx.view,
    );
    this.actor.eventMode = this.glow.eventMode = 'none';
    this.replay.addChild(speaker());
    this.replay.hitArea = new Rectangle(-55, -50, 110, 100);
    onTap(this.replay, () => void this.readSign());
    ctx.stage.addChild(this.backdrop, this.actor, this.replay, this.glow);
  }
  get task() {
    return this.tasks[this.index];
  }
  start() {
    void this.next();
  }
  destroy() {
    this.alive = false;
  }
  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const layout = readLayout(v, this.words.length, this.choices.length);
    this.words.forEach((word, i) => word.position.copyFrom(centre(layout.words[i])));
    this.replay.position.copyFrom(centre(layout.speaker));
    this.actor.position.copyFrom(layout.actor);
    this.choices.forEach((choice, i) => choice.node.position.copyFrom(centre(layout.choices[i])));
  }
  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    if (!this.hinted || this.busy || this.finished) return;
    const c = this.choices[answerIndex(this.task)].node;
    this.glow
      .roundRect(c.x - 90, c.y - 85, 180, 170, 26)
      .stroke({ width: 6 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    return this.busy || this.finished || this.unasked || !this.task
      ? null
      : { tap: { on: this.choices[answerIndex(this.task)].node } };
  }
  /** Says the waiting instruction, if there is one. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    void this.ctx.instruct('read.instruction');
    return true;
  }
  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }
  /** The guide was tapped while the next sign's instruction waits: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }
  /**
   * The next sign. With `said` (the last right picture's line, still playing), it opens with input open and its
   * instruction waits for the line, her first tap or the guide (U7 R4).
   */
  private async next(said?: Promise<unknown>) {
    if (!this.alive) return;
    this.dropAsk();
    this.busy = true;
    this.index++;
    this.wrongs = 0;
    this.hinted = false;
    this.glow.clear();
    if (this.index === this.tasks.length) {
      this.finished = true;
      sfx.tada();
      await this.ctx.say('read.done');
      if (this.alive) this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    for (const c of this.choices.splice(0)) c.node.destroy({ children: true });
    for (const w of this.words.splice(0)) w.destroy({ children: true });
    this.actor.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.actor.addChild(label('?', 72, wood.line));
    for (const word of this.task.words) {
      const node = new Container();
      node.addChild(
        new Graphics().roundRect(-54, -50, 108, 100, 16).fill(cream).stroke({ width: 3, color: wood.line }),
        label(word, 30),
      );
      node.hitArea = new Rectangle(-54, -50, 108, 100);
      onTap(node, () => {
        if (this.busy || this.finished) return;
        // Reading the sign herself: the waiting instruction is not needed.
        this.dropAsk();
        sfx.pop(2);
        void this.ctx.say(WORD_LINES[word]);
        void this.ctx.tw.to(node, { alpha: 0.65 }, { duration: 0.08 }).then(() => {
          if (this.alive && !node.destroyed) return this.ctx.tw.to(node, { alpha: 1 }, { duration: 0.15 });
        });
      });
      this.words.push(node);
      this.ctx.stage.addChild(node);
    }
    for (const choice of this.task.choices) {
      const node = new Container();
      const bg = new Graphics()
        .roundRect(-85, -80, 170, 160, 24)
        .fill(swatch.white.fill)
        .stroke({ width: 5, color: wood.line });
      node.addChild(bg, picture(choice));
      node.hitArea = new Rectangle(-85, -80, 170, 160);
      const tile = { node, bg, choice };
      this.choices.push(tile);
      onTap(node, () => void this.choose(tile));
      this.ctx.stage.addChild(node);
    }
    this.resize(this.view);
    if (said) {
      this.unasked = true;
      this.busy = false;
      const gen = this.askGen;
      void said.then(() => {
        if (gen === this.askGen) this.askNow();
      });
      return;
    }
    await this.ctx.instruct('read.instruction');
    if (this.alive) this.busy = false;
  }
  private async speakWords(words: readonly Word[], highlight = false) {
    for (let i = 0; i < words.length; i++) {
      if (!this.alive) return;
      if (highlight) this.words[i].alpha = 0.6;
      await this.ctx.say(WORD_LINES[words[i]]);
      if (!this.alive) return;
      if (highlight) this.words[i].alpha = 1;
    }
  }
  private async readSign() {
    if (this.busy || this.finished) return;
    this.dropAsk();
    this.busy = true;
    sfx.pop(2);
    await this.speakWords(this.task.words, true);
    if (this.alive) this.busy = false;
  }
  private act(choice: Choice) {
    return actOut(this.ctx, this.actor, choice);
  }
  private async choose(tile: Tile) {
    if (this.busy || this.finished) return;
    const right = matches(this.task, tile.choice);
    if (this.unasked) {
      // A tap before she has heard the instruction: a right picture goes ahead; another says the instruction, not a miss.
      if (!right) return void this.askNow();
      this.dropAsk();
    }
    this.busy = true;
    tile.bg.tint = swatch.yellow.light;
    if (right) sfx.sparkle();
    else {
      sfx.boing();
      this.misses++;
      this.wrongs++;
    }
    await this.act(tile.choice);
    if (!this.alive) return;
    tile.bg.tint = swatch.white.fill;
    if (right) {
      this.ctx.pet.cheer();
      const said = this.ctx.say('read.meaning', { words: this.task.words.join(' ') });
      // The line starts and the next sign follows the beat with input open (U7 R4); the last sign's line is heard out.
      if (this.index + 1 < this.tasks.length) {
        await this.ctx.tw.wait(0.4);
        return void this.next(said);
      }
      await said;
      await this.ctx.tw.wait(0.4);
      await this.next();
    } else {
      await this.ctx.say('read.compare', { words: meaning(tile.choice).join(' ') });
      await this.speakWords(this.task.words, true);
      if (!this.alive) return;
      if (this.wrongs >= 2 && !this.hinted) {
        this.hinted = true;
        this.hints++;
      }
      this.busy = false;
    }
  }
}
