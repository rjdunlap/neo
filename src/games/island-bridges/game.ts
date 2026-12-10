import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { cream, ink, swatch, toward, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { HeldDirection, idle, type CouchControls } from '../../engine/controller';
import { onTap } from '../../engine/input';
import { clampSlide } from '../../engine/slide';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { toolFace } from '../../art/tool-icons';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import type { LineId } from '../../content/voice-script';
import { courseMinimum, courseSeas, isBridgeCourse } from './course';
import {
  canAdd,
  directionOf,
  edgeToward,
  focusPath,
  hintFor,
  inWindow,
  isSolved,
  islandToward,
  makePuzzles,
  MOLECULE_SEAS,
  moleculePuzzle,
  otherEnd,
  planFor,
  planksAt,
  slideToShow,
  edgeAt,
  headStart,
  trouble,
  touchLayout,
  waterOf,
  type ElementSymbol,
  type Slot,
  type BridgePlan,
  type Forced,
  type Hint,
  type Puzzle,
  type SeaWindow,
} from './logic';
import { SEA, SEA_LINE, SAND, SAND_LINE } from './common';

const DONE_FILL = 0xcdeccb;
const DONE_LINE = 0x4a9a35;

/** Subtle ball-and-stick palette tints for molecule seas; `ink` contrast stays readable at 64 and 86 units. */
const ATOM_STYLE: Record<ElementSymbol, { fill: number; accent: number }> = {
  H: { fill: swatch.white.light, accent: swatch.white.line },
  O: { fill: swatch.red.light, accent: toward(swatch.red.line, 0xffffff, 0.25) },
  N: { fill: swatch.blue.light, accent: swatch.blue.line },
  C: { fill: toward(0xf0ece4, ink, 0.18), accent: toward(ink, 0xffffff, 0.35) },
};

type Mode = 'move' | 'add' | 'remove';
/** A finger has to travel this far on a sliding sea before the touch is a slide and not a tap. */
const SLIDE = 14;

const FORCED_LINE: Record<Forced, LineId> = {
  full: 'bridges.hint-full',
  'last-way': 'bridges.hint-last-way',
  'every-way': 'bridges.hint-every-way',
};

class IslandBridges implements Game {
  readonly plan: BridgePlan;
  index = -1;
  misses = 0;
  hints = 0;
  /** Planks beyond each sea's answer, added up: the couch face-off score (lower is better). */
  excess = 0;
  busy = true;
  finished = false;
  puzzle!: Puzzle;
  /** Planks on every edge, 0 to 2. */
  planks: number[] = [];
  /** The island the highlight is on. */
  focus = 0;
  /** `move`: the stick moves the highlight. `add` / `remove`: it lays or takes off a plank toward the island it points at. */
  mode: Mode = 'move';
  /** Planks laid on this sea, taken off again or not: every plank laid counts, taking one off does not. */
  entries = 0;
  hinted: Hint | null = null;

  /** Touch play (every play outside the couch): tap the water between two islands to lay a plank. Couch play drives the same sea with a controller. */
  touch: boolean;
  readonly tapLayer = new Graphics();
  readonly touchLayer = new Container();
  /** The buttons' targets, in stage units, and the hit area standing over each. */
  slots: Slot[] = [];
  slotNodes: Container[] = [];
  private pressed: { slot: number; until: number } | null = null;
  /** Touch play: the Take off switch is on, so a tap on a bridge lifts a plank instead of laying one. */
  taking = false;
  private readonly buttons = new Graphics();
  private readonly buttonText = new Container();
  /**
   * An upright phone's big seas (9 × 9 and 11 × 11) slide in a window at a thumb-sized square: the window, how far the sea
   * has slid, and the finger on it (where it began, what the sea had slid, the water under it, whether it became a slide).
   */
  win: SeaWindow | null = null;
  slid = { x: 0, y: 0 };
  private drag: {
    id: number;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    edge: number | null;
    moved: boolean;
  } | null = null;
  private readonly clipMask = new Graphics();
  private readonly frame = new Graphics();
  private readonly slideNote = label('', 20, ink, '500');

  private readonly puzzles: Puzzle[];
  private readonly board = new Container();
  private readonly water = new Graphics();
  private readonly bridges = new Graphics();
  private readonly islands = new Container();
  private readonly glow = new Graphics();
  private readonly tally = label('', 26, ink, '500');
  private numbers: Container[] = [];
  banner: string | null = null;
  private cell = 60;
  /** The sea's corner before any sliding. */
  private origin = { x: 0, y: 0 };
  private frameDirty = true;
  private clock = 0;
  private view: View;
  private dirty = true;
  private readonly held = new HeldDirection();
  private botWait = 0.8;
  private told = { cross: false };
  /** School: the red-island line, said the first time an island turns red in a round. */
  private troubleSaid = false;
  /** Couch challenge course: fixed seas in a row. Null in ordinary play, where seas are drawn from the seed. */
  private readonly course: { minimum: number } | null;
  private done: number[] = [];
  /** Planks already spent on the sea we are resuming, so leaving and coming back cannot erase them. */
  private carry = 0;
  private assisted = false;
  private spoken = false;
  private settled = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    const run = ctx.couch?.course;
    if (run && isBridgeCourse(run.id)) {
      this.puzzles = courseSeas(run.id);
      this.course = { minimum: courseMinimum(run.id) };
      this.index = run.resume.board - 1;
      this.done = run.resume.done.slice();
      this.carry = run.resume.attempts;
      this.assisted = run.resume.assisted;
    } else {
      this.puzzles =
        ctx.demo && this.plan.molecules
          ? [moleculePuzzle(MOLECULE_SEAS[0])]
          : makePuzzles(this.plan, ctx.rng);
      this.course = null;
    }
    for (const part of [this.board, this.water, this.bridges, this.islands, this.glow, this.tally])
      part.eventMode = 'none';
    this.board.addChild(this.water, this.bridges, this.islands, this.glow);
    ctx.stage.addChild(this.board, this.tally);
    this.touch = !ctx.couch;
    if (this.touch) {
      // A layer over the sea works out which stretch of water a finger touched, so a tap never depends on a drawing's own hit area.
      // On a sea that slides, a touch waits for the finger to lift (a tap) or to travel (a slide); the water under it lights at once.
      onTap(this.tapLayer, (e) => (this.win ? this.seaDown(e) : this.tapSea(e.global.x, e.global.y)), {
        cooldown: 60,
      });
      this.tapLayer.on('globalpointermove', this.seaMove);
      this.tapLayer.on('pointerup', this.seaUp);
      this.tapLayer.on('pointerupoutside', this.seaUp);
      this.tapLayer.on('pointercancel', this.seaCancel);
      this.tapLayer.cursor = 'pointer';
      for (const part of [this.buttons, this.buttonText, this.clipMask, this.frame, this.slideNote])
        part.eventMode = 'none';
      this.slideNote.anchor.set(0, 0.5);
      ctx.stage.addChild(
        this.clipMask,
        this.frame,
        this.slideNote,
        this.buttons,
        this.buttonText,
        this.tapLayer,
        this.touchLayer,
      );
    }
  }

  get layout() {
    return this.puzzle.layout;
  }

  start() {
    void this.next();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Layout and drawing                                                                            */
  /* -------------------------------------------------------------------------------------------- */

  resize(v: View) {
    this.view = v;
    if (!this.puzzle) return;
    const size = this.puzzle.size;
    if (this.touch) return this.resizeTouch(v);
    this.windowOff();
    // The controller reminder covers the bottom of the screen for the first ten seconds, so the sea stays above it.
    this.cell = Math.max(40, Math.min(76, Math.floor((v.h - 100 - 200) / size)));
    const w = size * this.cell,
      left = Math.max(160, (v.w - w - 300) / 2);
    this.board.position.set(left, 104);
    this.tally.anchor.set(0, 0.5);
    this.tally.position.set(left + w + 44, 128);
    this.layoutNumbers();
    this.dirty = true;
  }

  /**
   * Touch layout (`touchLayout`): three buttons beside or under the sea; every cell and button at least 64 for grown-ups, 100
   * at school. On an upright phone a grown-up's big sea slides in a window at 86-unit squares and a drag moves it.
   */
  private resizeTouch(v: View) {
    const size = this.puzzle.size,
      fit = touchLayout(size, v.w, v.h, this.ctx.band === 'school');
    this.cell = fit.cell;
    this.slots = fit.slots;
    this.origin = { x: fit.x, y: fit.y };
    this.tally.anchor.set(fit.tally.ax, fit.tally.ay);
    this.tally.position.set(fit.tally.x, fit.tally.y);
    this.drag = null;
    const w = size * this.cell,
      win = fit.window;
    if (win) {
      this.win = win;
      this.slid = clampSlide(this.slid.x, this.slid.y, win.maxX, win.maxY);
      this.clipMask.clear().roundRect(win.x, win.y, win.w, win.h, 22).fill(0xffffff);
      this.board.mask = this.clipMask;
      this.slideNote.text = 'Drag the sea to slide it';
      this.slideNote.position.set(fit.note.x, fit.note.y);
      this.slideNote.visible = true;
      this.frame.visible = true;
      this.tapLayer.clear().rect(0, 0, win.w, win.h).fill({ color: 0xffffff, alpha: 0.001 });
      this.tapLayer.hitArea = new Rectangle(0, 0, win.w, win.h);
      this.tapLayer.position.set(win.x, win.y);
    } else {
      this.windowOff();
      this.tapLayer.clear().rect(0, 0, w, w).fill({ color: 0xffffff, alpha: 0.001 });
      this.tapLayer.hitArea = new Rectangle(0, 0, w, w);
      this.tapLayer.position.set(fit.x, fit.y);
    }
    this.placeBoard();
    for (const node of this.touchLayer.removeChildren()) node.destroy();
    this.slotNodes = this.slots.map((slot, k) => {
      const node = new Container();
      node.position.set(slot.x, slot.y);
      node.hitArea = new Rectangle(0, 0, slot.w, slot.h);
      onTap(node, () => this.tapSlot(k), { cooldown: 60 });
      this.touchLayer.addChild(node);
      return node;
    });
    this.layoutNumbers();
    this.dirty = true;
    this.paintButtons();
  }

  /** The whole sea shows (or a controller plays): no window, nothing slid. */
  private windowOff() {
    this.win = null;
    this.drag = null;
    this.slid = { x: 0, y: 0 };
    this.board.mask = null;
    // A mask let go draws as an ordinary shape again, so it is emptied.
    this.clipMask.clear();
    this.frame.visible = false;
    this.slideNote.visible = false;
  }

  /** The sea sits at its corner, moved by however far it has slid. */
  private placeBoard() {
    this.board.position.set(this.origin.x - this.slid.x, this.origin.y - this.slid.y);
    this.frameDirty = true;
  }

  /** Slide the sea to `x`, `y`, kept inside what there is to see. */
  setSlide(x: number, y: number) {
    const win = this.win;
    if (!win) return;
    this.slid = clampSlide(x, y, win.maxX, win.maxY);
    this.placeBoard();
  }

  /** Slide so that a bridge's water is in view: a hint that rings something off the window would be no hint at all. */
  private showEdge(edge: number) {
    if (!this.win || !this.touch) return;
    const at = waterOf(this.layout, this.cell, edge);
    if (inWindow(this.win, this.slid, at.x, at.y, this.cell)) return;
    const to = slideToShow(this.win, at.x, at.y);
    this.setSlide(to.x, to.y);
  }

  /** The window's rim, with an arrow on each side that has more sea beyond it. */
  private paintFrame() {
    this.frameDirty = false;
    const g = this.frame.clear(),
      win = this.win;
    if (!win) return;
    const { x, y, w, h } = win,
      line = this.taking ? swatch.red.line : SEA_LINE;
    g.roundRect(x, y, w, h, 22).stroke({ width: 6, color: line });
    const tri = (cx: number, cy: number, dx: number, dy: number) =>
      g
        .circle(cx, cy, 20)
        .fill({ color: 0xffffff, alpha: 0.85 })
        .poly([
          cx + dx * 10 - dy * 11,
          cy + dy * 10 + dx * 11,
          cx + dx * 10 + dy * 11,
          cy + dy * 10 - dx * 11,
          cx - dx * 10,
          cy - dy * 10,
        ])
        .fill(swatch.orange.line);
    if (this.slid.x > 1) tri(x + 24, y + h / 2, 1, 0);
    if (this.slid.x < win.maxX - 1) tri(x + w - 24, y + h / 2, -1, 0);
    if (this.slid.y > 1) tri(x + w / 2, y + 24, 0, 1);
    if (this.slid.y < win.maxY - 1) tri(x + w / 2, y + h - 24, 0, -1);
  }

  /** Hint and Start over, each a tile that sinks while it is pressed. */
  private paintButtons() {
    const g = this.buttons.clear();
    this.buttonText.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.slots.forEach((s, k) => {
      const down = this.pressed?.slot === k && this.clock < this.pressed.until ? 3 : 0;
      const sw = s.kind === 'take' ? swatch.red : s.kind === 'hint' ? swatch.blue : swatch.teal;
      const text =
        s.kind === 'take'
          ? this.taking
            ? 'Take off: on'
            : 'Take off'
          : s.kind === 'hint'
            ? 'Hint'
            : 'Start over';
      g.roundRect(s.x, s.y + 4, s.w, s.h, 14).fill(sw.line);
      g.roundRect(s.x, s.y + down, s.w, s.h, 14)
        .fill(s.kind === 'take' && this.taking ? sw.fill : sw.light)
        .stroke({ width: 3, color: sw.line });
      if (s.kind !== 'take') {
        // Hint and Start over carry their cut-paper picture (light bulb, arrow coming round) with the word.
        const f = toolFace(s.kind, text, s.w, s.h);
        f.position.set(s.x + s.w / 2, s.y + s.h / 2 + down);
        this.buttonText.addChild(f);
        return;
      }
      let t = label(text, 22, ink);
      // A narrow button (sideways phone) breaks its words onto two lines rather than shrinking them past reading.
      if (t.width > s.w - 14 && text.includes(' ')) {
        t.destroy();
        t = label(text.replace(' ', '\n'), 22, ink);
      }
      if (t.width > s.w - 14) t.scale.set((s.w - 14) / t.width);
      t.position.set(s.x + s.w / 2, s.y + s.h / 2 + down);
      this.buttonText.addChild(t);
    });
  }

  private at(i: number) {
    const il = this.layout.islands[i];
    return { x: il.c * this.cell + this.cell / 2, y: il.r * this.cell + this.cell / 2 };
  }

  private buildNumbers() {
    this.islands.removeChildren().forEach((c) => c.destroy({ children: true }));
    const mol = this.puzzle.molecule;
    this.numbers = this.layout.islands.map((il, i) => {
      const box = new Container();
      box.eventMode = 'none';
      if (mol) {
        box.addChild(label(mol.symbols[i], 20, ink), label(String(il.n), 20, ink));
      } else {
        box.addChild(label(String(il.n), 30, ink));
      }
      this.islands.addChild(box);
      return box;
    });
  }

  private layoutNumbers() {
    // Two digits (up to 12 on a three-plank sea) a little smaller, so they sit inside the island;
    // molecule islands stack the element symbol above the bond number rather than side-by-side (`C4`).
    const mol = this.puzzle.molecule;
    this.numbers.forEach((box, i) => {
      const p = this.at(i);
      box.position.set(p.x, p.y);
      if (mol) {
        const [sym, num] = box.children as ReturnType<typeof label>[];
        sym.style.fontSize = Math.round(this.cell * 0.24);
        sym.position.set(0, -0.14 * this.cell);
        num.style.fontSize = Math.round(this.cell * 0.28);
        num.position.set(0, 0.16 * this.cell);
      } else {
        const [num] = box.children as ReturnType<typeof label>[];
        num.style.fontSize = Math.round(this.cell * (this.layout.islands[i].n >= 10 ? 0.38 : 0.46));
        num.position.set(0, 1);
      }
    });
  }

  /** The sea, the bridges and the islands, redrawn when anything changes. */
  private paint() {
    this.dirty = false;
    const size = this.puzzle.size,
      cell = this.cell,
      w = size * cell,
      rad = cell * 0.38;
    const wet = this.water.clear();
    wet
      .roundRect(-16, -16, w + 32, w + 32, 22)
      .fill(SEA)
      .stroke({ width: 6, color: this.taking ? swatch.red.line : SEA_LINE });
    for (let k = 0; k < size * 2; k++)
      wet
        .moveTo((k * 83) % w, (k * 47 + 13) % w)
        .lineTo(((k * 83) % w) + 22, (k * 47 + 13) % w)
        .stroke({ width: 3, color: 0xffffff, alpha: 0.5, cap: 'round' });
    const g = this.bridges.clear();
    this.layout.edges.forEach((e, k) => {
      const n = this.planks[k];
      if (!n) {
        // By touch, the water between two islands that face each other shows where a plank could go.
        if (this.touch) this.guide(g, e, cell);
        return;
      }
      // One plank on the line, two either side of it, three (level 7) a little apart and thinner so each reads as its own.
      const a = this.at(e.a),
        b = this.at(e.b),
        horizontal = e.dir === 'h',
        off = n === 3 ? cell * 0.15 : n === 2 ? cell * 0.11 : 0;
      const thin = n === 3 ? 0.75 : 1;
      for (const side of n === 3 ? [-1, 0, 1] : n === 2 ? [-1, 1] : [0]) {
        const dx = horizontal ? 0 : side * off,
          dy = horizontal ? side * off : 0;
        g.moveTo(a.x + dx, a.y + dy)
          .lineTo(b.x + dx, b.y + dy)
          .stroke({ width: cell * 0.12 * thin, color: wood.line, cap: 'butt' });
        g.moveTo(a.x + dx, a.y + dy)
          .lineTo(b.x + dx, b.y + dy)
          .stroke({ width: cell * 0.07 * thin, color: wood.light, cap: 'butt' });
      }
    });
    const bad = new Set(trouble(this.layout, this.planks));
    const mol = this.puzzle.molecule;
    this.layout.islands.forEach((il, i) => {
      const p = this.at(i),
        have = planksAt(this.layout, this.planks, i),
        done = have === il.n,
        atom = mol ? ATOM_STYLE[mol.symbols[i]] : null;
      g.circle(p.x, p.y, rad)
        .fill(done ? DONE_FILL : (atom?.fill ?? SAND))
        .stroke({ width: 4, color: bad.has(i) ? 0xc23a40 : done ? DONE_LINE : SAND_LINE });
      if (atom) g.circle(p.x, p.y, rad - 4).stroke({ width: 2.5, color: atom.accent, alpha: 0.75 });
    });
    this.tally.text = this.touch
      ? `Planks: ${this.entries}`
      : `${this.entries} ${this.entries === 1 ? 'plank' : 'planks'} laid`;
    if (this.touch) this.tally.style.fontSize = 22;
  }

  /** A row of small dots along a stretch of water between two islands. */
  private guide(g: Graphics, e: { a: number; b: number; dir: 'h' | 'v' }, cell: number) {
    const a = this.at(e.a),
      b = this.at(e.b),
      len = Math.hypot(b.x - a.x, b.y - a.y),
      steps = Math.max(1, Math.round(len / (cell * 0.34)));
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      g.circle(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, cell * 0.045).fill({
        color: SEA_LINE,
        alpha: 0.65,
      });
    }
  }

  update(dt: number) {
    this.clock += dt;
    if (!this.puzzle) return;
    if (this.dirty) this.paint();
    if (this.frameDirty) this.paintFrame();
    if (this.pressed && this.clock >= this.pressed.until) {
      this.pressed = null;
      this.paintButtons();
    }
    const g = this.glow.clear();
    if (this.finished || this.busy) return;
    const cell = this.cell,
      rad = cell * 0.38,
      p = this.at(this.focus);
    // A finger resting on a sliding sea: the water under it lights until it lifts (a plank) or travels (a slide).
    if (this.drag && !this.drag.moved && this.drag.edge !== null) {
      const e = this.layout.edges[this.drag.edge],
        a = this.at(e.a),
        b = this.at(e.b);
      g.moveTo(a.x, a.y)
        .lineTo(b.x, b.y)
        .stroke({ width: cell * 0.3, color: 0xffffff, alpha: 0.6 });
    }
    // What a push would reach from the highlighted island: a faint line to each neighbour, in the mode's color.
    if (this.mode !== 'move' && !this.touch) {
      const color = this.mode === 'add' ? swatch.yellow.fill : swatch.red.fill;
      for (const k of this.layout.at[this.focus]) {
        const q = this.at(otherEnd(this.layout, k, this.focus));
        g.moveTo(p.x, p.y).lineTo(q.x, q.y).stroke({ width: 4, color, alpha: 0.5 });
      }
    }
    if (this.hinted) {
      const h = this.hinted,
        e = this.layout.edges[h.edge],
        a = this.at(e.a),
        b = this.at(e.b);
      g.moveTo(a.x, a.y)
        .lineTo(b.x, b.y)
        .stroke({
          width: cell * 0.2 + 3 * Math.sin(this.clock * 6),
          color: h.kind === 'fix' ? swatch.red.fill : swatch.yellow.fill,
          alpha: 0.7,
        });
      const ring = (i: number) => {
        const q = this.at(i);
        g.circle(q.x, q.y, rad + 7 + 2 * Math.sin(this.clock * 6)).stroke({
          width: 5,
          color: h.kind === 'fix' ? swatch.red.fill : swatch.orange.fill,
        });
      };
      ring(e.a);
      ring(e.b);
      // Keep them joined: the group that would be cut off in dashed amber rings, and the bridge that would do it dashed red.
      if (h.kind === 'joined') {
        for (const i of h.group) dashedCircle(g, this.at(i), rad + 18, swatch.orange.line, this.clock);
        if (h.closing !== h.edge) {
          const c = this.layout.edges[h.closing];
          dashedLine(g, this.at(c.a), this.at(c.b), rad, swatch.red.line);
        }
      }
    }
    if (this.touch) return;
    g.circle(p.x, p.y, rad + 6).stroke({
      width: this.mode === 'move' ? 5 : 8,
      color: this.mode === 'add' ? swatch.yellow.line : this.mode === 'remove' ? swatch.red.line : ink,
    });
  }

  destroy() {
    this.drag = null;
    this.tapLayer.removeAllListeners();
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Rounds and seas                                                                               */
  /* -------------------------------------------------------------------------------------------- */

  private async next() {
    this.busy = true;
    this.index++;
    if (this.index >= this.puzzles.length) return void this.finale();
    this.puzzle = this.puzzles[this.index];
    this.planks = this.ctx.demo ? headStart(this.puzzle.solution) : this.puzzle.solution.map(() => 0);
    this.entries = this.carry;
    this.carry = 0;
    this.hinted = null;
    this.mode = 'move';
    this.told = { cross: false };
    this.focus = 0;
    this.slid = { x: 0, y: 0 };
    this.buildNumbers();
    this.resize(this.view);
    this.board.alpha = 0;
    await this.ctx.tw.to(this.board, { alpha: 1 }, { duration: 0.3 });
    this.busy = false;
    this.report();
    if (this.spoken) return;
    this.spoken = true;
    if (this.puzzle.molecule)
      return this.ctx.instruct(this.touch && this.win ? 'bridgesmol.go-slide' : 'bridgesmol.go');
    if (this.plan.maxPlanks)
      return this.ctx.instruct(
        this.touch ? (this.win ? 'bridges.go-three-slide' : 'bridges.go-three-touch') : 'bridges.go-three',
      );
    return this.ctx.instruct(
      this.touch ? (this.win ? 'bridges.go-slide' : 'bridges.go-touch') : 'bridges.go',
    );
  }

  /** Hand a course's numbers to the shell. `finished` means the sea just ended, so none of its planks are "in progress". */
  private report(finished = false) {
    const run = this.ctx.couch?.course;
    if (!run || !this.course) return;
    run.progress({
      board: this.index,
      boards: this.puzzles.length,
      done: this.done.slice(),
      attempts: finished ? 0 : this.entries,
      par: this.puzzle.par,
      minimum: this.course.minimum,
      assisted: this.assisted,
    });
  }

  /** Show a brief banner over the board (couch course score or completed molecule name), optionally speaking a line while it stays up. */
  private async showBanner(text: string, line?: LineId, pill = false) {
    const phone = this.touch && this.view.w < 1000;
    const maxW = phone ? this.view.w - 144 : this.view.w - 48;
    const bx = phone ? 120 + maxW / 2 : this.view.w / 2;
    const by = phone ? 96 : 52;
    const box = new Container();
    const note = label(text, pill ? 30 : 32, ink);
    if (note.width > maxW - 36) note.scale.set((maxW - 36) / note.width);
    if (pill) {
      const pw = note.width + 36,
        ph = note.height + 20;
      box.addChild(
        new Graphics()
          .roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2)
          .fill(cream)
          .stroke({ width: 3, color: SEA_LINE }),
      );
    }
    box.addChild(note);
    box.position.set(bx, by);
    box.alpha = 0;
    this.ctx.stage.addChild(box);
    this.banner = text;
    await this.ctx.tw.to(box, { alpha: 1 }, { duration: 0.2 });
    if (line) await Promise.all([this.ctx.tw.wait(1.3), this.ctx.say(line)]);
    else await this.ctx.tw.wait(1.3);
    await this.ctx.tw.to(box, { alpha: 0 }, { duration: 0.25 });
    this.banner = null;
    box.destroy({ children: true });
  }

  /** The score for the sea just joined, over the board for a moment. */
  private async seaScore() {
    const best = this.puzzle.par,
      total = this.puzzles.length;
    const text =
      this.entries === best
        ? `Sea ${this.index + 1} of ${total}: ${this.entries} planks, the fewest possible!`
        : `Sea ${this.index + 1} of ${total}: ${this.entries} planks (fewest ${best})`;
    await this.showBanner(text);
  }

  /** Every island has its planks and they are all one group: the islands bob in turn. */
  private async joined() {
    this.busy = true;
    this.hinted = null;
    this.mode = 'move';
    this.excess += Math.max(0, this.entries - this.puzzle.par);
    if (this.course) {
      this.done.push(this.entries);
      this.report(true);
    }
    const order = this.layout.islands
      .map((_, i) => i)
      .sort(
        (a, b) =>
          this.layout.islands[a].r - this.layout.islands[b].r ||
          this.layout.islands[a].c - this.layout.islands[b].c,
      );
    for (const [step, i] of order.entries()) {
      const t = this.numbers[i];
      void this.ctx.tw
        .to(t.scale, { x: 1.5, y: 1.5 }, { duration: 0.1 })
        .then(() => this.ctx.tw.to(t.scale, { x: 1, y: 1 }, { duration: 0.14 }));
      sfx.bell(3 + (step % 7), 0.2);
      await this.ctx.tw.wait(0.06);
    }
    // The stars burst from the middle of the sea, or of its window when the sea is bigger than the window.
    const mid = this.win
      ? { x: this.win.x + this.win.w / 2, y: this.win.y + this.win.h / 2 }
      : this.ctx.stage.toLocal(
          this.board.toGlobal({
            x: (this.puzzle.size * this.cell) / 2,
            y: (this.puzzle.size * this.cell) / 2,
          }),
        );
    this.ctx.particles.burst(mid.x, mid.y, {
      kind: 'star',
      colors: [0xffffff, 0xfff3a0, swatch.blue.light],
      count: 28,
      speed: [160, 400],
      gravity: 0,
      life: [0.6, 1.1],
    });
    this.ctx.pet.cheer();
    sfx.sparkle();
    const mol = this.puzzle.molecule;
    if (this.course) await this.seaScore();
    else if (mol)
      await this.showBanner(`${mol.name} (${mol.formula}) — ${mol.summary}`, `bridgesmol.${mol.id}`, true);
    else await this.ctx.say('bridges.joined');
    await this.ctx.tw.to(this.board, { alpha: 0 }, { duration: 0.3 });
    await this.next();
  }

  private async finale() {
    if (this.settled) return;
    this.settled = true;
    this.finished = true;
    this.tally.visible = false;
    this.touchLayer.visible = false;
    this.tapLayer.visible = false;
    this.buttons.visible = false;
    this.buttonText.visible = false;
    this.frame.visible = false;
    this.slideNote.visible = false;
    sfx.tada();
    await this.ctx.say(this.ctx.band === 'school' ? 'bridges.done-school' : 'bridges.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints, score: this.excess });
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Controls                                                                                      */
  /* -------------------------------------------------------------------------------------------- */

  /** A finger on the sea: the stretch of water under it gets a plank, or, with Take off on, loses one. */
  private tapSea(gx: number, gy: number) {
    if (this.busy || this.finished || !this.puzzle) return;
    const p = this.board.toLocal({ x: gx, y: gy });
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    const edge = edgeAt(this.layout, this.cell, p.x, p.y, this.planks);
    if (edge === null) return void sfx.tick();
    if (this.taking) this.lift(edge);
    else this.lay(edge);
  }

  /** A finger went down on a sea that slides: the water under it lights, and what it does waits for the finger to lift or travel. */
  private seaDown(e: FederatedPointerEvent) {
    if (this.drag || this.busy || this.finished || !this.puzzle) return;
    const s = this.ctx.stage.toLocal(e.global),
      p = this.board.toLocal(e.global);
    if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) return;
    this.drag = {
      id: e.pointerId,
      sx: s.x,
      sy: s.y,
      ox: this.slid.x,
      oy: this.slid.y,
      edge: edgeAt(this.layout, this.cell, p.x, p.y, this.planks),
      moved: false,
    };
  }

  private seaMove = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const s = this.ctx.stage.toLocal(e.global);
    if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) return;
    const dx = s.x - d.sx,
      dy = s.y - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < SLIDE) return;
    d.moved = true;
    this.setSlide(d.ox - dx, d.oy - dy);
  };

  /** The finger lifted: a touch that never travelled is a tap on the water it began on. */
  private seaUp = (e: FederatedPointerEvent) => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (d.moved || this.busy || this.finished || !this.puzzle) return;
    if (d.edge === null) return void sfx.tick();
    if (this.taking) this.lift(d.edge);
    else this.lay(d.edge);
  };

  /** The system took the touch away (or the finger left the screen): nothing is laid and the sea stays where it has slid. */
  private seaCancel = () => {
    this.drag = null;
  };

  /** A finger on a button. It sinks at once. */
  private tapSlot(k: number) {
    if (this.busy || this.finished || !this.puzzle) return;
    const s = this.slots[k];
    this.pressed = { slot: k, until: this.clock + 0.15 };
    if (s.kind === 'take') {
      this.taking = !this.taking;
      sfx.pop(this.taking ? 3 : 2);
      this.dirty = true;
      this.frameDirty = true;
    } else if (s.kind === 'hint') this.askForHint();
    else this.restart();
    this.paintButtons();
  }

  /** Only a controller (the couch, or the couch's own demonstration) calls `control`: from then on the sea is laid out for it. */
  private useController() {
    this.touch = false;
    this.taking = false;
    this.touchLayer.visible = false;
    this.tapLayer.visible = false;
    this.buttons.visible = false;
    this.buttonText.visible = false;
    this.windowOff();
    this.tally.anchor.set(0, 0.5);
    this.resize(this.view);
  }

  /** A finger came back after keys: the sea goes back to its touch layout. */
  touchReturned() {
    if (this.touch || this.finished || !this.puzzle) return;
    this.touch = true;
    this.touchLayer.visible = true;
    this.tapLayer.visible = true;
    this.buttons.visible = true;
    this.buttonText.visible = true;
    this.resize(this.view);
  }

  control(input: CouchControls, dt: number) {
    if (this.touch) this.useController();
    if (this.busy || this.finished || !this.puzzle) return;
    for (const dir of this.held.poll(input, dt)) this.push(dir);
    if (input.players.some((p) => p.action)) this.arm('add');
    else if (input.players.some((p) => p.undo)) this.arm('remove');
  }

  /** The bottom button arms laying planks from this island, the left button taking them off; pressing the same one again lets go. */
  private arm(mode: 'add' | 'remove') {
    this.mode = this.mode === mode ? 'move' : mode;
    this.hinted = null;
    sfx.pop(this.mode === 'move' ? 2 : mode === 'add' ? 6 : 3);
  }

  private push(dir: number) {
    if (this.mode === 'move') {
      const next = islandToward(this.layout, this.focus, dir);
      if (next === null) return;
      this.focus = next;
      sfx.tick();
      return;
    }
    const edge = edgeToward(this.layout, this.focus, dir);
    if (edge === null) return void sfx.squeak();
    if (this.mode === 'add') this.lay(edge);
    else this.lift(edge);
  }

  /** Lay a plank: allowed where there are fewer than the most a bridge carries (two, or three on level 7), nothing crosses, and both islands have room. Anything else bumps and counts nothing. */
  private lay(edge: number) {
    if (!canAdd(this.layout, this.planks, edge)) {
      sfx.boing();
      if (this.layout.crossing[edge].some((f) => this.planks[f] > 0) && !this.told.cross) {
        this.told.cross = true;
        void this.ctx.say('bridges.cross');
      }
      return;
    }
    this.planks[edge]++;
    this.entries++;
    // A plank beyond the answer is exploring, never shown as wrong, so it is not a miss either (decided 2026-10-23).
    if (this.hinted?.edge === edge) this.hinted = null;
    sfx.pop(4 + (edge % 6));
    this.dirty = true;
    this.report();
    if (isSolved(this.layout, this.planks)) return void this.joined();
    // At school, the first island in a round that can no longer reach its number says what to do (the red outline shows which).
    if (
      this.ctx.band === 'school' &&
      this.touch &&
      !this.troubleSaid &&
      trouble(this.layout, this.planks).length
    ) {
      this.troubleSaid = true;
      void this.ctx.say('bridges.trouble');
    }
  }

  /** Take a plank off: free. */
  private lift(edge: number) {
    if (!this.planks[edge]) return void sfx.squeak();
    this.planks[edge]--;
    if (this.hinted?.kind === 'fix' && this.hinted.edge === edge) {
      this.hinted = null;
      // By touch, the hint switched Take off on for her; once its bridge is lifted, laying is what comes next.
      if (this.touch && this.taking) {
        this.taking = false;
        this.frameDirty = true;
        this.paintButtons();
      }
    }
    sfx.pop(2);
    this.dirty = true;
  }

  /* -------------------------------------------------------------------------------------------- */
  /* Help                                                                                          */
  /* -------------------------------------------------------------------------------------------- */

  /** Couch pause menu's "Show a hint". Marks the run helped for good. */
  askForHint() {
    if (this.busy || this.finished || !this.puzzle) return;
    const h = hintFor(this.layout, this.planks, this.puzzle.solution, !!this.plan.joined);
    if (!h) return;
    this.hinted = h;
    this.hints++;
    this.assisted = true;
    this.mode = 'move';
    // By touch, a hint to take a plank off switches Take off on for her, and any other hint switches it off.
    if (this.touch) {
      this.taking = h.kind === 'fix';
      this.dirty = true;
      this.frameDirty = true;
      this.paintButtons();
      this.showEdge(h.edge);
    }
    const e = this.layout.edges[h.edge];
    this.focus = h.kind === 'forced' || h.kind === 'joined' ? h.island : e.a;
    this.report();
    const line: LineId =
      h.kind === 'fix'
        ? this.touch
          ? 'bridges.hint-fix-touch'
          : 'bridges.hint-fix'
        : h.kind === 'forced'
          ? FORCED_LINE[h.why]
          : h.kind === 'joined'
            ? h.closing === h.edge
              ? 'bridges.hint-joined-same'
              : 'bridges.hint-joined'
            : 'bridges.hint-next';
    void this.ctx.say(line);
  }

  /** Couch pause menu: clear the sea of planks. Planks already laid keep counting, so a restart never improves a score. */
  restart() {
    if (this.finished || !this.puzzle || this.busy) return;
    this.planks = this.puzzle.solution.map(() => 0);
    this.hinted = null;
    this.mode = 'move';
    this.taking = false;
    this.focus = 0;
    this.dirty = true;
    this.frameDirty = true;
  }

  /* -------------------------------------------------------------------------------------------- */
  /* The "watch me" demo                                                                           */
  /* -------------------------------------------------------------------------------------------- */

  /** The ghost finger on the how-to card: tap the water for a plank the answer still needs (switching Take off on first for one that does not belong). */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || !this.puzzle || !this.touch) return null;
    const sol = this.puzzle.solution;
    const wrong = this.planks.findIndex((n, k) => n > sol[k]);
    const need = wrong >= 0 ? wrong : sol.findIndex((s, k) => this.planks[k] < s);
    if (need < 0) return null;
    if (this.taking !== wrong >= 0) {
      const k = this.slots.findIndex((s) => s.kind === 'take');
      const s = this.slots[k];
      return {
        tap: { on: this.touchLayer, x: s.x + s.w / 2, y: s.y + s.h / 2 },
        receiver: this.slotNodes[k],
        pause: 0.3,
      };
    }
    const at = waterOf(this.layout, this.cell, need),
      win = this.win;
    // On a sea that slides, water out of view comes into view first: the finger drags the sea the other way.
    if (win && !inWindow(win, this.slid, at.x, at.y, this.cell / 2)) {
      const to = slideToShow(win, at.x, at.y),
        dx = to.x - this.slid.x,
        dy = to.y - this.slid.y,
        L = this.tapLayer;
      return {
        trace: { on: L, x: win.w / 2 + dx / 2, y: win.h / 2 + dy / 2 },
        via: [{ on: L, x: win.w / 2 - dx / 2, y: win.h / 2 - dy / 2 }],
        receiver: L,
        pause: 0.4,
      };
    }
    return { tap: { on: this.board, x: at.x, y: at.y }, receiver: this.tapLayer, pause: 0.3 };
  }

  /** A bot that lays the answer's planks: walk to an island that still needs one, arm it, push toward the neighbour, let go. */
  autoplay(dt: number): CouchControls {
    const out = idle();
    this.botWait -= dt;
    if (this.busy || this.finished || !this.puzzle || this.botWait > 0) return out;
    const p = out.players[0];
    p.active = true;
    const sol = this.puzzle.solution;
    // A plank that does not belong comes off first; otherwise the first edge that still needs one (the lower island of the pair).
    const wrong = this.planks.findIndex((n, k) => n > sol[k]);
    const need = wrong >= 0 ? wrong : sol.findIndex((s, k) => this.planks[k] < s);
    if (need < 0) return out;
    const e = this.layout.edges[need],
      from = e.a;
    if (this.mode !== 'move' && !(this.focus === from && this.mode === (wrong >= 0 ? 'remove' : 'add'))) {
      // Armed in the wrong place or the wrong way: let go with the same button that armed it.
      if (this.mode === 'add') p.action = true;
      else p.undo = true;
      this.botWait = 0.2;
      return out;
    }
    if (this.focus !== from) {
      const path = focusPath(this.layout, this.focus, from);
      if (!path?.length) return out;
      p.direction = path[0];
      this.botWait = 0.22;
      return out;
    }
    if (this.mode === 'move') {
      if (wrong >= 0) p.undo = true;
      else p.action = true;
      this.botWait = 0.22;
      return out;
    }
    p.direction = directionOf(this.layout, from, need);
    this.botWait = 0.3;
    return out;
  }
}

