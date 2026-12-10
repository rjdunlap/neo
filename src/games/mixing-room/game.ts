import { Container, Graphics, Rectangle } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import { hinted, missOnRequest, newRequestTally, tally } from '../../progress/coach';
import { finish, spring, squash } from '../../ui/buttons';
import { label } from '../../ui/text';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { countsRow, glass, meterArt, roomArt, silhouette, swatchFor, vatArt } from './art';
import { layout, type Box, type Layout } from './layout';
import {
  check,
  drops,
  hintFor,
  LETTERS,
  par,
  pickCase,
  pour,
  recipeWords,
  room,
  totals,
  undo,
  type Case,
  type Hint,
  type Pours,
} from './logic';

// The gameplay: a chunk of its own, loaded when a round opens. Never import ./index from here.

type Control = { node: Container; face: Container };
const BUTTONS = ['Undo', 'Empty', 'Check'] as const;

function control(parent: Container, action: () => void): Control {
  const node = new Container();
  const face = new Container();
  face.eventMode = 'none';
  node.addChild(face);
  parent.addChild(node);
  onTap(node, () => {
    squash(face);
    spring(face);
    action();
  });
  return { node, face };
}

function replace(parent: Container, ...children: Container[]) {
  for (const child of parent.removeChildren()) child.destroy({ children: true });
  if (children.length) parent.addChild(...children);
}

function position(c: Control, b: Box, ...children: Container[]) {
  c.node.position.set(b.x, b.y);
  c.node.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
  replace(c.face, ...children);
}

const slab = (b: Box, color: number, edge: number) =>
  new Graphics()
    .roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 16)
    .fill(color)
    .stroke({ width: 3, color: edge });

function ring(b: Box): Graphics {
  return new Graphics()
    .roundRect(-b.w / 2 + 2, -b.h / 2 + 2, b.w - 4, b.h - 4, 15)
    .stroke({ width: 6, color: swatch.yellow.line })
    .roundRect(-b.w / 2 + 6, -b.h / 2 + 6, b.w - 12, b.h - 12, 12)
    .stroke({ width: 3, color: cream });
}

const at = <T extends Container>(node: T, x: number, y: number) => {
  node.position.set(x, y);
  return node;
};

class Round implements Game {
  private readonly root = new Container();
  private readonly backdrop = new Container();
  private readonly vat = new Container();
  private readonly note = new Container();
  private readonly sample: Control;
  private readonly jars: Control[];
  private readonly buttons: Control[];
  private readonly score = newRequestTally();
  private readonly case: Case;
  private readonly par: number;
  private L: Layout;
  private pours: Pours = [];
  /** The guided sequence: on after two misses or a Help press, it lights the next step after every edit. */
  private guided = false;
  private meterEmpty: Graphics | null = null;
  private noteText: string;
  private done = false;

