/**
 * Wave Ribbon level 4, two pulses meet (docs/definitions/wave-ribbon-4.md). A tall pulse leaves the left driver while a
 * second one, small or tall and up or down, leaves the right driver. They add where they overlap, then carry on through
 * each other. She sets the right pulse, sends, steps and replays freely, then picks which picture shows what happens
 * after the meeting and Checks it. Only a Check of a wrong picture is a miss. Rules: ./logic4.ts.
 */
import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton, spring, squash } from '../../ui/buttons';
import { againIcon, checkIcon, magnifierIcon, nextIcon, playIcon } from '../../ui/icons';
import type { Game, GameContext, TouchIntent } from '../types';
import { handIcon, meetCardArt, meetToggleArt } from './art';
import { meetLayout, type MeetLayout, type Pt } from './layout';
import { GLOW_AFTER, L_RIBBON } from './logic';
import {
  DT4,
  MEET_CLAIMS,
  MEET_STEP,
  ACROSS_STEP,
  RIGHT_CLAIM,
  STEPS4,
  T_ACROSS,
  T_MEET,
  T_RUN4,
  X_MEET,
  check4,
  emptySeen4,
  frameAt4,
  heightAt,
  leftAt,
  nextHelp4,
  nextMove4,
  noteRun,
  rightAt,
  sampleMeet,
  tellsApart,
  type Help4,
  type MeetClaim,
  type RightPulse,
  type Seen4,
} from './logic4';

const line = (id: string) => id as LineId;

export class Meet implements Game {
  pulse: RightPulse = { size: 'tall', way: 'up' };
  seen: Seen4 = emptySeen4();
  t = 0;
  playing = false;
  picked: MeetClaim | null = null;
  checked = false;
  misses = 0;
  finished = false;
  private readonly given = new Set<Help4>();
  private lastWrong: MeetClaim | null = null;
  private ran = false;
  private started = false;
  private alive = true;
  private clock = 0;
  private glowAt: Pt | null = null;
  private sounded = { meet: false, across: false };
  /** The claim order is seeded so the right one is not always first. */
  readonly claims: MeetClaim[];
  layout: MeetLayout;

  private readonly background = new Graphics();
  private readonly board = new Graphics();
  private readonly glow = new Graphics();
  readonly sendButton: RoundButton;
  readonly replayButton: RoundButton;
  readonly stepButton: RoundButton;
  readonly helpButton: RoundButton;
  readonly checkButton: RoundButton;
  readonly doneButton: RoundButton;
  readonly sizeButton = new Container();
  readonly wayButton = new Container();
  readonly cardNodes: Container[];

  constructor(private readonly ctx: GameContext) {
    this.claims = ctx.rng.shuffle([...MEET_CLAIMS]);
    this.layout = meetLayout(ctx.view);
    for (const g of [this.background, this.board, this.glow]) g.eventMode = 'none';
    ctx.stage.addChild(this.background, this.board);
    this.sendButton = new RoundButton(playIcon(), swatch.green, 50, () => this.send());
    this.replayButton = new RoundButton(againIcon(), swatch.blue, 50, () => this.replay());
    this.stepButton = new RoundButton(nextIcon(0xffffff), swatch.purple, 50, () => this.step());
    this.helpButton = new RoundButton(handIcon(), swatch.orange, 50, () => this.help());
    this.checkButton = new RoundButton(magnifierIcon(), swatch.yellow, 50, () => this.check());
    this.doneButton = new RoundButton(checkIcon(), swatch.green, 50, () => this.done());
    ctx.stage.addChild(
      this.sendButton,
      this.replayButton,
      this.stepButton,
      this.helpButton,
      this.checkButton,
      this.doneButton,
    );
    for (const [node, kind] of [
      [this.sizeButton, 'size'],
      [this.wayButton, 'way'],
    ] as const) {
      onTap(
        node,
        () => {
          squash(node);
          spring(node, 90);
          this.toggle(kind);
        },
        { cooldown: 150 },
      );
      ctx.stage.addChild(node);
    }
    this.cardNodes = this.claims.map((id) => {
      const node = new Container();
      onTap(node, () => this.pick(id), { cooldown: 150 });
      ctx.stage.addChild(node);
      return node;
    });
    ctx.stage.addChild(this.glow);
  }

