// Moon Window levels 5–6, Linked views (docs/definitions/moon-window-linked-views.md): level 5 puts the missing Moon back
// in a strip of five views; level 6 moves the Moon round the Earth until the window shows the asked-for Moon.
import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  checkArt,
  drawLitOutline,
  drawMoon,
  drawWall,
  frameArt,
  modelMoonArt,
  openStopArt,
  orbitArt,
  questionArt,
  replayArt,
  shutterArt,
  sunArt,
  windowArt,
} from './art';
import {
  AMOUNT_WORDS,
  amountOf,
  center,
  gapStop,
  orbitBoards,
  orbitPoint,
  OrbitRound,
  pathTo,
  RecordRound,
  recordStrips,
  STOPS,
  viewLine,
  windowLayout,
  type Box,
  type Strip,
  type WindowLayout,
} from './logic';

const STARS = [
  { x: -0.62, y: -0.48 },
  { x: 0.58, y: -0.62 },
  { x: 0.7, y: 0.4 },
  { x: -0.5, y: 0.66 },
  { x: 0.1, y: -0.82 },
  { x: -0.82, y: 0.08 },
];

/** What both linked levels share: the wall, the window with its Moon, shutter and lit outline, the glow and the end. */
export abstract class Linked implements Game {
  misses = 0;
  hints = 0;
  busy = false;
  finished = false;
  readonly unasked = false;
  hintLabel = 'Show a hint';
  protected layout: WindowLayout;
  protected view: View;
  protected demoReplayed = false;
  protected readonly wall = new Graphics();
  protected readonly windowNode = new Container();
  protected readonly moon = new Graphics();
  protected readonly outline = new Graphics();
  protected readonly shutter: Graphics;
  protected readonly glow = new Graphics();
  private clock = 0;

  constructor(protected readonly ctx: GameContext) {
    this.view = ctx.view;
    this.layout =
      windowLayout(ctx.view, ctx.level) ?? windowLayout({ w: 1024, h: 768, scale: 1 }, ctx.level)!;
    ctx.stage.addChild(this.wall);
    const d = this.layout.window.w;
    this.shutter = shutterArt(d / 2);
    this.shutter.alpha = 0;
    this.windowNode.addChild(windowArt(d, STARS), this.moon, this.outline, this.shutter);
    this.windowNode.eventMode = 'none';
    ctx.stage.addChild(this.windowNode);
    this.glow.eventMode = 'none';
  }

  abstract start(): void;
  abstract autotouch(): TouchIntent | null;
  abstract askForHint(): void;
  protected abstract place(): void;
  protected abstract drawGlow(): void;

  /** Guided first play: the demonstration's free replay is skipped, so the hand shows the next real step. */
  showMove(): TouchIntent | null {
    const was = this.demoReplayed;
    this.demoReplayed = true;
    const move = this.autotouch();
    this.demoReplayed = was;
    return move;
  }

  protected button(
    box: Box,
    color: 'purple' | 'green' | 'yellow' | 'blue',
    art: Container,
    onPress: () => void,
  ) {
    const node = new Container();
    node.addChild(tile(box.w, box.h, color), art);
    node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    onTap(node, () => {
      this.squash(node);
      onPress();
    });
    this.ctx.stage.addChild(node);
    return node;
  }

  /** Immediate touch-down feedback on any target. */
  protected squash(node: Container) {
    sfx.tick();
    if (this.ctx.tw.busy(node.scale)) return;
    void this.ctx.tw
      .to(node.scale, { x: 1.08, y: 1.08 }, { duration: 0.1 })
      .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack }));
  }

  protected sparkle(x: number, y: number) {
    sfx.sparkle();
    this.ctx.particles.burst(x, y, {
      kind: 'ring',
      colors: [swatch.yellow.light, swatch.white.fill],
      count: 10,
      speed: [40, 110],
      gravity: -20,
      life: [0.5, 0.9],
    });
  }

  protected ring(g: Graphics, b: Box) {
    g.roundRect(b.x - 12, b.y - 12, b.w + 24, b.h + 24, 30).stroke({ width: 8, color: swatch.yellow.line });
  }

  protected async finishWith(
    line:
      | 'moonwindow5.done'
      | 'moonwindow6.done'
      | 'moonwindow7.done'
      | 'moonwindow8.done'
      | 'moonwindow9.done'
      | 'moonwindow10.done',
  ) {
    this.finished = true;
    this.glow.clear();
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say(line);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  resize(v: View) {
    this.view = v;
    this.layout = windowLayout(v, this.ctx.level) ?? this.layout;
    drawWall(this.wall, v.w, v.h);
    const w = center(this.layout.window);
    this.windowNode.position.set(w.x, w.y);
    this.place();
    this.drawGlow();
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
  }

  destroy() {}
}

