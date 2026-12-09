import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally } from '../../progress/coach';
import { label } from '../../ui/text';
import { toolFace } from '../../art/tool-icons';
import { tile } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { drawGarden } from './garden';
import { BUTTON, bunnyLayout } from './layout';
import {
  boardKey,
  clashes,
  countsMiss,
  firstClash,
  hintFor,
  isSolved,
  makeBoard,
  reachOf,
  type Board,
  type ClashKind,
  type Hint,
} from './logic';
import { bunnyShape } from './common';
import { LOOKS, pattern } from './patch-art';
import { MeadowShelf } from './shelf';
import { PAR_MEADOWS, type ParMeadow } from './par-meadows';
import { meadowHintCount } from '../../content/finished-meadows';
import { tally } from '../../progress/coach';

const CLASH_LINE: Record<
  ClashKind,
  'bunny.clash-row' | 'bunny.clash-column' | 'bunny.clash-patch' | 'bunny.clash-touch'
> = {
  row: 'bunny.clash-row',
  column: 'bunny.clash-column',
  patch: 'bunny.clash-patch',
  touch: 'bunny.clash-touch',
};

function paw(g: Graphics, x: number, y: number, s: number) {
  g.ellipse(x, y + 5 * s, 9 * s, 7 * s).fill(swatch.brown.line);
  for (const dx of [-11, -4, 4, 11])
    g.circle(x + dx * s, y - 6 * s + Math.abs(dx) * 0.3 * s, 3.8 * s).fill(swatch.brown.line);
}

function leaf(g: Graphics, x: number, y: number, s: number) {
  g.ellipse(x, y, 7 * s, 3.5 * s).fill({ color: swatch.green.line, alpha: 0.55 });
}

const LAMP_KEY = 'bunny-patches.lamp';
const readLamp = (level: number) => {
  try {
    return localStorage.getItem(`${LAMP_KEY}.${level}`) === '1';
  } catch {
    return false;
  }
};
const writeLamp = (level: number, on: boolean) => {
  try {
    localStorage.setItem(`${LAMP_KEY}.${level}`, on ? '1' : '0');
  } catch {
    /* private window: the lamp simply starts off */
  }
};

class Round implements Game {
  private readonly root = new Container();
  private readonly play = new Container();
  board: Board;
  private meadow: ParMeadow | undefined;
  private readonly shelf: MeadowShelf | undefined;
  private readonly hintTally = label('', 29, ink);
  private readonly looks: (typeof LOOKS)[number][];
  private readonly ground = new Graphics();
  /** The lawn and the bed's wooden frame round the board (scenery only). */
  private readonly garden = new Graphics();
  private readonly over = new Graphics();
  private readonly bunnyLayer = new Container();
  private readonly markLayer = new Graphics();
  readonly cells: Container[] = [];
  private readonly bunnyNodes = new Map<number, Container>();
  private readonly heading = label('One bunny in every row, column and patch', 30, ink);
  readonly hintButton = new Container();
  private readonly lampButton = new Container();
  private readonly lampText = label('Lamp', 26, ink);
  bunnies: number[] = [];
  private readonly marks = new Set<number>();
  private lamp = false;
  private glow: Hint | null = null;
  private lastJudged: string | null = null;
  private finishIn = -1;
  private time = 0;
  cell = 110;
  private readonly tallyCount = newTally();
  get misses() {
    return this.tallyCount.misses;
  }
  get hints() {
    return this.tallyCount.hints;
  }
  finished = false;

