import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { paperRect, U } from '../../art/paper';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { FONT, label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  apply,
  cardAt,
  cardLayout,
  check,
  countAloud,
  hintFor,
  howFarAnswer,
  legWords,
  LAND_FRIENDS,
  makeRound,
  nearestLanding,
  numeral,
  path,
  planFor,
  request,
  roundState,
  sameSide,
  shaftLayout,
  startStop,
  stopName,
  STOPS,
  TOP,
  word,
  crossesZero,
  giveHint,
  type Box,
  type Friend,
  type Item,
  type LevelId,
  type RoundState,
  type ShaftLayout,
} from './logic';
import { friendArt } from './common';

/** A right stop's beat before the friend fades: the hop (0.28 s) and a breath. */
const HOP_BEAT = 0.35;
const STEP_SECONDS = 0.25;
/** Levels whose authored first round has been played this session; the demonstration always opens on it and uses none up. */
const authoredShown = new Set<LevelId>();

/**
 * Level 5's twin is the same friend on the other side of the water, so the cast rule bends visibly: a land friend below the
 * water wears a round diving bubble, a sea friend above it sits in a little water bowl on its ledge.
 */
function twinArt(kind: Friend, stop: number, tint = 0): Container {
  const c = new Container();
  const land = (LAND_FRIENDS as readonly Friend[]).includes(kind);
  if (!land && stop > 0) {
    const bowl = new Graphics();
    bowl.ellipse(0, -4, 44, 16).fill(swatch.blue.fill).stroke({ width: 4, color: swatch.blue.line });
    c.addChild(bowl);
  }
  c.addChild(friendArt(kind, tint));
  if (land && stop < 0) {
    const bubble = new Graphics();
    bubble
      .circle(0, -32, 44)
      .fill({ color: 0xffffff, alpha: 0.18 })
      .stroke({ width: 4, color: 0xffffff, alpha: 0.85 });
    bubble.circle(-26, -56, 5).fill({ color: 0xffffff, alpha: 0.9 });
    c.addChild(bubble);
  }
  c.eventMode = 'none';
  return c;
}

interface Landing {
  stop: number;
  node: Container;
  art: Graphics;
}
interface Waiting {
  stop: number;
  node: Container;
  dx?: number;
}
interface NumberCard {
  node: Container;
  art: Graphics;
  value: number;
}
type CardLayout = NonNullable<ReturnType<typeof cardLayout>>;

class SeaLift implements Game {
  readonly hintLabel = 'Show a hint';
  readonly level: LevelId;
  readonly items: Item[];
  state: RoundState;
  busy = true;
  private L: ShaftLayout;
  /** Level 4 only: the shortened request card and the three number cards. */
  C: CardLayout | null = null;
  private readonly bg = new Graphics();
  private readonly shaft = new Graphics();
  private readonly landingLayer = new Container();
  private readonly friendLayer = new Container();
  private readonly glow = new Graphics();
  readonly car = new Container();
  private readonly carArt = new Graphics();
  private readonly riders = new Container();
  readonly card = new Container();
  private readonly cardArt = new Graphics();
  private readonly cardFriend = new Container();
  /** Level 4's number cards. */
  readonly numberCards = new Container();
  cards: NumberCard[] = [];
  /** Level 5: brackets measuring from the water to the friend's stop and to a tapped one. */
  private readonly brackets = new Graphics();
  /** Takes every touch and resolves it to the nearest landing, the card or the car. */
  readonly tapLayer = new Container();
  landings: Landing[] = [];
  waiting: Waiting[] = [];
  /** Where the lift is drawn (it can differ from the logic's start stop mid-ride). */
  carAt = 0;
  /**
   * Level 4's lesson (docs/definitions/pet-lessons.md): `on` while it plays (touches only squash, no move is shown, nothing is
   * counted), `queued` by "Show me how" while the lift was busy.
   */
  private readonly lesson = { on: false, queued: false };
  /** The lesson's written sum, above the number cards while the pet explains. */
  private sum: Container | null = null;
  private gen = 0;
  private destroyed = false;
  private t = 0;
  private replayShown = false;
  private tint = 0;

  constructor(private readonly ctx: GameContext) {
    this.level = planFor(ctx.level).id;
    const authored = !!ctx.demo || !authoredShown.has(this.level);
    if (!ctx.demo) authoredShown.add(this.level);
    const items = makeRound(this.level, ctx.rng, authored);
    // The demonstration shows a short round: two rides or cases, or one pick-up case.
    this.items = ctx.demo ? items.slice(0, this.level === 3 ? 1 : 2) : items;
    this.state = roundState(this.level, this.items);
    const tall = { w: ctx.view.w, h: Math.max(ctx.view.h, 768) };
    this.L = shaftLayout(ctx.view) ?? shaftLayout(tall)!;
    if (this.level === 4) this.C = cardLayout(ctx.view) ?? cardLayout(tall);

    for (const g of [
      this.bg,
      this.shaft,
      this.glow,
      this.landingLayer,
      this.friendLayer,
      this.car,
      this.card,
      this.numberCards,
      this.brackets,
    ])
      g.eventMode = 'none';
    this.car.addChild(this.carArt, this.riders);
    this.card.addChild(this.cardArt, this.cardFriend);
    if (this.level === 4) {
      for (let i = 0; i < 3; i++) {
        const node = new Container(),
          art = new Graphics();
        node.addChild(art);
        this.numberCards.addChild(node);
        this.cards.push({ node, art, value: 0 });
      }
    }
    for (const stop of STOPS) {
      const node = new Container(),
        art = new Graphics();
      node.addChild(art);
      this.landingLayer.addChild(node);
      this.landings.push({ stop, node, art });
    }
    ctx.stage.addChild(
      this.bg,
      this.shaft,
      this.brackets,
      this.landingLayer,
      this.friendLayer,
      this.glow,
      this.car,
      this.card,
      this.numberCards,
      this.tapLayer,
    );
    onTap(this.tapLayer, (e) => this.touch(e), { cooldown: 60 });
    this.resize(ctx.view);
  }

  start() {
    const opener = {
      1: 'sealift.instruct.updown',
      2: 'sealift.instruct.through',
      3: 'sealift.intro',
      4: 'sealift.instruct.howfar',
      5: 'sealift.instruct.twin',
      6: 'sealift6.instruct',
    } as const;
    const teach = this.teaches && !!this.ctx.lesson && !this.ctx.demo;
    if (teach) this.lesson.on = true;
    else void this.ctx.say(opener[this.level]);
    this.present();
    if (teach) void this.teach();
  }

