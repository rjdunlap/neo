import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { checkIcon, magnifierIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { batteryArt, handIcon, lanternMini, switchGlyph, WIRE, WIRE_LIT } from './art';
import {
  contrastAnswer,
  contrastCheck,
  CONTRAST_BOARDS,
  hasContrast,
  makeContrast,
  type Topology,
} from './contrast';
import { contrastLayout, type Pt } from './layout';
import { GLOW_AFTER, HelpTally } from './logic';
import { kindOf, STATES, WS_SLOTS, wsLit, type SwitchState } from './workshop';

export const SWITCHES = ['A', 'B'] as const;
export const CARD_COLORS = [swatch.blue, swatch.pink];

export function touchTile(tap: () => void) {
  const node = new Container();
  const face = new Graphics();
  face.eventMode = 'none';
  node.addChild(face);
  onTap(node, tap);
  return { node, face };
}

export function setTile(tile: ReturnType<typeof touchTile>, at: Pt, width: number, height: number) {
  tile.node.position.copyFrom(at);
  tile.node.hitArea = new Rectangle(-width / 2, -height / 2, width, height);
}

export function frame(face: Graphics, width: number, height: number, border: number, fill = cream) {
  face
    .clear()
    .roundRect(-width / 2, -height / 2, width, height, 23)
    .fill(fill)
    .stroke({ width: 5, color: border });
}

export class ContrastBoard {
  readonly tile;
  private readonly wires = new Graphics();
  private readonly number;
  private readonly badges = SWITCHES.map((name) => label(name, 25));
  private readonly battery = batteryArt(true, true);
  private readonly dark = lanternMini(false, 0.56);
  private readonly bright = lanternMini(true, 0.56);

  constructor(
    private readonly index: number,
    readonly topology: Topology,
    tap: () => void,
  ) {
    this.tile = touchTile(tap);
    this.number = label(String(index + 1), 27, CARD_COLORS[index].line);
    this.battery.scale.set(0.56);
    for (const node of [this.wires, this.number, this.battery, this.dark, this.bright, ...this.badges]) {
      node.eventMode = 'none';
      this.tile.node.addChild(node);
    }
  }

  draw(width: number, height: number, state: SwitchState, selected: boolean, wrong: boolean) {
    const color = CARD_COLORS[this.index];
    frame(
      this.tile.face,
      width,
      height,
      wrong ? swatch.red.line : selected ? color.line : color.light,
      selected ? color.light : cream,
    );
    const half = width / 2;
    this.number.position.set(-half + 25, -height / 2 + 25);
    const on = wsLit(CONTRAST_BOARDS[this.topology], state);
    const left = -half + 64,
      right = half - 62;
    this.battery.position.set(left, 9);
    this.dark.position.set(right, 9);
    this.bright.position.copyFrom(this.dark.position);
    this.dark.visible = !on;
    this.bright.visible = on;

    const split = left + 46,
      join = right - 40;
    const mid = (split + join) / 2;
    const topY = -40,
      lowerY = 13,
      returnY = 61;
    const w = this.wires.clear();
    const line = (...points: [number, number][]) => {
      w.moveTo(...points[0]);
      for (const point of points.slice(1)) w.lineTo(...point);
    };
    line([left, -24], [left, topY], [split, topY]);
    line([join, topY], [right, topY], [right, -19]);
    line([left, 42], [left, returnY], [right, returnY], [right, 40]);
    w.stroke({ width: 5, color: on ? WIRE_LIT : WIRE, cap: 'round', join: 'round' });

    const parallel = this.topology === 'parallel';
    const placement = CONTRAST_BOARDS[this.topology];
    const ax = (split + mid) / 2,
      bx = (mid + join) / 2;
    for (const [i, slot] of WS_SLOTS.entries()) {
      const piece = placement[slot];
      if (!piece) continue;
      const kind = kindOf(piece);
      const top = i < 2;
      const y = top ? topY : lowerY;
      const x = i % 2 === 0 ? ax : bx;
      const from = i % 2 === 0 ? split : mid;
      const to = i % 2 === 0 ? mid : join;
      const branchLit = on && (parallel ? state[top ? 0 : 1] : true);
      const wire = branchLit ? WIRE_LIT : WIRE;
      if (!top && i % 2 === 0) line([split, topY], [split, y]);
      if (!top && i % 2 === 1) line([join, y], [join, topY]);
      if (kind === 'wire') line([from, y], [to, y]);
      else {
        line([from, y], [x - 17, y]);
        line([x + 17, y], [to, y]);
      }
      w.stroke({ width: 5, color: wire, cap: 'round', join: 'round' });
      if (kind !== 'wire') {
        const j = kind === 'A' ? 0 : 1;
        switchGlyph(w, x, y, state[j], 34, wire);
        this.badges[j].position.set(x, y - 28);
      }
    }
    if (parallel) for (const x of [split, join]) w.circle(x, topY, 5).fill(WIRE);
  }
}

/** Test the same switch states on two prebuilt lanterns, then check which board meets the brief. */
export class Contrast implements Game {
  readonly round;
  readonly boards: ContrastBoard[];
  readonly toggles;
  readonly rowNodes;
  readonly checkButton;
  readonly doneButton;
  readonly helpButton;
  readonly tally = new HelpTally<'see-diff' | 'pick-board'>();
  seen = [true, false, false, false];
  row = 0;
  selected: number | null = null;
  checked = false;
  misses = 0;
  finished = false;
  glowBoard: number | null = null;
  private wrong: number | null = null;
  private glowCheck = false;
  private layout;
  private started = false;
  private readonly glow = new Graphics();
  private readonly brief;

  constructor(private readonly ctx: GameContext) {
    this.round = makeContrast(ctx.rng);
    this.layout = contrastLayout(ctx.view);
    this.brief = label(
      this.round.brief === 'either'
        ? 'Which lights with either switch?'
        : 'Which lights only with both switches?',
      34,
    );
    this.boards = this.round.boards.map((board, i) => new ContrastBoard(i, board, () => this.pick(i)));
    this.toggles = SWITCHES.map((name, i) => {
      const tile = touchTile(() => this.setRow(this.row ^ (1 << i)));
      const badge = label(name, 33);
      badge.position.set(-39, 0);
      badge.eventMode = 'none';
      tile.node.addChild(badge);
      return tile;
    });
    this.rowNodes = STATES.map((_, i) => {
      const tile = touchTile(() => this.setRow(i));
      const results = this.boards.map((_, board) => label('', 21, CARD_COLORS[board].line));
      for (const [j, result] of results.entries()) {
        result.position.set(j === 0 ? -24 : 24, 25);
        result.eventMode = 'none';
        tile.node.addChild(result);
      }
      return { ...tile, results };
    });
    this.helpButton = new RoundButton(handIcon(), swatch.orange, 50, () => this.askForHint());
    this.checkButton = new RoundButton(magnifierIcon(), swatch.yellow, 50, () => this.check());
    this.doneButton = new RoundButton(checkIcon(), swatch.green, 50, () => this.done());
    this.brief.eventMode = this.glow.eventMode = 'none';
    ctx.stage.addChild(
      this.brief,
      ...this.boards.map((b) => b.tile.node),
      ...this.toggles.map((t) => t.node),
      ...this.rowNodes.map((r) => r.node),
      this.helpButton,
      this.checkButton,
      this.doneButton,
      this.glow,
    );
    this.resize(ctx.view);
  }

  get hints() {
    return this.tally.count;
  }

  start() {
    this.started = true;
    void this.ctx.instruct(
      this.round.brief === 'either' ? 'circuitws.instruct.4' : 'circuitws.instruct.4-both',
    );
  }

  private setRow(row: number) {
    if (this.finished || row === this.row) return;
    this.row = row;
    this.seen[row] = true;
    this.wrong = null;
    sfx.clunk();
    this.draw();
  }

  private pick(choice: number) {
    if (this.finished || this.selected === choice) return;
    this.selected = choice;
    this.checked = false;
    this.wrong = null;
    this.glowCheck = false;
    sfx.tick();
    this.draw();
  }

  private check() {
    if (this.finished) return;
    const result = contrastCheck(this.round, this.seen, this.selected);
    if (result === 'observe' || result === 'choose') {
      void this.ctx.say(result === 'observe' ? 'circuitws.need-diff' : 'circuitws.choose-board');
      return;
    }
    this.glowCheck = false;
    if (result === 'right') {
      this.wrong = this.glowBoard = null;
      if (!this.checked) {
        sfx.bell(11, 0.3);
        this.ctx.pet.cheer();
      }
      this.checked = true;
      void this.ctx.say('circuitws.solved.4');
    } else {
      this.misses++;
      sfx.boing();
      this.row = 1;
      this.seen[1] = true;
      this.wrong = this.selected;
      if (this.misses >= GLOW_AFTER) this.hintBoard();
      void this.ctx.say(this.round.brief === 'either' ? 'circuitws.either-fail' : 'circuitws.both-fail');
    }
    this.draw();
  }

  private hintBoard() {
    this.tally.give('pick-board');
    this.glowBoard = contrastAnswer(this.round);
  }

  askForHint() {
    if (this.finished) return;
    if (!hasContrast(this.seen)) {
      this.tally.give('see-diff');
      this.setRow(1);
      void this.ctx.say('circuitws.see-diff');
    } else if (this.checked) {
      void this.ctx.say('circuitws.solved.4');
    } else {
      this.hintBoard();
      this.draw();
      void this.ctx.say('circuitws.pick-board');
    }
  }

  private done() {
    if (this.finished) return;
    if (!this.checked) {
      this.glowCheck = true;
      this.draw();
      void this.ctx.say('circuitws.check-board');
      return;
    }
    this.finished = true;
    sfx.sparkle();
    void this.ctx.tw
      .wait(0.4)
      .then(() => this.ctx.alive && this.ctx.finish({ misses: this.misses, hints: this.hints }));
  }

  restart() {
    if (this.finished) return;
    this.seen = [true, false, false, false];
    this.row = 0;
    this.selected = this.wrong = this.glowBoard = null;
    this.checked = this.glowCheck = false;
    this.draw();
  }

  private draw() {
    const { boardH, boardW, rowW, boards, check, done } = this.layout;
    const state = STATES[this.row];
    this.boards.forEach((b, i) => b.draw(boardW, boardH, state, i === this.selected, i === this.wrong));
    for (const [i, tile] of this.toggles.entries()) {
      frame(tile.face, 144, 100, swatch.teal.line, state[i] ? swatch.teal.light : cream);
      switchGlyph(tile.face, 20, 3, state[i], 50, ink);
    }
    for (const [i, tile] of this.rowNodes.entries()) {
      const active = i === this.row;
      frame(
        tile.face,
        rowW,
        100,
        active ? swatch.teal.line : swatch.brown.light,
        active ? swatch.teal.light : cream,
      );
      switchGlyph(tile.face, -24, -14, STATES[i][0], 24, WIRE);
      switchGlyph(tile.face, 24, -14, STATES[i][1], 24, WIRE);
      for (const [j, result] of tile.results.entries()) {
        result.text = this.seen[i]
          ? `${j + 1} ${wsLit(CONTRAST_BOARDS[this.round.boards[j]], STATES[i]) ? '✷' : '○'}`
          : '·';
      }
    }
    this.doneButton.alpha = this.checked ? 1 : 0.55;
    this.glow.clear();
    if (this.glowBoard !== null) {
      const { x, y } = boards[this.glowBoard];
      this.glow
        .roundRect(x - boardW / 2 - 7, y - boardH / 2 - 7, boardW + 14, boardH + 14, 30)
        .stroke({ color: swatch.orange.line, width: 6 });
    }
    if (this.checked || this.glowCheck) {
      const { x, y } = this.checked ? done : check;
      this.glow.circle(x, y, 55).stroke({ color: swatch.orange.line, width: 6 });
    }
  }

  resize(view: View) {
    const layout = (this.layout = contrastLayout(view));
    this.brief.position.copyFrom(layout.brief);
    this.boards.forEach((b, i) => setTile(b.tile, layout.boards[i], layout.boardW, layout.boardH));
    this.toggles.forEach((t, i) => setTile(t, layout.toggles[i], 144, 100));
    this.rowNodes.forEach((t, i) => setTile(t, layout.rows[i], layout.rowW, 100));
    this.helpButton.position.copyFrom(layout.help);
    this.checkButton.position.copyFrom(layout.check);
    this.doneButton.position.copyFrom(layout.done);
    this.draw();
  }

  autotouch(): TouchIntent | null {
    if (!this.started || this.finished) return null;
    if (!hasContrast(this.seen)) return { tap: { on: this.toggles[0].node } };
    const answer = contrastAnswer(this.round);
    if (this.selected !== answer) return { tap: { on: this.boards[answer].tile.node } };
    return { tap: { on: this.checked ? this.doneButton : this.checkButton } };
  }

  update() {}
  destroy() {}
}
