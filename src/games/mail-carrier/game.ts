import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  sideWrong,
  parity,
  addressedHouse,
  countedAloud,
  countsAloud,
  helpFixed,
  helpWrong,
  houseLooks,
  isMapMode,
  letterShows,
  mailboxColor,
  mailboxShows,
  makeLetters,
  makeStreet,
  nearestHouse,
  offHouseTouch,
  NEIGHBORS,
  planFor,
  shouldInvite,
  teenSpoken,
  TOOL_NAME,
  type HelperId,
  type House,
  type MailPlan,
} from './logic';
import { drawProblem, drawTool } from './art';
import type { CompanionRig } from '../../creatures/companion';
import { streetHouses, streetLayout } from './layout';
import { WoodsMail } from './woods';
import { dots, HouseView } from './common';

class MailCarrier implements Game {
  readonly plan: MailPlan;
  readonly street: House[];
  readonly letters: number[];
  readonly houses: HouseView[] = [];
  readonly envelope = new Container();
  /** The pet's cart: it carries each letter along the road to a mailbox. */
  readonly cart = new Container();
  private readonly pet: CompanionRig;
  index = -1;
  misses = 0;
  hints = 0;
  /** Level 9: the helpers whose letter has landed, for the journal. */
  readonly helped = new Set<HelperId>();
  busy = true;
  finished = false;

