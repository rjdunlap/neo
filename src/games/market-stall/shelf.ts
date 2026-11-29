import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  ANSWER,
  canPay,
  coinWords,
  countWords,
  EVIDENCE,
  GAPS,
  gapRows,
  gapWords,
  nearbyAttempt,
  payExample,
  rightJudgement,
  runningTotals,
  SHELF_COINS,
  SHELF_TAG,
  SHELF_TAG_STEP,
  ShelfState,
  shelfLayout,
  SHOW_ME,
  type Judgement,
} from './shelf-logic';

/** The art the shelf borrows from the stall (index.ts owns it). */
export interface ShelfArt {
  coinArt(value: number): Container;
  tagArt(price: number): Container;
}

/** One slot of a row of evidence, in panel units. */
const SLOT = 104;
const ROW_H = 120;

/** A purse mark: filled for "Can pay exactly", crossed for "Can't pay exactly". */
export function purseMark(crossed: boolean, size = 1): Graphics {
  const g = new Graphics()
    .roundRect(-22 * size, -10 * size, 44 * size, 34 * size, 12 * size)
    .fill(crossed ? 0xffffff : swatch.yellow.fill)
    .stroke({ width: 4, color: ink })
    .moveTo(-12 * size, -10 * size)
    .lineTo(-6 * size, -22 * size)
    .lineTo(6 * size, -22 * size)
    .lineTo(12 * size, -10 * size)
    .stroke({ width: 4, color: ink, join: 'round' });
  if (crossed)
    g.moveTo(-28 * size, -26 * size)
      .lineTo(28 * size, 30 * size)
      .stroke({ width: 6, color: swatch.red.line, cap: 'round' });
  else g.circle(0, 7 * size, 6 * size).fill(swatch.yellow.line);
  return g;
}

interface Tag {
  price: number;
  node: Container;
  art: Container;
  ring: Graphics;
  stamp: Container;
}

interface Control {
  node: Container;
  glow: Graphics;
  words: ReturnType<typeof label>;
}

function control(w: number, h: number, icon: Container | null, text: string): Control {
  const node = new Container();
  const glow = new Graphics()
    .roundRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 28)
    .fill({ color: swatch.yellow.fill, alpha: 0.85 });
  glow.visible = false;
  glow.eventMode = 'none';
  node.addChild(glow, tile(w - 6, h - 6, 'white'));
  const words = label(text, icon ? 24 : 28, ink);
  if (icon) {
    icon.position.set(-w / 2 + 44, 0);
    words.x = 30;
    node.addChild(icon);
  }
  node.addChild(words);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
  return { node, glow, words };
}

/**
 * Market Stall level 18, *The shelf you cannot pay* (G2): a self-contained round with its own layout, built by
 * `marketStall.create` for that level. The rules live in shelf-logic.ts.
 */
export class ShelfRound implements Game {
  readonly state = new ShelfState();
  readonly tags: Tag[] = [];
  readonly can: Control;
  readonly cannot: Control;
  readonly show: Control;
  readonly next: Control;
  readonly coins: Container[] = [];
  readonly evidence = new Container();
  private readonly evidenceBody = new Container();
  private readonly activePrice = label('', 30, ink);
  private readonly backdrop: Backdrop;
  private readonly awning = new Graphics();
  private readonly keeper: Critter;
  busy = true;
  finished = false;

