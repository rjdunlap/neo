import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { animalArt, bookArt, caption, pictureArt, rowIcon } from './art';
import {
  ANIMALS,
  acceptedPlacement,
  cardPicture,
  inSlot,
  lineOf,
  makeRound,
  place,
  PICTURE_WORDS,
  readPage,
  SLOT_HEAD,
  SLOTS,
  VisitTally,
  writeHint,
  writeLayout,
  writeTouch,
  type Card,
  type Picture,
  type Placement,
  type Reading,
  type Rect,
  type Round,
  type Slot,
  type WriteLayout,
} from './logic';

/** Whether this session has played level 7's authored first round; a demonstration always plays it without using it up. */
let authoredShown = false;

/** How Duckling's lines name a place picture: "Rabbit isn't at the muddy pen." */
const PLACE_WORDS: Partial<Record<Picture, string>> = {
  field: 'grassy field',
  mudPen: 'muddy pen',
  rockyBeach: 'rocky beach',
};
const wordOf = (p: Picture) => PLACE_WORDS[p] ?? PICTURE_WORDS[p];
const HEADINGS: Record<Slot, string> = { where: 'Where', eats: 'Eats' };

/** A dashed outline centred on (0, 0): an empty slot or an empty tray spot. */
function dashed(w: number, h: number, color: number): Graphics {
  const g = new Graphics();
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let t = 0; t < len; t += 24) {
      const a = t / len;
      const b = Math.min(t + 14, len) / len;
      g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a).lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
    }
  };
  const [x, y] = [w / 2 - 4, h / 2 - 6];
  edge(-x, -y, x, -y);
  edge(x, -y, x, y);
  edge(x, y, -x, y);
  edge(-x, y, -x, -y);
  g.stroke({ width: 3, color, cap: 'round' });
  return g;
}

interface CardNode {
  card: Card;
  node: Container;
  drag: DragHandle;
}

/**
 * Look It Up level 7, Write a guide page (docs/definitions/look-it-up-7.md): she fills Duckling's page for one animal with
 * sentence cards, taps Give, and Duckling does what the page says. Only another animal's line, followed by Duckling, is
 * a miss; a missing or unhelpful line makes Duckling ask.
 */
