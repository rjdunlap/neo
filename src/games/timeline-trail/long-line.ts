import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { bird, cardPaint, dinoCard, guessChip, label, measuredRope, nowPicture } from './deep-art';
import {
  along,
  CARD,
  CARD_HIT,
  centre,
  closeRect,
  closeSpan,
  deepDrop,
  deepLayout,
  deepPlan,
  deepRopes,
  deepTray,
  hangAt,
  Tally,
  timeAt,
  windowOf,
  type DeepCard,
  type DeepGuess,
  type DeepLayout,
  type DeepPlan,
  type Pt,
  type Rect,
} from './logic';

/** A tap on a waiting card says its name and dates at most this often. */
const SAY_EVERY = 3;
/** The line's tap strip, either side of the line. */
const TAP_STRIP = 50;

interface DinoNode {
  card: number;
  node: Container;
  handle: DragHandle;
}

/**
 * Timeline Trail level 8, The long line (docs/definitions/deep-time-window.md): a line drawn to scale across the last
 * 200 million years. Three dinosaur cards wait in the tray; each hangs where its museum dates fall. A free question
 * first (is Tyrannosaurus nearer Stegosaurus or today?), answered at the end by two measured ropes; a free close-up
 * window anywhere on the line; a bird on the now post.
 *
 * Level 9, A second long line (docs/definitions/timeline-trail-second-long-line.md), runs the same scene on its own
 * `DeepPlan`: 80 million years to now with Triceratops, Basilosaurus and a woolly mammoth (dated in thousands).
 */
export class LongLine implements Game {
  readonly tally = new Tally();
  readonly plan: DeepPlan;
  /** The tray's order, as card indices. */
  readonly order: number[];
  hung = [false, false, false];
  guess: DeepGuess | null = null;
  /** The close-up window's time, while it is open. */
  looking: number | null = null;
  finished = false;
  busy = false;
  layoutNow: DeepLayout | null = null;
  cards: DinoNode[] = [];
  private alive = true;
  private clock = 0;
  private view: View;
  private relayout = false;
  private saidAt = -Infinity;
  private lookedOnce = false;
  private flash: { mark: number; until: number } | null = null;
  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly glow = new Graphics();
  private chipLayer = new Container();
  private birdNode: Container | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = deepPlan(ctx.level);
    this.order = deepTray(ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0xbfe3ff, 0xfff3dc],
        hills: [0xb9e3a6, 0xa2d98f],
        horizon: 0.62,
        clouds: 3,
        sun: true,
        seed: 211,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  private get dragging(): DinoNode | undefined {
    return this.cards.find((c) => c.handle.dragging);
  }

  start() {
    this.build();
    void this.ctx.instruct(this.line('instruct')).then(() => {
      if (this.alive && !this.guess && !this.finished) void this.ctx.say(this.line('ask'));
    });
  }

  /** The level's own voice line. */
  private line<K extends 'instruct' | 'ask' | 'chip' | 'card' | 'nearer' | 'older' | 'help' | 'answer'>(
    key: K,
  ) {
    return `${this.plan.voice}.${key}` as `${DeepPlan['voice']}.${K}`;
  }

