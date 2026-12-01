import { Container, Graphics, Rectangle } from 'pixi.js';
import { swatch } from '../../art/palette';
import { Backdrop } from '../../art/scenery';
import { sfx } from '../../audio/sfx';
import type { LineId } from '../../content/voice-script';
import { onTap } from '../../engine/input';
import { ease } from '../../engine/tween';
import type { View } from '../../engine/view';
import type { Game, GameContext, GameModule, TouchIntent } from '../types';
import { cardArt, meadowArt, paintCard, paintClaim, paintStamp, paintWindow, type Card } from './art';
import {
  CELLS,
  PLACES,
  Round,
  VERDICTS,
  cellsOf,
  makeCase,
  sampleLayout,
  type Box,
  type Glow,
  type Layout,
  type Place,
  type Reason,
  type StampResult,
  type Verdict,
} from './logic';

const NUMBER = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const counted = (n: number, one: string, many: string) => `${NUMBER[n]} ${n === 1 ? one : many}`;
const PLACE_WORDS: Record<Place, string> = { sunny: 'sunny side', shady: 'shady side', path: 'middle path' };
const placesText = (ps: readonly Place[]) => ps.map((p) => PLACE_WORDS[p]).join(' and the ');
/** Pentatonic steps for the leaves' rustle, one per lifted card. */
const RUSTLE = [4, 6, 8, 9, 11, 13];

class SampleSafari implements Game {
  readonly round: Round;
  private layout: Layout;
  private readonly backdrop: Backdrop;
  private meadow: Graphics;
  private readonly cards: Card[] = [];
  private readonly lifted = new Set<number>();
  private readonly claimNode = new Container();
  private readonly claimFace = new Graphics();
  private readonly windows = {} as Record<Place, { node: Container; face: Graphics }>;
  private readonly stamps = {} as Record<Verdict, { node: Container; face: Graphics }>;
  private readonly chips: { node: Container; face: Graphics }[] = [];
  private readonly glowRing = new Graphics();
  private busy = false;
  private gone = false;
  private finished = false;
  private clock = 0;

  constructor(private readonly ctx: GameContext) {
    this.round = new Round(makeCase(ctx.level, ctx.rng));
    const c = this.round.c;
    this.layout = sampleLayout(ctx.view, c.meadow.sunnyLeft)!;
    this.backdrop = new Backdrop(
      {
        sky: [0xd7efff, 0xf0f9ff],
        hills: [0xcde9b8, 0xb5dd98],
        horizon: 0.3,
        clouds: 2,
        sun: false,
        seed: 311,
      },
      ctx.view,
    );
    this.meadow = meadowArt(this.layout, c.meadow.sunnyLeft);
    this.meadow.eventMode = 'none';
    this.glowRing.eventMode = 'none';
    const cardLayer = new Container();
    for (let i = 0; i < CELLS; i++) {
      const card = cardArt();
      onTap(card.node, () => this.tapCard(i));
      this.cards.push(card);
      cardLayer.addChild(card.node);
    }
    for (const i of this.round.seen) this.lifted.add(i);
    this.claimFace.eventMode = 'none';
    this.claimNode.addChild(this.claimFace);
    onTap(this.claimNode, () => this.tapClaim());
    const buttons = new Container();
    for (const p of PLACES) {
      this.windows[p] = this.button(() => this.tapWindow(p));
      buttons.addChild(this.windows[p].node);
    }
    for (const v of VERDICTS) {
      this.stamps[v] = this.button(() => this.tapStamp(v));
      buttons.addChild(this.stamps[v].node);
    }
    for (let i = 0; i < 3; i++) {
      this.chips.push(this.button(() => this.tapChip(i)));
      buttons.addChild(this.chips[i].node);
    }
    ctx.stage.addChild(this.backdrop, this.meadow, cardLayer, this.claimNode, buttons, this.glowRing);
    this.resize(ctx.view);
  }

  private button(tap: () => void) {
    const node = new Container();
    const face = new Graphics();
    face.eventMode = 'none';
    node.addChild(face);
    onTap(node, tap);
    return { node, face };
  }

