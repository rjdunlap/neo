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
import { CHANNEL, STONE, WATER, clearIcon, dryTagArt, openIcon, pointArt, showIcon } from './art';
import { commissionerLayout, type CommissionerLayout } from './layout';
import {
  CASES,
  bankCase,
  caseFor,
  nextSlope,
  proveSlope,
  channelHint,
  dress,
  dryDay,
  fault,
  flowOf,
  fountains,
  fullDay,
  hasQuarters,
  hasSigns,
  isEnd,
  slotNamed,
  springs,
  verdict,
  type Case,
  type Dressing,
  type Fault,
  type Hint,
  type Shape,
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
  3: ['S-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2', 'open', 'sign:FX', 'open'],
  // West water joins at D below the fountains and reaches the east house past F3; then the east spring serves it.
  4: ['S1-F1', 'F1-F2', 'F2-B', 'F2-D', 'D-H1', 'D-H2', 'S2-F3', 'open', 'D-H2', 'F3-H2', 'open'],
  // Any bank slope: lay its first same-size trap, open (a *fountains first* miss), ask Show me once and follow it, then
  // follow the hint rule to the least plan and open again.
  5: ['trap', 'open', 'show', 'follow', 'hints', 'open'],
  // Knoll bank slope: lay its first same-size trap with no sign, open (the *unsaid* miss at FX), follow channelHint
  // (sign first, then channels) to the least plan and open again.
  6: ['trap', 'open', 'hints', 'open'],
};

/** Level 5's previous slope this session, so shapes alternate and a slope never plays twice in a row. */
let previous: { shape: Shape; seed: number } | null = null;

class WaterCommissioner implements Game {
  readonly c: Case;
  readonly dressing: Dressing;
  readonly hasSigns: boolean;
  readonly hasQuarters: boolean;
  readonly fountainList: number[];
  L: CommissionerLayout;
  view: View;
  readonly laid = new Set<number>();
  readonly signs = new Set<number>();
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
  /** Points, slots and tags pulsing after a fault. */
  pulse: { points: number[]; slots: number[]; tags: number[] } = { points: [], slots: [], tags: [] };
  /** Points that hold water in the current animation. */
  readonly filled = new Set<number>();
  readonly wetSlots = new Set<number>();
  time = 0;
  focus: number | null = null;
  bot = 0;
  /** Level 5's bot: the slope's first same-size trap, found once. */
  private trap: number[] | null = null;
  private steps: Step[] = [];
  private stepT = 0;
  private onDone: (() => void) | null = null;

  readonly ground = new Graphics();
  readonly channels = new Graphics();
  readonly water = new Graphics();
  readonly marks: Container[] = [];
  readonly markArt: Graphics[] = [];
  readonly points: Container[] = [];
  readonly tags: Container[] = [];
  readonly buttons: RoundButton[];
  readonly counter = label('', 30, ink);
  /** Level 5: the slope's name in small type under the counter, never spoken, so a playtest note can name it. */
  readonly slopeName = label('', 18, ink);
  readonly rings = new Graphics();
  readonly layer = new Container();

  constructor(private readonly ctx: GameContext) {
    if (ctx.level >= 5 && !ctx.demo) {
      // A new slope each round; the how-to card's demonstration replays slope 379 or 197 (`caseFor`).
      const next = nextSlope(previous, () => ctx.rng.next(), ctx.level);
      previous = next;
      this.c = bankCase(next.shape, next.seed);
    } else this.c = caseFor(ctx.level);
    this.dressing = dress(this.c, () => ctx.rng.next());
    this.hasSigns = hasSigns(this.c);
    this.hasQuarters = hasQuarters(this.c);
    this.fountainList = fountains(this.c);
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
    if (this.hasSigns) {
      this.fountainList.forEach((fi) => {
        const t = new Container();
        onTap(t, () => this.toggleSign(fi), { radius: this.L.tag / 2, cooldown: 150 });
        this.tags.push(t);
        this.layer.addChild(t);
      });
    }
    const r = this.L.button / 2;
    this.buttons = [
      new RoundButton(openIcon(), swatch.green, r, () => this.open()),
      new RoundButton(showIcon(), swatch.white, r, () => this.show()),
      new RoundButton(clearIcon(), swatch.white, r, () => this.clear()),
    ];
    const sl = this.c.slope;
    this.slopeName.text = sl
      ? `Slope ${sl.seed}${sl.shape === 'one' ? '' : sl.shape === 'two' ? ' · two springs' : ' · knoll'}`
      : '';
    this.slopeName.alpha = 0.6;
    this.layer.addChild(...this.buttons, this.counter, this.slopeName, this.rings);
    ctx.stage.addChild(this.layer);
    this.resize(ctx.view);
  }

