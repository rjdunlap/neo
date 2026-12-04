import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import { visitLayout } from './layout';
import { theaterSymbol } from './theater-art';
import {
  canFinishVisit,
  canWatchVisit,
  editVisit,
  EMPTY_VISIT,
  nextVisitAction,
  sameVisit,
  visitRound,
  VISIT_FAREWELL_TEXT,
  VISIT_RESPONSE_TEXT,
  type VisitAction,
  type VisitDraft,
  type VisitFarewell,
  type VisitField,
  type VisitResponse,
  type VisitRound,
  type VisitShow,
} from './theater-logic';
import { viewpointsSymbol } from './viewpoints-art';
import { visitorPortrait, visitPicture, visitScene, visitSymbol } from './visit-art';

const NAMES = { bunny: 'Bunny', bear: 'Bear', duck: 'Duck', cat: 'Cat', dog: 'Dog' } as const;

/**
 * Story Theater level 18, Neighbor Visits: hear a visiting neighbor's wish, choose to join it, offer another porch
 * activity or kindly say not today, choose a farewell, and watch the visit. Every pair is a good story: no misses.
 */
export class VisitGame implements Game {
  readonly round: VisitRound;
  heard = false;
  draft: VisitDraft = EMPTY_VISIT;
  readonly watched: VisitShow[] = [];
  readonly visitor = new Container();
  private readonly visitorTick: Container;
  readonly responses: { value: VisitResponse; node: Container }[] = [];
  readonly farewells: { value: VisitFarewell; node: Container }[] = [];
  readonly showButton = new Container();
  readonly undoButton = new Container();
  readonly helpButton = new Container();
  readonly finishButton = new Container();
  private readonly background = new Graphics();
  private readonly stage = new Container();
  private readonly selection = new Graphics();
  private readonly helpGlow = new Graphics();
  private readonly title = label('Story Theater', 30, ink);
  private readonly caption = label('Tap your neighbor to hear their wish', 23, ink);
  private previous: VisitDraft | null = null;
  private helped: Container | null = null;
  private pulsed: Container | null = null;
  private shown: VisitShow | null = null;
  private cue = 0;
  private clock = 0;
  private alive = true;
  playing = false;
  finished = false;
  /** Every response and farewell is welcome: nothing here is ever a miss. */
  readonly misses = 0;
  hints = 0;

