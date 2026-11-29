import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS, type CritterSpec } from '../../art/critter';
import type { CompanionRig } from '../../creatures/companion';
import { cream, ink, RAINBOW, shadow, swatch, wood, type ColorName } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { musicNote } from '../../art/shapes';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { HoldButton, RoundButton } from '../../ui/buttons';
import { againIcon, arrowIcon } from '../../ui/icons';
import { WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { WalkScenery, WALK_BACKDROPS } from './walk-art';
import {
  LEVELS,
  HAND_COLORS,
  HAND_MITTEN,
  type Hand,
  danceSeconds,
  saysFrame,
  type SaysFrame,
  makeTurns,
  beatsFor,
  cueWord,
  MOVE_CUES,
  MOVE_WORDS,
  shouldNudge,
  stickerRecipe,
  planFor,
  SCENE_EXTRAS,
  pickScene,
  SCENES,
  STATUE_LINES,
  statuePose,
  STYLE_LINES,
  TUNES,
  CHANT_LINES,
  CHANT_STEPS,
  CHANT_WORDS,
  petGrow,
  saysLayout,
  wrongName,
  ONCE_MORE_MODES,
  ruleAnswer,
  CLAP_LOUDNESS,
  STOMP_TIPTOE_STRETCH,
  WIGGLE_TEMPO,
  type Dance,
  type Segment,
  petDances,
  segmentAt,
  type Scene,
  type Move,
  type SaysPlan,
  type Turn,
  CARD_PICTURES,
  cardBody,
  cardLayout,
  type CardMove,
} from './logic';

/** The pip's mittens at rest, for the hub icon and the stickers, which keep the original drawing. */
const PIP_REST = { left: { x: -128, y: -95 }, right: { x: 128, y: -95 } };

const drawMitten = (g: Graphics, sw: { fill: number; line: number }) =>
  g
    .circle(0, 0, 27)
    .fill(sw.fill)
    .stroke({ width: 6, color: sw.line })
    .circle(-9, -10, 7)
    .fill({ color: 0xffffff, alpha: 0.35 });
const mitten = (sw: { fill: number; line: number }) => drawMitten(new Graphics(), sw);

/** This hand's glow: a ring round a mitten, shown on the one hand the turn asks for. */
const glowRing = () => {
  const g = new Graphics().circle(0, 0, 44).stroke({ width: 9, color: swatch.yellow.light, alpha: 0.95 });
  g.circle(0, 0, 54).stroke({ width: 5, color: 0xffffff, alpha: 0.6 });
  g.visible = false;
  return g;
};

/**
 * Your turn!'s move card: a tiny round friend in the pet's color with its two mittens in the move's pose, and a mark for
 * a move the pose alone does not show (a clap's burst, a hop's arc, a spin's loop, a wiggle's lines, a stomp's ground).
 */
function moveCard(move: CardMove, sw: { fill: number; line: number }, size: number): Container {
  const c = new Container();
  const g = new Graphics();
  const r = size / 2;
  // The whole card answers a touch, its shadow and corners too.
  c.hitArea = new Rectangle(-r, -r, size + 4, size + 8);
  g.roundRect(-r + 4, -r + 8, size, size, 26).fill({ color: shadow, alpha: 0.18 });
  g.roundRect(-r, -r, size, size, 26).fill(cream).stroke({ width: 6, color: sw.line });
  c.addChild(g);
  const pic = new Graphics();
  const p = CARD_PICTURES[move];
  const box = cardBody();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const line = { width: 6, color: ink, alpha: 0.75, cap: 'round' as const };
  // An arc on its own stroke, from its start (`arc` would otherwise join the previous point).
  const arc = (x: number, y: number, r: number, a0: number, a1: number) =>
    pic
      .moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0))
      .arc(x, y, r, a0, a1)
      .stroke(line);
  // The mark behind the body.
  switch (p.mark) {
    case 'stomp':
      pic.moveTo(-72, 12).lineTo(72, 12).stroke(line);
      for (const x of [-58, 58])
        pic
          .moveTo(x, 4)
          .lineTo(x + Math.sign(x) * 14, -10)
          .stroke(line);
      break;
    case 'hop':
      pic.moveTo(-40, 22).lineTo(40, 22).stroke(line);
      pic.moveTo(-22, 34).lineTo(22, 34).stroke(line);
      break;
    case 'spin': {
      // A loop round the body with an arrowhead at its end.
      const r = 76;
      const end = { x: cx + r * Math.cos(1.9), y: cy + r * Math.sin(1.9) };
      arc(cx, cy, r, -2.6, 1.9);
      pic
        .poly([end.x - 12, end.y - 2, end.x + 8, end.y - 14, end.x + 6, end.y + 10])
        .fill({ color: ink, alpha: 0.75 });
      break;
    }
    case 'wiggle':
      for (const k of [-1, 1]) {
        const x = cx + k * 72;
        pic
          .moveTo(x, cy - 30)
          .lineTo(x + 10 * k, cy - 15)
          .lineTo(x, cy)
          .lineTo(x + 10 * k, cy + 15)
          .lineTo(x, cy + 30)
          .stroke(line);
      }
      break;
  }
  pic
    .ellipse(cx, cy, box.width / 2, box.height / 2)
    .fill(sw.fill)
    .stroke({ width: 5, color: sw.line });
  // Eyes, open unless the mittens cover them, and a nose.
  if (move !== 'peekaboo') for (const x of [-17, 17]) pic.circle(x, -84, 6).fill(ink);
  pic.circle(0, -74, 5).fill({ color: ink, alpha: 0.6 });
  for (const m of [p.left, p.right])
    pic.circle(m.x, m.y, 18).fill(sw.fill).stroke({ width: 5, color: sw.line });
  // The mark over the mittens.
  const clapAt = { x: (p.left.x + p.right.x) / 2, y: (p.left.y + p.right.y) / 2 };
  if (p.mark === 'clap' || p.mark === 'pat') {
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + ((k - 2) * Math.PI) / 7;
      const r0 = 28;
      const r1 = p.mark === 'clap' ? 46 : 38;
      pic
        .moveTo(clapAt.x + r0 * Math.cos(a), clapAt.y + r0 * Math.sin(a))
        .lineTo(clapAt.x + r1 * Math.cos(a), clapAt.y + r1 * Math.sin(a))
        .stroke(line);
    }
    // Pat-a-cake adds a little cake under the hands.
    if (p.mark === 'pat')
      pic
        .roundRect(clapAt.x - 20, cy + 30, 40, 20, 6)
        .fill(swatch.pink.fill)
        .stroke({ width: 4, color: swatch.pink.line });
  }
  if (move === 'wave') arc(p.right.x, p.right.y, 32, -2.2, -0.9);
  // Fit the picture (about 200 units across and 225 tall) into the card.
  const k = (size * 0.86) / 225;
  pic.scale.set(k);
  // The picture runs from about 190 above the feet (hands up) to 35 below (a stomp's ground): centre that span.
  pic.position.set(0, 78 * k);
  c.addChild(pic);
  return c;
}

