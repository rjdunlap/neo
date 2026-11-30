import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { onTap } from '../../engine/input';
import { finish as finishArt, RoundButton, spring, squash } from '../../ui/buttons';
import { againIcon } from '../../ui/icons';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  arrowShape,
  dryPatchArt,
  dryWeekPicture,
  iconArt,
  mowWeekPicture,
  organismArt,
  patchArt,
  STATION_TINT,
  webPicture,
} from './art';
import type { Organism, Pt } from './logic';
import {
  applyPlanHint,
  bringsOf,
  BUTTON,
  checkPlan,
  hintAction,
  makePlanRound,
  newPlanState,
  PATCH_IDS,
  place,
  planDemoNext,
  planDropTarget,
  planLayout,
  PLAN_UNDO_R,
  REQUEST,
  SPACE,
  startAgain,
  TRAY,
  trayOf,
  tryWeek,
  undoPlace,
  type PatchId,
  type PlanLayout,
  type PlanState,
  type Week,
  type WeekTry,
} from './plans';

const PATCH_NAME: Record<PatchId, string> = {
  'clover-lawn': 'clover lawn',
  'dandelion-bank': 'dandelion bank',
  'long-grass': 'long grass',
  'log-pile': 'log pile',
  'stepping-stones': 'stepping stones',
  'bird-bath': 'bird bath',
};
const FOOD_NAME: Partial<Record<Organism, string>> = {
  clover: 'clover',
  dandelion: 'dandelions',
  caterpillar: 'a caterpillar',
  snail: 'a snail',
};
const WEEK_NAME: Record<Week, string> = { dry: 'dry week', mowing: 'mowing week' };
/** A card's art is drawn at tray size and shown a little bigger on a space. */
const ON_SPACE = SPACE.w / TRAY.w;
const VISITOR_R = 62;

interface CardNode {
  id: PatchId;
  node: Container;
  handle: DragHandle;
}

/** Food Web Workshop level 6, Meadow Plans: the swap board and its two trial weeks (docs/definitions/meadow-plans.md). */
export class MeadowPlans implements Game {
  readonly s: PlanState;
  readonly hintLabel = 'Show a hint';
  readonly cards: CardNode[] = [];
  readonly tryDry = new Container();
  readonly tryMowing = new Container();
  readonly showButton = new Container();
  readonly undoButton: RoundButton;
  readonly visitors: { organism: Organism; node: Container }[] = [];
  /** Weeks tried this round, for the ghost finger (which tries the failing week before it swaps). */
  readonly tried = new Set<Week>();
  busy = true;
  finished = false;

  private readonly backdrop: Backdrop;
  readonly slots = new Graphics();
  private readonly dryMark: Container;
  private readonly arrows = new Graphics();
  private readonly glow = new Graphics();
  private readonly cardLayer = new Container();
  private readonly ghostLayer = new Container();
  private view: View;
  L: PlanLayout;
  private clock = 0;
  /** The week on show, while a Try plays. */
  private trial: WeekTry | null = null;
  private trialRun = 0;
  /** Weeks playing now (a Try, a failed plan's week or the finish). */
  private playing = 0;
  private showPulse = 0;
  private glowHint = false;
  private dead = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.L = planLayout(ctx.view);
    this.s = newPlanState(makePlanRound(ctx.rng));
    this.backdrop = new Backdrop(
      {
        sky: [0xbfe9ff, 0xf3fbff],
        hills: [0xc7ebab, 0x9bd581],
        horizon: 0.3,
        clouds: 2,
        sun: true,
        seed: 211,
      },
      ctx.view,
    );
    for (const g of [this.slots, this.arrows, this.glow]) g.eventMode = 'none';
    this.ghostLayer.eventMode = 'none';
    this.dryMark = dryPatchArt(SPACE.w, SPACE.h);
    this.dryMark.eventMode = 'none';

