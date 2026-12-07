import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  basketArt,
  butterflyArt,
  type ButterflyArt,
  cameraArt,
  caterpillarArt,
  changeLight,
  chrysalisArt,
  eggArt,
  glowArt,
  handleArt,
  type HandleArt,
  PERCH,
  plantArt,
  ribbonArt,
  sceneArt,
  showMeArt,
  skinArt,
  slotFrame,
  snapshotArt,
  stageIcon,
} from './art';
import { HopperLab } from './hopper-game';
import {
  BASKET,
  CAMERA,
  type Change,
  changeAt,
  type CompareLayout,
  compareLayout,
  type CompareNews,
  FRAME_H,
  FRAME_W,
  growth,
  HANDLE,
  type HintAction,
  LifeState,
  type LifeLayout,
  lifeLayout,
  moultsBy,
  type MoveNews,
  planFor,
  RIBBON_H,
  SHOW_H,
  SHOW_W,
  SLOT_H,
  SLOT_W,
  SPAN_START,
  type Stage,
  STAGES,
  stageAt,
  tAtX,
  wingsOpen,
  xAtT,
} from './logic';

const STAGE_LINE: Record<Stage, LineId> = {
  egg: 'life.stage.egg',
  caterpillar: 'life.stage.caterpillar',
  chrysalis: 'life.stage.chrysalis',
  butterfly: 'life.stage.butterfly',
};
const CHANGE_LINE: Record<Change, LineId> = {
  wings: 'life.change.wings',
  shape: 'life.change.shape',
  size: 'life.change.size',
  head: 'life.change.head',
  still: 'life.change.still',
};
/** Level 3's question, by the later picture of the pair. */
const ASK_LINE: Partial<Record<Stage, LineId>> = {
  butterfly: 'life.ask.compare',
  caterpillar: 'life.ask.compare.caterpillar',
  chrysalis: 'life.ask.compare.chrysalis',
};
/** The handle glides toward the finger at most this far along the ribbon each second, so a tap plays the life out. */
const GLIDE = 1.4;

class LifeStoryLab implements Game {
  readonly state: LifeState;
  layout!: LifeLayout;
  /** Where the handle is shown, gliding toward `target`. */
  shown = 0;
  target = 0;
  busy = false;
  finished = false;

