import { Container, Graphics, Rectangle } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  badgeArt,
  bookArt,
  cardArt,
  chevronArt,
  dropArt,
  landArt,
  leafArt,
  paintCard,
  postcardArt,
  ringArt,
  stripCard,
  sunArt,
  TRUNK,
} from './art';
import { BOOK, CARD_H, CARD_W, LEAF, STRIP_STEP, journeyLayout, stripRoom, type Layout } from './layout';
import {
  maxCards,
  PLACES,
  STATE,
  TREE_PLACES,
  throughTree,
  canFinish,
  enough,
  here,
  hint4,
  hintFor,
  isLawful,
  makeRound,
  moveTo,
  moves,
  offer,
  offer4,
  partsAt,
  planFor,
  routeOf,
  step,
  type Choice,
  type Driver,
  type Journey,
  type Place,
  type Plan,
  type Process,
  type Round,
} from './logic';
import { HINT, LONG, SHORT, SPOKEN, stayLine } from './lines';
import { FirstWay, outlineFrom } from './two-ways';
import { SunsetSort } from './sunset';

/** Each level's authored first round leads its first round of a session. */
const authoredShown = new Set<number>();

const MOVE_TIME = 1.5;

function driverOf(c: Choice): Driver | 'stay' | null {
  if (c.kind === 'move') return c.driver;
  return c.kind === 'stay' ? 'stay' : null;
}

