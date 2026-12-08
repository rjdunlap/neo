import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS, type CritterName } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, nextRequest, tally } from '../../progress/coach';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  badgeArt,
  bellArt,
  cardArt,
  controlArt,
  cushionArt,
  dishArt,
  jarArt,
  jarSlots,
  outlineArt,
  picnicBlanket,
  placeArt,
  tokenArt,
  wishBubbleArt,
} from './art';
import {
  allocation,
  countPhrase,
  countSentence,
  explain,
  fits,
  INGREDIENT_WORDS,
  ingredientWord,
  jarName,
  makeRound,
  menuPhrase,
  numberWord,
  pantryLayout,
  placesOf,
  reasonFor,
  remaining,
  repair,
  sameMenu,
  times,
  timesWord,
  wishKept,
  type Box,
  type PantryLayout,
  type Picnic,
  type Repair,
  type Triple,
} from './logic';

/** Quiet seconds before the next useful control glows by itself (once per picnic; shown, it is a hint). */
const IDLE_GLOW = 8;
/** Two friends per dish place: the first four at levels 1 and 3, all six at level 2. Level 3's wishing friends are two of the first four. */
const GUESTS: CritterName[] = ['cat', 'duck', 'bear', 'bunny', 'dog', 'pig'];
const TOKEN = 44;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface SlotArt {
  jar: number;
  node: Container;
  filled: boolean;
}

class PicnicPantry implements Game {
  readonly round: [Picnic, Picnic];
  /** Which picnic of the round: 0 or 1. */
  at = 0;
  /** Dish places on the blanket: two at levels 1 and 3, three at level 2 (docs/definitions/picnic-pantry-batches.md). */
  readonly n: 2 | 3;
  /** Dish cards: three at levels 1 and 2, four at level 3 (docs/definitions/picnic-pantry-wishes.md). */
  readonly cardCount: 3 | 4;
  /** Level 3: a wishing friend was tapped this picnic (the demonstration taps one once, first). */
  wishHeard = false;
  /** Placed batches in the order she placed them; places fill left to right and close up, so entry `k` is place `k`. */
  selection: number[] = [];
  phase: 'plan' | 'laid' = 'plan';
  /** The optional, unjudged Another way? pass of this picnic. */
  again = false;
  /** Menus laid in this picnic, with what each left in the pantry. */
  laid: { menu: number[]; left: Triple }[] = [];
  readonly t = newRequestTally();
  finished = false;
  /** The control a hint is glowing on, if any. */
  hintStep: Repair | 'next' | null = null;
  readonly hintLabel = 'Show a hint';

  readonly jars: Container[] = [];
  /** The cards in screen order; `cards[i]` shows dish `picnic.order[i]`. */
  readonly cards: Container[] = [];
  /** The ×2 and ×3 badges on the cards at level 2, in screen order. */
  private readonly badges: ReturnType<typeof badgeArt>[] = [];
  readonly places: Container[] = [];
  /** Level 3's two wishing friends, each a guest with a thought bubble; a tap speaks the wish. Empty at levels 1 and 2. */
  readonly wishers: Container[] = [];
  private readonly wishBubbles: ReturnType<typeof wishBubbleArt>[] = [];
  private readonly wishCritters: Critter[] = [];
  readonly bell = new Container();
  readonly nextButton = new Container();
  readonly anotherButton = new Container();

  private readonly root = new Container();
  private readonly shelf = new Graphics();
  private blanket: Container | null = null;
  private readonly cushions: Graphics[] = [];
  private readonly friends: Critter[] = [];
  private readonly fx = new Container();
  private readonly glow = new Graphics();
  private readonly jarTokens: Container[] = [];
  private readonly placeArtAt: Container[] = [];
  private slotArt: SlotArt[][] = [];
  private layout: PantryLayout;
  /** Bumped by every redraw, so a token still flying from an older picture lands nowhere. */
  private gen = 0;
  private idle = 0;
  private idleShown = false;
  private clock = 0;
  /** Bumped by every tap that speaks or changes the plan, so a line waiting behind another is dropped once she has moved on. */
  private talk = 0;

