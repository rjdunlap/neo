import { Container, Graphics, Rectangle, Sprite, type Texture } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import { Backdrop } from '../../art/scenery';
import { puffs } from '../../art/shapes';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  ANIMALS,
  changeLine,
  claimTruths,
  frameClaim,
  frameRounds,
  frameShows,
  type FrameRound,
  sentence,
  stillLine,
  chipsFor,
  chipPhrase,
  fewestChips,
  judgeTell,
  sameChip,
  tellHint,
  toggleChip,
  type Chip,
  type MysteryPlay,
  ask as askQuestion,
  bestQuestions,
  botMove,
  guess,
  startMystery,
  animalToTap,
  describe,
  makeScene,
  planFor,
  bigFriends,
  request,
  nearestSighting,
  sightingPositions,
  spotPosition,
  type Action,
  type SafariPlan,
  type Scene,
  type Sighting,
  type Spot,
} from './logic';
import { groundLine, mysteryLayout, mysteryTwoRows, tellLayout } from './layout';
import { Actor, MEADOW_SKY } from './common';
import { FieldNotes } from './field';
import { NightSafari } from './night';
import { PastedIn } from './pasted-scene';
import { FramePhoto, frameAlbumCard, renderFramePhoto } from './frame-photo';

/** Level 13's one big friend, about three times a meadow animal. */
const BIG_SCALE = 1.7;

/** Small pictures shared by the word cards and the Tell bubble. */
function chipIcon(chip: Chip): Container {
  const c = new Container();
  const g = new Graphics();
  const blue = swatch.blue.line;
  if (chip.kind === 'spot') {
    if (chip.value === 'tree') {
      g.roundRect(-5, -22, 10, 48, 3).fill(wood.fill);
      puffs(
        g,
        [
          [-16, -24, 18],
          [2, -35, 22],
          [21, -23, 17],
        ],
        swatch.green.fill,
        swatch.green.line,
        3,
      );
    } else if (chip.value === 'bush')
      puffs(
        g,
        [
          [-22, 4, 18],
          [0, -5, 24],
          [22, 4, 18],
        ],
        swatch.green.fill,
        swatch.green.line,
        3,
      );
    else if (chip.value === 'rock')
      g.poly([-34, 22, -22, -14, 12, -23, 34, 22]).fill(0xb9b2a6).stroke({ width: 3, color: 0x8c857a });
    else g.ellipse(0, 0, 36, 21).fill(swatch.blue.fill).stroke({ width: 3, color: blue });
  } else if (chip.value === 'eating') {
    const apple = prop('apple', 'red');
    apple.scale.set(0.5);
    apple.y = 20;
    c.addChild(apple);
  } else if (chip.value === 'jumping') {
    g.moveTo(-32, 18).quadraticCurveTo(0, -48, 32, 18).stroke({ width: 6, color: blue });
    g.moveTo(0, 10)
      .lineTo(0, -34)
      .stroke({ width: 6, color: blue })
      .poly([-12, -20, 0, -40, 12, -20])
      .fill(blue);
  } else if (chip.value === 'waving') {
    g.moveTo(0, 25).lineTo(0, -8).stroke({ width: 16, color: swatch.orange.fill, cap: 'round' });
    for (let i = -2; i <= 2; i++)
      g.moveTo(i * 7, -6)
        .lineTo(i * 10, -28 + Math.abs(i) * 5)
        .stroke({ width: 6, color: swatch.orange.line, cap: 'round' });
    g.circle(0, -4, 16).fill(swatch.orange.fill);
  } else if (chip.value === 'sleeping') {
    g.circle(-8, -7, 25).fill(0xffd866).circle(3, -16, 22).fill(0xffffff);
    const z = label('z', 27, blue);
    z.position.set(23, 10);
    c.addChild(z);
  } else {
    const note = label('♪', 62, swatch.purple.line);
    note.y = -4;
    c.addChild(note);
  }
  c.addChild(g);
  c.eventMode = 'none';
  return c;
}
/** A thumbs-up hand (rotate it for thumbs-down). */
function thumbIcon(sw: { fill: number; line: number }): Graphics {
  const g = new Graphics()
    .roundRect(-24, -44, 22, 46, 11)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line })
    .roundRect(-28, -8, 56, 48, 14)
    .fill(sw.fill)
    .stroke({ width: 4, color: sw.line });
  // Curled fingers: three creases across the fist.
  for (const y of [4, 16, 28])
    g.moveTo(6, y).lineTo(26, y).stroke({ width: 3, color: sw.line, cap: 'round' });
  return g;
}
function cameraIcon(): Graphics {
  return new Graphics()
    .roundRect(-34, -22, 68, 44, 8)
    .fill(0x5a5a6e)
    .roundRect(-20, -30, 22, 12, 3)
    .fill(0x5a5a6e)
    .circle(2, 0, 15)
    .fill(0x7cc4f2)
    .stroke({ width: 4, color: 0x2b2b3a });
}
class WordCard extends Container {
  readonly plate = new Graphics();
  readonly glow = new Graphics().roundRect(-76, -66, 152, 132, 18).fill({ color: 0xfff3a0, alpha: 0.85 });
  selected = false;
  /** Mystery Friend: the friend's answer once asked; the card greys and wears a thumb. */
  answered: boolean | null = null;
  private thumb: Graphics | null = null;
  constructor(
    readonly chip: Chip,
    tap: () => void,
  ) {
    super();
    this.glow.visible = false;
    this.glow.eventMode = 'none';
    const icon = chipIcon(chip);
    icon.y = -16;
    const word = label(chipPhrase([chip]), 22, 0x34475a);
    word.y = 37;
    this.addChild(this.glow, this.plate, icon, word);
    this.hitArea = new Rectangle(-75, -65, 150, 130);
    onTap(this, tap);
    this.draw();
  }
  draw() {
    const asked = this.answered !== null;
    this.plate
      .clear()
      .roundRect(-70, -60, 140, 120, 16)
      .fill(asked ? 0xe3e6ea : this.selected ? 0xd5efff : 0xffffff)
      .stroke({ width: this.selected ? 6 : 3, color: this.selected ? 0xffffff : 0x7d9db4 });
    if (asked && !this.thumb) {
      const up = this.answered === true;
      this.thumb = thumbIcon(up ? swatch.green : swatch.orange);
      this.thumb.scale.set(0.42);
      if (!up) this.thumb.rotation = Math.PI;
      this.thumb.position.set(48, -38);
      this.thumb.eventMode = 'none';
      this.addChild(this.thumb);
    }
  }
}

class PhotoSafari implements Game {
  readonly plan: SafariPlan;
  scene: Scene | null = null;
  actors: Actor[] = [];
  photos = 0;
  /** Action words in photos that made it into this round's album. */
  readonly photographed = new Set<Action>();
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** The next scene's ask, waiting behind the last photo's lines (U7 R4); `askGen` drops a stale wait and chained lines. */
  unasked = false;
  private askGen = 0;
  /** Stops a photo's chained lines: bumped when an ask is said or another photo's lines start, not by her early answer. */
  private lineGen = 0;