/** The big pet with two mitten hands riding on its body, so they hop and squash with it. */
class Mover<P extends Container & { attach(child: Container): void }> extends Container {
  readonly left: Graphics;
  readonly right: Graphics;

  constructor(
    readonly pet: P,
    sw: { fill: number; line: number },
    rest: { left: { x: number; y: number }; right: { x: number; y: number } },
  ) {
    super();
    this.left = mitten(sw);
    this.right = mitten(sw);
    this.left.position.copyFrom(rest.left);
    this.right.position.copyFrom(rest.right);
    this.pet.attach(this.left);
    this.pet.attach(this.right);
    this.addChild(this.pet);
  }
}

const pipMover = (spec: CritterSpec) => {
  const pet = new Critter(spec);
  return new Mover(pet, pet.sw, PIP_REST);
};

/** Opposite day's sign: a sun on a sky disk (copy me), or a moon on a night disk (do the opposite). */
function drawSign(g: Graphics, sign: 'sun' | 'moon') {
  g.clear();
  if (sign === 'sun') {
    g.circle(0, 0, 58).fill(swatch.blue.light).stroke({ width: 6, color: swatch.yellow.line });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30)
        .lineTo(Math.cos(a) * 46, Math.sin(a) * 46)
        .stroke({ width: 7, color: swatch.yellow.line, cap: 'round' });
    }
    g.circle(0, 0, 24).fill(swatch.yellow.fill);
  } else {
    g.circle(0, 0, 58).fill(swatch.purple.line).stroke({ width: 6, color: swatch.yellow.light });
    g.circle(-4, 0, 32).fill(swatch.yellow.light);
    g.circle(12, -10, 28).fill(swatch.purple.line);
    g.star(26, 22, 5, 8, 3.5).fill(swatch.yellow.light);
  }
  return g;
}

/** How long the "once more" button is held before it replays the turn: long enough that a small hand's tap does nothing. */
const ONCE_MORE_HOLD = 0.5;

class PetSays implements Game {
  readonly plan: SaysPlan;
  readonly turns: Turn[];
  readonly mover: Mover<CompanionRig>;
  /** Where the mittens go on this friend. */
  readonly frame: SaysFrame;
  /** How much larger than pip-size this friend stands: a long, low river or glider is grown to fill the room the pip took. */
  private readonly grow: number;
  /** The middle of the friend's picture, in its own units, so a long friend stands centred. */
  private readonly middle: number;
  readonly next = new RoundButton(arrowIcon(1, 0xffffff), swatch.green, 62, () => void this.advance());
  /** The rule levels' held "once more" button (decision 2): it replays the turn, and a turn replayed with it counts one hint. */
  readonly onceMore: HoldButton | null;
  /** This hand: the ring that lights the hand a turn asks for. */
  private readonly glows: Partial<Record<Hand, Graphics>> = {};
  private mirrorTold = false;
  /** Opposite day: the sun or the moon, at the top of the scene. */
  readonly sign = new Graphics();
  /** Holds the sign at its size above the pet; the sign inside it flips. */
  private readonly signBox = new Container();
  /** The friend's own drawn size, which `saysLayout` scales to the view. */
  private readonly size: { width: number; height: number };
  /** Where the pet's feet stand on the current view. */
  private feet = 0;
  /** The arrow first reveals the opposite on a moon or named opposite turn, then goes on. */
  revealDue = false;
  /** Turns replayed with "once more", each counted once. */
  private readonly replayed = new Set<number>();
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** Freeze dance: the music is playing. */
  dancing = false;

  private readonly backdrop: Backdrop;
  /** This round's place, by seed. */
  readonly scene: Scene;
  /** What the scene adds over its sky and hills, redrawn on resize. */
  private readonly extras = new Graphics();
  private readonly walkScenery: WalkScenery | null;
  private readonly notes = new Container();
  private idle = 0;
  private nudged = false;
  /** Pat the pet: moves she has brought out so far. */
  patted = 0;
  /** Your turn!: the cards on offer now, and the box that holds them. */
  cards: { move: CardMove; card: Container }[] = [];
  private readonly cardBox = new Container();
  /** The friend's colors, which the cards' small pictures share. */
  private readonly sw: { fill: number; line: number };
  private cardSize = 140;
  private cardAt: { x: number; y: number }[] = [];
  /** Your turn!: picks she has made this round. */
  picked = 0;
  private lastDance = 0;
  private beat = 0;
  private beatIn = 0;
  private danceLeft = 0;
  /** Quiet dance: seconds into this dance, and which stretch is playing. */
  private elapsed = 0;
  private segment = -1;
  /** "Pet says": "do this" has been explained this round. */
  private thisTold = false;
  /** Opposite day: the moon's rule has been said this round. */
  private mooned = false;
  /** Opposite day: which sign is showing. */
  private signShown: 'sun' | 'moon' = 'sun';

  constructor(private readonly ctx: GameContext) {
    this.plan = planFor(ctx.level);
    this.turns = makeTurns(this.plan, ctx.rng);
    // Drawn after the turns, so a seed deals the same moves it always has.
    this.scene = pickScene(ctx.rng);
    const firstStop = this.turns[0]?.stop;
    this.backdrop = ctx.track(
      new Backdrop(firstStop ? WALK_BACKDROPS[firstStop.place] : SCENES[this.scene], ctx.view),
    );
    this.extras.eventMode = 'none';
    this.backdrop.addChild(this.extras);
    this.walkScenery = firstStop ? new WalkScenery(firstStop, ctx.view) : null;
    if (this.walkScenery) this.backdrop.addChild(this.walkScenery);
    const star = ctx.companion();
    const b = star.getLocalBounds();
    this.grow = petGrow(b);
    this.middle = b.x + b.width / 2;
    this.size = { width: b.width, height: b.height };
    this.frame = saysFrame((p) => star.partPoints(p), star.bodyBounds());
    this.sw = swatch[star.color as ColorName];
    this.mover = new Mover(star, this.sw, this.frame.rest);
    // The mittens stay the pip's size however large the friend stands.
    for (const m of [this.mover.left, this.mover.right]) m.scale.set(1 / this.grow);
    if (this.plan.mode === 'hand') {
      // Blue on the left, red on the right: the hands are told apart by color, never by side alone.
      for (const side of ['left', 'right'] as const) {
        const m = this.mover[HAND_MITTEN[side]];
        m.clear();
        drawMitten(m, swatch[HAND_COLORS[side]]);
        m.addChild((this.glows[side] = glowRing()));
      }
    }
    ctx.track(star);
    star.hitArea = star.touchArea(40);
    // A pat brings the next move, so a pat just after a move ends must not be swallowed.
    onTap(this.mover.pet, () => void this.again(), { cooldown: this.plan.mode === 'pat' ? 250 : 500 });
    // Level 13 (lap only): a touch anywhere in the meadow is the pat, as a touch on the pet is.
    if (this.plan.mode === 'pat') onTap(this.backdrop, () => void this.again(), { cooldown: 250 });
    this.next.visible = false;
    this.notes.eventMode = 'none';
    this.onceMore = ONCE_MORE_MODES.includes(this.plan.mode)
      ? ctx.track(
          new HoldButton(againIcon(0xffffff), swatch.orange, 52, ONCE_MORE_HOLD, () => void this.replay()),
        )
      : null;
    if (this.onceMore) this.onceMore.visible = false;
    this.signBox.eventMode = 'none';
    this.signBox.visible = this.plan.mode === 'opposite';
    this.signBox.addChild(this.sign);
    if (this.signBox.visible) drawSign(this.sign, 'sun');
    ctx.stage.addChild(this.backdrop, this.notes, this.mover, this.signBox, this.next);
    if (this.onceMore) ctx.stage.addChild(this.onceMore);
    if (this.plan.mode === 'pick') ctx.stage.addChild(this.cardBox);
    // The big pet is the star, so the corner guide steps out; tapping the big pet shows the move again.
    ctx.pet.visible = false;
  }

