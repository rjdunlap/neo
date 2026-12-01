import { Container, Graphics, Rectangle } from 'pixi.js';
import { sunArt } from '../../art/jar';
import { swatch } from '../../art/palette';
import { sfx } from '../../audio/sfx';
import { entryId } from '../../content/journal';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { tile } from '../shared';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  cloudArt,
  CLOUD_DROPS,
  collectArt,
  drawTable,
  puddleArt,
  snowArt,
  solidArt,
  statesPictureArt,
  trayArt,
  vaporMark,
} from './art';
import {
  STATES_ASK,
  STATES_PICTURES,
  STATES_TABLE,
  STATES_TOOLS,
  statesLayout,
  statesNext,
  StatesRound,
  type StatesPicture,
  type StatesScene,
  type StatesTool,
} from './logic';

/** The cloud in the air, about 340 units across, so its tiny drops still read on a phone. */
const CLOUD_SCALE = 1.8;
/** The tray, puddle and ice on the table, drawn larger than the earlier levels' things. */
const SAMPLE_SCALE = 1.3;

/** What the table shows: a scene, or the ice a too-early snowflake previews. */
type Shown = StatesScene | 'ice';

/**
 * Level 8, Water changes form (docs/definitions/melt-and-freeze-states.md): one sample of water followed from a puddle into
 * the air, into a cloud of tiny drops, back into a puddle in the tray and into ice. The rules live in `StatesRound`; this
 * draws them. Every drawn part is posed from the scene alone (`pose`), so a turned screen redraws the same step without
 * repeating a line, a count or a reward.
 */
export class WaterStates implements Game {
  readonly round = new StatesRound();
  misses = 0;
  hints = 0;
  busy = false;
  hintLabel = 'Show a hint';
  private dead = false;
  private shown: Shown = 'puddle';
  private clock = 0;

  private readonly background = new Graphics();
  private readonly table = new Graphics();
  private readonly sample = new Container();
  private readonly tray = trayArt();
  private readonly puddle = puddleArt('ice', 150);
  private readonly ice = solidArt('ice', 120);
  private readonly air = new Container();
  private readonly vapor = new Container();
  private readonly cloud = cloudArt(CLOUD_SCALE);
  private readonly strip = new Container();
  private readonly cards: Record<StatesPicture, Container> = {
    cloud: new Container(),
    puddle: new Container(),
    ice: new Container(),
  };
  private readonly pictures = {} as Record<StatesPicture, Container>;
  private readonly arrows = new Graphics();
  private readonly ring = new Graphics();
  private readonly glow = new Graphics();
  private readonly buttons: Record<StatesTool, Container> = {
    sun: new Container(),
    snow: new Container(),
    collect: new Container(),
  };
  private readonly pulse: Record<StatesTool, number> = { sun: 0, snow: 0, collect: 0 };

  constructor(private readonly ctx: GameContext) {
    const stage = ctx.stage;
    stage.addChild(this.background, this.table);
    this.sample.addChild(this.tray, this.puddle, this.ice);
    stage.addChild(this.sample);
    this.air.addChild(this.vapor, this.cloud);
    stage.addChild(this.air);
    for (const p of STATES_PICTURES) {
      const card = this.cards[p];
      const pic = statesPictureArt(p);
      this.pictures[p] = pic;
      card.addChild(tile(130, 130), pic);
      this.strip.addChild(card);
    }
    this.strip.addChild(this.arrows, this.ring);
    this.strip.eventMode = 'none';
    stage.addChild(this.strip);
    const art: Record<StatesTool, () => Container> = { sun: sunArt, snow: snowArt, collect: collectArt };
    for (const tool of STATES_TOOLS) {
      const b = this.buttons[tool];
      const a = art[tool]();
      a.scale.set(1.15);
      b.addChild(tile(150, 150), a);
      b.hitArea = new Rectangle(-80, -80, 160, 160);
      onTap(b, () => this.tap(tool));
      stage.addChild(b);
    }
    this.glow.eventMode = 'none';
    stage.addChild(this.glow);
    this.resize(ctx.view);
  }