// Level 5, Our record ------------------------------------------------------------------------------------------------

interface Card {
  node: Container;
  moon: Graphics;
  k: number;
}

export class RecordGame extends Linked {
  readonly round: RecordRound;
  readonly frames: Container[] = [];
  private readonly frameMoons: Graphics[] = [];
  private readonly question: Graphics;
  readonly cards: Card[] = [];
  readonly replay: Container;
  private readonly windowQuestion: Graphics;

  constructor(ctx: GameContext) {
    super(ctx);
    const strips = recordStrips(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new RecordRound(ctx.demo ? strips.slice(0, 1) : strips);
    const R = this.layout.record!;
    this.windowQuestion = questionArt(this.layout.moonR);
    this.windowNode.addChildAt(this.windowQuestion, 2);
    for (let i = 0; i < R.frames.length; i++) {
      const node = new Container();
      const moon = new Graphics();
      node.addChild(tile(R.frames[i].w, R.frames[i].h), frameArt(R.frameMoonR), moon);
      node.hitArea = new Rectangle(-R.frames[i].w / 2, -R.frames[i].h / 2, R.frames[i].w, R.frames[i].h);
      onTap(node, () => this.tapFrame(i));
      ctx.stage.addChild(node);
      this.frames.push(node);
      this.frameMoons.push(moon);
    }
    this.question = questionArt(R.frameMoonR);
    this.replay = this.button(R.replay, 'purple', replayArt(false), () => void this.watchAgain());
    for (let i = 0; i < 3; i++) {
      const b = R.cards[i];
      const node = new Container();
      const moon = new Graphics();
      node.addChild(tile(b.w, b.h), frameArt(R.cardMoonR), moon);
      node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      onTap(node, () => this.tapCard(i));
      ctx.stage.addChild(node);
      this.cards.push({ node, moon, k: 0 });
    }
    ctx.stage.addChild(this.glow);
    this.showStrip();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.ctx.instruct('moonwindow5.instruct'));
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
    if (!this.demoReplayed) {
      this.demoReplayed = true;
      return { tap: { on: this.replay } };
    }
    return { tap: { on: this.cards[this.round.hintFor()].node } };
  }

  askForHint() {
    if (this.finished || this.busy || this.round.finished) return;
    this.round.ask();
    this.hints = this.round.hints;
    this.drawGlow();
    void this.ctx.say('moonwindow.hint');
  }

  private showStrip() {
    const st = this.round.board;
    const R = this.layout.record!;
    st.stops.forEach((k, i) => {
      const m = this.frameMoons[i];
      if (i === st.gap) {
        m.clear();
        this.frames[i].addChild(this.question);
      } else drawMoon(m, k, R.frameMoonR);
    });
    this.cards.forEach((c, i) => {
      c.k = st.cards[i];
      drawMoon(c.moon, c.k, R.cardMoonR);
      c.node.alpha = 1;
      c.node.scale.set(1);
    });
    this.showInWindow(null);
  }

  /** The window shows a view, or the question shape for the gap (`null`). */
  private showInWindow(k: number | null) {
    this.windowQuestion.visible = k === null;
    if (k === null) this.moon.clear();
    else drawMoon(this.moon, k, this.layout.moonR);
    this.outline.clear();
  }

  /** A frame replays its line (the gap asks); never counted. */
  private tapFrame(i: number) {
    this.squash(this.frames[i]);
    if (this.busy || this.finished || this.round.finished) return;
    const st = this.round.board;
    if (i === st.gap) {
      this.showInWindow(null);
      void this.ctx.say('moonwindow5.gap');
    } else {
      this.showInWindow(st.stops[i]);
      void this.ctx.say(viewLine(st.stops[i]));
    }
  }

  /** Watch again: the strip plays through the window from the first frame; free. */
  private async watchAgain() {
    if (this.busy || this.finished || this.round.finished) return;
    this.busy = true;
    const st = this.round.board;
    for (let i = 0; i < st.stops.length; i++) {
      await this.ctx.tw.to(this.shutter, { alpha: 1 }, { duration: 0.18, ease: ease.inQuad });
      this.showInWindow(i === st.gap ? null : st.stops[i]);
      this.frames[i].scale.set(1.1);
      await this.ctx.tw.to(this.shutter, { alpha: 0 }, { duration: 0.22, ease: ease.outQuad });
      sfx.bell(3 + i, 0.15);
      await this.ctx.say(i === st.gap ? 'moonwindow5.gap' : viewLine(st.stops[i]));
      this.frames[i].scale.set(1);
    }
    this.busy = false;
  }

