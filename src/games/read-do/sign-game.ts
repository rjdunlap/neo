import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { centre, markLayout } from './layout';
import { actionOf, makeSigns, missing, printed, stepFor, type Marks, type Sign, type Step } from './logic';
import { picture } from './common';
import { WORD_LINES, actOut, button, eyeIcon, sendIcon, socketArt, speaker } from './parts';

// Levels 4–6: give the sign its capital and full stop.
const STEP_LINES: Record<Step, LineId> = {
  cap: 'read.cap.instruction',
  stop: 'read.stop.instruction',
  both: 'read.both.instruction',
};

/**
 * Levels 4–6 (SS1 A–C): the words are already right; she gives the first word its capital (a toggle tile) and/or
 * stamps the full stop on the end socket, then Send checks only what the level asks. Show it, the speaker and every edit are free.
 */
export class SignDo implements Game {
  readonly signs: Sign[];
  readonly step: Step;
  readonly words: Container[] = [];
  readonly replay = speaker();
  readonly actor = new Container();
  readonly socket = new Container();
  readonly stop = new Container();
  readonly send = button('Send', swatch.green.light, swatch.green.line, sendIcon());
  readonly show = button('Show it', cream, wood.line, eyeIcon());
  readonly hintLabel = 'Show a hint';
  marks: Marks = { capital: false, stop: false };
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  hinted = false;
  /** The stop was tapped and waits for a tap on the socket. */
  selected = false;
  private alive = true;
  private wrongs = 0;
  private clock = 0;
  private picked = { x: 0, y: 0, placed: false };
  private readonly drag: DragHandle;
  private readonly glow = new Graphics();
  private readonly backdrop: Backdrop;
  private view: View;
  /** The next sign's instruction, waiting behind the last sign's `read.ready` (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  private askGen = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.step = stepFor(ctx.level) ?? 'both';
    this.signs = makeSigns(ctx.level, ctx.rng);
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
    onTap(this.replay, () => void this.free(() => this.speakSign()));
    onTap(
      this.show,
      () =>
        void this.free(async () => {
          await this.speakSign();
          if (this.alive) await this.perform();
        }),
    );
    onTap(this.send, () => void this.sendSign());
    this.socket.addChild(socketArt());
    this.socket.hitArea = new Rectangle(-50, -50, 100, 100);
    onTap(this.socket, () => {
      if (!this.busy && this.selected) this.place();
    });
    this.stop.addChild(
      new Graphics()
        .roundRect(-50, -50, 100, 100, 22)
        .fill(swatch.yellow.light)
        .stroke({ width: 4, color: wood.line })
        .circle(0, 18, 12)
        .fill(ink),
    );
    this.stop.hitArea = new Rectangle(-50, -50, 100, 100);
    this.drag = draggable(this.stop, ctx.tw, {
      onPick: () => {
        this.dropAsk();
        this.picked = { x: this.stop.x, y: this.stop.y, placed: this.marks.stop };
        sfx.pop(4);
        if (!this.marks.stop) void ctx.say('read.stamp');
      },
      onDrop: (x, y) => this.dropStop(x, y),
    });
    ctx.stage.addChild(
      this.backdrop,
      this.actor,
      this.replay,
      this.socket,
      this.show,
      this.send,
      this.stop,
      this.glow,
    );
  }
  get sign() {
    return this.signs[this.index];
  }
  start() {
    void this.next();
  }
  destroy() {
    this.alive = false;
    this.drag.destroy();
  }
  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const layout = markLayout(v);
    this.words.forEach((word, i) => word.position.copyFrom(centre(layout.words[i])));
    this.socket.position.copyFrom(centre(layout.socket));
    this.replay.position.copyFrom(centre(layout.speaker));
    this.actor.position.copyFrom(layout.actor);
    this.show.position.copyFrom(centre(layout.show));
    this.send.position.copyFrom(centre(layout.send));
    this.drag.home = centre(layout.stop);
    if (!this.drag.dragging) {
      this.ctx.tw.kill(this.stop);
      this.stop.position.copyFrom(this.marks.stop ? this.socket.position : this.drag.home);
    }
  }
  /** The control she still needs: the first word, the stamp, or Send once the sign is ready. */
  get needed(): Container {
    const gap = missing(this.step, this.marks);
    return gap === 'cap' ? this.words[0] : gap === 'stop' ? this.stop : this.send;
  }
  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    if (this.finished || !this.sign) return;
    if (this.selected)
      this.glow
        .roundRect(this.stop.x - 60, this.stop.y - 60, 120, 120, 26)
        .stroke({ width: 5, color: swatch.blue.fill });
    if (!this.hinted) return;
    const c = this.needed,
      wide = c === this.send ? 220 : 128;
    this.glow
      .roundRect(c.x - wide / 2, c.y - 62, wide, 124, 26)
      .stroke({ width: 6 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
  }
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked || !this.sign) return null;
    const gap = missing(this.step, this.marks);
    if (gap === 'cap') return { tap: { on: this.words[0] } };
    if (gap === 'stop') return { drag: { on: this.stop }, to: { on: this.socket } };
    return { tap: { on: this.send } };
  }
  /** Says the waiting instruction, if there is one. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    void this.ctx.instruct(STEP_LINES[this.step]);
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
  askForHint() {
    if (this.finished || !this.sign || this.hinted) return;
    this.hinted = true;
    this.hints++;
  }
  private lock(on: boolean) {
    this.busy = on;
    this.drag.enabled = !on && this.step !== 'cap';
  }
  private async free(run: () => Promise<void>) {
    if (this.busy || this.finished) return;
    this.dropAsk();
    this.lock(true);
    sfx.pop(2);
    await run();
    if (this.alive) this.lock(false);
  }
  /**
   * The next sign. With `said` (the last sign's `read.ready`, still playing), it opens with input open and its instruction
   * waits for the line, her first tap or the guide (U7 R4).
   */
  private async next(said?: Promise<unknown>) {
    if (!this.alive) return;
    this.dropAsk();
    this.lock(true);
    this.index++;
    this.wrongs = 0;
    this.hinted = this.selected = false;
    if (this.index === this.signs.length) {
      this.finished = true;
      sfx.tada();
      await this.ctx.say('read.done');
      if (this.alive) this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    this.marks = { ...this.sign.start };
    for (const w of this.words.splice(0)) w.destroy({ children: true });
    this.sign.words.forEach((word, i) => {
      const node = new Container();
      node.addChild(
        new Graphics().roundRect(-54, -50, 108, 100, 16).fill(cream).stroke({ width: 3, color: wood.line }),
        label(word, 30),
      );
      node.hitArea = new Rectangle(-54, -50, 108, 100);
      onTap(node, () => {
        if (this.busy || this.finished) return;
        // Working on the sign herself: the waiting instruction is not needed.
        this.dropAsk();
        sfx.pop(2);
        if (i === 0 && this.step !== 'stop') {
          this.marks.capital = !this.marks.capital;
          this.drawFirst();
        }
        void this.ctx.say(WORD_LINES[word]);
        void this.ctx.tw.to(node, { alpha: 0.65 }, { duration: 0.08 }).then(() => {
          if (this.alive && !node.destroyed) return this.ctx.tw.to(node, { alpha: 1 }, { duration: 0.15 });
        });
      });
      this.words.push(node);
      this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.stop));
    });
    this.drawFirst();
    this.actor.removeChildren().forEach((c) => c.destroy({ children: true }));
    const art = picture(actionOf(this.sign));
    art.scale.set(1.3);
    this.actor.addChild(art);
    // Level 4 prints the stop already; only level 5 and 6 hand her the stamp.
    this.stop.eventMode = this.step === 'cap' ? 'none' : 'static';
    this.resize(this.view);
    if (said) {
      this.unasked = true;
      this.lock(false);
      const gen = this.askGen;
      void said.then(() => {
        if (gen === this.askGen) this.askNow();
      });
      return;
    }
    await this.ctx.instruct(STEP_LINES[this.step]);
    if (this.alive) this.lock(false);
  }
  /** The first word changes case and size, never its hit area. */
  private drawFirst() {
    const tile = this.words[0];
    tile.removeChildAt(1).destroy();
    tile.addChild(label(this.marks.capital ? 'The' : 'the', this.marks.capital ? 38 : 30));
  }
  private dropStop(x: number, y: number) {
    const was = this.picked;
    const tapped = Math.hypot(x - was.x, y - was.y) < 50;
    if (this.busy) {
      // Never changes a sign mid-read: it goes back where it was.
      if (was.placed) this.place();
      return was.placed;
    }
    if (tapped) {
      // A tap on a placed stop returns it to the stamp; a tap on the stamp holds it for a tap on the socket.
      this.marks.stop = false;
      this.selected = !was.placed;
      return false;
    }
    this.selected = false;
    if (Math.hypot(x - this.socket.x, y - this.socket.y) < 90) {
      this.place();
      return true;
    }
    this.marks.stop = false;
    return false;
  }
  private place() {
    this.marks.stop = true;
    this.selected = false;
    sfx.marimba(5, 0.3);
    void this.ctx.tw.to(this.stop, { x: this.socket.x, y: this.socket.y }, { duration: 0.15 });
  }
  private async speakSign() {
    for (let i = 0; i < this.sign.words.length; i++) {
      if (!this.alive) return;
      this.words[i].alpha = 0.6;
      await this.ctx.say(WORD_LINES[this.sign.words[i]]);
      if (!this.alive) return;
      this.words[i].alpha = 1;
    }
    // The stop is named, never read as silence.
    if (this.marks.stop) await this.ctx.say('read.stamp');
  }
  private perform() {
    return actOut(this.ctx, this.actor, actionOf(this.sign));
  }
  private async sendSign() {
    if (this.busy || this.finished) return;
    const gap = missing(this.step, this.marks);
    // Send before she has heard what this sign needs: the instruction, not a miss.
    if (gap && this.askNow()) return;
    this.dropAsk();
    this.lock(true);
    this.selected = false;
    if (!gap) {
      sfx.sparkle();
      await this.speakSign();
      if (!this.alive) return;
      await this.perform();
      if (!this.alive) return;
      this.ctx.pet.cheer();
      const said = this.ctx.say('read.ready', { words: printed(this.sign, { ...this.marks, stop: false }) });
      // The lesson starts and the next sign follows the beat with input open (U7 R4); the last sign's line is heard out.
      if (this.index + 1 < this.signs.length) {
        await this.ctx.tw.wait(0.4);
        return void this.next(said);
      }
      await said;
      await this.ctx.tw.wait(0.4);
      await this.next();
      return;
    }
    sfx.boing();
    this.misses++;
    this.wrongs++;
    if (this.wrongs >= 2 && !this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    await this.ctx.say(gap === 'cap' ? 'read.cap.missing' : 'read.stop.missing');
    if (this.alive) this.lock(false);
  }
}