  /** What a scripted play reads. */
  get state() {
    const r = this.round;
    return {
      level: r.c.level,
      phase: r.phase,
      claim: r.claim,
      claims: [...r.c.claims],
      answer: r.phase === 'stamp' ? r.answer : null,
      open: r.open,
      spent: [...r.spent],
      seen: [...r.seen].sort((a, b) => a - b),
      pip: r.c.pip,
      chips: [...r.c.chips],
      trueChips: r.trueChips,
      next: r.next(),
      glow: r.glow,
      misses: r.misses,
      hints: r.hints,
      busy: this.busy,
      finished: this.finished,
    };
  }

  start() {
    void this.opening();
  }

  private async opening() {
    const r = this.round;
    this.busy = true;
    await this.instruct();
    if (this.dead) return;
    if (r.c.pip) {
      await this.ctx.say('sample.report', { marks: r.c.pip === 'sunny' ? 'leaves' : 'stars' });
      if (this.dead) return;
    }
    this.busy = false;
    await this.sayClaim();
    if (this.dead) return;
    if (r.c.level === 2 && r.phase === 'look') void this.ctx.say('sample.ask.look');
  }

  private instruct() {
    const lv = this.round.c.level;
    return this.ctx.instruct(
      lv === 1 ? 'sample.instruct.1' : lv === 2 ? 'sample.instruct.2' : 'sample.instruct.3',
    );
  }

  private sayClaim() {
    return this.ctx.say(`sample.claim.${this.round.claim}` as LineId);
  }

  destroy() {
    this.gone = true;
    this.finished = true;
    for (const n of this.allNodes()) this.ctx.tw.kill(n.scale);
    for (const c of this.cards) {
      this.ctx.tw.kill(c.cover);
      this.ctx.tw.kill(c.cover.scale);
    }
  }

  private allNodes(): Container[] {
    return [
      ...this.cards.map((c) => c.node),
      this.claimNode,
      ...PLACES.map((p) => this.windows[p].node),
      ...VERDICTS.map((v) => this.stamps[v].node),
      ...this.chips.map((c) => c.node),
    ];
  }

  private get dead() {
    return this.gone || this.finished;
  }

  private press(n: Container) {
    this.ctx.tw.kill(n.scale);
    n.scale.set(0.92);
    void this.ctx.tw.to(n.scale, { x: 1, y: 1 }, { duration: 0.22, ease: ease.outBack });
  }

  // ---- taps ----

  private tapCard(i: number) {
    if (this.dead) return;
    this.press(this.cards[i].node);
    sfx.pop(6);
    const m = this.round.c.meadow.marks[i];
    void this.ctx.say(
      !this.lifted.has(i) ? 'sample.card.hidden' : m === 'leaf' ? 'sample.card.leaf' : 'sample.card.star',
    );
  }

  private tapClaim() {
    if (this.dead) return;
    this.press(this.claimNode);
    sfx.bell(9, 0.2);
    if (this.round.phase === 'fix') void this.ctx.say('sample.fix.ask');
    else void this.sayClaim();
  }

  private tapWindow(p: Place) {
    if (this.dead || this.busy) return;
    this.press(this.windows[p].node);
    if (!this.round.look(p)) return;
    void this.ctx.say(`sample.window.${p}` as LineId);
    void this.lift(cellsOf(p, this.round.c.meadow.sunnyLeft).filter((i) => !this.lifted.has(i)));
  }

  /** The leaves over these cards lift one after another with a rustle; the stamps come once they are up. */
  private async lift(cells: number[]) {
    this.busy = true;
    this.refresh();
    const waits = cells.map(async (i, k) => {
      await this.ctx.tw.wait(k * 0.09);
      if (this.gone) return;
      sfx.pluck(RUSTLE[k % RUSTLE.length], 0.18);
      const cover = this.cards[i].cover;
      await Promise.all([
        this.ctx.tw.to(cover, { alpha: 0, y: -24 }, { duration: 0.32, ease: ease.outQuad }),
        this.ctx.tw.to(cover.scale, { x: 1.15, y: 1.15 }, { duration: 0.32, ease: ease.outQuad }),
      ]);
      if (this.gone) return;
      cover.y = 0;
      this.lifted.add(i);
      this.paintCardAt(i);
    });
    // Faces show under the lifting covers straight away.
    for (const i of cells) {
      this.lifted.add(i);
      this.paintCardAt(i, true);
    }
    sfx.brush();
    await Promise.all(waits);
    if (this.gone) return;
    this.busy = false;
    this.refresh();
  }