  /** The pause sheet's Show a hint: names the step and glows its tool, counted once per step. */
  askForHint() {
    this.cue(true);
  }

  start() {
    void this.ctx.instruct(STATES_ASK.puddle);
  }

  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** The ghost finger: the one tool that moves the water on, once the table is still. */
  autotouch(): TouchIntent | null {
    if (this.round.finished || this.busy) return null;
    const next = statesNext(this.round.scene);
    return next ? { tap: { on: this.buttons[next] } } : null;
  }

  // Taps ------------------------------------------------------------------------------------------

  private async tap(tool: StatesTool) {
    if (this.round.finished || this.dead) return;
    if (tool === 'collect' && !this.round.collectShown) return;
    // Touch-down feedback at once; the step itself waits for a still table.
    this.pulse[tool] = 1;
    if (this.busy) return;
    const before = this.round.scene as Exclude<StatesScene, 'done'>;
    if (STATES_TABLE[before][tool].kind === 'inert') return void sfx.tick();
    if (tool === 'sun') sfx.pop(7);
    else if (tool === 'snow') sfx.pluck(11);
    else sfx.pluck(9);
    const action = this.round.act(tool);
    this.sync();
    this.busy = true;
    this.poseTools();
    if (action.kind === 'accept') {
      await this.change(before, action.to);
      if (this.dead) return;
      this.shown = action.to;
      this.pose();
      this.busy = false;
      if (this.round.finished) return void this.end();
      this.poseTools();
      void this.ctx.instruct(STATES_ASK[this.round.scene as Exclude<StatesScene, 'done'>]);
      return;
    }
    if (action.kind !== 'preview') return void (this.busy = false);
    // A step out of order: show what the tool does, so the clue names something she saw, then put the table back.
    await this.change(before, action.shows);
    if (this.dead) return;
    sfx.boing();
    await Promise.all([this.ctx.say(action.line), this.ctx.tw.wait(1.2)]);
    if (this.dead) return;
    await this.change(action.shows, before);
    if (this.dead) return;
    this.shown = before;
    this.pose();
    this.busy = false;
    this.poseTools();
  }

  /** The glow on the next acting tool: from the pause sheet (it also names the step) or after two misses at a step. */
  private cue(spoken: boolean) {
    if (this.round.finished || this.dead) return;
    this.round.cue();
    this.sync();
    if (spoken) void this.ctx.say(STATES_ASK[this.round.scene as Exclude<StatesScene, 'done'>]);
  }

  private sync() {
    this.misses = this.round.misses;
    this.hints = this.round.hints;
  }

  // Animation ------------------------------------------------------------------------------------

  /** Animates the table from one picture to another; `pose` settles it exactly afterwards. */
  private async change(from: Shown, to: Shown) {
    const tw = this.ctx.tw;
    const fade = (o: Container, alpha: number, duration = 0.6) => tw.to(o, { alpha }, { duration });
    if ((from === 'puddle' || from === 'collected') && to === 'vapor') {
      // The puddle shrinks away into the air, and the air above it is marked.
      sfx.whoosh();
      await Promise.all([
        tw.to(this.puddle.scale, { x: 0.15, y: 0.15 }, { duration: 1.3, ease: ease.inOutSine }),
        fade(this.puddle, 0, 1.3),
      ]);
      await fade(this.vapor, 1, 0.4);
    } else if (from === 'vapor' && to === 'cloud') {
      sfx.sparkle();
      this.cloud.alpha = 0;
      this.cloud.scale.set(0.6);
      await Promise.all([
        fade(this.cloud, 1, 0.9),
        tw.to(this.cloud.scale, { x: 1, y: 1 }, { duration: 0.9, ease: ease.outQuad }),
        fade(this.vapor, 0, 0.9),
      ]);
    } else if (from === 'cloud' && to === 'vapor') {
      sfx.whoosh();
      await fade(this.cloud, 0, 0.9);
      await fade(this.vapor, 1, 0.4);
    } else if (from === 'vapor' && (to === 'puddle' || to === 'collected')) {
      await Promise.all([fade(this.vapor, 0, 0.3), this.puddleBack()]);
    } else if (from === 'cloud' && to === 'collected') {
      // The drops run down into the tray and join into a puddle.
      const fall = this.sample.y - this.air.y - 30;
      await Promise.all(
        this.cloud.children.map((d, i) =>
          tw.to(d, { y: fall }, { duration: 0.7, delay: 0.04 * i, ease: ease.inQuad }),
        ),
      );
      sfx.splash();
      this.cloud.alpha = 0;
      await this.puddleBack();
    } else if ((from === 'puddle' || from === 'collected') && (to === 'ice' || to === 'done')) {
      sfx.bell(9, 0.3);
      this.ice.alpha = 0;
      this.ice.scale.set(1, 0.2);
      await Promise.all([
        fade(this.puddle, 0, 0.8),
        fade(this.ice, 1, 0.5),
        tw.to(this.ice.scale, { y: 1 }, { duration: 0.8, ease: ease.outBack }),
      ]);
    } else if (from === 'ice' && to === 'puddle') {
      await Promise.all([fade(this.ice, 0, 0.6), this.puddleBack()]);
    }
  }

