import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { bankArt, closeUpArt, helperBadge, hillArt, ringArt, sceneArt, streamStrip, stumpArt } from './art';
import { roundFor, unitFor, type Carrier, type Pt, type Round } from './logic';
import {
  CLAIM,
  helpersOn,
  resultFor,
  resultOf,
  TEST_H,
  WHY_CASES,
  whyLayout,
  WhyState,
  type Mark,
  type Result,
  type TestCard,
  type WhyLayout,
  type WhyTarget,
} from './why';

/**
 * Seed Travelers level 7, *What would tell us?* (docs/definitions/seed-travelers-7.md): night tests on one path tell two
 * explanations apart, and three claim cards mark what still fits.
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
const TEST_TIME = 1.6;
const CRITTER_S = 0.26;
const NIGHT = 0x2b3a6b;
const PAPER = 0xfff4e3;
const PAPER_LINE = 0xc9a878;
const LAMP = 0xffd27a;
const FIT = 0x2f8f5b;
const OUT = 0xb0413e;

/** A pale question mark, `s` about its half height. */
function questionMark(g: Graphics, x: number, y: number, s: number, color: number) {
  g.arc(x, y - s * 0.45, s * 0.42, Math.PI * 1.05, Math.PI * 2.3).stroke({
    width: s * 0.2,
    color,
    cap: 'round',
  });
  g.moveTo(x + s * 0.05, y - s * 0.1)
    .lineTo(x, y + s * 0.3)
    .stroke({ width: s * 0.2, color, cap: 'round' });
  g.circle(x, y + s * 0.72, s * 0.13).fill(color);
}

/** The mystery seed: a round dark-ink shape with a pale question mark, the same for every case. */
function mysteryArt(): Graphics {
  const g = new Graphics();
  g.circle(0, 0, 34).fill(0x3a3346).stroke({ width: 5, color: ink });
  questionMark(g, 0, -4, 26, 0xf4ecd8);
  return g;
}

/** A small paper lantern with a warm glow disc (the disc is the second child, dimmed during a test). */
function lanternArt(): Container {
  const c = new Container();
  const glow = new Graphics().circle(0, 0, 46).fill({ color: LAMP, alpha: 0.45 });
  const g = new Graphics();
  g.moveTo(0, -40).lineTo(0, -24).stroke({ width: 3, color: ink });
  g.roundRect(-16, -24, 32, 40, 10).fill(0xfff0c2).stroke({ width: 4, color: 0xb0743c });
  g.moveTo(-16, -8).lineTo(16, -8).stroke({ width: 2, color: 0xb0743c, alpha: 0.6 });
  c.addChild(glow, g);
  return c;
}

/** A crossed-out circle: no helper. */
function noneArt(r: number): Graphics {
  return new Graphics()
    .circle(0, 0, r)
    .stroke({ width: 5, color: ink, alpha: 0.7 })
    .moveTo(-r * 0.7, r * 0.7)
    .lineTo(r * 0.7, -r * 0.7)
    .stroke({ width: 5, color: ink, alpha: 0.7, cap: 'round' });
}

/** Helper pictures in a row, `scale` each (an empty path shows the crossed circle). */
function helperRow(helpers: readonly Carrier[], scale: number): Container {
  const c = new Container();
  if (!helpers.length) {
    c.addChild(noneArt(26 * scale));
    return c;
  }
  helpers.forEach((h, i) => {
    const b = helperBadge(h);
    b.scale.set(scale);
    b.x = (i - (helpers.length - 1) / 2) * 64 * scale;
    c.addChild(b);
  });
  return c;
}

/** Paper of `w` × `h` centred at its origin. */
const paper = (w: number, h: number) =>
  new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 20)
    .fill(PAPER)
    .stroke({ width: 5, color: PAPER_LINE });

type Anim = { helpers: Carrier[]; t: number };

