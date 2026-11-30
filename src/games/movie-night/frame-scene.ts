import { Container, Graphics, Rectangle, type FederatedPointerEvent } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { voice } from '../../audio/voice';
import { draggable, type DragHandle } from '../../engine/drag';
import { onTap } from '../../engine/input';
import type { View } from '../../engine/view';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  aimAt,
  clampFrame,
  COLS,
  FOOTPRINT,
  FrameRound,
  nextFrameRepair,
  resized,
  ROWS,
  sameFrame,
  type Frame,
  type FrameRequirement,
} from './frame';
import { cameraIcon, frameArt, gridLines, sizeIcon, viewfinder } from './frame-art';
import { CELL, frameLayout, type Box } from './layout';
import { clear, ShowControls } from './show';
import { Button } from './ui';

/** A shot is two seconds; its event peaks at 0.8 s. */
const SHOT = 2;

interface Playback {
  kind: 'watch' | 'premiere' | 'audition';
  slot: number;
  elapsed: number;
  lastFrame: number;
}

/**
 * Movie Night levels 6–7, "Point the camera" and "What they don't see": aim a Wide or Close frame over the scene (drag it,
 * or tap a cell), take a shot into each slot, and premiere the show for a friend. Rules are in `frame.ts`; this draws and
 * listens.
 */
export class Viewfinder implements Game {
  readonly round: FrameRound;
  readonly plan;
  readonly root = new Container();
  readonly background = new Graphics();
  readonly sceneLayer = new Container();
  readonly sceneArt = new Container();
  readonly grid = new Graphics();
  readonly finder = new Graphics();
  readonly target = new Graphics();
  /** Takes taps anywhere on the scene: the frame aims at the tapped cell. */
  readonly sceneHit = new Container();
  /** The live frame's own touch area, dragged to move it. */
  readonly handle = new Container();
  readonly slots: Button[] = [];
  readonly request = new Container();
  readonly screen = new Container();
  readonly screenFrame = new Graphics();
  readonly sizeButton: Button;
  readonly shootButton: Button;
  readonly watchButton: Button;
  readonly premiereButton: Button;
  readonly undoButton: Button;
  readonly removeButton: Button;
  readonly show: ShowControls;
  readonly drag: DragHandle;
  frame: Frame;
  selectedSlot: number | null = null;
  reaction: FrameRequirement | undefined;
  destroyed = false;
  finished = false;
  askForHint: () => void;
  private run: Playback | null = null;
  private boxes;
  private cancelled = false;
  private downCell: [number, number] | null = null;

  get busy() {
    return this.round.busy;
  }
  get misses() {
    return this.round.misses;
  }
  get hints() {
    return this.round.hints;
  }
  private readonly cancelDrag = () => {
    this.cancelled = true;
    if (!this.drag) return;
    if (this.drag.dragging) void this.drag.floatHome();
    // The brackets follow a dragging finger; a cancel puts them back on the frame a shot would take.
    this.drawFinder();
  };