  constructor(private readonly ctx: GameContext) {
    this.case = pickCase(ctx.level, ctx.rng);
    this.par = par(this.case);
    this.L = layout(ctx.view, this.case.jars.length);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.backdrop, this.vat, this.note);
    this.sample = control(this.root, () => this.speakSample());
    this.jars = this.case.jars.map((_, j) => control(this.root, () => this.tapJar(j)));
    this.buttons = [
      control(this.root, () => this.undo()),
      control(this.root, () => this.empty()),
      control(this.root, () => this.check()),
    ];
    this.noteText = this.idleNote();
    this.resize(ctx.view);
  }

  start() {
    if (this.case.order !== undefined) {
      void this.ctx.instruct('mixing-room.start.order', { order: String(this.case.order) });
    } else {
      void this.ctx.instruct(this.case.limited ? 'mixing-room.start.room' : 'mixing-room.start');
    }
  }

  private idleNote() {
    if (this.case.order !== undefined) {
      return `Fill an order of ${this.case.order} drops that matches the sample.`;
    }
    return this.case.limited
      ? `Match the sample in a vat that holds ${this.case.capacity} drops.`
      : 'Pour whole jars to match the sample.';
  }

  private get hint(): Hint | null {
    return this.guided && !this.done ? hintFor(this.case, this.pours) : null;
  }

  // Input.

  private speakSample() {
    sfx.pop(5);
    void this.ctx.say('mixing-room.sample', { recipe: recipeWords(this.case.pots, this.case.target) });
  }

  private tapJar(j: number) {
    if (this.done) return;
    const r = pour(this.case, this.pours, j);
    if (r.kind === 'spent') return sfx.tick();
    if (r.kind === 'full') {
      sfx.tick();
      this.noteText = `Jar ${LETTERS[j]} needs ${r.needs} spaces. You have ${r.left}.`;
      void this.ctx.say('mixing-room.full', { needs: String(r.needs), left: String(r.left) });
      this.draw();
      return;
    }
    this.pours = r.pours;
    sfx.splash();
    this.noteText = this.idleNote();
    this.draw();
  }

  private undo() {
    if (this.done) return;
    sfx.tick();
    if (!this.pours.length) return;
    this.pours = undo(this.pours);
    this.noteText = this.idleNote();
    this.draw();
  }

  private empty() {
    if (this.done || !this.pours.length) return;
    sfx.whoosh();
    this.pours = [];
    this.noteText = this.idleNote();
    this.draw();
  }

  private check() {
    if (this.done) return;
    const v = check(this.case, this.pours);
    if (v.kind === 'empty') {
      sfx.tick();
      this.noteText = 'Pour a jar first.';
      void this.ctx.say('mixing-room.first');
      this.draw();
      return;
    }
    if (v.kind === 'match') return void this.finishRound();
    sfx.boing();
    const due = missOnRequest(this.score);
    if (due && !this.guided) this.startGuide();
    if (v.stuck) {
      this.noteText = 'Nothing left fits to fix it. Try Undo.';
      void this.ctx.say('mixing-room.stuck');
    } else if (v.kind === 'short') {
      this.noteText = `That’s the right colour, but the order is ${v.order} drops. You have ${v.drops}.`;
      void this.ctx.say('mixing-room.short', { order: String(v.order), drops: String(v.drops) });
    } else {
      const paint = this.case.pots[v.paint];
      this.noteText = `There’s a ${v.more ? 'bigger' : 'smaller'} share of ${paint} in your vat.`;
      void this.ctx.say(v.more ? 'mixing-room.more' : 'mixing-room.less', { paint });
    }
    this.draw();
    if (v.kind === 'short') void this.pulseMeterEmpty();
  }

  private async pulseMeterEmpty() {
    const empty = this.meterEmpty;
    if (!empty || empty.destroyed) return;
    for (let i = 0; i < 2; i++) {
      await this.ctx.tw.to(empty.scale, { x: 1.05, y: 1.45 }, { duration: 0.14 });
      if (!this.ctx.alive || empty.destroyed) return;
      await this.ctx.tw.to(empty.scale, { x: 1, y: 1 }, { duration: 0.14 });
      if (!this.ctx.alive || empty.destroyed) return;
    }
  }

  /** Light the next step and count one hint for the whole guided sequence. */
  private startGuide() {
    this.guided = true;
    this.score.helped = true;
    hinted(this.score);
  }

  readonly hintLabel = 'Help';

  askForHint() {
    if (this.done) return;
    sfx.tick();
    // The first request starts the guided sequence (one hint); later requests replay the prompt.
    if (!this.guided) this.startGuide();
    const hint = this.hint!;
    if (hint.kind === 'check') {
      this.noteText = 'That matches. Tap Check.';
      void this.ctx.say('mixing-room.hint.check');
    } else if (hint.kind === 'undo') {
      this.noteText = 'Take the last jar back with Undo.';
      void this.ctx.say('mixing-room.hint.undo');
    } else {
      this.noteText = `Try jar ${LETTERS[hint.jar]}.`;
      void this.ctx.say('mixing-room.hint.pour', { letter: LETTERS[hint.jar] });
    }
    this.draw();
  }

  private async finishRound() {
    this.done = true;
    const n = this.pours.length;
    const best = n <= this.par;
    const order = this.case.order !== undefined;
    this.noteText = order
      ? best
        ? `You filled the order in ${n} jars, the fewest for this order.`
        : `You filled the order in ${n} jars. Fewest for this order is ${this.par}.`
      : best
        ? `You matched it in ${n} jars, the fewest for this recipe.`
        : `You matched it in ${n} jars. Fewest for this recipe is ${this.par}.`;
    this.draw();
    sfx.bell(4, 0.28);
    await this.ctx.tw.wait(0.2);
    if (!this.ctx.alive) return;
    sfx.bell(7, 0.28);
    const line = order
      ? best
        ? 'mixing-room.order.best'
        : 'mixing-room.order.more-jars'
      : best
        ? 'mixing-room.best'
        : 'mixing-room.more-jars';
    await this.ctx.say(line, best ? { n: String(n) } : { n: String(n), par: String(this.par) });
    if (!this.ctx.alive) return;
    this.ctx.pet.cheer();
    this.ctx.finish(tally(this.score));
  }

  // Drawing.

  update() {}

  resize(view: View) {
    this.L = layout(view, this.case.jars.length);
    replace(this.backdrop, roomArt(view.w, view.h));
    this.draw();
  }

  private draw() {
    const hint = this.hint;
    const c = this.case;
    // The sample card.
    const sb = this.L.sample;
    const title = at(label('Sample', 26, ink), 0, -sb.h / 2 + 24);
    const sampleGlass = at(glass(swatchFor(c.pots, c.target)!, sb.h * 0.48), -sb.w * 0.25, 6);
    const recipe = at(countsRow(c.pots, c.target, 30), sb.w * 0.16, 6);
    const hear = at(label('Tap to hear', 22, swatch.purple.line, '500'), 0, sb.h / 2 - 20);
    position(
      this.sample,
      sb,
      slab(sb, swatch.white.light, swatch.purple.line),
      title,
      sampleGlass,
      recipe,
      hear,
    );

    // The vat: totals, meter and jar count.
    const vb = this.L.vat;
    const counts = totals(c, this.pours);
    const used = drops(c, this.pours);
    const vatParts: Container[] = [
      slab(vb, swatch.white.light, swatch.teal.line),
      at(
        label(`Vat · ${this.pours.length} ${this.pours.length === 1 ? 'jar' : 'jars'}`, 24, ink),
        0,
        -vb.h / 2 + 22,
      ),
      at(
        vatArt(
          swatchFor(c.pots, counts),
          c.limited ? used / c.capacity : Math.min(1, used / 12),
          vb.h * 0.42,
        ),
        -vb.w * 0.27,
        0,
      ),
      at(countsRow(c.pots, counts, 28), vb.w * 0.15, -4),
    ];
    if (this.meterEmpty) {
      this.ctx.tw.kill(this.meterEmpty.scale);
      this.meterEmpty = null;
    }
    if (c.limited) {
      const meter = meterArt(used, c.capacity, vb.w - 40);
      this.meterEmpty = meter.empty;
      const meterText =
        c.order !== undefined
          ? `Order: ${used} of ${c.order} drops`
          : `Room left ${room(c, this.pours)} of ${c.capacity}`;
      const meterLabel = at(label(meterText, 22, ink, '500'), 0, vb.h / 2 - 20);
      if (meterLabel.width > vb.w - 20) meterLabel.scale.set((vb.w - 20) / meterLabel.width);
      vatParts.push(at(meter.node, 0, vb.h / 2 - 46), meterLabel);
    }
    this.vat.position.set(vb.x, vb.y);
    replace(this.vat, ...vatParts);

    // The note.
    const nb = this.L.note;
    const t = label(this.noteText, 24, ink, '500');
    t.style.wordWrap = true;
    t.style.wordWrapWidth = nb.w - 24;
    if (t.height > nb.h - 10) t.scale.set((nb.h - 10) / t.height);
    this.note.position.set(nb.x, nb.y);
    replace(this.note, slab(nb, swatch.white.light, swatch.purple.line), t);

    // The jar shelf: a whole jar, or its labelled place once poured.
    this.L.jars.forEach((b, j) => {
      const spent = this.pours.includes(j);
      const jar = c.jars[j];
      const parts: Container[] = [
        slab(b, spent ? swatch.white.light : cream, spent ? swatch.white.line : swatch.brown.line),
      ];
      const glassH = Math.min(b.h * 0.56, b.w * 0.8);
      const gy = -b.h / 2 + 10 + glassH / 2;
      parts.push(spent ? at(silhouette(glassH), 0, gy) : at(glass(swatchFor(c.pots, jar)!, glassH), 0, gy));
      const letter = at(label(LETTERS[j], 32, ink), -b.w / 2 + 24, -b.h / 2 + 24);
      const row = at(countsRow(c.pots, jar, Math.min(26, b.w / (c.pots.length * 2.3))), 0, b.h / 2 - 28);
      if (spent) row.alpha = 0.4;
      parts.push(letter, row);
      if (hint?.kind === 'pour' && hint.jar === j) parts.push(ring(b));
      position(this.jars[j], b, ...parts);
    });

    // Undo, Empty, Check.
    this.buttons.forEach((ctl, i) => {
      const b = this.L.buttons[i];
      const off = (i < 2 && !this.pours.length) || this.done;
      ctl.node.alpha = off ? 0.55 : 1;
      const mark = (i === 0 && hint?.kind === 'undo') || (i === 2 && hint?.kind === 'check');
      position(
        ctl,
        b,
        finish({ w: b.w, h: b.h, corner: 18 }, [swatch.brown, swatch.white, swatch.green][i]),
        label(BUTTONS[i], 28),
        ...(mark ? [ring(b)] : []),
      );
    });
  }

  // The ghost finger and guided first play: the next step of a shortest finish, one tap at a time.

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.done) return null;
    const hint = hintFor(this.case, this.pours);
    if (hint.kind === 'check') return this.tap(this.buttons[2].node);
    if (hint.kind === 'undo') return this.tap(this.buttons[0].node);
    return this.tap(this.jars[hint.jar].node);
  }

  private tap(node: Container): TouchIntent {
    return { tap: { on: node, x: node.x, y: node.y }, pause: 0.45 };
  }

  destroy() {
    if (this.meterEmpty) {
      this.ctx.tw.kill(this.meterEmpty.scale);
      this.meterEmpty = null;
    }
    this.root.destroy({ children: true });
  }
}

export const create: GameModule['create'] = (ctx) => new Round(ctx);
