import { Circle, Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { carryArt, drawDestination, drawScenery, PLACE_BACKDROP } from './art';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import { lessonStyle } from '../../app/lesson';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { carryPitch, crowdHome, helpersLayout } from './layout';
import {
  badgeRings,
  botTeam,
  CROWD,
  CREW,
  dressRound,
  fieldTouch,
  helperTouch,
  keepWithin,
  lessonMix,
  makeFruits,
  nearestTeam,
  nextStrong,
  partsOf,
  partThing,
  pileSpot,
  planFor,
  ringsSayWhen,
  skipCount,
  strongMixes,
  teamCenters,
  teamedPlan,
  teamsResult,
  usesWhistle,
  whistleFor,
  whistleMisses,
  BIG_POWER,
  TEAM_STEP,
  type CarryKind,
  type Fruit,
  type HelperPlan,
  type Place,
} from './logic';
import { HELPER_COLORS, Helper } from './common';

class LittleHelpers implements Game {
  readonly plan: HelperPlan;
  readonly fruits: Fruit[];
  readonly helpers: Helper[] = [];
  readonly whistle: RoundButton;
  readonly fruitNode = new Container();
  /** Everything behind the fruit, the helpers and the whistle: every touch there is answered. */
  readonly field = new Container();
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /**
   * The lesson at levels 5, 6 and 8 (docs/definitions/pet-lessons.md): `on` while it plays (input only hops a helper, no move is shown,
   * nothing is counted), `queued` by "Show me how", `played` once it has opened the round.
   */
  private readonly lesson = { on: false, queued: false, played: false };
  /** The lesson's written sum (school), above the badge while the pet explains. */
  private sum: Container | null = null;
  /** Level 6's lesson counts by whole teams, so each arrival keeps quiet. */
  private hushCount = false;

  private readonly backdrop: Backdrop;
  private readonly scenery = new Graphics();
  private readonly basket = new Graphics();
  /** The badge's empty rings, drawn apart so they can blink after an early whistle at level 9. */
  private emptyRings: Graphics | null = null;
  private blink = 0;
  private clock = 0;
  readonly place: Place;
  readonly things: CarryKind[];
  private readonly pile = new Container();
  private readonly badge = new Container();
  private readonly ghosts = new Graphics();
  private view: View;
  private wrongs = 0;
  private hinting = false;
  /** While a "busy" or "send some first" line is being said, more such touches answer without speech. */
  private talking = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.fruits = makeFruits(this.plan, ctx.rng);
    ({ place: this.place, things: this.things } = dressRound(this.fruits, ctx.rng));
    this.backdrop = new Backdrop(PLACE_BACKDROP[this.place], ctx.view);
    // Scenery, the destination and the badge are pictures: a touch on them reaches the field and is answered.
    this.scenery.eventMode = 'none';
    this.basket.eventMode = 'none';
    this.pile.eventMode = 'none';
    this.badge.eventMode = 'none';
    ctx.stage.addChild(
      this.backdrop,
      this.scenery,
      this.field,
      this.basket,
      this.pile,
      this.ghosts,
      this.fruitNode,
      this.badge,
    );
    onTap(this.field, (e) => this.touchField(e), { cooldown: 180 });
    this.field.cursor = 'default';
    onTap(this.fruitNode, (e) => this.touchFruit(e), { cooldown: 180 });
    for (let i = 0; i < CROWD; i++) {
      // Level 8's last three helpers are the big ones.
      const big = this.plan.mode === 'strong' && i >= CREW.small;
      const h = new Helper(HELPER_COLORS[i % HELPER_COLORS.length], big);
      h.hitArea = big ? new Circle(0, -30, 62) : new Circle(0, -24, 50);
      onTap(h, () => this.recall(h), { cooldown: 250 });
      ctx.track(h);
      this.helpers.push(h);
      ctx.stage.addChild(h);
    }
    const icon = new Graphics()
      .roundRect(-24, -12, 40, 24, 10)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line })
      .circle(18, 0, 12)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line })
      .circle(-10, 0, 5)
      .fill(ink);
    this.whistle = new RoundButton(icon, swatch.white, 54, () => void this.blow());
    this.whistle.visible = usesWhistle(this.plan);
    ctx.stage.addChild(this.whistle);
  }

  get fruit(): Fruit | undefined {
    return this.fruits[this.index];
  }

  get carrying(): Helper[] {
    return this.helpers.filter((h) => h.slot >= 0).sort((a, b) => a.slot - b.slot);
  }

  start() {
    void this.next();
  }

  private get lay() {
    // A bunch's wider row of teams sits a little right, clear of the waiting crowd (sideways).
    return helpersLayout(this.view, teamedPlan(this.plan));
  }

  private spot() {
    return this.lay.spot;
  }

  private basketAt() {
    return this.lay.basket;
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.field.hitArea = new Rectangle(0, 0, v.w, v.h);
    drawScenery(this.scenery, this.place, v, this.backdrop.groundY);
    const b = this.basketAt();
    drawDestination(this.basket, this.place, b.x, b.y);
    this.pile.position.set(b.x, b.y - 40);
    this.helpers.forEach((h, i) => {
      h.home = crowdHome(v, i);
      if (h.slot < 0 && !h.moving) h.position.copyFrom(h.home);
    });
    const s = this.spot();
    this.fruitNode.position.set(s.x, s.y);
    this.whistle.position.copyFrom(this.lay.whistle);
    for (const h of this.carrying) if (!h.moving) h.position.copyFrom(this.standAt(h));
    if (this.fruit && this.index >= 0) this.drawBadge(this.fruit);
  }

  update(dt: number) {
    this.clock += dt;
    const waiting = this.fruit;
    if (this.lesson.queued && !this.lesson.on && !this.busy && !this.finished && waiting && this.index >= 0)
      this.replayLesson(waiting);
    // Level 9: once every ring is full, the whistle wiggles to say "now".
    const f = this.fruit;
    const full =
      ringsSayWhen(this.plan) &&
      f &&
      !this.busy &&
      this.arrived() === f.need &&
      this.carrying.length === f.need;
    this.whistle.rotation = full ? 0.18 * Math.sin(this.clock * 12) : 0;
    if (this.emptyRings) {
      this.blink = Math.max(0, this.blink - dt);
      this.emptyRings.alpha = this.blink > 0 ? 0.25 + 0.75 * Math.abs(Math.cos(this.blink * 9)) : 1;
    }
  }

  /** Helpers who have reached the fruit and are holding on: each one fills a ring. */
  private arrived() {
    return this.carrying.filter((h) => !h.moving).length;
  }

  /** The ghost finger: send a helper to the fruit until the team is big enough, then blow the whistle where there is one. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    const f = this.fruit;
    if (!f || this.busy || this.finished || this.lesson.on || this.helpers.some((h) => h.moving)) return null;
    if (teamedPlan(this.plan)) {
      // Send to the fruit whose team is furthest from full; the whistle once every team is exactly its size.
      const g = botTeam(partsOf(f), this.teamCounts(f));
      if (g === null) return { tap: { on: this.whistle } };
      return { tap: { on: this.fruitNode, x: this.groupX(g, f), y: -10 - partsOf(f)[g] * 12 } };
    }
    if (this.plan.mode === 'strong') {
      const next = nextStrong(
        f.need,
        this.carrying.filter((h) => !h.big).length,
        this.carrying.filter((h) => h.big).length,
      );
      if (!next) return { tap: { on: this.whistle } };
      const h = this.nearestWaiting(this.fruitNode.x, this.fruitNode.y, next === 'big');
      return h ? { tap: { on: h, y: -28 } } : null;
    }
    const touch = helperTouch(this.plan, f.need, this.carrying.length);
    if (touch === 'whistle') return { tap: { on: this.whistle } };
    if (touch !== 'send') return null;
    return { tap: { on: this.fruitNode, x: 0, y: -10 - f.need * 12 } };
  }

  /** How many helpers stand with each fruit of a bunch or pair (the ones who have arrived and the ones on their way). */
  private teamCounts(f: Fruit) {
    return partsOf(f).map((_, g) => this.carrying.filter((h) => h.team === g).length);
  }

  /** What the helpers on the fruit add up to: a big one counts two at level 8, every helper one elsewhere. */
  private power(list: Helper[] = this.carrying) {
    return list.reduce((sum, h) => sum + (h.big ? BIG_POWER : 1), 0);
  }

  destroy() {}

  /** The center of fruit `g` in a bunch or pair, relative to the spot; each fruit's team stands under it. */
  private groupX(g: number, f: Fruit) {
    return teamCenters(partsOf(f))[g] ?? 0;
  }

  /** Where the `k`th helper of fruit `g`'s team stands. */
  private teamSlot(g: number, k: number, f: Fruit) {
    const s = this.spot();
    const size = partsOf(f)[g];
    return { x: s.x + this.groupX(g, f) + (k - (size - 1) / 2) * TEAM_STEP, y: s.y + this.lay.carryDy };
  }

  /** Where a helper holding on stands: its place in its team, or in the row under the fruit. */
  private standAt(h: Helper) {
    const f = this.fruit;
    if (f && teamedPlan(this.plan)) {
      const k = this.carrying.filter((x) => x.team === h.team && x.slot < h.slot).length;
      return this.teamSlot(h.team, k, f);
    }
    return this.slotAt(h.slot);
  }

  /** Where carrying helper `i` stands in a row under the fruit. */
  private slotAt(i: number) {
    const s = this.spot();
    const strong = this.plan.mode === 'strong';
    const need = this.fruit?.need ?? 1;
    const n = Math.max(strong ? 0 : need, this.carrying.length, i + 1);
    return {
      x: s.x + (i - (n - 1) / 2) * carryPitch(this.view.upright, strong, n, this.view.w),
      y: s.y + this.lay.carryDy,
    };
  }

  // Fruit ---------------------------------------------------------------------------------

  private async next() {
    this.busy = true;
    this.index++;
    this.hushCount = false;
    this.wrongs = 0;
    this.hinting = false;
    this.ghosts.clear();
    this.badge.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.emptyRings = null;
    const f = this.fruit;
    if (!f) return void this.finale();
    const thing = this.things[this.index];
    this.fruitNode.removeChildren().forEach((c) => c.destroy({ children: true }));
    // Level 8's biggest needs draw no larger than a need of 6.
    const size = Math.min(6, f.need);
    // Level 7's crowd is exactly the two fruits' total, so sending everyone is the answer.
    this.helpers.forEach((h, i) => {
      h.visible = this.plan.mode !== 'split' || i < f.need;
    });
    if (teamedPlan(this.plan)) {
      // A bunch or a pair: each fruit as big as its own team, one thing for the heavier part and another for a lighter one.
      const parts = partsOf(f);
      const heavy = parts.indexOf(Math.max(...parts));
      parts.forEach((each, g) => {
        const art = carryArt(g === heavy ? thing : partThing(this.place, each, thing));
        art.scale.set(0.75 + each * 0.2);
        art.position.set(this.groupX(g, f), -10 - each * 12);
        this.fruitNode.addChild(art);
      });
      const w = parts.reduce((sum, p) => sum + p * TEAM_STEP + 30, 0) + 40;
      this.fruitNode.hitArea = new Rectangle(-w / 2, -10 - Math.max(...parts) * 12 - 80, w, 160);
    } else {
      const art = carryArt(thing);
      // Heavier fruit is bigger.
      art.scale.set(0.9 + size * 0.28);
      art.y = -10 - size * 12;
      this.fruitNode.addChild(art);
      this.fruitNode.hitArea = new Circle(0, art.y, 60 + size * 16);
    }
    this.fruitNode.alpha = 1;
    const s = this.spot();
    this.fruitNode.position.set(s.x, s.y - 300);
    await this.ctx.tw.to(this.fruitNode, { y: s.y }, { duration: 0.5, ease: ease.outBack });
    sfx.clunk();
    this.drawBadge(f);
    for (let i = 0; i < f.already; i++) this.send(0, true);
    await this.ctx.tw.wait(0.4);
    this.busy = false;
    if (this.lessonDue()) return this.teach(f);
    switch (this.plan.mode) {
      case 'tap':
        if (this.index === 0) await this.ctx.instruct('helpers.tap');
        return;
      case 'two':
        return this.ctx.instruct('helpers.send', { n: f.need });
      case 'more':
        return this.ctx.instruct('helpers.more', { m: f.already, n: f.need });
      case 'groups':
        return this.ctx.instruct('helpers.groups', { n: f.groups, m: f.need / f.groups });
      case 'split':
        return this.ctx.instruct('helpers.split', { total: f.need, a: partsOf(f)[0], b: partsOf(f)[1] });
      case 'strong':
        return this.ctx.instruct('helpers.strong', { n: f.need });
      case 'whistle':
        return this.ctx.instruct('helpers.whistle.fill');
      default:
        return this.ctx.instruct('helpers.count', { n: f.need });
    }
  }

  /**
   * How many it needs: hollow rings that fill as each helper grabs on, with any extras outside the frame. A number
   * sits over a row of small rings at 4 and 5, where the empty rings are how many more; a bunch's rings are in teams.
   */
  private drawBadge(f: Fruit) {
    this.badge.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.emptyRings = null;
    if (this.plan.mode === 'tap') return;
    this.badge.position.copyFrom(this.lay.badge);
    const teamed = teamedPlan(this.plan);
    const counts = teamed
      ? partsOf(f).map((_, g) => this.carrying.filter((h) => h.team === g && !h.moving).length)
      : [];
    const rings = badgeRings(
      f.need,
      this.plan.mode === 'strong' ? this.power(this.carrying.filter((h) => !h.moving)) : this.arrived(),
    );
    // A bunch or pair counts its extras per team: a ring with no place stands outside the frame.
    if (teamed) rings.extra = partsOf(f).reduce((sum, p, g) => sum + Math.max(0, counts[g] - p), 0);
    const full = new Graphics();
    const empty = new Graphics();
    const extra = new Graphics();
    const ring = (x: number, y: number, r: number, filled: boolean) =>
      filled
        ? full.circle(x, y, r).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line })
        : empty.circle(x, y, r).fill(0xffffff).stroke({ width: 4, color: swatch.green.line });
    const numeral = this.plan.mode === 'numeral' || this.plan.mode === 'more';
    let right: number;
    let ringY = 0;
    let ringR = 12;
    if (teamed) {
      // Rings in little teams, one team per fruit: two twos look different from four, and each fills as its own team arrives.
      const parts = partsOf(f);
      const w = 40 + f.need * 30 + (parts.length - 1) * 26;
      this.badge.addChild(
        new Graphics()
          .roundRect(-w / 2, -36, w, 72, 24)
          .fill(0xffffff)
          .stroke({ width: 5, color: wood.line }),
      );
      let x = -w / 2 + 35;
      parts.forEach((each, k) => {
        for (let j = 0; j < each; j++) ring(x + j * 30, 0, 12, j < counts[k]);
        x += each * 30 + 26;
      });
      right = w / 2;
    } else if (numeral) {
      ringR = 9;
      ringY = 26;
      const w = Math.max(100, 30 + f.need * 26);
      this.badge.addChild(
        new Graphics()
          .roundRect(-w / 2, -58, w, 108, 24)
          .fill(0xffffff)
          .stroke({ width: 5, color: wood.line }),
      );
      const n = label(String(f.need), 46, ink);
      n.y = -18;
      this.badge.addChild(n);
      for (let i = 0; i < f.need; i++) ring((i - (f.need - 1) / 2) * 26, ringY, ringR, i < rings.filled);
      right = w / 2;
    } else {
      const w = 40 + Math.min(f.need, 8) * 34;
      this.badge.addChild(
        new Graphics()
          .roundRect(-w / 2, -36, w, 72, 24)
          .fill(0xffffff)
          .stroke({ width: 5, color: wood.line }),
      );
      for (let i = 0; i < f.need; i++) ring(-w / 2 + 37 + i * 34, 0, 12, i < rings.filled);
      right = w / 2;
    }
    // Extras wait outside the frame, in orange: one too many shows as a ring with no place.
    for (let i = 0; i < rings.extra; i++)
      extra
        .circle(right + 24 + i * (ringR * 2 + 8), ringY, ringR)
        .fill(swatch.orange.fill)
        .stroke({ width: 4, color: swatch.orange.line });
    this.badge.addChild(full, empty, extra);
    this.emptyRings = empty;
  }

  // Helpers ---------------------------------------------------------------------------------

  /** The waiting helper nearest a point, or null when everyone is out helping. */
  private nearestWaiting(x: number, y: number, big?: boolean): Helper | undefined {
    return this.helpers
      .filter((h) => h.visible && h.slot < 0 && !h.moving && (big === undefined || h.big === big))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  }

  /** A helper hops and squeaks: the answer to a touch while a fruit drops in or is carried away. */
  private hopNear(x: number, y: number) {
    const h =
      this.nearestWaiting(x, y) ??
      this.helpers
        .filter((k) => !k.moving)
        .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!h) return;
    h.react('hop');
    sfx.squeak(6 + this.ctx.rng.int(0, 4));
  }

  /** Tap the fruit: a helper runs over, or, while it is busy, one hops. */
  private touchFruit(e: FederatedPointerEvent) {
    if (this.finished || !this.fruit) return;
    if (this.busy || this.lesson.on) {
      const p = this.ctx.stage.toLocal(e.global);
      return this.hopNear(p.x, p.y);
    }
    // A bunch or pair: the tap goes to the fruit it landed nearest.
    if (teamedPlan(this.plan))
      return this.send(nearestTeam(partsOf(this.fruit), this.fruitNode.toLocal(e.global).x));
    this.send();
  }

  /** A touch on the sky or the grass: at the first level it sends a helper; otherwise a helper waves or hops. */
  private touchField(e: FederatedPointerEvent) {
    if (this.finished || !this.fruit) return;
    const p = this.ctx.stage.toLocal(e.global);
    const answer = fieldTouch(this.plan, this.busy || this.lesson.on);
    if (answer === 'send') return this.send();
    if (answer === 'hop') return this.hopNear(p.x, p.y);
    const h = this.nearestWaiting(p.x, p.y);
    if (!h) return this.hopNear(p.x, p.y);
    h.react('wave');
    sfx.chirp(10 + this.ctx.rng.int(0, 3));
  }

  /** Nobody is left to send: the helpers shrug, and the pet says they are all busy. Not a miss. */
  private shrug() {
    for (const h of this.helpers) if (!h.moving) h.react('shrug');
    sfx.squeak(3);
    if (this.talking) return;
    this.talking = true;
    void this.ctx.say('helpers.busy').then(() => (this.talking = false));
  }

  /** Send the nearest waiting helper to the fruit. */
  private send(team = 0, quiet = false, chosen?: Helper) {
    const f = this.fruit;
    if (!f || (this.busy && !quiet) || this.finished) return;
    const h = chosen ?? this.nearestWaiting(this.fruitNode.x, this.fruitNode.y);
    if (!h) return this.shrug();
    // Level 6: a fruit whose team is full does not take another helper.
    if (
      this.plan.mode === 'groups' &&
      this.carrying.filter((x) => x.team === team).length >= partsOf(f)[team]
    )
      return this.teamFull(h, partsOf(f)[team]);
    if (ringsSayWhen(this.plan) && this.carrying.length >= f.need) return this.bounceOff(h, f);
    h.slot = this.carrying.length;
    h.team = team;
    const n = this.power();
    const to = this.standAt(h);
    h.moving = true;
    if (!quiet) sfx.pop(5 + Math.min(6, n));
    // Everyone shuffles to make room in the row.
    for (const x of this.carrying)
      if (x !== h && !x.moving) void this.ctx.tw.to(x, this.standAt(x), { duration: 0.2 });
    void this.ctx.tw
      .to(h, { x: to.x, y: to.y }, { duration: quiet ? 0.01 : 0.35, ease: ease.outQuad })
      .then(() => {
        h.moving = false;
        if (this.fruit === f) this.drawBadge(f);
        if (quiet) return;
        // The pet counts what the team adds up to: a big helper makes it jump by two. Level 6's lesson counts by teams instead.
        if (!this.hushCount) void this.ctx.say('count', { n });
        // Only the arrival that completes the team starts the lift (two can land in the same moment).
        if (
          !usesWhistle(this.plan) &&
          !this.busy &&
          this.fruit === f &&
          this.carrying.length >= f.need &&
          !this.carrying.some((x) => x.moving)
        )
          void this.lift();
      });
  }

  /** Level 6: this fruit already has its whole team. The waiting helper hops, and the pet says how many it has. Not a miss. */
  private teamFull(h: Helper, size: number) {
    h.react('hop');
    sfx.squeak(8);
    if (this.talking) return;
    this.talking = true;
    void this.ctx.say('helpers.team.full', { m: size }).then(() => (this.talking = false));
  }

  /** Level 9 with every ring full: the helper runs up, bounces off and walks back. Never a miss. */
  private bounceOff(h: Helper, f: Fruit) {
    const to = this.slotAt(f.need);
    h.moving = true;
    sfx.squeak(8);
    void this.ctx.tw
      .to(h, { x: (h.x + to.x) / 2, y: to.y }, { duration: 0.3, ease: ease.outQuad })
      .then(() => {
        h.react('hop');
        return this.ctx.tw.to(h, { x: h.home.x, y: h.home.y }, { duration: 0.4 });
      })
      .then(() => (h.moving = false));
    if (this.talking) return;
    this.talking = true;
    void this.ctx.say('helpers.full').then(() => (this.talking = false));
  }

  /** Tap a carrying helper and it goes back to wait: easy take-backs before the whistle. */
  private recall(h: Helper) {
    if (this.finished || h.moving) return;
    if (this.lesson.on) {
      h.react('hop');
      return;
    }
    // A waiting helper answers with a hop; at the first level it also runs to the fruit, like any touch.
    if (h.slot < 0 && !this.busy && this.plan.mode === 'tap') return this.send();
    // Level 8: the helper she touches is the one who goes.
    if (h.slot < 0 && !this.busy && this.plan.mode === 'strong') return this.send(0, false, h);
    if (h.slot < 0 || this.busy) {
      h.react('hop');
      sfx.squeak(6 + this.ctx.rng.int(0, 4));
      return;
    }
    if (this.index >= 0 && h.slot < (this.fruit?.already ?? 0)) return;
    this.release(h);
    sfx.pop(3);
  }

  private release(h: Helper) {
    const gone = h.slot;
    h.slot = -1;
    for (const x of this.carrying) if (x.slot > gone) x.slot--;
    h.moving = true;
    void this.ctx.tw.to(h, { x: h.home.x, y: h.home.y }, { duration: 0.4 }).then(() => (h.moving = false));
    for (const x of this.carrying) void this.ctx.tw.to(x, this.standAt(x), { duration: 0.2 });
    const f = this.fruit;
    if (f) this.drawBadge(f);
  }

  /** The whistle: lift if there are exactly enough helpers. */
  private async blow() {
    const f = this.fruit;
    if (!f || this.busy || this.finished || this.lesson.on) return;
    if (this.carrying.some((h) => h.moving)) return;
    const teamed = teamedPlan(this.plan);
    const parts = partsOf(f);
    const t = teamed ? teamsResult(parts, this.teamCounts(f)) : null;
    // Short: the team (or a fruit's team) is too small to lift; extra: a team has more than its fruit needs.
    const result = t
      ? t.empty
        ? 'nudge'
        : t.lift
          ? 'lift'
          : t.over.length
            ? 'extra'
            : 'short'
      : whistleFor(f.need, this.power());
    if (result === 'lift') return void this.lift();
    if (result === 'short' && ringsSayWhen(this.plan)) {
      // Level 9: not full yet. They strain, the empty rings blink, and nothing is counted.
      this.blink = 1.2;
      for (const h of this.carrying)
        void this.ctx.tw
          .to(h, { y: h.y - 10 }, { duration: 0.12 })
          .then(() => this.ctx.tw.to(h, { y: h.y + 10 }, { duration: 0.12 }));
      if (this.talking) return;
      this.talking = true;
      return void this.ctx.say('helpers.whistle.notfull').then(() => (this.talking = false));
    }
    if (!whistleMisses(result, this.plan)) {
      // Nobody is holding on yet: a reminder, not a wrong count.
      for (const h of this.helpers) if (!h.moving) h.react('hop');
      if (this.talking) return;
      this.talking = true;
      return void this.ctx.say('helpers.whistle.empty').then(() => (this.talking = false));
    }
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const groups = this.plan.mode === 'groups';
    const split = this.plan.mode === 'split';
    const vars = {
      n: f.need,
      m: f.need / f.groups,
      list: skipCount(f),
      a: parts[0],
      b: parts[1],
      total: f.need,
    };
    // The teams that are too small strain at the fruit and tip it; at 5 and 8 the whole team does.
    const strainers = t ? this.carrying.filter((h) => t.short.includes(h.team)) : this.carrying;
    if (result === 'short' || (t && t.short.length)) {
      for (const h of strainers)
        void this.ctx.tw
          .to(h, { y: h.y - 10 }, { duration: 0.12 })
          .then(() => this.ctx.tw.to(h, { y: h.y + 10 }, { duration: 0.12 }));
      void this.ctx.tw
        .to(this.fruitNode, { rotation: 0.08 }, { duration: 0.1 })
        .then(() => this.ctx.tw.to(this.fruitNode, { rotation: 0 }, { duration: 0.2 }));
    }
    if (result === 'short') {
      // At 5 a see-why counts on through the empty rings: "4 are holding on. Count on: 5, 6. 2 more!"
      if (this.plan.mode === 'more') await this.seeWhyShort(f);
      else if (groups) await this.seeWhyGroups(f, 'helpers.groups.short', vars);
      else
        await this.ctx.say(
          split
            ? 'helpers.split.wrong'
            : this.plan.mode === 'strong'
              ? 'helpers.strong.short'
              : groups
                ? 'helpers.groups.short'
                : 'helpers.heavy',
          vars,
        );
    } else if (groups) await this.seeWhyGroups(f, 'helpers.groups.extra', vars);
    else {
      await this.ctx.say(
        split
          ? 'helpers.split.wrong'
          : this.plan.mode === 'strong'
            ? 'helpers.strong.extra'
            : groups
              ? 'helpers.groups.extra'
              : 'helpers.extra',
        vars,
      );
      // The extras walk back: those past a fruit's team, or past what the need holds.
      if (t)
        for (const g of t.over)
          for (const h of this.carrying.filter((x) => x.team === g).slice(parts[g])) this.release(h);
      else if (this.plan.mode === 'strong') {
        const team = this.carrying;
        for (const h of team.slice(
          keepWithin(
            team.map((x) => (x.big ? BIG_POWER : 1)),
            f.need,
          ),
        ))
          this.release(h);
      } else for (const h of this.carrying.slice(f.need)) this.release(h);
      await this.ctx.tw.wait(0.5);
    }
    if (this.wrongs >= 2 && !this.hinting) this.hint(f);
    this.busy = false;
  }

  /** Empty circles where the helpers should stand, one per helper needed; at level 8 the helpers who make one team are ringed too. */
  private hint(f: Fruit) {
    this.hinting = true;
    this.hints++;
    const g = this.ghosts.clear();
    if (teamedPlan(this.plan)) {
      partsOf(f).forEach((p, team) => {
        for (let k = 0; k < p; k++) {
          const at = this.teamSlot(team, k, f);
          g.circle(at.x, at.y - 24, 32).stroke({ width: 5, color: swatch.yellow.fill });
        }
      });
      return;
    }
    if (this.plan.mode === 'strong') {
      // One team that works, the most big helpers first; the helpers to send are ringed where they wait.
      const mix = strongMixes(f.need)[0];
      const crew = [
        ...this.helpers.filter((h) => h.big).slice(0, mix.big),
        ...this.helpers.filter((h) => !h.big).slice(0, mix.small),
      ];
      crew.forEach((h, i) => {
        const at = this.slotAt(i);
        g.circle(at.x, at.y - 24, 32).stroke({ width: 5, color: swatch.yellow.fill });
        if (h.slot < 0)
          g.circle(h.home.x, h.home.y - 28, h.big ? 46 : 38).stroke({ width: 5, color: swatch.yellow.fill });
      });
      return;
    }
    for (let i = 0; i < f.need; i++) {
      const p = this.slotAt(i);
      g.circle(p.x, p.y - 24, 32).stroke({ width: 5, color: swatch.yellow.fill });
    }
  }

  /** Heave ho: up it goes, off to the basket, and the helpers walk back. */
  private async lift() {
    this.busy = true;
    this.ghosts.clear();
    const tw = this.ctx.tw;
    const team = this.carrying;
    void this.ctx.say('helpers.lift');
    sfx.whoosh();
    for (const h of team) h.moving = true;
    await Promise.all([
      tw.to(this.fruitNode, { y: this.fruitNode.y - 40 }, { duration: 0.3 }),
      ...team.map((h) => tw.to(h, { y: h.y - 40 }, { duration: 0.3 })),
    ]);
    const b = this.basketAt();
    const dx = b.x - this.fruitNode.x;
    await Promise.all([
      tw.to(this.fruitNode, { x: b.x, y: b.y - 120 }, { duration: 1.1, ease: ease.inOutSine }),
      ...team.map((h) =>
        tw.to(h, { x: h.x + dx - 60, y: h.y - 20 }, { duration: 1.1, ease: ease.inOutSine }),
      ),
    ]);
    // Into the basket it goes, every fruit of a bunch.
    for (const keep of [...this.fruitNode.children]) {
      this.fruitNode.removeChild(keep);
      keep.scale.set(teamedPlan(this.plan) ? 0.5 : 0.6);
      const at = pileSpot(this.pile.children.length);
      keep.position.set(at.x, at.y);
      this.pile.addChild(keep);
    }
    sfx.sparkle();
    this.ctx.particles.burst(b.x, b.y - 60, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0],
      count: 14,
      speed: [100, 260],
      gravity: 0,
      life: [0.5, 0.9],
    });
    this.ctx.pet.cheer();
    for (const h of team) {
      h.slot = -1;
      void tw
        .to(h, { x: h.home.x, y: h.home.y }, { duration: 0.9, ease: ease.inOutSine })
        .then(() => (h.moving = false));
    }
    const f = this.fruit;
    if (this.plan.mode === 'groups' && f)
      await this.ctx.say('helpers.groups.total', { n: f.groups, m: f.need / f.groups, total: f.need });
    else if (this.plan.mode === 'split' && f)
      await this.ctx.say('helpers.split.total', { a: partsOf(f)[0], b: partsOf(f)[1], total: f.need });
    else await this.ctx.say('praise');
    await tw.wait(0.6);
    await this.next();
  }

  // Levels 5, 6 and 8: the pet's lessons and see-why ----------------------------------------------------------------

  /** Whether this level has a lesson: counting on (5), equal groups (6), a big helper counts two (8). */
  private get teaches(): boolean {
    return this.plan.mode === 'more' || this.plan.mode === 'groups' || this.plan.mode === 'strong';
  }

  /** The lesson opens the level's first fruit, and the next fruit after "Show me how" if a fruit was being lifted. */
  private lessonDue(): boolean {
    if (!this.teaches || this.ctx.demo) return false;
    return this.lesson.queued || (this.index === 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once on the fruit waiting for her (the helpers she sent walk back first, and the fruit
   * is hers again after), otherwise on the next fruit. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !this.teaches) return;
    // Started by update() once the fruit is waiting for her (or by next() on a new fruit).
    this.lesson.queued = true;
  }

  /** "Show me how" on the fruit waiting for her: her helpers walk back, then the pet teaches on it. */
  private replayLesson(f: Fruit) {
    this.lesson.on = true;
    for (const h of this.carrying.slice(f.already).reverse()) this.release(h);
    void this.ctx.tw.wait(0.5).then(() => {
      if (!this.finished && this.fruit === f) void this.teach(f);
    });
  }

  private teach(f: Fruit) {
    if (this.plan.mode === 'groups') return this.teachGroups(f);
    if (this.plan.mode === 'strong') return this.teachStrong(f);
    return this.teachMore(f);
  }

  /**
   * Level 6, equal groups: the pet sends a team of the same size to each fruit of the bunch, and the count goes up by the
   * team size each time. Pre-K (guided): it fills every team, says "n teams of m, count by m", sends them back, and she does
   * it. School (explain): it says why counting by the team size beats counting from one and writes the repeated sum, then
   * sends the first team and she finishes (a faded example).
   */
  private async teachGroups(f: Fruit) {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const m = f.need / f.groups,
      n = f.groups,
      list = skipCount(f);
    const alive = () => !this.finished && this.fruit === f;
    this.ghosts.clear();
    await this.ctx.teach?.(true);
    await this.ctx.say(explain ? 'helperslesson.groups.think' : 'helperslesson.groups.watch', { n, m, list });
    this.hushCount = true;
    for (let g = 0; g < n && alive(); g++) {
      for (let k = 0; k < m && alive(); k++) {
        this.send(g, false);
        await this.ctx.tw.wait(0.55);
      }
      // Each team bobs as it is finished, and the count goes up by a whole team.
      this.bob(this.carrying.filter((h) => h.team === g));
      await this.ctx.say('count', { n: (g + 1) * m });
    }
    this.hushCount = false;
    if (!alive()) return;
    this.showSum(`${Array.from({ length: n }, () => m).join(' + ')} = ${f.need}`, explain);
    await this.ctx.say('helperslesson.groups.made', { n, m, list, total: f.need });
    if (!alive()) return;
    for (const h of this.carrying.reverse()) this.release(h);
    await this.ctx.tw.wait(0.6);
    this.showSum(null, explain);
    if (!alive()) return;
    if (explain) {
      // Faded: the pet sends the first team and she finishes.
      await this.ctx.say('helperslesson.groups.start', { m });
      this.hushCount = true;
      for (let k = 0; k < m && alive(); k++) {
        this.send(0, false);
        await this.ctx.tw.wait(0.5);
      }
      this.hushCount = false;
      this.bob(this.carrying);
      await this.ctx.say('count', { n: m });
    }
    await this.ctx.teach?.(false);
    lesson.on = false;
    if (!alive()) return;
    void this.ctx.instruct('helperslesson.groups.you', { m });
  }

  /**
   * Level 8 (school), a big helper counts two: the pet sends one big helper (the count jumps to two), then on, mixing big
   * and little ones to make the need, and says big ones count two, little ones one. They walk back, the pet sends the first
   * big one again and she makes the rest (a faded example).
   */
  private async teachStrong(f: Fruit) {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const n = f.need;
    const mix = lessonMix(n);
    const alive = () => !this.finished && this.fruit === f;
    this.ghosts.clear();
    await this.ctx.teach?.(true);
    await this.ctx.say(explain ? 'helperslesson.strong.think' : 'helperslesson.strong.watch', { n });
    const sendOne = async (big: boolean) => {
      const h = this.nearestWaiting(this.fruitNode.x, this.fruitNode.y, big);
      if (h) this.send(0, false, h);
      await this.ctx.tw.wait(0.8);
    };
    for (let i = 0; i < mix.big && alive(); i++) await sendOne(true);
    for (let i = 0; i < mix.small && alive(); i++) await sendOne(false);
    if (!alive()) return;
    const parts = [
      ...Array.from({ length: mix.big }, () => 2),
      ...Array.from({ length: mix.small }, () => 1),
    ];
    this.showSum(`${parts.join(' + ')} = ${n}`, explain);
    await this.ctx.say('helperslesson.strong.made', { n });
    if (!alive()) return;
    for (const h of this.carrying.reverse()) this.release(h);
    await this.ctx.tw.wait(0.6);
    this.showSum(null, explain);
    if (!alive()) return;
    const faded = explain && mix.big >= 1;
    if (faded) {
      await this.ctx.say('helperslesson.strong.start', { n });
      await sendOne(true);
    }
    await this.ctx.teach?.(false);
    lesson.on = false;
    if (!alive()) return;
    void this.ctx.instruct('helperslesson.strong.you', { n });
  }

  /**
   * Level 6's see-why: each fruit's team places are ringed in turn while the pet counts by the team size, then the usual
   * line says whether the teams were too small or too big.
   */
  private async seeWhyGroups(
    f: Fruit,
    line: 'helpers.groups.short' | 'helpers.groups.extra',
    vars: Record<string, string | number>,
  ) {
    const m = f.need / f.groups;
    const g = this.ghosts;
    await this.ctx.say('helperslesson.groups.seewhy', { m, list: skipCount(f) });
    for (let team = 0; team < f.groups && this.fruit === f && !this.finished; team++) {
      for (let k = 0; k < m; k++) {
        const at = this.teamSlot(team, k, f);
        g.circle(at.x, at.y - 24, 32).stroke({ width: 5, color: swatch.yellow.fill });
      }
      sfx.pop(5 + Math.min(6, team + 1));
      await this.ctx.say('count', { n: (team + 1) * m });
    }
    await this.ctx.say(line, vars);
    if (!this.hinting) g.clear();
  }

  /**
   * The pet counts on, on the real fruit with the helpers already holding on. Pre-K (guided): it starts at the helpers who
   * are there and counts on as it sends each one, says how many more that was, sends them back, and she does it. School
   * (explain): it says why starting at the helpers who are there is quicker than counting from one and writes the sum, then
   * sends the first helper and she finishes (a faded example). Nothing in it is a miss or a hint.
   */
  private async teachMore(f: Fruit) {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const m = f.already,
      n = f.need,
      gap = n - m;
    const alive = () => !this.finished && this.fruit === f;
    this.ghosts.clear();
    await this.ctx.teach?.(true);
    // The helpers already there bob together: they are where the count starts.
    this.bob(this.carrying.slice(0, m));
    await this.ctx.say(explain ? 'helperslesson.think' : 'helperslesson.watch', { m, n });
    for (let i = 0; i < gap && alive(); i++) {
      this.send();
      await this.ctx.tw.wait(0.9);
    }
    if (!alive()) return;
    this.showSum(`${m} + ${gap} = ${n}`, explain);
    await this.ctx.say(explain ? 'helperslesson.why' : 'helperslesson.made', { m, gap, n });
    if (!alive()) return;
    // The pet's helpers walk back: the fruit is hers.
    for (const h of this.carrying.slice(m).reverse()) this.release(h);
    await this.ctx.tw.wait(0.6);
    this.showSum(null, explain);
    if (!alive()) return;
    if (explain && gap > 1) {
      // Faded: the pet sends the first one and she finishes.
      await this.ctx.say('helperslesson.start', { m, next: m + 1 });
      this.send();
      await this.ctx.tw.wait(0.8);
    }
    await this.ctx.teach?.(false);
    lesson.on = false;
    if (!alive()) return;
    void this.ctx.instruct(explain && gap > 1 ? 'helperslesson.finish' : 'helperslesson.you', { m, n });
  }

  /** A row of helpers hops together. */
  private bob(team: Helper[]) {
    for (const h of team) h.react('hop');
    sfx.squeak(7);
  }

  /** The written sum above the fruit (school only); null takes it away. */
  private showSum(text: string | null, explain: boolean) {
    this.sum?.destroy({ children: true });
    this.sum = null;
    if (!text || !explain) return;
    // On a white pill in the sky above the badge, clear of the biggest fruit.
    const pill = new Container();
    const t = label(text, 56);
    t.anchor.set(0.5);
    pill.addChild(
      new Graphics()
        .roundRect(-t.width / 2 - 24, -46, t.width + 48, 92, 30)
        .fill(0xffffff)
        .stroke({ width: 5, color: swatch.yellow.line }),
      t,
    );
    pill.eventMode = 'none';
    pill.position.set(this.fruitNode.x, this.lay.whistle.y - 130);
    this.ctx.stage.addChild(pill);
    this.sum = pill;
  }

  /**
   * Level 5's see-why for a short team: the helpers holding on bob together (that is where the count starts), then each empty
   * ring is ringed in turn as the pet counts on to the need, and it says how many more that is.
   */
  private async seeWhyShort(f: Fruit) {
    const m = this.carrying.length,
      gap = f.need - m;
    this.bob(this.carrying);
    await this.ctx.say('helperslesson.seewhy', { m, n: f.need });
    const g = this.ghosts;
    for (let k = m; k < f.need && this.fruit === f && !this.finished; k++) {
      const p = this.slotAt(k);
      g.circle(p.x, p.y - 24, 32).stroke({ width: 5, color: swatch.yellow.fill });
      sfx.pop(5 + Math.min(6, k + 1));
      await this.ctx.say('count', { n: k + 1 });
    }
    await this.ctx.say('helperslesson.gap', { gap });
    // The rings stay only when the hint has drawn them.
    if (!this.hinting) g.clear();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say('helpers.done');
    await this.ctx.tw.wait(0.6);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LittleHelpers(ctx);