  get turn(): Turn | undefined {
    return this.turns[this.index];
  }

  start() {
    void this.intro();
  }

  resize(v: View) {
    const l = saysLayout(v, this.size, this.grow);
    const s = l.s;
    this.feet = l.feet;
    this.backdrop.resize(v);
    this.drawExtras(v);
    this.mover.scale.set(Math.sign(this.mover.scale.x || 1) * s, s);
    this.mover.position.set(v.w / 2 - this.middle * s, l.feet);
    this.next.position.set(l.next.x, l.next.y);
    this.onceMore?.position.set(l.onceMore.x, l.onceMore.y);
    // Big, just above the pet's head (clear of its raised mittens), so it reads as the pet's sign and not the sky's sun.
    this.signBox.scale.set(l.sign.k);
    this.signBox.position.set(l.sign.x, l.sign.y);
    if (this.plan.mode === 'pick') {
      const cards = cardLayout(v, l, this.size);
      const rebuild = cards.size !== this.cardSize;
      this.cardSize = cards.size;
      this.cardAt = cards.at;
      if (rebuild && this.cards.length)
        void this.dealCards(
          this.cards.map((c) => c.move),
          false,
        );
      this.cards.forEach(({ card }, i) => card.position.copyFrom(this.cardAt[i]));
    }
  }

  update(dt: number) {
    if (!this.busy && !this.finished) this.idle += dt;
    if (!this.nudged && shouldNudge(this.idle, this.busy, this.finished)) {
      this.nudged = true;
      if (this.plan.mode === 'pick') {
        void this.ctx.say('says.pick-again');
        for (const { card } of this.cards)
          void this.ctx.tw
            .to(card, { rotation: 0.1 }, { duration: 0.25 })
            .then(() => this.ctx.tw.to(card, { rotation: 0 }, { duration: 0.25 }));
        return;
      }
      if (this.plan.mode === 'pat') {
        // No arrow here: the pet itself asks for a pat.
        this.mover.pet.poke(true);
        void this.ctx.say('says.pat-again');
        return;
      }
      void this.ctx.say('says.next');
      void this.ctx.tw
        .to(this.next, { rotation: 0.12 }, { duration: 0.3 })
        .then(() => this.ctx.tw.to(this.next, { rotation: 0 }, { duration: 0.3 }));
    }
    if (!this.dancing || !this.turn?.dance) return;
    if (this.turn.segments) return this.quietBeat(dt, this.turn.dance, this.turn.segments);
    const dance = this.turn.dance;
    const tune = TUNES[dance.tune];
    this.danceLeft -= dt;
    this.beatIn -= dt;
    if (this.beatIn <= 0) {
      this.beatIn = tune.beat;
      const step = tune.steps[this.beat % tune.steps.length];
      sfx.marimba(step, 0.4);
      this.danceBeat(dance, this.beat, tune.beat);
      if (this.beat % 2 === 0) this.floatNote(step);
      this.beat++;
    }
    if (this.danceLeft <= 0) void this.freeze();
  }

  /**
   * Quiet dance (level 7): in the quiet the pet dances to a soft tick; when the music plays it stops where it is and
   * stands still, and "Music! Freeze!" is said whatever she does. When the song ends the pet holds still for the arrow.
   */
  private quietBeat(dt: number, dance: Dance, segments: Segment[]) {
    const tune = TUNES[dance.tune];
    // A long frame (a tab coming back) steps a little at a time, so no stretch, and no freeze, is skipped.
    this.elapsed += Math.min(dt, 0.25);
    const at = segmentAt(segments, this.elapsed);
    if (at !== this.segment) {
      this.segment = at;
      this.beatIn = 0;
      if (at >= segments.length) {
        this.dancing = false;
        this.ready();
        return;
      }
      if (petDances(segments[at].kind)) {
        this.mover.pet.alive = true;
        this.mover.pet.setMood('happy');
        void this.ctx.instruct('says.quiet.go');
      } else {
        this.stillHere();
        // The ask has turned around, so it is the instruction: the guide and caption say "Freeze!" while the music plays.
        void this.ctx.instruct('says.music');
      }
    }
    this.beatIn -= dt;
    if (this.beatIn > 0) return;
    this.beatIn = tune.beat;
    if (petDances(segments[at].kind)) {
      sfx.tick();
      this.danceBeat(dance, this.beat, tune.beat);
    } else {
      const step = tune.steps[this.beat % tune.steps.length];
      sfx.marimba(step, 0.4);
      if (this.beat % 2 === 0) this.floatNote(step);
    }
    this.beat++;
  }

  /** Stops the pet just where it is, mid-dance: no tween runs on, and it stops breathing and blinking. */
  private stillHere() {
    for (const o of [this.mover.left, this.mover.right, this.mover, this.mover.scale]) this.ctx.tw.kill(o);
    this.mover.rotation = 0;
    // A twirl caught mid-turn would stand squashed thin; face front at full width, as `freeze` does.
    const s = Math.abs(this.mover.scale.y);
    this.mover.scale.set(s, s);
    this.mover.pet.setMood('surprised');
    this.mover.pet.alive = false;
    sfx.squeak(9);
  }

