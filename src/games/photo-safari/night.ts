import { Circle, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch } from '../../art/palette';
import { Backdrop, type BackdropStyle } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { Rng } from '../../engine/random';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import { drawMoon, SKY, SKY_EDGE, STAR } from '../moon-window/art';
import type { Game, GameContext, TouchIntent } from '../types';
import {
  MOON_STOP,
  nightAsk,
  nightMoon,
  nightRounds,
  planFor,
  SKY_R,
  SKY_TOUCH_R,
  SKY_WORDS,
  skyPositions,
  type MoonLook,
  type NightRound,
  type SafariPlan,
  type SkyThing,
} from './logic';

/*
 * Photo Safari level 18, Night Safari (docs/definitions/night-safari.md): the scene. The rules (which rounds, where each
 * thing hangs, what each is called) live in logic.ts; this draws the night meadow and plays level 2's ask, snap and album.
 */

const NIGHT_SKY: BackdropStyle = {
  sky: [SKY, SKY_EDGE],
  hills: [0x34477a, 0x2b3c68, 0x24335a],
  horizon: 0.7,
  seed: 18,
};
const CLOUD = { fill: 0x8e9cc6, line: 0x5f6c98 };
const STAR_LINE = swatch.yellow.line;
const DIM = { fill: 0xd8d2b4, line: 0xa39c7c };
const GLOW = 0xfff3a0;

/** A five-pointed paper star with its crayon outline, centred on (0, 0). */
function starShape(g: Graphics, outer: number, fill: number, line: number) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? outer * 0.46 : outer;
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return g.poly(pts, true).fill(fill).stroke({ width: 5, color: line, join: 'round' });
}

/** A grey-blue paper cloud: the puffs' outline first, then their fill over it, so only the outside edge shows. */
function cloudShape(g: Graphics) {
  const puffs: [number, number, number][] = [
    [-42, 10, 34],
    [0, -6, 44],
    [42, 8, 34],
    [-18, 22, 30],
    [20, 24, 30],
  ];
  for (const [x, y, r] of puffs) g.circle(x, y, r + 3).fill(CLOUD.line);
  for (const [x, y, r] of puffs) g.circle(x, y, r).fill(CLOUD.fill);
  g.ellipse(-8, -18, 18, 8).fill({ color: 0xffffff, alpha: 0.18 });
  return g;
}

/** One tappable thing in the sky. */
class SkyNode extends Container {
  /** The hint glow after two misses. */
  readonly hint = new Graphics().circle(0, 0, SKY_R + 18).fill({ color: GLOW, alpha: 0.85 });
  /** What the photo shows (the art without the hint). */
  readonly art = new Container();
  private readonly halo = new Graphics();
  private readonly body = new Graphics();
  wobble = 0;

  constructor(
    readonly thing: SkyThing,
    moon: MoonLook,
    tap: () => void,
  ) {
    super();
    this.hint.visible = false;
    if (thing === 'moon') {
      this.halo.circle(0, 0, SKY_R + 14).fill({ color: 0xfff3c4, alpha: 0.16 });
      drawMoon(this.body, MOON_STOP[moon], SKY_R - 6);
    } else if (thing === 'cloud') {
      cloudShape(this.body);
    } else if (thing === 'star') {
      this.halo.circle(0, 0, SKY_R + 22).fill({ color: GLOW, alpha: 0.22 });
      this.halo.circle(0, 0, SKY_R - 4).fill({ color: GLOW, alpha: 0.22 });
      starShape(this.body, SKY_R - 6, STAR, STAR_LINE);
    } else {
      // The dim star: the same shape about two-thirds the size, with a fainter ring.
      this.halo.circle(0, 0, (SKY_R - 6) * 0.67 + 10).fill({ color: GLOW, alpha: 0.1 });
      starShape(this.body, (SKY_R - 6) * 0.67, DIM.fill, DIM.line);
    }
    this.art.addChild(this.halo, this.body);
    this.addChild(this.hint, this.art);
    this.hitArea = new Circle(0, 0, SKY_TOUCH_R);
    onTap(this, tap, { cooldown: 300 });
  }

  update(dt: number, clock: number) {
    if (this.hint.visible) this.hint.alpha = 0.55 + 0.4 * Math.sin(clock * 6);
    // The bright star twinkles: a slow pulse.
    if (this.thing === 'star') this.art.scale.set(1 + 0.06 * Math.sin(clock * 2.4));
    this.wobble = Math.max(0, this.wobble - dt);
    this.art.rotation = this.wobble > 0 ? 0.22 * Math.sin(this.wobble * 40) * (this.wobble / 0.5) : 0;
  }
}

