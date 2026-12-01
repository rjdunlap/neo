import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { jarGlassArt, jarIceArt, jarLidArt, sunArt } from '../../art/jar';
import { ink, RAINBOW, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { lessonStyle } from '../../app/lesson';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  sortTouch,
  predictionComparison,
  type PairReading,
  aloneSide,
  balanceObservation,
  downSide,
  FRIEND_FOR,
  friendScale,
  makeRounds,
  numberChoices,
  other,
  pairHint,
  progress,
  planFor,
  seesawTouch,
  shareSide,
  stays,
  tilt,
  total,
  weigh,
  type FriendWeight,
  type BalanceObservation,
  type SeesawPlan,
  type SeesawRound,
  type Side,
  type Thing,
  type ThingKind,
  groundSpots,
  padSpots,
  seesawGeo,
  boxSentence,
  LESSON_LEVELS,
  lessonRounds,
  MYSTERY_LESSON_LEVEL,
  guessChoices,
  JAR_SCALE,
  measures,
  SUN_R,
  sunSpot,
  WeighIt,
} from './logic';
import { drawPlank, line } from './common';

/** How far a tray stands above the plank. (The arm and the tray's width come from `seesawGeo`.) */
const POST = 64;
const WEIGHT_COLORS: ColorName[] = ['teal', 'yellow', 'orange', 'purple'];
const PRESENT_COLORS: ColorName[] = ['pink', 'blue', 'green', 'purple'];

interface Item {
  thing: Thing;
  node: Container;
  /** Room it takes up on a tray. */
  width: number;
  height: number;
  critter?: Critter;
  /** The mystery box's label, which shows its weight at the end. */
  sign?: ReturnType<typeof label>;
  /** Level 18: the jar's insides, swapped for water by the melt. */
  ice?: Container;
  drag?: DragHandle;
  fixed: boolean;
  side: Side | null;
  /** Its spot on the grass. */
  ground: { x: number; y: number };
  /** Gliding onto its tray; the frame loop leaves it alone until it lands. */
  settling: boolean;
  inWagon: boolean;
  shelf?: number;
  /** Where the last touch picked it up, so a touch that barely moved reads as a tap. */
  pickedAt?: { x: number; y: number };
}

/** A touch that ends this close to where it began is a tap, not a drag. */
const TAP_REACH = 60;

function drawTray(g: Graphics, color: ColorName, trayW: number) {
  const sw = swatch[color];
  return g
    .roundRect(-12, 0, 24, POST, 8)
    .fill(wood.line)
    .roundRect(-trayW / 2, -10, trayW, 22, 11)
    .fill(sw.fill)
    .stroke(line(sw.line, 5));
}

function thingNode(
  thing: Thing,
  index: number,
): {
  node: Container;
  width: number;
  height: number;
  critter?: Critter;
  sign?: ReturnType<typeof label>;
  ice?: Container;
} {
  const node = new Container();
  switch (thing.kind) {
    case 'jar': {
      // Level 18: the shut jar, its ice cubes between the glass and the lid.
      const jar = new Container();
      const ice = new Container();
      ice.addChild(jarIceArt(thing.cubes ?? 1, false));
      jar.addChild(jarGlassArt(), ice, jarLidArt());
      jar.scale.set(JAR_SCALE);
      node.addChild(jar);
      node.hitArea = new Rectangle(-60, -135, 120, 145);
      return { node, width: 100, height: 150 * JAR_SCALE, ice };
    }
    case 'friend': {
      const s = friendScale(thing.weight);
      const critter = new Critter(CRITTERS[thing.face ?? FRIEND_FOR[thing.weight as FriendWeight]]);
      critter.scale.set(s);
      node.addChild(critter);
      const h = Math.max(100, 240 * s);
      node.hitArea = new Rectangle(-70, -h - 10, 140, h + 25);
      return { node, width: 70 + 120 * s, height: 240 * s, critter };
    }
    case 'block': {
      node.addChild(
        new Graphics()
          .roundRect(-30, -60, 60, 60, 9)
          .fill(wood.fill)
          .stroke(line(wood.line, 5))
          .circle(0, -30, 9)
          .fill(wood.line),
      );
      node.hitArea = new Rectangle(-50, -80, 100, 100);
      return { node, width: 66, height: 60 };
    }
    case 'weight': {
      const w = thing.weight;
      const sw = swatch[WEIGHT_COLORS[(w - 1) % WEIGHT_COLORS.length]];
      const bw = 46 + 14 * w;
      const bh = 40 + 9 * w;
      const g = new Graphics()
        .moveTo(-10, -bh - 2)
        .arc(0, -bh - 2, 12, Math.PI, 0)
        .stroke(line(ink, 6))
        .moveTo(-bw / 2 + 8, -bh)
        .lineTo(bw / 2 - 8, -bh)
        .lineTo(bw / 2, 0)
        .lineTo(-bw / 2, 0)
        .closePath()
        .fill(sw.fill)
        .stroke(line(sw.line, 5));
      const n = label(String(w), 30 + 3 * w, 0xffffff);
      n.style.stroke = { color: sw.line, width: 7, join: 'round' };
      n.y = -bh / 2;
      node.addChild(g, n);
      node.hitArea = new Rectangle(
        -Math.max(50, bw / 2 + 8),
        -Math.max(100, bh + 30),
        Math.max(100, bw + 16),
        Math.max(100, bh + 30) + 10,
      );
      return { node, width: bw + 8, height: bh };
    }
    case 'present': {
      const sw = swatch[PRESENT_COLORS[index % PRESENT_COLORS.length]];
      const g = new Graphics()
        .roundRect(-44, -76, 88, 76, 10)
        .fill(sw.fill)
        .stroke(line(sw.line, 5))
        .rect(-8, -76, 16, 76)
        .fill(swatch.yellow.fill)
        .ellipse(-16, -84, 16, 10)
        .ellipse(16, -84, 16, 10)
        .fill(swatch.yellow.fill)
        .stroke(line(swatch.yellow.line, 4));
      const wrap = new Graphics();
      if (thing.wrap === 'dots')
        for (const [x, y] of [
          [-28, -58],
          [-22, -32],
          [-30, -12],
          [24, -58],
          [30, -34],
          [22, -12],
        ])
          wrap.circle(x, y, 6).fill({ color: 0xffffff, alpha: 0.85 });
      if (thing.wrap === 'stripes')
        for (const x of [-34, -20, 20, 34])
          wrap.moveTo(x, -72).lineTo(x, -4).stroke({ width: 7, color: 0xffffff, alpha: 0.8, cap: 'round' });
      node.addChild(g, wrap);
      node.hitArea = new Rectangle(-55, -100, 110, 110);
      return { node, width: 96, height: 76 };
    }
    case 'box': {
      if (thing.look === 'pumpkin') {
        const g = new Graphics();
        for (const x of [-26, 26, 0])
          g.ellipse(x, -44, 30, 42).fill(swatch.orange.fill).stroke(line(swatch.orange.line, 4));
        g.moveTo(0, -84).quadraticCurveTo(-6, -106, 12, -104).stroke(line(swatch.green.line, 9));
        const sign = label('?', 40, swatch.orange.line);
        sign.y = -42;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-60, -110, 120, 120);
        return { node, width: 116, height: 110, sign };
      }
      if (thing.shape === 'round') {
        // Level 11's round box: an orange hatbox with a lid, the same footprint as the square box.
        const sw = swatch.orange;
        const g = new Graphics()
          .roundRect(-46, -80, 92, 80, 30)
          .fill(sw.fill)
          .stroke(line(sw.line, 6))
          .ellipse(0, -80, 52, 16)
          .fill(sw.light)
          .stroke(line(sw.line, 6))
          .moveTo(-46, -62)
          .quadraticCurveTo(0, -48, 46, -62)
          .stroke(line(sw.line, 4));
        const sign = label('?', 56, sw.line);
        sign.y = -34;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-55, -105, 110, 115);
        return { node, width: 104, height: 96, sign };
      }
      if (thing.look === 'parcel' || thing.look === 'crate') {
        // Levels 6-7: a paper parcel tied with string, or a slatted crate; the same footprint as the plain box.
        const g = new Graphics();
        if (thing.look === 'parcel') {
          g.roundRect(-50, -92, 100, 92, 10).fill(0xd9b98a).stroke(line(0x9a7448, 6));
          g.moveTo(0, -92).lineTo(0, 0).moveTo(-50, -46).lineTo(50, -46).stroke(line(0x8a4b2a, 5));
          g.ellipse(-12, -98, 12, 8).ellipse(12, -98, 12, 8).stroke(line(0x8a4b2a, 4));
        } else {
          g.roundRect(-50, -92, 100, 92, 6).fill(wood.fill).stroke(line(wood.line, 6));
          for (const y of [-62, -31]) g.moveTo(-50, y).lineTo(50, y).stroke(line(wood.line, 4));
          g.moveTo(-44, -86).lineTo(44, -6).moveTo(44, -86).lineTo(-44, -6).stroke(line(wood.line, 4));
        }
        const sign = label('?', 60, swatch.purple.line);
        sign.style.stroke = { color: 0xffffff, width: 8, join: 'round' };
        sign.y = -48;
        node.addChild(g, sign);
        node.hitArea = new Rectangle(-55, -105, 110, 115);
        return { node, width: 104, height: 92, sign };
      }
      const g = new Graphics()
        .roundRect(-50, -92, 100, 92, 10)
        .fill(wood.light)
        .stroke(line(wood.line, 6))
        .moveTo(-50, -46)
        .lineTo(50, -46)
        .stroke(line(wood.line, 4));
      const sign = label('?', 60, swatch.purple.line);
      sign.y = -48;
      node.addChild(g, sign);
      node.hitArea = new Rectangle(-55, -105, 110, 115);
      return { node, width: 104, height: 92, sign };
    }
  }
}

