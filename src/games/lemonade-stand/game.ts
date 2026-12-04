import { Circle, Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { Critter, CRITTERS, FIRST_CAST, type CritterName } from '../../art/critter';
import { ink, swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { coinArt } from '../market-stall/common';
import {
  boardArt,
  boatArt,
  bulbArt,
  cupArt,
  eventIcon,
  forecastIcon,
  lemonArt,
  standLook,
  type StandLook,
} from './art';
import {
  batchChipArt,
  batchFace,
  drawJettyWater,
  drawStand,
  drawTowerPad,
  drawWash,
  paintCard,
  paintCoin,
  picnicRug,
  purseArt,
  rowArt,
  tableHeader,
  tallyChipArt,
  typicalLine,
  woodPanel,
} from './stand-art';
import {
  affordable,
  BATCHES,
  BATCH_CHIP_H,
  BATCH_CHIP_W,
  batchCost,
  BOAT_HIT,
  boatTalk,
  BUTTON_R,
  CARD_PAD,
  CARD_W,
  cardHeight,
  COIN_HIT_R,
  COIN_SCALE,
  CUPS_PER_LEMON,
  HEAD_H,
  ROW_H,
  standColumns,
  standLayout,
  TOWER_GRIP_R,
  TOWER_GRIP_UP,
  towerLayout,
  cheaperBoat,
  forecastChoice,
  helps,
  insight,
  lotTalk,
  makeWeek,
  moveFriend,
  planFor,
  priceChoice,
  rating,
  sellDay,
  settle,
  shortest,
  START_PURSE,
  tallerMove,
  tallest,
  towerRows,
  towersEven,
  typicalCrowd,
  WEATHER_WORD,
  type Day,
  type Help,
  type Insight,
  type Offer,
  type Cell,
  type Row,
  type StandLayout,
  type StandPlan,
} from './logic';

/** The cups on the counter are drawn at 0.8 so twelve fit in two rows under the awning. */
const CUP_SCALE = 0.8;
/** The seven first friends, pinned so animals added to `CRITTERS` for other games never change a seed's customers. */
const FRIENDS: CritterName[] = FIRST_CAST.filter((n) => n !== 'pip');
/** The two boats' sail colours, seeded per morning. */
const SAILS = [swatch.red, swatch.blue, swatch.green, swatch.purple, swatch.orange, swatch.teal];
/** "2 lemons for 1 shell", for the spoken offer. */
const shellWords = (n: number) => `${n} ${n === 1 ? 'shell' : 'shells'}`;
const lemonWords = (n: number) => `${n} ${n === 1 ? 'lemon' : 'lemons'}`;
const lotWords = (n: number) => `${n} ${n === 1 ? 'lot' : 'lots'}`;
const offerWords = (o: Offer) => `${o.lemons} lemons for ${o.shells} ${o.shells === 1 ? 'shell' : 'shells'}`;

class LemonadeStand implements Game {
  readonly plan: StandPlan;
  readonly week: Day[];
  readonly rows: Row[] = [];
  readonly cards: { n: number; node: Container; box: Graphics; cost: Text | null }[] = [];
  /** The morning's two lemon boats, left then right (boat levels). */
  readonly boats: { node: Container; offer: Offer }[] = [];
  readonly coins: { value: number; node: Container; ring: Graphics }[] = [];
  readonly tableRows: { row: Row; node: Container }[] = [];
  readonly open: RoundButton;
  readonly help: RoundButton;
  /** The shells in the purse as shown now (purse level). */
  purse = START_PURSE;
  index = -1;
  made: number | null = null;
  price: number | null = null;
  /** Shells the ferry captain gives at the start of the next day (purse level). */
  restock = 0;
  misses = 0;
  /** Days on which she asked for help. */
  hints = 0;
  busy = true;
  finished = false;
  /** The boats are at the jetty and she has not yet tapped the cheaper one. */
  boatPhase = false;
  /** Wrong boats tapped this morning; the second glows the cheaper boat. */
  boatMisses = 0;
  private lotBoatChosen = false;
  private lotGlow = false;
  /** A typical sunny day: the three sunny crowds stand as towers and she is levelling them. */
  towerPhase = false;
  /** Friends in each tower, left to right, and who they are (bottom first). */
  towers: number[] = [];
  readonly towerFriends: CritterName[][] = [];
  /** The draggable top friend of each tower. */
  readonly towerTops: { node: Container; drag: DragHandle }[] = [];
  readonly towerLayer = new Container();
  /** Moves this morning that made a tower taller; the second glows the tallest tower. */
  towerSlips = 0;
  towerGlow = false;

  private view: View;
  private clock = 0;
  private readonly backdrop: Backdrop;
  private readonly wash = new Graphics();
  private readonly blanket = new Container();
  private readonly standArt = new Graphics();
  private readonly signText: Text;
  private readonly tray = new Container();
  private readonly crowd = new Container();
  private readonly soldOut = new Container();
  private readonly tally = new Container();
  private readonly tallyCups: Text;
  private readonly tallyShells: Text | null;
  private readonly banner = new Container();
  private readonly bannerBox = new Graphics();
  private readonly dayText: Text;
  private readonly weatherSlot = new Container();
  private readonly eventSlot = new Container();
  private readonly purseChip = new Container();
  private readonly purseText: Text;
  private readonly table = new Container();
  private readonly tableBox = new Graphics();
  private readonly tableBody = new Container();
  private readonly glow = new Graphics();
  private readonly water = new Graphics();
  private readonly jetty = new Container();
  private readonly batchChip = new Container();
  private readonly batchLemons: Text | null;
  private readonly lemonCrate = new Container();
  private readonly picnic: Critter[] = [];
  private readonly trayCups: Container[] = [];
  private readonly friends = new Set<Critter>();
  private m: StandLayout;
  private dayCoins = 0;
  private helpAt = 0;
  private helpedToday = false;
  private lit: number[] = [];
  private litUntil = 0;
  private reading = 0;
  private dead = false;
  private readonly towerBoard = new Graphics();
  private readonly towerFaces = new Container();
  private readonly look: StandLook;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.week = makeWeek(this.plan, ctx.rng);
    // Drawn after the week so the colours never change a seed's days.
    this.look = standLook(ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.5,
        clouds: 2,
        sun: false,
        seed: 91,
      },
      ctx.view,
    );
    this.wash.eventMode = 'none';
    this.glow.eventMode = 'none';
    this.crowd.eventMode = 'none';
    this.tray.eventMode = 'none';
    this.soldOut.eventMode = 'none';
    this.tally.eventMode = 'none';
    this.blanket.eventMode = 'none';
    this.standArt.eventMode = 'none';
    this.banner.eventMode = 'none';
    this.water.eventMode = 'none';
    this.jetty.addChild(this.water);
    this.jetty.visible = false;
    this.lemonCrate.eventMode = 'none';
    if (this.plan.boats === 'lots') {
      this.batchLemons = label('', 42, ink);
      this.batchLemons.position.set(18, -8);
      const [board, lemon, edit] = batchChipArt();
      this.batchChip.addChild(board, lemon, this.batchLemons, edit);
      this.batchChip.hitArea = new Rectangle(
        -BATCH_CHIP_W / 2,
        -BATCH_CHIP_H / 2,
        BATCH_CHIP_W,
        BATCH_CHIP_H,
      );
      this.batchChip.visible = false;
      onTap(this.batchChip, () => this.reviseBatch(), { cooldown: 140 });
      this.jetty.addChild(this.batchChip);
    } else this.batchLemons = null;
    this.towerBoard.eventMode = 'none';
    this.towerFaces.eventMode = 'none';
    this.towerLayer.addChild(this.towerBoard, this.towerFaces);
    this.towerLayer.visible = false;

    this.signText = label('LEMONADE', 30, ink);
    this.signText.eventMode = 'none';

    // The "SOLD OUT" sign hangs on the counter once the cups have run out.
    const board = boardArt(190, 64);
    const soText = label('SOLD OUT', 32, swatch.red.line);
    this.soldOut.addChild(board, soText);
    this.soldOut.visible = false;

    // What has happened today, big enough to read from the other side of the room: cups sold, and shells earned.
    const chip = (y: number, icon: Container) => {
      const c = new Container();
      c.position.set(0, y);
      c.addChild(...tallyChipArt(icon));
      this.tally.addChild(c);
      const t = label('0', 40, ink);
      t.position.set(24, 0);
      c.addChild(t);
      return t;
    };
    const twoChips = priceChoice(this.plan);
    const cupIcon = cupArt(true, this.look.cup);
    cupIcon.scale.set(0.7);
    this.tallyCups = chip(twoChips ? -32 : 0, cupIcon);
    if (twoChips) {
      const coin = coinArt(1);
      coin.scale.set(0.55);
      this.tallyShells = chip(32, coin);
    } else this.tallyShells = null;
    this.tally.visible = false;

    // The banner: the day, the weather, the event and (on the purse level) the purse.
    this.dayText = label('', 26, ink);
    this.banner.addChild(this.bannerBox, this.dayText, this.weatherSlot, this.eventSlot);
    this.purseText = label(String(START_PURSE), 40, ink);
    if (this.plan.purse) {
      this.purseChip.addChild(...purseArt(), this.purseText);
      this.banner.addChild(this.purseChip);
    }

    // The table of days.
    this.table.addChild(this.tableBox, this.tableBody, ...tableHeader(this.columns(), this.look.cup));

    // The friends having a picnic share what is left.
    this.blanket.addChild(picnicRug());
    for (const [name, x] of [
      ['bear', -34],
      ['bunny', 34],
    ] as [CritterName, number][]) {
      const c = new Critter(CRITTERS[name]);
      c.scale.set(0.3);
      c.position.set(x * 0.9, 8);
      ctx.track(c);
      this.picnic.push(c);
      this.blanket.addChild(c);
    }

    // Batches of cups.
    for (const n of BATCHES) {
      const node = new Container();
      const box = new Graphics();
      node.addChild(box);
      const { nodes, cost } = batchFace(n, this.look.cup, this.plan.purse, this.plan.boats === 'lots');
      node.addChild(...nodes);
      node.hitArea = new Rectangle(
        -CARD_W / 2 - CARD_PAD,
        -this.cardH() / 2 - CARD_PAD,
        CARD_W + 2 * CARD_PAD,
        this.cardH() + 2 * CARD_PAD,
      );
      onTap(node, () => this.pickBatch(n), { cooldown: 140 });
      this.cards.push({ n, node, box, cost });
    }
    this.drawCards();

    // Prices, when she gets to choose one.
    if (priceChoice(this.plan)) {
      for (const value of this.plan.prices) {
        const node = new Container();
        const ring = new Graphics();
        const art = coinArt(value);
        art.scale.set(COIN_SCALE);
        node.addChild(ring, art);
        node.hitArea = new Circle(0, 0, COIN_HIT_R);
        onTap(node, () => this.pickPrice(value), { cooldown: 140 });
        this.coins.push({ value, node, ring });
      }
    }

    const openArt = new Container();
    openArt.addChild(label('OPEN', 30, ink));
    this.open = new RoundButton(openArt, swatch.green, BUTTON_R, () => void this.openStand());
    this.help = new RoundButton(bulbArt(), swatch.yellow, BUTTON_R, () => void this.askHelp());

    ctx.stage.addChild(
      this.backdrop,
      this.wash,
      this.blanket,
      this.standArt,
      this.signText,
      this.tray,
      this.lemonCrate,
      this.soldOut,
      this.crowd,
      this.tally,
      this.banner,
      this.table,
      this.jetty,
      this.towerLayer,
      this.glow,
      ...this.coins.map((c) => c.node),
      ...this.cards.map((c) => c.node),
      this.open,
      this.help,
    );
    this.m = standLayout(this.view, this.plan);
    this.resize(ctx.view);
  }

  private cardH() {
    return cardHeight(this.plan);
  }

  // ---------------------------------------------------------------- layout and drawing

  resize(v: View) {
    this.view = v;
    this.m = standLayout(this.view, this.plan);
    const m = this.m;
    this.backdrop.resize(v);
    this.drawWash();
    this.drawStand();
    this.signText.position.set(m.cx, m.counterY + 70);
    this.tray.position.set(m.cx, m.counterY - 4);
    this.lemonCrate.position.set(m.cx - 94, m.counterY + 33);
    this.soldOut.position.set(m.cx, m.counterY - 66);
    this.tally.position.copyFrom(m.tally);
    this.blanket.position.copyFrom(m.blanket);
    // Banner
    const bw = m.bannerRight - 150;
    this.banner.position.set(150 + bw / 2, 24 + 48);
    woodPanel(this.bannerBox.clear(), -bw / 2, -48, bw, 96, 22);
    this.dayText.position.set(-bw / 2 + 70, 0);
    this.weatherSlot.position.set(-bw / 2 + 170, 0);
    this.eventSlot.position.set(-bw / 2 + 262, 0);
    this.purseChip.position.set(bw / 2 - 118, 0);
    this.purseText.position.set(52, 0);
    // The table
    this.table.position.set(m.panelX, m.panelY);
    const rows = Math.max(this.plan.days, 1);
    woodPanel(this.tableBox.clear(), 0, 0, m.panelW, HEAD_H + rows * ROW_H + 8, 24, 0xfff1d6);
    this.tableBody.position.set(0, HEAD_H);
    // Controls
    this.cards.forEach((c, i) => c.node.position.copyFrom(m.cards[i]));
    this.open.position.copyFrom(m.open);
    this.coins.forEach((c, i) => c.node.position.copyFrom(m.coins[i]));
    this.help.position.copyFrom(m.help);
    // The jetty: a strip of water under the two boats, in the controls' place while the boats wait.
    drawJettyWater(this.water.clear(), m.boats);
    this.boats.forEach((b, i) => b.node.position.copyFrom(m.boats[i]));
    this.batchChip.position.copyFrom(m.batchChip);
    this.arrangeLotScene();
    if (this.towerPhase) this.buildTowers();
  }

  private drawWash() {
    drawWash(this.wash.clear(), this.view, this.week[Math.max(0, this.index)]?.weather);
  }

  private drawStand() {
    drawStand(this.standArt.clear(), this.m, this.look.awning);
  }

  private columns(): Cell[] {
    return standColumns(this.plan);
  }

  private drawCards() {
    const h = this.cardH();
    for (const c of this.cards) paintCard(c.box, false, true, h);
  }

  // ---------------------------------------------------------------- the round

  start() {
    void this.nextDay();
  }

  update(dt: number) {
    this.clock += dt;
    const g = this.glow.clear();
    if (this.table.visible && this.clock < this.litUntil) {
      const pulse = 6 + 2 * Math.sin(this.clock * 6);
      for (const i of this.lit) {
        g.roundRect(
          this.m.panelX - 2,
          this.m.panelY + HEAD_H + i * ROW_H - 2,
          this.m.panelW + 4,
          ROW_H + 4,
          20,
        ).stroke({
          width: pulse,
          color: swatch.yellow.fill,
        });
      }
    }
    if (this.towerPhase && this.towerGlow && this.towerTops.length === 3) {
      const top = this.towerTops[tallest(this.towers)].node;
      const r = 62 + 3 * Math.sin(this.clock * 6);
      g.circle(
        this.towerLayer.x + top.x,
        this.towerLayer.y + top.y - this.towerSpots().step * TOWER_GRIP_UP,
        r,
      ).stroke({
        width: 7,
        color: swatch.yellow.fill,
      });
    }
    if (this.boatPhase) {
      const wy = this.m.boats[0].y;
      this.boats.forEach((b, i) => (b.node.y = wy + 3 * Math.sin(this.clock * 2 + i * 1.7)));
      if (this.plan.boats === 'lots' ? this.lotGlow : this.boatMisses >= 2) {
        const b = this.boats[this.winningBoat(this.week[this.index].boats!)].node;
        g.roundRect(b.x - 116, b.y - 158, 232, 214, 28).stroke({
          width: 6 + 2 * Math.sin(this.clock * 6),
          color: swatch.yellow.fill,
        });
      }
    }
  }

  /**
   * The ghost finger: read the sign, then tap the batch and the price a sensible child picks from it, then OPEN. It never
   * asks the lightbulb, since asking counts as a hint, and it only uses what the sign shows.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.index < 0 || this.index >= this.week.length) return null;
    if (this.boatPhase)
      return { tap: { on: this.boats[this.winningBoat(this.week[this.index].boats!)].node } };
    if (this.towerPhase) {
      if (this.towerTops.length !== 3) return null;
      // Level the towers the sure way: a friend from the tallest tower to the shortest.
      const { xs, baseY, step } = this.towerSpots();
      const to = shortest(this.towers);
      return {
        drag: { on: this.towerTops[tallest(this.towers)].node },
        to: { on: this.towerLayer, x: xs[to], y: baseY - this.towers[to] * step },
      };
    }
    const batches = this.lotBoatChosen ? [this.made!] : BATCHES;
    const want = forecastChoice(this.plan, this.week[this.index], this.purse, batches);
    if (this.made !== want.made) return { tap: { on: this.cards.find((c) => c.n === want.made)!.node } };
    if (this.price !== want.price)
      return { tap: { on: this.coins.find((c) => c.value === want.price)!.node } };
    return { tap: { on: this.open } };
  }

  destroy() {
    this.dead = true;
    this.clearTowerTops();
    for (const c of this.friends) this.ctx.untrack(c);
    this.friends.clear();
    for (const c of this.picnic) this.ctx.untrack(c);
  }

  private highlight(rows: number[], seconds = 4.5) {
    this.lit = rows;
    this.litUntil = this.clock + seconds;
  }

  private forecastLine(day: Day): LineId {
    return day.event === 'ferry'
      ? 'lemon.forecast.ferry'
      : day.event === 'quiet'
        ? 'lemon.forecast.quiet'
        : 'lemon.forecast';
  }

  private chooseLine(): LineId {
    return this.plan.boats
      ? 'lemon.choose.boat'
      : this.plan.purse
        ? 'lemon.choose.purse'
        : priceChoice(this.plan)
          ? 'lemon.choose.price'
          : 'lemon.choose';
  }

  private async nextDay() {
    this.busy = true;
    this.index++;
    this.helpAt = 0;
    this.helpedToday = false;
    this.boatMisses = 0;
    this.lotBoatChosen = false;
    this.lotGlow = false;
    this.made = null;
    this.price = priceChoice(this.plan) ? null : this.plan.prices[0];
    this.lit = [];
    if (this.index >= this.week.length) return void this.wrapUp();
    const day = this.week[this.index];
    this.showForecast(day);
    this.clearTray();
    this.clearLemons();
    if (day.lots) this.showBatchCards();
    this.soldOut.visible = false;
    this.tally.visible = false;
    this.refreshControls();
    if (day.boats && !day.lots) this.showBoats(day.boats);
    const typicalDay = !!this.plan.typical && this.index === this.week.length - 1;
    if (typicalDay) this.showTowers();
    if (this.restock > 0) {
      const n = this.restock;
      this.restock = 0;
      this.setPurse(this.purse + n);
      this.floatText(`+${n}`, this.view.w * 0.5, 130, swatch.green.line);
      await this.ctx.say('lemon.restock', { n });
    }
    this.busy = false;
    await this.ctx.say(this.forecastLine(day), { day: this.index + 1, weather: WEATHER_WORD[day.weather] });
    if (day.lots) {
      if (!this.busy && this.made === null) this.instructBatch();
    } else if (this.boatPhase && day.boats)
      void this.ctx.instruct('lemon.boat.choose', {
        left: offerWords(day.boats[0]),
        right: offerWords(day.boats[1]),
      });
    else if (this.towerPhase) void this.ctx.instruct('lemon.typical.level');
    // A boat already chosen (or towers levelled) during the forecast has given the batch instruction itself.
    else if (!day.boats && !typicalDay) void this.ctx.instruct(this.chooseLine());
  }

  // ---------------------------------------------------------------- the lemon boats

  /** The batch cards, prices and open sign make way for the boats while she chooses one. */
  private setControls(on: boolean) {
    for (const node of [...this.cards.map((c) => c.node), ...this.coins.map((c) => c.node), this.open])
      node.visible = on;
  }

  private instructBatch() {
    void this.ctx.instruct('lemon.lots.batch', { small: BATCHES[0], medium: BATCHES[1], large: BATCHES[2] });
  }

  private showBatchCards() {
    this.setControls(false);
    for (const card of this.cards) card.node.visible = true;
    this.arrangeLotScene();
  }

  private arrangeLotScene() {
    if (this.plan.boats !== 'lots') return;
    const comparing = this.m.compactLots && this.jetty.visible;
    this.standArt.visible = this.signText.visible = this.blanket.visible = !comparing;
    const tableBottom = this.m.panelY + HEAD_H + this.plan.days * ROW_H + 13;
    const rowTop = this.m.cards[0].y - this.cardH() / 2 - CARD_PAD;
    const showResult = this.index >= this.week.length || (this.busy && this.lotBoatChosen);
    this.table.visible = !comparing && (showResult || !this.m.compactLots || tableBottom <= rowTop);
  }

  private reviseBatch() {
    if (this.busy || !this.boatPhase || this.plan.boats !== 'lots') return;
    this.boatPhase = false;
    this.lotGlow = false;
    this.jetty.visible = false;
    this.made = null;
    this.showBatchCards();
    this.refreshControls();
    this.instructBatch();
  }

  private winningBoat(offers: readonly [Offer, Offer]) {
    return this.plan.boats === 'lots' ? lotTalk(offers, this.made! / CUPS_PER_LEMON).i : cheaperBoat(offers);
  }

  private showBoats(offers: readonly [Offer, Offer]) {
    this.boatPhase = true;
    this.setControls(false);
    this.jetty.visible = true;
    this.arrangeLotScene();
    const lots = this.plan.boats === 'lots';
    this.batchChip.visible = lots;
    if (this.batchLemons) this.batchLemons.text = String(this.made! / CUPS_PER_LEMON);
    if (lots && this.boats.length) return;
    for (const b of this.boats.splice(0)) b.node.destroy({ children: true });
    const sails = this.ctx.rng.shuffle([...SAILS]);
    offers.forEach((offer, i) => {
      const node = boatArt(offer, sails[i].fill, sails[i].line, lots);
      for (const child of node.children) child.eventMode = 'none';
      node.hitArea = new Rectangle(BOAT_HIT.x, BOAT_HIT.y, BOAT_HIT.w, BOAT_HIT.h);
      node.position.copyFrom(this.m.boats[i]);
      node.scale.set(0.01);
      onTap(node, () => void this.pickBoat(i), { cooldown: 200 });
      this.jetty.addChild(node);
      this.boats.push({ node, offer });
      void this.ctx.tw.to(
        node.scale,
        { x: 1, y: 1 },
        { duration: 0.4, delay: 0.25 + i * 0.15, ease: ease.outBack },
      );
    });
  }

  /** Tap a boat: the cheaper one sails its lemons to the stand; a dearer one is a gentle miss with the comparison spoken. */
  private async pickBoat(i: number) {
    const boats = this.week[this.index]?.boats;
    if (this.busy || this.finished || !this.boatPhase || !boats) return;
    const node = this.boats[i].node;
    const lots = this.plan.boats === 'lots' ? lotTalk(boats, this.made! / CUPS_PER_LEMON) : null;
    if (i !== (lots?.i ?? cheaperBoat(boats))) {
      sfx.boing();
      this.misses++;
      this.boatMisses++;
      node.rotation = 0.08;
      void this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.4, ease: ease.outBack });
      // Two misses on a morning glow the cheaper boat, which counts the day's one hint unless the lightbulb already did.
      if (this.boatMisses === 2 && !this.helpedToday) {
        this.helpedToday = true;
        this.hints++;
      }
      if (lots) {
        if (this.boatMisses >= 2) {
          this.lotGlow = true;
          await this.ctx.say('lemon.lots.help', this.lotHelpWords());
        } else {
          await this.ctx.say('lemon.lots.wrong', {
            lemons: lemonWords(this.made! / CUPS_PER_LEMON),
            lots: lotWords(lots.lots[i]),
            size: boats[i].lemons,
            cost: shellWords(lots.totals[i]),
          });
        }
        return;
      }
      const talk = boatTalk(boats);
      const words = { dear: shellWords(talk.dear), cheap: shellWords(talk.cheap) };
      // Best buy: the signs share neither number, so the pet scales each one to 2 lemons out loud.
      if (this.plan.boats === 'rate')
        await this.ctx.say('lemon.boat.wrong.rate', {
          ...words,
          dearOffer: offerWords(boats[i]),
          cheapOffer: offerWords(boats[1 - i]),
        });
      else await this.ctx.say('lemon.boat.wrong', words);
      return;
    }
    this.boatPhase = false;
    this.busy = true;
    [5, 9].forEach((s, k) => void this.ctx.tw.wait(k * 0.18).then(() => sfx.bell(s, 0.3)));
    node.scale.set(0.94);
    const other = this.boats[1 - i].node;
    await Promise.all([
      this.ctx.tw.to(node, { x: this.m.cx, alpha: 0 }, { duration: 0.8, ease: ease.inOutSine }),
      this.ctx.tw.to(other, { alpha: 0 }, { duration: 0.5 }),
    ]);
    this.jetty.visible = false;
    this.arrangeLotScene();
    for (const b of this.boats.splice(0)) b.node.destroy({ children: true });
    this.setControls(true);
    this.refreshControls();
    this.busy = false;
    if (lots) {
      this.lotBoatChosen = true;
      for (const card of this.cards) card.node.visible = false;
      this.fillTray(this.made!);
      this.deliverLemons(lots.lots[i] * boats[i].lemons, lots.spare);
      void this.ctx.instruct('lemon.lots.price', {
        lots: lotWords(lots.lots[i]),
        cost: shellWords(lots.totals[i]),
      });
    } else {
      await this.ctx.say('lemon.boat.good');
      void this.ctx.instruct(this.chooseLine());
    }
  }

  // ---------------------------------------------------------------- a typical sunny day

  /** Where the three towers stand (in the tower layer, which sits at the origin) and how far apart their friends are. */
  private towerSpots() {
    return towerLayout(this.view, this.m, this.towers);
  }

  /** Before the last day, the friends who came on the three sunny days stand as towers beside the table. */
  private showTowers() {
    const sunny = towerRows(this.plan, this.rows);
    this.towers = sunny.map((r) => r.wanted);
    this.towerFriends.length = 0;
    for (const h of this.towers)
      this.towerFriends.push(Array.from({ length: h }, () => this.ctx.rng.pick(FRIENDS)));
    this.towerPhase = true;
    this.towerSlips = 0;
    this.towerGlow = false;
    this.setControls(false);
    this.towerLayer.visible = true;
    this.towerLayer.alpha = 1;
    this.buildTowers();
    this.highlight(
      sunny.map((r) => r.day),
      6,
    );
  }

  private clearTowerTops() {
    for (const t of this.towerTops.splice(0)) t?.drag.destroy();
  }

  /** Draw the towers from `towers`: every friend a small critter, the top one of each a large drag handle. */
  private buildTowers() {
    this.clearTowerTops();
    this.towerFaces.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const c of this.towerLayer.children.slice(2)) c.destroy({ children: true });
    const { xs, baseY, step, gap, board } = this.towerSpots();
    woodPanel(this.towerBoard.clear(), board.x, board.y, board.w, board.h, 26);
    const size = (step * 1.35) / 250;
    xs.forEach((x, t) => {
      drawTowerPad(this.towerBoard, x, baseY, gap);
      const names = this.towerFriends[t];
      names.forEach((name, k) => {
        const c = new Critter(CRITTERS[name]);
        c.scale.set(size);
        if (k < names.length - 1) {
          c.position.set(x, baseY - k * step);
          this.towerFaces.addChild(c);
          return;
        }
        // The top friend: a grip at full scale holding the critter, so the hit circle is large whatever the step.
        const grip = new Container();
        grip.position.set(x, baseY - k * step);
        grip.addChild(c);
        c.eventMode = 'none';
        grip.hitArea = new Circle(0, -step * TOWER_GRIP_UP, TOWER_GRIP_R);
        this.towerLayer.addChild(grip);
        const drag = draggable(grip, this.ctx.tw, {
          onPick: () => sfx.pop(4 + Math.min(6, t * 2)),
          onDrop: (dx) => this.dropFriend(t, dx),
        });
        this.towerTops[t] = { node: grip, drag };
      });
    });
  }

  /** A friend let go over a tower: it joins that tower. Over its own tower or no tower it floats home. */
  private dropFriend(from: number, x: number): boolean {
    if (!this.towerPhase || this.busy || this.finished) return false;
    const { xs, gap } = this.towerSpots();
    const to = xs.findIndex((tx) => Math.abs(x - tx) < gap / 2);
    // A tower keeps its last friend (levelling never needs it gone), so every tower always has a top to drag.
    if (to < 0 || to === from || this.towers[from] <= 1) return false;
    const taller = tallerMove(this.towers, from, to);
    this.towers = moveFriend(this.towers, from, to);
    this.towerFriends[to].push(this.towerFriends[from].pop()!);
    // A soft pop and a pentatonic step that rises with the tower it joined.
    sfx.bell(Math.max(2, Math.min(12, this.towers[to] - 4)), 0.25);
    // Rebuilt after the drag has finished with the friend it carried.
    void Promise.resolve().then(() => {
      if (this.dead) return;
      this.buildTowers();
      if (towersEven(this.towers)) void this.finishTowers();
      else if (taller) void this.slip();
    });
    return true;
  }

  /** A move that made a tower taller: said gently, not a miss; the second glows the tallest tower and counts the day's hint. */
  private async slip() {
    sfx.tick();
    this.towerSlips++;
    if (this.towerSlips >= 2) this.glowTowers();
    await this.ctx.say('lemon.typical.taller');
  }

  /** The glow on the tallest tower counts the day's one hint, unless the lightbulb already did. */
  private glowTowers() {
    this.towerGlow = true;
    if (!this.helpedToday) {
      this.helpedToday = true;
      this.hints++;
    }
  }

  /** Even towers: a dotted line runs across them and the pet names the typical crowd; then the batch cards come back. */
  private async finishTowers() {
    this.busy = true;
    this.towerPhase = false;
    this.towerGlow = false;
    this.clearTowerTops();
    const n = typicalCrowd(this.towers);
    const { xs, baseY, step, gap } = this.towerSpots();
    const y = baseY - n * step + step * 0.2;
    const dots = typicalLine(xs[0] - gap * 0.45, xs[2] + gap * 0.45, y);
    dots.alpha = 0;
    this.towerLayer.addChild(dots);
    [4, 6, 8, 10].forEach((s, k) => void this.ctx.tw.wait(k * 0.12).then(() => sfx.bell(s, 0.22)));
    this.ctx.pet.cheer();
    void this.ctx.tw.to(dots, { alpha: 1 }, { duration: 0.4 });
    this.highlight(
      towerRows(this.plan, this.rows).map((r) => r.day),
      4,
    );
    await this.ctx.say('lemon.typical.found', { n });
    await this.ctx.tw.wait(0.4);
    await this.ctx.tw.to(this.towerLayer, { alpha: 0 }, { duration: 0.4 });
    this.towerLayer.visible = false;
    this.setControls(true);
    this.refreshControls();
    this.busy = false;
    void this.ctx.instruct('lemon.typical.choose', { n });
  }

  private showForecast(day: Day) {
    this.dayText.text = `DAY ${this.index + 1}\nof ${this.week.length}`;
    for (const slot of [this.weatherSlot, this.eventSlot])
      slot.removeChildren().forEach((c) => c.destroy({ children: true }));
    const place = (slot: Container, icon: Container, word: string, delay: number) => {
      icon.y = -10;
      const cap = label(word, 20, ink);
      cap.y = 34;
      slot.addChild(icon, cap);
      slot.scale.set(0.01);
      void this.ctx.tw.to(slot.scale, { x: 1, y: 1 }, { duration: 0.35, delay, ease: ease.outBack });
    };
    place(this.weatherSlot, forecastIcon(day.weather, 62), WEATHER_WORD[day.weather], 0);
    if (day.event)
      place(
        this.eventSlot,
        eventIcon(day.event, 62),
        day.event === 'ferry' ? 'ferry visit' : 'quiet day',
        0.15,
      );
    this.drawWash();
    if (day.weather === 'rainy') sfx.splash();
    else if (day.weather === 'sunny')
      [5, 7, 9].forEach((s, i) => void this.ctx.tw.wait(i * 0.1).then(() => sfx.bell(s, 0.18)));
  }

  /** Cards the purse cannot pay for are dimmed, and the open sign shows whether the stand is ready. */
  private refreshControls() {
    const day = this.week[this.index] ?? {};
    for (const c of this.cards) {
      const ok = affordable(this.plan, this.purse, c.n, day);
      if (c.cost) c.cost.text = String(batchCost(c.n, day));
      paintCard(c.box, this.made === c.n, ok, this.cardH());
      c.node.alpha = ok ? 1 : 0.6;
      c.node.scale.set(1);
    }
    for (const c of this.coins) paintCoin(c.ring, this.price === c.value);
    this.open.alpha = this.made !== null && this.price !== null ? 1 : 0.6;
  }

  private pickBatch(n: number) {
    if (this.busy || this.finished || this.boatPhase || this.lotBoatChosen) return;
    const day = this.week[this.index];
    if (!affordable(this.plan, this.purse, n, day)) {
      sfx.tick();
      if (day.lots)
        void this.ctx.say('lemon.lots.dim', {
          cups: n,
          lemons: n / CUPS_PER_LEMON,
          purse: shellWords(this.purse),
        });
      else void this.ctx.say('lemon.toomuch', { n: batchCost(n, day), purse: this.purse });
      return;
    }
    this.made = n;
    sfx.pop(5 + (BATCHES as readonly number[]).indexOf(n) * 2);
    if (day.lots && day.boats) {
      this.showBoats(day.boats);
      void this.ctx.instruct('lemon.lots.instruct', {
        lemons: this.made / CUPS_PER_LEMON,
        left: offerWords(day.boats[0]),
        right: offerWords(day.boats[1]),
      });
      return;
    }
    this.fillTray(n);
    this.refreshControls();
    const c = this.cards.find((x) => x.n === n)!;
    c.node.scale.set(1.08);
    void this.ctx.tw.to(c.node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
  }

  private pickPrice(value: number) {
    if (this.busy || this.finished) return;
    this.price = value;
    sfx.bell(4 + value * 2, 0.25);
    this.refreshControls();
    const c = this.coins.find((x) => x.value === value)!;
    c.node.scale.set(1.12);
    void this.ctx.tw.to(c.node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
  }

  // ---------------------------------------------------------------- the tray of cups

  private cupSpot(i: number) {
    return { x: ((i % 6) - 2.5) * 40, y: -26 - Math.floor(i / 6) * 44 };
  }

  private clearTray() {
    this.trayCups.splice(0).forEach((c) => c.destroy({ children: true }));
  }

  private fillTray(n: number) {
    this.clearTray();
    for (let i = 0; i < n; i++) {
      const cup = cupArt(true, this.look.cup);
      const spot = this.cupSpot(i);
      cup.position.set(spot.x, spot.y);
      cup.scale.set(0.01);
      this.tray.addChild(cup);
      this.trayCups.push(cup);
      void this.ctx.tw.to(
        cup.scale,
        { x: CUP_SCALE, y: CUP_SCALE },
        { duration: 0.2, delay: i * 0.025, ease: ease.outBack },
      );
    }
  }

  // ---------------------------------------------------------------- opening the stand

  /** Make a gentle nudge on the things she has not chosen yet. This is not a miss. */
  private nudge(nodes: Container[]) {
    for (const n of nodes) {
      n.scale.set(1.12);
      void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    }
  }

  private async openStand() {
    if (this.busy || this.finished) return;
    if (this.made === null) {
      sfx.tick();
      this.nudge(this.cards.map((c) => c.node));
      void this.ctx.say('lemon.pick');
      return;
    }
    if (this.price === null) {
      sfx.tick();
      this.nudge(this.coins.map((c) => c.node));
      void this.ctx.say('lemon.pick.price');
      return;
    }
    this.busy = true;
    this.lit = [];
    if (this.plan.boats === 'lots') this.setControls(false);
    this.arrangeLotScene();
    const openingPurse = this.purse;
    const row = sellDay(this.plan, this.week[this.index], this.index, this.made, this.price);
    void this.ctx.say('lemon.open');
    if (this.plan.purse) {
      this.setPurse(this.purse - row.cost);
      this.floatText(`-${row.cost}`, this.m.cx, this.m.top - 10, swatch.red.line);
    }
    this.tally.visible = true;
    this.dayCoins = 0;
    this.setTally(0, 0);
    await this.serve(row);
    this.rows.push(row);
    await this.addRow(row);
    await this.remark(row);
    if (this.plan.purse) {
      const s = settle(openingPurse, row);
      this.restock = s.restock;
    }
    await this.ctx.tw.wait(0.6);
    await this.nextDay();
  }

  private setTally(cups: number, shells: number) {
    this.tallyCups.text = String(cups);
    if (this.tallyShells) this.tallyShells.text = String(shells);
  }

  private setPurse(n: number) {
    this.purse = n;
    this.purseText.text = String(n);
  }

  private floatText(text: string, x: number, y: number, color: number) {
    const t = label(text, 44, color);
    t.position.set(x, y);
    t.eventMode = 'none';
    this.ctx.stage.addChild(t);
    void Promise.all([
      this.ctx.tw.to(t, { y: y - 70 }, { duration: 0.9 }),
      this.ctx.tw.to(t, { alpha: 0 }, { duration: 0.5, delay: 0.5 }),
    ]).then(() => t.destroy());
  }

  private friend(): Critter {
    const c = new Critter(CRITTERS[this.ctx.rng.pick(FRIENDS)]);
    c.scale.set(0.42);
    c.alpha = 0;
    this.ctx.track(c);
    this.friends.add(c);
    this.crowd.addChild(c);
    return c;
  }

  private gone(c: Critter) {
    this.friends.delete(c);
    this.ctx.untrack(c);
    c.destroy({ children: true });
  }

  /** Friends come one after another: each who finds a cup buys it, and the rest watch the cups run out. */
  private async serve(row: Row) {
    const m = this.m;
    const serveX = m.cx + 215;
    const step = Math.max(0.2, Math.min(0.42, 3.6 / row.wanted));
    const leaving: Promise<void>[] = [];
    let sold = 0;
    for (let k = 0; k < row.wanted; k++) {
      const f = this.friend();
      f.position.set(serveX + 150, m.ground + 6);
      const served = k < row.sold;
      await this.ctx.tw.to(
        f,
        { x: serveX, alpha: 1 },
        { duration: step * (served ? 0.4 : 0.3), ease: ease.outQuad },
      );
      if (served) {
        const cup = this.trayCups.pop()!;
        const to = { x: serveX - m.cx - 38, y: m.ground - 86 - m.counterY + 4 };
        void this.ctx.tw.to(cup, to, { duration: step * 0.3, ease: ease.outQuad }).then(() => {
          if (!cup.destroyed) cup.destroy({ children: true });
        });
        f.cheer();
        sfx.pop(4 + (k % 5) * 2);
        sold++;
        this.dayCoins += row.price;
        this.setTally(sold, this.dayCoins);
        if (this.plan.purse) this.setPurse(this.purse + row.price);
        if (priceChoice(this.plan))
          this.ctx.particles.burst(serveX - 20, m.counterY - 60, {
            kind: 'star',
            colors: [swatch.yellow.fill, 0xffffff],
            count: 4,
            speed: [80, 200],
            gravity: 0,
            life: [0.3, 0.6],
          });
        await this.ctx.tw.wait(step * 0.3);
      } else {
        if (k === row.sold) this.showSoldOut();
        f.setMood('sad', 1.4);
        await this.ctx.tw.wait(step * 0.25);
      }
      leaving.push(
        Promise.all([
          this.ctx.tw.to(f, { alpha: 0 }, { duration: step * 0.35 }),
          this.ctx.tw.to(f.scale, { x: 0.5, y: 0.5 }, { duration: step * 0.35 }),
        ]).then(() => this.gone(f)),
      );
    }
    await Promise.all(leaving);
    // Whatever is left goes to the picnic.
    if (row.left > 0) await this.picnicRun();
    if (row.spareLemons) await this.picnicLemons(row.spareLemons);
  }

  private clearLemons() {
    this.lemonCrate.removeChildren().forEach((child) => child.destroy({ children: true }));
  }

  private deliverLemons(count: number, spare: number) {
    this.lemonCrate.addChild(boardArt(112, 52));
    for (let i = 0; i < count; i++) {
      const lemon = lemonArt();
      lemon.scale.set(0.75);
      const x = ((i % 6) - 2.5) * 16;
      const y = -7 - Math.floor(i / 6) * 14;
      lemon.position.set(x, y - 38);
      this.lemonCrate.addChild(lemon);
      void this.ctx.tw.to(lemon, { y }, { duration: 0.3, delay: i * 0.03, ease: ease.outQuad }).then(() => {
        if (i < count - spare) return this.ctx.tw.to(lemon, { alpha: 0 }, { duration: 0.3, delay: 0.32 });
      });
    }
  }

  private async picnicLemons(n: number) {
    const lemons = this.lemonCrate.children.slice(-n);
    const container = this.lemonCrate;
    void this.ctx.say('lemon.lots.spare', { lemons: lemonWords(n), verb: n === 1 ? 'goes' : 'go' });
    await Promise.all(
      lemons.map(async (lemon, i) => {
        await this.ctx.tw.to(
          lemon,
          {
            x: this.blanket.x - container.x + ((i % 3) - 1) * 18,
            y: this.blanket.y - container.y - Math.floor(i / 3) * 10,
          },
          { duration: 0.55, delay: i * 0.04, ease: ease.inOutSine },
        );
        await this.ctx.tw.to(lemon, { alpha: 0 }, { duration: 0.25 });
      }),
    );
    this.clearLemons();
    for (const friend of this.picnic) friend.cheer();
  }

  private showSoldOut() {
    this.soldOut.visible = true;
    this.soldOut.scale.set(0.01);
    void this.ctx.tw.to(this.soldOut.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    sfx.bell(2, 0.2);
  }

  private async picnicRun() {
    const m = this.m;
    const to = {
      x: this.blanket.x - m.cx + (this.ctx.rng.chance(0.5) ? -22 : 22),
      y: this.blanket.y - 52 - m.counterY,
    };
    const cups = this.trayCups.splice(0);
    await Promise.all(
      cups.map((cup, i) =>
        this.ctx.tw
          .to(
            cup,
            { x: to.x + (i % 3) * 16 - 16, y: to.y - Math.floor(i / 3) * 10 },
            { duration: 0.5, delay: i * 0.07, ease: ease.outQuad },
          )
          .then(() => this.ctx.tw.to(cup, { alpha: 0 }, { duration: 0.25 }))
          .then(() => cup.destroy({ children: true })),
      ),
    );
    for (const c of this.picnic) c.cheer();
    sfx.giggle();
  }

  // ---------------------------------------------------------------- the table

  private makeRow(row: Row): Container {
    const w = this.m.panelW;
    const c = rowArt(row, w, this.columns(), priceChoice(this.plan));
    c.hitArea = new Rectangle(0, 0, w, ROW_H);
    onTap(c, () => void this.readRow(row), { cooldown: 300 });
    return c;
  }

  private async addRow(row: Row) {
    const node = this.makeRow(row);
    node.position.set(40, row.day * ROW_H);
    node.alpha = 0;
    this.tableBody.addChild(node);
    this.tableRows.push({ row, node });
    sfx.marimba(6 + row.day, 0.35);
    await Promise.all([this.ctx.tw.to(node, { x: 0, alpha: 1 }, { duration: 0.4, ease: ease.outBack })]);
    this.highlight([row.day], 1.4);
  }

  /** Tap a row: hear its numbers, so the table never needs reading. */
  private async readRow(row: Row) {
    // Not while the pet is making the closing comparison.
    if (this.finished || this.index >= this.week.length) return;
    const token = ++this.reading;
    this.highlight([row.day], 3);
    const vars: LineVars = {
      day: row.day + 1,
      weather: WEATHER_WORD[row.weather],
      made: row.made,
      sold: row.sold,
      left: row.left,
      shells: row.shells,
      cost: row.cost,
      purse: this.purse,
    };
    await this.ctx.say(
      row.unserved > 0 ? 'lemon.row.out' : row.left > 0 ? 'lemon.row.left' : 'lemon.row.good',
      vars,
    );
    if (token !== this.reading) return;
    if (this.plan.purse) await this.ctx.say('lemon.row.cost', vars);
    else if (priceChoice(this.plan)) await this.ctx.say('lemon.row.shells', vars);
  }

  /** What the pet says about the day. None of it is a mistake: it is what the evidence shows. */
  private async remark(row: Row) {
    const r = rating(row);
    if (r === 'good') {
      this.ctx.pet.cheer();
      [6, 8, 10].forEach((step, i) => void this.ctx.tw.wait(i * 0.1).then(() => sfx.bell(step, 0.22)));
    } else sfx.bell(8, 0.2);
    const vars: LineVars = { n: r === 'out' ? row.unserved : row.left };
    await this.ctx.say(
      r === 'out' ? 'lemon.out' : r === 'left' ? 'lemon.left' : r === 'loss' ? 'lemon.loss' : 'lemon.good',
      vars,
    );
  }

  // ---------------------------------------------------------------- help and the end

  private helpLine(h: Help): LineId {
    const price = priceChoice(this.plan) ? '.price' : '';
    switch (h.kind) {
      case 'typical':
        return 'lemon.help.typical';
      case 'lots':
        return 'lemon.lots.help';
      case 'boat':
        return this.plan.boats === 'rate' ? 'lemon.help.boat.rate' : 'lemon.help.boat';
      case 'out':
        return `lemon.help.out${price}` as LineId;
      case 'left':
        return `lemon.help.left${price}` as LineId;
      case 'good':
        return `lemon.help.good${price}` as LineId;
      case 'other':
        return 'lemon.help.other';
      case 'event':
        return h.vars.event === 'ferry' ? 'lemon.help.event.ferry' : 'lemon.help.event.quiet';
      case 'weather':
        return 'lemon.help.weather';
      default:
        return 'lemon.help.price';
    }
  }

  private lotHelpWords(vars = helps(this.plan, this.week[this.index], this.rows, false, this.made!)[0].vars) {
    return {
      ...vars,
      leftLots: lotWords(Number(vars.leftLots)),
      rightLots: lotWords(Number(vars.rightLots)),
      leftCost: shellWords(Number(vars.leftCost)),
      rightCost: shellWords(Number(vars.rightCost)),
    };
  }

  /** The Help button: the pet says one true thing about today, pointing at table rows it is about. Asking again says another. */
  private async askHelp() {
    if (this.busy || this.finished) return;
    if (this.towerPhase) {
      // While the towers wait, the help is the move that always helps: the tallest tower glows.
      this.glowTowers();
      this.ctx.pet.cheer();
      await this.ctx.say('lemon.help.towers');
      return;
    }
    const list = helps(this.plan, this.week[this.index], this.rows, !this.boatPhase, this.made ?? undefined);
    const h = list[this.helpAt % list.length];
    this.helpAt++;
    // Help is counted once for the day, however many times she asks.
    if (!this.helpedToday) {
      this.helpedToday = true;
      this.hints++;
    }
    this.highlight(h.rows);
    if (h.kind === 'lots') this.lotGlow = true;
    this.ctx.pet.cheer();
    const vars =
      h.kind === 'boat'
        ? { ...h.vars, cheap: shellWords(Number(h.vars.cheap)), dear: shellWords(Number(h.vars.dear)) }
        : h.kind === 'lots'
          ? this.lotHelpWords(h.vars)
          : h.vars;
    await this.ctx.say(this.helpLine(h), vars);
  }

  private insightLine(i: Insight): LineId {
    switch (i.kind) {
      case 'typical':
        return 'lemon.sum.typical';
      case 'typical-near':
        return 'lemon.sum.typical.near';
      case 'lots':
        return 'lemon.lots.sum';
      case 'boats':
        return 'lemon.sum.boats';
      case 'price':
        return 'lemon.sum.price';
      case 'weather':
        return 'lemon.sum.weather';
      case 'best':
        return 'lemon.sum.best';
      case 'right':
        return 'lemon.sum.right';
      default:
        return 'lemon.sum.plain';
    }
  }

  /** At the end of the round the table is the thing to look at: the choices fade away. */
  private hideControls() {
    for (const node of [
      ...this.cards.map((c) => c.node),
      ...this.coins.map((c) => c.node),
      this.open,
      this.help,
    ])
      void this.ctx.tw.to(node, { alpha: 0 }, { duration: 0.4 });
  }

  private async wrapUp() {
    this.tally.visible = false;
    this.soldOut.visible = false;
    this.hideControls();
    const found = insight(this.plan, this.rows);
    this.highlight(found.rows, 6);
    await this.ctx.say(this.insightLine(found), found.vars);
    if (found.kind === 'lots' && found.vars.day) await this.ctx.say('lemon.lots.trap', found.vars);
    await this.ctx.tw.wait(0.5);
    this.finished = true;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('lemon.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LemonadeStand(ctx);
