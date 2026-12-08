// Observatory Files levels 1–9 (docs/definitions/observatory-files.md): turn the invented sky and switch where the
// watcher stood until one lettered setting fits every drawing (levels 6 and 7 seed a new file each round); at level 4, set an invented cluster's age until it fits
// every snapshot; at level 5, set a dust cloud and switch between eye and infrared views until one setting fits every photo.
// Levels 8 and 9 seed new cluster and dust-cloud files each round.
// Never import ./index from here (G3c).
import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import type { LineId } from '../../content/voice-script';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  arrowArt,
  chartArt,
  cloudArt,
  cloudInsideArt,
  clusterArt,
  drawCloudFact,
  drawFact,
  drawLand,
  drawStarFact,
  legendArt,
  lightArt,
  questionMark,
  tickArt,
  viewArt,
} from './art';
import { chartLayout, type Box, type ChartLayout } from './layout';
import {
  CaseRound,
  SETTINGS,
  isCloudFact,
  isStarFact,
  sameSetting,
  type Drawing,
  type Light,
  type Look,
  type Viewpoint,
} from './logic';

type Button = { node: Container; panel: Graphics; art: Container };
/** Each case's opening instruction, by level. */
const INSTRUCT: Record<number, LineId> = {
  1: 'observatory.instruct.1',
  2: 'observatory.instruct.2',
  3: 'observatory.instruct.3',
  4: 'observatory.instruct.4',
  5: 'observatory.instruct.5',
  6: 'observatory.instruct.6',
  7: 'observatory.instruct.7',
  8: 'observatory.instruct.8',
  9: 'observatory.instruct.9',
};
/** The cluster file's reply to a Look closer that does not help: the look both surviving ages share. */
const SAME: Record<Look, LineId> = {
  steady: 'observatory.same.steady',
  swollen: 'observatory.same.swollen',
  finished: 'observatory.same.finished',
};

class Round implements Game {
  private readonly root = new Container();
  private readonly round: CaseRound;
  private L: ChartLayout;
  /** The model's current setting: the dial's notch, viewpoint (chart), and whether stars sit inside (cloud). Free to change. */
  private h = 0;
  private view: Viewpoint = 'dock';
  private inside = false;
  /** Level 5's view buttons (eye vs infrared): never part of the setting. */
  private light: Light = 'visible';
  /** The chart's turn, in settings (fractional while it turns). */
  private readonly turn = { h: 0 };
  private readonly sky = new Container();
  private chart: Container;
  private chartR: number;
  private readonly land = new Graphics();
  private readonly dial = new Graphics();
  private readonly dialLetters: { h: number; node: ReturnType<typeof label> }[] = [];
  private readonly records: Button[] = [];
  private readonly notches: Button[] = [];
  private readonly questions: Button[] = [];
  private readonly back: Button;
  private readonly on: Button;
  private readonly dock: Button;
  private readonly hilltop: Button;
  private readonly claim: Button;
  private readonly cant: Button;
  private readonly glow = new Graphics();
  /** The cluster file's fixed mass legend in the viewpoint slots (levels 4 and 8), and its dial's ends. */
  private legend: Container | null = null;
  private readonly ends: ReturnType<typeof label>[] = [];
  /** The record a wrong claim outlined, or -1. */
  private outlined = -1;
  private busy = false;
  private finished = false;
  /** The demonstration jumps to every candidate once (and switches to infrared once in a dust-cloud file) before it decides. */
  private readonly visited = new Set<number>();
  private switchedLight = false;

