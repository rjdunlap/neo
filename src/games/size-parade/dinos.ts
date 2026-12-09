import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { drawBackground } from './art';
import { dinoCutout, lengthCue, startPost } from './dino-art';
import {
  dinoHit,
  dinoLayout,
  dinoLen,
  dinoLines,
  dinoOrder,
  dinoEndLine,
  dinoPackOf,
  dinoSpanM,
  MIX_DEALS,
  dinoWrongWord,
  laneDrop,
  sizePlan,
  waitingNoses,
  type DinoLayout,
  type DinoPack,
} from './logic';

interface Cutout {
  dino: number;
  /** Its waiting row (the order it was dealt in). */
  row: number;
  node: Container;
  drag: DragHandle;
  /** The lane it stands in, once rolled in nose to the post. */
  lane: number | null;
}

/**
 * Size Parade level 18 *Nose to tail* (docs/definitions/size-parade-dinosaur-lengths.md): four painted dinosaur cutouts on
 * wheeled stands, drawn to one scale. Two lines of three: she rolls them nose to the start post, shortest first, then the
 * other line longest first. A wrong cutout rolls in first so she sees the comparison, then rolls home (a miss); the second
 * wrong in a lane glows the right one (a hint).
 */
export class DinoParade implements Game {
  private readonly background = new Graphics();
  private readonly yard = new Graphics();
  private readonly glow = new Graphics();
  private readonly hintGlow = new Graphics();
  private readonly cue = new Graphics();
  private readonly layer = new Container();
  private readonly lines: [number[], number[]];
  /** The painted pack: level 18's four, level 19's second four, or level 20's swan and three. */
  private readonly pack: DinoPack;
  /** The metres the yard spans: the pack's longest, or 26 for level 21's dealt mix. */
  private readonly spanM: number;
  /** A seed per line, so a resize deals the same scattered noses on the new layout. */
  private readonly seeds: [number, number];
  private view: View;
  private lay: DinoLayout;
  private cutouts: Cutout[] = [];
  private lineNo = 0;
  private step = 0;
  private wrong = 0;
  private misses = 0;
  private hints = 0;
  private busy = false;
  private done = false;
  private clock = 0;
  private pulse = 0;
  private lastName = -Infinity;
  private hinted: number | null = null;
  /** A resize came while a cutout was moving: lay the line out again once it settles. */
  private relayout = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const plan = sizePlan(ctx.level);
    // Level 21 deals a new four from both packs each round; the others read their fixed pack.
    this.pack = plan.dinoMix ? ctx.rng.pick(MIX_DEALS) : dinoPackOf(plan);
    this.spanM = dinoSpanM(plan, this.pack);
    this.lay = dinoLayout(this.view);
    this.lines = dinoLines(ctx.rng);
    this.seeds = [ctx.rng.int(1, 1e9), ctx.rng.int(1, 1e9)];
    ctx.stage.addChild(this.background, this.yard, this.cue, this.glow, this.hintGlow, this.layer);
    for (const g of [this.yard, this.cue, this.glow, this.hintGlow]) g.eventMode = 'none';
    // A tap on the sky or grass: the waiting cutouts rock on their wheels and the ask repeats. Never a miss.
    onTap(this.background, () => {
      if (this.busy || this.done) return;
      this.waiting().forEach((c) => this.rock(c.node));
      this.instruction();
    });
    this.deal();
  }
  start() {
    this.instruction();
  }
  private instruction() {
    void this.ctx.instruct(this.lineNo === 0 ? 'sizedino.instruct' : 'sizedino.instructLong');
  }
  private order() {
    return dinoOrder(this.lines[this.lineNo], this.lineNo);
  }
  private waiting() {
    return this.cutouts.filter((c) => c.lane === null);
  }
  private len(dino: number) {
    return dinoLen(dino, this.lay, this.pack, this.spanM);
  }
  /** Units a metre on this layout, so heights share the lengths' scale. */
  private perM() {
    return this.lay.span / this.spanM;
  }

  /** Builds this line's cutouts at their waiting noses (or their lanes, after a resize). */
  private deal() {
    const keep = new Map(this.cutouts.map((c) => [c.dino, c.lane]));
    this.clear();
    const line = this.lines[this.lineNo],
      noses = waitingNoses(new Rng(this.seeds[this.lineNo]), line, this.lay, this.pack, this.spanM);
    line.forEach((dino, row) => {
      const len = this.len(dino),
        node = dinoCutout(this.pack[dino].id, len, this.perM(), this.lay.band),
        hit = dinoHit(len, this.lay.band),
        lane = keep.get(dino) ?? null;
      node.hitArea = new Rectangle(hit.x, hit.y, hit.w, hit.h);
      node.position.set(
        lane === null ? noses[row] : this.lay.post,
        lane === null ? this.lay.rows[row] : this.lay.lanes[lane],
      );
      this.layer.addChild(node);
      const c: Cutout = { dino, row, node, lane, drag: null! };
      c.drag = draggable(node, this.ctx.tw, {
        keepGrab: true,
        lift: 0,
        onPick: () => {
          sfx.tick();
          // The stand's wheels lift as it is picked up.
          node.children[0].y = -6;
          this.sayName(dino);
        },
        onDrop: (x, y) => {
          node.children[0].y = 0;
          return this.drop(c, x, y);
        },
      });
      c.drag.enabled = lane === null;
      this.cutouts.push(c);
    });
    this.draw();
  }
  private clear() {
    for (const c of this.cutouts) {
      c.drag.destroy();
      this.ctx.tw.kill(c.node);
      this.ctx.tw.kill(c.node.children[0]);
      c.node.destroy({ children: true });
    }
    this.cutouts = [];
  }
  private sayName(dino: number) {
    if (this.clock - this.lastName < 3) return;
    this.lastName = this.clock;
    void this.ctx.say(`sizedino.name.${this.pack[dino].id}`);
  }
  private rock(node: Container) {
    const body = node.children[0];
    this.ctx.tw.kill(body);
    void this.ctx.tw
      .to(body, { y: -10 }, { duration: 0.14 })
      .then(() => this.ctx.tw.to(body, { y: 0 }, { duration: 0.2 }));
  }

  private drop(c: Cutout, x: number, y: number): boolean {
    if (c.drag.tapped) {
      // A tap without a drag says its name.
      this.sayName(c.dino);
      return false;
    }
    if (this.busy || this.done || c.lane !== null) {
      if (this.busy) sfx.tick();
      this.settle();
      return false;
    }
    const lane = laneDrop(x, y, this.lay, this.step);
    if (lane === null) {
      this.settle();
      return false;
    }
    if (lane !== this.step) {
      // Another lane: not a wrong answer, the line fills from the glowing lane.
      sfx.tick();
      this.pulse = 1;
      void this.ctx.say('sizedino.laneFirst');
      this.settle();
      return false;
    }
    const want = this.order()[this.step];
    c.drag.enabled = false;
    this.ctx.tw.kill(c.node);
    // Either way it rolls in nose to the post first, so she sees the comparison.
    void this.ctx.tw.to(c.node, { x: this.lay.post, y: this.lay.lanes[lane] }, { duration: 0.35 });
    if (c.dino === want) {
      c.lane = lane;
      sfx.bell(this.bell(c.dino), 0.3);
      this.ctx.pet.cheer();
      this.step++;
      this.wrong = 0;
      this.hinted = null;
      if (this.step === 3) this.lineDone();
      else void this.ctx.say('sizedino.next');
      this.draw();
      this.settle();
      return true;
    }
    this.busy = true;
    this.misses++;
    this.wrong++;
    void this.ctx.say(
      dinoWrongWord(this.lineNo) === 'longer' ? 'sizedino.wrongShort' : 'sizedino.wrongLong',
      {
        dino: this.pack[c.dino].name,
      },
    );
    void this.ctx.tw.wait(1.1).then(() => {
      if (this.done || c.node.destroyed) return;
      sfx.boing();
      const home = c.drag.home;
      void this.ctx.tw.to(c.node, { x: home.x, y: home.y }, { duration: 0.45 }).then(() => {
        if (c.node.destroyed) return;
        c.drag.enabled = true;
        this.busy = false;
        const right = this.cutouts.find((o) => o.dino === want);
        if (right) this.rock(right.node);
        if (this.wrong === 2) {
          this.hints++;
          this.hinted = want;
          void this.ctx.say('sizedino.hint');
        }
        this.draw();
        this.settle();
      });
    });
    return true;
  }
  /** Lays the line out again for a resize that came while something moved. */
  private settle() {
    if (!this.relayout) return;
    // After the drop has finished (a cutout floating home is still its drag's to move).
    void this.ctx.tw.wait(0.5).then(() => {
      if (!this.relayout || this.busy || this.done || this.cutouts.some((c) => c.drag.dragging)) return;
      this.relayout = false;
      this.deal();
    });
  }
  /** The longest rings lowest. */
  private bell(dino: number) {
    return 9 - dino * 2;
  }
  /** A full line: a bell each from the top lane down, then the line rolls off right past the flag. */
  private lineDone() {
    this.busy = true;
    const placed = [...this.cutouts].sort((a, b) => a.lane! - b.lane!);
    void this.ctx.tw
      .wait(0.5)
      .then(() => {
        void this.ctx.say('sizedino.line');
        placed.forEach(
          (c, i) =>
            void this.ctx.tw.wait(0.35 * i).then(() => {
              sfx.bell(this.bell(c.dino), 0.3);
              this.rock(c.node);
            }),
        );
        return this.ctx.tw.wait(1.6);
      })
      .then(() => {
        placed.forEach(
          (c) => void this.ctx.tw.to(c.node, { x: this.view.w + 40 }, { duration: 1.2 + c.dino * 0.1 }),
        );
        return this.ctx.tw.wait(1.5);
      })
      .then(() => {
        if (this.lineNo === 0) {
          this.lineNo = 1;
          this.step = 0;
          this.clear();
          this.deal();
          this.busy = false;
          this.instruction();
          return;
        }
        this.done = true;
        this.draw();
        void this.ctx.say(dinoEndLine(sizePlan(this.ctx.level)));
        void this.ctx.tw.wait(2.8).then(() => this.ctx.finish({ misses: this.misses, hints: this.hints }));
      });
  }

  private draw() {
    const v = this.view,
      l = this.lay;
    drawBackground(this.background, v);
    const y = this.yard.clear(),
      top = l.lanes[0] - l.band * 0.82 - 10,
      bottom = l.lanes[2] + l.band * 0.18 + 10;
    // The yard: a cream ground with three lanes, a start post at each lane's left and a flag past the right.
    y.roundRect(l.post - 40, top, l.right - l.post + 50, bottom - top, 28).fill(cream);
    // Where they wait: a strip of grass under each row's wheels.
    l.rows.forEach((ry) =>
      y
        .roundRect(l.post - 40, ry - 6, l.right - l.post + 50, 14, 7)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line }),
    );
    l.lanes.forEach((ly) => {
      y.moveTo(l.post, ly).lineTo(l.right, ly).stroke({ width: 3, color: swatch.brown.light });
      startPost(y, l.post - 12, ly, l.band * 0.7);
    });
    y.moveTo(l.right - 6, bottom - 4)
      .lineTo(l.right - 6, top - 50)
      .stroke({ width: 6, color: swatch.brown.line, cap: 'round' });
    y.moveTo(l.right - 6, top - 50)
      .lineTo(l.right - 56, top - 34)
      .lineTo(l.right - 6, top - 18)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line });
    this.cue.clear();
    if (!this.done) lengthCue(this.cue, v.w / 2, l.header / 2, this.lineNo === 1);
    this.drawGlow();
  }
  private drawGlow() {
    const l = this.lay;
    this.glow.clear();
    if (!this.done && !this.busy && this.step < 3) {
      const ly = l.lanes[this.step];
      this.glow
        .roundRect(l.post - 30, ly - l.band * 0.82, l.right - l.post + 30, l.band, 20)
        .fill({ color: swatch.yellow.fill, alpha: 0.35 });
    }
    this.hintGlow.clear();
    const h =
      this.hinted === null ? null : this.cutouts.find((c) => c.dino === this.hinted && c.lane === null);
    if (h && !this.busy) {
      const len = this.len(h.dino);
      this.hintGlow
        .roundRect(h.node.x - 16, h.node.y - l.band * 0.82, len + 32, l.band, 20)
        .fill({ color: swatch.yellow.fill, alpha: 0.5 });
    }
  }

  /** Guided first play points at the next move: the cutout the line needs, carried to the glowing lane. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  autotouch(): TouchIntent | null {
    if (this.busy || this.done || this.step >= 3) return null;
    const want = this.order()[this.step],
      c = this.cutouts.find((o) => o.dino === want && o.lane === null);
    if (!c || c.drag.dragging) return null;
    const len = this.len(c.dino),
      grip = -this.lay.band * 0.35;
    return {
      drag: { on: c.node, x: len / 2, y: grip },
      to: { on: this.layer, x: this.lay.post + len / 2, y: this.lay.lanes[this.step] + grip },
      lift: 0,
    };
  }
  pointerSpots() {
    return this.waiting().map((c) => c.node);
  }
  update(dt: number) {
    this.clock += dt;
    if (this.pulse > 0) {
      this.pulse = Math.max(0, this.pulse - dt * 2);
      this.glow.alpha = 1 + this.pulse * 0.8;
    } else this.glow.alpha = 0.75 + 0.25 * Math.sin(this.clock * 3);
  }
  resize(v: View) {
    this.view = v;
    this.lay = dinoLayout(v);
    if (this.busy || this.cutouts.some((c) => c.drag.dragging)) {
      this.relayout = true;
      this.draw();
      return;
    }
    this.deal();
  }
  destroy() {
    this.clear();
    this.ctx.tw.kill(this.background);
  }
}