  constructor(private readonly ctx: GameContext) {
    this.board = makeBoard(ctx.level, ctx.rng);
    if (ctx.level === 5) this.meadow = PAR_MEADOWS[0];
    this.looks = this.meadow ? LOOKS : ctx.rng.shuffle(LOOKS.slice(0, 7));
    if (this.board.given !== undefined) this.bunnies.push(this.board.given);
    this.lamp = ctx.level >= 3 && readLamp(ctx.level);
    const n = this.board.n;
    for (let at = 0; at < n * n; at++) {
      const node = new Container();
      onTap(node, () => this.tapSquare(at));
      this.cells.push(node);
      this.root.addChild(node);
    }
    this.markLayer.eventMode = 'none';
    this.over.eventMode = 'none';
    this.ground.eventMode = 'none';
    this.bunnyLayer.eventMode = 'none';
    this.heading.eventMode = 'none';
    this.root.addChildAt(this.ground, 0);
    this.root.addChild(this.markLayer, this.over, this.bunnyLayer);
    for (const [node, text, action] of [
      [this.hintButton, 'Hint', () => this.askForHint?.()],
      [this.lampButton, '', () => this.toggleLamp()],
    ] as const) {
      node.addChild(tile(BUTTON.w, BUTTON.h, 'purple'));
      node.hitArea = new Rectangle(-BUTTON.w / 2, -BUTTON.h / 2, BUTTON.w, BUTTON.h);
      if (text) node.addChild(toolFace('hint', text, BUTTON.w, BUTTON.h, 24));
      onTap(node, action);
    }
    this.lampButton.addChild(this.lampText);
    this.lampButton.visible = ctx.level >= 3;
    this.garden.eventMode = 'none';
    this.play.addChild(this.garden, this.root, this.heading, this.hintButton, this.lampButton);
    if (this.meadow) this.play.addChild(this.hintTally);
    ctx.stage.addChild(this.play);
    if (this.meadow && !ctx.demo && ctx.finishedMeadows && Object.keys(ctx.finishedMeadows).length) {
      this.play.visible = false;
      this.shelf = new MeadowShelf(
        ctx.finishedMeadows,
        (meadow) => this.openMeadow(meadow),
        (browsing) => void ctx.instruct(browsing ? 'bunny.meadow-shelf' : 'bunny.meadow-menu'),
        ctx.view,
      );
      ctx.stage.addChild(this.shelf.root);
    }
    if (this.board.given !== undefined) this.addBunny(this.board.given, false);
    this.resize(ctx.view);
  }

  start() {
    if (!this.play.visible) {
      void this.ctx.instruct(this.shelf?.hasNext ? 'bunny.meadow-menu' : 'bunny.meadow-shelf');
    } else if (this.ctx.demo && this.meadow) {
      this.glow = hintFor(this.board, []);
      this.draw();
    } else {
      void this.ctx.instruct(this.board.given !== undefined ? 'bunny.start-given' : 'bunny.start');
    }
  }

  private openMeadow(meadow: ParMeadow) {
    if (this.play.visible || !this.ctx.alive) return;
    this.meadow = meadow;
    this.board = meadow.board;
    this.shelf!.root.visible = false;
    this.play.visible = true;
    this.resize(this.ctx.view);
    this.start();
  }

  private tapSquare(at: number) {
    if (!this.play.visible || this.finished || !this.ctx.alive || at === this.board.given) return;
    const had = this.bunnies.includes(at);
    const marked = this.marks.has(at);
    this.glow = null;
    if (this.ctx.level >= 3 && !had && !marked) {
      this.marks.add(at);
      sfx.tick();
    } else if (this.ctx.level >= 3 && marked) {
      this.marks.delete(at);
      this.bunnies.push(at);
      this.addBunny(at, true);
      sfx.pop(this.bunnies.length % 5);
    } else if (had) {
      this.bunnies = this.bunnies.filter((b) => b !== at);
      this.removeBunny(at);
      sfx.tick();
    } else {
      this.bunnies.push(at);
      this.addBunny(at, true);
      sfx.pop(this.bunnies.length % 5);
    }
    this.draw();
    this.judge();
  }

  private addBunny(at: number, hop: boolean) {
    const node = bunnyShape(this.cell * 0.82, at === this.board.given);
    node.position.copyFrom(this.cellCenter(at));
    this.bunnyLayer.addChild(node);
    this.bunnyNodes.set(at, node);
    if (hop) {
      node.scale.set(0.4);
      void this.ctx.tw.to(
        node.scale,
        { x: 1, y: 1 },
        { duration: 0.22, ease: (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2) },
      );
    }
  }

  private removeBunny(at: number) {
    this.bunnyNodes.get(at)?.destroy({ children: true });
    this.bunnyNodes.delete(at);
  }

  /** A full board is judged; a clash on a part-full board costs nothing. */
  private judge() {
    const b = this.board;
    if (this.bunnies.length !== b.n) return;
    if (isSolved(b, this.bunnies)) {
      this.finished = true;
      sfx.tada();
      sfx.clap();
      this.ctx.particles.burst(this.ctx.view.w / 2, this.ctx.view.h / 2, {
        colors: [swatch.pink.fill, swatch.yellow.fill, swatch.green.fill, swatch.blue.fill],
        count: 40,
        kind: 'dot',
      });
      this.draw();
      if (this.meadow) {
        void this.ctx.say('bunny.meadow-done', {
          hints: meadowHintCount(this.hints),
          par: String(this.meadow.par),
        });
      } else void this.ctx.say('bunny.done');
      this.finishIn = 1.6;
      return;
    }
    if (!countsMiss(b, this.bunnies, this.lastJudged)) return;
    this.lastJudged = boardKey(this.bunnies);
    const due = missEvery(this.tallyCount);
    sfx.boing();
    const clash = firstClash(b, this.bunnies);
    if (clash) void this.ctx.say(CLASH_LINE[clash.kind]);
    if (due) this.showHint();
  }

