import { Circle, Container, Rectangle, Text } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  BellowsArt,
  burrArt,
  cardArt,
  emptyHelperArt,
  glassArt,
  plumeArt,
  ringArt,
  sceneArt,
  smallHillArt,
  tableArt,
  trayArt,
} from './art';
import {
  arrives,
  CARD,
  changed,
  GLASS,
  isFair,
  roundFor,
  type Box,
  type MeadowCarrier,
  type Pt,
  type Round,
  type Test,
  type TestLayout,
  TestState,
  testLayout,
  type TestTarget,
  type Thing,
  type MeadowUnit,
} from './logic';

/**
 * Seed Travelers level 4, *Change one thing* (docs/definitions/seed-travelers-change-one-thing.md): a known trip on the top
 * table, three test cards for the bottom one; both trips run side by side and she taps the looking glass when only the
 * helper changed.
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
/** Art on a table is drawn at this scale of levels 1–3's. */
const ART = 0.6;
const CRITTER_S = 0.62 * ART;
/** The critter's back (where a seed rides) and body centre, in its own units (index.ts `BACK`, `BODY_Y`). */
const BACK = { x: -20, y: -205 };
const BODY_Y = -125;
const GROUND = 150;
const FEET = 172;
const RUN = 2.6;

const ASK: Record<MeadowCarrier, LineId> = { breeze: 'seedtest.ask.breeze', fur: 'seedtest.ask.fur' };
const YES: Record<MeadowCarrier, LineId> = { breeze: 'seedtest.yes.breeze', fur: 'seedtest.yes.fur' };
const CHANGED: Record<string, LineId> = {
  helper: 'seedtest.changed.helper',
  seed: 'seedtest.changed.seed',
  'seed,helper': 'seedtest.changed.both',
};
const NOT: Record<string, LineId> = { seed: 'seedtest.not.seed', 'seed,helper': 'seedtest.not.both' };

/** Where things sit on a table `w` wide, in its own units. */
function tableSpots(w: number, kind: MeadowCarrier) {
  const patch = { x: 165, y: 112 };
  const tray = { x: w - 90, y: 165 };
  const inTray = { x: tray.x, y: 140 };
  const critterX = Math.round((patch.x + 40 + tray.x - 70) / 2);
  const helper = kind === 'breeze' ? { x: 62, y: 80 } : { x: critterX, y: FEET + BODY_Y * CRITTER_S };
  return { patch, tray, inTray, critterX, helper };
}

type Spots = ReturnType<typeof tableSpots>;

/** Where a table's seed is, and its critter's feet, at `t` (0 to 1) of a trip; `t` null means at rest. */
function tripAt(
  s: Spots,
  test: Test,
  t: number | null,
  home: 'patch' | 'tray',
): { seed: Pt; critterX: number } {
  const P = s.patch;
  const T = s.inTray;
  const C = s.critterX;
  const back = (x: number): Pt => ({ x: x + BACK.x * CRITTER_S, y: FEET + BACK.y * CRITTER_S });
  if (t === null) return { seed: home === 'tray' ? T : P, critterX: C };
  if (test.helper === 'none')
    return { seed: { x: P.x, y: P.y - Math.abs(Math.sin(t * Math.PI * 3)) * 4 }, critterX: C };
  if (test.helper === 'breeze') {
    if (!arrives(test))
      return {
        seed: { x: P.x + Math.sin(t * Math.PI * 4) * 9 * (1 - t), y: P.y - Math.sin(t * Math.PI) * 10 },
        critterX: C,
      };
    const k = ease.inOutSine(Math.min(1, t / 0.85));
    return { seed: { x: lerp(P.x, T.x, k), y: lerp(P.y, T.y, k) - Math.sin(k * Math.PI) * 70 }, critterX: C };
  }
  const hop = (k: number): Pt => {
    const b = back(C);
    return { x: lerp(P.x, b.x, k), y: lerp(P.y, b.y, k) - Math.sin(k * Math.PI) * 40 };
  };
  if (t < 0.2) return { seed: hop(t / 0.2), critterX: C };
  if (arrives(test)) {
    const end = s.tray.x - 50;
    if (t < 0.65) {
      const x = lerp(C, end, (t - 0.2) / 0.45);
      return { seed: back(x), critterX: x };
    }
    if (t < 0.75) {
      const b = back(end);
      const k = (t - 0.65) / 0.1;
      return { seed: { x: lerp(b.x, T.x, k), y: lerp(b.y, T.y, k) }, critterX: end };
    }
    return { seed: T, critterX: lerp(end, C, (t - 0.75) / 0.25) };
  }
  const end = C + 50;
  if (t < 0.4) {
    const x = lerp(C, end, (t - 0.2) / 0.2);
    return { seed: back(x), critterX: x };
  }
  if (t < 0.6) {
    const b = back(end);
    const k = (t - 0.4) / 0.2;
    return {
      seed: { x: lerp(b.x, P.x, k), y: lerp(b.y, P.y, k) - Math.sin(k * Math.PI) * 30 },
      critterX: end,
    };
  }
  return { seed: P, critterX: lerp(end, C, (t - 0.6) / 0.4) };
}

