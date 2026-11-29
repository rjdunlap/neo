import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { prop } from '../../art/props';
import { RAINBOW, swatch, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { puffs } from '../../art/shapes';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  basketAt,
  basketWidth,
  bothOf,
  gridBasketAt,
  FRUIT_HIT,
  gardenLayout,
  mismatch,
  deal,
  DROP_ABOVE,
  nextToSort,
  planFor,
  toneLook,
  toneOf,
  type GardenPlan,
  type Rule,
  type SortKey,
} from './logic';
import { kindOf, kindIcon, clothOf, Basket } from './common';

const ITEM_SCALE = 0.78;
/** Level 10's one big fruit on the tree. */
const BIG_SCALE = 1.6;

interface Item {
  view: Container;
  key: SortKey;
  drag?: DragHandle;
  home: { x: number; y: number };
  wrongs: number;
}

class ColorGarden implements Game {
  private readonly plan: GardenPlan;
  private readonly backdrop: Backdrop;
  private readonly tree = new Graphics();
  private readonly layer = new Container();
  private readonly baskets: Basket[];
  private items: Item[] = [];
  private view: View;
  private sorted = 0;
  private misses = 0;
  private hints = 0;
  private clock = 0;
  private lastNag = -10;
  /** The baskets stand in two rows (level 12's grid, or an upright phone's): a drop goes to the nearest mouth. */
  private rows = false;
  private finished = false;
  private readonly rule?: Rule;
  private sign?: Container;
  /** Level 10: a layer over the whole garden, so a touch anywhere hops the big fruit home. */
  private readonly catcher = new Container();
  /** Level 10: seconds since her last touch; the big fruit wiggles after a quiet spell (no hint is counted). */
  private quiet = 0;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.view = ctx.view;
    this.backdrop = ctx.track(
      new Backdrop(
        {
          sky: [0x8fd3f7, 0xe9f7ff],
          hills: [0xc8ecb0, 0x9edb86],
          horizon: 0.62,
          clouds: 2,
          sun: true,
          seed: 44,
        },
        ctx.view,
      ),
    );
    const { colors, items, kinds, looks, rule } = deal(ctx.rng, this.plan);
    this.rule = rule;
    this.sign = this.rule ? this.makeSign(this.rule, colors) : undefined;
    this.baskets = colors.map((c) => ctx.track(new Basket(c, basketWidth(this.plan))));
    ctx.stage.addChild(this.backdrop, this.tree, ...this.baskets, this.layer);
    if (this.sign) ctx.stage.addChild(this.sign);
    if (this.plan.big) {
      ctx.stage.addChild(this.catcher);
      onTap(this.catcher, () => this.touchBig(), { cooldown: 300 });
    }

