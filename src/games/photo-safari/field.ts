import { Container, Graphics, Rectangle, Sprite, type Texture } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { MEADOW_SKY } from './common';
import { fieldLayout, fieldSpotAt, PAGE_H, PAGE_W, SPOT_R, type FieldLayout, type Point } from './layout';
import {
  claim,
  CLAIMS,
  FIELD_BOTH_LEVEL,
  FIELD_CASES,
  fieldBotMove,
  fieldCaseFor,
  hintAction,
  planFor,
  requestHint,
  shoot,
  SHOTS,
  startField,
  type Claim,
  type FieldCase,
  type FieldOutcome,
  type FieldPlay,
  type FieldTarget,
  type PhotoId,
  type Shot,
} from './logic';

/*
 * Photo Safari level 16, Field notes (docs/definitions/photo-safari-field-notes.md): the scene. Every rule lives in
 * logic.ts (`claim`, `shoot`, `requestHint`); this draws the meadow, the notebook and the cards and says what happened.
 */

const ink = 0x2b2b3a;
const green = swatch.green;
const purple = swatch.purple;
const yellow = swatch.yellow;
const sunPollen = 0xf2b320;

/** Pollen as little dots around a point. */
function pollen(g: Graphics, x: number, y: number, color: number, r: number, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    g.circle(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.1, r).fill(color);
  }
}

/** The sunplate: a flat, open five-petal flower on a stem, its flower head at (0, 0) and its foot at (0, 90). */
function sunplate(): Container {
  const g = new Graphics();
  g.moveTo(0, 0).lineTo(0, 92).stroke({ width: 9, color: green.line, cap: 'round' });
  g.ellipse(-22, 58, 20, 9).fill(green.fill).stroke({ width: 3, color: green.line });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.circle(Math.cos(a) * 26, Math.sin(a) * 26, 22)
      .fill(yellow.fill)
      .stroke({ width: 3, color: yellow.line });
  }
  g.circle(0, 0, 19).fill(swatch.orange.fill).stroke({ width: 3, color: swatch.orange.line });
  pollen(g, 0, 0, sunPollen, 3.5, 7);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** The longbell: a long purple tube flower nodding over two new seed pods; the pods are at (0, 0), its foot at (0, 90). */
function longbell(): Container {
  const g = new Graphics();
  g.moveTo(0, 92).quadraticCurveTo(-18, 20, 6, -64).stroke({ width: 8, color: green.line, cap: 'round' });
  // The tube flower, hanging from the top of the stem and opening downward.
  g.poly([0, -70, 18, -74, 40, -24, 30, -16, 12, -18])
    .fill(purple.fill)
    .stroke({ width: 3, color: purple.line });
  g.ellipse(26, -18, 16, 7).fill(purple.light).stroke({ width: 3, color: purple.line });
  pollen(g, 26, -18, purple.line, 2.5, 4);
  // Two seed pods on short stalks just below the flower.
  for (const [x, y] of [
    [-16, 4],
    [14, 10],
  ]) {
    g.moveTo(-6, -6)
      .lineTo(x, y - 14)
      .stroke({ width: 3, color: green.line });
    g.ellipse(x, y, 9, 15).fill(0x9bd66f).stroke({ width: 3, color: green.line });
  }
  const c = new Container();
  c.addChild(g);
  return c;
}

/**
 * The bee: round, striped and fuzzy, with a short tongue and yellow pollen on its legs; in level 17's `both` case, purple
 * pollen on its back too (it went into a longbell). Centre at (0, 0).
 */
function bee(pollenSize = 3, purplePollen = false): Container {
  const g = new Graphics();
  for (const x of [-12, 12])
    g.ellipse(x, -30, 16, 22).fill({ color: 0xe6f5ff, alpha: 0.9 }).stroke({ width: 3, color: 0x8fb4cc });
  for (const x of [-14, 0, 14])
    g.moveTo(x, 18)
      .lineTo(x - 4, 32)
      .stroke({ width: 4, color: ink, cap: 'round' });
  for (const x of [-18, -4, 10]) pollen(g, x, 32, sunPollen, pollenSize, 3);
  g.ellipse(0, 0, 36, 26).fill(yellow.fill).stroke({ width: 4, color: ink });
  for (const x of [-6, 12]) g.roundRect(x - 5, -24, 10, 48, 5).fill(ink);
  if (purplePollen) pollen(g, 22, -14, purple.fill, pollenSize, 4);
  g.circle(-38, -2, 17).fill(ink);
  g.circle(-44, -7, 5).fill(0xffffff);
  g.moveTo(-54, 4).lineTo(-62, 8).stroke({ width: 3, color: ink, cap: 'round' });
  g.moveTo(-40, -18).quadraticCurveTo(-46, -34, -56, -36).stroke({ width: 3, color: ink, cap: 'round' });
  const c = new Container();
  c.addChild(g);
  return c;
}

