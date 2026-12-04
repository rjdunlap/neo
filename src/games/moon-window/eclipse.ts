// Moon Window levels 9–10, Eclipses (docs/definitions/moon-window-9-10.md): level 9 adds Earth's shadow to the orbit
// picture and asks for a phase, the copper full Moon in the shadow, or the solar line-up (a path picture only, the
// window stays shut); level 10 visits four stops around the year and marks the two where the tilted path lines up.
import { Container, Graphics, Rectangle } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import { label } from '../../ui/text';
import type { GameContext, TouchIntent } from '../types';
import {
  checkArt,
  drawCopperMoon,
  drawEdgeOn,
  drawMarkArt,
  drawMoon,
  frameArt,
  markedRingArt,
  modelMoonArt,
  openStopArt,
  orbitArt,
  shadowWedgeArt,
  solarCardArt,
  STAR,
  sunArt,
  yearArt,
  yearEarthArt,
} from './art';
import { Linked } from './linked';
import {
  AMOUNT_WORDS,
  amountOf,
  center,
  eclipseBoards,
  EclipseRound,
  eclipseView,
  fullMoonZ,
  matchingYearStops,
  orbitPoint,
  pathTo,
  SHADOW_STOP,
  STOPS,
  tiltBoards,
  TiltRound,
  viewLine,
  YEAR_STOPS,
  yearPoint,
  type Box,
  type EclipseTarget,
} from './logic';

const EARTH_R = 46;
const MODEL_MOON_R = 34;
/** A stop whose lit amount stands for a phase card's ask. */
const AMOUNT_STOP = { slice: 1, half: 2, most: 3 } as const;

// Level 9, Shadow or phase? -------------------------------------------------------------------------------------------

export class EclipseGame extends Linked {
  readonly round: EclipseRound;
  private readonly picture = new Container();
  private readonly sight = new Graphics();
  readonly stops: Container[] = [];
  readonly modelMoon: Graphics;
  private readonly modelTint = new Graphics();
  readonly earth = new Container();
  readonly sun: Container;
  readonly request: Container;
  private readonly requestMoon = new Graphics();
  private readonly requestSolar: Container;
  readonly check: Container;
  private readonly pos = { k: 0 };

