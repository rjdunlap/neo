import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  bridgeArt,
  cartArt,
  crateArt,
  goArt,
  goodsRow,
  roadArt,
  slotArt,
  stallArt,
  stampArt,
  wantArt,
} from './art';
import {
  PackRound,
  packLayout,
  planRound,
  type Box,
  type Card,
  type Friend,
  type Goods,
  type Load,
  type Move,
  type Stamp,
  type Step,
  ROUTE_LEVEL,
} from './logic';
import { PackRoute } from './route';

/** A pentatonic step per stamp, so PACK, UN and RE each have their own note. */
const NOTE: Record<Stamp, number> = { PACK: 0, UN: 4, RE: 7 };
/** How tall a critter is drawn at scale 1, so it can be fitted to a stop. */
const CRITTER_H = 300;

const GOODS_SAY: Record<Goods, string> = {
  APPLES: 'apples',
  BUN: 'the bun',
  CARROTS: 'carrots',
  FISH: 'fish',
};
const FRIEND_SAY: Record<Friend, string> = { bear: 'Bear', dog: 'Dog', bunny: 'Bunny', cat: 'Cat' };
const goodsSay = (g: readonly Goods[]) => g.map((x) => GOODS_SAY[x]).join(' and ');
const cardSay = (c: Card) => c.toLowerCase();

/** What the road shows during a trip: which stalls are packed, which friends are served, and the cart's load. */
interface Shown {
  packed: Set<number>;
  served: Set<number>;
  load: Load;
  trouble: number;
}
const fresh = (): Shown => ({
  packed: new Set(),
  served: new Set(),
  load: { crate: [], loose: [] },
  trouble: -1,
});

