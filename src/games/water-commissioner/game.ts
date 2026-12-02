import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { isParentPanelOpen } from '../../parent/panel';
import { hinted, missEvery, newTally } from '../../progress/coach';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { CHANNEL, STONE, WATER, clearIcon, openIcon, pointArt, showIcon } from './art';
import { commissionerLayout, type CommissionerLayout } from './layout';
import {
  caseFor,
  channelHint,
  dress,
  dryDay,
  fault,
  flowOf,
  fullDay,
  isEnd,
  slotNamed,
  verdict,
  type Case,
  type Dressing,
  type Fault,
  type Hint,
} from './logic';

const KIND_NAME = { spring: 'Spring', basin: 'Basin', fountain: 'Fountain', bath: 'Bath', house: 'House' };
const SPEED = 520;

/** One step of the opening: a drop along a path of points, then the full day's channels, then a pause. */
type Step = { kind: 'drop'; path: number[]; splash: boolean } | { kind: 'full'; slots: number[] };

/** The bot's script per level (docs/definitions/water-commissioner.md, Ghost finger). */
const BOT: Record<number, (string | 'open' | 'show' | 'follow')[]> = {
  1: ['S-F1', 'F1-F2', 'F1-B', 'F2-D', 'D-H', 'open', 'F1-B', 'F2-B', 'open'],
  2: [
    'S-A',
    'A-F2',
    'F2-G',
    'G-F3',
    'F3-K',
    'F3-B',
    'K-H1',
    'K-H2',
    'S-F1',
    'open',
    'show',
    'follow',
    'S-A',
    'A-F2',
    'open',
  ],
};

class WaterCommissioner implements Game {
  readonly c: Case;
  readonly dressing: Dressing;
  L: CommissionerLayout;
  view: View;
  readonly laid = new Set<number>();
  readonly tally = newTally();
  get misses() {
    return this.tally.misses;
  }
  get hints() {
    return this.tally.hints;
  }
  busy = true;
  finished = false;
  /** The fewest channels, shown once a plan has worked. */
  fewestKnown = false;
  glow: Hint | null = null;
  /** Points and slots pulsing after a fault. */
  pulse: { points: number[]; slots: number[] } = { points: [], slots: [] };
  /** Points that hold water in the current animation. */
  readonly filled = new Set<number>();
  readonly wetSlots = new Set<number>();
  time = 0;
  focus: number | null = null;
  bot = 0;
  private steps: Step[] = [];
  private stepT = 0;
  private onDone: (() => void) | null = null;

  readonly ground = new Graphics();
  readonly channels = new Graphics();
  readonly water = new Graphics();
  readonly marks: Container[] = [];
  readonly markArt: Graphics[] = [];
  readonly points: Container[] = [];
  readonly buttons: RoundButton[];
  readonly counter = label('', 30, ink);
  readonly rings = new Graphics();
  readonly layer = new Container();

  constructor(private readonly ctx: GameContext) {
    this.c = caseFor(ctx.level);
    this.dressing = dress(this.c, () => ctx.rng.next());
    this.view = ctx.view;
    this.L = commissionerLayout(ctx.view, this.c, this.dressing.mirror);
    [this.ground, this.channels, this.water, this.rings].forEach((g) => (g.eventMode = 'none'));
    this.layer.addChild(this.ground, this.channels, this.water);
    this.c.slots.forEach((_, s) => {
      const m = new Container();
      const art = new Graphics();
      m.addChild(art);
      onTap(m, () => this.toggle(s), { radius: this.L.mark / 2, cooldown: 150 });
      this.marks.push(m);
      this.markArt.push(art);
      this.layer.addChild(m);
    });
    this.c.points.forEach((_, i) => {
      const o = new Container();
      onTap(o, () => this.tapPoint(i), { radius: this.L.point / 2, cooldown: 300 });
      this.points.push(o);
      this.layer.addChild(o);
    });
    const r = this.L.button / 2;
    this.buttons = [
      new RoundButton(openIcon(), swatch.green, r, () => this.open()),
      new RoundButton(showIcon(), swatch.white, r, () => this.show()),
      new RoundButton(clearIcon(), swatch.white, r, () => this.clear()),
    ];
    this.layer.addChild(...this.buttons, this.counter, this.rings);
    ctx.stage.addChild(this.layer);
    this.resize(ctx.view);
  }

