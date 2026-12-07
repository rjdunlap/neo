import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  SPACE,
  SPACE_GROUND,
  UNIT,
  apartArt,
  bigArt,
  cardArt,
  checkArt,
  dotArt,
  handleArt,
  thingArt,
  thingIcon,
  trackArt,
} from './art';
import {
  BUCKETS,
  SPACE_FROM,
  SUN,
  WATER_FROM,
  ZoomRound,
  bucketsFor,
  factAt,
  fitLine,
  nearestStop,
  planRound,
  positionAt,
  row,
  thingAt,
  tickX,
  zoomLayout,
  type Box,
  type Bucket,
  type RowView,
  type ZoomLayout,
} from './logic';

/** A rising pentatonic step per stop from −2, so sliding out plays a little climbing tune and sliding in a falling one. */
const STEPS = [-3, -2, -1, 0, 2, 4, 7, 9, 12, 14, 15, 16, 17];
const step = (stop: number) => STEPS[stop + 2];
/** How the smaller thing of a pair is named in a question, and the bigger one, by the pair's smaller stop (−2 to 9). */
const SMALL: Record<number, string> = {
  [-2]: 'tiny living things',
  [-1]: 'red blood cells',
  0: 'pond swimmers',
  1: 'ants',
  2: 'grown-ups',
  3: 'blue whales',
  4: 'tallest mountains',
  5: 'Moons',
  6: 'Earths',
  7: 'Suns',
  8: "planets' paths",
  9: 'Milky Ways',
};
const BIG: Record<number, string> = {
  [-2]: 'a red blood cell',
  [-1]: 'a pond swimmer',
  0: 'a garden ant',
  1: 'a grown-up',
  2: 'a big blue whale',
  3: 'the tallest mountain',
  4: 'the Moon',
  5: 'the Earth',
  6: 'the Sun',
  7: "the planets' paths",
  8: 'our galaxy',
  9: 'all the space we can see',
};
const FIT_SECONDS = 1.5;
/** The pale band of water under the small stops. */
const WATER = 0xbfe6f0;

const nameLine = (stop: number) => `zoom.name.${factAt(stop).thing}` as LineId;
/** The comparison of pair `k`: numbered from the ant up, named by its things below it. */
const cmpLine = (k: number) =>
  (k >= 1 ? `zoom.cmp.${k}` : `zoom.cmp.${factAt(k).thing}-${factAt(k + 1).thing}`) as LineId;
const bucketLine = (b: Bucket) => `zoom.${b}` as LineId;

class ZoomWalk implements Game {
  readonly round: ZoomRound;
  private readonly backdrop: Backdrop;
  private l: ZoomLayout;
  /** The slider position, 1 (the ant) to 7 (the Sun), or 10 (all the galaxies we can see) at levels 4–5; from −2 (the
   * tiny living thing) at levels 6–7. */
  private readonly pos = { p: 1 };
  private rowNow: RowView | null = null;
  private lastStop = 1;

  private readonly scene = new Container();
  private readonly sceneMask = new Graphics();
  private readonly sky = new Graphics();
  private readonly things: Container[] = [];
  private readonly dots: Graphics[] = [];
  private readonly fitLayer = new Graphics();
  private readonly apart = apartArt();
  private readonly big = bigArt();
  private readonly sceneHit = new Container();

  private controls = new Container();
  private handle: Container | null = null;
  private drag: DragHandle | null = null;
  private cards: Container[] = [];
  private checkBtn: Container | null = null;
  private readonly glow = new Graphics();