export class WriteGuide implements Game {
  readonly round: Round;
  /** The page being written (0–2). */
  index = -1;
  busy = true;
  finished = false;
  cards: CardNode[] = [];
  /** Where each of this page's cards sits. */
  at: Placement = [];
  readonly slots = {} as Record<Slot, Container>;
  spots: Container[] = [];
  readonly giveButton = new Container();
  readonly duckling = new Container();
  tally = new VisitTally();
  private pastMisses = 0;
  private pastHints = 0;
  private alive = true;
  private clock = 0;
  /** The demonstration first gives a page with the Baby line under Where, so Duckling asks. */
  private demoGave = false;
  private view: View;
  private readonly backdrop: Backdrop;
  private readonly book = new Container();
  private readonly page = new Container();
  private readonly tray = new Container();
  /** The tray spots, under the cards; replaced on each layout. */
  private readonly spotLayer = new Container();
  private readonly trip = new Container();
  private readonly glow = new Graphics();

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const authored = !!ctx.demo || !authoredShown;
    this.round = makeRound(ctx.level, ctx.rng, authored);
    if (!ctx.demo) authoredShown = true;
    this.backdrop = new Backdrop(
      {
        sky: [swatch.green.light, cream],
        hills: [swatch.green.fill, swatch.teal.light],
        horizon: 0.74,
        clouds: 2,
        sun: false,
        seed: 61,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.tray.addChild(this.spotLayer);
    for (const slot of SLOTS) {
      const node = new Container();
      // A place a lifted card can be put; a touch on an empty slot says its heading.
      onTap(node, () => this.touchSlot(slot), { place: true, cooldown: 250 });
      this.slots[slot] = node;
    }
    const icon = new Graphics()
      .roundRect(-22, -36, 40, 48, 6)
      .fill(swatch.white.fill)
      .stroke({ width: 3, color: wood.line });
    for (const y of [-24, -14, -4]) icon.moveTo(-14, y).lineTo(10, y).stroke({ width: 3, color: wood.light });
    icon.moveTo(24, -12).lineTo(42, -12).stroke({ width: 6, color: wood.line, cap: 'round' });
    icon.poly([38, -22, 50, -12, 38, -2]).fill(wood.line);
    const word = label('Give', 26, ink);
    word.y = 32;
    word.eventMode = 'none';
    this.giveButton.addChild(new Graphics(), icon, word);
    this.giveButton.hitArea = new Rectangle(-55, -55, 110, 110);
    onTap(this.giveButton, () => void this.give(), { cooldown: 400 });
    const duck = pictureArt('duckling');
    this.duckling.addChild(duck);
    this.duckling.hitArea = new Rectangle(-60, -60, 120, 120);
    onTap(
      this.duckling,
      () => {
        if (!this.busy && !this.finished) void this.ask();
      },
      { cooldown: 500 },
    );
    ctx.stage.addChild(this.backdrop, this.book, this.page, this.tray, this.trip, this.duckling, this.glow);
  }

  get misses() {
    return this.pastMisses + this.tally.misses;
  }
  get hints() {
    return this.pastHints + this.tally.hints;
  }
  /** The page animal. */
  get animal() {
    return this.round.visits[this.index]?.animal;
  }
  private get layout(): WriteLayout {
    return writeLayout(this.view);
  }
  /** The card lifted by a tap and waiting for a place, if any. */
  get held(): number | null {
    const i = this.cards.findIndex((c) => c.drag.held);
    return i < 0 ? null : i;
  }

  start() {
    this.draw();
    void this.begin();
  }

  private async begin() {
    if (this.alive) void this.nextPage();
  }

  destroy() {
    this.alive = false;
    for (const c of this.cards) c.drag.destroy();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.draw();
  }

  update(dt: number) {
    this.clock += dt;
    // While a card is lifted by a tap, the cards already on the page let touches through to their slot, so a tap there
    // puts the lifted card in (a swap) rather than lifting the card that is there.
    const held = this.held;
    this.cards.forEach((c, i) => {
      c.node.eventMode = held !== null && held !== i && this.at[i] ? 'none' : 'static';
    });
    this.glow.clear();
    if (!this.tally.glow || this.busy || this.finished || !this.animal) return;
    const r = this.hintRect();
    if (r)
      this.glow
        .roundRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12, 22)
        .stroke({ width: 6 + Math.sin(this.clock * 5), color: swatch.yellow.fill });
  }

  private hintRect(): Rect | null {
    const l = this.layout;
    const h = writeHint(this.animal, this.round.visits[this.index].write!.tray, this.at, this.held);
    if (h.kind === 'give') return l.give;
    if (h.kind === 'slot') return l.slots[h.slot];
    if (h.kind === 'home') return l.cards[h.card];
    const n = this.cards[h.card]?.node;
    const w = l.cards[0].w;
    return n ? { x: n.x - w / 2, y: n.y - 50, w, h: 100 } : null;
  }

