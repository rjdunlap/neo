import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { FONT } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  alignments,
  BTN_H,
  BTN_W,
  CARD_H,
  CARD_W,
  claim,
  CLIFF_NAME,
  cliffColumn,
  cliffCreatures,
  COL_W,
  commitLook,
  cove,
  CREATURE,
  currentStep,
  fits,
  glowing,
  gull,
  help,
  isCliff,
  layersLayout,
  LENS_R,
  LOOK_H,
  LOOK_W,
  lostRow,
  makeCase,
  move,
  nearestRow,
  pieceSpan,
  pieceY,
  planFor,
  ROW_H,
  ROWS,
  roundState,
  rowCount,
  rowY,
  splitStories,
  topRow,
  SLOT_H,
  SLOT_W,
  story,
  THIRD_W,
  ties,
  type Case,
  type CliffId,
  type Claim,
  type LayersLayout,
  type Layer,
  type LookId,
  type Picture,
  type Placement,
  type Reason,
  type RoundState,
  type Story,
} from './logic';
import { MUD, MUD_LINE, SEA, ROCK, drawPicture, wavy } from './common';

/** Each level's authored first round leads its first round of a session. */
const authoredShown = new Set<number>();
const STRIPE = 0x3b3440;
const ROCK_LINE = 0x9c7a4f;
const PULSE = 0.9;

/** A layer of rock, `w`×`h` centred at (x, y): its rock (pictured layers coloured, plain ones mud), its picture and its stripe. */
function drawLayer(
  g: Graphics,
  layer: Layer,
  x: number,
  y: number,
  w: number,
  h: number,
  showStripe: boolean,
) {
  const fill = layer.picture ? ROCK[layer.picture] : MUD;
  g.rect(x - w / 2, y - h / 2, w, h)
    .fill(fill)
    .stroke({ width: 3, color: layer.picture ? ROCK_LINE : MUD_LINE });
  for (let i = 1; i < 4; i++)
    g.moveTo(x - w / 2 + 8, y - h / 2 + (h * i) / 4)
      .lineTo(x + w / 2 - 8, y - h / 2 + (h * i) / 4)
      .stroke({ width: 1.5, color: 0xffffff, alpha: 0.25 });
  if (showStripe && layer.stripe)
    g.rect(x - w / 2 + 2, y + h * 0.18, w - 4, h * 0.14).fill({ color: STRIPE, alpha: 0.85 });
  if (layer.picture) drawPicture(g, layer.picture, x, y, Math.min(1, h / 100));
}

/** A rounded white card. */
function card(w: number, h: number, line: number = wood.line): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 18)
    .fill(0xffffff)
    .stroke({ width: 5, color: line });
}

/** A magnifying glass, centred. */
function lensIcon(g: Graphics, x: number, y: number, r = 22) {
  g.circle(x, y, r).fill({ color: 0xdff4ff, alpha: 0.9 }).stroke({ width: 6, color: wood.line });
  g.moveTo(x + r * 0.72, y + r * 0.72)
    .lineTo(x + r * 1.6, y + r * 1.6)
    .stroke({ width: 9, color: wood.line, cap: 'round' });
}

/** A story card's picture: a small Shell Cove on its rows, with the lost creature's ghost in the mud or in the sea's gap. */
function storyArt(c: Case, rows: Placement): Container {
  const box = new Container();
  const g = new Graphics();
  // Seven rows at level 4 still fit the card: each row gets a little shorter.
  const n = rowCount(c),
    rh = Math.floor(84 / n),
    w = 44,
    x = -50,
    bottom = (n * rh) / 2;
  const ry = (r: number) => bottom - (r - 0.5) * rh;
  g.rect(x - w / 2, -bottom, w, n * rh).fill({ color: SEA, alpha: 0.35 });
  const pieces = cove(c);
  pieces.forEach((p, i) => {
    const span = pieceSpan(c, i);
    g.rect(x - w / 2, ry(rows[i]) + rh / 2 - span * rh, w, span * rh)
      .fill(p.picture ? ROCK[p.picture] : MUD)
      .stroke({ width: 2, color: MUD_LINE });
  });
  const lost = c.pictures[1];
  const mud = story(c, rows) === 'in-the-mud';
  const gy = ry(lostRow(c));
  g.circle(x, gy, 6).fill({ color: ink, alpha: 0.55 });
  // The big ghost: the lost creature, faint, inside a mud blob or over a wave.
  if (mud) g.roundRect(8, -32, 80, 64, 18).fill(MUD).stroke({ width: 3, color: MUD_LINE });
  else {
    g.roundRect(8, -32, 80, 64, 18).fill({ color: SEA, alpha: 0.6 });
    wavy(g, 14, 82, 22, 5, 0x3d6f8f, 4);
  }
  drawPicture(g, lost, 44, -4, 0.7, 0.45);
  g.moveTo(x + w / 2 + 4, gy)
    .lineTo(8, 0)
    .stroke({ width: 3, color: ink, alpha: 0.5 });
  box.addChild(g);
  return box;
}

/** What a look card shows: the lens over the mud, over a wavy line, or over the bottom shell. */
function lookArt(c: Case, look: LookId): Graphics {
  const g = new Graphics();
  if (look === 'lens-mud') g.rect(-46, -26, 70, 44).fill(MUD).stroke({ width: 3, color: MUD_LINE });
  else if (look === 'lens-wavy') {
    g.rect(-46, -26, 70, 20).fill(MUD).rect(-46, 4, 70, 18).fill(ROCK[c.pictures[0]]);
    wavy(g, -46, 24, -4, 4, 0x3d6f8f, 4);
  } else {
    g.rect(-46, -26, 70, 44).fill(ROCK[c.pictures[0]]).stroke({ width: 3, color: ROCK_LINE });
    drawPicture(g, c.pictures[0], -11, -4, 0.5);
  }
  lensIcon(g, 12, 6, 20);
  return g;
}

