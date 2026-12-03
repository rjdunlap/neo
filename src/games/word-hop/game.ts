import { Container, Graphics, Rectangle } from 'pixi.js';
import { frogArt } from '../../art/animals';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { backArt, jumpArt, platformArt, routeArt, type PlatformKind } from './art';
import { HopRound, changedAt, hopLayout, planRound, type Box, type HopLayout, type Move } from './logic';

/** A pentatonic step per hop up the climb, so a planned route plays a little rising tune. */
const STEPS = [0, 2, 4, 7, 9, 12];
/** The frogs' scale on a platform. */
const FROG = 0.7;
const NUMBER = ['', 'one', 'two', 'three'];
/** Each level's opening instruction. */
const START: Record<number, LineId> = {
  1: 'word-hop.start',
  2: 'word-hop.start.2',
  3: 'word-hop.start.3',
  4: 'word-hop.start.4',
  5: 'word-hop.start.5',
  6: 'word-hop.start.6',
};

class WordHop implements Game {
  readonly round: HopRound;
  private readonly backdrop: Backdrop;
  private layoutNow: HopLayout;
  /** Everything drawn from the layout and the state; rebuilt on any change. */
  private board = new Container();
  private readonly glowRing = new Graphics();
  /** The frogs sit above the board so a hop survives a rebuild. */
  private readonly critters = new Container();
  private readonly frog: Container;
  private readonly friend: Container;
  private spots: Container[] = [];
  private jumpBtn: Container | null = null;
  private backBtn: Container | null = null;
  private busy = false;
  private finished = false;
  private gone = false;
  private clock = 0;
  private hintGlow: Move | null = null;