class PackUnpack implements Game {
  readonly round: PackRound;
  private readonly backdrop: Backdrop;
  private layoutNow;
  private readonly road = new Container();
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  private readonly glowRing = new Graphics();
  /** The friends stay across rebuilds, so they keep blinking and hopping. */
  private readonly friends = new Map<number, Critter>();
  private readonly cart = new Container();
  private readonly driver = new Critter(CRITTERS.pip);
  slots: Container[] = [];
  stampBtns: Container[] = [];
  goBtn: Container | null = null;
  private shown: Shown = fresh();
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new PackRound(planRound(ctx.level, () => ctx.rng.next()));
    const { stops, stamps } = this.round.plan;
    this.layoutNow = packLayout(ctx.view, stops.length, stamps.length)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfe9fb, 0xf3fbff], hills: [0xbfe3a8], horizon: 0.97, clouds: 2, sun: true, seed: 811 },
      ctx.view,
    );
    stops.forEach((s, i) => {
      if (s.kind !== 'want') return;
      const c = new Critter(CRITTERS[s.friend]);
      c.eventMode = 'none';
      this.friends.set(i, c);
    });
    for (const n of [this.road, this.cart, this.glowRing, this.driver]) n.eventMode = 'none';
    ctx.stage.addChild(
      this.backdrop,
      this.road,
      ...this.friends.values(),
      this.board,
      this.cart,
      this.glowRing,
    );
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.plan.level,
      stops: r.plan.stops.map((s) =>
        s.kind === 'bridge' ? 'bridge' : s.kind === 'give' ? s.place : s.friend,
      ),
      stamps: r.plan.stamps,
      stamp: r.stamp,
      cards: [...r.cards],
      answer: r.answer,
      trips: r.trips,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A stop where PACK would be a miss (a scripted play's wrong card). */
      wrong: r.wrongSlot(),
    };
  }

  start() {
    const level = this.round.plan.level;
    void this.ctx.instruct(
      level === 3 ? 'pack-unpack.start.3' : level === 2 ? 'pack-unpack.start.2' : 'pack-unpack.start',
    );
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A change to the round: the board is drawn again and the touch-down squash lands on the fresh node. */
  private changed(pressed: () => Container | null | undefined) {
    if (!this.round.glowing) this.hintGlow = null;
    this.build();
    this.press(pressed());
  }

  private tapStamp(k: number) {
    if (this.dead || this.busy) return;
    const s = this.round.plan.stamps[k];
    const out = this.round.tapStamp(s);
    if (out.kind === 'none') return;
    if (this.hintGlow && 'stamp' in this.hintGlow && out.kind === 'pick' && this.hintGlow.stamp === s)
      this.hintGlow = this.round.glowing ? this.round.nextMove() : null;
    if (out.kind === 'drop') {
      sfx.pop(NOTE[s]);
      return this.changed(() => this.stampBtns[k]);
    }
    sfx.pluck(NOTE[s], 0.22);
    this.changed(() => this.stampBtns[k]);
    void this.ctx.say(`pack-unpack.stamp.${s}`);
  }

  private tapSlot(i: number) {
    if (this.dead || this.busy) return;
    const out = this.round.tapSlot(i);
    const node = () => this.slots[i];
    switch (out.kind) {
      case 'none':
        return;
      case 'say':
        this.press(node());
        if (out.card) return void this.ctx.say('pack-unpack.card', { card: cardSay(out.card) });
        return void this.ctx.say('pack-unpack.pickStamp');
      case 'needs-pack':
        this.press(node());
        sfx.knock();
        return void this.ctx.say('pack-unpack.needsPack', { part: out.stamp.toLowerCase() });
      case 'off':
        sfx.whoosh();
        return this.changed(node);
      case 'stamped':
        sfx.pop(NOTE[out.card === 'PACK' ? 'PACK' : out.card === 'UNPACK' ? 'UN' : 'RE']);
        if (this.hintGlow && 'slot' in this.hintGlow) this.hintGlow = null;
        this.changed(node);
        return void this.ctx.say('pack-unpack.card', { card: cardSay(out.card) });
    }
  }

  private tapGo() {
    if (this.dead || this.busy) return;
    this.press(this.goBtn);
    const out = this.round.go();
    if (out.kind === 'none') return;
    this.hintGlow = null;
    void this.drive(out.steps, out.delivered, out.glow);
  }

  /** The cart rolls stop to stop and each step plays out; a trip that ends early rolls back with the plan kept. */
  private async drive(steps: Step[], delivered: boolean, glow: boolean) {
    this.busy = true;
    this.shown = fresh();
    this.build();
    sfx.whoosh();
    const stops = this.round.plan.stops;
    for (const step of steps) {
      const box = this.layoutNow.places[step.stop];
      await this.ctx.tw.to(this.cart, { x: box.x }, { duration: 0.6, ease: ease.inOutSine });
      if (this.gone) return;
      const res = step.result;
      this.shown.load = step.load;
      let line: Promise<unknown> = Promise.resolve();
      switch (res.kind) {
        case 'packed':
          this.shown.packed.add(step.stop);
          sfx.pluck(NOTE.PACK, 0.22);
          line = this.ctx.say('pack-unpack.packed', { goods: goodsSay(res.goods) });
          break;
        case 'repacked':
          sfx.pluck(NOTE.RE, 0.22);
          line = this.ctx.say('pack-unpack.repacked', { goods: goodsSay(res.goods) });
          break;
        case 'unpacked': {
          sfx.pluck(NOTE.UN, 0.22);
          const s = stops[step.stop];
          if (s.kind === 'want' && res.taken.length) {
            this.shown.served.add(step.stop);
            this.friends.get(step.stop)?.cheer();
            line = this.ctx.say('pack-unpack.unpacked', { friend: FRIEND_SAY[s.friend] });
          } else line = this.ctx.say('pack-unpack.unpackedLoose', { goods: goodsSay(res.loose) });
          break;
        }
        case 'crossed':
          sfx.pop(NOTE.PACK);
          break;
        case 'idle':
          this.shown.trouble = step.stop;
          sfx.boing();
          line = this.ctx.say(`pack-unpack.idle.${res.card}`);
          break;
        case 'empty':
          this.shown.trouble = step.stop;
          sfx.knock();
          line = this.ctx.say('pack-unpack.empty');
          break;
        case 'spilled':
          this.shown.trouble = step.stop;
          sfx.boing();
          line = this.ctx.say('pack-unpack.spilled', { goods: goodsSay(res.goods) });
          break;
        case 'unmet':
          this.shown.trouble = step.stop;
          sfx.boing();
          this.friends.get(step.stop)?.setMood('sad', 1.5);
          line = this.ctx.say('pack-unpack.unmet', {
            friend: FRIEND_SAY[res.friend],
            goods: goodsSay(res.goods),
          });
          break;
      }
      this.build();
      await Promise.race([line, this.ctx.tw.wait(1.6)]);
      if (this.gone) return;
    }
    if (delivered) {
      this.finished = true;
      this.driver.cheer();
      sfx.tada();
      await this.ctx.say('pack-unpack.delivered');
      if (this.gone) return;
      this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
      return;
    }
    await this.ctx.tw.wait(0.6);
    if (this.gone) return;
    await this.ctx.tw.to(this.cart, { x: this.layoutNow.cartStart }, { duration: 0.5, ease: ease.inOutSine });
    if (this.gone) return;
    this.shown = fresh();
    this.busy = false;
    if (glow) this.hintGlow = this.round.nextMove();
    this.build();
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('pack-unpack.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('pack-unpack.hint');
  }

  // ---- drawing ----

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the stops, the slots, the stamps, Go and the cart's load from a layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });
    const sh = this.shown;

    r.plan.stops.forEach((s, i) => {
      const p = l.places[i];
      if (s.kind === 'give') {
        const a = stallArt(p.w, p.h, s, sh.packed.has(i));
        a.position.set(p.x, p.y - 20);
        a.eventMode = 'none';
        this.board.addChild(a);
      } else if (s.kind === 'bridge') {
        const a = bridgeArt(p.w, p.h);
        a.position.set(p.x, p.y);
        a.eventMode = 'none';
        this.board.addChild(a);
      } else {
        const size = Math.min(p.h * 0.18, (p.w - 40) / (s.goods.length * 1.05));
        const b = wantArt(s.goods, sh.served.has(i), size);
        b.position.set(p.x, p.y - p.h / 2 + size * 0.85);
        b.eventMode = 'none';
        this.board.addChild(b);
      }
    });

    this.slots = l.slots.map((b, i) => {
      const n = new Container();
      const card = r.cards[i];
      const state = sh.trouble === i ? 'trouble' : this.busy && card && i < this.reached() ? 'done' : 'plain';
      n.addChild(slotArt(b.w, b.h, card, state));
      this.hit(n, b);
      onTap(n, () => this.tapSlot(i));
      this.board.addChild(n);
      return n;
    });

    this.stampBtns = r.plan.stamps.map((s, k) => {
      const n = new Container();
      const b = l.stamps[k];
      n.addChild(stampArt(s, b.w, b.h, r.stamp === s));
      this.hit(n, b);
      onTap(n, () => this.tapStamp(k));
      this.board.addChild(n);
      return n;
    });

    this.goBtn = new Container();
    this.goBtn.addChild(goArt(l.go.w, l.go.h, !this.busy && r.cards.some(Boolean)));
    this.hit(this.goBtn, l.go);
    onTap(this.goBtn, () => this.tapGo());
    this.board.addChild(this.goBtn);

    this.drawCart();
  }

  /** How far along the road the cart has got this trip. */
  private reached() {
    const l = this.layoutNow;
    return l.places.filter((p) => p.x <= this.cart.x + 1).length;
  }

  /** The cart, its crate (with what is packed) and anything loose on its bed, with the driver in front. */
  private drawCart() {
    const l = this.layoutNow;
    const s = l.cartSize;
    this.cart.removeChildren().forEach((c) => c !== this.driver && c.destroy({ children: true }));
    const { crate, loose } = this.shown.load;
    const k = crateArt(s * 0.62, crate);
    k.position.set(-s * 0.15, -6);
    this.cart.addChild(cartArt(s));
    this.cart.addChild(k);
    if (loose.length) {
      const g = goodsRow(loose, s * 0.26);
      g.position.set(s * 0.3, -18);
      this.cart.addChild(g);
    }
    this.driver.scale.set((s * 0.55) / CRITTER_H);
    this.driver.position.set(s * 0.5 + s * 0.3, 20);
    this.cart.addChild(this.driver);
  }

  private placeScene(l: NonNullable<ReturnType<typeof packLayout>>) {
    this.road.removeChildren().forEach((c) => c.destroy());
    const last = l.places[l.places.length - 1];
    this.road.addChild(roadArt(l.cartStart - l.cartSize / 2, last.x + last.w / 2, l.roadY + 10));
    this.round.plan.stops.forEach((s, i) => {
      const f = this.friends.get(i);
      if (!f || s.kind !== 'want') return;
      const p = l.places[i];
      const size = Math.min(p.h * 0.62, p.w * 0.85);
      f.scale.set(size / CRITTER_H);
      f.position.set(p.x, p.y + p.h / 2 - 20);
    });
    this.cart.position.set(this.busy ? this.cart.x : l.cartStart, l.roadY);
  }

  resize(view: View) {
    const { stops, stamps } = this.round.plan;
    this.layoutNow = packLayout(view, stops.length, stamps.length) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.placeScene(this.layoutNow);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    for (const f of this.friends.values()) f.update(dt);
    this.driver.update(dt);
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow;
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 22)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('stamp' in m) return l.stamps[this.round.plan.stamps.indexOf(m.stamp)] ?? null;
    if ('slot' in m) return l.slots[m.slot] ?? null;
    return l.go;
  }

  private nodeOf(m: Move): Container | null {
    if ('stamp' in m) return this.stampBtns[this.round.plan.stamps.indexOf(m.stamp)] ?? null;
    if ('slot' in m) return this.slots[m.slot] ?? null;
    return this.goBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful driver: a card for each stop in turn, the word part added where it is needed, then Go. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'go' in m ? 1.6 : 0.9 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  ctx.level === ROUTE_LEVEL ? new PackRoute(ctx) : new PackUnpack(ctx);
