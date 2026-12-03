import { Container, Graphics, Rectangle } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import {
  backArt,
  blockArt,
  blockColor,
  cliffArt,
  ghostArt,
  goArt,
  makeArt,
  postArt,
  supportArt,
  tileArt,
  trayArt,
  trayLetterArt,
} from './art';
import {
  START,
  StackRound,
  planRound,
  stackLayout,
  starts,
  supports,
  type Box,
  type Move,
  type StackLayout,
} from './logic';

/** A pentatonic step per letter in the tray, so spelling plays a little rising tune. */
const STEPS = [0, 2, 4, 7, 9, 12];
const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** The frog's width at scale 1. */
const FROG_W = 86;

class WordStack implements Game {
  readonly round: StackRound;
  private readonly backdrop: Backdrop;
  private layoutNow: StackLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  /** Blocks tipping into the gap, above the board. */
  private readonly fx = new Container();
  private readonly glowRing = new Graphics();
  private readonly critters = new Container();
  private readonly frog: Container;
  private readonly friend: Container;
  private tiles: Container[] = [];
  private makeBtn: Container | null = null;
  private backBtn: Container | null = null;
  private goBtn: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new StackRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = stackLayout(ctx.view, this.round.board)!;
    this.backdrop = new Backdrop(
      { sky: [0xbfe3f5, 0xfdf1dc], hills: [0xb9d9a0], horizon: 0.9, clouds: 3, sun: true, seed: 719 },
      ctx.view,
    );
    this.frog = frogArt();
    this.friend = frogArt(swatch.pink);
    this.critters.eventMode = 'none';
    this.critters.addChild(this.friend, this.frog);
    this.fx.eventMode = 'none';
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.critters, this.fx, this.glowRing);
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
      rack: r.rack,
      gap: r.board.gap,
      posts: r.board.posts,
      tray: r.trayWord,
      words: r.words,
      settled: r.blocks.map((b) => b.settled),
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A word that would tip where the next block goes (a scripted play's wrong Go). */
      wrong: r.wrongWord(),
    };
  }

  start() {
    const level = this.round.plan.level;
    void this.ctx.instruct(
      level === 3 ? 'word-stack.start.3' : level === 2 ? 'word-stack.start.2' : 'word-stack.start',
    );
  }

  destroy() {
    this.gone = true;
  }

  // ---- taps ----

  private press(n: Container | null | undefined) {
    if (!n) return;
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.2, ease: ease.outBack });
  }

  /** A change of state: the board is drawn again and the touch-down squash lands on the fresh node. */
  private changed(pressed: () => Container | null | undefined) {
    if (!this.round.glowing) this.hintGlow = null;
    this.build();
    this.press(pressed());
  }

  private tapTile(i: number) {
    if (this.dead || this.busy) return;
    if (!this.round.tapTile(i)) {
      // A used letter: a soft knock, nothing else.
      this.press(this.tiles[i]);
      return sfx.tick();
    }
    this.hintGlow = null;
    sfx.pluck(STEPS[Math.min(this.round.tray.length - 1, STEPS.length - 1)], 0.22);
    this.changed(() => this.tiles[i]);
  }

  private tapMake() {
    if (this.dead || this.busy) return;
    const out = this.round.make();
    switch (out.kind) {
      case 'none':
        return;
      case 'empty':
        this.press(this.makeBtn);
        return void this.ctx.say('word-stack.empty');
      case 'short':
        this.press(this.makeBtn);
        sfx.boing();
        return void this.ctx.say('word-stack.short');
      case 'notword':
        this.press(this.makeBtn);
        sfx.boing();
        return void this.ctx.say('word-stack.notword', { word: out.word.toLowerCase() });
      case 'noroom':
        this.press(this.makeBtn);
        sfx.boing();
        return void this.ctx.say('word-stack.noroom', { word: out.word.toLowerCase() });
      case 'made':
        this.hintGlow = null;
        sfx.clunk();
        this.changed(() => this.makeBtn);
        return void this.ctx.say('word-stack.made', {
          word: out.word.toLowerCase(),
          n: NUMBER[out.word.length] ?? String(out.word.length),
        });
    }
  }

  private tapBack() {
    if (this.dead || this.busy) return;
    const out = this.round.back();
    this.hintGlow = null;
    if (out.kind === 'none') return;
    if (out.kind === 'nothing') {
      this.press(this.backBtn);
      return void this.ctx.say('word-stack.nothing');
    }
    sfx.whoosh();
    this.changed(() => this.backBtn);
    if (out.kind === 'unmake') void this.ctx.say('word-stack.unmake', { word: out.word.toLowerCase() });
  }

  private tapGo() {
    if (this.dead || this.busy) return;
    this.press(this.goBtn);
    const r = this.round;
    // Where the blocks lay before Go, for the ones that tip.
    const before = r.words;
    const out = r.go();
    switch (out.kind) {
      case 'none':
        return;
      case 'noblocks':
        return void this.ctx.say('word-stack.noblocks');
      case 'short':
        sfx.pop(4);
        this.build();
        return void this.ctx.say('word-stack.shortbridge');
      case 'tip':
        if (out.glow) this.hintGlow = r.nextMove();
        return void this.tip(before, out.at, out.word, out.after);
      case 'across':
        this.hintGlow = null;
        return void this.cross();
    }
  }

  /** The first block that failed tips into the gap, and those after it lift back to the rack. */
  private async tip(words: readonly string[], at: number, word: string, after: number) {
    this.busy = true;
    const l = this.layoutNow;
    const lengths = words.map((w) => w.length);
    const s = starts(lengths);
    // Draw the board without the fallen blocks, and the fallen ones in the effects layer.
    this.build();
    const falling: Container[] = [];
    for (let i = at; i < words.length; i++) {
      const n = blockArt(words[i], l.cell, blockColor(i), false);
      const w = words[i].length * l.cell;
      n.pivot.set(w / 2, l.cell / 2);
      n.position.set(l.x0 + s[i] * l.cell + w / 2, l.deck - l.cell / 2);
      this.fx.addChild(n);
      falling.push(n);
    }
    sfx.boing();
    const sup = supports(this.round.board, s[at], lengths[at]);
    const mid = s[at] + lengths[at] / 2;
    const turn = sup && mid <= sup.lo ? -0.9 : 0.9;
    const tipper = falling[0];
    const drop = l.scene.y + l.scene.h / 2 - l.deck + l.cell * 2;
    void this.ctx.tw.to(tipper, { rotation: turn }, { duration: 0.35, ease: ease.inQuad });
    const said = this.ctx.say(after ? 'word-stack.tip.more' : 'word-stack.tip', { word: word.toLowerCase() });
    // The later blocks lift up and fade: their letters go back to the rack.
    for (const n of falling.slice(1))
      void this.ctx.tw.to(n, { y: n.y - l.cell, alpha: 0 }, { duration: 0.4 });
    await this.ctx.tw.to(tipper, { y: tipper.y + drop, alpha: 0 }, { duration: 0.6, ease: ease.inQuad });
    if (this.gone) return;
    this.fx.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.busy = false;
    this.build();
    await said;
  }

  /** The bridge holds: the frog climbs on, walks across and meets its friend. */
  private async cross() {
    this.finished = true;
    this.busy = true;
    this.build();
    const l = this.layoutNow;
    const r = this.round;
    const end = START + r.words.reduce((a, w) => a + w.length, 0);
    const top = l.deck - l.cell + 4;
    sfx.sparkle();
    const hop = async (x: number, y: number, d = 0.3) => {
      const peak = Math.min(this.frog.y, y) - l.cell * 0.6;
      void this.ctx.tw.to(this.frog, { x }, { duration: d, ease: ease.inOutSine });
      await this.ctx.tw.to(this.frog, { y: peak }, { duration: d / 2, ease: ease.outQuad });
      if (this.gone) return;
      await this.ctx.tw.to(this.frog, { y }, { duration: d / 2, ease: ease.inQuad });
    };
    await hop(l.x0 + (START + 0.5) * l.cell, top);
    if (this.gone) return;
    // Next to the friend: along the bridge if it runs that far, else to its end and down onto the far cliff.
    const meet = r.board.gap + 2.4;
    const walk = Math.min(end - 0.5, meet);
    await this.ctx.tw.to(
      this.frog,
      { x: l.x0 + walk * l.cell },
      { duration: 0.18 * (walk - START), ease: ease.inOutSine },
    );
    if (this.gone) return;
    if (walk < meet) {
      await hop(l.x0 + meet * l.cell, l.deck - 4, 0.4);
      if (this.gone) return;
    }
    sfx.tada();
    const y = this.friend.y;
    void this.ctx.tw.to(this.friend, { y: y - 30 }, { duration: 0.25, ease: ease.outQuad }).then(() => {
      if (!this.gone) void this.ctx.tw.to(this.friend, { y }, { duration: 0.25, ease: ease.inQuad });
    });
    await this.ctx.say('word-stack.across');
    if (this.gone) return;
    this.ctx.finish({ misses: r.misses, hints: r.hints });
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('word-stack.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('word-stack.hint');
  }

  // ---- drawing ----

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  private friendX(l: StackLayout) {
    return l.x0 + (this.round.board.gap + 3.5) * l.cell;
  }

  /** Draws the gap, the bridge, the tray and the rack from the layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const b = r.board;
    const old = this.board;
    this.board = new Container();
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    // The scene: cliffs, posts and support marks.
    const scene = new Container();
    scene.eventMode = 'none';
    const sLeft = l.scene.x - l.scene.w / 2,
      sRight = l.scene.x + l.scene.w / 2,
      sBottom = l.scene.y + l.scene.h / 2;
    const depth = sBottom - l.deck;
    const farEdge = l.x0 + b.gap * l.cell;
    const near = cliffArt(l.x0 - sLeft, depth, 1);
    near.position.set(l.x0, l.deck);
    const far = cliffArt(sRight - farEdge, depth, -1);
    far.position.set(farEdge, l.deck);
    scene.addChild(near, far);
    for (const p of b.posts) {
      const post = postArt(l.cell, depth);
      post.position.set(l.x0 + p * l.cell, l.deck);
      scene.addChild(post);
    }
    for (const x of [0, b.gap, ...b.posts]) {
      const m = supportArt(l.cell);
      m.position.set(l.x0 + x * l.cell, l.deck + 6);
      scene.addChild(m);
    }
    // The bridge's blocks, and where the tray's word would go.
    const lengths = r.words.map((w) => w.length);
    starts(lengths).forEach((s, i) => {
      const n = blockArt(r.words[i], l.cell, blockColor(i), r.blocks[i].settled);
      n.position.set(l.x0 + s * l.cell, l.deck - l.cell + 4);
      scene.addChild(n);
    });
    if (r.tray.length && !this.finished) {
      const g = ghostArt(r.tray.length, l.cell);
      g.position.set(l.x0 + r.at * l.cell, l.deck - l.cell + 4);
      scene.addChild(g);
    }
    this.board.addChild(scene);

    // The tray row: back arrow, the spelled letters, the block button.
    const tray = trayArt(l.tray.w, l.tray.h);
    tray.position.set(l.tray.x, l.tray.y);
    tray.eventMode = 'none';
    this.board.addChild(tray);
    const ls = Math.min(84, (l.tray.w - 16) / Math.max(5, r.tray.length) - 6);
    r.tray.forEach((t, i) => {
      const n = trayLetterArt(r.rack[t], ls);
      n.position.set(l.tray.x + (i - (r.tray.length - 1) / 2) * (ls + 6), l.tray.y);
      n.eventMode = 'none';
      this.board.addChild(n);
    });

    this.backBtn = new Container();
    this.backBtn.addChild(backArt(l.back.w, r.tray.length > 0 || r.blocks.length > 0));
    this.hit(this.backBtn, l.back);
    onTap(this.backBtn, () => this.tapBack());
    this.board.addChild(this.backBtn);

    this.makeBtn = new Container();
    this.makeBtn.addChild(makeArt(l.make.w, l.make.h, r.tray.length > 0));
    this.hit(this.makeBtn, l.make);
    onTap(this.makeBtn, () => this.tapMake());
    this.board.addChild(this.makeBtn);

    this.goBtn = new Container();
    this.goBtn.addChild(goArt(l.go.w, r.blocks.length > 0));
    this.hit(this.goBtn, l.go);
    onTap(this.goBtn, () => this.tapGo());
    this.board.addChild(this.goBtn);

    this.tiles = [...r.rack].map((ch, i) => {
      const n = new Container();
      n.addChild(tileArt(ch, l.tiles[i].w, !r.free(i)));
      this.hit(n, l.tiles[i]);
      onTap(n, () => this.tapTile(i));
      this.board.addChild(n);
      return n;
    });

    this.placeCritters(l);
  }

  private placeCritters(l: StackLayout) {
    const scale = (l.cell * 0.95) / FROG_W;
    this.friend.scale.set(-scale, scale);
    this.friend.position.set(this.friendX(l), l.deck - 4);
    // Mid-crossing the walk carries on (killing it would leave its promise, and the round, waiting forever).
    if (this.busy && this.finished) return;
    this.frog.scale.set(scale);
    this.frog.position.set(l.x0 + (START - 0.62) * l.cell, l.deck - 4);
  }

  resize(view: View) {
    this.layoutNow = stackLayout(view, this.round.board) ?? this.layoutNow;
    this.backdrop.resize(view);
    this.build();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    if (this.dead || this.busy) return;
    const m = this.hintGlow;
    const b = m && this.boxOf(m);
    if (!b) return;
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 26)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private boxOf(m: Move): Box | null {
    const l = this.layoutNow;
    if ('tile' in m) return l.tiles[m.tile] ?? null;
    if ('make' in m) return l.make;
    if ('back' in m) return l.back;
    return l.go;
  }

  private nodeOf(m: Move): Container | null {
    if ('tile' in m) return this.tiles[m.tile] ?? null;
    if ('make' in m) return this.makeBtn;
    if ('back' in m) return this.backBtn;
    return this.goBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful builder: spells the fewest-block bridge a letter at a time, makes each block, then taps Go. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'tile' in m ? 0.8 : 1.3 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordStack(ctx);