export class WhyTrips implements Game {
  readonly round: Round;
  readonly state: WhyState;
  layout: WhyLayout | null = null;
  busy = false;
  finished = false;
  tests: Partial<Record<TestCard, Container>> = {};
  claims: Partial<Record<Mark, Container>> = {};
  /** The strip shows last night plus this many recorded tests (a test joins once its run has played). */
  shown = 0;
  /** Where the mystery seed is drawn, or null while a test runs in the dark. */
  seedAt: Result | null = 'got';
  revealed = false;
  /** Fit marks under the strip: after a two-miss glow and at the finish. */
  marks = false;
  anim: Anim | null = null;
  /** The finale's lantern move toward the seed (0 at the stop, 1 beside the seed). */
  lampMove: { t: number } | null = null;

  private alive = true;
  private view: View;
  private epoch = 0;
  private clock = 0;
  private dark = false;
  private pulse: number | null = null;
  private pulseUntil = 0;
  /** The ghost finger's steps already shown: the "might" mark, and *Both* after the no-helper test. */
  private demo = { might: false, stillAfterNone: false };
  private readonly world = new Container();
  private readonly glow = ringArt(96, 0xffe066, 0.5);
  private strip = new Container();
  private stripCards: Container[] = [];
  private seed: Container | null = null;
  private lamps: Container[] = [];
  private movers: Partial<Record<Carrier, Container>> = {};
  private critter: Critter | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = roundFor(ctx.rng, ctx.level);
    const why = this.round.why ?? { case: 0, tests: ['together', 'onlyA', 'onlyB', 'none'] as TestCard[] };
    this.state = new WhyState(WHY_CASES[why.case], why.tests);
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.world);
  }

  get level() {
    return 7;
  }

  get pair() {
    return this.state.pair;
  }

  start() {
    this.build();
    void this.ctx.instruct(`seedwhy.ask.${this.pair.join('-')}` as LineId);
  }

  destroy() {
    this.alive = false;
    if (this.critter) this.ctx.untrack(this.critter);
  }

  resize(v: View) {
    this.view = v;
    this.build();
  }

  // ----- building -----

  private build() {
    if (this.critter) this.ctx.untrack(this.critter);
    for (const c of this.world.removeChildren()) {
      if (c === this.glow) continue;
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    this.tests = {};
    this.claims = {};
    this.movers = {};
    const v = this.view;
    const l = (this.layout = whyLayout(v));
    this.world.addChild(sceneArt(v.w, v.h, l.bottom));
    // Night: a dusk-blue layer over the sky and meadow, and a paper moon.
    const night = new Graphics().rect(0, 0, v.w, v.h).fill({ color: NIGHT, alpha: 0.32 });
    night.circle(v.w - 130, 120, 50).fill(0xfff6d8);
    // The crescent's cut-out in the night sky's own tint.
    night.circle(v.w - 108, 108, 44).fill(0x90afd0);
    this.world.addChild(night);
    this.world.addChild(this.dioramaArt(l));
    this.lamps = [l.hill, l.stop].map((p) => {
      const lamp = lanternArt();
      lamp.position.set(p.x + (p === l.hill ? -70 : 70), p.y - 70);
      this.world.addChild(lamp);
      return lamp;
    });

    // The helpers that go along the path in a test (hidden until then).
    for (const h of this.pair) {
      if (h === 'fur') {
        const c = new Critter(CRITTERS[this.round.critter]);
        c.scale.set(CRITTER_S);
        c.eventMode = 'none';
        c.visible = false;
        this.critter = this.ctx.track(c);
        this.movers.fur = c;
        this.world.addChild(c);
      } else {
        const b = new Container();
        b.addChild(helperBadge(h));
        b.scale.set(1.3);
        b.eventMode = 'none';
        b.visible = false;
        this.movers[h] = b;
        this.world.addChild(b);
      }
    }

    const seed = (this.seed = new Container());
    seed.addChild(this.revealed ? closeUpArt(this.state.whyCase.truth) : mysteryArt());
    if (this.revealed) seed.scale.set(0.5);
    seed.eventMode = 'none';
    this.world.addChild(seed);

    this.strip = new Container();
    this.strip.eventMode = 'none';
    this.world.addChild(this.strip);
    this.drawStrip();

    const cards: TestCard[] = [...this.state.tests];
    cards.forEach((card, i) => {
      const c = new Container();
      c.addChild(paper(l.testW, TEST_H));
      const line = new Graphics()
        .moveTo(-l.testW / 2 + 22, 30)
        .lineTo(l.testW / 2 - 22, 30)
        .stroke({ width: 5, color: 0x8a5a3c, cap: 'round' });
      c.addChild(line);
      const row = helperRow(helpersOn(this.pair, card), 0.95);
      row.y = -12;
      c.addChild(row);
      c.hitArea = new Rectangle(-l.testW / 2, -TEST_H / 2, l.testW, TEST_H);
      c.position.set(l.tests[i].x, l.tests[i].y);
      onTap(c, () => this.tapTest(card), { cooldown: 300 });
      this.world.addChild(c);
      this.tests[card] = c;
    });

    const marks: Mark[] = [...this.pair, 'both'];
    marks.forEach((m, i) => {
      const c = new Container();
      c.addChild(paper(CLAIM, CLAIM));
      if (m === 'both') {
        const row = helperRow(this.pair, 0.9);
        row.y = -22;
        c.addChild(row);
        const q = new Graphics();
        questionMark(q, 0, 38, 22, ink);
        c.addChild(q);
      } else {
        const b = helperBadge(m);
        b.scale.set(1.7);
        c.addChild(b);
      }
      c.hitArea = new Rectangle(-CLAIM / 2, -CLAIM / 2, CLAIM, CLAIM);
      c.position.set(l.claims[i].x, l.claims[i].y);
      onTap(c, () => this.tapClaim(m), { cooldown: 300 });
      this.world.addChild(c);
      this.claims[m] = c;
    });

    this.world.addChild(this.glow);
    this.update(0);
  }

  /** The hill, the case path with its two helper pictures, and the stop (none touchable). */
  private dioramaArt(l: WhyLayout): Container {
    const c = new Container();
    c.eventMode = 'none';
    c.addChild(hillArt(l.hill.x, l.hill.y + 34, 210));
    const g = new Graphics();
    c.addChild(g);
    const a = { x: l.hill.x + 70, y: l.hill.y + 20 };
    const b = { x: l.stop.x - 70, y: l.stop.y + 20 };
    if (this.pair.includes('stream')) streamStrip(g, a.x, a.y + 26, b.x, b.y + 26);
    if (this.pair.some((h) => h !== 'stream'))
      for (let x = a.x; x < b.x - 10; x += 26)
        g.moveTo(x, a.y)
          .lineTo(Math.min(b.x, x + 14), a.y)
          .stroke({ width: 7, color: 0x8a5a3c, cap: 'round' });
    g.poly([b.x + 10, b.y, b.x - 14, b.y - 14, b.x - 14, b.y + 14]).fill(0x6b4329);
    this.pair.forEach((h, i) => {
      const badge = helperBadge(h);
      badge.position.set(lerp(a.x, b.x, [0.3, 0.7][i]), a.y - 44);
      c.addChild(badge);
    });
    const stop = this.state.whyCase.path.to === 'stump' ? stumpArt() : bankArt();
    stop.position.set(l.stop.x, l.stop.y + 20);
    c.addChildAt(stop, 1);
    return c;
  }

  /** The evidence strip: last night, then each recorded test, with fit marks once they are shown. */
  private drawStrip() {
    const l = this.layout!;
    for (const c of this.strip.removeChildren()) c.destroy({ children: true });
    const cards: ('night' | TestCard)[] = ['night', ...this.state.record.slice(0, this.shown)];
    this.stripCards = cards.map((card, i) => {
      const c = new Container();
      const w = l.stripW;
      const h = l.stripH;
      c.addChild(paper(w, h));
      const helpers = card === 'night' ? [...this.pair] : helpersOn(this.pair, card);
      const row = helperRow(helpers, 0.7);
      row.y = -h * 0.2;
      c.addChild(row);
      const g = new Graphics();
      if (card === 'night') {
        g.circle(w / 2 - 22, -h / 2 + 22, 12).fill(0xf2d16b);
        g.circle(w / 2 - 16, -h / 2 + 18, 11).fill(PAPER);
      }
      // Below: the little hill and stop, and where the seed ended up.
      const y = h * 0.24;
      const hx = -w * 0.26;
      const sx = w * 0.26;
      g.moveTo(hx + 14, y)
        .lineTo(sx - 14, y)
        .stroke({ width: 3, color: 0x8a5a3c, alpha: 0.7 });
      g.ellipse(hx, y + 8, 22, 10)
        .fill(0x9fd88a)
        .stroke({ width: 3, color: 0x6fb35c });
      g.roundRect(sx - 16, y - 2, 32, 16, 5)
        .fill(0xe9c48a)
        .stroke({ width: 3, color: 0xb0743c });
      const got = card === 'night' || resultOf(this.state.whyCase, card) === 'got';
      g.circle(got ? sx : hx, y - 8, 10)
        .fill(0x3a3346)
        .stroke({ width: 3, color: ink });
      c.addChild(g);
      if (this.marks) c.addChild(this.fitMarks(card, h));
      c.position.set(l.strip[i].x, l.strip[i].y);
      this.strip.addChild(c);
      return c;
    });
  }

  /** Under a strip card, each explanation's picture with a ring (still fits) or a cross line (ruled out). */
  private fitMarks(card: 'night' | TestCard, h: number): Container {
    const c = new Container();
    this.pair.forEach((helper, i) => {
      const b = helperBadge(helper);
      b.scale.set(0.42);
      const x = (i - 0.5) * 40;
      const y = h / 2 + 4;
      b.position.set(x, y);
      c.addChild(b);
      const fits =
        card === 'night' ||
        resultFor(unitFor(helper), this.pair, card) === resultOf(this.state.whyCase, card);
      const m = new Graphics();
      if (fits) m.circle(x, y, 17).stroke({ width: 4, color: FIT });
      else
        m.moveTo(x - 15, y + 15)
          .lineTo(x + 15, y - 15)
          .stroke({ width: 5, color: OUT, cap: 'round' });
      c.addChild(m);
    });
    return c;
  }

  // ----- each frame -----

  update(dt: number) {
    const l = this.layout;
    if (!l) return;
    this.clock += dt;
    const s = this.state;
    const a = this.anim;
    const from = { x: l.hill.x + 40, y: l.hill.y + 10 };
    const to = { x: l.stop.x - 40, y: l.stop.y + 10 };
    for (const h of this.pair) {
      const m = this.movers[h];
      if (!m) continue;
      const on = !!a && a.helpers.includes(h);
      m.visible = on;
      if (!on) continue;
      const k = h === 'breeze' ? ease.inOutSine(a.t) : a.t;
      const p: Pt = { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) };
      if (h === 'breeze') m.position.set(p.x, p.y - 60 - Math.sin(k * Math.PI) * 30);
      else if (h === 'stream') m.position.set(p.x, p.y + 36 + Math.sin(a.t * 18) * 4);
      else m.position.set(p.x, p.y + 30);
    }
    if (this.seed) {
      this.seed.visible = this.seedAt !== null;
      const at =
        this.seedAt === 'stayed' ? { x: l.hill.x, y: l.hill.y - 6 } : { x: l.stop.x, y: l.stop.y - 26 };
      this.seed.position.set(at.x, at.y);
    }
    const lamp = this.lamps[1];
    if (lamp && this.lampMove && this.seed) {
      const home = { x: l.stop.x + 70, y: l.stop.y - 70 };
      const k = ease.inOutSine(this.lampMove.t);
      lamp.position.set(lerp(home.x, this.seed.x + 50, k), lerp(home.y, this.seed.y - 40, k));
    }
    for (const lamp of this.lamps)
      lamp.children[0].alpha = this.dark ? 0.12 : 0.75 + 0.2 * Math.sin(this.clock * 3);
    const testing = s.step === 'test' && !this.busy;
    for (const t of Object.values(this.tests)) if (t) t.alpha = testing ? 1 : 0.45;
    for (const c of Object.values(this.claims)) if (c) c.alpha = s.step === 'done' ? 0.5 : 1;
    this.stripCards.forEach((c, i) => {
      const card = i === 0 ? null : s.record[i - 1];
      const on =
        this.pulse !== null && card !== null && card === s.record[this.pulse] && this.clock < this.pulseUntil;
      c.scale.set(on ? 1 + 0.08 * Math.abs(Math.sin(this.clock * 8)) : 1);
    });
    const target = s.glow && !this.busy && !this.finished ? s.hintAction() : null;
    const at = target && this.targetObject(target);
    this.glow.visible = !!at;
    if (at) {
      this.glow.position.set(at.x, at.y);
      this.glow.alpha = 0.55 + 0.35 * Math.sin(this.clock * 5);
    }
  }

  private targetObject(t: WhyTarget): Container | null {
    return ('mark' in t ? this.claims[t.mark] : this.tests[t.test]) ?? null;
  }

  // ----- taps -----

  private pulseCard(card: TestCard) {
    this.pulse = this.state.record.indexOf(card);
    this.pulseUntil = this.clock + 1.6;
  }

  private bump(c: Container) {
    void this.ctx.tw.to(c.scale, { x: 1.1, y: 1.1 }, { duration: 0.1 }).then(() => {
      if (!c.destroyed) void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.2 });
    });
  }

  private aloneLine(card: TestCard): LineId {
    const helper = card === 'onlyA' ? this.pair[0] : this.pair[1];
    return `seedwhy.alone.${resultOf(this.state.whyCase, card)}.${helper}` as LineId;
  }

  private tapClaim(m: Mark) {
    if (this.busy || this.finished) return;
    const c = this.claims[m];
    if (c) this.bump(c);
    const s = this.state;
    if (s.step === 'first' && m !== 'both') this.demo.might = true;
    if (m === 'both' && s.last === 'none') this.demo.stillAfterNone = true;
    const o = s.mark(m);
    if (o.kind === 'right') {
      void this.rise();
      void this.ctx.say('seedwhy.right');
    } else if (o.kind === 'might') {
      sfx.pop(5);
      void this.ctx.say('seedwhy.might');
    } else if (o.kind === 'still') {
      sfx.pop(7);
      void this.ctx.say(
        o.last === 'together'
          ? 'seedwhy.still.together'
          : o.last === 'none'
            ? 'seedwhy.still.none'
            : 'seedwhy.still',
      );
    } else if (o.kind === 'miss') {
      sfx.boing();
      this.pulseCard(o.by);
      if (s.glow && !this.marks) {
        this.marks = true;
        this.drawStrip();
      }
      void this.ctx.say(o.mark === 'both' ? 'seedwhy.tells' : this.aloneLine(o.by));
    } else if (o.kind === 'finish') void this.finale(o.by);
  }

  private tapTest(card: TestCard) {
    if (this.busy || this.finished) return;
    const o = this.state.runTest(card);
    if (o.kind === 'first') {
      sfx.boing();
      void this.ctx.say('seedwhy.first');
      return;
    }
    if (o.kind !== 'ran') return;
    const c = this.tests[card];
    if (c) this.bump(c);
    void this.play(o.card, o.result, o.fresh);
  }

  /** A night test: the lanterns dim, the chosen helpers go along the path, then the lanterns show where the seed is. */
  private async play(card: TestCard, result: Result, fresh: boolean) {
    this.busy = true;
    const e = this.epoch;
    const ok = () => this.alive && e === this.epoch;
    this.dark = true;
    this.seedAt = null;
    const helpers = helpersOn(this.pair, card);
    const a: Anim = { helpers, t: 0 };
    this.anim = a;
    if (helpers.includes('breeze')) sfx.whoosh();
    await this.ctx.tw.to(a, { t: 1 }, { duration: helpers.length ? TEST_TIME : 1 });
    if (!ok()) return;
    this.anim = null;
    this.dark = false;
    this.seedAt = result;
    if (result === 'got') sfx.bell(7);
    else sfx.squish();
    if (fresh) {
      this.shown = this.state.record.length;
      this.drawStrip();
    }
    this.pulseCard(card);
    await this.ctx.say(result === 'got' ? 'seedwhy.got' : 'seedwhy.stayed');
    if (!ok()) return;
    this.busy = false;
    if (this.state.glow) void this.ctx.say('seeds.hint');
    else void this.ctx.say('seedwhy.what');
  }

  private async rise() {
    const e = this.epoch;
    for (const step of [5, 7, 9]) {
      if (!this.alive || e !== this.epoch) return;
      sfx.bell(step);
      await this.ctx.tw.wait(0.14);
    }
  }

  // ----- help, restart, finish -----

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    const t = this.state.askHint();
    if (!t) return;
    void this.ctx.say(
      'test' in t
        ? 'seedwhy.hint.test'
        : this.state.step === 'first'
          ? 'seedwhy.hint.both'
          : 'seedwhy.hint.mark',
    );
  }

  /** Back to last night only; misses and hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.epoch++;
    if (this.anim) this.ctx.tw.kill(this.anim);
    this.anim = null;
    this.busy = false;
    this.dark = false;
    this.state.restart();
    this.shown = 0;
    this.seedAt = 'got';
    this.marks = false;
    this.pulse = null;
    this.build();
  }

  /** The helper that fits: the deciding card pulses, the lantern comes close and the seed's coat shows. */
  private async finale(by: TestCard) {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    const e = this.epoch;
    const ok = () => this.alive && e === this.epoch;
    this.pulseCard(by);
    void this.rise();
    await this.ctx.say(this.aloneLine(by));
    if (!ok()) return;
    // The pet brings the lantern close: the stop's lamp moves to the seed, and its coat shows.
    // A plain progress object, so a resize's rebuild never kills the tween the finale waits on.
    const move = (this.lampMove = { t: 0 });
    await this.ctx.tw.to(move, { t: 1 }, { duration: 0.6 });
    if (!ok()) return;
    this.revealed = true;
    this.marks = true;
    if (this.seed) {
      for (const c of this.seed.removeChildren()) c.destroy({ children: true });
      this.seed.addChild(closeUpArt(this.state.whyCase.truth));
      this.seed.scale.set(0.5);
    }
    this.drawStrip();
    sfx.tada();
    this.ctx.pet.cheer();
    await this.ctx.say(`seedwhy.reveal.${this.state.whyCase.truth}` as LineId);
    if (!ok()) return;
    await this.ctx.say('seedwhy.done');
    await this.ctx.tw.wait(0.8);
    if (this.alive) this.ctx.finish({ misses: this.state.misses, hints: this.state.hints });
  }

  // ----- the ghost finger -----

  showMove(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const t = this.state.hintAction();
    const on = t && this.targetObject(t);
    return on ? { tap: { on } } : null;
  }

  /**
   * The demonstration: the first helper's claim (it might), *Both*, the no-helper test, *Both* again, then the hint's
   * deciding test and the helper that fits.
   */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const s = this.state;
    let t: WhyTarget | null;
    if (s.step === 'first' && !this.demo.might) t = { mark: this.pair[0] };
    else if (s.step === 'test' && !s.record.length) t = { test: 'none' };
    else if (s.step === 'test' && s.last === 'none' && !this.demo.stillAfterNone) t = { mark: 'both' };
    else t = s.hintAction();
    const on = t && this.targetObject(t);
    return on ? { tap: { on }, pause: 1.2 } : null;
  }
}
