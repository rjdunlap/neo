import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { HINT_AFTER, hinted, newTally } from '../../progress/coach';
import { RoundButton } from '../../ui/buttons';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  againIcon,
  animalCard,
  ballArt,
  cardArt,
  eyeIcon,
  glowRing,
  leafArt,
  notYetIcon,
  plainPet,
  readyIcon,
  seatIcon,
  selRing,
  swapIcon,
  tickIcon,
} from './art';
import { boardLayout } from './layout';
import {
  ACTION_PHRASE,
  DOES,
  DOING,
  FAMILY_LEVEL,
  MOTION_OF,
  NO_TARGET,
  PHRASE,
  boardDeal,
  botCard,
  dealHand,
  dealRound,
  guess,
  hintCards,
  petOrder,
  showMe,
  startState,
  wrongKind,
  type ActionId,
  type Deal,
  type MotionId,
  type State,
} from './logic';
import { ACTION_SECONDS, MOTION_SECONDS, actionPose, pose } from './motion';

/**
 * Animal Charades level 4, Family charades (docs/definitions/animal-charades-family.md): a board of all eighteen
 * animal-and-action cards, 6 across and 3 down, and a private hand of three. With *Two of us* the actor peeks at the hand,
 * picks a card and acts it; the others find it on the board. Alone, the pet acts a seeded card of the eighteen; *Swap*
 * then lets the grown-up pick from the hand and act it for the pet, which guesses the three hand cards. Levels 1–3 stay
 * in `game.ts`; the performance loop below is the same as theirs.
 */
const CARD = 200;
type Screen = 'seat' | 'guess' | 'reveal' | 'show' | 'petguess' | 'end';

interface CardNode {
  root: Container;
  body: Container;
  sel: Graphics;
  glow: Graphics;
}
interface Perf {
  motion: MotionId;
  action?: ActionId;
  node: Container;
  t: number;
  note: number;
}

export class BoardRound implements Game {
  private readonly root = new Container();
  /** The pet's seeded card when one person plays; the family round has no target until the actor picks. */
  private readonly soloDeal: Deal;
  private deal: Deal = boardDeal();
  private state: State;
  readonly level = FAMILY_LEVEL;
  private readonly t = newTally();
  /** The actor's private hand: three board cards. */
  readonly hand: number[];
  private readonly seed: number;
  private readonly cards: CardNode[] = [];
  private readonly handNodes: CardNode[] = [];
  private readonly handRoot = new Container();
  private readonly handPanel = new Graphics();
  private readonly handBadge = new Container();
  private readonly stage = new Container();
  private readonly actor = plainPet();
  private readonly guessArt = new Container();
  private readonly waitArt = new Container();
  private readonly leaf = leafArt();
  private readonly ball = ballArt();
  private readonly seatButtons: RoundButton[];
  private readonly againBtn: RoundButton;
  private readonly showBtn: RoundButton;
  private readonly peekBtn: RoundButton;
  private readonly thisBtn: RoundButton;
  private readonly finishBtn: RoundButton;
  private readonly swapBtn: RoundButton;
  private readonly readyBtn: RoundButton;
  private readonly yesBtn: RoundButton;
  private readonly notYetBtn: RoundButton;
  private screen: Screen = 'seat';
  private two = false;
  private busy = true;
  private swapped = false;
  private peekOpen = false;
  /** Which hand card (0–2) is lifted, before Peek closes (family) or Ready (Swap). */
  private handPick: number | null = null;
  private selCard: number | null = null;
  private glowed = false;
  private petIndex = 0;
  /** The board card the grown-up acts for the pet after Swap. */
  private acted = NO_TARGET;
  private perf: Perf | null = null;
  private ending: (() => void) | null = null;
  private layout: ReturnType<typeof boardLayout>;

