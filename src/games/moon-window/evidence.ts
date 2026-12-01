// Moon Window levels 7–8, Notes and the model (docs/definitions/moon-window-evidence.md): level 7 moves three Moons
// until the model agrees with every side-free note; level 8 keeps two places that fit a note until another note decides.
import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import { tile } from '../shared';
import type { GameContext, TouchIntent } from '../types';
import {
  checkArt,
  drawMoon,
  drawNote,
  envelopeArt,
  frameArt,
  magnifierArt,
  modelMoonArt,
  openStopArt,
  orbitArt,
  pebbleArt,
  sunArt,
  tagArt,
} from './art';
import { Linked } from './linked';
import {
  AMOUNT_WORDS,
  amountOf,
  center,
  decidingNote,
  firstDisagreeing,
  fits,
  lit,
  maybeCases,
  MaybeRound,
  mendBoards,
  MendRound,
  neighbour,
  orbitPoint,
  pathTo,
  placesFitting,
  STOPS,
  TAGS,
  type Amount,
  type Box,
  type EvidenceLayout,
} from './logic';

const EARTH_R = 46;
const MODEL_MOON_R = 34;
/** How full a note's jar is for an amount: the lit fraction of a place that fits it. */
const fill = (a: Amount) => lit(placesFitting(a)[0]);
const xy = (p: { x: number; y: number }) => [p.x, p.y] as const;
/** Each level's authored first round leads its first round of a session, and every demonstration. */
const shown = new Set<number>();

/** What both levels share: the orbit picture with all eight places, the Earth and the sunlight. */
abstract class Evidence extends Linked {
  protected readonly picture = new Container();
  readonly stops: Container[] = [];
  readonly earth = new Container();
  readonly sun: Container;

  constructor(ctx: GameContext) {
    super(ctx);
    const E = this.ev;
    this.picture.addChild(orbitArt(E.R, EARTH_R));
    this.picture.eventMode = 'passive';
    ctx.stage.addChild(this.picture);
    this.earth.hitArea = new Rectangle(-E.earthBox.w / 2, -E.earthBox.h / 2, E.earthBox.w, E.earthBox.h);
    onTap(this.earth, () => this.tapSun(this.earth));
    this.picture.addChild(this.earth);
    this.sun = this.button(E.sun, 'yellow', sunArt(E.sun.w - 10, E.sun.h - 20), () => this.tapSun());
    this.sun.removeChildAt(0).destroy();
    for (let k = 0; k < STOPS; k++) {
      const node = new Container();
      node.addChild(openStopArt(MODEL_MOON_R + 12));
      const b = E.stops[k];
      node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      onTap(node, () => {
        this.squash(node);
        this.tapStop(k);
      });
      this.picture.addChild(node);
      this.stops.push(node);
    }
  }

  protected get ev(): EvidenceLayout {
    return this.layout.evidence!;
  }

  protected abstract tapStop(k: number): void;

  private tapSun(node?: Container) {
    if (node) this.squash(node);
    if (!this.finished) void this.ctx.say('moonwindow6.sun');
  }

  /** The window shows the view from place `k` (nothing while `k` is null). */
  protected showView(k: number | null) {
    if (k === null) this.moon.clear();
    else drawMoon(this.moon, k, this.layout.moonR);
  }

  /** A note card: a tile with the jar and, at level 7, its tag. */
  protected noteCard(box: Box, tag?: (typeof TAGS)[number]) {
    const node = new Container();
    const jar = new Graphics();
    node.addChild(tile(box.w, box.h, 'blue'), jar);
    if (tag) {
      const t = tagArt(tag, 14);
      t.position.set(box.w / 2 - 22, -box.h / 2 + 22);
      node.addChild(t);
    }
    node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    this.ctx.stage.addChild(node);
    return { node, jar };
  }

  protected stopCenter(k: number) {
    const E = this.ev;
    const p = orbitPoint(k, E.R);
    return { x: E.earth.x + p.x, y: E.earth.y + p.y };
  }

  protected place() {
    const E = this.ev;
    this.picture.position.set(E.earth.x, E.earth.y);
    this.stops.forEach((s, k) => s.position.set(...xy(orbitPoint(k, E.R))));
    this.sun.position.set(...xy(center(E.sun)));
  }
}

// Level 7, Mend the model --------------------------------------------------------------------------------------------

