import { Circle, Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { STYLES } from '../../audio/music';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { RoundButton } from '../../ui/buttons';
import { againIcon, arrowIcon, checkIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import { WigglyIcon } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import { beadBody, beadTrio, cardArt, drawHands, drawLinks, LINK_COLOR, shapePicture, tableArt } from './art';
import { BEAD_R, beadLayout, centre, type BeadLayout, type Pt } from './layout';
import {
  LEVELS,
  allHeld,
  beadAt,
  Bench,
  canLink,
  cardShapes,
  CheckTally,
  helpFor,
  linkAt,
  linkCount,
  linkState,
  namesOf,
  nextMove,
  planFor,
  roundFor,
  shapeKey,
  tally,
  type Help,
  type Kind,
  type Link,
  type Plan,
  type Shape,
  type Step,
} from './logic';

/** How far a double hold's two hands sit either side of the line between its beads, in radians (at its bars). */
const DOUBLE_HAND = 0.29;

/** Finger travel below this is a tap on a bead (select it, or link to the selected one), not a carry. */
const PRESS_TRAVEL = 15;

class BondBeads implements Game {
  readonly plan: Plan;
  readonly steps: Step[];
  readonly tally = new CheckTally();
  index = 0;
  bench!: Bench;
  /** Level 4: the shape she built first, now faded on the card while she makes the other. */
  first: Shape | null = null;
  finished = false;
  busy = false;
  /** Tap-tap linking: the bead tapped first, waiting for a second. */
  selected: number | null = null;
  layoutNow: BeadLayout | null = null;
  /** What the glow or a pulse points at, refreshed after every change. */
  help: Help | null = null;
  /** Level 4: `bondbeads.other` waiting behind the first shape's line (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  /** Level 4: the other shape's ask replaced the instruction, so the next card says the level's instruction again. */
  private otherAsked = false;
  private askGen = 0;
  private alive = true;
  private epoch = 0;
  private clock = 0;
  private view: View;
  private relayout = false;
  private wasStuck = false;

  private readonly backdrop: Backdrop;
  private readonly board = new Container();
  private readonly linkGfx = new Graphics();
  private readonly pull = new Graphics();
  private readonly glow = new Graphics();
  linkLayer: Container | null = null;
  beadNodes: Container[] = [];
  private hands: Graphics[] = [];
  private drags: DragHandle[] = [];
  checkButton: RoundButton | null = null;
  undoButton: RoundButton | null = null;
  againButton: RoundButton | null = null;
  private press = { bead: -1, x: 0, y: 0, travel: 0 };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.steps = roundFor(this.plan.level, ctx.rng);
    this.backdrop = new Backdrop(
      {
        sky: [0xc8f0ec, 0xfff6e0],
        hills: [0xa9e0d6, 0xc5e7a8],
        horizon: 0.5,
        clouds: 2,
        sun: false,
        seed: 173,
      },
      ctx.view,
    );
    for (const n of [this.linkGfx, this.pull, this.glow]) n.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board);
  }

  /** Levels 2–4 have a card and a Check; level 1 ends by itself. */
  private get checks() {
    return this.plan.level >= 2;
  }

  private instruction(): LineId {
    switch (this.plan.level) {
      case 2:
        return 'bondbeads.instruct.copy';
      case 3:
        return 'bondbeads.instruct.rebuild';
      case 4:
        return 'bondbeads.instruct.twoways';
      case 5:
        return 'bondbeads.named.instruct.name';
      case 6:
        return 'bondbeads.named.instruct.double';
      case 7:
        return 'bondbeads.named.instruct.rearrange';
      case 8:
        return 'bondbeads8.instruct';
      default:
        return 'bondbeads.instruct.hold';
    }
  }

  start() {
    this.openStep(false);
    void this.intro();
  }

  /** The instruction; at level 5 the word "atom" once; then (levels 5 and up) the first card's names. */
  private async intro() {
    await this.ctx.instruct(this.instruction());
    if (!this.alive || this.plan.level < 5) return;
    if (this.plan.level === 5) await this.ctx.say('bondbeads.named.atoms');
    if (this.alive) void this.sayNames();
  }

  /** Levels 5 and up: the pet names the card's shapes and what each is made of. Nothing else is ever named. */
  private async sayNames() {
    if (this.plan.level < 5) return;
    const index = this.index;
    for (const name of namesOf(cardShapes(this.steps[index]))) {
      if (!this.alive || index !== this.index || this.finished) return;
      await this.ctx.say(`bondbeads.named.${name}` as LineId);
    }
  }

  destroy() {
    this.alive = false;
    for (const d of this.drags) d.destroy();
    this.drags = [];
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    // The shell can resize before start() opens the first tray.
    if (!this.bench) return;
    if (this.busy || this.finished || this.drags.some((d) => d.dragging)) {
      this.relayout = true;
      return;
    }
    this.build();
  }

  private openStep(announce = true) {
    const s = this.steps[this.index];
    this.bench = new Bench(s.kinds, s.requests, s.opening, s.doubles ?? false);
    this.first = null;
    this.tally.next();
    this.selected = null;
    this.wasStuck = false;
    this.build();
    if (announce) void this.sayNames();
  }

  /** Every node of the board, rebuilt from the model. */
  private build() {
    this.epoch++;
    this.relayout = false;
    for (const d of this.drags) d.destroy();
    this.drags = [];
    this.beadNodes = [];
    this.hands = [];
    this.linkLayer = null;
    this.checkButton = this.undoButton = this.againButton = null;
    for (const n of [this.linkGfx, this.pull, this.glow]) n.removeFromParent();
    for (const c of this.board.removeChildren()) c.destroy({ children: true });
    if (this.finished) return;
    const s = this.steps[this.index];
    const shapes = cardShapes(s);
    const l = beadLayout(this.view, s.kinds.length, shapes.length);
    this.layoutNow = l;
    if (!l) return;

    const table = tableArt(l.table.w, l.table.h);
    table.eventMode = 'none';
    table.position.copyFrom(centre(l.table));
    this.board.addChild(table);

    // Taps between the beads break the nearest link; the beads, drawn above, take their own touches.
    const layer = new Container();
    layer.hitArea = new Rectangle(l.table.x, l.table.y, l.table.w, l.table.h);
    onTap(layer, (e: FederatedPointerEvent) => this.tapLinks(this.board.toLocal(e.global)), {
      cooldown: 150,
    });
    layer.addChild(this.linkGfx, this.pull);
    this.board.addChild(layer);
    this.linkLayer = layer;

    s.kinds.forEach((kind, i) => this.buildBead(kind, i, l.beads[i], l.beadScale));
    this.board.addChild(this.glow);

    this.buildTally(l, s.kinds);
    if (shapes.length && l.card) {
      const card = new Container();
      card.eventMode = 'none';
      card.position.copyFrom(centre(l.card));
      card.addChild(cardArt(l.card.w, l.card.h), this.cardPictures(shapes, l.card.w - 40, l.card.h - 40));
      this.board.addChild(card);
    }
    if (l.check) {
      this.checkButton = new RoundButton(checkIcon(), swatch.green, l.check.w / 2, () => this.check());
      this.checkButton.position.copyFrom(centre(l.check));
      this.board.addChild(this.checkButton);
    }
    this.undoButton = new RoundButton(arrowIcon(-1), swatch.yellow, l.undo.w / 2, () => this.undo());
    this.undoButton.position.copyFrom(centre(l.undo));
    this.againButton = new RoundButton(againIcon(), swatch.blue, l.again.w / 2, () => this.restart());
    this.againButton.position.copyFrom(centre(l.again));
    this.board.addChild(this.undoButton, this.againButton);
    this.redraw();
  }

  /**
   * The card's pictures, centred: one shape, or two side by side (stacked in a tall card). At level 4 the shape she has
   * already made fades and the one still to make stays bright.
   */
  private cardPictures(shapes: Shape[], w: number, h: number): Container {
    const c = new Container();
    const pics = shapes.map((shape) => {
      const pic = shapePicture(shape, 64, 24);
      const b = pic.getLocalBounds();
      pic.position.set(-(b.x + b.width / 2), -(b.y + b.height / 2));
      const wrap = new Container();
      wrap.addChild(pic);
      if (this.first && shapeKey(shape) === shapeKey(this.first)) {
        wrap.alpha = 0.35;
        const tick = checkIcon();
        tick.scale.set(0.9);
        tick.position.set(b.width / 2 - 10, -b.height / 2 + 6);
        wrap.addChild(tick);
      }
      return { wrap, w: b.width, h: b.height };
    });
    const gap = 24;
    const stacked = pics.length > 1 && h > w * 0.9;
    const totalW = stacked
      ? Math.max(...pics.map((p) => p.w))
      : pics.reduce((a, p) => a + p.w, 0) + gap * (pics.length - 1);
    const totalH = stacked
      ? pics.reduce((a, p) => a + p.h, 0) + gap * (pics.length - 1)
      : Math.max(...pics.map((p) => p.h));
    const fit = Math.min(1.6, w / Math.max(1, totalW), h / Math.max(1, totalH));
    let along = stacked ? -totalH / 2 : -totalW / 2;
    for (const p of pics) {
      if (stacked) {
        p.wrap.position.set(0, along + p.h / 2);
        along += p.h + gap;
      } else {
        p.wrap.position.set(along + p.w / 2, 0);
        along += p.w + gap;
      }
      c.addChild(p.wrap);
    }
    c.scale.set(fit);
    return c;
  }

  private buildBead(kind: Kind, i: number, at: Pt, scale: number) {
    const node = new Container();
    const hands = new Graphics();
    hands.eventMode = 'none';
    const body = beadBody(kind, BEAD_R);
    body.eventMode = 'none';
    node.addChild(hands, body);
    node.hitArea = new Circle(0, 0, BEAD_R + 14);
    node.position.set(at.x, at.y);
    node.scale.set(scale);
    this.board.addChild(node);
    node.on('pointerdown', (e: FederatedPointerEvent) => {
      this.press = { bead: i, x: e.global.x, y: e.global.y, travel: 0 };
    });
    node.on('globalpointermove', (e: FederatedPointerEvent) => {
      if (this.press.bead === i)
        this.press.travel = Math.max(
          this.press.travel,
          Math.hypot(e.global.x - this.press.x, e.global.y - this.press.y) / Math.max(0.01, this.view.scale),
        );
    });
    const drag = draggable(node, this.ctx.tw, {
      onPick: () => sfx.tick(),
      onMove: (x, y) => this.drawPull(i, { x, y }),
      onDrop: (x, y) => this.dropBead(i, { x, y }),
    });
    this.drags.push(drag);
    this.beadNodes.push(node);
    this.hands.push(hands);
  }

  private buildTally(l: BeadLayout, kinds: Kind[]) {
    const strip = new Container();
    strip.eventMode = 'none';
    const groups = tally(kinds);
    const row = () => {
      const c = new Container();
      let x = 0;
      for (const g of groups) {
        for (let n = 0; n < g.count; n++) {
          const b = beadBody(g.kind, 14, false);
          b.position.set(x + 14, 0);
          c.addChild(b);
          x += 32;
        }
        const t = label(String(g.count), 26);
        t.position.set(x + 10, 0);
        c.addChild(t);
        x += 44;
      }
      return { c, w: x };
    };
    const now = row();
    if (this.checks) {
      const before = row();
      const arrow = arrowIcon(1);
      arrow.scale.set(0.6);
      const gap = 60;
      const total = before.w + gap + now.w;
      before.c.x = -total / 2;
      arrow.x = -total / 2 + before.w + gap / 2 - 6;
      now.c.x = -total / 2 + before.w + gap;
      strip.addChild(before.c, arrow, now.c);
    } else {
      now.c.x = -now.w / 2;
      strip.addChild(now.c);
    }
    strip.position.copyFrom(centre(l.tally));
    const fit = Math.min(1, (l.tally.w - 20) / Math.max(1, strip.width));
    strip.scale.set(fit);
    this.board.addChild(strip);
  }

  /** The beads' hands, the links and the selection, from the model. */
  private redraw() {
    const l = this.layoutNow;
    if (!l) return;
    const beads = l.beads;
    this.linkGfx.clear();
    drawLinks(this.linkGfx, beads, this.bench.links);
    this.bench.kinds.forEach((kind, i) => {
      const held: number[] = [];
      const seen = new Set<number>();
      for (const k of this.bench.links) {
        if (k[0] !== i && k[1] !== i) continue;
        const j = k[0] === i ? k[1] : k[0];
        if (seen.has(j)) continue;
        seen.add(j);
        const a = Math.atan2(beads[j].y - beads[i].y, beads[j].x - beads[i].x);
        // A double hold's two hands sit either side of the line, at its two bars.
        if (linkCount(this.bench.links, i, j) > 1) held.push(a - DOUBLE_HAND, a + DOUBLE_HAND);
        else held.push(a);
      }
      drawHands(this.hands[i], kind, BEAD_R, held);
      if (this.selected === i)
        this.hands[i].circle(0, 0, BEAD_R + 20).stroke({ width: 7, color: swatch.yellow.fill });
    });
    this.help = helpFor(this.bench);
  }

  private drawPull(i: number, at: Pt) {
    const l = this.layoutNow;
    if (!l) return;
    this.pull.clear();
    this.pull
      .moveTo(l.beads[i].x, l.beads[i].y)
      .lineTo(at.x, at.y)
      .stroke({ width: 10, color: LINK_COLOR, alpha: 0.6, cap: 'round' });
  }

  private dropBead(i: number, at: Pt): boolean {
    this.pull.clear();
    const l = this.layoutNow;
    const tapped = this.press.bead === i && this.press.travel < PRESS_TRAVEL;
    this.press.bead = -1;
    if (!l || this.busy || this.finished) return false;
    this.dropAsk();
    if (tapped) {
      this.tapBead(i);
      return false;
    }
    const j = beadAt(at, l.beads, i);
    // Dropped on the table, or on a bead with no hand free: it floats home and nothing counts.
    if (j !== null) this.tryLink(i, j);
    else this.selected = null;
    this.redraw();
    return false;
  }

  private tapBead(i: number) {
    const sel = this.selected;
    if (sel === null || sel === i) {
      this.selected = sel === i ? null : i;
      sfx.pop(sel === i ? 5 : 8);
      this.redraw();
      return;
    }
    this.selected = null;
    this.tryLink(sel, i);
    this.redraw();
  }

  private tryLink(a: number, b: number) {
    this.selected = null;
    if (!canLink(this.bench.kinds, this.bench.links, a, b, this.bench.doubles)) {
      // A pair already holding all the links it can (one, or two from level 6) just wiggles; otherwise a hand is full.
      if (linkCount(this.bench.links, a, b) < (this.bench.doubles ? 2 : 1))
        void this.ctx.say('bondbeads.full');
      void this.wiggle(this.beadNodes[b]);
      return;
    }
    this.bench.link(a, b);
    sfx.pluck(2 + this.bench.links.length);
    const l = this.layoutNow!;
    const m = { x: (l.beads[a].x + l.beads[b].x) / 2, y: (l.beads[a].y + l.beads[b].y) / 2 };
    this.ctx.particles.burst(m.x, m.y, { colors: [swatch.yellow.fill, 0xffffff], count: 6 });
    this.changed();
  }

  private tapLinks(p: Pt) {
    if (this.busy || this.finished || !this.layoutNow) return;
    const link = linkAt(p, this.layoutNow.beads, this.bench.links);
    if (!link) return;
    this.cut(link);
  }

  private cut(link: Link) {
    this.bench.unlink(link[0], link[1]);
    this.selected = null;
    sfx.pop(4);
    this.changed();
  }

  private undo() {
    if (this.busy || this.finished) return;
    if (this.bench.undo()) {
      this.selected = null;
      this.changed();
    }
  }

  /** Start again (on screen and on the pause sheet): the opening beads with no links; Undo can bring the build back. */
  restart() {
    if (this.busy || this.finished) return;
    this.bench.startAgain();
    this.selected = null;
    this.changed();
  }

  /** After a link, a break or an undo: redraw, then a finished tray (level 1) or a stuck one. */
  private changed() {
    this.dropAsk();
    this.redraw();
    if (this.checks) return;
    if (this.bench.done) {
      void this.stepDone();
      return;
    }
    // Every hand that is free is on a bead that cannot reach another: show a link to break, never counted.
    const stuck = this.bench.stuck;
    if (stuck && this.help) {
      // Said once as the tray gets stuck; the pulse shows the link again on every later change.
      if (!this.wasStuck) void this.ctx.say('bondbeads.stuck');
      void this.pulse(this.help);
    }
    this.wasStuck = stuck;
  }

  /** Levels 2–4's Check. */
  check() {
    if (this.busy || this.finished || !this.checks) return;
    this.dropAsk();
    const v = this.tally.check(this.bench);
    if (v === 'match') {
      void this.stepDone();
      return;
    }
    if (v === 'assist') {
      void this.assist();
      return;
    }
    const h = this.help;
    if (v === 'glow') {
      void this.ctx.say('bondbeads.hint');
      return;
    }
    void this.ctx.say(this.factLine(h));
    if (h) void this.pulse(h);
  }

  /**
   * One fact about the build: a free hand, a bead left over, or a link the card does not have. At level 7, while the
   * opening is unchanged and every hand is held, it is the link to break first.
   */
  private factLine(h: Help | null): LineId {
    if (!h) return this.first ? 'bondbeads.other' : this.instruction();
    if (this.plan.level >= 7 && h.kind === 'break' && this.bench.state === linkState(this.bench.opening))
      return 'bondbeads.named.breakfirst';
    if (h.kind === 'free') return 'bondbeads.free';
    if (h.kind === 'left') return 'bondbeads.left';
    if (h.kind === 'double') return 'bondbeads.named.double';
    return allHeld(this.bench.kinds, this.bench.links) ? 'bondbeads.notcard' : 'bondbeads.break';
  }

  /** Where a help points, on the board. */
  private helpAt(h: Help): Pt {
    const b = this.layoutNow!.beads;
    if (h.kind === 'break' || h.kind === 'double')
      return { x: (b[h.link[0]].x + b[h.link[1]].x) / 2, y: (b[h.link[0]].y + b[h.link[1]].y) / 2 };
    return b[h.bead];
  }

  private async pulse(h: Help) {
    if (!this.layoutNow) return;
    const at = this.helpAt(h);
    const ring = new Graphics()
      .circle(0, 0, h.kind === 'break' || h.kind === 'double' ? 34 : BEAD_R + 16)
      .stroke({ width: 8, color: swatch.yellow.fill });
    ring.eventMode = 'none';
    ring.position.set(at.x, at.y);
    this.board.addChild(ring);
    const epoch = this.epoch;
    await this.ctx.tw.to(ring.scale, { x: 1.3, y: 1.3 }, { duration: 0.4, ease: ease.outBack });
    if (!this.alive || epoch !== this.epoch || ring.destroyed) return;
    await this.ctx.tw.to(ring, { alpha: 0 }, { duration: 0.35 });
    if (!this.alive || epoch !== this.epoch || ring.destroyed) return;
    ring.destroy();
  }

  private async wiggle(n: Container | undefined) {
    if (!n) return;
    const x = n.x;
    for (const dx of [8, -8, 5, 0]) {
      if (!this.alive || n.destroyed) return;
      await this.ctx.tw.to(n, { x: x + dx }, { duration: 0.05 });
    }
  }

  /** The supported finish: the remaining breaks and links play by themselves, with nothing more counted. */
  private async assist() {
    this.busy = true;
    const epoch = this.epoch;
    void this.ctx.say('bondbeads.hint');
    for (let n = 0; n < 12 && !this.bench.done; n++) {
      await this.ctx.tw.wait(0.5);
      if (!this.alive || epoch !== this.epoch) return;
      const m = nextMove(this.bench);
      if (!m || 'check' in m) break;
      if ('make' in m) this.bench.link(m.make[0], m.make[1]);
      else this.bench.unlink(m.cut[0], m.cut[1]);
      sfx.pluck(3 + this.bench.links.length);
      this.redraw();
    }
    await this.ctx.tw.wait(0.4);
    if (!this.alive || epoch !== this.epoch) return;
    this.busy = false;
    void this.stepDone();
  }

  private async stepDone() {
    if (this.busy) return;
    this.busy = true;
    this.selected = null;
    const epoch = this.epoch;
    const l = this.layoutNow!;
    sfx.tada();
    for (const b of l.beads)
      this.ctx.particles.burst(b.x, b.y, {
        colors: [swatch.yellow.fill, swatch.red.fill, 0xffffff],
        count: 6,
      });
    this.ctx.pet.cheer();
    const hops = this.beadNodes.map((n) => this.hop(n));
    const s = this.steps[this.index];
    if (s.twoWays && !this.first) {
      // Level 4, the first shape: keep the beads as they are and ask for the other shape from the same beads.
      // `bondbeads.match` plays while the same beads open again for the other shape, after the beads' hop (U7 R4).
      const made = this.bench.matched();
      const said = this.ctx.say('bondbeads.match');
      await Promise.all(hops);
      if (!this.alive || epoch !== this.epoch) return;
      this.first = made ? made[0] : null;
      const other = (s.requests ?? []).filter((r) => !made || r[0] !== made[0]);
      this.bench = new Bench(
        s.kinds,
        other.length ? other : s.requests,
        this.bench.links,
        s.doubles ?? false,
      );
      // The shape she just made is the last Check: pressing Check again before changing anything is not a miss.
      this.tally.next(this.bench.state);
      this.selected = null;
      this.busy = false;
      this.build();
      // The other shape's ask waits for the line, the guide or her first touch, which drops it: she is building.
      this.unasked = true;
      const gen = ++this.askGen;
      void said.then(() => {
        if (gen === this.askGen && this.unasked && this.alive && !this.finished) this.sayWaitingAsk();
      });
      return;
    }
    // The beads finish their hop before the next tray replaces them, however short the line is (or with speech off).
    await Promise.all([this.ctx.say(this.stepLine()), ...hops]);
    if (!this.alive || epoch !== this.epoch) return;
    if (this.index + 1 >= this.steps.length) return this.finale();
    this.index++;
    this.busy = false;
    this.openStep();
    if (this.otherAsked) {
      this.otherAsked = false;
      void this.ctx.instruct(this.instruction());
    }
  }

  /** What the pet says when a tray, card, puzzle or set is finished. */
  private stepLine(): LineId {
    switch (this.plan.level) {
      case 2:
      case 5:
      case 6:
        return 'bondbeads.match';
      case 7:
      case 8:
        return 'bondbeads.named.rearranged';
      case 3:
        return 'bondbeads.rebuilt';
      case 4:
        return 'bondbeads.twoways';
      default:
        return 'bondbeads.held';
    }
  }

  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }

  /** The guide was tapped while the other shape's ask waits behind the first shape's line: say it. */
  sayWaitingAsk() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    // The second shape's ask is the line the guide repeats and the caption keeps until the next card.
    this.otherAsked = true;
    void this.ctx.instruct('bondbeads.other');
    return true;
  }

  private async hop(n: Container) {
    const y = n.y;
    await this.ctx.tw.to(n, { y: y - 24 }, { duration: 0.18, ease: ease.outBack });
    if (this.alive && !n.destroyed) await this.ctx.tw.to(n, { y }, { duration: 0.22 });
  }

  private async finale() {
    sfx.tada();
    await this.ctx.say('bondbeads.done');
    if (!this.alive) return;
    this.finished = true;
    this.ctx.finish({ misses: this.tally.misses, hints: this.tally.hints });
  }

  update(dt: number) {
    this.clock += dt;
    if (this.relayout && !this.busy && !this.finished && !this.drags.some((d) => d.dragging)) this.build();
    this.glow.clear();
    if (!this.tally.glowing || !this.help || !this.layoutNow || this.busy) return;
    const at = this.helpAt(this.help);
    const r =
      (this.help.kind === 'break' || this.help.kind === 'double' ? 34 : BEAD_R + 16) *
      (1 + 0.06 * Math.sin(this.clock * 5));
    this.glow.circle(at.x, at.y, r).stroke({ width: 8, color: swatch.yellow.fill });
  }

  /** The pause sheet's Show a hint: at levels 2–4 the glow (one hint per card); at level 1 a free pulse, never counted. */
  askForHint() {
    if (this.busy || this.finished || !this.help) return;
    this.dropAsk();
    if (this.checks) {
      this.tally.ask();
      void this.ctx.say('bondbeads.hint');
      return;
    }
    void this.ctx.say(
      this.factLine(this.help) === 'bondbeads.notcard' ? 'bondbeads.stuck' : this.factLine(this.help),
    );
    void this.pulse(this.help);
  }

  hintLabel = 'Show a hint';

  /** The ghost finger: carry a bead to the one the next link needs, tap a link that has to go, then (levels 2–4) Check. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    // Level 4: the ghost finger waits for the other shape's ask, so a demonstration hears it.
    if (this.finished || this.busy || this.unasked || this.drags.some((d) => d.dragging) || !this.layoutNow)
      return null;
    const m = nextMove(this.bench);
    if (!m) return null;
    if ('check' in m) return this.checkButton ? { tap: { on: this.checkButton } } : null;
    if ('cut' in m) {
      const b = this.layoutNow.beads;
      const at = { x: (b[m.cut[0]].x + b[m.cut[1]].x) / 2, y: (b[m.cut[0]].y + b[m.cut[1]].y) / 2 };
      return this.linkLayer ? { tap: { on: this.linkLayer, x: at.x, y: at.y } } : null;
    }
    const [a, b] = m.make;
    return { drag: { on: this.beadNodes[a] }, to: { on: this.beadNodes[b] } };
  }
}

class BeadIcon extends WigglyIcon {
  constructor() {
    const trio = beadTrio(30);
    trio.position.set(0, -70);
    const c = new Container();
    c.addChild(trio);
    super(c);
  }
}

/** A seeded little shape of linked beads. */
function sticker(seed: number): Container {
  const rng = new Rng(seed);
  const kinds = rng.pick<Kind[]>([
    ['H', 'O', 'H'],
    ['O', 'O', 'O'],
    ['H', 'C', 'H'],
    ['O', 'C', 'O'],
  ]);
  const c = beadTrio(34, kinds, rng.range(0.2, 0.5));
  return c;
}

export const bondBeads: GameModule = {
  id: 'bond-beads',
  name: 'Bond Beads',
  titleLine: 'game.bond-beads',
  region: 'tinker-lab',
  challenge: 'space',
  skills: ['composition', 'conservation', 'rearrangement', 'spatial'],
  bands: ['school', 'grownup'],
  levels: (band) => rangeFor(LEVELS, band),
  describeLevel: (level) => planFor(level).name,
  music: STYLES.stickers,
  coplayHint:
    "What's the same? Look at a shape together, break it, build another and say what stayed the same.",
  offScreen:
    'Take a set of snap-together blocks, build something, take it apart and build something different. Count the blocks each time.',
  hubIcon: () => new BeadIcon(),
  touchDemo: true,
  upright: true,
  sticker,
  create: (ctx) => new BondBeads(ctx),
};
