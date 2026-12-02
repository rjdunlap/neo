import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { centre, signLayout, type Box, type SignLayout } from './layout';
import {
  act,
  hintFor,
  makeMendSigns,
  makeWishes,
  MAX_SLOTS,
  resolveDrop,
  sameAct,
  type Drop,
  type Hint,
  type Outcome,
  type SlotWord,
  type Wish,
  type WishSign,
} from './logic';
import { WORD_LINES, button, eyeIcon, sendIcon, socketArt, speaker } from './parts';

// Levels 7–9: make the sign, then mend it.
/** The wish card's picture: the wished animal at its stage size, mid-action. Never a word. */
function wishArt(wish: Wish): Container {
  const node = new Container();
  const animal = new Critter(CRITTERS[wish.actor.animal]);
  animal.alive = false;
  animal.scale.set(wish.actor.size === 'big' ? 0.42 : 0.23);
  animal.position.set(-22, 58);
  if (wish.verb === 'sleeps') animal.setMood('sleepy');
  const mark =
    wish.verb === 'sleeps'
      ? label('Z', 34, swatch.blue.line)
      : new Graphics()
          .moveTo(0, 35)
          .lineTo(0, -30)
          .moveTo(-18, -12)
          .lineTo(0, -30)
          .lineTo(18, -12)
          .stroke({ width: 8, color: swatch.green.line, cap: 'round', join: 'round' });
  mark.position.set(66, wish.verb === 'sleeps' ? -30 : -10);
  node.addChild(animal, mark);
  node.eventMode = 'none';
  return node;
}
function wordTile(word: string, size = 30) {
  const node = new Container();
  node.addChild(
    new Graphics().roundRect(-54, -50, 108, 100, 16).fill(cream).stroke({ width: 3, color: wood.line }),
    label(word, size),
  );
  node.hitArea = new Rectangle(-54, -50, 108, 100);
  return node;
}
interface MakeTile {
  word: SlotWord;
  node: Container;
  drag: DragHandle;
  slot: number;
}
const STAGE_SCALE = 1.3;

/**
 * Level 7 (WC3, *Make the sign*): the pet's wish is a picture; she drags word tiles between a locked *The* and stop
 * (insert, move and take out are free), Show it acts the sign as written, and Send judges it against the wish.
 * Levels 8–9 (KE1, *Mend the sign*) start from an authored broken sign that the animals act out first; level 9 adds
 * the swap, a tray tile dropped onto a slot word.
 */
