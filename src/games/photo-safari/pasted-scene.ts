import {
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  type FederatedPointerEvent,
  type Texture,
} from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch } from '../../art/palette';
import { prop } from '../../art/props';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { MEADOW_SKY, type Actor } from './common';
import { drawPlace, frameAlbumCard, frozenFrameActor, FRAME_GROUND } from './frame-photo';
import {
  PASTED_BODY_UP,
  PASTED_EDGE,
  PASTED_GROUND,
  PASTED_PHOTO_H,
  PASTED_PHOTO_TOP,
  pastedLayout,
  type PastedLayout,
} from './layout';
import { FRAME_HEIGHT, FRAME_SLOT_X, FRAME_WIDTH, planFor, type SafariPlan, type Sighting } from './logic';
import { pastedCentre, pastedRounds, pastedSlotIndex, pastedTapAt, type PastedRound } from './pasted';

/*
 * Photo Safari level 20, Pasted in (docs/definitions/pasted-in.md): the scene. Two friends' photos of one moment from
 * opposite sides; on one, a cutout was stuck on with no shadow or reflection. She taps it, it peels off, and the mended
 * photo goes into the album. Tapping a real friend lights it in both photos. The rules are in pasted.ts.
 */

const SHADOW = 0x4c7c3f;
const GLOW = swatch.yellow.fill;

/** One photo, drawn from one side, with grounding clues under every real friend. Photo coordinates are level 19's. */
function renderPasted(renderer: GameContext['renderer'], round: PastedRound, photo: 0 | 1): Texture {
  const meadow = new Container();
  const backdrop = new Backdrop(MEADOW_SKY, { w: FRAME_WIDTH, h: FRAME_HEIGHT, scale: 1 });
  const places = new Graphics();
  const shadows = new Graphics();
  const front = new Graphics();
  const reflections = new Graphics();
  for (const spot of round.spots)
    drawPlace(places, front, spot, FRAME_SLOT_X[pastedSlotIndex(round, photo, spot)]);
  const friends = round.sightings.map((s) => {
    const x = FRAME_SLOT_X[pastedSlotIndex(round, photo, s.spot)];
    if (s.spot === 'pond')
      reflections.ellipse(x, FRAME_GROUND + 22, 46, 8).fill({ color: swatch.blue.line, alpha: 0.45 });
    else shadows.ellipse(x, FRAME_GROUND + 3, 54, 11).fill({ color: SHADOW, alpha: 0.32 });
    const actor = stillActor(s, photo);
    actor.position.set(x, FRAME_GROUND);
    return actor;
  });
  meadow.addChild(backdrop, places, shadows, ...friends, front, reflections);
  const texture = renderer.generateTexture({
    target: meadow,
    frame: new Rectangle(0, PASTED_PHOTO_TOP, FRAME_WIDTH, PASTED_PHOTO_H),
    resolution: 1,
  });
  meadow.destroy({ children: true });
  return texture;
}

/** Level 19's still pose; the photo from the other side shows the friend facing the other way, its words unmirrored. */
function stillActor(s: Sighting, photo: 0 | 1): Actor {
  const actor = frozenFrameActor(s);
  if (photo === 1) {
    actor.scale.x = -1;
    for (const c of actor.children) if (c instanceof Text) c.scale.x = -1;
  }
  return actor;
}