/** The butterfly: four big wings and a long curled tongue, with purple pollen on its head. Centre at (0, 0). */
function butterfly(pollenSize = 2.5): Container {
  const g = new Graphics();
  const wing = swatch.orange;
  for (const side of [-1, 1]) {
    g.ellipse(side * 30, -18, 30, 34)
      .fill(wing.fill)
      .stroke({ width: 4, color: wing.line });
    g.ellipse(side * 24, 24, 20, 22)
      .fill(swatch.pink.fill)
      .stroke({ width: 4, color: swatch.pink.line });
    g.circle(side * 32, -22, 8).fill(wing.light);
  }
  g.ellipse(0, 4, 7, 34).fill(ink);
  g.circle(0, -34, 10).fill(ink);
  for (const side of [-1, 1])
    g.moveTo(side * 3, -42)
      .quadraticCurveTo(side * 10, -64, side * 20, -66)
      .stroke({ width: 3, color: ink, cap: 'round' });
  // The long curled tongue.
  g.moveTo(0, -26)
    .quadraticCurveTo(-6, -12, 2, -10)
    .quadraticCurveTo(8, -12, 4, -18)
    .stroke({ width: 3, color: ink, cap: 'round' });
  pollen(g, 0, -40, purple.fill, pollenSize, 4);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** A photo's picture, drawn fresh for its page: the two given photos show a friend on the sunplate. */
function photoSubject(id: PhotoId, fc: FieldCase): Container {
  if (id === 'sunplate') return sunplate();
  if (id === 'pods') return longbell();
  if (id === 'bee') return bee(5, fc.beePurple);
  if (id === 'butterfly') return butterfly(5);
  const c = sunplate();
  const friend = id === 'g1' ? bee() : butterfly();
  friend.scale.set(0.75);
  friend.position.set(4, -26);
  c.addChild(friend);
  return c;
}

/** The card pictures: the bee, the butterfly, or a magnifier with a question mark for Can't tell. */
function cardIcon(c: Claim): Container {
  if (c === 'bee') {
    const b = bee();
    b.scale.set(0.95);
    return b;
  }
  if (c === 'butterfly') {
    const b = butterfly();
    b.scale.set(0.9);
    return b;
  }
  const m = new Container();
  const g = new Graphics()
    .moveTo(16, 16)
    .lineTo(42, 42)
    .stroke({ width: 12, color: 0x8f6142, cap: 'round' })
    .circle(-6, -6, 34)
    .fill({ color: 0xe6f5ff, alpha: 0.9 })
    .stroke({ width: 8, color: 0x5a5a6e });
  const q = label('?', 44, 0x527da0);
  q.position.set(-6, -8);
  m.addChild(g, q);
  return m;
}

/** A dashed magnifier ring around a photo spot. */
function ring(g: Graphics, r: number) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    g.arc(0, 0, r, a0, a0 + (Math.PI / n) * 1.1);
    g.stroke({ width: 5, color: 0xffffff, cap: 'round' });
  }
}

class Card extends Container {
  readonly glow = new Graphics().roundRect(-82, -82, 164, 164, 24).fill({ color: 0xfff3a0, alpha: 0.85 });
  private readonly face = new Container();
  private lift = 0;
  constructor(
    readonly claim: Claim,
    tap: () => void,
  ) {
    super();
    this.glow.visible = false;
    this.glow.eventMode = 'none';
    const plate = new Graphics()
      .roundRect(-72, -72, 144, 144, 18)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0x7d9db4 });
    this.face.addChild(plate, cardIcon(claim));
    this.addChild(this.glow, this.face);
    this.hitArea = new Rectangle(-75, -75, 150, 150);
    onTap(this, () => {
      // Touch-down lifts the card at once.
      this.lift = 1;
      tap();
    });
  }
  update(dt: number, clock: number) {
    this.lift = Math.max(0, this.lift - dt * 4);
    this.face.y = -16 * this.lift;
    if (this.glow.visible) this.glow.alpha = 0.6 + 0.4 * Math.sin(clock * 5);
  }
}