/** A round answer button with a number. */
class Pad extends Container {
  readonly glowRing = new Graphics();
  glowing = false;
  private clock = 0;

  constructor(readonly value: number) {
    super();
    const n = label(String(value), 56, 0xffffff);
    n.style.stroke = { color: swatch.blue.line, width: 8, join: 'round' };
    this.addChild(
      this.glowRing,
      new Graphics().circle(0, 0, 58).fill(swatch.blue.fill).stroke(line(swatch.blue.line)),
      n,
    );
    this.hitArea = new Circle(0, 0, 70);
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.glowing)
      this.glowRing.circle(0, 0, 74 + 4 * Math.sin(this.clock * 8)).fill({ color: 0xfff3a0, alpha: 0.8 });
  }
}

/** Seconds of quiet in her step of a lesson before the next block glows and the pet asks for it. */
const LESSON_NUDGE = 5;

class SeesawBalance implements Game {
  readonly plan: SeesawPlan;
  readonly rounds: SeesawRound[];
  items: Item[] = [];
  pads: Pad[] = [];
  index = -1;
  misses = 0;
  hints = 0;
  /** Mistakes this round; the second one brings a hint. */
  wrongs = 0;
  busy = true;
  finished = false;
  /** Level 15's `measure-pumpkin`, waiting behind `seesaw.guessed` (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  private askGen = 0;
  /** The waiting instruction has not been said: a move of hers stops it being said by itself, but the guide still says it. */
  private unsaid = false;
  /** Balance rules the child has actually watched after changing a tray. */
  readonly observations = new Set<BalanceObservation>();
  /** How far the plank leans now, and how fast it is turning. */
  angle = 0;
  /** Take-the-same-off levels: changes in a row that left it tipped (an experiment, not a miss). */
  tips = 0;
  /** The thing that glows to help after two tips. */
  hintItem: Item | null = null;
  private lastOff: { item: Item; from: Side } | null = null;
  /** Level 11: the gap between the trays after the last change, and whether this pair's glow has been given. */
  private gap = 0;
  private glowUsed = false;
  /** Level 11: changes so far, so a quick burst of moves is judged once, as one change. */
  private changes = 0;
  private spin = 0;
  /**
   * The pet's lesson (docs/definitions/pet-lessons.md): `played` once it has opened the level, `queued` when "Show me how"
   * asked for it during a move, `on` while it plays, and in her step (`wait`) the quiet time before the next block glows.
   * A lesson's board is `lessonRound`, which `round` reads while it is set.
   */
  readonly lesson = {
    played: false,
    queued: false,
    on: false,
    wait: false,
    idle: 0,
    done: null as (() => void) | null,
  };
  private lessonRound: SeesawRound | null = null;
  /** Presents already compared on a tray during the how-to demonstration. */
  private readonly demoTested = new Set<Item>();

  /** Level 18's record of this round's steps, guess and counted help; null at the other levels. */
  jar: WeighIt | null = null;
  /** Level 18: the sun that melts the jar's ice, shown once a guess is chosen. */
  readonly sun = new Container();
  /** Level 18 only (pause sheet): Show a hint follows the step. */
  hintLabel?: string;
  askForHint?: () => void;

