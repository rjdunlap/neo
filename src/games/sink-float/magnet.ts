import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineVars } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { idle, type CouchControls } from '../../engine/controller';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { drawTank, magnetArt, magnetIcon, sampleArt } from './art';
import { MAGNET_TRAY_H, MAGNET_TRAY_W, magnetPlaces } from './experiment-layout';
import {
  BUTTON_H,
  BUTTON_W,
  magnetRoundsFor,
  pickedUp,
  sampleWord,
  type MagnetRound,
  type Sample,
} from './logic';

/** Where the round is: a guess about the glowing sample, its test, the evidence question, or the end. */
type Phase = 'guess' | 'test' | 'question' | 'done';
type Where = 'sand' | 'up' | 'stayed' | 'ask';

interface Item {
  sample: Sample;
  node: Container;
  where: Where;
  /** Its place on the sand, left to right. */
  slot: number;
}

/** How far under the magnet's centre a picked-up sample hangs, and how far above a sample the magnet stops to touch it. */
const GRIP = 62;
/** The samples are drawn this much bigger than their art, inside the same touch box. */
const ART_SCALE = 1.3;
/** A sample's scale in a tray. */
const TRAY_SCALE = 0.5;

/**
 * Magnet fishing (level 13, docs/definitions/magnet-fishing.md): samples named by material lie on the sand. For each she
 * makes a free guess, then taps it and the magnet on its line is lowered to touch it: steel clicks on and rides up to the
 * "picked up" tray; aluminum, copper, wood and shell stay and slide to the "stayed" tray. Each round ends with one scored
 * question: of two samples she has just tested, which one did the magnet pick up? Water plays no part: no splash, no bob.
 */
export class MagnetFishing implements Game {
  readonly rounds: MagnetRound[];
  round = 0;
  /** The sample being guessed about or tested, by sand slot. */
  current = 0;
  phase: Phase = 'guess';
  items: Item[] = [];
  /** Misses on the current question; two bring the glow. */
  wrong = 0;
  misses = 0;
  hints = 0;
  busy = false;
  finished = false;
  readonly magnet = new Container();
  readonly upButton = new Container();
  readonly stayButton = new Container();

