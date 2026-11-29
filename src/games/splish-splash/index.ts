import {
  Circle,
  Container,
  Graphics,
  Rectangle,
  RenderTexture,
  Sprite,
  Text,
  type FederatedPointerEvent,
  type Renderer,
} from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { FriendBather, type Bather } from './friend';
import { ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import { gradientTexture } from '../../art/scenery';
import { textures } from '../../art/textures';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { FONT } from '../../ui/text';
import { Rng } from '../../engine/random';
import { spread, type View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  LEVELS,
  allowedParts,
  askedParts,
  countsMisses,
  ENTRY_LEVELS,
  showAlpha,
  CLUES,
  dealCard,
  tooSoon,
  askedPhrase,
  cleanPhrase,
  IdleNudge,
  QuestionHelp,
  MUD_H,
  MUD_W,
  Namer,
  nearestIndex,
  nearMud,
  nextToScrub,
  PATS_PER_PATCH,
  phraseOf,
  FRIEND,
  FRIENDS,
  friendPoints,
  pickBather,
  type Friend,
  type Words,
  planFor,
  planOn,
  reach,
  scrubPath,
  brushOn,
  spotsOn,
  STAR,
  wrongTouches,
  DUCK_AT,
  RIM_W,
  tubTopFor,
  DUCK_HIT,
  FoamTrail,
  TOY_AT,
  TOY_HIT,
  TOYS,
  TUMMY_Y,
  pickRoom,
  act,
  SOAP_HIT,
  SHOWER_AT,
  SHOWER_HIT,
  type Job,
  type JobState,
  dripsOnto,
  dripSize,
  DRIP_SPOTS,
  DRIPS_FOR_HINT,
  partHeights,
  topFirst,
  type Mess,
  type Part,
  type Room,
  type Plan,
  type Toy,
} from './logic';
import { rangeFor } from '../../progress/difficulty';
import { drawRoom, TUBS, WALLS } from './rooms';

/** A spot counts as clean when this much of it is gone; the last specks vanish on their own. */
const CLEAN_ENOUGH = 0.75;

/** One splotch of the room's mess (mud, sand, paint or jam), drawn into its own texture so scrubbing can erase it bit by bit. */
class Mud {
  readonly sprite: Sprite;
  readonly glow = new Graphics();
  /** The white foam the brush leaves behind (slice 3): it stays until the shower pops it. */
  readonly foam = new Graphics();
  clean = false;
  /** Top to bottom (level 14): a drip that ran down onto a washed part, not the part's own mess. */
  drip = false;
  /** Pats taken in `pat` mode. */
  pats = 0;
  private readonly rt: RenderTexture;
  private readonly points: { x: number; y: number }[] = [];
  private readonly total: number;
  /** The scrub radius in this splotch's own texture units, so the brush feels the same size on small splotches. */
  private readonly reach: number;
  private readonly trail: FoamTrail;

  constructor(
    readonly part: Part,
    x: number,
    y: number,
    readonly size: number,
    private readonly brush: number,
    mess: Mess,
    rng: Rng,
    private readonly renderer: Renderer,
  ) {
    this.rt = RenderTexture.create({ width: MUD_W, height: MUD_H, resolution: 2 });
    const blobs = Array.from({ length: 6 }, () => ({
      x: MUD_W / 2 + rng.range(-28, 28),
      y: MUD_H / 2 + rng.range(-20, 20),
      r: rng.range(16, 26),
    }));
    const g = new Graphics();
    for (const b of blobs) g.circle(b.x, b.y, b.r);
    g.fill(mess.fill);
    for (let i = 0; i < 7; i++)
      g.circle(MUD_W / 2 + rng.range(-36, 36), MUD_H / 2 + rng.range(-26, 26), rng.range(3, 7)).fill(
        mess.dark,
      );
    for (let i = 0; i < 3; i++)
      g.circle(MUD_W / 2 + rng.range(-24, 24), MUD_H / 2 + rng.range(-18, 18), rng.range(3, 5)).fill(
        mess.light,
      );
    renderer.render({ container: g, target: this.rt, clear: true, clearColor: [0, 0, 0, 0] });
    g.destroy();

    // Sample points inside the blobs; scrubbing knocks them out.
    for (let i = 0; i < 28; i++) {
      const b = rng.pick(blobs);
      const a = rng.range(0, Math.PI * 2);
      const r = Math.sqrt(rng.next()) * b.r * 0.9;
      this.points.push({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r });
    }
    this.total = this.points.length;
    this.reach = reach(size, brush);
    this.trail = new FoamTrail(this.reach);

    this.sprite = new Sprite(this.rt);
    this.sprite.anchor.set(0.5);
    this.sprite.position.set(x, y);
    this.sprite.scale.set(size);
    this.glow.scale.set(size);
    this.glow.ellipse(0, 0, MUD_W * 0.62, MUD_H * 0.62).fill({ color: 0xfff3a0, alpha: 0.7 });
    this.glow.position.set(x, y);
    this.glow.visible = false;
    this.foam.scale.set(size);
    this.foam.position.set(x, y);
  }

  /** Leave a puff of foam at a sprite-local point, if none is there yet. */
  lather(lx: number, ly: number) {
    const puff = this.trail.lay(lx, ly);
    if (!puff) return;
    this.foam
      .circle(puff.x, puff.y, puff.r)
      .fill({ color: 0xffffff, alpha: 0.92 })
      .stroke({ width: 3 / this.size, color: 0xbfe0f4 })
      .circle(puff.x - puff.r * 0.3, puff.y - puff.r * 0.35, puff.r * 0.28)
      .fill({ color: 0xeaf6fd });
  }

  /** Where the foam's puffs are, sprite-local, for the shower's pops. */
  get puffs(): readonly { x: number; y: number }[] {
    return this.trail.puffs;
  }

  /** True if (lx, ly), in sprite-local coordinates, is near enough to scrub. */
  near(lx: number, ly: number): boolean {
    return nearMud(lx, ly, this.size, this.brush);
  }

  /** Erase around a sprite-local point. Returns how much is now gone (0..1). */
  scrub(lx: number, ly: number, eraser: Sprite): number {
    const x = lx + MUD_W / 2;
    const y = ly + MUD_H / 2;
    eraser.position.set(x, y);
    eraser.scale.set((this.reach * 2) / eraser.texture.width);
    this.lather(lx, ly);
    this.renderer.render({ container: eraser, target: this.rt, clear: false });
    for (let i = this.points.length - 1; i >= 0; i--) {
      const p = this.points[i];
      if (Math.hypot(p.x - x, p.y - y) < this.reach) this.points.splice(i, 1);
    }
    return 1 - this.points.length / this.total;
  }

  destroy() {
    this.sprite.destroy();
    this.glow.destroy();
    this.foam.destroy();
    this.rt.destroy(true);
  }
}

class SplishSplash implements Game {
  private readonly plan: Plan;
  /** Where the bath is this round (slice 4), and how the opening line says its mess. */
  private readonly room: Room;
  private readonly messy: string;
  private readonly wall: Sprite;
  private readonly backdrop = new Graphics();
  private readonly tubFront = new Graphics();
  private readonly foam = new Graphics();
  /** Who is in the tub: her companion, or (from level 3, about a quarter of rounds) a farm friend (slice 5). */
  private readonly pip: Bather;
  private readonly friend: Friend | null;
  /** The bather's own part words: the pig's nose is its snout. */
  private readonly words: Words;
  /** The brush, as a share of `SCRUB_R` in the star's own units: finger-sized on screen whatever the species' scale. */
  private readonly brush: number;
  /** How far the star sits up out of the water (down into it, for the floating glider), so its lowest splotch just clears the foam. */
  private readonly rise: number;
  private readonly rubberDuck = new Critter(CRITTERS.duck);
  /** The second toy on the rim (slice 3): it squeaks and says its name; the duck stays the instruction replay. */
  private readonly toyKind: Toy;
  private readonly toy: Container;
  private lastToyWord = -10;
  /** Seconds into the shake dry after the rinse, or -1. */
  private shakeT = -1;
  private readonly scrubZone = new Container();
  private readonly eraser = new Sprite();
  private readonly muds: Mud[] = [];
  private readonly last = new Map<number, { x: number; y: number }>();
  /** The splotches each finger has scrubbed in this touch (clean now or not): rubbing on within their reach is not a mistake. */
  private readonly scrubbed = new Map<number, Mud[]>();
  private view: View;
  private partIndex = 0;
  private misses = 0;
  private hints = 0;
  private clock = 0;
  private lastSqueak = 0;
  private lastGiggle = 0;
  private lastNag = -10;
  private sinceProgress = 0;
  private bubbleIn = 0;
  private finished = false;
  /** The opening instruction is still being said: hold the parts' names until it ends. */
  private opening = true;
  private readonly namer = new Namer();
  private readonly idle = new IdleNudge();
  private readonly help = new QuestionHelp();
  private instruction: { id: LineId; vars?: LineVars } | null = null;
  /** This one!: the asked splotches sparkling once as they are named, and how far into that one pass (-1 when none). */
  private shown: Mud[] = [];
  private showT = -1;
  /** The picture card (level 12): one picture per step, in the card's order, along the top of the screen. */
  private readonly card = new Container();
  private readonly pictures: CardPicture[] = [];
  /** Soap, scrub, rinse (level 13): the job due now, the soap bar on the left rim and the shower over the tub, each with a glow. */
  private job: JobState = 'soap';
  private readonly soap = new Container();
  private readonly shower = new Container();
  private readonly showerPipe = new Graphics();
  private readonly soapGlow = new Graphics();
  private readonly showerGlow = new Graphics();
  /** Top to bottom (level 14): the round's mess, each part's height on the bather, and the drips that have fallen. */
  private readonly mess: Mess;
  private heights: Partial<Record<Part, number>> = {};
  private drips = 0;
  private readonly lift = (e: { pointerId: number }) => {
    this.last.delete(e.pointerId);
    this.scrubbed.delete(e.pointerId);
  };

  constructor(private readonly ctx: GameContext) {
    // On the dev server, `window.bathFriend = 'duck'` puts that friend in the tub on every naming level (the browser checks).
    const only = import.meta.env.DEV ? (globalThis as { bathFriend?: string }).bathFriend : undefined;
    this.friend = pickBather(
      ctx.level,
      ctx.rng,
      FRIENDS.find((f) => f === only),
    );
    let star: { scale: number; mud: number; tummy: number; parts: readonly Part[] };
    let points: (q: Part) => readonly { x: number; y: number }[];
    let color: ColorName;
    if (this.friend) {
      const spec = FRIEND[this.friend];
      const friend = new FriendBather(this.friend);
      this.pip = friend;
      star = spec;
      points = (q) => friendPoints(this.friend!, q);
      color = spec.color;
      this.words = spec.words;
    } else {
      const pet = ctx.companion();
      this.pip = pet;
      star = STAR[pet.species];
      points = (q) => pet.partPoints(q);
      color = pet.color;
      this.words = {};
    }
    // Only the parts this bather is asked for (decided 2026-10-23): on a side-on face, the tummy and the head.
    this.plan = planOn(planFor(ctx.level), star.parts);
    if (this.plan.shuffle) this.plan = { ...this.plan, parts: ctx.rng.shuffle([...this.plan.parts]) };
    this.plan = dealCard(this.plan);
    if (this.plan.drips) {
      // Top to bottom: the parts top first on this bather, so the ghost finger and the idle sparkle start at the top.
      this.heights = partHeights(spotsOn(this.plan.parts, points, star));
      this.plan = { ...this.plan, parts: topFirst(this.plan.parts, this.heights) };
    }
    this.view = ctx.view;
    const where = pickRoom(ctx.rng, color);
    this.mess = where.mess;
    this.room = where.room;
    this.messy = where.messy;
    this.wall = new Sprite(gradientTexture(...WALLS[this.room]));
    // The companion is the star of this one, so the corner guide steps out.
    ctx.pet.visible = false;

    this.eraser.texture = textures().brush;
    this.eraser.anchor.set(0.5);
    this.eraser.blendMode = 'erase';

    this.pip.scale.set(star.scale);
    this.brush = brushOn(star.scale, this.plan.brush ?? 1);
    // Each splotch rides its part (a leaf, an ear, the river's head as it rears), one on each of the part's points.
    for (const part of this.plan.parts) {
      const spots = spotsOn([part], points, star);
      this.pip.part(part).forEach((node, i) => {
        const mud = new Mud(part, 0, 0, spots[i].size, this.brush, where.mess, ctx.rng, ctx.renderer);
        node.addChild(mud.glow, mud.sprite, mud.foam);
        this.muds.push(mud);
      });
    }
    if (this.plan.card)
      this.plan.parts.forEach((part, i) => {
        // A still copy of whoever is in the tub, so each ring rides its part on that bather's own drawing.
        let rig: Bather;
        if (this.friend) {
          const friend = new FriendBather(this.friend);
          friend.critter.alive = false;
          rig = friend;
        } else {
          const pet = ctx.companion();
          pet.alive = false;
          rig = pet;
        }
        const pic = new CardPicture(i + 1, part, rig, spotsOn([part], points, star)[0]?.size ?? 0.5);
        onTap(pic, () => this.repeatInstruction(), { cooldown: 500 });
        this.pictures.push(pic);
        this.card.addChild(pic);
      });
    const lowest = Math.max(...spotsOn(this.plan.parts, points, star).map((m) => m.y));
    this.rise = lowest * star.scale - TUMMY_Y;
    this.rubberDuck.scale.set(0.24);
    // The bath is one big scrub surface. The duck stays above it as a generous replay target,
    // so asking for the instruction never cleans mud or advances the round.
    this.rubberDuck.hitArea = new Circle(0, (DUCK_HIT.y - DUCK_AT.y) / 0.24, DUCK_HIT.r / 0.24);
    onTap(this.rubberDuck, () => this.repeatInstruction(), { cooldown: 500 });
    this.toyKind = ctx.rng.pick(TOYS);
    this.toy = bathToy(this.toyKind);
    this.toy.hitArea = new Circle(TOY_HIT.x - TOY_AT.x, TOY_HIT.y - TOY_AT.y, TOY_HIT.r);
    onTap(this.toy, () => this.squeakToy(), { cooldown: 400 });
    if (this.plan.routine) {
      // The soap takes the toy's place on the rim; the toy stays away this level.
      this.toy.visible = false;
      this.toy.eventMode = 'none';
      drawSoap(this.soap, this.soapGlow);
      this.soap.hitArea = new Circle(SOAP_HIT.x - TOY_AT.x, SOAP_HIT.y - TOY_AT.y, SOAP_HIT.r);
      onTap(this.soap, () => this.tapSoap(), { cooldown: 400 });
      drawShower(this.shower, this.showerPipe, this.showerGlow);
      this.shower.hitArea = new Circle(SHOWER_HIT.x - SHOWER_AT.x, SHOWER_HIT.y - SHOWER_AT.y, SHOWER_HIT.r);
      onTap(this.shower, () => this.tapShower(), { cooldown: 400 });
    } else {
      this.soap.visible = this.shower.visible = false;
    }
    ctx.track(this.pip);
    ctx.track(this.rubberDuck);

    this.scrubZone.eventMode = 'static';
    this.scrubZone.on('pointerdown', (e) => {
      this.idle.touch();
      if (this.plan.mode === 'pat') this.patAt(e);
      else this.scrubAt(e);
    });
    this.scrubZone.on(
      'globalpointermove',
      (e) => this.plan.mode !== 'pat' && this.last.has(e.pointerId) && this.scrubAt(e),
    );
    this.scrubZone.on('pointerup', this.lift);
    this.scrubZone.on('pointerupoutside', this.lift);
    this.ctx.listen(window, 'pointerup', this.lift);
    this.ctx.listen(window, 'pointercancel', this.lift);

    ctx.stage.addChild(
      this.wall,
      this.backdrop,
      this.pip,
      this.tubFront,
      this.foam,
      this.scrubZone,
      this.rubberDuck,
      this.toy,
      this.soap,
      this.shower,
      this.card,
    );
    this.markCard();
  }

  start() {
    if (this.friend) void this.greetFriend();
    else if (this.plan.drips)
      void this.instruct('bath.drips', { messy: this.messy }).then(() => (this.opening = false));
    else if (this.plan.routine) {
      this.help.ask();
      void this.instruct('bath.soap', { messy: this.messy }).then(() => (this.opening = false));
    } else if (this.plan.mode === 'parts') void this.askForPart();
    else
      void this.instruct(this.plan.mode === 'pat' ? 'bath.pat' : 'bath.free', { messy: this.messy }).then(
        () => (this.opening = false),
      );
  }

  resize(v: View) {
    this.view = v;
    this.wall.width = v.w;
    this.wall.height = v.h;
    this.scrubZone.hitArea = new Rectangle(0, 0, v.w, v.h);
    const cx = v.w / 2;
    const tubTop = tubTopFor(v.h);
    drawRoom(this.backdrop.clear(), this.room, v.w, v.h, tubTop);
    const tub = TUBS[this.room];

    // Sitting in the tub: feet and bottom hidden behind the rim, tummy just above the foam.
    this.pip.position.set(cx, tubTop - 4 - this.rise);
    const t = this.tubFront.clear();
    if (tub.feet)
      t.circle(cx - 220, tubTop + 172, 20)
        .circle(cx + 220, tubTop + 172, 20)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line });
    t.roundRect(cx - 280, tubTop - 14, 560, 180, 70)
      .fill(tub.fill)
      .stroke({ width: 6, color: tub.line });
    t.roundRect(cx - RIM_W / 2, tubTop - 22, RIM_W, 32, 16)
      .fill(tub.fill)
      .stroke({ width: 6, color: tub.line });
    t.roundRect(cx - 250, tubTop + 40, 500, 10, 5).fill({ color: swatch.blue.light, alpha: 0.7 });
    this.drawFoam(cx, tubTop);
    this.rubberDuck.position.set(cx + DUCK_AT.x, tubTop + DUCK_AT.y);
    this.toy.position.set(cx + TOY_AT.x, tubTop + TOY_AT.y);
    this.soap.position.set(cx + TOY_AT.x, tubTop + TOY_AT.y);
    // The shower hangs from the top of the screen on its pipe.
    this.shower.position.set(cx + SHOWER_AT.x, tubTop + SHOWER_AT.y);
    this.showerPipe
      .clear()
      .roundRect(-9, -(tubTop + SHOWER_AT.y) - 10, 18, tubTop + SHOWER_AT.y - 6, 9)
      .fill(0xc9d3dc)
      .stroke({ width: 4, color: 0x8a97a3 });
    // The card strip along the top, centred, clear of the home and help buttons in the top-left corner.
    // Upright there is sky to spare above the pet, so the pictures grow a third (still clear of the left-hand buttons).
    const k = v.h > v.w ? 1.35 : 1;
    const side = CARD_PICTURE * k;
    const xs = spread(this.pictures.length, cx - 1.5 * side - 16, cx + 1.5 * side + 16, side + 16);
    this.pictures.forEach((pic, i) => {
      pic.scale.set(k);
      pic.position.set(xs[i], 24 + side / 2);
    });
  }

  update(dt: number) {
    this.clock += dt;
    this.foam.y = 2 * Math.sin(this.clock * 2);
    this.rubberDuck.rotation = 0.08 * Math.sin(this.clock * 1.6);
    this.toy.rotation = 0.07 * Math.sin(this.clock * 1.3 + 1);
    if (this.shakeT >= 0) this.shakeDry(dt);
    if (this.plan.mode === 'parts' && !this.finished) {
      // Quiet for a while: light up the part we're asking for, free (a hint counts only after two misses).
      if (this.help.tick(dt)) this.glowAsked();
    }
    if (this.plan.routine && !this.finished && this.help.tick(dt)) this.glowJob();
    if (this.plan.mode === 'free' && !this.plan.routine && !this.finished && this.idle.tick(dt)) {
      // Quiet for a while: the next muddy spot sparkles and the pet wiggles (an invitation, never a hint).
      const part = nextToScrub(this.plan, 0, (p) => this.partClean(p));
      const m = part && this.muds.find((x) => x.part === part && !x.clean);
      if (m) m.glow.visible = true;
      this.pip.wiggle();
    }
    if (this.plan.mode === 'pat' && !this.finished) {
      // Quiet for a while: sparkle the next patch (an invitation, not a hint).
      this.sinceProgress += dt;
      if (this.sinceProgress > 6) {
        this.sinceProgress = 0;
        const m = this.muds.find((x) => !x.clean);
        if (m) m.glow.visible = true;
      }
    }
    for (const m of this.muds) if (m.glow.visible) m.glow.alpha = 0.5 + 0.4 * Math.sin(this.clock * 7);
    for (const g of [this.soapGlow, this.showerGlow])
      if (g.visible) g.alpha = 0.5 + 0.4 * Math.sin(this.clock * 7);
    if (this.showT >= 0) {
      this.showT += dt;
      const a = showAlpha(this.showT);
      for (const m of this.shown)
        if (a === null) m.glow.visible = false;
        else m.glow.alpha = a;
      if (a === null) {
        this.showT = -1;
        this.shown = [];
      }
    }
  }

  /** The ghost finger: pat the pet's patch, or scrub the next muddy splotch the question allows, back and forth until no mud is left in reach. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished) return null;
    // Soap, scrub, rinse: the tool the job due now needs, or the next muddy splotch while scrubbing.
    if (this.plan.routine && this.job === 'soap')
      return { tap: { on: this.soap, x: SOAP_HIT.x - TOY_AT.x, y: SOAP_HIT.y - TOY_AT.y } };
    if (this.plan.routine && this.job === 'rinse') return { tap: { on: this.shower, x: 0, y: 0 } };
    if (this.plan.mode === 'pat') {
      const m = this.muds.find((x) => !x.clean);
      return m ? { tap: { on: m.sprite, x: 0, y: 0 }, receiver: this.scrubZone } : null;
    }
    const part = nextToScrub(this.plan, this.partIndex, (p) => this.partClean(p));
    const mud = part && this.muds.find((m) => m.part === part && !m.clean);
    if (!mud) return null;
    const [start, ...via] = scrubPath(mud.size, this.brush).map((p) => ({ on: mud.sprite, x: p.x, y: p.y }));
    return { trace: start, via, receiver: this.scrubZone };
  }

  destroy() {
    this.card.destroy({ children: true });
    for (const m of this.muds) m.destroy();
    this.eraser.destroy();
  }

  private asked(): Part[] {
    return askedParts(this.plan, this.partIndex);
  }

  private partClean(part: Part): boolean {
    return this.muds.filter((m) => m.part === part).every((m) => m.clean);
  }

  private allowed(): Part[] {
    return allowedParts(this.plan, this.partIndex, (p) => this.partClean(p));
  }

  private instruct(id: LineId, vars?: LineVars) {
    this.instruction = { id, vars };
    return this.ctx.instruct(id, vars);
  }

  private repeatInstruction() {
    if (!this.instruction || this.finished) return;
    this.rubberDuck.poke();
    sfx.squeak(9);
    this.showAsked();
    void this.ctx.say(this.instruction.id, this.instruction.vars);
  }

  /** The rim toy: a squeak and a bob every tap, and its name now and then (never over itself). */
  private squeakToy() {
    sfx.squeak(10);
    void this.ctx.tw.to(this.toy.scale, { x: 1.12, y: 0.9 }, { duration: 0.08 }).then(() => {
      if (!this.toy.destroyed) void this.ctx.tw.to(this.toy.scale, { x: 1, y: 1 }, { duration: 0.18 });
    });
    if (this.finished || this.clock - this.lastToyWord < 2.5) return;
    this.lastToyWord = this.clock;
    void this.ctx.say('bath.toy', { toy: this.toyKind });
  }

  /** The pet shakes itself dry after the rinse: a quick side-to-side shiver, flinging droplets both ways. */
  private shakeDry(dt: number) {
    const before = this.shakeT;
    this.shakeT += dt;
    const t = this.shakeT;
    if (t >= SHAKE_FOR) {
      this.pip.rotation = 0;
      this.shakeT = -1;
      return;
    }
    this.pip.rotation = 0.13 * Math.sin(t * 34) * (1 - t / SHAKE_FOR);
    // A spray of droplets each tenth of a second.
    if (Math.floor(before * 10) === Math.floor(t * 10)) return;
    const c = this.pip.touch;
    const p = this.ctx.stage.toLocal(this.pip.toGlobal({ x: c.x, y: c.y }));
    for (const side of [-1, 1])
      this.ctx.particles.burst(p.x + side * c.r * 0.6, p.y, {
        colors: [swatch.blue.light, 0xffffff],
        count: 4,
        angle: side < 0 ? Math.PI + 0.3 : -0.3,
        spread: 0.7,
        speed: [180, 320],
        gravity: 700,
        size: [0.2, 0.35],
        life: [0.5, 0.8],
      });
  }

  /** A friend in the tub says its sound and what it is covered in, then asks for its first part. */
  private async greetFriend() {
    const spec = FRIEND[this.friend!];
    // The greeting is part of the first question: a miss while it plays counts toward that question's hint.
    this.help.ask();
    sfx.animal(spec.sound);
    await this.ctx.say('bath.friend', { friend: spec.name, messy: this.messy });
    if (!this.finished) await this.askForPart(false);
  }

  private async askForPart(fresh = true) {
    if (fresh) this.help.ask();
    this.showAsked();
    const [a, b, c] = this.asked();
    if (this.plan.clues) await this.instruct('bath.clue', { clue: CLUES[a].clue });
    else if (c)
      await this.instruct('bath.three', {
        a: askedPhrase([a], this.words),
        b: askedPhrase([b], this.words),
        c: askedPhrase([c], this.words),
      });
    else if (!b) await this.instruct('bath.part', { part: askedPhrase([a], this.words) });
    else
      await this.instruct(this.plan.ordered ? 'bath.order' : 'bath.two', {
        a: askedPhrase([a], this.words),
        b: askedPhrase([b], this.words),
      });
  }

  private scrubAt(e: FederatedPointerEvent) {
    if (this.finished) return;
    this.idle.touch();
    const now = { x: e.global.x, y: e.global.y };
    const prev = this.last.get(e.pointerId) ?? now;
    this.last.set(e.pointerId, now);
    // Fill in the gaps of a fast swipe.
    const dist = Math.hypot(now.x - prev.x, now.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / 10));
    let onPip = false;
    for (let i = 1; i <= steps; i++) {
      const g = { x: prev.x + ((now.x - prev.x) * i) / steps, y: prev.y + ((now.y - prev.y) * i) / steps };
      onPip = this.scrubPoint(g, e.pointerId) || onPip;
    }
    if (!onPip) return;

    const p = this.ctx.stage.toLocal(e.global);
    this.bubbleIn -= dist / this.view.scale;
    if (this.bubbleIn <= 0) {
      this.bubbleIn = 26;
      this.ctx.particles.burst(p.x, p.y, {
        colors: [0xffffff, 0xd6eefa],
        count: 3,
        speed: [20, 70],
        gravity: -160,
        size: [0.3, 0.6],
        life: [0.6, 1.1],
      });
    }
    if (this.clock - this.lastSqueak > 0.13) {
      this.lastSqueak = this.clock;
      sfx.squeak(7 + Math.floor(Math.random() * 4));
    }
    if (this.clock - this.lastGiggle > 1.6) {
      this.lastGiggle = this.clock;
      this.pip.poke(true);
      sfx.giggle();
    }
  }

  /** Pat mode: a touch anywhere takes a third off the nearest patch of mud. */
  private patAt(e: FederatedPointerEvent) {
    if (this.finished) return;
    const open = this.muds.filter((m) => !m.clean);
    const i = nearestIndex(
      open.map((m) => m.sprite.getGlobalPosition()),
      e.global.x,
      e.global.y,
    );
    if (i === null) return;
    const m = open[i];
    m.pats++;
    m.glow.visible = false;
    this.nameAt(m.part);
    this.sinceProgress = 0;
    m.sprite.alpha = 1 - m.pats / PATS_PER_PATCH;
    const [fx, fy] = [
      [-20, -8],
      [18, 6],
      [0, 14],
    ][(m.pats - 1) % 3];
    m.lather(fx, fy);
    const p = this.ctx.stage.toLocal(e.global);
    this.ctx.particles.burst(p.x, p.y, {
      colors: [0xffffff, 0xd6eefa],
      count: 8,
      speed: [40, 140],
      gravity: -160,
      size: [0.3, 0.7],
      life: [0.6, 1.1],
    });
    sfx.squeak(7 + Math.floor(Math.random() * 4));
    this.pip.poke(true);
    if (m.pats >= PATS_PER_PATCH) void this.cleaned(m);
  }

  /** Scrub at one point (canvas pixels). Returns true if the point was on Pip. */
  private scrubPoint(global: { x: number; y: number }, pointerId: number): boolean {
    const body = this.pip.toLocal(global);
    const onPip = this.pip.touchArea(60).contains(body.x, body.y);
    // The splotches this point is on. A point on one that is asked for is scrubbing it, even where a neighbor's reach overlaps.
    const touched = this.muds.filter((m) => {
      if (m.clean) return false;
      const l = m.sprite.toLocal(global);
      return m.near(l.x, l.y);
    });
    const parts = this.plan.mode === 'parts';
    if (this.plan.routine && this.job !== 'scrub') {
      // Before the soap the mud only wobbles: nothing comes off, and the pet says the soap comes first.
      if (touched.length) this.wrongJob('scrub', touched);
      return onPip;
    }
    // Still within reach of a splotch this finger has scrubbed in this touch (even one that is clean now): it is rubbing on, not changing part.
    const forgiven = (this.scrubbed.get(pointerId) ?? []).some((m) => {
      const l = m.sprite.toLocal(global);
      return m.near(l.x, l.y);
    });
    const wrong = parts
      ? wrongTouches(
          this.allowed(),
          touched.map((m) => m.part),
          forgiven,
        )
      : [];
    for (const m of touched) {
      const l = m.sprite.toLocal(global);
      if (parts && !this.allowed().includes(m.part)) {
        if (wrong.includes(m.part)) this.notThatPart(m.part);
        continue;
      }
      const mine = this.scrubbed.get(pointerId) ?? [];
      if (!mine.includes(m)) this.scrubbed.set(pointerId, [...mine, m]);
      const gone = m.scrub(l.x, l.y, this.eraser);
      this.help.progress();
      if (!parts) {
        m.glow.visible = false;
        this.nameAt(m.part);
      }
      if (gone >= CLEAN_ENOUGH) void this.cleaned(m);
    }
    return onPip;
  }

  /** This one!: the asked parts sparkle once, rising and fading, as they are named. Shows the answer; never a hint. */
  private showAsked() {
    if (!this.plan.show || this.plan.mode !== 'parts') return;
    // A splotch already glowing (the free reminder) keeps its glow.
    this.shown = this.muds.filter((m) => this.asked().includes(m.part) && !m.clean && !m.glow.visible);
    this.showT = 0;
    for (const m of this.shown) {
      m.glow.visible = true;
      m.glow.alpha = 0;
    }
  }

  /** Tick each washed step's picture and frame the one to wash now. */
  private markCard() {
    const now = this.allowed()[0];
    for (const pic of this.pictures) pic.mark(this.partClean(pic.part), pic.part === now);
  }

  private glowAsked() {
    for (const m of this.muds) if (this.allowed().includes(m.part) && !m.clean) m.glow.visible = true;
  }

  private notThatPart(touched: Part) {
    if (this.clock - this.lastNag < 4) return;
    this.lastNag = this.clock;
    // This one! shows the answer: a wrong part still giggles and repeats the request, but nothing counts.
    if (countsMisses(this.plan)) this.misses++;
    if (countsMisses(this.plan) && this.help.miss()) {
      this.hints++;
      this.glowAsked();
    }
    const [a] = this.asked();
    const early = tooSoon(this.plan, this.partIndex, (p) => this.partClean(p), touched);
    if (this.plan.clues)
      void this.ctx.say(phraseOf(touched, this.words).plural ? 'bath.cluenos' : 'bath.clueno', {
        touched: phraseOf(touched, this.words).word,
        job: CLUES[touched].job,
        clue: CLUES[a].clue,
      });
    else if (early)
      void this.ctx.say('bath.first', {
        a: askedPhrase([early[0]], this.words),
        b: askedPhrase([early[1]], this.words),
      });
    else
      void this.ctx.say(phraseOf(touched, this.words).plural ? 'bath.notthose' : 'bath.notthat', {
        touched: phraseOf(touched, this.words).word,
        // On the card, the step to wash now ("Wash my ears!"), not the whole card.
        part: askedPhrase(this.plan.card ? this.allowed() : this.asked(), this.words),
      });
  }

  /** Free play and patting: say a part's name at its first touch, once a round, never over the opening or too soon after the last. */
  private nameAt(part: Part) {
    if (this.namer.touch(part, this.clock, this.opening))
      void this.ctx.say('bath.named', { part: phraseOf(part, this.words).word });
  }

  private async cleaned(m: Mud) {
    m.clean = true;
    m.glow.visible = false;
    void this.ctx.tw.to(m.sprite, { alpha: 0 }, { duration: 0.35 });
    const p = this.ctx.stage.toLocal(m.sprite.getGlobalPosition());
    this.ctx.particles.burst(p.x, p.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0],
      count: 10,
      speed: [100, 240],
      gravity: 0,
      life: [0.4, 0.8],
    });
    sfx.squeak(12);
    this.pip.cheer();
    // Each washed step's picture ticks, the last one too, before the shower.
    if (this.plan.card) this.markCard();
    // Top to bottom: a part's own mess just came off; any washed part below it gets a drip, said instead of its name.
    const dripped = this.plan.drips && !m.drip && this.ownClean(m.part) && this.dripFrom(m);

    if (this.muds.every((x) => x.clean)) {
      if (!this.plan.routine) void this.finale();
      else if (this.job === 'scrub') {
        // All scrubbed: the shower is the next job, and the round ends only once it rinses.
        this.job = act(this.job, 'scrub', false).next;
        this.help.ask();
        sfx.sparkle();
        void this.instruct('bath.rinse');
      }
      return;
    }
    if (this.plan.mode === 'parts') {
      if (this.plan.card && this.partClean(m.part)) {
        // A step of the card is done (its picture ticked above): the next step is a fresh question for the glow and the hint.
        sfx.sparkle();
        this.help.ask();
        void this.ctx.say('bath.cleanpart', { part: phraseOf(m.part, this.words).word });
        return;
      }
      if (!this.asked().every((p) => this.partClean(p))) return;
      const done = this.asked();
      this.partIndex += done.length;
      sfx.sparkle();
      await this.ctx.say('bath.cleanpart', { part: cleanPhrase(done, this.words) });
      await this.askForPart();
    } else if (!dripped && this.partClean(m.part)) {
      // Named as it goes clean; the next first-touch name waits a moment so this one is heard.
      this.namer.spoke(this.clock);
      void this.ctx.say('bath.cleanpart', { part: phraseOf(m.part, this.words).word });
    }
  }

  /** Whether a part's own mess is washed off (a drip on it since does not count). */
  private ownClean(part: Part): boolean {
    return this.muds.filter((m) => m.part === part && !m.drip).every((m) => m.clean);
  }

  /**
   * Top to bottom: `from`'s part has just been washed. A drip runs down onto every washed part below it (none when she
   * starts at the top); the pet says so, and the second drip of the round glows the highest part still muddy (one hint).
   * True when any drip fell.
   */
  private dripFrom(from: Mud): boolean {
    const onto = dripsOnto(from.part, this.plan.parts, (p) => this.ownClean(p), this.heights);
    if (!onto.length) return false;
    const start = this.ctx.stage.toLocal(from.sprite.getGlobalPosition());
    for (const part of onto) {
      // Each drip on a part takes its next splotch, then the next spot on it, so two drips never land as one.
      const nodes = this.pip.part(part);
      const k = this.muds.filter((m) => m.drip && m.part === part).length;
      const at = DRIP_SPOTS[Math.floor(k / nodes.length) % DRIP_SPOTS.length];
      const node = nodes[k % nodes.length];
      const size = dripSize(this.brush);
      const drip = new Mud(part, at.x, at.y, size, this.brush, this.mess, this.ctx.rng, this.ctx.renderer);
      drip.drip = true;
      node.addChild(drip.glow, drip.sprite, drip.foam);
      this.muds.push(drip);
      // The drop runs down from the washed part and lands with a little plop.
      const end = this.ctx.stage.toLocal(drip.sprite.getGlobalPosition());
      this.ctx.particles.burst(start.x, start.y, {
        colors: [this.mess.fill, this.mess.dark],
        count: 5,
        angle: Math.atan2(end.y - start.y, end.x - start.x),
        spread: 0.25,
        speed: [160, 240],
        gravity: 300,
        size: [0.25, 0.45],
        life: [0.35, 0.5],
      });
      drip.sprite.scale.set(0);
      void this.ctx.tw.to(drip.sprite.scale, { x: size, y: size }, { duration: 0.3, delay: 0.25 });
      this.drips++;
      if (this.drips === DRIPS_FOR_HINT) this.hints++;
    }
    sfx.squish();
    this.namer.spoke(this.clock);
    void this.ctx.say('bath.drip');
    // From the second drip on, the highest part with its own mess still on glows (counted once, as the round's hint).
    if (this.drips >= DRIPS_FOR_HINT) {
      const top = this.plan.parts.find((p) => !this.ownClean(p));
      for (const m of this.muds) if (m.part === top && !m.drip && !m.clean) m.glow.visible = true;
    }
    return true;
  }

  /** Soap, scrub, rinse: the soap bar. When the soap is due it lathers every splotch; later it only reminds her of the job due. */
  private tapSoap() {
    if (this.finished) return;
    sfx.squeak(10);
    void this.ctx.tw.to(this.soap.scale, { x: 1.12, y: 0.9 }, { duration: 0.08 }).then(() => {
      if (!this.soap.destroyed) void this.ctx.tw.to(this.soap.scale, { x: 1, y: 1 }, { duration: 0.18 });
    });
    const r = act(this.job, 'soap');
    if (!r.ok) {
      this.repeatInstruction();
      return;
    }
    this.job = r.next;
    this.help.ask();
    this.soapGlow.visible = false;
    // The soap goes on: foam on every splotch, a burst of suds from the bar.
    for (const m of this.muds) for (const [x, y] of SUDS) m.lather(x, y);
    const p = this.ctx.stage.toLocal(this.soap.getGlobalPosition());
    this.ctx.particles.burst(p.x, p.y - 30, {
      colors: [0xffffff, 0xd6eefa, swatch.pink.light],
      count: 14,
      speed: [60, 180],
      gravity: -160,
      size: [0.3, 0.7],
      life: [0.6, 1.1],
    });
    this.pip.poke(true);
    sfx.giggle();
    void this.instruct('bath.scrub');
  }

  /** Soap, scrub, rinse: the shower. It rinses only once the mess is all scrubbed off; before that it is a mistake. */
  private tapShower() {
    if (this.finished) return;
    const r = act(
      this.job,
      'rinse',
      this.muds.some((m) => !m.clean),
    );
    if (r.ok) {
      this.job = r.next;
      this.showerGlow.visible = false;
      void this.finale();
    } else if (r.miss) this.wrongJob('rinse');
    else this.repeatInstruction();
  }

  /** A job before the one due: the voice says what comes first, a miss counts, and two on one job glow its tool (a hint). Nothing else changes. */
  private wrongJob(job: Job, touched: Mud[] = []) {
    if (!act(this.job, job).miss || this.clock - this.lastNag < 4) return;
    this.lastNag = this.clock;
    this.misses++;
    if (this.help.miss()) {
      this.hints++;
      this.glowJob();
    }
    for (const m of touched)
      void this.ctx.tw.to(m.sprite.scale, { x: m.size * 1.08 }, { duration: 0.1 }).then(() => {
        if (!m.sprite.destroyed) void this.ctx.tw.to(m.sprite.scale, { x: m.size }, { duration: 0.15 });
      });
    this.pip.wiggle();
    void this.ctx.say(this.job === 'soap' ? 'bath.soapfirst' : 'bath.scrubfirst');
  }

  /** Light the tool the job due now needs: the soap, the mud still left, or the shower. */
  private glowJob() {
    if (this.job === 'soap') this.soapGlow.visible = true;
    else if (this.job === 'rinse') this.showerGlow.visible = true;
    else if (this.job === 'scrub') for (const m of this.muds) if (!m.clean) m.glow.visible = true;
  }

  /** A rinse from the shower, then sparkly clean. */
  private async finale() {
    this.finished = true;
    const v = this.view;
    // On Soap, scrub, rinse the water comes from the shower she tapped.
    const head = this.plan.routine
      ? this.ctx.stage.toLocal(this.shower.toGlobal({ x: -20, y: 30 }))
      : { x: v.w / 2 + 155, y: 175 };
    for (let i = 0; i < 6; i++) {
      this.ctx.particles.burst(head.x, head.y, {
        colors: [swatch.blue.fill, swatch.blue.light, 0xffffff],
        count: 14,
        angle: Math.PI / 2 + 0.35,
        spread: 0.6,
        speed: [200, 380],
        gravity: 600,
        size: [0.2, 0.4],
        life: [0.7, 1],
      });
      if (i === 0) sfx.splash();
      await this.ctx.tw.wait(0.12);
    }
    await this.popFoam();
    sfx.splash();
    this.shakeT = 0;
    await this.ctx.tw.wait(SHAKE_FOR);
    this.pip.cheer();
    if (this.friend) sfx.animal(FRIEND[this.friend].sound);
    void this.ctx.say('bath.clean');
    const colors = RAINBOW.map((c) => swatch[c].fill);
    const t = this.pip.touch;
    const p = this.ctx.stage.toLocal(this.pip.toGlobal({ x: t.x, y: t.y - t.r * 0.5 }));
    this.ctx.particles.burst(p.x, p.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, ...colors],
      count: 30,
      speed: [150, 400],
      gravity: 0,
      life: [0.8, 1.3],
    });
    sfx.tada();
    await this.ctx.tw.wait(2);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** The shower rinses the foam off: each splotch's puffs pop in a little burst of bubbles, top to bottom. */
  private async popFoam() {
    const foamy = this.muds
      .filter((m) => m.puffs.length > 0)
      .sort((a, b) => a.foam.getGlobalPosition().y - b.foam.getGlobalPosition().y);
    for (const m of foamy) {
      for (const puff of m.puffs.filter((_, i) => i % 3 === 0)) {
        const p = this.ctx.stage.toLocal(m.foam.toGlobal(puff));
        this.ctx.particles.burst(p.x, p.y, {
          colors: [0xffffff, 0xd6eefa],
          count: 4,
          speed: [40, 120],
          gravity: -120,
          size: [0.25, 0.5],
          life: [0.4, 0.7],
        });
      }
      sfx.squeak(11);
      void this.ctx.tw.to(m.foam, { alpha: 0 }, { duration: 0.25 });
      await this.ctx.tw.wait(0.12);
    }
    if (foamy.length) await this.ctx.tw.wait(0.2);
  }

  private drawFoam(cx: number, tubTop: number) {
    const f = this.foam.clear();
    const rng = new Rng(5);
    for (let i = 0; i < 26; i++) {
      const x = cx - 270 + i * 21 + rng.range(-6, 6);
      f.circle(x, tubTop - 24 + rng.range(-8, 6), rng.range(14, 24));
    }
    f.fill(0xffffff).stroke({ width: 3, color: 0xd6eefa });
  }
}

