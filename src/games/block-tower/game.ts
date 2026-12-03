import { Container, Graphics, Rectangle } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { label } from '../../ui/text';
import { symbol } from '../shared';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  BH,
  BW,
  towerLayout,
  towerX,
  bearX,
  standX,
  edgeX,
  floorY,
  tableTopY,
  weightButtons,
  spareTab,
  spareTableTop,
  spareButtons,
  SPARE_TAB_R,
} from './layout';
import {
  compare,
  finish,
  makeRounds,
  makeStandRounds,
  StandObservation,
  middleFrom,
  nextReach,
  planFor,
  makeReachRounds,
  makeMendRounds,
  makeWeightRounds,
  makeSpareRounds,
  SpareTrial,
  spareHint,
  spareOutcome,
  MendTrial,
  mendHint,
  mendSlot,
  nextMend,
  nextWeight,
  weightHint,
  weightSlot,
  WeightTrial,
  reachX,
  reachDrop,
  reached,
  stackMove,
  standingTower,
  topples,
  W,
  type DirectedMend,
  type DirectedSpare,
  type DirectedWeight,
  type DirectedReachRound,
  type StandRound,
  type TowerPlan,
  type TowerRound,
} from './logic';
import { line, blockArt } from './common';
import {
  aimBlock,
  buttonIcons,
  colorFor,
  dashed,
  drawFlag,
  drawHeart,
  drawRoom,
  drawRopes,
  drawSpareTab,
  drawTable,
  edgeMark,
  fillBasket,
  glowBlock,
  hintBlock,
  outlineBlock,
  shortLine,
} from './art';

/** Positions in the logic are eighths of BW (a block's width, `layout.ts`). */
/** The tallest tower the basket builds, so it always fits on screen. */
const MAX_BLOCKS = 9;
const px = (eighths: number) => (eighths * BW) / W;

interface Flying {
  node: Container;
  vx: number;
  vy: number;
  vr: number;
  floor: number;
  age: number;
}

interface TrayBlock {
  node: Container;
  drag: DragHandle;
  /** Canonical outward eighths from the active table edge, once on the stack. */
  x: number | null;
  /** Committed height, independent of animated screen coordinates. */
  depth: number;
  cancelled: boolean;
  pointerId: number | null;
}

class BlockTower implements Game {
  readonly plan: TowerPlan;
  readonly rounds: TowerRound[];
  index = -1;
  misses = 0;
  hints = 0;
  busy = true;
  /** Level 2's knock instruction, waiting behind the friend's `tower.as-tall` (U7 R4); `askGen` drops a stale wait. */
  unasked = false;
  private askGen = 0;
  finished = false;
  /** The child's tower, bottom first. */
  stack: Container[] = [];
  /** Duck's reference tower on the compare level (historical field name). */
  bearStack: Container[] = [];
  /** Tumble and friend levels: the tower is full and waiting to be knocked down. */
  full = false;
  readonly bin = new Container();
  readonly bell: RoundButton;
  /** Taps anywhere on the lap levels. */
  readonly input = new Graphics();
  /** The tower you can tap to take the top block off (flag and compare levels). */
  readonly towerHit = new Container();
  friend: Critter | null = null;
  bear: Critter | null = null;
  // Which tower will stand?
  stand: StandRound | null = null;
  standTowers: Container[][] = [];
  guess: number | null = null;
  readonly observation = new StandObservation();
  readonly standRounds: ReturnType<typeof makeStandRounds>;
  readonly watchAgain: RoundButton;
  readonly continueStand: RoundButton;
  private readonly prediction = new Graphics();
  private dead = false;
  // Reach the star.
  reachRound: DirectedReachRound | null = null;
  readonly reachRounds: readonly DirectedReachRound[];
  tray: TrayBlock[] = [];
  readonly ghost = new Graphics();
  readonly hintGhost = new Graphics();
  private aimSlot: number | null = null;
  private hintSlot: number | null = null;
  // The rope levels share the trial, buttons, and release.
  readonly mendRounds: readonly DirectedMend[];
  readonly weightRounds: readonly DirectedWeight[];
  readonly spareRounds: readonly DirectedSpare[];
  trial: MendTrial | WeightTrial | SpareTrial | null = null;
  private sparePieces: Container[] = [];
  private spareTabs: Graphics[] = [];
  private spareOut: Container | null = null;
  private shiftingSpare = false;
  private showingSpareOutcome = false;
  private spareHintPending = false;
  mendBlocks: Container[] = [];
  private topDrag: DragHandle | null = null;
  private topPointer: number | null = null;
  private topCancelled = false;
  readonly undo: RoundButton;
  readonly letGo: RoundButton;
  readonly tryAgain: RoundButton;

