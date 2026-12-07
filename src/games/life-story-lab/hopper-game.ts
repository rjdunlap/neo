import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  cameraArt,
  changeLight,
  glowArt,
  handleArt,
  type HandleArt,
  ribbonArt,
  sceneArt,
  showMeArt,
  slotFrame,
} from './art';
import {
  CARD_H,
  CARD_W,
  type CardNews,
  HOPPER_PAIR,
  HOPPER_ROW,
  HOPPER_SPAN_START,
  HOPPER_STAGES,
  type HopperChange,
  type HopperHint,
  hopperGrowth,
  hopperLayout,
  hopperMoultsBy,
  type HopperMoveNews,
  type HopperStage,
  hopperStageAt,
  HopperState,
  MONARCH_ROW,
  type Nudge,
  type PairNews,
  sameCard,
  STRIP_TARGETS,
  type StripCard,
  stripCompareLayout,
  type StripLayout,
} from './hopper';
import {
  grassArt,
  HOPPER_PERCH,
  hopperAdultArt,
  hopperEggArt,
  hopperSkinArt,
  hopperSnapshotArt,
  hopperStageIcon,
  nymphArt,
  rowBadge,
  stripCardArt,
} from './hopper-art';
import {
  CAMERA,
  changeAt,
  type CompareLayout,
  compareLayout,
  FRAME_H,
  FRAME_W,
  HANDLE,
  type LifeLayout,
  RIBBON_H,
  SHOW_H,
  SHOW_W,
  SLOT_H,
  SLOT_W,
  tAtX,
  xAtT,
} from './logic';

const STAGE_LINE: Record<HopperStage, LineId> = {
  egg: 'life.four.stage.egg',
  nymph: 'life.four.stage.nymph',
  adult: 'life.four.stage.adult',
};
const CHANGE_LINE: Record<HopperChange, LineId> = { wings: 'life.change.wings', size: 'life.change.size' };
const NUDGE_LINE: Record<Nudge, LineId> = {
  chrysalis: 'life.four.nudge.chrysalis',
  caterpillar: 'life.four.nudge.caterpillar',
  afterEgg: 'life.four.nudge.afterEgg',
};
/** The handle glides toward the finger at most this far along the ribbon each second, as at levels 1–3. */
const GLIDE = 1.4;

/** Level 4, *Two kinds of growing*: the grasshopper's ribbon and strip, nymph → adult, then the two rows. */
export class HopperLab implements Game {
  readonly state = new HopperState();
  layout: LifeLayout | null = null;
  strips: StripLayout | null = null;
  shown = 0;
  target = 0;
  busy = false;
  finished = false;