  constructor(private readonly ctx: GameContext) {
    this.round = new CaseRound(ctx.level, ctx.rng);
    this.L = chartLayout(ctx.view);
    ctx.stage.addChild(this.root);
    this.chartR = this.L.sky.r;
    this.chart = this.windowArt();
    this.sky.addChild(this.chart, this.land);
    this.sky.eventMode = 'none';
    this.dial.eventMode = 'none';
    this.root.addChild(this.sky, this.dial);
    const c = this.round.c;
    const byNotch = new Map<number, string[]>();
    c.candidates.forEach((s, i) => {
      const list = byNotch.get(s.h) ?? [];
      list.push(c.letters[i]);
      byNotch.set(s.h, list);
    });
    for (const [h, letters] of byNotch) {
      const t = label(letters.join('/'), letters.length > 1 ? 14 : 22, cream);
      t.anchor.set(0.5);
      t.eventMode = 'none';
      this.dialLetters.push({ h, node: t });
      this.root.addChild(t);
    }
    for (let i = 0; i < 3; i++) this.records.push(this.button(() => this.tapRecord(i)));
    c.letters.forEach((_, i) => this.notches.push(this.button(() => this.jump(i))));
    c.questions.forEach((_, q) => this.questions.push(this.button(() => void this.ask(q))));
    this.back = this.button(() => this.turnBy(-1));
    this.on = this.button(() => this.turnBy(1));
    this.dock = this.button(() => this.setView('dock'));
    this.hilltop = this.button(() => this.setView('hilltop'));
    this.claim = this.button(() => void this.pressClaim());
    this.cant = this.button(() => this.pressCant());
    if (this.cluster) {
      // The viewpoint slots hold the legend instead: not buttons, so nothing there takes a tap.
      for (const b of [this.dock, this.hilltop]) {
        b.node.eventMode = 'none';
        b.node.visible = false;
      }
    }
    if (this.cluster || this.cloud) {
      for (const word of this.cloud ? ['thin', 'thick'] : ['young', 'old']) {
        const t = label(word, 20, ink, '500');
        t.eventMode = 'none';
        this.ends.push(t);
        this.root.addChild(t);
      }
    }
    this.glow.eventMode = 'none';
    this.root.addChild(this.glow);
    this.resize(ctx.view);
  }

  /** Level 4: the dial sets an invented cluster's age, not a turn of the sky. */
  private get cluster() {
    return this.round.c.kind === 'cluster';
  }
  /** Level 5: the dial sets a dust cloud's depth, with eye and infrared views. */
  private get cloud() {
    return this.round.c.kind === 'cloud';
  }
  private get turnsSky() {
    return this.round.c.kind === 'chart';
  }

  /** The window's art: the turning chart (1–3), the cluster at `h` (4), or the dust cloud at (h, inside, light) (5). */
  private windowArt() {
    if (this.cluster) return clusterArt(this.chartR, this.h);
    if (this.cloud) return cloudArt(this.chartR, this.h, this.inside, this.light);
    return chartArt(this.chartR);
  }

  /** Levels 4–5: redraw the window with a short fade; nothing turns or moves. */
  private redrawWindow() {
    const old = this.chart;
    this.chart = this.windowArt();
    this.sky.addChildAt(this.chart, 0);
    old.destroy({ children: true });
    this.chart.alpha = 0.4;
    void this.ctx.tw.to(this.chart, { alpha: 1 }, { duration: 0.25, ease: ease.inOutSine });
  }

  private button(run: () => void): Button {
    const node = new Container();
    const panel = new Graphics();
    const art = new Container();
    panel.eventMode = 'none';
    art.eventMode = 'none';
    node.addChild(panel, art);
    onTap(node, () => {
      if (this.finished) return;
      void this.ctx.tw.to(node.scale, { x: 0.93, y: 0.93 }, { duration: 0.06 }).then(() => {
        if (this.ctx.alive) void this.ctx.tw.to(node.scale, { x: 1, y: 1 }, { duration: 0.12 });
      });
      run();
    });
    this.root.addChild(node);
    return { node, panel, art };
  }

  start() {
    const said = this.ctx.instruct(INSTRUCT[this.round.c.level]);
    if (this.cluster) void said.then(() => this.ctx.alive && void this.ctx.say('observatory.age'));
    if (this.cloud) void said.then(() => this.ctx.alive && void this.ctx.say('observatory.depth'));
  }

  // Free moves -------------------------------------------------------------------------------------------------------

  private turnBy(d: -1 | 1) {
    if (this.busy) return;
    if (!this.turnsSky) {
      // Age and dust dials do not wrap: the arrows stop at 0 and 7.
      const h = this.h + d;
      if (h < 0 || h >= SETTINGS) return;
      this.h = h;
      sfx.bell(2 + this.h, 0.12);
      this.redrawWindow();
      this.drawState();
      return;
    }
    this.h = (this.h + d + SETTINGS) % SETTINGS;
    sfx.bell(2 + this.h, 0.12);
    void this.ctx.tw.to(this.turn, { h: this.turn.h + d }, { duration: 0.3, ease: ease.inOutSine });
    this.drawState();
  }