/** A picture on the card's side, in units: above the 100-unit tap minimum. */
const CARD_PICTURE = 120;

/**
 * One step of the picture card (level 12): a small, still copy of the bather with a ring on the step's part (riding the
 * part, as the mud does, so it sits where that part is), its number, and a tick once that part is clean. A tap on it
 * repeats the instruction.
 */
class CardPicture extends Container {
  private readonly frame = new Graphics();
  /** A yellow card behind the picture, showing round its edge on the step to wash now (the paper pass redraws outlines). */
  private readonly now = new Graphics();
  private readonly tick = new Graphics();

  constructor(
    n: number,
    readonly part: Part,
    rig: Bather,
    size: number,
  ) {
    super();
    const half = CARD_PICTURE / 2;
    const s = (half * 0.78) / rig.touch.r;
    rig.scale.set(s);
    rig.position.set(-rig.touch.x * s, -rig.touch.y * s + 6);
    rig.update(0);
    for (const node of rig.part(part))
      node.addChild(
        // At least 16 units across on screen, so the ring reads on a phone.
        new Graphics()
          .circle(0, 0, Math.max(MUD_W * 0.42 * size, 16 / s))
          .stroke({ width: 7 / s, color: swatch.red.fill }),
      );
    const mask = new Graphics().roundRect(-half, -half, CARD_PICTURE, CARD_PICTURE, 18).fill(0xffffff);
    rig.mask = mask;
    const badge = new Graphics().circle(-half + 18, -half + 18, 17).fill(swatch.blue.fill);
    const number = new Text({
      text: String(n),
      style: { fontFamily: FONT, fontSize: 26, fontWeight: '700', fill: 0xffffff },
    });
    number.anchor.set(0.5);
    number.position.set(-half + 18, -half + 18);
    this.tick
      .circle(half - 20, half - 20, 18)
      .fill(swatch.green.fill)
      .moveTo(half - 29, half - 20)
      .lineTo(half - 22, half - 13)
      .lineTo(half - 10, half - 28)
      .stroke({ width: 5, color: 0xffffff, cap: 'round', join: 'round' });
    this.tick.visible = false;
    this.now
      .roundRect(-half - 10, -half - 10, CARD_PICTURE + 20, CARD_PICTURE + 20, 24)
      .fill(swatch.yellow.fill);
    this.frame.roundRect(-half, -half, CARD_PICTURE, CARD_PICTURE, 18).fill(0xffffff);
    this.addChild(this.now, this.frame, rig, mask, badge, number, this.tick);
    this.eventMode = 'static';
    this.hitArea = new Rectangle(-half, -half, CARD_PICTURE, CARD_PICTURE);
    this.mark(false, false);
  }