  start() {
    this.busy = false;
    if (!this.ctx.demo) this.ctx.listen(window, 'keydown', this.onKey);
    void this.ctx.instruct(
      this.hasQuarters
        ? 'water-commissioner.start-springs'
        : this.c.slope?.shape === 'knoll'
          ? 'water-commissioner.start-knoll'
          : this.c.slope
            ? 'water-commissioner.start-slope'
            : 'water-commissioner.start',
    );
  }

  resize(view: View) {
    this.view = view;
    const L = (this.L = commissionerLayout(view, this.c, this.dressing.mirror));
    this.points.forEach((o, i) => o.position.set(L.points[i].x, L.points[i].y));
    this.marks.forEach((m, i) => {
      m.position.set(L.marks[i].x, L.marks[i].y);
      onTapRadius(m, L.mark / 2);
    });
    this.tags.forEach((t, i) => {
      t.position.set(L.tags[i].x, L.tags[i].y);
      onTapRadius(t, L.tag / 2);
    });
    this.buttons.forEach((b, i) => b.position.set(L.buttons[i].x, L.buttons[i].y));
    this.counter.position.set(L.counter.x, L.counter.y);
    this.slopeName.position.set(L.counter.x, L.counter.y + 62);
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
    // The quarters' low wall (level 4, two-spring slopes): drawing only, with gates where channels cross it.
    for (const run of L.wall) {
      for (const [width, color, alpha] of [
        [14, STONE.dark, 0.7],
        [3, STONE.line, 0.6],
      ]) {
        g.moveTo(run[0].x, run[0].y);
        run.slice(1).forEach((p) => g.lineTo(p.x, p.y));
        g.stroke({ width, color, cap: 'round', join: 'round', alpha });
      }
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
      o.addChild(
        pointArt(p.kind, p.h, L.point, this.dressing.houseStyle[i], this.filled.has(i) ? 1 : 0, p.quarter),
      );
    });
    this.tags.forEach((t, i) => {
      const fi = this.fountainList[i];
      const fp = L.points[fi];
      const tp = L.tags[i];
      g.moveTo(fp.x, fp.y).lineTo(tp.x, tp.y).stroke({ width: 3, color: STONE.line });
      t.removeChildren().forEach((k) => k.destroy({ children: true }));
      t.addChild(dryTagArt(this.signs.has(fi), L.tag));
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
    if (this.glow?.kind === 'slot' && this.glow.slot === s) this.glow = null;
    this.pulse = { points: [], slots: [], tags: [] };
    this.resetWater();
    this.paint();
  }

  private toggleSign(fi: number) {
    if (this.busy || this.finished) return;
    if (this.signs.has(fi)) {
      this.signs.delete(fi);
      sfx.clunk();
    } else {
      this.signs.add(fi);
      sfx.knock();
    }
    if (this.glow?.kind === 'sign' && this.glow.fountain === fi) this.glow = null;
    this.pulse = { points: [], slots: [], tags: [] };
    this.resetWater();
    this.paint();
  }

  private tapPoint(i: number) {
    const p = this.c.points[i];
    sfx.pop(4);
    if (p.quarter)
      void this.ctx.say('water-commissioner.point-quarter', {
        kind: KIND_NAME[p.kind],
        h: p.h,
        quarter: p.quarter,
      });
    else void this.ctx.say('water-commissioner.point', { kind: KIND_NAME[p.kind], h: p.h });
  }

  private clear() {
    if (this.busy || this.finished) return;
    this.laid.clear();
    this.signs.clear();
    this.glow = null;
    this.pulse = { points: [], slots: [], tags: [] };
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
    const h = channelHint(this.c, this.laid, this.signs);
    if (!h) return;
    hinted(this.tally);
    this.glow = h;
    sfx.sparkle();
    if (h.kind === 'sign') {
      void this.ctx.say(h.hang ? 'water-commissioner.hint-hang' : 'water-commissioner.hint-take');
    } else {
      void this.ctx.say(h.lay ? 'water-commissioner.lay' : 'water-commissioner.lift');
    }
  }

  /** Open the spring: the dry day, then the full day, then the verdict. */
  private open() {
    if (this.busy || this.finished) return;
    this.busy = true;
    this.glow = null;
    this.pulse = { points: [], slots: [], tags: [] };
    this.resetWater();
    this.paint();
    const dry = dryDay(this.c, this.laid, this.signs);
    // The day's drops sparkle in the seed's order before they set off: above the spring, or in a row between two springs.
    const sp = springs(this.c).map((i) => this.L.points[i]);
    const a = sp[0];
    const b = sp[sp.length - 1];
    const n = this.dressing.dropOrder.length;
    this.dressing.dropOrder.forEach((k) => {
      const t = n > 1 ? k / (n - 1) : 0.5;
      const at =
        sp.length > 1
          ? { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 30 }
          : { x: a.x + (k - 1) * 18, y: a.y - 30 };
      this.ctx.particles.burst(at.x, at.y, { colors: [WATER.light, 0xffffff], count: 3 });
    });
    this.steps = [
      ...dry.map((d) => ({ kind: 'drop' as const, path: d.path, splash: d.splash })),
      { kind: 'full', slots: fullDay(this.c, this.laid).map((f) => f.slot) },
    ];
    this.stepT = 0;
    sfx.trickle(1);
    this.onDone = () => this.judge();
  }

  private judge() {
    const v = verdict(this.c, this.laid, this.signs);
    if (v === 'miss') {
      const f = fault(this.c, this.laid, this.signs)!;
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
        if (p.kind === 'fountain' && !this.signs.has(i))
          this.ctx.particles.burst(this.L.points[i].x, this.L.points[i].y, {
            colors: [swatch.yellow.fill, 0xffffff],
            count: 10,
          });
      });
      void this.ctx.say(
        this.hasQuarters
          ? 'water-commissioner.done-quarters'
          : this.hasSigns
            ? 'water-commissioner.done-signed'
            : 'water-commissioner.done',
      );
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
    if (f.kind === 'unsaid') {
      const spring = springs(this.c)[0];
      const ti = this.fountainList.indexOf(f.fountain);
      const uphill = [...this.laid].find((s) => {
        const [a, b] = this.c.slots[s];
        return (a === f.fountain && b === spring) || (b === f.fountain && a === spring);
      });
      this.pulse = {
        points: [f.fountain, spring],
        slots: uphill === undefined ? [] : [uphill],
        tags: ti >= 0 ? [ti] : [],
      };
      void this.ctx.say('water-commissioner.unsaid').then(() => {
        if (!this.ctx.alive || uphill === undefined) return;
        void this.ctx.say('water-commissioner.uphill');
      });
    } else if (f.kind === 'signed') {
      const ti = this.fountainList.indexOf(f.fountain);
      this.pulse = { points: [f.fountain], slots: [], tags: ti >= 0 ? [ti] : [] };
      void this.ctx.say('water-commissioner.signed');
    } else if (f.kind === 'dry') {
      this.pulse = { points: [f.outlet], slots: f.slot === undefined ? [] : [f.slot], tags: [] };
      void this.ctx.say('water-commissioner.dry').then(() => {
        if (!this.ctx.alive || !f.why) return;
        void this.ctx.say(`water-commissioner.${f.why}` as LineId);
      });
    } else {
      // At level 4 the spring the water came from pulses too.
      this.pulse = {
        points: this.hasQuarters ? [f.fountain, ...f.outlets, f.spring] : [f.fountain, ...f.outlets],
        slots: [],
        tags: [],
      };
      void this.ctx.say(this.hasQuarters ? 'water-commissioner.first-quarter' : 'water-commissioner.first');
    }
  }

