/**
 * Water Road level 7, The siphon: a valley too deep and wide for arches. Water drops from a fixed header tank down a
 * sealed pipe to the valley floor and climbs the far side toward a receiving tank she raises or lowers with two arrows.
 * Open the spring: the water arrives only when the receiving tank is lower than the header; otherwise it climbs the far
 * pipe only as high as the header and stops short (one miss). Far lower still arrives, with a tip about wasted fall.
 * Rules: ./logic.ts; layout: ./layout.ts; definition: docs/definitions/water-road-6-8.md (level 7).
 */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrowButtonArt, groundArt, openButtonArt, pierArt, SKY, STONE, WATER } from './art';
import { ARROW, centre, siphonLayout, siphonY, TANK, type Pt, type Rect, type SiphonLayout } from './layout';
import {
  nextSiphonCase,
  openSiphon,
  pressSiphon,
  siphonHint,
  siphonPlan,
  siphonStart,
  Tally,
  waterBotMove,
  type SiphonPlan,
  type SiphonState,
} from './logic';

const GRASS = { fill: 0xa8d58a, line: 0x6fa557 };
const PIPE = { fill: 0x9aa3ab, line: 0x5f666d };
const LEVEL_LINE = 0x2f7fb0;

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

/** A stone tank whose floor sits at (x, y), with its height number on its face. */
function tankArt(x: number, y: number, n: number): Container {
  const c = new Container();
  const g = new Graphics();
  const { w, h } = TANK;
  g.roundRect(x - w / 2, y - h, w, h, 12)
    .fill(STONE[1].fill)
    .stroke({ width: 5, color: STONE[1].line });
  g.roundRect(x - w / 2 + 10, y - h + 10, w - 20, 14, 6).fill(0xe8e1d4);
  c.addChild(g);
  const t = label(String(n), 30);
  t.position.set(x, y - h / 2 + 8);
  c.addChild(t);
  c.eventMode = 'none';
  return c;
}

export class Siphon implements Game {
  readonly plan: SiphonPlan;
  readonly level = 7;
  ss: SiphonState;
  readonly tallies = new Tally();
  busy = false;
  finished = false;
  private alive = true;
  private epoch = 0;
  private clock = 0;
  private view: View;
  private relayout = false;
  layoutNow: SiphonLayout | null = null;
  private readonly stepSeconds: number;
  private readonly reduce: boolean;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  /** The receiving tank, its tower and its height number: redrawn as she moves it. */
  private readonly tankLayer = new Container();
  private readonly water = new Graphics();
  private readonly glow = new Graphics();
  /** How far the water has run along the pipe (segments, fractional), and how full the receiving tank is. */
  private readonly flow = { reach: 0, fill: 0 };
  /** Where the water stopped short on the far pipe, while she looks (segments). */
  private shortAt: number | null = null;

  upNode: Container | null = null;
  downNode: Container | null = null;
  openNode: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = siphonPlan(ctx.rng);
    this.ss = siphonStart(this.plan);
    this.reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.stepSeconds = ctx.demo || this.reduce ? 0.2 : 0.55;
    this.backdrop = new Backdrop(
      {
        sky: [SKY.top, SKY.bottom],
        hills: [0xe9d3b0, 0xdcc097, 0xcfae84],
        horizon: 0.45,
        clouds: 2,
        sun: false,
        seed: 421,
      },
      ctx.view,
    );
    for (const g of [this.water, this.glow]) g.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  get tally() {
    return { misses: this.tallies.misses, hints: this.tallies.hints };
  }

  private get header() {
    return this.plan.cases[this.ss.case].header;
  }