  private tapCard(i: number) {
    const card = this.cards[i];
    this.squash(card.node);
    if (this.busy || this.finished || this.round.finished) return;
    const out = this.round.place(i);
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    this.busy = true;
    void (out === 'wrong' ? this.miss(card) : this.right(card));
  }

  /** The gap frame's center, where a card flies, and the scale that fits it there. */
  private gapSpot(st: Strip) {
    const R = this.layout.record!;
    const f = R.frames[st.gap];
    return { ...center(f), s: R.frameMoonR / R.cardMoonR };
  }

  private async miss(card: Card) {
    const st = this.round.board;
    const home = { x: card.node.x, y: card.node.y };
    const spot = this.gapSpot(st);
    await this.ctx.tw.to(card.node, { x: spot.x, y: spot.y }, { duration: 0.35, ease: ease.outQuad });
    await this.ctx.tw.to(card.node.scale, { x: spot.s, y: spot.s }, { duration: 0.15 });
    sfx.boing();
    await this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.15 });
    await this.ctx.tw.to(card.node, home, { duration: 0.35, ease: ease.outQuad });
    this.drawGlow();
    this.busy = false;
    await this.ctx.say('moonwindow5.miss', {
      has: AMOUNT_WORDS[amountOf(card.k)],
      before: AMOUNT_WORDS[amountOf(st.stops[st.gap - 1])],
      after: AMOUNT_WORDS[amountOf(st.stops[st.gap + 1])],
    });
  }

  private async right(card: Card) {
    const st = this.round.boards[this.round.index - 1];
    const spot = this.gapSpot(st);
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    await this.ctx.tw.to(card.node, { x: spot.x, y: spot.y }, { duration: 0.4, ease: ease.inOutSine });
    await this.ctx.tw.to(card.node.scale, { x: spot.s, y: spot.s }, { duration: 0.15 });
    this.sparkle(spot.x, spot.y);
    this.question.removeFromParent();
    drawMoon(this.frameMoons[st.gap], gapStop(st), this.layout.record!.frameMoonR);
    this.showInWindow(gapStop(st));
    card.node.alpha = 0;
    await this.ctx.say(viewLine(gapStop(st)));
    if (this.round.finished) return void this.end();
    await this.ctx.tw.wait(0.3);
    this.showStrip();
    this.place();
    this.drawGlow();
    this.busy = false;
    void this.ctx.instruct('moonwindow5.instruct');
  }

  /** The whole strip lights frame by frame once, then the round ends. */
  private async end() {
    this.finished = true;
    for (const f of this.frames) {
      sfx.bell(5, 0.12);
      await this.ctx.tw.to(f.scale, { x: 1.12, y: 1.12 }, { duration: 0.14 });
      await this.ctx.tw.to(f.scale, { x: 1, y: 1 }, { duration: 0.16 });
    }
    await this.finishWith('moonwindow5.done');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.question.removeFromParent();
    this.round.restart();
    this.misses = this.round.misses;
    this.showStrip();
    this.place();
    this.drawGlow();
  }

  protected place() {
    const R = this.layout.record!;
    this.frames.forEach((f, i) => f.position.set(...xy(center(R.frames[i]))));
    this.replay.position.set(...xy(center(R.replay)));
    this.cards.forEach((c, i) => {
      if (!this.ctx.tw.busy(c.node)) c.node.position.set(...xy(center(R.cards[i])));
    });
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || !this.round.glowing) return;
    this.ring(g, this.layout.record!.cards[this.round.hintFor()]);
  }
}

// Level 6, Make this view --------------------------------------------------------------------------------------------

const EARTH_R = 46;
const MODEL_MOON_R = 34;

export class OrbitGame extends Linked {
  readonly round: OrbitRound;
  private readonly picture = new Container();
  private readonly sight = new Graphics();
  readonly stops: Container[] = [];
  private readonly rings: Graphics[] = [];
  readonly modelMoon: Graphics;
  readonly earth = new Container();
  readonly sun: Container;
  readonly request: Container;
  private readonly requestMoon = new Graphics();
  private readonly requestOutline = new Graphics();
  readonly check: Container;
  private readonly checkMoon = new Graphics();
  readonly goRound: Container;
  /** Go round is offered once a view has been made, and not on the shut-window board until it is made. */
  private made = false;
  /** The Moon's angle on the path, in stops (fractional while it glides). */
  private readonly pos = { k: 0 };