  get hints() {
    return this.given.size;
  }

  // ---- Running the ribbon ----

  send() {
    if (this.finished) return;
    this.t = 0;
    this.playing = true;
    this.ran = true;
    this.sounded = { meet: false, across: false };
    this.glowAt = null;
    sfx.pluck(5);
  }

  replay() {
    if (this.finished) return;
    if (!this.ran) {
      this.glowAt = { ...this.layout.send };
      void this.ctx.say(line('ribbonmeet.send-first'));
      return;
    }
    this.send();
  }

  /** One frame forward (a sixth of a second); after the last it starts again from flat. */
  step() {
    if (this.finished) return;
    const next = frameAt4(this.t) + 1;
    this.playing = false;
    this.ran = true;
    this.t = next > STEPS4 ? 0 : next * DT4;
    if (this.t === 0) this.sounded = { meet: false, across: false };
    this.glowAt = null;
    sfx.tick();
    this.noteFrame();
  }

  /** Changes the right pulse's size or way: the ribbon goes flat until Send. Always free. */
  toggle(kind: 'size' | 'way') {
    if (this.finished) return;
    this.pulse =
      kind === 'size'
        ? { ...this.pulse, size: this.pulse.size === 'tall' ? 'small' : 'tall' }
        : { ...this.pulse, way: this.pulse.way === 'up' ? 'down' : 'up' };
    this.t = 0;
    this.playing = false;
    this.sounded = { meet: false, across: false };
    this.glowAt = null;
    sfx.tick();
    this.drawToggles();
  }

  private noteFrame() {
    const before = this.seen.apart;
    this.seen = noteRun(this.seen, this.pulse, this.t);
    if (!this.sounded.meet && this.t >= T_MEET - 1e-9) {
      this.sounded.meet = true;
      sfx.marimba(7, 0.4);
    }
    if (!this.sounded.across && this.t >= T_ACROSS - 1e-9) {
      this.sounded.across = true;
      sfx.bell(11, 0.3);
      // Two tall up pulses look the same passing or bouncing: say so once the run is through, free.
      if (!tellsApart(this.pulse)) {
        this.glowAt = { ...this.layout.way };
        void this.ctx.say(line('ribbonmeet.look-alike'));
      }
    }
    if (this.seen.apart !== before) this.drawCards();
  }

  // ---- Cards, Check, Help and Done ----

  pick(id: MeetClaim) {
    if (this.finished) return;
    if (!this.seen.apart) return this.nudgeRun();
    this.picked = id;
    this.checked = false;
    this.glowAt = null;
    sfx.tick();
    this.drawCards();
  }

  private nudgeRun() {
    if (!tellsApart(this.pulse)) {
      this.glowAt = { ...this.layout.way };
      void this.ctx.say(line('ribbonmeet.look-alike'));
    } else {
      this.glowAt = { ...this.layout.send };
      void this.ctx.say(line('ribbonmeet.watch-through'));
    }
  }

  check() {
    if (this.finished) return;
    const r = check4(this.seen, this.picked);
    if (r.kind === 'need-run') return this.nudgeRun();
    if (r.kind === 'pick-card') {
      void this.ctx.say('wave-ribbon.pick-card');
      return;
    }
    if (r.kind === 'right') {
      if (!this.checked) {
        sfx.bell(11, 0.3);
        this.ctx.pet.cheer();
      }
      this.checked = true;
      this.glowAt = { ...this.layout.done };
      void this.ctx.say(line('ribbonmeet.right'));
      return;
    }
    // A wrong picture: one miss (not again for the same unchanged choice); the run plays again with pulses that differ.
    if (this.lastWrong !== r.card) this.misses++;
    this.lastWrong = r.card;
    sfx.boing();
    if (!tellsApart(this.pulse)) {
      this.pulse = { ...this.pulse, way: 'down' };
      this.drawToggles();
    }
    this.send();
    if (this.misses >= GLOW_AFTER) {
      this.given.add('pick-through');
      this.glowAt = { ...this.layout.cards[this.claims.indexOf(RIGHT_CLAIM)] };
    }
    void this.ctx.say(line(r.card === 'bounce' ? 'ribbonmeet.wrong-bounce' : 'ribbonmeet.wrong-vanish'));
  }

