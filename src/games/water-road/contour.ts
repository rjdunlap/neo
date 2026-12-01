/**
 * Water Road level 6, Round the hill or through it: a hill stands between the spring and the town. Tap a road tab to
 * switch between the long road round the hill (five stretches on four piers) and the short one through it (two
 * stretches on one pier, then a fixed cascade from the tunnel's sill), set the piers with the arrows, and open the
 * spring. Either road that goes down all the way is accepted; water pools where a stretch does not drop (one miss).
 * Rules: ./logic.ts; layout: ./layout.ts; definition: docs/definitions/water-road-6-8.md (level 6).
 */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  arrowButtonArt,
  channelArt,
  groundArt,
  hillArt,
  openButtonArt,
  pierArt,
  SKY,
  townArt,
  WATER,
} from './art';
import {
  centre,
  CONTOUR_ARROW,
  contourLayout,
  contourY,
  ROUTE_TAB,
  type ContourLayout,
  type Pt,
  type Rect,
} from './layout';
import {
  activeRoad,
  chooseRoute,
  contourHint,
  contourPlan,
  contourStart,
  fallNeeded,
  heights,
  nextCase,
  openContour,
  pressContour,
  ROUTES,
  stretchesOf,
  Tally,
  waterBotMove,
  type ContourPlan,
  type ContourState,
  type Route,
} from './logic';

const GRASS = { fill: 0xa8d58a, line: 0x6fa557, dark: 0x8cc06e };