  constructor(
    private readonly ctx: GameContext,
    private readonly art: ShelfArt,
  ) {
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.55,
        clouds: 2,
        sun: true,
        seed: 29,
      },
      ctx.view,
    );
    this.keeper = new Critter(CRITTERS.pig);
    this.keeper.scale.set(0.4);
    ctx.track(this.keeper);
    ctx.stage.addChild(this.backdrop, this.awning, this.keeper);

    for (const value of SHELF_COINS) {
      const coin = art.coinArt(value);
      coin.hitArea = new Rectangle(-50, -50, 100, 100);
      onTap(coin, () => void ctx.say('shelf.coin', { n: value }), { cooldown: 400 });
      this.coins.push(coin);
      ctx.stage.addChild(coin);
    }

    const panel = new Graphics()
      .roundRect(-EVIDENCE.w / 2, -EVIDENCE.h / 2 + 6, EVIDENCE.w, EVIDENCE.h, 22)
      .fill(wood.line)
      .roundRect(-EVIDENCE.w / 2, -EVIDENCE.h / 2, EVIDENCE.w, EVIDENCE.h, 22)
      .fill(0xfff6e3)
      .stroke({ width: 5, color: wood.line });
    this.activePrice.position.set(-EVIDENCE.w / 2 + 70, -EVIDENCE.h / 2 + 30);
    this.evidence.addChild(panel, this.activePrice, this.evidenceBody);
    this.evidence.eventMode = 'none';
    ctx.stage.addChild(this.evidence);

    for (let i = 0; i < 5; i++) {
      const node = new Container();
      const ring = new Graphics()
        .roundRect(-SHELF_TAG / 2 - 8, -SHELF_TAG / 2 - 8, SHELF_TAG + 16, SHELF_TAG + 16, 22)
        .stroke({ width: 7, color: swatch.yellow.line });
      ring.eventMode = 'none';
      const stamp = new Container();
      stamp.position.set(SHELF_TAG / 2 - 14, SHELF_TAG / 2 - 14);
      stamp.eventMode = 'none';
      const slot = new Container();
      node.addChild(ring, slot, stamp);
      node.hitArea = new Rectangle(-SHELF_TAG / 2, -SHELF_TAG / 2, SHELF_TAG, SHELF_TAG);
      const tag: Tag = { price: 0, node, art: slot, ring, stamp };
      onTap(node, () => void this.chooseTag(tag), { cooldown: 250 });
      this.tags.push(tag);
      ctx.stage.addChild(node);
    }

    this.can = control(ANSWER.w, ANSWER.h, purseMark(false, 0.9), 'Can pay');
    this.cannot = control(ANSWER.w, ANSWER.h, purseMark(true, 0.9), "Can't pay");
    this.show = control(SHOW_ME, SHOW_ME, null, 'Show\nme');
    this.next = control(ANSWER.w, ANSWER.h, null, 'Next shelf');
    onTap(this.can.node, () => void this.judge('can'), { cooldown: 300 });
    onTap(this.cannot.node, () => void this.judge('cannot'), { cooldown: 300 });
    onTap(this.show.node, () => void this.showMe(), { cooldown: 300 });
    onTap(this.next.node, () => void this.nextShelf(), { cooldown: 400 });
    ctx.stage.addChild(this.can.node, this.cannot.node, this.show.node, this.next.node);
    // The how-to card's demonstration starts at 3 (paid by one three) and then 4 (the jump from 3 to 6).
    if (ctx.demo) for (const p of [1, 2]) this.state.checked.add(p);
    this.state.selected = this.state.firstOpen() ?? this.state.selected;
    this.fillTray();
  }

  start() {
    void (async () => {
      await this.ctx.instruct('shelf.ask');
      this.busy = false;
      this.refresh();
    })();
  }

  resize(v: View) {
    this.backdrop.resize(v);
    const l = shelfLayout(v);
    const aw = l.awning.w;
    const a = this.awning.clear();
    const stripes = 8;
    for (let i = 0; i < stripes; i++)
      a.rect(l.awning.x - aw / 2 + (i * aw) / stripes, l.awning.y - 40, aw / stripes, 56).fill(
        i % 2 ? 0xffffff : swatch.red.fill,
      );
    a.rect(l.awning.x - aw / 2, l.awning.y - 40, aw, 56).stroke({ width: 4, color: swatch.red.line });
    for (let i = 0; i < stripes; i++)
      a.circle(l.awning.x - aw / 2 + ((i + 0.5) * aw) / stripes, l.awning.y + 16, aw / stripes / 2).fill(
        i % 2 ? 0xffffff : swatch.red.fill,
      );
    this.keeper.position.set(l.keeper.x, l.keeper.y);
    this.coins.forEach((c, i) => c.position.set(l.coins[i].x, l.coins[i].y));
    this.tags.forEach((t, i) => t.node.position.set(l.tags[i].x, l.tags[i].y));
    this.evidence.position.set(l.evidence.x, l.evidence.y);
    this.can.node.position.set(l.can.x, l.can.y);
    this.cannot.node.position.set(l.cannot.x, l.cannot.y);
    this.show.node.position.set(l.show.x, l.show.y);
    this.next.node.position.set(l.next.x, l.next.y);
  }

  update() {}

  destroy() {
    this.busy = true;
    this.finished = true;
  }

  /** The tag showing a price on the current tray. */
  tagFor(price: number) {
    return this.tags.find((t) => t.price === price);
  }

  /** Guided first play and the ghost finger: the first open tag, then its right answer, then Next shelf or Finish. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const s = this.state;
    if (s.trayDone) return { tap: { on: this.next.node } };
    const open = s.firstOpen();
    if (open !== null && s.selected !== open) {
      const tag = this.tagFor(open);
      return tag ? { tap: { on: tag.node } } : null;
    }
    return { tap: { on: rightJudgement(s.selected) === 'can' ? this.can.node : this.cannot.node } };
  }

  private fillTray() {
    this.state.prices.forEach((price, i) => {
      const tag = this.tags[i];
      tag.price = price;
      tag.art.removeChildren().forEach((c) => c.destroy({ children: true }));
      const art = this.art.tagArt(price);
      art.scale.set(0.85);
      tag.art.addChild(art);
    });
    this.next.words.text = this.state.lastTray ? 'Finish' : 'Next shelf';
    this.clearEvidence();
    this.refresh();
  }

  /** Rings, stamps, glows and which controls take a tap, from the state. */
  private refresh() {
    const s = this.state;
    for (const t of this.tags) {
      t.ring.visible = t.price === s.selected;
      t.stamp.removeChildren().forEach((c) => c.destroy({ children: true }));
      if (s.checked.has(t.price)) {
        const disc = new Graphics().circle(0, 0, 24).fill(0xffffff).stroke({ width: 3, color: ink });
        t.stamp.addChild(disc, purseMark(!canPay(t.price), 0.55));
      }
    }
    const answering = s.canAnswer && !s.trayDone;
    for (const c of [this.can, this.cannot, this.show]) c.node.alpha = answering ? 1 : 0.4;
    const glowOn = answering && s.revealed.has(s.selected);
    this.can.glow.visible = glowOn && rightJudgement(s.selected) === 'can';
    this.cannot.glow.visible = glowOn && rightJudgement(s.selected) === 'cannot';
    this.next.node.visible = s.trayDone;
  }

  private clearEvidence() {
    this.activePrice.text = '';
    this.evidenceBody.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  /** A coin, or the empty mat at 0, with the running total under it. */
  private slot(row: Container, x: number, item: number | 'mat' | 'outline', total: number) {
    const c = new Container();
    c.x = x;
    if (item === 'mat')
      c.addChild(new Graphics().roundRect(-34, -30, 68, 60, 12).stroke({ width: 4, color: wood.line }));
    else if (item === 'outline')
      c.addChild(new Graphics().circle(0, 0, 32).stroke({ width: 4, color: wood.line, alpha: 0.7 }));
    else {
      const coin = this.art.coinArt(item);
      coin.scale.set(0.8);
      c.addChild(coin);
    }
    const n = label(String(total), item === 'outline' ? 30 : 26, item === 'outline' ? wood.line : ink);
    n.y = item === 'outline' ? 0 : 46;
    c.addChild(n);
    row.addChild(c);
  }

  /** The price marker in a row: the tag's number on a small card, with a dashed line down to the row. */
  private marker(row: Container, x: number, price: number) {
    const c = new Container();
    c.x = x;
    c.addChild(
      new Graphics()
        .roundRect(-30, -24, 60, 48, 10)
        .fill(0xffffff)
        .stroke({ width: 4, color: swatch.red.line }),
      label(String(price), 28, swatch.red.line),
    );
    row.addChild(c);
  }

  /** Lay out a row of slots centered in the panel. */
  private row(y: number, slots: ((row: Container, x: number) => void)[]) {
    const row = new Container();
    row.y = y;
    const x0 = (-(slots.length - 1) * SLOT) / 2;
    slots.forEach((draw, i) => draw(row, x0 + i * SLOT));
    this.evidenceBody.addChild(row);
  }

  /** One exact payment, coin by coin with its running count, and the tag at the end. */
  private drawPayment(coins: number[], price: number, y = 20) {
    const totals = runningTotals(coins);
    this.activePrice.text = String(price);
    this.row(y, [
      ...coins.map((c, i) => (row: Container, x: number) => this.slot(row, x, c, totals[i])),
      (row: Container, x: number) => this.marker(row, x, price),
    ]);
  }

  /** The proof of a gap: a row for every feasible number of fives, past the tag in outline. */
  private drawGap(price: number) {
    const rows = gapRows(price);
    this.activePrice.text = String(price);
    const top = rows.length === 1 ? 20 : -40;
    rows.forEach((r, k) => {
      const items: (number | 'mat')[] = r.fives === 0 ? ['mat', ...r.coins] : r.coins;
      const totals = r.fives === 0 ? r.totals : r.totals.slice(1);
      this.row(top + k * ROW_H, [
        ...items.map((it, i) => (row: Container, x: number) => this.slot(row, x, it, totals[i])),
        (row: Container, x: number) => this.marker(row, x, price),
        (row: Container, x: number) => this.slot(row, x, 'outline', r.overshoot),
      ]);
    });
  }

  /** The full evidence for a price: its payment or its gap rows. */
  private drawEvidence(price: number) {
    this.clearEvidence();
    if (canPay(price)) this.drawPayment(payExample(price), price);
    else this.drawGap(price);
  }

  private async chooseTag(tag: Tag) {
    if (this.busy || this.finished) return;
    this.busy = true;
    const s = this.state;
    s.choose(tag.price);
    this.refresh();
    sfx.pop();
    if (s.checked.has(tag.price) || s.revealed.has(tag.price)) {
      this.drawEvidence(tag.price);
      await this.sayEvidence(tag.price, false);
    } else {
      this.clearEvidence();
      this.activePrice.text = String(tag.price);
      await this.ctx.say('shelf.price', { n: tag.price });
    }
    this.busy = false;
  }

  private sayEvidence(price: number, shown: boolean) {
    if (canPay(price)) {
      const counts = countWords(payExample(price));
      return this.ctx.say(shown ? 'shelf.show.can' : 'shelf.can', { counts, n: price });
    }
    return shown
      ? this.ctx.say('shelf.show.cannot', { why: gapWords(price) })
      : this.ctx.say('shelf.cannot', { n: price, why: gapWords(price) });
  }

  private async judge(j: Judgement) {
    if (this.busy || this.finished) return;
    const s = this.state;
    if (s.trayDone) return;
    if (!s.canAnswer) {
      const open = s.firstOpen();
      if (open !== null) void this.ctx.say('shelf.choose', { n: open });
      return;
    }
    this.busy = true;
    const price = s.selected;
    const result = s.answer(j);
    if (result === 'right') {
      sfx.bell(7, 0.3);
      this.refresh();
      this.drawEvidence(price);
      await this.sayEvidence(price, false);
      await this.afterAnswer();
    } else {
      sfx.boing();
      if (result === 'reveal') {
        this.drawEvidence(price);
        this.refresh();
        await this.sayEvidence(price, true);
      } else {
        const near = nearbyAttempt(price);
        this.clearEvidence();
        this.drawPayment(near.coins, price);
        this.refresh();
        await (canPay(price)
          ? this.ctx.say('shelf.wrong.can', { coins: coinWords(near.coins), n: price })
          : this.ctx.say('shelf.wrong.cannot', { near: near.total, n: price }));
      }
    }
    this.busy = false;
  }

  /** After a right answer: ring the next open tag, or recap at the end of the last tray. */
  private async afterAnswer() {
    const s = this.state;
    const open = s.firstOpen();
    if (open !== null) {
      s.choose(open);
      this.refresh();
      return;
    }
    this.refresh();
    if (s.lastTray) {
      const gaps = `${GAPS.slice(0, -1).join(', ')} and ${GAPS[GAPS.length - 1]}`;
      await this.ctx.say('shelf.recap', { gaps, from: GAPS[GAPS.length - 1] + 1 });
    }
  }

  private async showMe() {
    if (this.busy || this.finished) return;
    const s = this.state;
    if (!s.canAnswer || s.trayDone) return;
    this.busy = true;
    s.reveal();
    this.drawEvidence(s.selected);
    this.refresh();
    await this.sayEvidence(s.selected, true);
    this.busy = false;
  }

  private async nextShelf() {
    if (this.busy || this.finished) return;
    const s = this.state;
    if (!s.trayDone) return;
    if (s.allDone) {
      this.finished = true;
      this.busy = true;
      sfx.tada();
      await this.ctx.say('shelf.done', { name: this.ctx.childName });
      await this.ctx.tw.wait(0.4);
      this.ctx.finish({ misses: s.misses, hints: s.hints });
      return;
    }
    this.busy = true;
    s.nextTray();
    this.fillTray();
    sfx.pop();
    const [a, b] = [s.prices[0], s.prices[s.prices.length - 1]];
    await this.ctx.say('shelf.tray', { a, b });
    this.busy = false;
  }
}

/** Kept for the layout test: the tags' spacing matches the definition's 592-unit row. */
export const SHELF_ROW_W = SHELF_TAG + 4 * SHELF_TAG_STEP;