class Page extends Container {
  /** 0 → 1 as the polaroid flies from where it was taken to its notebook slot. */
  t = 1;
  from: Point = { x: 0, y: 0 };
  pulse = 0;
  constructor(
    readonly id: PhotoId,
    texture: Texture,
    tap: () => void,
  ) {
    super();
    const frame = new Graphics()
      .roundRect(-PAGE_W / 2, -PAGE_H / 2, PAGE_W, PAGE_H, 8)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xd6dde4 });
    const bg = new Graphics().rect(-52, -62, 104, 104).fill(0xbfe6fb);
    const pic = new Sprite(texture);
    pic.anchor.set(0.5);
    pic.scale.set(Math.min(96 / pic.width, 96 / pic.height));
    pic.y = -10;
    this.addChild(frame, bg, pic);
    this.hitArea = new Rectangle(-PAGE_W / 2, -PAGE_H / 2, PAGE_W, PAGE_H);
    onTap(this, tap, { cooldown: 400 });
  }
}

const photoLine = (id: PhotoId, fc: FieldCase): LineId =>
  id === 'g1' || id === 'g2'
    ? 'fieldnotes.given'
    : id === 'bee' && fc.beePurple
      ? 'fieldnotes.photo.bee.both'
      : `fieldnotes.photo.${id}`;

