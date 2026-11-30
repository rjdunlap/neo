import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { cream, grass, ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  compatible,
  copy,
  doorAt,
  evaluate,
  isPlaza,
  parts,
  planks,
  PLANKS,
  closing,
  planFor,
  presentation,
  repair,
  Round,
  type Destination,
  type Part,
  type Reason,
  type Repair,
  type Result,
  type Visitor,
} from './logic';
import { layout, PLAZA_FRAME, type Box, type PlazaFrame } from './layout';

const names: Record<Part, string> = {
  gentle: 'Ramp',
  step: 'Step',
  narrow: 'Narrow door',
  wide: 'Wide door',
  small: 'Small',
  big: 'Big',
  rail: 'Rail',
  perch: 'Perch',
};
const lines: Record<Part, LineId> = {
  gentle: 'ww.partRamp',
  step: 'ww.partStep',
  narrow: 'ww.partNarrow',
  wide: 'ww.partWide',
  small: 'ww.partSmall',
  big: 'ww.partBig',
  rail: 'ww.partRail',
  perch: 'ww.partPerch',
};
const visitorNames: Record<Visitor, string> = {
  roly: 'Roly',
  bunny: 'Bunny',
  bear: 'Bear',
  teeter: 'Teeter',
  duck: 'Duck',
};
function label(text: string, y: number, size = 23) {
  const t = new Text({
    text,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: ink,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.y = y;
  t.eventMode = 'none';
  return t;
}
function partArt(part: Part, width = 112, rise = 44): Graphics {
  const g = new Graphics();
  g.eventMode = 'none';
  if (part === 'gentle')
    g.poly([-width / 2, rise / 2, width / 2, -rise / 2, width / 2, rise / 2])
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line, join: 'round' });
  else if (part === 'step')
    g.rect(-width / 2, -rise / 2, width, rise)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line });
  else if (part === 'small')
    g.rect(-width / 4, -9, width / 2, 18)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line })
      .moveTo(-width / 4 + 8, 9)
      .lineTo(-width / 4 + 8, rise)
      .moveTo(width / 4 - 8, 9)
      .lineTo(width / 4 - 8, rise)
      .stroke({ width: 5, color: wood.line });
  else if (part === 'big')
    g.rect(-width / 2, -14, width, 28)
      .fill(wood.fill)
      .stroke({ width: 5, color: wood.line })
      .moveTo(0, -14)
      .lineTo(0, 14)
      .moveTo(-width / 2 + 8, 14)
      .lineTo(-width / 2 + 8, rise)
      .moveTo(width / 2 - 8, 14)
      .lineTo(width / 2 - 8, rise)
      .stroke({ width: 5, color: wood.line });
  else if (part === 'rail')
    g.moveTo(-width / 2 + 6, rise / 2)
      .lineTo(-width / 2 + 6, -rise / 2)
      .moveTo(0, rise / 2)
      .lineTo(0, -rise / 4)
      .moveTo(width / 2 - 6, rise / 2)
      .lineTo(width / 2 - 6, -rise / 2)
      .moveTo(-width / 2, -rise / 2 + 4)
      .lineTo(width / 2, -rise / 2 - 4)
      .stroke({ width: 7, color: wood.line, cap: 'round' });
  else if (part === 'perch')
    g.rect(-width / 2, -6, width, 12)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line })
      .moveTo(-width / 4, 6)
      .lineTo(0, rise / 2)
      .stroke({ width: 6, color: wood.line, cap: 'round' })
      .circle(width / 2 - 10, -14, 7)
      .fill(wood.line);
  else {
    const aperture = part === 'wide' ? 96 : 50;
    g.roundRect(-60, -48, 120, 96, 12).fill(wood.fill).stroke({ width: 4, color: wood.line });
    g.rect(-aperture / 2, -38, aperture, 86).fill(ink);
  }
  return g;
}
/** The two plaza doors as small pictures: the house (a roof on a box) and the bandstand (a round roof on posts). */
function doorBadge(to: Destination, s = 1): Graphics {
  const g = new Graphics();
  g.eventMode = 'none';
  if (to === 'house')
    g.rect(-14 * s, -6 * s, 28 * s, 22 * s)
      .fill(swatch.yellow.light)
      .stroke({ width: 3, color: wood.line })
      .poly([-18 * s, -6 * s, 0, -20 * s, 18 * s, -6 * s])
      .fill(swatch.orange.fill)
      .stroke({ width: 3, color: wood.line, join: 'round' });
  else
    g.moveTo(-14 * s, -4 * s)
      .lineTo(-14 * s, 16 * s)
      .moveTo(14 * s, -4 * s)
      .lineTo(14 * s, 16 * s)
      .stroke({ width: 4, color: wood.line, cap: 'round' })
      .arc(0, -4 * s, 18 * s, Math.PI, 0)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line });
  return g;
}
/** One warm wood bar of the plank pile, or a dashed outline for a plank the pile does not have. */
function plank(g: Graphics, x: number, y: number, w: number, h: number, missing = false) {
  if (!missing) {
    g.roundRect(x, y, w, h, 3).fill(wood.fill).stroke({ width: 3, color: wood.line });
    return;
  }
  for (let d = 0; d < w; d += 14) g.moveTo(x + d, y).lineTo(x + Math.min(w, d + 8), y);
  for (let d = 0; d < w; d += 14) g.moveTo(x + d, y + h).lineTo(x + Math.min(w, d + 8), y + h);
  g.moveTo(x, y)
    .lineTo(x, y + h)
    .moveTo(x + w, y)
    .lineTo(x + w, y + h)
    .stroke({ width: 3, color: wood.line, alpha: 0.8 });
}
function visitor(kind: Visitor): Critter {
  const c = new Critter(
    kind === 'roly'
      ? { color: 'teal', ears: 'none', belly: true }
      : kind === 'teeter'
        ? CRITTERS.pig
        : CRITTERS[kind],
  );
  c.scale.set(
    kind === 'bear' ? 0.4 : kind === 'teeter' ? 0.22 : 0.29,
    kind === 'bear' ? 0.34 : kind === 'teeter' ? 0.22 : 0.29,
  );
  c.eventMode = 'none';
  return c;
}
class Pad extends Container {
  readonly face = new Container();
  readonly rim = new Graphics();
  constructor(
    readonly w: number,
    readonly h: number,
    text: string,
    fn: () => void,
    background = true,
  ) {
    super();
    const bg = new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 22)
      .fill(cream)
      .stroke({ width: 4, color: wood.line });
    bg.eventMode = 'none';
    bg.visible = background;
    this.addChild(bg, this.face, this.rim);
    this.rim.eventMode = 'none';
    if (text) this.face.addChild(label(text, 0));
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(this, () => {
      this.alpha = 0.72;
      fn();
    });
  }
  outline(on: boolean, color = swatch.yellow.fill) {
    this.rim.clear();
    if (on)
      this.rim
        .roundRect(-this.w / 2 + 3, -this.h / 2 + 3, this.w - 6, this.h - 6, 20)
        .stroke({ width: 7, color });
  }
}
export class WelcomeWays implements Game {
  readonly plan;
  readonly round;
  readonly root = new Container();
  readonly scenery = new Graphics();
  readonly boardArt = new Graphics();
  /** Plaza only: the plank pile under the bandstand deck, and its pulse when a Try is over the pile. */
  readonly pile = new Graphics();
  readonly pileRim = new Graphics();
  readonly slots: Pad[] = [];
  readonly trays = new Map<Part, Pad>();
  readonly handles: DragHandle[] = [];
  readonly visitors: Pad[] = [];
  readonly actors: Critter[] = [];
  readonly waves: Graphics[] = [];
  readonly tryButton: Pad;
  readonly undoButton: Pad;
  readonly removeButton: Pad;
  readonly hintButton: Pad;
  readonly choices: Part[];
  selectedPart: Part | null = null;
  selectedSocket: number | null = null;
  suggestion: Repair | null = null;
  stopSocket: number | null = null;
  busy = false;
  destroyed = false;
  finished = false;
  tries = 0;
  private cancelled = false;
  private run: {
    result: Result;
    snapshot: ReturnType<typeof copy>;
    elapsed: number;
    duration: number;
    end: number;
    phase: 'walk' | 'pause' | 'finish';
  } | null = null;
  private boxes: ReturnType<typeof layout>;
  private demonstrated = false;
  private lastTried = '';
  private clock = 0;
  constructor(private ctx: GameContext) {
    // Level 9 picks one of its three frozen cases; the pick is seeded, so a replayed round keeps its case.
    this.plan = planFor(ctx.level, ctx.level >= 9 ? ctx.rng.int(0, 2) : 0);
    this.round = new Round(this.plan);
    this.choices = presentation(this.plan, ctx.rng);
    this.boxes = this.layoutFor(ctx.view);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.scenery, this.boardArt, this.pile, this.pileRim);
    this.pile.eventMode = 'none';
    this.pileRim.eventMode = 'none';
    this.scenery.eventMode = 'static';
    this.scenery.hitArea = new Rectangle(0, 0, ctx.view.w, ctx.view.h);
    onTap(this.scenery, () => {
      if (!this.busy) {
        this.selectedPart = null;
        this.selectedSocket = null;
        this.draw();
      }
    });
    this.boxes.sockets.forEach((b, i) => {
      const slot = new Pad(b.w, b.h, '', () => this.tapSocket(i), false);
      this.slots.push(slot);
      this.root.addChild(slot);
    });
    for (const part of this.choices) {
      const size = this.boxes.tray[0].w,
        pad = new Pad(size, size, '', () => {});
      pad.removeAllListeners();
      const art = partArt(part, size - 32, size * 0.3);
      art.y = -12;
      pad.face.addChild(art, label(names[part], size * 0.354, 21));
      // Plaza: each part's cost as plank marks in its top-left corner.
      if (isPlaza(this.plan)) {
        const marks = new Graphics();
        marks.eventMode = 'none';
        for (let n = 0; n < PLANKS[part]; n++) plank(marks, -size / 2 + 10, -size / 2 + 10 + n * 9, 22, 6);
        pad.face.addChild(marks);
      }
      this.root.addChild(pad);
      this.trays.set(part, pad);
      const handle = draggable(pad, ctx.tw, {
        onPick: () => {
          this.cancelled = false;
          this.selectedPart = part;
          this.selectedSocket = null;
          void ctx.say(lines[part]);
          this.draw();
        },
        onDrop: (x, y) => {
          const cancelled = this.cancelled;
          this.cancelled = false;
          if (!cancelled && !this.busy && !this.destroyed) {
            const targets = this.boxes.sockets
              .map((b, socket) => ({ b, socket, d: Math.hypot(x - b.x, y - b.y) }))
              .filter(
                (t) =>
                  compatible(this.plan, t.socket, part) &&
                  Math.abs(x - t.b.x) <= t.b.w / 2 + 32 &&
                  Math.abs(y - t.b.y) <= t.b.h / 2 + 32,
              )
              .sort((a, b) => a.d - b.d);
            if (targets[0]) this.edit(targets[0].socket, part);
          }
          return false;
        },
      });
      this.handles.push(handle);
    }
    const plaza = isPlaza(this.plan);
    this.plan.visitors.forEach((kind, n) => {
      const to = kind === 'duck' ? undefined : this.plan.to?.[n];
      const size = this.boxes.visitors[0].w,
        card = new Pad(size, size, '', () => {
          if (this.busy) return;
          const body = ctx.say(
            kind === 'bear' && (this.plan.level === 5 || plaza) ? 'ww.bear5' : `ww.${kind}`,
          );
          if (to) void body.then(() => (this.destroyed ? undefined : ctx.say(`wwplaza.${to}`)));
        });
      const toy = visitor(kind);
      toy.position.set(0, size * 0.23);
      card.face.addChild(toy, label(visitorNames[kind], size * 0.4, 20));
      // Need pictograms remain visible without reading or colour: ramp, step+ramp, wide aperture, big landing, rail, perch.
      const needs: Part[] =
        kind === 'bear'
          ? this.plan.level === 5 || plaza
            ? ['big', 'wide']
            : ['wide']
          : kind === 'bunny'
            ? ['step', 'gentle']
            : kind === 'teeter'
              ? ['rail']
              : kind === 'duck'
                ? ['perch']
                : ['gentle'];
      needs.forEach((p, n) => {
        const need = partArt(p, 55, 22);
        need.scale.set(0.35);
        need.position.set(size * 0.31 - (needs.length - 1 - n) * (p === 'big' ? 40 : 23), -size * 0.3);
        card.face.addChild(need);
      });
      // Plaza: a picture of the friend's own door, over the card's top-left corner.
      if (to) {
        const badge = doorBadge(to, 1.25);
        badge.position.set(-size * 0.3, -size * 0.27);
        card.face.addChild(badge);
      }
      this.visitors.push(card);
      this.root.addChild(card);
      const actor = ctx.track(visitor(kind));
      this.actors.push(actor);
      this.root.addChild(actor);
      const wave = new Graphics()
        .moveTo(0, 0)
        .lineTo(12, -20)
        .stroke({ width: 9, color: actor.sw.line, cap: 'round' })
        .circle(12, -22, 8)
        .fill(actor.sw.fill);
      wave.eventMode = 'none';
      wave.visible = false;
      this.waves.push(wave);
      this.root.addChild(wave);
    });
    this.tryButton = new Pad(144, 144, 'Try  ▶', () => this.try());
    this.undoButton = new Pad(120, 120, '↶ Undo', () => {
      if (!this.busy) {
        this.round.undo();
        this.clearEvidence();
        this.draw();
        void ctx.say('ww.undo');
      }
    });
    this.removeButton = new Pad(120, 120, '− Out', () => {
      if (!this.busy && this.selectedSocket !== null) this.edit(this.selectedSocket, null);
    });
    this.hintButton = new Pad(120, 120, '', () => this.askForHint());
    this.hintButton.face.addChild(
      new Graphics()
        .circle(0, -18, 18)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: ink })
        .rect(-9, 0, 18, 10)
        .fill(ink),
      label('Show me', 34, 20),
    );
    this.root.addChild(this.tryButton, this.undoButton, this.removeButton, this.hintButton);
    this.ctx.listen(window, 'pointercancel', this.cancelDrag, true);
    this.ctx.listen(window, 'blur', this.cancelDrag);
    this.resize(ctx.view);
    this.draw();
  }
  private cancelDrag = () => {
    this.cancelled = true;
  };
  start() {
    if (isPlaza(this.plan)) {
      void this.ctx
        .instruct(this.plan.level === 9 ? 'wwplaza.nine' : 'wwplaza.eight')
        .then(() => (this.destroyed ? undefined : this.ctx.say('wwplaza.planks')));
      return;
    }
    void this.ctx.instruct(
      (['ww.one', 'ww.two', 'ww.three', 'ww.four', 'ww.five', 'ww.six', 'ww.seven'] as const)[
        this.plan.level - 1
      ],
    );
  }
  private layoutFor(view: View) {
    return layout(view, this.plan.rises, this.choices.length, this.plan.visitors.length, this.plan.level);
  }
  private editable(socket: number) {
    return this.plan.sockets[socket] !== 'door' || this.plan.doorEditable;
  }
  private clearEvidence() {
    this.suggestion = null;
    this.stopSocket = null;
    this.actors.forEach((a) => (a.visible = false));
    this.waves.forEach((a) => (a.visible = false));
  }
  private edit(socket: number, part: Part | null) {
    if (this.busy || this.destroyed) return;
    if (this.round.edit(socket, part)) {
      this.clearEvidence();
      sfx.pluck(3, 0.15);
    }
    this.selectedSocket = socket;
    this.selectedPart = null;
    this.draw();
  }
  private tapSocket(socket: number) {
    if (this.busy || this.destroyed) return;
    if (this.selectedPart && compatible(this.plan, socket, this.selectedPart))
      this.edit(socket, this.selectedPart);
    else {
      this.selectedSocket = socket;
      this.selectedPart = null;
      if (parts(this.round.design)[socket] && this.editable(socket)) void this.ctx.say('ww.remove');
      this.draw();
    }
  }
  hintLabel = 'Show me';
  askForHint() {
    if (this.busy || this.finished || this.destroyed) return;
    this.showSuggestion(this.round.help());
  }
  private showSuggestion(r: Repair | null) {
    this.suggestion = r;
    this.draw();
    if (r && isPlaza(this.plan)) {
      // The line is chosen by the change itself: a step anywhere on the plaza is the cheaper climb where nobody rolls,
      // a removal saves planks, and a small landing is enough where nobody is big.
      const was = parts(this.round.design)[r.socket];
      // A part to take out: select its socket so Out stands ready beside the glowing empty outline.
      if (!r.part) {
        this.selectedSocket = r.socket;
        this.draw();
      }
      void this.ctx.say(
        !r.part
          ? 'wwplaza.hintTakeOut'
          : r.part === 'step'
            ? 'wwplaza.hintCheaper'
            : r.part === 'small'
              ? 'wwplaza.hintSmall'
              : r.part === 'big'
                ? 'ww.hintBig'
                : r.part === 'rail'
                  ? 'ww.hintRail'
                  : r.part === 'perch'
                    ? 'ww.hintPerch'
                    : was === 'step'
                      ? 'ww.hintSwap'
                      : 'ww.hintRamp',
      );
      return;
    }
    const swap =
      r?.part === 'gentle' && this.plan.level >= 5 && parts(this.round.design)[r.socket] === 'step';
    void this.ctx.say(
      !r
        ? 'ww.ready'
        : swap
          ? 'ww.hintSwap'
          : ((
              {
                gentle: 'ww.hintRamp',
                big: 'ww.hintBig',
                rail: 'ww.hintRail',
                perch: 'ww.hintPerch',
              } as Partial<Record<Part, LineId>>
            )[r.part!] ?? 'ww.hintDoor'),
    );
  }
  try() {
    if (this.busy || this.finished || this.destroyed || this.handles.some((h) => h.dragging)) return;
    this.clearEvidence();
    this.selectedPart = null;
    this.selectedSocket = null;
    this.busy = true;
    this.tries++;
    void this.ctx.say('ww.try');
    this.handles.forEach((h) => (h.enabled = false));
    const snapshot = copy(this.round.design),
      result = evaluate(this.plan, snapshot);
    this.lastTried = parts(snapshot).join();
    // Over the pile, the planks are counted first and nobody walks.
    const count = !result.stop
      ? this.plan.visitors.length
      : result.stop.reason === 'overBudget'
        ? 0
        : result.arrived.length + 1;
    this.run = {
      snapshot,
      result,
      elapsed: 0,
      duration: Math.max(0.5, 1.6 * count),
      end: count,
      phase: 'walk',
    };
    this.draw();
    this.positionActors();
  }
  private positionActors() {
    const run = this.run;
    if (!run) return;
    const l = this.boxes,
      stop = run.result.stop,
      n = this.plan.visitors.length;
    this.actors.forEach((actor, i) => {
      const t = Math.max(0, Math.min(1, (run.elapsed - i * 1.6) / 1.6));
      actor.visible = i < run.end && run.elapsed >= i * 1.6;
      const stopped = !!stop && i === run.result.arrived.length;
      const kind = this.plan.visitors[i];
      const to = this.plan.to?.[i];
      const home = l.plaza
        ? {
            x: l.plaza.ox + PLAZA_FRAME.sockets[to === 'bandstand' ? 6 : 5].x + (i % 2 ? 22 : -22),
            y: l.doorBase - 30,
          }
        : { x: l.left + (n > 2 ? 845 + i * 55 : 875 + i * 75), y: l.doorBase - 62 };
      let x: number, y: number;
      if (kind === 'duck') {
        // Duck flies over the run; with no perch it circles above the side that needs one.
        const from = { x: l.sockets[0].x - 155, y: l.doorBase - 150 },
          to = stopped ? { x: l.sockets[stop!.socket].x, y: l.doorBase - 150 } : home;
        x = from.x + (to.x - from.x) * t;
        y = from.y + (to.y - from.y) * t + Math.sin(this.clock * 9) * 6;
        if (stopped && t === 1) {
          x += Math.cos(this.clock * 3) * 40;
          y += Math.sin(this.clock * 3) * 16;
        }
      } else if (l.plaza) ({ x, y } = this.plazaWalk(l.plaza, i, t, stopped ? stop!.socket : null));
      else if (this.plan.level === 5) ({ x, y } = this.switchback(t, stopped ? stop! : null));
      else {
        const start = l.sockets[0].x - 155;
        // Teeter climbs the first ramp and wobbles where the second begins.
        const end = !stopped
          ? l.left + 865 + i * 27
          : stop!.reason === 'needsRail'
            ? l.sockets[1].x - 70
            : l.sockets[stop!.socket].x - (stop!.socket === doorAt(this.plan) ? 65 : 75);
        x = start + (end - start) * t;
        let rise = 0;
        run.snapshot.rises.forEach((part, j) => {
          const left = l.sockets[j].x - 80;
          if (x >= left)
            rise += part === 'gentle' ? 44 * Math.min(1, (x - left) / 160) : part === 'step' ? 44 : 0;
        });
        y = l.ground - rise;
      }
      const motion =
        t > 0 && t < 1 && kind !== 'duck'
          ? kind === 'bunny'
            ? -Math.abs(Math.sin(t * Math.PI * 5)) * 24
            : Math.sin(t * Math.PI * 8) * 3
          : 0;
      const inWindow = t === 1 && !stopped;
      actor.position.set(inWindow ? home.x : x, inWindow ? home.y : y + motion);
      actor.rotation =
        kind === 'teeter' && actor.visible && !inWindow
          ? stopped && t === 1
            ? Math.sin(this.clock * 9) * 0.25
            : Math.sin(t * Math.PI * 10) * 0.08
          : 0;
      const wave = this.waves[i];
      wave.visible = actor.visible && inWindow;
      wave.position.set(actor.x + 28, actor.y - 30);
      wave.rotation = Math.sin(this.clock * 7) * 0.3;
    });
  }
  /**
   * The plaza: in under the bandstand deck, up the trunk, across the landing, then right up the house branch or back
   * left over the bridge and up the bandstand branch. A stopped friend walks only to where the blocking socket begins.
   */
  private plazaWalk(f: PlazaFrame, i: number, t: number, stopSocket: number | null) {
    const R = PLAZA_FRAME.R,
      at = (x: number, h: number) => ({ x: f.ox + x, y: f.ground - h });
    const to = this.plan.to?.[i] ?? 'house';
    // Each point, with the socket that begins there.
    const pts: { p: { x: number; y: number }; begins?: number }[] = [
      { p: at(40, 0) },
      { p: at(144, 0), begins: 0 },
      { p: at(264, R), begins: 1 },
      { p: at(384, 2 * R), begins: 2 },
      { p: at(444, 2 * R) },
      ...(to === 'house'
        ? [{ p: at(504, 2 * R), begins: 3 }, { p: at(624, 3 * R), begins: 5 }, { p: at(670, 3 * R) }]
        : [{ p: at(264, 2 * R), begins: 4 }, { p: at(144, 3 * R), begins: 6 }, { p: at(98, 3 * R) }]),
    ];
    // Teeter's rail stop sits on a side strip: Teeter wobbles where the second trunk ramp begins.
    const at2 = stopSocket !== null && stopSocket >= 7 ? 1 : stopSocket;
    const last =
      at2 === null
        ? pts.length - 1
        : Math.max(
            1,
            pts.findIndex((q) => q.begins === at2),
          );
    const legs = pts.slice(0, last + 1).map((q) => q.p);
    let total = 0;
    for (let k = 1; k < legs.length; k++)
      total += Math.hypot(legs[k].x - legs[k - 1].x, legs[k].y - legs[k - 1].y);
    let left = t * total;
    for (let k = 1; k < legs.length; k++) {
      const a = legs[k - 1],
        b = legs[k],
        d = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= d || k === legs.length - 1) {
        const q = d ? Math.min(1, left / d) : 1;
        return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q };
      }
      left -= d;
    }
    return legs[legs.length - 1];
  }
  /** Level 5: up the lower ramp, onto the landing, turn, up the upper ramp to the door. */
  private switchback(t: number, stop: { socket: number; reason: string } | null) {
    const l = this.boxes,
      [low, turn, up, door] = l.sockets,
      G = l.ground;
    const pts = [
      { x: low.x + 230, y: G },
      { x: low.x + 80, y: G },
      { x: low.x - 80, y: G - 100 },
      { x: turn.x + 30, y: G - 100 },
      { x: up.x - 80, y: G - 100 },
      { x: up.x + 80, y: G - 200 },
      { x: door.x - 40, y: G - 200 },
    ];
    // A stopped friend walks only to where the blocking socket begins; Bear walks onto the small landing.
    const last = !stop
      ? pts.length - 1
      : stop.socket === 1
        ? stop.reason === 'needsBig'
          ? 3
          : 2
        : [1, 3, 4, 6][stop.socket];
    const legs = pts.slice(0, last + 1);
    let total = 0;
    for (let k = 1; k < legs.length; k++)
      total += Math.hypot(legs[k].x - legs[k - 1].x, legs[k].y - legs[k - 1].y);
    let left = t * total;
    for (let k = 1; k < legs.length; k++) {
      const a = legs[k - 1],
        b = legs[k],
        d = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= d || k === legs.length - 1) {
        const f = d ? Math.min(1, left / d) : 1;
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
      left -= d;
    }
    return legs[legs.length - 1];
  }
  update(dt: number) {
    if (this.destroyed) return;
    this.clock += dt;
    for (const pad of [
      ...this.slots,
      ...this.trays.values(),
      ...this.visitors,
      this.tryButton,
      this.undoButton,
      this.removeButton,
      this.hintButton,
    ])
      pad.alpha = Math.min(1, pad.alpha + dt * 2);
    const pulse = 0.65 + 0.35 * Math.sin(this.clock * 5);
    if (this.suggestion) {
      this.slots[this.suggestion.socket].rim.alpha = pulse;
      if (this.suggestion.part) this.trays.get(this.suggestion.part)!.rim.alpha = pulse;
      else this.removeButton.rim.alpha = pulse;
    }
    if (this.stopSocket !== null && this.stopSocket >= 0) this.slots[this.stopSocket].rim.alpha = pulse;
    this.pileRim.alpha = pulse;
    const run = this.run;
    if (!run) return;
    if (run.phase === 'walk') {
      run.elapsed = Math.min(run.duration, run.elapsed + dt);
      this.positionActors();
      if (run.elapsed >= run.duration) {
        if (run.result.stop) {
          run.phase = 'pause';
          this.stopSocket = run.result.stop.socket;
          sfx.boing();
          this.draw();
          const reason = run.result.stop.reason;
          const sides = run.snapshot.sides ?? [],
            turn = this.plan.sockets[run.result.stop.socket] === 'turn';
          const line: LineId =
            reason === 'overBudget'
              ? 'wwplaza.over'
              : reason === 'gap' && turn
                ? 'ww.corner'
                : reason === 'needsPerch' && sides.every((x) => x === 'rail')
                  ? 'ww.perchRail'
                  : (
                      {
                        gap: 'ww.gap',
                        needsRamp: 'ww.ramp',
                        needsDoor: 'ww.door',
                        needsWide: 'ww.wide',
                        needsBig: 'ww.big',
                        needsRail: 'ww.rail',
                        needsPerch: 'ww.perch',
                      } as const satisfies Record<Exclude<Reason, 'overBudget'>, LineId>
                    )[reason];
          void this.ctx.say(line).then(() => {
            if (!this.destroyed && this.run === run) run.phase = 'finish';
          });
        } else {
          run.phase = 'pause';
          sfx.bell(7, 0.2);
          const kept = this.plan.level === 7 && run.snapshot.sides?.[0] === 'perch';
          // Level 9: one spoken comparison with the case's fewest planks; nothing waits on it or records it.
          const compare = closing(this.plan, run.snapshot);
          void this.ctx
            .say('ww.done')
            .then(() => (kept && !this.destroyed && this.run === run ? this.ctx.say('ww.kept') : undefined))
            .then(() => {
              // Said alongside the finish, never waited on.
              if (compare && !this.destroyed && this.run === run) void this.ctx.say(`wwplaza.${compare}`);
            })
            .then(() => {
              if (!this.destroyed && this.run === run) run.phase = 'finish';
            });
        }
      }
    }
    this.positionActors();
    if (run.phase === 'finish') {
      const outcome = this.round.complete(run.result);
      this.run = null;
      this.busy = false;
      this.handles.forEach((h) => (h.enabled = true));
      if (outcome.finish) {
        this.finished = true;
        this.ctx.finish({ misses: 0, hints: this.round.hints });
      } else {
        this.actors.forEach((a) => (a.visible = false));
        this.waves.forEach((a) => (a.visible = false));
        if (outcome.suggestion) this.showSuggestion(outcome.suggestion);
        this.draw();
      }
    }
  }
  private draw() {
    const l = this.boxes;
    if (l.plaza) {
      this.drawPlaza(l.plaza);
      return;
    }
    this.boardArt.clear();
    this.boardArt.eventMode = 'none';
    const ground = l.ground,
      doorBase = l.doorBase,
      five = this.plan.level === 5;
    this.boardArt
      .roundRect(l.left + 690, doorBase - 182, 315, 182, 14)
      .fill(swatch.yellow.light)
      .stroke({ width: 5, color: wood.line });
    this.boardArt
      .roundRect(l.left + 810, doorBase - 175, 190, 105, 10)
      .fill(swatch.blue.fill)
      .stroke({ width: 5, color: wood.line });
    this.boardArt
      .poly([l.left + 670, doorBase - 180, l.left + 845, doorBase - 265, l.left + 1020, doorBase - 180])
      .fill(swatch.orange.fill)
      .stroke({ width: 5, color: wood.line });
    // The frame stays at the final height; a landing connects the last rise to it.
    const lastRise = this.plan.sockets.lastIndexOf('rise'),
      end = l.sockets[lastRise].x + 80;
    this.boardArt.rect(end, doorBase, l.left + 950 - end, 12).fill(wood.fill);
    // Level 5: the pond fills the ground below the landing, so the path turns.
    if (five)
      this.boardArt
        .ellipse(l.sockets[1].x + 20, ground + 14, 190, 24)
        .fill(swatch.blue.fill)
        .stroke({ width: 4, color: swatch.blue.line })
        .rect(l.sockets[1].x + 80, l.sockets[1].y, 80, 14)
        .fill(wood.fill)
        .stroke({ width: 4, color: wood.line });
    let rise = -1;
    this.slots.forEach((slot, i) => {
      for (const c of slot.face.removeChildren()) c.destroy();
      const part = parts(this.round.design)[i],
        kind = this.plan.sockets[i];
      const area = (x: number, y: number, w: number, h: number) => {
        const a = new Graphics()
          .rect(x, y, w, h)
          .fill({ color: swatch.blue.light, alpha: 0.35 })
          .stroke({ width: 2, color: swatch.blue.line });
        a.eventMode = 'none';
        slot.face.addChild(a);
      };
      if (kind === 'rise' && five) {
        // Each switchback ramp climbs 100 across its 160 × 100 socket: the lower one to the left, the upper one to the right.
        rise++;
        area(-80, -50, 160, 100);
        if (part) {
          const g = new Graphics();
          g.eventMode = 'none';
          if (part === 'gentle') g.poly([-80, 50, 80, -50, 80, 50]);
          else g.rect(-80, 0, 80, 50).rect(0, -50, 80, 100);
          g.fill(wood.fill).stroke({ width: 5, color: wood.line, join: 'round' });
          g.scale.x = rise === 0 ? -1 : 1;
          slot.face.addChild(g);
        } else slot.face.addChild(label('+', 0, 38));
      } else if (kind === 'rise') {
        // Remove the flat card fill: wood geometry itself carries the rise; dotted cells show the footprint.
        rise++;
        const y = ground - 44 * rise - slot.y;
        area(-80, y - 88, 160, 88);
        if (part) {
          const art = partArt(part, 160, 44);
          art.y = y - 22;
          slot.face.addChild(art);
        } else slot.face.addChild(label('+', y - 38, 38));
      } else if (kind === 'turn') {
        // A fixed deck joins both ramp tops to the socket's right edge; the landing fills one cell, or both when big.
        area(-80, -80, 160, 160);
        if (part) {
          const g = new Graphics();
          g.eventMode = 'none';
          const x0 = part === 'big' ? -80 : 0,
            deep = part === 'big' ? 30 : 16;
          g.rect(x0, 0, 80 - x0, deep)
            .fill(wood.fill)
            .stroke({ width: 5, color: wood.line });
          if (part === 'big') g.moveTo(0, 0).lineTo(0, deep).stroke({ width: 3, color: wood.line });
          g.moveTo(x0 + 12, deep)
            .lineTo(x0 + 12, 100)
            .moveTo(68, deep)
            .lineTo(68, 100)
            .stroke({ width: 6, color: wood.line });
          slot.face.addChild(g);
        } else slot.face.addChild(label('+', -30, 38));
      } else if (kind === 'door') {
        const y = doorBase - slot.y;
        const frame = new Graphics()
          .roundRect(-64, y - 128, 128, 128, 10)
          .fill(wood.light)
          .stroke({ width: 4, color: wood.line });
        frame.eventMode = 'none';
        slot.face.addChild(frame);
        if (part) {
          const opening = new Graphics()
            .rect(part === 'wide' ? -55 : -25, y - 120, part === 'wide' ? 110 : 50, 120)
            .fill(ink);
          opening.eventMode = 'none';
          slot.face.addChild(opening);
        } else slot.face.addChild(label('+', y - 60, 38));
      } else {
        // A side strip runs along the whole ramp run: a rail along it, or a perch at its door end.
        area(-160, -50, 320, 100);
        if (part === 'rail') {
          const art = partArt('rail', 300, 60);
          slot.face.addChild(art);
        } else if (part === 'perch') {
          const art = partArt('perch', 90, 50);
          art.x = 105;
          slot.face.addChild(art);
        } else slot.face.addChild(label('+', 0, 38));
      }
      slot.outline(
        (this.plan.level === 1 && i === 0 && !this.round.design.rises[0]) ||
          this.selectedSocket === i ||
          this.suggestion?.socket === i ||
          this.stopSocket === i,
        this.stopSocket === i ? swatch.orange.fill : swatch.yellow.fill,
      );
      slot.alpha = this.selectedPart && !compatible(this.plan, i, this.selectedPart) ? 0.5 : 1;
      if (this.selectedPart && compatible(this.plan, i, this.selectedPart))
        slot.outline(true, swatch.teal.line);
    });
    for (const [part, pad] of this.trays)
      pad.outline(this.selectedPart === part || this.suggestion?.part === part);
    this.removeButton.visible =
      this.selectedSocket !== null &&
      !!parts(this.round.design)[this.selectedSocket] &&
      this.editable(this.selectedSocket);
    this.undoButton.visible = !!this.round.previous;
  }
  /** Levels 8–9: the plaza's fixed decks and buildings, its sockets (with level 9's side strips), and the plank pile. */
  private drawPlaza(f: PlazaFrame) {
    const R = PLAZA_FRAME.R,
      X = (x: number) => f.ox + x,
      Y = (h: number) => f.ground - h,
      line = { width: 5, color: wood.line, join: 'round' as const };
    const g = this.boardArt.clear();
    g.eventMode = 'none';
    // Supports under the second trunk rise, the landing and the house branch; the house on its deck.
    g.rect(X(264), Y(R), 120, R).fill(wood.light).stroke({ width: 4, color: wood.line });
    g.rect(X(504), Y(2 * R), 120, 2 * R)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line });
    for (const x of [396, 492]) g.moveTo(X(x), Y(2 * R)).lineTo(X(x), Y(0));
    g.stroke({ width: 8, color: wood.line, cap: 'round' });
    g.rect(X(624), Y(3 * R), 136, 3 * R)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line });
    g.rect(X(616), Y(360), 144, 150).fill(swatch.yellow.light).stroke(line);
    g.poly([X(608), Y(360), X(688), Y(430), X(766), Y(360)])
      .fill(swatch.orange.fill)
      .stroke(line);
    // The bridge back over the second trunk rise, and the bandstand branch's posts.
    g.rect(X(264), Y(2 * R), 120, 12)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    for (const [x, h] of [
      [274, 2 * R],
      [156, 3 * R],
      [250, 2 * R],
    ])
      g.moveTo(X(x), Y(h)).lineTo(X(x), Y(x < 264 ? 0 : R));
    g.stroke({ width: 6, color: wood.line, cap: 'round' });
    // The bandstand on its deck: posts and a round roof, raised over the plank pile.
    g.rect(X(18), Y(3 * R), 132, 14)
      .fill(wood.fill)
      .stroke({ width: 4, color: wood.line });
    for (const x of [24, 144]) g.moveTo(X(x), Y(3 * R) + 14).lineTo(X(x), Y(0));
    for (const x of [24, 144]) g.moveTo(X(x), Y(3 * R)).lineTo(X(x), Y(360));
    g.stroke({ width: 7, color: wood.line, cap: 'round' });
    g.arc(X(84), Y(360), 78, Math.PI, 0)
      .closePath()
      .fill(swatch.red.fill)
      .stroke({ width: 5, color: swatch.red.line });
    // The pile: what is left stands as warm planks; planks a design needs beyond it show as dashed outlines.
    const p = this.pile.clear(),
      budget = this.plan.budget ?? 0,
      cost = planks(this.round.design),
      left = Math.max(0, budget - cost),
      missing = Math.max(0, cost - budget);
    for (let n = 0; n < left + missing; n++) plank(p, X(36), Y(13 * (n + 1)), 96, 10, n >= left);
    this.pileRim.clear();
    if (this.stopSocket === -1)
      this.pileRim
        .roundRect(X(26), Y(Math.max(budget, cost) * 13 + 14), 116, Math.max(budget, cost) * 13 + 18, 10)
        .stroke({ width: 7, color: swatch.orange.fill });
    const values = parts(this.round.design);
    const rises: Record<number, { base: number; dir: 1 | -1 }> = {
      0: { base: 0, dir: 1 },
      1: { base: R, dir: 1 },
      3: { base: 2 * R, dir: 1 },
      4: { base: 2 * R, dir: -1 },
    };
    this.slots.forEach((slot, i) => {
      for (const c of slot.face.removeChildren()) c.destroy();
      const part = values[i],
        kind = this.plan.sockets[i],
        hy = (h: number) => Y(h) - slot.y,
        art = new Graphics();
      art.eventMode = 'none';
      slot.face.addChild(art);
      if (kind !== 'door')
        art
          .rect(-slot.w / 2 + 4, -slot.h / 2 + 4, slot.w - 8, slot.h - 8)
          .fill({ color: swatch.blue.light, alpha: 0.3 })
          .stroke({ width: 2, color: swatch.blue.line });
      if (kind === 'rise') {
        const { base, dir } = rises[i];
        if (part === 'gentle')
          art
            .poly([-60 * dir, hy(base), 60 * dir, hy(base + R), 60 * dir, hy(base)])
            .fill(wood.fill)
            .stroke(line);
        else if (part === 'step')
          art
            .rect(-60, hy(base + R), 120, R)
            .fill(wood.fill)
            .stroke(line);
        else slot.face.addChild(label('+', hy(base + R / 2) - 4, 38));
      } else if (kind === 'turn') {
        if (part === 'big')
          art
            .rect(-70, hy(2 * R), 140, 28)
            .fill(wood.fill)
            .stroke(line)
            .moveTo(0, hy(2 * R))
            .lineTo(0, hy(2 * R) + 28)
            .stroke({ width: 3, color: wood.line });
        else if (part === 'small')
          art
            .rect(-60, hy(2 * R), 120, 10)
            .fill(wood.fill)
            .stroke(line);
        else slot.face.addChild(label('+', hy(2 * R) - 26, 38));
      } else if (kind === 'near' || kind === 'far') {
        // Level 9: a side strip beside the trunk, as at 6–7: a rail along it, or a perch at its door end.
        if (part === 'rail') slot.face.addChild(partArt('rail', 196, 60));
        else if (part === 'perch') {
          const perch = partArt('perch', 90, 50);
          perch.x = 56;
          slot.face.addChild(perch);
        } else slot.face.addChild(label('+', 0, 38));
      } else {
        const y = hy(3 * R);
        art
          .roundRect(-56, y - 128, 112, 128, 10)
          .fill(wood.light)
          .stroke({ width: 4, color: wood.line });
        const w = part === 'wide' ? 96 : 46;
        art.rect(-w / 2, y - 118, w, 118).fill(ink);
      }
      slot.outline(
        this.selectedSocket === i || this.suggestion?.socket === i || this.stopSocket === i,
        this.stopSocket === i ? swatch.orange.fill : swatch.yellow.fill,
      );
      const fits = !!this.selectedPart && compatible(this.plan, i, this.selectedPart);
      slot.alpha = this.selectedPart && !fits ? 0.5 : 1;
      if (fits) slot.outline(true, swatch.teal.line);
    });
    for (const [part, pad] of this.trays)
      pad.outline(this.selectedPart === part || this.suggestion?.part === part);
    this.removeButton.visible =
      this.selectedSocket !== null && !!values[this.selectedSocket] && this.editable(this.selectedSocket);
    this.removeButton.outline(!!this.suggestion && !this.suggestion.part);
    this.undoButton.visible = !!this.round.previous;
  }
  resize(view: View) {
    // End a held drag without applying it; its old parent coordinates no longer describe a drop.
    this.cancelled = true;
    this.boxes = this.layoutFor(view);
    const l = this.boxes;
    this.scenery
      .clear()
      .rect(0, 0, view.w, view.h)
      .fill(swatch.blue.light)
      .rect(0, l.boardY + 82, view.w, view.h - l.boardY - 82)
      .fill(grass);
    this.scenery.hitArea = new Rectangle(0, 0, view.w, view.h);
    const place = (obj: Container, b: Box) => obj.position.set(b.x, b.y);
    this.slots.forEach((s, i) => place(s, l.sockets[i]));
    this.choices.forEach((part, i) => {
      const pad = this.trays.get(part)!;
      this.ctx.tw.kill(pad);
      place(pad, l.tray[i]);
      Object.assign(this.handles[i].home, { x: pad.x, y: pad.y });
    });
    this.visitors.forEach((c, i) => place(c, l.visitors[i]));
    place(this.tryButton, l.try);
    place(this.undoButton, l.undo);
    place(this.removeButton, l.remove);
    place(this.hintButton, l.help);
    this.draw();
    this.positionActors();
  }
  /** Guided first play points at the bot's next move: `autotouch` here only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.destroyed) return null;
    if (this.ctx.demo && !this.demonstrated && (this.plan.level === 3 || this.plan.level === 4)) {
      if (this.tries === 0) {
        const target =
          this.plan.level === 3
            ? { socket: 0, part: 'step' as const }
            : repair(this.plan, { ...this.round.design, door: 'wide' });
        if (target && parts(this.round.design)[target.socket] !== target.part) return this.botPlace(target);
        return { tap: { on: this.tryButton } };
      }
      this.demonstrated = true;
    }
    const next = repair(this.plan, this.round.design);
    // Levels 5–7 demonstrate the evidence: Try before each landing or side part (and first, at 7), so a friend shows why.
    if (
      this.ctx.demo &&
      this.plan.level >= 5 &&
      next &&
      this.selectedPart !== next.part &&
      this.lastTried !== parts(this.round.design).join() &&
      (this.plan.sockets[next.socket] !== 'rise' || (this.plan.level === 7 && this.tries === 0))
    )
      return { tap: { on: this.tryButton } };
    return next ? this.botPlace(next) : { tap: { on: this.tryButton } };
  }
  private botPlace(r: Repair): TouchIntent {
    // A part to take out: select its socket, then Out.
    if (!r.part)
      return this.selectedSocket === r.socket && !this.selectedPart
        ? { tap: { on: this.removeButton } }
        : { tap: { on: this.slots[r.socket] } };
    return this.selectedPart === r.part
      ? { tap: { on: this.slots[r.socket] } }
      : { tap: { on: this.trays.get(r.part)! } };
  }
  destroy() {
    this.destroyed = true;
    this.run = null;
    this.handles.forEach((h) => h.destroy());
    this.actors.forEach((a) => this.ctx.untrack(a));
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WelcomeWays(ctx);