  destroy() {
    this.alive = false;
    for (const c of this.cards) c.handle.destroy();
    this.cards = [];
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (this.dragging || this.busy || this.finished) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  // ——— Building ———

  private build() {
    this.relayout = false;
    for (const c of this.cards) c.handle.destroy();
    this.cards = [];
    this.glow.removeFromParent();
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    this.birdNode = null;
    const l = deepLayout(this.view, this.plan);
    this.layoutNow = l;
    if (!l || this.finished) return;
    this.drawLine(l);
    // Hung cards on their strings, Iguanodon's longer.
    const strings = new Graphics();
    this.board.addChild(strings);
    this.plan.cards.forEach((card, i) => {
      if (!this.hung[i]) return;
      const r = l.hung[i];
      const p = along(l, hangAt(card));
      const c = centre(r);
      const top = l.wide ? { x: c.x, y: r.y + 8 } : { x: r.x + 8, y: c.y };
      strings.moveTo(p.x, p.y).lineTo(top.x, top.y).stroke({ width: 3, color: wood.line });
      const node = dinoCard(card, CARD);
      node.position.copyFrom(c);
      this.board.addChild(node);
    });
    this.buildChips(l);
    // Waiting cards in the tray.
    this.order.forEach((i, slot) => {
      if (this.hung[i]) return;
      const node = new Container();
      node.addChild(dinoCard(this.plan.cards[i], CARD));
      node.hitArea = new Rectangle(-CARD_HIT / 2, -CARD_HIT / 2, CARD_HIT, CARD_HIT);
      node.position.copyFrom(centre(l.tray[slot]));
      this.board.addChild(node);
      const d: DinoNode = { card: i, node, handle: null as unknown as DragHandle };
      d.handle = draggable(node, this.ctx.tw, {
        onPick: () => this.picked(d),
        onDrop: (x, y) => this.dropped(d, x, y),
      });
      this.cards.push(d);
    });
    if (this.looking !== null) this.buildWindow(l, this.looking);
    this.board.addChild(this.glow);
  }

  /** The line, its posts, numbers and ticks, each hung card's range bracket, and the strip that opens the close look. */
  private drawLine(l: DeepLayout) {
    const g = new Graphics();
    g.moveTo(l.a.x, l.a.y).lineTo(l.b.x, l.b.y).stroke({ width: 8, color: wood.line, cap: 'round' });
    // Small ticks (every 10 million years on level 8, 5 on level 9), bigger at the numbered marks and now.
    const { plan } = this;
    for (let t = 0; t <= plan.span; t += plan.tick) {
      const p = along(l, t);
      const k = t === 0 || plan.marks.includes(t) ? 18 : 9;
      if (l.wide) g.moveTo(p.x, p.y - k).lineTo(p.x, p.y + k);
      else g.moveTo(p.x - k, p.y).lineTo(p.x + k, p.y);
    }
    g.stroke({ width: 3, color: wood.line });
    // Each hung card's range, a coloured bracket on the line.
    plan.cards.forEach((card, i) => {
      if (!this.hung[i]) return;
      const p = along(l, card.from),
        q = along(l, card.to);
      g.moveTo(p.x, p.y)
        .lineTo(q.x, q.y)
        .stroke({ width: 16, color: cardPaint(card).fill, cap: 'round' });
    });
    // The close look's span, while it is open.
    if (this.looking !== null) {
      const s = closeSpan(this.looking, plan);
      const p = along(l, s.old),
        q = along(l, s.young);
      const o = l.wide ? { x: 0, y: -26 } : { x: 26, y: 0 };
      g.moveTo(p.x + o.x, p.y + o.y)
        .lineTo(q.x + o.x, q.y + o.y)
        .stroke({ width: 6, color: swatch.teal.line, cap: 'round' });
    }
    // The tap strip along the line: a look through the close-up window.
    const strip = new Container();
    strip.hitArea = l.wide
      ? new Rectangle(l.a.x, l.a.y - TAP_STRIP, l.b.x - l.a.x, TAP_STRIP * 2)
      : new Rectangle(l.a.x - TAP_STRIP, l.a.y, TAP_STRIP * 2, l.b.y - l.a.y);
    onTap(strip, (e) => this.look(this.board.toLocal(e.global)));
    this.board.addChild(g, strip);
    // Numbers at the fifties and the word "now"; the posts at both ends.
    for (const m of l.marks) {
      const t = label(String(m.t), 40);
      t.position.copyFrom(centre(m.box));
      this.board.addChild(t);
    }
    const end = new Graphics();
    for (const p of [l.a, l.b])
      end
        .roundRect(p.x - 9, p.y - 30, 18, 60, 6)
        .fill(wood.fill)
        .stroke({ width: 3, color: wood.line });
    end.eventMode = 'none';
    this.board.addChild(end);
    // The now picture and its word, where the layout puts them (upright: right of the line, clear of the guide in
    // the bottom-left corner and, on level 9, of the woolly mammoth hanging by the post).
    const now = nowPicture(l.now.pic.w);
    const nowLabel = label('now', 34);
    now.position.copyFrom(centre(l.now.pic));
    nowLabel.position.copyFrom(centre(l.now.label));
    const perch = bird(9);
    perch.position.set(l.wide ? l.b.x + 4 : l.b.x + 4, l.b.y - 30);
    this.birdNode = perch;
    this.board.addChild(now, nowLabel, perch);
  }

  /** The question's two chips: tappable until she picks one, then the one she picked stays lit. */
  private buildChips(l: DeepLayout) {
    this.chipLayer = new Container();
    this.board.addChild(this.chipLayer);
    const far = this.plan.cards[this.plan.far];
    (['far', 'today'] as const).forEach((which, i) => {
      const r = l.chips[i];
      const chip = guessChip(
        which,
        r.w,
        r.h,
        this.guess === which,
        this.guess !== null && this.guess !== which,
        far,
      );
      chip.position.copyFrom(centre(r));
      this.chipLayer.addChild(chip);
      if (this.guess) return;
      chip.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      onTap(chip, () => {
        if (this.guess || this.busy || this.finished) return;
        // A guess, never wrong: nothing is counted either way.
        this.guess = which;
        sfx.pop(5);
        void this.ctx.say(this.line('chip'), { chip: which === 'today' ? 'Today' : far.name });
        this.build();
      });
    });
  }

  // ——— The close look ———

  /** A tap on the line opens the close-up window there, moves it, or (on the same spot) closes it. Never counted. */
  private look(p: Pt) {
    const l = this.layoutNow;
    if (!l || this.busy || this.finished) return;
    const { span, closeSpan: near } = this.plan;
    const t = Math.max(0, Math.min(span, timeAt(l, p).t));
    // A second tap within about a quarter of the window's span closes it.
    if (this.looking !== null && Math.abs(this.looking - t) < near * 0.27) this.looking = null;
    else this.looking = t;
    if (this.looking !== null && !this.lookedOnce) {
      this.lookedOnce = true;
      void this.ctx.say('deeptime.window');
    }
    sfx.pop(7);
    this.build();
  }

  /**
   * The window: 30 million years at 12 units each, marks every 5 with their numbers (level 9: 12 million at 30 units,
   * every 2), and any card hung in that span.
   */
  private buildWindow(l: DeepLayout, t: number) {
    const { plan } = this;
    const r = closeRect(l, this.view, t);
    const s = closeSpan(t, plan);
    const CLOSE_PER = plan.closePer;
    const w = new Container();
    w.position.set(r.x, r.y);
    const g = new Graphics()
      .roundRect(-10, -10, r.w + 20, r.h + 20, 22)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .roundRect(0, 0, r.w, r.h, 14)
      .fill(cream);
    w.addChild(g);
    // Along the window: old at the left (or top), young at the right (or bottom), like the line.
    const at = (yrs: number) => (s.old - yrs) * CLOSE_PER;
    const mid = l.wide ? r.h * 0.38 : r.w * 0.38;
    const line = new Graphics();
    const put = (a: number, b: number): [number, number] => (l.wide ? [a, b] : [b, a]);
    line.moveTo(...put(0, mid)).lineTo(...put(r.w > r.h ? r.w : r.h, mid));
    line.stroke({ width: 6, color: wood.line });
    plan.cards.forEach((card, i) => {
      if (!this.hung[i] || card.to > s.old || card.from < s.young) return;
      const a = Math.max(0, at(Math.min(card.from, s.old))),
        b = Math.min(CLOSE_PER * plan.closeSpan, at(Math.max(card.to, s.young)));
      line.moveTo(...put(a, mid)).lineTo(...put(b, mid));
      line.stroke({ width: 18, color: cardPaint(card).fill, cap: 'round' });
      const name = label(card.name, 22, cardPaint(card).line);
      name.position.set(...put((a + b) / 2, mid + 50));
      w.addChild(name);
    });
    const step = plan.closeStep;
    for (let yrs = Math.ceil(s.young / step) * step; yrs <= s.old; yrs += step) {
      const k = at(yrs);
      line.moveTo(...put(k, mid - 14)).lineTo(...put(k, mid + 14));
      const n = label(yrs === 0 ? 'now' : String(yrs), 24);
      n.position.set(...put(k, mid - 34));
      if (!l.wide) n.position.set(mid - 44, k);
      w.addChild(n);
    }
    line.stroke({ width: 3, color: wood.line });
    w.addChildAt(line, 1);
    w.hitArea = new Rectangle(-10, -10, r.w + 20, r.h + 20);
    onTap(w, () => {
      this.looking = null;
      this.build();
    });
    this.board.addChild(w);
  }

  // ——— Hanging ———

  private picked(d: DinoNode) {
    if (this.finished || this.busy) {
      d.handle.enabled = false;
      return;
    }
    if (this.looking !== null) {
      // Dragging a card closes the window first.
      this.looking = null;
      this.relayout = true;
    }
    sfx.pop(6);
  }

  private dropped(d: DinoNode, x: number, y: number): boolean {
    const l = this.layoutNow;
    if (this.finished || this.busy || !l) return false;
    const card = this.plan.cards[d.card];
    if (d.handle.tapped) {
      // A tap says its name and dates (free), at most once every few seconds.
      if (this.clock - this.saidAt >= SAY_EVERY) {
        this.saidAt = this.clock;
        void this.ctx.say(this.line('card'), this.dates(card));
      }
      return this.settle(false);
    }
    const drop = deepDrop(l, d.card, { x, y });
    if (drop.kind === 'free') return this.settle(false);
    if (drop.kind === 'miss') {
      const { lit } = this.tally.missed(d.card, drop.key);
      sfx.boing();
      this.flash = { mark: drop.mark, until: this.clock + 1.6 };
      void this.ctx.say(this.line(drop.side), {
        ...this.dates(card),
        mark: String(drop.mark),
      });
      if (lit) void this.ctx.say('deeptime.glow');
      return this.settle(false);
    }
    this.hung[d.card] = true;
    this.tally.hung(d.card);
    d.handle.enabled = false;
    const n = this.hung.filter(Boolean).length;
    sfx.marimba([4, 5, 7][n - 1], 0.4);
    void this.ctx.say(this.line('card'), this.dates(card));
    this.build();
    if (n === this.plan.cards.length) void this.answer();
    return true;
  }

  /** Back to the tray; a rebuild that waited for the card in hand happens now. */
  private settle(took: boolean): boolean {
    if (this.relayout) this.build();
    return took;
  }

  private dates(card: DeepCard) {
    return { name: card.name, from: String(card.from), to: String(card.to), dates: card.dates };
  }

  // ——— The answer ———

  /** Two ropes measured off the line lift away and rest side by side; the longer is plainly longer. Then the bird. */
  private async answer() {
    const l = this.layoutNow;
    if (!l || this.busy) return;
    this.busy = true;
    this.chipLayer.visible = false;
    await this.ctx.tw.wait(0.6);
    if (!this.alive) return;
    const r = deepRopes(this.plan);
    const far = this.plan.cards[this.plan.far],
      near = this.plan.cards[this.plan.near];
    const ropes = [
      { len: r.steg * l.per, from: along(l, hangAt(far)), to: l.ropes[0], paint: cardPaint(far) },
      { len: r.today * l.per, from: along(l, hangAt(near)), to: l.ropes[1], paint: cardPaint(near) },
    ];
    for (const rope of ropes) {
      const node = measuredRope(rope.len, !l.wide, rope.paint.fill, rope.paint.line);
      node.position.copyFrom(rope.from);
      this.board.addChild(node);
      sfx.marimba(8, 0.35);
      await this.ctx.tw.to(node, { x: rope.to.x, y: rope.to.y }, { duration: 0.7, ease: ease.outQuad });
      if (!this.alive) return;
    }
    await this.ctx.say(this.line('answer'));
    if (!this.alive) return;
    if (this.guess) await this.ctx.say(this.guess === 'today' ? 'deeptime.guessed' : 'deeptime.surprise');
    if (!this.alive) return;
    const b = this.birdNode;
    if (b) {
      const y = b.y;
      await this.ctx.tw.to(b, { y: y - 26 }, { duration: 0.2, ease: ease.outQuad });
      if (!this.alive) return;
      await this.ctx.tw.to(b, { y }, { duration: 0.25, ease: ease.outQuad });
      if (!this.alive) return;
    }
    await this.ctx.say('deeptime.birds');
    if (!this.alive) return;
    sfx.tada();
    this.ctx.pet.cheer();
    this.ctx.particles.burst(l.b.x, l.b.y - 40, {
      colors: [swatch.yellow.fill, swatch.teal.fill, 0xffffff],
      count: 14,
    });
    await this.ctx.tw.wait(0.6);
    if (!this.alive) return;
    this.finished = true;
    this.ctx.finish({ misses: this.tally.misses, hints: this.tally.hints });
  }

  // ——— Help, restart, frame ———

  hintLabel = 'Show a hint';

  /** The card in hand, or the first waiting card in tray order: its window glows on the line, once per card. */
  askForHint() {
    if (this.finished || this.busy) return;
    const card = this.dragging?.card ?? this.order.find((i) => !this.hung[i]);
    if (card === undefined) return;
    this.tally.help(card);
    void this.ctx.say(this.line('help'));
  }

  /** Start again: every card back in the tray and the question open; misses and hints stay. */
  restart() {
    if (this.finished || this.busy) return;
    this.hung = [false, false, false];
    this.guess = null;
    this.looking = null;
    this.build();
    void this.ctx.instruct(this.line('instruct'));
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.dragging && !this.busy && !this.finished) this.build();
    this.glow.clear();
    const l = this.layoutNow;
    if (!l || this.finished) return;
    const k = 1 + 0.05 * Math.sin(this.clock * 5);
    const lit = this.tally.glowing;
    if (lit !== null && lit >= 0 && !this.hung[lit]) {
      const w = windowOf(this.plan.cards[lit], this.plan.pad);
      // Only the part on the line glows (the woolly mammoth's window runs a little past the now post).
      const p = along(l, Math.min(this.plan.span, w.old)),
        q = along(l, Math.max(0, w.young));
      const box: Rect = l.wide
        ? { x: p.x, y: l.a.y - 30, w: q.x - p.x, h: 60 }
        : { x: l.a.x - 30, y: p.y, w: 60, h: q.y - p.y };
      this.glow
        .roundRect(box.x - 6 * k, box.y - 6 * k, box.w + 12 * k, box.h + 12 * k, 20)
        .fill({ color: swatch.yellow.fill, alpha: 0.35 })
        .stroke({ width: 6, color: swatch.yellow.fill, alpha: 0.9 });
    }
    if (this.flash && this.clock < this.flash.until) {
      const m = l.marks.find((x) => x.t === this.flash!.mark);
      if (m)
        this.glow
          .roundRect(m.box.x - 6, m.box.y - 6, m.box.w + 12, m.box.h + 12, 14)
          .stroke({ width: 5, color: swatch.orange.fill, alpha: 0.9 });
    }
  }

  /** Guided first play points at the bot's next move. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger carries the first waiting card in tray order to its hang point, leaving the question unanswered. */
  autotouch(): TouchIntent | null {
    const l = this.layoutNow;
    if (this.finished || this.busy || !l) return null;
    const d = this.cards.find((c) => c.card === this.order.find((i) => !this.hung[i]) && !c.handle.dragging);
    if (!d) return null;
    const to = along(l, hangAt(this.plan.cards[d.card]));
    return { drag: { on: d.node }, to: { on: this.ctx.stage, x: to.x, y: to.y }, pause: 0.5 };
  }
}