  start() {
    this.build();
    void this.ctx.instruct('wr7.instruct').then(() => this.ctx.say('wr7.history'));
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
    this.upNode = this.downNode = this.openNode = null;
    for (const g of [this.pipe, this.tankLayer, this.water, this.glow]) g.removeFromParent();
    for (const c of this.tankLayer.removeChildren()) c.destroy({ children: true });
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    this.water.clear();
    if (this.finished) return;
    const l = siphonLayout(this.view);
    this.layoutNow = l;
    if (!l) return;
    const v = this.view;
    const y = (h: number) => siphonY(l, h);
    this.board.addChild(groundArt(v.w, l.floor, v.h));
    this.board.addChild(this.banksArt(l));
    // The header's level, dashed across the valley: the water can climb back up to here and no higher.
    const dash = new Graphics();
    const yh = y(this.header) - 12;
    for (let x = l.headerX + TANK.w / 2 + 10; x < Math.min(v.w - 10, l.receivingX + 120); x += 28)
      dash.moveTo(x, yh).lineTo(x + 14, yh);
    dash.stroke({ width: 4, color: LEVEL_LINE, alpha: 0.7, cap: 'round' });
    dash.eventMode = 'none';
    this.board.addChild(dash);
    // The header tank, fixed on the left bank, already full from the spring.
    const ht = tankArt(l.headerX, y(this.header), this.header);
    const hw = new Graphics();
    hw.roundRect(l.headerX - TANK.w / 2 + 8, y(this.header) - TANK.h + 22, TANK.w - 16, TANK.h - 30, 8).fill({
      color: WATER.fill,
      alpha: 0.8,
    });
    hw.eventMode = 'none';
    ht.addChildAt(hw, 1);
    this.board.addChild(ht);
    const hl = label('header', 24, LEVEL_LINE);
    hl.position.set(l.headerX, y(this.header) - TANK.h - 22);
    this.board.addChild(hl);
    this.board.addChild(this.pipe);
    this.board.addChild(this.tankLayer, this.water);
    this.redrawTank();
    this.upNode = this.button(l.up, arrowButtonArt(ARROW.w, ARROW.h, 1), () => this.tapArrow(1));
    this.downNode = this.button(l.down, arrowButtonArt(ARROW.w, ARROW.h, -1), () => this.tapArrow(-1));
    this.openNode = this.button(l.open, openButtonArt(l.open.w, l.open.h), () => this.open());
    this.board.addChild(this.glow);
  }

  /** The two valley sides: the high left bank under the header tank, the lower far bank toward the town. */
  private banksArt(l: SiphonLayout): Graphics {
    const g = new Graphics();
    const y = (h: number) => siphonY(l, h);
    const mid = (l.headerX + l.receivingX) / 2;
    const top = y(this.header);
    g.moveTo(-40, l.floor + 4)
      .lineTo(-40, top)
      .lineTo(l.headerX + TANK.w / 2 + 6, top)
      .bezierCurveTo(mid - 70, top + 20, mid - 110, l.floor - 10, mid - 60, l.floor + 4)
      .closePath()
      .fill(GRASS.fill)
      .stroke({ width: 5, color: GRASS.line });
    const far = y(2);
    g.moveTo(mid + 60, l.floor + 4)
      .bezierCurveTo(mid + 110, l.floor - 10, l.receivingX - 110, far + 10, l.receivingX - 40, far)
      .lineTo(this.view.w + 40, far)
      .lineTo(this.view.w + 40, l.floor + 4)
      .closePath()
      .fill(GRASS.fill)
      .stroke({ width: 5, color: GRASS.line });
    g.eventMode = 'none';
    return g;
  }

  /** The sealed pipe: out of the header tank, down to the valley floor, along it, and up to the receiving tank. */
  private pipePoints(): Pt[] {
    const l = this.layoutNow!;
    const mid = (l.headerX + l.receivingX) / 2;
    return [
      { x: l.headerX + TANK.w / 2, y: siphonY(l, this.header) - 12 },
      { x: mid - 50, y: l.floor - 12 },
      { x: mid + 50, y: l.floor - 12 },
      { x: l.receivingX - TANK.w / 2, y: siphonY(l, this.ss.receiving) - 12 },
    ];
  }

  private readonly pipe = new Container();