  /** The book, slots, Give, tray spots and Duckling, laid out from the view (a resize comes here too). */
  private draw() {
    const l = this.layout;
    this.book.removeChildren().forEach((c) => c.destroy({ children: true }));
    const art = bookArt(l.book.w, l.book.h);
    art.position.set(l.book.x, l.book.y);
    this.book.addChild(art);
    for (const slot of SLOTS) {
      const r = l.slots[slot];
      const node = this.slots[slot];
      node.removeChildren().forEach((c) => c.destroy({ children: true }));
      node.position.set(r.x + r.w / 2, r.y + r.h / 2);
      const bg = new Graphics()
        .roundRect(-r.w / 2, -r.h / 2 + 3, r.w, r.h - 6, 18)
        .fill(swatch.white.fill)
        .stroke({ width: 3, color: wood.light });
      const icon = rowIcon(slot);
      icon.scale.set(0.7);
      icon.position.set(-r.w / 2 + SLOT_HEAD / 2 + 2, -16);
      const head = label(HEADINGS[slot], 22, ink);
      head.position.set(-r.w / 2 + SLOT_HEAD / 2 + 2, 28);
      head.eventMode = 'none';
      const hole = dashed(r.w - SLOT_HEAD - 4, r.h, wood.light);
      hole.x = SLOT_HEAD / 2;
      node.addChild(bg, icon, head, hole);
      node.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      this.page.addChild(node);
    }
    const g = this.giveButton;
    g.position.set(l.give.x + l.give.w / 2, l.give.y + l.give.h / 2);
    (g.children[0] as Graphics)
      .clear()
      .roundRect(-55, -55, 110, 110, 20)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line });
    if (!g.parent || g.parent !== this.page) this.page.addChild(g);
    this.drawTitle();
    this.spotLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.spots = l.cards.map((r) => {
      const s = new Container();
      s.position.set(r.x + r.w / 2, r.y + r.h / 2);
      s.addChild(dashed(r.w, r.h, wood.line));
      s.hitArea = new Rectangle(-r.w / 2, -r.h / 2, r.w, r.h);
      // A place a lifted card can be put back: it goes home to the tray.
      onTap(s, () => {}, { place: true });
      return s;
    });
    this.spotLayer.addChild(...this.spots);
    if (!this.busy || this.index < 0) this.duckling.position.set(l.duckling.x, l.duckling.y);
    // A turned phone changes the card width: redraw each card's face to fit its new spot and slot.
    for (const c of this.cards) this.drawCard(c.node, c.card);
    this.placeCards(false);
  }

  private drawTitle() {
    this.page.children.filter((c) => c.label === 'title').forEach((c) => c.destroy({ children: true }));
    if (!this.animal) return;
    const l = this.layout;
    const t = new Container({ label: 'title' });
    const title = label(ANIMALS[this.animal].title, 40, ink);
    title.position.set(l.book.x + 96 + title.width / 2, l.book.y + 42);
    const face = animalArt(this.animal, 56);
    face.position.set(l.book.x + l.book.w - 70, l.book.y + 62);
    t.addChild(title, face);
    t.eventMode = 'none';
    this.page.addChild(t);
  }

  /** A card's face at the layout's card width: its background (child 0) and its sentence (child 1), redrawn on resize. */
  private drawCard(node: Container, card: Card) {
    node.removeChildren().forEach((c) => c.destroy({ children: true }));
    const w = this.layout.cards[0].w;
    node.addChild(
      new Graphics()
        .roundRect(-w / 2, -47, w, 94, 16)
        .fill(swatch.white.fill)
        .stroke({ width: 4, color: wood.line }),
    );
    const text = caption(lineOf(card), w - 36);
    text.x = -w / 2 + 18;
    node.addChild(text);
    node.hitArea = new Rectangle(-w / 2, -50, w, 100);
  }

  /** Where card `i` rests now: in its slot (to the right of the heading) or on its tray spot. */
  private restOf(i: number) {
    const l = this.layout;
    const slot = this.at[i];
    if (!slot) {
      const r = l.cards[i];
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    }
    const r = l.slots[slot];
    return { x: r.x + SLOT_HEAD + (r.w - SLOT_HEAD) / 2, y: r.y + r.h / 2 };
  }

  private placeCards(animate: boolean) {
    this.cards.forEach((c, i) => {
      const to = this.restOf(i);
      c.drag.home = to;
      if (c.drag.dragging) return;
      if (animate) void this.ctx.tw.to(c.node, to, { duration: 0.3, ease: ease.outBack });
      else c.node.position.set(to.x, to.y);
    });
  }

  /** The next page: a fresh tray of five cards and Duckling's ask. */
  private async nextPage() {
    if (!this.alive) return;
    this.busy = true;
    this.index++;
    this.pastMisses += this.tally.misses;
    this.pastHints += this.tally.hints;
    this.tally = new VisitTally();
    for (const c of this.cards.splice(0)) {
      c.drag.destroy();
      c.node.destroy({ children: true });
    }
    if (this.index >= this.round.visits.length) return void this.finale();
    const tray = this.round.visits[this.index].write!.tray;
    this.at = tray.map(() => null);
    this.cards = tray.map((card, i) => {
      const node = new Container();
      this.drawCard(node, card);
      const drag = draggable(node, this.ctx.tw, {
        tapToPlace: true,
        onPick: () => {
          sfx.tick();
          // Lifting a card reads it: reading is free.
          if (!this.busy) void this.ctx.say('lookitup.say', { text: lineOf(card) });
        },
        onCancel: () => this.placeCards(true),
        onDrop: (x, y) => this.dropped(i, x, y),
      });
      this.tray.addChild(node);
      return { card, node, drag };
    });
    this.drawTitle();
    this.placeCards(false);
    // After a page that worked, Duckling walks back from the trip to wait beside the new page.
    this.duckling.rotation = 0;
    void this.walk(this.duckling, this.layout.duckling);
    for (const c of this.cards) {
      c.node.alpha = 0;
      void this.ctx.tw.to(c.node, { alpha: 1 }, { duration: 0.3 });
    }
    await this.ask();
    if (!this.alive || this.finished) return;
    // The instruction names this page's animal, so the pet repeats the page she is on.
    await this.ctx.instruct('lookitup.instruct.write', { kind: ANIMALS[this.animal].kind });
    if (!this.alive || this.finished) return;
    for (const c of this.cards) c.node.alpha = 1;
    this.busy = false;
  }

  private ask() {
    const title = ANIMALS[this.animal].title;
    return this.ctx.say('lookitup.write.ask', { title });
  }

  /** An empty slot says its heading; a lifted card is put there by the drag helper first. Free. */
  private touchSlot(slot: Slot) {
    if (this.busy || this.finished || this.held !== null) return;
    if (inSlot(this.round.visits[this.index].write!.tray, this.at, slot)) return;
    sfx.pop(2);
    void this.ctx.say('lookitup.say', { text: `${HEADINGS[slot]}.` });
  }

  /** A card let go: on a slot it goes there (a card already there goes back to the tray); anywhere else it goes home. */
  private dropped(i: number, x: number, y: number): boolean {
    if (this.busy || this.finished) {
      this.placeCards(true);
      return true;
    }
    const l = this.layout;
    const { where, eats } = l.slots;
    const inX = x >= where.x - 30 && x <= where.x + where.w + 30;
    const inY = y >= where.y - 40 && y <= eats.y + eats.h + 40;
    const to: Slot | null = inX && inY ? (y < where.y + where.h ? 'where' : 'eats') : null;
    if (to || this.at[i]) sfx.pop(to ? 3 : 1);
    this.at = place(this.at, i, to);
    this.placeCards(true);
    return true;
  }

  /** Give: Duckling takes the page and does what it says, stopping at the first line that does not lead to a snack. */
  private async give() {
    if (this.busy || this.finished || this.index < 0) return;
    this.busy = true;
    this.cards.forEach((c) => c.drag.cancel());
    sfx.pop(4);
    const tray = this.round.visits[this.index].write!.tray;
    await this.useThePage(readPage(this.animal, tray, this.at));
  }

  /** Duckling's trip: the place, the animal there, then the food, as far as the page leads. */
  private async useThePage(reading: Reading, supported = false) {
    const l = this.layout;
    const T = l.trip;
    const animal = this.animal;
    const tray = this.round.visits[this.index].write!.tray;
    for (const c of this.cards) c.drag.enabled = false;
    if (l.overTray)
      for (const [i, c] of this.cards.entries())
        if (!this.at[i]) void this.ctx.tw.to(c.node, { alpha: 0 }, { duration: 0.2 });
    const d = this.duckling;
    const start = { x: T.x + 80, y: T.y + T.h - 70 };
    const spot = { x: T.x + T.w - 110, y: T.y + T.h - 90 };
    await this.walk(d, start);
    if (!this.alive) return;
    const stop = reading.kind === 'right' ? null : reading.slot;
    let found: Container | null = null;
    if (stop !== 'where') {
      // The Where line is the page animal's: Duckling walks to its place, where the animal waits and waves.
      const where = inSlot(tray, this.at, 'where')!;
      this.tripPicture(cardPicture(where), spot);
      found = animalArt(animal, 120);
      found.position.set(spot.x + 10, spot.y - 50);
      found.alpha = 0;
      this.trip.addChild(found);
      await this.walk(d, { x: spot.x - 120, y: spot.y + 10 });
      if (!this.alive) return;
      await this.ctx.tw.to(found, { alpha: 1 }, { duration: 0.25 });
      if (!this.alive) return;
      await this.wave(found);
      if (!this.alive) return;
    }
    if (reading.kind === 'right') {
      const eats = inSlot(tray, this.at, 'eats')!;
      const food = this.tripPicture(cardPicture(eats), { x: d.x, y: d.y - 90 });
      await this.ctx.tw.to(
        food,
        { x: found!.x - 40, y: found!.y - 60 },
        { duration: 0.5, ease: ease.inOutSine },
      );
      if (!this.alive) return;
      food.visible = false;
      await this.ctx.tw.to(found!.scale, { x: 1.12, y: 0.9 }, { duration: 0.12 });
      await this.ctx.tw.to(found!.scale, { x: 1, y: 1 }, { duration: 0.12 });
      if (!this.alive) return;
      await this.hop(d);
      if (!this.alive) return;
      sfx.tada();
      this.ctx.particles.burst(found!.x, found!.y - 60, {
        colors: [swatch.yellow.fill, swatch.white.fill],
        count: 10,
        speed: [60, 140],
        gravity: 200,
        size: [0.2, 0.35],
      });
      this.tally.glow = false;
      await this.ctx.say('lookitup.write.right', {
        title: ANIMALS[animal].title,
        word: PICTURE_WORDS[cardPicture(eats)],
      });
      if (!this.alive) return;
      this.clearTrip();
      return void this.nextPage();
    }
    const help = await this.react(reading, spot, found, supported);
    if (!this.alive) return;
    this.clearTrip();
    await this.walk(d, l.duckling);
    if (!this.alive) return;
    // Set, not tweened: a card picked up at once kills its own tweens, which would leave it half faded.
    for (const c of this.cards) {
      c.drag.enabled = true;
      c.node.alpha = 1;
    }
    if (help) return void this.supported();
    this.busy = false;
  }

  /** Where Duckling stopped: it asks (free), or follows another animal's line (a miss). True when the pet now helps. */
  private async react(
    reading: Exclude<Reading, { kind: 'right' }>,
    spot: { x: number; y: number },
    found: Container | null,
    supported: boolean,
  ): Promise<boolean> {
    const d = this.duckling;
    const a = ANIMALS[this.animal];
    if (reading.kind === 'missing') {
      await this.tilt(d);
      if (!this.alive) return false;
      await this.ctx.say(`lookitup.write.missing.${reading.slot}`, { title: a.title });
      return false;
    }
    if (reading.kind === 'unhelpful') {
      await this.tilt(d);
      if (!this.alive) return false;
      await this.ctx.say(`lookitup.write.unhelpful.${reading.slot}`, { kind: a.kind });
      return false;
    }
    const { card, slot } = reading;
    const after = supported ? { firstGlow: false, help: false } : this.tally.wrong(cardPicture(card));
    const owner = ANIMALS[card.animal].kind;
    const word = wordOf(cardPicture(card));
    sfx.boing();
    if (card.row !== slot) {
      // A line of the other row under this heading: Duckling cannot use it, and it is about someone else.
      await this.tilt(d);
      if (!this.alive) return false;
      await this.ctx.say('lookitup.write.miss.topic', { owner, kind: a.kind });
    } else if (slot === 'where') {
      // Duckling follows the line to that place; the page animal is not there.
      this.tripPicture(cardPicture(card), spot);
      await this.walk(d, { x: spot.x - 120, y: spot.y + 10 });
      if (!this.alive) return false;
      await this.tilt(d);
      if (!this.alive) return false;
      await this.ctx.say('lookitup.write.miss.where', { title: a.title, word, owner });
    } else {
      // Duckling brings that food; the page animal shakes its head.
      const food = this.tripPicture(cardPicture(card), { x: d.x, y: d.y - 90 });
      if (found)
        await this.ctx.tw.to(
          food,
          { x: found.x - 50, y: found.y - 40 },
          { duration: 0.5, ease: ease.inOutSine },
        );
      if (!this.alive) return false;
      if (found) await this.shake(found);
      if (!this.alive) return false;
      await this.ctx.say('lookitup.write.miss.eats', { title: a.title, word, owner });
    }
    return after.help;
  }

  /**
   * After `HELP_AFTER` uses of another animal's line, the pet puts the two right lines on the page, reads them, and
   * Duckling makes the trip: no more misses.
   */
  private async supported() {
    this.busy = true;
    const tray = this.round.visits[this.index].write!.tray;
    this.at = acceptedPlacement(this.animal, tray);
    this.placeCards(true);
    for (const slot of SLOTS) {
      await this.ctx.say('lookitup.say', { text: lineOf(inSlot(tray, this.at, slot)!) });
      if (!this.alive) return;
    }
    await this.useThePage(readPage(this.animal, tray, this.at), true);
  }

  private tripPicture(pic: Picture, at: { x: number; y: number }): Container {
    const p = pictureArt(pic);
    p.position.set(at.x, at.y);
    this.trip.addChild(p);
    return p;
  }

  private clearTrip() {
    this.trip.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  private walk(n: Container, to: { x: number; y: number }) {
    const far = Math.hypot(to.x - n.x, to.y - n.y);
    return this.ctx.tw.to(n, to, { duration: Math.min(0.9, 0.25 + far / 900), ease: ease.inOutSine });
  }

  private async tilt(n: Container) {
    await this.ctx.tw.to(n, { rotation: 0.25 }, { duration: 0.15 });
    if (this.alive) await this.ctx.tw.to(n, { rotation: 0 }, { duration: 0.2 });
  }

  private async shake(n: Container) {
    for (const r of [0.08, -0.08, 0]) await this.ctx.tw.to(n, { rotation: r }, { duration: 0.08 });
  }

  private async wave(n: Container) {
    for (const r of [-0.1, 0.1, 0]) await this.ctx.tw.to(n, { rotation: r }, { duration: 0.12 });
  }

  private async hop(n: Container) {
    await this.ctx.tw.to(n, { y: n.y - 30 }, { duration: 0.15, ease: ease.inOutSine });
    if (this.alive) await this.ctx.tw.to(n, { y: n.y + 30 }, { duration: 0.15, ease: ease.inOutSine });
  }

  /** The pause sheet's Show a hint: the glow, and the same single hint for this page. */
  askForHint() {
    if (this.busy || this.finished || this.index < 0) return;
    this.tally.hint();
  }

  /** Guided first play points at the next move toward the accepted page. */
  showMove(): TouchIntent | null {
    return this.nextMove();
  }

  /**
   * The ghost finger. The demonstration first puts the Baby line under Where and taps Give, so Duckling asks; then it
   * moves the right Where and Eats lines and taps Give again.
   */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.index < 0) return null;
    if (this.ctx.demo && !this.demoGave) {
      const baby = this.cards.findIndex((c) => c.card.animal === this.animal && c.card.row === 'baby');
      if (this.at[baby] !== 'where')
        return { drag: { on: this.cards[baby].node }, to: { on: this.slots.where } };
      this.demoGave = true;
      return { tap: { on: this.giveButton } };
    }
    return this.nextMove();
  }

  private nextMove(): TouchIntent | null {
    if (this.busy || this.finished || this.index < 0) return null;
    const move = writeTouch(this.animal, this.round.visits[this.index].write!.tray, this.at);
    if ('give' in move) return { tap: { on: this.giveButton } };
    const to = move.to ? this.slots[move.to] : this.spots[move.card];
    return { drag: { on: this.cards[move.card].node }, to: { on: to, x: move.to ? SLOT_HEAD / 2 : 0 } };
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.tally.glow = false;
    sfx.tada();
    await this.ctx.say('lookitup.write.done', { count: this.round.visits.length });
    if (!this.alive) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}
