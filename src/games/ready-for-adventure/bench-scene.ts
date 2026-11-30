import { Container, Graphics, Rectangle, Sprite } from 'pixi.js';
import { gradientTexture } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { CompanionRig } from '../../creatures/companion';
import type { LineId } from '../../content/voice-script';
import type { Game, GameContext, Spot, TouchIntent } from '../types';
import {
  beaterPic,
  drawBag,
  drawCard,
  drawShelfSpot,
  drawWorkbench,
  drumPic,
  flagPic,
  railTick,
  ribbonPic,
  starPic,
  strapPic,
  type Look,
} from './art';
import type { PropId, Rect } from './logic';
import { playParade } from './parade';
import {
  OWNER,
  STRIP_ORDER,
  applyBench,
  askBenchHint,
  assistSteps,
  benchDone,
  benchLayout,
  hintFor,
  holder,
  isReady,
  jobHint,
  judgeBench,
  other,
  restartBench,
  startBench,
  waitsFor,
  type BenchAction,
  type BenchDragged,
  type BenchLayout,
  type BenchPart,
  type BenchProp,
  type BenchState,
  type BenchTarget,
  type BenchVerdict,
} from './workbench';

interface Obj {
  prop?: BenchProp;
  part?: BenchPart;
  node: Container;
  pic: Container;
  size: number;
  drag: DragHandle;
}

const TAP_SLOP = 18;
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const near = (r: Rect, x: number, y: number, m: number) =>
  x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;
const dragOf = (o: Obj): BenchDragged => (o.prop ? { prop: o.prop } : { part: o.part! });

const hintLine = (a: BenchAction): LineId =>
  ('place' in a
    ? `ready.hint.place-${a.place}`
    : 'park' in a
      ? `ready.hint.park-${a.park}`
      : 'attach' in a
        ? `ready.hint.attach-${a.attach}`
        : `ready.hint.pack-${a.pack}`) as LineId;

