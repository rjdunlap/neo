import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import { Camel, cityArt, goArt, SAND, skinArt, sunArt } from './art';
import {
  passPlan,
  wellsPlan,
  type PassPlan,
  type WellsPlan,
  centre,
  loadPlan,
  planFor,
  planPlan,
  reachPlan,
  roadLayout,
  SKIN,
  sunPoints,
  swapPlan,
  Tally,
  worthPlan,
  type LoadPlan,
  type PlanPlan,
  type Pt,
  type ReachPlan,
  type RoadLayout,
  type SwapPlan,
  type WorthPlan,
} from './logic';

/** A spoken count comes from a bounded slot. */
export const countLine = (prefix: string, n: number, max: number) =>
  `${prefix}.${Math.max(1, Math.min(n, max))}` as LineId;

/**
 * What every Caravan Days level shares: the plan, the board and its layers, the roads' suns, the camel's walk and long drink,
 * the skin, the city, the Go button, the help glow and the finish. `CaravanDays` (levels 1–5, `game.ts`) and `CaravanFar`
 * (levels 6–7, `far-game.ts`) build each mode through the hooks below.
 */
export abstract class CaravanBase implements Game {
  readonly plan: LoadPlan | ReachPlan | PlanPlan | SwapPlan | WorthPlan | PassPlan | WellsPlan;
  readonly level: number;
  /** The road, map or case in play. */
  roadIndex = 0;
  readonly tallies = new Tally();
  /** An animation is running; inputs wait. */
  busy = false;
  finished = false;
  protected alive = true;
  protected epoch = 0;
  protected clock = 0;
  protected walking = false;
  protected view: View;
  protected relayout = false;
  layoutNow: RoadLayout | null = null;
  /** Drops left in the skin. */
  skinFull = SKIN;
  protected cityOpen = false;
  protected readonly stepSeconds: number;

  protected readonly backdrop: Backdrop;
  protected readonly board = new Container();
  protected readonly roadLayer = new Container();
  protected readonly flagLayer = new Container();
  /** The numbered flags, above the camel so none hides behind it. */
  protected readonly markLayer = new Container();
  protected readonly glow = new Graphics();
  camel: Camel | null = null;
  stopNodes: Container[] = [];
  goNode: Container | null = null;
  protected skinNode: Container | null = null;
  protected cityNode: Container | null = null;
  protected sunNodes: Container[][] = [];
  hintLabel = 'Help';