  constructor(private readonly ctx: GameContext) {
    this.round = new FrameRound(ctx.level);
    this.plan = this.round.plan;
    this.frame = { ...this.plan.start };
    this.askForHint = () => this.help();
    this.boxes = frameLayout(ctx.view, this.plan.slots);
    ctx.stage.addChild(this.root);
    this.root.addChild(this.background, this.request, this.sceneLayer);
    onTap(this.background, () => {
      if (!this.busy && this.selectedSlot !== null) {
        this.selectedSlot = null;
        this.draw();
      }
    });
    this.sceneHit.hitArea = new Rectangle(0, 0, COLS * CELL, ROWS * CELL);
    onTap(this.sceneHit, (e) => this.tapCell(this.cellAt(e)));
    this.sceneLayer.addChild(this.sceneArt, this.grid, this.target, this.finder, this.sceneHit, this.handle);
    for (const o of [this.sceneArt, this.grid, this.target, this.finder]) o.eventMode = 'none';
    this.handle.eventMode = 'static';
    this.handle.on('pointerdown', (e: FederatedPointerEvent) => (this.downCell = this.cellAt(e)));
    this.drag = draggable(this.handle, ctx.tw, {
      keepGrab: true,
      lift: 0,
      onPick: () => {
        this.cancelled = false;
      },
      onMove: (x, y) => {
        this.drawFinder(clampFrame({ size: this.frame.size, x: x / CELL, y: y / CELL }));
      },
      onDrop: (x, y) => {
        if (!this.cancelled && !this.busy && !this.finished) {
          if (this.drag.tapped && this.downCell) this.aim(aimAt(this.frame.size, ...this.downCell));
          else if (!this.drag.tapped)
            this.aim(clampFrame({ size: this.frame.size, x: x / CELL, y: y / CELL }));
        }
        this.downCell = null;
        this.placeHandle();
        this.drawFinder();
        return true;
      },
    });
    for (let i = 0; i < this.plan.slots; i++) {
      const b = this.boxes.slots[i];
      const s = new Button(b.w, b.h, '', () => this.tapSlot(i));
      this.slots.push(s);
      this.root.addChild(s);
    }
    this.sizeButton = new Button(160, 100, 'Wide', () => this.toggleSize());
    this.shootButton = new Button(160, 100, 'Take shot', () => this.shoot());
    this.shootButton.face.addChild(cameraIcon());
    this.root.addChild(this.sizeButton, this.shootButton);
    this.show = new ShowControls(ctx, this.root, {
      watch: () => {
        if (this.run) this.stop();
        else this.play('watch');
      },
      premiere: () => {
        if (this.round.qualified) this.bow();
        else this.play('premiere');
      },
      undo: () => {
        if (!this.busy && this.round.undo()) {
          this.reaction = undefined;
          this.selectedSlot = null;
          void ctx.say('mn.undo');
          this.draw();
        }
      },
      remove: () => {
        if (!this.busy && this.selectedSlot !== null && this.round.remove(this.selectedSlot)) {
          this.reaction = undefined;
          this.selectedSlot = null;
          void ctx.say('mn.return');
          this.draw();
        }
      },
    });
    this.watchButton = this.show.watch;
    this.premiereButton = this.show.premiere;
    this.undoButton = this.show.undo;
    this.removeButton = this.show.remove;
    this.root.addChild(this.screenFrame, this.screen);
    this.screen.eventMode = this.screenFrame.eventMode = 'none';
    this.show.listenOutside(this.cancelDrag);
    this.resize(ctx.view);
  }