  constructor(ctx: GameContext) {
    super(ctx);
    const boards = orbitBoards(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new OrbitRound(ctx.demo ? boards.slice(0, 1) : boards);
    const O = this.layout.orbit!;
    this.picture.addChild(orbitArt(O.R, EARTH_R), this.sight);
    this.picture.eventMode = 'passive';
    ctx.stage.addChild(this.picture);
    this.earth.hitArea = new Rectangle(-O.earthBox.w / 2, -O.earthBox.h / 2, O.earthBox.w, O.earthBox.h);
    onTap(this.earth, () => this.tapSun(this.earth));
    this.picture.addChild(this.earth);
    this.sun = this.button(O.sun, 'yellow', sunArt(O.sun.w - 10, O.sun.h - 20), () => this.tapSun());
    this.sun.removeChildAt(0).destroy();
    for (let k = 0; k < STOPS; k++) {
      const node = new Container();
      const ring = openStopArt(MODEL_MOON_R + 12);
      node.addChild(ring);
      node.hitArea = new Rectangle(-O.stops[k].w / 2, -O.stops[k].h / 2, O.stops[k].w, O.stops[k].h);
      onTap(node, () => this.tapStop(k));
      this.picture.addChild(node);
      this.stops.push(node);
      this.rings.push(ring);
    }
    this.modelMoon = modelMoonArt(MODEL_MOON_R);
    this.modelMoon.eventMode = 'none';
    this.picture.addChild(this.modelMoon);
    const reqArt = new Container();
    reqArt.addChild(frameArt(60), this.requestMoon, this.requestOutline);
    this.request = this.button(O.request, 'yellow', reqArt, () => this.sayRequest());
    const chk = new Container();
    this.checkMoon.position.set(-36, -34);
    chk.addChild(this.checkMoon, checkArt());
    this.check = this.button(O.check, 'green', chk, () => void this.pressCheck());
    this.goRound = this.button(O.replay, 'purple', replayArt(true), () => void this.goAround());
    ctx.stage.addChild(this.glow);
    this.showBoard();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.sayRequest());
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
    if (this.goRound.visible && !this.demoReplayed) {
      this.demoReplayed = true;
      return { tap: { on: this.goRound } };
    }
    const t = this.round.hintFor();
    return this.round.at === t ? { tap: { on: this.check } } : { tap: { on: this.stops[t] } };
  }

  askForHint() {
    if (this.finished || this.busy || this.round.finished) return;
    this.round.ask();
    this.hints = this.round.hints;
    this.drawGlow();
    void this.ctx.say('moonwindow.hint');
  }

  private get shut() {
    return !this.round.finished && this.round.board.predict;
  }

  private showBoard() {
    const b = this.round.board;
    this.stops.forEach((s, k) => {
      const open = b.open.includes(k);
      s.visible = open;
      s.eventMode = open ? 'static' : 'none';
    });
    this.pos.k = this.round.at;
    drawMoon(this.requestMoon, b.target, 56);
    drawMoon(this.checkMoon, b.target, 22);
    this.requestOutline.clear();
    this.outline.clear();
    this.shutter.alpha = b.predict ? 1 : 0;
    this.showView();
    this.goRound.visible = this.made && !b.predict;
  }

  private sayRequest() {
    if (this.finished || this.round.finished) return;
    void this.ctx.instruct(this.round.board.predict ? 'moonwindow6.predict' : 'moonwindow6.instruct');
  }

  private tapSun(node?: Container) {
    if (node) this.squash(node);
    if (!this.finished) void this.ctx.say('moonwindow6.sun');
  }

  /** The window shows the Moon at the stop nearest where it is now (drawn every glide step). */
  private showView() {
    const k = Math.round(this.pos.k) % STOPS;
    drawMoon(this.moon, k, this.layout.moonR);
    this.placeMoon();
  }

  /** Move the Moon forward to an open stop, the window turning through each stop it passes; never counted. */
  private async tapStop(k: number) {
    this.squash(this.stops[k]);
    if (this.busy || this.finished || this.round.finished) return;
    const from = this.round.at;
    if (!this.round.move(k)) {
      if (!this.shut) void this.ctx.say(viewLine(from));
      return;
    }
    this.busy = true;
    await this.glide(pathTo(from, k));
    this.busy = false;
    this.drawGlow();
    if (!this.shut) void this.ctx.say(viewLine(k));
  }