interface MoonPiece {
  node: Container;
  /** Its angle on the path, in places (fractional while it glides). */
  pos: { k: number };
}

export class MendGame extends Evidence {
  readonly round: MendRound;
  readonly moons: MoonPiece[] = [];
  readonly notes: { node: Container; jar: Graphics }[] = [];
  readonly check: Container;
  /** The Moon whose view the window shows, and whose note glows. */
  selected = -1;
  private readonly select = new Graphics();

  constructor(ctx: GameContext) {
    super(ctx);
    const boards = mendBoards(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new MendRound(ctx.demo ? boards.slice(0, 1) : boards);
    TAGS.forEach((tag, i) => {
      const node = new Container();
      const t = tagArt(tag, 12);
      t.position.set(MODEL_MOON_R * 0.75, -MODEL_MOON_R * 0.75);
      node.addChild(modelMoonArt(MODEL_MOON_R), t);
      node.eventMode = 'none';
      this.picture.addChild(node);
      this.moons.push({ node, pos: { k: 0 } });
      const card = this.noteCard(this.ev.notes[i], tag);
      onTap(card.node, () => {
        this.squash(card.node);
        this.choose(i);
      });
      this.notes.push(card);
    });
    const chk = new Container();
    chk.addChild(checkArt());
    this.check = this.button(this.ev.check, 'green', chk, () => void this.pressCheck());
    this.select.eventMode = 'none';
    ctx.stage.addChild(this.select, this.glow);
    this.showBoard();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.ctx.instruct('moonwindow7.instruct'));
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
    if (this.round.agreeing) return { tap: { on: this.check } };
    const h = this.round.hintFor();
    if (!h) return null;
    return this.selected === h.moon
      ? { tap: { on: this.stops[h.to] } }
      : { tap: { on: this.stops[this.round.places[h.moon]] } };
  }

  askForHint() {
    if (this.finished || this.busy || this.round.finished) return;
    this.round.ask();
    this.hints = this.round.hints;
    this.drawGlow();
    void this.ctx.say('moonwindow.hint');
  }

  private showBoard() {
    const b = this.round.board;
    this.moons.forEach((m, i) => (m.pos.k = this.round.places[i]));
    this.notes.forEach((n, i) => drawNote(n.jar, fill(b.notes[i]), this.ev.notes[i].w, this.ev.notes[i].h));
    this.selected = -1;
    this.showView(null);
    this.placeMoons();
    this.drawSelect();
  }

  /** Select a Moon and its note: the window shows its view and the pet says both; free. */
  private choose(i: number) {
    if (this.busy || this.finished || this.round.finished) return;
    this.selected = i;
    const k = this.round.places[i];
    this.showView(k);
    this.drawSelect();
    const note = AMOUNT_WORDS[this.round.board.notes[i]];
    void this.ctx.say('moonwindow7.select', { has: AMOUNT_WORDS[amountOf(k)], note });
  }

  protected tapStop(k: number) {
    if (this.busy || this.finished || this.round.finished) return;
    const at = this.round.places.indexOf(k);
    if (at >= 0) return this.choose(at);
    if (this.selected < 0) return void this.ctx.instruct('moonwindow7.instruct');
    const i = this.selected;
    const from = this.round.places[i];
    if (!this.round.move(i, k)) return;
    void this.glide(i, pathTo(from, k));
  }

  /** Glide a Moon forward along the path to its new place, the window following; never counted. */
  private async glide(i: number, path: number[]) {
    this.busy = true;
    const m = this.moons[i];
    for (const k of path) {
      await this.ctx.tw.to(m.pos, { k: m.pos.k + 1 }, { duration: 0.22, ease: ease.inOutSine });
      m.pos.k = k;
      this.showView(k);
      this.placeMoons();
      sfx.bell(2 + (k % 5), 0.1);
    }
    this.busy = false;
    this.drawGlow();
    const k = this.round.places[i];
    void this.ctx.say('moonwindow7.select', {
      has: AMOUNT_WORDS[amountOf(k)],
      note: AMOUNT_WORDS[this.round.board.notes[i]],
    });
  }