  /** Clean: the tick shows and the picture fades a little. Now: the step to wash, on its yellow card. */
  mark(clean: boolean, now: boolean) {
    this.now.visible = now;
    this.tick.visible = clean;
    this.alpha = clean ? 0.75 : 1;
  }
}

/** Where the soap puts its foam on each splotch, in the splotch's own texture units. */
const SUDS = [
  [-30, -12],
  [24, -8],
  [0, 16],
  [-10, -26],
];

/** The soap bar on the rim, base at (0, 0) like the toy it replaces, with its glow behind it. */
function drawSoap(c: Container, glow: Graphics) {
  glow.ellipse(0, -34, 70, 50).fill({ color: 0xfff3a0, alpha: 0.7 });
  glow.visible = false;
  const g = new Graphics()
    .roundRect(-50, -52, 100, 46, 20)
    .fill(swatch.pink.fill)
    .stroke({ width: 4, color: swatch.pink.line })
    .roundRect(-36, -44, 50, 12, 6)
    .fill({ color: 0xffffff, alpha: 0.55 });
  for (const [x, y, r] of [
    [-30, -58, 12],
    [-8, -64, 15],
    [18, -58, 11],
    [34, -66, 8],
  ])
    g.circle(x, y, r).fill(0xffffff).stroke({ width: 3, color: 0xd6eefa });
  c.addChild(glow, g);
}