  private readonly background = new Graphics();
  private readonly tankBack = new Graphics();
  private readonly tankFront = new Graphics();
  private readonly trays = new Graphics();
  private readonly trayIcons = [magnetIcon(true), magnetIcon(false)];
  private readonly rod = new Graphics();
  private readonly line = new Graphics();
  private readonly glow = new Graphics();
  private readonly ring = new Graphics();
  private view: View;
  private places: ReturnType<typeof magnetPlaces>;
  private clock = 0;
  private hinted = false;
  private glowOn = false;
  /** A wrong answer's re-test is running: taps count nothing until it ends. */
  private explaining = false;
  private lastLine: LineId = 'sink.magnet-ask';
  private lastVars: LineVars = {};
  private pick = 0;
  private couchOn = false;
  private botWait = 1.2;
  askForHint = () => this.requestHint();
  hintLabel = 'Show a hint';

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.rounds = magnetRoundsFor(ctx.rng);
    this.places = magnetPlaces(this.view, this.rounds[0].samples.length);
    this.magnet.addChild(magnetArt());
    this.magnet.hitArea = new Rectangle(-80, -80, 160, 160);
    onTap(this.magnet, () => {
      if (this.phase === 'test') void this.test(this.current);
    });
    for (const [button, up] of [
      [this.upButton, true],
      [this.stayButton, false],
    ] as const) {
      button.addChild(tile(150, 130), magnetIcon(up));
      button.hitArea = new Rectangle(-BUTTON_W / 2, -BUTTON_H / 2, BUTTON_W, BUTTON_H);
      onTap(button, () => this.guess(up));
      button.visible = false;
    }
    for (const g of [this.background, this.tankFront, this.trays, this.rod, this.line, this.glow, this.ring])
      g.eventMode = 'none';
    for (const icon of this.trayIcons) {
      icon.eventMode = 'none';
      icon.scale.set(0.55);
    }
    ctx.stage.addChild(this.background, this.trays, ...this.trayIcons, this.tankBack, this.rod, this.line);
    ctx.stage.addChild(this.magnet, this.tankFront, this.upButton, this.stayButton, this.glow, this.ring);
  }

  start() {
    this.resize(this.view);
    this.dealRound(0);
  }

  private instruct(line: LineId, vars: LineVars = {}) {
    this.lastLine = line;
    this.lastVars = vars;
    void this.ctx.instruct(line, vars);
  }

  private get roundNow() {
    return this.rounds[this.round];
  }

  private itemAt(slot: number) {
    return this.items.find((i) => i.slot === slot) as Item;
  }

  // The round -----------------------------------------------------------------------------

  /** The round's samples come out on the sand, and the first one glows. */
  private dealRound(r: number) {
    for (const it of this.items) {
      this.ctx.tw.kill(it.node);
      it.node.destroy({ children: true });
    }
    this.round = r;
    this.wrong = 0;
    this.hinted = this.glowOn = false;
    this.places = magnetPlaces(this.view, this.roundNow.samples.length);
    this.items = this.roundNow.samples.map((sample, slot) => {
      const node = new Container();
      const art = sampleArt(sample);
      art.scale.set(ART_SCALE);
      node.addChild(art);
      node.hitArea = new Rectangle(-85, -65, 170, 130);
      const item: Item = { sample, node, where: 'sand', slot };
      onTap(node, () => this.tapItem(item));
      this.ctx.stage.addChildAt(node, this.ctx.stage.getChildIndex(this.tankFront));
      node.position.copyFrom(this.homeOf(item));
      node.scale.set(0);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      return item;
    });
    this.ask(0);
  }

  /** "Here is the steel washer. Will the magnet pick it up?" and the two guess buttons. */
  private ask(slot: number) {
    this.snap();
    this.current = slot;
    this.phase = 'guess';
    this.pick = 0;
    this.upButton.visible = this.stayButton.visible = true;
    this.instruct('sink.magnet-ask', { thing: sampleWord(this.itemAt(slot).sample) });
  }

  private guessedUp = false;

  /** A free guess: never wrong, never counted. */
  private guess(up: boolean) {
    if (this.phase !== 'guess' || this.busy || this.finished) return;
    this.guessedUp = up;
    sfx.pop(up ? 9 : 5);
    const b = up ? this.upButton : this.stayButton;
    b.scale.set(0.9);
    void this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
    this.upButton.visible = this.stayButton.visible = false;
    this.phase = 'test';
  }

  private tapItem(item: Item) {
    if (this.phase === 'test' && item.slot === this.current) void this.test(item.slot);
    else if (this.phase === 'question' && item.where === 'ask') void this.answer(item);
  }

  /** The magnet moves over the sample and lowers on its line until it touches it. */
  private async lowerOnto(item: Item) {
    const tw = this.ctx.tw;
    const rest = this.places.rest;
    await tw.to(this.magnet, { x: item.node.x, y: rest.y }, { duration: 0.4, ease: ease.inOutSine });
    await tw.to(this.magnet, { y: item.node.y - GRIP }, { duration: 0.55, ease: ease.inQuad });
  }

  /** The test: the magnet touches the sample, and either lifts it or lifts away alone. Never a miss. */
  private async test(slot: number) {
    if (this.phase !== 'test' || this.busy || this.finished) return;
    this.busy = true;
    const tw = this.ctx.tw;
    const item = this.itemAt(slot);
    await this.lowerOnto(item);
    if (this.finished) return;
    const up = pickedUp(item.sample);
    const rest = this.places.rest;
    if (up) {
      sfx.tick();
      await Promise.all([
        tw.to(this.magnet, { y: rest.y }, { duration: 0.6, ease: ease.inOutSine }),
        tw.to(item.node, { y: rest.y + GRIP }, { duration: 0.6, ease: ease.inOutSine }),
      ]);
    } else {
      sfx.clunk();
      this.ctx.particles.burst(item.node.x, item.node.y + 30, {
        colors: [swatch.yellow.light, wood.light],
        count: 10,
        speed: [30, 90],
        gravity: 260,
        angle: -Math.PI / 2,
        spread: 1.6,
        size: [0.2, 0.35],
        life: [0.4, 0.7],
      });
      await tw.to(this.magnet, { y: rest.y }, { duration: 0.5, ease: ease.inOutSine });
    }
    if (this.finished) return;
    item.where = up ? 'up' : 'stayed';
    await this.moveHome(item, 0.5);
    if (this.finished) return;
    await this.ctx.say(up ? 'sink.magnet-up' : 'sink.magnet-stays', { thing: sampleWord(item.sample) });
    await this.ctx.say(up === this.guessedUp ? 'sink.right' : 'sink.surprise');
    if (this.finished) return;
    this.busy = false;
    if (slot + 1 < this.items.length) return this.ask(slot + 1);
    return this.openQuestion();
  }

  /** The evidence pair hops up into the middle of the tank, side by side. */
  private async openQuestion() {
    this.busy = true;
    this.phase = 'question';
    this.current = -1;
    this.wrong = 0;
    this.hinted = this.glowOn = this.explaining = false;
    this.pick = 0;
    const pair = this.roundNow.pair;
    await Promise.all(
      pair.map((s) => {
        const it = this.items.find((i) => i.sample === s) as Item;
        it.where = 'ask';
        return this.moveHome(it, 0.5);
      }),
    );
    if (this.finished) return;
    if (this.roundNow.shiny) await this.ctx.say('sink.magnet-shiny');
    if (this.finished) return;
    this.busy = false;
    this.snap();
    this.instruct('sink.magnet-which');
  }

  /** The only scored step: a wrong tap is a miss and a re-test of that sample; two misses bring the glow (one hint). */
  private async answer(item: Item) {
    if (this.phase !== 'question' || this.busy || this.explaining || this.finished) return;
    if (!pickedUp(item.sample)) {
      this.misses++;
      this.wrong++;
      this.explaining = true;
      sfx.boing();
      const tw = this.ctx.tw;
      await this.lowerOnto(item);
      if (this.finished) return;
      sfx.clunk();
      await tw.to(this.magnet, { y: this.places.rest.y }, { duration: 0.5, ease: ease.inOutSine });
      if (this.finished) return;
      await this.ctx.say('sink.magnet-wrong', { thing: sampleWord(item.sample) });
      if (this.finished) return;
      this.explaining = false;
      if (this.wrong >= 2) this.showHint();
      return;
    }
    this.busy = true;
    this.glowOn = false;
    sfx.sparkle();
    this.ctx.pet.cheer();
    this.ctx.particles.burst(item.node.x, item.node.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.white.fill],
      count: 14,
      speed: [120, 260],
      gravity: 200,
      angle: -Math.PI / 2,
      spread: 2,
    });
    await this.ctx.say('sink.magnet-yes', { thing: sampleWord(item.sample) });
    if (this.finished) return;
    await Promise.all(
      this.items
        .filter((i) => i.where === 'ask')
        .map((i) => {
          i.where = pickedUp(i.sample) ? 'up' : 'stayed';
          return this.moveHome(i, 0.4);
        }),
    );
    if (this.finished) return;
    this.busy = false;
    if (this.round + 1 < this.rounds.length) return this.dealRound(this.round + 1);
    return this.end();
  }

  /** The picked-up sample glows, with a line about what to look for. One hint per question, however it was asked for. */
  private showHint() {
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    this.glowOn = true;
    void this.ctx.say('sink.magnet-hint');
  }

  /** The pause sheet's Show a hint: the glow during a question, otherwise the instruction again, uncounted. */
  private requestHint() {
    if (this.finished) return;
    if (this.phase === 'question' && !this.busy && !this.explaining) this.showHint();
    else void this.ctx.instruct(this.lastLine, this.lastVars);
  }

  private async end() {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'done';
    await this.ctx.tw.wait(0.6);
    this.ctx.pet.cheer();
    sfx.sparkle();
    await this.ctx.say('sink.magnet-done');
    // Nothing for the journal: the samples are not Sink or Float's things.
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  // Bots and the controller --------------------------------------------------------------

  private get rightAsk(): Item | undefined {
    return this.items.find((i) => i.where === 'ask' && pickedUp(i.sample));
  }

  /** The ghost finger: guess by the rule, tap the sample to test it, and tap the picked-up one in the question. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.explaining) return null;
    if (this.phase === 'guess')
      return { tap: { on: pickedUp(this.itemAt(this.current).sample) ? this.upButton : this.stayButton } };
    if (this.phase === 'test') return { tap: { on: this.itemAt(this.current).node } };
    const right = this.rightAsk;
    return this.phase === 'question' && right ? { tap: { on: right.node } } : null;
  }

  /** Guessing, left and right ring a button; testing, the action button lowers the magnet; in the question, they ring a sample. */
  control(input: CouchControls) {
    this.couchOn = true;
    if (this.busy || this.explaining || this.finished) return;
    for (const p of input.players) {
      if (this.phase === 'test') {
        if (p.action) return void this.test(this.current);
        continue;
      }
      if (p.direction === 0) this.pick = 1;
      else if (p.direction === 2) this.pick = 0;
      if (!p.action) continue;
      if (this.phase === 'guess') return this.guess(this.pick === 0);
      const asked = this.askItems();
      if (this.phase === 'question' && asked[this.pick]) return void this.answer(asked[this.pick]);
    }
  }

  /** The "watch me" demo: rings the rule's guess, tests, then rings and picks the picked-up sample. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    out.players[0].active = true;
    this.botWait -= dt;
    if (this.busy || this.explaining || this.finished || this.botWait > 0) return out;
    let want = -1;
    if (this.phase === 'guess') want = pickedUp(this.itemAt(this.current).sample) ? 0 : 1;
    else if (this.phase === 'question') want = this.askItems().findIndex((i) => pickedUp(i.sample));
    if (want >= 0 && want !== this.pick) {
      out.players[0].direction = want === 1 ? 0 : 2;
      this.botWait = 0.6;
      return out;
    }
    out.players[0].action = true;
    this.botWait = 1.2;
    return out;
  }

  /** The question's two samples, left to right. */
  private askItems(): Item[] {
    return this.roundNow.pair.map((s) => this.items.find((i) => i.sample === s) as Item);
  }

  // Layout -------------------------------------------------------------------------------

  /** Where an item belongs now: its sand slot, its place in a tray, or its side of the question. */
  private homeOf(item: Item): { x: number; y: number; scale: number } {
    const P = this.places;
    if (item.where === 'sand') return { ...P.sand[item.slot], scale: 1 };
    if (item.where === 'ask') {
      const side = this.roundNow.pair.indexOf(item.sample);
      return { ...P.ask[side], scale: 1.25 };
    }
    const tray = P.trays[item.where];
    const inTray = this.items.filter((i) => i.where === item.where).sort((a, b) => a.slot - b.slot);
    const k = inTray.indexOf(item);
    const n = inTray.length;
    const step = Math.min(56, (MAGNET_TRAY_W - 70) / Math.max(1, n - 1));
    return { x: tray.x + 22 + (k - (n - 1) / 2) * step, y: tray.y + 30, scale: TRAY_SCALE };
  }

  private async moveHome(item: Item, duration: number) {
    const h = this.homeOf(item);
    // Others in the same tray shuffle over to make room.
    for (const other of this.items)
      if (other !== item && other.where === item.where && item.where !== 'ask') {
        const o = this.homeOf(other);
        void this.ctx.tw.to(other.node, { x: o.x, y: o.y }, { duration: 0.3, ease: ease.outQuad });
      }
    await Promise.all([
      this.ctx.tw.to(item.node, { x: h.x, y: h.y }, { duration, ease: ease.inOutSine }),
      this.ctx.tw.to(item.node.scale, { x: h.scale, y: h.scale }, { duration, ease: ease.inOutSine }),
    ]);
  }

  resize(v: View) {
    this.view = v;
    this.places = magnetPlaces(v, this.items.length || this.rounds[this.round].samples.length);
    const P = this.places;
    const t = P.tank;
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.teal.light)
      .rect(0, t.bottom, v.w, v.h - t.bottom)
      .fill(wood.light)
      .rect(0, t.bottom - 8, v.w, 12)
      .fill(wood.fill);
    const back = this.tankBack.clear();
    const front = this.tankFront.clear();
    drawTank(back, front, t, true);
    back.roundRect(t.l + 10, t.bottom - 40, t.r - t.l - 20, 32, 12).fill(swatch.yellow.light);
    this.rod
      .clear()
      .roundRect(t.l + 10, t.top - 14, t.r - t.l - 20, 14, 7)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    const trays = this.trays.clear();
    for (const [i, k] of (['up', 'stayed'] as const).entries()) {
      const p = P.trays[k];
      trays
        .roundRect(p.x - MAGNET_TRAY_W / 2, p.y - MAGNET_TRAY_H / 2, MAGNET_TRAY_W, MAGNET_TRAY_H, 26)
        .fill({ color: swatch.white.fill, alpha: 0.7 })
        .stroke({ width: 5, color: k === 'up' ? swatch.red.line : wood.line });
      this.trayIcons[i].position.set(p.x - MAGNET_TRAY_W / 2 + 40, p.y - 34);
    }
    this.upButton.position.copyFrom(P.buttons.up);
    this.stayButton.position.copyFrom(P.buttons.stayed);
    // Mid-move, the tweens run on (a killed tween never resolves); the next calm moment snaps everything to the new view.
    if (!this.busy && !this.explaining) this.snap();
  }

  /** Every sample to its place on this view, and the magnet to its rest. */
  private snap() {
    this.magnet.position.copyFrom(this.places.rest);
    for (const it of this.items) {
      const h = this.homeOf(it);
      it.node.position.set(h.x, h.y);
      if (it.node.scale.x > 0.99 * h.scale || it.where !== 'sand') it.node.scale.set(h.scale);
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.line
      .clear()
      .moveTo(this.magnet.x, this.places.tank.top - 7)
      .lineTo(this.magnet.x, this.magnet.y - 42)
      .stroke({ width: 3, color: swatch.white.line });
    const g = this.glow.clear();
    const target =
      this.phase === 'guess' || (this.phase === 'test' && !this.busy)
        ? this.itemAt(this.current)
        : this.phase === 'question' && this.glowOn && !this.busy
          ? this.rightAsk
          : undefined;
    if (target && !this.finished)
      g.roundRect(target.node.x - 86, target.node.y - 68, 172, 136, 28).stroke({
        width: 7,
        color: swatch.yellow.line,
        alpha: 0.6 + 0.4 * Math.sin(this.clock * 4),
      });
    const ring = this.ring.clear();
    if (!this.couchOn || this.busy || this.explaining || this.finished) return;
    if (this.phase === 'guess') {
      const b = this.pick === 0 ? this.upButton : this.stayButton;
      ring
        .roundRect(b.x - BUTTON_W / 2 - 10, b.y - BUTTON_H / 2 - 10, BUTTON_W + 20, BUTTON_H + 20, 30)
        .stroke({ width: 8, color: swatch.teal.line });
    } else if (this.phase === 'question') {
      const it = this.askItems()[this.pick];
      if (it)
        ring
          .roundRect(it.node.x - 110, it.node.y - 85, 220, 170, 30)
          .stroke({ width: 8, color: swatch.teal.line });
    }
  }

  destroy() {
    this.finished = true;
  }
}