  private setView(v: Viewpoint) {
    if (this.busy) return;
    if (this.cloud) {
      const light: Light = v === 'dock' ? 'visible' : 'infrared';
      this.light = light;
      if (light === 'infrared') this.switchedLight = true;
      sfx.pop();
      this.redrawWindow();
      this.drawState();
      void this.ctx.say(light === 'visible' ? 'observatory.eye' : 'observatory.infrared');
      return;
    }
    this.view = v;
    sfx.pop();
    this.drawState();
    void this.ctx.say(v === 'dock' ? 'observatory.dock' : 'observatory.hilltop');
  }

  /** Set the model to a lettered candidate: the chart turns the short way round. */
  private jump(i: number) {
    if (this.busy || this.round.stage === 'ask') return;
    const s = this.round.c.candidates[i];
    this.visited.add(i);
    if (!this.turnsSky) {
      // Straight to that notch (and inside flag for level 5); the view stays as it is.
      this.h = s.h;
      this.inside = !!s.inside;
      sfx.bell(4 + i, 0.14);
      this.redrawWindow();
      this.drawState();
      void this.ctx.say('observatory.notch', { letter: this.round.c.letters[i] });
      return;
    }
    let d = (s.h - this.h + SETTINGS) % SETTINGS;
    if (d > SETTINGS / 2) d -= SETTINGS;
    this.h = s.h;
    this.view = s.view;
    sfx.bell(4 + i, 0.14);
    void this.ctx.tw.to(this.turn, { h: this.turn.h + d }, { duration: 0.35, ease: ease.inOutSine });
    this.drawState();
    void this.ctx.say('observatory.notch', { letter: this.round.c.letters[i] });
  }

  private tapRecord(i: number) {
    if (i < this.round.open.length)
      void this.ctx.say(
        this.cluster ? 'observatory.snapshot' : this.cloud ? 'observatory.photo' : 'observatory.record',
      );
  }

  /** Which candidate the model is set to, or -1. */
  private get current() {
    const c = this.round.c;
    return c.candidates.findIndex((s) =>
      sameSetting(s, { h: this.h, view: this.view, inside: this.inside }, c.kind),
    );
  }

  // Claims -------------------------------------------------------------------------------------------------------------

  private async pressClaim() {
    if (this.busy || this.round.stage !== 'claim') return;
    const i = this.current;
    if (i < 0)
      return void this.ctx.say(
        this.cluster ? 'observatory.pick.age' : this.cloud ? 'observatory.pick.dust' : 'observatory.pick',
      );
    const letter = this.round.c.letters[i];
    const out = this.round.claim(i);
    if (out.kind === 'ignore') return;
    if (out.kind === 'might') return void this.ctx.say('observatory.might');
    if (out.kind === 'wrong') {
      sfx.boing();
      this.outlined = out.record;
      this.drawState();
      await this.ctx.say('observatory.miss', { letter });
      if (!this.ctx.alive || !out.opened) return;
      this.outlined = -1;
      this.reveal(this.round.open.length - 1);
      void this.ctx.say('observatory.opened');
      return;
    }
    await this.solve(letter);
  }

  private pressCant() {
    if (this.busy || this.round.stage !== 'claim') return;
    const out = this.round.cantTell();
    if (out.kind === 'ignore') return;
    this.outlined = -1;
    if (out.kind === 'wrong') {
      sfx.boing();
      this.drawState();
      return void this.ctx.say('observatory.cant.miss');
    }
    sfx.bell(7, 0.2);
    this.ctx.pet.cheer();
    if (out.opened) {
      this.reveal(this.round.open.length - 1);
      return void this.ctx.say('observatory.cant.next');
    }
    this.drawState();
    void this.ctx.say('observatory.cant.ask').then(() => {
      if (this.ctx.alive && this.round.stage === 'ask')
        void this.ctx.instruct(
          this.cluster
            ? 'observatory.instruct.look'
            : this.cloud && this.round.c.level === 5
              ? 'observatory.instruct.view'
              : 'observatory.instruct.ask',
        );
    });
  }