  constructor(protected readonly ctx: GameContext) {
    this.view = ctx.view;
    this.level = planFor(ctx.level).level;
    this.plan =
      this.level === 1
        ? loadPlan(ctx.band, ctx.rng)
        : this.level === 2
          ? reachPlan(ctx.rng)
          : this.level === 3
            ? planPlan(ctx.rng)
            : this.level === 4
              ? swapPlan(ctx.rng)
              : this.level === 5
                ? worthPlan(ctx.rng)
                : this.level === 6
                  ? passPlan(ctx.rng)
                  : wellsPlan(ctx.rng);
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.stepSeconds = ctx.demo || reduce ? 0.22 : 0.7;
    this.backdrop = new Backdrop(
      {
        sky: [0xbfe3f7, 0xfff1d6],
        hills: [0xf2d9a4, 0xe6c48a, 0xd9b472],
        horizon: 0.44,
        clouds: 1,
        sun: true,
        seed: 233,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.roadLayer.eventMode = 'none';
    this.flagLayer.eventMode = 'none';
    this.markLayer.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  /** Round totals so far, for a check or the finish. */
  get tally() {
    return { misses: this.tallies.misses, hints: this.tallies.hints };
  }

  /** Forget the mode's own nodes before a rebuild (the board's children are already destroyed). */
  protected abstract clearMode(): void;
  /** Lay out the mode's stops, inputs and camel on a fresh board. */
  protected abstract buildMode(l: RoadLayout): void;
  /** How many roads, maps or cases the round holds. */
  protected abstract roadCount(): number;
  /** Fresh state for the next road; returns the line that introduces it. */
  protected abstract resetRoad(): LineId;
  /** The Go (or Done) button, tapped while the board is hers. */
  protected abstract goOn(): void;
  /** Ring the next useful thing while a glow is due. */
  protected abstract glowMode(ring: (node: Container, w: number, h: number) => void): void;
  /** A road begins: after the first instruction, and after each next road. */
  protected roadBegins(): void {}
  abstract askForHint(): void;
  abstract autotouch(): TouchIntent | null;

  start() {
    this.build();
    const ask = this.ctx.instruct(`cd.instruct.${this.level}` as LineId);
    if (this.level >= 2)
      void ask.then(() => {
        if (this.alive) void this.ctx.say(`cd.history.${this.level}` as LineId);
      });
    this.roadBegins();
  }

  destroy() {
    this.alive = false;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (!this.layoutNow) return;
    if (this.busy || this.finished) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  /** A guard after every await: the scene is alive and nothing rebuilt the board meanwhile. */
  protected live(epoch: number) {
    return this.alive && epoch === this.epoch && !this.finished;
  }

  protected build() {
    this.epoch++;
    this.relayout = false;
    this.camel = this.goNode = this.skinNode = this.cityNode = null;
    this.stopNodes = [];
    this.sunNodes = [];
    this.clearMode();
    this.glow.removeFromParent();
    this.roadLayer.removeFromParent();
    this.flagLayer.removeFromParent();
    this.markLayer.removeFromParent();
    for (const c of this.roadLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.flagLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.markLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    if (this.finished) return;
    const l = roadLayout(this.level, this.plan, this.view, this.roadIndex);
    this.layoutNow = l;
    if (!l) return;
    this.board.addChild(this.roadLayer);
    this.drawRoads(l);
    this.board.addChild(this.flagLayer);
    this.buildMode(l);
    this.board.addChild(this.markLayer, this.glow);
  }

  /** The sand roads with their suns; a sun or a road is a free look that counts its suns aloud. */
  protected drawRoads(l: RoadLayout) {
    l.roads.forEach((r, i) => {
      const g = new Graphics();
      g.moveTo(r.from.x, r.from.y)
        .lineTo(r.to.x, r.to.y)
        .stroke({ width: 34, color: SAND.line, cap: 'round' });
      g.moveTo(r.from.x, r.from.y)
        .lineTo(r.to.x, r.to.y)
        .stroke({ width: 24, color: SAND.fill, cap: 'round' });
      g.eventMode = 'none';
      this.roadLayer.addChild(g);
      const suns = sunPoints(r).map((p) => {
        const s = new Container();
        s.position.copyFrom(p);
        s.addChild(sunArt());
        // Levels 2–3 count a road's suns on a tap; at 4–5 every leg is within the skin and the suns are scenery.
        if (this.level === 2 || this.level === 3) {
          s.hitArea = new Circle(0, 0, 46);
          onTap(s, () => this.lookAt(r.suns), { cooldown: 300 });
        } else s.eventMode = 'none';
        this.board.addChild(s);
        return s;
      });
      this.sunNodes[i] = suns;
    });
  }

  protected placeCamel(at: Pt, scale: number): Camel {
    const camel = new Camel();
    camel.scale.set(scale);
    camel.position.copyFrom(at);
    this.board.addChild(camel);
    this.camel = camel;
    return camel;
  }

  protected redrawSkin() {
    const s = this.skinNode;
    if (!s) return;
    for (const c of s.removeChildren()) c.destroy({ children: true });
    s.addChild(skinArt(this.skinFull));
  }

  protected stopNode(
    r: { x: number; y: number; w: number; h: number },
    art: Container,
    onTapFn: (() => void) | null,
  ): Container {
    const node = new Container();
    node.position.copyFrom(centre(r));
    node.addChild(art);
    if (onTapFn) {
      node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      onTap(node, onTapFn, { cooldown: 200 });
    } else node.eventMode = 'none';
    this.board.addChild(node);
    return node;
  }

  protected redrawCity() {
    const n = this.cityNode;
    if (!n) return;
    for (const c of n.removeChildren()) c.destroy({ children: true });
    n.addChild(cityArt(120, this.cityOpen));
  }

  protected bob(node: Container) {
    node.scale.set(1.08, 0.92);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
  }

  protected wobble(node: Container) {
    const x = node.x;
    void this.ctx.tw
      .to(node.position, { x: x + 10 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(node.position, { x: x - 10 }, { duration: 0.08 }))
      .then(() => this.ctx.tw.to(node.position, { x }, { duration: 0.08 }));
  }

  /** The camel sways along to a point; it faces the way it goes. */
  protected async walkTo(p: Pt, seconds: number) {
    const camel = this.camel;
    if (!camel) return;
    const s = Math.abs(camel.scale.x);
    camel.scale.x = p.x < camel.x - 4 ? -s : s;
    this.walking = true;
    await this.ctx.tw.to(camel.position, { x: p.x, y: p.y }, { duration: seconds, ease: ease.inOutSine });
    this.walking = false;
    camel.sway = 0;
    camel.pose();
  }

  /** The long drink: the neck dips, a slow slide, the skin refills. */
  protected async drink(epoch: number) {
    const camel = this.camel;
    if (!camel) return;
    sfx.splash();
    await this.ctx.tw.to(camel, { dip: 1 }, { duration: this.stepSeconds, ease: ease.inOutSine });
    if (!this.live(epoch)) return;
    void this.ctx.say('cd.drink');
    sfx.sigh();
    await this.ctx.tw.wait(this.stepSeconds * 1.5);
    if (!this.live(epoch)) return;
    this.skinFull = SKIN;
    this.redrawSkin();
    await this.ctx.tw.to(camel, { dip: 0 }, { duration: this.stepSeconds * 0.6, ease: ease.inOutSine });
  }

  protected async emptySkin(epoch: number) {
    const camel = this.camel;
    if (!camel) return;
    sfx.marimba(-3, 0.4);
    camel.sway = 0;
    await this.ctx.tw.to(camel, { sway: 0.6 }, { duration: 0.12 });
    if (!this.live(epoch)) return;
    await this.ctx.tw.to(camel, { sway: -0.6 }, { duration: 0.16 });
    if (!this.live(epoch)) return;
    await this.ctx.tw.to(camel, { sway: 0 }, { duration: 0.12 });
  }

  /** A free look: the pet counts a road's suns. */
  protected lookAt(suns: number) {
    if (this.finished) return;
    void this.ctx.say(countLine('cd.suns', suns, 5));
  }

  /** The second road or map starts with its own counts; after the last, the celebration. */
  protected nextRoad() {
    this.tallies.next();
    this.roadIndex++;
    if (this.roadIndex >= this.roadCount()) {
      this.celebrate();
      return;
    }
    this.skinFull = SKIN;
    this.cityOpen = false;
    const line = this.resetRoad();
    this.busy = false;
    this.build();
    void this.ctx.say(line);
    this.roadBegins();
  }

  /** Speak a line built from slots, one after another; stops if the scene goes. */
  protected async sayAll(ids: LineId[]) {
    for (const id of ids) {
      if (!this.alive) return;
      await this.ctx.say(id);
    }
  }

  protected placeGo(l: RoadLayout, live: boolean) {
    const g = l.go!;
    const node = new Container();
    node.position.copyFrom(centre(g));
    node.addChild(goArt(g.w, g.h, live, this.level === 7 ? 'Done' : 'Go'));
    node.hitArea = new Rectangle(-g.w / 2, -g.h / 2, g.w, g.h);
    onTap(node, () => this.tapGoRoad(), { cooldown: 300 });
    this.board.addChild(node);
    this.goNode = node;
  }

  protected redrawGo(live: boolean) {
    const g = this.layoutNow?.go;
    if (!this.goNode || !g) return;
    for (const c of this.goNode.removeChildren()) c.destroy({ children: true });
    this.goNode.addChild(goArt(g.w, g.h, live, this.level === 7 ? 'Done' : 'Go'));
  }

  /** Go, at levels 4–6, and Done at level 7. */
  tapGoRoad() {
    const node = this.goNode;
    if (!node || this.finished || this.plan.level < 4) return;
    this.bob(node);
    if (this.busy) return;
    this.goOn();
  }

  protected celebrate() {
    if (this.finished) return;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    const camel = this.camel;
    if (camel)
      this.ctx.particles.burst(camel.x, camel.y - 80, {
        colors: [swatch.yellow.fill, swatch.orange.fill, 0xffffff],
        count: 14,
      });
    const result = this.tally;
    void this.ctx.say('cd.done').then(() => {
      if (!this.alive || this.finished) return;
      this.finished = true;
      this.ctx.finish(result);
    });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    const camel = this.camel;
    if (camel && this.walking) {
      camel.sway = Math.sin(this.clock * 11);
      camel.pose();
    } else if (camel && camel.dip > 0) camel.pose();
    else if (camel && this.ctx.tw.busy(camel)) camel.pose();
    this.glow.clear();
    if (this.finished || !this.layoutNow || this.busy) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const ring = (node: Container, w: number, h: number) => {
      this.glow
        .roundRect(node.x - w / 2 - 10 * r, node.y - h / 2 - 10 * r, w + 20 * r, h + 20 * r, 30)
        .stroke({ width: 8, color: swatch.yellow.fill });
    };
    this.glowMode(ring);
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
}
