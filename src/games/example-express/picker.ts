import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import { BEST, LESSONS, PARCELS, PickRound, RULES, TRAY4, lessonScore, type Trace } from './logic';
import { layout, type Box } from './layout';
import { dockArt, parcelArt, ruleArt } from './art';
import { Button, clear, icon, text } from './widgets';

/** How long one practice parcel takes: the move, then a held look at both docks. */
const MOVE = 0.8,
  STEP = 1.5;
/** The words for a fitted rule, read into a slotted line (device speech; no clip). */
export function ruleWords(rule: number) {
  const [feature, value] = RULES[rule],
    other = RULES[rule ^ 1][1];
  const name = (v: string) =>
    feature === 'color' ? `${v} parcels` : feature === 'shape' ? `${v}s` : v === 'leaf' ? 'leaves' : 'stars';
  return `${name(value)} to the tree, ${name(other)} to the house`;
}
interface Run {
  kind: 'test' | 'check';
  traces: Trace[];
  index: number;
  time: number;
  arrived: boolean;
}
/**
 * Grown-up level 4, *A request it cannot learn*: three fixed lessons for an either/or request that no one-feature rule
 * fits. She picks a lesson, Tests it on all eight practice parcels for free, compares the counts kept on the cards, and
 * Checks the one that gets the most right (six of eight, either of two lessons), which explains the sorter's limit.
 */