  constructor(ctx: GameContext) {
    super(ctx);
    const boards = eclipseBoards(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new EclipseRound(ctx.demo ? boards.slice(0, 1) : boards);
    const O = this.layout.orbit!;
    this.picture.addChild(orbitArt(O.R, EARTH_R), shadowWedgeArt(O.R, EARTH_R), this.sight);
    this.picture.eventMode = 'passive';
    ctx.stage.addChild(this.picture);
    this.earth.hitArea = new Rectangle(-O.earthBox.w / 2, -O.earthBox.h / 2, O.earthBox.w, O.earthBox.h);
    onTap(this.earth, () => {
      this.squash(this.earth);
      if (!this.finished) void this.ctx.say('moonwindow9.shadow');
    });
    this.picture.addChild(this.earth);
    this.sun = this.button(O.sun, 'yellow', sunArt(O.sun.w - 10, O.sun.h - 20), () => {
      if (!this.finished) void this.ctx.say('moonwindow6.sun');
    });
    this.sun.removeChildAt(0).destroy();
    for (let k = 0; k < STOPS; k++) {
      const node = new Container();
      node.addChild(openStopArt(MODEL_MOON_R + 12));
      node.hitArea = new Rectangle(-O.stops[k].w / 2, -O.stops[k].h / 2, O.stops[k].w, O.stops[k].h);
      onTap(node, () => void this.tapStop(k));
      this.picture.addChild(node);
      this.stops.push(node);
    }
    this.modelMoon = modelMoonArt(MODEL_MOON_R);
    this.modelMoon.eventMode = 'none';
    this.modelTint.eventMode = 'none';
    // The copper tint rides beside the Moon, not inside it: a Graphics cannot hold a child in Pixi v8.
    this.picture.addChild(this.modelMoon, this.modelTint);
    this.requestSolar = solarCardArt();
    const reqArt = new Container();
    reqArt.addChild(frameArt(60), this.requestMoon, this.requestSolar);
    this.request = this.button(O.request, 'yellow', reqArt, () => this.sayRequest());
    this.check = this.button(O.check, 'green', checkArt(), () => void this.pressCheck());
    ctx.stage.addChild(this.glow);
    this.showBoard();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.sayRequest());
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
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

  private get solar() {
    return !this.round.finished && this.round.board.target.kind === 'solar';
  }

  private showBoard() {
    const t = this.round.board.target;
    this.pos.k = this.round.at;
    this.requestSolar.visible = t.kind === 'solar';
    if (t.kind === 'lunar') drawCopperMoon(this.requestMoon, 56);
    else if (t.kind === 'phase') drawMoon(this.requestMoon, AMOUNT_STOP[t.amount], 56);
    else this.requestMoon.clear();
    this.shutter.alpha = t.kind === 'solar' ? 1 : 0;
    this.showView();
  }

  private sayRequest() {
    if (this.finished || this.round.finished) return;
    void this.ctx.instruct(this.solar ? 'moonwindow9.instruct.solar' : 'moonwindow9.instruct');
  }

  /** The window shows the view from the nearest stop: nothing at 0, the copper Moon in the shadow at 4, else an amount. */
  private showView() {
    const k = Math.round(this.pos.k) % STOPS;
    if (eclipseView(k) === 'lunar') drawCopperMoon(this.moon, this.layout.moonR);
    else drawMoon(this.moon, k, this.layout.moonR);
    this.placeMoon();
  }

  private viewSaid(k: number) {
    if (this.solar) return;
    void this.ctx.say(eclipseView(k) === 'lunar' ? 'moonwindow9.lunar' : viewLine(k));
  }

  /** Move the Moon forward to any stop, the window turning through each stop it passes; never counted. */
  private async tapStop(k: number) {
    this.squash(this.stops[k]);
    if (this.busy || this.finished || this.round.finished) return;
    const from = this.round.at;
    if (!this.round.move(k)) return this.viewSaid(from);
    this.busy = true;
    for (const s of pathTo(from, k)) {
      await this.ctx.tw.to(this.pos, { k: this.pos.k + 1 }, { duration: 0.24, ease: ease.inOutSine });
      this.pos.k = s;
      this.showView();
      sfx.bell(2 + (s % 5), 0.1);
    }
    this.busy = false;
    this.drawGlow();
    this.viewSaid(k);
  }

  private async pressCheck() {
    if (this.busy || this.finished || this.round.finished) return;
    const target = this.round.board.target;
    const at = this.round.at;
    const out = this.round.check();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    if (out !== 'right') {
      this.busy = true;
      sfx.boing();
      this.drawGlow();
      await this.sayMiss(target, at);
      this.busy = false;
      return;
    }
    this.busy = true;
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    const spot = center(target.kind === 'solar' ? this.layout.orbit!.request : this.layout.window);
    this.sparkle(spot.x, spot.y);
    await this.ctx.say('moonwindow9.right');
    if (this.round.finished) return void this.end();
    await this.ctx.tw.wait(0.3);
    this.showBoard();
    this.drawGlow();
    this.busy = false;
    this.sayRequest();
  }

  private sayMiss(target: EclipseTarget, at: number) {
    if (target.kind === 'lunar') return this.ctx.say('moonwindow9.miss.lunar');
    if (target.kind === 'solar') return this.ctx.say('moonwindow9.miss.solar');
    const want = AMOUNT_WORDS[target.amount];
    if (at === SHADOW_STOP) return this.ctx.say('moonwindow9.miss.inshadow', { want });
    return this.ctx.say('moonwindow9.miss.phase', { has: AMOUNT_WORDS[amountOf(at)], want });
  }

  /** The shadow wedge and Earth pulse once, then the round ends. */
  private async end() {
    this.finished = true;
    await this.ctx.tw.to(this.earth.scale, { x: 1.2, y: 1.2 }, { duration: 0.25 });
    await this.ctx.tw.to(this.earth.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    await this.finishWith('moonwindow9.done');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.showBoard();
    this.drawGlow();
  }

  /** The Moon on its path (copper while in Earth's shadow) and the sight line from the Earth to it. */
  private placeMoon() {
    const O = this.layout.orbit!;
    const a = (this.pos.k * Math.PI) / 4;
    const p = { x: O.R * Math.cos(a), y: -O.R * Math.sin(a) };
    this.modelMoon.position.set(p.x, p.y);
    this.modelTint.position.set(p.x, p.y);
    const inShadow = Math.abs(this.pos.k - SHADOW_STOP) < 0.35;
    if (inShadow) drawCopperMoon(this.modelTint, MODEL_MOON_R);
    else this.modelTint.clear();
    const g = this.sight.clear();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t0 = (EARTH_R + 6) / O.R + (i / n) * (1 - (EARTH_R + MODEL_MOON_R + 12) / O.R);
      const t1 = t0 + 0.5 / n;
      g.moveTo(p.x * t0, p.y * t0).lineTo(p.x * t1, p.y * t1);
    }
    g.stroke({ width: 4, color: 0xffffff, alpha: 0.6, cap: 'round' });
  }

  protected place() {
    const O = this.layout.orbit!;
    this.picture.position.set(O.earth.x, O.earth.y);
    this.stops.forEach((s, k) => s.position.set(...xy(orbitPoint(k, O.R))));
    this.sun.position.set(...xy(center(O.sun)));
    this.request.position.set(...xy(center(O.request)));
    this.check.position.set(...xy(center(O.check)));
    this.placeMoon();
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || this.round.finished || !this.round.glowing) return;
    // Once the Moon is at a fitting stop, the glow moves to Check.
    const t = this.round.hintFor();
    this.ring(g, this.round.at === t ? this.layout.orbit!.check : this.layout.orbit!.stops[t]);
  }

