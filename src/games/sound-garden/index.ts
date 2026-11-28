import { PitchGarden } from './pitch';
import { Circle, Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { flower, puffs } from '../../art/shapes';
import { audio } from '../../audio/engine';
import { STYLES, silenced } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  LEVELS,
  bigSingerIndex,
  bigTouch,
  CHOICES,
  echoDots,
  echoRest,
  GAP_SECONDS,
  judgeEcho,
  makeQuestions,
  makeRhythms,
  makeCast,
  planFor,
  singerToTap,
  songFor,
  tileFor,
  type Singer,
  type Song,
  type Answer,
  type Gap,
  type GardenPlan,
  BUSH_R,
  DRUM_R,
  gardenSpots,
  SINGER_R,
  TILE_R,
  WOODPECKER_R,
  type Note,
  type Question,
  type Sound,
} from './logic';
import { MIN_TAP_GAP } from '../../engine/ghost';
import { rangeFor } from '../../progress/difficulty';

type Kind = 'bird' | 'frog' | 'bunny' | 'turtle' | 'up' | 'down' | 'same' | 'bell' | 'woodpecker' | 'drum';

/** A right tile's one-word name ("High!") gets this long before the next question's tiles and ask cut it (U7 R4). */
const NAME_BEAT = 0.6;

const line = (color: number, width = 6) => ({ width, color, cap: 'round' as const, join: 'round' as const });

/** The garden's singers and the answer pictures, all code-drawn. */
export function art(kind: Kind): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  switch (kind) {
    case 'bird':
    case 'woodpecker': {
      const body = kind === 'bird' ? swatch.blue : swatch.brown;
      g.ellipse(0, 0, 58, 50).fill(body.fill).stroke(line(body.line));
      g.ellipse(-14, 8, 30, 20).fill(body.light).stroke(line(body.line, 4));
      g.poly([50, -6, 84, 4, 50, 14]).fill(swatch.orange.fill).stroke(line(swatch.orange.line, 4));
      g.circle(26, -14, 9).fill(0xffffff).circle(28, -14, 5).fill(ink);
      if (kind === 'woodpecker')
        g.moveTo(-10, -48)
          .quadraticCurveTo(10, -76, 30, -44)
          .fill(swatch.red.fill)
          .stroke(line(swatch.red.line, 4));
      g.moveTo(-10, 48).lineTo(-14, 66).moveTo(10, 48).lineTo(12, 66).stroke(line(swatch.orange.line, 5));
      break;
    }
    case 'frog':
      g.ellipse(0, 20, 78, 52).fill(swatch.green.fill).stroke(line(swatch.green.line));
      for (const s of [-1, 1])
        g.circle(s * 34, -26, 24)
          .fill(swatch.green.fill)
          .stroke(line(swatch.green.line))
          .circle(s * 34, -26, 12)
          .fill(0xffffff)
          .circle(s * 34, -24, 7)
          .fill(ink);
      g.moveTo(-36, 26).quadraticCurveTo(0, 50, 36, 26).stroke(line(swatch.green.line, 5));
      break;
    case 'bunny': {
      const b = new Critter(CRITTERS.bunny);
      b.scale.set(0.46);
      b.y = 60;
      c.addChild(b);
      break;
    }
    case 'turtle':
      for (const x of [-46, 46])
        g.ellipse(x, 40, 16, 12).fill(swatch.green.light).stroke(line(swatch.green.line, 4));
      g.ellipse(70, 10, 24, 20)
        .fill(swatch.green.light)
        .stroke(line(swatch.green.line, 4))
        .circle(78, 4, 5)
        .fill(ink);
      g.moveTo(-70, 34)
        .bezierCurveTo(-70, -60, 70, -60, 70, 34)
        .closePath()
        .fill(swatch.brown.fill)
        .stroke(line(swatch.brown.line));
      for (const [x, y] of [
        [-30, 0],
        [0, -24],
        [30, 0],
        [0, 18],
      ])
        g.circle(x, y, 14).fill(swatch.brown.light);
      break;
    case 'up':
    case 'down': {
      const up = kind === 'up';
      const pts: number[] = [];
      for (let i = 0; i < 4; i++) {
        const x = -80 + i * 40;
        const y = up ? 50 - i * 30 : -40 + i * 30;
        pts.push(x, y, x + 40, y);
      }
      g.moveTo(-80, 60).lineTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.lineTo(80, 60)
        .closePath()
        .fill(up ? swatch.yellow.light : swatch.pink.light)
        .stroke(line(up ? swatch.yellow.line : swatch.pink.line));
      // A big arrow says which way.
      const ay = up ? -70 : -70;
      const dir = up ? -1 : 1;
      g.moveTo(-40, ay - dir * 20)
        .lineTo(40, ay + dir * 20)
        .stroke(line(ink, 8));
      g.poly(up ? [40, ay - 22, 52, ay - 18, 42, ay - 6] : [40, ay + 22, 52, ay + 18, 42, ay + 6])
        .fill(ink)
        .stroke(line(ink, 6));
      break;
    }
    case 'same':
      g.roundRect(-80, 20, 160, 35, 12).fill(swatch.green.light).stroke(line(swatch.green.line));
      g.moveTo(-60, -40).lineTo(60, -40).stroke(line(ink, 8));
      g.poly([40, -60, 62, -40, 40, -20]).stroke(line(ink, 8));
      break;
    case 'bell':
      g.moveTo(0, 40).lineTo(0, 80).stroke(line(swatch.green.line, 8));
      g.moveTo(-50, 40)
        .bezierCurveTo(-50, -60, 50, -60, 50, 40)
        .quadraticCurveTo(0, 20, -50, 40)
        .closePath()
        .fill(swatch.purple.fill)
        .stroke(line(swatch.purple.line));
      g.circle(0, 44, 10).fill(swatch.yellow.fill);
      break;
    case 'drum':
      g.roundRect(-34, 0, 68, 90, 20).fill(0xfff4e3).stroke(line(wood.line));
      g.moveTo(-110, 10)
        .bezierCurveTo(-110, -100, 110, -100, 110, 10)
        .quadraticCurveTo(0, 30, -110, 10)
        .closePath()
        .fill(swatch.red.fill)
        .stroke(line(swatch.red.line));
      for (const [x, y, r] of [
        [-50, -30, 14],
        [10, -50, 12],
        [55, -22, 16],
        [-10, -10, 9],
      ])
        g.circle(x, y, r).fill(0xffffff);
      break;
  }
  return c;
}