  private get item(): Item | undefined {
    return this.state.items[this.state.index];
  }

  /* Drawing ------------------------------------------------------------------------------------------ */

  /** The request card's box: shorter at level 4, where the number cards sit below it. */
  private get cardBox(): Box {
    return this.C?.card ?? this.L.card;
  }

  resize(v: View) {
    this.L = shaftLayout(v) ?? this.L;
    if (this.level === 4) this.C = cardLayout(v) ?? this.C;
    const L = this.L,
      y0 = L.stopY(0),
      bottom = L.stopY(-TOP) + L.pitch * 0.9;
    const g = this.bg.clear();
    g.rect(0, 0, v.w, y0).fill(swatch.blue.light);
    g.circle(v.w - 90, 70, 34).fill(swatch.yellow.fill);
    for (let i = 0; i < TOP; i++) {
      const a = y0 + i * L.pitch,
        shade = [0x8fd0ef, 0x74c0e8, 0x5aaedc, 0x4797cc, 0x3a84bb][i];
      g.rect(0, a, v.w, L.pitch + 1).fill(shade);
    }
    g.rect(0, y0 + TOP * L.pitch, v.w, v.h).fill(0x3a84bb);
    g.rect(0, bottom, v.w, v.h - bottom).fill(0xf3dcb0);
    g.moveTo(0, bottom)
      .bezierCurveTo(v.w * 0.3, bottom - 14, v.w * 0.6, bottom + 12, v.w, bottom - 6)
      .lineTo(v.w, v.h)
      .lineTo(0, v.h)
      .fill(0xf3dcb0);
    // The water line, zero, across the whole screen.
    g.moveTo(0, y0);
    for (let x = 0; x <= v.w; x += 60)
      g.quadraticCurveTo(x + 15, y0 - 8, x + 30, y0).quadraticCurveTo(x + 45, y0 + 8, x + 60, y0);
    g.stroke({ width: 6, color: 0xffffff });

    const s = this.shaft.clear(),
      top = L.stopY(TOP) - L.pitch * 0.9;
    // A pale see-through shaft framed by two paper rails and a cap (paper strips, not a hard vector outline).
    s.rect(L.shaftX - 46, top, 92, bottom - top).fill({ color: 0xffffff, alpha: 0.28 });
    for (const x of [L.shaftX - 52, L.shaftX + 40])
      paperRect(s, x, top, 12, bottom - top, 6, swatch.teal.fill, { amp: 0.5 * U, seed: x });
    paperRect(s, L.shaftX - 60, top - 8, 120, 16, 8, swatch.teal.fill, { amp: 0.5 * U, seed: 5 });
    for (const stop of STOPS) {
      const y = L.stopY(stop) + 12,
        b = L.landings.get(stop)!;
      const inner = b.x + b.w < L.shaftX ? b.x + b.w - 6 : b.x + 6;
      s.rect(Math.min(inner, L.shaftX), y - 4, Math.abs(inner - L.shaftX), 8).fill(
        stop === 0 ? wood.fill : stop > 0 ? swatch.brown.light : 0x9aa7b5,
      );
      s.circle(L.shaftX, y, 5).fill(swatch.teal.line);
    }

    for (const l of this.landings) this.drawLanding(l);
    this.tapLayer.hitArea = new Rectangle(0, 0, v.w, v.h);
    this.drawCard();
    this.drawNumberCards();
    this.placeCar(this.carAt);
    for (const w of this.waiting) this.placeOnLanding(w.node, w.stop, w.dx);
  }

  /** Level 4's three number cards, in the column below the request card; a used wrong card dims. */
  private drawNumberCards() {
    const it = this.item;
    if (!this.C || it?.kind !== 'howfar' || this.state.done) {
      this.numberCards.visible = false;
      return;
    }
    this.numberCards.visible = true;
    this.cards.forEach((card, i) => {
      const b = this.C!.cards[i],
        cx = b.x + b.w / 2,
        cy = b.y + b.h / 2;
      card.value = it.howfar.cards[i];
      card.node.pivot.set(cx, cy);
      card.node.position.set(cx, cy);
      card.art
        .clear()
        .roundRect(b.x, b.y, b.w, b.h, 22)
        .fill(0xffffff)
        .stroke({ width: 5, color: swatch.orange.line });
      while (card.node.children.length > 1) card.node.removeChildAt(1).destroy();
      const label = new Text({
        text: String(card.value),
        style: { fontFamily: FONT, fontSize: 64, fontWeight: '700', fill: ink },
      });
      label.anchor.set(0.5);
      label.position.set(cx, cy);
      card.node.addChild(label);
      card.node.alpha = this.state.wrong.includes(card.value) ? 0.35 : 1;
    });
  }

