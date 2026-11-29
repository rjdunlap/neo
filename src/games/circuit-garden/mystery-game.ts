import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { View } from '../../engine/view';
import { RoundButton } from '../../ui/buttons';
import { checkIcon, magnifierIcon, playIcon } from '../../ui/icons';
import { label } from '../../ui/text';
import type { Game, GameContext, TouchIntent } from '../types';
import { handIcon, lanternMini, switchGlyph, WIRE } from './art';
import { CARD_COLORS, ContrastBoard, frame, setTile, SWITCHES, touchTile } from './contrast-game';
import { mysteryLayout } from './layout';
import { GLOW_AFTER, HelpTally } from './logic';
import {
  boxLit,
  consistentCandidates,
  contradiction,
  isDistinguished,
  makeMystery,
  mysteryCheck,
  noEvidence,
  uninformative,
} from './mystery';
import { STATES } from './workshop';

const BOX_W = 140,
  BOX_H = 100;

/**
 * Level 6, *Find a useful test*: two disclosed circuits and a covered box with switches A and B. Only Test lights the box
 * lamp and writes a row in the log; Check asks which circuit is inside.
 */
export class Mystery implements Game {
  readonly round;
  readonly boards: ContrastBoard[];
  readonly toggles;
  readonly rowNodes;
  readonly testButton;
  readonly checkButton;
  readonly doneButton;
  readonly helpButton;
  readonly tally = new HelpTally<'run-diff' | 'pick-candidate'>();
  /** The box's answer at each `STATES` row, once tested. */
  evidence = noEvidence();
  row = 0;
  selected: number | null = null;
  checked = false;
  misses = 0;
  finished = false;
  glowBoard: number | null = null;
  private wrong: number | null = null;
  private wrongRow: number | null = null;
  private glowTest = false;
  private glowCheck = false;
  private layout;
  private started = false;
  private readonly glow = new Graphics();
  private readonly brief = label('Which circuit is in the box?', 34);
  private readonly box = new Container();
  private readonly boxFace = new Graphics();
  private readonly boxDark = lanternMini(false, 0.5);
  private readonly boxBright = lanternMini(true, 0.5);
  private readonly boxUnknown = label('?', 40, ink);

