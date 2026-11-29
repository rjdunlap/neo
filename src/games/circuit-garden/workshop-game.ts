import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { againIcon, checkIcon, magnifierIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  backIcon,
  batteryArt,
  connectorArt,
  handIcon,
  lanternArt,
  lanternMini,
  socketArt,
  WIRE,
  WIRE_LIT,
} from './art';
import { workshopLayout, type Pt, type WorkshopLayout } from './layout';
import { dressingFor, GLOW_AFTER, HelpTally, type Dressing } from './logic';
import {
  BRANCH_SLOTS,
  checkWorkshop,
  emptyPlacement,
  helpIdFor,
  kindOf,
  movePiece,
  nextWorkshopEdit,
  nextWorkshopMove,
  rowsOf,
  slotOf,
  STATES,
  TARGET,
  WS_PIECES,
  WS_SLOTS,
  wsLit,
  type Branch,
  type Placement,
  type WsFault,
  type WsHelpId,
  type WsPiece,
  type WsSlot,
} from './workshop';

/** A drop lands in the socket whose centre is within this many units. */
const SNAP = 110;
/** A plain wire's length, socket clip to socket clip. */
const LEN = 110;

interface PieceNode {
  id: WsPiece;
  node: Container;
  art: Graphics;
  drag: DragHandle;
  moved: boolean;
}

/**
 * Circuit Garden level 5, *Build for either friend* (docs/definitions/circuit-garden-lantern-workshop.md): carry switch A,
 * switch B and two plain wires into four sockets on two branches, try the four tests (tap a row to set the switches), and
 * Check. A Check runs all four tests in order; a wrong one is the only miss, sets the board to the first failing test,
 * pulses where the path breaks (or the branch of plain wires) and says why. Help carries one piece toward the closest
 * working board, keeping pieces that already fit.
 */
export class Workshop implements Game {
  readonly dressing: Dressing;
  placement: Placement = emptyPlacement();
  /** The test on show now (`STATES` index): which switches are closed. Free to change; never an edit. */
  row = 0;
  checked = false;
  misses = 0;
  readonly tally = new HelpTally<WsHelpId>();
  undoState: Placement | null = null;
  selected: PieceNode | null = null;
  finished = false;
  /** After a Check, each test's result against the brief; cleared by any edit. */
  private marks: boolean[] | null = null;
  private fault: WsFault | null = null;
  private faultRow = -1;
  private faultTime = 0;
  private glowAt: Pt | null = null;
  private started = false;
  private alive = true;
  private wasLit = false;
  private clock = 0;
  layout!: WorkshopLayout;

  private readonly background = new Graphics();
  private readonly wires = new Graphics();
  private readonly battery = new Container();
  private readonly lamp = new Container();
  private readonly glow = new Graphics();
  private readonly selection = new Graphics();
  readonly sockets = new Map<WsSlot, Container>();
  readonly rowNodes: Container[] = [];
  readonly pieces: PieceNode[] = [];
  readonly helpButton: RoundButton;
  readonly doneButton: RoundButton;
  readonly checkButton: RoundButton;
  readonly undoButton: RoundButton;
  readonly backButton: RoundButton;

  constructor(private readonly ctx: GameContext) {
    this.dressing = dressingFor(ctx.rng);
    for (const g of [this.wires, this.battery, this.lamp, this.glow, this.selection]) g.eventMode = 'none';
    this.background.eventMode = 'static';
    onTap(this.background, () => {
      this.selected = null;
      this.drawSelection();
    });
    ctx.stage.addChild(this.background, this.wires, this.battery, this.lamp);
    for (const slot of WS_SLOTS) {
      const t = new Container();
      t.hitArea = new Rectangle(-65, -55, 130, 110);
      onTap(t, () => this.tapSocket(slot));
      this.sockets.set(slot, t);
      ctx.stage.addChild(t);
    }
    STATES.forEach((_, i) => {
      const r = new Container();
      onTap(r, () => this.setRow(i), { cooldown: 200 });
      this.rowNodes.push(r);
      ctx.stage.addChild(r);
    });
    this.helpButton = new RoundButton(handIcon(), swatch.orange, 50, () => this.help());
    this.checkButton = new RoundButton(magnifierIcon(), swatch.yellow, 50, () => this.check());
    this.doneButton = new RoundButton(checkIcon(), swatch.green, 50, () => this.done());
    this.undoButton = new RoundButton(againIcon(), swatch.white, 50, () => this.undo());
    this.backButton = new RoundButton(backIcon(), swatch.white, 50, () => this.putBack());
    ctx.stage.addChild(this.helpButton, this.checkButton, this.doneButton, this.undoButton, this.backButton);
    for (const id of WS_PIECES) this.pieces.push(this.makePiece(id));
    ctx.stage.addChild(this.selection, this.glow);
    this.layout = workshopLayout(ctx.view);
  }