  /** One beat of the pet's dance, in this dance's style. */
  private danceBeat(dance: Dance, k: number, beat: number) {
    const f = this.frame;
    const pet = this.mover.pet;
    const odd = k % 2 === 1;
    const move = (l: { x: number; y: number }, r: { x: number; y: number }) =>
      void this.hands(l, r, Math.min(0.18, beat * 0.7));
    switch (dance.style) {
      case 'bounce':
        // A hop every other beat, as the first freeze dance did, so the bounce never jitters.
        if (!odd) pet.hop(0.45);
        this.mover.rotation = (odd ? 1 : -1) * 0.08;
        move(
          { x: f.rest.left.x, y: f.rest.left.y - (odd ? 0 : 30) },
          { x: f.rest.right.x, y: f.rest.right.y - (odd ? 30 : 0) },
        );
        break;
      case 'sway':
        void this.ctx.tw.to(
          this.mover,
          { rotation: (odd ? 1 : -1) * 0.14 },
          { duration: beat * 0.9, ease: ease.inOutSine },
        );
        move(f.up.left, f.up.right);
        break;
      case 'twirl': {
        // Every other beat the pet turns to face the other way, like the spin move.
        if (!odd) {
          const s = Math.abs(this.mover.scale.x);
          void this.ctx.tw.to(
            this.mover.scale,
            { x: k % 4 === 0 ? -s : s },
            { duration: beat * 1.6, ease: ease.inOutSine },
          );
        }
        move(f.up.left, f.up.right);
        break;
      }
      case 'shimmy':
        this.mover.rotation = (odd ? 1 : -1) * 0.05;
        move(
          { x: f.rest.left.x, y: f.rest.left.y + (odd ? 14 : -14) },
          { x: f.rest.right.x, y: f.rest.right.y + (odd ? -14 : 14) },
        );
        break;
      case 'robot':
        // Stiff, square moves: one arm up, then the other, with no lean.
        this.mover.rotation = 0;
        if (k % 4 === 0) pet.hop(0.2);
        move(
          odd ? f.rest.left : { x: f.rest.left.x - 20, y: f.up.left.y + 40 },
          odd ? { x: f.rest.right.x + 20, y: f.up.right.y + 40 } : f.rest.right,
        );
        break;
    }
  }

  /** The scene's extras: a moon and stars, a window and a rug, snowflakes, or waves. */
  private drawExtras(v: View) {
    if (this.walkScenery) {
      this.walkScenery.resize(v);
      return;
    }
    const g = this.extras.clear();
    const ground = v.h * SCENES[this.scene].horizon;
    const rng = new Rng(SCENES[this.scene].seed ?? 1);
    for (const extra of SCENE_EXTRAS[this.scene]) {
      switch (extra) {
        case 'stars':
          for (let i = 0; i < 18; i++)
            g.star(
              rng.range(20, v.w - 20),
              rng.range(20, ground * 0.5),
              5,
              rng.range(4, 8),
              rng.range(2, 3),
            ).fill(swatch.yellow.light);
          break;
        case 'moon':
          g.circle(Math.max(200, v.w * 0.8), 130, 52).fill(swatch.yellow.light);
          g.circle(Math.max(200, v.w * 0.8) + 24, 116, 46).fill({ color: swatch.purple.line, alpha: 0.9 });
          break;
        case 'window': {
          // Top right, clear of the home and help buttons on the left.
          const w = Math.min(260, v.w * 0.3);
          const h = Math.min(200, ground * 0.45);
          const x = Math.min(v.w - w - 36, v.w * 0.78 - w / 2);
          const y = Math.max(30, ground * 0.18);
          g.roundRect(x - 12, y - 12, w + 24, h + 24, 10).fill(wood.fill);
          g.rect(x, y, w, h).fill(swatch.blue.light);
          g.rect(x + w / 2 - 5, y, 10, h).fill(wood.fill);
          g.rect(x, y + h / 2 - 5, w, 10).fill(wood.fill);
          break;
        }
        case 'rug':
          g.ellipse(v.w / 2, this.feet + 6, Math.min(360, v.w * 0.42), 34).fill(swatch.red.light);
          g.ellipse(v.w / 2, this.feet + 6, Math.min(300, v.w * 0.34), 22).fill(swatch.pink.light);
          break;
        case 'flakes':
          for (let i = 0; i < 26; i++)
            g.circle(rng.range(10, v.w - 10), rng.range(10, v.h - 10), rng.range(3, 7)).fill({
              color: 0xffffff,
              alpha: 0.85,
            });
          break;
        case 'waves':
          for (let i = 0; i < 7; i++) {
            const y = ground - 70 + (i % 3) * 18;
            const x = rng.range(0, v.w);
            g.moveTo(x - 28, y)
              .quadraticCurveTo(x - 14, y - 10, x, y)
              .quadraticCurveTo(x + 14, y - 10, x + 28, y)
              .stroke({ width: 4, color: 0xffffff, alpha: 0.8 });
          }
          break;
      }
    }
  }

