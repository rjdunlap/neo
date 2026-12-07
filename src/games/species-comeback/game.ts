import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { turtleArt } from '../../art/animals';
import { ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import type { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import {
  NEEDS,
  REASONS,
  REASON_FITS,
  byId,
  extend,
  hatch,
  helpFor,
  judge,
  kin,
  makeRound,
  missing,
  ordered,
  relatedPairs,
  sharedRelative,
  suits,
  type Feature,
  type Pair,
  type PlanChoice,
  type ReasonId,
  type Round,
  type Turtle,
} from './logic';
import { SHELLS } from './common';
import { ChoiceCard, LIT, SITE_H, SITE_W, SiteCard, TurtleCard, featureIcon } from './art';
import { NEST_W, UPRIGHT_CARD, comebackLayout } from './layout';

const WALL = 0xf3e6cf;
const SLIDE_SLOP = 12;

/** Level 4 runs plan, reason, ready (the keeper's plan is in the nests; only Spring is left), then the site. */
type Phase = 'busy' | 'pair' | 'plan' | 'reason' | 'ready' | 'site' | 'done';
type Step = 'pair' | 'site' | 'plan' | 'reason';
const REASON_TEXT: Record<ReasonId, string> = {
  more: 'It has more pairs',
  apart: 'Its pairs are less closely related',
  every: 'It uses every turtle',
};
const RELATED = swatch.orange.line;

class SpeciesComeback implements Game {
  readonly round: Round;
  misses = 0;
  hints = 0;
  finished = false;
  phase: Phase = 'busy';
  /** Her nests so far, mother first. */
  plan: Pair[] = [];
  lifted: number | null = null;
  readonly cards = new Map<number, TurtleCard>();
  readonly nests: Container[] = [];
  readonly sites: SiteCard[] = [];
  readonly spring = new Container();
  /** Misses in the current step; the glow comes after two. */
  private stepMisses = 0;
  private readonly hinted: Record<Step, boolean> = { pair: false, site: false, plan: false, reason: false };
  private glowing: { cards: number[]; nests: number[]; sites: number[]; choice: boolean } = {
    cards: [],
    nests: [],
    sites: [],
    choice: false,
  };
  /** Level 4: the keeper's note, the two plan cards and the three reason cards, and the plan she chose. */
  readonly keeperLayer = new Container();
  note: ChoiceCard | null = null;
  readonly planCards = new Map<PlanChoice, ChoiceCard>();
  readonly reasonCards = new Map<ReasonId, ChoiceCard>();
  chosen: PlanChoice | null = null;
  private restarted = false;
  private readonly hatchRng: Rng;
  private hatchlings: Turtle[] = [];
  private readonly baseCount: number;

  private readonly wall = new Graphics();
  private readonly treeWindow = new Container();
  private readonly treeClip = new Graphics();
  private readonly scrollTrack = new Graphics();
  private readonly tree = new Container();
  private readonly nestCards = new Container();
  private maxScroll = 0;
  private press: {
    id: number;
    x: number;
    y: number;
    scroll: number;
    moved: boolean;
    card?: TurtleCard;
  } | null = null;
  private readonly lines = new Graphics();
  private readonly litLines = new Graphics();
  private readonly glow = new Graphics();
  private readonly nestLayer = new Container();
  private readonly springBg = new Graphics();
  private readonly springText = label('Spring', 30, ink);
  private readonly siteLayer = new Container();
  private readonly needs = new Container();
  private readonly needIcons = new Map<Feature, Graphics>();
  private slots = new Map<number, { x: number; y: number }>();
  private view: View;
  private card = 96;
  private clock = 0;
  /** Spring has come: the nests are empty again and their parents are back in the tree. */
  private sprung = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.round = makeRound(ctx.level, ctx.rng);
    this.hatchRng = ctx.rng.clone();
    this.baseCount = this.round.tree.turtles.length;
    for (const part of [this.wall, this.lines, this.litLines, this.glow, this.springBg, this.springText])
      part.eventMode = 'none';
    this.tree.addChild(this.lines, this.litLines, this.glow);
    this.treeWindow.addChild(this.tree, this.treeClip, this.scrollTrack);
    this.scrollTrack.eventMode = 'none';
    this.treeWindow.eventMode = 'passive';
    this.treeWindow.on('pointerdown', (e) => {
      if (e.target === this.treeWindow) this.startSlide(e);
    });
    this.treeWindow.on('globalpointermove', (e) => this.moveSlide(e));
    this.treeWindow.on('pointerup', (e) => this.endSlide(e));
    this.treeWindow.on('pointerupoutside', (e) => this.cancelSlide(e));
    ctx.listen(window, 'pointerup', (e) => this.cancelSlide(e));
    ctx.listen(window, 'pointercancel', (e) => this.cancelSlide(e), { capture: true });
    ctx.listen(window, 'blur', () => this.clearPress());
    ctx.listen(document, 'visibilitychange', () => this.clearPress());
    for (const t of this.round.tree.turtles) this.addCard(t);
    for (let i = 0; i < this.round.target; i++) {
      const nest = new Container();
      nest.addChild(new Graphics());
      nest.hitArea = new Rectangle(-NEST_W / 2, -50, NEST_W, 100);
      onTap(nest, () => this.tapNest(i));
      this.nests.push(nest);
      this.nestLayer.addChild(nest);
    }
    this.spring.addChild(this.springBg, this.springText);
    this.spring.hitArea = new Rectangle(-75, -40, 150, 80);
    onTap(this.spring, () => this.tapSpring());
    this.nestLayer.addChild(this.spring, this.nestCards);
    this.nestCards.eventMode = 'none';
    // The needs card: the four needs a site must have.
    const nb = new Graphics()
      .roundRect(-150, -60, 300, 120, 16)
      .fill(0xffffff)
      .stroke({ width: 4, color: wood.line });
    nb.eventMode = 'none';
    this.needs.addChild(nb);
    NEEDS.forEach((f, i) => {
      const icon = featureIcon(f, 26);
      icon.position.set(-105 + i * 70, 0);
      this.needIcons.set(f, icon);
      this.needs.addChild(icon);
    });
    this.needs.hitArea = new Rectangle(-150, -60, 300, 120);
    onTap(this.needs, () => {
      if (this.phase === 'site') void ctx.say('comeback.needs');
    });
    this.needs.visible = false;
    this.siteLayer.visible = false;
    if (this.round.keeper) this.buildKeeper();
    this.keeperLayer.visible = !!this.round.keeper;
    this.nestLayer.visible = !this.round.keeper;
    ctx.stage.addChild(
      this.wall,
      this.treeWindow,
      this.nestLayer,
      this.keeperLayer,
      this.needs,
      this.siteLayer,
    );
    this.layout();
  }

  private badge(choice: PlanChoice) {
    const k = this.round.keeper!,
      related = relatedPairs(this.round.tree, k[choice]);
    return `${k[choice].length} pairs, ${related || 'none'} related`;
  }

  private buildKeeper() {
    const k = this.round.keeper!,
      tree = this.round.tree;
    this.note = new ChoiceCard([
      { text: "The keeper's note", size: 17, color: 0x8a8172 },
      {
        text:
          k.note === 'room'
            ? `Room for ${k.b.length} nests this spring. Keep the pairs as far apart in the family as you can.`
            : 'A big spring: we need as many hatchlings as we can raise.',
        size: 21,
      },
      { text: '', size: 17, color: swatch.green.line },
    ]);
    onTap(this.note, () => this.tapNote());
    this.keeperLayer.addChild(this.note);
    for (const choice of ['a', 'b'] as const) {
      const card = new ChoiceCard([
        { text: choice === 'a' ? 'Plan A' : 'Plan B', size: 26 },
        ...k[choice].map(([f, m]) => {
          const related = kin(tree, f, m, 2);
          return {
            text: `${byId(tree, f).name} ♀ + ${byId(tree, m).name} ♂${related ? ' (related)' : ''}`,
            size: 16,
            color: related ? RELATED : ink,
          };
        }),
        { text: this.badge(choice), size: 20 },
      ]);
      onTap(card, () => this.tapPlan(choice));
      this.planCards.set(choice, card);
      this.keeperLayer.addChild(card);
    }
    for (const id of REASONS) {
      const card = new ChoiceCard([{ text: REASON_TEXT[id], size: 21 }]);
      card.visible = false;
      onTap(card, () => this.tapReason(id));
      this.reasonCards.set(id, card);
      this.keeperLayer.addChild(card);
    }
  }

  private addCard(t: Turtle) {
    const c = new TurtleCard(t);
    onTap(c, (e) => {
      if (this.maxScroll) this.startSlide(e, c);
      else this.tapTurtle(t.id);
    });
    c.on('pointerup', (e) => this.endSlide(e, c));
    this.cards.set(t.id, c);
    this.tree.addChild(c);
    if (t.gen === 0 || this.round.tree.nested.some((p) => p.includes(t.id))) c.set('faded');
    return c;
  }

  get depth() {
    return this.round.plan.depth;
  }
  get target() {
    return this.round.target;
  }
  private isCandidate(id: number) {
    const t = byId(this.round.tree, id);
    return t.gen >= 1 && t.gen <= 2 && !this.round.tree.nested.some((p) => p.includes(id));
  }

  start() {
    void this.begin();
  }

  private async begin() {
    const k = this.round.keeper;
    this.phase = k ? 'plan' : 'pair';
    await this.ctx.say('comeback.intro');
    // Start again during the intro has already given the instruction.
    if (this.restarted) return;
    if (!k) return this.instructPair();
    await this.sayNote();
    if (this.phase === 'plan' && !this.restarted) this.instructPlan();
  }

  private sayNote() {
    const k = this.round.keeper!;
    return k.note === 'room'
      ? this.ctx.say('comeback.note-room', { n: k.b.length })
      : this.ctx.say('comeback.note-big');
  }

  private instructPlan() {
    const k = this.round.keeper!;
    void this.ctx.instruct('comeback.plans', {
      a: k.a.length,
      r: relatedPairs(this.round.tree, k.a),
      b: k.b.length,
    });
  }

  private instructPair() {
    void this.ctx.instruct(this.depth === 2 ? 'comeback.instruct-pair-cousins' : 'comeback.instruct-pair', {
      n: this.target,
    });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Layout                                                                                        */
  /* -------------------------------------------------------------------------------------------- */

  resize(v: View) {
    this.clearPress();
    this.view = v;
    this.layout();
  }

  private layout() {
    const v = this.view,
      tree = this.round.tree;
    const l = comebackLayout(v, tree, this.hatchlings, this.nests.length);
    const preview = this.phase === 'site' || this.phase === 'done';
    this.maxScroll = preview ? 0 : l.scroll;
    this.treeWindow.eventMode = this.maxScroll ? 'static' : 'passive';
    this.treeWindow.hitArea = this.maxScroll
      ? new Rectangle(20, l.wall.top, v.w - 40, l.wall.bottom - l.wall.top)
      : null;
    this.treeClip.clear();
    if (this.treeWindow.hitArea) {
      this.treeClip.rect(20, l.wall.top, v.w - 40, l.wall.bottom - l.wall.top).fill(0xffffff);
    }
    this.tree.mask = this.maxScroll ? this.treeClip : null;
    this.setScroll(-this.tree.x);
    this.card = l.card;
    this.slots = l.slots;
    for (const [id, c] of this.cards) {
      c.setSize(byId(tree, id).gen === 3 ? l.hatch : l.card);
      this.ctx.tw.kill(c.position);
      this.ctx.tw.kill(c.scale);
      if (!this.inNest(id)) {
        if (c.parent !== this.tree) this.tree.addChild(c);
        c.scale.set(this.lifted === id ? 1.08 : 1);
        const p = this.slots.get(id)!;
        c.position.set(p.x, p.y);
      }
    }
    this.nests.forEach((n, i) => {
      n.position.copyFrom(l.nests[i]);
      this.drawNest(i);
    });
    this.spring.position.copyFrom(l.spring);
    if (!this.sprung) for (const [k, p] of this.plan.entries()) this.placeInNest(k, p, false);
    this.drawSpring();
    this.drawLines();
    this.wall
      .clear()
      .roundRect(20, l.wall.top, v.w - 40, l.wall.bottom - l.wall.top, 24)
      .fill({ color: WALL, alpha: 0.8 });
    this.note?.place(l.keeper.note);
    const z = l.keeper.zone;
    const split = (cards: ChoiceCard[], gap: number) => {
      const w = (z.w - gap * (cards.length - 1)) / cards.length;
      cards.forEach((c, i) => c.place({ x: z.x + i * (w + gap), y: z.y, w, h: z.h }));
    };
    split([...this.planCards.values()], 12);
    split([...this.reasonCards.values()], 10);
    if (this.phase === 'site' || this.phase === 'done') this.layoutSites();
  }

  private layoutSites() {
    const v = this.view;
    this.clearPress();
    this.maxScroll = 0;
    this.tree.mask = null;
    this.treeWindow.eventMode = 'none';
    this.treeWindow.hitArea = null;
    this.scrollTrack.clear();
    this.wall.visible = false;
    this.nestLayer.visible = false;
    // The tree shrinks into the top band.
    const bounds = this.tree.getLocalBounds();
    const wide = 3 * (SITE_W + 24) - 24 <= v.w - 160 - 20;
    const top = v.upright ? 210 : 96;
    const siteRows = wide ? 1 : 2;
    const siteRoom = 72 + 60 + 24 + siteRows * SITE_H + (siteRows - 1) * 24;
    const band = Math.min(v.h * (v.h > v.w ? 0.26 : 0.24), v.h - top - siteRoom - 20);
    const k = Math.min(1, band / Math.max(1, bounds.height), (v.w - 40) / Math.max(1, bounds.width));
    this.tree.scale.set(k);
    this.tree.position.set(v.w / 2 - (bounds.x + bounds.width / 2) * k, top - bounds.y * k);
    const needY = top + band + 72;
    this.needs.position.set(v.w / 2, needY);
    // Three across when they fit beside the pet's corner, else two over one.
    const w = SITE_W + 24,
      row = 3 * w - 24;
    const cx = Math.max(v.w / 2, 160 + row / 2),
      y = needY + 60 + 24 + SITE_H / 2;
    this.sites.forEach((c, i) => {
      if (wide) c.position.set(cx + (i - 1) * w, y);
      else c.position.set(i < 2 ? v.w / 2 + (i - 0.5) * w : v.w / 2, y + (i < 2 ? 0 : SITE_H + 24));
    });
  }

  private setScroll(scroll: number) {
    const x = Math.max(0, Math.min(this.maxScroll, scroll));
    this.tree.x = -x;
    this.scrollTrack.clear();
    if (!this.maxScroll) return;
    const width = this.view.w - 64;
    const thumb = (width * (this.view.w - 40)) / (this.view.w - 40 + this.maxScroll);
    this.scrollTrack
      .roundRect(32, 208, width, 6, 3)
      .fill(wood.light)
      .roundRect(32 + ((width - thumb) * x) / this.maxScroll, 206, thumb, 10, 5)
      .fill(wood.line);
  }

  private startSlide(e: FederatedPointerEvent, card?: TurtleCard) {
    if (!this.maxScroll || this.phase === 'busy' || this.press || palmOnGlass() || e.button > 0) return;
    const { x, y } = this.treeWindow.toLocal(e.global);
    this.press = { id: e.pointerId, x, y, scroll: -this.tree.x, moved: false, card };
    if (card) card.alpha *= 0.7;
  }

  private moveSlide(e: FederatedPointerEvent) {
    const press = this.press;
    if (!press || press.id !== e.pointerId) return;
    if (palmOnGlass()) return this.clearPress();
    const { x, y } = this.treeWindow.toLocal(e.global);
    const dx = x - press.x;
    if (!press.moved && Math.hypot(dx, y - press.y) < SLIDE_SLOP) return;
    press.moved = true;
    this.setScroll(press.scroll - dx);
  }

  private endSlide(e: FederatedPointerEvent, card?: TurtleCard) {
    const press = this.press;
    if (!press || press.id !== e.pointerId) return;
    this.moveSlide(e);
    const tap = this.press && !press.moved && card && press.card === card;
    this.clearPress();
    if (tap) this.tapTurtle(card.turtle.id);
  }

  private cancelSlide(e: { pointerId: number }) {
    if (e.pointerId === this.press?.id) this.clearPress();
  }

  private clearPress() {
    const card = this.press?.card;
    if (card) card.alpha = card.state === 'faded' ? 0.6 : 1;
    this.press = null;
  }

  private drawNest(i: number) {
    const g = this.nests[i].children[0] as Graphics;
    const glowing = this.glowing.nests.includes(i);
    g.clear()
      .ellipse(0, 18, NEST_W / 2, 26)
      .fill(wood.fill)
      .stroke({ width: glowing ? 7 : 4, color: glowing ? LIT : wood.line });
    g.ellipse(0, 12, NEST_W / 2 - 14, 14).fill(wood.light);
    for (let k = -2; k <= 2; k++)
      g.moveTo(-NEST_W / 2 + 10, 18 + k * 4)
        .quadraticCurveTo(0, 30 + k * 3, NEST_W / 2 - 10, 18 + k * 4)
        .stroke({ width: 2, color: wood.line, alpha: 0.5 });
  }

  private drawSpring() {
    const halfHeight = this.view.upright ? UPRIGHT_CARD / 2 : 40;
    this.spring.hitArea = new Rectangle(-75, -halfHeight, 150, halfHeight * 2);
    const ready = this.phase === 'ready' || (this.plan.length >= this.target && this.phase === 'pair');
    this.springBg
      .clear()
      .roundRect(-75, -halfHeight, 150, halfHeight * 2, 22)
      .fill(ready ? swatch.green.fill : 0xe4ddd0)
      .stroke({ width: ready ? 6 : 4, color: ready ? swatch.green.line : 0xb9ae9c });
    this.springText.style.fill = ready ? ink : 0x8a8172;
    this.spring.alpha = ready ? 1 : 0.85;
  }

  /** The family lines: a link between each pair of parents, and a line down to each of their young. */
  private drawLines() {
    const g = this.lines.clear(),
      tree = this.round.tree,
      s = this.card;
    const pairs = new Map<string, Turtle[]>();
    for (const t of tree.turtles)
      if (t.parents) {
        const k = t.parents.join('-');
        pairs.set(k, [...(pairs.get(k) ?? []), t]);
      }
    for (const [k, kids] of pairs) {
      const [a, b] = k.split('-').map(Number);
      const pa = this.slots.get(a),
        pb = this.slots.get(b);
      if (!pa || !pb) continue;
      const mx = (pa.x + pb.x) / 2,
        my = Math.max(pa.y, pb.y) + s / 2 + 10;
      g.moveTo(pa.x, pa.y + s / 2)
        .lineTo(pa.x, my)
        .lineTo(pb.x, my)
        .lineTo(pb.x, pb.y + s / 2)
        .stroke({ width: 3, color: wood.line, alpha: 0.6 });
      for (const kid of kids) {
        const pk = this.slots.get(kid.id);
        if (!pk) continue;
        const ks = this.cards.get(kid.id)?.size ?? s;
        g.moveTo(mx, my)
          .lineTo(pk.x, pk.y - ks / 2)
          .stroke({ width: 3, color: wood.line, alpha: 0.6 });
      }
    }
  }

  private nestSpot(nest: number, which: 0 | 1) {
    const n = this.nests[nest];
    return { x: n.x + (which === 0 ? -30 : 30), y: n.y - 8 };
  }

  private inNest(id: number) {
    return !this.sprung && this.plan.some((p) => p.includes(id));
  }

  private placeInNest(nest: number, pair: Pair, animate: boolean) {
    pair.forEach((id, k) => {
      const c = this.cards.get(id)!,
        to = this.nestSpot(nest, k as 0 | 1);
      const scale = 60 / this.card;
      this.moveCard(c, this.nestCards);
      c.set('normal');
      if (animate) {
        void this.ctx.tw.to(c.position, to, { duration: 0.35, ease: ease.outCubic });
        void this.ctx.tw.to(c.scale, { x: scale, y: scale }, { duration: 0.35 });
      } else {
        c.position.set(to.x, to.y);
        c.scale.set(scale);
      }
    });
  }

  private moveCard(card: TurtleCard, layer: Container) {
    if (card.parent === layer) return;
    this.ctx.tw.kill(card.position);
    this.ctx.tw.kill(card.scale);
    const dx = layer === this.tree ? -this.tree.x : this.tree.x;
    layer.addChild(card);
    card.x += dx;
  }

  private returnToSlot(id: number) {
    const c = this.cards.get(id)!,
      p = this.slots.get(id)!;
    this.moveCard(c, this.tree);
    c.set('normal');
    void this.ctx.tw.to(c.position, p, { duration: 0.3, ease: ease.outCubic });
    void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.3 });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Pairing                                                                                       */
  /* -------------------------------------------------------------------------------------------- */

  tapTurtle(id: number) {
    const keeper = this.phase === 'plan' || this.phase === 'reason' || this.phase === 'ready';
    if (this.phase !== 'pair' && !keeper) return;
    const t = byId(this.round.tree, id);
    // With the keeper's plans nobody is paired by hand: every turtle only says its name.
    if (keeper || !this.isCandidate(id)) {
      // A founder or a turtle who nested before: hearing its name is free.
      void this.ctx.say('comeback.name', { who: t.name });
      return;
    }
    if (this.inNest(id)) return void this.tapNest(this.plan.findIndex((p) => p.includes(id)));
    if (this.lifted === null) return this.lift(id);
    if (this.lifted === id) {
      this.putDown();
      return;
    }
    const a = this.lifted;
    const verdict = judge(this.round.tree, this.plan, a, id, this.depth);
    if (verdict === 'ok') return this.nestPair(a, id);
    this.forbidden(a, id, verdict === 'same-sex');
  }

  private lift(id: number) {
    this.lifted = id;
    const c = this.cards.get(id)!;
    c.set('lifted');
    this.tree.addChild(c);
    void this.ctx.tw.to(c.scale, { x: 1.08, y: 1.08 }, { duration: 0.12 });
    sfx.tick();
  }

  private putDown() {
    if (this.lifted === null) return;
    const c = this.cards.get(this.lifted)!;
    c.set('normal');
    void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.12 });
    this.lifted = null;
  }

  private nestPair(a: number, b: number) {
    const pair = ordered(this.round.tree, a, b);
    this.lifted = null;
    this.plan.push(pair);
    this.clearGlow();
    this.placeInNest(this.plan.length - 1, pair, true);
    sfx.brush();
    this.drawSpring();
    if (this.plan.length >= this.target) void this.ctx.instruct('comeback.spring');
  }

  private forbidden(a: number, b: number, sameSex: boolean) {
    const tree = this.round.tree;
    this.lifted = null;
    this.miss();
    sfx.boing();
    const nest = this.nests[Math.min(this.plan.length, this.nests.length - 1)];
    void this.ctx.tw
      .to(nest, { y: nest.y - 14 }, { duration: 0.12 })
      .then(() => this.ctx.tw.to(nest, { y: nest.y + 14 }, { duration: 0.2, ease: ease.outBack }));
    for (const id of [a, b]) this.cards.get(id)!.set('lit');
    if (sameSex) void this.ctx.say('comeback.same-sex');
    else {
      const rel = sharedRelative(tree, a, b);
      if (rel) {
        this.lightPath(rel.id, [a, b]);
        void this.ctx.say('comeback.kin', {
          who: byId(tree, rel.id).name,
          a: byId(tree, a).name,
          ra: rel.toA,
          b: byId(tree, b).name,
          rb: rel.toB,
        });
      }
    }
    void this.ctx.tw.wait(2).then(() => {
      if (this.finished) return;
      this.litLines.clear();
      for (const [id, c] of this.cards)
        if (c.state === 'lit') c.set(this.isCandidate(id) ? 'normal' : 'faded');
      for (const id of [a, b]) if (this.lifted !== id && !this.inNest(id)) this.cards.get(id)!.scale.set(1);
      this.drawGlow();
    });
    this.afterMiss('pair');
  }

  /** Light the shared relative and the lines from it down to both turtles. */
  private lightPath(rel: number, ends: number[]) {
    const g = this.litLines.clear(),
      tree = this.round.tree;
    this.cards.get(rel)?.set('lit');
    for (const end of ends) {
      let at = end;
      while (at !== rel) {
        const parents = byId(tree, at).parents;
        if (!parents) break;
        const up =
          parents.find((p) => p === rel) ??
          parents.find((p) => [...(byId(tree, p).parents ?? [])].includes(rel));
        if (up === undefined) break;
        const from = this.slots.get(at)!,
          to = this.slots.get(up)!;
        g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 6, color: LIT, alpha: 0.8 });
        if (up !== rel) this.cards.get(up)?.set('lit');
        at = up;
      }
    }
  }

  tapNest(i: number) {
    if (this.phase !== 'pair' || i < 0 || i >= this.plan.length) return;
    // Undo: both turtles go back to the tree. Never a miss.
    const [pair] = this.plan.splice(i, 1);
    this.putDown();
    for (const id of pair) this.returnToSlot(id);
    this.plan.forEach((p, k) => this.placeInNest(k, p, true));
    this.clearGlow();
    this.drawSpring();
    sfx.whoosh();
    void this.ctx.say('comeback.undo');
  }

  tapSpring() {
    if (this.phase === 'ready') return void this.doSpring();
    if (this.phase !== 'pair') return;
    if (this.plan.length < this.target) {
      void this.ctx.instruct('comeback.more-pairs', { n: this.target - this.plan.length });
      return;
    }
    void this.doSpring();
  }

  private async doSpring() {
    this.phase = 'busy';
    this.putDown();
    this.clearGlow();
    this.drawSpring();
    for (const n of this.nests)
      void this.ctx.tw
        .to(n, { rotation: 0.06 }, { duration: 0.12 })
        .then(() => this.ctx.tw.to(n, { rotation: 0 }, { duration: 0.25, ease: ease.outElastic }));
    this.hatchlings = hatch(this.round.tree, this.plan, this.hatchRng);
    for (const turtle of this.hatchlings) this.addCard(turtle);
    this.clearPress();
    this.setScroll(this.maxScroll / 2);
    this.layout();
    this.sprung = true;
    // Use the current tree coordinates after the layout has added the hatchling row.
    for (const pair of this.plan) for (const id of pair) this.returnToSlot(id);
    let k = 0;
    for (const t of this.hatchlings) {
      const c = this.cards.get(t.id)!,
        p = this.slots.get(t.id)!,
        nest = this.nests[Math.floor(k / 2)];
      c.position.set(nest.x - this.tree.x, nest.y);
      c.scale.set(0.2);
      void this.ctx.tw.to(c.position, p, { duration: 0.5, delay: 0.15 * k, ease: ease.outCubic });
      void this.ctx.tw.to(c.scale, { x: 1, y: 1 }, { duration: 0.5, delay: 0.15 * k });
      void this.ctx.tw.wait(0.15 * k + 0.3).then(() => {
        if (!this.finished) {
          sfx.marimba(4, 0.3);
          void this.ctx.tw.wait(0.12).then(() => sfx.marimba(6, 0.3));
        }
      });
      k++;
    }
    await this.ctx.tw.wait(0.15 * k + 0.6);
    for (const pair of this.plan) for (const id of pair) this.cards.get(id)?.set('faded');
    this.drawLines();
    await this.ctx.say('comeback.hatched');
    if (this.round.plan.site) return this.startSites();
    return this.finishRound();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Level 4: the keeper's two plans                                                               */
  /* -------------------------------------------------------------------------------------------- */

  tapNote() {
    if (this.phase === 'plan' || this.phase === 'reason') void this.sayNote();
  }

  private boingCard(card: ChoiceCard) {
    sfx.boing();
    const x = card.homeX;
    void this.ctx.tw
      .to(card, { x: x + 10 }, { duration: 0.06 })
      .then(() => this.ctx.tw.to(card, { x: x - 10 }, { duration: 0.1 }))
      .then(() => this.ctx.tw.to(card, { x }, { duration: 0.08 }));
  }

  tapPlan(choice: PlanChoice) {
    const k = this.round.keeper;
    if (this.phase !== 'plan' || !k) return;
    if (choice !== k.fits) {
      // Both plans follow the rule; this one does not fit this year's note. The trade is spoken.
      this.miss();
      this.boingCard(this.planCards.get(choice)!);
      void this.ctx.say(k.note === 'room' ? 'comeback.plan-wrong-room' : 'comeback.plan-wrong-big');
      this.afterMiss('plan');
      return;
    }
    this.clearGlow();
    this.chosen = choice;
    this.stepMisses = 0;
    sfx.sparkle();
    for (const c of this.planCards.values()) c.visible = false;
    for (const c of this.reasonCards.values()) c.visible = true;
    this.note?.setText(2, `You chose Plan ${choice === 'a' ? 'A' : 'B'}: ${this.badge(choice)}`);
    this.phase = 'reason';
    void this.ctx.instruct('comeback.reason-ask');
  }

  tapReason(id: ReasonId) {
    const k = this.round.keeper;
    if (this.phase !== 'reason' || !k) return;
    if (REASON_FITS[id] !== k.fits) {
      this.miss();
      this.boingCard(this.reasonCards.get(id)!);
      void this.ctx.say(`comeback.reason-wrong-${id}` as LineId);
      this.afterMiss('reason');
      return;
    }
    void this.settlePlan(id);
  }

  /** The chosen plan's pairs slide into the nests, and only Spring is left to press. */
  private async settlePlan(id: ReasonId) {
    const k = this.round.keeper!;
    this.phase = 'busy';
    this.clearGlow();
    this.reasonCards.get(id)!.lit(true);
    sfx.sparkle();
    await this.ctx.tw.wait(0.6);
    if (this.finished) return;
    this.keeperLayer.visible = false;
    this.nestLayer.visible = true;
    this.plan = k[k.fits].slice();
    this.plan.forEach((p, i) => this.placeInNest(i, p, true));
    sfx.brush();
    await this.ctx.tw.wait(0.45);
    if (this.finished) return;
    this.phase = 'ready';
    this.drawSpring();
    void this.ctx.instruct('comeback.reason-ok');
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Levels 3 and 4: the release site                                                              */
  /* -------------------------------------------------------------------------------------------- */

  private startSites() {
    this.stepMisses = 0;
    for (const site of this.round.sites) {
      const c = new SiteCard(site);
      onTap(c, () => this.tapSite(c));
      this.sites.push(c);
      this.siteLayer.addChild(c);
    }
    this.needs.visible = true;
    this.siteLayer.visible = true;
    this.phase = 'site';
    this.layoutSites();
    void this.ctx.instruct('comeback.needs');
  }

  tapSite(c: SiteCard) {
    if (this.phase !== 'site') return;
    if (suits(c.site)) return void this.release(c);
    this.miss();
    sfx.boing();
    const need = missing(c.site)[0];
    for (const icon of [this.needIcons.get(need)!, c.icons.get(need)!]) {
      const x = icon.x;
      void this.ctx.tw
        .to(icon, { x: x + 8 }, { duration: 0.06 })
        .then(() => this.ctx.tw.to(icon, { x: x - 8 }, { duration: 0.1 }))
        .then(() => this.ctx.tw.to(icon, { x }, { duration: 0.08 }));
    }
    void this.ctx.say(`comeback.missing-${need}` as LineId);
    this.afterMiss('site');
  }

  private async release(c: SiteCard) {
    this.phase = 'busy';
    this.clearGlow();
    c.lit(true);
    sfx.sparkle();
    void this.ctx.say('comeback.site-ok');
    // The hatchlings walk to their new home in a line.
    const walkers: Graphics[] = [];
    for (const [k, t] of this.hatchlings.entries()) {
      const card = this.cards.get(t.id)!;
      const from = this.ctx.stage.toLocal(card.getGlobalPosition());
      const w = turtleArt(34, SHELLS[t.tint % SHELLS.length]);
      w.position.set(from.x, from.y);
      this.ctx.stage.addChild(w);
      walkers.push(w);
      card.alpha = 0.3;
      void this.ctx.tw.to(
        w.position,
        { x: c.x - 90 + (k % 3) * 60, y: c.y + 6 + Math.floor(k / 3) * 34 },
        { duration: 1.1, delay: 0.12 * k, ease: ease.inOutSine },
      );
    }
    await this.ctx.tw.wait(1.3 + 0.12 * walkers.length);
    return this.finishRound();
  }

  private async finishRound() {
    this.phase = 'done';
    sfx.tada();
    await this.ctx.say('comeback.done');
    if (this.finished) return;
    this.finished = true;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Help                                                                                          */
  /* -------------------------------------------------------------------------------------------- */

  private miss() {
    this.misses++;
    this.stepMisses++;
  }

  private afterMiss(step: Step) {
    if (this.stepMisses >= 2) this.showHelp(step, true);
  }

  private currentStep(): Step | null {
    const p = this.phase;
    return p === 'pair' || p === 'site' || p === 'plan' || p === 'reason' ? p : null;
  }

  /** The glow for this step; counted as a hint once per step. */
  private showHelp(step: Step, speak: boolean) {
    if (!this.hinted[step]) {
      this.hinted[step] = true;
      this.hints++;
    }
    this.glowing = { cards: [], nests: [], sites: [], choice: false };
    const k = this.round.keeper;
    if ((step === 'plan' || step === 'reason') && k) {
      // The plan that fits the note, or the card that says why.
      this.glowing.choice = true;
      if (step === 'plan') this.planCards.get(k.fits)!.lit(true);
      else this.reasonCards.get(REASONS.find((id) => REASON_FITS[id] === k.fits)!)!.lit(true);
      if (speak) void this.ctx.say(step === 'plan' ? 'comeback.hint-plan' : 'comeback.hint-reason');
      return;
    }
    if (step === 'pair') {
      const help = helpFor(this.round.tree, this.plan, this.depth, this.target);
      if (help.kind === 'pair') {
        this.glowing.cards = [...help.pair];
        this.revealPair(help.pair);
      } else if (help.kind === 'undo') this.glowing.nests = [help.nest];
      if (speak) {
        if (help.kind === 'pair') void this.ctx.say('comeback.hint-pair');
        else if (help.kind === 'undo') void this.ctx.say('comeback.hint-undo');
        else void this.ctx.instruct('comeback.spring');
      }
    } else {
      this.glowing.sites = this.sites.map((c, i) => (suits(c.site) ? i : -1)).filter((i) => i >= 0);
      if (speak) void this.ctx.say('comeback.hint-site');
    }
    this.nests.forEach((_, i) => this.drawNest(i));
    this.sites.forEach((c, i) => c.lit(this.glowing.sites.includes(i)));
    this.drawGlow();
  }

  private revealPair(pair: Pair) {
    if (!this.maxScroll) return;
    const [a, b] = pair.map((id) => this.slots.get(id)!.x);
    const margin = this.card / 2 + 26;
    const min = Math.max(a, b) - this.view.w + margin;
    const max = Math.min(a, b) - margin;
    const next = this.slots.get(pair.find((id) => id !== this.lifted)!)!.x;
    this.setScroll(min <= max ? Math.min(max, Math.max(min, -this.tree.x)) : next - this.view.w / 2);
  }

  private clearGlow() {
    this.glowing = { cards: [], nests: [], sites: [], choice: false };
    for (const c of [...this.planCards.values(), ...this.reasonCards.values()]) c.lit(false);
    this.glow.clear();
    this.nests.forEach((_, i) => this.drawNest(i));
    this.sites.forEach((c) => c.lit(false));
  }

  private drawGlow() {
    const g = this.glow.clear();
    for (const id of this.glowing.cards) {
      const c = this.cards.get(id);
      if (!c || this.inNest(id)) continue;
      const r = c.size / 2 + 10;
      g.roundRect(c.x - r, c.y - r, r * 2, r * 2, 20).fill({
        color: LIT,
        alpha: 0.35 + 0.15 * Math.sin(this.clock * 5),
      });
    }
  }

  askForHint() {
    // With the keeper's plan in the nests, only Spring is left: say so.
    if (this.phase === 'ready') return void this.ctx.instruct('comeback.spring');
    const step = this.currentStep();
    if (!step) return;
    if (
      this.hinted[step] &&
      (this.glowing.cards.length ||
        this.glowing.nests.length ||
        this.glowing.sites.length ||
        this.glowing.choice)
    ) {
      if (step === 'pair') this.instructPair();
      else if (step === 'plan') this.instructPlan();
      else if (step === 'reason') void this.ctx.instruct('comeback.reason-ask');
      else void this.ctx.instruct('comeback.needs');
      return;
    }
    this.showHelp(step, true);
  }

  restart() {
    if (this.phase === 'busy' || this.phase === 'done') return;
    this.restarted = true;
    this.clearPress();
    // The same seeded round from the start; misses and hints made so far keep counting.
    this.putDown();
    this.clearGlow();
    for (const t of this.hatchlings) {
      const c = this.cards.get(t.id);
      if (c) {
        c.destroy({ children: true });
        this.cards.delete(t.id);
      }
    }
    this.round.tree.turtles.length = this.baseCount;
    this.hatchlings = [];
    for (const c of this.sites) c.destroy({ children: true });
    this.sites.length = 0;
    this.needs.visible = false;
    this.siteLayer.visible = false;
    this.wall.visible = true;
    this.nestLayer.visible = true;
    this.tree.scale.set(1);
    this.tree.position.set(0, 0);
    this.plan = [];
    this.sprung = false;
    this.stepMisses = 0;
    const keeper = !!this.round.keeper;
    this.phase = keeper ? 'plan' : 'pair';
    this.chosen = null;
    this.keeperLayer.visible = keeper;
    this.nestLayer.visible = !keeper;
    for (const c of this.planCards.values()) c.visible = true;
    for (const c of this.reasonCards.values()) c.visible = false;
    this.note?.setText(2, '');
    this.layout();
    for (const [id, c] of this.cards) c.set(this.isCandidate(id) ? 'normal' : 'faded');
    if (keeper) this.instructPlan();
    else this.instructPair();
  }

  update(dt: number) {
    this.clock += dt;
    if (this.glowing.cards.length) this.drawGlow();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Ghost finger                                                                                  */
  /* -------------------------------------------------------------------------------------------- */

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    const tree = this.round.tree,
      depth = this.depth,
      k = this.round.keeper;
    if (this.phase === 'plan' && k) return { tap: { on: this.planCards.get(k.fits)! }, pause: 0.6 };
    if (this.phase === 'reason' && k)
      return {
        tap: { on: this.reasonCards.get(REASONS.find((id) => REASON_FITS[id] === k.fits)!)! },
        pause: 0.6,
      };
    if (this.phase === 'ready') return { tap: { on: this.spring } };
    if (this.phase === 'pair') {
      if (this.plan.length >= this.target) return { tap: { on: this.spring } };
      const full = extend(tree, this.plan, depth, this.target);
      if (!full) {
        const help = helpFor(tree, this.plan, depth, this.target);
        return help.kind === 'undo' ? { tap: { on: this.nests[help.nest] } } : null;
      }
      const next = full[this.plan.length];
      const id = this.lifted === null ? next[0] : this.lifted === next[0] ? next[1] : this.lifted;
      const card = this.cards.get(id)!;
      const edge = UPRIGHT_CARD / 2 + 22;
      const x = card.x + this.tree.x;
      if (this.maxScroll && (x < edge || x > this.view.w - edge)) {
        const from = this.view.w / 2;
        return {
          trace: { on: this.treeWindow, x: from, y: 235 },
          via: [{ on: this.treeWindow, x: Math.max(24, Math.min(this.view.w - 24, 2 * from - x)), y: 235 }],
        };
      }
      return { tap: { on: card }, pause: this.lifted === null ? 0.3 : undefined };
    }
    if (this.phase === 'site') {
      const good = this.sites.find((c) => suits(c.site));
      return good ? { tap: { on: good } } : null;
    }
    return null;
  }

  destroy() {
    this.finished = true;
    this.clearPress();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SpeciesComeback(ctx);