  get hints() {
    return this.tally.count;
  }

  get state() {
    return STATES[this.row];
  }

  get isLit() {
    return wsLit(this.placement, this.state);
  }

  private makePiece(id: WsPiece): PieceNode {
    const node = new Container();
    const art = new Graphics();
    node.addChild(art);
    if (kindOf(id) === 'wire') node.addChild(connectorArt(LEN));
    else {
      const badge = label(id, 34, ink);
      badge.position.set(0, -20);
      node.addChild(badge);
    }
    node.hitArea = new Rectangle(-62, -50, 124, 100);
    const piece: PieceNode = { id, node, art, moved: false, drag: null as unknown as DragHandle };
    this.bindDrag(piece);
    this.ctx.stage.addChild(node);
    return piece;
  }

  private bindDrag(p: PieceNode) {
    p.drag = draggable(p.node, this.ctx.tw, {
      onPick: () => {
        sfx.tick();
        p.moved = false;
      },
      onMove: (x, y) => {
        if (Math.hypot(x - p.drag.home.x, y - p.drag.home.y + 40) > 24) p.moved = true;
      },
      onDrop: (x, y) => this.drop(p, x, y),
    });
  }

  // ---- Edits ----

  private drop(piece: PieceNode, x: number, y: number): boolean {
    if (this.finished) return false;
    if (!piece.moved) {
      this.selected = this.selected === piece ? null : piece;
      this.drawSelection();
      this.placePieces();
      return true;
    }
    const at = slotOf(this.placement, piece.id);
    let best: WsSlot | null = null,
      bestD = SNAP;
    WS_SLOTS.forEach((slot, i) => {
      if (slot === at) return;
      const c = this.layout.slots[i];
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestD) {
        best = slot;
        bestD = d;
      }
    });
    if (best) {
      this.move(piece.id, best);
      return true;
    }
    if (at && y > this.layout.tray[0].y - 90) {
      this.move(piece.id, null);
      return true;
    }
    return false;
  }

  private tapSocket(slot: WsSlot) {
    if (this.finished) return;
    const piece = this.selected;
    if (!piece) {
      const here = this.placement[slot];
      this.selected = here ? (this.pieces.find((p) => p.id === here) ?? null) : null;
      this.drawSelection();
      return;
    }
    if (slotOf(this.placement, piece.id) === slot) return;
    this.move(piece.id, slot);
  }

  /** Every edit: one Undo step, and the board she checked is gone. */
  move(id: WsPiece, to: WsSlot | null) {
    const next = movePiece(this.placement, id, to);
    this.undoState = this.placement;
    this.placement = next;
    if (to) sfx.pop(7);
    else sfx.tick();
    this.edited();
  }

  private edited() {
    this.checked = false;
    this.marks = null;
    this.fault = null;
    this.glowAt = null;
    this.selected = null;
    this.changed();
  }

  private putBack() {
    if (this.finished) return;
    const placed = this.pieces.filter((p) => slotOf(this.placement, p.id));
    const piece =
      this.selected && slotOf(this.placement, this.selected.id)
        ? this.selected
        : placed.length === 1
          ? placed[0]
          : null;
    if (piece) this.move(piece.id, null);
  }

  private undo() {
    if (this.finished || !this.undoState) return;
    this.placement = this.undoState;
    this.undoState = null;
    sfx.tick();
    this.edited();
  }

  /** A test row: set the switches to it. Free exploration, never an edit or a miss. */
  setRow(i: number) {
    if (this.finished || i === this.row) return;
    this.row = i;
    sfx.clunk();
    this.changed();
  }

  private changed() {
    const on = this.isLit;
    if (on && !this.wasLit && this.started) {
      sfx.bell(9, 0.3);
      this.ctx.pet.cheer();
    }
    this.wasLit = on;
    this.draw();
    this.placePieces();
    this.drawSelection();
  }

  // ---- Check, help and finishing ----

  check() {
    if (this.finished) return;
    if (this.checked) {
      this.glowAt = { ...this.layout.done };
      void this.ctx.say('circuitws.solved.5');
      return;
    }
    const result = checkWorkshop(this.placement);
    this.marks = rowsOf(this.placement).map((on, i) => on === TARGET[i]);
    if (result.right) {
      this.checked = true;
      this.glowAt = { ...this.layout.done };
      sfx.bell(11, 0.3);
      this.ctx.pet.cheer();
      this.changed();
      void this.ctx.say('circuitws.solved.5');
      return;
    }
    this.misses++;
    sfx.boing();
    this.fault = result.fault;
    this.faultRow = result.row;
    this.faultTime = 2.4;
    this.row = result.row;
    this.changed();
    // After two wrong Checks the next helpful edit glows by itself: that edit's one hint.
    if (this.misses >= GLOW_AFTER) {
      const edit = nextWorkshopEdit(this.placement);
      if (edit) {
        this.tally.give(helpIdFor(this.placement));
        this.glowAt = this.slotCentre(edit.to);
      }
    }
    void this.ctx.say(faultLine(result.fault, result.row));
  }

  help() {
    if (this.finished) return;
    const edit = nextWorkshopEdit(this.placement);
    if (!edit) {
      this.glowAt = { ...(this.checked ? this.layout.done : this.layout.check) };
      void this.ctx.say(this.checked ? 'circuitws.solved.5' : 'circuitws.check-first');
      return;
    }
    if (this.pieces.some((p) => p.drag.dragging)) return;
    this.tally.give(helpIdFor(this.placement));
    void this.ctx.say('circuitws.edit');
    this.move(edit.piece, edit.to);
    this.glowAt = this.slotCentre(edit.to);
  }

  askForHint() {
    this.help();
  }

  private done() {
    if (this.finished) return;
    if (!this.checked) {
      this.glowAt = { ...this.layout.check };
      void this.ctx.say('circuitws.check-first');
      return;
    }
    this.finished = true;
    this.selected = null;
    this.glowAt = null;
    for (const p of this.pieces) p.drag.enabled = false;
    this.drawSelection();
    sfx.sparkle();
    this.ctx.pet.cheer();
    void this.ctx.tw
      .wait(0.6)
      .then(() => this.alive && this.ctx.finish({ misses: this.misses, hints: this.tally.count }));
  }

  restart() {
    if (this.finished) return;
    this.placement = emptyPlacement();
    this.undoState = null;
    this.row = 0;
    this.edited();
  }

  // ---- Drawing ----

  private slotCentre(slot: WsSlot): Pt {
    return this.layout.slots[WS_SLOTS.indexOf(slot)];
  }

  /** Whether a whole branch conducts in the test on show. */
  private branchOn(b: Branch) {
    return BRANCH_SLOTS[b].every((s) => {
      const piece = this.placement[s];
      return piece !== null && conducts(piece, this.state);
    });
  }

  private draw() {
    const L = this.layout,
      on = this.isLit;
    const w = this.wires.clear();
    const [tl, tr, bl, br] = L.slots;
    const half = LEN / 2;
    const batTop = L.battery.y - 60,
      batBot = L.battery.y + 60,
      lampTop = L.lamp.y - 50,
      lampBot = L.lamp.y + 56;
    const line = (pts: Pt[]) => {
      w.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) w.lineTo(p.x, p.y);
    };
    const P = (x: number, y: number): Pt => ({ x, y });
    const trunk: Pt[][] = [
      [P(L.battery.x, batTop), P(L.battery.x, L.topY), P(L.splitX, L.topY)],
      [P(L.joinX, L.topY), P(L.lamp.x, L.topY), P(L.lamp.x, lampTop)],
      [P(L.lamp.x, lampBot), P(L.lamp.x, L.returnY), P(L.battery.x, L.returnY), P(L.battery.x, batBot)],
    ];
    const branch: Record<Branch, Pt[][]> = {
      top: [
        [P(L.splitX, L.topY), P(tl.x - half, tl.y)],
        [P(tl.x + half, tl.y), P(tr.x - half, tr.y)],
        [P(tr.x + half, tr.y), P(L.joinX, L.topY)],
      ],
      bot: [
        [P(L.splitX, L.topY), P(L.splitX, L.botY), P(bl.x - half, bl.y)],
        [P(bl.x + half, bl.y), P(br.x - half, br.y)],
        [P(br.x + half, br.y), P(L.joinX, L.botY), P(L.joinX, L.topY)],
      ],
    };
    // A lit lantern: a soft outline along the trunk and every branch that carries the loop.
    if (on) {
      for (const r of trunk) line(r);
      for (const b of ['top', 'bot'] as const) if (this.branchOn(b)) for (const r of branch[b]) line(r);
      w.stroke({ width: 26, color: swatch.yellow.light, cap: 'round', join: 'round' });
    }
    for (const r of trunk) line(r);
    for (const b of ['top', 'bot'] as const) for (const r of branch[b]) line(r);
    w.stroke({ width: 10, color: on ? WIRE_LIT : WIRE, cap: 'round', join: 'round' });
    // Empty sockets: a dashed outline; every socket has its two clips.
    WS_SLOTS.forEach((slot, i) => {
      const c = L.slots[i];
      if (!this.placement[slot]) dashedBox(w, c);
      socketArt(w, c.x - half, c.y);
      socketArt(w, c.x + half, c.y);
    });
    // The split and the join, and each branch's midpoint, as junction dots.
    for (const p of [P(L.splitX, L.topY), P(L.joinX, L.topY)]) w.circle(p.x, p.y, 13).fill(ink);
    for (const [a, b] of [
      [tl, tr],
      [bl, br],
    ])
      w.circle((a.x + b.x) / 2, a.y, 8).fill(WIRE);
    this.battery.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.battery.addChild(batteryArt(true, true));
    this.battery.position.copyFrom(L.battery);
    this.lamp.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.lamp.addChild(lanternArt(on, this.dressing.petals));
    this.lamp.position.copyFrom(L.lamp);
    for (const p of this.pieces) this.drawPiece(p);
    this.drawRows();
  }

  /** A switch piece: a cream block with its letter, and a lever lying flat (closed) or tilted open. */
  private drawPiece(p: PieceNode) {
    const g = p.art.clear();
    const kind = kindOf(p.id);
    if (kind === 'wire') return;
    const closed = kind === 'A' ? this.state[0] : this.state[1];
    g.roundRect(-60, -46, 120, 92, 18)
      .fill(cream)
      .stroke({ width: 5, color: kind === 'A' ? swatch.blue.line : swatch.purple.line });
    switchGlyph(g, 0, 26, closed, 44, closed && this.isLit ? WIRE_LIT : swatch.red.fill);
  }

  /** The four tests: A and B open or closed, the lantern wanted, and after a Check a tick or a cross. */
  private drawRows() {
    const L = this.layout;
    this.rowNodes.forEach((r, i) => {
      r.removeChildren().forEach((c) => c.destroy({ children: true }));
      const [hw, hh] = [L.rowW / 2, L.rowH / 2];
      r.hitArea = new Rectangle(-hw, -hh, L.rowW, L.rowH);
      const bg = new Graphics()
        .roundRect(-hw, -hh, L.rowW, L.rowH, 22)
        .fill(i === this.row ? 0xeaf4ff : 0xffffff)
        .stroke({
          width: i === this.row ? 7 : 3,
          color: i === this.row ? swatch.blue.line : swatch.white.line,
        });
      const [a, b] = STATES[i];
      const glyphs = new Graphics();
      const lampX = L.rowW > 140 ? 40 : 30;
      switchGlyph(glyphs, -hw + 30, -12, a, 30, swatch.red.fill);
      switchGlyph(glyphs, -hw + 30, 30, b, 30, swatch.red.fill);
      const la = label('A', 22, ink),
        lb = label('B', 22, ink);
      la.position.set(-hw + 30, -30);
      lb.position.set(-hw + 30, 12);
      const lamp = lanternMini(TARGET[i], 0.36);
      lamp.position.set(lampX, 4);
      r.addChild(bg, glyphs, la, lb, lamp);
      const mark = this.marks?.[i];
      if (mark !== undefined) {
        const m = new Graphics()
          .circle(hw - 14, -hh + 14, 17)
          .fill(mark ? swatch.green.fill : swatch.red.fill);
        if (mark) {
          const tick = checkIcon();
          tick.scale.set(0.45);
          tick.position.set(hw - 14, -hh + 14);
          m.addChild(tick);
        } else
          m.moveTo(hw - 22, -hh + 6)
            .lineTo(hw - 6, -hh + 22)
            .moveTo(hw - 6, -hh + 6)
            .lineTo(hw - 22, -hh + 22)
            .stroke({ width: 5, color: 0xffffff, cap: 'round' });
        r.addChild(m);
      }
      r.position.copyFrom(L.rows[i]);
    });
  }

  private placePieces() {
    const L = this.layout;
    this.pieces.forEach((p, i) => {
      if (p.drag.dragging) return;
      const at = slotOf(this.placement, p.id);
      const home = at ? this.slotCentre(at) : L.tray[i];
      p.drag.home = { x: home.x, y: home.y };
      this.ctx.tw.kill(p.node);
      p.node.position.set(home.x, home.y);
    });
  }

  private drawSelection() {
    const g = this.selection.clear();
    const p = this.selected;
    if (!p || this.finished) return;
    g.roundRect(p.node.x - 72, p.node.y - 56, 144, 112, 22).stroke({ width: 7, color: swatch.blue.line });
    g.circle(p.node.x + 68, p.node.y - 52, 12).fill(swatch.blue.fill);
  }

  // ---- Game ----

  start() {
    this.started = true;
    this.changed();
    void this.ctx.instruct('circuitws.instruct.5');
  }

  update(dt: number) {
    this.clock += dt;
    this.doneButton.alpha = this.checked ? 1 : 0.55;
    const g = this.glow.clear();
    const L = this.layout;
    if (this.fault && this.faultTime > 0) {
      // A wrong Check: the failing test and where its path breaks (or the branch of plain wires) pulse, shape as well as colour.
      this.faultTime -= dt;
      const alpha = 0.5 + 0.5 * Math.abs(Math.sin(this.clock * 6));
      const stroke = { width: 7, color: swatch.red.line, alpha };
      const r = L.rows[this.faultRow];
      if (r)
        g.roundRect(r.x - L.rowW / 2 - 8, r.y - L.rowH / 2 - 8, L.rowW + 16, L.rowH + 16, 26).stroke(stroke);
      const f = this.fault;
      if (f.kind === 'always-on') {
        const [a, b] = BRANCH_SLOTS[f.at].map((s) => this.slotCentre(s));
        g.roundRect(a.x - 80, a.y - 64, b.x - a.x + 160, 128, 26).stroke(stroke);
      } else if (f.at) {
        const c = this.slotCentre(f.at);
        g.roundRect(c.x - 78, c.y - 62, 156, 124, 24).stroke(stroke);
      } else {
        const t = L.tray[this.faultRow === 1 ? 0 : 1];
        g.roundRect(t.x - 74, t.y - 58, 148, 116, 24).stroke(stroke);
      }
    }
    const at = this.glowAt;
    if (at)
      g.circle(at.x, at.y, 70).stroke({
        width: 8,
        color: swatch.yellow.line,
        alpha: 0.6 + 0.4 * Math.sin(this.clock * 4),
      });
  }

  resize(v: View) {
    this.layout = workshopLayout(v);
    const L = this.layout;
    this.background.clear().rect(0, 0, v.w, v.h).fill(0xe6f6ef);
    const x0 = L.battery.x - 80,
      x1 = L.lamp.x + 90,
      y0 = L.topY - 90,
      y1 = L.returnY + 40;
    this.background
      .roundRect(x0, y0, x1 - x0, y1 - y0, 36)
      .fill(0xfbfdf6)
      .stroke({ width: 4, color: swatch.green.light });
    for (const t of L.tray)
      this.background
        .roundRect(t.x - 68, t.y - 55, 136, 110, 28)
        .fill(cream)
        .stroke({ width: 4, color: swatch.brown.light });
    for (const p of this.pieces)
      if (p.drag.dragging) {
        p.drag.destroy();
        this.bindDrag(p);
        p.drag.enabled = !this.finished;
      }
    this.selected = null;
    WS_SLOTS.forEach((slot, i) => this.sockets.get(slot)!.position.copyFrom(L.slots[i]));
    this.helpButton.position.copyFrom(L.help);
    this.checkButton.position.copyFrom(L.check);
    this.doneButton.position.copyFrom(L.done);
    this.undoButton.position.copyFrom(L.undo);
    this.backButton.position.copyFrom(L.back);
    this.glowAt = null;
    this.draw();
    this.placePieces();
    this.drawSelection();
  }

  /** Guided first play points at the bot's next move: `autotouch` only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: carry the next helpful piece (A, a wire, B, a wire on an empty board), Check, then Done. */
  autotouch(): TouchIntent | null {
    if (this.finished || !this.started) return null;
    const move = nextWorkshopMove(this.placement, this.checked);
    if ('done' in move) return { tap: { on: this.doneButton } };
    if ('check' in move) return { tap: { on: this.checkButton } };
    const piece = this.pieces.find((p) => p.id === move.edit.piece);
    if (!piece || piece.drag.dragging) return null;
    const c = this.slotCentre(move.edit.to);
    return { drag: { on: piece.node }, to: { on: this.ctx.stage, x: c.x, y: c.y } };
  }

  destroy() {
    this.alive = false;
    for (const p of this.pieces) p.drag.destroy();
  }
}