export class MakeDo implements Game {
  readonly wishes: WishSign[];
  readonly tiles: MakeTile[] = [];
  /** The slot words on the sign, in order. */
  sign: SlotWord[] = [];
  readonly the = wordTile('The', 38);
  readonly stop = wordTile('.', 60);
  readonly replay = speaker();
  readonly card = new Container();
  readonly actors = new Container();
  readonly socket = new Container();
  readonly gapMark = new Container();
  readonly outlines = new Container();
  readonly send = button('Send', swatch.green.light, swatch.green.line, sendIcon(), 150);
  readonly show = button('Show it', cream, wood.line, eyeIcon(), 150);
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  hinted = false;
  private alive = true;
  private wrongs = 0;
  private toldFull = false;
  private clock = 0;
  private hover: number | null = null;
  /** Level 9: the slot word a held tray tile would replace, and that word's tile (dimmed and wobbling). */
  private held: Drop | null = null;
  private swapNode: Container | null = null;
  private readonly level: number;
  /** Where the finger went down and where it is now, in stage units: a short travel is a tap that says the word. */
  private finger = { x: 0, y: 0, travel: 0 };
  private critters: Critter[] = [];
  /** The next sign's opening (levels 8–9: the broken sign acted out) and instruction, waiting behind `read.make.yes` (U7 R4). */
  unasked = false;
  private askGen = 0;
  private L: SignLayout;
  private readonly glow = new Graphics();
  private readonly backdrop: Backdrop;
  private view: View;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.level = ctx.level;
    this.L = signLayout(ctx.view);
    this.wishes = this.level >= 8 ? makeMendSigns(ctx.rng, this.level) : makeWishes(ctx.rng);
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
    this.actors.eventMode =
      this.glow.eventMode =
      this.outlines.eventMode =
      this.socket.eventMode =
      this.gapMark.eventMode =
        'none';
    this.socket.addChild(socketArt());
    this.gapMark.addChild(socketArt(16, 46, swatch.yellow.line));
    onTap(this.replay, () => void this.free(() => this.speakSign()));
    onTap(
      this.show,
      () =>
        void this.free(async () => {
          await this.speakSign();
          if (this.alive) await this.perform(act(this.sign, this.round.stage));
        }),
    );
    onTap(this.send, () => void this.sendSign());
    onTap(this.the, () => this.hear('read.the', this.the));
    onTap(this.stop, () => this.hear('read.stamp', this.stop));
    onTap(this.card, () => {
      if (!this.busy && !this.finished && !this.touched()) {
        sfx.pop(2);
        void ctx.say('read.make.wish');
      }
    });
    ctx.stage.addChild(
      this.backdrop,
      this.actors,
      this.card,
      this.outlines,
      this.socket,
      this.the,
      this.stop,
      this.replay,
      this.show,
      this.send,
      this.gapMark,
      this.glow,
    );
  }
  get round() {
    return this.wishes[this.index];
  }
  private get instruction(): LineId {
    return this.level >= 9
      ? 'read.mend.swap.instruction'
      : this.level === 8
        ? 'read.mend.instruction'
        : 'read.make.instruction';
  }
  start() {
    void this.next();
  }
  destroy() {
    this.alive = false;
    for (const t of this.tiles) t.drag.destroy();
  }
  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.L = signLayout(v);
    const at = (node: Container, b: Box) => node.position.copyFrom(centre(b));
    at(this.the, this.L.row[0]);
    at(this.stop, this.L.row[4]);
    at(this.socket, this.L.row[1]);
    at(this.replay, this.L.speaker);
    at(this.card, this.L.wish);
    at(this.show, this.L.show);
    at(this.send, this.L.send);
    this.actors.position.copyFrom(this.L.actors);
    this.outlines.children.forEach((o, i) => at(o as Container, this.L.tray[i]));
    for (const t of this.tiles) t.drag.home = centre(this.L.tray[t.slot]);
    this.place(false);
  }
  /** Where a tile rests: its sign place (spread open around a hovered gap) or its tray slot. */
  private spot(t: MakeTile) {
    const i = this.sign.indexOf(t.word);
    if (i < 0) return centre(this.L.tray[t.slot]);
    const c = centre(this.L.row[1 + i]);
    return { x: c.x + (this.hover === null ? 0 : i < this.hover ? -29 : 29), y: c.y };
  }
  private place(animate: boolean) {
    for (const t of this.tiles) {
      if (t.drag.dragging) continue;
      const to = this.spot(t);
      if (animate) void this.ctx.tw.to(t.node, to, { duration: 0.18 });
      else {
        this.ctx.tw.kill(t.node);
        t.node.position.copyFrom(to);
      }
    }
    this.socket.visible = this.sign.length === 0;
  }
  /** The centres of `words` slot words at rest, with nothing spread open. */
  private rest(words: number) {
    return this.L.row.slice(1, 1 + words).map((b) => centre(b).x);
  }
  private gapX(gap: number) {
    return centre(this.L.row[1]).x - 58 + gap * 116;
  }
  private overSign(x: number, y: number) {
    const d = this.L.drop;
    return x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h;
  }
  update(dt: number) {
    this.clock += dt;
    this.glow.clear();
    this.gapMark.visible = false;
    if (this.swapNode && !this.swapNode.destroyed) this.swapNode.rotation = Math.sin(this.clock * 14) * 0.07;
    if (!this.hinted || this.busy || this.finished || !this.round || this.tiles.some((t) => t.drag.dragging))
      return;
    const hint = hintFor(this.sign, this.round, this.level);
    if (hint.kind === 'add') this.gapMark.visible = true;
    for (const target of this.hintTargets(hint)) {
      const wide = target === this.send ? 170 : 128;
      this.glow
        .roundRect(target.x - wide / 2, target.y - 62, wide, 124, 26)
        .stroke({ width: 6 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
    }
  }
  /** What the hint points at, the thing to move first; for a word to add, also sets the dotted mark at its gap; a swap glows the tray word and the word it replaces. */
  private hintTargets(hint: Hint): Container[] {
    if (hint.kind === 'send') return [this.send];
    if (hint.kind === 'out') return [this.tileOf(this.sign[hint.index]).node];
    if (hint.kind === 'swap') return [this.tileOf(hint.word).node, this.tileOf(this.sign[hint.index]).node];
    this.gapMark.position.set(this.gapX(hint.gap), centre(this.L.row[1]).y);
    return [this.tileOf(hint.word).node];
  }
  private tileOf(word: SlotWord) {
    return this.tiles.find((t) => t.word === word)!;
  }
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked || !this.round || this.tiles.some((t) => t.drag.dragging))
      return null;
    const hint = hintFor(this.sign, this.round, this.level);
    const [target, onto] = this.hintTargets(hint);
    if (hint.kind === 'send') return { tap: { on: this.send } };
    if (hint.kind === 'add') return { drag: { on: target }, to: { on: this.gapMark } };
    if (hint.kind === 'swap') return { drag: { on: target }, to: { on: onto } };
    return {
      drag: { on: target },
      to: { on: this.outlines.children[this.tileOf(this.sign[hint.index]).slot] as Container },
    };
  }
  private lock(on: boolean) {
    this.busy = on;
    for (const t of this.tiles) t.drag.enabled = !on;
  }
  /** Says the waiting opening and instruction, if there are any. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    void this.opening().then(() => {
      if (this.alive && !this.finished) this.lock(false);
    });
    return true;
  }
  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }
  /**
   * A touch while the next sign's opening waits. At level 7 she is making the sign already, so the instruction is dropped;
   * at levels 8–9 she has not yet seen what is wrong with it, so the broken sign is acted out now and the touch does nothing else.
   */
  private touched() {
    if (!this.unasked) return false;
    if (this.level >= 8) return this.askNow();
    this.dropAsk();
    return false;
  }
  /** The guide was tapped while the next sign's instruction waits: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }
  private hear(line: LineId, node: Container) {
    if (this.busy || this.finished || this.touched()) return;
    sfx.pop(2);
    void this.ctx.say(line);
    void this.ctx.tw.to(node, { alpha: 0.65 }, { duration: 0.08 }).then(() => {
      if (this.alive && !node.destroyed) return this.ctx.tw.to(node, { alpha: 1 }, { duration: 0.15 });
    });
  }
  private async free(run: () => Promise<void>) {
    if (this.busy || this.finished || this.tiles.some((t) => t.drag.dragging) || this.touched()) return;
    this.lock(true);
    sfx.pop(2);
    await run();
    if (this.alive) this.lock(false);
  }
  /**
   * The next wish or broken sign. With `said` (the last sign's `read.make.yes`, still playing), it opens with input open
   * and its opening and instruction wait for the line, her first touch or the guide (U7 R4).
   */
  private async next(said?: Promise<unknown>) {
    if (!this.alive) return;
    this.dropAsk();
    this.lock(true);
    this.index++;
    this.wrongs = 0;
    this.hinted = this.toldFull = false;
    this.sign = [];
    for (const t of this.tiles.splice(0)) {
      t.drag.destroy();
      t.node.destroy({ children: true });
    }
    if (this.index === this.wishes.length) {
      this.finished = true;
      sfx.tada();
      await this.ctx.say('read.done');
      if (this.alive) this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    this.outlines.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.round.tray.forEach((word, slot) => {
      this.outlines.addChild(socketArt(50, 46)).alpha = 0.35;
      const node = wordTile(word);
      const tile: MakeTile = { word, node, slot, drag: undefined as unknown as DragHandle };
      tile.drag = draggable(node, this.ctx.tw, {
        onPick: () => {
          // At levels 8–9 a pick before the broken sign was shown shows it; the tile then goes home unchanged.
          this.touched();
          this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.gapMark));
          sfx.pop(4);
        },
        onMove: (x, y) => this.hovering(tile, x, y),
        onDrop: (x, y) => this.dropTile(tile, x, y),
      });
      tile.drag.enabled = false;
      node.on('pointerdown', (e) => {
        const p = this.ctx.stage.toLocal(e.global);
        this.finger = { x: p.x, y: p.y, travel: 0 };
      });
      node.on('globalpointermove', (e) => {
        if (!tile.drag.dragging) return;
        const p = this.ctx.stage.toLocal(e.global);
        this.finger.travel = Math.max(
          this.finger.travel,
          Math.hypot(p.x - this.finger.x, p.y - this.finger.y),
        );
      });
      this.tiles.push(tile);
      this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.gapMark));
    });
    this.card.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.card.addChild(
      new Graphics()
        .poly([-60, 70, -100, 110, -30, 78])
        .fill(cream)
        .stroke({ width: 4, color: wood.line })
        .roundRect(-100, -80, 200, 160, 30)
        .fill(cream)
        .stroke({ width: 4, color: wood.line }),
      wishArt(this.round.wish),
    );
    this.card.hitArea = new Rectangle(-100, -80, 200, 160);
    this.sign = 'start' in this.round ? [...(this.round.start as SlotWord[])] : [];
    this.cast();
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
    await this.opening();
    if (this.alive) this.lock(false);
  }
  /** The sign's opening, with input locked: at levels 8–9 the broken sign acted out, then the instruction. */
  private async opening() {
    this.lock(true);
    if (this.level >= 8) {
      // The broken sign acts itself out first, as Show it would: she sees what is wrong before she is asked to fix it.
      await this.ctx.say('read.mend.watch');
      if (!this.alive) return;
      await this.speakSign();
      if (!this.alive) return;
      await this.perform(act(this.sign, this.round.stage));
      if (!this.alive) return;
    }
    await this.ctx.instruct(this.instruction);
  }
  /** Puts the stage's animals in their places: one in the middle, or the big one left and the small one right. */
  private cast() {
    this.actors.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.critters = this.round.stage.map((a, i, all) => {
      const critter = new Critter(CRITTERS[a.animal]);
      critter.alive = false;
      critter.scale.set((a.size === 'big' ? 0.42 : 0.23) * STAGE_SCALE);
      critter.position.set(all.length === 1 ? 0 : i === 0 ? -110 : 110, 55 * STAGE_SCALE);
      this.actors.addChild(critter);
      return critter;
    });
  }
  /** Where a held tile would land; only a tray tile can swap (a sign word moves to a gap, as at level 7). */
  private landing(tile: MakeTile, x: number, y: number): Drop | null {
    if (!this.overSign(x, y)) return null;
    const others = this.sign.filter((w) => w !== tile.word).length;
    return resolveDrop(x, this.rest(others), others === this.sign.length ? this.level : 7, this.held);
  }
  /** Dims and wobbles the slot word a held tile would replace (null: none). */
  private setSwap(drop: Drop | null) {
    const node = drop?.kind === 'swap' ? this.tileOf(this.sign[drop.index]).node : null;
    this.held = drop?.kind === 'swap' ? drop : null;
    if (node === this.swapNode) return;
    if (this.swapNode && !this.swapNode.destroyed) {
      this.swapNode.alpha = 1;
      this.swapNode.rotation = 0;
    }
    this.swapNode = node;
    if (node) {
      node.alpha = 0.55;
      sfx.pop(1);
    }
  }
  private hovering(tile: MakeTile, x: number, y: number) {
    const drop = this.landing(tile, x, y);
    this.setSwap(drop);
    const others = this.sign.filter((w) => w !== tile.word).length;
    const gap = drop?.kind === 'gap' && others < MAX_SLOTS ? drop.gap : null;
    if (gap === this.hover) return;
    this.hover = gap;
    // Spread the words around the gap she is over, as if she had taken hers out.
    const was = this.sign;
    this.sign = was.filter((w) => w !== tile.word);
    this.place(true);
    this.sign = was;
  }
  private dropTile(tile: MakeTile, x: number, y: number) {
    this.hover = null;
    const drop = this.landing(tile, x, y);
    this.setSwap(null);
    const tapped = this.finger.travel < 30;
    const others = this.sign.filter((w) => w !== tile.word);
    if (this.busy) {
      /* never changes a sign mid-read */
    } else if (tapped) {
      sfx.pop(2);
      void this.ctx.say(WORD_LINES[tile.word]);
    } else if (drop?.kind === 'swap') {
      // The tray word takes the slot word's place; the replaced word floats to its home slot.
      this.sign = this.sign.map((w, i) => (i === drop.index ? tile.word : w));
      sfx.marimba(drop.index + 3, 0.2);
    } else if (drop) {
      if (others.length >= MAX_SLOTS) {
        if (!this.toldFull) {
          this.toldFull = true;
          void this.ctx.say('read.make.full');
        }
      } else {
        const gap = drop.gap;
        this.sign = [...others.slice(0, gap), tile.word, ...others.slice(gap)];
        sfx.marimba(this.sign.length + 2, 0.25);
      }
    } else this.sign = others;
    this.place(true);
    return true;
  }
  private async speakSign() {
    const nodes = [this.the, ...this.sign.map((w) => this.tileOf(w).node)];
    const lines: LineId[] = ['read.the', ...this.sign.map((w) => WORD_LINES[w])];
    for (let i = 0; i < lines.length; i++) {
      if (!this.alive) return;
      nodes[i].alpha = 0.6;
      await this.ctx.say(lines[i]);
      if (!this.alive) return;
      nodes[i].alpha = 1;
    }
  }
  /** The animals do what the sign says; every reaction is gentle and ends with them back in place. */
  private async perform(o: Outcome) {
    const tw = this.ctx.tw;
    if (o.kind === 'unreadable') {
      const row = [this.the, ...this.sign.map((w) => this.tileOf(w).node), this.stop];
      for (const dx of [-10, 10, 0]) {
        row.forEach((n) => void tw.to(n, { x: n.x + dx }, { duration: 0.1 }));
        await tw.wait(0.1);
      }
      this.place(false);
      return;
    }
    if (o.kind === 'none') {
      const mark = label('?', 72, wood.line);
      mark.position.set(0, -130);
      this.actors.addChild(mark);
      for (const r of [-0.15, 0.15, 0])
        await Promise.all(this.critters.map((c) => tw.to(c, { rotation: r }, { duration: 0.25 })));
      if (!mark.destroyed) mark.destroy();
      return;
    }
    if (o.kind === 'which') {
      this.critters.forEach((c) => c.setMood('surprised'));
      await Promise.all(
        this.critters.map((c, i) => tw.to(c, { rotation: i === 0 ? 0.18 : -0.18 }, { duration: 0.25 })),
      );
      await tw.wait(0.5);
      await Promise.all(this.critters.map((c) => tw.to(c, { rotation: 0 }, { duration: 0.25 })));
      this.critters.forEach((c) => {
        if (!c.destroyed) c.setMood('happy');
      });
      return;
    }
    const critter =
      this.critters[
        this.round.stage.findIndex((a) => a.animal === o.actor.animal && a.size === o.actor.size)
      ];
    if (o.verb === 'jumps') {
      const y = critter.y;
      await tw.to(critter, { y: y - 60 }, { duration: 0.25 });
      await tw.to(critter, { y }, { duration: 0.3 });
      return;
    }
    critter.setMood('sleepy');
    const z = label('Z', 40, swatch.blue.line);
    z.position.set(critter.x + 50, -110);
    this.actors.addChild(z);
    await tw.to(z, { y: -150, alpha: 0.3 }, { duration: 0.9 });
    if (!z.destroyed) z.destroy();
    if (!critter.destroyed) critter.setMood('happy');
  }
  private async sendSign() {
    if (this.busy || this.finished || this.tiles.some((t) => t.drag.dragging)) return;
    if (!this.sign.length || this.level >= 8) {
      // Before the opening was heard (or with nothing to judge): the opening or the instruction, never a miss.
      if (this.askNow()) return;
    } else this.dropAsk();
    if (!this.sign.length) {
      // Nothing to judge yet: the instruction again, never a miss.
      this.lock(true);
      await this.ctx.instruct(this.instruction);
      if (this.alive) this.lock(false);
      return;
    }
    this.lock(true);
    const outcome = act(this.sign, this.round.stage);
    const words = ['the', ...this.sign].join(' ');
    await this.speakSign();
    if (!this.alive) return;
    await this.perform(outcome);
    if (!this.alive) return;
    if (sameAct(outcome, this.round.wish)) {
      sfx.sparkle();
      this.ctx.pet.cheer();
      const said = this.ctx.say('read.make.yes', { words });
      // The line starts and the next wish or sign follows the beat with input open (U7 R4); the last line is heard out.
      if (this.index + 1 < this.wishes.length) {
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
    if (outcome.kind === 'act') await this.ctx.say('read.make.other', { words });
    else if (outcome.kind === 'which') await this.ctx.say('read.make.which', { animal: outcome.animal });
    else if (outcome.kind === 'none')
      await this.ctx.say('read.make.none', {
        words: outcome.size ? `${outcome.size} ${outcome.animal}` : outcome.animal,
      });
    else await this.ctx.say('read.make.mixed');
    if (!this.alive) return;
    if (this.wrongs >= 2 && !this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    if (this.hinted) {
      const hint = hintFor(this.sign, this.round, this.level);
      if (hint.kind === 'add') {
        await this.ctx.say('read.make.hint.add');
        if (this.alive) await this.ctx.say(WORD_LINES[hint.word]);
      } else if (hint.kind === 'swap') {
        await this.ctx.say('read.mend.hint.swap');
        if (this.alive) await this.ctx.say(WORD_LINES[hint.word]);
      } else if (hint.kind === 'out') await this.ctx.say('read.make.hint.out');
    }
    if (this.alive) this.lock(false);
  }
}