  start() {
    this.busy = false;
    if (!this.ctx.demo) this.ctx.listen(window, 'keydown', this.onKey);
    void this.ctx.instruct('water-commissioner.start');
  }

  resize(view: View) {
    this.view = view;
    const L = (this.L = commissionerLayout(view, this.c, this.dressing.mirror));
    this.points.forEach((o, i) => o.position.set(L.points[i].x, L.points[i].y));
    this.marks.forEach((m, i) => {
      m.position.set(L.marks[i].x, L.marks[i].y);
      onTapRadius(m, L.mark / 2);
    });
    this.buttons.forEach((b, i) => b.position.set(L.buttons[i].x, L.buttons[i].y));
    this.counter.position.set(L.counter.x, L.counter.y);
    // Contour bands behind the slope: one soft stripe per height step, higher is lighter.
    const g = this.ground.clear();
    const hs = this.c.points.map((p) => p.h);
    const top = Math.min(...L.points.map((p) => p.y));
    const bottom = Math.max(...L.points.map((p) => p.y));
    const bands = Math.max(...hs) - Math.min(...hs);
    for (let k = 0; k <= bands; k++) {
      const y = top - 40 + ((bottom - top + 80) * k) / (bands + 1);
      g.rect(0, y, view.w, (bottom - top + 80) / (bands + 1) + 1).fill(k % 2 ? 0xdcebc4 : 0xe6f1d2);
    }
    this.paint();
    this.drawWater();
  }

  /** Redraw channels, marks, stones and the counter from the plan. */
  private paint() {
    const L = this.L;
    const g = this.channels.clear();
    this.c.slots.forEach(([a, b], s) => {
      const pa = L.points[a];
      const pb = L.points[b];
      if (this.laid.has(s)) {
        g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke({ width: 22, color: CHANNEL.laid, cap: 'round' });
        g.moveTo(pa.x, pa.y).lineTo(pb.x, pb.y).stroke({ width: 10, color: STONE.fill, cap: 'round' });
      } else {
        const n = Math.max(2, Math.floor(Math.hypot(pb.x - pa.x, pb.y - pa.y) / 22));
        for (let k = 1; k < n; k += 2) {
          const t0 = k / n;
          const t1 = (k + 1) / n;
          g.moveTo(pa.x + (pb.x - pa.x) * t0, pa.y + (pb.y - pa.y) * t0)
            .lineTo(pa.x + (pb.x - pa.x) * t1, pa.y + (pb.y - pa.y) * t1)
            .stroke({ width: 6, color: CHANNEL.mark, cap: 'round' });
        }
      }
      // A mark that slid off its channel keeps a short tie back to it.
      const mid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
      const m = L.marks[s];
      if (Math.hypot(m.x - mid.x, m.y - mid.y) > 1)
        g.moveTo(mid.x, mid.y).lineTo(m.x, m.y).stroke({ width: 4, color: CHANNEL.mark });
      const art = this.markArt[s].clear();
      const r = L.mark / 2 - 6;
      art
        .circle(0, 0, r)
        .fill(this.laid.has(s) ? STONE.fill : 0xffffff)
        .stroke({ width: 4, color: this.laid.has(s) ? CHANNEL.laid : CHANNEL.mark });
      if (this.laid.has(s))
        art
          .moveTo(-r * 0.45, 0)
          .lineTo(r * 0.45, 0)
          .stroke({ width: 6, color: CHANNEL.laid, cap: 'round' });
      else
        art
          .moveTo(-r * 0.4, 0)
          .lineTo(r * 0.4, 0)
          .moveTo(0, -r * 0.4)
          .lineTo(0, r * 0.4)
          .stroke({ width: 6, color: CHANNEL.mark, cap: 'round' });
    });
    this.c.points.forEach((p, i) => {
      const o = this.points[i];
      o.removeChildren().forEach((k) => k.destroy({ children: true }));
      o.addChild(pointArt(p.kind, p.h, L.point, this.dressing.houseStyle[i], this.filled.has(i) ? 1 : 0));
    });
    this.counter.text =
      `Channels: ${this.laid.size}` + (this.fewestKnown ? `\nFewest: ${this.c.least.length}` : '');
  }