  private tapStamp(v: Verdict) {
    if (this.dead || this.busy) return;
    this.press(this.stamps[v].node);
    void this.afterStamp(this.round.stamp(v));
  }

  private tapChip(i: number) {
    if (this.dead || this.busy) return;
    this.press(this.chips[i].node);
    void this.afterStamp(this.round.choose(i));
  }

  private async afterStamp(res: StampResult) {
    const r = this.round;
    if (res.kind === 'refused') return;
    if (res.kind === 'miss') {
      sfx.boing();
      this.refresh();
      await this.sayReason(res.reason);
      return;
    }
    this.busy = true;
    this.refresh();
    if (res.kind === 'cant-ok') {
      sfx.bell(5, 0.22);
      void this.ctx.tw.wait(0.16).then(() => (this.gone ? undefined : sfx.bell(8, 0.22)));
      await this.ctx.say('sample.cant.ok');
      if (this.dead) return;
      this.busy = false;
      this.refresh();
      return;
    }
    sfx.drum(0.5);
    if (res.next === 'done') {
      await this.finish();
      return;
    }
    await this.ctx.say(res.verdict === 'yes' ? 'sample.right.yes' : 'sample.right.no');
    if (this.dead) return;
    if (res.next === 'fix') {
      r.enterFix();
      this.busy = false;
      this.refresh();
      await this.ctx.say('sample.fix.ask');
      for (const id of r.c.chips) {
        if (this.dead || r.phase !== 'fix') return;
        await this.ctx.say(`sample.claim.${id}` as LineId);
      }
      return;
    }
    // Level 1's second claim, about the side already seen.
    this.busy = false;
    this.refresh();
    await this.sayClaim();
  }

  private sayReason(reason: Reason): Promise<void> {
    if (reason.kind === 'tie') return this.ctx.say('sample.miss.tie');
    if (reason.kind === 'seen')
      return this.ctx.say('sample.miss.seen', {
        leaves: counted(reason.leaf, 'leaf', 'leaves'),
        stars: counted(reason.star, 'star', 'stars'),
        side: reason.scope === 'meadow' ? 'whole meadow' : PLACE_WORDS[reason.scope],
      });
    if (reason.kind === 'settled')
      return reason.all
        ? this.ctx.say('sample.miss.all', { side: reason.scope })
        : this.ctx.say('sample.miss.settled');
    return this.ctx.say(reason.pip ? 'sample.miss.pip' : 'sample.miss.only', {
      side: placesText(reason.places),
    });
  }

  private async finish() {
    this.busy = true;
    sfx.tada();
    const g = this.layout.grid;
    this.ctx.particles.burst(g.x, g.y, {
      kind: 'star',
      colors: [swatch.yellow.fill, swatch.green.fill],
      count: 18,
      speed: [60, 160],
      gravity: 160,
      life: [0.6, 1],
    });
    await this.ctx.say('sample.done');
    if (this.dead) return;
    this.finished = true;
    this.ctx.finish({ misses: this.round.misses, hints: this.round.hints });
  }

  // ---- help ----

  readonly hintLabel = 'Show a hint';

  askForHint() {
    if (this.dead || this.busy) return;
    if (this.round.hint()) void this.ctx.say('sample.glow');
  }

  // ---- drawing ----

  private paintCardAt(i: number, keepCover = false) {
    const card = this.cards[i];
    const b = this.layout.cards[i];
    const r = this.round;
    const pip = r.c.pip !== null && cellsOf(r.c.pip, r.c.meadow.sunnyLeft).includes(i);
    const alpha = card.cover.alpha,
      y = card.cover.y,
      sc = card.cover.scale.x;
    paintCard(card, i, b, r.c.meadow.marks[i], this.lifted.has(i), pip);
    if (keepCover) {
      card.cover.visible = true;
      card.cover.alpha = alpha;
      card.cover.y = y;
      card.cover.scale.set(sc);
    }
  }