  private showHint() {
    const h = hintFor(this.board, this.bunnies);
    if (!h) return;
    hinted(this.tallyCount);
    this.glow = h;
    this.draw();
    void this.ctx.say(
      h.kind === 'remove'
        ? 'bunny.hint-remove'
        : this.meadow && h.reservations?.length
          ? 'bunny.hint-reserved'
          : h.why === 'patch'
            ? 'bunny.hint-patch'
            : h.why === 'row'
              ? 'bunny.hint-row'
              : 'bunny.hint-column',
    );
  }

  get askForHint() {
    return this.play.visible && !this.finished ? () => this.showHint() : undefined;
  }

  private toggleLamp() {
    if (this.ctx.level < 3) return;
    this.lamp = !this.lamp;
    writeLamp(this.ctx.level, this.lamp);
    sfx.tick();
    this.draw();
  }

  private first = { x: 0, y: 0 };

  private cellCenter(at: number) {
    const n = this.board.n;
    const { first } = this;
    return { x: first.x + (at % n) * this.cell, y: first.y + Math.floor(at / n) * this.cell };
  }

  private draw() {
    const { n, patch } = this.board;
    const c = this.cell;
    const showReach = this.ctx.level <= 2 || this.lamp;
    const reach = showReach ? reachOf(n, patch, this.bunnies) : new Set<number>();
    const bad = new Set<number>();
    for (const k of clashes(n, patch, this.bunnies)) {
      bad.add(k.a);
      bad.add(k.b);
    }
    const o = this.over.clear();
    const m = this.markLayer.clear();
    for (let at = 0; at < n * n; at++) {
      const p = this.cellCenter(at);
      if (reach.has(at) && !this.bunnies.includes(at)) {
        o.rect(p.x - c / 2, p.y - c / 2, c, c).fill({ color: 0x2b2b3a, alpha: 0.12 });
        leaf(o, p.x, p.y, c / 100);
      }
      if (this.marks.has(at)) paw(m, p.x, p.y, c / 100 + 0.2);
      if (bad.has(at)) o.circle(p.x, p.y, c * 0.46).stroke({ width: 6, color: swatch.red.line });
    }
    if (this.glow) {
      if (this.meadow && this.glow.kind === 'place') this.drawReservations(o, this.glow);
      const p = this.cellCenter(this.glow.cell);
      o.roundRect(p.x - c / 2 + 3, p.y - c / 2 + 3, c - 6, c - 6, 14).stroke({
        width: 8,
        color: this.glow.kind === 'remove' ? swatch.red.fill : swatch.yellow.line,
      });
    }
    this.lampText.text = this.lamp ? 'Lamp on' : 'Lamp off';
    if (this.meadow) this.hintTally.text = `Hints ${meadowHintCount(this.hints)} · par ${this.meadow.par}`;
  }

  private drawReservations(g: Graphics, hint: Extract<Hint, { kind: 'place' }>) {
    const { n } = this.board;
    const c = this.cell;
    const left = this.first.x - c / 2;
    const top = this.first.y - c / 2;
    const reservations = hint.reservations ?? [];
    const excluded = new Set(reservations.flatMap(({ crossedOut }) => crossedOut));
    const marked = new Set(reservations.flatMap(({ candidates }) => candidates));
    for (const { axis, lines } of reservations) {
      for (const line of lines) {
        const row = axis === 'row';
        g.rect(
          left + (row ? 0 : line * c) + 4,
          top + (row ? line * c : 0) + 4,
          (row ? n * c : c) - 8,
          (row ? c : n * c) - 8,
        ).stroke({ width: 4, color: swatch.blue.line });
      }
    }
    for (const at of marked) {
      if (excluded.has(at)) continue;
      const p = this.cellCenter(at);
      g.circle(p.x, p.y, c * 0.27).stroke({ width: 4, color: swatch.purple.line });
    }
    for (const at of excluded) {
      const p = this.cellCenter(at);
      const d = c * 0.18;
      g.moveTo(p.x - d, p.y - d)
        .lineTo(p.x + d, p.y + d)
        .moveTo(p.x + d, p.y - d)
        .lineTo(p.x - d, p.y + d)
        .stroke({ width: 4, color: ink });
    }
  }