  private toggle(s: number) {
    if (this.busy || this.finished) return;
    if (this.laid.has(s)) {
      this.laid.delete(s);
      sfx.clunk();
    } else {
      this.laid.add(s);
      sfx.knock();
    }
    if (this.glow?.slot === s) this.glow = null;
    this.pulse = { points: [], slots: [] };
    this.resetWater();
    this.paint();
  }

  private tapPoint(i: number) {
    const p = this.c.points[i];
    sfx.pop(4);
    void this.ctx.say('water-commissioner.point', { kind: KIND_NAME[p.kind], h: p.h });
  }

  private clear() {
    if (this.busy || this.finished) return;
    this.laid.clear();
    this.glow = null;
    this.pulse = { points: [], slots: [] };
    this.resetWater();
    sfx.whoosh();
    this.paint();
  }

  private resetWater() {
    this.filled.clear();
    this.wetSlots.clear();
    this.water.clear();
  }

  /** Show me: one hint, one change (`channelHint`). */
  private show() {
    if (this.busy || this.finished) return;
    this.giveHint();
  }

  private giveHint() {
    const h = channelHint(this.c, this.laid);
    if (!h) return;
    hinted(this.tally);
    this.glow = h;
    sfx.sparkle();
    void this.ctx.say(h.lay ? 'water-commissioner.lay' : 'water-commissioner.lift');
  }

  /** Open the spring: the dry day, then the full day, then the verdict. */
  private open() {
    if (this.busy || this.finished) return;
    this.busy = true;
    this.glow = null;
    this.pulse = { points: [], slots: [] };
    this.resetWater();
    this.paint();
    const dry = dryDay(this.c, this.laid);
    // The spring's drops sparkle in the seed's order before they set off.
    const at = this.L.points[this.c.points.findIndex((p) => p.kind === 'spring')];
    this.dressing.dropOrder.forEach((k) =>
      this.ctx.particles.burst(at.x + (k - 1) * 18, at.y - 30, { colors: [WATER.light, 0xffffff], count: 3 }),
    );
    this.steps = [
      ...dry.map((d) => ({ kind: 'drop' as const, path: d.path, splash: d.splash })),
      { kind: 'full', slots: fullDay(this.c, this.laid).map((f) => f.slot) },
    ];
    this.stepT = 0;
    sfx.trickle(1);
    this.onDone = () => this.judge();
  }

  private judge() {
    const v = verdict(this.c, this.laid);
    if (v === 'miss') {
      const f = fault(this.c, this.laid)!;
      this.explain(f);
      sfx.boing();
      const due = missEvery(this.tally);
      this.busy = false;
      if (due) void this.ctx.tw.wait(2.4).then(() => this.ctx.alive && !this.finished && this.giveHint());
      return;
    }
    this.fewestKnown = true;
    this.paint();
    this.ctx.particles.burst(this.L.points[0].x, this.L.points[0].y, {
      colors: [WATER.fill, WATER.light, 0xffffff],
      count: v === 'finish' ? 28 : 10,
    });
    if (v === 'finish') {
      this.finished = true;
      sfx.tada();
      this.c.points.forEach((p, i) => {
        if (p.kind === 'fountain')
          this.ctx.particles.burst(this.L.points[i].x, this.L.points[i].y, {
            colors: [swatch.yellow.fill, 0xffffff],
            count: 10,
          });
      });
      void this.ctx.say('water-commissioner.done');
      void this.ctx.tw.wait(1.6).then(() => {
        if (this.ctx.alive) this.ctx.finish({ misses: this.tally.misses, hints: this.tally.hints });
      });
      return;
    }
    sfx.clap(0.6);
    void this.ctx.say(v === 'extra' ? 'water-commissioner.extra' : 'water-commissioner.other-way');
    this.busy = false;
  }