export class LessonPicker implements Game {
  readonly round = new PickRound();
  readonly root = new Container();
  readonly background = new Graphics();
  readonly pictures = new Container();
  readonly mover = new Container();
  readonly lessons: Button[] = [];
  readonly all: Button[] = [];
  readonly testButton: Button;
  readonly checkButton: Button;
  readonly helpButton: Button;
  readonly stopButton: Button;
  readonly replayButton: Button;
  readonly hintLabel = 'Show me';
  readonly askForHint = () => this.help();
  run: Run | null = null;
  /** The first parcel a low Check sent to the other dock, kept on the board until the next change. */
  reaction: Trace | null = null;
  opening = false;
  destroyed = false;
  finished = false;
  private boxes;
  /** A run holds the board; the opening instruction does not, and a lesson tap cuts it short. */
  get busy() {
    return !!this.run;
  }
  get misses() {
    return this.round.misses;
  }
  get hints() {
    return this.round.hints;
  }
  private readonly cancel = () => this.stop();
  constructor(private ctx: GameContext) {
    this.boxes = layout(ctx.view);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.background, this.pictures);
    const button = (caption: string, fn: () => void, w = 140, h = 100) => {
      const b = new Button(caption, fn, w, h);
      this.all.push(b);
      this.root.addChild(b);
      return b;
    };
    LESSONS.forEach((_, i) => this.lessons.push(button(`Lesson ${i + 1}`, () => this.choose(i), 160, 128)));
    this.testButton = button('Test', () => this.play('test'));
    this.checkButton = button('Check', () => this.check());
    this.helpButton = button('Show me', () => this.help());
    this.stopButton = button('Stop', () => this.stop());
    this.replayButton = button('Hear rule', () => this.speakRule(), 100, 100);
    this.root.addChild(this.mover);
    this.mover.eventMode = 'none';
    this.ctx.listen(window, 'pointercancel', this.cancel, true);
    this.ctx.listen(window, 'blur', this.cancel);
    this.resize(ctx.view);
  }
  start() {
    this.opening = true;
    this.draw();
    void this.ctx.instruct('eegu.instruction').then(() => {
      if (this.destroyed) return;
      this.opening = false;
      this.draw();
    });
  }
  private feature(rule: number) {
    return RULES[rule][0];
  }
  private speakRule() {
    const r = this.round.rule;
    if (r === null) void this.ctx.say('eegu.needs');
    else
      void this.ctx.say('eegu.lesson', {
        n: String(this.round.selected! + 1),
        feature: this.feature(r),
        rule: ruleWords(r),
      });
  }
  private choose(i: number) {
    if (this.busy || this.finished) return;
    if (this.opening) voice.stop();
    if (this.round.select(i)) this.reaction = null;
    this.draw();
    this.speakRule();
  }
  private check() {
    if (this.busy || this.finished) return;
    if (this.round.qualified) {
      const result = this.round.finish();
      if (result) {
        this.finished = true;
        this.ctx.finish(result);
      }
      return;
    }
    if (this.round.selected === null) {
      if (this.round.blank()) {
        sfx.boing();
        this.draw();
        void this.ctx.say('eegu.blank', { n: String(LESSONS.length) });
      }
      return;
    }
    this.play('check');
  }
  private play(kind: Run['kind']) {
    if (this.busy || this.finished) return;
    if (this.round.selected === null) {
      void this.ctx.say('eegu.needs');
      return;
    }
    const traces = this.round.begin(kind);
    if (!traces) return;
    voice.stop();
    this.reaction = null;
    this.run = { kind, traces, index: 0, time: 0, arrived: false };
    this.draw();
  }
  /** Stop: the trace's unfinished result and count are thrown away. */
  stop() {
    if (this.run) voice.stop();
    this.run = null;
    this.round.stop();
    this.mover.visible = false;
    if (!this.destroyed) this.draw();
  }
  private help() {
    if (this.busy || this.finished) return;
    const did = this.round.help();
    if (!did) return;
    this.reaction = null;
    this.draw();
    if (did === 'check') void this.ctx.say('eegu.showCheck', { count: String(BEST) });
    else void this.ctx.say('eegu.showme', { n: String(this.round.selected! + 1), count: String(BEST) });
  }
  private parcelWords(id: number) {
    const p = PARCELS[id];
    return { color: p.color, shape: p.shape, stamp: p.stamp };
  }
  private finished_(kind: Run['kind']) {
    const result = this.round.complete();
    this.draw();
    if (!result) return;
    const r = this.round.rule!,
      head = { feature: this.feature(r), count: String(result.count) };
    if (kind === 'test') {
      void this.ctx.say('eegu.count', head);
      return;
    }
    if (result.ok) {
      const p = PARCELS[result.first!.id];
      sfx.sparkle();
      void this.ctx.say('eegu.best', { ...head, missed: `${p.color} ${p.shape}s` });
      return;
    }
    sfx.boing();
    this.reaction = result.first;
    this.draw();
    const t = result.first!;
    void this.ctx.say('eegu.low', {
      ...head,
      ...this.parcelWords(t.id),
      actual: t.actual!,
      required: t.required,
    });
  }
  /** The staging area: the trace's start and its two docks. */
  private get stage() {
    const l = this.boxes,
      y = l.docks[0].y;
    return {
      start: { x: l.request.x, y },
      docks: [
        { x: l.request.x - 175, y },
        { x: l.request.x + 175, y },
      ],
      caption: l.slots[0].y + 88,
      status: y + 78,
    };
  }
  private draw() {
    if (this.destroyed) return;
    const l = this.boxes,
      s = this.stage,
      glow = this.round.glow,
      chosen = this.round.selected;
    for (const b of this.all) {
      b.visible = false;
      b.eventMode = 'none';
      b.outline(false);
    }
    clear(this.pictures);
    const show = (b: Button, box: Box | { x: number; y: number }, enabled = true) => {
      b.position.set(box.x, box.y);
      b.visible = true;
      b.eventMode = enabled ? 'static' : 'none';
      b.alpha = enabled ? 1 : 0.5;
    };
    const add = <T extends Container>(c: T, x: number, y: number) => {
      c.position.set(x, y);
      this.pictures.addChild(c);
      return c;
    };
    // The pictured request, always in view: a blue square and a yellow circle to the tree, a yellow square to the house.
    add(text('Request: blue or circle → tree • the rest → house', 24), l.request.x, l.request.y - 50);
    for (const [i, [id, dock]] of (
      [
        [2, 'tree'],
        [4, 'tree'],
        [6, 'house'],
      ] as const
    ).entries()) {
      const x = l.request.x + (i - 1) * 190;
      add(parcelArt(id, 20), x - 42, l.request.y);
      add(new Graphics().moveTo(-14, 0).lineTo(14, 0).stroke({ color: ink, width: 3 }), x, l.request.y);
      add(dockArt(dock, 19), x + 42, l.request.y);
    }
    const r = this.round.rule;
    add(
      text(r === null ? 'Choose a lesson' : `Lesson ${chosen! + 1}: sorter used ${RULES[r][0]}`, 22),
      l.rule.x,
      l.rule.y - 45,
    );
    if (r !== null) add(ruleArt(r), l.rule.x, l.rule.y);
    show(this.replayButton, l.replay, !this.busy);
    icon(this.replayButton, 'sound');
    this.lessons.forEach((b, i) => {
      show(b, { x: l.request.x + (i - 1) * 205, y: l.slots[0].y }, !this.busy);
      clear(b.pic);
      const n = this.round.tested[i];
      b.pic.addChild(text(n === null ? 'Not tested' : `Tested: ${n} of 8`, 19));
      b.pic.y = -12;
      b.outline(chosen === i || (glow !== null && glow !== 'check' && glow.lesson === i));
    });
    const run = this.run,
      trace = run?.traces[run.index] ?? this.reaction;
    if (run || this.reaction) {
      // The trace: one practice parcel at a time, from the middle to the dock its rule picks.
      add(
        text(run ? `Parcel ${run.index + 1} of ${TRAY4.length}` : 'This parcel went to the other dock', 21),
        s.start.x,
        s.caption,
      );
      s.docks.forEach((d, i) => {
        const dock = i ? 'house' : 'tree',
          lit = (run ? run.arrived : true) && trace?.actual === dock;
        add(
          new Graphics()
            .roundRect(-72, -48, 144, 96, 18)
            .fill(lit ? swatch.yellow.light : swatch.teal.fill)
            .stroke({ color: lit ? swatch.orange.line : ink, width: lit ? 6 : 3 }),
          d.x,
          d.y,
        );
        add(dockArt(dock, 30), d.x, d.y);
      });
      if (!run && this.reaction) add(parcelArt(this.reaction.id, 36), s.start.x, s.start.y);
      if (trace && (!run || run.arrived))
        add(
          text(`Sorter → ${trace.actual} • Request → ${trace.required}`, 21),
          s.start.x,
          s.status,
        ).style.fill = trace.actual === trace.required ? ink : swatch.red.line;
    } else if (chosen !== null) {
      // The chosen lesson's three labelled examples, staged where the trace will run.
      add(text(`Lesson ${chosen + 1}'s three examples`, 21), s.start.x, s.caption);
      LESSONS[chosen].forEach((e, i) => {
        const x = s.start.x + (i - 1) * 175;
        add(
          new Graphics()
            .roundRect(-70, -48, 140, 96, 16)
            .fill(swatch.teal.fill)
            .stroke({ color: ink, width: 3 }),
          x,
          s.start.y,
        );
        add(parcelArt(e.id, 26), x - 30, s.start.y);
        add(dockArt(e.dock, 20), x + 36, s.start.y + 6);
      });
    } else add(text('Tap a lesson to see its examples', 21), s.start.x, s.caption);
    show(this.testButton, l.controls[0], !this.busy);
    if (chosen === null) this.testButton.alpha = 0.6;
    show(this.checkButton, l.controls[1], !this.busy);
    show(this.helpButton, l.controls[2], !this.busy);
    this.checkButton.caption.text = this.round.qualified ? 'All delivered' : 'Check';
    icon(this.testButton, 'test');
    icon(this.checkButton, this.round.qualified ? 'finish' : 'check');
    icon(this.helpButton, 'help');
    this.checkButton.outline(glow === 'check');
    if (run) {
      show(this.stopButton, l.controls[3]);
      icon(this.stopButton, 'stop');
    }
    this.mover.visible = !!run;
  }
  update(dt: number) {
    if (this.destroyed) return;
    for (const b of this.all) b.face.y = Math.max(0, b.face.y - dt * 25);
    const run = this.run;
    if (!run) return;
    run.time += dt;
    const trace = run.traces[run.index],
      s = this.stage,
      end = s.docks[trace.actual === 'tree' ? 0 : 1],
      t = Math.min(1, run.time / MOVE),
      ease = t * t * (3 - 2 * t);
    if (!this.mover.children.length || run.time - dt <= 0) {
      clear(this.mover);
      this.mover.addChild(parcelArt(trace.id, 30));
    }
    this.mover.position.set(
      s.start.x + (end.x - s.start.x) * ease,
      s.start.y - 20 + (end.y - s.start.y) * ease,
    );
    if (!run.arrived && run.time >= MOVE) {
      run.arrived = true;
      if (trace.actual === trace.required) sfx.tick();
      this.draw();
    }
    if (run.time < STEP) return;
    if (run.index < run.traces.length - 1) {
      run.index++;
      run.time = 0;
      run.arrived = false;
      clear(this.mover);
      this.draw();
      return;
    }
    this.run = null;
    clear(this.mover);
    this.finished_(run.kind);
  }
  resize(view: View) {
    this.stop();
    this.boxes = layout(view);
    this.background.clear().rect(0, 0, view.w, view.h).fill(swatch.teal.light);
    this.draw();
  }
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  /** The ghost finger tries the stamp lesson for free, then chooses a six-delivery lesson, Checks and finishes. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    const tap = (on: Button): TouchIntent => ({ tap: { on } });
    if (this.round.qualified) return tap(this.checkButton);
    if (this.round.tested[0] === null)
      return tap(this.round.selected === 0 ? this.testButton : this.lessons[0]);
    const best = LESSONS.findIndex((_, i) => lessonScore(i) === BEST);
    if (this.round.selected === null || lessonScore(this.round.selected) < BEST)
      return tap(this.lessons[best]);
    return tap(this.checkButton);
  }
  destroy() {
    this.destroyed = true;
    this.round.destroy();
    this.run = null;
  }
}