/** The shower head, its middle at (0, 0), on a pipe up to the top of the screen (drawn in `resize`), with its glow. */
function drawShower(c: Container, pipe: Graphics, glow: Graphics) {
  glow.circle(0, 0, 70).fill({ color: 0xfff3a0, alpha: 0.7 });
  glow.visible = false;
  const g = new Graphics()
    .poly([-14, -40, 14, -40, 46, 10, -46, 10])
    .fill(0xc9d3dc)
    .stroke({ width: 5, color: 0x8a97a3 })
    .roundRect(-54, 6, 108, 18, 9)
    .fill(swatch.blue.light)
    .stroke({ width: 4, color: 0x8a97a3 });
  for (let i = -2; i <= 2; i++) g.circle(i * 18, 30, 4).fill(swatch.blue.fill);
  c.addChild(glow, pipe, g);
}

/** How long the pet shakes itself dry, in seconds. */
const SHAKE_FOR = 0.8;

/** The second bath toy, sitting on the rim with its base at (0, 0), about 110 units across. */
function bathToy(kind: Toy): Container {
  const c = new Container();
  const g = new Graphics();
  if (kind === 'boat') {
    g.poly([-55, -18, 55, -18, 36, 8, -36, 8])
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line })
      .moveTo(0, -18)
      .lineTo(0, -82)
      .stroke({ width: 5, color: wood.line })
      .poly([5, -78, 5, -24, 48, -24])
      .fill(0xffffff)
      .stroke({ width: 3, color: 0xb9c6d1 });
  } else if (kind === 'fish') {
    g.poly([30, -34, 62, -58, 62, -10])
      .fill(swatch.orange.line)
      .ellipse(-4, -34, 44, 28)
      .fill(swatch.orange.fill)
      .stroke({ width: 4, color: swatch.orange.line })
      .moveTo(4, -56)
      .quadraticCurveTo(14, -34, 4, -12)
      .stroke({ width: 3, color: swatch.orange.line })
      .circle(-26, -40, 6)
      .fill(ink);
  } else {
    g.poly([40, -30, 66, -52, 66, -14])
      .fill(swatch.blue.line)
      .ellipse(-4, -30, 50, 32)
      .fill(swatch.blue.fill)
      .stroke({ width: 4, color: swatch.blue.line })
      .ellipse(-12, -14, 34, 12)
      .fill(swatch.blue.light)
      .circle(-30, -38, 6)
      .fill(ink)
      .moveTo(-10, -62)
      .lineTo(-10, -78)
      .moveTo(-10, -70)
      .lineTo(-22, -84)
      .moveTo(-10, -70)
      .lineTo(2, -84)
      .stroke({ width: 4, color: swatch.blue.light });
  }
  c.addChild(g);
  return c;
}

