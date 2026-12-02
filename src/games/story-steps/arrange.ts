import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { arrangeScene, arrangeSymbol, slotDots, swapSymbol } from './arrange-art';
import { arrangeLayout } from './layout';
import { theaterSymbol } from './theater-art';
import {
  arrangeLines,
  arrangeRound,
  canFinishArrange,
  EMPTY_SLOTS,
  nextArrangeAction,
  orderOf,
  place,
  swap,
  unplace,
  watchOrder,
  type ArrangeAction,
  type ArrangeCard,
  type ArrangeOrder,
  type ArrangePairId,
  type ArrangeRound,
  type ArrangeSlots,
} from './theater-logic';

const NAMES = { bunny: 'Bunny', bear: 'Bear' } as const;
const CARD_TEXT: Record<ArrangePairId, Record<ArrangeCard, string>> = {
  rain: { event: 'Rain', action: 'Umbrella' },
  wind: { event: 'Wind', action: 'Shut the lid' },
  sun: { event: 'Hot sun', action: 'Sun hat' },
};

/** Story Theater level 17, Which comes first?: tap one event and one action into numbered slots, watch both orders. */
export class ArrangeGame implements Game {
  readonly round: ArrangeRound;
  slots: ArrangeSlots = EMPTY_SLOTS;
  watched: ArrangeOrder[] = [];
  /** The orders in the order she first saw them, for the thumbnails. */
  private readonly seen: ArrangeOrder[] = [];
  readonly cards: { card: ArrangeCard; node: Container }[] = [];
  readonly slotNodes: Container[] = [];
  readonly showButton = new Container();
  readonly swapButton = new Container();
  readonly helpButton = new Container();
  readonly finishButton = new Container();
  private readonly background = new Graphics();
  private readonly stage = new Container();
  private readonly comparison = new Container();
  private readonly badges = new Container();
  private readonly helpGlow = new Graphics();
  private readonly title = label('Which comes first?', 30, ink);
  private readonly caption = label('', 23, ink);
  private L = arrangeLayout({ w: 1, h: 1 } as View);
  private helped: Container | null = null;
  private shown: ArrangeOrder | null = null;
  private cue = 0;
  private clock = 0;
  private alive = true;
  playing = false;
  finished = false;
  hints = 0;