  /** The pet points at the fault, never at the answer. */
  private explain(f: Fault) {
    if (f.kind === 'dry') {
      this.pulse = { points: [f.outlet], slots: f.slot === undefined ? [] : [f.slot] };
      void this.ctx.say('water-commissioner.dry').then(() => {
        if (!this.ctx.alive || !f.why) return;
        void this.ctx.say(`water-commissioner.${f.why}` as LineId);
      });
    } else {
      this.pulse = { points: [f.fountain, ...f.outlets], slots: [] };
      void this.ctx.say('water-commissioner.first');
    }
  }

  update(dt: number) {
    this.time += dt;
    this.playSteps(dt);
    this.drawRings();
  }

  /** The scene-owned step player: drops travel point to point at a steady speed; the full day fills channels in order. */
  private playSteps(dt: number) {
    const step = this.steps[0];
    if (!step) {
      if (this.onDone) {
        const done = this.onDone;
        this.onDone = null;
        done();
      }
      return;
    }
    this.stepT += dt;
    const L = this.L;
    const w = this.drawWater();
    if (step.kind === 'drop') {
      const segs = step.path.slice(1).map((to, k) => ({ a: L.points[step.path[k]], b: L.points[to] }));
      const lens = segs.map((sg) => Math.hypot(sg.b.x - sg.a.x, sg.b.y - sg.a.y));
      let d = this.stepT * SPEED;
      const total = lens.reduce((x, y) => x + y, 0);
      if (d >= total) {
        const end = step.path[step.path.length - 1];
        if (step.splash || segs.length === 0) sfx.splash();
        else {
          this.filled.add(end);
          sfx.pop(isEnd(this.c.points[end].kind) ? 3 : 6);
          this.paint();
        }
        this.steps.shift();
        this.stepT = 0;
        return;
      }
      for (let k = 0; k < segs.length; k++) {
        if (d <= lens[k]) {
          const t = d / lens[k];
          w.circle(
            segs[k].a.x + (segs[k].b.x - segs[k].a.x) * t,
            segs[k].a.y + (segs[k].b.y - segs[k].a.y) * t,
            12,
          ).fill(WATER.fill);
          break;
        }
        d -= lens[k];
      }
    } else {
      const shown = Math.min(step.slots.length, Math.floor(this.stepT / 0.18));
      step.slots.slice(0, shown).forEach((s) => {
        if (this.wetSlots.has(s)) return;
        this.wetSlots.add(s);
        const fl = flowOf(this.c, s);
        if (fl) this.filled.add(fl.to);
        this.paint();
      });
      if (this.stepT > step.slots.length * 0.18 + 0.6) {
        this.steps.shift();
        this.stepT = 0;
      }
    }
  }

  /** The water standing in the channels it has reached (redrawn on resize, so it follows the layout). */
  private drawWater() {
    const L = this.L;
    const w = this.water.clear();
    this.wetSlots.forEach((s) => {
      const [a, b] = this.c.slots[s];
      w.moveTo(L.points[a].x, L.points[a].y)
        .lineTo(L.points[b].x, L.points[b].y)
        .stroke({ width: 8, color: WATER.fill, cap: 'round' });
    });
    return w;
  }