    const button = (c: Container, sw: typeof swatch.green, picture: Container, fn: () => void) => {
      c.addChild(finishArt({ w: BUTTON.w, h: BUTTON.h, corner: 30 }, sw), picture);
      c.hitArea = new Rectangle(-BUTTON.w / 2, -BUTTON.h / 2, BUTTON.w, BUTTON.h);
      onTap(c, fn, { cooldown: 400 });
    };
    button(this.tryDry, swatch.yellow, dryWeekPicture(), () => void this.tryButton('dry'));
    button(this.tryMowing, swatch.teal, mowWeekPicture(), () => void this.tryButton('mowing'));
    button(this.showButton, swatch.green, webPicture(), () => void this.showPlan());
    this.undoButton = new RoundButton(againIcon(), swatch.white, PLAN_UNDO_R, () => this.undo());

    for (const organism of ['bird', 'bunny'] as const) {
      const node = new Container();
      node.addChild(
        new Graphics()
          .circle(0, 0, VISITOR_R)
          .fill(STATION_TINT[organism])
          .stroke({ width: 5, color: 0xffffff }),
      );
      const art = organismArt(organism);
      art.scale.set(0.62);
      art.y = -18;
      node.addChild(art);
      node.eventMode = 'none';
      this.visitors.push({ organism, node });
    }

    for (const id of PATCH_IDS) {
      const node = patchArt(id, bringsOf(id), TRAY.w, TRAY.h);
      node.hitArea = new Rectangle(-TRAY.w / 2, -TRAY.h / 2, TRAY.w, TRAY.h);
      this.cardLayer.addChild(node);
      const handle = draggable(node, ctx.tw, {
        lift: 20,
        onPick: () => {
          sfx.pop(5);
          this.cardLayer.addChild(node);
        },
        onDrop: (x, y) => this.drop(id, x, y),
      });
      this.cards.push({ id, node, handle });
    }