  constructor(private readonly ctx: GameContext) {
    this.round = makeRound(ctx.rng, ctx.level);
    this.n = placesOf(this.round[0].case) === 3 ? 3 : 2;
    this.cardCount = this.round[0].case.dishes.length === 4 ? 4 : 3;
    this.layout = pantryLayout(ctx.view.w, ctx.view.h, !!ctx.view.upright, this.n, this.cardCount);
    this.shelf.eventMode = 'none';
    this.root.addChild(this.shelf);
    for (let i = 0; i < 2 * this.n; i++) {
      const cushion = cushionArt(84, i % 2 ? 'teal' : 'pink');
      cushion.eventMode = 'none';
      this.cushions.push(cushion);
    }
    for (let j = 0; j < 3; j++) {
      const jar = new Container();
      onTap(jar, () => this.tapJar(j));
      this.jars.push(jar);
      this.root.addChild(jar);
    }
    for (let k = 0; k < this.n; k++) {
      const place = new Container();
      onTap(place, () => this.tapPlace(k));
      this.places.push(place);
    }
    for (let i = 0; i < this.cardCount; i++) {
      const card = new Container();
      onTap(card, () => this.tapCard(i));
      this.cards.push(card);
    }
    if (this.round[0].case.wishes)
      for (let w = 0; w < 2; w++) {
        const wisher = new Container();
        onTap(wisher, () => this.tapWish(w));
        this.wishers.push(wisher);
      }
    this.bell.addChild(bellArt());
    this.bell.hitArea = new Circle(0, 0, 75);
    onTap(this.bell, () => this.ring());
    onTap(this.nextButton, () => this.next());
    onTap(this.anotherButton, () => this.anotherWay());
    for (const name of GUESTS.slice(0, 2 * this.n)) {
      const friend = ctx.track(new Critter(CRITTERS[name]));
      friend.eventMode = 'none';
      friend.visible = false;
      this.friends.push(friend);
    }
    this.fx.eventMode = 'none';
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.root);
    this.resize(ctx.view);
  }

  get picnic(): Picnic {
    return this.round[Math.min(this.at, 1)];
  }
  /** The card showing a dish. */
  cardOf(dish: number): Container {
    return this.cards[this.picnic.order.indexOf(dish)];
  }

  get slots(): (number | null)[] {
    return Array.from({ length: this.n }, (_, k) => this.selection[k] ?? null);
  }
  private get batches() {
    return this.n === 3;
  }

  /** The instruction the pet repeats. Level 3's ships as `pantrywish.instruct` on device speech until its clip is rendered. */
  private get instruction() {
    return this.wishers.length
      ? 'pantrywish.instruct'
      : this.batches
        ? 'pantry.batch.instruct'
        : 'pantry.instruct';
  }

  start() {
    void this.ctx.instruct(this.instruction);
  }

  // --- input ---

  private touched() {
    this.idle = 0;
    this.talk++;
    this.hintStep = null;
  }

  /** A tap that does nothing just now (a card or the bell while the picnic is laid) still answers the finger. */
  private notNow(node: Container) {
    this.idle = 0;
    sfx.tick();
    this.bounce(node);
  }

  private tapJar(j: number) {
    if (this.finished) return;
    this.idle = 0;
    this.talk++;
    const c = this.picnic.case;
    const left = Math.max(0, remaining(c, this.selection)[j]);
    sfx.pop(2 + j * 2);
    this.bounce(this.jars[j]);
    if (left === 0) void this.ctx.say('pantry.jar-none', { ingredient: jarName(c, j) });
    else void this.ctx.say('pantry.jar', { ingredient: jarName(c, j), n: capital(numberWord(left)) });
  }

  /** A wishing friend's guest name, as spoken ("Bear"). */
  private wisherName(w: number) {
    return capital(GUESTS[this.picnic.wishers![w]]);
  }

  /** The words of wish `w`: the friend and the wished ingredient. */
  private wishWords(w: number) {
    const c = this.picnic.case;
    return { friend: this.wisherName(w), ingredient: INGREDIENT_WORDS[c.ingredients[c.wishes![w]]][1] };
  }

  /** A wishing friend says the wish; never a wrong answer, and free while laid too. */
  private tapWish(w: number) {
    if (this.finished || this.phase !== 'plan') return;
    this.idle = 0;
    this.talk++;
    this.wishHeard = true;
    sfx.pop(3 + w * 2);
    this.bounce(this.wishers[w]);
    this.wishCritters[w]?.hop(0.5);
    void this.ctx.say('pantry.wish.friend', this.wishWords(w));
  }

  private tapCard(i: number) {
    if (this.finished) return;
    if (this.phase !== 'plan') return this.notNow(this.cards[i]);
    const dish = this.picnic.order[i];
    // Level 1: a placed dish's card puts it back. Level 2: a card tap always makes one more batch.
    if (!this.batches && this.selection.includes(dish)) {
      this.putBack(this.selection.indexOf(dish));
      return;
    }
    if (this.selection.length === this.n) {
      // The blanket is full: a wobble and a reminder, never a miss.
      this.idle = 0;
      sfx.tick();
      this.wobble(this.cards[i]);
      this.places.forEach((p) => this.bounce(p));
      void this.ctx.say(this.batches ? 'pantry.batch.full' : 'pantry.full');
      return;
    }
    this.place(dish);
  }

  private tapPlace(k: number) {
    if (this.finished) return;
    if (this.phase !== 'plan') return this.notNow(this.places[k]);
    if (k < this.selection.length) this.putBack(k);
  }

  private place(dish: number) {
    this.touched();
    const c = this.picnic.case;
    const before = remaining(c, this.selection);
    const k = this.selection.length;
    this.selection.push(dish);
    this.draw();
    // Each token the jars could give hops from its jar to the dish, one by one, with a rising note.
    const gen = this.gen;
    let n = 0;
    const left = before.map((v) => Math.max(0, v));
    for (const slot of this.slotArt[k]) {
      if (!slot.filled) continue;
      const slots = jarSlots(c);
      const from = slots[Math.min(slots.length - 1, Math.max(0, left[slot.jar] - 1))];
      left[slot.jar]--;
      const jar = this.jars[slot.jar];
      this.fly(
        c.ingredients[slot.jar],
        { x: jar.x + from.x, y: jar.y + from.y },
        { x: this.places[k].x + slot.node.x, y: this.places[k].y + slot.node.y },
        slot.node,
        n * 0.13,
        2 + n,
        gen,
      );
      n++;
    }
    const made = this.selection.filter((d) => d === dish).length;
    if (made > 1)
      // A second or third batch says the multiplied need: the moment a dish made twice takes twice its tokens.
      void this.ctx.say('pantry.batch.times', {
        dish: c.dishes[dish].name,
        times: timesWord(made),
        cost: countPhrase(c, times(c.dishes[dish].cost, made)),
      });
    else
      void this.ctx.say('pantry.dish', {
        dish: c.dishes[dish].name,
        cost: countPhrase(c, c.dishes[dish].cost),
      });
  }

  /** Takes the batch on place `k` off; the later places close up. */
  private putBack(k: number) {
    this.touched();
    const c = this.picnic.case;
    const before = remaining(c, this.selection).map((v) => Math.max(0, v));
    const from = { x: this.places[k].x, y: this.places[k].y + 55 };
    this.selection.splice(k, 1);
    this.draw();
    // Its tokens go home; the other batches' outlines fill from the refilled jar (the redraw shows them filled).
    const gen = this.gen;
    const after = remaining(c, this.selection).map((v) => Math.max(0, v));
    let n = 0;
    for (let j = 0; j < 3; j++) {
      for (let s = before[j]; s < after[j]; s++) {
        const token = this.jarTokens[j].children[s];
        if (!token) continue;
        this.fly(
          c.ingredients[j],
          from,
          { x: this.jars[j].x + token.x, y: this.jars[j].y + token.y },
          token,
          n * 0.08,
          5 - Math.min(n, 4),
          gen,
        );
        n++;
      }
    }
    sfx.pop(4);
  }

  private ring() {
    if (this.finished) return;
    if (this.phase !== 'plan') return this.notNow(this.bell);
    const c = this.picnic.case;
    this.bounce(this.bell);
    if (this.selection.length < this.n) {
      this.touched();
      sfx.tick();
      void this.ctx.say(this.batches ? 'pantry.batch.need' : 'pantry.need-two');
      return;
    }
    if (fits(c, this.selection)) {
      this.touched();
      this.lay();
      return;
    }
    // A pair the pantry cannot cover: the plan stays as she left it. One miss in the first pass, free in Another way?
    // A hint already glowing stays (the plan has not changed), so the same step is never counted twice.
    this.idle = 0;
    const talk = ++this.talk;
    const whys = explain(c, this.selection);
    const [why, why2] = whys;
    const due = !this.again && missOnRequest(this.t);
    if (this.again) sfx.tick();
    else sfx.boing();
    const wish = reasonFor(c, this.selection);
    if (wish && 'wish' in wish) {
      // Level 3: a pair that keeps only one wish. The friend's bubble and both dishes bounce; the jars are not the reason.
      this.bounce(this.wishers[wish.wish]);
      this.places.forEach((p) => this.bounce(p));
      if (due) this.showHint(false);
      const reason = this.ctx.say('pantry.wish.miss', {
        ...this.wishWords(wish.wish),
        first: c.dishes[this.selection[0]].name,
        second: c.dishes[this.selection[1]].name,
      });
      void reason.then(() => {
        if (due && this.ctx.alive && !this.finished && talk === this.talk) this.sayHint();
      });
      return;
    }
    for (const w of whys) {
      this.bounce(this.jars[w.jar]);
      for (const slots of this.slotArt) for (const s of slots) if (s.jar === w.jar) this.bounce(s.node);
    }
    // Her second miss on this picnic shows the hint at once; its words wait for the reason, and are dropped if she moves on.
    if (due) this.showHint(false);
    const short = (w: typeof why) => ({
      sum: numberWord(w.sum),
      ingredient: ingredientWord(c.ingredients[w.jar], w.sum),
      n: numberWord(w.pantry),
    });
    const reason = !this.batches
      ? this.ctx.say('pantry.short', {
          first: c.dishes[this.selection[0]].name,
          second: c.dishes[this.selection[1]].name,
          ...short(why),
        })
      : why2
        ? this.ctx.say('pantry.batch.short-two', {
            menu: menuPhrase(c, this.selection),
            ...short(why),
            sum2: short(why2).sum,
            ingredient2: short(why2).ingredient,
            n2: short(why2).n,
          })
        : this.ctx.say('pantry.batch.short', { menu: menuPhrase(c, this.selection), ...short(why) });
    void reason.then(() => {
      if (due && this.ctx.alive && !this.finished && talk === this.talk) this.sayHint();
    });
  }

  private lay() {
    const c = this.picnic.case;
    const menu = [...this.selection];
    const left = remaining(c, menu);
    const before = this.laid.find((l) => !sameMenu(l.menu, menu));
    const repeat = this.laid.some((l) => sameMenu(l.menu, menu));
    this.phase = 'laid';
    if (!repeat) this.laid.push({ menu, left });
    sfx.bell(4, 0.3);
    sfx.sparkle();
    this.ctx.pet.cheer();
    const gen = this.gen + 1;
    this.friends.forEach((f, i) => {
      f.visible = true;
      f.scale.set(0);
      void this.ctx.tw
        .to(f.scale, { x: 0.3, y: 0.3 }, { duration: 0.35, delay: 0.12 * i, ease: ease.outBack })
        .then(() => {
          if (gen === this.gen && this.ctx.alive) f.hop(0.7);
        });
    });
    this.draw();
    const now = countSentence(c, left);
    if (this.again && repeat) void this.ctx.say('pantry.same');
    else if (this.again && before)
      void this.ctx.say('pantry.compare', {
        now: now || 'Nothing',
        before: countPhrase(c, before.left) || 'nothing',
      });
    else if (now) void this.ctx.say('pantry.left', { leftovers: now });
    else void this.ctx.say('pantry.left-none');
  }

  /** Another way?: the dishes go back and the picnic may be laid again. Nothing in this pass is a miss or a hint. */
  private anotherWay() {
    if (this.finished || this.phase !== 'laid') return;
    this.touched();
    this.again = true;
    this.phase = 'plan';
    this.selection = [];
    sfx.pop(5);
    this.draw();
    void this.ctx.instruct('pantry.another');
  }

  private next() {
    if (this.finished || !(this.phase === 'laid' || this.again)) return;
    this.touched();
    sfx.pop(7);
    this.at++;
    if (this.at >= this.round.length) {
      this.finished = true;
      this.draw();
      this.ctx.finish(tally(this.t));
      return;
    }
    nextRequest(this.t);
    this.again = false;
    this.phase = 'plan';
    this.selection = [];
    this.laid = [];
    this.idleShown = false;
    this.wishHeard = false;
    this.build();
    void this.ctx.instruct(this.instruction);
  }

  // --- help ---

  private nextStep(): Repair {
    return repair(this.picnic.case, this.selection, {
      laid: this.laid.map((l) => l.menu),
      order: this.picnic.order,
    });
  }

  /** One repair step glows and, when asked for, is named. A hint already glowing is repeated without counting again. */
  private showHint(spoken: boolean) {
    const step = this.nextStep();
    const same = JSON.stringify(step) === JSON.stringify(this.hintStep);
    if (!same) {
      this.hintStep = step;
      if (!this.again) hinted(this.t);
    }
    this.redrawGlow();
    if (spoken) this.sayHint();
  }

  /** Names the step that is glowing. */
  private sayHint() {
    const c = this.picnic.case;
    const step = this.hintStep;
    if (!step || step === 'next') return;
    if (step === 'lay') void this.ctx.say('pantry.hint-lay');
    else if ('add' in step) void this.ctx.say('pantry.hint-add', { dish: c.dishes[step.add].name });
    else void this.ctx.say('pantry.hint-back', { dish: c.dishes[step.putBack].name });
  }

  askForHint() {
    if (this.finished) return;
    this.idle = 0;
    if (this.phase === 'laid') {
      // Nothing left to work out: Next glows, and it is not a hint.
      this.hintStep = 'next';
      this.redrawGlow();
      return;
    }
    this.showHint(true);
  }

  private hintBox(): Box | null {
    const l = this.layout;
    const step = this.hintStep;
    if (!step) return null;
    if (step === 'next') return l.next;
    if (step === 'lay') return l.bell;
    if ('add' in step) return l.cards[this.picnic.order.indexOf(step.add)];
    // A repeated dish glows its most recently placed batch: the one a hint puts back.
    const k = this.selection.lastIndexOf(step.putBack);
    return k < 0 ? null : l.places[k];
  }

  private redrawGlow() {
    this.glow.clear();
    const b = this.hintBox();
    if (!b) return;
    this.glow
      .roundRect(b.x - b.w / 2 - 6, b.y - b.h / 2 - 6, b.w + 12, b.h + 12, 30)
      .stroke({ width: 9, color: swatch.yellow.fill })
      .roundRect(b.x - b.w / 2 - 11, b.y - b.h / 2 - 11, b.w + 22, b.h + 22, 34)
      .stroke({ width: 3, color: swatch.yellow.line });
  }

  // --- drawing ---

  private bounce(node: Container) {
    this.ctx.tw.kill(node.scale);
    node.scale.set(1.12);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
  }

  private wobble(node: Container) {
    this.ctx.tw.kill(node);
    node.rotation = 0.07;
    void this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.4, ease: ease.outElastic });
  }

  private fly(
    kind: Parameters<typeof tokenArt>[0],
    from: { x: number; y: number },
    to: { x: number; y: number },
    lands: Container,
    delay: number,
    step: number,
    gen: number,
  ) {
    const flyer = tokenArt(kind, TOKEN);
    flyer.position.set(from.x, from.y);
    lands.alpha = 0;
    this.fx.addChild(flyer);
    void this.ctx.tw.wait(delay).then(() => {
      if (gen === this.gen && this.ctx.alive) sfx.marimba(step, 0.3);
    });
    void this.ctx.tw
      .to(flyer, { x: to.x, y: to.y }, { duration: 0.3, delay, ease: ease.outQuad })
      .then(() => {
        if (gen !== this.gen || !this.ctx.alive) return;
        lands.alpha = 1;
        flyer.destroy({ children: true });
      });
  }

  private clearFlyers() {
    for (const f of this.fx.removeChildren()) {
      this.ctx.tw.kill(f);
      f.destroy({ children: true });
    }
  }

  /** A new picnic's jars and cards. */
  private build() {
    const { case: c } = this.picnic;
    this.jars.forEach((jar, j) => {
      jar.removeChildren().forEach((ch) => ch.destroy({ children: true }));
      const tokens = new Container();
      tokens.eventMode = 'none';
      this.jarTokens[j] = tokens;
      const art = jarArt(c.ingredients[j]);
      art.eventMode = 'none';
      jar.addChild(art, tokens);
    });
    this.drawCards();
    this.wishers.forEach((wisher, w) => {
      if (this.wishCritters[w]) this.ctx.untrack(this.wishCritters[w]);
      wisher.removeChildren().forEach((ch) => ch.destroy({ children: true }));
      const critter = this.ctx.track(new Critter(CRITTERS[GUESTS[this.picnic.wishers![w]]]));
      critter.eventMode = 'none';
      critter.scale.set(0.28);
      critter.position.set(-28, 62);
      const bubble = wishBubbleArt(c.ingredients[c.wishes![w]]);
      bubble.position.set(22, -28);
      this.wishCritters[w] = critter;
      this.wishBubbles[w] = bubble;
      wisher.addChild(critter, bubble);
    });
    this.draw();
  }

  /** The cards for the current picnic, sized to the layout (level 3's are wider upright and shorter sideways). */
  private drawCards() {
    const { case: c, order } = this.picnic;
    this.cards.forEach((card, i) => {
      card.removeChildren().forEach((ch) => ch.destroy({ children: true }));
      const box = this.layout.cards[i];
      const badge = badgeArt();
      badge.position.set(box.w / 2 - 22, -box.h / 2 + 19);
      this.badges[i] = badge;
      card.addChild(cardArt(c, c.dishes[order[i]], box.w, box.h), badge);
    });
  }

  /** The jars, the blanket's dishes with their tokens and outlines, and which controls show: always the true state. */
  private draw() {
    this.gen++;
    this.clearFlyers();
    const { case: c, order } = this.picnic;
    const left = remaining(c, this.selection);
    this.jarTokens.forEach((tokens, j) => {
      tokens.removeChildren().forEach((ch) => ch.destroy({ children: true }));
      const slots = jarSlots(c);
      for (let s = 0; s < Math.max(0, left[j]); s++) {
        const t = tokenArt(c.ingredients[j], TOKEN);
        t.position.set(slots[s].x, slots[s].y);
        tokens.addChild(t);
      }
    });
    const got = allocation(c, this.selection);
    this.places.forEach((place, k) => {
      this.placeArtAt[k]?.destroy({ children: true });
      const art = new Container();
      art.eventMode = 'none';
      this.placeArtAt[k] = art;
      place.addChild(art);
      this.slotArt[k] = [];
      const dish = this.selection[k];
      if (dish === undefined) {
        art.addChild(placeArt());
        return;
      }
      const picture = dishArt(c, c.dishes[dish], 120);
      picture.position.set(0, -40);
      art.addChild(picture);
      const cost = c.dishes[dish].cost;
      const mine = got[k];
      const total = cost[0] + cost[1] + cost[2];
      let i = 0;
      for (let j = 0; j < 3; j++) {
        for (let n = 0; n < cost[j]; n++) {
          const filled = n < mine[j];
          const node = filled ? tokenArt(c.ingredients[j], TOKEN) : outlineArt(c.ingredients[j], TOKEN);
          node.position.set((i - (total - 1) / 2) * 50, 62);
          art.addChild(node);
          this.slotArt[k].push({ jar: j, node, filled });
          i++;
        }
      }
    });
    this.cards.forEach((card, i) => {
      const made = this.selection.filter((d) => d === order[i]).length;
      // Level 1 dims a placed dish's card; level 2's cards never dim and count batches past one.
      card.alpha = !this.batches && made ? 0.45 : 1;
      this.badges[i]?.setCount(this.batches ? made : 0);
    });
    const laid = this.phase === 'laid';
    this.bell.alpha = laid || this.finished ? 0.4 : 1;
    this.nextButton.visible = laid || this.again;
    this.anotherButton.visible = laid && !this.finished;
    if (!laid) for (const f of this.friends) f.visible = false;
    // Level 3: the wishing friends wait beside the blanket while she plans, a heart on each kept wish; laid, they are on the cushions.
    this.wishers.forEach((wisher, w) => {
      wisher.visible = !laid && !this.finished;
      this.wishBubbles[w]?.setKept(wishKept(c, this.selection, w));
    });
    this.redrawGlow();
  }

  resize(v: View) {
    const l = (this.layout = pantryLayout(v.w, v.h, !!v.upright, this.n, this.cardCount));
    const hit = (node: Container, b: Box) => (node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h));
    this.jars.forEach((jar, j) => hit(jar, l.jars[j]));
    this.places.forEach((p, k) => hit(p, l.places[k]));
    this.cards.forEach((card, i) => hit(card, l.cards[i]));
    this.wishers.forEach((wisher, w) => hit(wisher, l.wishers[w]));
    const at = (node: Container, b: { x: number; y: number }) => node.position.set(b.x, b.y);
    const first = l.jars[0],
      last = l.jars[2];
    this.shelf
      .clear()
      .roundRect(first.x - 105, first.y + 78, last.x - first.x + 210, 22, 8)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    this.blanket?.destroy({ children: true });
    this.blanket = picnicBlanket(l.blanket.w, l.blanket.h);
    at(this.blanket, l.blanket);
    this.jars.forEach((jar, j) => at(jar, l.jars[j]));
    this.places.forEach((p, k) => at(p, l.places[k]));
    this.cards.forEach((card, i) => at(card, l.cards[i]));
    this.wishers.forEach((wisher, w) => at(wisher, l.wishers[w]));
    this.cushions.forEach((cu, i) => at(cu, l.seats[i]));
    this.friends.forEach((f, i) => f.position.set(l.seats[i].x, l.seats[i].y + 6));
    at(this.bell, l.bell);
    for (const [node, kind, b] of [
      [this.nextButton, 'next', l.next],
      [this.anotherButton, 'another', l.another],
    ] as const) {
      node.removeChildren().forEach((ch) => ch.destroy({ children: true }));
      node.addChild(controlArt(kind, b.w, b.h));
      node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      at(node, b);
    }
    // Back to front: shelf, blanket, cushions, places, friends, jars, cards, controls, flying tokens, the hint glow.
    this.root.addChild(
      this.shelf,
      this.blanket,
      ...this.cushions,
      ...this.places,
      ...this.friends,
      ...this.wishers,
      ...this.jars,
      ...this.cards,
      this.bell,
      this.anotherButton,
      this.nextButton,
      this.fx,
      this.glow,
    );
    if (this.jarTokens.length) {
      this.drawCards();
      this.draw();
    } else this.build();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.fx.children.length) return null;
    if (this.phase === 'laid') return { tap: { on: this.nextButton }, pause: 1.6 };
    // Level 3: hear the first friend's wish once, before any dish.
    if (this.wishers.length && !this.wishHeard && !this.selection.length && !this.again)
      return { tap: { on: this.wishers[0] }, pause: 1.6 };
    const step = this.nextStep();
    if (step === 'lay') return { tap: { on: this.bell }, pause: 1.8 };
    if ('add' in step) return { tap: { on: this.cardOf(step.add) }, pause: 1.1 };
    return { tap: { on: this.places[this.selection.lastIndexOf(step.putBack)] }, pause: 0.9 };
  }

  update(dt: number) {
    this.clock += dt;
    if (this.hintStep) this.glow.alpha = 0.7 + 0.3 * Math.sin(this.clock * 5);
    if (this.finished || this.ctx.demo || this.again || this.phase !== 'plan' || this.idleShown) return;
    this.idle += dt;
    if (this.idle >= IDLE_GLOW) {
      this.idleShown = true;
      this.showHint(false);
    }
  }

  destroy() {
    this.finished = true;
    for (const f of [...this.friends, ...this.wishCritters]) this.ctx.untrack(f);
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new PicnicPantry(ctx);
