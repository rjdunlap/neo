import { Container, type FederatedPointerEvent, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap, palmOnGlass } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { LineId } from '../../content/voice-script';
import { FONT } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  accepted,
  answer,
  CARD_H,
  CARD_W,
  check,
  CHECK_H,
  CHECK_W,
  colX,
  columnDiff,
  contacts,
  glowing,
  help,
  informativeSpot,
  inPuddle,
  LANDMARKS,
  landmarkOf,
  LANE_PAD,
  lanesFor,
  littleOf,
  LITTLE_PAD,
  makerOf,
  makersFor,
  LENS_R,
  makeRound,
  markY,
  MOVEMENTS,
  nearestCol,
  observed,
  orderedSpots,
  pathEnd,
  pathK,
  pathPoint,
  planFor,
  PLAY_R,
  remaining,
  roundState,
  rowY,
  SLOT_H,
  SLOT_W,
  stamp,
  trackLayout,
  type CardId,
  type Contact,
  type Heading,
  type Maker,
  type Mark,
  type Mismatch,
  type MoveId,
  type Observed,
  type Rect,
  type Round,
  type RoundState,
  type Spot,
  type TrackLayout,
} from './logic';
import {
  MUD,
  MUD_DARK,
  MUD_LINE,
  GHOST,
  LITTLE_LINE,
  drawLandmark,
  drawLittlePad,
  drawPad,
  drawWalker,
} from './common';

/** Each level's authored first round leads its first round of a session. */
const authoredShown = new Set<number>();
const CLEAR = 0xf4f0e6;
const PUDDLE = 0x7cc7ec;
/** Seconds per contact in a replay; a replay takes about two seconds. */
const STEP = 0.26;
const STEPS = [5, 7, 9, 10, 12, 14, 15, 17];

/** A card's short label (the pet speaks the full name); a pair card's has the big walker's line, then the little one's. */
const SHORT: Record<MoveId, string> = {
  walk: 'walked',
  hop: 'hopped',
  'walk-back': 'walked back',
  'hop-back': 'hopped back',
  'walk-stand-walk': 'walked, stopped',
  'walk-then-hop': 'walked, hopped',
  'turn-shell': 'turned at the shell',
  'turn-stick': 'turned at the stick',
  'turn-fern': 'turned at the fern',
  'turn-rock': 'turned at the rock',
  'walk+walk-back': 'walked\nwalked back',
  'walk-back+walk': 'walked back\nwalked',
  'walk+hop-back': 'walked\nhopped back',
  'hop+walk-then-hop': 'hopped\nwalk, hop',
  'hop+walk': 'hopped\nwalked',
  'walk+walk-then-hop': 'walked\nwalk, hop',
};
const spotKey = (s: Spot) => `${makerOf(s)}:${s.lane}:${s.col}`;
/** Seconds per contact in a level 5 replay, where both walkers' contacts share one replay. */
const PAIR_STEP = 0.16;

/** A pair card's picture (level 5): the big walker's prints on top, the little walker's smaller prints below. */
function miniPair(id: MoveId): Graphics {
  const g = new Graphics();
  const m = MOVEMENTS[id];
  const big = bigOfCard(id),
    little = littleOf(m)!;
  const cols = 8,
    cw = 120 / cols;
  g.roundRect(-64, -40, 128, 80, 10).fill(MUD);
  g.moveTo(-58, 0).lineTo(58, 0).stroke({ width: 2, color: MUD_LINE, alpha: 0.8 });
  for (const mk of stamp(big, cols))
    drawPad(g, -60 + (mk.col + 0.5) * cw, mk.row === 0 ? -29 : -13, mk.heading, MUD_DARK, 1, 0.26);
  for (const mk of stamp(little, cols))
    drawLittlePad(g, -60 + (mk.col + 0.5) * cw, mk.row === 0 ? 12 : 26, mk.heading, 1, 0.2);
  return g;
}
const bigOfCard = (id: MoveId) => MOVEMENTS[id.split('+')[0] as MoveId];

/** A card's little picture: the movement's prints on a short strip, with an arrow the way it went. */
function miniPrints(id: MoveId): Graphics {
  const little = littleOf(MOVEMENTS[id]);
  if (little) return miniPair(id);
  const lm = landmarkOf(id);
  if (lm) return miniTurn(lm);
  const g = new Graphics();
  const m = MOVEMENTS[id];
  const cols = id === 'walk-then-hop' ? 8 : 6;
  const cw = 120 / cols,
    s = id === 'walk-then-hop' ? 0.3 : 0.38;
  g.roundRect(-64, -34, 128, 68, 10).fill(MUD);
  for (const mk of stamp(m, cols))
    drawPad(g, -60 + (mk.col + 0.5) * cw, mk.row === 0 ? -20 : 2, mk.heading, MUD_DARK, 1, s);
  if (id === 'walk-stand-walk') {
    // A little pause sign over the middle: two bars, where it stood to look.
    const x = -60 + 4 * cw;
    g.roundRect(x - 7, -32, 5, 12, 2)
      .roundRect(x + 2, -32, 5, 12, 2)
      .fill(ink);
  }
  const ay = 22,
    h = m.heading;
  g.moveTo(-26 * h, ay)
    .lineTo(24 * h, ay)
    .stroke({ width: 4, color: 0xffffff, alpha: 0.85, cap: 'round' });
  g.poly([22 * h, ay - 7, 32 * h, ay, 22 * h, ay + 7]).fill({ color: 0xffffff, alpha: 0.85 });
  return g;
}