/** A level-3 cliff card: a tiny column of the cliff's layers over its name. */
function cliffArt(c: Case, id: CliffId): Container {
  const box = new Container();
  const g = new Graphics();
  const layers = cliffColumn(c, id).layers;
  const lh = 18,
    w = 60;
  layers.forEach((l, i) => {
    const y = -4 - (i + 0.5) * lh;
    g.rect(-w / 2, y - lh / 2, w, lh)
      .fill(l.picture ? ROCK[l.picture] : MUD)
      .stroke({ width: 2, color: l.picture ? ROCK_LINE : MUD_LINE });
    if (l.picture) drawPicture(g, l.picture, 0, y, 0.24);
  });
  const name = new Text({
    text: CLIFF_NAME[id].replace(' ', '\n'),
    style: { fontFamily: FONT, fontSize: 21, fontWeight: '700', fill: ink, align: 'center', lineHeight: 22 },
  });
  name.anchor.set(0.5, 0);
  name.y = 2;
  box.addChild(g, name);
  return box;
}

/** A level-3 row card: a small Gull Cliff with the new creature's ghost on the row its piece fits. */
function rowArt(c: Case, rows: Placement): Container {
  const box = new Container();
  const g = new Graphics();
  const rh = 14,
    w = 44,
    x = -50,
    bottom = (ROWS * rh) / 2;
  const ry = (r: number) => bottom - (r - 0.5) * rh;
  gull(c).forEach((l, i) =>
    g
      .rect(x - w / 2, ry(i + 1) - rh / 2, w, rh)
      .fill(l.picture ? ROCK[l.picture] : MUD)
      .stroke({ width: 2, color: MUD_LINE }),
  );
  const q = c.q!;
  const gy = ry(rows[1]);
  g.rect(x - w / 2, gy - rh / 2, w, rh).fill({ color: ROCK[q], alpha: 0.8 });
  g.circle(x, gy, 5).fill({ color: ink, alpha: 0.6 });
  g.roundRect(8, -32, 80, 64, 18).fill(ROCK[q]).stroke({ width: 3, color: ROCK_LINE });
  drawPicture(g, q, 48, -4, 0.7, 0.55);
  g.moveTo(x + w / 2 + 4, gy)
    .lineTo(8, 0)
    .stroke({ width: 3, color: ink, alpha: 0.5 });
  box.addChild(g);
  return box;
}

/** "a fan fern and a dot snail" */
const kept = (ps: Picture[]): string => ps.map((p) => `a ${CREATURE[p]}`).join(' and ');

/* The game --------------------------------------------------------------------------------------- */

interface Piece {
  index: number;
  node: Container;
  art: Graphics;
  drag: DragHandle;
  layer: Layer;
}
interface LookCard {
  look: LookId;
  node: Container;
  drag: DragHandle;
}
interface StoryCard {
  story: Story;
  node: Container;
  placement: Placement;
}

class LostLayers implements Game {
  readonly hintLabel = 'Show a hint';
  readonly c: Case;
  state: RoundState;
  busy = true;
  finished = false;
  /** The look in the lens, if it is open. */
  open: LookId | null = null;
  /** The look card in the slot. */
  slot: LookId | null = null;
  /** The stripe the look found on Shell Cove's mud, once seen. */
  stripeSeen = false;
  /** Level 3: the cliff laid beside Gull Cliff, if one is showing. */
  laid: CliffId | null = null;

  private L: LayersLayout;
  private view: View;
  private readonly bg = new Graphics();
  private readonly cliffs = new Graphics();
  /** Level 3: the laid cliff's column, its name and its ties to Gull Cliff. */
  private readonly third = new Container();
  private readonly thirdArt = new Graphics();
  private thirdBob = 0;
  /** The "older" word beside Gull Cliff's arrow, hidden while a laid cliff covers that strip. */
  private older: Text | null = null;
  private readonly fitsFace = new Container();
  private readonly layFace = new Container();
  private readonly labels = new Container();
  private readonly marks = new Graphics();
  private readonly glow = new Graphics();
  private readonly controls = new Container();
  private readonly pieceLayer = new Container();
  pieces: Piece[] = [];
  looks: LookCard[] = [];
  cards: StoryCard[] = [];
  readonly actionBtn = new Container();
  readonly cantTellBtn = new Container();
  readonly slotNode = new Container();
  private readonly cardSlots = new Graphics();
  private readonly lens = new Container();
  private readonly lensArt = new Graphics();
  /** A piece being carried, and the row it would land on. */
  private carried: { piece: number; row: number } | null = null;
  /** A red thing pulsing after It fits or a wrong claim. */
  private pulse: { reason: Reason | 'claim'; t: number } | null = null;
  private readonly greenBefore = new Set<number>();
  private t = 0;
  private destroyed = false;

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const level = planFor(ctx.level).id;
    const first = !authoredShown.has(level) && !ctx.demo;
    if (first) authoredShown.add(level);
    this.c = makeCase(level, ctx.rng, first);
    this.state = roundState(this.c);
    this.L = layersLayout(ctx.view, level);

    const s = ctx.stage;
    this.bg.eventMode = 'static';
    this.bg.on('pointerdown', () => this.closeLens());
    for (const g of [this.cliffs, this.marks, this.glow, this.cardSlots]) g.eventMode = 'none';
    this.labels.eventMode = 'none';
    this.lens.addChild(this.lensArt);
    this.third.addChild(this.thirdArt);
    this.third.eventMode = 'none';
    this.third.visible = false;
    this.lens.visible = false;
    this.lens.hitArea = new Rectangle(-4000, -4000, 8000, 8000);
    onTap(this.lens, () => this.closeLens(), { cooldown: 300 });
    s.addChild(
      this.bg,
      this.cliffs,
      this.third,
      this.labels,
      this.cardSlots,
      this.marks,
      this.controls,
      this.pieceLayer,
      this.glow,
      this.lens,
    );

