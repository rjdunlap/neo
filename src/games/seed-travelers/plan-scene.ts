import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  bankArt,
  burrArt,
  corkyArt,
  gardenArt,
  goArt,
  helperBadge,
  hillArt,
  islandArt,
  plumeArt,
  ringArt,
  sceneArt,
  streamStrip,
  stumpArt,
} from './art';
import { carrierFor, roundFor, type Pt, type Round, type Unit } from './logic';
import {
  completeRoutes,
  GO_H,
  GO_W,
  isPatch,
  MAPS,
  nodePoint,
  PATCH_HIT,
  PLACES,
  PLAN_SEED,
  planLayout,
  PlanState,
  STOP_HIT,
  works,
  type MapNode,
  type MapPatch,
  type MapStop,
  type PlanLayout,
  type PlanTarget,
  type SeedRun,
} from './plan';

/**
 * Seed Travelers level 6, *Two patches, several plans* (docs/definitions/seed-travelers-6.md): plan each asked-for seed's
 * trail over a small map of stops and patches, then Go runs every planned seed leg by leg.
 */

const NAME: Record<Unit, LineId> = {
  plume: 'seeds.name.plume',
  burr: 'seeds.name.burr',
  corky: 'seedfloat.name.corky',
};
const ARRIVED: Record<Unit, LineId> = {
  plume: 'seedplan.arrived.plume',
  burr: 'seedplan.arrived.burr',
  corky: 'seedfloat.arrived',
};
const ASK: Record<'plume' | 'burr', LineId> = { plume: 'seedplan.ask.plume', burr: 'seedplan.ask.burr' };
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
/** A seed drawn off the hill, in a trail or a patch. */
const SMALL = 0.62;
const LEG = 1.1;
const CRITTER_S = 0.3;
/** Each seed's trail and resting spot sit a little to one side, by hill position, so two never hide each other. */
const SIDE = [-34, 0, 34];

type Anim = { unit: Unit; from: MapNode; to: MapNode; mode: 'breeze' | 'fur' | 'stream' | 'stay'; t: number };

const seedArt = (u: Unit) => (u === 'plume' ? plumeArt() : u === 'burr' ? burrArt() : corkyArt());

export class PlanTrips implements Game {
  readonly round: Round;
  readonly state: PlanState;
  layout: PlanLayout | null = null;
  busy = false;
  finished = false;
  seeds: Partial<Record<Unit, Container>> = {};
  places: Partial<Record<MapStop | MapPatch, Container>> = {};
  goButton: Container | null = null;
  critter: Critter | null = null;
  /** The leg being shown, recomputed from the current layout each frame. */
  anim: Anim | null = null;