  private fit: { k: number; t: number } | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private sliding = false;
  private saidSpace = false;
  private saidBig = false;
  private saidSmall = false;
  /** Level 3: the right card pulses from Show a hint until the pair is done. */
  private hintPulse = false;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.round = new ZoomRound(planRound(ctx.level, () => ctx.rng.next()));
    this.l = zoomLayout(ctx.view, this.round.level)!;
    this.backdrop = new Backdrop(
      { sky: [0xc8f0ec, 0xfff6e0], hills: [0xa9e0d6, 0xc5e7a8], horizon: 0.9, clouds: 2, seed: 731 },
      ctx.view,
    );
    for (let stop = this.round.first; stop <= this.round.last; stop++) {
      const t = thingArt(factAt(stop).thing);
      t.eventMode = 'none';
      this.things.push(t);
      const d = dotArt(false);
      d.eventMode = 'none';
      this.dots.push(d);
    }
    this.fitLayer.eventMode = 'none';
    this.apart.eventMode = 'none';
    this.big.eventMode = 'none';
    this.sky.eventMode = 'none';
    this.scene.addChild(
      this.sky,
      ...this.things,
      ...this.dots,
      this.fitLayer,
      this.apart,
      this.big,
      this.sceneHit,
    );
    this.scene.mask = this.sceneMask;
    onTap(this.sceneHit, (e) => this.tapScene(e));
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.sceneMask, this.scene, this.controls, this.glow);
    this.pos.p = this.round.startStop;
    this.lastStop = nearestStop(this.pos.p);
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.level,
      p: this.pos.p,
      stop: nearestStop(this.pos.p),
      stops: r.stops,
      first: r.first,
      goal: r.mode === 'walk' ? r.goal : null,
      pair: r.mode !== 'walk' ? r.pair : null,
      pairs: r.plan.pairs,
      index: r.index,
      answer: r.mode !== 'walk' ? r.answer : null,
      pick: r.pick,
      misses: r.misses,
      hints: r.hints,
      glowing: r.glowing,
      busy: this.busy,
      finished: this.finished,
    };
  }

  start() {
    void this.begin();
  }

  /** A start already past the Moon says the side-by-side line (and past the Sun the drawn-big one) first. */
  private async begin() {
    const at = this.round.startStop;
    if (at >= SPACE_FROM || at <= WATER_FROM) await this.rest(at);
    if (this.gone) return;
    void this.instruct();
  }

  private instruct() {
    const r = this.round;
    if (r.mode === 'walk')
      return this.ctx.instruct(
        r.level === 4 ? 'zoom.instruct.past' : r.way < 0 ? 'zoom.instruct.in' : 'zoom.intro',
      );
    const k = r.pair;
    const vars = { small: SMALL[k], big: BIG[k], along: factAt(k + 1).axis === 'round' ? 'across' : 'along' };
    return this.ctx.instruct(r.mode === 'guess' ? 'zoom.instruct.guess' : 'zoom.instruct.check', vars);
  }

  destroy() {
    this.gone = true;
    this.drag?.destroy();
  }

  // ---- the slider ----

  /** The handle glides to a slider position; resolves when it is there. */
  private async glide(p: number, duration = 0.45) {
    this.ctx.tw.kill(this.pos);
    await this.ctx.tw.to(this.pos, { p }, { duration, ease: ease.inOutSine });
  }

  /** The handle came to rest at a stop. */
  private async rest(stop: number) {
    this.round.rest(stop);
    if (stop >= SPACE_FROM && !this.saidSpace && !this.dead) {
      this.saidSpace = true;
      await this.ctx.say('zoom.side-by-side');
    }
    if (stop <= WATER_FROM && !this.saidSmall && !this.dead) {
      this.saidSmall = true;
      await this.ctx.say('zoom.side-by-side.small');
    }
    if (stop > SUN && !this.saidBig && !this.dead) {
      this.saidBig = true;
      await this.ctx.say('zoom.drawn-big');
    }
  }

  private async glideToStop(stop: number) {
    if (this.dead || this.busy) return;
    sfx.whoosh();
    await this.glide(stop);
    if (this.gone) return;
    void this.rest(stop);
  }

  /** A tick crossed: a rising note going out, a falling one coming back. */
  private crossTicks() {
    const s = nearestStop(this.pos.p);
    if (s === this.lastStop) return;
    sfx.bell(step(s), 0.22);
    this.lastStop = s;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n || n.destroyed) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack }).then(() => {
      if (!n.destroyed) n.scale.set(1);
    });
  }

  private tapScene(e: FederatedPointerEvent) {
    if (this.dead || this.busy || this.sliding || !this.rowNow) return;
    const at = this.scene.toLocal(e.global);
    const stop = thingAt(this.rowNow, at.x, at.y);
    if (stop === null) return;
    void this.tapThing(stop);
  }

  private async tapThing(stop: number) {
    const r = this.round;
    const here = nearestStop(this.pos.p);
    sfx.pop(step(stop));
    this.bob(stop);
    if (r.tapThing(stop, here)) {
      this.busy = true;
      sfx.tada();
      await this.ctx.say(r.level === 4 ? 'zoom.sky-end' : r.way < 0 ? 'zoom.tiny-end' : 'zoom.sun-end');
      if (this.gone) return;
      await this.ctx.tw.wait(1);
      if (this.gone) return;
      this.finished = true;
      this.ctx.finish({ misses: r.misses, hints: r.hints });
      return;
    }
    await this.ctx.say(nameLine(stop));
    if (this.gone || stop <= r.first) return;
    void this.ctx.say(cmpLine(stop - 1));
  }

  private bob(stop: number) {
    const t = this.things[stop - this.round.first];
    const y = t.y;
    this.ctx.tw.kill(t);
    void this.ctx.tw.to(t, { y: y - 10 }, { duration: 0.12, ease: ease.outQuad }).then(() => {
      if (!t.destroyed) void this.ctx.tw.to(t, { y }, { duration: 0.18, ease: ease.inQuad });
    });
  }

  private tapCard(b: Bucket, i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    this.press(this.cards[i]);
    if (r.mode === 'guess') {
      const k = r.pair;
      const shown = r.shown;
      const out = r.guess(b);
      if (out.kind === 'none') return;
      sfx.bell(9, 0.25);
      void this.ctx.say(bucketLine(b));
      void this.showPair(k, out.answer, !shown, out.last);
      return;
    }
    r.choose(b);
    sfx.pop(STEPS[i * 2 + 3]);
    void this.ctx.say(bucketLine(b));
    this.buildControls();
  }

  private tapCheck() {
    if (this.dead || this.busy) return;
    const r = this.round;
    this.press(this.checkBtn);
    const k = r.pair;
    const out = r.check();
    if (out.kind === 'none') return;
    if (out.kind === 'nopick') return void this.ctx.say('zoom.pick');
    if (out.kind === 'wrong') {
      sfx.boing();
      this.buildControls();
      void this.wrong(k, out.answer);
      return;
    }
    sfx.bell(12, 0.28);
    this.hintPulse = false;
    void this.showPair(k, out.answer, this.fit?.k !== k, out.last);
  }

  private async wrong(k: number, answer: Bucket) {
    this.busy = true;
    await this.ctx.say('zoom.lets-see');
    if (this.gone) return;
    await this.runFit(k);
    if (this.gone) return;
    await this.ctx.say(cmpLine(k));
    if (this.gone) return;
    this.busy = false;
    this.buildControls();
    await this.ctx.say(bucketLine(answer));
  }

  /** A pair's answer: the copies line up (unless they already did), the comparison, then the next pair or the end. */
  private async showPair(k: number, answer: Bucket, run: boolean, last: boolean) {
    this.busy = true;
    if (run) {
      await this.runFit(k);
      if (this.gone) return;
    }
    sfx.sparkle();
    await this.ctx.say(cmpLine(k));
    if (this.gone) return;
    await this.ctx.say(bucketLine(answer));
    if (this.gone) return;
    await this.ctx.tw.wait(0.4);
    if (this.gone) return;
    this.fit = null;
    if (last) return this.finishRound();
    // The next pair: the handle glides to its bigger thing.
    this.buildControls();
    await this.glide(this.round.pair + 1, 0.8);
    if (this.gone) return;
    await this.rest(this.round.pair + 1);
    if (this.gone) return;
    this.busy = false;
    this.buildControls();
    void this.instruct();
  }

  private async finishRound() {
    this.finished = true;
    sfx.tada();
    const back = this.pos.p;
    await this.glide(this.round.endStop, 1);
    if (this.gone) return;
    await this.glide(back, 1);
    if (this.gone) return;
    // Level 5 runs past the Sun to all the galaxies we can see; level 7 down to the tiny living thing.
    const r = this.round;
    await this.ctx.say(r.way < 0 ? 'zoom.done.small' : r.last > SUN ? 'zoom.done.sky' : 'zoom.done');
    if (this.gone) return;
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  /** The copies of the pair's smaller thing line up along the bigger one, over 1.5 s, at the bigger one's stop. */
  private async runFit(k: number) {
    if (Math.abs(this.pos.p - (k + 1)) > 1e-3) {
      await this.glide(k + 1, 0.6);
      if (this.gone) return;
    }
    this.fit = { k, t: 0 };
    const f = this.fit;
    sfx.whoosh();
    await this.ctx.tw.to(f, { t: 1 }, { duration: FIT_SECONDS, ease: ease.linear });
  }

  /** The pause sheet's Show a hint: counted once per pair (once per round when walking); asking again repeats it free. */
  askForHint() {
    if (this.dead || this.busy) return;
    const r = this.round;
    r.takeHint();
    if (r.mode === 'walk') {
      const help = r.helpFor(this.pos.p);
      void this.ctx.say(r.way < 0 ? 'zoom.hint.slide.in' : 'zoom.hint.slide');
      if (help && 'stop' in help) void this.glideToStop(help.stop);
      return;
    }
    if (r.mode === 'guess') {
      // The copies line up without a guess; her next guess moves on.
      const k = r.pair;
      this.busy = true;
      void this.runFit(k).then(async () => {
        if (this.gone) return;
        await this.ctx.say(cmpLine(k));
        if (this.gone) return;
        this.busy = false;
      });
      return;
    }
    this.hintPulse = true;
    void this.ctx.say('zoom.hint');
  }

  /** Start again: the handle back to where this round's part began; tries keep counting. */
  restart() {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (r.mode !== 'walk') r.pick = null;
    this.buildControls();
    void this.glideToStop(r.mode === 'walk' ? r.startStop : r.pair + 1);
  }

  // ---- drawing ----

  resize(view: View) {
    this.l = zoomLayout(view, this.round.level) ?? this.l;
    this.backdrop.resize(view);
    const s = this.l.scene;
    this.sceneMask.clear().roundRect(s.x, s.y, s.w, s.h, 28).fill(0xffffff);
    this.sceneHit.hitArea = new Rectangle(s.x, s.y, s.w, s.h);
    this.buildControls();
    this.drawScene();
  }

  private buildControls() {
    const old = this.controls;
    const idx = this.ctx.stage.getChildIndex(old);
    this.drag?.destroy();
    this.drag = null;
    // A drag cut short by the rebuild never reaches onDrop.
    this.sliding = false;
    this.controls = new Container();
    this.ctx.stage.addChildAt(this.controls, idx);
    old.destroy({ children: true });
    const l = this.l;
    const ticks = Array.from({ length: l.stops }, (_, i) => tickX(l, l.first + i));

    // The track, with a tiny picture of each stop's thing under its tick. A tap on it glides the handle to that tick.
    const track = new Container();
    track.addChild(trackArt(l.track.x0, l.track.x1, ticks));
    track.position.set(0, l.track.y);
    track.hitArea = new Rectangle(l.track.x0 - 60, -60, l.track.x1 - l.track.x0 + 120, 120);
    onTap(track, (e) => {
      if (this.dead || this.busy) return;
      const at = track.toLocal(e.global);
      void this.glideToStop(nearestStop(positionAt(l, at.x)));
    });
    this.controls.addChild(track);
    ticks.forEach((x, i) => {
      const s = factAt(l.first + i);
      const icon = thingIcon(s.thing, 34, s.aspect);
      icon.eventMode = 'none';
      icon.position.set(x, l.track.y - 80);
      this.controls.addChild(icon);
    });

    const handle = new Container();
    handle.addChild(handleArt(l.handle, false));
    handle.hitArea = new Rectangle(-l.handle / 2, -l.handle / 2, l.handle, l.handle);
    handle.position.set(this.handleX(), l.track.y);
    this.handle = handle;
    this.controls.addChild(handle);
    this.drag = draggable(handle, this.ctx.tw, {
      lift: 0,
      keepGrab: true,
      onPick: () => {
        if (this.dead || this.busy) return;
        this.ctx.tw.kill(this.pos);
        this.sliding = true;
        handle.removeChildren().forEach((c) => c.destroy());
        handle.addChild(handleArt(l.handle, true));
      },
      onMove: (x) => {
        if (this.dead || this.busy) return void handle.position.set(this.handleX(), l.track.y);
        this.pos.p = positionAt(l, x);
        handle.position.set(this.handleX(), l.track.y);
      },
      onDrop: (x) => {
        this.sliding = false;
        if (!handle.destroyed) {
          handle.removeChildren().forEach((c) => c.destroy());
          handle.addChild(handleArt(l.handle, false));
          handle.position.set(this.handleX(), l.track.y);
        }
        if (this.dead || this.busy) return true;
        const stop = nearestStop(positionAt(l, x));
        void this.glide(stop, 0.2).then(() => void (!this.gone && this.rest(stop)));
        return true;
      },
    });

    if (this.round.mode !== 'walk') {
      const r = this.round;
      this.cards = bucketsFor(r.level).map((b, i) => {
        const box = l.cards[i];
        const n = new Container();
        n.addChild(cardArt(b, box.w, box.h, r.mode === 'check' && r.pick === b));
        n.position.set(box.x, box.y);
        n.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
        onTap(n, () => this.tapCard(b, i));
        this.controls.addChild(n);
        return n;
      });
    }
    if (l.check) {
      const b = l.check;
      const n = new Container();
      n.addChild(checkArt(b.w, !!this.round.pick));
      n.position.set(b.x, b.y);
      n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      onTap(n, () => this.tapCheck());
      this.controls.addChild(n);
      this.checkBtn = n;
    }
  }

  private handleX() {
    const l = this.l;
    return tickX(l, this.pos.p);
  }

  /** Places the things at the slider position: cheap, so it runs every frame. */
  private drawScene() {
    const s = this.l.scene;
    const p = this.pos.p;
    const r = row(s, p, this.round.last, this.round.first);
    this.rowNow = r;
    const space = Math.min(1, Math.max(0, p - (SPACE_FROM - 1)));
    // From the pond swimmer down, the ground is a pale band of water.
    const water = Math.min(1, Math.max(0, WATER_FROM + 1 - p));
    this.sky.clear();
    this.sky.rect(s.x, s.y, s.w, s.h).fill(0xd9f0fb);
    if (space > 0) this.sky.rect(s.x, s.y, s.w, s.h).fill({ color: SPACE, alpha: space });
    for (let i = 0; i < 26 * space; i++) {
      const sx = s.x + ((i * 97.3) % s.w);
      const sy = s.y + ((i * 53.7) % (s.h * 0.7));
      this.sky.circle(sx, sy, 2).fill({ color: 0xfff6d0, alpha: 0.6 * space });
    }
    this.sky
      .rect(s.x, r.ground, s.w, s.y + s.h - r.ground)
      .fill(space >= 1 ? SPACE_GROUND : space > 0 ? 0x6f8f5f : 0x9fd27f);
    if (space > 0 && space < 1)
      this.sky.rect(s.x, r.ground, s.w, s.y + s.h - r.ground).fill({ color: SPACE_GROUND, alpha: space });
    if (water > 0)
      this.sky.rect(s.x, r.ground, s.w, s.y + s.h - r.ground).fill({ color: WATER, alpha: water });

    r.things.forEach((t, i) => {
      const art = this.things[i];
      const dot = this.dots[i];
      // Off the scene by a long way: hidden, so huge shapes never draw.
      const off = t.left > s.x + s.w + 10 || t.left + t.w < s.x - 10;
      art.visible = !t.dot && !off;
      dot.visible = t.dot && !off;
      if (t.dot) {
        dot.position.set(t.left + 2, t.bottom - 6);
        dot.tint = space > 0.5 ? 0xffffff : 0xffffff;
      } else {
        this.ctx.tw.kill(art);
        art.scale.set(t.size / UNIT);
        // A bigger thing still coming into view is a pale peek, so the one she is looking at stays clear.
        art.alpha = t.stop > nearestStop(p) ? 0.35 : 1;
        art.position.set(t.left, t.bottom);
      }
    });

    // The side-by-side badge sits over the round bodies once they are in view; past the Sun the drawn-big frame
    // (a magnifier, no words) takes its place.
    const past = p > SUN + 0.5;
    this.apart.visible = (space >= 1 && !past) || water >= 1;
    this.apart.position.set(s.x + s.w - 70, s.y + 40);
    this.big.visible = past;
    this.big.position.set(s.x + s.w - 70, s.y + 48);

    this.drawFit(r);
  }

  private drawFit(r: RowView) {
    const g = this.fitLayer;
    g.clear();
    const f = this.fit;
    if (!f) return;
    const big = r.things[f.k + 1 - this.round.first];
    const line = fitLine(f.k, this.l.scene.h);
    const axis = factAt(f.k + 1).axis;
    const len = axis === 'up' ? big.h : big.w;
    const shown = len * f.t;
    const color =
      f.k === -2
        ? 0x9fd8c8
        : f.k === -1
          ? 0xe0605a
          : f.k === 0
            ? 0xe7f3c8
            : f.k === 1
              ? 0x4a3530
              : f.k === 2
                ? swatch.orange.fill
                : f.k === 3
                  ? 0x6f93c9
                  : f.k === 4
                    ? 0x9a8fb4
                    : f.k === 5
                      ? 0xd8d6d0
                      : swatch.blue.fill;
    const line2 = f.k === 5 ? 0x9c9a92 : 0x2b2b3a;
    // Where the copies run: up beside a standing thing, along above the whale, across the middle of a round body.
    const start =
      axis === 'up'
        ? { x: big.left + big.w + 16, y: big.bottom }
        : axis === 'round'
          ? { x: big.left, y: big.bottom - big.h / 2 }
          : { x: big.left, y: big.bottom - big.h - 14 };
    const at = (d: number) =>
      axis === 'up' ? { x: start.x, y: start.y - d } : { x: start.x + d, y: start.y };
    if (line.strip) {
      // A fine ticked strip, never counted aloud.
      const a = at(0);
      const b = at(shown);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 8, color, cap: 'round' });
      for (let d = 6; d < shown; d += 6) {
        const p = at(d);
        if (axis === 'up') g.moveTo(p.x - 6, p.y).lineTo(p.x + 6, p.y);
        else g.moveTo(p.x, p.y - 6).lineTo(p.x, p.y + 6);
      }
      g.stroke({ width: 1.5, color: line2, alpha: 0.7 });
      return;
    }
    const n = Math.min(line.copies, Math.ceil(shown / line.each - 1e-6));
    for (let i = 0; i < n; i++) {
      const c = at(line.each * (i + 0.5));
      const e = line.each;
      if (factAt(f.k).axis === 'round') {
        g.circle(c.x, c.y, e / 2 - 1)
          .fill({ color, alpha: 0.9 })
          .stroke({ width: 3, color: line2 });
      } else if (axis === 'up') {
        g.roundRect(c.x - e * 0.3, c.y - e / 2 + 1, e * 0.6, e - 2, e * 0.2)
          .fill(color)
          .stroke({ width: 1.5, color: line2 });
      } else {
        g.roundRect(c.x - e / 2 + 1, c.y - e * 0.3, e - 2, e * 0.6, e * 0.25)
          .fill(color)
          .stroke({ width: 1.5, color: line2 });
      }
    }
  }

  update(dt: number) {
    this.clock += dt;
    if (this.handle && !this.handle.destroyed && !this.sliding)
      this.handle.position.set(this.handleX(), this.l.track.y);
    this.crossTicks();
    this.drawScene();
    this.glow.clear();
    if (this.dead || this.busy || this.round.mode === 'walk') return;
    const r = this.round;
    if (!(r.glowing || this.hintPulse)) return;
    const b = this.l.cards[BUCKETS.indexOf(r.answer)];
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glow
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 28)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  // ---- the ghost finger ----

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Walking, slides a stop at a time toward the goal, then taps its thing; otherwise taps the right card (then the tick). */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy || this.sliding || !this.handle || this.handle.destroyed) return null;
    const r = this.round;
    if (r.mode === 'walk') {
      const here = nearestStop(this.pos.p);
      if (Math.abs(this.pos.p - here) > 1e-3) return null;
      if (here !== r.goal) {
        const to = this.controls.toGlobal({ x: tickX(this.l, here + r.way), y: this.l.track.y });
        const local = this.controls.toLocal(to);
        return {
          drag: { on: this.handle, x: 0, y: 0 },
          to: { on: this.controls, x: local.x, y: local.y },
          lift: 0,
          pause: 0.4,
        };
      }
      const last = this.rowNow?.touch.find((t) => t.stop === r.goal);
      if (!last) return null;
      return { tap: { on: this.sceneHit, x: last.box.x, y: last.box.y }, pause: 1 };
    }
    const help = r.helpFor(this.pos.p);
    if (!help) return null;
    if ('check' in help) return this.checkBtn ? { tap: { on: this.checkBtn }, pause: 1.2 } : null;
    if ('card' in help) {
      const i = BUCKETS.indexOf(help.card);
      const n = this.cards[i];
      return n && !n.destroyed ? { tap: { on: n }, pause: r.mode === 'check' ? 0.8 : 1.2 } : null;
    }
    return null;
  }

  /** For a scripted play: a box in stage units. */
  boxOf(what: 'handle' | 'check' | Bucket | number): Box | null {
    const l = this.l;
    if (what === 'handle') return { x: this.handleX(), y: l.track.y, w: l.handle, h: l.handle };
    if (what === 'check') return l.check;
    if (typeof what === 'number') return this.rowNow?.touch.find((t) => t.stop === what)?.box ?? null;
    return l.cards[BUCKETS.indexOf(what)] ?? null;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new ZoomWalk(ctx);