  private async pressCheck() {
    if (this.busy || this.finished || this.round.finished) return;
    const b = this.round.board;
    const places = [...this.round.places];
    const out = this.round.check();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    if (out === 'wrong') {
      sfx.boing();
      const i = firstDisagreeing(places, b.notes);
      this.selected = i;
      this.showView(places[i]);
      this.drawSelect();
      this.drawGlow();
      await this.ctx.say('moonwindow7.miss', {
        tag: TAGS[i],
        has: AMOUNT_WORDS[amountOf(places[i])],
        note: AMOUNT_WORDS[b.notes[i]],
      });
      return;
    }
    this.busy = true;
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    const w = center(this.layout.window);
    this.sparkle(w.x, w.y);
    await this.ctx.say('moonwindow7.right');
    await this.lightNotes(places);
    if (this.round.finished) return void this.finishWith('moonwindow7.done');
    await this.ctx.tw.wait(0.3);
    this.showBoard();
    this.drawGlow();
    this.busy = false;
    void this.ctx.instruct('moonwindow7.instruct');
  }

  /** The three notes light one by one with their Moons. */
  private async lightNotes(places: number[]) {
    for (let i = 0; i < this.notes.length; i++) {
      this.selected = i;
      this.showView(places[i]);
      this.drawSelect();
      sfx.bell(4 + i, 0.15);
      const n = this.notes[i].node;
      await this.ctx.tw.to(n.scale, { x: 1.1, y: 1.1 }, { duration: 0.15 });
      await this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2 });
    }
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.misses = this.round.misses;
    this.showBoard();
    this.drawGlow();
  }

  private placeMoons() {
    const R = this.ev.R;
    this.moons.forEach((m, i) => {
      const a = (m.pos.k * Math.PI) / 4;
      m.node.position.set(R * Math.cos(a), -R * Math.sin(a));
      m.node.scale.set(i === this.selected ? 1.2 : 1);
    });
  }

  private drawSelect() {
    const g = this.select.clear();
    this.placeMoons();
    if (this.selected < 0 || this.finished) return;
    const b = this.ev.notes[this.selected];
    g.roundRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16, 26).stroke({ width: 6, color: swatch.white.fill });
    const c = this.stopCenter(this.round.places[this.selected]);
    g.circle(c.x, c.y, MODEL_MOON_R * 1.2 + 10).stroke({ width: 5, color: swatch.white.fill });
  }

  protected place() {
    super.place();
    this.notes.forEach((n, i) => n.node.position.set(...xy(center(this.ev.notes[i]))));
    this.check.position.set(...xy(center(this.ev.check)));
    this.drawSelect();
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || !this.round.glowing) return;
    const h = this.round.hintFor();
    if (!h) return this.ring(g, this.ev.check);
    this.ring(g, this.ev.stops[this.round.places[h.moon]]);
    this.ring(g, this.ev.stops[h.to]);
  }

  update(dt: number) {
    super.update(dt);
    if (this.moons.some((m) => this.ctx.tw.busy(m.pos))) this.placeMoons();
  }
}

// Level 8, What could it be? -----------------------------------------------------------------------------------------

export class MaybeGame extends Evidence {
  readonly round: MaybeRound;
  readonly note: { node: Container; jar: Graphics };
  readonly tick: Container;
  readonly cant: Container;
  readonly envelopes: Container[] = [];
  private readonly envelopeNotes: Graphics[] = [];
  private readonly envelopeSeals: Graphics[] = [];
  private readonly pebbles: Graphics[] = [];
  private readonly smallWindow = new Container();
  private readonly smallMoon = new Graphics();
  private readonly marker = new Graphics();

  constructor(ctx: GameContext) {
    super(ctx);
    const cases = maybeCases(ctx.rng, !!ctx.demo || !shown.has(ctx.level));
    if (!ctx.demo) shown.add(ctx.level);
    this.round = new MaybeRound(ctx.demo ? cases.slice(0, 1) : cases);
    const E = this.ev;
    for (let k = 0; k < STOPS; k++) {
      const p = pebbleArt();
      p.eventMode = 'none';
      p.visible = false;
      this.stops[k].addChild(p);
      p.position.set(0, MODEL_MOON_R + 4);
      this.pebbles.push(p);
    }
    this.marker.eventMode = 'none';
    this.picture.addChild(this.marker);
    this.note = this.noteCard(E.notes[0]);
    onTap(this.note.node, () => {
      this.squash(this.note.node);
      if (!this.finished && !this.round.finished)
        void this.ctx.say('moonwindow7.note', { amount: AMOUNT_WORDS[this.round.case.first] });
    });
    const t = new Container();
    t.addChild(checkArt());
    this.tick = this.button(E.tick, 'green', t, () => void this.pressTick());
    this.cant = this.button(E.cant, 'blue', magnifierArt(), () => void this.pressCant());
    for (let i = 0; i < 2; i++) {
      const b = E.envelopes[i];
      const node = new Container();
      const jar = new Graphics();
      const seal = envelopeArt(b.w - 20, b.h - 50);
      node.addChild(tile(b.w, b.h, 'purple'), seal, jar);
      node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
      onTap(node, () => {
        this.squash(node);
        void this.openEnvelope(i as 0 | 1);
      });
      ctx.stage.addChild(node);
      this.envelopes.push(node);
      this.envelopeNotes.push(jar);
      this.envelopeSeals.push(seal);
    }
    const sd = E.small.w;
    this.smallWindow.addChild(frameArt(sd / 2 - 12), this.smallMoon);
    this.smallWindow.eventMode = 'none';
    ctx.stage.addChild(this.smallWindow, this.glow);
    this.showCase();
    this.resize(ctx.view);
  }