  /** The pipe follows the receiving tank, so it is redrawn whenever the tank moves. */
  private drawPipe() {
    const c = this.pipe;
    for (const k of c.removeChildren()) k.destroy();
    const pts = this.pipePoints();
    const g = new Graphics();
    const path = () => {
      g.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
    };
    path();
    g.stroke({ width: 26, color: PIPE.line, join: 'round', cap: 'round' });
    path();
    g.stroke({ width: 18, color: PIPE.fill, join: 'round', cap: 'round' });
    g.eventMode = 'none';
    c.addChild(g);
  }

  /** The receiving tank on its stone tower, its number, and the far pipe's last stretch (it moves with the tank). */
  private redrawTank() {
    const l = this.layoutNow;
    if (!l) return;
    for (const c of this.tankLayer.removeChildren()) c.destroy({ children: true });
    const yr = siphonY(l, this.ss.receiving);
    const tower = pierArt(l.floor + 4, yr, 70);
    tower.x = l.receivingX;
    this.tankLayer.addChild(tower);
    this.tankLayer.addChild(tankArt(l.receivingX, yr, this.ss.receiving));
    const rl = label('receiving', 24, LEVEL_LINE);
    rl.position.set(l.receivingX, yr - TANK.h - 22);
    this.tankLayer.addChild(rl);
    this.drawPipe();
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
    void this.ctx.tw.to(node.scale, { x: 0.92, y: 0.92 }, { duration: 0.06 }).then(() => {
      // The valley may have been rebuilt under her finger (a quick arrival): nothing left to spring back.
      if (!node.destroyed)
        void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.16, ease: ease.outBack });
    });
  }

  // ——— Play ———

  tapArrow(dir: 1 | -1) {
    if (this.finished || this.busy) return;
    const { state, bumped } = pressSiphon(this.ss, dir);
    if (bumped) {
      sfx.knock();
      return;
    }
    this.ss = state;
    this.shortAt = null;
    sfx.pluck(Math.min(9, state.receiving + 1), 0.25);
    this.redrawTank();
  }

  open() {
    if (this.finished || this.busy) return;
    void this.openSpring();
  }

  /** How far along the pipe the water climbs when the tank is too high: only up to the header's level. */
  private climbStop(): number {
    const r = this.ss.receiving;
    // Never quite to the inlet: level with the header, it stops just short, so the strict "lower" rule shows.
    return 2 + (r <= 0 ? 1 : Math.min(0.88, this.header / r));
  }

  private async openSpring() {
    const s = this.ss;
    const o = openSiphon(this.plan, s);
    const epoch = this.epoch;
    this.busy = true;
    this.shortAt = null;
    this.ss = o.state;
    this.flow.reach = 0;
    this.flow.fill = 0;
    sfx.splash();
    const to = o.event === 'arrives' ? 3 : this.climbStop();
    for (let k = 0; k < Math.ceil(to); k++) {
      const target = Math.min(to, k + 1);
      sfx.marimba(k === 0 ? 2 : k === 1 ? 0 : 5, 0.35);
      if (this.reduce) this.flow.reach = target;
      else
        await this.ctx.tw.to(
          this.flow,
          { reach: target },
          { duration: this.stepSeconds * (k === 2 ? 1.4 : 1), ease: k === 2 ? ease.outQuad : ease.inQuad },
        );
      if (!this.live(epoch)) return;
    }
    const l = this.layoutNow;
    if (o.event === 'arrives') {
      const at = l ? { x: l.receivingX, y: siphonY(l, s.receiving) - TANK.h / 2 } : { x: 0, y: 0 };
      if (this.reduce) this.flow.fill = 1;
      else await this.ctx.tw.to(this.flow, { fill: 1 }, { duration: this.stepSeconds, ease: ease.outQuad });
      if (!this.live(epoch)) return;
      sfx.splash();
      this.ctx.particles.burst(at.x, at.y - 20, {
        colors: [WATER.fill, WATER.light, 0xffffff],
        count: 16,
        speed: [40, 120],
      });
      await this.ctx.say(o.wasted ? 'wr7.low' : 'wr7.just-right');
      if (!this.live(epoch)) return;
      if (s.case + 1 < this.plan.cases.length) {
        this.tallies.next();
        this.ss = nextSiphonCase(this.plan, this.ss);
        this.flow.reach = 0;
        this.flow.fill = 0;
        this.busy = false;
        this.build();
        void this.ctx.say('wr.next-valley');
        return;
      }
      this.celebrate(at);
      return;
    }
    // Short: the water climbs back only to the header's level, wobbles there, and drains; one miss.
    this.shortAt = to;
    sfx.boing();
    this.tallies.miss();
    await this.ctx.say('wr7.miss.high', { receiving: s.receiving, header: this.header });
    if (!this.live(epoch)) return;
    if (this.reduce) this.flow.reach = 0;
    else
      await this.ctx.tw.to(this.flow, { reach: 0 }, { duration: this.stepSeconds * 1.5, ease: ease.inQuad });
    if (!this.live(epoch)) return;
    this.shortAt = null;
    this.busy = false;
    if (this.tallies.glowing) void this.ctx.say('wr7.glow');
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

  /** The pet's Help: the down arrow's glow, counted once per valley; free when the tank is already low enough. */
  askForHint() {
    if (this.finished || this.busy) return;
    if (!siphonHint(this.plan, this.ss)) {
      void this.ctx.say('wr.open');
      return;
    }
    this.tallies.help();
    void this.ctx.say('wr7.glow');
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished) this.build();
    this.drawWater();
    this.glow.clear();
    const l = this.layoutNow;
    if (this.finished || !l || this.busy || !this.tallies.glowing || this.ss.done) return;
    const r = 1 + 0.05 * Math.sin(this.clock * 5);
    const ring = (rect: Rect) =>
      this.glow
        .roundRect(rect.x - 10 * r, rect.y - 10 * r, rect.w + 20 * r, rect.h + 20 * r, 26)
        .stroke({ width: 8, color: swatch.yellow.fill });
    ring(siphonHint(this.plan, this.ss) ? l.down : l.open);
  }

  /** The water inside the pipe up to its reach, and the receiving tank filling once it arrives. */
  private drawWater() {
    const g = this.water;
    g.clear();
    const l = this.layoutNow;
    if (!l || this.flow.reach <= 0) return;
    const pts = this.pipePoints();
    const full = Math.floor(this.flow.reach);
    g.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k <= Math.min(full, pts.length - 1); k++) g.lineTo(pts[k].x, pts[k].y);
    const frac = this.flow.reach - full;
    let tip = pts[Math.min(full, pts.length - 1)];
    if (frac > 0 && pts[full + 1]) {
      tip = {
        x: pts[full].x + (pts[full + 1].x - pts[full].x) * frac,
        y: pts[full].y + (pts[full + 1].y - pts[full].y) * frac,
      };
      g.lineTo(tip.x, tip.y);
    }
    g.stroke({ width: 10, color: WATER.deep, cap: 'round', join: 'round' });
    if (this.shortAt !== null)
      g.circle(tip.x, tip.y, 12 + 3 * Math.sin(this.clock * 8)).fill({ color: WATER.fill, alpha: 0.85 });
    if (this.flow.fill > 0) {
      const yr = siphonY(l, this.ss.receiving);
      const h = (TANK.h - 30) * this.flow.fill;
      g.roundRect(l.receivingX - TANK.w / 2 + 8, yr - 8 - h, TANK.w - 16, h, 8).fill({
        color: WATER.fill,
        alpha: 0.8,
      });
    }
  }

  /** The ghost finger: the down arrow until the receiving tank is below the header, then Open. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || !this.layoutNow) return null;
    const move = waterBotMove(this.plan, this.ss);
    if (!move || 'drag' in move) return null;
    if (move.tap === 'open') return this.openNode ? { tap: { on: this.openNode }, pause: 1 } : null;
    if (move.tap !== 'arrow') return null;
    return this.downNode ? { tap: { on: this.downNode }, pause: 0.45 } : null;
  }
}
