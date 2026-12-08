import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { bird, cardPaint, dinoCard, label } from '../../art/deep-cards';
import { pointOn } from '../../learning/deep-time/cards';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { squash } from '../../ui/buttons';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  acrossFrom,
  along,
  BACK,
  BILLION_SPAN,
  botDrop,
  BTN,
  CARD,
  CARDS,
  centre,
  CHIP,
  dealForSession,
  dotChips,
  dropTime,
  EARTH,
  EARTH_SPAN,
  finishLine,
  hangAt,
  hungRect,
  kindOf,
  markText,
  marksOf,
  pieceRects,
  pieceWords,
  tickOf,
  timeWords,
  windowFor,
  zoomLayout,
  ZoomRound,
  type Pt,
  type Rect,
  type Span,
  type ZoomLayout,
} from './logic';

/** A tap on the waiting card says its name and dates at most this often. */
const SAY_EVERY = 3;
const FONT = 'Nunito, sans-serif';

interface Anim {
  from: Span;
  to: Span;
  t: number;
  dur: number;
  done: () => void;
}

/** The span part way through a zoom from `a` to `b`: the width changes evenly on a log scale, the ends move together. */
function between(a: Span, b: Span, k: number): Span {
  const wa = a.old - a.young,
    wb = b.old - b.young;
  const w = wa * Math.pow(wb / wa, k);
  const f = wa === wb ? k : (wa - w) / (wa - wb);
  return { old: a.old + (b.old - a.old) * f, young: a.young + (b.young - a.young) * f };
}

/**
 * Time Zoom (docs/definitions/time-zoom.md): Earth's whole story on one line, a card in the tray whose dates are thinner
 * than the card at that scale. She lights the piece that holds the dates and zooms in, twice, then hangs the card at the
 * close view. Level 2 finds a second card on another path and finishes with both dots on Earth's line; level 3 finds
 * three cards that share the last billion years and finishes with a stop there, the three dots far apart, first.
 */
