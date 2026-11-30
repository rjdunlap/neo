import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { CLOTH_COLORS } from '../../content/creations';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { clothArt, yarnMark } from './art';
import { CardRound, OrderRound, cardFor, completion, rackSize, type Tile } from './cards';
import { COLS, ROWS } from './logic';
import { layout, type LoomLayout } from './layout';
import { Pad, Presser, shuttleFace, undoArrow } from './pads';

/** Seconds a woven row takes (level 6, as levels 1–5) and a row of level 7's one animated pass. */
const THROW = 1,
  PASS_ROW = 0.3;

/**
 * Little Loom levels 6–7 (VA6): lift cards and color orders, each judged only by a pressed Check. The target picture
 * stands where levels 4–5 show the sample. Rules are in `cards.ts`; levels 1–5 are `LittleLoom` in `game.ts`.
 */
export class LoomPlans implements Game {
  readonly root = new Container();
  readonly art = new Container();
  readonly frame = new Graphics();
  readonly cloth = new Container();
  readonly marks = new Graphics();
  readonly shuttleArt = new Graphics();
  readonly targetArt = new Container();
  readonly holes = Array.from({ length: COLS }, () => new Pad(100, 100));
  readonly rack = Array.from({ length: 4 }, () => new Pad(100, 100));
  readonly undoPad = new Pad(120, 120);
  readonly checkPad = new Pad(120, 120);
  readonly shuttle = new Pad(180, 120);
  readonly round: CardRound | OrderRound;
  readonly companion;
  readonly hintLabel = 'Show a hint';
  boxes: LoomLayout;
  /** Level 6: seconds into the current throw. Level 7: seconds into the weaving pass, or -1 when none runs. */
  elapsed = 0;
  pass = -1;
  finishing = 0;
  finished = false;
  destroyed = false;
  private lastGlow = '';
  private readonly press: Presser;
  get misses() {
    return this.round.misses;
  }
  get hints() {
    return this.round.hints;
  }
  private get cards() {
    return this.round instanceof CardRound ? this.round : null;
  }
  private get orders() {
    return this.round instanceof OrderRound ? this.round : null;
  }
  private get busy() {
    return this.round instanceof CardRound ? this.round.busy : this.pass >= 0;
  }
  constructor(private ctx: GameContext) {
    this.round = ctx.level >= 7 ? new OrderRound(ctx.rng.int(0, 3)) : new CardRound(ctx.rng.int(0, 2));
    this.boxes = layout(ctx.view);
    this.press = new Presser(ctx, () => !this.destroyed && !this.finished && !this.busy);
    ctx.stage.addChild(this.root);
    this.art.eventMode = this.targetArt.eventMode = 'none';
    this.art.addChild(this.targetArt, this.frame, this.cloth, this.marks, this.shuttleArt);
    this.root.addChild(this.art, ...this.holes, ...this.rack, this.undoPad, this.checkPad, this.shuttle);
    this.companion = ctx.companion();
    this.companion.scale.set(0.32);
    this.companion.eventMode = 'none';
    this.companion.visible = false;
    ctx.track(this.companion);
    this.art.addChild(this.companion);
    this.undoPad.face.addChild(undoArrow());
    this.shuttle.face.addChild(shuttleFace());
    this.checkPad.face.addChild(
      new Graphics()
        .moveTo(-30, 2)
        .lineTo(-8, 26)
        .lineTo(32, -24)
        .stroke({ color: ink, width: 12, cap: 'round', join: 'round' }),
    );
    this.holes.forEach((p, i) =>
      this.press.bind(p, () => {
        const r = this.round;
        if (r instanceof CardRound ? r.toggle(i) : r.toggle({ set: 'warp', i }))
          sfx.pop(r.level === 6 ? 5 : 7);
        this.afterChange();
      }),
    );
    this.rack.forEach((p, i) =>
      this.press.bind(p, () => {
        if (this.orders?.toggle({ set: 'weft', i })) sfx.pop(9);
        this.afterChange();
      }),
    );
    this.press.bind(this.undoPad, () => {
      if (this.cards?.undo()) sfx.pop();
      this.noteHelp();
      this.draw();
    });
    this.press.bind(this.shuttle, () => this.weave());
    this.press.bind(this.checkPad, () => this.check());
    this.resize(ctx.view);
  }
  start() {
    void this.ctx.instruct(this.round.level === 6 ? 'loom.cards' : 'loom.orders');
  }
  askForHint() {
    if (this.destroyed || this.finished || this.busy) return;
    this.round.help();
    this.noteHelp(true);
    this.draw();
  }
  private afterChange() {
    this.noteHelp();
    this.draw();
  }
  private weave() {
    const c = this.cards;
    if (c) {
      if (c.weave() !== 'ignored') this.elapsed = 0;
    } else if (this.orders?.weave()) {
      this.pass = 0;
      sfx.whoosh();
    }
    this.draw();
  }
  private check() {
    const result = this.round.check();
    if (result === 'ignored') return;
    if (result === 'same') {
      this.finished = true;
      sfx.tada();
      this.companion.visible = true;
      this.targetArt.visible = false;
      this.cloth.position.set(this.boxes.companion.x - 135, this.boxes.companion.y - 180);
      this.cloth.scale.set(0.5);
      this.finishing = 1.3;
      void this.ctx.say('loom.same');
    } else {
      sfx.boing();
      void this.ctx.instruct(this.round.level === 6 ? 'loom.check-differs' : 'loom.check-order');
      this.lastGlow = '';
      this.noteHelp();
    }
    this.draw();
  }
  /** Speaks help when what glows changes (or when she asked): Undo first, then the holes or the tile to change. */
  private noteHelp(manual = false) {
    const g = this.round.glow;
    // One line per thing to fix: changing one of several glowing holes does not repeat it.
    const id = g === null ? '' : Array.isArray(g) ? `row ${this.cards?.rows}` : JSON.stringify(g);
    if (g !== null && (id !== this.lastGlow || manual))
      void this.ctx.say(
        g === 'undo' ? 'loom.help-undo' : this.round.level === 6 ? 'loom.help-hole' : 'loom.help-tile',
      );
    this.lastGlow = id;
  }
  /** The loom box this level uses: level 7 moves it left on an upright phone for the weft rack. */
  private get loom() {
    return this.round.level === 7 ? this.boxes.loom7 : this.boxes.loom;
  }
  private get warpIds(): readonly number[] {
    return this.round.level === 6 ? (this.round as CardRound).warp : (this.round as OrderRound).warp;
  }
  /** Rows on the cloth now, with the card that wove each and its weft. */
  private woven(): { lifts: (readonly boolean[])[]; cells: number[] } {
    const c = this.cards;
    if (c) return { lifts: c.lifts, cells: c.cells() };
    const o = this.orders!;
    const n = !o.woven ? 0 : this.pass < 0 ? ROWS : Math.min(ROWS, Math.floor(this.pass / PASS_ROW));
    const rows = o.cloth().slice(0, n);
    return { lifts: rows.map((_, r) => cardFor(o.kind, r)), cells: rows.flat() };
  }
  private draw() {
    if (this.destroyed) return;
    const a = this.loom,
      g = this.frame.clear(),
      c = this.cards,
      o = this.orders,
      warp = this.warpIds,
      gold = { color: swatch.yellow.fill, width: 6 };
    g.roundRect(a.x - 30, a.y - 35, 6 * a.cell + 60, 8 * a.cell + 65, 18)
      .fill(wood.light)
      .stroke({ color: wood.line, width: 10 });
    const lifted = c && !c.full ? c.card : null;
    for (let i = 0; i < COLS; i++) {
      const x = a.x + (i + 0.5) * a.cell,
        bottom = a.y + 8 * a.cell + 20;
      g.moveTo(x, a.y - 25)
        .lineTo(x, bottom)
        .stroke({ color: ink, width: 8 });
      g.moveTo(x, a.y - 25)
        .lineTo(x, bottom)
        .stroke({ color: CLOTH_COLORS[warp[i]], width: lifted?.[i] ? 6 : 4 });
      // A thin line from each hole or warp tile to its thread: the 116 spacing is wider than the threads.
      const h = this.boxes.holes[i];
      g.moveTo(x, bottom)
        .lineTo(h.x, h.y - 50)
        .stroke({ color: ink, width: 2, alpha: 0.45 });
    }
    // Level 7: the fixed cards on the bare rows (a dash on each lifted thread) and each row's weft yarn at its end.
    const m = this.marks.clear();
    const { lifts, cells } = this.woven();
    if (o)
      for (let r = 0; r < ROWS; r++) {
        const y = a.y + r * a.cell;
        if (r >= lifts.length)
          cardFor(o.kind, r).forEach((up, i) => {
            if (up)
              m.moveTo(a.x + (i + 0.5) * a.cell, y + a.cell * 0.2)
                .lineTo(a.x + (i + 0.5) * a.cell, y + a.cell * 0.8)
                .stroke({ color: ink, width: 3, alpha: 0.5 });
          });
        const id = o.weft[r % o.weft.length];
        m.roundRect(a.x + 6 * a.cell + 6, y + 4, 16, a.cell - 8, 4)
          .fill(CLOTH_COLORS[id])
          .stroke({ color: ink, width: 2 });
      }
    for (const child of this.cloth.removeChildren()) child.destroy();
    this.cloth.addChild(clothArt(cells, a.cell, lifts));
    const diff = this.round.diff;
    if (diff)
      diff.forEach((d, k) => {
        if (d)
          m.roundRect(
            a.x + (k % 6) * a.cell + 2,
            a.y + Math.floor(k / 6) * a.cell + 2,
            a.cell - 4,
            a.cell - 4,
            4,
          ).stroke(gold);
      });
    if (!this.finished) this.cloth.position.set(a.x, a.y);
    // Holes (6) or warp tiles (7), the weft rack (7), Undo (6), Check and the shuttle, with help glows.
    const glow = this.round.glow;
    this.holes.forEach((p, i) => {
      const f = p.face;
      for (const ch of f.removeChildren()) ch.destroy();
      const art = f.addChild(new Graphics());
      if (c) {
        const up = !!lifted?.[i];
        art.roundRect(-38, -40, 76, 80, 10).fill(cream).stroke({ color: wood.line, width: 4 });
        if (up) art.circle(0, 6, 22).fill(ink);
        else art.circle(0, 6, 22).stroke({ color: ink, width: 3, alpha: 0.4 });
        art
          .moveTo(0, -34)
          .lineTo(0, up ? -18 : -24)
          .stroke({ color: ink, width: up ? 7 : 3 });
      } else this.tileArt(art, warp[i]);
      p.rim.clear();
      const glowing = Array.isArray(glow)
        ? glow.includes(i)
        : isTile(glow) && glow.set === 'warp' && glow.i === i;
      if (glowing) p.rim.roundRect(-58, -58, 116, 116, 18).stroke(gold);
    });
    this.rack.forEach((p, i) => {
      for (const ch of p.face.removeChildren()) ch.destroy();
      if (o && i < o.weft.length) this.tileArt(p.face.addChild(new Graphics()), o.weft[i]);
      p.rim.clear();
      if (isTile(glow) && glow.set === 'weft' && glow.i === i)
        p.rim.roundRect(-58, -58, 116, 116, 18).stroke(gold);
    });
    this.undoPad.rim.clear();
    if (glow === 'undo') this.undoPad.rim.roundRect(-64, -64, 128, 128, 20).stroke(gold);
    this.undoPad.visible = !!c;
    this.checkPad.visible =
      !this.finished && !this.round.diff && (c ? c.full && !c.busy : !!o?.woven && this.pass < 0);
    this.drawShuttle();
  }
  private tileArt(g: Graphics, id: number) {
    g.roundRect(-38, -38, 76, 76, 12).fill(CLOTH_COLORS[id]).stroke({ color: ink, width: 3 });
    yarnMark(g, id, 0, 0, 52);
  }
  private drawShuttle() {
    const a = this.loom,
      g = this.shuttleArt.clear(),
      c = this.cards;
    if (!c?.pending) return;
    const row = c.rows,
      dir = row % 2 === 0 ? 1 : -1,
      slip = !!c.pending.error;
    const start = dir === 1 ? a.x - 45 : a.x + 6 * a.cell + 45,
      end = dir === 1 ? a.x + 6 * a.cell + 45 : a.x - 45;
    const t = Math.min(1, this.elapsed / 0.55);
    const progress = slip && this.elapsed > 0.55 ? Math.max(0, 1 - (this.elapsed - 0.55) / 0.45) : t;
    const x = start + (end - start) * progress,
      y = a.y + row * a.cell + a.cell / 2;
    const weft = c.target.weft[row];
    g.moveTo(start, y)
      .lineTo(x, y + (slip ? Math.sin(progress * Math.PI) * 26 : 0))
      .stroke({ color: CLOTH_COLORS[weft], width: 12 });
    g.poly([x - 35, y, x - 15, y - 15, x + 20, y - 15, x + 38, y, x + 20, y + 15, x - 15, y + 15])
      .fill(wood.fill)
      .stroke({ color: wood.line, width: 3 });
    yarnMark(g, weft, x, y, 16);
  }
  private buildTarget() {
    const s = this.boxes.sample;
    for (const ch of this.targetArt.removeChildren()) ch.destroy();
    this.targetArt.addChild(
      clothArt(this.round.target.rows.flat(), s.cell),
      new Graphics()
        .roundRect(-5, -5, 6 * s.cell + 10, 8 * s.cell + 10, 8)
        .stroke({ color: wood.line, width: 5 }),
    );
    this.targetArt.position.set(s.x, s.y);
  }
  update(dt: number) {
    if (this.destroyed) return;
    if (this.finishing > 0) {
      this.finishing -= dt;
      if (this.finishing <= 0)
        this.ctx.finish({
          misses: this.round.misses,
          hints: this.round.hints,
          creation: this.round.creation()!,
        });
      return;
    }
    const c = this.cards;
    if (c?.busy) {
      this.elapsed += dt;
      this.drawShuttle();
      if (this.elapsed >= THROW) {
        const error = c.pending?.error;
        if (c.settle() === 'slip') {
          sfx.boing();
          void this.ctx.instruct(
            error === 'all-together'
              ? 'loom.slip-all'
              : error === 'repeat'
                ? 'loom.slip-card'
                : 'loom.slip-float-card',
          );
        } else {
          sfx.marimba([0, 2, 4, 7, 9][c.rows % 5]);
          if (c.full) void this.ctx.instruct('loom.check-ready');
        }
        this.noteHelp();
        this.draw();
      }
    }
    if (this.pass >= 0) {
      const before = Math.floor(this.pass / PASS_ROW);
      this.pass += dt;
      const now = Math.floor(this.pass / PASS_ROW);
      if (now > before && now <= ROWS) sfx.marimba([0, 2, 4, 7, 9][now % 5], 0.3);
      if (this.pass >= ROWS * PASS_ROW) {
        this.pass = -1;
        void this.ctx.instruct('loom.check-ready');
      }
      if (now > before) this.draw();
    }
  }
  resize(v: View) {
    this.press.cancel();
    this.boxes = layout(v);
    const l = this.boxes;
    const put = (n: Container, b: { x: number; y: number }) => n.position.set(b.x, b.y);
    this.holes.forEach((p, i) => put(p, l.holes[i]));
    const n = this.orders ? rackSize(this.orders.kind) : 0;
    this.rack.forEach((p, i) => {
      put(p, l.rack[i]);
      p.visible = i < n;
    });
    put(this.undoPad, l.undo6);
    put(this.checkPad, l.check);
    put(this.shuttle, l.shuttle67);
    this.companion.position.set(l.companion.x, l.companion.y);
    this.buildTarget();
    if (this.finished) this.cloth.position.set(l.companion.x - 135, l.companion.y - 180);
    this.draw();
  }
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  /** Follows a stored solution through the real buttons: level 6 the closest valid card set, level 7 the one order. */
  autotouch(): TouchIntent | null {
    if (this.destroyed || this.finished || this.busy) return null;
    const c = this.cards;
    if (c) {
      if (c.full) return c.firstDiff >= 0 ? { tap: { on: this.undoPad } } : { tap: { on: this.checkPad } };
      if (c.firstDiff >= 0) return { tap: { on: this.undoPad } };
      const next = completion(c.target, c.lifts, c.card);
      if (!next) return { tap: { on: this.undoPad } };
      const hole = next[0].findIndex((v, i) => v !== c.card[i]);
      return { tap: { on: hole >= 0 ? this.holes[hole] : this.shuttle } };
    }
    const o = this.orders!;
    const wrong = o.firstWrong();
    if (wrong) return { tap: { on: wrong.set === 'warp' ? this.holes[wrong.i] : this.rack[wrong.i] } };
    return { tap: { on: o.woven ? this.checkPad : this.shuttle } };
  }
  destroy() {
    this.press.cancel();
    this.destroyed = true;
    this.round.destroy();
    this.ctx.untrack(this.companion);
  }
}
const isTile = (g: unknown): g is Tile => !!g && typeof g === 'object' && 'set' in g;
