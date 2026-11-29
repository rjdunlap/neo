import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { finish } from '../../ui/buttons';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  Round,
  PARCELS,
  RULES,
  LESSONS4,
  acceptedLesson4,
  bestLesson4,
  requested,
  predict,
  solution,
  tray,
  shelfIds,
  CARDS5,
  TARGET5,
  tiedRules,
  telling5,
  type Glow5,
  type Dock,
  type Trace,
  type Action,
} from './logic';
import { layout, type Box } from './layout';
import { dockArt, parcelArt, ruleArt, featureArt } from './art';

function text(value: string, size = 23) {
  const t = new Text({
    text: value,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: ink,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}
function clear(c: Container) {
  for (const n of c.removeChildren()) n.destroy({ children: true });
}
class Button extends Container {
  readonly face = new Container();
  readonly pic = new Container();
  readonly caption: Text;
  readonly ring = new Graphics();
  constructor(label: string, fn: () => void, w = 140, h = 100) {
    super();
    this.addChild(finish({ w, h, corner: 18 }, swatch.blue, cream), this.face, this.ring);
    this.caption = text(label, 21);
    this.caption.y = h / 2 - 22;
    this.face.addChild(this.pic, this.caption);
    this.pic.y = -15;
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(this, () => {
      this.face.y = 4;
      fn();
    });
    this.ring.eventMode = 'none';
    this.face.eventMode = 'none';
  }
  outline(on: boolean) {
    this.ring.clear();
    if (on) {
      const r = this.hitArea as Rectangle;
      this.ring
        .roundRect(r.x + 3, r.y + 3, r.width - 6, r.height - 6, 16)
        .stroke({ color: swatch.orange.line, width: 6 });
    }
  }
}
type Panel = 'main' | 'shelf' | 'tray' | 'tools';
interface Run {
  kind: 'test' | 'check' | 'intro';
  traces: Trace[];
  index: number;
  time: number;
  speaking: boolean;
}
export class ExampleExpress implements Game {
  readonly round: Round;
  readonly root = new Container();
  readonly background = new Graphics();
  readonly pictures = new Container();
  readonly slots: Button[] = [];
  readonly shelf: Button[] = [];
  readonly docks: Button[] = [];
  readonly lessonButtons: Button[] = [];
  /** Level 5: the two tied sorter cards; a tap reads out how many examples each fits. */
  readonly cardButtons: Button[] = [];
  readonly all: Button[] = [];
  readonly testButton: Button;
  readonly checkButton: Button;
  readonly examplesButton: Button;
  readonly toolsButton: Button;
  readonly helpButton: Button;
  readonly undoButton: Button;
  readonly resetButton: Button;
  readonly removeButton: Button;
  readonly backButton: Button;
  readonly sendButton: Button;
  readonly prevButton: Button;
  readonly nextButton: Button;
  readonly replayButton: Button;
  readonly finger = new Graphics();
  readonly mover = new Container();
  readonly hintLabel = 'Show me';
  readonly askForHint = () => this.help();
  panel: Panel = 'main';
  selectedSlot: number | null = null;
  selectedParcel: number | null = null;
  testIndex = 0;
  run: Run | null = null;
  helpRun: { action: Action; time: number; speaking: boolean; kind5?: 'test' | 'place' } | null = null;
  /** Level 5: what the Parcels panel is open for. */
  parcels5: 'test' | 'add' = 'test';
  opening = false;
  destroyed = false;
  finished = false;
  reaction: Trace | null = null;
  traceResult4: {
    kind: 'test' | 'check';
    score: number;
    rule: number | null;
    ok: boolean;
    first: Trace | null;
    traces: Trace[];
  } | null = null;
  private boxes;
  private demoReplayed = false;
  /** The parcels on the Examples panel, one button each. */
  private readonly cards: readonly number[];
  get busy() {
    return this.opening || !!this.run || !!this.helpRun;
  }
  get misses() {
    return this.round.misses;
  }
  get hints() {
    return this.round.hints;
  }
  private readonly cancel = () => this.stop();
  constructor(private ctx: GameContext) {
    this.round = new Round(ctx.level);
    this.cards = shelfIds(this.round.level);
    this.boxes = layout(ctx.view);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.background, this.pictures);
    const button = (caption: string, fn: () => void, w = 140, h = 100) => {
      const b = new Button(caption, fn, w, h);
      this.all.push(b);
      this.root.addChild(b);
      return b;
    };
    for (let i = 0; i < 4; i++) this.slots.push(button('', () => this.slot(i), 136, 128));
    for (const id of this.cards) this.shelf.push(button('', () => this.pick(id), 136, 128));
    for (const dock of ['tree', 'house'] as const)
      this.docks.push(button(dock === 'tree' ? 'Tree dock' : 'House dock', () => this.label(dock), 144, 112));
    if (this.round.level === 5)
      CARDS5.forEach((r, i) =>
        this.cardButtons.push(button(this.cardName(r), () => this.readCard(i), 250, 120)),
      );
    if (this.round.level === 4) {
      for (let i = 0; i < LESSONS4.length; i++)
        this.lessonButtons.push(button(`Lesson ${i + 1}`, () => this.chooseLesson(i), 176, 112));
    }
    this.testButton = button('Test', () => {
      if (!this.busy) {
        if (this.round.level === 5) {
          this.openParcels5('test');
          return;
        }
        if (this.round.level === 4) {
          if (this.round.selectedLesson === null) void ctx.say('ee.chooseLessonTest');
          else this.play('test');
          return;
        }
        if (!this.round.surpriseSeen) this.play('intro');
        else {
          this.panel = 'tray';
          this.reaction = null;
          void ctx.say(this.round.level < 3 ? 'ee.test' : 'ee.test3');
          this.draw();
        }
      }
    });
    this.checkButton = button('Check', () => {
      if (this.round.qualified) this.delivered();
      else this.play('check');
    });
    this.examplesButton = button('Examples', () => {
      if (this.busy || !this.round.surpriseSeen) return;
      if (this.round.level < 3) this.selectedSlot = null;
      // Level 3 keeps a tapped slot as the card's destination; a full lesson needs one chosen to swap.
      else if (this.selectedSlot === null && this.round.board.every((e) => e)) {
        void ctx.say('ee.full');
        return;
      }
      this.panel = 'shelf';
      this.draw();
      void ctx.say(this.round.level < 3 ? 'ee.shelf' : 'ee.shelf3');
    });
    this.toolsButton = button('Change', () => {
      if (!this.busy) {
        this.panel = 'tools';
        this.draw();
        void ctx.say('ee.tools');
      }
    });
    this.helpButton = button('Show me', () => this.help());
    this.undoButton = button('Undo', () => {
      if (!this.busy && this.round.undo()) this.edited('ee.undo');
    });
    this.resetButton = button('Reset', () => {
      if (!this.busy && this.round.reset()) this.edited('ee.reset');
    });
    this.removeButton = button('Remove', () => {
      const slot = this.round.level === 5 ? 2 : this.selectedSlot;
      if (!this.busy && slot !== null && this.round.level !== 1 && this.round.edit({ slot, example: null }))
        this.edited('ee.remove');
    });
    this.backButton = button('Back', () => {
      if (!this.busy) {
        this.panel = 'main';
        this.selectedParcel = null;
        this.draw();
        void ctx.say('ee.back');
      }
    });
    this.sendButton = button('Send', () => {
      if (this.busy) this.stop();
      else this.play(this.round.surpriseSeen ? 'test' : 'intro');
    });
    this.prevButton = button('Previous', () => this.browse(-1), 100, 100);
    this.nextButton = button('Next', () => this.browse(1), 100, 100);
    this.replayButton = button('Hear rule', () => this.speakRule(), 100, 100);
    this.root.addChild(this.mover, this.finger);
    this.mover.eventMode = this.finger.eventMode = 'none';
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
    this.resize(ctx.view);
  }
  start() {
    this.opening = true;
    this.draw();
    // Level 5's instruction names the feature the request needs (a slot, so device speech says it).
    void this.ctx.instruct(`ee.instruction${this.round.level}`, { feature: RULES[TARGET5][0] }).then(() => {
      if (this.destroyed) return;
      this.opening = false;
      if (!this.round.surpriseSeen) this.play('intro');
      else this.draw();
    });
  }
  private speakRule() {
    const r = this.round.rule;
    void this.ctx.say(r === null ? 'ee.needs' : (`ee.rule${r}` as LineId));
  }
  private chooseLesson(index: number) {
    if (this.busy || this.round.level !== 4) return;
    this.traceResult4 = null;
    this.reaction = null;
    this.round.selectLesson(index);
    this.draw();
    this.speakRule();
  }
  /** A card on the Examples panel. Level 2's cards carry their dock and wait for a slot; a level 3
   * parcel takes the tapped slot (or the first open one) and waits there for its dock. */
  private pick(id: number) {
    if (this.busy) return;
    if (this.round.level === 5) {
      this.panel = 'main';
      if (this.parcels5 === 'test') {
        this.play('test', id);
        return;
      }
      if (!this.round.edit({ slot: 2, example: { id, dock: null } })) {
        this.draw();
        return;
      }
      this.reaction = null;
      this.draw();
      void this.ctx.say('ee.chooseDock');
      return;
    }
    if (this.round.level < 3) {
      this.selectedParcel = id;
      this.panel = 'main';
      void this.ctx.say('ee.placeExample');
      this.draw();
      return;
    }
    const open = this.round.board.findIndex((e) => e === null),
      slot = this.selectedSlot ?? open;
    if (slot < 0 || !this.round.edit({ slot, example: { id, dock: null } })) return;
    this.selectedSlot = slot;
    this.reaction = null;
    this.panel = 'main';
    this.draw();
    void this.ctx.say('ee.chooseDock');
  }
  /** Where a dock button sits on the lesson panel; the Test panel always uses `docks`. */
  private dockBox(dock: Dock) {
    const i = dock === 'tree' ? 0 : 1;
    return this.round.level === 3 ? this.boxes.lesson[i + 1] : this.boxes.docks[i];
  }
  private slot(i: number) {
    if (this.busy || !this.round.surpriseSeen) return;
    if (this.round.level === 5) {
      if (i < 2) void this.ctx.say('ee.locked');
      else if (!this.round.stepTwo) void this.ctx.say('ee.slotClosed5', this.cardNames());
      else this.openParcels5('add');
      return;
    }
    if (this.round.level < 3 && i < 2) {
      void this.ctx.say('ee.locked');
      return;
    }
    if (this.round.level === 2 && this.selectedParcel !== null) {
      const id = this.selectedParcel;
      if (this.round.edit({ slot: i, example: { id, dock: requested(id) } })) this.edited();
      return;
    }
    this.selectedSlot = i;
    this.selectedParcel = null;
    this.draw();
    const e = this.round.board[i];
    void this.ctx.say(
      this.round.level === 1
        ? 'ee.chooseDock'
        : this.round.level === 2
          ? 'ee.selected'
          : !e
            ? 'ee.openSlot'
            : e.dock === null
              ? 'ee.chooseDock'
              : 'ee.selected3',
    );
  }
  private label(dock: Dock) {
    if (this.busy) return;
    const slot =
        this.panel !== 'main' || this.round.level === 2
          ? null
          : this.round.level === 5
            ? 2
            : this.selectedSlot,
      e = slot === null ? null : this.round.board[slot];
    // With no example chosen (or its dock unchanged) a dock only says its name.
    if (slot !== null && e && this.round.edit({ slot, example: { id: e.id, dock } })) this.edited();
    else void this.ctx.say(dock === 'tree' ? 'ee.tree' : 'ee.house');
  }
  private edited(line?: LineId) {
    this.selectedSlot = null;
    this.selectedParcel = null;
    this.reaction = null;
    this.panel = 'main';
    this.draw();
    if (line) void this.ctx.say(line);
    else this.speakRule();
  }
  private browse(delta: number) {
    if (this.busy) return;
    this.testIndex = (this.testIndex + delta + this.testTray.length) % this.testTray.length;
    this.reaction = null;
    this.draw();
    void this.ctx.say('ee.parcel', {
      color: PARCELS[this.testTray[this.testIndex]].color,
      shape: PARCELS[this.testTray[this.testIndex]].shape,
      stamp: PARCELS[this.testTray[this.testIndex]].stamp,
    });
  }
  get testTray() {
    return tray(this.round.level);
  }
  private play(kind: Run['kind'], id = kind === 'intro' ? 4 : this.testTray[this.testIndex]) {
    if (this.busy) return;
    let traces = this.round.begin(kind, id);
    if (!traces) return;
    // A Check with no lesson, or an example still waiting for its dock, has no routes: say so once.
    if (kind === 'check' && traces[0].actual === null) traces = traces.slice(0, 1);
    voice.stop();
    this.reaction = null;
    this.traceResult4 = null;
    if (this.round.level < 4) this.panel = 'tray';
    else if (this.round.level === 5) this.panel = 'main';
    this.run = { kind, traces, index: 0, time: 0, speaking: false };
    this.draw();
  }
  stop() {
    if (this.run || this.helpRun) voice.stop();
    this.run = null;
    this.helpRun = null;
    this.round.stop();
    if (this.round.level === 4) this.reaction = null;
    this.mover.visible = false;
    this.finger.visible = false;
    if (!this.destroyed) this.draw();
  }
  private help() {
    if (this.busy || this.finished) return;
    if (this.round.level === 5) {
      this.help5();
      return;
    }
    if (this.round.level === 4) {
      if (acceptedLesson4(this.round.selectedLesson)) {
        this.helpRun = { action: { slot: -1, example: null }, time: 0, speaking: true };
        const help = this.helpRun;
        this.draw();
        void this.ctx.say('ee.checkNow').then(() => {
          if (!this.destroyed && this.helpRun === help) help.speaking = false;
        });
        return;
      }
      const target = bestLesson4();
      this.helpRun = { action: { slot: target, example: null }, time: 0, speaking: true };
      const help = this.helpRun;
      this.draw();
      void this.ctx.say('ee.helpLesson4').then(() => {
        if (!this.destroyed && this.helpRun === help) help.speaking = false;
      });
      return;
    }
    if (!this.round.surpriseSeen) {
      this.play('intro');
      return;
    }
    const a = solution(this.round.level, this.round.board)[0];
    if (!a) {
      void this.ctx.say('ee.checkNow');
      return;
    }
    // One useful change: a card from the shelf, a new dock for an example, or (level 3) one taken out.
    const insert = this.inserts(a),
      p = PARCELS[(a.example ?? this.round.board[a.slot]!).id],
      parcel = { color: p.color, shape: p.shape, stamp: p.stamp };
    this.helpRun = { action: a, time: 0, speaking: true };
    this.panel = insert ? 'shelf' : 'main';
    this.selectedSlot = insert ? null : a.slot;
    this.selectedParcel = null;
    this.draw();
    const help = this.helpRun;
    void (
      a.example
        ? this.ctx.say(insert ? 'ee.helpInsert' : 'ee.helpLabel', { ...parcel, dock: a.example.dock! })
        : this.ctx.say('ee.helpRemove', parcel)
    ).then(() => {
      if (!this.destroyed && this.helpRun === help) help.speaking = false;
    });
  }
  /** A solver step that brings a new card into an open slot (never at level 1). */
  private inserts(a: Action) {
    return a.example !== null && this.round.board[a.slot] === null;
  }
  private delivered() {
    if (this.busy) return;
    const result = this.round.finish();
    if (result) {
      this.finished = true;
      this.ctx.finish(result);
    }
  }
  private missingSpeech() {
    const e = this.round.board.find((e) => e?.dock === null);
    return e
      ? this.ctx.say('ee.missing', {
          color: PARCELS[e.id].color,
          shape: PARCELS[e.id].shape,
          stamp: PARCELS[e.id].stamp,
        })
      : this.ctx.say('ee.needs');
  }
  private routeSpeech(t: Trace, failed = false) {
    if (t.actual === null) {
      return this.missingSpeech();
    }
    const p = PARCELS[t.id];
    return this.ctx.say(failed ? 'ee.failed' : 'ee.route', {
      color: p.color,
      shape: p.shape,
      stamp: p.stamp,
      actual: t.actual,
      required: t.required,
    });
  }
  private put(b: Button, box: Box) {
    b.position.set(box.x, box.y);
  }
  private icon(b: Button, kind: string) {
    clear(b.pic);
    const g = new Graphics();
    const stroke = { color: ink, width: 4 };
    if (kind === 'test' || kind === 'send') g.poly([-20, -19, 22, 0, -20, 19]).fill(ink);
    else if (kind === 'stop') g.rect(-18, -18, 36, 36).fill(ink);
    else if (kind === 'check')
      g.rect(-27, -25, 54, 48).stroke(stroke).moveTo(-14, 0).lineTo(-3, 12).lineTo(20, -13).stroke(stroke);
    else if (kind === 'finish')
      g.moveTo(-26, 0).lineTo(-5, 20).lineTo(28, -20).stroke({ color: swatch.green.line, width: 7 });
    else if (kind === 'back' || kind === 'prev')
      g.moveTo(22, 0).lineTo(-22, 0).lineTo(-5, -18).moveTo(-22, 0).lineTo(-5, 18).stroke(stroke);
    else if (kind === 'next')
      g.moveTo(-22, 0).lineTo(22, 0).lineTo(5, -18).moveTo(22, 0).lineTo(5, 18).stroke(stroke);
    else if (kind === 'undo' || kind === 'reset')
      g.arc(0, 0, 25, 0.4, 5.1).lineTo(0, -24).moveTo(10, -23).lineTo(12, -7).stroke(stroke);
    else if (kind === 'remove')
      g.rect(-24, -6, 48, 24)
        .stroke(stroke)
        .moveTo(0, 5)
        .lineTo(0, -26)
        .lineTo(-10, -16)
        .moveTo(0, -26)
        .lineTo(10, -16)
        .stroke(stroke);
    else if (kind === 'help')
      g.circle(0, -14, 8)
        .fill(ink)
        .moveTo(0, -5)
        .lineTo(0, 20)
        .moveTo(-14, 5)
        .lineTo(0, 14)
        .lineTo(16, -2)
        .stroke(stroke);
    else if (kind === 'sound')
      g.poly([-25, -9, -12, -9, 0, -22, 0, 22, -12, 9, -25, 9])
        .fill(ink)
        .moveTo(10, -16)
        .quadraticCurveTo(30, 0, 10, 16)
        .stroke(stroke);
    else for (const x of [-23, 0, 23]) g.roundRect(x - 7, -17, 14, 34, 4).stroke(stroke);
    b.pic.addChild(g);
  }
  private draw() {
    if (this.destroyed) return;
    const l = this.boxes;
    this.all.forEach((b) => {
      b.visible = false;
      b.eventMode = 'none';
      b.outline(false);
    });
    clear(this.pictures);
    const show = (b: Button, box: Box, enabled = true) => {
      this.put(b, box);
      b.visible = true;
      b.eventMode = enabled ? 'static' : 'none';
      b.alpha = enabled ? 1 : 0.5;
    };
    if (this.round.level === 4) {
      this.draw4(l, show);
      return;
    }
    if (this.round.level === 5) {
      this.draw5(l, show);
      return;
    }
    const req = text('Request: circles to the tree • squares to the house', 25);
    req.position.set(l.request.x, l.request.y - 47);
    this.pictures.addChild(req);
    for (const [i, shape] of ['circle', 'square'].entries()) {
      const x = l.request.x + (i ? 140 : -140),
        s = featureArt('shape', shape, 18),
        d = dockArt(i ? 'house' : 'tree', 20);
      s.position.set(x - 45, l.request.y);
      d.position.set(x + 45, l.request.y);
      this.pictures.addChild(
        s,
        d,
        new Graphics()
          .moveTo(x - 15, l.request.y)
          .lineTo(x + 15, l.request.y)
          .stroke({ color: ink, width: 3 }),
      );
    }
    const r = this.round.rule,
      cap = text(r === null ? 'Needs examples' : `Sorter used ${RULES[r][0]}`, 22);
    cap.position.set(l.rule.x, l.rule.y - 45);
    this.pictures.addChild(cap);
    if (r !== null) {
      const art = ruleArt(r);
      art.position.set(l.rule.x, l.rule.y);
      this.pictures.addChild(art);
    }
    show(this.replayButton, l.replay, !this.busy);
    this.icon(this.replayButton, 'sound');
    if (this.panel === 'main') {
      this.slots.forEach((b, i) => {
        show(b, l.slots[i], !this.busy);
        clear(b.pic);
        const e = this.round.board[i];
        b.caption.text =
          this.round.level < 3 && i < 2
            ? 'Fixed'
            : e?.dock === null
              ? 'Choose dock'
              : e
                ? 'Example'
                : 'Open slot';
        if (e) {
          const p = parcelArt(e.id, 27);
          p.x = -23;
          b.pic.addChild(p);
          if (e.dock) {
            const d = dockArt(e.dock, 19);
            d.position.set(35, 8);
            b.pic.addChild(d);
          } else {
            const q = text('?', 29);
            q.x = 37;
            b.pic.addChild(q);
          }
          if (e.dock !== null && r !== null && predict(r, e.id) !== e.dock) {
            const warn = text('↔', 25);
            warn.position.set(0, -42);
            b.pic.addChild(warn);
          }
        }
        b.outline(this.selectedSlot === i || this.round.glow?.slot === i);
      });
      const glow = this.round.glow,
        chosen = this.selectedSlot === null ? null : this.round.board[this.selectedSlot];
      if (this.round.level !== 2)
        (['tree', 'house'] as const).forEach((dock, i) => {
          const b = this.docks[i];
          show(b, this.dockBox(dock), !this.busy);
          // Level 3's docks wait, dimmed, until an example is chosen; a tap then still names the dock.
          if (this.round.level === 3 && !chosen) b.alpha = 0.5;
          clear(b.pic);
          b.pic.addChild(dockArt(dock));
          b.outline(!!glow && !!chosen && glow.slot === this.selectedSlot && glow.example?.dock === dock);
        });
      if (this.round.level !== 1) {
        show(
          this.examplesButton,
          this.round.level === 2 ? l.docks[0] : l.lesson[0],
          !this.busy && this.round.surpriseSeen,
        );
        this.icon(this.examplesButton, 'examples');
        this.examplesButton.outline(!!glow && this.inserts(glow));
        if (this.round.level === 2 && this.selectedParcel !== null) {
          const p = parcelArt(this.selectedParcel, 34);
          p.position.set(l.docks[1].x, l.docks[1].y);
          this.pictures.addChild(p);
          const caption = text('Tap an open slot', 21);
          caption.position.set(l.docks[1].x, l.docks[1].y + 60);
          this.pictures.addChild(caption);
        }
      }
      [this.testButton, this.checkButton, this.toolsButton, this.helpButton].forEach((b, i) =>
        show(b, l.controls[i], !this.busy && (i !== 1 || this.round.surpriseSeen)),
      );
      this.checkButton.caption.text = this.round.qualified ? 'All delivered' : 'Check';
      this.icon(this.testButton, 'test');
      this.icon(this.checkButton, this.round.qualified ? 'finish' : 'check');
      this.icon(this.toolsButton, 'tools');
      this.icon(this.helpButton, 'help');
      // A glowing example to take out is reached through Change.
      this.toolsButton.outline(!!glow && glow.example === null && glow.slot === this.selectedSlot);
    } else if (this.panel === 'shelf') {
      const lesson = this.round.level === 3;
      this.shelf.forEach((b, i) => {
        const id = this.cards[i],
          used = this.round.board.some((e) => e?.id === id);
        show(b, (lesson ? l.shelf8 : l.shelf)[i], !this.busy && !used);
        clear(b.pic);
        if (lesson) b.pic.addChild(parcelArt(id, 30));
        else {
          const p = parcelArt(id, 28);
          p.x = -22;
          const d = dockArt(requested(id), 20);
          d.position.set(35, 8);
          b.pic.addChild(p, d);
        }
        b.caption.text = used ? 'In lesson' : lesson ? 'Choose' : 'Add example';
        b.outline(!used && this.round.glow?.example?.id === id);
      });
      const caption = text(lesson ? 'Choose a parcel, then its dock' : 'Choose an example, then a slot', 25);
      caption.position.set(l.request.x, lesson ? l.shelfCaption.y : l.docks[0].y);
      this.pictures.addChild(caption);
      show(this.backButton, l.controls[2], !this.busy);
      this.icon(this.backButton, 'back');
    } else if (this.panel === 'tools') {
      [this.undoButton, this.resetButton, this.removeButton, this.backButton].forEach((b, i) =>
        show(b, l.tools[i], !this.busy),
      );
      const removable =
        !this.busy &&
        this.round.level !== 1 &&
        this.selectedSlot !== null &&
        !!this.round.board[this.selectedSlot];
      this.removeButton.eventMode = removable ? 'static' : 'none';
      this.removeButton.alpha = removable ? 1 : 0.4;
      this.removeButton.outline(
        removable && this.round.glow?.example === null && this.round.glow.slot === this.selectedSlot,
      );
      this.icon(this.undoButton, 'undo');
      this.icon(this.resetButton, 'reset');
      this.icon(this.removeButton, 'remove');
      this.icon(this.backButton, 'back');
    } else {
      const trace = this.run?.traces[this.run.index] ?? this.reaction;
      const id = trace?.id ?? this.testTray[this.testIndex];
      if (!this.run) {
        const p = parcelArt(id, 45);
        p.position.set(l.parcel.x, l.parcel.y);
        this.pictures.addChild(p);
      }
      this.docks.forEach((b, i) => {
        show(b, l.docks[i], !this.busy);
        clear(b.pic);
        b.pic.addChild(dockArt(i ? 'house' : 'tree', 30));
        b.outline(trace?.actual === (i ? 'house' : 'tree'));
      });
      if (trace) {
        const status = text(
          trace.actual === null
            ? 'An example needs a dock'
            : `Sorter → ${trace.actual} • Request → ${trace.required}`,
          23,
        );
        status.position.set(l.parcel.x, l.docks[0].y + 86);
        this.pictures.addChild(status);
        const required = dockArt(trace.required, 16);
        required.position.set(l.parcel.x, l.docks[0].y + 45);
        this.pictures.addChild(required);
      }
      this.testTray.forEach((_, i) =>
        this.pictures.addChild(
          new Graphics()
            .circle(l.parcel.x + (i - (this.testTray.length - 1) / 2) * 22, l.parcel.y + 88, 5)
            .fill(i === (this.run?.index ?? this.testIndex) ? ink : swatch.blue.fill),
        ),
      );
      show(this.prevButton, l.prev, !this.busy && this.round.surpriseSeen);
      show(this.nextButton, l.next, !this.busy && this.round.surpriseSeen);
      this.icon(this.prevButton, 'prev');
      this.icon(this.nextButton, 'next');
      show(this.sendButton, l.controls[1], !this.opening);
      show(this.backButton, l.controls[2], !this.busy);
      this.sendButton.caption.text = this.busy ? 'Stop' : 'Send';
      this.icon(this.sendButton, this.busy ? 'stop' : 'send');
      this.icon(this.backButton, 'back');
    }
    this.mover.visible = !!this.run;
    this.finger.visible = !!this.helpRun;
    if (this.helpRun) {
      this.checkButton.visible = false;
      show(this.sendButton, l.controls[1]);
      this.sendButton.caption.text = 'Stop';
      this.icon(this.sendButton, 'stop');
    }
  }
  private draw4(l: ReturnType<typeof layout>, show: (b: Button, box: Box, enabled?: boolean) => void) {
    const req = text('Request: blue or circle → tree • rest → house', 24);
    req.position.set(l.request.x, l.request.y - 47);
    this.pictures.addChild(req);
    const reqPairs: readonly {
      color: 'blue' | 'yellow';
      shape: 'circle' | 'square';
      dock: Dock;
      dx: number;
    }[] = [
      { color: 'blue', shape: 'square', dock: 'tree', dx: -185 },
      { color: 'yellow', shape: 'circle', dock: 'tree', dx: 0 },
      { color: 'yellow', shape: 'square', dock: 'house', dx: 185 },
    ];
    for (const item of reqPairs) {
      const x = l.request.x + item.dx,
        col = swatch[item.color],
        g = new Graphics();
      if (item.shape === 'circle')
        g.circle(x - 42, l.request.y, 16)
          .fill(col.fill)
          .stroke({ color: col.line, width: 3 });
      else
        g.roundRect(x - 58, l.request.y - 16, 32, 32, 4)
          .fill(col.fill)
          .stroke({ color: col.line, width: 3 });
      g.moveTo(x - 16, l.request.y)
        .lineTo(x + 12, l.request.y)
        .stroke({ color: ink, width: 3 });
      const d = dockArt(item.dock, 19);
      d.position.set(x + 42, l.request.y);
      this.pictures.addChild(g, d);
    }
    const r = this.round.rule,
      cap = text(r === null ? 'Choose a lesson below' : `Sorter used ${RULES[r][0]}`, 22);
    cap.position.set(l.rule.x, l.rule.y - 45);
    this.pictures.addChild(cap);
    if (r !== null) {
      const art = ruleArt(r);
      art.position.set(l.rule.x, l.rule.y);
      this.pictures.addChild(art);
    }
    show(this.replayButton, l.replay, !this.busy && r !== null);
    this.icon(this.replayButton, 'sound');

    // Stage area: live trace, finished trace summary, or the chosen lesson's three training cards.
    const activeTrace = this.run ? (this.run.traces[this.run.index] ?? null) : null;
    const shownResult = !this.run ? this.traceResult4 : null;
    const stageTrace = activeTrace ? this.reaction : shownResult ? shownResult.first : null;
    if (this.run || shownResult) {
      const traces = this.run ? this.run.traces : shownResult!.traces;
      if (!this.run && stageTrace) {
        const p = parcelArt(stageTrace.id, 38);
        p.position.set(l.parcel4.x, l.parcel4.y);
        this.pictures.addChild(p);
      }
      (['tree', 'house'] as const).forEach((dock, i) => {
        const box = l.docks4[i],
          frame = new Container();
        frame.position.set(box.x, box.y);
        frame.addChild(finish({ w: box.w, h: box.h, corner: 18 }, swatch.blue, cream));
        const d = dockArt(dock, 28);
        d.y = -13;
        const lbl = text(dock === 'tree' ? 'Tree dock' : 'House dock', 20);
        lbl.y = box.h / 2 - 22;
        frame.addChild(d, lbl);
        if (stageTrace?.actual === dock) {
          frame.addChild(
            new Graphics()
              .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 16)
              .stroke({ color: swatch.orange.line, width: 6 }),
          );
        } else if (!this.run && stageTrace?.required === dock && stageTrace.actual !== stageTrace.required) {
          frame.addChild(
            new Graphics()
              .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 16)
              .stroke({ color: swatch.green.line, width: 4 }),
          );
        }
        frame.eventMode = 'none';
        this.pictures.addChild(frame);
      });
      traces.forEach((tr, i) => {
        const current = this.run && i === this.run.index;
        const visited = this.run ? i < this.run.index || (i === this.run.index && !!this.reaction) : true;
        const fill = !visited
          ? swatch.blue.fill
          : tr.actual === tr.required
            ? swatch.green.line
            : swatch.orange.line;
        const dot = new Graphics()
          .circle(l.parcel4.x + (i - (traces.length - 1) / 2) * 24, l.docks4[0].y + 72, current ? 8 : 6)
          .fill(fill);
        if (current) dot.stroke({ color: ink, width: 2 });
        this.pictures.addChild(dot);
      });
      if (this.run && this.reaction) {
        const msg =
          this.reaction.actual === null
            ? 'Choose a lesson first'
            : `${this.run.index + 1}/8: Sorter → ${this.reaction.actual} • Request → ${this.reaction.required}`;
        const status = text(msg, 21);
        status.position.set(l.parcel4.x, l.docks4[0].y + 98);
        this.pictures.addChild(status);
      } else if (shownResult) {
        const missed =
          this.round.selectedLesson !== null
            ? LESSONS4[this.round.selectedLesson].missedKind
            : 'some parcels';
        const msg =
          shownResult.kind === 'test'
            ? `Test: ${shownResult.score} of 8 on this tray (misses ${missed})`
            : shownResult.ok
              ? `6 of 8 (best for 1 feature) • Misses ${missed}`
              : `${shownResult.score} of 8 • Sorter → ${stageTrace?.actual ?? 'none'} • Request → ${stageTrace?.required ?? 'tree'}`;
        const status = text(msg, 21);
        status.position.set(l.parcel4.x, l.docks4[0].y + 98);
        this.pictures.addChild(status);
      }
    } else if (this.round.selectedLesson !== null) {
      const examples = LESSONS4[this.round.selectedLesson].examples;
      examples.forEach((e, i) => {
        const box = l.cards4[i],
          card = new Container();
        card.position.set(box.x, box.y);
        card.addChild(finish({ w: box.w, h: box.h, corner: 16 }, swatch.blue, cream));
        const p = parcelArt(e.id, 26);
        p.position.set(-28, -10);
        const arrow = new Graphics().moveTo(-2, -10).lineTo(14, -10).stroke({ color: ink, width: 3 });
        const d = dockArt(e.dock, 19);
        d.position.set(36, -6);
        const lbl = text(e.dock === 'tree' ? 'Tree' : 'House', 19);
        lbl.y = box.h / 2 - 20;
        card.addChild(p, arrow, d, lbl);
        card.eventMode = 'none';
        this.pictures.addChild(card);
      });
    } else {
      const prompt = text('Choose one of the three lessons below', 23);
      prompt.position.set(l.parcel4.x, l.parcel4.y + 15);
      this.pictures.addChild(prompt);
    }

    const glow4 = this.round.glow4;
    this.lessonButtons.forEach((b, i) => {
      show(b, l.lessons4[i], !this.busy);
      clear(b.pic);
      LESSONS4[i].examples.forEach((e, j) => {
        const ox = (j - 1) * 52,
          p = parcelArt(e.id, 13),
          d = dockArt(e.dock, 8);
        p.position.set(ox - 8, -2);
        d.position.set(ox + 12, 5);
        b.pic.addChild(p, d);
      });
      const count = this.round.testedCounts[i];
      b.caption.style.fontSize = 19;
      b.caption.text = count !== null ? `Lesson ${i + 1} • ${count}/8` : `Lesson ${i + 1}`;
      b.outline(this.round.selectedLesson === i || glow4?.lesson === i);
    });

    if (this.run) {
      show(this.sendButton, l.controls[1], !this.opening);
      this.sendButton.caption.text = 'Stop';
      this.icon(this.sendButton, 'stop');
    } else {
      show(this.testButton, l.controls[0], !this.busy);
      if (this.round.selectedLesson === null) this.testButton.alpha = 0.65;
      show(this.checkButton, l.controls[1], !this.busy);
      show(this.helpButton, l.controls[3], !this.busy);
      this.checkButton.caption.text = this.round.qualified ? 'All delivered' : 'Check';
      this.checkButton.outline(!!glow4?.check || (!!this.helpRun && this.helpRun.action.slot === -1));
      this.icon(this.testButton, 'test');
      this.icon(this.checkButton, this.round.qualified ? 'finish' : 'check');
      this.icon(this.helpButton, 'help');
    }

    this.mover.visible = !!this.run;
    this.finger.visible = !!this.helpRun;
    if (this.helpRun && this.helpRun.action.slot >= 0) {
      this.checkButton.visible = false;
      show(this.sendButton, l.controls[1]);
      this.sendButton.caption.text = 'Stop';
      this.icon(this.sendButton, 'stop');
    }
  }
  update(dt: number) {
    if (this.destroyed) return;
    for (const b of this.all) b.face.y = Math.max(0, b.face.y - dt * 25);
    if (this.round.level === 5) {
      this.update5(dt);
      return;
    }
    if (this.helpRun) {
      const h = this.helpRun;
      h.time += dt;
      const a = h.action,
        e = a.example,
        l = this.boxes;
      if (this.round.level === 4) {
        const start = l.controls[3],
          end = a.slot < 0 ? l.controls[1] : l.lessons4[a.slot],
          t = Math.min(1, Math.max(0, (h.time - 0.3) / 0.9));
        this.finger
          .clear()
          .circle(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, 17)
          .fill({ color: cream, alpha: 0.9 })
          .stroke({ color: ink, width: 4 });
        const limit = a.slot < 0 ? 1.4 : 1.7;
        if (h.time >= limit && !h.speaking) {
          this.helpRun = null;
          if (a.slot >= 0) {
            this.round.help();
            this.traceResult4 = null;
            this.reaction = null;
          }
          this.draw();
        }
        return;
      }
      const insert = this.inserts(a),
        lesson = this.round.level === 3;
      if (insert && h.time >= 0.8 && this.panel === 'shelf') {
        this.panel = 'main';
        if (lesson) this.selectedSlot = a.slot;
        else this.selectedParcel = e!.id;
        this.draw();
      }
      // The finger shows the taps: slot to dock for a label, slot to Change for a removal, card to slot
      // for level 2's labelled cards, and for a level 3 parcel the card, then its slot to its dock.
      let start = l.slots[a.slot],
        end: Box = e ? this.dockBox(e.dock!) : l.controls[2];
      if (insert && !lesson) {
        start = l.shelf[this.cards.indexOf(e!.id)];
        end = l.slots[a.slot];
      } else if (insert && this.panel === 'shelf') start = end = l.shelf8[this.cards.indexOf(e!.id)];
      const t = Math.min(1, Math.max(0, (h.time - (insert && lesson ? 1 : 0.7)) / 1.1));
      this.finger
        .clear()
        .circle(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, 17)
        .fill({ color: cream, alpha: 0.9 })
        .stroke({ color: ink, width: 4 });
      if (h.time >= 2.5 && !h.speaking) {
        this.helpRun = null;
        this.round.help();
        this.edited();
      }
      return;
    }
    const run = this.run;
    if (!run) return;
    run.time += dt;
    const trace = run.traces[run.index],
      l = this.boxes,
      is4 = this.round.level === 4,
      fly = is4 ? (trace.actual === null ? 0.25 : 0.45) : 1.1,
      step = is4 ? (trace.actual === null ? 0.5 : 1.0) : 3,
      origin = is4 ? l.parcel4 : l.parcel,
      docks = is4 ? l.docks4 : l.docks;
    clear(this.mover);
    const p = parcelArt(trace.id, 40);
    this.mover.addChild(p);
    const end = trace.actual === null ? origin : docks[trace.actual === 'tree' ? 0 : 1],
      t = Math.min(1, run.time / fly);
    this.mover.position.set(origin.x + (end.x - origin.x) * t, origin.y + (end.y - origin.y) * t);
    if (run.time - dt < fly && run.time >= fly) {
      this.reaction = trace;
      this.draw();
      if (!is4 || trace.actual !== null) {
        run.speaking = true;
        void this.routeSpeech(trace).then(() => {
          if (!this.destroyed && this.run === run) run.speaking = false;
        });
      }
    }
    if (run.time < step || run.speaking) return;
    if (run.index < run.traces.length - 1) {
      run.index++;
      run.time = 0;
      this.draw();
      return;
    }
    const traces = run.traces;
    this.run = null;
    const result = this.round.complete();
    if (is4 && result) {
      if (result.kind === 'test') {
        this.traceResult4 = {
          kind: 'test',
          score: result.score ?? 0,
          rule: result.rule ?? null,
          ok: result.ok,
          first: result.first,
          traces,
        };
        this.draw();
        if (result.rule !== null && result.rule !== undefined)
          void this.ctx.say('ee.testResult4', {
            feature: RULES[result.rule][0],
            count: String(result.score ?? 0),
          });
      } else if (result.kind === 'check') {
        if (result.rule === null || result.rule === undefined) {
          this.reaction = null;
          this.traceResult4 = null;
          sfx.boing();
          this.draw();
          void this.ctx.say('ee.chooseLesson');
        } else if (!result.ok) {
          this.reaction = result.first;
          this.traceResult4 = {
            kind: 'check',
            score: result.score ?? 0,
            rule: result.rule,
            ok: false,
            first: result.first,
            traces,
          };
          sfx.boing();
          this.draw();
          const first = result.first!;
          const fp = PARCELS[first.id];
          void this.ctx.say('ee.checkLow4', {
            feature: RULES[result.rule][0],
            count: String(result.score ?? 0),
            color: fp.color,
            shape: fp.shape,
            stamp: fp.stamp,
            actual: first.actual!,
            required: first.required,
          });
        } else {
          this.reaction = result.first;
          this.traceResult4 = {
            kind: 'check',
            score: result.score ?? 0,
            rule: result.rule,
            ok: true,
            first: result.first,
            traces,
          };
          this.draw();
          const missedKind =
            this.round.selectedLesson !== null
              ? LESSONS4[this.round.selectedLesson].missedKind
              : 'some parcels';
          void this.ctx.say('ee.checkBest4', {
            feature: RULES[result.rule][0],
            count: String(result.score ?? 0),
            missedKind,
          });
        }
      }
      return;
    }
    this.draw();
    if (result?.kind === 'check') {
      if (result.ok) {
        // A passing lesson may hold a label the rule disagrees with: name it, never as a mistake.
        const r = this.round.rule,
          noisy = this.round.board.some((e) => e?.dock && r !== null && predict(r, e.id) !== e.dock);
        void this.ctx.say(noisy ? 'ee.successNoisy' : 'ee.success');
      } else {
        this.reaction = result.first;
        sfx.boing();
        this.draw();
        if (result.first) void this.routeSpeech(result.first, true);
        else {
          this.panel = 'main';
          const waiting = this.round.board.findIndex((e) => e?.dock === null);
          this.selectedSlot = waiting < 0 ? null : waiting;
          this.draw();
          void this.missingSpeech();
        }
      }
    }
    // The surprise ends on the round's ask, so it is the line the guide repeats and the caption keeps.
    else if (result?.kind === 'intro') void this.ctx.instruct('ee.surprise');
  }
  resize(view: View) {
    this.stop();
    this.boxes = layout(view);
    this.background.clear().rect(0, 0, view.w, view.h).fill(swatch.teal.light);
    this.draw();
  }
  /** Guided first play: its demonstration replays a test once, so the hand shows the next real step. The bot's own flags are put back. */
  showMove(): TouchIntent | null {
    const demoReplayed = this.demoReplayed;
    this.demoReplayed = true;
    const move = this.autotouch();
    this.demoReplayed = demoReplayed;
    return move;
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    if (!this.round.surpriseSeen) return { tap: { on: this.testButton } };
    if (this.round.qualified) {
      if (this.panel !== 'main') return { tap: { on: this.backButton } };
      return { tap: { on: this.checkButton } };
    }
    if (this.round.level === 5) return this.inspectorTouch();
    if (this.round.level === 4) {
      if (!this.demoReplayed) {
        if (this.round.testedCounts[0] === null) {
          if (this.round.selectedLesson !== 0) return { tap: { on: this.lessonButtons[0] } };
          return { tap: { on: this.testButton } };
        }
        this.demoReplayed = true;
      }
      if (!acceptedLesson4(this.round.selectedLesson))
        return { tap: { on: this.lessonButtons[bestLesson4()] } };
      return { tap: { on: this.checkButton } };
    }
    if (this.round.level === 3) return this.lessonTouch();
    const action =
      this.round.level === 2 && this.round.board.slice(2).every((e) => e === null)
        ? { slot: 2, example: { id: 4, dock: requested(4) } }
        : solution(this.round.level, this.round.board)[0];
    if (action) {
      if (this.round.level === 1) {
        if (this.panel !== 'main') return { tap: { on: this.backButton } };
        if (this.selectedSlot !== action.slot) return { tap: { on: this.slots[action.slot] } };
        return { tap: { on: this.docks[action.example!.dock === 'tree' ? 0 : 1] } };
      }
      if (this.selectedParcel === action.example!.id) return { tap: { on: this.slots[action.slot] } };
      if (this.panel === 'shelf') return { tap: { on: this.shelf[this.cards.indexOf(action.example!.id)] } };
      if (this.panel !== 'main') return { tap: { on: this.backButton } };
      return { tap: { on: this.examplesButton } };
    }
    if (this.round.level === 2 && !this.demoReplayed) {
      if (this.panel !== 'tray') return { tap: { on: this.testButton } };
      if (this.round.tests === 0) return { tap: { on: this.sendButton } };
      this.demoReplayed = true;
      return { tap: { on: this.backButton } };
    }
    if (this.panel !== 'main') return { tap: { on: this.backButton } };
    return { tap: { on: this.checkButton } };
  }
  /** Level 3's demonstration: build the solver's lesson with the real controls, test the yellow
   * circle with a star, then check. */
  private lessonTouch(): TouchIntent {
    const a = solution(3, this.round.board)[0],
      back = { tap: { on: this.backButton } };
    if (a?.example === null) {
      if (this.panel === 'tools' && this.selectedSlot === a.slot) return { tap: { on: this.removeButton } };
      if (this.panel !== 'main') return back;
      if (this.selectedSlot !== a.slot) return { tap: { on: this.slots[a.slot] } };
      return { tap: { on: this.toolsButton } };
    }
    if (a?.example && !this.inserts(a)) {
      if (this.panel !== 'main') return back;
      if (this.selectedSlot !== a.slot) return { tap: { on: this.slots[a.slot] } };
      return { tap: { on: this.docks[a.example.dock === 'tree' ? 0 : 1] } };
    }
    if (a?.example) {
      const target = this.selectedSlot ?? this.round.board.findIndex((e) => e === null);
      if (this.panel === 'shelf' && target === a.slot)
        return { tap: { on: this.shelf[this.cards.indexOf(a.example.id)] } };
      if (this.panel !== 'main') return back;
      if (target !== a.slot) return { tap: { on: this.slots[a.slot] } };
      return { tap: { on: this.examplesButton } };
    }
    if (!this.demoReplayed) {
      if (this.panel === 'main') return { tap: { on: this.testButton } };
      if (this.panel !== 'tray') return back;
      if (this.round.tests === 0)
        return {
          tap: { on: this.testIndex === this.testTray.indexOf(5) ? this.sendButton : this.nextButton },
        };
      this.demoReplayed = true;
      return back;
    }
    if (this.panel !== 'main') return back;
    return { tap: { on: this.checkButton } };
  }
  // ——— Level 5, Sorter Inspector ———
  private cardName(rule: number) {
    return `${RULES[rule][1][0].toUpperCase()}${RULES[rule][1].slice(1)} rule`;
  }
  private cardNames() {
    return { first: RULES[CARDS5[0]][1], second: RULES[CARDS5[1]][1] };
  }
  private readCard(i: number) {
    if (this.busy) return;
    const rule = CARDS5[i],
      labelled = this.round.board.filter((e) => e && e.dock !== null);
    void this.ctx
      .say('ee.fit5', {
        name: RULES[rule][1],
        count: String(labelled.filter((e) => predict(rule, e!.id) === e!.dock).length),
        total: String(labelled.length),
      })
      .then(() => {
        if (!this.destroyed && !this.busy && this.round.rule === rule && i === 0)
          void this.ctx.say('ee.tie5', { feature: RULES[CARDS5[0]][0] });
      });
  }
  private openParcels5(mode: 'test' | 'add') {
    if (this.busy) return;
    this.parcels5 = mode;
    this.panel = 'shelf';
    this.reaction = null;
    this.draw();
    void (mode === 'test' ? this.ctx.say('ee.parcels5Test', this.cardNames()) : this.ctx.say('ee.shelf3'));
  }
  private help5() {
    const next = this.round.next5;
    if (!next || next.kind === 'check') {
      this.panel = 'main';
      this.helpRun = { action: { slot: -1, example: null }, time: 0, speaking: true };
      const help = this.helpRun;
      this.draw();
      void this.ctx.say('ee.checkNow').then(() => {
        if (!this.destroyed && this.helpRun === help) help.speaking = false;
      });
      return;
    }
    const kind5 = this.round.stepTwo ? 'place' : 'test';
    this.panel = 'main';
    this.helpRun = { action: Round.HELP5, time: 0, speaking: true, kind5 };
    const help = this.helpRun;
    this.draw();
    const p = PARCELS[Round.HELP5.example!.id],
      parcel = { color: p.color, shape: p.shape, stamp: p.stamp };
    void (
      kind5 === 'test'
        ? this.ctx.say('ee.helpTest5', parcel)
        : this.ctx.say('ee.helpPlace5', { ...parcel, dock: Round.HELP5.example!.dock! })
    ).then(() => {
      if (!this.destroyed && this.helpRun === help) help.speaking = false;
    });
  }
  /** Which target the level 5 glow lights on the panel now showing. */
  private glowOn5(g: Glow5 | null): Button | null {
    if (!g) return null;
    const shelf = this.panel === 'shelf';
    if (g.kind === 'check') return shelf ? this.backButton : this.checkButton;
    if (g.kind === 'test')
      return shelf && this.parcels5 === 'test'
        ? this.shelf[this.cards.indexOf(g.id)]
        : shelf
          ? this.backButton
          : this.testButton;
    if (g.kind === 'card')
      return shelf && this.parcels5 === 'add'
        ? this.shelf[this.cards.indexOf(g.id)]
        : shelf
          ? this.backButton
          : this.slots[2];
    if (shelf) return this.backButton;
    return g.kind === 'slot' ? this.slots[2] : this.docks[g.dock === 'tree' ? 0 : 1];
  }
  private miniRule(rule: number) {
    const c = new Container(),
      [feature, first] = RULES[rule],
      other = RULES[rule ^ 1][1];
    for (const [i, value] of [first, other].entries()) {
      const x = i ? 58 : -58,
        f = featureArt(feature, value, 15),
        d = dockArt(i ? 'house' : 'tree', 15);
      f.x = x - 30;
      d.x = x + 28;
      c.addChild(
        f,
        d,
        new Graphics()
          .moveTo(x - 10, 0)
          .lineTo(x + 8, 0)
          .stroke({ color: ink, width: 3 }),
      );
    }
    c.eventMode = 'none';
    return c;
  }
  private draw5(l: ReturnType<typeof layout>, show: (b: Button, box: Box, enabled?: boolean) => void) {
    const req = text('Request: circles to the tree • squares to the house', 25);
    req.position.set(l.request.x, l.request.y - 47);
    this.pictures.addChild(req);
    for (const [i, shape] of ['circle', 'square'].entries()) {
      const x = l.request.x + (i ? 140 : -140),
        f = featureArt('shape', shape, 18),
        d = dockArt(i ? 'house' : 'tree', 20);
      f.position.set(x - 45, l.request.y);
      d.position.set(x + 45, l.request.y);
      this.pictures.addChild(
        f,
        d,
        new Graphics()
          .moveTo(x - 15, l.request.y)
          .lineTo(x + 15, l.request.y)
          .stroke({ color: ink, width: 3 }),
      );
    }
    const r = this.round.rule,
      glow = this.glowOn5(this.round.glow5),
      run = this.run,
      trace = run ? (run.traces[run.index] ?? null) : null,
      landed = !!run && this.reaction === trace;
    if (this.panel === 'shelf') {
      const caption = text(
        this.parcels5 === 'test' ? 'Test a parcel: both rules send it' : 'Choose the third example',
        25,
      );
      caption.position.set(l.request.x, l.cards5[0].y);
      this.pictures.addChild(caption);
      this.shelf.forEach((b, i) => {
        const id = this.cards[i],
          used = this.parcels5 === 'add' && this.round.board[2]?.id === id;
        show(b, l.shelf5[i], !this.busy && !used);
        clear(b.pic);
        const p = parcelArt(id, 28);
        b.pic.addChild(p);
        const tested = this.round.tested.find((t) => t.id === id);
        if (tested)
          tested.routes.forEach((dock, j) => {
            const d = dockArt(dock, 11);
            d.position.set(j ? 46 : -46, -30);
            b.pic.addChild(d);
          });
        b.caption.text = used
          ? 'In lesson'
          : tested
            ? 'Tested'
            : this.parcels5 === 'test'
              ? 'Test'
              : 'Choose';
        b.outline(b === glow);
      });
      show(this.backButton, l.controls[2], !this.busy);
      this.icon(this.backButton, 'back');
      this.backButton.outline(this.backButton === glow);
    } else if (this.panel === 'tools') {
      [this.undoButton, this.resetButton, this.removeButton, this.backButton].forEach((b, i) =>
        show(b, l.tools[i], !this.busy),
      );
      const removable = !this.busy && !!this.round.board[2];
      this.removeButton.eventMode = removable ? 'static' : 'none';
      this.removeButton.alpha = removable ? 1 : 0.4;
      this.icon(this.undoButton, 'undo');
      this.icon(this.resetButton, 'reset');
      this.icon(this.removeButton, 'remove');
      this.icon(this.backButton, 'back');
    } else {
      // The two tied cards, each with a tick or cross per labelled example; the depot's card is marked.
      const labelled = this.round.board.filter((e) => e && e.dock !== null);
      this.cardButtons.forEach((b, i) => {
        const rule = CARDS5[i];
        show(b, l.cards5[i], !this.busy);
        clear(b.pic);
        const art = this.miniRule(rule);
        art.y = -12;
        b.pic.addChild(art);
        labelled.forEach((e, j) => {
          const ok = predict(rule, e!.id) === e!.dock,
            x = (j - (labelled.length - 1) / 2) * 34,
            g = new Graphics();
          if (ok)
            g.moveTo(x - 9, 24)
              .lineTo(x - 2, 31)
              .lineTo(x + 10, 17)
              .stroke({ color: swatch.green.line, width: 5 });
          else
            g.moveTo(x - 8, 17)
              .lineTo(x + 8, 33)
              .moveTo(x + 8, 17)
              .lineTo(x - 8, 33)
              .stroke({ color: swatch.orange.line, width: 5 });
          b.pic.addChild(g);
        });
        b.caption.text = r === rule ? `${this.cardName(rule)} • depot uses` : this.cardName(rule);
        b.outline(r === rule);
      });
      const status = text(
        run && landed && trace
          ? trace.routes
            ? `Blue → ${trace.routes[0]} • Circle → ${trace.routes[1]} • Request → ${trace.required}`
            : trace.actual === null
              ? 'An example needs a dock'
              : `${run.index + 1}/8 ${trace.fresh ? 'fresh' : 'practice'}: Sorter → ${trace.actual} • Request → ${trace.required}`
          : this.reaction
            ? `Sorter → ${this.reaction.actual} • Request → ${this.reaction.required}`
            : CARDS5.every((c) => tiedRules(this.round.board).includes(c))
              ? 'Two rules tie: the depot uses the first in its list, color'
              : `The ${RULES[r ?? 0][1]} rule fits more examples: the depot uses it`,
        21,
      );
      status.position.set(l.request.x, l.cards5[0].y + 80);
      this.pictures.addChild(status);
      this.slots.forEach((b, i) => {
        if (i > 2) return;
        const e = this.round.board[i];
        show(b, l.slots5[i], !this.busy);
        clear(b.pic);
        if (i === 2 && !this.round.stepTwo) b.alpha = 0.5;
        b.caption.text =
          i < 2
            ? 'Fixed'
            : !e
              ? this.round.stepTwo
                ? 'Add example'
                : 'Opens later'
              : e.dock === null
                ? 'Choose dock'
                : 'Example';
        if (e) {
          const p = parcelArt(e.id, 27);
          p.x = -23;
          b.pic.addChild(p);
          if (e.dock) {
            const d = dockArt(e.dock, 19);
            d.position.set(35, 8);
            b.pic.addChild(d);
          } else {
            const q = text('?', 29);
            q.x = 37;
            b.pic.addChild(q);
          }
        }
        b.outline(b === glow);
      });
      (['tree', 'house'] as const).forEach((dock, i) => {
        const b = this.docks[i];
        show(b, l.docks5[i], !this.busy);
        clear(b.pic);
        b.pic.addChild(dockArt(dock));
        if (!run && this.round.board[2] === null) b.alpha = 0.5;
        const routed =
          landed && trace && (trace.routes ? trace.routes.includes(dock) : trace.actual === dock);
        b.outline(b === glow || !!routed || (!run && this.reaction?.required === dock));
      });
      if (!run && this.reaction) {
        const p = parcelArt(this.reaction.id, 34);
        p.position.set(l.parcel5.x, l.parcel5.y);
        this.pictures.addChild(p);
      }
      if (run && run.kind === 'check')
        run.traces.forEach((t, i) => {
          const done = i < run.index || (i === run.index && landed),
            x = l.parcel5.x + (i - 3.5) * 24,
            y = l.docks5[0].y + 72;
          const dot = new Graphics()
            .circle(x, y, i === run.index ? 8 : 6)
            .fill(
              !done ? swatch.blue.fill : t.actual === t.required ? swatch.green.line : swatch.orange.line,
            );
          // A fresh parcel's mark is hollow-ringed so practice and fresh read apart.
          if (t.fresh) dot.circle(x, y, 11).stroke({ color: ink, width: 2 });
          this.pictures.addChild(dot);
        });
      else if (!run)
        this.round.tested.forEach((t, i) => {
          const x = l.parcel5.x + (i - (this.round.tested.length - 1) / 2) * 76,
            y = l.docks5[0].y + 72,
            p = parcelArt(t.id, 13);
          p.position.set(x - 20, y);
          this.pictures.addChild(p);
          t.routes.forEach((dock, j) => {
            const d = dockArt(dock, 10);
            d.position.set(x + 6 + j * 20, y);
            this.pictures.addChild(d);
          });
        });
      if (run) {
        show(this.sendButton, l.controls[1], !this.opening);
        this.sendButton.caption.text = 'Stop';
        this.icon(this.sendButton, 'stop');
      } else {
        [this.testButton, this.checkButton, this.toolsButton, this.helpButton].forEach((b, i) =>
          show(b, l.controls[i], !this.busy),
        );
        this.checkButton.caption.text = this.round.qualified ? 'All delivered' : 'Check';
        this.icon(this.testButton, 'test');
        this.icon(this.checkButton, this.round.qualified ? 'finish' : 'check');
        this.icon(this.toolsButton, 'tools');
        this.icon(this.helpButton, 'help');
        for (const b of [this.testButton, this.checkButton]) b.outline(b === glow);
      }
    }
    this.mover.visible = !!run;
    this.finger.visible = !!this.helpRun;
    if (this.helpRun) {
      this.checkButton.visible = false;
      show(this.sendButton, l.controls[1]);
      this.sendButton.caption.text = 'Stop';
      this.icon(this.sendButton, 'stop');
    }
  }
  private update5(dt: number) {
    const l = this.boxes;
    if (this.helpRun) {
      const h = this.helpRun;
      h.time += dt;
      const from = l.controls[3],
        mid = h.kind5 === 'test' ? l.controls[0] : h.kind5 === 'place' ? l.slots5[2] : l.controls[1],
        to = h.kind5 === 'place' ? l.docks5[1] : mid,
        t1 = Math.min(1, Math.max(0, (h.time - 0.3) / 0.8)),
        t2 = Math.min(1, Math.max(0, (h.time - 1.3) / 0.8)),
        x = t2 > 0 ? mid.x + (to.x - mid.x) * t2 : from.x + (mid.x - from.x) * t1,
        y = t2 > 0 ? mid.y + (to.y - mid.y) * t2 : from.y + (mid.y - from.y) * t1;
      this.finger
        .clear()
        .circle(x, y, 17)
        .fill({ color: cream, alpha: 0.9 })
        .stroke({ color: ink, width: 4 });
      if (h.time < 2.3 || h.speaking) return;
      this.helpRun = null;
      this.finger.visible = false;
      if (h.kind5 === 'test') {
        this.round.helped();
        this.play('test', h.action.example!.id);
      } else if (h.kind5 === 'place') {
        if (this.round.help()) this.edited();
        else this.draw();
      } else this.draw();
      return;
    }
    const run = this.run;
    if (!run) return;
    run.time += dt;
    const trace = run.traces[run.index],
      test = !!trace.routes,
      fly = trace.actual === null && !test ? 0.25 : test ? 1.0 : 0.55,
      step = test ? 2 : trace.actual === null ? 0.5 : 0.9,
      origin = l.parcel5,
      t = Math.min(1, run.time / fly);
    clear(this.mover);
    // A Test sends one copy down each card's chute; a Check sends the parcel through the depot's rule.
    const ends = test
      ? trace.routes!.map((d, i) => ({ box: l.docks5[d === 'tree' ? 0 : 1], dx: i ? 26 : -26 }))
      : [{ box: trace.actual === null ? origin : l.docks5[trace.actual === 'tree' ? 0 : 1], dx: 0 }];
    for (const end of ends) {
      const p = parcelArt(trace.id, test ? 26 : 36);
      p.position.set(
        origin.x + (end.box.x + end.dx - origin.x) * t,
        origin.y - 40 * Math.sin(Math.PI * t) + (end.box.y - 20 - origin.y) * t,
      );
      this.mover.addChild(p);
    }
    this.mover.position.set(0, 0);
    if (run.time - dt < fly && run.time >= fly) {
      this.reaction = trace;
      this.round.shown(trace.id);
      this.draw();
      if (test) {
        run.speaking = true;
        const [blue, circle] = trace.routes!;
        void (
          blue === circle
            ? this.ctx.say('ee.same5', { dock: blue })
            : this.ctx.say('ee.differ5', { blue, circle })
        ).then(() => {
          if (!this.destroyed && this.run === run) run.speaking = false;
        });
      }
    }
    if (run.time < step || run.speaking) return;
    if (run.index < run.traces.length - 1) {
      run.index++;
      run.time = 0;
      this.draw();
      return;
    }
    this.run = null;
    this.mover.visible = false;
    const result = this.round.complete();
    if (!result) return this.draw();
    if (result.kind === 'test') {
      this.reaction = null;
      this.draw();
      if (result.opened) void this.ctx.say('ee.opened5', { feature: RULES[TARGET5][0] });
      return;
    }
    if (result.ok) {
      this.reaction = null;
      this.draw();
      void (result.fresh
        ? this.ctx.say('ee.passFresh5', { count: String(result.fresh) })
        : this.ctx.say('ee.passUsed5', { count: String(tray(5).length) }));
      return;
    }
    sfx.boing();
    this.reaction = result.first;
    this.draw();
    if (!result.first) {
      void this.missingSpeech();
      return;
    }
    const fp = PARCELS[result.first.id];
    void this.ctx.say('ee.failed5', {
      feature: RULES[result.rule ?? 0][0],
      color: fp.color,
      shape: fp.shape,
      stamp: fp.stamp,
      actual: result.first.actual!,
      required: result.first.required,
    });
  }
  /** Level 5's demonstration: test the blue circle with a star (they agree), the yellow circle with a leaf (they
   * disagree), add that yellow circle for the tree through the Parcels panel and its dock, then Check. */
  private inspectorTouch(): TouchIntent {
    const r = this.round,
      back = { tap: { on: this.backButton } };
    const testIt = (id: number): TouchIntent => {
      if (this.panel === 'shelf' && this.parcels5 === 'test')
        return { tap: { on: this.shelf[this.cards.indexOf(id)] } };
      if (this.panel !== 'main') return back;
      return { tap: { on: this.testButton } };
    };
    if (r.qualified || r.next5?.kind === 'check')
      return this.panel !== 'main' ? back : { tap: { on: this.checkButton } };
    const tested = (id: number) => r.tested.some((t) => t.id === id);
    if (!r.stepTwo && !tested(1)) return testIt(1);
    if (!tested(4) && !r.board[2]) return testIt(4);
    if (!r.stepTwo) return testIt(4);
    const e = r.board[2],
      target = e && telling5(e.id) ? e.id : 4;
    if (e?.id === target)
      return this.panel !== 'main'
        ? back
        : { tap: { on: this.docks[requested(target, 5) === 'tree' ? 0 : 1] } };
    if (this.panel === 'shelf' && this.parcels5 === 'add')
      return { tap: { on: this.shelf[this.cards.indexOf(target)] } };
    if (this.panel !== 'main') return back;
    return { tap: { on: this.slots[2] } };
  }
  destroy() {
    this.destroyed = true;
    this.round.destroy();
    this.run = null;
    this.helpRun = null;
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new ExampleExpress(ctx);