    this.buildButtons();
    this.buildPieces();
    if (level === 2 || level === 3) this.buildLooks();
    for (const p of this.state.stamped) this.addCard(p, false);
    this.drawBackdrop();
    this.layout();
  }

  get misses() {
    return this.state.misses;
  }
  get hints() {
    return this.state.hints;
  }
  get level() {
    return this.state.level;
  }
  /** Levels 2 and 3 have look or cliff cards; levels 1 and 4 share the plain screen. */
  get hasCards() {
    return this.level === 2 || this.level === 3;
  }

  start() {
    if (this.level === 3) void this.ctx.instruct('lost-layers.l3-intro', { creature: this.creature });
    else if (this.level >= 4) void this.ctx.instruct('lost-layers.l4-intro');
    else if (this.hasCards) void this.ctx.instruct('lost-layers.look-intro');
    else
      void this.ctx.instruct('lost-layers.intro', {
        first: CREATURE[this.c.pictures[0]],
        top: CREATURE[this.c.pictures[2]],
      });
    this.busy = false;
  }

  /* Building -------------------------------------------------------------------------------------- */

  private buildButtons() {
    const a = this.actionBtn;
    a.addChild(
      new Graphics()
        .roundRect(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H, 22)
        .fill(swatch.green.fill)
        .stroke({ width: 5, color: swatch.green.line }),
    );
    const face = (into: Container, text: string, drawIcon: (g: Graphics) => void) => {
      const icon = new Graphics();
      drawIcon(icon);
      const label = new Text({
        text,
        style: { fontFamily: FONT, fontSize: 34, fontWeight: '700', fill: 0xffffff },
      });
      label.anchor.set(0.5);
      label.x = 22;
      into.addChild(icon, label);
      a.addChild(into);
    };
    const tick = (g: Graphics) =>
      g
        .moveTo(-72, 0)
        .lineTo(-58, 16)
        .lineTo(-34, -16)
        .stroke({ width: 9, color: 0xffffff, cap: 'round', join: 'round' });
    if (this.level === 2) face(this.layFace, 'Look', (g) => lensIcon(g, -52, -6, 20));
    else face(this.fitsFace, 'It fits', tick);
    if (this.level === 3) {
      // Level 3 lays a cliff once both rows are stamped: three small layers stand for it.
      face(this.layFace, 'Lay it', (g) => {
        for (let i = 0; i < 3; i++)
          g.rect(-78, 8 - i * 16, 46, 14)
            .fill(i === 1 ? 0xffffff : swatch.green.line)
            .stroke({ width: 3, color: 0xffffff });
      });
      this.layFace.visible = false;
    }
    a.hitArea = new Rectangle(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H);
    onTap(
      a,
      () =>
        void (this.level === 2 || (this.level === 3 && currentStep(this.state) !== 'arrange')
          ? this.pressLook()
          : this.pressFits()),
      { cooldown: 400 },
    );

    const b = this.cantTellBtn;
    b.addChild(
      new Graphics()
        .roundRect(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H, 22)
        .fill(swatch.purple.fill)
        .stroke({ width: 5, color: swatch.purple.line }),
    );
    const q = new Text({
      text: "?  Can't tell",
      style: { fontFamily: FONT, fontSize: 30, fontWeight: '700', fill: 0xffffff },
    });
    q.anchor.set(0.5);
    b.addChild(q);
    b.hitArea = new Rectangle(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H);
    onTap(b, () => void this.pressClaim('cant-tell'), { cooldown: 400 });
    this.controls.addChild(a, b);

    if (this.hasCards) {
      this.slotNode.addChild(
        new Graphics()
          .roundRect(-SLOT_W / 2, -SLOT_H / 2, SLOT_W, SLOT_H, 20)
          .fill(cream)
          .stroke({ width: 5, color: wood.line }),
      );
      const g = new Graphics();
      if (this.level === 3)
        for (let i = 0; i < 3; i++)
          g.rect(-30, 14 - i * 22, 60, 20)
            .fill(MUD)
            .stroke({ width: 3, color: MUD_LINE });
      else lensIcon(g, 0, -6, 26);
      g.alpha = 0.25;
      this.slotNode.addChild(g);
      this.slotNode.eventMode = 'none';
      this.controls.addChildAt(this.slotNode, 0);
    }
  }

  private buildPieces() {
    cove(this.c).forEach((layer, index) => {
      const node = new Container();
      const art = new Graphics();
      node.addChild(art);
      const span = pieceSpan(this.c, index);
      node.hitArea = new Rectangle(-COL_W / 2, -(span * ROW_H) / 2, COL_W, span * ROW_H);
      this.pieceLayer.addChild(node);
      const piece: Piece = { index, node, art, layer, drag: null as unknown as DragHandle };
      piece.drag = draggable(node, this.ctx.tw, {
        onPick: () => {
          sfx.brush();
          this.closeLens();
          this.carried = { piece: index, row: this.state.rows[index] };
        },
        onMove: (_x, y) => {
          if (this.carried) {
            this.carried.row = this.freeRow(index, nearestRow(this.L, y, span));
            this.drawMarks();
          }
        },
        onDrop: (x, y) => this.dropPiece(piece, x, y),
      });
      this.pieces.push(piece);
      this.drawPiece(piece);
    });
  }

  private drawPiece(p: Piece) {
    const g = p.art.clear();
    const h = pieceSpan(this.c, p.index) * ROW_H;
    drawLayer(g, p.layer, 0, 0, COL_W, h, this.stripeSeen);
    const x0 = -COL_W / 2,
      x1 = COL_W / 2;
    if (p.index === 0 || p.index === 1) wavy(g, x0, x1, -h / 2);
    if (p.index === 1 || p.index === 2) wavy(g, x0, x1, h / 2);
  }

  private buildLooks() {
    for (const look of this.c.looks) {
      const node = new Container();
      node.addChild(card(LOOK_W, LOOK_H), isCliff(look) ? cliffArt(this.c, look) : lookArt(this.c, look));
      node.hitArea = new Rectangle(-LOOK_W / 2, -LOOK_H / 2, LOOK_W, LOOK_H);
      this.controls.addChild(node);
      const lc: LookCard = { look, node, drag: null as unknown as DragHandle };
      lc.drag = draggable(node, this.ctx.tw, {
        onPick: () => this.closeLens(),
        onDrop: (x, y) => this.dropLook(lc, x, y),
      });
      this.looks.push(lc);
    }
  }

  private addCard(placement: Placement, animate: boolean) {
    const st = story(this.c, placement);
    const node = new Container();
    node.addChild(
      card(CARD_W, CARD_H, swatch.yellow.line),
      this.level === 3 ? rowArt(this.c, placement) : storyArt(this.c, placement),
    );
    node.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H);
    onTap(node, () => void this.pressClaim(st), { cooldown: 400 });
    this.controls.addChild(node);
    const sc: StoryCard = { story: st, node, placement };
    this.cards.push(sc);
    const at = this.L.cards[this.cards.length - 1];
    node.position.set(at.x, at.y);
    if (animate) {
      node.scale.set(0.2);
      void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.35, ease: ease.outBack });
      this.ctx.particles.burst(at.x, at.y, {
        kind: 'star',
        colors: [swatch.yellow.fill, 0xffffff],
        count: 10,
        speed: [80, 200],
        gravity: 0,
        life: [0.4, 0.8],
      });
    }
    this.cantTellBtn.visible = true;
  }

  private drawBackdrop() {
    const v = this.view,
      L = this.L;
    this.bg.clear().rect(0, 0, v.w, v.h).fill(0xcdeaf7);
    this.bg.rect(0, v.h * 0.55, v.w, v.h * 0.45).fill({ color: SEA, alpha: 0.7 });
    this.bg.rect(0, v.h - 90, v.w, 90).fill(0xf6e3b4);
    this.bg.hitArea = new Rectangle(0, 0, v.w, v.h);
    const n = L.rows;
    const top = L.bottom - n * ROW_H;
    const g = this.cliffs.clear();
    // Gull Cliff: the whole record. Shell Cove: an outline of its rows, and the sea's gaps fill in as the pieces move.
    gull(this.c).forEach((layer, i) =>
      drawLayer(g, layer, L.gullX + COL_W / 2, rowY(L, i + 1), COL_W, ROW_H, true),
    );
    g.rect(L.gullX, top, COL_W, n * ROW_H).stroke({ width: 5, color: ROCK_LINE });
    g.rect(L.coveX, top, COL_W, n * ROW_H).fill({ color: 0xffffff, alpha: 0.25 });
    for (let r = 0; r <= n; r++)
      g.moveTo(L.coveX, top + r * ROW_H)
        .lineTo(L.coveX + COL_W, top + r * ROW_H)
        .stroke({ width: 2, color: 0xffffff, alpha: 0.6 });
    // "Lower is older": a small arrow down beside row 1.
    const ax = L.gullX - 22,
      ay = rowY(L, 2);
    g.moveTo(ax, ay - 50)
      .lineTo(ax, ay + 80)
      .stroke({ width: 5, color: ink, alpha: 0.5, cap: 'round' });
    g.poly([ax - 10, ay + 70, ax, ay + 90, ax + 10, ay + 70]).fill({ color: ink, alpha: 0.5 });
    this.labels.removeChildren().forEach((c) => c.destroy());
    const sign = (text: string, x: number) => {
      const t = new Text({ text, style: { fontFamily: FONT, fontSize: 26, fontWeight: '700', fill: ink } });
      t.anchor.set(0.5, 1);
      t.position.set(x, top - 8);
      this.labels.addChild(t);
    };
    sign('Gull Cliff', L.gullX + COL_W / 2);
    sign('Shell Cove', L.coveX + COL_W / 2);
    const older = new Text({ text: 'older', style: { fontFamily: FONT, fontSize: 22, fill: ink } });
    older.alpha = 0.6;
    older.anchor.set(0.5);
    older.rotation = -Math.PI / 2;
    older.position.set(ax - 18, ay + 30);
    this.labels.addChild(older);
    this.older = older;
    const cs = this.cardSlots.clear();
    for (const p of L.cards)
      cs.roundRect(p.x - CARD_W / 2, p.y - CARD_H / 2, CARD_W, CARD_H, 18).stroke({
        width: 4,
        color: wood.line,
        alpha: 0.35,
      });
  }

  private layout() {
    const L = this.L;
    this.actionBtn.position.set(L.action.x, L.action.y);
    this.cantTellBtn.position.set(L.cantTell.x, L.cantTell.y);
    this.cantTellBtn.visible = this.cards.length > 0;
    this.slotNode.position.set(L.slot.x, L.slot.y);
    this.cards.forEach((c, i) => c.node.position.set(L.cards[i].x, L.cards[i].y));
    for (const p of this.pieces) void this.placePiece(p, false);
    this.looks.forEach((lc, i) => {
      lc.drag.home = this.slot === lc.look ? { ...L.slot } : { ...L.looks[i] };
      lc.node.position.set(lc.drag.home.x, lc.drag.home.y);
    });
    this.lens.position.set(L.lens.x, L.lens.y);
    this.showCliffCards();
    this.drawThird();
    this.drawMarks();
  }

  /** Level 3: the cliff cards and slot wait until both rows are stamped, and hide while a laid cliff shows. */
  private showCliffCards() {
    if (this.level !== 3) return;
    const step = currentStep(this.state);
    const show = step === 'look' && !this.laid;
    for (const lc of this.looks) lc.node.visible = show;
    this.slotNode.visible = show;
    this.layFace.visible = step !== 'arrange';
    this.fitsFace.visible = step === 'arrange';
    // Once Driftwood Point is laid, the answer is a row card: the spent Lay it button steps aside.
    this.actionBtn.visible = step !== 'claim';
  }

  /** Level 3: the laid cliff beside Gull Cliff, settled on its tie row (or bobbing, when it shares nothing). */
  private drawThird() {
    const id = this.laid;
    this.third.visible = !!id;
    if (this.older) this.older.visible = !id;
    if (!id) return;
    const L = this.L,
      g = this.thirdArt.clear();
    while (this.third.children.length > 1) this.third.removeChildAt(1).destroy();
    const col = cliffColumn(this.c, id);
    const base = col.base ?? 2;
    const x = L.third.x,
      gx = L.gullX;
    const shared = new Set([this.c.pictures[1], this.c.pictures[2]]);
    col.layers.forEach((layer, k) => {
      const y = rowY(L, base + k);
      drawLayer(g, layer, x + THIRD_W / 2, y, THIRD_W, ROW_H, false);
      const tieShared = col.base !== null && layer.picture && shared.has(layer.picture);
      if (tieShared)
        g.moveTo(x + THIRD_W + 2, y)
          .lineTo(gx - 2, y)
          .stroke({ width: 7, color: swatch.green.line, cap: 'round' });
      else if (col.base === null && layer.picture)
        for (let d = x + THIRD_W + 2; d < gx - 2; d += 8)
          g.moveTo(d, y)
            .lineTo(Math.min(d + 4, gx - 2), y)
            .stroke({ width: 4, color: 0x8a8a8a });
    });
    const top = rowY(L, base + col.layers.length - 1) - ROW_H / 2;
    g.rect(x, top, THIRD_W, col.layers.length * ROW_H).stroke({ width: 4, color: ROCK_LINE });
    const t = new Text({
      text: CLIFF_NAME[id].replace(' ', '\n'),
      style: {
        fontFamily: FONT,
        fontSize: 22,
        fontWeight: '700',
        fill: ink,
        align: 'center',
        lineHeight: 24,
      },
    });
    t.anchor.set(0.5, 1);
    t.position.set(x + THIRD_W / 2, top - 6);
    this.third.addChild(t);
  }

  private placePiece(p: Piece, animate: boolean) {
    const home = {
      x: this.L.coveX + COL_W / 2,
      y: pieceY(this.L, this.state.rows[p.index], pieceSpan(this.c, p.index)),
    };
    p.drag.home = home;
    if (animate) return p.drag.floatHome();
    p.node.position.set(home.x, home.y);
    return Promise.resolve();
  }

  /** The bottom row nearest `want` where the piece (all the rows it covers) overlaps no other piece. */
  private freeRow(piece: number, want: number): number {
    const n = this.L.rows,
      span = pieceSpan(this.c, piece);
    const clashes = (r: number) =>
      this.state.rows.some((o, i) => i !== piece && r <= o + pieceSpan(this.c, i) - 1 && o <= r + span - 1);
    for (let d = 0; d < n; d++) {
      for (const r of [want - d, want + d]) if (r >= 1 && r <= n - span + 1 && !clashes(r)) return r;
    }
    return this.state.rows[piece];
  }

  private dropPiece(p: Piece, x: number, y: number): boolean {
    this.carried = null;
    const L = this.L;
    const over =
      x > L.coveX - 60 && x < L.coveX + COL_W + 60 && y > L.bottom - L.rows * ROW_H - 60 && y < L.bottom + 60;
    if (!over || this.finished) {
      this.drawMarks();
      return false;
    }
    move(this.state, p.index, this.freeRow(p.index, nearestRow(L, y, pieceSpan(this.c, p.index))));
    sfx.tick();
    void this.placePiece(p, true);
    this.drawMarks();
    return true;
  }

  /* Marks ------------------------------------------------------------------------------------------ */

  /** The rows as they would be with the carried piece where it would land. */
  private shownRows(): Placement {
    const r = [...this.state.rows] as [number, number, number];
    if (this.carried) r[this.carried.piece] = this.carried.row;
    return r;
  }

  private drawMarks() {
    const L = this.L,
      g = this.marks.clear();
    const rows = this.shownRows();
    const t = ties(this.c, rows, this.state.looked);
    const pulsing = this.pulse ? 1 + 0.6 * Math.abs(Math.sin(this.pulse.t * 10)) : 1;
    const gx = L.gullX + COL_W,
      cx = L.coveX;
    // The sea's gaps: rows of Shell Cove between two pieces are rock the sea took.
    for (let i = 0; i < 2; i++) {
      for (let r = topRow(this.c, rows, i) + 1; r < rows[i + 1]; r++)
        g.rect(cx, rowY(L, r) - ROW_H / 2, COL_W, ROW_H).fill({ color: SEA, alpha: 0.55 });
    }
    for (const b of t.bands) {
      if (!b.red) continue;
      // Midway between the top of the piece below and the bottom of the piece above.
      const y = L.bottom - ((topRow(this.c, rows, b.gap) + rows[b.gap + 1] - 1) / 2) * ROW_H;
      const w =
        (this.pulse?.reason === 'wavy-squeezed' || this.pulse?.reason === 'out-of-order' ? 12 : 9) * pulsing;
      g.roundRect(cx - 8, y - 12, COL_W + 16, 24, 10).fill({ color: swatch.red.fill, alpha: 0.35 });
      wavy(g, cx - 6, cx + COL_W + 6, y, 7, swatch.red.line, w);
    }
    for (const tie of t.ties) {
      const y0 = rowY(L, tie.to),
        y1 = rowY(L, tie.from);
      const red = !tie.green;
      const w =
        (red && (this.pulse?.reason === 'picture-off-twin' || this.pulse?.reason === 'claim') ? 10 : 7) *
        (red ? pulsing : 1);
      // Level 3: the new creature's tie starts at Driftwood Point and reaches across Gull Cliff.
      const sx = this.level === 3 && tie.piece === 1 ? L.third.x + THIRD_W + 4 : gx + 4;
      g.moveTo(sx, y0)
        .lineTo(cx - 4, y1)
        .stroke({ width: w, color: red ? swatch.red.line : swatch.green.line, cap: 'round' });
      g.circle(sx, y0, 7)
        .circle(cx - 4, y1, 7)
        .fill(red ? swatch.red.fill : swatch.green.fill);
    }
    if (t.stripe) {
      const s = t.stripe;
      g.moveTo(gx + 4, rowY(L, s.to) + 25)
        .lineTo(cx - 4, rowY(L, s.from) + 25)
        .stroke({
          width: 7 * (s.green ? 1 : pulsing),
          color: s.green ? STRIPE : swatch.red.line,
          cap: 'round',
        });
    }
    // A short pentatonic pair when a tie turns green.
    const greenNow = new Set(t.ties.filter((x) => x.green).map((x) => x.piece));
    for (const p of greenNow)
      if (!this.greenBefore.has(p) && this.t > 0.5) {
        sfx.pluck(7);
        sfx.pluck(9, 0.2);
      }
    this.greenBefore.clear();
    for (const p of greenNow) this.greenBefore.add(p);
  }

  private drawGlow() {
    const g = this.glow.clear();
    const target = glowing(this.state);
    if (!target || this.finished) return;
    const a = 0.45 + 0.35 * Math.sin(this.t * 5);
    const L = this.L;
    const ring = (x: number, y: number, w: number, h: number) =>
      g
        .roundRect(x - w / 2 - 10, y - h / 2 - 10, w + 20, h + 20, 24)
        .stroke({ width: 10, color: swatch.yellow.fill, alpha: a });
    if (target.kind === 'fit') {
      // The plain piece's outline on the row of a fit not yet stamped (the pictured pieces too, if moved off).
      target.placement.forEach((row, i) => {
        if (this.state.rows[i] !== row || i === 1) {
          const h = pieceSpan(this.c, i) * ROW_H;
          ring(L.coveX + COL_W / 2, pieceY(L, row, pieceSpan(this.c, i)), COL_W - 20, h - 20);
        }
      });
    } else if (target.kind === 'look') {
      const lc = this.looks.find((x) => x.look === target.look);
      if (lc && lc.node.visible) ring(lc.node.x, lc.node.y, LOOK_W, LOOK_H);
    } else if (target.claim === 'cant-tell') ring(L.cantTell.x, L.cantTell.y, BTN_W, BTN_H);
    else {
      // Level 4: when both fits tell the same story, both its cards glow.
      for (const sc of this.cards.filter((x) => x.story === target.claim))
        ring(sc.node.x, sc.node.y, CARD_W, CARD_H);
    }
  }

  /* Actions ---------------------------------------------------------------------------------------- */

  private say(id: Parameters<GameContext['say']>[0], vars?: Parameters<GameContext['say']>[1]) {
    return this.ctx.say(id, vars);
  }

  /** The creature the round is about: the lost one (levels 1–2) or the one Gull Cliff never kept (level 3). */
  private get creature() {
    return CREATURE[this.level === 3 && this.c.q ? this.c.q : this.c.pictures[1]];
  }

  private async pressFits() {
    if (this.busy || this.finished) return;
    const r = fits(this.state);
    if (r.kind === 'ignored') return;
    if (r.kind === 'red') {
      sfx.boing();
      this.pulse = { reason: r.reason, t: 0 };
      this.busy = true;
      await this.say(`lost-layers.${r.reason === 'stripe' ? 'wavy-squeezed' : r.reason}`, {
        creature: this.creature,
      });
      if (this.destroyed) return;
      if (r.glow)
        void (this.level === 3
          ? this.say('lost-layers.hint-slide-row', { creature: this.creature })
          : this.say('lost-layers.hint-slide'));
      this.busy = false;
      return;
    }
    if (r.kind === 'already') {
      const sc = this.cards[r.index];
      void this.ctx.tw
        .to(sc.node, { rotation: 0.08 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(sc.node, { rotation: 0 }, { duration: 0.3, ease: ease.outBack }));
      void this.say('lost-layers.already-stamped');
      return;
    }
    sfx.bell(9);
    sfx.bell(12, 0.2);
    const firstCard = this.cards.length === 0;
    this.addCard(this.state.stamped[r.index], true);
    this.busy = true;
    await this.say(
      this.level === 3
        ? 'lost-layers.fits-row'
        : r.story !== 'in-the-mud'
          ? 'lost-layers.fits-gap'
          : this.level < 4
            ? 'lost-layers.fits-mud'
            : firstCard || story(this.c, this.state.stamped[0]) !== 'in-the-mud'
              ? 'lost-layers.fits-thick-mud'
              : 'lost-layers.fits-thick-mud-2',
      { creature: this.creature },
    );
    if (this.destroyed) return;
    if (this.level === 3) {
      if (firstCard) void this.ctx.instruct('lost-layers.another-row', { creature: this.creature });
      else {
        this.showCliffCards();
        for (const lc of this.looks) {
          lc.node.scale.set(0.3);
          void this.ctx.tw.to(lc.node.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
        }
        void this.ctx.instruct('lost-layers.cliff-intro', { creature: this.creature });
      }
    } else if (firstCard) void this.ctx.instruct('lost-layers.instruct-tell');
    else if (this.state.stamped.length === 2)
      void this.ctx.instruct(this.level >= 4 ? 'lost-layers.check-both-cards' : 'lost-layers.both-still-fit');
    this.busy = false;
  }

  private async pressClaim(what: Claim) {
    if (this.busy || this.finished) return;
    this.closeLens();
    const r = claim(this.state, what);
    if (r.kind === 'ignored') return;
    if (r.kind === 'maybe') {
      void this.say('lost-layers.maybe-another');
      return;
    }
    if (r.kind === 'not-yet') {
      void (this.level === 3
        ? this.say('lost-layers.not-yet-cliff', { creature: this.creature })
        : this.say('lost-layers.not-yet-look'));
      return;
    }
    if (r.kind === 'right') {
      await this.win(what);
      return;
    }
    sfx.boing();
    this.busy = true;
    if (r.kind === 'other-fits') {
      await Promise.all(this.pieces.map((p) => this.placePiece(p, true)));
      if (this.destroyed) return;
      this.drawMarks();
      sfx.bell(9);
      this.addCard(r.placement, true);
      // Level 4's two fits may tell the same story, so the pet asks her to compare instead of saying two stories fit.
      await (this.level >= 4
        ? this.say('lost-layers.another-fit-check')
        : this.say('lost-layers.other-fits-too', { creature: this.creature }));
    } else if (r.kind === 'both-fit') {
      await this.say('lost-layers.other-fits-too', { creature: this.creature });
    } else if (r.kind === 'same-story') {
      const mud = story(this.c, this.state.stamped[0]) === 'in-the-mud';
      await this.say(mud ? 'lost-layers.same-story-mud' : 'lost-layers.same-story-gap', {
        creature: this.creature,
      });
    } else if (r.kind === 'tied-now') {
      await this.say('lost-layers.tied-now', { creature: this.creature });
    } else {
      await Promise.all(this.pieces.map((p) => this.placePiece(p, true)));
      if (this.destroyed) return;
      this.pulse = { reason: 'claim', t: 0 };
      this.drawMarks();
      await this.say(this.level === 3 ? 'lost-layers.claim-wrong-row' : 'lost-layers.claim-wrong', {
        creature: this.creature,
      });
    }
    if (this.destroyed) return;
    if (r.glow) void this.say('lost-layers.hint-claim');
    this.busy = false;
  }

  private async win(what: Claim) {
    this.finished = true;
    this.busy = true;
    sfx.tada();
    this.ctx.pet.cheer();
    await this.say(
      what === 'cant-tell'
        ? 'lost-layers.cant-tell-right'
        : this.level === 3
          ? 'lost-layers.claim-right-row'
          : this.level >= 4
            ? what === 'in-the-mud'
              ? 'lost-layers.claim-right-thick-mud'
              : 'lost-layers.claim-right-thick-gap'
            : what === 'in-the-mud'
              ? 'lost-layers.claim-right-mud'
              : 'lost-layers.claim-right-gap',
      { creature: this.creature },
    );
    if (this.destroyed) return;
    await this.say('lost-layers.done');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.3);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /* Looks (level 2) -------------------------------------------------------------------------------- */

  private dropLook(lc: LookCard, x: number, y: number): boolean {
    if (this.busy || this.finished) return false;
    const L = this.L;
    const tapped = Math.hypot(x - lc.drag.home.x, y - lc.drag.home.y) < 25;
    if (tapped) {
      // A tap previews: the pet says what that look can see (or which creatures that cliff kept). Free.
      if (isCliff(lc.look)) {
        void this.say('lost-layers.preview-cliff', {
          cliff: CLIFF_NAME[lc.look],
          creatures: kept(cliffCreatures(this.c, lc.look)),
        });
        return false;
      }
      const line =
        lc.look === 'lens-mud'
          ? 'lost-layers.preview-mud'
          : lc.look === 'lens-wavy'
            ? 'lost-layers.preview-wavy'
            : 'lost-layers.preview-shell';
      void this.say(line, { creature: CREATURE[this.c.pictures[0]] });
      return false;
    }
    const toSlot = Math.abs(x - L.slot.x) < SLOT_W * 0.8 && Math.abs(y - L.slot.y) < SLOT_H * 0.8;
    if (!toSlot || this.state.looked) return false;
    const prev = this.looks.find((c) => c.look === this.slot && c !== lc);
    if (prev) {
      prev.drag.home = { ...L.looks[this.looks.indexOf(prev)] };
      void prev.drag.floatHome();
    }
    this.slot = lc.look;
    lc.drag.home = { ...L.slot };
    sfx.pop(9);
    return false;
  }

  private async pressLook() {
    if (this.busy || this.finished || this.state.looked) return;
    if (!this.slot) {
      sfx.boing();
      void (this.level === 3 ? this.say('lost-layers.pick-cliff') : this.say('lost-layers.hint-look'));
      return;
    }
    const look = this.slot;
    const r = commitLook(this.state, look);
    if (r.kind === 'ignored') return;
    this.busy = true;
    if (isCliff(look)) {
      await this.layCliff(look, r);
      if (this.destroyed) return;
      this.busy = false;
      return;
    }
    this.openLens(look);
    if (r.kind === 'informative') {
      sfx.bell(12);
      this.stripeSeen = true;
      for (const p of this.pieces) this.drawPiece(p);
      this.drawMarks();
      await this.say(r.stripe ? 'lost-layers.stripe-found' : 'lost-layers.stripe-missing', {
        creature: this.creature,
      });
      if (this.destroyed) return;
      // The look is spent, so the line the guide repeats stops asking for one.
      void this.ctx.instruct('lost-layers.instruct-which');
    } else {
      sfx.boing();
      await this.say(
        look === 'lens-wavy' ? 'lost-layers.look-wavy-nothing' : 'lost-layers.look-shell-known',
        { creature: CREATURE[this.c.pictures[0]] },
      );
      if (this.destroyed) return;
      const lc = this.looks.find((c) => c.look === look)!;
      this.slot = null;
      lc.drag.home = { ...this.L.looks[this.looks.indexOf(lc)] };
      void lc.drag.floatHome();
      if (r.glow) void this.say('lost-layers.hint-look');
    }
    if (this.destroyed) return;
    this.busy = false;
  }

  /** Level 3: lay a cliff card's cliff beside Gull Cliff. Driftwood Point stays; another shows why it cannot help until a tap closes it. */
  private async layCliff(id: CliffId, r: ReturnType<typeof commitLook>) {
    this.laid = id;
    this.showCliffCards();
    this.drawThird();
    this.third.y = -400;
    this.thirdBob = -1;
    sfx.brush();
    await this.ctx.tw.to(this.third, { y: 0 }, { duration: 0.5, ease: ease.outBack });
    if (this.destroyed || this.laid !== id) return;
    this.thirdBob = 0;
    const lc = this.looks.find((c) => c.look === id)!;
    this.slot = null;
    lc.drag.home = { ...this.L.looks[this.looks.indexOf(lc)] };
    lc.node.position.set(lc.drag.home.x, lc.drag.home.y);
    if (r.kind === 'informative') {
      // drawMarks plays the green pair if the new creature's piece already sits on its row.
      this.showCliffCards();
      this.drawMarks();
      await this.say('lost-layers.cliff-ties', { creature: this.creature });
      if (this.destroyed) return;
      void this.ctx.instruct('lost-layers.instruct-row', { creature: this.creature });
      return;
    }
    sfx.boing();
    // An uninformative cliff stays until a tap anywhere closes it, like the lens.
    this.open = id;
    this.lensArt.clear();
    this.lens.scale.set(1);
    this.lens.visible = true;
    await this.say(id === 'cliff-new' ? 'lost-layers.cliff-floats' : 'lost-layers.cliff-no-new', {
      creature: this.creature,
    });
    if (this.destroyed || this.laid !== id) return;
    if (r.kind === 'useless' && r.glow)
      void this.say('lost-layers.hint-cliff', { cliff: CLIFF_NAME['cliff-both'] });
  }

  private openLens(look: LookId) {
    this.open = look;
    sfx.bell(14, 0.15);
    const g = this.lensArt.clear();
    const R = LENS_R;
    g.circle(0, 0, R + 12)
      .fill(wood.light)
      .stroke({ width: 8, color: wood.line });
    g.circle(0, 0, R).fill(MUD);
    if (look === 'lens-mud') {
      for (let i = 0; i < 26; i++)
        g.circle(
          Math.cos(i * 2.4) * R * 0.75 * ((i % 5) / 5 + 0.2),
          Math.sin(i * 2.4) * R * 0.75 * ((i % 4) / 4 + 0.2),
          4,
        ).fill({ color: MUD_LINE, alpha: 0.6 });
      if (this.c.stripe) g.rect(-R * 0.98, 10, R * 1.96, 34).fill({ color: STRIPE, alpha: 0.9 });
    } else if (look === 'lens-wavy') {
      g.rect(-R, 0, 2 * R, R).fill(ROCK[this.c.pictures[0]]);
      g.rect(-R, -R, 2 * R, R - 20).fill({ color: SEA, alpha: 0.8 });
      wavy(g, -R, R, -10, 14, 0x3d6f8f, 8);
    } else {
      g.circle(0, 0, R).fill(ROCK[this.c.pictures[0]]);
      drawPicture(g, this.c.pictures[0], -40, -30, 1.1);
      drawPicture(g, this.c.pictures[0], 40, 40, 1.1);
    }
    g.circle(0, 0, R).stroke({ width: 6, color: 0xffffff, alpha: 0.5 });
    this.lens.visible = true;
    this.lens.scale.set(0.3);
    void this.ctx.tw.to(this.lens.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
  }

  private closeLens() {
    if (!this.open) return;
    this.open = null;
    this.lens.visible = false;
    if (this.level === 3 && !this.state.looked) {
      this.laid = null;
      this.showCliffCards();
      this.drawThird();
    }
  }

  /* Help ------------------------------------------------------------------------------------------- */

  askForHint() {
    if (this.finished) return;
    help(this.state);
    const step = currentStep(this.state);
    if (this.level === 3 && step === 'arrange')
      void this.say('lost-layers.hint-slide-row', { creature: this.creature });
    else if (this.level === 3 && step === 'look')
      void this.say('lost-layers.hint-cliff', { cliff: CLIFF_NAME['cliff-both'] });
    else
      void this.say(
        step === 'arrange'
          ? 'lost-layers.hint-slide'
          : step === 'look'
            ? 'lost-layers.hint-look'
            : 'lost-layers.hint-claim',
      );
  }

  restart() {
    if (this.finished) return;
    const keep = { misses: this.state.misses, hints: this.state.hints };
    this.state = roundState(this.c);
    Object.assign(this.state, keep);
    for (const c of this.cards) c.node.destroy({ children: true });
    this.cards = [];
    for (const p of this.state.stamped) this.addCard(p, false);
    this.slot = null;
    this.stripeSeen = false;
    for (const p of this.pieces) this.drawPiece(p);
    this.closeLens();
    this.laid = null;
    this.layout();
    this.busy = false;
  }

  /* Frame ------------------------------------------------------------------------------------------ */

  update(dt: number) {
    this.t += dt;
    if (this.laid === 'cliff-new' && this.third.visible && this.thirdBob >= 0) {
      // Kelp Ledge shares nothing with Gull Cliff, so it never settles.
      this.thirdBob += dt;
      this.third.y = Math.sin(this.thirdBob * 2.2) * 40;
    }
    if (this.pulse) {
      this.pulse.t += dt;
      if (this.pulse.t > PULSE) this.pulse = null;
      this.drawMarks();
    }
    this.drawGlow();
  }

  resize(view: View) {
    this.view = view;
    this.L = layersLayout(view, this.level);
    this.drawBackdrop();
    this.layout();
  }

  /* Bot -------------------------------------------------------------------------------------------- */

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (
      this.busy ||
      this.finished ||
      this.pieces.some((p) => p.drag.dragging) ||
      this.looks.some((l) => l.drag.dragging)
    )
      return null;
    const s = this.state,
      L = this.L;
    if (this.open) return { tap: { on: this.lens }, pause: 0.6 };
    const dragTo = (rows: Placement): TouchIntent | null => {
      const i = rows.findIndex((r, j) => s.rows[j] !== r);
      if (i < 0) return null;
      return {
        drag: { on: this.pieces[i].node },
        to: { on: this.ctx.stage, x: L.coveX + COL_W / 2, y: pieceY(L, rows[i], pieceSpan(s.c, i)) },
        pause: 0.8,
      };
    };
    if (s.level !== 2 && s.stamped.length < 2) {
      const target = alignments(s.c).find((p) => !s.stamped.some((x) => x[1] === p[1]))!;
      return dragTo(target) ?? { tap: { on: this.actionBtn }, pause: 1.6 };
    }
    if (s.level === 3) {
      if (!s.looked) {
        if (this.slot !== 'cliff-both') {
          const lc = this.looks.find((x) => x.look === 'cliff-both')!;
          return { drag: { on: lc.node }, to: { on: this.ctx.stage, x: L.slot.x, y: L.slot.y }, pause: 0.6 };
        }
        return { tap: { on: this.actionBtn }, pause: 1.6 };
      }
      const sc = this.cards.find((x) => x.story === (this.c.qRow === 3 ? 'row-3' : 'row-4'))!;
      return dragTo(sc.placement) ?? { tap: { on: sc.node } };
    }
    if (s.level < 2 || s.level >= 4) {
      // Can't tell when the two fits disagree; level 4's same-story rounds tap that story's card.
      if (splitStories(s.c)) return { tap: { on: this.cantTellBtn } };
      const sc = this.cards.find((x) => x.story === story(s.c, s.stamped[0]))!;
      return { tap: { on: sc.node } };
    }
    if (!s.looked) {
      if (this.slot !== 'lens-mud') {
        const lc = this.looks.find((x) => x.look === 'lens-mud')!;
        return { drag: { on: lc.node }, to: { on: this.ctx.stage, x: L.slot.x, y: L.slot.y }, pause: 0.6 };
      }
      return { tap: { on: this.actionBtn }, pause: 1.6 };
    }
    const survivor = this.c.stripe ? 'in-the-mud' : 'washed-away';
    const sc = this.cards.find((x) => x.story === survivor)!;
    return dragTo(sc.placement) ?? { tap: { on: sc.node } };
  }

  destroy() {
    this.destroyed = true;
    for (const p of this.pieces) p.drag.destroy();
    for (const l of this.looks) l.drag.destroy();
    this.bg.removeAllListeners();
    this.lens.removeAllListeners();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new LostLayers(ctx);