  /** The ghost finger on the how-to card: the grown-up's green arrow, tapped once the pet has finished its move (or its dance and freeze). */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.plan.mode === 'pick') {
      const first = this.cards[0];
      return this.busy || this.finished || !first ? null : { tap: { on: first.card } };
    }
    if (this.plan.mode === 'pat')
      return this.busy || this.finished
        ? null
        : { tap: { on: this.mover.pet, x: this.mover.pet.touch.x, y: this.mover.pet.touch.y } };
    return this.busy || this.finished || this.dancing || !this.next.visible
      ? null
      : { tap: { on: this.next } };
  }

  destroy() {
    this.dancing = false;
    this.ctx.pet.visible = true;
  }

  private async intro() {
    const lines: Record<SaysPlan['mode'], LineId> = {
      copy: 'says.copy',
      body: 'says.body',
      pairs: 'says.pairs',
      says: 'says.rule',
      'says-opposite': 'says.opp.named',
      freeze: 'says.freeze',
      opposite: 'says.opp.intro',
      quiet: 'says.quiet',
      walk: 'says.walk.intro',
      pat: 'says.pat',
      pick: 'says.pick',
      hand: 'says.hand',
    };
    if (this.plan.mode === 'pick') {
      // She leads: the cards come with the instruction, and the pet waits for her pick.
      this.index = 0;
      void this.dealCards(this.turn?.offer ?? []);
      await this.ctx.instruct(lines.pick);
      return;
    }
    if (this.plan.mode === 'pat') {
      // The pet waits to be patted; the first move comes with her first touch.
      this.busy = false;
      this.idle = 0;
      await this.ctx.instruct(lines.pat);
      return;
    }
    const oppositeIntros = {
      first: 'says.opp.intro',
      more: 'says.opp.more',
      switching: 'says.opp.switching',
    } as const;
    await this.ctx.say(this.plan.opposites ? oppositeIntros[this.plan.opposites] : lines[this.plan.mode]);
    await this.advance(true);
  }

  /** The grown-up's arrow: on to the next move, or the end of the round. */
  private async advance(first = false) {
    if (!first && (this.busy || this.finished)) return;
    this.busy = true;
    this.idle = 0;
    this.next.rotation = 0;
    this.ctx.tw.kill(this.next);
    this.next.visible = false;
    this.hideOnceMore();
    if (this.revealDue && !first) return this.reveal();
    if ((this.plan.mode === 'freeze' || this.plan.mode === 'quiet') && !first) this.unfreeze();
    this.index++;
    if (!this.turn) return this.finale();
    if (this.turn.stop) this.walkScenery?.show(this.turn.stop);
    await this.show(this.turn);
  }

  /** Tapping the pet shows the move again (not in a dance level, where the arrow starts the next dance). */
  private async again() {
    if (this.plan.mode === 'pick') {
      // The cards choose the move here; a tap on the pet just squishes it.
      this.mover.pet.poke(true);
      return;
    }
    if (this.plan.mode === 'pat') {
      // A pat brings the next move; a pat during a move only squishes the pet, and is not saved up for later.
      if (this.busy || this.finished) this.mover.pet.poke(true);
      else await this.advance();
      return;
    }
    if (
      this.busy ||
      this.finished ||
      !this.turn ||
      this.plan.mode === 'freeze' ||
      this.plan.mode === 'quiet'
    ) {
      this.mover.pet.poke(true);
      return;
    }
    this.busy = true;
    this.idle = 0;
    this.next.rotation = 0;
    this.ctx.tw.kill(this.next);
    this.next.visible = false;
    this.hideOnceMore();
    await this.show(this.turn);
  }

  /** The held "once more": the turn again, counted as one hint the first time for each turn. Never spoken as a failure. */
  async replay() {
    if (this.busy || this.finished || !this.turn) return;
    if (!this.replayed.has(this.index)) {
      this.replayed.add(this.index);
      this.hints++;
    }
    await this.again();
  }

  private hideOnceMore() {
    if (this.onceMore) this.onceMore.visible = false;
  }

  /** After the arrow, the pet shows the opposite for the grown-up to check. */
  private async reveal() {
    this.revealDue = false;
    const answer = ruleAnswer(this.turn!, this.plan.mode);
    if (answer !== 'still') {
      await this.ctx.say('says.opp.reveal', { move: MOVE_WORDS[answer] });
      await this.perform(answer);
    }
    this.ready();
  }

  /** Turns the sign over to the sun or the moon, with a flip. */
  private async flipSign(to: 'sun' | 'moon') {
    sfx.whoosh();
    await this.ctx.tw.to(this.sign.scale, { x: 0 }, { duration: 0.18, ease: ease.inOutSine });
    drawSign(this.sign, to);
    await this.ctx.tw.to(this.sign.scale, { x: 1 }, { duration: 0.18, ease: ease.inOutSine });
  }

  private async show(turn: Turn) {
    const [first, second] = turn.moves;
    switch (this.plan.mode) {
      case 'body':
        if (turn.chant) {
          await this.chant(turn.chant);
          break;
        }
        void this.ctx.instruct(MOVE_CUES[first].line);
        await this.perform(first);
        break;
      case 'copy':
        void this.ctx.instruct(MOVE_CUES[first].line);
        await this.perform(first);
        break;
      case 'walk':
        await this.ctx.instruct(turn.stop!.line);
        await this.perform(first);
        break;
      case 'pairs': {
        const [c1, c2] = turn.counts ?? [];
        await this.ctx.instruct('says.pair', { first: cueWord(first, c1), second: cueWord(second, c2) });
        await this.perform(first, c1);
        await this.ctx.tw.wait(0.3);
        await this.perform(second, c2);
        break;
      }
      case 'says':
      case 'says-opposite': {
        // The pet moves either way, to tempt; the words decide whether we move too.
        const cue = turn.cue ?? (turn.says ? 'says' : 'plain');
        const move = MOVE_WORDS[first];
        const who = wrongName(turn.who ?? 0, [voice.pet, this.ctx.childName]);
        if (cue === 'this' && !this.thisTold) {
          this.thisTold = true;
          await this.ctx.say('says.this-rule');
        }
        const asks = {
          says: 'says.says',
          this: 'says.this',
          plain: 'says.trick',
          name: 'says.name',
          that: 'says.that',
        } as const;
        await this.ctx.instruct(asks[cue], { move, who });
        await this.perform(first);
        if (ruleAnswer(turn, this.plan.mode) === 'still') {
          this.mover.pet.setMood('surprised', 1.5);
          sfx.giggle();
          const reveals = {
            plain: 'says.tricked',
            name: 'says.tricked-name',
            that: 'says.tricked-that',
          } as const;
          await this.ctx.say(reveals[cue as keyof typeof reveals], { who });
        } else {
          this.revealDue = this.plan.mode === 'says-opposite';
        }
        break;
      }
      case 'opposite': {
        const sign = turn.sign ?? 'sun';
        if (sign !== this.signShown) {
          this.signShown = sign;
          await this.flipSign(sign);
        }
        if (sign === 'moon' && !this.mooned && this.plan.opposites !== 'switching') {
          // The first moon: the new rule is said once.
          this.mooned = true;
          await this.ctx.say('says.opp.flip');
        }
        await this.ctx.instruct(sign === 'sun' ? 'says.opp.sun' : 'says.opp.moon', {
          move: MOVE_WORDS[first],
        });
        await this.perform(first);
        this.revealDue = sign === 'moon';
        break;
      }
      case 'hand': {
        const hand = turn.hand!;
        // Left and right are said only after "like a mirror"; a replay with the held button lights the hand again, as help.
        if (turn.named && !this.mirrorTold) {
          this.mirrorTold = true;
          await this.ctx.say('says.hand.mirror');
        }
        const lit = !turn.named || this.replayed.has(this.index);
        await this.litHand(hand, lit);
        const color = HAND_COLORS[hand];
        await this.ctx.instruct(
          turn.named ? (first === 'ears' ? 'says.hand.ear' : 'says.hand.wave') : 'says.hand.this',
          { side: hand, color },
        );
        await this.perform(first, undefined, hand);
        await this.litHand(hand, false);
        break;
      }
      case 'pat':
        void this.ctx.say(MOVE_CUES[first].line);
        await this.perform(first);
        this.patted++;
        break;
      case 'freeze':
        this.mover.pet.alive = true;
        void this.ctx.instruct(STYLE_LINES[turn.dance!.style]);
        this.lastDance = danceSeconds(this.ctx.rng, this.lastDance);
        this.danceLeft = this.lastDance;
        this.beatIn = 0;
        this.beat = 0;
        this.dancing = true;
        return;
      case 'quiet':
        // The dance itself runs from `update`, stretch by stretch (`quietBeat`).
        this.mover.pet.alive = true;
        this.mover.pet.setMood('happy');
        this.elapsed = 0;
        this.segment = -1;
        this.beatIn = 0;
        this.beat = 0;
        this.dancing = true;
        return;
    }
    this.ready();
  }

  private ready() {
    this.busy = false;
    this.idle = 0;
    this.nudged = false;
    if (this.plan.mode === 'pat') {
      // Five moves and the pet cheers by itself; otherwise it waits for the next pat, with no arrow.
      if (this.patted >= this.plan.turns) void this.finale();
      return;
    }
    if (this.onceMore && this.turn) this.onceMore.visible = true;
    this.next.visible = true;
    this.next.scale.set(0);
    void this.ctx.tw.to(this.next.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
  }

  /** The music stops: everyone freezes in a funny pose, the pet too, until the arrow starts it again. */
  private async freeze() {
    this.dancing = false;
    const statue = this.turn?.dance?.statue ?? 'star';
    const { left, right } = this.mover;
    this.ctx.tw.kill(left);
    this.ctx.tw.kill(right);
    this.ctx.tw.kill(this.mover);
    this.ctx.tw.kill(this.mover.scale);
    this.mover.rotation = 0;
    const s = Math.abs(this.mover.scale.y);
    this.mover.scale.set(s, s);
    const pose = statuePose(statue, this.frame);
    left.position.copyFrom(pose.left);
    right.position.copyFrom(pose.right);
    // A flamingo leans on its one leg.
    if (statue === 'flamingo') this.mover.rotation = 0.08;
    this.mover.pet.setMood('surprised');
    this.mover.pet.alive = false;
    sfx.squeak(9);
    await this.ctx.instruct(STATUE_LINES[statue]);
    // The statue holds until the arrow (`unfreeze`), so she has time to copy it.
    this.ready();
  }

  /** The arrow after a freeze: the pet comes out of its statue, for the next dance or the cheer. */
  private unfreeze() {
    this.mover.pet.alive = true;
    this.mover.pet.setMood('happy');
    this.mover.rotation = 0;
    void this.rest();
  }

  private floatNote(step: number) {
    const n = musicNote(new Graphics(), 26, swatch[RAINBOW[step % RAINBOW.length]].fill);
    n.position.set(this.mover.x + this.ctx.rng.range(-160, 160), this.mover.y - 300);
    this.notes.addChild(n);
    void this.ctx.tw.to(n, { y: n.y - 140, alpha: 0 }, { duration: 1.4 }).then(() => n.destroy());
  }

  // The moves ---------------------------------------------------------------------------------------

  /** Lights (or dims) the ring round one hand's mitten, with a small pulse. */
  private async litHand(hand: Hand, on: boolean) {
    const ring = this.glows[hand];
    if (!ring) return;
    ring.visible = on;
    if (!on) return;
    sfx.sparkle();
    ring.scale.set(0.7);
    await this.ctx.tw.to(ring.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
  }

  private hands(l: { x: number; y: number }, r: { x: number; y: number }, duration = 0.18) {
    return Promise.all([
      this.ctx.tw.to(this.mover.left, l, { duration, ease: ease.inOutSine }),
      this.ctx.tw.to(this.mover.right, r, { duration, ease: ease.inOutSine }),
    ]);
  }

  private rest() {
    return Promise.all([
      this.hands(this.frame.rest.left, this.frame.rest.right, 0.22),
      this.ctx.tw.to(this.mover.scale, { y: Math.abs(this.mover.scale.x) }, { duration: 0.2 }),
    ]);
  }

  private stretch(k: number) {
    return this.ctx.tw.to(
      this.mover.scale,
      { y: Math.abs(this.mover.scale.x) * k },
      { duration: 0.25, ease: ease.outBack },
    );
  }

  /** The pet does a move. With a count (level 3) it does exactly that many beats and counts each one aloud. */
  async perform(move: Move, count?: number, hand?: Hand) {
    const tw = this.ctx.tw;
    const pet = this.mover.pet;
    const f = this.frame;
    const { left, right } = this.mover;
    const beat = (k: number) => {
      if (count) void this.ctx.say('count', { n: k + 1 });
    };
    pet.setMood('happy', 2);
    switch (move) {
      case 'clap':
        for (let k = 0; k < beatsFor(move, count); k++) {
          await this.hands(f.clap.left, f.clap.right, 0.13);
          sfx.knock();
          beat(k);
          await this.hands(this.frame.rest.left, this.frame.rest.right, count ? 0.3 : 0.13);
        }
        break;
      case 'wave':
        if (hand === 'left') {
          // The other mitten, mirrored: it waves out from the pet's screen-left.
          const w = { x: f.rest.left.x - (f.wave.x - f.rest.right.x), y: f.wave.y };
          await this.hands(w, f.rest.right);
          for (let k = 0; k < 3; k++) {
            sfx.chirp(10 + k);
            await tw.to(left, { x: w.x - 30 }, { duration: 0.15 });
            await tw.to(left, { x: w.x + 20 }, { duration: 0.15 });
          }
          break;
        }
        await this.hands(f.rest.left, f.wave);
        for (let k = 0; k < 3; k++) {
          sfx.chirp(10 + k);
          await tw.to(this.mover.right, { x: f.wave.x + 30 }, { duration: 0.15 });
          await tw.to(this.mover.right, { x: f.wave.x - 20 }, { duration: 0.15 });
        }
        break;
      case 'stomp':
        // On the opposite levels, low and heavy, squatting into each beat (tiptoe, its opposite, rises: `STOMP_TIPTOE_STRETCH`).
        if (this.plan.mode === 'opposite' || this.plan.mode === 'says-opposite')
          void this.stretch(STOMP_TIPTOE_STRETCH.stomp);
        for (let k = 0; k < beatsFor(move, count); k++) {
          pet.hop(0.3);
          await tw.wait(0.26);
          sfx.drum();
          beat(k);
          await tw.wait(count ? 0.3 : 0.12);
        }
        break;
      case 'jump':
        for (let k = 0; k < beatsFor(move, count); k++) {
          pet.hop(1.15);
          sfx.animal('hop');
          beat(k);
          await tw.wait(0.6);
        }
        break;
      case 'march':
        // Knees up in turn: one mitten lifts with each low hop and a drum.
        for (let k = 0; k < beatsFor(move, count); k++) {
          const up = k % 2 ? right : left;
          const to = k % 2 ? f.rest.right : f.rest.left;
          pet.hop(0.22);
          sfx.drum(0.45);
          beat(k);
          await tw.to(up, { y: to.y - 40 }, { duration: 0.16 });
          await tw.to(up, { y: to.y }, { duration: count ? 0.3 : 0.16 });
        }
        break;
      case 'peekaboo':
        await this.hands(f.eyes.left, f.eyes.right, 0.25);
        sfx.squeak(7);
        await tw.wait(0.8);
        await this.hands(
          { x: f.rest.left.x - 30, y: f.eyes.left.y - 20 },
          { x: f.rest.right.x + 30, y: f.eyes.right.y - 20 },
          0.16,
        );
        sfx.giggle();
        await tw.wait(0.6);
        break;
      case 'patacake':
        // The mittens meet, then cross over each other, three times.
        for (let k = 0; k < 3; k++) {
          await this.hands(f.clap.left, f.clap.right, 0.13);
          sfx.clap();
          await this.hands(
            { x: f.clap.left.x + 24, y: f.clap.left.y + 22 },
            { x: f.clap.right.x - 24, y: f.clap.right.y - 22 },
            0.13,
          );
          sfx.knock();
          await this.hands(f.rest.left, f.rest.right, 0.13);
        }
        break;
      case 'tiptoe':
        await this.stretch(STOMP_TIPTOE_STRETCH.tiptoe);
        for (let k = 0; k < 4; k++) {
          pet.hop(0.18);
          sfx.pluck(12 + (k % 2), 0.12);
          await tw.wait(0.32);
        }
        break;
      case 'frog':
        for (let k = 0; k < 2; k++) {
          await Promise.all([this.hands(f.down.left, f.down.right, 0.2), this.stretch(0.75)]);
          await tw.wait(0.15);
          pet.hop(1.25);
          sfx.croak();
          await Promise.all([this.hands(f.up.left, f.up.right, 0.2), this.stretch(1.1)]);
          await tw.wait(0.4);
        }
        break;
      case 'cat':
        sfx.yawn();
        await Promise.all([this.hands(f.up.left, f.up.right, 0.5), this.stretch(1.15)]);
        await tw.wait(0.9);
        break;
      case 'duck':
        for (let k = 0; k < 4; k++) {
          if (k % 2 === 0) sfx.animal('quack');
          pet.hop(0.15);
          await tw.to(this.mover, { rotation: k % 2 ? -0.1 : 0.1 }, { duration: 0.22 });
        }
        await tw.to(this.mover, { rotation: 0 }, { duration: 0.15 });
        break;
      case 'bird':
        for (let k = 0; k < 4; k++) {
          sfx.chirp(12 + (k % 2) * 2);
          await this.hands(
            { x: f.up.left.x - 40, y: f.up.left.y + 40 },
            { x: f.up.right.x + 40, y: f.up.right.y + 40 },
            0.12,
          );
          await this.hands(f.rest.left, f.rest.right, 0.12);
        }
        break;
      case 'tree':
        await this.hands(f.up.left, f.up.right, 0.3);
        sfx.wave(true);
        for (let k = 0; k < 2; k++) {
          await tw.to(this.mover, { rotation: 0.1 }, { duration: 0.6, ease: ease.inOutSine });
          await tw.to(this.mover, { rotation: -0.1 }, { duration: 0.6, ease: ease.inOutSine });
        }
        await tw.to(this.mover, { rotation: 0 }, { duration: 0.3, ease: ease.inOutSine });
        break;
      case 'shake':
        sfx.shake();
        for (let k = 0; k < 6; k++) {
          const d = k % 2 ? -1 : 1;
          await Promise.all([
            tw.to(this.mover, { rotation: d * 0.06 }, { duration: 0.07 }),
            this.hands(
              { x: f.rest.left.x, y: f.rest.left.y + d * 14 },
              { x: f.rest.right.x, y: f.rest.right.y - d * 14 },
              0.07,
            ),
          ]);
        }
        await tw.to(this.mover, { rotation: 0 }, { duration: 0.1 });
        break;
      case 'spin': {
        sfx.whoosh();
        const s = Math.abs(this.mover.scale.x);
        await tw.to(this.mover.scale, { x: -s }, { duration: 0.35, ease: ease.inOutSine });
        await tw.to(this.mover.scale, { x: s }, { duration: 0.35, ease: ease.inOutSine });
        break;
      }
      case 'wiggle':
        sfx.giggle();
        for (let k = 0; k < 4; k++)
          await tw.to(this.mover, { rotation: k % 2 ? -0.14 : 0.14 }, { duration: 0.12 });
        await tw.to(this.mover, { rotation: 0 }, { duration: 0.12 });
        break;
      case 'fastwiggle':
      case 'slowwiggle': {
        const { sways, seconds } = WIGGLE_TEMPO[move];
        if (move === 'fastwiggle') sfx.giggle();
        for (let k = 0; k < sways; k++) {
          if (move === 'slowwiggle') sfx.pluck(9 + (k % 2) * 2, 0.12);
          await tw.to(
            this.mover,
            { rotation: k % 2 ? -0.16 : 0.16 },
            { duration: seconds, ease: ease.inOutSine },
          );
        }
        await tw.to(this.mover, { rotation: 0 }, { duration: seconds });
        break;
      }
      case 'loudclap':
      case 'softclap': {
        // The soft clap barely parts the mittens and pats them together; the loud one swings wide.
        const loud = move === 'loudclap';
        const open = loud ? 46 : 8;
        for (let k = 0; k < 3; k++) {
          await this.hands(
            { x: f.clap.left.x - open, y: f.clap.left.y - (loud ? 20 : 0) },
            { x: f.clap.right.x + open, y: f.clap.right.y - (loud ? 20 : 0) },
            loud ? 0.12 : 0.2,
          );
          await this.hands(f.clap.left, f.clap.right, loud ? 0.1 : 0.2);
          sfx.clap(CLAP_LOUDNESS[move]);
          if (loud) pet.hop(0.12);
        }
        await tw.wait(0.2);
        break;
      }
      case 'wide':
        sfx.whoosh();
        await Promise.all([this.hands(f.wide.left, f.wide.right, 0.3), this.stretch(1.05)]);
        await tw.wait(0.8);
        break;
      case 'hug':
        sfx.squeak(5);
        await Promise.all([this.hands(f.hug.left, f.hug.right, 0.35), this.stretch(0.95)]);
        for (let k = 0; k < 2; k++) {
          await tw.to(this.mover, { rotation: 0.06 }, { duration: 0.3, ease: ease.inOutSine });
          await tw.to(this.mover, { rotation: -0.06 }, { duration: 0.3, ease: ease.inOutSine });
        }
        await tw.to(this.mover, { rotation: 0 }, { duration: 0.2 });
        break;
      case 'up':
        sfx.sparkle();
        await Promise.all([this.hands(f.up.left, f.up.right, 0.25), this.stretch(1.12)]);
        await tw.wait(0.7);
        break;
      case 'down':
        sfx.sigh();
        await Promise.all([this.hands(f.down.left, f.down.right, 0.25), this.stretch(0.78)]);
        await tw.wait(0.7);
        break;
      case 'nose':
        await this.hands(f.targets.nose.left, f.targets.nose.right, 0.25);
        sfx.squeak(10);
        await tw.wait(0.8);
        break;
      case 'tummy':
        await this.hands(f.targets.tummy.left, f.targets.tummy.right, 0.22);
        for (let k = 0; k < 3; k++) {
          sfx.drum();
          const { left: l, right: r } = f.targets.tummy;
          await this.hands(l, r, 0.1);
          await this.hands({ x: l.x, y: l.y + 15 }, { x: r.x, y: r.y + 15 }, 0.1);
        }
        break;
      case 'ears':
        // One ear on This hand's turns: the other mitten stays at rest.
        await this.hands(
          hand === 'right' ? f.rest.left : f.targets.ears.left,
          hand === 'left' ? f.rest.right : f.targets.ears.right,
          0.25,
        );
        sfx.squeak(8);
        await tw.wait(0.8);
        break;
      case 'head':
        await this.hands(f.targets.head.left, f.targets.head.right, 0.25);
        for (let k = 0; k < 2; k++) {
          sfx.knock();
          await tw.to(this.mover.right, { y: f.targets.head.right.y }, { duration: 0.1 });
          await tw.to(this.mover.right, { y: f.targets.head.right.y - f.knock }, { duration: 0.1 });
        }
        break;
      case 'toes':
        await Promise.all([this.hands(f.targets.toes.left, f.targets.toes.right, 0.3), this.stretch(0.8)]);
        sfx.squeak(6);
        await tw.wait(0.7);
        break;
      case 'eyes':
        await this.hands(f.targets.eyes.left, f.targets.eyes.right, 0.25);
        sfx.sparkle();
        pet.setMood('surprised', 0.8);
        await tw.wait(0.8);
        break;
      case 'mouth':
        await this.hands(f.targets.mouth.left, f.targets.mouth.right, 0.25);
        sfx.pop(9);
        await tw.wait(0.8);
        break;
      case 'cheeks': {
        const { left: l, right: r } = f.targets.cheeks;
        await this.hands(l, r, 0.25);
        for (let k = 0; k < 2; k++) {
          sfx.knock();
          await this.hands({ x: l.x - 8, y: l.y }, { x: r.x + 8, y: r.y }, 0.1);
          await this.hands(l, r, 0.1);
        }
        break;
      }
      case 'shoulders':
        await this.hands(f.targets.shoulders.left, f.targets.shoulders.right, 0.25);
        // A little shrug under the mittens.
        sfx.drum();
        await this.stretch(1.06);
        await this.stretch(1);
        await tw.wait(0.4);
        break;
      case 'chin':
        await this.hands(f.targets.chin.left, f.targets.chin.right, 0.25);
        sfx.squeak(7);
        await tw.wait(0.8);
        break;
      default: {
        const never: never = move;
        throw new Error(`no performance for ${String(never)}`);
      }
    }
    await this.rest();
  }

  /**
   * The chant: each verse touches head, shoulders, tummy and toes on a falling marimba step, singing the words the verse
   * keeps; the last verse is touches alone. Paced by the scene's tweens, so it stops with the scene.
   */
  async chant(verses: boolean[][]) {
    const tw = this.ctx.tw;
    const t = this.frame.targets;
    await this.ctx.instruct('says.chant');
    for (let v = 0; v < verses.length; v++) {
      if (v > 0) await this.ctx.say(v === verses.length - 1 ? 'says.chant.silent' : 'says.chant.quieter');
      for (let i = 0; i < CHANT_WORDS.length; i++) {
        const word = CHANT_WORDS[i];
        sfx.marimba(CHANT_STEPS[i], 0.4);
        if (verses[v][i]) void this.ctx.say(CHANT_LINES[word as keyof typeof CHANT_LINES]);
        await Promise.all([
          this.hands(t[word].left, t[word].right, 0.22),
          word === 'toes' ? this.stretch(0.8) : this.stretch(1),
        ]);
        await tw.wait(0.45);
      }
    }
    await this.rest();
  }

  /** Your turn!: lays out this pick's three cards (popping in when `pop`), and waits for her. */
  private async dealCards(moves: CardMove[], pop = true) {
    // A redraw keeps each card as faded as it was (the picked card and the others step back during a move).
    const alphas = this.cards.map(({ card }) => card.alpha);
    for (const { card } of this.cards) {
      this.ctx.tw.kill(card);
      this.ctx.tw.kill(card.scale);
      card.destroy({ children: true });
    }
    const sw = this.sw;
    const pops: Promise<unknown>[] = [];
    this.cards = moves.map((move, i) => {
      const card = moveCard(move, sw, this.cardSize);
      card.position.copyFrom(this.cardAt[i] ?? { x: 0, y: 0 });
      if (!pop) card.alpha = alphas[i] ?? 1;
      onTap(card, () => void this.pickCard(move, card), { cooldown: 400 });
      this.cardBox.addChild(card);
      if (pop) {
        card.scale.set(0.6);
        void this.ctx.tw.to(
          card.scale,
          { x: 1, y: 1 },
          { duration: 0.3, delay: 0.08 * i, ease: ease.outBack },
        );
      }
      return { move, card };
    });
    // A resize only redraws the cards at their new size, and leaves the turn as it is.
    if (!pop) return;
    // Ready once every card has popped in, so a quick tap never lands on a card still growing from nothing.
    this.busy = true;
    await Promise.all(pops);
    // And drawn once at full size, so a tap's hit test meets the card where it now stands.
    await this.ctx.tw.wait(0.05);
    this.busy = false;
    this.idle = 0;
    this.nudged = false;
  }

  /** Your turn!: her pick. The pet does it, says it, and asks everyone to do it too; then three new cards, or the cheer. */
  private async pickCard(move: CardMove, card: Container) {
    if (this.busy || this.finished) return;
    this.busy = true;
    this.idle = 0;
    sfx.pop();
    // The picked card stays a moment while the others step back.
    for (const c of this.cards)
      if (c.card !== card) void this.ctx.tw.to(c.card, { alpha: 0 }, { duration: 0.2 });
    await this.ctx.tw.to(card.scale, { x: 1.12, y: 1.12 }, { duration: 0.15, ease: ease.outBack });
    void this.ctx.tw.to(card, { alpha: 0 }, { duration: 0.25, delay: 0.25 });
    void this.ctx.say(MOVE_CUES[move].line);
    await this.perform(move);
    await this.ctx.say('says.pick.you');
    await this.perform(move);
    await this.rest();
    this.picked++;
    this.index++;
    if (!this.turn) return this.finale();
    await this.dealCards(this.turn.offer ?? []);
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.dancing = false;
    this.mover.pet.cheer();
    sfx.tada();
    await this.ctx.say('says.done');
    await this.ctx.tw.wait(0.4);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

class SaysIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const m = pipMover(CRITTERS.pip);
    m.pet.alive = false;
    m.left.position.set(-70, -300);
    m.right.position.set(150, -210);
    m.scale.set(0.7);
    c.addChild(m);
    const n = musicNote(new Graphics(), 30, swatch.purple.fill);
    n.position.set(120, -230);
    c.addChild(n);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const { color, pose } = stickerRecipe(rng);
  const m = pipMover({ ...CRITTERS.pip, color });
  m.pet.alive = false;

  if (pose === 0) {
    m.left.position.set(-70, -300);
    m.right.position.set(70, -300);
  } else if (pose === 1) {
    m.left.position.set(-20, -112);
    m.right.position.set(20, -112);
  } else m.right.position.set(150, -210);
  m.scale.set(0.62);
  m.y = 90;
  c.addChild(m);
  return c;
}

export const petSays: GameModule = {
  id: 'pet-says',
  name: 'Pet Says',
  titleLine: 'game.pet-says',
  region: 'cozy-village',
  challenge: 'words',
  skills: ['copying actions', 'body words', 'following directions', 'self-control'],
  bands: ['lap', 'toddler', 'preschool', 'prek', 'school'],
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [13, 14],
  describeLevel: (level) => planFor(level).name,
  upright: true,
  music: STYLES.quiet,
  // Every level but Pat the pet and Your turn! has the arrow, so the tip names it only for when it shows.
  coplayHint:
    'Stand up and copy the pet with {name}. When a green arrow shows, you tap it for the next move.',
  // Lap opens on level 13, where her touch anywhere is the pat and there is no arrow; levels 1 and 2 keep the grown-up's arrow.
  coplayHintLap: "Copy the pet's moves with {name}. When a green arrow shows, you tap it for the next move.",
  offScreen:
    'Put a sticker or ribbon on one of her hands to match a mitten. Play Simon Says with family names: "Mama says touch your toes!" Freeze dance to any song.',
  hubIcon: () => new SaysIcon(),
  touchDemo: true,
  sticker,
  create: (ctx) => new PetSays(ctx),
};
