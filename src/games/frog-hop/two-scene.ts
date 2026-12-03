import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { GUIDE_CORNER } from '../../creatures/home-layout';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { POND_SKY } from './along-scene';
import { hintCharge, meetings, twoLayout, twoMiss, twoQuestions, TWO_TOP, type HopQuestion } from './logic';
import { Pad } from './pad-art';

const FROG_SCALE = 0.7;
const PAIR_OFFSET = 22;
const PERCH = 18;
const NOTE_GREEN = 6;
const NOTE_ORANGE = 10;

/**
 * Two frogs (level 21, NS3): two frogs start on 0 along a winding 0–24 lily pad path, hopping by their own sizes
 * (`TWO_PAIRS`). She taps the first pad both frogs will land on (common multiples and the least of them).
 */
export class TwoFrogs implements Game {
  private readonly backdrop: Backdrop;
  private readonly pathArt = new Graphics();
  readonly pond = new Container();
  readonly pads: Pad[] = [];
  private readonly marks = new Graphics();
  private readonly glow = new Graphics();
  private readonly ripples = new Graphics();
  readonly frogA = frogArt();
  readonly frogB = frogArt(swatch.orange);
  private readonly sign = new Container();
  private readonly signBoard = new Graphics();
  private readonly signArcs = new Graphics();
  private readonly faceA = frogArt();
  private readonly faceB = frogArt(swatch.orange);
  private readonly numA: Text;
  private readonly numB: Text;
  private view: View;
  readonly questions: HopQuestion[];
  qi = 0;
  atA = 0;
  atB = 0;
  misses = 0;
  hints = 0;
  private wrongs = 0;
  private helped = false;
  /** The glowing pad (first meeting pad) after two misses or Show a hint, or 0. */
  glowing = 0;
  busy = true;
  finished = false;
  private destroyed = false;
  private clock = 0;
  private readonly markedA = new Set<number>();
  private readonly markedB = new Set<number>();
  private ringPad = 0;
  private twinklePad = 0;
  private pulsePad = 0;
  private pulseT = 0;
  private readonly rings: { x: number; y: number; t: number }[] = [];

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.questions = twoQuestions(ctx.rng);
    this.backdrop = new Backdrop(POND_SKY, ctx.view);
    for (let k = 0; k <= TWO_TOP; k++) {
      const pad = new Pad();
      pad.set(k);
      onTap(pad, () => this.tap(k));
      this.pads.push(pad);
    }
    this.faceA.scale.set(0.46);
    this.faceB.scale.set(0.46);
    this.numA = label('', 30, ink);
    this.numB = label('', 30, ink);
    this.sign.addChild(this.signBoard, this.signArcs, this.faceA, this.faceB, this.numA, this.numB);
    this.frogA.scale.set(FROG_SCALE);
    this.frogB.scale.set(FROG_SCALE);
    for (const n of [this.pathArt, this.marks, this.glow, this.ripples, this.frogA, this.frogB, this.sign])
      n.eventMode = 'none';
    ctx.stage.addChild(
      this.backdrop,
      this.pond,
      this.pathArt,
      this.glow,
      ...this.pads,
      this.marks,
      this.ripples,
      this.frogA,
      this.frogB,
      this.sign,
    );
    onTap(this.pond, (e) => {
      const p = this.pond.toLocal(e.global);
      this.rings.push({ x: p.x, y: p.y, t: 0 });
    });
  }

  get q() {
    return this.questions[this.qi];
  }

  private get L() {
    return twoLayout(this.view, GUIDE_CORNER.w);
  }

  private frogSpot(pad: number, side: -1 | 0 | 1) {
    const p = this.L.pads[pad];
    return { x: p.x + side * PAIR_OFFSET, y: p.y - PERCH };
  }

  start() {
    void this.ask();
  }

  private async ask() {
    if (this.destroyed) return;
    this.wrongs = 0;
    this.helped = false;
    this.glowing = 0;
    this.ringPad = 0;
    this.twinklePad = 0;
    this.pulsePad = 0;
    this.markedA.clear();
    this.markedB.clear();
    this.atA = 0;
    this.atB = 0;
    this.layout();
    const vars = { a: 'green', n: this.q.hopA!, b: 'orange', k: this.q.hopB! };
    if (this.q.watch) {
      this.busy = true;
      await this.ctx.instruct('hop.two.watch', vars);
      if (this.destroyed) return;
      await this.hopTogether(0, TWO_TOP, 0.14);
      if (this.destroyed) return;
      await this.ctx.tw.wait(0.35);
      await this.hopBackToZero();
      if (this.destroyed) return;
      this.busy = false;
      return;
    }
    this.busy = false;
    void this.ctx.instruct('hop.two', vars);
  }

  private tap(k: number) {
    const p = this.L.pads[k];
    this.rings.push({ x: p.x, y: p.y, t: 0 });
    if (this.busy || this.finished || this.destroyed) return;
    if (k === 0) {
      this.busy = true;
      void this.ctx.say('hop.two.zero').then(() => {
        if (!this.destroyed) this.busy = false;
      });
      return;
    }
    this.busy = true;
    const kind = twoMiss(this.q, k);
    if (kind === 'correct') void this.right();
    else void this.miss(k, kind);
  }

  private async right() {
    const q = this.q;
    this.glowing = 0;
    this.pulsePad = 0;
    await this.hopTogether(0, q.target, 0.22);
    if (this.destroyed) return;
    this.ringPad = q.target;
    this.drawMarks();
    sfx.croak();
    sfx.sparkle();
    this.ctx.pet.cheer();
    await this.ctx.say('hop.two.yay', { n: q.target });
    if (this.destroyed) return;
    const next = meetings(q.hopA!, q.hopB!).find((m) => m > q.target);
    if (next) {
      await this.hopTogether(q.target, next, 0.18);
      if (this.destroyed) return;
      this.twinklePad = next;
      this.drawMarks();
      sfx.sparkle();
      await this.ctx.say('hop.two.again', { n: next });
      if (this.destroyed) return;
    }
    if (this.qi + 1 >= this.questions.length) {
      this.finished = true;
      sfx.tada();
      this.ctx.finish({ misses: this.misses, hints: this.hints });
      return;
    }
    this.qi++;
    await this.ask();
  }

  private async miss(k: number, kind: ReturnType<typeof twoMiss>) {
    const q = this.q;
    this.misses++;
    this.wrongs++;
    await this.hopTogether(0, k, 0.2);
    if (this.destroyed) return;
    sfx.boing();
    if (kind === 'green' || kind === 'orange') {
      await this.ctx.say('hop.two.one', {
        a: kind,
        b: kind === 'green' ? 'orange' : 'green',
        n: k,
      });
    } else if (kind === 'later') {
      this.pulsePad = q.target;
      this.pulseT = 0;
      await this.ctx.say('hop.two.later', { n: k });
    } else {
      await this.ctx.say('hop.two.none', { n: k });
    }
    if (this.destroyed) return;
    await this.hopBackToZero();
    if (this.destroyed) return;
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints += hintCharge(this.wrongs, false, this.helped);
      this.helped = true;
      this.glowing = q.target;
      await this.ctx.say('hop.two.hint');
      if (this.destroyed) return;
    }
    this.busy = false;
  }

  /** Hop both frogs beat by beat across every landing in `(from, upTo]`, leaving each frog's mark. */
  private async hopTogether(from: number, upTo: number, stepWait: number) {
    const a = this.q.hopA!;
    const b = this.q.hopB!;
    for (let n = from + 1; n <= upTo; n++) {
      if (this.destroyed) return;
      const moveA = n % a === 0;
      const moveB = n % b === 0;
      if (!moveA && !moveB) continue;
      const both = moveA && moveB;
      const jobs: Promise<unknown>[] = [];
      if (moveA) {
        this.atA = n;
        sfx.pop(NOTE_GREEN);
        jobs.push(this.hopOne(this.frogA, this.frogSpot(n, both ? -1 : 0)));
      }
      if (moveB) {
        this.atB = n;
        sfx.pop(NOTE_ORANGE);
        jobs.push(this.hopOne(this.frogB, this.frogSpot(n, both ? 1 : 0)));
      }
      await Promise.all(jobs);
      if (this.destroyed) return;
      if (moveA) this.markedA.add(n);
      if (moveB) this.markedB.add(n);
      this.drawMarks();
      sfx.splash();
      await this.ctx.tw.wait(stepWait);
    }
  }

  private async hopOne(frog: Container, to: { x: number; y: number }) {
    if (Math.abs(to.x - frog.x) > 1) frog.scale.x = to.x >= frog.x ? FROG_SCALE : -FROG_SCALE;
    const peak = Math.min(frog.y, to.y) - 44;
    await Promise.all([
      this.ctx.tw
        .to(frog, { y: peak }, { duration: 0.14, ease: ease.outQuad })
        .then(() => this.ctx.tw.to(frog, { y: to.y }, { duration: 0.14, ease: ease.inQuad })),
      this.ctx.tw.to(frog, { x: to.x }, { duration: 0.28 }),
    ]);
    frog.position.set(to.x, to.y);
  }

  private async hopBackToZero() {
    const jobs: Promise<unknown>[] = [];
    if (this.atA !== 0) jobs.push(this.hopOne(this.frogA, this.frogSpot(0, -1)));
    if (this.atB !== 0) jobs.push(this.hopOne(this.frogB, this.frogSpot(0, 1)));
    if (jobs.length) {
      await Promise.all(jobs);
      if (this.destroyed) return;
      sfx.splash();
    }
    this.atA = 0;
    this.atB = 0;
    this.frogA.scale.x = FROG_SCALE;
    this.frogB.scale.x = FROG_SCALE;
  }

  /** Show a hint, from the pause sheet: glows the first meeting pad once per question. */
  askForHint() {
    if (this.busy || this.finished || this.destroyed || !this.q) return;
    if (!this.helped) {
      this.hints += hintCharge(2, !!this.glowing, this.helped);
      this.helped = true;
    }
    this.glowing = this.q.target;
    void this.ctx.say('hop.two.hint');
  }

  /** The ghost finger and guided first play: the first pad both frogs land on. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.q) return null;
    return { tap: { on: this.pads[this.q.target] } };
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.layout();
  }

  private layout() {
    const L = this.L;
    this.pond.hitArea = new Rectangle(0, 0, this.view.w, this.view.h);
    // Soft paper water channel joining pads 0–24 in snake order so row turns read as one winding track.
    const path = this.pathArt.clear();
    if (L.pads.length) {
      path.moveTo(L.pads[0].x, L.pads[0].y);
      for (let i = 1; i < L.pads.length; i++) path.lineTo(L.pads[i].x, L.pads[i].y);
      path.stroke({ width: 52, color: swatch.blue.fill, alpha: 0.35, cap: 'round', join: 'round' });
      path.moveTo(L.pads[0].x, L.pads[0].y);
      for (let i = 1; i < L.pads.length; i++) path.lineTo(L.pads[i].x, L.pads[i].y);
      path.stroke({ width: 34, color: swatch.blue.light, alpha: 0.7, cap: 'round', join: 'round' });
    }
    this.pads.forEach((pad, i) => {
      const p = L.pads[i];
      pad.position.set(p.x, p.y);
      pad.hitArea = new Rectangle(-L.hit.w / 2, -L.hit.h / 2, L.hit.w, L.hit.h);
    });
    this.drawMarks();
    const s = L.sign;
    this.signBoard
      .clear()
      .roundRect(s.x, s.y, s.w, s.h, 24)
      .fill(wood.light)
      .stroke({ width: 6, color: wood.line });
    const cy = s.y + s.h / 2;
    const lx = s.x + s.w * 0.28;
    const rx = s.x + s.w * 0.72;
    this.faceA.position.set(lx - 26, cy - 14);
    this.faceB.position.set(rx - 26, cy - 14);
    this.numA.position.set(lx - 26, cy + 26);
    this.numB.position.set(rx - 26, cy + 26);
    this.numA.text = String(this.q?.hopA ?? '');
    this.numB.text = String(this.q?.hopB ?? '');
    this.signArcs
      .clear()
      .moveTo(lx + 10, cy + 6)
      .quadraticCurveTo(lx + 34, cy - 26, lx + 58, cy + 6)
      .stroke({ width: 4, color: swatch.green.line })
      .moveTo(rx + 10, cy + 6)
      .quadraticCurveTo(rx + 34, cy - 26, rx + 58, cy + 6)
      .stroke({ width: 4, color: swatch.orange.line });
    if (!this.ctx.tw.busy(this.frogA) && !this.ctx.tw.busy(this.frogB)) {
      const same = this.atA === this.atB;
      const pA = this.frogSpot(this.atA, same ? -1 : 0);
      const pB = this.frogSpot(this.atB, same ? 1 : 0);
      this.frogA.position.set(pA.x, pA.y);
      this.frogB.position.set(pB.x, pB.y);
    }
  }

  /** Green leaves at upper left, orange flowers at upper right, or a two-colour ring on the answered pad. */
  private drawMarks() {
    const g = this.marks.clear();
    const L = this.L;
    for (let k = 1; k <= TWO_TOP; k++) {
      const p = L.pads[k];
      if (this.ringPad === k) {
        g.moveTo(p.x, p.y + 52)
          .arc(p.x, p.y, 52, Math.PI * 0.5, Math.PI * 1.5)
          .stroke({ width: 8, color: swatch.green.line });
        g.moveTo(p.x, p.y - 52)
          .arc(p.x, p.y, 52, -Math.PI * 0.5, Math.PI * 0.5)
          .stroke({ width: 8, color: swatch.orange.line });
      } else {
        if (this.markedA.has(k)) {
          const lx = p.x - 32;
          const ly = p.y - 24;
          g.ellipse(lx, ly, 11, 7)
            .fill(swatch.green.fill)
            .stroke({ width: 2.5, color: swatch.green.line })
            .moveTo(lx - 9, ly)
            .lineTo(lx + 10, ly)
            .stroke({ width: 2, color: swatch.green.line });
        }
        if (this.markedB.has(k)) {
          const fx = p.x + 32;
          const fy = p.y - 24;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            g.circle(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.5)
              .fill(swatch.orange.fill)
              .stroke({ width: 1.5, color: swatch.orange.line });
          }
          g.circle(fx, fy, 4).fill(swatch.yellow.fill);
        }
      }
      if (this.twinklePad === k) {
        g.circle(p.x, p.y, 54).stroke({ width: 6, color: swatch.yellow.fill });
      }
    }
  }

  update(dt: number) {
    this.clock += dt;
    const r = this.ripples.clear();
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.t += dt;
      if (ring.t > 0.6) {
        this.rings.splice(i, 1);
        continue;
      }
      r.circle(ring.x, ring.y, 18 + ring.t * 80).stroke({
        width: 4,
        color: swatch.white.fill,
        alpha: 1 - ring.t / 0.6,
      });
    }
    const glow = this.glow.clear();
    if (this.pulsePad > 0) {
      this.pulseT += dt;
      if (this.pulseT > 1.4) {
        this.pulsePad = 0;
      } else {
        const p = this.L.pads[this.pulsePad];
        glow
          .circle(p.x, p.y, 50 + 10 * Math.sin(this.pulseT * Math.PI * 3))
          .stroke({ width: 8, color: swatch.yellow.fill });
      }
    }
    if (this.glowing && !this.busy) {
      const p = this.L.pads[this.glowing];
      glow
        .circle(p.x, p.y, 54 + 4 * Math.sin(this.clock * 6))
        .stroke({ width: 8, color: swatch.yellow.fill });
    }
  }

  destroy() {
    this.destroyed = true;
  }
}
