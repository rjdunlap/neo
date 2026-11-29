import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import { spread, type View } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { FONT } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  cardToTap,
  inTurn,
  LESSON_ROUNDS,
  LESSONS,
  makeRounds,
  turned,
  opposites,
  oppLayout,
  planFor,
  word,
  type Card,
  type Concept,
  type OppPlan,
  type OppRound,
  unParts,
} from './logic';
import { picture } from './common';

/** Level 6's flipped pictures, small in the row along the bottom (about 75 units across). */
const ROW_SCALE = 0.44;
/** Seconds of quiet in the lesson's together step before the opposite glows and the pet asks again. */
const LESSON_NUDGE = 6;

/** Level 9's speaker: a cone and two sound waves, drawn in ink. */
function speakerGlyph(): Graphics {
  return new Graphics()
    .poly([-22, -8, -10, -8, 4, -20, 4, 20, -10, 8, -22, 8])
    .fill(ink)
    .moveTo(12, -10)
    .arc(8, 0, 14, -0.8, 0.8)
    .stroke({ width: 4, color: ink, cap: 'round' })
    .moveTo(16, -18)
    .arc(8, 0, 24, -0.8, 0.8)
    .stroke({ width: 4, color: ink, cap: 'round' });
}

/**
 * Level 10's ask: the un- word in print, its "un" in a bubble of its own ("un" | "zipped"), beside a small speaker. Reading
 * is optional: the word is always heard, and a tap on the bubble says it again. Returns the bubble.
 */
function unWord(concept: Concept): { node: Container } {
  const [un, base] = unParts(concept);
  const style = { fontFamily: FONT, fontSize: 52, fontWeight: '600', fill: ink } as const;
  const prefix = new Text({ text: un, style: { ...style, fill: 0xffffff } });
  const rest = new Text({ text: base, style });
  prefix.anchor.set(0, 0.5);
  rest.anchor.set(0, 0.5);
  const pw = prefix.width + 24;
  const glyph = speakerGlyph();
  glyph.scale.set(1.1);
  const lead = 72;
  const w = lead + pw + 8 + rest.width;
  const left = -w / 2;
  glyph.position.set(left + 24, 0);
  const pill = new Graphics()
    .roundRect(left + lead, -36, pw, 72, 30)
    .fill(swatch.purple.fill)
    .stroke({ width: 4, color: swatch.purple.line });
  prefix.position.set(left + lead + 12, -2);
  rest.position.set(left + lead + pw + 8, -2);
  const half = { w: w / 2 + 30, h: 66 };
  const bubble = new Graphics()
    .roundRect(-half.w, -half.h, 2 * half.w, 2 * half.h, 40)
    .fill(0xffffff)
    .stroke({ width: 6, color: swatch.purple.line });
  const node = new Container();
  node.addChild(bubble, glyph, pill, prefix, rest);
  return { node };
}

/** Level 11's ask: the word in print beside a small speaker; reading is optional and a tap says the word again. */
function twoWord(text: string): Container {
  const label = new Text({
    text,
    style: { fontFamily: FONT, fontSize: 56, fontWeight: '600', fill: ink },
  });
  label.anchor.set(0, 0.5);
  const glyph = speakerGlyph();
  glyph.scale.set(1.1);
  const lead = 72;
  const w = lead + label.width;
  glyph.position.set(-w / 2 + 24, 0);
  label.position.set(-w / 2 + lead, -2);
  const half = { w: w / 2 + 34, h: 66 };
  const bubble = new Graphics()
    .roundRect(-half.w, -half.h, 2 * half.w, 2 * half.h, 40)
    .fill(0xffffff)
    .stroke({ width: 6, color: swatch.purple.line });
  const node = new Container();
  node.addChild(bubble, glyph, label);
  return node;
}

interface CardView {
  card: Card;
  node: Container;
  bg: Graphics;
  done: boolean;
}

class Opposites implements Game {
  readonly plan: OppPlan;
  readonly rounds: OppRound[];
  readonly cards: CardView[] = [];
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  picked: CardView | null = null;