export class FieldNotes implements Game {
  readonly plan;
  readonly play: FieldPlay;
  readonly fieldCase: FieldCase;
  busy = true;
  private destroyed = false;
  private at: FieldLayout;
  private clock = 0;
  private readonly backdrop: Backdrop;
  private readonly plants = new Container();
  private readonly visitors = new Container();
  private readonly rings = new Container();
  /** Touches anywhere in the meadow: the nearest photo spot within its circle takes the photo. */
  readonly meadow = new Container();
  readonly notebook = new Container();
  readonly tray = new Container();
  private readonly flash = new Graphics();
  readonly cards: Card[];
  readonly pages: Page[] = [];
  private readonly subjects: Record<Shot, Container>;
  private readonly spotGlows: Record<Shot, Graphics> = {} as Record<Shot, Graphics>;
  private readonly spotRings: Record<Shot, Graphics> = {} as Record<Shot, Graphics>;
  private readonly textures: Texture[] = [];
  askForHint: () => void;

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.play = startField(fieldCaseFor(ctx.level, ctx.rng));
    this.fieldCase = FIELD_CASES[this.play.case];
    this.at = fieldLayout(ctx.view);
    this.backdrop = new Backdrop(MEADOW_SKY, ctx.view);
    const flower = sunplate();
    const bell = longbell();
    const b = bee(3, this.fieldCase.beePurple);
    const f = butterfly();
    b.scale.set(1.2);
    f.scale.set(1.2);
    this.plants.addChild(flower, bell);
    this.visitors.addChild(b, f);
    this.subjects = { sunplate: flower, pods: bell, bee: b, butterfly: f };
    for (const shot of SHOTS) {
      const glow = new Graphics().circle(0, 0, SPOT_R).fill({ color: 0xfff3a0, alpha: 0.7 });
      glow.visible = false;
      const r = new Graphics();
      ring(r, SPOT_R - 10);
      this.spotGlows[shot] = glow;
      this.spotRings[shot] = r;
      this.rings.addChild(r);
    }
    for (const layer of [this.plants, this.visitors, this.rings, this.flash]) layer.eventMode = 'none';
    // The glows sit under the plants and friends, the dashed rings over them.
    const glows = new Container();
    glows.eventMode = 'none';
    glows.addChild(...SHOTS.map((s) => this.spotGlows[s]));
    onTap(this.meadow, (e) => this.tapMeadow(this.meadow.toLocal(e.global)), { cooldown: 300 });
    this.cards = CLAIMS.map((c) => new Card(c, () => this.tapCard(c)));
    this.tray.addChild(...this.cards);
    this.tray.visible = false;
    this.flash.alpha = 0;
    ctx.stage.addChild(
      this.backdrop,
      glows,
      this.plants,
      this.visitors,
      this.rings,
      this.meadow,
      this.notebook,
      this.tray,
      this.flash,
    );
    for (const id of this.play.photos) this.addPage(id);
    this.askForHint = () => {
      if (this.busy || this.destroyed) return;
      const r = requestHint(this.play);
      if (!r) return;
      this.showGlow();
      void this.ctx.say(this.hintLine(r.target));
    };
    this.resize(ctx.view);
  }

  start() {
    void this.intro();
  }

  /** A `both` round's help names a spot not yet photographed, then the magnifier once every photo is in. */
  private hintLine(t: FieldTarget): LineId {
    const both = this.fieldCase.truth === null;
    if ('shot' in t) return both ? 'fieldnotes.hint.spot' : 'fieldnotes.hint.photo';
    if (t.claim !== 'cant-tell') return 'fieldnotes.hint.claim';
    return both && this.play.step === 'hunt' ? 'fieldnotes.hint.done' : 'fieldnotes.hint.cant';
  }

  /** The premise, the two given pages, then the cards rise with "Can we tell yet?". */
  private async intro() {
    await this.ctx.instruct(this.fieldCase.ask);
    if (this.destroyed) return;
    await this.ctx.say('fieldnotes.given');
    if (this.destroyed) return;
    this.tray.visible = true;
    this.tray.alpha = 0;
    void this.ctx.tw.to(this.tray, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    void this.ctx.say('fieldnotes.tell');
  }

  private tapMeadow(p: Point) {
    if (this.busy) return;
    const shot = fieldSpotAt(this.at, p);
    if (!shot) return;
    this.react(shoot(this.play, shot));
  }

  private tapCard(c: Claim) {
    if (this.busy) return;
    this.react(claim(this.play, c));
  }

  /** What each outcome looks and sounds like; the rules have already counted it. */
  private react(out: FieldOutcome) {
    switch (out.kind) {
      case 'first':
        void this.ctx.say('fieldnotes.first');
        break;
      case 'might':
        void this.ctx.say(out.idea === 'bee' ? 'fieldnotes.might.bee' : 'fieldnotes.might.butterfly');
        break;
      case 'cant':
        sfx.sparkle();
        // Level 17's neutral line never promises that a photo will decide, so it never gives the case away.
        void this.ctx.instruct(this.ctx.level === FIELD_BOTH_LEVEL ? 'fieldnotes.look' : 'fieldnotes.cant');
        break;
      case 'still':
        void this.ctx.say(this.fieldCase.truth === null ? 'fieldnotes.both.more' : 'fieldnotes.still');
        break;
      case 'both':
        void this.solvedBoth();
        break;
      case 'photo':
        this.photograph(out.shot, out.fresh);
        break;
      case 'miss':
        sfx.boing();
        this.pulse(out.by);
        void this.ctx.say(out.claim === 'bee' ? 'fieldnotes.not.bee' : 'fieldnotes.not.cant');
        break;
      case 'yes':
        void this.solved(out.by);
        break;
      case 'ignored':
        break;
    }
    this.showGlow();
    this.drawRings();
  }

  private photograph(shot: Shot, fresh: boolean) {
    sfx.tick();
    this.flash.alpha = 0.7;
    void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 0.35 });
    if (fresh) {
      sfx.whoosh();
      const page = this.addPage(shot);
      page.from = { ...this.at.spots[shot] };
      page.t = 0;
    } else this.pulse(shot);
    void this.ctx.say(photoLine(shot, this.fieldCase));
  }

  private async solved(by: PhotoId) {
    this.busy = true;
    this.pulse(by);
    sfx.tada();
    await this.ctx.say('fieldnotes.yes');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.6);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.play.misses, hints: this.play.hints });
  }

  /** Every page still fits both ideas: the six pages pulse in turn, then "we can't tell which, and that's a real answer". */
  private async solvedBoth() {
    this.busy = true;
    sfx.tada();
    for (const page of this.pages) {
      page.pulse = 1;
      await this.ctx.tw.wait(0.25);
      if (this.destroyed) return;
    }
    await this.ctx.say('fieldnotes.both.yes');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.6);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.play.misses, hints: this.play.hints });
  }

  private pulse(id: PhotoId) {
    const page = this.pages.find((p) => p.id === id);
    if (page) page.pulse = 1;
  }

  /** A notebook page: a close-up drawn fresh and photographed at twice the size, freed with the round. */
  private addPage(id: PhotoId): Page {
    const subject = photoSubject(id, this.fieldCase);
    const tex = this.ctx.renderer.generateTexture({ target: subject, resolution: 2 });
    subject.destroy({ children: true });
    this.textures.push(tex);
    const page = new Page(id, tex, () => {
      page.pulse = 1;
      void this.ctx.say(photoLine(id, this.fieldCase));
    });
    this.pages.push(page);
    this.notebook.addChild(page);
    page.position.copyFrom(this.at.pages[this.pages.length - 1]);
    return page;
  }

  private showGlow() {
    const g = this.play.glow;
    for (const c of this.cards) c.glow.visible = !!g && 'claim' in g && g.claim === c.claim;
    for (const s of SHOTS) this.spotGlows[s].visible = !!g && 'shot' in g && g.shot === s;
  }

  /** The spots are dim until "Can't tell" sends her hunting. */
  private drawRings() {
    const on = this.play.step === 'hunt';
    for (const s of SHOTS) this.spotRings[s].alpha = on ? 0.95 : 0.3;
  }

  private targetIntent(t: FieldTarget): TouchIntent {
    if ('claim' in t) {
      const on = this.cards.find((c) => c.claim === t.claim)!;
      return { tap: { on }, receiver: on, pause: 1.4 };
    }
    const p = this.at.spots[t.shot];
    return { tap: { on: this.meadow, x: p.x, y: p.y }, receiver: this.meadow, pause: 1.4 };
  }

  /** The ghost finger: the magnifier and the sunplate, then the pollen case's bee and butterfly card, or every spot and the magnifier. */
  autotouch(): TouchIntent | null {
    if (this.busy) return null;
    const t = fieldBotMove(this.play);
    return t ? this.targetIntent(t) : null;
  }

  /** Guided first play points at the next right move, touching nothing. */
  showMove(): TouchIntent | null {
    if (this.busy) return null;
    const t = hintAction(this.play);
    return t ? this.targetIntent(t) : null;
  }

  resize(v: View) {
    this.at = fieldLayout(v);
    this.backdrop.resize(v);
    this.flash.clear().rect(0, 0, v.w, v.h).fill(0xffffff);
    this.meadow.hitArea = new Rectangle(0, 0, v.w, v.h);
    // The plants stand on the ground line: their spots are the flower head and the pods, 90 above it.
    for (const s of SHOTS) {
      const p = this.at.spots[s];
      this.subjects[s].position.copyFrom(p);
      this.spotGlows[s].position.copyFrom(p);
      this.spotRings[s].position.copyFrom(p);
    }
    this.cards.forEach((c, i) => c.position.copyFrom(this.at.cards[i]));
    this.drawRings();
    this.layoutPages();
  }

  private layoutPages() {
    this.pages.forEach((p, i) => {
      const slot = this.at.pages[i];
      const k = ease.inOutSine(Math.min(1, p.t));
      p.position.set(p.from.x + (slot.x - p.from.x) * k, p.from.y + (slot.y - p.from.y) * k);
      const grow = 1.5 - 0.5 * k;
      const beat = p.pulse > 0 ? 0.14 * Math.sin(p.pulse * Math.PI * 3) : 0;
      p.scale.set(grow + beat);
      p.rotation = (i % 2 ? 1 : -1) * 0.05 * k;
    });
  }

  update(dt: number) {
    this.clock += dt;
    for (const c of this.cards) c.update(dt, this.clock);
    for (const p of this.pages) {
      if (p.t < 1) p.t = Math.min(1, p.t + dt / 0.6);
      p.pulse = Math.max(0, p.pulse - dt / 1.2);
    }
    this.layoutPages();
    // The visitors bob gently in place, never more than 12 units, so a spot never wanders off its friend.
    const { bee: b, butterfly: f } = this.at.spots;
    this.subjects.bee.position.set(b.x, b.y + 8 * Math.sin(this.clock * 2.2));
    this.subjects.butterfly.position.set(
      f.x + 4 * Math.sin(this.clock * 1.3),
      f.y + 10 * Math.sin(this.clock * 1.7 + 1),
    );
    this.subjects.butterfly.scale.x = 1.2 * (0.85 + 0.15 * Math.cos(this.clock * 6));
    for (const s of SHOTS)
      if (this.spotGlows[s].visible) this.spotGlows[s].alpha = 0.5 + 0.4 * Math.sin(this.clock * 5);
  }

  destroy() {
    this.destroyed = true;
    this.busy = true;
    // Release the pages before their generated textures.
    this.notebook.removeChildren().forEach((p) => p.destroy({ children: true }));
    for (const t of this.textures) t.destroy(true);
    this.textures.length = 0;
  }
}