  constructor(private readonly ctx: GameContext) {
    this.soloDeal = dealRound(ctx.rng, FAMILY_LEVEL);
    this.hand = dealHand(ctx.rng);
    this.seed = ctx.rng.int(0, 999);
    this.state = startState(this.deal);
    this.layout = boardLayout(ctx.view);
    const bg = new Graphics();
    bg.eventMode = 'none';
    this.root.addChild(bg);
    this.root.name = 'charades-bg';

    const ground = new Graphics().ellipse(0, 80, 130, 20).fill({ color: swatch.green.fill, alpha: 0.35 });
    ground.eventMode = 'none';
    this.actor.eventMode = 'none';
    this.guessArt.eventMode = 'none';
    for (const p of [this.leaf, this.ball]) {
      p.visible = false;
      p.eventMode = 'none';
    }
    this.stage.addChild(ground, this.leaf, this.actor, this.ball, this.guessArt);
    this.stage.name = 'stage';
    this.stage.visible = false;

    // While the actor acts in the family round, the stage shows the closed eye and nothing that moves.
    const eye = new Container();
    eye.addChild(new Graphics().circle(0, 0, 30).fill(swatch.blue.fill), eyeIcon(true));
    eye.scale.set(2.4);
    this.waitArt.addChild(eye);
    this.waitArt.eventMode = 'none';
    this.waitArt.visible = false;

    const board = boardDeal();
    board.animals.forEach((a, i) =>
      this.cards.push(this.cardNode(a, board.actions![i], `card-${i}`, () => this.tapCard(i))),
    );

    // The hand, in the Peek card: three cards with the closed-eye cue. No speech and no sound while it is open.
    this.handBadge.addChild(new Graphics().circle(0, 0, 30).fill(swatch.blue.fill), eyeIcon(true));
    this.handBadge.eventMode = 'none';
    this.handPanel.eventMode = 'none';
    this.handRoot.addChild(this.handPanel);
    this.hand.forEach((b, k) => {
      const n = this.cardNode(board.animals[b], board.actions![b], `hand-${k}`, () => this.tapHand(k));
      this.handNodes.push(n);
      this.handRoot.addChild(n.root);
    });
    this.handRoot.addChild(this.handBadge);
    this.handRoot.visible = false;
    this.handRoot.name = 'peek';

    this.seatButtons = [false, true].map((two) => {
      const b = new RoundButton(seatIcon(two), two ? swatch.orange : swatch.blue, 56, () =>
        this.seat(two),
      ).named(two ? 'Two of us' : 'Me and the pet');
      b.name = two ? 'seat-two' : 'seat-pet';
      b.scale.set(1.25);
      return b;
    });
    const mk = (icon: Container, sw: typeof swatch.blue, name: string, fn: () => void) =>
      new RoundButton(icon, sw, 56, fn).named(name);
    this.againBtn = mk(againIcon(), swatch.blue, 'Again', () => this.again());
    this.showBtn = mk(eyeIcon(), swatch.orange, 'Show me', () => this.showIt());
    this.peekBtn = mk(eyeIcon(), swatch.teal, 'Peek', () => this.peek());
    this.thisBtn = mk(tickIcon(), swatch.green, 'This one', () => this.thisOne());
    this.finishBtn = mk(tickIcon(), swatch.green, 'Finish', () => void this.finish());
    this.swapBtn = mk(swapIcon(), swatch.purple, 'Swap', () => void this.swap());
    this.readyBtn = mk(readyIcon(), swatch.green, 'Ready', () => void this.ready());
    this.yesBtn = mk(tickIcon(), swatch.green, 'Yes!', () => void this.yes());
    this.notYetBtn = mk(notYetIcon(), swatch.orange, 'Not yet', () => void this.notYet());
    const buttons = this.buttons();
    for (const b of buttons) b.visible = false;
    for (const c of this.cards) c.root.visible = false;
    this.root.addChild(
      this.stage,
      this.waitArt,
      ...this.cards.map((c) => c.root),
      this.handRoot,
      ...this.seatButtons,
      ...buttons,
    );
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  private buttons() {
    return [
      this.againBtn,
      this.showBtn,
      this.peekBtn,
      this.thisBtn,
      this.finishBtn,
      this.swapBtn,
      this.readyBtn,
      this.yesBtn,
      this.notYetBtn,
    ];
  }

  private cardNode(
    animal: Deal['animals'][number],
    action: ActionId,
    name: string,
    fn: () => void,
  ): CardNode {
    const root = new Container();
    root.name = name;
    const body = animalCard(animal, CARD, action);
    const sel = selRing(CARD);
    const glow = glowRing(CARD);
    for (const g of [sel, glow]) {
      g.visible = false;
      g.eventMode = 'none';
    }
    root.addChild(body, sel, glow);
    root.hitArea = new Rectangle(-CARD / 2, -CARD / 2, CARD, CARD);
    onTap(root, fn, { cooldown: 200 });
    return { root, body, sel, glow };
  }

  /** The slots for a board card's lines: `{a}`, `{does}`, `{doing}` and her name. */
  private slots(i: number) {
    const a = this.deal.animals[i];
    return { a, does: DOES[a], doing: DOING[this.deal.actions![i]], name: this.ctx.childName };
  }
  private get target() {
    return this.deal.target;
  }

  // ---- the round ------------------------------------------------------------------------------------------------

  start() {
    void this.ctx.instruct('animal-charades.start', { name: this.ctx.childName });
    this.setScreen('seat');
    this.busy = false;
  }

  private seat(two: boolean) {
    if (this.screen !== 'seat' || this.busy) return;
    this.two = two;
    sfx.bell(3, 0.25);
    this.deal = two ? boardDeal() : this.soloDeal;
    this.state = startState(this.deal);
    void this.beginGuess();
  }

  private async beginGuess() {
    this.busy = true;
    this.setScreen('guess');
    if (this.two) {
      void this.ctx.instruct('animal-charades.family-start');
      this.busy = false;
      this.refresh();
      return;
    }
    this.stage.visible = true;
    await this.performTarget();
    if (!this.ctx.alive) return;
    void this.ctx.instruct('animal-charades.ask-both', { name: this.ctx.childName });
    this.busy = false;
    this.refresh();
  }

  private performTarget() {
    const t = this.target;
    return this.perform(MOTION_OF[this.deal.animals[t]], this.actor, this.deal.actions![t]);
  }

  private perform(motion: MotionId, node: Container, action?: ActionId): Promise<void> {
    return new Promise((resolve) => {
      this.perf = { motion, action, node, t: 0, note: 0 };
      const base = { x: node.x, y: node.y };
      this.ending = () => {
        node.position.set(base.x, base.y);
        node.rotation = 0;
        node.scale.set(1);
        this.setProps(null);
        resolve();
      };
    });
  }

  private setProps(o: ReturnType<typeof actionPose> | null) {
    this.leaf.visible = o?.prop === 'leaf';
    this.ball.visible = o?.prop === 'ball';
    if (o) (o.prop === 'leaf' ? this.leaf : this.ball).position.set(o.px, o.py);
    const closed = !!o?.eyesClosed;
    const open = this.actor.getChildByLabel('eyes-open');
    const shut = this.actor.getChildByLabel('eyes-closed');
    if (open) open.visible = !closed;
    if (shut) shut.visible = closed;
  }

  update(dt: number) {
    const p = this.perf;
    if (!p) return;
    p.t += dt;
    const total = MOTION_SECONDS + (p.action ? ACTION_SECONDS : 0);
    const act =
      p.action && p.t >= MOTION_SECONDS
        ? actionPose(p.action, Math.min(p.t - MOTION_SECONDS, ACTION_SECONDS))
        : null;
    const o = act ?? pose(p.motion, Math.min(p.t, MOTION_SECONDS));
    p.node.position.set(o.x, o.y);
    p.node.rotation = o.rot;
    p.node.scale.set(o.sx, o.sy);
    if (p.node === this.actor && act) this.setProps(act);
    this.stage.y = this.layout.stageC.y + o.shake;
    const phrase = p.action
      ? [
          ...PHRASE[p.motion],
          ...ACTION_PHRASE[p.action].map(([t, step]): [number, number] => [t + MOTION_SECONDS, step]),
        ]
      : PHRASE[p.motion];
    while (p.note < phrase.length && p.t >= phrase[p.note][0]) {
      sfx.marimba(phrase[p.note][1], 0.4);
      p.note++;
    }
    if (p.t >= total) {
      this.perf = null;
      this.stage.y = this.layout.stageC.y;
      const end = this.ending;
      this.ending = null;
      end?.();
    }
  }

  private again() {
    if (this.screen !== 'guess' || this.busy || this.two || this.perf) return;
    this.busy = true;
    void this.performTarget().then(() => {
      if (this.ctx.alive) this.busy = false;
    });
  }

  // ---- the hand (Peek) ---------------------------------------------------------------------------------------------

  /** Family: Peek opens the hand; closing it on a lifted card makes that card the target. Shown again, the choice stays. */
  private peek() {
    if (this.screen !== 'guess' || this.busy || !this.two) return;
    if (!this.peekOpen) {
      this.peekOpen = true;
      this.selCard = null;
      this.refresh();
      return;
    }
    this.peekOpen = false;
    if (this.target === NO_TARGET && this.handPick !== null) {
      this.deal = boardDeal(this.hand[this.handPick]);
      this.state = startState(this.deal);
      void this.ctx.say('animal-charades.family-act');
    }
    this.refresh();
  }

  /** A hand card lifts and the other two fade; another tap moves the choice. Final only when Peek closes (or Ready). */
  private tapHand(k: number) {
    const choosing =
      (this.screen === 'guess' && this.two && this.peekOpen && this.target === NO_TARGET) ||
      (this.screen === 'show' && !this.busy);
    if (!choosing) return;
    this.handPick = k;
    sfx.bell(2 + k, 0.25);
    this.refresh();
  }

  // ---- guessing ----------------------------------------------------------------------------------------------------

  private tapCard(i: number) {
    if (this.busy || this.screen !== 'guess' || this.peekOpen || this.target === NO_TARGET) return;
    if (this.state.tried.includes(i)) return;
    if (this.two) {
      this.selCard = i;
      sfx.bell(2 + (i % 6), 0.25);
      this.refresh();
      return;
    }
    void this.pick(i);
  }

  private thisOne() {
    if (this.busy || this.screen !== 'guess' || this.selCard === null || this.peekOpen) return;
    const i = this.selCard;
    this.selCard = null;
    void this.pick(i);
  }

  private async pick(i: number) {
    const next = guess(this.state, i);
    if (next === this.state) return;
    this.state = next;
    if (next.phase === 'reveal') {
      await this.reveal();
      return;
    }
    this.busy = true;
    this.refresh();
    sfx.boing();
    await this.ctx.tw.to(this.cards[i].body, { alpha: 0.4 }, { duration: 0.2 });
    if (!this.ctx.alive) return;
    const kind = wrongKind(this.deal, i);
    const line =
      kind === 'doing'
        ? 'animal-charades.wrong-doing'
        : kind === 'who'
          ? 'animal-charades.wrong-who'
          : 'animal-charades.wrong-neither';
    const glowNow = this.state.misses >= HINT_AFTER && !this.glowed;
    if (glowNow) {
      this.glowColumn();
      await this.ctx.say(line, this.slots(i));
      if (!this.ctx.alive) return;
      void this.ctx.say('animal-charades.hint-column');
    } else void this.ctx.say(line, this.slots(i));
    this.refresh();
    if (!this.two) await this.performTarget();
    else await this.ctx.tw.wait(1);
    if (!this.ctx.alive) return;
    this.busy = false;
    this.refresh();
  }

  /** The hint: the target's animal column glows (three cards), counted once. */
  private glowColumn() {
    const col = hintCards(this.deal);
    this.cards.forEach((c, j) => (c.glow.visible = col.includes(j) && !this.state.tried.includes(j)));
    if (!this.glowed) {
      this.glowed = true;
      hinted(this.t);
    }
  }

  private showIt() {
    if (this.busy || this.screen !== 'guess' || this.peekOpen || this.target === NO_TARGET) return;
    hinted(this.t);
    this.state = showMe(this.state);
    void this.reveal();
  }

  /** The target slides to the stage's spot (the stage is hidden by then) and performs; then Finish (and Swap alone). */
  private async reveal() {
    this.busy = true;
    const l = this.layout;
    const card = this.cards[this.target];
    const from = { x: card.root.x, y: card.root.y };
    this.setScreen('reveal');
    card.root.position.set(from.x, from.y);
    this.stage.visible = false;
    this.cards.forEach((c, i) => {
      c.sel.visible = c.glow.visible = false;
      if (i !== this.target) void this.ctx.tw.to(c.body, { alpha: 0 }, { duration: 0.3 });
    });
    card.body.alpha = 1;
    this.root.setChildIndex(card.root, this.root.children.length - 1);
    sfx.bell(6, 0.3);
    await this.ctx.tw.to(card.root, { x: l.stageC.x, y: l.stageC.y }, { duration: 0.4, ease: ease.outQuad });
    if (!this.ctx.alive) return;
    void this.ctx.tw.to(card.root.scale, { x: l.reveal / CARD, y: l.reveal / CARD }, { duration: 0.4 });
    const line = this.state.shown ? 'animal-charades.show-me-both' : 'animal-charades.reveal-both';
    void this.ctx.say(line, this.slots(this.target));
    await this.perform(MOTION_OF[this.deal.animals[this.target]], card.body, this.deal.actions![this.target]);
    if (!this.ctx.alive) return;
    this.busy = false;
    this.refresh();
  }

  private async finish() {
    if (this.busy || this.screen !== 'reveal') return;
    this.busy = true;
    this.setScreen('end');
    await this.ctx.say('animal-charades.finish', { name: this.ctx.childName });
    if (this.ctx.alive) this.ctx.finish({ misses: this.state.misses, hints: this.t.hints });
  }

  // ---- alone: Swap, the grown-up acts for the pet ------------------------------------------------------------------

  private async swap() {
    if (this.busy || this.screen !== 'reveal' || this.swapped || this.two) return;
    this.busy = true;
    this.swapped = true;
    this.handPick = null;
    for (const c of this.cards) c.root.visible = false;
    this.setScreen('show');
    await this.ctx.say('animal-charades.swap-hand', { name: this.ctx.childName });
    if (!this.ctx.alive) return;
    this.busy = false;
    this.refresh();
  }

  private async ready() {
    if (this.busy || this.screen !== 'show' || this.handPick === null) return;
    this.acted = this.hand[this.handPick];
    const c = this.cards[this.acted];
    c.body.alpha = 1;
    c.body.position.set(0, 0);
    c.body.rotation = 0;
    c.body.scale.set(1);
    c.root.visible = true;
    this.petIndex = 0;
    this.setScreen('petguess');
    await this.petAsk();
  }

  /** The pet guesses the three hand cards in a fixed seeded order. Nothing in this turn is a miss. */
  private async petAsk() {
    this.busy = true;
    this.refresh();
    const i = this.hand[petOrder(this.seed, 3)[this.petIndex]];
    this.guessArt.removeChildren().forEach((c) => c.destroy());
    this.guessArt.addChild(cardArt(this.deal.animals[i], 220, this.deal.actions![i]));
    this.stage.visible = true;
    this.actor.visible = false;
    await this.ctx.say('animal-charades.pet-guess-both', this.slots(i));
    if (!this.ctx.alive) return;
    this.busy = false;
    this.refresh();
  }

  private async yes() {
    if (this.busy || this.screen !== 'petguess') return;
    this.busy = true;
    this.refresh();
    await this.ctx.say('animal-charades.pet-found', { name: this.ctx.childName });
    if (this.ctx.alive) await this.reveal2();
  }

  private async notYet() {
    if (this.busy || this.screen !== 'petguess') return;
    this.petIndex++;
    if (this.petIndex < this.hand.length) {
      await this.petAsk();
      return;
    }
    this.busy = true;
    this.refresh();
    await this.ctx.say('animal-charades.pet-reveal-both', this.slots(this.acted));
    if (this.ctx.alive) await this.reveal2();
  }

  private async reveal2() {
    this.busy = true;
    this.stage.visible = false;
    this.actor.visible = true;
    this.guessArt.removeChildren().forEach((c) => c.destroy());
    this.setScreen('reveal');
    const card = this.cards[this.acted];
    sfx.bell(6, 0.3);
    void this.ctx.tw.to(
      card.root.scale,
      { x: this.layout.reveal / CARD, y: this.layout.reveal / CARD },
      { duration: 0.4 },
    );
    void this.ctx.say('animal-charades.reveal-both', this.slots(this.acted));
    await this.perform(MOTION_OF[this.deal.animals[this.acted]], card.body, this.deal.actions![this.acted]);
    if (!this.ctx.alive) return;
    this.busy = false;
    this.refresh();
  }

  // ---- help ------------------------------------------------------------------------------------------------------

  /** The pause sheet's Help: the column glows, never the card itself, and the pet acts again when it is acting. */
  askForHint() {
    if (this.busy || this.screen !== 'guess' || this.peekOpen || this.target === NO_TARGET) return;
    this.glowColumn();
    void this.ctx.say('animal-charades.hint-column');
    if (!this.two) this.again();
  }

  // ---- screen ----------------------------------------------------------------------------------------------------

  private setScreen(s: Screen) {
    this.screen = s;
    for (const b of this.seatButtons) b.visible = s === 'seat';
    this.refresh();
  }

  private refresh() {
    const s = this.screen;
    const l = this.layout;
    const slot = (b: RoundButton, i: number, on: boolean) => {
      b.visible = on;
      b.position.set(l.buttons[i].x, l.buttons[i].y);
    };
    const guessing = s === 'guess';
    const chosen = this.target !== NO_TARGET;
    const idle = !this.busy;
    slot(this.showBtn, this.two ? 2 : 0, guessing && chosen && !this.peekOpen);
    slot(this.againBtn, 1, guessing && !this.two);
    slot(this.peekBtn, 1, guessing && this.two);
    slot(this.thisBtn, 0, guessing && this.two && this.selCard !== null && !this.peekOpen);
    slot(this.finishBtn, 0, s === 'reveal' && idle);
    slot(this.swapBtn, 1, s === 'reveal' && idle && !this.swapped && !this.two);
    slot(this.readyBtn, 0, s === 'show' && idle && this.handPick !== null);
    slot(this.yesBtn, 0, s === 'petguess' && idle);
    slot(this.notYetBtn, 1, s === 'petguess' && idle);

    const handOpen = (guessing && this.two && this.peekOpen) || s === 'show';
    this.handRoot.visible = handOpen;
    this.handNodes.forEach((n, k) => {
      const picked = this.handPick === k;
      n.sel.visible = picked;
      n.body.alpha = this.handPick === null || picked ? 1 : 0.4;
      n.root.scale.set((l.hand / CARD) * (picked ? 1.08 : 1));
    });
    this.waitArt.visible = guessing && this.two && chosen && !this.peekOpen;
    if (guessing) {
      const col = this.glowed ? hintCards(this.deal) : [];
      this.cards.forEach((c, j) => {
        c.root.visible = !this.peekOpen;
        c.sel.visible = j === this.selCard;
        c.glow.visible = col.includes(j) && !this.state.tried.includes(j);
      });
    }
    this.place();
  }

  private place() {
    const l = this.layout;
    this.stage.position.set(l.stageC.x, l.stageC.y);
    this.stage.scale.set(l.stage / 240);
    this.waitArt.position.set(l.stageC.x, l.stageC.y);
    this.waitArt.scale.set(Math.min(1, l.stage / 240));
    this.seatButtons.forEach((b, i) => b.position.set(l.seats[i].x, l.seats[i].y));
    // The hand panel, centred, behind three cards in a row.
    const hw = 3 * l.hand + 2 * 14 + 40;
    const hh = l.hand + 40;
    this.handRoot.position.set(l.hands[1].x, l.hands[1].y);
    this.handPanel
      .clear()
      .roundRect(-hw / 2, -hh / 2, hw, hh, 30)
      .fill(0xffffff)
      .stroke({ width: 6, color: swatch.blue.line });
    this.handNodes.forEach((n, k) => n.root.position.set(l.hands[k].x - l.hands[1].x, 0));
    this.handBadge.position.set(hw / 2 - 10, -hh / 2 + 10);
    this.handBadge.scale.set(0.8);
    const focus = forward(this.screen) ? (this.swapped ? this.acted : this.target) : NO_TARGET;
    this.cards.forEach((c, i) => {
      if (i === focus) {
        if (this.screen === 'petguess') {
          c.root.position.set(l.boardC.x, l.boardC.y);
          c.root.scale.set(l.card / CARD);
        } else c.root.position.set(l.stageC.x, l.stageC.y);
        return;
      }
      c.root.position.set(l.cards[i].x, l.cards[i].y);
      c.root.scale.set(l.card / CARD);
    });
  }

  resize(v: View) {
    this.layout = boardLayout(v);
    const bg = this.root.getChildAt(0) as Graphics;
    bg.clear().rect(0, 0, v.w, v.h).fill(swatch.green.light);
    this.refresh();
  }

  /** Guided first play: the hand points at the right card while the pet acts alone. */
  showMove(): TouchIntent | null {
    if (this.screen === 'guess' && !this.two && !this.busy && this.ctx.alive && !this.perf)
      return { tap: { on: this.cards[this.target].root } };
    return this.autotouch();
  }

  /** The ghost finger: Me and the pet, a wrong card in the target's column, the right card, Finish. */
  autotouch(): TouchIntent | null {
    if (this.busy || !this.ctx.alive || this.perf) return null;
    switch (this.screen) {
      case 'seat':
        return { tap: { on: this.seatButtons[0] } };
      case 'guess':
        if (this.two) return null;
        return { tap: { on: this.cards[botCard(this.deal, this.state.tried)].root } };
      case 'reveal':
        return { tap: { on: this.finishBtn } };
      default:
        return null;
    }
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

/** The screens on which one card stands forward at the stage's spot (or, while the pet guesses, the board's). */
const forward = (screen: Screen) => screen === 'reveal' || screen === 'show' || screen === 'petguess';