  private readonly backdrop: Backdrop;
  private readonly shown = new Container();
  private readonly glow = new Graphics();
  /** Level 8: the three places along the line, and the cards lined up in them so far. */
  private readonly slots = new Graphics();
  private lined: CardView[] = [];
  private view: View;
  private wrongs = 0;
  private glowing: CardView | null = null;
  private clock = 0;
  /** Level 6: the whole view takes every touch, and each flipped picture joins the row. */
  private readonly catcher = new Container();
  private readonly row = new Container();
  /** Level 6: the picture flying to the row, which a resize leaves to finish its flight. */
  private flying: Container | null = null;
  private wiggling = false;
  private destroyed = false;
  /** Level 9: the hidden picture has been shown, after this round's first miss. */
  revealed = false;
  /** Level 9: the speaker is turning round to the picture. */
  private revealing = false;
  /**
   * The pet's lesson (levels 1 and 3): `played` once it has opened the round, `queued` when "Show me how" asks for it
   * again, `on` while it plays, and her step in it: the picture whose opposite she finds.
   */
  readonly lesson: {
    on: boolean;
    queued: boolean;
    played: boolean;
    step: { ask: Card; idle: number; done: () => void } | null;
  } = { on: false, queued: false, played: false, step: null };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.rounds = makeRounds(this.plan, ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0xffe9b8, 0xfff8ec],
        hills: [0xc8ecb0, 0xa6de8e],
        horizon: 0.75,
        clouds: 2,
        sun: false,
        seed: 17,
      },
      ctx.view,
    );
    this.glow.eventMode = 'none';
    this.shown.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.shown, this.glow);
    if (this.plan.hidden || this.plan.mode === 'un' || this.plan.mode === 'two') {
      // Level 9: the ask bubble is a speaker button; level 10: the printed un- word. A tap says the word again.
      this.shown.eventMode = 'static';
      this.shown.hitArea = new Rectangle(-95, -95, 190, 190);
      onTap(this.shown, () => this.replay(), { cooldown: 400 });
    }
    if (this.plan.mode === 'order') {
      this.slots.eventMode = 'none';
      ctx.stage.addChildAt(this.slots, 1);
    }
    if (this.plan.big) {
      // The whole screen flips the card: a touch beside it, on the sky or the hills counts the same.
      this.catcher.hitArea = new Rectangle(0, 0, ctx.view.w, ctx.view.h);
      this.row.eventMode = 'none';
      ctx.stage.addChildAt(this.catcher, 1);
      ctx.stage.addChild(this.row);
      onTap(this.catcher, () => void this.bigTouch(), { cooldown: 300 });
    }
  }

  get round() {
    return this.rounds[this.index];
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const mode = this.plan.mode;
    const l = oppLayout(v, this.plan, this.cards.length);
    if (this.plan.big) {
      this.catcher.hitArea = new Rectangle(0, 0, v.w, v.h);
      this.cards.forEach((c) => c.node.position.set(l.spots[0].x, l.spots[0].y));
      this.layoutRow();
    } else if (mode === 'order') {
      // Unplaced cards wait in the top row; lined-up ones stay in their places on the line.
      this.cards.forEach((c, i) => {
        const k = this.lined.indexOf(c);
        c.node.position.set(k < 0 ? l.spots[i].x : l.line!.xs[k], k < 0 ? l.spots[i].y : l.line!.y);
      });
      this.drawSlots();
    } else this.cards.forEach((c, i) => c.node.position.set(l.spots[i].x, l.spots[i].y));
    // Cards grow only as far as the row leaves room, so their tap areas never overlap.
    if (!this.busy && mode !== 'switch') this.cards.forEach((c) => c.node.scale.set(l.s));
    this.shown.position.set(l.shown.x, l.shown.y);
    if ((mode === 'un' || mode === 'two') && this.shown.children[0]) {
      // The printed word and its tap area grow together on an upright phone.
      const word = this.shown.children[0];
      const k = l.word;
      word.scale.set(k);
      const b = word.getLocalBounds();
      this.shown.hitArea = new Rectangle(b.x * k, b.y * k, b.width * k, b.height * k);
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.nudgeLesson(dt);
    const g = this.glow.clear();
    if (this.glowing && !this.busy) {
      const r = 100 * this.glowing.node.scale.y;
      g.roundRect(this.glowing.node.x - r, this.glowing.node.y - r, 2 * r, 2 * r, 36).stroke({
        width: 7 + 2 * Math.sin(this.clock * 5),
        color: swatch.yellow.fill,
      });
    }
  }

  /**
   * The ghost finger on the how-to card: tap the picture (it flips), the one named, the opposite, or each pair in turn. At
   * level 6 it touches the grass beside the big card, since anywhere flips it.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.lesson.on || !this.round) return null;
    if (this.plan.big)
      return {
        tap: { on: this.catcher, x: this.view.w * 0.82, y: this.view.h * 0.6 },
        receiver: this.catcher,
      };
    const picked = this.picked ? this.cards.indexOf(this.picked) : null;
    const i = cardToTap(
      this.plan,
      this.round,
      this.cards.map((c) => c.done),
      picked,
    );
    return i === null ? null : { tap: { on: this.cards[i].node } };
  }

  destroy() {
    this.destroyed = true;
  }

  /** Level 8's layout (its line of places and the cards' scale) on the current view. */
  private orderLayout() {
    const l = oppLayout(this.view, this.plan, 3);
    return { s: l.s, line: l.line! };
  }

  /** Level 8's line: three pale places with an arrow between each, pointing from the end named first. */
  private drawSlots() {
    const { s, line } = this.orderLayout();
    const r = 85 * s;
    const g = this.slots.clear();
    for (const x of line.xs)
      g.roundRect(x - r, line.y - r, 2 * r, 2 * r, 30 * s)
        .fill({ color: 0xffffff, alpha: 0.35 })
        .stroke({ width: 5, color: wood.line, alpha: 0.35 });
    for (let k = 0; k < 2; k++) {
      const x = (line.xs[k] + line.xs[k + 1]) / 2;
      g.poly([x - 8, line.y - 14, x + 10, line.y, x - 8, line.y + 14]).fill({ color: wood.line, alpha: 0.5 });
    }
  }

  /**
   * Level 8: a card tapped in turn lifts, slides into its place on the line and settles, and its word is said. A glow (the
   * hint) moves on to the next one. The third names the whole line, end to end ("Empty, half full, full!").
   */
  private async lineUp(c: CardView) {
    this.busy = true;
    c.done = true;
    this.lined.push(c);
    this.drawCard(c, true);
    const k = this.lined.length - 1;
    const last = k === 2;
    if (!last) void this.ctx.say('opp.word', { word: word(c.card) });
    const { s, line } = this.orderLayout();
    sfx.whoosh();
    await this.ctx.tw.to(c.node.scale, { x: s * 1.12, y: s * 1.12 }, { duration: 0.1 });
    if (this.destroyed) return;
    await this.ctx.tw.to(c.node, { x: line.xs[k], y: line.y }, { duration: 0.35, ease: ease.inOutSine });
    if (this.destroyed) return;
    await this.ctx.tw.to(c.node.scale, { x: s, y: s }, { duration: 0.12, ease: ease.outBack });
    if (this.destroyed) return;
    sfx.pop(5 + k);
    // Settle wherever a resize moved the line during the slide.
    this.resize(this.view);
    if (!last) {
      if (this.glowing)
        this.glowing =
          this.cards.find((x) => !x.done && inTurn(this.round, x.card, this.lined.length)) ?? null;
      this.busy = false;
      return;
    }
    this.glowing = null;
    sfx.sparkle();
    this.ctx.pet.cheer();
    const [a, m, b] = this.lined.map((x) => word(x.card));
    // The whole line is heard out: the two ends named out loud, with the middle between them.
    await this.ctx.say('opp.lined', { a, m, b });
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.3);
    if (this.destroyed) return;
    await this.next();
  }

  /**
   * Level 7's hint, after two misses: the two ends light up, then the one in between them glows. The cards already stand
   * in their true order, so the middle is the one between the lit ends.
   */
  private async lightEnds() {
    this.busy = true;
    const ends = this.cards.filter((c) => !c.card.mid);
    for (const c of ends) this.drawCard(c, true);
    await this.ctx.tw.wait(0.8);
    if (this.destroyed) return;
    for (const c of ends) this.drawCard(c, false);
    this.busy = false;
  }

  // Level 6: one big card -------------------------------------------------------------------

  /** Where the `i`th flipped picture sits in the row along the bottom, clear of the corner pet. */
  private rowSpot(i: number) {
    const v = this.view;
    const xs = spread(this.plan.rounds, 240, v.w - 120, 96);
    return { x: xs[i], y: v.h - 80 };
  }

  private layoutRow() {
    this.row.children.forEach((p, i) => {
      if (p !== this.flying) p.position.copyFrom(this.rowSpot(i));
    });
  }

  /** A touch while the card is flipping, moving or arriving still answers: a soft pop, and the card wiggles if it is up. */
  private async wiggle() {
    const c = this.cards[0];
    if (this.wiggling) return;
    sfx.pop(3);
    if (!c || !c.node.visible) return;
    this.wiggling = true;
    const node = c.node;
    await this.ctx.tw.to(node, { rotation: 0.08 }, { duration: 0.08 });
    await this.ctx.tw.to(node, { rotation: -0.06 }, { duration: 0.1 });
    await this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.08 });
    this.wiggling = false;
  }

  /**
   * A touch anywhere: the big card flips to its opposite while the word is said and the picture acts it, then a small
   * copy flies to the row along the bottom and stays, and the next card grows in. The last word is heard out.
   */
  private async bigTouch() {
    if (this.finished) return;
    const c = this.cards[0];
    if (this.busy || !c) return void this.wiggle();
    this.busy = true;
    sfx.pop(5);
    const to: Card = { ...c.card, side: (1 - c.card.side) as 0 | 1 };
    await this.flip(c, to);
    if (this.destroyed) return;
    const said = this.ctx.say('opp.word', { word: word(to) });
    await this.act(c);
    if (this.destroyed) return;
    const kept = new Container();
    const bg = new Graphics();
    kept.addChild(bg, picture(to));
    this.drawCard({ card: to, node: kept, bg, done: true }, false);
    kept.position.copyFrom(c.node.position);
    kept.scale.set(c.node.scale.x);
    kept.rotation = 0;
    c.node.visible = false;
    this.row.addChild(kept);
    this.flying = kept;
    const spot = this.rowSpot(this.row.children.length - 1);
    sfx.whoosh();
    void this.ctx.tw.to(kept.scale, { x: ROW_SCALE, y: ROW_SCALE }, { duration: 0.45, ease: ease.inOutSine });
    await this.ctx.tw.to(kept, { x: spot.x, y: spot.y }, { duration: 0.45, ease: ease.inOutSine });
    if (this.destroyed) return;
    this.flying = null;
    this.layoutRow();
    sfx.pop(7);
    if (this.index + 1 >= this.rounds.length) await said;
    if (this.destroyed) return;
    void this.next();
  }

  private makeCard(card: Card, scale = 1): CardView {
    const node = new Container();
    const bg = new Graphics();
    node.addChild(bg, picture(card));
    node.scale.set(scale);
    const view: CardView = { card, node, bg, done: false };
    this.drawCard(view, false);
    // Level 6's card takes no touch of its own: the catcher behind it answers everywhere, the card included.
    if (this.plan.big) node.eventMode = 'none';
    else {
      node.hitArea = new Rectangle(-90, -90, 180, 180);
      onTap(node, () => void this.tap(view), { cooldown: 350 });
    }
    this.ctx.stage.addChild(node);
    return view;
  }

  private drawCard(c: CardView, on: boolean) {
    c.bg
      .clear()
      .roundRect(-85, -85, 170, 170, 30)
      .fill(on ? swatch.yellow.light : 0xffffff)
      .stroke({ width: 6, color: on ? swatch.yellow.line : wood.line });
  }

  private async next() {
    this.busy = true;
    if (this.lessonDue() && this.index + 1 < this.rounds.length) await this.teach();
    this.index++;
    this.wrongs = 0;
    this.glowing = null;
    this.picked = null;
    this.lined = [];
    this.revealed = false;
    if (this.index >= this.rounds.length) return void this.finale();
    this.clearBoard();
    const r = this.round;
    for (const card of r.cards) this.cards.push(this.makeCard(card, this.cardScale(r.cards.length)));
    if (this.plan.mode === 'opposite') {
      if (!this.plan.hidden) this.showAsk(r.ask!);
      else {
        const bubble = new Graphics()
          .roundRect(-95, -95, 190, 190, 40)
          .fill(0xffffff)
          .stroke({ width: 6, color: swatch.purple.line });
        // Level 9: only the word; the picture waits behind a big speaker until the first miss.
        const glyph = speakerGlyph();
        glyph.scale.set(2.4);
        this.shown.addChild(bubble, glyph);
      }
    } else if (this.plan.mode === 'two') {
      // Level 11: the asked word in print (reading is optional); the bubble replays it.
      this.shown.addChild(twoWord(word(r.ask!)));
    } else if (this.plan.mode === 'un') {
      // Level 10: the un- word in print, its "un" in a bubble of its own; the whole bubble replays the word.
      this.shown.addChild(unWord(r.ask!.concept).node);
    }
    this.resize(this.view);
    for (const c of this.cards) {
      const s = c.node.scale.x;
      c.node.scale.set(0);
      void this.ctx.tw.to(c.node.scale, { x: s, y: s }, { duration: 0.3, ease: ease.outBack });
    }
    await this.ctx.tw.wait(0.35);
    this.busy = false;
    const mode = this.plan.mode;
    if (mode === 'switch')
      return this.index === 0
        ? this.ctx.instruct(this.plan.big ? 'opp.big' : 'opp.switch')
        : this.ctx.say('opp.word', { word: word(r.cards[0]) });
    if (mode === 'find') return this.ctx.instruct('opp.find', { word: word(r.ask!) });
    if (mode === 'un') return this.ctx.instruct('opp.un', this.unVars());
    if (mode === 'two') return this.ctx.instruct('opp.two', { word: word(r.ask!) });
    if (mode === 'opposite')
      return this.ctx.instruct(this.plan.hidden ? 'opp.heard' : 'opp.opposite', { word: word(r.ask!) });
    if (mode === 'between') return this.ctx.instruct('opp.between', this.ends());
    if (mode === 'order') return this.ctx.instruct('opp.order', this.ends());
    return this.ctx.instruct(mode === 'spot' ? 'opp.spot' : 'opp.pairs');
  }

  /** A card's size for the level's board. */
  private cardScale(count: number) {
    if (this.plan.mode === 'switch' && !this.plan.big) return 1.7;
    return oppLayout(this.view, this.plan, count).s;
  }

  /** Takes the last round's pictures and its shown word off the board. */
  private clearBoard() {
    this.glowing = null;
    for (const c of this.cards.splice(0)) c.node.destroy({ children: true });
    this.shown.removeChildren().forEach((c) => c.destroy({ children: true }));
  }

  /** The picture whose opposite is wanted, in its bubble above the row. */
  private showAsk(ask: Card) {
    const bubble = new Graphics()
      .roundRect(-95, -95, 190, 190, 40)
      .fill(0xffffff)
      .stroke({ width: 6, color: swatch.purple.line });
    this.shown.addChild(bubble, picture(ask));
  }

  /** The bubble's picture turns the other way (and back): an opposite is the same thing turned round. */
  private async turnAsk(to: Card) {
    const s = this.shown.scale.x;
    await this.ctx.tw.to(this.shown.scale, { x: 0 }, { duration: 0.14 });
    this.shown.removeChildAt(1).destroy({ children: true });
    this.shown.addChild(picture(to));
    await this.ctx.tw.to(this.shown.scale, { x: s }, { duration: 0.2, ease: ease.outBack });
  }

  // ----- the pet's lesson: level 1 (show) and level 3 (guided) -----

  /** The lesson opens the round's first card, and the next one after "Show me how". */
  private lessonDue(): boolean {
    if (!LESSONS.includes(this.ctx.level) || lessonStyle(this.ctx.band) === 'none') return false;
    return this.lesson.queued || (this.index < 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once if the board is waiting for her (the round in play comes back after the
   * lesson), otherwise before the next round. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !LESSONS.includes(this.ctx.level)) return;
    this.lesson.queued = true;
    if (this.busy) return;
    this.busy = true;
    this.index--;
    void this.next();
  }

  /**
   * Level 1 reaches lap and toddler, so it is `show`: the pet flips one big card (big bear, small bear) with its act and
   * says the pair, then she plays. Level 3 reaches preschool and pre-K, so it is `guided`: the pet turns the bubble's big
   * bear the other way and it becomes the small bear on a card (watch); then she finds cold for hot, and the bubble turns
   * to match it (together). Nothing in it is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    this.busy = true;
    this.clearBoard();
    await this.ctx.teach?.(true);
    if (this.plan.mode === 'switch') await this.showFlip();
    else await this.guideOpposite();
    this.clearBoard();
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** Show: one big card flips to its opposite, with its act, and the pet says the two words. Three short lines. */
  private async showFlip() {
    const { ask } = LESSON_ROUNDS.show;
    const c = this.makeCard(ask, this.cardScale(1));
    this.cards.push(c);
    this.resize(this.view);
    c.node.scale.set(0);
    await this.ctx.tw.to(c.node.scale, { x: 1.7, y: 1.7 }, { duration: 0.3, ease: ease.outBack });
    await this.ctx.say('opplesson.show');
    await Promise.all([this.ctx.say('opp.word', { word: word(ask) }), this.act(c)]);
    const to = turned(ask);
    await this.flip(c, to);
    sfx.sparkle();
    this.ctx.pet.cheer();
    await Promise.all([this.ctx.say('opplesson.showPair', { a: word(ask), b: word(to) }), this.act(c)]);
    await this.ctx.tw.wait(0.4);
  }

  /** Guided: watch the bubble turn into its opposite on a card, then she finds one with the pet. */
  private async guideOpposite() {
    const { watch, together } = LESSON_ROUNDS;
    await this.ctx.say('opplesson.watch');
    await this.lessonBoard(watch);
    const right = this.cards.find((x) => opposites(x.card, watch.ask))!;
    await this.ctx.say('opplesson.this', { word: word(watch.ask) });
    await this.turnAsk(turned(watch.ask));
    this.drawCard(right, true);
    sfx.sparkle();
    await this.ctx.say('opplesson.flip', { word: word(watch.ask), other: word(right.card) });
    await this.ctx.say('opplesson.pair', { word: word(watch.ask), other: word(right.card) });
    await this.ctx.tw.wait(0.4);

    await this.ctx.say('opplesson.together');
    await this.lessonBoard(together);
    const ask = together.ask;
    await new Promise<void>((done) => {
      this.lesson.step = { ask, idle: 0, done };
      this.busy = false;
      void this.ctx.instruct('opplesson.find', { word: word(ask) });
    });
    this.lesson.step = null;
    this.busy = true;
    this.glowing = null;
    await this.ctx.tw.wait(0.5);
    await this.ctx.say('opplesson.you');
  }

  private async lessonBoard(r: OppRound & { ask: Card }) {
    this.clearBoard();
    for (const card of r.cards) this.cards.push(this.makeCard(card, this.cardScale(r.cards.length)));
    this.showAsk(r.ask);
    this.resize(this.view);
    for (const c of this.cards) {
      c.node.scale.set(0);
      void this.ctx.tw.to(c.node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
    }
    await this.ctx.tw.wait(0.4);
  }

  /** Her tap in the lesson: the opposite lights and the bubble turns to match it; another card is never a miss. */
  private async lessonTap(c: CardView) {
    const step = this.lesson.step;
    if (!step || this.busy) return;
    step.idle = 0;
    this.busy = true;
    sfx.pop(5);
    if (opposites(c.card, step.ask)) {
      this.glowing = null;
      this.drawCard(c, true);
      await this.turnAsk(turned(step.ask));
      sfx.sparkle();
      this.ctx.pet.cheer();
      await this.ctx.say('opplesson.pair', { word: word(step.ask), other: word(c.card) });
      return step.done();
    }
    await this.ctx.say('opplesson.no', { what: word(c.card), word: word(step.ask) });
    this.glowing = this.cards.find((x) => opposites(x.card, step.ask)) ?? null;
    this.busy = false;
  }

  /** A quiet board in her step: the opposite glows and the pet asks again. Never a hint. */
  private nudgeLesson(dt: number) {
    const step = this.lesson.step;
    if (!step || this.busy) return;
    step.idle += dt;
    if (step.idle < LESSON_NUDGE) return;
    step.idle = 0;
    this.glowing = this.cards.find((x) => opposites(x.card, step.ask)) ?? null;
    void this.ctx.say('opplesson.nudge', { word: word(step.ask) });
  }

  /**
   * See why, at the find-the-opposite levels (3 and 9): the picture she tapped turns round to its own opposite and back,
   * so she sees it belongs with something else ("night is the opposite of day, not of big").
   */
  private async whyNot(c: CardView) {
    const own = c.card;
    this.busy = true;
    await this.flip(c, turned(own));
    await this.ctx.tw.wait(1.4);
    await this.flip(c, own);
    if (!this.finished) this.busy = false;
  }

  private async flip(c: CardView, to: Card) {
    const s = c.node.scale.x;
    await this.ctx.tw.to(c.node.scale, { x: 0 }, { duration: 0.12 });
    c.node.removeChildAt(1).destroy({ children: true });
    c.node.addChild(picture(to));
    c.card = to;
    await this.ctx.tw.to(c.node.scale, { x: s }, { duration: 0.18, ease: ease.outBack });
  }

  /** Move only the picture inside its fixed card; layout and the generous tap target stay put. */
  private async act(c: CardView) {
    const pic = c.node.getChildAt<Container>(1);
    const { concept, side } = c.card;
    if (concept === 'size') {
      // Heavy stomps versus little tiptoes, both returning to the same resting pose.
      for (let step = 0; step < 2; step++) {
        await this.ctx.tw.to(
          pic,
          { y: side === 0 ? -9 : -4, rotation: side === 0 ? 0 : 0.04 },
          { duration: side === 0 ? 0.18 : 0.12 },
        );
        await this.ctx.tw.to(pic, { y: 0, rotation: 0 }, { duration: side === 0 ? 0.12 : 0.18 });
      }
    } else if (concept === 'speed') {
      await this.ctx.tw.to(pic, { x: 18 }, { duration: side === 0 ? 0.12 : 0.6, ease: ease.linear });
      await this.ctx.tw.to(pic, { x: 0 }, { duration: side === 0 ? 0.12 : 0.6, ease: ease.linear });
    } else if (concept === 'height') {
      await this.ctx.tw.to(pic, { y: side === 0 ? -14 : 14 }, { duration: 0.35, ease: ease.inOutSine });
      await this.ctx.tw.to(pic, { y: 0 }, { duration: 0.35, ease: ease.inOutSine });
    }
  }

  private async tap(c: CardView) {
    if (this.lesson.on) return this.lessonTap(c);
    if (this.busy || this.finished || c.done) return;
    const mode = this.plan.mode;
    sfx.pop(5);
    if (mode === 'switch') {
      // Tap: it flips to its opposite, and the word is said.
      this.busy = true;
      const to: Card = { ...c.card, side: (1 - c.card.side) as 0 | 1 };
      await this.flip(c, to);
      // The word starts with the act; the next card comes after the act and the 0.5 s, its word cutting this one
      // (U7 R4). The last card's word is heard out.
      const said = this.ctx.say('opp.word', { word: word(to) });
      await this.act(c);
      if (this.index + 1 >= this.rounds.length) await said;
      await this.ctx.tw.wait(0.5);
      return void this.next();
    }
    const r = this.round;
    if (mode === 'find')
      return void (word(c.card) === word(r.ask!)
        ? this.right([c])
        : this.wrong('opp.notfind', { what: word(c.card), word: word(r.ask!) }));
    if (mode === 'un')
      return void (word(c.card) === word(r.ask!)
        ? this.right([c], () => this.ctx.say('opp.isun', this.unVars()))
        : this.wrong('opp.notun', { what: word(c.card), word: word(r.ask!) }));
    if (mode === 'two') return void this.twoTap(c);
    if (mode === 'between')
      return void (c.card.mid
        ? this.right([c], () => this.ctx.say('opp.isbetween', { word: word(c.card) }))
        : this.wrong('opp.notbetween', { what: word(c.card), ...this.ends(c.card) }));
    if (mode === 'order') {
      // In turn from the end named first; a tap out of turn asks which comes first, or which comes after the last one.
      const placed = this.lined.length;
      if (inTurn(r, c.card, placed)) return void this.lineUp(c);
      return void (placed === 0
        ? this.wrong('opp.notfirst', { a: word(r.ask!) })
        : this.wrong('opp.notnext', { prev: word(this.lined[placed - 1].card) }));
    }
    if (mode === 'opposite') {
      if (opposites(c.card, r.ask!)) return void this.right([c]);
      // See why: her picture turns round to its own opposite while the pet says whose opposite it is.
      void this.whyNot(c);
      return void this.wrong('opplesson.whyNot', {
        what: word(c.card),
        own: word(turned(c.card)),
        word: word(r.ask!),
      });
    }
    // Pairs: the first tap picks, the second checks.
    if (!this.picked) {
      this.picked = c;
      this.drawCard(c, true);
      void this.ctx.say('opp.word', { word: word(c.card) });
      return;
    }
    const a = this.picked;
    this.picked = null;
    if (a === c) return void this.drawCard(c, false);
    if (opposites(a.card, c.card)) {
      a.done = c.done = true;
      this.drawCard(c, true);
      sfx.sparkle();
      void this.ctx.say('opp.pair', { a: word(a.card), b: word(c.card) });
      if (mode === 'spot' || this.cards.every((x) => x.done)) {
        this.busy = true;
        await this.ctx.tw.wait(1.2);
        return void this.next();
      }
      return;
    }
    this.drawCard(a, false);
    this.wrong('opp.notpair', { a: word(a.card), b: word(c.card) });
  }

  /**
   * Level 11: an opposite lights up and is kept (the first says to find one more, the second finishes the round, so either
   * comes first); a picture of the asked word itself is never a miss, only a gentle "that one is light too"; the unrelated
   * one is a miss. The one hint, after two misses, glows an opposite not yet found and moves to the other once one is.
   */
  private async twoTap(c: CardView) {
    const ask = word(this.round.ask!);
    const kind = c.card.two?.kind;
    if (!kind) return void this.wrong('opp.notopp', { what: word(c.card), word: ask });
    if (kind === 'same') return void this.ctx.say('opp.sametoo', { word: ask });
    if (kind !== 'right') return;
    c.done = true;
    this.drawCard(c, true);
    sfx.sparkle();
    const left = this.cards.filter((x) => !x.done && x.card.two?.kind === 'right');
    if (left.length) {
      if (this.glowing) this.glowing = left[0];
      return void this.ctx.say('opp.twofirst', { what: word(c.card), word: ask });
    }
    this.busy = true;
    this.glowing = null;
    this.ctx.pet.cheer();
    const said = this.ctx.say('opp.twodone', { what: word(c.card), word: ask });
    if (this.index + 1 >= this.rounds.length) await said;
    await this.ctx.tw.wait(0.5);
    await this.next();
  }

  /** Level 7's two ends: the one named first as `a`, or the end she tapped ("That one is full. Between full and…"). */
  private ends(first: Card = this.round.ask!) {
    return { a: word(first), b: word({ ...first, side: (1 - first.side) as 0 | 1 }) };
  }

  /** Level 10's two words: the un- word asked for and the word it turns the other way ("unzipped", "zipped"). */
  private unVars() {
    const ask = this.round.ask!;
    return { word: word(ask), base: word({ ...ask, side: 0 }) };
  }

  private wrong(
    line:
      | 'opp.notfind'
      | 'opp.notopp'
      | 'opp.notpair'
      | 'opp.notbetween'
      | 'opp.notfirst'
      | 'opp.notnext'
      | 'opp.notun'
      | 'opplesson.whyNot',
    vars: Record<string, string>,
  ) {
    this.misses++;
    this.wrongs++;
    sfx.boing();
    void this.ctx.say(line, vars);
    // Level 9's hint is the picture, as in a flap book: the first miss turns the speaker round to show it.
    if (this.plan.hidden && !this.revealed) void this.reveal();
    if (this.wrongs >= 2 && !this.glowing) {
      this.hints++;
      const r = this.round;
      if (this.plan.mode === 'between') {
        this.glowing = this.cards.find((x) => x.card.mid)!;
        void this.lightEnds();
        return;
      }
      // Level 8: the next one in turn glows, and the glow moves along as she lines them up (one hint a round).
      this.glowing =
        this.plan.mode === 'order'
          ? this.cards.find((x) => !x.done && inTurn(r, x.card, this.lined.length))!
          : this.plan.mode === 'two'
            ? this.cards.find((x) => !x.done && x.card.two?.kind === 'right')!
            : this.plan.mode === 'find' || this.plan.mode === 'un'
              ? this.cards.find((x) => word(x.card) === word(r.ask!))!
              : this.plan.mode === 'opposite'
                ? this.cards.find((x) => opposites(x.card, r.ask!))!
                : this.plan.mode === 'spot'
                  ? this.cards.find((x) => this.cards.some((o) => o !== x && opposites(o.card, x.card)))!
                  : this.cards.find((x) => !x.done)!;
    }
  }

  /** Level 9: the speaker says the word again (before or after the picture shows); level 10: the printed un- word. */
  private replay() {
    if (this.finished || !this.round?.ask) return;
    sfx.pop(3);
    // No squash while the reveal turns the bubble round: the flip owns the scale then.
    if (!this.revealing)
      void this.ctx.tw.to(this.shown.scale, { x: 0.92, y: 0.92 }, { duration: 0.08 }).then(() => {
        if (!this.destroyed && !this.revealing)
          void this.ctx.tw.to(this.shown.scale, { x: 1, y: 1 }, { duration: 0.15, ease: ease.outBack });
      });
    void this.ctx.say('opp.word', { word: word(this.round.ask) });
  }

  /** Level 9: the speaker turns round to the asked word's own picture, with a small speaker left in its corner. */
  private async reveal() {
    this.revealed = true;
    this.revealing = true;
    const ask = this.round.ask!;
    await this.ctx.tw.to(this.shown.scale, { x: 0 }, { duration: 0.12 });
    if (this.destroyed) return;
    if (this.round?.ask !== ask) {
      // The round moved on mid-flip: leave the next bubble at full size.
      this.revealing = false;
      return void this.shown.scale.set(1);
    }
    this.shown.removeChildAt(1).destroy();
    const badge = new Container();
    badge.addChild(
      new Graphics().circle(0, 0, 24).fill(0xffffff).stroke({ width: 3, color: swatch.purple.line }),
    );
    const glyph = speakerGlyph();
    glyph.scale.set(0.7);
    badge.addChild(glyph);
    badge.position.set(76, 76);
    this.shown.addChild(picture(ask), badge);
    this.shown.scale.y = 1;
    await this.ctx.tw.to(this.shown.scale, { x: 1 }, { duration: 0.18, ease: ease.outBack });
    this.revealing = false;
  }

  /** A right answer, praised (level 7 names the middle it found, level 10 says what un- did). */
  private async right(cs: CardView[], praise = () => this.ctx.say('opp.yay')) {
    this.busy = true;
    this.glowing = null;
    for (const c of cs) this.drawCard(c, true);
    sfx.sparkle();
    this.ctx.pet.cheer();
    // The praise starts and the next question follows the 0.3 s beat (U7 R4); the last one is heard out.
    const said = praise();
    if (this.index + 1 >= this.rounds.length) await said;
    await this.ctx.tw.wait(0.3);
    await this.next();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    sfx.tada();
    await this.ctx.say('opp.done');
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Opposites(ctx);