  private readonly backdrop: Backdrop;
  private readonly road = new Graphics();
  private wrongs = 0;
  private cartMin = 210;
  /** Seconds since the last touch, for level 1's invitation. */
  private idle = 0;
  private wiggling = false;
  /**
   * The next letter's ask, waiting behind a right post's lines (U7 R4): said when they end or by the guide, and dropped
   * when she posts first (the envelope shows the address).
   */
  private unasked: (() => unknown) | null = null;
  /** Bumped by every post and spoken ask, so a right post's chained thanks never plays over what came next. */
  private lineSerial = 0;
  /** Level 11's lesson opens the first letter; cleared once it plays. */
  private lessonDue = false;
  private teaching = false;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.street = makeStreet(
      streetHouses(ctx.view, this.plan.houses, this.plan.mode === 'sides') !== this.plan.houses
        ? { ...this.plan, houses: 6, top: 12 }
        : this.plan,
      ctx.rng,
    );
    this.letters = makeLetters(this.plan, this.street, ctx.rng);
    this.lessonDue = this.plan.mode === 'sides' && !!ctx.lesson && !ctx.demo;
    const kinds = ctx.rng.shuffle([...NEIGHBORS]);
    // Cosmetic draws come after the letters, so a seed's deliveries stay the same.
    this.backdrop = new Backdrop(
      {
        sky: [0x8fd3f7, 0xe9f7ff],
        hills: [0xc8ecb0, 0x9edb86],
        horizon: 0.55,
        clouds: 3,
        sun: true,
        seed: ctx.rng.int(1, 9999),
      },
      ctx.view,
    );
    const looks = houseLooks(this.street.length, ctx.rng);
    const mailbox = mailboxColor(this.street, ctx.rng);
    ctx.stage.addChild(this.backdrop, this.road);
    // Level 1: a touch anywhere off a house still answers (free, never a miss or a hint); at lap it posts the letter.
    if (this.plan.mode === 'drop') {
      const anywhere = new Container();
      anywhere.hitArea = new Rectangle(-1e4, -1e4, 2e4, 2e4);
      anywhere.eventMode = 'static';
      anywhere.on('pointerdown', (e) => this.offHouse(e.getLocalPosition(ctx.stage).x));
      ctx.stage.addChild(anywhere);
    }
    this.street.forEach((house, i) => {
      const h = new HouseView(
        house,
        kinds[i % kinds.length],
        mailboxShows(this.plan.mode),
        looks[i],
        mailbox,
      );
      onTap(h, () => void this.post(i), { cooldown: 400 });
      h.on('pointerdown', () => {
        this.idle = 0;
        h.scale.set(h.rest * 1.04);
      });
      for (const up of ['pointerup', 'pointerupoutside', 'pointercancel'] as const)
        h.on(up, () => h.scale.set(h.rest));
      ctx.track(h.neighbor);
      this.houses.push(h);
      ctx.stage.addChild(h);
    });
    // The pet's cart on the road: it rolls each letter to a mailbox. A decoration, never a touch target.
    this.pet = ctx.companion();
    this.pet.scale.set(0.3);
    this.pet.position.set(0, -24);
    ctx.track(this.pet);
    const front = new Graphics()
      .roundRect(-52, -48, 104, 40, 10)
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line })
      .roundRect(-40, -40, 80, 8, 4)
      .fill(swatch.red.light)
      .circle(-30, -6, 12)
      .circle(30, -6, 12)
      .fill(ink)
      .circle(-30, -6, 4)
      .circle(30, -6, 4)
      .fill(0xffffff);
    this.cart.addChild(this.pet, front);
    this.cart.eventMode = 'none';
    this.cart.interactiveChildren = false;
    ctx.stage.addChild(this.cart, this.envelope);
  }

  get letter(): HouseView | undefined {
    const i = this.letters[this.index];
    return i === undefined ? undefined : this.houses[i];
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.backdrop.resize(v);
    const lay = streetLayout(v, this.houses.length, this.plan.mode === 'sides');
    this.road.clear().rect(0, lay.road.top, v.w, lay.road.h).fill(0xd9d2c5);
    if (lay.road.curb) {
      this.road.rect(0, lay.road.top - 10, v.w, 14).fill(0xbfb6a6);
      for (let x = 30; x < v.w; x += 90) this.road.roundRect(x, lay.road.top + 56, 50, 8, 4).fill(0xffffff);
    } else
      for (let x = 30; x < v.w; x += 90) this.road.roundRect(x, lay.road.top + 25, 50, 6, 3).fill(0xffffff);
    this.houses.forEach((h, i) => {
      h.position.set(lay.houses[i].x, lay.houses[i].y);
      h.rest = lay.houses[i].scale;
      h.scale.set(lay.houses[i].scale);
      h.hitArea = new Circle(0, -60, lay.houses[i].hit);
    });
    this.cartMin = lay.cartMin;
    this.envelope.position.set(lay.envelope.x, lay.envelope.y);
    this.cart.position.set(this.cartX(this.cart.x || v.w / 2), lay.cartY);
  }

  update(dt: number) {
    if (!this.busy && !this.finished) this.idle += dt;
    if (shouldInvite(this.plan.mode, this.idle, this.busy, this.finished)) {
      this.idle = 0;
      void this.houses[
        nearestHouse(
          this.houses.map((h) => h.x),
          this.envelope.x,
        )
      ]?.wave(this.ctx.tw);
      void this.ctx.instruct('mail.drop');
    }
  }

  /** The cart stops in front of a mailbox, kept clear of the guide's corner. */
  private cartX(x: number) {
    return Math.max(this.cartMin, Math.min(this.ctx.view.w - 70, x));
  }

  /**
   * A touch off the houses at level 1. At lap it posts the letter to the nearest mailbox, with the whoosh; otherwise
   * (and at lap while a letter is on its way) the envelope wiggles and the nearest mailbox's flag waves.
   */
  private offHouse(x: number) {
    this.idle = 0;
    if (this.finished) return;
    const i = nearestHouse(
      this.houses.map((h) => h.x),
      x,
    );
    if (offHouseTouch(this.plan.mode, this.ctx.band) === 'post' && !this.busy && this.letter)
      return void this.post(i);
    void this.houses[i]?.wave(this.ctx.tw);
    if (this.busy || this.wiggling || this.envelope.scale.x < 0.5) return;
    this.wiggling = true;
    void (async () => {
      for (const r of [0.12, -0.12, 0.06, 0])
        await this.ctx.tw.to(this.envelope, { rotation: r }, { duration: 0.08, ease: ease.inOutSine });
      this.wiggling = false;
    })();
  }

  /** The ghost finger: post the letter at the house it is addressed to. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const i = addressedHouse(this.letters, this.index);
    return i === null ? null : { tap: { on: this.houses[i], y: -60 } };
  }

  destroy() {}

  /** The pause sheet's "Show me how" at level 11, while a letter waits for her. */
  showLesson() {
    if (this.plan.mode !== 'sides' || this.busy || this.finished || this.teaching || !this.letter) return;
    this.unasked = null;
    void this.teachSides();
  }

  /**
   * School (explain), level 11 (docs/definitions/pet-lessons.md): odd numbers live on the top side and even numbers on the
   * bottom, each side counting up by twos. Watch: the pet walks each side's numbers, house by house. Faded: for the letter
   * in her hand it says whether its number is odd or even, so which side, then counts along that side by twos and stops
   * one house short; she posts it. Nothing in it is a miss or a hint; a wrong post already names the side or the way.
   */
  private async teachSides() {
    const at = this.index;
    const live = () => !this.finished && this.index === at;
    this.teaching = true;
    this.busy = true;
    const hinted = this.houses.filter((h) => h.glow.visible);
    const columns = this.houses.length / 2;
    const top = this.houses.slice(0, columns),
      bottom = this.houses.slice(columns);
    const walk = async (side: readonly HouseView[]) => {
      for (const h of side) {
        if (!live()) return;
        h.glow.visible = true;
        void h.wave(this.ctx.tw);
        sfx.pop(4);
        await this.ctx.say('count', { n: h.house.number });
        h.glow.visible = false;
      }
    };
    try {
      await this.ctx.teach?.(true);
      if (!live()) return;
      await this.ctx.say('mclesson.odd', { n: top[0].house.number });
      await walk(top);
      if (!live()) return;
      await this.ctx.say('mclesson.even', { n: bottom[0].house.number });
      await walk(bottom);
      const to = this.letter;
      if (!live() || !to) return;
      const n = to.house.number;
      const side = parity(n);
      await this.ctx.say('mclesson.find', {
        n,
        side,
        where: side === parity(top[0].house.number) ? 'top' : 'bottom',
      });
      const row = parity(top[0].house.number) === side ? top : bottom;
      await walk(row.slice(0, Math.max(0, row.indexOf(to))));
      if (!live()) return;
      // Her ask: the guide repeats it, as it would the letter's own.
      await this.ctx.instruct('mclesson.you', { n });
      if (!live()) return;
      await this.ctx.teach?.(false);
    } finally {
      this.teaching = false;
      for (const h of this.houses) h.glow.visible = hinted.includes(h);
      if (!this.finished && this.index === at) this.busy = false;
      else void this.ctx.teach?.(false);
    }
  }

  /** The next letter comes out of the bag; behind `after` (a right post's lines) its ask waits for them. */
  private async next(after?: Promise<unknown>) {
    this.busy = true;
    this.unasked = null;
    this.idle = 0;
    this.index++;
    this.wrongs = 0;
    for (const h of this.houses) h.glow.visible = false;
    const to = this.letter;
    if (!to) return void this.finale();
    this.drawEnvelope(to.house);
    this.envelope.scale.set(0);
    await this.ctx.tw.to(this.envelope.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    if (this.lessonDue && !this.finished) {
      this.lessonDue = false;
      return void this.teachSides();
    }
    this.busy = false;
    const ask = this.askFor(to);
    if (!ask) return;
    if (!after) return ask();
    this.unasked = ask;
    void after.then(() => {
      if (this.unasked === ask) this.askNow();
    });
  }

  /** Says the next letter's ask if it is still waiting behind a line; true when it did. */
  private askNow() {
    const ask = this.unasked;
    if (!ask || this.finished) return false;
    this.unasked = null;
    this.lineSerial++;
    void ask();
    return true;
  }

  /** The guide was tapped while the next letter's ask waits: say that ask, not the last letter's. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** The letter's spoken ask, or null when it has none (level 1 after its first letter). */
  private askFor(to: HouseView): (() => Promise<void> | void) | null {
    const { number: n, door: color } = to.house;
    switch (this.plan.mode) {
      case 'drop':
        return this.index === 0 ? () => this.ctx.instruct('mail.drop') : null;
      case 'color':
        return () => this.ctx.instruct('mail.color', { color });
      case 'numeral':
        return () => this.ctx.instruct('mail.numeral', { n });
      case 'sides':
        return () => this.ctx.instruct('mail.side-for', { n });
      case 'teen':
        return () => this.ctx.instruct('mail.teen-for', { word: teenSpoken(n).word });
      case 'tool':
        return () => this.ctx.instruct('mail.tool', { tool: TOOL_NAME[to.house.tool!] });
      case 'help':
        return () => this.ctx.instruct('mail.help');
      default:
        return () => this.ctx.instruct('mail.count');
    }
  }

  private drawEnvelope(house: House) {
    this.envelope.removeChildren().forEach((c) => c.destroy({ children: true }));
    const g = new Graphics();
    g.roundRect(-130, -80, 260, 160, 14).fill(0xffffff).stroke({ width: 6, color: 0xb9c6d1 });
    g.moveTo(-130, -80).lineTo(0, 10).lineTo(130, -80).stroke({ width: 5, color: 0xd6dde4, join: 'round' });
    this.envelope.addChild(g);
    switch (letterShows(this.plan.mode)) {
      case 'color': {
        const sw = swatch[house.door];
        g.circle(0, 20, 44).fill(sw.fill).stroke({ width: 5, color: sw.line });
        break;
      }
      case 'dots': {
        g.roundRect(-60, -24, 120, 96, 16).fill(0xfff4e3).stroke({ width: 4, color: wood.line });
        dots(g, house.number, 0, 24, 9, 26, swatch.red.fill);
        break;
      }
      case 'numeral': {
        const n = label(String(house.number), 84, ink);
        n.y = 18;
        this.envelope.addChild(n);
        break;
      }
      case 'tool': {
        const t = drawTool(house.tool!, 1.5);
        t.y = 14;
        this.envelope.addChild(t);
        break;
      }
      case 'problem': {
        const p = drawProblem(house.helper!);
        p.y = 14;
        p.scale.set(1.1);
        this.envelope.addChild(p);
        break;
      }
      default:
        g.moveTo(0, 50)
          .bezierCurveTo(-60, 10, -30, -30, 0, -6)
          .bezierCurveTo(30, -30, 60, 10, 0, 50)
          .fill(swatch.pink.fill);
    }
  }

  private async post(i: number) {
    const to = this.letter;
    if (!to || this.busy || this.finished) return;
    this.busy = true;
    // A post before the next ask was heard is judged: the envelope shows the address. The waiting ask is dropped.
    this.unasked = null;
    this.lineSerial++;
    const h = this.houses[i];
    const tw = this.ctx.tw;
    // The letter drops into the pet's cart, the cart rolls to the mailbox, and the letter hops in.
    const flying = new Graphics()
      .roundRect(-40, -26, 80, 52, 6)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xb9c6d1 })
      .moveTo(-40, -26)
      .lineTo(0, 4)
      .lineTo(40, -26)
      .stroke({ width: 3, color: 0xd6dde4 });
    flying.scale.set(0.8);
    flying.position.copyFrom(this.envelope.position);
    this.ctx.stage.addChild(flying);
    const inCart = () => ({ x: this.cart.x + 26, y: this.cart.y - 56 });
    sfx.whoosh();
    // Every tween is awaited: destroying the letter mid-tween would crash the tweener.
    await tw.to(flying, inCart(), { duration: 0.35, ease: ease.inQuad });
    const cartTo = this.cartX(h.x);
    const roll = tw.to(this.cart, { x: cartTo }, { duration: 0.45, ease: ease.inOutSine });
    await tw.to(flying, { x: cartTo }, { duration: 0.45, ease: ease.inOutSine });
    await roll;
    const target = { x: h.x, y: h.y + 40 * h.scale.y };
    const across = tw.to(flying, { x: target.x }, { duration: 0.3, ease: ease.inOutSine });
    await tw.to(flying, { y: target.y - 40 }, { duration: 0.15, ease: ease.outQuad });
    await tw.to(flying, { y: target.y }, { duration: 0.15, ease: ease.inQuad });
    await across;
    const right = this.plan.mode === 'drop' || h === to;
    if (right) {
      flying.destroy();
      sfx.pop(8);
      this.envelope.scale.set(0);
      await h.welcome(tw);
      this.ctx.particles.burst(h.x, h.y - 120, {
        kind: 'heart',
        colors: [swatch.pink.fill, swatch.red.fill],
        count: 6,
        speed: [60, 140],
        gravity: -40,
        size: [0.3, 0.45],
      });
      const n = h.house.number;
      // The house's line and the thanks never hold the street (U7 R4): the next envelope grows as they start, its ask
      // waits for them, and the counted and teen lines play over her next post. The last letter's are heard out.
      const serial = this.lineSerial;
      let said: Promise<unknown> | undefined;
      if (countsAloud(this.plan.mode)) said = this.ctx.say('mail.counted', { counted: countedAloud(n), n });
      else if (this.plan.mode === 'numeral') said = this.ctx.say('mail.number', { n });
      else if (this.plan.mode === 'teen') said = this.ctx.say('mail.teen', teenSpoken(n));
      else if (this.plan.mode === 'help') {
        const id = h.house.helper!;
        this.helped.add(id);
        this.popTool(h);
        said = this.ctx.say('mail.help-fixed', helpFixed(id));
      }
      const lines = (async () => {
        if (said) await said;
        if (serial === this.lineSerial && !this.finished) await this.ctx.say('mail.thanks');
      })();
      if (this.letters[this.index + 1] === undefined) {
        await lines;
        return void this.next();
      }
      return void this.next(lines);
    }
    // Not for this house: the letter comes politely back.
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (this.plan.mode === 'color') void this.ctx.say('mail.notme.color', { color: h.house.door });
    else if (this.plan.mode === 'tool')
      void this.ctx.say('mail.notme.tool', { tool: TOOL_NAME[h.house.tool!] });
    else if (this.plan.mode === 'help')
      void this.ctx.say('mail.notme.help', helpWrong(h.house.helper!, to.house.helper!));
    else if (this.plan.mode === 'sides')
      void this.ctx.say(
        parity(h.house.number) !== parity(to.house.number) ? 'mail.side-wrong' : 'mail.side-order',
        sideWrong(h.house.number, to.house.number),
      );
    else void this.ctx.say('mail.notme.number', { n: h.house.number });
    await tw.to(flying, inCart(), { duration: 0.25, ease: ease.inOutSine });
    await tw.to(flying, { x: this.envelope.x, y: this.envelope.y }, { duration: 0.4, ease: ease.inOutSine });
    flying.destroy();
    if (this.wrongs >= 2) {
      to.glow.visible = true;
      this.hints++;
      this.wrongs = 0;
    }
    this.busy = false;
  }

  /** The helper holds up their tool above the house for a moment. */
  private popTool(h: HouseView) {
    const t = drawTool(h.house.tool!, 1.1);
    t.position.set(h.x, h.y - 300);
    t.scale.set(0);
    this.ctx.stage.addChild(t);
    void (async () => {
      await this.ctx.tw.to(t.scale, { x: 1.1, y: 1.1 }, { duration: 0.3, ease: ease.outBack });
      await this.ctx.tw.wait(0.9);
      await this.ctx.tw.to(t, { alpha: 0 }, { duration: 0.3 });
      t.destroy();
    })();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    for (const h of this.houses) h.neighbor.cheer();
    await this.ctx.say('mail.done');
    await this.ctx.tw.wait(0.8);
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [...this.helped].map((id) => `mail-carrier:${id}`),
    });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) =>
  isMapMode(planFor(ctx.level).mode) ? new WoodsMail(ctx) : new MailCarrier(ctx);