  private view: View;
  private readonly world = new Container();
  /** Takes the ribbon's touches; its coordinates are the world's. */
  readonly ribbonHit = new Container();
  handle!: HandleArt;
  button: Container | null = null;
  private animals: Record<Stage, Container> = {} as Record<Stage, Container>;
  private caterpillar!: Container;
  private butterfly!: ButterflyArt;
  private skins: Graphics[] = [];
  private slots: Container[] = [];
  private readonly glow = glowArt(96);
  private glowOn: 'camera' | 'basket' | null = null;
  private dragId: number | null = null;
  private backFor = 0;
  private clock = 0;
  private animalScale = 1;
  private shownStage: Stage = 'egg';
  /** Level 3's two snapshots (before, after) and the lit boxes on each. */
  frames: Container[] = [];
  private lights: Container[] = [];

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.state = new LifeState(ctx.level, (n) => ctx.rng.int(0, n - 1));
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.world);
    this.ribbonHit.eventMode = 'static';
    this.ribbonHit.cursor = 'grab';
    this.ribbonHit.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.ribbonHit.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.dragId) this.release();
    };
    // The ghost finger lifts on the ribbon itself, never on the window.
    this.ribbonHit.on('pointerup', (e: FederatedPointerEvent) => up(e as unknown as PointerEvent));
    this.ribbonHit.on('pointerupoutside', (e: FederatedPointerEvent) => up(e as unknown as PointerEvent));
    ctx.listen(window, 'pointerup', up, true);
    ctx.listen(window, 'pointercancel', up, true);
    ctx.listen(document, 'visibilitychange', () => this.release());
  }

  get level() {
    return this.state.level;
  }

  start() {
    this.build();
    if (this.state.plan.compare) this.askPair();
    else void this.ctx.instruct(this.level === 2 ? 'life.ask.snap' : 'life.ask.watch');
  }

  resize(v: View) {
    this.view = v;
    this.build();
  }

  destroy() {
    this.ribbonHit.removeAllListeners();
  }

  // ----- building -----

  private build() {
    this.release();
    for (const c of this.world.removeChildren()) {
      if (c === this.glow || c === this.ribbonHit) continue;
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    for (const k of this.ribbonHit.removeChildren()) k.destroy({ children: true });
    const v = this.view;
    const l = (this.layout = this.state.plan.compare
      ? compareLayout(v)
      : lifeLayout(v, this.state.plan.snapshots));
    this.world.addChild(sceneArt(v.w, v.h, l.plant.y - 8));

    const plant = new Container();
    plant.addChild(plantArt());
    plant.position.set(l.plant.x, l.plant.y);
    plant.scale.set(l.plantScale);
    this.world.addChild(plant);

    // The animal: one picture per stage, each in a holder that pops when its stage arrives.
    this.animalScale = Math.max(l.plantScale, this.state.plan.compare ? 0.4 : 0.8);
    const perch = (s: Stage) => ({
      x: l.plant.x + PERCH[s].x * l.plantScale,
      y: l.plant.y + PERCH[s].y * l.plantScale,
    });
    this.skins = [
      [-28, 10],
      [26, 22],
    ].map(([dx, dy]) => {
      const k = skinArt();
      const p = perch('caterpillar');
      k.position.set(p.x + dx * l.plantScale - 130 * l.plantScale, p.y + dy * l.plantScale);
      k.scale.set(this.animalScale);
      this.world.addChild(k);
      return k;
    });
    const make = (s: Stage, art: Container) => {
      const holder = new Container();
      holder.addChild(art);
      const p = perch(s);
      holder.position.set(p.x, p.y);
      holder.scale.set(this.animalScale);
      this.world.addChild(holder);
      this.animals[s] = holder;
    };
    make('egg', eggArt());
    this.caterpillar = caterpillarArt();
    make('caterpillar', this.caterpillar);
    make('chrysalis', chrysalisArt());
    this.butterfly = butterflyArt();
    make('butterfly', this.butterfly);
    this.shownStage = stageAt(this.shown);

    // The ribbon with a picture marker at each stage's start.
    const r = l.ribbon;
    this.world.addChild(ribbonArt(r.x0, r.x1, r.y, RIBBON_H));
    for (const s of STAGES) {
      const m = stageIcon(s, 62, { growth: 0.4 });
      m.position.set(xAtT(l, SPAN_START[s]) + (s === 'egg' ? 0 : 34), r.y - 8);
      m.alpha = 0.8;
      m.eventMode = 'none';
      this.world.addChild(m);
    }
    this.ribbonHit.hitArea = new Rectangle(
      r.x0 - 90,
      r.y - RIBBON_H / 2 - 20,
      r.x1 - r.x0 + 180,
      RIBBON_H + 40,
    );
    this.handle = handleArt(HANDLE);
    this.handle.eventMode = 'none';
    this.ribbonHit.addChild(this.handle);
    this.world.addChild(this.ribbonHit);

    if (this.state.plan.snapshots) this.buildStrip(l);
    this.button = null;
    this.frames = [];
    this.lights = [];
    if (this.state.plan.compare) {
      this.buildFrames(l as CompareLayout);
      const b = (this.button = showMeArt(SHOW_W, SHOW_H));
      b.hitArea = new Rectangle(-SHOW_W / 2, -SHOW_H / 2, SHOW_W, SHOW_H);
      onTap(b, () => this.tapShowMe(), { cooldown: 300 });
      b.position.set(l.button.x, l.button.y);
      this.world.addChild(b);
    } else if (this.state.plan.snapshots) {
      const cam = (this.button = cameraArt(CAMERA));
      cam.hitArea = new Rectangle(-CAMERA / 2, -CAMERA / 2, CAMERA, CAMERA);
      onTap(cam, () => this.tapCamera(), { cooldown: 300 });
      cam.position.set(l.button.x, l.button.y);
      this.world.addChild(cam);
    } else {
      const b = (this.button = basketArt());
      b.hitArea = new Rectangle(-BASKET / 2, -BASKET / 2, BASKET, BASKET);
      onTap(b, () => void this.tapFinish(), { cooldown: 300 });
      b.position.set(l.button.x, l.button.y);
      this.world.addChild(b);
    }
    this.world.addChild(this.glow);
    this.draw();
  }

  private buildFrames(l: CompareLayout) {
    const pair = this.state.pair;
    if (!pair) return;
    ([pair.from, pair.to] as const).forEach((stage, i) => {
      const f = new Container();
      f.addChild(snapshotArt(stage));
      const lit = new Container();
      lit.eventMode = 'none';
      f.addChild(lit);
      f.position.set(l.frames[i].x, l.frames[i].y);
      f.scale.set(l.frameScale);
      f.hitArea = new Rectangle(-FRAME_W / 2, -FRAME_H / 2, FRAME_W, FRAME_H);
      onTap(f, (e) => this.tapFrame(f, e), { cooldown: 200 });
      this.world.addChild(f);
      this.frames.push(f);
      this.lights.push(lit);
    });
    this.drawLights();
  }

  private drawLights() {
    const pair = this.state.pair;
    for (const lit of this.lights) {
      for (const k of lit.removeChildren()) k.destroy();
      if (!pair) continue;
      for (const ch of pair.changes)
        if (this.state.found.has(ch.change)) for (const b of ch.boxes) lit.addChild(changeLight(...b));
    }
  }

  private buildStrip(l: LifeLayout) {
    this.slots = STAGES.map((s, i) => {
      const c = new Container();
      c.position.set(l.slots[i].x, l.slots[i].y);
      c.scale.set(l.slotScale);
      c.eventMode = 'none';
      this.world.addChild(c);
      this.drawSlot(c, s);
      return c;
    });
  }

  private drawSlot(c: Container, s: Stage) {
    for (const k of c.removeChildren()) k.destroy({ children: true });
    c.addChild(slotFrame(SLOT_W, SLOT_H));
    const at = this.state.snaps.get(s);
    const pic = stageIcon(s, s === 'egg' ? 56 : 92, {
      growth: at === undefined ? 0.6 : growth(at),
      open: at === undefined ? 1 : wingsOpen(at),
    });
    pic.y = 4;
    pic.alpha = at === undefined ? 0.22 : 1;
    c.addChild(pic);
  }

  // ----- the ribbon -----

  private down(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.dragId !== null || palmOnGlass()) return;
    this.dragId = e.pointerId;
    this.glowOn = this.glowOn === 'basket' ? 'basket' : null;
    this.ctx.tw.kill(this.handle.scale);
    void this.ctx.tw.to(this.handle.scale, { x: 1.12, y: 1.12 }, { duration: 0.1 });
    sfx.tick();
    this.aim(e);
  }

  private move(e: FederatedPointerEvent) {
    if (this.dragId === null || e.pointerId !== this.dragId) return;
    this.aim(e);
  }

  private aim(e: FederatedPointerEvent) {
    const p = this.world.toLocal(e.global);
    if (!Number.isFinite(p.x)) return;
    this.target = tAtX(this.layout, p.x);
  }

  private release() {
    if (this.dragId === null) return;
    this.dragId = null;
    if (this.handle && !this.handle.destroyed) {
      this.ctx.tw.kill(this.handle.scale);
      void this.ctx.tw.to(this.handle.scale, { x: 1, y: 1 }, { duration: 0.15 });
    }
  }

  // ----- each frame -----

  update(dt: number) {
    this.clock += dt;
    if (!this.layout) return;
    const diff = this.target - this.shown;
    if (Math.abs(diff) > 1e-4) {
      const to = this.shown + Math.sign(diff) * Math.min(Math.abs(diff), GLIDE * dt);
      if (to < this.shown) this.backFor = 0.35;
      this.shown = to;
      this.hear(this.state.move(to));
    }
    this.backFor = Math.max(0, this.backFor - dt);
    this.draw();
  }

  private draw() {
    const l = this.layout;
    const t = this.shown;
    this.handle.position.set(xAtT(l, t), l.ribbon.y);
    this.handle.back.visible = this.backFor > 0;
    const stage = stageAt(t);
    for (const s of STAGES) this.animals[s].visible = s === stage;
    if (stage !== this.shownStage) {
      const forward = STAGES.indexOf(stage) > STAGES.indexOf(this.shownStage);
      this.shownStage = stage;
      if (forward) {
        const h = this.animals[stage];
        this.ctx.tw.kill(h.scale);
        h.scale.set(this.animalScale * 0.8);
        void this.ctx.tw.to(
          h.scale,
          { x: this.animalScale, y: this.animalScale },
          { duration: 0.35, ease: ease.outBack },
        );
      }
    }
    this.caterpillar.scale.set(0.55 + 0.45 * growth(t));
    this.butterfly.wings.scale.x = 0.2 + 0.8 * wingsOpen(t);
    const shed = moultsBy(t);
    this.skins.forEach((k, i) => (k.visible = stage === 'caterpillar' && i < shed));
    if (this.button && !this.state.plan.snapshots && !this.state.plan.compare) {
      this.button.visible = this.state.canFinish && !this.state.finished;
      this.button.y = l.button.y + Math.sin(this.clock * 3) * 6;
    }
    const on = this.glowOn && this.button?.visible ? this.button : null;
    this.glow.visible = !!on;
    if (on) {
      this.glow.position.set(on.x, on.y);
      this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    }
  }

  /** Says what one move brought: a new stage first, else the first shed skin, else the first look back. */
  private hear(news: MoveNews) {
    if (news.stage) {
      sfx.bell(4 + STAGES.indexOf(news.stage) * 2);
      const said = this.ctx.say(STAGE_LINE[news.stage]);
      if (news.stage === 'butterfly' && !this.state.plan.snapshots)
        void said.then(() => {
          if (this.ctx.alive && !this.state.finished) void this.ctx.instruct('life.finish');
        });
    } else if (news.moult) void this.ctx.say('life.moult');
    else if (news.back) void this.ctx.say('life.back');
  }

  // ----- the camera and the basket -----

  private tapCamera() {
    if (this.busy || this.finished || !this.button) return;
    const shot = this.state.snap();
    if (!shot) return;
    if (this.glowOn === 'camera') this.glowOn = null;
    const cam = this.button;
    this.ctx.tw.kill(cam.scale);
    cam.scale.set(0.88);
    void this.ctx.tw.to(cam.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    sfx.snip();
    this.flash();
    const i = STAGES.indexOf(shot.stage);
    const slot = this.slots[i];
    if (slot) {
      this.drawSlot(slot, shot.stage);
      const s = this.layout.slotScale;
      slot.scale.set(s * 1.15);
      void this.ctx.tw.to(slot.scale, { x: s, y: s }, { duration: 0.3, ease: ease.outBack });
    }
    sfx.bell(4 + i * 2);
    const said = this.ctx.say(STAGE_LINE[shot.stage]);
    if (shot.full && this.state.finishStrip()) void this.finale(said);
  }

  private flash() {
    const f = new Graphics().rect(0, 0, this.view.w, this.view.h).fill({ color: 0xffffff, alpha: 0.55 });
    f.eventMode = 'none';
    this.world.addChild(f);
    void this.ctx.tw.to(f, { alpha: 0 }, { duration: 0.35 }).then(() => {
      if (!f.destroyed) f.destroy();
    });
  }

  private async tapFinish() {
    if (this.busy || this.finished) return;
    if (!this.state.tapFinish()) return;
    await this.finale(Promise.resolve());
  }

  private async finale(after: Promise<void>) {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.glowOn = null;
    this.release();
    await after;
    if (!this.ctx.alive) return;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('life.done');
    await this.ctx.tw.wait(0.6);
    if (this.ctx.alive) this.ctx.finish({ misses: 0, hints: this.state.hints });
  }

  // ----- level 3: what changed? -----

  private askPair() {
    const line = this.state.pair && ASK_LINE[this.state.pair.to];
    if (line) void this.ctx.instruct(line);
  }

  private tapFrame(f: Container, e: FederatedPointerEvent) {
    const pair = this.state.pair;
    if (this.busy || this.finished || !pair || this.state.pairSettled) return;
    const p = f.toLocal(e.global);
    const change = changeAt(pair, p.x, p.y);
    if (change) {
      const news = this.state.tapChange(change);
      if (news) this.heard(news);
      return;
    }
    // Not a target: a small wobble, and every second one in a row a free nudge to look closely.
    sfx.tick();
    const k = this.layout && 'frameScale' in this.layout ? (this.layout as CompareLayout).frameScale : 1;
    this.ctx.tw.kill(f.scale);
    f.scale.set(k * 0.97);
    void this.ctx.tw.to(f.scale, { x: k, y: k }, { duration: 0.2, ease: ease.outBack });
    if (this.state.tapOff()) void this.ctx.say('life.look');
  }

  private tapShowMe() {
    if (this.busy || this.finished) return;
    const b = this.button;
    if (b) {
      this.ctx.tw.kill(b.scale);
      b.scale.set(0.9);
      void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    }
    const news = this.state.showMe();
    if (news) this.heard(news);
  }

  /** A change lit, found or shown: light it on both pictures, say it, and move on once the pair is settled. */
  private heard(news: CompareNews) {
    this.drawLights();
    const k = (this.layout as CompareLayout).frameScale;
    for (const f of this.frames) {
      this.ctx.tw.kill(f.scale);
      f.scale.set(k * 1.03);
      void this.ctx.tw.to(f.scale, { x: k, y: k }, { duration: 0.25, ease: ease.outBack });
    }
    const i = this.state.pair?.changes.findIndex((c) => c.change === news.change) ?? 0;
    sfx.bell(4 + this.state.pairIndex * 2 + i * 2);
    const said = this.ctx.say(CHANGE_LINE[news.change]);
    if (!news.settled) return;
    this.busy = true;
    void said.then(async () => {
      if (!this.ctx.alive) return;
      await this.ctx.tw.wait(0.5);
      if (!this.ctx.alive) return;
      if (news.done) {
        if (this.state.finishCompare()) {
          this.busy = false;
          await this.finale(Promise.resolve());
        }
        return;
      }
      this.state.nextPair();
      this.busy = false;
      this.build();
      this.askPair();
    });
  }

  // ----- help and restart -----

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    // At level 3 the pause sheet's hint is Show me.
    if (this.state.plan.compare) return this.tapShowMe();
    const a = this.state.askHint();
    if (!a) return;
    this.help(a);
  }

  private help(a: HintAction) {
    if (a.kind === 'change') return;
    if (a.kind === 'slide') {
      this.release();
      this.target = a.t;
      if (this.state.plan.snapshots) this.glowOn = 'camera';
    } else this.glowOn = a.kind === 'camera' ? 'camera' : 'basket';
  }

  /** Back to the egg with an empty strip; hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.state.restart();
    this.shown = this.target = 0;
    this.glowOn = null;
    this.build();
  }

  // ----- the ghost finger -----

  private spot(t: number) {
    return { on: this.ribbonHit, x: xAtT(this.layout, t), y: this.layout.ribbon.y };
  }

  showMove(): TouchIntent | null {
    return this.next();
  }

  autotouch(): TouchIntent | null {
    return this.next();
  }

  /** The next helpful touch: slide the handle into the next stage, snap it, or tap the basket. */
  private next(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout || this.dragId !== null) return null;
    if (Math.abs(this.target - this.shown) > 0.002) return null;
    const a = this.state.hintAction();
    if (!a) return null;
    if (a.kind === 'change') {
      const box = this.state.pair?.changes.find((c) => c.change === a.change)?.boxes[0];
      const f = this.frames[1];
      if (!box || !f) return null;
      return { tap: { on: f, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 }, pause: 1.2 };
    }
    if (a.kind === 'slide') {
      const mid = (this.shown + a.t) / 2;
      return {
        trace: this.spot(this.shown),
        via: [this.spot(mid), this.spot(a.t)],
        receiver: this.ribbonHit,
        pause: 1.4,
      };
    }
    if (!this.button?.visible) return null;
    return { tap: { on: this.button }, pause: 0.8 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`); level 4 is the grasshopper's own scene. */
export const create: GameModule['create'] = (ctx) =>
  planFor(ctx.level).level === 4 ? new HopperLab(ctx) : new LifeStoryLab(ctx);