  private async ask(q: number) {
    if (this.busy) return;
    const out = this.round.ask(q);
    if (out.kind === 'ignore') return;
    if (out.kind === 'useless') {
      if (out.look) return void this.ctx.say(SAME[out.look]);
      return void this.ctx.say(out.yes ? 'observatory.useless' : 'observatory.useless.no');
    }
    this.reveal(this.round.open.length - 1);
    await this.ctx.say('observatory.decides');
    if (this.ctx.alive && !this.round.finished) void this.ctx.instruct('observatory.instruct.claim');
  }

  /** A record turns face up with a sparkle. */
  private reveal(i: number) {
    sfx.sparkle();
    this.drawState();
    const n = this.records[i].node;
    n.scale.set(0.6);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.3, ease: ease.outBack });
  }

  private async solve(letter: string) {
    this.busy = true;
    this.finished = true;
    this.outlined = -1;
    this.drawState();
    sfx.bell(9, 0.3);
    this.ctx.pet.cheer();
    this.ctx.particles.burst(this.L.sky.x, this.L.sky.y, {
      kind: 'ring',
      colors: [swatch.yellow.light, swatch.white.fill],
      count: 14,
      speed: [60, 160],
      gravity: -20,
    });
    await this.ctx.say(
      this.cluster ? 'observatory.right.age' : this.cloud ? 'observatory.right.view' : 'observatory.right',
      { letter },
    );
    for (let i = 0; i < this.round.open.length && this.ctx.alive; i++) {
      const n = this.records[i].node;
      sfx.bell(4 + i, 0.15);
      await this.ctx.tw.to(n.scale, { x: 1.1, y: 1.1 }, { duration: 0.15 });
      await this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2 });
    }
    if (!this.ctx.alive) return;
    await this.ctx.say(
      this.cluster ? 'observatory.done.age' : this.cloud ? 'observatory.done.view' : 'observatory.done',
    );
    if (this.ctx.alive) this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  askForHint() {
    if (this.finished || this.busy) return;
    this.round.askHint();
    this.drawGlow();
    void this.ctx.say('observatory.hint');
  }

  restart() {
    if (this.finished || this.busy) return;
    this.round.restart();
    this.outlined = -1;
    this.drawState();
  }

  // Demonstration ----------------------------------------------------------------------------------------------------

  /** The ghost finger: jump to each candidate once (toggling infrared once in a dust-cloud file), then follow the next helpful action. */
  autotouch(): TouchIntent | null {
    if (this.finished || this.busy || this.ctx.tw.busy(this.turn)) return null;
    const r = this.round;
    if (r.stage === 'claim') {
      if (this.cloud && !this.switchedLight && this.visited.size > 0)
        return { tap: { on: this.hilltop.node } };
      const unseen = r.c.candidates.findIndex((_, i) => !this.visited.has(i));
      if (unseen >= 0) return { tap: { on: this.notches[unseen].node } };
    }
    return this.nextMove();
  }

  showMove(): TouchIntent | null {
    if (this.finished || this.busy) return null;
    return this.nextMove();
  }

  private nextMove(): TouchIntent | null {
    const a = this.round.hintAction();
    if (!a) return null;
    if (a.kind === 'cant') return { tap: { on: this.cant.node } };
    if (a.kind === 'ask') return { tap: { on: this.questions[a.q].node } };
    return this.current === a.i ? { tap: { on: this.claim.node } } : { tap: { on: this.notches[a.i].node } };
  }

  // Drawing ----------------------------------------------------------------------------------------------------------

  update() {
    if (this.turnsSky) this.chart.rotation = (-this.turn.h * Math.PI) / 4;
  }

  resize(view: View) {
    this.L = chartLayout(view);
    const L = this.L;
    this.sky.position.set(L.sky.x, L.sky.y);
    if (this.chartR !== L.sky.r) {
      const old = this.chart;
      this.chartR = L.sky.r;
      this.chart = this.windowArt();
      this.sky.addChildAt(this.chart, 0);
      old.destroy({ children: true });
    }
    this.drawState();
  }

  private place(b: Button, box: Box, fill: number, line: number) {
    b.node.position.set(box.x, box.y);
    b.node.hitArea = new Rectangle(-box.w / 2, -box.h / 2, box.w, box.h);
    b.panel
      .clear()
      .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 18)
      .fill(fill)
      .stroke({ width: 4, color: line });
  }

  private setArt(b: Button, ...art: Container[]) {
    for (const c of b.art.removeChildren()) c.destroy({ children: true });
    for (const a of art) {
      a.eventMode = 'none';
      b.art.addChild(a);
    }
  }

  private drawState() {
    const L = this.L;
    const r = this.round;
    const c = r.c;
    this.update();
    if (!this.turnsSky) this.land.clear();
    else drawLand(this.land, this.view, L.sky.r);
    // The dial: eight notches, the current one ringed, the candidates lettered.
    const g = this.dial.clear();
    for (let k = 0; k < SETTINGS; k++) {
      const x = L.sky.x + (k - (SETTINGS - 1) / 2) * L.dialPitch;
      const lettered = c.candidates.some((s) => s.h === k);
      g.circle(x, L.dialY, lettered ? 17 : 8).fill(lettered ? swatch.purple.fill : swatch.white.line);
      if (k === this.h) g.circle(x, L.dialY, 22).stroke({ width: 5, color: swatch.yellow.fill });
    }
    if (this.ends.length) {
      const half = ((SETTINGS - 1) / 2) * L.dialPitch;
      this.ends[0].position.set(L.sky.x - half - 44, L.dialY);
      this.ends[1].position.set(L.sky.x + half + 36, L.dialY);
    }
    for (const { h, node } of this.dialLetters) {
      node.position.set(L.sky.x + (h - (SETTINGS - 1) / 2) * L.dialPitch, L.dialY);
    }
    // Records: open ones face up; one more face down while level 1 keeps it.
    const open = r.open;
    const shownCount = this.finished ? open.length : open.length + (r.revealed < c.records.length ? 1 : 0);
    this.records.forEach((b, i) => {
      const box = L.records[i];
      b.node.visible = i < shownCount;
      if (!b.node.visible) return;
      const faceUp = i < open.length;
      const answer = i >= r.revealed;
      this.place(
        b,
        box,
        faceUp ? (answer ? swatch.teal.light : cream) : swatch.purple.light,
        i === this.outlined ? swatch.red.fill : faceUp ? swatch.white.line : swatch.purple.line,
      );
      if (i === this.outlined) b.panel.stroke({ width: 8, color: swatch.red.fill });
      const art = new Graphics();
      if (faceUp) this.drawRecord(art, open[i], box);
      else questionMark(art, 0, -6, 2);
      this.setArt(b, art);
    });
    // Controls.
    this.place(this.back, L.back, swatch.white.light, swatch.white.line);
    this.setArt(this.back, arrowArt(-1, 1.4));
    this.place(this.on, L.on, swatch.white.light, swatch.white.line);
    this.setArt(this.on, arrowArt(1, 1.4));
    if (this.cluster) this.drawLegend();
    else if (this.cloud)
      for (const [b, l] of [
        [this.dock, 'visible'],
        [this.hilltop, 'infrared'],
      ] as const) {
        const here = this.light === l;
        this.place(
          b,
          l === 'visible' ? L.dock : L.hilltop,
          here ? swatch.yellow.light : swatch.white.light,
          here ? swatch.yellow.line : swatch.white.line,
        );
        this.setArt(b, lightArt(l, 1));
      }
    else
      for (const [b, v] of [
        [this.dock, 'dock'],
        [this.hilltop, 'hilltop'],
      ] as const) {
        const here = this.view === v;
        this.place(
          b,
          v === 'dock' ? L.dock : L.hilltop,
          here ? swatch.yellow.light : swatch.white.light,
          here ? swatch.yellow.line : swatch.white.line,
        );
        this.setArt(b, viewArt(v, 1));
      }
    // Notches, or (levels 2–6, 8 and 9, asking) the questions in their places.
    const asking = r.stage === 'ask';
    const cur = this.current;
    this.notches.forEach((b, i) => {
      b.node.visible = !asking;
      const here = cur === i;
      this.place(
        b,
        L.notches[i],
        here ? swatch.yellow.light : swatch.purple.light,
        here ? swatch.yellow.line : swatch.purple.line,
      );
      const s = c.candidates[i];
      const letter = label(c.letters[i], 44);
      letter.anchor.set(0.5);
      // A cluster notch is an age alone: no viewpoint picture.
      if (this.cluster) return this.setArt(b, letter);
      const pic = this.cloud ? cloudInsideArt(!!s.inside, 0.85) : viewArt(s.view, 0.8);
      const wide = L.notches[i].w > 150;
      letter.position.set(wide ? -44 : 0, wide ? 0 : -28);
      pic.position.set(wide ? 34 : 0, wide ? 6 : 26);
      this.setArt(b, letter, pic);
    });
    this.questions.forEach((b, q) => {
      b.node.visible = asking;
      const box = L.notches[q];
      this.place(b, box, cream, swatch.purple.line);
      const art = new Graphics();
      const s = Math.min(1, box.w / 150);
      const ask = c.questions[q].ask;
      if (isStarFact(ask)) drawStarFact(art, ask, 0, 0, Math.min(1.1, box.w / 120, box.h / 100), true);
      else if (isCloudFact(ask)) drawCloudFact(art, ask, 0, 0, Math.min(1.1, box.w / 120, box.h / 100), true);
      else drawFact(art, ask, -26 * s, 0, s, true);
      this.setArt(b, art);
    });
    this.claim.node.visible = !asking;
    this.cant.node.visible = !asking;
    const ready = cur >= 0;
    this.place(
      this.claim,
      L.claim,
      ready ? swatch.green.light : swatch.white.light,
      ready ? swatch.green.line : swatch.white.line,
    );
    const tick = new Graphics();
    tickArt(tick, 0, 0, 2.2);
    this.setArt(this.claim, tick);
    this.place(this.cant, L.cant, swatch.purple.light, swatch.purple.line);
    const cantText = label('Can’t tell', L.cant.w > 200 ? 34 : 28, ink);
    cantText.anchor.set(0.5);
    this.setArt(this.cant, cantText);
    this.drawGlow();
  }

  /** A drawing's facts, one row each, scaled to its card. */
  private drawRecord(g: Graphics, d: Drawing, box: Box) {
    const s = Math.min(box.w / 150, (box.h - 16) / (d.length * 50), 1.2);
    const pitch = Math.min(50 * s, (box.h - 16) / d.length);
    d.forEach((f, k) => {
      // A snapshot or photo holds one fact, filling the card.
      if (isStarFact(f)) drawStarFact(g, f, 0, 0, Math.min(1.4, (box.w - 12) / 110, (box.h - 12) / 90));
      else if (isCloudFact(f))
        drawCloudFact(g, f, 0, 0, Math.min(1.4, (box.w - 12) / 110, (box.h - 12) / 90));
      else drawFact(g, f, -18 * s, (k - (d.length - 1) / 2) * pitch, s);
    });
  }

  /** Level 4: the fixed mass legend spans both viewpoint slots. */
  private drawLegend() {
    const { dock, hilltop } = this.L;
    const left = dock.x - dock.w / 2;
    const right = hilltop.x + hilltop.w / 2;
    this.legend?.destroy({ children: true });
    this.legend = legendArt(right - left, Math.max(dock.h, hilltop.h));
    this.legend.eventMode = 'none';
    this.legend.position.set((left + right) / 2, dock.y);
    this.root.addChildAt(this.legend, this.root.getChildIndex(this.dial) + 1);
  }

  private drawGlow() {
    const g = this.glow.clear();
    if (this.finished || !this.round.glowing) return;
    const a = this.round.hintAction();
    if (!a) return;
    const L = this.L;
    const box =
      a.kind === 'cant'
        ? L.cant
        : a.kind === 'ask'
          ? L.notches[a.q]
          : this.current === a.i
            ? L.claim
            : L.notches[a.i];
    g.roundRect(box.x - box.w / 2 - 8, box.y - box.h / 2 - 8, box.w + 16, box.h + 16, 24).stroke({
      width: 8,
      color: swatch.yellow.fill,
    });
  }

  destroy() {
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new Round(ctx);
