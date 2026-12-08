import { Container, Graphics, Rectangle, type Text } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { keepFlat } from '../../art/paperize';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missEvery, newTally, tally } from '../../progress/coach';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  distanceAt,
  markX,
  shadowLayout,
  turnArea,
  type Box,
  type RailRow,
  type ShadowLayout,
} from './layout';
import {
  GRID_H,
  GRID_W,
  MARKS,
  SPOTS,
  accepted,
  boardFor,
  boardKey,
  boardsPerRound,
  countsAsMiss,
  demoBoard,
  firstWrong,
  hintFor,
  hintLine,
  lampShift,
  lampsAt,
  litAt,
  missLine,
  nearestMark,
  part,
  partHeight,
  rulesOf,
  shadowHeight,
  sizeLine,
  slide,
  steppingAt,
  swap,
  tappedMark,
  turnCutout,
  type Arrangement,
  type Board,
  type Cutout,
  type Mark,
  type Placed,
  type Step,
  type Wrong,
} from './logic';
import { SHADE, CLOTH, PALE, lamp } from './common';

/** The size, miss and hint ids are computed in `voice.ts`; `voice.test.ts` checks each one the pools produce has a line. */
const line = (id: string) => id as LineId;

/** The board each level showed last, so the next round never repeats it. */
const lastBoard: Record<number, string | undefined> = {};

/** A cut-out, or a shadow part, standing on (x, baseY) at `u` units a square. */
function drawCutout(g: Graphics, { shape, w, h }: Cutout, x: number, baseY: number, u: number, fill: number) {
  const hw = (w * u) / 2;
  const top = baseY - h * u;
  if (shape === 'block') g.rect(x - hw, top, hw * 2, h * u);
  else if (shape === 'tent') g.poly([x - hw, baseY, x, top, x + hw, baseY]);
  else {
    const pts: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI - (Math.PI * i) / 24;
      pts.push(x + Math.cos(a) * hw, baseY - Math.sin(a) * h * u);
    }
    g.poly(pts);
  }
  g.fill(fill);
}

/** Dashes along a polyline, so the outline reads by line style and not by colour alone. */
function dashed(g: Graphics, pts: { x: number; y: number }[], on: number, off: number) {
  let left = on;
  let draw = true;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1];
    const b = pts[i];
    let span = Math.hypot(b.x - a.x, b.y - a.y);
    while (span > 1e-6) {
      const step = Math.min(left, span);
      const t = step / span;
      const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (draw) g.moveTo(a.x, a.y).lineTo(p.x, p.y);
      a = p;
      span -= step;
      left -= step;
      if (left <= 1e-6) {
        draw = !draw;
        left = draw ? on : off;
      }
    }
  }
}

function button(root: Container, run: () => void) {
  const node = new Container();
  const panel = new Graphics();
  const text = label('', 32);
  panel.eventMode = text.eventMode = 'none';
  node.addChild(panel, text);
  onTap(node, run);
  root.addChild(node);
  return { node, panel, text };
}

type Button = ReturnType<typeof button>;