/** A big answer tile with a picture on it. */
class Tile extends Container {
  readonly glow = new Graphics();
  readonly picture = new Container();
  answer: Answer = 'high';
  constructor(onPick: () => void) {
    super();
    this.glow.circle(0, 0, 150).fill({ color: 0xfff3a0, alpha: 0.85 });
    this.glow.visible = false;
    this.glow.eventMode = 'none';
    const card = new Graphics()
      .circle(0, 0, 124)
      .fill({ color: 0xffffff, alpha: 0.9 })
      .stroke({ width: 6, color: 0xb9c6d1 });
    this.addChild(this.glow, card, this.picture);
    onTap(this, onPick, { radius: TILE_R, cooldown: 400 });
  }
  show(answer: Answer, kind: Kind) {
    this.answer = answer;
    this.picture.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.picture.addChild(art(kind));
  }
}

/** One note in its instrument. */
function voice(n: Note) {
  if (n.voice === 'drum') sfx.drum();
  else if (n.voice === 'bell') sfx.bell(n.step, 0.4);
  else if (n.voice === 'pluck') sfx.pluck(n.step, 0.4);
  else sfx.marimba(n.step, 0.5);
}

/** A singer's call on one beat. */
function call(c: Song['call'], step: number) {
  if (c === 'chirp') sfx.chirp(step);
  else if (c === 'ribbit') sfx.ribbit(step);
  else if (c === 'drum') sfx.drum(0.4);
  else if (c === 'tock') sfx.drum(0.75);
  else if (c === 'bell') sfx.bell(step, 0.35);
  else sfx.knock();
}

const PICTURE: Record<Answer, Kind> = {
  high: 'bird',
  low: 'frog',
  fast: 'bunny',
  slow: 'turtle',
  up: 'up',
  down: 'down',
  same: 'same',
};