  constructor(private readonly ctx: GameContext) {
    this.round = visitRound(ctx.rng);
    const { visitor, scenario } = this.round;
    const portrait = visitorPortrait(visitor);
    portrait.scale.set(0.7);
    portrait.position.set(-50, -2);
    const bubble = viewpointsSymbol('speak');
    bubble.scale.set(0.5);
    bubble.position.set(36, -18);
    const name = label(NAMES[visitor], 18, ink);
    name.position.set(36, 26);
    this.visitorTick = viewpointsSymbol('heard');
    this.visitorTick.scale.set(0.45);
    this.visitorTick.position.set(84, -34);
    this.visitorTick.visible = false;
    this.visitor.addChild(tile(220, 106, 'blue'), portrait, bubble, name, this.visitorTick);
    onTap(this.visitor, () => this.hear());
    const card = (w: number, color: 'purple' | 'pink', art: Container, text: string) => {
      const node = new Container();
      art.scale.set(0.62);
      art.y = -14;
      const textNode = label(text, 16, ink);
      textNode.y = 34;
      node.addChild(tile(w, 106, color), art, textNode);
      return node;
    };
    for (const value of this.round.responses) {
      const node = card(
        160,
        'purple',
        visitSymbol(visitPicture(scenario, value)),
        VISIT_RESPONSE_TEXT[scenario][value],
      );
      onTap(node, () => this.choose('response', value));
      this.responses.push({ value, node });
    }
    for (const value of this.round.farewells) {
      const node = card(180, 'pink', visitSymbol(value), VISIT_FAREWELL_TEXT[value]);
      onTap(node, () => this.choose('farewell', value));
      this.farewells.push({ value, node });
    }
    for (const [node, symbol, text, action] of [
      [this.showButton, 'show', 'Watch', () => void this.watch()],
      [this.undoButton, 'undo', 'Undo', () => this.undo()],
      [this.helpButton, 'help', 'Help', () => this.askForHint()],
      [this.finishButton, 'finish', 'Take a bow', () => this.finish()],
    ] as const) {
      const art = theaterSymbol(symbol);
      art.scale.set(0.7);
      art.y = -12;
      const textNode = label(text, 19, ink);
      textNode.y = 34;
      node.addChild(tile(148, 106, symbol === 'finish' ? 'teal' : 'yellow'), art, textNode);
      onTap(node, action);
    }
    for (const node of [this.background, this.selection, this.helpGlow, this.title, this.caption, this.stage])
      node.eventMode = 'none';
    ctx.stage.addChild(
      this.background,
      this.title,
      this.stage,
      this.caption,
      this.visitor,
      ...this.responses.map((r) => r.node),
      ...this.farewells.map((f) => f.node),
      this.showButton,
      this.undoButton,
      this.helpButton,
      this.finishButton,
      this.selection,
      this.helpGlow,
    );
    this.resize(ctx.view);
  }
  start() {
    void this.ctx.instruct('visit.start', this.vars());
  }
  private vars() {
    return { host: NAMES[this.round.host], visitor: NAMES[this.round.visitor] };
  }
  hear() {
    if (!this.alive || this.playing || this.finished) return;
    this.heard = true;
    if (this.pulsed === this.visitor) this.pulsed = null;
    if (this.helped === this.visitor) this.helped = null;
    sfx.tick();
    this.draw();
    void this.ctx.say(`visit.wish.${this.round.scenario}`, this.vars());
  }
  choose(field: VisitField, value: VisitResponse | VisitFarewell) {
    if (!this.alive || this.playing || this.finished) return;
    if (this.draft[field] !== value) {
      this.previous = this.draft;
      this.draft =
        field === 'response'
          ? editVisit(this.draft, 'response', value as VisitResponse)
          : editVisit(this.draft, 'farewell', value as VisitFarewell);
      this.shown = null;
      this.helped = null;
      this.pulsed = null;
      sfx.tick();
      this.draw();
    }
    const line: LineId =
      value === 'join' || value === 'alternate'
        ? `visit.pick.${value}.${this.round.scenario}`
        : `visit.pick.${value as 'decline' | VisitFarewell}`;
    void this.ctx.say(line);
  }
  private undo() {
    if (!this.alive || this.playing || this.finished || this.previous === null) return;
    this.draft = this.previous;
    this.previous = null;
    this.shown = null;
    this.helped = null;
    sfx.tick();
    this.draw();
    void this.ctx.say('visit.undo');
  }
  private async watch() {
    if (!this.alive || this.playing || this.finished) return;
    if (!this.heard) {
      this.pulsed = this.visitor;
      this.drawGlow();
      void this.ctx.say('visit.hearfirst', this.vars());
      return;
    }
    if (!canWatchVisit(this.heard, this.draft)) {
      this.pulsed = this.targetFor(nextVisitAction(this.heard, this.draft, this.watched));
      this.drawGlow();
      void this.ctx.say('visit.pickfirst');
      return;
    }
    const show: VisitShow = { response: this.draft.response!, farewell: this.draft.farewell! };
    const { scenario } = this.round;
    this.playing = true;
    this.helped = null;
    this.pulsed = null;
    this.shown = show;
    sfx.tick();
    const script: LineId[] = [
      'visit.scene.arrive',
      show.response === 'decline' ? 'visit.scene.decline' : `visit.scene.${show.response}.${scenario}`,
      `visit.farewell.${show.farewell}`,
    ];
    for (let i = 0; i < 4; i++) {
      if (!this.alive) return;
      this.cue = i;
      this.draw();
      if (i < script.length) await this.ctx.say(script[i], this.vars());
      if (!this.alive) return;
      await this.ctx.tw.wait(i < script.length ? 0.4 : 0.9);
    }
    if (!this.alive) return;
    const at = this.watched.findIndex((w) => sameVisit(w, show));
    if (at >= 0) this.watched.splice(at, 1);
    this.watched.push(show);
    this.playing = false;
    this.draw();
    void this.ctx.instruct('visit.ready');
  }
  askForHint() {
    if (!this.alive || this.playing || this.finished) return;
    this.hints++;
    const action = nextVisitAction(this.heard, this.draft, this.watched);
    this.helped = this.targetFor(action);
    this.drawGlow();
    const line: LineId =
      action.kind === 'hear'
        ? 'visit.help.hear'
        : action.kind === 'choose'
          ? 'visit.help.choose'
          : action.kind === 'show'
            ? 'visit.help.show'
            : 'visit.help.bow';
    void this.ctx.say(line, this.vars());
  }
  private finish() {
    if (!this.alive || this.playing || this.finished) return;
    if (!canFinishVisit(this.heard, this.draft, this.watched)) {
      const next = nextVisitAction(this.heard, this.draft, this.watched);
      this.pulsed = this.targetFor(next);
      this.drawGlow();
      void this.ctx.say('visit.bowfirst', this.vars());
      return;
    }
    this.finished = true;
    this.drawGlow();
    sfx.bell(8, 0.3);
    void this.ctx.say('visit.done').then(() => {
      if (this.alive) this.ctx.finish({ misses: 0, hints: this.hints });
    });
  }
  private targetFor(action: VisitAction): Container {
    if (action.kind !== 'choose')
      return { hear: this.visitor, show: this.showButton, finish: this.finishButton }[action.kind];
    return action.field === 'response'
      ? this.responses.find((r) => r.value === action.value)!.node
      : this.farewells.find((f) => f.value === action.value)!.node;
  }
  private drawStage() {
    this.stage.removeChildren().forEach((c) => c.destroy({ children: true }));
    const cue = this.playing ? this.cue : this.shown ? 3 : 0;
    this.stage.addChild(visitScene({ ...this.round, show: this.shown, cue }));
    this.caption.text = this.playing
      ? ['Knock, knock!', 'What shall we do?', 'Time to say goodbye…', 'What a kind visit!'][this.cue]
      : canFinishVisit(this.heard, this.draft, this.watched)
        ? 'A kind visit! Take a bow, or try another choice.'
        : !this.heard
          ? 'Tap your neighbor to hear their wish.'
          : 'Pick a response and a goodbye, then watch.';
  }
  private draw() {
    this.drawStage();
    this.drawGlow();
    this.visitorTick.visible = this.heard;
    this.showButton.alpha = canWatchVisit(this.heard, this.draft) && !this.playing ? 1 : 0.55;
    this.undoButton.alpha = this.previous !== null && !this.playing ? 1 : 0.55;
    this.finishButton.alpha =
      canFinishVisit(this.heard, this.draft, this.watched) && !this.playing ? 1 : 0.55;
  }
  private drawGlow() {
    this.selection.clear();
    this.helpGlow.clear();
    if (this.finished) return;
    const ring = (g: Graphics, node: Container, pad: number, width: number, color: number) => {
      const h = node.hitArea as Rectangle;
      g.roundRect(node.x + h.x - pad, node.y + h.y - pad, h.width + pad * 2, h.height + pad * 2, 20).stroke({
        width,
        color,
      });
    };
    for (const r of this.responses)
      if (this.draft.response === r.value) ring(this.selection, r.node, 3, 5, swatch.teal.line);
    for (const f of this.farewells)
      if (this.draft.farewell === f.value) ring(this.selection, f.node, 3, 5, swatch.teal.line);
    if (this.helped) ring(this.helpGlow, this.helped, 5, 6, swatch.yellow.line);
    if (this.pulsed && this.pulsed !== this.helped)
      ring(this.helpGlow, this.pulsed, 5, 6, swatch.yellow.line);
  }
  resize(v: View) {
    const L = visitLayout(v);
    const place = (node: Container, p: { x: number; y: number; w: number; h: number }) => {
      node.position.set(p.x, p.y);
      node.hitArea = new Rectangle(-p.w / 2, -p.h / 2, p.w, p.h);
    };
    this.background.clear().rect(0, 0, v.w, v.h).fill(swatch.green.light);
    this.title.position.set(L.title.x, L.title.y);
    this.stage.position.set(L.stage.x, L.stage.y);
    this.stage.scale.set(L.stageScale);
    this.caption.position.set(L.caption.x, L.caption.y);
    place(this.visitor, L.visitor);
    this.responses.forEach((r, i) => place(r.node, L.responses[i]));
    this.farewells.forEach((f, i) => place(f.node, L.farewells[i]));
    [this.showButton, this.undoButton, this.helpButton, this.finishButton].forEach((node, i) =>
      place(node, L.buttons[i]),
    );
    this.draw();
  }
  autotouch(): TouchIntent | null {
    if (!this.alive || this.playing || this.finished) return null;
    return {
      tap: { on: this.targetFor(nextVisitAction(this.heard, this.draft, this.watched)) },
      pause: 0.45,
    };
  }
  update(dt: number) {
    this.clock += dt;
    this.helpGlow.alpha = 0.75 + 0.25 * Math.sin(this.clock * 3);
  }
  destroy() {
    this.alive = false;
  }
}