  private drawGround() {
    const { n, patch } = this.board;
    const c = this.cell;
    const g = this.ground.clear();
    for (let at = 0; at < n * n; at++) {
      const p = this.cellCenter(at);
      const look = this.looks[patch[at]];
      g.rect(p.x - c / 2, p.y - c / 2, c, c).fill(swatch[look.color].light);
    }
    for (let at = 0; at < n * n; at++) {
      const p = this.cellCenter(at);
      const look = this.looks[patch[at]];
      const sub = new Graphics();
      pattern(sub, look.pattern, c, swatch[look.color].line);
      sub.position.set(p.x, p.y);
      this.patternLayer.addChild(sub);
    }
    for (let at = 0; at < n * n; at++) {
      const p = this.cellCenter(at);
      const r = Math.floor(at / n);
      const col = at % n;
      const edge = (dx: number, dy: number, w: number) => {
        const k = this.cellOf(r + dy, col + dx);
        if (k === null || patch[k] !== patch[at]) {
          const x = p.x + (dx * c) / 2;
          const y = p.y + (dy * c) / 2;
          g.moveTo(dx ? x : p.x - c / 2, dy ? y : p.y - c / 2)
            .lineTo(dx ? x : p.x + c / 2, dy ? y : p.y + c / 2)
            .stroke({ width: w, color: ink });
        }
      };
      edge(1, 0, 6);
      edge(0, 1, 6);
      if (col === 0) edge(-1, 0, 6);
      if (r === 0) edge(0, -1, 6);
    }
  }

  private readonly patternLayer = new Container();

  private cellOf(r: number, c: number) {
    const n = this.board.n;
    return r < 0 || c < 0 || r >= n || c >= n ? null : r * n + c;
  }

  update(dt: number) {
    this.time += dt;
    if (this.finishIn >= 0) {
      this.finishIn -= dt;
      for (const [, node] of this.bunnyNodes) node.y -= Math.sin(this.time * 12) * 40 * dt;
      if (this.finishIn < 0 && this.ctx.alive) {
        this.finishIn = -1;
        this.ctx.finish({
          ...tally(this.tallyCount),
          ...(this.meadow && !this.ctx.demo ? { meadowId: this.meadow.id } : {}),
        });
      }
    }
    // Bunnies in a clash wobble.
    if (!this.finished) {
      const bad = new Set<number>();
      for (const k of clashes(this.board.n, this.board.patch, this.bunnies)) {
        bad.add(k.a);
        bad.add(k.b);
      }
      for (const [at, node] of this.bunnyNodes)
        node.rotation = bad.has(at) ? Math.sin(this.time * 18) * 0.12 : 0;
    }
  }

  resize(view: View) {
    const n = this.board.n;
    const lay = bunnyLayout(view, n);
    this.cell = lay.cell;
    this.first = lay.first;
    this.shelf?.resize(view);
    this.heading.position.set(lay.heading.x, lay.heading.y);
    this.heading.style.fontSize = view.upright ? 28 : 30;
    if (this.meadow) {
      this.heading.text = `Meadow ${this.meadow.id}`;
      this.hintTally.position.set(lay.tally.x, lay.tally.y);
    }
    this.hintButton.position.set(lay.hint.x, lay.hint.y);
    this.lampButton.position.set(lay.lamp.x, lay.lamp.y);
    const half = (n * lay.cell) / 2;
    const cx = lay.first.x + half - lay.cell / 2;
    const cy = lay.first.y + half - lay.cell / 2;
    const board = { left: cx - half, top: cy - half, right: cx + half, bottom: cy + half };
    const buttonsTop = Math.min(lay.hint.y, lay.lamp.y) - BUTTON.h / 2 - 16;
    drawGarden(
      this.garden,
      view,
      board,
      lay.heading.y,
      view.upright && buttonsTop - board.bottom > 60
        ? { left: 30, top: board.bottom + 36, right: view.w - 30, bottom: buttonsTop }
        : null,
    );
    this.cells.forEach((node, at) => {
      const p = this.cellCenter(at);
      node.position.set(p.x, p.y);
      node.hitArea = new Rectangle(-this.cell / 2, -this.cell / 2, this.cell, this.cell);
    });
    this.patternLayer.removeChildren().forEach((c) => c.destroy());
    if (!this.patternLayer.parent) this.root.addChildAt(this.patternLayer, 1);
    this.drawGround();
    for (const [at, node] of this.bunnyNodes) {
      node.destroy({ children: true });
      this.bunnyNodes.delete(at);
    }
    for (const at of this.bunnies) this.addBunny(at, false);
    this.draw();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    // This rung's tally is exactly what the player sees. Its manual hints and two-miss glow use the same count.
    return this.meadow ? null : this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.finished || this.finishIn >= 0 || (this.ctx.demo && this.meadow && this.time < 3)) return null;
    if (!this.play.visible) return this.shelf?.autoTouch() ?? null;
    const h = hintFor(this.board, this.bunnies);
    if (!h) return null;
    return { tap: { on: this.cells[h.cell] }, pause: 0.55 };
  }

  destroy() {
    this.play.destroy({ children: true });
    this.shelf?.destroy();
    if (!this.meadow) this.hintTally.destroy();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