/** A dashed ring, turning slowly: Pixi has no dashed stroke, so each dash is its own arc. */
function dashedCircle(g: Graphics, at: { x: number; y: number }, r: number, color: number, clock: number) {
  const dashes = 14,
    step = (Math.PI * 2) / dashes,
    spin = clock * 0.6;
  for (let i = 0; i < dashes; i++) {
    const a = spin + i * step;
    g.moveTo(at.x + r * Math.cos(a), at.y + r * Math.sin(a))
      .arc(at.x, at.y, r, a, a + step * 0.55)
      .stroke({ width: 5, color });
  }
}

/** A dashed line between two island centres, starting and ending `inset` units in from each. */
function dashedLine(
  g: Graphics,
  a: { x: number; y: number },
  b: { x: number; y: number },
  inset: number,
  color: number,
) {
  const len = Math.hypot(b.x - a.x, b.y - a.y),
    ux = (b.x - a.x) / len,
    uy = (b.y - a.y) / len,
    dash = 14,
    gap = 10;
  for (let d = inset; d < len - inset; d += dash + gap) {
    const e = Math.min(d + dash, len - inset);
    g.moveTo(a.x + ux * d, a.y + uy * d)
      .lineTo(a.x + ux * e, a.y + uy * e)
      .stroke({ width: 6, color });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new IslandBridges(ctx);
