import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  bookCard,
  cloudArt,
  drop,
  friendArt,
  gardenArt,
  helperArt,
  leaf,
  puddleArt,
  spotArt,
  tileArt,
} from './art';
import {
  HELPERS,
  RainRound,
  TILE,
  WORD,
  planRound,
  rainLayout,
  stoppedAt,
  twoPaths,
  type Box,
  type Helper,
  type Move,
  type RainLayout,
} from './logic';

/** A pentatonic step per letter, so spelling a word plays a little tune. */
const STEPS = [5, 7, 9, 12];

class Rainbreak implements Game {
  readonly round: RainRound;
  private readonly backdrop: Backdrop;
  private layoutNow: RainLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  /** Falling rain, leaves and what reached the path: cleared on the next change. */
  private readonly fx = new Container();
  private readonly glowRing = new Graphics();
  private friend: Graphics | null = null;
  /** The second friend, on the bridge of a two-path layout. */
  private bridgeFriend: Graphics | null = null;
  private tiles: Container[] = [];
  private wordSlots: Container[] = [];
  private spots: Container[] = [];
  private book: Container[] = [];
  private cloud: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new RainRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = rainLayout(ctx.view, this.round.plan)!;
    this.backdrop = new Backdrop(
      { sky: [0xcfdcec, 0xeef3f8], hills: [0xb7d99a], horizon: 0.96, clouds: 2, sun: false, seed: 517 },
      ctx.view,
    );
    this.glowRing.eventMode = 'none';
    this.fx.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.fx, this.glowRing);
    this.resize(ctx.view);
  }

  private get dead() {
    return this.gone || this.finished;
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.plan.level,
      lanes: [...r.plan.lanes],
      spots: [...r.plan.spots],
      rows: [...r.plan.rows],
      upper: [...r.plan.upper],
      rack: [...r.plan.rack],
      word: r.word.map((t) => r.plan.rack[t]).join(''),
      held: r.held?.helper ?? null,
      placed: r.helpers,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
    };
  }

  start() {
    this.opening();
  }

  private opening() {
    const level = this.round.plan.level;
    const line: LineId =
      level >= 2 && level <= 6 ? (`rainbreak.start.${level}` as LineId) : 'rainbreak.start';
    void this.ctx.instruct(line);
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container) {
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A change on the board: the hint glow and last rain's marks go. */
  private changed(pressed?: () => Container | null | undefined) {
    this.hintGlow = null;
    this.clearFx();
    this.build();
    // The board was rebuilt: the squash lands on the fresh node, so the touch-down feedback shows.
    const n = pressed?.();
    if (n) this.press(n);
  }

  private tapTile(t: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (!r.free(t)) return;
    if (r.held) return void this.ctx.say('rainbreak.made', { word: r.held.helper });
    const out = r.tapTile(t);
    if (out.kind === 'none') return;
    sfx.pluck(STEPS[Math.min(r.word.length, 3)] ?? 7, 0.22);
    this.changed(() => this.tiles[t]);
    if (out.kind === 'letter') void this.ctx.say('rainbreak.letter', { letter: out.letter });
    else if (out.kind === 'made') {
      sfx.sparkle();
      void this.ctx.say('rainbreak.made', { word: out.helper });
    } else {
      sfx.boing();
      void this.ctx.say('rainbreak.notword');
    }
  }

  private tapWordSlot(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (r.held) {
      r.unspell();
      sfx.whoosh();
      this.changed(() => this.wordSlots[1]);
      void this.ctx.say('rainbreak.back');
      return;
    }
    if (!r.tapWord(i)) return;
    sfx.pop(4);
    this.changed(() => this.wordSlots[i]);
  }

  private tapSpot(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    if (r.held) {
      const helper = r.held.helper;
      r.tapSpot(i);
      sfx.clunk();
      this.changed(() => this.spots[i]);
      const full: LineId = r.placed.length > 2 ? 'rainbreak.full.all' : 'rainbreak.full';
      void this.ctx.say(r.full ? full : 'rainbreak.placed', { word: helper });
      return;
    }
    if (r.takeBack(i)) {
      sfx.whoosh();
      this.changed(() => this.spots[i]);
      void this.ctx.say('rainbreak.back');
      return;
    }
    void this.ctx.say('rainbreak.spot.empty');
  }

  private tapBook(h: Helper) {
    if (this.gone) return;
    this.press(this.book[HELPERS.indexOf(h)]);
    sfx.bell(9, 0.2);
    void this.ctx.say(`rainbreak.helper.${h}` as LineId);
  }

  private tapCloud() {
    if (this.dead || this.busy) return;
    this.press(this.cloud!);
    void this.rain();
  }

  /** The rain pulse: water and leaves come down each lane, stopping at a helper or reaching the path. */
  private async rain() {
    const r = this.round;
    const preview = !r.full;
    const out = r.rain();
    this.hintGlow = null;
    this.clearFx();
    this.busy = true;
    sfx.rumble(0.6);
    if (preview) void this.ctx.say('rainbreak.preview');
    const l = this.layoutNow;
    const plan = r.plan;
    const spotH = l.spots[0].h;
    const top = l.cloud.y + l.cloud.h / 2;
    const fall = 1.3;
    plan.lanes.forEach((t, lane) => {
      const x = l.laneX[lane];
      const reaches = t === 'water' ? out.water[lane] : out.leaves[lane];
      // It stops at the first circle down its lane that holds it back (a high one before a low one).
      const at = stoppedAt(plan, r.helpers, lane);
      const stopY = reaches || !at ? l.pathY : l.rowY[at] - spotH / 2 + 10;
      // Which helper stops it, and a fan's push to the side.
      const fanLane = plan.spots.findIndex(
        (s, i) => r.placed[i]?.helper === 'fan' && (s === lane || s + plan.fanDir === lane),
      );
      const blownAway =
        t === 'leaves' &&
        !reaches &&
        fanLane >= 0 &&
        r.placed.every((p, i) => !(p?.helper === 'net' && plan.spots[i] === lane));
      for (let k = 0; k < 3; k++) {
        const g = new Graphics();
        if (t === 'water') drop(g, 0, 0, 12);
        else leaf(g, 0, 0, 16, -0.4 + k * 0.7, k % 2 ? swatch.yellow : swatch.orange);
        g.position.set(x + (k - 1) * 18, top + 10);
        g.alpha = 0;
        this.fx.addChild(g);
        const delay = k * 0.22;
        void this.ctx.tw.to(g, { alpha: 1 }, { duration: 0.15, delay });
        void this.ctx.tw
          .to(g, { y: stopY - (reaches ? 0 : k * 6) }, { duration: fall, delay, ease: ease.inQuad })
          .then(() => {
            if (this.gone || g.destroyed) return;
            if (reaches) return;
            const dx = blownAway ? plan.fanDir * 260 : (k - 1) * 40;
            void this.ctx.tw.to(g, { x: g.x + dx, alpha: 0 }, { duration: 0.5, ease: ease.outQuad });
          });
      }
    });
    await this.ctx.tw.wait(fall + 0.5 + 0.3);
    if (this.gone) return;
    // A resize while it rained moved the board: mark the path where it is now.
    const now = this.layoutNow;
    // What reached a path stays as a puddle or a little leaf pile until the next change.
    this.clearFx();
    const mark = (t: 'water' | 'leaves', x: number, y: number) => {
      if (t === 'water') {
        const p = puddleArt(40);
        p.position.set(x, y + 4);
        this.fx.addChild(p);
        sfx.splash();
        return;
      }
      const g = new Graphics();
      for (let k = 0; k < 4; k++)
        leaf(g, x - 30 + k * 20, y + (k % 2 ? 6 : -4), 15, k * 0.9, k % 2 ? swatch.yellow : swatch.orange);
      this.fx.addChild(g);
    };
    plan.lanes.forEach((t, lane) => {
      const x = now.laneX[lane];
      if (t === 'water' ? out.water[lane] : out.leaves[lane]) mark(t, x, now.pathY);
      if (now.bridge && (t === 'water' ? out.upperWater[lane] : out.upperLeaves[lane]))
        mark(t, x, now.bridge.y);
    });
    if (out.clear) return this.walk();
    if (out.counted) sfx.boing();
    const water = out.water.some(Boolean),
      leaves = out.leaves.some(Boolean);
    const line: LineId =
      water && leaves
        ? 'rainbreak.miss.both'
        : water
          ? 'rainbreak.miss.water'
          : leaves
            ? 'rainbreak.miss.leaves'
            : 'rainbreak.miss.bridge';
    await this.ctx.say(line);
    if (this.gone) return;
    this.busy = false;
  }

  /** A clear path: the friend hops across to the picnic, then the round ends. */
  private async walk() {
    this.finished = true;
    sfx.tada();
    const f = this.friend;
    if (f) void this.ctx.tw.to(f, { x: this.friendEnd() }, { duration: 1.4, ease: ease.inOutSine });
    const b = this.bridgeFriend;
    const end = this.bridgeEnd();
    if (b && end !== null) void this.ctx.tw.to(b, { x: end }, { duration: 1.4, ease: ease.inOutSine });
    await this.ctx.say(twoPaths(this.round.plan) ? 'rainbreak.clear.both' : 'rainbreak.clear');
    if (this.gone) return;
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('rainbreak.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('rainbreak.hint');
  }

  // ---- drawing ----

  private friendEnd() {
    const l = this.layoutNow;
    return l.scene.x + l.scene.w / 2 - 56;
  }

  /** Where the bridge friend starts and ends: the bridge's two ends. */
  private bridgeStart() {
    const b = this.layoutNow.bridge;
    return b ? b.x - b.w / 2 + 26 : null;
  }

  private bridgeEnd() {
    const b = this.layoutNow.bridge;
    return b ? b.x + b.w / 2 - 26 : null;
  }

  private clearFx() {
    this.fx.removeChildren().forEach((c) => {
      this.ctx.tw.kill(c);
      c.destroy({ children: true });
    });
  }

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the whole board from the layout and the round. */
  private build() {
    const l = this.layoutNow;
    const r = this.round;
    const plan = r.plan;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });
    const garden = gardenArt(l, plan);
    garden.eventMode = 'none';
    this.board.addChild(garden);

    this.cloud = new Container();
    this.cloud.addChild(cloudArt(l.cloud.w, l.cloud.h));
    this.hit(this.cloud, l.cloud);
    onTap(this.cloud, () => this.tapCloud());
    this.board.addChild(this.cloud);

    this.spots = l.spots.map((b, i) => {
      const n = new Container();
      n.addChild(spotArt(b.w));
      const p = r.placed[i];
      if (p) n.addChild(helperArt(p.helper, b.w * 0.82, plan.fanDir));
      this.hit(n, b);
      onTap(n, () => this.tapSpot(i));
      this.board.addChild(n);
      return n;
    });

    this.friend = friendArt(70);
    // Once the path is clear the friend is across (a resize during the hop puts it there).
    this.friend.position.set(r.done ? this.friendEnd() : l.scene.x - l.scene.w / 2 + 50, l.pathY - 12);
    this.friend.eventMode = 'none';
    this.board.addChild(this.friend);

    this.bridgeFriend = null;
    if (l.bridge) {
      this.bridgeFriend = friendArt(56, swatch.lavender);
      this.bridgeFriend.position.set((r.done ? this.bridgeEnd() : this.bridgeStart())!, l.bridge.y - 14);
      this.bridgeFriend.eventMode = 'none';
      this.board.addChild(this.bridgeFriend);
    }

    this.book = HELPERS.map((h, i) => {
      const b = l.book[i];
      const n = bookCard(h, b.w, b.h, plan.fanDir);
      this.hit(n, b);
      onTap(n, () => this.tapBook(h));
      this.board.addChild(n);
      return n;
    });

    const word = r.word.map((t) => plan.rack[t]);
    this.wordSlots = l.word.map((b, i) => {
      const n = new Container();
      n.addChild(tileArt(r.held ? null : (word[i] ?? null), TILE));
      this.hit(n, b);
      onTap(n, () => this.tapWordSlot(i));
      this.board.addChild(n);
      return n;
    });
    if (r.held) {
      // The spelled helper sits across the word line until it is placed.
      const mid = l.word[1];
      const pic = helperArt(r.held.helper, TILE * 1.05, plan.fanDir);
      pic.position.set(mid.x - TILE * 0.62, mid.y);
      pic.eventMode = 'none';
      const words = WORD[r.held.helper];
      this.board.addChild(pic);
      for (let i = 0; i < 3; i++) {
        const t = tileArt(words[i], TILE * 0.62, true);
        t.position.set(mid.x + TILE * 0.1 + i * TILE * 0.62, mid.y);
        t.eventMode = 'none';
        this.board.addChild(t);
      }
    }

    this.tiles = l.tiles.map((b, t) => {
      const n = new Container();
      const free = r.free(t);
      n.addChild(tileArt(free ? plan.rack[t] : null, TILE));
      this.hit(n, b);
      onTap(n, () => this.tapTile(t));
      this.board.addChild(n);
      return n;
    });
  }

  resize(view: View) {
    this.layoutNow = rainLayout(view, this.round.plan) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.clearFx();
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow ?? (this.round.glowing ? this.round.nextMove() : null);
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('tile' in m) return l.tiles[m.tile];
    if ('word' in m) return l.word[m.word];
    if ('held' in m) return l.word[1];
    if ('spot' in m) return l.spots[m.spot];
    if ('placed' in m) return l.spots[m.placed];
    return l.cloud;
  }

  private nodeOf(m: Move): Container | null {
    if ('tile' in m) return this.tiles[m.tile];
    if ('word' in m) return this.wordSlots[m.word];
    if ('held' in m) return this.wordSlots[1];
    if ('spot' in m) return this.spots[m.spot];
    if ('placed' in m) return this.spots[m.placed];
    return this.cloud;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful speller: the helpers the lanes need, letter by letter, onto their circles, then the cloud. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'tile' in m ? 0.9 : 1.6 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new Rainbreak(ctx);