  constructor(private readonly ctx: GameContext) {
    this.round = makeMystery(ctx.rng);
    this.layout = mysteryLayout(ctx.view);
    this.boards = this.round.candidates.map((t, i) => new ContrastBoard(i, t, () => this.pick(i)));
    this.toggles = SWITCHES.map((name, i) => {
      const tile = touchTile(() => this.setRow(this.row ^ (1 << i)));
      const badge = label(name, 33);
      badge.position.set(-39, 0);
      badge.eventMode = 'none';
      tile.node.addChild(badge);
      return tile;
    });
    // The evidence log: one row per switch state, filled by Test. Display only.
    this.rowNodes = STATES.map(() => {
      const node = new Container();
      const face = new Graphics();
      const result = label('', 25);
      result.position.set(0, 25);
      node.addChild(face, result);
      node.eventMode = 'none';
      return { node, face, result };
    });
    this.boxDark.position.set(28, 4);
    this.boxBright.position.copyFrom(this.boxDark.position);
    this.boxUnknown.position.set(28, 4);
    this.box.addChild(this.boxFace, this.boxDark, this.boxBright, this.boxUnknown);
    this.box.eventMode = 'none';
    this.testButton = new RoundButton(playIcon(), swatch.teal, 50, () => this.test());
    this.helpButton = new RoundButton(handIcon(), swatch.orange, 50, () => this.askForHint());
    this.checkButton = new RoundButton(magnifierIcon(), swatch.yellow, 50, () => this.check());
    this.doneButton = new RoundButton(checkIcon(), swatch.green, 50, () => this.done());
    this.brief.eventMode = this.glow.eventMode = 'none';
    ctx.stage.addChild(
      this.brief,
      ...this.boards.map((b) => b.tile.node),
      ...this.toggles.map((t) => t.node),
      this.testButton,
      this.box,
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

  /** The index of the one diagram that still fits the log, or null while both do. */
  get survivor() {
    const fit = consistentCandidates(this.evidence);
    return fit.length === 1 ? this.round.candidates.indexOf(fit[0]) : null;
  }

  start() {
    this.started = true;
    void this.ctx.instruct('circuitws.instruct.6');
  }

  /** Flipping a switch is free and tells nothing until Test. */
  private setRow(row: number) {
    if (this.finished || row === this.row) return;
    this.row = row;
    this.wrong = this.wrongRow = null;
    sfx.clunk();
    this.draw();
  }

  private test() {
    if (this.finished) return;
    const lit = boxLit(this.round.secret, this.row);
    const fresh = this.evidence[this.row] === null;
    this.evidence[this.row] = lit;
    this.glowTest = false;
    if (lit) sfx.bell(9, 0.25);
    else sfx.tick();
    if (uninformative(this.row)) void this.ctx.say('circuitws.uninformative');
    else if (fresh) void this.ctx.say(lit ? 'circuitws.test-lit' : 'circuitws.test-dark');
    this.draw();
  }

  private pick(choice: number) {
    if (this.finished || this.selected === choice) return;
    this.selected = choice;
    this.checked = false;
    this.wrong = this.wrongRow = null;
    this.glowCheck = false;
    sfx.tick();
    this.draw();
  }

  private check() {
    if (this.finished) return;
    const picked = this.selected === null ? null : this.round.candidates[this.selected];
    const result = mysteryCheck(this.evidence, picked);
    if (result === 'observe' || result === 'choose') {
      void this.ctx.say(result === 'observe' ? 'circuitws.need-test' : 'circuitws.choose-circuit');
      return;
    }
    this.glowCheck = false;
    if (result === 'right') {
      this.wrong = this.wrongRow = this.glowBoard = null;
      if (!this.checked) {
        sfx.bell(11, 0.3);
        this.ctx.pet.cheer();
      }
      this.checked = true;
      void this.ctx.say('circuitws.solved.6');
    } else {
      this.misses++;
      sfx.boing();
      this.wrong = this.selected;
      this.wrongRow = contradiction(picked!, this.evidence);
      if (this.misses >= GLOW_AFTER) this.hintCandidate();
      // A wrong pick is the circuit that does the opposite of what the box did on a one-switch test.
      void this.ctx.say(
        picked === 'series' ? 'circuitws.contradicts-series' : 'circuitws.contradicts-parallel',
      );
    }
    this.draw();
  }

  private hintCandidate() {
    this.tally.give('pick-candidate');
    this.glowBoard = this.survivor;
  }

  askForHint() {
    if (this.finished) return;
    if (!isDistinguished(this.evidence)) {
      // Set a test that tells them apart and point at Test; she runs it herself.
      this.tally.give('run-diff');
      this.row = 1;
      this.wrong = this.wrongRow = null;
      this.glowTest = true;
      this.draw();
      void this.ctx.say('circuitws.run-diff');
    } else if (this.checked) {
      void this.ctx.say('circuitws.solved.6');
    } else {
      this.hintCandidate();
      this.draw();
      void this.ctx.say('circuitws.pick-candidate');
    }
  }

  private done() {
    if (this.finished) return;
    if (!this.checked) {
      this.glowCheck = true;
      this.draw();
      void this.ctx.say('circuitws.check-circuit');
      return;
    }
    this.finished = true;
    sfx.sparkle();
    void this.ctx.tw
      .wait(0.4)
      .then(() => this.ctx.alive && this.ctx.finish({ misses: this.misses, hints: this.hints }));
  }

  /** Start the same box over: the log clears, misses and hints stay. */
  restart() {
    if (this.finished) return;
    this.evidence = noEvidence();
    this.row = 0;
    this.selected = this.wrong = this.wrongRow = this.glowBoard = null;
    this.checked = this.glowCheck = this.glowTest = false;
    this.draw();
  }

  private draw() {
    const { boardH, boardW, rowW, boards, check, done, test } = this.layout;
    const state = STATES[this.row];
    this.boards.forEach((b, i) => b.draw(boardW, boardH, state, i === this.selected, i === this.wrong));
    for (const [i, tile] of this.toggles.entries()) {
      frame(tile.face, 144, 100, swatch.teal.line, state[i] ? swatch.teal.light : cream);
      switchGlyph(tile.face, 20, 3, state[i], 50, ink);
    }
    // The box: its lamp shows only what a Test of this switch state recorded; untested, it is covered.
    const known = this.evidence[this.row];
    frame(this.boxFace, BOX_W, BOX_H, swatch.brown.line, swatch.brown.light);
    this.boxFace
      .roundRect(-BOX_W / 2 + 14, -BOX_H / 2 + 14, 58, BOX_H - 28, 10)
      .fill(swatch.brown.line)
      .stroke({ width: 3, color: ink });
    this.boxFace.moveTo(-BOX_W / 2 + 43, -BOX_H / 2 + 26).lineTo(-BOX_W / 2 + 43, BOX_H / 2 - 26);
    this.boxFace.stroke({ width: 3, color: swatch.brown.light });
    this.boxDark.visible = known === false;
    this.boxBright.visible = known === true;
    this.boxUnknown.visible = known === null;
    for (const [i, row] of this.rowNodes.entries()) {
      const active = i === this.row;
      frame(
        row.face,
        rowW,
        100,
        i === this.wrongRow ? swatch.red.line : active ? swatch.teal.line : swatch.brown.light,
        active ? swatch.teal.light : cream,
      );
      switchGlyph(row.face, -24, -14, STATES[i][0], 24, WIRE);
      switchGlyph(row.face, 24, -14, STATES[i][1], 24, WIRE);
      const lit = this.evidence[i];
      row.result.text = lit === null ? '·' : lit ? '✷ lit' : '○ off';
      row.result.style.fill = lit === null ? ink : CARD_COLORS[0].line;
    }
    this.doneButton.alpha = this.checked ? 1 : 0.55;
    this.glow.clear();
    if (this.glowBoard !== null) {
      const { x, y } = boards[this.glowBoard];
      this.glow
        .roundRect(x - boardW / 2 - 7, y - boardH / 2 - 7, boardW + 14, boardH + 14, 30)
        .stroke({ color: swatch.orange.line, width: 6 });
    }
    const ring = this.checked ? done : this.glowCheck ? check : this.glowTest ? test : null;
    if (ring) this.glow.circle(ring.x, ring.y, 55).stroke({ color: swatch.orange.line, width: 6 });
  }

  resize(view: View) {
    const layout = (this.layout = mysteryLayout(view));
    this.brief.position.copyFrom(layout.brief);
    this.boards.forEach((b, i) => setTile(b.tile, layout.boards[i], layout.boardW, layout.boardH));
    this.toggles.forEach((t, i) => setTile(t, layout.toggles[i], 144, 100));
    this.rowNodes.forEach((r, i) => r.node.position.copyFrom(layout.rows[i]));
    this.testButton.position.copyFrom(layout.test);
    this.box.position.copyFrom(layout.box);
    this.helpButton.position.copyFrom(layout.help);
    this.checkButton.position.copyFrom(layout.check);
    this.doneButton.position.copyFrom(layout.done);
    this.draw();
  }

  /** The ghost finger: close A alone, Test, tap the circuit that still fits, Check, Done. */
  autotouch(): TouchIntent | null {
    if (!this.started || this.finished) return null;
    const survivor = this.survivor;
    if (survivor === null) {
      if (this.row !== 1) return { tap: { on: this.toggles[this.row & 1 ? 1 : 0].node } };
      return { tap: { on: this.testButton } };
    }
    if (this.selected !== survivor) return { tap: { on: this.boards[survivor].tile.node } };
    return { tap: { on: this.checked ? this.doneButton : this.checkButton } };
  }

  update() {}
  destroy() {}
}