function place(node: Container, { x, y, w, h }: Box) {
  node.position.set(x, y);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
}

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Graphics();
  private readonly screen = new Graphics();
  private readonly table = new Graphics();
  private readonly rows: Container[];
  private readonly handles: { node: Container; art: Graphics; drag: DragHandle }[];
  private readonly numbers: Text[][];
  private readonly sizes: Text[];
  private readonly diagnostics: Text[];
  private readonly chips: Container[];
  private selectedChip: number | null = null;
  private readonly helpButton: Button;
  private readonly lightButton: Button;
  private readonly boards: Board[];
  private readonly rejected = new Set<string>();
  private readonly counts = newTally();
  private readonly heard = new Set<string>();
  private at = 0;
  private arr: Arrangement;
  /** The lamp: always lit at levels 1, 6 and 7; at the dark levels, lit by Light until the next move. */
  private lit: boolean;
  /** Levels 6–7 play levels 1–2's rules (`rulesOf`), lit, with the school layout and a stepping handle. */
  private readonly rules: number;
  private readonly alwaysLit: boolean;
  private readonly school: boolean;
  private hint: Step | null = null;
  private hintedAt: string | null = null;
  private wrong: Wrong | null = null;
  /** A handle in the finger: its rail and how far from the lamp it is, so a lit shadow follows the slide. */
  private sliding: { rail: number; distance: number } | null = null;
  private windows = 0;
  private busy = false;
  /** Bumped by every touch, so a hint waiting behind a miss line never speaks over the player. */
  private speechTurn = 0;
  private handlePointer: number | null = null;
  private ignoreDrag = false;
  private view: View;
  private layout: ShadowLayout;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const { level } = ctx;
    this.rules = rulesOf(level);
    this.alwaysLit = litAt(level);
    this.school = steppingAt(level);
    this.layout = shadowLayout(this.view, this.school);
    if (ctx.demo) this.boards = [demoBoard(level)];
    else {
      this.boards = [];
      for (let i = 0; i < boardsPerRound(level); i++) {
        const board = boardFor(level, ctx.rng, lastBoard[level]);
        lastBoard[level] = boardKey(board.solution);
        this.boards.push(board);
      }
    }
    this.arr = this.boards[0].start;
    this.lit = this.alwaysLit;
    this.backdrop.eventMode = this.screen.eventMode = this.table.eventMode = 'none';
    this.root.addChild(this.backdrop, keepFlat(this.screen), this.table);
    this.rows = [0, 1, 2].map((rail) => {
      const row = new Container();
      onTap(row, (e) => {
        if (this.settling()) return;
        const x = this.root.toLocal(e.global).x;
        this.touch(rail);
        this.move(rail, nearestMark(distanceAt(this.layout.rails[rail], x)));
      });
      this.root.addChild(row);
      return row;
    });
    this.numbers = [0, 1, 2].map(() =>
      MARKS.map((mark) => {
        const t = label(String(mark), 22);
        t.eventMode = 'none';
        this.root.addChild(t);
        return t;
      }),
    );
    this.sizes = [0, 1, 2].map(() => {
      // 21 so the chip's size reads at about 10 px on a sideways phone (18 was 8.6 px).
      const t = label('', 21);
      t.eventMode = 'none';
      this.root.addChild(t);
      return t;
    });
    this.diagnostics = this.rows.map(() => {
      const text = label('', 21);
      text.eventMode = 'none';
      this.root.addChild(text);
      return text;
    });
    this.chips = this.rows.map((_, rail) => {
      const chip = new Container();
      onTap(chip, () => this.pickChip(rail));
      chip.visible = level === 4;
      this.root.addChild(chip);
      return chip;
    });
    ctx.listen(
      window,
      'pointercancel',
      (e) => {
        if ((e as PointerEvent).pointerId === this.handlePointer) this.ignoreDrag = true;
      },
      { capture: true },
    );
    this.handles = [0, 1, 2].map((rail) => {
      const node = new Container();
      const art = new Graphics();
      art.eventMode = 'none';
      node.addChild(art);
      this.root.addChild(node);
      let downX = 0;
      let spoke = false;
      node.on('pointerdown', (e) => {
        if (this.settling()) return;
        downX = this.root.toLocal(e.global).x;
        this.handlePointer = e.pointerId;
        this.ignoreDrag = false;
      });
      const drag = draggable(node, ctx.tw, {
        keepGrab: true,
        onPick: () => {
          spoke = this.touch(rail);
          sfx.pop(5);
        },
        onMove: (x) => {
          if (this.ignoreDrag) {
            node.position.set(drag.home.x, drag.home.y);
            return;
          }
          const r = this.layout.rails[rail];
          const at = Math.min(markX(r, 6), Math.max(markX(r, 2), x));
          node.position.set(at, r.row.y);
          this.sliding = { rail, distance: distanceAt(r, at) };
          if (this.alwaysLit) this.drawScreen();
        },
        onDrop: () => {
          const from = this.sliding;
          this.sliding = null;
          this.handlePointer = null;
          if (this.ignoreDrag) {
            this.render();
            return true;
          }
          const mark =
            from && !drag.tapped
              ? nearestMark(from.distance)
              : tappedMark(level, this.arr[rail].mark, distanceAt(this.layout.rails[rail], downX));
          if (drag.tapped && this.rules >= 3) {
            this.change(turnCutout(this.arr, rail));
            sfx.marimba(this.arr[rail].turned ? 4 : 6);
          } else if (mark !== this.arr[rail].mark) this.move(rail, mark);
          else {
            if (drag.tapped && !spoke) void this.ctx.say(line(sizeLine(this.arr[rail].cutout)));
            this.render();
          }
          return true;
        },
      });
      return { node, art, drag };
    });
    this.helpButton = button(this.root, () => this.askForHint());
    this.lightButton = button(this.root, () => this.light());
    this.helpButton.text.text = 'Help';
    this.lightButton.text.text = 'Light';
    this.lightButton.node.visible = !this.alwaysLit;
    ctx.stage.addChild(this.root);
    this.render();
  }

  private get board() {
    return this.boards[this.at];
  }

  start() {
    const { level } = this.ctx;
    const instruction = this.school
      ? 'shadow.start.school'
      : level === 1
        ? 'shadow.start.lit'
        : level === 2
          ? 'shadow.start.dark'
          : level === 3
            ? 'shadow.start.turn'
            : level === 4
              ? 'shadow.start.swap'
              : 'shadowtwo.start';
    void this.ctx.instruct(instruction);
  }

  /** The first touch of a rail's cut-out on a board says its size. */
  private touch(rail: number) {
    this.speechTurn++;
    const key = `${this.at}:${rail}:${sizeLine(this.arr[rail].cutout)}`;
    if (this.heard.has(key)) return false;
    this.heard.add(key);
    void this.ctx.say(line(sizeLine(this.arr[rail].cutout)));
    return true;
  }

  private settling() {
    return this.busy || this.handles.some(({ drag }) => drag.dragging);
  }

  private pickChip(rail: number) {
    if (this.settling()) return;
    const spoke = this.touch(rail);
    const selected = this.selectedChip;
    if (selected !== null && selected !== rail) {
      this.change(swap(this.arr, selected, rail));
      sfx.marimba(6);
      return;
    }
    this.selectedChip = selected === rail ? null : rail;
    if (!spoke) void this.ctx.say(line(sizeLine(this.arr[rail].cutout)));
    sfx.pop(5);
    this.render();
  }

  private change(arr: Arrangement) {
    this.arr = arr;
    this.selectedChip = null;
    this.dark();
    this.render();
  }

  /** A move puts the lamp out again at the dark levels, and clears the hint and the last explanation. */
  private dark() {
    this.lit = this.alwaysLit;
    this.hint = null;
    this.wrong = null;
  }

  /** Sliding is always free; nothing is refused. With the lamp lit the board finishes by itself when the shadow fills the outline. */
  private move(rail: number, mark: Mark) {
    if (this.busy) return;
    if (this.arr[rail].mark === mark) {
      this.render();
      return;
    }
    this.change(slide(this.arr, rail, mark));
    sfx.marimba(MARKS.indexOf(mark) * 2);
    if (this.alwaysLit && accepted(this.board, this.arr)) void this.win();
  }

  private key() {
    return `${this.at}:${boardKey(this.arr)}`;
  }

  /** Shows the next hint, counting it once until the arrangement changes. Null when every cut-out is in place. */
  private showHint(): Step | null {
    this.hint = hintFor(this.board, this.arr);
    if (!this.hint) return null;
    if (this.hint.kind === 'swap') this.selectedChip = null;
    if (this.hintedAt !== this.key()) {
      hinted(this.counts);
      this.hintedAt = this.key();
    }
    this.render();
    return this.hint;
  }

  /** The Help button, and the pause sheet's "show a hint". */
  askForHint() {
    if (this.settling()) return;
    this.speechTurn++;
    this.wrong = null;
    const hint = this.showHint();
    if (hint) void this.ctx.say(line(hintLine(this.board, hint)));
    else {
      this.render();
      void this.ctx.say('shadow.hint.done');
    }
  }

  /** Light checks a worked answer: the real shadow shows over the outline, and a wrong one names its first rail. */
  private light() {
    if (this.settling() || this.alwaysLit) return;
    this.speechTurn++;
    this.selectedChip = null;
    this.lit = true;
    if (accepted(this.board, this.arr)) {
      void this.win();
      return;
    }
    const wrong = firstWrong(this.board, this.arr);
    if (!wrong) return;
    // One miss per distinct wrong arrangement; the same one lit again replays the explanation, free.
    const first = countsAsMiss(this.rejected, this.at, this.arr);
    const due = first && missEvery(this.counts);
    if (first) sfx.boing();
    this.wrong = wrong;
    this.hint = null;
    this.render();
    const turn = this.speechTurn;
    void this.ctx.say(line(missLine(wrong, this.ctx.level))).then(() => {
      if (!due || !this.ctx.alive || turn !== this.speechTurn) return;
      const hint = this.showHint();
      if (hint) void this.ctx.say(line(hintLine(this.board, hint)));
    });
  }

  /** The shadow fills the outline: the lamp glows and the skyline's windows light one part at a time. */
  private async win() {
    const { ctx } = this;
    this.busy = true;
    this.lit = true;
    this.hint = null;
    this.wrong = null;
    this.render();
    for (let rail = 0; rail < 3; rail++) {
      await ctx.tw.wait(0.3);
      if (!ctx.alive) return;
      this.windows = rail + 1;
      sfx.bell(4 + rail * 2);
      this.drawScreen();
    }
    await ctx.tw.wait(0.5);
    if (!ctx.alive) return;
    if (this.at < this.boards.length - 1) {
      this.at++;
      this.arr = this.board.start;
      this.windows = 0;
      this.hintedAt = null;
      this.lit = this.alwaysLit;
      this.busy = false;
      this.render();
      void ctx.say('shadow.next');
      return;
    }
    await ctx.say(ctx.level === 5 ? 'shadowtwo.done' : 'shadow.done');
    if (ctx.alive) ctx.finish(tally(this.counts));
  }

  /** What stands on each rail right now, a handle in the finger at its true distance. */
  private standing(): Placed[] {
    return this.arr.map((p, rail) =>
      this.sliding?.rail === rail ? { ...p, mark: this.sliding.distance } : p,
    );
  }

  private drawScreen() {
    const g = this.screen.clear();
    const { screen, sq } = this.layout;
    const x0 = screen.x - screen.w / 2;
    const y0 = screen.y + screen.h / 2;
    const px = (x: number) => x0 + x * sq;
    const py = (h: number) => y0 - h * sq;
    // The cloth's paper card is drawn on the backdrop; this layer stays flat so shadows match the dashed outline exactly.
    g.rect(x0, py(GRID_H), screen.w, screen.h).fill(CLOTH);
    if (this.hint) {
      const solved = this.board.solution[this.hint.rail];
      const want = part(solved);
      // With two lamps the part's two shadows sit `spread` squares to each side of its spot.
      const spread = this.ctx.level === 5 ? lampShift(solved.mark) : 0;
      const left = SPOTS[this.hint.rail] - spread - want.w / 2;
      g.rect(px(left), py(want.h), (want.w + spread * 2) * sq, want.h * sq).fill({
        color: swatch.yellow.fill,
        alpha: 0.45,
      });
    }
    const now = this.standing();
    const sides = lampsAt(this.ctx.level);
    const two = sides.length > 1;
    /** Height at `x` of the arrangement's shadow from each lamp: [dark core, whole shadow]. One lamp: both the same. */
    const heights = (arr: Arrangement, x: number) => {
      const hs = sides.map((side) => Math.max(...arr.map((p, rail) => partHeight(p, rail, x, side))));
      return [Math.min(...hs), Math.max(...hs)] as const;
    };
    if (this.lit && !two)
      now.forEach((p, rail) => {
        const { shape, w, h } = part(p);
        drawCutout(g, { shape, w, h }, px(SPOTS[rail]), y0, sq, SHADE);
      });
    if (this.lit && two) this.drawTwoShadows(g, (x) => heights(now, x), px, py);
    for (let i = 0; i <= GRID_W; i++)
      g.moveTo(px(i), py(0))
        .lineTo(px(i), py(GRID_H))
        .stroke({
          color: this.lit ? swatch.white.line : ink,
          width: i % 6 ? 1 : 2.5,
          alpha: i % 6 ? 0.28 : 0.55,
        });
    for (let i = 0; i <= GRID_H; i++)
      g.moveTo(px(0), py(i))
        .lineTo(px(GRID_W), py(i))
        .stroke({
          color: this.lit ? swatch.white.line : ink,
          width: i % 6 ? 1 : 2.5,
          alpha: i % 6 ? 0.28 : 0.55,
        });
    for (const spot of SPOTS)
      g.poly([px(spot) - 7, y0 + 12, px(spot), y0 + 2, px(spot) + 7, y0 + 12]).fill(wood.line);

    const wantBoth = (x: number) => heights(this.board.solution, x);
    const want = (x: number) => (two ? wantBoth(x)[1] : shadowHeight(this.board.solution, x));
    if (this.lit && this.wrong) {
      // Judged on the whole shadow, and with two lamps on the dark core as well.
      for (const edge of two ? [1, 0] : [1]) {
        const got = (x: number) => heights(now, x)[edge];
        const goal = (x: number) => wantBoth(x)[edge];
        // Shadow outside the outline: upright strokes. Outline left uncovered: level strokes. Hatching as well as colour.
        // A stroke with no new path would redraw the last shape, so each group strokes only what it added.
        let strokes = 0;
        for (let x = 0.25; x < GRID_W; x += 0.5)
          if (got(x) > goal(x) + 1e-6) {
            g.moveTo(px(x), py(goal(x))).lineTo(px(x), py(got(x)));
            strokes++;
          }
        if (strokes) g.stroke({ color: swatch.orange.fill, width: 3 });
        strokes = 0;
        for (let h = 0.25; h < GRID_H; h += 0.5) {
          let from: number | null = null;
          for (let i = 0; i <= GRID_W * 8; i++) {
            const x = i / 8;
            const open = i < GRID_W * 8 && got(x) < h && h < goal(x);
            if (open && from === null) from = x;
            if (!open && from !== null) {
              g.moveTo(px(from), py(h)).lineTo(px(x), py(h));
              strokes++;
              from = null;
            }
          }
        }
        if (strokes) g.stroke({ color: swatch.blue.line, width: 3 });
      }
    }
    const pts = [{ x: px(0), y: py(0) }];
    for (let i = 0; i <= GRID_W * 32; i++)
      pts.push({ x: px(i / 32), y: py(want(Math.min(GRID_W - 1e-9, i / 32))) });
    pts.push({ x: px(GRID_W), y: py(0) });
    // A pale edge under the dark dashes keeps the outline readable over cloth and shadow alike.
    dashed(g, pts, 12, 8);
    g.stroke({ color: CLOTH, width: 8, cap: 'round' });
    dashed(g, pts, 12, 8);
    g.stroke({ color: ink, width: 4, cap: 'round' });
    if (two) {
      // The dark core's edge: a dotted line inside the dashed one, drawn only where both lamps are blocked.
      const runs: { x: number; y: number }[][] = [];
      let run: { x: number; y: number }[] | null = null;
      for (let i = 0; i <= GRID_W * 32; i++) {
        const x = Math.min(GRID_W - 1e-9, i / 32);
        const core = wantBoth(x)[0];
        if (core > 1e-6) {
          if (!run) runs.push((run = [{ x: px(x), y: py(0) }]));
          run.push({ x: px(x), y: py(core) });
        } else if (run) {
          run.push({ x: px(x), y: py(0) });
          run = null;
        }
      }
      for (const dots of runs) dashed(g, dots, 0.1, 9);
      if (runs.length) g.stroke({ color: CLOTH, width: 9, cap: 'round' });
      for (const dots of runs) dashed(g, dots, 0.1, 9);
      if (runs.length) g.stroke({ color: ink, width: 5, cap: 'round' });
    }
    for (let rail = 0; rail < this.windows; rail++) {
      const { h } = part(this.board.solution[rail]);
      const s = Math.max(0.3, Math.min(0.8, h * 0.14)) * sq;
      g.rect(px(SPOTS[rail]) - s / 2, py(h * 0.4) - s / 2, s, s).fill(swatch.yellow.fill);
    }
  }

  /**
   * Two lamps' shadow: the pale half-shadow where one lamp is blocked, hatched on the diagonal so it reads apart from
   * the dark core without colour, then the dark core where both are.
   */
  private drawTwoShadows(
    g: Graphics,
    at: (x: number) => readonly [number, number],
    px: (x: number) => number,
    py: (h: number) => number,
  ) {
    const steps = GRID_W * 32;
    const xs = Array.from({ length: steps + 1 }, (_, i) => Math.min(GRID_W - 1e-9, i / 32));
    const hs = xs.map(at);
    const region = (edge: 0 | 1) => [
      px(0),
      py(0),
      ...xs.flatMap((x, i) => [px(x), py(hs[i][edge])]),
      px(GRID_W),
      py(0),
    ];
    g.poly(region(1)).fill(PALE);
    // Hatching: lines rising to the right every half square, kept to where only one lamp is blocked.
    let strokes = 0;
    for (let c = -GRID_H; c < GRID_W; c += 0.5) {
      let from: number | null = null;
      for (let i = 0; i <= GRID_H * 16; i++) {
        const h = i / 16;
        const x = c + h;
        const k = Math.round(x * 32);
        const open = k >= 0 && k <= steps && i < GRID_H * 16 && hs[k][0] < h && h < hs[k][1];
        if (open && from === null) from = h;
        if (!open && from !== null) {
          g.moveTo(px(c + from), py(from)).lineTo(px(c + h), py(h));
          strokes++;
          from = null;
        }
      }
    }
    if (strokes) g.stroke({ color: SHADE, width: 2, alpha: 0.7 });
    g.poly(region(0)).fill(SHADE);
  }

  /** Where a rail's table line and mark numbers sit under its handle. */
  private railLine(r: RailRow) {
    return this.layout.upright
      ? { y: r.row.y + 16, numbers: r.row.y + 42 }
      : { y: r.row.y + 34, numbers: r.row.y + 58 };
  }

  private render() {
    this.layout = shadowLayout(this.view, this.school);
    const { layout } = this;
    const { screen, sq } = layout;
    this.backdrop
      .clear()
      .rect(0, 0, this.view.w, this.view.h)
      .fill(swatch.lavender.light)
      .roundRect(
        screen.x - screen.w / 2 - 8,
        screen.y + screen.h / 2 - GRID_H * sq - 8,
        screen.w + 16,
        screen.h + 16,
        10,
      )
      .fill(CLOTH)
      .stroke({ color: wood.line, width: 4 });
    this.drawScreen();
    const g = this.table.clear();
    const u = layout.upright ? 22 : 18;
    layout.rails.forEach((r, rail) => {
      const { row, chip } = r;
      const pointed = this.hint?.rail === rail;
      const broken = this.wrong?.rail === rail;
      const color = broken ? swatch.coral : pointed ? swatch.yellow : swatch.white;
      g.roundRect(row.x - row.w / 2 + 2, row.y - row.h / 2 + 2, row.w - 4, row.h - 4, 18)
        .fill(broken || pointed ? color.light : swatch.white.fill)
        .stroke({ color: color.line, width: broken || pointed ? 5 : 3 });
      const at = this.railLine(r);
      g.moveTo(r.lampX, at.y).lineTo(r.screenX, at.y).stroke({ color: wood.line, width: 5, cap: 'round' });
      g.roundRect(r.screenX - 4, at.y - 50, 8, 56, 3).fill(swatch.lavender.line);
      if (this.ctx.level === 5) {
        // Two lamps side by side, smaller, so the pair fits where the single lamp stands.
        // Sideways the chip ends right at the rail's start, so the pair stands just inside the rail there.
        const [a, b] = layout.upright ? [-9, 9] : [5, 19];
        lamp(g, r.lampX + a, at.y - 10, 0.6, this.lit);
        lamp(g, r.lampX + b, at.y - 10, 0.6, this.lit);
      } else lamp(g, r.lampX, at.y - 12, 0.8, this.lit);
      MARKS.forEach((mark, i) => {
        const x = markX(r, mark);
        const target = pointed && this.hint?.kind === 'mark' && this.hint.mark === mark;
        if (this.rules >= 3) {
          g.moveTo(x, at.y)
            .lineTo(x, at.numbers - 10)
            .stroke({ color: wood.line, width: 2 });
          g.circle(x, at.numbers, target ? 13 : 11)
            .fill(target ? swatch.yellow.fill : swatch.white.fill)
            .stroke({ color: wood.line, width: 2 });
        } else {
          g.circle(x, at.y, target ? 12 : 7)
            .fill(target ? swatch.yellow.fill : wood.fill)
            .stroke({ color: wood.line, width: 3 });
        }
        this.numbers[rail][i].position.set(x, at.numbers);
      });
      const { cutout, turned } = this.arr[rail];
      const swapHint = this.hint?.kind === 'swap' && (pointed || this.hint.from === rail);
      const selected = this.selectedChip === rail;
      const chipColor = selected ? swatch.lavender : swapHint ? swatch.yellow : swatch.peach;
      g.roundRect(chip.x - chip.w / 2, chip.y - chip.h / 2, chip.w, chip.h, 12)
        .fill(chipColor.light)
        .stroke({
          color: swapHint ? swatch.yellow.line : chipColor.line,
          width: selected || swapHint ? 5 : 2,
        });
      drawCutout(g, cutout, chip.x, chip.y + 6, 13, swatch.coral.line);
      this.sizes[rail].text = `${cutout.w} × ${cutout.h}`;
      this.sizes[rail].position.set(chip.x, chip.y + chip.h / 2 - 13);
      place(this.chips[rail], chip);

      const diagnostic = this.diagnostics[rail];
      diagnostic.visible = (broken && this.rules >= 3) || (pointed && this.hint?.kind === 'swap');
      diagnostic.position.set((markX(r, 6) + r.handle.w / 2 + r.screenX) / 2, row.y);
      if (diagnostic.visible && this.wrong) {
        const got = part(this.wrong.placed);
        const { want, fault } = this.wrong;
        diagnostic.text =
          fault === 'shape'
            ? `${got.shape} → ${want.shape}`
            : fault === 'wide' || fault === 'narrow'
              ? `Width ${got.w} → ${want.w}`
              : `Height ${got.h} → ${want.h}`;
      } else if (diagnostic.visible) {
        const { w, h } = part(this.board.solution[rail]);
        diagnostic.text = `Outline ${w} × ${h}`;
      }

      const handle = this.handles[rail];
      place(this.rows[rail], row);
      // At turning levels the handle takes taps above the numbered marks. The row takes the taps on the numbers.
      const touch =
        this.rules >= 3
          ? turnArea(r, layout.upright)
          : { x: -r.handle.w / 2, y: -r.handle.h / 2, ...r.handle };
      handle.node.hitArea = new Rectangle(touch.x, touch.y, touch.w, touch.h);
      handle.drag.enabled = !this.busy;
      const center = markX(r, this.arr[rail].mark);
      handle.drag.home.x = center;
      handle.drag.home.y = row.y;
      if (!handle.drag.dragging || this.ignoreDrag) handle.node.position.set(center, row.y);
      const base = at.y - row.y;
      const a = handle.art.clear();
      if (pointed && this.hint?.kind === 'turn')
        a.roundRect(-r.handle.w / 2 + 4, -r.handle.h / 2 + 4, r.handle.w - 8, r.handle.h - 8, 14)
          .fill({ color: swatch.yellow.fill, alpha: 0.32 })
          .stroke({ color: swatch.yellow.line, width: 3 });
      a.rect(-2, base - 6, 4, 6).fill(wood.line);
      const width = cutout.w / (turned ? 2 : 1);
      drawCutout(a, { ...cutout, w: width }, 0, base - 6, u, swatch.coral.line);
      // The chip shows the original dimensions; the handle squares compress across the turned face.
      for (let i = 1; i < cutout.w; i++) {
        const x = (i / cutout.w - 0.5) * width * u;
        a.moveTo(x, base - 6).lineTo(x, base - 6 - cutout.h * u);
      }
      for (let i = 1; i < cutout.h; i++)
        a.moveTo((-width / 2) * u, base - 6 - i * u).lineTo((width / 2) * u, base - 6 - i * u);
      if (cutout.w + cutout.h > 2) a.stroke({ color: swatch.coral.light, width: 2 });
    });
    for (const [control, at, main] of [
      [this.helpButton, layout.help, false],
      [this.lightButton, layout.light, true],
    ] as const) {
      place(control.node, at);
      const color = main ? swatch.yellow : swatch.white;
      control.panel
        .clear()
        .roundRect(-at.w / 2 + 4, -at.h / 2 + 4, at.w - 8, at.h - 8, 22)
        .fill(main ? color.light : color.fill)
        .stroke({ color: color.line, width: main ? 5 : 3 });
      control.node.alpha = this.busy ? 0.55 : 1;
    }
  }

  update() {}

  resize(view: View) {
    if (this.handlePointer !== null) {
      this.ignoreDrag = true;
      this.sliding = null;
    }
    this.view = view;
    this.render();
  }

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.handles.some((h) => h.drag.dragging)) return null;
    const next = hintFor(this.board, this.arr);
    if (!next) return this.alwaysLit ? null : { tap: { on: this.lightButton.node } };
    if (next.kind === 'turn') return { tap: { on: this.handles[next.rail].node } };
    if (next.kind === 'swap') {
      const selected = this.selectedChip;
      if (selected === next.from) return { tap: { on: this.chips[next.rail] } };
      if (selected === next.rail) return { tap: { on: this.chips[next.from] } };
      return { tap: { on: this.chips[selected ?? next.from] } };
    }
    const r = this.layout.rails[next.rail];
    return {
      drag: { on: this.handles[next.rail].node },
      to: { on: this.rows[next.rail], x: markX(r, next.mark) - r.row.x },
      lift: 0,
    };
  }

  destroy() {
    for (const { drag } of this.handles) drag.destroy();
    this.root.destroy({ children: true });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Round(ctx);