/** The hub's bathtub, foamy, with a rubber duck bobbing on the rim. */
class TubIcon extends Container {
  private readonly duck = new Critter(CRITTERS.duck);
  private readonly bubbles: Graphics[] = [];
  private clock = 0;

  constructor() {
    super();
    const tub = new Graphics()
      .circle(-100, -8, 13)
      .circle(100, -8, 13)
      .fill(swatch.yellow.fill)
      .stroke({ width: 4, color: swatch.yellow.line })
      .roundRect(-140, -110, 280, 104, 44)
      .fill(0xffffff)
      .stroke({ width: 6, color: 0xb9c6d1 })
      .roundRect(-150, -118, 300, 22, 11)
      .fill(0xffffff)
      .stroke({ width: 5, color: 0xb9c6d1 });
    const foam = new Graphics();
    for (let i = 0; i < 11; i++) foam.circle(-130 + i * 26, -122 - (i % 2) * 8, 16 + (i % 3) * 3);
    foam.fill(0xffffff).stroke({ width: 3, color: 0xd6eefa });
    this.duck.scale.set(0.24);
    this.duck.position.set(70, -132);
    this.addChild(tub, foam, this.duck);
    for (let i = 0; i < 4; i++) {
      const b = new Graphics().circle(0, 0, 8 + i * 2).stroke({ width: 3, color: 0x8fd0ff });
      b.position.set(-60 + i * 30, -150);
      this.bubbles.push(b);
      this.addChild(b);
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.duck.update(dt);
    this.duck.rotation = 0.12 * Math.sin(this.clock * 2);
    this.bubbles.forEach((b, i) => {
      const t = (this.clock * 0.5 + i * 0.25) % 1;
      b.y = -140 - t * 120;
      b.x = -60 + i * 30 + Math.sin(this.clock * 2 + i) * 8;
      b.alpha = 1 - t;
    });
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const duck = new Critter(CRITTERS.duck);
  duck.alive = false;
  duck.scale.set(0.5);
  const foam = new Graphics();
  for (let i = 0; i < 6; i++) foam.circle(rng.range(-90, 90), rng.range(-20, 10), rng.range(18, 30));
  foam.fill(0xffffff).stroke({ width: 3, color: 0xbfe0f4 });
  for (let i = 0; i < 3; i++)
    foam
      .circle(rng.range(-80, 80), rng.range(-170, -110), rng.range(10, 16))
      .stroke({ width: 4, color: 0x8fd0ff });
  c.addChild(duck, foam);
  return c;
}

export const splishSplash: GameModule = {
  id: 'splish-splash',
  name: 'Splish Splash',
  titleLine: 'game.splish-splash',
  region: 'cozy-village',
  challenge: 'hands',
  skills: ['fine-motor', 'body-parts'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  entryLevels: ENTRY_LEVELS,
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => {
    const p = planFor(level);
    if (p.drips)
      return 'Scrub all the mess off, best from the top down: washing a lower part first lets a drip run onto it';
    if (p.routine)
      return 'Three bath jobs in order: soap first, then scrub the mess off, then rinse with the shower';
    if (p.mode === 'pat') return 'Pat anywhere: each touch washes a bit of the mess off, nothing to aim';
    if (p.card)
      return `Three-step directions in order, with a picture card: "first your ears, then your nose, then your tummy"`;
    if (p.ordered) return 'Two-step directions in order: "first your nose, then your ears"';
    if (p.pairs) return 'Two body parts at once: "wash my ears and my nose"';
    if (p.clues) return 'Find the body part by what it does: "wash what we hear with"';
    if (p.show) return 'Wash one body part at a time, shown with a sparkle as it is named: tummy, ears, head';
    return p.shuffle
      ? `Wash ${p.parts.length} body parts in a different order each round`
      : p.mode === 'free'
        ? 'Scrub all the mess off'
        : `Wash one body part at a time: ${p.parts.join(', ')}`;
  },
  music: STYLES.paint,
  touchDemo: true,
  coplayHint: 'Name the body parts as {name} scrubs: "tummy", "ears", "cheeks".',
  offScreen: 'At bath time, ask "Where are your toes? Let\'s wash your ears!"',
  hubIcon: () => new TubIcon(),
  sticker,
  create: (ctx) => new SplishSplash(ctx),
};
