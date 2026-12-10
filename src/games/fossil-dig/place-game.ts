import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, swatch, wood } from '../../art/palette';
import { puffs } from '../../art/shapes';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  BRUSH,
  cellCenter,
  checkFirst,
  CHECK_R,
  COLS,
  FLAG,
  flagName,
  flagOf,
  helpPlace,
  LAYERS,
  layerCaseOf,
  leafIn,
  leafOf,
  makePlaceRound,
  nextBrush,
  patLayer,
  pickCard,
  placeGlowing,
  placeLayout,
  placeState,
  placeStep,
  RECORD_CARD_H,
  RECORD_CARD_W,
  returnCard,
  ROWS,
  SLOT,
  STONE_H,
  STONE_W,
  tapLayerFlag,
  waitingCard,
  type Layer,
  type PlaceLayout,
  type PlaceRound,
  type PlaceState,
  type Pt,
  type Rect,
} from './logic';
import { DUST, flagArt, leafArt, stoneBase } from './common';

/*
 * Fossil Dig level 3, A place, not just a picture (docs/definitions/fossil-dig-3.md): two dusty stones in two layers of
 * one cliff. Each shown print's record card is stamped with its layer's flag; then she picks the card of the leaf that
 * was pressed into the mud first (the lower layer's) and Checks. The cliff rebuilds from the bottom.
 */

let authoredShown = false;
const BRUSH_SCREEN = 55;
const STRIP: Record<Layer, { fill: number; line: number }> = {
  upper: { fill: 0xecd9ad, line: 0xbf9f6a },
  lower: { fill: 0xa87e55, line: 0x7a5636 },
};

interface StoneView {
  layer: Layer;
  band: Container;
  strip: Graphics;
  node: Container;
  dust: Graphics;
  glow: Graphics;
  wave: number;
}
interface CardView {
  layer: Layer;
  node: Container;
  face: Container;
  back: Graphics;
  stamp: Container;
}

class FossilPlace implements Game {
  readonly round: PlaceRound;
  readonly hintLabel = 'Show a hint';
  state: PlaceState;
  busy = true;
  unasked = false;
  finished = false;
  banked = { misses: 0, hints: 0 };
  private askGen = 0;
  private epoch = 0;
  private destroyed = false;
  private t = 0;
  private lastBrushSound = 0;
  private L: PlaceLayout;
  private view: View;
  private readonly bg = new Graphics();
  private readonly seam = new Graphics();
  private readonly sign = new Container();
  private readonly book = new Graphics();
  private readonly page = new Graphics();
  private readonly flags = new Map<Layer, Container>();
  private readonly stones: StoneView[] = [];
  private readonly cards: CardView[] = [];
  readonly firstSlot = new Container();
  private readonly firstArt = new Container();
  private readonly ghost = new Graphics();
  readonly checkBtn = new Container();
  private readonly glow = new Graphics();
  private readonly brushing = new Map<number, { layer: Layer; p: Pt }>();
  private flash: { rects: Rect[]; t: number } | null = null;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const first = !authoredShown && !ctx.demo;
    if (first) authoredShown = true;
    this.round = makePlaceRound(ctx.rng, first);
    this.state = placeState(this.round);
    this.L = placeLayout(ctx.view);

    this.bg.eventMode = 'static';
    for (const g of [this.seam, this.book, this.page, this.glow, this.ghost]) g.eventMode = 'none';

    // The rule sign: two stacked strips, an up arrow, and the rule in words; a tap repeats it.
    const board = new Graphics()
      .roundRect(-110, -42, 220, 84, 12)
      .fill(cream)
      .stroke({ width: 5, color: wood.line })
      .rect(-96, -6, 56, 16)
      .fill(STRIP.upper.fill)
      .stroke({ width: 3, color: STRIP.upper.line })
      .rect(-96, 12, 56, 16)
      .fill(STRIP.lower.fill)
      .stroke({ width: 3, color: STRIP.lower.line })
      .moveTo(-28, 26)
      .lineTo(-28, -26)
      .moveTo(-36, -16)
      .lineTo(-28, -28)
      .lineTo(-20, -16)
      .stroke({ width: 4, color: wood.line, cap: 'round', join: 'round' });
    const words = label('Lower was\nlaid first', 18, wood.line);
    words.position.set(40, 0);
    this.sign.addChild(board, words);
    this.sign.hitArea = new Rectangle(-110, -50, 220, 100);
    onTap(this.sign, () => this.tapSign(), { cooldown: 400 });