  private readonly room = new Graphics();
  private readonly marks = new Graphics();
  /** Why something fell: ghost outlines and middle lines, drawn over the blocks. */
  private readonly explain = new Graphics();
  private readonly layer = new Container();
  private readonly glow = new Graphics();
  private readonly table = new Graphics();
  private flying: Flying[] = [];
  private view: View;
  private wrongs = 0;
  private hinted = false;
  private glowTop = false;
  private clock = 0;
  // The shared drag helper reports window cancellation as a release. Mark it before that listener runs.
  private readonly cancelReach = (e: PointerEvent) => {
    if (this.roped && this.topDrag?.dragging && this.topPointer === e.pointerId) this.topCancelled = true;
    if (this.plan.mode !== 'reach') return;
    for (const t of this.tray) if (t.drag.dragging && t.pointerId === e.pointerId) t.cancelled = true;
  };

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.ctx.listen(window, 'pointercancel', this.cancelReach, true);
    this.plan = planFor(ctx.level);
    this.reachRounds = this.plan.mode === 'reach' ? makeReachRounds(ctx.rng) : [];
    this.mendRounds = this.plan.mode === 'mend' ? makeMendRounds(ctx.rng) : [];
    this.weightRounds = this.plan.mode === 'counterweight' ? makeWeightRounds(ctx.rng) : [];
    this.spareRounds = this.plan.mode === 'spare' ? makeSpareRounds(ctx.rng) : [];
    this.rounds =
      this.plan.mode === 'reach'
        ? this.reachRounds.map(() => ({ target: 0 }))
        : this.plan.mode === 'mend'
          ? this.mendRounds.map(() => ({ target: 0 }))
          : this.plan.mode === 'counterweight'
            ? this.weightRounds.map(() => ({ target: 0 }))
            : this.plan.mode === 'spare'
              ? this.spareRounds.map(() => ({ target: 0 }))
              : makeRounds(this.plan, ctx.rng);
    this.standRounds = this.plan.mode === 'stand' ? makeStandRounds(ctx.rng, ctx.band === 'school') : [];
    const icons = buttonIcons();
    this.watchAgain = new RoundButton(icons.replay, swatch.blue, 54, () =>
      this.roped ? void this.replayMend() : void this.replayStand(),
    );
    this.continueStand = new RoundButton(icons.next, swatch.green, 54, () => this.advanceStand());
    this.undo = new RoundButton(icons.undo, swatch.purple, 54, () => this.undoMend());
    this.letGo = new RoundButton(icons.letGo, swatch.green, 54, () => void this.letGoMend());
    this.tryAgain = new RoundButton(icons.rope, swatch.yellow, 54, () => this.tryMendAgain());
    for (const [button, text] of [
      [this.watchAgain, 'Watch again'],
      [this.continueStand, 'Continue'],
      [this.undo, 'Undo'],
      [this.letGo, 'Let go'],
      [this.tryAgain, 'Try again'],
    ] as const) {
      const caption = label(text, 22, ink);
      caption.y = 78;
      button.addChild(caption);
      button.visible = false;
    }
    this.prediction.eventMode = 'none';
    this.bell = new RoundButton(symbol('bell', 0, 30), swatch.yellow, 54, () => void this.check());
    fillBasket(this.bin);
    this.bin.hitArea = new Rectangle(-85, -110, 170, 125);
    onTap(this.bin, () => this.fromBin(), { cooldown: 250 });
    onTap(this.towerHit, () => this.takeTop(), { cooldown: 250 });
    this.ghost.visible = false;
    this.hintGhost.visible = false;
    this.ghost.eventMode = 'none';
    this.hintGhost.eventMode = 'none';
    this.marks.eventMode = 'none';
    this.explain.eventMode = 'none';
    this.glow.eventMode = 'none';
    const mode = this.plan.mode;
    const basketModes = mode === 'flag' || mode === 'match';
    this.bin.visible = this.bell.visible = this.towerHit.visible = basketModes;
    // The tower's tap area has no drawing, so it can sit over the blocks it stands for.
    ctx.stage.addChild(
      this.room,
      this.table,
      this.marks,
      this.glow,
      this.layer,
      this.explain,
      this.towerHit,
      this.ghost,
      this.hintGhost,
      this.bin,
      this.bell,
      this.prediction,
      this.watchAgain,
      this.continueStand,
      this.undo,
      this.letGo,
      this.tryAgain,
    );
    if (mode === 'tumble' || mode === 'friend') {
      // Lap play: a tap anywhere stacks, so the input layer goes last, on top.
      onTap(this.input, () => this.lapTap(), { cooldown: 200 });
      ctx.stage.addChild(this.input);
    }
  }

  get round(): TowerRound {
    return this.rounds[this.index];
  }

  private get floor() {
    return floorY(this.view);
  }

  /** Where the child's tower stands. */
  private get towerX() {
    return towerX(this.view, this.plan.mode === 'match');
  }

  private get bearX() {
    return bearX(this.view);
  }

  private get edge() {
    return edgeX(this.view, (this.reachRound?.direction ?? this.tableTrialTask?.direction) === -1 ? -1 : 1);
  }

  /** Levels 7–9: ropes hold the tower until she lets go. */
  private get roped() {
    return this.plan.mode === 'mend' || this.tableTrial;
  }

  private get tableTrial() {
    return this.plan.mode === 'counterweight' || this.plan.mode === 'spare';
  }

  private get tableTrialTask() {
    return this.trial instanceof WeightTrial || this.trial instanceof SpareTrial ? this.trial.task : null;
  }

  private reachScreen(u: number) {
    return reachX(u, this.edge, BW, this.reachRound!.direction);
  }

  private get tableTop() {
    return this.plan.mode === 'spare' ? spareTableTop(this.view) : tableTopY(this.view);
  }

  start() {
    void this.next();
  }

  resize(v: View) {
    this.view = v;
    const L = towerLayout(v);
    drawRoom(this.room, v, L);
    this.input.clear();
    this.input.hitArea = new Rectangle(0, 0, v.w, v.h);
    this.bin.position.set(L.bin.x, L.bin.y);
    this.bell.position.set(L.bell.x, L.bell.y);
    this.layoutTowers();
    this.drawMarks();
    this.layoutReach();
    this.watchAgain.position.set(L.watchAgain.x, L.watchAgain.y);
    this.continueStand.position.set(L.continueStand.x, L.continueStand.y);
    // The two places hold Undo and Let go while the ropes hold, and Watch again and Try again after a tumble.
    // The four-block towers on the table need higher buttons.
    const B = this.plan.mode === 'spare' ? spareButtons(v) : this.tableTrial ? weightButtons(v) : L;
    if (this.tableTrial) {
      this.watchAgain.position.set(B.watchAgain.x, B.watchAgain.y);
      this.drawRopeTable();
    }
    this.undo.position.set(B.watchAgain.x, B.watchAgain.y);
    this.letGo.position.set(B.continueStand.x, B.continueStand.y);
    this.tryAgain.position.set(B.continueStand.x, B.continueStand.y);
    if (this.roped) {
      if (this.trial instanceof SpareTrial) {
        for (const piece of this.sparePieces) if (!piece.destroyed) this.ctx.tw.kill(piece);
        this.layoutSpare(this.trial);
      } else this.layoutMend();
      if (this.showingSpareOutcome && this.trial instanceof SpareTrial) {
        if (this.trial.stands) this.drawMendStanding(this.trial.tower);
        else this.drawMendExplanation();
      } else if (this.trial?.phase === 'result') this.drawMendExplanation();
    }
    if (this.observation.phase === 'result' || this.observation.phase === 'releasing')
      this.drawStandExplanation();
    this.drawPrediction();
  }

  update(dt: number) {
    this.clock += dt;
    for (const f of this.flying) {
      f.age += dt;
      f.vy += 1900 * dt;
      f.node.x += f.vx * dt;
      f.node.y += f.vy * dt;
      f.node.rotation += f.vr * dt;
      if (f.node.y > f.floor) {
        f.node.y = f.floor;
        f.vy *= -0.3;
        f.vx *= 0.55;
        f.vr *= 0.4;
      }
      if (f.age > 1.3) f.node.alpha = Math.max(0, 1 - (f.age - 1.3) * 2.5);
    }
    for (const f of this.flying.filter((x) => x.node.alpha <= 0)) f.node.destroy();
    this.flying = this.flying.filter((x) => !x.node.destroyed);
    if (this.shiftingSpare) this.drawMarks();
    this.drawGlow();
  }

  /** The ghost finger on the how-to card: stack by tapping, ring the bell at the target, pick the tower that stands, or carry blocks out to the star. */
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked || !this.rounds[this.index]) return null;
    switch (this.plan.mode) {
      case 'tumble':
      case 'friend':
        // A tap anywhere stacks a block, and the next one after the tower is full knocks it down.
        return { tap: { on: this.input, x: this.towerX, y: this.floor - 250 }, pause: 0.3 };
      case 'flag':
      case 'match': {
        const move = stackMove(this.stack.length, this.round.target);
        if (move === 'ring') return { tap: { on: this.bell } };
        if (move === 'take') return { tap: { on: this.towerHit, x: this.towerX, y: this.floor - BH / 2 } };
        return { tap: { on: this.bin, x: 0, y: -50 }, pause: 0.3 };
      }
      case 'stand': {
        if (this.observation.phase === 'result') return { tap: { on: this.continueStand } };
        if (!this.stand || this.guess !== null) return null;
        return { tap: { on: this.standTowers[standingTower(this.stand)][0], x: 0, y: -BH / 2 } };
      }
      case 'mend': {
        const trial = this.trial;
        if (!(trial instanceof MendTrial)) return null;
        if (trial.phase === 'result') return { tap: { on: this.tryAgain } };
        if (trial.phase !== 'held') return null;
        const top = this.mendBlocks[this.mendBlocks.length - 1];
        const want = nextMend(trial.task);
        if (trial.top !== want && top && !this.topDrag?.dragging)
          return { drag: { on: top }, to: { on: this.ctx.stage, x: this.mendScreen(want), y: top.y } };
        return trial.top === want ? { tap: { on: this.letGo } } : null;
      }
      case 'counterweight': {
        const trial = this.trial;
        if (!(trial instanceof WeightTrial)) return null;
        if (trial.phase === 'result') return { tap: { on: this.tryAgain } };
        if (trial.phase !== 'held') return null;
        const block = this.mendBlocks[this.mendBlocks.length - 1];
        const want = nextWeight(trial.task);
        if (trial.top !== want && block && !this.topDrag?.dragging)
          return {
            drag: { on: block },
            to: { on: this.ctx.stage, x: this.mendScreen(want), y: this.heldY(trial.base.length) },
          };
        return trial.top === want ? { tap: { on: this.letGo } } : null;
      }
      case 'spare': {
        const trial = this.trial;
        if (!(trial instanceof SpareTrial)) return null;
        if (trial.phase === 'result') return { tap: { on: this.tryAgain } };
        if (trial.phase !== 'held') return null;
        const want = spareHint(trial.task);
        return { tap: { on: trial.top === want ? this.letGo : this.spareTabs[want] } };
      }
      case 'reach': {
        const round = this.reachRound;
        const placed = this.placed;
        const next = round
          ? nextReach(
              placed.map((t) => t.x!),
              round,
            )
          : undefined;
        const block = this.tray.find((t) => t.x === null && !t.drag.dragging);
        if (next === undefined || !block) return null;
        return {
          drag: { on: block.node },
          to: { on: this.ctx.stage, x: this.reachScreen(next), y: this.tableTop - placed.length * BH },
        };
      }
    }
  }

  destroy() {
    this.dead = true;
    for (const t of this.tray) t.drag.destroy();
    this.topDrag?.destroy();
    this.topDrag = null;
  }

  // Layout ----------------------------------------------------------------------------------------

  private layoutTowers() {
    this.stack.forEach((b, i) => {
      if (!this.ctx.tw.busy(b)) b.position.set(this.towerX, this.floor - i * BH);
    });
    this.bearStack.forEach((b, i) => b.position.set(this.bearX, this.floor - i * BH));
    this.bear?.position.set(this.bearX - 120, this.floor);
    if (this.friend)
      this.friend.position.set(this.towerX + BW / 2 + 30 + 135 * this.friend.scale.x, this.floor);
    const n = Math.max(1, this.stack.length);
    this.towerHit.hitArea = new Rectangle(
      this.towerX - 75,
      this.floor - n * BH - 30,
      150,
      Math.max(110, n * BH + 40),
    );
    if (this.stand) {
      this.standTowers.forEach((t, i) =>
        t.forEach((b, k) =>
          b.position.set(this.standX(i) + px(this.stand!.towers[i][k]), this.floor - k * BH),
        ),
      );
    }
  }

  private standX(i: number) {
    return standX(this.view, i);
  }

  /** Height lines and signs: the friend's height, the flag, ropes holding the leaning towers. */
  private drawMarks() {
    const g = this.marks.clear();
    for (const c of [...g.children]) c.destroy();
    if (this.index < 0 || this.finished) return;
    const mode = this.plan.mode;
    const r = this.round;
    if (mode === 'friend' && r) {
      const y = this.floor - r.target * BH;
      dashed(
        g,
        this.towerX - 70,
        y,
        this.towerX + BW / 2 + 30 + 135 * (this.friend?.scale.x ?? 1),
        y,
        swatch.purple.fill,
      );
    }
    if (mode === 'flag' && r) {
      const x = this.towerX + 130;
      const y = this.floor - r.target * BH;
      drawFlag(g, x, y, this.floor, r.target, this.towerX - 70);
    }
    if (mode === 'stand' && this.stand && this.observation.phase === 'held') {
      // Ropes from a beam hold both towers until the guess is in.
      drawRopes(
        g,
        towerLayout(this.view).beamY,
        this.view.w,
        this.standTowers.map((t) => t[t.length - 1]),
      );
    }
    if (this.roped && this.trial?.phase === 'held') {
      // Ropes from the beam hold every block until she lets go (level 8: the held ones, not the block she places).
      const beam = towerLayout(this.view).beamY;
      const held =
        mode === 'counterweight' ? this.mendBlocks.slice(0, this.trial.base.length) : this.mendBlocks;
      drawRopes(g, beam, this.view.w, held);
    }
  }

  // Rounds ----------------------------------------------------------------------------------------

  private async next() {
    if (this.dead || this.finished) return;
    this.busy = true;
    this.index++;
    this.wrongs = 0;
    this.hinted = false;
    this.glowTop = false;
    this.full = false;
    await this.clear();
    if (this.dead) return;
    if (this.index >= this.rounds.length) return this.finale();
    const r = this.round;
    switch (this.plan.mode) {
      case 'tumble':
        this.drawMarks();
        if (this.index === 0) await this.ctx.instruct('tower.tumble');
        break;
      case 'friend':
        this.friend = this.ctx.track(new Critter(CRITTERS[r.friend!]));
        this.friend.scale.set((r.target * BH) / 250);
        this.layer.addChild(this.friend);
        this.layoutTowers();
        this.drawMarks();
        this.friend.cheer();
        await this.ctx.instruct('tower.friend', { friend: r.friend! });
        break;
      case 'flag':
        this.drawMarks();
        await this.ctx.instruct('tower.flag', { n: r.target });
        break;
      case 'match': {
        if (!this.bear) {
          this.bear = this.ctx.track(new Critter(CRITTERS.duck));
          this.bear.scale.set(0.42);
          this.layer.addChild(this.bear);
        }
        this.layoutTowers();
        for (let i = 0; i < r.bear!; i++) {
          const b = blockArt('brown');
          b.position.set(this.bearX, this.floor - i * BH);
          this.layer.addChild(b);
          this.bearStack.push(b);
          b.scale.set(0);
          sfx.clunk();
          await this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.18, ease: ease.outBack });
        }
        this.bear.cheer();
        await this.ctx.instruct(
          r.ask === 'same'
            ? 'tower.match-same'
            : r.ask === 'taller'
              ? 'tower.match-taller'
              : 'tower.match-shorter',
          { friend: 'Duck' },
        );
        break;
      }
      case 'stand':
        await this.buildStand();
        break;
      case 'reach':
        this.buildReach();
        await this.ctx.instruct('tower.reach');
        break;
      case 'mend':
        this.trial = new MendTrial(this.mendRounds[this.index]);
        this.restoreMend();
        await this.ctx.instruct('tower.mend');
        break;
      case 'counterweight':
        this.trial = new WeightTrial(this.weightRounds[this.index]);
        this.drawRopeTable();
        this.restoreMend();
        await this.ctx.instruct('towerweight.task');
        break;
      case 'spare':
        this.trial = new SpareTrial(this.spareRounds[this.index]);
        this.drawRopeTable();
        this.restoreMend();
        await this.ctx.instruct('towerspare.task');
        break;
    }
    if (this.dead) return;
    this.busy = false;
    this.layoutReach();
    this.mendButtons();
  }

  /** Knocks everything from the last round away and tidies up. */
  private async clear() {
    for (const t of this.tray) t.drag.destroy();
    this.topDrag?.destroy();
    this.topDrag = null;
    const gone = [
      ...this.mendBlocks,
      ...(this.spareOut ? [this.spareOut] : []),
      ...this.stack,
      ...this.bearStack,
      ...this.standTowers.flat(),
      ...this.tray.map((t) => t.node),
    ];
    for (const b of gone) {
      this.ctx.tw.kill(b);
      void this.ctx.tw.to(b, { alpha: 0 }, { duration: 0.25 }).then(() => b.destroy());
    }
    this.stack = [];
    this.mendBlocks = [];
    this.sparePieces = [];
    this.spareOut = null;
    this.showingSpareOutcome = this.spareHintPending = false;
    this.clearSpareTabs();
    this.trial = null;
    this.hintSlot = null;
    this.undo.visible = this.letGo.visible = this.tryAgain.visible = false;
    this.bearStack = [];
    this.standTowers = [];
    this.tray = [];
    this.explain.clear();
    this.prediction.clear();
    this.watchAgain.visible = this.continueStand.visible = false;
    this.stand = null;
    this.guess = null;
    this.reachRound = null;
    this.ghost.visible = this.hintGhost.visible = false;
    this.table.clear();
    if (this.friend) {
      this.ctx.untrack(this.friend);
      this.friend.destroy({ children: true });
      this.friend = null;
    }
    this.layoutTowers();
    if (gone.length) await this.ctx.tw.wait(0.3);
  }

  // Stacking: tap anywhere (lap), or the basket ------------------------------------------------------

  private lapTap() {
    if (this.busy || this.finished) return;
    if (this.full) return void this.knock();
    this.addBlock();
    const r = this.round;
    if (this.stack.length >= r.target) {
      this.full = true;
      this.busy = true;
      void this.ctx.tw.wait(0.4).then(() => {
        this.busy = false;
        if (this.plan.mode !== 'friend') return void this.ctx.instruct('tower.knock');
        // The friend's line starts and her knock opens at once (U7 R4); the knock's ask waits for the line, her knock or the guide.
        this.friend?.cheer();
        sfx.giggle();
        const said = this.ctx.say('tower.as-tall', { friend: r.friend! });
        this.unasked = true;
        const gen = this.askGen;
        void said.then(() => {
          if (gen === this.askGen) this.askNow();
        });
      });
    }
  }

  private fromBin() {
    if (this.busy || this.finished || this.stack.length >= MAX_BLOCKS) return;
    this.glowTop = false;
    this.addBlock();
  }

  /** A block drops from above onto the top of the tower, and the count is said. */
  private addBlock() {
    const i = this.stack.length;
    const b = blockArt(colorFor(i));
    b.position.set(this.towerX, -BH);
    this.layer.addChild(b);
    this.stack.push(b);
    this.layoutTowers();
    void this.ctx.tw.to(b, { y: this.floor - i * BH }, { duration: 0.35, ease: ease.outBack }).then(() => {
      sfx.clunk();
      sfx.bell(3 + Math.min(9, i), 0.22);
    });
    void this.ctx.say('count', { n: i + 1 });
  }

  /** Tap your tower to take its top block back to the basket. */
  private takeTop() {
    if (this.busy || this.finished) return;
    const b = this.stack.pop();
    if (!b) return;
    this.glowTop = false;
    sfx.whoosh();
    this.layoutTowers();
    void this.ctx.tw
      .to(b, { x: this.bin.x, y: this.bin.y - 60, alpha: 0 }, { duration: 0.35, ease: ease.inQuad })
      .then(() => b.destroy());
  }

  /** Says the waiting knock instruction, if there is one. */
  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.dropAsk();
    void this.ctx.instruct('tower.knock');
    return true;
  }

  private dropAsk() {
    this.unasked = false;
    this.askGen++;
  }

  /** The guide was tapped while the knock instruction waits behind the friend's line: say it, not the one before it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  /** A big, giggly tumble. */
  private async knock() {
    // Her knock needs no instruction: its crash takes the waiting one's place.
    this.dropAsk();
    this.busy = true;
    sfx.rumble();
    sfx.giggle();
    this.ctx.pet.cheer();
    void this.ctx.say('tower.crash');
    this.tumble(this.stack, this.towerX);
    this.stack = [];
    this.friend?.cheer();
    await this.ctx.tw.wait(1.4);
    void this.next();
  }

  /** Blocks fly off with a cartoon bounce. A leaning tower (`lean` ±1) just topples over to that side. */
  private tumble(blocks: Container[], from: number, lean = 0) {
    for (const node of blocks) {
      this.ctx.tw.kill(node);
      const away = lean || Math.sign(node.x - from + this.ctx.rng.range(-1, 1));
      const [vx, vy] = lean
        ? [this.ctx.rng.range(60, 150), this.ctx.rng.range(80, 200)]
        : [this.ctx.rng.range(120, 420), this.ctx.rng.range(250, 650)];
      this.flying.push({
        node,
        vx: away * vx,
        vy: -vy,
        vr: away * this.ctx.rng.range(2, 5),
        floor: this.floor - BH / 2 + 20,
        age: 0,
      });
      node.pivot.set(0, -BH / 2);
      node.y -= BH / 2;
    }
  }

  /** The bell: is the tower up to the flag, or the requested comparison height? */
  private async check() {
    if (this.busy || this.finished) return;
    this.busy = true;
    const r = this.round;
    const have = this.stack.length;
    const result = compare(have, r.target);
    if (result === 'right') {
      sfx.bell(10, 0.35);
      if (this.plan.mode === 'match') {
        this.bear?.cheer();
        await this.ctx.say('tower.match-right', { have, bear: r.bear!, friend: 'Duck' });
      } else await this.ctx.say('tower.right', { n: have });
      await this.ctx.tw.wait(0.3);
      this.tumble(this.bearStack, this.bearX, -1);
      this.bearStack = [];
      return void this.knock();
    }
    this.misses++;
    this.wrongs++;
    sfx.boing();
    if (this.plan.mode === 'match')
      await this.ctx.say('tower.match-wrong', { bear: r.bear!, have, want: r.target, friend: 'Duck' });
    else await this.ctx.say(result === 'short' ? 'tower.short' : 'tower.tall');
    // The top block glows only once help is due (two misses), per the 2026-10-23 decision.
    if (result === 'tall' && this.wrongs >= 2) this.glowTop = true;
    if (this.wrongs >= 2) {
      // Count them together: the child's blocks bounce one by one.
      if (!this.hinted) {
        this.hinted = true;
        this.hints++;
      }
      await this.ctx.say('tower.count-hint');
      for (const [k, b] of this.stack.entries()) {
        void this.ctx.tw
          .to(b.scale, { x: 1.12, y: 1.12 }, { duration: 0.15 })
          .then(() => this.ctx.tw.to(b.scale, { x: 1, y: 1 }, { duration: 0.15 }));
        sfx.bell(3 + k, 0.2);
        await this.ctx.say('count', { n: k + 1 });
      }
      await this.ctx.say('tower.want', { n: r.target });
    }
    this.busy = false;
  }

  // Which tower will stand? ------------------------------------------------------------------------

  private async buildStand() {
    this.stand = this.standRounds[this.index];
    this.restoreStand();
    this.layoutTowers();
    this.drawMarks();
    this.standTowers.forEach((t, i) => {
      for (const b of t) {
        b.hitArea = new Rectangle(-BW / 2 - 20, -BH - 30, BW + 40, BH + 40);
        onTap(b, () => void this.predict(i), { cooldown: 400 });
      }
    });
    await this.ctx.instruct('tower.stand');
  }

  /** A guess (never wrong in itself), then the ropes let go and we see. */
  async predict(i: number) {
    if (this.busy || this.finished || !this.stand || !this.observation.release(i)) return;
    this.guess = i;
    this.busy = true;
    this.drawPrediction();
    sfx.pop(8);
    await this.releaseStand();
  }

  private restoreStand() {
    for (const b of [...this.standTowers.flat(), ...this.flying.map((f) => f.node)])
      if (!b.destroyed) b.destroy();
    this.flying = [];
    this.standTowers = this.stand!.towers.map((t) =>
      t.map((_, k) => {
        const b = blockArt(colorFor(this.standRounds[this.index].color + k));
        this.layer.addChild(b);
        return b;
      }),
    );
    this.layoutTowers();
  }

  private drawPrediction() {
    const g = this.prediction.clear();
    if (!this.stand || this.guess === null) return;
    drawHeart(g);
    g.position.set(this.standX(this.guess) + px(this.stand.towers[this.guess][2]), this.floor - 3 * BH - 40);
  }

  private async replayStand() {
    if (this.busy || this.dead || !this.observation.replay()) return;
    this.busy = true;
    this.watchAgain.visible = this.continueStand.visible = false;
    this.explain.clear();
    this.restoreStand();
    await this.ctx.say('tower.watch-again');
    if (this.dead) return;
    await this.releaseStand();
  }

  private advanceStand() {
    if (this.busy || this.dead || !this.observation.continue()) return;
    this.watchAgain.visible = this.continueStand.visible = false;
    void this.next();
  }

  private async releaseStand() {
    await this.ctx.tw.wait(0.6);
    sfx.whoosh();
    this.drawMarks();
    await this.ctx.tw.wait(0.5);
    const fall = 1 - this.stand!.stands;
    const tower = this.standTowers[fall];
    const k = topples(this.stand!.towers[fall], null);
    const lean = Math.sign(this.stand!.towers[fall][2]);
    this.drawStandExplanation();
    sfx.rumble();
    this.tumble(tower.slice(k), this.standX(fall), lean);
    this.standTowers[fall] = tower.slice(0, k);
    await this.ctx.tw.wait(1);
    await this.ctx.say('tower.stand-result');
    await this.ctx.say('tower.result-controls');
    if (this.dead) return;
    this.observation.settle();
    this.busy = false;
    this.watchAgain.visible = this.continueStand.visible = true;
  }

  private drawStandExplanation() {
    if (!this.stand) return;
    const fall = 1 - this.stand.stands;
    const k = topples(this.stand.towers[fall], null);
    const lean = Math.sign(this.stand.towers[fall][2]);
    // Show why with a ghost of the fallen tower and the middle line of its top blocks.
    const g = this.explain.clear();
    const x0 = this.standX(fall);
    const offs = this.stand!.towers[fall];
    for (let j = 0; j < offs.length; j++)
      outlineBlock(g, x0 + px(offs[j]) - BW / 2, this.floor - (j + 1) * BH);
    const mid = x0 + px(middleFrom(offs, k));
    const below = x0 + px(offs[k - 1]);
    dashed(g, mid, this.floor - (offs.length + 0.5) * BH, mid, this.floor - (k - 1) * BH, swatch.red.fill, 5);
    edgeMark(g, below + (lean * BW) / 2, this.floor - k * BH);
    // And the middle line for the tower that stands: over the block below.
    const up = this.stand!.stands;
    const ux = this.standX(up);
    const uoffs = this.stand!.towers[up];
    const umid = ux + px(middleFrom(uoffs, 1));
    dashed(g, umid, this.floor - 3.5 * BH, umid, this.floor - BH, swatch.green.fill, 5);
  }

  // Mend the leaning tower -------------------------------------------------------------------------

  /** Eighths from the tower's base (level 8: the table edge) to screen x. */
  mendScreen(u: number) {
    return (this.tableTrialTask ? this.edge : this.towerX) + px(u);
  }

  /** Where the `k`th block up stands: on the floor, or on the table at level 8. */
  heldY(k: number) {
    return (this.tableTrialTask ? this.tableTop : this.floor) - k * BH;
  }

  /** Screen x back to eighths, snapped into the moving block's domain; null outside level 8's drop region. */
  mendDrop(x: number, y = 0): number | null {
    const trial = this.trial;
    if (!(trial instanceof MendTrial || trial instanceof WeightTrial)) return null;
    const u = ((x - this.mendScreen(0)) * W) / BW;
    if (!(trial instanceof WeightTrial)) return mendSlot(trial.task, u);
    // Level 6's forgiving region: up to two blocks behind the edge and a block and a half past it, above the table.
    const out = trial.task.direction * u;
    if (y > this.tableTop + 40 || out < -2 * W || out > 1.6 * W) return null;
    return weightSlot(trial.task, u);
  }

  /** Where the moving block rests now: on the tower, or (level 8, before it is placed) in the tray's first place. */
  private moverHome() {
    const trial = this.trial!;
    if (trial.top === null) return towerLayout(this.view).tray(0);
    return { x: this.mendScreen(trial.top), y: this.heldY(trial.base.length) };
  }

  /** The hint's slot for the task in play. */
  private ropeHint() {
    const trial = this.trial!;
    if (trial instanceof SpareTrial) return spareHint(trial.task);
    return trial instanceof WeightTrial ? weightHint(trial.task) : mendHint(trial.task);
  }

  /** The table and star line for the rope task. */
  private drawRopeTable() {
    const task = this.tableTrialTask;
    if (!task) return;
    // The star stands just above the held blocks, clear of the raised buttons' captions.
    const trial = this.trial;
    const short =
      trial instanceof SpareTrial &&
      trial.top !== null &&
      (trial.phase === 'result' || trial.phase === 'releasing') &&
      spareOutcome(trial.task, trial.top) === 'short';
    this.drawTable(task.direction, task.star, task.held.length, short);
  }

  /** The tower as the trial holds it, ropes on, with a fresh drag on the top block. */
  private restoreMend() {
    const trial = this.trial!;
    this.topDrag?.destroy();
    this.topDrag = null;
    for (const b of [...this.mendBlocks, ...this.flying.map((f) => f.node)]) if (!b.destroyed) b.destroy();
    this.flying = [];
    this.spareOut?.destroy();
    this.spareOut = null;
    this.clearSpareTabs();
    if (trial instanceof SpareTrial) {
      this.restoreSpare(trial);
      return;
    }
    const blocks = trial.base.length + 1;
    this.mendBlocks = Array.from({ length: blocks }, (_, k) => {
      const b = blockArt(colorFor(trial.task.color + k));
      b.eventMode = 'none';
      this.layer.addChild(b);
      return b;
    });
    const top = this.mendBlocks[this.mendBlocks.length - 1];
    top.hitArea = new Rectangle(-BW / 2 - 10, -BH - 30, BW + 20, BH + 40);
    this.topDrag = draggable(top, this.ctx.tw, {
      onPick: () => {
        sfx.tick();
        this.topPointer = null;
        this.topCancelled = false;
      },
      onMove: (x, y) => this.aimMend(x, y),
      onDrop: (x, y) => this.dropMend(x, y),
    });
    // After the drag's own handler, so the pointer is known by the time a window cancel arrives.
    top.on('pointerdown', (e) => {
      if (this.topDrag?.dragging && this.topPointer === null) this.topPointer = e.pointerId;
    });
    this.layoutMend();
  }

  private clearSpareTabs() {
    for (const tab of this.spareTabs) tab.destroy();
    this.spareTabs = [];
  }

  private restoreSpare(trial: SpareTrial) {
    this.sparePieces = trial.base.map((_, index) => {
      const piece = blockArt(colorFor(trial.task.color + index));
      piece.eventMode = 'none';
      this.layer.addChild(piece);
      return piece;
    });
    this.spareTabs = trial.base.map((_, index) => {
      const tab = new Graphics();
      onTap(
        tab,
        () => {
          if (this.busy || this.finished || !trial.move(index)) return;
          sfx.clunk();
          void this.shiftSpare(trial, index);
        },
        { radius: SPARE_TAB_R },
      );
      this.layer.addChild(tab);
      return tab;
    });
    this.orderSparePieces(trial);
    this.layoutSpare(trial);
  }

  private orderSparePieces(trial: SpareTrial) {
    this.mendBlocks = this.sparePieces.filter((_, index) => index !== trial.top);
    this.spareOut = trial.top === null ? null : this.sparePieces[trial.top];
  }

  private layoutSpare(trial: SpareTrial, duration = 0) {
    const tower = trial.tower;
    const position = (piece: Container, x: number, y: number) => {
      if (duration) void this.ctx.tw.to(piece, { x, y }, { duration, ease: ease.outQuad });
      else piece.position.set(x, y);
    };
    this.mendBlocks.forEach((piece, row) => position(piece, this.mendScreen(tower[row]), this.heldY(row)));
    if (this.spareOut) {
      const { x, y } = towerLayout(this.view).tray(0);
      position(this.spareOut, x, y);
    }
    this.drawSpareTabs(trial);
    this.drawMarks();
  }

  private drawSpareTabs(trial: SpareTrial) {
    const show = trial.phase === 'held' && !this.busy && !this.finished;
    const { color, held, direction } = trial.task;
    let row = 0;
    this.spareTabs.forEach((tab, index) => {
      tab.visible = show && trial.top !== index;
      if (trial.top === index) return;
      const { x, y } = spareTab(this.view, held, direction, row++);
      if (!tab.visible) return;
      const block = this.sparePieces[index];
      const finishX = block.x - (direction * BW) / 2 - x;
      tab.position.set(x, y);
      if (index === this.hintSlot) {
        hintBlock(this.hintGhost, 0.55, line(swatch.yellow.line, 5));
        this.hintGhost.position.copyFrom(block.position);
        this.hintGhost.visible = true;
      }
      drawSpareTab(tab, colorFor(color + index), direction, finishX, index === this.hintSlot);
    });
    if (!show || this.hintSlot === trial.top) this.hintGhost.visible = false;
  }

  private async shiftSpare(trial: SpareTrial, selected?: number) {
    this.busy = this.shiftingSpare = true;
    this.mendButtons();
    this.orderSparePieces(trial);
    this.layoutSpare(trial, 0.2);
    const tab = selected === undefined ? undefined : this.spareTabs[selected];
    if (tab && this.spareOut) {
      tab.visible = true;
      tab.tint = this.spareOut.tint = swatch.yellow.light;
    }
    // A resize can snap the blocks into place and cancel their tweens. Keep the control lock on the scene clock.
    await this.ctx.tw.wait(0.21);
    if (this.dead) return;
    if (tab && this.spareOut) tab.tint = this.spareOut.tint = 0xffffff;
    this.busy = this.shiftingSpare = false;
    this.layoutSpare(trial);
    this.mendButtons();
  }

  private layoutMend() {
    const trial = this.trial;
    if (!trial) return;
    const n = trial.base.length;
    const home = this.moverHome();
    this.mendBlocks.forEach((b, k) => {
      const busy = this.ctx.tw.busy(b) || (k === n && this.topDrag?.dragging);
      if (busy) return;
      if (k === n) b.position.set(home.x, home.y);
      else b.position.set(this.mendScreen(trial.base[k]), this.heldY(k));
    });
    if (this.topDrag) {
      this.topDrag.home = home;
      this.topDrag.enabled = !this.busy && !this.finished && trial.phase === 'held';
    }
    this.drawMendHint();
    this.drawMarks();
  }

  /** Which buttons the two places hold now. */
  private mendButtons() {
    const t = this.trial;
    const held = !!t && !this.busy && !this.finished && t.phase === 'held';
    const result = !!t && !this.busy && t.phase === 'result';
    this.undo.visible = held && t.canUndo;
    this.letGo.visible = held;
    this.watchAgain.visible = this.tryAgain.visible = result;
    if (this.topDrag) this.topDrag.enabled = held;
    if (t instanceof SpareTrial) this.drawSpareTabs(t);
  }

  private aimMend(x: number, y: number) {
    if (!this.trial) return;
    const s = this.mendDrop(x, y);
    this.ghost.visible = s !== null;
    if (s === null) return;
    aimBlock(this.ghost);
    this.ghost.position.set(this.mendScreen(s), this.heldY(this.trial.base.length));
  }

  /** A drop slides the top block to the snapped slot; a cancel or the same slot records nothing. */
  private dropMend(x: number, y: number): boolean {
    this.ghost.visible = false;
    const trial = this.trial;
    if (!trial || this.busy || this.finished || this.topCancelled) {
      this.topCancelled = false;
      return false;
    }
    const s = this.mendDrop(x, y);
    if (s === null || !trial.move(s)) return false;
    sfx.clunk();
    this.slideTop();
    return true;
  }

  private slideTop() {
    const top = this.mendBlocks[this.mendBlocks.length - 1];
    const home = this.moverHome();
    this.topDrag!.home = home;
    void this.ctx.tw.to(top, home, { duration: 0.15, ease: ease.outQuad }).then(() => this.drawMarks());
    this.mendButtons();
    this.drawMarks();
  }

  private undoMend() {
    if (this.busy || this.finished || !this.trial?.undo()) return;
    sfx.whoosh();
    if (this.trial instanceof SpareTrial) void this.shiftSpare(this.trial);
    else this.slideTop();
  }

  async letGoMend() {
    const trial = this.trial;
    if (this.busy || this.finished || !trial) return;
    if (!trial.letGo()) {
      // Not a trial and not a mistake: just the reminder.
      sfx.tick();
      void this.ctx.say(
        trial instanceof SpareTrial
          ? 'towerspare.take-first'
          : trial instanceof WeightTrial
            ? 'towerweight.place-first'
            : 'tower.mend-move',
      );
      return;
    }
    this.busy = true;
    this.mendButtons();
    this.drawMendHint();
    sfx.pop(8);
    await this.releaseMend();
  }

  /** The ropes lift away and the tower settles: it stands, or the blocks from the one that lost support fall. */
  private async releaseMend() {
    const trial = this.trial!;
    await this.ctx.tw.wait(0.4);
    if (this.dead) return;
    sfx.whoosh();
    this.drawMarks();
    await this.ctx.tw.wait(0.5);
    if (this.dead) return;
    const xs = trial.tower;
    const table = this.tableTrialTask;
    const spare = trial instanceof SpareTrial;
    const k = table ? topples(xs, 0, table.direction) : topples(xs, null);
    this.showingSpareOutcome = spare;
    if (trial.stands) {
      trial.settle();
      const mid = this.drawMendStanding(xs);
      sfx.sparkle();
      sfx.tada();
      const sx = table ? this.mendScreen(table.star * table.direction) : mid;
      const sy = table ? this.heldY(table.held.length + 0.6) - 10 : this.heldY(xs.length) - 20;
      this.ctx.particles.burst(sx, sy, {
        kind: 'star',
        colors: [0xffd54a, 0xffffff],
        count: 18,
        speed: [150, 320],
        gravity: 0,
        life: [0.6, 1],
      });
      await this.ctx.say(spare ? 'towerspare.stands' : table ? 'towerweight.stands' : 'tower.mend-stands');
      await this.ctx.tw.wait(0.6);
      if (this.dead) return;
      return void this.next();
    }
    this.drawMendExplanation();
    if (k < 0) {
      this.drawRopeTable();
      sfx.tick();
      await this.ctx.say('towerspare.short');
    } else {
      sfx.rumble();
      const lean =
        k === 0 ? trial.task.direction : Math.sign(middleFrom(xs, k) - xs[k - 1]) || trial.task.direction;
      this.topDrag?.destroy();
      this.topDrag = null;
      this.tumble(this.mendBlocks.slice(k), k === 0 ? this.edge : this.mendScreen(xs[k - 1]), lean);
      this.mendBlocks = this.mendBlocks.slice(0, k);
      await this.ctx.tw.wait(1);
      if (this.dead) return;
      await this.ctx.say(k === 0 ? 'tower.fell-table' : 'tower.fell-block');
    }
    if (this.dead) return;
    trial.settle();
    if (trial.hintDue && !trial.hinted) {
      trial.hinted = true;
      this.hints++;
      this.hintSlot = this.ropeHint();
      if (spare) this.spareHintPending = true;
      else {
        await this.ctx.say('tower.reach-hint');
        if (this.dead) return;
      }
    }
    await this.ctx.say(spare ? 'towerspare.try' : 'tower.mend-try');
    if (this.dead) return;
    this.busy = false;
    this.mendButtons();
  }

  private drawMendStanding(xs: readonly number[]) {
    // The table supports all blocks. On the floor show the upper group's middle over its bottom support.
    const from = this.tableTrialTask ? 0 : 1;
    const mid = this.mendScreen(middleFrom(xs, from));
    dashed(
      this.explain.clear(),
      mid,
      this.heldY(xs.length + 0.5),
      mid,
      this.heldY(from),
      swatch.green.fill,
      5,
    );
    return mid;
  }

  /** Why it fell: the outlines of the tower as she let it go, the middle of the falling blocks, the edge it passed. */
  private drawMendExplanation() {
    const trial = this.trial;
    if (!trial) return;
    const xs = trial.tower;
    const table = this.tableTrialTask;
    const k = table ? topples(xs, 0, table.direction) : topples(xs, null);
    const g = this.explain.clear();
    if (k < 0) {
      if (trial instanceof SpareTrial && !trial.stands) {
        const { direction, star } = trial.task;
        const outward = xs.map((x) => x * direction);
        const closest = Math.max(...outward);
        const y = this.heldY(outward.indexOf(closest) + 0.5);
        const x = this.mendScreen(closest * direction) + (direction * BW) / 2;
        const goal = this.mendScreen(star * direction);
        shortLine(g, x, goal, y);
      }
      return;
    }
    for (let j = k; j < xs.length; j++) outlineBlock(g, this.mendScreen(xs[j]) - BW / 2, this.heldY(j + 1));
    const mid = this.mendScreen(middleFrom(xs, k));
    // The red line marks the edge that failed: the table's (level 8), or the block below's.
    const lean =
      k === 0 ? trial.task.direction : Math.sign(middleFrom(xs, k) - xs[k - 1]) || trial.task.direction;
    const edge = k === 0 ? this.edge : this.mendScreen(xs[k - 1]) + (lean * BW) / 2;
    dashed(
      g,
      mid,
      this.heldY(xs.length + 0.5),
      mid,
      k === 0 ? this.heldY(0) + 30 : this.heldY(k - 1),
      swatch.red.fill,
      5,
    );
    edgeMark(g, edge, this.heldY(k));
  }

  private async replayMend() {
    if (this.busy || this.dead || !this.trial?.watchAgain()) return;
    this.busy = true;
    this.showingSpareOutcome = false;
    this.mendButtons();
    this.explain.clear();
    this.restoreMend();
    await this.ctx.say('tower.watch-again');
    if (this.dead) return;
    await this.releaseMend();
  }

  /** Ropes back on, the tower as she let it go, so she revises from her own attempt. */
  private tryMendAgain() {
    if (this.busy || this.dead || !this.trial?.tryAgain()) return;
    sfx.tick();
    this.showingSpareOutcome = false;
    this.explain.clear();
    this.drawRopeTable();
    this.restoreMend();
    this.mendButtons();
    if (this.spareHintPending) {
      this.spareHintPending = false;
      void this.ctx.say('towerspare.hint');
    }
  }

  /** After two tumbles, the place that works glows where the top block would rest. */
  private drawMendHint() {
    const trial = this.trial;
    const show =
      !!trial && !(trial instanceof SpareTrial) && this.hintSlot !== null && trial.phase === 'held';
    this.hintGhost.visible = show;
    if (!show) return;
    hintBlock(this.hintGhost, 0.7, { width: 4, color: swatch.yellow.line });
    this.hintGhost.position.set(this.mendScreen(this.hintSlot!), this.heldY(trial.base.length));
  }

  // Reach the star ----------------------------------------------------------------------------------

  private buildReach() {
    this.reachRound = this.reachRounds[this.index];
    for (let i = 0; i < this.reachRound.blocks; i++) {
      const node = blockArt(colorFor(i + 2));
      node.hitArea = new Rectangle(-BW / 2 - 10, -BH - 30, BW + 20, BH + 40);
      this.layer.addChild(node);
      const t: TrayBlock = {
        node,
        x: null,
        depth: -1,
        cancelled: false,
        pointerId: null,
        drag: draggable(node, this.ctx.tw, {
          onPick: () => this.pick(t),
          onMove: (x, y) => this.aim(x, y),
          onDrop: (x, y) => this.place(t, x, y),
        }),
      };
      node.on('pointerdown', (e) => {
        if (t.drag.dragging && t.pointerId === null) t.pointerId = e.pointerId;
      });
      this.tray.push(t);
    }
    this.layoutReach();
  }

  /** The stack on the table, bottom first. */
  get placed(): TrayBlock[] {
    return this.tray.filter((t) => t.x !== null).sort((a, b) => a.depth - b.depth);
  }

  private layoutReach() {
    const round = this.reachRound;
    if (!round) return;
    const v = this.view;
    const top = this.tableTop;
    this.drawTable(round.direction, round.star, round.blocks);
    const loose = this.tray.filter((t) => t.x === null);
    loose.forEach((t, i) => {
      const home = towerLayout(v).tray(i);
      t.drag.home = home;
      if (!t.drag.dragging && !this.ctx.tw.busy(t.node)) t.node.position.set(home.x, home.y);
    });
    const placed = this.placed;
    placed.forEach((t, k) => {
      if (!t.drag.dragging && !this.ctx.tw.busy(t.node))
        t.node.position.set(this.reachScreen(t.x!), top - k * BH);
    });
    if (this.ghost.visible && this.aimSlot !== null)
      this.ghost.position.set(this.reachScreen(this.aimSlot), top - placed.length * BH);
    if (this.hintGhost.visible && this.hintSlot !== null)
      this.hintGhost.position.set(this.reachScreen(this.hintSlot), top - placed.length * BH);
    // Blocks in the tray move freely; on the stack only the top one lifts off again.
    for (const t of this.tray)
      if (!t.drag.dragging)
        t.drag.enabled = !this.busy && !this.finished && (t.x === null || t === placed[placed.length - 1]);
  }

  /** The table reaching toward `direction`, and the star line `star` eighths past its edge, above `blocks` blocks. */
  private drawTable(direction: 1 | -1, star: number, blocks: number, dimStar = false) {
    drawTable(this.table.clear(), this.view, this.tableTop, this.floor, direction, star, blocks, dimStar);
  }

  /** The slot a block over (x, y) would drop into: the next level up, snapped to eighths. */
  private slot(x: number, y: number): number | null {
    if (y > this.tableTop + 40) return null;
    return reachDrop(x, this.edge, BW, this.reachRound!.direction);
  }

  private pick(t: TrayBlock) {
    sfx.tick();
    t.x = null;
    t.depth = -1;
    t.cancelled = false;
    t.pointerId = null;
    this.hintGhost.visible = false;
    this.glowTop = false;
  }

  private aim(x: number, y: number) {
    const s = this.slot(x, y);
    this.aimSlot = s;
    this.ghost.visible = s !== null;
    if (s === null) return;
    const k = this.placed.length;
    aimBlock(this.ghost);
    this.ghost.position.set(this.reachScreen(s), this.tableTop - k * BH);
  }

  private place(t: TrayBlock, x: number, y: number): boolean {
    this.ghost.visible = false;
    const s = this.slot(x, y);
    if (this.busy || this.finished || t.cancelled || s === null) {
      t.x = null;
      this.layoutReach();
      return false;
    }
    const placedBelow = this.placed.filter((p) => p !== t);
    // A block lifted from the middle of the stack can't be put back on top of itself.
    if (placedBelow.length >= this.reachRound!.blocks) return false;
    t.x = s;
    this.hintGhost.visible = false;
    const k = placedBelow.length;
    t.depth = k;
    this.busy = true;
    for (const block of this.tray) block.drag.enabled = false;
    void this.ctx.tw
      .to(
        t.node,
        { x: this.reachScreen(s), y: this.tableTop - k * BH },
        { duration: 0.15, ease: ease.outQuad },
      )
      .then(() => void this.settled());
    sfx.clunk();
    return true;
  }

  /** After a block lands: does it all stand, and does anything touch the star? */
  private async settled() {
    const round = this.reachRound;
    if (!round || this.finished) return;
    const stack = this.placed;
    const xs = stack.map((t) => t.x!);
    const falls = topples(xs, 0);
    if (falls >= 0) {
      // A topple is an experiment, never a miss: it only brings the help closer.
      this.busy = true;
      this.wrongs++;
      // The ghosts of the falling blocks stay a moment with the line through their middle.
      const g = this.explain.clear();
      const mid = this.reachScreen(middleFrom(xs, falls));
      const under = falls === 0 ? this.edge : this.reachScreen(xs[falls - 1]) + (round.direction * BW) / 2;
      for (let j = falls; j < xs.length; j++)
        outlineBlock(g, this.reachScreen(xs[j]) - BW / 2, this.tableTop - (j + 1) * BH);
      dashed(
        g,
        mid,
        this.tableTop - (xs.length + 0.3) * BH,
        mid,
        this.tableTop - falls * BH + 30,
        swatch.red.fill,
        5,
      );
      g.moveTo(under, this.tableTop - falls * BH - 8)
        .lineTo(under, this.tableTop - falls * BH + 20)
        .stroke(line(swatch.red.line, 6));
      sfx.rumble();
      const down = stack.slice(falls);
      for (const t of down) {
        t.x = null;
        t.drag.enabled = false;
      }
      // Fly a copy so the real block can float home to the tray.
      for (const t of down) t.node.visible = false;
      const copies = down.map((t) => {
        const c = blockArt(colorFor(this.tray.indexOf(t) + 2));
        c.position.copyFrom(t.node.position);
        this.layer.addChild(c);
        return c;
      });
      this.tumble(copies, this.edge - round.direction * 200, round.direction);
      await this.ctx.say(falls === 0 ? 'tower.fell-table' : 'tower.fell-block');
      this.explain.clear();
      // Back in the tray, fading in.
      this.layoutReach();
      for (const t of down) {
        t.node.visible = true;
        t.node.alpha = 0;
        void this.ctx.tw.to(t.node, { alpha: 1 }, { duration: 0.3 });
      }
      this.busy = false;
      this.layoutReach();
      if (this.wrongs >= 2) this.reachHint();
      return;
    }
    this.layoutReach();
    if (reached(xs, round.star)) {
      this.busy = true;
      sfx.sparkle();
      sfx.tada();
      const sx = this.reachScreen(round.star);
      this.ctx.particles.burst(sx, this.tableTop - (round.blocks + 0.6) * BH - 10, {
        kind: 'star',
        colors: [0xffd54a, 0xffffff],
        count: 18,
        speed: [150, 320],
        gravity: 0,
        life: [0.6, 1],
      });
      for (const t of this.tray) t.drag.enabled = false;
      await this.ctx.say('tower.star');
      await this.ctx.tw.wait(0.6);
      return void this.next();
    }
    if (stack.length === round.blocks) {
      // A full stack short of the star is an experiment too: explained, never a miss.
      this.wrongs++;
      await this.ctx.say('tower.not-yet');
      if (this.wrongs >= 2) this.reachHint();
    }
    this.busy = false;
    this.layoutReach();
  }

  /** A glowing place for the next block that leads to the star, or a glow on the top block to take off. */
  private reachHint() {
    const round = this.reachRound!;
    if (!this.hinted) {
      this.hinted = true;
      this.hints++;
    }
    const xs = this.placed.map((t) => t.x!);
    const way = finish(xs, round);
    if (way && way.length) {
      this.hintSlot = way[0];
      hintBlock(this.hintGhost, 0.7, { width: 4, color: swatch.yellow.line });
      this.hintGhost.position.set(this.reachScreen(way[0]), this.tableTop - xs.length * BH);
      this.hintGhost.visible = true;
      void this.ctx.say('tower.reach-hint');
    } else {
      this.glowTop = true;
      void this.ctx.say('tower.reach-off');
    }
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (!this.glowTop || this.finished) return;
    const stack =
      this.plan.mode === 'reach' ? this.placed.map((t) => t.node) : this.roped ? this.mendBlocks : this.stack;
    const top = stack[stack.length - 1];
    if (!top) return;
    const a = 0.55 + 0.3 * Math.sin(this.clock * 6);
    glowBlock(g, top, a);
  }

  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.drawMarks();
    sfx.tada();
    await this.ctx.say('tower.done');
    await this.ctx.tw.wait(0.5);
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new BlockTower(ctx);