  update(dt: number) {
    this.time += dt;
    this.playSteps(dt);
    this.tags.forEach((t, i) => {
      t.rotation =
        this.steps.length > 0 && this.signs.has(this.fountainList[i]) ? Math.sin(this.time * 10) * 0.14 : 0;
    });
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
      if (this.glow.kind === 'sign') {
        const ti = this.fountainList.indexOf(this.glow.fountain);
        const t = L.tags[ti];
        if (t)
          g.circle(t.x, t.y, L.tag / 2 + wave).stroke({
            width: 7,
            color: this.glow.hang ? swatch.yellow.fill : swatch.orange.fill,
          });
      } else {
        const m = L.marks[this.glow.slot];
        g.circle(m.x, m.y, L.mark / 2 + wave).stroke({
          width: 7,
          color: this.glow.lay ? swatch.yellow.fill : swatch.orange.fill,
        });
      }
    }
    this.pulse.points.forEach((i) =>
      g
        .circle(L.points[i].x, L.points[i].y, L.point / 2 + wave)
        .stroke({ width: 6, color: swatch.orange.fill }),
    );
    this.pulse.slots.forEach((s) =>
      g.circle(L.marks[s].x, L.marks[s].y, L.mark / 2 + wave).stroke({ width: 6, color: swatch.orange.fill }),
    );
    this.pulse.tags.forEach((ti) =>
      g.circle(L.tags[ti].x, L.tags[ti].y, L.tag / 2 + wave).stroke({ width: 6, color: swatch.orange.fill }),
    );
    if (this.focus !== null) {
      const t = this.stops()[this.focus];
      g.circle(t.x, t.y, t.r + 10).stroke({ width: 5, color: ink });
    }
  }

  /** Key stops in reading order: points (each followed by its dry sign, when present) and marks, then the buttons. */
  private stops(): { x: number; y: number; r: number; act: () => void }[] {
    const L = this.L;
    const board: { x: number; y: number; r: number; act: () => void; order: number }[] = [];
    L.points.forEach((p, i) => {
      const order = p.y * 10000 + p.x;
      board.push({ ...p, r: L.point / 2, act: () => this.tapPoint(i), order });
      if (this.hasSigns) {
        const ti = this.fountainList.indexOf(i);
        if (ti >= 0)
          board.push({ ...L.tags[ti], r: L.tag / 2, act: () => this.toggleSign(i), order: order + 0.5 });
      }
    });
    L.marks.forEach((p, s) =>
      board.push({ ...p, r: L.mark / 2, act: () => this.toggle(s), order: p.y * 10000 + p.x }),
    );
    board.sort((a, b) => a.order - b.order);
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
    const h = channelHint(this.c, this.laid, this.signs);
    if (!h) return { tap: { on: this.buttons[0] } };
    if (h.kind === 'sign') return { tap: { on: this.tags[this.fountainList.indexOf(h.fountain)] } };
    return { tap: { on: this.marks[h.slot] } };
  }

  /**
   * The ghost finger. On the how-to card it plays cleanly; elsewhere (scripted play) it follows the definition's script: one
   * wrong opening, then the finish (level 2 also presses Show me and follows it; level 3 leaves FX unsigned first; level
   * 4 joins west water into the east house below F3).
   */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    // The how-to card's demonstration plays cleanly, like every demo: sign first (at level 3), then least plan, then Open.
    if (this.ctx.demo) return this.showMove();
    const script =
      BOT[this.c.slope ? (this.c.slope.shape === 'knoll' ? 6 : 5) : CASES.indexOf(this.c) + 1] ?? [];
    while (this.bot < script.length) {
      const move = script[this.bot++];
      if (move === 'open') return { tap: { on: this.buttons[0] }, pause: 0.8 };
      if (move === 'show') return { tap: { on: this.buttons[1] }, pause: 0.8 };
      if (move === 'trap') {
        // Lay the first same-size trap's channels one tap at a time; this move repeats until they are all down.
        this.trap ??= proveSlope(this.c).firstTrap ?? [];
        const s = this.trap.find((t) => !this.laid.has(t));
        if (s === undefined) continue;
        this.bot--;
        return { tap: { on: this.marks[s] }, pause: 0.35 };
      }
      if (move === 'hints') {
        // Follow the hint rule (without pressing Show me) until signs and channels match the least plan.
        const h = channelHint(this.c, this.laid, this.signs);
        if (!h) continue;
        this.bot--;
        if (h.kind === 'sign') {
          return { tap: { on: this.tags[this.fountainList.indexOf(h.fountain)] }, pause: 0.35 };
        }
        return { tap: { on: this.marks[h.slot] }, pause: 0.35 };
      }
      if (move === 'follow') {
        if (this.glow?.kind === 'slot') return { tap: { on: this.marks[this.glow.slot] }, pause: 0.4 };
        if (this.glow?.kind === 'sign')
          return { tap: { on: this.tags[this.fountainList.indexOf(this.glow.fountain)] }, pause: 0.4 };
        continue;
      }
      if (move.startsWith('sign:')) {
        const pid = move.slice(5);
        const fi = this.c.points.findIndex((p) => p.id === pid);
        const ti = this.fountainList.indexOf(fi);
        if (ti < 0 || this.signs.has(fi)) continue;
        return { tap: { on: this.tags[ti] }, pause: 0.35 };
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