/** A turn card's little picture: a U of four prints out along the top and back along the bottom, round its landmark. */
function miniTurn(lm: NonNullable<ReturnType<typeof landmarkOf>>): Graphics {
  const g = new Graphics();
  g.roundRect(-64, -34, 128, 68, 10).fill(MUD);
  for (const [x, y, h] of [
    [-44, -16, 1],
    [-14, -16, 1],
    [-14, 14, -1],
    [-44, 14, -1],
  ] as const)
    drawPad(g, x, y, h, MUD_DARK, 1, 0.38);
  // The way it went: out along the top, round, and back along the bottom.
  g.moveTo(-40, -5)
    .lineTo(4, -5)
    .arc(4, 0, 5, -Math.PI / 2, Math.PI / 2)
    .lineTo(-22, 5)
    .stroke({ width: 3, color: 0xffffff, alpha: 0.85, cap: 'round', join: 'round' });
  g.poly([-20, 0, -30, 5, -20, 10]).fill({ color: 0xffffff, alpha: 0.85 });
  drawLandmark(g, lm, 40, 14, 0.85);
  return g;
}

/** The Can't tell card: two little ghosts and a question mark. */
function cantTellArt(): Graphics {
  const g = new Graphics();
  for (const x of [-34, 34]) {
    g.ellipse(x, -8, 20, 22).fill({ color: GHOST, alpha: 0.75 });
    g.ellipse(x + 18, -16, 8, 6).fill({ color: GHOST, alpha: 0.75 });
  }
  g.circle(0, -42, 4).fill(ink);
  g.moveTo(-10, -6)
    .quadraticCurveTo(-10, -26, 2, -26)
    .quadraticCurveTo(14, -26, 12, -14)
    .quadraticCurveTo(10, -6, 0, 0)
    .lineTo(0, 10)
    .stroke({ width: 6, color: swatch.purple.line, cap: 'round' });
  g.circle(0, 24, 4.5).fill(swatch.purple.line);
  return g;
}

function playIcon(): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .circle(0, 0, PLAY_R)
      .fill(swatch.blue.fill)
      .stroke({ width: 5, color: swatch.blue.line })
      .poly([-14, -20, 22, 0, -14, 20])
      .fill(0xffffff),
  );
  c.hitArea = new Rectangle(-PLAY_R, -PLAY_R, 2 * PLAY_R, 2 * PLAY_R);
  return c;
}

/* The game --------------------------------------------------------------------------------------- */

interface CardNode {
  id: CardId;
  node: Container;
  face: Container;
  play: Container | null;
}
interface Replay {
  id: MoveId;
  t: number;
  heard: number;
  slow?: boolean;
}

const MOVE_LINE: Record<MoveId, LineId> = {
  walk: 'trackway-tales.fits-walk',
  'walk-stand-walk': 'trackway-tales.fits-walk',
  hop: 'trackway-tales.fits-hop',
  'walk-back': 'trackway-tales.fits-back',
  'hop-back': 'trackway-tales.fits-back',
  'walk-then-hop': 'trackway-tales.fits-switch',
  'turn-shell': 'trackway-tales.fits-turn',
  'turn-stick': 'trackway-tales.fits-turn',
  'turn-fern': 'trackway-tales.fits-turn',
  'turn-rock': 'trackway-tales.fits-turn',
  'walk+walk-back': 'trackway-tales.fits-two',
  'walk-back+walk': 'trackway-tales.fits-two',
  'walk+hop-back': 'trackway-tales.fits-two',
  'hop+walk-then-hop': 'trackway-tales.fits-two',
  'hop+walk': 'trackway-tales.fits-two',
  'walk+walk-then-hop': 'trackway-tales.fits-two',
};
const MISMATCH_LINE: Record<Mismatch, LineId> = {
  extra: 'trackway-tales.extra-mark',
  missing: 'trackway-tales.missing-mark',
  toe: 'trackway-tales.wrong-toe',
};

class TrackwayTales implements Game {
  readonly hintLabel = 'Show a hint';
  readonly round: Round;
  readonly o: Observed;
  state: RoundState;
  busy = true;
  finished = false;
  /** The card on the study board. */
  slot: CardId | null = null;
  /** The movement whose ghost prints are on the practice strip, and how far along it the walker is (in columns, its own order). */
  shown: MoveId | null = null;
  pos = -1;
  replay: Replay | null = null;
  /** Every movement replayed at least once (the bot replays each before choosing). */
  readonly played = new Set<MoveId>();
  /** The mark in the magnifier. */
  open: Mark | null = null;
  /** Green and orange spots on the mud after a Check, keyed lane:col. */
  private marksLit = new Map<string, { spot: Spot; kind: 'green' | 'orange' }>();
  /** The spot the hint rings on both strips. */
  ring: Spot | null = null;
  /** Level 4's strips hold two lanes: the way out above, the way back below. */
  readonly lanes: 1 | 2;
  /** Level 5: two walkers' prints share the one lane. */
  readonly makers: 1 | 2;
  private stampText = '';
  private readonly bow = { v: 0 };

  L: TrackLayout;
  private view: View;
  private readonly bg = new Graphics();
  private readonly strips = new Graphics();
  private readonly ghostPrints = new Graphics();
  private readonly overlay = new Graphics();
  private readonly lit = new Graphics();
  private readonly puddles = new Graphics();
  private readonly landmarks = new Graphics();
  private readonly walker = new Graphics();
  private readonly littleWalker = new Graphics();
  readonly scrubArea = new Container();
  readonly mudArea = new Container();
  private readonly cardLayer = new Container();
  cards: CardNode[] = [];
  readonly slotNode = new Container();
  private readonly slotArt = new Container();
  private readonly slotLabel = new Text({
    text: '',
    style: {
      fontFamily: FONT,
      fontSize: 22,
      fontWeight: '700',
      fill: swatch.green.line,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: SLOT_W - 16,
    },
  });
  readonly checkBtn = new Container();
  private readonly glow = new Graphics();
  private readonly lens = new Container();
  private readonly lensArt = new Graphics();
  private readonly lensLabel = new Text({
    text: '',
    style: { fontFamily: FONT, fontSize: 26, fontWeight: '700', fill: ink },
  });
  private scrubId: number | null = null;
  private t = 0;
  private destroyed = false;
  private readonly onWindowUp = (e: PointerEvent) => {
    if (e.pointerId === this.scrubId) this.scrubId = null;
  };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    const level = planFor(ctx.level).id;
    const first = !authoredShown.has(level) && !ctx.demo;
    if (first) authoredShown.add(level);
    this.round = makeRound(level, ctx.rng, first);
    this.o = observed(this.round.c);
    this.state = roundState(this.round);
    this.L = trackLayout(ctx.view, level);
    this.lanes = lanesFor(level);
    this.makers = makersFor(level);