    ctx.stage.addChild(
      this.backdrop,
      this.slots,
      this.dryMark,
      ...this.visitors.map((v) => v.node),
      this.glow,
      this.cardLayer,
      this.arrows,
      this.ghostLayer,
      this.tryDry,
      this.tryMowing,
      this.showButton,
      this.undoButton,
    );
  }

  start() {
    this.resize(this.view);
    this.busy = false;
    void this.ctx.instruct('web.ask.plans', { eater: REQUEST.eater });
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.L = planLayout(v);
    const L = this.L;
    const g = this.slots.clear();
    for (const p of L.spaces)
      g.roundRect(p.x - SPACE.w / 2, p.y - SPACE.h / 2, SPACE.w, SPACE.h, 24).fill({
        color: 0xffffff,
        alpha: 0.45,
      });
    // The tray: one wooden shelf behind the two cards waiting off the meadow.
    const xs = L.tray.map((p) => p.x),
      ys = L.tray.map((p) => p.y);
    const x0 = Math.min(...xs) - TRAY.w / 2 - 18,
      y0 = Math.min(...ys) - TRAY.h / 2 - 18;
    g.roundRect(x0, y0, Math.max(...xs) - x0 + TRAY.w / 2 + 18, Math.max(...ys) - y0 + TRAY.h / 2 + 18, 26)
      .fill(swatch.brown.light)
      .stroke({ width: 5, color: swatch.brown.line });
    const dry = L.spaces[this.s.round.drySpace];
    this.dryMark.position.set(dry.x, dry.y);
    this.visitors.forEach((vis, i) => vis.node.position.set(L.visitors[i].x, L.visitors[i].y));
    this.tryDry.position.set(L.tryDry.x, L.tryDry.y);
    this.tryMowing.position.set(L.tryMowing.x, L.tryMowing.y);
    this.showButton.position.set(L.show.x, L.show.y);
    this.undoButton.position.set(L.undo.x, L.undo.y);
    this.settle(false);
  }

  update(dt: number) {
    this.clock += dt;
    if (this.showPulse > 0) this.showPulse -= dt;
    this.undoButton.alpha = this.s.undo.length && !this.finished ? 1 : 0.4;
    this.drawTrial();
    this.drawGlow();
  }

  destroy() {
    this.dead = true;
    for (const c of this.cards) c.handle.destroy();
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: try the failing week, make the hint's swaps as drags, then Show our plan. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.playing || this.cards.some((c) => c.handle.dragging)) return null;
    const next = planDemoNext(this.s, this.tried);
    if (!next) return null;
    if (next === 'show') return { tap: { on: this.showButton }, pause: 1 };
    if ('try' in next) return { tap: { on: next.try === 'dry' ? this.tryDry : this.tryMowing }, pause: 0.5 };
    const card = this.cards.find((c) => c.id === next.drag)!;
    const p = this.L.spaces[next.to];
    return { drag: { on: card.node }, to: { on: this.slots, x: p.x, y: p.y } };
  }

  restart() {
    if (this.busy || this.finished) return;
    startAgain(this.s);
    this.endTrial();
    this.glowHint = this.s.misses >= 2;
    sfx.whoosh();
    this.settle(true);
  }

  askForHint() {
    if (this.busy || this.finished) return;
    const h = applyPlanHint(this.s);
    if (!h) return;
    this.endTrial();
    if (h.kind === 'check') {
      this.showPulse = 3;
      void this.ctx.say('web.plan.ready', { eater: REQUEST.eater });
      return;
    }
    sfx.sparkle();
    this.settle(true);
    void this.ctx.say('web.hint');
  }

  /* -------------------------------------------------------------------------------------------- */

  /** Where a card belongs now: its space, or its place in the tray. */
  private homeOf(id: PatchId): Pt & { onSpace: boolean } {
    const space = this.s.spaces.indexOf(id);
    if (space >= 0) return { ...this.L.spaces[space], onSpace: true };
    const k = trayOf(this.s.spaces).indexOf(id);
    return { ...this.L.tray[k], onSpace: false };
  }

  /** Every card to its home (gliding, or at once on a resize). */
  private settle(glide: boolean) {
    for (const c of this.cards) {
      const home = this.homeOf(c.id);
      c.handle.home = { x: home.x, y: home.y };
      const scale = home.onSpace ? ON_SPACE : 1;
      c.node.hitArea = new Rectangle(-TRAY.w / 2, -TRAY.h / 2, TRAY.w, TRAY.h);
      if (c.handle.dragging) continue;
      this.ctx.tw.kill(c.node);
      this.ctx.tw.kill(c.node.scale);
      if (glide) {
        void this.ctx.tw.to(c.node, { x: home.x, y: home.y }, { duration: 0.35, ease: ease.outBack });
        void this.ctx.tw.to(c.node.scale, { x: scale, y: scale }, { duration: 0.25 });
      } else {
        c.node.position.set(home.x, home.y);
        c.node.scale.set(scale);
      }
    }
  }

  private drop(id: PatchId, x: number, y: number): boolean {
    const card = this.cards.find((c) => c.id === id)!;
    if (card.handle.tapped) {
      this.speakPatch(id);
      return false;
    }
    if (this.finished || this.busy) return (void sfx.tick(), false);
    const target = planDropTarget(this.L, x, y);
    if (!target) return false;
    let changed = false;
    if ('space' in target) changed = place(this.s, id, target.space);
    else {
      const from = this.s.spaces.indexOf(id);
      const there = trayOf(this.s.spaces)[target.tray];
      if (from >= 0 && there) changed = place(this.s, there, from);
    }
    if (!changed) return false;
    sfx.pop(7);
    this.endTrial();
    this.settle(true);
    void this.ctx.tw.to(card.node, { x: card.handle.home.x, y: card.handle.home.y }, { duration: 0.2 });
    return true;
  }

  private speakPatch(id: PatchId) {
    const card = this.cards.find((c) => c.id === id)!;
    (squash(card.node), spring(card.node, 90));
    sfx.pop(6);
    const food = bringsOf(id);
    if (food) void this.ctx.say('web.patch.food', { patch: PATCH_NAME[id], food: FOOD_NAME[food]! });
    else void this.ctx.say('web.patch.none', { patch: PATCH_NAME[id] });
  }

  private undo() {
    if (this.busy || this.finished) return;
    if (!undoPlace(this.s)) return void sfx.tick();
    sfx.pop(3);
    this.endTrial();
    this.settle(true);
  }

  private endTrial() {
    this.trialRun++;
    this.trial = null;
    this.ghostLayer.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const c of this.cards) {
      if (c.handle.dragging) continue;
      // A fade (or glide) still running from the last week must not land after this.
      this.ctx.tw.kill(c.node);
      c.node.alpha = 1;
      c.node.position.set(c.handle.home.x, c.handle.home.y);
    }
  }

  /** One week plays on the board: what is gone fades, the arrows draw among what is left, the eaters fed bounce. */
  private async playWeek(week: Week, speak: boolean): Promise<WeekTry> {
    this.playing++;
    try {
      return await this.playOneWeek(week, speak);
    } finally {
      this.playing = Math.max(0, this.playing - 1);
    }
  }

  private async playOneWeek(week: Week, speak: boolean): Promise<WeekTry> {
    this.endTrial();
    const run = this.trialRun;
    const t = tryWeek(this.s.spaces, this.s.round.drySpace, week);
    this.trial = t;
    this.tried.add(week);
    sfx.whoosh();
    for (const c of this.cards) {
      const space = this.s.spaces.indexOf(c.id);
      if (space < 0) continue;
      const o = bringsOf(c.id);
      const gone = space === t.goneSpace || (week === 'mowing' && o === 'clover');
      if (gone) void this.ctx.tw.to(c.node, { alpha: 0.3 }, { duration: 0.4 });
    }
    if (!t.birdFed) this.showGhosts(t);
    await this.ctx.tw.wait(0.8);
    if (this.dead || run !== this.trialRun) return t;
    for (const v of this.visitors) if (t.fed.includes(v.organism)) this.bounce(v.node);
    if (t.birdFed) sfx.munch();
    else sfx.boing();
    if (speak)
      await this.ctx.say(t.birdFed ? 'web.week.ok' : 'web.week.missing', {
        week: WEEK_NAME[week],
        eater: REQUEST.eater,
      });
    return t;
  }

  /** The bird's missing food: faint pictures beside it, each with a dashed arrow in. */
  private showGhosts(t: WeekTry) {
    const bird = this.visitors[0].node;
    const absent = [...new Set(t.missing.flatMap((m) => m.absent))].filter(
      (o) => o !== 'clover' && o !== 'dandelion',
    );
    const shown = absent.length ? absent : [...new Set(t.missing.flatMap((m) => m.absent))];
    shown.slice(0, 2).forEach((o, i) => {
      const ghost = iconArt(o, 54);
      ghost.alpha = 0.4;
      // Upright, beside the bird on the open side; sideways, to its right, clear of the tray column.
      const dx = this.view.upright ? -120 : 110;
      ghost.position.set(bird.x + dx, bird.y - 30 + i * 60);
      this.ghostLayer.addChild(ghost);
    });
  }

  private async tryButton(week: Week) {
    if (this.busy || this.finished) return;
    const b = week === 'dry' ? this.tryDry : this.tryMowing;
    (squash(b), spring(b, 90));
    await this.playWeek(week, true);
  }

  private async showPlan() {
    if (this.busy || this.finished) return;
    (squash(this.showButton), spring(this.showButton, 90));
    const result = checkPlan(this.s);
    if (!result) return;
    this.busy = true;
    if (result.ok) return void this.celebrate();
    sfx.boing();
    if (this.s.misses >= 2) this.glowHint = true;
    await this.playWeek(result.week, false);
    if (this.dead) return;
    await this.ctx.say('web.week.missing', { week: WEEK_NAME[result.week], eater: REQUEST.eater });
    if (this.dead) return;
    this.busy = false;
  }

  private async celebrate() {
    this.finished = true;
    this.glowHint = false;
    for (const c of this.cards) c.handle.enabled = false;
    for (const week of ['dry', 'mowing'] as const) {
      await this.playWeek(week, false);
      if (this.dead) return;
      sfx.bell(week === 'dry' ? 4 : 7, 0.35);
      await this.ctx.tw.wait(0.9);
      if (this.dead) return;
    }
    sfx.tada();
    this.ctx.pet.cheer();
    const bird = this.visitors[0].node;
    this.ctx.particles.burst(bird.x, bird.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.green.fill, swatch.orange.fill],
      count: 18,
      speed: [80, 240],
      gravity: 260,
      life: [0.6, 1.1],
    });
    await this.ctx.say('web.plan.done', { eater: REQUEST.eater });
    if (this.dead) return;
    await this.ctx.tw.wait(0.3);
    this.ctx.finish({ misses: this.s.misses, hints: this.s.hints });
  }

  private bounce(node: Container) {
    this.ctx.tw.kill(node.scale);
    node.scale.set(1.1, 0.9);
    void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
  }

  /** Where an organism stands this week: a visitor's circle, or the card that brings it. */
  private spotOf(o: Organism): Pt | null {
    const v = this.visitors.find((x) => x.organism === o);
    if (v) return { x: v.node.x, y: v.node.y };
    const card = this.cards.find((c) => bringsOf(c.id) === o);
    return card ? { x: card.node.x, y: card.node.y } : null;
  }

  private drawTrial() {
    const g = this.arrows.clear();
    const t = this.trial;
    if (!t) return;
    for (const arrow of t.arrows) {
      const a = this.spotOf(arrow.from),
        b = this.spotOf(arrow.to);
      if (!a || !b) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy) || 1;
      const ux = dx / len,
        uy = dy / len;
      const start = { x: a.x + ux * 50, y: a.y + uy * 50 };
      const end = { x: b.x - ux * (VISITOR_R + 6), y: b.y - uy * (VISITOR_R + 6) };
      arrowShape(g, start, end, 0xffffff, 18, 22, 0);
      arrowShape(g, start, end, swatch.orange.fill, 10, 18, 2);
      const span = Math.hypot(end.x - start.x, end.y - start.y);
      for (let d = (this.clock * 70) % 40; d < span - 30; d += 40)
        g.circle(start.x + ux * d, start.y + uy * d, 4).fill(0xffffff);
    }
    // The bird's missing food: a faint dashed arrow from each faint picture.
    const bird = this.visitors[0].node;
    for (const ghost of this.ghostLayer.children) {
      const dx = bird.x - ghost.x,
        dy = bird.y - ghost.y,
        len = Math.hypot(dx, dy) || 1;
      for (let d = 34; d < len - VISITOR_R - 10; d += 16)
        g.moveTo(ghost.x + (dx / len) * d, ghost.y + (dy / len) * d)
          .lineTo(ghost.x + (dx / len) * (d + 8), ghost.y + (dy / len) * (d + 8))
          .stroke({ width: 5, color: swatch.orange.line, alpha: 0.45, cap: 'round' });
    }
  }

  private drawGlow() {
    const g = this.glow.clear();
    const pulse = 7 + 2 * Math.sin(this.clock * 6);
    if (this.showPulse > 0)
      g.roundRect(
        this.showButton.x - BUTTON.w / 2 - 10,
        this.showButton.y - BUTTON.h / 2 - 10,
        BUTTON.w + 20,
        BUTTON.h + 20,
        34,
      ).stroke({ width: pulse, color: swatch.yellow.fill });
    if (!this.glowHint || this.finished) return;
    const h = hintAction(this.s.spaces, this.s.round.drySpace);
    if (h.kind === 'check') return;
    const card = this.cards.find((c) => c.id === h.card)!;
    const space = this.L.spaces[h.space];
    for (const [p, w, hh] of [
      [card.node, TRAY.w * card.node.scale.x, TRAY.h * card.node.scale.y],
      [space, SPACE.w, SPACE.h],
    ] as const)
      g.roundRect(p.x - w / 2 - 10, p.y - hh / 2 - 10, w + 20, hh + 20, 28).stroke({
        width: pulse,
        color: swatch.yellow.fill,
      });
  }
}