  private view: View;
  private readonly world = new Container();
  readonly ribbonHit = new Container();
  handle: HandleArt | null = null;
  button: Container | null = null;
  private animals = {} as Record<HopperStage, Container>;
  private nymph: Container | null = null;
  private skins: Graphics[] = [];
  private slots: Container[] = [];
  frames: Container[] = [];
  private lights: Container[] = [];
  cards: { card: StripCard; view: Container }[] = [];
  private readonly glow = glowArt(96);
  private glowOn = false;
  private dragId: number | null = null;
  private backFor = 0;
  private clock = 0;
  private animalScale = 1;
  private shownStage: HopperStage = 'egg';

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.world);
    this.ribbonHit.eventMode = 'static';
    this.ribbonHit.cursor = 'grab';
    this.ribbonHit.on('pointerdown', (e: FederatedPointerEvent) => this.down(e));
    this.ribbonHit.on('globalpointermove', (e: FederatedPointerEvent) => this.move(e));
    const up = (e: PointerEvent) => {
      if (e.pointerId === this.dragId) this.release();
    };
    this.ribbonHit.on('pointerup', (e: FederatedPointerEvent) => up(e as unknown as PointerEvent));
    this.ribbonHit.on('pointerupoutside', (e: FederatedPointerEvent) => up(e as unknown as PointerEvent));
    ctx.listen(window, 'pointerup', up, true);
    ctx.listen(window, 'pointercancel', up, true);
    ctx.listen(document, 'visibilitychange', () => this.release());
  }

  readonly level = 4;

  start() {
    this.build();
    void this.ctx.instruct('life.four.ask.watch');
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
    this.button = null;
    this.handle = null;
    this.nymph = null;
    this.skins = [];
    this.slots = [];
    this.frames = [];
    this.lights = [];
    this.cards = [];
    this.layout = null;
    this.strips = null;
    const v = this.view;
    const phase = this.state.phase;
    if (phase === 'compareStrips') this.buildStrips(v);
    else {
      const l = (this.layout = phase === 'comparePair' ? compareLayout(v) : hopperLayout(v));
      this.buildMeadow(l, phase === 'comparePair');
      if (phase === 'comparePair') this.buildFrames(l as CompareLayout);
      else this.buildStrip(l);
      const b = (this.button = phase === 'comparePair' ? showMeArt(SHOW_W, SHOW_H) : cameraArt(CAMERA));
      const [bw, bh] = phase === 'comparePair' ? [SHOW_W, SHOW_H] : [CAMERA, CAMERA];
      b.hitArea = new Rectangle(-bw / 2, -bh / 2, bw, bh);
      onTap(b, () => (phase === 'comparePair' ? this.tapShowMe() : this.tapCamera()), { cooldown: 300 });
      b.position.set(l.button.x, l.button.y);
      this.world.addChild(b);
    }
    this.world.addChild(this.glow);
    this.draw();
  }

  private buildMeadow(l: LifeLayout, small: boolean) {
    const v = this.view;
    this.world.addChild(sceneArt(v.w, v.h, l.plant.y - 8));
    const grass = grassArt();
    grass.position.set(l.plant.x, l.plant.y);
    grass.scale.set(l.plantScale);
    this.world.addChild(grass);
    this.animalScale = Math.max(l.plantScale, small ? 0.4 : 0.8) * 0.8;
    const at = (s: HopperStage) => ({
      x: l.plant.x + HOPPER_PERCH[s].x * l.plantScale,
      y: l.plant.y + HOPPER_PERCH[s].y * l.plantScale,
    });
    this.skins = [-150, 150].map((dx) => {
      const k = hopperSkinArt();
      const p = at('nymph');
      k.position.set(p.x + dx * l.plantScale, l.plant.y - 20 * l.plantScale);
      k.scale.set(this.animalScale * 0.6 * (dx < 0 ? 0.8 : 0.95));
      this.world.addChild(k);
      return k;
    });
    const make = (s: HopperStage, art: Container) => {
      const holder = new Container();
      holder.addChild(art);
      const p = at(s);
      holder.position.set(p.x, p.y);
      holder.scale.set(s === 'egg' ? this.animalScale * 0.9 : this.animalScale);
      this.world.addChild(holder);
      this.animals[s] = holder;
    };
    make('egg', hopperEggArt());
    this.nymph = nymphArt();
    make('nymph', this.nymph);
    make('adult', hopperAdultArt());
    this.shownStage = hopperStageAt(this.shown);

    const r = l.ribbon;
    this.world.addChild(ribbonArt(r.x0, r.x1, r.y, RIBBON_H));
    for (const s of HOPPER_STAGES) {
      const m = hopperStageIcon(s, s === 'egg' ? 56 : 80, 0.5);
      m.position.set(xAtT(l, HOPPER_SPAN_START[s]) + (s === 'egg' ? 0 : 40), r.y - 8);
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
  }

  private buildStrip(l: LifeLayout) {
    this.slots = HOPPER_STAGES.map((s, i) => {
      const c = new Container();
      c.position.set(l.slots[i].x, l.slots[i].y);
      c.scale.set(l.slotScale);
      c.eventMode = 'none';
      this.world.addChild(c);
      this.drawSlot(c, s);
      return c;
    });
  }

  private drawSlot(c: Container, s: HopperStage) {
    for (const k of c.removeChildren()) k.destroy({ children: true });
    c.addChild(slotFrame(SLOT_W, SLOT_H));
    const at = this.state.snaps.get(s);
    const pic = hopperStageIcon(s, s === 'egg' ? 80 : 120, at === undefined ? 0.6 : hopperGrowth(at));
    pic.y = 6;
    pic.alpha = at === undefined ? 0.22 : 1;
    c.addChild(pic);
  }

  private buildFrames(l: CompareLayout) {
    ([HOPPER_PAIR.from, HOPPER_PAIR.to] as const).forEach((stage, i) => {
      const f = new Container();
      f.addChild(hopperSnapshotArt(stage));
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
    for (const lit of this.lights) {
      for (const k of lit.removeChildren()) k.destroy();
      for (const ch of HOPPER_PAIR.changes)
        if (this.state.found.has(ch.change))
          for (const [x0, y0, x1, y1] of ch.boxes) lit.addChild(changeLight(x0, y0, x1, y1));
    }
  }

  private buildStrips(v: View) {
    const L = (this.strips = stripCompareLayout(v));
    // Plain meadow behind the rows: the ground sits below the lower row.
    this.world.addChild(
      sceneArt(v.w, v.h, Math.min(v.h - 60, L.hopper[0].y + (CARD_H * L.cardScale) / 2 + 30)),
    );
    const k = L.cardScale;
    (['monarch', 'hopper'] as const).forEach((sp, r) => {
      const badge = rowBadge(sp);
      badge.position.set(L.badges[r].x, L.badges[r].y);
      this.world.addChild(badge);
    });
    const add = (card: StripCard, x: number, y: number) => {
      const c = new Container();
      c.addChild(stripCardArt(card, CARD_W, CARD_H));
      c.position.set(x, y);
      c.scale.set(k);
      c.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      onTap(c, () => this.tapCard(card, c), { cooldown: 250 });
      this.world.addChild(c);
      this.cards.push({ card, view: c });
    };
    MONARCH_ROW.forEach((card, i) => add(card, L.monarch[i].x, L.monarch[i].y));
    HOPPER_ROW.forEach((card, i) => add(card, L.hopper[i].x, L.hopper[i].y));
    this.drawCardLights();
    const b = (this.button = showMeArt(SHOW_W, SHOW_H));
    b.hitArea = new Rectangle(-SHOW_W / 2, -SHOW_H / 2, SHOW_W, SHOW_H);
    onTap(b, () => this.tapShowMe(), { cooldown: 300 });
    b.position.set(L.button.x, L.button.y);
    this.world.addChild(b);
  }

  /** The cards already settled (the chrysalis after step 0, the nymph at the end) keep a gold edge. */
  private drawCardLights() {
    const settled = STRIP_TARGETS.filter((_, i) => i < this.state.stripStep || this.state.finished);
    for (const { card, view } of this.cards) {
      const old = view.getChildByLabel('lit');
      if (old) old.destroy();
      if (!settled.some((t) => sameCard(t, card))) continue;
      const g = changeLight(-CARD_W / 2, -CARD_H / 2, CARD_W / 2, CARD_H / 2);
      g.label = 'lit';
      view.addChild(g);
    }
  }

  // ----- the ribbon -----

  private down(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.dragId !== null || !this.handle || palmOnGlass()) return;
    this.dragId = e.pointerId;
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
    if (!this.layout) return;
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
    const on = this.glowOn && this.button ? this.button : null;
    this.glow.visible = !!on;
    if (on) {
      this.glow.position.set(on.x, on.y);
      this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    }
    if (!l || !this.handle) return;
    const t = this.shown;
    this.handle.position.set(xAtT(l, t), l.ribbon.y);
    this.handle.back.visible = this.backFor > 0;
    const stage = hopperStageAt(t);
    for (const s of HOPPER_STAGES) this.animals[s].visible = s === stage;
    if (stage !== this.shownStage) {
      const forward = HOPPER_STAGES.indexOf(stage) > HOPPER_STAGES.indexOf(this.shownStage);
      this.shownStage = stage;
      if (forward) {
        const h = this.animals[stage];
        const k = h.scale.x;
        this.ctx.tw.kill(h.scale);
        h.scale.set(k * 0.8);
        void this.ctx.tw.to(h.scale, { x: k, y: k }, { duration: 0.35, ease: ease.outBack });
      }
    }
    this.nymph?.scale.set(0.5 + 0.5 * hopperGrowth(t));
    const shed = hopperMoultsBy(t);
    this.skins.forEach((k, i) => (k.visible = stage !== 'egg' && i < shed));
  }

  private hear(news: HopperMoveNews) {
    if (news.stage) {
      sfx.bell(4 + HOPPER_STAGES.indexOf(news.stage) * 2);
      void this.ctx.say(STAGE_LINE[news.stage]);
    } else if (news.moult) void this.ctx.say('life.four.moult');
    else if (news.back) void this.ctx.say('life.back');
  }

  // ----- the camera -----

  private tapCamera() {
    if (this.busy || this.finished || !this.button) return;
    const shot = this.state.snap();
    if (!shot) return;
    this.glowOn = false;
    const cam = this.button;
    this.ctx.tw.kill(cam.scale);
    cam.scale.set(0.88);
    void this.ctx.tw.to(cam.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    sfx.snip();
    this.flash();
    const i = HOPPER_STAGES.indexOf(shot.stage);
    const slot = this.slots[i];
    if (slot && this.layout) {
      this.drawSlot(slot, shot.stage);
      const s = this.layout.slotScale;
      slot.scale.set(s * 1.15);
      void this.ctx.tw.to(slot.scale, { x: s, y: s }, { duration: 0.3, ease: ease.outBack });
    }
    sfx.bell(4 + i * 2);
    const said = this.ctx.say(STAGE_LINE[shot.stage]);
    if (shot.full) this.nextPhase(said, 'life.four.ask.pair');
  }

  private flash() {
    const f = new Graphics().rect(0, 0, this.view.w, this.view.h).fill({ color: 0xffffff, alpha: 0.55 });
    f.eventMode = 'none';
    this.world.addChild(f);
    void this.ctx.tw.to(f, { alpha: 0 }, { duration: 0.35 }).then(() => {
      if (!f.destroyed) f.destroy();
    });
  }

  /** After a line, on to the next phase: rebuild for it and ask its question. */
  private nextPhase(after: Promise<void>, ask: LineId) {
    this.busy = true;
    this.glowOn = false;
    this.release();
    void after.then(async () => {
      if (!this.ctx.alive) return;
      await this.ctx.tw.wait(0.5);
      if (!this.ctx.alive) return;
      this.busy = false;
      if (!this.state.advance()) return;
      this.build();
      void this.ctx.instruct(ask);
    });
  }

  // ----- nymph → adult -----

  private tapFrame(f: Container, e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.state.phase !== 'comparePair' || this.state.pairSettled) return;
    const p = f.toLocal(e.global);
    const change = changeAt(HOPPER_PAIR, p.x, p.y) as HopperChange | null;
    if (change) {
      const news = this.state.tapChange(change);
      if (news) this.heardPair(news);
      return;
    }
    sfx.tick();
    const k = (this.layout as CompareLayout).frameScale;
    this.ctx.tw.kill(f.scale);
    f.scale.set(k * 0.97);
    void this.ctx.tw.to(f.scale, { x: k, y: k }, { duration: 0.2, ease: ease.outBack });
    if (this.state.tapOff()) void this.ctx.say('life.look');
  }

  private heardPair(news: PairNews) {
    this.drawLights();
    const k = (this.layout as CompareLayout).frameScale;
    for (const f of this.frames) {
      this.ctx.tw.kill(f.scale);
      f.scale.set(k * 1.03);
      void this.ctx.tw.to(f.scale, { x: k, y: k }, { duration: 0.25, ease: ease.outBack });
    }
    sfx.bell(news.change === 'wings' ? 4 : 6);
    const said = this.ctx.say(CHANGE_LINE[news.change]);
    if (!news.settled) return;
    const done = said.then(() => (this.ctx.alive ? this.ctx.say('life.four.pair.done') : undefined));
    this.nextPhase(done, 'life.four.ask.chrysalis');
  }

  // ----- the two rows -----

  private tapCard(card: StripCard, view: Container) {
    if (this.busy || this.finished) return;
    const news = this.state.tapCard(card);
    if (news) this.heardCard(news, view);
  }

  private heardCard(news: CardNews, view?: Container) {
    const k = this.strips?.cardScale ?? 1;
    if (news.kind === 'nudge') {
      sfx.tick();
      if (view) {
        this.ctx.tw.kill(view);
        this.ctx.tw.kill(view.scale);
        view.scale.set(k * 0.94);
        void this.ctx.tw.to(view.scale, { x: k, y: k }, { duration: 0.25, ease: ease.outBack });
      }
      void this.ctx.say(news.look ? 'life.four.look' : NUDGE_LINE[news.nudge]);
      return;
    }
    this.drawCardLights();
    const target = this.cards.find((c) => sameCard(c.card, STRIP_TARGETS[news.step]))?.view;
    if (target) {
      this.ctx.tw.kill(target.scale);
      target.scale.set(k * 1.1);
      void this.ctx.tw.to(target.scale, { x: k, y: k }, { duration: 0.3, ease: ease.outBack });
    }
    sfx.bell(news.step === 0 ? 6 : 8);
    if (news.step === 0) {
      this.busy = true;
      void this.ctx.say('life.four.got.chrysalis').then(() => {
        if (!this.ctx.alive || this.state.phase !== 'compareStrips') return;
        this.busy = false;
        void this.ctx.instruct('life.four.ask.nymph');
      });
      return;
    }
    void this.finale(this.ctx.say('life.four.got.nymph'));
  }

  private async finale(after: Promise<void>) {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.glowOn = false;
    this.release();
    await after;
    if (!this.ctx.alive) return;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('life.four.done');
    await this.ctx.tw.wait(0.6);
    if (this.ctx.alive) this.ctx.finish({ misses: 0, hints: this.state.hints });
  }

  // ----- Show me, help and restart -----

  private tapShowMe() {
    if (this.busy || this.finished) return;
    const b = this.button;
    if (b) {
      this.ctx.tw.kill(b.scale);
      b.scale.set(0.9);
      void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    }
    const news = this.state.showMe();
    if (!news) return;
    if ('change' in news) this.heardPair(news);
    else this.heardCard(news);
  }

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    if (this.state.phase !== 'ribbon') return this.tapShowMe();
    const a = this.state.askHint();
    if (a) this.help(a);
  }

  private help(a: HopperHint) {
    if (a.kind === 'slide') {
      this.release();
      this.target = a.t;
    }
    if (a.kind === 'slide' || a.kind === 'camera') this.glowOn = true;
  }

  /** Back to the grasshopper's egg with an empty strip; hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.state.restart();
    this.shown = this.target = 0;
    this.glowOn = false;
    this.busy = false;
    this.build();
  }

  // ----- the ghost finger -----

  private spot(t: number) {
    const l = this.layout as LifeLayout;
    return { on: this.ribbonHit, x: xAtT(l, t), y: l.ribbon.y };
  }

  showMove(): TouchIntent | null {
    return this.next();
  }

  autotouch(): TouchIntent | null {
    return this.next();
  }

  /** The next helpful touch in whichever phase is showing. */
  private next(): TouchIntent | null {
    if (this.busy || this.finished || this.dragId !== null) return null;
    if (this.layout && Math.abs(this.target - this.shown) > 0.002) return null;
    const a = this.state.hintAction();
    if (!a) return null;
    if (a.kind === 'card') {
      const v = this.cards.find((c) => sameCard(c.card, a.card))?.view;
      return v ? { tap: { on: v }, pause: 1.2 } : null;
    }
    if (a.kind === 'change') {
      const box = HOPPER_PAIR.changes.find((c) => c.change === a.change)?.boxes[0];
      const f = this.frames[1];
      if (!box || !f) return null;
      return { tap: { on: f, x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2 }, pause: 1.2 };
    }
    if (a.kind === 'slide' && this.layout) {
      const mid = (this.shown + a.t) / 2;
      return {
        trace: this.spot(this.shown),
        via: [this.spot(mid), this.spot(a.t)],
        receiver: this.ribbonHit,
        pause: 1.4,
      };
    }
    if (a.kind === 'camera' && this.button) return { tap: { on: this.button }, pause: 0.8 };
    return null;
  }
}