  update(dt: number) {
    super.update(dt);
    if (this.ctx.tw.busy(this.pos)) this.placeMoon();
  }
}

// Level 10, Why not every month? --------------------------------------------------------------------------------------

export class TiltGame extends Linked {
  readonly round: TiltRound;
  private readonly picture = new Container();
  readonly stops: Container[] = [];
  private readonly markRings: Graphics[] = [];
  readonly earthPiece: Container;
  readonly sun: Container;
  readonly edge = new Container();
  private readonly edgeArt = new Graphics();
  readonly mark: Container;
  private readonly markArt = new Graphics();
  readonly check: Container;
  /** Earth's place on the year ring, in stops (fractional while it travels). */
  private readonly pos = { y: 0 };

  constructor(ctx: GameContext) {
    super(ctx);
    // The window is the edge-on frame here: no sky window at this level.
    this.windowNode.visible = false;
    const boards = tiltBoards(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new TiltRound(ctx.demo ? boards.slice(0, 1) : boards);
    const T = this.layout.tilt!;
    this.picture.addChild(yearArt(T.R));
    this.picture.eventMode = 'passive';
    ctx.stage.addChild(this.picture);
    for (let y = 0; y < YEAR_STOPS; y++) {
      const node = new Container();
      const ring = markedRingArt();
      ring.visible = false;
      node.addChild(openStopArt(44), ring);
      node.hitArea = new Rectangle(-T.stops[y].w / 2, -T.stops[y].h / 2, T.stops[y].w, T.stops[y].h);
      onTap(node, () => void this.tapStop(y));
      this.picture.addChild(node);
      this.stops.push(node);
      this.markRings.push(ring);
    }
    this.earthPiece = yearEarthArt();
    this.earthPiece.eventMode = 'none';
    this.picture.addChild(this.earthPiece);
    this.sun = new Container();
    this.sun.hitArea = new Rectangle(-T.sun.w / 2, -T.sun.h / 2, T.sun.w, T.sun.h);
    onTap(this.sun, () => {
      this.squash(this.sun);
      if (!this.finished) void this.ctx.say('moonwindow9.shadow');
    });
    this.picture.addChild(this.sun);
    const caption = label('Tilt shown bigger than real', 22, STAR, '500');
    caption.anchor.set(0.5, 1);
    caption.label = 'caption';
    this.edge.addChild(this.edgeArt, caption);
    onTap(this.edge, () => {
      this.squash(this.edge);
      if (!this.finished) void this.ctx.say('moonwindow10.tilt');
    });
    ctx.stage.addChild(this.edge);
    this.mark = this.button(T.mark, 'purple', this.markArt, () => this.pressMark());
    this.check = this.button(T.check, 'green', checkArt(), () => void this.pressCheck());
    ctx.stage.addChild(this.glow);
    this.showBoard();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.sayRequest());
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
    const step = this.round.hintFor();
    if (step.kind === 'visit') return { tap: { on: this.stops[step.y] } };
    return { tap: { on: step.kind === 'toggle' ? this.mark : this.check } };
  }

  askForHint() {
    if (this.finished || this.busy || this.round.finished) return;
    this.round.ask();
    this.hints = this.round.hints;
    this.drawGlow();
    void this.ctx.say('moonwindow.hint');
  }

  private sayRequest() {
    if (!this.finished && !this.round.finished) void this.ctx.instruct('moonwindow10.instruct');
  }

  private showBoard() {
    this.pos.y = this.round.cur;
    this.showMarks();
    this.drawEdge();
    this.placeEarth();
  }

  private showMarks() {
    this.markRings.forEach((r, y) => (r.visible = this.round.marked.has(y)));
    drawMarkArt(this.markArt, this.round.marked.has(this.round.cur));
  }

  private zAt(y: number) {
    return fullMoonZ(y, this.round.finished ? this.round.boards.at(-1)!.nodes : this.round.board.nodes);
  }