/** The cutout, in photo coordinates around its place's ground point: no shadow, no reflection, a white paper rim. */
function cutout(round: PastedRound, photo: 0 | 1): Container {
  const { pasted } = round;
  const sticker = new Container();
  const art = new Container();
  if (pasted.kind === 'fish') {
    // A giant orange fish leaping clear of the pond, with no reflection under it.
    const fish = new Graphics();
    const o = swatch.orange;
    fish.poly([52, 0, 92, -30, 92, 30]).fill(o.line);
    fish.poly([56, 0, 86, -22, 86, 22]).fill(o.fill);
    fish.ellipse(0, 0, 66, 38).fill(o.fill).stroke({ width: 5, color: o.line });
    fish.poly([-8, -34, 20, -58, 26, -30]).fill(o.line);
    fish.circle(-36, -8, 8).fill(0xffffff).circle(-36, -8, 4).fill(ink);
    fish.moveTo(-14, -20).quadraticCurveTo(-4, 0, -14, 20).stroke({ width: 4, color: o.line, cap: 'round' });
    fish.rotation = -0.35;
    fish.y = -70;
    art.addChild(fish);
  } else if (pasted.kind === 'apple') {
    const apple = prop('apple', 'red');
    art.addChild(apple);
    const b = apple.getLocalBounds();
    apple.scale.set(118 / Math.max(b.width, b.height));
    apple.position.set(-(b.x + b.width / 2) * apple.scale.x, -(b.y + b.height) * apple.scale.y);
  } else if (pasted.kind === 'balloon') {
    // Floating with no string: nothing holds it.
    const p = swatch.purple;
    const balloon = new Graphics()
      .ellipse(0, -86, 44, 54)
      .fill(p.fill)
      .stroke({ width: 5, color: p.line })
      .poly([-9, -30, 9, -30, 0, -40])
      .fill(p.line)
      .ellipse(-16, -104, 10, 16)
      .fill({ color: 0xffffff, alpha: 0.45 });
    art.addChild(balloon);
  } else {
    const friend = stillActor({ animal: pasted.animal!, action: pasted.action!, spot: pasted.spot }, photo);
    art.addChild(friend);
  }
  // The paper rim it was cut out with: a soft edge under a white one, tilted as if stuck on by hand.
  const b = art.getLocalBounds();
  const rim = new Graphics()
    .roundRect(b.x - 10 + 3, b.y - 10 + 4, b.width + 20, b.height + 20, 18)
    .stroke({ width: 6, color: 0xb9b2a6 })
    .roundRect(b.x - 10, b.y - 10, b.width + 20, b.height + 20, 18)
    .stroke({ width: 6, color: 0xffffff });
  sticker.addChild(rim, art);
  sticker.rotation = 0.06;
  return sticker;
}

/** A polaroid: the photo, the cutout over it when it has one, its photographer's face, and glow rings for help. */
class PhotoCard extends Container {
  readonly paper = new Graphics();
  readonly picture = new Container();
  readonly sticker: Container | null;
  readonly hint = new Graphics();
  readonly badge: Critter;
  private readonly rings = new Container();

  constructor(
    readonly texture: Texture,
    readonly round: PastedRound,
    readonly photo: 0 | 1,
  ) {
    super();
    this.picture.addChild(new Sprite(texture));
    this.sticker = round.pastedPhoto === photo ? cutout(round, photo) : null;
    if (this.sticker) {
      this.sticker.position.set(this.slotX(round.pasted.spot), PASTED_GROUND);
      this.picture.addChild(this.sticker);
      this.hint
        .ellipse(this.sticker.x, PASTED_GROUND - PASTED_BODY_UP, 92, 88)
        .stroke({ color: GLOW, width: 9 });
    }
    this.hint.visible = false;
    this.picture.addChild(this.rings, this.hint);
    this.badge = new Critter(CRITTERS[round.photographers[photo]]);
    this.badge.alive = false;
    this.badge.scale.set(0.16);
    this.addChild(this.paper, this.picture, this.badge);
    this.eventMode = 'none';
  }

  slotX(spot: PastedRound['spots'][number]) {
    return FRAME_SLOT_X[pastedSlotIndex(this.round, this.photo, spot)];
  }

  layout(at: PastedLayout) {
    const c = at.cards[this.photo];
    const p = at.pictures[this.photo];
    this.position.set(c.x, c.y);
    this.paper
      .clear()
      .roundRect(-c.w / 2, -c.h / 2, c.w, c.h, 10)
      .fill(0xffffff)
      .stroke({ width: 3, color: swatch.blue.line });
    this.picture.position.set(p.x - c.x, p.y - c.y);
    this.picture.scale.set(at.k);
    this.badge.position.set(-c.w / 2 + PASTED_EDGE + 24, c.h / 2 - 4);
  }

  /** A real friend glows for a moment: it is in both photos. */
  ring(spot: PastedRound['spots'][number]) {
    const ring = new Graphics()
      .ellipse(this.slotX(spot), PASTED_GROUND - PASTED_BODY_UP, 86, 84)
      .stroke({ color: GLOW, width: 8 });
    this.rings.addChild(ring);
    return ring;
  }
}