/** One test table and what is on it. */
class Table {
  readonly root = new Container();
  readonly seed: Container;
  readonly spots: Spots;
  bellows: BellowsArt | null = null;
  critter: Critter | null = null;
  readonly seedRing = ringArt(42 * 1.1, 0xffd0e0, 0.55);
  readonly helperRing = ringArt(62, 0xffd0e0, 0.55);

  constructor(
    readonly box: Box,
    readonly kind: MeadowCarrier,
    readonly test: Test,
    critter: keyof typeof CRITTERS,
    onSeed: () => void,
    onEmpty: () => void,
  ) {
    const r = this.root;
    r.position.set(box.x, box.y);
    const s = (this.spots = tableSpots(box.w, kind));
    r.addChild(tableArt(box.w, box.h, GROUND));
    const hill = smallHillArt();
    hill.position.set(s.patch.x, GROUND + 6);
    r.addChild(hill);
    const tray = trayArt();
    tray.scale.set(ART);
    tray.position.set(s.tray.x, s.tray.y);
    r.addChild(tray);
    for (const ring of [this.seedRing, this.helperRing]) {
      ring.eventMode = 'none';
      ring.visible = false;
    }
    r.addChild(this.helperRing);
    if (test.helper === 'none') {
      const e = emptyHelperArt(kind);
      if (kind === 'breeze') {
        e.scale.set(ART);
        e.position.set(s.helper.x, s.helper.y);
        e.hitArea = new Rectangle(-80, -60, 160, 120);
      } else {
        e.scale.set(CRITTER_S);
        e.position.set(s.critterX, FEET);
        e.hitArea = new Circle(0, BODY_Y, 170);
      }
      onTap(e, onEmpty, { cooldown: 300 });
      r.addChild(e);
    } else if (test.helper === 'breeze') {
      const b = (this.bellows = new BellowsArt());
      b.scale.set(ART);
      b.position.set(s.helper.x, s.helper.y);
      b.eventMode = 'none';
      r.addChild(b);
    } else {
      const c = (this.critter = new Critter(CRITTERS[critter]));
      c.scale.set(CRITTER_S);
      c.position.set(s.critterX, FEET);
      c.eventMode = 'none';
      r.addChild(c);
    }
    r.addChild(this.seedRing);
    const seed = (this.seed = new Container());
    seed.addChild(test.unit === 'plume' ? plumeArt() : burrArt());
    seed.scale.set(ART);
    seed.hitArea = new Rectangle(-60, -60, 120, 120);
    onTap(seed, onSeed, { cooldown: 300 });
    r.addChild(seed);
  }