  private async puddleBack() {
    this.puddle.scale.set(0.3);
    await Promise.all([
      this.ctx.tw.to(this.puddle, { alpha: 1 }, { duration: 0.5 }),
      this.ctx.tw.to(this.puddle.scale, { x: 1, y: 1 }, { duration: 0.6, ease: ease.outQuad }),
    ]);
  }

  /** Draws the table, the air and the strip exactly as `shown` and the round say, with no animation. */
  private pose() {
    const s = this.shown;
    for (const o of [this.puddle, this.ice, this.cloud, this.vapor]) this.ctx.tw.kill(o);
    this.ctx.tw.kill(this.puddle.scale);
    this.ctx.tw.kill(this.ice.scale);
    this.ctx.tw.kill(this.cloud.scale);
    const wet = s === 'puddle' || s === 'collected';
    this.puddle.alpha = wet ? 1 : 0;
    this.puddle.scale.set(1);
    this.ice.alpha = s === 'ice' || s === 'done' ? 1 : 0;
    this.ice.scale.set(1);
    this.vapor.alpha = s === 'vapor' ? 1 : 0;
    this.cloud.alpha = s === 'cloud' ? 1 : 0;
    this.cloud.scale.set(1);
    this.cloud.children.forEach((d, i) => {
      this.ctx.tw.kill(d);
      d.position.set(CLOUD_DROPS[i][0] * CLOUD_SCALE, CLOUD_DROPS[i][1] * CLOUD_SCALE);
    });
    this.poseStrip();
    this.poseTools();
  }

  private poseStrip() {
    const target = this.round.target;
    for (const p of STATES_PICTURES) this.pictures[p].alpha = this.round.filled.has(p) ? 1 : 0.28;
    const g = this.ring.clear();
    if (!target || this.round.finished) return;
    const c = this.cards[target];
    const k = c.scale.x;
    g.roundRect(c.x - 76 * k, c.y - 76 * k, 152 * k, 156 * k, 24).stroke({
      width: 7,
      color: swatch.yellow.line,
    });
  }

  private poseTools() {
    const scene = this.round.scene;
    for (const tool of STATES_TOOLS) {
      const action = scene === 'done' ? 'inert' : STATES_TABLE[scene][tool].kind;
      const b = this.buttons[tool];
      b.visible = tool !== 'collect' || this.round.collectShown;
      b.alpha = action === 'inert' ? 0.4 : 1;
    }
    this.drawGlow();
  }

  private drawGlow() {
    const g = this.glow.clear();
    const next = statesNext(this.round.scene);
    if (!this.round.glow || !next || this.round.finished) return;
    const b = this.buttons[next];
    g.roundRect(b.x - 92, b.y - 92, 184, 184, 30).stroke({ width: 8, color: swatch.yellow.line });
  }