  private drawLanding(l: Landing) {
    const b = this.L.landings.get(l.stop)!,
      cx = b.x + b.w / 2,
      slabY = this.L.stopY(l.stop) + 12;
    l.node.pivot.set(cx, slabY);
    l.node.position.set(cx, slabY);
    const g = l.art.clear(),
      w = b.w,
      x = b.x;
    if (l.stop === 0) {
      g.roundRect(x, slabY, w, 36, 6).fill(wood.fill).stroke({ width: 4, color: wood.line });
      for (let i = 1; i < 4; i++)
        g.moveTo(x + (w * i) / 4, slabY + 4)
          .lineTo(x + (w * i) / 4, slabY + 32)
          .stroke({ width: 3, color: wood.line });
    } else if (l.stop > 0) {
      g.roundRect(x, slabY, w, 38, 14).fill(swatch.brown.fill).stroke({ width: 4, color: swatch.brown.line });
      g.roundRect(x - 2, slabY - 6, w + 4, 14, 7)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line });
    } else {
      g.roundRect(x, slabY, w, 38, 18).fill(0xb8c2cc).stroke({ width: 4, color: 0x7d8894 });
      // A bubble mark: the minus sign is never the only cue that a stop is below the water.
      g.circle(x + w - 16, slabY - 14, 7)
        .circle(x + w - 30, slabY - 30, 5)
        .circle(x + w - 14, slabY - 40, 4)
        .stroke({ width: 3, color: 0xffffff });
    }
    while (l.node.children.length > 1) l.node.removeChildAt(1).destroy();
    const label = new Text({
      text: numeral(l.stop),
      style: { fontFamily: FONT, fontSize: 30, fontWeight: '700', fill: l.stop < 0 ? 0xffffff : ink },
    });
    label.anchor.set(0.5);
    label.position.set(cx, slabY + 19);
    l.node.addChild(label);
  }

  /**
   * Adds a friend to the card, scaled (up to `max`) and centred to fit `box` by its drawn size: critters stand taller and
   * wider than the 64 units `friendArt` promises, so a fixed scale and position let them cover the card's words and arrows.
   */
  private fitFriend(f: Container, box: Box, max: number) {
    const b = f.getLocalBounds(),
      k = Math.min(max, box.w / b.width, box.h / b.height);
    f.scale.set(k);
    f.position.set(box.x + box.w / 2 - (b.x + b.width / 2) * k, box.y + box.h / 2 - (b.y + b.height / 2) * k);
    this.cardFriend.addChild(f);
  }

  private drawCard() {
    const c = this.cardBox,
      g = this.cardArt.clear(),
      it = this.item;
    this.cardFriend.removeChildren().forEach((ch) => ch.destroy({ children: true }));
    if (!it || this.state.done) {
      this.card.visible = false;
      return;
    }
    this.card.visible = true;
    g.roundRect(c.x, c.y, c.w, c.h, 26).fill(0xffffff).stroke({ width: 5, color: swatch.teal.line });
    const ax = c.x + c.w - 60,
      ay = c.y + 80;
    if (it.kind === 'howfar') {
      // Two faces with a double-headed arrow between them: how many stops apart?
      // Each face fits its end of the card, clear of the arrow's heads.
      const y = c.y + 70,
        x0 = c.x + 92,
        x1 = c.x + c.w - 92;
      this.fitFriend(
        friendArt(it.howfar.from.friend, this.tint),
        { x: c.x + 8, y: c.y + 30, w: x0 - 16 - c.x, h: c.h - 44 },
        1.1,
      );
      this.fitFriend(
        friendArt(it.howfar.to.friend, this.tint + 1),
        { x: x1 + 8, y: c.y + 30, w: c.x + c.w - 8 - x1 - 8, h: c.h - 44 },
        1.1,
      );
      g.moveTo(x0 + 18, y)
        .lineTo(x1 - 18, y)
        .stroke({ width: 12, color: swatch.orange.fill, cap: 'round' });
      g.poly([x0 + 26, y - 22, x0 + 26, y + 22, x0 - 6, y])
        .fill(swatch.orange.fill)
        .stroke({ width: 4, color: swatch.orange.line, join: 'round' });
      g.poly([x1 - 26, y - 22, x1 - 26, y + 22, x1 + 6, y])
        .fill(swatch.orange.fill)
        .stroke({ width: 4, color: swatch.orange.line, join: 'round' });
      const q = new Text({
        text: '?',
        style: { fontFamily: FONT, fontSize: 54, fontWeight: '700', fill: swatch.orange.line },
      });
      q.anchor.set(0.5);
      q.position.set((x0 + x1) / 2, c.y + 128);
      this.cardFriend.addChild(q);
    } else if (it.kind === 'twin') {
      // The friend, an arrow toward the water, and a faded twin with a question mark.
      const f = friendArt(it.twin.friend, this.tint);
      f.scale.set(1.3);
      f.position.set(c.x + 64, c.y + 130);
      this.cardFriend.addChild(f);
      const t = friendArt(it.twin.friend, this.tint);
      t.scale.set(1.3);
      t.alpha = 0.35;
      t.position.set(c.x + c.w - 64, c.y + 130);
      this.cardFriend.addChild(t);
      const q = new Text({
        text: '?',
        style: { fontFamily: FONT, fontSize: 60, fontWeight: '700', fill: swatch.orange.line },
      });
      q.anchor.set(0.5);
      q.position.set(c.x + c.w - 64, c.y + 50);
      this.cardFriend.addChild(q);
      if (it.twin.stop !== 0) this.arrow(g, c.x + c.w / 2, c.y + 110, it.twin.stop < 0);
      else
        g.moveTo(c.x + c.w / 2 - 40, c.y + 110)
          .lineTo(c.x + c.w / 2 + 40, c.y + 110)
          .stroke({ width: 10, color: swatch.blue.fill, cap: 'round' });
    } else if (it.kind === 'ride' && it.ride.legs) {
      // Level 6: the question, the friend, and the log as a column of legs (an arrow and its stops).
      const q = new Text({
        text: it.ride.back ? 'Where did I\nget on?' : 'Where do I\nend up?',
        style: { fontFamily: FONT, fontSize: 24, fontWeight: '700', fill: swatch.teal.line, align: 'center' },
      });
      q.anchor.set(0.5, 0);
      q.position.set(c.x + 72, c.y + 16);
      this.cardFriend.addChild(q);
      // The friend fills the space under the question, never over it.
      const top = q.y + q.height + 8;
      this.fitFriend(
        friendArt(it.ride.friend, this.tint),
        { x: c.x + 10, y: top, w: 124, h: c.y + c.h - 12 - top },
        1.1,
      );
      const legs = it.ride.legs,
        pitch = Math.min(48, (c.h - 30) / legs.length),
        x = c.x + c.w - 92;
      legs.forEach((d, i) => {
        const y = c.y + 15 + pitch * (i + 0.5);
        const up = d > 0;
        g.poly(up ? [x - 16, y + 12, x + 16, y + 12, x, y - 14] : [x - 16, y - 12, x + 16, y - 12, x, y + 14])
          .fill(up ? swatch.orange.fill : swatch.blue.fill)
          .stroke({ width: 3, color: up ? swatch.orange.line : swatch.blue.line, join: 'round' });
        const t = new Text({
          text: String(Math.abs(d)),
          style: { fontFamily: FONT, fontSize: 34, fontWeight: '700', fill: 0x333333 },
        });
        t.anchor.set(0, 0.5);
        t.position.set(x + 28, y);
        this.cardFriend.addChild(t);
      });
    } else if (it.kind === 'ride') {
      const r = request(this.level, it.ride);
      // Inside the card, left of the arrow and above the dots (a tall bunny's ears stayed outside at a fixed scale).
      this.fitFriend(friendArt(it.ride.friend, this.tint), { x: c.x + 12, y: c.y + 14, w: 116, h: 136 }, 1.3);
      this.arrow(g, ax, ay, r.up);
      // One dot per stop, so the count can be seen as well as heard.
      const dots = r.count,
        cols = Math.min(dots, 5),
        sx = c.x + c.w / 2 - ((cols - 1) * 26) / 2 + 30;
      for (let i = 0; i < dots; i++)
        g.circle(sx + (i % 5) * 26 - 40, c.y + 170, 10)
          .fill(swatch.teal.fill)
          .stroke({ width: 3, color: swatch.teal.line });
    } else {
      const deep = it.pick.mode === 'deepest';
      this.arrow(g, ax, ay, !deep);
      // Three heights, the asked end marked.
      for (let i = 0; i < 3; i++) {
        const y = c.y + 50 + i * 55,
          first = deep ? i === 2 : i === 0;
        g.roundRect(c.x + 30, y, 70, 26, 8)
          .fill(first ? swatch.yellow.fill : swatch.white.light)
          .stroke({ width: 3, color: first ? swatch.yellow.line : swatch.white.line });
      }
      g.moveTo(c.x + 20, c.y + 46 + 55 * 1.5 + 13)
        .lineTo(c.x + 112, c.y + 46 + 55 * 1.5 + 13)
        .stroke({ width: 4, color: 0xffffff });
      g.rect(c.x + 20, c.y + 128, 92, 82).fill({ color: swatch.blue.fill, alpha: 0.25 });
    }
  }

  private arrow(g: Graphics, x: number, y: number, up: boolean) {
    const d = up ? -1 : 1;
    g.moveTo(x, y - 40 * d)
      .lineTo(x, y + 40 * d)
      .stroke({ width: 12, color: swatch.orange.fill, cap: 'round' });
    g.poly([x - 26, y + 18 * d, x + 26, y + 18 * d, x, y + 52 * d])
      .fill(swatch.orange.fill)
      .stroke({ width: 4, color: swatch.orange.line, join: 'round' });
  }

  private placeCar(stop: number) {
    const L = this.L,
      h = L.car.h,
      w = L.car.w;
    this.carArt
      .clear()
      .roundRect(-w / 2, -h, w, h, 14)
      .fill({ color: 0xffffff, alpha: 0.45 })
      .stroke({ width: 6, color: swatch.teal.line });
    this.carArt.rect(-w / 2 + 4, -6, w - 8, 6).fill(swatch.teal.line);
    this.car.position.set(L.shaftX, L.stopY(stop) + 12);
    this.carAt = stop;
    this.layRiders();
  }

  private layRiders() {
    const n = this.riders.children.length;
    this.riders.children.forEach((r, i) => {
      r.position.set(n > 1 ? (i - (n - 1) / 2) * 26 : 0, -6);
      r.scale.set(n > 1 ? 0.6 : 0.85);
    });
  }

  private placeOnLanding(node: Container, stop: number, dx = 0) {
    const b = this.L.landings.get(stop)!;
    node.position.set(b.x + b.w / 2 - 14 + dx, this.L.stopY(stop) + 8);
  }

  /** A bracket beside the shaft from the water to a stop, with end caps: a distance made visible. */
  private bracket(g: Graphics, stop: number, side: -1 | 1, color: number) {
    if (stop === 0) return;
    const x = this.L.shaftX + side * 76,
      y0 = this.L.stopY(0) + 12,
      y1 = this.L.stopY(stop) + 12;
    g.moveTo(x, y0).lineTo(x, y1).stroke({ width: 8, color, cap: 'round' });
    g.moveTo(x - 14, y0)
      .lineTo(x + 14, y0)
      .stroke({ width: 6, color, cap: 'round' });
    g.moveTo(x - 14, y1)
      .lineTo(x + 14, y1)
      .stroke({ width: 6, color, cap: 'round' });
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (!this.state.hinted || this.state.done) return;
    const it = this.item;
    const right = hintFor(this.state);
    let b: Box | undefined;
    if (it?.kind === 'howfar') {
      const i = it.howfar.cards.indexOf(right);
      b = this.C?.cards[i];
    } else {
      b = this.L.landings.get(right);
      // Level 5: two equal brackets from the water, the friend's and the twin's.
      if (it?.kind === 'twin' && it.twin.stop !== 0) {
        this.bracket(g, it.twin.stop, it.twin.stop % 2 === 0 ? -1 : 1, swatch.yellow.line);
        this.bracket(g, right, right % 2 === 0 ? -1 : 1, swatch.yellow.line);
      }
    }
    if (b)
      g.roundRect(b.x - 10, b.y - 10, b.w + 20, b.h + 20, 24).stroke({ width: 8, color: swatch.yellow.line });
    g.alpha = 0.7 + 0.3 * Math.sin(this.t * 4);
  }

  /* Flow --------------------------------------------------------------------------------------------- */

  private live(gen: number) {
    return !this.destroyed && gen === this.gen;
  }

  /** Set up the request or case in play and ask for it. */
  private present() {
    const it = this.item;
    this.clearRiders();
    this.clearWaiting();
    this.brackets.clear();
    this.drawCard();
    this.drawNumberCards();
    if (!it) return;
    this.tint++;
    if (it.kind === 'ride') {
      this.riders.addChild(friendArt(it.ride.friend, this.tint));
      this.placeCar(it.ride.back ? it.ride.to : it.ride.from);
      this.ask();
    } else if (it.kind === 'howfar') {
      // The first-named friend rides; the other waits at its stop.
      this.riders.addChild(friendArt(it.howfar.from.friend, this.tint));
      this.placeCar(it.howfar.from.stop);
      const node = friendArt(it.howfar.to.friend, this.tint + 1);
      this.friendLayer.addChild(node);
      this.placeOnLanding(node, it.howfar.to.stop);
      this.waiting.push({ stop: it.howfar.to.stop, node });
      this.ask();
    } else if (it.kind === 'twin') {
      this.riders.addChild(friendArt(it.twin.friend, this.tint));
      this.placeCar(it.twin.stop);
      this.ask();
    } else {
      it.pick.friends.forEach((f, i) => {
        const node = friendArt(f.friend, this.tint + i);
        this.friendLayer.addChild(node);
        this.placeOnLanding(node, f.stop);
        this.waiting.push({ stop: f.stop, node });
      });
      this.placeCar(this.carAt);
      this.ask();
    }
    this.busy = false;
  }

  private ask() {
    const it = this.item;
    if (!it || this.lesson.on) return;
    if (it.kind === 'ride' && it.ride.legs)
      void this.ctx.instruct(it.ride.back ? 'sealift6.ask.back' : 'sealift6.ask.end', {
        legs: legWords(it.ride.legs),
      });
    else if (it.kind === 'ride') {
      const r = request(this.level, it.ride);
      void this.ctx.instruct(r.line, { n: r.n });
    } else if (it.kind === 'howfar')
      void this.ctx.instruct('sealift.ask.howfar', { a: it.howfar.from.friend, b: it.howfar.to.friend });
    else if (it.kind === 'twin')
      void this.ctx.instruct(it.twin.stop === 0 ? 'sealift.ask.twin.dock' : 'sealift.ask.twin');
    else
      void this.ctx.instruct(
        it.pick.mode === 'deepest' ? 'sealift.instruct.deepest' : 'sealift.instruct.highest',
      );
  }

  private touch(e: FederatedPointerEvent) {
    const p = this.ctx.stage.toLocal(e.global);
    if (this.lesson.on) {
      const stop = nearestLanding(this.L, p.x, p.y);
      if (stop !== null) this.squash(stop);
      return;
    }
    const c = this.cardBox;
    if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) {
      this.replay();
      return;
    }
    if (this.C && this.item?.kind === 'howfar') {
      const i = cardAt(this.C.cards, p.x, p.y);
      if (i !== null) {
        this.tapCard(i);
        return;
      }
    }
    const stop = nearestLanding(this.L, p.x, p.y);
    if (stop === null) {
      if (
        Math.abs(p.x - this.car.x) < this.L.car.w / 2 + 10 &&
        p.y < this.car.y + 10 &&
        p.y > this.car.y - this.L.car.h - 10
      )
        this.replay();
      return;
    }
    this.tapLanding(stop);
  }

  /** Level 4: a number card. The right one sends the lift across; a wrong one rides it out, counted in two parts, then dims. */
  tapCard(i: number) {
    const card = this.cards[i];
    if (!card) return;
    this.ctx.tw.kill(card.node.scale);
    card.node.scale.set(0.92);
    void this.ctx.tw.to(card.node.scale, { x: 1, y: 1 }, { duration: 0.2 });
    if (this.busy || this.state.done) return;
    const it = this.item;
    if (it?.kind !== 'howfar') return;
    const c = check(this.state, card.value);
    if (c.kind === 'ignore') {
      sfx.tick();
      return;
    }
    const gen = this.gen,
      hintsBefore = this.state.hints,
      f = it.howfar;
    this.busy = true;
    apply(this.state, c);
    const newHint = this.state.hints > hintsBefore;
    if (c.kind === 'right') {
      void this.arrive(it, f.to.stop, gen);
      return;
    }
    sfx.boing();
    void this.ride(f.to.stop, gen).then(async () => {
      if (!this.live(gen)) return;
      if (sameSide(f)) await this.ctx.say('sealift.count', { count: countAloud(f.from.stop, f.to.stop) });
      else await this.ctx.say('sealift.howfar.count', { to: word(f.from.stop), more: word(f.to.stop) });
      if (!this.live(gen)) return;
      await this.ride(f.from.stop, gen, false);
      if (!this.live(gen)) return;
      this.drawNumberCards();
      if (newHint) void this.ctx.say('sealift.hint');
      this.busy = false;
    });
  }

  /** Hearing a friend again is free. */
  replay() {
    if (this.state.done) return;
    this.replayShown = true;
    sfx.pop(9);
    const f = this.cardFriend.children[0];
    if (f && !this.ctx.tw.busy(f)) {
      const y = f.y;
      void this.ctx.tw
        .to(f, { y: y - 16 }, { duration: 0.1 })
        .then(() => this.ctx.tw.to(f, { y }, { duration: 0.15 }));
    }
    this.ask();
  }

  private squash(stop: number) {
    const n = this.landings.find((l) => l.stop === stop)!.node;
    this.ctx.tw.kill(n.scale);
    n.scale.set(1.06, 0.86);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2 });
  }

  tapLanding(stop: number) {
    this.squash(stop);
    if (this.busy || this.state.done) return;
    // Level 4 answers on the cards: a landing is free to poke, and its number must never be read as a card's.
    if (this.item?.kind === 'howfar') {
      sfx.tick();
      return;
    }
    const c = check(this.state, stop);
    if (c.kind === 'ignore') {
      sfx.tick();
      // Level 5: the friend's own stop is free, and the friend says so.
      if (this.item?.kind === 'twin' && stop === this.carAt && !this.state.done)
        void this.ctx.say('sealift.twin.here');
      return;
    }
    const it = this.item!,
      gen = this.gen,
      hintsBefore = this.state.hints;
    this.busy = true;
    apply(this.state, c);
    const newHint = this.state.hints > hintsBefore;
    if (c.kind === 'right') {
      void this.arrive(it, stop, gen);
      return;
    }
    sfx.boing();
    void this.ride(stop, gen).then(async () => {
      if (!this.live(gen)) return;
      if (it.kind === 'ride' && it.ride.legs) {
        const r = it.ride;
        await this.ctx.say(r.back ? 'sealift6.miss.back' : 'sealift6.miss.end', {
          where: stopName(stop, true),
          legs: legWords(r.legs!),
        });
        if (!this.live(gen)) return;
        if (c.support) {
          await this.supported(it, c.right, gen);
          return;
        }
        await this.ride(r.back ? r.to : r.from, gen, false);
      } else if (it.kind === 'ride') {
        const r = it.ride,
          d = r.to - r.from;
        const want = this.level === 1 ? stopName(r.to) : `${word(d)} ${d > 0 ? 'up' : 'down'}`;
        const line = this.level === 1 ? 'sealift.miss.updown' : 'sealift.miss.through';
        // Level 1's see-why: two brackets from the water, where she was asked to go and where the lift went.
        if (this.level === 1) {
          this.brackets.clear();
          this.bracket(this.brackets, r.to, -1, swatch.green.line);
          this.bracket(this.brackets, stop, r.to === stop ? -1 : 1, swatch.orange.fill);
        }
        await this.ctx.say(line, { where: stopName(stop, true), want, count: countAloud(r.from, stop) });
        if (!this.live(gen)) return;
        if (this.level === 1) {
          await this.ctx.say('sealiftlesson1.seewhy', { want: stopName(r.to) });
          if (!this.live(gen)) return;
          this.brackets.clear();
        }
        // Level 2's see-why: the ride split at the water, a green bracket for the part to the water, an orange one past it.
        if (this.level === 2 && crossesZero(r)) {
          this.brackets.clear();
          this.bracket(this.brackets, r.from, -1, swatch.green.line);
          this.bracket(this.brackets, r.to, -1, swatch.orange.fill);
          await this.ctx.say('sealiftlesson2.seewhy', {
            a: word(r.from),
            b: word(r.to),
            want: stopName(r.to),
          });
          if (!this.live(gen)) return;
          this.brackets.clear();
        }
        if (c.support) {
          await this.supported(it, c.right, gen);
          return;
        }
        await this.ride(r.from, gen, false);
      } else if (it.kind === 'twin') {
        // Two brackets from the water: the friend's distance and this one.
        const home = it.twin.stop;
        this.brackets.clear();
        this.bracket(this.brackets, home, home % 2 === 0 ? -1 : 1, swatch.green.line);
        this.bracket(this.brackets, stop, stop % 2 === 0 ? -1 : 1, swatch.orange.fill);
        await this.ctx.say('sealift.miss.twin', { where: stopName(stop), mine: stopName(home) });
        if (!this.live(gen)) return;
        if (c.support) {
          await this.supported(it, c.right, gen);
          return;
        }
        await this.ride(home, gen, false);
        if (!this.live(gen)) return;
        this.brackets.clear();
      } else {
        const right = this.waiting.find((w) => w.stop === c.right);
        if (right) this.hop(right.node);
        await this.ctx.say(c.right < stop ? 'sealift.miss.deeper' : 'sealift.miss.higher');
        if (!this.live(gen)) return;
        if (c.support) {
          await this.supported(it, c.right, gen);
          return;
        }
      }
      if (newHint) void this.ctx.say('sealift.hint');
      this.busy = false;
    });
  }

  /** The supported finish: the lift goes to the right stop by itself, counting aloud, and nothing more is counted. */
  private async supported(it: Item, right: number, gen: number) {
    void this.ctx.say('sealift.count', { count: countAloud(this.carAt, right) });
    await this.arrive(it, right, gen);
  }

  /**
   * A right stop's line (U7 R4): it starts and never holds the next friend. The fade and the next ask follow the hop,
   * and the ask's own line cuts what is left of the thanks. On the last friend the line is heard out, because the
   * closing line would cut it.
   */
  private async thanks(line: Promise<unknown>) {
    if (this.state.done) await line;
    else await this.ctx.tw.wait(HOP_BEAT);
  }

  /** The lift rides to the right stop: the friend gets off there, or gets on. */
  private async arrive(it: Item, stop: number, gen: number) {
    sfx.pop(7);
    await this.ride(stop, gen);
    if (!this.live(gen)) return;
    this.ctx.pet.cheer();
    if (it.kind === 'ride') {
      const rider = this.riders.children[0] as Container | undefined;
      if (rider) {
        this.riders.removeChild(rider);
        this.friendLayer.addChild(rider);
        this.placeOnLanding(rider, stop);
        rider.scale.set(1);
        this.hop(rider);
      }
      await this.thanks(
        this.ctx.say(it.ride.back ? 'sealift6.got-on' : 'sealift.at', { where: stopName(stop, true) }),
      );
      if (!this.live(gen)) return;
      if (rider) await this.ctx.tw.to(rider, { alpha: 0 }, { duration: 0.4 });
      if (!this.live(gen)) return;
      rider?.destroy({ children: true });
      if (this.level === 1 && !this.state.done) await this.ride(0, gen, false);
    } else if (it.kind === 'howfar') {
      // The rider steps off beside the other friend, who says how far it was.
      const rider = this.riders.children[0] as Container | undefined;
      const other = this.waiting[0];
      if (rider) {
        this.riders.removeChild(rider);
        this.friendLayer.addChild(rider);
        this.placeOnLanding(rider, stop, 34);
        rider.scale.set(1);
        this.hop(rider);
      }
      if (other) this.hop(other.node);
      await this.thanks(this.ctx.say('sealift.howfar.right', { n: word(howFarAnswer(it.howfar)) }));
      if (!this.live(gen)) return;
      await Promise.all(
        [rider, other?.node]
          .filter((n): n is Container => !!n)
          .map((n) => this.ctx.tw.to(n, { alpha: 0 }, { duration: 0.4 })),
      );
      if (!this.live(gen)) return;
    } else if (it.kind === 'twin') {
      // The twin appears on the landing once she has found it.
      this.brackets.clear();
      const twin = twinArt(it.twin.friend, stop, this.tint);
      twin.alpha = 0;
      this.friendLayer.addChild(twin);
      this.placeOnLanding(twin, stop);
      await this.ctx.tw.to(twin, { alpha: 1 }, { duration: 0.25 });
      if (!this.live(gen)) return;
      this.hop(twin);
      await this.thanks(this.ctx.say('sealift.twin.right'));
      if (!this.live(gen)) return;
      await this.ctx.tw.to(twin, { alpha: 0 }, { duration: 0.4 });
      if (!this.live(gen)) return;
    } else {
      const i = this.waiting.findIndex((w) => w.stop === stop);
      if (i >= 0) {
        const [w] = this.waiting.splice(i, 1);
        this.friendLayer.removeChild(w.node);
        this.riders.addChild(w.node);
        this.layRiders();
      }
      if (this.waiting.length > 0) {
        this.busy = false;
        return;
      }
      // "All aboard" plays over the hop and the ride up (U7 R4); before the closing line it is heard out.
      const aboard = this.ctx.say('sealift.aboard');
      for (const r of this.riders.children) this.hop(r as Container);
      await this.ctx.tw.wait(0.6);
      if (!this.live(gen)) return;
      await this.ride(0, gen, false);
      if (this.state.done) await aboard;
    }
    if (!this.live(gen)) return;
    if (this.state.done) {
      this.finish();
      return;
    }
    this.present();
  }

  /** Glide stop by stop with a tick at each, a splash at the water; a quiet glide (`counted` false) goes back without ticks. */
  private async ride(to: number, gen: number, counted = true) {
    const from = this.carAt;
    if (from === to) return;
    if (!counted) {
      await this.ctx.tw.to(
        this.car,
        { y: this.L.stopY(to) + 12 },
        { duration: Math.min(0.8, 0.12 * Math.abs(to - from) + 0.2), ease: (t) => t * t * (3 - 2 * t) },
      );
      if (this.live(gen)) this.carAt = to;
      return;
    }
    for (const s of path(from, to)) {
      await this.ctx.tw.to(this.car, { y: this.L.stopY(s) + 12 }, { duration: STEP_SECONDS, ease: (t) => t });
      if (!this.live(gen)) return;
      this.carAt = s;
      sfx.marimba(s + 7, 0.35);
      if (s === 0) {
        sfx.splash();
        this.ctx.particles.burst(this.car.x, this.car.y - 12, {
          kind: 'ring',
          colors: [0xffffff, 0xcde6ff],
          count: 10,
          speed: [80, 200],
          gravity: 300,
          life: [0.4, 0.7],
        });
      }
    }
  }

  /* Levels 1, 2 and 4: the pet's lessons ------------------------------------------------------------- */

  /** Level 1 brings stops counted from the water both ways, level 2 rides through it, level 4 how far across it. */
  private get teaches() {
    return this.level === 1 || this.level === 2 || this.level === 4;
  }

  /**
   * The pause sheet's "Show me how" at levels 1, 2 and 4: now if the request is waiting for her, otherwise once the lift is
   * back. Never during a lesson.
   */
  showLesson() {
    if (!this.teaches || this.state.done || this.lesson.on) return;
    if (this.busy) {
      this.lesson.queued = true;
      return;
    }
    this.lesson.on = true;
    void this.teach();
  }

  private teach() {
    if (this.level === 1) return this.teachFromWater();
    return this.level === 2 ? this.teachThrough() : this.teachHowFar();
  }

  /**
   * School (explain), level 2: a ride through the water is two parts, split at the water. The pet takes a fixed example,
   * five down from two above: it rides to the water counting two (a green bracket), then on past it counting three (an
   * orange one), writes 5 = 2 + 3 and says why: the water uses up the first part of the ride and the rest goes below. Then
   * it rides her friend's first part, to the water (faded example), rides back, and she finishes by tapping the landing.
   * Nothing in it is a miss or a hint.
   */
  private async teachThrough() {
    const it = this.item;
    const gen = this.gen;
    this.lesson.queued = false;
    if (it?.kind !== 'ride' || it.ride.legs) {
      this.lesson.on = false;
      return;
    }
    const r = it.ride;
    this.busy = true;
    await this.ctx.teach?.(true);
    if (!this.live(gen)) return;
    const [a, b] = [2, -3];
    this.brackets.clear();
    await this.ride(a, gen, false);
    await this.ctx.say('sealiftlesson2.think', { n: word(a - b), a: word(a) });
    if (!this.live(gen)) return;
    await this.ride(0, gen);
    if (!this.live(gen)) return;
    this.bracket(this.brackets, a, -1, swatch.green.line);
    await this.ctx.say('sealiftlesson2.part', { n: word(a), left: word(a - b - a) });
    if (!this.live(gen)) return;
    await this.ride(b, gen);
    if (!this.live(gen)) return;
    this.bracket(this.brackets, b, -1, swatch.orange.fill);
    await this.ctx.say('sealiftlesson2.more', { count: countAloud(0, b), n: word(b) });
    if (!this.live(gen)) return;
    this.showSum(`${a - b} = ${a} + ${-b}`);
    await this.ctx.say('sealiftlesson2.why', { n: word(a - b), a: word(a), b: word(b) });
    if (!this.live(gen)) return;
    this.showSum(null);
    this.brackets.clear();
    // Faded: the pet rides her friend's first part, to the water, and leaves her the rest.
    await this.ride(r.from, gen, false);
    if (!this.live(gen)) return;
    const d = Math.abs(r.to - r.from),
      first = Math.abs(r.from);
    if (crossesZero(r)) {
      await this.ride(0, gen);
      if (!this.live(gen)) return;
      this.bracket(this.brackets, r.from, -1, swatch.green.line);
      await this.ctx.say('sealiftlesson2.start', {
        n: word(d),
        way: r.to > r.from ? 'up' : 'down',
        a: word(first),
        left: word(d - first),
      });
      if (!this.live(gen)) return;
      await this.ride(r.from, gen, false);
      if (!this.live(gen)) return;
    }
    await this.ctx.teach?.(false);
    if (!this.live(gen)) return;
    this.lesson.on = false;
    this.busy = false;
    void this.ctx.say('sealiftlesson2.you', { n: word(d), way: r.to > r.from ? 'up' : 'down' }).then(() => {
      if (this.live(gen) && !this.lesson.on) this.ask();
    });
  }

  /**
   * School (explain), level 1: the water is zero and every stop is counted from it. The pet rides up from the water counting
   * two stops (a green bracket: "two above the water", the landing says 2), back to the water, then down three (an orange
   * bracket: "three below", the landing says −3, the minus sign meaning below), and says why: the same counting, the other
   * way. Then it rides back to the water and her friend asks. Nothing in it is a miss or a hint.
   */
  private async teachFromWater() {
    const gen = this.gen;
    this.lesson.queued = false;
    this.busy = true;
    await this.ctx.teach?.(true);
    if (!this.live(gen)) return;
    const [up, down] = [2, -3];
    await this.ride(0, gen, false);
    this.brackets.clear();
    await this.ctx.say('sealiftlesson1.think');
    if (!this.live(gen)) return;
    await this.ride(up, gen);
    this.bracket(this.brackets, up, -1, swatch.green.line);
    await this.ctx.say('sealiftlesson1.above', { count: countAloud(0, up), n: word(up) });
    if (!this.live(gen)) return;
    await this.ride(0, gen, false);
    await this.ride(down, gen);
    this.bracket(this.brackets, down, -1, swatch.orange.fill);
    await this.ctx.say('sealiftlesson1.below', { count: countAloud(0, down), n: word(down) });
    if (!this.live(gen)) return;
    this.showSum(`${numeral(down)} is ${-down} below`, true);
    await this.ctx.say('sealiftlesson1.why', { n: word(down) });
    if (!this.live(gen)) return;
    this.showSum(null);
    this.brackets.clear();
    await this.ride(0, gen, false);
    if (!this.live(gen)) return;
    await this.ctx.teach?.(false);
    if (!this.live(gen)) return;
    this.lesson.on = false;
    this.busy = false;
    void this.ctx.say('sealiftlesson1.you').then(() => {
      if (this.live(gen) && !this.lesson.on) this.ask();
    });
  }

  /**
   * School (explain): how far across the water is two rides, split at the water. The pet rides a fixed example from two above
   * to three below, counting to the water (a green bracket) and then on past it (an orange one), writes 2 + 3 = 5 and says
   * why: the water is where the counting turns over, so the two parts add. Then it rides her friend's first part to the water
   * (faded example) and she finishes by picking the card. Nothing in it is a miss or a hint.
   */
  private async teachHowFar() {
    const it = this.item;
    const gen = this.gen;
    this.lesson.queued = false;
    if (it?.kind !== 'howfar') {
      this.lesson.on = false;
      return;
    }
    const f = it.howfar;
    this.busy = true;
    await this.ctx.teach?.(true);
    if (!this.live(gen)) return;
    const [a, b] = [2, -3];
    await this.ride(a, gen, false);
    await this.ctx.say('sealiftlesson.think', { a: word(a), b: word(b) });
    if (!this.live(gen)) return;
    await this.ride(0, gen);
    if (!this.live(gen)) return;
    this.bracket(this.brackets, a, -1, swatch.green.line);
    await this.ctx.say('sealiftlesson.part', { n: word(a) });
    if (!this.live(gen)) return;
    await this.ride(b, gen);
    if (!this.live(gen)) return;
    this.bracket(this.brackets, b, -1, swatch.orange.fill);
    await this.ctx.say('sealiftlesson.more', { n: word(b) });
    if (!this.live(gen)) return;
    this.showSum(`${a} + ${-b} = ${a - b}`);
    await this.ctx.say('sealiftlesson.why', { a: word(a), b: word(b), n: word(a - b) });
    if (!this.live(gen)) return;
    this.showSum(null);
    this.brackets.clear();
    // Faded: the pet rides her friend's first part, to the water, and she finishes.
    await this.ride(f.from.stop, gen, false);
    if (!this.live(gen)) return;
    if (!sameSide(f) && f.from.stop !== 0) {
      await this.ride(0, gen);
      if (!this.live(gen)) return;
      this.bracket(this.brackets, f.from.stop, -1, swatch.green.line);
      await this.ctx.say('sealiftlesson.start', { n: word(f.from.stop), a: it.howfar.from.friend });
      if (!this.live(gen)) return;
      await this.ride(f.from.stop, gen, false);
      if (!this.live(gen)) return;
    }
    await this.ctx.teach?.(false);
    if (!this.live(gen)) return;
    this.lesson.on = false;
    this.busy = false;
    // A case on one side of the water (only from "Show me how") is counted straight through.
    if (sameSide(f)) void this.ctx.instruct('sealiftlesson.you.same', { a: f.from.friend, b: f.to.friend });
    else void this.ctx.instruct('sealiftlesson.you', { b: f.to.friend });
  }

  /** The written sum above the number cards; null takes it away. */
  private showSum(text: string | null, above = false) {
    this.sum?.destroy({ children: true });
    this.sum = null;
    if (!text) return;
    // On a white pill over the request card: the pictures come back when the pet hands over.
    const c = this.cardBox;
    const pill = new Container();
    const t = label(text, 60);
    t.anchor.set(0.5);
    pill.addChild(
      new Graphics()
        .roundRect(-t.width / 2 - 24, -48, t.width + 48, 96, 30)
        .fill(0xffffff)
        .stroke({ width: 5, color: swatch.orange.line }),
      t,
    );
    pill.eventMode = 'none';
    // Level 1: just above the card's left half, clear of the teaching pet and the right-hand landings; level 4: over the card.
    if (above) pill.position.set(c.x + t.width / 2 + 24, c.y - 60);
    else pill.position.set(c.x + c.w / 2, c.y + c.h / 2);
    this.ctx.stage.addChild(pill);
    this.sum = pill;
  }

  private hop(node: Container) {
    if (this.ctx.tw.busy(node)) return;
    const y = node.y;
    void this.ctx.tw
      .to(node, { y: y - 18 }, { duration: 0.12 })
      .then(() => this.ctx.tw.to(node, { y }, { duration: 0.16 }));
  }

  private finish() {
    this.busy = true;
    this.drawCard();
    void this.ctx.say('sealift.done');
    void this.ctx.tw.wait(1).then(() => {
      if (!this.destroyed) this.ctx.finish({ misses: this.state.misses, hints: this.state.hints });
    });
  }

  private clearRiders() {
    for (const r of this.riders.removeChildren()) {
      this.ctx.tw.kill(r);
      r.destroy({ children: true });
    }
  }
  private clearWaiting() {
    for (const w of this.waiting) {
      this.ctx.tw.kill(w.node);
      w.node.destroy({ children: true });
    }
    this.waiting = [];
    for (const n of this.friendLayer.removeChildren()) {
      this.ctx.tw.kill(n);
      n.destroy({ children: true });
    }
  }

  /* Help --------------------------------------------------------------------------------------------- */

  askForHint() {
    if (this.state.done || this.lesson.on) return;
    if (giveHint(this.state)) void this.ctx.say('sealift.hint');
  }

  /** The same round from its first request, keeping misses and hints. */
  restart() {
    if (this.state.done) return;
    this.gen++;
    // Start over during the lesson: it stops, and the pet goes back to its corner.
    if (this.lesson.on) {
      this.lesson.on = false;
      this.showSum(null);
      void this.ctx.teach?.(false);
    }
    this.lesson.queued = false;
    this.ctx.tw.kill(this.car);
    this.brackets.clear();
    const keep = { misses: this.state.misses, hints: this.state.hints };
    this.state = roundState(this.level, this.items);
    Object.assign(this.state, keep);
    this.carAt = startStop(this.state);
    this.present();
  }

  /* Frame and bot ------------------------------------------------------------------------------------ */

  update(dt: number) {
    this.t += dt;
    // "Show me how" while the lift was busy: the lesson starts once it is back.
    if (this.lesson.queued && !this.lesson.on && !this.busy && !this.state.done) {
      this.lesson.on = true;
      void this.teach();
    }
    this.drawGlow();
  }

  /**
   * The ghost finger taps the right landing, or at level 4 the right card; level 1's first request also shows the free replay on
   * the card, and level 4's first case taps the friend in the lift for the same reason.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.state.done || this.lesson.on) return null;
    if (this.level === 1 && !this.replayShown) {
      const c = this.L.card;
      return { tap: { on: this.tapLayer, x: c.x + 64, y: c.y + 100 }, pause: 1.2 };
    }
    const it = this.item;
    if (it?.kind === 'howfar' && this.C) {
      if (!this.replayShown)
        return { tap: { on: this.tapLayer, x: this.car.x, y: this.car.y - this.L.car.h / 2 }, pause: 1.2 };
      const b = this.C.cards[it.howfar.cards.indexOf(hintFor(this.state))];
      return { tap: { on: this.tapLayer, x: b.x + b.w / 2, y: b.y + b.h / 2 }, pause: 0.8 };
    }
    const b = this.L.landings.get(hintFor(this.state))!;
    return { tap: { on: this.tapLayer, x: b.x + b.w / 2, y: b.y + b.h / 2 }, pause: 0.8 };
  }

  /** For the pad pointer: the request card, the number cards and every landing, all heard by one layer that picks the nearest. */
  pointerSpots() {
    const c = this.cardBox;
    const spots: (Container | { x: number; y: number })[] = [{ x: c.x + c.w / 2, y: c.y + c.h / 2 }];
    if (this.item?.kind === 'howfar') spots.push(...this.cards.map((k) => k.node));
    for (const b of this.L.landings.values()) spots.push({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    return spots;
  }

  destroy() {
    this.destroyed = true;
    this.gen++;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SeaLift(ctx);
