import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  badgeArt,
  benchArt,
  cartArt,
  crateArt,
  goArt,
  goodsRow,
  goodsStack,
  slotArt,
  stallArt,
  tileArt,
  wantArt,
} from './art';
import {
  planRoute,
  routeCard,
  routeLayout,
  RouteRound,
  type Box,
  type Friend,
  type Goods,
  type Load,
  type RouteLayout,
  type RouteMove,
  type RouteStop,
  type Step,
} from './logic';

/**
 * Level 4, Which way round (docs/definitions/pack-unpack-grownup.md): six stops on a map with printed PACK, UNPACK and
 * REPACK cards; she numbers them in visiting order and the cart drives it, its crate a stack where only the top comes out.
 * Its own scene beside the school road in game.ts, which `create()` picks by level.
 */

/** The authored board leads the first level 4 round of a session. */
let authoredShown = false;

const CRITTER_H = 300;
const NOTE = { PACK: 0, UNPACK: 4, REPACK: 7 } as const;
const GOODS_SAY: Record<Goods, string> = {
  APPLES: 'apples',
  BUN: 'the bun',
  CARROTS: 'carrots',
  FISH: 'fish',
};
/** "but {them} not in the crate". */
const THEM: Record<Goods, string> = { APPLES: 'they are', BUN: 'it is', CARROTS: 'they are', FISH: 'it is' };
const FRIEND_SAY: Record<Friend, string> = { bear: 'Bear', dog: 'Dog', bunny: 'Bunny', cat: 'Cat' };
const goodsSay = (g: readonly Goods[]) => g.map((x) => GOODS_SAY[x]).join(' and ');

/** What the map shows during a trip. */
interface Shown {
  packed: Set<number>;
  served: Set<number>;
  done: Set<number>;
  load: Load;
  trouble: number;
}
const fresh = (): Shown => ({
  packed: new Set(),
  served: new Set(),
  done: new Set(),
  load: { crate: [], loose: [] },
  trouble: -1,
});

export class PackRoute implements Game {
  readonly round: RouteRound;
  private readonly backdrop: Backdrop;
  private layoutNow: RouteLayout;
  private board = new Container();
  private readonly glowRing = new Graphics();
  private readonly friends = new Map<number, Critter>();
  private readonly cart = new Container();
  private readonly driver = new Critter(CRITTERS.pip);
  tiles: Container[] = [];
  goBtn: Container | null = null;
  private shown: Shown = fresh();
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: RouteMove | null = null;