  released = false;
  readonly predictionTargets = { left: new Container(), level: new Container(), right: new Container() };
  readonly continueButton = new RoundButton(
    new Graphics().moveTo(-15, -24).lineTo(22, 0).lineTo(-15, 24).closePath().fill(0xffffff),
    swatch.green,
    60,
    () => {
      if (!this.busy && this.released && !this.finished) {
        this.continueButton.visible = false;
        void this.won();
      }
    },
  );
  readonly prop = new Graphics();
  readonly readings: PairReading[] = [];
  readonly shelves = [new Container(), new Container(), new Container()];
  readonly guessSign = label('', 30, ink);
  readonly bounceTargets: Record<Side, Container> = { left: new Container(), right: new Container() };
  private readonly backdrop: Backdrop;
  private readonly stand = new Graphics();
  private readonly plank = new Container();
  readonly trays: Record<Side, Container> = { left: new Container(), right: new Container() };
  private readonly wagon = new Container();
  private readonly layer = new Container();
  private readonly glow = new Graphics();
  private view: View;
  private pivot = { x: 0, y: 0 };
  /** The seesaw's arm and tray width on this view (`seesawGeo`). */
  private geo = seesawGeo({ w: 1024, h: 768 });
  private readonly plankArt = new Graphics();
  private readonly trayArt: Record<Side, Graphics> = { left: new Graphics(), right: new Graphics() };
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    const rounds = makeRounds(this.plan, ctx.rng);
    // Level 18's how-to demonstration weighs one jar: three take longer than a demonstration runs before it replays.
    this.rounds = ctx.demo && this.plan.mode === 'jar' ? rounds.slice(0, 1) : rounds;
    this.backdrop = ctx.track(
      new Backdrop(
        {
          sky: [0x8fd3f7, 0xe9f7ff],
          hills: [0xc8ecb0, 0x9edb86],
          horizon: 0.5,
          clouds: 3,
          sun: false,
          seed: 57,
        },
        ctx.view,
      ),
    );
    this.plank.addChild(this.plankArt);
    this.trays.left.addChild(this.trayArt.left);
    this.trays.right.addChild(this.trayArt.right);
    const cart = new Graphics()
      .moveTo(-96, -50)
      .lineTo(-150, -86)
      .stroke(line(ink, 6))
      .roundRect(-96, -74, 192, 54, 12)
      .fill(swatch.red.fill)
      .stroke(line(swatch.red.line))
      .circle(-56, -14, 22)
      .circle(56, -14, 22)
      .fill(ink)
      .circle(-56, -14, 8)
      .circle(56, -14, 8)
      .fill(0xb0b0b0);
    this.wagon.addChild(cart);
    this.wagon.visible = this.plan.mode === 'heaviest';
    this.shelves.forEach((spot, rank) => {
      spot.visible = this.plan.mode === 'sort';
      spot.addChild(
        new Graphics().roundRect(-70, -145, 140, 145, 18).fill(wood.light).stroke(line(wood.line, 4)),
      );
      const size = 14 + rank * 9;
      spot.addChild(
        new Graphics()
          .roundRect(-size / 2, -size - 6, size, size, 4)
          .fill(wood.fill)
          .stroke(line(wood.line, 3)),
      );
      spot.eventMode = 'none';
    });
    this.prop.eventMode = 'none';
    this.continueButton.visible = false;
    for (const side of ['left', 'level', 'right'] as const) {
      const target = this.predictionTargets[side];
      target.visible = this.plan.mode === 'predict';
      const g = new Graphics();
      if (side === 'level') {
        g.circle(0, 0, 60).fill(swatch.yellow.light).stroke(line(swatch.yellow.line, 5));
        for (const y of [-10, 10]) g.moveTo(-24, y).lineTo(24, y).stroke(line(ink, 7));
      } else {
        g.roundRect(-70, -50, 140, 100, 24)
          .fill(swatch[side === 'left' ? 'pink' : 'teal'].light)
          .stroke(line(ink, 4));
        g.moveTo(0, -26).lineTo(0, 24).moveTo(-20, 5).lineTo(0, 26).lineTo(20, 5).stroke(line(ink, 7));
      }
      target.addChild(g);
      target.hitArea = side === 'level' ? new Circle(0, 0, 65) : new Rectangle(-125, -220, 250, 280);
      onTap(target, () => void this.predict(side), { cooldown: 400 });
    }
    this.guessSign.eventMode = 'none';
    this.glow.eventMode = 'none';
    const sun = sunArt();
    sun.scale.set(1.15);
    this.sun.addChild(sun);
    this.sun.hitArea = new Circle(0, 0, SUN_R);
    this.sun.visible = false;
    onTap(this.sun, () => void this.meltJar(), { cooldown: 400 });
    if (this.plan.mode === 'jar') {
      this.hintLabel = 'Show a hint';
      this.askForHint = () => void this.jarHint();
    }
    for (const side of ['left', 'right'] as Side[]) {
      const target = this.bounceTargets[side];
      target.visible = this.plan.mode === 'bounce';
      onTap(target, () => void this.bounce(side));
    }
    ctx.stage.addChild(
      this.backdrop,
      this.stand,
      this.plank,
      this.trays.left,
      this.trays.right,
      this.wagon,
      ...this.shelves,
      this.glow,
      this.layer,
      this.bounceTargets.left,
      this.bounceTargets.right,
      this.guessSign,
      this.sun,
      this.prop,
      ...Object.values(this.predictionTargets),
      this.continueButton,
    );
  }

  /** The rider's face, for the voice line's `{animal}`. */
  private animalOf(r: SeesawRound): string {
    const rider = r.fixed.find((t) => t.kind === 'friend');
    return rider?.face ?? FRIEND_FOR[r.answer as FriendWeight] ?? 'friend';
  }

  get round(): SeesawRound {
    return this.lessonRound ?? this.rounds[this.index];
  }

  start() {
    void this.nextRound();
  }

  // ----- layout -----

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.geo = seesawGeo(v);
    this.pivot = this.geo.pivot;
    drawPlank(this.plankArt.clear(), this.geo.arm);
    drawTray(this.trayArt.left.clear(), 'pink', this.geo.trayW);
    drawTray(this.trayArt.right.clear(), 'teal', this.geo.trayW);
    for (const side of ['left', 'right'] as const)
      this.predictionTargets[side].hitArea = new Rectangle(-this.geo.trayW / 2, -220, this.geo.trayW, 280);
    const { x, y } = this.pivot;
    const base = y + 120;
    this.stand
      .clear()
      .moveTo(x, y)
      .lineTo(x + 70, base)
      .lineTo(x - 70, base)
      .closePath()
      .fill(wood.line)
      .stroke(line(0x7a5230))
      .circle(x, y, 16)
      .fill(wood.light)
      .stroke(line(wood.line, 4))
      .ellipse(x, base + 4, 110, 14)
      .fill({ color: swatch.green.line, alpha: 0.25 });
    this.plank.position.set(x, y);
    this.wagon.position.set(v.w - 130, v.h - 30);
    for (const side of ['left', 'right'] as Side[]) {
      const target = this.bounceTargets[side];
      // Each half of the whole view, top to bottom: a pat anywhere on the empty side lifts the rider.
      target.position.set(side === 'left' ? 0 : v.w / 2, 0);
      target.hitArea = new Rectangle(0, 0, v.w / 2, v.h);
    }
    this.shelves.forEach((spot, i) => spot.position.set(v.w / 2 + (i - 1) * 180, v.h - 15));
    this.guessSign.position.set(v.w / 2, 150);
    this.continueButton.position.set(v.w / 2, v.h - 90);
    this.prop.clear();
    for (const dx of [-200, 200])
      this.prop
        .roundRect(x + dx - 12, y + 15, 24, 110, 6)
        .fill(wood.light)
        .stroke(line(wood.line, 4));
    this.prop.visible = this.plan.mode === 'predict' && !this.released;
    this.layoutGround();
    this.layoutPads();
  }

  private layoutGround() {
    const v = this.view;
    const loose = this.items.filter((i) => !i.fixed);
    const spots = groundSpots(
      v,
      this.plan.mode,
      loose.map((i) => i.thing),
    );
    loose.forEach((item, i) => {
      item.ground = spots[i];
      if (!item.side && !item.inWagon && item.shelf === undefined && !item.drag?.dragging) {
        if (item.drag) item.drag.home = item.ground;
        item.node.position.set(item.ground.x, item.ground.y);
      }
    });
  }

  private layoutPads() {
    const v = this.view;
    const at = padSpots(v);
    this.pads.forEach((p, i) => p.position.set(at[i].x, at[i].y));
  }

  /** The middle of a tray's top, where things stand. */
  trayTop(side: Side) {
    const s = side === 'left' ? -1 : 1;
    return {
      x: this.pivot.x + s * this.geo.arm * Math.cos(this.angle),
      y: this.pivot.y + s * this.geo.arm * Math.sin(this.angle) - POST - 10,
    };
  }

  /** Where each thing on a side stands, relative to the tray's top: rows that fit on the tray. */
  private slots(side: Side) {
    const on = this.items.filter((i) => i.side === side);
    const rows: Item[][] = [[]];
    let width = 0;
    for (const item of on) {
      if (width + item.width > this.geo.trayW && rows[rows.length - 1].length) {
        rows.push([]);
        width = 0;
      }
      rows[rows.length - 1].push(item);
      width += item.width;
    }
    const out = new Map<Item, { x: number; y: number }>();
    let y = 0;
    for (const row of rows) {
      const rowW = row.reduce((s, i) => s + i.width, 0);
      let x = -rowW / 2;
      for (const item of row) {
        out.set(item, { x: x + item.width / 2, y });
        x += item.width;
      }
      y -= Math.max(...row.map((i) => i.height)) + 4;
    }
    return out;
  }

  private slotFor(item: Item) {
    const top = this.trayTop(item.side!);
    const at = this.slots(item.side!).get(item) ?? { x: 0, y: 0 };
    return { x: top.x + at.x, y: top.y + at.y };
  }

  get weights() {
    const on = (side: Side) => total(this.items.filter((i) => i.side === side).map((i) => i.thing));
    return { left: on('left'), right: on('right') };
  }

  // ----- the frame loop -----

  update(dt: number) {
    this.clock += dt;
    const { left, right } = this.weights;
    // A springy seesaw: it swings toward its lean and wobbles a little before settling.
    const step = Math.min(dt, 1 / 30);
    this.spin +=
      (60 * ((this.plan.mode === 'predict' && !this.released ? 0 : tilt(left, right)) - this.angle) -
        7 * this.spin) *
      step;
    this.angle += this.spin * step;
    this.plank.rotation = this.angle;
    for (const side of ['left', 'right'] as Side[]) {
      const top = this.trayTop(side);
      this.trays[side].position.set(top.x, top.y + 10);
    }
    for (const item of this.items) {
      if (!item.side || item.settling || item.drag?.dragging) continue;
      const p = this.slotFor(item);
      item.node.position.set(p.x, p.y);
      if (item.drag) item.drag.home = p;
    }
    if (this.plan.mode === 'sort') {
      for (const item of this.items)
        if (item.shelf !== undefined && !item.drag?.dragging) {
          const spot = this.shelves[item.shelf];
          item.node.position.set(spot.x, spot.y - 55);
          if (item.drag) item.drag.home = { x: item.node.x, y: item.node.y };
        }
      const a = this.items.findIndex((i) => i.side === 'left' && !i.settling && !i.drag?.dragging);
      const b = this.items.findIndex((i) => i.side === 'right' && !i.settling && !i.drag?.dragging);
      if (
        a >= 0 &&
        b >= 0 &&
        !this.readings.some((r) => [r.lighter, r.heavier].includes(a) && [r.lighter, r.heavier].includes(b))
      ) {
        this.readings.push(
          this.items[a].thing.weight < this.items[b].thing.weight
            ? { lighter: a, heavier: b }
            : { lighter: b, heavier: a },
        );
      }
    }
    if (this.plan.mode === 'predict')
      for (const side of ['left', 'level', 'right'] as const) {
        const target = this.predictionTargets[side];
        const top = side === 'level' ? { x: this.pivot.x, y: this.pivot.y - POST - 10 } : this.trayTop(side);
        target.position.set(top.x, top.y + 70);
        target.visible = !this.released && !this.finished;
      }
    if (this.sun.visible && this.round) {
      const at = sunSpot(this.view, this.round.fixedSide);
      this.sun.position.set(at.x, at.y);
    }
    const reading = this.jar?.step === 'before' || this.jar?.step === 'after';
    if (this.jar && reading)
      for (const pad of this.pads) pad.glowing = this.jar.helping && pad.value === this.round.answer;
    if (this.lesson.wait && (this.lesson.idle += dt) >= LESSON_NUDGE) {
      this.lesson.idle = 0;
      this.hintItem = this.items.find((i) => !i.fixed && !i.side) ?? null;
      void this.ctx.say('seesawlesson.nudge');
    }
    this.drawGlow();
  }

  /** Use the real drags to compare, balance, or take equal things away, then tap the box's weight. */
  /** Guided first play: the bot's next move; the things it marks as tested along the way are put back. */
  showMove(): TouchIntent | null {
    const tested = new Set(this.demoTested);
    const move = this.autotouch();
    this.demoTested.clear();
    for (const item of tested) this.demoTested.add(item);
    return move;
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked || !this.round) return null;
    if (this.plan.mode === 'predict' && this.released) return { tap: { on: this.continueButton } };
    for (const item of this.items) if (item.side) this.demoTested.add(item);
    const demoItems = this.items.map((item) => ({
      thing: item.thing,
      fixed: item.fixed,
      side: item.side,
      inWagon: item.inWagon,
      tested: this.demoTested.has(item),
      shelf: item.shelf,
    }));
    const move =
      this.plan.mode === 'sort'
        ? sortTouch(demoItems, this.readings)
        : seesawTouch(this.plan, this.round, demoItems, this.pads.length > 0, this.jar ?? undefined);
    if (!move) return null;
    if (move.kind === 'sun') return this.sun.visible ? { tap: { on: this.sun } } : null;
    if (move.kind === 'predict') return { tap: { on: this.predictionTargets[move.side] } };
    if (move.kind === 'tray')
      // Just above the plank, where it has always tapped: the halves now reach the top, under the shell's banner.
      return { tap: { on: this.bounceTargets[move.side], x: this.view.w / 4, y: this.pivot.y - 60 } };
    if (move.kind === 'friend') {
      const item = this.items[move.item];
      return { tap: { on: item.node, x: 0, y: -item.height / 2 } };
    }
    if (move.kind === 'answer') {
      const pad =
        this.plan.mode === 'guess' && this.round.prediction === undefined
          ? this.pads[0]
          : this.pads.find((p) => p.value === move.value);
      return pad ? { tap: { on: pad } } : null;
    }
    const item = this.items[move.item];
    if (!item?.drag || item.drag.dragging || !item.drag.enabled) return null;
    if (typeof move.to === 'number')
      return { drag: { on: item.node }, to: { on: this.shelves[move.to], x: 0, y: -70 } };
    if (move.to === 'wagon') return { drag: { on: item.node }, to: { on: this.wagon, x: 0, y: -66 } };
    if (move.to === 'ground')
      return { drag: { on: item.node }, to: { on: this.ctx.stage, x: item.ground.x, y: item.ground.y } };
    const at = this.trayTop(move.to);
    return { drag: { on: item.node }, to: { on: this.ctx.stage, x: at.x, y: at.y } };
  }

  private drawGlow() {
    const g = this.glow.clear();
    const a = 0.55 + 0.3 * Math.sin(this.clock * 6);
    const hint = this.hintItem;
    if (hint && !this.finished)
      g.roundRect(
        hint.node.x - hint.width / 2 - 20,
        hint.node.y - hint.height - 22,
        hint.width + 40,
        hint.height + 40,
        24,
      ).fill({ color: 0xfff3a0, alpha: a });
    if (this.finished || !(this.jar ? this.jar.helping : this.wrongs >= 2)) return;
    const mode = this.plan.mode;
    const ring = (x: number, y: number, w: number, h: number) =>
      g.roundRect(x - w / 2, y - h, w, h, 24).fill({ color: 0xfff3a0, alpha: a });
    if (this.jar && this.jar.step !== 'measure') {
      if (this.jar.step === 'guess' && this.jar.guess !== undefined && this.sun.visible)
        g.circle(this.sun.x, this.sun.y, SUN_R + 8).fill({ color: 0xfff3a0, alpha: a });
      return;
    }
    if (mode === 'up' || mode === 'heavy') {
      const top = this.trayTop(other(this.round.fixedSide));
      ring(top.x, top.y + 24, this.geo.trayW + 30, 50);
      if (mode === 'heavy') {
        const heavier = this.items.find((i) => !i.fixed && i.thing.weight > this.round.answer);
        if (heavier && !heavier.side)
          ring(heavier.node.x, heavier.node.y + 10, heavier.width + 40, heavier.height + 40);
      }
    }
    if (mode === 'sort') {
      const item = this.hintItem;
      if (item && item.shelf === undefined) {
        const rank = this.rank(item);
        const spot = this.shelves[rank];
        ring(spot.x, spot.y, 140, 145);
      }
    }
    if (mode === 'heaviest') {
      const heaviest = this.items.find((i) => i.thing.weight === this.round.answer && !i.inWagon);
      if (heaviest) ring(heaviest.node.x, heaviest.node.y + 10, 130, 120);
    }
    if (measures(mode)) {
      // Glow what to take off: the things beyond a level seesaw.
      const over = this.excess();
      for (const item of over) ring(item.node.x, item.node.y + 8, item.width + 16, item.height + 20);
      // Under, not over: ring the next block on the grass.
      if (!over.length) {
        const next = seesawTouch(
          this.plan,
          this.round,
          this.items.map((i) => ({ thing: i.thing, fixed: i.fixed, side: i.side, inWagon: i.inWagon })),
        );
        const pick = next?.kind === 'move' ? this.items[next.item] : undefined;
        if (pick && !pick.side && !pick.drag?.dragging)
          ring(pick.node.x, pick.node.y + 8, pick.width + 16, pick.height + 20);
      }
    }
  }

  /** On an overloaded side, the most recently added things that make it too heavy. */
  private excess(): Item[] {
    const side = other(this.round.fixedSide);
    const fixed = total(this.round.fixed);
    const added = this.items.filter((i) => i.side === side);
    const out: Item[] = [];
    let sum = total(added.map((i) => i.thing));
    for (const item of [...added].reverse()) {
      if (sum <= fixed) break;
      out.push(item);
      sum -= item.thing.weight;
    }
    return out;
  }

  destroy() {
    for (const item of this.items) item.drag?.destroy();
  }

  // ----- rounds -----

  private async nextRound() {
    this.dropAsk();
    this.index++;
    this.wrongs = 0;
    this.busy = true;
    this.tips = 0;
    this.hintItem = null;
    this.lastOff = null;
    this.gap = 0;
    this.glowUsed = false;
    this.demoTested.clear();
    this.readings.length = 0;
    this.guessSign.text = '';
    this.sun.visible = false;
    this.jar = null;
    this.released = false;
    if (this.plan.mode === 'predict') this.angle = this.spin = 0;
    this.prop.visible = this.plan.mode === 'predict';
    this.continueButton.visible = false;
    const due = this.lessonDue();
    if (due && this.plan.mode !== 'bounce') await this.teach();
    const r = this.round;
    await this.setOut(r);
    const reading = r.phase === 'read';
    const animal = this.animalOf(r);
    const mode = this.plan.mode;
    if (due && mode === 'bounce') await this.showBounce();
    if (mode === 'predict') await this.instructLine('seesaw.predict');
    else if (mode === 'bounce') {
      // Input opens as the line starts, at every round: a touch before it finishes still lifts the rider.
      this.busy = false;
      void this.instructLine('seesaw.bounce');
      return;
    } else if (mode === 'compare')
      await this.instructLine(r.asked === 'heavier' ? 'seesaw.ask-heavy' : 'seesaw.ask-light');
    else if (mode === 'up') await this.instructLine('seesaw.up', { animal });
    else if (mode === 'heavy') await this.instructLine('seesaw.heavy', { animal });
    else if (mode === 'level') await this.instructLine('seesaw.level');
    else if (mode === 'jar') {
      this.jar = new WeighIt(r.answer);
      await this.instructLine('weighit.measure');
    } else if (mode === 'guess') {
      await this.instructLine('seesaw.guess');
      this.showPads();
      return;
    } else if (mode === 'sort') await this.instructLine('seesaw.sort');
    else if (mode === 'difference')
      await this.instructLine('seesaw.difference', { heavy: total(r.fixed), light: total(r.across ?? []) });
    else if (mode === 'heaviest') await this.instructLine('seesaw.heaviest');
    else if (mode === 'parts') await this.instructLine('seesaw.parts', { n: r.answer });
    else if (mode === 'same')
      await this.instructLine(this.plan.boxes === 2 ? 'seesaw.same-boxes' : 'seesaw.same');
    else if (mode === 'share') await this.instructLine('seesaw.share');
    else if (mode === 'pair') {
      const square = r.fixed.find((t) => t.shape === 'square')!;
      if (reading) {
        await this.instructLine('seesaw.pair-first');
        return this.showPads();
      }
      await this.instructLine('seesaw.pair', { n: square.weight });
    } else await this.instructLine(this.plan.boxes === 2 ? 'seesaw.twins' : 'seesaw.mystery');
    this.busy = false;
  }

  /** Sets out a round's things on the trays and the grass, popping in. */
  private async setOut(r: SeesawRound) {
    const same = this.plan.mode === 'same' || this.plan.mode === 'share';
    // On the take-the-same-off levels everything starts on the trays, and anything can come off. Level 11's
    // reading only shows the square box against its blocks, and the round box never comes off.
    const reading = r.phase === 'read';
    const held = (thing: Thing) => (this.plan.mode === 'pair' ? reading || stays(thing) : !same);
    r.fixed.forEach((thing, i) => this.addItem(thing, i, held(thing), r.fixedSide));
    r.across?.forEach((thing, i) =>
      this.addItem(
        thing,
        i,
        reading ||
          this.plan.mode === 'predict' ||
          this.plan.mode === 'compare' ||
          this.plan.mode === 'difference',
        other(r.fixedSide),
      ),
    );
    r.offered.forEach((thing, i) => this.addItem(thing, i, false, null));
    this.layoutGround();
    for (const item of this.items) {
      item.node.scale.set(0);
      void this.ctx.tw.to(item.node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    }
    await this.ctx.tw.wait(0.4);
  }

  private addItem(thing: Thing, i: number, fixed: boolean, side: Side | null) {
    const made = thingNode(thing, i);
    const item: Item = {
      thing,
      ...made,
      fixed,
      side,
      ground: { x: 0, y: 0 },
      settling: false,
      inWagon: false,
    };
    if (made.critter) this.ctx.track(made.critter);
    // The square box keeps the number it was given on the reading for the rest of its pair.
    if (thing.shape === 'square' && this.round.phase === 'pair') made.sign!.text = String(thing.weight);
    if (stays(thing)) onTap(made.node, () => this.roundStays(made.node), { cooldown: 800 });
    if (this.plan.mode === 'compare') {
      // Body-centred circles stay at least 140 units wide even for the smallest friend.
      made.node.hitArea = new Circle(0, -made.height / 2, Math.max(70, made.height / 2 + 10));
      onTap(made.node, () => void this.compare(item), { cooldown: 400 });
    }
    if (!fixed && this.plan.mode !== 'bounce') {
      item.drag = draggable(made.node, this.ctx.tw, {
        onPick: () => {
          item.pickedAt = { x: made.node.x, y: made.node.y };
          if (this.plan.mode === 'sort' && this.wrongs >= 2) this.hintItem = item;
          sfx.tick();
          made.critter?.poke();
        },
        onDrop: (x, y) => this.drop(item, x, y),
      });
    }
    this.layer.addChild(made.node);
    this.items.push(item);
    if (side) made.node.position.set(this.slotFor(item).x, this.slotFor(item).y);
  }

  /** A prediction is an experiment. The release explains every choice without scoring it. */
  private async predict(side: Side | 'level') {
    if (this.busy || this.finished || this.released) return;
    this.busy = true;
    this.round.tipPrediction = side;
    sfx.tick();
    this.predictionTargets[side].alpha = 0.6;
    await this.ctx.tw.wait(0.25);
    this.predictionTargets[side].alpha = 1;
    this.released = true;
    this.prop.visible = false;
    sfx.clunk();
    await this.ctx.tw.wait(1);
    const { left, right } = this.weights;
    const [a, b] = this.round.fixed.map((t) => t.weight);
    const [c, d] = this.round.across!.map((t) => t.weight);
    this.guessSign.text = `${a} + ${b} = ${left}     ${c} + ${d} = ${right}`;
    await this.ctx.say('seesaw.predict-sums', { a, b, c, d, left, right });
    await this.ctx.say(left === right ? 'seesaw.predict-equal' : 'seesaw.predict-down', {
      heavy: Math.max(left, right),
      light: Math.min(left, right),
    });
    await this.instructLine('seesaw.predict-continue');
    this.continueButton.visible = true;
    this.busy = false;
  }

  /** Any touch on the empty half of the view lifts the rider; touching the rider's half is free exploration. */
  private async bounce(side: Side) {
    if (this.busy || this.finished) return;
    if (side === this.round.fixedSide) {
      this.items[0].critter?.poke();
      sfx.tick();
      void this.instructLine('seesaw.bounce');
      return;
    }
    this.busy = true;
    const lifter = this.items.find((i) => !i.fixed)!;
    lifter.critter?.poke();
    sfx.pop();
    lifter.side = side;
    lifter.settling = true;
    await this.ctx.tw.to(lifter.node, this.slotFor(lifter), { duration: 0.4, ease: ease.outBack });
    lifter.settling = false;
    this.observations.add('heavy-down');
    await this.ctx.say('seesaw.wee', { animal: this.animalOf(this.round) });
    await this.won();
  }

  private async compare(item: Item) {
    if (this.busy || this.finished) return;
    this.busy = true;
    item.critter?.poke();
    sfx.tick();
    if (item.thing.weight !== this.round.answer) {
      this.miss();
      if (this.wrongs === 2) {
        this.hintItem = this.items.find((i) => i.thing.weight === this.round.answer)!;
      }
      await this.ctx.say(this.round.asked === 'heavier' ? 'seesaw.hint-heavy' : 'seesaw.hint-light');
      this.busy = false;
      return;
    }
    this.hintItem = null;
    this.observations.add('heavy-down');
    const heavy = this.round.asked === 'heavier';
    sfx.bell(heavy ? 2 : 7);
    await this.ctx.tw.wait(0.18);
    sfx.bell(heavy ? 7 : 2);
    await this.ctx.say(heavy ? 'seesaw.yes-heavy' : 'seesaw.yes-light');
    await this.won();
  }

  /** A touch on the round box: a wiggle and a reminder, never a miss. */
  private roundStays(node: Container) {
    if (this.finished) return;
    sfx.tick();
    void this.ctx.tw
      .to(node, { rotation: 0.12 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(node, { rotation: -0.12 }, { duration: 0.12 }))
      .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.08 }));
    if (!this.pads.length) void this.ctx.say('seesaw.round-stays');
  }

  private trayAt(x: number, y: number): Side | null {
    for (const side of ['left', 'right'] as Side[]) {
      const top = this.trayTop(side);
      if (Math.abs(x - top.x) < this.geo.trayW / 2 + 40 && y > top.y - 260 && y < top.y + 100) return side;
    }
    return null;
  }

  private overWagon(x: number, y: number) {
    return (
      this.wagon.visible &&
      Math.abs(x - this.wagon.x) < 130 &&
      y > this.wagon.y - 220 &&
      y < this.wagon.y + 40
    );
  }

  private drop(item: Item, x: number, y: number): boolean {
    if (this.lesson.on) return this.lessonDrop(item, x, y);
    if (this.busy || this.finished) return false;
    const mode = this.plan.mode;
    if (mode === 'sort') {
      const slot = this.shelves.findIndex(
        (spot) => Math.abs(x - spot.x) <= 75 && y >= spot.y - 145 && y <= spot.y + 20,
      );
      if (slot >= 0) return this.toShelf(item, slot);
    }
    if (mode === 'guess' && this.round.prediction === undefined) return false;
    if (mode === 'heaviest' && this.overWagon(x, y)) return this.toWagon(item);
    // Levels 1 and 2: a tap on a friend on the grass hops it to the empty tray.
    const tapped =
      (mode === 'up' || mode === 'heavy') &&
      item.thing.kind === 'friend' &&
      !item.side &&
      !!item.pickedAt &&
      Math.hypot(x - item.pickedAt.x, y - item.pickedAt.y) < TAP_REACH;
    const side = tapped ? other(this.round.fixedSide) : this.trayAt(x, y);
    if (!side) {
      if (item.side) this.takeOff(item);
      return false;
    }
    if (side === item.side) {
      this.settle(item);
      return true;
    }
    // Blocks and weights go opposite what is already there; a friend on the rider's own side is a mistake.
    if (measures(mode) && side === this.round.fixedSide) {
      void this.ctx.say(mode === 'difference' ? 'seesaw.already-down' : 'seesaw.this-side');
      if (item.side) this.takeOff(item);
      return false;
    }
    if (mode === 'heaviest' || mode === 'sort')
      for (const there of this.items.filter((i) => i.side === side)) this.takeOff(there, true);
    if (item.side) this.lastOff = { item, from: item.side };
    if (item.side) item.side = null;
    item.shelf = undefined;
    item.side = side;
    this.settle(item);
    this.observeBalance();
    // Her first block needs no instruction: its own sounds and count take the waiting one's place.
    this.quietAsk();
    sfx.clunk();
    void this.placed(item, side);
    return true;
  }

  /** Glides a dropped thing into its spot on the tray. */
  private settle(item: Item) {
    item.settling = true;
    const p = this.slotFor(item);
    void this.ctx.tw
      .to(item.node, { x: p.x, y: p.y }, { duration: 0.16, ease: ease.outQuad })
      .then(() => (item.settling = false));
  }

  /** Off the seesaw and back to the grass. `walk` sends it home (otherwise the drag floats it there). */
  private takeOff(item: Item, walk = false) {
    if (item.side) this.lastOff = { item, from: item.side };
    item.side = null;
    item.settling = false;
    this.observeBalance();
    if (item.drag) item.drag.home = item.ground;
    if (walk)
      void this.ctx.tw.to(
        item.node,
        { x: item.ground.x, y: item.ground.y },
        { duration: 0.4, ease: ease.outBack },
      );
    void this.removed();
  }

  private miss() {
    if (this.jar) {
      const scored = this.jar.miss();
      this.misses += scored.miss;
      this.hints += scored.hint;
      this.wrongs = this.jar.wrongs;
      sfx.boing();
      return;
    }
    this.misses++;
    this.wrongs++;
    if (this.wrongs === 2) this.hints++;
    sfx.boing();
  }

  private observeBalance() {
    const seen = balanceObservation(this.weights.left, this.weights.right);
    if (seen) this.observations.add(seen);
  }

  private async placed(item: Item, side: Side) {
    const mode = this.plan.mode;
    const r = this.round;
    if (mode === 'heaviest' || mode === 'sort') return;
    if (mode === 'same' || mode === 'share' || mode === 'pair') return this.checkSame();
    if (mode === 'up' || mode === 'heavy') {
      this.busy = true;
      await this.ctx.tw.wait(0.7);
      const { left, right } = this.weights;
      const rider = this.items.find((i) => i.fixed)!;
      if (side !== r.fixedSide && downSide(left, right) === side) {
        rider.critter?.cheer();
        sfx.giggle();
        await this.ctx.say('seesaw.wee', { animal: this.animalOf(r) });
        return this.won();
      }
      this.miss();
      await this.ctx.say(side === r.fixedSide ? 'seesaw.other' : 'seesaw.light', {
        animal: this.animalOf(r),
      });
      this.takeOff(item, true);
      await this.ctx.tw.wait(0.4);
      this.busy = false;
      return;
    }
    // Level, parts and mystery: compare what was added with what was there.
    const fixed = total(r.fixed);
    const on = this.items.filter((i) => i.side === side);
    const added = total(on.map((i) => i.thing));
    const result = weigh(fixed, added);
    if (result === 'over') {
      this.miss();
      void this.ctx.say('seesaw.too-many');
      return;
    }
    void this.ctx.say('count', {
      n: mode === 'parts' ? added : on.filter((i) => i.thing.kind === 'block').length,
    });
    if (result === 'level') await this.balanced();
  }

  private async removed() {
    if (this.busy || this.finished) return;
    const mode = this.plan.mode;
    if (mode === 'same' || mode === 'share' || mode === 'pair') return this.checkSame();
    if (!measures(mode)) return;
    const side = other(this.round.fixedSide);
    const added = total(this.items.filter((i) => i.side === side).map((i) => i.thing));
    if (weigh(total(this.round.fixed), added) === 'level') await this.balanced();
  }

  /**
   * After any change on a take-the-same-off level: tipped means one side changed alone (said aloud, never a
   * miss); level with the box alone means we can read its weight from the blocks across.
   */
  private async checkSame() {
    if (this.busy || this.finished) return;
    const change = ++this.changes;
    await this.ctx.tw.wait(0.5);
    if (this.busy || this.finished) return;
    if (this.plan.mode === 'pair' && change !== this.changes) return;
    const { left, right } = this.weights;
    if (this.plan.mode === 'pair') return this.checkPair(Math.abs(left - right));
    if (left !== right) {
      this.tips++;
      await this.ctx.say('seesaw.tipped');
      if (this.tips >= 2 && !this.hintItem) {
        this.hintItem = this.suggest();
        if (this.hintItem) {
          this.hints++;
          void this.ctx.say('seesaw.same-hint');
        }
      }
      return;
    }
    this.tips = 0;
    this.hintItem = null;
    const sides = {
      left: this.items.filter((i) => i.side === 'left').map((i) => i.thing),
      right: this.items.filter((i) => i.side === 'right').map((i) => i.thing),
    };
    if (aloneSide(sides) || (this.plan.mode === 'share' && shareSide(sides))) return this.balanced();
    void this.ctx.say('seesaw.still-level');
  }

  /**
   * Level 11: a change that narrows the gap is free and resets the tips; one that widens it, or tips a level
   * seesaw, is a tip (said aloud, never a miss). When the tagged square box leaves, the pet says what it is worth.
   */
  private async checkPair(after: number) {
    const step = progress(this.gap, after);
    this.gap = after;
    const sides = {
      left: this.items.filter((i) => i.side === 'left').map((i) => i.thing),
      right: this.items.filter((i) => i.side === 'right').map((i) => i.thing),
    };
    if (step === 'level') {
      this.tips = 0;
      this.hintItem = null;
      if (aloneSide(sides)) return this.balanced();
      void this.ctx.say('seesaw.still-level');
      return;
    }
    // The glow follows the gap: once its thing has moved, it goes out.
    if (this.hintItem && this.hintItem !== this.hintAt()) this.hintItem = null;
    if (step === 'closer') {
      this.tips = 0;
      void this.ctx.say('seesaw.closer');
      return;
    }
    this.tips++;
    const off = this.lastOff?.item;
    const swapped = off && off.side === null && off.thing.shape === 'square';
    await this.ctx.say(swapped ? 'seesaw.swap-tipped' : 'seesaw.tipped', { n: off?.thing.weight ?? 0 });
    if (this.busy || this.finished) return;
    if (this.tips >= 2 && !this.glowUsed) {
      this.hintItem = this.hintAt();
      if (this.hintItem) {
        this.glowUsed = true;
        this.hints++;
        void this.ctx.say('seesaw.same-hint');
      }
    }
  }

  /** Level 11's glow: the thing that narrows the gap now. */
  private hintAt(): Item | null {
    const off = this.lastOff ? this.items.indexOf(this.lastOff.item) : -1;
    const pick = pairHint(
      this.items.map((item) => ({ thing: item.thing, fixed: item.fixed, side: item.side })),
      off < 0 ? null : off,
    );
    return pick === null ? null : this.items[pick];
  }

  /** Something that makes it level again: the same kind of thing from the heavy side, or the last thing back on. */
  private suggest(): Item | null {
    const { left, right } = this.weights;
    const heavy = downSide(left, right);
    if (!heavy) return null;
    const off = this.lastOff;
    const kind: ThingKind = off?.item.thing.kind ?? 'block';
    const match = this.items.find((i) => i.side === heavy && i.thing.kind === kind);
    if (off && off.from !== heavy && match) return match;
    if (off && !off.item.side) return off.item;
    return this.items.find((i) => i.side === heavy) ?? null;
  }

  private async balanced() {
    this.busy = true;
    await this.ctx.tw.wait(0.6);
    if (
      this.plan.mode !== 'mystery' &&
      this.plan.mode !== 'same' &&
      this.plan.mode !== 'share' &&
      this.plan.mode !== 'pair' &&
      this.plan.mode !== 'guess' &&
      this.plan.mode !== 'difference' &&
      this.plan.mode !== 'jar'
    ) {
      await this.ctx.say('seesaw.balanced');
      return this.won();
    }
    // How heavy is the box? The blocks tell us.
    this.hintItem = null;
    if (this.jar) {
      this.jar.level();
      this.wrongs = 0;
      await this.instructLine('weighit.before');
    } else if (this.plan.mode === 'guess') await this.instructLine('seesaw.pumpkin-answer');
    else if (this.plan.mode === 'difference') await this.instructLine('seesaw.difference-answer');
    else if (this.plan.mode === 'same') await this.instructLine('seesaw.alone');
    else if (this.plan.mode === 'pair') await this.instructLine('seesaw.round-alone');
    else if (this.plan.mode === 'share') await this.instructLine('seesaw.share-answer');
    else
      await this.instructLine(this.plan.boxes === 2 ? 'seesaw.each' : 'seesaw.how-many', {
        n: total(this.round.fixed),
      });
    this.showPads();
  }

  /** The three number pads; the things on the trays stay put and the spares on the grass fade away. */
  private showPads(values = numberChoices(this.ctx.rng, this.round.answer)) {
    this.pads = values.map((n) => {
      const pad = this.ctx.track(new Pad(n));
      onTap(pad, () => void this.answer(pad), { cooldown: 400 });
      pad.scale.set(0);
      this.ctx.stage.addChild(pad);
      void this.ctx.tw.to(pad.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
      return pad;
    });
    // The blocks have done their job: they stay put, and the spares on the grass fade away.
    for (const item of this.items) if (item.drag) item.drag.enabled = false;
    for (const item of this.items.filter(
      (i) => !i.side && !(this.plan.mode === 'guess' && this.round.prediction === undefined),
    ))
      void this.ctx.tw.to(item.node, { alpha: 0 }, { duration: 0.3 });
    this.layoutPads();
    this.busy = false;
  }

  /** Says the waiting instruction, if there is one. */
  private askNow() {
    if (!this.unsaid || this.finished) return false;
    this.dropAsk();
    void this.instructLine('seesaw.measure-pumpkin');
    return true;
  }

  private dropAsk() {
    this.quietAsk();
    this.unsaid = false;
  }

  /** Her move takes the waiting instruction's place: it is no longer said by itself, but the guide still says it. */
  private quietAsk() {
    this.unasked = false;
    this.askGen++;
  }

  /** Speaks an instruction, which becomes the one the guide repeats. */
  private instructLine(...args: Parameters<GameContext['instruct']>) {
    this.dropAsk();
    return this.ctx.instruct(...args);
  }

  /** The guide was tapped while the instruction waits behind her guess's echo: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  private async answer(pad: Pad) {
    if (this.jar) return this.jarAnswer(pad);
    if (this.busy || this.finished || !this.pads.length) return;
    this.busy = true;
    if (this.plan.mode === 'guess' && this.round.prediction === undefined) {
      this.round.prediction = pad.value;
      this.guessSign.text = `Guess: ${pad.value}`;
      this.clearPads();
      for (const item of this.items) if (item.drag) item.drag.enabled = true;
      // The echo of her guess starts and her blocks go on at once, the sign keeping the guess; the instruction waits
      // for the line, her first block or the guide (U7 R4).
      const said = this.ctx.say('seesaw.guessed', { guess: pad.value });
      this.busy = false;
      this.unasked = true;
      this.unsaid = true;
      const gen = this.askGen;
      void said.then(() => {
        if (gen === this.askGen) this.askNow();
      });
      return;
    }
    // Level 11 names only the box being weighed: the square box on the reading, the round box after.
    const pair = this.plan.mode === 'pair';
    const reading = this.round.phase === 'read';
    const boxes = this.items.filter(
      (i) => i.thing.kind === 'box' && (!pair || i.thing.shape === (reading ? 'square' : 'round')),
    );
    if (pad.value === this.round.answer) {
      pad.glowing = true;
      sfx.bell(8, 0.3);
      boxes.forEach((box) => {
        box.sign!.text = String(this.round.answer);
      });
      if (this.plan.mode === 'guess') {
        this.guessSign.text = `Guess: ${this.round.prediction}    Measured: ${this.round.answer}`;
        const comparison = predictionComparison(this.round.prediction!, this.round.answer);
        await this.ctx.say(`seesaw.guess-${comparison}`, {
          guess: this.round.prediction!,
          n: this.round.answer,
        });
      } else
        await this.ctx.say(
          this.plan.mode === 'difference'
            ? 'seesaw.difference-yes'
            : reading
              ? 'seesaw.pair-tag'
              : 'seesaw.box',
          { n: this.round.answer },
        );
      return this.won();
    }
    this.miss();
    const twins = this.plan.mode === 'mystery' && this.plan.boxes === 2;
    await this.ctx.say(twins ? 'seesaw.twins-hint' : 'seesaw.count-again', {
      n: total(this.round.fixed),
      each: this.round.answer,
    });
    await this.countBlocks(twins ? this.round.answer : 0);
    if ((this.plan.mode !== 'guess' && this.plan.mode !== 'difference') || this.wrongs >= 2)
      this.pads.find((p) => p.value === this.round.answer)!.glowing = true;
    this.busy = false;
  }

  /** The blocks on the tray bounce one at a time as the pet counts them (in groups of `each`, when set). */
  private async countBlocks(each = 0) {
    const blocks = this.items.filter((i) => i.side && i.thing.kind === 'block');
    for (let k = 0; k < blocks.length; k++) {
      void this.ctx.tw
        .to(blocks[k].node.scale, { x: 1.2, y: 1.2 }, { duration: 0.15 })
        .then(() => this.ctx.tw.to(blocks[k].node.scale, { x: 1, y: 1 }, { duration: 0.15 }));
      sfx.bell(5 + k, 0.2);
      await this.ctx.say('count', { n: each ? (k % each) + 1 : k + 1 });
    }
  }

  // ----- level 18, Weigh It (docs/definitions/seesaw-weigh-it.md) -----

  /** The jar's readings so far, on the sign: Before, her Guess, After. */
  private jarSign() {
    const jar = this.jar!;
    const n = this.round.answer;
    const parts = [`Before: ${n}`];
    if (jar.guess !== undefined && jar.step !== 'guess') parts.push(`Guess: ${jar.guess}`);
    if (jar.step === 'done') parts.push(`After: ${n}`);
    this.guessSign.text = parts.join('    ');
  }

  /** Before and After are read from the blocks; at the guess step every pad is a free choice, changeable until the sun. */
  private async jarAnswer(pad: Pad) {
    const jar = this.jar!;
    if (this.finished || !this.pads.length) return;
    if (jar.step === 'guess') {
      // The Before pads linger for a moment after the right one: only the guess pads, once out, take a guess.
      if (this.busy) return;
      const first = jar.guess === undefined;
      jar.pad(pad.value);
      sfx.tick();
      for (const p of this.pads) p.scale.set(p === pad ? 1.18 : 1);
      const echo = this.ctx.say('weighit.guessed', { guess: pad.value });
      if (!first) return;
      await echo;
      if (this.jar !== jar || jar.step !== 'guess') return;
      this.sun.visible = true;
      this.sun.scale.set(0);
      void this.ctx.tw.to(this.sun.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
      void this.instructLine('weighit.test');
      return;
    }
    if (this.busy) return;
    this.busy = true;
    const before = jar.step === 'before';
    const { result, scored } = jar.pad(pad.value);
    this.misses += scored.miss;
    this.hints += scored.hint;
    this.wrongs = jar.wrongs;
    if (result === 'wrong') {
      sfx.boing();
      await this.ctx.say(before ? 'weighit.count' : 'weighit.still');
      await this.countBlocks();
      this.busy = false;
      return;
    }
    if (result !== 'right') {
      this.busy = false;
      return;
    }
    pad.glowing = true;
    sfx.bell(8, 0.3);
    this.jarSign();
    if (before) {
      await this.ctx.tw.wait(0.5);
      this.clearPads();
      await this.instructLine('weighit.predict');
      this.showPads(guessChoices(this.round.answer));
      return;
    }
    const n = this.round.answer;
    await this.ctx.say('weighit.same', { n });
    await this.ctx.say(jar.guess === n ? 'weighit.guess-right' : 'weighit.guess-other', {
      guess: jar.guess ?? n,
      n,
    });
    return this.won();
  }

  /** The sun melts the ice over about a second and a half: the lid stays shut, and the beam and blocks do not move. */
  private async meltJar() {
    const jar = this.jar;
    if (!jar || this.busy || this.finished || !this.sun.visible || !jar.melt()) return;
    this.busy = true;
    sfx.sparkle();
    this.clearPads();
    this.jarSign();
    const item = this.items.find((i) => i.thing.kind === 'jar');
    if (item?.ice) {
      const water = jarIceArt(item.thing.cubes ?? 1, true);
      water.alpha = 0;
      item.ice.addChild(water);
      const solid = item.ice.children[0];
      void this.ctx.tw.to(solid, { alpha: 0 }, { duration: 1.5 });
      await this.ctx.tw.to(water, { alpha: 1 }, { duration: 1.5 });
    }
    void this.ctx.tw
      .to(this.sun.scale, { x: 0, y: 0 }, { duration: 0.25 })
      .then(() => (this.sun.visible = false));
    await this.ctx.say('weighit.melted');
    jar.melted();
    this.wrongs = 0;
    await this.instructLine('weighit.after');
    this.showPads();
  }

  /** The pause sheet's Show a hint at level 18, following the step; counted once per step. */
  private async jarHint() {
    const jar = this.jar;
    if (!jar || this.finished || this.lesson.on) return;
    const scored = jar.askHint();
    this.hints += scored.hint;
    if (jar.step === 'measure') await this.ctx.say('weighit.measure');
    else if (jar.step === 'before') await this.ctx.say('weighit.count');
    else if (jar.step === 'after') await this.ctx.say('weighit.still');
    else if (jar.step === 'guess') await this.ctx.say('weighit.hint-guess');
  }

  // ----- the pet's lesson (docs/definitions/pet-lessons.md) -----

  /** The lesson opens the level's first round, and any round "Show me how" asked for. */
  private lessonDue(): boolean {
    if (!(LESSON_LEVELS as readonly number[]).includes(this.ctx.level)) return false;
    return this.lesson.queued || (this.index === 0 && !!this.ctx.lesson && !this.lesson.played);
  }

  /**
   * The pause sheet's "Show me how": at once when the seesaw waits for her (this round's things go, the lesson plays, and
   * the same round is set out again), otherwise at the start of the next round. Never during a lesson.
   */
  showLesson() {
    if (this.finished || this.lesson.on || !(LESSON_LEVELS as readonly number[]).includes(this.ctx.level))
      return;
    this.lesson.queued = true;
    if (this.busy) return;
    this.busy = true;
    this.index--;
    void this.clear().then(() => this.nextRound());
  }

  /**
   * Show (Wheee!, lap and toddler) on the round's own board: the pet touches the empty end, the big friend hops on and the
   * little one goes up, then the big friend hops back to the grass. Three short lines.
   */
  private async showBounce() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    await this.ctx.teach?.(true);
    await this.ctx.say('seesawlesson.bounceWatch');
    const lifter = this.items.find((i) => !i.fixed);
    if (lifter) {
      lifter.critter?.poke();
      sfx.pop();
      lifter.side = other(this.round.fixedSide);
      lifter.settling = true;
      await this.ctx.tw.to(lifter.node, this.slotFor(lifter), { duration: 0.4, ease: ease.outBack });
      lifter.settling = false;
      sfx.giggle();
      for (const item of this.items) item.critter?.cheer();
      await this.ctx.say('seesawlesson.bounceUp');
      await this.ctx.tw.wait(0.3);
      lifter.side = null;
      lifter.settling = true;
      await this.ctx.tw.to(lifter.node, lifter.ground, { duration: 0.45, ease: ease.outBack });
      lifter.settling = false;
    }
    await this.ctx.say('seesawlesson.bounceYou');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /**
   * Levels 3 and 6, on two fixed boards of their own (`lessonRounds`). Guided (preschool, pre-K): the pet puts blocks on
   * one at a time, counting, until it is level (both sides weigh the same), then she levels the second board herself.
   * Explain (school, level 6): the pet thinks aloud (the heavier side goes down; level means the same weight, so the
   * blocks are the box's weight) and writes "box = 1 + 1 + 1 = 3"; on the second board it puts the first block on and
   * she finishes. Nothing in it is a miss or a hint.
   */
  private async teach() {
    const lesson = this.lesson;
    lesson.on = true;
    lesson.queued = false;
    lesson.played = true;
    const explain = lessonStyle(this.ctx.band) === 'explain';
    const box = this.ctx.level === MYSTERY_LESSON_LEVEL;
    const [watch, turn] = lessonRounds(this.ctx.level);
    await this.ctx.teach?.(true);

    this.lessonRound = watch;
    await this.setOut(watch);
    await this.ctx.say(explain ? 'seesawlesson.think' : box ? 'seesawlesson.watchBox' : 'seesawlesson.watch');
    await this.petBlocks(watch.answer);
    await this.ctx.tw.wait(0.5);
    sfx.bell(8, 0.3);
    if (box) this.markBox(watch.answer, explain);
    await this.ctx.say(explain ? 'seesawlesson.why' : box ? 'seesawlesson.levelBox' : 'seesawlesson.level', {
      n: watch.answer,
    });
    await this.ctx.tw.wait(0.5);
    await this.clear();
    this.guessSign.text = '';

    this.lessonRound = turn;
    await this.setOut(turn);
    if (explain) {
      await this.ctx.say('seesawlesson.faded');
      await this.petBlocks(1);
      await this.herBlocks('seesawlesson.fadedYou');
    } else {
      await this.ctx.say('seesawlesson.together');
      await this.herBlocks('seesawlesson.addBlocks');
    }
    await this.ctx.tw.wait(0.4);
    sfx.sparkle();
    this.ctx.pet.cheer();
    for (const item of this.items) item.critter?.cheer();
    if (box) this.markBox(turn.answer, explain);
    await this.ctx.say(
      explain ? 'seesawlesson.fadedYes' : box ? 'seesawlesson.levelBox' : 'seesawlesson.yes',
      {
        n: turn.answer,
      },
    );
    await this.ctx.tw.wait(0.5);
    await this.clear();
    this.guessSign.text = '';
    this.lessonRound = null;
    await this.ctx.say(explain ? 'seesawlesson.explainYou' : 'seesawlesson.you');
    await this.ctx.teach?.(false);
    lesson.on = false;
  }

  /** The level box shows its weight; at school the sign writes it as blocks added up. */
  private markBox(n: number, sentence: boolean) {
    for (const item of this.items) if (item.thing.kind === 'box' && item.sign) item.sign.text = String(n);
    if (sentence) this.guessSign.text = boxSentence(n);
  }

  /** The pet puts `n` blocks from the grass on the empty tray, one at a time, counting them. */
  private async petBlocks(n: number) {
    const side = other(this.round.fixedSide);
    for (let k = 0; k < n; k++) {
      const item = this.items.find((i) => !i.fixed && !i.side && i.thing.kind === 'block');
      if (!item) return;
      item.side = side;
      item.settling = true;
      await this.ctx.tw.to(item.node, this.slotFor(item), { duration: 0.45, ease: ease.outQuad });
      item.settling = false;
      sfx.clunk();
      await this.ctx.say('count', { n: this.items.filter((i) => i.side === side).length });
      await this.ctx.tw.wait(0.2);
    }
  }

  /** Her step: she drags the blocks on until the seesaw is level (`lessonDrop`). Never counted. */
  private herBlocks(line: Parameters<GameContext['instruct']>[0]): Promise<void> {
    return new Promise<void>((done) => {
      const lesson = this.lesson;
      lesson.wait = true;
      lesson.idle = 0;
      lesson.done = done;
      void this.ctx.instruct(line);
    });
  }

  /**
   * A drop during a lesson. In her step a block on the empty tray goes on and is counted, and the step ends when it is
   * level; anywhere else it goes back to the grass. Outside her step nothing moves.
   */
  private lessonDrop(item: Item, x: number, y: number): boolean {
    const lesson = this.lesson;
    if (!lesson.wait) return false;
    lesson.idle = 0;
    const side = other(this.round.fixedSide);
    if (this.trayAt(x, y) !== side) {
      item.side = null;
      if (item.drag) item.drag.home = item.ground;
      return false;
    }
    if (item.side !== side) {
      item.side = side;
      sfx.clunk();
      this.hintItem = null;
      void this.ctx.say('count', { n: this.items.filter((i) => i.side === side).length });
    }
    this.settle(item);
    const on = total(this.items.filter((i) => i.side === side).map((i) => i.thing));
    if (weigh(total(this.round.fixed), on) === 'level') {
      lesson.wait = false;
      this.hintItem = null;
      for (const i of this.items) if (i.drag) i.drag.enabled = false;
      const done = lesson.done;
      lesson.done = null;
      done?.();
    }
    return true;
  }

  private rank(item: Item) {
    return this.items.filter((i) => i.thing.weight < item.thing.weight).length;
  }

  private toShelf(item: Item, slot: number): boolean {
    if (slot !== this.rank(item)) {
      this.miss();
      if (this.wrongs >= 2) this.hintItem = item;
      void this.ctx.say('seesaw.sort-hint');
      if (item.side) this.takeOff(item);
      return false;
    }
    item.side = null;
    item.shelf = slot;
    item.drag!.enabled = false;
    this.hintItem = null;
    item.node.position.set(this.shelves[slot].x, this.shelves[slot].y - 55);
    sfx.clunk();
    if (this.items.every((i) => i.shelf !== undefined)) void this.won();
    return true;
  }

  private clearPads() {
    for (const pad of this.pads) {
      this.ctx.untrack(pad);
      pad.destroy({ children: true });
    }
    this.pads = [];
  }

  private toWagon(item: Item): boolean {
    if (item.thing.weight !== this.round.answer) {
      this.miss();
      void this.ctx.say('seesaw.not-heaviest');
      if (item.side) this.takeOff(item);
      return false;
    }
    this.busy = true;
    if (item.side) item.side = null;
    item.inWagon = true;
    item.drag!.enabled = false;
    void this.ctx.tw.to(
      item.node,
      { x: this.wagon.x, y: this.wagon.y - 66 },
      { duration: 0.2, ease: ease.outQuad },
    );
    sfx.clunk();
    void this.ctx.say('seesaw.heaviest-yes').then(() => this.won());
    return true;
  }

  private async won() {
    this.busy = true;
    this.ctx.pet.cheer();
    for (const item of this.items) item.critter?.cheer();
    sfx.sparkle();
    const top = this.pivot;
    this.ctx.particles.burst(top.x, top.y - 120, {
      kind: 'star',
      colors: [0xffd54a, 0xffffff],
      count: 14,
      speed: [120, 300],
      gravity: 0,
      life: [0.5, 0.9],
    });
    await this.ctx.tw.wait(1.4);
    await this.clear();
    if (this.index + 1 >= this.rounds.length) return this.finale();
    void this.nextRound();
  }

  /** Everyone and everything hops off and away. */
  private async clear() {
    const gone = [...this.items];
    this.items = [];
    for (const pad of this.pads) {
      this.ctx.untrack(pad);
      pad.destroy({ children: true });
    }
    this.pads = [];
    await Promise.all(
      gone.map(async (item) => {
        item.drag?.destroy();
        this.ctx.tw.kill(item.node);
        await this.ctx.tw.to(item.node, { alpha: 0 }, { duration: 0.3 });
        if (item.critter) this.ctx.untrack(item.critter);
        item.node.destroy({ children: true });
      }),
    );
  }

  private async finale() {
    this.dropAsk();
    this.finished = true;
    const colors = RAINBOW.map((c) => swatch[c].fill);
    this.ctx.particles.burst(this.view.w / 2, this.view.h * 0.3, {
      kind: 'confetti',
      colors,
      count: 60,
      speed: [200, 600],
      gravity: 600,
      life: [1.2, 2],
    });
    sfx.tada();
    await this.ctx.say('seesaw.done');
    await this.ctx.tw.wait(0.6);
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [...this.observations].map((seen) => entryId('seesaw-balance', seen)),
    });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SeesawBalance(ctx);