    for (const layer of LAYERS) {
      const band = new Container();
      const strip = new Graphics();
      strip.eventMode = 'none';
      const node = new Container();
      const glow = new Graphics();
      const dust = new Graphics();
      glow.eventMode = 'none';
      dust.eventMode = 'none';
      node.addChild(glow, stoneBase(), leafArt(leafIn(this.round, layer), 'print'), dust);
      node.eventMode = 'static';
      node.cursor = 'pointer';
      node.hitArea = new Rectangle(-STONE_W / 2, -STONE_H / 2, STONE_W, STONE_H);
      node.on('pointerdown', (e) => this.brushDown(layer, e));
      node.on('globalpointermove', (e) => this.brushMove(layer, e));
      node.on('pointerup', this.lift);
      node.on('pointerupoutside', this.lift);
      band.addChild(strip, node);
      this.stones.push({ layer, band, strip, node, dust, glow, wave: 0 });

      const flag = new Container();
      flag.addChild(flagArt(flagOf(this.round, layer)));
      flag.hitArea = new Rectangle(-FLAG / 2, -FLAG / 2, FLAG, FLAG);
      onTap(flag, () => void this.tapFlag(layer), { cooldown: 300 });
      this.flags.set(layer, flag);

      this.cards.push(this.makeCard(layer));
    }
    this.ctx.listen(window, 'pointerup', this.lift, true);
    this.ctx.listen(window, 'pointercancel', this.lift, true);

    this.ghost
      .roundRect(-30, -40, 60, 80, 8)
      .fill({ color: 0xdddddd, alpha: 0.35 })
      .stroke({ width: 3, color: 0xcccccc });
    this.firstSlot.addChild(
      new Graphics()
        .roundRect(-SLOT / 2, -SLOT / 2, SLOT, SLOT, 16)
        .fill(0xffffff)
        .stroke({ width: 5, color: wood.line }),
      this.ghost,
      this.firstArt,
    );
    this.firstSlot.hitArea = new Rectangle(-SLOT / 2, -SLOT / 2, SLOT, SLOT);
    onTap(this.firstSlot, () => this.tapFirstSlot(), { cooldown: 300 });
    this.checkBtn.addChild(
      new Graphics()
        .circle(0, 0, CHECK_R)
        .fill(swatch.green.fill)
        .stroke({ width: 5, color: swatch.green.line }),
      new Graphics()
        .moveTo(-20, 0)
        .lineTo(-6, 16)
        .lineTo(22, -16)
        .stroke({ width: 9, color: 0xffffff, cap: 'round', join: 'round' }),
    );
    onTap(this.checkBtn, () => void this.pressCheck(), { radius: CHECK_R + 4, cooldown: 400 });