class DropsJourney implements Game {
  readonly plan: Plan;
  readonly round: Round;
  journey: Journey;
  cards: Choice[] = [];
  /** Can't-go cards already tried at this stop (greyed, still on screen). */
  readonly tried = new Set<number>();
  misses = 0;
  hints = 0;
  /** The causal glow (level 3, after two misses in the round): every lawful card glows with its driver's badge. */
  glowOn = false;
  /** The card the requested hint points at, until the next stop. */
  pointing: number | null = null;
  busy = false;
  finished = false;
  replaying = false;
  /** Level 4: the first trip, once it has reached the postcard; the trip in progress is then the second. */
  firstTrip: Journey | null = null;
  readonly cardNodes: Container[] = [];
  readonly book: Container;
  readonly leaf: Container;
  private readonly cardBacks: Graphics[] = [];
  private readonly badges: Container[] = [];
  private layoutNow: Layout;
  private clock = 0;
  private saidVapour = false;
  private saidEnough = false;
  private reached = false;
  private readonly backdrop: Backdrop;
  private land: Graphics;
  private readonly sun: Container;
  private readonly rings = new Container();
  private readonly cardLayer = new Container();
  private readonly strip = new Container();
  private readonly firstWay = new FirstWay();
  private readonly glowRing = new Graphics();
  /** Level 6's uptake: small drops climbing inside the trunk behind the drop. */
  private readonly sap = new Graphics();
  /** The places with a ring: level 6 adds the tree. */
  private readonly ringPlaces: readonly Place[];
  /** Level 6: a hint asked after the finish has already pointed at the leaf (counted once). */
  private leafHinted = false;
  private readonly chevron = chevronArt();
  private readonly dropNode = new Container();
  private readonly postcard: Container | null;
  /** The drop's flight in progress: a curve from a to b over c, at t. */
  private readonly authoredFirstStop: boolean;
  private flight: {
    ax: number;
    ay: number;
    bx: number;
    by: number;
    cx: number;
    cy: number;
    t: number;
    /** Level 6's uptake: sap drops follow the drop up the trunk. */
    sap?: true;
  } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    const first = ctx.demo || !authoredShown.has(this.plan.level);
    if (first && !ctx.demo) authoredShown.add(this.plan.level);
    this.round = makeRound(this.plan.level, ctx.rng, first);
    this.authoredFirstStop = first;
    this.journey = { start: this.round.start, stops: [] };
    this.backdrop = new Backdrop(
      {
        sky: [0xcfeaff, 0xfff6e0],
        hills: [0xd6efc8, 0xc5e7a8],
        horizon: 0.9,
        clouds: 0,
        sun: false,
        seed: 151,
      },
      ctx.view,
    );
    this.layoutNow = this.layoutFor(ctx.view)!;
    this.land = landArt(this.layoutNow);
    this.sun = sunArt();
    this.book = bookArt(BOOK);
    this.book.hitArea = new Rectangle(-BOOK / 2, -BOOK / 2, BOOK, BOOK);
    onTap(this.book, () => this.tapBook());
    this.leaf = leafArt(LEAF);
    this.leaf.hitArea = new Rectangle(-LEAF / 2, -LEAF / 2, LEAF, LEAF);
    this.leaf.visible = false;
    onTap(this.leaf, () => this.tapLeaf());
    this.postcard = this.round.goal ? postcardArt(this.round.goal, frogArt(), LEAF) : null;
    if (this.postcard && this.plan.level === 6) {
      // Through the tree and out into the air: the sun's badge on the tree's postcard.
      const b = badgeArt('warm', 34);
      b.position.set(LEAF / 2 - 22, -LEAF / 2 + 22);
      this.postcard.addChild(b);
    }
    if (this.postcard) this.postcard.eventMode = 'none';
    this.ringPlaces = this.plan.level === 6 ? TREE_PLACES : PLACES;
    for (const n of [
      this.land,
      this.sun,
      this.rings,
      this.strip,
      this.glowRing,
      this.chevron,
      this.dropNode,
      this.sap,
    ])
      n.eventMode = 'none';
    this.chevron.visible = false;
    ctx.stage.addChild(
      this.backdrop,
      this.land,
      this.sun,
      this.rings,
      this.strip,
      this.firstWay,
      this.book,
      this.leaf,
      this.cardLayer,
      this.glowRing,
      this.chevron,
      this.sap,
      this.dropNode,
    );
    if (this.postcard) ctx.stage.addChild(this.postcard);
    for (let i = 0; i < this.ringPlaces.length; i++) this.rings.addChild(ringArt());
    this.setLook(STATE[this.round.start]);
    this.dealCards();
    this.resize(ctx.view);
  }

  /** What a scripted play reads. */
  get state() {
    return {
      level: this.plan.level,
      start: this.round.start,
      goal: this.round.goal,
      at: here(this.journey),
      stops: this.journey.stops.length,
      moves: moves(this.journey),
      cards: this.cards.map((c) => (c.kind === 'stay' ? 'stay' : c.kind === 'cant' ? `cant:${c.to}` : c.to)),
      tried: [...this.tried],
      first: this.firstTrip ? routeOf(this.firstTrip) : null,
      misses: this.misses,
      hints: this.hints,
      glowOn: this.glowOn,
      pointing: this.pointing,
      canFinish: this.canFinish,
      leaf: this.leaf.visible,
      busy: this.busy,
      replaying: this.replaying,
      finished: this.finished,
    };
  }

  /** Level 2 stays finishable once the drop has reached the postcard's place, even if it wanders on. */
  get canFinish() {
    return this.reached || canFinish(this.round, this.journey, this.first);
  }

  /** Level 4's first route, once kept. */
  private get first() {
    return this.firstTrip ? routeOf(this.firstTrip) : null;
  }

  private layoutFor(view: View) {
    return journeyLayout(view, maxCards(this.plan.level), this.plan.level === 4, this.plan.level === 6);
  }

  start() {
    void this.instruct();
  }

  private instruct() {
    const p = this.plan.level;
    const place = { place: SPOKEN[this.round.goal ?? 'sea'] };
    if (p === 4) return this.ctx.instruct(this.firstTrip ? 'drop.another' : 'drop.instruct.4', place);
    if (p === 6) return this.ctx.instruct('drop.tree.instruct');
    return p === 2
      ? this.ctx.instruct('drop.instruct.2', place)
      : this.ctx.instruct(p === 1 ? 'drop.instruct.1' : 'drop.instruct.3');
  }

  destroy() {
    this.finished = true;
    this.flight = null;
    this.ctx.tw.kill(this.dropNode);
    this.ctx.tw.kill(this.sun.scale);
    for (const n of this.cardNodes) this.ctx.tw.kill(n.scale);
  }

  // ---- cards ----

  private dealCards() {
    const from = here(this.journey);
    this.cards =
      this.round.level === 4
        ? offer4(routeOf(this.journey), this.round.goal!, this.first)
        : offer(
            this.plan.level,
            from,
            this.ctx.rng,
            this.authoredFirstStop && this.journey.stops.length === 0,
          );
    this.tried.clear();
    this.pointing = null;
    this.cardLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.cardNodes.length = 0;
    this.cardBacks.length = 0;
    this.badges.length = 0;
    this.cards.forEach((c, i) => {
      const { node, back } = cardArt(c.kind === 'stay' ? 'stay' : c.to, CARD_W, CARD_H);
      node.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
      onTap(node, () => this.tapCard(i));
      const d = driverOf(c);
      const badge = d ? badgeArt(d, 40) : new Container();
      badge.position.set(CARD_W / 2 - 24, -CARD_H / 2 + 24);
      badge.visible = this.glowOn;
      node.addChild(badge);
      this.cardLayer.addChild(node);
      this.cardNodes.push(node);
      this.cardBacks.push(back);
      this.badges.push(badge);
    });
    this.placeCards();
  }

  private placeCards() {
    const l = journeyLayout(this.ctx.view, this.cards.length) ?? this.layoutNow;
    this.cardNodes.forEach((n, i) => n.position.set(l.cards[i].x, l.cards[i].y));
  }

  private tapCard(i: number) {
    if (this.busy || this.finished || this.replaying) return;
    const node = this.cardNodes[i];
    if (!node || this.tried.has(i)) return;
    this.ctx.tw.kill(node.scale);
    node.scale.set(0.92);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.22, ease: ease.outBack });
    const c = this.cards[i];
    const r = step(this.journey, c);
    if ('wrong' in r) {
      void this.cantGo(i, c as Extract<Choice, { kind: 'cant' }>);
      return;
    }
    void this.travel(c, r.journey);
  }

  private async cantGo(i: number, c: Extract<Choice, { kind: 'cant' }>) {
    this.busy = true;
    this.misses++;
    this.tried.add(i);
    paintCard(this.cardBacks[i], CARD_W, CARD_H, true);
    this.cardNodes[i].alpha = 0.6;
    if (this.pointing === i) this.pointing = null;
    // A short try: the drop starts up the slope and slides back.
    const from = this.layoutNow.places[here(this.journey)],
      to = this.layoutNow.places[c.to];
    const sx = this.dropNode.x,
      sy = this.dropNode.y;
    await this.ctx.tw.to(
      this.dropNode,
      { x: sx + (to.x - from.x) * 0.25, y: sy + (to.y - from.y) * 0.25 },
      { duration: 0.45, ease: ease.outQuad },
    );
    if (this.finished) return;
    sfx.boing();
    await this.ctx.tw.to(this.dropNode, { x: sx, y: sy }, { duration: 0.4, ease: ease.outBack });
    if (this.finished) return;
    this.busy = false;
    await this.ctx.say('drop.uphill');
    if (this.finished) return;
    if (this.misses >= 2 && !this.glowOn) {
      this.glowOn = true;
      this.hints++;
      for (const b of this.badges) b.visible = true;
      await this.ctx.say('drop.glow');
    }
  }

  // ---- moving ----

  private setLook(look: Parameters<typeof dropArt>[0]) {
    this.dropNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.dropNode.addChild(dropArt(look));
  }

  /** Play one stop: the drop moves (or rests), the strip grows, the pet says the line. */
  private async travel(c: Choice, next: Journey) {
    this.busy = true;
    this.pointing = null;
    const from = here(this.journey);
    this.journey = next;
    const stop = next.stops[next.stops.length - 1];
    this.addStrip(stop.place, driverOf(c));
    const line =
      c.kind === 'move' ? (this.plan.level === 3 ? LONG[c.process] : SHORT[c.process]) : stayLine(from);
    const said = this.ctx.say(line);
    if (c.kind === 'move') {
      if (c.driver === 'warm' && c.to === 'cloud' && !this.saidVapour) {
        this.saidVapour = true;
        void said.then(() => (this.finished ? undefined : this.ctx.say('drop.vapour')));
      }
      await this.animateMove(from, c.to, c.process, c.driver, MOVE_TIME);
    } else {
      sfx.marimba(0, 0.3);
      await this.ctx.tw.to(this.dropNode.scale, { x: 1.12, y: 0.9 }, { duration: 0.35, ease: ease.outQuad });
      if (this.finished) return;
      await this.ctx.tw.to(this.dropNode.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    }
    if (this.finished) return;
    await this.afterStop(said);
  }

  private async animateMove(from: Place, to: Place, process: Process, driver: Driver, time: number) {
    const l = this.layoutNow;
    const a = l.places[from],
      b = l.places[to];
    const rising = driver === 'warm' && to === 'cloud';
    const uptake = process === 'uptake';
    this.setLook(
      rising
        ? 'vapour'
        : process === 'snowfall'
          ? 'ice'
          : process === 'melt'
            ? 'liquid'
            : STATE[from] === 'cloud'
              ? 'liquid'
              : STATE[from],
    );
    if (driver === 'warm') {
      this.ctx.tw.kill(this.sun.scale);
      this.sun.scale.set(1.25);
      void this.ctx.tw.to(this.sun.scale, { x: 1, y: 1 }, { duration: time, ease: ease.outQuad });
    }
    this.chevron.visible = (driver !== 'warm' && !uptake) || process === 'melt';
    this.notes(
      uptake ? 'roots' : rising || process === 'sublimate' ? 'up' : process === 'snowfall' ? 'chime' : 'down',
      time,
    );
    if (uptake) {
      // Into the roots, then up inside the trunk to the leaves: smaller, with sap drops following.
      this.ctx.tw.kill(this.dropNode.scale);
      this.dropNode.scale.set(0.6);
      this.flight = {
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        cx: b.x,
        cy: b.y + TRUNK.bottom + 60,
        t: 0,
        sap: true,
      };
      await this.ctx.tw.to(this.flight, { t: 1 }, { duration: time, ease: ease.inOutSine });
      if (this.finished) return;
      this.flight = null;
      this.sap.clear();
      this.dropNode.scale.set(1);
      this.dropNode.position.set(b.x, b.y);
      this.setLook(STATE[to]);
      return;
    }
    const midX = (a.x + b.x) / 2,
      midY = Math.min(a.y, b.y) - (rising ? 40 : 10);
    this.flight = {
      ax: a.x,
      ay: a.y,
      bx: b.x,
      by: b.y,
      cx: rising ? a.x : midX,
      cy: rising
        ? midY
        : process === 'flow' || process === 'melt' || process === 'seep'
          ? (a.y + b.y) / 2 + 30
          : midY,
      t: 0,
    };
    await this.ctx.tw.to(this.flight, { t: 1 }, { duration: time, ease: ease.inOutSine });
    if (this.finished) return;
    this.flight = null;
    this.chevron.visible = false;
    this.dropNode.position.set(b.x, b.y);
    this.setLook(STATE[to]);
  }

  /** `roots` is the tree's uptake: a short soft rising run, quieter than the evaporate run. */
  private notes(kind: 'up' | 'down' | 'chime' | 'roots', time: number) {
    const steps =
      kind === 'up' ? [2, 4, 6, 8] : kind === 'down' ? [8, 6, 4, 2] : kind === 'roots' ? [2, 3, 4] : [10, 12];
    steps.forEach((s, k) => {
      void this.ctx.tw.wait((k * time) / (steps.length + 1)).then(() => {
        if (this.finished) return;
        if (kind === 'chime') sfx.bell(s, 0.2);
        else sfx.pluck(s, kind === 'roots' ? 0.14 : 0.25);
      });
    });
  }

  /** `said` is the stop's own line: the postcard, a repeated request or the leaf line waits for it rather than cut it off. */
  private async afterStop(said: Promise<void>) {
    if (this.round.level === 4 && here(this.journey) === this.round.goal) return this.arrived(said);
    let justThrough = false;
    if ((this.round.level === 2 || this.round.level === 6) && !this.reached && this.canFinish) {
      this.reached = true;
      justThrough = this.round.level === 6;
      this.cheer();
      if (this.postcard) this.postcard.visible = false;
    }
    this.leaf.visible = this.canFinish;
    this.dealCards();
    this.busy = false;
    const stops = this.journey.stops.length;
    await said;
    // She may already have tapped on to another stop; that stop speaks for itself.
    if (this.finished || this.journey.stops.length !== stops) return;
    if (
      this.reached &&
      this.round.level === 2 &&
      this.journey.stops.length &&
      here(this.journey) === this.round.goal
    ) {
      await this.ctx.say('drop.postcard', { place: SPOKEN[this.round.goal!] });
    } else if (justThrough) {
      await this.ctx.say('drop.tree.done');
    } else if (
      this.round.level === 6 &&
      !this.reached &&
      !this.journey.stops.some((s) => s.place === 'tree') &&
      this.journey.stops.length % 4 === 0
    ) {
      // Every fourth stop without the tree, the pet repeats the request (not a hint).
      await this.instruct();
    } else if (this.round.level === 2 && !this.reached && this.journey.stops.length % 4 === 0) {
      // A long wander: the postcard stays pinned and the pet repeats the request.
      await this.instruct();
    }
    if (this.finished) return;
    if (!this.saidEnough && enough(this.round, this.journey)) {
      this.saidEnough = true;
      await this.ctx.say('drop.done');
    }
  }

  private cheer() {
    sfx.bell(7, 0.3);
    this.ctx.particles.burst(this.dropNode.x, this.dropNode.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.blue.fill, 0xffffff],
      count: 16,
      speed: [100, 240],
      gravity: 300,
      life: [0.4, 0.8],
    });
  }

  /**
   * Level 4, the drop at the postcard's place. After the first trip: the friend cheers, the trip lifts into the first
   * way's strip and the drop turns back to the start for a different way. After the second: both strips, the gold
   * outline where they part, the pet's line, then the leaf. Busy throughout, so nothing is tapped mid-change.
   */
  private async arrived(said: Promise<void>) {
    const place = { place: SPOKEN[this.round.goal!] };
    this.cheer();
    this.dealCards();
    if (!this.firstTrip) {
      await said;
      if (this.finished) return;
      await this.ctx.say('drop.postcard', place);
      if (this.finished) return;
      this.firstTrip = this.journey;
      this.firstWay.show(this.firstTrip, this.layoutNow.firstStrip!);
      sfx.whoosh();
      this.newTrip();
      this.busy = false;
      await this.instruct();
      return;
    }
    this.reached = true;
    if (this.postcard) this.postcard.visible = false;
    outlineFrom(this.strip, partsAt(this.first!, routeOf(this.journey)));
    await said;
    if (this.finished) return;
    await this.ctx.say('drop.twoways', place);
    if (this.finished) return;
    this.leaf.visible = true;
    this.busy = false;
  }

  /** The drop back at the start with an empty strip (a page turn, not a move). */
  private newTrip() {
    this.journey = { start: this.round.start, stops: [] };
    this.strip.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.layoutStrip();
    const p = this.layoutNow.places[this.round.start];
    this.dropNode.position.set(p.x, p.y);
    this.setLook(STATE[this.round.start]);
    this.dealCards();
  }

  private addStrip(place: Place, badge: Driver | 'stay' | null) {
    this.strip.addChild(stripCard(place, badge));
    this.layoutStrip();
  }

  /** At most six stops show; older ones slide off the left. The start leads the strip without a badge. */
  private layoutStrip() {
    const s = this.layoutNow.strip;
    const kids = this.strip.children;
    if (kids.length === 0) this.strip.addChild(stripCard(this.journey.start, null));
    const first = Math.max(0, kids.length - stripRoom(s));
    kids.forEach((k, i) => {
      k.visible = i >= first;
      k.position.set(s.x - s.w / 2 + STRIP_STEP / 2 + (i - first) * STRIP_STEP, s.y);
    });
  }

  // ---- the book and the leaf ----

  private async tapBook() {
    // Level 4 replays the first way, then the second (so far).
    const trips = [this.firstTrip, this.journey].filter((j): j is Journey => !!j && j.stops.length > 0);
    if (this.busy || this.finished || this.replaying || trips.length === 0) return;
    this.replaying = true;
    this.pointing = null;
    const l = this.layoutNow;
    for (const trip of trips) {
      sfx.whoosh();
      this.dropNode.position.set(l.places[trip.start].x, l.places[trip.start].y);
      this.setLook(STATE[trip.start]);
      let at = trip.start;
      for (const s of trip.stops) {
        if (this.finished) return;
        if (s.via === 'stay') {
          await this.ctx.say(stayLine(at));
        } else {
          const m = moveTo(at, s.place)!;
          await Promise.all([
            this.animateMove(at, s.place, m.process, m.driver, MOVE_TIME / 2),
            this.ctx.say(LONG[m.process]),
          ]);
        }
        at = s.place;
      }
    }
    if (this.finished) return;
    // Back where the trip in progress is (the start, if the second way has not begun).
    const now = l.places[here(this.journey)];
    this.dropNode.position.set(now.x, now.y);
    this.setLook(STATE[here(this.journey)]);
    this.replaying = false;
  }

  private tapLeaf() {
    if (this.finished || this.busy || this.replaying || !this.canFinish) return;
    this.finished = true;
    sfx.tada();
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // ---- help ----

  readonly hintLabel = 'Show me';

  askForHint() {
    if (this.busy || this.finished || this.replaying || !this.cards.length) return;
    if (this.round.level === 6 && this.canFinish) {
      // Through the tree already: the hint is the leaf.
      if (!this.leafHinted) this.hints++;
      this.leafHinted = true;
      this.saidEnough = true;
      this.pointing = null;
      void this.ctx.say('drop.tree.done');
      return;
    }
    const i = this.hintCard();
    if (this.pointing !== i) this.hints++;
    this.pointing = i;
    const c = this.cards[i];
    void this.ctx.say(HINT[c.kind === 'move' ? c.process : 'stay']);
  }

  private hintCard() {
    return this.round.level === 4
      ? hint4(routeOf(this.journey), this.round.goal!, this.first, this.cards)
      : hintFor(this.round, here(this.journey), this.cards, this.tried, throughTree(this.journey));
  }

  restart() {
    if (this.finished) return;
    const go = () => {
      if (this.finished) return;
      if (this.busy || this.replaying) {
        void this.ctx.tw.wait(0.2).then(go);
        return;
      }
      // Starting over at level 4 starts both ways over.
      this.firstTrip = null;
      this.firstWay.clear();
      this.reached = false;
      this.saidEnough = false;
      this.leafHinted = false;
      this.leaf.visible = false;
      if (this.postcard) this.postcard.visible = true;
      this.newTrip();
    };
    go();
  }

  // ---- shell hooks ----

  resize(view: View) {
    const l = (this.layoutNow = this.layoutFor(view) ?? this.layoutNow);
    this.backdrop.resize(view);
    const old = this.land;
    this.land = landArt(l);
    this.land.eventMode = 'none';
    this.ctx.stage.addChildAt(this.land, this.ctx.stage.getChildIndex(old));
    old.destroy();
    this.sun.position.set(l.sun.x, l.sun.y);
    this.ringPlaces.forEach((p, i) => this.rings.children[i].position.set(l.places[p].x, l.places[p].y));
    if (!this.flight) {
      const p = l.places[here(this.journey)];
      this.dropNode.position.set(p.x, p.y);
    }
    this.book.position.set(l.book.x, l.book.y);
    this.leaf.position.set(l.leaf.x, l.leaf.y);
    this.postcard?.position.set(l.postcard.x, l.postcard.y);
    this.layoutStrip();
    if (l.firstStrip) this.firstWay.place(l.firstStrip);
    this.placeCards();
  }

  update(dt: number) {
    this.clock += dt;
    const f = this.flight;
    if (f) {
      const t = f.t,
        u = 1 - t;
      this.dropNode.position.set(
        u * u * f.ax + 2 * u * t * f.cx + t * t * f.bx,
        u * u * f.ay + 2 * u * t * f.cy + t * t * f.by,
      );
      this.chevron.position.set(this.dropNode.x, this.dropNode.y + 58);
      if (f.sap) {
        // Three small drops a little behind on the same path, inside the trunk once they reach it.
        this.sap.clear();
        for (const lag of [0.1, 0.2, 0.3]) {
          const s = Math.max(0, t - lag),
            v = 1 - s;
          this.sap
            .circle(
              v * v * f.ax + 2 * v * s * f.cx + s * s * f.bx,
              v * v * f.ay + 2 * v * s * f.cy + s * s * f.by,
              7,
            )
            .fill(swatch.blue.fill);
        }
      }
    }
    this.glowRing.clear();
    if (this.finished || this.busy || this.replaying) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    const ring = (n: Container, w: number, h: number) =>
      this.glowRing
        .roundRect(n.x - w / 2 - pulse, n.y - h / 2 - pulse, w + 2 * pulse, h + 2 * pulse, 28)
        .stroke({ width: 7, color: swatch.yellow.fill });
    if (this.glowOn)
      this.cards.forEach((c, i) => {
        if (isLawful(c)) ring(this.cardNodes[i], CARD_W, CARD_H);
      });
    else if (this.pointing !== null && this.cardNodes[this.pointing])
      ring(this.cardNodes[this.pointing], CARD_W, CARD_H);
    if (this.leaf.visible && this.saidEnough) ring(this.leaf, LEAF, LEAF);
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.replaying) return null;
    const level = this.round.level;
    if (this.canFinish && (level !== 3 || moves(this.journey) >= 4))
      return { tap: { on: this.leaf }, pause: 0.6 };
    if (!this.cards.length) return null;
    let i: number;
    if (level === 2 || level === 4 || level === 6) i = this.hintCard();
    else {
      // Keep travelling: a lawful move away from where the drop just came from.
      const prev =
        this.journey.stops.length > 1
          ? this.journey.stops[this.journey.stops.length - 2].place
          : this.journey.start;
      const ok = this.cards.map((c, k) => ({ c, k })).filter(({ c }) => c.kind === 'move');
      i = (ok.find(({ c }) => c.kind === 'move' && c.to !== prev && this.journey.stops.length > 0) ?? ok[0])
        .k;
    }
    return { tap: { on: this.cardNodes[i] }, pause: 0.6 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  ctx.level === 5 ? new SunsetSort(ctx) : new DropsJourney(ctx);