    const s = ctx.stage;
    this.bg.eventMode = 'static';
    this.bg.on('pointerdown', () => this.closeLens());
    for (const g of [
      this.strips,
      this.ghostPrints,
      this.overlay,
      this.lit,
      this.puddles,
      this.landmarks,
      this.walker,
      this.littleWalker,
      this.glow,
    ])
      g.eventMode = 'none';
    this.lens.eventMode = 'none';
    this.lensLabel.anchor.set(0.5);
    this.lensLabel.y = -LENS_R + 34;
    this.lensLabel.visible = false;
    this.lens.addChild(this.lensArt, this.lensLabel);
    this.lens.visible = false;

    this.scrubArea.eventMode = 'static';
    this.scrubArea.cursor = 'grab';
    this.scrubArea.on('pointerdown', (e) => this.scrubDown(e));
    this.scrubArea.on('globalpointermove', (e) => this.scrubMove(e));
    this.ctx.listen(window, 'pointerup', this.onWindowUp, true);
    this.ctx.listen(window, 'pointercancel', this.onWindowUp, true);
    onTap(this.mudArea, (e) => this.tapMud(e), { cooldown: 200 });

    s.addChild(
      this.bg,
      this.strips,
      this.lit,
      this.ghostPrints,
      this.overlay,
      this.puddles,
      this.landmarks,
      this.walker,
      this.littleWalker,
      this.scrubArea,
      this.mudArea,
      this.cardLayer,
      this.slotNode,
      this.checkBtn,
      this.glow,
      this.lens,
    );
    this.buildCards();
    this.buildBoard();
    this.layout();
    if (this.round.magnified) this.openLens(this.round.magnified, false);
  }

  get misses() {
    return this.state.misses;
  }
  get hints() {
    return this.state.hints;
  }
  get level() {
    return this.round.c.level;
  }

  start() {
    if (this.makers === 2) {
      // The magnifier starts on a little walker's mark: say once that the little prints are the little one's.
      void this.ctx.instruct('trackway-tales.instruct-two').then(() => {
        if (!this.destroyed && this.open) void this.ctx.say('trackway-tales.little-feet');
      });
      this.busy = false;
      return;
    }
    if (this.lanes === 2) {
      // The magnifier starts on a way-back mark: say once that those toes point home.
      void this.ctx.instruct('trackway-tales.instruct-turn').then(() => {
        if (!this.destroyed && this.open) void this.ctx.say('trackway-tales.back-row');
      });
      this.busy = false;
      return;
    }
    const line: LineId =
      this.level >= 3
        ? 'trackway-tales.instruct-puddle'
        : this.level === 2
          ? 'trackway-tales.instruct-toes'
          : 'trackway-tales.intro';
    void this.ctx.instruct(line).then(() => {
      if (!this.destroyed && this.level === 1) void this.ctx.say('trackway-tales.mud-dried');
    });
    this.busy = false;
  }

  /* Building -------------------------------------------------------------------------------------- */

  private buildCards() {
    for (const id of this.round.cards) {
      const node = new Container();
      const face = new Container();
      const cant = id === 'cant-tell';
      face.addChild(
        new Graphics()
          .roundRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 18)
          .fill(0xffffff)
          .stroke({ width: 5, color: cant ? swatch.purple.line : wood.line }),
      );
      const art = cant ? cantTellArt() : miniPrints(id);
      art.y = cant ? -40 : -80;
      const label = new Text({
        // At level 4 the walk that does not turn says so, beside the turn cards.
        text: cant ? "Can't tell" : id === 'walk' && this.lanes === 2 ? 'walked straight on' : SHORT[id],
        style: {
          fontFamily: FONT,
          // 21 with a tight line keeps two lines above the Play button and over 10 px on a sideways phone.
          fontSize: 21,
          lineHeight: 22,
          fontWeight: '700',
          fill: ink,
          align: 'center',
          wordWrap: true,
          wordWrapWidth: CARD_W - 14,
        },
      });
      label.anchor.set(0.5, 0);
      label.y = cant ? 30 : -40;
      face.addChild(art, label);
      node.addChild(face);
      // The card is chosen by its upper part; the Play button below it replays.
      const chooseH = cant ? CARD_H : CARD_H - 2 * PLAY_R - 20;
      face.hitArea = new Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, chooseH);
      onTap(face, () => this.choose(id), { cooldown: 300 });
      let play: Container | null = null;
      if (!cant) {
        play = playIcon();
        play.y = CARD_H / 2 - PLAY_R - 10;
        onTap(play, () => this.pressPlay(id), { cooldown: 300 });
        node.addChild(play);
      }
      this.cardLayer.addChild(node);
      this.cards.push({ id, node, face, play });
    }
  }

  private buildBoard() {
    const page = new Graphics()
      .roundRect(-SLOT_W / 2, -SLOT_H / 2, SLOT_W, SLOT_H, 16)
      .fill(cream)
      .stroke({ width: 5, color: wood.line });
    for (let i = 1; i < 5; i++)
      page
        .moveTo(-SLOT_W / 2 + 12, -SLOT_H / 2 + i * 28)
        .lineTo(SLOT_W / 2 - 12, -SLOT_H / 2 + i * 28)
        .stroke({ width: 2, color: swatch.blue.light });
    this.slotLabel.anchor.set(0.5);
    this.slotLabel.y = 48;
    this.slotNode.addChild(page, this.slotArt, this.slotLabel);
    this.slotNode.hitArea = new Rectangle(-SLOT_W / 2, -SLOT_H / 2, SLOT_W, SLOT_H);
    onTap(
      this.slotNode,
      () => {
        if (!this.busy && this.slot) {
          this.slot = null;
          sfx.pop(5);
          this.drawSlot();
        }
      },
      { cooldown: 300 },
    );

    const b = this.checkBtn;
    b.addChild(
      new Graphics()
        .roundRect(-CHECK_W / 2, -CHECK_H / 2, CHECK_W, CHECK_H, 22)
        .fill(swatch.green.fill)
        .stroke({ width: 5, color: swatch.green.line }),
    );
    b.addChild(
      new Graphics()
        .moveTo(-62, 0)
        .lineTo(-50, 14)
        .lineTo(-30, -14)
        .stroke({ width: 8, color: 0xffffff, cap: 'round', join: 'round' }),
    );
    const t = new Text({
      text: 'Check',
      style: { fontFamily: FONT, fontSize: 32, fontWeight: '700', fill: 0xffffff },
    });
    t.anchor.set(0.5);
    t.x = 18;
    b.addChild(t);
    b.hitArea = new Rectangle(-CHECK_W / 2, -CHECK_H / 2, CHECK_W, CHECK_H);
    onTap(b, () => void this.pressCheck(), { cooldown: 400 });
  }

  private layout() {
    const L = this.L,
      v = this.view;
    this.bg.clear().rect(0, 0, v.w, v.h).fill(0xcdeaf7);
    this.bg.rect(0, L.mud.y + 40, v.w, v.h).fill(0xf6e3b4);
    this.bg.hitArea = new Rectangle(0, 0, v.w, v.h);
    this.scrubArea.hitArea = new Rectangle(L.practice.x, L.practice.y, L.practice.w, L.practice.h);
    this.mudArea.hitArea = new Rectangle(L.mud.x, L.mud.y, L.mud.w, L.mud.h);
    this.cards.forEach((c, i) => c.node.position.set(L.cards[i].x, L.cards[i].y));
    this.slotNode.position.set(L.slot.x, L.slot.y);
    this.checkBtn.position.set(L.check.x, L.check.y);
    this.lens.position.set(L.lens.x, L.lens.y);
    this.drawStrips();
    this.drawGhost();
    this.drawLit();
    this.drawCards();
    this.drawSlot();
  }

  /* Drawing ---------------------------------------------------------------------------------------- */

  private drawStrips() {
    const L = this.L,
      g = this.strips.clear(),
      c = this.round.c;
    const strip = (r: Rect, fill: number, line: number) =>
      g
        .roundRect(r.x - 8, r.y, r.w + 16, r.h, 16)
        .fill(fill)
        .stroke({ width: 4, color: line });
    strip(L.practice, CLEAR, 0xc9c2b0);
    strip(L.mud, MUD, MUD_LINE);
    // Dry cracks in the mud, the same every time.
    for (let i = 0; i < c.cols * 2; i++) {
      const x = L.mud.x + ((i * 53) % L.mud.w),
        y = L.mud.y + 18 + ((i * 37) % (L.mud.h - 36));
      g.moveTo(x, y)
        .lineTo(x + 14, y + 9)
        .lineTo(x + 22, y + 4)
        .stroke({ width: 2, color: MUD_LINE, alpha: 0.7 });
    }
    for (let col = 1; col < c.cols; col++) {
      const x = L.mud.x + col * L.colW;
      g.moveTo(x, L.practice.y + 10)
        .lineTo(x, L.practice.y + L.practice.h - 10)
        .stroke({ width: 1.5, color: 0xd8d0bc });
    }
    // Level 4: a faint dashed line splits each strip into the way out (above) and the way back (below).
    if (this.lanes === 2)
      for (const [r, color] of [
        [L.practice, 0xc9c2b0],
        [L.mud, MUD_LINE],
      ] as const)
        for (let x = r.x + 6; x < r.x + r.w - 6; x += 22)
          g.moveTo(x, r.y + r.h / 2)
            .lineTo(Math.min(x + 12, r.x + r.w - 6), r.y + r.h / 2)
            .stroke({ width: 2.5, color, alpha: 0.8, cap: 'round' });
    // Level 5's sorting look: with the lens open, the open print's walker is outlined and the other walker dims.
    const sortBy = this.makers === 2 && this.open ? makerOf(this.open) : null;
    for (const m of this.o.marks) {
      const x = colX(L, m.col),
        y = this.markY(L.mud, m);
      const mine = sortBy === null || makerOf(m) === sortBy;
      if (sortBy !== null && mine) drawPad(g, x, y, m.heading, 0xfff8e6, 1, this.padScale(m) * 1.3);
      if (makerOf(m) === 1) drawLittlePad(g, x, y, m.heading, mine ? 1 : 0.5, this.padScale(m));
      else drawPad(g, x, y, m.heading, MUD_DARK, mine ? 1 : 0.5, this.padScale(m));
    }
    const p = this.puddles.clear();
    if (c.puddle) {
      const x0 = L.mud.x + c.puddle.from * L.colW,
        x1 = L.mud.x + (c.puddle.to + 1) * L.colW;
      for (const r of [L.practice, L.mud]) {
        p.ellipse((x0 + x1) / 2, r.y + r.h / 2, (x1 - x0) / 2 + 10, r.h / 2 - 6)
          .fill({ color: PUDDLE, alpha: 0.92 })
          .stroke({ width: 4, color: swatch.blue.line });
        p.ellipse((x0 + x1) / 2 - 20, r.y + r.h / 2 - 22, 30, 8).fill({ color: 0xffffff, alpha: 0.5 });
      }
    }
    // Level 4's landmarks stand on the top edge of both strips, above any puddle, so a hidden turn still has its name.
    const lg = this.landmarks.clear();
    if (this.lanes === 2)
      for (const lm of LANDMARKS)
        for (const r of [L.practice, L.mud]) drawLandmark(lg, lm.id, colX(L, lm.col), r.y + 6);
  }

  /** A print's scale: smaller at level 4, where four rows share the strip, and for level 5's little walker. */
  private padScale(m?: { maker?: Maker }) {
    if (m && makerOf(m) === 1) return LITTLE_PAD;
    return this.lanes === 2 ? LANE_PAD : 1;
  }

  /** The y of a print on a strip at this level. */
  private markY(strip: Rect, m: Mark): number {
    return markY(strip, m, this.lanes, this.makers);
  }

  /** The contacts of the shown movement, each with its place in the movement's own order. */
  private shownContacts(): { k: number; c: Contact }[] {
    if (!this.shown) return [];
    const m = MOVEMENTS[this.shown],
      cols = this.round.c.cols;
    const little = littleOf(m);
    if (little) {
      // Both walkers set off together: each contact sits at its own walker's place along its own path, so the
      // replay (sorted by place) presses both walkers' prints side by side.
      const big = bigOfCard(m.id);
      const one = (mv: typeof m, maker: Maker) =>
        contacts(mv, cols).map((c) => ({
          k: pathK(mv, cols, { lane: 0, col: c.col }),
          c: { ...c, marks: c.marks.map((x) => ({ ...x, maker })) },
        }));
      return [...one(big, 0), ...one(little, 1)].sort((a, b) => a.k - b.k);
    }
    return contacts(m, cols).map((c) => ({
      k: pathK(m, cols, { lane: c.marks[0]?.lane ?? 0, col: c.col }),
      c,
    }));
  }

  private ghostPad(g: Graphics, m: Mark) {
    drawPad(g, colX(this.L, m.col), this.markY(this.L.practice, m), m.heading, GHOST, 0.75, this.padScale(m));
  }

  private drawGhost() {
    const L = this.L,
      g = this.ghostPrints.clear();
    const cols = this.round.c.cols;
    const m = MOVEMENTS[this.shown ?? 'walk'];
    const list = this.shownContacts();
    const n = this.replay ? Math.floor(this.replay.t / this.step) : -1;
    if (this.replay) list.slice(0, n + 1).forEach(({ c }) => c.marks.forEach((mk) => this.ghostPad(g, mk)));
    else for (const { k, c } of list) if (k <= this.pos + 0.5) c.marks.forEach((mk) => this.ghostPad(g, mk));
    // The walker stands at its place along the path, or waits at the start.
    const k = this.pos < 0 ? -0.55 : this.pos;
    const at = pathPoint(m, cols, k);
    const x = L.mud.x + (at.col + 0.5) * L.colW;
    // A hop lifts it; so does the swing round from the way out onto the way back.
    const now = this.replay ? list[n]?.c : undefined;
    const swing = !!now && now.marks[0]?.lane === 1 && list[n - 1]?.c.marks[0]?.lane === 0;
    const lift =
      now && (now.gait === 'hop' || swing)
        ? Math.sin(((this.replay!.t % this.step) / this.step) * Math.PI) * 26
        : 0;
    const feet =
      this.lanes === 2
        ? L.practice.y + (L.practice.h / 2) * (1 + at.lane) - 10
        : L.practice.y + L.practice.h - 14;
    const heading: Heading = at.heading;
    const nowBig = this.makers === 2 ? (now?.marks[0]?.maker ?? 0) === 0 : true;
    drawWalker(this.walker, heading, nowBig ? lift : 0);
    const clampX = (x: number) => Math.max(L.practice.x + 20, Math.min(L.practice.x + L.practice.w - 20, x));
    this.walker.position.set(clampX(x), feet);
    this.walker.rotation = this.bow.v > 0 ? Math.sin(this.bow.v * Math.PI) * 0.35 * heading : 0;
    // Level 5: the little walker, half the gray one's height, walks its own path nearer the centre line.
    const little = this.shown ? littleOf(MOVEMENTS[this.shown]) : null;
    this.littleWalker.visible = this.makers === 2;
    if (this.makers === 2) {
      const lw = little ?? MOVEMENTS.walk;
      const la = pathPoint(lw, cols, k);
      drawWalker(this.littleWalker, la.heading, nowBig ? 0 : lift * 2);
      this.littleWalker.scale.set(0.5);
      this.littleWalker.tint = 0xffe3b0;
      this.littleWalker.position.set(
        clampX(L.mud.x + (la.col + 0.5) * L.colW),
        // Its feet sit above the gray walker's head, so the two never hide each other in one column.
        L.practice.y + L.practice.h / 2 - 16,
      );
      this.littleWalker.rotation = this.bow.v > 0 ? Math.sin(this.bow.v * Math.PI) * 0.35 * la.heading : 0;
    }
  }

  private get step() {
    const base = this.makers === 2 ? PAIR_STEP : STEP;
    return this.replay?.slow ? base * 2.2 : base;
  }

  private drawLit() {
    const L = this.L,
      g = this.lit.clear();
    for (const { spot, kind } of this.marksLit.values()) {
      const color = kind === 'green' ? swatch.green.fill : swatch.orange.fill;
      const b = this.spotBand(L.mud, spot, 8);
      g.roundRect(colX(L, spot.col) - L.colW / 2 + 6, b.y, L.colW - 12, b.h, 14)
        .fill({ color, alpha: 0.55 })
        .stroke({ width: 5, color: kind === 'green' ? swatch.green.line : swatch.orange.line });
    }
    if (this.ring !== null) {
      const a = 0.55 + 0.35 * Math.sin(this.t * 5);
      for (const r of [L.practice, L.mud]) {
        const b = this.spotBand(r, this.ring, 2);
        g.roundRect(colX(L, this.ring.col) - L.colW / 2 + 2, b.y, L.colW - 4, b.h, 14).stroke({
          width: 8,
          color: swatch.yellow.fill,
          alpha: a,
        });
      }
    }
  }

  /** The band of a strip a spot covers: the whole height with one lane, its half with two. */
  private spotBand(r: Rect, s: Spot, inset: number): { y: number; h: number } {
    // Level 5: a little walker's spot is the inner band round the centre line, the big walker's the whole column.
    if (this.makers === 2 && makerOf(s) === 1) return { y: r.y + r.h / 2 - 32, h: 64 };
    if (this.lanes === 1) return { y: r.y + inset, h: r.h - 2 * inset };
    const h = r.h / 2;
    return { y: r.y + s.lane * h + inset / 2, h: h - inset };
  }

  private drawCards() {
    for (const c of this.cards) {
      const lifted = this.slot === c.id;
      c.node.alpha = lifted ? 0.45 : 1;
    }
  }

  private drawSlot() {
    this.slotArt.removeChildren().forEach((c) => c.destroy());
    if (this.slot) {
      const art = this.slot === 'cant-tell' ? cantTellArt() : miniPrints(this.slot);
      art.scale.set(1.05);
      art.y = this.stampText ? -26 : -6;
      this.slotArt.addChild(art);
    }
    this.slotLabel.text = this.stampText;
    this.drawCards();
  }

  private drawGlow() {
    const g = this.glow.clear();
    const target = glowing(this.state);
    if (!target || this.finished) return;
    const a = 0.45 + 0.35 * Math.sin(this.t * 5);
    const c = this.cards.find((x) => x.id === target);
    if (c)
      g.roundRect(
        c.node.x - CARD_W / 2 - 10,
        c.node.y - CARD_H / 2 - 10,
        CARD_W + 20,
        CARD_H + 20,
        24,
      ).stroke({ width: 10, color: swatch.yellow.fill, alpha: a });
  }

  /* Replay and scrub ------------------------------------------------------------------------------- */

  private pressPlay(id: MoveId) {
    if (this.busy || this.finished) return;
    this.closeLens();
    this.startReplay(id);
    const c = this.cards.find((x) => x.id === id);
    if (c)
      void this.ctx.tw
        .to(c.node.scale, { x: 1.06, y: 1.06 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(c.node.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack }));
  }

  private startReplay(id: MoveId, slow = false) {
    this.shown = id;
    this.pos = -1;
    this.replay = { id, t: 0, heard: -1, slow };
    this.drawGhost();
  }

  /** Advance a replay: a soft thud per contact, two together for a hop, a quiet rest for a stand. */
  private tickReplay(dt: number) {
    const r = this.replay;
    if (!r) return;
    r.t += dt;
    const list = this.shownContacts();
    const n = Math.floor(r.t / this.step);
    while (r.heard < Math.min(n, list.length - 1)) {
      r.heard++;
      const c = list[r.heard];
      this.pos = c.k;
      if (c.c.gait === 'walk') sfx.drum(0.35);
      else if (c.c.gait === 'hop') {
        sfx.drum(0.4);
        sfx.drum(0.3);
      }
    }
    if (n >= list.length) {
      this.replay = null;
      this.pos = pathEnd(MOVEMENTS[r.id], this.round.c.cols);
      const firstTime = !this.played.has(r.id);
      this.played.add(r.id);
      if (firstTime && this.played.size === 1 && !this.busy)
        void this.ctx.instruct('trackway-tales.instruct-choose');
    }
    this.drawGhost();
  }

  private scrubDown(e: FederatedPointerEvent) {
    if (this.busy || this.finished || this.scrubId !== null || palmOnGlass()) return;
    this.closeLens();
    if (!this.shown) {
      void this.ctx.say('trackway-tales.instruct-replay');
      return;
    }
    this.scrubId = e.pointerId;
    this.replay = null;
    this.scrubTo(e);
  }

  private scrubMove(e: FederatedPointerEvent) {
    if (this.scrubId === null || e.pointerId !== this.scrubId || this.busy) return;
    this.scrubTo(e);
  }

  private scrubTo(e: FederatedPointerEvent) {
    if (!this.shown) return;
    const p = this.ctx.stage.toLocal(e.global);
    if (!Number.isFinite(p.x)) return;
    const cols = this.round.c.cols;
    const m = MOVEMENTS[this.shown];
    const along = (p.x - this.L.mud.x) / this.L.colW - 0.5;
    let k: number;
    if (m.turnAt !== undefined) {
      // A turning walk: the upper half of the strip is the way out, the lower half the way back.
      const t = Math.min(m.turnAt, cols - 1);
      const back = p.y >= this.L.practice.y + this.L.practice.h / 2;
      const col = Math.max(back ? 0 : -0.5, Math.min(t, along));
      k = back ? 2 * t + 1 - col : col;
    } else k = Math.max(-0.5, Math.min(cols - 1, m.heading === 1 ? along : cols - 1 - along));
    const before = Math.round(this.pos);
    this.pos = k;
    if (Math.round(k) !== before) sfx.drum(0.2);
    this.drawGhost();
  }

  /* Choosing and checking -------------------------------------------------------------------------- */

  private choose(id: CardId) {
    if (this.busy || this.finished) return;
    this.closeLens();
    this.slot = this.slot === id ? null : id;
    sfx.pop(this.slot ? 9 : 5);
    this.drawSlot();
  }

  private say(id: LineId) {
    return this.ctx.say(id);
  }

  /** Slide a movement's prints down onto the mud and light its spots in path order, up to the first that differs. */
  private async sweep(id: MoveId, fast = false): Promise<Spot | null> {
    const L = this.L;
    const g = this.overlay.clear();
    for (const m of stamp(MOVEMENTS[id], this.round.c.cols))
      if (!inPuddle(m.col, this.round.c.puddle))
        drawPad(g, colX(L, m.col), this.markY(L.practice, m), m.heading, 0xffffff, 0.75, this.padScale(m));
    this.overlay.y = 0;
    await this.ctx.tw.to(
      this.overlay,
      { y: L.mud.y - L.practice.y },
      { duration: fast ? 0.25 : 0.45, ease: ease.inOutSine },
    );
    if (this.destroyed) return null;
    let i = 0;
    for (const spot of orderedSpots(MOVEMENTS[id], this.o)) {
      // Levels 1–3 have one lane, lit column by column as before. At level 4 a spot empty on both strips is
      // passed over, so only places with prints light.
      if (spot.lane === 1 && this.lanes === 1) break;
      const stamped = stamp(MOVEMENTS[id], this.round.c.cols).some(
        (m) => m.lane === spot.lane && m.col === spot.col,
      );
      const seen = this.o.marks.some((m) => m.lane === spot.lane && m.col === spot.col);
      if (this.lanes === 2 && !stamped && !seen) continue;
      if (columnDiff(MOVEMENTS[id], this.o, spot)) {
        this.marksLit.set(spotKey(spot), { spot, kind: 'orange' });
        this.drawLit();
        sfx.knock();
        return spot;
      }
      this.marksLit.set(spotKey(spot), { spot, kind: 'green' });
      this.drawLit();
      sfx.pluck(STEPS[Math.min(STEPS.length - 1, i++)]);
      await this.ctx.tw.wait(fast ? 0.08 : 0.16);
      if (this.destroyed) return null;
    }
    return null;
  }

  private clearSweep() {
    this.overlay.clear();
    this.marksLit.clear();
    this.drawLit();
  }

  private async pressCheck() {
    if (this.busy || this.finished) return;
    this.closeLens();
    const card = this.slot;
    const r = check(this.state, card);
    if (r.kind === 'ignored') return;
    if (r.kind === 'empty') {
      void this.ctx.tw
        .to(this.slotNode, { rotation: 0.08 }, { duration: 0.08 })
        .then(() => this.ctx.tw.to(this.slotNode, { rotation: 0 }, { duration: 0.3, ease: ease.outBack }));
      void this.say('trackway-tales.empty-slot');
      return;
    }
    this.busy = true;
    this.replay = null;
    if (r.kind === 'right') {
      await this.win(r.card);
      return;
    }
    if (r.kind === 'wrong') {
      await this.sweep(r.card);
      if (this.destroyed) return;
      sfx.boing();
      // Level 5: first whose feet to look at, then what differs there.
      if (this.makers === 2)
        await this.say(r.maker === 1 ? 'trackway-tales.look-little' : 'trackway-tales.look-big');
      if (this.destroyed) return;
      await this.say(MISMATCH_LINE[r.mismatch]);
      if (this.destroyed) return;
      this.slot = null;
      this.drawSlot();
      this.clearSweep();
      if (r.glow) await this.showHint();
    } else if (r.kind === 'both-fit') {
      await this.sweep(card as MoveId);
      if (this.destroyed) return;
      this.startReplay(r.other);
      await this.say(
        this.makers === 2
          ? 'trackway-tales.both-fit-two'
          : this.lanes === 2
            ? 'trackway-tales.both-fit-turn'
            : 'trackway-tales.both-fit',
      );
      if (this.destroyed) return;
      this.clearSweep();
      this.slot = null;
      this.drawSlot();
      const ct = this.cards.find((x) => x.id === 'cant-tell');
      if (ct)
        await this.ctx.tw
          .to(ct.node, { rotation: 0.1 }, { duration: 0.1 })
          .then(() => this.ctx.tw.to(ct.node, { rotation: 0 }, { duration: 0.4, ease: ease.outBack }));
    } else {
      sfx.boing();
      await this.say(
        this.makers === 2
          ? 'trackway-tales.cant-tell-wrong-two'
          : this.lanes === 2
            ? 'trackway-tales.cant-tell-wrong-turn'
            : 'trackway-tales.cant-tell-wrong',
      );
      if (this.destroyed) return;
      // The clue: each card that does not fit shows where it differs.
      for (const id of this.round.c.cards.filter((x) => !accepted(this.round.c).includes(x))) {
        await this.sweep(id, true);
        if (this.destroyed) return;
        await this.ctx.tw.wait(0.6);
        if (this.destroyed) return;
        this.clearSweep();
      }
      this.slot = null;
      this.drawSlot();
      if (r.glow) await this.showHint();
    }
    if (this.destroyed) return;
    this.busy = false;
  }

  private async win(card: CardId) {
    this.finished = true;
    const c = this.round.c;
    if (card === 'cant-tell') {
      const fitsBoth = accepted(c);
      for (const id of fitsBoth) {
        this.startReplay(id);
        await this.ctx.tw.wait(this.shownContacts().length * STEP + 0.3);
        if (this.destroyed) return;
      }
      await this.sweep(fitsBoth[0]);
      this.stampText = "two fit: can't tell";
    } else {
      this.shown = card as MoveId;
      await this.sweep(card as MoveId);
      this.stampText = 'fits every mark';
    }
    if (this.destroyed) return;
    this.drawSlot();
    sfx.tada();
    this.ctx.pet.cheer();
    this.pos = pathEnd(MOVEMENTS[this.shown ?? 'walk'], c.cols);
    void this.ctx.tw.to(this.bow, { v: 1 }, { duration: 0.7 }).then(() => {
      this.bow.v = 0;
      this.drawGhost();
    });
    await this.say(
      card !== 'cant-tell'
        ? MOVE_LINE[card]
        : this.makers === 2
          ? 'trackway-tales.fits-cant-tell-two'
          : this.lanes === 2
            ? 'trackway-tales.fits-cant-tell-turn'
            : 'trackway-tales.fits-cant-tell',
    );
    if (this.destroyed) return;
    await this.say('trackway-tales.done');
    if (this.destroyed) return;
    await this.ctx.tw.wait(0.3);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** Ring the telling column on both strips and replay the glowing card slowly. */
  private async showHint() {
    this.ring = informativeSpot(this.round.c, remaining(this.state));
    const target = answer(this.round.c);
    this.startReplay(target === 'cant-tell' ? accepted(this.round.c)[0] : target, true);
    await this.say('trackway-tales.hint-look-here');
  }

  /* Magnifier -------------------------------------------------------------------------------------- */

  private tapMud(e: FederatedPointerEvent) {
    if (this.finished) return;
    const p = this.ctx.stage.toLocal(e.global);
    if (!Number.isFinite(p.x)) return;
    const L = this.L;
    const col = nearestCol(L, p.x, this.round.c.cols);
    const marks = this.o.marks;
    if (!marks.length) return;
    if (this.makers === 2) {
      // Level 5: the tap target is a column half. The first tap shows its big print, the next its little one.
      const row = p.y < L.mud.y + L.mud.h / 2 ? 0 : 1;
      const here = marks
        .filter((m) => m.col === col && m.row === row)
        .sort((a, b) => makerOf(a) - makerOf(b));
      if (here.length) {
        const i = this.open ? here.indexOf(this.open) : -1;
        this.openLens(here[(i + 1) % here.length], true);
        return;
      }
    }
    // The nearest mark in both lanes: a column away counts more than a lane, a lane more than a row.
    const dist = (m: Mark) => Math.abs(m.col - col) * 6 + Math.abs(this.markY(L.mud, m) - p.y) / 40;
    const best = marks.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    this.openLens(best, true);
  }

  private openLens(m: Mark, speak: boolean) {
    this.open = m;
    const g = this.lensArt.clear();
    const R = LENS_R;
    g.circle(0, 0, R + 12)
      .fill(wood.light)
      .stroke({ width: 8, color: wood.line });
    g.circle(0, 0, R).fill(MUD);
    const little = makerOf(m) === 1;
    // Level 5: the little print stays smaller under the lens too, so the size is what tells them apart.
    if (little) drawLittlePad(g, 0, -10, m.heading, 1, 1.6);
    else drawPad(g, 0, -10, m.heading, MUD_DARK, 1, 2.6);
    const ay = 74,
      h = m.heading;
    g.moveTo(-40 * h, ay)
      .lineTo(36 * h, ay)
      .stroke({ width: 8, color: ink, alpha: 0.6, cap: 'round' });
    g.poly([34 * h, ay - 14, 54 * h, ay, 34 * h, ay + 14]).fill({ color: ink, alpha: 0.6 });
    g.circle(0, 0, R).stroke({ width: 6, color: 0xffffff, alpha: 0.5 });
    this.lensLabel.visible = this.makers === 2;
    this.lensLabel.text = little ? 'little foot' : 'big foot';
    this.lensLabel.style.fill = little ? LITTLE_LINE : ink;
    this.lens.visible = true;
    if (this.makers === 2) this.drawStrips();
    if (speak) {
      sfx.bell(14, 0.15);
      this.lens.scale.set(0.4);
      void this.ctx.tw.to(this.lens.scale, { x: 1, y: 1 }, { duration: 0.25, ease: ease.outBack });
      void this.say(
        this.makers === 2
          ? little
            ? 'trackway-tales.little-feet'
            : 'trackway-tales.big-feet'
          : this.lanes === 2 && m.lane === 1
            ? 'trackway-tales.back-row'
            : m.heading === 1
              ? 'trackway-tales.toe-right'
              : 'trackway-tales.toe-left',
      );
    }
  }

  private closeLens() {
    if (!this.open) return;
    this.open = null;
    this.lens.visible = false;
    if (this.makers === 2) this.drawStrips();
  }

  /* Help ------------------------------------------------------------------------------------------- */

  askForHint() {
    if (this.finished) return;
    if (help(this.state)) void this.showHint();
    else void this.say('trackway-tales.hint-look-here');
  }

  restart() {
    if (this.finished) return;
    const keep = { misses: this.state.misses, hints: this.state.hints, helped: this.state.helped };
    this.state = roundState(this.round);
    Object.assign(this.state, keep);
    this.slot = null;
    this.shown = null;
    this.pos = -1;
    this.replay = null;
    this.ring = null;
    this.stampText = '';
    this.overlay.clear();
    this.marksLit.clear();
    this.closeLens();
    this.layout();
    this.busy = false;
  }

  /* Frame ------------------------------------------------------------------------------------------ */

  update(dt: number) {
    this.t += dt;
    this.tickReplay(dt);
    if (this.bow.v > 0) this.drawGhost();
    if (this.ring !== null) this.drawLit();
    this.drawGlow();
  }

  resize(view: View) {
    this.view = view;
    this.L = trackLayout(view, this.level);
    this.layout();
    if (this.open) this.openLens(this.open, false);
  }

  /* Bot -------------------------------------------------------------------------------------------- */

  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.replay) return null;
    const L = this.L;
    // Level 2: move the magnifier to the next mark along, so the toes are shown.
    if (this.level === 2 && this.round.magnified && this.open === this.round.magnified) {
      const m = this.round.magnified;
      const next =
        this.o.marks.find((x) => x.col === m.col - m.heading) ?? this.o.marks.find((x) => x !== m)!;
      return { tap: { on: this.mudArea, x: colX(L, next.col), y: rowY(L.mud, next.row) }, pause: 1.2 };
    }
    const card = (id: CardId) => this.cards.find((c) => c.id === id)!;
    for (const c of this.cards)
      if (c.play && !this.played.has(c.id as MoveId)) return { tap: { on: c.play }, pause: 0.4 };
    const want = answer(this.round.c);
    if (this.slot !== want) return { tap: { on: card(want).face, x: 0, y: -CARD_H / 2 + 50 }, pause: 0.5 };
    return { tap: { on: this.checkBtn }, pause: 1.5 };
  }

  destroy() {
    this.destroyed = true;
    this.scrubArea.removeAllListeners();
    this.mudArea.removeAllListeners();
    this.bg.removeAllListeners();
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new TrackwayTales(ctx);