  start() {
    void this.ctx.say('moonwindow.intro').then(() => this.ctx.instruct('moonwindow8.instruct'));
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.round.finished) return null;
    const c = this.round.case;
    // The demonstrated path: try a fitting place first, and open the same-time note before the deciding one.
    if (this.round.step === 'first' && this.round.tried === null && !this.demoReplayed)
      return { tap: { on: this.stops[placesFitting(c.first)[0]] } };
    const same = (1 - c.decidingSlot) as 0 | 1;
    if (this.round.step === 'hunt' && !this.round.opened.has(same) && !this.demoReplayed)
      return { tap: { on: this.envelopes[same] } };
    return this.intentFor();
  }

  /** The touch for the round's next helpful action. */
  private intentFor(): TouchIntent | null {
    const a = this.round.hintAction();
    if (!a) return null;
    if (a.kind === 'cant') return { tap: { on: this.cant } };
    if (a.kind === 'open') return { tap: { on: this.envelopes[a.slot] } };
    if (a.kind === 'place') return { tap: { on: this.stops[a.k] } };
    return { tap: { on: this.tick } };
  }

  askForHint() {
    if (this.finished || this.busy || this.round.finished) return;
    this.round.ask();
    this.hints = this.round.hints;
    this.drawGlow();
    void this.ctx.say('moonwindow.hint');
  }

  private showCase() {
    const c = this.round.case;
    const E = this.ev;
    drawNote(this.note.jar, fill(c.first), E.notes[0].w, E.notes[0].h);
    this.pebbles.forEach((p) => (p.visible = false));
    this.envelopeNotes.forEach((j) => j.clear());
    this.envelopeSeals.forEach((s) => (s.visible = true));
    this.showView(null);
    this.showSteps();
  }

  /** The envelopes appear once Can't tell is said; the small window once the deciding note is open. */
  private showSteps() {
    const step = this.round.finished ? 'first' : this.round.step;
    this.envelopes.forEach((e) => (e.visible = step !== 'first'));
    this.smallWindow.visible = step === 'decided';
    this.drawSmall();
    this.drawMarker();
  }

  private drawSmall() {
    const t = this.round.finished ? null : this.round.tried;
    if (t === null || this.round.step !== 'decided') this.smallMoon.clear();
    else drawMoon(this.smallMoon, neighbour(t, this.round.case.dir), this.ev.small.w / 2 - 24);
  }

  private drawMarker() {
    const g = this.marker.clear();
    const t = this.round.finished ? null : this.round.tried;
    if (t === null) return;
    const p = orbitPoint(t, this.ev.R);
    g.circle(p.x, p.y, MODEL_MOON_R + 16).stroke({ width: 6, color: swatch.white.fill });
  }

  /** Try a place: the window shows its view; a place that fits keeps a pebble. Free. */
  protected tapStop(k: number) {
    if (this.busy || this.finished || this.round.finished) return;
    const ok = this.round.tryPlace(k);
    if (ok) this.pebbles[k].visible = true;
    this.showView(k);
    this.drawSmall();
    this.drawMarker();
    this.drawGlow();
    void this.ctx.say(ok ? 'moonwindow8.fits' : 'moonwindow8.not');
  }

  private async openEnvelope(slot: 0 | 1) {
    if (this.busy || this.finished || this.round.finished) return;
    const c = this.round.case;
    const deciding = slot === c.decidingSlot;
    const out = this.round.open(slot);
    if (out === 'ignore') return;
    this.busy = true;
    this.envelopeSeals[slot].visible = false;
    const b = this.ev.envelopes[slot];
    const amount = deciding ? decidingNote(c) : c.first;
    drawNote(this.envelopeNotes[slot], fill(amount), NOTE_W_IN(b), b.h);
    sfx.sparkle();
    this.showSteps();
    this.drawGlow();
    await this.ctx.say(deciding ? (`moonwindow8.envelope.${c.dir}` as const) : 'moonwindow8.envelope.same');
    if (deciding) await this.ctx.say('moonwindow7.note', { amount: AMOUNT_WORDS[amount] });
    else await this.ctx.say('moonwindow8.same', { note: AMOUNT_WORDS[amount] });
    this.busy = false;
  }

  private async pressCant() {
    if (this.busy || this.finished || this.round.finished) return;
    const out = this.round.cantTell();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    this.showSteps();
    this.drawGlow();
    if (out === 'right') {
      sfx.bell(7, 0.25);
      this.ctx.pet.cheer();
      return void this.ctx.say('moonwindow8.canttell');
    }
    if (out === 'still') return void this.ctx.say('moonwindow8.still');
    sfx.boing();
    void this.ctx.say('moonwindow8.miss.canttell');
  }

  private async pressTick() {
    if (this.busy || this.finished || this.round.finished) return;
    const c = this.round.case;
    const k = this.round.tried;
    if (k === null) return void this.ctx.instruct('moonwindow8.instruct');
    const decided = this.round.step === 'decided';
    const out = this.round.tick();
    this.misses = this.round.misses;
    this.hints = this.round.hints;
    if (out === 'ignore') return;
    if (out === 'might') return void this.ctx.say('moonwindow8.might');
    if (out === 'wrong') {
      sfx.boing();
      this.drawGlow();
      if (decided && fits(k, c.first))
        return void this.ctx.say('moonwindow8.miss.place', {
          when: c.dir,
          has: AMOUNT_WORDS[amountOf(neighbour(k, c.dir))],
          note: AMOUNT_WORDS[decidingNote(c)],
        });
      return void this.ctx.say('moonwindow7.select', {
        has: AMOUNT_WORDS[amountOf(k)],
        note: AMOUNT_WORDS[c.first],
      });
    }
    this.busy = true;
    this.glow.clear();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    const s = this.stopCenter(k);
    this.sparkle(s.x, s.y);
    this.solved.push(k);
    await this.ctx.say('moonwindow8.right');
    if (this.round.finished) return void this.end();
    await this.ctx.tw.wait(0.3);
    this.showCase();
    this.drawGlow();
    this.busy = false;
    void this.ctx.instruct('moonwindow8.instruct');
  }

  private readonly solved: number[] = [];

  /** The true places from both cases light in turn, then the round ends. */
  private async end() {
    this.finished = true;
    this.marker.clear();
    for (const k of this.solved) {
      this.showView(k);
      sfx.bell(5, 0.15);
      const s = this.stops[k];
      await this.ctx.tw.to(s.scale, { x: 1.25, y: 1.25 }, { duration: 0.18 });
      await this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.22 });
    }
    await this.finishWith('moonwindow8.done');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.misses = this.round.misses;
    this.solved.length = 0;
    this.showCase();
    this.drawGlow();
  }

  protected place() {
    super.place();
    const E = this.ev;
    this.note.node.position.set(...xy(center(E.notes[0])));
    this.tick.position.set(...xy(center(E.tick)));
    this.cant.position.set(...xy(center(E.cant)));
    this.envelopes.forEach((e, i) => e.position.set(...xy(center(E.envelopes[i]))));
    this.smallWindow.position.set(...xy(center(E.small)));
  }

  protected drawGlow() {
    const g = this.glow.clear();
    if (this.finished || !this.round.glowing) return;
    const a = this.round.hintAction();
    if (!a) return;
    const E = this.ev;
    this.ring(
      g,
      a.kind === 'cant'
        ? E.cant
        : a.kind === 'open'
          ? E.envelopes[a.slot]
          : a.kind === 'place'
            ? E.stops[a.k]
            : E.tick,
    );
  }
}

/** An opened note fills its envelope's box, a little narrower so the jar keeps its shape. */
const NOTE_W_IN = (b: Box) => Math.min(b.w, 130);