class SoundGarden implements Game {
  readonly plan: GardenPlan;
  readonly questions: Question[];
  readonly rhythms: Gap[][];
  readonly tiles: Tile[];
  readonly singers: { kind: Singer; node: Container; taps: number }[] = [];
  /** Free play's garden this round: five of the six singers, in a seeded order. */
  readonly cast: Singer[] = [];
  readonly bush = new Container();
  readonly drum: Container;
  readonly woodpecker: Container;
  index = -1;
  taps: number[] = [];
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  played = 0;

  readonly bigPad = new Container();
  private bigBeat = 0;
  private bigBounce = 0;
  private bigSwap = -1;
  private readonly backdrop: Backdrop;
  private readonly rhythmHint = new Graphics();
  private readonly drumGlow = new Graphics();
  private readonly treeFace = new Graphics();
  private dotCount = 0;
  private echoHelp = false;
  treeAwake = false;
  private view: View;
  private wrongs = 0;
  private clock = 0;
  private wiggle = 0;
  private echoTimer = 0;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.questions = makeQuestions(this.plan, ctx.rng);
    this.rhythms = this.plan.mode === 'echo' ? makeRhythms(this.plan.rounds, ctx.rng) : [];
    this.backdrop = new Backdrop(
      {
        sky: [0xbfe6fb, 0xf2fbff],
        hills: [0xc8ecb0, 0xa6de8e],
        horizon: 0.55,
        clouds: 3,
        sun: true,
        seed: 17,
      },
      ctx.view,
    );
    ctx.stage.addChild(this.backdrop);

    // The singing bush: tap it to hear the sound again.
    const bushArt = puffs(
      new Graphics(),
      [
        [-70, 10, 60],
        [0, -20, 75],
        [70, 10, 60],
        [-30, 40, 55],
        [40, 40, 55],
      ],
      0x7cc463,
      0x4a9a35,
      6,
    );
    this.bush.addChild(bushArt);
    for (const [x, y, c] of [
      [-60, -10, 'pink'],
      [20, -50, 'yellow'],
      [60, 20, 'purple'],
      [-10, 30, 'blue'],
    ] as const) {
      const f = flower(new Graphics(), 16, swatch[c].fill, swatch[c].line);
      f.position.set(x, y);
      this.bush.addChild(f);
    }
    onTap(this.bush, () => void this.replay(), { radius: BUSH_R, cooldown: 600 });
    this.bush.visible = this.plan.mode !== 'play' && this.plan.mode !== 'echo';
    ctx.stage.addChild(this.bush);

    this.tiles = Array.from({ length: this.plan.mode === 'updownsame' ? 3 : 2 }, (_, i) => i).map(
      (i) => new Tile(() => void this.pick(i)),
    );
    for (const t of this.tiles) {
      t.visible = this.questions.length > 0;
      ctx.stage.addChild(t);
    }

    this.woodpecker = new Container();
    const trunk = new Graphics()
      .roundRect(-40, -260, 80, 360, 20)
      .fill(wood.fill)
      .stroke({ width: 6, color: wood.line });
    const bird = art('woodpecker');
    bird.position.set(70, -120);
    bird.scale.set(-0.8, 0.8);
    this.woodpecker.addChild(trunk, bird, this.treeFace);
    this.drawTree(false);
    onTap(this.woodpecker, () => void this.replay(), { radius: WOODPECKER_R, cooldown: 600 });
    this.drum = art('drum');
    this.drum.hitArea = new Circle(0, -10, DRUM_R);
    onTap(this.drum, () => this.drumTap(), { cooldown: 80 });
    this.drumGlow.ellipse(0, -15, 135, 95).fill({ color: swatch.yellow.fill, alpha: 0.65 });
    this.drumGlow.eventMode = 'none';
    this.drumGlow.visible = false;
    this.rhythmHint.eventMode = 'none';
    this.treeFace.eventMode = 'none';
    const echo = this.plan.mode === 'echo';
    this.woodpecker.visible = echo;
    this.drum.visible = echo;
    ctx.stage.addChild(this.woodpecker, this.drumGlow, this.drum, this.rhythmHint);

    if (this.plan.big) {
      this.bigPad.hitArea = { contains: (x: number, y: number) => bigTouch(x, y, this.view.w, this.view.h) };
      onTap(this.bigPad, () => void this.sing(this.singers[bigSingerIndex(this.played, this.cast.length)]), {
        cooldown: 0,
      });
      ctx.stage.addChild(this.bigPad);
    }