  /** Lay out this frame: the trip at `t`, or at rest with the seed `home`. */
  place(t: number | null, home: 'patch' | 'tray') {
    const p = tripAt(this.spots, this.test, t, home);
    this.seed.position.set(p.seed.x, p.seed.y);
    if (this.critter) this.critter.x = p.critterX;
    this.seedRing.position.set(this.spots.patch.x, this.spots.patch.y);
    this.helperRing.position.set(this.spots.helper.x, this.spots.helper.y);
  }

  puff() {
    const b = this.bellows;
    if (!b) return null;
    b.puffs.alpha = 1;
    b.puffs.x = 0;
    return b.puffs;
  }
}

export class ChangeOneThing implements Game {
  readonly round: Round;
  readonly state: TestState;
  layout: TestLayout | null = null;
  busy = false;
  finished = false;
  readonly anim = { t: 0 };
  /** The comparison running (anim.t applies), or null at rest. */
  private running = false;
  /** A comparison has run, so the known seed rests in the top tray. */
  private ranOnce = false;
  top: Table | null = null;
  bottom: Table | null = null;
  cards: Container[] = [];
  glass: Container | null = null;
  private showRings = false;
  private alive = true;
  private view: View;
  private epoch = 0;
  private clock = 0;
  private readonly world = new Container();
  private readonly glow = ringArt(100, 0xffe066, 0.5);

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = roundFor(ctx.rng, ctx.level);
    this.state = new TestState(this.round.question ?? 'breeze', this.round.cards);
    this.glow.eventMode = 'none';
    ctx.stage.addChild(this.world);
  }

  get level() {
    return 4;
  }

  start() {
    this.build();
    void this.ctx.instruct(ASK[this.state.question]);
  }

  destroy() {
    this.alive = false;
    this.untrack();
  }

  resize(v: View) {
    this.view = v;
    this.build();
  }

  private untrack() {
    for (const t of [this.top, this.bottom]) if (t?.critter) this.ctx.untrack(t.critter);
  }

  // ----- building -----

  private build() {
    this.untrack();
    for (const c of this.world.removeChildren()) {
      if (c === this.glow) continue;
      this.ctx.tw.kill(c);
      this.ctx.tw.kill(c.scale);
      c.destroy({ children: true });
    }
    const v = this.view;
    const l = (this.layout = testLayout(v));
    this.world.addChild(sceneArt(v.w, v.h, Math.round(v.h * 0.82)));
    this.top = this.makeTable(l.top, this.state.known);
    const q = this.makeQuestionMark(this.top);
    this.top.root.addChild(q);
    this.bottom = this.state.bottom ? this.makeTable(l.bottom, this.state.bottom) : this.emptyTable(l.bottom);

    this.cards = this.state.cards.map((test, i) => {
      const c = new Container();
      c.addChild(cardArt(CARD));
      const seed = test.unit === 'plume' ? plumeArt() : burrArt();
      seed.scale.set(0.62);
      seed.position.set(-40, 8);
      c.addChild(seed);
      const helper = this.cardHelper(test);
      c.addChild(helper);
      c.position.set(l.cards[i].x, l.cards[i].y);
      c.hitArea = new Rectangle(-CARD / 2, -CARD / 2, CARD, CARD);
      onTap(c, () => this.tapCard(i), { cooldown: 300 });
      this.world.addChild(c);
      return c;
    });

    const g = (this.glass = glassArt());
    g.position.set(l.glass.x, l.glass.y);
    g.hitArea = new Rectangle(-GLASS / 2, -GLASS / 2, GLASS, GLASS);
    onTap(g, () => this.tapGlass(), { cooldown: 300 });
    this.world.addChild(g);
    this.world.addChild(this.glow);
    this.update(0);
  }

  private makeTable(box: Box, test: Test): Table {
    const t = new Table(
      box,
      this.state.question,
      test,
      this.round.critter,
      () => this.nameSeed(test.unit),
      () => {
        if (!this.busy && !this.finished) void this.ctx.say('seedtest.none');
      },
    );
    if (t.critter) this.ctx.track(t.critter);
    this.world.addChild(t.root);
    return t;
  }

  /** The bottom table before a card is in it: the strip alone. */
  private emptyTable(box: Box): null {
    const c = new Container();
    c.position.set(box.x, box.y);
    const art = tableArt(box.w, box.h, GROUND);
    art.alpha = 0.55;
    c.addChild(art);
    this.world.addChild(c);
    return null;
  }

  private makeQuestionMark(t: Table): Container {
    const c = new Container();
    c.eventMode = 'none';
    c.addChild(ringArt(64, 0xfff1a8, 0.35));
    const q = new Text({
      text: '?',
      style: {
        fontFamily: 'Nunito, sans-serif',
        fontSize: 64,
        fontWeight: '900',
        fill: 0xffffff,
        stroke: { color: 0x2b2b3a, width: 8 },
      },
    });
    q.anchor.set(0.5);
    q.position.set(44, -56);
    c.addChild(q);
    c.position.set(t.spots.helper.x, t.spots.helper.y);
    return c;
  }

  private cardHelper(test: Test): Container {
    const kind = this.state.question;
    if (test.helper === 'none') {
      const e = emptyHelperArt(kind);
      if (kind === 'breeze') {
        e.scale.set(0.5);
        e.position.set(42, 4);
      } else {
        e.scale.set(0.27);
        e.position.set(36, 60);
      }
      return e;
    }
    if (test.helper === 'breeze') {
      const b = new BellowsArt();
      b.scale.set(0.5);
      b.position.set(42, 4);
      return b;
    }
    const c = new Critter(CRITTERS[this.round.critter]);
    c.alive = false;
    c.scale.set(0.27);
    c.position.set(36, 60);
    return c;
  }

  // ----- each frame -----

  update(dt: number) {
    const l = this.layout;
    if (!l) return;
    this.clock += dt;
    const t = this.running ? this.anim.t : null;
    this.top?.place(t, this.ranOnce ? 'tray' : 'patch');
    this.bottom?.place(t, 'patch');
    const s = this.state;
    if (this.bottom) {
      const ch = this.showRings && s.landed && s.bottom ? changed(s.known, s.bottom) : [];
      const pulse = 0.6 + 0.3 * Math.sin(this.clock * 4);
      this.bottom.seedRing.visible = ch.includes('seed');
      this.bottom.helperRing.visible = ch.includes('helper');
      this.bottom.seedRing.alpha = this.bottom.helperRing.alpha = pulse;
    }
    this.cards.forEach((c, i) => {
      const inTable = s.bottom === s.cards[i];
      c.alpha = inTable ? 0.6 : 1;
    });
    if (this.glass) {
      this.glass.visible = s.canClaim && !this.busy;
      this.glass.y = l.glass.y + Math.sin(this.clock * 3) * 6;
    }
    const target = s.glow && !this.busy ? s.hintAction() : null;
    const at = target && this.targetObject(target);
    this.glow.visible = !!at;
    if (at) {
      this.glow.position.set(at.x, at.y);
      this.glow.alpha = 0.55 + 0.35 * Math.sin(this.clock * 5);
    }
  }

  private targetObject(t: TestTarget): Container | null {
    return 'glass' in t ? this.glass : (this.cards[t.card] ?? null);
  }

  // ----- taps -----

  private nameSeed(u: MeadowUnit) {
    if (this.busy || this.finished) return;
    void this.ctx.say(u === 'plume' ? 'seeds.name.plume' : 'seeds.name.burr');
  }

  private tapCard(i: number) {
    if (this.busy || this.finished) return;
    const c = this.cards[i];
    if (c) this.bump(c);
    const test = this.state.pick(i);
    if (!test) return;
    sfx.pop(7);
    void this.compare();
  }

  private async compare() {
    this.busy = true;
    this.showRings = false;
    this.running = true;
    this.anim.t = 0;
    const e = this.epoch;
    const ok = () => this.alive && e === this.epoch;
    // The test card slides into the bottom table.
    this.build();
    for (const t of [this.top, this.bottom]) {
      const p = t?.puff();
      if (p) void this.ctx.tw.to(p, { alpha: 0, x: 40 }, { duration: 0.7 });
    }
    if (this.state.question === 'breeze') sfx.whoosh();
    await this.ctx.tw.to(this.anim, { t: 1 }, { duration: RUN });
    if (!ok()) return;
    this.running = false;
    this.ranOnce = true;
    const res = this.state.land();
    this.busy = false;
    if (!res) return;
    void this.rise();
    sfx.squish();
    this.showRings = true;
    this.update(0);
    void this.ctx.say(CHANGED[res.changed.join(',')]);
  }

  private tapGlass() {
    if (this.busy || this.finished || !this.state.canClaim) return;
    if (this.glass) this.bump(this.glass);
    const c = this.state.claim();
    if (c.kind === 'yes') void this.finale();
    else if (c.kind === 'not') void this.notYet(c.changed);
  }

  private async notYet(ch: Thing[]) {
    sfx.boing();
    this.showRings = true;
    const e = this.epoch;
    await this.ctx.say(NOT[ch.join(',')]);
    if (!this.alive || e !== this.epoch || this.finished || this.busy) return;
    void this.ctx.say('seedtest.try');
  }

  private async rise() {
    const e = this.epoch;
    for (const step of [5, 7, 9]) {
      if (!this.alive || e !== this.epoch) return;
      sfx.bell(step);
      await this.ctx.tw.wait(0.14);
    }
  }

  private bump(s: Container) {
    void this.ctx.tw.to(s.scale, { x: 1.1, y: 1.1 }, { duration: 0.1 }).then(() => {
      if (!s.destroyed) void this.ctx.tw.to(s.scale, { x: 1, y: 1 }, { duration: 0.2 });
    });
  }

  // ----- help, restart, finish -----

  hintLabel = 'Show a hint';

  askForHint() {
    if (this.busy || this.finished) return;
    const s = this.state;
    const target = s.askHint();
    if (!target) return;
    void this.hintLines(target);
  }

  private async hintLines(target: TestTarget) {
    const s = this.state;
    const e = this.epoch;
    if ('glass' in target) {
      void this.ctx.say('seedtest.glass');
      return;
    }
    if (s.bottom && s.landed && !isFair(s.question, s.bottom)) {
      this.showRings = true;
      const ch = changed(s.known, s.bottom);
      await this.ctx.say('seedtest.look');
      if (!this.alive || e !== this.epoch) return;
      await this.ctx.say(ch.length === 2 ? 'seedtest.changed.both' : 'seedtest.not.seed');
      if (!this.alive || e !== this.epoch) return;
    }
    void this.ctx.say('seedtest.hint');
  }

  /** Start again: the bottom table empty and the known seed back on its hill; misses and hints already counted stay. */
  restart() {
    if (this.finished) return;
    this.epoch++;
    this.ctx.tw.kill(this.anim);
    this.anim.t = 0;
    this.running = false;
    this.ranOnce = false;
    this.busy = false;
    this.showRings = false;
    this.state.restart();
    this.build();
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    void this.rise();
    await this.ctx.say(YES[this.state.question]);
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

  /** The demonstration first runs the card that changes both things, then follows the hint: the fair card, the glass. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.layout) return null;
    const s = this.state;
    const both = s.cards.findIndex((c) => changed(s.known, c).length === 2);
    if (!s.ran.some((r) => r === s.cards[both])) {
      const on = this.cards[both];
      return on ? { tap: { on }, pause: 0.8 } : null;
    }
    const t = s.hintAction();
    const on = t && this.targetObject(t);
    return on ? { tap: { on }, pause: 0.8 } : null;
  }
}