    ctx.stage.addChild(
      this.bg,
      ...this.stones.map((s) => s.band),
      this.seam,
      ...this.flags.values(),
      this.sign,
      this.book,
      this.page,
      this.firstSlot,
      this.checkBtn,
      ...this.cards.map((c) => c.node),
      this.glow,
    );
    for (const s of this.stones) this.drawDust(s);
    this.layout();
    this.drawCards();
  }

  get misses() {
    return this.banked.misses + this.state.misses;
  }

  get hints() {
    return this.banked.hints + this.state.hints;
  }

  start() {
    void this.ctx.instruct('fossilplace.instruct');
    this.busy = false;
  }

  /* Drawing --------------------------------------------------------------------------------------- */

  private makeCard(layer: Layer): CardView {
    const node = new Container();
    const w = RECORD_CARD_W,
      h = RECORD_CARD_H;
    const face = new Container();
    const paper = new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 14)
      .fill(cream)
      .stroke({ width: 5, color: wood.line });
    for (let y = -h / 2 + 30; y < h / 2 - 10; y += 26)
      paper
        .moveTo(-w / 2 + 10, y)
        .lineTo(w / 2 - 10, y)
        .stroke({ width: 2, color: swatch.blue.light });
    const rubbing = leafArt(leafIn(this.round, layer), 'print');
    rubbing.scale.set(0.27);
    rubbing.y = -35;
    const where = new Graphics()
      .roundRect(-32, 18, 64, 64, 10)
      .fill(0xffffff)
      .stroke({ width: 4, color: wood.line });
    const stamp = new Container();
    stamp.position.set(0, 50);
    face.addChild(paper, rubbing, where, stamp);
    const back = new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 14)
      .fill(swatch.brown.line)
      .stroke({ width: 5, color: wood.line })
      .roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 10)
      .stroke({ width: 3, color: cream, alpha: 0.6 });
    node.addChild(face, back);
    node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(node, () => this.tapCard(layer), { cooldown: 300 });
    node.visible = false;
    return { layer, node, face, back, stamp };
  }

  private layout() {
    const v = this.view,
      L = this.L;
    const top = L.sign.y + L.sign.h / 2;
    this.bg.clear().rect(0, 0, v.w, v.h).fill(swatch.blue.light);
    this.bg.rect(0, top, v.w, v.h - top).fill(0xe8cc9a);
    this.bg.hitArea = new Rectangle(0, 0, v.w, v.h);
    for (const s of this.stones) {
      const b = L.bands[s.layer],
        c = STRIP[s.layer];
      s.strip.clear().roundRect(b.x, b.y, b.w, b.h, 10).fill(c.fill).stroke({ width: 5, color: c.line });
      for (let k = 1; k < 4; k++)
        s.strip
          .moveTo(b.x + 14, b.y + (b.h * k) / 4)
          .bezierCurveTo(
            b.x + b.w * 0.3,
            b.y + (b.h * k) / 4 + 8,
            b.x + b.w * 0.6,
            b.y + (b.h * k) / 4 - 8,
            b.x + b.w - 14,
            b.y + (b.h * k) / 4,
          )
          .stroke({ width: 3, color: c.line, alpha: 0.35 });
      s.node.position.copyFrom(L.stones[s.layer]);
      s.node.scale.set(L.scale);
      this.flags.get(s.layer)!.position.copyFrom(L.layerFlags[s.layer]);
    }
    const seamY = (L.bands.upper.y + L.bands.upper.h + L.bands.lower.y) / 2,
      w = L.wall;
    this.seam.clear().moveTo(w.x, seamY);
    for (let x = w.x; x <= w.x + w.w; x += 20) this.seam.lineTo(x, seamY + (((x - w.x) / 20) % 2 ? 4 : -4));
    this.seam.stroke({ width: 4, color: wood.line, alpha: 0.6 });
    this.sign.position.set(L.sign.x + L.sign.w / 2, L.sign.y + L.sign.h / 2);
    const b = L.book;
    this.book
      .clear()
      .roundRect(b.x, b.y, b.w, b.h, 10)
      .fill(swatch.brown.line)
      .roundRect(b.x + 8, b.y + 6, b.w - 14, b.h - 12, 6)
      .fill(cream)
      .moveTo(b.x + b.w / 2, b.y + 6)
      .lineTo(b.x + b.w / 2, b.y + b.h - 6)
      .stroke({ width: 3, color: swatch.brown.line });
    const p = L.page;
    this.page.clear().roundRect(p.x, p.y, p.w, p.h, 14).fill(cream).stroke({ width: 5, color: wood.line });
    this.firstSlot.position.copyFrom(L.firstSlot);
    this.checkBtn.position.copyFrom(L.check);
    if (!this.finished) for (const c of this.cards) c.node.position.copyFrom(this.cardHome(c.layer));
  }

  private cardHome(layer: Layer): Pt {
    return this.L.tray[this.round.tray.indexOf(layer)];
  }

  private drawDust(s: StoneView) {
    const cleared = this.state.cleared[s.layer];
    const circles: [number, number, number][] = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      if (cleared[i]) continue;
      const c = cellCenter(i),
        j = (i * 37) % 11;
      circles.push([c.x, c.y, 31], [c.x + (j % 3) * 6 - 6, c.y - 10 + (j % 4) * 4, 22]);
    }
    s.dust.clear();
    if (circles.length) puffs(s.dust, circles, DUST.fill, DUST.line, 5);
  }

  /** Cards show once their print is; a card waiting behind another's stamp lies face down. */
  private drawCards() {
    const s = this.state,
      waiting = waitingCard(s);
    for (const c of this.cards) {
      c.node.visible = s.shown.includes(c.layer);
      const down = !s.where[c.layer] && waiting !== c.layer;
      c.back.visible = down;
      c.face.visible = !down;
      c.node.alpha = s.first === c.layer ? 0.4 : 1;
      c.stamp.removeChildren().forEach((k) => k.destroy());
      const f = s.where[c.layer];
      if (f) c.stamp.addChild(flagArt(f, 0.55));
    }
    this.firstArt.removeChildren().forEach((k) => k.destroy());
    if (s.first) {
      const g = leafArt(leafIn(this.round, s.first), 'print');
      g.scale.set(0.14);
      g.y = -18;
      const f = flagArt(s.where[s.first]!, 0.4);
      f.y = 30;
      this.firstArt.addChild(g, f);
    }
    this.ghost.visible = !s.first;
    this.checkBtn.alpha = placeStep(s) === 'first' && s.first ? 1 : 0.45;
  }

  private drawGlow() {
    this.glow.clear();
    const g = placeGlowing(this.state),
      pulse = 1 + 0.05 * Math.sin(this.t * 5);
    const ring = (p: Pt, w: number, h: number) =>
      this.glow
        .roundRect(
          p.x - (w / 2 + 10) * pulse,
          p.y - (h / 2 + 10) * pulse,
          (w + 20) * pulse,
          (h + 20) * pulse,
          20,
        )
        .stroke({ width: 8, color: swatch.yellow.fill });
    if (g && 'flag' in g) {
      const layer = LAYERS.find((l) => flagOf(this.round, l) === g.flag)!;
      ring(this.L.layerFlags[layer], FLAG, FLAG);
    } else if (g) {
      const b = this.L.bands[g.record];
      ring({ x: b.x + b.w / 2, y: b.y + b.h / 2 }, b.w, b.h);
      ring(this.cardHome(g.record), RECORD_CARD_W, RECORD_CARD_H);
    }
    if (this.flash) {
      const a = 0.45 * (1 - this.flash.t / 0.9);
      for (const r of this.flash.rects)
        this.glow.roundRect(r.x, r.y, r.w, r.h, 14).fill({ color: 0xffffff, alpha: a });
    }
  }

  /* Brushing -------------------------------------------------------------------------------------- */

  private readonly lift = (e: { pointerId: number }) => {
    this.brushing.delete(e.pointerId);
  };

  private stoneOf(layer: Layer): StoneView {
    return this.stones.find((s) => s.layer === layer)!;
  }

  private brushDown(layer: Layer, e: FederatedPointerEvent) {
    if (this.finished || palmOnGlass()) return;
    const p = this.stoneOf(layer).node.toLocal(e.global);
    if (!Number.isFinite(p.x)) return;
    this.brushing.set(e.pointerId, { layer, p: { x: p.x, y: p.y } });
    this.brushAt(layer, p);
  }

  private brushMove(layer: Layer, e: FederatedPointerEvent) {
    const last = this.brushing.get(e.pointerId);
    if (!last || last.layer !== layer || this.finished) return;
    const q = this.stoneOf(layer).node.toLocal(e.global);
    if (!Number.isFinite(q.x)) return;
    const d = Math.hypot(q.x - last.p.x, q.y - last.p.y),
      steps = Math.max(1, Math.ceil(d / 20));
    for (let k = 1; k <= steps; k++)
      this.brushAt(layer, {
        x: last.p.x + ((q.x - last.p.x) * k) / steps,
        y: last.p.y + ((q.y - last.p.y) * k) / steps,
      });
    this.brushing.set(e.pointerId, { layer, p: { x: q.x, y: q.y } });
  }

  private brushAt(layer: Layer, p: Pt) {
    if (Math.abs(p.x) > STONE_W / 2 + 20 || Math.abs(p.y) > STONE_H / 2 + 20) return;
    const s = this.stoneOf(layer);
    const r = patLayer(this.state, layer, p, Math.max(BRUSH, BRUSH_SCREEN / this.L.scale));
    if (r.cells.length) {
      this.drawDust(s);
      const at = this.ctx.stage.toLocal(s.node.toGlobal(p));
      this.ctx.particles.burst(at.x, at.y, {
        colors: [DUST.fill, DUST.line],
        count: 4 + r.cells.length * 2,
        speed: [40, 140],
        gravity: 160,
        life: [0.3, 0.7],
      });
      if (this.t - this.lastBrushSound > 0.1) {
        this.lastBrushSound = this.t;
        sfx.brush();
      }
    }
    if (r.shownNow) this.onShown(layer);
  }

  private onShown(layer: Layer) {
    sfx.marimba(7);
    sfx.marimba(9, 0.15);
    this.stoneOf(layer).wave = 3;
    const c = this.cards.find((k) => k.layer === layer)!;
    const home = this.cardHome(layer);
    this.drawCards();
    // The blank card pops out of its stone and settles in its tray slot.
    c.node.position.copyFrom(this.L.stones[layer]);
    c.node.scale.set(0.4);
    void this.ctx.tw.to(c.node, { x: home.x, y: home.y }, { duration: 0.45, ease: ease.outBack });
    void this.ctx.tw.to(c.node.scale, { x: 1, y: 1 }, { duration: 0.45, ease: ease.outBack });
    // This card asks for its flag now; a second card waits face down behind the first's stamp.
    if (waitingCard(this.state) === layer) this.waitAsk(this.ctx.say('fossilplace.found'));
    else void this.ctx.say('fossilplace.found');
  }

  /* The waiting instruction (U7 R4) ----------------------------------------------------------------- */

  private waitAsk(said: Promise<void>) {
    this.dropAsk();
    this.unasked = true;
    const gen = this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  private askNow() {
    if (!this.unasked || this.finished || this.destroyed) return false;
    this.dropAsk();
    void this.ctx.instruct(this.stepLine());
    return true;
  }

  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }

  sayWaitingAsk() {
    return this.askNow();
  }

  private stepLine() {
    const step = placeStep(this.state);
    return step === 'where'
      ? 'fossilplace.where'
      : step === 'first'
        ? 'fossilplace.ask-first'
        : 'fossilplace.instruct';
  }

  /* Where ------------------------------------------------------------------------------------------ */

  private async tapFlag(layer: Layer) {
    if (this.busy || this.finished) return;
    const node = this.flags.get(layer)!,
      flag = flagOf(this.round, layer);
    const waiting = waitingCard(this.state);
    if (this.unasked && waiting && flag !== flagOf(this.round, waiting)) {
      this.wiggle(node);
      this.askNow();
      return;
    }
    const r = tapLayerFlag(this.state, flag);
    if (r === 'ignored') {
      this.wiggle(node);
      return;
    }
    if (r === 'early') {
      this.wiggle(node);
      void this.ctx.say('fossil-dig.brush-first');
      return;
    }
    if (r === 'right') {
      this.dropAsk();
      sfx.knock();
      sfx.clunk();
      this.drawCards();
      const card = this.cards.find((c) => c.layer === waiting)!;
      card.stamp.scale.set(1.6);
      void this.ctx.tw.to(card.stamp.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
      const said = this.ctx.say('fossilplace.recorded', { flag: flagName(flag) });
      if (placeStep(this.state) === 'brush') void said;
      else this.waitAsk(said);
      return;
    }
    sfx.boing();
    this.wiggle(node);
    this.flash = { rects: [this.L.bands[layer]], t: 0 };
    this.busy = true;
    const epoch = this.epoch;
    await this.ctx.say('fossilplace.wrong-flag', { flag: flagName(flag) });
    if (this.destroyed || epoch !== this.epoch) return;
    this.busy = false;
    if (placeGlowing(this.state)) void this.ctx.say('fossilplace.hint-flag');
  }

  /* First and Check -------------------------------------------------------------------------------- */

  private tapCard(layer: Layer) {
    if (this.busy || this.finished) return;
    const card = this.cards.find((c) => c.layer === layer)!;
    const r = pickCard(this.state, layer);
    if (r === 'ignored') return;
    if (r === 'early') {
      this.wiggle(card.node);
      if (!this.askNow()) void this.ctx.say(this.stepLine());
      return;
    }
    sfx.pop(r === 'placed' ? 9 : 5);
    this.drawCards();
    if (r === 'placed') {
      this.firstArt.scale.set(0.6);
      void this.ctx.tw.to(this.firstArt.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
    }
  }

  private tapFirstSlot() {
    if (this.busy || this.finished) return;
    if (returnCard(this.state)) {
      sfx.pop(5);
      this.drawCards();
    }
  }

  private tapSign() {
    if (this.finished) return;
    this.wiggle(this.sign);
    if (!this.busy && !this.askNow()) void this.ctx.say('fossilplace.sign');
  }

  private async pressCheck() {
    if (this.busy || this.finished) return;
    if (this.unasked && placeStep(this.state) === 'first') {
      this.wiggle(this.checkBtn);
      this.askNow();
      return;
    }
    const chosen = this.state.first;
    const r = checkFirst(this.state);
    if (r === 'ignored') return;
    if (r === 'early') {
      this.wiggle(this.checkBtn);
      if (!this.askNow()) void this.ctx.say(this.stepLine());
      return;
    }
    if (r === 'empty') {
      sfx.boing();
      this.wiggle(this.firstSlot);
      void this.ctx.say('fossilplace.empty');
      return;
    }
    this.busy = true;
    this.drawCards();
    if (r === 'miss') {
      sfx.boing();
      const card = this.cards.find((c) => c.layer === chosen)!;
      this.wiggle(card.node);
      const home = this.cardHome(chosen!);
      this.flash = {
        rects: [
          this.L.bands[chosen!],
          {
            x: home.x - RECORD_CARD_W / 2,
            y: home.y - RECORD_CARD_H / 2,
            w: RECORD_CARD_W,
            h: RECORD_CARD_H,
          },
        ],
        t: 0,
      };
      const epoch = this.epoch;
      await this.ctx.say('fossilplace.not-upper');
      if (this.destroyed || epoch !== this.epoch) return;
      this.busy = false;
      if (placeGlowing(this.state)) void this.ctx.say('fossilplace.hint-first');
      return;
    }
    sfx.bell(9);
    // Start again during the rebuild or its line stops this continuation (the restarted round goes on by itself).
    const epoch = this.epoch;
    await this.rebuild();
    if (this.destroyed || epoch !== this.epoch) return;
    const c = layerCaseOf(this.round.caseId);
    await (c.lower === c.upper
      ? this.ctx.say('fossilplace.first-same')
      : this.ctx.say('fossilplace.first-different', {
          leaf: leafOf(c.lower).name,
          other: leafOf(c.upper).name,
        }));
    if (this.destroyed || epoch !== this.epoch) return;
    await this.file();
  }

  /** The cliff rebuilds from the bottom: the lower strip slides in with its leaf, then the upper with its own. */
  private async rebuild() {
    this.glow.clear();
    const off = -(this.L.wall.x + this.L.wall.w + 20);
    for (const s of this.stones) s.band.x = off;
    for (const layer of ['lower', 'upper'] as const) {
      sfx.pop(layer === 'lower' ? 4 : 7);
      await this.ctx.tw.to(this.stoneOf(layer).band, { x: 0 }, { duration: 0.9, ease: ease.outBack });
      if (this.destroyed) return;
    }
  }

  /** Both record cards slide into the field notebook, and the round is done. */
  private async file() {
    this.finished = true;
    this.glow.clear();
    void this.ctx.say('fossil-dig.recorded');
    const b = this.L.book,
      k = b.w / RECORD_CARD_W;
    await this.ctx.tw.wait(0.4);
    if (this.destroyed) return;
    for (const c of this.cards)
      void this.ctx.tw.to(c.node.scale, { x: k, y: k }, { duration: 0.7, ease: ease.inOutSine });
    await Promise.all(
      this.cards.map((c) =>
        this.ctx.tw.to(
          c.node,
          { x: b.x + b.w / 2, y: b.y + b.h / 2 },
          { duration: 0.7, ease: ease.inOutSine },
        ),
      ),
    );
    if (this.destroyed) return;
    for (const c of this.cards) c.node.visible = false;
    sfx.bell(7);
    sfx.bell(11, 0.2);
    this.ctx.particles.burst(b.x + b.w / 2, b.y + b.h / 2, {
      kind: 'star',
      colors: [swatch.yellow.fill, 0xffffff],
      count: 14,
      speed: [80, 220],
      gravity: 0,
      life: [0.5, 0.9],
    });
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say('fossilplace.done');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.3);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /* Help ------------------------------------------------------------------------------------------ */

  askForHint() {
    if (this.finished) return;
    const step = placeStep(this.state);
    if (step === 'brush') {
      void this.ctx.say('fossilplace.instruct');
      return;
    }
    this.dropAsk();
    helpPlace(this.state);
    if (!this.busy) void this.ctx.say(step === 'where' ? 'fossilplace.hint-flag' : 'fossilplace.hint-first');
  }

  restart() {
    if (this.finished) return;
    this.banked.misses += this.state.misses;
    this.banked.hints += this.state.hints;
    this.epoch++;
    this.dropAsk();
    this.state = placeState(this.round);
    this.brushing.clear();
    this.flash = null;
    for (const s of this.stones) {
      s.wave = 0;
      s.band.x = 0;
      this.drawDust(s);
    }
    for (const f of this.flags.values()) f.rotation = 0;
    for (const c of this.cards) {
      c.node.scale.set(1);
      c.node.position.copyFrom(this.cardHome(c.layer));
    }
    this.drawCards();
    this.busy = false;
    void this.ctx.instruct('fossilplace.instruct');
  }

  /* Frame ----------------------------------------------------------------------------------------- */

  private wiggle(node: Container) {
    void this.ctx.tw
      .to(node, { rotation: 0.1 }, { duration: 0.08 })
      .then(() => this.ctx.tw.to(node, { rotation: 0 }, { duration: 0.3, ease: ease.outBack }));
  }

  update(dt: number) {
    this.t += dt;
    if (this.flash && (this.flash.t += dt) > 0.9) this.flash = null;
    for (const s of this.stones) {
      const flag = this.flags.get(s.layer)!;
      s.glow.clear();
      if (s.wave <= 0) continue;
      s.wave -= dt;
      const k = Math.min(1, Math.max(0, s.wave));
      flag.rotation = s.wave > 0 ? Math.sin(this.t * 9) * 0.12 * k : 0;
      s.glow
        .roundRect(-STONE_W / 2 - 14, -STONE_H / 2 - 14, STONE_W + 28, STONE_H + 28, 44)
        .fill({ color: swatch.yellow.light, alpha: 0.8 * k });
    }
    if (!this.finished) this.drawGlow();
  }

  resize(view: View) {
    this.view = view;
    this.L = placeLayout(view);
    this.layout();
  }

  /* Bot ------------------------------------------------------------------------------------------- */

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Brush the lower stone, stamp its flag, brush the upper, stamp, tap the lower card, Check. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked || this.brushing.size) return null;
    const s = this.state,
      step = placeStep(s);
    if (step === 'brush') {
      const layer: Layer = s.shown.includes('lower') ? 'upper' : 'lower';
      const p = nextBrush(s.cleared[layer], leafIn(this.round, layer));
      return p ? { tap: { on: this.stoneOf(layer).node, x: p.x, y: p.y }, pause: 0.35 } : null;
    }
    if (step === 'where') return { tap: { on: this.flags.get(waitingCard(s)!)! }, pause: 1.0 };
    if (step !== 'first') return null;
    if (s.first !== 'lower')
      return { tap: { on: this.cards.find((c) => c.layer === 'lower')!.node }, pause: 0.8 };
    return { tap: { on: this.checkBtn } };
  }

  destroy() {
    this.destroyed = true;
    for (const s of this.stones) s.node.removeAllListeners();
    this.bg.removeAllListeners();
  }
}

export const createPlace = (ctx: GameContext): Game => new FossilPlace(ctx);