    if (this.plan.mode === 'play') {
      this.cast.push(...makeCast(ctx.rng));
      for (const kind of this.cast) {
        const node = art(kind);
        const s = { kind, node, taps: 0 };
        node.hitArea = new Circle(0, 0, SINGER_R);
        if (this.plan.big) node.eventMode = 'none';
        else onTap(node, () => this.sing(s), { cooldown: 250 });
        this.singers.push(s);
        ctx.stage.addChild(node);
      }
    }
  }

  get question(): Question | undefined {
    return this.questions[this.index];
  }

  start() {
    if (this.plan.mode === 'play') {
      this.busy = false;
      void this.ctx.instruct(this.plan.big ? 'sg.big' : 'sg.play');
      return;
    }
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    const at = gardenSpots(v.w, v.h, !!v.upright);
    this.bush.position.set(at.bush.x, at.bush.y);
    this.placeTiles();
    this.woodpecker.position.set(at.woodpecker.x, at.woodpecker.y);
    this.drum.position.set(at.drum.x, at.drum.y);
    this.drumGlow.position.copyFrom(this.drum.position);
    this.drawDots();
    if (this.plan.big) this.placeBig();
    else {
      const spots = at.singers(this.singers.length);
      this.singers.forEach((s, i) => s.node.position.set(spots[i].x, spots[i].y));
    }
  }

  private placeBig() {
    const active = bigSingerIndex(Math.min(this.played, this.plan.rounds - 1), this.cast.length);
    const size = Math.min((this.view.w - 360) / 220, (this.view.h - 300) / 200, 2.7);
    this.singers.forEach((s, i) => {
      const leaving = this.bigSwap >= 0 && i === active - 1;
      s.node.visible = i === active || leaving;
      const progress = this.bigSwap < 0 ? 1 : Math.min(1, this.bigSwap / 0.55);
      s.node.alpha = leaving ? 1 - progress : 1;
      s.node.position.set(
        this.view.w / 2 + 60 + (leaving ? -progress * this.view.w * 0.5 : (1 - progress) * this.view.w * 0.5),
        this.view.h * 0.5,
      );
      s.node.scale.set(size * (1 + this.bigBounce * 0.15), size * (1 - this.bigBounce * 0.12));
      s.node.rotation = leaving ? Math.sin(this.bigSwap * 14) * 0.14 : 0;
    });
  }

  private placeTiles() {
    const v = this.view;
    const high = this.question?.ask === 'highlow';
    // High things sit higher and low things lower, so place matches pitch.
    const spots = gardenSpots(v.w, v.h, !!v.upright).tiles(this.tiles.length, high);
    this.tiles.forEach((t, i) => t.position.set(spots[i].x, spots[i].y));
  }

  update(dt: number) {
    this.clock += dt;
    if (this.plan.big) {
      this.bigBounce = Math.max(0, this.bigBounce - dt * 4);
      if (this.bigSwap >= 0) {
        this.bigSwap += dt;
        if (this.bigSwap >= 0.55) this.bigSwap = -1;
      }
      this.placeBig();
    }
    this.wiggle = Math.max(0, this.wiggle - dt);
    this.bush.rotation = this.wiggle > 0 ? 0.06 * Math.sin(this.clock * 30) : 0;
    for (const t of this.tiles) if (t.glow.visible) t.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 7);
    this.drumGlow.visible =
      this.echoHelp &&
      !this.busy &&
      !this.finished &&
      this.taps.length <= (this.rhythms[this.index]?.length ?? -1) &&
      (!this.taps.length || this.echoTimer >= GAP_SECONDS[this.rhythms[this.index][this.taps.length - 1]]);
    // Echo: once the taps stop, see if they matched.
    if (this.plan.mode === 'echo' && this.taps.length && !this.busy) {
      this.echoTimer += dt;
      const want = this.rhythms[this.index]?.length + 1;
      if (this.echoTimer > (this.taps.length >= want ? 0.9 : 2.2)) void this.judge();
    }
  }

  /**
   * The ghost finger: tap each singer in turn in free play; in the listening levels wait for the sound and tap the tile that shows its
   * answer; on the echo level tap the drum with the woodpecker's rhythm, as long and short gaps made with the hand's rest between taps.
   */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished) return null;
    if (this.plan.big)
      return { tap: { on: this.bigPad, x: this.view.w / 2 + 60, y: this.view.h / 2 }, pause: 0.3 };
    if (this.plan.mode === 'play')
      return { tap: { on: this.singers.find((s) => s.kind === singerToTap(this.cast, this.played))!.node } };
    if (this.busy) return null;
    if (this.plan.mode === 'echo') {
      const r = this.rhythms[this.index];
      const made = this.taps.length;
      if (!r || made > r.length) return null;
      return {
        tap: { on: this.drum, y: -10 },
        pause: made < r.length ? echoRest(r[made], MIN_TAP_GAP) : 0.05,
      };
    }
    const q = this.question;
    return q ? { tap: { on: this.tiles[tileFor(q)] } } : null;
  }

  destroy() {
    this.bigBeat++;
    this.bigPad.removeAllListeners();
    this.drum.removeAllListeners();
  }

  // Free play -----------------------------------------------------------------------------

  private async sing(s: { kind: Singer; node: Container; taps: number }) {
    if (this.finished) return;
    // Handoffs never block touch: a fresh tap sounds immediately and cancels the previous call's delayed beats.
    if (this.plan.big) {
      const beatId = ++this.bigBeat;
      const song = songFor(s.kind, s.taps++);
      this.played++;
      this.bigBounce = 1;
      call(song.call, song.beats[0].step);
      if (this.played >= this.plan.rounds) {
        void this.finale();
        return;
      }
      if (this.played % 4 === 0) this.bigSwap = 0;
      this.placeBig();
      for (let i = 1; i < song.beats.length; i++) {
        await this.ctx.tw.wait(song.beats[i].at - song.beats[i - 1].at);
        if (beatId !== this.bigBeat || this.finished) return;
        call(song.call, song.beats[i].step);
        this.bigBounce = 1;
      }
      return;
    }
    const song = songFor(s.kind, s.taps);
    s.taps++;
    this.played++;
    this.ctx.particles.burst(s.node.x, s.node.y - 60, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0],
      count: 4,
      speed: [40, 120],
      gravity: -40,
      size: [0.3, 0.45],
    });
    if (this.played >= this.plan.rounds) void this.finale();
    // The first beat sounds on touch-down; a patter or a plod bounces once per beat.
    const gap = song.beats[1]?.at ?? 0.5;
    const back = Math.min(0.25, gap * 0.6);
    let at = 0;
    for (const beat of song.beats) {
      if (beat.at > at) await this.ctx.tw.wait(beat.at - at);
      at = beat.at;
      call(song.call, beat.step);
      void this.ctx.tw
        .to(s.node.scale, { x: 1.15, y: 0.88 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(s.node.scale, { x: 1, y: 1 }, { duration: back, ease: ease.outBack }));
    }
  }

  // Listening questions -------------------------------------------------------------------

  private async next() {
    this.busy = true;
    this.index++;
    this.wrongs = 0;
    for (const t of this.tiles) t.glow.visible = false;
    this.rhythmHint.clear();
    this.dotCount = 0;
    this.rhythmHint.alpha = 1;
    this.echoHelp = false;
    this.drawTree(false);
    if (this.plan.mode === 'echo') {
      if (!this.rhythms[this.index]) return void this.finale();
      if (this.index === 0) await this.ctx.instruct('sg.echo');
      await this.ctx.tw.wait(0.3);
      await this.playSound();
      this.taps = [];
      this.busy = false;
      return;
    }
    const q = this.question;
    if (!q) return void this.finale();
    CHOICES[q.ask].forEach((a, i) => this.tiles[i].show(a, PICTURE[a]));
    this.placeTiles();
    for (const t of this.tiles) {
      t.scale.set(0);
      void this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
    }
    if (q.ask === 'highlow') {
      // The bird sings the high note and the frog the low one as they appear, so the pictures are heard before the bush asks.
      await this.ctx.tw.wait(0.35);
      for (const t of this.tiles) {
        voice(q.sounds[t.answer].notes[0]);
        void this.ctx.tw
          .to(t.scale, { x: 1.1, y: 0.92 }, { duration: 0.08 })
          .then(() => this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack }));
        await this.ctx.tw.wait(0.55);
      }
    }
    await this.ctx.instruct(`sg.${q.ask}` as LineId);
    await this.playSound();
    this.busy = false;
  }

  /** The bush (or woodpecker) plays the sound for this question, with the music turned down. */
  private async playSound() {
    audio.duck(true);
    await this.sound();
    audio.duck(false);
  }

  private async sound() {
    const tw = this.ctx.tw;
    if (this.plan.mode === 'echo') {
      const r = this.rhythms[this.index];
      this.wiggle = 0;
      const bird = this.woodpecker.children[1];
      this.dotCount = 0;
      this.rhythmHint.alpha = 1;
      this.drawDots();
      for (let i = 0; i <= r.length; i++) {
        sfx.knock();
        this.dotCount = i + 1;
        this.drawDots();
        void tw
          .to(bird, { rotation: -0.3 }, { duration: 0.05 })
          .then(() => tw.to(bird, { rotation: 0 }, { duration: 0.1 }));
        if (i < r.length) await tw.wait(GAP_SECONDS[r[i]]);
      }
      return;
    }
    const q = this.question!;
    this.wiggle = 1.4;
    await this.playNotes(q.sounds[q.answer]);
  }

  /** Plays a sound's notes at their times, then waits out the rest of its span. */
  private async playNotes(sound: Sound) {
    let t = 0;
    for (const n of sound.notes) {
      if (n.at > t) await this.ctx.tw.wait(n.at - t);
      t = n.at;
      voice(n);
    }
    await this.ctx.tw.wait(sound.span - t);
  }

  private async replay() {
    if (this.busy || this.finished || this.index < 0) return;
    this.busy = true;
    await this.playSound();
    this.taps = [];
    this.busy = false;
  }

  private async pick(i: number) {
    const q = this.question;
    if (!q || this.busy || this.finished) return;
    const tile = this.tiles[i];
    if (tile.answer === q.answer) {
      this.busy = true;
      void this.ctx.tw
        .to(tile.scale, { x: 1.15, y: 1.15 }, { duration: 0.12 })
        .then(() => this.ctx.tw.to(tile.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack }));
      sfx.sparkle();
      this.ctx.particles.burst(tile.x, tile.y - 40, {
        kind: 'star',
        colors: [0xffffff, 0xfff3a0],
        count: 14,
        speed: [100, 260],
        gravity: 0,
        life: [0.5, 0.9],
      });
      // The name never holds the next question (U7 R4): it starts, the next tiles pop in after a short beat, and the
      // next ask cuts what is left of it. `praise` is dropped there, since the ask would cut it unheard. On the last
      // question both are heard out, because the closing line would cut them.
      if (this.index + 1 >= this.questions.length) {
        await this.ctx.say(`sg.${q.answer}` as LineId);
        await this.ctx.say('praise');
      } else {
        void this.ctx.say(`sg.${q.answer}` as LineId);
        await this.ctx.tw.wait(NAME_BEAT);
      }
      if (this.finished) return;
      await this.next();
      return;
    }
    this.busy = true;
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (this.wrongs >= 2) this.hint();
    await this.ctx.say('sg.again');
    await this.playSound();
    this.busy = false;
  }

  private hint() {
    if (this.plan.mode === 'echo') {
      // Light the drum for the next tap, then each remaining gap after her tap.
      this.echoHelp = true;
    } else {
      const right = this.tiles.find((t) => t.answer === this.question?.answer);
      if (right) right.glow.visible = true;
    }
    this.hints++;
    this.wrongs = 0;
  }

  // Echo ----------------------------------------------------------------------------------

  private drumTap() {
    if (this.plan.mode !== 'echo' || this.busy || this.finished) return;
    if (!this.taps.length) void this.ctx.tw.to(this.rhythmHint, { alpha: 0 }, { duration: 0.4 });
    this.drumGlow.visible = false;
    this.taps.push(this.clock);
    this.echoTimer = 0;
    sfx.drum();
    void this.ctx.tw
      .to(this.drum.scale, { x: 1.08, y: 0.92 }, { duration: 0.06 })
      .then(() => this.ctx.tw.to(this.drum.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack }));
  }

  private async judge() {
    const r = this.rhythms[this.index];
    const taps = this.taps;
    this.taps = [];
    this.busy = true;
    if (judgeEcho(r, taps)) {
      sfx.sparkle();
      this.ctx.particles.burst(this.drum.x, this.drum.y - 120, {
        kind: 'star',
        colors: [0xffffff, 0xfff3a0, swatch.red.light],
        count: 16,
        speed: [100, 260],
        gravity: 0,
        life: [0.5, 0.9],
      });
      await this.wakeTree();
      // `sg.echoyes` plays over the next rhythm's knocks (U7 R4); after the last rhythm it is heard out.
      if (this.rhythms[this.index + 1]) void this.ctx.say('sg.echoyes');
      else await this.ctx.say('sg.echoyes');
      if (this.finished) return;
      await this.next();
      return;
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (this.wrongs >= 2) this.hint();
    await this.ctx.say('sg.again');
    await this.playSound();
    this.busy = false;
  }

  private drawDots() {
    const g = this.rhythmHint.clear();
    const r = this.rhythms[this.index];
    if (!r) return;
    const xs = echoDots(r);
    const left = this.woodpecker.x - xs[xs.length - 1] / 2;
    for (const x of xs.slice(0, this.dotCount))
      g.circle(left + x, this.woodpecker.y - 15, 13)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line });
  }

  private drawTree(awake: boolean) {
    this.treeAwake = awake;
    const g = this.treeFace.clear();
    for (const x of [-17, 17]) {
      if (awake) g.ellipse(x, -55, 5, 9).fill(ink);
      else
        g.moveTo(x - 7, -55)
          .quadraticCurveTo(x, -49, x + 7, -55)
          .stroke(line(ink, 4));
    }
    if (awake) g.moveTo(-16, -28).quadraticCurveTo(0, -6, 16, -28).stroke(line(ink, 4));
    else g.ellipse(0, -25, 7, 10).stroke(line(ink, 3));
  }

  private async wakeTree() {
    this.drawTree(true);
    await this.ctx.say('sg.treeawake');
    // A short answering flourish, owned by the scene's tween clock.
    for (let i = 0; i < 3; i++) {
      sfx.knock();
      void this.ctx.tw
        .to(this.treeFace.scale, { x: 1.1, y: 1.1 }, { duration: 0.07 })
        .then(() => this.ctx.tw.to(this.treeFace.scale, { x: 1, y: 1 }, { duration: 0.1 }));
      await this.ctx.tw.wait(i === 0 ? 0.32 : 0.18);
    }
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say('sg.done');
    await this.ctx.tw.wait(0.6);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

class GardenIcon extends WigglyIcon {
  constructor() {
    const c = new Container();
    const bird = art('bird');
    bird.scale.set(0.6);
    bird.position.set(-50, -170);
    const frog = art('frog');
    frog.scale.set(0.6);
    frog.position.set(40, -60);
    const bell = art('bell');
    bell.scale.set(0.6);
    bell.position.set(60, -170);
    c.addChild(bell, bird, frog);
    super(c);
  }
}

function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const c = new Container();
  const kinds: Kind[] = rng.shuffle(['bird', 'frog', 'bell', 'turtle'] as Kind[]).slice(0, 2);
  kinds.forEach((k, i) => {
    const a = art(k);
    a.scale.set(0.7);
    a.position.set(i ? 55 : -55, i ? 10 : -20);
    c.addChild(a);
  });
  return c;
}

export const soundGarden: GameModule = {
  id: 'sound-garden',
  name: 'Sound Garden',
  titleLine: 'game.sound-garden',
  region: 'music-mountain',
  challenge: 'music',
  skills: ['listening', 'pitch', 'tempo', 'rhythm'],
  bands: ['lap', 'toddler', 'preschool', 'prek'],
  upright: true,
  levels: (band) => rangeFor(LEVELS, band),
  entryLevels: [8],
  describeLevel: (level) => planFor(level).name,
  // Quiet music, so the listening questions are easy to hear.
  music: silenced(STYLES.lullaby),
  touchDemo: true,
  coplayHint: 'Sing along: a high "tweet" with your hand up high, a low "ribbit" with your hand down low.',
  offScreen: "Play a pot-and-spoon drum: copy each other's taps, fast and slow.",
  hubIcon: () => new GardenIcon(),
  sticker,
  create: (ctx) => (ctx.level === 9 || ctx.level === 10 ? new PitchGarden(ctx) : new SoundGarden(ctx)),
};