/** Ready for Adventure level 5: two props, two parts each, one workbench (docs/definitions/ready-for-adventure-5.md). */
export class BenchScene implements Game {
  readonly state: BenchState;
  private view: View;
  private readonly look: Look;
  private readonly bg = new Sprite(gradientTexture(0xbfe6fb, 0xfff1d0));
  private readonly world = new Container();
  readonly benchNode = new Graphics();
  private readonly benchFlash = new Graphics();
  private readonly shelfG = new Graphics();
  private readonly shelfSpots: Container[] = [];
  private readonly trayG = new Graphics();
  readonly bagNode = new Container();
  private readonly bag = new Graphics();
  readonly cardNode = new Container();
  private readonly stripNode = new Container();
  private readonly strip: { part: BenchPart; node: Container }[] = [];
  private readonly glow = new Graphics();
  readonly objs: Obj[] = [];
  private readonly rig: CompanionRig;
  private l: BenchLayout | null = null;
  private selected: Obj | null = null;
  /** The ghost finger has shown the busy-bench nudge once. */
  private demoNudged = false;
  finished = false;
  private gone = false;
  private parading = false;
  private finishedCalled = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.state = startBench(ctx.rng);
    const r = this.state.round;
    this.look = { flagShape: r.flagShape, ribbonPattern: r.ribbonPattern, drumPattern: r.drumPattern };
    this.glow.eventMode = 'none';
    this.benchFlash.eventMode = 'none';
    this.benchFlash.alpha = 0;
    this.trayG.eventMode = 'none';
    this.shelfG.eventMode = 'none';
    this.benchNode.eventMode = 'static';
    onTap(this.benchNode, () => this.tapBench(), { cooldown: 120 });
    for (let i = 0; i < 2; i++) {
      const spot = new Container();
      spot.eventMode = 'static';
      onTap(spot, () => this.tapShelf(), { cooldown: 120 });
      this.shelfSpots.push(spot);
    }
    this.bagNode.addChild(this.bag);
    this.bagNode.eventMode = 'static';
    this.bagNode.hitArea = new Rectangle(-115, -105, 230, 210);
    onTap(this.bagNode, () => this.tapBag(), { cooldown: 120 });
    this.cardNode.addChild(drawCard(['flag', 'drum'], this.look, (id) => this.propPicture(id, true)).node);
    this.cardNode.eventMode = 'static';
    this.cardNode.hitArea = new Rectangle(-150, -85, 300, 170);
    onTap(this.cardNode, () => this.sayRequest(), { cooldown: 400 });
    this.buildStrip();
    this.world.addChild(
      this.shelfG,
      ...this.shelfSpots,
      this.trayG,
      this.benchNode,
      this.benchFlash,
      this.bagNode,
    );
    for (const p of r.shelf) this.world.addChild(this.makeObj({ prop: p }).node);
    for (const x of r.tray) this.world.addChild(this.makeObj({ part: x }).node);
    this.rig = ctx.companion();
    this.rig.scale.set(0.5);
    this.rig.eventMode = 'static';
    this.rig.hitArea = this.rig.touchArea(60);
    onTap(
      this.rig,
      () => {
        this.rig.poke();
        sfx.pop(7);
        this.sayRequest();
      },
      { cooldown: 400 },
    );
    ctx.track(this.rig);
    ctx.stage.addChild(this.bg, this.world, this.stripNode, this.cardNode, this.glow, this.rig);
    drawBag(this.bag, false);
    this.layout(this.view);
  }

  start() {
    void this.ctx.instruct('ready.instruct.5' as LineId);
  }

  resize(v: View) {
    this.view = v;
    this.layout(v);
  }

  destroy() {
    this.gone = true;
    for (const o of this.objs) o.drag.destroy();
    this.ctx.untrack(this.rig);
  }

  // ---- Building ---------------------------------------------------------------------------------------------------

  /** A prop as it stands: with exactly the parts it has (dashed where one is missing), or fully dressed. */
  private propPicture(id: PropId, dressed = false): Container {
    const on = (x: BenchPart) => dressed || this.state.on.has(x);
    if (id === 'flag')
      return flagPic(
        this.look.flagShape,
        this.look.ribbonPattern,
        on('ribbon'),
        on('star') ? 'on' : 'missing',
      );
    return drumPic(this.look.drumPattern, on('beater'), false, on('strap') ? 'on' : 'missing');
  }

  private partPicture(x: BenchPart): Container {
    if (x === 'ribbon') return ribbonPic(this.look.ribbonPattern);
    if (x === 'beater') return beaterPic();
    return x === 'star' ? starPic() : strapPic(this.look.drumPattern);
  }

  private makeObj(what: { prop: BenchProp } | { part: BenchPart }): Obj {
    const node = new Container();
    const pic = new Container();
    pic.eventMode = 'none';
    node.addChild(pic);
    const size = 'prop' in what ? 150 : 120;
    const o: Obj = { ...what, node, pic, size, drag: undefined as unknown as DragHandle };
    node.hitArea = new Rectangle(-size / 2, -size / 2, size, size);
    o.drag = draggable(node, this.ctx.tw, {
      onPick: () => {
        sfx.pluck(4, 0.2);
        this.deselect();
      },
      onDrop: (x, y) => this.dropped(o, x, y),
    });
    this.drawObj(o);
    this.objs.push(o);
    return o;
  }

  private drawObj(o: Obj) {
    o.pic.removeChildren().forEach((c) => c.destroy({ children: true }));
    const p = o.prop ? this.propPicture(o.prop) : this.partPicture(o.part!);
    p.scale.set(o.prop ? 1 : 0.96);
    o.pic.addChild(p);
  }

  private buildStrip() {
    for (const part of STRIP_ORDER) {
      const node = new Container();
      node.addChild(railTick(false));
      const pic = this.partPicture(part);
      pic.scale.set(0.62);
      pic.eventMode = 'none';
      node.addChild(pic);
      node.eventMode = 'static';
      node.hitArea = new Rectangle(-50, -50, 100, 100);
      onTap(node, () => this.tapStrip(part), { cooldown: 300 });
      this.stripNode.addChild(node);
      this.strip.push({ part, node });
    }
  }

  // ---- Layout -----------------------------------------------------------------------------------------------------

  private obj(id: BenchProp | BenchPart): Obj {
    return this.objs.find((o) => o.prop === id || o.part === id)!;
  }

  /** Where the bench prop stands: on the table top. */
  private benchSpot(): { x: number; y: number } {
    const b = this.l!.bench;
    return { x: b.x + b.w / 2, y: b.y + b.h * 0.52 - 70 };
  }

  private homeOf(o: Obj): { x: number; y: number } {
    const l = this.l!;
    if (o.part) return center(l.tray[this.state.round.tray.indexOf(o.part)]);
    const w = this.state.where[o.prop!];
    if (w === 'bench') return this.benchSpot();
    if (w === 'bag') return center(l.bag);
    return center(l.shelf[this.state.round.shelf.indexOf(o.prop!)]);
  }

  private layout(v: View) {
    const l = benchLayout(v);
    this.bg.width = v.w;
    this.bg.height = v.h;
    if (!l) return;
    this.l = l;
    if (this.parading) return;
    this.benchNode.position.set(l.bench.x, l.bench.y);
    this.benchNode.hitArea = new Rectangle(-20, -20, l.bench.w + 40, l.bench.h + 40);
    this.benchFlash.clear();
    this.benchFlash
      .roundRect(l.bench.x - 14, l.bench.y - 14, l.bench.w + 28, l.bench.h + 28, 30)
      .stroke({ width: 10, color: 0xfff08a, alpha: 0.95 });
    this.shelfG.clear();
    l.shelf.forEach((r, i) => {
      drawShelfSpot(this.shelfG, r.x, r.y, r.w, r.h);
      this.shelfSpots[i].position.set(r.x, r.y);
      this.shelfSpots[i].hitArea = new Rectangle(0, 0, r.w, r.h);
    });
    const t = l.tray.reduce(
      (a, r) => ({
        x: Math.min(a.x, r.x),
        y: Math.min(a.y, r.y),
        r: Math.max(a.r, r.x + r.w),
        b: Math.max(a.b, r.y + r.h),
      }),
      { x: 1e9, y: 1e9, r: 0, b: 0 },
    );
    this.trayG.clear();
    this.trayG
      .roundRect(t.x - 16, t.y - 16, t.r - t.x + 32, t.b - t.y + 32, 24)
      .fill({ color: 0xffffff, alpha: 0.35 })
      .stroke({ width: 5, color: 0xc9b57f, alpha: 0.8 });
    this.bagNode.position.set(l.bag.x + l.bag.w / 2, l.bag.y + l.bag.h / 2);
    this.cardNode.position.set(l.card.x + l.card.w / 2, l.card.y + l.card.h / 2);
    this.strip.forEach((s, i) => {
      const c = center(l.strip[i]);
      s.node.position.set(c.x, c.y);
    });
    for (const o of this.objs) {
      o.drag.home = this.homeOf(o);
      if (!o.drag.dragging) o.node.position.set(o.drag.home.x, o.drag.home.y);
    }
    this.rig.position.set(l.companion.x, l.companion.y);
    this.refresh();
  }

  /** After any change: the workbench's empty outline, the action strip and the glow. */
  private refresh() {
    if (!this.l) return;
    const h = holder(this.state);
    drawWorkbench(this.benchNode, this.l.bench.w, this.l.bench.h, h === null);
    for (const s of this.strip) {
      const done = this.state.on.has(s.part);
      s.node.getChildAt(0).destroy();
      s.node.addChildAt(railTick(done), 0);
      const owner = OWNER[s.part];
      s.node.alpha = h === owner ? 1 : h ? 0.5 : 0.8;
    }
    this.drawGlow();
  }

  // ---- Speech -----------------------------------------------------------------------------------------------------

  private sayRequest() {
    if (this.finished || this.parading) return;
    void this.ctx.say('ready.request.flag-drum' as LineId);
  }

  private tapStrip(part: BenchPart) {
    if (this.finished || this.parading) return;
    sfx.pop(4);
    const w = waitsFor(this.state, part);
    void this.ctx.say((w ? `ready.wait.${part}.${w}` : `ready.hint.attach-${part}`) as LineId);
  }

  // ---- Gestures ---------------------------------------------------------------------------------------------------

  private locked = () => this.finished || this.parading;

  private targetAt(self: Obj, x: number, y: number): BenchTarget | null {
    const l = this.l;
    if (!l) return null;
    const visible = (o: Obj) => o !== self && o.node.visible;
    if (self.part) {
      for (const o of this.objs)
        if (o.prop && visible(o) && Math.hypot(x - o.node.x, y - o.node.y) < o.size / 2 + 25)
          return { prop: o.prop };
      if (near(l.bench, x, y, 20)) return { bench: true };
      if (near(l.bag, x, y, 20)) return { bag: true };
      return null;
    }
    if (near(l.bag, x, y, 20)) return { bag: true };
    if (near(l.bench, x, y, 20)) return { bench: true };
    if (l.shelf.some((r) => near(r, x, y, 20))) return { shelf: true };
    for (const o of this.objs)
      if (o.part && visible(o) && Math.hypot(x - o.node.x, y - o.node.y) < o.size / 2 + 25)
        return { part: o.part };
    return null;
  }

  private dropped(o: Obj, x: number, y: number): boolean {
    if (this.locked()) return false;
    if (Math.hypot(x - o.drag.home.x, y - o.drag.home.y) < TAP_SLOP) {
      this.tapObj(o);
      return false;
    }
    const t = this.targetAt(o, x, y);
    return t ? this.gesture(o, t) : false;
  }

  /** What tapping `to` means for the selected `from`: a prop onto the bench prop is the bench, onto a shelf prop the shelf. */
  private tapTarget(from: Obj, to: Obj): BenchTarget {
    if (to.part) return { part: to.part };
    if (from.prop) return this.state.where[to.prop!] === 'bench' ? { bench: true } : { shelf: true };
    return { prop: to.prop! };
  }

  private tapObj(o: Obj) {
    if (this.selected && this.selected !== o) {
      const from = this.selected;
      this.deselect();
      this.gesture(from, this.tapTarget(from, o), true);
      return;
    }
    if (this.selected === o) return this.deselect();
    const lit = this.litObjs();
    if (lit.includes(o)) return this.assist();
    this.selected = o;
    sfx.pluck(5, 0.2);
    this.drawGlow();
  }

  private tapBench() {
    if (this.locked()) return;
    if (this.selected) {
      const from = this.selected;
      this.deselect();
      this.gesture(from, { bench: true }, true);
      return;
    }
    const a = this.litAction();
    if (a && 'place' in a) return this.assist();
    this.deselect();
  }

  private tapShelf() {
    if (this.locked()) return;
    if (this.selected) {
      const from = this.selected;
      this.deselect();
      this.gesture(from, { shelf: true }, true);
      return;
    }
    this.deselect();
  }

  private tapBag() {
    sfx.pop(5);
    this.ctx.tw.kill(this.bagNode.scale);
    this.bagNode.scale.set(0.95);
    void this.ctx.tw.to(this.bagNode.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    if (this.locked()) return;
    if (this.selected) {
      const from = this.selected;
      this.deselect();
      this.gesture(from, { bag: true }, true);
      return;
    }
    const a = this.litAction();
    if (a && 'pack' in a) this.assist();
  }

  private deselect() {
    this.selected = null;
    this.drawGlow();
  }

  /** Judge and perform a deliberate gesture. Returns whether the drag was taken (else it floats home). */
  private gesture(from: Obj, target: BenchTarget, byTap = false): boolean {
    const v = judgeBench(this.state, dragOf(from), target);
    if (v.kind === 'free') return false;
    const out = applyBench(this.state, v);
    if (v.kind === 'act') {
      this.perform(v.action);
      return true;
    }
    if (byTap)
      void this.ctx.tw.to(from.node, { x: from.drag.home.x, y: from.drag.home.y }, { duration: 0.1 });
    if (v.kind === 'nudge') {
      this.nudge(v);
      return false;
    }
    // A refusal: a gentle boing, the companion wiggles, and the line says why.
    sfx.boing();
    this.rig.wiggle();
    void this.ctx.say(
      (v.reason === 'notReady' ? `ready.notyet2.${v.prop}.${v.part}` : `ready.part.${v.part}`) as LineId,
    );
    if (out.glowed) this.drawGlow();
    return false;
  }

  /** The bench rule shown, never counted: the bench prop bounces, or the bench glows for a second. */
  private nudge(v: Extract<BenchVerdict, { kind: 'nudge' }>) {
    const { tw } = this.ctx;
    sfx.pluck(2, 0.2);
    this.rig.poke();
    if (v.why === 'busy') {
      this.demoNudged = true;
      const o = this.obj(v.prop);
      tw.kill(o.node.scale);
      o.node.scale.set(1.12);
      void tw.to(o.node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      void this.ctx.say(`ready.bench.busy.${v.prop}` as LineId);
    } else {
      tw.kill(this.benchFlash);
      this.benchFlash.alpha = 1;
      void tw.to(this.benchFlash, { alpha: 0 }, { duration: 1, ease: ease.inQuad });
      void this.ctx.say(`ready.bench.first.${v.prop}` as LineId);
    }
  }

  /** Show an applied action on the board. */
  private perform(a: BenchAction) {
    const { tw } = this.ctx;
    if ('place' in a || 'park' in a) {
      const o = this.obj('place' in a ? a.place : a.park);
      o.drag.home = this.homeOf(o);
      sfx.pluck('place' in a ? 6 : 3, 0.2);
      void tw.to(o.node, { x: o.drag.home.x, y: o.drag.home.y }, { duration: 0.25, ease: ease.outBack });
      if ('place' in a) this.rig.poke();
      this.refresh();
      return;
    }
    if ('attach' in a) return void this.doAttach(a.attach);
    void this.doPack(a.pack);
  }

  private async doAttach(part: BenchPart) {
    const { tw } = this.ctx;
    const po = this.obj(part);
    const prop = OWNER[part];
    const pr = this.obj(prop);
    po.drag.enabled = false;
    sfx.sparkle();
    this.refresh();
    await tw.to(po.node, { x: pr.node.x, y: pr.node.y - 10 }, { duration: 0.25, ease: ease.outQuad });
    if (this.gone) return;
    po.node.visible = false;
    this.drawObj(pr);
    void tw.to(pr.node, { x: pr.drag.home.x, y: pr.drag.home.y }, { duration: 0.25, ease: ease.outBack });
    pr.node.scale.set(1.15);
    void tw.to(pr.node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    this.drawGlow();
    if (isReady(this.state, prop)) {
      this.rig.cheer();
      void this.ctx.say(`ready.ready.${prop}` as LineId);
    }
  }

  private async doPack(prop: BenchProp) {
    const { tw } = this.ctx;
    const o = this.obj(prop);
    o.drag.enabled = false;
    o.drag.home = this.homeOf(o);
    sfx.pop(6);
    this.refresh();
    await tw.to(
      o.node,
      { x: this.bagNode.x, y: this.bagNode.y - 30 },
      { duration: 0.25, ease: ease.outQuad },
    );
    if (this.gone) return;
    o.node.visible = false;
    this.bagNode.scale.set(1.1);
    void tw.to(this.bagNode.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    this.drawGlow();
    if (benchDone(this.state)) return void this.parade();
    void this.ctx.say('ready.packed');
  }

  // ---- Help -------------------------------------------------------------------------------------------------------

  /** The lit job's own next action (a place may need the companion to park the other prop first). */
  private litAction(): BenchAction | null {
    const j = this.state.glow;
    return j ? jobHint(this.state, j) : null;
  }

  private litObjs(): Obj[] {
    const a = this.litAction();
    if (!a) return [];
    if ('attach' in a) return [this.obj(a.attach), this.obj(OWNER[a.attach])];
    return [this.obj('place' in a ? a.place : 'pack' in a ? a.pack : a.park)];
  }

  private drawGlow() {
    const g = this.glow;
    g.clear();
    if (this.selected) {
      const o = this.selected;
      g.circle(o.node.x, o.node.y, o.size / 2 + 12).stroke({ width: 8, color: 0xffffff, alpha: 0.95 });
    }
    const a = this.litAction();
    if (!a || this.finished || !this.l) return;
    const ring = (x: number, y: number, r: number) =>
      g.circle(x, y, r).stroke({ width: 10, color: 0xfff08a, alpha: 0.9 });
    const from = this.litObjs()[0];
    const f = from.drag.home;
    let to: { x: number; y: number };
    ring(f.x, f.y, from.size / 2 + 12);
    if ('attach' in a) {
      const pr = this.obj(OWNER[a.attach]);
      to = pr.drag.home;
      ring(to.x, to.y, pr.size / 2 + 12);
    } else if ('pack' in a) {
      to = { x: this.bagNode.x, y: this.bagNode.y };
      g.roundRect(to.x - 125, to.y - 115, 250, 230, 40).stroke({ width: 10, color: 0xfff08a, alpha: 0.9 });
    } else {
      to = this.benchSpot();
      const b = this.l.bench;
      g.roundRect(b.x - 10, b.y - 10, b.w + 20, b.h + 20, 30).stroke({
        width: 10,
        color: 0xfff08a,
        alpha: 0.9,
      });
    }
    for (let i = 1; i < 8; i++)
      g.circle(
        f.x + ((to.x - f.x) * i) / 8,
        f.y + ((to.y - f.y) * i) / 8 - Math.sin((i / 8) * Math.PI) * 40,
        5,
      ).fill({
        color: 0xfff08a,
        alpha: 0.9,
      });
  }

  /** The companion does the lit step: parking the other prop first when the lit one needs the bench. */
  private assist() {
    const j = this.state.glow;
    if (!j || this.locked()) return;
    this.selected = null;
    this.rig.cheer();
    for (const a of assistSteps(this.state, j)) {
      if ('park' in a) void this.ctx.say(hintLine(a));
      applyBench(this.state, { kind: 'act', action: a });
      this.perform(a);
    }
    this.drawGlow();
  }

  askForHint() {
    if (this.locked()) return;
    const r = askBenchHint(this.state);
    if (!r) return;
    this.drawGlow();
    const a = this.litAction();
    if (a) void this.ctx.say(hintLine(a));
  }

  restart() {
    if (this.locked()) return;
    restartBench(this.state);
    this.selected = null;
    for (const o of this.objs) {
      o.drag.enabled = true;
      o.node.visible = true;
      o.node.scale.set(1);
      this.drawObj(o);
      o.drag.home = this.homeOf(o);
      o.node.position.set(o.drag.home.x, o.drag.home.y);
    }
    this.refresh();
  }

  update(_dt: number) {
    if (this.state.glow && !this.finished) this.glow.alpha = 0.7 + 0.3 * Math.sin(performance.now() / 180);
    else this.glow.alpha = 1;
    if (this.selected) this.drawGlow();
  }

  // ---- The parade -------------------------------------------------------------------------------------------------

  private parade(): Promise<void> {
    return playParade({
      ctx: this.ctx,
      view: () => this.view,
      rig: this.rig,
      packed: ['flag', 'drum'],
      look: this.look,
      world: this.world,
      hide: [this.cardNode, this.stripNode],
      isGone: () => this.gone,
      markFinished: () => {
        if (this.finishedCalled) return false;
        this.finishedCalled = true;
        this.finished = true;
        return true;
      },
      onStart: () => {
        this.parading = true;
        this.selected = null;
        this.glow.clear();
      },
      zip: () => drawBag(this.bag, true),
      result: () => ({ misses: this.state.misses, hints: this.state.hints }),
      rider: (id) => this.propPicture(id, true),
      line: 'ready.parade5' as LineId,
    });
  }

  // ---- Ghost finger -----------------------------------------------------------------------------------------------

  private intentFor(a: BenchAction): TouchIntent {
    const b = this.l!.bench;
    const bench: Spot = { on: this.benchNode, x: b.w / 2, y: b.h * 0.4 };
    if ('attach' in a)
      return { drag: { on: this.obj(a.attach).node }, to: { on: this.obj(OWNER[a.attach]).node } };
    if ('pack' in a) return { drag: { on: this.obj(a.pack).node }, to: { on: this.bagNode } };
    if ('place' in a) return { drag: { on: this.obj(a.place).node }, to: bench };
    const s = this.l!.shelf[this.state.round.shelf.indexOf(a.park)];
    return {
      drag: { on: this.obj(a.park).node },
      to: { on: this.shelfSpots[0], x: s.x - this.l!.shelf[0].x + s.w / 2, y: s.h / 2 },
    };
  }

  /** Guided first play: the hint's next move, never the demonstration nudge. */
  showMove(): TouchIntent | null {
    if (this.locked() || !this.l) return null;
    const a = hintFor(this.state);
    return a ? this.intentFor(a) : null;
  }

  /** Follows `hintFor`, but first tries the other prop on the busy bench once, so the demo shows why it must wait. */
  autotouch(): TouchIntent | null {
    if (this.locked() || !this.l) return null;
    const h = holder(this.state);
    if (!this.demoNudged && h && this.state.where[other(h)] === 'shelf' && this.state.where[h] !== 'bag') {
      const b = this.l.bench;
      return { drag: { on: this.obj(other(h)).node }, to: { on: this.benchNode, x: b.w / 2, y: b.h * 0.4 } };
    }
    return this.showMove();
  }
}