  start() {
    this.refreshEnabled();
    void this.ctx.instruct(this.plan.instruction, this.plan.instructionVars).then(() => {
      if (!this.destroyed) this.refreshEnabled();
    });
  }
  private cellAt(e: FederatedPointerEvent): [number, number] {
    const p = this.sceneLayer.toLocal(e.global);
    return [
      Math.max(0, Math.min(COLS - 1, Math.floor(p.x / CELL))),
      Math.max(0, Math.min(ROWS - 1, Math.floor(p.y / CELL))),
    ];
  }
  /** The slot a shot goes into: the selected one, else the first empty one. */
  get activeSlot(): number | null {
    if (this.selectedSlot !== null) return this.selectedSlot;
    const i = this.round.strip.findIndex((f) => f === null);
    return i < 0 ? null : i;
  }
  private get locked() {
    return this.busy || this.finished;
  }
  private aim(f: Frame) {
    if (this.locked) return;
    const moved = !sameFrame(f, this.frame);
    this.frame = f;
    this.placeHandle();
    if (moved) sfx.tick();
    this.drawFinder();
  }
  private tapCell([cx, cy]: [number, number]) {
    this.aim(aimAt(this.frame.size, cx, cy));
  }
  private toggleSize() {
    if (this.locked) return;
    const size = this.frame.size === 'wide' ? 'close' : 'wide';
    this.aim(resized(this.frame, size));
    void this.ctx.say('mn.size', { size: size === 'wide' ? 'Wide' : 'Close' });
    this.draw();
  }
  private shoot(slot = this.activeSlot) {
    if (this.locked || slot === null) return;
    if (this.round.shoot(slot, this.frame)) {
      sfx.snip();
      this.reaction = undefined;
      this.selectedSlot = null;
      this.draw();
    }
  }
  private tapSlot(i: number) {
    if (this.locked) return;
    const f = this.round.strip[i];
    if (!f || this.selectedSlot === i) this.shoot(i);
    else {
      // Selecting a shot brings its frame back onto the scene, to look at or re-shoot.
      this.selectedSlot = i;
      this.frame = { ...f };
      this.placeHandle();
      this.draw();
    }
  }
  private play(kind: Playback['kind'], slot = 0) {
    if (!this.round.begin(kind)) return;
    voice.stop();
    this.cancelDrag();
    const first = kind === 'audition' ? slot : this.round.strip.findIndex((s) => s !== null);
    this.run = { kind, slot: first, elapsed: 0, lastFrame: -1 };
    this.reaction = undefined;
    this.draw();
    this.drawScreen();
    if (kind !== 'audition') sfx.tick();
  }
  stop() {
    this.run = null;
    this.round.stop();
    this.draw();
  }
  private bow() {
    const result = this.round.bow();
    if (!result) return;
    this.finished = true;
    this.ctx.finish(result);
  }
  private help() {
    if (this.locked) return;
    const r = this.round.help();
    if (!r) {
      void this.ctx.say('mn.showFriends');
      return;
    }
    this.selectedSlot = null;
    this.frame = { ...r.frame };
    this.placeHandle();
    this.draw();
    // The shot just taken is auditioned; Stop, resize and destroy end it.
    this.play('audition', r.slot);
  }
  private refreshEnabled() {
    const locked = this.locked;
    this.drag.enabled = !locked;
    this.sceneHit.eventMode = this.handle.eventMode = locked ? 'none' : 'static';
    for (const s of this.slots) s.eventMode = locked ? 'none' : 'static';
    const canShoot = !locked && this.activeSlot !== null;
    this.sizeButton.eventMode = locked ? 'none' : 'static';
    this.shootButton.eventMode = canShoot ? 'static' : 'none';
    this.shootButton.alpha = canShoot ? 1 : 0.4;
    this.show.refresh({
      locked,
      running: !!this.run,
      empty: !this.round.strip.some(Boolean),
      full: this.round.strip.every(Boolean),
      qualified: this.round.qualified,
      canUndo: this.round.history.length > 0,
      selected: this.selectedSlot !== null,
    });
  }
  /** A frame's picture fitted into a box, centred on (0, 0). */
  private crop(f: Frame, w: number, h: number, t = 1.3) {
    const art = frameArt(this.plan.scene, f, t);
    const fw = FOOTPRINT[f.size].w * CELL,
      fh = FOOTPRINT[f.size].h * CELL;
    const s = Math.min(w / fw, h / fh);
    art.scale.set(s);
    art.position.set((-fw * s) / 2, (-fh * s) / 2);
    return art;
  }
  private draw() {
    this.slots.forEach((s, i) => {
      clear(s.face);
      const b = this.boxes.slots[i];
      const f = this.round.strip[i];
      if (f) s.face.addChild(this.crop(f, b.w - 16, b.h - 22));
      for (let dot = 0; dot <= i; dot++)
        s.face.addChild(new Graphics().circle((dot - i / 2) * 11, -b.h / 2 + 8, 3).fill(ink));
      s.visible = !this.run;
    });
    this.sizeButton.caption.text = this.frame.size === 'wide' ? 'Wide' : 'Close';
    clear(this.sizeButton.face);
    this.sizeButton.face.addChild(sizeIcon(this.frame.size));
    this.show.drawFaces(!!this.run, this.round.qualified);
    this.background.tint = this.run ? 0xbba8c4 : 0xffffff;
    this.screen.visible = this.screenFrame.visible = !!this.run;
    this.sceneLayer.visible = !this.run;
    for (const b of [this.sizeButton, this.shootButton]) b.visible = !this.run;
    this.drawFinder();
    this.drawRequest();
    this.refreshEnabled();
  }
  /** The live frame (or the one a finger is dragging), the selected slot, and after a second miss the next repair. */
  private drawFinder(live: Frame = this.frame) {
    viewfinder(this.finder, live);
    const hint =
      this.round.automaticHint && !this.round.qualified && !this.run
        ? nextFrameRepair(this.plan.level, this.round.strip)
        : undefined;
    this.target.clear();
    if (hint) {
      const f = hint.frame;
      this.target
        .roundRect(
          f.x * CELL + 10,
          f.y * CELL + 10,
          FOOTPRINT[f.size].w * CELL - 20,
          FOOTPRINT[f.size].h * CELL - 20,
          12,
        )
        .stroke({ color: swatch.yellow.line, width: 5, alpha: 0.9 });
    }
    const active = this.activeSlot;
    this.slots.forEach((s, i) => s.outline(i === active || hint?.slot === i));
    this.sizeButton.outline(!!hint && hint.frame.size !== this.frame.size);
    this.shootButton.outline(!!hint && sameFrame(hint.frame, this.frame) && hint.slot === active);
  }
  private drawRequest() {
    clear(this.request);
    const x = this.boxes.request.x,
      y = this.boxes.request.y;
    const reqs = this.plan.requirements;
    const step = reqs.length > 2 ? 100 : 120;
    reqs.forEach((r, i) => {
      const cx = x - 110 + i * step;
      const pic = this.crop(r.show, 76, 58);
      pic.x += cx;
      pic.y += y + 2;
      this.request.addChild(pic);
      // Duck kept out of the early shots: a cross over the picture says "not yet".
      if (r.line === 'mn.hideEarlyRequest')
        this.request.addChild(
          new Graphics()
            .moveTo(cx - 22, y - 20)
            .lineTo(cx + 22, y + 24)
            .moveTo(cx + 22, y - 20)
            .lineTo(cx - 22, y + 24)
            .stroke({ color: swatch.red.line, width: 6, cap: 'round' }),
        );
      if (this.reaction === r)
        this.request.addChild(
          new Graphics()
            .roundRect(cx - 44, y - 33, 88, 70, 10)
            .stroke({ color: swatch.yellow.line, width: 6 }),
        );
      if (i < reqs.length - 1) {
        const ax = cx + step / 2;
        this.request.addChild(
          new Graphics()
            .moveTo(ax - 7, y + 2)
            .lineTo(ax + 5, y + 2)
            .lineTo(ax - 1, y - 5)
            .moveTo(ax + 5, y + 2)
            .lineTo(ax - 1, y + 9)
            .stroke({ color: wood.line, width: 3 }),
        );
      }
    });
    this.show.drawAudience(this.request, x, y, this.round.qualified);
  }
  private drawScreen() {
    const run = this.run;
    if (!run) return;
    clear(this.screen);
    const f = this.round.strip[run.slot];
    if (!f) return;
    this.screen.addChild(this.crop(f, this.boxes.screen.w, this.boxes.screen.h, Math.max(0, run.elapsed)));
  }
  update(dt: number) {
    if (this.destroyed) return;
    for (const b of [...this.slots, this.sizeButton, this.watchButton])
      b.alpha = Math.min(1, b.alpha + dt * 3);
    const run = this.run;
    if (!run) return;
    run.elapsed += dt;
    const frame = Math.floor(run.elapsed * 15);
    if (frame !== run.lastFrame) {
      run.lastFrame = frame;
      this.drawScreen();
    }
    if (run.elapsed < SHOT) return;
    if (run.kind !== 'audition') {
      const next = this.round.strip.findIndex((s, i) => i > run.slot && s !== null);
      if (next >= 0) {
        run.slot = next;
        run.elapsed = 0;
        run.lastFrame = -1;
        sfx.tick();
        return;
      }
    }
    this.run = null;
    const result = this.round.complete();
    this.draw();
    if (result?.kind === 'premiere') {
      this.reaction = result.request;
      this.draw();
      if (result.ok) void this.ctx.say(this.plan.success, this.plan.successVars);
      else {
        if (this.round.failures >= 2) sfx.boing();
        void this.ctx.say(result.request!.line, result.request!.vars);
      }
    }
  }
  private placeHandle() {
    const f = this.frame;
    this.ctx.tw.kill(this.handle);
    this.handle.position.set(f.x * CELL, f.y * CELL);
    this.handle.hitArea = new Rectangle(0, 0, FOOTPRINT[f.size].w * CELL, FOOTPRINT[f.size].h * CELL);
    Object.assign(this.drag.home, { x: this.handle.x, y: this.handle.y });
  }
  resize(view: View) {
    this.cancelDrag();
    this.run = null;
    this.round.stop();
    this.boxes = frameLayout(view, this.plan.slots);
    const l = this.boxes;
    this.background.clear().rect(0, 0, view.w, view.h).fill(swatch.pink.light);
    this.background.hitArea = new Rectangle(0, 0, view.w, view.h);
    // The slots stay in reading order; arrows carry it without text.
    l.slots.forEach((b, i) => {
      if (i === l.slots.length - 1) return;
      const next = l.slots[i + 1];
      const g = this.background;
      if (Math.abs(next.y - b.y) < 1) {
        const ax = (b.x + next.x) / 2;
        g.moveTo(ax - 6, b.y)
          .lineTo(ax + 6, b.y)
          .lineTo(ax, b.y - 6)
          .moveTo(ax + 6, b.y)
          .lineTo(ax, b.y + 6)
          .stroke({ color: wood.line, width: 3 });
      } else {
        const ay = (b.y + next.y) / 2;
        g.moveTo(b.x, ay - 6)
          .lineTo(b.x, ay + 6)
          .lineTo(b.x - 6, ay)
          .moveTo(b.x, ay + 6)
          .lineTo(b.x + 6, ay)
          .stroke({ color: wood.line, width: 3 });
      }
    });
    const put = (obj: Container, b: Box) => obj.position.set(b.x, b.y);
    this.slots.forEach((s, i) => {
      s.size(l.slots[i].w, l.slots[i].h);
      put(s, l.slots[i]);
    });
    put(this.sizeButton, l.size);
    put(this.shootButton, l.shoot);
    this.show.place(l.controls);
    this.sceneLayer.position.set(l.scene.x - l.scene.w / 2, l.scene.y - l.scene.h / 2);
    clear(this.sceneArt);
    this.sceneArt.addChild(frameArt(this.plan.scene, null, 1));
    gridLines(this.grid.clear());
    this.screen.position.set(l.screen.x, l.screen.y);
    this.screenFrame
      .clear()
      .roundRect(
        l.screen.x - l.screen.w / 2 - 12,
        l.screen.y - l.screen.h / 2 - 12,
        l.screen.w + 24,
        l.screen.h + 24,
        20,
      )
      .fill(ink);
    this.placeHandle();
    this.draw();
  }
  showMove(): TouchIntent | null {
    return this.autotouch();
  }
  /** From any state: select the slot to fix, set the size, aim, then shoot; Premiere and Bow once the show is right. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished) return null;
    if (this.round.qualified) return { tap: { on: this.premiereButton } };
    const r = nextFrameRepair(this.plan.level, this.round.strip);
    if (!r) return { tap: { on: this.premiereButton } };
    const filled = this.round.strip[r.slot] !== null;
    if (filled && this.selectedSlot !== r.slot) return { tap: { on: this.slots[r.slot] } };
    if (this.frame.size !== r.frame.size) return { tap: { on: this.sizeButton } };
    if (!sameFrame(this.frame, r.frame)) {
      for (let cy = 0; cy < ROWS; cy++)
        for (let cx = 0; cx < COLS; cx++)
          if (sameFrame(aimAt(r.frame.size, cx, cy), r.frame))
            return { tap: { on: this.sceneHit, x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 } };
    }
    if (this.activeSlot === r.slot) return { tap: { on: this.shootButton } };
    return { tap: { on: this.slots[r.slot] } };
  }
  destroy() {
    this.destroyed = true;
    this.run = null;
    this.round.destroy();
    this.drag.destroy();
    this.show.destroy();
  }
}