  help() {
    if (this.finished) return;
    if (this.checked) {
      this.glowAt = { ...this.layout.done };
      void this.ctx.say(line('ribbonmeet.right'));
      return;
    }
    const id = nextHelp4(this.seen);
    this.given.add(id);
    if (id === 'run-apart') {
      // A tall down pulse against the tall up one: flat for a moment, then each carries on.
      this.pulse = { size: 'tall', way: 'down' };
      this.drawToggles();
      this.send();
      void this.ctx.say(line('ribbonmeet.help-run'));
    } else {
      this.glowAt = { ...this.layout.cards[this.claims.indexOf(RIGHT_CLAIM)] };
      void this.ctx.say(line('ribbonmeet.help-pick'));
    }
  }

  askForHint() {
    this.help();
  }

  private done() {
    if (this.finished) return;
    if (!this.checked) {
      if (!this.seen.apart) this.nudgeRun();
      else {
        this.glowAt = { ...this.layout.check };
        void this.ctx.say('wave-ribbon.pick-card');
      }
      return;
    }
    this.finished = true;
    this.glowAt = null;
    sfx.sparkle();
    this.ctx.pet.cheer();
    void this.ctx.tw
      .wait(0.6)
      .then(() => this.alive && this.ctx.finish({ misses: this.misses, hints: this.hints }));
  }

  // ---- Drawing ----

  private drawBoard() {
    const L = this.layout,
      g = this.board.clear();
    const y0 = L.restY,
      x0 = L.ribbonX;
    // The two drivers, glowing as they send.
    const sending = this.playing && this.t < 0.3;
    for (const [x, c] of [
      [x0 - 26, swatch.orange],
      [x0 + L_RIBBON + 2, swatch.teal],
    ] as const)
      g.roundRect(x, y0 - 36, 24, 72, 10)
        .fill(sending ? swatch.yellow.fill : c.fill)
        .stroke({ width: 4, color: c.line });
    // The bead's dotted post in the middle, where the crests meet.
    for (let y = y0 - 150; y < y0 + 150; y += 16) g.moveTo(x0 + X_MEET, y).lineTo(x0 + X_MEET, y + 8);
    g.stroke({ width: 4, color: swatch.brown.light, cap: 'round' });
    // Faint dashed guides: each pulse on its own, so the sum can be read against them.
    const ghost = (amp: (x: number) => number, color: number) => {
      const pts = Array.from({ length: 71 }, (_, i) => {
        const x = (L_RIBBON * i) / 70;
        return { x: x0 + x, y: y0 - amp(x) };
      });
      for (let i = 0; i + 1 < pts.length; i += 2)
        g.moveTo(pts[i].x, pts[i].y).lineTo(pts[i + 1].x, pts[i + 1].y);
      g.stroke({ width: 5, color, cap: 'round' });
    };
    if (this.t > 0) {
      ghost((x) => leftAt(x, this.t), swatch.orange.light);
      ghost((x) => rightAt(x, this.t, this.pulse), swatch.teal.light);
    }
    const pts = sampleMeet(this.t, this.pulse).map((p) => ({ x: x0 + p.x, y: y0 - p.dy }));
    g.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
    g.stroke({ width: 12, color: swatch.pink.fill, cap: 'round', join: 'round' });
    const by = y0 - heightAt(X_MEET, this.t, this.pulse);
    g.circle(x0 + X_MEET, by, 20)
      .fill(swatch.blue.fill)
      .stroke({ width: 6, color: swatch.blue.line });
    g.circle(x0 + X_MEET, by, 7).fill(0xffffff);
    this.drawRuler(g);
  }

  /** The frame ruler: the frame showing now filled, the meeting frame and the far-end frame stamped once reached. */
  private drawRuler(g: Graphics) {
    const L = this.layout,
      y = L.rulerY,
      now = frameAt4(this.t);
    for (let k = 0; k <= STEPS4; k++) {
      const x = L.ribbonX + (L_RIBBON * k) / STEPS4;
      g.moveTo(x, y - 9)
        .lineTo(x, y + 9)
        .stroke({
          width: k === now ? 8 : 3,
          color: k === now ? swatch.blue.line : swatch.brown.light,
          cap: 'round',
        });
    }
    g.moveTo(L.ribbonX, y)
      .lineTo(L.ribbonX + L_RIBBON, y)
      .stroke({ width: 3, color: swatch.brown.light });
    if (this.t >= T_MEET - 1e-9) {
      const x = L.ribbonX + (L_RIBBON * MEET_STEP) / STEPS4;
      g.circle(x, y, 13).stroke({ width: 4, color: swatch.blue.line });
    }
    if (this.t >= T_ACROSS - 1e-9) {
      const x = L.ribbonX + (L_RIBBON * ACROSS_STEP) / STEPS4;
      g.circle(x, y, 13).stroke({ width: 4, color: swatch.yellow.line });
    }
  }