  /** Show what can be tapped now: windows to look, stamps once a look is in, chips at the fix step. */
  private refresh() {
    const r = this.round;
    const l = this.layout;
    paintClaim(this.claimFace, r.claim, l.claim, r.c.pip !== null);
    this.claimNode.visible = r.phase !== 'fix';
    for (const p of PLACES) {
      const w = this.windows[p];
      const offered = r.c.offered.includes(p),
        spent = r.spent.includes(p);
      w.node.visible = offered && r.phase !== 'fix' && (spent || r.phase === 'look');
      w.node.alpha = spent ? 0.38 : 1;
      w.node.eventMode = spent ? 'none' : 'static';
      paintWindow(w.face, p, l.windows[p]);
    }
    for (const v of VERDICTS) {
      this.stamps[v].node.visible = r.phase === 'stamp' && !this.busy;
      paintStamp(this.stamps[v].face, v, l.stamps[v]);
    }
    this.chips.forEach((c, i) => {
      c.node.visible = r.phase === 'fix';
      paintClaim(c.face, r.c.chips[i] ?? r.claim, l.chips[i], true);
    });
  }

  resize(view: View) {
    const c = this.round.c;
    this.layout = sampleLayout(view, c.meadow.sunnyLeft) ?? this.layout;
    const l = this.layout;
    this.backdrop.resize(view);
    const old = this.meadow;
    this.meadow = meadowArt(l, c.meadow.sunnyLeft);
    this.meadow.eventMode = 'none';
    this.ctx.stage.addChildAt(this.meadow, this.ctx.stage.getChildIndex(old));
    old.destroy();
    const place = (n: Container, b: Box) => {
      n.position.set(b.x, b.y);
      n.hitArea = new Rectangle(-b.w / 2, -b.h / 2, b.w, b.h);
    };
    this.cards.forEach((card, i) => {
      place(card.node, l.cards[i]);
      this.paintCardAt(i);
    });
    place(this.claimNode, l.claim);
    for (const p of PLACES) place(this.windows[p].node, l.windows[p]);
    for (const v of VERDICTS) place(this.stamps[v].node, l.stamps[v]);
    this.chips.forEach((ch, i) => place(ch.node, l.chips[i]));
    this.refresh();
  }

  update(dt: number) {
    this.clock += dt;
    this.glowRing.clear();
    const g = this.round.glow;
    if (this.dead || this.busy || !g) return;
    const b = this.glowBox(g);
    const pulse = 6 + 4 * Math.sin(this.clock * 5);
    this.glowRing
      .roundRect(b.x - b.w / 2 - pulse, b.y - b.h / 2 - pulse, b.w + 2 * pulse, b.h + 2 * pulse, 30)
      .stroke({ width: 7, color: swatch.yellow.fill });
  }

  private glowBox(g: Glow): Box {
    if (g.kind === 'window') return this.layout.windows[g.place];
    if (g.kind === 'stamp') return this.layout.stamps[g.verdict];
    return this.layout.chips[g.index];
  }

  private nodeFor(g: Glow): Container {
    if (g.kind === 'window') return this.windows[g.place].node;
    if (g.kind === 'stamp') return this.stamps[g.verdict].node;
    return this.chips[g.index].node;
  }

  /** Guided first play points at the bot's next move: it only reads the board. */
  showMove(): TouchIntent | null {
    return this.autotouch();
  }

  /** Look at the deciding window, then stamp what the looks say; at level 3's fix step, the true note. */
  autotouch(): TouchIntent | null {
    if (this.dead || this.busy) return null;
    const g = this.round.next();
    if (!g) return null;
    return { tap: { on: this.nodeFor(g) }, pause: g.kind === 'window' ? 1.4 : 1.8 };
  }
}

/** The game itself, loaded when a round opens (`lazyCreate` in `index.ts`). */
export const create: GameModule['create'] = (ctx) => new SampleSafari(ctx);