const conducts = (piece: WsPiece, [a, b]: readonly [boolean, boolean]) => {
  const kind = kindOf(piece);
  return kind === 'wire' || (kind === 'A' ? a : b);
};

/** What a wrong Check says: the first failing test, and why its path breaks. */
export function faultLine(f: WsFault, row: number): LineId {
  if (f.kind === 'always-on') return 'circuitws.always-on';
  const ab = row === 1 ? 'a' : 'b';
  return `circuitws.${f.kind === 'missing' ? 'missing' : f.kind === 'series' ? 'series' : 'gap'}-${ab}`;
}

/** Two clips and a lever: flat across them when closed, tilted up and away when open. */
function switchGlyph(g: Graphics, x: number, y: number, closed: boolean, len: number, color: number) {
  const a = { x: x - len / 2, y },
    tilt = closed ? 0 : 0.6;
  const end = { x: a.x + Math.cos(tilt) * len, y: a.y - Math.sin(tilt) * len };
  g.moveTo(a.x, a.y)
    .lineTo(end.x, end.y)
    .stroke({ width: Math.max(6, len / 6), color, cap: 'round' });
  g.circle(a.x, a.y, len / 8).fill(WIRE);
  g.circle(x + len / 2, y, len / 8).fill(WIRE);
}

function dashedBox(g: Graphics, c: Pt) {
  const [hw, hh] = [70, 46];
  const corners = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
    [-hw, -hh],
  ];
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = corners[i],
      [x1, y1] = corners[i + 1];
    const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 18);
    for (let k = 0; k < n; k += 2) {
      const t0 = k / n,
        t1 = Math.min(1, (k + 1) / n);
      g.moveTo(c.x + x0 + (x1 - x0) * t0, c.y + y0 + (y1 - y0) * t0).lineTo(
        c.x + x0 + (x1 - x0) * t1,
        c.y + y0 + (y1 - y0) * t1,
      );
    }
  }
  g.stroke({ width: 5, color: swatch.orange.line, cap: 'round' });
}