  private async glide(path: number[]) {
    for (const k of path) {
      await this.ctx.tw.to(this.pos, { k: this.pos.k + 1 }, { duration: 0.28, ease: ease.inOutSine });
      this.pos.k = k;
      this.showView();
      sfx.bell(2 + (k % 5), 0.1);
    }
  }

  private async pressCheck() {
    if (this.busy || this.finished || this.round.finished) return;
    const b = this.round.board;
    const at = this.round.at;
    const out = this.round.check();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    this.busy = true;
    if (b.predict) await this.ctx.tw.to(this.shutter, { alpha: 0 }, { duration: 0.3, ease: ease.outQuad });
    if (out === 'wrong') {
      sfx.boing();
      drawLitOutline(this.outline, at, this.layout.moonR);
      drawLitOutline(this.requestOutline, b.target, 56);
      await this.ctx.say('moonwindow6.miss', {
        has: AMOUNT_WORDS[amountOf(at)],
        want: AMOUNT_WORDS[amountOf(b.target)],
      });
      this.outline.clear();
      this.requestOutline.clear();
      if (b.predict) await this.ctx.tw.to(this.shutter, { alpha: 1 }, { duration: 0.25, ease: ease.inQuad });
      this.drawGlow();
      this.busy = false;
      return;
    }
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    const w = center(this.layout.window);
    this.sparkle(w.x, w.y);
    this.made = true;
    await this.ctx.say('moonwindow6.right');
    if (this.round.finished) return void this.end();
    await this.ctx.tw.wait(0.3);
    this.showBoard();
    this.drawGlow();
    this.busy = false;
    this.sayRequest();
  }

  /** Go round: the Moon goes once round the whole path from where it is and back, the window following; free. */
  private async goAround() {
    if (this.busy || this.finished || this.round.finished || this.shut) return;
    this.busy = true;
    const from = this.round.at;
    for (const k of pathTo(from, from)) {
      await this.glide([k]);
      await this.ctx.say(viewLine(k));
    }
    this.busy = false;
  }

  /** The sunlight arrows pulse once, then the round ends. */
  private async end() {
    this.finished = true;
    this.goRound.visible = false;
    await this.ctx.tw.to(this.sun.scale, { x: 1.1, y: 1.1 }, { duration: 0.25 });
    await this.ctx.tw.to(this.sun.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    await this.finishWith('moonwindow6.done');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.showBoard();
    this.drawGlow();
  }

  /** The Moon on its path and the sight line from the Earth to it. */
  private placeMoon() {
    const O = this.layout.orbit!;
    const a = (this.pos.k * Math.PI) / 4;
    const p = { x: O.R * Math.cos(a), y: -O.R * Math.sin(a) };
    this.modelMoon.position.set(p.x, p.y);
    const g = this.sight.clear();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t0 = (EARTH_R + 6) / O.R + (i / n) * (1 - (EARTH_R + MODEL_MOON_R + 12) / O.R);
      const t1 = t0 + 0.5 / n;
      g.moveTo(p.x * t0, p.y * t0).lineTo(p.x * t1, p.y * t1);
    }
    g.stroke({ width: 4, color: swatch.white.fill, alpha: 0.6, cap: 'round' });
  }

  protected place() {
    const O = this.layout.orbit!;
    this.picture.position.set(O.earth.x, O.earth.y);
    this.stops.forEach((s, k) => s.position.set(...xy(orbitPoint(k, O.R))));
    this.sun.position.set(...xy(center(O.sun)));
    this.request.position.set(...xy(center(O.request)));
    this.check.position.set(...xy(center(O.check)));
    this.goRound.position.set(...xy(center(O.replay)));
    this.placeMoon();
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || this.round.finished || !this.round.glowing) return;
    // Once the Moon is at the answer, the glow moves to Check.
    const t = this.round.hintFor();
    this.ring(g, this.round.at === t ? this.layout.orbit!.check : this.layout.orbit!.stops[t]);
  }

  update(dt: number) {
    super.update(dt);
    // The Moon and its sight line follow the glide every frame.
    if (this.ctx.tw.busy(this.pos)) this.placeMoon();
  }
}

/** Each linked level's authored first round leads its first round of a session, and every demonstration. */
const shown = new Set<number>();
const xy = (p: { x: number; y: number }) => [p.x, p.y] as const;