export class NightSafari implements Game {
  readonly plan: SafariPlan;
  readonly rounds: NightRound[];
  readonly moon: MoonLook;
  round = 0;
  photos = 0;
  misses = 0;
  hints = 0;
  busy = true;
  finished = false;
  /** The next round's ask, waiting behind the last photo's "Click!". */
  unasked = false;
  nodes: SkyNode[] = [];
  private askGen = 0;
  private missGen = 0;
  private wrongs = 0;
  private clock = 0;
  private view: View;
  private destroyed = false;
  private readonly backdrop: Backdrop;
  private readonly specks = new Graphics();
  private readonly sleepers = new Container();
  private readonly sky = new Container();
  private readonly album = new Container();
  private readonly flash = new Graphics();
  private readonly textures: Texture[] = [];

  constructor(private readonly ctx: GameContext) {
    this.view = ctx.view;
    this.plan = planFor(ctx.level);
    this.rounds = nightRounds(ctx.rng);
    this.moon = nightMoon(ctx.rng);
    this.backdrop = new Backdrop(NIGHT_SKY, ctx.view);
    // The meadow friends sleep on the hills: scenery, never tappable.
    for (const animal of ['cat', 'bunny', 'bear'] as const) {
      const c = new Critter(CRITTERS[animal]);
      c.setMood('sleepy');
      c.alive = false;
      c.scale.set(0.3);
      this.sleepers.addChild(c);
    }
    this.flash.alpha = 0;
    for (const layer of [this.specks, this.sleepers, this.album, this.flash]) layer.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.specks, this.sleepers, this.sky, this.album, this.flash);
    this.resize(ctx.view);
  }

  get current(): NightRound | undefined {
    return this.rounds[this.round];
  }

  start() {
    void this.nextRound();
  }

  /** Hangs the round's three things in the sky, then asks (after the last photo's lines, if they are still playing). */
  private async nextRound(said?: Promise<void>) {
    for (const n of this.nodes) n.destroy({ children: true });
    this.nodes = [];
    this.wrongs = 0;
    const r = this.current;
    if (!r) return void this.finale();
    this.nodes = r.things.map((t, i) => new SkyNode(t, this.moon, () => this.tap(i)));
    this.sky.addChild(...this.nodes);
    this.layoutSky();
    for (const n of this.nodes) {
      n.alpha = 0;
      void this.ctx.tw.to(n, { alpha: 1 }, { duration: 0.35 });
    }
    await this.ctx.tw.wait(0.35);
    if (this.destroyed) return;
    this.busy = false;
    if (!said) return this.ask();
    this.unasked = true;
    const gen = ++this.askGen;
    void said.then(() => {
      if (gen === this.askGen) this.askNow();
    });
  }

  private askNow() {
    if (!this.unasked || this.finished) return false;
    this.unasked = false;
    this.askGen++;
    void this.ask();
    return true;
  }

  /** The guide was tapped while the next ask waits: say it. */
  sayWaitingAsk() {
    return this.askNow();
  }

  private async ask() {
    const r = this.current;
    if (!r || this.finished) return;
    await this.ctx.instruct('safari.ask', { what: nightAsk(r) });
  }

  private tap(i: number) {
    const r = this.current;
    if (this.busy || this.finished || !r) return;
    const right = i === r.target;
    // A tap before the ask: the right thing goes ahead; any other says the ask, not a miss.
    if (this.unasked) {
      if (!right) return void this.askNow();
      this.unasked = false;
      this.askGen++;
    }
    sfx.tick();
    this.flash.alpha = 0.6;
    void this.ctx.tw.to(this.flash, { alpha: 0 }, { duration: 0.35 });
    const node = this.nodes[i];
    if (!right) return this.miss(node, r);
    void this.snap(node);
  }

  /** "That is the cloud!", then the ask again; two misses in a round light up the right one. */
  private miss(node: SkyNode, r: NightRound) {
    this.misses++;
    this.wrongs++;
    sfx.boing();
    node.wobble = 0.5;
    const gen = ++this.missGen;
    const round = this.round;
    void this.ctx.say('safari.thatis', { desc: SKY_WORDS[node.thing] }).then(() => {
      if (gen === this.missGen && round === this.round && !this.busy && !this.finished && !this.destroyed)
        void this.ctx.instruct('safari.ask', { what: nightAsk(r) });
    });
    const target = this.nodes[r.target];
    if (this.wrongs >= 2 && target && !target.hint.visible) {
      target.hint.visible = true;
      this.hints++;
      this.wrongs = 0;
    }
  }

  private async snap(node: SkyNode) {
    this.busy = true;
    this.missGen++;
    sfx.whoosh();
    node.hint.visible = false;
    const card = this.photoCard(node);
    const last = this.photos + 1 >= this.plan.photos;
    const said = this.ctx.say('safari.click');
    await this.toAlbum(card);
    if (this.destroyed) return;
    this.photos++;
    this.round++;
    if (!last) return void this.nextRound(said);
    await said;
    if (this.destroyed) return;
    await this.ctx.say('praise');
    if (this.destroyed) return;
    await this.nextRound();
  }

  /** A polaroid of the sky thing, on a little square of night sky. */
  private photoCard(node: SkyNode): Container {
    // The photo shows the thing at rest, never mid-twinkle or mid-wobble.
    node.art.scale.set(1);
    node.art.rotation = 0;
    const tex = this.ctx.renderer.generateTexture({ target: node.art, resolution: 1 });
    this.textures.push(tex);
    const card = new Container();
    const frame = new Graphics()
      .roundRect(-80, -90, 160, 190, 8)
      .fill(0xffffff)
      .stroke({ width: 4, color: 0xd6dde4 });
    const bg = new Graphics().rect(-66, -76, 132, 132).fill(SKY);
    const pic = new Sprite(tex);
    pic.anchor.set(0.5);
    pic.scale.set(Math.min(112 / pic.width, 112 / pic.height));
    pic.y = -10;
    card.addChild(frame, bg, pic);
    card.position.copyFrom(this.album.toLocal(node.getGlobalPosition()));
    this.album.addChild(card);
    return card;
  }

  private async toAlbum(card: Container) {
    const slot = this.photos;
    await Promise.all([
      this.ctx.tw.to(
        card,
        { x: slot * 74, y: 46, rotation: (slot % 2 ? 1 : -1) * 0.08 },
        { duration: 0.6, ease: ease.inOutSine },
      ),
      this.ctx.tw.to(card.scale, { x: 0.38, y: 0.38 }, { duration: 0.6, ease: ease.inOutSine }),
    ]);
  }

  /** The album opens up big so everyone can look at the night photos together. */
  private async finale() {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    const v = this.view;
    const cards = [...this.album.children];
    const cols = v.w < v.h ? 2 : 4;
    const rows = Math.ceil(cards.length / cols);
    const top = v.h * 0.3;
    const panel = new Graphics()
      .roundRect(v.w / 2 - (cols * 190) / 2 - 20, top - 130, cols * 190 + 40, rows * 220 + 60, 30)
      .fill({ color: 0xffffff, alpha: 0.75 });
    panel.alpha = 0;
    this.ctx.stage.addChildAt(panel, this.ctx.stage.getChildIndex(this.album));
    void this.ctx.tw.to(panel, { alpha: 1 }, { duration: 0.4 });
    await Promise.all(
      cards.map((c, i) => {
        const g = this.album.toLocal({
          x: v.w / 2 + ((i % cols) - (cols - 1) / 2) * 190,
          y: top + Math.floor(i / cols) * 220,
        });
        return Promise.all([
          this.ctx.tw.to(c, { x: g.x, y: g.y, rotation: 0 }, { duration: 0.6, ease: ease.outBack }),
          this.ctx.tw.to(c.scale, { x: 0.9, y: 0.9 }, { duration: 0.6 }),
        ]);
      }),
    );
    if (this.destroyed) return;
    sfx.tada();
    await this.ctx.say('safari.done');
    await this.ctx.tw.wait(1.5);
    if (this.destroyed) return;
    this.ctx.finish({ misses: this.misses, hints: this.hints });
  }

  /** The ghost finger photographs the thing asked for. */
  autotouch(): TouchIntent | null {
    if (this.busy || this.finished || this.unasked) return null;
    const r = this.current;
    const on = r && this.nodes[r.target];
    return on && !on.destroyed ? { tap: { on }, receiver: on } : null;
  }

  /** Guided first play points at the same right thing, touching nothing. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  private layoutSky() {
    const r = this.current;
    if (!r) return;
    const pts = skyPositions(r.seed, this.view.w, this.view.h);
    this.nodes.forEach((n, i) => n.position.copyFrom(pts[i]));
  }

  resize(v: View) {
    this.view = v;
    this.backdrop.resize(v);
    this.flash.clear().rect(0, 0, v.w, v.h).fill(0xffffff);
    // Faint specks of stars: scenery, above the hills, never tappable.
    const rng = new Rng(1818);
    const g = this.specks.clear();
    const top = this.backdrop.groundY - 30;
    for (let i = 0; i < 46; i++)
      g.circle(rng.range(0, v.w), rng.range(0, top), rng.range(1.6, 3.4)).fill({
        color: STAR,
        alpha: rng.range(0.35, 0.8),
      });
    const ground = this.backdrop.groundY;
    this.sleepers.children.forEach((c, i) =>
      c.position.set(v.w * (0.5 + 0.18 * i), ground + 48 + (i % 2) * 22),
    );
    this.album.position.set(180, 24);
    this.layoutSky();
  }

  update(dt: number) {
    this.clock += dt;
    for (const n of this.nodes) n.update(dt, this.clock);
  }

  destroy() {
    this.destroyed = true;
    this.busy = true;
    this.album.removeChildren().forEach((c) => c.destroy({ children: true }));
    for (const t of this.textures) t.destroy(true);
    this.textures.length = 0;
  }
}