function label(text: string, size: number, color: number = ink): Text {
  const t = new Text({
    text,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: color,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}

/** A road tab: a small picture of the road (round over the hump, or straight through it), its stretches and its fall. */
function tabArt(route: Route, stretches: number, fall: number, chosen: boolean): Container {
  const { w, h } = ROUTE_TAB;
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2 + 5, w, h, 22).fill(0xb9a98f);
  g.roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(chosen ? 0xfff3c4 : 0xfffaf0)
    .stroke({ width: chosen ? 8 : 5, color: chosen ? swatch.yellow.fill : 0xb76b43 });
  // The little hill, and the road round it or through it.
  const ix = -w / 2 + 46;
  g.moveTo(ix - 32, 26)
    .bezierCurveTo(ix - 20, -24, ix + 20, -24, ix + 32, 26)
    .closePath()
    .fill(GRASS.fill)
    .stroke({ width: 3, color: GRASS.line });
  if (route === 'round')
    g.moveTo(ix - 34, -6)
      .bezierCurveTo(ix - 30, 40, ix + 30, 40, ix + 34, 14)
      .stroke({ width: 7, color: WATER.deep, cap: 'round' });
  else
    g.moveTo(ix - 34, -2)
      .lineTo(ix + 20, 6)
      .lineTo(ix + 24, 18)
      .lineTo(ix + 34, 20)
      .stroke({ width: 7, color: WATER.deep, cap: 'round', join: 'round' });
  c.addChild(g);
  const tx = ix + 46 + (w / 2 - ix - 46) / 2 - 6;
  const a = label(`${stretches} stretches`, 21);
  a.position.set(tx, -16);
  const b = label(`fall ${fall}`, 24, 0x2f7fb0);
  b.position.set(tx, 18);
  c.addChild(a, b);
  return c;
}

export class Contour implements Game {
  readonly plan: ContourPlan;
  readonly level = 6;
  cs: ContourState;
  readonly tallies = new Tally();
  busy = false;
  finished = false;
  private alive = true;
  private epoch = 0;
  private clock = 0;
  private view: View;
  private relayout = false;
  layoutNow: ContourLayout | null = null;
  private readonly stepSeconds: number;
  private readonly reduce: boolean;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly roadLayer = new Container();
  private readonly water = new Graphics();
  private readonly glow = new Graphics();
  /** How far the water has run (stretches, fractional), and the stretch where it pooled. */
  private readonly flow = { reach: 0, pool: 0 };
  private stuckAt: number | null = null;

  arrowNodes: { up: Container; down: Container }[] = [];
  routeNodes: Partial<Record<Route, Container>> = {};
  openNode: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = contourPlan(ctx.rng);
    this.cs = contourStart(this.plan);
    this.reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.stepSeconds = ctx.demo || this.reduce ? 0.2 : 0.5;
    this.backdrop = new Backdrop(
      {
        sky: [SKY.top, SKY.bottom],
        hills: [0xe9d3b0, 0xdcc097, 0xcfae84],
        horizon: 0.5,
        clouds: 2,
        sun: false,
        seed: 317,
      },
      ctx.view,
    );
    for (const g of [this.water, this.glow]) g.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  get tally() {
    return { misses: this.tallies.misses, hints: this.tallies.hints };
  }

  private get kase() {
    return this.plan.cases[this.cs.case];
  }

  start() {
    this.build();
    void this.ctx
      .instruct('wr6.instruct')
      .then(() => this.ctx.say('wr6.history'))
      .then(() => {
        if (this.alive && !this.finished) void this.ctx.say('wr.rule.fall');
      });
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

  private live(epoch: number) {
    return this.alive && epoch === this.epoch && !this.finished;
  }

  // ——— Building ———

  private build() {
    this.epoch++;
    this.relayout = false;
    this.arrowNodes = [];
    this.routeNodes = {};
    this.openNode = null;
    for (const g of [this.roadLayer, this.water, this.glow]) g.removeFromParent();
    for (const c of this.roadLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    this.water.clear();
    if (this.finished) return;
    const l = contourLayout(this.view);
    this.layoutNow = l;
    if (!l) return;
    const c = this.kase;
    const v = this.view;
    const y = (h: number) => contourY(l, h);
    this.board.addChild(groundArt(v.w, l.ground, v.h));
    this.board.addChild(this.hillArt(l));
    this.board.addChild(hillArt(l.xs.round[0], y(c.spring), l.ground));
    this.board.addChild(townArt(l.xs.round[5], y(c.fountain), l.ground));
    // The fall the spring has to spend, over the hill.
    const budget = label(
      `spring ${c.spring}  →  town ${c.fountain}:  fall ${c.spring - c.fountain}`,
      30,
      0x2f7fb0,
    );
    budget.position.set((l.hill.from + l.hill.to) / 2, y(7) - 46);
    this.board.addChild(budget);
    this.board.addChild(this.roadLayer, this.water);
    this.redrawRoad();
    this.buildArrows(l);
    for (const r of ROUTES)
      this.routeNodes[r] = this.button(l.routes[r], this.tab(r), () => this.tapRoute(r));
    this.openNode = this.button(l.open, openButtonArt(l.open.w, l.open.h), () => this.open());
    this.board.addChild(this.glow);
  }

  private tab(r: Route): Container {
    return tabArt(r, stretchesOf(r), fallNeeded(this.kase, r), r === this.cs.route);
  }

  /** The arrows under the piers of the road in play (rebuilt in place when she switches roads). */
  private buildArrows(l: ContourLayout) {
    for (const a of this.arrowNodes) for (const n of [a.up, a.down]) n.destroy({ children: true });
    this.arrowNodes = l.arrows[this.cs.route].map((a, pier) => ({
      up: this.button(a.up, arrowButtonArt(CONTOUR_ARROW.w, CONTOUR_ARROW.h, 1), () =>
        this.tapArrow(pier, 1),
      ),
      down: this.button(a.down, arrowButtonArt(CONTOUR_ARROW.w, CONTOUR_ARROW.h, -1), () =>
        this.tapArrow(pier, -1),
      ),
    }));
  }

  /** The hill the roads go round or through: a broad green mound between the spring and the town. */
  private hillArt(l: ContourLayout): Graphics {
    const g = new Graphics();
    const top = contourY(l, 7) - 10;
    const { from, to } = l.hill;
    const mid = (from + to) / 2;
    g.moveTo(from, l.ground)
      .bezierCurveTo(from + 60, top - 10, mid - 40, top - 20, mid, top)
      .bezierCurveTo(mid + 40, top + 20, to - 60, top, to, l.ground)
      .closePath()
      .fill(GRASS.dark)
      .stroke({ width: 5, color: GRASS.line });
    g.eventMode = 'none';
    return g;
  }

  private button(r: Rect, art: Container, fn: () => void): Container {
    const node = new Container();
    node.position.copyFrom(centre(r));
    node.addChild(art);
    node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
    onTap(
      node,
      () => {
        if (this.busy) return;
        this.dip(node);
        fn();
      },
      { cooldown: 200 },
    );
    this.board.addChild(node);
    return node;
  }

  /** Touch-down feedback: the button presses in for a moment. */
  private dip(node: Container) {
    if (this.ctx.tw.busy(node.scale)) return;
    void this.ctx.tw
      .to(node.scale, { x: 0.92, y: 0.92 }, { duration: 0.06 })
      .then(() => this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.16, ease: ease.outBack }));
  }

  /** The points the water runs along on a road: spring, piers, then the fountain (the tunnel via its sill and cascade). */
  private pointsFor(route: Route): Pt[] {
    const l = this.layoutNow!;
    const c = this.kase;
    const hs = heights(activeRoad(this.plan, { ...this.cs, route }));
    const pts = hs.map((h, i) => ({ x: l.xs[route][i], y: contourY(l, h) }));
    if (route === 'tunnel') pts.push({ x: l.xs.tunnel[3], y: contourY(l, c.fountain) });
    return pts;
  }

  /** The active road's piers and channel, with the other road's channel faint behind. */
  private redrawRoad() {
    const l = this.layoutNow;
    if (!l) return;
    for (const c of this.roadLayer.removeChildren()) c.destroy({ children: true });
    const other: Route = this.cs.route === 'round' ? 'tunnel' : 'round';
    const faint = this.roadArt(other, l);
    faint.alpha = 0.28;
    this.roadLayer.addChild(faint);
    this.roadLayer.addChild(this.roadArt(this.cs.route, l));
  }

  private roadArt(route: Route, l: ContourLayout): Container {
    const c = new Container();
    const pts = this.pointsFor(route);
    const piers = this.cs.piers[route];
    piers.forEach((h, i) => {
      const p = pierArt(l.ground, contourY(l, h) + 10, 40);
      p.x = l.xs[route][i + 1];
      c.addChild(p);
    });
    if (route === 'round') c.addChild(channelArt(pts));
    else {
      // Through the hill: a dark tunnel mouth at each side of the hill, the channel to the sill, then a rock cascade.
      c.addChild(channelArt(pts.slice(0, 3)));
      const g = new Graphics();
      const [, , sill, town] = pts;
      const steps = Math.max(1, Math.round((town.y - sill.y) / 28));
      const dx = (town.x - sill.x) / steps;
      const dy = (town.y - sill.y) / steps;
      g.moveTo(sill.x, sill.y);
      for (let k = 1; k <= steps; k++)
        g.lineTo(sill.x + dx * k, sill.y + dy * (k - 1)).lineTo(sill.x + dx * k, sill.y + dy * k);
      g.stroke({ width: 14, color: 0x837d75, join: 'round', cap: 'round' });
      g.ellipse(sill.x, sill.y + 4, 22, 28).fill({ color: 0x3b2f2a, alpha: 0.75 });
      g.eventMode = 'none';
      c.addChild(g);
    }
    return c;
  }

  // ——— Play ———

  tapRoute(route: Route) {
    if (this.finished || this.busy || this.cs.done || route === this.cs.route) return;
    const l = this.layoutNow;
    if (!l) return;
    this.cs = chooseRoute(this.cs, route);
    this.stuckAt = null;
    sfx.pop(route === 'round' ? 5 : 7);
    // In place, so the tab under her finger is never destroyed mid-press.
    for (const r of ROUTES) {
      const node = this.routeNodes[r];
      if (!node) continue;
      for (const c of node.removeChildren()) c.destroy({ children: true });
      node.addChild(this.tab(r));
    }
    this.buildArrows(l);
    this.board.addChild(this.glow);
    this.redrawRoad();
    void this.ctx.say(route === 'round' ? 'wr6.round' : 'wr6.tunnel', { fall: fallNeeded(this.kase, route) });
  }

  tapArrow(pier: number, dir: 1 | -1) {
    if (this.finished || this.busy) return;
    const { state, bumped } = pressContour(this.plan, this.cs, pier, dir);
    if (bumped) {
      sfx.knock();
      return;
    }
    this.cs = state;
    this.stuckAt = null;
    sfx.pluck(dir === 1 ? 6 : 3, 0.25);
    this.redrawRoad();
  }

  open() {
    if (this.finished || this.busy) return;
    void this.openRoad();
  }

  private async openRoad() {
    const s = this.cs;
    const o = openContour(this.plan, s);
    const epoch = this.epoch;
    this.busy = true;
    this.stuckAt = null;
    this.cs = o.state;
    sfx.splash();
    const pts = this.pointsFor(s.route);
    const to = o.event === 'falls' ? pts.length - 1 : o.at!;
    this.flow.reach = 0;
    this.flow.pool = 0;
    for (let k = 0; k < to; k++) {
      sfx.marimba(Math.max(0, 9 - k * 2), 0.35);
      if (this.reduce) this.flow.reach = k + 1;
      else
        await this.ctx.tw.to(this.flow, { reach: k + 1 }, { duration: this.stepSeconds, ease: ease.inQuad });
      if (!this.live(epoch)) return;
    }
    if (o.event === 'falls') {
      const f = pts[pts.length - 1];
      sfx.splash();
      this.ctx.particles.burst(f.x, f.y - 40, {
        colors: [WATER.fill, WATER.light, 0xffffff],
        count: 16,
        speed: [40, 120],
      });
      void this.ctx.say('wr6.pass');
      await this.ctx.tw.wait(this.stepSeconds * 2.4);
      if (!this.live(epoch)) return;
      if (s.case + 1 < this.plan.cases.length) {
        this.tallies.next();
        this.cs = nextCase(this.plan, this.cs);
        this.flow.reach = 0;
        this.busy = false;
        this.build();
        void this.ctx.say('wr.next-road');
        return;
      }
      this.celebrate(f);
      return;
    }
    // It pools in the stuck stretch: one miss; the water drains back and nothing she set moves.
    this.stuckAt = o.at;
    sfx.boing();
    if (this.reduce) this.flow.pool = 1;
    else
      await this.ctx.tw.to(this.flow, { pool: 1 }, { duration: this.stepSeconds * 0.8, ease: ease.outQuad });
    if (!this.live(epoch)) return;
    this.tallies.miss();
    await this.ctx.say(o.why === 'flat' ? 'wr.stood-still' : 'wr.went-up');
    if (!this.live(epoch)) return;
    if (this.reduce) {
      this.flow.reach = 0;
      this.flow.pool = 0;
    } else
      await this.ctx.tw.to(
        this.flow,
        { reach: 0, pool: 0 },
        { duration: this.stepSeconds, ease: ease.inQuad },
      );
    if (!this.live(epoch)) return;
    this.busy = false;
    if (this.tallies.glowing) void this.ctx.say('wr.glow-pier');
    if (this.relayout) this.build();
  }

  private celebrate(at: Pt) {
    if (this.finished) return;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    this.ctx.particles.burst(at.x, at.y, { colors: [swatch.yellow.fill, WATER.fill, 0xffffff], count: 18 });
    const result = this.tally;
    void this.ctx.say('wr.fountain').then(() => {
      if (!this.alive || this.finished) return;
      this.finished = true;
      this.ctx.finish(result);
    });
  }

  hintLabel = 'Help';

  /** The pet's Help: the glow on the active road, counted once per case; free when that road already falls. */
  askForHint() {
    if (this.finished || this.busy) return;
    if (!contourHint(this.plan, this.cs)) {
      void this.ctx.say('wr.open');
      return;
    }
    this.tallies.help();
    void this.ctx.say('wr.glow-pier');
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    this.drawWater();
    this.glow.clear();
    const l = this.layoutNow;
    if (this.finished || !l || this.busy || !this.tallies.glowing || this.cs.done) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const ring = (rect: Rect) =>
      this.glow
        .roundRect(rect.x - 10 * r, rect.y - 10 * r, rect.w + 20 * r, rect.h + 20 * r, 26)
        .stroke({ width: 8, color: swatch.yellow.fill });
    const h = contourHint(this.plan, this.cs);
    if (!h) {
      ring(l.open);
      return;
    }
    const a = l.arrows[this.cs.route][h.pier];
    if (a) ring(h.dir === 1 ? a.up : a.down);
  }

  /** The water along the active road up to its reach, pooled in the stuck stretch. */
  private drawWater() {
    const g = this.water;
    g.clear();
    if (!this.layoutNow) return;
    const pts = this.pointsFor(this.cs.route);
    const stroke = (width: number, color: number, alpha = 1) =>
      g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
    if (this.stuckAt !== null && pts[this.stuckAt + 1]) {
      g.moveTo(pts[this.stuckAt].x, pts[this.stuckAt].y).lineTo(
        pts[this.stuckAt + 1].x,
        pts[this.stuckAt + 1].y,
      );
      stroke(40, WATER.fill, 0.35 + 0.15 * Math.sin(this.clock * 5));
    }
    if (this.flow.reach <= 0 || pts.length < 2) return;
    const full = Math.floor(this.flow.reach);
    g.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k <= Math.min(full, pts.length - 1); k++) g.lineTo(pts[k].x, pts[k].y);
    const frac = this.flow.reach - full;
    if (frac > 0 && pts[full + 1])
      g.lineTo(
        pts[full].x + (pts[full + 1].x - pts[full].x) * frac,
        pts[full].y + (pts[full + 1].y - pts[full].y) * frac,
      );
    stroke(10, WATER.deep);
    if (this.flow.pool > 0 && this.stuckAt !== null && pts[this.stuckAt + 1]) {
      const a = pts[this.stuckAt];
      const b = pts[this.stuckAt + 1];
      const flat = Math.abs(a.y - b.y) < 1;
      const t = (flat ? 1 : 0.3) * this.flow.pool;
      g.moveTo(a.x, a.y).lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      stroke(18, WATER.fill);
      g.ellipse(a.x + 10, a.y - 4, 24 * this.flow.pool, 10 * this.flow.pool).fill(WATER.fill);
    }
  }

  /** The ghost finger: the arrows along the hint on the road in play, then Open. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    const move = waterBotMove(this.plan, this.cs);
    if (!move || 'drag' in move) return null;
    if (move.tap === 'open') return this.openNode ? { tap: { on: this.openNode }, pause: 1 } : null;
    if (move.tap !== 'arrow') return null;
    const a = this.arrowNodes[move.pier];
    return a ? { tap: { on: move.dir === 1 ? a.up : a.down }, pause: 0.45 } : null;
  }
}