  constructor(private readonly ctx: GameContext) {
    this.round = new HopRound(planRound(ctx.level, () => ctx.rng.next()));
    this.layoutNow = hopLayout(ctx.view, this.round.section)!;
    this.backdrop = new Backdrop(
      { sky: [0xbfe3f5, 0xeef7e6], hills: [0xa8d58e], horizon: 0.97, clouds: 3, sun: true, seed: 617 },
      ctx.view,
    );
    this.frog = frogArt();
    this.frog.scale.set(FROG);
    this.friend = frogArt(swatch.pink);
    this.friend.scale.set(FROG);
    this.critters.eventMode = 'none';
    this.critters.addChild(this.friend, this.frog);
    this.glowRing.eventMode = 'none';
    ctx.stage.addChild(this.backdrop, this.board, this.critters, this.glowRing);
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
      part: r.part,
      parts: r.plan.sections.length,
      words: r.section.spots.map((p) => p.word),
      frog: r.wordOf(r.frog),
      route: r.route.map((i) => r.wordOf(i)),
      misses: r.misses,
      hints: r.hints,
      hops: r.hops,
      shortest: r.shortest,
      busy: this.busy,
      finished: this.finished,
      next: r.nextMove(),
      /** A platform two or more letters from the plan's end (a scripted play's wrong tap). */
      wrong: r.wrongTap(),
    };
  }

  start() {
    const level = this.round.plan.level;
    void this.ctx.instruct(START[level] ?? 'word-hop.start');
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

  /** A change to the plan: the board is drawn again and the touch-down squash lands on the fresh node. */
  private changed(pressed: () => Container | null | undefined) {
    if (!this.round.glowing) this.hintGlow = null;
    this.build();
    this.press(pressed());
  }

  private tapSpot(i: number) {
    if (this.dead || this.busy) return;
    const r = this.round;
    const out = r.tap(i);
    const node = () => this.spots[i];
    switch (out.kind) {
      case 'none':
        return;
      case 'here':
        this.press(node());
        sfx.pop(4);
        return void this.ctx.say('word-hop.word', { word: out.word.toLowerCase() });
      case 'backto':
        sfx.whoosh();
        this.changed(node);
        return void this.ctx.say('word-hop.backto', { word: out.word.toLowerCase() });
      case 'atgoal':
        this.press(node());
        return void this.ctx.say('word-hop.atgoal');
      case 'two':
        this.press(node());
        sfx.boing();
        if (out.glow) this.hintGlow = r.nextMove();
        return void this.ctx.say('word-hop.two', {
          from: out.from.toLowerCase(),
          to: out.to.toLowerCase(),
          n: NUMBER[out.n] ?? String(out.n),
        });
      case 'planned': {
        this.hintGlow = null;
        sfx.pluck(STEPS[Math.min(r.route.length, STEPS.length - 1)], 0.22);
        this.changed(node);
        const words = { from: out.from.toLowerCase(), to: out.to.toLowerCase() };
        if (!out.goal) return void this.ctx.say('word-hop.planned', words);
        sfx.sparkle();
        return void this.ctx.say(r.lastPart ? 'word-hop.planned.goal' : 'word-hop.planned.ledge', words);
      }
    }
  }

  private tapBack() {
    if (this.dead || this.busy) return;
    const out = this.round.back();
    this.hintGlow = null;
    if (out.kind === 'none') return;
    if (out.kind === 'nothing') {
      this.press(this.backBtn);
      return void this.ctx.say('word-hop.nothing');
    }
    if (out.kind === 'unplan') {
      sfx.whoosh();
      this.changed(() => this.backBtn);
      return void this.ctx.say('word-hop.unplan', { word: out.word.toLowerCase() });
    }
    this.press(this.backBtn);
    void this.hop(out.from, out.to).then(() => {
      if (!this.gone) void this.ctx.say('word-hop.hopback', { word: out.word.toLowerCase() });
    });
  }

  private tapJump() {
    if (this.dead || this.busy) return;
    this.press(this.jumpBtn);
    const r = this.round;
    // The ledge ends this part: keep the layout the frog hops on before the board moves on to the next.
    const before = this.layoutNow;
    const out = r.jump();
    if (out.kind === 'none') return;
    if (out.kind === 'noplan') return void this.ctx.say('word-hop.noplan');
    this.hintGlow = null;
    void this.afterJump(out, before);
  }

  private async afterJump(out: ReturnType<HopRound['jump']>, from: HopLayout) {
    if (out.kind === 'none' || out.kind === 'noplan') return;
    const r = this.round;
    // Onto the ledge the old part stays drawn: the round has already moved on to the next part's platforms.
    await this.hop(out.from, out.to, from, out.kind !== 'ledge');
    if (this.gone) return;
    if (out.kind === 'hop') {
      if (out.stuck) {
        sfx.boing();
        void this.ctx.say('word-hop.stuck');
      }
      return;
    }
    if (out.kind === 'home') {
      this.finished = true;
      sfx.tada();
      const y = this.friend.y;
      void this.ctx.tw.to(this.friend, { y: y - 30 }, { duration: 0.25, ease: ease.outQuad }).then(() => {
        if (!this.gone) void this.ctx.tw.to(this.friend, { y }, { duration: 0.25, ease: ease.inQuad });
      });
      // The grown-up rung says how the climb compares with the shortest way: information only, never a miss.
      if (r.plan.level < 4) await this.ctx.say('word-hop.home');
      else if (r.hops <= r.shortest) await this.ctx.say('word-hop.home.shortest', { n: String(r.hops) });
      else await this.ctx.say('word-hop.home.longer', { n: String(r.hops), best: String(r.shortest) });
      if (this.gone) return;
      this.ctx.finish({ misses: r.misses, hints: r.hints });
      return;
    }
    // The rest ledge: the climb so far fades, and the next part comes in with the frog on the ledge's word.
    this.busy = true;
    sfx.sparkle();
    const said = this.ctx.say('word-hop.ledge');
    await this.ctx.tw.to(this.board, { alpha: 0 }, { duration: 0.35 });
    if (this.gone) return;
    this.layoutNow = hopLayout(this.ctx.view, r.section) ?? this.layoutNow;
    this.busy = false;
    this.build();
    this.board.alpha = 0;
    await this.ctx.tw.to(this.board, { alpha: 1 }, { duration: 0.35 });
    if (this.gone) return;
    await said;
  }

  /** The frog hops from one platform to another along an arc. */
  private async hop(from: number, to: number, layout = this.layoutNow, redraw = true) {
    this.busy = true;
    if (redraw) this.build(layout);
    const a = this.stand(layout.platforms[from]);
    const b = this.stand(layout.platforms[to]);
    sfx.pop(
      STEPS[Math.min(STEPS.length - 1, Math.round((layout.platforms[0].y - layout.platforms[to].y) / 100))],
    );
    this.frog.position.set(a.x, a.y);
    const peak = Math.min(a.y, b.y) - 70;
    void this.ctx.tw.to(this.frog, { x: b.x }, { duration: 0.5, ease: ease.inOutSine });
    this.frog.scale.set(FROG * 0.9, FROG * 1.1);
    await this.ctx.tw.to(this.frog, { y: peak }, { duration: 0.25, ease: ease.outQuad });
    if (this.gone) return;
    await this.ctx.tw.to(this.frog, { y: b.y }, { duration: 0.25, ease: ease.inQuad });
    if (this.gone) return;
    this.frog.scale.set(FROG);
    this.busy = false;
    if (redraw) this.build();
  }

  /** The pause sheet's Show a hint: counts one and lights the next helpful touch. */
  askForHint() {
    if (this.dead || this.busy) return;
    // The same step already glowing is not charged twice.
    if (this.hintGlow) return void this.ctx.say('word-hop.hint');
    this.hintGlow = this.round.takeHint();
    if (this.hintGlow) void this.ctx.say('word-hop.hint');
  }

  // ---- drawing ----

  /** Where a frog stands on a platform: on its top edge, a little left of centre. */
  private stand(p: Box, side = -1) {
    return { x: p.x + side * p.w * 0.24, y: p.y - p.h / 2 + 2 };
  }

  private hit(n: Container, b: Box) {
    n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    n.position.set(b.x, b.y);
  }

  /** Draws the climb from a layout and the round. */
  private build(l = this.layoutNow) {
    const r = this.round;
    const s = r.section;
    const old = this.board;
    this.board = new Container();
    this.board.alpha = old.alpha;
    this.ctx.stage.addChildAt(this.board, this.ctx.stage.getChildIndex(old));
    old.destroy({ children: true });

    // Planned hops as dotted arcs, from the frog's platform.
    const chain = [r.frog, ...r.route];
    const route = routeArt(chain.map((i) => this.stand(l.platforms[i], 0)));
    route.eventMode = 'none';
    this.board.addChild(route);

    const preview = r.plan.preview && !this.busy ? new Set(r.reachable()) : new Set<number>();
    const last = s.spots.length - 1;
    this.spots = s.spots.map((p, i) => {
      const n = new Container();
      const kind: PlatformKind = i === 0 ? 'start' : i === last ? (r.lastPart ? 'goal' : 'ledge') : 'plain';
      const at = chain.indexOf(i);
      const look = {
        kind,
        planned: at >= 0,
        preview: preview.has(i),
        changed: at > 0 ? changedAt(r.wordOf(chain[at - 1]), p.word) : -1,
      };
      const pb = l.platforms[i];
      const art = platformArt(p.word, pb.w, pb.h, look);
      const sb = l.spots[i];
      art.position.set(pb.x - sb.x, pb.y - sb.y);
      n.addChild(art);
      this.hit(n, sb);
      onTap(n, () => this.tapSpot(i));
      this.board.addChild(n);
      return n;
    });

    this.backBtn = new Container();
    this.backBtn.addChild(backArt(l.back.w, r.route.length > 0 || r.trail.length > 0));
    this.hit(this.backBtn, l.back);
    onTap(this.backBtn, () => this.tapBack());
    this.board.addChild(this.backBtn);

    this.jumpBtn = new Container();
    this.jumpBtn.addChild(jumpArt(l.jump.w, r.route.length > 0));
    this.hit(this.jumpBtn, l.jump);
    onTap(this.jumpBtn, () => this.tapJump());
    this.board.addChild(this.jumpBtn);

    this.placeCritters(l);
  }

  private placeCritters(l: HopLayout) {
    const r = this.round;
    const goal = l.platforms[r.section.spots.length - 1];
    // The friend waits on the last part's top platform; on the way up it peeks from the ledge's next part, so hide it.
    this.friend.visible = r.lastPart;
    const f = this.stand(goal, 1);
    this.friend.position.set(f.x, f.y);
    // Mid-hop the hop under way carries on (killing it would leave its promise, and the hop, waiting forever).
    if (this.busy) return;
    const at = this.stand(l.platforms[r.frog]);
    this.frog.position.set(at.x, at.y);
  }

  resize(view: View) {
    this.layoutNow = hopLayout(view, this.round.section) ?? this.layoutNow;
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
    if ('spot' in m) return l.platforms[m.spot];
    if ('back' in m) return l.back;
    return l.jump;
  }

  private nodeOf(m: Move): Container | null {
    if ('spot' in m) return this.spots[m.spot] ?? null;
    if ('back' in m) return this.backBtn;
    return this.jumpBtn;
  }

  // ---- the ghost finger ----

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Like a careful planner: the whole route one letter at a time along the shortest way, then Jump for each hop. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const m = this.round.nextMove();
    const n = m && this.nodeOf(m);
    if (!m || !n) return null;
    return { tap: { on: n }, pause: 'spot' in m ? 1.1 : 1.4 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new WordHop(ctx);