  private readonly backdrop: Backdrop;
  /** The backdrop's places and animals together: what a whole-meadow photo shows. */
  private readonly meadow = new Container();
  private readonly backs = new Container();
  private readonly cast = new Container();
  private readonly fronts = new Container();
  private readonly album = new Container();
  private readonly flash = new Graphics();
  readonly tray = new Container();
  chips: WordCard[] = [];
  chosen: Chip[] = [];
  readonly tellButton = new Container();
  readonly viewfinder = new Graphics();
  private readonly tellPictures = new Container();
  private readonly visitor = new Container();
  private friend: Critter | null = null;
  private readonly wanted = new Graphics()
    .poly([0, -22, 6, -6, 22, 0, 6, 6, 0, 22, -6, 6, -22, 0, -6, -6])
    .fill(0xffce45)
    .stroke({ width: 2, color: 0xb77b10 });
  private tellClock = 0;
  private sparkleAt = 0;
  private view: View;
  private wrongs = 0;
  private readonly textures: Texture[] = [];
  private destroyed = false;
  /** What Changed? and Is it true?: photograph first ('look'), then pick the changed friend ('find') or judge the claim ('judge'). */
  phase: 'look' | 'find' | 'crop' | 'judge' | null = null;
  private readonly framing: FrameRound[];
  framePhoto: FramePhoto | null = null;
  private fullPhoto: FramePhoto | null = null;
  private readonly reveal = { amount: 0 };
  private readonly reduceMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly cameraButton = new Container();
  readonly thumbs: Container[] = [];
  private readonly pinned = new Container();
  private pinnedTexture: Texture | null = null;
  private held: Container | null = null;
  private truths: boolean[] = [];
  /** Level 13: the six friends who walk in, one per photo. */
  private bigCast: Sighting[] = [];
  /** Mystery Friend (14–15): the questions asked and the friends still standing. */
  mystery: MysteryPlay | null = null;
  private readonly secret = new Container();
  /** The pause sheet's "show a hint": glows the best questions (Mystery Friend only). */
  askForHint?: () => void;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.framing = this.plan.mode === 'frame' ? frameRounds(ctx.rng) : [];
    this.backdrop = new Backdrop(MEADOW_SKY, ctx.view);
    if (this.plan.big) {
      this.bigCast = bigFriends(ctx.rng, this.plan.photos);
      // The whole meadow is the camera button: any touch photographs the one big friend.
      onTap(
        this.cast,
        () => {
          if (this.finished) return;
          const friend = this.actors[0];
          if (this.busy || !friend) {
            // Between photos a touch still answers: the friend on its way gives a little hop.
            friend?.critter.hop();
            return;
          }
          void this.snap(friend);
        },
        { cooldown: 300 },
      );
    }
    if (this.isMystery) {
      // "Is it you?": the nearest standing friend; seated friends are out of the game.
      onTap(
        this.cast,
        (e) => {
          if (!this.mystery) return;
          const standing = this.mystery.remaining;
          const i = nearestSighting(
            standing.map((r) => this.actors[r]),
            this.cast.toLocal(e.global),
          );
          if (i >= 0) void this.guessFriend(standing[i]);
        },
        { cooldown: 500 },
      );
      this.askForHint = () => {
        if (this.busy || this.finished || !this.mystery || this.mystery.remaining.length < 2) return;
        // Help already showing: say it again, but it is the same hint.
        if (this.chips.some((c) => c.glow.visible)) return void this.ctx.say('safari.glow');
        this.hints++;
        this.glowBest();
        void this.ctx.say('safari.glow');
      };
    } else if (this.sharedPlaces && !this.isTell) {
      onTap(
        this.cast,
        (e) => {
          const point = this.cast.toLocal(e.global);
          const i = nearestSighting(this.actors, point);
          if (i >= 0) void this.snap(this.actors[i]);
        },
        { cooldown: 500 },
      );
    }
    this.flash.alpha = 0;
    // Scenery in front of the animals (the bush, the pond's edge, the flash) must not catch taps.
    for (const layer of [this.backs, this.fronts, this.album, this.flash]) layer.eventMode = 'none';
    this.meadow.addChild(this.backs, this.cast, this.fronts);
    ctx.stage.addChild(
      this.backdrop,
      this.meadow,
      this.pinned,
      this.album,
      this.flash,
      this.visitor,
      this.viewfinder,
      this.tray,
    );
    this.pinned.eventMode = 'none';
    if (this.plan.mode === 'changed') {
      const plate = new Graphics()
        .roundRect(-75, -58, 150, 116, 22)
        .fill(0xe6f5ff)
        .stroke({ width: 5, color: 0x527da0 });
      const cam = cameraIcon();
      cam.scale.set(1.3);
      this.cameraButton.addChild(plate, cam);
      this.cameraButton.hitArea = new Rectangle(-75, -58, 150, 116);
      this.cameraButton.visible = false;
      onTap(this.cameraButton, () => void this.photographMeadow());
      this.tray.addChild(this.cameraButton);
    }
    if (this.plan.mode === 'true') this.truths = claimTruths(ctx.rng);
    if (this.plan.mode === 'true' || this.plan.mode === 'frame') {
      for (const up of [true, false]) {
        const b = new Container();
        const glow = new Graphics().roundRect(-80, -66, 160, 132, 22).fill({ color: 0xfff3a0, alpha: 0.85 });
        glow.visible = false;
        glow.eventMode = 'none';
        const plate = new Graphics()
          .roundRect(-72, -58, 144, 116, 20)
          .fill(0xffffff)
          .stroke({ width: 5, color: up ? swatch.green.line : swatch.orange.line });
        const hand = thumbIcon(up ? swatch.green : swatch.orange);
        if (!up) hand.rotation = Math.PI;
        b.addChild(glow, plate, hand);
        b.hitArea = new Rectangle(-75, -60, 150, 120);
        b.visible = false;
        onTap(b, () => void this.judge(up));
        this.thumbs.push(b);
        this.tray.addChild(b);
      }
    }
    for (const layer of [this.visitor, this.viewfinder, this.wanted]) layer.eventMode = 'none';
    if (this.isTell) {
      for (const x of [-110, 110])
        for (const y of [-125, 125]) {
          this.viewfinder
            .moveTo(x, y - Math.sign(y) * 30)
            .lineTo(x, y)
            .lineTo(x - Math.sign(x) * 30, y)
            .stroke({ width: 6, color: 0xffffff });
        }
      const bubble = new Graphics()
        .roundRect(-85, -65, 170, 130, 26)
        .fill(0xe6f5ff)
        .stroke({ width: 5, color: 0x527da0 });
      const cam = cameraIcon();
      cam.position.set(-40, -22);
      cam.scale.set(0.7);
      const text = label('Tell', 27, 0x34475a);
      text.position.set(22, -22);
      this.tellPictures.y = 27;
      this.tellButton.addChild(bubble, cam, text, this.tellPictures);
      this.tellButton.hitArea = new Rectangle(-85, -65, 170, 130);
      onTap(this.tellButton, () => void this.tell());
      this.tray.addChild(this.tellButton);
    }
  }

  private get sharedPlaces(): boolean {
    return this.plan.mode === 'both' || this.plan.mode === 'clues' || this.isTell || this.isMystery;
  }

  private get isMystery() {
    return this.plan.mode === 'mystery';
  }

  /** Mystery Friend on a phone upright or any narrow view: the tray takes two rows and the meadow lifts. */
  private get twoRows() {
    return this.isMystery && mysteryTwoRows(this.view, !!this.plan.best);
  }

  private get isTell() {
    return this.plan.mode === 'tell';
  }

  get frameRound(): FrameRound | undefined {
    return this.framing[this.photos];
  }

  get target(): Actor | undefined {
    return this.scene && this.scene.target >= 0 ? this.actors[this.scene.target] : undefined;
  }

  start() {
    void this.nextScene();
  }

  /** The ghost finger on the how-to card: photograph the animal that was asked for, or each animal in turn. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked) return null;
    if (this.phase === 'crop' && this.framePhoto)
      return { tap: { on: this.framePhoto }, receiver: this.framePhoto };
    if (this.phase === 'judge' && this.frameRound) {
      const on = this.thumbs[this.frameRound.truth ? 0 : 1];
      return { tap: { on }, receiver: on };
    }
    if (!this.scene) return null;
    if (this.mystery) {
      const move = botMove(this.mystery);
      if ('chip' in move) {
        const on = this.chips.find((c) => sameChip(c.chip, move.chip));
        return on ? { tap: { on }, receiver: on } : null;
      }
      const friend = this.actors[move.friend];
      return friend && !friend.destroyed ? { tap: { on: friend, y: -60 }, receiver: this.cast } : null;
    }
    if (this.isTell) {
      const missing = fewestChips(this.scene).find((c) => !this.chosen.some((k) => sameChip(k, c)));
      const on = missing ? this.chips.find((c) => sameChip(c.chip, missing)) : this.tellButton;
      return on ? { tap: { on }, receiver: on } : null;
    }
    if (this.phase === 'look') return { tap: { on: this.cameraButton }, receiver: this.cameraButton };
    if (this.phase === 'judge') {
      const on = this.thumbs[this.scene.truthy ? 0 : 1];
      return { tap: { on }, receiver: on };
    }
    const animal = this.actors[animalToTap(this.scene, this.photos)];
    // Level 13: the ghost finger touches the grass beside the big friend, since anywhere takes the photo.
    if (this.plan.big)
      return animal && !animal.destroyed
        ? { tap: { on: this.cast, x: this.view.w * 0.2, y: this.ground() + 40 }, receiver: this.cast }
        : null;
    return animal && !animal.destroyed
      ? { tap: { on: animal, y: -60 }, receiver: this.sharedPlaces ? this.cast : animal }
      : null;
  }

  private ground() {
    return groundLine(
      this.view,
      this.isMystery ? 'mystery' : this.isTell ? 'tell' : 'plain',
      !!this.plan.best,
    );
  }

  private spotPos(spot: Spot) {
    return spotPosition(spot, this.scene?.sightings ?? [], this.view.w, this.view.h, this.ground());
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.flash.clear().rect(0, 0, v.w, v.h).fill(0xffffff);
    this.drawSpots();
    this.layoutActors();
    if (this.plan.big || (this.sharedPlaces && !this.isTell))
      this.cast.hitArea = new Rectangle(0, 0, v.w, v.h);
    this.album.position.set(180, 24);
    this.cameraButton.position.set(v.w / 2, v.h - 72);
    this.thumbs.forEach((b, i) => b.position.set(v.w / 2 + (i ? 95 : -95), v.h - 72));
    this.pinned.position.set(v.w / 2, 200);
    if (this.held && this.phase === 'judge') this.held.position.copyFrom(this.heldAt());
    this.layoutFrame();
    if (this.isMystery) {
      this.layoutMysteryChips();
      this.visitor.position.set(v.w - 110, 250);
    }
    if (this.isTell) {
      this.layoutChips();
      this.visitor.position.set(v.w - 110, 250);
      if (!this.busy) this.viewfinder.position.set(v.w / 2, this.ground() - 100);
    }
  }

  private layoutActors() {
    // Level 13's one big friend stands in the middle of the meadow (unless it is still walking in).
    if (this.plan.big) {
      for (const a of this.actors) if (!this.busy) a.position.set(this.view.w / 2, this.ground());
      return;
    }
    const positions = sightingPositions(
      this.actors.map((a) => a.sighting),
      this.view.w,
      this.view.h,
      this.ground(),
    );
    this.actors.forEach((a, i) => a.position.copyFrom(positions[i]));
    // Mystery Friend: friends who don't fit have stepped outward from their place and sat down.
    if (this.mystery)
      this.actors.forEach((a, i) => {
        if (!this.mystery!.remaining.includes(i)) a.position.copyFrom(this.seatAt(i, positions));
      });
  }

  /** A few steps outward from its place, away from the friend beside it. */
  private seatAt(i: number, positions: { x: number; y: number }[] = this.actors.map((a) => a.position)) {
    const s = this.actors[i].sighting;
    const at = this.spotPos(s.spot);
    const p = positions[i];
    return { x: p.x + (p.x < at.x ? -24 : 24), y: p.y + 14 };
  }

  /** The four places: a tree to stand under, a bush to hide behind, a rock, and a pond. */
  private drawSpots() {
    this.backs.removeChildren().forEach((c) => c.destroy());
    this.fronts.removeChildren().forEach((c) => c.destroy());
    const y = this.ground();
    const at = (s: Spot) => this.spotPos(s).x;
    // The big meadow is open grass: no places, nothing to stand in front of the big friend.
    const show = (s: Spot) =>
      this.plan.mode !== 'frame' &&
      !this.plan.big &&
      (!this.sharedPlaces || this.scene?.sightings.some((a) => a.spot === s));
    const back = new Graphics();
    // Tree: trunk and canopy, high enough to stand under.
    if (show('tree')) {
      back
        .roundRect(at('tree') - 70, y - 250, 36, 250, 10)
        .fill(wood.fill)
        .stroke({ width: 5, color: wood.line });
      puffs(
        back,
        [
          [at('tree') - 90, y - 270, 70],
          [at('tree') - 20, y - 300, 80],
          [at('tree') + 60, y - 265, 66],
        ],
        swatch.green.fill,
        swatch.green.line,
        6,
      );
    }
    // Level 15's three shared places sit closer together, so each is narrower.
    const three = this.sharedPlaces && new Set(this.scene?.sightings.map((a) => a.spot)).size === 3;
    const extent = three ? 105 : this.sharedPlaces ? 155 : 90;
    const pondExtent = three ? 110 : this.sharedPlaces ? 165 : 110;
    // Rock.
    if (show('rock'))
      back
        .moveTo(at('rock') - extent, y + 4)
        .bezierCurveTo(at('rock') - extent, y - 90, at('rock') + extent, y - 90, at('rock') + extent, y + 4)
        .closePath()
        .fill(0xb9b2a6)
        .stroke({ width: 5, color: 0x8c857a });
    // Pond, back half.
    if (show('pond'))
      back
        .ellipse(at('pond'), y + 20, pondExtent, 34)
        .fill(0x7cc4f2)
        .stroke({ width: 5, color: 0x5aa9e0 });
    this.backs.addChild(back);
    const front = new Graphics();
    // Low enough that a face still peeks over the top.
    if (show('bush'))
      puffs(
        front,
        [
          [at('bush') - 62, y + 2, 38],
          [at('bush'), y - 12, 43],
          [at('bush') + 62, y + 2, 38],
        ],
        0x7cc463,
        0x4a9a35,
        6,
      );
    // The pond's near edge covers a swimmer's legs.
    if (show('pond'))
      front
        .moveTo(at('pond') - pondExtent, y + 20)
        .bezierCurveTo(
          at('pond') - pondExtent,
          y + 70,
          at('pond') + pondExtent,
          y + 70,
          at('pond') + pondExtent,
          y + 20,
        )
        .closePath()
        .fill(0x7cc4f2)
        .stroke({ width: 5, color: 0x5aa9e0 });
    this.fronts.addChild(front);
  }

  update(dt: number) {
    for (const a of this.actors) a.update(dt);
    if (this.framePhoto && this.phase === 'crop' && this.busy) this.layoutFrame();
    if (this.isMystery) {
      this.tellClock += dt;
      this.friend?.update(dt);
      for (const c of this.chips) c.glow.alpha = 0.6 + 0.4 * Math.sin(this.tellClock * 5);
      // Only the last friend standing sparkles: the secret never shows before the questions find it.
      const last = this.mystery?.remaining.length === 1 ? this.actors[this.mystery.remaining[0]] : null;
      if (last && !this.finished && this.tellClock > this.sparkleAt) {
        this.sparkleAt = this.tellClock + 1;
        this.ctx.particles.burst(last.x, last.y - 130, {
          colors: [0xffce45],
          count: 3,
          kind: 'star',
          speed: [10, 30],
          gravity: 0,
          life: [0.4, 0.8],
          size: [0.15, 0.25],
        });
      }
    }
    if (this.isTell) {
      this.tellClock += dt;
      this.friend?.update(dt);
      this.wanted.rotation = 0.2 * Math.sin(this.tellClock);
      this.wanted.scale.set(1 + 0.12 * Math.sin(this.tellClock * 3));
      for (const c of this.chips) c.glow.alpha = 0.6 + 0.4 * Math.sin(this.tellClock * 5);
      if (this.target && !this.finished && this.tellClock > this.sparkleAt) {
        this.sparkleAt = this.tellClock + 2;
        this.ctx.particles.burst(this.target.x, this.target.y - 200, {
          colors: [0xffce45],
          count: 2,
          kind: 'star',
          speed: [10, 30],
          gravity: 0,
          life: [0.4, 0.8],
          size: [0.15, 0.25],
        });
      }
    }
  }

  destroy() {
    this.destroyed = true;
    this.busy = true;
    this.wanted.destroy();
    this.clearPinned();
    this.framePhoto?.destroy({ children: true });
    this.fullPhoto?.destroy({ children: true });
    // Release the sprites before their game-owned generated textures and GPU sources.
    this.album.removeChildren().forEach((card) => card.destroy({ children: true }));
    for (const texture of this.textures) texture.destroy(true);
    this.textures.length = 0;
  }

  /**
   * The next scene. With `said` (the last photo's lines, still playing), the animals come in and input opens at once, the
   * scene's ask waiting for the lines, her first snap or the guide (U7 R4).
   */
  private async nextScene(said?: Promise<unknown>) {
    if (this.destroyed) return;
    this.busy = true;
    this.unasked = false;
    // The last photo's lines (`said`) carry the wait; a scene without them drops any stale one.
    if (!said) this.askGen++;
    this.wrongs = 0;
    this.wanted.removeFromParent();
    for (const a of this.actors) a.destroy({ children: true });
    this.actors = [];
    this.mystery = null;
    this.phase = null;
    this.clearPinned();
    if (this.photos >= this.plan.photos) return void this.finale();
    if (this.frameRound) {
      this.showFrame(this.frameRound);
      return this.queueAsk(said);
    }
    this.scene = this.plan.big
      ? { sightings: [this.bigCast[this.photos]], target: -1 }
      : makeScene(this.plan, this.ctx.rng, this.photos, this.truths[this.photos] ?? true);
    // What changed? starts from the meadow as photographed; the change happens after the photo.
    const shown = this.scene.before ?? this.scene.sightings;
    this.actors = shown.map((s) => {
      const a = new Actor(s);
      a.position.copyFrom(this.spotPos(s.spot));
      if (this.isTell)
        onTap(a, () => {
          if (!this.busy && !this.finished) {
            a.critter.hop();
            if (!this.askNow()) void this.ctx.say('safari.tell-tap');
          }
        });
      else if (this.sharedPlaces || this.plan.big) a.eventMode = 'none';
      else onTap(a, () => void this.snap(a), { cooldown: 500 });
      this.cast.addChild(a);
      if (this.plan.big) return a;
      a.scale.set(0);
      void this.ctx.tw.to(a.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      return a;
    });
    if (this.isTell) this.prepareTell();
    if (this.isMystery) this.prepareMystery();
    if (this.sharedPlaces) this.resize(this.view);
    if (this.plan.big) await this.walkIn(this.actors[0]);
    else await this.ctx.tw.wait(0.4);
    if (this.destroyed) return;
    this.busy = false;
    // A turn of the phone during the walk-in: the big friend settles where the new view's middle is.
    if (this.plan.big) this.layoutActors();
    if (this.plan.mode === 'changed') {
      this.phase = 'look';
      this.cameraButton.visible = true;
    } else if (this.plan.mode === 'true') this.phase = 'find';
    // Level 1 asks only once, before the first photo: nothing waits.
    return this.queueAsk(this.plan.mode === 'snap' && this.photos > 0 ? undefined : said);
  }

  private queueAsk(said?: Promise<unknown>) {
    if (!said) return this.ask();
    this.unasked = true;
    const gen = this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  /** Says the waiting ask, if there is one. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    this.lineGen++;
    void this.ask();
    return true;
  }

  /** Her answer came before the ask: it is not said (the last photo's chained lines play on). */
  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }

  /** The guide was tapped while the next ask waits: say it, not the ask before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** The scene's spoken ask. */
  private async ask() {
    if (this.finished) return;
    if (this.frameRound) return this.ctx.instruct('frame.claim', { claim: frameClaim(this.frameRound) });
    if (!this.scene) return;
    const t = this.target;
    if (this.plan.mode === 'changed') {
      await this.ctx.instruct('safari.meadow');
    } else if (this.plan.mode === 'true') {
      await this.ctx.instruct('safari.claim', {
        claim: request('true', this.scene),
        animal: this.target!.sighting.animal,
      });
    } else if (this.plan.mode === 'act') {
      await this.ctx.instruct('safari.who-doing', { what: request('act', this.scene) });
    } else if (this.isMystery) {
      await this.ctx.instruct(this.plan.best ? 'safari.best' : 'safari.mystery');
    } else if (this.isTell) {
      await this.ctx.instruct('safari.tell');
    } else if (this.plan.mode === 'snap') {
      if (this.photos === 0) await this.ctx.instruct(this.plan.big ? 'safari.big' : 'safari.snap');
    } else if (t) {
      await this.ctx.instruct(this.plan.mode === 'clues' ? 'safari.clues' : 'safari.ask', {
        what: request(this.plan.mode, this.scene!),
      });
    }
  }

  /** Level 13: the next big friend walks in from alternate sides with little steps, because she touched. */
  private async walkIn(a: Actor) {
    const side = this.photos % 2 ? 1 : -1;
    const to = this.view.w / 2;
    a.scale.set(BIG_SCALE);
    a.position.set(to + side * (this.view.w / 2 + 220), this.ground());
    sfx.whoosh();
    const steps = 3;
    for (let i = 1; i <= steps && !this.destroyed && !a.destroyed; i++) {
      a.critter.hop();
      await this.ctx.tw.to(
        a,
        { x: to + side * (this.view.w / 2 + 220) * (1 - i / steps) },
        { duration: 0.2, ease: i === steps ? ease.outBack : ease.inOutSine },
      );
    }
  }

  private prepareTell() {
    this.chosen = [];
    this.chips.forEach((c) => c.destroy({ children: true }));
    this.chips = chipsFor(this.scene!, this.ctx.rng).map((chip) => {
      const card = new WordCard(chip, () => {
        if (this.busy || this.finished) return;
        this.chosen = toggleChip(this.chosen, chip);
        card.scale.set(0.94);
        void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.15 });
        // Her first chip before the ask was heard: it is chosen, and the ask is said in place of its words.
        if (!this.askNow()) void this.ctx.say('safari.chip', { what: chipPhrase([chip]) });
        this.layoutChips();
      });
      this.tray.addChild(card);
      return card;
    });
    this.target!.addChild(this.wanted);
    this.wanted.position.set(0, -200);
    this.visitor.removeChildren().forEach((c) => c.destroy({ children: true }));
    const animals = this.scene!.sightings.map((s) => s.animal);
    this.friend = new Critter(CRITTERS[this.ctx.rng.pick(ANIMALS.filter((a) => !animals.includes(a)))]);
    this.friend.scale.set(0.45);
    const thought = new Graphics()
      .roundRect(-190, -168, 150, 105, 24)
      .fill(0xffffff)
      .circle(-46, -51, 10)
      .fill(0xffffff)
      .circle(-27, -33, 6)
      .fill(0xffffff);
    const camera = cameraIcon();
    camera.position.set(-115, -115);
    this.visitor.addChild(this.friend, thought, camera);
    this.viewfinder.position.set(this.view.w / 2, this.ground() - 100);
    this.layoutChips();
  }

  private layoutChips() {
    const at = tellLayout(this.view, this.chips.length);
    this.chips.forEach((c, i) => {
      c.selected = this.chosen.some((k) => sameChip(k, c.chip));
      c.position.set(at.chips[i].x, at.chips[i].y - (c.selected ? 16 : 0));
      c.draw();
    });
    this.tellButton.position.set(at.button.x, at.button.y);
    this.tellPictures.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.chosen.forEach((chip, i) => {
      const icon = chipIcon(chip);
      icon.scale.set(0.5);
      icon.x = (i - (this.chosen.length - 1) / 2) * 52;
      this.tellPictures.addChild(icon);
    });
  }

  /** Mystery Friend: a fresh secret, a visiting friend with a face-down photo, and the question tray. */
  private prepareMystery() {
    const scene = this.scene!;
    this.mystery = startMystery(scene);
    this.chips.forEach((c) => c.destroy({ children: true }));
    this.chips = this.mystery.chips.map((chip) => {
      const card = new WordCard(chip, () => void this.question(card));
      this.tray.addChild(card);
      return card;
    });
    // The secret photo is reused from mystery to mystery: take it out before the old visitor goes.
    this.secret.removeFromParent();
    this.visitor.removeChildren().forEach((c) => c.destroy({ children: true }));
    const animals = scene.sightings.map((s) => s.animal);
    const others = ANIMALS.filter((a) => !animals.includes(a));
    this.friend = new Critter(CRITTERS[this.ctx.rng.pick(others.length ? others : ANIMALS)]);
    this.friend.scale.set(0.45);
    const thought = new Graphics()
      .roundRect(-190, -178, 150, 125, 24)
      .fill(0xffffff)
      .circle(-46, -51, 10)
      .fill(0xffffff)
      .circle(-27, -33, 6)
      .fill(0xffffff);
    // The secret photo, face down: a polaroid back with a question mark.
    this.secret.removeChildren().forEach((c) => c.destroy({ children: true }));
    const back = new Graphics()
      .roundRect(-38, -46, 76, 92, 6)
      .fill(0xf3efe6)
      .stroke({ width: 3, color: 0xb9b2a6 });
    const mark = label('?', 52, 0x527da0);
    this.secret.addChild(back, mark);
    this.secret.scale.set(1);
    this.secret.position.set(-115, -115);
    this.visitor.addChild(this.friend, thought, this.secret);
    this.layoutMysteryChips();
  }

  /** One row in a wide view; doing words over places in a narrow one, so no card shrinks. */
  private layoutMysteryChips() {
    // Doing words first, then places, as `rows` always listed them.
    const ordered = this.twoRows
      ? [
          ...this.chips.filter((c) => c.chip.kind === 'action'),
          ...this.chips.filter((c) => c.chip.kind === 'spot'),
        ]
      : this.chips;
    const actions = ordered.filter((c) => c.chip.kind === 'action').length;
    const at = mysteryLayout(this.view, !!this.plan.best, actions, ordered.length - actions);
    ordered.forEach((c, i) => {
      c.position.set(at.chips[i].x, at.chips[i].y);
      c.draw();
    });
  }

  private glowBest() {
    const m = this.mystery;
    if (!m) return;
    const best = bestQuestions(
      m.chips,
      m.remaining,
      m.scene,
      m.asked.map((x) => x.chip),
    );
    for (const c of this.chips) c.glow.visible = best.some((b) => sameChip(b, c.chip));
  }

  /** The friend's answers, the misses and hints a question or guess added. */
  private tally(before: { misses: number; hints: number }) {
    this.misses += this.mystery!.misses - before.misses;
    this.hints += this.mystery!.hints - before.hints;
  }

  /** She taps a picture question; the friend answers, and the friends who don't fit step away. */
  private async question(card: WordCard) {
    const play = this.mystery;
    if (this.busy || this.finished || !play || play.remaining.length < 2) return;
    this.dropAsk();
    card.scale.set(0.94);
    void this.ctx.tw.to(card.scale, { x: 1, y: 1 }, { duration: 0.15 });
    const before = { misses: play.misses, hints: play.hints };
    const outcome = askQuestion(play, card.chip, this.plan.best);
    this.tally(before);
    const what = chipPhrase([card.chip]);
    if (outcome.kind === 'repeat') {
      void this.ctx.say('safari.repeat', {
        answer: outcome.yes ? `yes, it is ${what}` : `no, it isn't ${what}`,
      });
      return;
    }
    if (outcome.kind !== 'narrowed' && outcome.kind !== 'unhelpful') return;
    this.busy = true;
    card.answered = outcome.yes;
    card.glow.visible = false;
    card.draw();
    this.friend?.hop();
    await this.ctx.say(outcome.yes ? 'safari.ask-yes' : 'safari.ask-no', { what });
    if (this.destroyed || this.mystery !== play) return;
    if (outcome.kind === 'unhelpful') {
      sfx.boing();
      await this.ctx.say(outcome.all ? 'safari.unhelpful-all' : 'safari.unhelpful-none', { what });
      if (this.destroyed || this.mystery !== play) return;
      await this.ctx.say('safari.unhelpful-try');
      if (this.destroyed || this.mystery !== play) return;
      if (outcome.glow) {
        this.glowBest();
        await this.ctx.say('safari.glow');
      }
    } else {
      for (const c of this.chips) c.glow.visible = false;
      await Promise.all(outcome.gone.map((i) => this.sitDown(i)));
      if (this.destroyed || this.mystery !== play) return;
      if (outcome.better)
        await this.ctx.say('safari.better', {
          n: String(outcome.better.n),
          m: String(outcome.better.m),
          kind: outcome.better.kind === 'action' ? 'doing word' : 'place word',
        });
      if (this.destroyed || this.mystery !== play) return;
      // One friend left: the ask is now the photo, so the guide and caption stop asking for a picture question.
      if (play.remaining.length === 1) await this.ctx.instruct('safari.last');
    }
    if (!this.destroyed) this.busy = false;
  }

  /** "Is it you?": she taps a standing friend. */
  private async guessFriend(i: number) {
    const play = this.mystery;
    if (this.busy || this.finished || !play) return;
    this.dropAsk();
    const a = this.actors[i];
    const before = { misses: play.misses, hints: play.hints };
    const outcome = guess(play, i);
    this.tally(before);
    if (outcome.kind === 'found' || outcome.kind === 'snap') return void this.takeSecret(a);
    if (outcome.kind !== 'wrong-guess' && outcome.kind !== 'not-it') return;
    this.busy = true;
    a.critter.hop();
    if (outcome.kind === 'wrong-guess') sfx.boing();
    await this.sitDown(i);
    if (this.destroyed || this.mystery !== play) return;
    await this.ctx.say(outcome.kind === 'wrong-guess' ? 'safari.not-me' : 'safari.not-me-two');
    if (this.destroyed || this.mystery !== play) return;
    // A guess sends a friend away, so a glow showing (or earned now) is worked out again for those left.
    if ((outcome.kind === 'wrong-guess' && outcome.glow) || this.chips.some((c) => c.glow.visible))
      this.glowBest();
    if (play.remaining.length === 1) await this.ctx.instruct('safari.last');
    if (!this.destroyed) this.busy = false;
  }

  /** A friend who doesn't fit walks a few steps outward and sits, still in sight. */
  private async sitDown(i: number) {
    const a = this.actors[i];
    if (!a || a.destroyed) return;
    a.glow.visible = false;
    const to = this.seatAt(i);
    a.critter.hop();
    await Promise.all([
      this.ctx.tw.to(a, { x: to.x, y: to.y, alpha: 0.5 }, { duration: 0.45, ease: ease.inOutSine }),
      this.ctx.tw.to(a.scale, { x: 0.9, y: 0.82 }, { duration: 0.45 }),
    ]);
  }

  /** Found: the face-down photo flips to show the friend, and her photo goes in the album. */
  private async takeSecret(a: Actor) {
    const play = this.mystery;
    if (!play) return;
    this.busy = true;
    const scene = this.scene!;
    await this.ctx.tw.to(this.secret.scale, { x: 0 }, { duration: 0.15 });
    if (this.destroyed || this.mystery !== play) return;
    const tex = this.ctx.renderer.generateTexture({ target: a.critter, resolution: 1 });
    this.textures.push(tex);
    const pic = new Sprite(tex);
    pic.anchor.set(0.5);
    pic.scale.set(Math.min(64 / pic.width, 64 / pic.height));
    pic.y = -6;
    this.secret.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.secret.addChild(
      new Graphics()
        .roundRect(-38, -46, 76, 92, 6)
        .fill(0xffffff)
        .stroke({ width: 3, color: 0xd6dde4 })
        .rect(-32, -40, 64, 64)
        .fill(0xbfe6fb),
      pic,
    );
    await this.ctx.tw.to(this.secret.scale, { x: 1 }, { duration: 0.15 });
    if (this.destroyed || this.mystery !== play) return;
    await this.ctx.say('safari.found', { animal: scene.sightings[scene.target].animal });
    if (this.destroyed || this.mystery !== play) return;
    this.busy = false;
    await this.snap(a);
  }

  private async aimAt(x: number, y: number) {
    await this.ctx.tw.to(this.viewfinder, { x, y }, { duration: 0.25, ease: ease.inOutSine });
  }

  private async tell() {
    if (this.busy || this.finished || !this.scene) return;
    if (this.askNow()) return;
    this.tellButton.scale.set(1.08);
    void this.ctx.tw.to(this.tellButton.scale, { x: 1, y: 1 }, { duration: 0.18 });
    const judged = judgeTell(this.chosen, this.scene);
    if (judged.result === 'empty') {
      void this.ctx.say('safari.tell-empty');
      return;
    }
    this.busy = true;
    const found = judged.fits.map((i) => this.actors[i]);
    if (found.length === 1) await this.aimAt(found[0].x, found[0].y - 100);
    if (judged.result === 'right') {
      this.busy = false;
      await this.snap(this.target!);
      return;
    }
    this.misses++;
    this.wrongs++;
    const what = chipPhrase(this.chosen);
    if (found.length === 2) {
      sfx.bell(2, 0.12);
      await this.ctx.tw.wait(0.16);
      sfx.bell(3, 0.12);
      for (let n = 0; n < 2; n++) for (const a of found) await this.aimAt(a.x, a.y - 100);
      await this.aimAt((found[0].x + found[1].x) / 2, (found[0].y + found[1].y) / 2 - 100);
      await this.ctx.say('safari.which', { what });
    } else if (!found.length) {
      sfx.boing();
      await this.aimAt(this.view.w * 0.3, this.ground() - 100);
      await this.aimAt(this.view.w * 0.76, this.ground() - 100);
      await this.aimAt(this.view.w / 2, this.ground() - 100);
      await this.ctx.say('safari.nobody', { what });
    } else {
      sfx.boing();
      sfx.tick();
      this.flash.alpha = 0.75;
      void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 0.35 });
      await this.ctx.say('safari.thatis', { desc: describe('both', found[0].sighting) });
    }
    if (this.wrongs >= 2) {
      const hint = tellHint(this.chosen, this.scene);
      this.chosen = hint.chosen;
      for (const c of this.chips) if (hint.glow.some((k) => sameChip(k, c.chip))) c.glow.visible = true;
      this.hints++;
      this.wrongs = 0;
      this.layoutChips();
    }
    this.busy = false;
  }

  private async snap(a: Actor) {
    if (this.busy || this.finished) return;
    // Any animal tapped before the meadow photo takes that photo; it is never a miss.
    if (this.phase === 'look') return void this.photographMeadow();
    // While she judges a claim the photo is already taken; animal taps do nothing.
    if (this.phase === 'judge') return;
    const t = this.target;
    const right = this.plan.mode === 'snap' || a === t;
    // A snap before she has heard the ask: the right animal goes ahead; any other says the ask, not a miss.
    if (this.unasked) {
      if (!right) return void this.askNow();
      this.dropAsk();
    }
    // Click! Every tap takes a picture; only the asked-for one goes in the album.
    sfx.tick();
    sfx.whoosh();
    this.flash.alpha = 0.75;
    void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 0.35 });
    if (!right) {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      if (this.plan.mode === 'changed')
        void this.ctx.say('safari.same', { what: stillLine(this.scene!, this.actors.indexOf(a)) });
      else
        void this.ctx.say('safari.thatis', {
          desc: describe(this.plan.mode === 'clues' ? 'both' : this.plan.mode, a.sighting),
        });
      if (this.wrongs >= 2 && t && !t.glow.visible) {
        t.glow.visible = true;
        this.hints++;
        this.wrongs = 0;
      }
      return;
    }
    this.busy = true;
    a.glow.visible = false;
    this.photographed.add(a.sighting.action);
    if (this.plan.mode === 'true') return void this.holdUp(a);
    const last = this.photos + 1 >= this.plan.photos;
    if (!last) {
      // The photo's lines start with the polaroid and the next scene follows it, its ask waiting for them (U7 R4).
      const gen = ++this.lineGen;
      const more = () => gen === this.lineGen && !this.destroyed;
      // This scene's change and friend, read now: the next scene replaces them while the click plays.
      const what = this.plan.mode === 'changed' ? changeLine(this.scene!) : null;
      // The friend who asked hops now, before the next scene's friend takes its place.
      if (this.isTell || this.isMystery) this.friend?.hop();
      const said = this.ctx.say('safari.click').then(() => {
        if (!more()) return;
        if (what) return this.ctx.say('safari.was', { what });
        if (this.isTell) return this.ctx.say('safari.thanks');
      });
      await this.polaroid(a);
      this.photos++;
      return void this.nextScene(said);
    }
    // The last photo's lines are heard out.
    await this.polaroid(a);
    this.photos++;
    await this.ctx.say('safari.click');
    if (this.plan.mode === 'changed') await this.ctx.say('safari.was', { what: changeLine(this.scene!) });
    if (this.isTell) {
      this.friend?.hop();
      await this.ctx.say('safari.thanks');
    } else if (this.plan.mode !== 'snap') await this.ctx.say('praise');
    await this.nextScene();
  }

  /** A photo of the animal flies up into the album strip. */
  private async polaroid(a: Actor) {
    await this.toAlbum(this.photoCard(a));
  }

  private photoCard(a: Actor): Container {
    const tex = this.ctx.renderer.generateTexture({ target: a, resolution: 1 });
    this.textures.push(tex);
    const card = new Container();
    const frame = new Graphics()
      .roundRect(-80, -90, 160, 190, 8)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xd6dde4 });
    const bg = new Graphics().rect(-66, -76, 132, 132).fill(0xbfe6fb);
    const pic = new Sprite(tex);
    pic.anchor.set(0.5);
    const fit = Math.min(120 / pic.width, 120 / pic.height);
    pic.scale.set(fit);
    pic.y = -10;
    card.addChild(frame, bg, pic);
    const start = this.album.toLocal(a.getGlobalPosition());
    card.position.set(start.x, start.y - 60);
    this.album.addChild(card);
    return card;
  }

  private async toAlbum(card: Container) {
    const slot = this.photos;
    await Promise.all([
      this.ctx.tw.to(
        card,
        { x: slot * 74, y: 46, rotation: (slot % 2 ? 1 : -1) * 0.08 },
        { duration: 0.6, ease: ease.inOutSine },
      ),
      this.ctx.tw.to(card.scale, { x: 0.38, y: 0.38 }, { duration: 0.6, ease: ease.inOutSine }),
    ]);
  }

  /** What changed?: the whole meadow is photographed and pinned up, then one friend changes behind a puff. */
  private async photographMeadow() {
    if (this.busy || this.finished || this.phase !== 'look' || !this.scene) return;
    // The meadow photo before its ask was heard: taking it is the answer.
    this.dropAsk();
    this.busy = true;
    this.cameraButton.visible = false;
    sfx.tick();
    sfx.whoosh();
    const v = this.view;
    const top = this.ground() - 330;
    this.pinnedTexture = this.ctx.renderer.generateTexture({
      target: this.meadow,
      frame: new Rectangle(0, top, v.w, 420),
      resolution: 0.5,
      clearColor: '#d7f0ff',
    });
    const pic = new Sprite(this.pinnedTexture);
    pic.anchor.set(0.5);
    const fit = Math.min(340 / pic.width, 150 / pic.height);
    pic.scale.set(fit);
    const frame = new Graphics()
      .roundRect(-pic.width / 2 - 12, -pic.height / 2 - 12, pic.width + 24, pic.height + 24, 10)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xd6dde4 });
    this.pinned.addChild(frame, pic);
    this.pinned.alpha = 0;
    this.flash.alpha = 0.85;
    void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 0.4 });
    await this.ctx.tw.to(this.pinned, { alpha: 1 }, { duration: 0.3 });
    await this.ctx.say('safari.click');
    if (this.destroyed) return;
    // Everyone hides in a puff; when it clears, one friend has changed one thing.
    const clouds = this.actors.map((a) => {
      const g = puffs(
        new Graphics(),
        [
          [-45, -50, 48],
          [10, -80, 58],
          [52, -45, 46],
        ],
        0xffffff,
        0xd6dde4,
        4,
      );
      g.position.copyFrom(a.position);
      g.scale.set(0);
      g.eventMode = 'none';
      this.meadow.addChild(g);
      return g;
    });
    sfx.whoosh();
    await Promise.all(
      clouds.map((g) => this.ctx.tw.to(g.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack })),
    );
    if (this.destroyed) return;
    const i = this.scene.target;
    const old = this.actors[i];
    const now = new Actor(this.scene.sightings[i]);
    onTap(now, () => void this.snap(now), { cooldown: 500 });
    this.cast.addChildAt(now, this.cast.getChildIndex(old));
    old.destroy({ children: true });
    this.actors[i] = now;
    this.layoutActors();
    clouds.forEach((g) => g.position.copyFrom(this.actors[clouds.indexOf(g)].position));
    await this.ctx.tw.wait(0.25);
    await Promise.all(clouds.map((g) => this.ctx.tw.to(g, { alpha: 0 }, { duration: 0.35 })));
    clouds.forEach((g) => g.destroy());
    if (this.destroyed) return;
    this.phase = 'find';
    this.busy = false;
    await this.ctx.instruct('safari.changed');
  }

  private clearPinned() {
    this.pinned.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.pinnedTexture?.destroy(true);
    this.pinnedTexture = null;
  }

  /** Is it true?: the photo is held up big beside the thumbs while she checks the claim against it. */
  private async holdUp(a: Actor) {
    const card = this.photoCard(a);
    this.held = card;
    await Promise.all([
      this.ctx.tw.to(card, this.heldAt(), { duration: 0.5, ease: ease.inOutSine }),
      this.ctx.tw.to(card.scale, { x: 1.1, y: 1.1 }, { duration: 0.5 }),
    ]);
    if (this.destroyed) return;
    await this.ctx.say('safari.click');
    this.phase = 'judge';
    for (const b of this.thumbs) b.visible = true;
    this.busy = false;
    await this.ctx.instruct('safari.judge', { claim: request('true', this.scene!) });
  }

  private heldAt() {
    const p = this.album.toLocal({ x: this.view.w / 2, y: 220 });
    return { x: p.x, y: p.y };
  }

  /** The visitor holds out a cropped photograph. Only the paper responds to a tap. */
  private showFrame(round: FrameRound) {
    const texture = renderFramePhoto(this.ctx.renderer, round);
    this.textures.push(texture);
    this.framePhoto = new FramePhoto(texture, round);
    this.ctx.stage.addChildAt(this.framePhoto, this.ctx.stage.getChildIndex(this.tray));
    this.visitor.removeChildren().forEach((c) => c.destroy({ children: true }));
    const visitor = new Critter(
      CRITTERS[this.ctx.rng.pick(ANIMALS.filter((a) => !round.sightings.some((s) => s.animal === a)))],
    );
    visitor.scale.set(0.57);
    this.visitor.addChild(visitor);
    this.visitor.visible = true;
    this.reveal.amount = 0;
    this.phase = 'crop';
    onTap(this.framePhoto, () => void this.openFrame(round));
    this.layoutFrame();
    this.busy = false;
  }

  private layoutFrame() {
    this.framePhoto?.layout(this.view, this.reveal.amount);
    this.fullPhoto?.layout(this.view, 1);
    if (this.framePhoto) {
      const { x, y } = this.framePhoto;
      this.visitor.position.set(x + 176, y + 125);
    }
  }

  private async openFrame(round: FrameRound) {
    const photo = this.framePhoto;
    if (!photo || this.phase !== 'crop' || this.busy) return;
    // A quick tap while the previous explanation still plays brings in this crop's claim.
    if (this.askNow()) return;
    this.busy = true;
    photo.eventMode = 'none';
    sfx.tick();
    if (this.reduceMotion) {
      const whole = new FramePhoto(photo.texture, round);
      this.fullPhoto = whole;
      this.ctx.stage.addChildAt(whole, this.ctx.stage.getChildIndex(photo));
      whole.alpha = 0;
      this.layoutFrame();
      await Promise.all([
        this.ctx.tw.to(whole, { alpha: 1 }, { duration: 0.2 }),
        this.ctx.tw.to(photo, { alpha: 0 }, { duration: 0.2 }),
      ]);
      if (this.destroyed) return;
      photo.destroy({ children: true });
      this.framePhoto = whole;
      this.fullPhoto = null;
    } else {
      await this.ctx.tw.to(this.reveal, { amount: 1 }, { duration: 0.45, ease: ease.inOutSine });
      if (this.destroyed) return;
    }
    this.reveal.amount = 1;
    this.layoutFrame();
    this.visitor.visible = false;
    this.phase = 'judge';
    for (const b of this.thumbs) b.visible = true;
    this.busy = false;
    await this.ctx.instruct('frame.judge', { claim: frameClaim(round) });
  }

  private async judge(up: boolean) {
    const frame = this.frameRound;
    const card = this.held ?? this.framePhoto;
    if (this.busy || this.finished || this.phase !== 'judge' || !card || (!frame && !this.scene)) return;
    const truth = frame ? frame.truth : !!this.scene?.truthy;
    const shows = frame ? frameShows(frame) : sentence(this.scene!.sightings[this.scene!.target]);
    const button = this.thumbs[up ? 0 : 1];
    button.scale.set(0.92);
    void this.ctx.tw.to(button.scale, { x: 1, y: 1 }, { duration: 0.15 });
    this.busy = true;
    if (up !== truth) {
      this.misses++;
      this.wrongs++;
      sfx.boing();
      if (frame) {
        // Keep the expanded image inside its bounds while it gives feedback.
        void this.ctx.tw
          .to(card, { alpha: 0.7 }, { duration: 0.15 })
          .then(() => this.ctx.tw.to(card, { alpha: 1 }, { duration: 0.2 }));
        await this.ctx.say('frame.look', { shows });
      } else {
        await this.ctx.tw.to(card.scale, { x: 1.25, y: 1.25 }, { duration: 0.2 });
        await this.ctx.say('safari.look-again', { shows });
        if (this.destroyed) return;
        await this.ctx.tw.to(card.scale, { x: 1.1, y: 1.1 }, { duration: 0.2 });
      }
      if (this.destroyed) return;
      if (this.wrongs >= 2) {
        const right = this.thumbs[truth ? 0 : 1].children[0];
        if (!right.visible) {
          right.visible = true;
          this.hints++;
        }
        this.wrongs = 0;
      }
      this.busy = false;
      return;
    }
    sfx.sparkle();
    for (const b of this.thumbs) {
      b.visible = false;
      b.children[0].visible = false;
    }
    const glow = frame?.peer != null ? this.framePhoto?.peerGlow(frame.peer) : undefined;
    const said = frame
      ? this.frameAnswer(frame)
      : this.ctx.say(truth ? 'safari.true' : 'safari.false', { shows });
    if (glow) {
      await this.ctx.tw.to(glow, { alpha: 0 }, { duration: 0.55 });
      if (this.destroyed) return;
      glow.destroy();
    }
    const last = this.photos + 1 >= this.plan.photos;
    // The judgement plays over the trip to the album and into the next scene. The last is heard out.
    if (last) await said;
    if (this.destroyed) return;
    let saved = card;
    if (this.framePhoto) {
      saved = frameAlbumCard(this.framePhoto.texture);
      saved.position.copyFrom(this.album.toLocal(this.framePhoto.getGlobalPosition()));
      saved.scale.set(Math.min(2.4, this.framePhoto.scale.x * 2.4));
      this.album.addChild(saved);
      this.framePhoto.destroy({ children: true });
      this.framePhoto = null;
    }
    this.held = null;
    await Promise.all([
      this.toAlbum(saved),
      this.ctx.tw.to(saved.scale, { x: 0.38, y: 0.38 }, { duration: 0.6 }),
    ]);
    if (this.destroyed) return;
    this.photos++;
    if (!last) return void this.nextScene(said);
    await this.ctx.say('praise');
    await this.nextScene();
  }

  private frameAnswer(round: FrameRound) {
    if (round.peer === null) return this.ctx.say('frame.still-true', { claim: frameClaim(round) });
    return this.ctx.say('frame.left-out', {
      other: round.sightings[round.peer].animal,
      shows: frameShows(round),
    });
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    this.tray.visible = this.visitor.visible = this.viewfinder.visible = this.pinned.visible = false;
    // The album opens up big so everyone can look at the photos together.
    const v = this.view;
    const cards = [...this.album.children];
    const panel = new Graphics()
      .roundRect(v.w / 2 - 320, v.h * 0.32 - 130, 640, Math.ceil(cards.length / 3) * 220 + 60, 30)
      .fill({ color: 0xffffff, alpha: 0.75 });
    panel.alpha = 0;
    this.ctx.stage.addChildAt(panel, this.ctx.stage.getChildIndex(this.album));
    void this.ctx.tw.to(panel, { alpha: 1 }, { duration: 0.4 });
    const cols = 3;
    await Promise.all(
      cards.map((c, i) => {
        const g = this.album.toLocal({
          x: v.w / 2 + ((i % cols) - 1) * 190,
          y: v.h * 0.32 + Math.floor(i / cols) * 220,
        });
        return Promise.all([
          this.ctx.tw.to(c, { x: g.x, y: g.y }, { duration: 0.6, ease: ease.outBack }),
          this.ctx.tw.to(c.scale, { x: 0.9, y: 0.9 }, { duration: 0.6 }),
        ]);
      }),
    );
    sfx.tada();
    await this.ctx.say('safari.done');
    await this.ctx.tw.wait(1.5);
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [...this.photographed].map((action) => entryId('photo-safari', action)),
    });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => {
  const mode = planFor(ctx.level).mode;
  return mode === 'field'
    ? new FieldNotes(ctx)
    : mode === 'night'
      ? new NightSafari(ctx)
      : mode === 'pasted'
        ? new PastedIn(ctx)
        : new PhotoSafari(ctx);
};