  constructor(private readonly ctx: GameContext) {
    this.round = arrangeRound(ctx.rng);
    ([1, 2] as const).forEach((n, i) => {
      const node = new Container();
      node.addChild(tile(160, 160, 'teal'), slotDots(n));
      node.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(node, () => this.tapSlot(i as 0 | 1));
      this.slotNodes.push(node);
      const badge = new Graphics().circle(0, 0, 24).fill(cream).stroke({ width: 3, color: swatch.teal.line });
      const dots = slotDots(n);
      dots.scale.set(0.6);
      const b = new Container();
      b.addChild(badge, dots);
      this.badges.addChild(b);
    });
    for (const card of this.round.tray) {
      const node = new Container();
      node.hitArea = new Rectangle(-75, -75, 150, 150);
      const art = arrangeSymbol(this.round.pair, card);
      art.scale.set(1.05);
      art.y = -14;
      const text = label(CARD_TEXT[this.round.pair][card], 18, ink);
      text.y = 50;
      node.addChild(tile(150, 150, card === 'event' ? 'blue' : 'yellow'), art, text);
      onTap(node, () => this.tapCard(card));
      this.cards.push({ card, node });
    }
    for (const [node, art, text, action] of [
      [this.showButton, theaterSymbol('show'), 'Watch', () => void this.watch()],
      [this.swapButton, swapSymbol(), 'Swap', () => this.swapCards()],
      [this.helpButton, theaterSymbol('help'), 'Help', () => this.askForHint()],
      [this.finishButton, theaterSymbol('finish'), 'Take a bow', () => this.finish()],
    ] as const) {
      art.scale.set(0.7);
      art.y = -12;
      const textNode = label(text, 19, ink);
      textNode.y = 34;
      node.addChild(tile(148, 106, node === this.finishButton ? 'teal' : 'yellow'), art, textNode);
      node.hitArea = new Rectangle(-74, -53, 148, 106);
      onTap(node, action);
    }
    for (const node of [
      this.background,
      this.helpGlow,
      this.title,
      this.caption,
      this.stage,
      this.comparison,
      this.badges,
    ])
      node.eventMode = 'none';
    ctx.stage.addChild(
      this.background,
      this.title,
      this.stage,
      this.caption,
      this.comparison,
      ...this.slotNodes,
      ...this.cards.map((c) => c.node),
      this.badges,
      this.showButton,
      this.swapButton,
      this.helpButton,
      this.finishButton,
      this.helpGlow,
    );
    this.resize(ctx.view);
  }
  start() {
    void this.ctx.instruct('theater.arrange.start', this.vars());
  }
  private vars() {
    return { cast: NAMES[this.round.cast] };
  }
  private cardNode(card: ArrangeCard) {
    return this.cards.find((c) => c.card === card)!.node;
  }
  private get busy() {
    return !this.alive || this.playing || this.finished;
  }
  tapCard(card: ArrangeCard) {
    if (this.busy) return;
    const at = this.slots.indexOf(card);
    this.slots = at >= 0 ? unplace(this.slots, at as 0 | 1) : place(this.slots, card);
    this.shown = null;
    this.helped = null;
    sfx.tick();
    this.draw();
    if (at < 0) {
      const [event, action] = arrangeLines(this.round.pair);
      void this.ctx.say(card === 'event' ? event : action, this.vars());
    }
  }
  private tapSlot(i: 0 | 1) {
    if (this.busy) return;
    const card = this.slots[i];
    if (card) this.tapCard(card);
    else void this.ctx.say(i === 0 ? 'theater.arrange.first' : 'theater.arrange.next');
  }
  swapCards() {
    if (this.busy) return;
    if (!orderOf(this.slots)) {
      void this.ctx.say('theater.arrange.fill');
      return;
    }
    this.slots = swap(this.slots);
    this.shown = null;
    this.helped = null;
    sfx.tick();
    this.draw();
    void this.ctx.say('theater.arrange.swap');
  }
  async watch() {
    if (this.busy) return;
    const order = orderOf(this.slots);
    if (!order) {
      void this.ctx.say('theater.arrange.fill');
      return;
    }
    const [event, action, actionFirst, eventFirst, compare] = arrangeLines(this.round.pair);
    const first = order === 'action-first';
    const script: LineId[] = [
      'theater.arrange.setoff',
      first ? action : event,
      first ? event : action,
      first ? actionFirst : eventFirst,
    ];
    this.playing = true;
    this.helped = null;
    this.shown = order;
    sfx.tick();
    for (let i = 0; i < script.length; i++) {
      if (!this.alive) return;
      this.cue = i;
      this.draw();
      await this.ctx.say(script[i], this.vars());
      if (!this.alive) return;
      await this.ctx.tw.wait(0.4);
    }
    if (!this.alive) return;
    const before = this.watched.length;
    this.watched = watchOrder(this.watched, order);
    if (!this.seen.includes(order)) this.seen.push(order);
    this.playing = false;
    this.draw();
    if (this.watched.length === 2 && before < 2) await this.ctx.say(compare, this.vars());
    if (!this.alive || this.finished) return;
    void this.ctx.instruct(this.watched.length === 2 ? 'theater.arrange.bow' : 'theater.arrange.tryswap');
  }
  askForHint() {
    if (this.busy) return;
    this.hints++;
    const action = nextArrangeAction(this.slots, this.watched);
    this.helped = this.targetFor(action);
    this.drawGlow();
    void this.ctx.say(`theater.arrange.help.${action.kind === 'finish' ? 'bow' : action.kind}` as const);
  }
  private finish() {
    if (this.busy) return;
    if (!canFinishArrange(this.slots, this.watched)) {
      void this.ctx.say('theater.arrange.bowfirst');
      return;
    }
    this.finished = true;
    this.drawGlow();
    sfx.bell(8, 0.3);
    void this.ctx.say('theater.arrange.done').then(() => {
      if (this.alive) this.ctx.finish({ misses: 0, hints: this.hints });
    });
  }
  private targetFor(action: ArrangeAction): Container {
    return action.kind === 'place'
      ? this.cardNode(action.card)
      : action.kind === 'watch'
        ? this.showButton
        : action.kind === 'swap'
          ? this.swapButton
          : this.finishButton;
  }
  private drawStage() {
    this.stage.removeChildren().forEach((c) => c.destroy({ children: true }));
    const order = this.shown ?? orderOf(this.slots) ?? 'event-first';
    const cue = this.playing ? this.cue : this.shown ? 3 : 0;
    this.stage.addChild(arrangeScene({ ...this.round, order, cue }));
    const names = CARD_TEXT[this.round.pair];
    this.caption.text = this.playing
      ? ['Once upon a picnic…', 'First…', 'Next…', 'And so…'][this.cue]
      : canFinishArrange(this.slots, this.watched)
        ? 'Two orders, two stories! Take a bow.'
        : !orderOf(this.slots)
          ? 'Tap both pictures into the numbered spaces.'
          : this.watched.includes(orderOf(this.slots)!)
            ? 'Swap them and watch the other order.'
            : `${names[this.slots[0]!]} first: tap Watch.`;
    this.comparison.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.seen.forEach((o, i) => {
      const art = arrangeScene({ ...this.round, order: o, cue: 3 });
      art.scale.set(0.24);
      art.position.set(this.L.compare[i].x, this.L.compare[i].y);
      const text = label(`${names[o === 'action-first' ? 'action' : 'event']} first`, 17, ink);
      text.position.set(art.x, art.y + 44);
      this.comparison.addChild(art, text);
    });
  }
  private draw() {
    this.drawStage();
    const L = this.L;
    this.cards.forEach(({ card, node }, i) => {
      const at = this.slots.indexOf(card);
      const p = at >= 0 ? L.slots[at] : L.tray[i];
      node.position.set(p.x, p.y);
    });
    this.showButton.alpha = orderOf(this.slots) && !this.playing ? 1 : 0.55;
    this.swapButton.alpha = orderOf(this.slots) && !this.playing ? 1 : 0.55;
    this.finishButton.alpha = canFinishArrange(this.slots, this.watched) && !this.playing ? 1 : 0.55;
    this.drawGlow();
  }
  private drawGlow() {
    this.helpGlow.clear();
    if (this.finished || !this.helped) return;
    const node = this.helped,
      h = node.hitArea as Rectangle;
    this.helpGlow
      .roundRect(node.x + h.x - 5, node.y + h.y - 5, h.width + 10, h.height + 10, 20)
      .stroke({ width: 6, color: swatch.yellow.line });
  }
  resize(v: View) {
    const L = (this.L = arrangeLayout(v));
    this.background.clear().rect(0, 0, v.w, v.h).fill(swatch.purple.light);
    // Where the cards wait, so a sent-back card has an empty place to land.
    for (const p of L.tray)
      this.background
        .roundRect(p.x - 78, p.y - 78, 156, 156, 22)
        .fill({ color: cream, alpha: 0.55 })
        .stroke({ width: 3, color: swatch.purple.line, alpha: 0.4 });
    this.title.position.set(L.title.x, L.title.y);
    this.stage.position.set(L.stage.x, L.stage.y);
    this.stage.scale.set(L.stageScale);
    this.caption.position.set(L.caption.x, L.caption.y);
    this.slotNodes.forEach((n, i) => n.position.set(L.slots[i].x, L.slots[i].y));
    this.badges.children.forEach((b, i) => b.position.set(L.slots[i].x - 62, L.slots[i].y - 62));
    [this.showButton, this.swapButton, this.helpButton, this.finishButton].forEach((node, i) =>
      node.position.set(L.buttons[i].x, L.buttons[i].y),
    );
    this.draw();
  }
  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    return { tap: { on: this.targetFor(nextArrangeAction(this.slots, this.watched)) }, pause: 0.45 };
  }
  update(dt: number) {
    this.clock += dt;
    this.helpGlow.alpha = 0.75 + 0.25 * Math.sin(this.clock * 3);
  }
  destroy() {
    this.alive = false;
  }
}