  private drawRings() {
    const g = this.rings.clear();
    const L = this.L;
    const wave = 6 + Math.sin(this.time * 6) * 4;
    if (this.glow) {
      const m = L.marks[this.glow.slot];
      g.circle(m.x, m.y, L.mark / 2 + wave).stroke({
        width: 7,
        color: this.glow.lay ? swatch.yellow.fill : swatch.orange.fill,
      });
    }
    this.pulse.points.forEach((i) =>
      g
        .circle(L.points[i].x, L.points[i].y, L.point / 2 + wave)
        .stroke({ width: 6, color: swatch.orange.fill }),
    );
    this.pulse.slots.forEach((s) =>
      g.circle(L.marks[s].x, L.marks[s].y, L.mark / 2 + wave).stroke({ width: 6, color: swatch.orange.fill }),
    );
    if (this.focus !== null) {
      const t = this.stops()[this.focus];
      g.circle(t.x, t.y, t.r + 10).stroke({ width: 5, color: ink });
    }
  }

  /** Key stops in reading order: points and marks top to bottom, then the buttons. */
  private stops(): { x: number; y: number; r: number; act: () => void }[] {
    const L = this.L;
    const board = [
      ...L.points.map((p, i) => ({ ...p, r: L.point / 2, act: () => this.tapPoint(i) })),
      ...L.marks.map((p, s) => ({ ...p, r: L.mark / 2, act: () => this.toggle(s) })),
    ].sort((a, b) => a.y - b.y || a.x - b.x);
    const acts = [() => this.open(), () => this.show(), () => this.clear()];
    return [...board, ...L.buttons.map((p, i) => ({ ...p, r: L.button / 2, act: acts[i] }))];
  }

  private onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || this.finished || isParentPanelOpen()) return;
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]'))
      return;
    const n = this.stops().length;
    const step = ['ArrowRight', 'ArrowDown'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'ArrowUp'].includes(e.key)
        ? -1
        : 0;
    if (step) {
      e.preventDefault();
      this.focus = this.focus === null ? 0 : (this.focus + step + n) % n;
      sfx.tick();
    } else if ((e.key === 'Enter' || e.key === ' ') && this.focus !== null) {
      e.preventDefault();
      this.stops()[this.focus].act();
    }
  };

  showMove(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const h = channelHint(this.c, this.laid);
    return h ? { tap: { on: this.marks[h.slot] } } : { tap: { on: this.buttons[0] } };
  }

  /**
   * The ghost finger. On the how-to card it plays cleanly; elsewhere (scripted play) it follows the definition's script: one
   * wrong opening, then the finish (level 2 also presses Show me and follows it).
   */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    // The how-to card's demonstration plays cleanly, like every demo: the least plan in water order, then Open.
    if (this.ctx.demo) return this.showMove();
    const script = BOT[this.c === caseFor(1) ? 1 : 2];
    while (this.bot < script.length) {
      const move = script[this.bot++];
      if (move === 'open') return { tap: { on: this.buttons[0] }, pause: 0.8 };
      if (move === 'show') return { tap: { on: this.buttons[1] }, pause: 0.8 };
      if (move === 'follow') {
        if (this.glow) return { tap: { on: this.marks[this.glow.slot] }, pause: 0.4 };
        continue;
      }
      const s = slotNamed(this.c, move);
      // A move the plan already shows (laid or lifted) is skipped.
      const lift = script.slice(0, this.bot - 1).includes(move);
      if (lift !== this.laid.has(s)) continue;
      return { tap: { on: this.marks[s] }, pause: 0.35 };
    }
    // Off script (a grown-up touched the board): follow the hints, then open.
    return this.showMove();
  }

  destroy() {
    this.ctx.stage.removeChild(this.layer);
    this.layer.destroy({ children: true });
  }
}

/** A mark's round tap area follows the layout's mark size. */
function onTapRadius(m: Container, r: number) {
  const area = m.hitArea as { radius?: number } | null;
  if (area && 'radius' in area) area.radius = r;
}

export const create: GameModule['create'] = (ctx) => new WaterCommissioner(ctx);