  private alive = true;
  private view: View;
  private epoch = 0;
  private clock = 0;
  /** Lines said once a round, and the seeds whose name has been said. */
  private readonly said = new Set<string>();
  private readonly world = new Container();
  private readonly glow = ringArt(92, 0xffe066, 0.5);
  private readonly ring = ringArt(70);
  private trails = new Graphics();
  private trailDots = new Container();
  private trailKey = '';
  /** Places wiggling after a tap that was not joined, until this clock time. */
  private wiggleUntil = 0;
  private wiggle: MapNode[] = [];

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = roundFor(ctx.rng, ctx.level);
    this.state = new PlanState(this.round.board ?? 'A', this.round.meadow ?? 'plume', this.round.order);
    this.glow.eventMode = 'none';
    this.ring.eventMode = 'none';
    ctx.stage.addChild(this.world);
  }

  get level() {
    return 6;
  }

  start() {
    this.build();
    void this.ctx.instruct(ASK[this.state.garden]);
  }

  destroy() {
    this.alive = false;
    if (this.critter) this.ctx.untrack(this.critter);
  }

  resize(v: View) {
    this.view = v;
    this.build();
  }

  // ----- building -----

  private build() {
    if (this.critter) this.ctx.untrack(this.critter);
    for (const c of this.world.removeChildren()) {
      if (c === this.glow || c === this.ring) continue;
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.seeds = {};
    this.places = {};
    const v = this.view;
    const l = (this.layout = planLayout(v, this.round.order));
    const ground = l.hill.y + 20;
    this.world.addChild(sceneArt(v.w, v.h, ground));
    this.world.addChild(hillArt(l.hill.x, ground, 520));
    this.world.addChild(this.mapArt(l));

    for (const p of PLACES) {
      const c = new Container();
      c.addChild(
        p === 'stump' ? stumpArt() : p === 'bank' ? bankArt() : p === 'garden' ? gardenArt() : islandArt(),
      );
      if (isPatch(p)) {
        // A faint picture of the seed this patch asks for.
        const want = seedArt(p === 'garden' ? this.state.garden : 'corky');
        want.alpha = 0.4;
        want.scale.set(0.5);
        want.position.set(48, -50);
        c.addChild(want);
      }
      const r = (isPatch(p) ? PATCH_HIT : STOP_HIT) / 2;
      c.hitArea = new Circle(0, 0, r);
      c.position.set(l.at[p].x, l.at[p].y);
      onTap(c, () => this.tapPlace(p), { cooldown: 200 });
      this.world.addChild(c);
      this.places[p] = c;
    }

    const go = (this.goButton = new Container());
    go.addChild(goArt());
    go.position.set(l.go.x, l.go.y);
    go.hitArea = new Rectangle(-GO_W / 2, -GO_H / 2, GO_W, GO_H);
    onTap(go, () => this.tapGo(), { cooldown: 300 });
    this.world.addChild(go);

    this.trails = new Graphics();
    this.trails.eventMode = 'none';
    this.trailDots = new Container();
    this.trailDots.eventMode = 'none';
    this.trailKey = '';
    this.world.addChild(this.trails, this.trailDots, this.glow, this.ring);

    const c = new Critter(CRITTERS[this.round.critter]);
    c.scale.set(CRITTER_S);
    c.eventMode = 'none';
    c.visible = false;
    this.critter = this.ctx.track(c);
    this.world.addChild(c);

    for (const u of this.round.order) {
      const s = new Container();
      s.addChild(seedArt(u));
      s.hitArea = new Rectangle(-PLAN_SEED / 2, -PLAN_SEED / 2, PLAN_SEED, PLAN_SEED);
      onTap(s, () => this.tapSeed(u), { cooldown: 200 });
      this.world.addChild(s);
      this.seeds[u] = s;
    }
    this.update(0);
  }

  /** The paths: the stream under the two water paths, dashed land paths, arrowheads and helper pictures (none touchable). */
  private mapArt(l: PlanLayout): Container {
    const c = new Container();
    c.eventMode = 'none';
    const g = new Graphics();
    c.addChild(g);
    const ends = (from: MapNode, to: MapNode) => {
      const a = nodePoint(l, from);
      const b = nodePoint(l, to);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const r0 = from === 'hill' ? 0 : STOP_HIT / 2;
      const r1 = (isPatch(to) ? PATCH_HIT : STOP_HIT) / 2;
      return {
        a: { x: a.x + ux * r0, y: a.y + uy * r0 },
        b: { x: b.x - ux * r1, y: b.y - uy * r1 },
        ux,
        uy,
        len,
      };
    };
    const paths = MAPS[this.state.board];
    for (const p of paths) {
      if (!p.helpers.includes('stream')) continue;
      const { a, b } = ends(p.from, p.to);
      streamStrip(g, a.x, a.y, b.x, b.y);
    }
    for (const p of paths) {
      const { a, b, ux, uy } = ends(p.from, p.to);
      const land = p.helpers.some((h) => h !== 'stream');
      const water = p.helpers.includes('stream');
      // Beside the water, the land path runs a little to one side.
      const off = water && land ? 30 : 0;
      const nx = -uy * off;
      const ny = ux * off;
      if (land) {
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        for (let d = 0; d < len - 10; d += 26) {
          const e = Math.min(len, d + 14);
          g.moveTo(a.x + nx + ux * d, a.y + ny + uy * d)
            .lineTo(a.x + nx + ux * e, a.y + ny + uy * e)
            .stroke({ width: 7, color: 0x8a5a3c, cap: 'round' });
        }
      }
      // The arrowhead at the path's end.
      const tip = { x: b.x + nx, y: b.y + ny };
      g.poly([
        tip.x,
        tip.y,
        tip.x - ux * 24 - uy * 14,
        tip.y - uy * 24 + ux * 14,
        tip.x - ux * 24 + uy * 14,
        tip.y - uy * 24 - ux * 14,
      ]).fill(water && !land ? 0x4f97c4 : 0x6b4329);
      const at = p.helpers.length > 1 ? [0.3, 0.6] : [0.45];
      p.helpers.forEach((h, i) => {
        const badge = helperBadge(h);
        const k = at[i];
        badge.position.set(lerp(a.x, b.x, k) - uy * 44, lerp(a.y, b.y, k) + ux * 44);
        c.addChild(badge);
      });
    }
    return c;
  }

  // ----- each frame -----

  /** Where a seed rests: its hill spot, or beside a place's centre. */
  private restAt(u: Unit, n: MapNode): Pt {
    const l = this.layout!;
    const i = this.round.order.indexOf(u);
    if (n === 'hill') return l.seeds[i];
    const p = l.at[n];
    return { x: p.x + SIDE[i], y: p.y + 6 };
  }

  update(dt: number) {
    const l = this.layout;
    if (!l) return;
    this.clock += dt;
    const s = this.state;
    this.drawTrails();
    let critterAt: Pt | null = null;
    for (const u of this.round.order) {
      const c = this.seeds[u];
      if (!c) continue;
      const a = this.anim;
      let p: Pt;
      let small = s.place[u] !== 'hill';
      if (a && a.unit === u) {
        const p0 = this.restAt(u, a.from);
        const p1 = this.restAt(u, a.to);
        const t = a.t;
        small = true;
        if (a.mode === 'stay') p = { x: p0.x + Math.sin(t * Math.PI * 6) * 10 * (1 - t), y: p0.y };
        else if (a.mode === 'breeze') {
          const k = ease.inOutSine(t);
          p = { x: lerp(p0.x, p1.x, k), y: lerp(p0.y, p1.y, k) - Math.sin(k * Math.PI) * 70 };
        } else if (a.mode === 'stream')
          p = { x: lerp(p0.x, p1.x, t), y: lerp(p0.y, p1.y, t) + Math.sin(t * 18) * 5 };
        else {
          const feet = { x: lerp(p0.x, p1.x, t), y: lerp(p0.y, p1.y, t) + 46 };
          critterAt = feet;
          p = { x: feet.x - 6, y: feet.y - 66 };
        }
      } else p = this.restAt(u, s.place[u]);
      const lift = s.selected === u ? -16 + Math.sin(this.clock * 5) * 4 : 0;
      c.position.set(p.x, p.y + lift);
      c.scale.set(small ? SMALL : 1);
    }
    if (this.critter) {
      this.critter.visible = !!critterAt;
      if (critterAt) this.critter.position.set(critterAt.x, critterAt.y);
    }
    const sel = s.selected && this.seeds[s.selected];
    this.ring.visible = !!sel && !s.running;
    if (sel) this.ring.position.set(sel.x, sel.y);
    for (const p of PLACES) {
      const c = this.places[p];
      if (!c) continue;
      const w = this.clock < this.wiggleUntil && this.wiggle.includes(p);
      c.rotation = w ? Math.sin(this.clock * 30) * 0.08 : 0;
    }
    if (this.goButton) this.goButton.alpha = s.canGo ? 1 : 0.45;
    const target = s.glow && !s.running && !this.busy ? s.hintAction() : null;
    const at = target && this.targetObject(target);
    this.glow.visible = !!at;
    if (at) {
      this.glow.position.set(at.x, at.y);
      this.glow.alpha = 0.55 + 0.35 * Math.sin(this.clock * 5);
    }
  }

  /** Each seed's dotted trail from the hill, with a small picture of that seed at each place it passes. */
  private drawTrails() {
    const s = this.state;
    const key = JSON.stringify([s.route, [...s.delivered], this.view.w, this.view.h]);
    if (key === this.trailKey) return;
    this.trailKey = key;
    const g = this.trails.clear();
    for (const c of this.trailDots.removeChildren()) c.destroy({ children: true });
    for (const u of this.round.order) {
      const r = s.route[u];
      if (!r.length || s.delivered.has(u)) continue;
      const pts = [this.restAt(u, 'hill'), ...r.map((n) => this.restAt(u, n))];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        for (let d = 0; d < len; d += 22)
          g.circle(lerp(a.x, b.x, d / len), lerp(a.y, b.y, d / len), 5).fill({
            color: 0xffffff,
            alpha: 0.95,
          });
        for (let d = 0; d < len; d += 22)
          g.circle(lerp(a.x, b.x, d / len), lerp(a.y, b.y, d / len), 5).stroke({ width: 2, color: 0x2b2b3a });
      }
      for (const n of r) {
        const mark = seedArt(u);
        mark.scale.set(0.34);
        const p = this.restAt(u, n);
        mark.position.set(p.x, p.y + 40);
        this.trailDots.addChild(mark);
      }
    }
  }

  private targetObject(t: PlanTarget): Container | null {
    if ('unit' in t) return this.seeds[t.unit] ?? null;
    if ('place' in t) return this.places[t.place] ?? null;
    return this.goButton;
  }

  // ----- taps -----

  private once(id: LineId): Promise<void> | null {
    if (this.said.has(id)) return null;
    this.said.add(id);
    return this.ctx.say(id);
  }

  private tapSeed(u: Unit) {
    if (this.busy || this.finished) return;
    const s = this.state;
    if (!s.tapSeed(u)) return;
    sfx.pop(5);
    const c = this.seeds[u];
    if (c) this.bump(c);
    if (s.selected !== u) return;
    const e = this.epoch;
    void (async () => {
      if (!this.said.has(u)) {
        this.said.add(u);
        await this.ctx.say(NAME[u]);
      }
      if (this.alive && e === this.epoch && s.selected === u) await this.once('seedplan.route');
    })();
  }

  private tapPlace(n: MapStop | MapPatch) {
    if (this.busy || this.finished) return;
    const s = this.state;
    const c = this.places[n];
    if (c) this.bump(c);
    const o = s.tapPlace(n);
    if (o.kind === 'add') {
      sfx.pop(7);
      const both = s.asked.every(
        (a) => s.delivered.has(a.unit) || isPatch(s.route[a.unit][s.route[a.unit].length - 1] ?? 'hill'),
      );
      if (both) void this.once('seedplan.go');
    } else if (o.kind === 'undo') sfx.pop(3);
    else if (o.kind === 'not-joined') {
      sfx.boing();
      const r = s.selected ? s.route[s.selected] : [];
      this.wiggle = o.joined.length ? o.joined : r.slice(-1);
      this.wiggleUntil = this.clock + 0.6;
      void this.once('seedplan.joined');
    }
  }

  private tapGo() {
    if (this.busy || this.finished) return;
    const runs = this.state.go();
    if (!runs) return;
    if (this.goButton) this.bump(this.goButton);
    void this.play(runs);
  }

  /** Show the run: each planned seed in hill order, leg by leg; then every seed not delivered hops home. */
  private async play(runs: SeedRun[]) {
    this.busy = true;
    const e = this.epoch;
    const ok = () => this.alive && e === this.epoch;
    for (const r of runs) {
      for (const leg of r.legs) {
        const mode = leg.crossed ? carrierFor(r.unit) : 'stay';
        const a: Anim = { unit: r.unit, from: leg.from, to: leg.to, mode, t: 0 };
        this.anim = a;
        if (mode === 'breeze') sfx.whoosh();
        await this.ctx.tw.to(a, { t: 1 }, { duration: leg.crossed ? LEG : 0.7 });
        if (!ok()) return;
        if (!leg.crossed) {
          sfx.boing();
          await this.ctx.say('seedplan.stayed');
          if (!ok()) return;
          break;
        }
        // The seed now rests at the leg's end until the next leg.
        this.anim = { unit: r.unit, from: leg.to, to: leg.to, mode: 'stream', t: 0 };
      }
      if (r.result === 'delivered') {
        void this.rise();
        await this.ctx.say(ARRIVED[r.unit]);
      } else if (r.result === 'other') {
        sfx.boing();
        await this.ctx.say('seedplan.other');
      }
      if (!ok()) return;
      this.anim = null;
      // Until `land()`, a seed that ran rests where it ended.
      this.state.place[r.unit] = r.end;
    }
    await this.ctx.tw.wait(0.4);
    if (!ok()) return;
    this.state.land();
    this.anim = null;
    sfx.squish();
    for (const u of this.round.order)
      if (this.state.place[u] === 'hill' && this.seeds[u]) this.bump(this.seeds[u]!);
    this.busy = false;
    if (this.state.done) void this.finale();
  }

  private async rise() {
    const e = this.epoch;
    for (const step of [5, 7, 9]) {
      if (!this.alive || e !== this.epoch) return;
      sfx.bell(step);
      await this.ctx.tw.wait(0.14);
    }
  }

  private bump(s: Container) {
    // Seeds take their scale from `update` each frame, so only places and Go pulse; seeds lift and ring instead.
    if (Object.values(this.seeds).includes(s)) return;
    void this.ctx.tw.to(s.scale, { x: 1.12, y: 1.12 }, { duration: 0.1 }).then(() => {
      if (!s.destroyed) void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.2 });
    });
  }

  // ----- help, restart, finish -----

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    const t = this.state.askHint();
    if (!t) return;
    void this.ctx.say('go' in t ? 'seedplan.go' : 'place' in t && t.undo ? 'seedplan.undo' : 'seeds.hint');
  }

  /** Start again: every seed on the hill, every trail and delivery cleared; hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.epoch++;
    if (this.anim) this.ctx.tw.kill(this.anim);
    this.anim = null;
    this.busy = false;
    this.state.restart();
    this.said.delete('seedplan.go');
    this.build();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('seedplan.done');
    await this.ctx.tw.wait(0.8);
    if (this.alive) this.ctx.finish({ misses: 0, hints: this.state.hints });
  }

  // ----- the ghost finger -----

  showMove(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const t = this.state.hintAction();
    const on = t && this.targetObject(t);
    return on ? { tap: { on } } : null;
  }

  /**
   * The demonstration plans the corky seed by the bank to the island and the garden seed by a garden route that does not
   * work for it on this board, and runs them, to show a seed stopping; then it follows the hint.
   */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const s = this.state;
    let t: PlanTarget | null = null;
    if (s.runs === 0) {
      const corky: MapNode[] = ['bank', 'island'];
      const wrong = completeRoutes(s.board).find(
        (r) => r[r.length - 1] === 'garden' && !works(s.board, s.garden, r),
      )!;
      const same = (a: MapNode[], b: MapNode[]) => a.join() === b.join();
      if (!same(s.route.corky, corky)) t = s.steer('corky', corky);
      else if (!same(s.route[s.garden], wrong)) t = s.steer(s.garden, wrong);
      else t = { go: true };
    } else t = s.hintAction();
    const on = t && this.targetObject(t);
    return on ? { tap: { on }, pause: 0.8 } : null;
  }
}