  private drawToggles() {
    const { w, h } = this.layout.toggle;
    for (const [node, kind] of [
      [this.sizeButton, 'size'],
      [this.wayButton, 'way'],
    ] as const) {
      node.removeChildren().forEach((c) => c.destroy({ children: true }));
      node.addChild(meetToggleArt(kind, this.pulse.size, this.pulse.way === 'up', w, h));
      node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    }
  }

  private drawCards() {
    const L = this.layout;
    this.claims.forEach((id, i) => {
      const node = this.cardNodes[i];
      node.removeChildren().forEach((c) => c.destroy({ children: true }));
      const art = meetCardArt(id, L.card.w, L.card.h, this.picked === id);
      art.alpha = this.seen.apart ? 1 : 0.55;
      node.addChild(art);
      node.hitArea = new Rectangle(-L.card.w / 2, -L.card.h / 2, L.card.w, L.card.h);
    });
  }

  // ---- Game ----

  start() {
    this.started = true;
    this.drawToggles();
    this.drawCards();
    void this.ctx.instruct(line('ribbonmeet.instruct'));
  }

  update(dt: number) {
    this.clock += dt;
    if (this.playing) {
      this.t = Math.min(T_RUN4, this.t + dt);
      if (this.t >= T_RUN4) this.playing = false;
    }
    if (this.started) this.noteFrame();
    this.drawBoard();
    this.doneButton.alpha = this.checked ? 1 : 0.55;
    this.replayButton.alpha = this.ran ? 1 : 0.55;
    this.checkButton.alpha = this.picked ? 1 : 0.7;
    const g = this.glow.clear();
    const at = this.glowAt;
    if (at)
      g.circle(at.x, at.y, 66).stroke({
        width: 8,
        color: swatch.yellow.line,
        alpha: 0.6 + 0.4 * Math.sin(this.clock * 4),
      });
  }

  resize(v: View) {
    this.layout = meetLayout(v);
    const L = this.layout;
    this.background.clear().rect(0, 0, v.w, v.h).fill(0xeaf6ff);
    this.background
      .roundRect(L.bench.x, L.bench.y, L.bench.w, L.bench.h, 36)
      .fill(0xfbfdff)
      .stroke({ width: 4, color: swatch.blue.light });
    this.sendButton.position.copyFrom(L.send);
    this.replayButton.position.copyFrom(L.replay);
    this.stepButton.position.copyFrom(L.step);
    this.helpButton.position.copyFrom(L.help);
    this.checkButton.position.copyFrom(L.check);
    this.doneButton.position.copyFrom(L.done);
    this.sizeButton.position.copyFrom(L.size);
    this.wayButton.position.copyFrom(L.way);
    this.cardNodes.forEach((n, i) => n.position.copyFrom(L.cards[i]));
    this.glowAt = null;
    this.drawToggles();
    this.drawCards();
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: turn the right pulse down, send and watch it through, pick the claim, Check, Done. */
  autotouch(): TouchIntent | null {
    if (this.finished || !this.started) return null;
    const move = nextMove4(this.seen, this.pulse, this.playing, this.picked, this.checked);
    if ('wait' in move) return null;
    if ('done' in move) return { tap: { on: this.doneButton } };
    if ('send' in move) return { tap: { on: this.sendButton } };
    if ('size' in move) return { tap: { on: this.sizeButton } };
    if ('way' in move) return { tap: { on: this.wayButton } };
    if ('claim' in move) return { tap: { on: this.cardNodes[this.claims.indexOf(move.claim)] } };
    return { tap: { on: this.checkButton } };
  }

  destroy() {
    this.alive = false;
  }
}