  // Round end and the pause sheet ----------------------------------------------------------------

  private async end() {
    this.drawGlow();
    this.poseStrip();
    await this.ctx.tw.wait(0.8);
    if (this.dead) return;
    this.ctx.pet.cheer();
    sfx.tada();
    await this.ctx.say('meltstates.done');
    if (this.dead) return;
    this.ctx.finish({
      misses: this.misses,
      hints: this.hints,
      discoveries: [entryId('melt-freeze', 'water-states')],
    });
  }

  /** Start again: back to the starting puddle with an empty strip; misses, hints and shown cues stay. */
  restart() {
    if (this.round.finished || this.busy) return;
    this.round.restart();
    this.shown = 'puddle';
    this.pose();
    this.start();
  }

  // Layout ----------------------------------------------------------------------------------------

  resize(v: View) {
    const L = statesLayout(v);
    this.background
      .clear()
      .rect(0, 0, v.w, v.h)
      .fill(swatch.teal.light)
      .rect(0, L.table.y + L.table.h - 20, v.w, v.h)
      .fill({ color: swatch.teal.fill, alpha: 0.18 });
    drawTable(this.table, L.table);
    this.sample.position.set(L.sample.x, L.sample.y);
    this.sample.scale.set(SAMPLE_SCALE);
    this.puddle.y = -6;
    this.ice.y = 4;
    this.air.position.set(L.air.x + L.air.w / 2, L.air.y + L.air.h / 2);
    // The vapor mark is redrawn to the air space's size inside the same container, so a fade in progress on it carries on.
    for (const old of this.vapor.removeChildren()) old.destroy({ children: true });
    const mark = vaporMark(L.air.w, L.air.h - 40);
    this.vapor.addChild(...mark.removeChildren());
    mark.destroy();
    this.vapor.position.set(-L.air.w / 2, -L.air.h / 2 + 40);
    STATES_PICTURES.forEach((p, i) => {
      const b = L.strip[i];
      this.cards[p].position.set(b.x + b.w / 2, b.y + b.h / 2);
      this.cards[p].scale.set(b.w / 130);
    });
    const a = this.arrows.clear();
    for (let i = 0; i < 2; i++) {
      const l = L.strip[i];
      const r = L.strip[i + 1];
      const y = l.y + l.h / 2;
      const x0 = l.x + l.w + 8;
      const x1 = r.x - 8;
      a.moveTo(x0, y)
        .lineTo(x1, y)
        .moveTo(x1 - 12, y - 12)
        .lineTo(x1, y)
        .lineTo(x1 - 12, y + 12);
    }
    a.stroke({ width: 6, color: swatch.teal.line, cap: 'round', join: 'round' });
    for (const tool of STATES_TOOLS) {
      const b = L.tools[tool];
      this.buttons[tool].position.set(b.x + b.w / 2, b.y + b.h / 2);
    }
    if (!this.busy) this.pose();
    else {
      this.poseStrip();
      this.drawGlow();
    }
  }

  update(dt: number) {
    this.clock += dt;
    this.glow.alpha = 0.6 + 0.4 * Math.sin(this.clock * 4);
    this.ring.alpha = 0.7 + 0.3 * Math.sin(this.clock * 3);
    // A container that has faded out is hidden, and shown again as it fades in: Pixi skips building a container first
    // drawn at alpha 0, so its alpha alone never brings it back.
    for (const o of [this.puddle, this.ice, this.cloud, this.vapor])
      o.visible = o.alpha > 0.001 || this.ctx.tw.busy(o);
    for (const tool of STATES_TOOLS) {
      const b = this.buttons[tool];
      if (this.pulse[tool] > 0) {
        this.pulse[tool] = Math.max(0, this.pulse[tool] - dt * 2.2);
        b.scale.set(1 + 0.14 * Math.sin(this.pulse[tool] * Math.PI));
      } else b.scale.set(1);
    }
  }

  destroy() {
    this.dead = true;
  }
}
