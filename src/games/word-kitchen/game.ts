import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { backArt, cardArt, counterArt, foodArt, slotArt, swapCardArt, tileArt } from './art';
import {
  KitchenRound,
  kitchenLayout,
  planRound,
  type Box,
  type Ingredient,
  type KitchenLayout,
  type Move,
  type TrayResult,
} from './logic';

/** A pentatonic step per letter in the tray, so spelling a word plays a little rising tune. */
const STEPS = [0, 2, 4, 7, 9];
/** How tall the friend is drawn at scale 1, so it can be fitted to the layout. */
const FRIEND_H = 300;

const word = (w: string) => w.toLowerCase();

class WordKitchen implements Game {
  readonly round: KitchenRound;
  private readonly backdrop: Backdrop;
  private layoutNow: KitchenLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  private readonly glowRing = new Graphics();
  /** The friend at the counter stays across rebuilds, so it keeps blinking and hopping. */
  private readonly friend = new Critter(CRITTERS.bear);
  private readonly counter = new Container();
  private cards: Container[] = [];
  private tiles: Container[] = [];
  private slots: Container[] = [];
  private backBtn: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new KitchenRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = kitchenLayout(ctx.view, this.round.rack.length)!;
    this.backdrop = new Backdrop(
      { sky: [0xfde8cf, 0xfff6ea], hills: [0xf3d3b0], horizon: 0.97, clouds: 0, sun: false, seed: 733 },
      ctx.view,
    );
    this.friend.eventMode = 'none';
    this.counter.eventMode = 'none';
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.friend, this.counter, this.board, this.glowRing);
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
      orders: r.plan.orders.map((o) => o.join('+')),
      swaps: r.plan.swaps,
      both: r.both,
      plated: [r.plated(0), r.plated(1)],
      servable: r.servable,
      rack: r.rack.join(''),
      chosen: r.chosen,
      made: r.made.map((m) => m.word),
      spelled: r.spelled,
      lifted: r.lifted,
      found: [...r.found],
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A tile a tap would count as a miss (a scripted play's wrong tap). */
      wrong: r.wrongTile(),
    };
  }

  start() {
    const level = this.round.plan.level;
    void this.ctx.instruct(
      level === 4
        ? 'word-kitchen.start.4'
        : level === 3
          ? 'word-kitchen.start.3'
          : level === 2
            ? 'word-kitchen.start.2'
            : 'word-kitchen.start',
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

  private sayOrder(o: number) {
    const [a, b] = this.round.plan.orders[o];
    const swap = this.round.plan.swaps?.[o];
    if (swap) void this.ctx.say('word-kitchen.orderOr', { a: word(a), b: word(b), c: word(swap) });
    else void this.ctx.say('word-kitchen.order', { a: word(a), b: word(b) });
  }

  private tapOrder(o: number) {
    if (this.dead || this.busy) return;
    const out = this.round.tapOrder(o);
    const node = () => this.cards[o];
    switch (out.kind) {
      case 'none':
        return;
      case 'again':
        this.press(node());
        return this.sayOrder(o);
      case 'choose':
        this.hintGlow = null;
        if (out.cleared) sfx.whoosh();
        sfx.pluck(STEPS[2], 0.22);
        this.friend.hop(0.6);
        this.changed(node);
        return this.sayOrder(o);
    }
  }

  private tapTile(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    const out = r.tapTile(i);
    const node = () => this.tiles[i];
    switch (out.kind) {
      case 'none':
        return;
      case 'choose-first':
        this.press(node());
        return void this.ctx.say('word-kitchen.chooseFirst');
      case 'full':
        this.press(node());
        return void this.ctx.say('word-kitchen.full', { word: word(out.word) });
      case 'wrong':
        this.press(node());
        sfx.boing();
        if (out.glow) this.hintGlow = r.nextMove();
        return void this.ctx.say('word-kitchen.wrong', {
          letter: out.letter,
          words: r.needed.map(word).join(' or '),
        });
      case 'letter':
        this.hintGlow = null;
        sfx.pluck(STEPS[Math.min(Math.max(0, r.tray.length - 1), STEPS.length - 1)], 0.22);
        this.changed(node);
        if (out.result.kind === 'partial') void this.ctx.say('word-kitchen.letter', { letter: out.letter });
        else this.settled(out.result);
    }
  }

  private tapSlot(pos: number) {
    if (this.dead || this.busy) return;
    const out = this.round.tapTray(pos);
    const node = () => this.slots[pos];
    switch (out.kind) {
      case 'none':
        return;
      case 'lift':
        sfx.pop(STEPS[3]);
        return this.changed(node);
      case 'drop':
        sfx.pop(STEPS[1]);
        return this.changed(node);
      case 'swap':
        this.hintGlow = null;
        sfx.whoosh();
        this.changed(node);
        this.settled(out.result);
    }
  }

  /** What the tray makes now, said aloud; a made food pops onto its card, and the last one is served. */
  private settled(res: TrayResult) {
    switch (res.kind) {
      case 'partial':
        return;
      case 'jumble':
        sfx.knock();
        return void this.ctx.say('word-kitchen.jumble', { word: word(res.word) });
      case 'found':
        sfx.sparkle();
        this.friend.setMood('surprised', 1.2);
        return void this.ctx.say('word-kitchen.found', { found: word(res.found), word: word(res.word) });
      case 'made':
        sfx.pluck(STEPS[STEPS.length - 1], 0.22);
        sfx.sparkle();
        if (res.served) return void this.serve();
        this.friend.hop(0.8);
        if (res.plated) this.friend.setMood('happy', 1.2);
        void this.ctx
          .say(res.plated ? 'word-kitchen.plated' : 'word-kitchen.made', { word: word(res.word) })
          .then(() => {
            if (this.gone || !res.stuck || this.round.made.length === 0) return;
            this.friend.setMood('sad', 1.5);
            void this.ctx.say(this.round.both ? 'word-kitchen.stuck.4' : 'word-kitchen.stuck', {
              letter: res.stuck.letter,
              word: word(res.stuck.word),
            });
          });
    }
  }

  private tapBack() {
    if (this.dead || this.busy) return;
    const out = this.round.back();
    this.hintGlow = null;
    switch (out.kind) {
      case 'none':
        return;
      case 'nothing':
        this.press(this.backBtn);
        return void this.ctx.say('word-kitchen.nothing');
      case 'letter':
      case 'unchoose':
        sfx.whoosh();
        return void this.changed(() => this.backBtn);
      case 'unmade':
        sfx.whoosh();
        this.changed(() => this.backBtn);
        return void this.ctx.say('word-kitchen.unmade', { word: word(out.word) });
    }
  }

  /** Both foods (at level 4, all four) fly from the cards to the friend, who eats them; then the round ends. */
  private async serve() {
    this.busy = true;
    const r = this.round;
    const o = r.chosen;
    const [a, b] = r.plan.orders[o] as readonly Ingredient[];
    const f = this.layoutNow.friend;
    const mouth = { x: f.x, y: f.y - f.size * 0.55 };
    const plates = r.both
      ? r.made.map((m) => ({
          word: m.word,
          card: this.layoutNow.cards[m.order],
          side: m.slot === 0 ? -1 : 1,
        }))
      : [a, b].map((w, k) => ({ word: w, card: this.layoutNow.cards[o], side: k === 0 ? -1 : 1 }));
    const flying = plates.map(({ word: w, card, side }) => {
      const g = foodArt(w, 110);
      g.position.set(card.x + side * card.w * 0.25, card.y - card.h * 0.1);
      this.ctx.stage.addChild(g);
      return g;
    });
    await Promise.all(
      flying.map((g, k) =>
        this.ctx.tw.to(
          g,
          { x: mouth.x, y: mouth.y },
          { duration: 0.6, delay: k * 0.2, ease: ease.inOutSine },
        ),
      ),
    );
    if (this.gone) return;
    for (const g of flying) g.destroy();
    this.finished = true;
    sfx.pop(STEPS[4]);
    this.friend.cheer();
    sfx.tada();
    if (r.both) await this.ctx.say('word-kitchen.served.4');
    else await this.ctx.say('word-kitchen.served', { a: word(a), b: word(b) });
    if (this.gone) return;
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('word-kitchen.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('word-kitchen.hint');
  }

  // ---- drawing ----

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the cards, the tray and the rack from a layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    this.cards = r.plan.orders.map((order, o) => {
      const n = new Container();
      const swap = r.plan.swaps?.[o];
      const made = r.made.filter((m) => m.order === o).map((m) => m.word);
      n.addChild(
        swap
          ? swapCardArt(l.cards[o].w, l.cards[o].h, order, swap, made, o === r.chosen, r.plated(o))
          : cardArt(l.cards[o].w, l.cards[o].h, order, o === r.chosen ? made : [], o === r.chosen),
      );
      this.hit(n, l.cards[o]);
      onTap(n, () => this.tapOrder(o));
      this.board.addChild(n);
      return n;
    });

    const whole = r.needed.some(
      (w) => w.length === r.spelled.length && [...w].sort().join('') === [...r.spelled].sort().join(''),
    );
    this.slots = l.slots.map((b, pos) => {
      const n = new Container();
      const ch = r.spelled[pos];
      n.addChild(slotArt(b.w, ch, pos === r.lifted ? 'lifted' : whole ? 'whole' : 'plain'));
      this.hit(n, b);
      if (ch) onTap(n, () => this.tapSlot(pos));
      else n.eventMode = 'none';
      this.board.addChild(n);
      return n;
    });

    this.tiles = r.rack.map((letter, i) => {
      const n = new Container();
      n.addChild(tileArt(letter, l.tiles[i].w, r.used(i)));
      this.hit(n, l.tiles[i]);
      onTap(n, () => this.tapTile(i));
      this.board.addChild(n);
      return n;
    });

    this.backBtn = new Container();
    this.backBtn.addChild(backArt(l.back.w, r.tray.length > 0 || r.made.length > 0 || r.chosen >= 0));
    this.hit(this.backBtn, l.back);
    onTap(this.backBtn, () => this.tapBack());
    this.board.addChild(this.backBtn);
  }

  private placeFriend(l: KitchenLayout) {
    const f = l.friend;
    this.friend.scale.set(f.size / FRIEND_H);
    this.friend.position.set(f.x, f.y - 10);
    this.counter.removeChildren().forEach((c) => c.destroy());
    const c = counterArt(Math.min(360, f.size * 1.6));
    c.position.set(f.x, f.y);
    this.counter.addChild(c);
  }

  resize(view: View) {
    this.layoutNow = kitchenLayout(view, this.round.rack.length) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.placeFriend(this.layoutNow);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.friend.update(dt);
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
    if ('order' in m) return l.cards[m.order];
    if ('tile' in m) return l.tiles[m.tile];
    if ('tray' in m) return l.slots[m.tray];
    return l.back;
  }

  private nodeOf(m: Move): Container | null {
    if ('order' in m) return this.cards[m.order] ?? null;
    if ('tile' in m) return this.tiles[m.tile] ?? null;
    if ('tray' in m) return this.slots[m.tray] ?? null;
    return this.backBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful cook: picks the order the letters can make, then spells each food, swapping a jumble back. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'tile' in m ? 0.7 : 1.3 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordKitchen(ctx);