  constructor(private readonly ctx: GameContext) {
    const first = !authoredShown;
    authoredShown = true;
    this.round = new RouteRound(planRoute(first, () => ctx.rng.next()));
    this.layoutNow = routeLayout(ctx.view)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfe9fb, 0xf3fbff], hills: [0xbfe3a8], horizon: 0.97, clouds: 2, sun: true, seed: 812 },
      ctx.view,
    );
    this.round.board.stops.forEach((s, i) => {
      if (s.kind !== 'want') return;
      const c = new Critter(CRITTERS[s.friend]);
      c.eventMode = 'none';
      this.friends.set(i, c);
    });
    for (const n of [this.cart, this.glowRing, this.driver]) n.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, ...this.friends.values(), this.cart, this.glowRing);
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: 4,
      stops: r.board.stops.map((s) => (s.kind === 'give' ? s.place : s.kind === 'want' ? s.friend : 'bench')),
      order: [...r.order],
      answers: r.answers.length,
      trips: r.trips,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      wrongOrder: r.wrongOrder,
    };
  }

  start() {
    void this.ctx.instruct('pack-unpack.route.start');
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.94);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  private tapTile(i: number) {
    if (this.dead || this.busy) return;
    const out = this.round.tapTile(i);
    if (out.kind === 'none') return;
    if (!this.round.glowing) this.hintGlow = null;
    else if (this.hintGlow) this.hintGlow = this.round.nextMove();
    if (out.kind === 'say') {
      this.press(this.tiles[i]);
      sfx.pluck(NOTE[routeCard(out.stop)], 0.18);
      return void this.sayTile(out.stop);
    }
    this.build();
    this.press(this.tiles[i]);
    if (out.kind === 'cleared') return sfx.whoosh();
    sfx.pop(out.n % 5);
    void this.ctx.say('pack-unpack.route.number', { n: String(out.n) });
  }

  private sayTile(s: RouteStop) {
    if (s.kind === 'bench') return this.ctx.say('pack-unpack.route.tile.bench');
    if (s.kind === 'want')
      return this.ctx.say('pack-unpack.route.tile.friend', {
        friend: FRIEND_SAY[s.friend],
        goods: GOODS_SAY[s.goods[0]],
      });
    const [a, b] = s.goods.map((g) => GOODS_SAY[g]);
    return b
      ? this.ctx.say('pack-unpack.route.tile.market', { place: s.place, a, b })
      : this.ctx.say('pack-unpack.route.tile.stall', { place: s.place, a });
  }

  private tapGo() {
    if (this.dead || this.busy) return;
    this.press(this.goBtn);
    const out = this.round.go();
    if (out.kind === 'none') return;
    if (out.kind === 'needNumbers') {
      sfx.knock();
      return void this.ctx.say('pack-unpack.route.needNumbers');
    }
    this.hintGlow = null;
    void this.drive(out.steps, out.delivered, out.glow);
  }

  /** Where the cart parks at a tile: over its top half, so the picture and the card still show. */
  private parkAt(b: Box) {
    return { x: b.x, y: b.y - b.h * 0.05 };
  }

  /** The cart drives the order tile by tile; a trip that stops drives back to the depot with the numbers kept. */
  private async drive(steps: Step[], delivered: boolean, glow: boolean) {
    this.busy = true;
    this.shown = fresh();
    this.build();
    sfx.whoosh();
    const stopsOf = this.round.board.stops;
    for (const step of steps) {
      const to = this.parkAt(this.layoutNow.tiles[step.stop]);
      await this.ctx.tw.to(this.cart, to, { duration: 0.55, ease: ease.inOutSine });
      if (this.gone) return;
      const res = step.result;
      this.shown.load = step.load;
      let line: Promise<unknown> = Promise.resolve();
      const s = stopsOf[step.stop];
      switch (res.kind) {
        case 'packed':
          this.shown.packed.add(step.stop);
          this.shown.done.add(step.stop);
          sfx.pluck(NOTE.PACK, 0.22);
          line = this.ctx.say('pack-unpack.packed', { goods: goodsSay(res.goods) });
          break;
        case 'repacked':
          this.shown.done.add(step.stop);
          sfx.pluck(NOTE.REPACK, 0.22);
          line = this.ctx.say('pack-unpack.repacked', { goods: goodsSay(res.goods) });
          break;
        case 'unpacked': {
          this.shown.served.add(step.stop);
          this.shown.done.add(step.stop);
          sfx.pluck(NOTE.UNPACK, 0.22);
          this.friends.get(step.stop)?.cheer();
          const friend = s.kind === 'want' ? FRIEND_SAY[s.friend] : '';
          line = res.loose.length
            ? this.ctx.say('pack-unpack.route.digOut', { goods: goodsSay(res.loose), friend })
            : this.ctx.say('pack-unpack.unpacked', { friend });
          break;
        }
        case 'idle':
          this.shown.trouble = step.stop;
          sfx.boing();
          line = this.ctx.say('pack-unpack.route.benchEmpty');
          break;
        case 'unmet':
          this.shown.trouble = step.stop;
          sfx.boing();
          this.friends.get(step.stop)?.setMood('sad', 1.5);
          line = this.ctx.say('pack-unpack.route.notInCrate', {
            friend: FRIEND_SAY[res.friend],
            goods: goodsSay(res.goods),
            them: THEM[res.goods[0]],
          });
          break;
        default:
          break;
      }
      this.build();
      await Promise.race([line, this.ctx.tw.wait(1.8)]);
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
    const home = this.layoutNow.depot;
    await this.ctx.tw.to(this.cart, this.depotSpot(home), { duration: 0.5, ease: ease.inOutSine });
    if (this.gone) return;
    this.shown = fresh();
    this.busy = false;
    if (glow) this.hintGlow = this.round.nextMove();
    this.build();
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful tap. */
  askForHint() {
    if (this.dead || this.busy) return;
    if (this.hintGlow) return void this.ctx.say('pack-unpack.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('pack-unpack.hint');
  }

  // ---- drawing ----

  /** The tiles (picture, printed card, number) and Go, from the layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const sh = this.shown;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    this.tiles = r.board.stops.map((s, i) => {
      const b = l.tiles[i];
      const n = new Container();
      const state = sh.trouble === i ? 'trouble' : sh.done.has(i) ? 'done' : 'plain';
      n.addChild(tileArt(b.w, b.h, state));
      const picH = b.h * 0.6;
      const picY = -b.h / 2 + picH / 2 + 4;
      if (s.kind === 'give') {
        const a = stallArt(b.w - 20, picH, s, true);
        a.position.set(0, picY);
        n.addChild(a);
        if (!sh.packed.has(i)) {
          const size = Math.min(picH * 0.3, 80);
          const stack = goodsStack(s.goods, size);
          stack.position.set(0, picY + picH * 0.02);
          n.addChild(stack);
        }
      } else if (s.kind === 'bench') {
        const a = benchArt(Math.min(b.w - 40, picH * 1.5));
        a.position.set(0, picY + picH * 0.28);
        n.addChild(a);
      } else {
        const size = Math.min(picH * 0.3, 64);
        const want = wantArt(s.goods, sh.served.has(i), size);
        want.position.set(b.w * 0.2, picY - picH * 0.18);
        n.addChild(want);
      }
      const cardH = b.h * 0.34;
      const card = slotArt(b.w - 16, cardH, routeCard(s), state === 'trouble' ? 'trouble' : 'plain');
      card.position.set(0, b.h / 2 - cardH / 2 - 8);
      n.addChild(card);
      const at = r.order.indexOf(i);
      if (at >= 0) {
        const rad = Math.min(34, b.h * 0.13);
        const badge = badgeArt(at + 1, rad);
        badge.position.set(b.w / 2 - rad - 6, -b.h / 2 + rad + 6);
        n.addChild(badge);
      }
      n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      n.position.set(b.x, b.y);
      onTap(n, () => this.tapTile(i));
      this.board.addChild(n);
      return n;
    });

    this.goBtn = new Container();
    this.goBtn.addChild(goArt(l.go.w, l.go.h, !this.busy && r.order.length === r.board.stops.length));
    this.goBtn.hitArea = new Rectangle(-l.go.w / 2, -l.go.h / 2, l.go.w, l.go.h);
    this.goBtn.position.set(l.go.x, l.go.y);
    onTap(this.goBtn, () => this.tapGo());
    this.board.addChild(this.goBtn);

    this.drawCart();
  }

  private get cartSize() {
    const d = this.layoutNow.depot;
    return Math.min(280, d.w * 0.6, d.h * 0.7, Math.min(...this.layoutNow.tiles.map((t) => t.w)) * 0.7);
  }

  /** Where the cart waits: low in the depot, so its crate's stack has room above. */
  private depotSpot(d: Box) {
    return { x: d.x - this.cartSize * 0.15, y: d.y + d.h / 2 - this.cartSize * 0.3 };
  }

  /** The cart with its crate, the goods stacked bottom to top over it (the top one ringed) and anything loose beside. */
  private drawCart() {
    const s = this.cartSize;
    this.cart.removeChildren().forEach((c) => c !== this.driver && c.destroy({ children: true }));
    const { crate, loose } = this.shown.load;
    this.cart.addChild(cartArt(s));
    const k = crateArt(s * 0.5, []);
    k.position.set(-s * 0.15, -6);
    this.cart.addChild(k);
    if (crate.length) {
      const gs = s * 0.26;
      const st = goodsStack(crate, gs, true);
      st.position.set(-s * 0.15, -6 - s * 0.2 - gs * 0.45);
      this.cart.addChild(st);
    }
    if (loose.length) {
      const g = goodsRow(loose, s * 0.2);
      g.position.set(s * 0.25, -18);
      this.cart.addChild(g);
    }
    this.driver.scale.set((s * 0.5) / CRITTER_H);
    this.driver.position.set(s * 0.72, 20);
    this.cart.addChild(this.driver);
  }

  private placeFriends(l: RouteLayout) {
    this.round.board.stops.forEach((s, i) => {
      const f = this.friends.get(i);
      if (!f || s.kind !== 'want') return;
      const b = l.tiles[i];
      const picH = b.h * 0.6;
      const size = Math.min(picH * 0.95, b.w * 0.5);
      f.scale.set(size / CRITTER_H);
      f.position.set(b.x - b.w * 0.18, b.y - b.h / 2 + picH + 4);
    });
  }

  resize(view: View) {
    this.layoutNow = routeLayout(view) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.placeFriends(this.layoutNow);
    if (!this.busy) {
      const p = this.depotSpot(this.layoutNow.depot);
      this.cart.position.set(p.x, p.y);
    }
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    for (const f of this.friends.values()) f.update(dt);
    this.driver.update(dt);
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const b = this.hintGlow && this.boxOf(this.hintGlow);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 22)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: RouteMove): Box | null {
    return 'tile' in m ? (this.layoutNow.tiles[m.tile] ?? null) : this.layoutNow.go;
  }

  private nodeOf(m: RouteMove): Container | null {
    return 'tile' in m ? (this.tiles[m.tile] ?? null) : this.goBtn;
  }

  // ---- the ghost finger ----

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Follows the hint: each stop of a delivering order in turn (two taps each), then Go. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'go' in m ? 1.6 : 0.8 };
  }
}