  private drawEdge() {
    const W = this.layout.window;
    drawEdgeOn(this.edgeArt, W.w, W.h, this.zAt(this.round.cur));
    const caption = this.edge.getChildByLabel('caption');
    caption?.position.set(0, W.h / 2 - 10);
    this.edge.hitArea = new Rectangle(-W.w / 2, -W.h / 2, W.w, W.h);
  }

  private sayStop(y: number) {
    const z = this.zAt(y);
    void this.ctx.say(z === 0 ? 'moonwindow10.in' : z > 0 ? 'moonwindow10.above' : 'moonwindow10.below');
  }

  /** Earth travels counterclockwise round the year to the tapped stop; free. */
  private async tapStop(y: number) {
    this.squash(this.stops[y]);
    if (this.busy || this.finished || this.round.finished) return;
    const from = this.round.cur;
    if (!this.round.visit(y)) return this.sayStop(from);
    this.busy = true;
    await this.travel(from, y);
    this.busy = false;
    this.showMarks();
    this.drawEdge();
    this.drawGlow();
    this.sayStop(y);
  }

  private async travel(from: number, to: number) {
    const steps = (to - from + YEAR_STOPS) % YEAR_STOPS;
    await this.ctx.tw.to(
      this.pos,
      { y: this.pos.y + steps },
      { duration: 0.3 * steps, ease: ease.inOutSine },
    );
    this.pos.y = to;
    this.placeEarth();
    sfx.bell(3 + to, 0.12);
  }

  private pressMark() {
    if (this.busy || this.finished || this.round.finished) return;
    this.round.toggle();
    this.showMarks();
    this.drawGlow();
    if (this.round.marked.has(this.round.cur)) sfx.bell(6, 0.15);
  }

  private async pressCheck() {
    if (this.busy || this.finished || this.round.finished) return;
    const from = this.round.cur;
    const res = this.round.check();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (res.out === 'ignore') return;
    this.busy = true;
    if (res.out !== 'right') {
      sfx.boing();
      if (res.wrongStop !== undefined) {
        await this.travel(from, res.wrongStop);
        this.showMarks();
        this.drawEdge();
        const z = this.zAt(res.wrongStop);
        this.drawGlow();
        await this.ctx.say(z > 0 ? 'moonwindow10.miss.above' : 'moonwindow10.miss.below');
      } else {
        this.drawGlow();
        await this.ctx.say('moonwindow10.miss.count');
      }
      this.busy = false;
      return;
    }
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    const spot = center(this.layout.window);
    this.sparkle(spot.x, spot.y);
    const nodes = this.round.boards[this.round.index - 1].nodes;
    await this.ctx.say('moonwindow10.right');
    if (this.round.finished) return void this.end(nodes);
    await this.ctx.tw.wait(0.3);
    this.showBoard();
    this.drawGlow();
    this.busy = false;
    this.sayRequest();
  }

  /** Both eclipse places glow in turn, then the round ends. */
  private async end(nodes: 'horizontal' | 'vertical') {
    this.finished = true;
    for (const y of matchingYearStops(nodes)) {
      const s = this.stops[y];
      sfx.bell(5 + y, 0.15);
      await this.ctx.tw.to(s.scale, { x: 1.2, y: 1.2 }, { duration: 0.2 });
      await this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    }
    await this.finishWith('moonwindow10.done');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.showBoard();
    this.drawGlow();
  }

  /** Earth on the year ring, its shadow pointing straight away from the Sun. */
  private placeEarth() {
    const T = this.layout.tilt!;
    const a = (this.pos.y * Math.PI) / 2;
    this.earthPiece.position.set(T.R * Math.cos(a), -T.R * Math.sin(a));
    this.earthPiece.rotation = -a;
  }

  protected place() {
    const T = this.layout.tilt!;
    this.picture.position.set(T.year.x, T.year.y);
    this.stops.forEach((s, y) => s.position.set(...xy(yearPoint(y, T.R))));
    this.edge.position.set(...xy(center(this.layout.window)));
    this.mark.position.set(...xy(center(T.mark)));
    this.check.position.set(...xy(center(T.check)));
    this.drawEdge();
    this.placeEarth();
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || this.round.finished || !this.round.glowing) return;
    const T = this.layout.tilt!;
    const step = this.round.hintFor();
    const box: Box = step.kind === 'visit' ? T.stops[step.y] : step.kind === 'toggle' ? T.mark : T.check;
    this.ring(g, box);
  }

  update(dt: number) {
    super.update(dt);
    if (this.ctx.tw.busy(this.pos)) this.placeEarth();
  }
}

/** Each level's authored first round leads its first round of a session, and every demonstration. */
const shown = new Set<number>();
const xy = (p: { x: number; y: number }) => [p.x, p.y] as const;
