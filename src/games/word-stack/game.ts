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
  solveAll,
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
/** Where a frog that crossed stands, in letters past the far cliff's edge: beside its friend. */
const MEET = 2.4;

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
  /** A frog and its friend per span, top first. */
  private readonly frogs: Container[];
  private readonly friends: Container[];
  /** A frog mid-walk, which a redraw leaves where its tween has it. */
  private walking: Container | null = null;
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
    const n = this.round.spans.length;
    this.frogs = [frogArt(), frogArt(swatch.teal)].slice(0, n);
    this.friends = [frogArt(swatch.pink), frogArt(swatch.orange)].slice(0, n);
    this.critters.eventMode = 'none';
    this.critters.addChild(...this.friends, ...this.frogs);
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
      /** The span being built (1 once the top bridge is crossed) and how many there are. */
      span: r.span,
      spans: r.spans.length,
      crossed: r.crossed,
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
      level === 4
        ? 'word-stack.start.4'
        : level === 3
          ? 'word-stack.start.3'
          : level === 2
            ? 'word-stack.start.2'
            : 'word-stack.start',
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
    if (out.kind === 'unmake')
      void this.ctx.say(out.uncross ? 'word-stack.uncross' : 'word-stack.unmake', {
        word: out.word.toLowerCase(),
      });
  }

  private tapGo() {
    if (this.dead || this.busy) return;
    this.press(this.goBtn);
    const r = this.round;
    // Where the blocks lay before Go over the span being built, for the ones that tip.
    const span = r.span;
    const before = r.wordsOf(span);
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
        return void this.tip(span, before, out.at, out.word, out.after);
      case 'crossed':
        this.hintGlow = null;
        return void this.crossTop();
      case 'across':
        this.hintGlow = null;
        return void this.cross();
    }
  }

  /** The first block that failed tips into the gap, and those after it lift back to the rack. */
  private async tip(span: number, words: readonly string[], at: number, word: string, after: number) {
    this.busy = true;
    const l = this.layoutNow;
    const deck = l.decks[span];
    const lengths = words.map((w) => w.length);
    const s = starts(lengths);
    // Draw the board without the fallen blocks, and the fallen ones in the effects layer.
    this.build();
    const falling: Container[] = [];
    for (let i = at; i < words.length; i++) {
      const n = blockArt(words[i], l.cell, blockColor(i), false);
      const w = words[i].length * l.cell;
      n.pivot.set(w / 2, l.cell / 2);
      n.position.set(l.x0 + s[i] * l.cell + w / 2, deck - l.cell / 2);
      this.fx.addChild(n);
      falling.push(n);
    }
    sfx.boing();
    const sup = supports(this.round.spans[span], s[at], lengths[at]);
    const mid = s[at] + lengths[at] / 2;
    const turn = sup && mid <= sup.lo ? -0.9 : 0.9;
    const tipper = falling[0];
    const drop = l.scene.y + l.scene.h / 2 - deck + l.cell * 2;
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

  /** A span's frog climbs onto its bridge, walks across and meets its friend. */
  private async walk(span: number) {
    const l = this.layoutNow;
    const r = this.round;
    const frog = this.frogs[span];
    const friend = this.friends[span];
    const deck = l.decks[span];
    const end = START + r.wordsOf(span).reduce((a, w) => a + w.length, 0);
    const top = deck - l.cell + 4;
    this.walking = frog;
    sfx.sparkle();
    const hop = async (x: number, y: number, d = 0.3) => {
      const peak = Math.min(frog.y, y) - l.cell * 0.6;
      void this.ctx.tw.to(frog, { x }, { duration: d, ease: ease.inOutSine });
      await this.ctx.tw.to(frog, { y: peak }, { duration: d / 2, ease: ease.outQuad });
      if (this.gone) return;
      await this.ctx.tw.to(frog, { y }, { duration: d / 2, ease: ease.inQuad });
    };
    await hop(l.x0 + (START + 0.5) * l.cell, top);
    if (this.gone) return;
    // Next to the friend: along the bridge if it runs that far, else to its end and down onto the far cliff.
    const meet = r.spans[span].gap + MEET;
    const walk = Math.min(end - 0.5, meet);
    await this.ctx.tw.to(
      frog,
      { x: l.x0 + walk * l.cell },
      { duration: 0.18 * (walk - START), ease: ease.inOutSine },
    );
    if (this.gone) return;
    if (walk < meet) {
      await hop(l.x0 + meet * l.cell, deck - 4, 0.4);
      if (this.gone) return;
    }
    sfx.tada();
    const y = friend.y;
    void this.ctx.tw.to(friend, { y: y - 30 }, { duration: 0.25, ease: ease.outQuad }).then(() => {
      if (!this.gone) void this.ctx.tw.to(friend, { y }, { duration: 0.25, ease: ease.inQuad });
    });
  }

  /** The top bridge holds on the grown-up rung: its frog crosses, then the lower span is built from the letters left. */
  private async crossTop() {
    this.busy = true;
    // The walking frog is left where its tween has it, not placed beside its friend by the redraw.
    this.walking = this.frogs[0];
    this.build();
    await this.walk(0);
    if (this.gone) return;
    this.walking = null;
    this.busy = false;
    this.build();
    // Letters that cannot bridge the lower gap are said plainly, so the way back is clear (not a miss).
    const stuck = !solveAll(this.round.board, [this.round.wordsOf(0), []], true);
    const last = this.round.wordsOf(0).at(-1) ?? '';
    await this.ctx.say(stuck ? 'word-stack.crossed.stuck' : 'word-stack.crossed', {
      word: last.toLowerCase(),
    });
  }

  /** The last bridge holds: its frog crosses and the round ends. */
  private async cross() {
    this.finished = true;
    this.busy = true;
    this.build();
    await this.walk(this.round.spans.length - 1);
    if (this.gone) return;
    await this.ctx.say(this.round.spans.length > 1 ? 'word-stack.across.both' : 'word-stack.across');
    if (this.gone) return;
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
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

  private friendX(l: StackLayout, span: number) {
    return l.x0 + (this.round.spans[span].gap + 3.5) * l.cell;
  }

  /** Draws the gap, the bridge, the tray and the rack from the layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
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
    r.spans.forEach((sp, k) => {
      const deck = l.decks[k];
      // A row's cliffs run down to just above the next row's frogs.
      const depth = (k + 1 < r.spans.length ? l.decks[k + 1] - l.cell * 1.3 : sBottom) - deck;
      const farEdge = l.x0 + sp.gap * l.cell;
      const near = cliffArt(l.x0 - sLeft, depth, 1);
      near.position.set(l.x0, deck);
      const far = cliffArt(sRight - farEdge, depth, -1);
      far.position.set(farEdge, deck);
      scene.addChild(near, far);
      for (const p of sp.posts) {
        const post = postArt(l.cell, depth);
        post.position.set(l.x0 + p * l.cell, deck);
        scene.addChild(post);
      }
      for (const x of [0, sp.gap, ...sp.posts]) {
        const m = supportArt(l.cell);
        m.position.set(l.x0 + x * l.cell, deck + 6);
        scene.addChild(m);
      }
      // The bridge's blocks, and where the tray's word would go.
      const mine = r.blocks.filter((bk) => bk.span === k);
      const shown = r.blocks.filter((bk) => bk.span < k).length;
      starts(mine.map((bk) => bk.word.length)).forEach((s, i) => {
        const n = blockArt(mine[i].word, l.cell, blockColor(shown + i), mine[i].settled);
        n.position.set(l.x0 + s * l.cell, deck - l.cell + 4);
        scene.addChild(n);
      });
      if (k === r.span && r.tray.length && !this.finished) {
        const g = ghostArt(r.tray.length, l.cell);
        g.position.set(l.x0 + r.at * l.cell, deck - l.cell + 4);
        scene.addChild(g);
      }
    });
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
    this.round.spans.forEach((sp, k) => {
      const deck = l.decks[k];
      this.friends[k].scale.set(-scale, scale);
      this.friends[k].position.set(this.friendX(l, k), deck - 4);
      const frog = this.frogs[k];
      // Mid-crossing the walk carries on (killing it would leave its promise, and the round, waiting forever).
      if (frog === this.walking || (k === this.round.spans.length - 1 && this.finished)) return;
      frog.scale.set(scale);
      // A crossed top bridge's frog waits by its friend; otherwise on the near cliff.
      const across = k === 0 && this.round.crossed;
      frog.position.set(l.x0 + (across ? sp.gap + MEET : START - 0.62) * l.cell, deck - 4);
    });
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