export class PastedIn implements Game {
  readonly plan: SafariPlan;
  readonly rounds: PastedRound[];
  round = 0;
  photos = 0;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** The next round's ask, waiting behind the last photo's line. */
  unasked = false;
  cards: PhotoCard[] = [];
  view: View;
  private wrongs = 0;
  private askGen = 0;
  private clock = 0;
  private destroyed = false;
  private at: PastedLayout;
  private readonly backdrop: Backdrop;
  /** Takes every touch on the board and finds what is under it. */
  readonly board = new Container();
  private readonly album = new Container();
  private readonly textures: Texture[] = [];

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.at = pastedLayout(ctx.view);
    this.plan = planFor(ctx.level);
    this.rounds = pastedRounds(ctx.rng);
    this.backdrop = new Backdrop(MEADOW_SKY, ctx.view);
    onTap(this.board, (e) => this.tap(e), { cooldown: 250 });
    this.board.cursor = 'default';
    this.album.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.album);
    this.resize(ctx.view);
  }

  get current(): PastedRound | undefined {
    return this.rounds[this.round];
  }

  get glowing() {
    return this.cards.some((c) => c.hint.visible);
  }

  start() {
    void this.nextRound();
  }

  private async nextRound(said?: Promise<unknown>) {
    for (const c of this.cards) c.destroy({ children: true });
    this.cards = [];
    this.wrongs = 0;
    const r = this.current;
    if (!r) return void this.finale();
    this.cards = ([0, 1] as const).map((photo) => {
      const texture = renderPasted(this.ctx.renderer, r, photo);
      this.textures.push(texture);
      return new PhotoCard(texture, r, photo);
    });
    this.board.addChild(...this.cards);
    for (const c of this.cards) {
      c.layout(this.at);
      c.alpha = 0;
      void this.ctx.tw.to(c, { alpha: 1 }, { duration: 0.35 });
    }
    await this.ctx.tw.wait(0.35);
    if (this.destroyed) return;
    this.busy = false;
    if (!said) return void this.ask();
    this.unasked = true;
    const gen = ++this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    this.askGen++;
    void this.ask();
    return true;
  }

  sayWaitingAsk() {
    return this.askNow();
  }

  private async ask() {
    if (!this.current || this.finished) return;
    await this.ctx.instruct('pasted.ask');
  }

  private tap(e: FederatedPointerEvent) {
    const r = this.current;
    if (this.busy || this.finished || !r) return;
    const hit = pastedTapAt(this.at, r, this.board.toLocal(e.global));
    // Sky, grass or paper is free; it says a waiting ask.
    if (!hit) return void this.askNow();
    if (this.unasked) {
      if (hit.subject !== 'pasted') return void this.askNow();
      this.unasked = false;
      this.askGen++;
    }
    if (hit.subject === 'pasted') return void this.found(r);
    this.miss(r, hit.index);
  }

  /** A real friend: it lights up in both photos, because both photos show it. Two in a round light the cutout. */
  private miss(r: PastedRound, index: number) {
    this.misses++;
    this.wrongs++;
    sfx.boing();
    const s = r.sightings[index];
    for (const card of this.cards) {
      const ring = card.ring(s.spot);
      void this.ctx.tw.to(ring, { alpha: 0 }, { duration: 1.6, ease: ease.inOutSine }).then(() => {
        if (!ring.destroyed) ring.destroy();
      });
    }
    void this.ctx.say('pasted.both', { animal: s.animal });
    if (this.wrongs >= 2) this.glow();
  }

  /** Lights the cutout; a hint counts once however it was asked for. */
  private glow() {
    const card = this.cards.find((c) => c.sticker);
    if (!card || card.hint.visible) return;
    card.hint.visible = true;
    this.hints++;
    this.wrongs = 0;
  }

  askForHint = () => {
    if (this.busy || this.finished || !this.current) return;
    this.glow();
    void this.ctx.say('pasted.hint');
  };

  private async found(r: PastedRound) {
    this.busy = true;
    const card = this.cards.find((c) => c.sticker)!;
    const sticker = card.sticker!;
    card.hint.visible = false;
    sfx.sparkle();
    sfx.pop();
    const said = this.ctx.say(`pasted.found.${r.pasted.kind}`, { animal: r.pasted.animal ?? '' });
    await Promise.all([
      this.ctx.tw.to(
        sticker,
        { y: sticker.y - 90, rotation: 0.6, alpha: 0 },
        { duration: 0.6, ease: ease.inOutSine },
      ),
      this.ctx.tw.to(sticker.scale, { x: 1.15, y: 1.15 }, { duration: 0.6 }),
    ]);
    if (this.destroyed) return;
    sticker.visible = false;
    const last = this.photos + 1 >= this.plan.photos;
    await this.toAlbum(card);
    if (this.destroyed) return;
    this.photos++;
    this.round++;
    if (!last) return void this.nextRound(said);
    await said;
    if (this.destroyed) return;
    await this.nextRound();
  }

  /** The mended photo flies into the album strip. */
  private async toAlbum(card: PhotoCard) {
    sfx.whoosh();
    const saved = frameAlbumCard(card.texture);
    saved.position.copyFrom(this.album.toLocal(card.getGlobalPosition()));
    this.album.addChild(saved);
    const slot = this.photos;
    await Promise.all([
      this.ctx.tw.to(
        saved,
        { x: slot * 74, y: 46, rotation: (slot % 2 ? 1 : -1) * 0.08 },
        { duration: 0.6, ease: ease.inOutSine },
      ),
      this.ctx.tw.to(saved.scale, { x: 0.38, y: 0.38 }, { duration: 0.6, ease: ease.inOutSine }),
    ]);
  }

  /** The album opens up big so everyone can look at the mended photos together. */
  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    const v = this.view;
    const cards = [...this.album.children];
    const cols = v.w < v.h ? 2 : 4;
    const rows = Math.ceil(cards.length / cols);
    const top = v.h * 0.3;
    const panel = new Graphics()
      .roundRect(v.w / 2 - (cols * 190) / 2 - 20, top - 130, cols * 190 + 40, rows * 220 + 60, 30)
      .fill({ color: 0xffffff, alpha: 0.75 });
    panel.alpha = 0;
    this.ctx.stage.addChildAt(panel, this.ctx.stage.getChildIndex(this.album));
    void this.ctx.tw.to(panel, { alpha: 1 }, { duration: 0.4 });
    await Promise.all(
      cards.map((c, i) => {
        const g = this.album.toLocal({
          x: v.w / 2 + ((i % cols) - (cols - 1) / 2) * 190,
          y: top + Math.floor(i / cols) * 220,
        });
        return Promise.all([
          this.ctx.tw.to(c, { x: g.x, y: g.y, rotation: 0 }, { duration: 0.6, ease: ease.outBack }),
          this.ctx.tw.to(c.scale, { x: 0.9, y: 0.9 }, { duration: 0.6 }),
        ]);
      }),
    );
    if (this.destroyed) return;
    sfx.tada();
    await this.ctx.say('safari.done');
    await this.ctx.tw.wait(1.5);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** The ghost finger taps the cutout. */
  autotouch(): TouchIntent | null {
    const r = this.current;
    if (this.busy || this.finished || this.unasked || !r) return null;
    const { x, y } = pastedCentre(this.at, r);
    return { tap: { on: this.board, x, y }, receiver: this.board };
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  resize(v: View) {
    this.view = v;
    this.at = pastedLayout(v);
    this.backdrop.resize(v);
    this.board.hitArea = new Rectangle(0, 0, v.w, v.h);
    for (const c of this.cards) c.layout(this.at);
    this.album.position.set(180, 24);
  }

  update(dt: number) {
    this.clock += dt;
    for (const c of this.cards) if (c.hint.visible) c.hint.alpha = 0.55 + 0.4 * Math.sin(this.clock * 6);
  }

  destroy() {
    this.destroyed = true;
    this.busy = true;
    this.album.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const c of this.cards) c.destroy({ children: true });
    this.cards = [];
    for (const t of this.textures) t.destroy(true);
    this.textures.length = 0;
  }
}