export class TimeZoom implements Game {
  readonly round: ZoomRound;
  readonly hintLabel = 'Show a hint';
  layoutNow: ZoomLayout | null = null;
  /** The span on screen: the round's view, or part way through a zoom. */
  display: Span = EARTH_SPAN;
  busy = false;
  /** The current card has hung and shows its range bracket. */
  hungNow = false;
  /** Cards already hung, shown as dots on Earth's line (and at level 3's finish stop in the last billion). */
  dots: number[] = [];
  trayNode: Container | null = null;
  handle: DragHandle | null = null;
  pieceNodes: Container[] = [];
  readonly button = new Container();
  readonly backBtn = new Container();
  private buttonText: Text;
  private alive = true;
  private clock = 0;
  private saidAt = -Infinity;
  private anim: Anim | null = null;
  private relayout = false;
  private view: View;
  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly lineG = new Graphics();
  private readonly glowG = new Graphics();
  private readonly overviewG = new Graphics();
  private readonly labels = new Container();
  private readonly pieces = new Container();
  private readonly extras = new Container();

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = new ZoomRound(dealForSession(ctx.level, ctx.rng));
    this.backdrop = new Backdrop(
      {
        sky: [0xcde7ff, 0xfff1de],
        hills: [0xc2e6b0, 0xa9d99a],
        horizon: 0.7,
        clouds: 2,
        sun: false,
        seed: 307,
      },
      ctx.view,
    );
    this.lineG.eventMode = 'none';
    this.glowG.eventMode = 'none';
    this.overviewG.eventMode = 'none';
    this.labels.eventMode = 'none';
    this.extras.eventMode = 'none';
    this.button.addChild(
      new Graphics()
        .roundRect(-BTN.w / 2, -BTN.h / 2, BTN.w, BTN.h, 24)
        .fill(swatch.green.fill)
        .stroke({ width: 5, color: swatch.green.line }),
    );
    this.buttonText = new Text({
      text: 'Zoom in',
      style: { fontFamily: FONT, fontSize: 34, fontWeight: '800', fill: 0xffffff },
    });
    this.buttonText.anchor.set(0.5);
    this.button.addChild(this.buttonText);
    this.button.hitArea = new Rectangle(-BTN.w / 2, -BTN.h / 2, BTN.w, BTN.h);
    onTap(this.button, () => {
      squash(this.button);
      void this.press();
    });
    this.backBtn.addChild(
      new Graphics()
        .roundRect(-BACK.w / 2, -BACK.h / 2, BACK.w, BACK.h, 22)
        .fill(cream)
        .stroke({ width: 5, color: wood.line }),
    );
    const backText = new Text({
      text: 'Back out',
      style: { fontFamily: FONT, fontSize: 26, fontWeight: '800', fill: ink },
    });
    backText.anchor.set(0.5);
    this.backBtn.addChild(backText);
    this.backBtn.hitArea = new Rectangle(-BACK.w / 2, -BACK.h / 2, BACK.w, BACK.h);
    onTap(this.backBtn, () => {
      squash(this.backBtn);
      this.backOut();
    });
    this.board.addChild(
      this.overviewG,
      this.pieces,
      this.lineG,
      this.glowG,
      this.labels,
      this.extras,
      this.button,
      this.backBtn,
    );
    ctx.stage.addChild(this.backdrop, this.board);
  }

  start() {
    this.build();
    void this.ctx.instruct('timezoom.instruct').then(() => {
      if (this.alive) void this.sayCard(true);
    });
  }

  destroy() {
    this.alive = false;
    this.handle?.destroy();
    this.handle = null;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    if (this.busy || this.anim || this.handle?.dragging) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    const a = this.anim;
    if (a) {
      a.t = Math.min(a.dur, a.t + dt);
      this.display = between(a.from, a.to, ease.inOutSine(a.t / a.dur));
      this.drawLine();
      if (a.t >= a.dur) {
        this.anim = null;
        this.display = a.to;
        a.done();
      }
    }
    // The glowing answer breathes.
    this.glowG.alpha = 0.55 + 0.35 * Math.sin(this.clock * 4);
  }

  // ——— Building ———

  private build() {
    this.relayout = false;
    this.destroyTray();
    for (const c of this.pieces.removeChildren()) c.destroy({ children: true });
    for (const c of this.labels.removeChildren()) c.destroy({ children: true });
    for (const c of this.extras.removeChildren()) c.destroy({ children: true });
    this.pieceNodes = [];
    const l = zoomLayout(this.view);
    this.layoutNow = l;
    this.board.visible = !!l;
    if (!l) return;
    this.display = this.round.span;
    this.drawLine();
    this.drawLabels(l);
    this.drawPosts(l);
    this.drawDots(l);
    this.buildPieces(l);
    this.buildTray(l);
    const step = this.round.step;
    this.button.position.copyFrom(centre(l.button));
    this.buttonText.text = step === 2 ? 'Hang it' : 'Zoom in';
    this.button.visible = !this.round.done;
    this.backBtn.position.copyFrom(centre(l.back));
    this.backBtn.visible = step > 0 && !this.hungNow && !this.round.done;
  }

  private across(p: Pt, d: number): Pt {
    return this.layoutNow ? acrossFrom(this.layoutNow, p, d) : p;
  }

  /** The line at the displayed span: ticks and marks, the lit piece, the glow, the overviews and a hung card's bracket. */
  private drawLine() {
    const l = this.layoutNow;
    const g = this.lineG,
      glow = this.glowG;
    g.clear();
    glow.clear();
    this.drawOverviews();
    if (!l) return;
    const s = this.display;
    // During a zoom the bigger view's ticks, so they never crowd.
    const a = this.anim;
    const ruler = a ? (a.from.old - a.from.young >= a.to.old - a.to.young ? a.from : a.to) : s;
    const tick = tickOf(ruler);
    const marks = new Set(marksOf(ruler));
    const inside = (t: number) => t <= s.old + 1e-6 && t >= s.young - 1e-6;
    // The lit piece, a warm band under the line.
    if (!a && !this.round.done && this.round.lit !== null) {
      const p = this.round.pieces[this.round.lit];
      this.band(g, l, p, 44, swatch.yellow.light, swatch.yellow.fill);
    }
    g.moveTo(l.a.x, l.a.y).lineTo(l.b.x, l.b.y).stroke({ width: 9, color: wood.line, cap: 'round' });
    const start = Math.floor(s.old / tick) * tick;
    for (let t = start; t >= s.young - 1e-6; t -= tick) {
      if (!inside(t)) continue;
      const p = along(l, s, t);
      const k = marks.has(t) || t === 0 ? 20 : 9;
      const q = this.across(p, -k),
        r = this.across(p, k);
      g.moveTo(q.x, q.y).lineTo(r.x, r.y);
    }
    g.stroke({ width: 3, color: wood.line });
    // The piece borders, small notches, at the zoom views.
    if (!a && !this.round.done && this.round.step < 2)
      for (const p of this.round.pieces) {
        const q = along(l, s, p.young);
        const u = this.across(q, -30),
          v = this.across(q, 30);
        g.moveTo(u.x, u.y).lineTo(v.x, v.y);
      }
    g.stroke({ width: 5, color: wood.line, cap: 'round' });
    // The hung card's range.
    if (this.hungNow && !a) {
      const c = this.round.card;
      const paint = cardPaint(c);
      const p = this.across(along(l, s, c.from), 14),
        q = this.across(along(l, s, c.to), 14);
      g.moveTo(p.x, p.y).lineTo(q.x, q.y).stroke({ width: 10, color: paint.fill, cap: 'round' });
    }
    // The glowing answer: the right piece, or the card's window at the close view.
    if (!a && this.round.glowing && !this.hungNow && !this.round.done) {
      if (this.round.step < 2)
        this.band(glow, l, this.round.pieces[this.round.right], 64, swatch.orange.light);
      else {
        const w = windowFor(this.round.zc);
        this.band(glow, l, { old: w.old, young: w.young }, 64, swatch.orange.light);
      }
    }
  }

  /** A band `width` across the line over the span `p`, clipped to the display. */
  private band(g: Graphics, l: ZoomLayout, p: Span, width: number, fill: number, line?: number) {
    const s = this.display;
    const q = along(l, s, Math.min(s.old, p.old)),
      r = along(l, s, Math.max(s.young, p.young));
    const rect = l.wide
      ? { x: q.x, y: l.a.y - width / 2, w: r.x - q.x, h: width }
      : { x: l.a.x - width / 2, y: q.y, w: width, h: r.y - q.y };
    g.roundRect(rect.x, rect.y, rect.w, rect.h, 12).fill({ color: fill, alpha: 0.9 });
    if (line !== undefined) g.stroke({ width: 4, color: line });
  }

  /** Each opened view as a thin line at the edge, its opened piece bracketed and joined to the next line's ends. */
  private drawOverviews() {
    const l = this.layoutNow,
      g = this.overviewG;
    g.clear();
    if (!l) return;
    const spans = this.round.spans;
    const shown = this.anim ? Math.min(spans.length - 1, Math.max(0, spans.length - 2)) : spans.length - 1;
    for (let k = 0; k < shown; k++) {
      const [a, b] = l.overview[k];
      const s = spans[k],
        o = spans[k + 1];
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 5, color: wood.line, cap: 'round' });
      const q = pointOn(a, b, s, o.old),
        r = pointOn(a, b, s, o.young);
      const d = 12;
      const box = l.wide
        ? { x: q.x - 3, y: q.y - d, w: r.x - q.x + 6, h: 2 * d }
        : { x: q.x - d, y: q.y - 3, w: 2 * d, h: r.y - q.y + 6 };
      g.roundRect(box.x, box.y, box.w, box.h, 6).stroke({ width: 4, color: swatch.orange.line });
      // Faint lines from the bracket to the next line's ends.
      const [na, nb] = k + 1 < shown ? l.overview[k + 1] : [l.a, l.b];
      g.moveTo(q.x, q.y)
        .lineTo(na.x, na.y)
        .moveTo(r.x, r.y)
        .lineTo(nb.x, nb.y)
        .stroke({ width: 2, color: swatch.orange.line, alpha: 0.4 });
    }
  }

  /** The numbered marks, beside the line. */
  private drawLabels(l: ZoomLayout) {
    const s = this.display;
    for (const t of marksOf(s)) {
      if (t > s.old || t < s.young) continue;
      const p = along(l, s, t);
      const { num, unit } = markText(t);
      const c = new Container();
      const n = label(num, 40),
        u = label(unit, 22);
      n.y = -12;
      u.y = 20;
      c.addChild(n, u);
      c.position.copyFrom(l.wide ? { x: p.x, y: p.y - 58 } : { x: p.x - 80, y: p.y });
      this.labels.addChild(c);
    }
  }

  /** Earth forming at the long-ago end of Earth's line, the island today with its bird at the *now* end. */
  private drawPosts(l: ZoomLayout) {
    const s = this.display;
    if (s.old === EARTH) {
      const c = new Container(),
        g = new Graphics();
      const r = l.oldPost.w / 2 - 14;
      g.circle(0, 0, r + 8).fill({ color: swatch.orange.light, alpha: 0.7 });
      g.circle(0, 0, r).fill(swatch.orange.fill).stroke({ width: 4, color: swatch.orange.line });
      g.circle(-r * 0.3, -r * 0.2, r * 0.25).fill(swatch.red.fill);
      g.circle(r * 0.35, r * 0.3, r * 0.18).fill(swatch.yellow.fill);
      c.addChild(g);
      const words = label('Earth\nforms', 24);
      words.style.align = 'center';
      words.position.set(0, r + 34);
      if (!l.wide) words.position.set(-r - 52, 0);
      c.addChild(words);
      c.position.copyFrom(centre(l.oldPost));
      this.extras.addChild(c);
    }
    if (s.young === 0) {
      const c = new Container(),
        g = new Graphics();
      const w = l.nowPost.w;
      g.roundRect(-w / 2, -w / 2, w, w, 14)
        .fill(swatch.blue.light)
        .stroke({ width: 3, color: swatch.white.line });
      g.rect(-w / 2 + 3, w * 0.1, w - 6, w * 0.36).fill(swatch.blue.fill);
      g.ellipse(-w * 0.05, w * 0.12, w * 0.32, w * 0.16).fill(swatch.yellow.light);
      g.ellipse(-w * 0.05, w * 0.04, w * 0.24, w * 0.12).fill(swatch.green.fill);
      c.addChild(g);
      const b = bird(w * 0.1);
      b.position.set(w * 0.2, -w * 0.05);
      c.addChild(b);
      const words = label('now', 30);
      words.position.set(l.wide ? 0 : -w / 2 - 42, l.wide ? -w / 2 - 20 : 0);
      c.addChild(words);
      c.position.copyFrom(centre(l.nowPost));
      this.extras.addChild(c);
    }
  }

  /**
   * Hung cards as bright dots with their names, on Earth's line, and on the last billion at level 3's finish stop. Drawn
   * with the numbers, so they hide while the line zooms.
   */
  private drawDots(l: ZoomLayout) {
    const s = this.display;
    if (kindOf(s) !== 'earth' && !this.round.done) return;
    const cards = this.dots.map((i) => CARDS[i].card);
    dotChips(l, s, cards).forEach(({ dot: p, at }, k) => {
      const c = cards[k];
      const paint = cardPaint(c);
      const g = new Graphics().circle(p.x, p.y, 13).fill(paint.fill).stroke({ width: 4, color: paint.line });
      this.labels.addChild(g);
      const chip = label(c.name, CHIP.size, paint.line);
      chip.position.copyFrom(at);
      if (!l.wide) chip.anchor.set(0, 0.5);
      this.labels.addChild(chip);
    });
  }

  /** The pieces to tap at the zoom views. */
  private buildPieces(l: ZoomLayout) {
    if (this.round.step >= 2 || this.round.done) return;
    pieceRects(l, this.display).forEach((r, i) => {
      const node = new Container();
      node.hitArea = new Rectangle(r.x, r.y, r.w, r.h);
      onTap(node, () => this.lightPiece(i));
      this.pieces.addChild(node);
      this.pieceNodes.push(node);
    });
  }

  /** The waiting card: in the tray, or where she put it on the close view's line. */
  private buildTray(l: ZoomLayout) {
    if (this.round.done) return;
    const node = new Container();
    node.addChild(dinoCard(this.round.card, CARD));
    node.hitArea = new Rectangle(-CARD / 2 - 6, -CARD / 2 - 6, CARD + 12, CARD + 12);
    const { placed, step } = this.round;
    const home = centre(l.tray);
    node.position.copyFrom(
      this.hungNow
        ? centre(hungRect(l, this.display, hangAt(this.round.card)))
        : step === 2 && placed !== null
          ? centre(hungRect(l, this.display, placed))
          : home,
    );
    this.board.addChildAt(node, this.board.getChildIndex(this.button));
    this.trayNode = node;
    if (this.hungNow) return;
    const h = draggable(node, this.ctx.tw, {
      onPick: () => sfx.pop(9),
      onDrop: (x, y) => this.dropped(x, y),
    });
    h.home = home;
    this.handle = h;
  }

  private destroyTray() {
    this.handle?.destroy();
    this.handle = null;
    this.trayNode?.destroy({ children: true });
    this.trayNode = null;
  }

  // ——— Touches ———

  private lightPiece(i: number) {
    if (this.busy || this.anim) return;
    this.round.light(i);
    sfx.tick();
    this.drawLine();
  }

  private async sayCard(force = false) {
    if (!force && this.clock - this.saidAt < SAY_EVERY) return;
    this.saidAt = this.clock;
    await this.ctx.say(`timezoom.card.${this.round.card.id as 'stegosaurus'}`);
  }

  private dropped(x: number, y: number): boolean {
    const l = this.layoutNow;
    if (!l || this.busy || this.anim) return this.settle(false);
    if (this.handle?.tapped || this.round.step < 2) {
      if (this.handle?.tapped) void this.sayCard();
      // A tap on a card already on the line names it and leaves it there, so
      // the screen keeps matching round.placed (Hang it judges that spot).
      const placed = this.round.step === 2 ? this.round.placed : null;
      if (this.handle?.tapped && placed !== null) {
        this.trayNode?.position.copyFrom(centre(hungRect(l, this.display, placed)));
        return this.settle(true);
      }
      return this.settle(false);
    }
    const t = dropTime(l, this.display, { x, y });
    this.round.place(t);
    if (t === null) return this.settle(false);
    sfx.pop(7);
    this.trayNode?.position.copyFrom(centre(hungRect(l, this.display, t)));
    return this.settle(true);
  }

  private settle(took: boolean): boolean {
    if (this.relayout) queueMicrotask(() => this.alive && !this.handle?.dragging && this.build());
    return took;
  }

  private zoomTo(to: Span, dur: number): Promise<void> {
    return new Promise<void>((done) => {
      this.labels.visible = false;
      this.pieces.visible = false;
      this.anim = { from: this.display, to, t: 0, dur, done };
    }).then(() => {
      this.labels.visible = true;
      this.pieces.visible = true;
    });
  }

  private async press() {
    if (this.busy || this.anim || this.round.done) return;
    const r = this.round;
    if (r.step < 2) {
      const res = r.zoom();
      if (res.kind === 'none') {
        void this.ctx.say('timezoom.pickFirst');
        return;
      }
      if (res.kind === 'wrong') {
        sfx.boing();
        const c = r.card;
        const how = { much: 'much longer ago', bit: 'a bit too long ago', young: '' }[res.how];
        await this.ctx.say(res.how === 'young' ? 'timezoom.younger' : 'timezoom.older', {
          name: c.name,
          dates: c.dates,
          piece: pieceWords(res.piece),
          how,
        });
        if (res.hint && this.alive) {
          this.drawLine();
          void this.ctx.say('timezoom.glowPiece');
        }
        return;
      }
      this.busy = true;
      void this.sweep(true);
      this.destroyTray();
      await this.zoomTo(res.to, 0.8);
      if (!this.alive) return;
      this.busy = false;
      this.build();
      await this.sayView(res.to);
      if (this.alive && r.step === 2) void this.ctx.say('timezoom.hang');
      return;
    }
    const res = r.hang();
    if (res.kind === 'empty') {
      void this.ctx.say('timezoom.dragFirst');
      return;
    }
    if (res.kind === 'miss') {
      sfx.boing();
      const c = r.card;
      await this.ctx.say(res.side === 'nearer' ? 'timezoom.nearer' : 'timezoom.olderMark', {
        name: c.name,
        dates: c.dates,
        mark: res.mark.toLocaleString('en-US'),
      });
      if (res.hint && this.alive) {
        this.drawLine();
        void this.ctx.say('timezoom.glowLine');
      }
      return;
    }
    await this.hung();
  }

  private sayView(s: Span) {
    return s.young === 0
      ? this.ctx.say('timezoom.viewNow', { from: timeWords(s.old) })
      : this.ctx.say('timezoom.view', { from: timeWords(s.old), to: timeWords(s.young) });
  }

  /** A rising (or falling) pentatonic sweep with a zoom. */
  private async sweep(up: boolean) {
    const steps = up ? [5, 7, 9, 12] : [12, 9, 7, 5];
    for (const s of steps) {
      if (!this.alive) return;
      sfx.pluck(s, 0.2);
      await this.ctx.tw.wait(0.12);
    }
  }

  /** The card slides to its range's middle, its bracket shows, then the line zooms back out to Earth's. */
  private async hung() {
    const l = this.layoutNow;
    if (!l || !this.trayNode) return;
    this.busy = true;
    this.hungNow = true;
    this.backBtn.visible = false;
    this.handle?.destroy();
    this.handle = null;
    const c = this.round.card;
    const to = centre(hungRect(l, this.display, hangAt(c)));
    await this.ctx.tw.to(this.trayNode, { x: to.x, y: to.y }, { duration: 0.4, ease: ease.outQuad });
    if (!this.alive) return;
    this.drawLine();
    sfx.bell(9);
    sfx.bell(12, 0.2);
    this.ctx.particles.burst(to.x, to.y, { colors: [cardPaint(c).fill, swatch.yellow.fill], count: 18 });
    await this.ctx.say('timezoom.hung', { name: c.name, dates: c.dates });
    if (!this.alive) return;
    this.hungNow = false;
    this.dots.push(this.round.cards[this.round.at]);
    this.destroyTray();
    // The next card (or the round's end) is set before the zoom out, so nothing of this card's glow or pieces shows.
    const more = this.round.next();
    // Level 3's finish stops at the last billion first, where its three dots stand far apart, Earth's line above it.
    const stop = !more && this.round.cards.length === 3;
    this.round.spans = stop ? [EARTH_SPAN, BILLION_SPAN] : [EARTH_SPAN];
    void this.sweep(false);
    await this.zoomTo(stop ? BILLION_SPAN : EARTH_SPAN, 1.2);
    if (!this.alive) return;
    this.build();
    if (more) {
      this.busy = false;
      await this.ctx.say('timezoom.next');
      if (this.alive) void this.sayCard(true);
      return;
    }
    await this.finishRound(stop);
  }

  private async finishRound(stop: boolean) {
    const f = finishLine(this.round.cards);
    if (f.key === 'three') {
      // The stop holds at least a moment, so it shows even when speech is quick or missing.
      await Promise.all([
        this.ctx.say('timezoom.finish3', { dinosaur: f.names[2] }),
        stop ? this.ctx.tw.wait(1.6) : null,
      ]);
      if (!this.alive) return;
      if (stop) {
        this.round.spans = [EARTH_SPAN];
        await this.zoomTo(EARTH_SPAN, 1.2);
        if (!this.alive) return;
        this.build();
      }
    } else if (f.key === 'two')
      await this.ctx.say('timezoom.finish2', { older: f.names[0], younger: f.names[1] });
    else {
      await this.ctx.say(`timezoom.finish.${f.key}`, { name: this.round.card.name });
      if (this.alive && f.key === 'dino') await this.ctx.say('timezoom.birds');
    }
    if (!this.alive) return;
    this.ctx.finish(this.round.result);
  }

  private backOut() {
    if (this.busy || this.anim || this.hungNow) return;
    const from = this.display;
    if (!this.round.back()) return;
    this.busy = true;
    this.destroyTray();
    this.display = from;
    void this.zoomTo(this.round.span, 0.6).then(() => {
      if (!this.alive) return;
      this.busy = false;
      this.build();
    });
  }

  askForHint() {
    if (this.busy || this.anim || this.hungNow) return;
    if (!this.round.askHint()) return;
    this.drawLine();
    void this.ctx.say(this.round.step < 2 ? 'timezoom.glowPiece' : 'timezoom.glowLine');
  }

  /** The ghost finger: the right piece, Zoom in, again, then the card to its hang point and Hang it. */
  autotouch(): TouchIntent | null {
    const l = this.layoutNow;
    if (!l || this.busy || this.anim || this.round.done || this.hungNow) return null;
    const r = this.round;
    if (r.step < 2) {
      if (r.lit !== r.right) {
        const rect = pieceRects(l, this.display)[r.right];
        const c = centre(pieceCore(rect, l));
        return { tap: { on: this.pieceNodes[r.right], x: c.x, y: c.y }, pause: 0.5 };
      }
      return { tap: { on: this.button }, pause: 1.4 };
    }
    const w = windowFor(r.zc);
    if (r.placed === null || r.placed > w.old || r.placed < w.young) {
      if (!this.trayNode) return null;
      const to = botDrop(l, r.zc, this.display);
      return { drag: { on: this.trayNode }, to: { on: this.ctx.stage, x: to.x, y: to.y }, pause: 0.5 };
    }
    return { tap: { on: this.button }, pause: 1.6 };
  }
}

/** The middle of a piece's hit area, on the line itself (the oldest piece's post part left out). */
function pieceCore(r: Rect, l: ZoomLayout): Rect {
  return l.wide ? { x: r.x + r.w / 2, y: l.a.y, w: 0, h: 0 } : { x: l.a.x, y: r.y + r.h / 2, w: 0, h: 0 };
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new TimeZoom(ctx);