    this.items = items.map((color, i) => {
      const shade = toneLook(color);
      const kind = kinds[i];
      const view = prop(kind, shade ? shade.base : (looks?.[i] ?? (color as ColorName)));
      if (shade) view.tint = shade.tint;
      view.scale.set(this.plan.big ? (i === 0 ? BIG_SCALE : 0) : ITEM_SCALE);
      const item: Item = { view, key: color, wrongs: 0, home: { x: 0, y: 0 } };
      if (this.plan.big) {
        // The catcher takes every touch; the fruit waiting behind the first stay hidden until a touch grows them.
        view.eventMode = 'none';
        view.visible = i === 0;
      } else if (this.plan.tap) {
        onTap(
          view,
          () => {
            const basket = nextToSort([item], this.baskets)?.basket;
            if (!basket || !this.items.includes(item) || this.finished) return;
            sfx.tick();
            void ctx.say(`color.${color as ColorName}`);
            void this.place(item, basket);
          },
          { radius: FRUIT_HIT / ITEM_SCALE },
        );
      } else {
        // A finger-sized circle to pick it up by, however small the fruit or flower is drawn.
        view.hitArea = new Circle(0, 0, FRUIT_HIT / ITEM_SCALE);
        item.drag = draggable(view, ctx.tw, {
          onPick: () => {
            sfx.tick();
            const both = bothOf(color);
            if (both) return void ctx.say('garden.both.pick', both);
            void ctx.say(
              color === 'kind-fruit'
                ? 'garden.is.fruit'
                : color === 'kind-balloon'
                  ? 'garden.is.balloon'
                  : this.plan.tones
                    ? 'tone.any'
                    : toneOf(color)
                      ? color === 'light-blue'
                        ? 'tone.light'
                        : 'tone.dark'
                      : `color.${color as ColorName}`,
              toneOf(color) ?? {},
            );
          },
          onDrop: (x, y) => this.drop(item, x, y),
        });
      }
      this.layer.addChild(view);
      return item;
    });
  }

  /** The sign over the tree: either the baskets' two colors or a fruit and a balloon. It stays all round. */
  private makeSign(rule: Rule, keys: SortKey[]): Container {
    const sign = new Container();
    sign.eventMode = 'none';
    sign.addChild(
      new Graphics().roundRect(-90, -48, 180, 96, 22).fill(0xfffbe8).stroke({ width: 6, color: 0x9c6b3c }),
    );
    [-1, 1].forEach((side, i) => {
      const key = [...keys].sort()[i];
      if (rule === 'color') {
        const sw = swatch[key as ColorName];
        sign.addChild(
          new Graphics()
            .roundRect(side * 44 - 32, -28, 64, 56, 14)
            .fill(sw.fill)
            .stroke({ width: 4, color: sw.line }),
        );
      } else {
        const icon = kindIcon(key);
        icon.scale.set(0.4);
        icon.position.set(side * 44, 24);
        sign.addChild(icon);
      }
    });
    return sign;
  }

  start() {
    void this.ctx.instruct(
      this.plan.big
        ? 'garden.big'
        : this.plan.tap
          ? 'garden.tap'
          : this.plan.both
            ? 'garden.both'
            : this.rule
              ? this.rule === 'color'
                ? 'garden.rule.color'
                : 'garden.rule.kind'
              : this.plan.tones
                ? 'garden.tones'
                : this.plan.shades
                  ? 'garden.shades'
                  : 'garden.start',
    );
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const cx = v.w / 2;
    const waiting = this.plan.big ? [] : this.items.filter((i) => !i.drag?.dragging);
    const L = gardenLayout(v.w, v.h, this.plan, !!v.upright, waiting.length);
    const t = this.tree.clear();
    t.roundRect(cx - 34, 200 + L.drop, 68, v.h * 0.62 - 180 - L.drop, 20)
      .fill(0x9c6b3c)
      .stroke({ width: 6, color: 0x7a5230 });
    const n = 7;
    const canopy: [number, number, number][] = Array.from({ length: n }, (_, i) => [
      cx + (i - (n - 1) / 2) * (L.canopyW / n),
      150 + L.drop + (i % 2) * 40,
      L.canopyW / n + 30,
    ]);
    puffs(t, canopy, 0x7cc463, 0x4e9e3a);

    if (this.plan.big) {
      // One big fruit in the middle of the canopy; the next grows in the same spot.
      const home = { x: cx, y: 185 + L.drop };
      for (const item of this.items) {
        item.home = home;
        item.view.position.set(home.x, home.y);
      }
      t.circle(home.x, home.y, 50 * (BIG_SCALE / ITEM_SCALE)).fill({ color: 0xfffbe8, alpha: 0.8 });
      this.catcher.hitArea = new Rectangle(0, 0, v.w, v.h);
    }

    // Fruit waiting on the tree.
    waiting.forEach((item, i) => {
      item.home = L.fruit[i];
      if (item.drag) item.drag.home = item.home;
      item.view.position.set(item.home.x, item.home.y);
      // A pale patch behind each spot, so a green pear or flower still stands out from the leaves.
      t.circle(item.home.x, item.home.y, 50).fill({ color: 0xfffbe8, alpha: 0.8 });
    });

    // Level 12's grid, and more than three baskets on an upright phone, stand in two rows: the nearest mouth takes a drop.
    this.rows = L.rows;
    this.baskets.forEach((b, i) => b.position.set(L.baskets[i].x, L.baskets[i].y));
    this.sign?.position.set(v.w - 110, 90 + L.drop);
  }

  update(dt: number) {
    this.clock += dt;
    const big = this.plan.big ? this.items[0] : undefined;
    if (big && !this.finished) {
      // The fruit on the tree grows to full size (it starts at nothing when her touch brings it) and sways; after a quiet spell it wiggles.
      this.quiet += dt;
      const k = big.view.scale.x + (BIG_SCALE - big.view.scale.x) * Math.min(1, dt * 7);
      big.view.scale.set(k);
      big.view.rotation =
        this.quiet > 6 && this.quiet % 3 < 0.8
          ? 0.2 * Math.sin(this.clock * 14)
          : 0.06 * Math.sin(this.clock * 2);
    }
  }

  /** Level 10: any touch sends the big fruit hopping to its own basket with its color named, and the next one grows. */
  private touchBig() {
    const item = this.items[0];
    const basket = item && nextToSort([item], this.baskets)?.basket;
    if (!item || !basket || this.finished) return;
    this.quiet = 0;
    item.view.rotation = 0;
    sfx.tick();
    void this.ctx.say(`color.${item.key as ColorName}`);
    void this.place(item, basket);
    const next = this.items[0];
    if (next) {
      next.view.scale.set(0.1);
      next.view.visible = true;
      sfx.pop(9);
    }
  }

  /** The ghost finger uses the round's own action: tap to hop, or drag to sort. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished) return null;
    // Level 10: a touch on the grass, off the fruit, to show that anywhere works.
    if (this.plan.big)
      return this.items.length
        ? { tap: { on: this.catcher, x: this.view.w * 0.3, y: this.view.h * 0.7 }, pause: 0.7 }
        : null;
    const next = nextToSort(
      this.items.filter((i) => !i.drag?.dragging && !i.view.destroyed),
      this.baskets,
    );
    if (next && this.plan.tap) return { tap: { on: next.item.view } };
    return next ? { drag: { on: next.item.view }, to: { on: next.basket, x: 0, y: -DROP_ABOVE } } : null;
  }

  destroy() {
    for (const i of this.items) i.drag?.destroy();
  }

  private drop(item: Item, x: number, y: number): boolean {
    if (this.finished) return false;
    // Anywhere over a basket (or just above it) counts.
    const basket = (this.rows ? gridBasketAt : basketAt)(this.baskets, x, y);
    if (!basket) return false;
    if (basket.key === item.key) {
      void this.place(item, basket);
      return true;
    }
    this.misses++;
    item.wrongs++;
    sfx.boing();
    basket.nope();
    if (this.clock - this.lastNag > 3) {
      this.lastNag = this.clock;
      const wrong = mismatch(item.key, basket.key);
      void (wrong
        ? this.ctx.say(`garden.both.${wrong}`, bothOf(item.key)!)
        : kindOf(item.key)
          ? this.ctx.say('garden.kind.wrong', { kind: kindOf(item.key)! })
          : this.plan.tones
            ? this.ctx.say('garden.tone.wrong', toneOf(item.key)!)
            : this.ctx.say(
                toneOf(item.key) ? 'garden.shade.wrong' : 'garden.wrong',
                toneOf(item.key) ? { shade: toneOf(item.key)!.shade } : { color: item.key },
              ));
    }
    if (item.wrongs === 2) {
      this.hints++;
      const right = this.baskets.find((b) => b.key === item.key);
      if (right) {
        right.glowing = true;
        void this.ctx.tw.wait(4).then(() => (right.glowing = false));
      }
    }
    return false;
  }

  /** It drops into the basket and stays there, peeking over the rim. */
  private async place(item: Item, basket: Basket) {
    item.drag?.destroy();
    item.view.eventMode = 'none';
    item.view.removeAllListeners();
    this.items = this.items.filter((i) => i !== item);
    basket.glowing = false;
    const v = item.view;
    const at = basket.inside.toLocal(v.getGlobalPosition());
    basket.inside.addChild(v);
    v.position.set(at.x, at.y);
    const slot = basket.inside.children.length - 1;
    const target = { x: ((slot % 3) - 1) * 28, y: -30 - Math.floor(slot / 3) * 12 };
    void this.ctx.tw.to(v.scale, { x: 0.5, y: 0.5 }, { duration: this.plan.tap ? 0.6 : 0.25 });
    if (this.plan.tap) {
      // Lift straight away, then arc down into the basket; there is no drop target to choose.
      await this.ctx.tw.to(
        v,
        { x: (at.x + target.x) / 2, y: at.y - 65 },
        { duration: 0.18, ease: ease.outQuad },
      );
    }
    await this.ctx.tw.to(v, target, {
      duration: this.plan.tap ? 0.42 : 0.25,
      ease: this.plan.tap ? ease.inQuad : ease.outQuad,
    });
    basket.happy();
    sfx.bell(4 + this.baskets.indexOf(basket), 0.25);
    this.ctx.particles.burst(basket.x, basket.y - 100, {
      kind: 'star',
      colors: [clothOf(item.key).fill, 0xffffff],
      count: 8,
      speed: [100, 220],
      gravity: 0,
      life: [0.4, 0.7],
    });
    this.sorted++;
    if (!this.plan.tap && this.sorted % 3 === 0) {
      this.ctx.pet.cheer();
      void this.ctx.say('praise');
    }
    if (this.sorted === this.plan.items && !this.finished) void this.finale();
  }

  private async finale() {
    this.finished = true;
    for (const b of this.baskets) {
      b.happy();
      sfx.bell(5 + this.baskets.indexOf(b), 0.2);
      await this.ctx.tw.wait(0.15);
    }
    void this.ctx.say('garden.done');
    const colors = RAINBOW.map((c) => swatch[c].fill);
    this.ctx.particles.burst(this.view.w / 2, 160, {
      kind: 'confetti',
      colors,
      count: 60,
      speed: [200, 600],
      gravity: 600,
      life: [1.2, 2],
    });
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.tw.wait(2);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new ColorGarden(ctx);
